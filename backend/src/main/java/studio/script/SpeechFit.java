package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Kiểm thời lượng thoại trong prompt video đã giao (không tốn token, không sửa engine).
 *
 * Engine Omni tính thời gian một câu theo 2,6 từ/giây (protocol.mjs, cố định). Video render thật (Seedance) nói chậm hơn, nhất là
 * khi lời chỉ dẫn bắt ngắt nghỉ / kéo dài / nghẹn / bỏ lửng — câu tràn sang shot sau hoặc bị cắt khi clip hết giờ (bên video báo
 * 27/11). Lớp này đọc production-&lt;phim&gt;/video-full/&lt;n&gt;/prompt.txt, cộng các shot mà engine cho nói nối ("Dialogue span …
 * next N shots"), ước lượng thời gian cần theo nhịp thật và liệt kê:
 *  - TIME: câu không đủ giờ trong khoảng shot của nó (sẽ tràn sang shot sau / người khác nói đè);
 *  - END: câu ở shot cuối clip không đủ giờ (bị cắt cụt khi clip hết);
 *  - PHONE: prompt yêu cầu giọng "nén như qua điện thoại" cho đầu dây bên kia mà người trong khung cũng có thoại
 *    (model hay làm nghẹt luôn giọng người trên hình).
 * Đọc được cả hai kiểu prompt: timeline (Dialogue: - Tên, chỉ dẫn: "câu") và văn xuôi (Tên's line (chỉ dẫn): {câu}).
 */
public final class SpeechFit {
    /** nhịp nói thật đo trên video Seedance (Idea 25: ~2,3–2,8 từ/giây với thoại kịch) */
    public static final double WORDS_PER_SECOND = 2.5;
    /** mỗi chỗ ngắt trong câu (dấu chấm giữa câu, …, —) */
    static final double PAUSE = 0.25;
    /** nhân vật bắt đầu nói trễ sau mỗi lần cắt (Idea 25 video 003: trễ ~1,5 s ở shot cuối → câu cụt) */
    static final double LEAD = 0.5;
    /** chỉ dẫn làm câu chậm lại: nhân thời gian */
    static final double SLOW_FACTOR = 1.1;
    static final Pattern SLOW = Pattern.compile("\\b(drawn[- ]out|draws? out|trail(s|ing)? off|trailing|pause[sd]?|pausing|halting|hesitant|hesitat\\w*|"
            + "slow(ly|ing|s)?|catch(es|ing)?|caught|crack(s|ing)?|break(s|ing)?|broken|chok\\w*|sob\\w*|whisper\\w*|measured|deliberate|"
            + "each word|word by word|stretch\\w*|linger\\w*)\\b", Pattern.CASE_INSENSITIVE);

    private static final ObjectMapper JSON = new ObjectMapper();
    private static final Pattern SHOT = Pattern.compile("(?m)^\\[(\\d+(?:\\.\\d+)?)-(\\d+(?:\\.\\d+)?)s\\]([^\\n]*)$");
    private static final Pattern FINAL = Pattern.compile("(?m)^\\[final hold\\]");
    /** timeline: "- Harold, accuses …; voice loud …: "You ignored …"" */
    private static final Pattern LINE_T = Pattern.compile("(?m)^- ([^,\\n:]{1,40}),([^\\n]*?):\\s*\"([^\"\\n]+)\"\\s*$");
    /** văn xuôi: "Martha's line (voice catching): {Even my John's ring.}" */
    private static final Pattern LINE_N = Pattern.compile("(?m)^(.{1,40}?)'s line([^:\\n]*):\\s*\\{([^}\\n]+)\\}");
    private static final Pattern SPAN = Pattern.compile("Dialogue span:[^\\n]*?next (\\d+|one|two|three|four|five) shots?", Pattern.CASE_INSENSITIVE);
    /** câu tràn sang shot sau dưới mức này thì bỏ qua (nghe vẫn tự nhiên); câu ở shot cuối thì không có chỗ tràn */
    static final double SPILL_OK = 1.0;
    private static final Pattern DURATION = Pattern.compile("Requested duration: (\\d+(?:\\.\\d+)?) seconds");
    private static final Pattern WORD = Pattern.compile("[\\p{L}0-9']+");
    private static final Pattern BREAK = Pattern.compile("(\\.{3}|…|—|–|--|[.?!;:](?=\\s+\\S))");
    private static final Pattern PHONE = Pattern.compile("compressed sound of a phone call|like a phone speaker|through the phone speaker|through the speakerphone",
            Pattern.CASE_INSENSITIVE);

    public record Issue(int segment, String scene, String kind, String shot, double seconds, double needed, int words,
                        String speaker, String text, String direction) {}

    public record Report(int segments, int lines, List<Issue> issues) {
        public long count(String kind) { return issues.stream().filter(i -> i.kind.equals(kind)).count(); }
    }

    private SpeechFit() {}

    /** Thời gian cần để nói câu (giây) theo nhịp thật, có tính chỗ ngắt và chỉ dẫn làm chậm. */
    public static double needed(String text, String direction) {
        int words = words(text);
        Matcher b = BREAK.matcher(text.strip());
        int breaks = 0;
        while (b.find()) breaks++;
        double t = words / WORDS_PER_SECOND + breaks * PAUSE + LEAD;
        if (direction != null && SLOW.matcher(direction).find()) t *= SLOW_FACTOR;
        return Math.round(t * 10) / 10.0;
    }

    static int words(String text) {
        Matcher m = WORD.matcher(text);
        int n = 0;
        while (m.find()) n++;
        return n;
    }

    /** Quét mọi segment trong production-&lt;phim&gt;/video-full. Không có thư mục → báo cáo rỗng. */
    public static Report scan(Path ws) throws Exception {
        List<Issue> out = new ArrayList<>();
        Path vf = ws == null ? null : ws.resolve("video-full");
        int segs = 0, lines = 0;
        if (vf == null || !Files.isDirectory(vf)) return new Report(0, 0, out);
        List<Path> dirs;
        try (var s = Files.list(vf)) {
            dirs = s.filter(d -> d.getFileName().toString().matches("\\d+") && Files.isRegularFile(d.resolve("prompt.txt")))
                    .sorted((a, b) -> Integer.compare(Integer.parseInt(a.getFileName().toString()), Integer.parseInt(b.getFileName().toString())))
                    .toList();
        }
        for (Path d : dirs) {
            int n = Integer.parseInt(d.getFileName().toString());
            String scene = "";
            Path src = d.resolve("source.json");
            if (Files.isRegularFile(src)) {
                try {
                    JsonNode j = JSON.readTree(src.toFile());
                    scene = j.path("scene").asText("");
                } catch (Exception ignored) {
                }
            }
            segs++;
            lines += check(n, scene, Files.readString(d.resolve("prompt.txt"), StandardCharsets.UTF_8), out);
        }
        return new Report(segs, lines, out);
    }

    private record Shot(double a, double b, String body) {}

    /** Kiểm một prompt; thêm lỗi vào out, trả về số câu thoại đã đọc. */
    static int check(int n, String scene, String prompt, List<Issue> out) {
        String t = prompt.replace("\r", "");
        List<Shot> shots = new ArrayList<>();
        Matcher m = SHOT.matcher(t);
        List<int[]> pos = new ArrayList<>();
        List<double[]> times = new ArrayList<>();
        while (m.find()) {
            pos.add(new int[]{m.start(), m.end()});
            times.add(new double[]{Double.parseDouble(m.group(1)), Double.parseDouble(m.group(2))});
        }
        Matcher fh = FINAL.matcher(t);
        int tailEnd = t.length();
        for (int i = 0; i < pos.size(); i++) {
            int end = i + 1 < pos.size() ? pos.get(i + 1)[0] : tailEnd;
            if (i + 1 == pos.size() && fh.find(pos.get(i)[1])) end = fh.start();
            // văn xuôi: mô tả shot nằm cùng dòng với [a-bs]
            String body = t.substring(pos.get(i)[0], end);
            shots.add(new Shot(times.get(i)[0], times.get(i)[1], body));
        }
        if (shots.isEmpty()) return 0;
        double clipEnd = shots.get(shots.size() - 1).b;
        Matcher dm = DURATION.matcher(t);
        double hold = dm.find() ? Math.max(0, Double.parseDouble(dm.group(1)) - clipEnd) : 0; // giây giữ hình cuối clip
        int count = 0;
        boolean phone = PHONE.matcher(t).find();
        List<String> onScreen = new ArrayList<>();

        for (int i = 0; i < shots.size(); i++) {
            Shot sh = shots.get(i);
            List<String[]> ls = lines(sh.body);
            if (ls.isEmpty()) continue;
            int last = i;
            Matcher sp = SPAN.matcher(sh.body);
            if (sp.find()) last = Math.min(shots.size() - 1, i + num(sp.group(1)));
            // các shot nói nối mà cũng có câu riêng: gộp vào cùng một khoảng
            for (int k = i + 1; k <= last; k++) ls.addAll(lines(shots.get(k).body));
            double avail = shots.get(last).b - sh.a;
            double need = 0;
            int words = 0;
            List<String> who = new ArrayList<>(), text = new ArrayList<>(), dir = new ArrayList<>();
            for (String[] l : ls) {
                need += needed(l[2], l[1]);
                words += words(l[2]);
                if (!who.contains(l[0])) who.add(l[0]);
                text.add(l[2]);
                if (!l[1].isBlank()) dir.add(l[1].strip());
                if (!onScreen.contains(l[0])) onScreen.add(l[0]);
            }
            need = Math.round(need * 10) / 10.0;
            count += ls.size();
            String range = fmt(sh.a) + "-" + fmt(shots.get(last).b) + "s";
            boolean atEnd = shots.get(last).b >= clipEnd - 0.01;
            if (atEnd ? need > avail + hold : need > avail + SPILL_OK) {
                out.add(new Issue(n, scene, atEnd ? "END" : "TIME", range, round(avail), need, words,
                        String.join(", ", who), String.join(" / ", text), clip(String.join(" | ", dir), 160)));
            }
            i = last;
        }
        if (phone && !onScreen.isEmpty())
            out.add(new Issue(n, scene, "PHONE", "", 0, 0, 0, String.join(", ", onScreen), "", ""));
        return count;
    }

    /** [người nói, chỉ dẫn, câu] của mọi câu thoại trong một shot (cả hai kiểu prompt). */
    private static List<String[]> lines(String body) {
        List<String[]> r = new ArrayList<>();
        boolean timeline = body.contains("Dialogue:");
        if (timeline) {
            int at = body.indexOf("Dialogue:");
            Matcher m = LINE_T.matcher(body.substring(at));
            while (m.find()) {
                String who = m.group(1).strip();
                if (who.toLowerCase(Locale.ROOT).startsWith("dialogue")) continue;
                r.add(new String[]{who, m.group(2), m.group(3)});
            }
        }
        Matcher m = LINE_N.matcher(body);
        while (m.find()) {
            String who = m.group(1).replaceAll("^.*[.;] ", "").strip();
            String txt = m.group(3).strip().replaceAll("^'(.*)'$", "$1");
            r.add(new String[]{who, m.group(2), txt});
        }
        return r;
    }

    private static int num(String s) {
        return switch (s.toLowerCase(Locale.ROOT)) {
            case "one" -> 1; case "two" -> 2; case "three" -> 3; case "four" -> 4; case "five" -> 5;
            default -> Integer.parseInt(s);
        };
    }

    private static double round(double d) { return Math.round(d * 10) / 10.0; }

    private static String fmt(double d) { return d == Math.rint(d) ? String.valueOf((long) d) : String.valueOf(d); }

    private static String clip(String s, int max) { return s.length() <= max ? s : s.substring(0, max - 1) + "…"; }

    // ------------------------------------------------------------------ báo cáo

    public static final String MD = "KIEM-TRA-THOAI.md";
    public static final String CSV = "KIEM-TRA-THOAI.csv";

    /** Ghi báo cáo .md (đọc) + .csv (lọc trong Excel) vào thư mục giao. */
    public static void write(Report r, Path dest) throws Exception {
        StringBuilder md = new StringBuilder();
        md.append("# Kiểm tra thời lượng thoại\n\n")
          .append(String.format(Locale.ROOT, "%d segment · %d câu thoại · ước theo nhịp %.1f từ/giây, cộng %.1f s nhân vật mở miệng trễ sau mỗi lần cắt và %.2f s mỗi chỗ ngắt câu "
                  + "(engine chỉ tính 2,6 từ/giây + 0,3 s)%n%n", r.segments(), r.lines(), WORDS_PER_SECOND, LEAD, PAUSE))
          .append("- **Cắt cuối clip** (").append(r.count("END")).append("): câu ở shot cuối không đủ giờ, render dễ bị cụt chữ cuối.\n")
          .append("- **Tràn shot** (").append(r.count("TIME")).append("): câu dài hơn khoảng shot của nó, sẽ nói lấn sang shot sau.\n")
          .append("- **Giọng điện thoại** (").append(r.count("PHONE")).append("): có giọng \"nén qua điện thoại\" trong khi người trên hình cũng nói, nghe kỹ giọng người trên hình có bị nghẹt theo không.\n\n")
          .append("Cách xử lý khi render: tăng thời lượng segment (nếu nền tảng cho), hoặc bỏ bớt chỉ dẫn kéo dài / ngắt nghỉ của câu đó, ")
          .append("hoặc render lại và nghe kỹ chữ cuối.\n");
        for (String kind : List.of("END", "TIME")) {
            List<Issue> is = r.issues().stream().filter(i -> i.kind().equals(kind)).toList();
            if (is.isEmpty()) continue;
            md.append("\n## ").append(kind.equals("END") ? "Cắt cuối clip" : "Tràn shot").append("\n\n")
              .append("| Segment | Cảnh | Giây | Có | Cần | Người nói | Câu |\n|---|---|---|---|---|---|---|\n");
            for (Issue i : is)
                md.append(String.format(Locale.ROOT, "| %d | %s | %s | %.1fs | %.1fs | %s | %s |%n", i.segment(), i.scene(), i.shot(),
                        i.seconds(), i.needed(), i.speaker(), i.text().replace("|", "/")));
        }
        List<Issue> ph = r.issues().stream().filter(i -> i.kind().equals("PHONE")).toList();
        if (!ph.isEmpty()) {
            md.append("\n## Giọng điện thoại cùng người nói trên hình\n\n| Segment | Cảnh | Người nói trên hình |\n|---|---|---|\n");
            for (Issue i : ph) md.append("| ").append(i.segment()).append(" | ").append(i.scene()).append(" | ").append(i.speaker()).append(" |\n");
        }
        Files.writeString(dest.resolve(MD), md, StandardCharsets.UTF_8);

        StringBuilder csv = new StringBuilder("\uFEFFsegment,canh,loai,giay,co_s,can_s,so_tu,nguoi_noi,cau,chi_dan\n");
        for (Issue i : r.issues())
            csv.append(i.segment()).append(',').append(q(i.scene())).append(',').append(i.kind()).append(',').append(q(i.shot())).append(',')
               .append(i.seconds()).append(',').append(i.needed()).append(',').append(i.words()).append(',').append(q(i.speaker())).append(',')
               .append(q(i.text())).append(',').append(q(i.direction())).append('\n');
        Files.writeString(dest.resolve(CSV), csv, StandardCharsets.UTF_8);
    }

    private static String q(String s) { return "\"" + (s == null ? "" : s.replace("\"", "\"\"")) + "\""; }
}
