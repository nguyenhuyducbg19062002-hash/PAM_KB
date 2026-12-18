package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Bảng giao cho khâu dựng (nâng cấp N1 + N2, 03/12/2026), vào thư mục con "Cho dựng" của thư mục giao:
 * <ul>
 *   <li>KHUNG-GIU-CUOI.csv — mỗi đoạn: tổng giây, giây nội dung, giây giữ cuối. Engine kéo khung giữ cuối cho đoạn dài đúng 4/6/8/10/15s như Vidora
 *       tạo (renderSeconds), để model không tự bịa cảnh ở phần thừa; phần đứng hình đó khâu dựng cắt được ("Gợi ý cắt").</li>
 *   <li>CHU-MAN-HINH.csv — tin nhắn, màn hình app, chữ thời gian của bộ biên kịch: model chỉ quay màn hình sáng, mờ; chữ ghép khi dựng (model không viết
 *       chữ đúng: "UMLAROE", "MOPEREDY"; số tiền $42,000 → $30,000 là cốt truyện của IDEA01). Đoạn nào chứa chữ: theo cảnh + beat của engine.</li>
 * </ul>
 * Không có dữ liệu thì không ghi file (dự án cũ giao như trước).
 */
public final class EditorSheets {
    private EditorSheets() {}

    public static final String DIR = "Cho dựng";
    private static final ObjectMapper M = new ObjectMapper();
    private static final double NATURAL_HOLD = 1.0; // khung giữ cuối tự nhiên của engine (OMNI_PARAMS.endHoldSeconds)

    record Seg(int index, String scene, double seconds, double content, int from, int to) {}

    static List<Seg> segments(Path ws) {
        List<Seg> out = new ArrayList<>();
        try {
            Path f = ws.resolve("planning").resolve("all-segments.json");
            if (!Files.exists(f)) return out;
            for (JsonNode s : M.readTree(f.toFile()).path("segments")) {
                JsonNode br = s.path("beatRange");
                out.add(new Seg(s.path("allIndex").asInt(), s.path("scene").asText(), s.path("seconds").asDouble(), s.path("contentSeconds").asDouble(),
                        br.path(0).asInt(0), br.path(1).asInt(0)));
            }
        } catch (Exception ignored) {
        }
        return out;
    }

    /** Ghi các bảng có dữ liệu; trả số file đã ghi. */
    public static int write(Job job, Path ws, Path inputDir, Path dest) {
        int n = 0;
        try {
            List<Seg> segs = segments(ws);
            Path dir = dest.resolve(DIR);
            // 1. khung giữ cuối: chỉ khi có đoạn giữ lâu hơn khung tự nhiên (phim ghim renderSeconds)
            if (segs.stream().anyMatch(s -> s.seconds() - s.content() > NATURAL_HOLD + 1e-6)) {
                StringBuilder b = new StringBuilder("﻿Đoạn,Cảnh,Tổng (giây),Nội dung (giây),Giữ cuối (giây),Gợi ý cắt bớt (giây)\n");
                double cut = 0;
                for (Seg s : segs) {
                    double hold = Math.round((s.seconds() - s.content()) * 10) / 10.0, trim = Math.max(0, Math.round((hold - NATURAL_HOLD) * 10) / 10.0);
                    cut += trim;
                    b.append(String.format(Locale.ROOT, "%03d,%s,%s,%s,%s,%s\n", s.index(), s.scene(), num(s.seconds()), num(s.content()), num(hold), trim > 0 ? num(trim) : ""));
                }
                Files.createDirectories(dir);
                Files.writeString(dir.resolve("KHUNG-GIU-CUOI.csv"), b.toString(), StandardCharsets.UTF_8);
                if (job != null) job.log("info", "Đã kèm " + DIR + "/KHUNG-GIU-CUOI.csv: đứng hình cuối có thể cắt bớt tổng " + num(Math.round(cut * 10) / 10.0) + " giây.");
                n++;
            }
            // 2. chữ trên màn hình: kb-codes.json "screenText" (bộ biên kịch) + planning/screen-text.json (kiểm độ phủ tách chữ điện thoại / màn
            //    hình ra khỏi prompt, 18/12/2026 — kịch bản không theo bộ biên kịch cũng có bảng chữ để ghép khi dựng)
            JsonNode codes = KbCodes.codes(inputDir);
            List<JsonNode> st = new ArrayList<>();
            java.util.Set<String> seen = new java.util.HashSet<>();
            java.util.function.Function<JsonNode, String> key = x -> x.path("scene").asText() + "|"
                    + x.path("text").asText().toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{N}]+", " ").trim();
            if (codes != null) for (JsonNode x : codes.path("screenText")) if (seen.add(key.apply(x))) st.add(x);
            Path fromCheck = ws.resolve("planning").resolve("screen-text.json");
            if (Files.isRegularFile(fromCheck)) for (JsonNode x : M.readTree(fromCheck.toFile()).path("screenText")) if (seen.add(key.apply(x))) st.add(x);
            if (!st.isEmpty()) {
                StringBuilder b = new StringBuilder("﻿Mã,Đoạn,Tập,Cảnh,Loại,Người gửi,Chữ ghép khi dựng\n");
                for (JsonNode x : st) {
                    String scene = x.path("scene").asText();
                    int beat = x.path("beat").asInt();
                    List<String> at = new ArrayList<>();
                    for (Seg s : segs) if (s.scene().equals(scene) && beat >= s.from() && beat <= s.to()) at.add(String.format("%03d", s.index()));
                    if (at.isEmpty()) for (Seg s : segs) if (s.scene().equals(scene)) at.add(String.format("%03d", s.index())); // không khớp beat: mọi đoạn của cảnh
                    b.append(KbCodes.csv(x.path("id").asText())).append(',').append(KbCodes.csv(String.join(" / ", at))).append(',')
                            .append(x.has("ep") ? String.valueOf(x.path("ep").asInt()) : "").append(',').append(KbCodes.csv(scene)).append(',').append(KbCodes.csv(x.path("kind").asText())).append(',')
                            .append(KbCodes.csv(x.path("from").asText())).append(',').append(KbCodes.csv(x.path("text").asText())).append('\n');
                }
                Files.createDirectories(dir);
                Files.writeString(dir.resolve("CHU-MAN-HINH.csv"), b.toString(), StandardCharsets.UTF_8);
                if (job != null) job.log("info", "Đã kèm " + DIR + "/CHU-MAN-HINH.csv: " + st.size() + " chữ màn hình ghép khi dựng (video chỉ có màn hình sáng, mờ).");
                n++;
            }
        } catch (Exception e) {
            if (job != null) job.log("error", "Không lập được bảng cho khâu dựng: " + e.getMessage());
        }
        return n;
    }

    private static String num(double d) {
        return d == Math.rint(d) ? String.valueOf((long) d) : String.valueOf(d);
    }
}
