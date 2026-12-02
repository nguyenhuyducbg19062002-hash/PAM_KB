package studio.script;

import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

/** Báo cáo diễn xuất / vị trí / bối cảnh (02/12/2026) + hồ sơ diễn trong characters.md. */
class QualityReportsTest {

    static final String CHARS = """
            # Characters

            ## Daniel Cole — 34
            founder

            Id: CHAR-DANIEL
            Voice: short declaratives
            Pressure: gets quieter and more physical; he never raises his voice
            Countered: goes straight to the person
            Falls: chooses people over assets
            Mask: a trucker's plainness; checks his watch

            ## Richard Pryce — 63
            chairman

            Id: CHAR-RICHARD
            Voice: slow, measured
            """;

    static final String PROMPT = """
            TIMELINE

            [0-3s]
            Shot size: Medium shot
            Composition: Daniel on the left, Richard beyond; positions in this shot: Daniel on the left of the frame, facing the camera; Richard on the right of the frame, with their back to the camera
            Performance:
            - Daniel — stimulus: x; visible reaction: a cold hard stare
            - Richard — stimulus: y; visible reaction: a cold hard stare
            Dialogue:
            - Daniel, warns him; voice loud, a sudden shout on 'no': "No."

            [3-6s]
            Shot size: Wide shot
            Composition: Daniel and Richard at the table
            Performance:
            - Daniel — stimulus: x; visible reaction: cold
            - Richard — stimulus: y; visible reaction: cold
            """;

    @Test
    void profilesAreReadInBothLayouts() {
        var p = Acting.parse(CHARS);
        assertEquals(2, p.size());
        assertEquals("CHAR-DANIEL", p.get(0).id());
        assertEquals(4, p.get(0).behavior().size());
        assertTrue(p.get(1).behavior().isEmpty());
        assertEquals("Daniel", Acting.shortName(p.get(0)));
        var c = Acting.parse("# Characters\n\n### CHAR-AUDREY — Audrey Hayes\n\n**Voice:** warm\n\n**Pressure:** smiles wider\n\n**Mask:** smooths her sleeve\n");
        assertEquals(1, c.size());
        assertEquals("smiles wider", c.get(0).behavior().get("pressure"));
        assertEquals("Audrey", Acting.shortName(c.get(0)));
    }

    @Test
    void reportsFindSameActingAgainstProfilePositionsAndThinSets(@TempDir Path ws) throws Exception {
        Files.createDirectories(ws.resolve("video-full/001"));
        StringBuilder many = new StringBuilder(PROMPT);
        for (int i = 0; i < 8; i++) many.append(PROMPT.substring(PROMPT.indexOf("[0-3s]")).replace("[0-3s]", "[" + (10 + i) + "-" + (11 + i) + "s]"));
        Files.writeString(ws.resolve("video-full/001/prompt.txt"), many.toString(), StandardCharsets.UTF_8);
        Path chars = ws.resolve("characters.md");
        Files.writeString(chars, CHARS, StandardCharsets.UTF_8);
        Files.createDirectories(ws.resolve("assets"));
        Files.writeString(ws.resolve("assets/reference-prompts.txt"),
                "Photorealistic location reference sheet of a real place. THE PLACE: The Office, a room: x. STABLE DRESSING (the same): a desk, a chair. STATE OF USE x. Visible traces: a cup left out.\n", StandardCharsets.UTF_8);

        var a = QualityReports.acting(ws, chars);
        assertFalse(a.samePairs().isEmpty(), a.md());
        assertFalse(a.against().isEmpty(), "Daniel never raises his voice but the delivery shouts");
        assertEquals(java.util.List.of("Richard Pryce"), a.noProfile());

        var p = QualityReports.positions(ws);
        assertTrue(p.missing() > 0, p.md());
        assertTrue(p.backTurned() > 0, p.md());
        assertTrue(p.placed() > 0);

        var s = QualityReports.sets(ws);
        assertEquals(1, s.locations());
        assertEquals(1, s.thin().size(), s.md());
    }

    /** chạy trên phim thật nếu máy có (không bắt buộc): in tóm tắt để so trước/sau */
    @Test
    void realFilmIfPresent() throws Exception {
        Path ws = Path.of(System.getProperty("qr.ws", "C:/Users/admin/Desktop/New folder/Omni-Flash-Pipeline-15s/production-table-one"));
        Path ch = Path.of(System.getProperty("qr.chars", "C:/Users/admin/Desktop/New folder/Omni-Flash-Pipeline-15s/input-table-one/characters.md"));
        Assumptions.assumeTrue(Files.isDirectory(ws.resolve("video-full")));
        Path out = Files.createTempDirectory("qr");
        System.out.println("QR " + ws + " → " + QualityReports.writeAll(ws, ch, out) + " (" + out + ")");
    }
}
