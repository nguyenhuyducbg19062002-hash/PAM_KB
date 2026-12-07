package studio.script;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Diễn xuất theo tính cách (02/12/2026, feedback sếp mục 3 "nhân vật nào cũng diễn na ná nhau").
 *
 * Engine Omni phân biệt cách diễn từng người bằng các nhãn hành vi trong characters.md (Pressure / Countered / Falls / Returns / Breaks when / Mask —
 * parse-source.mjs đọc vào `behavior`, planner dùng, không in vào prompt). Trước bản này Cầu nối và Nhập bộ biên kịch chỉ ghi Voice → mọi dự án thật
 * (ide-28 → 32) có 0 dòng hành vi, planner chỉ còn thể loại để bám → ai cũng "cold / hard / contempt". Lớp này giữ: tên nhãn, luật viết cho Claude,
 * và bộ đọc hồ sơ để báo cáo KIEM-TRA-DIEN-XUAT.md.
 */
public final class Acting {
    private Acting() {}

    /** nhãn engine (đúng chữ parse-source.mjs PLAIN_LABELS) → khóa JSON */
    public static final Map<String, String> LABELS = new LinkedHashMap<>();
    static {
        LABELS.put("Pressure", "pressure");
        LABELS.put("Countered", "countered");
        LABELS.put("Falls", "falls");
        LABELS.put("Returns", "returns");
        LABELS.put("Breaks when", "breaksWhen");
        LABELS.put("Mask", "mask");
    }

    /** luật viết hồ sơ diễn (tiếng Anh, chèn vào prompt Cầu nối / Nhập bộ biên kịch) */
    public static final String PROFILE_RULES = """
            ACTING PROFILE (camera behavior for the video planner; never put into the video prompt):
              Pressure    — how they push/hold when pressed (body, hands, eyes, voice) + ONE thing they never do.
              Countered   — response when blocked or with key people.
              Falls       — visible behavior when losing ground.
              Returns     — comeback behavior (only if scripted).
              Breaks when — trigger that drops their mask (only if scripted).
              Mask        — 2–3 distinct outward tells (hand habit, gaze, speech rhythm).
            Rules:
            - Speaking roles need Pressure, Countered, Falls, Mask (minor roles: Pressure + Mask only). Add Returns/Breaks when only if scripted.
            - Derive from source character/script; if silent, propose fitting behavior ending with " (proposed)".
            - Write playable physical/vocal behavior (not abstract adjectives), distinct per character (never generic "cold and hard" for everyone).
            - English, one line per label, ≤ 45 words each; omit empty labels.
            """;

    // ------------------------------------------------------------------ đọc hồ sơ (cho báo cáo)

    /** hồ sơ diễn của một nhân vật: tên hiển thị, Voice, các nhãn hành vi */
    public record Profile(String id, String name, String voice, Map<String, String> behavior) {
        public String all() { return (voice + " " + String.join(" ", behavior.values())).toLowerCase(Locale.ROOT); }
    }

    private static final Pattern LEGACY_HEAD = Pattern.compile("^##\\s+(.+?)\\s+[—–-]\\s+.+$");
    private static final Pattern C_HEAD = Pattern.compile("^#{2,4}\\s+(CHAR-[A-Z0-9-]+)\\s+[—–-]+\\s+(.+?)\\s*$");
    private static final Pattern LABEL = Pattern.compile("^\\**\\s*(Id|Voice|Pressure|Countered|Falls|Returns|Breaks when|Mask)\\s*:?\\**\\s*:?\\s*(.*)$");

    /** đọc characters.md (cả dạng "## TÊN — TUỔI" lẫn "### CHAR-ID — TÊN") */
    public static List<Profile> parse(String md) {
        List<Profile> out = new ArrayList<>();
        String id = null, name = null, voice = "";
        Map<String, String> b = new LinkedHashMap<>();
        for (String raw : (md == null ? "" : md).replace("\r", "").split("\n")) {
            String t = raw.strip();
            Matcher c = C_HEAD.matcher(t), l = LEGACY_HEAD.matcher(t);
            boolean head = c.matches() || (l.matches() && !t.startsWith("###"));
            if (head) {
                if (name != null) out.add(new Profile(id, name, voice, b));
                b = new LinkedHashMap<>();
                voice = "";
                if (c.matches()) { id = c.group(1); name = c.group(2).strip(); }
                else { name = l.group(1).strip(); id = null; }
                continue;
            }
            if (name == null) continue;
            Matcher m = LABEL.matcher(t);
            if (!m.matches()) continue;
            String k = m.group(1), v = m.group(2).replaceAll("^\\*+\\s*", "").strip();
            if (k.equals("Id")) id = v;
            else if (k.equals("Voice")) voice = v;
            else if (!v.isEmpty()) b.put(LABELS.get(k), v);
        }
        if (name != null) out.add(new Profile(id, name, voice, b));
        return out;
    }

    /** tên ngắn mà prompt video dùng cho người này (tên đầu, như "Margaret") */
    public static String shortName(Profile p) {
        String n = p.name().replaceAll("\\(.*?\\)", "").strip();
        if (p.id() != null && p.id().startsWith("CHAR-")) {
            String fromId = p.id().substring(5).split("-")[0];
            for (String w : n.split("\\s+")) if (w.equalsIgnoreCase(fromId)) return cap(w);
        }
        String[] w = n.split("\\s+");
        String first = w.length > 1 && w[0].matches("(?i)(mr|mrs|ms|miss|dr|det|special|agent|big|old|young)\\.?") ? w[w.length > 2 ? 2 : 1] : w[0];
        return cap(first);
    }

    private static String cap(String w) {
        return w.isEmpty() ? w : w.substring(0, 1).toUpperCase(Locale.ROOT) + w.substring(1).toLowerCase(Locale.ROOT);
    }
}
