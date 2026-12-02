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
            ACTING PROFILE (how this person behaves on camera; read by the video planner so that every character acts like themselves, never \
            put into the video prompt). Labels and their meaning:
              Pressure    — how this person pushes or holds on when pressed: what the body, hands, eyes and voice do; and ONE thing they never do \
            ("never raises his voice", "never begs").
              Countered   — what they do when someone blocks or answers back; how they differ with the people who matter to them \
            ("with her son: softer, says 'baby'").
              Falls       — how they lose ground or come apart, in visible behaviour.
              Returns     — how they come back after a loss (only when the story gives a comeback).
              Breaks when — the one thing that makes them drop their usual way (only when the story gives it).
              Mask        — the face and the habits they show the world: two or three small tells of their own (a habit of the hands, the way \
            they look or avoid looking, a rhythm of speech).
            Rules:
            - Every character who speaks gets Pressure, Countered, Falls and Mask; Returns and Breaks when only where the story supports them. A \
            minor role (a few lines) gets Pressure and Mask only, one short clause each.
            - Take it from the writer's character file (Under pressure / When blocked / When they lose ground / With X / Flaw / Voice / Wants / \
            Fears) and from what the person does in the script. Keep its meaning; where the sources are silent, propose something that fits the \
            role and end that line with " (proposed)".
            - Write behaviour an actor can play and a camera can see: body, hands, eyes, distance, voice, rhythm — not adjectives about the soul.
            - Make the people different: no two characters share a wording or a default reaction (not everyone "cold and hard"). Hero and \
            villain hold power in different ways; two villains are not the same villain (control and false care, performed injury, paternal \
            authority, procedure as cover are different acts).
            - English, one line per label, at most 45 words each. Never empty: leave a label out instead.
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
