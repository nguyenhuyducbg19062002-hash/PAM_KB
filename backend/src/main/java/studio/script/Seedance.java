package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Nhánh Seedance (13/12/2026, yêu cầu của sếp): engine engines/seedance25 = gói Seedance25-Pipeline v6 "director/1" của sếp (24/12/2026;
 * config/routes.json lấy của gói Happywan nên có cả 888api-30img — 30 s, 30 ảnh, không trần ký tự — và happywan-45s — 45 s, 50 ảnh,
 * 36 s thoại, prompt ≤ 18.000 ký tự; tối đa 4 cảnh / clip, clip nối qua tập). Lớp này chỉ làm phần code (không gọi Claude, không tạo luồng): chuẩn bị đầu vào, đọc PENDING.md,
 * đồng bộ ảnh, chép bộ giao. Vòng Claude nằm ở SeedanceRun.run (luật R-DEV-2/3).
 */
public final class Seedance {
    private Seedance() {}

    private static final ObjectMapper JSON = new ObjectMapper();

    /**
     * Dòng báo sau khi xuất Excel (quy tắc ảnh đạo cụ v5, engine seedance25 14/12/2026): phim object_state chỉ làm ảnh món reference_required,
     * món khác prompt video tả bằng chữ. Rỗng khi chưa có references/references.json.
     */
    static String propImageSummary(Path filmDir) {
        try {
            Path f = filmDir.resolve("references").resolve("references.json");
            if (!Files.isRegularFile(f)) return "";
            int all = 0, img = 0;
            for (JsonNode p : JSON.readTree(f.toFile()).path("props")) {
                all++;
                if ("reference_required".equals(p.path("reference_class").asText("reference_required"))) img++;
            }
            return "Ảnh đạo cụ (quy tắc v5): " + img + " món có ảnh / " + all + " đồ vật trong references.json (" + (all - img) + " món prompt video tả bằng chữ).";
        } catch (Exception e) {
            return "";
        }
    }

    /** nhánh video của dự án */
    public static final String OMNI = "OMNI", S888 = "SEEDANCE_888", HAPPYWAN = "SEEDANCE_HAPPYWAN";
    public static final List<String> ENGINES = List.of(OMNI, S888, HAPPYWAN);

    public static boolean is(Project p) { return p != null && (S888.equals(p.videoEngine) || HAPPYWAN.equals(p.videoEngine)); }

    /** route của engine theo nhánh */
    public static String route(Project p) { return HAPPYWAN.equals(p.videoEngine) ? "happywan-45s" : "888api-30img"; }

    /** thời lượng tối đa của một clip theo nhánh (giây) */
    public static int maxSeconds(String engine) { return HAPPYWAN.equals(engine) ? 45 : S888.equals(engine) ? 30 : 15; }

    /** các mức thời lượng cho chọn: Omni 10–15, 888API 20/25/30, Happywan 30/35/40/45 */
    public static List<Integer> choices(String engine) {
        return switch (engine == null ? OMNI : engine) {
            case S888 -> List.of(20, 25, 30);
            case HAPPYWAN -> List.of(30, 35, 40, 45);
            default -> List.of(10, 11, 12, 13, 14, 15);
        };
    }

    public static int clipSeconds(Project p) {
        int max = maxSeconds(p.videoEngine);
        return p.clipSeconds <= 0 || p.clipSeconds > max ? max : p.clipSeconds;
    }

    public static String label(String engine) {
        return switch (engine == null ? OMNI : engine) {
            case S888 -> "Seedance 888API (30 ảnh, tối đa 30 s)";
            case HAPPYWAN -> "Seedance Happywan (50 ảnh, tối đa 45 s)";
            default -> "Omni Nhánh B (tối đa 15 s)";
        };
    }

    public static boolean engineOk(Path root) {
        return root != null && Files.isRegularFile(root.resolve("src").resolve("cli.mjs")) && Files.isRegularFile(root.resolve("config").resolve("routes.json"));
    }

    public static Path filmDir(Path root, String slug) { return root.resolve("films").resolve(slug); }

    /** tên phim trong engine: chữ thường, gạch nối, kèm mã dự án để không trùng */
    public static String slug(Project p, Path root) {
        String base = KbSource.norm(p.name == null ? "phim" : p.name).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        if (base.isEmpty()) base = "phim";
        if (base.length() > 40) base = base.substring(0, 40).replaceAll("-+$", "");
        String id = p.id == null ? "" : p.id.replaceAll("[^A-Za-z0-9]", "").toLowerCase(Locale.ROOT);
        String s = base + (id.isEmpty() ? "" : "-" + id.substring(0, Math.min(6, id.length())));
        String out = s;
        for (int i = 2; Files.exists(filmDir(root, out)); i++) out = s + "-" + i;
        return out;
    }

    public record Prepared(Path script, Path characters, SeedanceScript.Result conv) {}

    /** kịch bản của dự án (định dạng Omni) → bản Seedance trong data/projects/<id>/seedance/ (bản gốc không đổi) */
    public static Prepared prepare(Path projectDir, Path script, Path chars) throws Exception {
        Path dir = projectDir.resolve("seedance");
        Files.createDirectories(dir);
        SeedanceScript.Result r = SeedanceScript.convert(Files.readString(script, StandardCharsets.UTF_8));
        Path s = dir.resolve("final script.md"), c = dir.resolve("characters.md");
        Files.writeString(s, r.markdown(), StandardCharsets.UTF_8);
        Files.copy(chars, c, StandardCopyOption.REPLACE_EXISTING);
        return new Prepared(s, c, r);
    }

    /**
     * Kiểm đầu vào bằng bộ đọc của Seedance (không tốn token): chuyển định dạng → init + overview vào thư mục tạm → so thoại nguyên văn.
     * Không tạo phim trong engine.
     */
    public static Map<String, Object> check(Path projectDir, Path script, Path chars, Path root, String node) throws Exception {
        Prepared pr = prepare(projectDir, script, chars);
        Path tmp = Files.createTempDirectory("seedance-check-");
        Path film = tmp.resolve("film");
        StringBuilder out = new StringBuilder();
        boolean ok;
        try {
            AgentTools.ProcResult r = AgentTools.exec(List.of(node, "src/cli.mjs", "init", film.toString(), "--script", pr.script().toString(),
                    "--characters", pr.characters().toString(), "--title", "check"), root, null, 3);
            out.append(r.out().strip()).append('\n');
            ok = r.code() == 0 && !r.out().isBlank();
            if (r.code() == 0 && r.out().isBlank()) out.append("Engine Seedance không chạy (không in gì) — kiểm lại đường dẫn engine trong ⚙ Cài đặt.\n");
            if (ok) {
                r = AgentTools.exec(List.of(node, "src/cli.mjs", "overview", film.toString()), root, null, 3);
                out.append(r.out().strip()).append('\n');
                ok = r.code() == 0;
                if (!ok && Files.isRegularFile(film.resolve("work/INTAKE-REPORT.md")))
                    out.append('\n').append(Files.readString(film.resolve("work/INTAKE-REPORT.md"), StandardCharsets.UTF_8));
            }
            if (ok) {
                List<String> bad = dialogueMismatch(pr.conv().cueTexts(), lineTexts(film));
                if (bad.isEmpty()) out.append("Khóa thoại: Seedance đọc đúng ").append(pr.conv().cueTexts().size()).append(" câu thoại.\n");
                else { ok = false; out.append("Khóa thoại: lệch ").append(bad.size()).append(" chỗ:\n").append(String.join("\n", bad)).append('\n'); }
            }
        } finally {
            try (var w = Files.walk(tmp)) { w.sorted(java.util.Comparator.reverseOrder()).forEach(f -> f.toFile().delete()); } catch (Exception ignored) { }
        }
        for (String w : pr.conv().warnings()) out.append("⚠ ").append(w).append('\n');
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("ok", ok);
        m.put("output", AgentTools.tail("Bản chuyển sang định dạng Seedance: " + pr.conv().episodes() + " tập · " + pr.conv().scenes() + " cảnh · "
                + pr.conv().cues() + " câu thoại (lưu ở seedance/final script.md của dự án)\n" + out, 8000));
        return m;
    }

    /** các câu thoại Seedance đọc được, theo thứ tự (work/script.json) */
    public static List<String> lineTexts(Path film) {
        List<String> out = new ArrayList<>();
        try {
            for (JsonNode sc : JSON.readTree(film.resolve("work").resolve("script.json").toFile()).path("scenes"))
                for (JsonNode b : sc.path("beats")) if ("line".equals(b.path("kind").asText())) out.add(b.path("text").asText());
        } catch (Exception ignored) {
        }
        return out;
    }

    /** so lỏng: bỏ ngoặc kép bao ngoài, thống nhất kiểu dấu nháy, gộp khoảng trắng (bộ đọc Seedance chuẩn hóa như vậy) */
    static String loose(String s) {
        String t = s == null ? "" : s.strip().replace('“', '"').replace('”', '"').replace('‘', '\'').replace('’', '\'');
        if (t.length() >= 2 && t.startsWith("\"") && t.endsWith("\"")) t = t.substring(1, t.length() - 1);
        return t.replaceAll("\\s+", " ").strip();
    }

    /** câu thoại của kịch bản dự án không có đúng nguyên văn trong bản Seedance đọc được (rỗng = khớp) */
    public static List<String> dialogueMismatch(List<String> expected, List<String> read) {
        List<String> bad = new ArrayList<>();
        int n = Math.max(expected.size(), read.size());
        for (int i = 0; i < n; i++) {
            String a = i < expected.size() ? loose(expected.get(i)) : "(thiếu)";
            String b = i < read.size() ? loose(read.get(i)) : "(thiếu)";
            if (!a.equals(b)) bad.add("#" + (i + 1) + " kịch bản: \"" + a + "\" · Seedance đọc: \"" + b + "\"");
            if (bad.size() >= 10) break;
        }
        return bad;
    }

    /** Kiến trúc engine v6: phim tạo bằng engine cũ (film.json không có "pipeline": "director/1") không chạy tiếp được. */
    public static final String PIPELINE = "director/1";

    /** film.json "pipeline" của phim ("" khi chưa có / không đọc được). */
    static String pipelineOf(Path filmDir) {
        try {
            return JSON.readTree(filmDir.resolve("film.json").toFile()).path("pipeline").asText("");
        } catch (Exception e) {
            return "";
        }
    }

    /** bước hiện tại theo PENDING.md: REFS / CONTRACTS / DIRECT (đạo diễn: rhythm.json + shots.json một lượt mỗi cảnh, v6) / FIX */
    public static String stageOf(String pending, int exit) {
        if (exit == 11) return "FIX";
        String p = pending == null ? "" : pending;
        int owed = p.indexOf("LLM files owed");
        String part = owed < 0 ? p : p.substring(owed);
        if (part.contains("references/references.json")) return "REFS";
        if (part.contains("contracts/")) return "CONTRACTS";
        if (part.contains("rhythm.json") || part.contains("shots.json")) return "DIRECT";
        return exit == 0 ? "EXPORT" : "RUN";
    }

    /** các file engine yêu cầu viết / sửa trong PENDING.md */
    public static List<String> owedFiles(String pending) {
        List<String> out = new ArrayList<>();
        // v6 ghi một lượt đạo diễn là `segments/S/rhythm.json + segments/S/shots.json` (hai file trong một cặp dấu `)
        Matcher q = Pattern.compile("`([^`]+)`").matcher(pending == null ? "" : pending);
        while (q.find()) {
            Matcher m = Pattern.compile("(?:references|contracts|segments)/[^\\s+`]+?\\.json").matcher(q.group(1));
            while (m.find()) if (!out.contains(m.group())) out.add(m.group());
        }
        return out;
    }

    /** ảnh người dùng để trong "Ảnh tham chiếu" của thư mục giao → films/<slug>/references/<ID>.png (chỉ chép ảnh mới / đổi) */
    public static int syncImages(Path deliverImages, Path filmRefs, String python, Job job) {
        if (deliverImages == null || !Files.isDirectory(deliverImages)) return 0;
        int n = 0;
        try (var walk = Files.walk(deliverImages)) {
            for (Path f : walk.filter(Files::isRegularFile).toList()) {
                String name = f.getFileName().toString();
                Matcher m = Pattern.compile("(?i)^(?:\\d+\\.\\s*)?@?(.+?)\\.(png|jpe?g|webp)$").matcher(name);
                if (!m.matches()) continue;
                String id = m.group(1).strip().toUpperCase(Locale.ROOT);
                // bước trung gian của bảng địa điểm (ảnh 3D toàn cảnh .space, góc .primary / .secondary, góc bổ sung hướng khuất
                // .look-n/e/s/w, sơ đồ vị trí máy .plan do PAM vẽ): engine đọc ở board-work/
                Matcher step = Pattern.compile("(?i)^(.+)\\.(space|primary|secondary|plan|look-[nesw])$").matcher(id);
                Path dst = step.matches() ? filmRefs.resolveSibling("board-work").resolve(step.group(1) + "." + step.group(2).toLowerCase(Locale.ROOT) + ".png")
                        : filmRefs.resolve(id + ".png");
                if (Files.exists(dst) && Files.getLastModifiedTime(dst).compareTo(Files.getLastModifiedTime(f)) >= 0) continue;
                Files.createDirectories(dst.getParent());
                if (m.group(2).equalsIgnoreCase("png")) Files.copy(f, dst, StandardCopyOption.REPLACE_EXISTING);
                else {
                    if (python == null || python.isBlank()) { job.log("error", "Ảnh " + name + ": cần Python + Pillow để đổi sang .png — bỏ qua."); continue; }
                    AgentTools.ProcResult r = AgentTools.exec(List.of(python, "-I", "-c",
                            "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],'PNG')", f.toString(), dst.toString()),
                            filmRefs, job, 2);
                    if (r.code() != 0) { job.log("error", "Không đổi được " + name + " sang .png: " + AgentTools.tail(r.out(), 300)); continue; }
                }
                n++;
            }
        } catch (Exception e) {
            job.log("error", "Không đồng bộ được ảnh tham chiếu: " + e.getMessage());
        }
        return n;
    }

    /** Phim bật "không gian 3D" (film.json "space3d": "v1"). */
    static boolean space3d(Path filmDir) {
        try {
            return "v1".equals(JSON.readTree(filmDir.resolve("film.json").toFile()).path("space3d").asText());
        } catch (Exception e) {
            return false;
        }
    }

    /** Kết quả `node src/cli.mjs camcheck`: số ảnh góc quay chưa kiểm + các ảnh trượt cần gửi Studio Tool tạo lại ({id, reason}). */
    record CamCheck(int todo, List<String[]> redo) {}

    static CamCheck camCheck(String out) {
        if (out == null) return null;
        String[] lines = out.strip().split("\\R");
        for (int i = lines.length - 1; i >= 0; i--) {
            if (!lines[i].strip().startsWith("{")) continue;
            try {
                JsonNode j = JSON.readTree(lines[i].strip());
                List<String[]> redo = new ArrayList<>();
                for (JsonNode x : j.path("redo")) redo.add(new String[] {x.path("id").asText(), x.path("reason").asText()});
                return new CamCheck(j.path("todo").asInt(), redo);
            } catch (Exception e) {
                return null;
            }
        }
        return null;
    }

    /**
     * Ảnh góc quay trượt bước kiểm (18/12/2026, docs/PHAN-TICH-ANH-GOC-QUAY): chuyển file trong "Ảnh tham chiếu" của thư mục giao vào
     * "_loi/" (Studio Tool bỏ qua _loi → mã đó thành chưa có ảnh, bấm Tạo ảnh là tạo lại), kèm file lý do. Trả số file đã chuyển.
     */
    static int sendBack(Path deliverImages, List<String[]> redo, Job job) {
        if (deliverImages == null || !Files.isDirectory(deliverImages) || redo.isEmpty()) return 0;
        int n = 0;
        try (var ls = Files.list(deliverImages)) {
            List<Path> files = ls.filter(Files::isRegularFile).toList();
            for (String[] r : redo) {
                for (Path f : files) {
                    Matcher m = Pattern.compile("(?i)^(?:\\d+\\.\\s*)?@?(.+?)\\.(png|jpe?g|webp)$").matcher(f.getFileName().toString());
                    if (!m.matches() || !m.group(1).strip().equalsIgnoreCase(r[0])) continue;
                    Path bad = deliverImages.resolve(RenderLedger.BAD_DIR);
                    Files.createDirectories(bad);
                    Files.move(f, bad.resolve(f.getFileName()), StandardCopyOption.REPLACE_EXISTING);
                    Files.writeString(bad.resolve(r[0] + ".ly-do.txt"), r[1], StandardCharsets.UTF_8);
                    n++;
                }
            }
        } catch (Exception e) {
            if (job != null) job.log("error", "Không chuyển được ảnh góc quay lỗi sang _loi: " + e.getMessage());
        }
        return n;
    }

    /**
     * Ghép bảng địa điểm (chain): board-work/&lt;ID&gt;.primary.png + .secondary.png → references/&lt;ID&gt;.png bằng tools/pack_env_board.py
     * của engine, khi bảng chưa có hoặc cũ hơn một trong hai góc (18/12/2026: trước đây bước này làm tay nên chạy tự động bị kẹt).
     */
    public static int packBoards(Path engine, Path film, String python, Job job) {
        Path work = film.resolve("board-work");
        if (python == null || python.isBlank() || !Files.isDirectory(work)) return 0;
        int n = 0;
        try (var ls = Files.list(work)) {
            for (Path prim : ls.filter(f -> f.getFileName().toString().endsWith(".primary.png")).sorted().toList()) {
                String id = prim.getFileName().toString().replaceFirst("\\.primary\\.png$", "");
                Path sec = work.resolve(id + ".secondary.png");
                Path out = film.resolve("references").resolve(id + ".png");
                if (!Files.isRegularFile(sec)) continue;
                if (Files.isRegularFile(out) && Files.getLastModifiedTime(out).compareTo(Files.getLastModifiedTime(prim)) >= 0
                        && Files.getLastModifiedTime(out).compareTo(Files.getLastModifiedTime(sec)) >= 0) continue;
                Files.createDirectories(out.getParent());
                AgentTools.ProcResult r = AgentTools.exec(List.of(python, "-I", "tools/pack_env_board.py", prim.toString(), sec.toString(), out.toString()), engine, job, 2);
                if (r.code() != 0) { job.log("error", "Không ghép được bảng địa điểm " + id + ": " + AgentTools.tail(r.out(), 400)); continue; }
                n++;
            }
        } catch (Exception e) {
            job.log("error", "Không ghép được bảng địa điểm: " + e.getMessage());
        }
        return n;
    }

    /** các dòng DECISIONS.md còn chờ chủ dự án (có chữ "open") — chỉ để báo */
    public static List<String> openDecisions(Path film) {
        List<String> out = new ArrayList<>();
        Path d = film.resolve("DECISIONS.md");
        if (!Files.isRegularFile(d)) return out;
        try {
            for (String l : Files.readAllLines(d, StandardCharsets.UTF_8))
                if (l.matches("(?i)^\\s*[-*|].*\\bopen\\b.*") && out.size() < 30) out.add(l.strip());
        } catch (Exception ignored) {
        }
        return out;
    }

    /** chép bộ giao: 2 Excel ở tầng ngoài; báo cáo, quyết định, prompt từng clip ở Tài liệu phụ/Seedance */
    public static Map<String, Object> deliver(Path film, Path dest, Path extra) throws Exception {
        Files.createDirectories(dest);
        Map<String, Object> m = new LinkedHashMap<>();
        List<String> files = new ArrayList<>();
        Path handoff = film.resolve("handoff");
        if (Files.isDirectory(handoff))
            try (var ls = Files.list(handoff)) {
                for (Path f : ls.filter(x -> x.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(".xlsx")).toList()) {
                    Files.copy(f, dest.resolve(f.getFileName()), StandardCopyOption.REPLACE_EXISTING);
                    files.add(f.getFileName().toString());
                }
            }
        Path sx = extra.resolve("Seedance");
        Files.createDirectories(sx);
        for (String rel : List.of("REPORT.md", "DECISIONS.md", "PENDING.md", "OVERVIEW.md", "work/INTAKE-REPORT.md", "work/PERFORMANCE-QC.md",
                "work/CHAIN-REVIEW.md", "work/DIRECTOR-MOVES.md", "reference-prompts/REFERENCE-PROMPTS.txt", "clips.json")) {
            Path f = film.resolve(rel);
            if (Files.isRegularFile(f)) Files.copy(f, sx.resolve(f.getFileName()), StandardCopyOption.REPLACE_EXISTING);
        }
        // prompt từng clip (chữ, không chép ảnh): export/image-en/clips/<CLIP>/prompt.txt hoặc export/image-en/<SEG>/prompt.txt
        Path exp = film.resolve("export").resolve("image-en");
        int prompts = 0;
        if (Files.isDirectory(exp)) {
            Path pd = sx.resolve("prompt-tung-clip");
            Files.createDirectories(pd);
            // đơn vị render: clip gộp (clips/A+B) thay cho các segment của nó; segment không gộp giữ prompt riêng
            java.util.Set<String> joined = new java.util.HashSet<>();
            Path clipsDir = exp.resolve("clips");
            List<Path> files2 = new ArrayList<>();
            // clips.json = danh sách clip hiện hành (clips/ có thể còn prompt cũ của lần gộp trước — tự kiểm 13/12/2026)
            JsonNode cj = Files.isRegularFile(film.resolve("clips.json")) ? JSON.readTree(film.resolve("clips.json").toFile()).path("clips") : null;
            if (cj != null && cj.isArray() && cj.size() > 0) {
                for (JsonNode c : cj) {
                    String id = c.path("clip").asText();
                    Path pf = clipsDir.resolve(id).resolve("prompt.txt");
                    if (!Files.isRegularFile(pf)) pf = exp.resolve(id).resolve("prompt.txt");
                    if (Files.isRegularFile(pf)) files2.add(pf);
                    for (JsonNode sg : c.path("segments")) joined.add(sg.asText());
                }
            } else if (Files.isDirectory(clipsDir))
                try (var ls = Files.list(clipsDir)) {
                    for (Path c : ls.filter(Files::isDirectory).toList()) {
                        if (!Files.isRegularFile(c.resolve("prompt.txt"))) continue;
                        files2.add(c.resolve("prompt.txt"));
                        for (String sg : c.getFileName().toString().split("\\+")) joined.add(sg);
                    }
                }
            if (cj == null || !cj.isArray() || cj.size() == 0) try (var ls = Files.list(exp)) {
                for (Path d : ls.filter(Files::isDirectory).toList()) {
                    String n = d.getFileName().toString();
                    if (n.equals("clips") || joined.contains(n) || !Files.isRegularFile(d.resolve("prompt.txt"))) continue;
                    files2.add(d.resolve("prompt.txt"));
                }
            }
            try (var old = Files.list(pd)) { for (Path f : old.toList()) Files.deleteIfExists(f); }
            for (Path f : files2) {
                Files.copy(f, pd.resolve(f.getParent().getFileName().toString() + ".txt"), StandardCopyOption.REPLACE_EXISTING);
                prompts++;
            }
        }
        for (String sub : List.of("Ảnh tham chiếu", "phim")) Files.createDirectories(dest.resolve(sub));
        m.put("plans", copyCameraPlans(film.resolve("board-work"), dest.resolve("Ảnh tham chiếu")));
        m.put("files", files);
        m.put("prompts", prompts);
        m.put("video", files.stream().filter(f -> f.endsWith("-video-prompts.xlsx")).findFirst().orElse(""));
        return m;
    }

    /**
     * Sơ đồ vị trí máy (space3d, 18/12/2026, theo video FB "机位示意"): engine vẽ board-work/&lt;LOC&gt;.cam-xxxxxx.plan.png bằng code
     * (không AI). Studio Tool dùng nó làm ảnh đầu vào số 4 của ảnh góc quay, nên chép sang "Ảnh tham chiếu" của thư mục giao
     * (Studio Tool nhận ảnh theo tên file = mã). Chỉ chép file mới hoặc đã đổi; giữ giờ sửa để lúc đồng bộ ngược không chép lại.
     */
    static int copyCameraPlans(Path work, Path refs) throws java.io.IOException {
        if (!Files.isDirectory(work)) return 0;
        int n = 0;
        try (var ls = Files.list(work)) {
            for (Path f : ls.filter(x -> x.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(".plan.png")).toList()) {
                Path dst = refs.resolve(f.getFileName().toString());
                if (Files.exists(dst) && Files.size(dst) == Files.size(f) && Files.getLastModifiedTime(dst).compareTo(Files.getLastModifiedTime(f)) >= 0) continue;
                Files.createDirectories(refs);
                Files.copy(f, dst, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.COPY_ATTRIBUTES);
                n++;
            }
        }
        return n;
    }
}
