package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class SegmentLengthTest {

    private static final String TPL = "{\n  \"segmentLength\": 1,\n  \"maxSegmentSeconds\": 15,\n  \"maxContentSeconds\": 14,\n  \"wholeSeconds\": true\n}\n";

    @Test
    void pinFollowsTheChosenSeconds(@TempDir Path d) throws Exception {
        Path tpl = d.resolve("template.json");
        Files.writeString(tpl, TPL);
        Path src = Files.createDirectories(d.resolve("production-x").resolve("source"));
        Path pin = src.resolve("segment-length.json");
        Files.writeString(pin, TPL);

        assertNull(PipelineService.applySegmentLength(src, tpl, 15), "15s = ghim của template: không đổi gì");

        assertNotNull(PipelineService.applySegmentLength(src, tpl, 12));
        String j = Files.readString(pin, StandardCharsets.UTF_8);
        assertTrue(j.contains("\"maxSegmentSeconds\": 12") && j.contains("\"maxContentSeconds\": 11") && j.contains("\"wholeSeconds\": true"), j);
        assertNull(PipelineService.applySegmentLength(src, tpl, 12), "ghi lại cùng giá trị: không đổi");

        assertNotNull(PipelineService.applySegmentLength(src, tpl, 10));
        assertFalse(Files.exists(pin), "10s: engine chạy như bản 10s khi không có file");
        assertTrue(Files.exists(src.resolve("segment-length.json.off")));

        assertNotNull(PipelineService.applySegmentLength(src, tpl, 15));
        assertEquals(TPL, Files.readString(pin, StandardCharsets.UTF_8));
        assertFalse(Files.exists(src.resolve("segment-length.json.off")));
    }

    @Test
    void lockedOncePlansExist(@TempDir Path d) throws Exception {
        Path tpl = d.resolve("template.json");
        Files.writeString(tpl, TPL);
        Path film = d.resolve("production-x");
        Path src = Files.createDirectories(film.resolve("source"));
        Files.writeString(src.resolve("segment-length.json"), TPL);
        Path fp = Files.createDirectories(film.resolve("planning").resolve("full-plan"));
        Files.writeString(fp.resolve("EP01-S1.mjs"), "export default {}");
        assertNull(PipelineService.applySegmentLength(src, tpl, 12));
        assertEquals(TPL, Files.readString(src.resolve("segment-length.json"), StandardCharsets.UTF_8));
    }

    /** KB test2 03/12: chạy từ ý tưởng → segment dài đúng 4/6/8/10/15s như Vidora tạo; kịch bản có sẵn giữ mặc định 15s của template */
    @Test
    void fromIdeaPinsTheRenderLengths(@TempDir Path d) throws Exception {
        Path tpl = d.resolve("template.json");
        Files.writeString(tpl, TPL);
        Path src = Files.createDirectories(d.resolve("production-x").resolve("source"));
        Path pin = src.resolve("segment-length.json");
        Files.writeString(pin, TPL);

        assertNull(PipelineService.applySegmentLength(src, tpl, 15, false), "kịch bản có sẵn: ghim template như cũ");
        assertEquals(TPL, Files.readString(pin, StandardCharsets.UTF_8));

        assertNotNull(PipelineService.applySegmentLength(src, tpl, 15, true));
        String j = Files.readString(pin, StandardCharsets.UTF_8);
        assertTrue(j.contains("\"maxSegmentSeconds\": 15") && j.contains("\"maxContentSeconds\": 14") && j.contains("\"renderSeconds\": [4, 6, 8, 10, 15]"), j);
        assertNotNull(new com.fasterxml.jackson.databind.ObjectMapper().readTree(j).get("renderSeconds"), "JSON hợp lệ");
        assertNull(PipelineService.applySegmentLength(src, tpl, 15, true), "ghi lại cùng giá trị: không đổi");

        assertNotNull(PipelineService.applySegmentLength(src, tpl, 12, true));
        assertTrue(Files.readString(pin, StandardCharsets.UTF_8).contains("\"renderSeconds\": [4, 6, 8, 10]"), "chỉ các mức không vượt trần đã chọn");

        assertNotNull(PipelineService.applySegmentLength(src, tpl, 15, false));
        assertEquals(TPL, Files.readString(pin, StandardCharsets.UTF_8), "đổi về kịch bản có sẵn: trả lại ghim template");
    }

    @Test
    void defaultIs15() {
        assertEquals(15, new Project().segmentSeconds);
    }
}
