package studio.script;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * Ba báo cáo kiểm chất lượng ghi khi giao file (02/12/2026; docs/KE-HOACH-BOI-CANH-DIEN-XUAT-VI-TRI-2026-12-02.md). Chỉ báo, không chặn job.
 *   KIEM-TRA-DIEN-XUAT.md  từ biểu cảm theo từng nhân vật, cặp nhân vật diễn na ná nhau, chỗ trái hồ sơ (hồ sơ "không quát" mà prompt "shout")
 *   KIEM-TRA-VI-TRI.md     cut nhiều người mà có người chưa được ghi bên khung; người có diễn mà quay lưng về máy
 *   KIEM-TRA-BOI-CANH.md   bối cảnh có phần đồ trang trí mỏng trong prompt ảnh tham chiếu
 * Đọc thẳng file engine viết ra (video-full/NNN/prompt.txt, assets/reference-prompts.txt) + characters.md của dự án.
 */
public final class QualityReports {
    private QualityReports() {}

    public static final String ACTING_MD = "KIEM-TRA-DIEN-XUAT.md";
    public static final String POSITION_MD = "KIEM-TRA-VI-TRI.md";
    public static final String SET_MD = "KIEM-TRA-BOI-CANH.md";

    /** từ "áp chung" hay gặp: xuất hiện ở mọi nhân vật là dấu hiệu viết theo thể loại chứ không theo người */
    static final List<String> GENERIC = List.of("cold", "hard", "harden", "steel", "icy", "contempt", "smug", "scorn", "sneer", "narrow", "jaw",
            "clench", "glare", "cutting", "sharp", "firm", "steady", "calm", "flat", "level", "low", "quiet", "soft", "warm", "loud", "shout",
            "clipped", "measured", "slow", "fast", "tight", "tense", "tremb", "tear", "smile", "smirk", "grin", "frown", "wide", "stare");
    private static final Pattern WORD = Pattern.compile("[a-z]+");
    private static final Pattern NEVER_LOUD = Pattern.compile("(never|doesn'?t|does not|won'?t|rarely)\\s+(shout|yell|raise[sd]?\\s+(his|her|their)\\s+voice|scream)", Pattern.CASE_INSENSITIVE);
    private static final Pattern LOUD = Pattern.compile("\\b(shout\\w*|yell\\w*|scream\\w*|full-voice|bellow\\w*)\\b", Pattern.CASE_INSENSITIVE);

    record Cut(int seg, int no, String size, String composition, List<String[]> perf, List<String[]> lines) {}

    /** đọc mọi cut của video-full/NNN/prompt.txt */
    static List<Cut> cuts(Path ws) throws Exception {
        List<Cut> out = new ArrayList<>();
        Path vf = ws.resolve("video-full");
        if (!Files.isDirectory(vf)) return out;
        List<Path> dirs;
        try (Stream<Path> s = Files.list(vf)) { dirs = s.filter(d -> d.getFileName().toString().matches("\\d+") && Files.exists(d.resolve("prompt.txt"))).sorted().toList(); }
        for (Path d : dirs) {
            int seg = Integer.parseInt(d.getFileName().toString());
            String t = Files.readString(d.resolve("prompt.txt"), StandardCharsets.UTF_8).replace("\r", "");
            String[] blocks = t.split("\n(?=\\[\\d+(?:\\.\\d+)?-\\d+(?:\\.\\d+)?s\\])");
            int no = 0;
            for (String b : blocks) {
                if (!b.startsWith("[")) continue;
                no++;
                String size = field(b, "Shot size"), comp = field(b, "Composition");
                List<String[]> perf = new ArrayList<>(), lines = new ArrayList<>();
                String sect = "";
                for (String l : b.split("\n")) {
                    if (l.matches("^[A-Z][A-Za-z ]+:.*") && !l.startsWith("- ")) sect = l.substring(0, l.indexOf(':'));
                    if (!l.startsWith("- ")) continue;
                    if (sect.equals("Performance")) {
                        int i = l.indexOf(" — ");
                        if (i > 2) perf.add(new String[]{l.substring(2, i).strip(), l.substring(i + 3)});
                    } else if (sect.equals("Dialogue")) {
                        int i = l.indexOf(',');
                        if (i > 2) lines.add(new String[]{l.substring(2, i).strip(), l.substring(i + 1)});
                    }
                }
                out.add(new Cut(seg, no, size, comp, perf, lines));
            }
        }
        return out;
    }

    private static String field(String block, String name) {
        Matcher m = Pattern.compile("(?m)^" + Pattern.quote(name) + ": (.*)$").matcher(block);
        return m.find() ? m.group(1) : "";
    }

    // ------------------------------------------------------------------ diễn xuất

    public record ActingResult(int people, List<String> samePairs, List<String> against, List<String> noProfile, String md) {}

    public static ActingResult acting(Path ws, Path charactersMd) throws Exception {
        List<Acting.Profile> prof = Files.exists(charactersMd) ? Acting.parse(Files.readString(charactersMd, StandardCharsets.UTF_8)) : List.of();
        Map<String, Acting.Profile> byShort = new LinkedHashMap<>();
        for (Acting.Profile p : prof) {
            byShort.putIfAbsent(Acting.shortName(p), p);
            byShort.putIfAbsent(p.name().split("\\s+")[0], p); // prompt đôi khi gọi bằng chữ đầu của tên ("Det.", "Big")
        }
        List<Cut> cs = cuts(ws);
        Map<String, Map<String, Integer>> words = new TreeMap<>();
        Map<String, Integer> entries = new TreeMap<>();
        List<String> against = new ArrayList<>();
        for (Cut c : cs) {
            for (String[] e : c.perf()) count(words, entries, e[0], e[1]);
            for (String[] e : c.lines()) {
                count(words, entries, e[0], e[1]);
                Acting.Profile p = byShort.get(e[0]);
                if (p != null && NEVER_LOUD.matcher(p.all()).find()) {
                    Matcher m = LOUD.matcher(e[1].replaceAll("\"[^\"]*\"", ""));
                    if (m.find()) against.add("Segment " + c.seg() + " cut " + c.no() + ": **" + e[0] + "** — hồ sơ ghi không quát/không lớn tiếng, prompt ghi “" + m.group() + "”");
                }
            }
        }
        List<String> main = entries.entrySet().stream().filter(x -> x.getValue() >= 15).sorted(Map.Entry.<String, Integer>comparingByValue().reversed()).map(Map.Entry::getKey).toList();
        List<String> pairs = new ArrayList<>();
        for (int i = 0; i < main.size(); i++)
            for (int j = i + 1; j < main.size(); j++) {
                double s = cosine(words.get(main.get(i)), words.get(main.get(j)));
                if (s >= 0.85) pairs.add(String.format(Locale.ROOT, "**%s** ↔ **%s**: độ giống %.0f%% (cùng bộ từ: %s)", main.get(i), main.get(j), s * 100,
                        String.join(", ", shared(words.get(main.get(i)), words.get(main.get(j))))));
            }
        List<String> noProfile = prof.stream().filter(p -> p.behavior().isEmpty()).map(Acting.Profile::name).toList();

        StringBuilder md = new StringBuilder("# Kiểm diễn xuất theo tính cách\n\n")
                .append("Đọc từ `video-full/*/prompt.txt` (dòng Performance + Dialogue) và `characters.md`. Chỉ báo, không chặn. ")
                .append("Từ \"áp chung\" (cold, hard, contempt, smug, jaw…) xuất hiện dày ở mọi nhân vật = đang viết theo thể loại, không theo người.\n\n");
        md.append("## Hồ sơ diễn trong characters.md\n\n");
        if (prof.isEmpty()) md.append("- Không đọc được characters.md.\n\n");
        else md.append("- ").append(prof.size() - noProfile.size()).append("/").append(prof.size()).append(" nhân vật có Pressure / Countered / Falls / Mask.\n")
                .append(noProfile.isEmpty() ? "" : "- Thiếu hồ sơ diễn: " + String.join(", ", noProfile) + "\n").append("\n");
        md.append("## Từ biểu cảm hay dùng nhất của từng nhân vật\n\n| Nhân vật | Số mục diễn/thoại | Từ áp chung (số lần / 100 mục) |\n|---|---:|---|\n");
        for (String n : main) {
            int e = entries.get(n);
            String top = words.get(n).entrySet().stream().sorted(Map.Entry.<String, Integer>comparingByValue().reversed()).limit(6)
                    .map(x -> x.getKey() + " " + Math.round(x.getValue() * 100.0 / e)).reduce((a, b) -> a + " · " + b).orElse("—");
            md.append("| ").append(n).append(" | ").append(e).append(" | ").append(top).append(" |\n");
        }
        md.append("\n## Cặp nhân vật diễn na ná nhau (độ giống bộ từ ≥ 85%)\n\n").append(pairs.isEmpty() ? "- Không có.\n" : "- " + String.join("\n- ", pairs) + "\n");
        md.append("\n## Chỗ trái hồ sơ\n\n").append(against.isEmpty() ? "- Không có.\n" : "- " + String.join("\n- ", against.subList(0, Math.min(60, against.size()))) + "\n");
        return new ActingResult(main.size(), pairs, against, noProfile, md.toString());
    }

    private static void count(Map<String, Map<String, Integer>> words, Map<String, Integer> entries, String who, String text) {
        if (who.isBlank() || who.length() > 40) return;
        entries.merge(who, 1, Integer::sum);
        Map<String, Integer> w = words.computeIfAbsent(who, k -> new TreeMap<>());
        Matcher m = WORD.matcher(text.replaceAll("\"[^\"]*\"", "").toLowerCase(Locale.ROOT));
        while (m.find()) {
            String x = m.group();
            for (String g : GENERIC) if (x.startsWith(g)) { w.merge(g, 1, Integer::sum); break; }
        }
    }

    static double cosine(Map<String, Integer> a, Map<String, Integer> b) {
        double dot = 0, na = 0, nb = 0;
        for (String g : GENERIC) {
            int x = a.getOrDefault(g, 0), y = b.getOrDefault(g, 0);
            dot += (double) x * y; na += (double) x * x; nb += (double) y * y;
        }
        return na == 0 || nb == 0 ? 0 : dot / Math.sqrt(na * nb);
    }

    private static List<String> shared(Map<String, Integer> a, Map<String, Integer> b) {
        return GENERIC.stream().filter(g -> a.getOrDefault(g, 0) > 0 && b.getOrDefault(g, 0) > 0)
                .sorted(Comparator.comparingInt((String g) -> -(a.getOrDefault(g, 0) + b.getOrDefault(g, 0)))).limit(5).toList();
    }

    // ------------------------------------------------------------------ vị trí

    public record PositionResult(int multi, int missing, int placed, int backTurned, String md) {}

    private static final Pattern SIDE = Pattern.compile("\\b(left|right|centre|center|foreground|background|out of (the )?frame|off frame|behind the camera)\\b", Pattern.CASE_INSENSITIVE);

    public static PositionResult positions(Path ws) throws Exception {
        List<Cut> cs = cuts(ws);
        int multi = 0, placed = 0;
        List<String> missing = new ArrayList<>(), back = new ArrayList<>();
        for (Cut c : cs) {
            List<String> who = c.perf().stream().map(e -> e[0]).filter(n -> !n.isBlank()).distinct().toList();
            String comp = c.composition();
            if (comp.contains("positions in this shot")) placed++;
            String pos = comp.contains("positions in this shot:") ? comp.substring(comp.indexOf("positions in this shot:")) : "";
            for (String n : who) {
                Matcher m = Pattern.compile("\\b" + Pattern.quote(n) + "\\b[^;]*?with their back to the camera").matcher(pos);
                if (m.find()) back.add("Segment " + c.seg() + " cut " + c.no() + ": **" + n + "** có diễn nhưng quay lưng về máy theo sơ đồ vị trí");
            }
            if (who.size() < 2 || c.size().toLowerCase(Locale.ROOT).matches("(extreme )?close.*|insert.*")) continue;
            multi++;
            List<String> lack = new ArrayList<>();
            for (String n : who) if (!placedIn(comp, n)) lack.add(n);
            if (!lack.isEmpty()) missing.add("Segment " + c.seg() + " cut " + c.no() + " (" + c.size() + "): chưa rõ vị trí trong khung của " + String.join(", ", lack));
        }
        StringBuilder md = new StringBuilder("# Kiểm vị trí nhân vật trong khung\n\n")
                .append("Mỗi cut được video vẽ riêng từ chữ của chính nó: người không được ghi bên trái/giữa/phải khung thì model tự chọn chỗ → nhân vật \"chạy loạn\". Chỉ báo, không chặn.\n\n")
                .append("- Cut có từ 2 người diễn trở lên (trừ cận cảnh): ").append(multi).append("\n")
                .append("- Cut có dòng vị trí tự động \"positions in this shot\" (ghim frame-people của engine): ").append(placed).append("/").append(cs.size()).append("\n")
                .append("- Cut nhiều người còn người chưa rõ vị trí: ").append(missing.size()).append("\n")
                .append("- Người có diễn mà quay lưng về máy: ").append(back.size()).append("\n\n");
        if (placed == 0 && !cs.isEmpty()) md.append("> Phim này dựng trước bản 02/12/2026 (chưa có ghim `source/frame-people.json`) nên chưa có dòng vị trí tự động.\n\n");
        md.append("## Cut còn người chưa rõ vị trí\n\n").append(missing.isEmpty() ? "- Không có.\n" : "- " + String.join("\n- ", missing.subList(0, Math.min(120, missing.size()))) + "\n");
        md.append("\n## Người có diễn mà quay lưng về máy (mặt không đọc được)\n\n").append(back.isEmpty() ? "- Không có.\n" : "- " + String.join("\n- ", back.subList(0, Math.min(120, back.size()))) + "\n");
        return new PositionResult(multi, missing.size(), placed, back.size(), md.toString());
    }

    /** người này có được đặt vào khung trong câu Composition không (một mệnh đề có tên + một từ chỉ bên / lớp / ngoài khung) */
    static boolean placedIn(String comp, String name) {
        for (String clause : comp.split("[;]|,(?=\\s*[A-Z])")) {
            if (!Pattern.compile("\\b" + Pattern.quote(name) + "\\b").matcher(clause).find()) continue;
            if (SIDE.matcher(clause).find()) return true;
        }
        return false;
    }

    // ------------------------------------------------------------------ bối cảnh

    public record SetResult(int locations, List<String> thin, String md) {}

    /** dưới mức này thì bối cảnh "mỏng": số món trong STABLE DRESSING + số dấu vết sử dụng */
    static final int THIN_ITEMS = 15;

    public static SetResult sets(Path ws) throws Exception {
        Path f = ws.resolve("assets").resolve("reference-prompts.txt");
        List<String[]> rows = new ArrayList<>();
        if (Files.exists(f))
            for (String l : Files.readAllLines(f, StandardCharsets.UTF_8)) {
                if (!l.startsWith("Photorealistic location reference sheet")) continue;
                String place = between(l, "THE PLACE: ", ":");
                if (place.length() > 80) place = place.substring(0, 80) + "…";
                String dressing = between(l, "STABLE DRESSING", "STATE OF USE");
                String traces = between(l, "Visible traces:", ".");
                int items = items(dressing), tr = items(traces);
                rows.add(new String[]{place, String.valueOf(items), String.valueOf(tr), String.valueOf(items + tr)});
            }
        List<String> thin = rows.stream().filter(r -> Integer.parseInt(r[3]) < THIN_ITEMS).map(r -> r[0]).toList();
        StringBuilder md = new StringBuilder("# Kiểm độ đầy đặn của bối cảnh\n\n")
                .append("Đếm số món trong phần STABLE DRESSING và số dấu vết sử dụng (Visible traces) của prompt ảnh tham chiếu bối cảnh ")
                .append("(`assets/reference-prompts.txt`). Dưới ").append(THIN_ITEMS).append(" món thường ra phòng trống, tường trơn. Chỉ báo, không chặn; ")
                .append("cách bày theo lớp: engine `references/set-dressing.md`.\n\n");
        if (rows.isEmpty()) md.append("- Không tìm thấy prompt ảnh bối cảnh.\n");
        else {
            md.append("- ").append(rows.size()).append(" bối cảnh, ").append(thin.size()).append(" bối cảnh mỏng.\n\n| Bối cảnh | Đồ trang trí | Dấu vết sử dụng | Tổng | |\n|---|---:|---:|---:|---|\n");
            for (String[] r : rows) md.append("| ").append(r[0].replace("|", "/")).append(" | ").append(r[1]).append(" | ").append(r[2]).append(" | ").append(r[3])
                    .append(" | ").append(Integer.parseInt(r[3]) < THIN_ITEMS ? "⚠ mỏng" : "").append(" |\n");
        }
        return new SetResult(rows.size(), thin, md.toString());
    }

    private static String between(String s, String a, String b) {
        int i = s.indexOf(a);
        if (i < 0) return "";
        i += a.length();
        int j = s.indexOf(b, i);
        return (j < 0 ? s.substring(i) : s.substring(i, j)).strip();
    }

    /** số món trong một chuỗi liệt kê (tách ; , và "and") */
    static int items(String s) {
        if (s == null || s.isBlank()) return 0;
        String t = s.replaceAll("\\([^)]*\\)", "").replaceFirst("^[^:]{0,80}\\):", "").replaceFirst("^[^:]{0,80}:", "");
        int n = 0;
        for (String x : t.split("[;,]|\\band\\b")) if (x.strip().split("\\s+").length >= 2) n++;
        return n;
    }

    // ------------------------------------------------------------------ ghi

    public static String writeAll(Path ws, Path charactersMd, Path dest) throws Exception {
        ActingResult a = acting(ws, charactersMd);
        PositionResult p = positions(ws);
        SetResult s = sets(ws);
        Files.writeString(dest.resolve(ACTING_MD), a.md(), StandardCharsets.UTF_8);
        Files.writeString(dest.resolve(POSITION_MD), p.md(), StandardCharsets.UTF_8);
        Files.writeString(dest.resolve(SET_MD), s.md(), StandardCharsets.UTF_8);
        return String.format("🎭 Diễn xuất: %d cặp na ná, %d chỗ trái hồ sơ, %d nhân vật thiếu hồ sơ diễn → %s · 📍 Vị trí: %d/%d cut nhiều người còn người chưa rõ chỗ, %d người diễn mà quay lưng → %s · 🏠 Bối cảnh: %d/%d mỏng → %s",
                a.samePairs().size(), a.against().size(), a.noProfile().size(), ACTING_MD, p.missing(), p.multi(), p.backTurned(), POSITION_MD, s.thin().size(), s.locations(), SET_MD);
    }
}
