package studio.script;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Sửa bằng code (không tốn token) lỗi "Scene N has no slugline" của bộ đọc Omni: kịch bản viết một cảnh chèn
 * (`## Scene 2` rồi `**INSERT — PHONE SCREEN**`, không có INT./EXT.). Cảnh chèn được gộp vào cảnh ngay trước nó thành một
 * dòng hành động "Insert — the phone screen." (Omni dựng cảnh chèn trong cảnh), số cảnh phía sau trong tập được đánh lại.
 * Cảnh đầu tập (không có cảnh trước để gộp) thì để nguyên, báo người dùng.
 */
public final class SlugFix {
    private static final Pattern EPISODE = Pattern.compile("^#\\s+(?!#).*");
    private static final Pattern HEADING = Pattern.compile("^##\\s+Scene\\s+(\\d+)\\s*(?::\\s*(.*))?$", Pattern.CASE_INSENSITIVE);
    private static final Pattern SLUG = Pattern.compile("^\\**\\s*(?:(?:INT|EXT)\\b[./]|I/E\\b|MONTAGE\\s*[:—–―-])");

    public record Result(String text, List<String> merged, List<String> left) {
        public boolean changed() { return !merged.isEmpty(); }
    }

    private SlugFix() {}

    public static Result fix(String script) {
        String nl = script.contains("\r\n") ? "\r\n" : "\n";
        List<String> lines = new ArrayList<>(List.of(script.split("\r?\n", -1)));
        List<String> merged = new ArrayList<>(), left = new ArrayList<>();
        String episode = "";
        boolean sceneInEpisode = false;
        int shift = 0; // số cảnh đã gộp trong tập hiện tại → đánh lại số các cảnh sau
        for (int i = 0; i < lines.size(); i++) {
            String l = lines.get(i);
            if (EPISODE.matcher(l).matches()) {
                episode = l.replaceFirst("^#\\s+", "").strip();
                sceneInEpisode = false;
                shift = 0;
                continue;
            }
            Matcher h = HEADING.matcher(l.strip());
            if (!h.matches()) continue;
            int n = Integer.parseInt(h.group(1));
            String inline = h.group(2) == null ? "" : h.group(2).strip();
            int next = i + 1;
            while (inline.isEmpty() && next < lines.size() && lines.get(next).isBlank()) next++;
            String slugLine = !inline.isEmpty() ? inline : next < lines.size() ? lines.get(next).strip() : "";
            if (SLUG.matcher(slugLine).find()) {
                if (shift > 0) lines.set(i, l.replaceFirst("(?i)Scene\\s+" + n, "Scene " + (n - shift)));
                sceneInEpisode = true;
                continue;
            }
            String where = episode + " · Scene " + n + (slugLine.isEmpty() ? "" : " (" + slugLine.replace("*", "").strip() + ")");
            if (!sceneInEpisode) { // không có cảnh trước để gộp
                left.add(where);
                sceneInEpisode = true;
                continue;
            }
            String what = (inline.isEmpty() ? slugLine : inline).replace("*", "").strip();
            what = what.replaceFirst("(?i)^INSERT\\s*[—–:-]*\\s*", "");
            String action = what.isEmpty() ? "Insert." : "Insert — " + (what.equals(what.toUpperCase(Locale.ROOT)) ? "the " + what.toLowerCase(Locale.ROOT) : what) + ".";
            lines.set(i, "");
            if (inline.isEmpty() && next < lines.size()) lines.set(next, action);
            else lines.set(i, action);
            shift++;
            merged.add(where);
        }
        return new Result(String.join(nl, lines), merged, left);
    }
}
