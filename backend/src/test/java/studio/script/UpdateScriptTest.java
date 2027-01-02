package studio.script;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import static org.junit.jupiter.api.Assertions.*;

/** Cập nhật / gỡ app: phim và dữ liệu không bao giờ mất, bản cũ còn nguyên cho tới khi bản mới chạy được, thư mục cài có ' [ ] vẫn đúng. */
class UpdateScriptTest {
    private static final Path PACKAGING = Path.of("..", "packaging").toAbsolutePath().normalize();
    private static final List<String> USER_FILES = List.of("data/projects/a/project.json", "engines/omni-flash-b/production-phim/planning/a.mjs", "engines/omni-flash-b/input-phim/original/s.md",
            "engines/omni-flash-b/work/phim-a/x.txt", "engines/omni-flash-b/output/phim/1.txt", "engines/omni-flash-b/inbox/s.md", "engines/seedance25/films/phim/f.json",
            "engines/seedance25-happywan/films/phim/f.json", "engines/micro-drama/runs/phim/r.json", "ghi chu cua toi.txt");
    @TempDir Path tmp;
    private Path app;

    @BeforeEach
    void install() throws Exception {
        app = tmp.resolve("PAM's [thu] & Studio");
        for (String f : USER_FILES) put(f, "của người dùng");
        version("cu");
    }

    private void put(String rel, String text) throws Exception {
        Files.createDirectories(app.resolve(rel).getParent());
        Files.writeString(app.resolve(rel), text);
    }

    /** chép một "bản app" vào thư mục cài, như bộ cài làm; java/node giả là chương trình Windows nhỏ chạy được */
    private void version(String v) throws Exception {
        put("engines/MANIFEST.sha256", v);
        put("engines/omni-flash-b/run-pipeline.mjs", v);
        put("engines/omni-flash-b/production-template/a.json", v);
        put("engines/seedance25/src/cli.mjs", v);
        put("engines/micro-drama/tools/run.py", v);
        put("engines/omni-flash-b/chi-co-o-" + v + ".txt", v);
        put("app/version.txt", v);
        try (ZipOutputStream z = new ZipOutputStream(Files.newOutputStream(app.resolve("app/pam-studio.jar")))) { z.putNextEntry(new ZipEntry(v)); }
        for (String exe : List.of("tools/java/bin/java.exe", "tools/node/node.exe")) {
            Files.createDirectories(app.resolve(exe).getParent());
            Files.copy(Path.of(System.getenv("SystemRoot"), "System32", "rundll32.exe"), app.resolve(exe), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        }
    }

    private int run(String phase) throws Exception {
        Process p = new ProcessBuilder("powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", PACKAGING.resolve("files/don-ban-cu.ps1").toString(), "-AppDir", app.toString(), "-Phase", phase)
                .redirectErrorStream(true).start();
        p.getOutputStream().close();
        String out = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        assertTrue(p.waitFor(60, TimeUnit.SECONDS));
        if (p.exitValue() != 0) System.out.println(phase + ": " + out);
        return p.exitValue();
    }

    private void userFilesAreThere() {
        for (String f : USER_FILES) assertTrue(Files.isRegularFile(app.resolve(f)), f);
    }

    private void theVersionIs(String v, String other) throws Exception {
        for (String f : List.of("app/version.txt", "engines/MANIFEST.sha256", "engines/omni-flash-b/run-pipeline.mjs", "engines/seedance25/src/cli.mjs")) assertEquals(v, Files.readString(app.resolve(f)), f);
        assertTrue(Files.exists(app.resolve("engines/omni-flash-b/chi-co-o-" + v + ".txt")));
        assertFalse(Files.exists(app.resolve("engines/omni-flash-b/chi-co-o-" + other + ".txt")), "không lẫn hai bản");
        userFilesAreThere();
    }

    private long staged() throws Exception {
        try (var ls = Files.list(app)) { return ls.filter(f -> f.getFileName().toString().startsWith("ban-cu-")).count(); }
    }

    @Test
    void aGoodUpdateReplacesTheCodeAndKeepsTheFilms() throws Exception {
        assertEquals(0, run("prepare"));
        assertEquals(1, staged(), "bản cũ còn giữ");
        assertFalse(Files.exists(app.resolve("app")));
        userFilesAreThere();
        version("moi");
        assertEquals(0, run("finish"));
        theVersionIs("moi", "cu");
        assertEquals(0, staged());
        try (var ls = Files.walk(app)) { assertTrue(ls.anyMatch(f -> f.toString().contains("backup-data-") && f.endsWith("projects/a/project.json"))); }
    }

    @Test
    void aBrokenNewVersionGivesTheOldOneBack() throws Exception {
        assertEquals(0, run("prepare"));
        version("moi");
        Files.writeString(app.resolve("tools/java/bin/java.exe"), "hỏng");
        assertEquals(1, run("finish"));
        theVersionIs("cu", "moi");
        assertEquals(0, staged());
    }

    @Test
    void aCancelledInstallGivesTheOldOneBack() throws Exception {
        assertEquals(0, run("prepare"));
        put("app/version.txt", "moi");
        assertEquals(0, run("restore"));
        theVersionIs("cu", "moi");
    }

    @Test
    void anUpdateCutByPowerLossIsRepairedByTheNextOne() throws Exception {
        assertEquals(0, run("prepare"));
        put("app/version.txt", "moi");
        assertEquals(0, run("prepare"));
        assertEquals(1, staged());
        assertEquals(0, run("restore"));
        theVersionIs("cu", "moi");
    }

    @Test
    void aLockedFileStopsTheUpdateAndLeavesTheOldVersionWhole() throws Exception {
        try (RandomAccessFile ignored = new RandomAccessFile(app.resolve("engines/seedance25/src/cli.mjs").toFile(), "rw")) {
            assertEquals(1, run("prepare"));
        }
        theVersionIs("cu", "moi");
        assertEquals(0, staged());
    }

    @Test
    void uninstallNeverDeletesEnginesOrTheWholeFolder() throws Exception {
        String iss = Files.readString(PACKAGING.resolve("pam-studio.iss"));
        String del = iss.substring(iss.indexOf("[UninstallDelete]"), iss.indexOf("[Code]"));
        assertFalse(del.contains("engines"), "engines chứa phim của người dùng");
        assertTrue(iss.contains("UninstallLogMode=overwrite"), "nối vào sổ gỡ của bản cũ thì lệnh xóa engines trong sổ cũ vẫn chạy khi gỡ");
        assertFalse(iss.contains("DelTree(ExpandConstant('{app}')"), "xóa cả thư mục cài là xóa luôn phim");
        assertTrue(iss.lastIndexOf("DestDir:") < iss.indexOf("AfterInstall: FinishUpdate"), "kiểm bản mới sau khi chép xong file cuối cùng");
        assertFalse(iss.contains("-like"), "so đường dẫn bằng -like hỏng khi tên thư mục có [ ]");
    }
}
