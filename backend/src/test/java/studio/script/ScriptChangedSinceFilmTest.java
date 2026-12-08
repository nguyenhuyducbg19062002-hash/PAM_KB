package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Sửa kịch bản sau khi phim đã tạo rồi bấm "Chạy lại để kiểm / xuất lại": engine dùng tiếp bản sao cũ, bản sửa bị bỏ qua mà không ai biết
 * (08/12/2026, câu hỏi của chủ dự án với phim test the-spare-key). PipelineService.run dừng và chỉ "Chạy lại từ đầu" khi bản của dự án khác bản gốc phim.
 */
class ScriptChangedSinceFilmTest {
    @TempDir Path dir;

    private Path[] setup(String script, String chars, String origScript, String origChars) throws Exception {
        Path in = Files.createDirectories(dir.resolve("project/input"));
        Path orig = Files.createDirectories(dir.resolve("engine/input-film/original"));
        Files.writeString(in.resolve(ProjectStore.SCRIPT), script, StandardCharsets.UTF_8);
        Files.writeString(in.resolve(ProjectStore.CHARACTERS), chars, StandardCharsets.UTF_8);
        Files.writeString(orig.resolve(ProjectStore.SCRIPT), origScript, StandardCharsets.UTF_8);
        Files.writeString(orig.resolve(ProjectStore.CHARACTERS), origChars, StandardCharsets.UTF_8);
        return new Path[]{in.resolve(ProjectStore.SCRIPT), in.resolve(ProjectStore.CHARACTERS)};
    }

    @Test
    void sameFilesOnlyLineEndingsDifferIsNotAChange() throws Exception {
        Path[] f = setup("GRACE: Hi.\r\nHELEN: Hello.\r\n", "# C\r\n", "GRACE: Hi.\nHELEN: Hello.\n", "# C\n");
        assertNull(PipelineService.changedSinceFilm(dir.resolve("engine"), "film", f[0], f[1]));
    }

    @Test
    void editedDialogueIsReported() throws Exception {
        Path[] f = setup("GRACE: Hi there.\nHELEN: Hello.\n", "# C\n", "GRACE: Hi.\nHELEN: Hello.\n", "# C\n");
        assertEquals("kịch bản", PipelineService.changedSinceFilm(dir.resolve("engine"), "film", f[0], f[1]));
    }

    @Test
    void editedScriptAndCharactersAreBothReported() throws Exception {
        Path[] f = setup("GRACE: Hi there.\n", "# C2\n", "GRACE: Hi.\n", "# C\n");
        assertTrue(PipelineService.changedSinceFilm(dir.resolve("engine"), "film", f[0], f[1]).contains("kịch bản và danh sách nhân vật"));
    }

    @Test
    void filmWithoutOriginalsIsNotJudged() throws Exception {
        Path[] f = setup("a", "b", "a", "b");
        assertNull(PipelineService.changedSinceFilm(dir.resolve("engine"), "other-film", f[0], f[1]));
    }
}
