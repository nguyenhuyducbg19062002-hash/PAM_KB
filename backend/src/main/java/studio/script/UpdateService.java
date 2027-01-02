package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Properties;
import java.util.Set;

/**
 * Tự cập nhật (31/12/2026): mỗi lần dev đẩy lên nhánh main, GitHub Actions (.github/workflows/release.yml) build + test + đóng gói
 * và đăng một Release "vX.Y.N" có PAM-Studio-Setup.exe. App đã cài hỏi Release mới nhất (giao diện gọi lúc mở app và mỗi 30 phút),
 * thấy số bản lớn hơn bản đang chạy thì tải bộ cài về data/updates/, kiểm SHA-256, chạy cài im lặng vào đúng thư mục app
 * (/VERYSILENT /RELAUNCH): bộ cài tắt app, dọn bản cũ (giữ data\ và phim đã chạy), chép bản mới rồi mở lại app.
 * Không có luồng nền (R-DEV-3): kiểm / tải / cài đều chạy trong lượt gọi API của giao diện.
 * Bản chạy từ mã nguồn (không có pam-version.properties do CI ghi) không bao giờ tự cập nhật.
 */
@Service
public class UpdateService {
    private static final ObjectMapper JSON = new ObjectMapper();
    /** kho phát hành duy nhất: app tải bộ cài từ đây rồi chạy, nên không cho đổi trong Cài đặt */
    static final String REPO = "nguyenhuyducbg19062002-hash/PAM_KB";

    static boolean fromOurRepo(String url) {
        return url.matches("https://github\\.com/" + java.util.regex.Pattern.quote(REPO) + "/releases/download/[\\w.-]+/" + java.util.regex.Pattern.quote(ASSET))
                && !url.contains("..");
    }

    static final String ASSET = "PAM-Studio-Setup.exe";

    private final SettingsStore settings;
    private final HttpClient http = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NORMAL).connectTimeout(Duration.ofSeconds(15)).build();

    public UpdateService(SettingsStore settings) { this.settings = settings; }

    /**
     * Bản đang chạy: pam-version.properties trong jar (CI ghi lúc build). Không có file đó: bản cài cũ (build tay, trước khi có tự cập nhật)
     * tính là 0.0.0 để nhận bản phát hành đầu tiên; bản dev chạy từ mã nguồn → null (không bao giờ tự cập nhật).
     */
    public static Properties current() {
        try (InputStream in = UpdateService.class.getResourceAsStream("/pam-version.properties")) {
            Properties p = new Properties();
            if (in != null) p.load(in);
            if (!p.getProperty("version", "").isBlank()) return p;
            if (!installed()) return null;
            p.setProperty("version", "0.0.0");
            p.setProperty("commit", "bản build tay");
            return p;
        } catch (Exception e) {
            return null;
        }
    }

    /** "v2.6.15" / "2.6.15" → [2,6,15]; không đọc được → rỗng */
    static int[] parse(String v) {
        String t = v == null ? "" : v.strip().replaceFirst("^[vV]", "");
        if (!t.matches("\\d+(\\.\\d+)*")) return new int[0];
        String[] s = t.split("\\.");
        int[] out = new int[s.length];
        for (int i = 0; i < s.length; i++) out[i] = Integer.parseInt(s[i]);
        return out;
    }

    /** latest mới hơn running? (so từng số; không đọc được thì không coi là mới) */
    static boolean newer(String latest, String running) {
        int[] a = parse(latest), b = parse(running);
        if (a.length == 0 || b.length == 0) return false;
        for (int i = 0; i < Math.max(a.length, b.length); i++) {
            int x = i < a.length ? a[i] : 0, y = i < b.length ? b[i] : 0;
            if (x != y) return x > y;
        }
        return false;
    }

    /** app đang chạy từ thư mục cài (có app/pam-studio.jar và bộ gỡ unins000.exe) — chỉ khi đó mới cài đè được */
    static boolean installed() {
        Path h = Paths2.home();
        return Files.isRegularFile(h.resolve("app").resolve("pam-studio.jar")) && Files.isRegularFile(h.resolve("unins000.exe"));
    }

    record Release(String tag, String url, long size, String sha256, String notes, String published) {}

    /** Release mới nhất của repo (GitHub API, repo public nên không cần token); null nếu không có / lỗi mạng */
    Release latest() throws Exception {
        HttpRequest rq = HttpRequest.newBuilder(URI.create("https://api.github.com/repos/" + REPO + "/releases/latest"))
                .header("Accept", "application/vnd.github+json").header("User-Agent", "PAM-Studio-Updater").timeout(Duration.ofSeconds(20)).GET().build();
        HttpResponse<String> r = http.send(rq, HttpResponse.BodyHandlers.ofString());
        if (r.statusCode() == 404) return null;
        if (r.statusCode() != 200) throw new IllegalStateException("GitHub trả " + r.statusCode());
        JsonNode j = JSON.readTree(r.body());
        for (JsonNode a : j.path("assets"))
            if (ASSET.equals(a.path("name").asText())) {
                String digest = a.path("digest").asText("");
                return new Release(j.path("tag_name").asText(), a.path("browser_download_url").asText(), a.path("size").asLong(),
                        digest.startsWith("sha256:") ? digest.substring(7) : "", j.path("body").asText(""), j.path("published_at").asText(""));
            }
        return null;
    }

    /** Trạng thái cho giao diện: bản đang chạy, bản mới nhất, có cập nhật không, có cài được không (và vì sao). */
    public Map<String, Object> status() {
        Map<String, Object> m = new LinkedHashMap<>();
        Properties cur = current();
        Settings s = settings.get();
        m.put("current", cur == null ? "dev" : cur.getProperty("version"));
        m.put("commit", cur == null ? "" : cur.getProperty("commit", ""));
        m.put("autoUpdate", s.autoUpdate);
        m.put("repo", REPO);
        m.put("installed", installed());
        try {
            Release r = latest();
            m.put("latest", r == null ? "" : r.tag());
            m.put("notes", r == null ? "" : AgentTools.tail(r.notes(), 2000));
            m.put("published", r == null ? "" : r.published());
            m.put("available", r != null && cur != null && newer(r.tag(), cur.getProperty("version")));
        } catch (Exception e) {
            m.put("latest", "");
            m.put("available", false);
            m.put("error", "Không hỏi được GitHub: " + e.getMessage());
        }
        m.put("canInstall", cur != null && installed());
        if (cur == null) m.put("why", "Bản chạy từ mã nguồn (dev) — không tự cập nhật; cập nhật bằng git pull.");
        else if (!installed()) m.put("why", "App không chạy từ thư mục cài (thiếu app\\pam-studio.jar / unins000.exe).");
        return m;
    }

    /**
     * Tải bộ cài của Release mới nhất (dùng lại file đã tải nếu đúng SHA-256), rồi chạy cài im lặng vào thư mục app và trả về ngay.
     * Bộ cài tắt app này (StopRunningApp), dọn bản cũ, cài bản mới và mở lại app (/RELAUNCH).
     */
    public Map<String, Object> install(boolean anyJobRunning) throws Exception {
        Properties cur = current();
        if (cur == null || !installed()) throw new IllegalStateException(String.valueOf(status().get("why")));
        if (anyJobRunning) throw new IllegalStateException("Đang có tác vụ chạy — cập nhật sau khi các tác vụ xong (hoặc bấm Dừng).");
        if (refusedFolder(Paths2.home()))
            throw new IllegalStateException("Bản mới không làm phim được ở thư mục có dấu ngoặc \")\" đứng trước dấu cách hoặc dấu phẩy: " + Paths2.home() + ". Hãy tải bộ cài mới về và mở bằng tay: bộ cài sẽ chuyển sang thư mục khác và chép phim theo. Đừng gỡ bản đang dùng, gỡ là mất phim.");
        Release r = latest();
        if (r == null) throw new IllegalStateException("Chưa có bản phát hành nào trên GitHub (" + REPO + ").");
        if (!fromOurRepo(r.url())) throw new IllegalStateException("Bản phát hành trỏ tới nơi khác — không cài.");
        if (!newer(r.tag(), cur.getProperty("version"))) throw new IllegalStateException("Đang chạy bản mới nhất (" + cur.getProperty("version") + ").");
        Path dir = Paths2.data().resolve("updates");
        Files.createDirectories(dir);
        Path setup = dir.resolve("PAM-Studio-Setup-" + r.tag().replaceAll("[^\\w.-]", "") + ".exe");
        if (!(Files.isRegularFile(setup) && Files.size(setup) == r.size() && (r.sha256().isBlank() || r.sha256().equalsIgnoreCase(sha256(setup))))) {
            Path part = dir.resolve(setup.getFileName() + ".part");
            HttpRequest rq = HttpRequest.newBuilder(URI.create(r.url())).header("User-Agent", "PAM-Studio-Updater").timeout(Duration.ofMinutes(30)).GET().build();
            HttpResponse<Path> res = http.send(rq, HttpResponse.BodyHandlers.ofFile(part));
            if (res.statusCode() != 200) throw new IllegalStateException("Tải bộ cài lỗi (HTTP " + res.statusCode() + ").");
            if (r.size() > 0 && Files.size(part) != r.size()) throw new IllegalStateException("Bộ cài tải về thiếu dữ liệu (" + Files.size(part) + "/" + r.size() + " byte).");
            if (!r.sha256().isBlank() && !r.sha256().equalsIgnoreCase(sha256(part))) throw new IllegalStateException("Bộ cài tải về sai mã SHA-256 — không cài.");
            Files.move(part, setup, StandardCopyOption.REPLACE_EXISTING);
        }
        // dọn bộ cài cũ đã dùng
        try (var ls = Files.list(dir)) {
            for (Path f : ls.filter(f -> !f.equals(setup)).toList()) Files.deleteIfExists(f);
        } catch (Exception ignored) {
        }
        installer = new ProcessBuilder(command(setup, Paths2.home())).directory(dir.toFile()).start();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("ok", true);
        m.put("version", r.tag());
        m.put("message", "Đang cài bản " + r.tag() + " — app sẽ tự tắt rồi mở lại trong khoảng 1 phút.");
        return m;
    }

    /** cùng điều kiện với FolderProblem trong packaging/pam-studio.iss: bộ cài chạy im lặng thì người dùng không thấy lời từ chối của nó */
    static boolean refusedFolder(Path home) { return home.toString().contains(") ") || home.toString().contains("),"); }

    private static volatile Process installer;

    /** mọi tiến trình con của app trừ bộ cài đang chạy: app tắt giữa lúc cập nhật mà tắt luôn bộ cài thì bản cài dở dang */
    static List<ProcessHandle> childrenExceptInstaller() {
        Process p = installer;
        Set<ProcessHandle> keep = new HashSet<>();
        if (p != null) { keep.add(p.toHandle()); p.descendants().forEach(keep::add); }
        return ProcessHandle.current().descendants().filter(h -> !keep.contains(h)).toList();
    }

    /** lệnh cài im lặng vào đúng thư mục app; /RELAUNCH: bộ cài mở lại app sau khi cài (packaging/pam-studio.iss) */
    static List<String> command(Path setup, Path home) {
        return List.of(setup.toString(), "/VERYSILENT", "/SUPPRESSMSGBOXES", "/NORESTART", "/DIR=" + home.toAbsolutePath(), "/RELAUNCH");
    }

    static String sha256(Path f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = Files.newInputStream(f)) {
            byte[] buf = new byte[1 << 16];
            for (int n; (n = in.read(buf)) > 0; ) md.update(buf, 0, n);
        }
        return HexFormat.of().formatHex(md.digest());
    }
}
