package studio.script;

import org.springframework.core.io.FileSystemResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * API của PAM Studio. Ba luồng nghiệp vụ:
 * FULL   = IDEA → Writer Pipeline (QC độc lập) → chủ dự án duyệt → cầu nối → dự báo → Omni Nhánh B → 6 file → bảng render
 * WRITER = chỉ viết kịch bản (dừng sau duyệt)
 * SCRIPT = kịch bản + nhân vật có sẵn → kiểm đầu vào → dự báo → Omni → 6 file → bảng render
 */
@RestController
@RequestMapping("/api")
public class ApiController {
    private final SettingsStore settings;
    private final ProjectStore store;
    private final JobRegistry jobs;
    private final PipelineService pipeline;
    private final RulesStore rules;
    private final WriterPipelineService writer;
    private final BridgeService bridge;
    private final IdeaService ideas;
    private final ClaudeCli cli;
    private final CostLedger ledger;
    private final RenderLedger renders;
    private final ForecastService forecast;
    private final EpisodeMetaService episodes;
    private final VisualBible bible;
    private final ImportService importer;
    private final DialogHost dialogs;
    private final KbImportService kb;
    private final FlowConvertService flow;
    private final UpdateService updates;

    public ApiController(SettingsStore settings, ProjectStore store, JobRegistry jobs, PipelineService pipeline, RulesStore rules,
                         WriterPipelineService writer, BridgeService bridge, IdeaService ideas, ClaudeCli cli, CostLedger ledger,
                         RenderLedger renders, ForecastService forecast, EpisodeMetaService episodes, VisualBible bible,
                         ImportService importer, DialogHost dialogs, KbImportService kb, FlowConvertService flow, UpdateService updates) {
        this.flow = flow;
        this.updates = updates;
        this.kb = kb;
        this.dialogs = dialogs;
        this.importer = importer;
        this.episodes = episodes;
        this.bible = bible;
        this.settings = settings;
        this.store = store;
        this.jobs = jobs;
        this.pipeline = pipeline;
        this.rules = rules;
        this.writer = writer;
        this.bridge = bridge;
        this.ideas = ideas;
        this.cli = cli;
        this.ledger = ledger;
        this.renders = renders;
        this.forecast = forecast;
        jobs.onStopped(this::autoResume);
        jobs.autoAnswerFor(pid -> {
            try {
                if (!store.get(pid).fullAuto) return null;
                return (from, q) -> {
                    AutoPilot.note(store.dir(pid), "Claude hỏi" + (from == null || from.isBlank() ? "" : " (" + from + ")") + ": “"
                            + (q.length() > 300 ? q.substring(0, 300) + "…" : q) + "” → tự trả lời: chọn phương án an toàn cho hình ảnh, giữ đúng kịch bản.");
                    return AutoPilot.ANSWER;
                };
            } catch (Exception e) {
                return null;
            }
        });
    }

    // ------------------------------------------------------------------ tự động hoàn toàn (Project.fullAuto, AutoPilot)

    /** số lần đã tự chạy tiếp, theo dự án + nguyên nhân; xóa khi dự án chạy xong một bước trọn vẹn */
    private final Map<String, Integer> autoTries = new java.util.concurrent.ConcurrentHashMap<>();
    /** lệnh chạy lại bước "bridge" gần nhất của dự án (nhập bộ biên kịch / nhập từ nguồn có tham số riêng) */
    private final Map<String, java.util.concurrent.Callable<Job>> bridgeRestart = new java.util.concurrent.ConcurrentHashMap<>();

    /** Một job kết thúc mà chưa xong trọn: chế độ Tự động hoàn toàn thì tự chạy tiếp theo AutoPilot.plan; không thì như cũ (chờ người). */
    private void autoResume(Job job) {
        try {
            Project p = store.get(job.projectId);
            if (!p.fullAuto || !List.of("writer", "bridge", "omni").contains(job.kind)) return;
            AutoPilot.Why why = AutoPilot.why(job.status, job.message);
            AutoPilot.Plan plan = AutoPilot.plan(why);
            String key = p.id + "|" + why;
            int n = autoTries.merge(key, 1, Integer::sum);
            if (why == AutoPilot.Why.BUDGET) {
                double spent = spentSince(p);
                double night = settings.get().nightBudget;
                if (night <= 0 || spent >= night) {
                    stopAuto(p, String.format(java.util.Locale.ROOT, "Dừng: %s và %s ($%.2f). Sáng bấm Tiếp tục để chạy tiếp (tiến độ giữ nguyên).",
                            AutoPilot.label(why), night <= 0 ? "chưa đặt ngân sách một đêm trong Cài đặt" : "đã hết ngân sách một đêm", spent));
                    return;
                }
            }
            if (n > plan.maxTries()) {
                stopAuto(p, "Dừng: " + AutoPilot.label(why) + (plan.maxTries() > 0 ? " — đã tự chạy tiếp " + plan.maxTries() + " lần" : "")
                        + (job.message == null || job.message.isBlank() ? "" : ". Lý do cuối: " + job.message) + ". Cần người xem.");
                return;
            }
            AutoPilot.note(store.dir(p.id), "🔁 Bước " + job.kind + " dừng vì " + AutoPilot.label(why) + " → tự chạy tiếp sau "
                    + (plan.delayMs() >= 60_000 ? plan.delayMs() / 60_000 + " phút" : "vài giây") + " (lần " + n + "/" + plan.maxTries() + ").");
            job.log("info", "🤖 Tự động hoàn toàn: tự chạy tiếp sau " + (plan.delayMs() >= 60_000 ? plan.delayMs() / 60_000 + " phút" : "vài giây")
                    + " (" + AutoPilot.label(why) + ", lần " + n + "/" + plan.maxTries() + ").");
            jobs.later(() -> resumeKind(p.id, job.kind), plan.delayMs());
        } catch (Exception ignored) {
        }
    }

    private void resumeKind(String id, String kind) {
        try {
            Project p = store.get(id);
            if (!p.fullAuto || jobs.busy(id)) return;
            WriterPipelineService.State st = writer.state(id);
            switch (kind) {
                case "omni" -> startOmni(id, false, true);
                case "bridge" -> {
                    // nhập bộ biên kịch / nhập từ nguồn chạy lại đúng lệnh đã chạy (các tập đã dịch dùng lại); cầu nối Writer → Omni thì như cũ
                    var again = bridgeRestart.get(id);
                    if (again != null) again.call(); else if (!"SCRIPT".equals(p.mode)) startBridge(id, null);
                }
                case "writer" -> jobs.start(id, "writer", job -> writer.run(job, p), done -> afterWriter(id, done));
                default -> { }
            }
        } catch (Exception e) {
            try { AutoPilot.note(store.dir(id), "Không tự chạy tiếp được: " + e.getMessage()); } catch (Exception ignored) { }
        }
    }

    private double spentSince(Project p) {
        return ledger.rows(p.id).stream().filter(r -> r.ts() >= p.fullAutoSince).mapToDouble(CostLedger.Row::usd).sum();
    }

    /** dừng hẳn chuỗi tự động: ghi lý do và lập báo cáo sáng ngay (sáng dậy vẫn có báo cáo) */
    private void stopAuto(Project p, String why) {
        AutoPilot.note(store.dir(p.id), "⏹ " + why);
        writeMorningReport(p, "⏹ Chuỗi tự động DỪNG giữa chừng. " + why, null);
    }

    /** BAO-CAO-SANG.md ở thư mục dự án và (khi đã giao) thư mục giao */
    private void writeMorningReport(Project p, String state, java.nio.file.Path delivered) {
        try {
            String lengthWarning = null;
            try { lengthWarning = (String) forecast.forecast(p).get("lengthWarning"); } catch (Exception ignored) { }
            boolean qcFlag = AutoPilot.readLog(store.dir(p.id)).contains("CHƯA ĐẠT QC") && AutoPilot.logSince(AutoPilot.readLog(store.dir(p.id)), p.fullAutoSince, System.currentTimeMillis()).contains("CHƯA ĐẠT QC");
            List<String> checks = new ArrayList<>();
            java.nio.file.Path checkDir = delivered == null ? null : delivered.resolve(PipelineService.EXTRA_DIR).resolve(PipelineService.CHECKS_DIR);
            if (checkDir != null && Files.isDirectory(checkDir))
                try (var s = Files.list(checkDir)) { s.map(f -> PipelineService.EXTRA_DIR + "/" + PipelineService.CHECKS_DIR + "/" + f.getFileName()).sorted().forEach(checks::add); }
            String text = AutoPilot.report(p, state, AutoPilot.logSince(AutoPilot.readLog(store.dir(p.id)), p.fullAutoSince, System.currentTimeMillis()),
                    spentSince(p), settings.get().nightBudget, lengthWarning, qcFlag, delivered, checks);
            Files.writeString(store.dir(p.id).resolve(AutoPilot.REPORT), text, StandardCharsets.UTF_8);
            if (delivered != null && Files.isDirectory(delivered)) Files.writeString(PipelineService.extraDir(delivered).resolve(AutoPilot.REPORT), text, StandardCharsets.UTF_8);
        } catch (Exception ignored) {
        }
    }

    /** Omni xong trọn (đã giao 6 file): chế độ Tự động hoàn toàn thì lập báo cáo sáng trong thư mục giao */
    private void afterOmni(String id, Job done) throws Exception {
        Project p = store.get(id);
        autoTries.keySet().removeIf(k -> k.startsWith(id + "|"));
        // chỉ nhánh Omni: Seedance giao Excel clip 30s là xong, không tự cắt sang prompt Flow Omni ≤15s (tốn phí, Owner 2026-12-20)
        if (p.flowAfterOmni && Seedance.OMNI.equals(p.videoEngine) && p.deliveredTo != null && !p.deliveredTo.isBlank() && Files.isDirectory(Path.of(p.deliveredTo))) {
            // khuôn prompt ngắn đã test (≤5 cú, FIXED STAGING, khóa trái/phải) — chạy lại thì clip đã chuyển được dùng lại
            Path src = Path.of(p.deliveredTo), out = flowOut(src);
            done.log("info", "⏭ Viết lại prompt theo khuôn ngắn (Flow Omni) → " + out);
            jobs.start(id, "flow", job -> flow.run(job, p, src, out, 0));
        }
        if (!p.fullAuto) return;
        java.nio.file.Path dest = p.deliverDest(settings.get().deliverRoot);
        AutoPilot.note(store.dir(id), "✅ Omni xong, đã giao bộ 6 file.");
        writeMorningReport(p, "✅ Xong: kịch bản → prompt → bộ 6 file đã giao.", Files.isDirectory(dest) ? dest : null);
        done.log("info", "🤖 Đã lập BAO-CAO-SANG.md.");
    }

    // ------------------------------------------------------------------ cài đặt

    @GetMapping("/settings")
    public Map<String, Object> getSettings() {
        Settings s = settings.get();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("engine", s.engine);
        m.put("claudeCli", s.claudeCli);
        Path exe = cli.exe();
        m.put("cliFound", exe != null);
        m.put("gitBash", Env.gitBash() != null);
        m.put("cliPath", exe == null ? "" : exe.toString());
        m.put("apiKeyMasked", SettingsStore.mask(s.apiKey));
        m.put("hasApiKey", s.apiKey != null && !s.apiKey.isBlank());
        m.put("model", s.model);
        m.put("effort", s.effort);
        m.put("stageModels", s.stageModels);
        m.put("stageEffort", s.stageEffort);
        m.put("pipelineDir", s.pipelineDir);
        m.put("deliverRoot", s.deliverRoot);
        m.put("maxCostPerRun", s.maxCostPerRun);
        m.put("nightBudget", s.nightBudget);
        m.put("serverFallback", s.serverFallback);
        m.put("parallelWorkers", s.parallelWorkers);
        m.put("renderCreditUsd", s.renderCreditUsd);
        m.put("fidelityCheck", s.fidelityCheck);
        m.put("autoUpdate", s.autoUpdate);
        Path omni = Engines.omni(s);
        m.put("pipelineFound", Engines.omniOk(omni));
        m.put("pipelineUsed", omni.toString());
        m.put("pipelineBundled", Engines.isBundled(omni, Engines.OMNI));
        Path seed = Engines.seedance(Seedance.S888), seedHw = Engines.seedance(Seedance.HAPPYWAN);
        m.put("seedanceFound", Seedance.engineOk(seed));
        m.put("seedanceUsed", seed.toString());
        m.put("seedanceHappywanFound", Seedance.engineOk(seedHw));
        m.put("seedanceHappywanUsed", seedHw.toString());
        m.put("writerFound", MicroDramaWriter.ok(MicroDramaWriter.root()));
        m.put("writerUsed", MicroDramaWriter.root().toString());
        m.put("pythonPath", Env.python());
        m.put("home", Paths2.home().toString());
        String node;
        try { node = PipelineService.findNode(); } catch (Exception e) { node = ""; }
        m.put("nodePath", node);
        return m;
    }

    @PutMapping("/settings")
    public Map<String, Object> putSettings(@RequestBody Map<String, Object> b) throws Exception {
        Settings s = settings.get();
        // kiểm trước khi đổi bất cứ gì. App chạy mã trong thư mục engine: chỉ cho bỏ thư mục riêng (về bản tích hợp sẵn), không cho trỏ sang nơi khác
        if (b.get("pipelineDir") instanceof String v && !v.isBlank() && !v.trim().equals(s.pipelineDir))
            throw new IllegalArgumentException("Không đổi được thư mục bộ làm prompt trong Cài đặt.");
        if (b.get("claudeCli") instanceof String v) {
            String path = v.replace("\"", "").trim();
            if (!path.isEmpty() && !path.equals(s.claudeCli) && !new java.io.File(path).isFile())
                throw new IllegalArgumentException("Không thấy file này: " + path + ". Để trống thì app tự tìm.");
            if (!path.isEmpty() && !path.equals(s.claudeCli) && !ClaudeCli.genuine(path))
                throw new IllegalArgumentException("File này không phải Claude Code do Anthropic phát hành (claude.exe có chữ ký số): " + path + ". Để trống thì app tự tìm.");
            s.claudeCli = path;
        }
        if (b.get("apiKey") instanceof String k && !k.isBlank()) s.apiKey = k.trim();
        if (b.get("engine") instanceof String v && (v.equals("cli") || v.equals("api"))) s.engine = v;
        if (b.get("model") instanceof String v && !v.isBlank()) s.model = v.trim();
        if (b.get("effort") instanceof String v) s.effort = v;
        if (b.get("stageModels") instanceof Map<?, ?> v) s.stageModels = clean(v);
        if (b.get("stageEffort") instanceof Map<?, ?> v) s.stageEffort = clean(v);
        if (b.get("pipelineDir") instanceof String v) s.pipelineDir = v.trim();
        if (b.get("deliverRoot") instanceof String v) s.deliverRoot = v.trim();
        if (b.get("maxCostPerRun") instanceof Number v) s.maxCostPerRun = Math.max(0, v.doubleValue());
        if (b.get("nightBudget") instanceof Number v) s.nightBudget = Math.max(0, v.doubleValue());
        if (b.get("serverFallback") instanceof Boolean v) s.serverFallback = v;
        if (b.get("parallelWorkers") instanceof Number v) s.parallelWorkers = Math.max(1, Math.min(8, v.intValue()));
        if (b.get("renderCreditUsd") instanceof Number v) s.renderCreditUsd = Math.max(0, v.doubleValue());
        if (b.get("fidelityCheck") instanceof Boolean v) s.fidelityCheck = v;
        if (b.get("autoUpdate") instanceof Boolean v) s.autoUpdate = v;
        settings.save(s);
        return getSettings();
    }

    private static Map<String, String> clean(Map<?, ?> v) {
        Map<String, String> out = new LinkedHashMap<>();
        for (var e : v.entrySet())
            if (e.getKey() != null && e.getValue() != null && !String.valueOf(e.getValue()).isBlank())
                out.put(String.valueOf(e.getKey()).strip(), String.valueOf(e.getValue()).strip());
        return out;
    }

    @PostMapping("/settings/choose-folder")
    public Map<String, Object> chooseFolder(@RequestBody(required = false) Map<String, String> body) {
        String current = body != null ? body.get("current") : null;
        return Map.of("path", dialogs.choose("folder", current));
    }

    /** Hộp chọn một file .md/.txt (file gộp) — mở ngay, nổi trên cửa sổ app. */
    @PostMapping("/settings/choose-file")
    public Map<String, Object> chooseFile(@RequestBody(required = false) Map<String, String> body) {
        String current = body != null ? body.get("current") : null;
        return Map.of("path", dialogs.choose("file", current));
    }

    // ------------------------------------------------------------------ quy chuẩn nội dung (quy chế làm video)

    @GetMapping("/rules")
    public List<RulesStore.RuleSet> getRules() { return rules.list(); }

    @PutMapping("/rules")
    public List<RulesStore.RuleSet> putRules(@RequestBody List<RulesStore.RuleSet> sets) throws Exception {
        rules.save(new ArrayList<>(sets));
        return rules.list();
    }

    @PostMapping("/rules/{id}/reset")
    public List<RulesStore.RuleSet> resetRule(@PathVariable String id) throws Exception {
        rules.resetBuiltin(id);
        return rules.list();
    }

    // ------------------------------------------------------------------ dự án + bảng tổng quan

    /** Danh sách dự án kèm số liệu cho bảng tổng quan: bước Writer, STAGE Omni, chi phí (từ sổ), tiến độ render. */
    @GetMapping("/projects")
    public List<Map<String, Object>> projects() throws Exception {
        List<Map<String, Object>> out = new ArrayList<>();
        Settings s = settings.get();
        for (Project p : store.list()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("project", p);
            m.put("day", p.dayOrCreated());
            m.put("cost", ledger.total(p.id));
            WriterPipelineService.State st = writer.state(p.id);
            m.put("writer", st == null ? "" : writerMilestone(st));
            Map<String, Object> rs = renders.stats(p.id, s.renderCreditUsd);
            if (Boolean.TRUE.equals(rs.get("ready")))
                m.put("render", Map.of("ok", rs.get("okSegments"), "total", rs.get("segments"), "retryRate", rs.get("retryRate") == null ? -1 : rs.get("retryRate")));
            Job j = jobs.running(p.id);
            m.put("running", j == null ? null : j.summary());
            out.add(m);
        }
        return out;
    }

    private static String writerMilestone(WriterPipelineService.State st) {
        if (!st.approvedAt.isBlank()) return "Đã duyệt " + st.approvedDraft;
        if (st.fixDone) return "Xong vòng sửa";
        if (st.qcDone) return "Có QC-REPORT";
        if (!st.frozenAt.isBlank()) return "Đóng băng draft-1";
        if (st.split) return "Viết " + st.written.size() + "/" + st.episodes.size() + " tập";
        if (st.designed) return "Đã thiết kế";
        return "Mới bắt đầu";
    }

    @PostMapping("/projects")
    public Project create(@RequestBody Map<String, String> b) throws Exception {
        String name = b.getOrDefault("name", "").trim();
        if (name.isEmpty()) throw new IllegalArgumentException("Nhập tên dự án");
        Project p = store.create(name);
        String mode = b.getOrDefault("mode", "FULL");
        p.mode = Project.MODES.contains(mode) ? mode : "FULL";
        String day = b.getOrDefault("day", "").trim();
        p.day = day.matches("\\d{4}-\\d{2}-\\d{2}") ? day : java.time.LocalDate.now().toString();
        String eng = b.getOrDefault("videoEngine", Seedance.OMNI);
        p.videoEngine = Seedance.ENGINES.contains(eng) ? eng : Seedance.OMNI;
        try {
            int sec = Integer.parseInt(b.getOrDefault("clipSeconds", "0").trim());
            if (Seedance.is(p) && Seedance.choices(p.videoEngine).contains(sec)) p.clipSeconds = sec;
            if (!Seedance.is(p) && sec >= 10 && sec <= 15) p.segmentSeconds = sec;
        } catch (NumberFormatException ignored) {
        }
        store.save(p);
        return p;
    }

    @GetMapping("/projects/{id}")
    public Map<String, Object> project(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        Map<String, Object> m = new HashMap<>();
        m.put("project", p);
        m.put("script", store.readText(id, ProjectStore.SCRIPT));
        m.put("characters", store.readText(id, ProjectStore.CHARACTERS));
        m.put("bridgeReport", store.readText(id, "bridge-report.md"));
        m.put("deliverDest", p.deliverDest(settings.get().deliverRoot).toString());
        m.put("cost", ledger.total(id));
        Job running = jobs.running(id);
        m.put("running", running == null ? null : running.summary());
        for (String k : List.of("writer", "bridge", "omni", "idea")) {
            Job j = jobs.latestFor(id, k);
            m.put(k + "Job", j == null ? null : j.summary());
        }
        List<Map<String, Object>> files = new ArrayList<>();
        if (p.deliveredTo != null && !p.deliveredTo.isBlank())
            for (String f : deliveredNames(p)) {
                Path fp = Path.of(p.deliveredTo).resolve(f);
                if (Files.exists(fp)) files.add(Map.of("name", f, "size", Files.size(fp)));
            }
        m.put("files", files);
        Map<String, Object> eng = new LinkedHashMap<>();
        for (String e : Seedance.ENGINES) eng.put(e, Map.of("label", Seedance.label(e), "choices", Seedance.choices(e), "max", Seedance.maxSeconds(e)));
        m.put("engines", eng);
        m.put("clipSecondsEffective", Seedance.is(p) ? Seedance.clipSeconds(p) : p.segmentSeconds);
        return m;
    }

    @PutMapping("/projects/{id}")
    public Map<String, Object> save(@PathVariable String id, @RequestBody Map<String, Object> b) throws Exception {
        Project p = store.get(id);
        if (b.get("name") instanceof String v && !v.isBlank()) p.name = v.trim();
        if (b.get("day") instanceof String v && v.matches("\\d{4}-\\d{2}-\\d{2}")) p.day = v; // chuyển dự án sang ngày khác
        if (b.get("mode") instanceof String v && Project.MODES.contains(v)) p.mode = v;
        if (b.get("autoRun") instanceof Boolean v) p.autoRun = v;
        if (b.get("autoApprove") instanceof Boolean v) p.autoApprove = v;
        if (b.get("fullAuto") instanceof Boolean v) { // Tự động hoàn toàn: bật kéo theo Tự chạy hết + Tự duyệt; mốc tính ngân sách một đêm
            if (v && !p.fullAuto) { p.fullAutoSince = System.currentTimeMillis(); AutoPilot.note(store.dir(id), "🤖 Bật Tự động hoàn toàn."); }
            p.fullAuto = v;
            if (v) { p.autoRun = true; p.autoApprove = true; }
        }
        if (b.get("series") instanceof String v) p.series = v.strip();
        if (b.get("fidelityAccept") instanceof Boolean v) p.fidelityAccept = v;
        // nhánh video + thời lượng clip (13/12/2026): đổi nhánh khi phim đã tạo = bắt đầu phim mới ở nhánh kia (phim cũ giữ nguyên trong engine)
        if (b.get("videoEngine") instanceof String v && Seedance.ENGINES.contains(v) && !v.equals(p.videoEngine)) {
            if (jobs.busy(id)) throw new IllegalStateException("Dự án đang có tác vụ chạy — bấm Dừng trước khi đổi nhánh video.");
            if (!p.film.isBlank()) { p.film = ""; p.omniStage = ""; p.deliveredTo = ""; p.forecastAcceptedSegments = 0; }
            p.videoEngine = v;
            p.clipSeconds = 0;
        }
        if (b.get("clipSeconds") instanceof Number v && Seedance.is(p)) {
            int sec = v.intValue();
            if (!Seedance.choices(p.videoEngine).contains(sec)) throw new IllegalArgumentException("Thời lượng clip của nhánh này chỉ chọn: " + Seedance.choices(p.videoEngine));
            if (sec != Seedance.clipSeconds(p) && !p.film.isBlank())
                throw new IllegalStateException("Phim Seedance đã tạo — không đổi thời lượng clip giữa chừng (engine chia segment theo thời lượng lúc tạo phim). Bấm \"Chạy lại từ đầu\" để làm phim mới.");
            p.clipSeconds = sec;
        }
        if (b.get("writerIdea") instanceof String v) p.writerIdea = v;
        if (b.get("writerTarget") instanceof String v) p.writerTarget = v;
        if (b.get("deliverDir") instanceof String v) p.deliverDir = v.trim();
        if (b.get("flowAfterOmni") instanceof Boolean v) p.flowAfterOmni = v;
        if (b.get("writerScenes") instanceof Number v) p.writerScenes = Math.max(0, Math.min(400, v.intValue()));
        if (b.get("ruleIds") instanceof List<?> v) p.ruleIds = new ArrayList<>(v.stream().map(String::valueOf).toList());
        if (b.get("casting") instanceof String v && Project.CASTINGS.contains(v)) p.casting = v; // N3: tạo hình theo kịch bản / theo luật thị trường
        if (b.get("promptStyle") instanceof String v && (v.equals("timeline") || v.equals("narrative"))) {
            if (!v.equals(p.promptStyle) && hasPlans(p))
                throw new IllegalStateException("Phim đã có plan — không đổi kiểu prompt giữa chừng (engine: phải chọn trước khi viết plan). Chạy lại từ đầu nếu muốn đổi.");
            p.promptStyle = v;
        }
        if (b.get("segmentSeconds") instanceof Number v) {
            int sec = Math.max(10, Math.min(15, v.intValue()));
            if (sec != p.segmentSeconds && hasPlans(p))
                throw new IllegalStateException("Phim đã có plan — không đổi độ dài prompt giữa chừng (engine: ranh giới segment phải chốt trước khi viết plan). Chạy lại từ đầu nếu muốn đổi.");
            p.segmentSeconds = sec;
        }
        boolean writesDocs = b.containsKey("script") || b.containsKey("characters");
        if (writesDocs && jobs.busy(id))
            throw new IllegalStateException("Dự án đang có tác vụ chạy — không lưu kịch bản/nhân vật lúc này. Chờ xong hoặc bấm Dừng.");
        store.save(p);
        if (b.get("script") instanceof String v) store.writeText(id, ProjectStore.SCRIPT, v);
        if (b.get("characters") instanceof String v) store.writeText(id, ProjectStore.CHARACTERS, v);
        return project(id);
    }

    private boolean hasPlans(Project p) {
        Path ws = pipeline.workspace(p);
        if (ws == null) return false;
        Path fp = ws.resolve("planning").resolve("full-plan");
        try (var s = Files.list(fp)) {
            return s.anyMatch(f -> f.getFileName().toString().endsWith(".mjs"));
        } catch (Exception e) {
            return false;
        }
    }

    @DeleteMapping("/projects/{id}")
    public Map<String, Object> delete(@PathVariable String id) throws Exception {
        if (jobs.busy(id)) throw new IllegalStateException("Dự án đang có tác vụ chạy. Bấm Dừng trước.");
        store.delete(id);
        return Map.of("ok", true);
    }

    /** Xóa nhiều dự án một lần (dọn ngày / tháng / dự án cũ). Dự án đang chạy được bỏ qua. Chỉ xóa dữ liệu trong app, không đụng thư mục kết quả đã giao. */
    @PostMapping("/projects/bulk-delete")
    public Map<String, Object> bulkDelete(@RequestBody Map<String, Object> b) throws Exception {
        List<String> done = new ArrayList<>(), skipped = new ArrayList<>();
        if (b.get("ids") instanceof List<?> ids) for (Object o : ids) {
            String id = String.valueOf(o);
            if (jobs.busy(id)) { skipped.add(id); continue; }
            store.delete(id);
            done.add(id);
        }
        return Map.of("deleted", done, "skipped", skipped);
    }

    // ------------------------------------------------------------------ IDEA (tự nhập / AI / đối thủ)

    @PostMapping("/projects/{id}/idea/brainstorm")
    public Map<String, Object> brainstorm(@PathVariable String id, @RequestBody Map<String, Object> b) throws Exception {
        Project p = store.get(id);
        return startIdea(id, "Gợi ý IDEA", "ideas", job -> ideas.brainstorm(str(b, "genre"), str(b, "topic"), str(b, "tone"), str(b, "hookType"), p.rules(), job));
    }

    private interface IdeaCall { Object run(Job job) throws Exception; }

    /** Lượt hỏi IDEA là một việc nền như mọi việc khác (được đếm khi đăng xuất / bị khóa); kết quả ghi vào ideas.json nên không ai xem lúc nó về cũng không mất. */
    private Map<String, Object> startIdea(String id, String stage, String key, IdeaCall call) {
        return jobs.start(id, "idea", job -> {
            job.stage = stage;
            Map<String, Object> m = ideaResults(id);
            m.put(key, call.run(job));
            ProjectStore.writeJson(IDEAS, store.dir(id).resolve("ideas.json"), m);
        }).summary();
    }

    private static final com.fasterxml.jackson.databind.ObjectMapper IDEAS = new com.fasterxml.jackson.databind.ObjectMapper();

    private Map<String, Object> ideaResults(String id) {
        java.nio.file.Path f = store.dir(id).resolve("ideas.json");
        try {
            if (Files.exists(f)) return IDEAS.readValue(f.toFile(), new com.fasterxml.jackson.core.type.TypeReference<LinkedHashMap<String, Object>>() { });
        } catch (java.io.IOException ignored) { // hỏng thì coi như chưa có gợi ý
        }
        return new LinkedHashMap<>();
    }

    /** Gợi ý gần nhất đã nhận (ideas, remix), đang chờ hay không, và lỗi của lượt vừa rồi. */
    @GetMapping("/projects/{id}/idea")
    public Map<String, Object> ideaInfo(@PathVariable String id) throws Exception {
        store.get(id);
        Job j = jobs.latestFor(id, "idea");
        Map<String, Object> m = ideaResults(id);
        m.put("running", j != null && !j.finished());
        m.put("stage", j == null ? "" : j.stage);
        m.put("error", j == null || !j.finished() || j.status == Job.Status.DONE ? "" : j.message);
        return m;
    }

    @PostMapping("/projects/{id}/idea/remix")
    public Map<String, Object> remix(@PathVariable String id, @RequestBody Map<String, Object> b) throws Exception {
        Project p = store.get(id);
        return startIdea(id, "Cải biên đối thủ", "remix", job -> ideas.remixCompetitor(str(b, "competitorText"), str(b, "genre"), str(b, "strategy"), p.rules(), job));
    }

    private static String str(Map<String, Object> b, String k) {
        return b.get(k) instanceof String v ? v : "";
    }

    // ------------------------------------------------------------------ Writer Pipeline v0.1

    private static final Map<String, String> WRITER_FILES = Map.of(
            "qc", "QC-REPORT.md", "script", "final script.md", "characters", "characters.md", "plan", "story-plan.md",
            "reader", "qc-reader.md", "input", "input.md", "final", "BAO-CAO-CUOI.md", "draft1", "draft-1/final script.md",
            "designQc", "qc-design.md");

    @GetMapping("/projects/{id}/writer")
    public Map<String, Object> writerInfo(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        Map<String, Object> m = new HashMap<>();
        m.put("found", writer.found());
        m.put("dnaRoot", MicroDramaWriter.root().toString());
        m.put("dir", writer.dir(id).toString());
        m.put("state", writer.state(id));
        Map<String, String> files = new HashMap<>();
        for (var e : WRITER_FILES.entrySet()) files.put(e.getKey(), WriterPipelineService.read(writer.dir(id).resolve(e.getValue())));
        m.put("files", files);
        m.put("runtime", writer.runtimeRows(id, "episodes"));
        m.put("formatIssues", writer.formatReport(id));
        Job j = jobs.latestFor(id, "writer");
        m.put("job", j == null ? null : j.summary());
        return m;
    }

    @PostMapping("/projects/{id}/writer/run")
    public Map<String, Object> writerRun(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        if (p.writerIdea == null || p.writerIdea.isBlank()) throw new IllegalArgumentException("Dán IDEA trước");
        if (!writer.found()) throw new IllegalArgumentException("Không thấy bộ viết MICRO_DRAMA ở " + MicroDramaWriter.root() + ".");
        return jobs.start(id, "writer", job -> writer.run(job, p), done -> afterWriter(id, done)).summary();
    }

    // ------------------------------------------------------------------ tự chạy / tự duyệt (Project.autoRun, Project.autoApprove)

    /**
     * Bộ viết xong (đã có QC-REPORT): tự duyệt khi QC ghi Đạt — MICRO_DRAMA chỉ báo xong khi cổng thiết kế và cổng kịch bản đều mở.
     * Không có vòng sửa riêng của app; không đọc ra Đạt thì chờ chủ dự án duyệt tay.
     */
    private void afterWriter(String id, Job done) throws Exception {
        Project p = store.get(id);
        WriterPipelineService.State st = writer.state(id);
        if (!p.autoApprove || st == null || !st.qcDone || !st.approvedAt.isBlank()) return;
        String d = writer.qcDecision(id);
        if ("Đạt".equals(d)) {
            autoApprove(id, done, "QC: " + d);
            return;
        }
        if (p.fullAuto) AutoPilot.note(store.dir(id), "🔴 KỊCH BẢN CHƯA ĐẠT QC (" + (d == null ? "không đọc ra quyết định QC" : "QC ghi “" + d + "”") + ") → dừng chờ chủ dự án duyệt tay.");
        done.log("info", "⏸ Tự duyệt: " + (d == null ? "không đọc ra quyết định QC" : "QC ghi “" + d + "”") + " — chờ chủ dự án đọc QC-REPORT và duyệt tay.");
    }

    private void autoApprove(String id, Job done, String why) throws Exception {
        Project p = store.get(id);
        if (p.fullAuto) AutoPilot.note(store.dir(id), "✅ Tự duyệt kịch bản — " + why + ".");
        writer.approve(p, "Tự duyệt (bật “Tự duyệt” trong dự án) — " + why);
        done.log("info", "✅ Tự duyệt kịch bản — " + why + ".");
        startBridge(id, done);
    }

    /** Sau khi duyệt: chế độ khác “Chỉ viết kịch bản” thì chạy cầu nối; bật “Tự chạy” thì cầu nối xong chạy luôn Omni. */
    private Job startBridge(String id, Job done) throws Exception {
        bridgeRestart.remove(id);
        Project fresh = store.get(id);
        if ("WRITER".equals(fresh.mode)) return null;
        if (done != null) done.log("info", "⏭ Chạy cầu nối Writer → Omni.");
        return jobs.start(id, "bridge", job -> bridge.run(job, fresh), next -> afterBridge(id, next));
    }

    private void afterBridge(String id, Job done) throws Exception {
        Project p = store.get(id);
        if (!p.autoRun || "WRITER".equals(p.mode)) return;
        if (!p.film.isBlank() && hasPlans(p)) {
            done.log("info", "⏸ Tự chạy: phim đã có plan — không tự chạy lại Omni (bấm ở tab ③ nếu muốn).");
            return;
        }
        Map<String, Object> f = forecast.forecast(p);
        done.log("info", "⏭ Tự chạy Omni (tự xác nhận dự báo: " + f.get("segmentsLow") + "–" + f.get("segmentsHigh") + " segment).");
        if (p.fullAuto) AutoPilot.note(store.dir(id), "⏭ Tự xác nhận dự báo Omni: " + f.get("segmentsLow") + "–" + f.get("segmentsHigh") + " segment"
                + (f.get("lengthWarning") != null ? ". 🟠 " + f.get("lengthWarning") : "") + ".");
        startOmni(id, !p.film.isBlank(), true); // phim cũ chưa có plan: dựng lại từ kịch bản vừa duyệt
    }

    private Job startOmni(String id, boolean fresh, boolean accept) throws Exception {
        Project p = store.get(id);
        if (accept) {
            Map<String, Object> f = forecast.forecast(p);
            p.forecastAcceptedSegments = ((Number) f.get("segmentsHigh")).intValue();
            store.save(p);
        }
        return jobs.start(id, "omni", job -> pipeline.run(job, id, fresh), done -> afterOmni(id, done));
    }

    @PostMapping("/projects/{id}/writer/reset")
    public Map<String, Object> writerReset(@PathVariable String id) throws Exception {
        store.get(id);
        if (jobs.busy(id)) throw new IllegalArgumentException("Dự án đang có tác vụ chạy. Bấm Dừng trước.");
        writer.reset(id);
        return writerInfo(id);
    }

    /** Ghi một can thiệp của chủ dự án vào mục Can thiệp (RUN_PROMPT 8.4). */
    @PostMapping("/projects/{id}/writer/intervention")
    public Map<String, Object> writerIntervention(@PathVariable String id, @RequestBody Map<String, String> b) throws Exception {
        store.get(id);
        writer.addIntervention(id, b.get("kind"), b.get("text"));
        return writerInfo(id);
    }

    /** Chủ dự án duyệt sau khi đọc quyết định QC. Chế độ FULL: chạy luôn cầu nối Writer → Omni. */
    @PostMapping("/projects/{id}/writer/approve")
    public Map<String, Object> writerApprove(@PathVariable String id, @RequestBody Map<String, String> b) throws Exception {
        Project p = store.get(id);
        if (jobs.busy(id)) throw new IllegalStateException("Dự án đang có tác vụ chạy. Chờ xong hoặc bấm Dừng.");
        writer.approve(p, b.get("note"));
        startBridge(id, null);
        return writerInfo(id);
    }

    @PostMapping("/projects/{id}/bridge")
    public Map<String, Object> runBridge(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        bridgeRestart.remove(id);
        return jobs.start(id, "bridge", job -> bridge.run(job, p), done -> afterBridge(id, done)).summary();
    }

    // ------------------------------------------------------------------ đầu vào Omni (kịch bản có sẵn)

    /** Kiểm input/ bằng bộ đọc của Omni (parse-source --dry), không tốn token. */
    @PostMapping("/projects/{id}/input/check")
    public Map<String, Object> checkInput(@PathVariable String id) throws Exception {
        store.get(id);
        Path in = store.inputDir(id);
        if (!Files.exists(in.resolve(ProjectStore.SCRIPT)) || !Files.exists(in.resolve(ProjectStore.CHARACTERS)))
            throw new IllegalArgumentException("Chưa có kịch bản hoặc nhân vật trong input/.");
        Project p = store.get(id);
        if (Seedance.is(p)) // nhánh Seedance: kiểm bằng bộ đọc của Seedance (chuyển định dạng + khóa thoại), không tạo phim
            return Seedance.check(store.dir(id), in.resolve(ProjectStore.SCRIPT), in.resolve(ProjectStore.CHARACTERS), Engines.seedance(p), PipelineService.findNode());
        String out = bridge.dryRun(null, in);
        return Map.of("ok", !out.contains("input errors"), "output", AgentTools.tail(out, 8000));
    }

    /** Kịch bản có sẵn viết theo định dạng Writer (**TÊN** (ghi chú) "lời") → đổi thoại sang dạng Omni đọc được (bằng code). */
    @PostMapping("/projects/{id}/input/convert-dialogue")
    public Map<String, Object> convertDialogue(@PathVariable String id) throws Exception {
        store.get(id);
        if (jobs.busy(id)) throw new IllegalStateException("Dự án đang có tác vụ chạy.");
        BridgeService.Converted c = BridgeService.convertScript(store.readText(id, ProjectStore.SCRIPT));
        store.writeText(id, ProjectStore.SCRIPT, c.text());
        return Map.of("converted", c.dialogue(), "speakers", c.cues(), "script", c.text());
    }

    /** Nguồn nhập: {files:[{name,text}], label} (chọn trong cửa sổ app) hoặc {folder: đường dẫn file gộp / thư mục}. */
    private static BridgeService.Sources sourcesOf(Map<String, Object> b) throws Exception {
        if (b.get("files") instanceof List<?> l && !l.isEmpty()) {
            List<BridgeService.Upload> ups = new ArrayList<>();
            for (Object o : l)
                if (o instanceof Map<?, ?> m && m.get("name") != null && m.get("text") != null)
                    ups.add(new BridgeService.Upload(String.valueOf(m.get("name")), String.valueOf(m.get("text"))));
            return BridgeService.fromUploads(ups, "");
        }
        String f = str(b, "folder").trim();
        if (f.isEmpty()) throw new IllegalArgumentException("Chọn file gộp hoặc thư mục trước.");
        return BridgeService.readSources(Path.of(f));
    }

    /** Đường dẫn trỏ tới bộ biên kịch (thư mục / file .docx / .xlsx có cặp Word + Excel)? null nếu là nguồn .md/.txt. */
    private static Path kbPath(Map<String, Object> b) {
        if (b.get("files") instanceof List<?> l && !l.isEmpty()) return null;
        String f = str(b, "folder").trim();
        if (f.isEmpty()) return null;
        Path p = Path.of(f);
        return KbImportService.isKb(p) ? p : null;
    }

    private static String labelOf(Map<String, Object> b) {
        String l = str(b, "label").trim();
        return l.isEmpty() ? str(b, "folder").trim() : l;
    }

    /** Xem trước: app nhận diện phần nào là IDEA / kịch bản / nhân vật (không tốn token). */
    @PostMapping("/projects/{id}/input/scan-folder")
    public Map<String, Object> scanFolder(@PathVariable String id, @RequestBody Map<String, Object> b) throws Exception {
        store.get(id);
        Path kbPath = kbPath(b);
        if (kbPath != null) { // bộ biên kịch: Word kịch bản + Excel danh mục
            KbImportService.Loaded L = KbImportService.load(kbPath);
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("kind", "kb");
            r.put("describe", KbSource.describe(L.files(), L.script(), L.catalog()));
            r.put("warnings", L.script().warnings);
            r.put("episodes", L.script().episodes.size());
            r.put("dialogue", L.script().count(KbSource.Kind.CUE));
            return r;
        }
        BridgeService.Sources src = sourcesOf(b);
        return Map.of("describe", src.describe(), "ideaChars", src.idea().length(),
                "scriptChars", src.script().length(), "charactersChars", src.characters().length());
    }

    /** File gộp (IDEA + kịch bản + nhân vật) của input/ hiện tại — để xem / lưu ra ngoài. */
    @GetMapping("/projects/{id}/input/combined")
    public Map<String, Object> combinedInput(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        return Map.of("text", BridgeService.combine(p.writerIdea, store.readText(id, ProjectStore.SCRIPT), store.readText(id, ProjectStore.CHARACTERS)));
    }

    /** Nhập file gộp / thư mục → cầu nối (đổi thoại bằng code, Claude viết characters.md dạng Omni, kiểm parse-source). */
    @PostMapping("/projects/{id}/input/import-folder")
    public Map<String, Object> importFolder(@PathVariable String id, @RequestBody Map<String, Object> b) throws Exception {
        Project p = store.get(id);
        if (jobs.busy(id)) throw new IllegalStateException("Dự án đang có tác vụ chạy.");
        String f = str(b, "folder").trim();
        Path kbPath = kbPath(b);
        if (kbPath != null) {
            KbImportService.load(kbPath); // đọc thử ngay: lỗi định dạng báo liền, không mở tác vụ
            Path dir = Files.isRegularFile(kbPath) ? kbPath.toAbsolutePath().getParent() : kbPath.toAbsolutePath();
            if (dir != null) {
                p.sourceDir = dir.toString();
                store.save(p);
            }
            bridgeRestart.put(id, () -> jobs.start(id, "bridge", job -> kb.run(job, store.get(id), kbPath), done -> afterBridge(id, done)));
            return jobs.start(id, "bridge", job -> kb.run(job, p, kbPath), done -> afterBridge(id, done)).summary();
        }
        BridgeService.Sources src = sourcesOf(b);
        String label = labelOf(b);
        if (!(b.get("files") instanceof List<?> l && !l.isEmpty()) && !f.isEmpty()) {
            // nhớ thư mục IDEA → mặc định lưu kết quả ngay trong đó (KET QUA PAM - <tên dự án>)
            Path src0 = Path.of(f).toAbsolutePath().normalize();
            Path dir = Files.isRegularFile(src0) ? src0.getParent() : src0;
            if (dir != null) {
                p.sourceDir = dir.toString();
                store.save(p);
            }
        }
        bridgeRestart.put(id, () -> jobs.start(id, "bridge", job -> bridge.runFromSources(job, store.get(id), src, label), done -> afterBridge(id, done)));
        return jobs.start(id, "bridge", job -> bridge.runFromSources(job, p, src, label), done -> afterBridge(id, done)).summary();
    }

    // ------------------------------------------------------------------ Omni Nhánh B

    @GetMapping("/projects/{id}/forecast")
    public Map<String, Object> getForecast(@PathVariable String id) throws Exception {
        return forecast.forecast(store.get(id));
    }

    /** Máy tính mục tiêu (trước khi viết): X phút / Y segment → số cảnh, số chữ, thời gian, chi phí. Không gọi Claude. */
    @GetMapping("/plan-target")
    public Map<String, Object> planTarget(@RequestParam double minutes, @RequestParam(defaultValue = "0") int segments) {
        if (minutes <= 0 || minutes > 240) throw new IllegalArgumentException("Thời lượng phải trong 1–240 phút.");
        return forecast.target(minutes, segments);
    }

    /** Chạy / tiếp tục Omni. Lần đầu (chưa có phim) phải xác nhận dự báo khối lượng (acceptForecast=true). */
    @PostMapping("/projects/{id}/omni")
    public Map<String, Object> runOmni(@PathVariable String id, @RequestBody(required = false) Map<String, Object> b) throws Exception {
        Project p = store.get(id);
        boolean fresh = b != null && Boolean.TRUE.equals(b.get("fresh"));
        boolean accept = b != null && Boolean.TRUE.equals(b.get("acceptForecast"));
        if ("WRITER".equals(p.mode)) throw new IllegalArgumentException("Dự án chế độ “Chỉ viết kịch bản” — đổi chế độ nếu muốn làm prompt.");
        if ((p.film.isBlank() || fresh) && !accept)
            throw new IllegalArgumentException("Xem và xác nhận dự báo khối lượng/chi phí trước khi chạy Omni lần đầu.");
        if (accept) {
            Map<String, Object> f = forecast.forecast(p);
            p.forecastAcceptedSegments = ((Number) f.get("segmentsHigh")).intValue();
            store.save(p);
        }
        return jobs.start(id, "omni", job -> pipeline.run(job, id, fresh), done -> afterOmni(id, done)).summary();
    }

    // ------------------------------------------------------------------ thanh tiến độ (mọi tab)

    /** Các bước Omni hiện trên thanh tiến độ, theo thứ tự engine chạy. */
    static final List<String> OMNI_STEPS = List.of("SPEAKERS", "SPECS", "BRIEF", "STAGING", "PLANS", "FIX", "VOICETAGS", "SUMMARIES");
    /** Các bước của nhánh Seedance (theo PENDING.md của engine). */
    static final List<String> SEED_STEPS = List.of("INTAKE", "REFS", "CONTRACTS", "DIRECT", "FIX", "EXPORT");
    private static final Map<String, String> SEED_LABEL = Map.of(
            "INTAKE", "Seedance đọc KB", "REFS", "Ảnh tham chiếu", "CONTRACTS", "Scene contract", "DIRECT", "Đạo diễn (nhịp + shot plan)",
            "FIX", "Sửa lỗi", "EXPORT", "Xuất Excel");
    private static final Map<String, String> OMNI_LABEL = Map.of(
            "SPEAKERS", "Người nói", "SPECS", "Hồ sơ NV/bối cảnh", "BRIEF", "Brief", "STAGING", "Dàn cảnh",
            "PLANS", "Viết plan", "FIX", "Sửa lỗi", "VOICETAGS", "Giọng", "SUMMARIES", "Tóm tắt");

    /**
     * Toàn bộ quy trình của dự án trên một thanh: các bước (xong / đang làm / chưa), job đang chạy hoặc job gần nhất,
     * và việc nên làm tiếp (nút bấm). Không tốn token.
     */
    @GetMapping("/projects/{id}/progress")
    public Map<String, Object> progress(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        WriterPipelineService.State st = "SCRIPT".equals(p.mode) ? null : writer.state(id);
        boolean qcDone = st != null && st.qcDone, approved = st != null && !st.approvedAt.isBlank();
        boolean fixRunning = st != null && st.fixPlanned && !st.fixDone;
        boolean bridged = !store.readText(id, "bridge-report.md").isBlank() && !store.readText(id, ProjectStore.SCRIPT).isBlank();
        boolean filmStarted = p.film != null && !p.film.isBlank();
        boolean omniDone = "DONE".equals(p.omniStage);
        boolean delivered = omniDone && p.deliveredTo != null && !p.deliveredTo.isBlank();

        Job run = jobs.running(id);
        Job last = run;
        if (last == null) for (String k : List.of("writer", "bridge", "omni", "idea", "meta")) {
            Job j = jobs.latestFor(id, k);
            if (j != null && (last == null || j.startedAt > last.startedAt)) last = j;
        }
        Map<String, Object> job = last != null ? last.summary() : jobs.remembered(id); // vừa mở lại app: lấy lần chạy ghi trên đĩa
        String jobKind = job == null ? "" : String.valueOf(job.get("kind")), jobStatus = job == null ? "" : String.valueOf(job.get("status"));
        String jobMessage = job == null || job.get("message") == null ? "" : String.valueOf(job.get("message"));

        // bước: key, nhãn, trạng thái done | now | todo
        List<Map<String, Object>> steps = new ArrayList<>();
        java.util.function.BiConsumer<String, Object[]> add = (key, a) -> {
            Map<String, Object> s = new LinkedHashMap<>();
            s.put("key", key); s.put("label", a[0]); s.put("state", a[1]); s.put("tab", a[2]);
            steps.add(s);
        };
        String runKind = run == null ? "" : run.kind;
        if (!"SCRIPT".equals(p.mode)) {
            add.accept("writer", new Object[]{"Viết kịch bản + QC", qcDone ? "done" : runKind.equals("writer") && !fixRunning ? "now" : "todo", "writer"});
            add.accept("approve", new Object[]{st != null && st.fixDone ? "Sửa 1 vòng + duyệt" : "Duyệt", approved ? "done" : runKind.equals("writer") && qcDone ? "now" : "todo", "writer"});
        }
        if (!"WRITER".equals(p.mode)) {
            add.accept("bridge", new Object[]{"SCRIPT".equals(p.mode) ? "Nhập kịch bản" : "Chuyển sang Omni", bridged ? "done" : runKind.equals("bridge") ? "now" : "todo", "input"});
            boolean seed = Seedance.is(p);
            List<String> stepList = seed ? SEED_STEPS : OMNI_STEPS;
            Map<String, String> stepLabel = seed ? SEED_LABEL : OMNI_LABEL;
            int cur = omniDone ? stepList.size() : stepList.indexOf(p.omniStage);
            if (cur < 0 && filmStarted) cur = 0; // INPUT / TRANSLATE / EXIT …: trước SPEAKERS
            for (int i = 0; i < stepList.size(); i++) {
                String s = stepList.get(i);
                String state = !filmStarted ? "todo" : i < cur ? "done" : i == cur ? (runKind.equals("omni") ? "now" : "todo") : "todo";
                if (i == cur && !omniDone && filmStarted && !runKind.equals("omni")) state = "stopped";
                add.accept("omni-" + s, new Object[]{stepLabel.get(s), state, "omni"});
            }
            add.accept("deliver", new Object[]{seed ? "Giao 2 Excel" : "Giao 6 file", delivered ? "done" : "todo", "render"});
        }
        long done = steps.stream().filter(s -> "done".equals(s.get("state"))).count();

        // việc tiếp theo
        Map<String, Object> next = new LinkedHashMap<>();
        if (run != null) {
            next.put("action", "running");
            next.put("label", "Đang chạy");
        } else if (List.of("PAUSED", "FAILED", "CANCELLED").contains(jobStatus) && !"meta".equals(jobKind) && !"idea".equals(jobKind)) {
            boolean omni = jobKind.equals("omni");
            next.put("action", omni ? "omni" : jobKind.equals("writer") && !qcDone ? "writer" : "goto");
            next.put("tab", omni ? "omni" : jobKind.equals("bridge") ? "input" : "writer");
            next.put("label", "▶ Chạy tiếp " + (omni ? "Omni" : jobKind.equals("writer") ? "Writer" : "(xem tab)"));
            next.put("why", (jobStatus.equals("PAUSED") ? "Đã tạm dừng" : jobStatus.equals("FAILED") ? "Lỗi" : "Đã dừng")
                    + (jobMessage.isBlank() ? "" : ": " + jobMessage));
        } else if (!"SCRIPT".equals(p.mode) && !qcDone) {
            next.put("action", "goto"); next.put("tab", "writer");
            next.put("label", "Sang tab Kịch bản để chạy Writer"); next.put("why", "Chưa có kịch bản.");
        } else if (!"SCRIPT".equals(p.mode) && !approved) {
            next.put("action", "goto"); next.put("tab", "writer");
            next.put("label", "Đọc QC và Duyệt"); next.put("why", "Kịch bản đã chấm QC, chờ duyệt" + (p.autoApprove ? " (QC chưa đủ điều kiện tự duyệt)." : "."));
        } else if ("WRITER".equals(p.mode)) {
            next.put("action", "none"); next.put("label", "Xong"); next.put("why", "Dự án chỉ viết kịch bản: đã duyệt.");
        } else if (!bridged) {
            next.put("action", "SCRIPT".equals(p.mode) ? "goto" : "bridge"); next.put("tab", "input");
            next.put("label", "SCRIPT".equals(p.mode) ? "Sang tab Kịch bản có sẵn để nhập" : "▶ Chạy chuyển sang Omni");
            next.put("why", "Chưa có kịch bản dạng Omni.");
        } else if (!filmStarted) {
            Map<String, Object> f = forecast.forecast(p);
            next.put("action", "omni-first"); next.put("tab", "omni");
            next.put("label", Seedance.is(p) ? "▶ Chạy Seedance" : "▶ Chạy Omni");
            next.put("why", "Kịch bản đã sẵn sàng. Dự báo " + f.get("segmentsLow") + "–" + f.get("segmentsHigh") + " segment.");
        } else if (!omniDone) {
            next.put("action", "omni"); next.put("tab", "omni");
            next.put("label", Seedance.is(p) ? "▶ Chạy tiếp Seedance" : "▶ Chạy tiếp Omni"); next.put("why", (Seedance.is(p) ? "Seedance" : "Omni") + " dừng ở bước " + p.omniStage + ".");
        } else if (!delivered) {
            next.put("action", "goto"); next.put("tab", "render"); next.put("label", "Sang tab Giao & Render"); next.put("why", "Omni xong, chưa giao 6 file.");
        } else {
            next.put("action", "goto"); next.put("tab", "render"); next.put("label", "Xem 6 file"); next.put("why", "Đã xong, đã giao 6 file.");
        }

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("steps", steps);
        m.put("done", done);
        m.put("total", steps.size());
        m.put("job", job);
        m.put("running", run != null);
        m.put("omniStage", p.omniStage);
        m.put("next", next);
        m.put("autoRun", p.autoRun);
        m.put("autoApprove", p.autoApprove);
        return m;
    }

    /** Nút "việc tiếp theo" trên thanh tiến độ: chạy tiếp Omni / Writer / cầu nối (không cần sang tab). */
    @PostMapping("/projects/{id}/progress/next")
    public Map<String, Object> progressNext(@PathVariable String id, @RequestBody Map<String, String> b) throws Exception {
        Project p = store.get(id);
        if (jobs.busy(id)) throw new IllegalStateException("Dự án đang có tác vụ chạy.");
        String a = b.getOrDefault("action", "");
        Job j = switch (a) {
            case "omni" -> startOmni(id, false, false);
            case "omni-first" -> startOmni(id, false, true);
            case "bridge" -> startBridge(id, null);
            case "writer" -> jobs.start(id, "writer", job -> writer.run(job, p), done -> afterWriter(id, done));
            default -> throw new IllegalArgumentException("Không có việc tự chạy cho “" + a + "”.");
        };
        return j == null ? Map.of() : j.summary();
    }

    /** Trạng thái phim trong engine: STAGE, REPORT.md, HANDOFF.md, số plan / số segment. */
    @GetMapping("/projects/{id}/omni")
    public Map<String, Object> omniInfo(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        Map<String, Object> m = new HashMap<>();
        m.put("film", p.film);
        m.put("stage", p.omniStage);
        Path ws = pipeline.workspace(p);
        m.put("workspace", ws == null ? "" : ws.toString());
        if (ws != null && Files.isDirectory(ws)) {
            m.put("report", readCapped(ws.resolve("REPORT.md")));
            m.put("handoff", readCapped(ws.resolve("HANDOFF.md")));
            if (Seedance.is(p)) {
                m.put("pending", readCapped(ws.resolve("PENDING.md")));
                m.put("decisions", readCapped(ws.resolve("DECISIONS.md")));
            }
            Path fp = ws.resolve("planning").resolve("full-plan");
            long plans = 0;
            if (Files.isDirectory(fp)) try (var s = Files.list(fp)) { plans = s.filter(f -> f.getFileName().toString().endsWith(".mjs")).count(); }
            m.put("plans", plans);
        }
        m.put("segments", forecast.actualSegments(p));
        m.put("stageStats", pipeline.stageStats(id));
        Job j = jobs.latestFor(id, "omni");
        m.put("job", j == null ? null : j.summary());
        return m;
    }

    private static String readCapped(Path f) throws Exception {
        if (!Files.isRegularFile(f)) return "";
        String t = Files.readString(f, StandardCharsets.UTF_8);
        return t.length() > 60_000 ? t.substring(0, 60_000) + "\n\n…(cắt bớt — mở file để xem đủ)" : t;
    }

    // ------------------------------------------------------------------ bảng render + chi phí

    @GetMapping("/projects/{id}/renders")
    public Map<String, Object> getRenders(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        Map<String, Object> m = new HashMap<>();
        m.put("ledger", renders.get(id));
        m.put("stats", renders.stats(id, settings.get().renderCreditUsd));
        Path camChecks = Seedance.is(p) && p.film != null && !p.film.isBlank() ? Seedance.filmDir(Engines.seedance(p), p.film).resolve("work").resolve("camera-checks") : null;
        m.put("readiness", renders.readiness(id, p.deliveredTo == null || p.deliveredTo.isBlank() ? null : Path.of(p.deliveredTo), camChecks));
        m.put("seedance", Seedance.is(p));
        return m;
    }

    /** Kiểm thời lượng thoại trong prompt đã tạo (đọc video-full của engine, không tốn token). */
    @GetMapping("/projects/{id}/speech-fit")
    public Map<String, Object> speechFit(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        SpeechFit.Report r = SpeechFit.scan(pipeline.workspace(p));
        Map<String, Object> m = new HashMap<>();
        m.put("segments", r.segments());
        m.put("lines", r.lines());
        m.put("end", r.count("END"));
        m.put("time", r.count("TIME"));
        m.put("phone", r.count("PHONE"));
        m.put("wps", SpeechFit.WORDS_PER_SECOND);
        m.put("issues", r.issues().size() > 400 ? r.issues().subList(0, 400) : r.issues());
        return m;
    }

    @PostMapping("/projects/{id}/renders/init")
    public Map<String, Object> initRenders(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        if (p.deliveredTo == null || p.deliveredTo.isBlank()) throw new IllegalStateException("Chưa giao 6 file.");
        renders.init(p, Path.of(p.deliveredTo).resolve("all-video-prompts.xlsx"));
        return getRenders(id);
    }

    @PostMapping("/projects/{id}/renders/{n}")
    public Map<String, Object> renderAttempt(@PathVariable String id, @PathVariable int n, @RequestBody Map<String, Object> b) throws Exception {
        store.get(id);
        renders.attempt(id, n, str(b, "result"), str(b, "error"), b.get("credits") instanceof Number c ? c.doubleValue() : 0, str(b, "note"));
        return getRenders(id);
    }

    @PostMapping("/projects/{id}/renders-bulk")
    public Map<String, Object> renderBulk(@PathVariable String id, @RequestBody Map<String, Object> b) throws Exception {
        store.get(id);
        Map<String, Object> r = new HashMap<>(renders.bulk(id, str(b, "text")));
        r.putAll(getRenders(id));
        return r;
    }

    /** Sổ chi phí + kinh tế đơn vị: $ token theo bước/model/đơn vị, $ render (credit), $/phút phim. */
    @GetMapping("/projects/{id}/costs")
    public Map<String, Object> costs(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        Settings s = settings.get();
        Map<String, Object> m = new LinkedHashMap<>(ledger.summary(id));
        Map<String, Object> rs = renders.stats(id, s.renderCreditUsd);
        double tokenUsd = ((Number) m.get("usd")).doubleValue();
        double renderUsd = Boolean.TRUE.equals(rs.get("ready")) ? ((Number) rs.get("renderUsd")).doubleValue() : 0;
        Integer segs = forecast.actualSegments(p);
        double minutes = Boolean.TRUE.equals(rs.get("ready")) ? ((Number) rs.get("totalMinutes")).doubleValue() : segs == null ? 0 : segs * 15 / 60.0;
        m.put("renderUsd", renderUsd);
        m.put("renderCredits", Boolean.TRUE.equals(rs.get("ready")) ? rs.get("credits") : 0);
        m.put("videoMinutes", minutes);
        m.put("tokenUsdPerMinute", minutes > 0 ? tokenUsd / minutes : null);
        m.put("totalUsdPerMinute", minutes > 0 ? (tokenUsd + renderUsd) / minutes : null);
        m.put("notional", !"api".equals(s.engine));
        m.put("renderCreditUsd", s.renderCreditUsd);
        return m;
    }

    // ------------------------------------------------------------------ nhập dự án từ app cũ

    @PostMapping("/import/scan")
    public List<Map<String, Object>> importScan(@RequestBody Map<String, String> b) throws Exception {
        String path = b.getOrDefault("path", "").strip();
        if (path.isEmpty()) throw new IllegalArgumentException("Chọn thư mục dự án (hoặc data/projects) của app cũ.");
        return importer.scan(Path.of(path));
    }

    @PostMapping("/import")
    public Project importProject(@RequestBody Map<String, String> b) throws Exception {
        String path = b.getOrDefault("path", "").strip();
        if (path.isEmpty()) throw new IllegalArgumentException("Thiếu đường dẫn dự án cũ.");
        return importer.importOne(Path.of(path));
    }

    // ------------------------------------------------------------------ phát hành theo tập (sau Duyệt)

    @GetMapping("/projects/{id}/episodes")
    public EpisodeMetaService.Meta getEpisodes(@PathVariable String id) throws Exception {
        return episodes.refresh(store.get(id));
    }

    @PostMapping("/projects/{id}/episodes/suggest")
    public Map<String, Object> suggestEpisodes(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        return jobs.start(id, "meta", job -> episodes.suggest(job, p)).summary();
    }

    @PutMapping("/projects/{id}/episodes/{ep}/choose")
    public EpisodeMetaService.Meta chooseTitle(@PathVariable String id, @PathVariable String ep, @RequestBody Map<String, String> b) throws Exception {
        store.get(id);
        return episodes.choose(id, ep, b.get("title"));
    }

    @GetMapping("/projects/{id}/episodes.csv")
    public ResponseEntity<byte[]> episodesCsv(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        episodes.refresh(p);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename("phat-hanh-" + p.id + ".csv", StandardCharsets.UTF_8).build().toString())
                .header(HttpHeaders.CONTENT_TYPE, "text/csv; charset=utf-8")
                .body(episodes.csv(id).getBytes(StandardCharsets.UTF_8));
    }

    // ------------------------------------------------------------------ Visual Bible theo series

    @GetMapping("/projects/{id}/bible")
    public Map<String, Object> getBible(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("series", p.series);
        m.put("seriesList", bible.seriesList());
        m.put("bible", p.series.isBlank() ? null : bible.get(p.series));
        return m;
    }

    /** Lưu nhân vật của phim này (characters.md đầu vào Omni + ảnh reference đã duyệt trong thư mục giao) vào bible của series. */
    @PostMapping("/projects/{id}/bible/save")
    public Map<String, Object> saveBible(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        if (p.series.isBlank()) throw new IllegalArgumentException("Đặt tên series cho dự án trước.");
        bible.saveFrom(p);
        return getBible(id);
    }

    /** Chép ảnh đã duyệt trong bible (trùng đúng ID) vào "Ảnh chờ duyệt" của phim này để người làm xem rồi dùng lại. */
    @PostMapping("/projects/{id}/bible/copy-images")
    public Map<String, Object> copyBibleImages(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        Map<String, Object> m = new LinkedHashMap<>(bible.copyImages(p));
        m.putAll(getBible(id));
        return m;
    }

    // ------------------------------------------------------------------ tác vụ

    @GetMapping("/ping")
    public Map<String, Object> ping() {
        ScriptStudioApplication.lastPing = System.currentTimeMillis();
        return Map.of("ok", true, "build", BUILD, "app", ScriptStudioApplication.APP_ID, "running", jobs.anyRunning());
    }

    /** Cửa sổ app vừa đóng (hoặc tải lại — khi đó nó ping lại ngay và app không tắt). */
    @PostMapping("/bye")
    public Map<String, Object> bye() {
        ScriptStudioApplication.lastBye = System.currentTimeMillis();
        return Map.of("ok", true);
    }

    /** Tắt hẳn app (Cap-nhat-app.bat gọi trước khi thay bản mới). */
    // ------------------------------------------------------------------ tự cập nhật (UpdateService)

    /** bản đang chạy / bản mới nhất trên GitHub / có tác vụ nào đang chạy (giao diện gọi lúc mở app và mỗi 30 phút) */
    @GetMapping("/update")
    public Map<String, Object> updateStatus() {
        Map<String, Object> m = new LinkedHashMap<>(updates.status());
        m.put("busy", jobs.anyRunning());
        return m;
    }

    /** tải + chạy bộ cài bản mới (từ chối khi có tác vụ đang chạy); bộ cài tắt app rồi mở lại */
    @PostMapping("/update/install")
    public Map<String, Object> updateInstall() throws Exception {
        return updates.install(jobs.anyRunning());
    }

    @PostMapping("/quit")
    public Map<String, Object> quit() {
        ScriptStudioApplication.quitRequested = true; // vòng chờ cửa sổ trong main() thấy cờ này thì tắt hẳn
        return Map.of("ok", true);
    }

    @GetMapping("/jobs/{id}")
    public Map<String, Object> job(@PathVariable String id, @RequestParam(defaultValue = "0") int since) {
        ScriptStudioApplication.lastPing = System.currentTimeMillis();
        Job j = jobs.get(id);
        if (j == null) throw new IllegalArgumentException("Không có tác vụ " + id + " (app đã khởi động lại? log còn trong data/projects/<dự án>/logs/)");
        Map<String, Object> m = new HashMap<>(j.summary());
        m.put("events", j.since(since));
        m.put("size", j.size());
        m.put("questions", j.questions());
        return m;
    }

    @PostMapping("/jobs/{id}/answer")
    public Map<String, Object> answer(@PathVariable String id, @RequestBody Map<String, String> b) {
        Job j = jobs.get(id);
        if (j == null) throw new IllegalArgumentException("Không có tác vụ " + id);
        j.answer(b.get("questionId"), b.getOrDefault("text", ""));
        return j.summary();
    }

    @PostMapping("/jobs/{id}/cancel")
    public Map<String, Object> cancel(@PathVariable String id) {
        Job j = jobs.get(id);
        if (j == null) throw new IllegalArgumentException("Không có tác vụ " + id);
        j.cancel();
        return j.summary();
    }

    // ------------------------------------------------------------------ file kết quả

    @GetMapping("/projects/{id}/files/{name}")
    public ResponseEntity<FileSystemResource> download(@PathVariable String id, @PathVariable String name) throws Exception {
        Project p = store.get(id);
        if (!deliveredNames(p).contains(name) || p.deliveredTo == null || p.deliveredTo.isBlank())
            return ResponseEntity.notFound().build();
        Path f = Path.of(p.deliveredTo).resolve(name);
        if (!Files.exists(f)) return ResponseEntity.notFound().build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name, StandardCharsets.UTF_8).build().toString())
                .body(new FileSystemResource(f));
    }

    // ------------------------------------------------------------------ chuyển Seedance → Flow Omni ≤15s

    /** Thư mục nguồn mặc định (bộ Seedance vừa giao) và thư mục kết quả gợi ý. */
    @GetMapping("/projects/{id}/flow-convert")
    public Map<String, Object> flowConvertInfo(@PathVariable String id) throws Exception {
        Project p = store.get(id);
        String src = p.deliveredTo == null ? "" : p.deliveredTo;
        Map<String, Object> m = new HashMap<>();
        m.put("src", src);
        m.put("out", src.isBlank() ? "" : flowOut(Path.of(src)).toString());
        Job j = jobs.latestFor(id, "flow");
        m.put("jobId", j == null ? "" : j.id);
        return m;
    }

    /** Thư mục kết quả khuôn ngắn cạnh thư mục giao: "<thư mục giao> - FLOW". */
    static Path flowOut(Path delivered) {
        return delivered.resolveSibling(delivered.getFileName() + " - FLOW");
    }

    /** Chuyển bộ 2 file Excel Seedance (clip dài) thành prompt Google Flow Omni ≤15s (FlowConvertService). limit &gt; 0 = chạy thử N clip đầu. */
    @PostMapping("/projects/{id}/flow-convert")
    public Map<String, Object> flowConvert(@PathVariable String id, @RequestBody Map<String, Object> b) throws Exception {
        Project p = store.get(id);
        String src = String.valueOf(b.getOrDefault("src", "")).strip();
        String out = String.valueOf(b.getOrDefault("out", "")).strip();
        int limit = b.get("limit") instanceof Number n ? n.intValue() : 0;
        if (src.isEmpty() || out.isEmpty()) throw new IllegalArgumentException("Chọn thư mục nguồn (bộ Seedance) và thư mục kết quả.");
        FlowConvertService.read(Path.of(src)); // báo lỗi ngay nếu thư mục không đúng bộ Seedance
        return jobs.start(id, "flow", job -> flow.run(job, p, Path.of(src), Path.of(out), limit)).summary();
    }

    @PostMapping("/projects/{id}/open-folder")
    public Map<String, Object> openFolder(@PathVariable String id, @RequestBody(required = false) Map<String, String> b) throws Exception {
        Project p = store.get(id);
        String which = b == null ? "output" : b.getOrDefault("which", "output");
        Path dir = switch (which) {
            case "input" -> store.inputDir(id);
            case "writer" -> writer.dir(id);
            case "logs" -> store.dir(id).resolve("logs");
            case "workspace" -> pipeline.workspace(p);
            default -> p.deliveredTo == null || p.deliveredTo.isBlank() ? null : Path.of(p.deliveredTo);
        };
        if (dir == null || !Files.exists(dir)) throw new IllegalArgumentException("Chưa có thư mục này");
        new ProcessBuilder("explorer.exe", dir.toString()).start();
        return Map.of("ok", true);
    }

    /** file chính trong thư mục giao: 6 file của Omni, hoặc các file Excel của nhánh Seedance */
    private static List<String> deliveredNames(Project p) {
        if (!Seedance.is(p)) return PipelineService.SIX;
        List<String> out = new ArrayList<>();
        if (p.deliveredTo == null || p.deliveredTo.isBlank()) return out;
        try (var ls = Files.list(Path.of(p.deliveredTo))) {
            for (Path f : ls.filter(x -> Files.isRegularFile(x) && x.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(".xlsx")).sorted().toList())
                out.add(f.getFileName().toString());
        } catch (Exception ignored) {
        }
        return out;
    }

    /** mã bản giao diện: băm index.html đóng trong jar (tên file assets đổi theo mỗi lần build) */
    private static final String BUILD = buildId();

    private static String buildId() {
        try (var in = ApiController.class.getResourceAsStream("/static/index.html")) {
            if (in == null) return "dev";
            return Integer.toHexString(java.util.Arrays.hashCode(in.readAllBytes()));
        } catch (Exception e) {
            return "dev";
        }
    }

    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    public ResponseEntity<Map<String, String>> bad(RuntimeException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", String.valueOf(e.getMessage())));
    }
}
