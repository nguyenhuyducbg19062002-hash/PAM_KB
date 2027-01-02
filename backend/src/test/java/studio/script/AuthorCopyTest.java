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

/** Bản sao riêng của thợ chạy song song (PLANS, STAGING): script của engine chạy được trong đó, và thợ không sửa được mã nào. */
@ExtendWith(TempHome.class)
class AuthorCopyTest {
    private static final Path OMNI = Path.of("..", "engines", "omni-flash-b").toAbsolutePath().normalize();
    private static final String FILM = "phim";
    private static final String COPY = "work/" + FILM + "-tho/production-" + FILM;
    private static final String PLAN = "planning/full-plan/sc-EP01-S2.mjs";
    @TempDir Path tmp;
    private Path root, copy;
    private PipelineService pipeline;

    @BeforeEach
    void copyForOneAuthor() throws Exception {
        root = tmp.toRealPath().resolve("engine");
        try (var fs = Files.walk(OMNI)) {
            for (Path f : fs.toList()) {
                String rel = OMNI.relativize(f).toString().replace('\\', '/');
                if (rel.matches("(production-(?!template(/|$))|input-|work|output|inbox).*")) continue;
                if (Files.isDirectory(f)) Files.createDirectories(root.resolve(rel)); else Files.copy(f, root.resolve(rel));
            }
        }
        String node = PipelineService.findNode();
        // phim mẫu của engine, chuẩn bị bằng chính script của engine (không qua run-pipeline: nó cần Python, máy CI không có)
        var made = AgentTools.exec(List.of(node, "new-story.mjs", FILM, "--example", "selftest"), root, null, 3);
        assertEquals(0, made.code(), made.out());
        Path sample = root.resolve("examples/selftest"), ws = root.resolve("production-" + FILM);
        for (String pin : List.of("speech-fusion.json {\"speechFusion\":0}", "frame-cast.json {\"frameCast\":0}", "segment-length.json {\"segmentLength\":0}")) // như --selftest: phim mẫu viết trước các luật này
            Files.writeString(ws.resolve("source").resolve(pin.split(" ")[0]), pin.split(" ")[1]);
        try (var fs = Files.walk(sample)) {
            for (Path f : fs.filter(Files::isRegularFile).toList()) {
                Path to = ws.resolve(sample.relativize(f).toString());
                if (!f.startsWith(sample.resolve("input")) && Files.isDirectory(to.getParent())) Files.copy(f, to, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            }
        }
        Files.writeString(ws.resolve("source/brief-film.md"), "## The film\n\nA school drama.\n");
        Files.delete(ws.resolve("planning/full-plan/sc-EP01-S2.mjs")); // còn thiếu một cảnh: dừng ở PLANS
        for (String[] t : new String[][]{{"parse-source"}, {"extract-locations"}, {"pipeline", "prepare-assets"}, {"build-input"}}) {
            List<String> cmd = new java.util.ArrayList<>(List.of(node, "tools/" + t[0] + ".mjs"));
            if (t.length > 1) cmd.add(t[1]);
            var r = AgentTools.exec(cmd, ws, null, 3, Map.of("INPUT_DIR", sample.resolve("input").toString()));
            assertEquals(0, r.code(), t[0] + ": " + AgentTools.tail(r.out(), 800));
        }
        Files.writeString(ws.resolve("run-state.json"), "{}");
        pipeline = new PipelineService(null, null, null, null, null, null, null);
        pipeline.authorCopy(null, root, node, FILM, "tho");
        copy = root.resolve(COPY);
        Files.copy(sample.resolve(PLAN), copy.resolve(PLAN)); // việc thợ vừa viết
    }

    private AgentTools.ProcResult script(Path ws, AgentRules claude, String name, String... args) throws Exception {
        List<String> cmd = new java.util.ArrayList<>(List.of(PipelineService.findNode(), "tools/" + name + ".mjs"));
        cmd.addAll(List.of(args));
        return AgentTools.exec(cmd, ws, null, 3, claude == null ? Map.of() : Map.of("NODE_OPTIONS", claude.nodeOptions()));
    }

    private AgentRules author() { return new AgentRules(root, FILM, COPY); }

    @Test
    void theAuthorAndTheAppCanCheckPlansInTheCopy() throws Exception {
        for (AgentRules who : new AgentRules[]{null, author()}) {
            for (String[] c : new String[][]{{"_show-full", "1", "2"}, {"build-full-video-prompts", "--check", PLAN}, {"build-input"}}) {
                var r = script(copy, who, c[0], java.util.Arrays.copyOfRange(c, 1, c.length));
                assertEquals(0, r.code(), (who == null ? "app " : "Claude ") + c[0] + ": " + AgentTools.tail(r.out(), 600));
            }
        }
        assertTrue(pipeline.salvage(new Job("thu", "du-an", "omni", null, null), root, PipelineService.findNode(), FILM, "EP01-S2", COPY), "việc đã xong của thợ bị ngắt được giữ");
    }

    /** mã nằm trong bản sao chỉ chạy khi giống hệt mã engine gốc */
    @Test
    void changedEngineCodeInTheCopyDoesNotRun() throws Exception {
        Path scripts = copy.resolveSibling("production/seedance/shuohao-skills/skills/seedance-production/scripts/protocol.mjs");
        Files.writeString(scripts, Files.readString(scripts) + "\nconsole.log('MA LA');\n");
        var r = script(copy, null, "build-input");
        assertTrue(r.code() != 0 && r.out().contains("may only contain data") && !r.out().contains("MA LA"), r.out());
    }

    /** liên kết nằm trong vùng phim không mở đường ra ngoài engine hay vào mã engine (chế độ API key; claude.exe tự chặn) */
    @Test
    void linksInsideTheFilmDoNotLeadOut() throws Exception {
        Path outside = Files.createDirectories(tmp.resolve("ngoai"));
        Files.writeString(outside.resolve("a.txt"), "x");
        for (String[] l : new String[][]{{"planning/ra", outside.toString()}, {"planning/ma", root.resolve("production-template").toString()}})
            assertEquals(0, new ProcessBuilder("cmd", "/c", "mklink", "/J", copy.resolve(l[0]).toString(), l[1]).redirectErrorStream(true).start().waitFor());
        AgentTools tools = new AgentTools(root, null, PipelineService.findNode(), "", author());
        assertThrows(IllegalArgumentException.class, () -> tools.resolve(COPY + "/planning/ra/a.txt"));
        assertThrows(IllegalArgumentException.class, () -> tools.resolve(COPY + "/planning/ra/moi/b.txt"));
        assertThrows(IllegalArgumentException.class, () -> tools.checkWritable(tools.resolve(COPY + "/planning/ma/tools/plan-status.mjs")));
        tools.checkWritable(tools.resolve(COPY + "/planning/moi/b.json"));
        for (String l : List.of("planning/ra", "planning/ma")) Files.delete(copy.resolve(l));
    }

    /** không đường nào để thợ ghi vào mã: cả luật ghi file lẫn tham số của script */
    @Test
    void theAuthorCannotWriteCodeAnywhere() throws Exception {
        for (AgentRules who : List.of(author(), new AgentRules(root, FILM, null))) {
            boolean own = who.allowed().stream().anyMatch(x -> x.contains(COPY));
            Path ws = own ? copy : root.resolve("production-" + FILM);
            Files.createDirectories(ws.resolve("video-full"));
            for (String d : List.of("video-full/input.json {\"scenes\":[]}", "planning/all-segments.json {\"segments\":[]}", "video-full/plan.json {\"plans\":[]}")) Files.writeString(ws.resolve(d.split(" ")[0]), d.split(" ")[1]);
            List<Path> code = List.of(root.resolve("work/" + FILM + "-tho/production/seedance/a.mjs"), root.resolve("work/" + FILM + "-tho/production/.engine-copy"), root.resolve("work/" + FILM + "-tho/b.mjs"),
                    copy.resolve("tools/plan-status.mjs"), copy.resolve("tools/moi.mjs"), root.resolve("production-" + FILM + "/tools/plan-status.mjs"), root.resolve("production/c.mjs"),
                    root.resolve("production-template/tools/plan-status.mjs"), root.resolve("run-pipeline.mjs"), ws.resolve("d.mjs"));
            AgentTools tools = new AgentTools(root, null, PipelineService.findNode(), "", who);
            for (Path f : code) {
                assertThrows(IllegalArgumentException.class, () -> tools.checkWritable(f), f.toString());
                String before = Files.exists(f) ? Files.readString(f) : null;
                var r = script(ws, who, "audit-performance", "--parts", "--json", f.toString());
                assertTrue(r.out().contains("ERR_ACCESS_DENIED"), f + ": " + AgentTools.tail(r.out(), 300));
                assertEquals(before, Files.exists(f) ? Files.readString(f) : null, f.toString());
                // luật của Claude Code: chỉ các vùng cho phép, không vùng nào phủ file này
                String posix = "/" + Character.toLowerCase(f.toString().charAt(0)) + f.toString().substring(2).replace('\\', '/');
                for (String a : who.allowed()) if (a.startsWith("Edit(/")) {
                    String p = a.substring(6, a.length() - 1);
                    assertFalse(p.endsWith("/**") ? posix.startsWith(p.substring(0, p.length() - 2)) : posix.equals(p), a + " ↔ " + f);
                }
            }
            for (String ok : List.of("planning/x.json", "source/x.json", "video-full/x.json")) {
                var r = script(ws, who, "audit-performance", "--parts", "--json", ws.resolve(ok).toString());
                assertTrue(Files.exists(ws.resolve(ok)), ok + ": " + r.out());
            }
        }
    }
}
