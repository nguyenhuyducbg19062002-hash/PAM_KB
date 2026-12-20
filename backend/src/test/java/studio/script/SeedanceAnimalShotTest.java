package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Seedance 20/12/2026 (docs/KE-HOACH-NHAN-VAT-CHINH-DONG-VAT-2026-12-20.md): nhân vật là con vật (species), máy ở tầm mắt
 * con vật (CAM9), tối đa 2 / 3 mặt người trong cú cận / trung (CAM10), nhân vật chính có mặt rõ trong mỗi cảnh (CAM8).
 */
class SeedanceAnimalShotTest {
    private static final Path ROOT = Path.of("..").toAbsolutePath().normalize();
    private static final Path ENGINE = ROOT.resolve("engines").resolve("seedance25");

    private static String run() throws Exception {
        Path node = ROOT.resolve("tools").resolve("node").resolve("node.exe");
        assumeTrue(Files.isRegularFile(node), "máy không có node đóng kèm (tools/node)");
        AgentTools.ProcResult r = AgentTools.exec(List.of(node.toString(), "--input-type=module", "-e", JS), ENGINE, null, 1);
        assertEquals(0, r.code(), r.out());
        return r.out().strip();
    }

    @Test
    void animalsAndFaces() throws Exception {
        String out = run();
        // khai báo: cỡ sai và quần áo cho con vật bị chặn, con vật đúng thì qua
        assertTrue(out.contains("\"rf4\":[\"characters[1].size\",\"characters[1].design.wardrobe\"]"), out);
        // ảnh tham chiếu tả con vật thật, không phải "person", không quần áo, có dấu riêng
        assertTrue(out.contains("\"board\":{\"animal\":true,\"person\":false,\"clothes\":true,\"markings\":true}"), out);
        // câu gắn ảnh riêng cho con vật
        assertTrue(out.contains("\"run\":[\"animal\",\"char-board-5/v1\"]"), out);
        assertTrue(out.contains("take its coat, markings, size and build"), out);
        // lỗi: máy ngang mắt người (1,6 m) quay mặt chó (0,5 m); 3 mặt trong cú cận; 4 mặt trong cú trung (CROWD và chó không tính)
        assertTrue(out.contains("\"errs\":[\"CAM9@0\",\"CAM10@2\",\"CAM10@3\"]"), out);
        // cảnh báo: ống 28 mm + người đứng chênh mắt; thiếu hướng nhìn của chó; người đứng chênh mắt
        assertTrue(out.contains("\"warns\":[\"CAM9@1\",\"CAM9@1\",\"CAM9@5\",\"CAM9@6\"]"), out);
        // người quỳ xuống ngang chó: hết cảnh báo
        assertTrue(out.contains("\"kneel\":[]"), out);
        // CAM8: nhân vật chính chỉ thấy dáng cả cảnh thì lỗi; 2 cú cận đều của vai phụ thì cảnh báo; đủ thì sạch
        assertTrue(out.contains("\"cov\":[[\"CHAR-ELIAS\"],1,0]"), out);
    }

    private static final String JS = """

import { validateReferenceSpecV2, charBoardPrompt, animalOf } from './src/references.mjs';
import { animalFaceChecks, leadCoverage } from './src/camera.mjs';
import { boardRun, layoutTail } from './src/compile.mjs';
const dog = { id: 'CHAR-SCOUT', name: 'Scout', species: 'dog', size: 'medium', gender: 'male', subject: 'one adult male border collie', source_quotes: ['Scout, a black-and-white border collie'],
  design: { role: 'Elias\\'s dog', temperament: 'calm, watchful', age: '5 years', build: 'lean, medium, 50 cm at the shoulder', coat: 'black and white, medium length', markings: 'a white blaze down the nose and a black patch over the left eye' }, board: { layout: 'char-board-5/v1' } };
const bad = { ...dog, id: 'CHAR-REX', size: 'giant', design: { ...dog.design, wardrobe: 'a red coat' } };
const spec = { schema: 'references/2', characters: [dog, bad], locations: [], props: [] };
const v = validateReferenceSpecV2(spec, { sourceText: 'Scout, a black-and-white border collie' });
const rf4 = v.errors.filter((e) => e.rule === 'RF4').map((e) => e.where.replace('references/references.json ', ''));
const board = charBoardPrompt(dog, spec);
const animals = new Map([['CHAR-SCOUT', animalOf(spec, 'CHAR-SCOUT')]]);
const shot = (o) => ({ shot_type: 'medium', cam: { from: 'front', toward: 'CHAR-SCOUT', height: 'eye' }, cast: [], ...o });
const plan = { shots: [
  shot({ cast: [{ who: 'CHAR-SCOUT', read: 'face', looks_at: 'CHAR-ELIAS' }] }),
  shot({ cam: { from: 'front', toward: 'CHAR-SCOUT', height: 'low', lens: 28 }, cast: [{ who: 'CHAR-SCOUT', read: 'face', looks_at: 'CHAR-ELIAS' }, { who: 'CHAR-ELIAS', read: 'face' }] }),
  shot({ shot_type: 'close', cast: ['A', 'B', 'C'].map((x) => ({ who: 'CHAR-' + x, read: 'face' })) }),
  shot({ cast: ['A', 'B', 'C', 'D'].map((x) => ({ who: 'CHAR-' + x, read: 'face' })) }),
  shot({ cast: ['A', 'B', 'C'].map((x) => ({ who: 'CHAR-' + x, read: 'face' })).concat([{ who: 'CHAR-SCOUT', read: 'body' }, { who: 'CROWD', read: 'face' }]) }),
  shot({ cam: { from: 'front', toward: 'CHAR-SCOUT', height: 'ground', lens: 50 }, cast: [{ who: 'CHAR-SCOUT', read: 'face' }] }),
  shot({ cam: { from: 'front', toward: 'CHAR-SCOUT', height: 'low', lens: 40 }, cast: [{ who: 'CHAR-SCOUT', read: 'face', looks_at: 'CHAR-ELIAS' }, { who: 'CHAR-ELIAS', read: 'face' }] }),
] };
const slice = { start: { people: { 'CHAR-ELIAS': { posture: 'kneeling' } } } };
const a = animalFaceChecks({ plan, animals, slice: null });
const b = animalFaceChecks({ plan: { shots: [plan.shots[6]] }, animals, slice });
const tag = (x) => x.rule + '@' + x.where.replace(/^shots\\[(\\d+)\\].*/, '$1');
const sc = (t, who, read) => ({ shot_type: t, cast: [{ who, read }] });
const leads = new Set(['CHAR-MARA', 'CHAR-ELIAS']);
const cov = leadCoverage([sc('wide', 'CHAR-ELIAS', 'body'), sc('medium', 'CHAR-MARA', 'face'), sc('close', 'CHAR-X', 'face'), sc('close', 'CHAR-Y', 'face')], leads, 'S1', 'p');
const ok = leadCoverage([sc('wide', 'CHAR-ELIAS', 'body'), sc('close', 'CHAR-ELIAS', 'face'), sc('medium', 'CHAR-MARA', 'face')], leads, 'S1', 'p');
console.log(JSON.stringify({
  cov: [cov.errors.map((e) => e.msg.split(' ')[0]), cov.warnings.length, ok.errors.length + ok.warnings.length],
  rf4,
  board: { animal: /one real male dog/.test(board), person: /\\bperson\\b/.test(board), clothes: /no clothes/.test(board), markings: board.includes('white blaze') },
  run: [boardRun({ animal: 'dog', layout: 'char-board-5/v1' }), boardRun({ layout: 'char-board-5/v1' })], tail: layoutTail('animal', 1),
  errs: a.errors.map(tag), warns: a.warnings.map(tag), kneel: b.warnings.map(tag),
}));
""";
}
