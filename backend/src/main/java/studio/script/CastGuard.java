package studio.script;

import com.anthropic.models.messages.MessageParam;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Giữ đủ dàn nhân vật trước khi giao sang Omni.
 * Lỗi đã gặp (IDEA 22): kịch bản có Ephraim Toll, Holt, Gus Kimball, Silas Fenn lặp lại nhiều tập nhưng characters.md không có;
 * ở bước SPEAKERS Omni giao Claude phân loại, Claude chạy tự động nên xếp họ vào vai phụ (không ảnh CHAR) → mặt đổi giữa các tập.
 * Người không thoại (Fenn) thì bước SPEAKERS còn không thấy.
 * Ở đây: code đối chiếu dòng "Characters:" + người nói của từng tập với characters.md; người có TÊN RIÊNG xuất hiện từ 2 tập trở lên
 * mà thiếu thì Claude viết thêm hồ sơ (định dạng Omni, ngoại hình chưa có thì "(proposed)") và nối vào cuối file.
 */
// lint:bounded-calls(1) — chỉ gọi Claude một lượt, và chỉ khi code thấy thiếu nhân vật (R-BIZ-3)
@Service
public class CastGuard {
    private final ClaudeService claude;
    private final RulesStore rules;

    public CastGuard(ClaudeService claude, RulesStore rules) {
        this.claude = claude;
        this.rules = rules;
    }

    /** Một người có tên riêng trong kịch bản mà characters.md chưa có. units = các tập (hoặc cảnh) có mặt; lines = số câu thoại. */
    public record Missing(String name, List<Integer> units, int lines) {}

    private static final Pattern EPISODE = Pattern.compile("^\\s*#{1,3}\\s*(?:EPISODE|TẬP|Tập|Episode|EP)\\b.*$");
    private static final Pattern SCENE = Pattern.compile("^\\s*#*\\s*\\**\\s*(?:INT|EXT|I/E)[.\\s/].*$");
    private static final Pattern CAST_LINE = Pattern.compile("^\\s*\\**\\s*(?:Characters|Nhân vật|Cast)\\s*:?\\s*\\**\\s*:?\\s*(.+)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern CUE = Pattern.compile("^\\s*\\*\\*([^*]+?)\\*\\*");
    /** "## TÊN — TUỔI" (Omni) hoặc "### TÊN — tuổi, vai" (Writer, khi "##" là tên nhóm). */
    private static final Pattern HEADING = Pattern.compile("^#{2,4}\\s+(.+?)\\s*$");
    private static final Pattern LABEL = Pattern.compile("^(Id|Aliases)\\s*:\\s*(.+)$");

    /** Từ chỉ vai chung chung: tên kết thúc bằng một từ này là vai phụ, không phải nhân vật riêng. */
    private static final Set<String> ROLE = Set.copyOf(List.of("crowd", "miner", "miners", "driver", "drivers", "deputy", "deputies", "conductor",
            "auctioneer", "teamster", "teamsters", "clerk", "clerks", "landlady", "landlord", "woman", "women", "man", "men", "commissioner",
            "boy", "boys", "girl", "girls", "guard", "guards", "waiter", "waitress", "bartender", "doctor", "nurse", "officer", "officers",
            "soldier", "soldiers", "reporter", "reporters", "voice", "voices", "announcer", "narrator", "townsfolk", "townspeople", "people",
            "worker", "workers", "passenger", "passengers", "agent", "stranger", "strangers", "kid", "kids", "child", "children", "mob",
            "band", "staff", "maid", "butler", "servant", "servants", "cop", "cops", "police", "sheriff", "marshal", "judge", "priest",
            "preacher", "pastor", "mayor", "boss", "owner", "host", "hostess", "customer", "customers", "onlookers", "bystander",
            "bystanders", "crew", "team", "all", "others", "everyone", "group", "family", "guests", "guest", "student", "students",
            "teacher", "receptionist", "secretary", "assistant", "manager", "hand", "hands", "rider", "riders", "cowboy", "cowboys",
            "men", "gunman", "gunmen", "thug", "thugs", "henchman", "henchmen", "vendor", "vendors", "villager", "villagers",
            "bride", "groom", "witness", "witnesses", "banker", "bankers", "neighbor", "neighbors", "neighbour", "teen", "teens", "teenager",
            "counsel", "lawyer", "lawyers", "attorney", "inspector", "buyer", "buyers", "lender", "dispatcher", "trooper", "troopers",
            "detective", "detectives", "agents", "paramedic", "paramedics", "photographer", "planner", "chef", "cook", "cashier",
            "security", "valet", "nanny", "intern", "employee", "employees", "executive", "executives", "investor", "investors", "audience", "spectators", "jury", "o.s.", "v.o.", "radio", "tv", "phone"));
    /** Danh xưng / tước: không dùng làm khóa so tên. */
    private static final Set<String> TITLE = Set.copyOf(List.of("sheriff", "widow", "deputy", "u.s.", "us", "marshal", "mr", "mr.", "mrs", "mrs.",
            "miss", "ms", "ms.", "dr", "dr.", "sir", "lady", "lord", "old", "young", "the", "captain", "judge", "father", "mother",
            "uncle", "aunt", "reverend", "rev.", "doc", "det", "det.", "detective", "special", "agent", "officer", "ông", "bà", "cô", "chú", "anh", "chị", "em", "bác", "dì", "cậu"));

    /** Đối chiếu kịch bản với characters.md (bằng code, không tốn token). */
    public static List<Missing> missing(String script, String characters) {
        Set<String> keys = new HashSet<>(), tokens = new HashSet<>();
        for (String line : characters.replace("\r\n", "\n").split("\n")) {
            Matcher h = HEADING.matcher(line);
            if (h.matches()) {
                String name = h.group(1).split("\\s+[—–-]\\s+")[0].strip();
                addKeys(name, keys, tokens);
                continue;
            }
            Matcher l = LABEL.matcher(line.strip());
            if (l.matches()) {
                if (l.group(1).equals("Id")) tokens.add(l.group(2).strip().replaceFirst("(?i)^CHAR-", "").replaceFirst("-\\d+$", "").toLowerCase(Locale.ROOT));
                else for (String a : l.group(2).split(",")) addKeys(a.strip(), keys, tokens);
            }
        }

        // chia kịch bản thành tập; không có tiêu đề tập thì chia theo cảnh
        List<String> lines = List.of(script.replace("\r\n", "\n").split("\n"));
        Pattern unitHead = lines.stream().anyMatch(s -> EPISODE.matcher(s).matches()) ? EPISODE : SCENE;
        Map<String, String> display = new LinkedHashMap<>();
        Map<String, Set<Integer>> seen = new LinkedHashMap<>();
        Map<String, Integer> spoken = new LinkedHashMap<>();
        int unit = 0;
        List<String> castOfUnit = new ArrayList<>();
        for (String raw : lines) {
            if (unitHead.matcher(raw).matches()) {
                unit++;
                castOfUnit.clear();
                continue;
            }
            Matcher c = CAST_LINE.matcher(raw);
            if (c.matches()) {
                for (String n : c.group(1).split("[,;]")) {
                    String name = clean(n);
                    if (!isNamed(name)) continue;
                    castOfUnit.add(name);
                    note(name, unit, display, seen);
                }
                continue;
            }
            Matcher q = CUE.matcher(raw);
            // dòng chỉ có chữ đậm (**BACK TO SCENE**, **FLASHBACK**, **CUT TO:**) là chuyển cảnh / tiêu đề, không phải người nói:
            // cue thật luôn có thoại theo sau trên cùng dòng (**NOAH:** … hoặc **NOAH** "…")
            if (q.find() && !raw.substring(q.end()).isBlank()) {
                String cue = clean(q.group(1).replaceAll(":$", ""));
                if (cue.isEmpty() || !cue.equals(cue.toUpperCase(Locale.ROOT)) || cue.matches("^(INT|EXT|I/E)\\b.*")) continue;
                if (!cue.matches(".*\\p{L}.*")) continue;
                // cue "HOLT" thuộc "Holt" / "TOLL" thuộc "Ephraim Toll" nếu tên đó có trong dòng Characters của tập
                String owner = null;
                List<String> ct = List.of(cue.toLowerCase(Locale.ROOT).split("\\s+"));
                for (String n : castOfUnit)
                    if (List.of(n.toLowerCase(Locale.ROOT).split("\\s+")).containsAll(ct)) { owner = n; break; }
                if (owner == null) {
                    String tc = titleCase(cue);
                    if (!isNamed(tc)) continue;
                    owner = tc;
                    note(owner, unit, display, seen);
                }
                spoken.merge(owner.toLowerCase(Locale.ROOT), 1, Integer::sum);
            }
        }

        int need = unit <= 1 ? 1 : 2;
        List<Missing> out = new ArrayList<>();
        for (var e : seen.entrySet()) {
            String low = e.getKey();
            if (covered(low, keys, tokens) || e.getValue().size() < need) continue;
            out.add(new Missing(display.get(low), List.copyOf(new TreeSet<>(e.getValue())), spoken.getOrDefault(low, 0)));
        }
        // gộp "Toll" vào "Ephraim Toll" nếu cả hai cùng lọt (cue lẻ ở tập không có dòng Characters)
        out.removeIf(m -> !m.name().contains(" ") && out.stream().anyMatch(o -> o != m
                && List.of(o.name().toLowerCase(Locale.ROOT).split("\\s+")).contains(m.name().toLowerCase(Locale.ROOT))));
        return out;
    }

    private static void note(String name, int unit, Map<String, String> display, Map<String, Set<Integer>> seen) {
        String low = name.toLowerCase(Locale.ROOT);
        display.putIfAbsent(low, name);
        seen.computeIfAbsent(low, k -> new TreeSet<>()).add(Math.max(unit, 1));
    }

    private static void addKeys(String name, Set<String> keys, Set<String> tokens) {
        String low = clean(name).toLowerCase(Locale.ROOT);
        if (low.isEmpty()) return;
        keys.add(low);
        for (String t : low.split("\\s+")) if (!TITLE.contains(t)) tokens.add(t);
    }

    private static boolean covered(String low, Set<String> keys, Set<String> tokens) {
        if (keys.contains(low)) return true;
        for (String t : low.split("\\s+")) if (!TITLE.contains(t) && tokens.contains(t)) return true;
        return false;
    }

    private static String clean(String s) {
        return s.replaceAll("\\([^)]*\\)", "").replace("*", "").replaceAll("[.:;]+$", "").replaceAll("\\s+", " ").strip();
    }

    private static String titleCase(String s) {
        StringBuilder b = new StringBuilder();
        for (String w : s.toLowerCase(Locale.ROOT).split("\\s+"))
            if (!w.isEmpty()) b.append(b.isEmpty() ? "" : " ").append(Character.toUpperCase(w.charAt(0))).append(w.substring(1));
        return b.toString();
    }

    /** Tên riêng: mọi từ viết hoa chữ đầu, không có sở hữu cách, từ cuối không phải từ chỉ vai, không chỉ gồm danh xưng. */
    static boolean isNamed(String name) {
        if (name.isBlank() || name.contains("'s") || name.contains("’s")) return false;
        String[] w = name.split("\\s+");
        for (String x : w) if (!Character.isUpperCase(x.charAt(0)) && !Character.isDigit(x.charAt(0))) return false;
        if (ROLE.contains(w[w.length - 1].toLowerCase(Locale.ROOT))) return false;
        for (String x : w) if (!TITLE.contains(x.toLowerCase(Locale.ROOT))) return true;
        return false;
    }

    /**
     * Thiếu thì nhờ Claude viết hồ sơ cho đúng những người thiếu rồi nối vào cuối characters.md. Trả về số người đã thêm.
     * Không thiếu thì không gọi Claude.
     */
    public int fill(Job job, Project p, Path scriptFile, Path charsFile) throws Exception {
        String script = Files.readString(scriptFile, StandardCharsets.UTF_8);
        String chars = Files.readString(charsFile, StandardCharsets.UTF_8);
        List<Missing> miss = missing(script, chars);
        if (miss.isEmpty()) {
            job.log("info", "Kiểm dàn nhân vật: characters.md có đủ mọi nhân vật có tên xuất hiện từ 2 tập trở lên.");
            return 0;
        }
        StringBuilder list = new StringBuilder();
        for (Missing m : miss)
            list.append("- ").append(m.name()).append(" — episodes ").append(m.units()).append(", ").append(m.lines()).append(" spoken line(s)\n");
        job.log("info", "Kiểm dàn nhân vật: kịch bản có " + miss.size() + " nhân vật có tên, lặp lại nhiều tập mà characters.md chưa có → thêm hồ sơ để có ảnh tham chiếu: "
                + String.join(", ", miss.stream().map(m -> m.name() + " (tập " + m.units() + ")").toList()));

        String ruleBlock = rules.block(p.rules());
        if (ruleBlock.isBlank()) throw new IllegalStateException("Chưa chọn bộ quy chuẩn nội dung nào.");
        String system = """
                You add missing recurring characters to a micro-drama character file that the Omni-Flash-Pipeline parses by code.
                The listed people have a proper name and appear in several episodes of the script, but the file has no entry for them,
                so they would get no reference image and their face would change between episodes.
                Output ONLY the new blocks (no "# Characters" header, no preamble), one per listed person, in this exact layout:

                ## FULL NAME — AGE
                One short line: role in the story (English).

                Id: CHAR-<FIRSTNAME in capitals, letters/digits only; must not repeat an Id already in the file — add a suffix if needed>
                Aliases: <every cue / short name the script uses for this person, comma-separated>
                Visual: <one paragraph in English: face, hair, build, signature outfit and palette>
                Voice: <one line in English: pitch, pace, texture, accent>

                Rules:
                - Write a block for every listed person and nobody else. Use the fullest name the script gives.
                - AGE is a number. If the script does not state it, pick a plausible one for the role.
                - Use only facts from the script and the existing file. Do not change names, ages, relationships or anything stated. \
                Where appearance or voice is not stated, write a concise, ordinary, fictional proposal that fits the age, role, period \
                and setting and end that line with " (proposed)". Never model a person on a real or famous individual; no brand names or logos.
                - Visual describes how the person looks, not feelings or story.
                - OWN FACE (Google Flow refuses faces that read as a known person): every face in Visual names at least 3 ordinary, \
                slightly imperfect traits of its own, with the side where it matters (e.g. a bump on the nose bridge, the left brow \
                higher than the right, a small mole on the jaw, ears that stick out). Never use beauty words (flawless, perfect, \
                stunning, beautiful, handsome, chiseled, high cheekbones).
                """ + "\n\n===== CONTENT COMPLIANCE =====\n" + ruleBlock;
        String user = "MISSING CHARACTERS:\n" + list
                + "\n===== EXISTING characters.md (do not repeat these) =====\n" + chars
                + "\n\n===== SCRIPT =====\n" + script;
        if (job.cancelRequested) throw new ClaudeService.CancelledException();
        ClaudeService.Reply r = claude.text(system, List.of(MessageParam.ofUser(user)), 16000, job, t -> job.log("delta", t),
                Steps.BRIDGE, "characters.md (bổ sung)");
        if (r.refused()) throw new IllegalStateException("Claude từ chối bước bổ sung nhân vật.");
        String t = r.text().strip();
        if (t.startsWith("```")) t = t.replaceAll("^```[a-z]*\\n", "").replaceAll("\\n```\\s*$", "").strip();
        t = t.replaceFirst("^#\\s+Characters\\s*\\n", "").strip();
        int first = t.startsWith("## ") ? 0 : t.indexOf("\n## ") + 1;
        if (first <= 0 && !t.startsWith("## ")) {
            // Claude không viết hồ sơ nào (thường vì tên code bắt được không phải người) → không chặn cả job, chỉ báo để thêm tay nếu cần
            job.log("error", "Kiểm dàn nhân vật: Claude không trả hồ sơ “## TÊN — TUỔI” nào cho " + String.join(", ", miss.stream().map(Missing::name).toList())
                    + " — bỏ qua bước bổ sung, chạy tiếp. Nếu đó là nhân vật thật, thêm tay vào characters.md. Claude trả lời: "
                    + t.substring(0, Math.min(300, t.length())).replace("\n", " "));
            return 0;
        }
        t = t.substring(first).strip();
        String merged = chars.stripTrailing() + "\n\n" + t + "\n";
        Files.writeString(charsFile, merged, StandardCharsets.UTF_8);

        List<Missing> still = missing(script, merged);
        int added = miss.size() - still.size();
        if (!still.isEmpty())
            job.log("error", "Kiểm dàn nhân vật: vẫn chưa có hồ sơ cho " + String.join(", ", still.stream().map(Missing::name).toList())
                    + ". Thêm tay vào characters.md (tab Kịch bản có sẵn) nếu cần ảnh tham chiếu cho họ.");
        job.log("info", "Đã thêm " + added + " nhân vật vào characters.md. Duyệt các dòng Visual/Voice có “(proposed)” trước khi duyệt ảnh tham chiếu.");
        return added;
    }
}
