package studio.script;

import java.io.BufferedWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * Một tác vụ chạy nền (Writer, cầu nối, Omni). Giao diện hỏi định kỳ để lấy log mới.
 * Khác bản cũ: (1) mỗi lượt gọi Claude được ghi NGAY vào sổ chi phí của dự án (cost-ledger.jsonl), không chờ job xong —
 * app tắt giữa chừng không còn làm mất số; (2) log ghi song song ra data/projects/&lt;id&gt;/logs/; (3) log trong RAM có giới hạn.
 */
public class Job {
    /** QUEUED = đang xếp hàng chờ Omni rảnh (dự án khác đang chạy Omni) — tự chạy khi tới lượt, không coi là xong */
    public enum Status { RUNNING, WAITING_USER, DONE, FAILED, CANCELLED, PAUSED, QUEUED }

    public record Event(int seq, long time, String type, String text) {}

    /** Một câu hỏi đang chờ người dùng. Mỗi câu có ID riêng: câu trả lời phải ghi đúng ID, câu trả lời cho câu đã hết hạn bị từ chối. */
    public record Question(String id, String from, String text, long time) {}

    private static final int MAX_EVENTS = 20_000;
    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    public final String id;
    public final String projectId;
    public final String kind;
    public final long startedAt = System.currentTimeMillis();
    public volatile long endedAt;
    public volatile Status status = Status.RUNNING;
    public volatile String stage = "";
    public volatile String message = "";
    public volatile double cost = 0;
    public volatile long inputTokens, outputTokens, cacheReadTokens;
    public volatile int rateLimitHits = 0;
    public volatile boolean cancelRequested = false;
    /** hết giờ chạy ngầm / tắt app: việc dở thành TẠM DỪNG với lý do này (không phải người dùng bấm Dừng) */
    public volatile String stopReason;
    /** các tiến trình đang chạy (nhiều worker song song) và con cháu của chúng — để Dừng diệt hết */
    private final ProcessTree tree = new ProcessTree();
    private final Map<String, Question> pending = new LinkedHashMap<>();
    private final Map<String, CompletableFuture<String>> answers = new ConcurrentHashMap<>();
    private int questionSeq = 0;
    private final List<Event> events = new ArrayList<>();
    private int dropped = 0;
    private final CostLedger ledger;
    private BufferedWriter logFile;

    /** Tự động hoàn toàn: trả lời câu hỏi của Claude thay người (from, câu hỏi) → câu trả lời; null = hỏi người như cũ */
    public volatile java.util.function.BiFunction<String, String, String> autoAnswer;

    public Job(String id, String projectId, String kind, CostLedger ledger, Path logDir) {
        this.id = id;
        this.projectId = projectId;
        this.kind = kind;
        this.ledger = ledger;
        if (logDir != null) {
            try {
                Files.createDirectories(logDir);
                logFile = Files.newBufferedWriter(logDir.resolve(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"))
                        + "-" + kind + "-" + id + ".log"), StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            } catch (Exception ignored) {
                logFile = null;
            }
        }
    }

    /** type: info | stage | claude | tool | tool-result | pipeline | error | delta | user | question */
    public synchronized void log(String type, String text) {
        if (text == null) text = "";
        if (logFile != null && !type.equals("delta")) {
            try {
                logFile.write("[" + LocalDateTime.now().format(TS) + "] " + type + ": " + text.replace("\n", "\n    ") + "\n");
                logFile.flush();
            } catch (Exception ignored) {
            }
        }
        // gộp các mẩu stream liền nhau cho gọn
        if (type.equals("delta") && !events.isEmpty() && events.get(events.size() - 1).type().equals("delta")) {
            Event last = events.remove(events.size() - 1);
            String t = last.text() + text;
            if (t.length() > 40_000) t = "…" + t.substring(t.length() - 40_000);
            events.add(new Event(last.seq(), last.time(), "delta", t));
            return;
        }
        events.add(new Event(dropped + events.size(), System.currentTimeMillis(), type, text));
        if (events.size() > MAX_EVENTS) {
            int cut = MAX_EVENTS / 4;
            events.subList(0, cut).clear();
            dropped += cut;
        }
    }

    /** Sự kiện từ số thứ tự from (số toàn cục; phần đã bỏ khỏi RAM thì bắt đầu từ cái cũ nhất còn giữ). */
    public synchronized List<Event> since(int from) {
        if (events.isEmpty()) return List.of();
        // sự kiện delta cuối có thể còn đang lớn lên: luôn gửi lại sự kiện cuối
        int start = Math.max(0, Math.min(from - dropped, events.size() - 1));
        return new ArrayList<>(events.subList(start, events.size()));
    }

    public synchronized int size() { return dropped + events.size(); }

    public void addUsage(String model, long in, long out, long cRead, long cWrite) {
        addUsage(model, "", in, out, cRead, cWrite);
    }

    /** Cộng token của một lượt gọi và ghi ngay một dòng vào sổ chi phí (unit = đơn vị việc, vd. "EP01–EP04", "PLANS EP02-S3"). */
    public void addUsage(String model, String unit, long in, long out, long cRead, long cWrite) {
        double usd = Pricing.cost(model, in, out, cRead, cWrite);
        synchronized (this) {
            inputTokens += in + cWrite;
            outputTokens += out;
            cacheReadTokens += cRead;
            cost += usd;
        }
        if (ledger != null) ledger.append(projectId, new CostLedger.Row(System.currentTimeMillis(), id, kind, stage,
                unit == null ? "" : unit, model == null ? "" : model, in, out, cRead, cWrite, usd));
    }

    public synchronized void rateLimited() { rateLimitHits++; }

    // ------------------------------------------------------------------ hỏi người dùng

    /** Dừng luồng gọi để hỏi người dùng; trả về câu trả lời (hoặc null nếu job bị dừng). Nhiều worker có thể hỏi cùng lúc. */
    public String ask(String from, String text) throws InterruptedException {
        java.util.function.BiFunction<String, String, String> auto = autoAnswer;
        if (auto != null) { // Tự động hoàn toàn: không có người trả lời — trả lời theo phương án an toàn, ghi lại để sáng xem
            log("question", "[tự động]" + (from == null || from.isBlank() ? "" : " " + from + ":") + " " + text);
            String a = auto.apply(from, text);
            log("user", "[tự động] " + a);
            return a;
        }
        Question q;
        CompletableFuture<String> f = new CompletableFuture<>();
        synchronized (this) {
            q = new Question("q" + (++questionSeq), from, text, System.currentTimeMillis());
            pending.put(q.id(), q);
            answers.put(q.id(), f);
            status = Status.WAITING_USER;
        }
        log("question", "[" + q.id() + "]" + (from == null || from.isBlank() ? "" : " " + from + ":") + " " + text);
        try {
            while (true) {
                if (cancelRequested) return null;
                try {
                    return f.get(1, TimeUnit.SECONDS);
                } catch (TimeoutException ignored) {
                } catch (java.util.concurrent.ExecutionException e) {
                    return null;
                }
            }
        } finally {
            synchronized (this) {
                pending.remove(q.id());
                answers.remove(q.id());
                if (pending.isEmpty() && status == Status.WAITING_USER) status = Status.RUNNING;
            }
        }
    }

    /** Trả lời đúng câu hỏi có ID này. Ném lỗi nếu câu hỏi không còn chờ (đã trả lời / đã hết hạn). */
    public void answer(String questionId, String text) {
        CompletableFuture<String> f;
        synchronized (this) {
            if (questionId == null || questionId.isBlank()) {
                if (pending.size() != 1) throw new IllegalArgumentException("Thiếu ID câu hỏi.");
                questionId = pending.keySet().iterator().next();
            }
            if (!pending.containsKey(questionId))
                throw new IllegalArgumentException("Câu hỏi " + questionId + " đã được trả lời hoặc đã hết hạn — không nhận câu trả lời cũ.");
            f = answers.get(questionId);
        }
        log("user", "[" + questionId + "] " + text);
        f.complete(text);
    }

    public synchronized List<Question> questions() {
        return new ArrayList<>(pending.values());
    }

    /** Ghi nhận tiến trình vừa mở cho việc này; việc đã bị dừng trong lúc mở thì tắt ngay. */
    void own(Process p) {
        tree.own(p.toHandle());
        if (cancelRequested) tree.kill(KILL_MS);
    }

    /** Nhớ các tiến trình con cháu đang có, quên tiến trình đã thoát (JobRegistry gọi đều đặn khi việc đang chạy, và ngay khi một tiến trình xong). */
    void trackProcesses() { tree.scan(); }

    /** Việc đã xong: trả nhóm tiến trình nếu đã trống. */
    void releaseGroup() { tree.release(); }

    boolean hasGroup() { return tree.hasGroup(); }

    /** Tắt những gì việc này (đã xong) còn để chạy ngầm. */
    void killLeftovers() { tree.kill(KILL_MS); }

    private static final long KILL_MS = 5_000;

    /** Dừng vì hết giờ / tắt app: như Dừng, nhưng trạng thái cuối là TẠM DỪNG kèm lý do. */
    void stop(String reason) {
        stopReason = reason;
        cancel();
    }

    public void cancel() {
        cancelRequested = true;
        synchronized (this) {
            if (status == Status.QUEUED) { // chưa chạy: bỏ khỏi hàng chờ luôn
                status = stopReason == null ? Status.CANCELLED : Status.PAUSED;
                message = stopReason == null ? "Đã bỏ khỏi hàng chờ Omni." : stopReason;
                log("info", message);
                closeLog();
                return;
            }
        }
        answers.values().forEach(f -> f.complete(null));
        tree.kill(KILL_MS);
    }

    public boolean finished() {
        return status == Status.DONE || status == Status.FAILED || status == Status.CANCELLED || status == Status.PAUSED;
    }

    /** gọi khi việc kết thúc, mọi kiểu (JobRegistry ghi lại để lần mở app sau còn biết) */
    volatile java.util.function.Consumer<Job> onEnd;

    synchronized void closeLog() {
        endedAt = System.currentTimeMillis();
        if (onEnd != null) onEnd.accept(this);
        if (logFile != null) {
            try {
                logFile.write("[" + LocalDateTime.now().format(TS) + "] end: " + status + " " + message + String.format(" · ≈ $%.2f", cost) + "\n");
                logFile.close();
            } catch (Exception ignored) {
            }
            logFile = null;
        }
    }

    public Map<String, Object> summary() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("projectId", projectId);
        m.put("kind", kind);
        m.put("status", status.name());
        m.put("stage", stage);
        m.put("message", message);
        m.put("cost", cost);
        m.put("inputTokens", inputTokens);
        m.put("outputTokens", outputTokens);
        m.put("cacheReadTokens", cacheReadTokens);
        m.put("rateLimitHits", rateLimitHits);
        m.put("startedAt", startedAt);
        m.put("endedAt", endedAt);
        return m;
    }
}
