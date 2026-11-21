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
    static final double SEC_PER_SEG_LOW = 10, SEC_PER_SEG_HIGH = 12.5;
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

        Integer actual = actualSegments(p);
        double segLow = actual != null ? actual : words / WORDS_PER_SEG_HIGH;
        double segHigh = actual != null ? actual : words / WORDS_PER_SEG_LOW;
        m.put("segmentsActual", actual);
        m.put("segmentsLow", Math.round(segLow));
        m.put("segmentsHigh", Math.round(segHigh));
        // segment tối đa 15s nhưng trung bình ngắn hơn: Page Six 186 segment = 34,0 phút (cột "Thời lượng (giây)") ≈ 11s/segment
        m.put("videoMinutesLow", Math.round(segLow * SEC_PER_SEG_LOW / 60.0 * 10) / 10.0);
        m.put("videoMinutesHigh", Math.round(segHigh * SEC_PER_SEG_HIGH / 60.0 * 10) / 10.0);

        double[] usd = calibration(p.id);
        m.put("usdPerSegLow", usd[0]);
        m.put("usdPerSegHigh", usd[1]);
        m.put("calibratedFrom", (int) usd[2]);
        m.put("usdLow", Math.round(segLow * usd[0]));
        m.put("usdHigh", Math.round(segHigh * usd[1]));
        m.put("mtokLow", Math.round(segLow * MTOK_PER_SEG));
        m.put("mtokHigh", Math.round(segHigh * MTOK_PER_SEG));
        m.put("spentOmni", ledger.rows(p.id).stream().filter(r -> r.kind().equals("omni")).mapToDouble(CostLedger.Row::usd).sum());
        m.put("maxCostPerRun", settings.get().maxCostPerRun);
        m.put("engineCli", !"api".equals(settings.get().engine));
        return m;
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

    /** $/segment: trung bình các phim đã xong trong app này (±15%), không có thì hệ số đo sẵn. [low, high, sốPhim] */
    private double[] calibration(String exceptId) {
        double sum = 0;
        int n = 0;
        try {
            for (Project q : store.list()) {
                if (q.id.equals(exceptId) || !"DONE".equals(q.omniStage)) continue;
                Integer segs = actualSegments(q);
                if (segs == null) continue;
                double usd = ledger.rows(q.id).stream().filter(r -> r.kind().equals("omni")).mapToDouble(CostLedger.Row::usd).sum();
                if (usd <= 0) continue;
                sum += usd / segs;
                n++;
            }
        } catch (Exception ignored) {
        }
        if (n == 0) return new double[]{USD_PER_SEG_LOW, USD_PER_SEG_HIGH, 0};
        double avg = sum / n;
        return new double[]{Math.round(avg * 0.85 * 100) / 100.0, Math.round(avg * 1.15 * 100) / 100.0, n};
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
