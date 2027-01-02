package studio.script;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Bản nháp của các ô soạn (chữ đang gõ, chưa bấm Lưu): data/projects/&lt;id&gt;/drafts.json; project trống = ô chung của app (data/drafts.json).
 * Chỉ nhận các ô soạn nội dung trong KEYS — mật khẩu, khóa API không bao giờ vào đây.
 */
@Component
public class DraftStore {
    /** base: dấu vết của bản đã lưu lúc bắt đầu gõ nháp (giao diện tính và so, frontend/src/drafts.js) */
    public record Draft(String text, String base, long at) {}

    private static final String KEYS = "(idea|target|idea-form|script|characters|note|intervention|bulk|rules|reply-[a-z0-9]{1,20})(-cu)?";
    private static final int MAX_TEXT = 5_000_000, MAX_COUNT = 60;
    private static final ObjectMapper M = new ObjectMapper();
    private final ProjectStore store;

    public DraftStore(ProjectStore store) { this.store = store; }

    private Path file(String project) { return (project.isEmpty() ? Paths2.data() : store.dir(project)).resolve("drafts.json"); }

    public synchronized Map<String, Draft> all(String project) {
        try {
            return Files.exists(file(project)) ? M.readValue(file(project).toFile(), new TypeReference<LinkedHashMap<String, Draft>>() { }) : new LinkedHashMap<>();
        } catch (java.io.IOException e) { // file nháp hỏng: coi như không có nháp
            return new LinkedHashMap<>();
        }
    }

    /** text = null: bỏ nháp. Lời ghi cũ hơn nháp đang có (từ cửa sổ khác, đến muộn) thì bỏ qua. */
    public synchronized void put(String project, String key, String text, String base, long at) throws Exception {
        if (key == null || !key.matches(KEYS)) throw new IllegalArgumentException("Ô này không giữ nháp.");
        if (text != null && text.length() > MAX_TEXT) throw new IllegalArgumentException("Nội dung quá dài để giữ nháp.");
        if (!project.isEmpty() && !store.exists(project)) return; // dự án vừa bị xóa
        Map<String, Draft> m = all(project);
        Draft old = m.get(key);
        if (old != null && old.at() > at || old == null && text == null) return;
        if (text == null) m.remove(key); else m.put(key, new Draft(text, base == null ? "" : base, at));
        if (m.size() > MAX_COUNT) m.remove(m.entrySet().stream().min(Comparator.comparingLong(e -> e.getValue().at())).orElseThrow().getKey());
        ProjectStore.writeJson(M, file(project), m);
    }
}
