# CHARACTER & PERFORMANCE PIPELINE AUDIT — THE HOUSE I GAVE YOU

Ngày: 15/12/2026 · Phạm vi: chỉ đọc. Không sửa pipeline, không thêm tài liệu kiến thức, không render.
Đã đọc lại `GEPA_PIPELINE_PRINCIPLES.md` (repo Writer) và `PIPELINE_CHARTER.md` (repo Seedance) trước khi audit.

| Pipeline | Đường dẫn | Lượt chạy / phim |
|---|---|---|
| Kịch bản (Writer) | `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV` | `runs/r044-house-gave-you` |
| Prompt video (Seedance v5) | `C:\Users\Grrr\Desktop\Seedance25-Pipeline-2026-12-14-v5\Seedance25-Pipeline` | `films/the-house-i-gave-you` |
| Video đã render | `C:\Users\Grrr\Desktop\IDEA 44\Videos\` | `EP01-S2-A.mp4`, `EP01-S2-B.mp4`… |

Bên dưới, đường dẫn bắt đầu bằng `W:` là repo Writer, `S:` là repo Seedance.

---

## 0. Kết luận chính

1. **Nguyên nhân chính không phải là thiếu tài liệu.** Có bằng chứng trực tiếp cho thấy kết quả "phản diện hiền, người hùa đứng im, giọng phẳng" đến từ ba nhóm nguyên nhân sau.
   - **Chỉ dẫn đi ngược DNA thể loại.** Thẻ kiến thức của Director bên Seedance quy định mọi người gây áp lực phải "physically calm… politeness, a smile, a soft voice" và "untouched or politely amused". Trong khi đó DNA BCQB cấm làm phản diện phương Tây "nói năng hòa nhã".
   - **Đặc điểm tính cách bị đông cứng thành ràng buộc diễn xuất cho cả phim.** Ví dụ: Loretta "never raises her voice", và mỗi nhân vật chỉ có một giọng duy nhất.
   - **Cơ chế diễn xuất bên Seedance chỉ cho tối thiểu.** Acting chỉ bắt buộc tại một shift của Map. Mỗi shot chỉ một thay đổi, shot dài khoảng 2 s. Schema giọng không có cao độ hay thái độ. Không có họ cảm xúc nào cho niềm khoái trá hay sự khinh miệt của phản diện.
2. **Seedance diễn đúng những gì prompt yêu cầu.** Ở EP01-S2-A/B, prompt bảo Loretta "sweet; slow, low, voice held… guarded" cho cả 5 câu thoại, đám khách "heads nod", và video ra đúng như vậy: một bà cụ cười hiền, khách cầm ly đứng yên. Phần lớn độ "phẳng" vì vậy là **lỗi pipeline**, không phải giới hạn model. Model có làm được cường độ cao hơn khi được yêu cầu hay không thì **chưa được kiểm**.
3. **Kịch bản đã có nội dung đáng ghét, nhưng chỉ do một người gánh.** Loretta có câu mỉa, có "ban ơn" giả và có đổi chiến thuật sang dùng đám đông. Người hùa trong EP01-S2 lại gần như thụ động: Bree không thoại, khách nói một câu nhẹ ("Just sign it, honey"). Bản thiết kế đã đặt Delphine, Damon và Sienna vào cùng khoảnh khắc, nhưng Writer dời họ sang Tập 2.
4. **QC ở cả hai pipeline chỉ kiểm sự có mặt và định dạng, không kiểm chất lượng diễn.**
   - Script QC không được phép kết luận về biểu hiện.
   - Performance QC của Seedance chỉ kiểm cấu trúc và mâu thuẫn. Map QC so khớp chữ nên chấm PASS một chỗ ý nghĩa bị đảo ngược.
   - Phiếu Video QC không có mục nào đánh giá cường độ, biến chuyển giọng hay sự tham gia của đám đông.
5. **`PERF-STAGE-DRY-RUN` không đánh giá chất lượng.** Đó là cờ "chưa qua Gate 3 pilot", gắn mặc định vào cả 76/76 clip vì `film.json` không có `performance_stage`. Gate 3 được thiết kế đúng để thử diễn xuất trên 3 video trước khi làm cả phim, nhưng đã bị bỏ qua và phim vẫn được render.

---

## 1. Phương pháp và giới hạn

- Đã đọc: tài liệu stage Writer (`01-design`, `05-write`, `07-script-qc`), `PERFORMANCE_MAP.md`, `GENERAL_QC.md`, DNA BCQB V1.3 và ADAPTER, QC standard V1.4. Đã chạy `tools/dna.py stage-files` (chỉ đọc).
- Bên Seedance đã đọc: `knowledge/cards/*` (8 thẻ, tổng 1.330 từ), `src/knowledge.mjs`, `performance.mjs`, `perfmap.mjs`, `compile.mjs`, `perfcheck.mjs`, `perfgates.mjs`, `shots.mjs`, `run-v11.mjs`, README, skill `chay-pipeline`.
- Dữ liệu trung gian của case:
  - `input/*`
  - `references/performance.json`
  - `segments/EP01-S2-{A,B}/{rhythm,shots}.json` và `prompt.txt`
  - `briefs/{rhythm,shots}-EP01-S2-*.md`
  - `work/PERFMAP-QC.md`, `work/PERFORMANCE-GATES.md`, `QC-REVIEW.md`, `clips.json`
- Video:
  - Trích khung hình mỗi 2 s của `EP01-S2-A.mp4` và `EP01-S2-B.mp4`.
  - Đo loudness (ffmpeg `ebur128`, RMS từng giây).
  - **Chưa nghe** ngữ điệu, **chưa đo** cao độ, **chưa xem** toàn bộ 76 clip. Mọi nhận định về video chỉ là chỉ báo, không phải phán quyết.
- Hai agent đọc song song phần kiến thức Writer và đường mã diễn xuất Seedance. Các trích dẫn then chốt đã được kiểm lại trực tiếp.

---

## 2. Truy vết case EP01-S2-A / EP01-S2-B

Kịch bản (`S:films/the-house-i-gave-you/input/final script.md:56-87`):

- Loretta quay lại cửa với tờ waiver dán chính những flag vàng của Vivian.
- Loretta có 4 câu, đi theo trình tự: mỉa → "ban ơn" giả → điều kiện → quay ra đám khách đe dọa bằng dư luận.
- Bree quay livestream. Khách rì rầm, một GUEST nói "Just sign it, honey".

| Công đoạn | Tạo ra | Mất | Biến dạng | Trách nhiệm |
|---|---|---|---|---|
| **IDEA → Story Design** (`W:runs/r044…/01-story-design.md:94-96`) | Cụm C1 có Delphine (câu giai cấp), Damon và Sienna đến cửa trong cùng khoảnh khắc liên tục | – | – | – |
| **Characters** (`characters.md`) | Loretta: "Southern sweetness with a blade", chuỗi ép "moral shaming → social pressure → threat → tears". Bree: "quips with class contempt" | Không có trường giọng/biểu hiện theo tình huống | Loretta: "**never raises her voice — until C8**" (:120) trở thành khóa giọng cho 12 tập. Mỗi nhân vật một "Voice" duy nhất | Character Design (W) |
| **Screenplay** (`episodes/ep01.md:45-76`) | Nội dung đáng ghét của Loretta đủ (mỉa, ban ơn giả, đổi chiến thuật) | Delphine, Damon, Sienna bị dời sang Tập 2. Bree không có thoại trong S2. Câu duy nhất của khách không có tính sát thương giai cấp | Chỉ dẫn diễn duy nhất của Loretta là "sweetly" | Screenplay Writer (W) |
| **Performance Map** (`Performance-Map.md:20-28`) | Beat 1 Vivian "refuses by not moving". Beat 2 Loretta "**drops the favor** and hands the job to the room" | Không có beat cho Bree hay khách. Không có ý nghĩa "khoái trá/khinh miệt" ở S2 (Sc1 có "she enjoys handing it over") | – | Map (W), theo đúng phạm vi thiết kế |
| **Script QC** (`qc/script-qc.md:297,248,342`) | DNA-02.2 "khớp". Hạng C 8/10. "Lệch cường độ: không thấy" | Không kiểm người hùa theo từng cảnh tấn công | – | Script QC (W) |
| **Performance DNA** (`S:references/performance.json`) | Loretta: volume "soft", regulation "Never raises her voice", forbidden "shouts/yells". Ladder chỉ có anger và fear. Không có mục cho GUEST | Damon và Sienna có "status.above" và giọng giàu chi tiết, nhưng không bao giờ được in vào prompt (thiết kế: README:209) | Trait "never raises" trở thành `forbidden` cho cả phim | Performance DNA (S) |
| **Scene Performance Map** (`segments/EP01-S2-A/rhythm.json` `performance`) | Loretta: calm 0 → **anger 1** "her voice goes sweeter" (beat 2). Sang EP01-S2-B: anger 2 "turns to the guests, palm open, **the sweet smile back on**" | Bree, Damon, Sienna: calm 0, không shift. GUEST: `no_reaction` "no single face is singled out" | Niềm khoái trá và sự khinh miệt của Loretta bị ép vào họ "anger" (không có họ phù hợp). "Drops the favor" của Map bị dịch thành "sweet smile back on", tức ngược nghĩa | Performance Stage (S) |
| **Contract scene performance** (brief `shots-EP01-S2-B.md:187`; `rhythm-EP01-S2-A.md:148`) | Loretta leak: "**voice stays soft as the words cut**" | – | Củng cố khóa giọng mềm | Performance Stage (S) |
| **Director / shots.json** | Có 2 khối acting cho Loretta trong 9+11 shot. 5 câu thoại của Loretta đều có `emotion: "sweet"`, `{pace: slow, volume: low, control: held, breath: steady, says: hides, subtext: "you were never one of us"}`; chỉ `ending`/`stress` khác nhau | Shot 6–9 (A): Loretta không có acting, chỉ "keeps her sweet smile", "smiles down". Khách: "heads nod". Câu của GUEST: chỉ `emotion: "dismissive"`, không có voice, không thấy mặt | Giọng của một nhân vật giữ nguyên qua cả cuộc đối thoại | Director (S) + chỉ dẫn thẻ kiến thức |
| **Prompt Compiler** (`prompt.txt`) | "Loretta's line (sweet; slow, low, voice held, …, guarded)" ×5 | `mask`, `end`, `hold_s` không in. Subtext không in (thiết kế) | Mọi câu thêm chữ "**guarded**" (nghĩa: dè chừng, phòng thủ) cho một phản diện đang diễn vai ngọt ngào, do lỗi `split(/s+/)` (F12) | Compiler (S) |
| **Video** (khung hình đã xem) | Loretta cười hiền, đọc nhẹ. Khách cầm ly, mặt trung tính. Vivian điềm tĩnh. Shot 7 (17–23 s) là 6 s gần như tĩnh | – | – | Model **làm đúng prompt** |

Đo âm lượng (`EP01-S2-A`):

- Trong khoảng 4–17 s, khi Loretta nói, RMS từng giây dao động từ −19 đến −24 dBFS (có một khoảng −29/−30 giữa hai câu).
- LRA của cả clip là 6,7 LU, tức dải động hẹp.
- Kết quả này nhất quán với chỉ dẫn "slow, low, held" lặp lại. Nó chưa phải phép đo cao độ.

**Kết luận truy vết:**
- Thông tin đáng ghét có mặt ở Writer (nội dung thoại, characters), nhưng **bị đông cứng** từ characters.md ("never raises").
- Sau đó nó **bị dịch sai** ở Performance Stage (họ "anger", "sweet smile back on") và **bị san phẳng** ở Director (5 bộ giọng giống nhau, ít acting).
- Compiler chỉ làm biến dạng thêm một chút ("guarded"). Model thực thi trung thành.

---

## 3. Phát hiện

Mức độ: **Nghiêm trọng** (trực tiếp gây ra triệu chứng Owner thấy, lặp trên cả phim) · **Cao** · **Trung bình** · **Thấp**.
Phân loại theo yêu cầu: thiếu kiến thức · thiếu instruction · lỗi thực thi · mất thông tin · thiếu QC. Thêm **instruction sai hướng** khi chỉ dẫn hiện có đi ngược mục tiêu.

### F1 — Thẻ kiến thức Director buộc mọi người gây áp lực phải "lịch sự, mềm giọng"
- **Bằng chứng:**
  - `S:knowledge/cards/confrontation.md:3`: "The person applying pressure stays physically calm; the threat sits in politeness, a smile, a soft voice."
  - `S:knowledge/cards/humiliation-resistance.md:3`: "Play them as untouched or politely amused, never as beaten".
  - Dòng này được in nguyên văn vào brief shot (`briefs/shots-EP01-S2-B.md:136`).
  - Không thẻ nào nói về khinh miệt công khai, chế giễu hay khoe khoang.
- **Mâu thuẫn với DNA:**
  - `W:genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.3.md:539` (§7) cấm làm phản diện phương Tây lịch sự, "nói năng hòa nhã".
  - :552 (§8.1) yêu cầu "kiêu ngạo một cách nhất quán".
  - Riêng Performance DNA của Damon cũng ghi "Lets it out for an audience".
- **Nguyên nhân gốc:** thẻ được viết như craft chung cho một kiểu đối đầu (áp lực lạnh). Không có điều kiện theo DNA nhân vật, nên áp lên mọi phản diện.
- **Mức độ:** Nghiêm trọng. **Phạm vi:** mọi shot plan có nạp `confrontation` hoặc `humiliation-resistance`, ở mọi phim BCQB.
- **Phân loại:** instruction sai hướng (lớp tri thức Director).
- **Đề xuất:** **thay** câu tuyệt đối bằng nguyên tắc "người gây áp lực chơi theo `regulation` và `status.above` của DNA của chính họ; lạnh-lịch sự chỉ là một trong nhiều kiểu". Không thêm thẻ mới nếu sửa được thẻ cũ.
  - Cần Owner mở khóa Director V1 (`S:CLAUDE.md:12`).

### F2 — Đặc điểm tính cách bị đông cứng thành ràng buộc diễn xuất cho cả phim
- **Bằng chứng:**
  - `W:runs/r044…/characters.md:120`: Loretta "never raises her voice — until C8".
  - Chuyển sang `S:references/performance.json`: regulation "Never raises her voice", voice.volume "soft", forbidden "Loud shouting before the end" (match `shouts`, `yells`).
  - Các nhân vật khác cũng chỉ có một giọng: Vivian "Low, unhurried", Celeste "Dry, few words".
  - `W:workflow/stages/01-design.md:37` yêu cầu một "giọng nói (…xu hướng)" cho mỗi nhân vật. Câu chống làm phẳng chỉ áp cho **nhân vật trung tâm**, còn với nhóm thì yêu cầu "mỗi người **một kiểu phản ứng lặp lại**".
  - `S:src/performance.mjs:31`: `voice` là một bộ duy nhất cho mỗi nhân vật.
- **Hệ quả:**
  - Ở EP01-S2, đúng lúc Loretta đổi chiến thuật (từ ban ơn sang đe dọa trước đám đông), pipeline không có quyền đổi giọng bà.
  - Thống kê cả phim (agent đọc `shots.json`): Damon có 22/66 câu cùng một bộ giọng, Bree 8/12, Celeste 17/32.
- **Nguyên nhân gốc:** định dạng characters.md và Performance DNA mô tả giọng như hằng số. Không nơi nào nói "giọng/biểu hiện thay đổi theo vị thế, chiến thuật, khán giả".
- **Mức độ:** Nghiêm trọng. **Phạm vi:** mọi nhân vật, mọi phim.
- **Phân loại:** thiếu instruction (Writer) và mất thông tin/biến dạng (Seedance chuyển trait thành `forbidden`).
- **Đề xuất:**
  - (W) **Sửa câu** ở `01-design.md:37`: mở rộng vế "biên độ cảm xúc do tình huống quyết" cho phản diện và người hùa. Giọng ghi dải và điều kiện đổi, không ghi một giá trị. Đây là thay câu, không thêm mục.
  - (S) `forbidden` chỉ dùng cho điều phá nhân vật. "Never raises her voice" là một mốc kịch tính (C8), không nên là lệnh cấm.

### F3 — Không có họ cảm xúc cho động lực thật của phản diện
> **Hiệu chỉnh 15/12 (kiểm lại mã):** schema **không** khóa tên họ cảm xúc. `performance.mjs:106-112` nhận họ bất kỳ, `:264-265` chỉ yêu cầu shift dùng họ có trong ladder của chính người đó. Sự thiên lệch đến từ brief DNA (`:556`: "how anger, fear, grief … rise"; principal phải có họ anger hoặc fear) và từ luật PD3 (`:95`). Vì vậy cách sửa là đổi câu trong brief, không phải đổi schema.

- **Bằng chứng:**
  - Ladder của Loretta chỉ có anger và fear; Damon, Sienna cũng chỉ có anger và fear (`performance.json`).
  - Các shift buộc phải dùng một họ trong ladder (`S:briefs/rhythm-EP01-S2-A.md:153`).
  - Kết quả: niềm khoái trá khi làm nhục ("she enjoys handing it over", Map Sc1) và sự khinh miệt bị ghi thành "anger 1: smile thins; voice **sweeter**".
- **Nguyên nhân gốc:** schema ladder được thiết kế quanh cảm xúc của nạn nhân và người thua (giận, sợ, đau). Phản diện đang thắng không có thang để leo: tự mãn → khinh miệt → hả hê → phô diễn trước đám đông.
- **Mức độ:** Cao. **Phạm vi:** mọi phản diện ở giai đoạn đang thắng (phần lớn tập 1–10 của BCQB).
- **Phân loại:** thiếu instruction (schema/brief Performance DNA).
- **Đề xuất:** cho phép họ cảm xúc lấy từ DNA nhân vật (không cố định anger/fear/grief), hoặc cho phép một họ "dominance" cho người ở vị thế trên. Cần Owner duyệt schema.

### F4 — Chỉ dẫn giọng theo câu thiếu cao độ và thái độ, nên lặp nguyên bộ
- **Bằng chứng:**
  - `S:src/performance.mjs:36-41` có enum pace, volume, control, breath, ending, stress, says. **Không có `pitch`**, không có thái độ (mỉa, khinh, ngọt giả).
  - DNA `voice.pitch` và `phrasing` không bao giờ đến prompt.
  - `voiceWords` (`performance.mjs:459-470`) bỏ mọi giá trị mặc định.
  - `emotion` là một chữ tự do. Ở EP01-S2 là "sweet" cho cả 5 câu.
  - Prompt EP01-S2-A/B: 5 câu Loretta đều "sweet; slow, low, voice held, … guarded". Chỉ chữ được nhấn và cách kết câu khác nhau.
- **Nguyên nhân gốc:**
  - Schema mô tả mức năng lượng vật lý, không mô tả thái độ hướng vào người nghe.
  - Không có quy tắc nào yêu cầu giọng của cùng một người thay đổi khi chiến thuật đổi.
- **Mức độ:** Cao. **Phạm vi:** mọi câu thoại có voice (phim `dna/1`).
- **Phân loại:** thiếu instruction và mất thông tin (pitch có trong DNA nhưng rơi mất).
- **Đề xuất:**
  - Thêm `pitch` (đã có trong DNA, chỉ cần không làm rơi).
  - Gộp `emotion` và thái độ thành một từ có nghĩa với người nghe (ví dụ "sugary contempt", "mocking"), được in ra. Đây là thay `emotion` tự do, không thêm trường thứ hai.
  - Kiểm chứng bằng A/B render trước khi thành luật (Charter nguyên tắc 03, 09).

### F5 — Cơ chế acting "tối thiểu" khiến nhân vật giữ một trạng thái suốt cuộc đối thoại
- **Bằng chứng:**
  - Acting chỉ bắt buộc khi Map có shift ở shot đó (`S:src/performance.mjs:403-404, 427`; README:173). Ngoài ra "only where a sign shows what the action and the line do not" (`performance.mjs:518`).
  - "A reaction or insert shot needs its framing and one acting sign, nothing more" (`shots.mjs:280`).
  - "One readable emotional change" mỗi shot (`core.md:3`). SHOT_OVERLOAD chặn hơn một thay đổi mỗi người mỗi shot (`perfcheck.mjs:523`).
  - Ghi chú "talking faces held 5–8 s read as slow" (`shots.mjs:281`) đẩy shot ngắn. Trung vị shot cả phim là 2 s; 391/737 shot dài ≤ 2 s.
  - Người nghe được in câu cố định "listens in silence, a natural reaction" (`compile.mjs:878-881`).
  - Cả phim có 538 vị trí đọc mặt, trong đó 341 vị trí không có acting.
  - EP01-S2-A: shot 6–9 của Loretta không có acting.
- **Nguyên nhân gốc:**
  - Các quy tắc chống quá tải và lặp (hợp lý về kỹ thuật) không có quy tắc đối trọng nào cho biến chuyển trong cuộc đối thoại.
  - Biến chuyển chỉ sinh ra khi Writer đánh dấu shift, mà Map chủ trương ít beat (F7).
- **Mức độ:** Nghiêm trọng. **Phạm vi:** toàn bộ 95 segment.
- **Phân loại:** instruction sai hướng (đối với mục tiêu diễn xuất), lỗi thiết kế cơ chế.
- **Đề xuất:**
  - **Thay** điều kiện "acting chỉ khi có shift" bằng: mỗi người đọc mặt trong một beat áp lực (pressure, humiliation_peak, resistance, reversal) phải có acting, gồm cả người nghe và người hùa.
  - Thay câu cố định "a natural reaction" bằng phản ứng lấy từ DNA của người nghe.
  - Không đổi trần độ dài.

### F6 — Người hùa và đám đông bị bỏ trống ở mọi tầng
- **Bằng chứng:**
  - DNA có luật rõ:
    - §3.3 (`DNA_V1.3.md:160`): người hùa "lập tức chêm lời miệt thị";
    - DNA-02.2 (:268): chuỗi chủ mưu → người hùa cay độc → đám đông xì xào;
    - bẫy :290: "Lời thoại của người hùa quá hiền lành".
  - Thiết kế C1 có đủ chuỗi đó, nhưng Writer dời sang Tập 2. EP01-S2 chỉ còn "A murmur of agreement" và "Just sign it, honey" (`ep01.md:62-72`).
  - Map cả phim: Guests và Delphine có 0 beat; Bree 4 beat.
  - Seedance:
    - Không có Performance DNA cho GUEST.
    - `no_reaction` "no single face is singled out" (`rhythm.json` EP01-S2-B).
    - Thẻ `reaction-coverage.md:4`: "Do not give performance notes to people who are only a shoulder or a shoe".
    - Câu của GUEST chỉ có "(dismissive)".
    - Bree giữ calm 0 suốt S2.
  - Video: khách cầm ly đứng yên, mặt trung tính (khung hình EP01-S2-B 7–13).
  - Script QC chấm DNA-02.2 "khớp" dựa trên các câu rải rác ở Tập 1–2 (`qc/script-qc.md:297`).
- **Nguyên nhân gốc:**
  - Writer: luật DNA-02.2 được thỏa ở cấp phim, không ở cấp cảnh tấn công.
  - Seedance: người không có tên không có DNA nên không có diễn.
  - QC: kiểm sự có mặt của mắt xích, không kiểm sức ép do họ tạo ra.
- **Mức độ:** Nghiêm trọng. **Phạm vi:** mọi cảnh làm nhục có đám đông.
- **Phân loại:** lỗi thực thi (Writer), mất thông tin (Seedance), thiếu QC.
- **Đề xuất:**
  - (W) Script QC áp phép thử "bỏ người này thì sức ép có yếu đi không" (đã có trong QC standard §4.2 :69-75) **cho từng cảnh tấn công**, không cho cả phim. Đây là cách áp dụng, không phải luật mới.
  - (S) Đám đông được coi là một "nhân vật nhóm" có baseline, phản ứng và giọng (dạng background tier đã có trong schema).

### F7 — Performance Map: ít beat theo thiết kế; một ý nghĩa bị đảo khi chuyển sang biểu hiện
- **Bằng chứng:**
  - `W:workflow/PERFORMANCE_MAP.md:9` cấm ghi cao độ, âm lượng, tốc độ. Việc tách lớp này là đúng nguyên tắc ("Writer quyết ý nghĩa, pipeline quyết biểu hiện").
  - Nhưng `:64,108` quy định 1–4 beat, "phần lớn cảnh chỉ cần 1–2 beat", và bỏ beat khi ý nghĩa "đã rõ trên trang".
  - Ở EP01-S2, Map beat 2 "**drops the favor**" được Seedance in thành "her smile **comes back sweet**" (`PERFMAP-QC.md`, EP01-S2-B shot 6). PERFMAP-QC vẫn chấm PASS vì có chữ trùng.
  - Mỗi intent của Map chỉ được chơi ở "exactly one shot" (`S:src/perfmap.mjs:183`), không được mang tiếp qua các shot sau.
- **Nguyên nhân gốc:**
  - Map đúng vai nhưng mỏng ở cảnh có nhiều người. Ý nghĩa của phản diện và người hùa ít được ghi (Loretta 4 beat cả phim, so với Vivian 25).
  - Bên nhận chỉ kiểm khớp chữ, không kiểm khớp nghĩa.
- **Mức độ:** Cao. **Phạm vi:** mọi phim có Map.
- **Phân loại:** biến dạng thông tin (S) và thiếu QC (S). Phần Map mỏng là thiếu instruction (W).
- **Đề xuất:**
  - (W) Thay câu "phần lớn cảnh chỉ cần 1–2 beat" bằng tiêu chí: mỗi người **đổi chiến thuật hoặc thái độ** trong cảnh có một beat. Vẫn chỉ ghi ý nghĩa, không ghi biểu hiện.
  - (S) Map QC so nghĩa (người kiểm đọc Meaning và sign) thay cho so chữ.
  - (S) Intent được mang tiếp ở các shot sau cho đến khi có shift khác.

### F8 — Script QC không được phép đánh giá tiềm năng diễn
- **Bằng chứng:**
  - `W:workflow/qc/GENERAL_QC.md:33` (§0.5) cấm kết luận về biểu hiện khi chưa có video.
  - Khái niệm "đường diễn" (trạng thái vào → tác nhân → chiến thuật mới → biểu hiện → trạng thái ra) chỉ có ở QC standard §6.3 :114 (người kiểm đọc), người viết không nạp.
  - r044: "Lệch cường độ: không thấy", "Phản ứng không hợp hồ sơ: không thấy" (`qc/script-qc.md:342,344`).
- **Nguyên nhân gốc:** QC tách đúng khỏi việc chấm diễn xuất, nhưng không thay bằng câu hỏi ở mức kịch bản: cảnh có **cho** phản diện và người hùa điểm leo thang, đổi chiến thuật, lộ mặt nạ để diễn không?
- **Mức độ:** Cao. **Phân loại:** thiếu QC.
- **Đề xuất:** đưa câu hỏi "cảnh có cho mỗi người gây áp lực ít nhất một lần đổi chiến thuật hoặc thái độ nhìn thấy được không" vào mục G6 hiện có (thay câu, không thêm mã).
  - Chuẩn QC V1.4 là bản chép đã duyệt, Owner quyết có đưa khái niệm §6.3 sang phía người viết hay không.

### F9 — QC bên Seedance chỉ kiểm hình thức; phiếu Video QC không chấm diễn xuất
- **Bằng chứng:**
  - 15 mã của `perfcheck.mjs` kiểm cấu trúc, thứ tự, mâu thuẫn và sáo ngữ.
  - `GENERIC_PERFORMANCE` còn phạt "shouts, yells, sobs, screams" nếu không có trong DNA (`performance.mjs:48`). Ở một phim có DNA "never raises", điều này khóa thêm một lần nữa.
  - `VOICE_PERFORMANCE_MISMATCH` chỉ bắt mâu thuẫn vật lý.
  - Phiếu `QC-REVIEW.md` (ví dụ EP01-S2-A) có các mục B0 và R1–R10 về đúng người, đúng chữ, nhịp, phản ứng có thấy không. Không có mục nào về cường độ phản diện, sự tham gia của đám đông hay biến chuyển giọng; chỉ có một dòng "Is it flat? Why".
  - Phiếu còn trống, nghĩa là chưa ai chấm trên video.
- **Mức độ:** Cao. **Phân loại:** thiếu QC.
- **Đề xuất:**
  - **Thay** dòng "Is it flat?" bằng 3 mục chấm trên video: phản diện đọc ra thái độ như Map; người hùa và đám đông có góp sức ép; giọng và mặt có đổi khi chiến thuật đổi.
  - Thêm tín hiệu (NOTE, không chặn) khi cùng một người có ≥3 câu liền cùng bộ giọng trong một segment.

### F10 — `PERF-STAGE-DRY-RUN`: cờ quy trình, không phải đánh giá chất lượng
- **Bằng chứng:**
  - `S:src/perfgates.mjs:20,34`: `stage = film.performance_stage ?? 'dry_run'`; khi ở `dry_run` mọi segment bị gắn `PERF-STAGE-DRY-RUN` và `render_ready = false` (`run-v11.mjs:607`).
  - Chú thích `perfgates.mjs:8` và `:43`: "no judgement of quality".
  - `film.json` không có `performance_stage`, nên **76/76 clip** bị gắn cờ và 0 clip render-ready (`clips.json`).
  - `work/PERFORMANCE-GATES.md`: Gate 3 (3 video pilot: cảm xúc mạnh cận cảnh, hội thoại nhiều người, hành động với đạo cụ, gồm cả **EP01-S2-B**) ghi "Chosen: none yet". Dù vậy phim đã được render toàn bộ.
- **Ý nghĩa thực tế:** "pipeline chưa được Owner cho qua bước thử diễn xuất trên video". Nó không nói gì về chất lượng prompt.
  - Cờ xuất hiện ở mọi prompt nên thành nhiễu, và cũng che mất ý nghĩa của các cờ khác (REFERENCE_MISSING được giải quyết ngoài pipeline).
- **Nguyên nhân gốc:** quy trình sản xuất (Excel → render) không dựa vào cờ này. Gate 3, đúng cái cơ chế có thể phát hiện sớm vấn đề diễn xuất, đã bị bỏ qua.
- **Mức độ:** Trung bình. **Phân loại:** lỗi vận hành và quy trình.
- **Đề xuất:** Owner chọn một trong hai:
  - (a) Giữ Gate 3 thật: render 3 pilot và chấm diễn trước khi làm cả phim.
  - (b) Nếu không dùng, bỏ cờ khỏi phim sản xuất để không làm nhiễu.
  - Khuyên (a), dùng các mục chấm ở F9.

### F11 — Writer giữ được nội dung đáng ghét nhưng không có khoảnh khắc "mặt nạ nứt"
- **Bằng chứng:**
  - Ở EP01-S2, Loretta có đủ "phong thái ban ơn" (DNA §2.1 :92): câu mỉa flag, câu "we're not unkind", câu đe dọa bằng dư luận.
  - Chỉ dẫn duy nhất là "sweetly" (ở chỗ đổi chiến thuật). Hồ sơ tính cách dời mọi lần lộ mặt thật đến C8.
- **Nguyên nhân gốc:** F2 (khóa trait). Ngoài ra, sự giả tạo như một **chiến thuật diễn trong cảnh** (ngọt với khách, lạnh với nạn nhân) không có nguồn kiến thức nào. DNA chỉ nói về giả tạo ở payoff (DNA-06.5 :434).
- **Mức độ:** Trung bình. **Phân loại:** thiếu kiến thức và thiếu instruction.
- **Đề xuất:** xử lý qua F2 và F7 (dải giọng theo khán giả; beat Map cho lần đổi thái độ). Không cần stage mới.

### F12 — Lỗi mã: chữ "guarded" được in gần như mọi câu "hides"
> **Đã kiểm chứng lại trực tiếp 15/12:**
> - Dòng `performance.mjs:468` giống hệt nhau ở gói v5 và repo gốc `D:\Seedance25-Pipeline`.
> - `"you were never one of us".split(/s+/)` cho `['you were never one of u', '']`.
> - Trong phim: 265 câu có voice, 21 câu `says: hides`, cả **21/21** đều in "guarded" (đếm trong `segments/*/prompt.txt` cũng ra 21).
> - Nếu chỉ sửa regex thành `/\s+/` thì vẫn còn **11/21** câu in "guarded", vì subtext ≤ 5 từ. Tức là sửa regex không đủ: chính ánh xạ hides → "guarded" mới là chỗ sai nghĩa.
- **Bằng chứng:**
  - `S:src/performance.mjs:468`: `v.subtext.split(/s+/)` tách theo chữ "s" thay vì khoảng trắng (đúng phải là `/\s+/`).
  - Ví dụ: "you were never one of us" → 2 phần, nên luôn ≤ 5 và luôn in "guarded".
  - Ngoài lỗi đếm, ánh xạ `says: hides` → "guarded" còn sai nghĩa với người **giấu bằng cách diễn ngọt**: Seedance có thể đọc thành dè dặt, phòng thủ.
- **Mức độ:** Thấp–Trung bình. **Phạm vi:** mọi câu có `says: hides`.
- **Phân loại:** lỗi thực thi (mã) và biến dạng.
- **Đề xuất:** sửa regex và thay "guarded" bằng cách giấu theo DNA (`regulation`/`public_mask`). Theo Charter, đây là lỗi lớp A: tự sửa được, nhưng nằm trong vùng đóng băng nên cần Owner mở.

---

## 4. Lỗi pipeline và giới hạn của model tạo video

| Hiện tượng | Kết luận | Bằng chứng |
|---|---|---|
| Loretta hiền, giọng đều | **Lỗi pipeline.** Prompt yêu cầu đúng như vậy | 5/5 câu "sweet; slow, low, voice held"; khung hình khớp; LRA 6,7 LU |
| Đám đông thụ động | **Lỗi pipeline.** Prompt chỉ có "heads nod", câu khách "(dismissive)" không mặt | Prompt EP01-S2-B shot 8–9; khung hình |
| Giữ một trạng thái suốt đối thoại | **Lỗi pipeline.** Không có shift hay acting nào yêu cầu thay đổi | rhythm.json, shots.json |
| Mặt và thân cứng | **Chủ yếu là lỗi pipeline** (341/538 vị trí đọc mặt không có acting). Phần model **chưa xác định** | Thống kê shots.json; model có tạo được biểu cảm mạnh (khung hình EP01-S2-A khoảng 6 s Loretta nhăn mặt) |
| Cao độ giọng | **Chưa xác định.** Prompt không bao giờ yêu cầu pitch, nên không thể biết model có làm được không | Schema không có pitch |
| Model có diễn được khinh miệt, mỉa mai tinh tế không | **Chưa kiểm.** Cần A/B có kiểm soát | – |

Đề xuất kiểm chứng (cần Owner duyệt chi phí render):
- Lấy EP01-S2-A/B, render lại hai lần với prompt sửa tay **chỉ ở phần diễn**: thái độ từng câu, pitch, acting người nghe, phản ứng đám đông. Giữ nguyên ảnh, shot và thời lượng.
- Mỗi biến thể render ít nhất 2 lần để tính đến tính ngẫu nhiên của model.
- Đây là bước bắt buộc trước khi đổi luật (Charter 03, 09; GEPA 11).

---

### 4b. Kết quả thực nghiệm của Owner (cập nhật 15/12)

- **Thử nghiệm:** Owner render lại `EP01-S2-A_v2.mp4` và `EP01-S2-B_v2.mp4` bằng prompt sửa tay. Chỉ phần chỉ đạo diễn được đổi; thoại, tham chiếu, shot, góc máy và thời lượng giữ nguyên. Owner đánh giá diễn xuất tốt hơn rõ rệt.
- **Khung hình mỗi 2 s của bản v2:**
  - Loretta nhếch mép, nhướn mày, bĩu môi và đưa tay về phía đám khách khi đe dọa.
  - Khách cười, nghiêng sang nhìn nhau; ở bản gốc họ đứng yên với gương mặt trung tính.
  - Ở bản A, phản ứng của Vivian chuyển sang cận bàn tay siết chìa khóa.
- **Đo âm lượng:**
  - LRA của A giảm từ 6,7 xuống 5,6 LU; B tăng từ 19,9 lên 20,9 LU.
  - Mức thay đổi này không đủ để kết luận về giọng. Cải thiện thấy được bằng máy chủ yếu nằm ở **mặt, thái độ và đám đông**. Phần giọng (ngữ điệu, cao độ) cần Owner nghe và xác nhận.
- **Kết luận:** giả thuyết ở §4 được củng cố. Cùng model, cùng shot, chỉ đổi chỉ đạo diễn là kết quả khác hẳn, nên nguyên nhân chính nằm ở pipeline prompt video (F1, F4, F5, F6, F12) và ở các lớp phía trên đẩy xuống nó (F2, F3).
- **Còn thiếu:** không tìm thấy file chứa hai prompt sửa tay. Cần Owner gửi lại để làm fixture tham chiếu, biết chính xác chỉ dẫn nào tạo ra khác biệt.

Kế hoạch xử lý: `docs/CHARACTER_AND_PERFORMANCE_UPGRADE_PLAN.md`.

## 5. Trả lời các câu hỏi của đề bài

**A. Kiến thức nguồn**

- **AI thiết kế nhân vật dựa vào đâu?**
  - Writer: DNA BCQB V1.3, ADAPTER và `01-design.md:37` (định dạng characters.md). `dna.py stage-files` cho bước design/write chỉ trả về DNA và ADAPTER.
  - Seedance: `characters.md` của Writer, cộng brief `performance.md` để LLM điền Performance DNA.
- **Tính cách, hành vi, cách nói, phản ứng lấy từ đâu?**
  - **Chức năng và nội dung** của phản diện và người hùa lấy từ DNA. DNA nghiên cứu từ 20 phim, đây là phần mạnh nhất.
  - **Cách thể hiện** (giọng, mặt, thân, biến chuyển) không có nguồn và do model tự suy.
- **Có tài liệu chuyên sâu về thiết kế nhân vật micro-drama Trung Quốc không?** Không.
- **Có tài liệu về diễn xuất, đấu khẩu, tâm lý bầy đàn không?**
  - Chỉ có nội dung tâm lý bầy đàn ở DNA §3.3 và DNA-02.2 (chức năng).
  - Không có tài liệu về diễn đấu khẩu hay về biến chuyển giọng.
  - Các thẻ Seedance (1.330 từ) là craft chung, và một phần đi ngược thể loại (F1).
- **Phần nào AI tự suy?** Mọi thứ về giọng (cao độ, âm lượng, tốc độ, nhấn); mặt và thân của phản diện và người hùa khi tấn công; biến chuyển cảm xúc trong cuộc đối thoại; sự giả tạo như chiến thuật diễn.

**B. Pipeline kịch bản**

- **Trait có bị biến thành ràng buộc cứng không?** Có (F2).
- **Writer có khai thác đủ tiềm năng cảm xúc không?** Đủ về nội dung cho phản diện chính. Thiếu ở người hùa trong cảnh tấn công (F6) và thiếu khoảnh khắc mặt nạ nứt (F11).
- **Phản diện và người hùa có chủ động leo thang không?** Phản diện chính có. Người hùa thì không, trong EP01-S2.
- **Map có đủ không?** Đủ về ý nghĩa cho nhân vật chính. Mỏng với phản diện và người hùa, theo đúng thiết kế ít beat (F7).
- **Script QC có phát hiện được không?** Không (F8).

**C. Pipeline prompt video**

- **Tiếp nhận thông tin thế nào?**
  - characters.md → Performance DNA → brief.
  - Map → brief và `map_intents`. Map không được in vào prompt, và DNA cũng không được in.
- **Giọng theo tình huống hay mẫu mặc định?** Về hình thức là theo từng câu. Thực tế là mẫu mặc định theo DNA (F2, F4).
- **Có cơ chế duy trì và phát triển cảm xúc xuyên câu, shot, clip không?**
  - Có cơ chế duy trì: `carry_in`/`exit`, EMOTIONAL_JUMP.
  - Phát triển chỉ có khi Map có shift. Không có cơ chế buộc biến chuyển (F5, F7).
- **Director có khai thác đủ không?** Không: acting tối thiểu, người nghe dùng câu cố định, đám đông không có diễn (F5, F6).
- **Compiler có làm mất hoặc đơn giản hóa không?** Có một phần nhỏ: không in pitch, mask, end; subtext thành "guarded" (F4, F12). Phần mất chính xảy ra **trước** compiler (Performance Stage và Director).
- **PERF-STAGE-DRY-RUN là gì?** Xem F10.
- **QC kiểm tồn tại hay chất lượng?** Chỉ kiểm tồn tại và định dạng (F9).

---

## 6. Danh mục kiến thức

**Hiện có**

| Kiến thức | Nơi | Ai đọc | Bao phủ |
|---|---|---|---|
| Chức năng phản diện và người hùa, chuỗi bất công, bẫy "người hùa quá hiền" | DNA BCQB V1.3 §2–3, DNA-02.2, §7–8 | Writer | Tốt (nội dung) |
| Hồ sơ "giọng dưới xung đột, cách ép" | ADAPTER :41 | Writer | Một dòng, không có chi tiết |
| Đường diễn và đổi giọng theo người xuất hiện | QC standard V1.4 §6.1, §6.3 | Chỉ người kiểm | Có khái niệm, nhưng sai phía |
| Craft dựng cảnh, nhịp, coverage phản ứng | 8 thẻ `S:knowledge/cards` | Director | Chung chung; `confrontation` và `humiliation-resistance` đi ngược thể loại |
| Schema Performance DNA (mask, ladder, voice, status) | `S:src/performance.mjs` | Director | Khung tốt; ladder thiếu họ cảm xúc của phản diện; voice là hằng số |

**Còn thiếu.** Các chủ đề dưới đây cần nghiên cứu trên phim micro-drama Trung Quốc. Chỉ nghiên cứu **cách thể hiện**, vì chức năng đã có trong DNA, để tránh trùng.

1. **Kho thái độ của phản diện khi đang thắng:** khinh miệt, hả hê, ban ơn giả, giả tạo hai mặt (ngọt với khán giả trong cảnh, lạnh với nạn nhân). Mỗi kiểu thể hiện qua mặt, thân, giọng ra sao; khi nào leo lên mức công khai.
2. **Biên đạo bầy đàn:** thứ tự và nhịp chêm lời của người hùa; cười dây chuyền; lặp lại câu của chủ mưu; hành động thực thi (chặn, quay phim, giật đồ); đám đông chuyển từ xem sang hùa.
3. **Đường cong giọng trong một cuộc đấu khẩu:** cao độ, âm lượng, tốc độ, nhấn thay đổi theo chiến thuật và theo người nghe; khi nào lên giọng là đúng thể loại, khi nào là cường điệu (tránh đúng điều cấm "ép la hét").
4. **Nhịp phản ứng dây chuyền:** ai phản ứng trước, phản ứng của nạn nhân làm phản diện leo thang thế nào.
5. **Hiệu chỉnh khi chuyển văn hóa:** cường độ kiểu Trung Quốc thể hiện trên diễn viên và bối cảnh phương Tây (Southern hostess, CEO Mỹ) mà không thành nhại.

Ngoài danh sách nghiên cứu (đây là thử nghiệm model, không phải nghiên cứu phim):

6. Seedance 2.5 thực hiện được những chỉ dẫn diễn nào: từ chỉ thái độ, pitch, phản ứng đám đông. Đo bằng A/B ở mục 4.

**Không cần nghiên cứu lại:** chuỗi bất công, chức năng người hùa, cấu trúc trả thù (DNA đã có từ 20 phim).

---

## 7. Đề xuất xử lý theo thứ tự ưu tiên

Mọi mục dưới đây cần Owner duyệt. Bên Seedance còn cần mở khóa Director V1. Ưu tiên **thay, sửa câu, gộp** hơn là thêm (GEPA 5–6; Charter 07).

| # | Việc | Lớp | Loại thay đổi | Phát hiện | Kiểm chứng |
|---|---|---|---|---|---|
| 1 | A/B render EP01-S2-A/B: prompt gốc so với prompt chỉ sửa phần diễn (×2 lần mỗi bản) | Thử nghiệm | Không sửa pipeline | §4 | Owner xem; đo LRA và cao độ |
| 2 | Sửa `confrontation.md:3` và `humiliation-resistance.md:3`: người gây áp lực chơi theo DNA của họ, không mặc định lịch sự và mềm giọng | Tri thức Director (S) | Thay câu | F1 | Diff brief; A/B |
| 3 | Bỏ điều kiện "acting chỉ khi có shift": người đọc mặt trong beat áp lực có acting; người nghe phản ứng theo DNA thay câu cố định | Director (S) | Thay quy tắc | F5, F6 | Thống kê acting/slot; A/B |
| 4 | Voice theo câu: giữ `pitch` từ DNA; `emotion` thành thái độ hướng tới người nghe; sửa `/s+/` và bỏ "guarded" | Schema + compiler (S) | Thay và sửa lỗi | F4, F12 | `tests/run-tests.mjs`; diff prompt |
| 5 | Dải giọng và biểu hiện theo tình huống thay cho một giọng cố định; trait như "never raises" không thành `forbidden` | Character Design (W `01-design.md:37`) + Performance DNA (S) | Sửa câu | F2, F3, F11 | Đọc characters.md của phim sau |
| 6 | Cho phép họ cảm xúc ladder theo DNA (thang ưu thế cho phản diện đang thắng) | Performance DNA schema (S) | Mở rộng enum | F3 | Rhythm EP01-S2 làm lại trên bản sao |
| 7 | Script QC áp phép thử vai người hùa cho từng cảnh tấn công; câu hỏi "cảnh có cho người gây áp lực đổi chiến thuật hoặc thái độ" vào G6 | Script QC (W) | Đổi cách áp dụng, sửa câu | F6, F8 | Chạy `qc_only.py` trên r044 |
| 8 | Map: tiêu chí beat là "đổi chiến thuật hoặc thái độ", không phải "1–2 beat/cảnh"; Seedance mang intent qua các shot sau; Map QC so nghĩa | Map (W) + perfmap (S) | Thay câu | F7 | Map r044 làm lại; PERFMAP-QC |
| 9 | Phiếu Video QC: thay "Is it flat?" bằng 3 mục diễn; NOTE khi một người lặp bộ giọng ≥3 câu | Video QC (S) | Thay mục | F9 | Owner chấm 3 clip |
| 10 | `performance_stage`: dùng thật Gate 3 (3 pilot) hoặc bỏ cờ khỏi phim sản xuất | Quy trình | Quyết định của Owner | F10 | – |
| 11 | Nghiên cứu bổ sung 5 chủ đề ở §6, chỉ sau khi mục 1–4 cho thấy còn thiếu thật | Kiến thức | Tài liệu mới (chỉ khi chứng minh cần) | §6 | So trước và sau trên cùng cảnh |

**Rủi ro cần canh** (theo đề bài: không giải bằng la hét, không cường điệu):
- Mục 2–4 phải lấy cường độ từ DNA và tình huống, không đặt mức sàn chung.
- Kiểm tác dụng phụ trên cảnh yên lặng (xe của Vivian, EP02-S2) và trên nhân vật kiềm chế thật (Celeste, Vivian).
- Không biến EP01-S2 thành mẫu chung (GEPA 7).

**Chưa kiểm:** cao độ thật trong video; 74 clip còn lại; mức model có thể diễn khi được yêu cầu (cần mục 1); chi phí token nếu thêm acting cho người nghe.
