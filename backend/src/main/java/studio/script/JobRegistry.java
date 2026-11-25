package studio.script;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Component
public class JobRegistry {
    private final Map<String, Job> jobs = new ConcurrentHashMap<>();
    private final Map<String, String> lastByProjectKind = new ConcurrentHashMap<>();
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private final CostLedger ledger;
    private final ProjectStore store;

    public JobRegistry(CostLedger ledger, ProjectStore store) {
        this.ledger = ledger;
        this.store = store;
    }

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
        evictOld();
        for (Job j : jobs.values()) {
            if (!j.finished() && j.projectId.equals(projectId))
                throw new IllegalStateException("Dự án đang chạy " + label(j.kind) + (j.stage == null || j.stage.isBlank() ? "" : " — " + j.stage)
                        + ". Chờ xong (xem nhật ký tác vụ) hoặc bấm Dừng rồi làm lại.");
            // CLAUDE.md của Omni: "Không chạy hai lần build cùng lúc"
            if (!j.finished() && kind.equals("omni") && j.kind.equals("omni"))
                throw new IllegalStateException("Đang có một lần chạy Omni khác (dự án " + j.projectId + "). Omni không được chạy hai bản cùng lúc.");
        }
        Job job = new Job(UUID.randomUUID().toString().substring(0, 8), projectId, kind, ledger, store.dir(projectId).resolve("logs"));
        jobs.put(job.id, job);
        lastByProjectKind.put(projectId + "|" + kind, job.id);
        pool.submit(() -> {
            try {
                work.run(job);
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
            }
        });
        return job;
    }

    /** Bỏ khỏi RAM các job đã xong quá 24 giờ (trừ job mới nhất của mỗi dự án/loại). Log vẫn còn trong file. */
    private void evictOld() {
        long limit = System.currentTimeMillis() - 24L * 3600 * 1000;
        jobs.values().removeIf(j -> j.finished() && j.endedAt > 0 && j.endedAt < limit
                && !j.id.equals(lastByProjectKind.get(j.projectId + "|" + j.kind)));
    }

    public Job get(String id) { return jobs.get(id); }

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

    /** Job đang chạy của dự án (bất kỳ loại), hoặc null. */
    public Job running(String projectId) {
        for (Job j : jobs.values()) if (!j.finished() && j.projectId.equals(projectId)) return j;
        return null;
    }
}
