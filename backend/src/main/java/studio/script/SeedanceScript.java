package studio.script;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Kịch bản của app (định dạng Omni: "# EP01 — Title", "## Scene 1: INT. X — DAY", "NAME (paren): line", "**NAME (note):** line")
 * → định dạng mà bộ đọc của Seedance25-Pipeline nhận ("# Episode 1: Title", "## Scene 1", "**INT. X — DAY**", "**NAME** (paren): line").
 * Bằng code, không tốn token. Chữ của câu thoại giữ nguyên từng ký tự (chỉ đổi dấu câu bao quanh nhãn người nói).
 * Dòng chỉ dẫn (SFX:, INSERT:, CUT TO BLACK.) thành hành động (in nghiêng, bộ đọc bỏ dấu *); chữ trên màn hình (TEXT:, ON SCREEN:) thành SUPER:.
 */
public final class SeedanceScript {
    private SeedanceScript() {}

    public record Result(String markdown, int episodes, int scenes, int cues, List<String> cueTexts, List<String> warnings) {}

    private static final String BOM = String.valueOf((char) 0xFEFF);
    private static final Pattern EP = Pattern.compile("^#\\s+(?:EP(?:ISODE)?\\s*0*(\\d+)|Episode\\s+0*(\\d+)|T[ẬA]P\\s+0*(\\d+))\\b\\s*[:.\\-–—|]?\\s*(.*)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern SCENE = Pattern.compile("^##\\s+Scene\\s+(\\d+)\\s*(?:[:.\\-–—]\\s*(.*))?$", Pattern.CASE_INSENSITIVE);
    private static final Pattern SLUG = Pattern.compile("^(?:\\*\\*)?((?:INT|EXT|INT\\.?/EXT|EXT\\.?/INT|I/E)\\.?\\s.*?)(?:\\*\\*)?$");
    private static final String NAME = "[A-Z0-9][A-Z0-9 .'\\-&]{0,40}?";
    /** **NAME (paren):** line  ·  **NAME:** line */
    private static final Pattern CUE_BOLD_IN = Pattern.compile("^\\*\\*(" + NAME + ")\\s*(?:\\(([^)]*)\\))?\\s*:\\*\\*\\s*(.+)$");
    /** **NAME** (paren): line — đã đúng dạng Seedance */
    private static final Pattern CUE_SEEDANCE = Pattern.compile("^\\*\\*(" + NAME + ")\\*\\*\\s*(?:\\(([^)]*)\\))?\\s*:\\s*(.+)$");
    /** NAME (paren): line */
    private static final Pattern CUE_PLAIN = Pattern.compile("^(" + NAME + ")\\s*(?:\\(([^)]*)\\))?\\s*:\\s*(.+)$");
    /** nhãn là chỉ dẫn / chữ màn hình, không phải người nói */
    private static final Pattern DIRECTION = Pattern.compile("\\b(SCREEN|CAPTION|CAPTIONS|CUT|INSERT|TITLE|CARD|CHYRON|TEXT|FADE|DISSOLVE|INTERCUT|FLASHBACK|MONTAGE|BACK TO|SERIES OF SHOTS|SUPER|SFX|SOUND|MUSIC|NOTE|LATER|SUBTITLE|SUBTITLES|EMAIL|MESSAGE|SUBJECT|HEADLINE|SIGN|BANNER|LOCATION|TIME|TIMECODE|DURATION|CLOSING STATE|OPENING STATE|CONTINUITY|HANDOFF|BEAT|SHOT|ANGLE|POV|WIDE|CLOSE|TRACKING|IMPACT|TELEPHOTO|PAN|ZOOM)\\b");
    private static final Pattern ON_SCREEN_LABEL = Pattern.compile("^(SUPER|TEXT|ON[- ]SCREEN|TEXT ON SCREEN|ON-SCREEN TEXT|SCREEN TEXT|TITLE CARD|CAPTION|CHYRON|AUDIENCE CAPTION)$");
    /** dòng chữ in hoa đứng riêng (CUT TO BLACK.) mà bộ kiểm của Seedance sẽ tưởng là tên người nói */
    private static final Pattern BARE_CAPS = Pattern.compile("^[A-Z][A-Z0-9 .'\\-&]{1,30}(\\s*\\([^)]*\\))?$");

    public static Result convert(String omni) {
        String[] lines = omni.replace(BOM, "").split("\\r?\\n", -1);
        StringBuilder out = new StringBuilder();
        List<String> warn = new ArrayList<>(), cueTexts = new ArrayList<>();
        int episodes = 0, scenes = 0, cues = 0, sceneNo;
        boolean inEpisode = false, needHeading = false;
        String sceneKey = "";
        for (String raw : lines) {
            String t = raw.strip();
            Matcher m;
            if ((m = EP.matcher(t)).matches()) {
                String n = m.group(1) != null ? m.group(1) : m.group(2) != null ? m.group(2) : m.group(3);
                String title = m.group(4).replaceAll("\\s*\\|.*$", "").strip();
                out.append("# Episode ").append(Integer.parseInt(n)).append(": ").append(title).append("\n");
                episodes++;
                inEpisode = true;
                needHeading = false;
                sceneKey = "EP" + n;
                continue;
            }
            if (inEpisode && (m = SCENE.matcher(t)).matches()) {
                scenes++;
                sceneNo = Integer.parseInt(m.group(1));
                out.append("## Scene ").append(sceneNo).append("\n\n");
                String rest = m.group(2) == null ? "" : m.group(2).strip();
                sceneKey = sceneKey.replaceAll("-S\\d+$", "") + "-S" + sceneNo;
                if (!rest.isEmpty()) {
                    out.append("**").append(heading(rest, sceneKey, warn)).append("**\n");
                    needHeading = false;
                } else needHeading = true;
                continue;
            }
            if (t.isEmpty() || t.startsWith("#") || t.startsWith(">") || t.equals("---")) { out.append(t).append("\n"); continue; }
            if (needHeading) { // "## Scene N" rồi dòng slugline riêng
                if ((m = SLUG.matcher(t)).matches()) { out.append("**").append(m.group(1).strip()).append("**\n"); needHeading = false; continue; }
                warn.add(sceneKey + ": không có dòng INT./EXT. — đặt tiêu đề cảnh \"INT./EXT. SCENE\".");
                out.append("**INT./EXT. SCENE**\n");
                needHeading = false;
            }
            String label = null, paren = null, text = null;
            if ((m = CUE_BOLD_IN.matcher(t)).matches() || (m = CUE_SEEDANCE.matcher(t)).matches() || (m = CUE_PLAIN.matcher(t)).matches()) {
                label = m.group(1).strip();
                paren = m.group(2) == null ? "" : m.group(2).strip();
                text = m.group(3).strip();
            }
            if (label != null && label.chars().anyMatch(Character::isLetter)) {
                String up = label.toUpperCase(Locale.ROOT);
                if (ON_SCREEN_LABEL.matcher(up).matches()) { out.append("SUPER: ").append(text).append("\n"); continue; }
                if (DIRECTION.matcher(up).find()) { out.append(italic(t)).append("\n"); continue; }
                out.append("**").append(label).append("**").append(paren.isEmpty() ? "" : " (" + paren + ")").append(": ").append(text).append("\n");
                cues++;
                cueTexts.add(text);
                continue;
            }
            if (BARE_CAPS.matcher(t).matches()) { out.append(italic(t)).append("\n"); continue; }
            out.append(t).append("\n");
        }
        if (episodes == 0) warn.add("Không thấy dòng tập dạng \"# EP01 — Tên tập\" nên Seedance sẽ không đọc được cảnh nào.");
        return new Result(out.toString().replaceAll("\\n{3,}", "\n\n").strip() + "\n", episodes, scenes, cues, cueTexts, warn);
    }

    private static String heading(String rest, String key, List<String> warn) {
        String h = rest.replace("**", "").strip();
        if (SLUG.matcher(h).matches()) return h;
        warn.add(key + ": tiêu đề cảnh \"" + h + "\" không bắt đầu bằng INT./EXT. — ghi thành \"INT./EXT. " + h + "\".");
        return "INT./EXT. " + h;
    }

    /** in nghiêng: bộ đọc Seedance bỏ dấu * ở dòng hành động, bộ kiểm không còn coi là thoại sai dạng */
    private static String italic(String t) {
        return "*" + t.replace("*", "").strip() + "*";
    }
}
