package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Luật góc máy space3d (20/12/2026, phim test LAST ORBIT — docs/KE-HOACH-DU-ANH-THAM-CHIEU-2026-12-20.md phần B), trên bố cục thật của phim
 * (src/test/resources/seedance/last-orbit-location.json, bộ camera bảng bối cảnh đạt luật).
 */
class SeedanceCameraRulesTest {
    private static final Path ROOT = Path.of("..").toAbsolutePath().normalize();
    private static final Path ENGINE = ROOT.resolve("engines").resolve("seedance25");
    private static final Path FIXTURE = Path.of("src/test/resources/seedance/last-orbit-location.json").toAbsolutePath();

    private static String run(String body) throws Exception {
        Path node = ROOT.resolve("tools").resolve("node").resolve("node.exe");
        assumeTrue(Files.isRegularFile(node), "máy không có node đóng kèm (tools/node)");
        String js = "import { readFileSync } from 'node:fs';\n"
                + "import { markView, validateSpace3d } from './src/space3d.mjs';\n"
                + "import { shotView, lockOf, inLock } from './src/camera.mjs';\n"
                + "const loc = JSON.parse(readFileSync(process.argv[1], 'utf8'));\n"
                + "const errs = (l) => validateSpace3d({ locations: [l] }).errors.map((e) => e.where.replace(/^.*\\]\\./, '') + ' ' + e.msg.slice(0, 40));\n"
                + body;
        AgentTools.ProcResult r = AgentTools.exec(List.of(node.toString(), "--input-type=module", "-e", js, FIXTURE.toString()), ENGINE, null, 1);
        assertEquals(0, r.code(), r.out());
        return r.out().strip();
    }

    @Test
    void boardCamerasOfTheFailedTestAreRefusedTheFixedOnesPass() throws Exception {
        String out = run("""
                const old = { ...loc, layout: { ...loc.layout, cameras: { primary: { at: [5, 0.8], look: [5, 8.7], fov: 60 }, secondary: { at: [5, 8], look: [5, 0.5], fov: 70 } } } };
                console.log(JSON.stringify({ now: errs(loc), old: errs(old) }));
                """);
        assertTrue(out.startsWith("{\"now\":[]"), "bộ camera đã sửa phải qua: " + out);
        assertTrue(out.contains("layout.cameras.secondary the secondary view must hold at least"), "góc phụ cũ (nhìn tường trống) phải bị chặn: " + out);
    }

    @Test
    void aLongWindowIsInFrameWhenPartOfItIs() throws Exception {
        String out = run("""
                const w = loc.layout.landmarks.find((m) => m.id === 'window');
                const cam = [9, 6];
                console.log(JSON.stringify({ point: markView(cam, 0, 60, { at: w.at }).seen, span: markView(cam, 0, 60, w).seen }));
                """);
        assertEquals("{\"point\":false,\"span\":true}", out);
    }

    @Test
    void lookLockRefusesReverseShotsAndBadValues() throws Exception {
        String out = run("""
                const lock = lockOf({ layout: { look_lock: { toward: 'north' } } });
                const bad = errs({ ...loc, layout: { ...loc.layout, look_lock: { toward: 'up' } } }).filter((e) => e.startsWith('layout.look_lock'));
                console.log(JSON.stringify({ reverse: inLock(lock, 108), ahead: inLock(lock, 30), none: inLock(null, 180), bad: bad.length }));
                """);
        assertEquals("{\"reverse\":false,\"ahead\":true,\"none\":true,\"bad\":1}", out);
    }

    @Test
    void shotViewsTheModelCannotFlip() throws Exception {
        String out = run("""
                const people = { 'CHAR-MARA': { presence: 'present', anchor: 'window-west' }, 'CHAR-ELIAS': { presence: 'present', anchor: 'hatch' } };
                const v = (cam, type, cast) => shotView(loc, { cam, shot_type: type, cast }, people);
                const ahead = v({ from: 'front', toward: ['CHAR-MARA', 'CHAR-ELIAS'], height: 'eye', lens: 24 }, 'wide', [{ who: 'CHAR-MARA', read: 'back' }]);
                const hatch = v({ from: 'front', toward: 'hatch', height: 'eye', lens: 40 }, 'medium', [{ who: 'CHAR-ELIAS', read: 'body' }]);
                const reverse = v({ from: 'window', toward: 'CHAR-MARA', height: 'eye', lens: 85 }, 'close', [{ who: 'CHAR-MARA', read: 'face' }]);
                const point = { ...loc, layout: { ...loc.layout, landmarks: loc.layout.landmarks.map(({ span, ...m }) => m) } };
                const small = shotView(point, { cam: { from: 'front', toward: ['CHAR-MARA', 'CHAR-ELIAS'], height: 'eye', lens: 24 }, shot_type: 'wide', cast: [{ who: 'CHAR-MARA', read: 'back' }] }, people);
                console.log(JSON.stringify({ ahead: [ahead.key.slice(-6), !!ahead.turned, !!ahead.poor], small: !!small.turned, hatch: [hatch.turned, hatch.axis], reverse: [reverse.poor, reverse.close] }));
                """);
        // nhìn ra cửa kính (mốc dài, khai span) như góc chính: giữ nguyên (ảnh c4daa7 ra đúng ở lần test thật)
        assertTrue(out.contains("\"ahead\":[\"c4daa7\",false,false]"), out);
        // nhìn chéo về cửa tròn (ảnh 324ad9 ra lật): xoay 22,5° để thấy cả cửa kính lẫn cửa tròn
        // cùng góc đó khi cửa kính chỉ là một chấm: không được miễn (vật nhỏ phía trước không giữ được trái/phải)
        assertTrue(out.contains("\"small\":true"), out);
        assertTrue(out.contains("\"hatch\":[-22.5,22.5]"), out);
        // cận cảnh từ cửa kính nhìn ngược (ảnh a2fd39 / 409322 ra sai): không tạo ảnh góc riêng
        assertTrue(out.contains("\"reverse\":[true,true]"), out);
    }
}
