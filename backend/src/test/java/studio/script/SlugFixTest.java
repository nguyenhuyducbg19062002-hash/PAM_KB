package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class SlugFixTest {

    private static final String SCRIPT = """
            # EPISODE 7 — "THE TRUCK"

            ## Scene 1
            **EXT. HAP'S PLACE, BACK PENS — DAWN**

            Hap stands there as the trailer gate slams.

            ## Scene 2
            **INSERT — PHONE SCREEN**

            The sheriff's office page. A booking photo.

            ## Scene 3
            **INT. COUNTY JAIL, VISITING ROOM — DAY**

            **HAP:** You eat anything?

            # EPISODE 8 — "NEXT"

            ## Scene 1
            **INSERT — NEWSPAPER**

            A headline.

            ## Scene 2: INT. DINER — NIGHT
            """;

    @Test
    void insertSceneIsMergedIntoThePreviousSceneAndLaterScenesRenumbered() {
        SlugFix.Result r = SlugFix.fix(SCRIPT);
        assertEquals(1, r.merged().size(), r.merged().toString());
        assertTrue(r.text().contains("Insert — the phone screen."), r.text());
        assertFalse(r.text().contains("**INSERT — PHONE SCREEN**"));
        assertTrue(r.text().contains("## Scene 2\n**INT. COUNTY JAIL"), r.text());
        assertFalse(r.text().contains("## Scene 3"));
        // cảnh đầu tập: không có cảnh trước để gộp → để nguyên, báo lại
        assertEquals(1, r.left().size());
        assertTrue(r.text().contains("**INSERT — NEWSPAPER**"));
        assertTrue(r.text().contains("## Scene 2: INT. DINER — NIGHT"), "số cảnh ở tập sau không bị đánh lại");
    }

    @Test
    void scriptErrorsDoNotSendClaudeToRewriteCharacters() {
        assertFalse(BridgeService.charactersError("input errors (1):\n  final script.md:1020: Scene 2 has no slugline (INT./EXT. …) before the next scene\n      > ## Scene 2\n"));
        assertTrue(BridgeService.charactersError("input errors (1):\n  characters.md:12: unknown field\n"));
    }

    /** Sửa thật: SLUG_FILE=…/input/final script.md (bỏ qua khi không đặt). */
    @Test
    void realFile() throws Exception {
        String f = System.getenv("SLUG_FILE");
        if (f == null || f.isBlank()) return;
        Path p = Path.of(f);
        SlugFix.Result r = SlugFix.fix(Files.readString(p, StandardCharsets.UTF_8));
        System.out.println("MERGED " + r.merged() + " LEFT " + r.left());
        if (r.changed()) Files.writeString(p, r.text(), StandardCharsets.UTF_8);
    }
}
