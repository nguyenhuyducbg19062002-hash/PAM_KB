package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.BiConsumer;
import java.util.function.Consumer;

/**
 * Gọi Claude qua Claude Code CLI (claude.exe -p) thay cho API key: dùng gói Claude (Pro/Max) đã đăng nhập trên máy.
 * Mỗi lần gọi là một tiến trình; lời nhắn hệ thống truyền qua file, nội dung qua stdin (không vướng giới hạn độ dài dòng lệnh).
 * Không nạp settings/hook/MCP/CLAUDE.md của người dùng (--setting-sources "" --strict-mcp-config) và tắt auto-memory
 * (CLAUDE_CODE_DISABLE_AUTO_MEMORY), nên kết quả chỉ phụ thuộc prompt của app.
 */
@Service
public class ClaudeCli {
    private static final ObjectMapper M = new ObjectMapper();
    private final SettingsStore settings;

    public ClaudeCli(SettingsStore settings) {
        this.settings = settings;
    }

    // ------------------------------------------------------------------ tìm claude.exe

    public Path exe() {
        String custom = settings.get().claudeCli;
        if (custom != null && !custom.isBlank() && genuine(custom.trim())) return Path.of(custom.trim());
        List<Path> cands = new ArrayList<>();
        String appdata = System.getenv("APPDATA");
        if (appdata != null) cands.add(Path.of(appdata, "npm", "node_modules", "@anthropic-ai", "claude-code", "bin", "claude.exe"));
        String home = System.getProperty("user.home");
        cands.add(Path.of(home, ".local", "bin", "claude.exe"));
        for (Path p : cands) if (Files.isRegularFile(p)) return p;
        return Env.which("claude.exe");
    }

    /** file đã kiểm đạt: đường dẫn|cỡ|giờ sửa — file bị thay thì kiểm lại */
    private static final Set<String> GENUINE = ConcurrentHashMap.newKeySet();

    /** claude.exe trên ổ đĩa của máy này, có chữ ký số hợp lệ của Anthropic (đường dẫn do người dùng chỉ trong Cài đặt). */
    static boolean genuine(String path) {
        try {
            Path p = Path.of(path);
            if (!path.matches("(?i)[a-z]:\\\\.*") || !p.getFileName().toString().equalsIgnoreCase("claude.exe") || !Files.isRegularFile(p)) return false;
            String key = p + "|" + Files.size(p) + "|" + Files.getLastModifiedTime(p);
            if (GENUINE.contains(key)) return true;
            ProcessBuilder pb = new ProcessBuilder("powershell", "-NoProfile", "-NonInteractive", "-Command",
                    "$s = Get-AuthenticodeSignature -LiteralPath $env:PAM_CHECK_FILE; $s.Status.ToString() + '|' + $s.SignerCertificate.Subject").redirectErrorStream(true);
            pb.environment().put("PAM_CHECK_FILE", p.toString());
            pb.environment().remove("PSModulePath"); // mở từ PowerShell 7 thì biến này làm PowerShell 5 không nạp được lệnh kiểm chữ ký
            Process proc = pb.start();
            proc.getOutputStream().close();
            String out = new String(proc.getInputStream().readAllBytes(), StandardCharsets.UTF_8).strip();
            boolean ok = out.startsWith("Valid|") && out.contains("O=\"Anthropic, PBC\"");
            if (ok) GENUINE.add(key);
            return ok;
        } catch (Exception e) {
            return false;
        }
    }

    /** Claude Code trên Windows chạy lệnh bằng bash của Git: thiếu nó thì Claude không có công cụ Bash, làm việc không kiểm được, tốn tiền vô ích. */
    static void requireBash() {
        if (System.getProperty("os.name", "").startsWith("Windows") && Env.gitBash() == null)
            throw new IllegalStateException("Máy này chưa có Git for Windows nên Claude không chạy được lệnh kiểm. Cài ở https://git-scm.com/download/win (bấm Next tới hết), mở lại app rồi bấm Chạy tiếp.");
    }

    public boolean found() { return exe() != null; }

    // ------------------------------------------------------------------ một lần gọi

    /** Tham số một lần chạy claude -p. */
    public static class Spec {
        public Path cwd;
        public String system = "";
        /** true: thêm vào lời nhắn hệ thống mặc định của Claude Code (chế độ agent); false: thay hẳn (chế độ chỉ viết chữ) */
        public boolean appendSystem;
        /** "" = không công cụ nào */
        public String tools = "";
        public List<String> allowed = new ArrayList<>();
        public List<String> disallowed = new ArrayList<>();
        public String prompt = "";
        /** NODE_OPTIONS cho lệnh node Claude gọi (AgentRules.nodeOptions); null: rào mặc định của Env */
        public String nodeOptions;
        /** tiếp tục hội thoại đã có (cần persist=true ở lần trước) */
        public String resume;
        public boolean persist;
        public long maxTokens = 32000;
        /** > 0: --max-budget-usd */
        public double budget;
        /** model / effort riêng cho lượt này (trống = theo Cài đặt) — để chọn model theo bước */
        public String model = "", effort = "";
        /** nhãn đơn vị việc cho sổ chi phí (vd. "EP01-EP04", "PLANS EP02-S3") */
        public String unit = "";
    }

    static String model(Spec sp, Settings s) {
        return sp.model != null && !sp.model.isBlank() ? sp.model : s.model;
    }

    static String effort(Spec sp, Settings s) {
        String e = sp.effort != null && !sp.effort.isBlank() ? sp.effort : s.effort;
        return e == null || e.isBlank() ? "high" : e;
    }

    /**
     * Gói Claude chạm hạn mức (vd. "You've hit your 5-hour limit · resets 6:30pm"). Không phải lỗi của bước đang làm:
     * job chuyển sang TẠM DỪNG, tiến độ giữ nguyên; bấm Tiếp tục sau giờ reset. Trước đây bị coi là lỗi worker nên app cứ
     * sinh worker mới (232 phiên chết ngay ở phim Mayfair, 20–21/11/2026).
     */
    public static class RateLimitPause extends RuntimeException {
        public RateLimitPause(String msg) { super(msg); }
    }

    static boolean rateLimited(String msg) {
        String m = msg == null ? "" : msg.toLowerCase();
        return m.contains("hit your") && m.contains("limit") || m.contains("rate_limit") || m.contains(" 429")
                || m.contains("usage limit") || m.contains("resets ");
    }

    public record Reply(String text, String stopReason, String sessionId, boolean error, String subtype) {}

    /**
     * Chạy một lần. onText nhận từng mẩu chữ đang stream; onToolUse nhận (tên công cụ, input) mỗi khi Claude gọi công cụ;
     * onAssistant nhận nguyên văn chữ của mỗi lượt trả lời; onToolError nhận nội dung lỗi của công cụ.
     */
    public Reply run(Spec spec, Job job, Consumer<String> onText, BiConsumer<String, JsonNode> onToolUse,
                     Consumer<String> onAssistant, Consumer<String> onToolError) throws Exception {
        Path exe = exe();
        if (exe == null)
            throw new IllegalStateException("Không tìm thấy Claude Code (claude.exe). Cài bằng `npm install -g @anthropic-ai/claude-code`, "
                    + "chạy `claude` một lần để đăng nhập, hoặc chỉ đường dẫn claude.exe trong Cài đặt.");
        if (spec.tools != null && spec.tools.contains("Bash")) requireBash();
        Settings s = settings.get();
        Path sys = Files.createTempFile("ss-system-", ".md");
        Files.writeString(sys, spec.system == null ? "" : spec.system, StandardCharsets.UTF_8);
        try {
            List<String> cmd = new ArrayList<>(List.of(exe.toString(), "-p",
                    "--output-format", "stream-json", "--verbose", "--include-partial-messages",
                    spec.appendSystem ? "--append-system-prompt-file" : "--system-prompt-file", sys.toString(),
                    "--tools", spec.tools == null ? "" : spec.tools,
                    "--setting-sources", "", "--strict-mcp-config", "--disable-slash-commands",
                    "--permission-mode", "dontAsk",
                    "--model", model(spec, s), "--effort", effort(spec, s)));
            if (!spec.allowed.isEmpty()) {
                cmd.add("--allowedTools");
                cmd.addAll(spec.allowed);
            }
            if (!spec.disallowed.isEmpty()) {
                cmd.add("--disallowedTools");
                cmd.addAll(spec.disallowed);
            }
            if (!spec.persist) cmd.add("--no-session-persistence");
            if (spec.resume != null && !spec.resume.isBlank()) cmd.addAll(List.of("--resume", spec.resume));
            if (spec.budget > 0) cmd.addAll(List.of("--max-budget-usd", String.format(java.util.Locale.ROOT, "%.2f", spec.budget)));

            Files.createDirectories(spec.cwd);
            ProcessBuilder pb = new ProcessBuilder(Env.args(cmd)).directory(spec.cwd.toFile());
            Env.apply(pb.environment());
            pb.environment().remove("ANTHROPIC_API_KEY"); // dùng gói đã đăng nhập, không dùng key lẻ
            pb.environment().put("CLAUDE_CODE_MAX_OUTPUT_TOKENS", Long.toString(Math.min(Math.max(spec.maxTokens, 8000), 128000)));
            if (spec.nodeOptions != null) pb.environment().put("NODE_OPTIONS", spec.nodeOptions); // lệnh node trong Bash của Claude nhận theo
            pb.environment().put("FORCE_COLOR", "0");
            pb.environment().put("NO_COLOR", "1");
            // Tắt auto-memory của Claude Code: không thì các worker tự ghi "bài học" vào ~/.claude/projects/<thư mục>/memory/
            // (chưa ai duyệt) rồi phiên sau đọc lại → kết quả phụ thuộc file ngoài prompt của app. Đã thử: biến này gỡ hẳn phần memory.
            pb.environment().put("CLAUDE_CODE_DISABLE_AUTO_MEMORY", "1");
            Process proc = pb.start();
            if (job != null) job.own(proc);
            ByteArrayOutputStream err = new ByteArrayOutputStream();
            Thread errT = new Thread(() -> {
                try (InputStream is = proc.getErrorStream()) { is.transferTo(err); } catch (Exception ignored) {}
            });
            errT.start();
            Thread inT = new Thread(() -> {
                try (OutputStream os = proc.getOutputStream()) {
                    os.write((spec.prompt == null ? "" : spec.prompt).getBytes(StandardCharsets.UTF_8));
                } catch (Exception ignored) {
                }
            });
            inT.start();

            JsonNode result = null;
            String lastStop = null;
            Spent spent = new Spent();
            StringBuilder lastText = new StringBuilder();
            try (BufferedReader r = new BufferedReader(new InputStreamReader(proc.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = r.readLine()) != null) {
                    if (line.isBlank() || line.charAt(0) != '{') continue;
                    JsonNode ev;
                    try {
                        ev = M.readTree(line);
                    } catch (Exception e) {
                        continue;
                    }
                    String type = ev.path("type").asText();
                    spent.see(ev);
                    if (type.equals("stream_event")) {
                        if (!ev.path("parent_tool_use_id").isNull() && ev.has("parent_tool_use_id")) continue;
                        JsonNode e = ev.path("event");
                        String et = e.path("type").asText();
                        if (et.equals("content_block_delta") && e.path("delta").path("type").asText().equals("text_delta")) {
                            String t = e.path("delta").path("text").asText();
                            if (onText != null) onText.accept(t);
                        } else if (et.equals("message_delta")) {
                            String sr = e.path("delta").path("stop_reason").asText(null);
                            if (sr != null) lastStop = sr;
                        }
                    } else if (type.equals("assistant")) {
                        StringBuilder said = new StringBuilder();
                        for (JsonNode b : ev.path("message").path("content")) {
                            String bt = b.path("type").asText();
                            if (bt.equals("text")) said.append(b.path("text").asText());
                            else if (bt.equals("tool_use") && onToolUse != null) onToolUse.accept(b.path("name").asText(), b.path("input"));
                        }
                        if (!said.isEmpty()) {
                            lastText.setLength(0);
                            lastText.append(said);
                            if (onAssistant != null) onAssistant.accept(said.toString());
                        }
                    } else if (type.equals("user")) {
                        for (JsonNode b : ev.path("message").path("content")) {
                            if (b.path("type").asText().equals("tool_result") && b.path("is_error").asBoolean(false) && onToolError != null) {
                                JsonNode c = b.path("content");
                                onToolError.accept(c.isTextual() ? c.asText() : c.toString());
                            }
                        }
                    } else if (type.equals("result")) {
                        result = ev;
                    }
                }
            }
            proc.waitFor();
            inT.join(5000);
            errT.join(5000);
            if (job != null) job.trackProcesses();
            if (job != null && result != null) addUsage(job, result, model(spec, s), spec.unit);
            else if (job != null) spent.addTo(job, spec.unit); // bị dừng hay hỏng giữa chừng: không có dòng tổng
            if (job != null && job.cancelRequested) throw new ClaudeService.CancelledException();

            if (result == null) {
                String e = err.toString(StandardCharsets.UTF_8).strip();
                if (rateLimited(e) || rateLimited(lastText.toString()))
                    throw new RateLimitPause(limitMessage(rateLimited(e) ? e : lastText.toString()));
                throw new IllegalStateException("Claude Code dừng mà không trả kết quả (exit " + proc.exitValue() + ")."
                        + (e.isEmpty() ? "" : " " + AgentTools.tail(e, 800))
                        + (e.toLowerCase().contains("login") || e.toLowerCase().contains("auth")
                        ? " — Mở cửa sổ lệnh, gõ `claude` và đăng nhập tài khoản Claude trước." : ""));
            }
            String text = result.path("result").asText(lastText.toString());
            String stop = result.path("stop_reason").asText(lastStop == null ? "end_turn" : lastStop);
            boolean isErr = result.path("is_error").asBoolean(false);
            String subtype = result.path("subtype").asText("");
            if (isErr && !subtype.startsWith("error_max")) {
                String msg = text.isBlank() ? subtype : text;
                if (rateLimited(msg)) {
                    if (job != null) job.rateLimited();
                    throw new RateLimitPause(limitMessage(msg));
                }
                throw new IllegalStateException("Claude Code báo lỗi: " + AgentTools.tail(msg, 800));
            }
            return new Reply(text, stop, result.path("session_id").asText(null), isErr, subtype);
        } finally {
            Files.deleteIfExists(sys);
        }
    }

    /** token của từng lượt trả lời, cộng dần khi đang chạy */
    static final class Spent {
        private static final List<String> KINDS = List.of("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens");
        private record Turn(String model, long[] n) {}
        private final java.util.Map<String, Turn> turns = new java.util.LinkedHashMap<>();
        private Turn current;

        private Turn turn(JsonNode message) { return turns.computeIfAbsent(message.path("id").asText(), k -> new Turn(message.path("model").asText(""), new long[4])); }

        /** một lượt được báo nhiều lần (bắt đầu, từng khối, kết thúc): giữ số lớn nhất */
        private static void keep(Turn t, JsonNode usage) {
            for (int i = 0; i < 4; i++) t.n()[i] = Math.max(t.n()[i], usage.path(KINDS.get(i)).asLong());
        }

        void see(JsonNode ev) {
            JsonNode e = ev.path("event");
            if (ev.path("type").asText().equals("assistant")) keep(turn(ev.path("message")), ev.path("message").path("usage"));
            else if (e.path("type").asText().equals("message_start")) keep(current = turn(e.path("message")), e.path("message").path("usage"));
            else if (e.path("type").asText().equals("message_delta") && current != null) keep(current, e.path("usage"));
        }

        void addTo(Job job, String unit) {
            for (Turn t : turns.values()) if (java.util.Arrays.stream(t.n()).sum() > 0) job.addUsage(t.model(), unit, t.n()[0], t.n()[1], t.n()[2], t.n()[3]);
            turns.clear();
        }
    }

    private static String limitMessage(String msg) {
        return "Gói Claude đã chạm hạn mức (" + AgentTools.tail(msg.strip(), 200)
                + "). Đã TẠM DỪNG, tiến độ được giữ — chờ tới giờ reset rồi bấm Tiếp tục.";
    }

    /**
     * Cộng token theo từng model (modelUsage của dòng result). Chi phí là giá quy đổi theo API — dùng gói thì không bị tính tiền này.
     * Nếu Claude Code tự gọi model phụ (vd. Haiku để tóm tắt) thì modelUsage có nhiều dòng.
     */
    private static void addUsage(Job job, JsonNode result, String fallbackModel, String unit) {
        JsonNode mu = result.path("modelUsage");
        if (!mu.isObject() || mu.isEmpty()) mu = result.path("model_usage_since_last_result");
        if (mu.isObject() && !mu.isEmpty()) {
            mu.fields().forEachRemaining(e -> {
                JsonNode u = e.getValue();
                job.addUsage(e.getKey(), unit, u.path("inputTokens").asLong(), u.path("outputTokens").asLong(),
                        u.path("cacheReadInputTokens").asLong(), u.path("cacheCreationInputTokens").asLong());
            });
            return;
        }
        JsonNode u = result.path("usage");
        job.addUsage(fallbackModel, unit, u.path("input_tokens").asLong(), u.path("output_tokens").asLong(),
                u.path("cache_read_input_tokens").asLong(), u.path("cache_creation_input_tokens").asLong());
    }
}
