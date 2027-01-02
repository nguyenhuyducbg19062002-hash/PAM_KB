package studio.script;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Bản nháp của các ô soạn (chữ đang gõ, chưa bấm Lưu): data/projects/&lt;id&gt;/drafts.json; project trống = ô chung của app (data/drafts.json).
 * Chỉ nhận các ô soạn nội dung trong KEYS — mật khẩu, khóa API không bao giờ vào đây.
 */
@Component
public class DraftStore {
    /** base: dấu vết của bản đã lưu lúc bắt đầu gõ nháp (giao diện tính và so, frontend/src/drafts.js); tab: cửa sổ đã gõ */
    public record Draft(String text, String base, long at, String tab) {
        public Draft {
            if (text == null) text = "";
            if (base == null) base = "";
            if (tab == null) tab = "";
        }
    }

    private static final String KEYS = "(idea|target|idea-form|script|characters|note|render-note|intervention|bulk|rules|reply-[a-z0-9]{1,24}-[a-z0-9-]{1,20})(-cu[2-9]?)?";
    private static final java.util.List<String> SHELF = java.util.List.of("-cu", "-cu2", "-cu3", "-cu4", "-cu5", "-cu6", "-cu7", "-cu8", "-cu9");
    private static final int MAX_TEXT = 5_000_000, MAX_TOTAL = 10_000_000, MAX_COUNT = 300;
    private static final long CLOCK_SKEW = 5 * 60_000;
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

    /**
     * text = null: bỏ nháp. prev = giờ của bản nháp mà cửa sổ này đang biết: khác bản đang có (cửa sổ khác vừa gõ) thì bản kia được cất sang bên, không bị đè.
     * Trả về true nếu có cất bản khác. Không lưu được thì báo lỗi, không im lặng bỏ qua: người dùng phải biết chữ của mình chưa được giữ.
     */
    public synchronized boolean put(String project, String key, String text, String base, long at, long prev, String tab) throws Exception {
        long latest = check(key, text, at, base, tab);
        if (gone(project, text)) return false;
        Map<String, Draft> m = all(project);
        Draft old = m.get(key);
        boolean mine = old == null || old.at() == prev || same(old.tab(), tab);
        if (text == null) {
            boolean changed = mine && m.remove(key) != null;
            if (tab != null && !tab.isEmpty()) changed |= m.keySet().removeIf(k -> SHELF.stream().anyMatch(s -> k.equals(key + s)) && tab.equals(m.get(k).tab())); // bản cũ của chính cửa sổ này
            if (changed) ProjectStore.writeJson(M, file(project), m);
            return false;
        }
        Draft d = new Draft(text, base == null ? "" : base, at, tab == null ? "" : tab);
        // nháp đang có mang giờ tương lai (đồng hồ máy lúc đó sai) thì không được chặn nháp mới
        boolean late = old != null && old.at() > at && old.at() <= latest && old.at() != prev; // prev đúng bản đang có = gõ tiếp, dù đồng hồ máy vừa lùi
        if (late && mine) throw new NotKept("Đã có bản nháp mới hơn.");
        boolean other = !mine && !old.text().equals(text);
        if (other) shelve(m, key, late ? d : old, d.tab());
        if (!late) m.put(key, d);
        write(project, m);
        return other;
    }

    /** người dùng chọn xóa đúng bản này (at = giờ của bản đang thấy); chỗ đó đã là bản khác thì báo, không xóa nhầm */
    public synchronized void delete(String project, String key, long at) throws Exception {
        check(key, null, 0, null, null);
        if (gone(project, null)) return;
        Map<String, Draft> m = all(project);
        Draft old = m.get(key);
        if (old == null) return;
        if (old.at() != at) throw new NotKept("Bản nháp này vừa đổi ở cửa sổ khác nên chưa xóa. Hãy xem lại danh sách.");
        m.remove(key);
        ProjectStore.writeJson(M, file(project), m);
    }

    /** cất một bản chữ sang bên (app sắp đặt chữ khác vào ô), nháp đang dùng của ô giữ nguyên */
    public synchronized void shelve(String project, String key, String text, long at) throws Exception {
        check(key, text, at, null, null);
        if (text == null || gone(project, text)) return;
        Map<String, Draft> m = all(project);
        shelve(m, key, new Draft(text, "", at, ""), "");
        write(project, m);
    }

    /** chỗ của chính hai cửa sổ đang gõ, hoặc chỗ trống. Hết chỗ thì từ chối: không tự bỏ bản nào của người dùng */
    private static void shelve(Map<String, Draft> m, String key, Draft d, String writer) {
        if (SHELF.stream().anyMatch(s -> m.containsKey(key + s) && m.get(key + s).text().equals(d.text()))) return;
        String to = SHELF.stream().map(s -> key + s).filter(k -> { Draft x = m.get(k); return x != null && !x.tab().isEmpty() && (x.tab().equals(d.tab()) || x.tab().equals(writer)); }).findFirst()
                .or(() -> SHELF.stream().map(s -> key + s).filter(k -> !m.containsKey(k)).findFirst())
                .orElseThrow(() -> new NotKept("ô này đã có " + SHELF.size() + " bản nháp khác. Hãy xem và xóa bớt."));
        m.put(to, d);
    }

    private long check(String key, String text, long at, String base, String tab) {
        if (key == null || !key.matches(KEYS)) throw new IllegalArgumentException("Ô này không giữ nháp.");
        if (text != null && text.length() > MAX_TEXT) throw new IllegalArgumentException("nội dung dài quá " + MAX_TEXT / 1_000_000 + " triệu chữ.");
        if (base != null && base.length() > 100 || tab != null && tab.length() > 40) throw new IllegalArgumentException("Bản nháp không đúng dạng.");
        long latest = System.currentTimeMillis() + CLOCK_SKEW;
        if (at > latest) throw new NotKept("Giờ của bản nháp không đúng.");
        return latest;
    }

    private boolean gone(String project, String text) {
        if (project.isEmpty() || store.exists(project)) return false;
        if (text == null) return true;
        throw new Gone();
    }

    private void write(String project, Map<String, Draft> m) throws Exception {
        if (m.values().stream().mapToLong(d -> d.text().length() + d.base().length() + d.tab().length()).sum() > MAX_TOTAL) throw new NotKept("các bản nháp của dự án này đã quá nhiều. Hãy lưu hoặc bỏ bớt.");
        if (m.size() > MAX_COUNT) throw new NotKept("các bản nháp của dự án này đã quá nhiều. Hãy lưu hoặc bỏ bớt.");
        ProjectStore.writeJson(M, file(project), m);
    }

    private static boolean same(String a, String b) { return a.equals(b == null ? "" : b); }

    /** dự án vừa bị xóa: không còn gì để giữ cho nó */
    static final class Gone extends NotKept {
        Gone() { super("Dự án không còn."); }
    }

    /** yêu cầu đúng dạng nhưng nháp không được giữ */
    static class NotKept extends RuntimeException {
        NotKept(String m) { super(m); }
    }
}
