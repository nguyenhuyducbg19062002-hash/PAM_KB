package studio.script;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * KHÓA THOẠI chạy thật (R-DIR-8): engine giả chỉ có bộ đọc parse-source.mjs của engine thật, một phim nhỏ 3 câu thoại + 1 giọng điện thoại.
 * Bắt được: câu bị đổi trong bản sao (đúng lỗi IDEA_03_12_01: "How are YOU?" → "And how are YOU?"), câu bị viết thường ở bản giao
 * ("ME" → "me"), câu bị bỏ khỏi bộ giao; không báo nhầm câu chia qua nhiều shot, cue không phải nhân vật được viết lại thành hành động.
 */
class DialogueLockTest {
    private static final Path ROOT = Path.of("..").toAbsolutePath().normalize();
    private static final String FILM = "lock";
    @TempDir Path eng;

    private static final String CHARS = """
            # Characters

            ## GRACE MILLER — 28
            Lead.

            Id: CHAR-GRACE
            Visual: Olive skin, dark bun, blue scrubs.

            ## DYLAN MILLER — 17
            Her son.

            Id: CHAR-DYLAN
            Visual: Tan skin, short black hair, gray hoodie.
            """;
    private static final String SCRIPT = """
            # LOCK

            ## EPISODE 01 — LOCK (TARGET 0:30)

            ## Scene 1: INT. KITCHEN — NIGHT

            Grace sits at the table.

            GRACE: What about ME? You never asked.

            CLOSE ON THE NOTE: one line. PAY BY FRIDAY.

            DYLAN (on phone): How are YOU?

            GRACE: I'm fine. I'm fine, really. Go to sleep, baby, it's late and you have school.
            """;

    @BeforeEach
    void film() throws Exception {
        Path tools = Files.createDirectories(eng.resolve("production-template/tools"));
        Files.copy(ROOT.resolve("engines/omni-flash-b/production-template/tools/parse-source.mjs"), tools.resolve("parse-source.mjs"));
        for (Path d : List.of(eng.resolve("input-" + FILM + "/original"), eng.resolve("input-" + FILM))) {
            Files.createDirectories(d);
            Files.writeString(d.resolve("characters.md"), CHARS, StandardCharsets.UTF_8);
            Files.writeString(d.resolve("final script.md"), SCRIPT, StandardCharsets.UTF_8);
        }
        deliver("- Grace, voice tight, stress on ‘me’: \"What about ME? You never asked.\"",
                "- Grace, softer: \"I'm fine. I'm fine, really.\" [4-9s] Shot size: Close-up Dialogue: - Grace, warm: \"Go to sleep, baby, it's late and you have school.\"");
        overlay("How are YOU?");
    }

    private void deliver(String first, String second) throws Exception {
        Path out = Files.createDirectories(eng.resolve("output/" + FILM));
        Files.writeString(out.resolve("FINAL_VIDEO_PROMPTS.txt"),
                "1. GENERATION GOAL x TIMELINE [0-4s] Shot size: Medium Dialogue: " + first + " [final hold] still\n"
                        + "2. GENERATION GOAL x TIMELINE [0-4s] Shot size: Medium Dialogue: " + second + "\n", StandardCharsets.UTF_8);
    }

    private void overlay(String text) throws Exception {
        Path vf = Files.createDirectories(eng.resolve("production-" + FILM + "/video-full"));
        Files.writeString(vf.resolve("voice-overlay.json"), "{\"rows\":[{\"order\":1,\"segmentId\":\"E01-02\",\"kind\":\"line\",\"text\":\"" + text + "\"}]}", StandardCharsets.UTF_8);
    }

    private DialogueLock.Report scan() throws Exception {
        return DialogueLock.scan(eng, FILM, true, null);
    }

    @Test
    void cleanFilmPasses() throws Exception {
        DialogueLock.Report r = scan();
        assertTrue(r.ok(), r.summary() + " " + r.notInScript() + " " + r.missing() + " " + r.changedInCopy());
        assertEquals(3, r.lines(), "2 câu của Grace + 1 câu điện thoại của Dylan bị khóa");
        assertEquals(1, r.review().size(), "cue 'CLOSE ON THE NOTE' không phải nhân vật: chỉ báo, không chặn");
    }

    @Test
    void changedLineInTheWorkingCopyIsCaught() throws Exception {
        Path copy = eng.resolve("input-" + FILM + "/final script.md");
        Files.writeString(copy, SCRIPT.replace("DYLAN (on phone): How are YOU?", "DYLAN (on phone): And how are YOU?"), StandardCharsets.UTF_8);
        overlay("And how are YOU?");
        DialogueLock.Report r = scan();
        assertFalse(r.ok());
        assertEquals(1, r.changedInCopy().size());
        assertEquals("How are YOU?", r.changedInCopy().get(0).original());
        assertEquals("And how are YOU?", r.changedInCopy().get(0).copy());
        assertEquals(1, r.notInScript().size(), "câu đã đổi lọt ra voice-overlay");
        DialogueLock.Report copyOnly = DialogueLock.scan(eng, FILM, false, null);
        assertEquals(1, copyOnly.changedInCopy().size(), "mode copy (sau mỗi lượt Claude) cũng bắt được");
        assertTrue(DialogueLock.restoreTask(FILM, copyOnly).contains("original \"How are YOU?\""));
    }

    /** kịch bản viết GRACE: "…": bước FIX của engine đòi bỏ cặp nháy bọc câu, khóa thoại không được đòi trả lại */
    @Test
    void quotesAroundAWholeLineAreNotPartOfIt() throws Exception {
        String wrapped = SCRIPT.replace("GRACE: What about ME? You never asked.", "GRACE: \"What about ME? You never asked.\"").replace("DYLAN (on phone): How are YOU?", "DYLAN (on phone): “How are YOU?”");
        assertFalse(SCRIPT.equals(wrapped));
        Path original = eng.resolve("input-" + FILM + "/original/final script.md"), copy = eng.resolve("input-" + FILM + "/final script.md");
        Files.writeString(original, wrapped, StandardCharsets.UTF_8);
        DialogueLock.Report r = scan();
        assertTrue(r.ok(), r.summary() + " " + r.notInScript() + " " + r.missing() + " " + r.changedInCopy());
        Files.writeString(copy, wrapped, StandardCharsets.UTF_8);
        assertTrue(scan().ok());
        Files.writeString(copy, SCRIPT.replace("You never asked.", "You didn't ask."), StandardCharsets.UTF_8);
        assertEquals(1, scan().changedInCopy().size(), "đổi chữ thì vẫn bắt");
        Files.writeString(copy, SCRIPT, StandardCharsets.UTF_8);
        Files.writeString(original, SCRIPT.replace("You never asked.", "You said \"never\"."), StandardCharsets.UTF_8);
        assertEquals(1, scan().changedInCopy().size());
    }

    /** dấu nháy đầu và cuối câu chưa chắc là một cặp; câu bọc nháy chia hai shot thì mỗi mảnh giữ một dấu */
    @Test
    void aLineWithQuotesAtItsEndsCanBeSplitOverShots() throws Exception {
        String said = "GRACE: What about ME? You never asked.", tail = "- Grace, softer: \"I'm fine. I'm fine, really. Go to sleep, baby, it's late and you have school.\"";
        for (String[] c : new String[][]{
                {"\"Fine\" is what you said. I never said \"good\"", "‘Fine’ is what you said.", "I never said ‘good’", "I never said ‘fine’"},
                {"'Cause I asked you. Now tell me where you're goin'", "'Cause I asked you.", "Now tell me where you're goin'", "Now tell me where you were goin'"},
                {"\"What did you say? Tell me now.\"", "‘What did you say?", "Tell me now.’", "Tell me then.’"},
                {"\"What did you say? Tell me now.\"", "What did you say?", "Tell me now.", "Tell me."}}) {
            for (String dir : List.of("/original", ""))
                Files.writeString(eng.resolve("input-" + FILM + dir + "/final script.md"), SCRIPT.replace(said, "GRACE: " + c[0]), StandardCharsets.UTF_8);
            deliver("- Grace, low: \"" + c[1] + "\" [4-9s] Shot size: Close-up Dialogue: - Grace, low: \"" + c[2] + "\"", tail);
            DialogueLock.Report r = scan();
            assertTrue(r.ok(), c[0] + " → " + r.notInScript() + " " + r.missing() + " " + r.changedInCopy());
            deliver("- Grace, low: \"" + c[1] + "\" [4-9s] Shot size: Close-up Dialogue: - Grace, low: \"" + c[3] + "\"", tail);
            r = scan();
            assertFalse(r.ok(), c[3]);
            assertEquals(1, r.missing().size(), c[3]);
        }
    }

    @Test
    void lowercasedCapitalsInTheDeliveryAreCaught() throws Exception {
        deliver("- Grace, voice tight, stress on ‘me’: \"What about me? You never asked.\"",
                "- Grace, softer: \"I'm fine. I'm fine, really. Go to sleep, baby, it's late and you have school.\"");
        DialogueLock.Report r = scan();
        assertFalse(r.ok());
        assertTrue(r.notInScript().stream().anyMatch(s -> s.contains("What about me?")), r.notInScript().toString());
        assertTrue(r.missing().stream().anyMatch(c -> "What about ME? You never asked.".equals(c.original())));
    }

    @Test
    void droppedLineIsCaught() throws Exception {
        deliver("- Grace, voice tight: \"What about ME? You never asked.\"", "- Grace, softer: \"I'm fine. I'm fine, really.\"");
        DialogueLock.Report r = scan();
        assertFalse(r.ok());
        assertEquals(1, r.missing().size(), r.missing().toString());
        assertTrue(r.missing().get(0).original().startsWith("I'm fine. I'm fine, really. Go to sleep"));
    }

    @Test
    void quoteStyleIsNotAChangeButWordsAre() throws Exception {
        // PAM test the-spare-key: "by Friday" inside a line must be delivered as ‘by Friday’ (the prompt wraps lines in "…"): not a change of the words
        String withQuotes = SCRIPT.replace("GRACE: I'm fine. I'm fine, really.", "GRACE: I'm \"fine\". I'm fine, really.");
        Files.writeString(eng.resolve("input-" + FILM + "/original/final script.md"), withQuotes, StandardCharsets.UTF_8);
        Files.writeString(eng.resolve("input-" + FILM + "/final script.md"), withQuotes.replace("\"fine\"", "‘fine’"), StandardCharsets.UTF_8);
        deliver("- Grace, voice tight: \"What about ME? You never asked.\"",
                "- Grace, softer: \"I'm ‘fine’. I'm fine, really. Go to sleep, baby, it's late and you have school.\"");
        assertTrue(scan().ok(), "kiểu ngoặc khác nhau không phải đổi chữ");
        Files.writeString(eng.resolve("input-" + FILM + "/final script.md"), withQuotes.replace("\"fine\"", "‘okay’"), StandardCharsets.UTF_8);
        assertEquals(1, scan().changedInCopy().size(), "đổi chữ trong ngoặc vẫn bị bắt");
    }

    @Test
    void actionLineRewrittenFromAMisreadCueIsOnlyReviewed() throws Exception {
        Path copy = eng.resolve("input-" + FILM + "/final script.md");
        Files.writeString(copy, SCRIPT.replace("CLOSE ON THE NOTE: one line. PAY BY FRIDAY.", "Close on the note. It reads: PAY BY FRIDAY."), StandardCharsets.UTF_8);
        DialogueLock.Report r = scan();
        assertTrue(r.ok(), r.summary());
        assertEquals(1, r.review().size());
    }
}
