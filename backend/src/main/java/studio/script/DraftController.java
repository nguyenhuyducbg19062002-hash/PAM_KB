package studio.script;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Giữ nháp các ô soạn. Ghi được cả khi đang khóa (WebConfig) vì chữ vừa gõ trước lúc khóa vẫn phải được giữ; đọc thì phải đăng nhập. */
@RestController
@RequestMapping("/api/drafts")
public class DraftController {
    private final DraftStore drafts;
    private final LicenseService license;

    public DraftController(DraftStore drafts, LicenseService license) {
        this.drafts = drafts;
        this.license = license;
    }

    public record Body(String project, String key, String text, String base, long at, long prev, String tab, boolean shelve) {}

    @GetMapping
    public Map<String, DraftStore.Draft> all(@RequestParam(defaultValue = "") String project) { return drafts.all(project); }

    @PutMapping
    public Map<String, Object> put(@RequestBody Body b) throws Exception {
        String project = b.project() == null ? "" : b.project();
        boolean other = false;
        boolean open = license.allowedCached(); // đang khóa thì câu trả lời không nói dự án có hay không, có nháp khác hay không
        try {
            if (b.shelve()) drafts.shelve(project, b.key(), b.text(), b.at());
            else other = drafts.put(project, b.key(), b.text(), b.base(), b.at(), b.prev(), b.tab()) && open;
        } catch (DraftStore.Gone e) {
            if (open) throw e;
        }
        return Map.of("ok", true, "at", b.at(), "other", other); // at: giao diện đối chiếu đúng bản nào đã ghi
    }

    @DeleteMapping
    public Map<String, Object> delete(@RequestParam(defaultValue = "") String project, @RequestParam String key, @RequestParam long at) throws Exception {
        drafts.delete(project, key, at);
        return Map.of("ok", true);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> bad(IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("error", String.valueOf(e.getMessage()))); }

    @ExceptionHandler(DraftStore.NotKept.class)
    public ResponseEntity<Map<String, String>> notKept(DraftStore.NotKept e) { return ResponseEntity.status(409).body(Map.of("error", e.getMessage())); }
}
