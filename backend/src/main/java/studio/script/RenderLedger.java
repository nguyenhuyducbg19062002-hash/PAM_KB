package studio.script;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Sổ render: khâu render trên Google Flow làm ngoài app, nhưng kết quả từng segment được ghi lại ở đây
 * (data/projects/&lt;id&gt;/render-ledger.json) để đo tỷ lệ render lại, lỗi hay gặp (vd. PROMINENT_PEOPLE), ảnh reference nào
 * hay bị từ chối, và chi phí render trên mỗi phút phim. Danh sách segment lấy từ all-video-prompts.xlsx của bộ 6 file.
 */
@Component
public class RenderLedger {
    public static class Attempt {
        public long ts;
        /** ok | retry | refused */
        public String result = "";
        public String error = "";
        public double credits;
        public String note = "";
    }

    public static class Segment {
        public int n;
        public List<String> refs = new ArrayList<>();
        public int seconds;
        public String summary = "";
        public String promptHash = "";
        /** true khi lần giao mới có prompt khác bản đã render — clip cũ không còn đúng */
        public boolean promptChanged;
        /** todo | ok | retry | blocked */
        public String status = "todo";
        public List<Attempt> attempts = new ArrayList<>();
    }

    public static class Ledger {
        public String film = "";
        public long initializedAt;
        public String source = "";
        public List<Segment> segments = new ArrayList<>();
    }

    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT)
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    private final ProjectStore store;

    public RenderLedger(ProjectStore store) {
        this.store = store;
    }

    private Path file(String projectId) { return store.dir(projectId).resolve("render-ledger.json"); }

    public synchronized Ledger get(String projectId) throws Exception {
        Path f = file(projectId);
        return Files.exists(f) ? M.readValue(f.toFile(), Ledger.class) : null;
    }

    private void save(String projectId, Ledger l) throws Exception {
        ProjectStore.writeJson(M, file(projectId), l);
    }

    /** Lập (hoặc cập nhật) danh sách segment từ all-video-prompts.xlsx. Giữ kết quả đã ghi của segment có prompt không đổi. */
    public synchronized int init(Project p, Path xlsx) throws Exception {
        if (!Files.isRegularFile(xlsx)) throw new IllegalStateException("Không thấy " + xlsx);
        List<Segment> fresh = new ArrayList<>();
        DataFormatter fmt = new DataFormatter(Locale.ROOT);
        try (InputStream in = Files.newInputStream(xlsx); Workbook wb = new XSSFWorkbook(in)) {
            Sheet sh = wb.getSheetAt(0);
            Row head = sh.getRow(0);
            int cN = -1, cPrompt = -1, cRefs = -1, cSec = -1, cSum = -1;
            for (Cell c : head) {
                String h = fmt.formatCellValue(c).toLowerCase(Locale.ROOT);
                if (h.startsWith("stt")) cN = c.getColumnIndex();
                else if (h.contains("prompt")) cPrompt = c.getColumnIndex();
                else if (h.contains("reference")) cRefs = c.getColumnIndex();
                else if (h.contains("thời lượng") || h.contains("giây")) cSec = c.getColumnIndex();
                else if (h.contains("tóm tắt")) cSum = c.getColumnIndex();
            }
            if (cN < 0 || cPrompt < 0) throw new IllegalStateException("all-video-prompts.xlsx không có cột STT / prompt.");
            for (int i = 1; i <= sh.getLastRowNum(); i++) {
                Row r = sh.getRow(i);
                if (r == null) continue;
                String n = cell(fmt, r, cN);
                if (!n.matches("\\d+")) continue;
                Segment s = new Segment();
                s.n = Integer.parseInt(n);
                s.promptHash = sha(cell(fmt, r, cPrompt));
                // Omni: "ID1, ID2"; Seedance: một dòng mỗi ảnh "@Image 1 = CHAR-LUCAS"
                for (String id : cell(fmt, r, cRefs).split("[;,\\r\\n]+")) {
                    String v = id.replaceFirst("(?i)^\\s*@?image\\s*\\d+\\s*[=:]\\s*", "").strip();
                    if (!v.isBlank()) s.refs.add(v);
                }
                String sec = cell(fmt, r, cSec);
                s.seconds = sec.matches("\\d+") ? Integer.parseInt(sec) : 15;
                String sum = cell(fmt, r, cSum);
                s.summary = sum.length() > 220 ? sum.substring(0, 220) + "…" : sum;
                fresh.add(s);
            }
        }
        Ledger old = get(p.id);
        Map<Integer, Segment> prev = new LinkedHashMap<>();
        if (old != null) for (Segment s : old.segments) prev.put(s.n, s);
        for (Segment s : fresh) {
            Segment o = prev.get(s.n);
            if (o == null) continue;
            s.attempts = o.attempts;
            s.status = o.status;
            if (!o.promptHash.isBlank() && !o.promptHash.equals(s.promptHash) && !o.attempts.isEmpty()) {
                s.promptChanged = true;
                if (s.status.equals("ok")) s.status = "retry";
            }
        }
        Ledger l = new Ledger();
        l.film = p.film;
        l.initializedAt = System.currentTimeMillis();
        l.source = xlsx.toString();
        l.segments = fresh;
        save(p.id, l);
        return fresh.size();
    }

    /** Ghi một lần render của segment n. */
    public synchronized Ledger attempt(String projectId, int n, String result, String error, double credits, String note) throws Exception {
        Ledger l = require(projectId);
        Segment s = l.segments.stream().filter(x -> x.n == n).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Không có segment " + n));
        add(s, result, error, credits, note);
        save(projectId, l);
        return l;
    }

    private static final Pattern BULK = Pattern.compile("^\\s*(\\d+)(?:\\s*[-–]\\s*(\\d+))?\\s+(\\S+)\\s*(.*)$");
    private static final Pattern CREDITS = Pattern.compile("(?:^|\\s)(\\d+(?:[.,]\\d+)?)\\s*(?:cr|credit|credits)?\\s*$", Pattern.CASE_INSENSITIVE);

    /**
     * Dán nhiều dòng, mỗi dòng: "&lt;số&gt; [-&lt;số&gt;] &lt;kết quả&gt; [lỗi/ghi chú] [số credit]". Kết quả: ok · retry/lai/lại · refused/chan/chặn/loi/lỗi.
     * Ví dụ: "12 ok", "13-20 ok 20", "21 refused PROMINENT_PEOPLE", "22 retry mặt lệch 20". Trả về số dòng đã ghi và các dòng không hiểu.
     */
    public synchronized Map<String, Object> bulk(String projectId, String text) throws Exception {
        Ledger l = require(projectId);
        Map<Integer, Segment> byN = new TreeMap<>();
        for (Segment s : l.segments) byN.put(s.n, s);
        int ok = 0;
        List<String> bad = new ArrayList<>();
        for (String line : (text == null ? "" : text).split("\\r?\\n")) {
            if (line.isBlank()) continue;
            Matcher m = BULK.matcher(line);
            String res = m.matches() ? normResult(m.group(3)) : null;
            if (res == null) { bad.add(line.strip()); continue; }
            int a = Integer.parseInt(m.group(1)), b = m.group(2) == null ? a : Integer.parseInt(m.group(2));
            String rest = m.group(4).strip();
            double credits = 0;
            Matcher c = CREDITS.matcher(rest);
            if (c.find()) {
                credits = Double.parseDouble(c.group(1).replace(',', '.'));
                rest = rest.substring(0, c.start()).strip();
            }
            boolean any = false;
            for (int n = Math.min(a, b); n <= Math.max(a, b); n++) {
                Segment s = byN.get(n);
                if (s == null) continue;
                add(s, res, res.equals("ok") ? "" : errorCode(rest), credits, rest);
                any = true;
                ok++;
            }
            if (!any) bad.add(line.strip());
        }
        save(projectId, l);
        return Map.of("recorded", ok, "unparsed", bad);
    }

    private static void add(Segment s, String result, String error, double credits, String note) {
        String r = normResult(result);
        if (r == null) throw new IllegalArgumentException("Kết quả phải là ok / retry / refused.");
        Attempt a = new Attempt();
        a.ts = System.currentTimeMillis();
        a.result = r;
        a.error = error == null ? "" : error.strip();
        a.credits = Math.max(0, credits);
        a.note = note == null ? "" : note.strip();
        s.attempts.add(a);
        s.status = r.equals("ok") ? "ok" : r.equals("refused") ? "blocked" : "retry";
        if (r.equals("ok")) s.promptChanged = false;
    }

    static String normResult(String w) {
        String t = w == null ? "" : w.toLowerCase(Locale.ROOT).strip();
        return switch (t) {
            case "ok", "đạt", "dat", "xong", "done" -> "ok";
            case "retry", "lai", "lại", "renderlai", "fail", "hong", "hỏng" -> "retry";
            case "refused", "chan", "chặn", "loi", "lỗi", "blocked", "refuse" -> "refused";
            default -> null;
        };
    }

    /** Mã lỗi gọn từ ghi chú: chữ IN HOA_GẠCH_DƯỚI đầu tiên (vd. PROMINENT_PEOPLE_FILTER_FAILED), không thì 3 từ đầu. */
    static String errorCode(String note) {
        if (note == null || note.isBlank()) return "";
        Matcher m = Pattern.compile("\\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\\b|\\b[A-Z]{4,}\\b").matcher(note);
        if (m.find()) return m.group();
        String[] w = note.strip().split("\\s+");
        return String.join(" ", java.util.Arrays.copyOf(w, Math.min(3, w.length))).toLowerCase(Locale.ROOT);
    }

    /** Thống kê: trạng thái, số lần render, tỷ lệ render lại, lỗi theo mã, ảnh reference hay gặp lỗi, credit, giây đã xong. */
    public synchronized Map<String, Object> stats(String projectId, double creditUsd) throws Exception {
        Ledger l = get(projectId);
        Map<String, Object> m = new LinkedHashMap<>();
        if (l == null) { m.put("ready", false); return m; }
        int total = l.segments.size(), okSeg = 0, attempts = 0, okSeconds = 0, totalSeconds = 0, changed = 0;
        double credits = 0;
        Map<String, Integer> status = new TreeMap<>(), errors = new TreeMap<>();
        Map<String, int[]> refs = new TreeMap<>();
        for (Segment s : l.segments) {
            status.merge(s.status, 1, Integer::sum);
            totalSeconds += s.seconds;
            if (s.status.equals("ok")) { okSeg++; okSeconds += s.seconds; }
            if (s.promptChanged) changed++;
            for (Attempt a : s.attempts) {
                attempts++;
                credits += a.credits;
                if (!a.result.equals("ok")) {
                    if (!a.error.isBlank()) errors.merge(a.error, 1, Integer::sum);
                    for (String r : s.refs) refs.computeIfAbsent(r, k -> new int[2])[1]++;
                }
                for (String r : s.refs) refs.computeIfAbsent(r, k -> new int[2])[0]++;
            }
        }
        List<Map<String, Object>> refRows = new ArrayList<>();
        for (var e : refs.entrySet()) {
            if (e.getValue()[1] == 0) continue;
            refRows.add(Map.of("ref", e.getKey(), "attempts", e.getValue()[0], "failed", e.getValue()[1],
                    "failRate", e.getValue()[0] == 0 ? 0 : (double) e.getValue()[1] / e.getValue()[0]));
        }
        refRows.sort((a, b) -> Integer.compare((int) b.get("failed"), (int) a.get("failed")));
        m.put("ready", true);
        m.put("film", l.film);
        m.put("segments", total);
        m.put("status", status);
        m.put("okSegments", okSeg);
        m.put("attempts", attempts);
        // tỷ lệ render lại = số lần render thừa / số segment đã xong
        m.put("retryRate", okSeg == 0 ? null : (double) (attempts - okSeg) / okSeg);
        m.put("errors", errors);
        m.put("refs", refRows.size() > 30 ? refRows.subList(0, 30) : refRows);
        m.put("credits", credits);
        m.put("creditUsd", creditUsd);
        m.put("renderUsd", credits * creditUsd);
        m.put("okMinutes", okSeconds / 60.0);
        m.put("totalMinutes", totalSeconds / 60.0);
        m.put("promptChanged", changed);
        return m;
    }

    /**
     * Kiểm trước khi render: mỗi segment cần đủ ảnh reference (cột Reference IDs). Ảnh được tìm trong thư mục giao
     * "Ảnh tham chiếu" (mọi cấp con), tên file = ID (vd. Images/CHAR-LEO-1.jpg; chấp nhận cả "12. CHAR-LEO-1.png").
     * Không tốn token, không chặn — chỉ báo segment nào đã sẵn sàng render, ảnh nào còn thiếu và bao nhiêu segment chờ ảnh đó.
     */
    static List<String> csvCells(String line) {
        List<String> out = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        boolean q = false;
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (q) {
                if (ch == '"' && i + 1 < line.length() && line.charAt(i + 1) == '"') { cur.append('"'); i++; }
                else if (ch == '"') q = false;
                else cur.append(ch);
            } else if (ch == '"') q = true;
            else if (ch == ',') { out.add(cur.toString()); cur.setLength(0); }
            else cur.append(ch);
        }
        out.add(cur.toString());
        return out;
    }

    public Map<String, Object> readiness(String projectId, Path deliverDir) throws Exception {
        return readiness(projectId, deliverDir, null);
    }

    /** Ảnh camcheck loại (Seedance.sendBack) nằm ở "Ảnh tham chiếu/_loi" kèm &lt;ID&gt;.ly-do.txt: không tính là có. */
    static final String BAD_DIR = "_loi";
    /** Ảnh camcheck soi (góc quay, góc chính / phụ của bảng bối cảnh — engine src/camcheck.mjs). */
    private static final Pattern CHECKED_VIEW = Pattern.compile("(?i).+\\.((view|cam)-[0-9a-f]+|primary|secondary)$");

    /** Mã ảnh từ tên file ("3. @CHAR-A.png" → CHAR-A), giữ chữ hoa / thường như tên file; null nếu không phải ảnh. */
    private static String spelling(String fileName) {
        if (!fileName.matches("(?i).+\\.(jpe?g|png|webp)$")) return null;
        return fileName.replaceFirst("(?i)\\.(jpe?g|png|webp)$", "").replaceFirst("^\\s*\\d+\\.\\s*", "").replaceFirst("^@", "").strip();
    }

    private static String imageId(String fileName) {
        String s = spelling(fileName);
        return s == null ? null : s.toUpperCase(Locale.ROOT);
    }

    /** camChecks: work/camera-checks của phim Seedance (kết quả kiểm ảnh theo sha256), null với Omni. */
    public synchronized Map<String, Object> readiness(String projectId, Path deliverDir, Path camChecks) throws Exception {
        Map<String, Object> m = new LinkedHashMap<>();
        Ledger l = get(projectId);
        if (l == null || deliverDir == null) { m.put("ready", false); return m; }
        List<String> declared = new ArrayList<>();
        Path idList = deliverDir.resolve("reference-id-list.txt");
        if (Files.isRegularFile(idList))
            for (String line : Files.readAllLines(idList, StandardCharsets.UTF_8)) {
                String id = line.replaceFirst("^\\s*\\d+\\.\\s*", "").strip();
                if (!id.isEmpty()) declared.add(id);
            }
        Map<String, Path> have = new java.util.HashMap<>();
        Path imgRoot = deliverDir.resolve("Ảnh tham chiếu");
        if (Files.isDirectory(imgRoot))
            try (var walk = Files.walk(imgRoot)) {
                for (Path f : walk.filter(Files::isRegularFile).filter(f -> !imgRoot.relativize(f).startsWith(BAD_DIR)).toList()) {
                    String id = imageId(f.getFileName().toString());
                    if (id != null) have.put(id, f);
                }
            }
        // bộ biên kịch: ảnh đặt tên theo mã của biên kịch (LOC-BENNETT-MASTER-1) được tính cho mã giao tương ứng (LOC-3) theo BANG-DOI-MA.csv
        Path map = deliverDir.resolve(PipelineService.EXTRA_DIR).resolve("BANG-DOI-MA.csv"); // Tài liệu phụ/ (04/12/2026), bộ giao cũ: tầng ngoài
        if (!Files.isRegularFile(map)) map = deliverDir.resolve("BANG-DOI-MA.csv");
        if (Files.isRegularFile(map))
            for (String line : Files.readAllLines(map, StandardCharsets.UTF_8)) {
                List<String> c = csvCells(line.replace("﻿", ""));
                if (c.size() >= 4 && !c.get(3).isBlank() && have.containsKey(c.get(1).toUpperCase(Locale.ROOT))) have.put(c.get(3).strip().toUpperCase(Locale.ROOT), have.get(c.get(1).toUpperCase(Locale.ROOT)));
            }
        java.util.Set<String> unchecked = uncheckedViews(have, camChecks);
        Map<String, Integer> waiting = new TreeMap<>();
        int ready = 0, readyTodo = 0, readyUnchecked = 0;
        List<Map<String, Object>> blocked = new ArrayList<>();
        for (Segment s : l.segments) {
            List<String> miss = s.refs.stream().filter(r -> !have.containsKey(r.toUpperCase(Locale.ROOT))).toList();
            if (miss.isEmpty()) {
                ready++;
                if (s.refs.stream().anyMatch(r -> unchecked.contains(r.toUpperCase(Locale.ROOT)))) readyUnchecked++;
                if (!s.status.equals("ok")) readyTodo++;
            } else {
                for (String r : miss) waiting.merge(r, 1, Integer::sum);
                if (!s.status.equals("ok") && blocked.size() < 60) blocked.add(Map.of("n", s.n, "missing", miss));
            }
        }
        List<Map<String, Object>> missing = new ArrayList<>();
        for (var e : waiting.entrySet()) missing.add(Map.of("ref", e.getKey(), "segments", e.getValue()));
        missing.sort((a, b) -> Integer.compare((int) b.get("segments"), (int) a.get("segments")));
        long declaredHave = declared.stream().filter(d -> have.containsKey(d.toUpperCase(Locale.ROOT))).count();
        m.put("ready", true);
        m.put("imageDir", imgRoot.toString());
        m.put("declared", declared.size());
        m.put("declaredHave", declaredHave);
        m.put("readySegments", ready);
        m.put("readyNotRendered", readyTodo);
        m.put("segments", l.segments.size());
        m.put("missing", missing);
        m.put("blocked", blocked);
        // mã viết như trong prompt video (ảnh nhận tên file viết hoa hay thường đều được)
        Map<String, String> spelt = new java.util.HashMap<>();
        for (Segment s : l.segments) for (String r : s.refs) spelt.putIfAbsent(r.toUpperCase(Locale.ROOT), r);
        List<Map<String, Object>> bad = new ArrayList<>();
        for (var r : rejected(imgRoot.resolve(BAD_DIR), have.keySet())) bad.add(Map.of("ref", spelt.getOrDefault((String) r.get("ref"), (String) r.get("ref")), "reason", r.get("reason")));
        m.put("rejected", bad);
        // một ảnh bị loại chỉ hiện ở nhóm "cần tạo lại", không đếm thêm lần nữa ở nhóm thiếu
        missing.removeIf(x -> bad.stream().anyMatch(b -> b.get("ref").toString().equalsIgnoreCase(x.get("ref").toString())));
        m.put("unchecked", unchecked.stream().map(u -> spelt.getOrDefault(u, spelling(have.get(u).getFileName().toString()))).sorted().toList());
        m.put("readyUnchecked", readyUnchecked);
        return m;
    }

    /** Ảnh trong _loi chưa có ảnh mới thay: {ref, reason}. */
    static List<Map<String, Object>> rejected(Path badDir, java.util.Set<String> have) throws Exception {
        List<Map<String, Object>> out = new ArrayList<>();
        if (!Files.isDirectory(badDir)) return out;
        try (var ls = Files.list(badDir)) {
            for (Path f : ls.sorted().toList()) {
                String id = imageId(f.getFileName().toString());
                if (id == null || have.contains(id) || out.stream().anyMatch(x -> x.get("ref").equals(id))) continue;
                // Seedance.sendBack ghi lý do theo mã ảnh (không có số thứ tự / @ của tên file)
                Path why = badDir.resolve(spelling(f.getFileName().toString()) + ".ly-do.txt");
                out.add(Map.of("ref", id, "reason", Files.isRegularFile(why) ? Files.readString(why, StandardCharsets.UTF_8).strip() : ""));
            }
        }
        return out;
    }

    /**
     * Ảnh góc quay / góc chính / phụ chưa có kết quả camcheck cho đúng file này (sha256). Camcheck băm bản .png trong phim
     * (Seedance.syncImages đổi jpg/webp sang png), nên ảnh giao dạng jpg/webp chỉ so theo mã ảnh.
     */
    static java.util.Set<String> uncheckedViews(Map<String, Path> have, Path camChecks) throws Exception {
        java.util.Set<String> out = new java.util.TreeSet<>();
        if (camChecks == null) return out;
        java.util.Set<String> seen = new java.util.HashSet<>(), seenIds = new java.util.HashSet<>();
        if (Files.isDirectory(camChecks))
            try (var ls = Files.list(camChecks)) {
                for (Path f : ls.filter(x -> x.toString().endsWith(".json")).toList())
                    try {
                        for (var r : M.readTree(f.toFile())) {
                            String id = r.path("id").asText().toUpperCase(Locale.ROOT);
                            seen.add(id + "|" + r.path("sha256").asText());
                            seenIds.add(id);
                        }
                    } catch (Exception e) { /* tệp kết quả hỏng: coi như chưa kiểm */ }
            }
        for (var e : have.entrySet())
            if (CHECKED_VIEW.matcher(e.getKey()).matches()) {
                boolean png = e.getValue().getFileName().toString().toLowerCase(Locale.ROOT).endsWith(".png");
                if (png ? !seen.contains(e.getKey() + "|" + sha256(e.getValue())) : !seenIds.contains(e.getKey())) out.add(e.getKey());
            }
        return out;
    }

    /** sha256 theo (đường dẫn, thời gian sửa, cỡ): bấm "Kiểm lại" không đọc lại cả thư mục ảnh. */
    private static final Map<String, String> SHA_CACHE = new java.util.concurrent.ConcurrentHashMap<>();

    private static String sha256(Path f) throws Exception {
        String key = f.toAbsolutePath() + "|" + Files.getLastModifiedTime(f).toMillis() + "|" + Files.size(f);
        String hit = SHA_CACHE.get(key);
        if (hit != null) return hit;
        String sha = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(f)));
        if (SHA_CACHE.size() > 2000) SHA_CACHE.clear();
        SHA_CACHE.put(key, sha);
        return sha;
    }

    private Ledger require(String projectId) throws Exception {
        Ledger l = get(projectId);
        if (l == null) throw new IllegalStateException("Chưa có bảng render — cần chạy Omni xong (giao 6 file) trước.");
        return l;
    }

    private static String cell(DataFormatter fmt, Row r, int c) {
        if (c < 0) return "";
        Cell x = r.getCell(c);
        return x == null ? "" : fmt.formatCellValue(x).strip();
    }

    private static String sha(String s) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8))).substring(0, 16);
        } catch (Exception e) {
            return "";
        }
    }
}
