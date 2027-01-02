package studio.script;

import com.anthropic.models.messages.MessageParam;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Cầu nối Writer Pipeline → Omni-Flash-Pipeline (GĐ3), chạy sau khi chủ dự án Duyệt kịch bản:
 * 1. Kịch bản: đổi dòng thoại Writer `**NAME** (note) "line"` thành dạng parse-source đọc được `**NAME (note):** line`
 *    (bằng code, không đổi một chữ thoại nào). Không đổi thì Omni coi thoại là hành động mà không báo lỗi.
 * 2. characters.md: Claude viết lại theo định dạng Omni (`## NAME — AGE` + Id/Aliases/Visual/Voice), chỉ từ những gì
 *    IDEA/kịch bản/hồ sơ đã có; ngoại hình chưa có thì ghi đề xuất có đánh dấu để duyệt. Có nạp quy chuẩn nội dung.
 * 3. Kiểm bằng chính bộ đọc của Omni (`parse-source.mjs --dry`): số câu thoại đọc được phải bằng số câu đã chuyển.
 * Bản gốc của Writer vẫn ở writer/draft-N/; bản đã chuyển ghi vào input/ (kèm characters.writer.md và bridge-report.md).
 */
// lint:bounded-calls(3) — viết characters.md 1 lượt + tối đa 2 lượt sửa theo lỗi của bộ đọc Omni (R-BIZ-3)
@Service
public class BridgeService {
    /** dòng thoại Writer: **TÊN** (ghi chú) "lời" — có thể nhiều đoạn "…" (beat) "…" trên một dòng */
    private static final Pattern W_LINE = Pattern.compile("^(\\s*)\\*\\*([A-Z][^*]*?)\\*\\*\\s*(?:\\(([^)]*)\\))?\\s*\"(.*)\"\\s*$");
    private static final Pattern DRY_JSON = Pattern.compile("^\\{.*\"lines\"\\s*:\\s*(\\d+).*\\}$", Pattern.MULTILINE);

    private final SettingsStore settings;
    private final ProjectStore store;
    private final ClaudeService claude;
    private final RulesStore rules;
    private final WriterPipelineService writer;

    private final VisualBible bible;
    private final CastGuard cast;

    public BridgeService(SettingsStore settings, ProjectStore store, ClaudeService claude, RulesStore rules, WriterPipelineService writer,
                         VisualBible bible, CastGuard cast) {
        this.bible = bible;
        this.cast = cast;
        this.settings = settings;
        this.store = store;
        this.claude = claude;
        this.rules = rules;
        this.writer = writer;
    }

    public record Converted(String text, int dialogue, Set<String> cues) {}

    /** Đổi thoại sang dạng Omni. Nháy kép cong được đổi về nháy thẳng trước. Chữ thoại giữ nguyên. */
    public static Converted convertScript(String src) {
        StringBuilder out = new StringBuilder();
        int n = 0;
        Set<String> cues = new LinkedHashSet<>();
        for (String line : src.replace("\r\n", "\n").split("\n", -1)) {
            String l = line.replace('“', '"').replace('”', '"');
            Matcher m = W_LINE.matcher(l);
            String name = m.matches() ? m.group(2).strip() : "";
            if (m.matches() && !name.startsWith("INT") && !name.startsWith("EXT") && !name.startsWith("I/E") && !name.startsWith("Characters")) {
                String note = m.group(3) == null ? "" : m.group(3).strip();
                // "A." (beat) "B." → A. (beat) B.
                String text = m.group(4).replaceAll("\"\\s*(\\([^)]*\\))\\s*\"", " $1 ").replaceAll("\"\\s+\"", " ").strip();
                out.append(m.group(1)).append("**").append(name).append(note.isEmpty() ? "" : " (" + note + ")").append(":** ").append(text);
                n++;
                cues.add(name.replaceAll("\\s*\\(.*$", "").strip());
            } else {
                out.append(line);
            }
            out.append('\n');
        }
        String t = out.toString();
        if (t.endsWith("\n\n")) t = t.substring(0, t.length() - 1);
        return new Converted(t, n, cues);
    }

    public void run(Job job, Project p) throws Exception {
        WriterPipelineService.State st = writer.state(p.id);
        if (st == null || st.approvedAt.isBlank()) throw new IllegalStateException("Chưa duyệt kịch bản Writer Pipeline — duyệt trước rồi mới chuyển sang bước làm prompt.");
        Path draft = writer.dir(p.id).resolve(st.approvedDraft);
        String script = WriterPipelineService.read(draft.resolve("final script.md"));
        String chars = WriterPipelineService.read(draft.resolve("characters.md"));
        String idea = WriterPipelineService.read(writer.dir(p.id).resolve("input.md"));
        if (!st.dnaSlug.isBlank()) {
            // MICRO_DRAMA: Scene Intent / HIDDEN FROM VIEWER là ghi chú cho Seedance (nhánh Seedance đọc thẳng bản gốc runs/<slug>/), không đưa vào Omni
            String clean = MicroDramaWriter.withoutSceneNotes(script);
            if (!clean.equals(script)) job.log("info", "Bỏ các dòng > SCENE INTENT / > HIDDEN FROM VIEWER của MICRO_DRAMA khỏi bản đưa sang Omni.");
            script = clean;
        }
        bridge(job, p, idea, script, chars, "Bản đã duyệt: `" + st.approvedDraft + "` (" + st.approvedAt + ")", "bản " + st.approvedDraft);
    }

    /** Ba phần đầu vào (IDEA không bắt buộc) + mô tả nguồn + các file gốc để chép vào input/imported/. */
    public record Sources(String idea, String script, String characters, String describe, Map<String, String> originals) {}

    /** Dòng đánh dấu của file gộp: "===== IDEA =====", "===== KỊCH BẢN =====", "===== NHÂN VẬT =====" (nhận cả SCRIPT / CHARACTERS). */
    private static final Pattern MARK = Pattern.compile("^\\s*(?:#+\\s*)?={3,}\\s*([^=]+?)\\s*={3,}\\s*$");

    private static String part(String label) {
        String n = ProjectStore.slug(label);
        if (n.startsWith("idea") || n.startsWith("y-tuong") || n.equals("input")) return "idea";
        if (n.startsWith("kich-ban") || n.startsWith("script") || n.startsWith("screenplay")) return "script";
        if (n.startsWith("nhan-vat") || n.startsWith("character")) return "chars";
        return null;
    }

    /** Ghép ba phần thành một file gộp. */
    public static String combine(String idea, String script, String chars) {
        return "===== IDEA =====\n" + (idea == null ? "" : idea.strip()) + "\n\n"
                + "===== KỊCH BẢN =====\n" + script.strip() + "\n\n"
                + "===== NHÂN VẬT =====\n" + chars.strip() + "\n";
    }

    /** Tách file gộp theo dòng đánh dấu: [idea, script, characters]. Trả null nếu file không có dấu nào. */
    public static String[] splitCombined(String text) {
        StringBuilder[] parts = {new StringBuilder(), new StringBuilder(), new StringBuilder()};
        StringBuilder cur = null;
        boolean any = false;
        for (String line : text.replace("\r\n", "\n").split("\n", -1)) {
            Matcher m = MARK.matcher(line);
            String k = m.matches() ? part(m.group(1)) : null;
            if (k != null) {
                any = true;
                cur = parts["idea".equals(k) ? 0 : "script".equals(k) ? 1 : 2];
                continue;
            }
            if (cur != null) cur.append(line).append('\n');
        }
        if (!any) return null;
        return new String[]{parts[0].toString().strip(), parts[1].toString().strip(), parts[2].toString().strip()};
    }

    /** Một file người dùng chọn (tên + nội dung). */
    public record Upload(String name, String text) {}

    /**
     * Nhận diện file theo tên (chỉ .md/.txt): nhân vật = tên có "character" / "nhân vật"; kịch bản = tên có "kịch bản" / "script"
     * (không có thì file còn lại dài nhất); IDEA = input.md / tên có "idea" (không bắt buộc).
     * Một file duy nhất = file gộp (tách theo dòng đánh dấu ===== IDEA / KỊCH BẢN / NHÂN VẬT =====).
     */
    public static Sources fromUploads(List<Upload> all, String where) {
        List<Upload> files = all.stream().filter(u -> u.name() != null && u.name().toLowerCase().matches(".*\\.(md|txt)$"))
                .sorted(java.util.Comparator.comparing(Upload::name)).toList();
        if (files.isEmpty()) throw new IllegalArgumentException("Không có file .md / .txt nào" + where + ".");
        Map<String, String> orig = new LinkedHashMap<>();
        if (files.size() == 1) {
            Upload u = files.get(0);
            String[] s = splitCombined(u.text());
            if (s == null) throw new IllegalArgumentException("File “" + u.name() + "” không có dòng đánh dấu ===== IDEA ===== / ===== KỊCH BẢN ===== / ===== NHÂN VẬT =====. "
                    + "Gộp 3 phần vào 1 file theo mẫu, hoặc chọn cả thư mục có input.md + kịch bản + characters.md.");
            if (s[1].isBlank()) throw new IllegalArgumentException("File gộp thiếu phần ===== KỊCH BẢN =====.");
            if (s[2].isBlank()) throw new IllegalArgumentException("File gộp thiếu phần ===== NHÂN VẬT =====.");
            orig.put(u.name(), u.text());
            return new Sources(s[0], s[1], s[2], "file gộp " + u.name() + " · IDEA " + (s[0].isBlank() ? "(trống)" : s[0].length() + " ký tự")
                    + " · kịch bản " + s[1].length() + " ký tự · nhân vật " + s[2].length() + " ký tự", orig);
        }
        Upload chars = null, idea = null, script = null;
        List<Upload> rest = new ArrayList<>();
        for (Upload f : files) {
            String n = ProjectStore.slug(f.name().replaceAll("\\.[^.]+$", ""));
            boolean isScript = n.contains("kich-ban") || n.contains("script") || n.contains("screenplay");
            if (chars == null && (n.contains("character") || n.contains("nhan-vat"))) chars = f;
            else if (script == null && isScript) script = f;
            else if (idea == null && !isScript && (n.equals("input") || n.contains("idea") || n.contains("y-tuong"))) idea = f;
            else rest.add(f);
        }
        if (script == null && !rest.isEmpty()) {
            Upload big = rest.get(0);
            for (Upload f : rest) if (f.text().length() > big.text().length()) big = f;
            script = big;
            rest.remove(big);
        }
        if (script == null) throw new IllegalArgumentException("Không tìm thấy file kịch bản (.md/.txt)" + where + ".");
        if (chars == null) throw new IllegalArgumentException("Không tìm thấy file nhân vật (tên có “characters” hoặc “nhân vật”)" + where + ".");
        for (Upload f : new Upload[]{idea, script, chars}) if (f != null) orig.put(f.name(), f.text());
        return new Sources(idea == null ? "" : idea.text(), script.text(), chars.text(),
                "kịch bản " + script.name() + " · nhân vật " + chars.name() + " · IDEA " + (idea == null ? "(không có)" : idea.name())
                        + (rest.isEmpty() ? "" : " · bỏ qua: " + String.join(", ", rest.stream().map(Upload::name).toList())), orig);
    }

    /** Đọc nguồn theo đường dẫn: một FILE GỘP hoặc một THƯ MỤC (chỉ các file ngay trong thư mục, không vào thư mục con). */
    public static Sources readSources(Path path) throws Exception {
        if (path != null && Files.isRegularFile(path))
            return fromUploads(List.of(new Upload(path.getFileName().toString(), WriterPipelineService.read(path))), "");
        if (path == null || !Files.isDirectory(path)) throw new IllegalArgumentException("Không thấy thư mục hoặc file: " + path);
        List<Upload> ups = new ArrayList<>();
        try (var s = Files.list(path)) {
            for (Path f : s.filter(Files::isRegularFile).toList())
                if (f.getFileName().toString().toLowerCase().matches(".*\\.(md|txt)$"))
                    ups.add(new Upload(f.getFileName().toString(), WriterPipelineService.read(f)));
        }
        return fromUploads(ups, " trong " + path);
    }

    /** Nhập nguồn (file gộp / thư mục) rồi chạy cầu nối như sau khi Duyệt Writer. File gốc của người dùng không bị đụng. */
    public void runFromSources(Job job, Project p, Sources src, String label) throws Exception {
        job.log("info", label + " — " + src.describe());
        Path orig = store.inputDir(p.id).resolve("imported");
        Files.createDirectories(orig);
        for (var e : src.originals().entrySet())
            Files.writeString(orig.resolve(e.getKey().replaceAll("[\\\\/:*?\"<>|]", "_")), e.getValue(), StandardCharsets.UTF_8);
        Files.writeString(orig.resolve("TAT-CA-GOP.md"), combine(src.idea(), src.script(), src.characters()), StandardCharsets.UTF_8);
        if (!src.idea().isBlank() && (p.writerIdea == null || p.writerIdea.isBlank())) {
            p.writerIdea = src.idea();
            store.save(p);
        }
        bridge(job, p, src.idea(), src.script(), src.characters(), "Nhập từ: `" + label + "`", label);
    }

    private void bridge(Job job, Project p, String idea, String script, String chars, String sourceLine, String sourceShort) throws Exception {
        String ruleBlock = rules.block(p.rules());
        if (ruleBlock.isBlank()) throw new IllegalStateException("Chưa chọn bộ quy chuẩn nội dung nào.");
        Path in = store.inputDir(p.id);
        Files.createDirectories(in);

        job.stage = "Cầu nối 1/3: chuyển thoại sang dạng Omni";
        job.log("stage", "▶ " + job.stage + " (" + sourceShort + ")");
        Converted c = convertScript(script);
        Files.writeString(in.resolve(ProjectStore.SCRIPT), c.text(), StandardCharsets.UTF_8);
        Files.writeString(in.resolve("characters.writer.md"), chars, StandardCharsets.UTF_8);
        job.log("info", "Đã chuyển " + c.dialogue() + " dòng thoại · người nói: " + String.join(", ", c.cues()));
        if (!bible.block(p).isBlank())
            job.log("info", "Series “" + p.series + "” có Visual Bible — nhân vật trùng tên/Id dùng lại nguyên Visual/Voice đã duyệt.");

        job.stage = "Cầu nối 2/3: characters.md theo định dạng Omni";
        job.log("stage", "▶ " + job.stage);
        String system = """
                You convert a micro-drama character file into the exact input format of the Omni-Flash-Pipeline (it is parsed by code).
                Output ONLY the new characters.md, no preamble, in this format (legacy layout), one block per character:

                # Characters

                ## FULL NAME — AGE
                One short line: role in the story (English).

                Id: CHAR-<FIRSTNAME in capitals, letters/digits only; add a suffix if two characters share a first name>
                Aliases: <every cue / short name the script uses for this person, comma-separated>
                Visual: <one paragraph in English: face, hair, build, signature outfit and palette>
                Voice: <one line in English: pitch, pace, texture, accent>
                Pressure: <see ACTING PROFILE below>
                Countered: <…>
                Falls: <…>
                Returns: <… only when the story gives a comeback>
                Breaks when: <… only when the story gives it>
                Mask: <…>

                Rules:
                - AGE is a number. Every character in a romantic or intimate scene must be 18 or older.
                - Include EVERY person who speaks or is named on screen in the script (the speaker cues are listed). Also include \
                every single person with no lines who appears in two or more scenes or takes or hands things to the characters (an \
                assistant, a driver, an umpire): Id from the role (CHAR-ASSISTANT), their own Visual, never the signature colour or \
                garment of a main character. Without a reference image the video model draws such a person as a copy of someone else. \
                A group is never a character, even when the script lists it among the non-speaking characters: a crowd, a board, a \
                team, the parents, the players, the families, a system voice or a TV announcer: leave it out (the video describes a \
                group in words; one face for a group fills the stands with copies and steals the face of a main character).
                - Use only facts from the IDEA, the Writer's character file and the script. Do not change names, ages, relationships \
                or anything the script states. Where appearance or voice is not stated anywhere, write a concise, ordinary, fictional \
                proposal that fits the age, role and setting and end that line with " (proposed)". Never model a person on a real or \
                famous individual; no brand names or logos.
                - Visual describes how the person looks, not feelings or story.
                - OWN FACE (Google Flow refuses faces that read as a known person: PUBLIC_ERROR_PROMINENT_PEOPLE_FILTER_FAILED): \
                every face in Visual names at least 3 ordinary, slightly imperfect traits of its own, with the side where it matters \
                (e.g. a bump on the nose bridge, eyes set a little close, the left brow higher than the right, freckles across the nose, \
                a small mole on the jaw, a slight gap between the front teeth, ears that stick out, under-eye shadows). Never write a \
                face as a list of ideal features and never use beauty words (flawless, porcelain, perfect, stunning, beautiful, \
                handsome, chiseled, high cheekbones, glossy waves). Keep what the script states; add these traits where it is silent \
                and mark them " (proposed)".
                """ + "\n" + Acting.PROFILE_RULES + bible.block(p) + "\n\n===== CONTENT COMPLIANCE =====\n" + ruleBlock;
        String user = "SPEAKER CUES IN THE SCRIPT: " + String.join(", ", c.cues())
                + "\n\n===== IDEA =====\n" + (idea.isBlank() ? "(none)" : idea)
                + "\n\n===== WRITER characters.md =====\n" + chars
                + "\n\n===== SCRIPT (final script.md) =====\n" + c.text();
        String omniChars = complete(job, system, user);
        Files.writeString(in.resolve(ProjectStore.CHARACTERS), omniChars, StandardCharsets.UTF_8);
        // nhân vật có tên lặp lại nhiều tập mà bản trên bỏ sót → bổ sung (không thì Omni xếp họ vào vai phụ, không có ảnh tham chiếu)
        if (cast.fill(job, p, in.resolve(ProjectStore.SCRIPT), in.resolve(ProjectStore.CHARACTERS)) > 0)
            omniChars = Files.readString(in.resolve(ProjectStore.CHARACTERS), StandardCharsets.UTF_8);
        // nhóm không lời (đám đông, ban phụ huynh, đội…) không làm nhân vật có ảnh: một khuôn mặt cho cả nhóm → bản sao + tráo mặt người chính
        CastGroups.Result groups = CastGroups.dropSilentGroups(omniChars, c.cues());
        if (!groups.dropped().isEmpty()) {
            omniChars = groups.text();
            Files.writeString(in.resolve(ProjectStore.CHARACTERS), omniChars, StandardCharsets.UTF_8);
            job.log("info", "Bỏ " + groups.dropped().size() + " nhóm người không lời khỏi danh sách nhân vật (video tả bằng lời, không dùng ảnh một người cho cả nhóm): "
                    + String.join(", ", groups.dropped().stream().map(d -> d.name() + " (" + d.id() + ")").toList()));
        }
        // tạo hình: thị trường Mỹ + hai người dễ bị video tráo mặt → Claude sửa đúng các dòng Visual đó (1 lượt), còn thì báo
        List<String> look = CastLook.issues(CastLook.parse(omniChars), CastLook.checkMarket(p.rules()));
        if (!look.isEmpty()) {
            job.log("info", "Tạo hình nhân vật có " + look.size() + " điểm chưa đạt — Claude sửa các dòng Visual đó: " + String.join(" · ", look.subList(0, Math.min(3, look.size()))));
            String fixed = complete(job, system, user + "\n\n===== YOUR PREVIOUS OUTPUT =====\n" + omniChars
                    + "\n\n===== CASTING PROBLEMS (fix exactly these in the Visual lines, mark changed traits \" (proposed)\", keep everything else "
                    + "byte for byte; characters fixed by the Visual Bible above stay as they are) =====\n- " + String.join("\n- ", look));
            fixed = CastGroups.dropSilentGroups(fixed, c.cues()).text(); // lượt sửa không được đưa nhóm trở lại
            if (CastLook.parse(fixed).size() >= CastLook.parse(omniChars).size()) {
                omniChars = fixed;
                Files.writeString(in.resolve(ProjectStore.CHARACTERS), omniChars, StandardCharsets.UTF_8);
                look = CastLook.issues(CastLook.parse(omniChars), CastLook.checkMarket(p.rules()));
            }
            if (!look.isEmpty()) job.log("error", "Tạo hình nhân vật còn " + look.size() + " điểm cần xem (bridge-report.md).");
        }

        // danh mục sản xuất (03/12/2026): bộ biên kịch có sẵn mã đạo cụ và mã trang phục theo cảnh; kịch bản Writer thì không, nên bước SPECS của engine
        // tự chọn và chọn thiếu (hộp bánh, xô bóng, cốc cà phê không ảnh; một bộ đồ cho cả phim). Lập danh mục cùng định dạng → SPECS nhận làm danh sách phải có.
        job.stage = "Cầu nối 2b/3: danh mục sản xuất (đạo cụ, đổi trang phục)";
        job.log("stage", "▶ " + job.stage);
        try {
            String catSystem = """
                    You are the props master and costume supervisor of a micro-drama. From the SCRIPT and the CHARACTERS, list what the video \
                    model must keep looking the same. Output ONLY JSON:
                    {"props":[{"code":"PROP-01","desc":"<the object in English: what it is, shape, colour, size, material, how it opens or works, \
                    any writing on it exactly>","episodes":[1],"scenes":["EP01-SC02","EP03-SC01"]}],
                     "outfits":[{"who":"<character name>","look":"<the outfit in English: garments, colours, shoes>","scenes":"<scene headings or \
                    numbers where it is worn>"}]}
                    Rules:
                    - props (reference-image rule, Owner 2026-12-14, the same as the Seedance branch): only an object the audience must recognise \
                    as this very one in TWO OR MORE scenes (or read its marking there) — held, passed, opened, carried, worn as an accessory or \
                    written on. An object seen in a single scene, or one whose kind is all that matters (a phone, keys, a cup), is NOT listed: the \
                    video prompt describes it in words. Not furniture or set dressing; not screens or text only (a bank balance on a phone is the \
                    phone). One entry per object; describe it the same way the script implies; "scenes" names every scene it is seen in as \
                    EP<episode>-SC<scene number in that episode>.
                    - outfits: only CHANGES — an outfit different from the person's look in the character file (pyjamas at night, a uniform, a \
                    hospital gown, a party dress), with where it is worn. Not passing states (wet, torn).
                    - Use only what the script and the character file say or clearly imply; never invent new events.""";
            String catText = complete(job, catSystem, "===== CHARACTERS =====\n" + omniChars + "\n\n===== SCRIPT =====\n" + c.text());
            Object[] cat = WriterProps.parseCatalogue(catText);
            @SuppressWarnings("unchecked") List<WriterProps.Prop> props = (List<WriterProps.Prop>) cat[0];
            @SuppressWarnings("unchecked") List<WriterProps.Outfit> outfits = (List<WriterProps.Outfit>) cat[1];
            WriterProps.write(in, props, outfits, "Cầu nối Writer → Omni (" + sourceShort + ")");
            job.log("info", "Danh mục sản xuất: " + props.size() + " đạo cụ (chỉ món xuất hiện từ 2 cảnh — quy tắc ảnh v5), " + outfits.size()
                    + " lần đổi trang phục — bước SPECS làm ảnh cho món phải nhận ra đúng nó qua các cảnh và cho từng bộ đồ.");
        } catch (Exception ex) {
            job.log("error", "Không lập được danh mục sản xuất (" + ex.getMessage() + ") — engine tự chọn đạo cụ / trang phục như trước.");
        }

        job.stage = "Cầu nối 3/3: kiểm bằng bộ đọc của Omni (parse-source --dry)";
        job.log("stage", "▶ " + job.stage);
        StringBuilder report = new StringBuilder("# Cầu nối Writer → Omni\n\n- " + sourceLine + "\n- Dòng thoại đã chuyển: " + c.dialogue() + "\n");
        if (!look.isEmpty()) report.append("\n## Tạo hình nhân vật cần xem lại (kiểm bằng code)\n\n- ").append(String.join("\n- ", look)).append("\n\n");
        // hồ sơ diễn (Pressure / Countered / Falls / Mask …): planner Omni dựa vào đây để mỗi người diễn theo tính cách riêng
        List<Acting.Profile> prof = Acting.parse(omniChars);
        List<String> noActing = prof.stream().filter(x -> x.behavior().isEmpty()).map(Acting.Profile::name).toList();
        job.log(noActing.isEmpty() ? "info" : "error", "Hồ sơ diễn: " + (prof.size() - noActing.size()) + "/" + prof.size() + " nhân vật có Pressure/Countered/Falls/Mask"
                + (noActing.isEmpty() ? "" : " — thiếu: " + String.join(", ", noActing)));
        if (!noActing.isEmpty()) report.append("\n## Nhân vật chưa có hồ sơ diễn (Pressure / Countered / Falls / Mask)\n\n- ").append(String.join("\n- ", noActing)).append("\n\n");
        String dry = dryRun(job, in);
        // lỗi ở kịch bản (cảnh chèn không có INT./EXT.) sửa bằng code — Claude chỉ viết lại characters.md, không sửa được lỗi này
        if (dry.contains("has no slugline")) {
            SlugFix.Result sf = SlugFix.fix(Files.readString(in.resolve(ProjectStore.SCRIPT), StandardCharsets.UTF_8));
            if (sf.changed()) {
                Files.writeString(in.resolve(ProjectStore.SCRIPT), sf.text(), StandardCharsets.UTF_8);
                job.log("info", "Kịch bản có " + sf.merged().size() + " cảnh chèn không có INT./EXT. — đã gộp vào cảnh ngay trước thành dòng \"Insert — …\": "
                        + String.join("; ", sf.merged()));
                report.append("- Cảnh chèn đã gộp vào cảnh trước: ").append(String.join("; ", sf.merged())).append("\n");
                dry = dryRun(job, in);
            }
            if (!sf.left().isEmpty())
                job.log("error", "Cảnh đầu tập không có INT./EXT. (không gộp được): " + String.join("; ", sf.left()));
        }
        for (int fixRound = 0; fixRound < 2 && dry.contains("input errors") && charactersError(dry); fixRound++) {
            job.log("info", "Bộ đọc của Omni báo lỗi characters.md — Claude sửa đúng các lỗi này (lần " + (fixRound + 1) + ").");
            omniChars = complete(job, system, user + "\n\n===== YOUR PREVIOUS OUTPUT =====\n" + omniChars
                    + "\n\n===== PARSER ERRORS (fix exactly these, keep everything else) =====\n" + AgentTools.tail(dry, 4000));
            Files.writeString(in.resolve(ProjectStore.CHARACTERS), omniChars, StandardCharsets.UTF_8);
            dry = dryRun(job, in);
        }
        job.log("pipeline", AgentTools.tail(dry, 3000));
        Matcher m = DRY_JSON.matcher(dry);
        int read = m.find() ? Integer.parseInt(m.group(1)) : -1;
        report.append("- Omni đọc được: ").append(read < 0 ? "(không đọc được kết quả)" : read + " dòng thoại").append("\n\n```\n").append(AgentTools.tail(dry, 3000)).append("\n```\n");
        Files.writeString(in.resolve("bridge-report.md"), report.toString(), StandardCharsets.UTF_8);
        if (dry.contains("input errors"))
            throw new IllegalStateException(charactersError(dry)
                    ? "Bộ đọc của Omni vẫn báo lỗi ở characters.md sau 2 lần sửa. Xem log, sửa tay ở tab “Kịch bản có sẵn” rồi chạy lại."
                    : "Bộ đọc của Omni báo lỗi ở kịch bản (final script.md), không phải characters.md — xem input/bridge-report.md (số dòng ở đầu mỗi lỗi), "
                      + "sửa kịch bản gốc rồi nhập lại.");
        if (read == 0 && c.dialogue() > 0)
            throw new IllegalStateException("Omni không đọc được dòng thoại nào (kịch bản có " + c.dialogue() + ") — xem input/bridge-report.md.");
        if (read != c.dialogue())
            job.log("error", "Lưu ý: Omni đếm " + read + " dòng thoại, bản chuyển có " + c.dialogue() + " dòng (thoại kênh V.O./điện thoại có thể được tính riêng). "
                    + "Kiểm tra input/bridge-report.md trước khi chạy.");
        job.stage = "Cầu nối xong";
        job.message = "Kịch bản và nhân vật đã sẵn sàng cho bước làm prompt (Omni Nhánh B): " + (read == c.dialogue() ? "Omni đọc đủ " + read + " dòng thoại. " : "Omni đọc được " + read + " dòng thoại. ")
                + "Duyệt các dòng Visual/Voice có “(proposed)” trong characters.md trước khi chạy.";
        job.log("stage", "✅ " + job.message);
    }

    /** Bộ đọc báo lỗi có dòng nào chỉ vào characters.md không (lỗi kịch bản thì Claude viết lại nhân vật cũng vô ích). */
    static boolean charactersError(String dry) {
        for (String l : dry.split("\r?\n"))
            if (l.strip().startsWith("characters.md")) return true;
        return !dry.matches("(?s).*\\n\\s*final script\\.md:\\d+.*"); // không rõ file → giữ cách cũ
    }

    private String complete(Job job, String system, String user) throws Exception {
        if (job.cancelRequested) throw new ClaudeService.CancelledException();
        ClaudeService.Reply r = claude.text(system, List.of(MessageParam.ofUser(user)), 32000, job, t -> job.log("delta", t), Steps.BRIDGE, "characters.md");
        if (r.refused()) throw new IllegalStateException("Claude từ chối bước chuyển nhân vật.");
        String t = r.text().strip();
        if (t.startsWith("```")) t = t.replaceAll("^```[a-z]*\\n", "").replaceAll("\\n```\\s*$", "");
        return t.strip() + "\n";
    }

    /** Kiểm input/ bằng chính bộ đọc của Omni (không ghi gì). Dùng cả cho kịch bản có sẵn (chế độ SCRIPT). */
    public String dryRun(Job job, Path in) throws Exception {
        Path omni = Engines.omni(settings.get());
        Path tool = omni.resolve("production-template").resolve("tools").resolve("parse-source.mjs");
        if (!Files.isRegularFile(tool)) throw new IllegalStateException("Không thấy " + tool + " (bộ Omni-Flash-Pipeline).");
        List<String> cmd = new ArrayList<>(List.of(PipelineService.findNode(), tool.toString(), "--dry",
                "--script", in.resolve(ProjectStore.SCRIPT).toString(), "--characters", in.resolve(ProjectStore.CHARACTERS).toString()));
        AgentTools.ProcResult r = AgentTools.exec(cmd, tool.getParent(), job, 2);
        return r.out();
    }
}
