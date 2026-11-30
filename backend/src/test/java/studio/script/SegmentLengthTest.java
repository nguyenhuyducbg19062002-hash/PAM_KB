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

    @Test
    void defaultIs15() {
        assertEquals(15, new Project().segmentSeconds);
    }
}
