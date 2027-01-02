package studio.script;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Khâu viết kịch bản = bộ MICRO_DRAMA v2.0-dev (DNA thể loại) của sếp, engines/micro-drama (từ 31/12/2026; Writer Pipeline v0.1 đã gỡ,
 * bản cũ ở tag truoc-bo-writer-v01). App không tự làm từng bước: MicroDramaWriter chạy runner của gói (tools/run.py), mỗi bước một phiên
 * Claude Code. Lớp này giữ trạng thái của dự án (data/projects/<id>/writer/state.json), chép kết quả runs/<slug>/ về, đóng băng draft-1,
 * và lo phần duyệt của chủ dự án (bước Duyệt → cầu nối → Omni / Seedance).
 */
@Service
public class WriterPipelineService {
    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT)
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    /** Dòng thoại: **TÊN** (ghi chú) "lời thoại" */
    private static final Pattern DIALOGUE_OK = Pattern.compile("^\\*\\*[A-Z][^*]*\\*\\*\\s*(\\([^)]*\\)\\s*)?\".+\"");

    private final SettingsStore settings;
    private final ProjectStore store;
    private final ClaudeService claude;

    public WriterPipelineService(SettingsStore settings, ProjectStore store, ClaudeService claude) {
        this.settings = settings;
        this.store = store;
        this.claude = claude;
    }

    // ------------------------------------------------------------------ trạng thái (state.json)

    public static class Episode {
        public String id;       // EP01
        public String title = "";
        public double minutes;
        public String brief = "";
    }

    public static class Header {
        public String title = "", genre = "", logline = "";
    }

    /** Các trường v0.1 (split, written, fix…) giữ lại để đọc được state.json của phim cũ đã duyệt và để giao diện hiện tiến độ. */
    public static class State {
        public String idea = "";
        public String target = "";
        public int targetScenes = 0;
        public String model = "", effort = "";
        public String startedAt = "";
        public List<String> missing = new ArrayList<>();
        public boolean designed, split, runtimeDone, charsFinal, assembled, readerDone, analysisDone, qcDone;
        public String frozenAt = "";
        public Header header = new Header();
        public List<Episode> episodes = new ArrayList<>();
        public List<String> written = new ArrayList<>();
        public Map<String, Integer> attempts = new LinkedHashMap<>();
        public List<String> progressNotes = new ArrayList<>();
        public List<String> interventions = new ArrayList<>();
        public List<String> rulesApplied = new ArrayList<>();
        public String engine = "";
        /** Chủ dự án duyệt kịch bản sau khi đọc QC (không tự duyệt theo điểm, trừ khi bật Tự duyệt) */
        public String approvedAt = "", approvedNote = "", approvedDraft = "";
        public boolean fixPlanned, fixDone;
        public List<String> fixRewrite = new ArrayList<>();
        public List<String> fixWritten = new ArrayList<>();
        public String fixLog = "";
        /** tên lượt chạy trong engines/micro-drama/runs/ ("" = phim viết bằng bộ v0.1 cũ) */
        public String dnaSlug = "";
        /** lúc runner dừng ở cổng thiết kế (--until design); lần bấm sau viết các tập */
        public String dnaDesignAt = "";
        /** trạng thái cuối của runner (status.json): running / waiting / stopped / complete + lời nhắn */
        public String dnaStatus = "";
    }

    public Path dir(String projectId) { return store.dir(projectId).resolve("writer"); }

    public State state(String projectId) throws Exception {
        Path f = dir(projectId).resolve("state.json");
        return Files.exists(f) ? M.readValue(f.toFile(), State.class) : null;
    }

    /** Các mức quyết định nội dung, nặng nhất trước: Chưa đủ dữ liệu / Sửa cấu trúc / Sửa cục bộ / Đạt. */
    public static final List<String> QC_DECISIONS = List.of("Chưa đủ dữ liệu", "Sửa cấu trúc", "Sửa cục bộ", "Đạt");
    private static final Pattern QC_DECISION_LINE = Pattern.compile(
            "^.{0,40}quyết định(?: nội dung)?[^\\n:]{0,30}[:：]([^\\n]*)", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.MULTILINE);

    /** Quyết định ghi trong qc-reader.md (dòng "Quyết định …: <mức>"); null nếu không đọc ra được. Dùng cho chế độ tự duyệt. */
    public String qcDecision(String projectId) throws Exception {
        Path f = dir(projectId).resolve("qc-reader.md");
        return Files.exists(f) ? decisionOf(read(f)) : null;
    }

    /**
     * Mức quyết định trong một bài QC. Có nhiều dòng thì lấy mức NẶNG nhất; "không đạt" / "chưa đạt" không bao giờ là Đạt
     * (tính là Sửa cấu trúc). Không đọc ra → null (chế độ tự duyệt dừng chờ người).
     */
    static String decisionOf(String text) {
        java.util.regex.Matcher m = QC_DECISION_LINE.matcher(String.valueOf(text).replace("*", ""));
        String worst = null;
        while (m.find()) {
            String v = m.group(1).toLowerCase(Locale.ROOT);
            String d = null;
            int best = Integer.MAX_VALUE;
            for (String c : QC_DECISIONS) {
                int i = v.indexOf(c.toLowerCase(Locale.ROOT));
                if (i >= 0 && i < best) { best = i; d = c; }
            }
            if (d == null || best > 15) continue; // mức phải đứng ngay sau dấu hai chấm
            if (d.equals("Đạt") && v.substring(0, best).matches(".*\\b(không|chưa)\\s*$")) d = "Sửa cấu trúc";
            if (worst == null || QC_DECISIONS.indexOf(d) < QC_DECISIONS.indexOf(worst)) worst = d;
        }
        return worst;
    }

    private void save(Path w, State st) throws Exception {
        Files.createDirectories(w);
        ProjectStore.writeJson(M, w.resolve("state.json"), st);
    }

    /** bộ viết MICRO_DRAMA có trên đĩa không */
    public boolean found() { return MicroDramaWriter.ok(MicroDramaWriter.root()); }

    /** Làm lại từ đầu: không xóa, chỉ đổi tên thư mục cũ thành writer-old-<thời điểm>. Lượt chạy cũ trong runs/ giữ nguyên. */
    public void reset(String projectId) throws Exception {
        Path w = dir(projectId);
        if (!Files.exists(w)) return;
        String stamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"));
        Files.move(w, w.resolveSibling("writer-old-" + stamp));
    }

    // ------------------------------------------------------------------ chạy

    public void run(Job job, Project p) throws Exception {
        State[] cur = new State[1];
        try {
            runDna(job, p, cur);
        } catch (ClaudeService.CancelledException e) {
            noteStop(p.id, cur[0], "chủ dự án bấm Dừng", job.stage);
            throw e;
        }
    }

    /** Ghi lần ngắt vào mục Can thiệp. */
    private void noteStop(String projectId, State st, String why, String stage) {
        try {
            if (st == null) st = state(projectId);
            if (st == null) return;
            st.interventions.add(now() + " — (d) " + why + " ở bước “" + (stage == null || stage.isBlank() ? lastMilestone(st) : stage) + "”.");
            save(dir(projectId), st);
        } catch (Exception ignored) {
        }
    }

    /**
     * Chạy runner của sếp (MicroDramaWriter). Lần bấm đầu dừng ở cổng thiết kế (bước 0–4, như CLAUDE.md của gói: phiên mới dừng ở
     * cổng thiết kế) — trừ khi bật Tự duyệt / Tự động hoàn toàn thì chạy một mạch 0–9. Lần bấm sau: bước 5–9.
     * Xong thì chép final script.md, characters.md, episodes/, REPORT.md của runs/<slug>/ vào writer/ của dự án và đóng băng draft-1.
     * Runner tự kiểm và tự sửa (bước 3–4, 7–8): app không có "vòng sửa" riêng.
     */
    private void runDna(Job job, Project p, State[] cur) throws Exception {
        Path w = dir(p.id);
        String idea = norm(p.writerIdea);
        if (idea.isBlank()) throw new IllegalStateException("Dán IDEA vào ô IDEA trước.");
        if (!found())
            throw new IllegalStateException("Không thấy bộ viết MICRO_DRAMA ở " + MicroDramaWriter.root() + " (tools/run.py, workflow/, genres/DNA INDEX.md).");
        State st = state(p.id);
        cur[0] = st;
        if (st == null) {
            st = new State();
            cur[0] = st;
            st.idea = idea;
            st.target = p.writerTarget == null ? "" : p.writerTarget.strip();
            Settings s = settings.get();
            st.model = s.modelFor(Steps.WRITER);
            st.effort = s.effortFor(Steps.WRITER);
            st.engine = MicroDramaWriter.LABEL;
            st.startedAt = now();
            st.dnaSlug = MicroDramaWriter.slug(p);
            Files.createDirectories(w);
            write(w.resolve("input.md"), p.writerIdea.strip() + "\n");
            save(w, st);
            job.log("info", "Thư mục chạy của dự án: " + w + " · lượt chạy MICRO_DRAMA: " + MicroDramaWriter.runDir(st.dnaSlug));
        } else {
            if (st.dnaSlug.isBlank()) {
                if (st.qcDone) {
                    job.log("info", "Kịch bản này viết bằng Writer Pipeline v0.1 (bộ cũ, đã gỡ khỏi app) và đã có QC — vẫn duyệt / dùng được. "
                            + "Muốn viết lại bằng MICRO_DRAMA thì bấm “Làm lại từ đầu”.");
                    job.stage = "Đã xong";
                    return;
                }
                throw new IllegalStateException("Dự án này đang viết dở bằng Writer Pipeline v0.1 — bộ cũ đã gỡ khỏi app. Bấm “Làm lại từ đầu” để viết bằng "
                        + "MICRO_DRAMA (thư mục cũ được giữ thành writer-old-…).");
            }
            if (!st.idea.equals(idea))
                throw new IllegalStateException("IDEA trong ô khác với input.md của lần chạy đang dở. Khôi phục IDEA cũ, hoặc bấm “Làm lại từ đầu”.");
            if (st.qcDone) {
                job.log("info", "Lượt chạy MICRO_DRAMA này đã xong (" + st.dnaSlug + "). Đọc QC-REPORT.md rồi Duyệt.");
                job.stage = "Đã xong";
                return;
            }
        }
        boolean untilDesign = st.dnaDesignAt.isBlank() && !p.autoApprove && !p.fullAuto;
        job.stage = "MICRO_DRAMA: " + (untilDesign ? "bước 0–4 tới cổng thiết kế" : st.dnaDesignAt.isBlank() ? "bước 0–9 một mạch" : "bước 5–9 viết các tập");
        job.log("stage", "▶ " + MicroDramaWriter.LABEL + " — " + job.stage + ". Runner của sếp gọi Claude Code cho từng bước (phiên độc lập); "
                + "hết hạn mức 5 giờ thì runner tự chờ rồi chạy tiếp. Bấm Dừng rồi chạy lại: làm tiếp từ bước đang dở.");
        ClaudeCli.requireBash();
        MicroDramaWriter.Outcome o = MicroDramaWriter.run(job, st.dnaSlug, w.resolve("input.md"), MicroDramaWriter.minutes(st.target),
                untilDesign, st.model, st.effort, claude.cliExe());
        checkCancel(job);
        st.dnaStatus = (o.state().isBlank() ? "exit " + o.code() : o.state()) + (o.message().isBlank() ? "" : " — " + o.message());
        Path run = MicroDramaWriter.runDir(st.dnaSlug);
        String digest = MicroDramaWriter.designDigest(run);
        if (!digest.isBlank()) write(w.resolve("story-plan.md"), digest + "\n");
        String designQc = MicroDramaWriter.latestQc(run, "design");
        if (!designQc.isBlank()) write(w.resolve("qc-design.md"), designQc);
        if (!o.complete()) {
            save(w, st);
            String stop = MicroDramaWriter.read(run.resolve("RUNNER-STOP.md")).strip();
            String why = !o.message().isBlank() ? o.message() : !stop.isBlank() ? stop : AgentTools.tail(o.tail(), 1500);
            if (why.contains("hạn mức") || why.toLowerCase(Locale.ROOT).contains("quota")) {
                job.status = Job.Status.PAUSED;
                job.message = "MICRO_DRAMA dừng vì hạn mức Claude: " + why + " — khi có hạn mức, bấm “Chạy tiếp” (runner làm tiếp, không gọi lại lượt đã xong).";
                job.log("error", job.message);
                return;
            }
            throw new IllegalStateException("MICRO_DRAMA dừng (" + st.dnaStatus + "). " + why
                    + "\nThư mục lượt chạy: " + run + ". Quyết định của chủ dự án (STOP-REQUEST) ghi bằng tools/gate.py decide trong phiên Claude Code mở ở "
                    + MicroDramaWriter.root() + " (xem CLAUDE.md của gói), rồi bấm “Chạy tiếp”.");
        }
        st.designed = true;
        st.split = Files.isRegularFile(run.resolve("02-episode-plan.md"));
        if (untilDesign) {
            st.dnaDesignAt = now();
            st.progressNotes.add("Tới cổng thiết kế lúc " + st.dnaDesignAt);
            save(w, st);
            job.stage = "Tới cổng thiết kế";
            job.message = String.format("MICRO_DRAMA đã xong bước 0–4 và dừng ở cổng thiết kế. Đọc thiết kế (tab Thiết kế) và báo cáo kiểm thiết kế, "
                    + "rồi bấm “Chạy tiếp” để viết các tập (bước 5–9). Chi phí runner ≈ $%.2f", o.costUsd());
            job.log("stage", "⏸ " + job.message);
            return;
        }
        importDna(job, w, st, run);
        job.stage = "Xong: draft-1 đã đóng băng, có QC-REPORT.md";
        job.message = String.format("MICRO_DRAMA xong (cả hai cổng mở). Đọc QC-REPORT.md (REPORT.md của runner) rồi Duyệt. Chi phí runner ≈ $%.2f", o.costUsd());
        job.log("stage", "✅ " + job.message);
    }

    /** Kết quả runs/<slug>/ → writer/ của dự án (final script.md, characters.md, episodes/, báo cáo) + đóng băng draft-1. */
    private void importDna(Job job, Path w, State st, Path run) throws Exception {
        String script = read(run.resolve("final script.md"));
        String chars = read(run.resolve("characters.md"));
        if (script.isBlank() || chars.isBlank())
            throw new IllegalStateException("Runner báo xong nhưng thiếu final script.md / characters.md trong " + run + ".");
        write(w.resolve("final script.md"), script);
        write(w.resolve("characters.md"), chars);
        String[] h = MicroDramaWriter.header(script);
        st.header.title = h[0];
        st.header.genre = h[1];
        st.header.logline = h[2];
        st.episodes.clear();
        st.written.clear();
        Path eps = run.resolve("episodes");
        Files.createDirectories(w.resolve("episodes"));
        if (Files.isDirectory(eps)) try (var ls = Files.list(eps)) {
            for (Path f : ls.filter(x -> x.getFileName().toString().matches("ep\\d+\\.md")).sorted().toList()) {
                Files.copy(f, w.resolve("episodes").resolve(f.getFileName()), StandardCopyOption.REPLACE_EXISTING);
                Episode e = new Episode();
                e.id = f.getFileName().toString().replace(".md", "").toUpperCase(Locale.ROOT);
                String first = read(f).lines().filter(l -> l.startsWith("# ")).findFirst().orElse("");
                e.title = first.replaceFirst("^#\\s*EPISODE\\s*\\d+\\s*[—-]?\\s*", "").replace("\"", "").strip();
                st.episodes.add(e);
                st.written.add(e.id);
            }
        }
        String report = read(run.resolve("REPORT.md"));
        String scriptQc = MicroDramaWriter.latestQc(run, "script");
        // dòng quyết định cho chế độ Tự duyệt (decisionOf): runner chỉ báo xong khi cổng design + script đều mở (tools/gate.py)
        String decision = "Quyết định: Đạt — theo cổng của MICRO_DRAMA (cổng thiết kế và cổng kịch bản đều mở, tools/gate.py). "
                + "Cổng mở không có nghĩa kịch bản hay: đọc kết luận nội dung của người kiểm bên dưới.\n\n";
        write(w.resolve("qc-reader.md"), decision + (scriptQc.isBlank() ? report : scriptQc));
        write(w.resolve("QC-REPORT.md"), "# QC-REPORT — " + MicroDramaWriter.LABEL + "\n\n" + decision
                + "Lượt chạy: `" + run + "`\n\n---\n\n" + report.strip() + "\n\n## Can thiệp\n\n"
                + (st.interventions.isEmpty() ? "Không có can thiệp sau tin nhắn khởi động.\n" : "- " + String.join("\n- ", st.interventions) + "\n"));
        write(w.resolve("qc-author.md"), report);
        st.runtimeDone = st.charsFinal = st.assembled = true;
        save(w, st);
        freeze(job, w, st, "draft-1");
        st.readerDone = st.analysisDone = st.qcDone = true;
        save(w, st);
        progress(w, st);
        job.log("info", "Đã chép kết quả MICRO_DRAMA (" + st.episodes.size() + " tập) vào " + w + " và đóng băng draft-1.");
    }

    /** ĐÓNG BĂNG: chép story-plan, characters, final script và episodes/ vào draft-N/. draft-1 không bao giờ bị sửa. */
    private void freeze(Job job, Path w, State st, String draft) throws Exception {
        Path d = w.resolve(draft);
        if (draft.equals("draft-1") && Files.exists(d.resolve("final script.md"))) {
            // lần trước đã chép xong nhưng bị ngắt trước khi ghi giờ: giữ nguyên bản đã chép, không ghi đè
            st.frozenAt = Files.getLastModifiedTime(d.resolve("final script.md")).toInstant()
                    .atZone(java.time.ZoneId.systemDefault()).toLocalDateTime().format(TS);
            st.progressNotes.add("draft-1 đóng băng lúc " + st.frozenAt + " (lấy theo giờ file, lần chạy trước bị ngắt ngay sau khi chép)");
            save(w, st);
            job.log("info", "draft-1/ đã có từ lần chạy trước — giữ nguyên, không ghi đè.");
            return;
        }
        Files.createDirectories(d.resolve("episodes"));
        for (String f : List.of("story-plan.md", "characters.md", "final script.md"))
            if (Files.exists(w.resolve(f))) Files.copy(w.resolve(f), d.resolve(f), StandardCopyOption.REPLACE_EXISTING);
        for (Episode e : st.episodes) {
            Path f = w.resolve("episodes").resolve(epFile(e.id));
            if (Files.exists(f)) Files.copy(f, d.resolve("episodes").resolve(epFile(e.id)), StandardCopyOption.REPLACE_EXISTING);
        }
        if (draft.equals("draft-1")) {
            st.frozenAt = now();
            st.progressNotes.add("draft-1 đóng băng lúc " + st.frozenAt);
            save(w, st);
            job.log("stage", "🧊 Đã đóng băng draft-1 lúc " + st.frozenAt);
        }
    }

    private void checkCancel(Job job) {
        if (job.cancelRequested) throw new ClaudeService.CancelledException();
    }

    // ------------------------------------------------------------------ file + tiện ích

    private void progress(Path w, State st) throws Exception {
        Path f = w.resolve("story-plan.md");
        if (!Files.exists(f)) return;
        StringBuilder sb = new StringBuilder(stripProgress(read(f))).append("\n\n## Progress\n\n");
        sb.append(box(st.designed)).append("Thiết kế + kiểm thiết kế xong\n");
        sb.append(box(st.qcDone)).append("Viết ").append(st.episodes.size()).append(" tập + QC xong\n");
        sb.append(box(!st.frozenAt.isBlank())).append("draft-1 đóng băng").append(st.frozenAt.isBlank() ? "" : " lúc " + st.frozenAt).append('\n');
        if (!st.progressNotes.isEmpty()) {
            sb.append("\nGhi chú tiến độ:\n");
            for (String n : st.progressNotes) sb.append("- ").append(n).append('\n');
        }
        write(f, sb.toString());
    }

    private static String box(boolean b) { return b ? "- [x] " : "- [ ] "; }

    private static String stripProgress(String t) {
        int i = t.indexOf("\n## Progress");
        return (i >= 0 ? t.substring(0, i) : t).stripTrailing();
    }

    private String runtimeSection(Path epDir, State st) throws Exception {
        int perf = 0, spoken = 0;
        double sum = 0;
        StringBuilder rows = new StringBuilder("| Tập | Tổng chữ | Chữ biểu diễn | Lời nói | est min |\n|---|---:|---:|---:|---:|\n");
        for (Episode e : st.episodes) {
            Path f = epDir.resolve(epFile(e.id));
            if (!Files.exists(f)) continue;
            RuntimeEstimator.Result r = RuntimeEstimator.estimate(read(f));
            perf += r.performed();
            spoken += r.spoken();
            sum += r.est();
            rows.append(String.format(Locale.ROOT, "| %s | %d | %d | %d | %.1f |%n", e.id, r.total(), r.performed(), r.spoken(), r.est()));
        }
        return rows + String.format(Locale.ROOT, """

                1. Tổng chữ biểu diễn ÷ %d = **%.1f phút**
                2. Tổng lời nói ÷ %d = **%.1f phút**
                3. Tổng cột est min của từng tập (chặn trên) = **%.1f phút**

                Giả định: tốc độ nói ~140–150 từ/phút, ~35–40%% thời gian không lời. Chưa đo trên video; sai số có thể ±15%%.
                """, RuntimeEstimator.TOTAL_WPM, (double) perf / RuntimeEstimator.TOTAL_WPM,
                RuntimeEstimator.SPOKEN_WPM, (double) spoken / RuntimeEstimator.SPOKEN_WPM, sum);
    }

    private static String lastMilestone(State st) {
        if (!st.approvedAt.isBlank()) return "đã duyệt " + st.approvedDraft;
        if (st.qcDone) return "QC xong";
        if (!st.frozenAt.isBlank()) return "đóng băng draft-1";
        if (!st.dnaDesignAt.isBlank()) return "cổng thiết kế";
        if (st.designed) return "thiết kế";
        return "bắt đầu";
    }

    static String epFile(String id) { return id.toLowerCase(Locale.ROOT) + ".md"; }

    /** Cảnh báo định dạng một tập (chỉ báo, không sửa): dòng thoại phải là **TÊN** (ghi chú) "lời" với nháy kép thẳng. */
    public static List<String> formatIssues(String ep) {
        List<String> out = new ArrayList<>();
        String[] lines = ep.replace("\r\n", "\n").split("\n", -1);
        if (lines.length == 0 || !lines[0].strip().matches("# EPISODE \\d+.*")) out.add("dòng đầu không phải “# EPISODE N — \"TITLE\"”");
        if (!ep.contains("Est. Runtime:")) out.add("thiếu dòng Est. Runtime");
        if (!Pattern.compile("(?m)^---\\s*$").matcher(ep).find()) out.add("thiếu dòng --- sau khối đầu tập");
        for (int i = 0; i < lines.length; i++) {
            String s = lines[i].strip();
            if (s.isEmpty()) continue;
            String at = "dòng " + (i + 1);
            if (s.startsWith("**") && !s.startsWith("**INT") && !s.startsWith("**EXT") && !s.startsWith("**I/E")
                    && !s.startsWith("**Characters") && s.matches("^\\*\\*[A-Z][^*]*\\*\\*.*")) {
                if (s.contains("“") || s.contains("”")) out.add(at + ": nháy kép cong “ ” (phải dùng \")");
                else if (!DIALOGUE_OK.matcher(s).find()) out.add(at + ": thoại không có dạng **TÊN** (ghi chú) \"lời\"");
            } else if (s.matches("^\\*{0,2}[A-Z][A-Z .'-]{1,30}(\\s*\\([^)]*\\))?\\*{0,2}\\s*:\\s*\\S.*")
                    && !s.startsWith("Est.") && !s.startsWith("Characters:") && !s.startsWith("AUDIENCE CAPTION")) {
                out.add(at + ": thoại dạng “TÊN: …” — bộ ước tính không đếm (phải là **TÊN** \"…\")");
            }
        }
        return out;
    }

    /** Cảnh báo định dạng của mọi tập hiện hành (cho giao diện). */
    public Map<String, List<String>> formatReport(String projectId) throws Exception {
        Map<String, List<String>> out = new LinkedHashMap<>();
        State st = state(projectId);
        if (st == null) return out;
        Path epDir = dir(projectId).resolve("episodes");
        for (Episode e : st.episodes) {
            Path f = epDir.resolve(epFile(e.id));
            if (!Files.exists(f)) continue;
            List<String> is = formatIssues(read(f));
            if (!is.isEmpty()) out.put(e.id, is);
        }
        return out;
    }

    /** Bảng ước tính từng tập (cho giao diện): tổng chữ, chữ biểu diễn, lời nói, est, khai báo, kết luận. */
    public List<Map<String, Object>> runtimeRows(String projectId, String sub) throws Exception {
        List<Map<String, Object>> out = new ArrayList<>();
        State st = state(projectId);
        if (st == null) return out;
        Path epDir = dir(projectId).resolve(sub);
        for (Episode e : st.episodes) {
            Path f = epDir.resolve(epFile(e.id));
            if (!Files.exists(f)) continue;
            RuntimeEstimator.Result r = RuntimeEstimator.estimate(read(f));
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", e.id);
            m.put("title", e.title);
            m.put("planned", e.minutes);
            m.put("total", r.total());
            m.put("performed", r.performed());
            m.put("spoken", r.spoken());
            m.put("est", Math.round(r.est() * 10) / 10.0);
            m.put("declared", r.declared());
            m.put("verdict", r.verdict());
            out.add(m);
        }
        return out;
    }

    // ------------------------------------------------------------------ can thiệp + duyệt

    /** Chủ dự án ghi một can thiệp (a) nhắc lại · (b) thêm chỉ dẫn · (c) tự quyết thay · (d) sửa hướng. */
    public State addIntervention(String projectId, String kind, String text) throws Exception {
        State st = state(projectId);
        if (st == null) throw new IllegalStateException("Chưa có lần chạy bộ viết nào.");
        String k = switch (kind == null ? "" : kind) {
            case "a" -> "(a) nhắc lại yêu cầu";
            case "b" -> "(b) thêm chỉ dẫn";
            case "c" -> "(c) tự quyết thay";
            case "d" -> "(d) sửa hướng đi";
            default -> throw new IllegalArgumentException("Loại can thiệp phải là a, b, c hoặc d.");
        };
        if (text == null || text.isBlank()) throw new IllegalArgumentException("Nhập nội dung can thiệp.");
        st.interventions.add(now() + " — " + k + " ở bước “" + lastMilestone(st) + "”: " + oneLine(text));
        Path w = dir(projectId);
        save(w, st);
        if (st.qcDone) rewriteInterventions(w, st);
        return st;
    }

    private void rewriteInterventions(Path w, State st) throws Exception {
        Path f = w.resolve("QC-REPORT.md");
        String qc = read(f);
        int ci = qc.indexOf("## Can thiệp\n");
        if (ci < 0) return;
        int ni = qc.indexOf("\n## ", ci + 5);
        String body = "## Can thiệp\n\n" + (st.interventions.isEmpty() ? "Không có can thiệp sau tin nhắn khởi động.\n"
                : "- " + String.join("\n- ", st.interventions) + "\n");
        write(f, qc.substring(0, ci) + body + (ni < 0 ? "" : qc.substring(ni)));
    }

    /**
     * Chủ dự án duyệt kịch bản (sau khi đọc QC) — draft-2 nếu phim cũ có, không thì draft-1. Sau đó BridgeService chuyển nó sang input/
     * cho Omni; nhánh Seedance đọc thẳng runs/<slug>/ của MICRO_DRAMA.
     */
    public State approve(Project p, String note) throws Exception {
        State st = state(p.id);
        if (st == null || !st.qcDone) throw new IllegalStateException("Chưa có QC-REPORT.md — chỉ duyệt sau khi bộ viết chạy xong.");
        if (note == null || note.isBlank()) throw new IllegalArgumentException("Ghi một dòng lý do duyệt (bạn đã đọc kết luận QC nào).");
        if (st.fixPlanned && !st.fixDone) throw new IllegalStateException("Vòng sửa đang dở — không duyệt được.");
        Path w = dir(p.id);
        String draft = st.fixDone ? "draft-2" : "draft-1";
        st.approvedAt = now();
        st.approvedNote = oneLine(note);
        st.approvedDraft = draft;
        st.progressNotes.add("Chủ dự án duyệt " + draft + " lúc " + st.approvedAt + ": " + st.approvedNote);
        save(w, st);
        progress(w, st);
        finalReport(w, st);
        return st;
    }

    /** Báo cáo cuối — số liệu do app ghép từ file; nhận định lấy nguyên REPORT.md của runner. */
    private void finalReport(Path w, State st) throws Exception {
        String sub = st.fixDone ? "draft-2" : "draft-1";
        StringBuilder sb = new StringBuilder("# Báo cáo cuối — ").append(st.header.title).append("\n\n");
        sb.append("## 1. Phim\n\n- Bộ viết: ").append(st.engine).append(st.dnaSlug.isBlank() ? "" : " · lượt chạy `" + st.dnaSlug + "`")
                .append("\n- Thể loại: ").append(st.header.genre).append("\n- Logline: ").append(st.header.logline)
                .append("\n- Số tập: ").append(st.episodes.size()).append("\n\n### Thời lượng (").append(sub).append(", ước tính)\n\n")
                .append(runtimeSection(w.resolve(sub).resolve("episodes"), st)).append('\n');
        sb.append("## 2. File\n\n- `draft-1/` — bản đóng băng lúc ").append(st.frozenAt).append(" (không bao giờ đổi)\n")
                .append("- `final script.md`, `characters.md`, `story-plan.md`, `QC-REPORT.md` ở thư mục ").append(w).append('\n')
                .append(st.approvedAt.isBlank() ? "" : "- Đã duyệt `" + st.approvedDraft + "` lúc " + st.approvedAt + " → bước làm prompt\n").append('\n');
        sb.append("## 3. Báo cáo của bộ viết\n\n").append(read(w.resolve("qc-author.md")).strip()).append("\n\n");
        sb.append("## 4. Can thiệp của chủ dự án\n\n").append(st.interventions.size()).append(" lần.\n")
                .append(st.interventions.isEmpty() ? "" : "- " + String.join("\n- ", st.interventions) + "\n").append('\n');
        sb.append("## 5. Điều bản chạy này cho thấy và chưa chứng minh\n\nChưa có video, chưa có người xem thật; thời lượng là ước tính từ số chữ. "
                + "Cổng mở không có nghĩa kịch bản hay.\n");
        if (!st.approvedAt.isBlank()) sb.append("\nLý do duyệt của chủ dự án: ").append(st.approvedNote).append('\n');
        write(w.resolve("BAO-CAO-CUOI.md"), sb.toString());
    }

    private static String norm(String s) { return s == null ? "" : s.replace("\r\n", "\n").strip(); }

    private static String oneLine(String s) { return s.replaceAll("\\s+", " ").strip(); }

    private static String now() { return LocalDateTime.now().format(TS); }

    static String read(Path f) throws Exception {
        return Files.exists(f) ? Files.readString(f, StandardCharsets.UTF_8).replace("\r\n", "\n") : "";
    }

    private static void write(Path f, String text) throws Exception {
        Files.createDirectories(f.getParent());
        Files.writeString(f, text, StandardCharsets.UTF_8);
    }
}
