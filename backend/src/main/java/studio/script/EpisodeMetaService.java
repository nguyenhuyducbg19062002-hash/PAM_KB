package studio.script;

import com.anthropic.models.messages.MessageParam;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.stereotype.Service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Metadata phát hành theo tập (data/projects/&lt;id&gt;/episode-meta.json) — lớp PHÂN PHỐI, đứng sau bước Duyệt:
 * không sửa kịch bản, không thêm luật vào khâu viết (RUN_PROMPT cấm; chuẩn QC V1.4 §9 cũng ghi "không áp giây cố định",
 * nên "hook 3 giây" ở đây là chọn segment mở đầu cho bản cắt TikTok/Reels, không phải luật viết).
 * Phần đọc bằng code (miễn phí): tên tập, cảnh + dòng hành động mở đầu, End Hook nguyên văn, END.
 * Sau khi Omni chia segment: segment đầu / cuối của mỗi tập (để cắt bản ngắn, chọn khung thumbnail).
 * Phần gợi ý (1 lượt Claude, bấm mới chạy): 3 tiêu đề A/B mỗi tập, loại hook mở / hook cuối, khoảnh khắc làm thumbnail
 * (trích nguyên văn từ tập). Có nạp quy chuẩn nội dung.
 */
// lint:bounded-calls(1) — "Gợi ý tiêu đề A/B" là đúng một lượt Claude cho cả phim (R-BIZ-3)
@Service
public class EpisodeMetaService {
    public static class Episode {
        public String id = "";
        public String title = "";
        public double estMinutes;
        public String openingHeading = "";
        public String openingAction = "";
        public String endHook = "";
        public boolean finalEpisode;
        // sau Omni
        public Integer firstSegment, lastSegment, segmentCount;
        // gợi ý (Claude)
        public List<String> titleVariants = new ArrayList<>();
        public String openingHookType = "";
        public String endHookType = "";
        public String thumbnailMoment = "";
        public String note = "";
        /** tiêu đề chủ dự án chọn để đăng */
        public String chosenTitle = "";
    }

    public static class Meta {
        public String source = "";
        public long updatedAt;
        public boolean suggested;
        public List<Episode> episodes = new ArrayList<>();
    }

    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT)
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    private static final Pattern EP_HEAD = Pattern.compile("(?m)^#\\s*EPISODE\\s+(\\d+)\\s*[—–-]*\\s*\"?([^\"\\n]*)\"?\\s*$");
    private static final Pattern HOOK = Pattern.compile("(?m)^>\\s*🎣\\s*End Hook:\\s*(.+)$");
    private static final Pattern EST = Pattern.compile("(?m)^Est\\. Runtime:\\s*~?\\s*([0-9.]+)");
    private static final Pattern HEADING = Pattern.compile("(?m)^\\*\\*((?:INT|EXT|I/E)\\.[^*]+)\\*\\*\\s*$");

    private final ProjectStore store;
    private final WriterPipelineService writer;
    private final SettingsStore settings;
    private final ClaudeService claude;
    private final RulesStore rules;

    public EpisodeMetaService(ProjectStore store, WriterPipelineService writer, SettingsStore settings, ClaudeService claude, RulesStore rules) {
        this.store = store;
        this.writer = writer;
        this.settings = settings;
        this.claude = claude;
        this.rules = rules;
    }

    private Path file(String id) { return store.dir(id).resolve("episode-meta.json"); }

    /** Đọc lại kịch bản (giữ gợi ý và tiêu đề đã chọn của tập trùng id), gắn segment nếu Omni đã chia. */
    public synchronized Meta refresh(Project p) throws Exception {
        String src;
        String text;
        WriterPipelineService.State st = writer.state(p.id);
        if (st != null && !st.approvedDraft.isBlank()) {
            src = "writer/" + st.approvedDraft + "/final script.md (bản đã duyệt)";
            text = WriterPipelineService.read(writer.dir(p.id).resolve(st.approvedDraft).resolve("final script.md"));
        } else {
            src = "input/final script.md";
            text = store.readText(p.id, ProjectStore.SCRIPT);
        }
        Meta fresh = parse(text);
        fresh.source = src;
        Meta old = get(p.id);
        if (old != null) {
            fresh.suggested = old.suggested;
            for (Episode e : fresh.episodes)
                for (Episode o : old.episodes)
                    if (o.id.equals(e.id)) {
                        e.titleVariants = o.titleVariants;
                        e.openingHookType = o.openingHookType;
                        e.endHookType = o.endHookType;
                        e.thumbnailMoment = o.thumbnailMoment;
                        e.note = o.note;
                        e.chosenTitle = o.chosenTitle;
                    }
        }
        attachSegments(p, fresh);
        fresh.updatedAt = System.currentTimeMillis();
        ProjectStore.writeJson(M, file(p.id), fresh);
        return fresh;
    }

    public synchronized Meta get(String id) throws Exception {
        Path f = file(id);
        return Files.exists(f) ? M.readValue(f.toFile(), Meta.class) : null;
    }

    public synchronized Meta choose(String id, String ep, String title) throws Exception {
        Meta m = get(id);
        if (m == null) throw new IllegalStateException("Chưa có metadata tập.");
        for (Episode e : m.episodes) if (e.id.equals(ep)) e.chosenTitle = title == null ? "" : title.strip();
        ProjectStore.writeJson(M, file(id), m);
        return m;
    }

    static Meta parse(String text) {
        Meta m = new Meta();
        String t = text == null ? "" : text.replace("\r\n", "\n");
        Matcher h = EP_HEAD.matcher(t);
        List<int[]> spans = new ArrayList<>();
        List<String[]> heads = new ArrayList<>();
        while (h.find()) {
            spans.add(new int[]{h.start(), 0});
            heads.add(new String[]{h.group(1), h.group(2).strip()});
        }
        for (int i = 0; i < spans.size(); i++) spans.get(i)[1] = i + 1 < spans.size() ? spans.get(i + 1)[0] : t.length();
        for (int i = 0; i < spans.size(); i++) {
            String body = t.substring(spans.get(i)[0], spans.get(i)[1]);
            Episode e = new Episode();
            e.id = String.format("EP%02d", Integer.parseInt(heads.get(i)[0]));
            e.title = heads.get(i)[1];
            Matcher est = EST.matcher(body);
            if (est.find()) try { e.estMinutes = Double.parseDouble(est.group(1)); } catch (Exception ignored) {}
            Matcher hd = HEADING.matcher(body);
            if (hd.find()) {
                e.openingHeading = hd.group(1).strip();
                for (String line : body.substring(hd.end()).split("\n")) {
                    String s = line.strip();
                    if (s.isEmpty() || s.startsWith("**") || s.startsWith(">") || s.startsWith("#")) continue;
                    e.openingAction = s.length() > 300 ? s.substring(0, 300) + "…" : s;
                    break;
                }
            }
            Matcher hk = HOOK.matcher(body);
            String last = null;
            while (hk.find()) last = hk.group(1).strip();
            e.endHook = last == null ? "" : last;
            e.finalEpisode = last == null && Pattern.compile("(?m)^\\W*END\\W*$").matcher(body).find();
            m.episodes.add(e);
        }
        return m;
    }

    /** planning/all-segments.json: cảnh "EP03-S2" → tập EP03; allIndex = STT của segment trong bộ 6 file. */
    private void attachSegments(Project p, Meta m) {
        if (p.film == null || p.film.isBlank()) return;
        Path f = Engines.omni(settings.get()).resolve("production-" + p.film).resolve("planning").resolve("all-segments.json");
        if (!Files.isRegularFile(f)) return;
        try {
            JsonNode j = M.readTree(f.toFile());
            JsonNode a = j.isArray() ? j : j.path("segments");
            Map<String, int[]> by = new LinkedHashMap<>();
            for (JsonNode s : a) {
                String scene = s.path("scene").asText();
                Matcher mm = Pattern.compile("^EP(\\d+)").matcher(scene);
                if (!mm.find()) continue;
                String ep = String.format("EP%02d", Integer.parseInt(mm.group(1)));
                int idx = s.path("allIndex").asInt();
                int[] r = by.computeIfAbsent(ep, k -> new int[]{Integer.MAX_VALUE, 0, 0});
                r[0] = Math.min(r[0], idx);
                r[1] = Math.max(r[1], idx);
                r[2]++;
            }
            // engine gộp cả phim vào EP01 (kịch bản không có tiêu đề tập riêng) thì không gán được theo tập
            if (by.size() <= 1 && m.episodes.size() > 1) return;
            for (Episode e : m.episodes) {
                int[] r = by.get(e.id);
                if (r == null) continue;
                e.firstSegment = r[0];
                e.lastSegment = r[1];
                e.segmentCount = r[2];
            }
        } catch (Exception ignored) {
        }
    }

    /** Một lượt Claude: tiêu đề A/B + loại hook + khoảnh khắc thumbnail (trích nguyên văn). */
    public void suggest(Job job, Project p) throws Exception {
        String ruleBlock = rules.block(p.rules());
        if (ruleBlock.isBlank()) throw new IllegalStateException("Chưa chọn bộ quy chuẩn nội dung nào.");
        Meta m = refresh(p);
        if (m.episodes.isEmpty()) throw new IllegalStateException("Không tìm thấy tập nào (cần dòng “# EPISODE N — \"TITLE\"”).");
        String text;
        WriterPipelineService.State st = writer.state(p.id);
        if (st != null && !st.approvedDraft.isBlank())
            text = WriterPipelineService.read(writer.dir(p.id).resolve(st.approvedDraft).resolve("final script.md"));
        else text = store.readText(p.id, ProjectStore.SCRIPT);
        job.stage = "Gợi ý tiêu đề A/B + hook";
        job.log("stage", "▶ " + job.stage + " (" + m.episodes.size() + " tập)");
        String system = """
                You are a distribution editor for a Western live-action micro-drama sold episode by episode on YouTube Shorts, \
                TikTok and Reels. You do NOT change the script. For each episode return:
                - titles: exactly 3 English episode titles for A/B testing, each at most 60 characters, each a different angle \
                (curiosity, conflict, payoff). Concrete, no clickbait lies, nothing that is not in the episode, no ALL CAPS, no emoji.
                - openingHook: the type of the episode's opening moment, one of: reveal, threat, humiliation, question, reversal, \
                romance, other.
                - endHook: the type of the episode's last beat, one of: question, reversal, threat, payoff, cliffhanger, resolution.
                - thumbnail: ONE short action line copied word for word from that episode's script (a visual moment that would \
                make a strong still frame). Copy exactly, do not paraphrase.
                - note: one short sentence in Vietnamese on why the opening works or what is weak.
                Output ONLY a JSON array: [{"id":"EP01","titles":["…","…","…"],"openingHook":"…","endHook":"…","thumbnail":"…","note":"…"}]
                Titles and thumbnails must comply with the content rules below (they become public text on platforms).
                """ + "\n===== CONTENT COMPLIANCE =====\n" + ruleBlock;
        ClaudeService.Reply r = claude.text(system, List.of(MessageParam.ofUser("===== SCRIPT =====\n" + text)), 16000, job,
                t -> job.log("delta", t), Steps.META, "episode-meta");
        if (r.refused()) throw new IllegalStateException("Claude từ chối gợi ý.");
        String out = r.text();
        int a = out.indexOf('['), b = out.lastIndexOf(']');
        if (a < 0 || b <= a) throw new IllegalStateException("Kết quả không đúng định dạng JSON. Bấm thử lại.");
        JsonNode arr = M.readTree(out.substring(a, b + 1));
        int n = 0, badThumb = 0;
        synchronized (this) {
            Meta cur = get(p.id);
            for (JsonNode x : arr) {
                for (Episode e : cur.episodes) {
                    if (!e.id.equals(x.path("id").asText())) continue;
                    e.titleVariants = new ArrayList<>();
                    for (JsonNode tt : x.path("titles")) e.titleVariants.add(tt.asText());
                    e.openingHookType = x.path("openingHook").asText();
                    e.endHookType = x.path("endHook").asText();
                    String th = x.path("thumbnail").asText().strip();
                    // chỉ nhận khoảnh khắc trích đúng nguyên văn kịch bản
                    if (!th.isEmpty() && !text.contains(th)) { badThumb++; th = ""; }
                    e.thumbnailMoment = th;
                    e.note = x.path("note").asText();
                    n++;
                }
            }
            cur.suggested = true;
            cur.updatedAt = System.currentTimeMillis();
            ProjectStore.writeJson(M, file(p.id), cur);
        }
        job.message = "Đã gợi ý cho " + n + "/" + m.episodes.size() + " tập" + (badThumb > 0 ? " · bỏ " + badThumb + " khoảnh khắc thumbnail không trích đúng nguyên văn" : "");
        job.log("stage", "✅ " + job.message);
    }

    /** CSV để lên lịch đăng / chạy A/B (UTF-8 có BOM để Excel đọc đúng tiếng Việt). */
    public String csv(String id) throws Exception {
        Meta m = get(id);
        StringBuilder sb = new StringBuilder("\uFEFFTập,Tiêu đề gốc,Tiêu đề chọn,Tiêu đề A,Tiêu đề B,Tiêu đề C,Hook mở,Hook cuối,Segment đầu,Segment cuối,Cảnh mở,End Hook,Thumbnail\n");
        if (m == null) return sb.toString();
        for (Episode e : m.episodes) {
            List<String> t = e.titleVariants;
            sb.append(String.join(",", q(e.id), q(e.title), q(e.chosenTitle), q(t.size() > 0 ? t.get(0) : ""), q(t.size() > 1 ? t.get(1) : ""),
                    q(t.size() > 2 ? t.get(2) : ""), q(e.openingHookType), q(e.endHookType), q(e.firstSegment == null ? "" : e.firstSegment.toString()),
                    q(e.lastSegment == null ? "" : e.lastSegment.toString()), q(e.openingHeading), q(e.endHook), q(e.thumbnailMoment))).append('\n');
        }
        return sb.toString();
    }

    private static String q(String s) {
        return "\"" + (s == null ? "" : s.replace("\"", "\"\"")) + "\"";
    }
}
