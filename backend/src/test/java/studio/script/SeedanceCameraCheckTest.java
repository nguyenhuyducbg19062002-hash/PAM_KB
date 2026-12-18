package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** 18/12/2026 (docs/PHAN-TICH-ANH-GOC-QUAY): ảnh góc quay trượt bước kiểm → không gắn vào clip, file giao chuyển vào _loi để tạo lại. */
class SeedanceCameraCheckTest {

    @Test
    void readsTheEngineReplyFromTheLastJsonLine() {
        Seedance.CamCheck c = Seedance.camCheck("note\n{\"todo\":3,\"checked\":1,\"redo\":[{\"id\":\"LOC-A.cam-1852d8\",\"reason\":\"WRONG DIRECTION\"}]}\n");
        assertEquals(3, c.todo());
        assertEquals("LOC-A.cam-1852d8", c.redo().get(0)[0]);
        assertNull(Seedance.camCheck("no json here"));
    }

    @Test
    void failedViewsGoToLoiAndOthersStay(@TempDir Path tmp) throws Exception {
        Path img = Files.createDirectories(tmp.resolve("Ảnh tham chiếu"));
        Files.write(img.resolve("LOC-A.CAM-1852D8.jpg"), new byte[] {1});
        Files.write(img.resolve("LOC-A.cam-9a93a1.png"), new byte[] {2});
        Files.write(img.resolve("LOC-A.cam-1852d8.plan.png"), new byte[] {3});
        int n = Seedance.sendBack(img, List.<String[]>of(new String[] {"LOC-A.cam-1852d8", "WRONG DIRECTION: repeats the north view"}), null);
        assertEquals(1, n);
        assertTrue(Files.exists(img.resolve("_loi").resolve("LOC-A.CAM-1852D8.jpg")));
        assertTrue(Files.readString(img.resolve("_loi").resolve("LOC-A.cam-1852d8.ly-do.txt")).contains("WRONG DIRECTION"));
        assertTrue(Files.exists(img.resolve("LOC-A.cam-9a93a1.png")), "ảnh đạt giữ nguyên");
        assertTrue(Files.exists(img.resolve("LOC-A.cam-1852d8.plan.png")), "sơ đồ máy không phải ảnh góc quay: giữ nguyên");
    }

    @Test
    void space3dFlagComesFromFilmJson(@TempDir Path tmp) throws Exception {
        Files.writeString(tmp.resolve("film.json"), "{\"space3d\":\"v1\"}");
        assertTrue(Seedance.space3d(tmp));
        Files.writeString(tmp.resolve("film.json"), "{}");
        assertFalse(Seedance.space3d(tmp));
    }
}
