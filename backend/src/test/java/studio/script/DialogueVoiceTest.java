package studio.script;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import org.junit.jupiter.api.Test;

/** CRAFT mục 12 (02/12/2026): kiểm thoại "máy đọc thông tin" bằng code — chỉ báo. */
class DialogueVoiceTest {

    private static final String ROBOT = """
            **RUTH** (quiet) "Buttermilk. Every Friday. Thirty years."
            **DEREK** (level) "Sunday chicken. June 1994. Buttermilk, overnight. One spoon of peach syrup."
            **VANESSA** (smiling) "Receipts prove she buys milk."
            **RUTH** (flat) "The chicken has been here thirty years."
            **VANESSA** (cool) "So has the linoleum."
            **DEREK** (level) "I leave at six-thirty."
            **TYLER** (low) "I made your plate first. Exactly like your card."
            **RUTH** (quiet) "I painted those letters. Nineteen ninety-four."
            """;

    private static final String HUMAN = """
            **RUTH** (quiet) "Mm. Every Friday I soak it. Thirty years, Marcus."
            **MARCUS** (fast) "Mama, it's— it's just paint."
            **VANESSA** (bright, for the phone) "Oh my gosh, you guys! Look at this!"
            **RUTH** (a short, disbelieving laugh) "Grandma's? Your grandma's?"
            **DEREK** (level) "I leave at six-thirty."
            **VANESSA** (cool) "So has the linoleum."
            **TYLER** (low) "I didn't dump it."
            **DEE** (loud) "Honey, I've eaten that chicken since nineteen ninety-four!"
            """;

    @Test
    void robotDialogueIsWarned() {
        DialogueVoice.Report r = DialogueVoice.scan(ROBOT);
        assertEquals(8, r.lines());
        assertTrue(r.rate() < 0.35, "rate " + r.rate());
        assertTrue(r.telegrams().size() >= 2, r.telegrams().toString());
        List<String> w = DialogueVoice.warnings(r);
        assertTrue(w.stream().anyMatch(x -> x.contains("đọc như máy")), w.toString());
        assertTrue(w.stream().anyMatch(x -> x.contains("điện tín")), w.toString());
    }

    @Test
    void humanDialoguePasses() {
        DialogueVoice.Report r = DialogueVoice.scan(HUMAN);
        assertEquals(8, r.lines());
        assertTrue(r.rate() >= 0.5, "rate " + r.rate());
        assertTrue(r.telegrams().isEmpty(), r.telegrams().toString());
        assertTrue(DialogueVoice.warnings(r).isEmpty(), DialogueVoice.warnings(r).toString());
    }

    @Test
    void soundsInsideQuotesAndSharedStockReactions() {
        String md = """
                **RUTH** (quiet) "Wait. (sighs) Not here."
                **MARCUS** (fast) "Wait— what?"
                **VANESSA** (cool) "Wait, Derek. *laughs* Really?"
                **DEREK** (level) "Ha."
                """;
        DialogueVoice.Report r = DialogueVoice.scan(md);
        assertEquals(2, r.sounds().size(), r.sounds().toString());
        assertTrue(r.shared().containsKey("wait"), r.shared().toString());
        // a name or endearment shared by everyone is not a stock reaction
        assertFalse(DialogueVoice.scan("""
                **A** "Mama, no."
                **B** "Mama, please."
                **C** "Mama?"
                """).shared().containsKey("mama"));
    }

    @Test
    void splitLineWithAStageNoteIsOneLine() {
        DialogueVoice.Report r = DialogueVoice.scan("**VANESSA** (bright) \"New look—\" (she glances up at the sign) \"—and a new name.\"\n");
        assertEquals(1, r.lines());
        assertTrue(r.sounds().isEmpty());
    }
}
