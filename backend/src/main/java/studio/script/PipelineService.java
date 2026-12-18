package studio.script;

import com.anthropic.core.JsonValue;
import com.anthropic.models.messages.ContentBlock;
import com.anthropic.models.messages.ContentBlockParam;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageParam;
import com.anthropic.models.messages.StopReason;
import com.anthropic.models.messages.Tool;
import com.anthropic.models.messages.ToolResultBlockParam;
import com.anthropic.models.messages.ToolUseBlock;
import com.anthropic.models.messages.Usage;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Bước Omni: chạy Omni-Flash-Pipeline Nhánh B (bản gốc của sếp, engines/omni-flash-b, KHÔNG sửa). Mỗi khi pipeline dừng với
 * EXIT 10 ("VIỆC CỦA CLAUDE"), app giao việc của STAGE đó cho Claude rồi chạy lại pipeline, lặp tới khi xuất đủ 6 file (EXIT 0).
 * Làm đúng quy trình "Chạy pipeline" trong CLAUDE.md của engine: phim dài thì PLANS làm pilot cảnh đầu, rồi các cảnh còn lại
 * chia cho nhiều agent theo đợt, mỗi agent một bản sao riêng (--author-copy / --merge-author), giữa các đợt ghi HANDOFF.md.
 */
@Service
public class PipelineService {
    /** thư mục con của thư mục giao chứa các báo cáo KIEM-TRA-* */
    public static final String CHECKS_DIR = "Kiểm tra";
    /**
     * Thư mục giao chỉ để những gì Studio_tool đọc (04/12/2026, người dùng: "để ngoài cái cần, cái không cần vào folder riêng"): 6 file + Ảnh tham chiếu/,
     * Ảnh chờ duyệt/, phim/. Kịch bản.docx, bản gốc biên kịch, BANG-DOI-MA.csv, BAO-CAO-SANG.md, Cho dựng/, Kiểm tra/ vào thư mục con này
     * (Studio_tool chỉ quét tầng ngoài: file Excel bản gốc biên kịch có cột MÃ để ngoài thì bị nhận nhầm là Excel cảnh thứ hai).
     */
    public static final String EXTRA_DIR = "Tài liệu phụ";
    static final List<String> EXTRA_NAMES = List.of("Kịch bản.docx", "BANG-DOI-MA.csv", "BAO-CAO-SANG.md", "Cho dựng", CHECKS_DIR);

    /** thư mục phụ của một thư mục giao (tạo nếu chưa có) */
    public static Path extraDir(Path dest) throws java.io.IOException {
        return Files.createDirectories(dest.resolve(EXTRA_DIR));
    }

    /** dọn bộ giao cũ: mọi thứ không phải của Studio_tool ở tầng ngoài được chuyển vào Tài liệu phụ/ (bản mới hơn thay bản cũ ở đó) */
    static void tidyDelivery(Path dest) throws java.io.IOException {
        if (!Files.isDirectory(dest)) return;
        Path extra = extraDir(dest);
        List<Path> loose = new ArrayList<>();
        try (var ls = Files.list(dest)) {
            for (Path f : ls.toList()) {
                String n = f.getFileName().toString();
                if (EXTRA_NAMES.contains(n) || n.startsWith("Bản gốc biên kịch - ")) loose.add(f);
            }
        }
        for (Path f : loose) {
            Path to = extra.resolve(f.getFileName().toString());
            if (Files.isDirectory(to)) try (var w = Files.walk(to)) { for (Path x : w.sorted(java.util.Comparator.reverseOrder()).toList()) Files.deleteIfExists(x); }
            Files.move(f, to, StandardCopyOption.REPLACE_EXISTING);
        }
    }

    public static final List<String> SIX = List.of("FINAL_VIDEO_PROMPTS.txt", "all-video-prompts.xlsx",
            "reference-id-list.txt", "reference-prompts.txt", "reference-prompts.xlsx", "voice-overlay.xlsx");

    private static final int MAX_ROUNDS = 80;
    private static final int MAX_TURNS_PER_STAGE = 150;
    /** quá ngưỡng này thì kết thúc hội thoại, chạy lại pipeline (nó tự báo phần việc còn lại) */
    private static final long CONTEXT_SOFT_LIMIT = 450_000;
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final SettingsStore settings;
    private final ProjectStore store;
    private final ClaudeService claude;
    private final RulesStore rules;
    private final ClaudeCli cli;
    private final RenderLedger renders;
    private final CastGuard castGuard;
    private final Object copyLock = new Object();
    private final FidelityCheck fidelity;

    /**
     * App chạy tự động nên không ai trả lời câu "thiếu nhân vật quan trọng thì hỏi người dùng" của engine: Claude từng xếp người có tên,
     * lặp lại nhiều tập (Ephraim Toll, Holt, Gus Kimball ở IDEA 22) vào vai phụ → không có ảnh tham chiếu. Thay câu hỏi bằng luật rõ.
     */
    /**
     * Luật độ phủ cho người viết plan (13/12/2026, chẩn đoán IDEA_01_09_12): gate beat-coverage của engine chỉ kiểm số beat được nhận, nên plan
     * từng bỏ cảnh hôn, người ra / vào, đồ trao tay, tin nhắn trên màn hình và diễn trái chỉ dẫn trong ngoặc mà vẫn qua. App kiểm lại sau khi dựng
     * (FidelityCheck); luật này để viết đúng ngay từ đầu, đỡ vòng sửa.
     */
    static final String FIDELITY_RULES = """
            SCRIPT FIDELITY (checked by the app after the build; a miss sends the plan back): every non-dialogue beat a cut claims must be SHOWN in \
            that cut's action, in script order — each action, entrance, exit, kiss, touch, hand-over and prop use the beat names. An event the script \
            shows happening is never reduced to startState / blocking as if it had already happened. Words the script puts on paper, a sign, a card, a \
            folder or any other lettering that physically exists go into the action word for word inside double quotes. Words on a PHONE or SCREEN \
            (message, email, post, notification, app) are never written: the screen is only light (gate screen-words) and the editor lays the words \
            in from Cho dựng/CHU-MAN-HINH.csv; still show the act the beat names (she reads it, he types, the screen lights her face). Performance and dialogueDelivery follow the script's direction in \
            parentheses (add detail, never contradict it) and keep the speaker's face readable when the direction describes the face. Do not invent \
            events the script does not have.
            """;

    static final String SPEAKERS_NOTE = """
            THIS APP RUNS UNATTENDED — instead of asking the user about a missing important character, apply this rule:
            a label that is a PROPER NAME (e.g. TOLL, HOLT, KIMBALL) and that appears in 2 or more scenes or episodes is a recurring
            character, never an incidental role. Add a block for it at the end of input-<film>/characters.md in the same layout as the
            other entries (## FULL NAME — AGE, a role line, Id: CHAR-<FIRSTNAME>, Aliases, Visual, Voice; appearance not in the script
            → an ordinary fictional proposal ending in "(proposed)"), and do not list it in incidental-speakers.json. Only generic
            roles (a miner, the conductor, a driver) and one-off people go into incidental-speakers.json.

            """;

    public PipelineService(SettingsStore settings, ProjectStore store, ClaudeService claude, RulesStore rules, ClaudeCli cli,
                           RenderLedger renders, CastGuard castGuard) {
        this.settings = settings;
        this.store = store;
        this.claude = claude;
        this.rules = rules;
        this.cli = cli;
        this.renders = renders;
        this.castGuard = castGuard;
        this.fidelity = new FidelityCheck(claude, rules);
    }

    public void run(Job job, String projectId, boolean fresh) throws Exception {
        { // nhánh video (13/12/2026): Seedance 888API / Happywan chạy engine riêng
            Project p0 = store.get(projectId);
            if (Seedance.is(p0)) { runSeedance(job, p0, fresh); return; }
        }
        Settings s = settings.get();
        Path root = Engines.omni(s);
        if (!Files.isRegularFile(root.resolve("run-pipeline.mjs")))
            throw new IllegalStateException("Không thấy run-pipeline.mjs trong " + root + ". Kiểm tra đường dẫn Omni trong Cài đặt.");
        String node = findNode();
        Project p = store.get(projectId);
        if (fresh) {
            p.film = "";
            p.deliveredTo = "";
            p.omniStage = "";
        }
        Path script = store.inputDir(projectId).resolve(ProjectStore.SCRIPT);
        Path chars = store.inputDir(projectId).resolve(ProjectStore.CHARACTERS);
        // Kịch bản / nhân vật đã sửa sau khi phim được tạo: "Chạy lại để kiểm / xuất lại" dùng tiếp bản sao cũ trong input-<phim>/, nên bản sửa sẽ bị bỏ qua
        // mà không ai biết (và khóa thoại so với kịch bản gốc cũ nên cũng không bắt). Dừng và chỉ đường: Chạy lại từ đầu = phim mới từ kịch bản hiện tại.
        if (!fresh && !p.film.isBlank()) {
            String changed = changedSinceFilm(root, p.film, script, chars);
            if (changed != null)
                throw new IllegalStateException("Bạn đã sửa " + changed + " sau khi phim \"" + p.film + "\" được tạo, nên chạy tiếp sẽ vẫn dùng bản cũ. "
                        + "Bấm \"Chạy lại từ đầu\" để tạo phim mới từ bản vừa sửa (làm lại các bước, chi phí như lần đầu).");
        }
        if (p.film.isBlank() && (!Files.exists(script) || !Files.exists(chars) || Files.size(script) < 50 || Files.size(chars) < 20))
            throw new IllegalStateException("Chưa có kịch bản hoặc danh sách nhân vật trong input/ của dự án. Duyệt kịch bản Writer (cầu nối) hoặc dán kịch bản có sẵn trước.");

        if (rules.block(p.rules()).isBlank()) throw new IllegalStateException("Chưa chọn bộ quy chuẩn nội dung nào — quy chế làm video bắt buộc ở mọi bước.");
        // phim mới: nhân vật có tên lặp lại nhiều tập mà characters.md thiếu thì bổ sung trước, để Omni làm ảnh tham chiếu cho họ
        // (kịch bản dán tay ở tab Kịch bản có sẵn không qua cầu nối — IDEA 22 thiếu Toll / Holt / Kimball / Fenn vì vậy)
        // bộ biên kịch (Word + Excel): dàn nhân vật lấy đủ từ Excel, characters.md dạng layout C — không bổ sung kiểu cũ
        boolean kb = KbCodes.codes(store.inputDir(projectId)) != null;
        if (p.film.isBlank() && !kb) castGuard.fill(job, p, script, chars);
        if (p.film.isBlank()) { // kịch bản dán tay không qua cầu nối: báo tạo hình chưa đạt trước khi Omni làm ảnh tham chiếu
            List<String> look = CastLook.issues(chars, CastLook.checkMarket(p.rules()));
            if (!look.isEmpty())
                job.log("error", "⚠ Tạo hình nhân vật (characters.md) có " + look.size() + " điểm chưa đạt — nên sửa trước khi duyệt ảnh tham chiếu: "
                        + String.join(" · ", look));
        }
        // bộ giữ bối cảnh / vị trí đồ vật / hướng nhìn luôn áp dụng ở Omni (RulesStore.OMNI_ALWAYS)
        String ruleBlock = rules.omniBlock(p.rules());
        String claudeMd = Files.readString(root.resolve("CLAUDE.md"), StandardCharsets.UTF_8);
        // KHÓA THOẠI mọi chế độ (08/12/2026): kịch bản nhập hay bản Writer đã duyệt đều là chữ bên kịch bản duyệt; app còn kiểm bằng máy (DialogueLock)
        boolean keepDialogue = true;
        String system = systemPrompt(claudeMd, claude.useCli(), keepDialogue)
                + "\n\n===== CONTENT COMPLIANCE (applies to every prompt, plan, description and reference you write) =====\n" + ruleBlock;
        String lastStageText = null;
        int sameStage = 0;
        int fidelityRounds = 0;
        int lockFixes = 0;
        String propSummary = "";

        for (int round = 1; round <= MAX_ROUNDS; round++) {
            checkCancel(job);
            checkBudget(job, s);
            if (!p.film.isBlank()) { applyPromptStyle(job, root, p); applySegmentLength(job, root, p); }
            // KHÓA THOẠI: bản sao kịch bản mà Claude làm việc phải còn đúng từng câu thoại của kịch bản gốc (kiểm sau mỗi lượt Claude)
            if (DialogueLock.available(root, p.film)) {
                DialogueLock.Report dl;
                try {
                    dl = DialogueLock.scan(root, p.film, false, job);
                } catch (Exception e) {
                    dl = null;
                    job.log("error", "🔒 Không kiểm được khóa thoại của bản sao kịch bản: " + e.getMessage() + " (bước giao vẫn kiểm lại và chặn nếu sai)");
                }
                if (dl != null && !dl.changedInCopy().isEmpty()) {
                    job.log("error", "🔒 Khóa thoại: " + dl.changedInCopy().size() + " câu thoại trong bản sao input-" + p.film
                            + "/ khác kịch bản gốc — yêu cầu Claude trả về nguyên văn (lần " + (lockFixes + 1) + "/2).");
                    if (++lockFixes > 2) {
                        job.status = Job.Status.PAUSED;
                        job.message = "Khóa thoại: Claude không trả được " + dl.changedInCopy().size() + " câu thoại về nguyên văn kịch bản sau 2 lần. "
                                + "Xem production-" + p.film + "/" + DialogueLock.MD + ", sửa tay hoặc sửa câu đó trong kịch bản của bạn.";
                        DialogueLock.write(dl, root.resolve("production-" + p.film));
                        job.log("error", job.message);
                        return;
                    }
                    runAgent(job, root, node, system, DialogueLock.restoreTask(p.film, dl), s, "khóa thoại", null, p.film, "FIX");
                    continue;
                }
            }
            // giữ mã ảnh của biên kịch: ghim số ảnh outfit ngay khi SPECS đã viết outfit, trước bản build/giao đầu tiên
            if (kb && !p.film.isBlank()) KbCodes.pin(job, root.resolve("production-" + p.film), store.inputDir(projectId), !p.deliveredTo.isBlank());
            // quy tắc ảnh đạo cụ v5 (14/12/2026): báo số đạo cụ có ảnh mỗi khi bước SPECS đổi danh sách
            if (!p.film.isBlank()) {
                String sum = WriterProps.imageSummary(root.resolve("production-" + p.film), store.inputDir(projectId));
                if (!sum.isEmpty() && !sum.equals(propSummary)) { job.log("info", sum); propSummary = sum; }
            }
            List<String> cmd = new ArrayList<>(List.of(node, "run-pipeline.mjs"));
            if (p.film.isBlank()) cmd.addAll(List.of("--script", script.toString(), "--characters", chars.toString()));
            else cmd.add(p.film);
            job.stage = "Chạy pipeline (vòng " + round + ")";
            job.log("stage", "▶ node run-pipeline.mjs " + (p.film.isBlank() ? "--script … --characters …" : p.film));
            AgentTools.ProcResult r = AgentTools.exec(cmd, root, job, 60);
            checkCancel(job);
            job.log("pipeline", AgentTools.tail(r.out(), 6000));

            if (p.film.isBlank()) {
                Matcher m = Pattern.compile("\\[([^\\]\\s]+)\\] ===").matcher(r.out());
                if (m.find()) {
                    p.film = m.group(1);
                    store.save(p);
                    job.log("info", "Tên phim trong pipeline: " + p.film);
                    // kiểu prompt phải đặt trước khi viết plan (ghim của template có sẵn ngay khi tạo phim)
                    applyPromptStyle(job, root, p);
                    applySegmentLength(job, root, p);
                }
            }
            String stage = match(r.out(), "^STAGE: (\\w+)");
            if (stage != null) job.stage = "Bước " + stage;
            p.omniStage = r.code() == 0 ? "DONE" : stage == null ? "EXIT " + r.code() : stage;
            store.save(p);
            boolean repeat = stageBlock(r.out()).equals(lastStageText);
            appendStat(projectId, p.omniStage, r.code(), repeat, job.cost);

            if (r.code() == 0) {
                // ĐỘ PHỦ KỊCH BẢN (13/12/2026): prompt phải tả đủ hành động / chữ trên màn hình / chỉ dẫn diễn xuất của kịch bản trước khi giao
                FidelityCheck.Result fr = null;
                if (s.fidelityCheck) {
                    boolean strict = "SCRIPT".equals(p.mode) || kb;
                    try {
                        fr = fidelity.check(job, root, p.film, strict, p.rules(), () -> checkBudget(job, s));
                    } catch (ClaudeService.CancelledException | ClaudeCli.RateLimitPause | BudgetPause e) {
                        throw e;
                    } catch (Exception e) {
                        job.log("error", "⚠ Không kiểm được độ phủ kịch bản: " + e.getMessage() + " — vẫn giao, nhưng chưa có báo cáo độ phủ.");
                    }
                    if (fr != null) {
                        FidelityCheck.write(fr, root.resolve("production-" + p.film));
                        List<FidelityCheck.Problem> block = fr.blocking();
                        job.log(block.isEmpty() ? "info" : "error", "🎯 Độ phủ kịch bản: " + fr.summary()
                                + " (chấm " + fr.scenesJudged() + " cảnh, dùng lại " + fr.scenesCached() + " cảnh đã chấm)");
                        if (!block.isEmpty() && fidelityRounds < FidelityCheck.MAX_FIX_ROUNDS) {
                            fidelityRounds++;
                            job.stage = "Sửa độ phủ kịch bản (vòng " + fidelityRounds + "/" + FidelityCheck.MAX_FIX_ROUNDS + ")";
                            job.log("stage", "▶ Giao Claude sửa plan cho " + block.size() + " chỗ chưa khớp kịch bản (vòng " + fidelityRounds + "/" + FidelityCheck.MAX_FIX_ROUNDS + ").");
                            int part = 0;
                            for (List<FidelityCheck.Problem> batch : FidelityCheck.fixBatches(block, 4)) {
                                checkCancel(job);
                                checkBudget(job, s);
                                runAgent(job, root, node, system, FidelityCheck.fixTask(p.film, batch), s, "độ phủ " + (++part), null, p.film, "FIX");
                            }
                            appendHandoff(root, p.film, "Độ phủ kịch bản vòng " + fidelityRounds + ": giao sửa " + block.size() + " chỗ.");
                            continue;
                        }
                        if (!block.isEmpty() && strict && !p.fidelityAccept) {
                            job.status = Job.Status.PAUSED;
                            job.message = "Độ phủ kịch bản: sau " + FidelityCheck.MAX_FIX_ROUNDS + " vòng sửa vẫn còn " + block.size()
                                    + " chỗ prompt chưa khớp kịch bản có sẵn — chưa giao. Xem production-" + p.film + "/" + FidelityCheck.MD
                                    + ". Bấm Tiếp tục để sửa thêm, hoặc bật \"Giao dù còn lệch\" của dự án.";
                            job.log("error", job.message);
                            return;
                        }
                    }
                }
                deliver(job, root, p, fr);
                return;
            }
            if (r.code() == 3) throw new IllegalStateException("Máy thiếu Node/Python/openpyxl. Chạy `node setup-check.mjs` trong thư mục pipeline.");
            if (r.code() != 10 && r.code() != 2)
                throw new IllegalStateException("Pipeline lỗi (exit " + r.code() + "). Xem log phía trên.");
            if (p.film.isBlank())
                throw new IllegalStateException("Không xác định được tên phim từ output của pipeline.");

            // cùng một yêu cầu lặp lại nhiều lần: Claude không xử lý được, dừng để người dùng xem
            String key = stageBlock(r.out());
            sameStage = key.equals(lastStageText) ? sameStage + 1 : 0;
            lastStageText = key;
            if (sameStage >= 3) {
                job.status = Job.Status.PAUSED;
                job.message = "Bước " + stage + " lặp lại 4 lần mà chưa qua. Xem log, chỉnh tay hoặc bấm Tiếp tục.";
                job.log("error", job.message);
                appendHandoff(root, p.film, "Dừng: bước " + stage + " lặp lại 4 lần với cùng yêu cầu.\n\n```\n" + AgentTools.tail(key, 3000) + "\n```");
                return;
            }

            String task = (r.code() == 2
                    ? "The pipeline stopped with EXIT 2: it needs a decision from the USER. Read the message, inspect what you need, then ask the user a clear question in Vietnamese and apply the answer (e.g. edit the input copy in input-" + p.film + "/, never the originals).\n\n"
                    : "The pipeline stopped with EXIT 10. Do exactly the work described under VIỆC CỦA CLAUDE below.\n\n")
                    + (keepDialogue ? "DIALOGUE LOCK (Kịch bản có sẵn): Never modify, rewrite, shorten, or remove any spoken dialogue line — keep every spoken line word-for-word as in the user's script.\n\n" : "")
                    + ("SPEAKERS".equals(stage) ? SPEAKERS_NOTE.replace("<film>", p.film) : "")
                    + ("PLANS".equals(stage) || "FIX".equals(stage) ? FIDELITY_RULES : "")
                    + ("SPECS".equals(stage) ? WriterProps.specsNote(store.inputDir(projectId)) : "") // đạo cụ của biên kịch / danh mục cầu nối (03/12/2026)
                    + "Film: " + p.film + "\nWorkspace: production-" + p.film + "/\n\n--- pipeline output ---\n"
                    + AgentTools.tail(r.out(), 60_000);
            if ("PLANS".equals(stage) && r.code() == 10 && s.parallelWorkers > 1
                    && runPlansParallel(job, root, node, system, p.film, s, keepDialogue)) continue;
            if ("STAGING".equals(stage) && r.code() == 10 && s.parallelWorkers > 1
                    && runSceneStageParallel(job, root, node, system, p.film, s, stage, r.out())) continue;
            runAgent(job, root, node, system, task, s, "", null, p.film, stage == null ? "" : stage);
        }
        job.status = Job.Status.PAUSED;
        job.message = "Đã chạy " + MAX_ROUNDS + " vòng mà chưa xong. Bấm Tiếp tục để chạy tiếp.";
        job.log("error", job.message);
    }


    // ------------------------------------------------------------------ nhánh Seedance (13/12/2026)

    static final String SEEDANCE_RULES = """
            SCRIPT FIDELITY (PAM Studio, checked after export): every action beat of the script must be played in the shot plan of the segment that \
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
                + "- Write or fix ONLY the files PENDING.md lists, inside films/" + slug + "/: references/references.json, references/performance.json, "
                + "contracts/*.json, segments/*/rhythm.json, segments/*/shots.json (and script-errata.json never). Read each file's brief in films/" + slug + "/briefs/ first.\n"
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
    void runSeedance(Job job, Project p, boolean fresh) throws Exception {
        Settings s = settings.get();
        Path root = Engines.seedance(s);
        if (!Seedance.engineOk(root)) throw new IllegalStateException("Không thấy engine Seedance ở " + root + " (src/cli.mjs).");
        String node = findNode();
        String python = Env.python();
        if (fresh) { p.film = ""; p.deliveredTo = ""; p.omniStage = ""; store.save(p); }
        Path script = store.inputDir(p.id).resolve(ProjectStore.SCRIPT);
        Path chars = store.inputDir(p.id).resolve(ProjectStore.CHARACTERS);
        if (p.film.isBlank() && (!Files.exists(script) || !Files.exists(chars) || Files.size(script) < 50 || Files.size(chars) < 20))
            throw new IllegalStateException("Chưa có kịch bản hoặc danh sách nhân vật trong input/ của dự án. Duyệt kịch bản Writer (cầu nối) hoặc dán kịch bản có sẵn trước.");
        if (rules.block(p.rules()).isBlank()) throw new IllegalStateException("Chưa chọn bộ quy chuẩn nội dung nào — quy chế làm video bắt buộc ở mọi bước.");
        String route = Seedance.route(p);
        int sec = Seedance.clipSeconds(p);
        job.log("stage", "▶ Nhánh " + Seedance.label(p.videoEngine) + " · clip tối đa " + sec + " s · tối đa 4 cảnh / clip, nối qua tập, không trần ký tự prompt");

        if (p.film.isBlank()) {
            job.stage = "Seedance: chuẩn bị kịch bản";
            Seedance.Prepared pr = Seedance.prepare(store.dir(p.id), script, chars);
            for (String w : pr.conv().warnings()) job.log("error", "⚠ Chuyển định dạng: " + w);
            String slug = Seedance.slug(p, root);
            String film = "films/" + slug;
            AgentTools.ProcResult r = AgentTools.exec(List.of(node, "src/cli.mjs", "init", film, "--script", pr.script().toString(),
                    "--characters", pr.characters().toString(), "--title", p.name == null ? slug : p.name), root, job, 5);
            job.log("pipeline", AgentTools.tail(r.out(), 3000));
            if (r.code() != 0 || r.out().isBlank()) throw new IllegalStateException("Seedance init lỗi (exit " + r.code() + "): " + (r.out().isBlank() ? "engine không in gì — đường dẫn engine có junction/ổ ảo?" : AgentTools.tail(r.out(), 800)));
            p.film = slug;
            p.omniStage = "INTAKE";
            store.save(p);
            r = AgentTools.exec(List.of(node, "src/cli.mjs", "overview", film), root, job, 5);
            job.log("pipeline", AgentTools.tail(r.out(), 3000));
            Path fd = Seedance.filmDir(root, slug);
            if (r.code() != 0) {
                String rep = Files.isRegularFile(fd.resolve("work/INTAKE-REPORT.md")) ? Files.readString(fd.resolve("work/INTAKE-REPORT.md"), StandardCharsets.UTF_8) : r.out();
                p.film = ""; store.save(p);
                throw new IllegalStateException("Seedance không đọc được kịch bản (bước nhập). " + AgentTools.tail(rep, 1500));
            }
            // khóa thoại: Seedance phải đọc đúng từng câu thoại của kịch bản dự án
            List<String> bad = Seedance.dialogueMismatch(pr.conv().cueTexts(), Seedance.lineTexts(fd));
            if (!bad.isEmpty()) {
                p.film = ""; store.save(p);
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
        String claudeMd = Files.readString(root.resolve("CLAUDE.md"), StandardCharsets.UTF_8);
        String system = seedanceSystem(claudeMd, claude.useCli(), slug)
                + "\n\n===== CONTENT COMPLIANCE (applies to every reference, contract, plan and prompt you write) =====\n" + rules.omniBlock(p.rules());
        // ảnh người dùng đã để vào thư mục giao (Ảnh tham chiếu) → references/<ID>.png của phim
        if (p.deliveredTo != null && !p.deliveredTo.isBlank()) {
            int n = Seedance.syncImages(Path.of(p.deliveredTo).resolve("Ảnh tham chiếu"), fd.resolve("references"), python, job);
            if (n > 0) job.log("info", "🖼 Đã đưa " + n + " ảnh tham chiếu mới vào phim (references/<ID>.png).");
        }
        String lastPending = null;
        int same = 0, exportFixes = 0, fidelityRounds = 0, crashFixes = 0;
        for (int round = 1; round <= MAX_ROUNDS; round++) {
            checkCancel(job);
            checkBudget(job, s);
            job.stage = "Seedance: chạy pipeline (vòng " + round + ")";
            job.log("stage", "▶ node src/cli.mjs run " + film);
            AgentTools.ProcResult r = AgentTools.exec(List.of(node, "src/cli.mjs", "run", film), root, job, 60);
            checkCancel(job);
            job.log("pipeline", AgentTools.tail(r.out(), 4000));
            if (r.code() == 0 && r.out().isBlank()) throw new IllegalStateException("Seedance run không in gì (engine không chạy) — kiểm lại đường dẫn engine.");
            String pending = Files.isRegularFile(fd.resolve("PENDING.md")) ? Files.readString(fd.resolve("PENDING.md"), StandardCharsets.UTF_8) : "";
            p.omniStage = r.code() == 0 ? "EXPORT" : Seedance.stageOf(pending, r.code());
            store.save(p);
            appendStat(p.id, p.omniStage, r.code(), pending.equals(lastPending), job.cost);
            if (r.code() == 0) {
                job.stage = "Seedance: xuất 2 file Excel";
                if (python.isBlank()) throw new IllegalStateException("Không tìm thấy Python (cần openpyxl + Pillow) để xuất Excel.");
                AgentTools.ProcResult x1 = AgentTools.exec(List.of(python, "-I", "tools/export_reference_xlsx.py", film, film + "/handoff/" + slug + "-reference-prompts.xlsx"), root, job, 10);
                AgentTools.ProcResult x2 = x1.code() == 0 ? AgentTools.exec(List.of(python, "-I", "tools/export_video_xlsx.py", film), root, job, 10) : x1;
                job.log("pipeline", AgentTools.tail(x1.out() + "\n" + (x2 == x1 ? "" : x2.out()), 3000));
                if (x1.code() != 0 || x2.code() != 0) {
                    if (++exportFixes > 2) throw new IllegalStateException("Xuất Excel bị từ chối 2 lần: " + AgentTools.tail((x2 == x1 ? x1 : x2).out(), 800));
                    runAgent(job, root, node, system, "The Excel export refused to write. Fix the cause it names (only in the files you may write), then stop; the app re-runs the pipeline and the export.\n\n"
                            + AgentTools.tail((x2 == x1 ? x1 : x2).out(), 20_000), s, "xuất Excel", film, slug, "FIX");
                    continue;
                }
                String propSum = Seedance.propImageSummary(fd); // quy tắc ảnh đạo cụ v5 (14/12/2026)
                if (!propSum.isEmpty()) job.log("info", propSum);
                // độ phủ kịch bản (chữ trên màn hình bằng máy + hành động / diễn xuất do Claude chấm), như nhánh Omni
                FidelityCheck.Result fr = null;
                if (s.fidelityCheck) {
                    boolean strict = "SCRIPT".equals(p.mode) || KbCodes.codes(store.inputDir(p.id)) != null;
                    try {
                        fr = fidelity.checkSeedance(job, fd, strict, p.rules(), () -> checkBudget(job, s));
                    } catch (ClaudeService.CancelledException | ClaudeCli.RateLimitPause | BudgetPause e) {
                        throw e;
                    } catch (Exception e) {
                        job.log("error", "⚠ Không kiểm được độ phủ kịch bản: " + e.getMessage() + " — vẫn giao, nhưng chưa có báo cáo độ phủ.");
                    }
                    if (fr != null) {
                        FidelityCheck.write(fr, fd);
                        List<FidelityCheck.Problem> block = fr.blocking();
                        job.log(block.isEmpty() ? "info" : "error", "🎯 Độ phủ kịch bản: " + fr.summary());
                        if (!block.isEmpty() && fidelityRounds < FidelityCheck.MAX_FIX_ROUNDS) {
                            fidelityRounds++;
                            job.stage = "Sửa độ phủ kịch bản (vòng " + fidelityRounds + "/" + FidelityCheck.MAX_FIX_ROUNDS + ")";
                            int part = 0;
                            for (List<FidelityCheck.Problem> batch : FidelityCheck.fixBatches(block, 4)) {
                                checkCancel(job);
                                checkBudget(job, s);
                                runAgent(job, root, node, system, FidelityCheck.seedanceFixTask(slug, batch), s, "độ phủ " + (++part), film, slug, "FIX");
                            }
                            continue;
                        }
                        if (!block.isEmpty() && strict && !p.fidelityAccept) {
                            job.status = Job.Status.PAUSED;
                            job.message = "Độ phủ kịch bản: sau " + FidelityCheck.MAX_FIX_ROUNDS + " vòng sửa vẫn còn " + block.size()
                                    + " chỗ prompt chưa khớp kịch bản có sẵn — chưa giao. Xem films/" + slug + "/" + FidelityCheck.MD
                                    + ". Bấm Tiếp tục để sửa thêm, hoặc bật \"Giao dù còn lệch\" của dự án.";
                            job.log("error", job.message);
                            return;
                        }
                    }
                }
                deliverSeedance(job, p, fd, fr);
                return;
            }
            if (r.code() != 10 && r.code() != 11) {
                // engine crash khi đọc file Claude viết (vd. "ladder": null → TypeError ở validateDna, tự kiểm 13/12/2026): giao Claude sửa, tối đa 2 lần
                boolean crash = r.out().matches("(?s).*\\b(TypeError|ReferenceError|RangeError|SyntaxError)\\b.*") && r.out().contains("at ");
                if (crash && ++crashFixes <= 2) {
                    job.log("error", "⚠ Engine Seedance dừng vì lỗi đọc file (exit " + r.code() + ") — giao Claude sửa file gây lỗi (lần " + crashFixes + "/2).");
                    runAgent(job, root, node, system, "The pipeline CRASHED (exit " + r.code() + ") while validating files you wrote. The stack trace below names the "
                            + "validator; find the field in your files (references/performance.json, references/references.json, contracts/*.json, segments/*/*.json) that has "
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
                case "RHYTHM" -> "rhythm map";
                case "SHOTS" -> "shot plan";
                case "FIX" -> "sửa file bị engine từ chối";
                default -> "việc của Claude";
            } + (owed.isEmpty() ? "" : " (" + owed.size() + " file)");
            String task = (r.code() == 11 ? "The pipeline stopped with EXIT 11: a file you wrote failed validation or lint. Fix exactly the named file(s) as PENDING.md says.\n\n"
                    : "The pipeline stopped with EXIT 10: write every owed file listed in PENDING.md from its brief (briefs/), in the order the pipeline asks.\n\n")
                    + "Film: " + film + "\n\n--- PENDING.md ---\n" + AgentTools.tail(pending, 40_000)
                    + "\n\n--- run output ---\n" + AgentTools.tail(r.out(), 8_000);
            runAgent(job, root, node, system, task, s, "", film, slug, p.omniStage);
        }
        job.status = Job.Status.PAUSED;
        job.message = "Seedance: đã chạy " + MAX_ROUNDS + " vòng mà chưa xong. Bấm Tiếp tục để chạy tiếp.";
        job.log("error", job.message);
    }

    private void deliverSeedance(Job job, Project p, Path fd, FidelityCheck.Result fr) throws Exception {
        Settings s = settings.get();
        Path dest = p.deliverDest(s.deliverRoot);
        Files.createDirectories(dest);
        tidyDelivery(dest);
        Path extra = extraDir(dest);
        Map<String, Object> d = Seedance.deliver(fd, dest, extra);
        Path checks = extra.resolve(CHECKS_DIR);
        Files.createDirectories(checks);
        if (fr != null) try {
            FidelityCheck.write(fr, checks);
        } catch (Exception e) {
            job.log("error", "Không ghi được báo cáo độ phủ: " + e.getMessage());
        }
        try {
            Path wroteDocx = ScriptDocx.write(scriptForDelivery(p), p.name, extra.resolve("Kịch bản.docx"));
            job.log("info", "Đã kèm " + wroteDocx.getFileName());
        } catch (Exception e) {
            job.log("error", "Không tạo được Kịch bản.docx: " + e.getMessage());
        }
        List<String> open = Seedance.openDecisions(fd);
        if (!open.isEmpty()) job.log("error", "📝 Còn " + open.size() + " quyết định chờ chủ dự án (DECISIONS.md, trong Tài liệu phụ/Seedance) — các clip liên quan chưa được render.");
        p.deliveredTo = dest.toString();
        p.omniStage = "DONE";
        store.save(p);
        String video = String.valueOf(d.get("video"));
        if (!video.isBlank()) try {
            int segs = renders.init(p, dest.resolve(video));
            job.log("info", "Bảng render: " + segs + " clip (tab Giao & Render).");
        } catch (Exception e) {
            job.log("error", "Không lập được bảng render: " + e.getMessage());
        }
        job.stage = "Hoàn tất";
        job.message = "Đã giao " + ((List<?>) d.get("files")).size() + " file Excel Seedance (" + d.get("prompts") + " prompt) vào " + dest;
        job.log("stage", "✅ " + job.message + String.format("  ·  Chi phí lần chạy ≈ $%.2f", job.cost));
        job.status = Job.Status.DONE;
    }

    // ------------------------------------------------------------------ bước PLANS chạy song song

    /**
     * PLANS (phần tốn nhất): pilot làm cảnh đầu trong workspace chính và ghi PILOT-LESSONS.md; sau đó mỗi cảnh còn lại giao cho
     * một Claude riêng trong bản sao riêng, chạy theo đợt (Cài đặt: parallelWorkers, CLAUDE.md gợi ý 5–8). Trả về false nếu không
     * nên chạy song song (phim ngắn / có file plan hỏng cần một agent sửa tuần tự).
     * Khác bản cũ: chạm hạn mức gói Claude thì dừng cả đợt (không sinh worker mới để rồi chết ngay); worker lỗi giữa chừng mà file
     * plan của nó đã qua --check thì vẫn gộp về; worker chỉ đọc plan của pilot làm mẫu (không đọc mọi plan đã xong).
     */
    private boolean runPlansParallel(Job job, Path root, String node, String system, String film, Settings s, boolean keepDialogue) throws Exception {
        Path ws = root.resolve("production-" + film);
        AgentTools.ProcResult st = AgentTools.exec(List.of(node, "tools/plan-status.mjs", "--json"), ws, job, 5);
        JsonNode j;
        try {
            String out = st.out();
            j = JSON.readTree(out.substring(out.indexOf('{'), out.lastIndexOf('}') + 1));
        } catch (Exception e) {
            job.log("info", "Không đọc được plan-status, làm tuần tự.");
            return false;
        }
        if (j.path("problems").size() > 0) return false; // có file plan hỏng: để một agent sửa tuần tự
        LinkedHashMap<String, List<String>> scenes = new LinkedHashMap<>();
        Map<String, Integer> weight = new LinkedHashMap<>();
        for (JsonNode r : j.path("runs")) {
            scenes.computeIfAbsent(r.path("scene").asText(), k -> new ArrayList<>())
                    .add(r.path("from").asText() + "-" + r.path("to").asText() + " (" + r.path("count").asText() + " segment)");
            weight.merge(r.path("scene").asText(), Math.max(1, r.path("count").asInt(1)), Integer::sum);
        }
        if (scenes.size() <= 1) return false;

        String pilotScene = pilotScene(ws);
        if (j.path("planned").asInt(0) == 0 || pilotScene == null) {
            String scene = scenes.keySet().iterator().next();
            job.stage = "Bước PLANS — pilot cảnh " + scene;
            job.log("stage", "▶ Pilot: một Claude làm cảnh " + scene + " trước để rút bài học gate, sau đó các cảnh còn lại chạy song song.");
            runAgent(job, root, node, system, workerTask(film, scene, scenes.get(scene), "production-" + film, true, null, keepDialogue), s,
                    "pilot " + scene, null, film, "PLANS");
            appendHandoff(root, film, "Pilot cảnh " + scene + " xong (xem planning/PILOT-LESSONS.md).");
            return true;
        }

        // Gom cảnh cho worker (đo 21/11: worker 1 cảnh ~1 segment tốn phần nền ~60k token như worker lớn; worker 17 segment
        // tốn $7,5 và kéo dài cả đợt): mỗi worker ~PLANS_PACK segment, cảnh to không tách (engine: mỗi cảnh một file), việc to chạy trước.
        List<List<String>> groups = pack(new ArrayList<>(scenes.keySet()), weight, PLANS_PACK);
        int n = Math.min(s.parallelWorkers, groups.size());
        job.stage = "Bước PLANS — " + scenes.size() + " cảnh / " + groups.size() + " worker, " + n + " Claude song song";
        job.log("stage", "▶ Chạy song song: " + scenes.size() + " cảnh còn thiếu plan → " + groups.size() + " worker (~" + PLANS_PACK
                + " segment/worker, việc to chạy trước), " + n + " Claude cùng lúc (mẫu: plan pilot " + pilotScene + ").");
        String run = Long.toString(System.currentTimeMillis() % 1_000_000, 36);
        ExecutorService pool = Executors.newFixedThreadPool(n);
        AtomicInteger done = new AtomicInteger();
        AtomicBoolean stopNew = new AtomicBoolean(false);
        List<String> merged = java.util.Collections.synchronizedList(new ArrayList<>());
        List<String> failed = java.util.Collections.synchronizedList(new ArrayList<>());
        List<Future<?>> futures = new ArrayList<>();
        for (List<String> group : groups) {
            futures.add(pool.submit(() -> {
                String label = String.join("+", group);
                if (stopNew.get() || job.cancelRequested) return null;
                String name = "ss" + run + "-" + group.get(0).replaceAll("[^A-Za-z0-9._-]", "_") + (group.size() > 1 ? "-x" + group.size() : "");
                Path base = root.resolve("work").resolve(film + "-" + name);
                String copy = "work/" + film + "-" + name + "/production-" + film;
                try {
                    checkCancel(job);
                    checkBudget(job, s);
                    authorCopy(job, root, node, film, name);
                    String abs = root.resolve(copy).toAbsolutePath().normalize().toString().replace('\\', '/');
                    Map<String, List<String>> mine = new LinkedHashMap<>();
                    for (String sc : group) mine.put(sc, scenes.get(sc));
                    String task = workerTask(film, mine, copy, false, pilotScene, keepDialogue)
                            + "\nShell note: for Bash commands always cd with the ABSOLUTE path: cd \"" + abs + "\" (the shell may already be inside your copy, so a relative cd fails).";
                    boolean ok = false;
                    try {
                        runAgent(job, root, node, system, task, s, label, copy, film, "PLANS");
                        ok = true;
                    } catch (ClaudeCli.RateLimitPause | BudgetPause | ClaudeService.CancelledException stop) {
                        if (!(stop instanceof ClaudeService.CancelledException)) stopNew.set(true);
                        // việc đã làm xong trước khi bị ngắt vẫn được giữ: chỉ gộp các cảnh mà file plan đã qua --check
                        if (!job.cancelRequested) salvageAndMerge(job, root, node, film, group, copy, name, merged);
                        throw stop;
                    } catch (Exception err) {
                        job.log("error", "[" + label + "] worker lỗi: " + err.getClass().getSimpleName() + ": " + err.getMessage());
                        if (!salvageAndMerge(job, root, node, film, group, copy, name, merged)) failed.addAll(group);
                        return null;
                    }
                    if (ok) mergeCopy(job, root, node, film, label, name, merged, group);
                    job.stage = "Bước PLANS — song song: " + done.addAndGet(group.size()) + "/" + scenes.size() + " cảnh xong";
                    return null;
                } finally {
                    removeCopy(job, root, base);
                }
            }));
        }
        pool.shutdown();
        RuntimeException stop = null;
        for (var f : futures) {
            try {
                f.get();
            } catch (java.util.concurrent.ExecutionException ex) {
                Throwable c = ex.getCause();
                if (c instanceof ClaudeCli.RateLimitPause || c instanceof BudgetPause || c instanceof ClaudeService.CancelledException) {
                    if (stop == null || c instanceof ClaudeCli.RateLimitPause) stop = (RuntimeException) c;
                } else job.log("error", "Một worker lỗi: " + c.getClass().getSimpleName() + ": " + c.getMessage() + " (cảnh đó sẽ được làm lại ở vòng sau)");
            }
        }
        appendHandoff(root, film, "Đợt song song " + run + ": gộp " + merged.size() + "/" + scenes.size() + " cảnh"
                + (merged.isEmpty() ? "" : " (" + String.join(", ", merged) + ")")
                + (failed.isEmpty() ? "" : "\n- Chưa xong, làm lại ở vòng sau: " + String.join(", ", failed))
                + (stop instanceof ClaudeCli.RateLimitPause ? "\n- Tạm dừng: gói Claude chạm hạn mức." : stop instanceof BudgetPause ? "\n- Tạm dừng: chạm giới hạn chi phí." : ""));
        if (stop != null) throw stop;
        job.log("info", "Đợt song song xong: " + merged.size() + "/" + scenes.size() + " cảnh đã gộp. Chạy lại pipeline để kiểm tra.");
        return true;
    }

    /** Cảnh pilot = cảnh có PILOT-LESSONS.md nói tới, lấy theo file plan cũ nhất trong planning/full-plan/ (null nếu chưa có). */
    private static String pilotScene(Path ws) {
        Path dir = ws.resolve("planning").resolve("full-plan");
        if (!Files.isRegularFile(ws.resolve("planning").resolve("PILOT-LESSONS.md")) || !Files.isDirectory(dir)) return null;
        try (var s = Files.list(dir)) {
            return s.filter(f -> f.getFileName().toString().matches("sc-.+\\.mjs"))
                    .min((a, b) -> {
                        try { return Files.getLastModifiedTime(a).compareTo(Files.getLastModifiedTime(b)); } catch (Exception e) { return 0; }
                    })
                    .map(f -> f.getFileName().toString().replaceAll("^sc-|\\.mjs$", "")).orElse(null);
        } catch (Exception e) {
            return null;
        }
    }

    /** Số segment mục tiêu cho một worker PLANS (gom cảnh nhỏ; cảnh to hơn vẫn đi một mình — engine: mỗi cảnh một file). */
    static final int PLANS_PACK = 6;
    /** Số segment mục tiêu cho một worker STAGING (việc nhẹ hơn PLANS). */
    static final int STAGE_PACK = 10;

    /**
     * Gom cảnh thành nhóm việc: xếp cảnh theo số segment giảm dần, mỗi cảnh vào nhóm đầu tiên còn chỗ (≤ cap), cảnh to hơn cap
     * đứng một nhóm. Trả về nhóm to trước (việc dài chạy trước để đợt song song không bị một cảnh to kéo dài ở cuối).
     * Thứ tự cảnh trong mỗi nhóm giữ theo thứ tự phim.
     */
    static List<List<String>> pack(List<String> order, Map<String, Integer> weight, int cap) {
        List<String> bySize = new ArrayList<>(order);
        bySize.sort((a, b) -> Integer.compare(weight.getOrDefault(b, 1), weight.getOrDefault(a, 1)));
        List<List<String>> groups = new ArrayList<>();
        List<Integer> load = new ArrayList<>();
        for (String sc : bySize) {
            int w = weight.getOrDefault(sc, 1);
            int at = -1;
            for (int i = 0; i < groups.size(); i++) if (load.get(i) + w <= cap) { at = i; break; }
            if (at < 0) { groups.add(new ArrayList<>()); load.add(0); at = groups.size() - 1; }
            groups.get(at).add(sc);
            load.set(at, load.get(at) + w);
        }
        for (List<String> g : groups) g.sort(java.util.Comparator.comparingInt(order::indexOf));
        List<Integer> idx = new ArrayList<>();
        for (int i = 0; i < groups.size(); i++) idx.add(i);
        idx.sort((a, b) -> Integer.compare(load.get(b), load.get(a)));
        List<List<String>> out = new ArrayList<>();
        for (int i : idx) out.add(groups.get(i));
        return out;
    }

    private static String workerTask(String film, String scene, List<String> ranges, String copy, boolean pilot, String pilotScene, boolean keepDialogue) {
        Map<String, List<String>> one = new LinkedHashMap<>();
        one.put(scene, ranges);
        return workerTask(film, one, copy, pilot, pilotScene, keepDialogue);
    }

    private static String workerTask(String film, Map<String, List<String>> scenes, String copy, boolean pilot, String pilotScene, boolean keepDialogue) {
        String lessons = "production-" + film + "/planning/PILOT-LESSONS.md";
        StringBuilder list = new StringBuilder();
        for (var e : scenes.entrySet()) list.append("- ").append(e.getKey()).append(": ").append(String.join(", ", e.getValue())).append('\n');
        boolean many = scenes.size() > 1;
        return (pilot
                ? "You are the PILOT plan author. Write the creative plan for the FIRST scene only, so the other scenes can be written in parallel afterwards from your lessons.\n"
                : "You are one of several plan authors working IN PARALLEL. Your ONLY job is the creative plan for " + (many ? "the " + scenes.size() + " scenes" : "ONE scene") + " below.\n")
                + "Film: " + film + "\nScene(s) and segments (allIndex ranges):\n" + list
                + "Your workspace: " + copy + "/" + (pilot ? " (the main workspace)" : " (your private copy; its planning/full-plan/ starts empty)") + "\n\n"
                + "Steps:\n"
                + "1. Read " + copy + "/planning/AUTHOR-BRIEF.md carefully (the author rules) — once, it applies to all your scenes. "
                + "Read the reference pages it marks (performance.md, director-craft.md). "
                + "Its 'Work dir' / cd lines name the main workspace: ignore them and run every command in " + copy + "/. "
                + (pilot ? "\n" : " Also read " + lessons + " and, as the one worked example, the pilot's finished plan production-" + film
                + "/planning/full-plan/sc-" + pilotScene + ".mjs (read only; do not read the other finished plans).\n")
                + "2. For each of your scenes, look at its segments: run `node tools/_show-full.mjs <from> <to>` in " + copy + " for each range.\n"
                + "3. Write ONE file per scene: " + copy + "/planning/full-plan/sc-<SCENE>.mjs with a plan for every segment of that scene and nothing else.\n"
                + "4. Check each file: `node tools/build-full-video-prompts.mjs --check planning/full-plan/sc-<SCENE>.mjs` in " + copy + ". "
                + "Read ALL the failures it reports and fix them together in one pass before checking again; repeat until it passes. "
                + "Then, before you finish the scene, compare it with the script yourself (SCRIPT FIRST): for every segment, go down the beats "
                + "_show-full printed and tick each ACTION beat off against the cut that shows it, in script order, in the script's own terms (who does "
                + "what, to whom, with what); follow each line's direction in parentheses; add no event the script does not have. Fix any miss and "
                + "check again, so the app's fidelity check finds nothing to send back. "
                + (many ? "Finish and check one scene before starting the next, so finished work is kept if you are interrupted.\n" : "\n")
                + (pilot
                ? "5. Write " + lessons + ": a short list (Vietnamese or English) of the gate failures you hit and how you fixed them, plus conventions the other authors must follow for consistency.\n"
                : "")
                + (keepDialogue ? "DIALOGUE LOCK (Kịch bản có sẵn): keep every spoken dialogue line verbatim from the script — never rewrite, shorten, or drop any spoken line.\n" : "")
                + FIDELITY_RULES
                + "Do not write anything for other scenes. Do not run run-pipeline.mjs (the app merges and re-runs). End with a one-line Vietnamese summary.";
    }

    /**
     * Tạo bản sao cho tác giả bằng lệnh của engine, rồi THAY liên kết production/ (junction engine tạo) bằng bản chép thật của
     * engine (45 file nhỏ, đánh dấu .engine-copy). Lý do (đo 27/11 trên máy chạy app): Windows chặn tiến trình app đi qua junction
     * do người dùng thường tạo ("The path cannot be traversed because it contains an untrusted mount point") — Java thấy
     * production/ "không có", Claude/node trong bản sao cũng không tới được engine, và cả 47 worker PLANS chết trước khi chạy.
     * Engine gốc không bị sửa.
     */
    private void authorCopy(Job job, Path root, String node, String film, String name) throws Exception {
        synchronized (copyLock) {
            Path base = root.resolve("work").resolve(film + "-" + name);
            if (Files.exists(base, LinkOption.NOFOLLOW_LINKS)) removeCopy(job, root, base); // sót lại từ lần trước cùng tên
            AgentTools.ProcResult c = AgentTools.exec(List.of(node, "run-pipeline.mjs", film, "--author-copy", name), root, job, 10);
            if (!Files.isDirectory(base.resolve("production-" + film).resolve("planning")))
                throw new IllegalStateException("Không tạo được bản sao " + name + ": " + AgentTools.tail(c.out(), 400));
            Path eng = base.resolve("production");
            if (Files.exists(eng, LinkOption.NOFOLLOW_LINKS)) {
                if (!isLink(eng)) throw new IllegalStateException("Bản sao " + name + " có production/ không phải liên kết — không đụng tới, xóa tay " + base);
                unlink(eng);
                if (Files.exists(eng, LinkOption.NOFOLLOW_LINKS))
                    throw new IllegalStateException("Không gỡ được liên kết engine trong bản sao " + name + " (" + eng + ")");
            }
            copyTree(root.resolve("production"), eng);
            Files.writeString(eng.resolve(".engine-copy"), "copied by PAM Studio\n");
        }
    }

    /** Junction / symlink? (đọc thuộc tính của chính liên kết, không đi qua nó) */
    static boolean isLink(Path p) {
        try {
            var a = Files.readAttributes(p, java.nio.file.attribute.BasicFileAttributes.class, LinkOption.NOFOLLOW_LINKS);
            if (a.isSymbolicLink() || a.isOther()) return true;
            Object dos = Files.getAttribute(p, "dos:attributes", LinkOption.NOFOLLOW_LINKS);
            return dos instanceof Integer i && (i & 0x400) != 0; // FILE_ATTRIBUTE_REPARSE_POINT
        } catch (Exception e) {
            return true; // không đọc được: coi là liên kết để không bao giờ đi vào trong
        }
    }

    /** Gỡ liên kết (chỉ liên kết, không đụng thư mục đích). */
    private static void unlink(Path link) {
        try {
            Files.delete(link);
        } catch (Exception e) {
            try {
                new ProcessBuilder("cmd", "/c", "rmdir", link.toString()).redirectErrorStream(true).start().waitFor();
            } catch (Exception ignored) {
            }
        }
    }

    /** Xóa cây thư mục; gặp liên kết thì chỉ gỡ liên kết (Files.walk coi junction là thư mục và sẽ đi vào engine). */
    static void deleteTree(Path p) throws Exception {
        if (!Files.exists(p, LinkOption.NOFOLLOW_LINKS)) return;
        if (isLink(p)) {
            unlink(p);
            if (Files.exists(p, LinkOption.NOFOLLOW_LINKS)) throw new java.io.IOException("Không gỡ được liên kết " + p);
            return;
        }
        if (Files.isDirectory(p, LinkOption.NOFOLLOW_LINKS)) {
            List<Path> kids;
            try (var s = Files.list(p)) { kids = s.toList(); }
            for (Path k : kids) deleteTree(k);
        }
        Files.deleteIfExists(p);
    }

    /** File plan của cảnh trong bản sao đã qua --check? (để giữ việc đã xong của worker bị ngắt) */
    private boolean salvage(Job job, Path root, String node, String film, String scene, String copy) {
        try {
            Path f = root.resolve(copy).resolve("planning").resolve("full-plan").resolve("sc-" + scene + ".mjs");
            if (!Files.isRegularFile(f)) return false;
            AgentTools.ProcResult r = AgentTools.exec(List.of(node, "tools/build-full-video-prompts.mjs", "--check",
                    "planning/full-plan/sc-" + scene + ".mjs"), root.resolve(copy), null, 5);
            if (r.code() == 0) {
                job.log("info", "[" + scene + "] worker bị ngắt nhưng file plan đã qua --check — giữ lại.");
                return true;
            }
        } catch (Exception ignored) {
        }
        return false;
    }

    private void mergeCopy(Job job, Path root, String node, String film, String label, String name, List<String> merged, List<String> scenes) throws Exception {
        synchronized (copyLock) {
            AgentTools.ProcResult mg = AgentTools.exec(List.of(node, "run-pipeline.mjs", film, "--merge-author", name), root, job, 10);
            job.log(mg.code() == 0 ? "info" : "error", "[" + label + "] " + AgentTools.tail(mg.out(), 600).strip());
            if (mg.code() == 0) merged.addAll(scenes);
        }
    }

    /** Worker bị ngắt / lỗi: giữ các cảnh mà file plan đã qua --check (bỏ file chưa qua khỏi bản sao rồi mới gộp). */
    private boolean salvageAndMerge(Job job, Path root, String node, String film, List<String> group, String copy, String name,
                                    List<String> merged) {
        try {
            List<String> keep = new ArrayList<>();
            for (String sc : group) {
                Path f = root.resolve(copy).resolve("planning").resolve("full-plan").resolve("sc-" + sc + ".mjs");
                if (salvage(job, root, node, film, sc, copy)) keep.add(sc);
                else Files.deleteIfExists(f);
            }
            if (keep.isEmpty()) return false;
            mergeCopy(job, root, node, film, String.join("+", keep), name, merged, keep);
            return keep.size() == group.size();
        } catch (Exception e) {
            return false;
        }
    }

    // ------------------------------------------------------------------ STAGING chạy song song theo cảnh

    /** File nguồn mà mỗi bước ghi theo cảnh, và khóa cảnh trong file đó. */
    private record SceneFile(String file, String listKey, String mapKey) {}

    private static List<SceneFile> sceneFiles(String stage) {
        // engine 23/11/2026 bỏ bước TIMING (beat-timing.json) — chỉ còn STAGING chạy song song
        // KB Tes 3 (03/12/2026): bước STAGING còn ghi 2c prop-persistence.json, 2d scene-presence.json, 2e background-cast.json;
        // trước đây app chỉ gộp 2 file đầu nên 3 file này của các worker bị bỏ (đồ đứng yên trôi, người đứng cạnh tách, phố và quán trống người)
        return List.of(new SceneFile("scene-staging.json", "scenes", null), new SceneFile("scene-notes.json", "notes", null),
                new SceneFile("prop-persistence.json", "props", null), new SceneFile("scene-presence.json", "groups", null),
                new SceneFile("background-cast.json", "groups", null));
    }

    /** các cảnh của một mục: "scene": "EP01-S2" hoặc "scenes": ["EP01-S2", …] (prop-persistence, scene-presence) */
    static Set<String> entryScenes(JsonNode e) {
        Set<String> out = new java.util.LinkedHashSet<>();
        if (e.path("scene").isTextual()) out.add(e.path("scene").asText());
        for (JsonNode x : e.path("scenes")) if (x.isTextual()) out.add(x.asText());
        return out;
    }

    /** mục của phim chính giữ lại (không thuộc nhóm cảnh) + mục của nhóm từ bản sao, bỏ mục trùng y hệt */
    static com.fasterxml.jackson.databind.node.ArrayNode mergeList(JsonNode existing, JsonNode fromCopy, List<String> group, Set<String> got) {
        com.fasterxml.jackson.databind.node.ArrayNode out = JSON.createArrayNode();
        Set<String> seen = new java.util.HashSet<>();
        if (existing != null) for (JsonNode e : existing)
            if (java.util.Collections.disjoint(entryScenes(e), group) && seen.add(e.toString())) out.add(e);
        for (JsonNode e : fromCopy) {
            Set<String> sc = entryScenes(e);
            if (java.util.Collections.disjoint(sc, group)) continue;
            if (seen.add(e.toString())) out.add(e);
            for (String x : sc) if (group.contains(x)) got.add(x);
        }
        return out;
    }

    private static String checkCommand(String stage) {
        return "`node tools/_show-full.mjs 1` (prints any SCENE-STAGING ERROR lines) and then `node tools/build-input.mjs`";
    }

    /**
     * STAGING song song theo cảnh (cách engine cũ khuyên cho bước TIMING, nay chỉ còn STAGING).
     * mỗi worker làm vài cảnh trong bản sao riêng; app gộp đúng các mục của cảnh đó vào file nguồn của phim chính
     * (scene-staging.json + scene-notes.json theo trường "scene"). Engine không bị sửa;
     * lần chạy lại pipeline sau đó là bước kiểm — cảnh còn thiếu / sai được trả lại như thường (ít cảnh thì làm tuần tự).
     * Trả về false nếu không nên chạy song song (dưới 3 cảnh cần làm, hoặc không đọc được danh sách cảnh).
     */
    private boolean runSceneStageParallel(Job job, Path root, String node, String system, String film, Settings s,
                                          String stage, String pipelineOut) throws Exception {
        Path ws = root.resolve("production-" + film);
        String block = stageBlock(pipelineOut);
        Map<String, Integer> weight = sceneWeights(ws);
        List<String> owed = new ArrayList<>();
        Matcher m = Pattern.compile("\\bEP\\d+-S\\d+\\b").matcher(block);
        while (m.find()) if (!owed.contains(m.group()) && weight.containsKey(m.group())) owed.add(m.group());
        // bỏ cảnh đã có mục trong file nguồn (pipeline có thể nhắc cả cảnh đã xong trong phần giải thích)
        Set<String> have = scenesPresent(ws, sceneFiles(stage).get(0));
        owed.removeIf(have::contains);
        if (owed.size() < 3) return false;
        List<String> order = new ArrayList<>(weight.keySet());
        owed.sort(java.util.Comparator.comparingInt(order::indexOf));
        List<List<String>> groups = pack(owed, weight, STAGE_PACK);
        if (groups.size() < 2) return false;
        int n = Math.min(s.parallelWorkers, groups.size());
        job.stage = "Bước " + stage + " — " + owed.size() + " cảnh / " + groups.size() + " worker, " + n + " Claude song song";
        job.log("stage", "▶ " + stage + " song song: " + owed.size() + " cảnh → " + groups.size() + " worker, " + n + " Claude cùng lúc; app gộp theo cảnh.");
        String run = Long.toString(System.currentTimeMillis() % 1_000_000, 36);
        ExecutorService pool = Executors.newFixedThreadPool(n);
        AtomicBoolean stopNew = new AtomicBoolean(false);
        List<String> merged = java.util.Collections.synchronizedList(new ArrayList<>());
        List<Future<?>> futures = new ArrayList<>();
        String work = AgentTools.tail(block, 30_000);
        for (List<String> group : groups) {
            futures.add(pool.submit(() -> {
                if (stopNew.get() || job.cancelRequested) return null;
                String label = stage + " " + String.join("+", group);
                String name = "st" + run + "-" + group.get(0).replaceAll("[^A-Za-z0-9._-]", "_");
                Path base = root.resolve("work").resolve(film + "-" + name);
                String copy = "work/" + film + "-" + name + "/production-" + film;
                try {
                    checkCancel(job);
                    checkBudget(job, s);
                    authorCopy(job, root, node, film, name);
                    String abs = root.resolve(copy).toAbsolutePath().normalize().toString().replace('\\', '/');
                    StringBuilder files = new StringBuilder();
                    for (SceneFile sf : sceneFiles(stage)) files.append(copy).append("/source/").append(sf.file()).append("  ");
                    String task = "Stage " + stage + " of film " + film + " is split across several authors working IN PARALLEL, each in a private copy. "
                            + "Your ONLY job: do the work described under VIỆC CỦA CLAUDE below for these scenes and no others: " + String.join(", ", group) + ".\n"
                            + "Your workspace: " + copy + "/ (a full private copy of the film workspace).\n"
                            + "Write the entries for your scenes into: " + files + "— keep every existing entry of other scenes exactly as it is; "
                            + "do not add or edit entries of other scenes; do not edit any other file.\n"
                            + "Check your work with " + checkCommand(stage) + " in " + copy + "; errors about scenes that are not yours are expected "
                            + "(other authors are doing them) — fix only the errors of your scenes. Do not run run-pipeline.mjs (the app merges and re-runs).\n"
                            + "Shell note: for Bash commands always cd with the ABSOLUTE path: cd \"" + abs + "\".\n"
                            + "End with a one-line Vietnamese summary.\n\n--- pipeline output (VIỆC CỦA CLAUDE) ---\n" + work;
                    try {
                        runAgent(job, root, node, system, task, s, label, copy, film, stage);
                    } catch (ClaudeCli.RateLimitPause | BudgetPause | ClaudeService.CancelledException stop) {
                        if (!(stop instanceof ClaudeService.CancelledException)) stopNew.set(true);
                        if (!job.cancelRequested) mergeSceneEntries(job, ws, root.resolve(copy), stage, group, merged);
                        throw stop;
                    } catch (Exception err) {
                        job.log("error", "[" + label + "] worker lỗi: " + err.getClass().getSimpleName() + ": " + err.getMessage());
                    }
                    mergeSceneEntries(job, ws, root.resolve(copy), stage, group, merged);
                    return null;
                } finally {
                    removeCopy(job, root, base);
                }
            }));
        }
        pool.shutdown();
        RuntimeException stop = null;
        for (var f : futures) {
            try {
                f.get();
            } catch (java.util.concurrent.ExecutionException ex) {
                Throwable c = ex.getCause();
                if (c instanceof ClaudeCli.RateLimitPause || c instanceof BudgetPause || c instanceof ClaudeService.CancelledException) {
                    if (stop == null || c instanceof ClaudeCli.RateLimitPause) stop = (RuntimeException) c;
                } else job.log("error", "Một worker " + stage + " lỗi: " + c.getClass().getSimpleName() + ": " + c.getMessage());
            }
        }
        appendHandoff(root, film, stage + " song song " + run + ": gộp " + merged.size() + "/" + owed.size() + " cảnh"
                + (stop instanceof ClaudeCli.RateLimitPause ? " · tạm dừng: gói Claude chạm hạn mức" : ""));
        if (stop != null) throw stop;
        job.log("info", stage + " song song xong: " + merged.size() + "/" + owed.size() + " cảnh đã gộp. Chạy lại pipeline để kiểm.");
        return !merged.isEmpty();
    }

    /** Số segment theo cảnh, theo thứ tự phim (planning/all-segments.json). */
    private static Map<String, Integer> sceneWeights(Path ws) {
        Map<String, Integer> w = new LinkedHashMap<>();
        try {
            JsonNode j = JSON.readTree(ws.resolve("planning").resolve("all-segments.json").toFile());
            for (JsonNode sg : j.isArray() ? j : j.path("segments")) w.merge(sg.path("scene").asText(), 1, Integer::sum);
        } catch (Exception ignored) {
        }
        return w;
    }

    private static Set<String> scenesPresent(Path ws, SceneFile sf) {
        Set<String> out = new java.util.HashSet<>();
        try {
            JsonNode j = JSON.readTree(ws.resolve("source").resolve(sf.file()).toFile());
            if (sf.listKey() != null) for (JsonNode e : j.path(sf.listKey())) out.add(e.path("scene").asText());
            else j.path(sf.mapKey()).fieldNames().forEachRemaining(out::add);
        } catch (Exception ignored) {
        }
        return out;
    }

    /** Gộp các mục của đúng những cảnh này từ bản sao vào file nguồn của phim chính (thay mục cũ của cảnh đó nếu có). */
    private void mergeSceneEntries(Job job, Path ws, Path copy, String stage, List<String> group, List<String> merged) {
        synchronized (copyLock) {
            Set<String> gotAny = new java.util.LinkedHashSet<>();
            for (SceneFile sf : sceneFiles(stage)) {
                try {
                    Path src = copy.resolve("source").resolve(sf.file());
                    if (!Files.isRegularFile(src)) continue;
                    com.fasterxml.jackson.databind.node.ObjectNode from = (com.fasterxml.jackson.databind.node.ObjectNode) JSON.readTree(src.toFile());
                    Path dst = ws.resolve("source").resolve(sf.file());
                    boolean existed = Files.isRegularFile(dst);
                    // file chưa có ở phim chính: lấy khung (schema, note…) từ bản sao nhưng không mang theo mục của cảnh khác
                    com.fasterxml.jackson.databind.node.ObjectNode to = existed
                            ? (com.fasterxml.jackson.databind.node.ObjectNode) JSON.readTree(dst.toFile()) : from.deepCopy();
                    if (!existed && sf.mapKey() != null) to.set(sf.mapKey(), JSON.createObjectNode());
                    if (sf.listKey() != null) {
                        to.set(sf.listKey(), mergeList(existed ? to.path(sf.listKey()) : null, from.path(sf.listKey()), group, gotAny));
                    } else {
                        com.fasterxml.jackson.databind.node.ObjectNode map = to.with(sf.mapKey());
                        for (String sc : group) {
                            JsonNode v = from.path(sf.mapKey()).get(sc);
                            if (v != null) { map.set(sc, v); gotAny.add(sc); }
                        }
                    }
                    Files.writeString(dst, JSON.writerWithDefaultPrettyPrinter().writeValueAsString(to) + "\n", StandardCharsets.UTF_8);
                } catch (Exception e) {
                    job.log("error", "Không gộp được " + sf.file() + " cho " + group + ": " + e.getMessage());
                }
            }
            if (!gotAny.isEmpty()) merged.addAll(gotAny);
            job.log("info", "[" + stage + " " + String.join("+", group) + "] gộp " + gotAny.size() + "/" + group.size() + " cảnh vào source/.");
        }
    }

    /**
     * Thống kê từng vòng run-pipeline: data/projects/<id>/omni-stats.jsonl. Một dòng = pipeline vừa dừng ở STAGE nào,
     * có lặp lại đúng yêu cầu vòng trước không (= Claude chưa xử lý được), chi phí cộng dồn của job lúc đó.
     * Gộp lại (stageStats) cho biết bước nào ngốn tiền / thời gian / hay bị kẹt — bằng chứng để đề xuất sếp sửa engine.
     */
    private void appendStat(String projectId, String stage, int code, boolean repeat, double jobCost) {
        try {
            Path f = store.dir(projectId).resolve("omni-stats.jsonl");
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("ts", System.currentTimeMillis());
            row.put("stage", stage);
            row.put("code", code);
            row.put("repeat", repeat);
            row.put("jobCost", jobCost);
            Files.writeString(f, JSON.writeValueAsString(row) + "\n", StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (Exception ignored) {
        }
    }

    /** Gộp omni-stats.jsonl theo STAGE: số vòng, số lần lặp lại, phút làm việc của Claude (tới vòng kế tiếp), $ (chênh lệch). */
    public List<Map<String, Object>> stageStats(String projectId) {
        List<JsonNode> rows = new ArrayList<>();
        try {
            Path f = store.dir(projectId).resolve("omni-stats.jsonl");
            if (Files.exists(f))
                for (String l : Files.readAllLines(f, StandardCharsets.UTF_8))
                    if (!l.isBlank()) try { rows.add(JSON.readTree(l)); } catch (Exception ignored) {}
        } catch (Exception ignored) {
        }
        LinkedHashMap<String, double[]> acc = new LinkedHashMap<>();
        for (int i = 0; i < rows.size(); i++) {
            JsonNode r = rows.get(i);
            double[] a = acc.computeIfAbsent(r.path("stage").asText(), k -> new double[4]);
            a[0]++;
            if (r.path("repeat").asBoolean()) a[1]++;
            if (i + 1 < rows.size()) {
                JsonNode n = rows.get(i + 1);
                double dCost = n.path("jobCost").asDouble() - r.path("jobCost").asDouble();
                long dt = n.path("ts").asLong() - r.path("ts").asLong();
                // vòng kế thuộc job khác (chạy lại sau khi dừng) thì chi phí bị đặt lại về 0 — bỏ qua đoạn đó
                if (dCost >= 0 && dt < 6L * 3600 * 1000) { a[2] += dt / 60000.0; a[3] += dCost; }
            }
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (var e : acc.entrySet()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("stage", e.getKey());
            m.put("rounds", (int) e.getValue()[0]);
            m.put("repeats", (int) e.getValue()[1]);
            m.put("minutes", Math.round(e.getValue()[2] * 10) / 10.0);
            m.put("usd", Math.round(e.getValue()[3] * 100) / 100.0);
            out.add(m);
        }
        return out;
    }

    /** HANDOFF.md giữa các đợt (CLAUDE.md của engine): phần nào đã qua, phần nào dở, ghi chú cần hỏi chủ dự án. */
    private static void appendHandoff(Path root, String film, String text) {
        try {
            Path f = root.resolve("production-" + film).resolve("HANDOFF.md");
            String head = Files.exists(f) ? "" : "# HANDOFF — " + film + " (PAM Studio ghi giữa các đợt)\n";
            Files.writeString(f, head + "\n## " + LocalDateTime.now().format(TS) + "\n\n- " + text + "\n", StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (Exception ignored) {
        }
    }

    private static void copyTree(Path src, Path dst) throws Exception {
        try (var walk = Files.walk(src)) {
            for (Path p : walk.toList()) {
                Path t = dst.resolve(src.relativize(p).toString());
                if (Files.isDirectory(p)) Files.createDirectories(t);
                else Files.copy(p, t, StandardCopyOption.REPLACE_EXISTING);
            }
        }
    }

    /** Xóa bản sao work/<film>-<tên>/: gỡ junction tới engine TRƯỚC (chỉ xóa liên kết), rồi mới xóa phần còn lại. */
    private void removeCopy(Job job, Path root, Path base) {
        try {
            if (!Files.exists(base, LinkOption.NOFOLLOW_LINKS)) return;
            Path junction = base.resolve("production");
            if (Files.exists(junction, LinkOption.NOFOLLOW_LINKS) && isLink(junction)) {
                unlink(junction);
                if (Files.exists(junction, LinkOption.NOFOLLOW_LINKS)) {
                    job.log("info", "Giữ lại bản sao " + root.relativize(base) + " (không gỡ được liên kết engine, xóa tay sau).");
                    return;
                }
            }
            deleteTree(base);
            if (!Files.isDirectory(root.resolve("production")))
                job.log("error", "CẢNH BÁO: không thấy engine production/ sau khi dọn bản sao — kiểm tra thư mục pipeline!");
        } catch (Exception e) {
            job.log("info", "Không xóa được bản sao " + base + ": " + e.getMessage());
        }
    }

    // ------------------------------------------------------------------ hội thoại với Claude

    /** stageKey: tên STAGE của Omni (PLANS, SPECS, …) — để chọn model/effort riêng theo bước trong Cài đặt */
    private void runAgent(Job job, Path root, String node, String system, String task, Settings s,
                          String label, String writePrefix, String film, String stageKey) throws Exception {
        String unit = (stageKey == null ? "" : stageKey) + (label == null || label.isBlank() ? "" : " " + label);
        if (claude.useCli()) {
            runAgentCli(job, root, system, task, s, label, writePrefix, film, stageKey, unit.strip());
            return;
        }
        AgentTools tools = new AgentTools(root, job, node, label, writePrefix);
        List<Tool> defs = AgentTools.definitions();
        List<MessageParam> msgs = new ArrayList<>();
        msgs.add(MessageParam.ofUser(task));
        String tag = label == null || label.isEmpty() ? "" : "[" + label + "] ";
        job.log("claude", tag + "Claude bắt đầu làm việc" + (tag.isEmpty() ? " của bước này…" : "…"));

        for (int turn = 1; turn <= MAX_TURNS_PER_STAGE; turn++) {
            checkCancel(job);
            checkBudget(job, s);
            StringBuilder said = new StringBuilder();
            Message m = claude.stream(system, msgs, defs, 64000, job, said::append, s.modelFor(stageKey), s.effortFor(stageKey), unit.strip());
            msgs.add(m.toParam());
            if (!said.toString().isBlank()) job.log("claude", tag + said.toString().strip());

            StopReason sr = m.stopReason().orElse(StopReason.END_TURN);
            if (sr.equals(StopReason.REFUSAL))
                throw new IllegalStateException("Claude từ chối tiếp tục ở bước này (refusal). Xem lại nội dung kịch bản.");

            List<ToolUseBlock> uses = new ArrayList<>();
            for (ContentBlock b : m.content()) b.toolUse().ifPresent(uses::add);
            if (uses.isEmpty()) {
                if (sr.equals(StopReason.MAX_TOKENS)) {
                    msgs.add(MessageParam.ofUser("Your reply was cut off by the output limit. Continue, writing large files in smaller pieces."));
                    continue;
                }
                return; // Claude báo xong bước này
            }

            boolean truncated = sr.equals(StopReason.MAX_TOKENS);
            List<ContentBlockParam> results = new ArrayList<>();
            for (ToolUseBlock u : uses) {
                AgentTools.Result res;
                if (truncated) {
                    res = new AgentTools.Result("Not executed: the response hit the output-token limit, so this call may be incomplete. "
                            + "Split big files into several smaller write_file/edit_file calls.", true);
                } else {
                    res = tools.run(u.name(), toMap(u._input()));
                }
                if (res.error()) job.log("tool-result", tag + "⚠ " + u.name() + ": " + AgentTools.tail(res.text(), 600));
                results.add(ContentBlockParam.ofToolResult(ToolResultBlockParam.builder()
                        .toolUseId(u.id()).content(AgentTools.tail(res.text(), 120_000)).isError(res.error()).build()));
            }
            msgs.add(MessageParam.ofUserOfContentBlockParams(results));

            Usage us = m.usage();
            long ctx = us.inputTokens() + us.cacheReadInputTokens().orElse(0L) + us.cacheCreationInputTokens().orElse(0L);
            if (ctx > CONTEXT_SOFT_LIMIT) {
                job.log("info", tag + "Hội thoại đã dài (" + ctx / 1000 + "k token): kết thúc lượt này, chạy lại pipeline để lấy phần việc còn lại.");
                return;
            }
        }
        job.log("info", tag + "Đạt giới hạn " + MAX_TURNS_PER_STAGE + " lượt cho một bước; chạy lại pipeline để xem tiến độ.");
    }

    /**
     * Cùng việc với runAgent nhưng chạy bằng Claude Code (gói đăng ký): Claude Code tự lặp gọi công cụ.
     * Rào chắn ghi file bằng luật quyền của Claude Code (chế độ dontAsk): chỉ ghi vào production-<film>/ và input-<film>/
     * (trừ original/), worker song song chỉ ghi vào bản sao riêng; Bash chỉ cho các lệnh chỉ đọc + `node …`, cấm run-pipeline và
     * node -e. Câu hỏi cho người dùng: Claude kết thúc lượt bằng dòng "ASK_USER: …", app hỏi rồi nối tiếp hội thoại (--resume).
     */
    private void runAgentCli(Job job, Path root, String system, String task, Settings s,
                             String label, String writePrefix, String film, String stageKey, String unit) throws Exception {
        String tag = label == null || label.isEmpty() ? "" : "[" + label + "] ";
        job.log("claude", tag + "Claude (qua Claude Code, " + s.modelFor(stageKey) + ") bắt đầu làm việc" + (tag.isEmpty() ? " của bước này…" : "…"));
        ClaudeCli.Spec sp = new ClaudeCli.Spec();
        sp.cwd = root;
        sp.system = system;
        sp.appendSystem = true;
        sp.tools = "Read,Write,Edit,Glob,Grep,Bash";
        sp.persist = true;
        sp.maxTokens = 64000;
        sp.model = s.modelFor(stageKey);
        sp.effort = s.effortFor(stageKey);
        sp.unit = unit;
        // Luật đường dẫn viết TUYỆT ĐỐI (//d/…): luật tương đối của Claude Code tính theo thư mục hiện tại, mà `cd` trong Bash
        // giữ nguyên thư mục cho các lệnh sau → luật tương đối bị lệch. Luật tuyệt đối không phụ thuộc thư mục hiện tại.
        sp.allowed = new ArrayList<>(List.of("Read", "Glob", "Grep", "Bash(node:*)", "Bash(cd:*)", "Bash(pwd)",
                "Bash(ls:*)", "Bash(head:*)", "Bash(tail:*)", "Bash(wc:*)", "Bash(grep:*)"));
        if (writePrefix != null && !writePrefix.isBlank()) sp.allowed.add(editRule(root, writePrefix));
        else {
            sp.allowed.add(editRule(root, "production-" + film));
            sp.allowed.add(editRule(root, "input-" + film));
        }
        sp.disallowed = new ArrayList<>(List.of("Bash(*run-pipeline*)", "Bash(node -e:*)", "Bash(node --eval:*)",
                "Bash(node -p:*)", "Bash(node --print:*)", editRule(root, "input-" + film + "/original"),
                editRule(root, "production"), editRule(root, "production-template"), editRule(root, "examples"),
                editRule(root, "output"), editRule(root, "inbox")));
        if (Seedance.engineOk(root) && film != null && !film.isBlank()) // Seedance: không sửa bản sao kịch bản, mã nguồn, cấu hình của engine
            sp.disallowed.addAll(List.of(editRule(root, "films/" + film + "/input"), editRule(root, "src"), editRule(root, "tools"), editRule(root, "config")));
        sp.prompt = task;
        for (int asked = 0; asked <= 5; asked++) {
            checkCancel(job);
            checkBudget(job, s);
            if (s.maxCostPerRun > 0) sp.budget = Math.max(0.5, s.maxCostPerRun - job.cost);
            ClaudeCli.Reply r = cli.run(sp, job, null,
                    (name, in) -> job.log("tool", tag + toolLine(root, name, in)),
                    said -> { if (!said.isBlank()) job.log("claude", tag + said.strip()); },
                    err -> job.log("tool-result", tag + "⚠ " + AgentTools.tail(err, 600)));
            if ("refusal".equals(r.stopReason()))
                throw new IllegalStateException("Claude từ chối tiếp tục ở bước này (refusal). Xem lại nội dung kịch bản.");
            if (r.subtype().startsWith("error_max")) {
                job.log("info", tag + "Claude Code dừng lượt này (" + r.subtype() + "); chạy lại pipeline để xem tiến độ.");
                return;
            }
            Matcher m = Pattern.compile("(?m)^\\W*ASK_USER:\\s*(.+)$").matcher(r.text());
            if (!m.find()) return; // Claude báo xong bước này
            String a = job.ask(label, m.group(1).strip());
            if (a == null) throw new ClaudeService.CancelledException();
            sp.resume = r.sessionId();
            sp.prompt = "The user answered: " + a + "\nApply the answer and finish the work of this stage.";
        }
        job.log("info", tag + "Đã hỏi 5 lần trong một bước; chạy lại pipeline để xem tiến độ.");
    }

    /** Luật Edit(...) cho cả thư mục, dạng đường dẫn tuyệt đối của Claude Code: "//" + đường dẫn POSIX (D:\Dev\x → //d/Dev/x). */
    static String editRule(Path root, String rel) {
        String p = root.resolve(rel).toAbsolutePath().normalize().toString().replace('\\', '/');
        if (p.length() > 1 && p.charAt(1) == ':') p = "/" + Character.toLowerCase(p.charAt(0)) + p.substring(2);
        return "Edit(/" + p + "/**)";
    }

    private static String toolLine(Path root, String name, JsonNode in) {
        String v = switch (name) {
            case "Bash" -> in.path("command").asText();
            case "Read", "Write", "Edit" -> rel(root, in.path("file_path").asText());
            case "Glob", "Grep" -> in.path("pattern").asText() + (in.has("path") ? "  (trong " + rel(root, in.path("path").asText()) + ")" : "");
            default -> in.toString();
        };
        return name + ": " + AgentTools.tail(v, 300);
    }

    private static String rel(Path root, String p) {
        try {
            Path a = Path.of(p);
            return (a.isAbsolute() && a.startsWith(root) ? root.relativize(a).toString() : p).replace('\\', '/');
        } catch (Exception e) {
            return p;
        }
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> toMap(JsonValue v) {
        Object o = v.convert(Object.class);
        if (o instanceof Map<?, ?> m) return (Map<String, Object>) m;
        throw new IllegalArgumentException("Tool input is not an object");
    }

    private static String systemPrompt(String claudeMd, boolean cli, boolean keepDialogue) {
        String mode = cli
                ? """
                You are operating the Omni Flash Pipeline for "PAM Studio", a desktop app that launches you through Claude Code \
                (print mode, no human at the keyboard). The app runs `node run-pipeline.mjs`, and whenever it stops with EXIT 10 \
                (STAGE + "VIỆC CỦA CLAUDE") or EXIT 2, it hands you that output. Do the owed work with your tools, verify with the \
                stage check commands, and end with a short Vietnamese summary + design decisions to review. The app re-runs automatically.

                Ground rules:
                - Working dir is the pipeline root; use relative paths. Write only inside production-<film>/ and input-<film>/ \
                (never input-<film>/original/), or your assigned private copy.
                - Bash is only for `node <script>` and read-only commands. Never run `run-pipeline.mjs`, `node -e`/`--eval`, loosen gates, \
                or edit `tools/`. Write `.mjs` with Write/Edit, never shell heredocs.
                - Asking the user: only for true producer decisions, finish everything else and end with a last line `ASK_USER: <câu hỏi tiếng Việt>`.
                """
                : """
                You are operating the Omni Flash Pipeline from inside "PAM Studio", a desktop app replacing Claude Code. \
                The app runs `node run-pipeline.mjs`, and whenever it stops with EXIT 10 (STAGE + "VIỆC CỦA CLAUDE") or EXIT 2, \
                it hands you that output. Do the owed work, verify via `run_node`, and end with a short Vietnamese summary + design decisions to review.

                Ground rules:
                - Use paths relative to pipeline root. Write only inside production-<film>/ and input-<film>/ (never modify `production/`, \
                `production-template/`, `examples/`, `inbox/`, `output/`, root files, or originals).
                - Never run `run-pipeline.mjs`, loosen gates, or edit `tools/`. Use `ask_user` only for true producer decisions.
                """;
        return mode + """
                - You have no sub-agents: the app splits PLANS across workers; for other stages work one file at a time with reasonably sized writes.
                - Read stage-referenced files (AUTHOR-BRIEF.md, worklists, reports, examples/selftest/) before writing; use offset/Grep for long worklists.
                - For non-interactive decisions, decide sensibly and record as "inferred" where requested. Partial stage progress is fine on large jobs.

                ===== CLAUDE.md =====
                """ + (keepDialogue
                ? "DIALOGUE LOCK (MANDATORY, checked by the app after every turn and before delivery): NEVER rewrite, shorten, expand, paraphrase, censor, merge, split into new words or delete ANY spoken line — dialogue, phone / off-screen lines, internal voice, narration — neither in input-<film>/ nor inside plans, voice tags or summaries. Every spoken line stays WORD FOR WORD as in the user's script (input-<film>/original/), capitals and punctuation included; only the style of quote marks may change (\"x\" inside a line → ‘x’). You may fix structure (a misread cue, a slugline, an action line), assign speakers and add directions. If the pipeline cannot pass without changing a spoken line, do not change it: ask the user to change it in their own script.\n\n"
                : "") + claudeMd;
    }

    // ------------------------------------------------------------------ kiểu prompt + giao file

    /**
     * Kiểu prompt (Project.promptStyle) → ghim production-<phim>/source/prompt-style.json của engine:
     * "narrative" = giữ ghim của bản gốc (văn xuôi Nhánh B, sếp chọn 10/11) · "timeline" = cất ghim sang prompt-style.json.off
     * (engine ghi: bỏ file này thì prompt theo shot như trước, từng byte). Chỉ đổi được trước khi viết plan.
     */
    /**
     * Độ dài một prompt video (Project.segmentSeconds) → ghim production-<phim>/source/segment-length.json của engine
     * (skill protocol.segmentLengthParams): 15 = bản ghim của template (nội dung 14s + 1s giữ cuối); 11–14 = N giây, nội dung N−1;
     * 10 = cất ghim sang .off (engine: không có file = 9s + giữ cuối ≤ 10s, như trước). Chỉ đổi được trước khi viết plan (ApiController chặn).
     */
    static String applySegmentLength(Path src, Path template, int seconds) throws Exception {
        return applySegmentLength(src, template, seconds, false);
    }

    /** độ dài video mà Vidora (omi-1.2) thật sự tạo được: video 11–14s bị làm tròn lên 15s → model bịa thêm cảnh ở phần thừa (KB test2 03/12) */
    static final int[] RENDER_SECONDS = {4, 6, 8, 10, 15};

    /**
     * @param fromIdea dự án chạy full từ ý tưởng (mode FULL): ghim thêm "renderSeconds" để engine kéo khung giữ cuối cho mỗi segment
     *                 dài đúng 4/6/8/10/15s (protocol.endHoldFor), không còn phần thừa. Kịch bản có sẵn (SCRIPT) giữ mặc định như cũ.
     */
    static String applySegmentLength(Path src, Path template, int seconds, boolean fromIdea) throws Exception {
        if (!Files.isDirectory(src)) return null;
        Path fp = src.getParent().resolve("planning").resolve("full-plan"); // đã có plan: ranh giới segment đã chốt, không đụng
        if (Files.isDirectory(fp)) try (var l = Files.list(fp)) { if (l.anyMatch(f -> f.getFileName().toString().endsWith(".mjs"))) return null; }
        Path pin = src.resolve("segment-length.json"), off = src.resolve("segment-length.json.off");
        int sec = Math.max(10, Math.min(15, seconds));
        if (sec == 10) {
            if (!Files.exists(pin)) return null;
            Files.move(pin, off, StandardCopyOption.REPLACE_EXISTING);
            return "Độ dài prompt: 10s (nội dung 9s + giữ cuối) — đã cất ghim segment-length.json sang .off.";
        }
        String want;
        if (fromIdea) {
            List<String> rs = new ArrayList<>();
            for (int r : RENDER_SECONDS) if (r <= sec) rs.add(String.valueOf(r));
            want = "{\n  \"segmentLength\": 1,\n  \"maxSegmentSeconds\": " + sec + ",\n  \"maxContentSeconds\": " + (sec - 1)
                    + ",\n  \"wholeSeconds\": true,\n  \"renderSeconds\": [" + String.join(", ", rs) + "],\n  \"reason\": \"PAM Studio: chạy full từ ý tưởng, tối đa " + sec
                    + "s mỗi prompt video (nội dung " + (sec - 1) + "s + giữ cuối). renderSeconds: Vidora chỉ tạo video " + String.join("/", rs)
                    + "s, nên khung giữ cuối được kéo dài cho segment dài đúng một mức đó (không còn phần thừa để model bịa cảnh). Chốt trước khi viết plan.\"\n}\n";
        } else if (sec == 15 && Files.exists(template)) want = Files.readString(template, StandardCharsets.UTF_8);
        else want = "{\n  \"segmentLength\": 1,\n  \"maxSegmentSeconds\": " + sec + ",\n  \"maxContentSeconds\": " + (sec - 1)
                + ",\n  \"wholeSeconds\": true,\n  \"reason\": \"PAM Studio: người dùng chọn " + sec + "s mỗi prompt video (nội dung " + (sec - 1)
                + "s + 1s giữ cuối). Chốt trước khi viết plan.\"\n}\n";
        if (Files.exists(pin) && Files.readString(pin, StandardCharsets.UTF_8).strip().equals(want.strip())) return null;
        Files.deleteIfExists(off);
        Files.writeString(pin, want, StandardCharsets.UTF_8);
        return "Độ dài prompt: tối đa " + sec + "s mỗi prompt video (ghim segment-length.json).";
    }

    private void applySegmentLength(Job job, Path root, Project p) {
        try {
            // nâng cấp N1 (03/12/2026): cả kịch bản nhập (SCRIPT) — KB Tes 3: phần đuôi 1–4s do Vidora làm tròn lên 15s là nguồn chính của phân thân / ảnh đè ảnh;
            // khung giữ cuối dài ra được khâu dựng cắt theo bảng KHUNG-GIU-CUOI.csv (EditorSheets) — cảnh bịa thì không cắt được
            boolean fromIdea = !"WRITER".equals(p.mode);
            String msg = applySegmentLength(root.resolve("production-" + p.film).resolve("source"),
                    root.resolve("production-template").resolve("source").resolve("segment-length.json"), p.segmentSeconds, fromIdea);
            if (msg != null && fromIdea) msg += " Mỗi segment dài đúng 4/6/8/10/15s như Vidora tạo (renderSeconds); giây giữ cuối thêm vào được ghi cho khâu dựng cắt.";
            if (msg != null) job.log("info", msg);
        } catch (Exception e) {
            job.log("error", "Không đặt được độ dài prompt: " + e.getMessage());
        }
    }

    private void applyPromptStyle(Job job, Path root, Project p) {
        try {
            Path src = root.resolve("production-" + p.film).resolve("source");
            if (!Files.isDirectory(src)) return;
            Path pin = src.resolve("prompt-style.json");
            Path off = src.resolve("prompt-style.json.off");
            if (!Files.exists(pin) && !Files.exists(off) && !Files.exists(root.resolve("production-template").resolve("source").resolve("prompt-style.json")))
                return; // engine 23/11 không còn kiểu prompt văn xuôi: không có gì để đặt, không ghi log sai
            boolean narrative = !"timeline".equals(p.promptStyle);
            if (narrative && !Files.exists(pin)) {
                Path tpl = root.resolve("production-template").resolve("source").resolve("prompt-style.json");
                if (Files.exists(off)) Files.move(off, pin);
                else if (Files.exists(tpl)) Files.copy(tpl, pin);
                job.log("info", "Kiểu prompt: văn xuôi Nhánh B (ghim prompt-style.json của bản gốc).");
            } else if (!narrative && Files.exists(pin)) {
                Files.move(pin, off, StandardCopyOption.REPLACE_EXISTING);
                job.log("info", "Kiểu prompt: timeline theo shot — đã cất ghim văn xuôi sang prompt-style.json.off.");
            }
        } catch (Exception e) {
            job.log("error", "Không đặt được kiểu prompt: " + e.getMessage());
        }
    }

    /** "kịch bản" / "danh sách nhân vật" / cả hai nếu bản của dự án khác bản gốc phim đã nhận (input-&lt;phim&gt;/original), null nếu giống hoặc không so được */
    static String changedSinceFilm(Path root, String film, Path script, Path chars) throws java.io.IOException {
        Path orig = root.resolve("input-" + film).resolve("original");
        if (!Files.isDirectory(orig)) return null;
        List<String> what = new ArrayList<>();
        if (differs(script, orig.resolve(script.getFileName().toString()))) what.add("kịch bản");
        if (differs(chars, orig.resolve(chars.getFileName().toString()))) what.add("danh sách nhân vật");
        return what.isEmpty() ? null : String.join(" và ", what);
    }

    private static boolean differs(Path project, Path original) throws java.io.IOException {
        if (!Files.isRegularFile(project) || !Files.isRegularFile(original)) return false;
        java.util.function.Function<Path, String> norm = f -> {
            try { return Files.readString(f, StandardCharsets.UTF_8).replace("\r\n", "\n").replace("﻿", "").strip(); } catch (Exception e) { return ""; }
        };
        return !norm.apply(project).equals(norm.apply(original));
    }

    private void deliver(Job job, Path root, Project p, FidelityCheck.Result fidelityResult) throws Exception {
        Path out = root.resolve("output").resolve(p.film);
        Settings s = settings.get();
        Path dest = p.deliverDest(s.deliverRoot);
        Files.createDirectories(dest);
        // KHÓA THOẠI: không chép bộ giao nào có câu thoại khác kịch bản gốc (bên kịch bản phải duyệt đúng chữ đã viết)
        if (DialogueLock.available(root, p.film)) {
            DialogueLock.Report dl = DialogueLock.scan(root, p.film, true, job);
            Path report = DialogueLock.write(dl, extraDir(dest).resolve(CHECKS_DIR));
            if (!dl.ok()) {
                job.log("error", "🔒 Khóa thoại KHÔNG ĐẠT: " + dl.summary() + " → " + report);
                throw new IllegalStateException("Khóa thoại: câu thoại trong bộ giao khác kịch bản gốc — KHÔNG giao 6 file. Xem " + report
                        + ". Sửa bản sao input-" + p.film + "/ cho đúng nguyên văn (hoặc sửa câu trong kịch bản của bạn) rồi chạy lại.");
            }
            job.log("info", "🔒 Khóa thoại: " + dl.summary() + " → " + CHECKS_DIR + "/" + DialogueLock.MD);
        } else job.log("error", "🔒 Không khóa được thoại: phim không có input-" + p.film + "/original (kịch bản gốc) để so.");
        for (String sub : List.of("phim", "Ảnh tham chiếu", "Ảnh chờ duyệt/lỗi")) Files.createDirectories(dest.resolve(sub));
        tidyDelivery(dest);
        Path extra = extraDir(dest);
        int n = 0;
        for (String f : SIX) {
            Path src = out.resolve(f);
            if (Files.exists(src)) {
                Files.copy(src, dest.resolve(f), StandardCopyOption.REPLACE_EXISTING);
                n++;
            }
        }
        try {
            Path wroteDocx = ScriptDocx.write(scriptForDelivery(p), p.name, extra.resolve("Kịch bản.docx"));
            job.log("info", "Đã kèm " + wroteDocx.getFileName());
        } catch (Exception e) {
            job.log("error", "Không tạo được Kịch bản.docx: " + e.getMessage());
        }
        EditorSheets.write(job, root.resolve("production-" + p.film), store.inputDir(p.id), extra); // N1 + N2: bảng khung giữ cuối, chữ màn hình cho khâu dựng
        if (KbCodes.table(job, root.resolve("production-" + p.film), store.inputDir(p.id), extra) != null)
            try (var ls = Files.list(store.inputDir(p.id).resolve("imported"))) { // bộ biên kịch: kèm nguyên bản Word + Excel của biên kịch
                for (Path f : ls.filter(x -> x.getFileName().toString().toLowerCase().matches(".*\\.(docx|xlsx)$")).toList())
                    Files.copy(f, extra.resolve("Bản gốc biên kịch - " + f.getFileName()), StandardCopyOption.REPLACE_EXISTING);
            } catch (Exception e) {
                job.log("error", "Không chép được bản gốc Word/Excel: " + e.getMessage());
            }
        // báo cáo kiểm tra (KIEM-TRA-*) gom vào một thư mục con, để thư mục giao chỉ còn các file chính (02/12/2026: người dùng thấy thư mục giao bị độn file)
        Path checks = extra.resolve(CHECKS_DIR);
        try {
            Files.createDirectories(checks);
            try (var ls = Files.list(dest)) { for (Path f : ls.filter(x -> x.getFileName().toString().startsWith("KIEM-TRA-")).toList()) Files.deleteIfExists(f); }
        } catch (Exception e) {
            job.log("error", "Không tạo được thư mục " + CHECKS_DIR + ": " + e.getMessage());
        }
        if (fidelityResult != null) try { // độ phủ kịch bản: hành động / chữ trên màn hình / diễn xuất so với kịch bản gốc
            FidelityCheck.write(fidelityResult, checks);
            job.log(fidelityResult.blocking().isEmpty() ? "info" : "error", "🎯 Độ phủ kịch bản: " + fidelityResult.summary() + " → " + CHECKS_DIR + "/" + FidelityCheck.MD);
        } catch (Exception e) {
            job.log("error", "Không ghi được báo cáo độ phủ: " + e.getMessage());
        }
        try { // thời lượng thoại: câu không đủ giờ trong shot / bị cắt cuối clip / giọng điện thoại lẫn người trên hình
            SpeechFit.Report sf = SpeechFit.scan(root.resolve("production-" + p.film));
            if (sf.lines() > 0) {
                SpeechFit.write(sf, checks);
                job.log(sf.issues().isEmpty() ? "info" : "error", String.format(
                        "🗣 Kiểm thoại: %d câu · %d câu có thể bị cắt cuối clip · %d câu tràn shot · %d segment giọng điện thoại lẫn người trên hình → %s",
                        sf.lines(), sf.count("END"), sf.count("TIME"), sf.count("PHONE"), CHECKS_DIR + "/" + SpeechFit.MD));
            }
        } catch (Exception e) {
            job.log("error", "Không kiểm được thời lượng thoại: " + e.getMessage());
        }
        try { // nhân vật trong prompt video: cặp dễ tráo mặt chung segment, tên có trong hình mà không gắn ảnh tham chiếu
            Path chars = store.inputDir(p.id).resolve(ProjectStore.CHARACTERS);
            List<CastLook.PromptIssue> ci = CastLook.scanDelivery(dest, chars);
            List<String> design = CastLook.issues(chars, CastLook.checkMarket(p.rules()));
            CastLook.write(ci, design, checks);
            job.log(ci.isEmpty() && design.isEmpty() ? "info" : "error", "🧑 Kiểm nhân vật trong prompt video: " + ci.size() + " điểm ở segment · "
                    + design.size() + " điểm tạo hình → " + CHECKS_DIR + "/" + CastLook.MD);
        } catch (Exception e) {
            job.log("error", "Không kiểm được nhân vật trong prompt video: " + e.getMessage());
        }
        try { // diễn xuất theo tính cách · vị trí nhân vật trong khung · độ đầy đặn bối cảnh (02/12/2026; chỉ báo)
            String q = QualityReports.writeAll(root.resolve("production-" + p.film), store.inputDir(p.id).resolve(ProjectStore.CHARACTERS), checks);
            job.log("info", q);
        } catch (Exception e) {
            job.log("error", "Không lập được báo cáo diễn xuất / vị trí / bối cảnh: " + e.getMessage());
        }
        p.deliveredTo = dest.toString();
        p.omniStage = "DONE";
        store.save(p);
        try {
            int segs = renders.init(p, dest.resolve("all-video-prompts.xlsx"));
            job.log("info", "Bảng render: " + segs + " segment (tab ④ — ghi kết quả render từng segment để đo tỷ lệ render lại).");
        } catch (Exception e) {
            job.log("error", "Không lập được bảng render: " + e.getMessage());
        }
        job.stage = "Hoàn tất";
        job.message = "Đã giao " + n + "/6 file vào " + dest;
        job.log("stage", "✅ " + job.message + String.format("  ·  Chi phí lần chạy ≈ $%.2f", job.cost));
        job.status = Job.Status.DONE;
        job.log("info", "Báo cáo chi tiết (các quyết định cần duyệt): " + root.resolve("production-" + p.film).resolve("REPORT.md"));
    }

    /** Kịch bản để kèm vào thư mục giao: bản Writer đã duyệt (nguyên dạng) nếu có, không thì kịch bản đầu vào của dự án. */
    private String scriptForDelivery(Project p) throws Exception {
        Path w = store.dir(p.id).resolve("writer");
        try {
            WriterPipelineService.State st = new ObjectMapper()
                    .disable(com.fasterxml.jackson.databind.DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                    .readValue(w.resolve("state.json").toFile(), WriterPipelineService.State.class);
            if (st.approvedDraft != null && !st.approvedDraft.isBlank()) {
                Path f = w.resolve(st.approvedDraft).resolve("final script.md");
                if (Files.exists(f)) return Files.readString(f, StandardCharsets.UTF_8);
            }
        } catch (Exception ignored) {
        }
        return store.readText(p.id, ProjectStore.SCRIPT);
    }

    /** Thư mục production-<phim> của dự án trong engine (null nếu chưa chạy). */
    public Path workspace(Project p) {
        if (p.film == null || p.film.isBlank()) return null;
        if (Seedance.is(p)) return Seedance.filmDir(Engines.seedance(settings.get()), p.film);
        return Engines.omni(settings.get()).resolve("production-" + p.film);
    }

    // ------------------------------------------------------------------ tiện ích

    private void checkCancel(Job job) {
        if (job.cancelRequested) throw new ClaudeService.CancelledException();
    }

    private void checkBudget(Job job, Settings s) {
        if (s.maxCostPerRun > 0 && job.cost >= s.maxCostPerRun) {
            job.status = Job.Status.PAUSED;
            job.message = String.format("Đã chạm giới hạn chi phí $%.2f cho một lần chạy. Bấm Tiếp tục để chạy tiếp (pipeline giữ nguyên tiến độ).", s.maxCostPerRun);
            job.log("error", job.message);
            throw new BudgetPause();
        }
    }

    public static class BudgetPause extends RuntimeException {
        public BudgetPause() { super("budget"); }
    }

    private static String match(String text, String re) {
        Matcher m = Pattern.compile(re, Pattern.MULTILINE).matcher(text);
        return m.find() ? m.group(1) : null;
    }

    private static String stageBlock(String out) {
        int i = out.indexOf("STAGE:");
        return i < 0 ? out : out.substring(i);
    }

    static String findNode() {
        Path bundled = Paths2.tool("node/node.exe");
        if (Files.isRegularFile(bundled)) return bundled.toAbsolutePath().toString();
        Path p = Env.which("node.exe");
        if (p != null) return p.toString();
        Path def = Path.of("C:\\Program Files\\nodejs\\node.exe");
        if (Files.isRegularFile(def)) return def.toString();
        throw new IllegalStateException("Không tìm thấy Node.js. Cài Node.js rồi mở lại app.");
    }
}
