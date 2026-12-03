package studio.script;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Nhóm người không lời không được làm "nhân vật" có ảnh tham chiếu (03/12/2026, video KB test2 "The Trophy with No Name").
 * Cầu nối đã tạo CHAR-CROWD (Đám đông, khoảng 20 người) và CHAR-PARENTBOARD (Ban phụ huynh, 6 người), mỗi nhóm một khuôn mặt.
 * Kết quả trên video:
 * <ul>
 *   <li>khán đài đầy bản sao của một người đàn ông mũ xám;</li>
 *   <li>Walter (mũ navy, áo khoác xám) bị vẽ thành mặt người đàn ông đó ở 6 cảnh (4, 12, 16, 17, 22, 25);</li>
 *   <li>nhóm chiếm chỗ trong 7 ảnh tham chiếu của một cảnh.</li>
 * </ul>
 * Code này bỏ khối "## TÊN — TUỔI" của một nhóm (tên là danh từ chỉ nhóm) khi nhóm đó không có câu thoại nào.
 * Nhóm có thoại thì giữ nguyên, vì bộ đọc của Omni cần ánh xạ người nói.
 * Video tả nhóm bằng lời ("the crowd", "the board parents") như mọi người phụ không có ảnh.
 */
public final class CastGroups {
    private CastGroups() {}

    /** danh từ chỉ một nhóm người (từ cuối của tên, hoặc bất kỳ từ nào trong tên) */
    private static final Set<String> GROUP = Set.of("crowd", "crowds", "board", "parents", "families", "team", "teams", "players",
            "fans", "audience", "spectators", "onlookers", "bystanders", "townsfolk", "townspeople", "villagers", "mob", "crew",
            "staff", "committee", "council", "jury", "students", "guests", "customers", "kids", "children", "people", "everyone",
            "group", "class", "congregation", "neighbors", "neighbours", "relatives", "reporters", "press", "band", "choir");
    private static final Pattern HEADING = Pattern.compile("(?m)^##\\s+(.+?)\\s*$");
    private static final Pattern ID = Pattern.compile("(?m)^Id:\\s*(\\S+)");
    private static final Pattern ALIASES = Pattern.compile("(?m)^Aliases:\\s*(.+)$");

    public record Dropped(String name, String id) {}
    public record Result(String text, List<Dropped> dropped) {}

    /** tên khối (phần trước " — TUỔI") có phải tên một nhóm người */
    static boolean isGroupName(String heading) {
        String name = heading.split("\\s+[—–-]\\s+")[0].toLowerCase(Locale.ROOT).replaceAll("[^a-z\\s]", " ").strip();
        if (name.isEmpty()) return false;
        for (String w : name.split("\\s+")) if (GROUP.contains(w)) return true;
        return false;
    }

    /**
     * Bỏ các khối nhóm không lời khỏi characters.md (định dạng Omni).
     * @param cues người nói trong kịch bản; nhóm nào trùng tên / bí danh với một người nói thì giữ
     */
    public static Result dropSilentGroups(String chars, Collection<String> cues) {
        if (chars == null || chars.isBlank()) return new Result(chars, List.of());
        String text = chars.replace("\r\n", "\n");
        Set<String> said = new java.util.HashSet<>();
        for (String c : cues == null ? List.<String>of() : cues) said.add(norm(c));
        List<int[]> spans = new ArrayList<>();
        Matcher h = HEADING.matcher(text);
        List<int[]> heads = new ArrayList<>();
        while (h.find()) heads.add(new int[] {h.start(), h.end()});
        List<Dropped> dropped = new ArrayList<>();
        for (int i = 0; i < heads.size(); i++) {
            int from = heads.get(i)[0], to = i + 1 < heads.size() ? heads.get(i + 1)[0] : text.length();
            String heading = text.substring(heads.get(i)[0], heads.get(i)[1]).replaceFirst("^##\\s+", "");
            if (!isGroupName(heading)) continue;
            String block = text.substring(from, to);
            Matcher id = ID.matcher(block);
            if (!id.find()) continue; // không phải khối nhân vật (không có Id)
            boolean speaks = said.contains(norm(heading.split("\\s+[—–-]\\s+")[0]));
            Matcher al = ALIASES.matcher(block);
            if (al.find()) for (String a : al.group(1).split(",")) if (said.contains(norm(a))) speaks = true;
            if (speaks) continue;
            spans.add(new int[] {from, to});
            dropped.add(new Dropped(heading.split("\\s+[—–-]\\s+")[0].strip(), id.group(1)));
        }
        if (spans.isEmpty()) return new Result(chars, List.of());
        StringBuilder out = new StringBuilder();
        int at = 0;
        for (int[] s : spans) { out.append(text, at, s[0]); at = s[1]; }
        out.append(text.substring(at));
        String res = out.toString().replaceAll("\n{3,}", "\n\n").stripTrailing() + "\n";
        return new Result(chars.contains("\r\n") ? res.replace("\n", "\r\n") : res, dropped);
    }

    private static String norm(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }
}
