package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Bảng góc máy của chủ app (25/11/2026): tình huống của cut (shotType) → cỡ cảnh / chuyển động / độ rung / vai set-up.
 * AI chỉ chọn tình huống; engine (cameragrammar.mjs, ghim source/camera-grammar.json) điền và chặn mọi giá trị ngoài bảng.
 * Bản người dùng sửa lưu ở data/camera-grammar.json; chưa sửa thì dùng bảng gốc trong production-template của engine.
 * Phim mới nhận bảng này lúc tạo; phim đã có plan giữ bảng của nó (đổi bảng giữa chừng làm plan cũ trượt gate).
 */
@Component
public class CameraGrammarStore {
    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);
    public static final List<String> SIZES = List.of("extreme-wide", "wide", "medium", "close", "extreme-close");
    public static final List<String> CAMERAS = List.of("static", "push-in", "pull-out", "pan-left", "pan-right", "tilt-up", "tilt-down",
            "truck-left", "truck-right", "tracking", "arc");
    public static final List<String> STABILITY = List.of("stable", "slight-shake", "handheld");
    public static final List<String> ROLES = List.of("A", "B", "C", "D", "E", "I", "new");
    private final Path file = Paths2.data().resolve("camera-grammar.json");

    public static Path templateOf(Path engineRoot) {
        return engineRoot.resolve("production-template").resolve("source").resolve("camera-grammar.json");
    }

    public synchronized boolean customized() { return Files.exists(file); }

    /** bảng đang dùng: bản người dùng, hoặc bảng gốc của engine; null nếu engine chưa có bảng */
    public synchronized JsonNode get(Path engineRoot) throws Exception {
        if (Files.exists(file)) return M.readTree(file.toFile());
        Path tpl = templateOf(engineRoot);
        return Files.exists(tpl) ? M.readTree(tpl.toFile()) : null;
    }

    public synchronized JsonNode save(JsonNode g) throws Exception {
        List<String> bad = validate(g);
        if (!bad.isEmpty()) throw new IllegalArgumentException("Bảng góc máy chưa hợp lệ: " + String.join("; ", bad));
        M.writeValue(file.toFile(), g);
        return g;
    }

    /** về bảng gốc của engine */
    public synchronized void reset() throws Exception { Files.deleteIfExists(file); }

    public static List<String> validate(JsonNode g) {
        List<String> out = new java.util.ArrayList<>();
        if (g == null || !g.isObject()) return List.of("không phải đối tượng JSON");
        if (g.path("cameraGrammar").asInt(0) < 1) out.add("cameraGrammar phải là 1");
        JsonNode types = g.path("types");
        if (!types.isArray() || types.isEmpty()) { out.add("cần ít nhất một tình huống"); return out; }
        Set<String> ids = new HashSet<>();
        for (JsonNode t : types) {
            String id = t.path("id").asText("");
            if (!id.matches("[A-Z][A-Z0-9_]{1,30}")) out.add("mã \"" + id + "\" phải viết HOA, chữ/số/_");
            else if (!ids.add(id)) out.add("mã " + id + " bị trùng");
            check(out, id, "sizes", t.path("sizes"), SIZES);
            check(out, id, "cameras", t.path("cameras"), CAMERAS);
            check(out, id, "stability", t.path("stability"), STABILITY);
            check(out, id, "roles", t.path("roles"), ROLES);
            String h = t.path("height").asText("");
            if (!h.isEmpty() && !h.equals("low") && !h.equals("high")) out.add(id + ": height chỉ được low / high / trống");
        }
        return out;
    }

    private static void check(List<String> out, String id, String key, JsonNode arr, List<String> allowed) {
        if (!arr.isArray() || arr.isEmpty()) { out.add(id + ": " + key + " cần ít nhất một giá trị"); return; }
        for (JsonNode v : arr) if (!allowed.contains(v.asText())) out.add(id + ": " + key + " \"" + v.asText() + "\" không hợp lệ (" + String.join(", ", allowed) + ")");
    }

    /**
     * Đưa bảng vào phim: chỉ khi phim chưa có file plan nào (bảng quyết định cách viết plan). Trả về dòng log, hoặc null nếu không làm gì.
     */
    public synchronized String applyToFilm(Path engineRoot, String film) throws Exception {
        if (film == null || film.isBlank()) return null;
        Path ws = engineRoot.resolve("production-" + film);
        Path src = ws.resolve("source");
        if (!Files.isDirectory(src)) return null;
        JsonNode g = get(engineRoot);
        if (g == null) return null;
        Path pin = src.resolve("camera-grammar.json");
        String want = M.writeValueAsString(g);
        if (Files.exists(pin) && M.readTree(pin.toFile()).equals(g)) return null;
        Path plans = ws.resolve("planning").resolve("full-plan");
        boolean hasPlans = false;
        if (Files.isDirectory(plans)) try (var st = Files.list(plans)) { hasPlans = st.anyMatch(f -> f.toString().endsWith(".mjs")); }
        if (hasPlans) return Files.exists(pin) ? "Bảng góc máy: phim đã có plan → giữ bảng của phim (bảng mới áp dụng cho phim sau)." : null;
        Files.writeString(pin, want, StandardCharsets.UTF_8);
        return "Bảng góc máy: đã đưa bảng " + (customized() ? "của bạn" : "gốc") + " (" + g.path("types").size() + " tình huống) vào phim.";
    }
}
