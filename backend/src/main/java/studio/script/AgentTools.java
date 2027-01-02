package studio.script;

import com.anthropic.core.JsonValue;
import com.anthropic.models.messages.Tool;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.FileVisitResult;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.PathMatcher;
import java.nio.file.SimpleFileVisitor;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * Các công cụ Claude được dùng trong thư mục pipeline (thay cho Read/Write/Edit/Bash của Claude Code).
 * Mọi đường dẫn bị khóa trong thư mục pipeline; engine và bộ công cụ gốc chỉ được đọc, không được sửa.
 */
public class AgentTools {
    private final Path root;
    private final Job job;
    private final String node;
    /** tên worker khi chạy song song (rỗng = agent chính); dùng làm tiền tố log */
    private final String label;

    private final AgentRules rules;

    public AgentTools(Path root, Job job, String node, String label, AgentRules rules) {
        this.root = root.toAbsolutePath().normalize();
        this.job = job;
        this.node = node;
        this.label = label == null ? "" : label;
        this.rules = rules;
    }

    private void log(String type, String text) {
        job.log(type, label.isEmpty() ? text : "[" + label + "] " + text);
    }

    // ------------------------------------------------------------------ định nghĩa tool

    public static List<Tool> definitions() {
        List<Tool> t = new ArrayList<>();
        t.add(tool("read_file", "Read a text file inside the pipeline folder. Returns numbered lines. Use offset/limit (1-based line numbers) for big files.",
                props("path", str("Path relative to the pipeline root, e.g. production-myfilm/planning/AUTHOR-BRIEF.md"),
                        "offset", num("First line to return (1-based, optional)"),
                        "limit", num("Max lines to return (optional, default 2000)")),
                List.of("path")));
        t.add(tool("write_file", "Create or overwrite a UTF-8 text file inside the pipeline folder (parent folders are created). Engine files are read-only.",
                props("path", str("Path relative to the pipeline root"), "content", str("Full file content")),
                List.of("path", "content")));
        t.add(tool("edit_file", "Replace an exact string in a file. old_string must match exactly once unless replace_all is true.",
                props("path", str("Path relative to the pipeline root"), "old_string", str("Exact text to find"),
                        "new_string", str("Replacement text"), "replace_all", bool("Replace every occurrence")),
                List.of("path", "old_string", "new_string")));
        t.add(tool("list_dir", "List a folder inside the pipeline (names; folders end with /).",
                props("path", str("Folder relative to the pipeline root; '.' for the root")), List.of("path")));
        t.add(tool("grep", "Search files under a folder with a Java regular expression. Returns path:line: text (max 200 hits).",
                props("pattern", str("Regular expression"), "path", str("Folder or file relative to the pipeline root"),
                        "glob", str("Optional file-name glob, e.g. *.mjs")),
                List.of("pattern", "path")));
        t.add(tool("run_node", "Run a Node.js script (e.g. a check such as `tools/check-specs.mjs` or `tools/build-full-video-prompts.mjs --check …`). "
                        + "Do NOT run run-pipeline.mjs: the app runs it after you finish. Returns exit code and output (tail).",
                props("args", arr("Arguments after `node`, e.g. [\"tools/check-specs.mjs\"]"),
                        "cwd", str("Working folder relative to the pipeline root, e.g. production-myfilm (default '.')")),
                List.of("args")));
        t.add(tool("ask_user", "Ask the human producer a question and wait for the answer. Only for real decisions the pipeline says belong to the user (e.g. a missing important character). Write the question in Vietnamese.",
                props("question", str("The question, in Vietnamese")), List.of("question")));
        return t;
    }

    private static Tool tool(String name, String desc, Map<String, Object> props, List<String> required) {
        Tool.InputSchema.Properties.Builder pb = Tool.InputSchema.Properties.builder();
        props.forEach((k, v) -> pb.putAdditionalProperty(k, JsonValue.from(v)));
        return Tool.builder().name(name).description(desc)
                .inputSchema(Tool.InputSchema.builder().properties(pb.build()).required(required).build())
                .build();
    }

    private static Map<String, Object> props(Object... kv) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int i = 0; i < kv.length; i += 2) m.put((String) kv[i], kv[i + 1]);
        return m;
    }

    private static Map<String, Object> str(String d) { return Map.of("type", "string", "description", d); }
    private static Map<String, Object> num(String d) { return Map.of("type", "integer", "description", d); }
    private static Map<String, Object> bool(String d) { return Map.of("type", "boolean", "description", d); }
    private static Map<String, Object> arr(String d) { return Map.of("type", "array", "items", Map.of("type", "string"), "description", d); }

    // ------------------------------------------------------------------ thực thi

    public record Result(String text, boolean error) {}

    public Result run(String name, Map<String, Object> in) {
        try {
            return switch (name) {
                case "read_file" -> new Result(read(s(in, "path"), i(in, "offset", 1), i(in, "limit", 2000)), false);
                case "write_file" -> new Result(write(s(in, "path"), s(in, "content")), false);
                case "edit_file" -> new Result(edit(s(in, "path"), s(in, "old_string"), s(in, "new_string"),
                        Boolean.TRUE.equals(in.get("replace_all"))), false);
                case "list_dir" -> new Result(list(s(in, "path")), false);
                case "grep" -> new Result(grep(s(in, "pattern"), s(in, "path"), (String) in.get("glob")), false);
                case "run_node" -> runNode(in);
                case "ask_user" -> {
                    String a = job.ask(label, s(in, "question"));
                    yield a == null ? new Result("The user did not answer (job stopped).", true) : new Result("User answered: " + a, false);
                }
                default -> new Result("Unknown tool " + name, true);
            };
        } catch (Exception e) {
            return new Result("Error: " + e.getMessage(), true);
        }
    }

    private static String s(Map<String, Object> in, String k) {
        Object v = in.get(k);
        if (v == null) throw new IllegalArgumentException("missing field '" + k + "'");
        return v.toString();
    }

    private static int i(Map<String, Object> in, String k, int def) {
        Object v = in.get(k);
        return v instanceof Number n ? n.intValue() : def;
    }

    Path resolve(String rel) {
        Path p = root.resolve(rel.replace('\\', '/')).toAbsolutePath().normalize();
        if (!p.startsWith(root) || !real(p).startsWith(real(root))) throw new IllegalArgumentException("Path is outside the pipeline folder: " + rel);
        return p;
    }

    /** đường dẫn thật sau khi đi qua junction / symlink; phần chưa có trên đĩa giữ nguyên */
    private static Path real(Path p) {
        for (Path d = p; d != null; d = d.getParent()) {
            try { return d.toRealPath().resolve(d.relativize(p)).normalize(); } catch (java.io.IOException chuaCo) { /* thử thư mục cha */ }
        }
        return p;
    }

    /** Engine, khuôn mẫu, ví dụ và bản gốc của người dùng: chỉ đọc. */
    void checkWritable(Path p) {
        checkArea(p);
        checkArea(root.resolve(real(root).relativize(real(p)))); // nơi thật sự bị ghi
    }

    private void checkArea(Path p) {
        Path r = root.relativize(p);
        String first = r.getNameCount() > 0 ? r.getName(0).toString() : "";
        String rs = r.toString().replace('\\', '/');
        if (r.getNameCount() <= 1) throw new IllegalArgumentException("Root files of the pipeline are read-only: " + rs);
        if (first.equals("production") || first.equals("production-template") || first.equals("examples")
                || first.equals("inbox") || first.equals("output") || first.equals("docs") || first.equals(".git"))
            throw new IllegalArgumentException("Read-only area (engine / template / user files): " + rs);
        // work/<bản sao>/production là junction trỏ tới engine: ghi vào đó = sửa engine
        if (first.equals("work") && r.getNameCount() > 2 && r.getName(2).toString().equals("production"))
            throw new IllegalArgumentException("Engine link inside an author copy is read-only: " + rs);
        if (first.startsWith("input-") && rs.contains("/original/"))
            throw new IllegalArgumentException("The user's original files are read-only: " + rs);
        if (!rules.mayWrite(p)) throw new IllegalArgumentException("Not one of the files you author: " + rs + rules.note());
    }

    private String read(String rel, int offset, int limit) throws Exception {
        Path p = resolve(rel);
        if (!Files.isRegularFile(p)) throw new IllegalArgumentException("No such file: " + rel);
        List<String> lines = Files.readAllLines(p, StandardCharsets.UTF_8);
        int from = Math.max(1, offset), to = Math.min(lines.size(), from - 1 + Math.max(1, limit));
        StringBuilder sb = new StringBuilder();
        for (int k = from; k <= to; k++) {
            String l = lines.get(k - 1);
            if (l.length() > 4000) l = l.substring(0, 4000) + " …[line truncated]";
            sb.append(k).append('\t').append(l).append('\n');
            if (sb.length() > 400_000) { sb.append("…[output truncated at line ").append(k).append("; use offset]\n"); break; }
        }
        if (to < lines.size()) sb.append("…[").append(lines.size() - to).append(" more lines; total ").append(lines.size()).append("]\n");
        if (lines.isEmpty()) sb.append("(empty file)");
        log("tool", "Đọc " + rel);
        return sb.toString();
    }

    private String write(String rel, String content) throws Exception {
        Path p = resolve(rel);
        checkWritable(p);
        Files.createDirectories(p.getParent());
        Files.writeString(p, content, StandardCharsets.UTF_8);
        log("tool", "Ghi " + rel + " (" + content.length() + " ký tự)");
        return "Wrote " + rel + " (" + content.length() + " chars)";
    }

    private String edit(String rel, String oldS, String newS, boolean all) throws Exception {
        Path p = resolve(rel);
        checkWritable(p);
        String txt = Files.readString(p, StandardCharsets.UTF_8);
        int count = 0, idx = -1;
        while ((idx = txt.indexOf(oldS, idx + 1)) >= 0) count++;
        if (count == 0) throw new IllegalArgumentException("old_string not found in " + rel);
        if (count > 1 && !all) throw new IllegalArgumentException("old_string occurs " + count + " times; add context or set replace_all");
        txt = all ? txt.replace(oldS, newS) : txt.replaceFirst(Pattern.quote(oldS), Matcher.quoteReplacement(newS));
        Files.writeString(p, txt, StandardCharsets.UTF_8);
        log("tool", "Sửa " + rel);
        return "Edited " + rel + " (" + (all ? count : 1) + " replacement(s))";
    }

    private String list(String rel) throws Exception {
        Path p = resolve(rel);
        if (!Files.isDirectory(p)) throw new IllegalArgumentException("No such folder: " + rel);
        StringBuilder sb = new StringBuilder();
        try (Stream<Path> s = Files.list(p)) {
            s.sorted().limit(500).forEach(c -> sb.append(c.getFileName()).append(Files.isDirectory(c) ? "/" : "").append('\n'));
        }
        return sb.length() == 0 ? "(empty)" : sb.toString();
    }

    private String grep(String pattern, String rel, String glob) throws Exception {
        Pattern re = Pattern.compile(pattern);
        Path base = resolve(rel);
        PathMatcher gm = glob == null || glob.isBlank() ? null : base.getFileSystem().getPathMatcher("glob:" + glob);
        List<String> hits = new ArrayList<>();
        Files.walkFileTree(base, new SimpleFileVisitor<>() {
            @Override
            public FileVisitResult preVisitDirectory(Path dir, BasicFileAttributes a) {
                String n = dir.getFileName() == null ? "" : dir.getFileName().toString();
                return n.equals("node_modules") || n.equals(".git") ? FileVisitResult.SKIP_SUBTREE : FileVisitResult.CONTINUE;
            }

            @Override
            public FileVisitResult visitFile(Path f, BasicFileAttributes a) {
                if (hits.size() >= 200) return FileVisitResult.TERMINATE;
                if (gm != null && !gm.matches(f.getFileName())) return FileVisitResult.CONTINUE;
                if (a.size() > 20_000_000 || f.toString().endsWith(".xlsx")) return FileVisitResult.CONTINUE;
                try {
                    List<String> lines = Files.readAllLines(f, StandardCharsets.UTF_8);
                    for (int k = 0; k < lines.size() && hits.size() < 200; k++)
                        if (re.matcher(lines.get(k)).find()) {
                            String l = lines.get(k);
                            hits.add(root.relativize(f).toString().replace('\\', '/') + ":" + (k + 1) + ": "
                                    + (l.length() > 300 ? l.substring(0, 300) + "…" : l));
                        }
                } catch (Exception ignored) {
                }
                return FileVisitResult.CONTINUE;
            }
        });
        return hits.isEmpty() ? "(no matches)" : String.join("\n", hits);
    }

    @SuppressWarnings("unchecked")
    private Result runNode(Map<String, Object> in) throws Exception {
        Object a = in.get("args");
        if (!(a instanceof List<?> l) || l.isEmpty()) throw new IllegalArgumentException("args must be a non-empty array");
        List<String> args = ((List<Object>) l).stream().map(String::valueOf).toList();
        if (args.stream().anyMatch(x -> x.toLowerCase().contains("run-pipeline")))
            return new Result("Not allowed: the app itself runs run-pipeline.mjs once you finish this stage. Just end your turn.", true);
        if (args.get(0).startsWith("-")) return new Result("The first argument must be a script path.", true);
        Path cwd = resolve(in.get("cwd") == null ? "." : in.get("cwd").toString());
        if (!rules.mayRun(cwd, args)) return new Result("Not allowed: " + String.join(" ", args) + rules.note(), true);
        List<String> cmd = new ArrayList<>();
        cmd.add(node);
        cmd.addAll(args);
        log("tool", "node " + String.join(" ", args) + "  (trong " + root.relativize(cwd) + ")");
        ProcResult r = exec(cmd, cwd, job, 15, Map.of("NODE_OPTIONS", rules.nodeOptions()));
        String out = tail(r.out, 30_000);
        log("tool-result", "exit " + r.code + "\n" + tail(r.out, 1500));
        return new Result("exit code " + r.code + "\n" + out, r.code != 0);
    }

    // ------------------------------------------------------------------ chạy tiến trình

    public record ProcResult(int code, String out) {}

    /**
     * Tiến trình chạy lâu (runner MICRO_DRAMA: hàng giờ, tự chờ hạn mức): mỗi dòng in ra được đưa ngay cho onLine (log của job),
     * không đợi tới khi xong. extraEnv thêm biến môi trường; extraPath đặt trước PATH. Dừng job thì Job.cancel diệt cả cây tiến trình.
     * Trả mã thoát và tối đa 20 000 ký tự cuối.
     */
    public static ProcResult execLines(List<String> cmd, Path cwd, Job job, Map<String, String> extraEnv, Path extraPath,
                                       int timeoutMinutes, java.util.function.Consumer<String> onLine) throws Exception {
        ProcessBuilder pb = new ProcessBuilder(Env.args(cmd)).directory(cwd.toFile()).redirectErrorStream(true);
        Env.apply(pb.environment());
        if (extraPath != null) pb.environment().put("Path", extraPath + java.io.File.pathSeparator + pb.environment().get("Path"));
        pb.environment().put("PYTHONIOENCODING", "utf-8");
        pb.environment().put("PYTHONUTF8", "1");
        if (extraEnv != null) pb.environment().putAll(extraEnv);
        Process proc = pb.start();
        if (job != null) job.own(proc);
        StringBuilder tail = new StringBuilder();
        Thread reader = new Thread(() -> {
            try (var br = new java.io.BufferedReader(new java.io.InputStreamReader(proc.getInputStream(), StandardCharsets.UTF_8))) {
                for (String l; (l = br.readLine()) != null; ) {
                    synchronized (tail) {
                        tail.append(l).append('\n');
                        if (tail.length() > 40_000) tail.delete(0, tail.length() - 20_000);
                    }
                    if (onLine != null && !l.isBlank()) onLine.accept(l);
                }
            } catch (Exception ignored) {}
        });
        reader.start();
        boolean done = proc.waitFor(timeoutMinutes, TimeUnit.MINUTES);
        if (!done) {
            proc.descendants().forEach(ProcessHandle::destroy);
            proc.destroyForcibly();
        }
        reader.join(5000);
        if (job != null) job.trackProcesses();
        String out;
        synchronized (tail) { out = tail.toString(); }
        return new ProcResult(done ? proc.exitValue() : 124, tail(done ? out : out + "\n[timeout after " + timeoutMinutes + " min]", 20_000));
    }

    public static ProcResult exec(List<String> cmd, Path cwd, Job job, int timeoutMinutes) throws Exception { return exec(cmd, cwd, job, timeoutMinutes, Map.of()); }

    static ProcResult exec(List<String> cmd, Path cwd, Job job, int timeoutMinutes, Map<String, String> extraEnv) throws Exception {
        ProcessBuilder pb = new ProcessBuilder(Env.args(cmd)).directory(cwd.toFile()).redirectErrorStream(true);
        Env.apply(pb.environment());
        pb.environment().put("FORCE_COLOR", "0");
        pb.environment().put("NO_COLOR", "1");
        pb.environment().put("PYTHONIOENCODING", "utf-8");
        pb.environment().putAll(extraEnv);
        Process proc = pb.start();
        if (job != null) job.own(proc);
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        Thread reader = new Thread(() -> {
            try (InputStream is = proc.getInputStream()) { is.transferTo(buf); } catch (Exception ignored) {}
        });
        reader.start();
        boolean done = proc.waitFor(timeoutMinutes, TimeUnit.MINUTES);
        if (!done) {
            proc.descendants().forEach(ProcessHandle::destroy);
            proc.destroyForcibly();
        }
        reader.join(5000);
        if (job != null) job.trackProcesses();
        String out = buf.toString(StandardCharsets.UTF_8);
        return new ProcResult(done ? proc.exitValue() : 124, done ? out : out + "\n[timeout after " + timeoutMinutes + " min]");
    }

    /** cắt khúc giữa: đầu câu nói việc gì, cuối câu thường là lỗi */
    static String clip(String s, int max) {
        return s == null ? "" : s.length() <= max ? s : s.substring(0, max * 2 / 3) + " … " + s.substring(s.length() - max / 3);
    }

    public static String tail(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : "…[earlier output cut]\n" + s.substring(s.length() - max);
    }
}
