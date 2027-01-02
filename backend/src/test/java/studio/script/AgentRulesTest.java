package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.TreeSet;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

class AgentRulesTest {
    private static final Path ENGINES = Path.of("..", "engines").toAbsolutePath().normalize();
    private static final Path OMNI = ENGINES.resolve("omni-flash-b"), SEEDANCE = ENGINES.resolve("seedance25");

    @Test
    void omniRunsTheChecksOfItsOwnWorkspaceOnly() {
        AgentRules r = new AgentRules(OMNI, "phim", null);
        Path ws = OMNI.resolve("production-phim");
        assertTrue(r.mayRun(ws, List.of("tools/check-specs.mjs", "characters")));
        assertTrue(r.mayRun(OMNI, List.of("production-phim/tools/build-full-video-prompts.mjs", "--check", "planning/full-plan/sc-1.mjs")));
        for (List<String> a : List.of(List.of("tools/build-full-video-prompts.mjs"), List.of("tools/build-full-video-prompts.mjs", "x.mjs", "--check"), List.of("tools/build-full-video-prompts.mjs", "--checkx")))
            assertFalse(r.mayRun(ws, a), "build đầy đủ là việc của app: " + a);
        assertTrue(r.allowed().containsAll(List.of("Bash(cat:*)", "Bash(cut:*)")));
        for (String c : r.allowed()) if (c.contains("build-full-video-prompts")) assertTrue(c.endsWith(" --check:*)"), c);
        for (String[] a : new String[][]{{"tools/deliver-output.mjs", "x"}, {"planning/full-plan/sc-1.mjs"}, {"planning/tools/check-specs.mjs"}, {"../run-pipeline.mjs"}, {"tools/../planning/x.mjs"}})
            assertFalse(r.mayRun(ws, List.of(a)), a[0]);
        assertFalse(r.mayRun(OMNI.resolve("production-khac"), List.of("tools/check-specs.mjs")));
        AgentRules worker = new AgentRules(OMNI, "phim", "work/phim-a/production-phim");
        assertTrue(worker.mayRun(OMNI.resolve("work/phim-a/production-phim"), List.of("tools/plan-status.mjs")));
        assertFalse(worker.mayRun(ws, List.of("tools/plan-status.mjs")));
    }

    @Test
    void writesStayInTheAuthoredFiles() {
        AgentRules r = new AgentRules(OMNI, "phim", null);
        for (String f : List.of("production-phim/source/brief-film.md", "production-phim/planning/full-plan/sc-1.mjs", "production-phim/tools/spec-props.mjs", "input-phim/a.md"))
            assertTrue(r.mayWrite(OMNI.resolve(f)), f);
        for (String f : List.of("production-phim/tools/check-specs.mjs", "production-phim/assets/x.json", "input-phim/original/a.md", "production-khac/source/a.json", "run-pipeline.mjs"))
            assertFalse(r.mayWrite(OMNI.resolve(f)), f);
        AgentRules worker = new AgentRules(OMNI, "phim", "work/phim-a/production-phim");
        assertTrue(worker.mayWrite(OMNI.resolve("work/phim-a/production-phim/planning/full-plan/sc-1.mjs")));
        assertFalse(worker.mayWrite(OMNI.resolve("production-phim/planning/full-plan/sc-1.mjs")));
        assertFalse(worker.mayWrite(OMNI.resolve("input-phim/a.md")));
    }

    @Test
    void seedanceRunsOnlyItsCliAndNeverWritesCode() {
        AgentRules r = new AgentRules(SEEDANCE, "phim", "films/phim");
        assertTrue(r.mayRun(SEEDANCE, List.of("src/cli.mjs", "run", "films/phim", "--accept-assets", "A")));
        assertFalse(r.mayRun(SEEDANCE, List.of("src/cli.mjs", "run", "films/khac")));
        assertFalse(r.mayRun(SEEDANCE, List.of("src/cli.mjs", "init", "films/phim")));
        assertFalse(r.mayRun(SEEDANCE.resolve("films/phim"), List.of("src/cli.mjs", "run", "films/phim")));
        assertTrue(r.mayWrite(SEEDANCE.resolve("films/phim/direction/a.json")));
        assertFalse(r.mayWrite(SEEDANCE.resolve("films/phim/src/cli.mjs")));
        assertFalse(r.mayWrite(SEEDANCE.resolve("films/phim/input/script.md")));
        assertTrue(r.allowed().contains("Bash(node src/cli.mjs run films/phim:*)"));
    }

    @Test
    void keysAndAppDataCannotBeRead() {
        String d = String.join("\n", new AgentRules(OMNI, "phim", null).disallowed());
        for (String p : List.of("/data/**)", "/AppManager/**)", "/.claude/.credentials.json)")) assertTrue(d.contains(p) && d.contains("Read(//"), p);
    }

    /** engine bảo Claude chạy script nào thì script đó phải được phép, không thì luồng kịch bản kẹt */
    @Test
    void everyScriptTheEngineAsksForIsAllowed() throws Exception {
        TreeSet<String> asked = new TreeSet<>();
        for (String f : List.of("run-pipeline.mjs", "production-template/tools/plan-status.mjs", "production-template/tools/spec-worklist.mjs", "production-template/tools/check-specs.mjs",
                "production-template/tools/pipeline.mjs", "production-template/tools/voice-tags.mjs", "production-template/tools/segment-summaries.mjs", "production-template/tools/build-full-video-prompts.mjs")) {
            var m = Pattern.compile("node tools/([\\w-]+)\\.mjs").matcher(Files.readString(OMNI.resolve(f)));
            while (m.find()) asked.add(m.group(1));
        }
        assertTrue(asked.size() > 5, asked.toString());
        asked.removeAll(AgentRules.OMNI_SCRIPTS);
        assertEquals(new TreeSet<>(), asked);
        for (String s : AgentRules.OMNI_SCRIPTS) assertTrue(Files.isRegularFile(OMNI.resolve("production-template/tools/" + s + ".mjs")), s);
    }
}
