package studio.script;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SeedanceScriptTest {
    static final String OMNI = String.join("\n",
            "# EP01 — The Return",
            "",
            "## Scene 1: INT. KITCHEN - NIGHT",
            "",
            "Anna slams the door.",
            "**ANNA (angry):** Where were you?",
            "BEN: Out.",
            "TEXT: \"I'm leaving\"",
            "SFX: thunder",
            "",
            "## Scene 2: Rooftop",
            "BEN (whispering): Sorry.",
            "");

    @Test
    void convertsHeadingsCuesAndScreenText() {
        SeedanceScript.Result r = SeedanceScript.convert(OMNI);
        String md = r.markdown();
        assertTrue(md.contains("# Episode 1: The Return"), md);
        assertTrue(md.contains("## Scene 1\n"), md);
        assertTrue(md.contains("**INT. KITCHEN - NIGHT**"), md);
        assertTrue(md.contains("**ANNA** (angry): Where were you?"), md);
        assertTrue(md.contains("**BEN**: Out.") || md.contains("**BEN** : Out.") || md.contains("**BEN**:"), md);
        assertTrue(md.contains("SUPER:"), md);
        assertEquals(1, r.episodes());
        assertEquals(2, r.scenes());
        assertEquals(3, r.cues());
        assertEquals(List.of("Where were you?", "Out.", "Sorry."), r.cueTexts());
        assertFalse(r.warnings().isEmpty(), "Rooftop không có INT/EXT phải có cảnh báo");
    }

    @Test
    void dialogueLockComparesLoosely() {
        assertTrue(Seedance.dialogueMismatch(List.of("Hi  there", "“Go”"), List.of("Hi there", "Go")).isEmpty());
        assertEquals(1, Seedance.dialogueMismatch(List.of("A", "B"), List.of("A")).size());
    }

    @Test
    void engineChoicesAndClamp() {
        Project p = new Project();
        assertFalse(Seedance.is(p));
        p.videoEngine = Seedance.HAPPYWAN;
        assertEquals("happywan-45s", Seedance.route(p));
        assertEquals(45, Seedance.clipSeconds(p));
        p.clipSeconds = 35;
        assertEquals(35, Seedance.clipSeconds(p));
        p.videoEngine = Seedance.S888;
        assertEquals(30, Seedance.clipSeconds(p)); // 35 > trần 30 → về 30
        assertEquals(List.of(20, 25, 30), Seedance.choices(Seedance.S888));
    }

    /** 24/12/2026: Claude chạy theo đúng SKILL chạy pipeline + CLAUDE.md của engine sếp, không thêm luật của PAM. */
    @Test
    void claudeFollowsTheOwnersSkillOnly() throws Exception {
        java.nio.file.Path eng = java.nio.file.Path.of("..", "engines", "seedance25");
        String skill = java.nio.file.Files.readString(eng.resolve(".claude/skills/chay-pipeline/SKILL.md"));
        String claudeMd = java.nio.file.Files.readString(eng.resolve("CLAUDE.md"));
        String sys = SeedanceRun.seedanceSystem(skill, claudeMd, true, "phim-x", "happywan-45s");
        org.junit.jupiter.api.Assertions.assertTrue(sys.contains(skill) && sys.contains(claudeMd));
        org.junit.jupiter.api.Assertions.assertTrue(sys.contains("--route happywan-45s"));
        org.junit.jupiter.api.Assertions.assertFalse(sys.contains("SCRIPT FIDELITY") || sys.contains("CONTENT COMPLIANCE"));
        // câu OVERVIEW.md mà app dò phải đúng chữ engine in ra
        String intake = java.nio.file.Files.readString(eng.resolve("src/intake.mjs"));
        org.junit.jupiter.api.Assertions.assertTrue(intake.contains(SeedanceRun.NON_ENGLISH));
    }

    @Test
    void stageFromPending() {
        assertEquals("REFS", Seedance.stageOf("## LLM files owed\n- `references/references.json`", 10));
        assertEquals("DIRECT", Seedance.stageOf("## LLM files owed\n- `segments/S1-1/shots.json`", 10));
        // v6: một lượt đạo diễn = rhythm.json + shots.json trong một cặp dấu `
        String direct = "## LLM files owed (exit 10)\n- Direction of S1-1: `segments/S1-1/rhythm.json + segments/S1-1/shots.json` ← `briefs/direct-S1.md`";
        assertEquals("DIRECT", Seedance.stageOf(direct, 10));
        assertEquals(List.of("segments/S1-1/rhythm.json", "segments/S1-1/shots.json"), Seedance.owedFiles(direct));
        assertEquals("FIX", Seedance.stageOf("x", 11));
        assertEquals(List.of("contracts/S1.json", "segments/S1-1/rhythm.json"), Seedance.owedFiles("`contracts/S1.json` and `segments/S1-1/rhythm.json`"));
    }
}
