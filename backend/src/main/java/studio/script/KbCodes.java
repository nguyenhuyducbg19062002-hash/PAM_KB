package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Giữ mã ảnh tham chiếu của biên kịch tới 6 file giao (dự án nhập bằng {@link KbImportService}, có input/kb-codes.json). Không sửa engine:
 * - Nhân vật: engine giao `CHAR-<TÊN>-<số>` và giữ số trong `source/reference-id-aliases.json` ("số đã cấp không bao giờ đổi").
 *   Sau khi bước SPECS viết outfit, app ghép mỗi mã biên kịch với outfit có cùng các cảnh, rồi ghim trước số đó
 *   (vd. outfit nội bộ CHAR-MARCUS-<code> → CHAR-MARCUS-3, CHAR-MAYA-<code> → CHAR-MAYA-HOSPITAL-1). Phải làm trước khi có bản giao.
 * - Địa điểm: phim ghim khai báo reference giao `LOC-1, LOC-2…` (lệnh chủ dự án 29/10) → app không đổi, chỉ lập bảng đổi mã.
 */
public final class KbCodes {
    private KbCodes() {}

    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);
    private static final String ALIASES = "source/reference-id-aliases.json";

    static JsonNode codes(Path inputDir) {
        try {
            Path f = inputDir.resolve(KbImportService.CODES);
            return Files.exists(f) ? M.readTree(f.toFile()) : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** Ghim số ảnh outfit theo mã biên kịch. Trả số mục đã ghim mới; 0 nếu không phải dự án nhập bộ biên kịch hoặc chưa có spec. */
    public static int pin(Job job, Path ws, Path inputDir, boolean delivered) {
        JsonNode codes = codes(inputDir);
        if (delivered || codes == null || ws == null || !Files.isRegularFile(ws.resolve("tools").resolve("spec-characters.mjs"))) return 0; // đã giao: số đã khóa
        try {
            Map<String, List<Outfit>> spec = outfits(job, ws);
            if (spec == null) return 0;
            List<String> order = new ArrayList<>();
            codes.path("sceneOrder").forEach(x -> order.add(x.asText()));
            Map<String, String> want = new LinkedHashMap<>();
            List<String> unmatched = new ArrayList<>();
            var it = codes.path("chars").fields();
            while (it.hasNext()) {
                var e = it.next();
                String code = e.getKey(), person = e.getValue().path("person").asText();
                if (!spec.containsKey(person)) continue;
                if (e.getValue().path("base").asBoolean()) { want.put(person, code); continue; }
                Set<String> sc = new LinkedHashSet<>();
                e.getValue().path("scenes").forEach(x -> sc.add(x.asText()));
                if (sc.isEmpty()) continue;
                Outfit best = null;
                double bestScore = 0;
                for (Outfit o : spec.get(person)) {
                    Set<String> os = o.scenes(order);
                    long both = sc.stream().filter(os::contains).count();
                    double score = (double) both / sc.size();
                    if (score > bestScore) { bestScore = score; best = o; }
                }
                if (best != null && bestScore >= 0.5) want.put(person + "-" + best.code(), code);
                else unmatched.add(code);
            }
            Path f = ws.resolve(ALIASES);
            ObjectNode doc = Files.exists(f) ? (ObjectNode) M.readTree(f.toFile()) : M.createObjectNode().put("schema", "reference-id-aliases/1")
                    .put("note", "internal reference id -> delivered id (CHAR-<NAME>-<n>); a number once given is never reused");
            ObjectNode al = doc.has("aliases") ? (ObjectNode) doc.get("aliases") : doc.putObject("aliases");
            int n = 0;
            for (var w : want.entrySet()) {
                if (w.getValue().equals(al.path(w.getKey()).asText())) continue;
                // số đích đang thuộc id khác (engine tự cấp trước): trả lại để engine cấp số trống kế tiếp
                List<String> drop = new ArrayList<>();
                al.fields().forEachRemaining(x -> { if (x.getValue().asText().equals(w.getValue()) && !x.getKey().equals(w.getKey())) drop.add(x.getKey()); });
                drop.forEach(al::remove);
                al.put(w.getKey(), w.getValue());
                n++;
            }
            if (n > 0) {
                Files.writeString(f, M.writeValueAsString(doc) + "\n", StandardCharsets.UTF_8);
                if (job != null) job.log("info", "Giữ mã của biên kịch: ghim " + n + " số ảnh nhân vật vào " + ALIASES + " (" + String.join(", ", want.values()) + ").");
            }
            if (job != null && !unmatched.isEmpty() && n > 0)
                job.log("info", "Mã chưa có ảnh outfit riêng trong spec (engine dùng ảnh gốc hoặc trạng thái tạm thời): " + String.join(", ", unmatched));
            return n;
        } catch (Exception e) {
            if (job != null) job.log("error", "Không ghim được mã ảnh của biên kịch: " + e.getMessage());
            return 0;
        }
    }

    record Outfit(String code, List<String> scenes, String from, String to) {
        Set<String> scenes(List<String> order) {
            Set<String> s = new LinkedHashSet<>(scenes);
            int a = order.indexOf(from), z = order.indexOf(to);
            if (a >= 0 && z >= a) s.addAll(order.subList(a, z + 1));
            return s;
        }
    }

    /** Đọc outfits của tools/spec-characters.mjs bằng node (file là module JS). */
    static Map<String, List<Outfit>> outfits(Job job, Path ws) throws Exception {
        String js = "import(require('url').pathToFileURL(process.argv[1]).href).then(m=>{const S=m.CHARACTER_SPEC||{};"
                + "console.log('KBJSON'+JSON.stringify(Object.fromEntries(Object.entries(S).map(([k,v])=>[k,(v.outfits||[]).map(o=>({code:o.code,scenes:o.scenes||[],from:o.from||'',to:o.to||''}))]))))})"
                + ".catch(e=>{console.log('KBERR '+e.message);process.exit(1)})";
        AgentTools.ProcResult r = AgentTools.exec(List.of(PipelineService.findNode(), "-e", js, ws.resolve("tools").resolve("spec-characters.mjs").toString()), ws, null, 2);
        int i = r.out().indexOf("KBJSON");
        if (r.code() != 0 || i < 0) return null;
        JsonNode j = M.readTree(r.out().substring(i + 6).strip().split("\n")[0]);
        Map<String, List<Outfit>> out = new LinkedHashMap<>();
        j.fields().forEachRemaining(e -> {
            List<Outfit> l = new ArrayList<>();
            for (JsonNode o : e.getValue()) {
                List<String> sc = new ArrayList<>();
                o.path("scenes").forEach(x -> sc.add(x.asText()));
                l.add(new Outfit(o.path("code").asText(), sc, o.path("from").asText(), o.path("to").asText()));
            }
            out.put(e.getKey(), l);
        });
        return out;
    }

    /** Bảng đổi mã (CSV, Excel mở được) vào thư mục giao: mã biên kịch → mã trong 6 file. Trả đường dẫn, null nếu không phải dự án bộ biên kịch. */
    public static Path table(Job job, Path ws, Path inputDir, Path dest) {
        JsonNode codes = codes(inputDir);
        if (codes == null) return null;
        try {
            JsonNode al = Files.exists(ws.resolve(ALIASES)) ? M.readTree(ws.resolve(ALIASES).toFile()).path("aliases") : M.createObjectNode();
            Map<String, String> back = new LinkedHashMap<>();
            al.fields().forEachRemaining(x -> back.put(x.getValue().asText(), x.getKey()));
            StringBuilder b = new StringBuilder("﻿Loại,Mã của biên kịch,Tên / địa điểm,Mã trong 6 file giao,Ghi chú\n");
            var it = codes.path("chars").fields();
            while (it.hasNext()) {
                var e = it.next();
                String code = e.getKey();
                boolean same = back.containsKey(code);
                b.append("Nhân vật,").append(code).append(',').append(csv(e.getValue().path("person").asText())).append(',')
                        .append(same ? code : "").append(',')
                        .append(same ? "khớp — đặt tên ảnh theo mã này" : "engine không làm ảnh riêng cho mã này (dùng ảnh gốc của người đó, trang phục ghi trong prompt)").append('\n');
            }
            var lt = codes.path("locs").fields();
            while (lt.hasNext()) {
                var e = lt.next();
                String internal = e.getValue().path("internal").asText();
                String to = al.path(internal).asText(internal);
                boolean used = e.getValue().path("scenes").size() > 0;
                b.append("Địa điểm,").append(e.getKey()).append(',').append(csv(e.getValue().path("name").asText() + " — " + e.getValue().path("place").asText())).append(',')
                        .append(used ? to : "").append(',').append(used ? "ảnh địa điểm đặt tên theo mã giao (vd. " + to + ".jpg)" : "không cảnh nào dùng").append('\n');
            }
            // đạo cụ của biên kịch (WriterProps, 03/12/2026): mã biên kịch → đạo cụ engine đã làm (writerCodes trong props.curated.json) → mã giao
            Map<String, String> made = WriterProps.mapped(ws);
            for (WriterProps.Prop pr : WriterProps.read(inputDir)) {
                String id = made.get(pr.code());
                String to = id == null ? "" : al.path(id).asText(id);
                b.append("Đạo cụ,").append(pr.code()).append(',').append(csv(pr.desc())).append(',').append(to).append(',')
                        .append(id != null ? "ảnh đạo cụ đặt tên theo mã giao (vd. " + to + ".jpg)"
                                // quy tắc ảnh v5 (14/12/2026): món 1 cảnh / chỉ cần đúng loại không có ảnh, prompt video tả bằng chữ
                                : WriterProps.group(pr) == WriterProps.Group.ONE ? "không làm ảnh: chỉ xuất hiện 1 cảnh — prompt video tả bằng chữ (quy tắc ảnh v5)"
                                : "không làm ảnh: chỉ cần đúng loại đồ vật — prompt video tả bằng chữ (quy tắc ảnh v5; lý do ở log bước SPECS)").append('\n');
            }
            Path f = dest.resolve("BANG-DOI-MA.csv");
            Files.writeString(f, b.toString(), StandardCharsets.UTF_8);
            if (job != null) job.log("info", "Đã kèm bảng đổi mã biên kịch → mã giao: " + f.getFileName());
            return f;
        } catch (Exception e) {
            if (job != null) job.log("error", "Không lập được bảng đổi mã: " + e.getMessage());
            return null;
        }
    }

    /** Mã biên kịch → mã giao (để tab ④ nhận ảnh đặt tên theo mã biên kịch). Rỗng nếu không phải dự án bộ biên kịch. */
    public static Map<String, String> writerToDelivered(Path ws, Path inputDir) {
        Map<String, String> m = new LinkedHashMap<>();
        JsonNode codes = codes(inputDir);
        if (codes == null || ws == null) return m;
        try {
            JsonNode al = Files.exists(ws.resolve(ALIASES)) ? M.readTree(ws.resolve(ALIASES).toFile()).path("aliases") : M.createObjectNode();
            var lt = codes.path("locs").fields();
            while (lt.hasNext()) {
                var e = lt.next();
                String internal = e.getValue().path("internal").asText();
                m.put(e.getKey(), al.path(internal).asText(internal));
            }
        } catch (Exception ignored) {
        }
        return m;
    }

    static String csv(String s) {
        return s.contains(",") || s.contains("\"") ? "\"" + s.replace("\"", "\"\"") + "\"" : s;
    }
}
