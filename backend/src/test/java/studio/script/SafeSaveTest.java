package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

/** App có thể bị tắt giữa lúc đang lưu: file trạng thái cũ phải còn nguyên cho tới khi bản mới ghi xong. */
class SafeSaveTest {
    /** ghi được nửa chừng thì hỏng */
    public static class Broken extends Project {
        public Object getZzz() { throw new IllegalStateException("đứt giữa chừng"); }
    }

    @Test
    void anInterruptedSaveKeepsTheOldProject() throws Exception {
        System.setProperty("studio.home", Files.createTempDirectory("ss").toString());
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

    /** mọi file trạng thái JSON đi qua ProjectStore.writeJson */
    @Test
    void stateFilesAreNeverOverwrittenInPlace() throws Exception {
        try (var ls = Files.list(Path.of("src/main/java/studio/script"))) {
            for (Path f : ls.filter(x -> !x.endsWith("ProjectStore.java")).toList())
                assertFalse(Pattern.compile("\\.writeValue\\(").matcher(Files.readString(f)).find(), f.getFileName() + ": dùng ProjectStore.writeJson");
        }
    }
}
