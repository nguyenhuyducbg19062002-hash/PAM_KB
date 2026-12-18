package studio.script;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Kịch bản có sẵn dạng "bộ biên kịch": 1 file Word (TẬP / CẢNH, thoại tiếng Anh, hành động tiếng Việt, mã @CHAR / @LOC)
 * + 1 file Excel danh mục (nhân vật, trang phục theo mã, địa điểm, vai phụ, phân bổ theo tập). Mẫu: TEARS CAN'T BUY BACK LOVE (26/11/2026).
 * Lớp này chỉ ĐỌC và RÁP bằng code (không gọi Claude): đọc Word/Excel ra cấu trúc, rồi ráp bản tiếng Anh (do KbImportService dịch)
 * thành `final script.md` + `characters.md` đúng định dạng engine Omni (tools/INPUT-FORMAT.md). Chữ thoại giữ nguyên từng ký tự.
 */
public final class KbSource {
    private KbSource() {}

    // ------------------------------------------------------------------ nhận diện nguồn

    /** Thư mục (hoặc 1 file trong thư mục) có đúng 1 .docx kịch bản và 1 .xlsx danh mục. */
    public record Files2(Path docx, Path xlsx) {}

    public static Files2 find(Path path) throws Exception {
        if (path == null) return null;
        Path dir = Files.isRegularFile(path) ? path.getParent() : path;
        if (dir == null || !Files.isDirectory(dir)) return null;
        List<Path> docx = new ArrayList<>(), xlsx = new ArrayList<>();
        try (var s = Files.list(dir)) {
            for (Path f : s.filter(Files::isRegularFile).toList()) {
                String n = f.getFileName().toString().toLowerCase(Locale.ROOT);
                if (n.startsWith("~$")) continue; // file khóa của Office
                if (n.endsWith(".docx")) docx.add(f);
                else if (n.endsWith(".xlsx")) xlsx.add(f);
            }
        }
        if (docx.isEmpty() || xlsx.isEmpty()) return null;
        if (Files.isRegularFile(path)) {
            String n = path.getFileName().toString().toLowerCase(Locale.ROOT);
            if (n.endsWith(".docx")) docx = List.of(path);
            if (n.endsWith(".xlsx")) xlsx = List.of(path);
        }
        if (docx.size() > 1 || xlsx.size() > 1)
            throw new IllegalArgumentException("Thư mục " + dir + " có " + docx.size() + " file .docx và " + xlsx.size()
                    + " file .xlsx — cần đúng 1 file kịch bản Word và 1 file danh mục Excel.");
        return new Files2(docx.get(0), xlsx.get(0));
    }

    // ------------------------------------------------------------------ Excel danh mục

    public record Person(String name, String code, String age, String gender, String look, String wear, String role, String range, String note) {}
    public record Wear(String name, String code, String root, String wardrobe, String scenes, String status) {}
    public record Loc(String code, String name, String cluster, String detail, String light, String scenes, String status) {}
    public record Extra(String name, String code, String scenes, String info, String kind) {}
    public record EpAlloc(int ep, String title, String duration, List<String> chars, List<String> locs, String note) {}
    public record Catalog(List<Person> people, List<Wear> wears, List<Loc> locs, List<Extra> extras, List<EpAlloc> eps) {
        /** mã gốc (CHAR-MAYA-1) của một mã dùng (CHAR-MAYA-2). */
        public String rootCode(String code) {
            for (Wear w : wears) if (w.code().equals(code)) return w.root();
            return code;
        }
        /**
         * id nhân vật của engine (CHAR-MAYA) cho một mã bất kỳ của người đó. Mỗi mã gốc khác nhau là một người khác nhau:
         * CHAR-COURT-GUARD-1 (nam) và CHAR-COURT-GUARD-2 (nữ) → CHAR-COURT-GUARD và CHAR-COURT-GUARD-B
         * (ảnh giao vẫn mang đúng mã biên kịch: KbCodes ghim ảnh gốc của mỗi người vào mã gốc của họ).
         */
        public String engineId(String code) {
            String root = rootCode(code);
            Map<String, String> ids = new LinkedHashMap<>();
            Set<String> used = new LinkedHashSet<>();
            for (Wear w : wears) {
                if (ids.containsKey(w.root())) continue;
                String base = w.root().replaceAll("-\\d+$", "");
                // mẫu 7: bản khác tuổi (Leonard 22 tuổi, Jasmine 10 tuổi) → CHAR-LEONARD-YOUNG / CHAR-JASMINE-CHILD: distinctAgeVariants đặt tên riêng
                for (Wear r : wears)
                    if (r.code().equals(w.root())) {
                        Matcher ak = AGE_KIND.matcher(r.status());
                        if (ak.find()) base += "-" + ak.group(1);
                        break;
                    }
                String id = base;
                for (char c = 'B'; used.contains(id); c++) id = base + "-" + c;
                used.add(id);
                ids.put(w.root(), id);
            }
            return ids.getOrDefault(root, root.replaceAll("-\\d+$", ""));
        }
        public Person person(String rootCode) {
            for (Person p : people) if (p.code().equals(rootCode)) return p;
            return null;
        }
        public Set<String> allCharCodes() {
            Set<String> s = new LinkedHashSet<>();
            for (Wear w : wears) s.add(w.code());
            for (Person p : people) s.add(p.code());
            return s;
        }
        public Loc loc(String code) {
            for (Loc l : locs) if (l.code().equals(code)) return l;
            return null;
        }
        public EpAlloc ep(int n) {
            for (EpAlloc e : eps) if (e.ep() == n) return e;
            return null;
        }
    }

    private static final Pattern CODE = Pattern.compile("@?((?:CHAR|LOC)-[A-Z0-9]+(?:-[A-Z0-9]+)*)");

    static List<String> codes(String s) {
        List<String> out = new ArrayList<>();
        Matcher m = CODE.matcher(s == null ? "" : s);
        while (m.find()) if (!out.contains(m.group(1))) out.add(m.group(1));
        return out;
    }

    private static String join(String... parts) {
        return String.join(" — ", java.util.Arrays.stream(parts).filter(x -> x != null && !x.isBlank()).map(String::strip).toList());
    }

    /** mẫu 8: "Mã gốc: @X | Nhận diện: … | Trang phục / phụ kiện: …" → "Gốc: @X\n…\n…" (khuôn mẫu 6); mô tả khác giữ nguyên */
    static String barDesc(String desc) {
        if (desc == null || !desc.contains("|") || !desc.matches("(?is).*Nhận diện\\s*:.*")) return desc;
        List<String> out = new ArrayList<>();
        for (String part : desc.split("\\s*\\|\\s*")) {
            String p = part.strip();
            if (p.isEmpty()) continue;
            if (p.matches("(?is)^Mã gốc\\s*:.*")) p = "Gốc: " + p.replaceFirst("(?is)^Mã gốc\\s*:\\s*", "");
            else p = p.replaceFirst("(?is)^(?:Nhận diện|Trang phục(?:\\s*/\\s*phụ kiện)?)\\s*:\\s*", "");
            out.add(p);
        }
        return String.join("\n", out);
    }

    private static String code1(String s) {
        List<String> c = codes(s);
        return c.isEmpty() ? "" : c.get(0);
    }

    public static Catalog readCatalog(Path xlsx) throws Exception {
        List<Person> people = new ArrayList<>();
        List<Wear> wears = new ArrayList<>();
        List<Loc> locs = new ArrayList<>();
        List<Extra> extras = new ArrayList<>();
        List<EpAlloc> eps = new ArrayList<>();
        Map<String, String> inherit = new LinkedHashMap<>(); // mẫu 2: mã → mã kế thừa
        Map<Integer, Set<String>> sceneChars = new java.util.TreeMap<>(), sceneLocs = new java.util.TreeMap<>();
        Map<Integer, List<String>> sceneNotes = new LinkedHashMap<>();
        DataFormatter fmt = new DataFormatter();
        try (InputStream in = Files.newInputStream(xlsx); Workbook wb = new XSSFWorkbook(in)) {
            if (wb.getSheet("CHAR_MASTER") != null && wb.getSheet("LOC_MASTER") != null) return readForm3(wb, xlsx);
            if (wb.getSheet("TONG_QUAN") != null && wb.getSheet("SCENE_MAP") != null) return readForm3Register(wb, xlsx);
            for (Sheet sh : wb) {
                // dòng tiêu đề cột = dòng đầu tiên có ít nhất 3 ô chữ và chứa "mã" / "tập"
                int head = -1;
                Map<String, Integer> col = new LinkedHashMap<>();
                for (int r = 0; r <= Math.min(sh.getLastRowNum(), 10) && head < 0; r++) {
                    Row row = sh.getRow(r);
                    if (row == null) continue;
                    Map<String, Integer> c = new LinkedHashMap<>();
                    for (Cell cell : row) {
                        String t = norm(fmt.formatCellValue(cell));
                        if (!t.isEmpty()) c.put(t, cell.getColumnIndex());
                    }
                    if (c.size() >= 3 && c.keySet().stream().anyMatch(k -> k.startsWith("MA ") || k.equals("TAP"))) {
                        head = r;
                        col = c;
                    }
                }
                if (head < 0) continue;
                final Map<String, Integer> C = col;
                for (int r = head + 1; r <= sh.getLastRowNum(); r++) {
                    Row row = sh.getRow(r);
                    if (row == null) continue;
                    java.util.function.Function<String, String> v = key -> {
                        for (var e : C.entrySet()) if (e.getKey().startsWith(key)) {
                            Cell cell = row.getCell(e.getValue());
                            return cell == null ? "" : fmt.formatCellValue(cell).strip();
                        }
                        return "";
                    };
                    if (C.containsKey("MA NHAN VAT") && C.containsKey("MA KE THUA")) { // mẫu 2: 01 Nhân vật & tạo hình (mỗi dòng một mã, có mã kế thừa)
                        String raw = v.apply("MA NHAN VAT").strip();
                        String code = code1(raw);
                        if (code.isEmpty()) {
                            if (raw.matches("(?i)EXTRAS?-\\S+") && !v.apply("TEN / NHOM").isEmpty())
                                extras.add(new Extra(v.apply("TEN / NHOM"), raw.toUpperCase(Locale.ROOT), v.apply("TAP/CANH"),
                                        join(v.apply("VAI TRO"), v.apply("NGOAI HINH"), v.apply("TRANG PHUC")), ""));
                            continue;
                        }
                        if (people.stream().anyMatch(x -> x.code().equals(code))) continue;
                        people.add(new Person(v.apply("TEN / NHOM"), code, v.apply("TUOI"), "", v.apply("NGOAI HINH"), v.apply("TRANG PHUC"),
                                v.apply("VAI TRO"), v.apply("TAP/CANH"), join(v.apply("CHIEU CAO"), v.apply("NGUON"))));
                        inherit.put(code, code1(v.apply("MA KE THUA")));
                    } else if (C.containsKey("MA NHAN VAT") && C.keySet().stream().anyMatch(k -> k.startsWith("TRANG PHUC"))) {
                        // mẫu 3 (IDEA01 03/12/2026): sheet NHÂN VẬT, mỗi dòng một mã (CHAR-GRACE-1 … -7, CHAR-GRACE-YOUNG-1), không có cột mã kế thừa:
                        // mã gốc của CHAR-X-n là CHAR-X-1 khi có dòng đó; biến thể tuổi (YOUNG / PAST / CHILD) là một người riêng (khác tuổi, ảnh gốc riêng)
                        String code = code1(v.apply("MA NHAN VAT"));
                        if (code.isEmpty() || people.stream().anyMatch(x -> x.code().equals(code))) continue;
                        people.add(new Person(v.apply("NHAN VAT"), code, v.apply("TUOI"), v.apply("GIOI TINH"),
                                join(v.apply("MAU DA"), v.apply("TOC"), v.apply("KHUON MAT"), v.apply("VOC DANG"), v.apply("CHIEU CAO")),
                                v.apply("TRANG PHUC"), v.apply("GHI CHU / PHAN BIET"), v.apply("TAP XUAT HIEN"), join(v.apply("GHI CHU KHOA"), v.apply("MUC DO XAC NHAN"))));
                        String root = code.replaceAll("-\\d+$", "-1");
                        inherit.put(code, root.equals(code) ? "" : root);
                    } else if (C.containsKey("MA LOC")) { // mẫu 2: 03 Địa điểm & biến thể (mẫu 3: cột ĐỊA ĐIỂM, MÔ TẢ / KHÓA BỐI CẢNH, TẬP XUẤT HIỆN)
                        String code = code1(v.apply("MA LOC"));
                        if (code.isEmpty() || locs.stream().anyMatch(x -> x.code().equals(code))) continue;
                        String name = v.apply("TEN DIA DIEM").isEmpty() ? v.apply("DIA DIEM") : v.apply("TEN DIA DIEM");
                        String at = v.apply("TAP/CANH").isEmpty() ? v.apply("TAP XUAT HIEN") : v.apply("TAP/CANH");
                        String detail = join(v.apply("THIET KE GOC"), v.apply("BIEN THE"), v.apply("MO TA"), v.apply("LUU Y"));
                        locs.add(new Loc(code, name, "", detail, "", at, ""));
                        // mẫu 3: kịch bản còn dùng mã tạm mà dòng này ghi là cùng bối cảnh ("ĐỀ XUẤT đổi LOC-NEW-01 thành LOC-16",
                        // "bản sửa EP07–08 ghi LOC-NEW-02"): mã tạm là một tên khác của bối cảnh này, không thì bước ghép dừng ở "mã địa điểm lạ"
                        for (String alias : codes(v.apply("LUU Y")))
                            if (alias.contains("-NEW") && !alias.equals(code) && locs.stream().noneMatch(x -> x.code().equals(alias)))
                                locs.add(new Loc(alias, name, "", join(detail, "mã tạm trong kịch bản, cùng bối cảnh với " + code), "", at, ""));
                    } else if (C.containsKey("ID CANH") && C.containsKey("TAP")) { // mẫu 2: 04 Breakdown cảnh → phân bổ theo tập
                        String t = v.apply("TAP");
                        if (!t.matches("\\d+")) continue;
                        int n = Integer.parseInt(t);
                        sceneChars.computeIfAbsent(n, k -> new LinkedHashSet<>()).addAll(codes(v.apply("NHAN VAT")));
                        sceneLocs.computeIfAbsent(n, k -> new LinkedHashSet<>()).addAll(codes(v.apply("DIA DIEM")));
                        String note = v.apply("GHI CHU");
                        if (!note.isEmpty()) sceneNotes.computeIfAbsent(n, k -> new ArrayList<>()).add("Cảnh " + v.apply("CANH") + ": " + note);
                    } else if (C.containsKey("MA SU DUNG")) { // 02 Trang phục
                        String code = code1(v.apply("MA SU DUNG"));
                        if (code.isEmpty() || wears.stream().anyMatch(w -> w.code().equals(code))) continue;
                        String root = code1(v.apply("MA NHAN DIEN GOC"));
                        wears.add(new Wear(v.apply("NHAN VAT"), code, root.isEmpty() ? code : root, v.apply("TRANG PHUC"), v.apply("TAP & CANH"), v.apply("TRANG THAI")));
                    } else if (C.containsKey("MA NHAN VAT GOC")) { // 01 Nhân vật
                        String code = code1(v.apply("MA NHAN VAT GOC"));
                        if (code.isEmpty()) continue;
                        people.add(new Person(v.apply("TEN NHAN VAT"), code, v.apply("TUOI"), v.apply("GIOI TINH"), v.apply("NGOAI HINH"),
                                v.apply("TRANG PHUC"), v.apply("VAI TRO"), v.apply("PHAM VI"), v.apply("LUU Y")));
                    } else if (C.containsKey("MA DIA DIEM")) { // 03 Địa điểm
                        String code = code1(v.apply("MA DIA DIEM"));
                        if (code.isEmpty()) continue;
                        locs.add(new Loc(code, v.apply("TEN BOI CANH"), v.apply("CUM DIA DIEM"), v.apply("CHI TIET"), v.apply("THOI DIEM"),
                                v.apply("TAP / CANH"), v.apply("TRANG THAI")));
                    } else if (C.containsKey("VAI PHU") && C.containsKey("MA")) { // mẫu 3: VAI PHỤ & QUẦN CHÚNG
                        String name = v.apply("VAI PHU");
                        if (name.isEmpty()) continue;
                        extras.add(new Extra(name, String.join(" / ", codes(v.apply("MA"))), v.apply("TAP"),
                                join(v.apply("TRANG PHUC"), v.apply("VI TRI"), v.apply("NGOAI HINH"), v.apply("UU TIEN")), v.apply("CACH XUAT HIEN")));
                    } else if (C.keySet().stream().anyMatch(k -> k.startsWith("TEN / NHOM"))) { // 04 Vai phụ
                        String name = v.apply("TEN / NHOM");
                        if (name.isEmpty()) continue;
                        extras.add(new Extra(name, String.join(" / ", codes(v.apply("MA DE XUAT"))), v.apply("TAP / CANH"), v.apply("THONG TIN"), v.apply("HINH / THOAI")));
                    } else if (C.containsKey("TAP")) { // 05 Phân bổ theo tập (mẫu 3: "TẬP 01", TIÊU ĐỀ TẬP, LOC TỪ KỊCH BẢN)
                        String t = v.apply("TAP").replaceAll("(?i)^\\s*(?:TẬP|TAP|EPISODE|EP)\\s*", "").strip();
                        if (!t.matches("\\d+")) continue;
                        List<String> lc = new ArrayList<>(codes(v.apply("MA DIA DIEM")));
                        for (String c : codes(v.apply("LOC"))) if (!lc.contains(c)) lc.add(c);
                        eps.add(new EpAlloc(Integer.parseInt(t), v.apply("TEN TAP").isEmpty() ? v.apply("TIEU DE TAP") : v.apply("TEN TAP"), v.apply("THOI LUONG"),
                                codes(v.apply("MA NHAN VAT")), lc, v.apply("GHI CHU")));
                    }
                }
            }
        }
        // mẫu 2: mỗi mã là một biến thể tạo hình; mã gốc = đi ngược chuỗi "mã kế thừa" tới mã không kế thừa ai
        for (Person p : people) {
            if (!inherit.containsKey(p.code())) continue;
            String root = p.code();
            Set<String> seen = new LinkedHashSet<>();
            while (seen.add(root) && !inherit.getOrDefault(root, "").isEmpty() && inherit.containsKey(inherit.get(root))) root = inherit.get(root);
            wears.add(new Wear(p.name(), p.code(), root, p.wear(), p.range(), root.equals(p.code()) ? "Mã gốc" : "Biến thể của " + inherit.get(p.code())));
        }
        for (var e : sceneChars.entrySet())
            if (eps.stream().noneMatch(x -> x.ep() == e.getKey()))
                eps.add(new EpAlloc(e.getKey(), "", "", new ArrayList<>(e.getValue()), new ArrayList<>(sceneLocs.getOrDefault(e.getKey(), Set.of())),
                        String.join(" · ", sceneNotes.getOrDefault(e.getKey(), List.of()))));
        // người không có dòng trang phục: mã gốc = chính nó
        for (Person p : people)
            if (wears.stream().noneMatch(w -> w.code().equals(p.code())))
                wears.add(new Wear(p.name(), p.code(), p.code(), p.wear(), p.range(), "Mã gốc"));
        if (people.isEmpty()) throw new IllegalArgumentException(xlsx.getFileName() + ": không thấy sheet nhân vật (cột “Mã nhân vật gốc”).");
        if (locs.isEmpty()) throw new IllegalArgumentException(xlsx.getFileName() + ": không thấy sheet địa điểm (cột “Mã địa điểm”).");
        return new Catalog(people, wears, locs, extras, eps);
    }

    /** các dòng (sau dòng tiêu đề cột) của một sheet, mỗi dòng là map tiêu đề cột (đã norm) → chữ */
    private static List<Map<String, String>> rows(Sheet sh, DataFormatter fmt) {
        List<Map<String, String>> out = new ArrayList<>();
        if (sh == null) return out;
        Row head = sh.getRow(sh.getFirstRowNum());
        if (head == null) return out;
        Map<Integer, String> col = new LinkedHashMap<>();
        for (Cell c : head) { String t = norm(fmt.formatCellValue(c)); if (!t.isEmpty()) col.put(c.getColumnIndex(), t); }
        for (int r = sh.getFirstRowNum() + 1; r <= sh.getLastRowNum(); r++) {
            Row row = sh.getRow(r);
            if (row == null) continue;
            Map<String, String> m = new LinkedHashMap<>();
            for (var e : col.entrySet()) { Cell c = row.getCell(e.getKey()); m.put(e.getValue(), c == null ? "" : fmt.formatCellValue(c).strip()); }
            if (m.values().stream().anyMatch(x -> !x.isEmpty())) out.add(m);
        }
        return out;
    }

    /** chữ của cột đầu tiên có tiêu đề (đã norm) bắt đầu bằng key */
    private static String col(Map<String, String> row, String key) {
        for (var e : row.entrySet()) if (e.getKey().startsWith(key)) return e.getValue();
        return "";
    }

    private static final Pattern FORM3_NAME = Pattern.compile("^([^/\\n]+?)\\s*/\\s*([^\\n]*?)\\s*(?:\\n|$)(?:.*?Chiều cao:\\s*(.+))?", Pattern.DOTALL);

    /**
     * Mẫu 4 "FORM 3" (THE SECOND FACE, 07/12/2026): sheet CHAR_MASTER (mỗi dòng một mã: Mã nhân vật / extras, Mã gốc nhận diện, Loại CHAR|EXTRAS,
     * "Tên / tuổi / chiều cao", Nhận diện cố định, Trang phục / phụ kiện master, Xuất hiện), LOC_MASTER (Mã, "Tên / INT–EXT", Kiến trúc, Biến thể / thời điểm,
     * Xuất hiện), EPISODE_MAP (Tập EP01, Tên tập EN, Thời lượng mục tiêu, Mã CHAR/EXTRAS, Mã LOC). Các sheet khác (TRANG_PHUC theo cảnh, ASSET_USE, SCENE_MAP…)
     * lặp lại các mã này theo cảnh và không được đọc thành người / địa điểm (bản cũ đọc TRANG_PHUC / ASSET_USE: địa điểm thành "người" LOC, LOC-B…).
     * Người = mã gốc nhận diện + tên: Evelyn (em song sinh) ghi mã gốc @CHAR-ELENA-1 vì cùng gương mặt, nhưng là người khác (mã gốc riêng CHAR-EVELYN-1).
     */
    static Catalog readForm3(Workbook wb, Path xlsx) {
        DataFormatter fmt = new DataFormatter();
        List<Person> people = new ArrayList<>();
        List<Wear> wears = new ArrayList<>();
        List<Loc> locs = new ArrayList<>();
        List<Extra> extras = new ArrayList<>();
        List<EpAlloc> eps = new ArrayList<>();
        Map<String, String> rootOf = new LinkedHashMap<>(); // mã gốc nhận diện + tên → mã gốc của người
        for (Map<String, String> r : rows(wb.getSheet("CHAR_MASTER"), fmt)) {
            String raw = col(r, "MA NHAN VAT").replace("@", "").strip();
            String kind = norm(col(r, "LOAI"));
            String nameCell = col(r, "TEN / TUOI");
            String name = nameCell, age = "", height = "";
            Matcher m = FORM3_NAME.matcher(nameCell);
            if (m.find()) {
                name = m.group(1).strip();
                age = m.group(2).strip().matches("\\d{1,3}") ? m.group(2).strip() : "";
                height = m.group(3) == null ? "" : m.group(3).strip();
            }
            if (height.matches("(?i)chưa khóa")) height = "";
            String look = col(r, "NHAN DIEN"), wear = col(r, "TRANG PHUC"), range = col(r, "XUAT HIEN");
            if (kind.startsWith("EXTRAS") || raw.toUpperCase(Locale.ROOT).startsWith("EXTRAS")) {
                if (!name.isBlank()) extras.add(new Extra(name, raw.toUpperCase(Locale.ROOT), range, join(look, wear), ""));
                continue;
            }
            String code = code1(raw);
            if (code.isEmpty() || people.stream().anyMatch(x -> x.code().equals(code))) continue;
            String idRoot = code1(col(r, "MA GOC"));
            String key = (idRoot.isEmpty() ? code : idRoot) + "|" + norm(name);
            String root = rootOf.computeIfAbsent(key, k -> code);
            String sameFace = !idRoot.isEmpty() && !idRoot.equals(root) && !idRoot.equals(code)
                    ? "cùng gương mặt / nhận diện với mã " + idRoot + " (người khác, mã gốc riêng " + root + ")" : "";
            people.add(new Person(name, code, age, "", join(look, height.isEmpty() ? "" : "Chiều cao: " + height, sameFace), wear, "", range,
                    join(col(r, "TRANG THAI REFERENCE"), col(r, "NGUON"))));
            wears.add(new Wear(name, code, root, wear, range, root.equals(code) ? "Mã gốc" : "Biến thể của " + root));
        }
        for (Map<String, String> r : rows(wb.getSheet("LOC_MASTER"), fmt)) {
            String code = code1(col(r, "MA"));
            if (code.isEmpty() || locs.stream().anyMatch(x -> x.code().equals(code))) continue;
            locs.add(new Loc(code, col(r, "TEN"), "", col(r, "KIEN TRUC"), col(r, "BIEN THE"), col(r, "XUAT HIEN"), col(r, "TRANG THAI")));
        }
        for (Map<String, String> r : rows(wb.getSheet("EPISODE_MAP"), fmt)) {
            String t = col(r, "TAP").replaceAll("(?i)^\\s*(?:TẬP|TAP|EPISODE|EP)\\s*", "").strip();
            if (!t.matches("\\d+")) continue;
            eps.add(new EpAlloc(Integer.parseInt(t), col(r, "TEN TAP"), col(r, "THOI LUONG"), codes(col(r, "MA CHAR")), codes(col(r, "MA LOC")), col(r, "GHI CHU")));
        }
        if (people.isEmpty()) throw new IllegalArgumentException(xlsx.getFileName() + ": sheet CHAR_MASTER không có dòng nhân vật (cột “Mã nhân vật / extras”).");
        if (locs.isEmpty()) throw new IllegalArgumentException(xlsx.getFileName() + ": sheet LOC_MASTER không có dòng địa điểm (cột “Mã”).");
        return new Catalog(people, wears, locs, extras, eps);
    }

    /** các dòng của một sheet mà dòng tiêu đề cột không phải dòng đầu (có dòng tên bảng / ghi chú phía trên): tiêu đề = dòng đầu trong 12 dòng có đủ các cột cần (đã norm) */
    private static List<Map<String, String>> rowsUnder(Sheet sh, DataFormatter fmt, String... need) {
        List<Map<String, String>> out = new ArrayList<>();
        if (sh == null) return out;
        Map<Integer, String> col = null;
        int head = -1;
        for (int r = sh.getFirstRowNum(); r <= Math.min(sh.getLastRowNum(), sh.getFirstRowNum() + 12) && col == null; r++) {
            Row row = sh.getRow(r);
            if (row == null) continue;
            Map<Integer, String> c = new LinkedHashMap<>();
            for (Cell cell : row) { String t = norm(fmt.formatCellValue(cell)); if (!t.isEmpty()) c.put(cell.getColumnIndex(), t); }
            if (java.util.Arrays.stream(need).allMatch(c::containsValue)) { col = c; head = r; }
        }
        if (col == null) return out;
        for (int r = head + 1; r <= sh.getLastRowNum(); r++) {
            Row row = sh.getRow(r);
            if (row == null) continue;
            Map<String, String> m = new LinkedHashMap<>();
            for (var e : col.entrySet()) { Cell c = row.getCell(e.getKey()); m.put(e.getValue(), c == null ? "" : fmt.formatCellValue(c).strip()); }
            if (m.values().stream().anyMatch(x -> !x.isEmpty())) out.add(m);
        }
        return out;
    }

    private static final Pattern REG_WHO = Pattern.compile("^(nam|nữ)\\s+(\\d{1,3})$", Pattern.CASE_INSENSITIVE);
    private static final Pattern REG_HEIGHT = Pattern.compile("^\\d\\s*m\\s*\\d{2}$|^\\d[.,]\\d{2}\\s*m$", Pattern.CASE_INSENSITIVE);
    private static final Pattern REG_PAREN = Pattern.compile("^(.+?)\\s*\\((\\d{1,3})(?:\\s*(?:→|->|–|-)\\s*(\\d{1,3}))?\\)\\s*$");
    private static final Pattern AGE_VI = Pattern.compile("(\\d{1,3})\\s*tuổi", Pattern.CASE_INSENSITIVE);
    /** trạng thái của mã là bản khác tuổi (người riêng) — engineId đặt id CHAR-X-YOUNG / CHAR-X-CHILD */
    static final String AGE_TAG = "Tuổi khác";
    private static final Pattern AGE_KIND = Pattern.compile("^" + AGE_TAG + " \\((CHILD|YOUNG)\\)");

    static int firstInt(String s) {
        Matcher m = Pattern.compile("\\d{1,3}").matcher(s == null ? "" : s);
        return m.find() ? Integer.parseInt(m.group()) : -1;
    }

    /** "EVELYN CARTER" → "Evelyn Carter" (chữ thường giữ nguyên) */
    static String titled(String s) {
        if (!upper(s)) return s;
        StringBuilder b = new StringBuilder();
        for (String w : s.toLowerCase(Locale.ROOT).split(" ")) {
            if (b.length() > 0) b.append(' ');
            b.append(w.isEmpty() ? w : Character.toUpperCase(w.charAt(0)) + w.substring(1));
        }
        return b.toString();
    }

    /**
     * Mẫu 5 "FORM 3 / register" (THE PRICE OF A FREE LUNCH, 07/12/2026): sheet TONG_QUAN (danh mục mọi mã, tiêu đề cột ở dòng 4: ID, Loại CHAR|EXTRAS|LOC|PROP|VIDEO,
     * "Tên / nhãn gốc" = "Loretta Washington, nữ 52, 1m65" hoặc vai không tên "nữ 40, 1m65, tóc nâu búi", "Mô tả / quy định" = nhận diện, xuống dòng, trang phục
     * (biến thể: "Giữ nhận diện @CHAR-LORETTA-1" rồi trang phục), "Cảnh theo metadata") và SCENE_MAP (Episode, Scene ID, CHAR, LOC… theo cảnh → phân bổ theo tập).
     * PROP / VIDEO không phải người hay địa điểm: bỏ qua như mẫu 4.
     */
    static Catalog readForm3Register(Workbook wb, Path xlsx) {
        DataFormatter fmt = new DataFormatter();
        List<Person> people = new ArrayList<>();
        List<Wear> wears = new ArrayList<>();
        List<Loc> locs = new ArrayList<>();
        List<Extra> extras = new ArrayList<>();
        List<EpAlloc> eps = new ArrayList<>();
        for (Map<String, String> r : rowsUnder(wb.getSheet("TONG_QUAN"), fmt, "ID", "LOAI")) {
            String raw = col(r, "ID").replace("@", "").strip();
            String kind = norm(col(r, "LOAI"));
            String label = col(r, "TEN"), desc = col(r, "MO TA"), range = col(r, "CANH THEO"), status = col(r, "TRANG THAI");
            // mẫu 8 (IDEA_11_12_01 SECRET BRIDE, 15/12/2026): mô tả một dòng "Mã gốc: @CHAR-VICTORIA-1 | Nhận diện: … | Trang phục / phụ kiện: …".
            // Bản cũ không thấy "Mã gốc" → 48 mã thành 48 người: danh mục tiếng Anh bị cắt + 48 lỗi "wardrobe code … does not belong to this person".
            if (kind.equals("CHAR")) desc = barDesc(desc);
            if (kind.equals("EXTRAS")) {
                if (!label.isBlank()) extras.add(new Extra(label, raw.toUpperCase(Locale.ROOT), range, desc.replaceAll("\\s*\\n\\s*", " — "), ""));
                continue;
            }
            if (kind.equals("LOC")) {
                String code = code1(raw);
                if (code.isEmpty() || locs.stream().anyMatch(x -> x.code().equals(code))) continue;
                String name = label.replaceFirst("\\s*/\\s*(?:INT|EXT|INT/EXT|EXT/INT)\\.?\\s*$", "").strip();
                locs.add(new Loc(code, name, "", desc.replaceAll("\\s*\\n\\s*", " — "), "", range, status));
                continue;
            }
            if (!kind.equals("CHAR")) continue;
            String code = code1(raw);
            if (code.isEmpty() || people.stream().anyMatch(x -> x.code().equals(code))) continue;
            // "Loretta Washington, nữ 52, 1m65": tên, giới + tuổi, chiều cao; vai không tên bắt đầu ngay bằng "nam 45" / "nữ 40"
            String name = "", age = "", gender = "", height = "";
            List<String> rest = new ArrayList<>();
            // mẫu 7 (IDEA_01_10_12, 14/12/2026): "DENISE CARTER (38 → 43)", "LORRAINE CARTER / HAYES (42)" — tên rồi tuổi trong ngoặc
            Matcher pa = REG_PAREN.matcher(label);
            if (label.contains("•")) {
                // mẫu 8: "Victoria Hale • 44 • 1,69 m", "Vệ sĩ A & B • 32–38 • 1,85–1,90 m", "Viên chức/chủ lễ • 45 • 1,68 m"
                String[] parts = label.split("\\s*•\\s*");
                name = parts[0].strip();
                for (int k = 1; k < parts.length; k++) {
                    String q = parts[k].strip();
                    if (q.matches("\\d{1,3}(?:\\s*[–-]\\s*\\d{1,3})?") && age.isEmpty()) age = q.replaceAll("\\s+", "");
                    else if (REG_HEIGHT.matcher(q).matches() && height.isEmpty()) height = q;
                    else if (!q.isEmpty()) rest.add(q);
                }
                if (!rest.isEmpty()) height = join(height, String.join(", ", rest));
                rest.clear();
            } else
            if (pa.matches()) {
                name = titled(pa.group(1).strip());
                age = pa.group(2) + (pa.group(3) == null ? "" : " → " + pa.group(3));
            } else
            if (label.contains("/") && !label.contains(",")) {
                // mẫu 6 (IDEA_01_09_12): "Evelyn Wren / Marlowe / 36; 1m72", "Thomas Wren / 25", "MC / Chưa nêu", "Khách hàng hùa / Trung niên"
                String[] parts = label.split("\\s*/\\s*");
                for (int k = 0; k < parts.length; k++)
                    for (String q0 : parts[k].split("\\s*;\\s*")) {
                        String q = q0.strip();
                        if (q.matches("\\d{1,3}") && age.isEmpty()) age = q;
                        // mẫu 9 (IDEA_12_12_01): "Grace / 43 tuổi (mốc gốc)", "Esi / 14 → 15 → 17 tuổi (mốc gốc)"
                        else if (q.matches("(?i)^\\d{1,3}(?:\\s*→\\s*\\d{1,3})*\\s*tuổi\\b.*") && age.isEmpty())
                            age = q.replaceFirst("(?i)\\s*tuổi\\b.*$", "").replaceAll("\\s+", " ");
                        else if (REG_HEIGHT.matcher(q).matches() && height.isEmpty()) height = q;
                        else if (k == 0 && name.isEmpty()) name = q;
                        else if (!q.isEmpty() && !q.matches("(?i)^Chưa nêu$")) rest.add(q);
                    }
            } else
            for (String part : label.split("\\s*,\\s*")) {
                String p = part.strip();
                Matcher w = REG_WHO.matcher(p);
                if (w.matches() && age.isEmpty()) { gender = w.group(1).equalsIgnoreCase("nam") ? "nam" : "nữ"; age = w.group(2); }
                else if (REG_HEIGHT.matcher(p).matches() && height.isEmpty()) height = p;
                else if (name.isEmpty() && age.isEmpty() && rest.isEmpty()) name = p;
                else if (!p.isEmpty()) rest.add(p);
            }
            // mô tả: dòng đầu = nhận diện (hoặc "Giữ nhận diện @mã gốc"), phần sau = trang phục; vai không tên: dòng cuối là vai trò ("dược sĩ.")
            String[] seg = desc.split("\\s*\\n\\s*");
            String look = seg[0].strip(), wear = seg.length > 1 ? String.join(" ", java.util.Arrays.copyOfRange(seg, 1, seg.length)).strip() : "";
            wear = wear.replaceFirst("(?i)^Trang phục\\s*/\\s*biến thể\\s*:\\s*", ""); // mẫu 9
            // mẫu 6: biến thể ghi "Gốc: @CHAR-EVELYN-1" ở dòng đầu, rồi dòng nhận diện, rồi trang phục (bản cũ coi 77 mã là 77 người: bước dịch danh mục
            // xin Claude ~70.000 token, câu trả lời bị cắt, báo 125 lỗi "person … is missing")
            boolean goc = look.matches("(?i)^Gốc\\s*:.*") && !code1(look).isEmpty();
            String root = (look.matches("(?i)^Giữ nhận diện\\b.*") || goc) && !code1(look).isEmpty() ? code1(look) : code;
            if (goc) {
                look = seg.length > 1 ? seg[1].strip() : "";
                wear = seg.length > 2 ? String.join(" ", java.util.Arrays.copyOfRange(seg, 2, seg.length)).strip() : "";
                if (!age.isEmpty() && !wear.matches("(?i)^\\d{1,3} tuổi\\b.*")) look = join(look, age + " tuổi"); // biến thể khác tuổi: tuổi của bản này
            }
            else if (!root.equals(code)) look = "";
            String role = "";
            if (name.isEmpty()) {
                String last = seg[seg.length - 1].replaceFirst("\\.\\s*$", "").strip();
                role = seg.length > 1 && !last.matches("(?i)^Theo mô tả gốc$") ? last : "";
                String token = code.replaceFirst("^CHAR-", "").replaceFirst("-\\d+$", "").replace('-', ' ');
                name = role.isEmpty() ? token.charAt(0) + token.substring(1).toLowerCase(Locale.ROOT) : role;
                look = join(String.join(", ", rest), look);
            }
            // mẫu 7: biến thể chỉ ghi tên ngắn của người ("Denise", "Victor 31 tuổi") và một dòng "38 tuổi; đồ tang" — không có "Gốc:" / "Giữ nhận diện".
            // Bản cũ coi 40 mã là 40 người: danh mục tiếng Anh ~37.000 token bị cắt, và 23 lỗi "cue DENISE is used twice".
            // Cùng tuổi (chênh < 10) = trang phục của người gốc; nhỏ hơn hẳn (≥ 10 tuổi) hoặc trẻ em = bản khác tuổi, người riêng (Young Leonard, Little Jasmine).
            String ageKind = "";
            if (root.equals(code)) {
                String stem = code.replaceFirst("-\\d+$", "");
                Person first = null;
                for (Person x : people) if (x.code().replaceFirst("-\\d+$", "").equals(stem) && !x.note().startsWith(AGE_TAG)) { first = x; break; }
                String bare = norm(label.replaceAll("(?i)\\d{1,3}\\s*tuổi", ""));
                // mẫu 9 (IDEA_12_12_01 TWELVE YEARS AWAY, 16/12/2026): biến thể ghi "Giữ nhận diện nhân vật gốc." KHÔNG kèm mã, nhãn
                // "Grace / 43 tuổi (mốc gốc)" — bản cũ coi 37 mã là 37 người: danh mục bị cắt + "cue ADWOA is used twice".
                boolean keep9 = look.matches("(?i)^Giữ nhận diện nhân vật gốc\\.?$");
                if (first != null && (keep9 || !bare.isEmpty() && bare.equals(norm(first.name()).split(" ")[0]))) {
                    if (keep9) desc = wear;
                    Matcher am = AGE_VI.matcher(keep9 ? (AGE_VI.matcher(desc).lookingAt() ? desc : label) : label + " " + desc);
                    int va = am.find() ? Integer.parseInt(am.group(1)) : -1, ra = firstInt(first.age());
                    wear = desc.replaceAll("\\s*\\n\\s*", " ").strip();
                    name = first.name();
                    // mẫu 9: người gốc đã là thiếu niên (Esi 14 → biến thể 15 / 17 tuổi) = trang phục, không phải người khác tuổi
                    if (va >= 0 && (va < 16 && !(keep9 && ra > 0 && va >= ra) || ra > 0 && ra - va >= 10)) {
                        ageKind = va < 13 ? "CHILD" : "YOUNG";
                        age = String.valueOf(va);
                        look = "Cùng một người với " + first.name() + " (" + first.code() + ") nhưng lúc " + va + " tuổi — cùng nét mặt, trẻ hơn";
                        status = AGE_TAG + " (" + ageKind + ") của " + first.code();
                    } else {
                        root = first.code();
                        age = va >= 0 ? String.valueOf(va) : "";
                        look = va >= 0 ? va + " tuổi" : "";
                    }
                }
            }
            people.add(new Person(name, code, age, gender, join(look, height.isEmpty() ? "" : "Chiều cao: " + height), wear, role, range, status));
            wears.add(new Wear(name, code, root, wear, range, !ageKind.isEmpty() ? status : root.equals(code) ? "Mã gốc" : "Biến thể của " + root));
        }
        Map<Integer, LinkedHashSet<String>> epChars = new java.util.TreeMap<>(), epLocs = new java.util.TreeMap<>();
        for (Map<String, String> r : rowsUnder(wb.getSheet("SCENE_MAP"), fmt, "EPISODE", "SCENE ID")) {
            String t = col(r, "EPISODE").replaceAll("(?i)^\\s*(?:TẬP|TAP|EPISODE|EP)\\s*", "").strip();
            if (!t.matches("\\d+")) continue;
            int n = Integer.parseInt(t);
            epChars.computeIfAbsent(n, k -> new LinkedHashSet<>()).addAll(codes(col(r, "CHAR")));
            epLocs.computeIfAbsent(n, k -> new LinkedHashSet<>()).addAll(codes(col(r, "LOC")));
        }
        for (var e : epChars.entrySet()) eps.add(new EpAlloc(e.getKey(), "", "", new ArrayList<>(e.getValue()), new ArrayList<>(epLocs.getOrDefault(e.getKey(), new LinkedHashSet<>())), ""));
        if (people.isEmpty()) throw new IllegalArgumentException(xlsx.getFileName() + ": sheet TONG_QUAN không có dòng nhân vật (cột “ID”, Loại CHAR).");
        if (locs.isEmpty()) throw new IllegalArgumentException(xlsx.getFileName() + ": sheet TONG_QUAN không có dòng địa điểm (Loại LOC).");
        return new Catalog(people, wears, locs, extras, eps);
    }

    // ------------------------------------------------------------------ Word kịch bản

    public enum Kind { ACTION, CUE, MSG, SCREEN, TRANS, END }

    /** Một dòng của kịch bản. CUE: speaker = nhãn người nói (như trong Word), note = ghi chú tiếng Việt, text = lời thoại nguyên văn. */
    public static final class Line {
        public final String id;
        public final Kind kind;
        public final String text;
        public final String speaker;
        public final String note;
        public final boolean phone;
        /** kênh đặt vào ngoặc của cue: "on phone" | "V.O." | "TV" | "off-screen" | "" */
        public final String channel;
        Line(String id, Kind kind, String text, String speaker, String note, boolean phone) {
            this(id, kind, text, speaker, note, phone ? "on phone" : "");
        }
        Line(String id, Kind kind, String text, String speaker, String note, String channel) {
            this.id = id; this.kind = kind; this.text = text; this.speaker = speaker; this.note = note;
            this.channel = channel == null ? "" : channel;
            this.phone = this.channel.equals("on phone");
        }
    }

    /** Một khối liền địa điểm: cảnh, đoạn hồi tưởng, phân đoạn, hoặc phần quay lại sau hồi tưởng. */
    public static final class Block {
        public final String id;
        public final String kind; // SCENE | FLASHBACK | PART | RESUME
        public final String header;
        public String timing = "";
        public String place = "";
        public final List<String> meta = new ArrayList<>();
        public final List<Line> lines = new ArrayList<>();
        Block(String id, String kind, String header) { this.id = id; this.kind = kind; this.header = header; }
    }

    public static final class Scene {
        public final int no;
        public final String title;
        public final List<Block> blocks = new ArrayList<>();
        Scene(int no, String title) { this.no = no; this.title = title; }
    }

    public static final class Episode {
        public final int no;
        public final String title;
        public String target = "";
        public final List<String> notes = new ArrayList<>();
        public final List<Scene> scenes = new ArrayList<>();
        Episode(int no, String title) { this.no = no; this.title = title; }
        public List<Block> blocks() {
            List<Block> b = new ArrayList<>();
            for (Scene s : scenes) b.addAll(s.blocks);
            return b;
        }
        public List<Line> lines() {
            List<Line> l = new ArrayList<>();
            for (Block b : blocks()) l.addAll(b.lines);
            return l;
        }
    }

    public static final class Script {
        public String title = "";
        public final List<String> preface = new ArrayList<>();
        public final List<Episode> episodes = new ArrayList<>();
        public final List<String> warnings = new ArrayList<>();
        public int count(Kind k) {
            int n = 0;
            for (Episode e : episodes) for (Line l : e.lines()) if (l.kind == k) n++;
            return n;
        }
        public int scenes() { return episodes.stream().mapToInt(e -> e.scenes.size()).sum(); }
    }

    /** Một đoạn văn Word: kiểu (Title / Heading 1–3 / normal) + chữ (ngắt dòng mềm giữ thành \n). */
    public record Para(String style, String text) {}

    public static List<Para> readDocx(Path docx) throws Exception {
        List<Para> out = new ArrayList<>();
        try (InputStream in = Files.newInputStream(docx); XWPFDocument d = new XWPFDocument(in)) {
            for (XWPFParagraph p : d.getParagraphs()) {
                String style = p.getStyle() == null ? "" : p.getStyle();
                String name = style;
                try {
                    var st = d.getStyles() == null ? null : d.getStyles().getStyle(style);
                    if (st != null && st.getName() != null) name = st.getName();
                } catch (Exception ignored) {
                }
                String t = p.getText().replace('\u00A0', ' ').replace("\r", "\n").replace('\u000B', '\n');
                if (!t.isBlank()) out.add(new Para(name, t));
            }
        }
        return out;
    }

    private static int level(String style) {
        String s = style.toLowerCase(Locale.ROOT).replace(" ", "");
        if (s.equals("title")) return 0;
        Matcher m = Pattern.compile("heading(\\d)").matcher(s);
        return m.find() ? Integer.parseInt(m.group(1)) : 9;
    }

    // mẫu 1: "TẬP 1 — …" / "CẢNH 1 — …" + dòng "00:00–00:20 | nơi"; mẫu 2: "EPISODE 01 – …" / "SCENE 1 – …" (Heading 3) + slugline INT./EXT.
    // mẫu 6 (IDEA_01_09_12, THE QUIET HEIRESS): "EP01 — THE BETRAYAL | Sự phản bội" (Heading 1); không nhầm với dòng cảnh "EP01-SC01 — …"
    private static final Pattern EP = Pattern.compile("^(?:TẬP\\s+|EPISODE\\s+|EP\\s*)(\\d+)\\s*(?:[—–:]|-(?!\\s*SC\\d))\\s*(.+)$");
    private static final Pattern SC = Pattern.compile("^(?:CẢNH|SCENE)\\s+(\\d+)\\s*(?:[—–:-]\\s*(.*))?$");
    private static final Pattern PART = Pattern.compile("^PHÂN ĐOẠN\\s+\\d+.*$");
    // mẫu 4 (FORM 3, THE SECOND FACE 07/12/2026)
    // mẫu 8 (IDEA_11_12_01, 15/12/2026): beat "EP01-SC01-B01  •  HOOK / THREAT  |  00:00–00:25 (25s)" (Heading 3) không phải cảnh mới
    static final Pattern SC3 = Pattern.compile("^EP(\\d+)-SC(\\d+)(?!\\s*-\\s*B\\d)\\s*(?:[—–:-]\\s*(.*))?$");
    // mẫu 6 (IDEA_01_09_12): nhãn kèm chú thích tiếng Việt "OPENING STATE — Vị trí ban đầu:", thêm "SPATIAL LAYOUT — Bố cục:" và "Trang phục / đạo cụ / lưu ý gốc:"
    // (ghi chú của cảnh; trước đây 150 dòng này bị đọc thành hành động trên hình)
    // mẫu 7 (IDEA_01_10_12, 14/12/2026): "TIMECODE / STORY TIME: 00:00–00:45 | …", "SPATIAL LAYOUT & OPENING STATE — Bàn ăn…" (gạch ngang, không có dấu hai chấm)
    private static final Pattern HEAD3 = Pattern.compile("^(TIMECODE / DURATION|TIMECODE / STORY TIME|STORY TIME|LOCATION|CHARACTERS|PROPS|VIDEO REFERENCE|SPATIAL LAYOUT & OPENING STATE|OPENING STATE|SPATIAL LAYOUT|Trang phục / đạo cụ / lưu ý gốc)(?:(?:\\s+[—–]\\s+[^:]{1,40})?\\s*:|\\s+[—–]\\s+)\\s*(.*)$", Pattern.CASE_INSENSITIVE);
    // mẫu 7: "PHẢN ỨNG BỔ SUNG (đúng nhịp hành động): Jasmine nhìn…" ở đầu cảnh = phản ứng của người nghe → hành động ở đầu beat REACTION của cảnh
    private static final Pattern REACT = Pattern.compile("^PHẢN ỨNG BỔ SUNG(?:\\s*\\([^)]*\\))?\\s*:\\s*(.+)$");
    // mẫu 7: phần nội bộ cuối cảnh, chữ thường (mẫu 4/5: Heading 2/3)
    private static final Pattern CLOSING = Pattern.compile("^(CLOSING STATE|DURATION CHECK|QC & PRODUCTION)\\b.*", Pattern.CASE_INSENSITIVE);
    // mẫu 7: dòng dưới tiêu đề tập "Chúc mừng sinh nhật mẹ | 02:00 dự toán | Ngày 1"
    private static final Pattern TARGET7 = Pattern.compile("\\|\\s*(\\d{1,2}:\\d{2})\\s*dự toán");
    private static final Pattern SIMUL = Pattern.compile("^CÙNG LÚC\\s*(?:\\([^)]*\\))?\\s*:\\s*(.+)$");
    private static final Pattern BEAT3 = Pattern.compile("^(?:BEAT\\s+\\d+\\s*[—–-]|EP\\d+-SC\\d+-B\\d+\\b).*$");
    private static final Pattern PAGE3 = Pattern.compile("^FORM \\d+\\s*/\\s*\\d+$");
    // mẫu 6: "Tập / thời lượng:  01/15 | Dự kiến 01:38 (chưa đọc thử)"
    // mẫu 8: "Tập / thời lượng dự kiến:  01/22 | 02:00 • Mục tiêu riêng / sau đọc thử: chưa chốt"
    // mẫu 9: "Tập / thời lượng mục tiêu — 01/15 | 02:50 • Dự kiến sau rà thoại: …" (gạch dài thay dấu hai chấm)
    private static final Pattern TARGET3 = Pattern.compile("^Tập\\s*/\\s*thời lượng(?: mục tiêu| dự kiến)?\\s*[:—–]\\s*\\d+\\s*/\\s*\\d+\\s*\\|\\s*(?:Dự kiến\\s*)?(\\d{1,2}:\\d{2})");
    private static final Pattern TIMING = Pattern.compile("^(\\d{1,2}:\\d{2})\\s*[–—-]\\s*(\\d{1,2}:\\d{2})\\s*\\|\\s*(.+)$");
    private static final Pattern SLUG = Pattern.compile("^(?:INT|EXT|I/E|INT\\./EXT|EXT\\./INT)\\.\\s*\\S.*$");
    private static final Pattern TARGET = Pattern.compile("^Thời lượng (?:mục tiêu|dự kiến):\\s*(\\d{1,2}:\\d{2})(?:\\s*[–—-]\\s*(\\d{1,2}:\\d{2}))?");
    private static final Pattern CUE = Pattern.compile("^([\\p{Lu}][\\p{Lu}\\p{M}\\p{N} .'’\\-]{0,40}?)\\s*\\((.*)\\)\\s*:\\s*(.*)$");
    private static final Pattern BARE = Pattern.compile("^([\\p{Lu}][\\p{Lu}\\p{M}\\p{N} .'’&/\\-]{0,40}?)\\s*:\\s*(.*)$");
    private static final Pattern FLASH = Pattern.compile("^(FLASHBACK|HỒI TƯỞNG)\\b.*");
    private static final Pattern BACK = Pattern.compile("^(CẮT (MẠNH |NHANH )?VỀ HIỆN TẠI|KẾT THÚC HỒI TƯỞNG|TRỞ VỀ HIỆN TẠI|QUAY VỀ HIỆN TẠI|BACK TO PRESENT).*");
    private static final Pattern META = Pattern.compile("^(Nhân vật|Bối cảnh|Đạo cụ[^:]*|Tập|Thể loại|Mạch drama|Tiếp nối[^:]*|Trạng thái đầu tập|Characters|Location|Continuity|Duration check|Địa điểm beat)\\s*:.*");
    /** Nhãn cấu trúc của mẫu 2 (không phải chữ trên màn hình). */
    private static final Pattern MARK = Pattern.compile("^(HOOK|CLIFFHANGER|CONTINUE SCENE)[.:!]?$");
    private static final Pattern TRANS_LINE = Pattern.compile("^(?:CẮT\\b|(?:SMASH |MATCH |JUMP )?CUT TO\\b|FADE (?:OUT|IN|TO)\\b|DISSOLVE TO\\b|CUT\\.$).*");
    private static final Pattern PHONE = Pattern.compile("(?i)(qua điện thoại|vào điện thoại|đầu dây|qua loa ngoài|gọi điện|VOICE FROM PHONE)");

    /** Kênh của câu thoại theo ghi chú (mẫu 2 ghi bằng tiếng Anh): độc thoại nội tâm, tiếng từ video/TV, ngoài hình, điện thoại. */
    static String channel(String note) {
        String n = note == null ? "" : note.toUpperCase(Locale.ROOT);
        if (n.matches("(?s)^\\s*(VO|V\\.O\\.?)\\b.*") || n.contains("INTERNAL MONOLOGUE") || n.contains("INNER MONOLOGUE")) return "V.O.";
        if (n.matches("(?s).*\\bVOICE (OFF-SCREEN )?FROM (THE )?(VIDEO|TV|TELEVISION|BROADCAST)\\b.*")) return "TV";
        if (PHONE.matcher(note == null ? "" : note).find()) return "on phone";
        if (n.matches("(?s)^\\s*VOICE OFF-SCREEN\\b.*")) return "off-screen";
        if (n.matches("(?s)^\\s*VOICE ONLY\\b.*")) return "off-screen"; // mẫu 7: "VOICE ONLY – không hiện hình, … ngoài khung" (qua điện thoại đã bắt ở trên)
        return "";
    }

    static boolean upper(String s) { return s.equals(s.toUpperCase(Locale.ROOT)) && s.chars().anyMatch(Character::isLetter); }
    static boolean quoted(String s) { return s.startsWith("\"") || s.startsWith("“"); }

    static String unquote(String s) {
        String t = s.strip();
        if (t.length() >= 2 && quoted(t) && (t.endsWith("\"") || t.endsWith("”"))) t = t.substring(1, t.length() - 1);
        else if (quoted(t)) t = t.substring(1);
        return t.strip();
    }

    /**
     * Đọc Word thành tập → cảnh → khối → dòng. `speakerKnown` trả true nếu nhãn là một người trong danh mục
     * (dòng "ZOLA:" không ngoặc của người có tên = tin nhắn; "FROM:" / "AMOUNT:" = chữ trên màn hình).
     */
    public static Script parse(List<Para> paras, java.util.function.Predicate<String> speakerKnown) {
        Script sc = new Script();
        Episode ep = null;
        Scene scene = null;
        Block block = null;
        Block beforeFlash = null;
        boolean metaMode = false;
        int[] lineNo = {0}, blockNo = {0};
        boolean[] titleFixed = {false};
        String[] reaction = {null}; // mẫu 7: "PHẢN ỨNG BỔ SUNG" của cảnh đang chờ beat REACTION
        List<String> lines = new ArrayList<>();
        List<Integer> levels = new ArrayList<>();
        for (Para p : paras)
            for (String l : p.text().split("\n")) {
                if (l.isBlank() || PAGE3.matcher(l.strip()).matches()) continue; // mẫu 4: dấu trang "FORM 3 / 05"
                lines.add(l.strip());
                levels.add(level(p.style()));
            }
        for (int i = 0; i < lines.size(); i++) {
            String t = lines.get(i);
            int lv = levels.get(i);
            if (lv == 0) { sc.title = t; continue; }
            Matcher m;
            // mẫu 3: tiêu đề tập không đồng nhất kiểu (Heading 1 / Heading 2 / chữ thường) — dòng EPISODE NN – TÊN viết hoa là tiêu đề tập dù kiểu gì
            if ((lv == 1 || upper(t)) && (m = EP.matcher(t)).matches()) {
                flushReaction(block, reaction, lineNo);
                ep = new Episode(Integer.parseInt(m.group(1)), m.group(2).split("\\s+\\|\\s+")[0].strip()); // mẫu 6: "THE BETRAYAL | Sự phản bội" → phần tiếng Anh
                sc.episodes.add(ep);
                scene = null; block = null; beforeFlash = null; metaMode = false;
                lineNo[0] = 0; blockNo[0] = 0;
                continue;
            }
            // mẫu 4: dòng Title là tên khuôn ("MASTER AI DRAMA SCREENPLAY"), tên phim là Heading 1 đầu tiên ("THE SECOND FACE – GƯƠNG MẶT THỨ HAI" → phần tiếng Anh)
            // mẫu 5: không có dòng Title, Heading 1 đầu tiên là "THE PRICE OF A FREE LUNCH / CÁI GIÁ CỦA LÒNG TỐT"
            if (ep == null && lv == 1 && !titleFixed[0] && (sc.title.isBlank() || sc.title.matches("(?i)^MASTER\\b.*\\bSCREENPLAY\\b.*"))) {
                sc.title = t.split("\\s+[–—/]\\s+")[0].strip();
                titleFixed[0] = true;
            }
            if (ep == null) { sc.preface.add((lv <= 3 ? "### " : "") + t); continue; }
            // mẫu 4 (FORM 3): "EP01-SC02 – TÊN CẢNH" (Heading 2), rồi các dòng đầu cảnh TIMECODE / slugline / STORY TIME / LOCATION / CHARACTERS / PROPS /
            // VIDEO REFERENCE / OPENING STATE (ghi chú của cảnh, không phải beat); nội dung cảnh nằm dưới "KỊCH BẢN CHI TIẾT", phần "CLOSING STATE & HANDOFF" là nội bộ
            if (lv <= 3 && (m = SC3.matcher(t)).matches()) {
                flushReaction(block, reaction, lineNo);
                scene = new Scene(Integer.parseInt(m.group(2)), m.group(3) == null ? "" : m.group(3).strip());
                ep.scenes.add(scene);
                block = new Block("B" + (++blockNo[0]), "SCENE", "CẢNH " + scene.no + (scene.title.isEmpty() ? "" : " — " + scene.title));
                scene.blocks.add(block);
                beforeFlash = null; metaMode = false;
                boolean flash = FLASH.matcher(scene.title).find();
                while (i + 1 < lines.size() && levels.get(i + 1) > 3) {
                    String nx = lines.get(i + 1);
                    Matcher h = HEAD3.matcher(nx);
                    Matcher rx = REACT.matcher(nx);
                    if (rx.matches()) { reaction[0] = rx.group(1).strip(); i++; continue; }
                    if (h.matches()) {
                        String label = h.group(1).toUpperCase(Locale.ROOT), val = h.group(2).strip();
                        if (label.startsWith("TIMECODE")) { Matcher tc = Pattern.compile("(\\d{1,2}:\\d{2})\\s*[–—-]\\s*(\\d{1,2}:\\d{2})").matcher(val); if (tc.find()) block.timing = tc.group(1) + "–" + tc.group(2); }
                        if (label.equals("STORY TIME") && val.toUpperCase(Locale.ROOT).startsWith("FLASHBACK")) flash = true;
                        block.meta.add(nx);
                    } else if (SLUG.matcher(nx).matches() && block.place.isEmpty()) block.place = nx;
                    else break;
                    i++;
                }
                if (flash) { Block fb = new Block(block.id, "FLASHBACK", block.header); fb.timing = block.timing; fb.place = block.place; fb.meta.addAll(block.meta); scene.blocks.set(0, fb); block = fb; }
                if (block.place.isEmpty()) sc.warnings.add("Tập " + ep.no + " cảnh " + scene.no + ": thiếu slugline INT./EXT. dưới tiêu đề cảnh.");
                continue;
            }
            // mẫu 3: cảnh kiểu Heading 4 hoặc chữ thường ("SCENE 1 – HOOK: …" viết hoa)
            if ((lv == 2 || lv == 3 && t.startsWith("SCENE") || lv >= 4 && t.startsWith("SCENE ") && upper(t)) && (m = SC.matcher(t)).matches()) {
                scene = new Scene(Integer.parseInt(m.group(1)), m.group(2) == null ? "" : m.group(2).strip());
                ep.scenes.add(scene);
                boolean flash = FLASH.matcher(scene.title).matches();
                block = new Block("B" + (++blockNo[0]), flash ? "FLASHBACK" : "SCENE", "CẢNH " + scene.no + (scene.title.isEmpty() ? "" : " — " + scene.title));
                scene.blocks.add(block);
                beforeFlash = null; metaMode = false;
                if (i + 1 < lines.size() && (m = TIMING.matcher(lines.get(i + 1))).matches()) {
                    block.timing = m.group(1) + "–" + m.group(2);
                    block.place = m.group(3).strip();
                    i++;
                } else if (i + 1 < lines.size() && levels.get(i + 1) > 3 && SLUG.matcher(lines.get(i + 1)).matches()) {
                    block.place = lines.get(++i); // mẫu 2: slugline ngay dưới tiêu đề cảnh
                } else sc.warnings.add("Tập " + ep.no + " cảnh " + scene.no + ": thiếu dòng thời gian `00:00–00:20 | địa điểm – giờ` (hoặc slugline INT./EXT.).");
                continue;
            }
            if (scene == null) { // phần đầu tập: tên phụ, thời lượng, nhân vật, bối cảnh, tiếp nối…
                if ((m = TARGET.matcher(t)).find()) ep.target = m.group(2) != null ? m.group(2) : m.group(1); // khoảng "2:07–2:40": lấy mức trên
                if ((m = TARGET3.matcher(t)).find()) ep.target = m.group(1); // mẫu 4: "Tập / thời lượng mục tiêu: 01/15 | 02:15"
                if (ep.target.isEmpty() && (m = TARGET7.matcher(t)).find()) ep.target = m.group(1); // mẫu 7: "Tên VN | 02:00 dự toán | Ngày 1"
                if (!t.matches("^Tập:\\s*\\d+\\s*/\\s*\\d+.*") && !t.startsWith("II. KỊCH BẢN")) ep.notes.add((lv <= 3 ? "### " : "") + t);
                continue;
            }
            // mẫu 5: "KỊCH BẢN CHI TIẾT" / "CLOSING STATE & HANDOFF" / "QC & PRODUCTION HANDOFF" là Heading 2 (mẫu 4: Heading 3)
            if (lv == 3 || lv == 2 && t.matches("^(KỊCH BẢN CHI TIẾT|CLOSING STATE|QC\\b).*")) {
                // mẫu 7: "BEAT 02 — REACTION / HANDOFF" là Heading 3 — nhãn beat, nội dung beat ngay dưới (trước đây cả cảnh rơi vào ghi chú: 0 câu thoại)
                if (BEAT3.matcher(t).matches()) {
                    metaMode = false;
                    block.meta.add(t);
                    if (t.toUpperCase(Locale.ROOT).contains("REACTION")) flushReaction(block, reaction, lineNo);
                    continue;
                }
                if (t.matches("^(CLOSING STATE|QC\\b).*")) flushReaction(block, reaction, lineNo);
                if (PART.matcher(t).matches()) {
                    block = new Block("B" + (++blockNo[0]), "PART", t);
                    scene.blocks.add(block);
                    beforeFlash = null; metaMode = false;
                } else metaMode = !t.startsWith("III.") && !t.startsWith("KỊCH BẢN CHI TIẾT"); // I. NHÂN VẬT / II. BỐI CẢNH của cảnh (mẫu 4: CLOSING STATE & HANDOFF): ghi chú, không phải beat
                if (metaMode) block.meta.add(t);
                continue;
            }
            if (metaMode) { block.meta.add(t); continue; }
            if (META.matcher(t).matches()) { block.meta.add(t); continue; }
            if (BEAT3.matcher(t).matches()) { // mẫu 4: "BEAT 02 — TIN NHẮN PHẢN BỘI | 00:28–00:44 (16s dự kiến)"
                block.meta.add(t);
                if (t.toUpperCase(Locale.ROOT).contains("REACTION")) flushReaction(block, reaction, lineNo);
                continue;
            }
            // mẫu 7: "CLOSING STATE & HANDOFF — Nội bộ: …" / "DURATION CHECK: …" (chữ thường) = phần nội bộ cuối cảnh
            if (CLOSING.matcher(t).matches()) {
                flushReaction(block, reaction, lineNo);
                block.meta.add(t);
                metaMode = true;
                continue;
            }
            if ((m = REACT.matcher(t)).matches()) { reaction[0] = m.group(1).strip(); continue; }
            // mẫu 5: "CÙNG LÚC (diễn xuất): Vanessa giữ vai thả lỏng…" = diễn xuất đồng thời của những người khác trong beat → hành động (được dịch), không phải người nói "CÙNG LÚC"
            if ((m = SIMUL.matcher(t)).matches()) { block.lines.add(new Line("L" + (++lineNo[0]), Kind.ACTION, "Cùng lúc: " + m.group(1).strip(), "", "", false)); continue; }
            if (FLASH.matcher(t).matches()) {
                if (!"FLASHBACK".equals(block.kind)) beforeFlash = block;
                block = new Block("B" + (++blockNo[0]), "FLASHBACK", t);
                scene.blocks.add(block);
                continue;
            }
            if (BACK.matcher(t).matches() && "FLASHBACK".equals(block.kind)) {
                Block resume = new Block("B" + (++blockNo[0]), "RESUME", t + (beforeFlash == null ? "" : " (quay lại " + beforeFlash.id + ")"));
                if (beforeFlash != null) resume.place = beforeFlash.place;
                block = resume;
                scene.blocks.add(block);
                continue;
            }
            // mẫu 2: nhãn cấu trúc (HOOK / CLIFFHANGER / CONTINUE SCENE / BACK TO PRESENT sau đoạn phát video) — ghi chú, không phải beat
            if (MARK.matcher(t).matches() || t.startsWith("BACK TO PRESENT")) { block.meta.add(t); continue; }
            // mẫu 2: slugline giữa cảnh = sang nơi khác → khối mới
            if (lv > 3 && SLUG.matcher(t).matches() && upper(t.replaceAll("[^\\p{L}]", ""))) {
                block = new Block("B" + (++blockNo[0]), "PART", t);
                block.place = t;
                scene.blocks.add(block);
                beforeFlash = null;
                continue;
            }
            // mẫu 3: khối "ON SCREEN – TEXT MESSAGES / BANKING APP …" là các dòng trơn (C / Chloe / Text Message / tin nhắn / $200.00 …)
            if (ON_SCREEN.matcher(t).matches()) {
                String kind = t.replaceFirst("^ON SCREEN\\s*[–—:-]?\\s*", "").strip();
                List<String> content = new ArrayList<>();
                int j = i + 1;
                while (j < lines.size() && screenText(lines.get(j))) content.add(lines.get(j++));
                // một ô chữ màn hình bị Word đặt sau một câu hành động (khung ảnh trôi): "Recipient" / câu hành động / "Chloe Miller"
                int stray = j + 1 < lines.size() && vietnamese(lines.get(j)) && screenText(lines.get(j + 1)) && lines.get(j + 1).split("\\s+").length <= 3
                        && (j + 2 >= lines.size() || !screenText(lines.get(j + 2))) ? j + 1 : -1;
                if (stray > 0) content.add(lines.get(stray));
                for (Line x : screenLines(kind, content, speakerKnown, lineNo)) block.lines.add(x);
                if (stray > 0) { lines.remove(stray); levels.remove(stray); }
                i = j - 1;
                continue;
            }
            // mẫu 3: khung chat ngoài khối: "June · 8:41 PM" rồi các tin nhắn; "Chloe:" rồi một câu trong ngoặc kép
            Matcher chat = CHAT_HEAD.matcher(t);
            if (chat.matches() && speakerKnown.test(norm(chat.group(1))) && (chat.group(2) != null || i + 1 < lines.size() && quoted(lines.get(i + 1)))) {
                List<String> content = new ArrayList<>(List.of(t));
                int j = i + 1;
                // "Chloe:" lấy đúng các câu trong ngoặc kép liền sau (mẫu 2 "ZOLA:" giữ như trước); "June · 8:41 PM" lấy các dòng chữ màn hình
                while (j < lines.size() && (chat.group(2) == null ? quoted(lines.get(j)) : screenText(lines.get(j)))) content.add(lines.get(j++));
                for (Line x : screenLines("TEXT MESSAGE", content, speakerKnown, lineNo)) block.lines.add(x);
                i = j - 1;
                continue;
            }
            // "TEXT ON SCREEN:" một mình, chữ ở dòng sau
            if (t.matches("^TEXT ON SCREEN:?\\s*$") && i + 1 < lines.size() && screenText(lines.get(i + 1))) {
                block.lines.add(new Line("L" + (++lineNo[0]), Kind.SCREEN, "TEXT ON SCREEN: " + unquote(lines.get(++i)), "TEXT ON SCREEN", "", false));
                // mẫu 4: câu tiếng Việt ngay sau chữ màn hình trong ngoặc kép là bản dịch của nó, không phải hành động ("Hắn muốn chiếm đoạt tài sản…")
                if (quoted(lines.get(i)) && i + 1 < lines.size() && levels.get(i + 1) > 3 && vietnamese(lines.get(i + 1)) && !CUE.matcher(lines.get(i + 1)).matches()
                        && (i + 2 >= lines.size() || lines.get(i + 2).matches("^(HẾT TẬP|END OF EPISODE).*") || TRANS_LINE.matcher(lines.get(i + 2)).matches()))
                    block.meta.add("Bản dịch chữ màn hình: " + lines.get(++i));
                continue;
            }
            // chỉ dẫn máy viết hoa ("CLOSE-UP – FAMILY PHOTO.", "WIDE SHOT.", "THE END."): hành động, không phải chữ hiện trên hình
            if (SHOT.matcher(t).find()) { block.lines.add(new Line("L" + (++lineNo[0]), Kind.ACTION, t, "", "", false)); continue; }
            String id = "L" + (++lineNo[0]);
            if (t.matches("^(HẾT TẬP|END OF EPISODE).*")) { block.lines.add(new Line(id, Kind.END, t, "", "", false)); continue; }
            if (TRANS_LINE.matcher(t).matches()) { block.lines.add(new Line(id, Kind.TRANS, t, "", "", false)); continue; }
            if ((m = CUE.matcher(t)).matches() && upper(m.group(1).strip())) {
                String speaker = m.group(1).strip(), note = m.group(2).strip(), rest = m.group(3).strip();
                StringBuilder said = new StringBuilder(rest);
                if (rest.isEmpty()) {
                    while (i + 1 < lines.size() && levels.get(i + 1) > 3 && quoted(lines.get(i + 1).replaceFirst("^:\\s*", ""))) {
                        if (said.length() > 0) said.append(' ');
                        String nx = lines.get(++i);
                        if (nx.startsWith(":")) sc.warnings.add("Tập " + ep.no + " cảnh " + scene.no + ": câu thoại của " + speaker + " mở đầu bằng “:” thừa (lỗi gõ trong Word) — đã bỏ dấu đó.");
                        said.append(nx.replaceFirst("^:\\s*", ""));
                    }
                    // thoại tiếng Anh quên ngoặc kép (lỗi gõ): nhận một dòng không dấu tiếng Việt, không phải người nói khác
                    if (said.length() == 0 && i + 1 < lines.size() && levels.get(i + 1) > 3) {
                        String nx = lines.get(i + 1);
                        if (!vietnamese(nx) && nx.chars().anyMatch(Character::isLetter) && !CUE.matcher(nx).matches() && !BARE.matcher(nx).matches()) {
                            said.append(lines.get(++i));
                            sc.warnings.add("Tập " + ep.no + " cảnh " + scene.no + ": câu thoại của " + speaker + " thiếu ngoặc kép trong Word — đã nhận là thoại: " + clip(nx));
                        }
                    }
                }
                if (said.length() == 0) {
                    sc.warnings.add("Tập " + ep.no + " cảnh " + scene.no + ": người nói “" + speaker + "” không có câu thoại ngay sau — giữ là hành động: " + clip(t));
                    block.lines.add(new Line(id, Kind.ACTION, t, "", "", false));
                    continue;
                }
                String text = unquote(said.toString().replaceAll("[\"”]\\s+[\"“]", " "));
                // "MONTAGE (…): “Evelyn phân tích…”" (IDEA_01_09_12, 13/12/2026): nhãn không phải người nói, lời tiếng Việt là mô tả cảnh
                // → hành động (được dịch). Trước đây thành thoại giữ nguyên văn nên prompt EP02-S3 còn nguyên câu tiếng Việt.
                if (!speakerKnown.test(speaker) && vietnamese(text)) {
                    sc.warnings.add("Tập " + ep.no + " cảnh " + scene.no + ": “" + speaker + "” không phải nhân vật và lời là tiếng Việt — coi là mô tả cảnh (được dịch): " + clip(text));
                    block.lines.add(new Line(id, Kind.ACTION, speaker + ": " + text, "", "", false));
                    continue;
                }
                block.lines.add(new Line(id, Kind.CUE, text, speaker, note, channel(note)));
                continue;
            }
            // mẫu 2: "VIDEO PLAYBACK 01 – …" / "SCREEN DISPLAY 02 – …" là chỉ dẫn dựng, không phải chữ hiện ra
            if (t.matches("^(VIDEO PLAYBACK|SCREEN DISPLAY)\\b.*")) { block.lines.add(new Line(id, Kind.ACTION, t, "", "", false)); continue; }
            if ((m = BARE.matcher(t)).matches() && upper(m.group(1).strip())) {
                String label = m.group(1).strip(), rest = m.group(2).strip();
                // "NỘI DUNG HIỂN THỊ TRÊN MÀN HÌNH …:" (nhãn tiếng Việt) và "SFX:" là mô tả → hành động (được dịch)
                if (!speakerKnown.test(label) && (vietnamese(label) || label.matches("SFX|SOUND|NOTE|INSERT"))) { block.lines.add(new Line(id, Kind.ACTION, t, "", "", false)); continue; }
                if (label.equals("TEXT") && !rest.isEmpty()) { block.lines.add(new Line(id, Kind.SCREEN, "TEXT ON SCREEN: " + unquote(rest), label, "", false)); continue; }
                if (speakerKnown.test(label)) { // tin nhắn: "ZOLA: "…"" hoặc "DEREK COLE:" rồi dòng "…"
                    if (rest.isEmpty() && i + 1 < lines.size() && quoted(lines.get(i + 1))) rest = lines.get(++i);
                    block.lines.add(new Line(id, Kind.MSG, unquote(rest), label, "", false));
                } else block.lines.add(new Line(id, Kind.SCREEN, t, label, "", false));
                continue;
            }
            // mẫu 2: tên người nói đứng riêng một dòng (tiêu đề khung chat) rồi dòng tin nhắn trong ngoặc kép
            if (upper(t) && speakerKnown.test(t) && i + 1 < lines.size() && quoted(lines.get(i + 1))) {
                block.lines.add(new Line(id, Kind.MSG, unquote(lines.get(++i)), t, "", false));
                continue;
            }
            if (quoted(t)) {
                sc.warnings.add("Tập " + ep.no + " cảnh " + scene.no + ": câu trong ngoặc kép không có người nói ngay trên — coi là chữ trên màn hình: " + clip(t));
                block.lines.add(new Line(id, Kind.SCREEN, unquote(t), "", "", false));
                continue;
            }
            if (t.matches("[A-Z0-9 $.,'’&/:—–!?%-]+") && t.chars().anyMatch(Character::isLetter)) { // chữ in hoa không dấu: chữ trên màn hình
                block.lines.add(new Line(id, Kind.SCREEN, t, "", "", false));
                continue;
            }
            block.lines.add(new Line(id, t.startsWith("CẮT") ? Kind.TRANS : Kind.ACTION, t, "", "", false));
        }
        flushReaction(block, reaction, lineNo);
        // mẫu 10 (IDEA_18_12_01): mục "C. STORY TIMELINE & EPISODE MAP" liệt kê "EP01 – TÊN TẬP | 02:56" bằng chữ thường viết hoa → bị đọc thành
        // tập rỗng, rồi tập thật cùng số → "episode EP01 appears twice". Tập không cảnh nào mà cùng số với một tập có cảnh = dòng mục lục: trả về phần đầu.
        java.util.Set<Integer> real = new java.util.HashSet<>();
        for (Episode e : sc.episodes) if (!e.scenes.isEmpty()) real.add(e.no);
        for (java.util.Iterator<Episode> it = sc.episodes.iterator(); it.hasNext(); ) {
            Episode e = it.next();
            if (!e.scenes.isEmpty() || !real.contains(e.no)) continue;
            sc.preface.add("EP" + String.format("%02d", e.no) + " – " + e.title);
            sc.preface.addAll(e.notes);
            it.remove();
        }
        if (sc.episodes.isEmpty()) throw new IllegalArgumentException("Không thấy tiêu đề tập dạng “TẬP 1 — TÊN TẬP” hoặc “EPISODE 01 – TITLE” (kiểu Heading 1) trong file Word.");
        for (Episode e : sc.episodes) {
            if (e.scenes.isEmpty()) sc.warnings.add("Tập " + e.no + ": không có cảnh nào (tiêu đề “CẢNH 1 — …” kiểu Heading 2, hoặc “SCENE 1 – …” kiểu Heading 3).");
            if (e.target.isEmpty()) sc.warnings.add("Tập " + e.no + ": thiếu dòng “Thời lượng mục tiêu: 02:00” (hoặc “Thời lượng dự kiến: 2:07–2:40”).");
        }
        return sc;
    }

    static String clip(String s) { return s.length() > 90 ? s.substring(0, 90) + "…" : s; }

    /** mẫu 7: phản ứng của người nghe ("PHẢN ỨNG BỔ SUNG") thành một câu hành động (được dịch) tại chỗ đang đọc — đầu beat REACTION, hoặc cuối cảnh */
    private static void flushReaction(Block block, String[] reaction, int[] lineNo) {
        if (reaction[0] == null) return;
        if (block != null && !reaction[0].isBlank()) block.lines.add(new Line("L" + (++lineNo[0]), Kind.ACTION, reaction[0], "", "", false));
        reaction[0] = null;
    }

    // ------------------------------------------------------------------ mẫu 3: màn hình điện thoại / app (IDEA01 03/12/2026)
    private static final Pattern ON_SCREEN = Pattern.compile("^ON SCREEN\\b.*");
    /** tiêu đề khung chat: "June · 8:41 PM", "Chloe:" (tên rồi dấu · hoặc :) */
    private static final Pattern CHAT_HEAD = Pattern.compile("^([\\p{Lu}][\\p{L}.'’]*(?: [\\p{Lu}][\\p{L}.'’]*)?)\\s*(?:(·.*)|:)\\s*$");
    private static final Pattern SHOT = Pattern.compile("^(?:EXTREME CLOSE-UP|MEDIUM CLOSE-UP|CLOSE-UP|CLOSE UP|MEDIUM SHOT|WIDE SHOT|ESTABLISHING SHOT|INSERT SHOT|ANGLE ON|POV)\\b(?![^a-zà-ỹ]*[a-zà-ỹ])"); // "THE END" vẫn là chữ trên màn hình như trước (TEARS)
    private static final java.util.Set<String> UI_NOISE = java.util.Set.of("TEXT MESSAGE", "IMESSAGE", "NOW", "DELIVERED", "READ", "NEW MESSAGE");

    /** một dòng chữ của màn hình: không tiếng Việt, không phải dòng cấu trúc (tập, cảnh, slugline, người nói, hồi tưởng, chuyển cảnh, chỉ dẫn máy…) */
    static boolean screenText(String l) {
        String t = l.strip();
        return !t.isEmpty() && !vietnamese(t) && !EP.matcher(t).matches() && !SC.matcher(t).matches() && !SLUG.matcher(t).matches()
                && !CUE.matcher(t).matches() && !FLASH.matcher(t).matches() && !BACK.matcher(t).matches() && !TRANS_LINE.matcher(t).matches()
                && !ON_SCREEN.matcher(t).matches() && !META.matcher(t).matches() && !SHOT.matcher(t).find() && !MARK.matcher(t).matches()
                && !t.matches("^(HẾT TẬP|END OF EPISODE|TEXT ON SCREEN).*");
    }

    /**
     * Một khối màn hình thành dòng kịch bản. Tin nhắn (khối có chữ MESSAGE, hoặc tiêu đề khung chat): người gửi là dòng tên ngắn ở đầu ("Chloe",
     * "June · 8:41 PM", "Chloe:"); chữ khung (C, Text Message, Now) bỏ đi; người gửi có trong danh mục → tin nhắn (MSG), không có → chữ trên màn hình.
     * "Friend A: where are u??" → tin nhắn của người đó. Màn hình app → một dòng chữ trên màn hình "TEXT ON SCREEN: BANKING APP: a — b — c".
     */
    static List<Line> screenLines(String kind, List<String> content, java.util.function.Predicate<String> speakerKnown, int[] lineNo) {
        List<Line> out = new ArrayList<>();
        boolean chat = kind.toUpperCase(Locale.ROOT).contains("MESSAGE");
        List<String> said = new ArrayList<>();
        for (String c : content) said.add(c.strip());
        if (!chat && !said.isEmpty() && said.stream().allMatch(c -> c.matches("^[\\p{Lu}][\\p{L} .'’]{0,24}:\\s*\\S.*") && speakerKnown.test(norm(c.substring(0, c.indexOf(':'))))))
            chat = true;
        if (chat) {
            String who = "";
            for (String c : said) {
                Matcher h = CHAT_HEAD.matcher(c);
                String u = norm(c);
                if (u.length() <= 1 || UI_NOISE.contains(u)) continue;
                if (h.matches()) { who = norm(h.group(1)); continue; }
                if (!c.contains(":") || !speakerKnown.test(norm(c.substring(0, c.indexOf(':'))))) {
                    if (who.isEmpty() && c.split("\\s+").length <= 2 && !c.matches(".*[.?!,$\\d].*")) { who = u; continue; } // "Chloe" / "Ray": tên trên đầu khung chat
                    String text = unquote(c);
                    out.add(speakerKnown.test(who) ? new Line("L" + (++lineNo[0]), Kind.MSG, text, who, "", false)
                            : new Line("L" + (++lineNo[0]), Kind.SCREEN, (who.isEmpty() ? "TEXT MESSAGE" : who) + ": “" + text + "”", who, "", false));
                } else {
                    String w = norm(c.substring(0, c.indexOf(':')));
                    out.add(new Line("L" + (++lineNo[0]), Kind.MSG, unquote(c.substring(c.indexOf(':') + 1).strip()), w, "", false));
                }
            }
            return out;
        }
        List<String> parts = new ArrayList<>();
        for (String c : said) parts.add(c.replaceAll("([a-z])([A-Z][a-z])", "$1 — $2")); // "Joint SavingsAvailable balance": hai ô Word dính nhau
        out.add(new Line("L" + (++lineNo[0]), Kind.SCREEN, "TEXT ON SCREEN: " + (kind.isEmpty() ? "" : kind + ": ") + String.join(" — ", parts), "", "", false));
        return out;
    }

    /** Chữ hoa không dấu, để so tên tiếng Việt ("Nhân viên lễ tân" = "NHÂN VIÊN LỄ TÂN"). */
    public static String norm(String s) {
        if (s == null) return "";
        String t = Normalizer.normalize(s.replace('đ', 'd').replace('Đ', 'D'), Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
        return t.toUpperCase(Locale.ROOT).replaceAll("\\s+", " ").strip();
    }

    /** Có chữ có dấu kiểu tiếng Việt — dùng khi ĐỌC file Word nguồn. Kiểm bản dịch thì dùng {@link #leftoverVietnamese}. */
    public static boolean vietnamese(String s) {
        return s != null && Pattern.compile("[ăâđêôơưĂÂĐÊÔƠƯàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]", Pattern.CASE_INSENSITIVE).matcher(s).find();
    }

    /** Chữ chỉ tiếng Việt mới có (ă đ ơ ư, dấu hỏi, dấu nặng, dấu ngã trên i/u/y/e, dấu chồng): một từ là đủ kết luận. */
    private static final Pattern VI_ONLY = Pattern.compile(
            "[ăđơưĂĐƠƯảẻỉỏủỷẢẺỈỎỦỶạẹịọụỵẠẸỊỌỤỴĩũỹĨŨỸẽẼằắẳẵặầấẩẫậềếểễệồốổỗộờớởỡợừứửữựẰẮẲẴẶẦẤẨẪẬỀẾỂỄỆỒỐỔỖỘỜỚỞỠỢỪỨỬỮỰ]");
    /** Dấu mà tiếng Anh vẫn mượn (café, fiancé, crêpe, José…). */
    private static final Pattern VI_SHARED = Pattern.compile("[àáâãèéêìíòóôõùúýỳÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝỲ]");
    private static final Set<String> EN_ACCENTED = Set.of(
            "café", "cafés", "fiancé", "fiancée", "fiancés", "fiancées", "résumé", "résumés", "cliché", "clichés", "entrée", "entrées",
            "décor", "déjà", "à", "crème", "brûlée", "protégé", "protégée", "pâté", "rosé", "soirée", "soirées", "sautéed", "sauté", "purée",
            "éclair", "éclairs", "élite", "touché", "exposé", "attaché", "consommé", "matinée", "négligée", "première", "rôle", "crêpe",
            "crêpes", "fête", "tête", "flambé", "frappé", "frappés", "latté", "lattés", "maître", "née", "risqué", "outré", "passé",
            "communiqué", "appliqué", "blasé", "josé", "andré", "chloé", "renée", "zoé", "beyoncé", "hélène", "rené", "désirée",
            "cancún", "señor", "señora", "piñata", "jalapeño", "sí", "ángel", "maría", "sofía", "lucía", "garcía", "ramírez",
            "martínez", "rodríguez", "gonzález", "hernández", "pérez", "sánchez", "gómez", "díaz", "jiménez", "álvarez", "márquez");

    /**
     * Bản dịch còn sót tiếng Việt không? Trả về các từ đáng ngờ (rỗng = sạch).
     * Khác {@link #vietnamese}: chữ có dấu mà tiếng Anh vẫn dùng (Maple Corner Café, fiancé, José) không bị tính.
     * IDEA_08_12_01 (09/12/2026) từng hỏng bước "Nhập 3/4: dịch tập" vì "Café" bị coi là tiếng Việt; Claude dịch lại vẫn ghi Café → hỏng 2 lượt.
     * Từ có chữ chỉ tiếng Việt mới có → sót ngay; chỉ có dấu dùng chung → sót khi có từ 2 từ lạ như vậy trở lên.
     */
    public static List<String> leftoverVietnamese(String s) {
        List<String> strong = new ArrayList<>(), weak = new ArrayList<>();
        if (s == null) return strong;
        for (String raw : s.split("[\\s—–/-]+")) {
            String w = raw.replaceAll("^[^\\p{L}]+|[^\\p{L}]+$", "").replaceAll("['’]s$", "");
            if (w.isEmpty()) continue;
            if (VI_ONLY.matcher(w).find()) strong.add(w);
            else if (VI_SHARED.matcher(w).find() && !EN_ACCENTED.contains(w.toLowerCase(Locale.ROOT))) weak.add(w);
        }
        if (!strong.isEmpty()) { strong.addAll(weak); return strong; }
        return weak.size() >= 2 ? weak : List.of();
    }

    // ------------------------------------------------------------------ bản tiếng Anh (do Claude dịch) + ráp

    /** Tiếng Anh của một người (từ lượt dịch danh mục). */
    public record PersonEn(String id, String name, String cue, List<String> aliases, String age, String gender, String role,
                           String appearance, String voice, Map<String, String> wardrobe, Map<String, String> behavior) {
        public PersonEn(String id, String name, String cue, List<String> aliases, String age, String gender, String role,
                        String appearance, String voice, Map<String, String> wardrobe) {
            this(id, name, cue, aliases, age, gender, role, appearance, voice, wardrobe, Map.of());
        }
    }
    public record ExtraEn(String label, String cue, String channel) {}
    public record LocEn(String code, String place, String intExt) {}
    public record CatalogEn(List<PersonEn> people, List<ExtraEn> extras, Map<String, String> cues, List<LocEn> locs) {
        public LocEn loc(String code) {
            for (LocEn l : locs) if (l.code().equals(code)) return l;
            return null;
        }
        public PersonEn byId(String id) {
            for (PersonEn p : people) if (p.id().equals(id)) return p;
            return null;
        }
    }

    /** biến thể tuổi trong id engine: CHAR-GRACE-YOUNG, CHAR-DYLAN-CHILD, CHAR-JUNE-PAST … (nhóm 1 = id người chính, nhóm 2 = loại) */
    static final Pattern AGE_VARIANT = Pattern.compile("^(CHAR-[A-Z0-9]+(?:-[A-Z0-9]+)*?)-(YOUNG|YOUNGER|TEEN|CHILD|KID|BABY|LITTLE|PAST|OLD|OLDER|ELDER)(?:-[A-Z0-9]+)*$");

    /**
     * Bản khác tuổi của một người có tên và bí danh riêng (03/12/2026, IDEA01: Grace 17 tuổi, Grace 32 tuổi, Dylan lúc bé… mang cùng tên "Grace Miller",
     * nên mọi câu có chữ "Grace" kéo cả ba người vào cảnh: 28 segment cần hơn 7 ảnh, Claude ở bước PREPARE phải đổi tên và sửa cả chữ kịch bản).
     * Tên mới bắt đầu bằng một chữ không phải tên người chính (Young Grace, Little Dylan, Younger June) vì engine còn coi chữ đầu của tên là bí danh;
     * bí danh trùng tên / tên riêng của người chính bị bỏ. Người không phải biến thể giữ nguyên.
     */
    public static CatalogEn distinctAgeVariants(CatalogEn en, List<String> log) {
        List<PersonEn> out = new ArrayList<>();
        for (PersonEn p : en.people()) {
            Matcher m = AGE_VARIANT.matcher(p.id());
            PersonEn base = m.matches() ? en.byId(m.group(1)) : null;
            if (base == null) { out.add(p); continue; }
            String first = base.name().strip().split("\\s+")[0];
            String kind = m.group(2);
            String name0 = switch (kind) {
                case "CHILD", "KID", "BABY", "LITTLE" -> "Little " + first;
                case "TEEN" -> "Teen " + first;
                case "PAST", "YOUNGER" -> "Younger " + first;
                case "OLD", "OLDER", "ELDER" -> "Older " + first;
                default -> "Young " + first;
            };
            // hai bản khác tuổi cùng loại của một người: tên thứ hai khác đi (nhãn người nói không được trùng)
            String name = name0;
            for (String alt : List.of("Younger ", "Past ", "Earlier ")) {
                String n0 = name;
                if (out.stream().noneMatch(x -> norm(x.name()).equals(norm(n0)))) break;
                name = alt + first;
            }
            Set<String> baseNames = new LinkedHashSet<>();
            for (String a : base.aliases()) baseNames.add(norm(a));
            baseNames.add(norm(base.name()));
            baseNames.add(norm(first));
            for (String w : base.name().split("\\s+")) baseNames.add(norm(w));
            List<String> al = new ArrayList<>(List.of(name));
            if (p.cue() != null && !p.cue().isBlank() && !baseNames.contains(norm(p.cue())) && !norm(p.cue()).equals(norm(name))) al.add(p.cue());
            for (String a : p.aliases()) if (!a.isBlank() && !baseNames.contains(norm(a)) && al.stream().noneMatch(x -> norm(x).equals(norm(a)))) al.add(a);
            if (!norm(p.name()).equals(norm(name)) && log != null) log.add(p.id() + ": “" + p.name() + "” → “" + name + "”");
            // nhãn người nói: trống, sai khuôn hoặc trùng nhãn người chính → lấy từ tên riêng (IDEA_03_12_01: Grace 32 tuổi có nhãn sai khuôn, cả bước nhập dừng)
            String cue = p.cue() == null ? "" : p.cue().strip();
            if (cue.isEmpty() || !cue.matches("[A-Z][A-Z .'-]*") || cue.equals(base.cue())) cue = norm(name);
            out.add(new PersonEn(p.id(), name, cue, al, p.age(), p.gender(), p.role(), p.appearance(), p.voice(), p.wardrobe(), p.behavior()));
        }
        return new CatalogEn(out, en.extras(), en.cues(), en.locs());
    }

    /** Vị trí của một khối (hoặc phần tách từ dòng Lk): mã địa điểm, giờ, mã trang phục đang mặc. */
    public record Where(String loc, String time, List<String> wears) {}

    /** Bản dịch một tập: chữ tiếng Anh theo id dòng (L = hành động/chữ, N = ghi chú thoại), vị trí theo khối, các điểm tách cảnh. */
    public record EpEn(Map<String, String> text, Map<String, String> notes, Map<String, Where> blocks, Map<String, Where> splits) {}

    /** Kết quả ráp. */
    public record Built(String script, String characters, Map<String, Object> codes, String report, int spoken, int scenes) {}

    private static final Pattern TRANS_ATOM = Pattern.compile("^(?:(?:SMASH |MATCH |JUMP )?CUT(?: TO(?: BLACK| WHITE)?)?|FADE (?:OUT|IN|TO BLACK|TO WHITE)|DISSOLVE TO)[.:!]*$", Pattern.CASE_INSENSITIVE);

    /** Câu hành động không được trông như người nói ("FROM: …", "On screen: …") hay slugline / tiêu đề. */
    static String safeAction(String s) {
        String t = s.replace("**", "").replaceAll("^#+\\s*", "").replaceAll("\\s+", " ").strip();
        t = t.replaceFirst("^([^:.!?\"“]{1,42}):\\s", "$1 — ");
        if (t.matches("(?i)^(INT|EXT|I/E)[./ ].*")) t = "The scene — " + t;
        if (t.startsWith("(")) t = t.replaceFirst("^\\(([^)]*)\\)\\s*", "$1. ");
        return t;
    }

    /** Ghi chú thoại: không ngoặc, không dấu sao, không kênh off-screen/on-screen lạc (kênh do code đặt). */
    static String safeNote(String s) {
        String t = s.replaceAll("[()*\\[\\]]", " ").replace(":", " —")
                .replaceAll("(?i)\\boff[- ]?screen\\b", "off frame").replaceAll("(?i)\\bon[- ]?screen\\b", " ")
                .replaceAll("(?i)(?<![A-Za-z])(O\\.S\\.|V\\.O\\.)", " ").replaceAll("\\s+", " ").replaceAll("^[—,; ]+", "").strip();
        List<String> keep = new ArrayList<>();
        for (String part : t.split("\\s*[,;]\\s*")) {
            String p = part.strip();
            if (p.isEmpty() || p.matches("(?i)(off|on)[- ]?(screen|frame)|o\\.?s\\.?|v\\.?o\\.?|phone|on (the )?phone|tv|speaker(phone)?|radio|intercom")) continue;
            keep.add(p);
        }
        return String.join(", ", keep);
    }

    static String sceneTime(String s) {
        String t = s == null ? "" : s.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9 ,:']", " ").replaceAll("\\s+", " ").strip();
        return t.isEmpty() ? "CONTINUOUS" : t;
    }

    /**
     * Ráp bản Omni. Mỗi khối (và mỗi điểm tách) có ít nhất một dòng thành một `## Scene k: INT. PLACE — TIME`, đánh số liên tiếp trong tập
     * (khớp khóa cảnh EPnn-Sk của engine). Thoại: `**CUE (ghi chú):** lời` với lời nguyên văn từ Word.
     */
    public static Built build(Script s, Catalog cat, CatalogEn en, Map<Integer, EpEn> eps) {
        return build(s, cat, en, eps, false);
    }

    /** chữ màn hình không đọc được: model chỉ quay màn hình sáng, mờ (nâng cấp N2) */
    static final String SOFT_SCREEN = "the screen stays soft and out of focus, no words or numbers readable";

    /**
     * @param screenOverlay nâng cấp N2 (03/12/2026): tin nhắn / màn hình app / chữ thời gian không để model vẽ chữ (nó vẽ méo: "UMLAROE", "MOPEREDY");
     *                      video chỉ có màn hình sáng, mờ; chữ ghi vào codes "screenText" (cảnh + beat) để khâu dựng ghép (EditorSheets → CHU-MAN-HINH.csv)
     */
    public static Built build(Script s, Catalog cat, CatalogEn en, Map<Integer, EpEn> eps, boolean screenOverlay) {
        List<Map<String, Object>> screenText = new ArrayList<>();
        int[] beat = {0};
        StringBuilder out = new StringBuilder();
        StringBuilder rep = new StringBuilder();
        Map<String, Set<String>> codeScenes = new LinkedHashMap<>();
        Map<String, Set<String>> locScenes = new LinkedHashMap<>();
        List<String> order = new ArrayList<>();
        List<String> warn = new ArrayList<>(s.warnings);
        int spoken = 0;
        out.append("# ").append(s.title.isBlank() ? "Untitled" : s.title).append("\n\n");
        rep.append("## Đối chiếu cảnh Word → cảnh Omni\n\n| Tập | Cảnh Word | Cảnh Omni | Địa điểm | Trang phục |\n|---|---|---|---|---|\n");
        for (Episode e : s.episodes) {
            EpEn t = eps.get(e.no);
            if (t == null) throw new IllegalStateException("Thiếu bản dịch tập " + e.no + ".");
            String epId = String.format("EP%02d", e.no);
            String target = e.target.isEmpty() ? "" : " (TARGET " + e.target.replaceFirst("^0(\\d:)", "$1") + ")";
            out.append("# ").append(epId).append(" — ").append(e.title).append(target).append("\n\n");
            int k = 0;
            Where last = null;
            for (Scene scene : e.scenes) {
                List<String> keys = new ArrayList<>();
                List<String> places = new ArrayList<>();
                Set<String> wearsOf = new LinkedHashSet<>();
                for (Block b : scene.blocks) {
                    Where w = t.blocks().get(b.id);
                    if (w == null) w = last;
                    if (w == null) throw new IllegalStateException("Tập " + e.no + " " + b.id + ": thiếu địa điểm.");
                    boolean open = false;
                    for (Line l : b.lines) {
                        Where sp = t.splits().get(l.id);
                        // tách mà vẫn cùng nơi, cùng trang phục (trong cùng một cảnh Word): không có lý do mở cảnh mới
                        if (sp != null && open && sp.loc().equals(w.loc()) && new LinkedHashSet<>(sp.wears()).equals(new LinkedHashSet<>(w.wears()))) sp = null;
                        if (sp != null) { w = sp; open = false; }
                        if (l.kind == Kind.TRANS) { // dòng chuyển cảnh: chỉ là dấu chuyển (engine bỏ qua), không mở cảnh; nơi mới do tiêu đề cảnh nói
                            String tr = t.text().getOrDefault(l.id, "CUT TO:").strip().toUpperCase(Locale.ROOT);
                            out.append(TRANS_ATOM.matcher(tr).matches() ? tr : "CUT TO:").append("\n\n");
                            continue;
                        }
                        if (!open) {
                            // một cảnh chỉ có chữ tiêu đề (đã chuyển cho khâu dựng) không được rỗng: engine cần ít nhất một beat
                            if (screenOverlay && !order.isEmpty() && beat[0] == 0) out.append("The moment holds.\n\n");
                            beat[0] = 0;
                            String key = epId + "-S" + (++k);
                            keys.add(key);
                            order.add(key);
                            LocEn loc = en.loc(w.loc());
                            if (loc == null) throw new IllegalStateException("Tập " + e.no + ": mã địa điểm lạ " + w.loc());
                            String flash = "FLASHBACK".equals(b.kind) && !sceneTime(w.time()).contains("FLASHBACK") ? ", FLASHBACK" : "";
                            out.append("## Scene ").append(k).append(": ").append(loc.intExt()).append(". ").append(loc.place())
                                    .append(" — ").append(sceneTime(w.time())).append(flash).append("\n\n");
                            locScenes.computeIfAbsent(w.loc(), x -> new LinkedHashSet<>()).add(key);
                            for (String c : w.wears()) codeScenes.computeIfAbsent(c, x -> new LinkedHashSet<>()).add(key);
                            places.add(w.loc());
                            wearsOf.addAll(w.wears());
                            open = true;
                            last = w;
                        }
                        switch (l.kind) {
                            case CUE -> {
                                String cue = cueOf(en, cat, l.speaker);
                                if (cue == null) {
                                    warn.add("Tập " + e.no + " cảnh " + scene.no + ": người nói “" + l.speaker + "” không có trong danh mục — engine sẽ hỏi ở bước SPEAKERS.");
                                    cue = norm(l.speaker);
                                }
                                String note = safeNote(t.notes().getOrDefault(l.id, ""));
                                String ch = !l.channel.isEmpty() ? l.channel : extraChannel(en, l.speaker);
                                String paren = String.join(", ", java.util.stream.Stream.of(ch, note).filter(x -> x != null && !x.isBlank()).toList());
                                String said = l.text.startsWith("(") ? "— " + l.text : l.text;
                                out.append("**").append(cue).append(paren.isEmpty() ? "" : " (" + paren + ")").append(":** ").append(said).append("\n\n");
                                spoken++;
                                beat[0]++;
                            }
                            case MSG -> {
                                String who = cueOf(en, cat, l.speaker);
                                PersonEn pe = who == null ? null : en.people().stream().filter(x -> x.cue().equals(who)).findFirst().orElse(null);
                                String name = pe != null ? pe.name().split(" ")[0] : titleCase(l.speaker);
                                if (screenOverlay) {
                                    beat[0]++;
                                    out.append("A new text message from ").append(name).append(" lights up the phone screen; ").append(SOFT_SCREEN).append(".\n\n");
                                    screenText.add(overlay(screenText, e.no, epId + "-S" + k, beat[0], "Tin nhắn", name, l.text));
                                    continue;
                                }
                                out.append("A text message from ").append(name).append(" appears on the phone screen — \"").append(l.text).append("\"\n\n");
                            }
                            case SCREEN -> {
                                String txt = l.text;
                                boolean title = txt.toUpperCase(Locale.ROOT).startsWith("TEXT ON SCREEN:");
                                if (screenOverlay) {
                                    String body = title ? txt.substring(15).strip() : txt;
                                    Matcher app = Pattern.compile("^([A-Z][A-Z' ]{2,30}):\\s*(.+)$").matcher(body);
                                    boolean isApp = !title || app.matches();
                                    if (title && !app.matches()) { // chữ thời gian / tiêu đề ("LATER", "Several months later"): không có hình, chỉ ghép khi dựng
                                        screenText.add(overlay(screenText, e.no, epId + "-S" + k, Math.max(1, beat[0]), "Chữ tiêu đề", "", unquoteAll(body)));
                                        continue;
                                    }
                                    beat[0]++;
                                    String what = isApp && app.matches() ? app.group(1).strip().toLowerCase(Locale.ROOT) : "the phone";
                                    out.append("The phone screen shows ").append(what.startsWith("the ") ? what : "the " + what).append("; ").append(SOFT_SCREEN).append(".\n\n");
                                    screenText.add(overlay(screenText, e.no, epId + "-S" + k, beat[0], "Màn hình", "", unquoteAll(body)));
                                    continue;
                                }
                                if (title)
                                    out.append("On-screen text — \"").append(txt.substring(15).strip()).append("\"\n\n");
                                else out.append("On the screen — \"").append(txt).append("\"\n\n");
                            }
                            case END -> { out.append("END OF EPISODE.\n\n"); beat[0]++; }
                            default -> {
                                String a = t.text().get(l.id);
                                if (a == null || a.isBlank()) throw new IllegalStateException("Tập " + e.no + " " + l.id + ": thiếu bản dịch.");
                                out.append(safeAction(a)).append("\n\n");
                                beat[0]++;
                            }
                        }
                    }
                }
                rep.append("| ").append(e.no).append(" | ").append(scene.no).append(" ").append(clip(scene.title).replace("|", "/"))
                        .append(" | ").append(keys.isEmpty() ? "—" : String.join(", ", keys)).append(" | ")
                        .append(String.join(", ", new LinkedHashSet<>(places))).append(" | ").append(String.join(", ", wearsOf)).append(" |\n");
                if (keys.isEmpty()) warn.add("Tập " + e.no + " cảnh " + scene.no + ": không có dòng nào.");
            }
        }

        // characters.md (layout C: ### CHAR-ID — NAME + **Nhãn:**)
        StringBuilder ch = new StringBuilder("# Characters\n\n");
        Map<String, Object> chars = new LinkedHashMap<>();
        for (PersonEn p : en.people()) {
            ch.append("### ").append(p.id()).append(" — ").append(p.name()).append("\n\n");
            Set<String> al = new LinkedHashSet<>(p.aliases());
            al.removeIf(a -> a.isBlank() || norm(a).matches("(MR|MRS|MS|MISS)\\.? BENNETT|BENNETT"));
            if (!al.isEmpty()) ch.append("**Aliases:** ").append(String.join(", ", al)).append("\n\n");
            ch.append("**Script facts:** ").append(p.age().isBlank() ? "" : p.age() + " years old, ").append(p.gender()).append(". ").append(p.role()).append("\n\n");
            ch.append("**Appearance:** ").append(p.appearance()).append("\n\n");
            if (!p.voice().isBlank()) ch.append("**Voice:** ").append(p.voice()).append("\n\n");
            // hồ sơ diễn (02/12/2026): nhãn hành vi engine đọc vào `behavior` để mỗi người diễn theo tính cách riêng
            for (var lb : Acting.LABELS.entrySet()) {
                String v = p.behavior() == null ? "" : p.behavior().getOrDefault(lb.getValue(), "").strip();
                if (!v.isEmpty()) ch.append("**").append(lb.getKey()).append(":** ").append(v.replace("\n", " ")).append("\n\n");
            }
            ch.append("**Wardrobe by reference code (from the writer's catalogue; one reference image per code):**\n");
            for (var w : p.wardrobe().entrySet()) {
                Set<String> sc = codeScenes.getOrDefault(w.getKey(), Set.of());
                boolean base = w.getKey().equals(cat.rootCode(w.getKey()));
                ch.append("- ").append(w.getKey()).append(base ? " (base look)" : " (outfit variant)").append(" — scenes ")
                        .append(sc.isEmpty() ? "(none in the script)" : String.join(", ", sc)).append(": ").append(w.getValue()).append("\n");
                Map<String, Object> c = new LinkedHashMap<>();
                c.put("person", p.id());
                c.put("base", base);
                c.put("scenes", new ArrayList<>(sc));
                chars.put(w.getKey(), c);
            }
            ch.append("\n");
        }
        Map<String, Object> locs = new LinkedHashMap<>();
        for (LocEn l : en.locs()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("internal", "LOC-" + l.place().toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]+", "-").replaceAll("^-+|-+$", ""));
            m.put("place", l.intExt() + ". " + l.place());
            Loc src = cat.loc(l.code());
            m.put("name", src == null ? "" : src.name());
            m.put("scenes", new ArrayList<>(locScenes.getOrDefault(l.code(), Set.of())));
            locs.put(l.code(), m);
        }
        Map<String, Object> codes = new LinkedHashMap<>();
        codes.put("schema", "kb-codes/1");
        codes.put("chars", chars);
        codes.put("locs", locs);
        codes.put("sceneOrder", order);
        if (!screenText.isEmpty()) codes.put("screenText", screenText); // N2: chữ màn hình ghép khi dựng (EditorSheets)

        // kiểm phân bổ theo tập (sheet 05): mã có trong phân bổ mà không cảnh nào của tập dùng, và ngược lại
        for (EpAlloc a : cat.eps()) {
            String epId = String.format("EP%02d-", a.ep());
            Set<String> used = new TreeSet<>();
            for (var c : codeScenes.entrySet()) if (c.getValue().stream().anyMatch(x -> x.startsWith(epId))) used.add(c.getKey());
            for (String c : a.chars()) if (!used.contains(c)) warn.add("Tập " + a.ep() + ": phân bổ (Excel) có " + c + " nhưng không cảnh nào của tập được gán mã này.");
            for (String c : used) if (!a.chars().contains(c) && !c.contains("-FB-")) warn.add("Tập " + a.ep() + ": cảnh dùng " + c + " nhưng phân bổ (Excel) của tập không ghi mã này.");
        }
        for (Loc l : cat.locs()) if (!locScenes.containsKey(l.code())) warn.add("Địa điểm " + l.code() + " (" + l.name() + ") không được cảnh nào dùng.");

        StringBuilder head = new StringBuilder();
        head.append("- Tập: ").append(s.episodes.size()).append(" · cảnh Word: ").append(s.scenes()).append(" · cảnh Omni (kể cả hồi tưởng / phân đoạn / chuyển địa điểm): ").append(order.size()).append("\n");
        head.append("- Câu thoại (nói): ").append(spoken).append(" · tin nhắn: ").append(s.count(Kind.MSG)).append(" · chữ trên màn hình: ").append(s.count(Kind.SCREEN)).append("\n");
        head.append("- Nhân vật: ").append(en.people().size()).append(" người / ").append(chars.size()).append(" mã · địa điểm: ").append(locs.size()).append(" mã\n\n");
        if (!warn.isEmpty()) {
            head.append("## Cần xem lại (").append(warn.size()).append(")\n\n");
            for (String w : new LinkedHashSet<>(warn)) head.append("- ").append(w).append("\n");
            head.append("\n");
        }
        return new Built(out.toString().strip() + "\n", ch.toString().strip() + "\n", codes, head + rep.toString(), spoken, order.size());
    }

    /** một dòng chữ màn hình cho khâu dựng: mã T-01…, tập, cảnh engine, beat trong cảnh (đếm đoạn văn kịch bản đã ráp), loại, người gửi, chữ */
    private static Map<String, Object> overlay(List<Map<String, Object>> list, int ep, String scene, int beat, String kind, String from, String text) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", String.format("T-%02d", list.size() + 1));
        m.put("ep", ep);
        m.put("scene", scene);
        m.put("beat", beat);
        m.put("kind", kind);
        m.put("from", from);
        m.put("text", text);
        return m;
    }

    private static String unquoteAll(String s) {
        return s.strip().replaceAll("^[\"“”]+|[\"“”]+$", "").strip();
    }

    private static String titleCase(String s) {
        String t = s.toLowerCase(Locale.ROOT);
        return t.isEmpty() ? t : Character.toUpperCase(t.charAt(0)) + t.substring(1);
    }

    /** Nhãn người nói trong Word → cue tiếng Anh (null nếu không có trong danh mục). */
    static String cueOf(CatalogEn en, Catalog cat, String label) {
        String c = en.cues().get(label);
        if (c == null) c = en.cues().get(norm(label));
        if (c != null) return c;
        String n = norm(label);
        for (PersonEn p : en.people())
            if (norm(p.name()).equals(n) || norm(p.cue()).equals(n) || norm(p.name()).startsWith(n + " ")) return p.cue();
        for (ExtraEn x : en.extras()) if (norm(x.label()).equals(n)) return x.cue();
        return null;
    }

    private static String extraChannel(CatalogEn en, String label) {
        String n = norm(label);
        for (ExtraEn x : en.extras()) if (norm(x.label()).equals(n) || norm(x.cue()).equals(n)) return x.channel() == null ? "" : x.channel();
        return "";
    }

    /** Ý tưởng / brief (tiếng Việt, cho người đọc và cho bước dịch): tên phim, phần đầu (canon), mạch drama + ghi chú từng tập. */
    public static String idea(Script s) {
        StringBuilder b = new StringBuilder("# ").append(s.title).append("\n\n");
        boolean skip = false;
        for (String p : s.preface) {
            if (p.startsWith("HƯỚNG DẪN ĐỌC")) { skip = true; continue; }
            if (p.startsWith("### ")) skip = false;
            if (!skip) b.append(p.startsWith("### ") ? "\n" + p + "\n" : p + "\n");
        }
        for (Episode e : s.episodes) {
            b.append("\n## Tập ").append(e.no).append(" — ").append(e.title).append(e.target.isEmpty() ? "" : " (" + e.target + ")").append("\n");
            for (String n : e.notes) b.append(n.startsWith("### ") ? n.substring(4) + "\n" : n + "\n");
        }
        return b.toString().strip() + "\n";
    }

    /** Mô tả ngắn để xem trước khi nhập. */
    public static String describe(Files2 f, Script s, Catalog c) {
        long people = c.people().stream().map(p -> c.engineId(p.code())).distinct().count();
        return "kịch bản Word " + f.docx().getFileName() + " + danh mục Excel " + f.xlsx().getFileName() + " · “" + s.title + "” · "
                + s.episodes.size() + " tập · " + s.scenes() + " cảnh · " + s.count(Kind.CUE) + " câu thoại · " + people + " nhân vật / "
                + c.wears().size() + " mã trang phục · " + c.locs().size() + " địa điểm"
                + (s.warnings.isEmpty() ? "" : " · " + s.warnings.size() + " điểm cần xem lại");
    }
}
