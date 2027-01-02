package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

/** Hết giờ (LUẬT mất quyền / mất mạng): dừng mọi việc, tắt cả cây tiến trình của app, không đụng tiến trình ngoài, việc dở về trạng thái tạm dừng. */
@ExtendWith(TempHome.class)
class JobStopTest {
    private static JobRegistry registry() throws Exception {
        ProjectStore store = new ProjectStore();
        return new JobRegistry(new CostLedger(store), store);
    }

    /** số lần ping riêng của lượt chạy này: máy có thể đang chạy cùng bộ test ở nơi khác, không được đếm lẫn */
    private static String own() { return "" + java.util.concurrent.ThreadLocalRandom.current().nextInt(100_000, 1_000_000_000); }

    /** các ping.exe mang đúng số này, hỏi Windows một lần cho cả máy */
    private static List<ProcessHandle> pings(String count) throws Exception {
        Process p = new ProcessBuilder("powershell", "-NoProfile", "-Command",
                "Get-CimInstance Win32_Process -Filter 'Name=''ping.exe''' | Where-Object CommandLine -like '*-n " + count + " *' | ForEach-Object { $_.ProcessId }; 'xong'").redirectErrorStream(true).start();
        String out = new String(p.getInputStream().readAllBytes()).strip();
        assertTrue(out.endsWith("xong"), out);
        return out.lines().map(String::strip).filter(l -> l.matches("\\d+")).flatMap(l -> ProcessHandle.of(Long.parseLong(l)).stream()).toList();
    }

    @Test
    void stopsTheWholeProcessTreeEvenWhenTheMiddleProcessIsGone() throws Exception {
        JobRegistry jobs = registry();
        String n = own();
        Process outside = new ProcessBuilder("ping", "-n", "301", "127.0.0.1").redirectOutput(ProcessBuilder.Redirect.DISCARD).start();
        try {
            // ngoai.bat (còn chạy) → trong.bat (tự thoát sau ~2 giây) → ping n: mất mắt xích giữa, ping không còn trong descendants() của job
            Path dir = Files.createTempDirectory("cay");
            Files.writeString(dir.resolve("trong.bat"), "@start /b ping -n " + n + " 127.0.0.1\r\n@ping -n 3 127.0.0.1 >nul\r\n@exit\r\n");
            Files.writeString(dir.resolve("ngoai.bat"), "@cmd /c .\\trong.bat\r\n@ping -n 60 127.0.0.1 >nul\r\n");
            Job job = jobs.start("cay", "writer", j -> AgentTools.exec(List.of("cmd", "/c", ".\\ngoai.bat"), dir, j, 5));
            for (int i = 0; i < 40; i++) { jobs.trackProcesses(); Thread.sleep(100); }
            assertEquals(1, pings(n).size(), "tiến trình con phải đang chạy trước khi dừng");
            jobs.stopAll("Hết 5 phút.", 10_000);
            assertEquals(0, pings(n).size(), "không được để tiến trình mồ côi");
            assertTrue(outside.isAlive(), "tiến trình ngoài app phải còn sống");
            assertEquals(Job.Status.PAUSED, job.status);
        } finally {
            outside.destroyForcibly();
            pings(n).forEach(ProcessHandle::destroyForcibly);
        }
    }

    /** tiến trình giữa mở con rồi thoát ngay, không lượt quét nào kịp thấy nó (máy quá tải, hay giữa hai lượt quét mỗi giây) */
    @Test
    void stopsAnOrphanNoScanHasEverSeen() throws Exception {
        JobRegistry jobs = registry();
        String n = own();
        try {
            Path dir = Files.createTempDirectory("cay");
            Files.writeString(dir.resolve("trong.bat"), "@start /b ping -n " + n + " 127.0.0.1\r\n@exit\r\n");
            Files.writeString(dir.resolve("ngoai.bat"), "@cmd /c .\\trong.bat\r\n@ping -n 60 127.0.0.1 >nul\r\n");
            jobs.start("mo-coi", "writer", j -> AgentTools.exec(List.of("cmd", "/c", ".\\ngoai.bat"), dir, j, 5));
            for (int i = 0; i < 20 && pings(n).isEmpty(); i++) Thread.sleep(200);
            Thread.sleep(1000);
            assertEquals(1, pings(n).size());
            jobs.stopAll("Hết 5 phút.", 10_000);
            assertEquals(0, pings(n).size(), "không được để tiến trình mồ côi");
        } finally {
            pings(n).forEach(ProcessHandle::destroyForcibly);
        }
    }

    /** việc đã xong mà còn để lại tiến trình chạy ngầm: "tắt toàn bộ" là tắt cả nó */
    @Test
    void stopsWhatAFinishedJobLeftRunning() throws Exception {
        JobRegistry jobs = registry();
        String n = own();
        try {
            Path dir = Files.createTempDirectory("cay");
            Files.writeString(dir.resolve("ngoai.bat"), "@start /b ping -n " + n + " 127.0.0.1\r\n@exit\r\n");
            Job job = jobs.start("da-xong", "writer", j -> AgentTools.exec(List.of("cmd", "/c", ".\\ngoai.bat"), dir, j, 5));
            for (int i = 0; i < 300 && !job.finished(); i++) Thread.sleep(100);
            assertEquals(Job.Status.DONE, job.status);
            assertEquals(1, pings(n).size());
            jobs.stopAll("Hết 5 phút.", 10_000);
            assertEquals(0, pings(n).size());
            assertEquals(Job.Status.DONE, job.status);
        } finally {
            pings(n).forEach(ProcessHandle::destroyForcibly);
        }
    }

    /** nhóm phải có trước tiến trình đầu tiên (tạo lần đầu mất thời gian), và trả lại Windows khi việc xong; còn tiến trình chạy ngầm thì giữ, trả là tắt nó */
    @Test
    void theProcessGroupLivesExactlyAsLongAsItIsNeeded() throws Exception {
        org.junit.jupiter.api.Assumptions.assumeTrue(WinJob.create() != null);
        JobRegistry jobs = registry();
        AtomicBoolean ready = new AtomicBoolean();
        String n = own();
        try {
            Path dir = Files.createTempDirectory("cay");
            Files.writeString(dir.resolve("ngoai.bat"), "@start /b ping -n " + n + " 127.0.0.1\r\n@exit\r\n");
            Job clean = jobs.start("sach", "writer", j -> { ready.set(j.hasGroup()); AgentTools.exec(List.of("cmd", "/c", "exit"), dir, j, 5); });
            Job left = jobs.start("con-sot", "writer", j -> AgentTools.exec(List.of("cmd", "/c", ".\\ngoai.bat"), dir, j, 5));
            for (int i = 0; i < 300 && !(clean.finished() && left.finished()); i++) Thread.sleep(100);
            assertTrue(ready.get(), "có nhóm trước khi mở tiến trình");
            for (int i = 0; i < 50 && clean.hasGroup(); i++) { jobs.trackProcesses(); Thread.sleep(100); }
            assertFalse(clean.hasGroup());
            assertTrue(left.hasGroup());
            assertEquals(1, pings(n).size(), "không tắt oan");
            jobs.stopAll("Hết 5 phút.", 10_000);
            assertEquals(0, pings(n).size());
            assertFalse(left.hasGroup());
        } finally {
            pings(n).forEach(ProcessHandle::destroyForcibly);
        }
    }

    /** thư mục tạm của Windows có chữ ngoài bảng mã (tên tài khoản tiếng Việt) thì thư viện vẫn phải nạp được */
    @Test
    void theProcessGroupWorksWhateverTheTempFolderIsCalled() throws Exception {
        org.junit.jupiter.api.Assumptions.assumeTrue(WinJob.create() != null);
        Path temp = Files.createDirectories(Files.createTempDirectory("tam").resolve("Đức ưở"));
        ProcessBuilder pb = new ProcessBuilder(Path.of(System.getProperty("java.home"), "bin", "java.exe").toString(), "-Dstudio.home=" + Paths2.home(), "-cp",
                System.getProperty("surefire.test.class.path", System.getProperty("java.class.path")), Probe.class.getName()).redirectErrorStream(true);
        pb.environment().keySet().removeIf(k -> k.equalsIgnoreCase("TMP") || k.equalsIgnoreCase("TEMP"));
        pb.environment().put("TMP", temp.toString());
        pb.environment().put("TEMP", temp.toString());
        Process p = pb.start();
        String out = new String(p.getInputStream().readAllBytes());
        assertTrue(out.contains("co nhom: true"), out);
    }

    static class Probe {
        public static void main(String[] a) { System.out.println("co nhom: " + (WinJob.create() != null)); }
    }

    @Test
    void aProcessStartedWhileStoppingIsKilledToo() throws Exception {
        JobRegistry jobs = registry();
        CountDownLatch cancelled = new CountDownLatch(1);
        Job job = jobs.start("muon", "writer", j -> {
            cancelled.await();
            AgentTools.exec(List.of("ping", "-n", "303", "127.0.0.1"), Path.of("."), j, 1);
        });
        job.cancel();
        cancelled.countDown();
        long t = System.currentTimeMillis();
        while (!job.finished() && System.currentTimeMillis() - t < 15_000) Thread.sleep(50);
        assertTrue(job.finished(), "việc đã bấm Dừng mà vẫn mở tiến trình mới thì tiến trình đó phải bị tắt ngay");
    }

    @Test
    void unfinishedWorkIsPausedAndNewWorkIsRefusedUntilOpenedAgain() throws Exception {
        JobRegistry jobs = registry();
        AtomicBoolean saved = new AtomicBoolean();
        CountDownLatch running = new CountDownLatch(1);
        Job a = jobs.start("phim-a", "omni", j -> {
            running.countDown();
            try {
                while (!j.cancelRequested) Thread.sleep(10);
                throw new ClaudeService.CancelledException();
            } finally {
                Thread.sleep(700); // đang lưu trạng thái
                saved.set(true);
            }
        });
        Job b = jobs.start("phim-b", "omni", j -> fail("việc đang chờ không được chạy sau khi hết giờ"));
        assertTrue(running.await(5, TimeUnit.SECONDS));
        jobs.stopAll("Hết 5 phút.", 10_000);
        assertTrue(saved.get(), "phải chờ việc đang chạy lưu xong trạng thái");
        for (Job j : List.of(a, b)) {
            assertEquals(Job.Status.PAUSED, j.status);
            assertEquals("Hết 5 phút.", j.message);
        }
        assertThrows(IllegalStateException.class, () -> jobs.start("phim-c", "writer", j -> { }));
        jobs.open();
        Job c = jobs.start("phim-c", "writer", j -> { });
        long t = System.currentTimeMillis();
        while (!c.finished() && System.currentTimeMillis() - t < 5000) Thread.sleep(20);
        assertEquals(Job.Status.DONE, c.status);
    }

    @Test
    void waitingIsBounded() throws Exception {
        JobRegistry jobs = registry();
        jobs.start("lau", "writer", j -> Thread.sleep(8_000));
        long t = System.currentTimeMillis();
        jobs.stopAll("Hết 5 phút.", 500);
        assertTrue(System.currentTimeMillis() - t < 4_000);
    }
}
