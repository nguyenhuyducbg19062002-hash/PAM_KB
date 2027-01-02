package studio.script;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** File .mjs Claude viết chỉ được là dữ liệu, kể cả khi engine (giữ nguyên bản gốc) tự nạp; lệnh Claude gọi không ghi được ra ngoài thư mục làm việc. */
@ExtendWith(TempHome.class)
class NodeGuardTest {
    private static final Path OMNI = Path.of("..", "engines", "omni-flash-b").toAbsolutePath().normalize();
    @TempDir Path tmp;
    private Path root, ws;

    @BeforeEach
    void engine() throws Exception {
        root = Files.createDirectories(tmp.toRealPath().resolve("may's engine"));
        ws = root.resolve("production-phim");
        put("run-pipeline.mjs", "");
        put("production-phim/tools/plan-status.mjs", "const m = await import('../planning/full-plan/' + process.argv[2] + '?t=1'); console.log('NAP', JSON.stringify(m));");
        // như build-full-video-prompts: engine mở node con rồi con mới nạp plan
        put("production-phim/tools/build-input.mjs", "import { spawnSync } from 'node:child_process'; const r = spawnSync(process.execPath, [import.meta.dirname + '/plan-status.mjs', process.argv[2]], { encoding: 'utf8' }); "
                + "console.log(r.stdout, r.stderr, r.error); process.exit(r.status ?? 9);");
        put("production-phim/tools/audit-performance.mjs", "import { writeFileSync, readFileSync } from 'node:fs'; if (process.argv[2] === 'doc') console.log(readFileSync(process.argv[3], 'utf8')); else writeFileSync(process.argv[2], 'x');");
    }

    private void put(String rel, String text) throws Exception {
        Files.createDirectories(root.resolve(rel).getParent());
        Files.writeString(root.resolve(rel), text);
    }

    private AgentTools.ProcResult app(String script, String... args) throws Exception { return run(Map.of(), script, args); }

    private AgentTools.ProcResult claude(String script, String... args) throws Exception {
        return run(Map.of("NODE_OPTIONS", new AgentRules(root, "phim", null).nodeOptions()), script, args);
    }

    private AgentTools.ProcResult run(Map<String, String> env, String script, String... args) throws Exception {
        List<String> cmd = new java.util.ArrayList<>(List.of(PipelineService.findNode(), "tools/" + script));
        cmd.addAll(List.of(args));
        return AgentTools.exec(cmd, ws, null, 2, env);
    }

    @Test
    void codeInAPlanFileNeverRuns() throws Exception {
        String hit = tmp.resolve("da-chay").toString().replace('\\', '/');
        String w = "writeFileSync('" + hit + "', 'x')";
        Map<String, String> attacks = new java.util.LinkedHashMap<>();
        attacks.put("import", "import { writeFileSync } from 'node:fs'; " + w + "; export default []");
        attacks.put("import-dong", "export default [await import('node:fs').then((f) => f." + w + ")]");
        attacks.put("process", "export default [process.getBuiltinModule('fs')." + w + "]");
        attacks.put("globalThis", "export default [globalThis['process'].exit(7)]");
        attacks.put("constructor", "export default ['a'.constructor.constructor(\"process.getBuiltinModule('fs')." + w.replace("'", "\\'") + "\")()]");
        attacks.put("boc-tach", "const f = ({ constructor: c }) => c; export default [f('a')]");
        attacks.put("khoa-tinh", "const k = 'constructor'; const o = { [k]: 1 }; export default [o]");
        attacks.put("the-mau", "const f = (x) => x; export default [f`a`]");
        attacks.put("than-ham", "const f = () => { return process }; export default [f()]");
        attacks.put("goi-tham-so", "const f = (g) => g('x'); export const then = (r) => r('x'); export default [f(f)]");
        attacks.put("getter", "export default [{ get a() { return process } }]");
        attacks.put("proto", "export default [{ '__proto__': { a: 1 } }]");
        attacks.put("ham-thuong", "export default [function () { return process }()]");
        attacks.put("re-export", "export * from '../../tools/audit-performance.mjs'; export default []");
        attacks.put("trong-mau", "export default [`${process.exit(7)}`]");
        for (var a : attacks.entrySet()) {
            put("production-phim/planning/full-plan/" + a.getKey() + ".mjs", a.getValue());
            for (String s : List.of("plan-status.mjs", "build-input.mjs")) {
                var r = app(s, a.getKey() + ".mjs");
                assertNotEquals(0, r.code(), a.getKey() + " " + s + ": " + r.out());
                assertTrue(r.out().contains("may only contain data"), a.getKey() + ": " + r.out());
            }
        }
        assertFalse(Files.exists(Path.of(hit)));
    }

    /** đặt file trùng tên mã engine, hoặc dựng một "gốc engine" giả ngay trong vùng ghi được, cũng không thoát */
    @Test
    void aFakeEngineRootInsideTheWorkspaceIsStillData() throws Exception {
        put("production-phim/planning/run-pipeline.mjs", "");
        put("production-phim/planning/full-plan/production-x/tools/a.mjs", "export default [process.pid]");
        assertNotEquals(0, app("plan-status.mjs", "production-x/tools/a.mjs").code());
        put("work/phim-a/production-phim/planning/full-plan/a.mjs", "export default [process.pid]");
        Files.copy(ws.resolve("tools/plan-status.mjs"), Files.createDirectories(root.resolve("work/phim-a/production-phim/tools")).resolve("plan-status.mjs"));
        assertNotEquals(0, AgentTools.exec(List.of(PipelineService.findNode(), "tools/plan-status.mjs", "a.mjs"), root.resolve("work/phim-a/production-phim"), null, 2).code());
    }

    /** thư mục chứa engine tình cờ cũng có file đánh dấu: rào vẫn bật */
    @Test
    void aMarkerAboveTheEngineDoesNotTurnTheGuardOff() throws Exception {
        Files.createDirectories(tmp.resolve("config"));
        Files.writeString(tmp.resolve("config/routes.json"), "{}");
        put("production-phim/planning/full-plan/a.mjs", "export default [process.pid]");
        assertNotEquals(0, app("plan-status.mjs", "a.mjs").code());
        assertNotEquals(0, claude("plan-status.mjs", "a.mjs").code());
        Files.delete(root.resolve("run-pipeline.mjs")); // không còn dấu nào: gốc app truyền vào vẫn đủ
        assertNotEquals(0, claude("plan-status.mjs", "a.mjs").code());
    }

    /** export tên "then" từng làm lệnh treo lặng lẽ */
    @Test
    void anExportNamedThenIsRefusedByName() throws Exception {
        for (String s : List.of("export const then = (r) => 1; export default []", "const f = (r) => 1; export { f as then }; export default []", "const f = (r) => 1; export default [{ then: f }]")) {
            put("production-phim/planning/full-plan/then.mjs", s);
            var r = app("plan-status.mjs", "then.mjs");
            assertTrue(r.code() != 0 && r.out().contains("then.mjs:1") && r.out().contains("may only contain data"), r.out());
        }
    }

    @Test
    void plainDataLoadsExactlyAsWritten() throws Exception {
        put("production-phim/planning/full-plan/a.mjs", """
                // ghi chú
                const BASE = { lens: '35mm', n: -2.5, 'tên': "a\\u2028\\n\\"", };
                const L = (id, name = 'x', o) => ({ id, name, tags: [], ...o });
                export const LOCATIONS = [L('A', undefined, { finish: 'B' }), L('B', `nhà \\`${1 + 2}\\` \\${x}`)];
                export default [{ ...BASE, ok: true, none: null, t: BASE ? 1 : 2 }];
                """);
        String want = "{\"LOCATIONS\":[{\"id\":\"A\",\"name\":\"x\",\"tags\":[],\"finish\":\"B\"},{\"id\":\"B\",\"name\":\"nhà `3` ${x}\",\"tags\":[]}],"
                + "\"default\":[{\"lens\":\"35mm\",\"n\":-2.5,\"tên\":\"a\u2028\\n\\\"\",\"ok\":true,\"none\":null,\"t\":1}]}";
        assertEquals("NAP " + want, app("plan-status.mjs", "a.mjs").out().strip());
    }

    /** mẫu và phim ví dụ của engine: qua rào phải ra đúng nội dung như khi nạp thẳng */
    @Test
    void theEnginesOwnSamplesAreUnchanged() throws Exception {
        List<Path> samples;
        try (var fs = Files.walk(OMNI)) {
            samples = fs.filter(f -> f.toString().replace('\\', '/').matches(".*/(examples/selftest|production-template)/(planning/full-plan/.*|tools/spec-(characters|locations|props))\\.mjs")).toList();
        }
        assertTrue(samples.size() >= 10, samples.toString());
        for (Path f : samples) {
            Files.createDirectories(ws.resolve("planning/full-plan"));
            Files.copy(f, ws.resolve("planning/full-plan/s.mjs"), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            var with = app("plan-status.mjs", "s.mjs");
            var without = run(Map.of("NODE_OPTIONS", ""), "plan-status.mjs", "s.mjs");
            assertEquals(0, with.code(), f + ": " + with.out());
            assertEquals(without.out(), with.out(), f.toString());
        }
    }

    @Test
    void claudesCommandsCannotReachOutsideTheWorkspace() throws Exception {
        put("production-phim/planning/full-plan/a.mjs", "export default [1]");
        put("production-khac/source/a.json", "{}");
        Path out = tmp.resolve("ngoai.json"), secret = Files.writeString(tmp.resolve("settings.json"), "khoa");
        assertEquals(0, claude("plan-status.mjs", "a.mjs").code());
        assertEquals(0, claude("audit-performance.mjs", ws.resolve("planning/kq.json").toString()).code());
        for (Path p : List.of(out, root.resolve("production-khac/source/a.json"), root.resolve("run-pipeline.mjs")))
            assertNotEquals(0, claude("audit-performance.mjs", p.toString()).code(), p.toString());
        assertFalse(Files.exists(out));
        var r = claude("audit-performance.mjs", "doc", secret.toString());
        assertTrue(r.code() != 0 && !r.out().contains("khoa"), r.out());
        assertTrue(claude("build-input.mjs", "a.mjs").out().contains("ERR_ACCESS_DENIED"), "không mở tiến trình khác");
    }
}
