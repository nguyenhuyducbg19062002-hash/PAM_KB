package studio.script;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Rào cho mọi lệnh node chạy trong engine, đặt qua biến NODE_OPTIONS nên tiến trình node con cũng nhận (engine giữ nguyên bản gốc).
 * - Luôn có: resources/node-guard/guard.mjs — file .mjs do Claude viết chỉ được nạp như dữ liệu.
 * - Lệnh do Claude gọi có thêm --permission của Node: chỉ đọc trong engine, chỉ ghi các thư mục kết quả được kê, không mở tiến trình khác.
 */
final class NodeGuard {
    private NodeGuard() {}

    private static volatile Path ready;

    private static Path dir() {
        Path d = Paths2.data().resolve("node-guard").toAbsolutePath().normalize();
        if (d.equals(ready)) return d;
        synchronized (NodeGuard.class) {
            try {
                Files.createDirectories(d);
                for (String f : new String[]{"babel-parser.cjs", "guard.mjs"}) try (InputStream in = NodeGuard.class.getResourceAsStream("/node-guard/" + f)) {
                    byte[] b = in.readAllBytes();
                    if (!Files.isRegularFile(d.resolve(f)) || !java.util.Arrays.equals(b, Files.readAllBytes(d.resolve(f)))) Files.write(d.resolve(f), b);
                }
            } catch (IOException e) {
                throw new UncheckedIOException("Không ghi được phần kiểm file của Claude vào " + d, e);
            }
            ready = d;
            return d;
        }
    }

    /** cho lệnh app tự gọi (run-pipeline cần mở node / python con) */
    static String options() { return "--import=" + dir().resolve("guard.mjs").toUri().toASCIIString(); }

    /** cho lệnh Claude gọi */
    static String confined(Path root, java.util.List<Path> writable) {
        StringBuilder s = new StringBuilder("--permission " + quoted("--allow-fs-read", root) + quoted("--allow-fs-read", dir()));
        // kê cả thư mục lẫn "/*": thư mục chưa có thì Node không tự hiểu là thư mục
        for (Path w : writable) s.append(quoted("--allow-fs-write", w)).append(quoted("--allow-fs-write", w + "/*"));
        return s + options() + "?root=" + java.net.URLEncoder.encode(root.toString(), java.nio.charset.StandardCharsets.UTF_8);
    }

    private static String quoted(String flag, Object p) { return flag + "=\"" + p.toString().replace('\\', '/') + "\" "; }
}
