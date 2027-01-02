package studio.script;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.List;
import java.util.Set;
import java.util.concurrent.TimeUnit;

/**
 * PATH đầy đủ cho các tiến trình con (node, python, claude). App mở từ shortcut nhận môi trường của Explorer,
 * có thể là bản cũ (vd. cài Node sau khi đăng nhập) — nên ghép thêm PATH hiện hành trong registry (Machine + User).
 */
public final class Env {
    private Env() {}

    private static volatile String cached;
    private static volatile long cachedAt;

    public static synchronized String path() {
        if (cached != null && System.currentTimeMillis() - cachedAt < 60_000) return cached;
        Set<String> parts = new LinkedHashSet<>();
        // node / python đi kèm bản đóng gói (tools/) đứng trước, để máy người nhận không cần cài
        for (String t : new String[]{"node", "python"}) {
            Path d = Paths2.tool(t);
            if (Files.isDirectory(d)) add(parts, d.toAbsolutePath().toString());
        }
        add(parts, System.getenv().getOrDefault("PATH", ""));
        add(parts, registryPath());
        cached = String.join(";", parts);
        cachedAt = System.currentTimeMillis();
        return cached;
    }

    /** Đặt PATH đầy đủ cho một ProcessBuilder. */
    public static void apply(Map<String, String> env) {
        env.keySet().removeIf(k -> k.equalsIgnoreCase("PATH"));
        env.put("Path", path());
        // Omni-Flash-Pipeline gọi python theo biến PYTHON (mặc định "python") để xuất file .xlsx bằng openpyxl
        Path py = Paths2.tool("python/python.exe");
        if (Files.isRegularFile(py)) {
            env.keySet().removeIf(k -> k.equalsIgnoreCase("PYTHON"));
            env.put("PYTHON", py.toAbsolutePath().toString());
        }
        Path bash = gitBash();
        if (bash != null) env.put("CLAUDE_CODE_GIT_BASH_PATH", bash.toString());
        env.put("PYTHONIOENCODING", "utf-8");
        env.put("NODE_OPTIONS", NodeGuard.options());
    }

    /** bash.exe của Git for Windows mà Claude Code cần; null = máy chưa có */
    static Path gitBash() {
        path(); // đọc registry
        List<Path> folders = new java.util.ArrayList<>(registryGit);
        for (String v : List.of("ProgramFiles", "ProgramFiles(x86)")) if (System.getenv(v) != null) folders.add(Path.of(System.getenv(v), "Git"));
        if (System.getenv("LOCALAPPDATA") != null) folders.add(Path.of(System.getenv("LOCALAPPDATA"), "Programs", "Git"));
        return gitBash(System.getenv("CLAUDE_CODE_GIT_BASH_PATH"), which("git.exe"), folders);
    }

    static Path gitBash(String set, Path git, List<Path> folders) {
        List<Path> c = new java.util.ArrayList<>();
        try {
            if (set != null && !set.isBlank()) c.add(Path.of(set.replace("\"", "").strip()));
        } catch (java.nio.file.InvalidPathException ignored) { // biến môi trường gõ sai: tìm ở các chỗ còn lại
        }
        for (Path p = git == null ? null : git.getParent(); p != null && c.size() < 5; p = p.getParent()) c.add(p.resolve("bin").resolve("bash.exe")); // cmd\git.exe, bin\git.exe, mingw64\bin\git.exe
        for (Path f : folders) c.add(f.resolve("bin").resolve("bash.exe"));
        return c.stream().filter(Files::isRegularFile).findFirst().orElse(null);
    }

    /** Python sẽ dùng: bản đi kèm nếu có, không thì python trong PATH ("" nếu không thấy). */
    public static String python() {
        Path py = Paths2.tool("python/python.exe");
        if (Files.isRegularFile(py)) return py.toAbsolutePath().toString();
        Path p = which("python.exe");
        return p == null ? "" : p.toString();
    }

    /**
     * Lệnh đưa cho ProcessBuilder sao cho chương trình con nhận đúng từng chữ. Java trên Windows chỉ bọc nháy khi có dấu cách, không thoát dấu nháy nằm trong tham số,
     * nên ở đây tự ghi theo quy tắc tham số của Windows: dấu \ đứng ngay trước nháy (hay cuối tham số) thì gấp đôi, nháy thành \". Tham số đã bọc nháy thì Java để nguyên.
     * File .cmd / .bat bị từ chối: cmd.exe đọc tham số theo quy tắc khác, chữ trong tham số thành lệnh được.
     */
    static List<String> args(List<String> cmd) {
        if (!System.getProperty("os.name", "").startsWith("Windows")) return cmd;
        String program = cmd.get(0).toLowerCase().replaceAll("[. ]+$", "");
        if (program.endsWith(".cmd") || program.endsWith(".bat")) throw new IllegalArgumentException("Không chạy file .cmd / .bat: " + cmd.get(0));
        List<String> r = new java.util.ArrayList<>(List.of(cmd.get(0)));
        for (String a : cmd.subList(1, cmd.size()))
            r.add(a.isEmpty() || a.matches("(?s).*[\\s\"].*") ? '"' + a.replaceAll("(\\\\*)\"", "$1$1\\\\\"").replaceAll("(\\\\+)\\z", "$1$1") + '"' : a);
        return r;
    }

    /** Tìm một file chạy (vd. node.exe) trong PATH đầy đủ. */
    public static Path which(String exe) {
        for (String dir : path().split(";")) {
            if (dir.isBlank()) continue;
            try {
                Path p = Path.of(dir.trim().replace("\"", "")).resolve(exe);
                if (Files.isRegularFile(p)) return p;
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    private static void add(Set<String> parts, String path) {
        if (path == null) return;
        for (String s : path.split(";")) {
            String t = s.trim();
            if (!t.isEmpty() && parts.stream().noneMatch(x -> x.equalsIgnoreCase(t))) parts.add(t);
        }
    }

    record Registry(String path, List<Path> git) {}

    /** dòng đầu là PATH, các dòng sau là thư mục cài Git */
    static Registry registry(String out) {
        String[] l = out.strip().split("\\R");
        List<Path> git = new java.util.ArrayList<>();
        for (int i = 1; i < l.length; i++) {
            try { if (!l[i].isBlank()) git.add(Path.of(l[i].strip())); } catch (java.nio.file.InvalidPathException ignored) { }
        }
        return new Registry(l[0], git);
    }

    private static volatile List<Path> registryGit = List.of();

    /** Đọc PATH Machine + User và chỗ cài Git từ registry (qua PowerShell, xuất UTF-8 để giữ đúng đường dẫn có dấu tiếng Việt). */
    private static String registryPath() {
        try {
            Process p = new ProcessBuilder("powershell", "-NoProfile", "-NonInteractive", "-Command",
                    "[Console]::OutputEncoding=[Text.Encoding]::UTF8; "
                            + "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User'); "
                            + "foreach ($k in 'HKCU:\\SOFTWARE\\GitForWindows','HKLM:\\SOFTWARE\\GitForWindows','HKLM:\\SOFTWARE\\WOW6432Node\\GitForWindows') { (Get-ItemProperty $k -ErrorAction SilentlyContinue).InstallPath }")
                    .redirectErrorStream(true).start();
            p.getOutputStream().close();
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            try (InputStream is = p.getInputStream()) { is.transferTo(buf); }
            if (!p.waitFor(15, TimeUnit.SECONDS)) {
                p.destroyForcibly();
                return "";
            }
            Registry r = registry(buf.toString(StandardCharsets.UTF_8));
            registryGit = r.git();
            return r.path();
        } catch (Exception e) {
            return "";
        }
    }
}
