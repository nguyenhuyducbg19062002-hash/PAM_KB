package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * KHÓA THOẠI (08/12/2026, chủ dự án): câu thoại trong bộ giao phải đúng NGUYÊN VĂN kịch bản đã duyệt, để bên kịch bản duyệt đúng chữ mình viết.
 * Kiểm bằng máy, không dựa vào lời dặn Claude: chạy resources/dialogue-lock.mjs (đọc kịch bản bằng chính bộ đọc của engine) và so
 *  - bản sao input-&lt;phim&gt;/ (Claude làm việc trên đó) với kịch bản gốc input-&lt;phim&gt;/original — mode "copy", sau mỗi lượt Claude;
 *  - thêm câu trong file giao (FINAL_VIDEO_PROMPTS.txt + voice-overlay) và độ phủ — mode "deliver", trước khi chép 6 file đi.
 * Khóa cứng: câu của nhân vật trong characters.md và giọng đọc. Câu có cue chưa gán vai (vai phụ / dòng hành động bộ đọc tưởng là thoại)
 * chỉ đưa ra để người duyệt xem.
 */
public final class DialogueLock {
    public static final String MD = "KIEM-TRA-KHOA-THOAI.md";
    private static final ObjectMapper JSON = new ObjectMapper();

    public record Change(String scene, String who, String original, String copy) {}
    public record Report(boolean ok, int lines, List<Change> changedInCopy, List<String> notInScript, List<Change> missing, List<Change> review) {
        public String summary() {
            return lines + " câu khóa · " + changedInCopy.size() + " câu bị đổi trong bản sao · " + notInScript.size()
                    + " câu giao không có trong kịch bản · " + missing.size() + " câu kịch bản không có trong bộ giao · " + review.size() + " câu cần xem";
        }
    }

    private DialogueLock() {}

    /** true khi phim có kịch bản gốc để so (phim tạo trước khi app chép original thì không khóa được) */
    public static boolean available(Path root, String film) {
        return film != null && !film.isBlank() && Files.isDirectory(root.resolve("input-" + film).resolve("original"));
    }

    public static Report scan(Path root, String film, boolean deliver, Job job) throws Exception {
        Path script = Files.createTempFile("dialogue-lock-", ".mjs");
        try (InputStream in = DialogueLock.class.getResourceAsStream("/dialogue-lock.mjs")) {
            if (in == null) throw new IllegalStateException("thiếu resources/dialogue-lock.mjs trong app");
            Files.write(script, in.readAllBytes());
        }
        try {
            AgentTools.ProcResult r = AgentTools.exec(List.of(PipelineService.findNode(), script.toString(), root.toString(), film,
                    deliver ? "deliver" : "copy"), root, job, 5);
            String line = null;
            for (String l : r.out().split("\\R")) if (l.startsWith("{\"ok\"")) line = l;
            if (r.code() != 0 || line == null)
                throw new IllegalStateException("bộ khóa thoại không chạy được (exit " + r.code() + "): " + AgentTools.tail(r.out(), 1500));
            return parse(JSON.readTree(line));
        } finally {
            Files.deleteIfExists(script);
        }
    }

    static Report parse(JsonNode j) {
        List<String> notIn = new ArrayList<>();
        for (JsonNode n : j.path("notInScript")) notIn.add(n.path("where").asText() + ": " + n.path("text").asText());
        return new Report(j.path("ok").asBoolean(false), j.path("lines").asInt(), changes(j.path("changedInCopy")), notIn,
                changes(j.path("missing")), changes(j.path("review")));
    }

    private static List<Change> changes(JsonNode arr) {
        List<Change> out = new ArrayList<>();
        for (JsonNode n : arr) out.add(new Change(n.path("scene").asText(""), n.path("who").asText(""),
                n.hasNonNull("original") ? n.path("original").asText() : n.hasNonNull("text") ? n.path("text").asText() : null,
                n.hasNonNull("copy") ? n.path("copy").asText() : null));
        return out;
    }

    /** việc cho Claude khi bản sao bị đổi thoại: trả từng câu về nguyên văn */
    public static String restoreTask(String film, Report r) {
        StringBuilder sb = new StringBuilder("DIALOGUE LOCK VIOLATION. The working copy input-" + film + "/ no longer has these spoken lines word for word "
                + "as in the user's script (input-" + film + "/original/, read-only). Put every line back EXACTLY as the original, character for character "
                + "(capitals, punctuation and words), in input-" + film + "/final script.md. Do not touch anything else. If the pipeline cannot pass "
                + "without changing a spoken line, do not change it: end with `ASK_USER: <câu hỏi tiếng Việt>` asking the user to change the line in their own script.\n\n");
        for (Change c : r.changedInCopy())
            sb.append("- ").append(c.scene()).append(" ").append(c.who()).append(": original \"").append(c.original() == null ? "(none — this line was added)" : c.original())
                    .append("\" · copy now \"").append(c.copy() == null ? "(missing)" : c.copy()).append("\"\n");
        return sb.toString();
    }

    public static Path write(Report r, Path dir) throws Exception {
        StringBuilder sb = new StringBuilder("# Khóa thoại — câu thoại giao đi so với kịch bản gốc\n\n")
                .append(r.ok() ? "**ĐẠT:** mọi câu thoại trong bộ giao đúng nguyên văn kịch bản.\n\n" : "**KHÔNG ĐẠT — bộ giao bị chặn.**\n\n")
                .append(r.summary()).append("\n\n");
        section(sb, "Câu bị đổi trong bản sao kịch bản (input-<phim>/)", r.changedInCopy(), true);
        if (!r.notInScript().isEmpty()) {
            sb.append("## Câu trong bộ giao không có trong kịch bản\n\n");
            for (String s : r.notInScript()) sb.append("- ").append(s).append('\n');
            sb.append('\n');
        }
        section(sb, "Câu của kịch bản không có trong bộ giao", r.missing(), false);
        section(sb, "Cần xem (cue chưa gán vai trong kịch bản: vai phụ hoặc dòng hành động bị đọc như thoại) — không chặn", r.review(), true);
        Files.createDirectories(dir);
        Path f = dir.resolve(MD);
        Files.writeString(f, sb.toString(), StandardCharsets.UTF_8);
        return f;
    }

    private static void section(StringBuilder sb, String title, List<Change> list, boolean withCopy) {
        if (list.isEmpty()) return;
        sb.append("## ").append(title).append("\n\n");
        for (Change c : list) {
            sb.append("- ").append(c.scene()).append(" · ").append(c.who()).append(": \"").append(c.original() == null ? "—" : c.original()).append('"');
            if (withCopy) sb.append(" → \"").append(c.copy() == null ? "—" : c.copy()).append('"');
            sb.append('\n');
        }
        sb.append('\n');
    }
}
