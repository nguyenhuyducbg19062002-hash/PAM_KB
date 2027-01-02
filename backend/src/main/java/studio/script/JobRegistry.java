package studio.script;

import org.springframework.stereotype.Component;

import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

@Component
public class JobRegistry {
    private final Map<String, Job> jobs = new ConcurrentHashMap<>();
    private final Map<String, String> lastByProjectKind = new ConcurrentHashMap<>();
    private final ExecutorService pool = Executors.newCachedThreadPool();
    /** Omni không được chạy hai bản cùng lúc (CLAUDE.md của engine): dự án sau xếp hàng ở đây, tự chạy khi Omni rảnh */
    private record Queued(Job job, Work work, After after) {}
    private final Deque<Queued> omniQueue = new ArrayDeque<>();
    private final CostLedger ledger;
    private final ProjectStore store;

    public JobRegistry(CostLedger ledger, ProjectStore store) {
        this.ledger = ledger;
        this.store = store;
    }

    /** Tự động hoàn toàn: gọi khi một job kết thúc mà không xong trọn (tạm dừng / lỗi / dừng) và khi Claude hỏi (đặt autoAnswer lúc bắt đầu) */
    private volatile java.util.function.Consumer<Job> onStopped;
    private volatile java.util.function.Function<String, java.util.function.BiFunction<String, String, String>> autoAnswerFor;
    public void onStopped(java.util.function.Consumer<Job> c) { onStopped = c; }
    /** hẹn giờ một việc nhỏ (tự chạy tiếp của chế độ Tự động hoàn toàn); việc thật vẫn đi qua start(...) */
    private final java.util.concurrent.ScheduledExecutorService timer = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "job-timer");
        t.setDaemon(true);
        return t;
    });
    public void later(Runnable r, long delayMs) { timer.schedule(r, delayMs, java.util.concurrent.TimeUnit.MILLISECONDS); }
    public void autoAnswerFor(java.util.function.Function<String, java.util.function.BiFunction<String, String, String>> f) { autoAnswerFor = f; }

    public interface Work { void run(Job job) throws Exception; }

    private static String label(String kind) {
        return switch (kind == null ? "" : kind) {
            case "bridge" -> "bước nhập kịch bản (cầu nối: Claude viết lại hồ sơ nhân vật, thường 2–5 phút)";
            case "writer" -> "bước viết kịch bản (Writer)";
            case "omni" -> "bước làm prompt Omni";
            case "idea" -> "bước gợi ý IDEA";
            default -> "tác vụ " + kind;
        };
    }

    public synchronized Job start(String projectId, String kind, Work work) {
        return start(projectId, kind, work, null);
    }

    /** Việc nối tiếp (tự chạy bước sau) — chỉ chạy khi job xong trọn vẹn (DONE), không chạy khi dừng / lỗi / tạm dừng. */
    public interface After { void run(Job done) throws Exception; }

    public synchronized Job start(String projectId, String kind, Work work, After after) {
        if (closed != null) throw new IllegalStateException(closed);
        evictOld();
        Job ahead = null;
        for (Job j : jobs.values()) {
            if (!j.finished() && j.projectId.equals(projectId))
                throw new IllegalStateException("Dự án đang chạy " + label(j.kind) + (j.stage == null || j.stage.isBlank() ? "" : " — " + j.stage)
                        + ". Chờ xong (xem nhật ký tác vụ) hoặc bấm Dừng rồi làm lại.");
            // CLAUDE.md của Omni: "Không chạy hai lần build cùng lúc" → dự án sau xếp hàng chờ, không báo lỗi
            if (!j.finished() && kind.equals("omni") && j.kind.equals("omni") && j.status != Job.Status.QUEUED) ahead = j;
        }
        Job job = new Job(UUID.randomUUID().toString().substring(0, 8), projectId, kind, ledger, store.dir(projectId).resolve("logs"));
        if (autoAnswerFor != null) job.autoAnswer = autoAnswerFor.apply(projectId);
        jobs.put(job.id, job);
        lastByProjectKind.put(projectId + "|" + kind, job.id);
        if (RESUMABLE.contains(kind)) {
            job.onEnd = this::remember;
            remember(job);
        }
        omniQueue.removeIf(q -> q.job().status != Job.Status.QUEUED); // dự án đã bấm Dừng khi đang chờ
        if (kind.equals("omni") && (ahead != null || !omniQueue.isEmpty())) {
            omniQueue.addLast(new Queued(job, work, after));
            job.status = Job.Status.QUEUED;
            job.message = "Xếp hàng chờ Omni: sẽ tự chạy khi dự án trước xong.";
            if (ahead == null) { nextOmni(); return job; } // không ai đang chạy: đầu hàng chạy ngay
            queueLabels(ahead.projectId);
            job.log("stage", job.stage + ". Tự chạy khi tới lượt — không cần bấm lại; bấm Dừng để bỏ khỏi hàng.");
            return job;
        }
        submit(job, work, after);
        return job;
    }

    /** Omni vừa rảnh: chạy dự án đầu hàng (bỏ qua dự án đã bị Dừng khi đang chờ). */
    private synchronized void nextOmni() {
        if (closed != null) return; // đang dừng hết: stopAll đánh dấu tạm dừng cho các việc còn trong hàng
        Queued q;
        while ((q = omniQueue.pollFirst()) != null) {
            if (q.job().status != Job.Status.QUEUED) continue;
            q.job().status = Job.Status.RUNNING;
            q.job().stage = "";
            q.job().message = "";
            q.job().log("stage", "▶ Omni đã rảnh — bắt đầu chạy.");
            queueLabels(q.job().projectId);
            submit(q.job(), q.work(), q.after());
            return;
        }
    }

    /** Ghi lên mỗi dự án đang chờ: ai đang chạy Omni và mình đứng thứ mấy. */
    private void queueLabels(String runningProject) {
        int pos = 1;
        for (Queued r : omniQueue) {
            if (r.job().status != Job.Status.QUEUED) continue;
            r.job().stage = "⏳ Chờ Omni rảnh — dự án " + runningProject + " đang chạy" + (pos > 1 ? " (thứ " + pos + " trong hàng)" : "");
            pos++;
        }
    }

    private void submit(Job job, Work work, After after) {
        Future<?>[] me = new Future<?>[1];
        java.util.concurrent.FutureTask<Void> task = new java.util.concurrent.FutureTask<>(() -> {
            try {
                work.run(job);
                if (!job.finished() && job.stopReason != null) { job.status = Job.Status.PAUSED; job.message = job.stopReason; }
                if (!job.finished()) job.status = job.cancelRequested ? Job.Status.CANCELLED : Job.Status.DONE;
                if (after != null && job.status == Job.Status.DONE) {
                    try { after.run(job); }
                    catch (Throwable t) { job.log("error", "Không tự chạy được bước tiếp: " + t.getMessage()); }
                }
            } catch (Throwable t) {
                if (t instanceof ClaudeCli.RateLimitPause) {
                    job.status = Job.Status.PAUSED;
                    job.message = t.getMessage();
                    job.log("error", "⏸ " + t.getMessage());
                } else if (job.finished()) {
                    // đã tự đặt trạng thái (vd. PAUSED do chạm giới hạn chi phí)
                } else if (job.stopReason != null) {
                    job.status = Job.Status.PAUSED;
                    job.message = job.stopReason;
                    job.log("info", "⏸ " + job.stopReason);
                } else if (job.cancelRequested || t instanceof ClaudeService.CancelledException) {
                    job.status = Job.Status.CANCELLED;
                    job.log("info", "Đã dừng theo yêu cầu.");
                } else {
                    job.status = Job.Status.FAILED;
                    job.message = String.valueOf(t.getMessage());
                    job.log("error", t.getClass().getSimpleName() + ": " + t.getMessage());
                }
            } finally {
                job.closeLog();
                if (job.kind.equals("omni")) nextOmni();
                if (job.status != Job.Status.DONE && onStopped != null) {
                    try { onStopped.accept(job); } catch (Throwable ignored) { }
                }
                running.remove(me[0]);
            }
        }, null);
        me[0] = task;
        running.add(task);
        pool.execute(task);
    }

    /** Bỏ khỏi RAM các job đã xong quá 24 giờ (trừ job mới nhất của mỗi dự án/loại). Log vẫn còn trong file. */
    private void evictOld() {
        long limit = System.currentTimeMillis() - 24L * 3600 * 1000;
        for (Job j : List.copyOf(jobs.values())) {
            if (!j.finished() || j.endedAt <= 0 || j.endedAt >= limit || j.id.equals(lastByProjectKind.get(j.projectId + "|" + j.kind))) continue;
            j.killLeftovers(); // bỏ khỏi danh sách rồi thì stopAll không còn thấy
            jobs.remove(j.id);
        }
    }

    public Job get(String id) { return jobs.get(id); }

    /** khác null: không nhận việc mới (kể cả bước tự chạy tiếp) — lý do báo cho người gọi */
    private volatile String closed;

    /** Thôi nhận việc và thôi cho hàng chờ chạy tiếp. */
    synchronized void close(String reason) { closed = reason; }

    /** Nhận việc trở lại (vừa đăng nhập lại). */
    public void open() { closed = null; }

    /**
     * Hết giờ chạy ngầm / tắt app: thôi nhận việc, tắt hết tiến trình của các việc, rồi chờ (tối đa waitMs) cho từng việc lưu xong trạng thái.
     * Việc dở và việc đang xếp hàng thành TẠM DỪNG — bấm Tiếp tục thì phần đã xong được dùng lại.
     */
    public void stopAll(String reason, long waitMs) {
        close(reason);
        long end = System.nanoTime() + waitMs * 1_000_000;
        List.copyOf(jobs.values()).parallelStream().forEach(j -> { if (j.finished()) j.killLeftovers(); else j.stop(reason); });
        try {
            for (Future<?> f : List.copyOf(running)) {
                try { f.get(Math.max(0, end - System.nanoTime()), TimeUnit.NANOSECONDS); }
                catch (java.util.concurrent.ExecutionException | java.util.concurrent.TimeoutException ignored) { }
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    /** các việc đang chạy trên pool (gồm cả phần lưu trạng thái sau khi việc dừng) */
    private final Set<Future<?>> running = ConcurrentHashMap.newKeySet();

    /** Nhớ các tiến trình con cháu của mọi việc đang chạy (ProcessTree). */
    public void trackProcesses() {
        for (Job j : jobs.values()) if (j.finished()) j.releaseGroup(); else j.trackProcesses();
    }

    /** Việc kiểm định kỳ của app (kiểm quyền, đếm giờ): mỗi việc một luồng riêng để việc chờ mạng không làm chậm việc khác. */
    public void every(String name, Runnable r, long periodMs) {
        Executors.newSingleThreadScheduledExecutor(x -> {
            Thread t = new Thread(x, name);
            t.setDaemon(true);
            return t;
        }).scheduleWithFixedDelay(() -> {
            try { r.run(); } catch (Throwable t) { LOG.warn("{}: {}", name, t.toString()); }
        }, periodMs, periodMs, TimeUnit.MILLISECONDS);
    }
    private static final org.slf4j.Logger LOG = org.slf4j.LoggerFactory.getLogger(JobRegistry.class);

    /** Có tác vụ nào (của bất kỳ dự án nào) đang chạy / chờ trả lời không. */
    public boolean anyRunning() {
        for (Job j : jobs.values()) if (!j.finished()) return true;
        return false;
    }

    /** Dự án có tác vụ nào đang chạy / chờ trả lời không. */
    public boolean busy(String projectId) {
        for (Job j : jobs.values()) if (!j.finished() && j.projectId.equals(projectId)) return true;
        return false;
    }

    public Job latestFor(String projectId, String kind) {
        String id = lastByProjectKind.get(projectId + "|" + kind);
        return id == null ? null : jobs.get(id);
    }

    /** việc chạy lâu, dở thì làm tiếp được: lần chạy gần nhất được ghi vào last-job.json của dự án */
    private static final Set<String> RESUMABLE = Set.of("writer", "bridge", "omni", "flow");
    private static final com.fasterxml.jackson.databind.ObjectMapper M = new com.fasterxml.jackson.databind.ObjectMapper();

    private Path lastJobFile(String projectId) { return store.dir(projectId).resolve("last-job.json"); }

    private void remember(Job job) {
        try { ProjectStore.writeJson(M, lastJobFile(job.projectId), job.summary()); }
        catch (java.io.IOException e) { LOG.warn("Không ghi được last-job.json của {}: {}", job.projectId, e.toString()); }
    }

    /** Lần chạy gần nhất còn ghi trên đĩa (dùng khi vừa mở lại app), dạng Job.summary(); null = chưa chạy gì. Đang chạy mà app mất điện thì tính là tạm dừng. */
    public Map<String, Object> remembered(String projectId) {
        try {
            if (!java.nio.file.Files.exists(lastJobFile(projectId))) return null;
            Map<String, Object> m = M.readValue(lastJobFile(projectId).toFile(), new com.fasterxml.jackson.core.type.TypeReference<java.util.LinkedHashMap<String, Object>>() { });
            if (!List.of("DONE", "FAILED", "CANCELLED", "PAUSED").contains(String.valueOf(m.get("status")))) {
                m.put("status", "PAUSED");
                m.put("message", "App đã tắt khi việc này đang chạy.");
            }
            return m;
        } catch (java.io.IOException e) {
            return null;
        }
    }

    /** Job đang chạy của dự án (bất kỳ loại), hoặc null. */
    public Job running(String projectId) {
        for (Job j : jobs.values()) if (!j.finished() && j.projectId.equals(projectId)) return j;
        return null;
    }
}
