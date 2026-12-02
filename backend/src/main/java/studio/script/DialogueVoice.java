package studio.script;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Kiểm thoại có "giọng người nói" hay "máy đọc thông tin" (02/12/2026, góp ý: thoại tinh gọn quá mức, thiếu thán từ, cảm xúc tự nhiên).
 * Chỉ báo, không chặn, không ghi file: đọc thoại dạng {@code **TÊN** (ghi chú) "lời"} của một tập hay cả kịch bản và trả các cảnh báo:
 * <ul>
 *   <li>LOW   tỷ lệ câu có nét nói thật (thán từ / gọi tên ở đầu câu, câu bỏ dở, câu hỏi, câu cảm thán) dưới 35% (từ 8 câu trở lên)</li>
 *   <li>TELE  câu kiểu điện tín: từ 3 mẩu cụt (≤ 3 chữ) trở lên, không có từ rút gọn ("Buttermilk. Every Friday. Thirty years.")</li>
 *   <li>SOUND tiếng không lời nằm trong nháy kép ("(laughs)", "*sighs*", "[gasps]"), model video sẽ đọc to</li>
 *   <li>SAME  một câu kêu mở đầu dùng chung cho từ 3 nhân vật trở lên (mọi người cùng "Wait—")</li>
 * </ul>
 * Luật viết tương ứng: RulesStore.CRAFT mục 12.
 */
public final class DialogueVoice {
    private DialogueVoice() {}

    /** một dòng thoại: **TÊN** (ghi chú) "lời" — lời có thể bị chia bởi ghi chú chen giữa ("…—" (she looks up) "—…") */
    private static final Pattern LINE = Pattern.compile("(?m)^\\*\\*([A-Z][^*]*)\\*\\*\\s*(?:\\([^)]*\\)\\s*)?(\".+)$");
    private static final Pattern QUOTED = Pattern.compile("\"([^\"]*)\"");
    static final Pattern INTERJECTION = Pattern.compile(
            "^(?:oh|ah|aw|uh|um|hm+|mm+(?:-hm+)?|huh|hey|well|wow|ugh|whoa|okay|ok|yeah|yes|no|nope|wait|gosh|lord|look|listen|"
                    + "come on|please|honey|baby|babe|sweetheart|mama|mom|dad|son|ha|haha|oh my gosh|oh my|man|girl|boy|"
                    + "excuse me|sorry|thank you|thanks|alright|all right|god)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern CONTRACTION = Pattern.compile("\\b\\w+['’](?:s|t|re|ll|ve|d|m)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern BROKEN = Pattern.compile("—|--|\\.\\.\\.|…");
    private static final Pattern SOUND = Pattern.compile(
            "[(\\[*]\\s*(?:\\w+\\s+)?(?:laugh|laughs|laughing|chuckle|chuckles|sigh|sighs|sighing|sob|sobs|sobbing|gasp|gasps|scoff|scoffs|"
                    + "giggle|giggles|cries|crying|sniff|sniffs|groan|groans|exhale|exhales|inhale|inhales)\\b[^)\\]*]*[)\\]*]", Pattern.CASE_INSENSITIVE);

    public record Line(String speaker, String text) {}
    public record Report(int lines, int spoken, List<String> telegrams, List<String> sounds, Map<String, Set<String>> shared) {
        public double rate() { return lines == 0 ? 1 : (double) spoken / lines; }
    }

    /** thoại của một đoạn kịch bản (một tập hay cả bản ghép) */
    static List<Line> lines(String md) {
        List<Line> out = new ArrayList<>();
        Matcher m = LINE.matcher(md == null ? "" : md.replace("\r\n", "\n"));
        while (m.find()) {
            StringBuilder t = new StringBuilder();
            Matcher q = QUOTED.matcher(m.group(2));
            while (q.find()) t.append(t.length() == 0 ? "" : " ").append(q.group(1).strip());
            if (t.length() > 0) out.add(new Line(m.group(1).strip().toUpperCase(Locale.ROOT), t.toString()));
        }
        return out;
    }

    /** câu có nét nói thật: mở bằng thán từ / lời gọi, hoặc có câu bỏ dở, câu hỏi, câu cảm thán, hoặc một mẩu mở đầu bằng thán từ */
    static boolean spoken(String t) {
        if (BROKEN.matcher(t).find() || t.contains("?") || t.contains("!")) return true;
        for (String part : t.split("(?<=[.,;:])\\s+")) if (INTERJECTION.matcher(part.strip()).find()) return true;
        return false;
    }

    /** câu kiểu điện tín: từ 3 mẩu câu trở lên mỗi mẩu ≤ 3 chữ, không có từ rút gọn */
    static boolean telegram(String t) {
        if (CONTRACTION.matcher(t).find()) return false;
        int shortBits = 0;
        for (String s : t.split("(?<=[.!?])\\s+")) {
            String w = s.strip();
            if (w.isEmpty()) continue;
            if (w.split("\\s+").length <= 3) shortBits++;
        }
        return shortBits >= 3;
    }

    /** câu kêu mở đầu (để tìm câu kêu dùng chung): "wait", "oh my gosh", … hoặc null */
    static String opener(String t) {
        Matcher m = INTERJECTION.matcher(t.strip());
        return m.find() ? m.group().toLowerCase(Locale.ROOT) : null;
    }

    public static Report scan(String md) {
        List<Line> ls = lines(md);
        int sp = 0;
        List<String> tele = new ArrayList<>(), sounds = new ArrayList<>();
        Map<String, Set<String>> who = new LinkedHashMap<>();
        for (Line l : ls) {
            if (spoken(l.text())) sp++;
            if (telegram(l.text())) tele.add(l.speaker() + ": " + l.text());
            if (SOUND.matcher(l.text()).find()) sounds.add(l.speaker() + ": " + l.text());
            String o = opener(l.text());
            // lời gọi riêng (mama, honey…) không tính là câu kêu dùng chung
            if (o != null && !o.matches("mama|mom|dad|son|honey|baby|babe|sweetheart|girl|boy|man|yes|no|okay|ok|alright|all right|sorry|thanks|thank you|please"))
                who.computeIfAbsent(o, k -> new LinkedHashSet<>()).add(l.speaker());
        }
        Map<String, Set<String>> shared = new LinkedHashMap<>();
        who.forEach((k, v) -> { if (v.size() >= 3) shared.put(k, v); });
        return new Report(ls.size(), sp, tele, sounds, shared);
    }

    /** cảnh báo tiếng Việt cho log; rỗng = ổn */
    public static List<String> warnings(Report r) {
        List<String> w = new ArrayList<>();
        if (r.lines() >= 8 && r.rate() < 0.35)
            w.add(String.format(Locale.ROOT, "chỉ %d/%d câu (%.0f%%) có nét nói thật (thán từ, câu bỏ dở, hỏi, kêu) — thoại đọc như máy (CRAFT mục 12 muốn khoảng 1/3 trở lên)",
                    r.spoken(), r.lines(), r.rate() * 100));
        if (!r.telegrams().isEmpty())
            w.add(r.telegrams().size() + " câu kiểu điện tín, vd. " + quote(r.telegrams()));
        if (!r.sounds().isEmpty())
            w.add(r.sounds().size() + " câu có tiếng không lời trong nháy kép (model video sẽ đọc to; đưa ra ngoặc ghi chú), vd. " + quote(r.sounds()));
        r.shared().forEach((k, v) -> w.add("câu kêu \"" + k + "\" dùng chung cho " + v.size() + " nhân vật (" + String.join(", ", v) + ") — mỗi người một kiểu (CRAFT mục 11, 12)"));
        return w;
    }

    private static String quote(List<String> xs) {
        return String.join(" · ", xs.subList(0, Math.min(2, xs.size()))) + (xs.size() > 2 ? " …" : "");
    }
}
