package studio.script;

import jakarta.servlet.Filter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Trang chính (index.html) không được trình duyệt lưu đệm: cửa sổ app (Edge --app) từng giữ giao diện CŨ sau khi app được cập nhật,
 * vì index.html không có Cache-Control nên trình duyệt tự đoán "còn mới". File trong assets/ có tên băm theo mỗi lần build nên
 * vẫn được lưu đệm lâu dài.
 */
@Configuration
public class WebConfig {
    /** Luôn cho qua kể cả khi chưa đăng nhập: để màn đăng nhập hoạt động và cửa sổ app sống / cập nhật được. */
    private static boolean openPath(String p) {
        if (!p.startsWith("/api/")) return true;                 // index.html, assets… → tải màn đăng nhập
        return p.startsWith("/api/license/") || p.equals("/api/ping") || p.equals("/api/bye")
                || p.equals("/api/quit") || p.startsWith("/api/update");
    }

    /** Chặn mọi /api/** khi chưa có quyền dùng app (chưa đăng nhập / bị khóa / gỡ máy / bỏ quyền). */
    @Bean
    public Filter licenseGate(LicenseService license) {
        return (req, res, chain) -> {
            if (req instanceof HttpServletRequest r && res instanceof HttpServletResponse w && !openPath(r.getRequestURI()) && !license.allowedCached()) {
                w.setStatus(403);
                w.setContentType("application/json; charset=utf-8");
                w.getWriter().write("{\"ok\":false,\"code\":\"NEED_LICENSE\",\"error\":\"Cần đăng nhập tài khoản được cấp để dùng app.\"}");
                return;
            }
            chain.doFilter(req, res);
        };
    }

    @Bean
    public Filter noCacheIndex() {
        return (req, res, chain) -> {
            if (req instanceof HttpServletRequest r && res instanceof HttpServletResponse w) {
                String p = r.getRequestURI();
                if (p.equals("/") || p.endsWith(".html")) {
                    w.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
                    w.setHeader("Pragma", "no-cache");
                    w.setDateHeader("Expires", 0);
                } else if (p.startsWith("/assets/")) {
                    w.setHeader("Cache-Control", "public, max-age=31536000, immutable");
                }
            }
            chain.doFilter(req, res);
        };
    }
}
