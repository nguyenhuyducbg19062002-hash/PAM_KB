package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;

import static org.junit.jupiter.api.Assertions.*;

/** 18/12/2026 (space3d, video FB "机位示意"): sơ đồ vị trí máy engine vẽ trong board-work/ được giao sang "Ảnh tham chiếu". */
class SeedanceCameraPlanTest {

    @Test
    void plansAreDeliveredOnceAndOtherStepsStay(@TempDir Path tmp) throws Exception {
        Path work = Files.createDirectories(tmp.resolve("board-work"));
        Path refs = tmp.resolve("Ảnh tham chiếu");
        Files.write(work.resolve("LOC-A.cam-019ae4.plan.png"), new byte[] {1, 2, 3});
        Files.write(work.resolve("LOC-A.space.png"), new byte[] {9});
        Files.write(work.resolve("LOC-A.primary.png"), new byte[] {9});

        assertEquals(1, Seedance.copyCameraPlans(work, refs));
        assertTrue(Files.exists(refs.resolve("LOC-A.cam-019ae4.plan.png")));
        assertFalse(Files.exists(refs.resolve("LOC-A.space.png")), "chỉ sơ đồ do PAM vẽ; ảnh AI do Studio Tool tạo");
        assertEquals(0, Seedance.copyCameraPlans(work, refs), "không đổi thì không chép lại");

        Files.write(work.resolve("LOC-A.cam-019ae4.plan.png"), new byte[] {1, 2, 3, 4});
        Files.setLastModifiedTime(work.resolve("LOC-A.cam-019ae4.plan.png"), FileTime.fromMillis(System.currentTimeMillis() + 5000));
        assertEquals(1, Seedance.copyCameraPlans(work, refs));
        assertEquals(4, Files.size(refs.resolve("LOC-A.cam-019ae4.plan.png")));
        assertEquals(0, Seedance.copyCameraPlans(tmp.resolve("khong-co"), refs));
    }

    @Test
    void fillViewsAndPlansComingBackGoToBoardWork(@TempDir Path tmp) throws Exception {
        Path deliver = Files.createDirectories(tmp.resolve("giao").resolve("Ảnh tham chiếu"));
        Path filmRefs = Files.createDirectories(tmp.resolve("film").resolve("references"));
        Files.write(deliver.resolve("LOC-A.look-w.png"), new byte[] {5});
        Files.write(deliver.resolve("LOC-A.cam-019ae4.png"), new byte[] {6});
        Seedance.syncImages(deliver, filmRefs, null, null);
        Path work = filmRefs.resolveSibling("board-work");
        assertTrue(Files.exists(work.resolve("LOC-A.look-w.png")), "góc bổ sung hướng khuất là bước trung gian: engine đọc ở board-work/");
        assertTrue(Files.exists(filmRefs.resolve("LOC-A.CAM-019AE4.png")), "ảnh góc quay vẫn vào references/");
    }
}
