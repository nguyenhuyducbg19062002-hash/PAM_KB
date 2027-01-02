package studio.script;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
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
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApiGateTest {
    @LocalServerPort int port;
    @MockBean LicenseService license;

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

    @Test
    void licensedAppWorks() throws Exception {
        when(license.allowedCached()).thenReturn(true);
        assertEquals(200, get("/api/projects"));
        assertEquals(200, get("/%61pi/projects"));
    }
}
