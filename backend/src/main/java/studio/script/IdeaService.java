package studio.script;

import com.anthropic.models.messages.MessageParam;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * IdeaService: Hỗ trợ 3 nguồn đầu vào cho IDEA:
 * 1. Tự nhập (Manual)
 * 2. Từ AI (Brainstorm theo thể loại, chủ đề, trope)
 * 3. Từ đối thủ (Phân tích kịch bản/video đối thủ -> bóc tách công thức & cải biên thành ý tưởng mới)
 */
// lint:bounded-calls(1) — mỗi lần bấm "Gợi ý" / "Cải biên" là đúng một lượt Claude (R-BIZ-3)
@Service
public class IdeaService {

    private static final ObjectMapper M = new ObjectMapper();
    private final ClaudeService claude;
    private final RulesStore rules;

    public IdeaService(ClaudeService claude, RulesStore rules) {
        this.claude = claude;
        this.rules = rules;
    }

    /** Một IDEA tốt cho Writer Pipeline v0.1 (RUN_PROMPT mục 2 & 4): IDEA quyết định câu chuyện, lời hứa, giới hạn, kết quả. */
    private static final String IDEA_SHAPE = """

            The idea text must be a COMPLETE IDEA ready to paste into Writer Pipeline v0.1 (written in Vietnamese; character \
            names stay Western English), with these labelled parts:
            - Tên phim (English title) · Thể loại · Thời lượng đích (default 30–40 phút) · Bối cảnh (Western setting)
            - Lời hứa cảm xúc: the 1–2 core satisfactions the film sells (e.g. trả đũa người phản bội, giành lại thứ bị cướp, \
            tình cảm có giá) and how they repeat on screen
            - Nhân vật: protagonist (what she/he can really lose), antagonist(s) with the label they put on the protagonist and \
            the stake they put on the table themselves, the people who side with them, one ally who turns or fails once; all adults (18+)
            - Món nợ xuyên phim: who harms with which line/act in the first 2–5 minutes, and that it must be paid back on screen
            - Nguồn xung đột thứ hai không phải phản diện (money, deadline, the protagonist's own weakness)
            - Khoảnh khắc bắt buộc (2–4 locked moments) and Kết quả cốt lõi (how each main character ends)
            - CẤM / không sử dụng: a short list of tropes or judgement devices not to use
            Do NOT pre-split into episodes or count scenes (the method chooses event clusters first; episode count is a result). \
            Do NOT invent billionaires, hidden identities, contract marriages or powerful rescuers unless the request asks for them.
            """;

    private String compliance(List<String> ruleIds) {
        String b = rules.block(ruleIds);
        if (b.isBlank())
            throw new IllegalArgumentException("Chưa chọn bộ quy chuẩn nội dung nào — tick ở mục “🛡 Quy chuẩn nội dung” trước khi tạo ý tưởng.");
        return "\n\n===== CONTENT COMPLIANCE (the idea will become an AI-generated film; every idea must be stageable within these rules) =====\n" + b;
    }

    public static class IdeaOption {
        public String id;
        public String title = "";
        public String logline = "";
        public String hook3s = "";
        public String coreConflict = "";
        public String twist = "";
        public String fullIdea = "";

        public IdeaOption() {}

        public IdeaOption(String id, String title, String logline, String hook3s, String coreConflict, String twist, String fullIdea) {
            this.id = id;
            this.title = title;
            this.logline = logline;
            this.hook3s = hook3s;
            this.coreConflict = coreConflict;
            this.twist = twist;
            this.fullIdea = fullIdea;
        }
    }

    public static class CompetitorRemixResult {
        public String analysis = "";
        public String formula = "";
        public String newTitle = "";
        public String remixedIdea = "";

        public CompetitorRemixResult() {}

        public CompetitorRemixResult(String analysis, String formula, String newTitle, String remixedIdea) {
            this.analysis = analysis;
            this.formula = formula;
            this.newTitle = newTitle;
            this.remixedIdea = remixedIdea;
        }
    }

    // ------------------------------------------------------------------ 1. TỪ AI (Brainstorm)

    /** job: tác vụ tạm của dự án để lượt gọi được ghi vào sổ chi phí (có thể null). */
    public List<IdeaOption> brainstorm(String genre, String topic, String tone, String hookType, List<String> ruleIds, Job job) {
        String genreName = genre != null && !genre.isBlank() ? genre : "Drama tình cảm";

        String systemPrompt = String.format("""
                You are a master micro-drama showrunner (Chinese micro-drama emotional mechanics, Western characters and settings).
                Brainstorm exactly 3 distinct, high-concept story ideas for a 30–40 minute micro drama.
                Genre: %s
                Topic / Theme: %s
                Tone / Mood: %s
                Hook Type: %s

                Format your reply ONLY as a valid JSON array of 3 objects with these exact keys:
                [
                  {
                    "id": "idea-1",
                    "title": "Short punchy Vietnamese or English title",
                    "logline": "1-sentence hook explaining the premise",
                    "hook3s": "What visual or line shocks the viewer in the first 3 seconds",
                    "coreConflict": "The central dramatic struggle between characters",
                    "twist": "The ending cliffhanger or power reversal",
                    "fullIdea": "The complete IDEA (required parts below), one string with line breaks"
                  }
                ]
                No markdown fences, no preamble, output only the JSON array.
                """ + IDEA_SHAPE.replace("%", "%%") + compliance(ruleIds).replace("%", "%%"), genreName,
                (topic != null && !topic.isBlank()) ? topic : "Xu hướng thịnh hành",
                (tone != null && !tone.isBlank()) ? tone : "Kịch tính, cuốn hút",
                (hookType != null && !hookType.isBlank()) ? hookType : "Bắt quả tang / Bí mật lộ tẩy");

        ClaudeService.Reply reply;
        try {
            reply = claude.text(systemPrompt, List.of(MessageParam.ofUser("Brainstorm 3 micro-drama IDEAs now.")), 16000, job, null, Steps.IDEA, "");
        } catch (Exception e) {
            throw new IllegalStateException("Không gọi được Claude để gợi ý ý tưởng: " + e.getMessage());
        }
        if (reply.refused()) throw new IllegalStateException("Claude từ chối gợi ý với chủ đề này. Đổi chủ đề rồi thử lại.");
        String text = reply.text() == null ? "" : reply.text().trim();
        int a = text.indexOf('['), b = text.lastIndexOf(']');
        if (a < 0 || b <= a) throw new IllegalStateException("Claude không trả về đúng định dạng danh sách ý tưởng. Bấm thử lại.");
        try {
            return M.readValue(text.substring(a, b + 1), M.getTypeFactory().constructCollectionType(List.class, IdeaOption.class));
        } catch (Exception e) {
            throw new IllegalStateException("Không đọc được danh sách ý tưởng Claude trả về (" + e.getMessage() + "). Bấm thử lại.");
        }
    }

    // ------------------------------------------------------------------ 2. TỪ ĐỐI THỦ (Competitor Remix)

    public CompetitorRemixResult remixCompetitor(String competitorText, String genre, String remixStrategy, List<String> ruleIds, Job job) {
        if (competitorText == null || competitorText.isBlank()) {
            throw new IllegalArgumentException("Vui lòng dán nội dung kịch bản hoặc tóm tắt của đối thủ.");
        }

        String genreName = genre != null && !genre.isBlank() ? genre : "Drama kịch tính";
        String strategy = (remixStrategy != null && !remixStrategy.isBlank()) ? remixStrategy : "Giữ nguyên công thức kịch tính nhưng đổi mới bối cảnh, nhân vật và nâng cao xung đột";

        String systemPrompt = String.format("""
                You are a senior drama dramaturg and media competitor analyst.
                Your mission: Deconstruct a competitor's drama script or viral video outline, analyze its retention engine,
                and remix it into an ENTIRELY ORIGINAL, fresh, and superior concept that does not infringe copyright.

                Target Genre: %s
                Remix Strategy: %s

                Format your reply ONLY as a valid JSON object with these exact keys:
                {
                  "analysis": "Phân tích 2-3 câu: Điểm thu hút cốt lõi của đối thủ (Hook, mâu thuẫn, cảm xúc người xem).",
                  "formula": "Công thức thành công bóc tách: [Hook 3s] -> [Gia tăng áp lực] -> [Đảo chiều bất ngờ] -> [Cliffhanger].",
                  "newTitle": "Tên kịch bản mới cải biên",
                  "remixedIdea": "IDEA hoàn chỉnh (đủ các phần bắt buộc bên dưới), một chuỗi có xuống dòng, sẵn sàng dán vào Writer Pipeline."
                }
                No markdown ticks, no preamble, output only the JSON object.
                Keep the competitor's retention mechanics (pressure, impudence, retaliation, reversal) but invent new characters,
                setting, events and lines — never copy names, scenes or dialogue.
                """ + IDEA_SHAPE.replace("%", "%%") + compliance(ruleIds).replace("%", "%%"), genreName, strategy);

        ClaudeService.Reply reply;
        try {
            reply = claude.text(systemPrompt, List.of(MessageParam.ofUser("COMPETITOR SCRIPT / SYNOPSIS:\n\n" + competitorText)), 16000, job, null, Steps.IDEA, "");
        } catch (Exception e) {
            throw new IllegalStateException("Không gọi được Claude để cải biên: " + e.getMessage());
        }
        if (reply.refused()) throw new IllegalStateException("Claude từ chối cải biên nội dung này.");
        String text = reply.text() == null ? "" : reply.text().trim();
        int a = text.indexOf('{'), b = text.lastIndexOf('}');
        if (a < 0 || b <= a) throw new IllegalStateException("Claude không trả về đúng định dạng. Bấm thử lại.");
        try {
            return M.readValue(text.substring(a, b + 1), CompetitorRemixResult.class);
        } catch (Exception e) {
            throw new IllegalStateException("Không đọc được kết quả cải biên (" + e.getMessage() + "). Bấm thử lại.");
        }
    }
}
