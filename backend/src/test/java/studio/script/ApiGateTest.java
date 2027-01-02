package studio.script;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

/** Cổng của app chạy trên Tomcat thật (chuẩn hóa đường dẫn là việc của Tomcat, giả lập thì không thấy). Gửi bằng socket để đặt Host / đường dẫn tùy ý. */
@ExtendWith(TempHome.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApiGateTest {
    @LocalServerPort int port;
    @MockBean LicenseService license;
    @org.springframework.beans.factory.annotation.Autowired ProjectStore store;

    @BeforeEach
    void locked() { when(license.allowedCached()).thenReturn(false); }

    private int send(String method, String path, String host, String... headers) throws Exception {
        try (Socket s = new Socket("127.0.0.1", port)) {
            s.setSoTimeout(15_000);
            StringBuilder b = new StringBuilder(method + " " + path + " HTTP/1.1\r\nHost: " + host + "\r\nConnection: close\r\nContent-Length: 0\r\n");
            for (String h : headers) b.append(h).append("\r\n");
            s.getOutputStream().write(b.append("\r\n").toString().getBytes(StandardCharsets.ISO_8859_1));
            String first = new String(s.getInputStream().readAllBytes(), StandardCharsets.UTF_8).split("\r\n", 2)[0];
            return Integer.parseInt(first.split(" ")[1]);
        }
    }

    private int get(String path, String... headers) throws Exception { return send("GET", path, "localhost:" + port, headers); }

    @Test
    void lockedAppAnswersNoApiHoweverThePathIsWritten() throws Exception {
        for (String p : List.of("/api/projects", "/%61pi/projects", "/a%70i/settings", "/api;a=1/projects", "/%61pi;x/settings", "//api/projects", "/./api/projects",
                "/assets/../api/projects", "/assets/..;/api/projects", "/api/license/../projects", "/api/license/..;a/projects", "/api/licensex", "/api/updatex",
                "/api", "/api/", "/khong-co", "/error", "/actuator")) {
            int c = get(p);
            assertTrue(c == 403 || c == 400, p + " → " + c);
        }
    }

    @Test
    void loginScreenStillLoadsWhenLocked() throws Exception {
        for (String p : List.of("/api/ping", "/api/license/status")) assertEquals(200, get(p), p);
        // file giao diện có thể chưa build lúc chạy test: chỉ cần không bị cổng chặn
        try (var ls = Files.list(Path.of("../frontend/public"))) {
            for (Path f : ls.toList()) assertNotEquals(403, get("/" + f.getFileName()), f.toString());
        }
        for (String p : List.of("/", "/index.html", "/assets/index-abc.js")) assertNotEquals(403, get(p), p);
    }

    /** chữ đang gõ lúc bị khóa vẫn ghi được, nhưng đọc lại thì phải đăng nhập */
    @Test
    void draftsCanBeWrittenButNotReadWhileLocked() throws Exception {
        String me = "localhost:" + port;
        assertNotEquals(403, send("PUT", "/api/drafts", me));
        assertEquals(403, send("GET", "/api/drafts?project=", me));
        assertEquals(403, send("DELETE", "/api/drafts?project=&key=rules&at=1", me), "đang khóa: nháp chỉ được ghi thêm");
    }

    /** đang khóa: không dò được máy này có dự án nào, dự án nào có nháp */
    @Test
    void lockedDraftAnswersDoNotTellWhichProjectsExist() throws Exception {
        String id = store.create("Khóa " + System.nanoTime()).id;
        for (int i = 1; i <= 2; i++) {
            String[] got = new String[2];
            for (int k = 0; k < 2; k++) {
                var c = (java.net.HttpURLConnection) new java.net.URL("http://localhost:" + port + "/api/drafts").openConnection();
                c.setRequestMethod("PUT");
                c.setDoOutput(true);
                c.setRequestProperty("Content-Type", "application/json");
                c.getOutputStream().write(("{\"project\":\"" + (k == 0 ? id : "khong-co") + "\",\"key\":\"idea\",\"text\":\"x" + i + "\",\"at\":" + i + ",\"tab\":\"t" + i + "\"}").getBytes(StandardCharsets.UTF_8));
                got[k] = c.getResponseCode() + new String(c.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            }
            assertEquals(got[1], got[0]);
        }
    }

    @Test
    void licensedAppWorks() throws Exception {
        when(license.allowedCached()).thenReturn(true);
        assertEquals(200, get("/api/projects"));
        assertEquals(200, get("/%61pi/projects"));
    }

    @Test
    void onlyTheAppItselfMayCall() throws Exception {
        when(license.allowedCached()).thenReturn(true);
        String me = "localhost:" + port;
        // tên máy khác trỏ về máy này, cổng khác, thiếu cổng
        for (String h : List.of("evil.example", "evil.example:" + port, "localhost.evil.example:" + port, "localhost:" + (port + 1), "localhost", "127.0.0.2:" + port, ""))
            for (String p : List.of("/api/projects", "/api/ping", "/")) assertTrue(List.of(400, 403).contains(send("GET", p, h)), h + p);
        // trang khác gửi lệnh vào app
        for (String o : List.of("https://evil.example", "null", "http://localhost:" + (port + 1), "https://" + me, "http://" + me + ".evil.example", "http://evil.example:" + port)) {
            assertEquals(403, send("POST", "/api/quit", me, "Origin: " + o), o);
            assertEquals(403, send("GET", "/api/projects", me, "Origin: " + o), o);
        }
        for (String site : List.of("cross-site", "same-site")) assertEquals(403, send("POST", "/api/bye", me, "Sec-Fetch-Site: " + site), site);
    }

    @Test
    void theAppWindowAndTheLauncherStillCall() throws Exception {
        when(license.allowedCached()).thenReturn(true);
        for (String h : List.of("localhost:" + port, "127.0.0.1:" + port, "LOCALHOST:" + port, "[::1]:" + port)) {
            assertEquals(200, send("GET", "/api/projects", h), h);           // launcher / Cap-nhat-app.bat: không có Origin
            assertEquals(200, send("POST", "/api/bye", h, "Origin: http://" + h.toLowerCase(), "Sec-Fetch-Site: same-origin"), h);
        }
        assertEquals(200, get("/api/projects", "Sec-Fetch-Site: none"));
        // mở trang chính từ một liên kết ở nơi khác thì được (chỉ là giao diện), gọi /api từ đó thì không
        assertNotEquals(403, get("/", "Sec-Fetch-Site: cross-site", "Sec-Fetch-Mode: navigate"));
    }
}
