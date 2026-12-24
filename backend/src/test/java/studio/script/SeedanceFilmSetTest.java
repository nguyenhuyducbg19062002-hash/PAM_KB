package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Seedance 20/12/2026 "phim trường" (docs/KE-HOACH-PHIM-TRUONG-2026-12-20.md): đồ dựng cảnh có toạ độ trong phim trường (G1),
 * đạo cụ được nâng hạng có prompt ảnh (G2), đạo cụ chủ chốt tự nâng theo cú cận / nhiều clip (G3).
 */
class SeedanceFilmSetTest {
    private static final Path ROOT = Path.of("..").toAbsolutePath().normalize();
    private static final Path ENGINE = ROOT.resolve("engines").resolve("seedance25");
    private static final Path ROOM = Path.of("src/test/resources/seedance/last-orbit-location.json").toAbsolutePath();

    private static String run(String js) throws Exception {
        Path node = ROOT.resolve("tools").resolve("node").resolve("node.exe");
        assumeTrue(Files.isRegularFile(node), "máy không có node đóng kèm (tools/node)");
        AgentTools.ProcResult r = AgentTools.exec(List.of(node.toString(), "--input-type=module", "-e", js, ROOM.toString()), ENGINE, null, 1);
        assertEquals(0, r.code(), r.out());
        return r.out().strip();
    }

    @Test
    void fixedPropsHaveTheirPointInTheSet() throws Exception {
        // đồ dựng cảnh (fixture) bối cảnh có mà thiếu toạ độ: lỗi; có toạ độ: qua
        assertEquals("{\"missing\":1,\"placed\":0}", run(G1));
    }

    @Test
    void raisedPropsGetAnImagePrompt() throws Exception {
        // đạo cụ tả bằng chữ: không có prompt ảnh; được nâng hạng: có prompt ảnh
        assertEquals("{\"words\":[],\"raised\":[\"PROP-SPHERE\"]}", run(G2));
    }

    @Test
    void insertsAndCrossClipPropsBecomeHeroProps() throws Exception {
        // cú cận chi tiết: nâng đạo cụ cầm tay, không nâng đồ dựng cảnh; cú trung: giữ chữ; đọc rõ ở ≥ 2 clip: nâng
        assertEquals("{\"insert\":{\"PROP-SPHERE\":\"reference_required\",\"PROP-LAMP\":\"text_eligible\"},\"medium\":{\"PROP-SPHERE\":\"text_eligible\"},\"acrossClips\":{\"PROP-SPHERE\":\"reference_required\"}}", run(G3));
    }

    @Test
    void heroPropsCountedFromThePlansOnDisk() throws Exception {
        // đếm đạo cụ được đọc rõ (detail) ở ≥ 2 segment; "present" không tính
        assertEquals("{\"hero\":[\"PROP-SPHERE\"]}", run(DISK));
    }

    private static final String COMMON = """
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { validateSpace3d } from './src/space3d.mjs';
import { boardPrompts } from './src/references.mjs';
import { resolveSegment } from './src/resolver.mjs';
import { heroPropsOnDisk } from './src/run-v11.mjs';
const out = (o) => console.log(JSON.stringify(o));
const prop = (id, o = {}) => ({ id, subject: 'a small clear glass sphere, 8 cm across', colours: 'clear glass, green seedling', views: { main: 'front', details: 'the seedling' }, reference_class: 'text_eligible', persistence: 'loose', ...o });
""";
    private static final String G1 = COMMON + """
const loc = JSON.parse(readFileSync(process.argv[process.argv.length - 1], 'utf8'));
const lamp = prop('PROP-LAMP', { persistence: 'fixture' });
const withState = (fx) => ({ ...loc, states: [{ key: 'base', depicts: { 'PROP-LAMP': 'present' } }], ground: { ...loc.ground, fixtures: fx } });
const err = (l) => validateSpace3d({ locations: [l], props: [lamp] }).errors.filter((e) => /PROP-LAMP/.test(e.where)).length;
out({ missing: err(withState({})), placed: err(withState({ 'PROP-LAMP': [5, 4] })) });
""";
    private static final String G2 = COMMON + """
const spec = { schema: 'references/2', characters: [], locations: [], props: [prop('PROP-SPHERE')] };
const ids = (o) => boardPrompts(spec, { textProps: true, ...o }).map((r) => r.reference_id ?? r.id).filter((x) => String(x).startsWith('PROP'));
out({ words: ids({}), raised: ids({ raisedProps: new Set(['PROP-SPHERE']) }) });
""";
    private static final String G3 = COMMON + """
const spec = { schema: 'references/2', characters: [], locations: [], props: [prop('PROP-SPHERE'), prop('PROP-LAMP', { persistence: 'fixture' })] };
const cls = (shots, heroProps = new Set()) => { try { const r = resolveSegment({ spec, slice: { segment: 'S-A', start: { people: {}, props: {} }, events: [] }, plan: { shots }, contract: { characters: [], location: null, props: [{ id: 'PROP-SPHERE' }, { id: 'PROP-LAMP' }] }, route: { max_images: 30 }, routeId: 'r', textProps: true, heroProps }); return Object.fromEntries(r.bindings.filter((b) => b.kind === 'prop').map((b) => [b.id, b.class])); } catch (e) { return String(e.message).slice(0, 120); } };
const p = (id, read) => ({ id, read });
out({ insert: cls([{ shot_type: 'close', cast: [], props: [p('PROP-SPHERE', 'detail'), p('PROP-LAMP', 'detail')] }]), medium: cls([{ shot_type: 'medium', cast: [], props: [p('PROP-SPHERE', 'detail')] }]), acrossClips: cls([{ shot_type: 'medium', cast: [], props: [p('PROP-SPHERE', 'detail')] }], new Set(['PROP-SPHERE'])) });
""";
    private static final String DISK = COMMON + """
const d = mkdtempSync(join(tmpdir(), 'hero-'));
const seg = (n, props) => { mkdirSync(join(d, 'segments', n), { recursive: true }); writeFileSync(join(d, 'segments', n, 'shots.json'), JSON.stringify({ shots: [{ props }] })); };
seg('A', [{ id: 'PROP-SPHERE', read: 'detail' }, { id: 'PROP-CUP', read: 'present' }]); seg('B', [{ id: 'PROP-SPHERE' }, { id: 'PROP-CUP', read: 'present' }]); seg('C', [{ id: 'PROP-KEY', read: 'detail' }]);
out({ hero: [...heroPropsOnDisk(d)] });
""";
}
