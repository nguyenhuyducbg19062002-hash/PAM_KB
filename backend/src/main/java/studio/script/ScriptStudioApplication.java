package studio.script;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;

import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@SpringBootApplication
public class ScriptStudioApplication {
    /** 8097: Script-Studio-2 giữ 8096, hai app chạy song song được (luật R-DEV-10). Phải khớp server.port trong application.properties. */
    static final int PORT = 8097;
    /** /api/ping trả về mã này — để phân biệt PAM với app khác đang chiếm cổng */
    static final String APP_ID = "pam-studio";
    static final String URL = "http://localhost:" + PORT + "/";
    /** lần cuối một cửa sổ app báo còn mở (giao diện gọi /api/ping mỗi 5 giây) */
    static volatile long lastPing = System.currentTimeMillis();
    /** không nhận tín hiệu từ cửa sổ quá lâu chừng này (và không có tác vụ chạy) thì coi như cửa sổ đã đóng */
    static final long IDLE_MS = 180_000;

    /**
     * --desktop (file .exe dùng): chạy server ngầm rồi mở một cửa sổ app riêng (Edge/Chrome chế độ --app, không thanh địa chỉ).
     * Đóng cửa sổ là tắt app. Mở .exe lần nữa khi app đang chạy: chỉ mở thêm cửa sổ.
     */
    public static void main(String[] args) throws Exception {
        // log luôn nằm trong data/logs của thư mục app (bản đóng gói không gắn cứng đường dẫn máy build)
        if (System.getProperty("logging.file.name") == null)
            System.setProperty("logging.file.name", Paths2.data().resolve("logs").resolve("app.log").toString());
        boolean desktop = Arrays.asList(args).contains("--desktop");
        if (desktop && portInUse()) {
            // chỉ mở thêm cửa sổ khi chính PAM đang chạy; app khác chiếm cổng thì báo, không mở nhầm cửa sổ vào app đó
            if (isPamRunning()) openWindow();
            else portTakenDialog();
            return;
        }
        ConfigurableApplicationContext ctx = SpringApplication.run(ScriptStudioApplication.class,
                Arrays.stream(args).filter(a -> !a.equals("--desktop")).toArray(String[]::new));
        context = ctx;
        if (!desktop) return;
        Process win = openWindow();
        if (win == null) return; // mở bằng trình duyệt mặc định: server chạy tới khi tắt tiến trình
        lastPing = System.currentTimeMillis() + 30_000; // cho cửa sổ thời gian tải trang
        win.waitFor();
        // Đóng cửa sổ = tắt HẾT (server, Claude đang chạy, tác vụ). Trước đây app chạy ngầm mãi khi còn tác vụ → người dùng
        // tưởng đã tắt mà app vẫn giữ file / không cập nhật được (09/12/2026). Cửa sổ còn tác vụ thì hỏi lại trước khi đóng.
        // Cửa sổ đóng → trang gửi /api/bye; tải lại (F5) cũng gửi bye nhưng ping lại ngay → không tắt.
        // Edge có thể giao cho cửa sổ app đang mở sẵn rồi thoát ngay: cửa sổ đó còn ping thì server vẫn chạy.
        // Không nhận được bye (trình duyệt bị diệt): không ping quá 3 phút thì coi như đã đóng (cửa sổ thu nhỏ vẫn ping ~1 lần/phút).
        while (true) {
            long now = System.currentTimeMillis();
            if (quitRequested) break;
            if (lastBye > lastPing && now - lastBye > 5000) break;
            if (now - lastPing > IDLE_MS) break;
            Thread.sleep(1000);
        }
        shutdown();
    }

    /** lần cuối cửa sổ báo đã đóng (/api/bye) */
    static volatile long lastBye = 0;
    /** /api/quit (Cap-nhat-app.bat) xin tắt hẳn */
    static volatile boolean quitRequested = false;
    private static volatile ConfigurableApplicationContext context;

    /** chờ tối đa chừng này cho các việc lưu xong trạng thái trước khi tắt (Cap-nhat-app.bat chờ 15 giây) */
    static final long STOP_MS = 8_000;

    /** Tắt hẳn: dừng mọi tác vụ, diệt mọi tiến trình con (claude.exe, ffmpeg, cửa sổ app), rồi thoát. */
    static synchronized void shutdown() {
        try {
            if (context != null) context.getBean(JobRegistry.class).stopAll("App đã tắt khi việc này đang chạy.", STOP_MS);
        } catch (Exception ignored) {}
        UpdateService.childrenExceptInstaller().forEach(ProcessHandle::destroyForcibly);
        try {
            if (context != null) context.close();
        } catch (Exception ignored) {}
        Runtime.getRuntime().halt(0);
    }

    private static boolean portInUse() {
        try (Socket s = new Socket()) {
            s.connect(new InetSocketAddress("127.0.0.1", PORT), 500);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Tiến trình đang giữ cổng có phải PAM Studio không (hỏi /api/ping, xem mã app). */
    static boolean isPamRunning() {
        try {
            var c = (java.net.HttpURLConnection) java.net.URI.create("http://127.0.0.1:" + PORT + "/api/ping").toURL().openConnection();
            c.setConnectTimeout(1500);
            c.setReadTimeout(3000);
            try (var in = c.getInputStream()) {
                return new String(in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8).contains("\"app\":\"" + APP_ID + "\"");
            }
        } catch (Exception e) {
            return false;
        }
    }

    private static void portTakenDialog() {
        String msg = "Cổng " + PORT + " đang bị một chương trình khác (không phải PAM Studio) dùng, nên PAM Studio không mở được.\n"
                + "Tắt chương trình đó rồi mở lại PAM Studio.";
        try {
            javax.swing.JOptionPane.showMessageDialog(null, msg, "PAM Studio", javax.swing.JOptionPane.WARNING_MESSAGE);
        } catch (Throwable t) {
            System.err.println(msg);
        }
    }

    /** Trả về tiến trình cửa sổ (để chờ nó đóng), hoặc null nếu phải dùng trình duyệt mặc định. */
    private static Process openWindow() throws Exception {
        String local = System.getenv().getOrDefault("LOCALAPPDATA", System.getProperty("user.home"));
        Path profile = Path.of(local, "PAMStudio", "window");
        Files.createDirectories(profile);
        List<Path> browsers = new ArrayList<>();
        for (String pf : new String[]{System.getenv("ProgramFiles(x86)"), System.getenv("ProgramFiles"), local}) {
            if (pf == null) continue;
            browsers.add(Path.of(pf, "Microsoft", "Edge", "Application", "msedge.exe"));
            browsers.add(Path.of(pf, "Google", "Chrome", "Application", "chrome.exe"));
        }
        for (Path b : browsers) {
            if (!Files.isRegularFile(b)) continue;
            return new ProcessBuilder(b.toString(), "--app=" + URL, "--user-data-dir=" + profile,
                    "--window-size=1440,920", "--no-first-run", "--no-default-browser-check", "--disable-features=Translate")
                    .redirectErrorStream(true).redirectOutput(ProcessBuilder.Redirect.DISCARD).start();
        }
        new ProcessBuilder("rundll32", "url.dll,FileProtocolHandler", URL).start();
        return null;
    }
}
