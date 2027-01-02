package studio.script;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.function.BooleanSupplier;
import java.util.function.LongSupplier;

/**
 * Cổng đăng nhập App Manager cho PAM Studio (31/12/2026). Bắt người dùng đăng nhập bằng tài khoản admin cấp trên web quản lý;
 * mỗi máy một tài khoản (khóa theo mã phần cứng). Địa chỉ máy chủ + khóa công khai kiểm giấy phép nhúng sẵn ở đây.
 *
 * Giữ trạng thái đã kiểm gần nhất: WebConfig chặn /api/** dựa vào allowedCached(). Backend tự kiểm lại và tự đếm giờ bằng hai việc định kỳ
 * (JobRegistry.every), không phụ thuộc giao diện có mở hay không; luật đếm giờ ở AccessGuard.
 */
@Service
public class LicenseService {
    // Máy chủ quản lý (App-Manager trên Cloudflare) + khóa công khai Ed25519 kiểm giấy phép khi mất mạng.
    static final String SERVER = "https://gepa-studio.nguyenhuyducbg19062002-5b3.workers.dev";
    static final String PUBLIC_KEY = "MCowBQYDK2VwAyEAcYA6GpDjdnjutQ0gRGUhgJoVLh+iu6KQk8HwMokQvFA=";
    static final String APP = "pam";
    /** hỏi lại máy chủ quản lý; admin khóa / gỡ máy có hiệu lực trong vòng một nhịp */
    static final long RECHECK_MS = 2 * 60_000L;
    /** dò mạng (không hỏi máy chủ quản lý) */
    static final long PROBE_MS = 15_000L;
    private static final org.slf4j.Logger LOG = org.slf4j.LoggerFactory.getLogger(LicenseService.class);

    private final LicenseClient client;
    private final String server;
    private final JobRegistry jobs;
    private final AccessGuard guard;
    private final BooleanSupplier netUp;
    private final LongSupplier wall;
    private final Runnable exit;
    private volatile LicenseClient.Status last;
    private volatile long lastAt;
    private volatile boolean exiting;

    @Autowired
    public LicenseService(JobRegistry jobs) {
        this(new LicenseClient(APP, SERVER, PUBLIC_KEY, version()), SERVER, jobs, new AccessGuard(AccessGuard.GRACE_MS, () -> System.nanoTime() / 1_000_000),
                new NetProbe(), System::currentTimeMillis, ScriptStudioApplication::shutdown);
        start(PROBE_MS);
    }

    /** không tự chạy việc định kỳ: test gọi tick() / watch() bằng đồng hồ của mình */
    LicenseService(LicenseClient client, String server, JobRegistry jobs, AccessGuard guard, BooleanSupplier netUp, LongSupplier wall, Runnable exit) {
        this.client = client;
        this.server = server;
        this.jobs = jobs;
        this.guard = guard;
        this.netUp = netUp;
        this.wall = wall;
        this.exit = exit;
        this.lastExit = takeLastExit();
    }

    // ------------------------------------------------------------------ lần trước tự tắt vì sao

    private static final java.nio.file.Path LAST_EXIT = Paths2.data().resolve("last-exit.txt");
    /** lời báo cho lần mở app này ("" = lần trước không tự tắt) */
    private final String lastExit;

    /** Đọc rồi xóa ngay: chỉ báo ở lần mở app liền sau. */
    private static String takeLastExit() {
        try {
            if (!java.nio.file.Files.exists(LAST_EXIT)) return "";
            String s = java.nio.file.Files.readString(LAST_EXIT);
            java.nio.file.Files.delete(LAST_EXIT);
            return s;
        } catch (java.io.IOException e) {
            return "";
        }
    }

    private void saveLastExit() {
        String at = java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm dd/MM"));
        String why = guard.phase() == AccessGuard.Phase.NET_LOST ? "mất mạng quá " + guard.graceMs() / 60_000 + " phút"
                : "tài khoản không còn quyền dùng app (" + last.message().replaceAll("[.\\s]+$", "") + ")";
        try {
            java.nio.file.Files.createDirectories(LAST_EXIT.getParent());
            java.nio.file.Files.writeString(LAST_EXIT, "Lần trước app tự tắt lúc " + at + " vì " + why + "."
                    + (jobs.anyRunning() ? " Việc đang chạy lúc đó đã tạm dừng: mở dự án rồi bấm Chạy tiếp." : ""));
        } catch (java.io.IOException e) {
            LOG.warn("Không ghi được {}: {}", LAST_EXIT, e.toString());
        }
    }

    final void start(long probeMs) {
        jobs.every("license-tick", this::tick, 1000);
        jobs.every("license-watch", this::watch, probeMs);
    }

    private static String version() {
        try {
            var p = UpdateService.current();
            return p == null ? "dev" : p.getProperty("version", "");
        } catch (Exception e) {
            return "";
        }
    }

    // ------------------------------------------------------------------ hai việc định kỳ

    /** Mỗi giây: đếm giờ, tới hạn thì dừng việc / tắt app. */
    void tick() {
        jobs.trackProcesses();
        switch (guard.tick()) {
            case NOTHING -> { }
            case STOP_JOBS -> {
                synchronized (this) { // đang đăng nhập dở thì chờ xong, vào được thì thôi dừng
                    if (guard.phase() != AccessGuard.Phase.NONE) return;
                    LOG.info("Hết thời gian chạy ngầm sau khi đăng xuất: dừng các việc.");
                    jobs.stopAll("Dừng vì đã đăng xuất quá thời gian cho chạy ngầm. Đăng nhập lại rồi bấm Chạy tiếp.", ScriptStudioApplication.STOP_MS);
                }
            }
            case EXIT -> {
                if (guard.phase() == AccessGuard.Phase.NET_LOST) watch(); // mạng có thể vừa về: dò lần cuối
                synchronized (this) { // đang đăng nhập dở thì chờ xong, vào được thì thôi tắt
                    if (exiting || guard.leftMs() != 0) return;
                    exiting = true;
                }
                LOG.warn("Hết thời gian chạy ngầm ({}): tắt app.", guard.phase());
                saveLastExit();
                exit.run();
            }
        }
    }

    /** Mỗi PROBE_MS: máy còn mạng không, và tới nhịp thì hỏi lại máy chủ quản lý. Mất mạng = máy chủ quản lý VÀ mọi điểm dò đều không tới được. */
    void watch() {
        LicenseClient.Status s = last;
        if (s == null) return;
        if (!s.allowed()) { // hết hạn dùng offline nhưng phiên vẫn còn: có mạng lại thì tự vào tiếp
            if (guard.phase() == AccessGuard.Phase.REVOKED && client.hasSession()) refresh();
            return;
        }
        boolean up = netUp.getAsBoolean();
        if (!up || guard.phase() == AccessGuard.Phase.NET_LOST || stale(RECHECK_MS)) {
            refresh();
            up |= client.serverReached();
        }
        guard.net(up);
    }

    private boolean stale(long maxMs) {
        long age = wall.getAsLong() - lastAt;
        return age >= maxMs || age < 0;
    }

    private synchronized void refresh() {
        // không còn khóa đăng nhập thì hỏi lại cũng không biết gì hơn: giữ nguyên lý do đã có (bị khóa, gỡ máy, đã đăng xuất…)
        if (last != null && !last.allowed() && !client.hasSession()) return;
        set(client.check());
    }

    private void set(LicenseClient.Status s) {
        last = s;
        lastAt = wall.getAsLong();
        if (s.allowed()) {
            guard.allowed();
            jobs.open();
        } else guard.denied();
    }

    // ------------------------------------------------------------------ giao diện và bộ lọc

    /**
     * Đang có quyền dùng app không (bộ lọc chặn /api). Bình thường không gọi mạng; chỉ hỏi lại ngay tại đây khi giấy phép offline vừa hết hạn
     * hoặc lần kiểm cuối đã quá cũ (máy vừa ngủ dậy, việc định kỳ bị dừng).
     */
    public boolean allowedCached() {
        LicenseClient.Status s = last;
        if (s == null || !s.allowed()) return false;
        if (!current(s)) synchronized (this) {
            if (last.allowed() && !current(last)) refresh();
        }
        return last.allowed();
    }

    private boolean current(LicenseClient.Status s) {
        return !stale(2 * RECHECK_MS) && (s.state() != LicenseClient.State.OFFLINE_OK || wall.getAsLong() <= s.expiresAt());
    }

    /** Trạng thái cho giao diện. force = true (lúc mở app, hoặc bấm thử lại) thì hỏi lại máy chủ. */
    public Map<String, Object> status(boolean force) {
        if (force || last == null) refresh();
        allowedCached();
        return view(last);
    }

    public synchronized Map<String, Object> login(String username, String password) {
        try {
            return entered(client.login(username, password));
        } catch (Exception e) {
            return failed(e, "Đăng nhập lỗi.");
        }
    }

    /** Đổi mật khẩu khi đăng nhập bằng mật khẩu tạm (bị buộc đổi) — xong là vào app luôn. */
    public synchronized Map<String, Object> changePassword(String username, String current, String next) {
        try {
            return entered(client.changePassword(username, current, next));
        } catch (Exception e) {
            return failed(e, "Đổi mật khẩu lỗi.");
        }
    }

    private Map<String, Object> entered(LicenseClient.Status s) {
        if (s.allowed()) {
            set(s);
            guard.net(true);
        }
        return view(s);
    }

    private Map<String, Object> failed(Exception e, String fallback) {
        Map<String, Object> m = view(null);
        m.put("error", e.getMessage() == null ? fallback : e.getMessage());
        return m;
    }

    public synchronized Map<String, Object> logout() {
        last = new LicenseClient.Status(LicenseClient.State.NEED_LOGIN, "Đã đăng xuất.", "", "", "", List.of(), 0);
        lastAt = wall.getAsLong();
        guard.loggedOut();
        client.logout();
        return view(last);
    }

    public String machineId() {
        try { return client.machineId(); } catch (Exception e) { return ""; }
    }

    private Map<String, Object> view(LicenseClient.Status s) {
        Map<String, Object> m = new java.util.LinkedHashMap<>();
        // đang đếm giờ (AccessGuard): giao diện hiện đồng hồ
        m.put("phase", guard.phase().name());
        m.put("leftMs", guard.leftMs());
        m.put("graceMs", guard.graceMs());
        m.put("busy", jobs.anyRunning());
        m.put("lastExit", lastExit);
        if (s == null) {
            m.put("state", "NEED_LOGIN"); m.put("allowed", false); m.put("message", "Chưa kiểm tra tài khoản.");
            m.put("server", server); m.put("app", APP);
            return m;
        }
        m.put("state", s.state().name());
        m.put("allowed", s.allowed());
        m.put("mustChange", s.needChange());
        m.put("offline", s.state() == LicenseClient.State.OFFLINE_OK);
        m.put("message", s.message());
        m.put("reason", s.allowed() || s.message().equals(LicenseClient.NO_SESSION) ? "" : s.message()); // vì sao phải đăng nhập lại — màn đăng nhập luôn hiện
        m.put("username", s.username());
        m.put("displayName", s.displayName());
        m.put("role", s.role());
        m.put("apps", s.apps());
        m.put("expiresAt", s.expiresAt());
        m.put("server", server);
        m.put("app", APP);
        return m;
    }
}
