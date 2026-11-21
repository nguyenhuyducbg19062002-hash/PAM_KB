package studio.script;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.JsonValue;
import com.anthropic.core.http.StreamResponse;
import com.anthropic.helpers.MessageAccumulator;
import com.anthropic.models.messages.CacheControlEphemeral;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.MessageParam;
import com.anthropic.models.messages.OutputConfig;
import com.anthropic.models.messages.RawMessageStreamEvent;
import com.anthropic.models.messages.TextBlockParam;
import com.anthropic.models.messages.Tool;
import com.anthropic.models.messages.Usage;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.List;
import java.util.function.Consumer;

@Service
public class ClaudeService {
    private final SettingsStore settings;
    private final ClaudeCli cli;
    private AnthropicClient client;
    private String clientKey;

    public ClaudeService(SettingsStore settings, ClaudeCli cli) {
        this.settings = settings;
        this.cli = cli;
    }

    /** true: gọi qua Claude Code CLI (gói đăng ký), false: gọi API bằng key */
    public boolean useCli() {
        return !"api".equals(settings.get().engine);
    }

    /** Kết quả một lượt chỉ viết chữ. stop: end_turn | max_tokens | refusal | … */
    public record Reply(String text, String stop) {
        public boolean refused() { return "refusal".equals(stop); }
        public boolean cut() { return "max_tokens".equals(stop); }
    }

    /**
     * Một lượt chỉ viết chữ (không công cụ), chạy qua API hoặc qua Claude Code CLI tùy Cài đặt.
     * Hội thoại nhiều lượt (vd. xin viết tiếp) được gửi cho CLI dưới dạng bản ghi hội thoại.
     */
    public Reply text(String system, List<MessageParam> messages, long maxTokens, Job job, Consumer<String> onText) throws Exception {
        return text(system, messages, maxTokens, job, onText, null, "");
    }

    /** step = khóa chọn model/effort trong Cài đặt (vd. "writer", "reader", "bridge"); unit = nhãn cho sổ chi phí */
    public Reply text(String system, List<MessageParam> messages, long maxTokens, Job job, Consumer<String> onText,
                      String step, String unit) throws Exception {
        Settings s = settings.get();
        if (!useCli()) {
            Message m = stream(system, messages, null, maxTokens, job, onText, s.modelFor(step), s.effortFor(step), unit);
            String t = m.content().stream().flatMap(b -> b.text().stream()).map(x -> x.text()).reduce("", String::concat);
            return new Reply(t, m.stopReason().map(r -> r.asString()).orElse("end_turn"));
        }
        ClaudeCli.Spec sp = new ClaudeCli.Spec();
        sp.cwd = Paths2.data().resolve("cli-work");
        sp.system = system;
        sp.prompt = transcript(messages);
        sp.maxTokens = maxTokens;
        sp.model = s.modelFor(step);
        sp.effort = s.effortFor(step);
        sp.unit = unit == null ? "" : unit;
        ClaudeCli.Reply r = cli.run(sp, job, onText, null, null, null);
        return new Reply(r.text(), r.stopReason());
    }

    static String text(MessageParam mp) {
        var c = mp.content();
        if (c.isString()) return c.asString();
        StringBuilder sb = new StringBuilder();
        for (var b : c.asContentBlockParams()) b.text().ifPresent(t -> sb.append(t.text()));
        return sb.toString();
    }

    private static String transcript(List<MessageParam> messages) {
        if (messages.size() == 1) return text(messages.get(0));
        StringBuilder sb = new StringBuilder("Below is the conversation so far (a transcript). Reply to the LAST user turn as the assistant, "
                + "following every instruction in it. Output only your reply.\n");
        for (MessageParam mp : messages) {
            boolean a = mp.role().equals(MessageParam.Role.ASSISTANT);
            sb.append("\n<<<").append(a ? "ASSISTANT" : "USER").append(">>>\n").append(text(mp)).append('\n');
        }
        sb.append("\n<<<END OF TRANSCRIPT>>>\n");
        return sb.toString();
    }

    private synchronized AnthropicClient client() {
        String key = settings.get().apiKey;
        if (key == null || key.isBlank())
            throw new IllegalStateException("Chưa nhập API key Claude. Vào Cài đặt để nhập.");
        if (client == null || !key.equals(clientKey)) {
            client = AnthropicOkHttpClient.builder().apiKey(key).timeout(Duration.ofMinutes(20)).maxRetries(4).build();
            clientKey = key;
        }
        return client;
    }

    /**
     * Một lượt gọi Claude có stream. onText nhận từng mẩu chữ khi Claude đang viết.
     * Lời nhắn hệ thống được cache (system lớn, dùng lại qua nhiều lượt).
     */
    public Message stream(String system, List<MessageParam> messages, List<Tool> tools, long maxTokens,
                          Job job, Consumer<String> onText) {
        Settings s = settings.get();
        return stream(system, messages, tools, maxTokens, job, onText, s.model, s.effort, "");
    }

    public Message stream(String system, List<MessageParam> messages, List<Tool> tools, long maxTokens,
                          Job job, Consumer<String> onText, String model, String effortName, String unit) {
        Settings s = settings.get();
        MessageCreateParams.Builder b = MessageCreateParams.builder()
                .model(model)
                .maxTokens(maxTokens)
                .systemOfTextBlockParams(List.of(TextBlockParam.builder().text(system)
                        .cacheControl(CacheControlEphemeral.builder().build()).build()))
                .messages(messages)
                // cache tự động tới khối cuối cùng của mỗi lượt: lịch sử hội thoại được đọc lại với giá rẻ
                .cacheControl(CacheControlEphemeral.builder().build())
                .outputConfig(OutputConfig.builder().effort(effort(effortName)).build());
        if (tools != null) for (Tool t : tools) b.addTool(t);
        if (s.serverFallback) {
            b.putAdditionalHeader("anthropic-beta", "server-side-fallback-2026-07-01");
            b.putAdditionalBodyProperty("fallbacks", JsonValue.from("default"));
        }
        MessageAccumulator acc = MessageAccumulator.create();
        try (StreamResponse<RawMessageStreamEvent> sr = client().messages().createStreaming(b.build())) {
            sr.stream().forEach(ev -> {
                if (job != null && job.cancelRequested) throw new CancelledException();
                acc.accumulate(ev);
                if (onText != null)
                    ev.contentBlockDelta().flatMap(d -> d.delta().text()).ifPresent(t -> onText.accept(t.text()));
            });
        } catch (com.anthropic.errors.RateLimitException e) {
            if (job != null) job.rateLimited();
            throw new ClaudeCli.RateLimitPause("API báo giới hạn tốc độ (429) sau nhiều lần thử lại. Đã TẠM DỪNG, tiến độ được giữ — bấm Tiếp tục sau ít phút.");
        }
        Message msg = acc.message();
        if (job != null) {
            Usage u = msg.usage();
            job.addUsage(model, unit, u.inputTokens(), u.outputTokens(),
                    u.cacheReadInputTokens().orElse(0L), u.cacheCreationInputTokens().orElse(0L));
        }
        return msg;
    }

    private static OutputConfig.Effort effort(String e) {
        return switch (e == null ? "" : e) {
            case "low" -> OutputConfig.Effort.LOW;
            case "medium" -> OutputConfig.Effort.MEDIUM;
            case "xhigh" -> OutputConfig.Effort.XHIGH;
            case "max" -> OutputConfig.Effort.MAX;
            default -> OutputConfig.Effort.HIGH;
        };
    }

    public static class CancelledException extends RuntimeException {
        public CancelledException() { super("Đã dừng theo yêu cầu"); }
    }
}
