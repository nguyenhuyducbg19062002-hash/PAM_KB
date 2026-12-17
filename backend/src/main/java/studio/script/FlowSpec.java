package studio.script;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Một prompt Google Flow Omni (omi-1.2) ≤15s do FlowConvertService sinh ra: dữ liệu Claude trả về, luật kiểm bằng code và khuôn
 * chữ cố định. Không gọi Claude ở đây (thuần, có test: FlowSpecTest). Luật lấy từ render thật 17/12/2026
 * (docs/test-render-2026-12-17/GHI-CHU.md): ≤15s, ≤5 cú, khóa trái/phải, không chữ chồng hình.
 */
public final class FlowSpec {
    private FlowSpec() {}

    public static final Set<Integer> DURATIONS = Set.of(4, 6, 8, 10, 15);
    public static final int MAX_SHOTS = 5;
    public static final int MAX_REFS = 10;
    public static final double MIN_SHOT = 1.5;
    public static final int MAX_CHARS = 4800;

    public static class Shot {
        public double from, to;
        public String text = "";
    }

    public static class Prompt {
        public String id = "";
        public int duration;
        public List<String> refs = new ArrayList<>();
        public Map<String, String> roles = new LinkedHashMap<>();
        public String audio = "";
        public String staging = "";
        public List<Shot> shots = new ArrayList<>();
        public double hold;
    }

    private static final String CHAR_NOTE = "(character image: take face, hair, body and clothes from it; each person appears once; ignore the image background)";
    private static final String LOC_NOTE = "(location only; take no people from it)";
    private static final String NO_TEXT = "No subtitles, no captions, no text laid over the picture.";

    private static final Pattern SIDE = Pattern.compile("\\b(LEFT|RIGHT)\\b");
    private static final Pattern PERSON_SHOT = Pattern.compile("(?i)\\b(close-up|close up|over-the-shoulder|over the shoulder)\\b");
    private static final Pattern INSERT = Pattern.compile("(?i)^\\s*(extreme )?close insert|^\\s*insert\\b");
    private static final Pattern FRAME_SIDE = Pattern.compile("(?i)frame (left|right)|(left|right) (half|third|foreground|edge|side) of the frame|"
            + "\\b(left|right) half\\b|\\b(left|right) foreground\\b|\\bin the centre\\b|\\bin the center\\b");
    private static final Pattern FORBIDDEN = Pattern.compile("(?i)\\bcaption|subtitle|eye ?line\\b|same spot as shot|@image|\\bshot \\d+\\b");
    private static final Pattern SIZE = Pattern.compile("(?i)^\\s*(flashback\\b.*?\\.\\s*)?(.{0,60}?)(extreme wide|wide|full|medium|close|insert|over-the-shoulder|two-shot|three-shot|establishing)");

    /** Lỗi của một prompt (rỗng = đạt). refIds = mọi ID có trong file reference của dự án. */
    public static List<String> validate(Prompt p, Set<String> refIds) {
        List<String> e = new ArrayList<>();
        String id = p.id == null || p.id.isBlank() ? "(không id)" : p.id;
        if (!DURATIONS.contains(p.duration)) e.add(id + ": duration " + p.duration + " không thuộc 4/6/8/10/15");
        if (p.refs.isEmpty() || p.refs.size() > MAX_REFS) e.add(id + ": cần 1–" + MAX_REFS + " ảnh, đang " + p.refs.size());
        if (new HashSet<>(p.refs).size() != p.refs.size()) e.add(id + ": refs bị trùng");
        if (p.refs.stream().noneMatch(r -> r.startsWith("LOC-"))) e.add(id + ": thiếu ảnh bối cảnh LOC-");
        for (String r : p.refs) {
            if (!refIds.contains(r)) e.add(id + ": " + r + " không có trong file reference");
            if (blank(p.roles.get(r))) e.add(id + ": thiếu roles cho " + r);
        }
        for (String r : p.roles.keySet()) if (!p.refs.contains(r)) e.add(id + ": roles có " + r + " nhưng refs không có");
        if (blank(p.audio)) e.add(id + ": thiếu audio");
        if (blank(p.staging) || !SIDE.matcher(p.staging).find()) e.add(id + ": staging phải ghi phía khung bằng LEFT / RIGHT (chữ hoa)");
        if (p.shots.isEmpty() || p.shots.size() > MAX_SHOTS) e.add(id + ": cần 1–" + MAX_SHOTS + " cú, đang " + p.shots.size());
        double t = 0;
        for (int i = 0; i < p.shots.size(); i++) {
            Shot s = p.shots.get(i);
            String w = id + " cú " + (i + 1);
            if (Math.abs(s.from - t) > 0.01) e.add(w + ": bắt đầu " + s.from + "s, phải " + t + "s (liền mạch từ 0)");
            if (s.to - s.from < MIN_SHOT - 0.01) e.add(w + ": dài " + (s.to - s.from) + "s < " + MIN_SHOT + "s");
            t = s.to;
            String x = s.text == null ? "" : s.text;
            if (x.isBlank()) { e.add(w + ": trống"); continue; }
            if (!SIZE.matcher(x).find()) e.add(w + ": phải mở đầu bằng cỡ cảnh (Wide / Medium / Close-up / Insert / Over-the-shoulder …)");
            if (PERSON_SHOT.matcher(x).find() && !INSERT.matcher(stripFlashback(x)).find() && !FRAME_SIDE.matcher(x).find())
                e.add(w + ": cận / qua vai phải ghi người ở nửa nào của khung và nhìn về frame LEFT / RIGHT");
            if (FORBIDDEN.matcher(x).find()) e.add(w + ": có chữ cấm (caption / subtitle / eye line / same spot as shot / @Image / số cú)");
        }
        if (FORBIDDEN.matcher(p.staging + " " + p.audio).find()) e.add(id + ": staging/audio có chữ cấm (caption / subtitle / eye line …)");
        if (!p.shots.isEmpty() && Math.abs(t - p.hold) > 0.01) e.add(id + ": cú cuối kết thúc " + t + "s nhưng hold = " + p.hold + "s");
        double tail = p.duration - p.hold;
        if (tail < 0.99 || tail > 5.01) e.add(id + ": khung giữ cuối phải 1–5s (duration " + p.duration + ", hold " + p.hold + ")");
        if (e.isEmpty() && text(1, p).length() > MAX_CHARS) e.add(id + ": prompt dài " + text(1, p).length() + " ký tự > " + MAX_CHARS);
        return e;
    }

    /** Cột "ID reference": "@Image N = ID" theo đúng thứ tự upload. */
    public static String binding(Prompt p) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < p.refs.size(); i++) sb.append(i == 0 ? "" : "\n").append("@Image ").append(i + 1).append(" = ").append(p.refs.get(i));
        return sb.toString();
    }

    /** Chữ prompt hoàn chỉnh (cột "Prompt Seedance", có tiền tố "n. " như bản gốc). */
    public static String text(int n, Prompt p) {
        StringBuilder sb = new StringBuilder();
        sb.append(n).append(". Cinematic live-action drama, 16:9, requested duration ").append(p.duration)
          .append(" seconds. Use the images as identity and set references, not as starting frames.\n");
        for (int i = 0; i < p.refs.size(); i++) {
            String r = p.refs.get(i), role = p.roles.getOrDefault(r, "").strip();
            if (role.endsWith(".")) role = role.substring(0, role.length() - 1);
            String note = r.startsWith("CHAR-") ? (role.toLowerCase(Locale.ROOT).contains("only inside") ? "" : " " + CHAR_NOTE)
                    : r.startsWith("LOC-") ? " " + LOC_NOTE : " (prop)";
            sb.append(i == 0 ? "" : " ").append("@Image ").append(i + 1).append(" is ").append(role).append(note).append('.');
        }
        sb.append("\n\nAudio: ").append(p.audio.strip()).append(' ').append(NO_TEXT).append("\n\n");
        sb.append("FIXED STAGING — keep it in every shot: ").append(p.staging.strip()).append("\n\n");
        for (Shot s : p.shots) sb.append('[').append(num(s.from)).append('-').append(num(s.to)).append("s] ").append(s.text.strip()).append('\n');
        sb.append('[').append(num(p.hold)).append('-').append(p.duration).append("s] Final hold: keep the last shot to the end — same camera, framing, set and people; no new cut, action or dialogue; only breathing and ambient movement.\n\n");
        sb.append("Every shot: static camera unless the shot says it moves; one action per shot; nobody changes place unless the shot says so; nobody new enters. Real skin texture, natural real-time movement.");
        return sb.toString();
    }

    static String num(double v) {
        return v == Math.rint(v) ? String.valueOf((long) v) : String.valueOf(v);
    }

    private static String stripFlashback(String x) {
        return x.replaceFirst("(?i)^\\s*flashback\\b[^.]*\\.[^.]*\\.\\s*", "").replaceFirst("(?i)^\\s*flashback\\b[^.]*\\.\\s*", "");
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }
}
