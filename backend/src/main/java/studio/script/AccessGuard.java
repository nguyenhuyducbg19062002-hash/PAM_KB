package studio.script;

import java.util.function.LongSupplier;

/**
 * Đếm giờ khi mất quyền / mất mạng (chủ dự án chốt 02/01/2027, áp cho PAM và Studio Tool). Chỉ giữ trạng thái và đồng hồ, không gọi mạng, không tắt gì:
 * LicenseService báo sự kiện vào và làm theo kết quả của {@link #tick()}.
 * - Thu quyền: khóa ngay, việc đang chờ chạy ngầm thêm GRACE_MS rồi tắt app. Đăng nhập lại kịp thì hủy đếm.
 * - Mất mạng liên tục GRACE_MS: tắt app. Có mạng lại thì hủy đếm.
 * - Tự đăng xuất: việc đang chờ chạy thêm GRACE_MS rồi dừng, app ở lại màn đăng nhập.
 * - Chưa từng có quyền trong lần chạy này: không đếm.
 */
final class AccessGuard {
    /** "5 phút" của luật — chỉ đặt ở đây */
    static final long GRACE_MS = 5 * 60_000L;
    /** hai nhịp cách nhau quá chừng này là máy vừa ngủ dậy: không tính quãng đó */
    static final long MAX_STEP_MS = 10_000;

    enum Phase { NONE, OK, NET_LOST, REVOKED, LOGGED_OUT }
    enum Due { NOTHING, STOP_JOBS, EXIT }

    private final long graceMs;
    private final LongSupplier clock;
    private Phase phase = Phase.NONE;
    private long used, last;

    AccessGuard(long graceMs, LongSupplier clock) {
        this.graceMs = graceMs;
        this.clock = clock;
        this.last = clock.getAsLong();
    }

    private void enter(Phase p, boolean restart) {
        phase = p;
        if (restart) { used = 0; last = clock.getAsLong(); }
    }

    synchronized void allowed() { if (phase != Phase.NET_LOST) enter(Phase.OK, true); }

    /** mất quyền lúc đang mất mạng thì đếm tiếp, không được thêm 5 phút nữa */
    synchronized void denied() {
        if (phase == Phase.OK || phase == Phase.NET_LOST) enter(Phase.REVOKED, phase == Phase.OK);
    }

    synchronized void loggedOut() { if (phase == Phase.OK || phase == Phase.NET_LOST) enter(Phase.LOGGED_OUT, true); }

    synchronized void net(boolean up) {
        if (up && phase == Phase.NET_LOST) enter(Phase.OK, true);
        if (!up && phase == Phase.OK) enter(Phase.NET_LOST, true);
    }

    /** Gọi đều đặn (mỗi giây). EXIT được trả mãi cho tới khi có sự kiện hủy đếm, để nơi gọi dò lại lần cuối rồi mới tắt. */
    synchronized Due tick() {
        long now = clock.getAsLong(), step = now - last;
        last = now;
        if (!counting()) return Due.NOTHING;
        if (step <= MAX_STEP_MS) used += Math.max(0, step);
        else if (phase == Phase.NET_LOST) used = Math.min(used, graceMs - Math.min(30_000, graceMs / 10)); // vừa thức dậy: cho mạng kịp nối lại
        if (used < graceMs) return Due.NOTHING;
        if (phase != Phase.LOGGED_OUT) return Due.EXIT;
        enter(Phase.NONE, true);
        return Due.STOP_JOBS;
    }

    synchronized boolean counting() { return phase != Phase.NONE && phase != Phase.OK; }

    long graceMs() { return graceMs; }

    synchronized Phase phase() { return phase; }

    /** còn bao lâu thì tới hạn (ms); -1 khi không đếm */
    synchronized long leftMs() { return counting() ? Math.max(0, graceMs - used) : -1; }
}
