package studio.script;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

/** Backend tự phát hiện mất quyền / mất mạng và làm theo luật, không cần giao diện gọi gì. Máy chủ quản lý giả, đồng hồ giả, phép dò mạng giả. */
@ExtendWith(TempHome.class)
class LicenseServiceTest {
    @TempDir Path dir;
    private FakeLicenseServer server;
    private JobRegistry jobs;
    private LicenseService license;
    private final AtomicInteger exits = new AtomicInteger();
    private volatile long mono = 0, wall = System.currentTimeMillis();
    private volatile boolean net = true;

    @BeforeEach
    void start() throws Exception {
        server = new FakeLicenseServer();
        ProjectStore store = new ProjectStore();
        jobs = new JobRegistry(new CostLedger(store), store);
        license = new LicenseService(new LicenseClient("pam", server.url(), server.publicKey(), "test", dir.resolve("pam.json")), server.url(), jobs,
                new AccessGuard(AccessGuard.GRACE_MS, () -> mono), () -> net, () -> wall, exits::incrementAndGet);
        assertEquals(true, license.login("thu", "dung").get("allowed"));
    }

    @AfterEach
    void stop() { server.close(); jobs.stopAll("xong bài thử", 2000); }

    /** giây trôi qua: mỗi giây một nhịp đếm, mỗi 15 giây một lần dò (như start()) */
    private void pass(int seconds) {
        for (int i = 1; i <= seconds; i++) {
            mono += 1000; wall += 1000;
            if (i % 15 == 0) license.watch();
            license.tick();
        }
    }

    private Job longJob(String project) {
        return jobs.start(project, "writer", j -> { while (!j.cancelRequested) Thread.sleep(10); throw new ClaudeService.CancelledException(); });
    }

    @Test
    void revokedWithoutAnyUiLocksNowRunsFiveMinutesThenExits() {
        Job job = longJob("ngam");
        server.mode = FakeLicenseServer.Mode.DISABLED;
        pass((int) (LicenseService.RECHECK_MS / 1000)); // tới nhịp hỏi lại
        assertFalse(license.allowedCached());
        assertEquals("REVOKED", license.status(false).get("phase"));
        assertFalse(job.finished(), "việc đang chạy vẫn chạy ngầm");
        // mở màn đăng nhập (force) và bấm Thử lại nhiều lần: lý do vẫn còn
        for (int i = 0; i < 3; i++) assertTrue(String.valueOf(license.status(true).get("reason")).contains("bị khóa"));
        pass(298);
        assertEquals(0, exits.get());
        pass(3);
        assertEquals(1, exits.get());
        pass(10);
        assertEquals(1, exits.get(), "chỉ tắt một lần");
    }

    @Test
    void loggingInAgainInTimeKeepsEverythingRunning() {
        Job job = longJob("kip");
        server.mode = FakeLicenseServer.Mode.DISABLED;
        pass((int) (LicenseService.RECHECK_MS / 1000));
        assertFalse(license.allowedCached());
        pass(280);
        assertEquals(false, license.login("thu", "sai").get("allowed"));
        server.mode = FakeLicenseServer.Mode.OK;
        assertEquals(true, license.login("thu", "dung").get("allowed"));
        pass(1000);
        assertEquals(0, exits.get());
        assertFalse(job.finished());
        assertTrue(license.allowedCached());
    }

    @Test
    void netLossExitsAfterFiveMinutesButTheUiStaysUsable() {
        server.close();
        net = false;
        pass(15);
        assertEquals("NET_LOST", license.status(false).get("phase"));
        assertTrue(license.allowedCached());
        pass(298);
        assertEquals(0, exits.get());
        pass(3);
        assertEquals(1, exits.get());
    }

    @Test
    void netBackInTimeCancels() {
        net = false;
        server.mode = FakeLicenseServer.Mode.OK;
        server.close();
        pass(310);
        assertEquals("NET_LOST", license.status(false).get("phase"));
        assertEquals(0, exits.get());
        net = true; // về đúng giây cuối, chưa tới nhịp dò: phép dò cuối trước khi tắt phải thấy
        pass(6);
        assertEquals(0, exits.get());
        assertEquals("OK", license.status(false).get("phase"));
    }

    @Test
    void onlyTheManagementServerBrokenIsNotNetLoss() {
        for (FakeLicenseServer.Mode m : new FakeLicenseServer.Mode[]{FakeLicenseServer.Mode.ERROR_500, FakeLicenseServer.Mode.HTML_200, FakeLicenseServer.Mode.HTML_403}) {
            server.mode = m;
            pass(700);
            assertEquals("OK", license.status(false).get("phase"), m.name());
            assertTrue(license.allowedCached(), m.name());
        }
        server.close(); // máy chủ quản lý chết hẳn, máy vẫn có mạng
        pass(1000);
        assertEquals(0, exits.get());
        assertTrue(license.allowedCached());
        assertEquals(true, license.status(false).get("offline"));
    }

    @Test
    void probePointsBlockedButServerReachableIsNotNetLoss() {
        net = false;
        pass(1000);
        assertEquals("OK", license.status(false).get("phase"));
        assertEquals(0, exits.get());
    }

    @Test
    void offlineLeaseExpiresWhileTheAppIsOpen() throws Exception {
        server.leaseMs = 1500;
        license.login("thu", "dung");
        server.mode = FakeLicenseServer.Mode.ERROR_500;
        license.status(true);
        assertTrue(license.allowedCached());
        Thread.sleep(1600);
        wall = System.currentTimeMillis();
        assertFalse(license.allowedCached(), "giấy phép offline hết hạn thì khóa ngay, không chờ nhịp kiểm");
        assertEquals("REVOKED", license.status(false).get("phase"));
        server.leaseMs = 3 * 24 * 3600_000L;
        server.mode = FakeLicenseServer.Mode.OK;
        pass(15);
        assertTrue(license.allowedCached(), "phiên vẫn còn: máy chủ tốt lại thì tự vào tiếp");
    }

    @Test
    void afterSleepTheFirstRequestChecksAgain() {
        server.mode = FakeLicenseServer.Mode.DISABLED;
        wall += 8 * 3600_000L;
        assertFalse(license.allowedCached());
    }

    @Test
    void logoutKeepsTheAppAndStopsJobsAfterFiveMinutes() {
        Job job = longJob("dang-xuat");
        license.logout();
        assertFalse(license.allowedCached());
        pass(299);
        assertFalse(job.finished());
        pass(2);
        assertEquals(Job.Status.PAUSED, job.status);
        assertThrows(IllegalStateException.class, () -> longJob("moi"));
        pass(2000);
        assertEquals(0, exits.get());
        license.login("thu", "dung");
        assertFalse(longJob("moi").finished());
    }

    @Test
    void aFreshMachineHasNoReasonToShow() throws Exception {
        LicenseService fresh = new LicenseService(new LicenseClient("pam", server.url(), server.publicKey(), "test", dir.resolve("moi.json")), server.url(), jobs,
                new AccessGuard(AccessGuard.GRACE_MS, () -> mono), () -> net, () -> wall, exits::incrementAndGet);
        assertEquals("", fresh.status(true).get("reason"));
        assertEquals("NONE", fresh.status(false).get("phase"));
    }

    private LicenseService reopened() {
        return new LicenseService(new LicenseClient("pam", server.url(), server.publicKey(), "test", dir.resolve("pam.json")), server.url(), jobs,
                new AccessGuard(AccessGuard.GRACE_MS, () -> mono), () -> net, () -> wall, exits::incrementAndGet);
    }

    /** mở lại app: nói lần trước tự tắt vì sao, chỉ ở lần mở đó */
    @Test
    void nextStartSaysWhyTheAppClosedItself() {
        server.mode = FakeLicenseServer.Mode.DISABLED;
        pass(500);
        assertEquals(1, exits.get());
        LicenseService again = reopened();
        String why = String.valueOf(again.status(true).get("lastExit"));
        assertTrue(why.contains("tự tắt") && why.contains("bị khóa"), why);
        assertEquals(why, again.status(false).get("lastExit"), "trang tải lại vẫn thấy");
        assertEquals("", reopened().status(false).get("lastExit"));
    }

    @Test
    void nextStartMentionsTheLostNetwork() {
        net = false;
        server.close();
        pass(400);
        assertEquals(1, exits.get());
        assertTrue(String.valueOf(reopened().status(false).get("lastExit")).contains("mất mạng"));
    }

    /** cùng nhịp với Studio Tool */
    @Test
    void revocationIsNoticedWithinTwoMinutes() {
        server.mode = FakeLicenseServer.Mode.DISABLED;
        pass(135);
        assertEquals("REVOKED", license.status(false).get("phase"));
    }

    /** đăng nhập lại đúng giây hết giờ sau khi đăng xuất: việc phải chạy tiếp */
    @Test
    void loggingInAtTheVeryLastSecondKeepsTheJobs() throws Exception {
        Job job = longJob("giay-cuoi");
        license.logout();
        pass(299);
        mono += 1000;
        Thread t = new Thread(license::tick);
        synchronized (license) { // đang đăng nhập dở khi nhịp đếm tới hạn
            t.start();
            for (int i = 0; i < 100 && t.getState() != Thread.State.BLOCKED && t.isAlive(); i++) Thread.sleep(20);
            assertEquals(true, license.login("thu", "dung").get("allowed"));
        }
        t.join();
        assertFalse(job.finished());
        assertFalse(longJob("moi-nua").finished());
    }

    @Test
    void temporaryPasswordDoesNotGrantOrRevoke() {
        server.mustChange = true;
        assertEquals(true, license.login("thu", "dung").get("mustChange"));
        assertTrue(license.allowedCached());
        license.logout();
        assertEquals(true, license.login("thu", "dung").get("mustChange"));
        assertFalse(license.allowedCached());
    }
}
