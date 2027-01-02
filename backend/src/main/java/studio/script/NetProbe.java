package studio.script;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.function.BooleanSupplier;

/**
 * Máy có mạng không: hỏi vài điểm không liên quan tới máy chủ quản lý, một điểm trả lời là có mạng. Không gửi gì về người dùng hay app.
 * Điểm https: nhận được câu trả lời nào cũng tính (chứng chỉ đúng nên không phải trang chặn của Wi-Fi). Điểm http: phải đúng nội dung —
 * dành cho mạng công ty soi https bằng chứng chỉ riêng mà Java không biết.
 */
final class NetProbe implements BooleanSupplier {
    private static final List<String> POINTS = List.of("https://www.gstatic.com/generate_204", "https://one.one.one.one/cdn-cgi/trace", "https://api.github.com/zen");
    private static final String PLAIN = "http://www.msftconnecttest.com/connecttest.txt", PLAIN_BODY = "Microsoft Connect Test";
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();

    @Override
    public boolean getAsBoolean() {
        for (String u : POINTS) if (ask(u) != null) return true;
        String t = ask(PLAIN);
        return t != null && t.contains(PLAIN_BODY);
    }

    private String ask(String url) {
        try {
            return http.send(HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(5)).GET().build(), HttpResponse.BodyHandlers.ofString()).body();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        } catch (Exception e) {
            return null;
        }
    }
}
