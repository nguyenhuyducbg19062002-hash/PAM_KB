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
        StringBuilder list = new StringBuilder();
        try (var fs = Files.walk(app)) {
            for (Path f : fs.filter(Files::isRegularFile).toList()) {
                String rel = app.relativize(f).toString().replace('\\', '/');
                if (rel.startsWith("engines/") && !USER_FILES.contains(rel) && Files.size(f) > 0) list.append(Files.size(f)).append('\t').append(rel).append('\n');
            }
        }
        put("app/danh-sach-file.txt", list.toString());
        for (String exe : List.of("tools/java/bin/java.exe", "tools/node/node.exe")) {
            Files.createDirectories(app.resolve(exe).getParent());
            Files.copy(Path.of(System.getenv("SystemRoot"), "System32", "rundll32.exe"), app.resolve(exe), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        }
    }

    private int run(String phase) throws Exception { return run(PACKAGING.resolve("files/don-ban-cu.ps1"), phase); }

    private int run(Path script, String phase, String... more) throws Exception {
        List<String> cmd = new java.util.ArrayList<>(List.of("powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script.toString(), "-AppDir", app.toString(), "-Phase", phase));
        cmd.addAll(List.of(more));
        Process p = new ProcessBuilder(cmd).redirectErrorStream(true).start();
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
        assertFalse(Files.exists(app.resolve("engines/omni-flash-b/chi-co-o-" + other + ".txt")), "không lẫn mã của bản kia");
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
    void aMissingFileInTheNewVersionGivesTheOldOneBack() throws Exception {
        assertEquals(0, run("prepare"));
        version("moi");
        Files.delete(app.resolve("engines/seedance25/src/cli.mjs"));
        assertEquals(1, run("finish"));
        theVersionIs("cu", "moi");
    }

    /** engine chỉ bản mới có: bỏ mã, giữ phim đã làm trong đó (bộ cài bị cắt sau khi chép xong, người dùng đã mở app) */
    @Test
    void codeOnlyInTheNewVersionGoesButFilmsStay() throws Exception {
        assertEquals(0, run("prepare"));
        put("engines/engine-moi/src/a.mjs", "moi");
        put("engines/engine-moi/run.mjs", "moi");
        version("moi");
        put("engines/engine-moi/phim/phim-a/1.json", "của người dùng");
        put("engines/omni-flash-b/production-phim2/a.mjs", "của người dùng");
        Files.delete(app.resolve("engines/seedance25/src/cli.mjs"));
        assertEquals(1, run("finish"));
        theVersionIs("cu", "moi");
        assertFalse(Files.exists(app.resolve("engines/engine-moi/run.mjs")));
        assertFalse(Files.exists(app.resolve("engines/engine-moi/src")));
        assertTrue(Files.exists(app.resolve("engines/engine-moi/phim/phim-a/1.json")));
        assertTrue(Files.exists(app.resolve("engines/omni-flash-b/production-phim2/a.mjs")));
    }

    /** bộ cài dừng trước khi chép app\\: chưa có danh sách file của bản mới */
    @Test
    void aHalfCopiedVersionIsRemoved() throws Exception {
        assertEquals(0, run("prepare"));
        put("engines/omni-flash-b/chi-co-o-moi.txt", "moi");
        put("engines/engine-moi/run.mjs", "moi");
        assertEquals(0, run("restore"));
        theVersionIs("cu", "moi");
        assertFalse(Files.exists(app.resolve("engines/engine-moi")));
    }

    /** ban-cu do bộ cài thử trước đây để lại, không có giai-doan.txt */
    @Test
    void anOldStageWithoutItsNoteIsStillUnderstood() throws Exception {
        assertEquals(0, run("prepare"));
        try (var ls = Files.list(app)) { Files.delete(ls.filter(f -> f.getFileName().toString().startsWith("ban-cu-")).findFirst().orElseThrow().resolve("giai-doan.txt")); }
        version("moi");
        Files.delete(app.resolve("engines/seedance25/src/cli.mjs"));
        assertEquals(0, run("prepare"));
        assertEquals(0, run("restore"));
        theVersionIs("cu", "moi");
    }

    @Test
    void aBrokenFirstInstallHasNothingToGiveBack() throws Exception {
        Files.delete(app.resolve("tools/node/node.exe"));
        assertEquals(2, run("finish"));
    }

    /** mất điện trước thao tác thứ n (dời hoặc xóa) của từng giai đoạn: lần chạy sau vẫn ra một bản nguyên vẹn, không mất file nào */
    @Test
    void powerLossAtAnyStepLosesNothing() throws Exception {
        String src = Files.readString(PACKAGING.resolve("files/don-ban-cu.ps1"));
        String ops = "(?=\\[IO\\.Directory\\]::Move\\(|Remove-Item |Set-Stage )";
        assertTrue(src.split(ops).length > 5);
        record Case(String phase, int n) {}
        List<Case> cases = new java.util.ArrayList<>();
        for (String ph : List.of("prepare", "finish-tot", "finish-hong", "restore")) for (int n = 1; n <= 14; n++) cases.add(new Case(ph, n));
        java.util.concurrent.atomic.AtomicInteger cut = new java.util.concurrent.atomic.AtomicInteger();
        List<String> bad = cases.parallelStream().map(c -> {
            try {
                UpdateScriptTest t = new UpdateScriptTest();
                t.tmp = Files.createDirectories(tmp.resolve(c.phase() + c.n()));
                t.install();
                Path script = t.tmp.resolve("cat-ngang.ps1");
                // định nghĩa hàm phải đứng sau param(...)
                int at = src.indexOf("$ErrorActionPreference");
                Files.writeString(script, src.substring(0, at) + "$global:left = " + c.n() + "\nfunction Step { $global:left--; if ($global:left -le 0) { [Environment]::Exit(99) } }\n"
                        + src.substring(at).replaceAll("function Set-Stage", "function SetStageDef").replaceAll(ops, "Step; ").replace("function SetStageDef", "function Set-Stage"));
                String ph = c.phase().replaceAll("-.*", "");
                if (!ph.equals("prepare")) {
                    assertEquals(0, t.run("prepare"));
                    t.version("moi");
                    if (!c.phase().equals("finish-tot")) Files.delete(t.app.resolve("engines/seedance25/src/cli.mjs"));
                }
                int code = t.run(script, ph);
                if (code == 99) cut.incrementAndGet();
                // bật máy lại, chạy bộ cài lần nữa: dời bản đang có sang bên rồi bị hủy → phải ra đúng bản nguyên vẹn trước đó
                assertEquals(0, t.run("prepare"));
                assertEquals(0, t.run("restore"));
                boolean good = c.phase().equals("finish-tot");
                t.theVersionIs(good ? "moi" : "cu", good ? "cu" : "moi");
                assertEquals(0, t.staged());
                return "";
            } catch (Throwable e) {
                return c + ": " + e.getMessage();
            }
        }).filter(x -> !x.isEmpty()).toList();
        assertEquals(List.of(), bad);
        assertTrue(cut.get() > 20, "phải thật sự cắt ngang: " + cut.get());
    }

    /** bản cũ nằm ở thư mục app mới không chạy được: phim và data được chép sang thư mục mới, thư mục cũ không mất gì */
    @Test
    void movingToAnotherFolderCopiesFilmsAndKeepsTheOldOnes() throws Exception {
        Path script = PACKAGING.resolve("files/don-ban-cu.ps1"), from = app, to = tmp.resolve("Chỗ mới");
        put("data/settings.json", "{\"pipelineDir\" : " + new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(from.resolve("engines/omni-flash-b").toString()) + ", \"model\":\"m\"}");
        put("data/updates/bo-cai.exe", "lớn");
        put("engines/omni-flash-b/output/phim/" + "tên dài ".repeat(20).strip() + "/" + "x".repeat(120) + "/a.txt", "đường dẫn dài");
        put("unins000.exe", "gỡ"); put("unins000.dat", "sổ gỡ xóa cả engines");
        List<String> before = tree(from);
        app = to;
        try (RandomAccessFile f = new RandomAccessFile(from.resolve("engines/omni-flash-b/work/phim-a/x.txt").toFile(), "rw"); var lock = f.getChannel().lock()) {
            assertNotEquals(0, run(script, "copy", "-From", from.toString()), "thiếu một file thì không được nói là xong");
        }
        assertEquals(0, run(script, "copy", "-From", from.toString()), "làm lại thì chép nốt");
        for (String f : USER_FILES) if (!f.equals("ghi chu cua toi.txt")) assertEquals("của người dùng", Files.readString(to.resolve(f)), f);
        assertTrue(tree(to).stream().anyMatch(f -> f.startsWith("engines/omni-flash-b/output/phim/tên dài")));
        assertFalse(Files.exists(to.resolve("app")) || Files.exists(to.resolve("engines/seedance25/src")) || Files.exists(to.resolve("data/updates")), "chỉ chép phim và dữ liệu");
        assertEquals("", new com.fasterxml.jackson.databind.ObjectMapper().readTree(Files.readString(to.resolve("data/settings.json"))).path("pipelineDir").asText(), "app mới không được trỏ về engine ở chỗ cũ");
        assertEquals(before, tree(from));
        version("moi");
        assertEquals(0, run("finish"));
        assertEquals(0, run(script, "moved", "-From", from.toString()));
        assertFalse(Files.exists(from.resolve("unins000.dat")), "bộ gỡ cũ xóa cả phim: không để bấm nhầm");
        List<String> after = tree(from);
        before.remove("unins000.dat");
        assertTrue(after.containsAll(before), "chỗ cũ không mất file nào");
        assertEquals(3, run(script, "copy", "-From", from.toString()), "chỗ mới đã có dự án riêng thì không chép đè");
    }

    private static List<String> tree(Path dir) throws Exception {
        try (var fs = Files.walk(dir)) { return new java.util.ArrayList<>(fs.filter(Files::isRegularFile).map(f -> dir.relativize(f).toString().replace('\\', '/')).sorted().toList()); }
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
