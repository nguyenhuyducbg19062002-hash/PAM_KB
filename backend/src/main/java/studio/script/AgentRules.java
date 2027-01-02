package studio.script;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * Claude làm việc trong engine được chạy lệnh nào và ghi vào đâu. Một chỗ cho cả hai cách gọi: Claude Code (luật quyền, {@link #allowed()} /
 * {@link #disallowed()}) và API key (AgentTools hỏi {@link #mayRun} / {@link #mayWrite}).
 * Nhân Omni tự nạp file plan và spec dạng .mjs do Claude viết: NodeGuard chỉ cho chúng chạy như dữ liệu.
 */
final class AgentRules {
    /** các script kiểm / in / lập danh sách việc mà engine và lời dặn của app bảo Claude chạy — không có script giao file, đổi tên, ghi ra nơi tùy ý */
    static final List<String> OMNI_SCRIPTS = List.of("check-specs", "build-full-video-prompts", "build-input", "_show-full", "_show-seg", "_list-segments",
            "voice-tags", "segment-summaries", "plan-status", "spec-worklist", "pipeline", "parse-source", "extract-locations", "distinct", "audit-performance");
    /** không có --check thì nó xóa video-full/ rồi mở tiến trình con: việc của app */
    private static final String FULL_BUILD = "build-full-video-prompts";
    private static final List<String> OMNI_SPECS = List.of("tools/spec-characters.mjs", "tools/spec-locations.mjs", "tools/spec-props.mjs");
    private static final List<String> SEEDANCE_STEPS = List.of("run", "overview");

    /** nơi các script trên ghi kết quả */
    private static final List<String> RESULTS = List.of("source", "planning", "video-full", "assets", "pipeline-state.json");

    private final Path root;
    private final String film;
    /** thư mục làm việc của Claude, tính từ root: production-<phim>, bản sao riêng của worker, hoặc films/<phim> */
    private final String workspace;
    private final boolean copy, seedance;

    AgentRules(Path root, String film, String writePrefix) {
        this.root = root.toAbsolutePath().normalize();
        this.film = film;
        this.copy = writePrefix != null && !writePrefix.isBlank();
        this.seedance = Seedance.engineOk(root);
        this.workspace = copy ? writePrefix : "production-" + film;
    }

    // ------------------------------------------------------------------ Claude Code

    List<String> allowed() {
        List<String> r = new ArrayList<>(List.of("Read", "Glob", "Grep", "Bash(cd:*)", "Bash(pwd)", "Bash(ls:*)", "Bash(head:*)", "Bash(tail:*)", "Bash(cat:*)", "Bash(cut:*)", "Bash(wc:*)", "Bash(grep:*)"));
        for (String c : commands()) r.add("Bash(" + c + ":*)");
        if (seedance) r.add(edit(workspace + "/**"));
        else {
            r.add(edit(workspace + "/source/**"));
            r.add(edit(workspace + "/planning/**"));
            for (String f : OMNI_SPECS) r.add(edit(workspace + "/" + f));
            if (!copy) r.add(edit("input-" + film + "/**"));
        }
        return r;
    }

    List<String> disallowed() {
        List<String> r = new ArrayList<>(List.of("Bash(*run-pipeline*)", "Bash(node -e:*)", "Bash(node --eval:*)", "Bash(node -p:*)", "Bash(node --print:*)",
                "Bash(git diff *--output*)")); // git diff ghi được file qua --output
        for (String d : List.of("input-" + film + "/original", "production", "production-template", "examples", "output", "inbox")) r.add(edit(d + "/**"));
        r.addAll(SECRETS.stream().map(p -> "Read(" + rule(p) + ")").toList());
        if (seedance) {
            for (String d : List.of("films/" + film + "/input", "src", "tools", "config")) r.add(edit(d + "/**"));
            for (String x : List.of("mjs", "js", "cjs")) r.add(edit(workspace + "/**/*." + x));
        } else {
            // không tự đặt script trùng tên ở thư mục ghi được rồi chạy từ đó
            for (String d : List.of(workspace + "/source", workspace + "/planning", "input-" + film)) r.add(edit(d + "/**/tools/**"));
        }
        return r;
    }

    /** đầu các lệnh node được chạy (phần sau là tham số) */
    private List<String> commands() {
        List<String> r = new ArrayList<>();
        if (seedance) {
            for (String s : SEEDANCE_STEPS) r.add("node src/cli.mjs " + s + " " + workspace);
            return r;
        }
        String abs = root.resolve(workspace).toString().replace('\\', '/');
        for (String s : OMNI_SCRIPTS) {
            String f = "tools/" + s + ".mjs";
            String must = s.equals(FULL_BUILD) ? " --check" : "";
            for (String c : List.of(f, workspace + "/" + f, abs + "/" + f, "\"" + abs + "/" + f + "\"")) r.add("node " + c + must);
        }
        return r;
    }

    /** nói trước để Claude khỏi mất lượt thử lệnh bị chặn */
    String note() {
        return "\n\nShell limits set by the app: the only node commands that run are " + (seedance
                ? "`node src/cli.mjs run " + workspace + " …` and `node src/cli.mjs overview " + workspace + "` from the engine root."
                : "`node tools/<name>.mjs …` inside " + workspace + " with <name> one of: " + String.join(", ", OMNI_SCRIPTS) + ". build-full-video-prompts only with --check: the app runs the full build.")
                + " Anything else (other scripts, node -e, python, writing outside your workspace's "
                + (seedance ? "files" : "source/, planning/ and the three tools/spec-*.mjs files") + ") is refused: do not retry it another way."
                + " Write one plain command at a time: a command with a loop, a shell variable or $? is refused; the exit code is reported to you anyway."
                + (seedance ? "" : " The .mjs files you write (plans, tools/spec-*.mjs) are loaded as pure data: literals, arrays, objects, template strings, consts, "
                + "and the template's own helper arrows; no import, no property access, no method or global calls.");
    }

    /** Luật Edit(...) dạng đường dẫn tuyệt đối của Claude Code: "//" + đường dẫn POSIX (D:\Dev\x → //d/Dev/x). */
    private String edit(String rel) { return "Edit(" + rule(root + "/" + rel) + ")"; }

    private static String rule(String path) {
        String p = path.replace('\\', '/');
        if (p.length() > 1 && p.charAt(1) == ':') p = "/" + Character.toLowerCase(p.charAt(0)) + p.substring(2);
        return "/" + p;
    }

    /** không việc nào của engine cần đọc: dữ liệu app (API key trong settings.json), khóa đăng nhập app, khóa đăng nhập Claude */
    private static final List<String> SECRETS = List.of(Paths2.data().toAbsolutePath().normalize() + "/**", LicenseClient.defaultStore("pam").getParent() + "/**",
            System.getProperty("user.home") + "/.claude/.credentials.json", System.getProperty("user.home") + "/.claude.json");

    /** rào của chính Node cho lệnh Claude gọi: tham số nào của script cũng không đọc ngoài engine, không ghi ra ngoài các thư mục kết quả được (nhất là tools/) */
    String nodeOptions() {
        Path ws = root.resolve(workspace);
        return NodeGuard.confined(root, seedance ? List.of(ws) : RESULTS.stream().map(ws::resolve).toList());
    }

    // ------------------------------------------------------------------ API key

    boolean mayRun(Path cwd, List<String> args) {
        Path script = cwd.resolve(args.get(0)).toAbsolutePath().normalize();
        if (seedance)
            return script.equals(root.resolve("src/cli.mjs")) && args.size() >= 3 && SEEDANCE_STEPS.contains(args.get(1))
                    && cwd.resolve(args.get(2)).toAbsolutePath().normalize().equals(root.resolve(workspace).normalize());
        return OMNI_SCRIPTS.stream().anyMatch(s -> script.equals(root.resolve(workspace).resolve("tools/" + s + ".mjs").normalize())
                && (!s.equals(FULL_BUILD) || args.size() > 1 && args.get(1).equals("--check")));
    }

    boolean mayWrite(Path file) {
        Path f = file.toAbsolutePath().normalize(), ws = root.resolve(workspace).normalize();
        if (seedance) return f.startsWith(ws) && !f.startsWith(ws.resolve("input")) && !f.toString().toLowerCase().matches(".*\\.[mc]?js");
        return f.startsWith(ws.resolve("source")) || f.startsWith(ws.resolve("planning")) || OMNI_SPECS.stream().anyMatch(s -> f.equals(ws.resolve(s).normalize()))
                || !copy && f.startsWith(root.resolve("input-" + film)) && !f.startsWith(root.resolve("input-" + film + "/original"));
    }
}
