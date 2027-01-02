package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

/** Máy chủ quản lý giả chạy trên máy (không bao giờ gọi máy chủ thật từ test): đổi {@link #mode} để dựng từng tình huống. Mật khẩu đúng là "dung". */
final class FakeLicenseServer implements AutoCloseable {
    enum Mode { OK, DISABLED, /** từ chối kèm code app chưa biết */ ODD_CODE, HTML_200, HTML_403, ERROR_500, WRONG_KEY, /** không trả lời gì, như mất mạng */ DOWN }

    private static final ObjectMapper JSON = new ObjectMapper();
    volatile Mode mode = Mode.OK;
    volatile long leaseMs = 3 * 24 * 3600_000L;
    volatile boolean mustChange;
    /** chạy khi máy chủ nhận lời báo đăng xuất */
    volatile Runnable onLogout = () -> { };
    final AtomicInteger checks = new AtomicInteger();
    private final KeyPair keys, other;
    private final HttpServer http;

    FakeLicenseServer() throws Exception { this(0); }

    FakeLicenseServer(int port) throws Exception {
        keys = KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
        other = KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
        http = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        http.createContext("/api/client/", x -> {
            try (x) {
                if (mode == Mode.DOWN) return;
                JsonNode b = JSON.readTree(x.getRequestBody().readAllBytes());
                String op = x.getRequestURI().getPath().replaceAll(".*/", "");
                if (op.equals("check")) checks.incrementAndGet();
                if (op.equals("logout")) onLogout.run();
                Map<String, Object> out = new LinkedHashMap<>();
                int code = 200;
                switch (op.equals("logout") ? Mode.OK : mode) {
                    case HTML_200 -> { reply(x, 200, "<html>Trang thông báo của nhà mạng</html>"); return; }
                    case HTML_403 -> { reply(x, 403, "<html>Forbidden</html>"); return; }
                    case ERROR_500 -> { reply(x, 500, "{\"ok\":false}"); return; }
                    case ODD_CODE -> { code = 403; out.put("ok", false); out.put("code", "RATE_LIMIT"); out.put("error", "x"); }
                    case DISABLED -> { code = 403; out.put("ok", false); out.put("code", "DISABLED"); out.put("error", "Tài khoản đã bị khóa. Liên hệ admin."); }
                    default -> {
                        if (op.equals("login") && !"dung".equals(b.path("password").asText())) {
                            code = 401; out.put("ok", false); out.put("code", "BAD_LOGIN"); out.put("error", "Sai tên đăng nhập hoặc mật khẩu.");
                        } else if (op.equals("login") && mustChange) {
                            out.put("ok", true); out.put("mustChange", true); out.put("message", "Mật khẩu này là tạm thời.");
                        } else {
                            out.put("ok", true);
                            out.put("token", "khoa-gia");
                            out.put("lease", lease(b.path("machineId").asText(), mode == Mode.WRONG_KEY ? other : keys));
                        }
                    }
                }
                reply(x, code, JSON.writeValueAsString(out));
            } catch (Exception e) {
                throw new java.io.IOException(e);
            }
        });
        http.start();
    }

    private static void reply(com.sun.net.httpserver.HttpExchange x, int code, String body) throws java.io.IOException {
        byte[] b = body.getBytes(StandardCharsets.UTF_8);
        x.sendResponseHeaders(code, b.length);
        x.getResponseBody().write(b);
    }

    private Map<String, Object> lease(String mid, KeyPair by) throws Exception {
        long now = System.currentTimeMillis();
        String payload = Base64.getUrlEncoder().withoutPadding().encodeToString(JSON.writeValueAsBytes(Map.of("v", 1, "user", "thu", "name", "Người thử",
                "role", "user", "app", "pam", "apps", List.of("pam"), "mid", mid, "iat", now, "exp", now + leaseMs)).clone());
        Signature s = Signature.getInstance("Ed25519");
        s.initSign(by.getPrivate());
        s.update(payload.getBytes(StandardCharsets.US_ASCII));
        return Map.of("payload", payload, "sig", Base64.getEncoder().encodeToString(s.sign()));
    }

    String url() { return "http://127.0.0.1:" + http.getAddress().getPort(); }

    String publicKey() { return Base64.getEncoder().encodeToString(keys.getPublic().getEncoded()); }

    @Override
    public void close() { http.stop(0); }
}
