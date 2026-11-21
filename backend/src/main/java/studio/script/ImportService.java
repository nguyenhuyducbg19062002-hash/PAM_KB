package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

/**
 * Nhập dự án từ app Script Studio cũ (thư mục data/projects/&lt;id&gt; của app cũ, hoặc thư mục data/projects chứa nhiều dự án).
 * Nhập: project.json (đổi trường sang bản mới), input/, writer/ (gồm draft-1 đã đóng băng — chép nguyên), nơi giao 6 file.
 * KHÔNG nhập phim trong engine (production-&lt;phim&gt;): phim cũ làm bằng bản engine IT đã sửa, đem sang bản gốc là lẫn phiên bản
 * (luật R-DEV-1) — dự án chưa xong Omni thì chạy lại Omni ở app mới. Chi phí cũ ghi một dòng "import" vào sổ (để tổng không mất),
 * đánh dấu rõ là số của app cũ (app cũ có thể đã đếm thiếu).
 */
@Service
public class ImportService {
    private static final ObjectMapper M = new ObjectMapper();
    private final ProjectStore store;
    private final CostLedger ledger;
    private final RenderLedger renders;

    public ImportService(ProjectStore store, CostLedger ledger, RenderLedger renders) {
        this.store = store;
        this.ledger = ledger;
        this.renders = renders;
    }

    /** Liệt kê dự án cũ trong một thư mục (chính thư mục dự án, hoặc thư mục chứa nhiều dự án). */
    public List<Map<String, Object>> scan(Path dir) throws Exception {
        List<Map<String, Object>> out = new ArrayList<>();
        if (dir == null || !Files.isDirectory(dir)) throw new IllegalArgumentException("Không thấy thư mục: " + dir);
        List<Path> cands = new ArrayList<>();
        if (Files.isRegularFile(dir.resolve("project.json"))) cands.add(dir);
        else try (Stream<Path> s = Files.list(dir)) {
            for (Path p : s.toList()) if (Files.isRegularFile(p.resolve("project.json"))) cands.add(p);
        }
        for (Path p : cands) {
            JsonNode j = M.readTree(p.resolve("project.json").toFile());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("path", p.toString());
            m.put("name", j.path("name").asText(p.getFileName().toString()));
            m.put("mode", mode(j.path("runMode").asText("")));
            m.put("writer", Files.isRegularFile(p.resolve("writer").resolve("state.json")));
            m.put("input", Files.isRegularFile(p.resolve("input").resolve(ProjectStore.SCRIPT)));
            m.put("film", j.path("film").asText(""));
            m.put("oldStage", j.path("pipelineStatus").asText(""));
            m.put("deliveredTo", j.path("deliveredTo").asText(""));
            m.put("oldCost", j.path("totalCost").asDouble(0));
            out.add(m);
        }
        return out;
    }

    static String mode(String runMode) {
        return switch (runMode) {
            case "WRITER_ONLY" -> "WRITER";
            case "PROMPT_ONLY" -> "SCRIPT";
            default -> "FULL";
        };
    }

    /** Nhập một dự án cũ thành dự án mới (id mới, không ghi đè dự án đã có). */
    public Project importOne(Path dir) throws Exception {
        if (!Files.isRegularFile(dir.resolve("project.json"))) throw new IllegalArgumentException("Không phải thư mục dự án của app cũ: " + dir);
        JsonNode j = M.readTree(dir.resolve("project.json").toFile());
        Project p = store.create(j.path("name").asText(dir.getFileName().toString()) + " (nhập)");
        p.mode = mode(j.path("runMode").asText(""));
        // app cũ hay để sai runMode (vd. WRITER_ONLY mà đã chạy Omni xong): đã có phim / đã giao file thì phải có các tab Omni
        boolean madeVideo = !j.path("film").asText("").isBlank() || !j.path("deliveredTo").asText("").isBlank();
        boolean hasWriter = Files.isRegularFile(dir.resolve("writer").resolve("state.json"));
        if (hasWriter && (madeVideo || p.mode.equals("SCRIPT"))) p.mode = "FULL"; // có cả kịch bản Writer lẫn bước prompt → hiện đủ tab
        else if (p.mode.equals("WRITER") && madeVideo) p.mode = "SCRIPT";
        if (j.path("ruleIds").isArray() && j.path("ruleIds").size() > 0) {
            p.ruleIds = new ArrayList<>();
            for (JsonNode r : j.path("ruleIds")) p.ruleIds.add(r.asText());
        }
        p.writerIdea = j.path("writerIdea").asText("");
        p.writerTarget = j.path("writerTarget").asText("");
        p.writerScenes = j.path("writerScenes").asInt(0);
        // phim cũ đã làm theo kiểu prompt nào thì giữ (app cũ mặc định timeline) — chỉ có tác dụng khi chạy lại Omni
        String style = j.path("promptStyle").asText("");
        if (style.equals("timeline") || style.equals("narrative")) p.promptStyle = style;
        String delivered = j.path("deliveredTo").asText("");
        if (!delivered.isBlank() && Files.isDirectory(Path.of(delivered))) p.deliveredTo = delivered;
        store.save(p);

        copyTree(dir.resolve("input"), store.inputDir(p.id));
        copyTree(dir.resolve("writer"), store.dir(p.id).resolve("writer"));

        double oldCost = j.path("totalCost").asDouble(0);
        if (oldCost > 0)
            ledger.append(p.id, new CostLedger.Row(System.currentTimeMillis(), "import", "import",
                    "Chi phí ghi ở app cũ (có thể thiếu)", "app cũ: " + j.path("film").asText(""), "", 0, 0, 0, 0, oldCost));
        if (!p.deliveredTo.isBlank() && Files.isRegularFile(Path.of(p.deliveredTo).resolve("all-video-prompts.xlsx")))
            try { renders.init(p, Path.of(p.deliveredTo).resolve("all-video-prompts.xlsx")); } catch (Exception ignored) {}
        return store.get(p.id);
    }

    private static void copyTree(Path src, Path dst) throws Exception {
        if (!Files.isDirectory(src)) return;
        try (var walk = Files.walk(src)) {
            for (Path f : walk.toList()) {
                Path t = dst.resolve(src.relativize(f).toString());
                if (Files.isDirectory(f)) Files.createDirectories(t);
                else {
                    Files.createDirectories(t.getParent());
                    Files.copy(f, t, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.COPY_ATTRIBUTES);
                }
            }
        }
    }
}
