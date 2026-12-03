package studio.script;

import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** Đạo cụ của biên kịch (03/12/2026): IDEA01 nêu 27 mã PROP mà engine chỉ tự chọn 6; danh mục cầu nối cho kịch bản Writer; tên riêng cho bản khác tuổi. */
class WriterPropsTest {
    @TempDir
    Path tmp;

    private Path docx() throws Exception {
        XWPFDocument d = new XWPFDocument();
        d.createParagraph().createRun().setText("EPISODE 05 – TWELVE THOUSAND DOLLARS");
        d.createParagraph().createRun().setText("3. PROP REFERENCE – ĐẠO CỤ");
        XWPFTable t = d.createTable(4, 2);
        String[][] rows = {{"PROP ID", "Đạo cụ"}, {"PROP-03", "Điện thoại Grace."}, {"PROP-NEW", "Tách cà phê của Frank – Tách sứ trắng, không logo."},
                {"PROP-NEW-01", "Bằng lái xe Chloe."}};
        for (int i = 0; i < rows.length; i++) for (int j = 0; j < 2; j++) t.getRow(i).getCell(j).setText(rows[i][j]);
        d.createParagraph().createRun().setText("EPISODE 06 – I NEVER ASKED YOU");
        d.createParagraph().createRun().setText("PROP-03");
        d.createParagraph().createRun().setText("Điện thoại màu đen của Grace.");
        d.createParagraph().createRun().setText("Grace cầm PROP-15 (chìa khóa xe bán tải) đưa cho Chloe.");
        Path f = tmp.resolve("kb.docx");
        try (OutputStream o = Files.newOutputStream(f)) { d.write(o); }
        return f;
    }

    private Path xlsx() throws Exception {
        XSSFWorkbook wb = new XSSFWorkbook();
        var r = wb.createSheet("NHAN VAT").createRow(0);
        r.createCell(0).setCellValue("CHAR-GRACE-7");
        r.createCell(1).setCellValue("Đồng phục; giày mới PROP-33. Đầu cảnh còn thử giày.");
        Path f = tmp.resolve("kb.xlsx");
        try (OutputStream o = Files.newOutputStream(f)) { wb.write(o); }
        return f;
    }

    @Test
    void readsWordTablesParagraphsAndMentions() throws Exception {
        List<WriterProps.Prop> p = WriterProps.fromKb(docx(), xlsx());
        WriterProps.Prop phone = p.stream().filter(x -> x.code().equals("PROP-03")).findFirst().orElseThrow();
        assertEquals("Điện thoại Grace. / Điện thoại màu đen của Grace.", phone.desc(), "một mã mô tả ở hai tập: giữ cả hai");
        assertEquals(List.of(5, 6), List.copyOf(phone.eps()));
        assertTrue(p.stream().anyMatch(x -> x.code().equals("PROP-NEW") && x.desc().startsWith("Tách cà phê")), "PROP-NEW trong bảng Word");
        assertTrue(p.stream().anyMatch(x -> x.code().equals("PROP-NEW-01") && x.desc().equals("Bằng lái xe Chloe.")), "PROP-NEW-01 không bị cắt thành “01”");
        WriterProps.Prop keys = p.stream().filter(x -> x.code().equals("PROP-15")).findFirst().orElseThrow();
        assertFalse(keys.defined());
        assertEquals("chìa khóa xe bán tải", keys.desc(), "mã chỉ được nhắc: lấy phần trong ngoặc");
        assertTrue(p.stream().anyMatch(x -> x.code().equals("PROP-33") && x.desc().contains("giày mới")), "mã nhắc trong Excel");
        assertFalse(p.stream().anyMatch(x -> x.code().equals("PROP ID")));
    }

    @Test
    void specsNoteListsEveryPropAndOutfitAndMapsWriterCodes() throws Exception {
        WriterProps.write(tmp, WriterProps.fromKb(docx(), xlsx()), List.of(new WriterProps.Outfit("Kayla", "pale blue pyjamas", "EP01-S7")), "test");
        String note = WriterProps.specsNote(tmp);
        assertTrue(note.contains("WRITER'S PROP CATALOGUE") && note.contains("\"writerCodes\""));
        assertTrue(note.contains("- PROP-03 (EP 5, 6): Điện thoại Grace."));
        assertTrue(note.contains("- PROP-15 (EP 6) (only mentioned): chìa khóa xe bán tải"));
        assertTrue(note.contains("WARDROBE CHANGES") && note.contains("- Kayla: pale blue pyjamas — EP01-S7"));
        assertEquals("", WriterProps.specsNote(tmp.resolve("none")), "không có danh mục: lệnh SPECS như cũ");

        Path ws = Files.createDirectories(tmp.resolve("ws").resolve("source"));
        Files.writeString(ws.resolve("props.curated.json"), "{\"props\":[{\"id\":\"PROP-GRACE-PHONE\",\"writerCodes\":[\"PROP-03\"]},{\"id\":\"PROP-KEYS\"}]}");
        assertEquals(Map.of("PROP-03", "PROP-GRACE-PHONE"), WriterProps.mapped(tmp.resolve("ws")));
    }

    @Test
    void bridgeCatalogueIsParsedEvenWithTextAround() throws Exception {
        Object[] c = WriterProps.parseCatalogue("Here it is:\n{\"props\":[{\"code\":\"PROP-01\",\"desc\":\"a round blue-gray cookie tin with a press-on lid\",\"episodes\":[1]},"
                + "{\"desc\":\"a brown cloth ledger\"},{\"code\":\"X\",\"desc\":\"\"}],\"outfits\":[{\"who\":\"Kayla\",\"look\":\"pyjamas\",\"scenes\":\"S7\"},{\"who\":\"\",\"look\":\"x\"}]}\nDone.");
        @SuppressWarnings("unchecked") List<WriterProps.Prop> props = (List<WriterProps.Prop>) c[0];
        @SuppressWarnings("unchecked") List<WriterProps.Outfit> outfits = (List<WriterProps.Outfit>) c[1];
        assertEquals(2, props.size());
        assertEquals("PROP-02", props.get(1).code(), "mã thiếu được đánh số");
        assertEquals(1, outfits.size());
        assertThrows(IllegalArgumentException.class, () -> WriterProps.parseCatalogue("no json"));
    }

    @Test
    void ageVariantsGetTheirOwnNamesAndNoGrownUpAliases() {
        KbSource.PersonEn grace = new KbSource.PersonEn("CHAR-GRACE", "Grace Miller", "GRACE", List.of("Grace", "Grace Miller"), "49", "woman", "", "", "", Map.of());
        KbSource.PersonEn young = new KbSource.PersonEn("CHAR-GRACE-YOUNG", "Grace Miller", "YOUNG GRACE", List.of("Grace", "Young Grace", "Grace Miller"), "17", "woman", "", "", "", Map.of());
        KbSource.PersonEn past = new KbSource.PersonEn("CHAR-GRACE-PAST", "Grace Miller", "GRACE", List.of("Grace"), "32", "woman", "", "", "", Map.of());
        KbSource.PersonEn kid = new KbSource.PersonEn("CHAR-DYLAN-CHILD", "Dylan Miller", "DYLAN", List.of("Dylan"), "7", "man", "", "", "", Map.of());
        KbSource.PersonEn dylan = new KbSource.PersonEn("CHAR-DYLAN", "Dylan Miller", "DYLAN", List.of("Dylan"), "24", "man", "", "", "", Map.of());
        KbSource.PersonEn officer = new KbSource.PersonEn("CHAR-OFFICER-A", "Officer A", "OFFICER A", List.of("Officer A"), "42", "man", "", "", "", Map.of());
        List<String> log = new java.util.ArrayList<>();
        KbSource.CatalogEn en = KbSource.distinctAgeVariants(new KbSource.CatalogEn(List.of(grace, young, past, dylan, kid, officer), List.of(), Map.of(), List.of()), log);
        assertEquals("Grace Miller", en.byId("CHAR-GRACE").name(), "người chính giữ nguyên");
        assertEquals("Young Grace", en.byId("CHAR-GRACE-YOUNG").name());
        assertEquals(List.of("Young Grace"), en.byId("CHAR-GRACE-YOUNG").aliases(), "không còn bí danh “Grace” / “Grace Miller”");
        assertEquals("Younger Grace", en.byId("CHAR-GRACE-PAST").name());
        assertEquals("Little Dylan", en.byId("CHAR-DYLAN-CHILD").name());
        assertEquals("Officer A", en.byId("CHAR-OFFICER-A").name(), "không phải biến thể tuổi: giữ nguyên");
        assertEquals("YOUNG GRACE", en.byId("CHAR-GRACE-YOUNG").cue(), "nhãn người nói giữ nguyên (thoại vẫn gán đúng người)");
        assertEquals(3, log.size());
        // IDEA_03_12_01: nhãn của bản khác tuổi trùng người chính / sai khuôn → lấy từ tên riêng, không bắt Claude dịch lại
        assertEquals("YOUNGER GRACE", en.byId("CHAR-GRACE-PAST").cue());
        assertEquals("LITTLE DYLAN", en.byId("CHAR-DYLAN-CHILD").cue());
        assertEquals("GRACE", en.byId("CHAR-GRACE").cue(), "người chính giữ nhãn");
    }

    @Test
    void cuesAreCleanedInsteadOfRefused() {
        assertEquals("GRACE", KbImportService.cleanCue("Grace (32)"));
        assertEquals("GRACE", KbImportService.cleanCue("grace-32"));
        assertEquals("OFFICER A", KbImportService.cleanCue("Officer A"));
        assertEquals("", KbImportService.cleanCue("32"));
    }
}
