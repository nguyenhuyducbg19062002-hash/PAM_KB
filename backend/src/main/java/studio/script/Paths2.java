package studio.script;

import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Thư mục gốc của app: chứa data/, engines/ (bộ Writer Pipeline + Omni-Flash-Pipeline tích hợp sẵn) và tools/ (node, python).
 * Thứ tự: -Dstudio.home → thư mục của file .exe (jpackage) → thư mục cha của app/script-studio.jar → thư mục đang chạy
 * (chạy từ backend/ bằng mvnw thì lấy thư mục cha). Nhờ vậy bản đóng gói giải nén ở đâu cũng chạy, không gắn cứng đường dẫn máy build.
 */
public final class Paths2 {
    private Paths2() {}

    private static volatile Path cached;

    public static Path home() {
        if (cached != null) return cached;
        Path h = detect();
        cached = h;
        return h;
    }

    private static Path detect() {
        String prop = System.getProperty("studio.home");
        if (prop != null && !prop.isBlank() && Files.isDirectory(Path.of(prop))) return Path.of(prop).toAbsolutePath().normalize();
        // jpackage đặt jpackage.app-path = đường dẫn tới "Script Studio.exe"
        String exe = System.getProperty("jpackage.app-path");
        if (exe != null && !exe.isBlank()) {
            Path d = Path.of(exe).toAbsolutePath().getParent();
            if (d != null && Files.isDirectory(d)) return d.normalize();
        }
        // chạy bằng java -jar <gốc>/app/script-studio.jar (launcher .bat trong bản đóng gói)
        try {
            // java -jar x.jar → java.class.path = x.jar (vị trí lớp trong fat jar của Spring Boot là jar:…!/, không dùng được)
            Path jar = Path.of(System.getProperty("java.class.path", "").split(java.io.File.pathSeparator)[0]).toAbsolutePath();
            if (Files.isRegularFile(jar) && jar.getParent() != null && jar.getParent().getFileName() != null
                    && jar.getParent().getFileName().toString().equalsIgnoreCase("app")) {
                Path d = jar.getParent().getParent();
                if (Files.isDirectory(d.resolve("engines")) || Files.isDirectory(d.resolve("runtime"))) return d.normalize();
            }
        } catch (Exception ignored) {
        }
        Path cwd = Path.of("").toAbsolutePath();
        if (cwd.getFileName() != null && cwd.getFileName().toString().equalsIgnoreCase("backend")) return cwd.getParent();
        return cwd;
    }

    public static Path data() {
        Path d = home().resolve("data");
        try { Files.createDirectories(d); } catch (Exception ignored) {}
        return d;
    }

    /** engines/<name> trong thư mục app (bản tích hợp sẵn) */
    public static Path engine(String name) { return home().resolve("engines").resolve(name); }

    /** tools/<rel> trong thư mục app (node, python đi kèm) */
    public static Path tool(String rel) { return home().resolve("tools").resolve(rel); }
}
