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

    /** Bản dịch giả: nhãn "DR. BROOKS" / "DETECTIVE CARTER" → người có họ trùng chữ cuối (bước dịch thật do Claude gán). */
    static String fakeCue(KbSource.CatalogEn en, String label) {
        String[] w = KbSource.norm(label).split(" ");
        String last = w[w.length - 1];
        for (KbSource.PersonEn p : en.people()) if (KbSource.norm(p.name()).endsWith(" " + last) && KbSource.norm(p.name()).startsWith(w[0].replace(".", "").substring(0, 1))) return p.cue();
        for (KbSource.PersonEn p : en.people()) if (KbSource.norm(p.name()).endsWith(" " + last)) return p.cue();
        return en.people().get(0).cue();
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
            String first = name.split(" ")[0];
            boolean shared = by.keySet().stream().filter(k -> !k.equals(e.getKey())).map(k -> KbSource.norm(cat.person(by.get(k).get(0).root()).name()).split(" ")[0]).anyMatch(first::equals);
            String cue = first.equals("QUAN") ? "MATRON" : shared ? name.replace("1", "ONE").replace("2", "TWO").replace("3", "THREE").replaceAll("[^A-Z ]", "").strip() : first;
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
        assertNull(b.codes().get("screenText"), "không bật N2: như cũ");
    }

    /** nâng cấp N2 (03/12/2026): chữ màn hình ghép khi dựng — video chỉ có màn hình sáng, mờ; chữ vào codes "screenText" với cảnh + beat */
    @Test
    void screenTextGoesToTheEditorNotIntoThePicture() throws Exception {
        KbSource.Files2 f = KbSource.find(docx().getParent().resolve(xlsx().getFileName()));
        KbSource.Catalog cat = KbSource.readCatalog(f.xlsx());
        KbSource.Script s = KbSource.parse(KbSource.readDocx(f.docx()), label -> KbImportService.known(cat, label));
        KbSource.Episode e = s.episodes.get(0);
        Map<String, KbSource.Where> where = new LinkedHashMap<>();
        List<KbSource.Block> bl = e.blocks();
        where.put(bl.get(0).id, new KbSource.Where("LOC-BEDROOM-1", "LATE AFTERNOON", List.of("CHAR-ANNA-1", "CHAR-BEN-1")));
        where.put(bl.get(1).id, new KbSource.Where("LOC-KITCHEN-1", "NIGHT", List.of("CHAR-BEN-1")));
        where.put(bl.get(2).id, new KbSource.Where("LOC-BEDROOM-1", "CONTINUOUS", List.of("CHAR-ANNA-1", "CHAR-BEN-1")));
        where.put(bl.get(4).id, new KbSource.Where("LOC-CELL-1", "ONE YEAR LATER", List.of("CHAR-BEN-PRISON-1", "CHAR-GUARD-1")));
        KbSource.Built off = KbSource.build(s, cat, fakeEn(cat), Map.of(1, fake(e, where, Map.of())));
        KbSource.Built on = KbSource.build(s, cat, fakeEn(cat), Map.of(1, fake(e, where, Map.of())), true);
        String sc = on.script();
        assertFalse(sc.contains("Please answer.") || sc.contains("ONE YEAR LATER\"") || sc.contains("FROM: BEN STONE"), "không chữ nào trong ngoặc cho model vẽ: " + sc);
        assertTrue(sc.contains("A new text message from Ben lights up the phone screen; " + KbSource.SOFT_SCREEN + "."), sc);
        assertEquals(off.spoken(), on.spoken(), "thoại giữ nguyên");
        assertEquals(off.scenes(), on.scenes(), "cảnh giữ nguyên");
        for (String l : off.script().split("\n")) // mọi dòng thoại của bản thường có y nguyên trong bản N2
            if (l.startsWith("**")) assertTrue(sc.contains(l), "thoại đổi: " + l);
        @SuppressWarnings("unchecked") List<Map<String, Object>> st = (List<Map<String, Object>>) on.codes().get("screenText");
        assertNotNull(st);
        assertTrue(st.stream().anyMatch(x -> "Tin nhắn".equals(x.get("kind")) && "Please answer.".equals(x.get("text")) && "Ben".equals(x.get("from"))), st.toString());
        assertTrue(st.stream().anyMatch(x -> "Chữ tiêu đề".equals(x.get("kind")) && "ONE YEAR LATER".equals(x.get("text")) && "EP01-S4".equals(x.get("scene"))), st.toString());
        assertTrue(st.stream().anyMatch(x -> "Màn hình".equals(x.get("kind")) && String.valueOf(x.get("text")).contains("BEN STONE")), st.toString());
        assertEquals("T-01", st.get(0).get("id"));
        assertTrue(st.stream().allMatch(x -> ((Integer) x.get("beat")) >= 1));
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

    /** Mẫu 2 (EPISODE / SCENE Heading 3 / slugline / VO / video / HOOK / END OF EPISODE) đọc song song với mẫu 1. */
    @Test
    void secondLayoutEpisodeSceneSluglineAndChannels() {
        List<KbSource.Para> ps = List.of(
                new KbSource.Para("Title", "THE SECOND LIFE"),
                new KbSource.Para("Heading 1", "EPISODE 01 – THE LAST BETRAYAL"),
                new KbSource.Para("normal", "Thời lượng dự kiến: 2:07–2:40 (phút:giây)."),
                new KbSource.Para("Heading 2", "4. KỊCH BẢN CHI TIẾT"),
                new KbSource.Para("Heading 3", "SCENE 1 – HOOK"),
                new KbSource.Para("normal", "INT. HOSPITAL ROOM – EVENING"),
                new KbSource.Para("normal", "Characters: CHAR-AUDREY-1, CHAR-TESSA-1."),
                new KbSource.Para("normal", "Location: LOC-01."),
                new KbSource.Para("normal", "HOOK"),
                new KbSource.Para("normal", "TEXT: “OCTOBER 18, 2025”"),
                new KbSource.Para("normal", "TESSA (nhếch mép cười, nhìn và nói với Audrey cùng lúc): “Don't worry, sweetheart.”"),
                new KbSource.Para("normal", "NỘI DUNG HIỂN THỊ TRÊN MÀN HÌNH ĐIỆN THOẠI: tin nhắn mới"),
                new KbSource.Para("normal", "MARCUS"),
                new KbSource.Para("normal", "“Come home tomorrow.”"),
                new KbSource.Para("Heading 3", "SCENE 2 – FLASHBACK"),
                new KbSource.Para("normal", "INT. HAYES HOLDINGS CEO OFFICE – DAY"),
                new KbSource.Para("normal", "AUDREY (VO – INTERNAL MONOLOGUE, giọng đau đớn): “I gave up my own career.”"),
                new KbSource.Para("normal", "FEMALE GUEST 2 (ghé sát nhóm khách): “Poor Marcus.”"),
                new KbSource.Para("normal", "MARCUS (VOICE OFF-SCREEN FROM VIDEO): “You really don't remember?”"),
                new KbSource.Para("normal", "ELEANOR (VOICE OFF-SCREEN, giọng nhẹ nhàng): “Audrey, darling!”"),
                new KbSource.Para("normal", "CUT TO BLACK."),
                new KbSource.Para("normal", "END OF EPISODE 01."));
        KbSource.Script s = KbSource.parse(ps, l -> l.equals("MARCUS") || l.equals("AUDREY"));
        assertEquals(1, s.episodes.size());
        KbSource.Episode e = s.episodes.get(0);
        assertEquals("2:40", e.target);
        assertEquals(2, e.scenes.size());
        KbSource.Block b1 = e.scenes.get(0).blocks.get(0), b2 = e.scenes.get(1).blocks.get(0);
        assertEquals("INT. HOSPITAL ROOM – EVENING", b1.place);
        assertEquals("FLASHBACK", b2.kind);
        assertTrue(b1.meta.contains("HOOK"));
        List<KbSource.Kind> k1 = b1.lines.stream().map(l -> l.kind).toList();
        assertEquals(List.of(KbSource.Kind.SCREEN, KbSource.Kind.CUE, KbSource.Kind.ACTION, KbSource.Kind.MSG), k1);
        assertEquals("TEXT ON SCREEN: OCTOBER 18, 2025", b1.lines.get(0).text);
        assertEquals("Come home tomorrow.", b1.lines.get(3).text);
        List<String> ch = b2.lines.stream().filter(l -> l.kind == KbSource.Kind.CUE).map(l -> l.channel).toList();
        assertEquals(List.of("V.O.", "", "TV", "off-screen"), ch);
        assertEquals("FEMALE GUEST 2", b2.lines.get(1).speaker);
        assertEquals(KbSource.Kind.TRANS, b2.lines.get(4).kind);
        assertEquals(KbSource.Kind.END, b2.lines.get(5).kind);
        assertTrue(s.warnings.isEmpty(), s.warnings.toString());
    }

    /**
     * IDEA_01_09_12 EP02-SC06 (13/12/2026): "MONTAGE (…): “Evelyn phân tích…”" — nhãn không phải nhân vật, lời tiếng Việt là mô tả cảnh.
     * Bản cũ coi là thoại giữ nguyên văn, prompt EP02-S3 còn nguyên câu tiếng Việt. Giờ thành hành động (được dịch); thoại thật vẫn là thoại.
     */
    @Test
    void montageLabelWithVietnameseIsActionNotDialogue() {
        List<KbSource.Para> ps = List.of(
                new KbSource.Para("Heading 1", "EP02 — THE CLIMB | Leo lên"),
                new KbSource.Para("normal", "Tập / thời lượng:  02/15 | Dự kiến 01:40"),
                new KbSource.Para("Heading 1", "EP02-SC06 — NHỮNG NĂM SAU"),
                new KbSource.Para("normal", "INT. Căn hộ thuê / MONTAGE các năm sau | Quá khứ"),
                new KbSource.Para("normal", "MONTAGE (Ánh mắt nhìn thẳng, giọng nói rõ ràng): “Evelyn phân tích ba đơn hàng nhỏ; Thomas mang hợp đồng về.”"),
                new KbSource.Para("normal", "EVELYN (mỉm cười): “We did it.”"));
        KbSource.Script s = KbSource.parse(ps, l -> l.equals("EVELYN"));
        KbSource.Block b = s.episodes.get(0).scenes.get(0).blocks.get(0);
        assertEquals(List.of(KbSource.Kind.ACTION, KbSource.Kind.CUE), b.lines.stream().map(l -> l.kind).toList());
        assertTrue(b.lines.get(0).text.startsWith("MONTAGE: Evelyn phân tích"), b.lines.get(0).text);
        assertEquals("We did it.", b.lines.get(1).text);
        assertTrue(s.warnings.stream().anyMatch(w -> w.contains("MONTAGE")), s.warnings.toString());
    }

    /**
     * Mẫu 6 (IDEA_01_09_12 THE QUIET HEIRESS, 11/12/2026): tập "EP01 — THE BETRAYAL | Sự phản bội" (Heading 1), "Tập / thời lượng:  01/15 | Dự kiến 01:38",
     * nhãn đầu cảnh có chú thích tiếng Việt ("OPENING STATE — Vị trí ban đầu:", "SPATIAL LAYOUT — Bố cục:", "Trang phục / đạo cụ / lưu ý gốc:").
     * Bản cũ dừng ở "không thấy tiêu đề tập"; sau khi nhận tập, 150 dòng ghi chú đầu cảnh thành hành động trên hình.
     */
    @Test
    void form3Sample6EpisodeAndSceneNotes() {
        List<KbSource.Para> ps = List.of(
                new KbSource.Para("Title", "THE QUIET HEIRESS"),
                new KbSource.Para("normal", "FORM 3 / 04 • EPISODE OVERVIEW"),
                new KbSource.Para("Heading 1", "EP01 — THE BETRAYAL | Sự phản bội"),
                new KbSource.Para("normal", "Tập / thời lượng:  01/15 | Dự kiến 01:38 (chưa đọc thử)"),
                new KbSource.Para("Heading 1", "EP01-SC01 — BẮT GẶP NGOẠI TÌNH"),
                new KbSource.Para("normal", "TIMECODE / DURATION:  00:00–00:24 | 24s ước tính"),
                new KbSource.Para("normal", "INT. Khách sạn – phòng VIP | Tối"),
                new KbSource.Para("normal", "LOCATION:  @LOC-01"),
                new KbSource.Para("normal", "SPATIAL LAYOUT — Bố cục:  Cửa, sofa, bàn đặt điện thoại"),
                new KbSource.Para("normal", "OPENING STATE — Vị trí ban đầu:  Evelyn mở cửa với bó hoa."),
                new KbSource.Para("normal", "Trang phục / đạo cụ / lưu ý gốc:  Nhân vật: Evelyn, Thomas."),
                new KbSource.Para("Heading 2", "KỊCH BẢN CHI TIẾT — Nội dung nhìn thấy / nghe thấy"),
                new KbSource.Para("normal", "BEAT 01 — ACTION / DIALOGUE  | 24s dự kiến"),
                new KbSource.Para("normal", "Evelyn mở cửa, bước vào với bó hoa trên tay."),
                new KbSource.Para("normal", "EVELYN (mắt mở lớn, nhìn và nói với Thomas cùng lúc): “Thomas?”"),
                new KbSource.Para("Heading 2", "CLOSING STATE & HANDOFF — Nội bộ"),
                new KbSource.Para("normal", "Continuity:  Evelyn ở ngưỡng cửa."));
        KbSource.Script s = KbSource.parse(ps, l -> true);
        assertEquals(1, s.episodes.size());
        KbSource.Episode e = s.episodes.get(0);
        assertEquals("THE BETRAYAL", e.title, "tên tập: phần tiếng Anh trước dấu |");
        assertEquals("01:38", e.target);
        assertEquals(1, e.scenes.size(), "dòng cảnh EP01-SC01 không bị đọc thành tập mới");
        KbSource.Block b = e.scenes.get(0).blocks.get(0);
        assertEquals("00:00–00:24", b.timing);
        assertTrue(b.meta.stream().anyMatch(m -> m.startsWith("OPENING STATE — Vị trí ban đầu:")) && b.meta.stream().anyMatch(m -> m.startsWith("SPATIAL LAYOUT"))
                && b.meta.stream().anyMatch(m -> m.startsWith("Trang phục / đạo cụ")), b.meta.toString());
        assertEquals(List.of(KbSource.Kind.ACTION, KbSource.Kind.CUE), b.lines.stream().map(l -> l.kind).toList(), "ghi chú đầu cảnh không thành hành động");
        assertTrue(s.warnings.isEmpty(), s.warnings.toString());
    }

    /**
     * Mẫu 4 "FORM 3" (THE SECOND FACE, 07/12/2026): Word "EPxx-SCyy – TÊN" + dòng đầu cảnh, Excel CHAR_MASTER / LOC_MASTER / EPISODE_MAP.
     * Bản cũ đọc ra 0 cảnh và lấy người từ TRANG_PHUC / ASSET_USE (địa điểm thành người "LOC", "LOC-B"), bước dịch danh mục hỏng 3 lượt.
     */
    @Test
    void form3LayoutWordAndExcel() throws Exception {
        XSSFWorkbook wb = new XSSFWorkbook();
        rows(wb, "TONG_QUAN", new String[]{"THE SECOND FACE — V3 FORM 3", "GIÁ TRỊ"});
        String[] head = {"Mã nhân vật / extras", "Mã gốc nhận diện", "Loại", "Tên / tuổi / chiều cao", "Nhận diện cố định", "Trang phục / phụ kiện master", "Xuất hiện (FORM 3)"};
        rows(wb, "CHAR_MASTER", head,
                new String[]{"@CHAR-ELENA-1", "@CHAR-ELENA-1", "CHAR", "Elena / 43\nChiều cao: 1m68", "tóc đen ngang vai", "váy lụa trắng kem", "EP01-SC01"},
                new String[]{"@CHAR-ELENA-2", "@CHAR-ELENA-1", "CHAR", "Elena / 43\nChiều cao: 1m68", "tóc đen ngang vai", "áo bệnh nhân", "EP02-SC01"},
                new String[]{"@CHAR-EVELYN-1", "@CHAR-ELENA-1", "CHAR", "Evelyn / 43\nChiều cao: 1m68", "cùng gương mặt Elena", "váy đen", "EP02-SC01"},
                new String[]{"@CHAR-MARCUS-1", "@CHAR-MARCUS-1", "CHAR", "Marcus / 46\nChiều cao: 1m90", "cao", "vest đen", "EP01-SC01"},
                new String[]{"@CHAR-OFFICER-1", "@CHAR-OFFICER-1", "CHAR", "Cảnh sát / 35\nChiều cao: chưa khóa", "nam", "đồng phục", "EP02-SC01"},
                new String[]{"@CHAR-OFFICER-2", "@CHAR-OFFICER-2", "CHAR", "Cảnh sát / 32\nChiều cao: chưa khóa", "nữ", "đồng phục", "EP02-SC01"},
                new String[]{"@EXTRAS-01", "@EXTRAS-01", "EXTRAS", "Cứu hộ", "Số lượng chưa khóa", "áo cam", "EP02-SC01"});
        rows(wb, "TRANG_PHUC", new String[]{"Mã cảnh", "Tập", "Mã nhân vật", "Mã gốc nhận diện", "Tên / tuổi / chiều cao", "Trang phục & phụ kiện master"},
                new String[]{"EP01-SC01", "EP01", "@LOC-01", "@LOC-01", "x", "y"});
        rows(wb, "LOC_MASTER", new String[]{"Mã", "Tên / INT–EXT", "Kiến trúc / bố cục", "Biến thể / thời điểm", "Xuất hiện (FORM 3)"},
                new String[]{"@LOC-01", "Boong du thuyền / EXT", "sàn gỗ", "NIGHT – DAY 0", "EP01-SC01"},
                new String[]{"@LOC-02", "Phòng bệnh / INT", "giường bệnh", "FLASHBACK / DAY 2", "EP02-SC01"});
        rows(wb, "EPISODE_MAP", new String[]{"Tập", "Tên tập EN", "Story time", "Thời lượng mục tiêu", "Số cảnh", "Số BEAT", "Mã CHAR/EXTRAS", "Mã LOC"},
                new String[]{"EP01", "THE BETRAYAL", "DAY 0", "02:15", "1", "1", "@CHAR-ELENA-1; @CHAR-MARCUS-1", "@LOC-01"});
        Path x = tmp.resolve("REGISTER.xlsx");
        try (OutputStream o = Files.newOutputStream(x)) { wb.write(o); }
        KbSource.Catalog cat = KbSource.readCatalog(x);
        assertEquals(List.of("CHAR-ELENA", "CHAR-ELENA", "CHAR-EVELYN", "CHAR-MARCUS", "CHAR-OFFICER", "CHAR-OFFICER-B"),
                cat.wears().stream().map(w -> cat.engineId(w.code())).toList(), "Evelyn là người riêng dù mã gốc nhận diện là Elena; không có người LOC");
        assertEquals("CHAR-ELENA-1", cat.rootCode("CHAR-ELENA-2"));
        assertEquals("Elena", cat.person("CHAR-ELENA-1").name());
        assertEquals("43", cat.person("CHAR-ELENA-1").age());
        assertTrue(cat.person("CHAR-EVELYN-1").look().contains("CHAR-ELENA-1"), cat.person("CHAR-EVELYN-1").look());
        assertEquals(List.of("EXTRAS-01"), cat.extras().stream().map(KbSource.Extra::code).toList());
        assertEquals(List.of("LOC-01", "LOC-02"), cat.locs().stream().map(KbSource.Loc::code).toList());
        assertEquals("02:15", cat.ep(1).duration());

        List<KbSource.Para> ps = List.of(
                new KbSource.Para("normal", "FORM 3 / 01"),
                new KbSource.Para("Title", "MASTER AI DRAMA SCREENPLAY"),
                new KbSource.Para("Heading 1", "THE SECOND FACE – GƯƠNG MẶT THỨ HAI"),
                new KbSource.Para("Heading 1", "MASTER REFERENCE 01"),
                new KbSource.Para("Heading 1", "EPISODE 01 – THE BETRAYAL"),
                new KbSource.Para("normal", "Tập / thời lượng mục tiêu: 01/15 | 02:15 • Dự kiến sau rà thoại: chưa đọc thử."),
                new KbSource.Para("Heading 2", "I. EPISODE OVERVIEW — Tổng quan tập"),
                new KbSource.Para("normal", "@CHAR-ELENA-1: Elena, 43 tuổi."),
                new KbSource.Para("normal", "FORM 3 / 05"),
                new KbSource.Para("Heading 2", "EP01-SC01 – NGUY HIỂM GIỮA BIỂN ĐÊM"),
                new KbSource.Para("normal", "TIMECODE / DURATION: 00:00–00:08 | 8s mục tiêu"),
                new KbSource.Para("normal", "EXT. PRIVATE YACHT – DECK – NIGHT – DAY 0"),
                new KbSource.Para("normal", "STORY TIME: NIGHT – DAY 0"),
                new KbSource.Para("normal", "LOCATION: @LOC-01"),
                new KbSource.Para("normal", "CHARACTERS: @CHAR-ELENA-1, @CHAR-MARCUS-1"),
                new KbSource.Para("normal", "OPENING STATE: Elena đứng bên lan can."),
                new KbSource.Para("Heading 3", "KỊCH BẢN CHI TIẾT — Nội dung nhìn thấy / nghe thấy"),
                new KbSource.Para("normal", "BEAT 01 — MỞ CẢNH / HOOK | 00:00–00:08 (8s dự kiến)"),
                new KbSource.Para("normal", "Elena đứng bên lan can."),
                new KbSource.Para("normal", "ELENA (hoảng hốt, nhìn và nói với Marcus cùng lúc): “Marcus... WHAT ARE YOU DOING?!”"),
                new KbSource.Para("normal", "MARCUS (V.O., nói với Zola qua điện thoại): “She found out.”"),
                new KbSource.Para("normal", "CUT TO BLACK."),
                new KbSource.Para("normal", "TEXT ON SCREEN"),
                new KbSource.Para("normal", "“He wanted her fortune.”"),
                new KbSource.Para("normal", "Hắn muốn chiếm đoạt tài sản của cô."),
                new KbSource.Para("normal", "END OF EPISODE 1."),
                new KbSource.Para("Heading 3", "CLOSING STATE & HANDOFF — Nội bộ, không lên hình"),
                new KbSource.Para("normal", "Continuity: Elena lùi lại."),
                new KbSource.Para("normal", "FORM 3 / 05"),
                new KbSource.Para("Heading 2", "EP01-SC02 – HỒI TƯỞNG — BỆNH VIỆN"),
                new KbSource.Para("normal", "TIMECODE / DURATION: 00:08–00:20 | 12s mục tiêu"),
                new KbSource.Para("normal", "INT. HOSPITAL – PRIVATE ROOM – AFTERNOON – DAY 2"),
                new KbSource.Para("normal", "STORY TIME: FLASHBACK / AFTERNOON – DAY 2"),
                new KbSource.Para("Heading 3", "KỊCH BẢN CHI TIẾT — Nội dung nhìn thấy / nghe thấy"),
                new KbSource.Para("normal", "Elena nằm trên giường bệnh."));
        KbSource.Script s = KbSource.parse(ps, l -> KbImportService.known(cat, l));
        assertEquals("THE SECOND FACE", s.title);
        assertEquals(1, s.episodes.size());
        KbSource.Episode e = s.episodes.get(0);
        assertEquals("02:15", e.target);
        assertEquals(2, e.scenes.size());
        KbSource.Block b1 = e.scenes.get(0).blocks.get(0), b2 = e.scenes.get(1).blocks.get(0);
        assertEquals("EXT. PRIVATE YACHT – DECK – NIGHT – DAY 0", b1.place);
        assertEquals("00:00–00:08", b1.timing);
        assertTrue(b1.meta.contains("LOCATION: @LOC-01") && b1.meta.contains("Continuity: Elena lùi lại."), b1.meta.toString());
        assertTrue(b1.meta.stream().anyMatch(m -> m.startsWith("BEAT 01")), b1.meta.toString());
        assertEquals(List.of(KbSource.Kind.ACTION, KbSource.Kind.CUE, KbSource.Kind.CUE, KbSource.Kind.TRANS, KbSource.Kind.SCREEN, KbSource.Kind.END),
                b1.lines.stream().map(l -> l.kind).toList(), "dấu trang FORM 3, dòng đầu cảnh, BEAT, bản dịch chữ màn hình và phần CLOSING STATE không thành beat");
        assertEquals("Marcus... WHAT ARE YOU DOING?!", b1.lines.get(1).text);
        assertEquals("V.O.", b1.lines.get(2).channel);
        assertEquals("TEXT ON SCREEN: He wanted her fortune.", b1.lines.get(4).text);
        assertEquals("FLASHBACK", b2.kind);
        assertEquals("INT. HOSPITAL – PRIVATE ROOM – AFTERNOON – DAY 2", b2.place);
        assertEquals(1, b2.lines.size());
        assertTrue(s.warnings.isEmpty(), s.warnings.toString());
    }

    /**
     * Mẫu 6 (IDEA_01_09_12): TONG_QUAN ghi tên "Evelyn Wren / Marlowe / 36; 1m72", biến thể "Gốc: @CHAR-EVELYN-1" + dòng nhận diện + trang phục.
     * Bản cũ: 77 mã thành 77 người → bước dịch danh mục xin ~70.000 token, câu trả lời bị cắt, 125 lỗi "person … is missing".
     */
    @Test
    void form3RegisterSample6RootsAndSlashLabels() throws Exception {
        XSSFWorkbook wb = new XSSFWorkbook();
        rows(wb, "TONG_QUAN", new String[]{"DANH MỤC TẤT CẢ 153 MÃ TÀI NGUYÊN"}, new String[]{"Mô tả"}, new String[]{""},
                new String[]{"ID", "Loại", "Tên / nhãn gốc", "Mô tả / quy định", "Trạng thái nguồn", "Cảnh theo metadata", "Số cảnh"},
                new String[]{"@CHAR-EVELYN-1", "CHAR", "Evelyn Wren / Marlowe / 36; 1m72", "Tóc nâu sẫm, mắt sâu\nVáy midi kem; nhẫn cưới", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-EVELYN-2", "CHAR", "Evelyn Wren / Marlowe / 21", "Gốc: @CHAR-EVELYN-1\nTóc nâu sẫm, mắt sâu\n21 tuổi; sơ mi cotton trắng, jeans", "NEW", "EP02-SC04", "1"},
                new String[]{"@CHAR-THOMAS-1", "CHAR", "Thomas Wren / 40", "Chưa khóa ngoại hình\nVest navy", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-MC-1", "CHAR", "MC / Chưa nêu", "Chưa khóa ngoại hình\nTrang phục MC chưa nêu", "NEW", "EP01-SC03", "1"},
                new String[]{"@LOC-01", "LOC", "Khách sạn – phòng VIP / INT", "cửa, sofa", "NEW", "EP01-SC01", "1"});
        rows(wb, "SCENE_MAP", new String[]{"MAPPING"}, new String[]{""}, new String[]{""},
                new String[]{"Episode", "Scene ID", "Tên cảnh", "Timecode / duration", "Story time", "CHAR", "EXTRAS", "LOC", "PROP", "VIDEO", "Lưu ý"},
                new String[]{"EP01", "EP01-SC01", "BẮT GẶP", "00:00–00:24", "Tối", "@CHAR-EVELYN-1", "", "@LOC-01", "", "NONE", ""});
        Path x = tmp.resolve("FORM6.xlsx");
        try (OutputStream o = Files.newOutputStream(x)) { wb.write(o); }
        KbSource.Catalog cat = KbSource.readCatalog(x);
        assertEquals("CHAR-EVELYN-1", cat.rootCode("CHAR-EVELYN-2"), "Gốc: @mã → biến thể của người đó");
        assertEquals(cat.engineId("CHAR-EVELYN-1"), cat.engineId("CHAR-EVELYN-2"), "một người, hai mã");
        assertEquals(3, cat.wears().stream().map(w -> cat.engineId(w.code())).distinct().count(), "Evelyn, Thomas, MC");
        KbSource.Person e1 = cat.person("CHAR-EVELYN-1"), e2 = cat.person("CHAR-EVELYN-2");
        assertEquals("Evelyn Wren", e1.name());
        assertEquals("36", e1.age());
        assertTrue(e1.look().contains("Chiều cao: 1m72"), e1.look());
        assertEquals("21", e2.age());
        assertEquals("Tóc nâu sẫm, mắt sâu", e2.look());
        assertEquals("21 tuổi; sơ mi cotton trắng, jeans", e2.wear());
        assertEquals("MC", cat.person("CHAR-MC-1").name());
        assertEquals("", cat.person("CHAR-MC-1").age(), "“Chưa nêu” không phải tuổi");
    }

    /**
     * Mẫu 8 (IDEA_11_12_01 SECRET BRIDE, 15/12/2026): sheet "Tong_Quan", tên "Victoria Hale • 44 • 1,69 m", mô tả một dòng
     * "Mã gốc: @CHAR-VICTORIA-1 | Nhận diện: … | Trang phục / phụ kiện: …". Bản cũ: 48 mã thành 48 người → Nhập 2/4 hỏng sau 3 lượt.
     */
    @Test
    void form3RegisterSample8BulletLabelsAndBarDesc() throws Exception {
        XSSFWorkbook wb = new XSSFWorkbook();
        rows(wb, "Tong_Quan", new String[]{"DANH MỤC TẤT CẢ 148 MÃ TÀI NGUYÊN"}, new String[]{"Nguồn"},
                new String[]{"ID", "Loại", "Tên / nhãn gốc", "Mô tả / quy định", "Trạng thái nguồn", "Cảnh theo metadata", "Số cảnh"},
                new String[]{"@CHAR-VICTORIA-1", "CHAR", "Victoria Hale • 44 • 1,69 m", "Nhận diện: Da nâu ấm, mắt nâu. | Trang phục / phụ kiện: đồng phục buồng phòng navy.", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-GUARD-1", "CHAR", "Vệ sĩ A & B • 32–38 • 1,85–1,90 m", "Nhận diện: A da sáng. | Trang phục / phụ kiện: vệ sĩ A, suit đen.", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-VICTORIA-2", "CHAR", "Victoria Hale • 44 • 1,69 m", "Mã gốc: @CHAR-VICTORIA-1 | Nhận diện: Da nâu ấm, mắt nâu. | Trang phục / phụ kiện: cardigan be.", "NEW", "EP02-SC01", "1"},
                new String[]{"@CHAR-CLERK-1", "CHAR", "Viên chức/chủ lễ • 45 • 1,68 m", "Nhận diện: Thân thiện. | Trang phục / phụ kiện: suit trung tính.", "NEW", "EP03-SC02", "1"},
                new String[]{"@LOC-01", "LOC", "Grand Sterling – VIP corridor / INT", "thảm đỏ", "NEW", "EP01-SC01", "1"});
        rows(wb, "Scene_Map", new String[]{"MAPPING 48 CẢNH"}, new String[]{""},
                new String[]{"Episode", "Scene ID", "Tên cảnh", "Timecode / duration", "Story time", "CHAR", "EXTRAS", "LOC", "PROP", "VIDEO", "Lưu ý"},
                new String[]{"EP01", "EP01-SC01", "THE WRONG GUEST", "00:00–00:55", "Ngày 1", "@CHAR-VICTORIA-1", "", "@LOC-01", "", "", ""});
        Path x = tmp.resolve("FORM8.xlsx");
        try (OutputStream o = Files.newOutputStream(x)) { wb.write(o); }
        KbSource.Catalog cat = KbSource.readCatalog(x);
        assertEquals("CHAR-VICTORIA-1", cat.rootCode("CHAR-VICTORIA-2"), "Mã gốc: @mã → biến thể");
        assertEquals(3, cat.wears().stream().map(w -> cat.engineId(w.code())).distinct().count(), "Victoria, vệ sĩ, viên chức");
        KbSource.Person v1 = cat.person("CHAR-VICTORIA-1");
        assertEquals("Victoria Hale", v1.name());
        assertEquals("44", v1.age());
        assertTrue(v1.look().startsWith("Da nâu ấm, mắt nâu.") && v1.look().contains("1,69 m"), v1.look());
        assertEquals("đồng phục buồng phòng navy.", v1.wear());
        assertEquals("cardigan be.", cat.person("CHAR-VICTORIA-2").wear());
        assertEquals("Viên chức/chủ lễ", cat.person("CHAR-CLERK-1").name());
        assertEquals("32–38", cat.person("CHAR-GUARD-1").age());
    }

    /**
     * Mẫu 9 (IDEA_12_12_01 TWELVE YEARS AWAY, 16/12/2026): nhãn "Grace / 43 tuổi (mốc gốc)", biến thể chỉ ghi "Giữ nhận diện nhân vật gốc."
     * (không kèm mã) rồi "Trang phục / biến thể: …". Bản cũ: 37 mã thành 37 người → Nhập 2/4 hỏng ("cue ADWOA is used twice").
     */
    @Test
    void form3RegisterSample9KeepIdentityWithoutCode() throws Exception {
        XSSFWorkbook wb = new XSSFWorkbook();
        rows(wb, "Tong_Quan", new String[]{"DANH MỤC TẤT CẢ 139 MÃ TÀI NGUYÊN"}, new String[]{"Nguồn"}, new String[]{""},
                new String[]{"ID", "Loại", "Tên / nhãn gốc", "Mô tả / quy định", "Trạng thái nguồn", "Cảnh theo metadata", "Số cảnh"},
                new String[]{"@CHAR-GRACE-1", "CHAR", "Grace / 43 tuổi (mốc gốc)", "người giúp việc, 12 năm ở Mỹ.\nTrang phục / biến thể: Đồng phục chăm sóc.", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-GRACE-2", "CHAR", "Grace / 43 tuổi (mốc gốc)", "Giữ nhận diện nhân vật gốc.\nTrang phục / biến thể: Đồng phục dọn vệ sinh cũ.", "NEW", "EP04-SC01", "1"},
                new String[]{"@CHAR-GRACE-7", "CHAR", "Grace / 31 tuổi", "Giữ nhận diện nhân vật gốc.\nTrang phục / biến thể: Năm 2014, váy vàng nhạt.", "NEW", "EP08-SC03", "1"},
                new String[]{"@CHAR-ESI-1", "CHAR", "Esi / 14 → 15 → 17 tuổi (mốc gốc)", "con gái Grace.\nTrang phục / biến thể: Áo phông.", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-ESI-5", "CHAR", "Esi / 15 tuổi", "Giữ nhận diện nhân vật gốc.\nTrang phục / biến thể: Sơ mi trắng, váy xanh đậm.", "NEW", "EP09-SC02", "1"},
                new String[]{"@CHAR-ROSA-1", "CHAR", "Rosa", "đồng nghiệp dọn vệ sinh.\nTrang phục / biến thể: Chưa khóa.", "NEW", "EP04-SC01", "1"},
                new String[]{"@CHAR-ROSA-2", "CHAR", "Rosa", "Giữ nhận diện nhân vật gốc.\nTrang phục / biến thể: Áo len màu mận.", "NEW", "EP15-SC04", "1"},
                new String[]{"@LOC-01", "LOC", "INT. Phòng ngủ Evelyn", "Giường, bàn cạnh giường", "NEW", "EP01-SC01", "1"});
        rows(wb, "Scene_Map", new String[]{"MAPPING 48 CẢNH"}, new String[]{""}, new String[]{""},
                new String[]{"Episode", "Scene ID", "Tên cảnh", "Timecode / duration", "Story time", "CHAR", "EXTRAS", "LOC", "PROP", "VIDEO", "Lưu ý"},
                new String[]{"EP01", "EP01-SC01", "Đừng trở về", "00:00–01:05 | 65s", "", "@CHAR-GRACE-1; @CHAR-ESI-1", "", "@LOC-01", "", "", ""});
        Path x = tmp.resolve("FORM9.xlsx");
        try (OutputStream o = Files.newOutputStream(x)) { wb.write(o); }
        KbSource.Catalog cat = KbSource.readCatalog(x);
        assertEquals("CHAR-GRACE-1", cat.rootCode("CHAR-GRACE-2"));
        assertEquals("CHAR-ESI-1", cat.rootCode("CHAR-ESI-5"));
        assertEquals("15", cat.person("CHAR-ESI-5").age(), "tuổi theo nhãn của biến thể");
        assertEquals("CHAR-ROSA-1", cat.rootCode("CHAR-ROSA-2"));
        assertEquals("43", cat.person("CHAR-GRACE-1").age());
        assertEquals("Đồng phục dọn vệ sinh cũ.", cat.person("CHAR-GRACE-2").wear());
        assertEquals("Áo len màu mận.", cat.person("CHAR-ROSA-2").wear());
        // Grace 31 tuổi (hồi tưởng 2014) kém 12 tuổi: bản khác tuổi, người riêng (cùng nét mặt) như mẫu 7
        assertEquals(4, cat.wears().stream().map(w -> cat.engineId(w.code())).distinct().count(), "Grace, Grace trẻ, Esi, Rosa");
    }

    /** Mẫu 9 Word: "Tập / thời lượng mục tiêu — 01/15 | 02:50 • …" (gạch dài thay dấu hai chấm). */
    @Test
    void form3Sample9EpisodeTargetWithDash() {
        KbSource.Script s = KbSource.parse(List.of(
                new KbSource.Para("Heading 1", "EPISODE 01 – DON'T COME BACK"),
                new KbSource.Para("normal", "Tập / thời lượng mục tiêu — 01/15 | 02:50 • Dự kiến sau rà thoại: xem kiểm tra từng cảnh"),
                new KbSource.Para("Heading 1", "EP01-SC01 – Đừng trở về"),
                new KbSource.Para("normal", "LOCATION:  @LOC-01"),
                new KbSource.Para("normal", "Grace ngồi cạnh giường.")), l -> true);
        assertEquals("02:50", s.episodes.get(0).target);
    }

    /** Mẫu 8 Word: beat "EP01-SC01-B01 • HOOK | 00:00–00:25" (Heading 3) là nhãn beat trong cảnh, không phải cảnh mới (bản cũ: "Tập 1 B1: thiếu địa điểm"). */
    @Test
    void form3Sample8BeatHeadingsStayInScene() {
        KbSource.Script s = KbSource.parse(List.of(
                new KbSource.Para("Heading 1", "EP01 – THE MAN IN ROOM 1808"),
                new KbSource.Para("normal", "Tập / thời lượng dự kiến:  01/22 | 02:00 • Mục tiêu riêng / sau đọc thử: chưa chốt"),
                new KbSource.Para("Heading 1", "EP01-SC01 – THE WRONG GUEST"),
                new KbSource.Para("normal", "TIMECODE / DURATION:  00:00–00:55 | 55s"),
                new KbSource.Para("normal", "INT. GRAND STERLING – VIP CORRIDOR"),
                new KbSource.Para("normal", "LOCATION:  @LOC-01"),
                new KbSource.Para("Heading 2", "KỊCH BẢN CHI TIẾT — Nội dung nhìn thấy / nghe thấy"),
                new KbSource.Para("Heading 3", "EP01-SC01-B01  •  HOOK / THREAT  |  00:00–00:25 (25s)"),
                new KbSource.Para("normal", "Thang máy mở."),
                new KbSource.Para("normal", "SCARLETT (giọng gấp; nhìn và nói với VICTORIA): “Get him inside.”"),
                new KbSource.Para("Heading 3", "EP01-SC01-B02  •  DANGER / CHOICE  |  00:25–00:55 (30s)"),
                new KbSource.Para("normal", "Victoria tiến đến cửa."),
                new KbSource.Para("Heading 2", "CLOSING STATE & HANDOFF — Nội bộ, không lên hình"),
                new KbSource.Para("normal", "Continuity:  Victoria đứng gần Martin.")), l -> true);
        KbSource.Episode e = s.episodes.get(0);
        assertEquals("02:00", e.target);
        assertEquals(1, e.scenes.size(), "beat không thành cảnh mới");
        assertEquals(1, e.blocks().size());
        KbSource.Block b = e.blocks().get(0);
        assertEquals("INT. GRAND STERLING – VIP CORRIDOR", b.place);
        assertEquals(3, b.lines.size(), b.lines.toString());
    }

    /**
     * Mẫu 7 (IDEA_01_10_12, THE PRICE OF BEING FAMILY, 14/12/2026): Excel "DENISE CARTER (38 → 43)", biến thể chỉ ghi "Denise" + "38 tuổi; đồ tang";
     * Word: BEAT là Heading 3, "TIMECODE / STORY TIME:", "SPATIAL LAYOUT & OPENING STATE — …", "PHẢN ỨNG BỔ SUNG (…):", "CLOSING STATE & HANDOFF" chữ thường.
     * Bản cũ: 40 người (danh mục tiếng Anh bị cắt, "cue DENISE is used twice") và 0 câu thoại.
     */
    @Test
    void form3Sample7VariantsAndHeading3Beats() throws Exception {
        XSSFWorkbook wb = new XSSFWorkbook();
        rows(wb, "TONG_QUAN", new String[]{"DANH MỤC"}, new String[]{"Mô tả"}, new String[]{""},
                new String[]{"ID", "Loại", "Tên / nhãn gốc", "Mô tả / quy định", "Trạng thái nguồn", "Cảnh theo metadata", "Số cảnh"},
                new String[]{"@CHAR-DENISE-1", "CHAR", "DENISE CARTER (38 → 43)", "DENISE CARTER (38 → 43): mẹ đơn thân, thợ may. | Ngoại hình/trang phục chưa khóa.", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-LORRAINE-1", "CHAR", "LORRAINE CARTER / HAYES (42)", "LORRAINE CARTER / HAYES (42): chị gái Denise.", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-DENISE-2", "CHAR", "Denise", "38 tuổi; đồ tang", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-DENISE-6", "CHAR", "Denise", "Denise 19 tuổi; hồi tưởng, trang phục chưa khóa", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-DENISE-7", "CHAR", "Denise", "Denise 29 tuổi; hồi tưởng", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-JASMINE-1", "CHAR", "JASMINE (19 → 24)", "JASMINE (19 → 24): con gái Denise.", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-JASMINE-5", "CHAR", "Jasmine", "Jasmine 10 tuổi; hồi tưởng", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-CUSTOMER-2", "CHAR", "Khách đòi hoàn cọc", "Khách đòi hoàn cọc qua điện thoại", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-CUSTOMER-1", "CHAR", "Khách hàng", "Khách hàng; khác khách tiệm may", "NEW", "EP01-SC01", "1"},
                new String[]{"@LOC-01", "LOC", "INT. Phòng ăn Carter", "INT. Phòng ăn Carter — bàn ăn", "NEW", "EP01-SC01", "1"});
        rows(wb, "Scene_Map", new String[]{"MAPPING 45 CẢNH"}, new String[]{""}, new String[]{""},
                new String[]{"Episode", "Scene ID", "Tên cảnh", "Timecode / duration", "Story time", "CHAR", "EXTRAS", "LOC", "PROP", "VIDEO", "Lưu ý"},
                new String[]{"EP01", "EP01-SC01", "Đuổi khỏi nhà", "00:00–00:45", "Ngày 1", "@CHAR-DENISE-1", "", "@LOC-01", "", "", ""});
        Path x = tmp.resolve("FORM7.xlsx");
        try (OutputStream o = Files.newOutputStream(x)) { wb.write(o); }
        KbSource.Catalog cat = KbSource.readCatalog(x);
        assertEquals("Denise Carter", cat.person("CHAR-DENISE-1").name());
        assertEquals("38 → 43", cat.person("CHAR-DENISE-1").age());
        assertEquals("Lorraine Carter / Hayes", cat.person("CHAR-LORRAINE-1").name());
        assertEquals("CHAR-DENISE-1", cat.rootCode("CHAR-DENISE-2"), "“Denise” + 38 tuổi = trang phục của Denise");
        assertEquals("CHAR-DENISE-1", cat.rootCode("CHAR-DENISE-7"), "29 tuổi (chênh 9) = vẫn là Denise");
        assertEquals("38 tuổi; đồ tang", cat.person("CHAR-DENISE-2").wear());
        assertEquals("CHAR-DENISE-YOUNG", cat.engineId("CHAR-DENISE-6"), "19 tuổi = bản khác tuổi, người riêng");
        assertEquals("CHAR-JASMINE-CHILD", cat.engineId("CHAR-JASMINE-5"));
        assertNotEquals(cat.engineId("CHAR-CUSTOMER-1"), cat.engineId("CHAR-CUSTOMER-2"), "hai vai khách khác nhau");
        assertEquals(7, cat.wears().stream().map(w -> cat.engineId(w.code())).distinct().count(), "Denise, Young Denise, Lorraine, Jasmine, Little Jasmine, 2 khách");

        List<KbSource.Para> ps = new ArrayList<>(List.of(
                new KbSource.Para("Heading 1", "EPISODE 01 — HAPPY BIRTHDAY, MOM"),
                new KbSource.Para("", "Chúc mừng sinh nhật mẹ | 02:00 dự toán | Ngày 1"),
                new KbSource.Para("Heading 2", "EP01-SC01 — Đuổi khỏi nhà"),
                new KbSource.Para("", "INT. PHÒNG ĂN NHÀ CARTER – CHIỀU"),
                new KbSource.Para("", "TIMECODE / STORY TIME: 00:00–00:45 | 45s dự toán; Ngày 1"),
                new KbSource.Para("", "LOCATION: @LOC-01"),
                new KbSource.Para("", "SPATIAL LAYOUT & OPENING STATE — Bàn ăn, bánh ở giữa."),
                new KbSource.Para("", "PHẢN ỨNG BỔ SUNG (đúng nhịp hành động): Jasmine nhìn sang Lorraine, nụ cười tắt."),
                new KbSource.Para("Heading 3", "KỊCH BẢN CHI TIẾT"),
                new KbSource.Para("Heading 3", "BEAT 01 — ACTION / HOOK"),
                new KbSource.Para("", "Lorraine đặt bản định giá trước mặt mẹ."),
                new KbSource.Para("", "LORRAINE (nhếch môi, nhìn và nói với Denise cùng lúc): “You've got until the end of the month.”"),
                new KbSource.Para("Heading 3", "BEAT 02 — REACTION / HANDOFF"),
                new KbSource.Para("", "DENISE (môi mím, nhìn và nói với Lorraine cùng lúc): “It's her birthday.”"),
                new KbSource.Para("", "JUDGE (VOICE ONLY – không hiện hình, giọng nghiêm, ngoài khung): “Sentenced.”"),
                new KbSource.Para("", "CLOSING STATE & HANDOFF — Nội bộ: Denise đặt dao xuống."),
                new KbSource.Para("", "DURATION CHECK: 12 từ thoại.")));
        KbSource.Script s = KbSource.parse(ps, l -> true);
        assertEquals("02:00", s.episodes.get(0).target);
        KbSource.Block b = s.episodes.get(0).scenes.get(0).blocks.get(0);
        assertEquals("00:00–00:45", b.timing);
        assertEquals(List.of(KbSource.Kind.ACTION, KbSource.Kind.CUE, KbSource.Kind.ACTION, KbSource.Kind.CUE, KbSource.Kind.CUE),
                b.lines.stream().map(l -> l.kind).toList(), b.lines.toString());
        assertEquals("Jasmine nhìn sang Lorraine, nụ cười tắt.", b.lines.get(2).text, "phản ứng ở đầu beat REACTION");
        assertEquals("off-screen", b.lines.get(4).channel);
        assertTrue(b.meta.stream().anyMatch(m -> m.startsWith("SPATIAL LAYOUT")) && b.meta.stream().anyMatch(m -> m.startsWith("CLOSING STATE"))
                && b.meta.stream().anyMatch(m -> m.startsWith("DURATION CHECK")), b.meta.toString());
        assertTrue(s.warnings.isEmpty(), s.warnings.toString());
    }

    /** Mẫu 5 (THE PRICE OF A FREE LUNCH): Excel TONG_QUAN (tiêu đề cột ở dòng 4) + SCENE_MAP; Word FORM 3 có "CÙNG LÚC (diễn xuất):", "KỊCH BẢN CHI TIẾT" / "CLOSING STATE" là Heading 2. */
    @Test
    void form3RegisterLayout() throws Exception {
        XSSFWorkbook wb = new XSSFWorkbook();
        rows(wb, "TONG_QUAN", new String[]{"DANH MỤC TẤT CẢ 98 MÃ TÀI NGUYÊN"}, new String[]{"Mô tả lấy từ Master Reference"}, new String[]{""},
                new String[]{"ID", "Loại", "Tên / nhãn gốc", "Mô tả / quy định", "Trạng thái nguồn", "Cảnh theo metadata", "Số cảnh"},
                new String[]{"@CHAR-LORETTA-1", "CHAR", "Loretta Washington, nữ 52, 1m65", "Black American, tóc xoăn đen búi thấp\n polo xanh teal, tạp dề xám", "NEW", "EP01-SC01", "1"},
                new String[]{"@CHAR-LORETTA-2", "CHAR", "Loretta Washington, nữ 52, 1m65", "Giữ nhận diện @CHAR-LORETTA-1\n cardigan xanh olive, áo kem", "NEW", "EP04-SC02", "1"},
                new String[]{"@CHAR-PHARM-1", "CHAR", "nữ 40, 1m65, tóc nâu búi", "áo blouse trắng, áo xanh nhạt\n dược sĩ.", "NEW", "EP05-SC01", "1"},
                new String[]{"@CHAR-SECURITY-1", "CHAR", "nam 45, 1m82, Black American", "tóc cắt ngắn, đồng phục an ninh navy\n Theo mô tả gốc", "NEW", "EP08-SC03", "1"},
                new String[]{"@EXTRAS-01", "EXTRAS", "học sinh 11–14 tuổi", "học sinh, cặp cũ.\n không trùng nhân vật có mã riêng.", "NEW", "EP01-SC02", "1"},
                new String[]{"@LOC-01", "LOC", "bếp căng tin / INT", "bếp căng tin, quầy inox", "NEW", "EP01-SC01", "1"},
                new String[]{"@PROP-01", "PROP", "khay mì", "khay nhựa", "NEW", "EP01-SC01", "1"});
        rows(wb, "SCENE_MAP", new String[]{"MAPPING 45 CẢNH"}, new String[]{""}, new String[]{""},
                new String[]{"Episode", "Scene ID", "Tên cảnh", "Timecode / duration", "Story time", "CHAR", "EXTRAS", "LOC", "PROP", "VIDEO", "Lưu ý"},
                new String[]{"EP01", "EP01-SC01", "VẾT SỐT", "00:00–00:42", "Mar 2", "@CHAR-LORETTA-1", "", "@LOC-01", "@PROP-01", "NONE", ""});
        Path x = tmp.resolve("FORM5.xlsx");
        try (OutputStream o = Files.newOutputStream(x)) { wb.write(o); }
        KbSource.Catalog cat = KbSource.readCatalog(x);
        assertEquals(List.of("CHAR-LORETTA-1", "CHAR-LORETTA-2", "CHAR-PHARM-1", "CHAR-SECURITY-1"), cat.people().stream().map(KbSource.Person::code).toList(), "PROP / EXTRAS / LOC không thành người");
        assertEquals("CHAR-LORETTA-1", cat.rootCode("CHAR-LORETTA-2"));
        assertEquals("Loretta Washington", cat.person("CHAR-LORETTA-1").name());
        assertEquals("52", cat.person("CHAR-LORETTA-1").age());
        assertEquals("nữ", cat.person("CHAR-LORETTA-1").gender());
        assertTrue(cat.person("CHAR-LORETTA-1").look().contains("Chiều cao: 1m65"), cat.person("CHAR-LORETTA-1").look());
        assertEquals("cardigan xanh olive, áo kem", cat.person("CHAR-LORETTA-2").wear());
        assertEquals("dược sĩ", cat.person("CHAR-PHARM-1").name(), "vai không tên: lấy vai trò ở dòng cuối mô tả");
        assertEquals("Security", cat.person("CHAR-SECURITY-1").name(), "không có vai trò: lấy từ mã");
        assertEquals(List.of("EXTRAS-01"), cat.extras().stream().map(KbSource.Extra::code).toList());
        assertEquals(List.of("LOC-01"), cat.locs().stream().map(KbSource.Loc::code).toList());
        assertEquals("bếp căng tin", cat.locs().get(0).name());
        assertEquals(List.of("CHAR-LORETTA-1"), cat.ep(1).chars());

        List<KbSource.Para> ps = List.of(
                new KbSource.Para("Heading 1", "THE PRICE OF A FREE LUNCH / CÁI GIÁ CỦA LÒNG TỐT"),
                new KbSource.Para("Heading 1", "EPISODE 01 – ON YOUR KNEES"),
                new KbSource.Para("Heading 2", "EP01-SC01 – VẾT SỐT TRÊN SÀN"),
                new KbSource.Para("normal", "TIMECODE / DURATION:  00:00–00:42 | 42s mục tiêu"),
                new KbSource.Para("normal", "INT. BẾP CĂNG TIN — SÁNG"),
                new KbSource.Para("Heading 2", "KỊCH BẢN CHI TIẾT — Nội dung nhìn thấy / nghe thấy"),
                new KbSource.Para("normal", "BEAT 01 — HOOK / ACTION | 12s dự kiến"),
                new KbSource.Para("normal", "Vanessa cố tình nghiêng khay mì."),
                new KbSource.Para("normal", "CÙNG LÚC (diễn xuất):  Vanessa giữ vai thả lỏng; Tamika ngửa mặt bật cười."),
                new KbSource.Para("normal", "LORETTA (giọng nén bực): “Vanessa, I just cleaned that.”"),
                new KbSource.Para("normal", "INSERT: “INSUFFICIENT FUNDS” trên màn hình POS."),
                new KbSource.Para("normal", "Địa điểm beat: @LOC-02 → @LOC-03"),
                new KbSource.Para("normal", "CUT."),
                new KbSource.Para("Heading 2", "CLOSING STATE & HANDOFF — Nội bộ"),
                new KbSource.Para("normal", "Continuity:  Loretta quỳ một gối."),
                new KbSource.Para("normal", "Duration check:  47 từ thoại EN."));
        KbSource.Script s = KbSource.parse(ps, l -> KbImportService.known(cat, l));
        assertEquals("THE PRICE OF A FREE LUNCH", s.title);
        KbSource.Block b = s.episodes.get(0).scenes.get(0).blocks.get(0);
        assertEquals(List.of(KbSource.Kind.ACTION, KbSource.Kind.ACTION, KbSource.Kind.CUE, KbSource.Kind.ACTION, KbSource.Kind.TRANS), b.lines.stream().map(l -> l.kind).toList(), b.lines.toString());
        assertEquals("Cùng lúc: Vanessa giữ vai thả lỏng; Tamika ngửa mặt bật cười.", b.lines.get(1).text);
        assertTrue(b.meta.stream().anyMatch(m -> m.startsWith("Duration check")) && b.meta.stream().anyMatch(m -> m.startsWith("Địa điểm beat")), b.meta.toString());
    }

    /** In bản đọc của một bộ thật (không bắt buộc): KB_DUMP = thư mục Word + Excel, KB_DUMP_OUT = file kết quả. */
    @Test
    void dumpRealSample() throws Exception {
        String dir = System.getenv("KB_DUMP"), outF = System.getenv("KB_DUMP_OUT");
        if (dir == null || outF == null) return;
        KbImportService.Loaded L = KbImportService.load(Path.of(dir));
        StringBuilder o = new StringBuilder(KbSource.describe(L.files(), L.script(), L.catalog())).append("\n\n## Danh mục\n");
        for (KbSource.Wear w : L.catalog().wears()) o.append(w.code()).append(" root=").append(w.root()).append(" id=").append(L.catalog().engineId(w.code())).append(" | ").append(w.name()).append("\n");
        for (KbSource.Extra x : L.catalog().extras()) o.append("EXTRA ").append(x.code()).append(" | ").append(x.name()).append("\n");
        for (KbSource.Loc l : L.catalog().locs()) o.append(l.code()).append(" | ").append(l.name()).append("\n");
        for (KbSource.EpAlloc a : L.catalog().eps()) o.append("T").append(a.ep()).append(" ").append(a.chars()).append(" ").append(a.locs()).append("\n");
        o.append("\n## Cảnh báo\n");
        for (String w : L.script().warnings) o.append("- ").append(w).append("\n");
        for (KbSource.Episode e : L.script().episodes) {
            o.append("\n# TẬP ").append(e.no).append(" — ").append(e.title).append(" target=").append(e.target).append("\n");
            for (KbSource.Scene s : e.scenes)
                for (KbSource.Block b : s.blocks) {
                    o.append("## [").append(b.id).append("] ").append(b.kind).append(" sc").append(s.no).append(" ").append(s.title).append(" | place=").append(b.place).append(" | meta=").append(b.meta).append("\n");
                    for (KbSource.Line l : b.lines)
                        o.append(l.kind).append(l.channel.isEmpty() ? "" : "{" + l.channel + "}").append(l.speaker.isEmpty() ? "" : " <" + l.speaker + ">").append(" ").append(KbSource.clip(l.text)).append("\n");
                }
        }
        Files.writeString(Path.of(outF), o, StandardCharsets.UTF_8);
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
                if (l.kind == KbSource.Kind.CUE) cues.put(l.speaker, KbSource.cueOf(en, L.catalog(), l.speaker) != null ? KbSource.cueOf(en, L.catalog(), l.speaker) : fakeCue(en, l.speaker));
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
        java.util.regex.Matcher lm = java.util.regex.Pattern.compile("\"lines\":\\s*(\\d+).*?\"voiceBeats\":\\s*(\\d+)").matcher(r.out());
        assertTrue(lm.find(), r.out());
        assertEquals(b.spoken(), Integer.parseInt(lm.group(1)) + Integer.parseInt(lm.group(2)), "Omni phải đọc đúng " + b.spoken() + " câu (thoại + độc thoại V.O.): " + AgentTools.tail(r.out(), 1500));
    }

    /** mẫu 10 (IDEA_18_12_01): mục "EPISODE MAP" liệt kê "EP01 – TÊN | 02:56" (chữ thường viết hoa) không được thành tập rỗng trùng số. */
    @Test
    void episodeMapLinesInThePrefaceAreNotEpisodes() {
        KbSource.Script sc = KbSource.parse(List.of(
                new KbSource.Para("Title", "THE MASTERPIECE THEY THREW AWAY"),
                new KbSource.Para("Heading 2", "C. STORY TIMELINE & EPISODE MAP"),
                new KbSource.Para("Normal", "EP01 – THIRTY DOLLARS FOR TRASH | 02:56"),
                new KbSource.Para("Normal", "Bối cảnh: New York, mùa đông, tuyết rơi."),
                new KbSource.Para("Normal", "EP02 – TEN YEARS IN HER SHADOW | 03:00"),
                new KbSource.Para("Heading 1", "EPISODE 01 – THIRTY DOLLARS FOR TRASH"),
                new KbSource.Para("Heading 1", "EP01-SC01 – PHIÊN CHỢ"),
                new KbSource.Para("Normal", "EXT. WINTER CHARITY FAIR – DAY"),
                new KbSource.Para("Normal", "Nora bước qua dãy gian hàng."),
                new KbSource.Para("Heading 1", "EPISODE 02 – TEN YEARS IN HER SHADOW"),
                new KbSource.Para("Heading 1", "EP02-SC01 – VĂN PHÒNG"),
                new KbSource.Para("Normal", "INT. OFFICE – MORNING"),
                new KbSource.Para("Normal", "Victoria đọc báo cáo.")), n -> false);
        assertEquals(List.of(1, 2), sc.episodes.stream().map(e -> e.no).toList());
        assertTrue(sc.episodes.stream().allMatch(e -> !e.scenes.isEmpty()));
        assertTrue(sc.preface.stream().anyMatch(l -> l.contains("THIRTY DOLLARS FOR TRASH")), "dòng mục lục giữ ở phần đầu");
    }
}
