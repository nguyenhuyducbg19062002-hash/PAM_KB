package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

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
    void episodeMetaParsesWriterEpisodes() {
        String s = "# Title\n\n---\n\n# EPISODE 1 — \"THE DEAL\"\nEst. Runtime: ~2.4 min\nCharacters: A\n\n---\n\n## Scene 1\n**INT. HALL — NIGHT**\n\n"
                + "Rain hammers the glass. Clara stops.\n\n**CLARA** \"No.\"\n\n> 🎣 End Hook: The envelope is empty.\n\n---\n\n"
                + "# EPISODE 2 — \"PAYBACK\"\nEst. Runtime: ~3.0 min\n\n---\n\n## Scene 1\n**EXT. STREET — DAY**\n\nShe walks.\n\nEND\n";
        EpisodeMetaService.Meta m = EpisodeMetaService.parse(s);
        assertEquals(2, m.episodes.size());
        assertEquals("EP01", m.episodes.get(0).id);
        assertEquals("THE DEAL", m.episodes.get(0).title);
        assertEquals(2.4, m.episodes.get(0).estMinutes);
        assertEquals("INT. HALL — NIGHT", m.episodes.get(0).openingHeading);
        assertEquals("Rain hammers the glass. Clara stops.", m.episodes.get(0).openingAction);
        assertEquals("The envelope is empty.", m.episodes.get(0).endHook);
        assertTrue(m.episodes.get(1).finalEpisode);
    }

    @Test
    void bibleParsesOmniCharacters() {
        String md = "# Characters\n\n## CLARA HAYES — 28\nThe lead.\n\nId: CHAR-CLARA\nAliases: CLARA, MISS HAYES\nVisual: freckles across the nose, left brow higher.\n"
                + "Voice: low, steady.\n\n## BRAD — 31\nId: CHAR-BRAD\nVisual: a bump on the nose bridge.\nVoice: fast.\n";
        var cs = VisualBible.parseCharacters(md);
        assertEquals(2, cs.size());
        assertEquals("CHAR-CLARA", cs.get(0).id);
        assertEquals("28", cs.get(0).age);
        assertEquals("CLARA, MISS HAYES", cs.get(0).aliases);
        assertEquals("The lead.", cs.get(0).role);
        assertEquals("a bump on the nose bridge.", cs.get(1).visual);
    }

    @Test
    void packGroupsSmallScenesAndPutsBigWorkFirst() {
        var order = List.of("S1", "S2", "S3", "S4", "S5", "S6");
        var w = java.util.Map.of("S1", 1, "S2", 1, "S3", 17, "S4", 2, "S5", 3, "S6", 1);
        var g = PipelineService.pack(order, w, 6);
        assertEquals(List.of("S3"), g.get(0), "cảnh to đứng một mình, chạy trước");
        int total = g.stream().mapToInt(List::size).sum();
        assertEquals(6, total, "không mất / lặp cảnh");
        for (var grp : g.subList(1, g.size()))
            assertTrue(grp.stream().mapToInt(w::get).sum() <= 6, "nhóm nhỏ không vượt 6 segment: " + grp);
        assertTrue(g.size() <= 3, "6 cảnh nhỏ gom lại còn ít worker: " + g);
        // thứ tự cảnh trong nhóm theo thứ tự phim
        for (var grp : g) assertEquals(grp.stream().sorted(java.util.Comparator.comparingInt(order::indexOf)).toList(), grp);
    }

    @Test
    void targetFor30Minutes150Segments() {
        var t = ForecastService.target(30, 150, 6, new ForecastService.Cal(0.45, 0.55, 4, 44, 81, 0));
        assertEquals(30, ((Number) t.get("scenesRecommended")).intValue());
        assertTrue(((Number) t.get("secondsPerSegment")).doubleValue() == 12.0);
    }

    @Test
    void bridgeConvertsWriterDialogue() {
        BridgeService.Converted c = BridgeService.convertScript("**INT. HALL — NIGHT**\n\n**CLARA** (cold) \"Get out.\"\nShe turns.\n");
        assertEquals(1, c.dialogue());
        assertTrue(c.text().contains("**CLARA (cold):** Get out."), c.text());
        assertTrue(c.text().contains("**INT. HALL — NIGHT**"));
    }

    @Test
    void qcDecisionForAutoApprove() {
        assertEquals("Đạt", WriterPipelineService.decisionOf("## Kết luận\n**Quyết định nội dung:** Đạt — lý do"));
        assertEquals("Sửa cục bộ", WriterPipelineService.decisionOf("Quyết định: Sửa cục bộ (EP03)"));
        assertEquals("Sửa cấu trúc", WriterPipelineService.decisionOf("Quyết định: không đạt"));
        assertEquals("Sửa cấu trúc", WriterPipelineService.decisionOf("Quyết định: Đạt\nQuyết định cuối: Sửa cấu trúc"));
        assertEquals("Chưa đủ dữ liệu", WriterPipelineService.decisionOf("- Quyết định nội dung: Chưa đủ dữ liệu"));
        assertNull(WriterPipelineService.decisionOf("Các cảnh quyết định cần thêm hành động."));
        assertNull(WriterPipelineService.decisionOf("Quyết định: xem mục dưới, nhiều chỗ cần cân nhắc trước khi đạt"));
    }

    @Test
    void castGuardFindsRecurringNamedPeopleMissingFromCharacters() {
        String chars = """
                # Characters

                ## Clara Bennett — 27
                the bride

                ## Sheriff Ward Tolliver — 48
                Id: CHAR-TOLLIVER
                Aliases: Tolliver

                ## Widow Greta Kessler — 71
                """;
        String script = """
                # EPISODE 1 — "ONE"
                Characters: Clara Bennett, Ephraim Toll, Platform Crowd, Ashcroft Driver, Pike's Drivers
                **TOLL** "Consignee's supposed to sign."
                **CLARA** "Sixty-four pounds."
                # EPISODE 2 — "TWO"
                Characters: Clara Bennett, Ephraim Toll, Silas Fenn, Greta Kessler, Sheriff Ward Tolliver, Miner
                **TOLL:** Next.
                **MINER** "Ha."
                # EPISODE 3 — "THREE"
                Characters: Clara Bennett, Silas Fenn, Holt, Second Driver
                **HOLT** "Sixty."
                # EPISODE 4 — "FOUR"
                Characters: Clara Bennett, Abel Stroud
                **HOLT** "Again."
                """;
        var miss = CastGuard.missing(script, chars);
        var names = miss.stream().map(CastGuard.Missing::name).toList();
        assertEquals(List.of("Ephraim Toll", "Silas Fenn", "Holt"), names, "Abel Stroud chỉ 1 tập; vai chung chung bị bỏ qua");
        assertEquals(List.of(1, 2), miss.get(0).units());
        assertEquals(2, miss.get(0).lines());
        assertEquals(0, miss.get(1).lines(), "người không thoại vẫn được tính");
        assertEquals(List.of(3, 4), miss.get(2).units(), "cue không có trong dòng Characters vẫn được đếm");

        String full = chars + "\n## Ephraim Toll — 50\nId: CHAR-EPHRAIM\nAliases: Toll\n\n## Silas Fenn — 40\n\n## Holt — 45\n";
        assertTrue(CastGuard.missing(script, full).isEmpty());
    }

    @Test
    void castGuardNamedRoleFilter() {
        assertTrue(CastGuard.isNamed("Holt"));
        assertTrue(CastGuard.isNamed("Sheriff Ward Tolliver"));
        assertFalse(CastGuard.isNamed("Road Commissioner"));
        assertFalse(CastGuard.isNamed("Pike's Drivers"));
        assertFalse(CastGuard.isNamed("Sheriff"));
        assertFalse(CastGuard.isNamed("the miner"));
    }

    /** IDEA 30 (01/12): "**BACK TO SCENE**" đứng một mình bị coi là nhân vật lặp 3 tập → Claude không viết hồ sơ → cầu nối FAILED. */
    @Test
    void castGuardIgnoresBoldOnlyTransitionLines() {
        String script = """
                # EPISODE 1
                **FLASHBACK**
                **BACK TO SCENE**
                **NOAH:** Security pulled the camera.
                # EPISODE 2
                **BACK TO SCENE**
                **NOAH** "Again."
                """;
        var names = CastGuard.missing(script, "# Characters\n").stream().map(CastGuard.Missing::name).toList();
        assertEquals(List.of("Noah"), names);
    }
    @Test
    void deleteTreeOnlyUnlinksJunctionsAndNeverEntersTheEngine() throws Exception {
        org.junit.jupiter.api.Assumptions.assumeTrue(System.getProperty("os.name").toLowerCase().contains("win"));
        Path tmp = Files.createTempDirectory("ss2-junction");
        Path engine = Files.createDirectories(tmp.resolve("production"));
        Files.writeString(engine.resolve("tool.mjs"), "x");
        Path base = Files.createDirectories(tmp.resolve("work").resolve("film-a1"));
        Files.createDirectories(base.resolve("production-film").resolve("planning"));
        Path link = base.resolve("production");
        Process mk = new ProcessBuilder("cmd", "/c", "mklink", "/J", link.toString(), engine.toString()).redirectErrorStream(true).start();
        mk.getInputStream().readAllBytes();
        assertEquals(0, mk.waitFor());
        assertTrue(PipelineService.isLink(link), "junction phải được nhận là liên kết");
        assertFalse(PipelineService.isLink(engine), "thư mục thật không phải liên kết");
        PipelineService.deleteTree(base);
        assertFalse(Files.exists(base, java.nio.file.LinkOption.NOFOLLOW_LINKS), "bản sao phải được xóa");
        assertTrue(Files.isRegularFile(engine.resolve("tool.mjs")), "engine gốc không được bị xóa qua junction");
        PipelineService.deleteTree(tmp);
    }
}
