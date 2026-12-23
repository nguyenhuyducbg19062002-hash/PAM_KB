package studio.script;

import com.anthropic.models.messages.MessageParam;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * ĐỘ PHỦ KỊCH BẢN (13/12/2026, chủ dự án: "prompt thiếu trong kịch bản; kịch bản có sẵn thì phải đúng hoàn toàn").
 * Chẩn đoán IDEA_01_09_12 (docs/qa/do-phu-IDEA_01_09_12/CHAN-DOAN.md): thoại đúng 100% (khóa thoại), nhưng ~24% hành động, 24 chữ trên màn hình
 * và ~15% chỉ dẫn diễn xuất bị rơi / đổi ở bước plan, vì gate beat-coverage của engine chỉ kiểm SỐ beat được nhận.
 * Hai lớp kiểm, chạy sau khi engine dựng xong mọi prompt và trước khi giao:
 *  1. CHỮ TRÊN MÀN HÌNH — bằng máy (resources/fidelity.mjs): tin nhắn / email / tiêu đề / biển kịch bản ghi nguyên văn phải có nguyên văn trong prompt.
 *  2. HÀNH ĐỘNG + DIỄN XUẤT — Claude chấm theo cảnh (bước FIDELITY): beat nào không lên hình, bị đổi, diễn trái chỉ dẫn trong ngoặc, hoặc bị thêm.
 * Kết quả chấm được nhớ theo cảnh (planning/fidelity-cache.json): chạy lại chỉ chấm cảnh có plan / prompt đổi.
 * Chỗ chặn được giao lại cho Claude sửa plan (giữ khung cut đã khóa), tối đa 2 vòng mỗi lần chạy.
 */
public final class FidelityCheck {
    public static final String MD = "KIEM-TRA-DO-PHU.md";
    public static final String STEP = Steps.FIDELITY;
    public static final int MAX_FIX_ROUNDS = 2;
    private static final ObjectMapper JSON = new ObjectMapper();
    /** gom nhiều cảnh nhỏ vào một lượt chấm, tối đa ~chừng này ký tự. 23/12/2026: 60 000 → 30 000 — phim IDEA_21_12_01
     *  (prompt ~9 000 ký tự/clip) một lượt ôm 6–7 cảnh, người chấm bỏ sót "Claire giật lại túi … túi vẫn trong tay Duke" (EP04-S3-B). */
    private static final int BATCH_CHARS = 30_000;

    public record Problem(String segment, int order, String scene, String planFile, String type, String severity,
                          String script, String prompt, String fix, String by) {
        String key() { return scene + "|" + segment + "|" + type + "|" + script; }
    }

    public record Result(int segments, int textTotal, int scenesJudged, int scenesCached, List<Problem> problems, boolean strict) {
        public List<Problem> blocking() {
            return problems.stream().filter(p -> blocks(p, strict)).toList();
        }
        public String summary() {
            Map<String, Integer> by = new LinkedHashMap<>();
            for (Problem p : problems) by.merge(label(p.type()), 1, Integer::sum);
            return segments + " segment · " + problems.size() + " chỗ lệch (" + (by.isEmpty() ? "không có" : by.toString().replaceAll("[{}]", "")) + ") · "
                    + blocking().size() + " chỗ phải sửa" + (strict ? " (kịch bản có sẵn: kiểm nghiêm)" : "");
        }
    }

    /**
     * Chỗ nào phải sửa trước khi giao. Kịch bản có sẵn (strict): mọi hành động / chữ trên màn hình bị thiếu hoặc đổi, diễn xuất trái chỉ dẫn mức vừa trở lên,
     * sự việc bịa mức vừa trở lên. Kịch bản Writer: mức nặng + vừa, chữ trên màn hình luôn chặn.
     */
    static boolean blocks(Problem p, boolean strict) {
        boolean lowOnly = "low".equals(p.severity());
        return switch (p.type()) {
            case "MISSING_TEXT" -> true;
            case "MISSING_ACTION", "CHANGED_ACTION" -> strict || !lowOnly;
            case "CHANGED_PERFORMANCE", "ADDED" -> !lowOnly;
            default -> false;
        };
    }

    static String label(String type) {
        return switch (type) {
            case "MISSING_ACTION" -> "thiếu hành động";
            case "CHANGED_ACTION" -> "đổi hành động";
            case "MISSING_TEXT" -> "thiếu chữ trên màn hình";
            case "CHANGED_PERFORMANCE" -> "diễn trái chỉ dẫn";
            case "ADDED" -> "thêm sự việc";
            default -> type;
        };
    }

    private final ClaudeService claude;
    private final RulesStore rules;

    public FidelityCheck(ClaudeService claude, RulesStore rules) {
        this.claude = claude;
        this.rules = rules;
    }

    /** gom dữ liệu bằng resources/fidelity.mjs (không tốn token) */
    static JsonNode bundle(Path root, String film, Job job) throws Exception {
        return runBundle("/fidelity.mjs", List.of(root.toString(), film), root, job);
    }

    /** chạy một bộ gom (resources/*.mjs) với các tham số + file kết quả */
    static JsonNode runBundle(String resource, List<String> args, Path cwd, Job job) throws Exception {
        Path script = Files.createTempFile("fidelity-", ".mjs");
        Path out = Files.createTempFile("fidelity-", ".json");
        try (InputStream in = FidelityCheck.class.getResourceAsStream(resource)) {
            if (in == null) throw new IllegalStateException("thiếu resources" + resource + " trong app");
            Files.write(script, in.readAllBytes());
        }
        try {
            List<String> cmd = new ArrayList<>(List.of(PipelineService.findNode(), script.toString()));
            cmd.addAll(args);
            cmd.add(out.toString());
            AgentTools.ProcResult r = AgentTools.exec(cmd, cwd, job, 5);
            if (r.code() != 0 || Files.size(out) == 0)
                throw new IllegalStateException("bộ kiểm độ phủ không chạy được (exit " + r.code() + "): " + AgentTools.tail(r.out(), 1500));
            return JSON.readTree(out.toFile());
        } finally {
            Files.deleteIfExists(script);
            Files.deleteIfExists(out);
        }
    }

    /** quy chế làm video của dự án (R-DIR-1): người chấm biết chỗ nào kịch bản được phép thể hiện khác (vd. cảnh nhạy cảm theo luật nền tảng) */
    private String systemFor(List<String> ruleIds) {
        return SYSTEM + "\nCONTENT RULES of this project (the plan author had to follow them; an item the rules forbid showing literally is "
                + "at most severity low when the prompt shows it in an allowed way):\n" + rules.block(ruleIds);
    }

    /** Kiểm cả phim Omni. strict = kịch bản có sẵn. */
    public Result check(Job job, Path root, String film, boolean strict, List<String> ruleIds, Runnable budget) throws Exception {
        JsonNode b = bundle(root, film, job);
        return judge(job, b, root.resolve("production-" + film).resolve("planning").resolve("fidelity-cache.json"), strict, systemFor(ruleIds), budget);
    }

    /** Kiểm cả phim Seedance (films/<slug>): beat của từng segment + prompt của clip chứa segment đó. */
    public Result checkSeedance(Job job, Path filmDir, boolean strict, List<String> ruleIds, Runnable budget) throws Exception {
        JsonNode b = runBundle("/seedance-fidelity.mjs", List.of(filmDir.toString()), filmDir, job);
        return judge(job, b, filmDir.resolve("work").resolve("fidelity-cache.json"), strict, systemFor(ruleIds), budget);
    }

    private Result judge(Job job, JsonNode b, Path cacheFile, boolean strict, String system, Runnable budget) throws Exception {
        List<Problem> problems = new ArrayList<>();
        // 1. chữ trên màn hình — bằng máy
        for (JsonNode t : b.path("textMissing"))
            problems.add(new Problem(t.path("id").asText(), t.path("order").asInt(), t.path("scene").asText(), t.path("planFile").asText(),
                    "MISSING_TEXT", "high", t.path("text").asText(), "", "Show this exact text on the phone / screen / paper in the cut that claims beat "
                    + t.path("beat").asInt() + ", word for word inside quotes in the cut's action.", "máy"));
        // 2. hành động + diễn xuất — Claude chấm theo cảnh
        LinkedHashMap<String, List<JsonNode>> byScene = new LinkedHashMap<>();
        for (JsonNode s : b.path("segments")) byScene.computeIfAbsent(s.path("scene").asText(), k -> new ArrayList<>()).add(s);
        ObjectNode cache = Files.isRegularFile(cacheFile) ? (ObjectNode) JSON.readTree(cacheFile.toFile()) : JSON.createObjectNode();
        Map<String, String> sceneText = new LinkedHashMap<>();
        Map<String, String> sceneHash = new LinkedHashMap<>();
        Map<String, List<JsonNode>> sceneSegs = byScene;
        int cached = 0;
        List<String> todo = new ArrayList<>();
        for (var e : byScene.entrySet()) {
            String txt = sceneBlock(e.getKey(), e.getValue());
            // lời dặn người chấm đổi thì chấm lại (23/12/2026: thêm loại "câu trạng thái chống lại hành động")
            String h = sha(system + "\n" + txt);
            sceneText.put(e.getKey(), txt);
            sceneHash.put(e.getKey(), h);
            JsonNode c = cache.path(e.getKey());
            if (h.equals(c.path("hash").asText())) {
                cached++;
                for (JsonNode p : c.path("problems")) problems.add(fromJson(p, e.getValue()));
            } else todo.add(e.getKey());
        }
        // gom cảnh thành lượt chấm
        List<List<String>> batches = new ArrayList<>();
        List<String> cur = new ArrayList<>();
        int size = 0;
        for (String sc : todo) {
            int n = sceneText.get(sc).length();
            if (!cur.isEmpty() && size + n > BATCH_CHARS) { batches.add(cur); cur = new ArrayList<>(); size = 0; }
            cur.add(sc);
            size += n;
        }
        if (!cur.isEmpty()) batches.add(cur);
        int k = 0;
        for (List<String> batch : batches) {
            k++;
            if (job.cancelRequested) throw new ClaudeService.CancelledException();
            checkBudget(budget);
            job.stage = "Kiểm độ phủ kịch bản (" + k + "/" + batches.size() + ")";
            StringBuilder user = new StringBuilder();
            for (String sc : batch) user.append(sceneText.get(sc)).append("\n\n");
            JsonNode reply = ask(job, system, user.toString(), String.join("+", batch.size() > 3 ? List.of(batch.get(0), "…", batch.get(batch.size() - 1)) : batch));
            Map<String, List<JsonNode>> got = new LinkedHashMap<>();
            for (String sc : batch) got.put(sc, new ArrayList<>());
            for (JsonNode p : reply.path("problems")) {
                String sc = p.path("scene").asText();
                if (!got.containsKey(sc)) sc = sceneOfSegment(p.path("segment").asText(), batch, sceneSegs);
                if (sc != null) got.get(sc).add(p);
            }
            for (String sc : batch) {
                ObjectNode entry = JSON.createObjectNode();
                entry.put("hash", sceneHash.get(sc));
                entry.set("problems", JSON.valueToTree(got.get(sc)));
                cache.set(sc, entry);
                for (JsonNode p : got.get(sc)) problems.add(fromJson(p, sceneSegs.get(sc)));
            }
            Files.createDirectories(cacheFile.getParent());
            Files.writeString(cacheFile, JSON.writerWithDefaultPrettyPrinter().writeValueAsString(cache), StandardCharsets.UTF_8);
        }
        problems.sort(java.util.Comparator.comparingInt(Problem::order));
        return new Result(b.path("segments").size(), b.path("textTotal").asInt(), todo.size(), cached, problems, strict);
    }

    private static String sceneOfSegment(String seg, List<String> batch, Map<String, List<JsonNode>> segs) {
        for (String sc : batch) for (JsonNode s : segs.get(sc)) if (s.path("id").asText().equals(seg)) return sc;
        return null;
    }

    private static Problem fromJson(JsonNode p, List<JsonNode> segs) {
        String seg = p.path("segment").asText();
        JsonNode s = segs.stream().filter(x -> x.path("id").asText().equals(seg)).findFirst().orElse(segs.isEmpty() ? null : segs.get(0));
        return new Problem(s == null ? seg : s.path("id").asText(), s == null ? 0 : s.path("order").asInt(), s == null ? "" : s.path("scene").asText(),
                s == null ? "" : s.path("planFile").asText(), p.path("type").asText(), p.path("severity").asText("medium"),
                p.path("script").asText(), p.path("prompt").asText(), p.path("fix").asText(), "Claude");
    }

    /** một cảnh: kịch bản (nguồn sự thật) + prompt của từng segment */
    static String sceneBlock(String scene, List<JsonNode> segs) {
        StringBuilder sb = new StringBuilder("======== SCENE ").append(scene).append(" ========\n");
        if (!segs.isEmpty()) sb.append(segs.get(0).path("heading").asText()).append('\n');
        sb.append("--- SCRIPT (source of truth) ---\n");
        for (JsonNode s : segs) {
            sb.append("[beats of segment ").append(s.path("id").asText()).append("]\n");
            for (JsonNode bt : s.path("beats")) {
                String kind = bt.path("kind").asText();
                sb.append(bt.path("n").asInt()).append(". ");
                if ("action".equals(kind)) sb.append(bt.path("text").asText());
                else sb.append(bt.path("who").asText()).append(bt.path("direction").asText().isBlank() ? "" : " (" + bt.path("direction").asText() + ")")
                        .append(": \"").append(bt.path("text").asText()).append('"');
                sb.append('\n');
            }
        }
        sb.append("--- PROMPTS ---\n");
        for (JsonNode s : segs) sb.append("[SEGMENT ").append(s.path("id").asText()).append("] ").append(body(s.path("prompt").asText())).append("\n");
        return sb.toString();
    }

    /** bỏ phần khai báo ảnh tham chiếu / luật chung ở đầu prompt (giống nhau, không chứa nội dung cảnh) */
    static String body(String prompt) {
        int i = prompt.indexOf("Requested duration:");
        if (i < 0) return prompt;
        int dot = prompt.indexOf('.', i);
        return dot < 0 ? prompt.substring(i) : prompt.substring(dot + 1).strip();
    }

    static final String SYSTEM = """
            You audit whether AI video prompts faithfully show a screenplay. For each scene you get the SCRIPT (source of truth, its beats grouped by the \
            segment that must show them) and the PROMPTS of those segments. Spoken words are already verified by code: ignore wording of dialogue.
            Split the script's NON-dialogue content into atomic beats: every physical action / entrance / exit / hand-over / kiss / touch, every prop handled, \
            and the acting direction in parentheses before each line (emotion, gaze, voice). Check each against the prompts of its scene. Report only real \
            discrepancies, one per item:
            - MISSING_ACTION: an action the script shows happening is absent from every prompt of the scene (including events reduced to a start state, e.g. \
            script "Thomas kisses Sabrina" vs prompt "his hand at her waist").
            - CHANGED_ACTION: shown, but different (another object, another person, the result instead of the action, a wrong direction of movement). \
            Also CHANGED_ACTION (severity at least medium): the action is written, but another sentence of the same shot, its Opening state or its \
            "Throughout" line undoes or denies it, so the video model may not play it: "Claire snatches the bag back … The bag stays in Duke's hand"; \
            "Duke drops the shawl into the suitcase … The shawl still lies on the rug when the shot ends"; a line the script gives to several people \
            together ("CLAIRE & GRANT") while the prompt says "only Claire speaks" or keeps Grant's mouth closed.
            - MISSING_ACTION also: a person the script has in the scene who acts, reacts, or is spoken to ("To Grant", "All three fall silent", \
            "Claire, Grant and Madison watch") is absent from that segment's prompt (not in its Opening state and in no shot); and a person the \
            previous beat already brought somewhere who is put back at another place and made to do the move again.
            - MISSING_TEXT: words the script puts on paper / a sign / a card / a folder (lettering that physically exists) are absent (code also checks \
            this; report only what you are sure of). Words on a phone or screen are NEVER expected in a prompt (the screen is only light; the editor adds \
            them): never report them, and never report a prompt for leaving them out.
            - CHANGED_PERFORMANCE: the prompt's emotion / voice / gaze for a line contradicts the script's direction (script "voice shaking, eyes red" vs \
            prompt "low and level as a verdict"; the speaker turned away while the script wants the face). Mere paraphrase or a missing small nuance is NOT one.
            - ADDED: the prompt invents a visible event the script does not have (not mere staging detail such as camera or posture).
            A narrator's sentence in the script (what someone thinks, remembers or realises, or how they seem: "For the first time he looks old", \
            "She remembers her father's words") is covered by any visible sign that plays it (eyes drop, shoulders sag, a long look). Never ask for \
            its words in a prompt: the video model speaks such words aloud.
            severity: high = the viewer would miss a story event (a kiss, an object handed over, someone arriving / leaving, a message the plot depends on); \
            medium = clearly noticeable; low = small detail.
            For each item write "fix": one concrete English instruction for the plan author (which segment, what the cut's action / performance must show).
            Reply with JSON only, no prose: {"problems":[{"scene":"EP01-S1","segment":"E01-01","type":"MISSING_ACTION","severity":"high",\
            "script":"exact script words","prompt":"what the prompt shows instead, or empty","fix":"…"}]}. No problems: {"problems":[]}.
            """;

    /** phanh chi phí của lần chạy (PipelineService.checkBudget): chạm giới hạn thì dừng trước lượt chấm kế tiếp (R-BIZ-3) */
    private static void checkBudget(Runnable budget) {
        if (budget != null) budget.run();
    }

    private JsonNode ask(Job job, String system, String user, String unit) throws Exception {
        for (int attempt = 1; attempt <= 2; attempt++) {
            ClaudeService.Reply r = claude.text(system, List.of(MessageParam.ofUser(user)), 32000, job, null, Steps.FIDELITY, unit);
            String t = r.text() == null ? "" : r.text();
            int a = t.indexOf('{'), z = t.lastIndexOf('}');
            if (a >= 0 && z > a) {
                try {
                    return JSON.readTree(t.substring(a, z + 1));
                } catch (Exception ignored) {
                }
            }
            job.log("info", "Kiểm độ phủ: câu trả lời chấm không phải JSON (lần " + attempt + "/2), chấm lại.");
        }
        throw new IllegalStateException("Kiểm độ phủ: Claude không trả kết quả chấm đúng dạng JSON cho " + unit);
    }

    /** việc cho Claude: sửa plan cho đúng kịch bản, giữ khung cut đã khóa */
    public static String fixTask(String film, List<Problem> list) {
        StringBuilder sb = new StringBuilder("SCRIPT FIDELITY FIX. The finished prompts of film ").append(film)
                .append(" leave out or change things the user's script shows. Edit ONLY the plan files named below in production-").append(film)
                .append("/planning/full-plan/ so every listed item is shown exactly as the script says.\n")
                .append("Rules:\n")
                .append("- Put an event that HAPPENS in the script into the action of the cut that claims its beat, in script order (who does what, to whom, with what). ")
                .append("Never reduce it to startState / blocking / endState as if it had already happened.\n")
                .append("- Words on paper, a sign, a card or a folder cover go into that cut's action word for word inside double quotes, ")
                .append("e.g. the folder cover reads \"ESTATE OF M. WREN\". Words on a phone or screen are NOT written (the screen is only light, ")
                .append("gate screen-words): show the act instead (she reads, her thumb stops, the glow on her face); the editor adds the words.\n")
                .append("- Performance / dialogueDelivery follow the script's direction in parentheses: add detail, never contradict it; keep the speaker's face ")
                .append("readable when the direction describes the face or the eyes.\n")
                .append("- Remove events marked ADDED that the script does not have.\n")
                .append("- Keep the locked cut skeleton: do not change beats, seconds, continues, endHold, setup or the number of cuts. Keep every spoken line verbatim.\n")
                .append("- After editing a file run: node tools/build-full-video-prompts.mjs --check planning/full-plan/<file>.mjs (in production-").append(film)
                .append("/) and fix every failure it reports until it passes. Do not run run-pipeline.mjs.\n")
                .append("- If an item truly cannot be shown in its cut (e.g. not enough seconds), still write it as briefly as possible and end your reply with ")
                .append("a line FIDELITY_NOTE: <segment> <why>.\n\n");
        LinkedHashMap<String, List<Problem>> byFile = new LinkedHashMap<>();
        for (Problem p : list) byFile.computeIfAbsent(p.planFile().isBlank() ? "(file of segment " + p.segment() + ")" : p.planFile(), k -> new ArrayList<>()).add(p);
        for (var e : byFile.entrySet()) {
            sb.append("## ").append(e.getKey()).append('\n');
            for (Problem p : e.getValue()) {
                sb.append("- ").append(p.segment()).append(" [").append(p.type()).append(", ").append(p.severity()).append("] script: \"").append(p.script()).append('"');
                if (!p.prompt().isBlank()) sb.append(" · prompt now: \"").append(p.prompt()).append('"');
                if (!p.fix().isBlank()) sb.append(" · fix: ").append(p.fix());
                sb.append('\n');
            }
        }
        sb.append("\nEnd with a one-line Vietnamese summary.");
        return sb.toString();
    }

    /** việc cho Claude (nhánh Seedance): sửa shot plan / contract cho đúng kịch bản, giữ ranh giới segment */
    public static String seedanceFixTask(String slug, List<Problem> list) {
        StringBuilder sb = new StringBuilder("SCRIPT FIDELITY FIX. The exported prompts of film films/").append(slug)
                .append(" leave out or change things the user's script shows. Fix ONLY the files named below (segments/<SEG>/shots.json; the scene's ")
                .append("contracts/<scene>.json only when the event is missing from the contract itself) so every listed item is played exactly as the script says.\n")
                .append("Rules:\n")
                .append("- An event that HAPPENS in the script is played at its own beat in the shot that covers that beat (who does what, to whom, with what). ")
                .append("Never reduce it to an opening state or a later result.\n")
                .append("- On-screen words (message, email, post, title, sign, SUPER) appear word for word in quotes, through the contract's displays / the shot's display.\n")
                .append("- Acting follows the script's parenthetical: add detail, never contradict it.\n")
                .append("- Remove events marked ADDED that the script does not have.\n")
                .append("- Keep segment boundaries and durations; keep every spoken line verbatim. Read the file's brief in briefs/ before editing.\n")
                .append("- Then run: node src/cli.mjs run films/").append(slug).append(" and fix what PENDING.md reports for the files you touched (exit 10/11), ")
                .append("rewriting from the brief any file it marks STALE.\n")
                .append("- If an item truly cannot be shown (no time left in the clip), still play it as briefly as possible and end your reply with ")
                .append("a line FIDELITY_NOTE: <segment> <why>.\n\n");
        LinkedHashMap<String, List<Problem>> byFile = new LinkedHashMap<>();
        for (Problem p : list) byFile.computeIfAbsent(p.planFile().isBlank() ? "segments/" + p.segment() + "/shots.json" : p.planFile(), k -> new ArrayList<>()).add(p);
        for (var e : byFile.entrySet()) {
            sb.append("## ").append(e.getKey()).append('\n');
            for (Problem p : e.getValue()) {
                sb.append("- ").append(p.segment()).append(" [").append(p.type()).append(", ").append(p.severity()).append("] script: \"").append(p.script()).append('"');
                if (!p.prompt().isBlank()) sb.append(" · prompt now: \"").append(p.prompt()).append('"');
                if (!p.fix().isBlank()) sb.append(" · fix: ").append(p.fix());
                sb.append('\n');
            }
        }
        sb.append("\nEnd with a one-line Vietnamese summary.");
        return sb.toString();
    }

    /** chia việc sửa theo file plan, mỗi lượt Claude tối đa chừng này file */
    public static List<List<Problem>> fixBatches(List<Problem> list, int filesPerBatch) {
        LinkedHashMap<String, List<Problem>> byFile = new LinkedHashMap<>();
        for (Problem p : list) byFile.computeIfAbsent(p.planFile(), k -> new ArrayList<>()).add(p);
        List<List<Problem>> out = new ArrayList<>();
        List<Problem> cur = new ArrayList<>();
        int files = 0;
        for (List<Problem> f : byFile.values()) {
            if (files == filesPerBatch) { out.add(cur); cur = new ArrayList<>(); files = 0; }
            cur.addAll(f);
            files++;
        }
        if (!cur.isEmpty()) out.add(cur);
        return out;
    }

    public static Path write(Result r, Path dir) throws Exception {
        List<Problem> block = r.blocking();
        StringBuilder sb = new StringBuilder("# Độ phủ kịch bản — prompt so với kịch bản gốc\n\n")
                .append(block.isEmpty() ? "**ĐẠT:** mọi hành động, chữ trên màn hình và chỉ dẫn diễn xuất bắt buộc đều có trong prompt.\n\n"
                        : "**CHƯA ĐẠT:** còn " + block.size() + " chỗ prompt chưa khớp kịch bản (xem bên dưới) — nên sửa trước khi render.\n\n")
                .append(r.summary()).append(". Chữ trên màn hình kiểm bằng máy: ").append(r.textTotal()).append(" chỗ; hành động và diễn xuất do Claude chấm theo cảnh.\n\n")
                .append("Cột **Chặn** = phải sửa (kịch bản có sẵn kiểm nghiêm: mọi hành động / chữ bị thiếu hoặc đổi đều chặn).\n\n")
                .append("| STT | Segment | Cảnh | Loại | Mức | Chặn | Kịch bản | Prompt đang có |\n|---|---|---|---|---|---|---|---|\n");
        for (Problem p : r.problems())
            sb.append("| ").append(p.order()).append(" | ").append(p.segment()).append(" | ").append(p.scene()).append(" | ").append(label(p.type()))
                    .append(" | ").append(p.severity()).append(" | ").append(blocks(p, r.strict()) ? "✖" : "").append(" | ").append(cell(p.script()))
                    .append(" | ").append(cell(p.prompt())).append(" |\n");
        Files.createDirectories(dir);
        Path f = dir.resolve(MD);
        Files.writeString(f, sb.toString(), StandardCharsets.UTF_8);
        return f;
    }

    private static String cell(String s) {
        return s == null ? "" : s.replace("|", "/").replace("\n", " ").strip();
    }

    private static String sha(String s) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
    }
}
