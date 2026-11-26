package studio.script;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFRun;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** Bộ biên kịch (Word + Excel): đọc bằng code, ráp bản Omni, thoại giữ nguyên từng chữ. Không gọi Claude. */
class KbSourceTest {

    @TempDir
    Path tmp;

    private static void para(XWPFDocument d, String style, String text) {
        XWPFParagraph p = d.createParagraph();
        if (style != null) p.setStyle(style);
        String[] parts = text.split("\n");
        XWPFRun r = p.createRun();
        for (int i = 0; i < parts.length; i++) {
            if (i > 0) r.addBreak();
            r.setText(parts[i], i);
        }
    }

    private Path docx() throws Exception {
        XWPFDocument d = new XWPFDocument();
        para(d, "Title", "TEST FILM");
        para(d, null, "HƯỚNG DẪN ĐỌC");
        para(d, "Heading3", "CANON TÀI CHÍNH");
        para(d, null, "- $500,000 đã chuyển.");
        para(d, "Heading1", "TẬP 1 — CAUGHT!");
        para(d, null, "Thời lượng mục tiêu: 02:00");
        para(d, null, "@CHAR-ANNA-1 — ANNA (30 tuổi)");
        para(d, "Heading2", "CẢNH 1 — BẮT QUẢ TANG!");
        para(d, null, "00:00–00:18 | Phòng ngủ – Chiều muộn");
        para(d, null, "Cửa bật mở!");
        para(d, null, "ANNA (mắt mở lớn, nhìn và nói với Ben cùng lúc):");
        para(d, null, "\"BEN?! WHAT THE HELL?!\"");
        para(d, null, "BEN (OFF-SCREEN — CÙNG LÚC máy quay chuyển sang Anna):\n\"I can explain—\"");
        para(d, null, "FLASHBACK — 2–3 GIÂY, BUỔI TỐI");
        para(d, null, "Ben hôn cô giúp việc trong bếp.");
        para(d, null, "CẮT MẠNH VỀ HIỆN TẠI.");
        para(d, null, "Anna khóc.");
        para(d, null, "ANNA (nói với Ben qua điện thoại):");
        para(d, null, "“Don't call me.”");
        para(d, null, "Một email hiện lên:");
        para(d, null, "FROM: BEN STONE");
        para(d, null, "\"I'm sorry.\"");
        para(d, null, "BEN:");
        para(d, null, "\"Please answer.\"");
        para(d, null, "DC STRATEGIC PARTNERS");
        para(d, "Heading2", "CẢNH 2 — TÙ");
        para(d, null, "02:00–02:20 | Một năm sau");
        para(d, "Heading3", "I. NHÂN VẬT VÀ TRANG PHỤC");
        para(d, null, "@CHAR-BEN-PRISON-1 — BEN (40 tuổi)");
        para(d, "Heading3", "III. KỊCH BẢN CHI TIẾT");
        para(d, "Heading3", "PHÂN ĐOẠN 1 — PHÒNG GIAM");
        para(d, null, "Bối cảnh: @LOC-CELL-1.");
        para(d, null, "TEXT ON SCREEN: ONE YEAR LATER");
        para(d, null, "QUẢN GIÁO (lạnh lùng):");
        para(d, null, "\"Lights out.\"");
        para(d, null, "HẾT TẬP 1.");
        Path f = tmp.resolve("KICH_BAN.docx");
        try (OutputStream o = Files.newOutputStream(f)) { d.write(o); }
        return f;
    }

    private static void rows(XSSFWorkbook wb, String name, String[]... rows) {
        Sheet sh = wb.createSheet(name);
        for (int i = 0; i < rows.length; i++) {
            Row r = sh.createRow(i);
            for (int j = 0; j < rows[i].length; j++) r.createCell(j).setCellValue(rows[i][j]);
        }
    }

    private Path xlsx() throws Exception {
        XSSFWorkbook wb = new XSSFWorkbook();
        rows(wb, "01 Nhan vat", new String[]{"TEST", "DANH MỤC"},
                new String[]{"Tên nhân vật", "Mã nhân vật gốc", "Tuổi", "Giới tính", "Ngoại hình / nhận diện khóa", "Trang phục / phụ kiện", "Vai trò / tính cách", "Phạm vi xuất hiện", "Lưu ý"},
                new String[]{"Anna Stone", "@CHAR-ANNA-1", "30", "Nữ", "tóc đen", "sơ mi kem", "vợ", "T1", ""},
                new String[]{"Ben Stone", "@CHAR-BEN-1", "40", "Nam", "cao", "áo thun đen", "chồng", "T1", ""},
                new String[]{"Ben Stone", "@CHAR-BEN-PRISON-1", "41", "Nam", "giữ nhận diện", "đồ tù cam", "tù", "T1 C2", ""},
                new String[]{"Quản giáo", "@CHAR-GUARD-1", "45", "Nữ", "tóc ngắn", "đồng phục xám", "quản giáo", "T1 C2", "Có thoại"});
        rows(wb, "02 Trang phuc", new String[]{"TRANG PHỤC"},
                new String[]{"Nhân vật", "Mã sử dụng", "Mã nhận diện gốc", "Trang phục / phụ kiện / tóc", "Tập & cảnh", "Trạng thái mã"},
                new String[]{"Anna Stone", "@CHAR-ANNA-1", "@CHAR-ANNA-1", "sơ mi kem", "T1", "Mã gốc"},
                new String[]{"Ben Stone", "@CHAR-BEN-1", "@CHAR-BEN-1", "áo thun đen", "T1", "Mã gốc"},
                new String[]{"Ben Stone", "@CHAR-BEN-PRISON-1", "@CHAR-BEN-1", "đồ tù cam", "T1 C2", "Mã gốc"},
                new String[]{"Quản giáo", "@CHAR-GUARD-1", "@CHAR-GUARD-1", "đồng phục xám", "T1 C2", "Mã gốc"});
        rows(wb, "03 Dia diem", new String[]{"ĐỊA ĐIỂM"},
                new String[]{"Mã địa điểm", "Tên bối cảnh", "Cụm địa điểm", "Chi tiết đã mô tả trong nguồn", "Thời điểm / ánh sáng", "Tập / cảnh", "Trạng thái mã"},
                new String[]{"@LOC-BEDROOM-1", "Phòng ngủ", "Nhà", "giường", "chiều", "T1 C1", "Mã gốc"},
                new String[]{"@LOC-KITCHEN-1", "Bếp", "Nhà", "quầy", "tối", "T1 C1", "Mã đề xuất"},
                new String[]{"@LOC-CELL-1", "Phòng giam", "Nhà tù", "song sắt", "lạnh", "T1 C2", "Mã gốc"});
        rows(wb, "05 Phan bo theo tap", new String[]{"PHÂN BỔ"},
                new String[]{"Tập", "Tên tập", "Thời lượng", "Mã nhân vật (đầu tập/cảnh)", "Mã địa điểm (khai báo + đối chiếu cảnh)", "Ghi chú continuity / vai phụ"},
                new String[]{"1", "CAUGHT!", "02:00", "@CHAR-ANNA-1\n@CHAR-BEN-1\n@CHAR-BEN-PRISON-1\n@CHAR-GUARD-1", "@LOC-BEDROOM-1\n@LOC-CELL-1", ""});
        Path f = tmp.resolve("DANH_MUC.xlsx");
        try (OutputStream o = Files.newOutputStream(f)) { wb.write(o); }
        return f;
    }

    /** Bản "dịch" giả: giữ chữ gốc, gán địa điểm theo khối — đủ để kiểm cấu trúc (bộ đọc Omni không đòi tiếng Anh). */
    static KbSource.EpEn fake(KbSource.Episode e, Map<String, KbSource.Where> where, Map<String, KbSource.Where> splits) {
        Map<String, String> text = new LinkedHashMap<>(), notes = new LinkedHashMap<>();
        for (KbSource.Line l : e.lines()) {
            if (l.kind == KbSource.Kind.CUE) notes.put(l.id, "to someone, " + KbSource.norm(l.note));
            else if (l.kind == KbSource.Kind.TRANS) text.put(l.id, "SMASH CUT TO:");
            else text.put(l.id, KbSource.norm(l.text).toLowerCase());
        }
        return new KbSource.EpEn(text, notes, where, splits);
    }

    static KbSource.CatalogEn fakeEn(KbSource.Catalog cat) {
        Map<String, List<KbSource.Wear>> by = new LinkedHashMap<>();
        for (KbSource.Wear w : cat.wears()) by.computeIfAbsent(cat.engineId(w.code()), k -> new ArrayList<>()).add(w);
        List<KbSource.PersonEn> people = new ArrayList<>();
        for (var e : by.entrySet()) {
            KbSource.Person p = cat.person(e.getValue().get(0).root());
            String name = KbSource.norm(p.name());
            Map<String, String> wd = new LinkedHashMap<>();
            for (KbSource.Wear w : e.getValue()) wd.put(w.code(), KbSource.norm(w.wardrobe()).toLowerCase());
            String cue = name.split(" ")[0].equals("QUAN") ? "MATRON" : name.split(" ")[0];
            people.add(new KbSource.PersonEn(e.getKey(), cue.equals("MATRON") ? "Matron" : p.name(), cue, List.of(p.name(), "Mrs. Stone"), p.age(), "woman", "role", "look", "voice (proposed)", wd));
        }
        List<KbSource.LocEn> locs = new ArrayList<>();
        for (KbSource.Loc l : cat.locs()) locs.add(new KbSource.LocEn(l.code(), KbSource.norm(l.name()), "INT"));
        return new KbSource.CatalogEn(people, List.of(), Map.of("QUẢN GIÁO", "MATRON"), locs);
    }

    @Test
    void readsWordAndExcelAndBuildsOmniInputKeepingDialogueVerbatim() throws Exception {
        KbSource.Files2 f = KbSource.find(docx().getParent().resolve(xlsx().getFileName()));
        assertNotNull(f);
        KbSource.Catalog cat = KbSource.readCatalog(f.xlsx());
        assertEquals(4, cat.people().size());
        assertEquals("CHAR-BEN", cat.engineId("CHAR-BEN-PRISON-1"));
        assertEquals(3, cat.locs().size());
        assertEquals(List.of("CHAR-ANNA-1", "CHAR-BEN-1", "CHAR-BEN-PRISON-1", "CHAR-GUARD-1"), cat.ep(1).chars());

        KbSource.Script s = KbSource.parse(KbSource.readDocx(f.docx()), label -> KbImportService.known(cat, label));
        assertEquals("TEST FILM", s.title);
        assertEquals(1, s.episodes.size());
        KbSource.Episode e = s.episodes.get(0);
        assertEquals("02:00", e.target);
        assertEquals(2, e.scenes.size());
        assertEquals(4, s.count(KbSource.Kind.CUE), "ANNA ×2, BEN (OFF-SCREEN, cùng đoạn văn có ngắt dòng), QUẢN GIÁO");
        assertEquals(1, s.count(KbSource.Kind.MSG), "BEN: + dòng ngoặc kép = tin nhắn");
        assertTrue(s.count(KbSource.Kind.SCREEN) >= 4, "FROM:, email, DC STRATEGIC PARTNERS, TEXT ON SCREEN");
        List<String> kinds = e.scenes.get(0).blocks.stream().map(b -> b.kind).toList();
        assertEquals(List.of("SCENE", "FLASHBACK", "RESUME"), kinds);
        assertEquals("PART", e.scenes.get(1).blocks.get(1).kind);
        KbSource.Line phone = e.lines().stream().filter(l -> l.kind == KbSource.Kind.CUE && l.phone).findFirst().orElseThrow();
        assertEquals("Don't call me.", phone.text, "ngoặc kép cong bị bỏ, chữ giữ nguyên");

        Map<String, KbSource.Where> where = new LinkedHashMap<>();
        List<KbSource.Block> bl = e.blocks();
        where.put(bl.get(0).id, new KbSource.Where("LOC-BEDROOM-1", "LATE AFTERNOON", List.of("CHAR-ANNA-1", "CHAR-BEN-1")));
        where.put(bl.get(1).id, new KbSource.Where("LOC-KITCHEN-1", "NIGHT", List.of("CHAR-BEN-1")));
        where.put(bl.get(2).id, new KbSource.Where("LOC-BEDROOM-1", "CONTINUOUS", List.of("CHAR-ANNA-1", "CHAR-BEN-1")));
        where.put(bl.get(4).id, new KbSource.Where("LOC-CELL-1", "ONE YEAR LATER", List.of("CHAR-BEN-PRISON-1", "CHAR-GUARD-1")));
        KbSource.Built b = KbSource.build(s, cat, fakeEn(cat), Map.of(1, fake(e, where, Map.of())));
        String sc = b.script();
        assertTrue(sc.contains("# EP01 — CAUGHT! (TARGET 2:00)"), sc);
        assertTrue(sc.contains("## Scene 1: INT. PHONG NGU — LATE AFTERNOON"), sc);
        assertTrue(sc.contains("## Scene 2: INT. BEP — NIGHT, FLASHBACK"), sc);
        assertTrue(sc.contains("## Scene 3: INT. PHONG NGU — CONTINUOUS"), sc);
        assertTrue(sc.contains("## Scene 4: INT. PHONG GIAM — ONE YEAR LATER"), sc);
        assertTrue(sc.contains("**ANNA (to someone,"), sc);
        assertTrue(sc.contains(":** BEN?! WHAT THE HELL?!"), "thoại nguyên văn, không ngoặc kép bao ngoài");
        assertTrue(sc.contains("**ANNA (on phone, to someone"), "điện thoại → kênh on phone");
        assertFalse(sc.contains("OFF-SCREEN"), "OFF-SCREEN không thành kênh của engine");
        assertTrue(sc.contains("off frame"), sc);
        assertTrue(sc.contains("**MATRON (to someone"), sc);
        assertTrue(sc.contains("On the screen — \"FROM: BEN STONE\""), "FROM: không thành người nói");
        assertTrue(sc.contains("A text message from Ben appears on the phone screen — \"Please answer.\""), sc);
        assertTrue(sc.contains("On-screen text — \"ONE YEAR LATER\""), sc);
        assertTrue(sc.contains("END OF EPISODE."), sc);
        assertEquals(4, b.spoken());
        assertEquals(4, b.scenes());

        String ch = b.characters();
        assertTrue(ch.contains("### CHAR-BEN — Ben Stone"), ch);
        assertTrue(ch.contains("- CHAR-BEN-PRISON-1 (outfit variant) — scenes EP01-S4"), ch);
        assertTrue(ch.contains("- CHAR-BEN-1 (base look) — scenes EP01-S1, EP01-S2, EP01-S3"), ch);
        assertFalse(ch.contains("Mrs. Stone") && ch.contains("Mrs. Bennett"), "alias họ chung không lọt");
        @SuppressWarnings("unchecked") Map<String, Object> locs = (Map<String, Object>) b.codes().get("locs");
        assertTrue(locs.containsKey("LOC-KITCHEN-1"));
    }

    @Test
    void twoRootCodesWithTheSameStemAreTwoPeople() {
        List<KbSource.Wear> w = List.of(
                new KbSource.Wear("Quản giáo nam", "CHAR-COURT-GUARD-1", "CHAR-COURT-GUARD-1", "", "", ""),
                new KbSource.Wear("Quản giáo nữ", "CHAR-COURT-GUARD-2", "CHAR-COURT-GUARD-2", "", "", ""),
                new KbSource.Wear("Marcus", "CHAR-MARCUS-1", "CHAR-MARCUS-1", "", "", ""),
                new KbSource.Wear("Marcus", "CHAR-MARCUS-3", "CHAR-MARCUS-1", "", "", ""));
        KbSource.Catalog c = new KbSource.Catalog(List.of(), w, List.of(), List.of(), List.of());
        assertEquals("CHAR-COURT-GUARD", c.engineId("CHAR-COURT-GUARD-1"));
        assertEquals("CHAR-COURT-GUARD-B", c.engineId("CHAR-COURT-GUARD-2"));
        assertEquals("CHAR-MARCUS", c.engineId("CHAR-MARCUS-3"), "biến thể trang phục vẫn là cùng người");
    }

    @Test
    void actionLinesNeverLookLikeCuesOrSluglines() {
        assertEquals("FROM — EVELYN", KbSource.safeAction("FROM: EVELYN"));
        assertEquals("On screen — the total", KbSource.safeAction("On screen: the total"));
        assertEquals("She says \"wait: now\" and leaves.", KbSource.safeAction("She says \"wait: now\" and leaves."));
        assertTrue(KbSource.safeAction("INT. KITCHEN").startsWith("The scene — "));
        assertEquals("to Maya, camera on Marcus — he stares", KbSource.safeNote("to Maya, (camera on Marcus: he stares), off-screen"));
    }

    /**
     * Mẫu thật (không bắt buộc): KB_SAMPLE = thư mục có Word + Excel; OMNI_DIR = thư mục engine Omni.
     * Ráp bằng bản dịch giả rồi cho bộ đọc của Omni kiểm: số câu thoại đọc được = số câu trong Word.
     */
    @Test
    void realSampleThroughOmniReader() throws Exception {
        String sample = System.getenv("KB_SAMPLE"), omni = System.getenv("OMNI_DIR");
        if (sample == null || omni == null) return;
        KbImportService.Loaded L = KbImportService.load(Path.of(sample));
        KbSource.CatalogEn en = fakeEn(L.catalog());
        Map<String, String> cues = new LinkedHashMap<>();
        for (KbSource.Episode e : L.script().episodes)
            for (KbSource.Line l : e.lines())
                if (l.kind == KbSource.Kind.CUE) cues.put(l.speaker, KbSource.cueOf(en, L.catalog(), l.speaker) == null ? KbSource.norm(l.speaker).replace(" ", "") : KbSource.cueOf(en, L.catalog(), l.speaker));
        en = new KbSource.CatalogEn(en.people(), en.extras(), cues, en.locs());
        Map<Integer, KbSource.EpEn> eps = new LinkedHashMap<>();
        for (KbSource.Episode e : L.script().episodes) {
            Map<String, KbSource.Where> where = new LinkedHashMap<>();
            KbSource.EpAlloc a = L.catalog().ep(e.no);
            String loc = a != null && !a.locs().isEmpty() ? a.locs().get(0) : L.catalog().locs().get(0).code();
            for (KbSource.Block b : e.blocks()) where.put(b.id, new KbSource.Where(loc, "DAY", a == null ? List.of() : a.chars()));
            eps.put(e.no, fake(e, where, Map.of()));
        }
        KbSource.Built b = KbSource.build(L.script(), L.catalog(), en, eps);
        Path in = tmp.resolve("in");
        Files.createDirectories(in);
        Files.writeString(in.resolve("final script.md"), b.script(), StandardCharsets.UTF_8);
        Files.writeString(in.resolve("characters.md"), b.characters(), StandardCharsets.UTF_8);
        Files.writeString(Path.of(sample).resolve("..").normalize().resolve("kb-test-report.md"), b.report() + "\n\n" + b.script(), StandardCharsets.UTF_8);
        Path tool = Path.of(omni, "production-template", "tools", "parse-source.mjs");
        AgentTools.ProcResult r = AgentTools.exec(List.of("node", tool.toString(), "--dry", "--script", in.resolve("final script.md").toString(),
                "--characters", in.resolve("characters.md").toString()), tool.getParent(), null, 2);
        System.out.println(AgentTools.tail(r.out(), 4000));
        assertFalse(r.out().contains("input errors"), r.out());
        assertTrue(r.out().contains("\"lines\":" + b.spoken()) || r.out().contains("\"lines\": " + b.spoken()), "Omni phải đọc đúng " + b.spoken() + " câu: " + AgentTools.tail(r.out(), 1500));
    }
}
