package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

/**
 * LUẬT CODE BẮT BUỘC của PAM Studio (lint chạy trong `mvnw package` — vi phạm là build hỏng).
 * Mỗi luật có mã theo vai: R-DEV (Giám đốc sản xuất / CTO), R-BIZ (Kinh doanh), R-DIR (Đạo diễn).
 * Giải thích đầy đủ từng luật + cách sửa khi vi phạm: docs/YEU-CAU-VA-LUAT-CODE.md.
 * Muốn đổi luật: sửa tài liệu trước (lý do + người duyệt), rồi sửa test này — không tắt luật để cho qua.
 */
class ProjectRulesTest {
    private static final Path ROOT = Path.of("..").toAbsolutePath().normalize();
    private static final Path JAVA = ROOT.resolve("backend/src/main/java/studio/script");
    private static final Path WEB = ROOT.resolve("frontend/src");
    /** lớp hạ tầng gọi Claude (cổng chung) — không phải "dịch vụ nghiệp vụ" */
    private static final Set<String> CLAUDE_INFRA = Set.of("ClaudeService.java", "ClaudeCli.java");
    private static final Pattern CLAUDE_CALL = Pattern.compile("\\bclaude\\.(text|stream)\\(|\\bcli\\.run\\(");

    // ------------------------------------------------------------------ tiện ích

    private static Map<String, String> javaFiles() throws Exception {
        Map<String, String> out = new HashMap<>();
        try (Stream<Path> s = Files.walk(JAVA)) {
            for (Path p : s.filter(f -> f.toString().endsWith(".java")).toList())
                out.put(p.getFileName().toString(), Files.readString(p, StandardCharsets.UTF_8).replace("\r\n", "\n"));
        }
        return out;
    }

    private static Map<String, String> webFiles() throws Exception {
        Map<String, String> out = new HashMap<>();
        try (Stream<Path> s = Files.walk(WEB)) {
            for (Path p : s.filter(f -> f.toString().matches(".*\\.(vue|js)$")).toList())
                out.put(WEB.relativize(p).toString().replace('\\', '/'), Files.readString(p, StandardCharsets.UTF_8).replace("\r\n", "\n"));
        }
        return out;
    }

    /** Bỏ chú thích để luật chỉ xét code chạy thật (giữ nguyên số dòng). */
    private static String code(String src) {
        StringBuilder sb = new StringBuilder();
        boolean block = false;
        for (String line : src.split("\n", -1)) {
            String l = line;
            if (block) {
                int e = l.indexOf("*/");
                if (e < 0) { sb.append('\n'); continue; }
                l = l.substring(e + 2);
                block = false;
            }
            int b = l.indexOf("/*");
            if (b >= 0 && !inString(l, b)) {
                int e = l.indexOf("*/", b + 2);
                if (e < 0) { block = true; l = l.substring(0, b); } else l = l.substring(0, b) + l.substring(e + 2);
            }
            int c = l.indexOf("//");
            while (c >= 0 && inString(l, c)) c = l.indexOf("//", c + 2);
            if (c >= 0) l = l.substring(0, c);
            sb.append(l).append('\n');
        }
        return sb.toString();
    }

    private static boolean inString(String l, int pos) {
        int q = 0;
        for (int i = 0; i < pos; i++) if (l.charAt(i) == '"' && (i == 0 || l.charAt(i - 1) != '\\')) q++;
        return q % 2 == 1;
    }

    private static int lineOf(String src, int idx) {
        int n = 1;
        for (int i = 0; i < idx && i < src.length(); i++) if (src.charAt(i) == '\n') n++;
        return n;
    }

    private static void report(String rule, List<String> violations) {
        if (!violations.isEmpty())
            fail(rule + " — " + violations.size() + " vi phạm (xem docs/YEU-CAU-VA-LUAT-CODE.md):\n  - " + String.join("\n  - ", violations));
    }

    private static boolean callsClaude(String name, String src) {
        return !CLAUDE_INFRA.contains(name) && CLAUDE_CALL.matcher(code(src)).find();
    }

    // ================================================================== R-DEV — Giám đốc sản xuất / CTO

    /** R-DEV-1: engine gốc của sếp không bị sửa — mọi file khớp engines/MANIFEST.sha256 (tạo từ D:\Dev\Tai nguyen), không có file lạ. */
    @Test
    void rDev1_enginesAreTheUntouchedOriginals() throws Exception {
        Path engines = ROOT.resolve("engines");
        Map<String, String> manifest = new HashMap<>();
        for (String l : Files.readAllLines(engines.resolve("MANIFEST.sha256"), StandardCharsets.UTF_8)) {
            if (l.isBlank()) continue;
            int i = l.indexOf("  ");
            manifest.put(l.substring(i + 2), l.substring(0, i));
        }
        // bản vá đạo diễn / tối ưu ngữ cảnh: file sửa/thêm có hash riêng, file tài liệu thừa đã xóa liệt kê trong PATCH-CONTEXT-REMOVED.txt
        Path patch = engines.resolve("PATCH-DAO-DIEN.sha256");
        if (Files.exists(patch)) for (String l : Files.readAllLines(patch, StandardCharsets.UTF_8)) {
            if (l.isBlank()) continue;
            int i = l.indexOf("  ");
            manifest.put(l.substring(i + 2), l.substring(0, i));
        }
        Set<String> removed = new LinkedHashSet<>();
        Path rem = engines.resolve("PATCH-CONTEXT-REMOVED.txt");
        if (Files.exists(rem)) for (String l : Files.readAllLines(rem, StandardCharsets.UTF_8)) {
            if (!l.isBlank()) {
                String rel = l.strip();
                removed.add(rel);
                manifest.remove(rel);
            }
        }
        List<String> v = new ArrayList<>();
        for (String r : removed) if (Files.exists(engines.resolve(r))) v.add("tài liệu thừa đáng lẽ đã xóa vẫn tồn tại: " + r);
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        for (var e : manifest.entrySet()) {
            Path f = engines.resolve(e.getKey());
            if (!Files.isRegularFile(f)) { v.add("thiếu file engine: " + e.getKey()); continue; }
            byte[] b = new String(Files.readAllBytes(f), StandardCharsets.ISO_8859_1).replace("\r\n", "\n").getBytes(StandardCharsets.ISO_8859_1);
            if (!HexFormat.of().formatHex(md.digest(b)).equals(e.getValue())) v.add("file engine đã bị sửa: " + e.getKey());
        }
        // file lạ trong engine (trừ thư mục phim do engine tự tạo khi chạy)
        Pattern runtime = Pattern.compile("^((omni-flash-b/(production-(?!template/)[^/]+|input-[^/]+|work|output|inbox)|seedance25(-happywan)?/films/[^/]+|micro-drama/runs/[^/]+)/.*|micro-drama/(.*/)?__pycache__/.*)");
        try (Stream<Path> s = Files.walk(engines)) {
            for (Path p : s.filter(Files::isRegularFile).toList()) {
                String rel = engines.relativize(p).toString().replace('\\', '/');
                if (rel.equals("MANIFEST.sha256") || rel.equals("PATCH-DAO-DIEN.sha256") || rel.equals("PATCH-CONTEXT-REMOVED.txt")
                        || runtime.matcher(rel).matches()) continue;
                if (!manifest.containsKey(rel)) v.add("file lạ trong engine (không có trong bản gốc): " + rel);
            }
        }
        report("R-DEV-1 engine gốc phải giữ nguyên", v);
    }

    /** R-DEV-2: chỉ hai lớp cổng (ClaudeService, ClaudeCli) được nói chuyện với Claude; PipelineService được gọi cli.run cho chế độ agent. */
    @Test
    void rDev2_claudeOnlyThroughTheGateway() throws Exception {
        List<String> v = new ArrayList<>();
        for (var e : javaFiles().entrySet()) {
            String c = code(e.getValue());
            if (!e.getKey().equals("ClaudeService.java") && c.contains("com.anthropic.client"))
                v.add(e.getKey() + ": tạo client Anthropic riêng — phải đi qua ClaudeService");
            if (!Set.of("ClaudeService.java", "PipelineService.java").contains(e.getKey()) && Pattern.compile("\\bcli\\.run\\(").matcher(c).find())
                v.add(e.getKey() + ": gọi ClaudeCli.run trực tiếp — phải đi qua ClaudeService.text");
            if (!e.getKey().equals("ClaudeCli.java") && Pattern.compile("\"claude\\.(exe|cmd)\"|ProcessBuilder\\([^)]*\"claude\"").matcher(c).find())
                v.add(e.getKey() + ": tự chạy claude.exe — phải đi qua ClaudeCli");
        }
        report("R-DEV-2 gọi Claude qua cổng chung", v);
    }

    /** R-DEV-3: tác vụ nền chỉ qua JobRegistry (để có Dừng, log, sổ chi phí); luồng phụ chỉ ở các lớp hạ tầng được liệt kê. */
    @Test
    void rDev3_backgroundWorkOnlyThroughJobRegistry() throws Exception {
        Set<String> allowed = Set.of("JobRegistry.java", "PipelineService.java", "ClaudeCli.java", "AgentTools.java");
        List<String> v = new ArrayList<>();
        for (var e : javaFiles().entrySet()) {
            if (allowed.contains(e.getKey())) continue;
            String c = code(e.getValue());
            Matcher m = Pattern.compile("new Thread\\(|Executors\\.|CompletableFuture\\.(run|supply)Async").matcher(c);
            while (m.find()) v.add(e.getKey() + ":" + lineOf(c, m.start()) + ": tạo luồng riêng — dùng jobs.start(...)");
        }
        report("R-DEV-3 tác vụ nền qua JobRegistry", v);
    }

    /** R-DEV-12 (18/12/2026): luồng Seedance (888API + Happywan) tách riêng — PipelineService chỉ rẽ nhánh sang SeedanceRun, không chứa vòng chạy engine Seedance; SeedanceRun không đụng engine Omni. */
    @Test
    void rDev12_seedanceIsItsOwnFlow() throws Exception {
        Map<String, String> f = javaFiles();
        List<String> v = new ArrayList<>();
        String ps = code(f.get("PipelineService.java"));
        if (!ps.contains("new SeedanceRun(this).run(")) v.add("PipelineService phải rẽ nhánh Seedance sang SeedanceRun.run");
        for (String bad : List.of("production_preset.mjs", "export_reference_xlsx.py", "export_video_xlsx.py", "Seedance.prepare(", "Seedance.deliver("))
            if (ps.contains(bad)) v.add("PipelineService có code của luồng Seedance (" + bad + ") — chuyển sang SeedanceRun.java");
        String sr = f.get("SeedanceRun.java") == null ? "" : code(f.get("SeedanceRun.java"));
        if (sr.isEmpty()) v.add("thiếu SeedanceRun.java");
        for (String bad : List.of("Engines.omni(", "omni-flash-b", "Steps.OMNI"))
            if (sr.contains(bad)) v.add("SeedanceRun dùng phần của Omni (" + bad + ") — hai luồng không dùng chung");
        report("R-DEV-12 luồng Seedance riêng", v);
    }

    /** R-DEV-4: không gắn cứng đường dẫn máy build (app phải chạy được khi giải nén ở máy khác). */
    @Test
    void rDev4_noMachinePaths() throws Exception {
        Pattern p = Pattern.compile("(?i)[\"'`][^\"'`]*(D:[/\\\\]{1,2}Dev|C:[/\\\\]{1,2}Users)");
        List<String> v = new ArrayList<>();
        for (var e : javaFiles().entrySet()) {
            String c = code(e.getValue());
            Matcher m = p.matcher(c);
            while (m.find()) v.add(e.getKey() + ":" + lineOf(c, m.start()));
        }
        for (var e : webFiles().entrySet()) {
            String c = code(e.getValue());
            Matcher m = p.matcher(c);
            while (m.find()) v.add("frontend/src/" + e.getKey() + ":" + lineOf(c, m.start()));
        }
        report("R-DEV-4 không đường dẫn gắn cứng (dùng Paths2 / Cài đặt)", v);
    }

    /** R-DEV-5: phiên Claude Code của app không dùng auto-memory; R-DEV-6: chạm hạn mức gói → TẠM DỪNG (không coi là lỗi). */
    @Test
    void rDev5and6_cliHygiene() throws Exception {
        Map<String, String> f = javaFiles();
        List<String> v = new ArrayList<>();
        if (!code(f.get("ClaudeCli.java")).contains("CLAUDE_CODE_DISABLE_AUTO_MEMORY"))
            v.add("R-DEV-5 ClaudeCli phải đặt CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 cho mọi tiến trình claude");
        if (!code(f.get("JobRegistry.java")).contains("RateLimitPause"))
            v.add("R-DEV-6 JobRegistry phải chuyển RateLimitPause thành PAUSED");
        if (!code(f.get("PipelineService.java")).contains("RateLimitPause"))
            v.add("R-DEV-6 PLANS song song phải dừng cả đợt khi chạm hạn mức (RateLimitPause)");
        report("R-DEV-5/6", v);
    }

    /** R-DEV-7: giao diện chỉ gọi server qua api.js (một chỗ xử lý lỗi, timeout). */
    @Test
    void rDev7_frontendUsesApiModule() throws Exception {
        List<String> v = new ArrayList<>();
        for (var e : webFiles().entrySet()) {
            if (e.getKey().equals("api.js") || e.getKey().equals("main.js")) continue;
            String c = code(e.getValue());
            if (c.contains("from 'axios'") || Pattern.compile("\\bfetch\\(").matcher(c).find())
                v.add("frontend/src/" + e.getKey() + ": gọi HTTP trực tiếp — dùng import api from '../api'");
            if (Pattern.compile("localhost:80\\d\\d|127\\.0\\.0\\.1:80\\d\\d").matcher(c).find())
                v.add("frontend/src/" + e.getKey() + ": gắn cứng cổng server");
        }
        report("R-DEV-7 giao diện gọi API qua api.js", v);
    }

    // ================================================================== R-BIZ — Kinh doanh

    /** R-BIZ-1: chi phí chỉ được cộng ở Job.addUsage (ghi ngay vào sổ cost-ledger.jsonl) — không cộng tay ở chỗ khác. */
    @Test
    void rBiz1_costOnlyThroughLedger() throws Exception {
        List<String> v = new ArrayList<>();
        for (var e : javaFiles().entrySet()) {
            String c = code(e.getValue());
            if (!e.getKey().equals("Job.java") && Pattern.compile("\\.cost\\s*[+\\-]?=[^=]|\\.totalCost\\b").matcher(c).find())
                v.add(e.getKey() + ": tự cộng/ghi chi phí — chỉ Job.addUsage được làm việc này");
            if (!Set.of("Job.java", "ClaudeService.java", "ClaudeCli.java").contains(e.getKey()) && c.contains(".addUsage("))
                v.add(e.getKey() + ": gọi addUsage — chỉ cổng Claude ghi token");
        }
        report("R-BIZ-1 chi phí chỉ qua sổ", v);
    }

    /** R-BIZ-2: mọi lượt gọi Claude mang khóa bước trong Steps, và mọi khóa đều chọn được model trong Cài đặt. */
    @Test
    void rBiz2_everyCallHasARoutableStep() throws Exception {
        List<String> v = new ArrayList<>();
        for (var e : javaFiles().entrySet()) {
            if (CLAUDE_INFRA.contains(e.getKey())) continue;
            String c = code(e.getValue());
            Matcher m = Pattern.compile("\\bclaude\\.text\\(").matcher(c);
            while (m.find()) {
                int end = c.indexOf(");", m.end());
                String stmt = c.substring(m.start(), end < 0 ? c.length() : end);
                if (!stmt.contains("Steps.") && !Pattern.compile(",\\s*step\\s*,").matcher(stmt).find())
                    v.add(e.getKey() + ":" + lineOf(c, m.start()) + ": claude.text không truyền khóa Steps.*");
            }
        }
        String settings = Files.readString(WEB.resolve("components/SettingsDialog.vue"), StandardCharsets.UTF_8);
        Set<String> keys = new LinkedHashSet<>();
        Matcher k = Pattern.compile("key:\\s*'([A-Za-z_]+)'").matcher(settings);
        while (k.find()) keys.add(k.group(1));
        for (String s : Steps.APP) if (!keys.contains(s)) v.add("SettingsDialog.vue thiếu dòng chọn model cho bước '" + s + "'");
        for (String s : Steps.OMNI) if (!keys.contains(s)) v.add("SettingsDialog.vue thiếu dòng chọn model cho STAGE '" + s + "'");
        report("R-BIZ-2 khóa bước + chọn model theo bước", v);
    }

    /**
     * R-BIZ-3: dịch vụ gọi Claude phải có phanh chi phí: gọi checkBudget(...) trước mỗi lượt, hoặc khai rõ số lượt tối đa
     * bằng dấu `lint:bounded-calls(N)` kèm lý do (N ≤ 3).
     */
    @Test
    void rBiz3_costBrakeOnEveryClaudeService() throws Exception {
        List<String> v = new ArrayList<>();
        for (var e : javaFiles().entrySet()) {
            if (!callsClaude(e.getKey(), e.getValue())) continue;
            String src = e.getValue();
            Matcher b = Pattern.compile("lint:bounded-calls\\((\\d+)\\)").matcher(src);
            boolean bounded = b.find() && Integer.parseInt(b.group(1)) <= 3;
            if (!code(src).contains("checkBudget(") && !bounded)
                v.add(e.getKey() + ": gọi Claude mà không có checkBudget(...) hoặc dấu lint:bounded-calls(N≤3)");
        }
        report("R-BIZ-3 phanh chi phí", v);
    }

    /** R-BIZ-4: lần chạy Omni đầu tiên phải qua bước xác nhận dự báo khối lượng / chi phí. */
    @Test
    void rBiz4_omniNeedsForecastConfirmation() throws Exception {
        String api = code(javaFiles().get("ApiController.java"));
        int i = api.indexOf("public Map<String, Object> runOmni(");
        String body = i < 0 ? "" : api.substring(i, api.indexOf("\n    }\n", i));
        assertTrue(body.contains("acceptForecast") && body.contains("throw new IllegalArgumentException"),
                "R-BIZ-4: ApiController.runOmni phải từ chối lần chạy đầu khi chưa có acceptForecast=true");
    }

    // ================================================================== R-DIR — Đạo diễn

    /** R-DIR-1: quy chế làm video — mọi dịch vụ gọi Claude phải nạp rules.block(...) (bộ quy chuẩn nội dung của dự án). */
    @Test
    void rDir1_contentRulesInEveryClaudeService() throws Exception {
        List<String> v = new ArrayList<>();
        for (var e : javaFiles().entrySet())
            if (callsClaude(e.getKey(), e.getValue()) && !code(e.getValue()).contains("rules.block("))
                v.add(e.getKey() + ": gọi Claude mà không nạp rules.block(p.ruleIds)");
        report("R-DIR-1 quy chế làm video ở mọi bước", v);
    }

    /**
     * R-DIR-2 (31/12/2026, bộ viết MICRO_DRAMA): khâu viết là runner của sếp — app không tự gọi Claude để viết hay chấm kịch bản
     * (người kiểm độc lập, người đọc mới là của runner), và chạy đúng `tools/run.py` của gói.
     */
    @Test
    void rDir2_writingIsTheOwnersRunner() throws Exception {
        Map<String, String> f = javaFiles();
        List<String> v = new ArrayList<>();
        for (String n : List.of("WriterPipelineService.java", "MicroDramaWriter.java"))
            if (callsClaude(n, f.get(n))) v.add(n + ": khâu viết không gọi Claude trực tiếp — runner tools/run.py của sếp làm mọi bước");
        if (!code(f.get("MicroDramaWriter.java")).contains("\"tools/run.py\"")) v.add("MicroDramaWriter phải chạy tools/run.py của gói");
        report("R-DIR-2 khâu viết = runner của sếp", v);
    }

    /** R-DIR-3: không thêm luật nhịp cố định vào khâu viết (hook / nhịp chỉ ở lớp phát hành EpisodeMetaService). */
    @Test
    void rDir3_noExtraRulesInTheWritingStep() throws Exception {
        String w = code(javaFiles().get("WriterPipelineService.java")) + code(javaFiles().get("MicroDramaWriter.java"));
        List<String> v = new ArrayList<>();
        Matcher m = Pattern.compile("(?i)(\\b3\\s*(giây|seconds?|s)\\b|hook\\s*3\\s*s|first three seconds|cliffhanger (required|bắt buộc))").matcher(w);
        while (m.find()) v.add("WriterPipelineService:" + lineOf(w, m.start()) + ": luật nhịp cố định \"" + m.group() + "\" trong khâu viết");
        report("R-DIR-3 không thêm luật vào khâu viết", v);
    }

    /** R-DIR-4: draft-1 là bản đóng băng — ngoài WriterPipelineService.freeze không chỗ nào được ghi / xóa / chuyển nó. */
    @Test
    void rDir4_draft1IsFrozen() throws Exception {
        List<String> v = new ArrayList<>();
        for (var e : javaFiles().entrySet()) {
            if (e.getKey().equals("WriterPipelineService.java")) continue;
            String c = code(e.getValue());
            String[] lines = c.split("\n", -1);
            for (int i = 0; i < lines.length; i++)
                if (lines[i].contains("draft-1") && Pattern.compile("write|Files\\.(copy|move|delete)|\\.delete\\(").matcher(lines[i]).find())
                    v.add(e.getKey() + ":" + (i + 1) + ": ghi vào draft-1");
        }
        report("R-DIR-4 draft-1 bất biến", v);
    }

    /** R-DIR-5: nội dung phát hành trích từ kịch bản phải đúng nguyên văn (không để model bịa khoảnh khắc không có trong phim). */
    @Test
    void rDir5_releaseQuotesAreVerbatim() throws Exception {
        String m = code(javaFiles().get("EpisodeMetaService.java"));
        assertTrue(m.contains("!text.contains(th)"), "R-DIR-5: EpisodeMetaService phải bỏ thumbnail không trích đúng nguyên văn kịch bản");
    }

    /** R-DIR-6: luật máy quay / cut / dàn cảnh (bộ OMNI_ONLY) chỉ vào bước Omni, không vào khâu viết; dự án mới không tick sẵn bộ đó. */
    @Test
    void rDir6_cameraRulesStayOutOfWriting() throws Exception {
        String r = code(javaFiles().get("RulesStore.java"));
        assertTrue(r.contains("OMNI_ONLY = java.util.Set.of(\"technique-i2v-space-lock\")") && r.contains("if (!omni && OMNI_ONLY.contains(r.id)) continue;")
                && r.contains("return build(ids, false);") && r.contains("return build(all, true);"),
                "R-DIR-6: RulesStore.block() (khâu viết) phải bỏ bộ OMNI_ONLY, chỉ omniBlock() mới nạp");
        assertFalse(code(javaFiles().get("Project.java")).contains("\"technique-i2v-space-lock\""), "R-DIR-6: ruleIds mặc định của dự án không được có bộ luật máy quay");
    }

    /** R-DIR-7: chọn góc máy theo cơ chế gốc của engine (setups / purpose / closest, không bảng, không chỉ tiêu); kiến thức đạo diễn được nạp đúng chỗ. */
    @Test
    void rDir7_directingUsesTheEngineMechanism() throws Exception {
        Path e = ROOT.resolve("engines/omni-flash-b");
        String sk = "production/seedance/shuohao-skills/skills/seedance-production/";
        assertFalse(Files.exists(e.resolve("production-template/source/camera-grammar.json")), "R-DIR-7: không ghim bảng góc máy (engine gốc chọn góc bằng setups + purpose + closest)");
        assertTrue(Files.readString(e.resolve(sk + "references/author-brief.template.md")).contains("director-craft.md"), "R-DIR-7: brief phải bắt đọc director-craft.md");
        assertTrue(Files.readString(e.resolve("run-pipeline.mjs")).contains("director-craft.md"), "R-DIR-7: STAGING phải trỏ director-craft.md");
        String craft = Files.readString(e.resolve(sk + "references/director-craft.md"));
        assertTrue(craft.contains("closest") && craft.contains("setups") && !craft.contains("shotType"), "R-DIR-7: director-craft.md dùng trường gốc của engine, không có shotType");
        assertTrue(code(javaFiles().get("PipelineService.java")).contains("director-craft.md"), "R-DIR-7: worker PLANS phải được dặn đọc director-craft.md");
    }

    /** R-DEV-8: ngữ cảnh agent & prompt hệ thống gọn, đúng ngân sách, đồng bộ STAGE và không trỏ tài liệu đã xóa. */
    @Test
    void rDev8_agentContextStayLeanAndSynced() throws Exception {
        Path e = ROOT.resolve("engines/omni-flash-b");
        String sk = "production/seedance/shuohao-skills/skills/seedance-production/";
        List<String> v = new ArrayList<>();
        Map<String, Integer> budgets = Map.of(
                "CLAUDE.md", 6500,
                sk + "SKILL.md", 6500,
                sk + "references/performance.md", 10000,
                sk + "references/contract.md", 14000,
                sk + "references/author-brief.template.md", 13000,
                sk + "references/director-craft.md", 7500,
                sk + "references/set-dressing.md", 2800,
                sk + "references/sensitive-scenes.md", 4500);
        for (var b : budgets.entrySet()) {
            Path p = e.resolve(b.getKey());
            if (!Files.isRegularFile(p)) { v.add("thiếu file: " + b.getKey()); continue; }
            long len = Files.size(p);
            if (len > b.getValue()) v.add(b.getKey() + " vượt ngân sách (" + len + " > " + b.getValue() + " bytes)");
        }
        String claudeMd = Files.readString(e.resolve("CLAUDE.md"), StandardCharsets.UTF_8);
        for (String st : Steps.OMNI) {
            if (!claudeMd.contains("`" + st + "`")) v.add("CLAUDE.md thiếu STAGE " + st);
        }
        if (RulesStore.CRAFT.length() > 4500) v.add("RulesStore.CRAFT quá dài: " + RulesStore.CRAFT.length());
        if (RulesStore.CRAFT_OMNI.length() > 1500) v.add("RulesStore.CRAFT_OMNI quá dài: " + RulesStore.CRAFT_OMNI.length());
        if (Acting.PROFILE_RULES.length() > 1500) v.add("Acting.PROFILE_RULES quá dài: " + Acting.PROFILE_RULES.length());
        if (code(javaFiles().get("PipelineService.java")).contains("performance-direction.md"))
            v.add("PipelineService.java vẫn nhắc file đã xóa performance-direction.md");
        report("R-DEV-8 ngữ cảnh agent gọn & đồng bộ", v);
    }

    /**
     * R-DEV-9: mọi sửa đổi engine (PATCH-DAO-DIEN.sha256 + PATCH-CONTEXT-REMOVED.txt) nằm trong docs/patches/engine-tong-hop.patch,
     * và patch được sinh lại sau lần đổi engine gần nhất — sếp gửi engine mới thì áp lại một file là đủ, không mất bản vá nào.
     */
    @Test
    void rDev9_everyEngineChangeIsInTheCumulativePatch() throws Exception {
        Path engines = ROOT.resolve("engines");
        Path patch = ROOT.resolve("docs/patches/engine-tong-hop.patch");
        Path stampFile = ROOT.resolve("docs/patches/engine-tong-hop.stamp");
        List<String> v = new ArrayList<>();
        if (!Files.isRegularFile(patch) || !Files.isRegularFile(stampFile)) {
            report("R-DEV-9 patch tổng hợp engine", List.of("thiếu docs/patches/engine-tong-hop.patch/.stamp — chạy tools\\node\\node.exe docs\\patches\\make-engine-patch.mjs"));
            return;
        }
        String dao = Files.readString(engines.resolve("PATCH-DAO-DIEN.sha256"), StandardCharsets.UTF_8).replace("\r\n", "\n").strip();
        String rem = Files.readString(engines.resolve("PATCH-CONTEXT-REMOVED.txt"), StandardCharsets.UTF_8).replace("\r\n", "\n").strip();
        String want = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest((dao + "\n--\n" + rem).getBytes(StandardCharsets.UTF_8)));
        if (!Files.readString(stampFile, StandardCharsets.UTF_8).strip().equals(want))
            v.add("engine đã đổi (PATCH-DAO-DIEN.sha256 / PATCH-CONTEXT-REMOVED.txt) sau lần sinh patch — chạy lại docs/patches/make-engine-patch.mjs");
        String p = Files.readString(patch, StandardCharsets.UTF_8).replace("\r\n", "\n");
        for (String l : dao.split("\n")) {
            if (l.isBlank()) continue;
            String rel = l.substring(l.indexOf("  ") + 2);
            if (!p.contains("\n+++ b/engines/" + rel + "\n")) v.add("patch tổng hợp thiếu file sửa/thêm: " + rel);
        }
        for (String rel : rem.split("\n")) {
            if (!rel.isBlank() && !p.contains("\n--- a/engines/" + rel.strip() + "\n")) v.add("patch tổng hợp thiếu file xóa: " + rel.strip());
        }
        report("R-DEV-9 patch tổng hợp engine", v);
    }

    /**
     * R-DEV-10: PAM Studio chạy song song được với Script-Studio-2 (cổng 8096, thư mục giao "KB …" / "KET QUA - …"):
     * cổng riêng và đồng bộ ở mọi nơi, /api/ping trả mã app để không mở nhầm cửa sổ vào app khác, tên thư mục giao mặc định riêng.
     */
    @Test
    void rDev10_runsSideBySideWithScriptStudio2() throws Exception {
        final int scriptStudio2Port = 8096;
        List<String> v = new ArrayList<>();
        Map<String, String> java = javaFiles();
        String props = Files.readString(ROOT.resolve("backend/src/main/resources/application.properties"), StandardCharsets.UTF_8);
        Matcher pm = Pattern.compile("(?m)^server\\.port=(\\d+)\\s*$").matcher(props);
        int port = pm.find() ? Integer.parseInt(pm.group(1)) : -1;
        if (port < 0) v.add("application.properties thiếu server.port");
        if (port == scriptStudio2Port) v.add("server.port trùng cổng Script-Studio-2 (" + scriptStudio2Port + ")");
        if (port != ScriptStudioApplication.PORT) v.add("ScriptStudioApplication.PORT (" + ScriptStudioApplication.PORT + ") khác server.port (" + port + ")");
        String vite = Files.readString(ROOT.resolve("frontend/vite.config.js"), StandardCharsets.UTF_8);
        if (!vite.contains("127.0.0.1:" + port + "'")) v.add("frontend/vite.config.js proxy không trỏ cổng " + port);
        String app = code(java.get("ScriptStudioApplication.java"));
        if (!app.contains("isPamRunning()")) v.add("ScriptStudioApplication mở cửa sổ khi cổng bận mà không kiểm mã app (isPamRunning)");
        if (!code(java.get("ApiController.java")).contains("\"app\", ScriptStudioApplication.APP_ID")) v.add("/api/ping không trả mã app");
        String proj = code(java.get("Project.java"));
        if (proj.contains("\"KB \"") || proj.contains("\"KET QUA - \"")) v.add("Project.deliverDest dùng tên thư mục giao của Script-Studio-2 (\"KB …\" / \"KET QUA - …\")");
        report("R-DEV-10 chạy song song với Script-Studio-2", v);
    }

    /**
     * R-DIR-8 KHÓA THOẠI (08/12/2026): câu thoại giao đi đúng nguyên văn kịch bản, mọi chế độ. deliver() kiểm DialogueLock (mode deliver) TRƯỚC khi chép
     * 6 file và dừng khi sai; vòng pipeline kiểm bản sao sau mỗi lượt Claude; lời dặn DIALOGUE LOCK bật ở mọi chế độ. Phần chạy thật: DialogueLockTest.
     */
    @Test
    void rDir8_dialogueIsLockedToTheScript() throws Exception {
        String ps = code(javaFiles().get("PipelineService.java"));
        List<String> v = new ArrayList<>();
        int d = ps.indexOf("private void deliver(");
        String body = d >= 0 ? ps.substring(d) : "";
        int lock = body.indexOf("DialogueLock.scan(root, p.film, true");
        int copy = body.indexOf("for (String f : SIX)");
        if (lock < 0 || copy < lock) v.add("deliver() phải chạy DialogueLock.scan(..., true, ...) TRƯỚC khi chép 6 file");
        else if (!body.substring(lock, copy).contains("throw new IllegalStateException")) v.add("khóa thoại không đạt thì deliver() phải dừng, không giao");
        if (!ps.contains("DialogueLock.scan(root, p.film, false")) v.add("vòng pipeline phải kiểm bản sao kịch bản sau mỗi lượt Claude");
        if (!ps.contains("boolean keepDialogue = true;")) v.add("lời dặn DIALOGUE LOCK phải bật ở mọi chế độ (keepDialogue = true)");
        report("R-DIR-8 khóa thoại", v);
    }

    /** R-DEV-13: Claude trong engine chỉ chạy đúng các script kiểm, chỉ ghi vào phần việc của mình; cả hai cách gọi dùng chung AgentRules. */
    @Test
    void rDev13_claudeRunsOnlyTheCheckingScripts() throws Exception {
        List<String> v = new ArrayList<>();
        javaFiles().forEach((name, text) -> {
            if (!name.equals("AgentRules.java") && code(text).contains("Bash(node")) v.add(name + ": quyền lệnh node đặt ngoài AgentRules");
            if (Pattern.compile("Bash\\((node|python|npx|npm|cmd|powershell|git|\\*)?:\\*\\)").matcher(code(text).replaceAll("Bash\\(node (-e|-p|--eval|--print):\\*\\)", "")).find())
                v.add(name + ": cho chạy cả một trình thông dịch");
        });
        if (!code(javaFiles().get("PipelineService.java")).contains("rules.allowed()")) v.add("PipelineService không dùng AgentRules");
        if (!code(javaFiles().get("AgentTools.java")).contains("rules.mayRun(")) v.add("AgentTools (API key) không dùng AgentRules");
        report("R-DEV-13 Claude chỉ chạy script kiểm", v);
    }
}
