package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.xwpf.usermodel.IBodyElement;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableRow;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Danh mục đạo cụ của biên kịch (03/12/2026, IDEA01: kịch bản nêu 27 mã PROP, engine chỉ tự chọn 6 — điện thoại, lọ thuốc, tách cà phê, đôi giày mới
 * của tập 15 không có ảnh tham chiếu, mỗi cảnh model vẽ một kiểu). Đọc mã PROP từ Word (đoạn văn VÀ bảng) và Excel, ghi input/kb-props.json; ở bước SPECS
 * app đưa danh mục này cho Claude như một danh sách phải có (mỗi đạo cụ ghi "writerCodes"), và bảng đổi mã khi giao có thêm dòng đạo cụ.
 * Kịch bản Writer: bước cầu nối lập danh mục cùng định dạng ({@link #write}), nên hai đường đi chung một lối.
 */
public final class WriterProps {
    private WriterProps() {}

    public static final String FILE = "kb-props.json";
    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);
    // mẫu 7 (IDEA_01_10_12, 14/12/2026): mã có "@" phía trước ("@PROP-01" trong bảng Word và cột ID của Excel) — trước đây mất mô tả
    private static final Pattern DEF = Pattern.compile("^@?(PROP-(?:\\d+|NEW(?:-\\d+)?))\\s*(?:[:–—-]\\s*(.+))?$"); // PROP-03, PROP-NEW, PROP-NEW-01
    private static final Pattern ANY = Pattern.compile("\\bPROP-(?:\\d+|NEW-\\d+)\\b");
    private static final Pattern EP = Pattern.compile("^(?:EPISODE|TẬP|TAP)\\s+(\\d+)\\b", Pattern.CASE_INSENSITIVE);
    /** mẫu 7: "PROPS: @PROP-01 – Bánh sinh nhật 66 tuổi; @PROP-02 – bản định giá …" (dòng đầu cảnh) */
    private static final Pattern ITEM = Pattern.compile("@?(PROP-\\d+)\\s*[–—-]\\s*([^;]+)");
    /** đầu cảnh: "EP01-SC02 — …" (mẫu 4–7) hoặc "CẢNH 2 — …" / "SCENE 2 – …" (mẫu 1–3) */
    private static final Pattern SCENE3 = Pattern.compile("^EP(\\d+)-SC(\\d+)\\b");
    private static final Pattern SCENE1 = Pattern.compile("^(?:CẢNH|SCENE)\\s+(\\d+)\\b", Pattern.CASE_INSENSITIVE);
    /** mã cảnh trong ô Excel ("EP01-SC01; EP03-SC02") */
    private static final Pattern SCENE_ID = Pattern.compile("\\bEP(\\d+)-SC(\\d+)\\b");
    private static final Pattern EP_LIST = Pattern.compile("^EP\\s*\\d+(?:\\s*[,;]\\s*EP\\s*\\d+)*$");
    private static final Pattern KIND = Pattern.compile("^(PROP|CHAR|LOC|EXTRAS|VIDEO)$", Pattern.CASE_INSENSITIVE);

    /**
     * một đạo cụ: mã của biên kịch (PROP-NEW có thể lặp lại cho nhiều món), mô tả, các tập nêu nó; defined = có dòng định nghĩa (không chỉ được nhắc tên);
     * scenes = các cảnh có món này ("EP01-SC02"; rỗng = không rõ) — quy tắc ảnh tham chiếu v5 (Seedance25, 14/12/2026) xét theo số cảnh
     */
    public record Prop(String code, String desc, Set<Integer> eps, boolean defined, Set<String> scenes) {
        public Prop(String code, String desc, Set<Integer> eps, boolean defined) { this(code, desc, eps, defined, Set.of()); }
        /** số cảnh có món này; -1 = không rõ */
        public int sceneCount() { return scenes == null || scenes.isEmpty() ? -1 : scenes.size(); }
    }

    static String sceneKey(int ep, int sc) { return String.format("EP%02d-SC%02d", ep, sc); }

    /** Đọc đạo cụ của một bộ biên kịch (Word + Excel). Không ném lỗi: thiếu file hay đọc hỏng thì trả danh sách rỗng. */
    public static List<Prop> fromKb(Path docx, Path xlsx) {
        Map<String, Prop> byKey = new LinkedHashMap<>();
        Map<String, String> mentioned = new LinkedHashMap<>();
        Map<String, Set<Integer>> mentionEps = new LinkedHashMap<>();
        Map<String, Set<String>> scenes = new LinkedHashMap<>(); // mã → các cảnh có nó
        try (InputStream in = Files.newInputStream(docx); XWPFDocument d = new XWPFDocument(in)) {
            int ep = 0;
            String scene = null; // cảnh đang đọc ("EP01-SC02"); null = phần đầu tập / đầu file
            String pending = null; // "PROP-03" một dòng, mô tả ở dòng sau
            for (IBodyElement el : d.getBodyElements()) {
                if (el instanceof XWPFParagraph p) {
                    for (String raw : p.getText().split("\\R")) {
                        String t = raw.replace(' ', ' ').strip();
                        if (t.isEmpty()) continue;
                        Matcher e = EP.matcher(t);
                        if (e.find()) { ep = Integer.parseInt(e.group(1)); scene = null; pending = null; continue; }
                        Matcher s3 = SCENE3.matcher(t), s1 = SCENE1.matcher(t);
                        if (s3.find()) { ep = Integer.parseInt(s3.group(1)); scene = sceneKey(ep, Integer.parseInt(s3.group(2))); }
                        else if (s1.find() && ep > 0) scene = sceneKey(ep, Integer.parseInt(s1.group(1)));
                        if (scene != null) { String sc0 = scene; Matcher a = ANY.matcher(t); while (a.find()) scenes.computeIfAbsent(a.group(), k -> new TreeSet<>()).add(sc0); }
                        if (pending != null) { add(byKey, pending, t, ep); pending = null; continue; }
                        Matcher m = DEF.matcher(t);
                        if (m.matches()) { if (m.group(2) == null) pending = m.group(1); else add(byKey, m.group(1), m.group(2), ep); continue; }
                        // mẫu 7: "PROPS: @PROP-01 – Bánh sinh nhật; @PROP-02 – …" — mỗi món một mô tả
                        Matcher it = ITEM.matcher(t);
                        boolean items = false;
                        while (it.find()) { add(byKey, it.group(1), it.group(2), ep); items = true; }
                        if (!items) mention(t, ep, mentioned, mentionEps);
                    }
                } else if (el instanceof XWPFTable tb) {
                    for (XWPFTableRow r : tb.getRows()) {
                        List<String> cells = new ArrayList<>();
                        r.getTableCells().forEach(c -> cells.add(c.getText().replace(' ', ' ').strip()));
                        row(cells, ep, byKey, mentioned, mentionEps, scenes);
                    }
                }
            }
        } catch (Exception ignored) {
        }
        if (xlsx != null) {
            DataFormatter fmt = new DataFormatter();
            try (InputStream in = Files.newInputStream(xlsx); Workbook wb = new XSSFWorkbook(in)) {
                for (Sheet sh : wb)
                    for (Row r : sh) {
                        List<String> cells = new ArrayList<>();
                        for (Cell c : r) {
                            while (cells.size() < c.getColumnIndex()) cells.add("");
                            cells.add(fmt.formatCellValue(c).strip());
                        }
                        row(cells, 0, byKey, mentioned, mentionEps, scenes);
                    }
            } catch (Exception ignored) {
            }
        }
        List<Prop> out = new ArrayList<>(byKey.values());
        Set<String> have = new LinkedHashSet<>();
        for (Prop p : out) have.add(p.code());
        // mã chỉ được nhắc tên ("ảnh gia đình PROP-24", "giày mới PROP-33"): giữ câu nhắc làm mô tả
        for (var e : mentioned.entrySet())
            if (!have.contains(e.getKey())) out.add(new Prop(e.getKey(), e.getValue(), mentionEps.getOrDefault(e.getKey(), Set.of()), false));
        // các cảnh của mỗi món (PROP-NEW là nhiều món khác nhau: không gán cảnh); tập suy thêm từ mã cảnh
        List<Prop> withScenes = new ArrayList<>();
        for (Prop p : out) {
            Set<String> sc = p.code().equals("PROP-NEW") ? Set.of() : scenes.getOrDefault(p.code(), Set.of());
            Set<Integer> eps = new TreeSet<>(p.eps());
            for (String s : sc) { Matcher m = SCENE_ID.matcher(s); if (m.find()) eps.add(Integer.parseInt(m.group(1))); }
            withScenes.add(new Prop(p.code(), p.desc(), eps, p.defined(), new TreeSet<>(sc)));
        }
        withScenes.sort((a, b) -> Integer.compare(num(a.code()), num(b.code())));
        return withScenes;
    }

    private static int num(String code) {
        Matcher m = Pattern.compile("(\\d+)$").matcher(code);
        return m.find() ? Integer.parseInt(m.group(1)) : 10_000;
    }

    private static void row(List<String> cells, int ep, Map<String, Prop> byKey, Map<String, String> mentioned, Map<String, Set<Integer>> mentionEps,
                            Map<String, Set<String>> scenes) {
        // mã cảnh trong dòng (Excel: "Cảnh theo metadata" của dòng PROP, hoặc dòng Scene_Map có cột PROP): mọi mã PROP của dòng có mặt ở các cảnh đó
        Set<String> rowScenes = new TreeSet<>();
        for (String c : cells) { Matcher s = SCENE_ID.matcher(c); while (s.find()) rowScenes.add(sceneKey(Integer.parseInt(s.group(1)), Integer.parseInt(s.group(2)))); }
        if (!rowScenes.isEmpty())
            for (String c : cells) { Matcher a = ANY.matcher(c); while (a.find()) scenes.computeIfAbsent(a.group(), k -> new TreeSet<>()).addAll(rowScenes); }
        for (int i = 0; i < cells.size(); i++) {
            Matcher m = DEF.matcher(cells.get(i));
            if (m.matches()) {
                // mô tả = ô sau mã, bỏ ô loại ("PROP") và ô trống (Excel mẫu 5–7: ID | Loại | Tên | Mô tả …)
                String desc = m.group(2);
                for (int j = i + 1; desc == null && j < cells.size(); j++)
                    if (!cells.get(j).isBlank() && !KIND.matcher(cells.get(j)).matches()) desc = cells.get(j);
                if (desc != null && !desc.isBlank()) {
                    int e = epOf(cells, ep);
                    add(byKey, m.group(1), desc, e);
                    // bảng Word "Mã | Tên | Xuất hiện: EP01, EP03": mọi tập của món
                    for (String c : cells) if (EP_LIST.matcher(c).matches()) { Matcher n = Pattern.compile("\\d+").matcher(c); while (n.find()) add(byKey, m.group(1), desc, Integer.parseInt(n.group())); }
                    return;
                }
            }
        }
        for (String c : cells) mention(c, epOf(cells, ep), mentioned, mentionEps);
    }

    /** tập của một dòng Excel ("01, 14" trong cột tập) — chỉ khi dòng Word không cho */
    private static int epOf(List<String> cells, int ep) { return ep; }

    private static void add(Map<String, Prop> byKey, String code, String desc, int ep) {
        String d = desc.strip().replaceAll("\\s+", " ");
        if (d.isEmpty()) return;
        // PROP-NEW là nhiều món khác nhau; một mã số có thể được mô tả lại ở nhiều tập (giữ mọi mô tả khác nhau)
        String key = code.equals("PROP-NEW") ? code + "|" + d.toLowerCase() : code;
        Prop old = byKey.get(key);
        Set<Integer> eps = new TreeSet<>(old == null ? Set.of() : old.eps());
        if (ep > 0) eps.add(ep);
        String text = old == null || old.desc().toLowerCase().contains(d.toLowerCase()) ? (old == null ? d : old.desc()) : old.desc() + " / " + d;
        byKey.put(key, new Prop(code, text, eps, true));
    }

    private static void mention(String text, int ep, Map<String, String> mentioned, Map<String, Set<Integer>> mentionEps) {
        Matcher m = ANY.matcher(text);
        while (m.find()) {
            String code = m.group();
            if (ep > 0) mentionEps.computeIfAbsent(code, k -> new TreeSet<>()).add(ep);
            if (mentioned.containsKey(code)) continue;
            // "PROP-32 (camera an ninh nhà dân)": phần trong ngoặc ngay sau mã là mô tả
            Matcher paren = Pattern.compile("^\\s*\\(([^)]{2,120})\\)").matcher(text.substring(m.end()));
            if (paren.find()) { mentioned.put(code, paren.group(1).strip()); continue; }
            // không thì câu quanh mã: tối đa 120 ký tự, bỏ phần sau dấu chấm phẩy
            int a = Math.max(0, text.lastIndexOf(';', m.start()) + 1), z = text.indexOf(';', m.end());
            String s = text.substring(a, z < 0 ? text.length() : z).strip();
            mentioned.put(code, s.length() > 120 ? s.substring(0, 120) + "…" : s);
        }
    }

    // ------------------------------------------------------------------ file

    /** một lần đổi trang phục theo cảnh (danh mục cầu nối cho kịch bản Writer): ai, mặc gì, ở những cảnh nào */
    public record Outfit(String who, String look, String scenes) {}

    public static void write(Path inputDir, List<Prop> props, String source) throws Exception {
        write(inputDir, props, List.of(), source);
    }

    public static void write(Path inputDir, List<Prop> props, List<Outfit> outfits, String source) throws Exception {
        ObjectNode doc = M.createObjectNode().put("schema", "writer-props/1").put("source", source);
        ArrayNode a = doc.putArray("props");
        for (Prop p : props) {
            ObjectNode o = a.addObject().put("code", p.code()).put("desc", p.desc()).put("defined", p.defined());
            ArrayNode e = o.putArray("episodes");
            p.eps().forEach(e::add);
            ArrayNode s = o.putArray("scenes");
            if (p.scenes() != null) p.scenes().forEach(s::add);
        }
        ArrayNode w = doc.putArray("outfits");
        for (Outfit o : outfits) w.addObject().put("who", o.who()).put("look", o.look()).put("scenes", o.scenes());
        Files.writeString(inputDir.resolve(FILE), M.writeValueAsString(doc) + "\n", StandardCharsets.UTF_8);
    }

    public static List<Outfit> readOutfits(Path inputDir) {
        List<Outfit> out = new ArrayList<>();
        try {
            Path f = inputDir.resolve(FILE);
            if (!Files.exists(f)) return out;
            for (JsonNode o : M.readTree(f.toFile()).path("outfits"))
                out.add(new Outfit(o.path("who").asText(), o.path("look").asText(), o.path("scenes").asText()));
        } catch (Exception ignored) {
        }
        return out;
    }

    /** Đọc danh mục JSON Claude trả ở cầu nối: {"props":[{"code","desc","episodes"}],"outfits":[{"who","look","scenes"}]} (có thể nằm giữa chữ khác). */
    public static Object[] parseCatalogue(String text) throws Exception {
        int a = text.indexOf('{'), z = text.lastIndexOf('}');
        if (a < 0 || z <= a) throw new IllegalArgumentException("không thấy JSON");
        JsonNode j = M.readTree(text.substring(a, z + 1));
        List<Prop> props = new ArrayList<>();
        int n = 0;
        for (JsonNode p : j.path("props")) {
            String desc = p.path("desc").asText("").strip();
            if (desc.isEmpty()) continue;
            String code = p.path("code").asText("").strip();
            if (!code.matches("PROP-\\d+")) code = String.format("PROP-%02d", n + 1);
            n++;
            Set<Integer> eps = new TreeSet<>();
            p.path("episodes").forEach(x -> { if (x.asInt() > 0) eps.add(x.asInt()); });
            props.add(new Prop(code, desc, eps, true, scenesOf(p.path("scenes"))));
        }
        List<Outfit> outfits = new ArrayList<>();
        for (JsonNode o : j.path("outfits")) {
            String who = o.path("who").asText("").strip(), look = o.path("look").asText("").strip();
            if (!who.isEmpty() && !look.isEmpty()) outfits.add(new Outfit(who, look, o.path("scenes").asText("").strip()));
        }
        return new Object[]{props, outfits};
    }

    public static List<Prop> read(Path inputDir) {
        List<Prop> out = new ArrayList<>();
        try {
            Path f = inputDir.resolve(FILE);
            if (!Files.exists(f)) return out;
            for (JsonNode o : M.readTree(f.toFile()).path("props")) {
                Set<Integer> eps = new TreeSet<>();
                o.path("episodes").forEach(x -> eps.add(x.asInt()));
                out.add(new Prop(o.path("code").asText(), o.path("desc").asText(), eps, o.path("defined").asBoolean(true), scenesOf(o.path("scenes"))));
            }
        } catch (Exception ignored) {
        }
        return out;
    }

    /** Ghi chú cho bước SPECS (tiếng Anh, như mọi lệnh khác của engine); rỗng khi dự án không có danh mục đạo cụ. */
    public static String specsNote(Path inputDir) {
        List<Prop> props = read(inputDir);
        List<Outfit> outfits = readOutfits(inputDir);
        if (props.isEmpty() && outfits.isEmpty()) return "";
        StringBuilder b = new StringBuilder();
        if (!outfits.isEmpty()) {
            b.append("WARDROBE CHANGES THE SCRIPT IMPLIES (production catalogue made at the bridge; app note 2026-12-03). Each one needs its own outfit in ")
                    .append("tools/spec-characters.mjs (outfits with the scenes it is worn in) unless it is the person's base look; a passing state (wet, torn) ")
                    .append("stays a scene state:\n");
            for (Outfit o : outfits) b.append("- ").append(o.who()).append(": ").append(o.look()).append(o.scenes().isEmpty() ? "" : " — " + o.scenes()).append('\n');
            b.append('\n');
        }
        if (props.isEmpty()) return b.toString();
        // Quy tắc ảnh đạo cụ v5 (Seedance25 của sếp, 14/12/2026 — cùng luật với nhánh Seedance): trước đây PAM ép "mọi mục hiện trên hình đều thành prop"
        // (IDEA_01_10_12: 83 mã → 83 ảnh; theo cảnh chỉ 33 món ở ≥ 2 cảnh)
        b.append("WRITER'S PROP CATALOGUE and the REFERENCE-IMAGE RULE (Owner 2026-12-14, the same rule the Seedance branch uses; app note). ")
                .append("A prop is declared in source/props.curated.json, and so gets a reference sheet, ONLY when the audience must recognise it as this very ")
                .append("object in two or more scenes (or read its marking there). Every other object, any object seen in a single scene included, is NOT ")
                .append("declared: it gets no sheet, and the script's own words describe it in the video prompt. A declared prop lists the writer's codes it ")
                .append("covers in \"writerCodes\": [\"PROP-03\", …] (one prop may cover several codes of the same object). Your own selection rule may add an ")
                .append("uncatalogued object only under this same rule. End your Vietnamese summary with: \"Đạo cụ có ảnh: X / ").append(props.size())
                .append(" mục danh mục\".\n");
        List<Prop> many = new ArrayList<>(), one = new ArrayList<>(), unknown = new ArrayList<>();
        for (Prop p : props) (group(p) == Group.MANY ? many : group(p) == Group.ONE ? one : unknown).add(p);
        if (!many.isEmpty()) {
            b.append("A. Seen in two or more scenes: declare only if the audience must recognise this very object across those scenes or read its ")
                    .append("marking; an object whose kind is all that matters (a phone, keys, a cup, a pen) stays undeclared:\n");
            for (Prop p : many) b.append("- ").append(p.code()).append(" (").append(where(p)).append(p.defined() ? "): " : ", only mentioned): ").append(p.desc()).append('\n');
        }
        if (!one.isEmpty()) {
            b.append("B. Seen in one scene only: do NOT declare, no sheet (the video prompt says it in words):\n");
            for (Prop p : one) b.append("- ").append(p.code()).append(" (").append(where(p)).append("): ").append(clip(p.desc(), 70)).append('\n');
        }
        if (!unknown.isEmpty()) {
            b.append("C. Number of scenes not given by the writer: count the scenes in the script yourself and apply the rule:\n");
            for (Prop p : unknown) b.append("- ").append(p.code()).append(p.eps().isEmpty() ? "" : " (EP " + String.join(", ", p.eps().stream().map(String::valueOf).toList()) + ")")
                    .append(p.defined() ? ": " : " (only mentioned): ").append(p.desc()).append('\n');
        }
        return b.append('\n').toString();
    }

    /** nhóm theo quy tắc ảnh v5: MANY = ≥ 2 cảnh (hoặc ≥ 2 tập khi không rõ cảnh), ONE = đúng 1 cảnh, UNKNOWN = không rõ */
    public enum Group { MANY, ONE, UNKNOWN }

    public static Group group(Prop p) {
        int n = p.sceneCount();
        if (n >= 2) return Group.MANY;
        if (n == 1) return Group.ONE;
        return p.eps().size() >= 2 ? Group.MANY : Group.UNKNOWN;
    }

    private static String where(Prop p) {
        int n = p.sceneCount();
        if (n < 0) return "EP " + String.join(", ", p.eps().stream().map(String::valueOf).toList());
        List<String> s = new ArrayList<>(p.scenes());
        return n + (n == 1 ? " scene: " : " scenes: ") + String.join(", ", s.subList(0, Math.min(6, s.size()))) + (s.size() > 6 ? ", …" : "");
    }

    private static String clip(String s, int n) { return s.length() > n ? s.substring(0, n) + "…" : s; }

    /** "scenes" trong JSON: danh sách mã cảnh, hoặc một số (danh mục cầu nối chỉ biết số cảnh) → các khóa S1…Sn */
    static Set<String> scenesOf(JsonNode n) {
        Set<String> s = new TreeSet<>();
        if (n == null || n.isMissingNode() || n.isNull()) return s;
        if (n.isNumber()) { for (int i = 1; i <= n.asInt(); i++) s.add("S" + i); return s; }
        for (JsonNode x : n) { String v = x.asText("").strip(); if (!v.isEmpty()) s.add(v); }
        return s;
    }

    /**
     * Dòng báo sau bước SPECS (Omni): "Ảnh đạo cụ (quy tắc v5): X món có ảnh / Y mục danh mục biên kịch (Z tả bằng chữ)".
     * Rỗng khi phim chưa có source/props.curated.json.
     */
    public static String imageSummary(Path ws, Path inputDir) {
        try {
            Path f = ws.resolve("source").resolve("props.curated.json");
            if (!Files.exists(f)) return "";
            int made = M.readTree(f.toFile()).path("props").size();
            List<Prop> cat = read(inputDir);
            if (cat.isEmpty()) return "Ảnh đạo cụ (quy tắc v5): " + made + " món có ảnh; đồ vật khác được prompt video tả bằng chữ.";
            Set<String> covered = mapped(ws).keySet();
            long text = cat.stream().filter(p -> !covered.contains(p.code())).count();
            return "Ảnh đạo cụ (quy tắc v5): " + made + " món có ảnh / " + cat.size() + " mục danh mục biên kịch (" + text + " mục không làm ảnh, prompt video tả bằng chữ).";
        } catch (Exception e) {
            return "";
        }
    }

    /** writerCodes của các đạo cụ engine đã viết (props.curated.json): mã biên kịch → id đạo cụ của engine. */
    public static Map<String, String> mapped(Path ws) {
        Map<String, String> m = new LinkedHashMap<>();
        try {
            Path f = ws.resolve("source").resolve("props.curated.json");
            if (!Files.exists(f)) return m;
            for (JsonNode p : M.readTree(f.toFile()).path("props"))
                for (JsonNode c : p.path("writerCodes")) m.putIfAbsent(c.asText(), p.path("id").asText());
        } catch (Exception ignored) {
        }
        return m;
    }
}
