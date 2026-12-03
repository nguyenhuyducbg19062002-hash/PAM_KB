package studio.script;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Mẫu 3 (IDEA01 03/12/2026): Word có tiêu đề tập / cảnh kiểu Heading lẫn lộn (Heading 1 / 2 / chữ thường, cảnh Heading 3 / 4), khối ON SCREEN dạng dòng trơn,
 * khung chat; Excel sheet NHÂN VẬT mỗi dòng một mã (không cột mã kế thừa), ĐỊA ĐIỂM với mã tạm ghi ở cột Lưu ý, VAI PHỤ, THEO TẬP "TẬP 01". App đọc thẳng.
 */
class KbSourceMau3Test {
    @TempDir
    Path tmp;

    private static void para(XWPFDocument d, String style, String text) {
        XWPFParagraph p = d.createParagraph();
        if (style != null) p.setStyle(style);
        p.createRun().setText(text);
    }

    private static void rows(XSSFWorkbook wb, String name, String[]... rows) {
        Sheet sh = wb.createSheet(name);
        for (int i = 0; i < rows.length; i++) {
            Row r = sh.createRow(i);
            for (int j = 0; j < rows[i].length; j++) r.createCell(j).setCellValue(rows[i][j]);
        }
    }

    private Path folder() throws Exception {
        Path dir = Files.createDirectories(tmp.resolve("IDEA"));
        XWPFDocument d = new XWPFDocument();
        para(d, "Heading1", "EPISODE 01 – JUST A CLEANING LADY");
        para(d, null, "Thời lượng mục tiêu: 1:40.");
        para(d, "Heading3", "SCENE 1 – HOOK: THAT'S MY DAUGHTER!");
        para(d, null, "INT. UPSCALE RESTAURANT – EVENING");
        para(d, null, "Characters: CHAR-GRACE-1, CHAR-CHLOE-1, CHAR-FRIEND-A-1.");
        para(d, null, "Location: LOC-01.");
        para(d, null, "Grace đang lau sàn cùng đồng nghiệp.");
        para(d, null, "GRACE (vỡ òa vui mừng, nhìn và nói với đồng nghiệp): “Oh my God! That's my daughter!”");
        para(d, null, "ON SCREEN – TEXT MESSAGES");
        para(d, null, "C");
        para(d, null, "Chloe");
        para(d, null, "Text Message");
        para(d, null, "mom send me $200 rn");
        para(d, null, "you're so embarrassing");
        para(d, null, "Grace đọc từng dòng tin nhắn.");
        para(d, null, "ON SCREEN – BANKING APP");
        para(d, null, "Transfer complete");
        para(d, null, "$200.00");
        para(d, null, "Recipient");
        para(d, null, "Grace cất điện thoại vào túi tạp dề.");
        para(d, null, "Chloe Miller");
        para(d, null, "Điện thoại Chloe sáng lên.");
        para(d, "Heading4", "SCENE 2 – OOPS");                 // cảnh kiểu Heading 4
        para(d, null, "INT. UPSCALE RESTAURANT – CONTINUOUS");
        para(d, null, "Location: LOC-NEW-01.");                  // mã tạm, chỉ ghi ở cột Lưu ý của LOC-16
        para(d, null, "FRIEND A (ngạc nhiên, nhìn và nói với Chloe): “Girl, forty dollars for pasta?”");
        para(d, null, "June · 8:41 PM");
        para(d, null, "Made too much peach cobbler, honey.");
        para(d, null, "Grace nhìn chằm chằm vào màn hình.");
        para(d, null, "CLOSE-UP – FAMILY PHOTO.");
        para(d, null, "TEXT ON SCREEN:");
        para(d, null, "Several months later.");
        para(d, null, "Chloe:");
        para(d, null, "“I got paid today, Mom.”");
        para(d, null, "END OF EPISODE 01.");
        para(d, null, "EPISODE 02 – THE PROMISE");                // tiêu đề tập kiểu chữ thường
        para(d, null, "Thời lượng mục tiêu: 1:20.");
        para(d, "Heading3", "SCENE 1 – HOOK");
        para(d, null, "INT. MILLER HOUSE – LIVING ROOM – NIGHT");
        para(d, null, "Characters: CHAR-GRACE-2, CHAR-GRACE-YOUNG-1.");
        para(d, null, "Location: LOC-01.");
        para(d, null, "YOUNG GRACE (khóc, nhìn và nói với cha): “Daddy, please!”");
        try (OutputStream o = Files.newOutputStream(dir.resolve("IDEA01.docx"))) { d.write(o); }

        XSSFWorkbook wb = new XSSFWorkbook();
        rows(wb, "NHAN VAT", new String[]{"DANH SÁCH MÃ NHÂN VẬT"}, new String[]{"Nguồn: KB GOC"}, new String[]{},
                new String[]{"NHÂN VẬT", "MÃ NHÂN VẬT", "TRANG PHỤC / PHỤ KIỆN", "TẬP XUẤT HIỆN", "BỐI CẢNH XUẤT HIỆN", "GHI CHÚ / PHÂN BIỆT", "TUỔI", "CHIỀU CAO", "MÀU DA", "TÓC / KIỂU TÓC", "KHUÔN MẶT / MẮT", "VÓC DÁNG / THẦN THÁI", "MỨC ĐỘ XÁC NHẬN", "GHI CHÚ KHÓA NGOẠI HÌNH"},
                new String[]{"Grace Miller", "CHAR-GRACE-1", "Polo vệ sinh xanh navy", "01, 02", "LOC-01", "Ảnh gốc", "49", "1m65", "Da nâu sẫm; Mỹ gốc Phi", "Tóc đen xoăn búi thấp", "Mặt trái xoan", "Dáng trung bình", "concept", "Khóa nhận dạng"},
                new String[]{"Grace Miller", "CHAR-GRACE-2", "Cardigan xám", "02", "LOC-02", "", "49", "1m65", "Da nâu sẫm; Mỹ gốc Phi", "Tóc đen xoăn búi thấp", "Mặt trái xoan", "Dáng trung bình", "concept", ""},
                new String[]{"Grace Miller", "CHAR-GRACE-YOUNG-1", "Áo denim cũ", "02", "LOC-03", "Tuổi 17", "17", "1m65", "Da nâu sẫm; Mỹ gốc Phi", "Tóc đen", "", "", "concept", ""},
                new String[]{"Chloe Miller", "CHAR-CHLOE-1", "Váy satin", "01", "LOC-01", "", "22", "1m68", "Da nâu; Mỹ gốc Phi", "Tóc xoăn dài", "", "", "concept", ""},
                new String[]{"Bạn A của Chloe", "CHAR-FRIEND-A-1", "Váy emerald", "01", "LOC-01", "", "23", "1m70", "Mỹ da trắng", "Tóc vàng", "", "", "concept", ""},
                new String[]{"June Parker", "CHAR-JUNE-1", "Cardigan sage", "02", "LOC-02", "", "56", "1m66", "Da nâu ấm", "Tóc xoăn ngắn", "", "", "concept", ""});
        rows(wb, "THEO TAP", new String[]{"ĐỐI CHIẾU TẬP"}, new String[]{"ghi chú"}, new String[]{},
                new String[]{"TẬP", "TIÊU ĐỀ TẬP", "LOC TỪ KỊCH BẢN / TỔNG HỢP", "MÃ NHÂN VẬT Ở MỤC CAST"},
                new String[]{"TẬP 01", "JUST A CLEANING LADY", "INT. UPSCALE RESTAURANT – EVENING / Mã LOC: LOC-01, LOC-NEW-01", "CHAR-GRACE-1, CHAR-CHLOE-1, CHAR-FRIEND-A-1"},
                new String[]{"TẬP 02", "THE PROMISE", "INT. MILLER HOUSE", "CHAR-GRACE-2, CHAR-GRACE-YOUNG-1"});
        rows(wb, "DIA DIEM", new String[]{"BẢNG ĐỊA ĐIỂM"}, new String[]{"ghi chú"}, new String[]{},
                new String[]{"MÃ LOC", "ĐỊA ĐIỂM", "MÔ TẢ / KHÓA BỐI CẢNH", "TẬP XUẤT HIỆN", "NHÂN VẬT LIÊN QUAN", "LƯU Ý SẢN XUẤT"},
                new String[]{"LOC-01", "Nhà hàng sang trọng", "Sảnh ăn: bàn khăn trắng", "01", "Grace", "Khóa bàn Chloe"},
                new String[]{"LOC-16", "Nhà Miller – lối đỗ xe", "Lối xe vào bằng bê tông", "07", "Dylan", "ĐỀ XUẤT đổi LOC-NEW-01 thành LOC-16; chưa thay trực tiếp kịch bản."});
        rows(wb, "VAI PHU", new String[]{"VAI PHỤ"}, new String[]{"ghi chú"}, new String[]{},
                new String[]{"VAI PHỤ", "MÃ", "TRANG PHỤC", "TẬP", "CÁCH XUẤT HIỆN", "VỊ TRÍ", "TUỔI", "CHIỀU CAO", "MÀU DA", "NGOẠI HÌNH / TÓC", "MỨC XÁC NHẬN", "ƯU TIÊN DỰNG ẢNH"},
                new String[]{"Ray Collins", "Chưa có mã CHAR", "Không áp dụng", "5", "Tin nhắn", "Điện thoại Grace", "", "", "", "Không xuất hiện trực tiếp", "EP05", "Không cần ảnh"});
        rows(wb, "CONTINUITY", new String[]{"NHỮNG ĐIỂM CẦN KIỂM TRA"}, new String[]{}, new String[]{},
                new String[]{"STT", "NHÂN VẬT / TẬP", "VẤN ĐỀ", "ĐỀ XUẤT XỬ LÝ", "TRẠNG THÁI"},
                new String[]{"1", "LOC-NEW-01 / EP07", "Mã tạm", "Đề xuất LOC-16", "Chưa thay mã"});
        try (OutputStream o = Files.newOutputStream(dir.resolve("MÃ IDEA01.xlsx"))) { wb.write(o); }
        return dir;
    }

    @Test
    void readsTheWritersOwnFilesDirectly() throws Exception {
        KbImportService.Loaded L = KbImportService.load(folder());
        KbSource.Catalog cat = L.catalog();
        KbSource.Script s = L.script();

        // Excel: mã gốc theo tên, biến thể tuổi là một người riêng, mã tạm của bối cảnh, vai phụ, phân bổ "TẬP 01"
        assertEquals("CHAR-GRACE-1", cat.rootCode("CHAR-GRACE-2"));
        assertEquals("CHAR-GRACE-YOUNG-1", cat.rootCode("CHAR-GRACE-YOUNG-1"), "biến thể tuổi có ảnh gốc riêng");
        assertNotNull(cat.loc("LOC-NEW-01"), "mã tạm ghi ở cột Lưu ý của LOC-16 là một tên khác của bối cảnh đó");
        assertEquals(cat.loc("LOC-16").name(), cat.loc("LOC-NEW-01").name());
        assertTrue(cat.extras().stream().anyMatch(x -> x.name().equals("Ray Collins")));
        assertEquals(2, cat.eps().size());
        assertEquals("JUST A CLEANING LADY", cat.ep(1).title());
        assertTrue(cat.ep(1).locs().contains("LOC-NEW-01"));

        // Word: tập kiểu chữ thường, cảnh kiểu Heading 4, thời lượng mỗi tập
        assertEquals(2, s.episodes.size());
        assertEquals(2, s.episodes.get(0).scenes.size(), "cảnh kiểu Heading 4 vẫn là một cảnh");
        assertEquals("1:40", s.episodes.get(0).target);
        assertEquals("1:20", s.episodes.get(1).target, "tập có tiêu đề chữ thường vẫn là một tập");
        assertTrue(s.warnings.isEmpty(), s.warnings.toString());

        List<String> got = new ArrayList<>();
        for (KbSource.Line l : s.episodes.get(0).lines()) got.add(l.kind + "|" + l.speaker + "|" + l.text);
        assertTrue(got.contains("MSG|CHLOE|mom send me $200 rn") && got.contains("MSG|CHLOE|you're so embarrassing"), got.toString());
        assertTrue(got.stream().noneMatch(x -> x.contains("|Text Message") || x.endsWith("|C")), "chữ khung chat không thành dòng");
        assertTrue(got.contains("SCREEN||TEXT ON SCREEN: BANKING APP: Transfer complete — $200.00 — Recipient — Chloe Miller"), got.toString());
        assertTrue(got.stream().noneMatch(x -> x.equals("ACTION||Chloe Miller")), "ô chữ màn hình bị Word đặt sau câu hành động được kéo về khối");
        assertTrue(got.contains("MSG|JUNE|Made too much peach cobbler, honey."), got.toString());
        assertTrue(got.contains("ACTION||CLOSE-UP – FAMILY PHOTO."), "chỉ dẫn máy không in lên hình");
        assertTrue(got.contains("SCREEN|TEXT ON SCREEN|TEXT ON SCREEN: Several months later."), got.toString());
        assertTrue(got.contains("MSG|CHLOE|I got paid today, Mom."), got.toString());
        assertTrue(got.contains("CUE|FRIEND A|Girl, forty dollars for pasta?"), got.toString());
        assertTrue(KbImportService.known(cat, "FRIEND A") && KbImportService.known(cat, "YOUNG GRACE"), "nhãn tiếng Anh khớp mã khi tên danh mục là tiếng Việt");
        assertFalse(KbImportService.known(cat, "RANDOM GUY"));
    }

    @Test
    void codesTheCatalogueLacksAreReportedBeforeImport() throws Exception {
        Path dir = folder();
        // bỏ dòng LOC-16 (và mã tạm của nó) khỏi danh mục: kịch bản còn LOC-NEW-01
        XSSFWorkbook wb;
        try (var in = Files.newInputStream(dir.resolve("MÃ IDEA01.xlsx"))) { wb = new XSSFWorkbook(in); }
        Sheet loc = wb.getSheet("DIA DIEM");
        loc.removeRow(loc.getRow(loc.getLastRowNum()));
        try (OutputStream o = Files.newOutputStream(dir.resolve("MÃ IDEA01.xlsx"))) { wb.write(o); }
        KbSource.Script s = KbImportService.load(dir).script();
        assertTrue(s.warnings.stream().anyMatch(w -> w.contains("LOC-NEW-01") && w.contains("không có trong danh mục")), s.warnings.toString());
    }
}
