package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SpeechFitTest {

    private static final String TIMELINE = """
            GENERATION GOAL
            Requested duration: 11 seconds.

            [0-2s]
            Shot size: Close-up
            Action: Harold slams the folder.
            Dialogue:
            - Harold, accuses the husband; voice loud, short hard pauses, 'ONE' drawn out: "You ignored your CFO, wasted our money and pushed out the ONE person keeping this project alive!"
            Dialogue span: this line is spoken once and runs unbroken across this shot and the next 2 shots, in one continuous delivery.
            Eyeline: Harold looks at Marcus

            [2-4.5s]
            Dialogue continuation: Harold keeps speaking the same unbroken line.

            [4.5-7s]
            Action: Marcus takes the verdict.

            [7-9s]
            Dialogue:
            - Marcus, snaps back; voice hard: "You can't prove a single word of that, Harold, not one!"
            Eyeline: Marcus at Harold

            [final hold]
            Held composition.
            AUDIO A female voice is clearly audible through the phone speaker, speaking naturally with the slightly compressed sound of a phone call.
            """;

    private static final String NARRATIVE = """
            Audio: spoken dialogue only.

            [2-6s] Shot 2: Martha at the rail, medium close-up; still. Martha speaks up to Richard.
            Martha's line (plain, hard, steady): {We lost our men in that canyon. Our savings.}

            [6-8s] Shot 3 (dialogue cut): Martha's face, close-up.
            Martha's line (voice catching): {Even my John's ring, and every dollar we had saved for the winter.}

            [8-12s] Shot 4: Richard on the step.
            """;

    @Test
    void spanAcrossShotsIsCountedAndShortLastShotIsCutAtClipEnd() {
        List<SpeechFit.Issue> out = new ArrayList<>();
        int n = SpeechFit.check(281, "EP14-S2", TIMELINE, out);
        assertEquals(2, n);
        // câu 17 từ được 0–7s (nói nối 3 shot) → đủ; câu 12 từ trong 2s ở shot cuối → cắt cuối clip
        assertTrue(out.stream().noneMatch(i -> i.speaker().equals("Harold")), out.toString());
        SpeechFit.Issue end = out.stream().filter(i -> i.kind().equals("END")).findFirst().orElseThrow();
        assertEquals("Marcus", end.speaker());
        assertEquals("7-9s", end.shot());
        assertTrue(out.stream().anyMatch(i -> i.kind().equals("PHONE") && i.speaker().contains("Marcus")));
    }

    @Test
    void narrativePromptLinesAreRead() {
        List<SpeechFit.Issue> out = new ArrayList<>();
        int n = SpeechFit.check(2, "EP01-S1-B", NARRATIVE, out);
        assertEquals(2, n);
        SpeechFit.Issue t = out.stream().filter(i -> i.kind().equals("TIME")).findFirst().orElseThrow();
        assertEquals("Martha", t.speaker());
        assertEquals("6-8s", t.shot());
        assertTrue(out.stream().noneMatch(i -> i.shot().equals("2-6s")));
    }

    @Test
    void slowDirectionsTakeLonger() {
        String line = "I can't go back there. Not after what Marcus did.";
        assertTrue(SpeechFit.needed(line, "voice trailing off, a long pause") > SpeechFit.needed(line, "flat and fast"));
    }

    @Test
    void writesReport() throws Exception {
        List<SpeechFit.Issue> out = new ArrayList<>();
        int n = SpeechFit.check(1, "EP01-S1", TIMELINE, out);
        Path d = Files.createTempDirectory("sf");
        SpeechFit.write(new SpeechFit.Report(1, n, out), d);
        String md = Files.readString(d.resolve(SpeechFit.MD));
        assertTrue(md.contains("Cắt cuối clip") && md.contains("Marcus"), md);
        assertTrue(Files.readString(d.resolve(SpeechFit.CSV)).contains("END"));
    }

    /** Chạy trên phim thật: SPEECH_WS=…/production-&lt;phim&gt; (bỏ qua khi không đặt). */
    @Test
    void realWorkspace() throws Exception {
        String ws = System.getenv("SPEECH_WS");
        if (ws == null || ws.isBlank()) return;
        SpeechFit.Report r = SpeechFit.scan(Path.of(ws));
        System.out.printf("REAL: %d segment, %d câu, END %d, TIME %d, PHONE %d%n", r.segments(), r.lines(), r.count("END"), r.count("TIME"), r.count("PHONE"));
        for (SpeechFit.Issue i : r.issues()) System.out.println("  " + i);
        assertTrue(r.lines() > 0);
        String out = System.getenv("SPEECH_OUT");
        if (out != null && !out.isBlank()) SpeechFit.write(r, Path.of(out));
    }
}
