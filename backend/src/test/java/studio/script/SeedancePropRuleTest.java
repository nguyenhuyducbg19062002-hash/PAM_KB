package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Quy tắc ảnh đạo cụ v5 (Seedance25 của sếp, 14/12/2026) phải còn nguyên ở nhánh Seedance của PAM — lần chép engine sau không được làm mất:
 * phim mới qua production_preset.mjs có object_state v1, và khi đó chỉ món reference_required có ảnh (món khác prompt video tả bằng chữ).
 */
class SeedancePropRuleTest {
    private static final Path ROOT = Path.of("..").toAbsolutePath().normalize();
    private static final Path ENGINE = ROOT.resolve("engines").resolve("seedance25");

    @Test
    void presetTurnsObjectStateOn() throws Exception {
        String preset = Files.readString(ENGINE.resolve("tools").resolve("production_preset.mjs"));
        assertTrue(preset.contains("film.object_state = 'v1'") && preset.contains("film.world_state = true") && preset.contains("film.continuity = 'v1.1'"),
                "production_preset.mjs phải bật object_state v1 (điều kiện của quy tắc ảnh v5)");
        assertTrue(Files.readString(ENGINE.resolve("src").resolve("run-v11.mjs")).contains("textProps: os"), "run-v11.mjs truyền textProps cho resolver");
    }

    @Test
    void onlyReferenceRequiredPropsGetABoard() throws Exception {
        Path node = ROOT.resolve("tools").resolve("node").resolve("node.exe");
        if (!Files.isRegularFile(node)) return; // máy không có node đóng kèm: bỏ qua (kiểm chuỗi ở test trên vẫn chạy)
        String js = """
                import { boardPrompts } from './src/references.mjs';
                const p = (id, cls) => ({ id, subject: id, colours: 'brown', views: { main: 'front', details: 'close' }, reference_class: cls });
                const spec = { characters: [], locations: [], props: [p('PROP-WILL', 'reference_required'), p('PROP-PHONE', 'text_eligible'), p('PROP-KEYS', 'optional')] };
                const ids = (o) => boardPrompts(spec, o).filter((r) => r.kind === 'prop').map((r) => r.id).join(',');
                console.log('OLD=' + ids({}) + ' V5=' + ids({ textProps: true }));
                """;
        AgentTools.ProcResult r = AgentTools.exec(List.of(node.toString(), "--input-type=module", "-e", js), ENGINE, null, 1);
        assertEquals(0, r.code(), r.out());
        assertTrue(r.out().contains("OLD=PROP-WILL,PROP-PHONE,PROP-KEYS V5=PROP-WILL"), r.out());
    }
}
