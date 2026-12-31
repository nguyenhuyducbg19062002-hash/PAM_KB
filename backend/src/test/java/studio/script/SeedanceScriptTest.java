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

    /** 24/12/2026: Claude chạy theo đúng SKILL chạy pipeline + CLAUDE.md của engine sếp, không thêm luật của PAM. 30/12: cả hai engine. */
    @Test
    void claudeFollowsTheOwnersSkillOnly() throws Exception {
        for (String[] e : new String[][]{{"seedance25", "888api-30img"}, {"seedance25-happywan", "happywan-45s"}}) {
            java.nio.file.Path eng = java.nio.file.Path.of("..", "engines", e[0]);
            String skill = java.nio.file.Files.readString(eng.resolve(".claude/skills/chay-pipeline/SKILL.md"));
            String claudeMd = java.nio.file.Files.readString(eng.resolve("CLAUDE.md"));
            String sys = SeedanceRun.seedanceSystem(skill, claudeMd, true, "phim-x", e[1]);
            org.junit.jupiter.api.Assertions.assertTrue(sys.contains(skill) && sys.contains(claudeMd));
            org.junit.jupiter.api.Assertions.assertTrue(sys.contains("--route " + e[1]));
            org.junit.jupiter.api.Assertions.assertFalse(sys.contains("SCRIPT FIDELITY") || sys.contains("CONTENT COMPLIANCE"));
            // câu OVERVIEW.md mà app dò phải đúng chữ engine in ra
            String intake = java.nio.file.Files.readString(eng.resolve("src/intake.mjs"));
            org.junit.jupiter.api.Assertions.assertTrue(intake.contains(SeedanceRun.NON_ENGLISH), e[0]);
            // SKILL 4b (30/12/2026): app giao bước đọc lại prompt; hai lệnh cp mà app cho phép phải đúng chữ của SKILL
            org.junit.jupiter.api.Assertions.assertTrue(skill.contains("## 4b."), e[0]);
            for (String cp : SeedanceRun.readSnapshotCommands("films/<slug>"))
                org.junit.jupiter.api.Assertions.assertTrue(skill.contains(cp), e[0] + ": " + cp);
            org.junit.jupiter.api.Assertions.assertTrue(java.nio.file.Files.isRegularFile(eng.resolve("knowledge/READ-PROMPTS.md")));
            // route của nhánh có trong routes.json của chính engine đó
            org.junit.jupiter.api.Assertions.assertTrue(java.nio.file.Files.readString(eng.resolve("config/routes.json")).contains("\"" + e[1] + "\""), e[0]);
        }
    }

    /** 30/12/2026: mỗi nhánh một engine — 888API ở engines/seedance25, Happywan ở engines/seedance25-happywan */
    @Test
    void eachBranchHasItsOwnEngine() {
        org.junit.jupiter.api.Assertions.assertEquals("seedance25", Engines.seedance(Seedance.S888).getFileName().toString());
        org.junit.jupiter.api.Assertions.assertEquals("seedance25-happywan", Engines.seedance(Seedance.HAPPYWAN).getFileName().toString());
        org.junit.jupiter.api.Assertions.assertTrue(Seedance.engineOk(Engines.seedance(Seedance.S888)));
        org.junit.jupiter.api.Assertions.assertTrue(Seedance.engineOk(Engines.seedance(Seedance.HAPPYWAN)));
    }

    /** SKILL 4b: đọc rồi thì xuất; dòng === và UPLOAD ORDER đổi khi có ảnh mới thì không bắt đọc lại */
    @Test
    void promptsReadBeforeExport() throws Exception {
        java.nio.file.Path fd = java.nio.file.Files.createTempDirectory("seedance-read-");
        try {
            org.junit.jupiter.api.Assertions.assertTrue(SeedanceRun.promptsRead(fd)); // chưa có prompt: không có gì để đọc
            java.nio.file.Files.createDirectories(fd.resolve("export/image-en"));
            java.nio.file.Files.createDirectories(fd.resolve("work"));
            java.nio.file.Files.writeString(fd.resolve("export/image-en/FINAL_VIDEO_PROMPTS.txt"), "=== EP01-S1-A ===\nUPLOAD ORDER: 1 CHAR-A\nShe opens the door.\n");
            org.junit.jupiter.api.Assertions.assertFalse(SeedanceRun.promptsRead(fd)); // lần đầu: chưa đọc
            java.nio.file.Files.writeString(fd.resolve("work/READ-video.txt"), "=== EP01-S1-A (3 images) ===\nUPLOAD ORDER: 1 CHAR-A 2 LOC-B\nShe opens the door.\n");
            org.junit.jupiter.api.Assertions.assertTrue(SeedanceRun.promptsRead(fd)); // chỉ khác dòng === / UPLOAD ORDER
            java.nio.file.Files.writeString(fd.resolve("export/image-en/FINAL_VIDEO_PROMPTS.txt"), "=== EP01-S1-A ===\nShe opens the window.\n");
            org.junit.jupiter.api.Assertions.assertFalse(SeedanceRun.promptsRead(fd)); // câu đã đổi: đọc lại phần đổi
        } finally {
            try (var w = java.nio.file.Files.walk(fd)) { w.sorted(java.util.Comparator.reverseOrder()).forEach(f -> f.toFile().delete()); }
        }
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
