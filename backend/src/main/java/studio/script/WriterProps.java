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
    private static final Pattern DEF = Pattern.compile("^(PROP-(?:\\d+|NEW(?:-\\d+)?))\\s*(?:[:–—-]\\s*(.+))?$"); // PROP-03, PROP-NEW, PROP-NEW-01
    private static final Pattern ANY = Pattern.compile("\\bPROP-(?:\\d+|NEW-\\d+)\\b");
    private static final Pattern EP = Pattern.compile("^(?:EPISODE|TẬP|TAP)\\s+(\\d+)\\b", Pattern.CASE_INSENSITIVE);

    /** một đạo cụ: mã của biên kịch (PROP-NEW có thể lặp lại cho nhiều món), mô tả, các tập nêu nó; defined = có dòng định nghĩa (không chỉ được nhắc tên) */
    public record Prop(String code, String desc, Set<Integer> eps, boolean defined) {}

    /** Đọc đạo cụ của một bộ biên kịch (Word + Excel). Không ném lỗi: thiếu file hay đọc hỏng thì trả danh sách rỗng. */
    public static List<Prop> fromKb(Path docx, Path xlsx) {
        Map<String, Prop> byKey = new LinkedHashMap<>();
        Map<String, String> mentioned = new LinkedHashMap<>();
        Map<String, Set<Integer>> mentionEps = new LinkedHashMap<>();
        try (InputStream in = Files.newInputStream(docx); XWPFDocument d = new XWPFDocument(in)) {
            int ep = 0;
            String pending = null; // "PROP-03" một dòng, mô tả ở dòng sau
            for (IBodyElement el : d.getBodyElements()) {
                if (el instanceof XWPFParagraph p) {
                    for (String raw : p.getText().split("\\R")) {
                        String t = raw.replace(' ', ' ').strip();
                        if (t.isEmpty()) continue;
                        Matcher e = EP.matcher(t);
                        if (e.find()) { ep = Integer.parseInt(e.group(1)); pending = null; continue; }
                        if (pending != null) { add(byKey, pending, t, ep); pending = null; continue; }
                        Matcher m = DEF.matcher(t);
                        if (m.matches()) { if (m.group(2) == null) pending = m.group(1); else add(byKey, m.group(1), m.group(2), ep); continue; }
                        mention(t, ep, mentioned, mentionEps);
                    }
                } else if (el instanceof XWPFTable tb) {
                    for (XWPFTableRow r : tb.getRows()) {
                        List<String> cells = new ArrayList<>();
                        r.getTableCells().forEach(c -> cells.add(c.getText().replace(' ', ' ').strip()));
                        row(cells, ep, byKey, mentioned, mentionEps);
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
                        row(cells, 0, byKey, mentioned, mentionEps);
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
        out.sort((a, b) -> Integer.compare(num(a.code()), num(b.code())));
        return out;
    }

    private static int num(String code) {
        Matcher m = Pattern.compile("(\\d+)$").matcher(code);
        return m.find() ? Integer.parseInt(m.group(1)) : 10_000;
    }

    private static void row(List<String> cells, int ep, Map<String, Prop> byKey, Map<String, String> mentioned, Map<String, Set<Integer>> mentionEps) {
        for (int i = 0; i < cells.size(); i++) {
            Matcher m = DEF.matcher(cells.get(i));
            if (m.matches()) {
                String desc = m.group(2) != null ? m.group(2) : i + 1 < cells.size() ? cells.get(i + 1) : "";
                if (!desc.isBlank()) { add(byKey, m.group(1), desc, epOf(cells, ep)); return; }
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
            props.add(new Prop(code, desc, eps, true));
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
                out.add(new Prop(o.path("code").asText(), o.path("desc").asText(), eps, o.path("defined").asBoolean(true)));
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
        b.append("WRITER'S PROP CATALOGUE (the writer already decided these objects need a stable look; app note 2026-12-03). ")
                .append("When you write source/props.curated.json: every entry below that the script shows on screen becomes a prop (one prop may cover several ")
                .append("codes of the same object), with the field \"writerCodes\": [\"PROP-03\", …] listing the writer's codes it covers. Leave an entry out only when ")
                .append("nothing physical is seen (a bank balance shown as screen text, an object only talked about); then name the code and the reason in your ")
                .append("Vietnamese summary. Your own selection rule still adds what the catalogue misses.\n");
        for (Prop p : props)
            b.append("- ").append(p.code()).append(p.eps().isEmpty() ? "" : " (EP " + String.join(", ", p.eps().stream().map(String::valueOf).toList()) + ")")
                    .append(p.defined() ? ": " : " (only mentioned): ").append(p.desc()).append('\n');
        return b.append('\n').toString();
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
