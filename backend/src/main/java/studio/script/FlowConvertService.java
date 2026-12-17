package studio.script;

import com.anthropic.models.messages.MessageParam;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * Chuyển bộ prompt Seedance (2 file Excel: "*-video-prompts.xlsx" sheet seedance + "*-reference-prompts.xlsx", clip 17–45s)
 * thành prompt Google Flow Omni ≤15s theo luật đã kiểm bằng render thật (resources/flow-convert-rules.md, FlowSpec).
 * Mỗi clip nguồn: một lượt Claude (+ tối đa 2 lượt sửa khi FlowSpec.validate báo lỗi). Kết quả từng clip lưu ở
 * <đích>/.flow-convert/ (chạy lại không gọi lại Claude cho clip không đổi). Xuất: cùng định dạng 2 file Excel để Studio_tool
 * mở thẳng (VEO → omi-1.2) + PROMPTS.txt.
 */
@Service
public class FlowConvertService {
    static final ObjectMapper M = new ObjectMapper().configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
    static final int FIX_ROUNDS = 2;
    private static final Pattern BIND = Pattern.compile("@Image\\s*(\\d+)\\s*=\\s*([A-Za-z0-9@_.-]+)");
    static final String CACHE = ".flow-convert";
    /** cột của all-video-prompts.xlsx (bộ 6 file Omni) */
    static final String OMNI_ID = "STT segment", OMNI_PROMPT = "Nội dung prompt của segment", OMNI_REFS = "Reference IDs", OMNI_DUR = "Thời lượng (giây)";
    /** thư mục ảnh tham chiếu Studio_tool dùng (chép sang thư mục kết quả để khỏi tạo lại ảnh) */
    static final String REF_DIR = "Ảnh tham chiếu";

    /** Nguồn đã ≤15s (segment Omni): giữ đúng một prompt, đúng thời lượng — chỉ viết lại theo khuôn. */
    static Integer keepAs(Clip c) {
        try {
            int d = Integer.parseInt(c.duration().strip());
            return FlowSpec.DURATIONS.contains(d) ? d : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private final ClaudeService claude;
    private final RulesStore rules;
    private final SettingsStore settings;

    public FlowConvertService(ClaudeService claude, RulesStore rules, SettingsStore settings) {
        this.claude = claude;
        this.rules = rules;
        this.settings = settings;
    }

    // ------------------------------------------------------------------ đọc nguồn

    public record Clip(String stt, String id, String duration, List<String> refs, String prompt) {}

    public record Ref(String id, String base, String summary) {}

    public record Source(Path videoXlsx, Path refXlsx, List<Clip> clips, Map<String, Ref> refs) {}

    /** Tìm và đọc 2 file Excel nguồn trong thư mục. Thiếu / sai cột thì báo lỗi rõ (không đoán). */
    public static Source read(Path dir) throws IOException {
        if (!Files.isDirectory(dir)) throw new IllegalArgumentException("Không thấy thư mục nguồn: " + dir);
        Path video = null, ref = null;
        try (Stream<Path> s = Files.list(dir)) {
            for (Path f : s.filter(x -> x.getFileName().toString().toLowerCase().endsWith(".xlsx")
                    && !x.getFileName().toString().startsWith("~$")).sorted().toList()) {
                List<String> h = header(f);
                boolean seedance = h.contains("ID reference") && h.stream().anyMatch(c -> c.startsWith("Prompt"))
                        && (h.contains("Clip ID") || h.contains("Segment ID"));
                boolean omni = h.contains(OMNI_ID) && h.contains(OMNI_PROMPT) && h.contains(OMNI_REFS);
                if (video == null && (seedance || omni)) video = f;
                else if (ref == null && h.contains("Reference ID")) ref = f;
            }
        }
        if (video == null) throw new IllegalArgumentException("Không thấy file prompt video dạng Seedance (cột “Clip ID”/“Segment ID”, “ID reference”, “Prompt …”) "
                + "hoặc dạng Omni (all-video-prompts.xlsx: “" + OMNI_ID + "”, “" + OMNI_PROMPT + "”, “" + OMNI_REFS + "”) trong " + dir);
        if (ref == null) throw new IllegalArgumentException("Không thấy file prompt ảnh tham chiếu (cột “Reference ID”) trong " + dir);
        return new Source(video, ref, clips(video), refs(ref));
    }

    private static List<String> header(Path f) throws IOException {
        try (InputStream in = Files.newInputStream(f); Workbook wb = new XSSFWorkbook(in)) {
            DataFormatter fmt = new DataFormatter();
            Row r = wb.getSheetAt(0).getRow(0);
            List<String> h = new ArrayList<>();
            if (r != null) for (int i = 0; i < r.getLastCellNum(); i++) h.add(fmt.formatCellValue(r.getCell(i)).strip());
            return h;
        }
    }

    private static List<Map<String, String>> rows(Path f) throws IOException {
        try (InputStream in = Files.newInputStream(f); Workbook wb = new XSSFWorkbook(in)) {
            DataFormatter fmt = new DataFormatter();
            Sheet sh = wb.getSheetAt(0);
            Row hr = sh.getRow(0);
            List<String> h = new ArrayList<>();
            for (int i = 0; i < hr.getLastCellNum(); i++) h.add(fmt.formatCellValue(hr.getCell(i)).strip());
            List<Map<String, String>> out = new ArrayList<>();
            for (int r = 1; r <= sh.getLastRowNum(); r++) {
                Row row = sh.getRow(r);
                if (row == null) continue;
                Map<String, String> m = new LinkedHashMap<>();
                for (int i = 0; i < h.size(); i++) m.put(h.get(i), fmt.formatCellValue(row.getCell(i)));
                if (m.values().stream().allMatch(String::isBlank)) continue;
                out.add(m);
            }
            return out;
        }
    }

    static List<Clip> clips(Path video) throws IOException {
        List<Clip> out = new ArrayList<>();
        for (Map<String, String> m : rows(video)) {
            if (m.containsKey(OMNI_ID)) { // bộ 6 file của Omni: một dòng = một segment ≤15s
                String stt = m.get(OMNI_ID).strip(), prompt = m.getOrDefault(OMNI_PROMPT, "");
                if (stt.isEmpty() || prompt.isBlank()) throw new IllegalArgumentException("Dòng segment " + stt + " thiếu số thứ tự hoặc prompt");
                List<String> refs = new ArrayList<>();
                for (String r : m.getOrDefault(OMNI_REFS, "").split("[;,\\s]+")) if (!r.isBlank()) refs.add(r.strip());
                String id = "SEG-" + "0".repeat(Math.max(0, 3 - stt.length())) + stt;
                out.add(new Clip(stt, id, m.getOrDefault(OMNI_DUR, "15").strip(), refs, prompt));
                continue;
            }
            String id = m.getOrDefault("Clip ID", m.getOrDefault("Segment ID", "")).strip();
            String prompt = m.entrySet().stream().filter(e -> e.getKey().startsWith("Prompt")).map(Map.Entry::getValue).findFirst().orElse("");
            if (id.isEmpty() || prompt.isBlank()) throw new IllegalArgumentException("Dòng STT " + m.getOrDefault("STT", "?") + " thiếu Clip ID hoặc prompt");
            List<String> refs = new ArrayList<>();
            Matcher b = BIND.matcher(m.getOrDefault("ID reference", ""));
            while (b.find()) refs.add(b.group(2));
            out.add(new Clip(m.getOrDefault("STT", ""), id, m.getOrDefault("Thời lượng", ""), refs, prompt));
        }
        if (out.isEmpty()) throw new IllegalArgumentException("File prompt video không có dòng nào: " + video);
        return out;
    }

    static Map<String, Ref> refs(Path ref) throws IOException {
        Map<String, Ref> out = new LinkedHashMap<>();
        for (Map<String, String> m : rows(ref)) {
            String id = m.getOrDefault("Reference ID", "").strip();
            if (id.isEmpty()) continue;
            out.put(id, new Ref(id, m.getOrDefault("ID reference", "").strip(), summary(m.getOrDefault("Prompt tạo reference", ""))));
        }
        return out;
    }

    /** Tóm tắt một prompt ảnh cho danh mục gửi Claude: phần WARDROBE (nhân vật) hoặc phần đầu (bối cảnh, đạo cụ). */
    static String summary(String prompt) {
        String t = prompt.replaceAll("\\s+", " ").strip().replaceFirst("^\\d+\\.\\s*", "");
        int w = t.indexOf("WARDROBE:");
        if (w >= 0) {
            int end = t.indexOf("COLOUR", w);
            return cap(t.substring(w, end > w ? end : t.length()), 420);
        }
        int s = t.indexOf("SUBJECT:");
        return cap(s >= 0 ? t.substring(s) : t, 300);
    }

    private static String cap(String s, int n) {
        return s.length() <= n ? s.strip() : s.substring(0, n).strip() + "…";
    }

    /** Danh mục ảnh cho một clip: ảnh clip đang dùng + mọi biến thể (ID@…) của cùng nhân vật / cùng gốc. */
    static List<Ref> catalog(Clip c, Map<String, Ref> all) {
        Set<String> roots = new LinkedHashSet<>();
        for (String r : c.refs()) roots.add(r.contains("@") ? r.substring(0, r.indexOf('@')) : r);
        List<Ref> out = new ArrayList<>();
        for (Ref r : all.values()) {
            String root = r.id().contains("@") ? r.id().substring(0, r.id().indexOf('@')) : r.id();
            if (roots.contains(root) || c.refs().contains(r.id())) out.add(r);
        }
        return out;
    }

    // ------------------------------------------------------------------ chạy

    public record Result(Path out, int clips, int prompts, int fromCache, List<String> removedText) {}

    /**
     * Chuyển các clip của thư mục nguồn sang Flow Omni. limit &gt; 0: chỉ limit clip đầu (chạy thử).
     * Phanh chi phí: checkBudget trước mỗi lượt Claude (R-BIZ-3).
     */
    public Result run(Job job, Project p, Path src, Path out, int limit) throws Exception {
        Path srcN = src.toAbsolutePath().normalize(), outN = out.toAbsolutePath().normalize();
        if (outN.equals(srcN) || outN.startsWith(srcN))
            throw new IllegalArgumentException("Thư mục kết quả phải nằm ngoài thư mục nguồn (không ghi đè bộ Seedance gốc).");
        String ruleBlock = rules.block(p.rules());
        if (ruleBlock.isBlank()) throw new IllegalStateException("Chưa chọn bộ quy chuẩn nội dung nào.");
        Source s = read(srcN);
        List<Clip> todo = limit > 0 ? s.clips().subList(0, Math.min(limit, s.clips().size())) : s.clips();
        Files.createDirectories(outN.resolve(CACHE));
        String system = loadRules() + "\n===== CONTENT COMPLIANCE =====\n" + ruleBlock;
        List<FlowSpec.Prompt> all = new ArrayList<>();
        List<String> removed = new ArrayList<>();
        int cached = 0, i = 0;
        for (Clip c : todo) {
            i++;
            if (job.cancelRequested) throw new ClaudeService.CancelledException();
            job.stage = "Chuyển Flow Omni: clip " + i + "/" + todo.size() + " (" + c.id() + ")";
            job.log("stage", "▶ " + job.stage);
            Path cf = outN.resolve(CACHE).resolve(c.id().replaceAll("[^A-Za-z0-9@_.+-]", "_") + ".json");
            String hash = sha(c.prompt() + "\n" + String.join(",", c.refs()) + "\n" + system);
            Converted conv = Files.exists(cf) ? M.readValue(cf.toFile(), Converted.class) : null;
            if (conv != null && hash.equals(conv.sourceHash) && errors(conv.prompts, s.refs().keySet()).isEmpty()) {
                cached++;
                job.log("info", "  dùng lại kết quả đã có (" + conv.prompts.size() + " prompt)");
            } else {
                conv = convert(job, system, c, s.refs());
                conv.sourceHash = hash;
                writeAtomic(cf, M.writerWithDefaultPrettyPrinter().writeValueAsBytes(conv));
            }
            all.addAll(conv.prompts);
            for (String r : conv.removedText) removed.add(c.id() + ": " + r);
            job.log("info", "  → " + conv.prompts.size() + " prompt: " + conv.prompts.stream().map(x -> x.id + " " + x.duration + "s/" + x.shots.size() + " cú").toList());
        }
        Set<String> ids = new LinkedHashSet<>();
        for (FlowSpec.Prompt x : all) if (!ids.add(x.id)) throw new IllegalStateException("Trùng id prompt: " + x.id);
        export(s, all, removed, outN, limit > 0 && todo.size() < s.clips().size() ? todo.size() + "/" + s.clips().size() : "");
        job.message = "Xong: " + todo.size() + " clip Seedance → " + all.size() + " prompt Flow Omni ≤15s" + (cached > 0 ? " (" + cached + " clip dùng lại)" : "") + " · " + outN;
        job.log("stage", "✅ " + job.message);
        return new Result(outN, todo.size(), all.size(), cached, removed);
    }

    public static class Converted {
        public String sourceHash = "";
        public List<FlowSpec.Prompt> prompts = new ArrayList<>();
        public List<String> removedText = new ArrayList<>();
    }

    private Converted convert(Job job, String system, Clip c, Map<String, Ref> all) throws Exception {
        StringBuilder u = new StringBuilder("REFERENCE CATALOG (the only IDs you may bind; summary of each image):\n");
        for (Ref r : catalog(c, all)) u.append("- ").append(r.id()).append(r.base().isEmpty() ? "" : " (edit of " + r.base() + ")").append(": ").append(r.summary()).append('\n');
        Integer keep = keepAs(c);
        u.append("\nSOURCE CLIP ").append(c.id()).append(" (").append(c.duration()).append(" s), images bound in the source: ").append(c.refs()).append("\n\n").append(c.prompt());
        if (keep != null)
            u.append("\n\nTHIS SOURCE IS ALREADY ONE FLOW PROMPT OF ").append(keep).append(" s: return exactly ONE prompt, id ").append(c.id()).append("-1, duration ")
             .append(keep).append(", the same story moments, lines and images, rewritten in the required format (it will replace the source prompt one for one).");
        List<MessageParam> msgs = new ArrayList<>(List.of(MessageParam.ofUser(u.toString())));
        List<String> last = List.of();
        for (int round = 0; round <= FIX_ROUNDS; round++) {
            checkBudget(job);
            ClaudeService.Reply r = claude.text(system, msgs, 16000, job, t -> job.log("delta", t), Steps.FLOW, "flow-convert " + c.id());
            if (r.refused()) throw new IllegalStateException("Claude từ chối chuyển clip " + c.id());
            Converted conv;
            try {
                conv = parse(r.text());
                List<String> e = new ArrayList<>(errors(conv.prompts, all.keySet()));
                for (FlowSpec.Prompt x : conv.prompts)
                    if (x.id == null || !x.id.startsWith(c.id())) e.add("id prompt “" + x.id + "” phải bắt đầu bằng " + c.id());
                if (keep != null && (conv.prompts.size() != 1 || conv.prompts.get(0).duration != keep))
                    e.add("nguồn đã là một prompt " + keep + "s: phải trả đúng 1 prompt, duration " + keep);
                last = e;
            } catch (IllegalArgumentException bad) {
                conv = null;
                last = List.of(bad.getMessage());
            }
            if (conv != null && last.isEmpty()) return conv;
            job.log("info", "  lượt " + (round + 1) + " chưa đạt: " + last);
            msgs.add(MessageParam.ofAssistant(r.text()));
            msgs.add(MessageParam.ofUser("The code check rejected your JSON:\n- " + String.join("\n- ", last)
                    + "\nFix exactly these points and return the whole JSON again, nothing else."));
        }
        throw new IllegalStateException("Clip " + c.id() + " vẫn sai luật sau " + (FIX_ROUNDS + 1) + " lượt: " + last);
    }

    /** JSON của Claude → kết quả; sai định dạng thì IllegalArgumentException (để gửi lại cho Claude sửa). */
    static Converted parse(String text) {
        int a = text.indexOf('{'), b = text.lastIndexOf('}');
        if (a < 0 || b <= a) throw new IllegalArgumentException("không thấy JSON trong câu trả lời");
        Converted c = new Converted();
        try {
            JsonNode n = M.readTree(text.substring(a, b + 1));
            c.prompts = M.convertValue(n.path("prompts"), new TypeReference<List<FlowSpec.Prompt>>() {});
            if (n.has("removedText")) c.removedText = M.convertValue(n.path("removedText"), new TypeReference<List<String>>() {});
        } catch (IOException e) {
            throw new IllegalArgumentException("JSON sai định dạng: " + e.getMessage());
        }
        if (c.prompts == null || c.prompts.isEmpty()) throw new IllegalArgumentException("JSON không có prompt nào");
        if (c.removedText == null) c.removedText = new ArrayList<>();
        return c;
    }

    static List<String> errors(List<FlowSpec.Prompt> ps, Set<String> refIds) {
        List<String> e = new ArrayList<>();
        if (ps == null || ps.isEmpty()) return List.of("không có prompt nào");
        for (FlowSpec.Prompt p : ps) e.addAll(FlowSpec.validate(p, refIds));
        return e;
    }

    // ------------------------------------------------------------------ xuất

    /** Ghi 2 file Excel (cùng tên với nguồn) + PROMPTS.txt vào thư mục đích. Ghi tạm rồi đổi tên (không để file dở). */
    static void export(Source s, List<FlowSpec.Prompt> ps, List<String> removed, Path out, String partial) throws IOException {
        Files.createDirectories(out);
        try (XSSFWorkbook wb = new XSSFWorkbook()) {
            Sheet sh = wb.createSheet("seedance");
            String[] h = {"STT", "Clip ID", "Thời lượng", "ID reference", "Prompt Seedance"};
            Row r0 = sh.createRow(0);
            for (int i = 0; i < h.length; i++) r0.createCell(i).setCellValue(h[i]);
            StringBuilder txt = new StringBuilder();
            for (int i = 0; i < ps.size(); i++) {
                FlowSpec.Prompt p = ps.get(i);
                Row r = sh.createRow(i + 1);
                String body = FlowSpec.text(i + 1, p);
                r.createCell(0).setCellValue(String.valueOf(i + 1));
                r.createCell(1).setCellValue(p.id);
                r.createCell(2).setCellValue(String.valueOf(p.duration));
                r.createCell(3).setCellValue(FlowSpec.binding(p));
                r.createCell(4).setCellValue(body);
                txt.append("===== ").append(i + 1).append(". ").append(p.id).append(" (").append(p.duration).append("s)\n")
                   .append(FlowSpec.binding(p)).append("\n\n").append(body).append("\n\n");
            }
            Sheet note = wb.createSheet("Ghi chú");
            String[][] rows = {
                {"Mục", "Nội dung"},
                {"Nguồn", s.videoXlsx().getFileName().toString() + (partial.isEmpty() ? "" : " — chạy thử " + partial + " clip đầu")},
                {"Dùng", "Studio_tool: mở thư mục này, chọn VEO → omi-1.2. Mỗi prompt ≤15s, ≤5 cú, khóa trái/phải; luật: flow-convert-rules.md trong app."},
                {"Chữ chồng hình đã bỏ", removed.isEmpty() ? "(không có)" : String.join("\n", removed)},
            };
            for (int i = 0; i < rows.length; i++) {
                Row r = note.createRow(i);
                r.createCell(0).setCellValue(rows[i][0]);
                r.createCell(1).setCellValue(rows[i][1]);
            }
            Path tmp = out.resolve(s.videoXlsx().getFileName() + ".tmp");
            try (OutputStream os = Files.newOutputStream(tmp)) { wb.write(os); }
            Files.move(tmp, out.resolve(s.videoXlsx().getFileName()), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            writeAtomic(out.resolve("PROMPTS.txt"), txt.toString().getBytes(StandardCharsets.UTF_8));
        }
        Path refTmp = out.resolve(s.refXlsx().getFileName() + ".tmp");
        Files.copy(s.refXlsx(), refTmp, StandardCopyOption.REPLACE_EXISTING);
        Files.move(refTmp, out.resolve(s.refXlsx().getFileName()), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        // ảnh tham chiếu đã duyệt của nguồn: chép sang (cùng ID) để Studio_tool khỏi tạo lại; không ghi đè ảnh đã có ở đích
        Path refDir = s.videoXlsx().getParent().resolve(REF_DIR);
        if (Files.isDirectory(refDir)) {
            Path dst = Files.createDirectories(out.resolve(REF_DIR));
            try (Stream<Path> imgs = Files.list(refDir)) {
                for (Path img : imgs.filter(Files::isRegularFile).toList()) {
                    Path to = dst.resolve(img.getFileName().toString());
                    if (!Files.exists(to)) Files.copy(img, to);
                }
            }
        }
    }

    private static void writeAtomic(Path f, byte[] data) throws IOException {
        Path tmp = f.resolveSibling(f.getFileName() + ".tmp");
        Files.write(tmp, data);
        Files.move(tmp, f, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
    }

    static String loadRules() throws IOException {
        try (InputStream in = FlowConvertService.class.getResourceAsStream("/flow-convert-rules.md")) {
            if (in == null) throw new IllegalStateException("Thiếu resource flow-convert-rules.md trong app");
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static String sha(String s) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
    }

    private void checkBudget(Job job) {
        Settings st = settings.get();
        if (st.maxCostPerRun > 0 && job.cost >= st.maxCostPerRun) {
            job.status = Job.Status.PAUSED;
            job.message = String.format("Đã chạm giới hạn chi phí $%.2f cho một lần chạy. Bấm chạy lại để làm tiếp (clip đã chuyển được dùng lại, không tốn thêm).", st.maxCostPerRun);
            job.log("error", job.message);
            throw new PipelineService.BudgetPause();
        }
    }
}
