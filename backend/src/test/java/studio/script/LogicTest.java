package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class LogicTest {

    @Test
    void researchSectionsKeepsOnlyTheSectionsRunPromptNames() throws Exception {
        Path doc = Path.of("..", "engines", "writer-pipeline", "nghien-cuu-phuong-phap-20261030", "bao-cao.md");
        String full = Files.readString(doc, StandardCharsets.UTF_8).replace("\r\n", "\n");
        String cut = WriterPipelineService.researchSections(full);
        assertTrue(cut.startsWith("### A.2."), cut.substring(0, 40));
        assertTrue(cut.contains("### A.3."));
        assertTrue(cut.contains("### B.3."));
        assertTrue(cut.contains("### B.4."));
        assertTrue(cut.contains("## D."));
        assertTrue(cut.contains("### D.8."), "mục D gồm cả các mục con");
        assertFalse(cut.contains("### A.4."), "A.4 không được chỉ định");
        assertFalse(cut.contains("## C."), "phần C không được chỉ định");
        assertFalse(cut.contains("Ghi chú về các kết quả cũ"), "mục sau D không lọt vào");
        assertTrue(cut.length() < full.length() * 0.8, "phải gọn hơn rõ: " + cut.length() + " / " + full.length());
    }

    @Test
    void researchSectionsFallsBackToWholeDocWhenHeadingsMissing() {
        assertEquals("no headings here", WriterPipelineService.researchSections("no headings here"));
    }

    @Test
    void rateLimitMessagesAreRecognised() {
        assertTrue(ClaudeCli.rateLimited("You've hit your 5-hour limit · resets 6:30pm (Asia/Ho_Chi_Minh)"));
        assertTrue(ClaudeCli.rateLimited("API Error: 429 rate_limit_error"));
        assertFalse(ClaudeCli.rateLimited("Claude Code báo lỗi: tool failed"));
        assertFalse(ClaudeCli.rateLimited("the gate limit is 22 words"));
    }

    @Test
    void renderResultWords() {
        assertEquals("ok", RenderLedger.normResult("OK"));
        assertEquals("retry", RenderLedger.normResult("lại"));
        assertEquals("refused", RenderLedger.normResult("chặn"));
        assertNull(RenderLedger.normResult("maybe"));
        assertEquals("PROMINENT_PEOPLE_FILTER_FAILED", RenderLedger.errorCode("bị PROMINENT_PEOPLE_FILTER_FAILED lần 2"));
        assertEquals("mặt bị lệch", RenderLedger.errorCode("mặt bị lệch so với ref"));
    }

    @Test
    void bodyWordsCountsAfterHeader() {
        assertEquals(3, ForecastService.bodyWords("# Title\nGenre: x\n---\none two three"));
        assertEquals(0, ForecastService.bodyWords(""));
    }

    @Test
    void stageKeyGroupsBatches() {
        assertEquals("Bước 4: viết các tập", CostLedger.stageKey("Bước 4: viết EP05–EP08 (4/11 tập đã xong)"));
        assertEquals("Bước PLANS", CostLedger.stageKey("Bước PLANS — song song: 3/40 cảnh xong"));
    }

    @Test
    void settingsStepOverrides() {
        Settings s = new Settings();
        s.model = "claude-opus-5-5";
        s.stageModels.put("PLANS", "claude-sonnet-5-5");
        assertEquals("claude-sonnet-5-5", s.modelFor("PLANS"));
        assertEquals("claude-opus-5-5", s.modelFor("SPECS"));
        assertEquals("claude-opus-5-5", s.modelFor(null));
        s.stageEffort.put("PLANS", "medium");
        assertEquals("medium", s.effortFor("PLANS"));
        assertEquals("high", s.effortFor("writer"));
    }

    @Test
    void bridgeConvertsWriterDialogue() {
        BridgeService.Converted c = BridgeService.convertScript("**INT. HALL — NIGHT**\n\n**CLARA** (cold) \"Get out.\"\nShe turns.\n");
        assertEquals(1, c.dialogue());
        assertTrue(c.text().contains("**CLARA (cold):** Get out."), c.text());
        assertTrue(c.text().contains("**INT. HALL — NIGHT**"));
    }
}
