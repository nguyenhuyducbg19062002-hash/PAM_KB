package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Bộ viết MICRO_DRAMA v2.0-dev (DNA thể loại) của sếp — engines/micro-drama, gói 27/12/2026 (commit cdedcea).
 * App không tự làm từng bước: nó chạy đúng runner của sếp, `python -B -I tools/run.py <slug> --idea <file> [--minutes …] --until design|all`,
 * mỗi bước là một phiên Claude Code mới do runner gọi (cùng tài khoản Claude đã đăng nhập). Runner tự nạp DNA, niêm phong báo cáo
 * người kiểm, đo thời lượng, đóng băng draft-1, tự chờ khi hết hạn mức 5 giờ, và chạy tiếp từ dấu bước khi chạy lại.
 * Lớp này chỉ: dựng lệnh + môi trường (log vào data/micro-drama-logs, claude trong PATH), in log từng dòng, đọc status.json.
 * Chép kết quả vào thư mục writer/ của dự án là việc của WriterPipelineService (luật R-DIR-4: chỉ nó đụng draft-1).
 */
final class MicroDramaWriter {
    // từ 31/12/2026 là bộ viết duy nhất của app (Writer Pipeline v0.1 đã gỡ; bản cũ: tag truoc-bo-writer-v01)
    private MicroDramaWriter() {}

    private static final ObjectMapper JSON = new ObjectMapper();

    static final String ENGINE_DIR = "micro-drama";
    static final String LABEL = "MICRO_DRAMA v2.0-dev (DNA thể loại)";

    static Path root() {
        Path p = Paths2.engine(ENGINE_DIR).toAbsolutePath().normalize();
        try { return p.toRealPath(); } catch (Exception e) { return p; }
    }

    static boolean ok(Path root) {
        return root != null && Files.isRegularFile(root.resolve("tools").resolve("run.py"))
                && Files.isRegularFile(root.resolve("workflow").resolve("WORKFLOW.md"))
                && Files.isRegularFile(root.resolve("genres").resolve("DNA INDEX.md"));
    }

    /** log của runner: ngoài thư mục engine (runner cố ý để người kiểm không đọc được bản ghi của người viết) */
    static Path logRoot() { return Paths2.data().resolve("micro-drama-logs"); }

    static Path runDir(String slug) { return root().resolve("runs").resolve(slug); }

    /** tên lượt chạy: chữ thường, gạch nối, kèm mã dự án; không trùng thư mục runs/ đã có */
    static String slug(Project p) {
        String base = KbSource.norm(p.name == null ? "phim" : p.name).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        if (base.isEmpty()) base = "phim";
        if (base.length() > 40) base = base.substring(0, 40).replaceAll("-+$", "");
        String id = p.id == null ? "" : p.id.replaceAll("[^A-Za-z0-9]", "").toLowerCase(Locale.ROOT);
        String s = "pam-" + base + (id.isEmpty() ? "" : "-" + id.substring(0, Math.min(6, id.length())));
        String out = s;
        for (int i = 2; Files.exists(runDir(out)); i++) out = s + "-" + i;
        return out;
    }

    /** "khoảng 35 phút (≈ …)" / "30-40 phút" / "30–40" → "35" / "30-40"; không đọc ra → "" (runner lấy theo IDEA, không có thì 30–40) */
    static String minutes(String target) {
        if (target == null) return "";
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("(\\d{1,3})\\s*(?:[-–—]|đến|to)\\s*(\\d{1,3})").matcher(target);
        if (m.find()) return m.group(1) + "-" + m.group(2);
        m = java.util.regex.Pattern.compile("(\\d{1,3})\\s*(?:phút|min)").matcher(target.toLowerCase(Locale.ROOT));
        if (m.find()) return m.group(1);
        m = java.util.regex.Pattern.compile("^\\s*(\\d{1,3})\\s*$").matcher(target);
        return m.find() ? m.group(1) : "";
    }

    /** lệnh runner (đúng cú pháp README của gói) */
    static List<String> command(String python, String slug, Path idea, String minutes, boolean untilDesign, String model, String effort) {
        List<String> cmd = new ArrayList<>(List.of(python, "-B", "-I", "tools/run.py", slug, "--idea", idea.toAbsolutePath().toString()));
        if (minutes != null && !minutes.isBlank()) cmd.addAll(List.of("--minutes", minutes));
        cmd.addAll(List.of("--until", untilDesign ? "design" : "all"));
        if (model != null && !model.isBlank()) cmd.addAll(List.of("--model", model));
        if (effort != null && !effort.isBlank()) cmd.addAll(List.of("--effort", effort));
        return cmd;
    }

    record Outcome(int code, String state, String message, double costUsd, String tail) {
        boolean complete() { return code == 0 && "complete".equals(state); }
    }

    /** Chạy runner tới khi nó dừng (xong / dừng / lỗi). Dừng job → diệt cả cây tiến trình; chạy lại thì runner làm tiếp từ dấu bước. */
    static Outcome run(Job job, String slug, Path idea, String minutes, boolean untilDesign, String model, String effort, Path claudeExe) throws Exception {
        Path root = root();
        String python = Env.python();
        if (python.isBlank()) throw new IllegalStateException("Không tìm thấy Python (cần Python 3.10 trở lên) để chạy bộ viết MICRO_DRAMA.");
        Files.createDirectories(logRoot());
        List<String> cmd = command(python, slug, idea, minutes, untilDesign, model, effort);
        job.log("stage", "▶ python -B -I tools/run.py " + slug + (minutes.isBlank() ? "" : " --minutes " + minutes) + " --until " + (untilDesign ? "design" : "all")
                + " (thư mục engine: " + root + ")");
        // runner có thể chờ hạn mức 5 giờ nhiều lần: cho chạy tối đa 3 ngày một lần bấm
        AgentTools.ProcResult r = AgentTools.execLines(cmd, root, job,
                Map.of("MICRO_DRAMA_LOG_ROOT", logRoot().toString(), "CLAUDE_CODE_DISABLE_AUTO_MEMORY", "1"),
                claudeExe == null ? null : claudeExe.getParent(), 3 * 24 * 60, line -> {
                    String t = line.strip();
                    job.log(t.contains("STOP:") ? "error" : t.contains("QUOTA WAIT") ? "info" : "pipeline", t);
                    java.util.regex.Matcher m = CALL.matcher(t);
                    if (m.find()) job.stage = "MICRO_DRAMA: " + stageName(m.group(1)) + " (" + m.group(1) + ")";
                });
        JsonNode st = status(slug);
        String state = st == null ? "" : st.path("state").asText("");
        String msg = st == null ? "" : st.path("message").asText("");
        double cost = st == null ? 0 : st.path("cost_usd").asDouble(0);
        return new Outcome(r.code(), state, msg, cost, r.out());
    }

    /** dòng "[12:00:00] call s1-design (designer)" của runner.log */
    static final java.util.regex.Pattern CALL = java.util.regex.Pattern.compile("^\\[[\\d:]+\\]\\s*call\\s+(\\S+)");

    /** tên bước dễ đọc theo tên lượt gọi của runner (thẻ bước 00–09 của workflow) */
    static String stageName(String call) {
        String c = call == null ? "" : call.toLowerCase(Locale.ROOT);
        if (c.startsWith("s0")) return "bước 0 nạp IDEA + DNA";
        if (c.startsWith("s1")) return "bước 1 thiết kế truyện";
        if (c.startsWith("s2")) return "bước 2 chia tập";
        if (c.startsWith("s3")) return "bước 3 kiểm thiết kế độc lập";
        if (c.startsWith("s4")) return "bước 4 sửa thiết kế + kiểm lại";
        if (c.startsWith("s5") || c.startsWith("write")) return "bước 5 viết tập";
        if (c.startsWith("s7-reader")) return "bước 7a người đọc mới";
        if (c.startsWith("s7")) return "bước 7 QC kịch bản độc lập";
        if (c.startsWith("s8")) return "bước 8 sửa kịch bản + kiểm lại";
        if (c.startsWith("s9")) return "bước 9 xuất + báo cáo";
        return "đang chạy";
    }

    /** data/micro-drama-logs/<slug>/status.json của runner (null nếu chưa có) */
    static JsonNode status(String slug) {
        try {
            Path f = logRoot().resolve(slug).resolve("status.json");
            return Files.isRegularFile(f) ? JSON.readTree(f.toFile()) : null;
        } catch (Exception e) {
            return null;
        }
    }

    static String read(Path f) {
        try { return Files.isRegularFile(f) ? Files.readString(f, StandardCharsets.UTF_8) : ""; } catch (Exception e) { return ""; }
    }

    /** Bản thiết kế để chủ dự án đọc ở cổng thiết kế: 01-story-design + 02-episode-plan + báo cáo kiểm thiết kế mới nhất. */
    static String designDigest(Path run) {
        StringBuilder sb = new StringBuilder();
        for (String f : List.of("00-intake.md", "01-story-design.md", "02-episode-plan.md", "mechanics.md")) {
            String t = read(run.resolve(f));
            if (!t.isBlank()) sb.append("<!-- ").append(f).append(" -->\n").append(t.strip()).append("\n\n---\n\n");
        }
        return sb.toString().strip();
    }

    /** báo cáo kiểm thiết kế / kiểm kịch bản mới nhất trong qc/ (design-*.md / script-*.md) */
    static String latestQc(Path run, String prefix) {
        Path qc = run.resolve("qc");
        if (!Files.isDirectory(qc)) return "";
        try (var ls = Files.list(qc)) {
            return ls.filter(f -> f.getFileName().toString().startsWith(prefix) && f.getFileName().toString().endsWith(".md"))
                    .max(java.util.Comparator.comparing(f -> f.toFile().lastModified())).map(MicroDramaWriter::read).orElse("");
        } catch (Exception e) {
            return "";
        }
    }

    /**
     * Nhánh Seedance: kịch bản đã duyệt viết bằng MICRO_DRAMA → đưa thẳng bản gốc runs/<slug>/final script.md + characters.md cho
     * `cli.mjs init` (đúng hai file "giao cho khâu video" của gói, có Scene Intent và handover.json niêm phong cạnh chúng),
     * thay vì bản đã qua cầu nối Omni rồi đổi ngược sang Seedance. null = không phải trường hợp này.
     */
    static Path[] approvedForSeedance(Path projectDir) {
        try {
            Path f = projectDir.resolve("writer").resolve("state.json");
            if (!Files.isRegularFile(f)) return null;
            JsonNode st = JSON.readTree(f.toFile());
            String slug = st.path("dnaSlug").asText(""), approved = st.path("approvedAt").asText("");
            if (slug.isBlank() || approved.isBlank()) return null;
            Path run = runDir(slug);
            Path s = run.resolve("final script.md"), c = run.resolve("characters.md");
            return Files.isRegularFile(s) && Files.isRegularFile(c) ? new Path[]{s, c} : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** dòng "# Tên", "Genre: …", "Logline: …" ở đầu final script.md */
    static String[] header(String script) {
        String title = "", genre = "", logline = "";
        for (String l : script.split("\\R")) {
            String t = l.strip();
            if (t.equals("---")) break;
            if (title.isEmpty() && t.startsWith("# ")) title = t.substring(2).strip();
            else if (t.regionMatches(true, 0, "Genre:", 0, 6)) genre = t.substring(6).strip();
            else if (t.regionMatches(true, 0, "Logline:", 0, 8)) logline = t.substring(8).strip();
        }
        return new String[]{title, genre, logline};
    }

    /**
     * Ghi chú diễn xuất trong cảnh (`> SCENE INTENT:`, `> HIDDEN FROM VIEWER:`) dành cho Seedance; engine Omni không có chỗ cho chúng,
     * đưa nguyên sang thì điều "giấu khỏi người xem" có thể lọt vào prompt — cầu nối sang Omni bỏ hai loại dòng này.
     */
    static String withoutSceneNotes(String script) {
        return script.replaceAll("(?m)^\\s*>\\s*(SCENE INTENT|HIDDEN FROM VIEWER)\\s*:.*(\\R|$)", "");
    }
}
