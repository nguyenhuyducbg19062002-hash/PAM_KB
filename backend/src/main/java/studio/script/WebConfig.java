package studio.script;

import jakarta.servlet.Filter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Set;

/**
 * Trang chính (index.html) không được trình duyệt lưu đệm: cửa sổ app (Edge --app) từng giữ giao diện CŨ sau khi app được cập nhật,
 * vì index.html không có Cache-Control nên trình duyệt tự đoán "còn mới". File trong assets/ có tên băm theo mỗi lần build nên
 * vẫn được lưu đệm lâu dài.
 */
@Configuration
public class WebConfig {
    /** Chỉ những đường dẫn này mở khi chưa đăng nhập (màn đăng nhập, cửa sổ app còn sống, cập nhật). Không có trong danh sách = đóng. */
    private static final Set<String> OPEN = Set.of("/", "/index.html", "/favicon.ico", "/favicon.png", "/logo.svg",
            "/api/license/status", "/api/license/login", "/api/license/change-password", "/api/license/logout",
            "/api/ping", "/api/bye", "/api/quit", "/api/update", "/api/update/install");

    /** So đường dẫn máy chủ đã chuẩn hóa; đường dẫn viết khác dạng chuẩn (mã hóa, "..", ";") thì không bao giờ được mở. */
    static boolean openPath(HttpServletRequest r) {
        String p = r.getServletPath() + (r.getPathInfo() == null ? "" : r.getPathInfo());
        return p.equals(r.getRequestURI()) && (OPEN.contains(p) || p.startsWith("/assets/"));
    }

    /** Chặn mọi đường dẫn ngoài danh sách mở khi chưa có quyền dùng app (chưa đăng nhập / bị khóa / gỡ máy / bỏ quyền). */
    @Bean
    public Filter licenseGate(LicenseService license) {
        return (req, res, chain) -> {
            if (req instanceof HttpServletRequest r && res instanceof HttpServletResponse w && !openPath(r) && !license.allowedCached()) {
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
