package studio.script;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Kiểm tạo hình nhân vật bằng code (không gọi Claude):
 * 1. Thị trường (bộ luật market-*, CastLook.MARKETS): vai chính đúng nhóm người của thị trường, ≥ 70% dàn có tên đúng nhóm; không chọn thị trường thì vai chính phải ghi rõ sắc tộc + màu da (luật nền BASE).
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

    // ------------------------------------------------------------------ thị trường

    /**
     * Một thị trường phát hành: người xem nhận ra dàn diễn viên và bối cảnh là "của mình".
     * ethnic: chữ sắc tộc bắt buộc có trong mô tả ngoại hình của vai chính (và ≥ 70% dàn có tên).
     * noAfricanLeads: vai chính không mang tạo hình gốc Phi / da nâu sẫm (Mỹ, Anh, châu Âu).
     */
    public record Market(String id, String name, String people, String example, Pattern ethnic, boolean noAfricanLeads, String rules) {}

    private static Pattern re(String s) { return Pattern.compile(s, Pattern.CASE_INSENSITIVE); }

    private static final String PERSON = "(?:[\\s-]+(?:American|British|Canadian|European|woman|man|girl|boy|lady|gentleman|teen|teenager))";

    private static String rules(String cast, String look, String voice, String setting, String avoid) {
        return "- Vai chính (nữ chính, nam chính, phản diện chính, tình địch) và các vai phụ có tên quan trọng: " + cast + "\n"
                + "- Vai phụ khác và quần chúng: phần lớn cùng nhóm người như trên, pha tự nhiên vài người gốc khác như ngoài đời ở nơi đó — tối đa khoảng 30% dàn nhân vật có tên, không bao giờ là vai chính.\n"
                + "- Mỗi nhân vật ghi rõ sắc tộc / quốc tịch và màu da trong mô tả ngoại hình.\n"
                + "- Tóc, trang điểm, trang phục: " + look + "\n"
                + "- Giọng nói: " + voice + " (trừ khi kịch bản ghi rõ giọng khác).\n"
                + "- Bối cảnh: " + setting + "\n"
                + "- Không dùng: " + avoid + "\n"
                + "- Nếu kịch bản / danh mục gốc ghi sắc tộc, màu da, kiểu tóc hoặc vùng miền khác với luật này: thay bằng tạo hình theo luật này. Giữ nguyên tên, tuổi, chiều cao, dáng người, vai trò, trang phục, quan hệ và thoại.";
    }

    public static final List<Market> MARKETS = List.of(
            new Market(MARKET_US, "Thị trường Mỹ — tạo hình nhân vật & bối cảnh", "White American", "a White American woman with fair skin",
                    re("\\b(?:White" + PERSON + "|Caucasian\\b|(?:Irish|Italian|German|Polish|Scandinavian)-American\\b)"), true,
                    rules("người Mỹ da trắng (White American), tầng lớp trung lưu / thượng lưu, nước da sáng (fair / light / olive).",
                            "kiểu Mỹ hiện đại — tóc vàng, nâu hạt dẻ, nâu, đỏ, đen, muối tiêu; quần áo công sở, đồ thường ngày, đồ dự tiệc kiểu Mỹ.",
                            "General American accent",
                            "nước Mỹ hiện đại — nhà ngoại ô kiểu Colonial / Craftsman có sân cỏ, biệt thự ở Connecticut, Westchester, Orange County; văn phòng kính ở downtown Chicago, Boston, Seattle, New York; diner, quán cà phê, bệnh viện, tòa án, đồn cảnh sát kiểu Mỹ; biển hiệu tiếng Anh, xe hơi không lộ logo, cây lá ôn đới, ánh sáng Bắc Mỹ.",
                            "bối cảnh nhiệt đới, chợ đường phố, nhà mái tôn, đường đất đỏ, cây cọ dày đặc (trừ khi kịch bản đặt ở Florida / California); đồ vật, hoa văn, trang phục mang chất châu Phi.")),
            new Market("market-uk", "Thị trường Anh / Ireland — tạo hình nhân vật & bối cảnh", "White British or Irish", "a White British woman with fair skin",
                    re("\\b(?:White" + PERSON + "|White (?:British|English|Irish|Scottish|Welsh)\\b|(?:British|English|Irish|Scottish|Welsh) (?:woman|man|girl|boy)\\b|Caucasian\\b)"), true,
                    rules("người Anh / Ireland da trắng (White British / Irish), nước da sáng (fair / light), tầng lớp trung lưu / thượng lưu.",
                            "kiểu Anh — tóc nâu, vàng tro, đỏ, đen; áo khoác len, trench coat, đồ công sở London, đồ dự tiệc kiểu Anh.",
                            "giọng Anh chuẩn (RP / London) hoặc giọng Ireland",
                            "nước Anh / Ireland hiện đại — nhà gạch terraced, biệt thự đồng quê, căn hộ London, văn phòng ở the City, pub, quán trà, bệnh viện NHS kiểu Anh (không logo), đường phố mưa, ánh sáng xám dịu.",
                            "bối cảnh nhiệt đới, chợ đường phố kiểu châu Phi / châu Á, xe tay lái trái, biển hiệu không phải tiếng Anh.")),
            new Market("market-eu", "Thị trường châu Âu (Pháp, Đức, Ý, Tây Ban Nha…) — tạo hình nhân vật & bối cảnh", "White European", "a White French woman with fair skin",
                    re("\\b(?:White" + PERSON + "|White (?:European|French|German|Italian|Spanish|Dutch|Polish|Portuguese)\\b|(?:French|German|Italian|Spanish|Dutch|Polish|Portuguese|Scandinavian|European) (?:woman|man|girl|boy)\\b|Caucasian\\b)"), true,
                    rules("người châu Âu da trắng theo nước nơi truyện diễn ra (Pháp, Đức, Ý, Tây Ban Nha…), nước da sáng hoặc ô liu.",
                            "kiểu châu Âu thanh lịch — tóc nâu, vàng, đen, muối tiêu; đồ công sở may đo, áo măng tô, khăn quàng, đồ dự tiệc châu Âu.",
                            "tiếng Anh giọng châu Âu nhẹ theo nước của nhân vật",
                            "châu Âu hiện đại — căn hộ phố cổ, biệt thự ven hồ, văn phòng kính, quán cà phê vỉa hè, nhà hàng, bệnh viện, tòa án kiểu châu Âu; đường đá, kiến trúc cổ, biển hiệu tiếng địa phương không lộ thương hiệu.",
                            "bối cảnh nhiệt đới, chợ đường phố kiểu châu Phi / châu Á, kiến trúc ngoại ô Mỹ.")),
            new Market("market-latam", "Thị trường Mỹ Latin — tạo hình nhân vật & bối cảnh", "Latino / Latin American", "a Latina woman from Mexico City with warm olive skin",
                    re("\\b(?:Latina|Latino|Latinx|Hispanic|Mexican|Colombian|Argentin(?:e|ian)|Brazilian|Chilean|Peruvian|Venezuelan|Latin American)\\b"), false,
                    rules("người Mỹ Latin (Mexico, Colombia, Argentina, Brazil…) theo nơi truyện diễn ra, nước da ô liu, nâu nhạt, sáng.",
                            "kiểu Mỹ Latin hiện đại — tóc đen, nâu sẫm, nâu hạt dẻ; đồ công sở, đồ dự tiệc rực rỡ vừa phải.",
                            "tiếng Anh giọng Latin nhẹ",
                            "thành phố Mỹ Latin hiện đại — Mexico City, Bogotá, Buenos Aires, São Paulo: biệt thự hacienda hiện đại, căn hộ cao tầng, văn phòng kính, quảng trường thuộc địa, quán ăn gia đình, bệnh viện tư.",
                            "bối cảnh làng quê châu Phi, kiến trúc Đông Á, biển hiệu không phải tiếng Tây Ban Nha / Bồ Đào Nha (trừ khi kịch bản ghi rõ).")),
            new Market("market-korea", "Thị trường Hàn Quốc — tạo hình nhân vật & bối cảnh", "Korean", "a Korean woman with light skin",
                    re("\\b(?:Korean|East Asian)\\b"), false,
                    rules("người Hàn Quốc, nước da sáng, gương mặt Đông Á.",
                            "kiểu Hàn hiện đại — tóc đen, nâu, nâu hạt dẻ, tóc mái nhẹ; trang điểm tự nhiên; đồ công sở Seoul, áo khoác dáng dài, đồ dự tiệc tối giản.",
                            "tiếng Anh giọng Hàn nhẹ",
                            "Hàn Quốc hiện đại — căn hộ cao cấp Gangnam, nhà truyền thống hanok, văn phòng tập đoàn, quán cà phê, quán ăn đêm, bệnh viện, đồn cảnh sát kiểu Hàn; biển hiệu Hangul không lộ thương hiệu.",
                            "bối cảnh nhiệt đới, chợ kiểu châu Phi, kiến trúc ngoại ô Mỹ (trừ khi kịch bản ghi rõ).")),
            new Market("market-japan", "Thị trường Nhật Bản — tạo hình nhân vật & bối cảnh", "Japanese", "a Japanese woman with light skin",
                    re("\\b(?:Japanese|East Asian)\\b"), false,
                    rules("người Nhật Bản, nước da sáng, gương mặt Đông Á.",
                            "kiểu Nhật hiện đại — tóc đen, nâu sẫm; đồ công sở Tokyo, đồ thường ngày tối giản, kimono chỉ khi kịch bản cần.",
                            "tiếng Anh giọng Nhật nhẹ",
                            "Nhật Bản hiện đại — căn hộ Tokyo, nhà gỗ truyền thống có sân vườn, văn phòng kính, izakaya, quán cà phê, bệnh viện, ga tàu; biển hiệu tiếng Nhật không lộ thương hiệu.",
                            "bối cảnh nhiệt đới, chợ kiểu châu Phi, kiến trúc ngoại ô Mỹ (trừ khi kịch bản ghi rõ).")),
            new Market("market-china", "Thị trường Trung Quốc / Đài Loan — tạo hình nhân vật & bối cảnh", "Chinese", "a Chinese woman with light skin",
                    re("\\b(?:Chinese|Taiwanese|Han Chinese|East Asian)\\b"), false,
                    rules("người Trung Quốc / Đài Loan, nước da sáng, gương mặt Đông Á.",
                            "kiểu Hoa ngữ hiện đại — tóc đen, nâu sẫm; đồ công sở Thượng Hải, đồ dự tiệc sang trọng, sườn xám chỉ khi kịch bản cần.",
                            "tiếng Anh giọng Hoa nhẹ",
                            "Trung Quốc / Đài Loan hiện đại — căn hộ cao tầng Thượng Hải, biệt thự, văn phòng tập đoàn, nhà hàng, trà quán, bệnh viện; biển hiệu chữ Hán không lộ thương hiệu.",
                            "bối cảnh nhiệt đới kiểu châu Phi, kiến trúc ngoại ô Mỹ (trừ khi kịch bản ghi rõ).")),
            new Market("market-sea", "Thị trường Đông Nam Á (Philippines, Việt Nam, Thái, Indonesia…) — tạo hình nhân vật & bối cảnh", "Southeast Asian",
                    "a Filipina woman with warm light-brown skin",
                    re("\\b(?:Filipin[oa]|Vietnamese|Thai|Indonesian|Malaysian|Malay|Singaporean|Southeast Asian)\\b"), false,
                    rules("người Đông Nam Á theo nước nơi truyện diễn ra (Philippines, Việt Nam, Thái Lan, Indonesia, Malaysia…), nước da sáng đến nâu nhạt.",
                            "kiểu Đông Nam Á thành thị — tóc đen, nâu sẫm; đồ công sở, đồ thường ngày nhẹ mát, đồ dự tiệc sang trọng.",
                            "tiếng Anh giọng Đông Nam Á nhẹ theo nước của nhân vật",
                            "Đông Nam Á hiện đại — căn hộ cao cấp Manila / Sài Gòn / Bangkok / Jakarta, biệt thự có hồ bơi, văn phòng kính, quán cà phê, chợ, bệnh viện tư; cây nhiệt đới hợp lý; biển hiệu tiếng địa phương không lộ thương hiệu.",
                            "kiến trúc ngoại ô Mỹ, làng quê châu Phi (trừ khi kịch bản ghi rõ).")),
            new Market("market-india", "Thị trường Ấn Độ / Nam Á — tạo hình nhân vật & bối cảnh", "Indian / South Asian", "an Indian woman with warm medium-brown skin",
                    re("\\b(?:Indian|South Asian|Pakistani|Bangladeshi|Sri Lankan)\\b"), false,
                    rules("người Ấn Độ / Nam Á theo nơi truyện diễn ra, nước da sáng đến nâu.",
                            "kiểu Ấn Độ thành thị — tóc đen dài, nâu sẫm; đồ công sở, kurta, saree / lehenga trong tiệc cưới, lễ hội.",
                            "tiếng Anh giọng Ấn Độ",
                            "Ấn Độ hiện đại — biệt thự Mumbai / Delhi, căn hộ cao tầng, văn phòng tập đoàn, nhà hàng, đền chỉ khi kịch bản cần, bệnh viện tư; biển hiệu tiếng Anh / Hindi không lộ thương hiệu.",
                            "kiến trúc ngoại ô Mỹ, làng quê châu Phi (trừ khi kịch bản ghi rõ).")),
            new Market("market-mena", "Thị trường Trung Đông / Bắc Phi (Ả Rập) — tạo hình nhân vật & bối cảnh", "Arab / Middle Eastern", "an Arab woman with light olive skin",
                    re("\\b(?:Arab|Middle Eastern|Emirati|Saudi|Egyptian|Lebanese|Jordanian|Moroccan|Turkish|Persian|Iranian)\\b"), false,
                    rules("người Ả Rập / Trung Đông theo nơi truyện diễn ra (UAE, Ả Rập Xê Út, Ai Cập, Li Băng…), nước da ô liu, sáng đến nâu nhạt.",
                            "kiểu Trung Đông thành thị — tóc đen, nâu sẫm; trang phục kín đáo, abaya / khăn trùm đầu khi hợp vai, đồ công sở, đồ dạ tiệc kín đáo.",
                            "tiếng Anh giọng Ả Rập nhẹ",
                            "Trung Đông hiện đại — biệt thự Dubai / Riyadh, căn hộ cao tầng, văn phòng kính, quán cà phê, khu chợ souk, bệnh viện tư; biển hiệu tiếng Ả Rập / Anh không lộ thương hiệu.",
                            "kiến trúc ngoại ô Mỹ, làng quê châu Phi hạ Sahara; nội dung xúc phạm tôn giáo.")),
            new Market("market-africa", "Thị trường châu Phi (Nigeria, Ghana, Kenya, Nam Phi…) — tạo hình nhân vật & bối cảnh", "Black African", "a Nigerian woman with deep brown skin",
                    re("\\b(?:Black (?:African|Nigerian|Ghanaian|Kenyan|South African)|Nigerian|Ghanaian|Kenyan|South African|Ugandan|Tanzanian|Ethiopian|African)\\b"), false,
                    rules("người châu Phi da đen theo nước nơi truyện diễn ra (Nigeria, Ghana, Kenya, Nam Phi…), nước da nâu đến nâu sẫm.",
                            "kiểu châu Phi thành thị hiện đại — tóc tự nhiên, tết, tóc ngắn; đồ công sở, đồ dự tiệc, vải in hoa văn địa phương khi hợp vai.",
                            "tiếng Anh giọng Nigeria / Ghana / Kenya theo nước của nhân vật",
                            "châu Phi đô thị hiện đại — biệt thự Lagos / Accra / Nairobi / Johannesburg, căn hộ cao cấp, văn phòng kính, nhà hàng, bệnh viện tư; biển hiệu tiếng Anh không lộ thương hiệu.",
                            "kiến trúc ngoại ô Mỹ, khu ổ chuột hay cảnh nghèo khổ rập khuôn khi kịch bản không cần.")));

    public static Market market(String id) {
        for (Market m : MARKETS) if (m.id().equals(id)) return m;
        return null;
    }

    /** Thị trường đầu tiên dự án đã tick (null = chưa chọn → chỉ luật nền). */
    public static Market market(List<String> ruleIds) {
        if (ruleIds != null) for (String id : ruleIds) { Market m = market(id); if (m != null) return m; }
        return null;
    }

    /** Bộ "giữ sắc tộc theo IDEA / kịch bản": vai chính da đen, châu Á… vẫn phát hành ở thị trường đã tick. */
    public static final String KEEP_SOURCE = "cast-keep-source";

    public static final String KEEP_RULES = """
            - Bộ này ĐÈ các dòng casting (sắc tộc, màu da, kiểu tóc) của bộ thị trường đã tick: nhân vật nào được IDEA, kịch bản hoặc danh mục nhân vật ghi rõ sắc tộc / màu da (ví dụ "Claire là người Mỹ da đen") thì giữ đúng như vậy, kể cả vai chính.
            - Nhân vật không được ghi sắc tộc: theo luật casting của thị trường đã tick.
            - Bối cảnh, giọng nói, trang phục, kiểu tóc theo thời trang thị trường: vẫn theo bộ thị trường đã tick (ví dụ vai chính người Mỹ da đen sống ở Maine, giọng General American, đồ công sở kiểu Mỹ).
            - Mô tả ngoại hình vẫn ghi rõ sắc tộc và màu da của từng người; hai người cùng giới, tuổi gần nhau vẫn phải khác tóc / râu / dáng.
            """;

    /** Thị trường dùng để KIỂM vai chính / tỷ lệ dàn: null khi dự án tick "giữ sắc tộc theo kịch bản" (chỉ còn luật nền). */
    public static Market checkMarket(List<String> ruleIds) {
        return ruleIds != null && ruleIds.contains(KEEP_SOURCE) ? null : market(ruleIds);
    }

    /** Luật nền — mọi dự án, có chọn thị trường hay không (tiếng Anh: nạp thẳng vào prompt). */
    public static final String BASE = """


            CASTING AND SETTING DESIGN (always applies wherever you describe, translate, propose or design how a person or a place looks)
            - Every character's appearance names their ethnicity / nationality and skin tone in words (e.g. "a White American woman with fair \
            skin", "a Korean man with light skin", "a Nigerian woman with deep brown skin"), so the reference image is not left to chance.
            - Where the source does not state a person's ethnicity, cast the majority population of the country and city where the story is \
            set, with the natural minority mix of that place in supporting roles. Never default to one ethnicity for a whole cast, and never \
            give a cast a look from a region the story is not set in.
            - Places look like the country and city of the story: architecture, interiors, streets, vegetation, light and signage of that place.
            - Tell people apart at a glance (a text + reference-image video model swaps faces that look alike): two people of the same sex \
            and close in age differ in hair colour AND hair length / style (men also the beard), build, and each has a signature outfit palette.
            """;

    private static final Pattern ANY_ETHNIC;
    static {
        StringBuilder sb = new StringBuilder("\\b(?:White|Black|Asian|Caucasian|Hispanic|Latin[oa]?)\\b");
        for (Market m : MARKETS) sb.append('|').append(m.ethnic().pattern());
        ANY_ETHNIC = re(sb.toString());
    }

    /** Vấn đề tạo hình, viết bằng tiếng Anh để đưa lại cho Claude sửa. Rỗng = đạt. market null = chỉ luật nền. */
    public static List<String> issues(List<Person> people, Market m) {
        List<String> bad = new ArrayList<>();
        if (!people.isEmpty()) {
            Set<Person> leads = leads(people);
            int off = 0;
            for (Person p : people) {
                boolean lead = leads.contains(p);
                if (m == null) {
                    if (lead && !ANY_ETHNIC.matcher(p.look()).find() && skin(p.look()).isEmpty())
                        bad.add(p.name() + " is a lead: state ethnicity / nationality and skin tone explicitly, fitting the country where the story is set.");
                    continue;
                }
                boolean fits = m.ethnic().matcher(p.look()).find() && !(m.noAfricanLeads() && africanCoded(p));
                if (!fits) off++;
                if (lead && !fits)
                    bad.add(p.name() + " is a lead: the target market casts leads as " + m.people() + " — write it in the appearance "
                            + "(e.g. \"" + m.example() + "\") with a fitting skin tone and hair; keep name, age, build and the rest.");
            }
            int limit = (int) Math.floor(people.size() * 0.3);
            if (m != null && off > limit)
                bad.add(off + " of " + people.size() + " characters are not written as " + m.people() + "; the " + m.people() + " market casting "
                        + "allows at most " + limit + " (supporting roles only) — recast the others as " + m.people() + " and state it in the appearance, "
                        + "keeping names, ages and roles.");
        }
        for (String[] pr : alikePairs(people))
            bad.add(pr[0] + " and " + pr[1] + " are the same sex, close in age, with the same hair colour and skin tone: a text + reference-image "
                    + "video model will swap their faces. Make them clearly different at a glance: a different hair colour AND a different hair "
                    + "length or style (and for men a different beard), keeping what the source states about age and role.");
        return bad;
    }

    public static List<String> issues(Path charactersMd, Market m) throws Exception {
        if (!Files.exists(charactersMd)) return List.of();
        return issues(parse(Files.readString(charactersMd, StandardCharsets.UTF_8)), m);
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
