package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Dự báo khối lượng + chi phí của bước Omni TRƯỚC khi chạy (chỉ để chủ dự án quyết; không chặn, không đụng kịch bản —
 * RUN_PROMPT cấm thêm tầng duyệt vào khâu viết, nên dự báo đứng ở cửa vào Omni).
 * Hệ số đo trên máy này (log phiên Claude Code, 11/2026): Page Six 10.445 chữ → 186 segment, ≈145 triệu token, ≈$88 quy đổi;
 * Mayfair 15.030 chữ → 342 segment, ≈289 triệu token ở PLANS chưa xong. Tức ~44–56 chữ kịch bản / segment 15s,
 * ~0,8 triệu token / segment, ~$0,45–0,55 / segment. Khi app này đã có phim chạy xong, hệ số $/segment lấy từ sổ chi phí của chúng.
 * Segment dài tối đa 15s nhưng trung bình ~11s (Page Six: 186 segment = 34,0 phút theo cột "Thời lượng (giây)").
 * Bảng chia tập của Writer có thể lệch xa số phút video thật (Mayfair: chia tập 35 phút → 342 segment ≈ 60+ phút),
 * nên app hiện cả hai con số cạnh nhau.
 */
@Service
public class ForecastService {
    static final double WORDS_PER_SEG_LOW = 44, WORDS_PER_SEG_HIGH = 56;
    static final double USD_PER_SEG_LOW = 0.45, USD_PER_SEG_HIGH = 0.55;
    static final double MTOK_PER_SEG = 0.8;
    /** giây / segment thực tế: Page Six 11,0 (186 seg = 34,0 phút) · selftest 12,6 (12 seg = 2,52 phút) */
    static final double SEC_PER_SEG_LOW = 10, SEC_PER_SEG_HIGH = 13;
    private static final ObjectMapper M = new ObjectMapper();

    private final ProjectStore store;
    private final CostLedger ledger;
    private final SettingsStore settings;
    private final WriterPipelineService writer;

    public ForecastService(ProjectStore store, CostLedger ledger, SettingsStore settings, WriterPipelineService writer) {
        this.store = store;
        this.ledger = ledger;
        this.settings = settings;
        this.writer = writer;
    }

    public Map<String, Object> forecast(Project p) throws Exception {
        Map<String, Object> m = new LinkedHashMap<>();
        String script = store.readText(p.id, ProjectStore.SCRIPT);
        String source = "input/final script.md";
        if (script.isBlank()) {
            WriterPipelineService.State st = writer.state(p.id);
            if (st != null) {
                String sub = !st.approvedDraft.isBlank() ? st.approvedDraft : "";
                Path f = writer.dir(p.id).resolve(sub).resolve("final script.md");
                script = WriterPipelineService.read(f);
                source = "writer/" + (sub.isBlank() ? "" : sub + "/") + "final script.md";
            }
        }
        int words = bodyWords(script);
        m.put("source", source);
        m.put("words", words);
        Double writerMinutes = writerMinutes(p);
        m.put("writerMinutes", writerMinutes);

        Cal cal = calibration(p.id);
        Integer actual = actualSegments(p);
        // số liệu hiệu chỉnh đo ở prompt 15s (nội dung 14s): prompt ngắn hơn → nhiều segment hơn, mỗi segment ngắn hơn
        // Seedance: segment dài tới 30 / 45 s (theo thời lượng clip đã chọn) → ít segment hơn; $/segment chưa hiệu chỉnh, dùng hệ số Omni × độ dài
        boolean seed = Seedance.is(p);
        int segSec = seed ? Seedance.clipSeconds(p) : p.segmentSeconds;
        double lenK = seed ? 14.0 / (segSec - 1) : 14.0 / Math.max(9, Math.min(15, p.segmentSeconds) - 1);
        double segLow = actual != null ? actual : words / cal.wordsPerSegHigh * lenK;
        double segHigh = actual != null ? actual : words / cal.wordsPerSegLow * lenK;
        m.put("segmentSeconds", segSec);
        m.put("seedance", seed);
        m.put("wordsPerSegLow", Math.round(cal.wordsPerSegLow));
        m.put("wordsPerSegHigh", Math.round(cal.wordsPerSegHigh));
        m.put("segmentsActual", actual);
        m.put("segmentsLow", Math.round(segLow));
        m.put("segmentsHigh", Math.round(segHigh));
        // segment tối đa 15s nhưng trung bình ngắn hơn: Page Six 186 segment = 34,0 phút (cột "Thời lượng (giây)") ≈ 11s/segment
        double secK = actual != null ? 1 : 1 / lenK;
        m.put("videoMinutesLow", Math.round(segLow * SEC_PER_SEG_LOW * secK / 60.0 * 10) / 10.0);
        m.put("videoMinutesHigh", Math.round(segHigh * SEC_PER_SEG_HIGH * secK / 60.0 * 10) / 10.0);

        m.put("usdPerSegLow", cal.usdPerSegLow);
        m.put("usdPerSegHigh", cal.usdPerSegHigh);
        m.put("usdSetup", Math.round(cal.usdSetup * 100) / 100.0);
        m.put("calibratedFrom", cal.films);
        // chi phí = phần dựng phim cố định (SPEAKERS…STAGING) + phần theo segment (PLANS, FIX, CONFLICTS, VOICETAGS, SUMMARIES)
        // Seedance: đo thật 13/12/2026 (phim mẫu 4 cảnh, 888API 30s): $23,4 cho 9 segment, gấp ~1,6 lần hệ số Omni × độ dài segment
        double perSegK = seed ? SEEDANCE_COST_K / lenK : 1;
        m.put("usdLow", Math.round(cal.usdSetup + segLow * cal.usdPerSegLow * perSegK));
        m.put("usdHigh", Math.round(cal.usdSetup + segHigh * cal.usdPerSegHigh * perSegK));
        m.put("mtokLow", Math.round(segLow * MTOK_PER_SEG));
        m.put("mtokHigh", Math.round(segHigh * MTOK_PER_SEG));
        m.put("spentOmni", ledger.rows(p.id).stream().filter(r -> r.kind().equals("omni")).mapToDouble(CostLedger.Row::usd).sum());
        m.put("maxCostPerRun", settings.get().maxCostPerRun);
        m.put("engineCli", !"api".equals(settings.get().engine));
        putLength(m, episodeTargets(script), episodeSeconds(p));
        return m;
    }

    // ---- thời lượng mục tiêu (IDEA_03_12_01, 04/12/2026): biên kịch ghi "(TARGET 1:40)" ở tiêu đề tập; engine tự tính giờ theo từng hành động / câu thoại
    //      và phim ra 72 phút cho mục tiêu ~30 phút (328 segment, render gấp ~2,4 lần). Chỉ cảnh báo, không tự cắt.
    static final java.util.regex.Pattern TARGET = java.util.regex.Pattern.compile("(?im)^#{1,3}\\s*(EP\\s*\\d+)\\b[^\\n]*?\\(\\s*TARGET\\s*(\\d+):(\\d{2})\\s*\\)");
    /** vượt mục tiêu bao nhiêu thì cảnh báo (1,3 = hơn 30%) */
    static final double OVER_TARGET = 1.3;

    /** EP01 → giây mục tiêu, theo thứ tự trong kịch bản; rỗng khi kịch bản không ghi */
    static Map<String, Integer> episodeTargets(String script) {
        Map<String, Integer> out = new LinkedHashMap<>();
        var mt = TARGET.matcher(script == null ? "" : script);
        while (mt.find()) out.merge(epKey(mt.group(1)), Integer.parseInt(mt.group(2)) * 60 + Integer.parseInt(mt.group(3)), Integer::sum);
        return out;
    }

    static String epKey(String s) {
        String d = s.replaceAll("\\D", "");
        return "EP" + (d.length() < 2 ? "0" + d : d);
    }

    /** EP01 → tổng giây các segment engine đã chia (planning/all-segments.json, cột seconds); rỗng khi chưa chia */
    Map<String, Double> episodeSeconds(Project p) {
        Map<String, Double> out = new LinkedHashMap<>();
        if (p.film == null || p.film.isBlank()) return out;
        Path f = Engines.omni(settings.get()).resolve("production-" + p.film).resolve("planning").resolve("all-segments.json");
        if (!Files.isRegularFile(f)) return out;
        try {
            JsonNode j = M.readTree(f.toFile());
            for (JsonNode s : j.isArray() ? j : j.path("segments")) {
                var mt = java.util.regex.Pattern.compile("(?i)^(EP\\s*\\d+)").matcher(s.path("scene").asText(""));
                if (mt.find()) out.merge(epKey(mt.group(1)), s.path("seconds").asDouble(0), Double::sum);
            }
        } catch (Exception e) {
            return new LinkedHashMap<>();
        }
        return out;
    }

    /** targetMinutes, plannedMinutes, episodes [{ep, targetSeconds, plannedSeconds}], lengthRatio và lengthWarning (null khi trong mục tiêu / không có mục tiêu) */
    static void putLength(Map<String, Object> m, Map<String, Integer> targets, Map<String, Double> planned) {
        if (targets.isEmpty()) { m.put("targetMinutes", null); m.put("lengthWarning", null); return; }
        int target = targets.values().stream().mapToInt(Integer::intValue).sum();
        m.put("targetMinutes", Math.round(target / 6.0) / 10.0);
        java.util.List<Map<String, Object>> eps = new java.util.ArrayList<>();
        for (var e : targets.entrySet()) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("ep", e.getKey());
            r.put("targetSeconds", e.getValue());
            Double got = planned.get(e.getKey());
            r.put("plannedSeconds", got == null ? null : Math.round(got));
            r.put("ratio", got == null || e.getValue() == 0 ? null : Math.round(got / e.getValue() * 10) / 10.0);
            eps.add(r);
        }
        m.put("episodes", eps);
        double plannedTotal = planned.values().stream().mapToDouble(Double::doubleValue).sum();
        double expected = plannedTotal > 0 ? plannedTotal / 60.0 : ((Number) m.getOrDefault("videoMinutesHigh", 0)).doubleValue();
        m.put("plannedMinutes", plannedTotal > 0 ? Math.round(plannedTotal / 6.0) / 10.0 : null);
        double ratio = target > 0 ? expected * 60 / target : 0;
        m.put("lengthRatio", Math.round(ratio * 10) / 10.0);
        if (ratio > OVER_TARGET) {
            String over = eps.stream().filter(r -> r.get("ratio") != null && (double) r.get("ratio") > OVER_TARGET)
                    .map(r -> r.get("ep") + " ×" + r.get("ratio")).collect(java.util.stream.Collectors.joining(", "));
            m.put("lengthWarning", String.format(java.util.Locale.ROOT, "Phim %s khoảng %.1f phút, biên kịch đặt mục tiêu %.1f phút (gấp %.1f lần) — số segment và tiền render tăng theo. %s",
                    plannedTotal > 0 ? "đã chia" : "dự kiến", expected, target / 60.0, ratio,
                    over.isEmpty() ? "Cân nhắc rút gọn kịch bản trước khi chạy Omni." : "Tập vượt nhiều: " + over + ". Cân nhắc rút gọn các tập này, hoặc chấp nhận và cắt khi dựng."));
        } else m.put("lengthWarning", null);
    }

    // ---- máy tính mục tiêu (trước khi viết): X phút / Y segment → cần bao nhiêu cảnh, chữ, thời gian, chi phí ----
    /** segment / cảnh nên nhắm: 4–6 (đo 21/11: cảnh 1 segment → phần nền của worker bị nhân lên; cảnh 17 segment → $7,5 và kéo dài cả đợt) */
    static final int SEG_PER_SCENE = 5, SEG_PER_SCENE_MIN = 4, SEG_PER_SCENE_MAX = 6;
    /** phút làm việc đo được (The Receipt, Opus 5.5 high, 3 worker): STAGING 0,40 · PLANS 1,8 phút / segment / worker */
    static final double MIN_STAGING_PER_SEG = 0.40, MIN_PLANS_PER_SEG = 1.8;
    /** Writer: 15 phút cho 7,5 phút kịch bản + vòng sửa 10,5 phút; chi phí $4,74 → ~$0,63 / phút kịch bản (tăng dần do gửi lại tập cũ) */
    static final double WRITER_USD_PER_MIN = 0.63, WRITER_MIN_PER_MIN = 2.0, WRITER_FIXED_MIN = 12;
    /** phần dựng phim theo segment ngoài SPEAKERS/SPECS/BRIEF cố định: The Receipt $6,23 / 33 segment */
    static final double USD_SETUP_PER_SEG = 0.19;

    public static Map<String, Object> target(double minutes, int segments, int workers, Cal cal) {
        Map<String, Object> m = new LinkedHashMap<>();
        int segs = segments > 0 ? segments : (int) Math.round(minutes * 60 / 12.0);
        double secPerSeg = minutes * 60 / Math.max(1, segs);
        m.put("minutes", minutes);
        m.put("segments", segs);
        m.put("secondsPerSegment", Math.round(secPerSeg * 10) / 10.0);
        m.put("secondsOk", secPerSeg >= SEC_PER_SEG_LOW - 1 && secPerSeg <= 14);
        m.put("scenesRecommended", (int) Math.round((double) segs / SEG_PER_SCENE));
        m.put("scenesMin", (int) Math.ceil((double) segs / SEG_PER_SCENE_MAX));
        m.put("scenesMax", (int) Math.floor((double) segs / SEG_PER_SCENE_MIN));
        m.put("wordsLow", Math.round(segs * cal.wordsPerSegLow() / 100.0) * 100);
        m.put("wordsHigh", Math.round(segs * cal.wordsPerSegHigh() / 100.0) * 100);
        int w = Math.max(1, workers);
        // thời gian (phút đồng hồ): Writer + Omni (SPEAKERS/SPECS/BRIEF ~10' · STAGING, PLANS chia cho số worker · đuôi ~5')
        double writerMin = WRITER_FIXED_MIN + WRITER_MIN_PER_MIN * minutes;
        double omniMin = 10 + 0.1 * segs + MIN_STAGING_PER_SEG * segs / w
                + 10 + MIN_PLANS_PER_SEG * segs / w + 5 + 0.05 * segs;
        m.put("writerMinutes", Math.round(writerMin));
        m.put("omniMinutes", Math.round(omniMin));
        m.put("totalHours", Math.round((writerMin + omniMin) / 6.0) / 10.0);
        double writerUsd = WRITER_USD_PER_MIN * minutes * (1 + minutes / 60.0);
        double omniLow = cal.usdSetup() + USD_SETUP_PER_SEG * segs + cal.usdPerSegLow() * segs;
        double omniHigh = cal.usdSetup() + USD_SETUP_PER_SEG * segs + cal.usdPerSegHigh() * segs;
        m.put("writerUsd", Math.round(writerUsd));
        m.put("omniUsdLow", Math.round(omniLow));
        m.put("omniUsdHigh", Math.round(omniHigh));
        m.put("usdLow", Math.round(writerUsd + omniLow));
        m.put("usdHigh", Math.round(writerUsd + omniHigh));
        m.put("workers", w);
        return m;
    }

    public Map<String, Object> target(double minutes, int segments) {
        return target(minutes, segments, settings.get().parallelWorkers, calibration(""));
    }

    /** Tổng phút Writer dự kiến/ước tính (bảng chia tập) — để so với số phút video Omni sẽ chia ra. */
    private Double writerMinutes(Project p) {
        try {
            WriterPipelineService.State st = writer.state(p.id);
            if (st == null || st.episodes.isEmpty()) return null;
            String sub = !st.approvedDraft.isBlank() ? st.approvedDraft + "/episodes" : "episodes";
            double sum = 0;
            for (var r : writer.runtimeRows(p.id, sub)) sum += ((Number) r.get("est")).doubleValue();
            if (sum == 0) sum = st.episodes.stream().mapToDouble(e -> e.minutes).sum();
            return Math.round(sum * 10) / 10.0;
        } catch (Exception e) {
            return null;
        }
    }

    /** Số segment thật nếu engine đã chia (planning/all-segments.json), không thì null. */
    Integer actualSegments(Project p) {
        if (p.film == null || p.film.isBlank()) return null;
        if (Seedance.is(p)) { // nhánh Seedance: số segment engine đã chia (films/<slug>/segments/*/segment.json)
            Path sd = Seedance.filmDir(Engines.seedance(settings.get()), p.film).resolve("segments");
            if (!Files.isDirectory(sd)) return null;
            try (var ls = Files.list(sd)) {
                long n = ls.filter(d -> Files.isRegularFile(d.resolve("segment.json"))).count();
                return n > 0 ? (int) n : null;
            } catch (Exception e) {
                return null;
            }
        }
        Path f = Engines.omni(settings.get()).resolve("production-" + p.film).resolve("planning").resolve("all-segments.json");
        if (!Files.isRegularFile(f)) return null;
        try {
            JsonNode j = M.readTree(f.toFile());
            JsonNode a = j.isArray() ? j : j.path("segments");
            return a.isArray() && a.size() > 0 ? a.size() : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** Bước Omni có chi phí theo số segment; các bước còn lại (SPEAKERS, SPECS, BRIEF, STAGING, INPUT…) là phần dựng phim. */
    static final java.util.Set<String> PER_SEGMENT_STAGES = java.util.Set.of("PLANS", "FIX", "CONFLICTS", "VOICETAGS", "SUMMARIES");
    /** Phần dựng phim mặc định: mẫu selftest 4 cảnh (21/11/2026) tốn $3,91 cho SPEAKERS…STAGING (bản engine cũ có thêm TIMING). */
    static final double USD_SETUP_DEFAULT = 4;
    /** Seedance: chi phí thật / ước tính theo hệ số Omni (phim mẫu selftest 4 cảnh, 13/12/2026) */
    static final double SEEDANCE_COST_K = 1.6;

    record Cal(double usdPerSegLow, double usdPerSegHigh, double usdSetup, double wordsPerSegLow, double wordsPerSegHigh, int films) {}

    /**
     * Hiệu chỉnh từ các phim đã xong trong app (sổ chi phí theo bước + số segment thật + số chữ kịch bản):
     * $/segment chỉ tính các bước theo segment (bản cũ chia cả phần dựng phim cho số segment nên phim nhỏ bị thổi lên —
     * selftest: $10,33/12 = $0,86 thô, trong khi phần theo segment chỉ $0,54); chữ/segment lấy khoảng rộng nhất giữa hệ số đo sẵn
     * và các phim thật (selftest: 81 chữ/segment, cao hơn hẳn Page Six/Mayfair 44–56).
     */
    private Cal calibration(String exceptId) {
        double perSegSum = 0, setupSum = 0, wMin = WORDS_PER_SEG_LOW, wMax = WORDS_PER_SEG_HIGH;
        int n = 0;
        try {
            for (Project q : store.list()) {
                if (q.id.equals(exceptId) || !"DONE".equals(q.omniStage) || Seedance.is(q)) continue; // hệ số Omni chỉ đo trên phim Omni
                Integer segs = actualSegments(q);
                if (segs == null || segs == 0) continue;
                double var = 0, setup = 0;
                for (CostLedger.Row r : ledger.rows(q.id)) {
                    if (!r.kind().equals("omni")) continue;
                    String st = r.stage().replaceFirst("^Bước\\s+", "").replaceAll("[^A-Z_].*$", "");
                    if (PER_SEGMENT_STAGES.contains(st)) var += r.usd(); else setup += r.usd();
                }
                if (var <= 0) continue;
                perSegSum += var / segs;
                setupSum += setup;
                int w = bodyWords(store.readText(q.id, ProjectStore.SCRIPT));
                if (w > 0) { wMin = Math.min(wMin, (double) w / segs); wMax = Math.max(wMax, (double) w / segs); }
                n++;
            }
        } catch (Exception ignored) {
        }
        if (n == 0) return new Cal(USD_PER_SEG_LOW, USD_PER_SEG_HIGH, USD_SETUP_DEFAULT, WORDS_PER_SEG_LOW, WORDS_PER_SEG_HIGH, 0);
        double avg = perSegSum / n;
        return new Cal(Math.round(avg * 0.85 * 100) / 100.0, Math.round(avg * 1.15 * 100) / 100.0, setupSum / n, wMin, wMax, n);
    }

    /** Số chữ phần thân kịch bản (sau dòng '---' đầu tiên). */
    static int bodyWords(String text) {
        if (text == null || text.isBlank()) return 0;
        String t = text.replace("\r\n", "\n");
        int i = t.indexOf("\n---\n");
        String body = i >= 0 ? t.substring(i + 5) : t;
        String s = body.strip();
        return s.isEmpty() ? 0 : s.split("\\s+").length;
    }
}
