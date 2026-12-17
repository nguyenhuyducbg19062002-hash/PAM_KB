package studio.script;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;

/** Luật prompt Flow Omni ≤15s (FlowSpec) và đọc / xuất bộ Excel Seedance (FlowConvertService) — không gọi Claude. */
class FlowSpecTest {

    static final Set<String> REFS = Set.of("CHAR-NICOLE", "CHAR-ADRIAN", "LOC-GARDEN", "PROP-SHEARS");

    static FlowSpec.Prompt good() {
        String json = """
            {"id":"EP01-S2-B-1","duration":15,"refs":["CHAR-NICOLE","CHAR-ADRIAN","LOC-GARDEN","PROP-SHEARS"],
             "roles":{"CHAR-NICOLE":"Nicole, the bride","CHAR-ADRIAN":"Adrian, the groom","LOC-GARDEN":"a wedding garden","PROP-SHEARS":"old tailor's shears"},
             "audio":"birdsong; no music.",
             "staging":"midday sun. Nicole is always on the LEFT of the frame and Adrian on the RIGHT.",
             "shots":[{"from":0,"to":3,"text":"Close insert: Adrian's open palm from frame right."},
                      {"from":3,"to":7,"text":"Medium close-up: Adrian in the right half of the frame, looking toward frame LEFT. Adrian: \\"And Nora's shears.\\""},
                      {"from":7,"to":9.5,"text":"Medium close-up: Nicole in the left half of the frame, looking toward frame RIGHT; her fist tightens."},
                      {"from":9.5,"to":14,"text":"FLASHBACK — her previous life: slightly desaturated. Medium two-shot, Nicole on the left, Adrian on the right."}],
             "hold":14}""";
        return FlowConvertService.parse("{\"prompts\":[" + json + "]}").prompts.get(0);
    }

    @Test
    void theProvenExamplePasses() {
        assertEquals(List.of(), FlowSpec.validate(good(), REFS));
    }

    /** 9 prompt IDEA 38 đã render đạt trên Flow 17/12/2026 (viết tay) — luật không được chặt hơn những prompt tốt này. */
    @Test
    void theIdea38PromptsThatRenderedWellPass() throws Exception {
        String json;
        try (var in = FlowSpecTest.class.getResourceAsStream("/flow/idea38-rendered-ok.json")) {
            json = new String(in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
        }
        List<FlowSpec.Prompt> ps = FlowConvertService.parse(json).prompts;
        assertEquals(9, ps.size());
        Set<String> refs = new java.util.HashSet<>();
        ps.forEach(p -> refs.addAll(p.refs));
        for (FlowSpec.Prompt p : ps) assertEquals(List.of(), FlowSpec.validate(p, refs), p.id);
    }

    @Test
    void closeUpWithoutFrameSideIsRejected() {
        FlowSpec.Prompt p = good();
        p.shots.get(2).text = "Medium close-up: Nicole holds still, her fist tightens.";
        assertTrue(FlowSpec.validate(p, REFS).stream().anyMatch(e -> e.contains("nửa nào của khung")));
    }

    @Test
    void timingDurationAndShotCountAreChecked() {
        FlowSpec.Prompt p = good();
        p.duration = 12;
        p.shots.get(1).from = 3.5;
        List<String> e = FlowSpec.validate(p, REFS);
        assertTrue(e.stream().anyMatch(x -> x.contains("4/6/8/10/15")), e.toString());
        assertTrue(e.stream().anyMatch(x -> x.contains("liền mạch")), e.toString());
        FlowSpec.Prompt q = good();
        for (int i = 0; i < 3; i++) q.shots.add(q.shots.get(0));
        assertTrue(FlowSpec.validate(q, REFS).stream().anyMatch(x -> x.contains("1–5 cú")));
        FlowSpec.Prompt r = good();
        r.hold = 9.5;
        assertTrue(FlowSpec.validate(r, REFS).stream().anyMatch(x -> x.contains("hold")));
    }

    @Test
    void refsRolesStagingAndForbiddenWordsAreChecked() {
        FlowSpec.Prompt p = good();
        p.refs.set(2, "CHAR-STRANGER");
        p.staging = "midday sun, everyone keeps their place";
        p.shots.get(0).text = "Close insert: same spot as shot 3, caption laid over the picture.";
        List<String> e = FlowSpec.validate(p, REFS);
        assertTrue(e.stream().anyMatch(x -> x.contains("CHAR-STRANGER không có")), e.toString());
        assertTrue(e.stream().anyMatch(x -> x.contains("LOC-")), e.toString());
        assertTrue(e.stream().anyMatch(x -> x.contains("LEFT / RIGHT")), e.toString());
        assertTrue(e.stream().anyMatch(x -> x.contains("chữ cấm")), e.toString());
    }

    @Test
    void promptTextHasBindingStagingTimelineAndHold() {
        String t = FlowSpec.text(7, good());
        assertTrue(t.startsWith("7. Cinematic live-action drama, 16:9, requested duration 15 seconds."));
        assertTrue(t.contains("@Image 1 is Nicole, the bride (character image"));
        assertTrue(t.contains("@Image 3 is a wedding garden (location only"));
        assertTrue(t.contains("@Image 4 is old tailor's shears (prop)."));
        assertTrue(t.contains("FIXED STAGING — keep it in every shot: midday sun."));
        assertTrue(t.contains("[7-9.5s] Medium close-up: Nicole"));
        assertTrue(t.contains("[14-15s] Final hold"));
        assertTrue(t.contains("No subtitles, no captions"));
        assertEquals("@Image 1 = CHAR-NICOLE\n@Image 2 = CHAR-ADRIAN\n@Image 3 = LOC-GARDEN\n@Image 4 = PROP-SHEARS", FlowSpec.binding(good()));
    }

    @Test
    void badJsonIsAReadableErrorForTheFixRound() {
        assertThrows(IllegalArgumentException.class, () -> FlowConvertService.parse("sorry, no json"));
        assertThrows(IllegalArgumentException.class, () -> FlowConvertService.parse("{\"prompts\":[]}"));
        assertThrows(IllegalArgumentException.class, () -> FlowConvertService.parse("{\"prompts\":[{\"duration\":\"abc\"}]}"));
    }

    @Test
    void readsSeedanceFolderAndExportsWhatStudioToolReads(@TempDir Path tmp) throws Exception {
        Path src = Files.createDirectories(tmp.resolve("IDEA"));
        xlsx(src.resolve("film-video-prompts.xlsx"), "seedance", new String[]{"STT", "Clip ID", "Thời lượng", "ID reference", "Prompt Seedance"},
                new String[]{"1", "EP01-S2-B", "28", "@Image 1 = CHAR-NICOLE\n@Image 2 = LOC-GARDEN", "1. long source prompt"});
        xlsx(src.resolve("film-reference-prompts.xlsx"), "reference-prompts", new String[]{"STT", "Reference ID", "Prompt tạo reference", "ID reference"},
                new String[]{"1", "CHAR-NICOLE", "SUBJECT: a woman. WARDROBE: the Swan gown. COLOUR …", ""},
                new String[]{"2", "CHAR-NICOLE@everyday", "Edit … WARDROBE: rust jacket. COLOUR …", "CHAR-NICOLE"},
                new String[]{"3", "LOC-GARDEN", "SUBJECT: a garden", ""},
                new String[]{"4", "LOC-OTHER", "SUBJECT: elsewhere", ""});
        FlowConvertService.Source s = FlowConvertService.read(src);
        assertEquals(1, s.clips().size());
        assertEquals(List.of("CHAR-NICOLE", "LOC-GARDEN"), s.clips().get(0).refs());
        assertEquals("WARDROBE: the Swan gown.", s.refs().get("CHAR-NICOLE").summary());
        // danh mục cho Claude: ảnh clip dùng + biến thể cùng nhân vật, không kéo bối cảnh khác
        assertEquals(List.of("CHAR-NICOLE", "CHAR-NICOLE@everyday", "LOC-GARDEN"),
                FlowConvertService.catalog(s.clips().get(0), s.refs()).stream().map(FlowConvertService.Ref::id).toList());

        FlowSpec.Prompt a = good();
        a.refs = List.of("CHAR-NICOLE", "LOC-GARDEN");
        a.roles = Map.of("CHAR-NICOLE", "Nicole", "LOC-GARDEN", "garden");
        Path out = tmp.resolve("OUT");
        FlowConvertService.export(s, List.of(a), List.of("EP01-S2-B: PREVIOUS LIFE"), out, "");
        FlowConvertService.Source back = FlowConvertService.read(out);
        assertEquals(1, back.clips().size());
        assertEquals("EP01-S2-B-1", back.clips().get(0).id());
        assertEquals("15", back.clips().get(0).duration());
        assertEquals(List.of("CHAR-NICOLE", "LOC-GARDEN"), back.clips().get(0).refs());
        assertTrue(back.clips().get(0).prompt().startsWith("1. Cinematic"));
        assertEquals(4, back.refs().size(), "file reference chép nguyên");
        assertTrue(Files.readString(out.resolve("PROMPTS.txt")).contains("===== 1. EP01-S2-B-1 (15s)"));
        try (Stream<Path> l = Files.list(out)) {
            assertTrue(l.noneMatch(f -> f.getFileName().toString().endsWith(".tmp")), "không để file tạm");
        }
    }

    @Test
    void readsOmniDeliveryOneSegmentPerPromptAndCopiesApprovedImages(@TempDir Path tmp) throws Exception {
        Path src = Files.createDirectories(tmp.resolve("KET QUA PAM"));
        xlsx(src.resolve("all-video-prompts.xlsx"), "video-prompts",
                new String[]{"STT segment", "Nội dung prompt của segment", "Reference IDs", "Thời lượng (giây)", "Tóm tắt segment (tiếng Việt)"},
                new String[]{"1", "1. GENERATION GOAL long Omni text", "CHAR-ROSE-1; LOC-2; PROP-1", "15", "tóm tắt"},
                new String[]{"12", "12. GENERATION GOAL", "CHAR-ROSE-1; LOC-2", "8", ""});
        xlsx(src.resolve("reference-prompts.xlsx"), "reference-prompts", new String[]{"STT", "Reference ID", "Prompt tạo reference", "Chú thích ID nhân vật"},
                new String[]{"1", "CHAR-ROSE-1", "Photorealistic character reference sheet", ""},
                new String[]{"2", "LOC-2", "a bakery", ""}, new String[]{"3", "PROP-1", "an envelope", ""});
        Files.createDirectories(src.resolve("Ảnh tham chiếu"));
        Files.writeString(src.resolve("Ảnh tham chiếu/CHAR-ROSE-1.jpg"), "img");
        FlowConvertService.Source s = FlowConvertService.read(src);
        assertEquals(List.of("SEG-001", "SEG-012"), s.clips().stream().map(FlowConvertService.Clip::id).toList());
        assertEquals(List.of("CHAR-ROSE-1", "LOC-2", "PROP-1"), s.clips().get(0).refs());
        assertEquals(15, FlowConvertService.keepAs(s.clips().get(0)));
        assertEquals(8, FlowConvertService.keepAs(s.clips().get(1)));
        assertNull(FlowConvertService.keepAs(new FlowConvertService.Clip("1", "EP01-S1-A", "26", List.of(), "x")), "clip Seedance dài thì được tách");

        FlowSpec.Prompt a = good();
        a.id = "SEG-001-1";
        a.refs = List.of("CHAR-ROSE-1", "LOC-2");
        a.roles = Map.of("CHAR-ROSE-1", "Rose", "LOC-2", "bakery");
        Path out = tmp.resolve("OUT");
        FlowConvertService.export(s, List.of(a), List.of(), out, "1/2");
        assertEquals("img", Files.readString(out.resolve("Ảnh tham chiếu/CHAR-ROSE-1.jpg")), "ảnh đã duyệt được chép kèm");
        assertTrue(Files.exists(out.resolve("all-video-prompts.xlsx")), "giữ tên file nguồn");
    }

    /** Luật trái/phải đã kiểm bằng render nằm trong bộ Omni luôn nạp (bước viết plan), và app tự chuyển khuôn ngắn sau Omni. */
    @Test
    void omniPlansGetTheFrameSideRulesAndAutoRewriteIsOnByDefault() {
        String lock = RulesStore.defaults().stream().filter(r -> r.id.equals(RulesStore.OMNI_ALWAYS)).findFirst().orElseThrow().rules;
        assertTrue(lock.contains("NỬA TRÁI") && lock.contains("frame left / frame right of the lens"), "luật cận ghi nửa khung + hướng nhìn");
        assertTrue(lock.contains("một hướng máy"), "luật trong xe một hướng máy");
        assertTrue(new Project().flowAfterOmni, "dự án mới bật tự viết lại khuôn ngắn");
        assertEquals(Path.of("X", "KET QUA PAM - A - FLOW"), ApiController.flowOut(Path.of("X", "KET QUA PAM - A")));
    }

    @Test
    void outputInsideSourceIsRefused(@TempDir Path tmp) {
        FlowConvertService svc = new FlowConvertService(null, null, null);
        IllegalArgumentException e = assertThrows(IllegalArgumentException.class,
                () -> svc.run(null, null, tmp, tmp.resolve("sub"), 0));
        assertTrue(e.getMessage().contains("ngoài thư mục nguồn"));
    }

    private static void xlsx(Path f, String sheet, String[] header, String[]... rows) throws Exception {
        try (XSSFWorkbook wb = new XSSFWorkbook(); OutputStream os = Files.newOutputStream(f)) {
            Sheet sh = wb.createSheet(sheet);
            Row h = sh.createRow(0);
            for (int i = 0; i < header.length; i++) h.createCell(i).setCellValue(header[i]);
            for (int r = 0; r < rows.length; r++) {
                Row row = sh.createRow(r + 1);
                for (int i = 0; i < rows[r].length; i++) row.createCell(i).setCellValue(rows[r][i]);
            }
            wb.write(os);
        }
    }

}
