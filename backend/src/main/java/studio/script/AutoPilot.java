package studio.script;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/**
 * Tự động hoàn toàn (04/12/2026, "tối bấm, sáng có bộ giao"). Máy chỉ thay NGƯỜI BẤM, không bỏ bước kiểm tra nào:
 * Claude hỏi thì trả lời theo phương án an toàn cho hình ảnh; tác vụ tạm dừng / lỗi thì tự chạy tiếp có giới hạn; mọi quyết định ghi vào
 * data/projects/&lt;id&gt;/auto-log.md và gộp vào BAO-CAO-SANG.md (thư mục dự án + thư mục giao). Phần quyết định (nguyên nhân dừng → chờ bao lâu, mấy lần)
 * nằm ở đây để test; ApiController chỉ nối vào các bước.
 */
final class AutoPilot {
    private AutoPilot() {}

    static final String LOG = "auto-log.md";
    static final String REPORT = "BAO-CAO-SANG.md";

    /** câu trả lời khi Claude hỏi người trong chế độ Tự động hoàn toàn */
    static final String ANSWER = "Chế độ Tự động hoàn toàn: không có người trả lời lúc này. Tự quyết theo phương án AN TOÀN NHẤT CHO HÌNH ẢNH và đi tiếp: "
            + "giữ đúng kịch bản gốc (không bịa thêm người, cảnh, lời thoại), ít người trong khung, không nới gate, không đổi quy chuẩn. "
            + "Ghi quyết định đã chọn và lý do (một hai câu) vào câu trả lời cuối của bước này. Nếu thiếu dữ liệu bắt buộc mà không thể tự quyết "
            + "(kịch bản trống, thiếu tệp đầu vào), nói rõ thiếu gì rồi dừng bước này.";

    enum Why { RATE_LIMIT, BUDGET, LOOP, FAILED, OTHER, CANCELLED }

    /** chờ bao lâu (ms) rồi chạy tiếp, tối đa mấy lần cho một nguyên nhân; maxTries 0 = không tự chạy tiếp */
    record Plan(Why why, long delayMs, int maxTries) {}

    static Why why(Job.Status status, String message) {
        String m = message == null ? "" : message.toLowerCase(Locale.ROOT);
        if (status == Job.Status.CANCELLED) return Why.CANCELLED;
        if (m.contains("giới hạn chi phí")) return Why.BUDGET;
        if (m.contains("hạn mức") || m.contains("rate limit") || m.contains("usage limit") || m.contains("429") || m.contains("giới hạn tốc độ")
                || m.contains("hit your") || m.contains("resets")) return Why.RATE_LIMIT;
        if (m.contains("lặp lại") || m.contains("vòng mà chưa xong")) return Why.LOOP;
        if (status == Job.Status.FAILED) return Why.FAILED;
        return Why.OTHER;
    }

    /**
     * Hạn mức Claude: thử lại mỗi 30 phút, 16 lần (8 giờ — hết một đêm). Ngân sách: chạy tiếp ngay khi còn trong ngân sách một đêm (ApiController kiểm),
     * tối đa 50 lần. Bước lặp / hết vòng: chạy lại 2 lần (phiên Claude mới, tiến độ giữ nguyên). Lỗi: thử lại 2 lần sau 2 phút. Dừng tay: không bao giờ.
     */
    static Plan plan(Why why) {
        return switch (why) {
            case RATE_LIMIT -> new Plan(why, 30 * 60_000L, 16);
            case BUDGET -> new Plan(why, 5_000L, 50);
            case LOOP -> new Plan(why, 10_000L, 2);
            case FAILED -> new Plan(why, 2 * 60_000L, 2);
            case OTHER -> new Plan(why, 60_000L, 1);
            case CANCELLED -> new Plan(why, 0, 0);
        };
    }

    static String label(Why w) {
        return switch (w) {
            case RATE_LIMIT -> "hết hạn mức Claude";
            case BUDGET -> "chạm giới hạn chi phí một lần chạy";
            case LOOP -> "một bước lặp lại / hết số vòng";
            case FAILED -> "lỗi";
            case OTHER -> "tạm dừng";
            case CANCELLED -> "bấm Dừng";
        };
    }

    private static final DateTimeFormatter T = DateTimeFormatter.ofPattern("dd/MM HH:mm").withZone(ZoneId.systemDefault());

    /** một dòng vào auto-log.md của dự án */
    static void note(Path projectDir, String text) {
        try {
            Files.createDirectories(projectDir);
            Files.writeString(projectDir.resolve(LOG), "- " + T.format(Instant.now()) + " — " + text.replace('\n', ' ') + "\n", StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (Exception ignored) {
        }
    }

    static String readLog(Path projectDir) {
        try {
            Path f = projectDir.resolve(LOG);
            return Files.isRegularFile(f) ? Files.readString(f, StandardCharsets.UTF_8) : "";
        } catch (Exception e) {
            return "";
        }
    }

    /** chỉ các dòng từ lúc bật chế độ (since, ms) */
    static String logSince(String log, long since, long now) {
        if (since <= 0) return log;
        // dòng bắt đầu bằng "- dd/MM HH:mm"; so theo năm hiện tại, đủ cho một đêm
        StringBuilder out = new StringBuilder();
        int year = java.time.LocalDate.now().getYear();
        for (String l : log.split("\n")) {
            var m = java.util.regex.Pattern.compile("^- (\\d{2})/(\\d{2}) (\\d{2}):(\\d{2}) ").matcher(l);
            if (!m.find()) continue;
            long t = java.time.LocalDateTime.of(year, Integer.parseInt(m.group(2)), Integer.parseInt(m.group(1)), Integer.parseInt(m.group(3)), Integer.parseInt(m.group(4)))
                    .atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
            if (t >= since - 60_000 && t <= now + 60_000) out.append(l).append('\n');
        }
        return out.toString();
    }

    /**
     * Chỗ bộ giao chưa qua gate (23/12/2026, IDEA_21_12_01: báo cáo ghi "mọi prompt đã qua toàn bộ gate" trong khi Seedance có 5 clip HELD
     * và kiểm độ phủ CHƯA ĐẠT): clip Seedance có gate HELD (Tài liệu phụ/Seedance/clips.json) và báo cáo độ phủ CHƯA ĐẠT.
     */
    static List<String> openGates(Path delivered) {
        List<String> out = new java.util.ArrayList<>();
        try {
            Path extra = delivered.resolve(PipelineService.EXTRA_DIR);
            Path clips = extra.resolve("Seedance").resolve("clips.json");
            if (Files.isRegularFile(clips)) {
                List<String> held = new java.util.ArrayList<>();
                for (var c : new com.fasterxml.jackson.databind.ObjectMapper().readTree(clips.toFile()).path("clips"))
                    if ("HELD".equals(c.path("gate").asText())) held.add(c.path("clip").asText());
                if (!held.isEmpty()) out.add(held.size() + " clip Seedance bị giữ lại (HELD, chưa render được): " + String.join(", ", held)
                        + " — lý do ở `" + PipelineService.EXTRA_DIR + "/Seedance/DECISIONS.md`.");
            }
            Path fid = extra.resolve(PipelineService.CHECKS_DIR).resolve(FidelityCheck.MD);
            if (Files.isRegularFile(fid) && Files.readString(fid, StandardCharsets.UTF_8).contains("**CHƯA ĐẠT"))
                out.add("Kiểm độ phủ kịch bản CHƯA ĐẠT — `" + PipelineService.EXTRA_DIR + "/" + PipelineService.CHECKS_DIR + "/" + FidelityCheck.MD + "`.");
        } catch (Exception ignored) {
        }
        return out;
    }

    /** Nội dung BAO-CAO-SANG.md */
    static String report(Project p, String state, String log, double spentUsd, double nightBudget, String lengthWarning, boolean qcFlag, Path delivered,
                         List<String> checkFiles) {
        StringBuilder b = new StringBuilder();
        b.append("# Báo cáo sáng — ").append(p.name).append("\n\n");
        b.append("Chế độ 🤖 Tự động hoàn toàn").append(p.fullAutoSince > 0 ? " bật từ " + T.format(Instant.ofEpochMilli(p.fullAutoSince)) : "")
                .append(" · lập lúc ").append(T.format(Instant.now())).append("\n\n");
        b.append("## Kết quả\n\n").append(state).append("\n\n");
        List<String> open = delivered == null ? List.of() : openGates(delivered);
        if (delivered != null) b.append("Bộ giao: `").append(delivered).append(open.isEmpty()
                ? "` — mọi prompt trong FINAL_VIDEO_PROMPTS.txt đã qua toàn bộ gate (engine không xuất khi còn segment trượt).\n\n"
                : "` — ⚠ bộ giao còn chỗ chưa qua gate (xem mục dưới), đừng render các clip đó trước khi sửa.\n\n");
        b.append("## Cần xem trước khi render\n\n");
        boolean any = false;
        for (String o : open) { b.append("- 🔴 ").append(o).append("\n"); any = true; }
        if (qcFlag) { b.append("- 🔴 **KỊCH BẢN CHƯA ĐẠT QC** — máy đã chạy vòng sửa (RUN_PROMPT cho đúng một vòng) rồi đi tiếp bằng bản sau sửa. Đọc QC-REPORT trước khi render.\n"); any = true; }
        if (lengthWarning != null && !lengthWarning.isBlank()) { b.append("- 🟠 ").append(lengthWarning).append("\n"); any = true; }
        for (String f : checkFiles) { b.append("- Báo cáo kiểm tra: `").append(f).append("`\n"); any = true; }
        if (!any) b.append("- Không có cảnh báo.\n");
        b.append("\n## Máy đã tự quyết\n\n").append(log.isBlank() ? "- (không có)\n" : log);
        b.append("\n## Chi phí\n\n").append(String.format(Locale.ROOT, "$%.2f từ lúc bật chế độ", spentUsd))
                .append(nightBudget > 0 ? String.format(Locale.ROOT, " (ngân sách một đêm $%.0f)", nightBudget) : "").append(".\n");
        return b.toString();
    }
}
