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
