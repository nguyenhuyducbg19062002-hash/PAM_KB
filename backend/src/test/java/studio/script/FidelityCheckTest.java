package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Độ phủ kịch bản (13/12/2026): khóa chữ trên màn hình bằng máy, luật chặn, việc giao sửa. */
class FidelityCheckTest {

    private static FidelityCheck.Problem p(String type, String sev) {
        return new FidelityCheck.Problem("E01-01", 1, "EP01-S1", "planning/full-plan/sc-EP01-S1.mjs", type, sev, "Thomas kisses Sabrina", "", "", "Claude");
    }

    @Test
    void strictBlocksEveryMissingAction() {
        assertTrue(FidelityCheck.blocks(p("MISSING_ACTION", "low"), true), "kịch bản có sẵn: hành động nhỏ bị thiếu vẫn chặn");
        assertFalse(FidelityCheck.blocks(p("MISSING_ACTION", "low"), false), "kịch bản Writer: hành động nhỏ chỉ báo");
        assertTrue(FidelityCheck.blocks(p("MISSING_TEXT", "low"), false), "chữ trên màn hình luôn chặn");
        assertFalse(FidelityCheck.blocks(p("CHANGED_PERFORMANCE", "low"), true), "diễn xuất lệch nhẹ không chặn");
        assertTrue(FidelityCheck.blocks(p("CHANGED_PERFORMANCE", "medium"), true));
        assertFalse(FidelityCheck.blocks(p("ADDED", "low"), true));
    }

    @Test
    void fixTaskKeepsSkeletonAndNamesFile() {
        String t = FidelityCheck.fixTask("quiet", List.of(p("MISSING_ACTION", "high")));
        assertTrue(t.contains("planning/full-plan/sc-EP01-S1.mjs"));
        assertTrue(t.contains("Thomas kisses Sabrina"));
        assertTrue(t.contains("do not change beats, seconds"));
        assertTrue(t.contains("--check"));
    }

    @Test
    void promptBodyDropsSharedPreamble() {
        assertEquals("Across the suite.", FidelityCheck.body("1. @CHAR-A = A. Requested duration: 15 seconds. Across the suite."));
    }

    /** resources/fidelity.mjs trên một workspace nhỏ dựng tay: tin nhắn kịch bản ghi nguyên văn mà prompt không có thì bị bắt. */
    @Test
    void textLockFindsMissingMessage() throws Exception {
        Path engine = Path.of("..", "engines", "omni-flash-b").toAbsolutePath().normalize();
        Path root = Files.createTempDirectory("fid-root");
        Path vf = root.resolve("production-f").resolve("video-full");
        Files.createDirectories(vf.resolve("001"));
        Files.createDirectories(vf.resolve("002"));
        // engine thật (để fidelity.mjs import lettering.mjs): chép thư mục scripts của skill
        Path lettering = engine.resolve("production/seedance/shuohao-skills/skills/seedance-production/scripts");
        if (Files.isDirectory(lettering)) {
            Path dst = root.resolve("production/seedance/shuohao-skills/skills/seedance-production/scripts");
            Files.createDirectories(dst);
            try (var ls = Files.list(lettering)) { for (Path f : ls.toList()) if (Files.isRegularFile(f)) Files.copy(f, dst.resolve(f.getFileName())); }
        }
        Files.writeString(vf.resolve("input.json"), """
                {"scenes":[{"id":"EP01-S2","beats":[
                  {"n":1,"kind":"action","text":"The phone buzzes. TEXT: “MR. WREN, WE'RE READY FOR YOUR SPEECH.” Thomas straightens his sleeves."},
                  {"n":2,"kind":"line","speakerLabel":"THOMAS","parenthetical":"eyes bright","text":"Come on. They're waiting."},
                  {"n":3,"kind":"action","text":"Evelyn reads the note: \\"Back by ten.\\""}]}]}
                """, StandardCharsets.UTF_8);
        Files.writeString(vf.resolve("001/source.json"), "{\"position\":1,\"segmentId\":\"E01-05\",\"scene\":\"EP01-S2\",\"sourceBeats\":[1,2]}");
        Files.writeString(vf.resolve("001/prompt.txt"), "1. Requested duration: 10 seconds. Thomas glances at his phone and straightens his sleeves.");
        Files.writeString(vf.resolve("002/source.json"), "{\"position\":2,\"segmentId\":\"E01-06\",\"scene\":\"EP01-S2\",\"sourceBeats\":[3,3]}");
        Files.writeString(vf.resolve("002/prompt.txt"), "2. Requested duration: 6 seconds. Evelyn reads the note.");
        JsonNode b = FidelityCheck.bundle(root, "f", null);
        assertEquals(2, b.path("segments").size());
        // 18/12/2026 kịch bản đi trước: chữ trên điện thoại không bao giờ bị đòi trong prompt (gate screen-words chỉ cho tả ánh sáng màn
        // hình) — nó sang bảng ghép khi dựng; chữ trên giấy (mẩu giấy nhắn) vẫn bị khóa nguyên văn.
        assertEquals(1, b.path("textMissing").size(), b.toString());
        assertEquals("Back by ten.", b.path("textMissing").get(0).path("text").asText());
        assertEquals("E01-06", b.path("textMissing").get(0).path("id").asText());
        assertEquals(1, b.path("screenText").size(), b.toString());
        assertEquals("MR. WREN, WE'RE READY FOR YOUR SPEECH.", b.path("screenText").get(0).path("text").asText());
        assertTrue(Files.isRegularFile(root.resolve("production-f").resolve("planning").resolve("screen-text.json")) || !Files.isDirectory(root.resolve("production-f").resolve("planning")));
        assertTrue(b.path("segments").get(0).path("beats").get(1).path("direction").asText().contains("eyes bright"));
    }
}
