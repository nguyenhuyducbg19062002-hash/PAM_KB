package studio.script;

import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageParam;
import com.anthropic.models.messages.StopReason;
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
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Chế độ viết "Writer Pipeline v0.1" (bộ của sếp, tích hợp sẵn ở engines/writer-pipeline): IDEA → story-plan → chia tập → viết từng đợt tập
 * → ước tính thời lượng → đóng băng draft-1 → người đọc QC độc lập (chuẩn V1.4) → QC-REPORT.md; tùy chọn đúng một vòng sửa → draft-2.
 * App thay Claude Code: mỗi bước là một lượt gọi Claude, file trong data/projects/<id>/writer/ là nguồn sự thật, state.json ghi
 * tiến độ nên bị ngắt (lỗi, Dừng, chạm giới hạn chi phí) thì bấm chạy lại sẽ làm tiếp, không viết lại.
 * Phương pháp đọc thẳng từ RUN_PROMPT.md trên đĩa, nên sếp sửa file là app dùng bản mới.
 */
@Service
public class WriterPipelineService {
    public static final String RUN_PROMPT = "writer-pipeline-v0.1/RUN_PROMPT.md";
    public static final String QC_STANDARD = "short-drama/MICRO_DRAMA_QC_STANDARD_V1.md";
    public static final String RESEARCH = "nghien-cuu-phuong-phap-20261030/bao-cao.md";
    public static final String QC_REVISION = "06/11/2026";

    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT)
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    /** Dòng đánh dấu phần trả lời: =====EP05===== (chấp nhận cả khoảng trắng và chú thích phía sau, vd. "=====FACTS_ADD=====   (tùy chọn)"). */
    private static final Pattern MARK = Pattern.compile("^=====\\s*([A-Z0-9_]+)\\s*=====.*$", Pattern.MULTILINE);
    /** Dòng thoại đúng mục 7: **TÊN** (ghi chú) "lời thoại" */
    private static final Pattern DIALOGUE_OK = Pattern.compile("^\\*\\*[A-Z][^*]*\\*\\*\\s*(\\([^)]*\\)\\s*)?\".+\"");
    private static final Pattern EP_ROW = Pattern.compile("^\\s*EP(\\d+)\\s*\\|\\s*(.*?)\\s*\\|\\s*([0-9]+(?:[.,][0-9]+)?)\\s*\\|\\s*(.*)$", Pattern.MULTILINE);
    private static final int BATCH_EPISODES = 4;
    private static final double BATCH_MINUTES = 10;

    private final SettingsStore settings;
    private final ProjectStore store;
    private final ClaudeService claude;
    private final RulesStore rules;

    public WriterPipelineService(SettingsStore settings, ProjectStore store, ClaudeService claude, RulesStore rules) {
        this.settings = settings;
        this.store = store;
        this.claude = claude;
        this.rules = rules;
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

    public static class State {
        public String idea = "";
        public String target = "";
        public int targetScenes = 0; // TARGET_SCENES: tổng số cảnh mong muốn (0 = tự quyết)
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
        /** Bộ quy chuẩn nội dung đã nạp cho người viết (tên bộ) — ghi vào QC-REPORT cho minh bạch; người đọc QC không nhận */
        public List<String> rulesApplied = new ArrayList<>();
        public String engine = "";
        /** Chủ dự án duyệt kịch bản sau khi đọc quyết định QC (không tự duyệt theo điểm) */
        public String approvedAt = "", approvedNote = "", approvedDraft = "";
        // vòng sửa
        public boolean fixPlanned, fixDone;
        public List<String> fixRewrite = new ArrayList<>();
        public List<String> fixWritten = new ArrayList<>();
        public String fixLog = "";
    }

    public Path dir(String projectId) { return store.dir(projectId).resolve("writer"); }

    public State state(String projectId) throws Exception {
        Path f = dir(projectId).resolve("state.json");
        return Files.exists(f) ? M.readValue(f.toFile(), State.class) : null;
    }

    /** Các quyết định nội dung của QC V1.4 (mục 8), nặng nhất trước: Chưa đủ dữ liệu / Sửa cấu trúc / Sửa cục bộ / Đạt. */
    public static final List<String> QC_DECISIONS = List.of("Chưa đủ dữ liệu", "Sửa cấu trúc", "Sửa cục bộ", "Đạt");
    private static final java.util.regex.Pattern QC_DECISION_LINE = java.util.regex.Pattern.compile(
            "^.{0,40}quyết định(?: nội dung)?[^\\n:]{0,30}[:：]([^\\n]*)",
            java.util.regex.Pattern.CASE_INSENSITIVE | java.util.regex.Pattern.UNICODE_CASE | java.util.regex.Pattern.MULTILINE);

    /**
     * Quyết định nội dung mà người đọc độc lập ghi trong qc-reader.md (dòng "Quyết định …: <mức>"); null nếu không đọc ra được.
     * Dùng cho chế độ tự duyệt.
     */
    public String qcDecision(String projectId) throws Exception {
        Path f = dir(projectId).resolve("qc-reader.md");
        return Files.exists(f) ? decisionOf(read(f)) : null;
    }

    /**
     * Mức quyết định trong một bài QC. Có nhiều dòng thì lấy mức NẶNG nhất (thà sửa thêm còn hơn duyệt nhầm);
     * "không đạt" / "chưa đạt" không bao giờ là Đạt (tính là Sửa cấu trúc). Không đọc ra → null (chế độ tự duyệt dừng chờ người).
     */
    static String decisionOf(String text) {
        java.util.regex.Matcher m = QC_DECISION_LINE.matcher(String.valueOf(text).replace("*", ""));
        String worst = null;
        while (m.find()) {
            String v = m.group(1).toLowerCase(java.util.Locale.ROOT);
            String d = null;
            int best = Integer.MAX_VALUE;
            for (String c : QC_DECISIONS) {
                int i = v.indexOf(c.toLowerCase(java.util.Locale.ROOT));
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
        M.writeValue(w.resolve("state.json").toFile(), st);
    }

    public Path root() { return Engines.writer(settings.get()); }

    public boolean found() {
        return Files.isRegularFile(root().resolve(RUN_PROMPT)) && Files.isRegularFile(root().resolve(QC_STANDARD));
    }

    /** Làm lại từ đầu: không xóa, chỉ đổi tên thư mục cũ thành writer-old-<thời điểm>. */
    public void reset(String projectId) throws Exception {
        Path w = dir(projectId);
        if (!Files.exists(w)) return;
        String stamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"));
        Files.move(w, w.resolveSibling("writer-old-" + stamp));
    }

    // ------------------------------------------------------------------ chạy (bước 1 → QC)

    public void run(Job job, Project p) throws Exception {
        State[] cur = new State[1];
        try {
            runSteps(job, p, cur);
        } catch (ClaudeService.CancelledException | PipelineService.BudgetPause | ClaudeCli.RateLimitPause e) {
            noteStop(p.id, cur[0], e instanceof PipelineService.BudgetPause ? "chạm giới hạn chi phí"
                    : e instanceof ClaudeCli.RateLimitPause ? "gói Claude chạm hạn mức (app tự tạm dừng)" : "chủ dự án bấm Dừng", job.stage);
            throw e;
        }
    }

    /** Ghi lần ngắt vào mục Can thiệp (RUN_PROMPT mục 3 và 8.4). */
    private void noteStop(String projectId, State st, String why, String stage) {
        try {
            if (st == null) st = state(projectId);
            if (st == null) return;
            st.interventions.add(now() + " — (d) " + why + " ở bước “" + (stage == null || stage.isBlank() ? lastMilestone(st) : stage) + "”.");
            save(dir(projectId), st);
        } catch (Exception ignored) {
        }
    }

    /** RUN_PROMPT mục 2: chuẩn QC V1.4 bản sửa 06/11/2026 là BẮT BUỘC — thiếu hoặc sai bản thì không chạy. */
    private void requireQcStandard() throws Exception {
        Path qc = root().resolve(QC_STANDARD);
        if (!Files.isRegularFile(qc))
            throw new IllegalStateException("Thiếu " + QC_STANDARD + " (bắt buộc theo RUN_PROMPT mục 2) trong " + root() + ".");
        String first = read(qc).lines().findFirst().orElse("");
        if (!first.contains(QC_REVISION))
            throw new IllegalStateException(QC_STANDARD + " không phải bản sửa " + QC_REVISION + " (dòng đầu: \"" + first
                    + "\"). RUN_PROMPT mục 2 yêu cầu đúng bản này — thay file rồi chạy lại.");
        if (!Files.isRegularFile(root().resolve(RUN_PROMPT)))
            throw new IllegalStateException("Thiếu " + RUN_PROMPT + " trong " + root() + ".");
    }

    /** Quy chế làm video của chủ dự án: người viết luôn phải nhận ít nhất một bộ quy chuẩn nội dung. */
    private void requireRules(Project p) {
        if (rules.block(p.rules()).isBlank())
            throw new IllegalStateException("Chưa chọn bộ quy chuẩn nội dung nào (nền tảng / thể loại). Tick ở mục “🛡 Quy chuẩn nội dung” rồi chạy lại.");
    }

    private void runSteps(Job job, Project p, State[] cur) throws Exception {
        Path w = dir(p.id);
        String idea = norm(p.writerIdea);
        if (idea.isBlank()) throw new IllegalStateException("Dán IDEA vào ô IDEA trước.");
        requireQcStandard();
        requireRules(p);
        String system = system(p);
        State st = state(p.id);
        cur[0] = st;
        if (st == null) {
            st = new State();
            cur[0] = st;
            st.idea = idea;
            st.target = p.writerTarget == null ? "" : p.writerTarget.strip();
            st.targetScenes = Math.max(0, p.writerScenes);
            Settings s = settings.get();
            st.model = s.model;
            st.effort = s.effort;
            st.engine = claude.useCli() ? "Claude Code CLI (gói Claude)" : "Claude API";
            st.rulesApplied = rules.names(p.rules());
            st.startedAt = now();
            st.missing = missingSources();
            Files.createDirectories(w.resolve("episodes"));
            write(w.resolve("input.md"), p.writerIdea.strip() + "\n");
            save(w, st);
            job.log("info", "Thư mục chạy: " + w);
        } else {
            if (!st.idea.equals(idea))
                throw new IllegalStateException("IDEA trong ô khác với input.md của lần chạy đang dở. Theo RUN_PROMPT mục 3, app không viết đè: "
                        + "khôi phục IDEA cũ, hoặc bấm “Làm lại từ đầu” (thư mục cũ được giữ lại thành writer-old-…).");
            if (st.qcDone) {
                job.log("info", "Bản này đã đóng băng draft-1 và có QC-REPORT.md. Muốn sửa thì bấm “Chạy vòng sửa”.");
                job.stage = "Đã xong QC";
                return;
            }
            if (st.designed) {
                st.interventions.add(now() + " — lần chạy trước bị ngắt sau bước “" + lastMilestone(st) + "”; app chạy tiếp từ file đã có, không viết lại.");
                save(w, st);
                job.log("info", "Chạy tiếp từ bước sau “" + lastMilestone(st) + "”.");
            }
        }
        if (!st.attempts.isEmpty()) { st.attempts.clear(); save(w, st); } // mỗi lần bấm chạy: mỗi tập lại có 3 lần thử
        for (String m : st.missing) job.log("error", "Nguồn: " + m);

        if (!st.designed) design(job, p, w, st, system);
        if (!st.split) split(job, p, w, st, system);
        while (st.written.size() < st.episodes.size()) writeBatch(job, p, w, st, system);
        if (!st.runtimeDone) runtime(job, w, st, "episodes");
        if (!st.charsFinal) finalizeCharacters(job, w, st, system);
        if (!st.assembled) assemble(job, w, st);
        if (st.frozenAt.isBlank()) freeze(job, w, st, "draft-1");
        if (!st.readerDone) reader(job, w, st);
        if (!st.analysisDone) analysis(job, w, st, system);
        if (!st.qcDone) qcReport(job, w, st);
        job.stage = "Xong: draft-1 đã đóng băng, có QC-REPORT.md";
        job.message = String.format("Xong. Đọc QC-REPORT.md; muốn sửa thì bấm “Chạy vòng sửa”. Chi phí ≈ $%.2f", job.cost);
        job.log("stage", "✅ " + job.message);
    }

    private void design(Job job, Project p, Path w, State st, String system) throws Exception {
        job.stage = "Bước 1–2: hiểu IDEA + thiết kế toàn truyện";
        job.log("stage", "▶ " + job.stage + " (RUN_PROMPT mục 4–5)");
        String u = params(st) + """
                BƯỚC NÀY: mục 4 (Hiểu IDEA) và mục 5 (Thiết kế toàn truyện theo cụm sự kiện, gồm 5.1–5.4). CHƯA chia tập.
                Trả về đúng nội dung file story-plan.md (markdown, tiếng Việt; tên riêng và câu thoại mẫu giữ tiếng Anh), không lời dẫn:
                # Story plan — <tên phim>
                ## 1. IDEA            (mục 4, đủ mọi gạch đầu dòng, gồm bảng món nợ "gieo ở đâu → trả ở đâu")
                ## 2. Thiết kế toàn truyện   (5.1 cụm ứng viên · 5.2 bảng cụm đã chọn · 5.3 chuỗi lượt cho cụm gánh phim · 5.4 kiểm toàn truyện)
                ## Facts to preserve   (gạch đầu dòng: tên, tuổi, số tiền, ngày, quy tắc năng lực, ai biết gì lúc nào)
                Không viết mục Progress (app tự ghi).

                ===== IDEA (nguyên văn, input.md) =====
                """ + st.idea;
        String plan = complete(job, system, u, 64000).strip();
        if (!plan.contains("## Facts to preserve")) plan += "\n\n## Facts to preserve\n\n";
        write(w.resolve("story-plan.md"), plan + "\n");
        st.designed = true;
        save(w, st);
        progress(w, st);
    }

    private void split(Job job, Project p, Path w, State st, String system) throws Exception {
        job.stage = "Bước 3: chia tập + characters.md bản thiết kế";
        job.log("stage", "▶ " + job.stage + " (RUN_PROMPT mục 6)");
        String u = params(st) + """
                BƯỚC NÀY: mục 6 — chia tập (tập là điểm cắt bên trong cụm; số tập là kết quả, không chọn trước) và characters.md bản thiết kế.
                Trả về ĐÚNG bốn phần sau, mỗi phần mở bằng dòng đánh dấu của nó, không gì khác:
                =====EPISODE_TABLE=====
                ## 3. Chia tập
                (bảng markdown: tập → cụm/lượt → thời lượng dự kiến → cuối tập khán giả được gì / chờ gì)
                =====EPISODES=====
                (mỗi tập một dòng, đúng dạng máy đọc:  EP01 | Episode title in English | 2.0 | một câu tiếng Việt: chuyện gì xảy ra)
                =====HEADER=====
                Title: <tên phim tiếng Anh>
                Genre: <thể loại>
                Logline: <logline tiếng Anh, một câu>
                =====CHARACTERS=====
                (toàn bộ characters.md bản thiết kế theo cuối mục 6)

                ===== story-plan.md =====
                """ + read(w.resolve("story-plan.md")) + "\n\n===== IDEA (input.md) =====\n" + st.idea;
        Map<String, String> sec = sections(complete(job, system, u, 64000));
        List<Episode> eps = new ArrayList<>();
        Matcher m = EP_ROW.matcher(sec.getOrDefault("EPISODES", ""));
        while (m.find()) {
            Episode e = new Episode();
            e.id = String.format("EP%02d", Integer.parseInt(m.group(1)));
            e.title = m.group(2).replace("\"", "").strip();
            e.minutes = Double.parseDouble(m.group(3).replace(',', '.'));
            e.brief = m.group(4).strip();
            eps.add(e);
        }
        if (eps.isEmpty() || !sec.containsKey("CHARACTERS"))
            throw new IllegalStateException("Kết quả chia tập không đúng định dạng (thiếu EPISODES/CHARACTERS). Bấm chạy lại.");
        Header h = new Header();
        String hd = sec.getOrDefault("HEADER", "");
        h.title = field(hd, "Title");
        h.genre = field(hd, "Genre");
        h.logline = field(hd, "Logline");
        String table = sec.getOrDefault("EPISODE_TABLE", "").strip();
        if (!table.isEmpty()) write(w.resolve("story-plan.md"), stripProgress(read(w.resolve("story-plan.md"))) + "\n\n" + table + "\n");
        write(w.resolve("characters.md"), sec.get("CHARACTERS").strip() + "\n");
        st.episodes = eps;
        st.header = h;
        st.split = true;
        save(w, st);
        progress(w, st);
        double total = eps.stream().mapToDouble(e -> e.minutes).sum();
        job.log("info", String.format(Locale.ROOT, "Chia %d tập, dự kiến ≈ %.1f phút: %s", eps.size(), total, h.title));
    }

    private void writeBatch(Job job, Project p, Path w, State st, String system) throws Exception {
        List<Episode> batch = new ArrayList<>();
        double mins = 0;
        for (Episode e : st.episodes) {
            if (st.written.contains(e.id)) continue;
            if (!batch.isEmpty() && (batch.size() >= BATCH_EPISODES || mins + e.minutes > BATCH_MINUTES)) break;
            batch.add(e);
            mins += e.minutes;
        }
        for (Episode e : batch) {
            int a = st.attempts.merge(e.id, 1, Integer::sum);
            if (a > 3) throw new IllegalStateException(e.id + " viết 3 lần vẫn không ra đúng định dạng. Xem log rồi bấm chạy lại.");
        }
        save(w, st);
        String range = batch.get(0).id + (batch.size() > 1 ? "–" + batch.get(batch.size() - 1).id : "");
        job.stage = "Bước 4: viết " + range + " (" + st.written.size() + "/" + st.episodes.size() + " tập đã xong)";
        job.log("stage", "▶ " + job.stage);

        StringBuilder rows = new StringBuilder();
        double allMins = st.episodes.stream().mapToDouble(x -> x.minutes).sum();
        for (Episode e : batch)
            rows.append(String.format(Locale.ROOT, "%s | %s | %.1f phút dự kiến%s | %s%n", e.id, e.title, e.minutes,
                    st.targetScenes > 0 && allMins > 0 ? String.format(Locale.ROOT, " | khoảng %d cảnh (phần của tập này trong TARGET_SCENES %d)",
                            Math.max(1, Math.round(st.targetScenes * e.minutes / allMins)), st.targetScenes) : "", e.brief));
        StringBuilder prev = new StringBuilder();
        for (Episode e : st.episodes)
            if (st.written.contains(e.id)) prev.append("\n\n===== ").append(epFile(e.id)).append(" =====\n").append(read(w.resolve("episodes").resolve(epFile(e.id))));
        String u = params(st) + "BƯỚC NÀY: mục 7 — viết các tập " + range + " (chỉ các tập này):\n" + rows + """

                Định dạng mỗi tập đúng mẫu mục 7 (để bộ ước tính thời lượng đọc đúng):
                # EPISODE N — "TITLE"
                Est. Runtime: ~X.X min
                Characters: A, B, C

                ---

                ## Scene 1
                **INT. PLACE — TIME**

                Action lines…

                **NAME** (parenthetical) "Dialogue."

                > 🎣 End Hook: …
                Lời thoại đặt trong dấu nháy kép thẳng (") — không dùng “ ”. Kết mỗi tập bằng dòng End Hook (hoặc END ở tập cuối).
                Thoại là lời người thật nói ra miệng (CRAFT mục 12), không phải câu điện tín liệt kê dữ kiện: có phản ứng và thán từ \
                đúng giọng từng người, câu bỏ dở, hỏi vặn, lặp lại chữ vừa bị đâm, từ rút gọn; khoảng 1/3 số câu, nhiều hơn ở cao trào, \
                không độn (um, uh, like) và không thêm câu để kéo thời lượng. Luật "mỗi câu thoại làm ít nhất một việc" vẫn giữ: thán từ \
                và phản ứng là một phần của câu đang làm việc, không phải câu thừa. Tiếng cười / thở dài / nấc không lời để trong \
                (ghi chú) trước lời, không bao giờ trong nháy kép; không có nháy kép lồng trong câu.
                Các tập đã viết bên dưới là nguồn sự thật: đọc lại để nối mạch, không dựa vào trí nhớ; không sửa các tập đó.
                Trong MODE TEST BASELINE không tự đọc lại rồi sửa. Không cắt/thêm để đuổi thời lượng.

                Trả về: mỗi tập mở bằng một dòng đánh dấu riêng, ví dụ =====EP05=====, rồi toàn bộ nội dung tập. Sau các tập:
                =====FACTS_ADD=====   (tùy chọn: gạch đầu dòng dữ kiện MỚI cần nhất quán về sau; không có thì bỏ phần này)
                =====PROGRESS_NOTE=====   (1–3 dòng tiếng Việt: sự kiện đã xảy ra, món nợ đã trả hay còn treo)

                ===== story-plan.md =====
                """ + read(w.resolve("story-plan.md")) + "\n\n===== characters.md =====\n" + read(w.resolve("characters.md"))
                + (prev.length() == 0 ? "\n\n(Chưa có tập nào được viết.)" : "\n\n===== CÁC TẬP ĐÃ VIẾT =====" + prev);
        Map<String, String> sec = sections(complete(job, system, u, 64000));
        int got = 0;
        for (Episode e : batch) {
            String t = episodeFrom(null, sec, e.id);
            if (t == null || !finished(t)) {
                job.log("error", e.id + ": thiếu hoặc bị cụt (không có dòng End Hook/END) — sẽ viết lại ở đợt sau.");
                continue;
            }
            write(w.resolve("episodes").resolve(epFile(e.id)), t.strip() + "\n");
            st.written.add(e.id);
            got++;
            voiceLog(job, e.id, t);
            List<String> issues = formatIssues(t);
            if (!issues.isEmpty())
                job.log("error", e.id + " — cảnh báo định dạng mục 7 (không tự sửa; bộ ước tính có thể đếm sai lời nói): "
                        + String.join(" · ", issues.subList(0, Math.min(4, issues.size()))) + (issues.size() > 4 ? " …" : ""));
        }
        String facts = sec.getOrDefault("FACTS_ADD", "").strip();
        if (!facts.isEmpty()) addFacts(w, facts);
        String note = sec.getOrDefault("PROGRESS_NOTE", "").strip();
        if (!note.isEmpty()) st.progressNotes.add(range + ": " + note.replace("\n", " "));
        save(w, st);
        progress(w, st);
        job.log("info", "Đã lưu " + got + "/" + batch.size() + " tập của đợt " + range + String.format(" · chi phí ≈ $%.2f", job.cost));
    }

    /** Chạy bộ ước tính trên từng tập và ghi đè dòng Est. Runtime (mục 7 bước 1). */
    private void runtime(Job job, Path w, State st, String sub) throws Exception {
        job.stage = "Ước tính thời lượng";
        job.log("stage", "▶ Ước tính thời lượng (bản Java của estimate_runtime.py)");
        for (Episode e : st.episodes) {
            Path f = w.resolve(sub).resolve(epFile(e.id));
            if (!Files.exists(f)) continue;
            String t = read(f);
            RuntimeEstimator.Result r = RuntimeEstimator.estimate(t);
            write(f, RuntimeEstimator.withRuntime(t, r.est()));
        }
        job.log("info", runtimeTable(w.resolve(sub), st));
        st.runtimeDone = true;
        save(w, st);
    }

    private void finalizeCharacters(Job job, Path w, State st, String system) throws Exception {
        job.stage = "Hoàn thiện characters.md";
        job.log("stage", "▶ Hoàn thiện characters.md theo kịch bản (mục 7 bước 2)");
        String u = params(st) + """
                BƯỚC NÀY: mục 7 bước 2 — hoàn thiện characters.md theo những gì kịch bản THỰC SỰ thể hiện: tuổi, vai, mục tiêu, cách nói,
                quan hệ, thay đổi đáng kể và tập xuất hiện đầu/cuối của mỗi nhân vật; chi tiết hình ảnh chỉ khi IDEA hoặc kịch bản đã nêu.
                Không sửa kịch bản. Trả về đúng nội dung file characters.md, không lời dẫn.

                ===== characters.md (bản thiết kế) =====
                """ + read(w.resolve("characters.md")) + "\n\n===== KỊCH BẢN (các tập) =====\n" + episodesText(w.resolve("episodes"), st);
        write(w.resolve("characters.md"), complete(job, system, u, 32000).strip() + "\n");
        st.charsFinal = true;
        save(w, st);
    }

    private void assemble(Job job, Path w, State st) throws Exception {
        write(w.resolve("final script.md"), scriptText(w.resolve("episodes"), st));
        voiceSummary(job, read(w.resolve("final script.md")));
        st.assembled = true;
        save(w, st);
        job.log("info", "Đã ghép final script.md.");
    }

    private String scriptText(Path epDir, State st) throws Exception {
        Header h = st.header;
        StringBuilder sb = new StringBuilder("# ").append(h.title.isBlank() ? "Untitled" : h.title).append("\n\n");
        if (!h.genre.isBlank()) sb.append("Genre: ").append(h.genre).append('\n');
        if (!h.logline.isBlank()) sb.append("Logline: ").append(h.logline).append('\n');
        for (Episode e : st.episodes) {
            Path f = epDir.resolve(epFile(e.id));
            if (Files.exists(f)) sb.append("\n---\n\n").append(read(f).strip()).append('\n');
        }
        return sb.toString();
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
            progress(w, st);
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
            progress(w, st);
            job.log("stage", "🧊 Đã đóng băng draft-1 lúc " + st.frozenAt);
        }
    }

    // ------------------------------------------------------------------ QC

    /** Người đọc độc lập: lượt gọi riêng, hội thoại mới, chỉ nhận đúng ba thứ (mục 8.1). Không kèm kế hoạch, nhân vật, luật hay lời tác giả. */
    private void reader(Job job, Path w, State st) throws Exception {
        job.stage = "Bước 5: người đọc QC độc lập";
        job.log("stage", "▶ Người đọc QC độc lập (chỉ nhận IDEA + chuẩn QC V1.4 + draft-1/final script.md)");
        String report = complete(job, Steps.READER, readerBrief(), List.of(MessageParam.ofUser(readerInput(w))), 32000).strip();
        write(w.resolve("qc-reader.md"), report + "\n");
        st.readerDone = true;
        save(w, st);
    }

    private String readerInput(Path w) throws Exception {
        return "===== input.md (IDEA) =====\n" + read(w.resolve("input.md"))
                + "\n\n===== " + QC_STANDARD + " =====\n" + read(root().resolve(QC_STANDARD))
                + "\n\n===== draft-1/final script.md =====\n" + read(w.resolve("draft-1").resolve("final script.md"));
    }

    private void analysis(Job job, Path w, State st, String system) throws Exception {
        job.stage = "Bước 5: phân tầng lỗi (phần của tác giả)";
        job.log("stage", "▶ Phân tầng lỗi theo báo cáo người đọc (mục 8.2)");
        String u = params(st) + """
                BƯỚC NÀY: mục 8.2 — phần của tác giả, làm SAU khi nhận báo cáo người đọc. Không sửa kịch bản.
                Trả về đúng hai phần:
                =====LAYERS=====
                (tiếng Việt) Với mỗi phát hiện của người đọc: bắt nguồn từ tầng nào (cấu trúc truyện / nhân vật / cách viết cảnh) và vì sao.
                Rồi trả lời bốn câu tự hỏi của mục 8.2, mỗi câu có dẫn chứng (tập + câu/hành động); đây là câu hỏi, không phải luật.
                =====GAPS=====
                (tiếng Việt) Điểm còn hụt: những gì bản này chưa làm được hoặc chưa chứng minh, ngắn gọn.

                ===== BÁO CÁO NGƯỜI ĐỌC =====
                """ + read(w.resolve("qc-reader.md")) + "\n\n===== story-plan.md =====\n" + read(w.resolve("draft-1").resolve("story-plan.md"));
        Map<String, String> sec = sections(complete(job, system, u, 32000));
        write(w.resolve("qc-author.md"), "## Phân tầng lỗi (8.2)\n\n" + sec.getOrDefault("LAYERS", "(không có)").strip()
                + "\n\n## Điểm còn hụt\n\n" + sec.getOrDefault("GAPS", "(không có)").strip() + "\n");
        st.analysisDone = true;
        save(w, st);
    }

    /** Ghép QC-REPORT.md (mục 8.4). Thời lượng do app tính, không do Claude đoán. */
    private void qcReport(Job job, Path w, State st) throws Exception {
        String author = read(w.resolve("qc-author.md"));
        StringBuilder sb = new StringBuilder("# QC-REPORT — ").append(st.header.title).append("\n\n");
        sb.append("## Phiên bản được chấm\n\n`draft-1` · đóng băng lúc ").append(st.frozenAt).append(" (giờ hệ thống)\n\n");
        sb.append("## Tham số chạy\n\n")
                .append("- MODE: TEST BASELINE · FIX_ROUND: no\n")
                .append("- TARGET_DURATION: ").append(st.target.isBlank() ? "(lấy từ IDEA; IDEA không ghi thì 30–40 phút)" : st.target).append('\n')
                .append("- TARGET_SCENES: ").append(st.targetScenes > 0 ? st.targetScenes + " · thực tế: " + sceneCount(w, st) + " cảnh" : "(tự quyết theo thời lượng) · thực tế: " + sceneCount(w, st) + " cảnh").append('\n')
                .append("- Model: ").append(st.model).append(" · effort: ").append(st.effort).append('\n')
                .append("- Bắt đầu: ").append(st.startedAt).append('\n')
                .append("- Chạy bởi app Script Studio: mỗi bước là một lượt gọi Claude qua ")
                .append(st.engine.isBlank() ? (claude.useCli() ? "Claude Code CLI (gói Claude)" : "Claude API") : st.engine)
                .append("; file trong thư mục chạy là nguồn sự thật.\n")
                .append("- Thời lượng tính bằng bản Java của `short-drama/scripts/estimate_runtime.py` (cùng hằng số 90/200, cùng cách đếm; không chạy Python).\n")
                .append("- Quy chuẩn nội dung nạp cho người viết (quy chế làm video của chủ dự án): ")
                .append(st.rulesApplied.isEmpty() ? "(theo các bộ đã tick trong dự án)" : String.join(" · ", st.rulesApplied))
                .append(". Người đọc QC độc lập KHÔNG nhận các luật này.\n\n");
        sb.append("## Nguồn thiếu\n\n").append(st.missing.isEmpty() ? "Không thiếu nguồn nào.\n\n" : "- " + String.join("\n- ", st.missing) + "\n\n");
        sb.append("## Báo cáo người đọc độc lập\n\n")
                .append("> Người đọc là một lượt gọi Claude riêng, hội thoại mới, chỉ nhận `input.md`, `").append(QC_STANDARD)
                .append("` và `draft-1/final script.md` (không có kế hoạch, hồ sơ nhân vật hay lời tác giả). Cùng model với người viết.\n\n")
                .append(read(w.resolve("qc-reader.md")).strip()).append("\n\n");
        sb.append(author.strip()).append("\n\n");
        sb.append("## Thời lượng (8.3)\n\n").append(runtimeSection(w.resolve("draft-1").resolve("episodes"), st)).append('\n');
        sb.append("## Can thiệp\n\n").append(st.interventions.isEmpty() ? "Không có can thiệp sau tin nhắn khởi động.\n"
                : "- " + String.join("\n- ", st.interventions) + "\n").append('\n');
        sb.append("## Giới hạn\n\nChưa có video, chưa có người xem thật. Thời lượng là ước tính từ số chữ. Không tuyên bố PASS.\n");
        write(w.resolve("QC-REPORT.md"), sb.toString());
        st.qcDone = true;
        st.progressNotes.add("QC xong lúc " + now());
        save(w, st);
        progress(w, st);
    }

    // ------------------------------------------------------------------ vòng sửa (mục 9, đúng một vòng)

    public void fix(Job job, Project p) throws Exception {
        Path w = dir(p.id);
        State st = state(p.id);
        if (st == null || !st.qcDone) throw new IllegalStateException("Chưa có QC-REPORT.md. Chạy Writer Pipeline tới bước QC trước.");
        if (st.fixDone) throw new IllegalStateException("Đã chạy vòng sửa (draft-2). RUN_PROMPT chỉ cho đúng một vòng.");
        if (!st.approvedAt.isBlank()) throw new IllegalStateException("Kịch bản đã được duyệt lúc " + st.approvedAt + " — không chạy vòng sửa sau khi duyệt.");
        requireQcStandard();
        requireRules(p);
        try {
            fixSteps(job, p, w, st);
        } catch (ClaudeService.CancelledException | PipelineService.BudgetPause | ClaudeCli.RateLimitPause e) {
            noteStop(p.id, null, e instanceof PipelineService.BudgetPause ? "chạm giới hạn chi phí (vòng sửa)"
                    : e instanceof ClaudeCli.RateLimitPause ? "gói Claude chạm hạn mức (vòng sửa, app tự tạm dừng)" : "chủ dự án bấm Dừng (vòng sửa)", job.stage);
            throw e;
        }
    }

    private void fixSteps(Job job, Project p, Path w, State st) throws Exception {
        String system = system(p);
        // mỗi lần bấm "Chạy vòng sửa": mỗi tập lại có 3 lần thử (trước đây bộ đếm cộng dồn qua các lần bấm nên bấm lại là báo lỗi ngay)
        if (st.attempts.keySet().removeIf(k -> k.startsWith("fix-"))) save(w, st);
        if (!st.fixPlanned) fixPlan(job, w, st, system);
        while (!st.fixWritten.containsAll(st.fixRewrite)) fixBatch(job, w, st, system);
        // chạy lại ước tính, ghép lại, chép sang draft-2
        runtime(job, w, st, "episodes");
        write(w.resolve("final script.md"), scriptText(w.resolve("episodes"), st));
        voiceSummary(job, read(w.resolve("final script.md")));
        freeze(job, w, st, "draft-2");
        job.log("stage", "🧊 Đã chép bản sau sửa vào draft-2/");
        String recheck = recheck(job, w, st);
        String qc = read(w.resolve("QC-REPORT.md"));
        qc = qc.replace("- MODE: TEST BASELINE · FIX_ROUND: no", "- MODE: TEST BASELINE · FIX_ROUND: yes (vòng sửa chạy sau QC)");
        qc = qc.replace("`draft-1` · đóng băng lúc " + st.frozenAt + " (giờ hệ thống)\n",
                "`draft-1` · đóng băng lúc " + st.frozenAt + " (giờ hệ thống)\n\ndraft-2: chỉ kiểm lại có giới hạn, chưa chấm lại.\n");
        qc += "\n## Vòng sửa\n\nHoàn tất lúc " + now() + ". Tập đã chạm: " + (st.fixRewrite.isEmpty() ? "(không)" : String.join(", ", st.fixRewrite))
                + ".\n\n" + st.fixLog.strip() + "\n\n### Thời lượng draft-2\n\n" + runtimeSection(w.resolve("draft-2").resolve("episodes"), st)
                + "\n### Người đọc kiểm lại các chỗ đã sửa\n\n" + recheck.strip() + "\n";
        int ci = qc.indexOf("## Can thiệp\n"), gi = qc.indexOf("\n## Giới hạn");
        if (ci >= 0 && gi > ci)
            qc = qc.substring(0, ci) + "## Can thiệp\n\n" + (st.interventions.isEmpty() ? "Không có can thiệp sau tin nhắn khởi động.\n"
                    : "- " + String.join("\n- ", st.interventions) + "\n") + qc.substring(gi);
        write(w.resolve("QC-REPORT.md"), qc);
        st.fixDone = true;
        st.progressNotes.add("Vòng sửa xong lúc " + now());
        save(w, st);
        progress(w, st);
        job.stage = "Xong vòng sửa: draft-2";
        job.message = String.format("Xong vòng sửa. draft-1 giữ nguyên; bản sau sửa ở draft-2/ và final script.md. Chi phí ≈ $%.2f", job.cost);
        job.log("stage", "✅ " + job.message);
    }

    private void fixPlan(Job job, Path w, State st, String system) throws Exception {
        job.stage = "Vòng sửa: lập kế hoạch sửa";
        job.log("stage", "▶ Vòng sửa — lập kế hoạch (RUN_PROMPT mục 9)");
        String base = params(st) + """
                BƯỚC NÀY: mục 9 — vòng sửa, đúng một vòng. Bước con: LẬP KẾ HOẠCH SỬA (các tập sẽ được viết lại ở lượt sau).
                Chỉ sửa lỗi "Bắt buộc" có bằng chứng, tại đúng tầng gây ra lỗi; đồng bộ mọi phần liên quan; không làm yếu điểm Keep;
                mỗi chỗ sửa phải đổi điều xảy ra trên màn hình (đổi nhãn không tính).
                Nếu một chỗ sửa buộc phải đổi điều IDEA đã ghi: chỉ trả về phần =====QUESTION===== (câu hỏi tiếng Việt cho chủ dự án), không gì khác.
                Nếu không, trả về đúng các phần:
                =====FIXLOG=====
                (tiếng Việt) bảng: lỗi → tầng → sẽ sửa gì → ở tập/cảnh nào; rồi những gì KHÔNG sửa và lý do.
                =====REWRITE=====
                (danh sách tập phải viết lại, cách nhau bởi dấu phẩy, ví dụ: EP03, EP07; không có thì để trống)
                =====STORY_PLAN=====
                (toàn bộ story-plan.md sau sửa, hoặc đúng một chữ UNCHANGED)
                =====CHARACTERS=====
                (toàn bộ characters.md sau sửa, hoặc đúng một chữ UNCHANGED)

                ===== QC-REPORT.md =====
                """ + read(w.resolve("QC-REPORT.md")) + "\n\n===== story-plan.md =====\n" + read(w.resolve("story-plan.md"))
                + "\n\n===== characters.md =====\n" + read(w.resolve("characters.md"))
                + "\n\n===== IDEA (input.md) =====\n" + st.idea
                + "\n\n===== KỊCH BẢN HIỆN HÀNH (các tập) =====\n" + episodesText(w.resolve("episodes"), st);
        String extra = "";
        for (int i = 0; i < 3; i++) {
            Map<String, String> sec = sections(complete(job, system, base + extra, 64000));
            if (sec.containsKey("QUESTION") && !sec.containsKey("FIXLOG")) {
                String q = sec.get("QUESTION").strip();
                String a = job.ask("Vòng sửa", q);
                if (a == null) throw new ClaudeService.CancelledException();
                st.interventions.add(now() + " — vòng sửa: Claude hỏi “" + oneLine(q) + "”; chủ dự án quyết định: “" + oneLine(a) + "”.");
                save(w, st);
                extra += "\n\n===== QUYẾT ĐỊNH CỦA CHỦ DỰ ÁN =====\nCâu hỏi: " + q + "\nTrả lời: " + a + "\nÁp dụng quyết định này và trả về kế hoạch sửa.";
                continue;
            }
            if (!sec.containsKey("FIXLOG")) throw new IllegalStateException("Kế hoạch sửa không đúng định dạng (thiếu FIXLOG). Bấm chạy lại.");
            st.fixLog = sec.get("FIXLOG").strip();
            st.fixRewrite = new ArrayList<>();
            Matcher m = Pattern.compile("EP\\s*(\\d+)").matcher(sec.getOrDefault("REWRITE", ""));
            while (m.find()) {
                String id = String.format("EP%02d", Integer.parseInt(m.group(1)));
                if (st.episodes.stream().anyMatch(e -> e.id.equals(id)) && !st.fixRewrite.contains(id)) st.fixRewrite.add(id);
            }
            String sp = sec.getOrDefault("STORY_PLAN", "UNCHANGED").strip();
            if (!sp.isEmpty() && !sp.equals("UNCHANGED")) write(w.resolve("story-plan.md"), stripProgress(sp) + "\n");
            String ch = sec.getOrDefault("CHARACTERS", "UNCHANGED").strip();
            if (!ch.isEmpty() && !ch.equals("UNCHANGED")) write(w.resolve("characters.md"), ch + "\n");
            st.fixPlanned = true;
            save(w, st);
            progress(w, st);
            job.log("info", "Kế hoạch sửa: viết lại " + (st.fixRewrite.isEmpty() ? "0 tập" : String.join(", ", st.fixRewrite)));
            return;
        }
        throw new IllegalStateException("Đã hỏi 3 lần mà chưa có kế hoạch sửa. Xem log.");
    }

    private void fixBatch(Job job, Path w, State st, String system) throws Exception {
        List<String> batch = new ArrayList<>();
        for (String id : st.fixRewrite) if (!st.fixWritten.contains(id) && batch.size() < 3) batch.add(id);
        for (String id : batch) {
            int a = st.attempts.merge("fix-" + id, 1, Integer::sum);
            if (a > 3) throw new IllegalStateException(id + " sửa 3 lần vẫn không ra đúng định dạng. Xem log rồi bấm chạy lại.");
        }
        save(w, st);
        String range = String.join(", ", batch);
        job.stage = "Vòng sửa: viết lại " + range;
        job.log("stage", "▶ " + job.stage);
        String u = params(st) + "BƯỚC NÀY: mục 9 — vòng sửa, bước con VIẾT LẠI các tập: " + range + """

                Viết lại TOÀN BỘ từng tập này theo FIXLOG: chỉ đổi đúng các chỗ cần sửa, phần còn lại giữ nguyên văn; không làm yếu điểm Keep.
                Giữ đúng định dạng tập của mục 7 (dấu nháy kép thẳng cho lời thoại, kết bằng End Hook hoặc END).
                Không gọt thoại tự nhiên thành câu thông tin: thán từ, câu bỏ dở, câu hỏi vặn, lời gọi tên giữ nguyên, trừ khi FIXLOG \
                yêu cầu sửa chính câu đó (CRAFT mục 12).
                Trả về: mỗi tập mở bằng dòng đánh dấu riêng, ví dụ =====EP05=====, rồi toàn bộ nội dung tập. Không gì khác.

                ===== FIXLOG =====
                """ + st.fixLog + "\n\n===== story-plan.md =====\n" + read(w.resolve("story-plan.md"))
                + "\n\n===== characters.md =====\n" + read(w.resolve("characters.md"))
                + "\n\n===== KỊCH BẢN HIỆN HÀNH (các tập) =====\n" + episodesText(w.resolve("episodes"), st);
        String raw = complete(job, system, u, 64000);
        Map<String, String> sec = sections(raw);
        for (String id : batch) {
            String t = episodeFrom(raw, sec, id);
            if (t == null || !finished(t)) {
                Path dump = w.resolve("fix-raw-" + id + "-" + System.currentTimeMillis() + ".md");
                write(dump, raw);
                job.log("error", id + ": thiếu hoặc bị cụt (không thấy dòng \"# EPISODE\" + End Hook/END) — sẽ viết lại ở đợt sau. Bài Claude trả về được lưu ở " + dump.getFileName()
                        + " · đầu bài: " + oneLine(t == null ? raw.strip() : t.strip()).substring(0, Math.min(160, oneLine(t == null ? raw.strip() : t.strip()).length())));
                continue;
            }
            write(w.resolve("episodes").resolve(epFile(id)), t.strip() + "\n");
            st.fixWritten.add(id);
            voiceLog(job, id, t);
        }
        save(w, st);
    }

    /** Gửi lại cho chính người đọc ở 8.1 (cùng hội thoại) đúng các chỗ đã sửa để kiểm; không chấm lại toàn phim. */
    private String recheck(Job job, Path w, State st) throws Exception {
        job.stage = "Vòng sửa: người đọc kiểm lại";
        job.log("stage", "▶ Người đọc kiểm lại các chỗ đã sửa");
        StringBuilder changed = new StringBuilder();
        for (String id : st.fixRewrite)
            changed.append("\n\n===== draft-2/episodes/").append(epFile(id)).append(" =====\n").append(read(w.resolve("draft-2").resolve("episodes").resolve(epFile(id))));
        List<MessageParam> conv = new ArrayList<>();
        conv.add(MessageParam.ofUser(readerInput(w)));
        conv.add(MessageParam.ofAssistant(read(w.resolve("qc-reader.md"))));
        conv.add(MessageParam.ofUser("""
                Tác giả đã chạy đúng một vòng sửa theo báo cáo của bạn. Chỉ kiểm các chỗ đã sửa (tiếng Việt, ngắn):
                1. Lỗi gốc đã hết chưa (từng lỗi).
                2. Có mâu thuẫn mới không.
                3. Điểm Keep có bị yếu đi không.
                Không chấm lại toàn phim, không mở vòng thứ hai, không viết lại kịch bản.

                ===== NHẬT KÝ SỬA CỦA TÁC GIẢ =====
                """ + st.fixLog + (changed.length() == 0 ? "\n\n(Không tập nào được viết lại; chỉ sửa kế hoạch/hồ sơ nhân vật.)" : "\n\n===== CÁC TẬP ĐÃ SỬA (bản mới) =====" + changed)));
        String r = complete(job, Steps.READER, readerBrief(), conv, 16000).strip();
        write(w.resolve("qc-recheck.md"), r + "\n");
        return r;
    }

    // ------------------------------------------------------------------ prompt

    private String system(Project p) throws Exception {
        Path rp = root().resolve(RUN_PROMPT);
        if (!Files.isRegularFile(rp))
            throw new IllegalStateException("Không thấy " + RUN_PROMPT + " trong " + root() + ". Kiểm tra thư mục Writer Pipeline trong Cài đặt.");
        String method = between(read(rp), "=== BẮT ĐẦU PROMPT ===", "=== HẾT PROMPT ===");
        int ib = method.indexOf("## Khối IDEA");
        if (ib >= 0) method = method.substring(0, ib).strip();
        Path research = root().resolve(RESEARCH);
        String ruleBlock = rules.block(p.rules());
        return """
                You are running WRITER PIPELINE V0.1 (the method below, written in Vietnamese) from inside "Script Studio", a desktop app \
                that replaces Claude Code. The app manages the run folder and files, runs the runtime estimator (a Java port of \
                estimate_runtime.py), freezes draft-1, runs the independent QC reader as a separate fresh conversation and assembles \
                QC-REPORT.md. Each request asks you for ONE step of the method and names the exact output sections; reply with only \
                that output, nothing before or after. The files quoted in each request are the source of truth — do not rely on memory.

                Ignore the parts of the method about tools and session mechanics, which the app already handles: Bash/Python, the \
                Agent tool, checking that files exist, creating folders, SLUG/OUTPUT_ROOT, the `date` command, CLAUDE.md, resuming \
                and writing the Progress section. Everything else in the method — the creative method, its constraints and the \
                forbidden moves — applies in full. Plans and analysis in Vietnamese; the script in natural American English.

                ===== RUN_PROMPT.md (phương pháp) =====
                """ + method
                + (Files.isRegularFile(research)
                ? "\n\n===== " + RESEARCH + " — các mục A.2, A.3, B.3, B.4, D (RUN_PROMPT mục 2 chỉ định đọc đúng các mục này) =====\n"
                + researchSections(read(research)) : "")
                + (ruleBlock.isBlank() ? ""
                : "\n\n===== CONTENT COMPLIANCE (Script Studio — applies to every scene and line you write; the film will be generated "
                + "by AI video platforms) =====\n" + ruleBlock);
    }

    /**
     * RUN_PROMPT mục 2: "bao-cao.md — tùy chọn … Đọc mục A.2, A.3, B.3, B.4, D". Bản cũ dán cả file (~40 KB) vào MỌI lượt gọi;
     * nay chỉ dán đúng các mục đó (mỗi mục tới tiêu đề cùng cấp kế tiếp). Không tìm thấy mục nào thì dán cả file như cũ.
     */
    static String researchSections(String doc) {
        String[] want = {"### A.2.", "### A.3.", "### B.3.", "### B.4.", "## D."};
        String[] lines = doc.split("\n", -1);
        StringBuilder out = new StringBuilder();
        int found = 0;
        for (String w : want) {
            int level = w.indexOf(' ');
            for (int i = 0; i < lines.length; i++) {
                if (!lines[i].startsWith(w)) continue;
                found++;
                int j = i + 1;
                while (j < lines.length) {
                    String l = lines[j];
                    int h = 0;
                    while (h < l.length() && l.charAt(h) == '#') h++;
                    if (h > 0 && h <= level && h < l.length() && l.charAt(h) == ' ') break;
                    j++;
                }
                for (int k = i; k < j; k++) out.append(lines[k]).append('\n');
                out.append('\n');
                break;
            }
        }
        return found == 0 ? doc : out.toString().strip();
    }

    /** Brief của người đọc độc lập, lấy nguyên văn từ RUN_PROMPT mục 8.1. */
    private String readerBrief() throws Exception {
        String t = read(root().resolve(RUN_PROMPT));
        int i = t.indexOf("Brief giao cho người đọc");
        int a = i < 0 ? -1 : t.indexOf("```", i);
        int b = a < 0 ? -1 : t.indexOf("```", a + 3);
        if (b < 0) throw new IllegalStateException("Không tìm thấy brief người đọc (mục 8.1) trong " + RUN_PROMPT + ".");
        String brief = t.substring(t.indexOf('\n', a) + 1, b).strip();
        return brief + "\n\nCác file được dán nguyên văn trong tin nhắn (thay cho việc tự mở file). Bạn không có công cụ sửa file.";
    }

    private static String params(State st) {
        return "THAM SỐ: MODE: TEST BASELINE · FIX_ROUND: " + (st.qcDone ? "yes" : "no") + " · TARGET_DURATION: "
                + (st.target.isBlank() ? "(trống = lấy từ IDEA; IDEA không ghi = 30–40 phút)" : st.target)
                + (st.targetScenes > 0 ? " · TARGET_SCENES: " + st.targetScenes
                    + " (RÀNG BUỘC CỨNG của chủ dự án: tổng số cảnh \"## Scene\" của CẢ phim là " + st.targetScenes
                    + ", lệch tối đa ±10%. Thiết kế cụm/lượt và chia tập phải vừa con số này: gộp các nhịp cùng địa điểm và thời điểm vào một cảnh, "
                    + "bỏ cảnh chuyển tiếp không có xung đột; KHÔNG cắt khoảnh khắc bắt buộc của IDEA. Mỗi cảnh mới là một bối cảnh/thời điểm mới.)" : "")
                + "\n\n";
    }

    /** số cảnh ("## Scene") trong các tập đã viết */
    private static int sceneCount(Path w, State st) {
        int n = 0;
        for (Episode e : st.episodes) {
            Path f = w.resolve("episodes").resolve(epFile(e.id));
            if (Files.isRegularFile(f))
                try { n += (int) read(f).lines().filter(l -> l.strip().matches("(?i)^##\\s*scene\\b.*")).count(); } catch (Exception ignored) {}
        }
        return n;
    }

    private List<String> missingSources() throws Exception {
        List<String> out = new ArrayList<>();
        Path r = root();
        if (!Files.isRegularFile(r.resolve(RESEARCH))) out.add(RESEARCH + " không có (tùy chọn; vẫn chạy được).");
        Path qc = r.resolve(QC_STANDARD);
        if (!Files.isRegularFile(qc)) out.add(QC_STANDARD + " không có (BẮT BUỘC).");
        else {
            String first = read(qc).lines().findFirst().orElse("");
            if (!first.contains(QC_REVISION)) out.add(QC_STANDARD + ": dòng đầu không ghi bản sửa " + QC_REVISION + " — \"" + first + "\".");
        }
        return out;
    }

    // ------------------------------------------------------------------ gọi Claude

    private String complete(Job job, String system, String user, long maxTokens) throws Exception {
        return complete(job, Steps.WRITER, system, List.of(MessageParam.ofUser(user)), maxTokens);
    }

    /** Một lượt gọi; bị cắt vì giới hạn output thì xin viết tiếp và nối lại. */
    /** step: "writer" (người viết) hoặc "reader" (người đọc QC độc lập) — để Cài đặt chọn model riêng cho từng vai */
    private String complete(Job job, String step, String system, List<MessageParam> msgs, long maxTokens) throws Exception {
        List<MessageParam> conv = new ArrayList<>(msgs);
        StringBuilder all = new StringBuilder();
        for (int i = 0; i < 6; i++) {
            checkCancel(job);
            checkBudget(job);
            ClaudeService.Reply m = claude.text(system, conv, maxTokens, job, t -> job.log("delta", t), step, job.stage);
            String t = m.text();
            if (m.refused()) throw new IllegalStateException("Claude từ chối viết tiếp ở bước này. Xem lại IDEA / quy chuẩn.");
            all.append(t);
            if (!m.cut()) return all.toString();
            job.log("info", "Đoạn trả lời chạm giới hạn độ dài — xin Claude viết tiếp…");
            conv.add(MessageParam.ofAssistant(t));
            conv.add(MessageParam.ofUser("Your reply was cut off by the output limit. Continue EXACTLY where you stopped (mid-sentence if needed), "
                    + "without repeating anything and without any preamble."));
        }
        throw new IllegalStateException("Kết quả quá dài (bị cắt 6 lần). Thử giảm thời lượng.");
    }

    private void checkCancel(Job job) {
        if (job.cancelRequested) throw new ClaudeService.CancelledException();
    }

    private void checkBudget(Job job) {
        Settings s = settings.get();
        if (s.maxCostPerRun > 0 && job.cost >= s.maxCostPerRun) {
            job.status = Job.Status.PAUSED;
            job.message = String.format("Đã chạm giới hạn chi phí $%.2f cho một lần chạy. Bấm chạy lại để làm tiếp (giữ nguyên tiến độ).", s.maxCostPerRun);
            job.log("error", job.message);
            throw new PipelineService.BudgetPause();
        }
    }

    // ------------------------------------------------------------------ file + tiện ích

    private void progress(Path w, State st) throws Exception {
        Path f = w.resolve("story-plan.md");
        if (!Files.exists(f)) return;
        StringBuilder sb = new StringBuilder(stripProgress(read(f))).append("\n\n## Progress\n\n");
        sb.append(box(st.designed)).append("Thiết kế xong\n");
        sb.append(box(st.split)).append("Chia tập xong").append(st.split ? " (" + st.episodes.size() + " tập)" : "").append('\n');
        sb.append(box(st.split && st.written.size() == st.episodes.size())).append("Tập đã viết: ")
                .append(st.written.isEmpty() ? "chưa có" : String.join(", ", st.written)).append(" (").append(st.written.size()).append('/').append(st.episodes.size()).append(")\n");
        sb.append(box(!st.frozenAt.isBlank())).append("draft-1 đóng băng").append(st.frozenAt.isBlank() ? "" : " lúc " + st.frozenAt).append('\n');
        sb.append(box(st.qcDone)).append("QC xong\n");
        sb.append(box(st.fixDone)).append("Vòng sửa xong").append(st.fixPlanned && !st.fixDone ? " (đang chạy)" : "").append('\n');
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

    private void addFacts(Path w, String facts) throws Exception {
        Path f = w.resolve("story-plan.md");
        String t = read(f);
        int i = t.indexOf("## Facts to preserve");
        if (i < 0) {
            write(f, stripProgress(t) + "\n\n## Facts to preserve\n\n" + facts + "\n");
            return;
        }
        int j = t.indexOf("\n## ", i + 5);
        if (j < 0) write(f, t.stripTrailing() + "\n" + facts + "\n");
        else write(f, t.substring(0, j).stripTrailing() + "\n" + facts + "\n" + t.substring(j));
    }

    private String runtimeTable(Path epDir, State st) throws Exception {
        StringBuilder sb = new StringBuilder(String.format("%-10s%7s%8s%8s%9s%10s  %s%n", "file", "total", "perform", "spoken", "est min", "dự kiến", "so với dự kiến"));
        for (Episode e : st.episodes) {
            Path f = epDir.resolve(epFile(e.id));
            if (!Files.exists(f)) continue;
            RuntimeEstimator.Result r = RuntimeEstimator.estimate(read(f));
            String v = r.est() > e.minutes + RuntimeEstimator.TOLERANCE_MIN ? String.format(Locale.ROOT, "dài hơn %.1f phút", r.est() - e.minutes)
                    : r.est() < e.minutes - RuntimeEstimator.TOLERANCE_MIN ? String.format(Locale.ROOT, "ngắn hơn %.1f phút", e.minutes - r.est()) : "ok";
            sb.append(String.format(Locale.ROOT, "%-10s%7d%8d%8d%9.1f%10.1f  %s%n", epFile(e.id), r.total(), r.performed(), r.spoken(), r.est(), e.minutes, v));
        }
        sb.append("(Không cắt/thêm để đuổi thời lượng — RUN_PROMPT mục 7; con số được ghi vào QC-REPORT để QC xử lý.)\n");
        return sb.toString();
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

    private String episodesText(Path epDir, State st) throws Exception {
        StringBuilder sb = new StringBuilder();
        for (Episode e : st.episodes) {
            Path f = epDir.resolve(epFile(e.id));
            if (Files.exists(f)) sb.append("\n\n===== ").append(epFile(e.id)).append(" =====\n").append(read(f));
        }
        return sb.toString();
    }

    private static String lastMilestone(State st) {
        if (!st.approvedAt.isBlank()) return "đã duyệt " + st.approvedDraft;
        if (st.fixDone) return "vòng sửa xong";
        if (st.fixPlanned) return "lập kế hoạch sửa";
        if (st.qcDone) return "QC xong";
        if (st.analysisDone) return "phân tầng lỗi";
        if (st.readerDone) return "người đọc QC";
        if (!st.frozenAt.isBlank()) return "đóng băng draft-1";
        if (st.assembled) return "ghép final script.md";
        if (st.charsFinal) return "hoàn thiện characters.md";
        if (!st.written.isEmpty()) return "viết tới " + st.written.get(st.written.size() - 1);
        if (st.split) return "chia tập";
        return "thiết kế";
    }

    static String epFile(String id) { return id.toLowerCase(Locale.ROOT) + ".md"; }

    /**
     * Kiểm định dạng mục 7 (chỉ CẢNH BÁO, không sửa, không chặn — RUN_PROMPT cấm thêm validator vào khâu viết):
     * dòng thoại phải là **TÊN** (ghi chú) "lời" với nháy kép thẳng; bộ ước tính chỉ đếm lời nói trong "…" của dòng **TÊN**.
     */
    /** CRAFT mục 12: thoại đọc như máy hay như người nói — chỉ ghi log (DialogueVoice), không chặn, không sửa. */
    private static void voiceLog(Job job, String id, String ep) {
        try {
            List<String> v = DialogueVoice.warnings(DialogueVoice.scan(ep));
            if (!v.isEmpty()) job.log("error", id + " — thoại chưa tự nhiên (chỉ báo): " + String.join(" · ", v));
        } catch (Exception ex) {
            job.log("error", id + ": không kiểm được độ tự nhiên của thoại: " + ex.getMessage());
        }
    }

    private static void voiceSummary(Job job, String script) {
        try {
            DialogueVoice.Report r = DialogueVoice.scan(script);
            List<String> v = DialogueVoice.warnings(r);
            job.log(v.isEmpty() ? "info" : "error", String.format(Locale.ROOT, "🗣 Thoại tự nhiên: %d/%d câu (%.0f%%) có nét nói thật · %d câu điện tín · %d câu có tiếng không lời trong nháy kép%s",
                    r.spoken(), r.lines(), r.rate() * 100, r.telegrams().size(), r.sounds().size(), r.shared().isEmpty() ? "" : " · câu kêu dùng chung: " + String.join(", ", r.shared().keySet())));
        } catch (Exception ex) {
            job.log("error", "Không kiểm được độ tự nhiên của thoại: " + ex.getMessage());
        }
    }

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
                    && !s.startsWith("Est.") && !s.startsWith("Characters:")) {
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

    // ------------------------------------------------------------------ can thiệp + duyệt (ngoài các bước của Claude)

    /** Chủ dự án ghi một can thiệp (a) nhắc lại · (b) thêm chỉ dẫn · (c) tự quyết thay · (d) sửa hướng — RUN_PROMPT 8.4. */
    public State addIntervention(String projectId, String kind, String text) throws Exception {
        State st = state(projectId);
        if (st == null) throw new IllegalStateException("Chưa có lần chạy Writer Pipeline nào.");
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
     * Chủ dự án duyệt kịch bản (sau khi đọc quyết định QC) — bản hiện hành (draft-2 nếu có, không thì draft-1). Sau đó BridgeService
     * chuyển nó sang input/ theo định dạng Omni cho bước làm prompt. Không tự duyệt theo điểm.
     */
    public State approve(Project p, String note) throws Exception {
        State st = state(p.id);
        if (st == null || !st.qcDone) throw new IllegalStateException("Chưa có QC-REPORT.md — chỉ duyệt sau khi người đọc độc lập đã chấm.");
        if (note == null || note.isBlank()) throw new IllegalArgumentException("Ghi một dòng lý do duyệt (bạn đã đọc quyết định QC nào).");
        if (st.fixPlanned && !st.fixDone) throw new IllegalStateException("Vòng sửa đang dở — chạy xong vòng sửa rồi mới duyệt.");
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

    /** Báo cáo cuối (RUN_PROMPT mục 10) — phần số liệu do app ghép từ file; phần nhận định trích từ người đọc / tác giả. */
    private void finalReport(Path w, State st) throws Exception {
        String sub = st.fixDone ? "draft-2" : "draft-1";
        StringBuilder sb = new StringBuilder("# Báo cáo cuối — ").append(st.header.title).append("\n\n");
        sb.append("## 1. Phim\n\n- Thể loại: ").append(st.header.genre).append("\n- Logline: ").append(st.header.logline)
                .append("\n- Số tập: ").append(st.episodes.size()).append("\n\n### Thời lượng (").append(sub).append(")\n\n")
                .append(runtimeSection(w.resolve(sub).resolve("episodes"), st)).append('\n');
        sb.append("## 2. File\n\n- `draft-1/` — bản đầu, đóng băng lúc ").append(st.frozenAt).append(" (không bao giờ đổi)\n")
                .append(st.fixDone ? "- `draft-2/` — bản sau đúng một vòng sửa\n" : "- Không có `draft-2/` (chưa chạy vòng sửa)\n")
                .append("- `final script.md`, `characters.md`, `story-plan.md`, `QC-REPORT.md` ở thư mục ").append(w).append('\n')
                .append(st.approvedAt.isBlank() ? "" : "- Đã duyệt `" + st.approvedDraft + "` lúc " + st.approvedAt + " → chép sang input/ của dự án cho bước làm prompt\n").append('\n');
        sb.append("## 3. Đánh giá QC V1.4 của người đọc độc lập (chấm trên `draft-1`)\n\nXem `QC-REPORT.md` mục “Báo cáo người đọc độc lập” (giữ nguyên văn).\n\n");
        sb.append("## 4–6. Điểm mạnh/yếu, lỗi, rủi ro\n\n").append(read(w.resolve("qc-author.md")).strip()).append("\n\n");
        if (st.fixDone) sb.append("### Vòng sửa\n\n").append(st.fixLog.strip()).append("\n\n");
        sb.append("Nguồn thiếu: ").append(st.missing.isEmpty() ? "không." : String.join("; ", st.missing)).append("\n\n");
        sb.append("## 7. Can thiệp của chủ dự án\n\n").append(st.interventions.size()).append(" lần.\n")
                .append(st.interventions.isEmpty() ? "" : "- " + String.join("\n- ", st.interventions) + "\n").append('\n');
        sb.append("## 8. Điều bản chạy này cho thấy và chưa chứng minh\n\nChưa có video, chưa có người xem thật; thời lượng là ước tính từ số chữ. "
                + "Không kết luận quy trình thành công chỉ vì đủ cấu trúc hay điểm QC cao.\n");
        if (!st.approvedAt.isBlank()) sb.append("\nLý do duyệt của chủ dự án: ").append(st.approvedNote).append('\n');
        write(w.resolve("BAO-CAO-CUOI.md"), sb.toString());
    }

    /** Lấy một tập từ bài trả về: theo dòng đánh dấu =====EP01===== (hoặc =====EP1=====); bỏ khung ``` và lời dẫn trước dòng "# ";
     *  không có dòng đánh dấu thì cắt theo tiêu đề "# EPISODE N" trong toàn bài. */
    static String episodeFrom(String raw, Map<String, String> sec, String id) {
        int n = Integer.parseInt(id.substring(2));
        String t = sec.get(id);
        if (t == null) t = sec.get("EP" + n);
        if (t != null) {
            t = t.replaceAll("(?m)^\\s*```[a-zA-Z]*\\s*$", "").strip();
            int h = t.indexOf("# ");
            if (h > 0 && !t.startsWith("# ")) {
                int ln = t.lastIndexOf('\n', h);
                t = t.substring(ln < 0 ? 0 : ln + 1).strip();
            }
            if (finished(t)) return t;
        }
        if (raw != null) {
            Matcher m = Pattern.compile("(?m)^#\\s*EPISODE\\s+" + n + "\\b").matcher(raw);
            if (m.find()) {
                Matcher next = Pattern.compile("(?m)^(?:#\\s*EPISODE\\s+\\d+\\b|=====\\s*[A-Z0-9_]+\\s*=====)").matcher(raw);
                int end = raw.length();
                if (next.find(m.end())) end = next.start();
                String c = raw.substring(m.start(), end).replaceAll("(?m)^\\s*```[a-zA-Z]*\\s*$", "").strip();
                if (finished(c)) return c;
            }
        }
        return t;
    }

    private static boolean finished(String ep) {
        String t = ep.strip();
        return t.startsWith("# ") && (t.contains("End Hook") || Pattern.compile("(?m)^\\W*END\\W*$").matcher(t).find());
    }

    static Map<String, String> sections(String text) {
        Map<String, String> out = new LinkedHashMap<>();
        Matcher m = MARK.matcher(text);
        String name = null;
        int start = 0;
        while (m.find()) {
            if (name != null) out.put(name, text.substring(start, m.start()).strip());
            name = m.group(1);
            start = m.end();
        }
        if (name != null) out.put(name, text.substring(start).strip());
        return out;
    }

    private static String field(String block, String key) {
        Matcher m = Pattern.compile("(?m)^\\s*" + key + "\\s*:\\s*(.+)$").matcher(block);
        return m.find() ? m.group(1).strip() : "";
    }

    /** Phần giữa hai dòng mốc ĐỨNG RIÊNG một dòng (dòng giới thiệu ở đầu RUN_PROMPT.md cũng nhắc tên mốc, phải bỏ qua). */
    static String between(String t, String a, String b) {
        Matcher ma = Pattern.compile("(?m)^\\s*" + Pattern.quote(a) + "\\s*$").matcher(t);
        if (!ma.find()) throw new IllegalStateException("Không thấy dòng mốc \"" + a + "\" trong " + RUN_PROMPT + ".");
        Matcher mb = Pattern.compile("(?m)^\\s*" + Pattern.quote(b) + "\\s*$").matcher(t);
        int end = -1;
        while (mb.find()) if (mb.start() > ma.end()) end = mb.start();
        if (end < 0) throw new IllegalStateException("Không thấy dòng mốc \"" + b + "\" trong " + RUN_PROMPT + ".");
        return t.substring(ma.end(), end).strip();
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
