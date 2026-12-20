package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Seedance 20/12/2026 (docs/KE-HOACH-NHAN-VAT-CHINH-DONG-VAT-2026-12-20.md): con vật (species), máy ở tầm mắt con vật (CAM9),
 * tối đa 2 / 3 mặt trong cú cận / trung (CAM10), nhân vật chính có mặt rõ trong mỗi cảnh (CAM8). Mỗi test chạy một đoạn node
 * trên engine thật; bố cục phòng: LAST ORBIT (src/test/resources/seedance/last-orbit-location.json).
 */
class SeedanceAnimalShotTest {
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
    void speciesFieldsAreChecked() throws Exception {
        // khai báo sai (cỡ "giant", quần áo) bị chặn; con vật trong spec kiểu cũ references/1 bị chặn
        assertEquals("{\"v2\":[\"characters[1].size\",\"characters[1].design.wardrobe\"],\"v1\":[\"characters[0].species\"]}", run(SPEC));
    }

    @Test
    void animalBoardShowsARealAnimal() throws Exception {
        // ảnh tham chiếu tả con vật thật có cỡ thật, dấu một bên thì chụp cả bên kia; ảnh look sau cũng nói "animal"
        assertEquals("{\"person\":false,\"dog\":true,\"size\":true,\"otherSide\":true,\"edit\":false,\"editAnimal\":true}", run(BOARD));
    }

    @Test
    void promptWordsForAnimals() throws Exception {
        // câu máy: ở tầm mắt con vật, nhìn ngang (không "up at"), hướng nhìn của con vật; câu gắn ảnh riêng
        assertEquals("{\"s\":\"Camera low, at Scout's eye level, from the hatch side of the deck, looking toward the huge window, 50 mm lens, looking at Scout; Scout looks up at Elias.\",\"run\":[\"animal\",\"char-board-5/v1\"],\"tail\":\"(animals: each image is one real animal in five views; take its coat, markings, size and build from it; show each once; ignore the backgrounds).\"}", run(WORDS));
    }

    @Test
    void cameraAtTheAnimalsEyeLevel() throws Exception {
        // lỗi: máy ngang mắt người (0), người đứng cùng đọc mặt mà máy thấp (2); đạt: low (1), chest (3), người quỳ (4); cảnh báo: ống 24 mm + thiếu looks_at (5)
        assertEquals("{\"errs\":[\"0\",\"2\"],\"warns\":[\"5\",\"5\"]}", run(CAM9));
    }

    @Test
    void atMostTwoOrThreeFaces() throws Exception {
        // cú cận: 2 mặt + 1 mặt không tên = 3 (lỗi); cú trung: 3 tên + đám đông + chó (đạt), 4 tên (lỗi); toàn: không giới hạn
        assertEquals("{\"errs\":[\"1\",\"3\"]}", run(CAM10));
    }

    @Test
    void theCameraStaysWithTheLeads() throws Exception {
        // vai chính chỉ thấy dáng cả cảnh: lỗi; 2 cú cận đều của vai phụ: cảnh báo; chỉ thấy lưng thì không bắt thêm cú
        assertEquals("{\"miss\":[\"CHAR-ELIAS\"],\"share\":1,\"passing\":0}", run(CAM8));
    }

    private static final String COMMON = """
import { readFileSync } from 'node:fs';
import { validateReferenceSpec, validateReferenceSpecV2, charBoardPrompt, lookEditPrompt, animalsOf } from './src/references.mjs';
import { animalFaceChecks, leadCoverage, cameraSentence } from './src/camera.mjs';
import { boardRun, layoutTail } from './src/compile.mjs';
const dog = { id: 'CHAR-SCOUT', name: 'Scout', species: 'dog', size: 'medium', gender: 'male', subject: 'one adult male border collie', source_quotes: ['Scout, a black-and-white border collie'],
  design: { role: 'the pilot dog', temperament: 'calm, watchful', age: '5 years', build: 'lean, 50 cm at the shoulder', coat: 'black and white, medium length', markings: 'a white blaze down the nose and a black patch over the left eye' },
  board: { layout: 'char-board-5/v1' }, looks: [{ key: 'base', depicts: {} }, { key: 'wet', depicts: {}, phrase: 'soaked from the rain' }] };
const spec = { schema: 'references/2', characters: [dog], locations: [], props: [] };
const animals = animalsOf(spec);
const out = (o) => console.log(JSON.stringify(o));
""";
    private static final String SPEC = COMMON + """
const bad = { ...dog, id: 'CHAR-REX', size: 'giant', design: { ...dog.design, wardrobe: 'a red coat' } };
const v2 = validateReferenceSpecV2({ ...spec, characters: [dog, bad] }, { sourceText: dog.source_quotes[0] }).errors.filter((e) => e.rule === 'RF4').map((e) => e.where.replace('references/references.json ', ''));
const v1 = validateReferenceSpec({ ...spec, schema: 'references/1' }, { sourceText: dog.source_quotes[0] }).errors.filter((e) => e.rule === 'RF4').map((e) => e.where.replace('references/references.json ', ''));
out({ v2, v1 });
""";
    private static final String BOARD = COMMON + """
const b = charBoardPrompt(dog, spec); const e = lookEditPrompt(dog, dog.looks[1], spec);
out({ person: /\\bperson\\b/.test(b), dog: /one real male dog/.test(b), size: /eyes are about 50 cm above the ground/.test(b), otherSide: /turned to the left, showing the other side/.test(b), edit: /\\bperson\\b/.test(e), editAnimal: /same animal/.test(e) });
""";
    private static final String WORDS = COMMON + """
const loc = JSON.parse(readFileSync(process.argv[process.argv.length - 1], 'utf8'));
const people = { 'CHAR-SCOUT': { presence: 'present', anchor: 'floor-mid' }, 'CHAR-ELIAS': { presence: 'present', anchor: 'hatch' } };
const s = cameraSentence({ loc, shot: { shot_type: 'medium', cam: { from: 'front', toward: 'CHAR-SCOUT', height: 'low', lens: 50 }, cast: [{ who: 'CHAR-SCOUT', read: 'face', looks_at: 'CHAR-ELIAS' }] }, people, props: {}, nameOf: (id) => id.replace('CHAR-', '').toLowerCase().replace(/^./, (m) => m.toUpperCase()), animals });
out({ s, run: [boardRun({ animal: 'dog', layout: 'char-board-5/v1' }), boardRun({ layout: 'char-board-5/v1' })], tail: layoutTail('animal', 2) });
""";
    private static final String CAM9 = COMMON + """
const sh = (height, cast, o = {}) => ({ shot_type: 'medium', cam: { from: 'front', toward: 'CHAR-SCOUT', height, lens: 50 }, cast, ...o });
const dogFace = { who: 'CHAR-SCOUT', read: 'face', looks_at: 'CHAR-ELIAS' }; const eli = { who: 'CHAR-ELIAS', read: 'face' };
const plan = { shots: [sh('eye', [dogFace]), sh('low', [dogFace]), sh('low', [dogFace, eli]), sh('chest', [dogFace, eli]), sh('low', [dogFace, eli]), sh('ground', [{ who: 'CHAR-SCOUT', read: 'face' }], { cam: { from: 'front', toward: 'CHAR-SCOUT', height: 'ground', lens: 24 } })] };
const at = (k, posture) => ({ before: { people: { 'CHAR-ELIAS': { posture } } }, after: { people: { 'CHAR-ELIAS': { posture } } } });
const expected = { shots: plan.shots.map((_, k) => at(k, k === 4 ? 'kneeling' : 'standing')) };
const r = animalFaceChecks({ plan, animals, expected });
const tag = (x) => x.where.replace(/^shots\\[(\\d+)\\].*/, '$1');
out({ errs: r.errors.map(tag), warns: r.warnings.map(tag) });
""";
    private static final String CAM10 = COMMON + """
const f = (x) => ({ who: x, read: 'face' });
const plan = { shots: [
  { shot_type: 'close', cast: [f('CHAR-A'), f('CHAR-B')] },
  { shot_type: 'close', cast: [f('CHAR-A'), f('CHAR-B'), f('CROWD')] },
  { shot_type: 'medium', cast: [f('CHAR-A'), f('CHAR-B'), f('CHAR-C'), f('CROWD'), f('CHAR-SCOUT')] },
  { shot_type: 'medium', cast: [f('CHAR-A'), f('CHAR-B'), f('CHAR-C'), f('CHAR-D')] },
  { shot_type: 'wide', cast: ['A', 'B', 'C', 'D', 'E'].map((x) => f('CHAR-' + x)) } ] };
out({ errs: animalFaceChecks({ plan, animals }).errors.filter((e) => e.rule === 'CAM10').map((e) => e.where.replace(/^shots\\[(\\d+)\\].*/, '$1')) });
""";
    private static final String CAM8 = COMMON + """
const sc = (t, who, read) => ({ shot_type: t, cast: [{ who, read }] });
const leads = new Set(['CHAR-MARA', 'CHAR-ELIAS']);
const miss = leadCoverage([sc('wide', 'CHAR-ELIAS', 'body'), sc('medium', 'CHAR-MARA', 'face'), sc('close', 'CHAR-X', 'face'), sc('close', 'CHAR-Y', 'face')], leads, 'S1', 'p');
const passing = leadCoverage([sc('wide', 'CHAR-ELIAS', 'back'), sc('medium', 'CHAR-MARA', 'face')], leads, 'S1', 'p');
out({ miss: miss.errors.map((e) => e.msg.split(' ')[0]), share: miss.warnings.length, passing: passing.errors.length + passing.warnings.length });
""";
}
