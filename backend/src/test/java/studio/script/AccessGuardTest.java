package studio.script;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/** Luật đếm giờ khi mất quyền / mất mạng, bằng đồng hồ giả. */
class AccessGuardTest {
    private long now = 1_000;
    private final AccessGuard g = new AccessGuard(AccessGuard.GRACE_MS, () -> now);

    /** chạy n giây, mỗi giây một nhịp; trả về kết quả nhịp cuối, dừng ngay khi tới hạn */
    private AccessGuard.Due run(long seconds) {
        for (long i = 0; i < seconds; i++) {
            now += 1000;
            AccessGuard.Due d = g.tick();
            if (d != AccessGuard.Due.NOTHING) return d;
        }
        return AccessGuard.Due.NOTHING;
    }

    @Test
    void fiveMinutes() { assertEquals(300_000, AccessGuard.GRACE_MS); }

    @Test
    void neverLoggedInNeverCounts() {
        g.denied(); g.net(false); g.loggedOut();
        assertEquals(AccessGuard.Due.NOTHING, run(3600));
        assertEquals(-1, g.leftMs());
    }

    @Test
    void revokedExitsAfterFiveMinutesAndLoginInTimeCancels() {
        g.allowed(); g.denied();
        assertEquals(AccessGuard.Due.NOTHING, run(299));
        assertEquals(1000, g.leftMs());
        g.allowed();
        assertEquals(AccessGuard.Due.NOTHING, run(1000));
        g.denied();
        assertEquals(AccessGuard.Due.NOTHING, run(299), "lần sau đếm lại từ đầu");
        assertEquals(AccessGuard.Due.EXIT, run(1));
        assertEquals(AccessGuard.Due.EXIT, run(1), "chưa hủy thì vẫn là tới hạn");
        g.denied();
        assertEquals(0, g.leftMs(), "bị từ chối lần nữa không được thêm giờ");
    }

    @Test
    void netLossMustBeContinuous() {
        g.allowed(); g.net(false);
        assertEquals(AccessGuard.Due.NOTHING, run(299));
        g.net(true);
        assertEquals(-1, g.leftMs());
        g.net(false);
        run(200); g.net(false);
        g.allowed(); // giấy phép offline còn hạn: vẫn đang mất mạng
        assertEquals(AccessGuard.Due.NOTHING, run(99));
        assertEquals(AccessGuard.Due.EXIT, run(1));
    }

    @Test
    void revokedWhileOfflineKeepsCounting() {
        g.allowed(); g.net(false); run(200); g.denied();
        assertEquals(100_000, g.leftMs());
        g.net(true);
        assertEquals(AccessGuard.Phase.REVOKED, g.phase(), "có mạng lại không trả quyền");
    }

    @Test
    void sleepIsNotCounted() {
        g.allowed(); g.net(false); run(100);
        now += 8 * 3600_000L; // máy ngủ 8 giờ
        assertEquals(AccessGuard.Due.NOTHING, g.tick());
        assertEquals(200_000, g.leftMs());
        run(195);
        now += 3600_000L;
        assertEquals(AccessGuard.Due.NOTHING, g.tick());
        assertEquals(30_000, g.leftMs(), "vừa thức dậy thì còn đủ giờ cho mạng nối lại");
        assertEquals(AccessGuard.Due.EXIT, run(30));
        g.allowed(); g.net(true); g.denied(); run(299);
        now += 3600_000L;
        g.tick();
        assertEquals(1000, g.leftMs(), "thu quyền thì không được cộng thêm giờ khi thức dậy");
    }

    @Test
    void logoutStopsJobsButNotTheApp() {
        g.allowed(); g.loggedOut();
        assertEquals(AccessGuard.Due.NOTHING, run(299));
        assertEquals(AccessGuard.Due.STOP_JOBS, run(1));
        assertEquals(AccessGuard.Due.NOTHING, run(3600));
        g.allowed(); g.loggedOut(); run(10); g.allowed();
        assertEquals(AccessGuard.Due.NOTHING, run(3600));
    }
}
