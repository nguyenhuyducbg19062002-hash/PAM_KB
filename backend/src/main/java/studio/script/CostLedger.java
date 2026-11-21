package studio.script;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Sổ chi phí của dự án: data/projects/&lt;id&gt;/cost-ledger.jsonl, mỗi lượt gọi Claude một dòng, ghi ngay khi có số.
 * Là nguồn duy nhất cho mọi con số chi phí trên giao diện (bản cũ cộng Project.totalCost lúc job kết thúc nên app tắt giữa
 * chừng là mất số — phim Page Six ghi $39 trong khi token thực tế quy đổi ≈ $85–90).
 * Ở chế độ CLI (gói Claude) số $ là giá quy đổi theo bảng giá API, không phải tiền bị trừ.
 */
@Component
public class CostLedger {
    public record Row(long ts, String job, String kind, String stage, String unit, String model,
                      long in, long out, long cacheRead, long cacheWrite, double usd) {}

    private static final ObjectMapper M = new ObjectMapper();
    private final ProjectStore store;

    public CostLedger(ProjectStore store) {
        this.store = store;
    }

    private Path file(String projectId) { return store.dir(projectId).resolve("cost-ledger.jsonl"); }

    public synchronized void append(String projectId, Row r) {
        try {
            Path f = file(projectId);
            Files.createDirectories(f.getParent());
            Files.writeString(f, M.writeValueAsString(r) + "\n", StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (Exception ignored) {
        }
    }

    public synchronized List<Row> rows(String projectId) {
        List<Row> out = new ArrayList<>();
        Path f = file(projectId);
        if (!Files.exists(f)) return out;
        try {
            for (String l : Files.readAllLines(f, StandardCharsets.UTF_8)) {
                if (l.isBlank()) continue;
                try { out.add(M.readValue(l, Row.class)); } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {
        }
        return out;
    }

    public double total(String projectId) {
        return rows(projectId).stream().mapToDouble(Row::usd).sum();
    }

    /** Gộp theo kind (writer/bridge/omni) · theo bước · theo model · theo đơn vị việc (tối đa 300 dòng đắt nhất). */
    public Map<String, Object> summary(String projectId) {
        List<Row> rows = rows(projectId);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("calls", rows.size());
        m.put("usd", rows.stream().mapToDouble(Row::usd).sum());
        m.put("in", rows.stream().mapToLong(r -> r.in() + r.cacheWrite()).sum());
        m.put("out", rows.stream().mapToLong(Row::out).sum());
        m.put("cacheRead", rows.stream().mapToLong(Row::cacheRead).sum());
        m.put("byKind", group(rows, r -> r.kind()));
        m.put("byStage", group(rows, r -> r.kind() + " · " + stageKey(r.stage())));
        m.put("byModel", group(rows, r -> r.model()));
        List<Map<String, Object>> units = group(rows, r -> r.unit().isBlank() ? "(" + stageKey(r.stage()) + ")" : r.unit());
        m.put("byUnit", units.size() > 300 ? units.subList(0, 300) : units);
        return m;
    }

    /** "Bước PLANS — song song: 3/40 cảnh xong" → "Bước PLANS" ; "Bước 4: viết EP05–EP08 (…)" → "Bước 4: viết" */
    static String stageKey(String s) {
        if (s == null) return "";
        String t = s.replaceAll("\\s*\\(.*$", "").replaceAll("\\s+—.*$", "");
        t = t.replaceAll("viết EP\\d+.*$", "viết các tập").replaceAll("viết lại EP.*$", "viết lại").replaceAll("\\(vòng \\d+\\)", "");
        return t.strip();
    }

    private interface Key { String of(Row r); }

    private static List<Map<String, Object>> group(List<Row> rows, Key k) {
        Map<String, double[]> acc = new TreeMap<>();
        for (Row r : rows) {
            double[] a = acc.computeIfAbsent(k.of(r), x -> new double[5]);
            a[0] += r.usd();
            a[1] += r.in() + r.cacheWrite();
            a[2] += r.out();
            a[3] += r.cacheRead();
            a[4] += 1;
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (var e : acc.entrySet()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("key", e.getKey());
            m.put("usd", e.getValue()[0]);
            m.put("in", (long) e.getValue()[1]);
            m.put("out", (long) e.getValue()[2]);
            m.put("cacheRead", (long) e.getValue()[3]);
            m.put("calls", (long) e.getValue()[4]);
            out.add(m);
        }
        out.sort((a, b) -> Double.compare((double) b.get("usd"), (double) a.get("usd")));
        return out;
    }
}
