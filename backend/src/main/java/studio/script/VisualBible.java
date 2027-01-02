package studio.script;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Visual Bible theo series: data/series/&lt;slug&gt;/bible.json + images/. Giữ đồng nhất nhân vật giữa các phim / tập cùng series.
 * Google Flow không đặt seed cố định — đồng nhất dựa vào (1) mô tả Visual giống hệt → prompt ảnh reference giống hệt,
 * (2) ảnh reference đã duyệt. Một khuôn mặt đã qua bộ lọc PROMINENT_PEOPLE thì nên dùng lại, không đề xuất mặt mới.
 * Lưu: lấy characters.md đầu vào Omni (định dạng ## TÊN — TUỔI + Id/Aliases/Visual/Voice) và ảnh trong "Ảnh tham chiếu"
 * của thư mục giao. Dùng: cầu nối Writer → Omni nạp bible vào prompt (chép nguyên Visual/Voice của người trùng Id/tên);
 * ảnh trùng đúng ID được chép vào "Ảnh chờ duyệt/từ bible" để người làm xem rồi tự dùng lại (không tự gắn).
 */
@Component
public class VisualBible {
    public static class Character {
        public String id = "", name = "", age = "", aliases = "", visual = "", voice = "", role = "";
        public String fromProject = "";
        public long savedAt;
    }

    public static class Image {
        public String refId = "", file = "", fromProject = "";
        public long savedAt;
    }

    public static class Bible {
        public String series = "";
        public long updatedAt;
        public List<Character> characters = new ArrayList<>();
        public List<Image> images = new ArrayList<>();
    }

    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT)
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    private static final Pattern HEAD = Pattern.compile("(?m)^##\\s+(.+?)\\s+[—–-]\\s+(\\d+)\\s*$");
    private final ProjectStore store;

    public VisualBible(ProjectStore store) {
        this.store = store;
    }

    private Path root() { return Paths2.data().resolve("series"); }

    private Path dir(String series) { return root().resolve(ProjectStore.slug(series)); }

    public List<String> seriesList() {
        List<String> out = new ArrayList<>();
        try {
            if (!Files.isDirectory(root())) return out;
            try (var s = Files.list(root())) {
                for (Path d : s.toList()) {
                    Path f = d.resolve("bible.json");
                    if (Files.exists(f)) out.add(M.readValue(f.toFile(), Bible.class).series);
                }
            }
        } catch (Exception ignored) {
        }
        return out;
    }

    public synchronized Bible get(String series) throws Exception {
        if (series == null || series.isBlank()) return null;
        Path f = dir(series).resolve("bible.json");
        if (!Files.exists(f)) return null;
        return M.readValue(f.toFile(), Bible.class);
    }

    /** Đọc characters.md định dạng Omni. */
    static List<Character> parseCharacters(String md) {
        List<Character> out = new ArrayList<>();
        String t = md == null ? "" : md.replace("\r\n", "\n");
        Matcher h = HEAD.matcher(t);
        List<int[]> spans = new ArrayList<>();
        List<String[]> heads = new ArrayList<>();
        while (h.find()) { spans.add(new int[]{h.end(), 0}); heads.add(new String[]{h.group(1).strip(), h.group(2)}); }
        for (int i = 0; i < spans.size(); i++) {
            int end = i + 1 < spans.size() ? t.lastIndexOf("\n##", spans.get(i + 1)[0]) : t.length();
            String body = t.substring(spans.get(i)[0], Math.max(spans.get(i)[0], end));
            Character c = new Character();
            c.name = heads.get(i)[0];
            c.age = heads.get(i)[1];
            c.id = field(body, "Id");
            c.aliases = field(body, "Aliases");
            c.visual = field(body, "Visual");
            c.voice = field(body, "Voice");
            String first = body.strip().lines().findFirst().orElse("");
            if (!first.contains(":")) c.role = first.strip();
            if (!c.id.isBlank() || !c.visual.isBlank()) out.add(c);
        }
        return out;
    }

    private static String field(String body, String key) {
        Matcher m = Pattern.compile("(?m)^\\s*" + key + "\\s*:\\s*(.+)$").matcher(body);
        return m.find() ? m.group(1).strip() : "";
    }

    /** Lưu nhân vật + ảnh của dự án vào bible (cập nhật theo Id; ảnh trùng ID thì bản mới thay bản cũ). */
    public synchronized Bible saveFrom(Project p) throws Exception {
        List<Character> chars = parseCharacters(store.readText(p.id, ProjectStore.CHARACTERS));
        if (chars.isEmpty()) throw new IllegalStateException("characters.md của dự án chưa có nhân vật dạng “## TÊN — TUỔI” + Id/Visual (định dạng Omni).");
        Bible b = get(p.series);
        if (b == null) { b = new Bible(); b.series = p.series; }
        long now = System.currentTimeMillis();
        for (Character c : chars) {
            c.fromProject = p.name;
            c.savedAt = now;
            String key = c.id.isBlank() ? c.name.toUpperCase(Locale.ROOT) : c.id;
            b.characters.removeIf(o -> (o.id.isBlank() ? o.name.toUpperCase(Locale.ROOT) : o.id).equals(key));
            b.characters.add(c);
        }
        Path img = dir(p.series).resolve("images");
        Files.createDirectories(img);
        if (p.deliveredTo != null && !p.deliveredTo.isBlank()) {
            Path src = Path.of(p.deliveredTo).resolve("Ảnh tham chiếu");
            if (Files.isDirectory(src))
                try (var walk = Files.walk(src)) {
                    for (Path f : walk.filter(Files::isRegularFile).toList()) {
                        String n = f.getFileName().toString();
                        if (!n.matches("(?i).+\\.(jpe?g|png|webp)$")) continue;
                        String ref = n.replaceFirst("(?i)\\.(jpe?g|png|webp)$", "").replaceFirst("^\\s*\\d+\\.\\s*", "").strip();
                        Files.copy(f, img.resolve(n), StandardCopyOption.REPLACE_EXISTING);
                        b.images.removeIf(o -> o.refId.equalsIgnoreCase(ref));
                        Image im = new Image();
                        im.refId = ref;
                        im.file = n;
                        im.fromProject = p.name;
                        im.savedAt = now;
                        b.images.add(im);
                    }
                }
        }
        b.updatedAt = now;
        Files.createDirectories(dir(p.series));
        ProjectStore.writeJson(M, dir(p.series).resolve("bible.json"), b);
        return b;
    }

    /** Khối đưa vào prompt cầu nối (rỗng nếu không có series / bible). */
    public String block(Project p) {
        try {
            Bible b = get(p.series);
            if (b == null || b.characters.isEmpty()) return "";
            StringBuilder sb = new StringBuilder("""

                    ===== SERIES VISUAL BIBLE (approved looks from earlier films of this series) =====
                    For every character below who also appears in this script (same Id, same name or one of the aliases): copy the \
                    Id, Visual and Voice lines WORD FOR WORD and do not mark them "(proposed)". These faces were already approved and \
                    accepted by the video platform; inventing a new look breaks continuity. Only if THIS script explicitly states a \
                    lasting change (new haircut, injury, new signature outfit) adjust that detail and mark the changed part "(changed in script)".
                    Characters not in this list are written as usual.
                    """);
            for (Character c : b.characters)
                sb.append("\n## ").append(c.name).append(" — ").append(c.age).append("\nId: ").append(c.id)
                        .append("\nAliases: ").append(c.aliases).append("\nVisual: ").append(c.visual).append("\nVoice: ").append(c.voice).append('\n');
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    /** Chép ảnh bible có ID trùng đúng ID trong reference-id-list.txt của phim này vào "Ảnh chờ duyệt/từ bible". */
    public synchronized Map<String, Object> copyImages(Project p) throws Exception {
        Bible b = get(p.series);
        if (b == null) throw new IllegalStateException("Series chưa có bible.");
        if (p.deliveredTo == null || p.deliveredTo.isBlank()) throw new IllegalStateException("Phim chưa giao 6 file.");
        Path deliver = Path.of(p.deliveredTo);
        Path list = deliver.resolve("reference-id-list.txt");
        if (!Files.isRegularFile(list)) throw new IllegalStateException("Không thấy reference-id-list.txt.");
        java.util.Set<String> ids = new java.util.HashSet<>();
        for (String l : Files.readAllLines(list, StandardCharsets.UTF_8)) {
            String id = l.replaceFirst("^\\s*\\d+\\.\\s*", "").strip().toUpperCase(Locale.ROOT);
            if (!id.isEmpty()) ids.add(id);
        }
        Path dst = deliver.resolve("Ảnh chờ duyệt").resolve("từ bible");
        Files.createDirectories(dst);
        List<String> copied = new ArrayList<>();
        for (Image im : b.images) {
            if (!ids.contains(im.refId.toUpperCase(Locale.ROOT))) continue;
            Path f = dir(p.series).resolve("images").resolve(im.file);
            if (!Files.isRegularFile(f)) continue;
            Files.copy(f, dst.resolve(im.file), StandardCopyOption.REPLACE_EXISTING);
            copied.add(im.refId);
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("copied", copied);
        m.put("to", dst.toString());
        return m;
    }
}
