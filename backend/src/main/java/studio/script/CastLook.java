package studio.script;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Kiểm tạo hình nhân vật bằng code (không gọi Claude):
 * 1. Thị trường Mỹ (bộ luật market-us): vai chính không mang tạo hình gốc Phi, tỷ lệ cả dàn không lệch; vai chính phải ghi rõ màu da.
 * 2. Hai người cùng giới, tuổi gần nhau mà cùng màu tóc + cùng màu da (+ cùng độ dài tóc hoặc cách nhau ≤ 5 tuổi) → video
 *    text + ảnh tham chiếu dễ tráo mặt (IDEA 30: 14/14 người da nâu, tóc đen; thám tử 47 và bác sĩ 50 gần như một khuôn).
 * 3. Sau Omni: soát FINAL_VIDEO_PROMPTS.txt — cặp giống nhau đứng chung segment, tên nhân vật có trong hình mà không gắn ảnh,
 *    người nói không gắn ảnh, một người gắn hai lần.
 */
public final class CastLook {
    private CastLook() {}

    public static final String MARKET_US = "market-us";
    public static final String MD = "KIEM-TRA-NHAN-VAT.md";

    public record Person(String id, String name, String gender, int age, String look, String role, List<String> aliases) {}

    // ------------------------------------------------------------------ đọc characters.md (2 kiểu)

    private static final Pattern LEGACY = Pattern.compile("^##\\s+(.+?)\\s+[—–-]\\s+(\\d{1,3})\\s*$");
    private static final Pattern LAYOUT_C = Pattern.compile("^###\\s+(CHAR-[A-Z0-9-]+)\\s+[—–-]\\s+(.+?)\\s*$");

    public static List<Person> parse(String md) {
        List<Person> out = new ArrayList<>();
        String[] lines = md.split("\r?\n");
        String id = null, name = null, role = "", look = "", facts = "";
        int age = -1;
        List<String> aliases = new ArrayList<>();
        for (int i = 0; i <= lines.length; i++) {
            String l = i < lines.length ? lines[i].strip() : null;
            Matcher a = l == null ? null : LEGACY.matcher(l), c = l == null ? null : LAYOUT_C.matcher(l);
            boolean head = l != null && (a.matches() || c.matches());
            if (l == null || head) {
                if (name != null) out.add(new Person(id, name, gender(facts + " " + look), age, look, role, List.copyOf(aliases)));
                if (l == null) break;
                aliases = new ArrayList<>();
                role = look = facts = "";
                age = -1;
                if (a.matches()) { name = a.group(1).strip(); age = Integer.parseInt(a.group(2)); id = ""; }
                else { id = c.group(1); name = c.group(2).strip(); }
                continue;
            }
            if (name == null) continue;
            String v = l.replace("**", "");
            if (v.startsWith("Id:")) id = v.substring(3).strip();
            else if (v.startsWith("Aliases:")) for (String x : v.substring(8).split(",")) { if (!x.isBlank()) aliases.add(x.strip()); }
            else if (v.startsWith("Visual:")) look = v.substring(7).strip();
            else if (v.startsWith("Appearance:")) look = v.substring(11).strip();
            else if (v.startsWith("Script facts:")) {
                facts = v.substring(13).strip();
                role = facts;
                Matcher m = Pattern.compile("(\\d{1,3})\\s*(?:years? old|-year-old)").matcher(facts);
                if (m.find()) age = Integer.parseInt(m.group(1));
            } else if (role.isEmpty() && !v.isEmpty() && !v.contains(":") && !v.startsWith("-")) role = v;
        }
        return out;
    }

    static String gender(String t) {
        String s = " " + t.toLowerCase(Locale.ROOT) + " ";
        int w = count(s, "\\b(woman|girl|she|her|female|mother|wife|daughter)\\b"), m = count(s, "\\b(man|boy|he|his|him|male|father|husband|son)\\b");
        return w > m ? "woman" : m > w ? "man" : "";
    }

    private static int count(String s, String re) {
        Matcher m = Pattern.compile(re).matcher(s);
        int n = 0;
        while (m.find()) n++;
        return n;
    }

    // ------------------------------------------------------------------ nét nhận diện

    private static final String HAIR_NOUN = "(?:hair|curls|waves|bob|bun|ponytail|braids?|crop|pixie|locks|updo|fade|buzz ?cut|crew ?cut|mane)";
    private static final Pattern HAIR_COLOUR = Pattern.compile("\\b(platinum|blonde?|golden|honey|sandy|strawberry|auburn|red|copper|ginger|chestnut|brunette|light brown|dark brown|brown|mousy|jet[- ]black|black|grey|gray|silver|white|salt-and-pepper)\\b"
            + "(?:[\\s,-]+[a-z-]+){0,3}?[\\s,-]+" + HAIR_NOUN, Pattern.CASE_INSENSITIVE);
    private static final Pattern HAIR_AFTER = Pattern.compile("\\bhair\\s+(?:is\\s+|of\\s+)?(platinum|blonde?|golden|honey|auburn|red|copper|chestnut|brown|black|grey|gray|silver|white)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern SKIN = Pattern.compile("\\b((?:[a-z-]+[\\s-]){0,2}?)(?:skin|complexion)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern AFRICAN = Pattern.compile("\\bBlack (?:American|British|woman|man|girl|boy|actor|actress)\\b|\\bAfrican\\b|\\bAfro-|\\bebony\\b|\\bcoily\\b|\\bkinky\\b|\\bafro\\b|box braids|cornrows|\\blocs\\b|dreadlocks",
            Pattern.CASE_INSENSITIVE);

    static String hairColour(String look) {
        Matcher m = HAIR_COLOUR.matcher(look);
        String c = m.find() ? m.group(1) : null;
        if (c == null) { Matcher b = HAIR_AFTER.matcher(look); if (b.find()) c = b.group(1); }
        if (c == null) return "";
        c = c.toLowerCase(Locale.ROOT);
        if (c.matches("platinum|blonde?|golden|honey|sandy|strawberry")) return "blonde";
        if (c.matches("auburn|red|copper|ginger")) return "red";
        if (c.matches("chestnut|brunette|light brown|dark brown|brown|mousy")) return "brown";
        if (c.matches("jet[- ]black|black")) return "black";
        return "grey";
    }

    static String hairLength(String look) {
        String s = look.toLowerCase(Locale.ROOT);
        if (s.matches("(?s).*\\b(bald|shaved head|shaven head)\\b.*")) return "bald";
        if (s.matches("(?s).*\\b(bun|ponytail|updo|chignon|twist|tied (?:back|up|low))\\b.*")) return "tied";
        if (s.matches("(?s).*\\b(waist-length|long)\\b[^.]{0,30}\\bhair\\b.*|(?s).*\\bhair[^.]{0,20}\\b(past|below) (?:her|his|the) shoulders\\b.*")) return "long";
        if (s.matches("(?s).*\\bshoulder[- ]length\\b.*|(?s).*\\b(?:hair|falls?|curls|waves|bob)\\b[^.]{0,30}\\bshoulders\\b.*")) return "shoulder";
        if (s.matches("(?s).*\\b(chin-length|chin length|bob|lob)\\b.*")) return "chin";
        if (s.matches("(?s).*\\b(short|cropped|pixie|buzz|crew cut|fade|close-cropped)\\b.*")) return "short";
        return "";
    }

    static String skin(String look) {
        Matcher m = SKIN.matcher(look);
        while (m.find()) {
            String w = m.group(1).toLowerCase(Locale.ROOT);
            if (w.isBlank()) continue;
            if (w.matches(".*\\b(brown|caramel|mahogany|umber|ebony|cocoa)\\b.*")) return w.matches(".*\\b(deep|dark|rich|ebony)\\b.*") ? "deep" : "brown";
            if (w.matches(".*\\b(deep|dark|rich)\\b.*")) return "deep";
            if (w.matches(".*\\b(fair|pale|light|porcelain|rosy|pink|freckled|ivory|peach)\\b.*")) return "light";
            if (w.matches(".*\\b(olive|tan|tanned|golden|medium|beige|warm)\\b.*")) return "olive";
        }
        return "";
    }

    static String beard(String look) {
        String s = look.toLowerCase(Locale.ROOT);
        if (s.matches("(?s).*\\bclean-shaven\\b.*|(?s).*\\bno beard\\b.*")) return "none";
        if (s.matches("(?s).*\\b(full beard|beard)\\b.*")) return "beard";
        if (s.matches("(?s).*\\b(stubble|goatee|moustache|mustache)\\b.*")) return "light";
        return "";
    }

    static boolean africanCoded(Person p) {
        return AFRICAN.matcher(p.look()).find() || "deep".equals(skin(p.look())) || "brown".equals(skin(p.look()));
    }

    // ------------------------------------------------------------------ luật

    /** Hai người dễ bị tráo trong video (text + ảnh tham chiếu). */
    static boolean alike(Person a, Person b) {
        if (a.gender().isEmpty() || !a.gender().equals(b.gender())) return false;
        if (a.age() > 0 && b.age() > 0 && Math.abs(a.age() - b.age()) > 12) return false;
        String ha = hairColour(a.look()), hb = hairColour(b.look()), sa = skin(a.look()), sb = skin(b.look());
        if (ha.isEmpty() || sa.isEmpty() || !ha.equals(hb) || !sa.equals(sb)) return false;
        String la = hairLength(a.look()), lb = hairLength(b.look());
        boolean closeAge = a.age() > 0 && b.age() > 0 && Math.abs(a.age() - b.age()) <= 5;
        if (!(la.equals(lb) && !la.isEmpty()) && !closeAge) return false;
        if ("man".equals(a.gender())) { // đàn ông: râu khác hẳn thì vẫn tách được
            String ba = beard(a.look()), bb = beard(b.look());
            if (!ba.isEmpty() && !bb.isEmpty() && !ba.equals(bb) && !closeAge) return false;
        }
        return true;
    }

    public static List<String[]> alikePairs(List<Person> people) {
        List<String[]> out = new ArrayList<>();
        for (int i = 0; i < people.size(); i++)
            for (int j = i + 1; j < people.size(); j++)
                if (alike(people.get(i), people.get(j))) out.add(new String[]{people.get(i).name(), people.get(j).name()});
        return out;
    }

    private static final Pattern LEAD = Pattern.compile("\\b(lead|protagonist|heroine|hero|antagonist|villain|main character|mistress)\\b", Pattern.CASE_INSENSITIVE);

    /**
     * Vai chính: dòng vai trò ghi lead / protagonist / villain / mistress, cộng 2 người được vai khác nhắc tới nhiều nhất (≥ 2 lần)
     * — danh mục bộ biên kịch xếp theo mã A→Z nên không lấy theo thứ tự. Không suy được gì thì lấy 2 người đầu.
     */
    static Set<Person> leads(List<Person> people) {
        Set<Person> out = new LinkedHashSet<>();
        for (Person p : people) if (LEAD.matcher(p.role()).find()) out.add(p);
        Map<Person, Integer> refs = new LinkedHashMap<>();
        for (Person p : people) {
            String first = p.name().replaceAll("^(?:Dr|Mr|Mrs|Ms|Detective|Officer)\\.?\\s+", "").split("\\s+")[0];
            if (first.length() < 3) continue;
            Pattern w = Pattern.compile("\\b" + Pattern.quote(first) + "\\b");
            int n = 0;
            for (Person o : people) if (o != p && w.matcher(o.role()).find()) n++;
            if (n >= 2) refs.put(p, n);
        }
        refs.entrySet().stream().sorted((a, b) -> b.getValue() - a.getValue()).limit(2).forEach(e -> out.add(e.getKey()));
        if (out.isEmpty()) out.addAll(people.subList(0, Math.min(2, people.size())));
        return out;
    }

    /** Vấn đề tạo hình, viết bằng tiếng Anh để đưa lại cho Claude sửa. Rỗng = đạt. */
    public static List<String> issues(List<Person> people, boolean us) {
        List<String> bad = new ArrayList<>();
        if (us && !people.isEmpty()) {
            int flagged = 0;
            Set<Person> leads = leads(people);
            for (Person p : people) {
                boolean lead = leads.contains(p);
                boolean af = africanCoded(p);
                if (af) flagged++;
                if (lead && af)
                    bad.add(p.name() + " is a lead: the US-market casting makes leads White American (fair / light / olive skin) — rewrite ethnicity, "
                            + "skin tone and hair; keep name, age, build and the rest.");
                else if (lead && skin(p.look()).isEmpty())
                    bad.add(p.name() + " is a lead: state ethnicity and skin tone explicitly (e.g. \"a White American woman with fair skin\").");
            }
            int limit = (int) Math.ceil(people.size() * 0.3);
            if (flagged > limit)
                bad.add(flagged + " of " + people.size() + " characters are written with dark / brown skin or African-coded features; the US-market "
                        + "casting allows at most " + limit + " (supporting roles only) — recast the others as White American, keeping names, ages and roles.");
        }
        for (String[] pr : alikePairs(people))
            bad.add(pr[0] + " and " + pr[1] + " are the same sex, close in age, with the same hair colour and skin tone: a text + reference-image "
                    + "video model will swap their faces. Make them clearly different at a glance: a different hair colour AND a different hair "
                    + "length or style (and for men a different beard), keeping what the source states about age and role.");
        return bad;
    }

    public static List<String> issues(Path charactersMd, boolean us) throws Exception {
        if (!Files.exists(charactersMd)) return List.of();
        return issues(parse(Files.readString(charactersMd, StandardCharsets.UTF_8)), us);
    }

    // ------------------------------------------------------------------ sau Omni: prompt video

    public record PromptIssue(int segment, String kind, String text) {}

    private static final Pattern SEG = Pattern.compile("\\n(?=\\d+\\. GENERATION GOAL)");
    private static final Pattern BINDING = Pattern.compile("REFERENCE BINDING (.*?) SCENE STATE", Pattern.DOTALL);
    private static final Pattern BOUND = Pattern.compile("@([A-Z0-9-]+) = ([^(]+?) \\(");
    private static final Pattern SPEAKER = Pattern.compile("Dialogue: - ([A-Z][\\w.' -]+?),");
    private static final Pattern QUOTED = Pattern.compile("\"[^\"]*\"|“[^”]*”");

    public static List<PromptIssue> scanPrompts(String prompts, List<Person> people) {
        List<PromptIssue> out = new ArrayList<>();
        Map<String, Person> byName = new HashMap<>();
        for (Person p : people) {
            byName.put(p.name().toLowerCase(Locale.ROOT), p);
            for (String a : p.aliases()) byName.putIfAbsent(a.toLowerCase(Locale.ROOT), p);
            String first = p.name().split("\\s+")[0];
            byName.putIfAbsent(first.toLowerCase(Locale.ROOT), p);
        }
        Set<String> alike = new HashSet<>();
        for (String[] pr : alikePairs(people)) alike.add(pr[0] + "|" + pr[1]);
        String[] segs = SEG.split(prompts);
        for (int i = 0; i < segs.length; i++) {
            String s = segs[i];
            int no = i + 1;
            Matcher bm = BINDING.matcher(s);
            if (!bm.find()) continue;
            List<Person> bound = new ArrayList<>();
            Set<String> boundNames = new HashSet<>();
            Matcher b = BOUND.matcher(bm.group(1));
            while (b.find()) {
                if (!b.group(1).startsWith("CHAR")) continue;
                String n = b.group(2).strip();
                if (!boundNames.add(n.toLowerCase(Locale.ROOT))) out.add(new PromptIssue(no, "DUP", n + " được gắn 2 ảnh tham chiếu trong cùng segment — video có thể ra 2 người giống nhau"));
                Person p = byName.get(n.toLowerCase(Locale.ROOT));
                if (p != null && !bound.contains(p)) bound.add(p);
            }
            for (int x = 0; x < bound.size(); x++)
                for (int y = x + 1; y < bound.size(); y++) {
                    String a = bound.get(x).name(), c = bound.get(y).name();
                    if (alike.contains(a + "|" + c) || alike.contains(c + "|" + a))
                        out.add(new PromptIssue(no, "ALIKE", a + " và " + c + " cùng giới, tuổi gần, cùng màu tóc + màu da, đứng chung segment — dễ tráo mặt"));
                }
            String body = SPEAKER.matcher(QUOTED.matcher(s.substring(bm.end())).replaceAll("\"\"")).replaceAll("Dialogue: - ,"); // người nói: soát riêng (SPEAKER)
            Set<Person> reported = new HashSet<>();
            for (Person p : people) {
                if (bound.contains(p)) continue;
                List<String> names = new ArrayList<>(p.aliases());
                names.add(p.name());
                names.sort(Comparator.comparingInt(String::length).reversed());
                for (String n : names)
                    if (n.length() > 2 && Pattern.compile("\\b" + Pattern.quote(n) + "\\b").matcher(body).find() && reported.add(p)) {
                        out.add(new PromptIssue(no, "UNBOUND", p.name() + " có trong mô tả hình (“" + n + "”) nhưng không gắn ảnh tham chiếu — Veo sẽ tự bịa mặt"));
                        break;
                    }
            }
            Matcher sp = SPEAKER.matcher(s);
            while (sp.find()) {
                String n = sp.group(1).strip();
                Person p = byName.get(n.toLowerCase(Locale.ROOT));
                if (p != null && !bound.contains(p) && reported.add(p))
                    out.add(new PromptIssue(no, "SPEAKER", n + " nói trong segment nhưng không gắn ảnh tham chiếu"));
            }
        }
        return out;
    }

    public static List<PromptIssue> scanDelivery(Path dest, Path charactersMd) throws Exception {
        Path f = dest.resolve("FINAL_VIDEO_PROMPTS.txt");
        if (!Files.exists(f) || !Files.exists(charactersMd)) return List.of();
        return scanPrompts(Files.readString(f, StandardCharsets.UTF_8), parse(Files.readString(charactersMd, StandardCharsets.UTF_8)));
    }

    public static void write(List<PromptIssue> issues, List<String> design, Path dest) throws Exception {
        StringBuilder sb = new StringBuilder("# Kiểm nhân vật trong prompt video\n\n");
        sb.append("Soát bằng code: FINAL_VIDEO_PROMPTS.txt đối chiếu input/characters.md.\n\n");
        sb.append("- ALIKE: hai người trông giống nhau đứng chung segment — nguy cơ tráo mặt\n");
        sb.append("- UNBOUND: tên nhân vật có trong mô tả hình mà không gắn ảnh tham chiếu\n");
        sb.append("- SPEAKER: người nói không gắn ảnh tham chiếu\n- DUP: một người gắn hai ảnh\n\n");
        if (!design.isEmpty()) {
            sb.append("## Tạo hình (characters.md)\n\n");
            for (String d : design) sb.append("- ").append(d).append('\n');
            sb.append('\n');
        }
        sb.append("## Segment cần xem (").append(issues.size()).append(")\n\n");
        if (issues.isEmpty()) sb.append("Không có.\n");
        for (PromptIssue i : issues) sb.append("- Segment ").append(i.segment()).append(" · ").append(i.kind()).append(" · ").append(i.text()).append('\n');
        Files.writeString(dest.resolve(MD), sb.toString(), StandardCharsets.UTF_8);
    }
}
