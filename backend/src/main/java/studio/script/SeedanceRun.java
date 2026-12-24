package studio.script;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Luồng Seedance (888API + Happywan) của PAM Studio — tách riêng khỏi Omni (18/12/2026).
 * Mọi sửa đổi cho Seedance nằm ở đây, Seedance.java, SeedanceScript.java và engines/seedance25; PipelineService
 * chỉ có một điểm rẽ nhánh (Seedance.is(p) → new SeedanceRun(this).run). Hai nhánh 888API và Happywan dùng chung
 * code này, khác nhau chỉ ở route trong engines/seedance25/config/routes.json.
 * Gọi Claude qua PipelineService.runAgent (luật R-DEV-2), không tạo luồng phụ (R-DEV-3).
 */
final class SeedanceRun {
    private final PipelineService ps;

    SeedanceRun(PipelineService ps) { this.ps = ps; }

    /** Kịch bản đi trước (18/12/2026): brief shot plan đã mang nguyên văn beat kịch bản (film.script_first), nên kiểm độ phủ sau khi xuất
     *  chỉ còn là lưới an toàn — sửa tối đa 1 vòng (Omni vẫn 2), lần kiểm lại chỉ chấm cảnh có prompt đổi (cache theo cảnh). */
    static final int FIX_ROUNDS = 1;


    static final String SEEDANCE_RULES = """
            SCRIPT FIDELITY (PAM Studio, checked after export): the direction brief of each scene lists its script beats — write rhythm and shots from them. Every action beat of the script must be played in the shot plan of the segment that \
            owns that beat — who does what, to whom, with what: entrances, exits, hand-overs, kisses, touches, props handled. Never reduce an event \
            the script shows happening to an opening state, a look or a later result. Words the script puts on a phone / screen / paper / sign \
            (SUPER, TEXT, ON SCREEN, messages, emails) appear word for word in quotes. Acting follows the script's parenthetical for that line \
            (add detail, never contradict it). Do not invent events the script does not have.
            """;

    private static String seedanceSystem(String claudeMd, boolean cli, String slug) {
        return (cli ? "You are operating Seedance25-Pipeline for \"PAM Studio\", a desktop app that launches you through Claude Code (print mode, no human at the keyboard). "
                : "You are operating Seedance25-Pipeline from inside \"PAM Studio\" (no human at the keyboard). ")
                + "The app runs `node src/cli.mjs run films/" + slug + "` itself; on exit 10 or 11 it hands you films/" + slug + "/PENDING.md.\n"
                + "Ground rules:\n"
                + "- Write or fix ONLY the files PENDING.md lists, inside films/" + slug + "/: references/references.json, "
                + "contracts/*.json, segments/*/rhythm.json + shots.json, review-confirmations.json (and script-errata.json never). Read each file's brief in films/" + slug + "/briefs/ first, "
                + "and the handbook it names (knowledge/CONTRACT.md for a Scene Contract, knowledge/DIRECTOR.md for a direction pass; knowledge/SCENES.md only where the brief sends you).\n"
                + "- STALE: when the run names a stale direction, rewrite what no longer holds; if all of it still holds you may run "
                + "`node src/cli.mjs run films/" + slug + " --accept <SEG> --reason \"<why>\"` for that segment by name.\n"
                + "- Never edit input/, state.json, clips.json, DECISIONS.md, film.json, export/, handoff/ or any code. Never use --accept all.\n"
                + "- You may run `node src/cli.mjs run films/" + slug + "` to check your work (no network, no cost). Never render, never call a paid API.\n"
                + "- Open decisions: close them by policy where CLAUDE.md allows (object_state film); otherwise leave status \"open\". Never set chosen_by \"owner\".\n"
                + "- Do not ask the user. End with a short Vietnamese summary of what you wrote and the decisions taken.\n"
                + "- DIALOGUE LOCK: never change, shorten or paraphrase any spoken line; quote it exactly as the script has it.\n"
                + "- JSON: never write null for a field. A field that does not apply is left out (or uses its basis kind NOT_REQUIRED / UNKNOWN); "
                + "the validators read objects and arrays directly and crash on null.\n\n"
                + SEEDANCE_RULES + "\n===== CLAUDE.md (Seedance25-Pipeline) =====\n" + claudeMd;
    }

    /** Một phim Seedance: tạo phim (init → overview → preset), lặp run ↔ Claude tới exit 0, xuất 2 Excel, kiểm thoại + độ phủ, giao. */
    void run(Job job, Project p, boolean fresh) throws Exception {
        Settings s = ps.settings.get();
        Path root = Engines.seedance(s);
        if (!Seedance.engineOk(root)) throw new IllegalStateException("Không thấy engine Seedance ở " + root + " (src/cli.mjs).");
        String node = PipelineService.findNode();
        String python = Env.python();
        if (fresh) { p.film = ""; p.deliveredTo = ""; p.omniStage = ""; ps.store.save(p); }
        Path script = ps.store.inputDir(p.id).resolve(ProjectStore.SCRIPT);
        Path chars = ps.store.inputDir(p.id).resolve(ProjectStore.CHARACTERS);
        if (p.film.isBlank() && (!Files.exists(script) || !Files.exists(chars) || Files.size(script) < 50 || Files.size(chars) < 20))
            throw new IllegalStateException("Chưa có kịch bản hoặc danh sách nhân vật trong input/ của dự án. Duyệt kịch bản Writer (cầu nối) hoặc dán kịch bản có sẵn trước.");
        if (ps.rules.block(p.rules()).isBlank()) throw new IllegalStateException("Chưa chọn bộ quy chuẩn nội dung nào — quy chế làm video bắt buộc ở mọi bước.");
        String route = Seedance.route(p);
        int sec = Seedance.clipSeconds(p);
        job.log("stage", "▶ Nhánh " + Seedance.label(p.videoEngine) + " (engine v6 director/1) · clip tối đa " + sec + " s · tối đa 4 cảnh / clip, nối qua tập, "
                + ("happywan-45s".equals(route) ? "prompt ≤ 18.000 ký tự, ≤ 36 s thoại / clip" : "không trần ký tự prompt"));

        if (p.film.isBlank()) {
            job.stage = "Seedance: chuẩn bị kịch bản";
            Seedance.Prepared pr = Seedance.prepare(ps.store.dir(p.id), script, chars);
            for (String w : pr.conv().warnings()) job.log("error", "⚠ Chuyển định dạng: " + w);
            String slug = Seedance.slug(p, root);
            String film = "films/" + slug;
            AgentTools.ProcResult r = AgentTools.exec(List.of(node, "src/cli.mjs", "init", film, "--script", pr.script().toString(),
                    "--characters", pr.characters().toString(), "--title", p.name == null ? slug : p.name), root, job, 5);
            job.log("pipeline", AgentTools.tail(r.out(), 3000));
            if (r.code() != 0 || r.out().isBlank()) throw new IllegalStateException("Seedance init lỗi (exit " + r.code() + "): " + (r.out().isBlank() ? "engine không in gì — đường dẫn engine có junction/ổ ảo?" : AgentTools.tail(r.out(), 800)));
            p.film = slug;
            p.omniStage = "INTAKE";
            ps.store.save(p);
            r = AgentTools.exec(List.of(node, "src/cli.mjs", "overview", film), root, job, 5);
            job.log("pipeline", AgentTools.tail(r.out(), 3000));
            Path fd = Seedance.filmDir(root, slug);
            if (r.code() != 0) {
                String rep = Files.isRegularFile(fd.resolve("work/INTAKE-REPORT.md")) ? Files.readString(fd.resolve("work/INTAKE-REPORT.md"), StandardCharsets.UTF_8) : r.out();
                p.film = ""; ps.store.save(p);
                throw new IllegalStateException("Seedance không đọc được kịch bản (bước nhập). " + AgentTools.tail(rep, 1500));
            }
            // khóa thoại: Seedance phải đọc đúng từng câu thoại của kịch bản dự án
            List<String> bad = Seedance.dialogueMismatch(pr.conv().cueTexts(), Seedance.lineTexts(fd));
            if (!bad.isEmpty()) {
                p.film = ""; ps.store.save(p);
                throw new IllegalStateException("Khóa thoại: bản chuyển sang Seedance đọc thoại khác kịch bản (" + bad.size() + " chỗ): " + String.join(" | ", bad));
            }
            job.log("info", "🔒 Khóa thoại: Seedance đọc đúng " + pr.conv().cueTexts().size() + "/" + pr.conv().cueTexts().size() + " câu thoại.");
            List<String> pre = new ArrayList<>(List.of(node, "tools/production_preset.mjs", film, "--route", route));
            if (sec < Seedance.maxSeconds(p.videoEngine)) pre.addAll(List.of("--max-s", String.valueOf(sec)));
            r = AgentTools.exec(pre, root, job, 5);
            job.log("pipeline", AgentTools.tail(r.out(), 2000));
            if (r.code() != 0) throw new IllegalStateException("Seedance production_preset lỗi (exit " + r.code() + "): " + AgentTools.tail(r.out(), 800));
        }

        String slug = p.film;
        String film = "films/" + slug;
        Path fd = Seedance.filmDir(root, slug);
        // Engine v6 (24/12/2026) chỉ chạy phim "director/1"; phim tạo bằng engine cũ thì engine dừng với lỗi tiếng Anh — báo rõ ở đây.
        if (Files.isRegularFile(fd.resolve("film.json")) && !Seedance.PIPELINE.equals(Seedance.pipelineOf(fd)))
            throw new IllegalStateException("Phim " + slug + " được tạo bằng engine Seedance cũ (trước gói v6 của sếp 24/12/2026), engine mới không chạy tiếp được. "
                    + "Bấm \"Chạy lại từ đầu\" để tạo lại phim bằng engine mới (ảnh tham chiếu đã có trong thư mục giao vẫn dùng lại nếu trùng mã), "
                    + "hoặc dùng bản PAM cũ (tag git truoc-seedance-v6) để làm nốt phim này.");
        String claudeMd = Files.readString(root.resolve("CLAUDE.md"), StandardCharsets.UTF_8);
        String system = seedanceSystem(claudeMd, ps.claude.useCli(), slug)
                + "\n\n===== CONTENT COMPLIANCE (applies to every reference, contract, plan and prompt you write) =====\n" + ps.rules.omniBlock(p.rules());
        // ảnh người dùng đã để vào thư mục giao (Ảnh tham chiếu) → references/<ID>.png của phim
        if (p.deliveredTo != null && !p.deliveredTo.isBlank()) {
            int n = Seedance.syncImages(Path.of(p.deliveredTo).resolve("Ảnh tham chiếu"), fd.resolve("references"), python, job);
            if (n > 0) job.log("info", "🖼 Đã đưa " + n + " ảnh tham chiếu mới vào phim (references/<ID>.png).");
        }
        int packed = Seedance.packBoards(root, fd, python, job);
        if (packed > 0) job.log("info", "🧩 Đã ghép " + packed + " bảng địa điểm từ góc chính + góc phụ (references/<LOC>.png).");
        if (Seedance.space3d(fd)) cameraCheck(job, root, node, fd, film, slug, p, s);
        String lastPending = null;
        int same = 0, exportFixes = 0, fidelityRounds = 0, crashFixes = 0, assetAccepts = 0;
        for (int round = 1; round <= PipelineService.MAX_ROUNDS; round++) {
            ps.checkCancel(job);
            ps.checkBudget(job, s);
            job.stage = "Seedance: chạy pipeline (vòng " + round + ")";
            job.log("stage", "▶ node src/cli.mjs run " + film);
            AgentTools.ProcResult r = AgentTools.exec(List.of(node, "src/cli.mjs", "run", film), root, job, 60);
            ps.checkCancel(job);
            job.log("pipeline", AgentTools.tail(r.out(), 4000));
            if (r.code() == 0 && r.out().isBlank()) throw new IllegalStateException("Seedance run không in gì (engine không chạy) — kiểm lại đường dẫn engine.");
            String pending = Files.isRegularFile(fd.resolve("PENDING.md")) ? Files.readString(fd.resolve("PENDING.md"), StandardCharsets.UTF_8) : "";
            p.omniStage = r.code() == 0 ? "EXPORT" : Seedance.stageOf(pending, r.code());
            ps.store.save(p);
            ps.appendStat(p.id, p.omniStage, r.code(), pending.equals(lastPending), job.cost);
            if (r.code() == 0) {
                job.stage = "Seedance: xuất 2 file Excel";
                if (python.isBlank()) throw new IllegalStateException("Không tìm thấy Python (cần openpyxl + Pillow) để xuất Excel.");
                AgentTools.ProcResult x1 = AgentTools.exec(List.of(python, "-I", "tools/export_reference_xlsx.py", film, film + "/handoff/" + slug + "-reference-prompts.xlsx"), root, job, 10);
                AgentTools.ProcResult x2 = x1.code() == 0 ? AgentTools.exec(List.of(python, "-I", "tools/export_video_xlsx.py", film), root, job, 10) : x1;
                job.log("pipeline", AgentTools.tail(x1.out() + "\n" + (x2 == x1 ? "" : x2.out()), 3000));
                if (x1.code() != 0 || x2.code() != 0) {
                    // Ảnh tham chiếu vừa được thay dưới cùng mã (ảnh duyệt trong Studio Tool, bảng bối cảnh ghép lại từ 2 góc):
                    // engine đánh dấu clip NOT-CURRENT và chờ chấp nhận ảnh theo tên segment. Đây là ảnh người dùng đã duyệt → app
                    // tự chấp nhận (--accept-assets), không giao Claude (18/12/2026: Claude bị chặn lệnh accept, xuất Excel hỏng 2 lần).
                    List<String> newImg = notCurrentSegments((x2 == x1 ? x1 : x2).out());
                    if (!newImg.isEmpty() && ++assetAccepts <= 2) {
                        job.log("info", "🖼 Ảnh tham chiếu mới (đã duyệt) cho " + newImg.size() + " segment: " + String.join(", ", newImg) + " — tự chấp nhận ảnh mới rồi xuất lại.");
                        AgentTools.ProcResult acc = AgentTools.exec(List.of(node, "src/cli.mjs", "run", film, "--accept-assets", String.join(",", newImg)), root, job, 60);
                        job.log("pipeline", AgentTools.tail(acc.out(), 2000));
                        continue;
                    }
                    if (++exportFixes > 2) throw new IllegalStateException("Xuất Excel bị từ chối 2 lần: " + AgentTools.tail((x2 == x1 ? x1 : x2).out(), 800));
                    ps.runAgent(job, root, node, system, "The Excel export refused to write. Fix the cause it names (only in the files you may write), then stop; the app re-runs the pipeline and the export.\n\n"
                            + AgentTools.tail((x2 == x1 ? x1 : x2).out(), 20_000), s, "xuất Excel", film, slug, "FIX");
                    continue;
                }
                String propSum = Seedance.propImageSummary(fd); // quy tắc ảnh đạo cụ v5 (14/12/2026)
                if (!propSum.isEmpty()) job.log("info", propSum);
                // độ phủ kịch bản (chữ trên màn hình bằng máy + hành động / diễn xuất do Claude chấm), như nhánh Omni
                FidelityCheck.Result fr = null;
                if (s.fidelityCheck) {
                    boolean strict = "SCRIPT".equals(p.mode) || KbCodes.codes(ps.store.inputDir(p.id)) != null;
                    try {
                        fr = ps.fidelity.checkSeedance(job, fd, strict, p.rules(), () -> ps.checkBudget(job, s));
                    } catch (ClaudeService.CancelledException | ClaudeCli.RateLimitPause | PipelineService.BudgetPause e) {
                        throw e;
                    } catch (Exception e) {
                        job.log("error", "⚠ Không kiểm được độ phủ kịch bản: " + e.getMessage() + " — vẫn giao, nhưng chưa có báo cáo độ phủ.");
                    }
                    if (fr != null) {
                        FidelityCheck.write(fr, fd);
                        List<FidelityCheck.Problem> block = fr.blocking();
                        job.log(block.isEmpty() ? "info" : "error", "🎯 Độ phủ kịch bản: " + fr.summary());
                        if (!block.isEmpty() && fidelityRounds < FIX_ROUNDS) {
                            fidelityRounds++;
                            job.stage = "Sửa độ phủ kịch bản (vòng " + fidelityRounds + "/" + FIX_ROUNDS + ")";
                            int part = 0;
                            for (List<FidelityCheck.Problem> batch : FidelityCheck.fixBatches(block, 4)) {
                                ps.checkCancel(job);
                                ps.checkBudget(job, s);
                                ps.runAgent(job, root, node, system, FidelityCheck.seedanceFixTask(slug, batch), s, "độ phủ " + (++part), film, slug, "FIX");
                            }
                            continue;
                        }
                        if (!block.isEmpty() && strict && !p.fidelityAccept) {
                            job.status = Job.Status.PAUSED;
                            job.message = "Độ phủ kịch bản: sau " + FIX_ROUNDS + " vòng sửa vẫn còn " + block.size()
                                    + " chỗ prompt chưa khớp kịch bản có sẵn — chưa giao. Xem films/" + slug + "/" + FidelityCheck.MD
                                    + ". Bấm Tiếp tục để sửa thêm, hoặc bật \"Giao dù còn lệch\" của dự án.";
                            job.log("error", job.message);
                            return;
                        }
                    }
                }
                deliver(job, p, fd, fr);
                return;
            }
            if (r.code() != 10 && r.code() != 11) {
                // engine crash khi đọc file Claude viết (vd. "ladder": null → TypeError ở validateDna, tự kiểm 13/12/2026): giao Claude sửa, tối đa 2 lần
                boolean crash = r.out().matches("(?s).*\\b(TypeError|ReferenceError|RangeError|SyntaxError)\\b.*") && r.out().contains("at ");
                if (crash && ++crashFixes <= 2) {
                    job.log("error", "⚠ Engine Seedance dừng vì lỗi đọc file (exit " + r.code() + ") — giao Claude sửa file gây lỗi (lần " + crashFixes + "/2).");
                    ps.runAgent(job, root, node, system, "The pipeline CRASHED (exit " + r.code() + ") while validating files you wrote. The stack trace below names the "
                            + "validator; find the field in your files (references/references.json, contracts/*.json, segments/*/*.json) that has "
                            + "a wrong type — most often null where an object or array is expected — and fix it (leave the field out instead of null). Do not touch code.\n\n"
                            + "Film: " + film + "\n\n--- run output ---\n" + AgentTools.tail(r.out(), 8_000), s, "sửa lỗi đọc file", film, slug, "FIX");
                    continue;
                }
                throw new IllegalStateException("Seedance lỗi (exit " + r.code() + "). " + AgentTools.tail(r.out(), 1500));
            }
            same = pending.equals(lastPending) ? same + 1 : 0;
            lastPending = pending;
            if (same >= 3) {
                job.status = Job.Status.PAUSED;
                job.message = "Seedance: cùng một yêu cầu (" + p.omniStage + ") lặp lại 4 lần mà chưa qua. Xem films/" + slug + "/PENDING.md, chỉnh tay hoặc bấm Tiếp tục.";
                job.log("error", job.message);
                return;
            }
            List<String> owed = Seedance.owedFiles(pending);
            job.stage = "Seedance: " + switch (p.omniStage) {
                case "REFS" -> "hồ sơ ảnh tham chiếu";
                case "CONTRACTS" -> "scene contract";
                case "DIRECT" -> "đạo diễn (rhythm + shot plan)";
                case "FIX" -> "sửa file bị engine từ chối";
                default -> "việc của Claude";
            } + (owed.isEmpty() ? "" : " (" + owed.size() + " file)");
            String task = (r.code() == 11 ? "The pipeline stopped with EXIT 11: a file you wrote failed validation or lint. Fix exactly the named file(s) as PENDING.md says.\n\n"
                    : "The pipeline stopped with EXIT 10: write every owed file listed in PENDING.md from its brief (briefs/), in the order the pipeline asks.\n\n")
                    + "Film: " + film + "\n\n--- PENDING.md ---\n" + AgentTools.tail(pending, 40_000)
                    + "\n\n--- run output ---\n" + AgentTools.tail(r.out(), 8_000);
            ps.runAgent(job, root, node, system, task, s, "", film, slug, p.omniStage);
        }
        job.status = Job.Status.PAUSED;
        job.message = "Seedance: đã chạy " + PipelineService.MAX_ROUNDS + " vòng mà chưa xong. Bấm Tiếp tục để chạy tiếp.";
        job.log("error", job.message);
    }

    /**
     * Segment bị export_video_xlsx từ chối CHỈ vì "export is NOT-CURRENT" (ảnh đổi dưới cùng mã); clip ghép "A+B" tách thành
     * từng segment. Còn dòng từ chối lý do khác thì trả rỗng (giao Claude như cũ).
     */
    static List<String> notCurrentSegments(String out) {
        if (out == null || !out.contains("NOT WRITTEN")) return List.of();
        List<String> segs = new ArrayList<>();
        boolean started = false;
        for (String line : out.split("\\R")) {
            String t = line.strip();
            if (t.startsWith("NOT WRITTEN")) { started = true; continue; }
            if (!started || t.isEmpty()) continue;
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("^([A-Za-z0-9+_-]+): export is NOT-CURRENT$").matcher(t);
            if (!m.matches()) return List.of();
            for (String s : m.group(1).split("\\+")) if (!segs.contains(s)) segs.add(s);
        }
        return segs;
    }

    private void deliver(Job job, Project p, Path fd, FidelityCheck.Result fr) throws Exception {
        Settings s = ps.settings.get();
        Path dest = p.deliverDest(s.deliverRoot);
        Files.createDirectories(dest);
        PipelineService.tidyDelivery(dest);
        Path extra = PipelineService.extraDir(dest);
        Map<String, Object> d = Seedance.deliver(fd, dest, extra);
        Path checks = extra.resolve(PipelineService.CHECKS_DIR);
        Files.createDirectories(checks);
        if (fr != null) try {
            FidelityCheck.write(fr, checks);
        } catch (Exception e) {
            job.log("error", "Không ghi được báo cáo độ phủ: " + e.getMessage());
        }
        try {
            Path wroteDocx = ScriptDocx.write(ps.scriptForDelivery(p), p.name, extra.resolve("Kịch bản.docx"));
            job.log("info", "Đã kèm " + wroteDocx.getFileName());
        } catch (Exception e) {
            job.log("error", "Không tạo được Kịch bản.docx: " + e.getMessage());
        }
        List<String> open = Seedance.openDecisions(fd);
        if (!open.isEmpty()) job.log("error", "📝 Còn " + open.size() + " quyết định chờ chủ dự án (DECISIONS.md, trong Tài liệu phụ/Seedance) — các clip liên quan chưa được render.");
        p.deliveredTo = dest.toString();
        p.omniStage = "DONE";
        ps.store.save(p);
        String video = String.valueOf(d.get("video"));
        if (!video.isBlank()) try {
            int segs = ps.renders.init(p, dest.resolve(video));
            job.log("info", "Bảng render: " + segs + " clip (tab Giao & Render).");
        } catch (Exception e) {
            job.log("error", "Không lập được bảng render: " + e.getMessage());
        }
        job.stage = "Hoàn tất";
        job.message = "Đã giao " + ((List<?>) d.get("files")).size() + " file Excel Seedance (" + d.get("prompts") + " prompt) vào " + dest;
        job.log("stage", "✅ " + job.message + String.format("  ·  Chi phí lần chạy ≈ $%.2f", job.cost));
        job.status = Job.Status.DONE;
    }

    // ------------------------------------------------------------------ kiểm ảnh góc quay (space3d, 18/12/2026)

    static final int CAMCHECK_BATCH = 12;

    static final String CAMCHECK_SYSTEM = """
            You check camera view images for "PAM Studio" (no human at the keyboard). You only LOOK at image files with the Read tool and write \
            ONE JSON file of verdicts where the task says. Never edit, move or create any other file, never run the pipeline, never call a paid API. \
            End with one short Vietnamese line: how many PASS and FAIL.
            """;

    /**
     * Ảnh góc quay (docs/PHAN-TICH-ANH-GOC-QUAY-2026-12-18.md): khoảng một nửa ảnh Studio Tool trả về sai hướng / lật / thêm đồ mà vẫn được gắn
     * vào clip. Mỗi file ảnh góc quay mới được Claude xem cạnh sơ đồ máy + ảnh mô hình 3D (engine: src/camcheck.mjs, kết quả theo sha256);
     * ảnh FAIL không gắn vào clip (engine), và được chuyển vào "Ảnh tham chiếu/_loi" để Studio Tool tạo lại (tối đa 2 lần).
     * Chỉ chạy khi gọi Claude qua CLI (Claude Code mở được ảnh); chế độ API bỏ qua, ảnh vẫn gắn như trước.
     */
    private void cameraCheck(Job job, Path root, String node, Path fd, String film, String slug, Project p, Settings s) throws Exception {
        if (!ps.claude.useCli()) {
            job.log("info", "👁 Bỏ qua kiểm ảnh góc quay: chỉ chạy khi gọi Claude qua Claude Code (CLI).");
            return;
        }
        AgentTools.ProcResult r = AgentTools.exec(List.of(node, "src/cli.mjs", "camcheck", film), root, job, 5);
        Seedance.CamCheck c = Seedance.camCheck(r.out());
        if (r.code() != 0 || c == null) {
            job.log("error", "Không lập được phiếu kiểm ảnh góc quay: " + AgentTools.tail(r.out(), 400));
            return;
        }
        if (c.todo() > 0) {
            job.stage = "Seedance: kiểm ảnh góc quay";
            job.log("stage", "👁 Kiểm " + c.todo() + " ảnh góc quay mới (so với sơ đồ máy + ảnh mô hình 3D)");
            String run = String.valueOf(System.currentTimeMillis());
            for (int a = 1; a <= c.todo(); a += CAMCHECK_BATCH) {
                ps.checkCancel(job);
                ps.checkBudget(job, s);
                int b = Math.min(c.todo(), a + CAMCHECK_BATCH - 1);
                String task = "Open " + film + "/work/CAMERA-CHECK.md, read its rules at the top, then check ONLY items " + a + " to " + b
                        + " (the image, plan and 3D model paths there are relative to " + film + "/). Write your verdicts for exactly those items to "
                        + film + "/work/camera-checks/b" + run + "-" + a + ".json as the rules say.";
                ps.runAgent(job, root, node, CAMCHECK_SYSTEM, task, s, "góc quay " + a + "-" + b, film, slug, "CAMCHECK");
            }
            r = AgentTools.exec(List.of(node, "src/cli.mjs", "camcheck", film), root, job, 5);
            c = Seedance.camCheck(r.out());
            if (c == null) return;
            if (c.todo() > 0) job.log("error", "⚠ Còn " + c.todo() + " ảnh góc quay chưa có kết quả kiểm — ảnh đó vẫn được gắn như trước.");
        }
        if (!c.redo().isEmpty()) {
            for (String[] x : c.redo()) job.log("info", "✗ " + x[0] + ": " + x[1]);
            int moved = p.deliveredTo == null || p.deliveredTo.isBlank() ? 0 : Seedance.sendBack(Path.of(p.deliveredTo).resolve("Ảnh tham chiếu"), c.redo(), job);
            job.log("info", "👁 " + c.redo().size() + " ảnh góc quay sai không gian: không gắn vào clip" + (moved > 0
                    ? "; đã chuyển " + moved + " file vào Ảnh tham chiếu/_loi — mở Studio Tool bấm Tạo ảnh để tạo lại" : "") + ".");
        }
    }
}
