package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * 21/12/2026 (phim idea-19-12-01): 17 ảnh góc quay có trong prompt nhưng không có sơ đồ máy và không có hàng prompt ảnh,
 * vì cameraSetupsOf tự tính lại góc theo vị trí người khác resolver. Nay danh sách góc chỉ lấy từ resolution.camera_views.
 */
class SeedanceCameraSetupsTest {
    private static final Path ROOT = Path.of("..").toAbsolutePath().normalize();
    private static final Path ENGINE = ROOT.resolve("engines").resolve("seedance25");

    @Test
    void everyBoundViewAndOnlyBoundViewsGetARow() throws Exception {
        Path node = ROOT.resolve("tools").resolve("node").resolve("node.exe");
        assumeTrue(Files.isRegularFile(node), "máy không có node đóng kèm (tools/node)");
        String js = """
                import { cameraSetupsOf } from './src/references.mjs';
                const spec = { locations: [{ id: 'LOC-A' }] };
                const view = { key: 'LOC-A.view-aaaaaa', at: [1, 1], axis: 90, fov: 84 };
                // the shot plan alone would give another view: it must not be worked out again
                const plan = { shots: [{ cam: { from: 'front', toward: 'CHAR-X' } }, { cam: { from: 'front', toward: 'CHAR-X' } }] };
                const seg = (id, views) => ({ seg: { segment: id }, plan, expected: { shots: [] }, slice: { events: [] }, resolution: { camera_views: views } });
                const out = cameraSetupsOf(spec, [{ contract: { location: { id: 'LOC-A' } }, plans: [
                  seg('S-A', [{ key: view.key, loc: 'LOC-A', view, shots: [1, 2] }]),
                  seg('S-B', [{ key: view.key, loc: 'LOC-A', view, shots: [3] }, { key: 'LOC-Z.view-bbbbbb', loc: 'LOC-Z', view, shots: [1] }]),
                  seg('S-C', undefined),
                ] }]);
                console.log(JSON.stringify(out.map((c) => [c.key, c.loc, c.view.axis, c.uses])));
                """;
        AgentTools.ProcResult r = AgentTools.exec(List.of(node.toString(), "--input-type=module", "-e", js), ENGINE, null, 1);
        assertEquals(0, r.code(), r.out());
        assertEquals("[[\"LOC-A.view-aaaaaa\",\"LOC-A\",90,[\"S-A shot 1\",\"S-A shot 2\",\"S-B shot 3\"]]]", r.out().strip(),
                "một hàng cho mỗi góc resolver đã gắn, gộp các shot dùng nó; bối cảnh không khai trong spec thì bỏ");
    }
}
