package studio.script;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class CastLookTest {

    /** Mẫu IDEA 30 (layout C của bộ biên kịch): cả dàn da nâu, tóc đen; thám tử 47 và bác sĩ 50 gần như một khuôn. */
    private static final String KB = """
            # Characters

            ### CHAR-AUDREY — Audrey Hayes

            **Aliases:** Audrey Hayes, Audrey

            **Script facts:** 38 years old, woman. The female lead, Marcus's wife.

            **Appearance:** A 38-year-old woman, 1.70 m tall, with deep brown skin, an oval face. Her natural black hair falls to her shoulders.

            ### CHAR-MARCUS — Marcus Hayes

            **Aliases:** Marcus Hayes, Marcus

            **Script facts:** 41 years old, man. Audrey's husband, the villain.

            **Appearance:** A 41-year-old man with medium brown skin, a short black fade haircut, and a neatly trimmed full beard.

            ### CHAR-DETECTIVE — James Carter

            **Aliases:** James Carter, James, Detective Carter

            **Script facts:** 47 years old, man. The detective.

            **Appearance:** A 47-year-old Black American man with deep brown skin, short black hair streaked with grey, and a neatly trimmed full beard.

            ### CHAR-DOCTOR-B — Michael Bennett

            **Aliases:** Michael Bennett, Michael, Dr. Bennett

            **Script facts:** 50 years old, man. A second doctor.

            **Appearance:** A 50-year-old Black American man with deep brown skin, short black hair flecked with grey, and a neatly trimmed full beard.

            ### CHAR-GRACE — Grace Morgan

            **Aliases:** Grace Morgan, Grace

            **Script facts:** 38 years old, woman. Audrey's lawyer friend.

            **Appearance:** A 38-year-old Black American woman with deep brown skin and a straight black chin-length bob.
            """;

    /** Kiểu cũ (cầu nối Writer → Omni): đã theo thị trường Mỹ, hai người cùng tuổi khác hẳn tóc. */
    private static final String LEGACY = """
            # Characters

            ## CLAIRE WHITMORE — 34
            The female lead, a strategist betrayed by her husband.

            Id: CHAR-CLAIRE
            Aliases: Claire Whitmore, Claire
            Visual: A White American woman with fair skin, long honey-blonde hair worn loose, grey-green eyes, a small mole on the left jaw.
            Voice: Warm mid-low pitch, General American accent

            ## DEREK WHITMORE — 37
            Her husband, the antagonist.

            Id: CHAR-DEREK
            Aliases: Derek Whitmore, Derek
            Visual: A White American man with light skin, short dark brown hair, clean-shaven, a bump on the nose bridge.
            Voice: Smooth baritone, General American accent

            ## VANESSA COLE — 33
            The mistress.

            Id: CHAR-VANESSA
            Aliases: Vanessa Cole, Vanessa
            Visual: A White American woman with olive skin, a sleek black chin-length bob, a gap between the front teeth.
            Voice: Bright, quick, General American accent
            """;

    @Test
    void parsesBothLayouts() {
        List<CastLook.Person> kb = CastLook.parse(KB);
        assertEquals(5, kb.size());
        assertEquals("Audrey Hayes", kb.get(0).name());
        assertEquals(38, kb.get(0).age());
        assertEquals("woman", kb.get(0).gender());
        assertEquals("man", kb.get(2).gender());
        assertTrue(kb.get(2).aliases().contains("Detective Carter"));
        List<CastLook.Person> lg = CastLook.parse(LEGACY);
        assertEquals(3, lg.size());
        assertEquals("CHAR-DEREK", lg.get(1).id());
        assertEquals(37, lg.get(1).age());
        assertEquals("man", lg.get(1).gender());
    }

    @Test
    void traits() {
        assertEquals("black", CastLook.hairColour("Her natural black hair falls to her shoulders."));
        assertEquals("blonde", CastLook.hairColour("long honey-blonde hair worn loose"));
        assertEquals("grey", CastLook.hairColour("short curly silver hair"));
        assertEquals("deep", CastLook.skin("with deep brown skin"));
        assertEquals("brown", CastLook.skin("with medium brown skin"));
        assertEquals("light", CastLook.skin("with fair skin"));
        assertEquals("olive", CastLook.skin("with olive skin"));
        assertEquals("shoulder", CastLook.hairLength("hair falls to her shoulders"));
        assertEquals("chin", CastLook.hairLength("a straight black chin-length bob"));
    }

    @Test
    void usMarketFlagsAfricanCodedLeadsAndLookalikes() {
        List<String> bad = CastLook.issues(CastLook.parse(KB), true);
        assertTrue(bad.stream().anyMatch(s -> s.startsWith("Audrey Hayes is a lead")), bad.toString());
        assertTrue(bad.stream().anyMatch(s -> s.startsWith("Marcus Hayes is a lead")), bad.toString());
        assertTrue(bad.stream().anyMatch(s -> s.contains("5 of 5 characters")), bad.toString());
        assertTrue(bad.stream().anyMatch(s -> s.startsWith("James Carter and Michael Bennett")), bad.toString());
        assertTrue(bad.stream().anyMatch(s -> s.startsWith("Audrey Hayes and Grace Morgan")), "cùng 38, cùng tóc đen, da nâu sẫm: " + bad);
        // không chọn thị trường Mỹ: chỉ còn cặp dễ tráo mặt
        List<String> any = CastLook.issues(CastLook.parse(KB), false);
        assertTrue(any.stream().noneMatch(s -> s.contains("is a lead") || s.contains("characters are written")), any.toString());
        assertEquals(2, any.size(), any.toString());
    }

    @Test
    void usMarketCastPasses() {
        assertEquals(List.of(), CastLook.issues(CastLook.parse(LEGACY), true));
    }

    @Test
    void promptScanFindsAlikePairUnboundNameAndDuplicate() {
        String prompts = """
                1. GENERATION GOAL Cinematic. REFERENCE BINDING @CHAR-DETECTIVE-1 = James (man, 47 years old). @CHAR-DOCTOR-B-1 = Michael (man, 50 years old). @LOC-1 = the corridor. SCENE STATE James talks to Michael. Dialogue: - James, asks: "Where is Audrey?" CONSTRAINTS none.
                2. GENERATION GOAL Cinematic. REFERENCE BINDING @CHAR-AUDREY-1 = Audrey (woman, 38 years old). @CHAR-AUDREY-2 = Audrey (woman, 38 years old). SCENE STATE Audrey watches Marcus leave. Dialogue: - Grace, says: "Go." CONSTRAINTS none.
                """;
        List<CastLook.PromptIssue> r = CastLook.scanPrompts(prompts, CastLook.parse(KB));
        assertTrue(r.stream().anyMatch(i -> i.segment() == 1 && i.kind().equals("ALIKE")), r.toString());
        assertTrue(r.stream().noneMatch(i -> i.segment() == 1 && i.kind().equals("UNBOUND")), "Audrey chỉ có trong lời thoại: " + r);
        assertTrue(r.stream().anyMatch(i -> i.segment() == 2 && i.kind().equals("DUP")), r.toString());
        assertTrue(r.stream().anyMatch(i -> i.segment() == 2 && i.kind().equals("UNBOUND") && i.text().startsWith("Marcus")), r.toString());
        assertTrue(r.stream().anyMatch(i -> i.segment() == 2 && i.kind().equals("SPEAKER") && i.text().startsWith("Grace")), r.toString());
    }

    @Test
    void marketBlockIsSeparateFromCompliance() {
        RulesStore.RuleSet m = RulesStore.defaults().stream().filter(x -> x.id.equals(CastLook.MARKET_US)).findFirst().orElseThrow();
        assertEquals("market", m.group);
        assertTrue(new Project().ruleIds.contains(CastLook.MARKET_US), "dự án mới mặc định chọn thị trường Mỹ");
        assertTrue(RulesStore.marketUs(new Project().ruleIds));
    }

    /** Soát thật: CAST_DIR=thư mục giao (có FINAL_VIDEO_PROMPTS.txt), CAST_CHARS=input/characters.md (bỏ qua khi không đặt). */
    @Test
    void realDelivery() throws Exception {
        String d = System.getenv("CAST_DIR"), c = System.getenv("CAST_CHARS");
        if (d == null || c == null || d.isBlank()) return;
        var issues = CastLook.scanDelivery(java.nio.file.Path.of(d), java.nio.file.Path.of(c));
        var design = CastLook.issues(java.nio.file.Path.of(c), true);
        System.out.println("DESIGN " + design.size());
        design.forEach(x -> System.out.println("  " + x));
        System.out.println("PROMPT " + issues.size());
        java.util.Map<String, Long> k = new java.util.TreeMap<>();
        for (var i : issues) k.merge(i.kind(), 1L, Long::sum);
        System.out.println("  " + k);
        issues.stream().limit(15).forEach(x -> System.out.println("  " + x));
    }
}
