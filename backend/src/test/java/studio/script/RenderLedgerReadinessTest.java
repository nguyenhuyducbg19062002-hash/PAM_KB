package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** 20/12/2026: bảng "Kiểm trước khi render" không đếm ảnh camcheck đã loại (_loi), báo ảnh cần tạo lại và ảnh góc quay chưa kiểm. */
class RenderLedgerReadinessTest {

    @Test
    void rejectedImagesAreNotCountedAndUncheckedViewsAreListed(@TempDir Path tmp) throws Exception {
        Path data = Files.createDirectories(tmp.resolve("data"));
        ProjectStore store = new ProjectStore() {
            @Override public Path dir(String id) { return data.resolve(id); }
        };
        Files.createDirectories(data.resolve("p1"));
        Files.writeString(data.resolve("p1").resolve("render-ledger.json"), """
                {"segments": [
                  {"n": 1, "refs": ["CHAR-A", "LOC-X", "LOC-X.view-aaa111"]},
                  {"n": 2, "refs": ["CHAR-A", "LOC-X.view-bbb222"]},
                  {"n": 3, "refs": ["CHAR-A", "LOC-X.view-ccc333"]}
                ]}""");
        Path deliver = tmp.resolve("giao");
        Path img = Files.createDirectories(deliver.resolve("Ảnh tham chiếu"));
        Path bad = Files.createDirectories(img.resolve(RenderLedger.BAD_DIR));
        for (String id : List.of("CHAR-A", "LOC-X", "LOC-X.view-aaa111", "LOC-X.view-ccc333", "LOC-X.primary")) Files.write(img.resolve(id + ".png"), id.getBytes());
        Files.write(img.resolve("LOC-X.view-ddd444.jpg"), new byte[] {3});        // jpg: camcheck băm bản png trong phim, so theo mã
        Files.write(bad.resolve("3. @LOC-X.view-bbb222.png"), new byte[] {1});      // loại, chưa có ảnh mới (tên có số thứ tự và @)
        Files.writeString(bad.resolve("LOC-X.view-bbb222.ly-do.txt"), "MIRRORED");
        Files.write(bad.resolve("LOC-X.view-ccc333.png"), new byte[] {2});          // loại, nhưng đã tạo lại
        Path checks = Files.createDirectories(tmp.resolve("camera-checks"));
        Files.writeString(checks.resolve("b1.json"), "[{\"id\": \"LOC-X.view-aaa111\", \"sha256\": \"" + sha("LOC-X.view-aaa111") + "\", \"verdict\": \"PASS\"}, {\"id\": \"LOC-X.view-ddd444\", \"sha256\": \"png-sha\", \"verdict\": \"PASS\"}]");

        Map<String, Object> m = new RenderLedger(store).readiness("p1", deliver, checks);

        assertEquals(2, m.get("readySegments"), "segment 2 chỉ có ảnh trong _loi: không đủ");
        assertEquals(List.of(), m.get("missing"), "ảnh bị loại chỉ nằm ở nhóm cần tạo lại, không đếm hai lần");
        assertEquals(List.of(Map.of("ref", "LOC-X.view-bbb222", "reason", "MIRRORED")), m.get("rejected"), "ảnh đã tạo lại rời nhóm ảnh sai");
        assertEquals(List.of("LOC-X.primary", "LOC-X.view-ccc333"), m.get("unchecked"), "ảnh mới chưa có kết quả camcheck; ảnh PASS đúng sha thì đã kiểm");
        assertEquals(1, m.get("readyUnchecked"));
        assertEquals(List.of(), new RenderLedger(store).readiness("p1", deliver).get("unchecked"), "Omni (không có camera-checks): không có nhóm chưa kiểm");
    }

    private static String sha(String s) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes()));
    }
}
