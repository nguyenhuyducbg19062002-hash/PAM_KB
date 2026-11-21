package studio.script;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Bản Java của short-drama/scripts/estimate_runtime.py (Writer Pipeline v0.1), giữ nguyên hằng số và cách đếm.
 * Lời nói ÷ 90 là ước tính chính; chữ biểu diễn ÷ 200 là chặn trên. Cả hai là giả định, chưa đo trên video.
 */
public final class RuntimeEstimator {
    private RuntimeEstimator() {}

    public static final int SPOKEN_WPM = 90;
    public static final int TOTAL_WPM = 200;
    public static final double TOLERANCE_MIN = 0.5;

    private static final Pattern DIALOGUE_LINE = Pattern.compile("^\\*\\*[A-Z][^*]*\\*\\*");
    private static final Pattern QUOTE = Pattern.compile("\"([^\"]+)\"");
    private static final Pattern RUNTIME = Pattern.compile("Est\\. Runtime:\\s*~?\\s*([0-9]+(?:\\.[0-9]+)?)");
    private static final Pattern RULE = Pattern.compile("^---\\s*$", Pattern.MULTILINE);
    private static final String[] FORMAT_PREFIXES = {"## Scene", "**INT.", "**EXT.", "**Characters:", "♪", "> 🎣", "> 📺"};

    /** total = mọi chữ của phần thân; performed = thoại + hành động + ghi chú; spoken = chữ trong ngoặc kép của dòng thoại */
    public record Result(int total, int performed, int spoken, double est, Double declared, String verdict) {}

    /** Phần thân: mọi thứ sau dòng '---' đầu tiên (khối đầu tập kết thúc ở đó). */
    static String bodyOf(String text) {
        Matcher m = RULE.matcher(text);
        return m.find() ? text.substring(m.end()) : text;
    }

    static int words(String s) {
        String t = s.strip();
        return t.isEmpty() ? 0 : t.split("\\s+").length;
    }

    static int performed(String text) {
        int n = 0;
        for (String line : bodyOf(text).split("\n", -1)) {
            String s = line.strip();
            if (s.isEmpty() || s.equals("---") || startsWithAny(s)) continue;
            n += words(DIALOGUE_LINE.matcher(s).replaceFirst(""));
        }
        return n;
    }

    private static boolean startsWithAny(String s) {
        for (String p : FORMAT_PREFIXES) if (s.startsWith(p)) return true;
        return false;
    }

    public static Result estimate(String text) {
        text = text.replace("\r\n", "\n");
        String body = bodyOf(text);
        int total = words(body), spoken = 0;
        for (String line : body.split("\n", -1)) {
            if (!DIALOGUE_LINE.matcher(line).find()) continue;
            Matcher q = QUOTE.matcher(line);
            while (q.find()) spoken += words(q.group(1));
        }
        int perf = performed(text);
        double est = Math.max((double) spoken / SPOKEN_WPM, (double) perf / TOTAL_WPM);
        Matcher d = RUNTIME.matcher(text);
        Double decl = d.find() ? Double.valueOf(d.group(1)) : null;
        String verdict = decl == null ? "no Est. Runtime"
                : est > decl + TOLERANCE_MIN ? String.format(Locale.ROOT, "OVER by %.1f min", est - decl) : "ok";
        return new Result(total, perf, spoken, est, decl, verdict);
    }

    /** Ghi đè dòng "Est. Runtime" bằng est min (bước duy nhất được làm sau khi viết xong và trước khi đóng băng). */
    public static String withRuntime(String text, double est) {
        String line = String.format(Locale.ROOT, "Est. Runtime: ~%.1f min", est);
        Matcher m = Pattern.compile("^Est\\. Runtime:.*$", Pattern.MULTILINE).matcher(text);
        if (m.find()) return text.substring(0, m.start()) + line + text.substring(m.end());
        int nl = text.indexOf('\n');
        return nl < 0 ? text + "\n" + line + "\n" : text.substring(0, nl + 1) + line + "\n" + text.substring(nl + 1);
    }
}
