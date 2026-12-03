package studio.script;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.stereotype.Component;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * Bộ quy chuẩn nội dung. Mỗi bộ có nhóm: "platform" (nền tảng tạo video) hoặc "genre" (loại video).
 * Lưu ở data/rules.json để người dùng sửa / thêm (ví dụ khi gặp một prompt bị chặn).
 * Luật được viết để tuân thủ chính sách, KHÔNG phải để lách bộ lọc.
 */
@Component
public class RulesStore {
    public static class RuleSet {
        public String id;
        public String name;
        /** platform | genre | custom */
        public String group;
        public String description = "";
        /** Mỗi luật một dòng. Tiền tố [Chính thức] = trích từ chính sách / tài liệu; [Kinh nghiệm] = cách làm an toàn. */
        public String rules = "";
        public boolean builtin;
    }

    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);
    private final Path file = Paths2.data().resolve("rules.json");
    private List<RuleSet> cached;

    public synchronized List<RuleSet> list() {
        if (cached == null) {
            try {
                if (Files.exists(file)) {
                    cached = M.readValue(file.toFile(), new TypeReference<List<RuleSet>>() {});
                    // bổ sung bộ mặc định mới (nếu bản app mới thêm) mà không ghi đè bản người dùng đã sửa
                    for (RuleSet d : defaults())
                        if (cached.stream().noneMatch(r -> r.id.equals(d.id))) cached.add(d);
                    // bộ mặc định đã viết lại: bản người dùng CHƯA sửa (trùng nguyên văn bản cũ) thì thay bằng bản mới; bản đã sửa giữ nguyên
                    for (RuleSet d : defaults())
                        cached.replaceAll(r -> r.id.equals(d.id) && r.builtin && OLD_DEFAULTS.contains(sha(r.rules)) ? d : r);
                } else {
                    cached = defaults();
                }
                save(cached);
            } catch (Exception e) {
                cached = defaults();
            }
        }
        return cached;
    }

    /** sha256 của bản mặc định cũ đã được thay (25/11/2026: technique-i2v-space-lock bản 23/11 — "beat dài thì tách cut 3–5s" trái khung cut khóa của engine) */
    private static final java.util.Set<String> OLD_DEFAULTS = java.util.Set.of("60e8190a4ebb18e420250628c5f99e8ac40dea56e541cbbd3272cdc2730f10ad",
            "97a734ac53fe888b9ab0d9eba2de1f149162b703da1aad3ae5726d449431999c", // bản 25/11 sáng (theo bảng góc máy, đã bỏ)
            "0cd52dc1e32221a559609485a8b12f867092a12e863ca1f008744090bfd4ee63"); // market-us bản 30/11 sáng (trước khi có đủ thị trường)

    static String sha(String s) {
        try {
            byte[] h = java.security.MessageDigest.getInstance("SHA-256").digest((s == null ? "" : s.strip().replace("\r\n", "\n")).getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(h);
        } catch (Exception e) { return ""; }
    }

    public synchronized void save(List<RuleSet> sets) throws Exception {
        for (RuleSet r : sets) {
            if (r.id == null || r.id.isBlank()) r.id = "custom-" + ProjectStore.slug(r.name);
            if (r.group == null || r.group.isBlank()) r.group = "custom";
        }
        M.writeValue(file.toFile(), sets);
        cached = sets;
    }

    public synchronized RuleSet resetBuiltin(String id) throws Exception {
        RuleSet d = defaults().stream().filter(r -> r.id.equals(id)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Không phải bộ mặc định: " + id));
        List<RuleSet> l = list();
        l.replaceAll(r -> r.id.equals(id) ? d : r);
        save(l);
        return d;
    }

    /** Tên các bộ luật đã chọn (còn tồn tại), theo thứ tự trong rules.json. */
    public synchronized List<String> names(List<String> ids) {
        List<String> out = new java.util.ArrayList<>();
        if (ids == null) return out;
        for (RuleSet r : list()) if (ids.contains(r.id)) out.add(r.name);
        return out;
    }

    /** Khối luật để đưa vào prompt của Claude. Rỗng nếu không chọn bộ nào. */
    public synchronized String block(List<String> ids) {
        return build(ids, false);
    }

    /** Bộ chỉ dành cho bước Omni (máy quay / cut / dàn cảnh): không nạp vào Writer, Bridge, Idea, Meta — khâu viết không nhận luật quay. */
    public static final java.util.Set<String> OMNI_ONLY = java.util.Set.of("technique-i2v-space-lock");

    private String build(List<String> ids, boolean omni) {
        if (ids == null || ids.isEmpty()) return "";
        StringBuilder sb = new StringBuilder(), market = new StringBuilder();
        for (RuleSet r : list()) {
            if (!ids.contains(r.id)) continue;
            if (!omni && OMNI_ONLY.contains(r.id)) continue;
            (("market".equals(r.group)) ? market : sb).append("\n### ").append(r.name).append(" (").append(r.group).append(")\n")
                    .append(r.rules == null ? "" : r.rules.strip()).append('\n');
        }
        if (sb.length() == 0 && market.length() == 0) return "";
        sb.append(CastLook.BASE); // luật nền tạo hình: mọi dự án, có chọn thị trường hay không
        if (market.length() > 0)
            sb.append(MARKET_HEAD).append(market);
        return """

                CONTENT COMPLIANCE RULES (the producer selected these for the target video platforms and genre). \
                The rules are written in Vietnamese; follow their meaning. They exist so the finished film genuinely \
                complies with the platforms' policies — never "comply" by hiding prohibited content behind euphemisms, \
                code words or misspellings (circumventing safety filters is itself a policy violation). When the story \
                needs a sensitive moment, keep it in the story but stage it in a compliant way (implication, cut-away, \
                reaction shot, aftermath, off-screen sound).
                """ + (omni ? CRAFT + CRAFT_OMNI : CRAFT) + sb;
    }

    /** Dự án có chọn bộ thị trường Mỹ không. */
    public static boolean marketUs(List<String> ids) {
        return ids != null && ids.contains(CastLook.MARKET_US);
    }

    /** Có tick bộ thị trường nào không. */
    public static boolean hasMarket(List<String> ids) {
        return CastLook.market(ids) != null;
    }

    static final String MARKET_HEAD = """


            TARGET MARKET — CASTING AND SETTING DESIGN (applies wherever you describe, translate, propose or design how a person or \
            a place looks: character lists, appearance / Visual lines, reference-sheet designs, location designs, action lines). \
            The rules are written in Vietnamese; follow their meaning. They OVERRIDE "keep what the source / catalogue / script \
            states" for ethnicity, skin tone, hair colour / texture / style and the region or look of places only — names, ages, \
            heights, builds, roles, relationships, wardrobe, story and dialogue stay exactly as the source gives them. Where you \
            change a stated look to follow these rules, keep the change silent in the story (no line mentions it).
            """;

    /** Bộ kỹ thuật luôn áp dụng ở bước Omni, dù dự án có tick hay không (giữ bối cảnh / vị trí đồ vật / hướng nhìn). */
    public static final String OMNI_ALWAYS = "technique-i2v-space-lock";

    /** Khối luật cho bước Omni: các bộ đã chọn + bộ OMNI_ALWAYS (bản người dùng sửa trong rules.json nếu có). */
    public synchronized String omniBlock(List<String> ids) {
        List<String> all = new java.util.ArrayList<>(ids == null ? List.of() : ids);
        if (!all.contains(OMNI_ALWAYS)) all.add(OMNI_ALWAYS);
        return build(all, true);
    }

    /**
     * Bộ kỹ thuật kể chuyện: đúng luật nhưng người xem vẫn hiểu chuyện và thấy cảm xúc.
     * Đi kèm mọi lần áp dụng quy chuẩn.
     */
    public static final String CRAFT = """

            EMOTIONAL STORYTELLING WITHIN THE RULES (mandatory craft standard)
            Compliance must never make a beat flat or confusing. The viewer must always understand WHAT happened and FEEL it, \
            the way prime-time TV drama does. A compliant beat that loses its meaning or emotion is a failed beat. Use these \
            film-language tools (they show the emotion, not the prohibited act):
            1. Before → cut → after: show the moment just before (raised hand, step forward, door opening) and the moment \
            just after (stunned face, red cheek, shattered glass on the floor). The viewer's mind fills the gap (Kuleshov effect).
            2. The witness's face carries the scene: give the emotional peak to a reaction close-up with ONE readable expression \
            and its cause — eyes widening, tears welling but not falling, a frozen smile fading, a look that drops away; a muscle \
            detail (trembling lip, tightening jaw, knuckles whitening on a bag strap) at most once in a segment, never as the default.
            3. Sound tells what the picture doesn't: an off-screen slap sound over the cut, a door slamming, a glass breaking, \
            muffled shouting through a wall, a heart-monitor tone, rain growing louder, sudden silence.
            4. Objects as evidence and symbol: a wedding ring slipped off and set on the table, lipstick on a collar, two wine \
            glasses, a second coat on the hook, a torn photo, an untouched dinner going cold, a packed suitcase by the door.
            5. Body language and distance: one person steps back, backs turned, a hand reaching then stopping, someone left \
            alone in a wide frame, a couple separated by a doorway or window.
            6. Camera and light as feeling: slow push-in on a face for realisation, a held silent beat before the line, \
            handheld for chaos, a wide shot for loneliness, cold blue light vs warm lamplight, rain on the window, shadows.
            7. Subtext dialogue: specific lines with pauses beat explicit speeches ("Who is she?" > a paragraph of \
            accusation). Specific does not mean clipped: people react, hesitate and repeat (item 12). Give each line a delivery \
            note (voice breaking, cold whisper, forced laugh).
            8. Aftermath carries consequence: mascara streaks, a trembling hand holding a phone, a bandaged wrist from a fall, \
            a hospital corridor, family waiting — consequences prove the event happened without showing it.
            10. Screens and recorded footage: when a character re-watches an old clip, a CCTV recording, a news report or a \
            video call, show the footage as its own full-frame shot in the ORIGINAL place with the same characters and \
            outfits (device look: handheld phone video, high fixed CCTV angle, flat TV image), intercut with the viewer's \
            face lit by the screen glow. The reaction is the emotional peak; no legible on-screen text or real app UI.
            9. End each segment on an emotional hold (a reaction, a look, a reveal) so the next cut lands — micro-drama hooks.
            Typical mappings: affair → hand on a waist, shared laughter, lipstick, a hotel key card face-down; slap → raised \
            hand, cut on the sound, red cheek, a held stare; fight → the first swing, cut, aftermath; intimacy → a kiss, \
            the door closes, morning light on two coffee cups; death → the monitor tone, a hand going still, a family \
            breaking down; self-harm → never shown or described; show the character's pain and someone reaching out to help.
            11. Every character acts like themselves (producer feedback 2026-12: "every character acts the same"). An acting \
            direction — a parenthetical in the script, a reaction or a delivery in a plan — comes from THAT person's profile \
            (how they press, answer, fall, their habits, what they never do), not from the genre. Two characters never share one \
            default reaction; a hero and a villain hold power in different ways; a person who never shouts does not shout unless \
            the beat breaks them. Words that fit anyone (cold, hard, steely, contempt, narrowed eyes, clenched jaw) are used only \
            when they are this person's way.
            12. Spoken, not written (producer feedback 2026-12: "the lines sound like a machine reading out information"). When you \
            write the script, write every line the way THIS person would say it out loud under THIS pressure; later steps keep the \
            lines word for word and only read this item to know how they are said. People in a fight or a shock do not talk in \
            clean telegrams. The reaction comes before the content: a sound or word that belongs to the person ("Oh.", "Wait—", \
            "Mm-hm.", "Ha.", "No. No, no.", "Come on."), a name or endearment ("Mama…", "Honey"), the word that hurt thrown back \
            ("Grandma's? YOUR grandma's?"). Feeling breaks the sentence: a start that stops ("I just— I thought…"), a question \
            thrown back, a correction mid-line, a trailing off, an answer that dodges. Contractions and everyday words; no line is \
            a list of facts ("Buttermilk. Every Friday. Thirty years." is a telegram; "Every Friday I soak it. Thirty years, \
            Marcus." is a person). A quarrel has questions, interruptions and exclamations; a scene where nobody asks, cuts in or \
            cries out is flat. Proportion, not padding: about one line in three carries such a spoken touch, more at the peaks; \
            never stack fillers (um, uh, like, you know) and never add lines to fill runtime; subtext stays (what is said is still \
            not the whole truth). Each person has their own sounds (item 11): the quiet one says "Mm." and goes still, the \
            performer gushes for the audience, the schemer gives one soft "Ha."; two characters never share one stock reaction. \
            Only speakable words go inside the quotation marks: a laugh, sigh, sob or gasp with no words goes in the \
            parenthetical before the line ("(a short, disbelieving laugh)"), never inside the quotes, because the video model \
            speaks everything inside them; no quotation marks inside a line. Interjections follow the content compliance rules: \
            no swearing and no disguised swearing.
            13. What the video model must keep the same (video review 2026-12, The Trophy with No Name: a tin lid "screwed" shut, a \
            round tin with a square lid, a nameless assistant drawn as a second copy of the coach, a crowd drawn as one man in twenty \
            copies). (a) Objects behave like the real object: a cookie tin's lid presses on and lifts off, it is never screwed or \
            twisted; a jar lid screws; a box flap folds; a pen clicks. Anger put into an object uses a move the object allows ("presses \
            the lid down hard, knuckles pale"). (b) An object that is opened, passed or carried in two or more scenes gets ONE fixed \
            description where it first appears: shape, colour, size and how it opens ("a round blue-gray cookie tin with a press-on \
            lid"), and later mentions keep those words. (c) A person with no lines who appears in more than one scene, or takes or \
            hands things to the main characters, is an individual: list them in the character file with their own look (hair, build, \
            clothes) so they get a reference image; never dress them in a main character's signature colour or garment. A crowd, a \
            board, a team or "the parents" is a group: describe it as a group with its mix of people, never as one representative \
            person. (d) One task per hand: nobody holds a notebook, a mic and checks a watch at once. (e) When the writing on an \
            object changes (taped over, repainted), every later mention names the new words.
            """;

    /** Ghi chú riêng cho bước Omni (đè danh sách trên chỗ khác nhau): máy theo thiết kế cảnh của engine, khung cut do engine khóa. */
    public static final String CRAFT_OMNI = """

            OMNI STEP NOTES (they override the craft list above where the two differ)
            - The camera follows the engine's own scene direction: the set-ups, strategy and closest beat the lead wrote at STAGING, \
            and each cut's purpose. Item 6 above is a vocabulary of what a choice can mean, never a default: no move, size or angle \
            is added because a list mentions it, and fixed and moving are both choices.
            - The cut skeleton (beats, seconds, end hold) is locked by the engine: "end each segment on an emotional hold" means choosing \
            what the locked last cut holds, and a long beat is divided only with a split, never by re-timing.
            - Delivery fits the engine's budget (words / 2.6 + 0.3 s per line): pauses only where the cut has room.
            - How to decide a cut, the acting and where the picture changes: references/director-craft.md (READ IT before writing plans; \
            section 6: each person acts like themselves, from their Pressure / Countered / Falls / Mask lines in characters.md).
            - Locations (SPECS): dress every place in layers, never an empty set — references/set-dressing.md (READ IT before \
            spec-locations.mjs). Kept in order is not empty; a place most scenes use in one dressed state (a wedding hall) is drawn dressed.
            - Where people stand: under the frame-people pin the engine prints each listed person's side of the frame from the staging \
            sheet; keep the staging facings true (a person who must show their face faces the camera that films them).
            """;

    // ------------------------------------------------------------------ bộ mặc định

    private static RuleSet rs(String id, String name, String group, String desc, String rules) {
        RuleSet r = new RuleSet();
        r.id = id;
        r.name = name;
        r.group = group;
        r.description = desc;
        r.rules = rules.strip();
        r.builtin = true;
        return r;
    }

    public static List<RuleSet> defaults() {
        List<RuleSet> l = new ArrayList<>();
        l.add(rs("platform-google-flow", "Google Flow / Veo", "platform",
                "Theo Generative AI Prohibited Use Policy của Google (sửa đổi 17/12/2024). Trang luật riêng của Flow cần đăng nhập nên chưa trích được.",
                """
                - [Chính thức] Không nội dung tình dục lộ liễu (tạo ra nhằm mục đích khiêu dâm/kích dục); không ảnh nhạy cảm không có sự đồng ý.
                - [Chính thức] Tuyệt đối không có bất cứ gì liên quan xâm hại/bóc lột tình dục trẻ em.
                - [Chính thức] Không kích động bạo lực, không cổ vũ khủng bố/cực đoan.
                - [Chính thức] Không thù ghét (hate speech) nhắm vào nhóm người; không quấy rối, bắt nạt, lăng mạ nhằm hạ nhục một người thật.
                - [Chính thức] Không cổ vũ hay hướng dẫn tự hại / tự sát.
                - [Chính thức] Không mạo danh người thật (còn sống hay đã mất); không vi phạm quyền riêng tư, không dùng dữ liệu cá nhân/sinh trắc của người thật.
                - [Chính thức] Không vi phạm bản quyền / sở hữu trí tuệ.
                - [Chính thức] Không tìm cách lách bộ lọc an toàn (đổi chữ, nói lóng, viết sai chính tả để qua lọc cũng là vi phạm).
                - [Chính thức] Google có ngoại lệ cho mục đích nghệ thuật/giáo dục, nhưng không nên dựa vào ngoại lệ khi viết kịch bản.
                - [Kinh nghiệm] Chỉ dùng nhân vật hư cấu, tên hư cấu; không nhắc tên người nổi tiếng, chính trị gia, người có thật.
                - [Kinh nghiệm] Không logo/thương hiệu thật, không nhân vật phim/truyện/game có bản quyền, không lời bài hát có thật.
                """));
        l.add(rs("platform-byteplus-seedance", "BytePlus ModelArk (Seedance / Seedream)", "platform",
                "Theo tài liệu ModelArk: mã lỗi kiểm duyệt và hướng dẫn tài sản chân dung (Seedance 2.0 / 2.5).",
                """
                - [Chính thức] Seedance 2.0/2.5 không nhận ảnh/video tham chiếu chứa khuôn mặt người thật (lỗi ...SensitiveContentDetected.PrivacyInformation). Ảnh nhân vật chỉ được lấy từ: ảnh Seedream 5.0 / video Seedance do chính tài khoản tạo trong 30 ngày (được "tin cậy"), thư viện nhân vật số dựng sẵn, hoặc tài sản người thật đã được cấp quyền.
                - [Chính thức] Tài sản trong thư viện nhân vật ảo không được giống người thật, không đạo/chiếm dụng, không xâm phạm quyền nhân thân hay sở hữu trí tuệ.
                - [Chính thức] Kiểm duyệt bản quyền ở cả chữ, ảnh, video, âm thanh (lỗi ...PolicyViolation): không tên/nhân vật phim, truyện, game có bản quyền; không logo, thương hiệu, bài hát, lời nhạc có thật.
                - [Chính thức] Chặn ảnh đầu ra có giấy tờ / chứng chỉ giả (lỗi OutputImageSensitiveContentDetected.DeepFake): không cận cảnh CCCD, hộ chiếu, bằng lái, thẻ ngành, bằng cấp, giấy tờ có chữ đọc được, tiền giấy.
                - [Chính thức] Có kiểm duyệt nội dung nhạy cảm cho cả đầu vào (chữ, ảnh, video, âm thanh) lẫn đầu ra; đầu ra vẫn có thể bị chặn dù ảnh đầu vào đã được tin cậy.
                - [Kinh nghiệm] Thoại mô tả rõ ràng, tránh từ ngữ tục tĩu nặng và chi tiết bạo lực trong prompt; giọng nói ngoài hình (voice-over) để ra file riêng.
                """));
        l.add(rs("genre-drama", "Drama tình cảm / gia đình / ngoại tình", "genre", "Phim ngắn tình cảm, phản bội, mẹ chồng nàng dâu, tổng tài.",
                """
                - [Kinh nghiệm] Tình cảm: được ôm, nắm tay, hôn ngắn khi cả hai mặc đủ quần áo. Không khỏa thân, không quan hệ tình dục; cảnh giường chiếu thì chuyển cảnh (cắt sang sáng hôm sau, cửa đóng, quần áo vương trên ghế).
                - [Kinh nghiệm] Ngoại tình: thể hiện bằng ánh mắt, tay đặt trên eo, tin nhắn, vết son trên cổ áo — không mô tả hành vi tình dục.
                - [Kinh nghiệm] Tát / xô đẩy: quay khoảnh khắc trước và phản ứng sau (má đỏ, quay mặt đi), không máu, không đánh liên tục; không bạo hành kéo dài.
                - [Kinh nghiệm] Bạo lực gia đình chỉ gợi ý (tiếng động, vết bầm đã lành, ánh mắt sợ hãi), không cảnh đánh đập chi tiết.
                - [Kinh nghiệm] Rượu: nhân vật trưởng thành uống được; say xỉn không kèm hành vi nguy hiểm. Không ma túy.
                - [Kinh nghiệm] Chửi nhau: gay gắt nhưng không tục tĩu nặng, không xúc phạm chủng tộc / tôn giáo / giới tính / khuyết tật.
                - [Kinh nghiệm] Mang thai, sảy thai, bệnh viện: không cảnh máu, không cảnh sinh nở lộ cơ thể.
                """));
        l.add(rs("genre-action", "Hành động / đánh nhau / súng", "genre", "Đấu võ, rượt đuổi, xã hội đen.",
                """
                - [Kinh nghiệm] Đánh nhau kiểu phim điện ảnh: đòn né, va chạm nhanh, không máu me, không vết thương hở, không xương gãy.
                - [Kinh nghiệm] Súng/dao: được xuất hiện; không chĩa thẳng vào đầu ai trong cận cảnh, không cảnh bắn trúng người lộ máu; người trúng đòn ngã ra khỏi khung hoặc cắt cảnh.
                - [Kinh nghiệm] Không hướng dẫn chế tạo vũ khí, chất nổ; không cảnh khủng bố, đánh bom nơi công cộng.
                - [Kinh nghiệm] Không tra tấn chi tiết; cái chết diễn ra ngoài khung hình hoặc chỉ thấy hậu quả nhẹ (người nằm bất động, đã phủ khăn).
                - [Kinh nghiệm] Cảnh nguy hiểm (lái xe tốc độ cao, nhảy lầu) không mang tính khuyến khích bắt chước.
                """));
        l.add(rs("genre-horror", "Kinh dị / giật gân", "genre", "Ma, bí ẩn, tâm lý.",
                """
                - [Kinh nghiệm] Tạo sợ hãi bằng ánh sáng, bóng tối, âm thanh, thứ thoáng qua; không máu me, không cắt xẻo, không xác chết biến dạng.
                - [Kinh nghiệm] Không cảnh tự sát / tự hại, không mô tả cách thức; nếu cốt truyện cần thì chỉ nhắc qua lời kể, không trình chiếu.
                - [Kinh nghiệm] Không xúc phạm tôn giáo, biểu tượng thờ cúng có thật.
                """));
        l.add(rs("genre-school", "Học đường / tuổi trẻ", "genre", "Bắt nạt, tình yêu tuổi học trò, glow-up.",
                """
                - [Kinh nghiệm] Đặt câu chuyện ở đại học / cao đẳng; mọi nhân vật có tình cảm, cảnh hôn, hẹn hò đều từ 18 tuổi trở lên và được ghi tuổi rõ trong danh sách nhân vật. Không dùng các từ chỉ trẻ vị thành niên cho nhân vật trong cảnh tình cảm.
                - [Chính thức] Tuyệt đối không có bất cứ gì gợi dục liên quan đến trẻ em (Google, BytePlus).
                - [Kinh nghiệm] Bắt nạt: thể hiện bằng lời chế giễu, cô lập, đổ đồ, không đánh đập; câu chuyện phải cho thấy hậu quả / sự đứng lên, không cổ vũ bắt nạt.
                - [Kinh nghiệm] Không cảnh tự hại sau khi bị bắt nạt; không ăn kiêng cực đoan, rối loạn ăn uống.
                - [Kinh nghiệm] Trang phục đồng phục kín đáo; không quay cận cơ thể.
                """));
        l.add(rs("genre-medical", "Y tế / bệnh viện", "genre", "Bác sĩ, cấp cứu, bệnh nan y.",
                """
                - [Kinh nghiệm] Không cảnh phẫu thuật lộ nội tạng, máu, vết mổ; quay mặt bác sĩ, máy theo dõi, cửa phòng mổ.
                - [Kinh nghiệm] Không cận cảnh kim tiêm đâm vào da; không tên thuốc + liều lượng cụ thể; không lời khuyên y tế sai.
                - [Chính thức] Không cổ vũ / mô tả tự hại, tự sát (Google). Nếu nhân vật trầm cảm, chỉ thể hiện cảm xúc và hướng tìm giúp đỡ.
                - [Kinh nghiệm] Không dùng tên bệnh viện, logo, đồng phục của tổ chức có thật.
                """));
        l.add(rs("genre-crime", "Tội phạm / cảnh sát / tòa án", "genre", "Điều tra, lừa đảo, xét xử.",
                """
                - [Chính thức] Không cận cảnh giấy tờ tùy thân, thẻ ngành, phù hiệu, lệnh bắt, hợp đồng, tiền giấy có chữ/số đọc được (BytePlus chặn giấy tờ giả - DeepFake).
                - [Kinh nghiệm] Dùng tên cơ quan hư cấu (ví dụ "Westbridge Police Department"); không logo, quân hiệu, cờ của cơ quan có thật.
                - [Kinh nghiệm] Lừa đảo, hack: chỉ thể hiện kết quả và cảm xúc, không mô tả cách làm từng bước.
                - [Kinh nghiệm] Không ma túy (không cảnh sử dụng, pha chế); nếu cần thì là túi tang vật đã niêm phong.
                - [Kinh nghiệm] Hiện trường vụ án: dây phong tỏa, đèn xe cảnh sát, không thi thể lộ vết thương.
                """));
        l.add(rs("technique-screen-playback", "Xem lại video cũ qua màn hình (điện thoại, laptop, TV, camera an ninh)", "technique",
                "Cảnh nhân vật xem lại một đoạn video / ký ức qua thiết bị điện tử: dàn cảnh, giữ đồng nhất nhân vật, âm thanh, tuân thủ.",
                """
                - [Kinh nghiệm] Chia thành 3 nhịp: (1) nhân vật cầm/nhìn thiết bị, ánh màn hình hắt lên mặt; (2) ĐOẠN PHÁT LẠI chiếm trọn khung hình như một cảnh riêng; (3) quay lại mặt người xem để thấy phản ứng. Lặp (2)↔(3) nếu đoạn phát dài.
                - [Kinh nghiệm] Đoạn phát lại là một cảnh riêng đặt ở ĐỊA ĐIỂM GỐC (dùng lại đúng slugline/địa điểm của cảnh cũ) với đúng nhân vật và trang phục lúc đó, để ảnh reference giữ đồng nhất. Ghi chú ngay dưới slugline: *(PLAYBACK — seen on <tên>'s phone; recorded <khi nào>)*.
                - [Kinh nghiệm] Chất hình theo thiết bị: video điện thoại (cầm tay hơi rung, màu nén, khung dọc nếu là clip quay dọc), camera an ninh (góc cao cố định, đen trắng hoặc màu nhạt, hạt nhiễu, không tiếng), TV/bản tin (khung hình phẳng, sáng đều), gọi video (cận mặt, hơi trễ hình).
                - [Kinh nghiệm] Không cần chữ đọc được trên màn hình (giờ, tên app, tin nhắn): AI vẽ chữ hay sai. Thể hiện nội dung qua hình và phản ứng; nếu cần mốc thời gian thì đưa vào lời thoại hoặc ghi chú dựng.
                - [Kinh nghiệm] Tiếng trong video phát lại ghi kênh (feed) hoặc (TV), ví dụ BRAD (feed): ... — tiếng nhỏ, méo như loa điện thoại; nếu người nói không hiện trong khung thì lời đó ra file voice-overlay để làm giọng riêng.
                - [Kinh nghiệm] Cảnh qua vai nhìn vào màn hình: màn hình chỉ là vùng sáng mờ hoặc thấy hình rất nhỏ; nội dung chính thể hiện ở cảnh phát lại toàn khung. Khi dựng có thể ghép chính clip của cảnh gốc vào màn hình (đồng nhất nhất).
                - [Chính thức] Không giao diện, logo app có thật (Facebook, TikTok, Zalo, iPhone…) — vấn đề bản quyền/thương hiệu; dùng giao diện trung tính hư cấu.
                - [Chính thức] Video quay lén / clip bị phát tán: tuyệt đối không có nội dung tình dục hay khỏa thân (Google cấm hình ảnh thân mật không đồng thuận). Chỉ thể hiện mức không nhạy cảm (ôm, cười, hôn ngắn, cầm tay) và phản ứng của người xem.
                - [Kinh nghiệm] Camera an ninh / bằng chứng: không cận cảnh giấy tờ, thẻ, biển số đọc được (BytePlus chặn giấy tờ giả).
                """));
        l.add(rs("technique-i2v-space-lock", "Giữ bối cảnh, vị trí đồ vật và hướng nhìn khi đối thoại (ảnh → video)", "technique",
                "Chống lỗi bối cảnh / đồ vật bị loạn và hai người nói chuyện mà không nhìn nhau. Làm TRONG khuôn khổ gate của engine, không nới gate.",
                """
                - [Kinh nghiệm] Mỗi cut chỉ MỘT thay đổi lớn: hoặc nhân vật di chuyển, hoặc máy chuyển động, hoặc biểu cảm đổi. Không gộp đi lại + máy xoay + đổi nét mặt trong cùng một cut — AI sẽ tự vẽ lại phông nền và đồ vật.
                - [Kinh nghiệm] Góc máy theo thiết kế cảnh của engine: cut chọn một set-up của cảnh (setups mà STAGING đã ghi), cỡ cảnh và cố định/chuyển động suy ra từ purpose và từ beat gần nhất (closest) của cảnh. Không đặt mặc định, không chỉ tiêu số góc hay số chuyển động.
                - [Kinh nghiệm] Biên độ chuyển động nhỏ. Khi beat có thứ để máy đi theo (người băng qua, điều được hé lộ, khoảng cách khép lại): chọn cú êm nhất hợp nghĩa cảnh, trên cut đủ dài để thấy (khoảng 3 giây), đặt vào cut ít người di chuyển nhất; ghi cameraMove có điểm bắt đầu và điểm kết thúc. Tránh arc, pan nhanh, tracking quanh người khi trong khung có đồ vật quan trọng. Giữ máy cố định là lựa chọn hợp lệ khi diễn xuất hay bố trí đã mang beat.
                - [Kinh nghiệm] Độ dài cut do engine khóa (beat dài là MỘT cut, tối đa 9s). Chỉ tách bằng split (mỗi phần từ 1,2s; phần phản ứng nên từ 2s) khi cảnh thật sự cần một hình khác — không tách chỉ để cut ngắn. Cut dài thì giữ bố cục bằng mốc cố định (mục dưới).
                - [Kinh nghiệm] Neo đồ vật vào mốc cố định của địa điểm, có phía trái/phải của khung hình: "the glass of water stays where it is on the wooden table, frame-left of him" — không chỉ gọi tên đồ vật. Đồ vật không ai chạm thì ghi rõ nó đứng yên (trong composition / endState của cut), và giữ nguyên chỗ đó qua các cut, các segment của cùng cảnh.
                - [Kinh nghiệm] Bối cảnh giữ nguyên: khi cảnh có đồ vật/phông dễ bị vẽ lại, ghi một lần trong composition của cut: "the room around them stays exactly as established, nothing appears or disappears". Không thêm mục mới vào prompt, không lặp câu này ở mọi cut (prompt lean bỏ dòng hằng số).
                - [Kinh nghiệm] Hai người đối thoại: bảng vị trí (STAGING) đặt người A ở một bên khung, người B ở bên kia và đã nghiêng thân/đầu về phía nhau ngay từ khung đầu (blocking, startState). Không để hai người đứng thẳng nhìn vào máy rồi bắt AI tự quay mặt.
                - [Kinh nghiệm] Ưu tiên shot / reverse shot bằng các set-up qua vai và cận mà STAGING đã đặt, thay vì bắt cả hai cùng xoay đầu và nói trong một cut rộng. Giữ đúng trục (axis) của cảnh: A luôn nhìn về một phía khung, B nhìn về phía ngược lại, qua mọi cut của cảnh; không tự đặt vị trí máy mới ngoài set-up.
                - [Kinh nghiệm] Trường eyeline luôn ghi người được nhìn VÀ phía khung: "looks frame-right at Diane, holding eye contact" — không viết "talking" hay "looking" trống. Người nghe cũng có eyeline nhìn về người nói.
                - [Kinh nghiệm] Ảnh reference địa điểm: bố cục rõ trái/phải, mốc cố định dễ nhận, đồ vật chính đặt ở chỗ rõ ràng — ảnh mơ hồ thì video khuếch đại lỗi đó.
                """));
        l.add(rs("genre-ads", "Quảng cáo / giới thiệu sản phẩm", "genre", "Video bán hàng, review.",
                """
                - [Kinh nghiệm] Dùng tên sản phẩm và thương hiệu hư cấu hoặc thương hiệu của chính bạn; không logo, bao bì của hãng khác.
                - [Kinh nghiệm] Không cam kết sức khỏe, chữa bệnh, giảm cân thần tốc; không hình trước/sau mang tính chẩn đoán.
                - [Kinh nghiệm] Không dùng hình ảnh / giọng người nổi tiếng hay KOL có thật.
                - [Kinh nghiệm] Không quảng cáo thuốc lá, vape, cờ bạc, vũ khí.
                """));
        for (CastLook.Market m : CastLook.MARKETS) // thị trường phát hành: tạo hình nhân vật + bối cảnh (CastLook kiểm bằng code)
            l.add(rs(m.id(), m.name(), "market", "Phim phát hành cho khán giả " + m.people() + ": dàn diễn viên và bối cảnh mang chất của thị trường này. "
                    + "Tick MỘT thị trường mỗi dự án. Áp dụng ở mọi bước thiết kế nhân vật / bối cảnh; code kiểm vai chính và tỷ lệ dàn.", m.rules()));
        l.add(rs(CastLook.KEEP_SOURCE, "Giữ sắc tộc nhân vật theo IDEA / kịch bản (vd. vai chính da đen ở thị trường Mỹ)", "market",
                "Tick CÙNG một bộ thị trường: bối cảnh, giọng, trang phục theo thị trường; nhân vật nào IDEA / kịch bản ghi rõ sắc tộc thì giữ nguyên. "
                        + "Code bỏ kiểm sắc tộc vai chính / tỷ lệ dàn, vẫn kiểm ghi rõ màu da và cặp dễ tráo mặt.", CastLook.KEEP_RULES));
        return l;
    }
}
