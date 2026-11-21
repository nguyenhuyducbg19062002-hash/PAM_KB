package studio.script;

import com.anthropic.core.JsonValue;
import com.anthropic.models.messages.ContentBlock;
import com.anthropic.models.messages.ContentBlockParam;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageParam;
import com.anthropic.models.messages.StopReason;
import com.anthropic.models.messages.Tool;
import com.anthropic.models.messages.ToolResultBlockParam;
import com.anthropic.models.messages.ToolUseBlock;
import com.anthropic.models.messages.Usage;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Bước Omni: chạy Omni-Flash-Pipeline Nhánh B (bản gốc của sếp, engines/omni-flash-b, KHÔNG sửa). Mỗi khi pipeline dừng với
 * EXIT 10 ("VIỆC CỦA CLAUDE"), app giao việc của STAGE đó cho Claude rồi chạy lại pipeline, lặp tới khi xuất đủ 6 file (EXIT 0).
 * Làm đúng quy trình "Chạy pipeline" trong CLAUDE.md của engine: phim dài thì PLANS làm pilot cảnh đầu, rồi các cảnh còn lại
 * chia cho nhiều agent theo đợt, mỗi agent một bản sao riêng (--author-copy / --merge-author), giữa các đợt ghi HANDOFF.md.
 */
@Service
public class PipelineService {
    public static final List<String> SIX = List.of("FINAL_VIDEO_PROMPTS.txt", "all-video-prompts.xlsx",
            "reference-id-list.txt", "reference-prompts.txt", "reference-prompts.xlsx", "voice-overlay.xlsx");

    private static final int MAX_ROUNDS = 80;
    private static final int MAX_TURNS_PER_STAGE = 150;
    /** quá ngưỡng này thì kết thúc hội thoại, chạy lại pipeline (nó tự báo phần việc còn lại) */
    private static final long CONTEXT_SOFT_LIMIT = 450_000;
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final SettingsStore settings;
    private final ProjectStore store;
    private final ClaudeService claude;
    private final RulesStore rules;
    private final ClaudeCli cli;
    private final RenderLedger renders;
    private final Object copyLock = new Object();

    public PipelineService(SettingsStore settings, ProjectStore store, ClaudeService claude, RulesStore rules, ClaudeCli cli,
                           RenderLedger renders) {
        this.settings = settings;
        this.store = store;
        this.claude = claude;
        this.rules = rules;
        this.cli = cli;
        this.renders = renders;
    }

    public void run(Job job, String projectId, boolean fresh) throws Exception {
        Settings s = settings.get();
        Path root = Engines.omni(s);
        if (!Files.isRegularFile(root.resolve("run-pipeline.mjs")))
            throw new IllegalStateException("Không thấy run-pipeline.mjs trong " + root + ". Kiểm tra đường dẫn Omni trong Cài đặt.");
        String node = findNode();
        Project p = store.get(projectId);
        if (fresh) {
            p.film = "";
            p.deliveredTo = "";
            p.omniStage = "";
        }
        Path script = store.inputDir(projectId).resolve(ProjectStore.SCRIPT);
        Path chars = store.inputDir(projectId).resolve(ProjectStore.CHARACTERS);
        if (p.film.isBlank() && (!Files.exists(script) || !Files.exists(chars) || Files.size(script) < 50 || Files.size(chars) < 20))
            throw new IllegalStateException("Chưa có kịch bản hoặc danh sách nhân vật trong input/ của dự án. Duyệt kịch bản Writer (cầu nối) hoặc dán kịch bản có sẵn trước.");

        String ruleBlock = rules.block(p.ruleIds);
        if (ruleBlock.isBlank()) throw new IllegalStateException("Chưa chọn bộ quy chuẩn nội dung nào — quy chế làm video bắt buộc ở mọi bước.");
        String claudeMd = Files.readString(root.resolve("CLAUDE.md"), StandardCharsets.UTF_8);
        String system = systemPrompt(claudeMd, claude.useCli())
                + "\n\n===== CONTENT COMPLIANCE (applies to every prompt, plan, description and reference you write) =====\n" + ruleBlock;
        String lastStageText = null;
        int sameStage = 0;

        for (int round = 1; round <= MAX_ROUNDS; round++) {
            checkCancel(job);
            checkBudget(job, s);
            if (!p.film.isBlank()) applyPromptStyle(job, root, p);
            List<String> cmd = new ArrayList<>(List.of(node, "run-pipeline.mjs"));
            if (p.film.isBlank()) cmd.addAll(List.of("--script", script.toString(), "--characters", chars.toString()));
            else cmd.add(p.film);
            job.stage = "Chạy pipeline (vòng " + round + ")";
            job.log("stage", "▶ node run-pipeline.mjs " + (p.film.isBlank() ? "--script … --characters …" : p.film));
            AgentTools.ProcResult r = AgentTools.exec(cmd, root, job, 60);
            checkCancel(job);
            job.log("pipeline", AgentTools.tail(r.out(), 6000));

            if (p.film.isBlank()) {
                Matcher m = Pattern.compile("\\[([^\\]\\s]+)\\] ===").matcher(r.out());
                if (m.find()) {
                    p.film = m.group(1);
                    store.save(p);
                    job.log("info", "Tên phim trong pipeline: " + p.film);
                    // kiểu prompt phải đặt trước khi viết plan (ghim của template có sẵn ngay khi tạo phim)
                    applyPromptStyle(job, root, p);
                }
            }
            String stage = match(r.out(), "^STAGE: (\\w+)");
            if (stage != null) job.stage = "Bước " + stage;
            p.omniStage = r.code() == 0 ? "DONE" : stage == null ? "EXIT " + r.code() : stage;
            store.save(p);
            boolean repeat = stageBlock(r.out()).equals(lastStageText);
            appendStat(projectId, p.omniStage, r.code(), repeat, job.cost);

            if (r.code() == 0) {
                deliver(job, root, p);
                return;
            }
            if (r.code() == 3) throw new IllegalStateException("Máy thiếu Node/Python/openpyxl. Chạy `node setup-check.mjs` trong thư mục pipeline.");
            if (r.code() != 10 && r.code() != 2)
                throw new IllegalStateException("Pipeline lỗi (exit " + r.code() + "). Xem log phía trên.");
            if (p.film.isBlank())
                throw new IllegalStateException("Không xác định được tên phim từ output của pipeline.");

            // cùng một yêu cầu lặp lại nhiều lần: Claude không xử lý được, dừng để người dùng xem
            String key = stageBlock(r.out());
            sameStage = key.equals(lastStageText) ? sameStage + 1 : 0;
            lastStageText = key;
            if (sameStage >= 3) {
                job.status = Job.Status.PAUSED;
                job.message = "Bước " + stage + " lặp lại 4 lần mà chưa qua. Xem log, chỉnh tay hoặc bấm Tiếp tục.";
                job.log("error", job.message);
                appendHandoff(root, p.film, "Dừng: bước " + stage + " lặp lại 4 lần với cùng yêu cầu.\n\n```\n" + AgentTools.tail(key, 3000) + "\n```");
                return;
            }

            String task = (r.code() == 2
                    ? "The pipeline stopped with EXIT 2: it needs a decision from the USER. Read the message, inspect what you need, then ask the user a clear question in Vietnamese and apply the answer (e.g. edit the input copy in input-" + p.film + "/, never the originals).\n\n"
                    : "The pipeline stopped with EXIT 10. Do exactly the work described under VIỆC CỦA CLAUDE below.\n\n")
                    + "Film: " + p.film + "\nWorkspace: production-" + p.film + "/\n\n--- pipeline output ---\n"
                    + AgentTools.tail(r.out(), 60_000);
            if ("PLANS".equals(stage) && r.code() == 10 && s.parallelWorkers > 1
                    && runPlansParallel(job, root, node, system, p.film, s)) continue;
            runAgent(job, root, node, system, task, s, "", null, p.film, stage == null ? "" : stage);
        }
        job.status = Job.Status.PAUSED;
        job.message = "Đã chạy " + MAX_ROUNDS + " vòng mà chưa xong. Bấm Tiếp tục để chạy tiếp.";
        job.log("error", job.message);
    }

    // ------------------------------------------------------------------ bước PLANS chạy song song

    /**
     * PLANS (phần tốn nhất): pilot làm cảnh đầu trong workspace chính và ghi PILOT-LESSONS.md; sau đó mỗi cảnh còn lại giao cho
     * một Claude riêng trong bản sao riêng, chạy theo đợt (Cài đặt: parallelWorkers, CLAUDE.md gợi ý 5–8). Trả về false nếu không
     * nên chạy song song (phim ngắn / có file plan hỏng cần một agent sửa tuần tự).
     * Khác bản cũ: chạm hạn mức gói Claude thì dừng cả đợt (không sinh worker mới để rồi chết ngay); worker lỗi giữa chừng mà file
     * plan của nó đã qua --check thì vẫn gộp về; worker chỉ đọc plan của pilot làm mẫu (không đọc mọi plan đã xong).
     */
    private boolean runPlansParallel(Job job, Path root, String node, String system, String film, Settings s) throws Exception {
        Path ws = root.resolve("production-" + film);
        AgentTools.ProcResult st = AgentTools.exec(List.of(node, "tools/plan-status.mjs", "--json"), ws, job, 5);
        JsonNode j;
        try {
            String out = st.out();
            j = JSON.readTree(out.substring(out.indexOf('{'), out.lastIndexOf('}') + 1));
        } catch (Exception e) {
            job.log("info", "Không đọc được plan-status, làm tuần tự.");
            return false;
        }
        if (j.path("problems").size() > 0) return false; // có file plan hỏng: để một agent sửa tuần tự
        LinkedHashMap<String, List<String>> scenes = new LinkedHashMap<>();
        for (JsonNode r : j.path("runs"))
            scenes.computeIfAbsent(r.path("scene").asText(), k -> new ArrayList<>())
                    .add(r.path("from").asText() + "-" + r.path("to").asText() + " (" + r.path("count").asText() + " segment)");
        if (scenes.size() <= 1) return false;

        String pilotScene = pilotScene(ws);
        if (j.path("planned").asInt(0) == 0 || pilotScene == null) {
            String scene = scenes.keySet().iterator().next();
            job.stage = "Bước PLANS — pilot cảnh " + scene;
            job.log("stage", "▶ Pilot: một Claude làm cảnh " + scene + " trước để rút bài học gate, sau đó các cảnh còn lại chạy song song.");
            runAgent(job, root, node, system, workerTask(film, scene, scenes.get(scene), "production-" + film, true, null), s,
                    "pilot " + scene, null, film, "PLANS");
            appendHandoff(root, film, "Pilot cảnh " + scene + " xong (xem planning/PILOT-LESSONS.md).");
            return true;
        }

        int n = Math.min(s.parallelWorkers, scenes.size());
        job.stage = "Bước PLANS — " + scenes.size() + " cảnh, " + n + " Claude song song";
        job.log("stage", "▶ Chạy song song: " + scenes.size() + " cảnh còn thiếu plan, " + n + " Claude cùng lúc (mẫu: plan pilot " + pilotScene + ").");
        String run = Long.toString(System.currentTimeMillis() % 1_000_000, 36);
        ExecutorService pool = Executors.newFixedThreadPool(n);
        AtomicInteger done = new AtomicInteger();
        AtomicBoolean stopNew = new AtomicBoolean(false);
        List<String> merged = java.util.Collections.synchronizedList(new ArrayList<>());
        List<String> failed = java.util.Collections.synchronizedList(new ArrayList<>());
        List<Future<?>> futures = new ArrayList<>();
        for (var e : scenes.entrySet()) {
            futures.add(pool.submit(() -> {
                String scene = e.getKey();
                if (stopNew.get() || job.cancelRequested) return null;
                String name = "ss" + run + "-" + scene.replaceAll("[^A-Za-z0-9._-]", "_");
                Path base = root.resolve("work").resolve(film + "-" + name);
                String copy = "work/" + film + "-" + name + "/production-" + film;
                boolean ok = false;
                try {
                    checkCancel(job);
                    checkBudget(job, s);
                    authorCopy(job, root, node, film, name);
                    String abs = root.resolve(copy).toAbsolutePath().normalize().toString().replace('\\', '/');
                    String task = workerTask(film, scene, e.getValue(), copy, false, pilotScene)
                            + "\nShell note: for Bash commands always cd with the ABSOLUTE path: cd \"" + abs + "\" (the shell may already be inside your copy, so a relative cd fails).";
                    try {
                        runAgent(job, root, node, system, task, s, scene, copy, film, "PLANS");
                        ok = true;
                    } catch (ClaudeCli.RateLimitPause | BudgetPause | ClaudeService.CancelledException stop) {
                        if (!(stop instanceof ClaudeService.CancelledException)) stopNew.set(true);
                        // việc đã làm xong trước khi bị ngắt vẫn được giữ nếu file plan đã qua --check
                        if (!job.cancelRequested && salvage(job, root, node, film, scene, copy)) mergeCopy(job, root, node, film, scene, name, merged);
                        throw stop;
                    } catch (Exception err) {
                        job.log("error", "[" + scene + "] worker lỗi: " + err.getMessage());
                        if (salvage(job, root, node, film, scene, copy)) mergeCopy(job, root, node, film, scene, name, merged);
                        else failed.add(scene);
                        return null;
                    }
                    if (ok) mergeCopy(job, root, node, film, scene, name, merged);
                    job.stage = "Bước PLANS — song song: " + done.incrementAndGet() + "/" + scenes.size() + " cảnh xong";
                    return null;
                } finally {
                    removeCopy(job, root, base);
                }
            }));
        }
        pool.shutdown();
        RuntimeException stop = null;
        for (var f : futures) {
            try {
                f.get();
            } catch (java.util.concurrent.ExecutionException ex) {
                Throwable c = ex.getCause();
                if (c instanceof ClaudeCli.RateLimitPause || c instanceof BudgetPause || c instanceof ClaudeService.CancelledException) {
                    if (stop == null || c instanceof ClaudeCli.RateLimitPause) stop = (RuntimeException) c;
                } else job.log("error", "Một worker lỗi: " + c.getMessage() + " (cảnh đó sẽ được làm lại ở vòng sau)");
            }
        }
        appendHandoff(root, film, "Đợt song song " + run + ": gộp " + merged.size() + "/" + scenes.size() + " cảnh"
                + (merged.isEmpty() ? "" : " (" + String.join(", ", merged) + ")")
                + (failed.isEmpty() ? "" : "\n- Chưa xong, làm lại ở vòng sau: " + String.join(", ", failed))
                + (stop instanceof ClaudeCli.RateLimitPause ? "\n- Tạm dừng: gói Claude chạm hạn mức." : stop instanceof BudgetPause ? "\n- Tạm dừng: chạm giới hạn chi phí." : ""));
        if (stop != null) throw stop;
        job.log("info", "Đợt song song xong: " + merged.size() + "/" + scenes.size() + " cảnh đã gộp. Chạy lại pipeline để kiểm tra.");
        return true;
    }

    /** Cảnh pilot = cảnh có PILOT-LESSONS.md nói tới, lấy theo file plan cũ nhất trong planning/full-plan/ (null nếu chưa có). */
    private static String pilotScene(Path ws) {
        Path dir = ws.resolve("planning").resolve("full-plan");
        if (!Files.isRegularFile(ws.resolve("planning").resolve("PILOT-LESSONS.md")) || !Files.isDirectory(dir)) return null;
        try (var s = Files.list(dir)) {
            return s.filter(f -> f.getFileName().toString().matches("sc-.+\\.mjs"))
                    .min((a, b) -> {
                        try { return Files.getLastModifiedTime(a).compareTo(Files.getLastModifiedTime(b)); } catch (Exception e) { return 0; }
                    })
                    .map(f -> f.getFileName().toString().replaceAll("^sc-|\\.mjs$", "")).orElse(null);
        } catch (Exception e) {
            return null;
        }
    }

    private static String workerTask(String film, String scene, List<String> ranges, String copy, boolean pilot, String pilotScene) {
        String lessons = "production-" + film + "/planning/PILOT-LESSONS.md";
        return (pilot
                ? "You are the PILOT plan author. Write the creative plan for the FIRST scene only, so the other scenes can be written in parallel afterwards from your lessons.\n"
                : "You are one of several plan authors working IN PARALLEL. Your ONLY job is the creative plan for ONE scene.\n")
                + "Film: " + film + "\nScene: " + scene + "\nSegments (allIndex ranges): " + String.join(", ", ranges) + "\n"
                + "Your workspace: " + copy + "/" + (pilot ? " (the main workspace)" : " (your private copy; its planning/full-plan/ starts empty)") + "\n\n"
                + "Steps:\n"
                + "1. Read " + copy + "/planning/AUTHOR-BRIEF.md carefully (the author rules)."
                + (pilot ? "\n" : " Also read " + lessons + " and, as the one worked example, the pilot's finished plan production-" + film
                + "/planning/full-plan/sc-" + pilotScene + ".mjs (read only; do not read the other finished plans).\n")
                + "2. Look at your segments: run `node tools/_show-full.mjs <from> <to>` in " + copy + " for each range.\n"
                + "3. Write " + copy + "/planning/full-plan/sc-" + scene + ".mjs with a plan for every one of these segments and nothing else.\n"
                + "4. Check it: `node tools/build-full-video-prompts.mjs --check planning/full-plan/sc-" + scene + ".mjs` in " + copy + ". "
                + "Read ALL the failures it reports and fix them together in one pass before checking again; repeat until it passes.\n"
                + (pilot
                ? "5. Write " + lessons + ": a short list (Vietnamese or English) of the gate failures you hit and how you fixed them, plus conventions the other authors must follow for consistency.\n"
                : "")
                + "Do not write anything for other scenes. Do not run run-pipeline.mjs (the app merges and re-runs). End with a one-line Vietnamese summary.";
    }

    /** Tạo bản sao cho tác giả bằng lệnh của engine; nếu engine không tạo được liên kết tới production/ (Windows từ chối junction)
     *  thì app tự nối bằng `mklink /J`, không được nữa thì chép engine vào bản sao (đánh dấu .engine-copy). Engine không bị sửa. */
    private void authorCopy(Job job, Path root, String node, String film, String name) throws Exception {
        synchronized (copyLock) {
            Path base = root.resolve("work").resolve(film + "-" + name);
            AgentTools.ProcResult c = AgentTools.exec(List.of(node, "run-pipeline.mjs", film, "--author-copy", name), root, job, 10);
            if (c.code() == 0 && Files.exists(base.resolve("production"))) return;
            if (Files.isDirectory(base.resolve("production-" + film).resolve("planning")) && !Files.exists(base.resolve("production"))) {
                Process mk = new ProcessBuilder("cmd", "/c", "mklink", "/J", base.resolve("production").toString(), root.resolve("production").toString())
                        .redirectErrorStream(true).start();
                mk.getInputStream().readAllBytes();
                if (mk.waitFor() == 0 && Files.exists(base.resolve("production"))) {
                    job.log("info", "[" + name + "] engine không tạo được liên kết — app đã nối bằng mklink /J.");
                    return;
                }
                copyTree(root.resolve("production"), base.resolve("production"));
                Files.writeString(base.resolve("production").resolve(".engine-copy"), "copied by Script Studio 2\n");
                job.log("info", "[" + name + "] không nối được engine — đã chép engine vào bản sao.");
                return;
            }
            removeCopy(job, root, base);
            c = AgentTools.exec(List.of(node, "run-pipeline.mjs", film, "--author-copy", name), root, job, 10);
            if (c.code() != 0) throw new IllegalStateException("Không tạo được bản sao " + name + ": " + AgentTools.tail(c.out(), 400));
        }
    }

    /** File plan của cảnh trong bản sao đã qua --check? (để giữ việc đã xong của worker bị ngắt) */
    private boolean salvage(Job job, Path root, String node, String film, String scene, String copy) {
        try {
            Path f = root.resolve(copy).resolve("planning").resolve("full-plan").resolve("sc-" + scene + ".mjs");
            if (!Files.isRegularFile(f)) return false;
            AgentTools.ProcResult r = AgentTools.exec(List.of(node, "tools/build-full-video-prompts.mjs", "--check",
                    "planning/full-plan/sc-" + scene + ".mjs"), root.resolve(copy), null, 5);
            if (r.code() == 0) {
                job.log("info", "[" + scene + "] worker bị ngắt nhưng file plan đã qua --check — giữ lại.");
                return true;
            }
        } catch (Exception ignored) {
        }
        return false;
    }

    private void mergeCopy(Job job, Path root, String node, String film, String scene, String name, List<String> merged) throws Exception {
        synchronized (copyLock) {
            AgentTools.ProcResult mg = AgentTools.exec(List.of(node, "run-pipeline.mjs", film, "--merge-author", name), root, job, 10);
            job.log(mg.code() == 0 ? "info" : "error", "[" + scene + "] " + AgentTools.tail(mg.out(), 600).strip());
            if (mg.code() == 0) merged.add(scene);
        }
    }

    /**
     * Thống kê từng vòng run-pipeline: data/projects/<id>/omni-stats.jsonl. Một dòng = pipeline vừa dừng ở STAGE nào,
     * có lặp lại đúng yêu cầu vòng trước không (= Claude chưa xử lý được), chi phí cộng dồn của job lúc đó.
     * Gộp lại (stageStats) cho biết bước nào ngốn tiền / thời gian / hay bị kẹt — bằng chứng để đề xuất sếp sửa engine.
     */
    private void appendStat(String projectId, String stage, int code, boolean repeat, double jobCost) {
        try {
            Path f = store.dir(projectId).resolve("omni-stats.jsonl");
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("ts", System.currentTimeMillis());
            row.put("stage", stage);
            row.put("code", code);
            row.put("repeat", repeat);
            row.put("jobCost", jobCost);
            Files.writeString(f, JSON.writeValueAsString(row) + "\n", StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (Exception ignored) {
        }
    }

    /** Gộp omni-stats.jsonl theo STAGE: số vòng, số lần lặp lại, phút làm việc của Claude (tới vòng kế tiếp), $ (chênh lệch). */
    public List<Map<String, Object>> stageStats(String projectId) {
        List<JsonNode> rows = new ArrayList<>();
        try {
            Path f = store.dir(projectId).resolve("omni-stats.jsonl");
            if (Files.exists(f))
                for (String l : Files.readAllLines(f, StandardCharsets.UTF_8))
                    if (!l.isBlank()) try { rows.add(JSON.readTree(l)); } catch (Exception ignored) {}
        } catch (Exception ignored) {
        }
        LinkedHashMap<String, double[]> acc = new LinkedHashMap<>();
        for (int i = 0; i < rows.size(); i++) {
            JsonNode r = rows.get(i);
            double[] a = acc.computeIfAbsent(r.path("stage").asText(), k -> new double[4]);
            a[0]++;
            if (r.path("repeat").asBoolean()) a[1]++;
            if (i + 1 < rows.size()) {
                JsonNode n = rows.get(i + 1);
                double dCost = n.path("jobCost").asDouble() - r.path("jobCost").asDouble();
                long dt = n.path("ts").asLong() - r.path("ts").asLong();
                // vòng kế thuộc job khác (chạy lại sau khi dừng) thì chi phí bị đặt lại về 0 — bỏ qua đoạn đó
                if (dCost >= 0 && dt < 6L * 3600 * 1000) { a[2] += dt / 60000.0; a[3] += dCost; }
            }
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (var e : acc.entrySet()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("stage", e.getKey());
            m.put("rounds", (int) e.getValue()[0]);
            m.put("repeats", (int) e.getValue()[1]);
            m.put("minutes", Math.round(e.getValue()[2] * 10) / 10.0);
            m.put("usd", Math.round(e.getValue()[3] * 100) / 100.0);
            out.add(m);
        }
        return out;
    }

    /** HANDOFF.md giữa các đợt (CLAUDE.md của engine): phần nào đã qua, phần nào dở, ghi chú cần hỏi chủ dự án. */
    private static void appendHandoff(Path root, String film, String text) {
        try {
            Path f = root.resolve("production-" + film).resolve("HANDOFF.md");
            String head = Files.exists(f) ? "" : "# HANDOFF — " + film + " (Script Studio ghi giữa các đợt)\n";
            Files.writeString(f, head + "\n## " + LocalDateTime.now().format(TS) + "\n\n- " + text + "\n", StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (Exception ignored) {
        }
    }

    private static void copyTree(Path src, Path dst) throws Exception {
        try (var walk = Files.walk(src)) {
            for (Path p : walk.toList()) {
                Path t = dst.resolve(src.relativize(p).toString());
                if (Files.isDirectory(p)) Files.createDirectories(t);
                else Files.copy(p, t, StandardCopyOption.REPLACE_EXISTING);
            }
        }
    }

    /** Xóa bản sao work/<film>-<tên>/: gỡ junction tới engine TRƯỚC (chỉ xóa liên kết), rồi mới xóa phần còn lại. */
    private void removeCopy(Job job, Path root, Path base) {
        try {
            if (!Files.exists(base)) return;
            Path junction = base.resolve("production");
            if (Files.exists(junction.resolve(".engine-copy"))) {
                try (var walk = Files.walk(junction)) {
                    for (Path p : walk.sorted(java.util.Comparator.reverseOrder()).toList()) Files.deleteIfExists(p);
                }
            } else if (Files.exists(junction, java.nio.file.LinkOption.NOFOLLOW_LINKS)) {
                new ProcessBuilder("cmd", "/c", "rmdir", junction.toString()).redirectErrorStream(true).start().waitFor();
            }
            if (Files.exists(junction, java.nio.file.LinkOption.NOFOLLOW_LINKS)) {
                job.log("info", "Giữ lại bản sao " + root.relativize(base) + " (không gỡ được liên kết engine, xóa tay sau).");
                return;
            }
            try (var walk = Files.walk(base)) {
                for (Path p : walk.sorted(java.util.Comparator.reverseOrder()).toList()) Files.deleteIfExists(p);
            }
            if (!Files.isDirectory(root.resolve("production")))
                job.log("error", "CẢNH BÁO: không thấy engine production/ sau khi dọn bản sao — kiểm tra thư mục pipeline!");
        } catch (Exception e) {
            job.log("info", "Không xóa được bản sao " + base + ": " + e.getMessage());
        }
    }

    // ------------------------------------------------------------------ hội thoại với Claude

    /** stageKey: tên STAGE của Omni (PLANS, SPECS, …) — để chọn model/effort riêng theo bước trong Cài đặt */
    private void runAgent(Job job, Path root, String node, String system, String task, Settings s,
                          String label, String writePrefix, String film, String stageKey) throws Exception {
        String unit = (stageKey == null ? "" : stageKey) + (label == null || label.isBlank() ? "" : " " + label);
        if (claude.useCli()) {
            runAgentCli(job, root, system, task, s, label, writePrefix, film, stageKey, unit.strip());
            return;
        }
        AgentTools tools = new AgentTools(root, job, node, label, writePrefix);
        List<Tool> defs = AgentTools.definitions();
        List<MessageParam> msgs = new ArrayList<>();
        msgs.add(MessageParam.ofUser(task));
        String tag = label == null || label.isEmpty() ? "" : "[" + label + "] ";
        job.log("claude", tag + "Claude bắt đầu làm việc" + (tag.isEmpty() ? " của bước này…" : "…"));

        for (int turn = 1; turn <= MAX_TURNS_PER_STAGE; turn++) {
            checkCancel(job);
            checkBudget(job, s);
            StringBuilder said = new StringBuilder();
            Message m = claude.stream(system, msgs, defs, 64000, job, said::append, s.modelFor(stageKey), s.effortFor(stageKey), unit.strip());
            msgs.add(m.toParam());
            if (!said.toString().isBlank()) job.log("claude", tag + said.toString().strip());

            StopReason sr = m.stopReason().orElse(StopReason.END_TURN);
            if (sr.equals(StopReason.REFUSAL))
                throw new IllegalStateException("Claude từ chối tiếp tục ở bước này (refusal). Xem lại nội dung kịch bản.");

            List<ToolUseBlock> uses = new ArrayList<>();
            for (ContentBlock b : m.content()) b.toolUse().ifPresent(uses::add);
            if (uses.isEmpty()) {
                if (sr.equals(StopReason.MAX_TOKENS)) {
                    msgs.add(MessageParam.ofUser("Your reply was cut off by the output limit. Continue, writing large files in smaller pieces."));
                    continue;
                }
                return; // Claude báo xong bước này
            }

            boolean truncated = sr.equals(StopReason.MAX_TOKENS);
            List<ContentBlockParam> results = new ArrayList<>();
            for (ToolUseBlock u : uses) {
                AgentTools.Result res;
                if (truncated) {
                    res = new AgentTools.Result("Not executed: the response hit the output-token limit, so this call may be incomplete. "
                            + "Split big files into several smaller write_file/edit_file calls.", true);
                } else {
                    res = tools.run(u.name(), toMap(u._input()));
                }
                if (res.error()) job.log("tool-result", tag + "⚠ " + u.name() + ": " + AgentTools.tail(res.text(), 600));
                results.add(ContentBlockParam.ofToolResult(ToolResultBlockParam.builder()
                        .toolUseId(u.id()).content(AgentTools.tail(res.text(), 120_000)).isError(res.error()).build()));
            }
            msgs.add(MessageParam.ofUserOfContentBlockParams(results));

            Usage us = m.usage();
            long ctx = us.inputTokens() + us.cacheReadInputTokens().orElse(0L) + us.cacheCreationInputTokens().orElse(0L);
            if (ctx > CONTEXT_SOFT_LIMIT) {
                job.log("info", tag + "Hội thoại đã dài (" + ctx / 1000 + "k token): kết thúc lượt này, chạy lại pipeline để lấy phần việc còn lại.");
                return;
            }
        }
        job.log("info", tag + "Đạt giới hạn " + MAX_TURNS_PER_STAGE + " lượt cho một bước; chạy lại pipeline để xem tiến độ.");
    }

    /**
     * Cùng việc với runAgent nhưng chạy bằng Claude Code (gói đăng ký): Claude Code tự lặp gọi công cụ.
     * Rào chắn ghi file bằng luật quyền của Claude Code (chế độ dontAsk): chỉ ghi vào production-<film>/ và input-<film>/
     * (trừ original/), worker song song chỉ ghi vào bản sao riêng; Bash chỉ cho các lệnh chỉ đọc + `node …`, cấm run-pipeline và
     * node -e. Câu hỏi cho người dùng: Claude kết thúc lượt bằng dòng "ASK_USER: …", app hỏi rồi nối tiếp hội thoại (--resume).
     */
    private void runAgentCli(Job job, Path root, String system, String task, Settings s,
                             String label, String writePrefix, String film, String stageKey, String unit) throws Exception {
        String tag = label == null || label.isEmpty() ? "" : "[" + label + "] ";
        job.log("claude", tag + "Claude (qua Claude Code, " + s.modelFor(stageKey) + ") bắt đầu làm việc" + (tag.isEmpty() ? " của bước này…" : "…"));
        ClaudeCli.Spec sp = new ClaudeCli.Spec();
        sp.cwd = root;
        sp.system = system;
        sp.appendSystem = true;
        sp.tools = "Read,Write,Edit,Glob,Grep,Bash";
        sp.persist = true;
        sp.maxTokens = 64000;
        sp.model = s.modelFor(stageKey);
        sp.effort = s.effortFor(stageKey);
        sp.unit = unit;
        // Luật đường dẫn viết TUYỆT ĐỐI (//d/…): luật tương đối của Claude Code tính theo thư mục hiện tại, mà `cd` trong Bash
        // giữ nguyên thư mục cho các lệnh sau → luật tương đối bị lệch. Luật tuyệt đối không phụ thuộc thư mục hiện tại.
        sp.allowed = new ArrayList<>(List.of("Read", "Glob", "Grep", "Bash(node:*)", "Bash(cd:*)", "Bash(pwd)",
                "Bash(ls:*)", "Bash(head:*)", "Bash(tail:*)", "Bash(wc:*)", "Bash(grep:*)"));
        if (writePrefix != null && !writePrefix.isBlank()) sp.allowed.add(editRule(root, writePrefix));
        else {
            sp.allowed.add(editRule(root, "production-" + film));
            sp.allowed.add(editRule(root, "input-" + film));
        }
        sp.disallowed = new ArrayList<>(List.of("Bash(*run-pipeline*)", "Bash(node -e:*)", "Bash(node --eval:*)",
                "Bash(node -p:*)", "Bash(node --print:*)", editRule(root, "input-" + film + "/original"),
                editRule(root, "production"), editRule(root, "production-template"), editRule(root, "examples"),
                editRule(root, "output"), editRule(root, "inbox")));
        sp.prompt = task;
        for (int asked = 0; asked <= 5; asked++) {
            checkCancel(job);
            checkBudget(job, s);
            if (s.maxCostPerRun > 0) sp.budget = Math.max(0.5, s.maxCostPerRun - job.cost);
            ClaudeCli.Reply r = cli.run(sp, job, null,
                    (name, in) -> job.log("tool", tag + toolLine(root, name, in)),
                    said -> { if (!said.isBlank()) job.log("claude", tag + said.strip()); },
                    err -> job.log("tool-result", tag + "⚠ " + AgentTools.tail(err, 600)));
            if ("refusal".equals(r.stopReason()))
                throw new IllegalStateException("Claude từ chối tiếp tục ở bước này (refusal). Xem lại nội dung kịch bản.");
            if (r.subtype().startsWith("error_max")) {
                job.log("info", tag + "Claude Code dừng lượt này (" + r.subtype() + "); chạy lại pipeline để xem tiến độ.");
                return;
            }
            Matcher m = Pattern.compile("(?m)^\\W*ASK_USER:\\s*(.+)$").matcher(r.text());
            if (!m.find()) return; // Claude báo xong bước này
            String a = job.ask(label, m.group(1).strip());
            if (a == null) throw new ClaudeService.CancelledException();
            sp.resume = r.sessionId();
            sp.prompt = "The user answered: " + a + "\nApply the answer and finish the work of this stage.";
        }
        job.log("info", tag + "Đã hỏi 5 lần trong một bước; chạy lại pipeline để xem tiến độ.");
    }

    /** Luật Edit(...) cho cả thư mục, dạng đường dẫn tuyệt đối của Claude Code: "//" + đường dẫn POSIX (D:\Dev\x → //d/Dev/x). */
    static String editRule(Path root, String rel) {
        String p = root.resolve(rel).toAbsolutePath().normalize().toString().replace('\\', '/');
        if (p.length() > 1 && p.charAt(1) == ':') p = "/" + Character.toLowerCase(p.charAt(0)) + p.substring(2);
        return "Edit(/" + p + "/**)";
    }

    private static String toolLine(Path root, String name, JsonNode in) {
        String v = switch (name) {
            case "Bash" -> in.path("command").asText();
            case "Read", "Write", "Edit" -> rel(root, in.path("file_path").asText());
            case "Glob", "Grep" -> in.path("pattern").asText() + (in.has("path") ? "  (trong " + rel(root, in.path("path").asText()) + ")" : "");
            default -> in.toString();
        };
        return name + ": " + AgentTools.tail(v, 300);
    }

    private static String rel(Path root, String p) {
        try {
            Path a = Path.of(p);
            return (a.isAbsolute() && a.startsWith(root) ? root.relativize(a).toString() : p).replace('\\', '/');
        } catch (Exception e) {
            return p;
        }
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> toMap(JsonValue v) {
        Object o = v.convert(Object.class);
        if (o instanceof Map<?, ?> m) return (Map<String, Object>) m;
        throw new IllegalArgumentException("Tool input is not an object");
    }

    private static String systemPrompt(String claudeMd, boolean cli) {
        if (cli) return """
                You are operating the Omni Flash Pipeline for "Script Studio", a desktop app that launches you through Claude Code \
                (print mode, no human at the keyboard). The app runs `node run-pipeline.mjs`, and whenever it stops with EXIT 10 \
                (STAGE + "VIỆC CỦA CLAUDE") or EXIT 2, it hands you that output. Do the owed work with your tools, verify it with the \
                check commands the stage names, and then end your turn with a short summary in Vietnamese of what you did and which \
                design decisions the producer should review. The app then re-runs the pipeline automatically.

                Ground rules:
                - Your working directory is the pipeline root; use paths relative to it. You may write only inside production-<film>/ \
                and input-<film>/ (never input-<film>/original/) — or, if the task gives you a private copy, only inside that copy. \
                Any other write is denied automatically: do not try to work around a denial.
                - Bash is for running Node scripts (`node <script> …`, optionally `cd <folder> && node <script> …`) and read-only \
                commands. Never run run-pipeline.mjs, never use node -e / --eval, never loosen a gate, never edit tools to make \
                something pass. Write .mjs files with Write/Edit, not with shell heredocs.
                - You have no sub-agents: where the pipeline guide suggests splitting work across agents, the app already does that \
                for PLANS; for other stages do the parts yourself, one file at a time. Keep each Write reasonably sized.
                - Read the files a stage points to (AUTHOR-BRIEF.md, worklists, reports, examples/selftest/) before writing. For long \
                worklists, read the parts you need (Grep / offset) rather than the whole file.
                - Asking the user: you cannot ask interactively. Only for decisions that truly belong to the user, finish \
                everything else, then end your turn with a last line exactly: `ASK_USER: <câu hỏi rõ ràng bằng tiếng Việt>`. The app \
                shows it to the user and resumes this conversation with the answer. Otherwise decide sensibly and record the decision \
                where the pipeline asks (e.g. "inferred").
                - If a stage is large, it is fine to finish part of it and end your turn: the pipeline will report what remains.

                The pipeline's own operating guide (CLAUDE.md) follows. Where it talks about the user typing "Chạy pipeline" \
                or about Claude Code features such as sub-agents, the app already handles that part.

                ===== CLAUDE.md =====
                """ + claudeMd;
        return """
                You are operating the Omni Flash Pipeline from inside "Script Studio", a desktop app. You replace Claude Code: \
                the app runs `node run-pipeline.mjs`, and whenever it stops with EXIT 10 (STAGE + "VIỆC CỦA CLAUDE") or EXIT 2, \
                it hands you that output. Do the owed work with your tools, verify it with the check commands the stage names \
                (via run_node), and then end your turn with a short summary in Vietnamese of what you did and which design \
                decisions the producer should review. The app then re-runs the pipeline automatically.

                Ground rules:
                - All paths are relative to the pipeline root. You cannot modify the engine (production/), production-template/, \
                examples/, inbox/, output/, root files, or the user's originals; work inside production-<film>/ and input-<film>/.
                - Never run run-pipeline.mjs yourself, never loosen a gate, never edit tools to make something pass.
                - You have no sub-agents: the app already splits PLANS across agents; for other stages do the parts yourself, \
                one file at a time. Keep each write_file reasonably sized.
                - Read the files a stage points to (AUTHOR-BRIEF.md, worklists, reports, examples/selftest/) before writing.
                - Use ask_user only for decisions that truly belong to the user; otherwise decide sensibly and record the \
                decision where the pipeline asks (e.g. "inferred").
                - If a stage is large, it is fine to finish part of it and end your turn: the pipeline will report what remains.

                The pipeline's own operating guide (CLAUDE.md) follows. Where it talks about the user typing "Chạy pipeline" \
                or about Claude Code features, the app already handles that part.

                ===== CLAUDE.md =====
                """ + claudeMd;
    }

    // ------------------------------------------------------------------ kiểu prompt + giao file

    /**
     * Kiểu prompt (Project.promptStyle) → ghim production-<phim>/source/prompt-style.json của engine:
     * "narrative" = giữ ghim của bản gốc (văn xuôi Nhánh B, sếp chọn 10/11) · "timeline" = cất ghim sang prompt-style.json.off
     * (engine ghi: bỏ file này thì prompt theo shot như trước, từng byte). Chỉ đổi được trước khi viết plan.
     */
    private void applyPromptStyle(Job job, Path root, Project p) {
        try {
            Path src = root.resolve("production-" + p.film).resolve("source");
            if (!Files.isDirectory(src)) return;
            Path pin = src.resolve("prompt-style.json");
            Path off = src.resolve("prompt-style.json.off");
            boolean narrative = !"timeline".equals(p.promptStyle);
            if (narrative && !Files.exists(pin)) {
                Path tpl = root.resolve("production-template").resolve("source").resolve("prompt-style.json");
                if (Files.exists(off)) Files.move(off, pin);
                else if (Files.exists(tpl)) Files.copy(tpl, pin);
                job.log("info", "Kiểu prompt: văn xuôi Nhánh B (ghim prompt-style.json của bản gốc).");
            } else if (!narrative && Files.exists(pin)) {
                Files.move(pin, off, StandardCopyOption.REPLACE_EXISTING);
                job.log("info", "Kiểu prompt: timeline theo shot — đã cất ghim văn xuôi sang prompt-style.json.off.");
            }
        } catch (Exception e) {
            job.log("error", "Không đặt được kiểu prompt: " + e.getMessage());
        }
    }

    private void deliver(Job job, Path root, Project p) throws Exception {
        Path out = root.resolve("output").resolve(p.film);
        Settings s = settings.get();
        String folderName = "KB " + p.name.replaceAll("[\\\\/:*?\"<>|]", "-").trim();
        Path dest = Path.of(s.deliverRoot).resolve(folderName);
        Files.createDirectories(dest);
        for (String sub : List.of("phim", "Ảnh tham chiếu", "Ảnh chờ duyệt/lỗi")) Files.createDirectories(dest.resolve(sub));
        int n = 0;
        for (String f : SIX) {
            Path src = out.resolve(f);
            if (Files.exists(src)) {
                Files.copy(src, dest.resolve(f), StandardCopyOption.REPLACE_EXISTING);
                n++;
            }
        }
        try {
            Path wroteDocx = ScriptDocx.write(scriptForDelivery(p), p.name, dest.resolve("Kịch bản.docx"));
            job.log("info", "Đã kèm " + wroteDocx.getFileName());
        } catch (Exception e) {
            job.log("error", "Không tạo được Kịch bản.docx: " + e.getMessage());
        }
        p.deliveredTo = dest.toString();
        p.omniStage = "DONE";
        store.save(p);
        try {
            int segs = renders.init(p, dest.resolve("all-video-prompts.xlsx"));
            job.log("info", "Bảng render: " + segs + " segment (tab ④ — ghi kết quả render từng segment để đo tỷ lệ render lại).");
        } catch (Exception e) {
            job.log("error", "Không lập được bảng render: " + e.getMessage());
        }
        job.stage = "Hoàn tất";
        job.message = "Đã giao " + n + "/6 file vào " + dest;
        job.log("stage", "✅ " + job.message + String.format("  ·  Chi phí lần chạy ≈ $%.2f", job.cost));
        job.status = Job.Status.DONE;
        job.log("info", "Báo cáo chi tiết (các quyết định cần duyệt): " + root.resolve("production-" + p.film).resolve("REPORT.md"));
    }

    /** Kịch bản để kèm vào thư mục giao: bản Writer đã duyệt (nguyên dạng) nếu có, không thì kịch bản đầu vào của dự án. */
    private String scriptForDelivery(Project p) throws Exception {
        Path w = store.dir(p.id).resolve("writer");
        try {
            WriterPipelineService.State st = new ObjectMapper()
                    .disable(com.fasterxml.jackson.databind.DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                    .readValue(w.resolve("state.json").toFile(), WriterPipelineService.State.class);
            if (st.approvedDraft != null && !st.approvedDraft.isBlank()) {
                Path f = w.resolve(st.approvedDraft).resolve("final script.md");
                if (Files.exists(f)) return Files.readString(f, StandardCharsets.UTF_8);
            }
        } catch (Exception ignored) {
        }
        return store.readText(p.id, ProjectStore.SCRIPT);
    }

    /** Thư mục production-<phim> của dự án trong engine (null nếu chưa chạy). */
    public Path workspace(Project p) {
        if (p.film == null || p.film.isBlank()) return null;
        return Engines.omni(settings.get()).resolve("production-" + p.film);
    }

    // ------------------------------------------------------------------ tiện ích

    private void checkCancel(Job job) {
        if (job.cancelRequested) throw new ClaudeService.CancelledException();
    }

    private void checkBudget(Job job, Settings s) {
        if (s.maxCostPerRun > 0 && job.cost >= s.maxCostPerRun) {
            job.status = Job.Status.PAUSED;
            job.message = String.format("Đã chạm giới hạn chi phí $%.2f cho một lần chạy. Bấm Tiếp tục để chạy tiếp (pipeline giữ nguyên tiến độ).", s.maxCostPerRun);
            job.log("error", job.message);
            throw new BudgetPause();
        }
    }

    public static class BudgetPause extends RuntimeException {
        public BudgetPause() { super("budget"); }
    }

    private static String match(String text, String re) {
        Matcher m = Pattern.compile(re, Pattern.MULTILINE).matcher(text);
        return m.find() ? m.group(1) : null;
    }

    private static String stageBlock(String out) {
        int i = out.indexOf("STAGE:");
        return i < 0 ? out : out.substring(i);
    }

    static String findNode() {
        Path bundled = Paths2.tool("node/node.exe");
        if (Files.isRegularFile(bundled)) return bundled.toAbsolutePath().toString();
        Path p = Env.which("node.exe");
        if (p != null) return p.toString();
        Path def = Path.of("C:\\Program Files\\nodejs\\node.exe");
        if (Files.isRegularFile(def)) return def.toString();
        throw new IllegalStateException("Không tìm thấy Node.js. Cài Node.js rồi mở lại app.");
    }
}
