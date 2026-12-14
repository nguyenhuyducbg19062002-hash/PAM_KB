package studio.script;

import com.anthropic.models.messages.MessageParam;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Nhập "bộ biên kịch" (Word kịch bản + Excel danh mục, xem {@link KbSource}) thành đầu vào Omni:
 * 1. đọc Word + Excel bằng code (không tốn token);
 * 2. một lượt Claude dịch danh mục (nhân vật / trang phục theo mã / địa điểm / vai phụ) sang tiếng Anh;
 * 3. mỗi tập một lượt Claude dịch phần TIẾNG VIỆT (hành động, ghi chú diễn xuất) và chọn mã địa điểm + mã trang phục cho từng khối.
 *    Lời thoại KHÔNG gửi đi để dịch: code giữ nguyên từng chữ (chỉ gửi kèm làm ngữ cảnh);
 * 4. ráp `final script.md` + `characters.md` (layout C, giữ mã nhân vật của biên kịch), ghi `kb-codes.json` (mã ↔ cảnh, để ghim số ảnh
 *    outfit và lập bảng đổi mã khi giao), kiểm bằng bộ đọc của Omni (`parse-source --dry`): số câu thoại đọc được phải bằng số câu trong Word.
 * Mỗi lượt Claude được lưu ở input/kb-cache/ theo nội dung yêu cầu: nhập lại cùng nguồn không tốn thêm.
 */
@Service
public class KbImportService {
    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);
    private static final Pattern DRY_JSON = Pattern.compile("^\\{.*\"lines\"\\s*:\\s*(\\d+).*\\}$", Pattern.MULTILINE);
    private static final Pattern VOICE_BEATS = Pattern.compile("\"voiceBeats\"\\s*:\\s*(\\d+)");
    public static final String CODES = "kb-codes.json";

    private final ProjectStore store;
    private final ClaudeService claude;
    private final RulesStore rules;
    private final BridgeService bridge;
    private final SettingsStore settings;

    public KbImportService(ProjectStore store, ClaudeService claude, RulesStore rules, BridgeService bridge, SettingsStore settings) {
        this.store = store;
        this.claude = claude;
        this.rules = rules;
        this.bridge = bridge;
        this.settings = settings;
    }

    /** Đường dẫn là bộ biên kịch (thư mục có 1 .docx + 1 .xlsx, hoặc một trong hai file)? */
    public static boolean isKb(Path path) {
        try {
            return KbSource.find(path) != null;
        } catch (IllegalArgumentException e) {
            return true; // có docx/xlsx nhưng số file sai: để bước đọc báo lỗi rõ
        } catch (Exception e) {
            return false;
        }
    }

    public record Loaded(KbSource.Files2 files, KbSource.Catalog catalog, KbSource.Script script) {}

    public static Loaded load(Path path) throws Exception {
        KbSource.Files2 f = KbSource.find(path);
        if (f == null) throw new IllegalArgumentException("Không thấy cặp file Word (.docx) + Excel (.xlsx) ở " + path);
        KbSource.Catalog cat = KbSource.readCatalog(f.xlsx());
        KbSource.Script s = KbSource.parse(KbSource.readDocx(f.docx()), label -> known(cat, label));
        // mã trong kịch bản (dòng Characters: / Location: …) mà danh mục không có: báo ngay khi đọc, trước khi dịch (không thì bước ghép dừng ở "mã lạ")
        Set<String> have = new LinkedHashSet<>(cat.allCharCodes());
        for (KbSource.Loc l : cat.locs()) have.add(l.code());
        Set<String> missing = new java.util.TreeSet<>();
        for (KbSource.Episode e : s.episodes) {
            for (String n : e.notes) missing.addAll(KbSource.codes(n));
            for (KbSource.Block b : e.blocks()) for (String n : b.meta) missing.addAll(KbSource.codes(n));
        }
        missing.removeAll(have);
        if (!missing.isEmpty())
            s.warnings.add("Kịch bản dùng " + missing.size() + " mã không có trong danh mục Excel: " + String.join(", ", missing)
                    + " — thêm vào sheet nhân vật / địa điểm (hoặc ghi mã tạm vào cột Lưu ý của bối cảnh tương ứng) trước khi nhập.");
        return new Loaded(f, cat, s);
    }

    /** Nhãn người nói (chữ hoa, có thể có dấu) là một người trong danh mục: trùng tên đầy đủ hoặc tên riêng. */
    static boolean known(KbSource.Catalog cat, String label) {
        String n = KbSource.norm(label);
        for (KbSource.Person p : cat.people()) {
            String name = KbSource.norm(p.name());
            if (name.equals(n) || name.split(" ")[0].equals(n)) return true;
        }
        for (KbSource.Extra x : cat.extras()) if (KbSource.norm(x.name()).equals(n)) return true;
        // mẫu 3 (IDEA01 03/12/2026): tên trong danh mục là tiếng Việt ("Bạn A của Chloe", "Cảnh sát A"), nhãn người nói là tiếng Anh: so với chữ của mã
        java.util.Set<String> words = new java.util.HashSet<>(java.util.List.of(n.split("[\\s-]+")));
        for (String code : cat.allCharCodes()) {
            java.util.Set<String> cw = new java.util.HashSet<>(java.util.List.of(code.replaceFirst("^@?CHAR-", "").replaceFirst("-\\d+$", "").split("-")));
            if (!words.isEmpty() && cw.equals(words)) return true;
        }
        return false;
    }

    // ------------------------------------------------------------------ chạy

    public void run(Job job, Project p, Path path) throws Exception {
        String ruleBlock = rules.block(p.rules());
        if (ruleBlock.isBlank()) throw new IllegalStateException("Chưa chọn bộ quy chuẩn nội dung nào.");
        Path in = store.inputDir(p.id);
        Path imp = in.resolve("imported");
        Path cache = in.resolve("kb-cache");
        Files.createDirectories(imp);
        Files.createDirectories(cache);

        job.stage = "Nhập 1/4: đọc Word + Excel";
        job.log("stage", "▶ " + job.stage);
        Loaded L = load(path);
        KbSource.Catalog cat = L.catalog();
        KbSource.Script s = L.script();
        // Word không có dòng Title: tên phim lấy tên dự án (không thì engine đặt phim là "untitled")
        if (s.title == null || s.title.isBlank()) {
            s.title = p.name == null || p.name.isBlank() ? "Untitled" : p.name.strip();
            job.log("info", "Word không có dòng Title — tên phim lấy theo tên dự án: “" + s.title + "”.");
        }
        job.log("info", KbSource.describe(L.files(), s, cat));
        for (Path f : List.of(L.files().docx(), L.files().xlsx()))
            Files.copy(f, imp.resolve(f.getFileName().toString()), StandardCopyOption.REPLACE_EXISTING);
        // đạo cụ của biên kịch (Word: đoạn văn và bảng; Excel), đếm theo cảnh: bước SPECS áp quy tắc ảnh v5 (WriterProps.specsNote)
        List<WriterProps.Prop> props = WriterProps.fromKb(L.files().docx(), L.files().xlsx());
        WriterProps.write(in, props, "Word + Excel của biên kịch");
        long many = props.stream().filter(x -> WriterProps.group(x) == WriterProps.Group.MANY).count();
        long one = props.stream().filter(x -> WriterProps.group(x) == WriterProps.Group.ONE).count();
        job.log("info", props.isEmpty() ? "Bộ biên kịch không ghi mã đạo cụ (PROP-…): engine tự chọn đạo cụ như kịch bản thường."
                : "Đạo cụ của biên kịch: " + props.size() + " mục — " + many + " món xuất hiện từ 2 cảnh (xét làm ảnh), " + one
                        + " món chỉ 1 cảnh (không làm ảnh, prompt tả bằng chữ)" + (props.size() - many - one > 0 ? ", " + (props.size() - many - one) + " món chưa rõ số cảnh" : "")
                        + " — quy tắc ảnh đạo cụ v5.");
        String idea = KbSource.idea(s);
        Files.writeString(imp.resolve("IDEA-tu-kich-ban.md"), idea, StandardCharsets.UTF_8);
        if (p.writerIdea == null || p.writerIdea.isBlank()) {
            p.writerIdea = idea;
            store.save(p);
        }

        job.stage = "Nhập 2/4: dịch danh mục nhân vật / trang phục / địa điểm";
        job.log("stage", "▶ " + job.stage);
        CastLook.Market us = CastLook.checkMarket(p.rules());
        // bản khác tuổi (Grace 17 tuổi, Dylan lúc bé…) có tên riêng trước khi dịch tập (đặt trong catalogEn, trước bộ kiểm): người dịch gọi đúng tên đó trong cảnh hồi tưởng
        KbSource.CatalogEn en = catalogEn(job, cat, s, ruleBlock, cache, us);
        List<String> look = CastLook.issues(castOf(en), us);
        Files.writeString(imp.resolve("danh-muc-en.json"), M.writeValueAsString(en), StandardCharsets.UTF_8);

        Map<Integer, KbSource.EpEn> eps = new LinkedHashMap<>();
        for (KbSource.Episode e : s.episodes) {
            checkCancel(job);
            checkBudget(job);
            job.stage = "Nhập 3/4: dịch tập " + e.no + "/" + s.episodes.size() + " (thoại giữ nguyên)";
            job.log("stage", "▶ " + job.stage);
            eps.put(e.no, episodeEn(job, cat, en, s, e, idea, ruleBlock, cache));
        }

        job.stage = "Nhập 4/4: ráp kịch bản + nhân vật dạng Omni, kiểm bằng bộ đọc của Omni";
        job.log("stage", "▶ " + job.stage);
        // N2: chữ màn hình (tin nhắn, app, tiêu đề thời gian) ghép khi dựng, video chỉ có màn hình sáng, mờ
        KbSource.Built b = KbSource.build(s, cat, en, eps, true);
        Files.writeString(in.resolve(ProjectStore.SCRIPT), b.script(), StandardCharsets.UTF_8);
        Files.writeString(in.resolve(ProjectStore.CHARACTERS), b.characters(), StandardCharsets.UTF_8);
        Files.writeString(in.resolve(CODES), M.writeValueAsString(b.codes()), StandardCharsets.UTF_8);
        Files.deleteIfExists(in.resolve("characters.writer.md"));
        String dry = bridge.dryRun(job, in);
        job.log("pipeline", AgentTools.tail(dry, 3000));
        Matcher m = DRY_JSON.matcher(dry);
        int read = m.find() ? Integer.parseInt(m.group(1)) : -1;
        // câu độc thoại nội tâm (V.O.) Omni đếm riêng là "voiceBeats": vẫn là câu thoại của Word
        Matcher vb = VOICE_BEATS.matcher(dry);
        int voice = vb.find() ? Integer.parseInt(vb.group(1)) : 0;
        if (read >= 0) read += voice;
        String report = "# Nhập bộ biên kịch (Word + Excel) → Omni\n\n- Nguồn: `" + L.files().docx().getFileName() + "` + `" + L.files().xlsx().getFileName()
                + "`\n- Thoại: giữ nguyên chữ của Word (không qua bước dịch). Phần tiếng Việt (hành động, ghi chú) do Claude dịch, mỗi tập một lượt.\n"
                + "- Câu `OFF-SCREEN — CÙNG LÚC …` giữ là thoại trong cảnh; phần “máy quay chuyển sang …” thành ghi chú diễn xuất.\n"
                + "- Tin nhắn (`ZOLA: \"…\"`) và chữ trên màn hình (`FROM:` / `AMOUNT:` / email) thành hành động có chữ trong ngoặc kép, không phải thoại.\n"
                + "- Omni đọc được: " + (read < 0 ? "(không đọc được kết quả)" : read + " câu thoại" + (voice > 0 ? " (gồm " + voice + " câu độc thoại V.O.)" : "")) + " / " + b.spoken() + " câu trong Word\n"
                + (look.isEmpty() ? "" : "\n## Tạo hình nhân vật cần xem lại (kiểm bằng code)\n\n- " + String.join("\n- ", look) + "\n")
                + b.report() + "\n## Bộ đọc của Omni (parse-source --dry)\n\n```\n" + AgentTools.tail(dry, 3000) + "\n```\n";
        Files.writeString(in.resolve("bridge-report.md"), report, StandardCharsets.UTF_8);
        if (dry.contains("input errors"))
            throw new IllegalStateException("Bộ đọc của Omni báo lỗi ở bản đã ráp — xem input/bridge-report.md (file:dòng).");
        if (read != b.spoken())
            throw new IllegalStateException("Omni đọc được " + read + " câu thoại, Word có " + b.spoken() + " — xem input/bridge-report.md.");
        if (!look.isEmpty())
            job.log("error", "Tạo hình nhân vật còn " + look.size() + " điểm cần xem (bridge-report.md): " + String.join(" · ", look.subList(0, Math.min(3, look.size()))));
        job.stage = "Nhập xong";
        job.message = "Đã chuyển “" + s.title + "”: " + s.episodes.size() + " tập · " + b.scenes() + " cảnh Omni · " + read + "/" + b.spoken()
                + " câu thoại đọc đúng. Xem input/bridge-report.md (mục “Cần xem lại”) và các dòng “(proposed)” trong characters.md trước khi chạy Omni.";
        job.log("stage", "✅ " + job.message);
    }

    // ------------------------------------------------------------------ lượt 1: danh mục

    /** Dàn nhân vật tiếng Anh theo thứ tự danh mục (vai chính trước) — cho CastLook. */
    static List<CastLook.Person> castOf(KbSource.CatalogEn en) {
        List<CastLook.Person> out = new ArrayList<>();
        for (KbSource.PersonEn p : en.people()) {
            int age;
            try { age = Integer.parseInt(p.age().replaceAll("\\D.*", "")); } catch (Exception e) { age = -1; }
            String g = p.gender().toLowerCase(Locale.ROOT);
            out.add(new CastLook.Person(p.id(), p.name(), g.startsWith("w") || g.startsWith("f") ? "woman" : g.isBlank() ? "" : "man",
                    age, p.appearance(), p.role(), p.aliases()));
        }
        return out;
    }

    private KbSource.CatalogEn catalogEn(Job job, KbSource.Catalog cat, KbSource.Script s, String ruleBlock, Path cache, CastLook.Market us) throws Exception {
        // người = nhóm mã theo id engine (CHAR-MAYA); mã gốc trước
        Map<String, List<KbSource.Wear>> byId = new LinkedHashMap<>();
        for (KbSource.Wear w : cat.wears()) byId.computeIfAbsent(cat.engineId(w.code()), k -> new ArrayList<>()).add(w);
        Set<String> labels = new LinkedHashSet<>();
        for (KbSource.Episode e : s.episodes)
            for (KbSource.Line l : e.lines()) if (l.kind == KbSource.Kind.CUE || l.kind == KbSource.Kind.MSG) labels.add(l.speaker);

        StringBuilder u = new StringBuilder("FILM: " + s.title + "\n\nPEOPLE (Vietnamese catalogue). Each person has an engine id and the writer's reference codes:\n");
        for (var e : byId.entrySet()) {
            KbSource.Wear root = e.getValue().stream().filter(w -> w.code().equals(w.root())).findFirst().orElse(e.getValue().get(0));
            KbSource.Person p = cat.person(root.root());
            u.append("\n- id ").append(e.getKey()).append(" | name: ").append(p == null ? root.name() : p.name());
            if (p != null) u.append(" | age: ").append(p.age()).append(" | gender: ").append(p.gender()).append(" | look: ").append(p.look())
                    .append(" | role: ").append(p.role()).append(" | note: ").append(p.note());
            for (KbSource.Wear w : e.getValue()) {
                KbSource.Person v = cat.person(w.code());
                u.append("\n    code ").append(w.code()).append(w.code().equals(w.root()) ? " (base)" : " (variant of " + w.root() + ")")
                        .append(" | wardrobe: ").append(w.wardrobe()).append(" | episodes/scenes: ").append(w.scenes())
                        .append(v != null && v != p ? " | look of this variant: " + v.look() : "").append(" | status: ").append(w.status());
            }
        }
        u.append("\n\nMINOR ROLES / VOICES / CROWDS (no reference image):\n");
        for (KbSource.Extra x : cat.extras()) u.append("- ").append(x.name()).append(" | ").append(x.scenes()).append(" | ").append(x.info()).append(" | ").append(x.kind()).append("\n");
        u.append("\nLOCATIONS:\n");
        for (KbSource.Loc l : cat.locs())
            u.append("- ").append(l.code()).append(" | ").append(l.name()).append(" | ").append(l.cluster()).append(" | ").append(l.detail()).append(" | ").append(l.light()).append("\n");
        u.append("\nSPEAKER LABELS USED IN THE SCRIPT (map every one): ").append(String.join(", ", labels)).append("\n");

        String system = """
                You prepare the cast and location list of a Vietnamese-written micro-drama for an English video pipeline. Translate faithfully; \
                invent nothing the catalogue does not say, except where marked below. Output ONE JSON object only, no prose, no code fence:
                {"people":[{"id":"<engine id as given>","name":"<English name; a named person keeps the name>","cue":"<UPPERCASE speaker cue>",\
                "aliases":["..."],"age":"<number or empty>","gender":"woman|man","role":"<one English sentence: role in the story>",\
                "appearance":"<one English paragraph: face, skin, hair, build; no clothes>","voice":"<one line: pitch, pace, texture, accent> (proposed)",\
                "wardrobe":{"<every code of this person>":"<English: the outfit and its state for that code>"},\
                "behavior":{"pressure":"...","countered":"...","falls":"...","returns":"... or empty","breaksWhen":"... or empty","mask":"..."}}],
                "extras":[{"label":"<as in the catalogue>","cue":"<UPPERCASE English role cue>","channel":"TV|phone|"}],
                "cues":{"<every speaker label of the script, exactly as given>":"<the cue of the person or extra it names>"},
                "locations":[{"code":"<as given>","place":"<UPPERCASE English place name, 2-5 words, letters/digits/spaces/apostrophes only, unique>","intExt":"INT|EXT"}]}
                Rules:
                - Use exactly the ids and codes given; every person, every code and every location appears once.
                - cue: a named person uses the first name in capitals (MAYA); two people sharing a first name use the full name. An unnamed role \
                gets a short English role name (name and cue), one or two words, whose first word is not a common word that starts sentences \
                (Receptionist, Court Officer, Matron), never a title like Mrs.
                - aliases: the name, the first name, any short form the script uses. Never "Bennett", "Mrs. Bennett" or any surname or title \
                shared by more than one person.
                - place: describe the place, not the episode (BENNETT MASTER BEDROOM, MOTEL ROOM, COURTHOUSE HOLDING CORRIDOR); a flashback place \
                is named as the place itself (BENNETT KITCHEN).
                - appearance: keep everything the catalogue states (except what the TARGET MARKET rules below override: ethnicity, \
                skin tone, hair colour / style). Every appearance states ethnicity and skin tone in words. Two people of the same sex \
                and close in age must differ at a glance (hair colour AND hair length / style; men also the beard) so a video model \
                cannot swap their faces. Google Flow refuses faces that read as a known person \
                (PUBLIC_ERROR_PROMINENT_PEOPLE_FILTER_FAILED): every face names at least 3 ordinary, slightly imperfect traits of its own, \
                with the side where it matters (a small mole on the left jaw, one brow a little higher, a slight gap in the front teeth, \
                under-eye shadows); add them only where the catalogue is silent and end the paragraph with " (proposed traits: …)" listing \
                what you added. Never use beauty words (flawless, perfect, stunning, beautiful, handsome, chiseled). Never model anyone on a \
                real or famous person; no brand names or logos (write "a designer watch", not a brand).
                - A variant code keeps the person's face and body; its wardrobe line may state a lasting look of that variant \
                (hospital: pale, eyes swollen; prison: no make-up, hair tied low).
                - Every character in a romantic or intimate scene is an adult.
                - behavior: the ACTING PROFILE below, one English line per key (label Pressure = key pressure, Breaks when = breaksWhen …), \
                taken from the catalogue's role and note; an empty string for a key the story does not support.
                """ + "\n" + Acting.PROFILE_RULES + "\n===== CONTENT COMPLIANCE =====\n" + ruleBlock;

        Set<String> ids = byId.keySet();
        String err = "";
        // 3 lượt (03/12/2026, IDEA_03_12_01: lượt 2 hỏng chỉ vì nhãn người nói của Grace 32 tuổi sai khuôn → cả bước nhập dừng)
        final int tries = 3;
        for (int attempt = 0; attempt < tries; attempt++) {
            checkBudget(job);
            String text = ask(job, system, u + err, cache, "danh mục");
            // câu trả lời quá dài: Claude chia nhiều lượt và chỉ lượt cuối về tới đây (IDEA_01_09_12: ~70.000 token, nhận 13 KB bắt đầu giữa một người).
            // Không đem phần đuôi đi kiểm (125 lỗi "person … is missing" khó hiểu): báo rõ, bỏ bản lưu để lượt sau xin lại.
            if (!text.strip().replaceFirst("^```(?:json)?", "").strip().startsWith("{")) {
                Files.deleteIfExists(cache.resolve(sha(system + "\n\u0000\n" + u + err) + ".txt"));
                err = "\n\n===== YOUR PREVIOUS ANSWER ARRIVED CUT (too long). Answer again with the complete JSON object; keep every text field short (one sentence) =====";
                job.log("error", "Danh mục tiếng Anh bị cắt (" + text.length() + " ký tự, không bắt đầu bằng {) — xin lại ngắn hơn.");
                continue;
            }
            try {
                // bản khác tuổi có tên + nhãn riêng TRƯỚC khi kiểm: bộ kiểm "dễ tráo mặt" thấy Young Grace chứ không phải hai "Grace Miller",
                // nhãn trống / sai khuôn / trùng người chính của bản khác tuổi được sửa bằng code thay vì xin Claude làm lại
                List<String> renamed = new ArrayList<>();
                KbSource.CatalogEn en = KbSource.distinctAgeVariants(parseCatalog(text), renamed);
                List<String> bad = new ArrayList<>(checkCatalog(en, cat, byId, labels));
                // tạo hình (thị trường / dễ tráo mặt): xin sửa 1 lượt; từ lượt 2 còn thì nhận và báo trong bridge-report
                List<String> look = CastLook.issues(castOf(en), us);
                if (bad.isEmpty() && (look.isEmpty() || attempt >= 1)) {
                    if (!renamed.isEmpty()) job.log("info", "Bản khác tuổi có tên riêng (không kéo người chính vào cảnh): " + String.join(" · ", renamed));
                    return en;
                }
                if (attempt == 0) bad.addAll(look);
                err = "\n\n===== YOUR PREVIOUS ANSWER HAD THESE PROBLEMS — answer again, complete, fixing exactly these =====\n- " + String.join("\n- ", bad);
                job.log("error", "Danh mục tiếng Anh chưa đúng (" + bad.size() + " lỗi) — xin lại: " + String.join(" · ", bad.subList(0, Math.min(5, bad.size()))));
            } catch (Exception e) {
                err = "\n\n===== YOUR PREVIOUS ANSWER WAS NOT VALID JSON (" + e.getMessage() + ") — answer again with the JSON object only =====";
                job.log("error", "Danh mục tiếng Anh không đọc được: " + e.getMessage());
            }
        }
        throw new IllegalStateException("Claude chưa dịch được danh mục đúng khuôn sau " + tries + " lượt — xem log.");
    }

    /** nhãn người nói chỉ gồm chữ in hoa, khoảng trắng, . ' - (engine đọc **CUE:**): "Grace (32)" → "GRACE", "grace-32" → "GRACE" */
    static String cleanCue(String raw) {
        String c = KbSource.norm(raw == null ? "" : raw).replaceAll("\\([^)]*\\)", " ").replaceAll("[^A-Z .'-]", " ").replaceAll("\\s+", " ").strip();
        return c.replaceAll("^[ .'-]+|[ .'-]+$", "");
    }

    static KbSource.CatalogEn parseCatalog(String text) throws Exception {
        String t = text.strip();
        int a = t.indexOf('{'), z = t.lastIndexOf('}');
        if (a < 0 || z < a) throw new IllegalArgumentException("không có JSON");
        JsonNode j = M.readTree(t.substring(a, z + 1));
        List<KbSource.PersonEn> people = new ArrayList<>();
        for (JsonNode p : j.path("people")) {
            List<String> al = new ArrayList<>();
            for (JsonNode x : p.path("aliases")) al.add(x.asText().strip());
            Map<String, String> wd = new LinkedHashMap<>();
            p.path("wardrobe").fields().forEachRemaining(e -> wd.put(e.getKey().replace("@", "").strip(), e.getValue().asText().strip()));
            people.add(new KbSource.PersonEn(p.path("id").asText().strip(), p.path("name").asText().strip(), cleanCue(p.path("cue").asText()),
                    al, p.path("age").asText().strip(), p.path("gender").asText().strip(), p.path("role").asText().strip(),
                    p.path("appearance").asText().strip(), p.path("voice").asText().strip(), wd, behaviorOf(p.path("behavior"))));
        }
        List<KbSource.ExtraEn> extras = new ArrayList<>();
        for (JsonNode x : j.path("extras"))
            extras.add(new KbSource.ExtraEn(x.path("label").asText().strip(), x.path("cue").asText().strip().toUpperCase(Locale.ROOT), x.path("channel").asText().strip()));
        Map<String, String> cues = new LinkedHashMap<>();
        j.path("cues").fields().forEachRemaining(e -> cues.put(e.getKey().strip(), e.getValue().asText().strip().toUpperCase(Locale.ROOT)));
        List<KbSource.LocEn> locs = new ArrayList<>();
        for (JsonNode l : j.path("locations")) {
            String ie = l.path("intExt").asText().toUpperCase(Locale.ROOT).replace(".", "").strip();
            locs.add(new KbSource.LocEn(l.path("code").asText().replace("@", "").strip(), l.path("place").asText().strip().toUpperCase(Locale.ROOT),
                    ie.startsWith("EXT") ? "EXT" : "INT"));
        }
        return new KbSource.CatalogEn(people, extras, cues, locs);
    }

    /** "behavior": {"pressure": "…", …} → chỉ các khóa engine nhận (Acting.LABELS), bỏ ô trống */
    static Map<String, String> behaviorOf(JsonNode b) {
        Map<String, String> out = new LinkedHashMap<>();
        for (String k : Acting.LABELS.values()) {
            String v = b.path(k).asText("").strip();
            if (!v.isEmpty()) out.put(k, v);
        }
        return out;
    }

    static List<String> checkCatalog(KbSource.CatalogEn en, KbSource.Catalog cat, Map<String, List<KbSource.Wear>> byId, Set<String> labels) {
        List<String> bad = new ArrayList<>();
        Set<String> seenCue = new LinkedHashSet<>();
        for (String id : byId.keySet()) {
            KbSource.PersonEn p = en.byId(id);
            if (p == null) { bad.add("person " + id + " is missing"); continue; }
            if (p.name().isBlank() || !p.cue().matches("[A-Z][A-Z .'-]*")) bad.add(id + ": name/cue empty or cue not UPPERCASE letters");
            if (!seenCue.add(p.cue())) bad.add(id + ": cue " + p.cue() + " is used twice");
            if (p.appearance().isBlank()) bad.add(id + ": appearance is empty");
            for (KbSource.Wear w : byId.get(id))
                if (p.wardrobe().getOrDefault(w.code(), "").isBlank()) bad.add(id + ": wardrobe for code " + w.code() + " is missing");
            for (String k : p.wardrobe().keySet())
                if (byId.get(id).stream().noneMatch(w -> w.code().equals(k))) bad.add(id + ": wardrobe code " + k + " does not belong to this person");
            for (String fld : List.of(p.name(), p.role(), p.appearance(), p.voice()))
            {
                List<String> vi = KbSource.leftoverVietnamese(fld);
                if (!vi.isEmpty()) bad.add(id + ": still has Vietnamese words (" + String.join(", ", vi) + "): " + KbSource.clip(fld));
            }
        }
        for (KbSource.PersonEn p : en.people()) if (!byId.containsKey(p.id())) bad.add("unknown person id " + p.id() + " (use the given ids)");
        Set<String> places = new LinkedHashSet<>();
        for (KbSource.Loc l : cat.locs()) {
            KbSource.LocEn x = en.loc(l.code());
            if (x == null) { bad.add("location " + l.code() + " is missing"); continue; }
            if (!x.place().matches("[A-Z0-9][A-Z0-9 ']{1,60}")) bad.add(l.code() + ": place must be UPPERCASE letters/digits/spaces: " + x.place());
            if (!places.add(x.intExt() + " " + x.place())) bad.add(l.code() + ": place " + x.place() + " is used by two codes");
        }
        Set<String> cueSet = new LinkedHashSet<>(seenCue);
        for (KbSource.ExtraEn x : en.extras()) cueSet.add(x.cue());
        for (String l : labels) {
            String c = KbSource.cueOf(en, cat, l);
            if (c == null) bad.add("speaker label \"" + l + "\" has no entry in cues");
            else if (!cueSet.contains(c)) bad.add("speaker label \"" + l + "\" maps to " + c + ", which is no person's or extra's cue");
        }
        return bad;
    }

    // ------------------------------------------------------------------ lượt 2..: từng tập

    private static final Pattern RESP = Pattern.compile("^\\s*\\[(SPLIT\\s+L\\d+|[BLN]\\d+)\\]\\s*(.*)$");

    private KbSource.EpEn episodeEn(Job job, KbSource.Catalog cat, KbSource.CatalogEn en, KbSource.Script s, KbSource.Episode e,
                                    String idea, String ruleBlock, Path cache) throws Exception {
        Set<String> allLoc = new LinkedHashSet<>();
        for (KbSource.Loc l : cat.locs()) allLoc.add(l.code());
        Set<String> allWear = cat.allCharCodes();
        KbSource.EpAlloc alloc = cat.ep(e.no);
        Set<String> epWear = new LinkedHashSet<>(), epLoc = new LinkedHashSet<>();
        if (alloc != null) { epWear.addAll(alloc.chars()); epLoc.addAll(alloc.locs()); }
        for (String n : e.notes) for (String c : KbSource.codes(n)) (c.startsWith("LOC-") ? epLoc : epWear).add(c);
        for (KbSource.Block b : e.blocks()) for (String n : b.meta) for (String c : KbSource.codes(n)) (c.startsWith("LOC-") ? epLoc : epWear).add(c);
        for (KbSource.Wear w : cat.wears()) if (w.scenes().matches(".*\\bT" + e.no + "\\b.*") && w.code().contains("-FB-")) epWear.add(w.code());

        StringBuilder u = new StringBuilder();
        u.append("EPISODE ").append(e.no).append(" of ").append(s.episodes.size()).append(" — ").append(e.title).append("\n\n");
        u.append("EPISODE NOTES (Vietnamese, context only):\n").append(String.join("\n", e.notes)).append("\n");
        if (alloc != null && !alloc.note().isBlank()) u.append("Catalogue note for this episode: ").append(alloc.note()).append("\n");
        u.append("\nLOCATION CODES expected in this episode: ").append(String.join(", ", epLoc)).append("\nAll location codes (use only these):\n");
        for (KbSource.LocEn l : en.locs()) {
            KbSource.Loc src = cat.loc(l.code());
            u.append("- ").append(l.code()).append(" = ").append(l.intExt()).append(". ").append(l.place()).append(src == null ? "" : " (" + src.name() + ")").append("\n");
        }
        u.append("\nWARDROBE CODES expected in this episode: ").append(String.join(", ", epWear)).append("\nAll wardrobe codes (use only these):\n");
        for (KbSource.PersonEn p : en.people())
            for (var w : p.wardrobe().entrySet()) u.append("- ").append(w.getKey()).append(" = ").append(p.name()).append(": ").append(KbSource.clip(w.getValue())).append("\n");
        u.append("\nTHE EPISODE, block by block. Translate every [L] and [N] line; [D] [M] [S] lines are context only (never output them).\n");
        Set<String> want = new LinkedHashSet<>();
        Set<String> blocks = new LinkedHashSet<>();
        Set<String> lineIds = new LinkedHashSet<>();
        for (KbSource.Scene sc : e.scenes)
            for (KbSource.Block b : sc.blocks) {
                if (b.lines.isEmpty()) continue;
                blocks.add(b.id);
                u.append("\n[").append(b.id).append("] ").append(b.kind).append(" in Word scene ").append(sc.no).append(" “").append(sc.title).append("”")
                        .append(b.timing.isEmpty() ? "" : " · " + b.timing).append(b.place.isEmpty() ? "" : " · " + b.place)
                        .append("FLASHBACK".equals(b.kind) || "RESUME".equals(b.kind) || "PART".equals(b.kind) ? " · " + b.header : "").append("\n");
                for (String mt : b.meta) u.append("    (meta) ").append(mt).append("\n");
                for (KbSource.Line l : b.lines) {
                    lineIds.add(l.id);
                    switch (l.kind) {
                        case CUE -> {
                            String n = "N" + l.id.substring(1);
                            want.add(n);
                            u.append("[").append(n).append("] note of ").append(l.speaker).append(l.phone ? " (phone)" : l.channel.isEmpty() ? "" : " (" + l.channel + ")").append(": ").append(l.note).append("\n");
                            u.append("[D] ").append(l.speaker).append(" says: \"").append(l.text).append("\"\n");
                        }
                        case MSG -> u.append("[M] text message from ").append(l.speaker).append(": \"").append(l.text).append("\"\n");
                        case SCREEN -> u.append("[S] on screen: ").append(l.text).append("\n");
                        case END -> u.append("[S] (end of episode)\n");
                        case TRANS -> { want.add(l.id); u.append("[").append(l.id).append("] TRANSITION: ").append(l.text).append("\n"); }
                        default -> { want.add(l.id); u.append("[").append(l.id).append("] ").append(l.text).append("\n"); }
                    }
                }
            }

        String system = """
                You translate one episode of a micro-drama from Vietnamese into screenplay English for a video pipeline, line by line, and say \
                where each block happens. The spoken lines ([D]) are already English and are NOT yours to change: they are shown only as context.
                Answer with lines only, in this exact shape, nothing else:
                [B3] LOC=<location code> | TIME=<time> | WEARS=<wardrobe codes, comma-separated>
                [L12] <English>
                [N13] <English>
                [SPLIT L40] LOC=<location code> | TIME=<time> | WEARS=<codes>
                Rules:
                - One [B] line for every block. LOC: the code of the place the block happens in (the Vietnamese place after "|" and the episode notes \
                tell you; a flashback block happens where the flashback is, not where the scene is; a block that returns from a flashback is back \
                in the scene's place). TIME: a short UPPERCASE time of day or continuity word (LATE AFTERNOON, NIGHT, MORNING, CONTINUOUS, \
                MOMENTS LATER, ONE YEAR LATER); a flashback block ends its TIME with ", FLASHBACK". WEARS: the wardrobe code of every catalogued \
                person physically seen in the block (not a voice on the phone, not a sender of a text), chosen with the episode notes \
                (e.g. a hospital variant only for the scenes it is listed for).
                - [SPLIT Lk] only when the place changes INSIDE a block (cut to another room, another building): the new place starts with line Lk. \
                Not for camera moves within the same place.
                - Every [L] and [N] line exactly once, one line each, same id. Keep every fact, action, object, sound and camera direction; add \
                nothing; present tense; keep names; no @codes, no Vietnamese words; English words and quotes already in the line stay exactly.
                - A younger / child / past version of a person is a separate catalogued person with its own name (Young Grace, Little Dylan, \
                Younger June): in a block whose WEARS lists that version's code, call that person by that name only, never by the grown-up's \
                name. A person seen only in a photo or heard only as a voice is not in WEARS.
                - [N] is the performance note of the spoken line under it: a short English note (at most 30 words) — "to <Name>" first when the \
                Vietnamese says who the speaker looks at / talks to (drop "nhìn và nói với … cùng lúc"), then face, voice, gesture. When the \
                Vietnamese says OFF-SCREEN / CÙNG LÚC and moves the camera to someone else, write "camera on <Name> as <he/she> speaks — <what \
                that person does>". Never write the words off-screen, on screen, O.S., V.O., phone, TV; no parentheses, no colons.
                - A TRANSITION line becomes exactly one of: CUT TO: / SMASH CUT TO: / MATCH CUT TO: / DISSOLVE TO: — and if it goes to another \
                place, put a [SPLIT] at the first line of the new place.
                """ + "\n===== CONTENT COMPLIANCE =====\n" + ruleBlock;

        Map<String, String> text = new LinkedHashMap<>(), notes = new LinkedHashMap<>();
        Map<String, KbSource.Where> where = new LinkedHashMap<>(), splits = new LinkedHashMap<>();
        String extra = "";
        for (int attempt = 0; attempt < 2; attempt++) {
            checkBudget(job);
            String answer = ask(job, system, u + extra, cache, "tập " + e.no);
            List<String> bad = new ArrayList<>();
            for (String line : answer.replace("\r", "").split("\n")) {
                Matcher m = RESP.matcher(line);
                if (!m.matches()) continue;
                String id = m.group(1).replaceAll("\\s+", " "), val = m.group(2).strip();
                if (id.startsWith("B") || id.startsWith("SPLIT")) {
                    KbSource.Where w = where(val, allLoc, allWear, id, bad);
                    if (w == null) continue;
                    if (id.startsWith("B")) { if (blocks.contains(id)) where.put(id, w); }
                    else {
                        String l = id.substring(6);
                        if (lineIds.contains(l)) splits.put(l, w);
                        else bad.add("[" + id + "]: line " + l + " is not in this episode");
                    }
                } else if (want.contains(id)) {
                    if (val.isEmpty()) continue;
                    List<String> vi = KbSource.leftoverVietnamese(val);
                    if (!vi.isEmpty()) { bad.add("[" + id + "] still has Vietnamese words (" + String.join(", ", vi) + "): " + KbSource.clip(val)); continue; }
                    if (id.startsWith("N")) notes.put(id.replace('N', 'L'), val);
                    else text.put(id, val);
                }
            }
            for (String b : blocks) if (!where.containsKey(b)) bad.add("[" + b + "] is missing");
            for (String w : want) if (!(w.startsWith("N") ? notes.containsKey(w.replace('N', 'L')) : text.containsKey(w))) bad.add("[" + w + "] is missing");
            if (bad.isEmpty()) return new KbSource.EpEn(text, notes, where, splits);
            job.log("error", "Tập " + e.no + ": bản dịch còn " + bad.size() + " chỗ thiếu/sai — xin lại đúng các chỗ đó. " + String.join(" · ", bad.subList(0, Math.min(6, bad.size()))));
            extra = "\n\n===== YOUR PREVIOUS ANSWER MISSED OR BROKE THESE — answer ONLY these ids now, same shape =====\n- " + String.join("\n- ", bad);
        }
        throw new IllegalStateException("Tập " + e.no + ": Claude chưa dịch đủ sau 2 lượt — xem log.");
    }

    private static KbSource.Where where(String val, Set<String> locs, Set<String> wears, String id, List<String> bad) {
        Map<String, String> kv = new LinkedHashMap<>();
        for (String part : val.split("\\|")) {
            int i = part.indexOf('=');
            if (i > 0) kv.put(part.substring(0, i).strip().toUpperCase(Locale.ROOT), part.substring(i + 1).strip());
        }
        String loc = kv.getOrDefault("LOC", "").replace("@", "").strip();
        if (!locs.contains(loc)) { bad.add("[" + id + "]: LOC " + loc + " is not a location code"); return null; }
        List<String> w = new ArrayList<>();
        for (String c : KbSource.codes(kv.getOrDefault("WEARS", "")))
            if (wears.contains(c)) w.add(c);
            else bad.add("[" + id + "]: WEARS " + c + " is not a wardrobe code");
        return new KbSource.Where(loc, kv.getOrDefault("TIME", "CONTINUOUS"), w);
    }

    // ------------------------------------------------------------------ gọi Claude (có lưu đệm)

    private String ask(Job job, String system, String user, Path cache, String unit) throws Exception {
        checkCancel(job);
        String key = sha(system + "\n\u0000\n" + user);
        Path f = cache.resolve(key + ".txt");
        if (Files.exists(f)) {
            job.log("info", "(" + unit + ": dùng lại bản đã dịch trước đó — không tốn token)");
            return Files.readString(f, StandardCharsets.UTF_8);
        }
        ClaudeService.Reply r = claude.text(system, List.of(MessageParam.ofUser(user)), 32000, job, t -> {}, Steps.BRIDGE, unit);
        if (r.refused()) throw new IllegalStateException("Claude từ chối (" + unit + ").");
        if (r.cut()) throw new IllegalStateException("Câu trả lời bị cắt vì quá dài (" + unit + ").");
        Files.writeString(f, r.text(), StandardCharsets.UTF_8);
        return r.text();
    }

    private static String sha(String s) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-1").digest(s.getBytes(StandardCharsets.UTF_8)));
    }

    private void checkCancel(Job job) {
        if (job.cancelRequested) throw new ClaudeService.CancelledException();
    }

    private void checkBudget(Job job) {
        Settings s = settings.get();
        if (s.maxCostPerRun > 0 && job.cost >= s.maxCostPerRun) {
            job.status = Job.Status.PAUSED;
            job.message = String.format("Đã chạm giới hạn chi phí $%.2f cho một lần chạy. Bấm nhập lại để làm tiếp (các tập đã dịch được dùng lại, không tốn thêm).", s.maxCostPerRun);
            job.log("error", job.message);
            throw new PipelineService.BudgetPause();
        }
    }
}
