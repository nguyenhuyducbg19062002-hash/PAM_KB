package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Bộ viết MICRO_DRAMA v2.0-dev của sếp (31/12/2026): lệnh runner, đọc thời lượng, chép đầu kịch bản, cầu nối. Không gọi Claude. */
class MicroDramaWriterTest {

    @Test
    void engineIsBundledAndComplete() {
        Path root = Path.of("..", "engines", MicroDramaWriter.ENGINE_DIR);
        assertTrue(MicroDramaWriter.ok(root), "engines/micro-drama phải có tools/run.py, workflow/WORKFLOW.md, genres/DNA INDEX.md");
        assertTrue(Files.isRegularFile(root.resolve("runs/FINGERPRINTS.md")));
    }

    /** bản vá duy nhất của PAM: thư mục log đọc từ MICRO_DRAMA_LOG_ROOT, trống thì như bản gốc */
    @Test
    void logRootPatchKeepsTheOriginalDefault() throws Exception {
        Path root = Path.of("..", "engines", MicroDramaWriter.ENGINE_DIR);
        for (String f : List.of("tools/run.py", "tools/cost_report.py")) {
            String s = Files.readString(root.resolve(f));
            assertTrue(s.contains("os.environ.get(\"MICRO_DRAMA_LOG_ROOT\") or r\"D:\\MICRO_DRAMA_DNA_TEST_LOGS\""), f);
        }
    }

    @Test
    void minutesFromTarget() {
        assertEquals("30-40", MicroDramaWriter.minutes("30–40 phút"));
        assertEquals("30-40", MicroDramaWriter.minutes("30-40"));
        assertEquals("35", MicroDramaWriter.minutes("khoảng 35 phút (≈ 175 segment 15s của Omni)"));
        assertEquals("25", MicroDramaWriter.minutes("25"));
        assertEquals("", MicroDramaWriter.minutes(""));
        assertEquals("", MicroDramaWriter.minutes("theo IDEA"));
    }

    @Test
    void commandFollowsThePackageReadme() {
        List<String> c = MicroDramaWriter.command("py", "pam-x", Path.of("idea.md"), "30-40", true, "claude-opus-5-5", "high");
        assertEquals(List.of("py", "-B", "-I", "tools/run.py", "pam-x", "--idea"), c.subList(0, 6));
        assertTrue(String.join(" ", c).endsWith("--minutes 30-40 --until design --model claude-opus-5-5 --effort high"));
        List<String> all = MicroDramaWriter.command("py", "pam-x", Path.of("idea.md"), "", false, "", "");
        assertFalse(all.contains("--minutes"));
        assertEquals("all", all.get(all.indexOf("--until") + 1));
    }

    @Test
    void headerOfFinalScript() {
        String[] h = MicroDramaWriter.header("# THE WOMAN WHO CRIED FLOOD\n\nGenre: Injustice & Retribution (BATCONG_QUABAO)\n\nLogline: A night observer.\n\n---\n\n# EPISODE 1\nGenre: no\n");
        assertArrayEquals(new String[]{"THE WOMAN WHO CRIED FLOOD", "Injustice & Retribution (BATCONG_QUABAO)", "A night observer."}, h);
    }

    /** Omni không nhận ghi chú diễn xuất của Seedance: điều giấu khỏi người xem không được lọt vào prompt */
    @Test
    void bridgeDropsSceneNotes() {
        String s = "He hangs up.\n\n> HIDDEN FROM VIEWER: Ben already believes her.\n> SCENE INTENT: she is alone.\n**MAGGIE** \"Ben.\"\n> quoted line stays\n";
        String out = MicroDramaWriter.withoutSceneNotes(s);
        assertFalse(out.contains("HIDDEN FROM VIEWER") || out.contains("SCENE INTENT"));
        assertTrue(out.contains("**MAGGIE** \"Ben.\"") && out.contains("> quoted line stays") && out.contains("He hangs up."));
    }

    @Test
    void stageNamesFromRunnerCalls() {
        java.util.regex.Matcher m = MicroDramaWriter.CALL.matcher("[09:12:03] call s3-design-check (checker)");
        assertTrue(m.find());
        assertEquals("s3-design-check", m.group(1));
        assertEquals("bước 3 kiểm thiết kế độc lập", MicroDramaWriter.stageName(m.group(1)));
        assertEquals("bước 5 viết tập", MicroDramaWriter.stageName("write-ep01-ep04"));
        assertEquals("bước 7a người đọc mới", MicroDramaWriter.stageName("s7-reader-a"));
    }

    @Test
    void approvedDnaScriptGoesStraightToSeedance() throws Exception {
        Path proj = Files.createTempDirectory("pam-dna-");
        try {
            assertNull(MicroDramaWriter.approvedForSeedance(proj));
            Files.createDirectories(proj.resolve("writer"));
            Files.writeString(proj.resolve("writer/state.json"), "{\"dnaSlug\":\"khong-co-lượt-chạy-này\",\"approvedAt\":\"2026-12-31 10:00:00\"}");
            assertNull(MicroDramaWriter.approvedForSeedance(proj)); // runs/<slug>/ không có file → dùng bản qua cầu nối như cũ
            Files.writeString(proj.resolve("writer/state.json"), "{\"dnaSlug\":\"\",\"approvedAt\":\"2026-12-31 10:00:00\"}");
            assertNull(MicroDramaWriter.approvedForSeedance(proj)); // bộ v0.1
        } finally {
            try (var w = Files.walk(proj)) { w.sorted(java.util.Comparator.reverseOrder()).forEach(f -> f.toFile().delete()); }
        }
    }
}
