package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

/** App có thể bị tắt giữa lúc đang lưu: file trạng thái cũ phải còn nguyên cho tới khi bản mới ghi xong. */
@ExtendWith(TempHome.class)
class SafeSaveTest {
    /** ghi được nửa chừng thì hỏng */
    public static class Broken extends Project {
        public Object getZzz() { throw new IllegalStateException("đứt giữa chừng"); }
    }

    @Test
    void anInterruptedSaveKeepsTheOldProject() throws Exception {
        ProjectStore store = new ProjectStore();
        Project p = store.create("Lưu an toàn " + System.nanoTime());
        Broken b = new Broken();
        b.id = p.id;
        b.name = "bản mới";
        assertThrows(Exception.class, () -> store.save(b));
        assertEquals(p.name, store.get(p.id).name);
        try (var ls = Files.list(store.dir(p.id))) {
            assertEquals(List.of("input", "project.json"), ls.map(f -> f.getFileName().toString()).sorted().toList(), "không để lại file tạm");
        }
    }

    /** chương trình khác (diệt virus, trình soạn thảo) đang giữ file một lúc */
    @Test
    void aBrieflyLockedFileIsSavedAfterwards() throws Exception {
        ProjectStore store = new ProjectStore();
        Project p = store.create("Bị giữ " + System.nanoTime());
        store.writeText(p.id, "a.md", "cũ");
        for (Path f : List.of(store.dir(p.id).resolve("project.json"), store.inputDir(p.id).resolve("a.md"))) {
            var held = new java.io.RandomAccessFile(f.toFile(), "rw");
            var lock = held.getChannel().lock();
            Thread t = new Thread(() -> { try { Thread.sleep(400); lock.release(); held.close(); } catch (Exception ignored) { } });
            t.start();
            p.name = "mới";
            if (f.endsWith("a.md")) store.writeText(p.id, "a.md", "mới"); else store.save(p);
            t.join();
        }
        assertEquals("mới", store.get(p.id).name);
        assertEquals("mới", store.readText(p.id, "a.md"));
    }

    @Test
    void leftoverTempFilesAreCleanedAtStart() throws Exception {
        ProjectStore store = new ProjectStore();
        Project p = store.create("Dọn " + System.nanoTime());
        Path left = Files.writeString(store.dir(p.id).resolve("project.json123456.tmp"), "dở"), left2 = Files.writeString(store.inputDir(p.id).resolve("final script.md99.tmp"), "dở");
        Path mine = Files.writeString(store.inputDir(p.id).resolve("ghi chu.tmp"), "của người dùng");
        new ProjectStore();
        assertFalse(Files.exists(left) || Files.exists(left2));
        assertTrue(Files.exists(mine) && store.exists(p.id));
    }

    /** mọi file trạng thái JSON đi qua ProjectStore.writeJson */
    @Test
    void stateFilesAreNeverOverwrittenInPlace() throws Exception {
        try (var ls = Files.list(Path.of("src/main/java/studio/script"))) {
            assertFalse(Files.readString(Path.of("src/main/java/studio/script/ProjectStore.java")).contains("Files.writeString(inputDir"), "kịch bản cũng ghi qua file tạm");
            for (Path f : ls.filter(x -> !x.endsWith("ProjectStore.java")).toList())
                assertFalse(Pattern.compile("\\.writeValue\\(").matcher(Files.readString(f)).find(), f.getFileName() + ": dùng ProjectStore.writeJson");
        }
    }
}
