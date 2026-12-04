package studio.script;

import org.junit.jupiter.api.Test;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** Tối ưu Omni đợt 4 (04/12/2026): IDEA_03_12_01 ra 72 phút cho mục tiêu ~30 phút — so thời lượng đã chia với mục tiêu biên kịch ghi ở tiêu đề tập. */
class ForecastLengthTest {

    static final String SCRIPT = """
            # IDEA_03_12_01

            # EP01 — JUST A CLEANING LADY (TARGET 1:40)
            text
            # EP02 — THE PROMISE (TARGET 1:20)
            text
            # EP10 — WHAT ABOUT MY LIFE? (target 2:30)
            """;

    @Test
    void readsEpisodeTargetsFromHeadings() {
        Map<String, Integer> t = ForecastService.episodeTargets(SCRIPT);
        assertEquals(Map.of("EP01", 100, "EP02", 80, "EP10", 150), t);
        assertEquals(List.of("EP01", "EP02", "EP10"), List.copyOf(t.keySet()), "theo thứ tự kịch bản");
        assertTrue(ForecastService.episodeTargets("# EP01 — NO TARGET\ntext").isEmpty());
        assertTrue(ForecastService.episodeTargets(null).isEmpty());
    }

    @Test
    void warnsWhenThePlannedFilmIsFarLongerThanTheTarget() {
        Map<String, Object> m = new LinkedHashMap<>();
        Map<String, Double> planned = new LinkedHashMap<>();
        planned.put("EP01", 246.0); // 4,1 phút cho 1:40
        planned.put("EP02", 90.0);
        planned.put("EP10", 108.0); // ngắn hơn mục tiêu
        ForecastService.putLength(m, ForecastService.episodeTargets(SCRIPT), planned);
        assertEquals(5.5, m.get("targetMinutes"));
        assertEquals(7.4, m.get("plannedMinutes"));
        assertEquals(1.3, m.get("lengthRatio"));
        String w = (String) m.get("lengthWarning");
        assertNotNull(w, "444s / 330s = 1,35 > 1,3");
        assertTrue(w.contains("EP01 ×2.5") && !w.contains("EP02") && !w.contains("EP10"), w);
        @SuppressWarnings("unchecked") List<Map<String, Object>> eps = (List<Map<String, Object>>) m.get("episodes");
        assertEquals(0.7, eps.get(2).get("ratio"));
    }

    @Test
    void noWarningWithinTargetOrWithoutTarget() {
        Map<String, Object> m = new LinkedHashMap<>();
        ForecastService.putLength(m, ForecastService.episodeTargets(SCRIPT), Map.of("EP01", 110.0, "EP02", 85.0, "EP10", 160.0));
        assertNull(m.get("lengthWarning"));
        Map<String, Object> none = new LinkedHashMap<>();
        ForecastService.putLength(none, Map.of(), Map.of());
        assertNull(none.get("targetMinutes"));
        assertNull(none.get("lengthWarning"));
    }

    @Test
    void beforeSegmentsTheEstimateIsCompared() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("videoMinutesHigh", 12.0);
        ForecastService.putLength(m, ForecastService.episodeTargets(SCRIPT), Map.of());
        assertNull(m.get("plannedMinutes"));
        assertNotNull(m.get("lengthWarning"));
        assertTrue(((String) m.get("lengthWarning")).contains("dự kiến"));
    }
}
