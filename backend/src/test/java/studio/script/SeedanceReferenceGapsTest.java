package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** 20/12/2026: nhân vật / bối cảnh có trong hợp đồng cảnh mà không khai ảnh tham chiếu thì engine dừng (RF-UNDECLARED); đạo cụ thì tả bằng chữ. */
class SeedanceReferenceGapsTest {
    private static final Path ROOT = Path.of("..").toAbsolutePath().normalize();
    private static final Path ENGINE = ROOT.resolve("engines").resolve("seedance25");

    @Test
    void personOrPlaceWithNoEntryStopsTheRunPropIsOnlyNoted() throws Exception {
        Path node = ROOT.resolve("tools").resolve("node").resolve("node.exe");
        if (!Files.isRegularFile(node)) return; // máy không có node đóng kèm
        String js = """
                import { contractGaps } from './src/references.mjs';
                const c = { characters: [{ id: 'CHAR-A' }, { id: 'CHAR-B' }], location: { id: 'LOC-X' }, props: [{ id: 'PROP-CUP' }] };
                const all = contractGaps(c, ['CHAR-A', 'CHAR-B', 'LOC-X', 'PROP-CUP'], 'EP01-S1', 'references/references.json');
                const gap = contractGaps(c, ['CHAR-A'], 'EP01-S1', 'references/references.json');
                console.log(JSON.stringify({ ok: all.error === null && all.props.length === 0, rule: gap.error?.rule, where: gap.error?.where,
                  names: gap.error?.msg.includes('CHAR-B, LOC-X are'), props: gap.props.join(',') }));
                """;
        AgentTools.ProcResult r = AgentTools.exec(List.of(node.toString(), "--input-type=module", "-e", js), ENGINE, null, 1);
        assertEquals(0, r.code(), r.out());
        assertTrue(r.out().contains("{\"ok\":true,\"rule\":\"RF-UNDECLARED\",\"where\":\"contracts/EP01-S1.json\",\"names\":true,\"props\":\"PROP-CUP\"}"), r.out());
    }

    @Test
    void bothRunPathsUseTheCheck() throws Exception {
        for (String f : List.of("run-v11.mjs", "cli.mjs"))
            assertTrue(Files.readString(ENGINE.resolve("src").resolve(f)).contains("contractGaps(contract, declared, key, film.references.spec)"), f);
    }
}
