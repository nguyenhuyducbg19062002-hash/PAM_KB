package studio.script;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Luồng Seedance (888API + Happywan) của PAM Studio — tách riêng khỏi Omni (18/12/2026).
 * 24/12/2026: theo ĐÚNG quy trình "chạy pipeline" của sếp (engines/seedance25/.claude/skills/chay-pipeline/SKILL.md, gói v6
 * director/1). App làm bằng code các lệnh của mục 2 (init, overview, production_preset) và mục 5 (xuất 2 Excel); Claude làm
 * mục 3 + 4 (vòng run, viết file theo brief) với SKILL.md + CLAUDE.md của engine làm system prompt — không thêm luật của PAM.
 * Hai nhánh 888API và Happywan khác nhau chỉ ở route (--route 888api-30img / happywan-45s).
 * Gọi Claude qua PipelineService.runAgent (luật R-DEV-2), không tạo luồng phụ (R-DEV-3).
 */
final class SeedanceRun {
    private final PipelineService ps;

    SeedanceRun(PipelineService ps) { this.ps = ps; }

    /** dòng OVERVIEW.md khi kịch bản có thoại không phải tiếng Anh (src/intake.mjs của engine) */
    static final String NON_ENGLISH = "Dialogue that is not English was found";

    /** khóa bước của lượt đọc lại prompt (SKILL mục 4b, gói 30/12/2026) */
    static final String READ_STEP = "READ";

    /** SKILL 4b bước 4: hai lệnh lưu bản đã đọc (đúng chữ của SKILL; Claude chỉ được chạy đúng hai lệnh cp này) */
    static List<String> readSnapshotCommands(String film) {
        return List.of("cp " + film + "/export/image-en/FINAL_VIDEO_PROMPTS.txt " + film + "/work/READ-video.txt",
                "cp " + film + "/reference-prompts/BOARD-PROMPTS.txt " + film + "/work/READ-images.txt");
    }

    /**
     * SKILL 4b: prompt hiện tại đã được đọc chưa — work/READ-video.txt và work/READ-images.txt khớp bản hiện tại,
     * bỏ qua dòng "===" và "UPLOAD ORDER" (SKILL: chúng đổi khi có ảnh mới). File nguồn chưa có thì không có gì để đọc.
     */
    static boolean promptsRead(Path fd) {
        return sameRead(fd.resolve("export/image-en/FINAL_VIDEO_PROMPTS.txt"), fd.resolve("work/READ-video.txt"))
                && sameRead(fd.resolve("reference-prompts/BOARD-PROMPTS.txt"), fd.resolve("work/READ-images.txt"));
    }

    private static boolean sameRead(Path current, Path read) {
        try {
            if (!Files.isRegularFile(current)) return true;
            if (!Files.isRegularFile(read)) return false;
            return readable(Files.readString(current, StandardCharsets.UTF_8)).equals(readable(Files.readString(read, StandardCharsets.UTF_8)));
        } catch (Exception e) {
            return false;
        }
    }

    static String readable(String s) {
        StringBuilder b = new StringBuilder();
        for (String l : s.split("\\R")) {
            String t = l.strip();
            if (t.startsWith("===") || t.toUpperCase(java.util.Locale.ROOT).startsWith("UPLOAD ORDER")) continue;
            b.append(l.stripTrailing()).append('\n');
        }
        return b.toString().strip();
    }

    /**
     * Từ 30/12/2026 nhánh Happywan có engine riêng (engines/seedance25-happywan). Phim Happywan làm dở ở engines/seedance25/films
     * được chuyển sang engine mới một lần (cùng kiến trúc director/1), để bấm Tiếp tục vẫn chạy được.
     */
    static void moveOldHappywanFilm(Project p, Path root, Job job) throws Exception {
        if (!Seedance.HAPPYWAN.equals(p.videoEngine) || p.film == null || p.film.isBlank()) return;
        Path now = Seedance.filmDir(root, p.film);
        Path old = Seedance.filmDir(Engines.seedance(Seedance.S888), p.film);
        if (Files.exists(now) || !Files.isDirectory(old) || old.equals(now)) return;
        Files.createDirectories(now.getParent());
        Files.move(old, now);
        job.log("info", "Đã chuyển phim " + p.film + " từ engines/seedance25 sang engine Happywan riêng (engines/seedance25-happywan).");
    }

    static String seedanceSystem(String skill, String claudeMd, boolean cli, String slug, String route) {
        return (cli ? "You are operating Seedance25-Pipeline for \"PAM Studio\", a desktop app that launches you through Claude Code (print mode). "
                : "You are operating Seedance25-Pipeline from inside \"PAM Studio\". ")
                + "The Owner has typed \"chạy pipeline\": follow the project skill chay-pipeline below exactly.\n"
                + "How the app splits the skill: the app has already done section 2 (init, overview, `node tools/production_preset.mjs films/" + slug
                + " --route " + route + "`) for films/" + slug + ", and does section 5 (the two Excel exports) itself after `run` exits 0 and the prompts are read. "
                + "You do sections 3 and 4: the run loop and the files it owes, until `node src/cli.mjs run films/" + slug + "` exits 0, "
                + "or exits 1, or only open decisions for the Owner remain. When the app asks for section 4b (reading the prompts again), you do 4b. "
                + "Then stop and give the section 6 report in Vietnamese. "
                + "The Owner is not at the keyboard during the run: a question for the Owner is an open decision in the contract, as CLAUDE.md says.\n\n"
                + "===== .claude/skills/chay-pipeline/SKILL.md =====\n" + skill
                + "\n\n===== CLAUDE.md (Seedance25-Pipeline) =====\n" + claudeMd;
    }

    /** Một phim Seedance theo SKILL của sếp: mục 2 (code) → mục 3+4 (Claude) → mục 5 xuất 2 Excel (code) → giao. */
    void run(Job job, Project p, boolean fresh) throws Exception {
        Settings s = ps.settings.get();
        Path root = Engines.seedance(p);
        if (!Seedance.engineOk(root)) throw new IllegalStateException("Không thấy engine Seedance ở " + root + " (src/cli.mjs).");
        if (!fresh) moveOldHappywanFilm(p, root, job);
        String node = PipelineService.findNode();
        String python = Env.python();
        if (fresh) { p.film = ""; p.deliveredTo = ""; p.omniStage = ""; ps.store.save(p); }
        Path script = ps.store.inputDir(p.id).resolve(ProjectStore.SCRIPT);
        Path chars = ps.store.inputDir(p.id).resolve(ProjectStore.CHARACTERS);
        // kịch bản MICRO_DRAMA đã duyệt: Seedance đọc thẳng hai file giao cho khâu video của gói (runs/<slug>/), không qua bản Omni
        Path[] dna = "SCRIPT".equals(p.mode) ? null : MicroDramaWriter.approvedForSeedance(ps.store.dir(p.id));
        if (p.film.isBlank() && dna == null && (!Files.exists(script) || !Files.exists(chars) || Files.size(script) < 50 || Files.size(chars) < 20))
            throw new IllegalStateException("Chưa có kịch bản hoặc danh sách nhân vật trong input/ của dự án. Duyệt kịch bản Writer (cầu nối) hoặc dán kịch bản có sẵn trước.");
        String route = Seedance.route(p);
        int sec = Seedance.clipSeconds(p);
        job.log("stage", "▶ Nhánh " + Seedance.label(p.videoEngine) + " (engine v6 director/1, quy trình chạy pipeline của sếp) · route " + route
                + " · clip tối đa " + sec + " s");

        if (p.film.isBlank()) {
            // SKILL mục 2: Intake
            job.stage = "Seedance: intake";
            Seedance.Prepared pr;
            if (dna != null) {
                pr = new Seedance.Prepared(dna[0], dna[1], null);
                job.log("info", "Kịch bản MICRO_DRAMA đã duyệt: Seedance đọc thẳng " + dna[0].getParent() + " (final script.md + characters.md, có Scene Intent).");
            } else {
                pr = Seedance.prepare(ps.store.dir(p.id), script, chars);
                for (String w : pr.conv().warnings()) job.log("error", "⚠ Chuyển định dạng: " + w);
            }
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
                // SKILL: overview exit 1 → không sửa file của Writer, báo đúng các dòng INTAKE-REPORT.md rồi dừng
                String rep = Files.isRegularFile(fd.resolve("work/INTAKE-REPORT.md")) ? Files.readString(fd.resolve("work/INTAKE-REPORT.md"), StandardCharsets.UTF_8) : r.out();
                p.film = ""; ps.store.save(p);
                throw new IllegalStateException("Seedance không đọc được kịch bản (bước nhập). " + AgentTools.tail(rep, 1500));
            }
            List<String> pre = new ArrayList<>(List.of(node, "tools/production_preset.mjs", film, "--route", route));
            if (sec < Seedance.maxSeconds(p.videoEngine)) pre.addAll(List.of("--max-s", String.valueOf(sec)));
            r = AgentTools.exec(pre, root, job, 5);
            job.log("pipeline", AgentTools.tail(r.out(), 2000));
            if (r.code() != 0) throw new IllegalStateException("Seedance production_preset lỗi (exit " + r.code() + "): " + AgentTools.tail(r.out(), 800));
            // SKILL: OVERVIEW.md báo thoại không phải tiếng Anh → quyết định của Owner, hỏi trước khi đi tiếp
            String ov = Files.isRegularFile(fd.resolve("OVERVIEW.md")) ? Files.readString(fd.resolve("OVERVIEW.md"), StandardCharsets.UTF_8) : "";
            if (ov.contains(NON_ENGLISH)) {
                job.status = Job.Status.PAUSED;
                job.message = "Seedance: kịch bản có thoại không phải tiếng Anh (Seedance sẽ nói đúng câu như viết). Dịch hay giữ nguyên là quyết định của chủ dự án "
                        + "(xem films/" + slug + "/OVERVIEW.md). Giữ nguyên thì bấm Tiếp tục; muốn dịch thì sửa kịch bản rồi bấm Chạy lại từ đầu.";
                job.log("error", job.message);
                return;
            }
        }

        String slug = p.film;
        String film = "films/" + slug;
        Path fd = Seedance.filmDir(root, slug);
        // Engine v6 (24/12/2026) chỉ chạy phim "director/1"; phim tạo bằng engine cũ thì engine dừng với lỗi tiếng Anh — báo rõ ở đây.
        if (Files.isRegularFile(fd.resolve("film.json")) && !Seedance.PIPELINE.equals(Seedance.pipelineOf(fd)))
            throw new IllegalStateException("Phim " + slug + " được tạo bằng engine Seedance cũ (trước gói v6 của sếp 24/12/2026), engine mới không chạy tiếp được. "
                    + "Bấm \"Chạy lại từ đầu\" để tạo lại phim bằng engine mới (ảnh tham chiếu đã có trong thư mục giao vẫn dùng lại nếu trùng mã), "
                    + "hoặc dùng bản PAM cũ (nhánh ban-cu-truoc-seedance-v6) để làm nốt phim này.");
        String skill = Files.readString(root.resolve(".claude").resolve("skills").resolve("chay-pipeline").resolve("SKILL.md"), StandardCharsets.UTF_8);
        String claudeMd = Files.readString(root.resolve("CLAUDE.md"), StandardCharsets.UTF_8);
        String system = seedanceSystem(skill, claudeMd, ps.claude.useCli(), slug, route);
        // SKILL mục 6 bước 2: ảnh Owner đã tạo (thư mục giao / Ảnh tham chiếu) → films/<slug>/references/<Reference ID>.png
        if (p.deliveredTo != null && !p.deliveredTo.isBlank()) {
            int n = Seedance.syncImages(Path.of(p.deliveredTo).resolve("Ảnh tham chiếu"), fd.resolve("references"), python, job);
            if (n > 0) job.log("info", "🖼 Đã đưa " + n + " ảnh tham chiếu mới vào phim (references/<ID>.png).");
        }
        String lastPending = null;
        int same = 0, exportFixes = 0, reads = 0;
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
                // SKILL mục 4b (Owner 30/12/2026): đọc lại prompt trước khi xuất — lần đầu đọc hết, lần sau chỉ phần đã đổi
                if (!promptsRead(fd)) {
                    if (++reads > 2) {
                        job.status = Job.Status.PAUSED;
                        job.message = "Seedance: đã giao bước đọc lại prompt (SKILL 4b) 2 lần mà work/READ-video.txt / READ-images.txt vẫn chưa khớp prompt hiện tại. "
                                + "Xem films/" + slug + "/work/ rồi bấm Tiếp tục.";
                        job.log("error", job.message);
                        return;
                    }
                    boolean first = !Files.isRegularFile(fd.resolve("work/READ-video.txt"));
                    job.stage = "Seedance: đọc lại prompt (SKILL 4b" + (first ? ", lần đầu: đọc hết" : ", chỉ phần đã đổi") + ")";
                    job.log("stage", "▶ " + job.stage);
                    List<String> cp = readSnapshotCommands(film);
                    String task = "SKILL section 4b: `run` exited 0. Read the prompts again before the Excel export, as section 4b says"
                            + (first ? " (first export of this film: read every video prompt and image prompt, with subagents by clip range)."
                                     : " (a rerun: work/READ-video.txt and work/READ-images.txt exist; read only the sentences that changed).")
                            + " Then also do the first paragraph of section 5 (\"Read each before the export\" in PENDING.md). "
                            + "Run the pipeline until it exits 0 again, then save what was read with exactly these two commands:\n" + String.join("\n", cp)
                            + "\nThen stop and report in Vietnamese: faults found, fixed, left and why. The app exports the two workbooks itself.\n\nFilm: " + film;
                    ps.runAgent(job, root, node, system, task, s, "đọc lại prompt", film, slug, READ_STEP);
                    continue;
                }
                // SKILL mục 5: xuất Excel
                job.stage = "Seedance: xuất 2 file Excel";
                if (python.isBlank()) throw new IllegalStateException("Không tìm thấy Python (cần openpyxl + Pillow) để xuất Excel.");
                AgentTools.ProcResult x1 = AgentTools.exec(List.of(python, "-I", "tools/export_reference_xlsx.py", film, film + "/handoff/" + slug + "-reference-prompts.xlsx"), root, job, 10);
                AgentTools.ProcResult x2 = x1.code() == 0 ? AgentTools.exec(List.of(python, "-I", "tools/export_video_xlsx.py", film), root, job, 10) : x1;
                job.log("pipeline", AgentTools.tail(x1.out() + "\n" + (x2 == x1 ? "" : x2.out()), 3000));
                if (x1.code() != 0 || x2.code() != 0) {
                    // SKILL mục 5: công cụ từ chối ghi → sửa nguyên nhân nó nêu, chạy lại pipeline, rồi xuất lại.
                    // Ảnh thay dưới cùng mã (NOT-CURRENT): SKILL mục 1 — xem ảnh mới trước, rồi --accept-assets theo tên segment.
                    if (++exportFixes > 2) throw new IllegalStateException("Xuất Excel bị từ chối 2 lần: " + AgentTools.tail((x2 == x1 ? x1 : x2).out(), 800));
                    List<String> newImg = notCurrentSegments((x2 == x1 ? x1 : x2).out());
                    String task = newImg.isEmpty()
                            ? "SKILL section 5: an Excel export refused to write (exit 1). Fix the cause it names (only in the files you may write), run the pipeline "
                                + "again until it exits 0, then stop; the app exports again.\n\nFilm: " + film + "\n\n--- export output ---\n" + AgentTools.tail((x2 == x1 ? x1 : x2).out(), 20_000)
                            : "SKILL section 1: the Owner replaced reference images, so the exports of these segments are NOT-CURRENT: " + String.join(", ", newImg)
                                + ". Look at each new image first (films/" + slug + "/references/ and the NOT-CURRENT.md of each export). Where the new image is right, run "
                                + "`node src/cli.mjs run " + film + " --accept-assets <SEG,...>` naming those segments only; where it is not, leave it and say which in your report. "
                                + "Then stop; the app exports again.\n\n--- export output ---\n" + AgentTools.tail((x2 == x1 ? x1 : x2).out(), 8_000);
                    ps.runAgent(job, root, node, system, task, s, newImg.isEmpty() ? "xuất Excel" : "ảnh thay thế", film, slug, "FIX");
                    continue;
                }
                deliver(job, p, fd);
                return;
            }
            if (r.code() != 10 && r.code() != 11)
                // SKILL: exit 1 → dừng và báo lỗi cho Owner
                throw new IllegalStateException("Seedance dừng (exit " + r.code() + "). " + AgentTools.tail(r.out(), 1500));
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
            // SKILL mục 3: Claude lặp run tới exit 0 (exit 10 viết file theo brief, exit 11 sửa file bị nêu, STALE theo tên segment)
            String task = "SKILL section 3: run `node src/cli.mjs run " + film + "` until it exits 0, writing the files it owes and fixing the ones it names, "
                    + "as sections 3 and 4 say. The app's last run exited " + r.code() + ".\n\nFilm: " + film + "\n\n--- PENDING.md ---\n" + AgentTools.tail(pending, 40_000)
                    + "\n\n--- run output ---\n" + AgentTools.tail(r.out(), 8_000);
            ps.runAgent(job, root, node, system, task, s, "", film, slug, p.omniStage);
        }
        job.status = Job.Status.PAUSED;
        job.message = "Seedance: đã chạy " + PipelineService.MAX_ROUNDS + " vòng mà chưa xong. Bấm Tiếp tục để chạy tiếp.";
        job.log("error", job.message);
    }

    /**
     * Segment bị export_video_xlsx từ chối CHỈ vì "export is NOT-CURRENT" (ảnh đổi dưới cùng mã); clip ghép "A+B" tách thành
     * từng segment. Còn dòng từ chối lý do khác thì trả rỗng.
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

    private void deliver(Job job, Project p, Path fd) throws Exception {
        Settings s = ps.settings.get();
        Path dest = p.deliverDest(s.deliverRoot);
        Files.createDirectories(dest);
        PipelineService.tidyDelivery(dest);
        Path extra = PipelineService.extraDir(dest);
        Map<String, Object> d = Seedance.deliver(fd, dest, extra);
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
}
