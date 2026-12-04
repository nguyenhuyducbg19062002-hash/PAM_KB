package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

/** 04/12/2026: thư mục giao chỉ để cái Studio_tool đọc; cái khác vào "Tài liệu phụ". */
class DeliveryTidyTest {

    @Test
    void looseExtrasMoveIntoTheSubfolderAndTheSixStay(@TempDir Path dest) throws Exception {
        for (String f : PipelineService.SIX) Files.writeString(dest.resolve(f), "x");
        Files.createDirectories(dest.resolve("Ảnh tham chiếu"));
        Files.createDirectories(dest.resolve("phim"));
        Files.writeString(dest.resolve("Kịch bản.docx"), "d");
        Files.writeString(dest.resolve("Bản gốc biên kịch - MÃ IDEA.xlsx"), "b");
        Files.writeString(dest.resolve("BANG-DOI-MA.csv"), "m");
        Files.writeString(dest.resolve("BAO-CAO-SANG.md"), "r");
        Files.createDirectories(dest.resolve("Kiểm tra"));
        Files.writeString(dest.resolve("Kiểm tra").resolve("KIEM-TRA-THOAI.md"), "new");
        Files.createDirectories(dest.resolve("Tài liệu phụ").resolve("Kiểm tra"));
        Files.writeString(dest.resolve("Tài liệu phụ").resolve("Kiểm tra").resolve("OLD.md"), "old");

        PipelineService.tidyDelivery(dest);

        for (String f : PipelineService.SIX) assertTrue(Files.exists(dest.resolve(f)), f);
        assertTrue(Files.isDirectory(dest.resolve("Ảnh tham chiếu")) && Files.isDirectory(dest.resolve("phim")));
        Path extra = dest.resolve("Tài liệu phụ");
        for (String f : new String[] { "Kịch bản.docx", "Bản gốc biên kịch - MÃ IDEA.xlsx", "BANG-DOI-MA.csv", "BAO-CAO-SANG.md" }) {
            assertFalse(Files.exists(dest.resolve(f)), f + " left outside");
            assertTrue(Files.exists(extra.resolve(f)), f + " in the subfolder");
        }
        assertFalse(Files.exists(dest.resolve("Kiểm tra")));
        assertEquals("new", Files.readString(extra.resolve("Kiểm tra").resolve("KIEM-TRA-THOAI.md")));
        assertFalse(Files.exists(extra.resolve("Kiểm tra").resolve("OLD.md")), "the newer reports replace the old ones");
        PipelineService.tidyDelivery(dest); // twice is harmless
        assertTrue(Files.exists(extra.resolve("Kịch bản.docx")));
    }
}
