package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Nâng cấp giai đoạn 1 (03/12/2026): N1 bảng khung giữ cuối, N2 bảng chữ màn hình cho khâu dựng, N3 tạo hình theo kịch bản / luật thị trường. */
class NangCapTest {
    @TempDir
    Path tmp;

    @Test
    void castingScriptDropsOnlyTheMarketRules() {
        Project p = new Project();
        assertEquals("market", p.casting, "mặc định giữ hành vi cũ");
        assertTrue(p.rules().contains(CastLook.MARKET_US));
        p.casting = "script";
        assertFalse(p.rules().contains(CastLook.MARKET_US), "theo kịch bản: không nạp luật thị trường");
        assertEquals(p.ruleIds.size() - 1, p.rules().size(), "các quy chuẩn khác giữ nguyên");
        assertTrue(p.ruleIds.contains(CastLook.MARKET_US), "danh sách đã chọn không bị xóa (đổi lại market là có luật lại)");
        assertNull(CastLook.checkMarket(p.rules()));
        assertNotNull(CastLook.checkMarket(p.ruleIds));
    }

    private Path ws() throws Exception {
        Path ws = Files.createDirectories(tmp.resolve("production-x").resolve("planning"));
        Files.writeString(ws.resolve("all-segments.json"), """
                {"segments":[
                 {"allIndex":"1","scene":"EP01-S1","beatRange":[1,3],"seconds":"15","contentSeconds":"11"},
                 {"allIndex":"2","scene":"EP01-S1","beatRange":[4,6],"seconds":"10","contentSeconds":"9"},
                 {"allIndex":"3","scene":"EP01-S2","beatRange":[1,2],"seconds":"6","contentSeconds":"5"}]}""", StandardCharsets.UTF_8);
        return ws.getParent();
    }

    @Test
    void editorSheetsListHoldsAndScreenTextBySegment() throws Exception {
        Path ws = ws();
        Path in = Files.createDirectories(tmp.resolve("input"));
        Files.writeString(in.resolve(KbImportService.CODES), """
                {"schema":"kb-codes/1","chars":{},"locs":{},"screenText":[
                 {"id":"T-01","ep":1,"scene":"EP01-S1","beat":5,"kind":"Tin nhắn","from":"Chloe","text":"mom send me $200 rn"},
                 {"id":"T-02","ep":1,"scene":"EP01-S2","beat":9,"kind":"Chữ tiêu đề","from":"","text":"LATER"}]}""", StandardCharsets.UTF_8);
        Path dest = Files.createDirectories(tmp.resolve("giao"));
        assertEquals(2, EditorSheets.write(null, ws, in, dest));
        String holds = Files.readString(dest.resolve(EditorSheets.DIR).resolve("KHUNG-GIU-CUOI.csv"), StandardCharsets.UTF_8);
        assertTrue(holds.contains("001,EP01-S1,15,11,4,3\n"), holds);
        assertTrue(holds.contains("002,EP01-S1,10,9,1,\n"), "giữ cuối tự nhiên 1s: không gợi ý cắt");
        String text = Files.readString(dest.resolve(EditorSheets.DIR).resolve("CHU-MAN-HINH.csv"), StandardCharsets.UTF_8);
        assertTrue(text.contains("T-01,002,1,EP01-S1,Tin nhắn,Chloe,mom send me $200 rn"), text);
        assertTrue(text.contains("T-02,003,1,EP01-S2,Chữ tiêu đề,,LATER"), "beat ngoài khoảng: mọi đoạn của cảnh");
    }

    @Test
    void screenTextFoundByTheFidelityCheckJoinsTheSheet() throws Exception {
        // 18/12/2026 kịch bản đi trước: chữ điện thoại / màn hình không vào prompt, kiểm độ phủ ghi planning/screen-text.json → bảng ghép khi dựng
        Path ws = ws();
        Path in = Files.createDirectories(tmp.resolve("input3"));
        Files.writeString(in.resolve(KbImportService.CODES), """
                {"schema":"kb-codes/1","chars":{},"locs":{},"screenText":[
                 {"id":"T-01","ep":1,"scene":"EP01-S1","beat":5,"kind":"Tin nhắn","from":"Chloe","text":"mom send me $200 rn"}]}""", StandardCharsets.UTF_8);
        Files.writeString(ws.resolve("planning").resolve("screen-text.json"), """
                {"film":"x","screenText":[
                 {"order":2,"id":"E01-02","scene":"EP01-S1","beat":5,"text":"Mom send me $200 RN!"},
                 {"order":3,"id":"E01-03","scene":"EP01-S2","beat":2,"text":"WE'RE READY FOR YOUR SPEECH"}]}""", StandardCharsets.UTF_8);
        Path dest = Files.createDirectories(tmp.resolve("giao3"));
        EditorSheets.write(null, ws, in, dest);
        String text = Files.readString(dest.resolve(EditorSheets.DIR).resolve("CHU-MAN-HINH.csv"), StandardCharsets.UTF_8);
        assertTrue(text.contains(",003,,EP01-S2,,,WE'RE READY FOR YOUR SPEECH"), text);
        assertEquals(1, text.split("mom send me", -1).length - 1 + text.split("Mom send me", -1).length - 1, "cùng chữ, cùng cảnh: chỉ một dòng (bản của bộ biên kịch)");
    }

    @Test
    void nothingToSayWritesNothing() throws Exception {
        Path ws = Files.createDirectories(tmp.resolve("p2").resolve("planning"));
        Files.writeString(ws.resolve("all-segments.json"), "{\"segments\":[{\"allIndex\":\"1\",\"scene\":\"S\",\"beatRange\":[1,2],\"seconds\":\"9\",\"contentSeconds\":\"8\"}]}");
        Path dest = Files.createDirectories(tmp.resolve("g2"));
        assertEquals(0, EditorSheets.write(null, ws.getParent(), Files.createDirectories(tmp.resolve("in2")), dest), "phim không ghim renderSeconds, không có chữ màn hình: giao như trước");
        assertFalse(Files.exists(dest.resolve(EditorSheets.DIR)));
        assertEquals(List.of(), List.of());
    }
}
