# CHARACTER & PERFORMANCE UPGRADE PLAN

Ngày: 15/12/2026. Trạng thái: **đề xuất, chưa triển khai**. Chưa sửa file pipeline nào. Owner duyệt phương án tổng thể trước khi làm.

Căn cứ:
- `docs/CHARACTER_AND_PERFORMANCE_PIPELINE_AUDIT.md`: 12 phát hiện F1–F12, đã cập nhật kết quả thực nghiệm ở §4b.
- `GEPA_PIPELINE_PRINCIPLES.md` (Writer) và `PIPELINE_CHARTER.md` (Seedance), đã đọc lại trước khi lập kế hoạch.

Đường dẫn:
- `W:` là `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`.
- `S:` là repo gốc Seedance `D:\Seedance25-Pipeline`. Gói v5 trên Desktop là bản đóng gói; theo HUONG-DAN, sửa code ở repo gốc rồi đóng gói lại.

---

## 0. Tóm tắt

- **Bằng chứng then chốt:** cùng model, cùng shot, góc máy, thoại và thời lượng, chỉ đổi chỉ đạo diễn thì EP01-S2-A/B diễn tốt hơn rõ rệt. Nút thắt nằm ở cách pipeline **tạo** chỉ đạo diễn, không phải ở năng lực model hay ở việc thiếu tài liệu.
- **Ý tưởng trung tâm:** tách **chất giọng và phong cách cố định** của nhân vật khỏi **cách nhân vật dùng giọng và mặt theo tình huống** (ai đang nghe, vị thế, chiến thuật). Hiện hai thứ bị trộn làm một, nên mọi đặc điểm thành hằng số cho cả phim.
- **Không thêm công đoạn, agent hay mã QC chặn mới.** Kế hoạch gồm:
  - **thay câu** ở 2 thẻ kiến thức, 3 brief và 3 file stage của Writer;
  - **sửa 3 lỗi mã**;
  - **mở rộng nhỏ** schema giọng (1 trường, gộp vào trường cũ);
  - **3 tín hiệu NOTE** thay cho một dòng phiếu QC.
- **Chi phí ước tính:** prompt dài thêm khoảng +2–3 % (khoảng 8–9 nghìn ký tự trên 379 nghìn của cả phim r044). Token của lượt viết shot plan tăng không đáng kể, vì không thêm lượt gọi model.
- **Phạm vi:** mọi thay đổi bên Seedance chỉ áp cho phim có `"performance": "dna/1"`. Phim khóa và phim đối chứng (`the-thiefs-daughter`, `the-street`, `pilot-ep01-s2`, `the-empty-chair`) phải ra prompt **giống từng byte**.

---

## 1. Kiểm chứng lại trước khi thiết kế

| Mục | Kết quả kiểm trực tiếp |
|---|---|
| Lỗi regex (F12) | `S:src/performance.mjs:468` là `v.subtext.split(/s+/)`, giống ở repo gốc và gói v5. `"you were never one of us".split(/s+/)` cho `['you were never one of u','']` |
| Ánh xạ "guarded" | Phim r044 có 265 câu có voice, 21 câu `says: hides`, **21/21 in "guarded"**. Sửa riêng regex vẫn còn **11/21**. Ánh xạ hides → "guarded" sai nghĩa với người giấu bằng cách diễn ngọt hoặc diễn trước đám đông. Phải bỏ ánh xạ, không chỉ sửa regex |
| Họ cảm xúc (F3) | Schema nhận họ bất kỳ (`performance.mjs:106-112`, `:264-265`). Thiên lệch nằm ở brief (`:556`) và luật PD3 (`:95`). Sửa câu, không đổi schema |
| Người nói không có DNA hoặc là background | `acts()` (`performance.mjs:151`) trả `false` cho tier background. Đám đông hoặc khách có thoại vì vậy không bao giờ nhận voice |
| Câu người nghe cố định | `S:src/compile.mjs:878-881`: "listens in silence, a natural reaction, no lip-sync" |
| `then` của người đang nói | `performance.mjs:455`: chỉ in `then` khi người đó không nói. Chuyển chiến thuật ngay trong lúc nói bị bỏ |
| Luật "một thay đổi mỗi shot" | `performance.mjs:389` (SA5) và `perfcheck.mjs:523` (SHOT_OVERLOAD) |
| Phiếu Video QC | `S:src/export.mjs:137`: "Is it flat? Why (one sentence)" |
| Thực nghiệm v2 | Đã xem khung hình `EP01-S2-A_v2`/`B_v2` (audit §4b). **Chưa có file prompt sửa tay**: cần Owner gửi (bước P0) |
| 6 DNA | Không DNA nào mô tả giọng hoặc biểu cảm (đếm "giọng" ≈ 0 ở cả 6). DNA cho **chức năng** (ai ép, ai hùa, đám đông). Cách thể hiện phải lấy từ DNA nhân vật cộng tình huống, đúng như thiết kế dưới đây |

---

## 1b. P0: đối chiếu hai prompt sửa tay với prompt gốc (15/12, Owner đã gửi)

Hai prompt sửa tay được lưu làm fixture tham chiếu, đặt cạnh bản gốc:
- `W:docs/p0_hand_prompts/EP01-S2-{A,B}_{orig,v2}.txt`

Chúng chỉ dùng để so sánh, **không** dùng làm mẫu cho nhân vật hay DNA khác (GEPA 7).

Độ dài: A tăng từ 4.646 lên 6.130 ký tự (+32 %); B tăng từ 5.192 lên 7.036 ký tự (+35 %).

Những gì **không đổi** trong bản sửa tay: tham chiếu, khung hình, camera, thời lượng, mọi hành động, Opening, Throughout, acting của Vivian, và câu "a natural reaction". Những phần này vì vậy không phải nguyên nhân cải thiện.

| # | Khác biệt | Ví dụ | Khả năng là nguyên nhân | Kế hoạch cũ | Xử lý |
|---|---|---|---|---|---|
| D1 | Thêm đoạn **Performance:** cấp clip | Phong cách diễn ("expressive Chinese-style micro-drama acting in a photorealistic Western live-action setting"); đường thái độ của nhân vật chính trong clip ("patronizing amusement → open contempt → fake generosity → order"); "carry the same voice … across cuts"; "Vivian remains restrained as written" | **Cao** (chỉ dẫn toàn cục, đặt trước mọi shot) | Không có | **U11 (mới)** |
| D2 | Bỏ bộ giọng mặc định "sweet; slow, low, voice held … guarded" | 5/5 câu Loretta | Cao | U2, U2b | Giữ |
| D3 | Thái độ của câu thay cho "sweet" | "mockingly affectionate", "brisk and matter-of-fact", "smug and bright" | Cao | U2b | Giữ |
| D4 | **Đổi giọng ngay trong câu**: cao độ, nhịp, lực theo cụm từ | "a bright, patronizing lilt on 'little notes, dear', then quicker and sharply emphatic on 'everywhere you sign'"; "louder and commanding on 'Sign tonight' … cold certainty" | Cao | **Thiếu**: schema chỉ có một bộ enum cho cả câu, không có pitch | **U12 (mới)** |
| D5 | **Pitch** và hướng kết câu | "pitch changes", "downward finish", "bright" | Trung–cao | **Thiếu**: đường truyền pitch đứt ở Director (§1c) | **U12** |
| D6 | Acting ở shot trước đó không có, gồm cả insert bàn tay | A: shot 2, 6, 7, 8 (tay mở bút "betraying impatience"), 9. B: shot 3, 10 | Cao | U6 (chỉ nói "face") | U6 mở thêm sang "face or hands" |
| D7 | **Hai bước thay đổi trong một shot** | A7: "triumphant smile; then … fake sympathy". B6: irritated → theatrical smile → wronged mother | Trung | U7 (`then` cho người nói) | Giữ: `instinct` → `then` + U12. Không thêm bước thứ ba |
| D8 | **Giọng liên tục qua cắt shot** | "continues the same taunt off screen without resetting her voice" | Trung | Không có | U11: một câu cho cả clip, không lặp ở từng câu thoại |
| D9 | **Mang tâm trạng từ clip trước** | "Continue Loretta's commanding mood from the preceding clip" | Trung | Không có | U11: đường thái độ bắt đầu từ `tone` mang vào (lấy từ exit của segment trước, dữ liệu đã có sẵn) |
| D10 | **Phản ứng dây chuyền** của người hùa và đám đông, có tiếng phi ngôn ngữ | B3 hai khách liếc nhau; B4 Bree "snicker"; B8 từng khách scoff, smirk, nod; B10 khách "expectant"; header âm thanh cho phép "scoffs, snickers" | **Cao** (khác biệt thấy rõ nhất trên khung hình v2) | U1, U4 (chưa có âm thanh) | **U13 (mới)**: `audio.source` (đã có) cho tiếng phi ngôn ngữ; acting cho entry nhóm |
| D11 | Giọng cho câu của GUEST | "impatient, patronizing … falsely sweet 'honey'" | Trung | U4 | Giữ |
| D12 | "No extra spoken words" / "No new spoken dialogue" | – | Thấp (đã có "only Loretta speaks") | – | Chỉ thêm "nonverbal only" vào câu âm thanh khi có tiếng đám đông (U13) |

Không thể tách riêng tác dụng của từng khác biệt nếu không render bóc tách từng phần (tốn chi phí). Vì vậy pilot P2 kiểm **đầu ra của pipeline mới** so với bản gốc và bản sửa tay. Nếu không đạt, so lại từng khác biệt D1–D12 trước khi kết luận là giới hạn model.

### 1c. Đường truyền pitch (đã truy)

| Lớp | Có pitch? | Bằng chứng |
|---|---|---|
| Writer `characters.md` "Voice" | Không bắt buộc: `01-design.md:37` chỉ ghi "nhịp, từ, cách mở câu" | r044 Loretta: "Southern sweetness…" không có cao độ |
| Performance DNA `voice.pitch` | **Có** (LLM suy ra) | `performance.json` Loretta "mid, warm" |
| Brief rhythm và shot (`dnaSlice`) | **Có** (in trong brief) | `briefs/shots-EP01-S2-B.md:182` |
| Shot plan `dialogue[].voice` | **Không**: enum không có pitch | `performance.mjs:36-41` |
| Compiler | Không | `voiceWords` |

Cách sửa: W1 thêm "chất giọng (cao, thấp…)" vào dòng giọng; U12 thêm `pitch` theo từng câu và một điểm đổi trong câu.

### 1d. Thay đổi so với kế hoạch đã duyệt

- **U7 thu hẹp:** giữ "a natural reaction" (bản sửa tay giữ nguyên nó, đổi thêm chỉ tăng biến số). Chỉ còn: `then` được in cả khi người đó đang nói.
- **Thêm U11, U12, U13:** đều mở rộng cấu trúc có sẵn, không thêm stage hay agent.
  - U11: một section mới trong IR của compiler, một trường `tone` tùy chọn trong scene map.
  - U12: thêm 2 trường voice.
  - U13: chỉ là câu chữ trong brief.
- **Cờ mới `film.json "acting": "v2"`:** mọi thay đổi U chỉ chạy khi có cờ; `tools/production_preset.mjs` bật cờ cho phim mới.
  - Phim khóa và phim cũ (`the-empty-chair`, `the-dropped-pen`, `the-house-i-built-for-her`, phim đối chứng) giữ nguyên prompt từng byte.
  - "Bỏ hoàn toàn hides → guarded" áp cho mọi phim sản xuất từ nay. Phim khóa không chạy lại nên không đổi.
- **Ngưỡng độ dài:** clip có sức ép tăng ≤ +15 %; cả phim ≤ +6 %. Prompt sửa tay (+32–35 %) là trần tham chiếu, không phải mục tiêu.
- **Thêm T13, T14:** test riêng đầu ra Character Design và Performance Map trước và sau W1–W2 (§7).

---

## 2. Mô hình thiết kế

### 2.1 Giọng cố định và cách dùng giọng

| | **Cố định (bản sắc)**: không đổi suốt phim | **Linh hoạt (cách dùng)**: đổi theo tình huống |
|---|---|---|
| Nội dung | Chất giọng, khoảng cao độ tự nhiên, giọng vùng miền, nhịp câu quen, từ hay dùng ("dear", "babe"), mặt nạ xã hội | Dùng giọng hướng tới ai (nạn nhân, khán giả trong cảnh, đồng minh), mạnh hay nhẹ, nhanh hay chậm, ngọt hay lạnh, khi nào mặt nạ rơi |
| Ai quyết | Character Design (Writer) → Performance DNA `voice` và `public_mask` | Writer: ý nghĩa (Map). Seedance: Performance Stage (thái độ trong cảnh) và Director (từng câu, từng shot) |
| Lưu ở đâu | `characters.md` "Voice" → `performance.json voice` | `performance.json status{above,level,below}` (đã có, mở rộng nghĩa sang giọng), `rhythm.json performance` shift, `shots.json dialogue[].voice` |
| Sai hiện nay | Một giọng duy nhất kiêm cả hai vai | "Never raises her voice" (cách dùng có hạn kỳ) bị lưu thành `forbidden` (bản sắc) |

**Quy tắc phân loại:** một giới hạn kiểu "không bao giờ…" chỉ thuộc bản sắc khi nó đúng ở **mọi** thời điểm của phim. Nếu nó có điểm kết thúc ("until C8") hoặc phụ thuộc người nghe, nó thuộc cách dùng: ghi vào `status`, `ladder` hoặc `breaking_point`, không ghi vào `forbidden`.

**Nhân vật kiềm chế** (Vivian, Celeste; nhân vật chính lạnh lùng của TRUNG_SINH) **giữ nguyên phong cách**:
- Sự linh hoạt của họ nằm ở cường độ **bên trong** sự kiềm chế: nhịp chậm hơn, im lâu hơn, tay siết, một câu hạ giọng.
- Không có gì trong kế hoạch này đẩy họ lên giọng.

### 2.2 Mỗi lớp giữ đúng một việc (không thêm stage)

| Lớp | Việc | Thay đổi |
|---|---|---|
| Character Design (W) | Bản sắc và dải cách dùng cho mọi vai có sức ép, không chỉ nhân vật chính | W1 |
| Story/Screenplay (W) | Cảnh tấn công có người hùa góp sức ép (DNA đã quy định) | Không đổi instruction viết. Kiểm bằng W3 |
| Performance Map (W) | Ý nghĩa của mỗi lần **đổi chiến thuật hoặc thái độ**, kể cả phản diện, người hùa, nhóm. Vẫn không ghi biểu hiện | W2 |
| Script QC (W) | Cảnh có **cho** người gây áp lực điều để diễn không; người hùa có góp sức ép trong chính cảnh đó không | W3 |
| Performance DNA (S) | Tách bản sắc và cách dùng; họ cảm xúc thật của nhân vật; `forbidden` chỉ cho điều phá nhân vật; nhóm có thoại có giọng | U3, U4 |
| Scene Performance Map (S) | Shift khi đổi chiến thuật, đổi người diễn cho, hoặc mặt nạ rơi, kể cả khi mức không đổi | U5 |
| Director / shot plan (S) | Acting ở nơi sức ép đặt lên hoặc bị nhận, theo phán đoán, không theo hạn ngạch | U1, U6 |
| Compiler (S) | In đúng thái độ, không gắn nhãn sai, không câu độn | U2, U7 |
| QC (S + W) | Tín hiệu NOTE và phiếu video chấm chất lượng diễn | U8, U9, W3 |

---

## 3. Danh mục thay đổi

Loại thay đổi: **Sửa lỗi** · **Thay** (thay câu hoặc quy tắc cũ, không tăng số luật) · **Mở rộng** (thêm giá trị vào cấu trúc có sẵn) · **Bỏ**.
Mọi thay đổi bên S chỉ áp cho phim `performance: dna/1`; phần nào đụng hành vi object_state thì chỉ áp cho phim có `object_state: v1`.

### 3.1 Seedance (prompt video)

**U1 — Thẻ kiến thức đối đầu: theo DNA người ép, không mặc định "mềm"** · F1 · Thay

- `S:knowledge/cards/confrontation.md:3`. Thay câu "The person applying pressure stays physically calm; the threat sits in politeness, a smile, a soft voice…" bằng:
  > The person applying pressure plays it their own way (their DNA: regulation, status above, voice use): cold politeness, open contempt, or a show for the people watching. Whatever the manner, the audience must read the intent to hurt in one visible place (a smile held too long, a look to the room, a word leaned on). The person under pressure shows cost in their own way before any outburst.
- `S:knowledge/cards/humiliation-resistance.md:3`. Thay "Play them as untouched or politely amused" bằng:
  > Play them as still in control (untouched, amused, or openly enjoying it, as their DNA says), never as beaten, unless the script shows them lose something.
- Thêm một câu vào cuối `confrontation.md` (gộp, không tạo thẻ mới):
  > When the script gives the watchers a reaction (laughter, a murmur, a line), it is part of the pressure: show it on two or three readable faces at the moment it lands, not as a still crowd.
- **Rủi ro:** thẻ hết thiên về "mềm" nhưng không tự đẩy sang "la hét". Cường độ vẫn lấy từ DNA. Canh bằng test U-T5 và các mẫu cảnh im lặng ở pilot.

**U2 — Bỏ ánh xạ "guarded", sửa regex** · F12, F4 · Sửa lỗi + Bỏ

- `S:src/performance.mjs:468`: bỏ dòng `if (v.says === 'hides' …) out.push('guarded')`.
- Cách giấu được nói bằng thái độ của câu (U2b/U4: "sugary", "mock-kind"), không bằng nhãn chung.
- Validator SA6 (`:424`) đang đếm `voiceWords()` không cần sửa.
- Nếu Owner muốn giữ một nhãn cho người thật sự giấu đau (Vivian), dùng `masked` và chỉ in khi `mask` của acting cùng shot là `hides`. Mặc định đề xuất: **bỏ hẳn**. Quyết theo pilot.

**U2b — Thái độ của câu thay cho `emotion` tự do** · F4 · Thay

- Hiện `dialogue[].emotion` là một chữ tự do bắt buộc, ở r044 hay là "sweet" cho mọi câu.
- Giữ tên trường để không đổi schema và compiler. Đổi **định nghĩa** trong schema brief của shot plan (`S:src/shots.mjs:366`, `dialogue:[{beat, sentences, emotion}]`; validator SP3 `:63` giữ nguyên) và nhắc lại một lần trong mục voice của `shotPerfSection` (`performance.mjs:515-516`):
  > `emotion`: the speaker's attitude toward the listener in this line, 1–3 words, that an actor can play (sugary contempt, mock-kind, cold, pleading, bragging to the room). It changes when the speaker's tactic or listener changes; it may stay when nothing changed.
- Không đặt số lần đổi tối thiểu.

**U3 — Brief Performance DNA: tách bản sắc và cách dùng; họ cảm xúc thật; `forbidden` đúng nghĩa** · F2, F3 · Thay

`S:src/performance.mjs:537-561` (`performanceBrief`), chỉ đổi câu:
- `voice {...}`: "the person's **own** voice for the whole film (pitch range, pace, phrasing, words they lean on). How they **use** it in a situation goes in `status` and `ladder`, not here."
- `status {above, level, below}`: "how the person behaves **and uses their voice and face** when on top, equal, beneath; and when playing to watchers vs. to one person, if different."
- `ladder`: thay "how anger, fear, grief … rise" bằng "the feelings this person actually climbs in the story (for example anger, fear, grief, contempt, glee, triumph, shame)".
- PD3 (`:95`) đổi từ "principal phải có họ anger hoặc fear" thành "principal phải có ít nhất một ladder ≥ 3 mức". Bỏ điều kiện tên họ, nên luật ít đi chứ không nhiều thêm.
- `forbidden`: "only faces, gestures and tones that are **never** this person in the whole film. A limit that ends at a moment of the story ('never raises her voice until…') is not forbidden: write it in `ladder` (the level where it changes) or `breaking_point`."
- `regulation`: "how much is held in or let out, **and before whom**" (public / private, the target / the watchers).
- **Phạm vi:** brief chỉ ảnh hưởng phim mới, hoặc phim chủ động viết lại DNA. r044 cần viết lại `performance.json` để làm pilot P2.

**U4 — Người nói thuộc nhóm hoặc background có giọng** · F6 · Mở rộng nhỏ

- `acts()` (`performance.mjs:151`) đang loại tier background khỏi cả acting lẫn voice. Tách làm hai:
  - `acts`: acting bắt buộc, giữ nguyên cho principal và supporting.
  - `speaks`: voice cho mọi người có entry DNA, kể cả background.
- Brief DNA (U3) thêm: "a group the script gives lines or a collective reaction (Guests, Crowd) gets a background entry: baseline, voice, forbidden".
- Compiler in voice cho họ như mọi người.

**U5 — Scene Performance Map: shift khi đổi chiến thuật hoặc người diễn cho** · F3, F5, F7 · Thay

- Brief rhythm (`performance.mjs:476-495`), thêm vào câu mô tả `shifts` (không thêm trường):
  > A shift is any change the audience must see: a level, **a new tactic, a new audience (turning from the target to the room), or the mask dropping**. A tactic change may keep the same level.
- Validator hiện đã cho phép shift cùng mức (`:286` chỉ chặn nhảy hơn 2 mức), nên không đổi mã.

**U6 — Shot plan: acting theo nơi sức ép đặt và nhận, không theo hạn ngạch** · F5, F6 · Thay

- Brief shot (`performance.mjs:515`). Thay "Give `acting` … where the map changes them; elsewhere only where a sign shows what the action and the line do not" bằng:
  > Give `acting` where the map changes a person, and where a face carries the pressure of the scene (the one pressing, the one taking it, a witness the script makes react) and the line and action alone would leave it neutral. Elsewhere leave it out. The DNA is reference, not a list to use up.
- SA1 (`:403-404, 427`) giữ nguyên: chỉ shift của Map là bắt buộc. Phần thêm là phán đoán, được theo dõi bằng NOTE (U8), **không** bằng luật chặn.
- Đổi `S:src/shots.mjs:280` "A reaction or insert shot needs its framing and one acting sign, nothing more" thành:
  > A reaction or insert shot needs its framing and the sign that carries the reaction, nothing more.
  Lý do: bỏ chữ "one" vốn đặt trần số lượng.
- SA5/SHOT_OVERLOAD giữ: một entry acting mỗi người mỗi shot. Nhưng `then` được in cả khi người đó đang nói (xem U7), để một câu có thể chứa một lần đổi chiến thuật.

**U7 — Compiler: `then` cho người đang nói; bỏ câu độn ở người nghe** · F5 · Sửa

- `performance.mjs:455`: bỏ điều kiện `!speaks`. Giữ trần ≤ 8 từ và lọc lặp. Ví dụ in ra: "…; then she turns to the room".
- `compile.mjs:880`: "listens in silence, **a natural reaction**, no lip-sync" đổi thành "listens in silence, no lip-sync". Nếu người nghe có acting trong shot thì câu acting đứng trước.
- Kết quả: tiết kiệm khoảng 4 từ mỗi lần câu này xuất hiện.

**U8 — Tín hiệu NOTE thay cho kiểm tra mù** · F9 · Mở rộng QC (NOTE, không chặn)

Thêm vào `S:src/perfcheck.mjs`, cùng mức "signal, not a fault" như `repetitionSignal`:
- `VOICE_UNCHANGED`: cùng một người có ≥ 3 câu liền nhau trong một segment với `emotion` và bộ voice giống hệt, **và** giữa các câu có một shift của Map, một beat pressure, hoặc một người nghe mới.
  - Không có thay đổi tình huống thì không báo. Đây không phải yêu cầu đổi giọng.
- `PRESSURE_FACE_NEUTRAL`: shot thuộc beat pressure, humiliation_peak, resistance hoặc power_reversal có người principal hoặc supporting đọc mặt mà không có acting, và câu thoại hoặc hành động của họ không có dấu hiệu thấy được (dùng `visible()` sẵn có).
- Hai mã này vào `work/PERFORMANCE-QC.md` ở mức NOTE. Không vào vòng sửa BLOCK.

**U9 — Phiếu Video QC: chấm diễn thay cho câu "Is it flat?"** · F9 · Thay

`S:src/export.mjs:137`: thay dòng "Is it flat?" bằng 3 mục, dưới nhóm R hiện có:

| # | PASS khi | FAIL khi |
|---|---|---|
| A1 Intent reads | Người gây áp lực đọc ra đúng thái độ của Map hoặc phiếu (khinh, ban ơn giả, phô diễn…) | Đọc ra trung tính hoặc thân thiện |
| A2 Pressure is shared | Người hùa hoặc đám đông mà kịch bản cho phản ứng thì góp sức ép thấy được | Đứng yên, mặt trung tính |
| A3 Change lands | Khi chiến thuật hoặc thái độ đổi (mốc ghi trong phiếu), mặt hoặc giọng đổi theo; nhân vật kiềm chế giữ phong cách | Một trạng thái suốt; hoặc nhân vật kiềm chế bị đẩy cường điệu |

- Phiếu tự in mốc A3 từ các shift có trong `rhythm.json`, nên không cần nhập tay.

**U10 — Map QC: hiện ý nghĩa cạnh biểu hiện để người vận hành đọc** · F7 · Thay cách trình bày

- `S:src/perfmap.mjs:307` (MAP_SIGN) hiện chấm theo trùng chữ.
- Không thêm agent. Đổi mức: một dòng "PASS" bằng trùng chữ được ghi là "matched by words, **read it**".
- Skill `chay-pipeline` có sẵn bước đọc `PERFMAP-QC.md`. Thêm một câu vào bước đó: so Meaning với dòng printed, tìm chỗ ngược nghĩa (như "drops the favor" bị in thành "smile comes back sweet").

**U11 — Dòng "Performance:" cấp clip, dựng từ dữ liệu có sẵn** · D1, D8, D9 · Mở rộng (một section IR)

Nội dung dòng, theo thứ tự:
1. **Phong cách diễn của phim:** `film.json "acting_line"`, do preset đặt và Owner sửa được. Mặc định: "Expressive micro-drama acting in a photorealistic live-action setting; each person plays at their own intensity". Vế "each person at their own intensity" bảo vệ nhân vật kiềm chế mà không cần nêu tên ai.
2. **Đường thái độ trong clip** của mỗi người có thay đổi: lấy `tone` (1–3 từ, tùy chọn) ở `carry_in`, ở từng `shifts[]` và ở `exit` của scene map. Ví dụ in ra: "Loretta: amused → contemptuous → mock-generous → commanding".
   - Người không có thay đổi tone thì không được in.
   - `carry_in.tone` lấy theo `exit.tone` của segment trước khi hai segment liền mạch (giống luật PM5 hiện có), nên tâm trạng được mang sang clip sau.
3. **Một câu cố định:** "Each voice and mood carries across cuts; a line heard off screen keeps its delivery."

Vị trí và độ dài:
- Đặt sau câu summary. Khi clip ghép nhiều cảnh: (1) và (3) in một lần ở đầu clip, (2) in trong block của từng cảnh.
- Khoảng 200–350 ký tự mỗi clip.

**U12 — Giọng theo câu: pitch và một điểm đổi trong câu** · D4, D5 · Mở rộng (2 trường)

- `voice.pitch`: `lower|usual|higher`, so với giọng của chính người đó. Không in khi là `usual`.
- `voice.turn`: tùy chọn, `{at: một từ hoặc cụm từ của câu, to: ≤ 10 từ nghe được}`. Đây là **một** chỗ đổi thái độ, cao độ, nhịp hay lực ngay trong câu.
- `ending` thêm giá trị `falls`.
- Compiler in, ví dụ:
  > Loretta's line (mockingly affectionate; higher, stress "dear", then on "everywhere": quicker, sharply emphatic): {…}
- Trần SA6: ≤ 14 từ như cũ, cộng tối đa 10 từ cho `turn`.
- Brief: dùng `turn` khi trong câu thật sự có đổi chiến thuật; không bắt buộc, không có hạn ngạch.

**U13 — Phản ứng dây chuyền của người chứng kiến (dùng cấu trúc có sẵn)** · D10, D12 · Thay câu brief

- Brief shot, mục `audio.source` (đã có): thêm "a nonverbal reaction of watchers (laughter, scoffs, a murmur) that the script names or a reaction you read into the scene (origin director): an `audio.source` with `who`; never words".
- Khi có nguồn tiếng của nhóm, compiler thêm "nonverbal" vào câu âm thanh: "…heard in the scene, nonverbal: scoffs and a murmur of agreement".
- Entry nhóm (U4) được nhận `acting` như người khác: một hoặc hai khuôn mặt được nêu, không phải "the crowd".
- Thẻ U1 đã nói "show it on two or three readable faces at the moment it lands".

**Cờ:** mọi mục U1–U13 chạy khi `film.acting === "v2"`, riêng U1 và U3 nằm trong brief, cũng theo cờ. Không có cờ thì brief và prompt giống từng byte như trước.

### 3.2 Writer (kịch bản)

**W1 — Character Design: giọng cố định và cách dùng, cho mọi vai có sức ép** · F2, F11 · Thay câu ở `W:workflow/stages/01-design.md:37`

- Thay "giọng nói (nhịp, từ, cách mở câu — xu hướng, không viết sẵn thoại)" bằng:
  > giọng nói: chất giọng và cách nói riêng (nhịp, từ, cách mở câu), và cách người đó dùng giọng khác đi theo người nghe, vị thế, chiến thuật (một dòng, xu hướng, không viết sẵn thoại). Một giới hạn "không bao giờ…" ghi kèm lúc nó hết hiệu lực.
- Câu "không mặc định nhân vật trung tâm ít lời, lạnh…" mở thành "không mặc định **bất kỳ nhân vật nào** chỉ có một trạng thái…". Câu này áp cho cả phản diện và người hùa.
- "mỗi người một kiểu phản ứng lặp lại" đổi thành "mỗi người một cách góp sức ép lặp lại (lời, hành động, tiếng cười…)".
- Tổng số câu không tăng.

**W2 — Performance Map: beat theo lần đổi chiến thuật hoặc thái độ, không theo số lượng** · F7 · Thay câu ở `W:workflow/PERFORMANCE_MAP.md`

- Thay "Phần lớn cảnh chỉ cần 1–2 beat" (:108) và "1–4 beat" (:64) bằng:
  > một beat cho mỗi lần một nhân vật **đổi chiến thuật hoặc thái độ với người khác** mà trang kịch bản không tự nói rõ ý nghĩa, kể cả phản diện, người hùa và một nhóm (Guests).
- Không đặt trần hay sàn.
- Dòng cấm ghi biểu hiện (:9) **giữ nguyên**: Map vẫn chỉ ghi ý nghĩa.

**W3 — Script QC: hỏi theo từng cảnh tấn công** · F6, F8 · Thay câu ở `W:workflow/qc/GENERAL_QC.md` G6 (:54)

- Thêm vào câu hiện có, không thêm mã:
  > Với mỗi cảnh tấn công: người gây áp lực có ít nhất một chỗ trên trang để đổi chiến thuật hoặc lộ thái độ không; người hùa hoặc đám đông có mặt có góp sức ép trong chính cảnh đó không (phép thử bỏ vai, chuẩn QC §4.2).
- Chuẩn QC V1.4 là bản đã duyệt (frozen), không sửa. Câu trên chỉ áp dụng §4.2 theo cấp cảnh.

**W4 — Không đổi** `05-write.md` và DNA. Người viết đã có DNA-02.2 và §3.3. Phần còn thiếu ở r044 là thực thi, và W3 bắt được. Đúng nguyên tắc GEPA 5–6: không thêm luật khi chưa chứng minh cần.

---

## 4. Phân loại: sửa ngay hay cần nghiên cứu

| Nhóm | Mục | Điều kiện | Lý do |
|---|---|---|---|
| **Sửa ngay** (lỗi lớp A theo Charter, rủi ro thấp) | U2 (regex và "guarded"), U7 (`then`, câu độn), U4 (voice cho người nói thuộc nhóm) | Owner mở khóa Director V1 cho compiler và validator | Lỗi mã đã chứng minh; ít thay đổi; test đơn vị bao được |
| **Thay chỉ dẫn** (đã có bằng chứng, cần pilot xác nhận) | U1, U2b, U3, U5, U6, U9, U10; W1, W2, W3 | Owner duyệt; mở khóa thẻ kiến thức và brief | Mâu thuẫn và khóa cứng đã chứng minh qua case và A/B tay |
| **Mở rộng QC dạng tín hiệu** | U8 | Owner duyệt | Chỉ NOTE; đo trước và sau |
| **Khoảng trống kiến thức** (chỉ nghiên cứu nếu pilot P2 chưa đạt) | K1–K5 dưới đây | Sau pilot P2 | Thực nghiệm cho thấy model đã diễn tốt với chỉ dẫn viết tay chung chung. Chưa chứng minh cần tài liệu mới (GEPA 6) |

Khoảng trống kiến thức. Chỉ nghiên cứu **cách thể hiện**; chức năng đã có trong DNA, không làm trùng:

- **K1. Kho thái độ của phản diện đang thắng:** khinh, hả hê, ban ơn giả, hai mặt (ngọt với khán giả trong cảnh, lạnh với nạn nhân). Mặt, thân, giọng của từng kiểu; khi nào lộ ra công khai.
- **K2. Biên đạo bầy đàn:** nhịp chêm lời, cười dây chuyền, lặp lời chủ mưu, hành động thực thi, đám đông chuyển từ xem sang hùa.
- **K3. Đường cong giọng trong đấu khẩu:** khi nào lên hoặc hạ giọng là đúng thể loại, khi nào thành cường điệu.
- **K4. Phản ứng dây chuyền** giữa nạn nhân, phản diện và người chứng kiến.
- **K5. Hiệu chỉnh văn hóa:** cường độ kiểu micro-drama Trung Quốc trên diễn viên và bối cảnh phương Tây mà không thành nhại.

Nếu phải nghiên cứu, kết quả đi vào **thẻ kiến thức Seedance có sẵn** (`confrontation`, `reaction-coverage`). **Không** đi vào DNA thể loại: DNA là bản đã duyệt, và GEPA 3 cấm tạo DNA thứ hai.

---

## 5. Áp dụng cho cả 6 DNA

- **Thiết kế không chứa chữ nào riêng của BCQB hay của r044.**
  - Cường độ lấy từ hai nguồn: Performance DNA của **từng nhân vật** (`regulation`, `status`, `ladder`) và **cấu trúc sức ép của cảnh** (loại beat, người nghe, shift).
  - DNA thể loại chỉ cho biết ai ép, ai hùa, khi nào đảo thế. Cả 6 DNA đều có phản diện và hầu hết có người hùa (đếm "người hùa": BCQB 16, DI_NANG 5, TRUNG_SINH 5, HE_THONG 3, SINH_TON 1, XUYEN_KHONG 1).

| DNA | Kiểu sức ép thường gặp | Nhân vật cần giữ phong cách (canh tác dụng phụ) | Mẫu cảnh nên có trong test giấy |
|---|---|---|---|
| BATCONG_QUABAO | Làm nhục công khai, người hùa, đám đông | Nạn nhân điềm tĩnh (Vivian) | EP01-S2-B r044 |
| TRUNG_SINH | Phản diện giả tạo, kiếp trước bị hại | Nhân vật chính tái sinh lạnh lùng ("lạnh lùng" xuất hiện 5 lần trong DNA) | Một cảnh đối mặt kẻ giả tạo |
| HE_THONG | Khinh thường kẻ yếu trước khi hệ thống kích hoạt | Nhân vật chính tỉnh táo | Một cảnh bị coi thường trước đám đông |
| DI_NANG | Bị chế giễu vì khác thường | Người mang dị năng che giấu | Một cảnh bị chế giễu |
| SINH_TON_TAN_THE | Tranh giành, ép buộc sinh tồn (ít người hùa) | Thủ lĩnh trầm tĩnh | Một cảnh tranh tài nguyên |
| XUYEN_KHONG | Lệch chuẩn xã hội, bị coi thường | Người xuyên không ngỡ ngàng nhưng tự chủ | Một cảnh bị phán xét |

- Cột "mẫu cảnh" lấy từ các run thử đã có (`W:runs/p4-*`, `p5-*`) khi làm test giấy (§7 T6). Không cần kịch bản mới.

---

## 6. Độ dài prompt và token

Ước tính trên r044 (95 segment, 737 shot, 265 câu có voice, tổng prompt 378.603 ký tự):

| Thay đổi | Ước tính |
|---|---|
| U2 bỏ "guarded" | −21 × 9 ký tự |
| U7 bỏ "a natural reaction" | −44 × 20 ký tự (khoảng −0,9 nghìn) |
| U6 acting ở shot sức ép | 117 shot sức ép có 62 vị trí đọc mặt không có acting. Nếu khoảng ⅔ cần acting, mỗi chỗ khoảng 90 ký tự: **+3,7 nghìn** |
| U2b thái độ 1–3 từ thay "sweet" | khoảng +1 từ/câu: **+1,6 nghìn** |
| U7 `then` cho người nói | Chỉ ở shift: **+1–2 nghìn** |
| U4 voice cho nhóm | Vài chục câu: **+0,5 nghìn** |
| **Tổng** | Khoảng **+6–8 nghìn ký tự, tức +2 %**. Route `888api-30img` không có trần ký tự; clip dài nhất r044 khoảng 9.700 ký tự vẫn trong khả năng |

Token Writer: W1–W3 là thay câu, độ dài tài liệu stage gần như không đổi. Không thêm lượt gọi model ở cả hai pipeline.

---

## 7. Regression test

Chạy ở repo gốc Seedance (`node tests/run-tests.mjs`, chạy trên bản sao tạm) và Writer (`python -B -I -m pytest tests`). Mỗi nhóm thay đổi một checkpoint, theo Charter §4.

| # | Test | Kiểm gì | Đạt khi |
|---|---|---|---|
| T1 | Đơn vị `voiceWords` (`tests/perf.mjs`) | Subtext 1, 5, 6 từ có `says: hides` | Không in "guarded" ở mọi trường hợp. Các trường khác in như cũ |
| T2 | Đơn vị `actingSentence` | `then` khi người đó nói / không nói | In `then` ≤ 8 từ trong cả hai trường hợp; lọc lặp như cũ |
| T3 | Compiler người nghe (`tests/cut.mjs`) | Shot có lời off-screen và người nghe đọc mặt | "listens in silence, no lip-sync"; có acting thì acting đứng trước |
| T4 | `speaks()`/`acts()` (`tests/perf.mjs`) | Entry background có thoại | Có voice, không bắt buộc acting; SA4 áp cho voice của họ |
| T5 | Snapshot brief | Brief shot và rhythm cho phim `dna/1` | Không còn câu "stays physically calm… soft voice" và "one acting sign"; có câu U1, U5, U6 |
| T6 | **Golden, phim khóa** (`tools/golden.mjs`, `golden-hashes.mjs`) | the-thiefs-daughter, the-street, pilot-ep01-s2, the-empty-chair | **Giống từng byte**. Mọi thay đổi đều sau cờ `dna/1` hoặc `object_state` |
| T7 | Golden, phim `dna/1` | r044 dựng lại từ shots.json cũ (không viết lại plan) | Diff chỉ gồm: bỏ "guarded", bỏ "a natural reaction", thêm `then` ở shift. Không đổi gì khác |
| T8 | PD3 nới | DNA chỉ có ladder "contempt" ≥ 3 mức | Hợp lệ. DNA không có ladder ≥ 3 mức nào vẫn báo PD3 |
| T9 | U8 tín hiệu | Fixture 3 câu giống nhau có / không có shift ở giữa | Chỉ báo NOTE khi có shift; không bao giờ vào BLOCK hay repair-ledger |
| T10 | Phiếu QC (U9) | Xuất `QC-REVIEW.md` | Có A1–A3 với mốc từ shift; không còn dòng "Is it flat?"; sheet sha của phiếu cũ vẫn giữ được QC-REVIEW đã điền |
| T11 | Writer | `tests/test_tools.py`, `tools/perfmap.py lint` trên r044 | Pass như trước (W1–W3 chỉ là văn bản stage) |
| T13 | **Writer: Character Design trước và sau W1** | Cùng IDEA, chạy bước thiết kế nhân vật (phần `characters.md`) hai lần trên bản sao: stage cũ và stage mới. 2 IDEA: r044 (BCQB) và một IDEA thuộc DNA khác | Bản mới: mọi vai có sức ép có chất giọng **và** cách dùng giọng theo người nghe hoặc chiến thuật; không có "never…" thiếu điều kiện kết thúc; nhân vật kiềm chế vẫn được mô tả kiềm chế; độ dài hồ sơ tăng ≤ 10 % |
| T14 | **Writer: Performance Map trước và sau W2** | Cùng kịch bản r044 Tập 1–2, viết Map hai lần (stage cũ và mới) | Bản mới có beat cho lần đổi chiến thuật của phản diện và người hùa hoặc nhóm khi trang chưa rõ nghĩa; không ghi biểu hiện (mặt, giọng); `tools/perfmap.py lint` đạt; không có beat thừa cho cảnh không đổi |
| T12 | **Test giấy chéo DNA** (không render) | 6 cảnh ở §5: chạy lại shot plan bằng brief mới trên bản sao | Người kiểm độc lập (Agent mới, chỉ nhận file) đọc trước và sau theo 4 câu: phản diện đọc ra thái độ? người hùa có góp? nhân vật kiềm chế còn giữ phong cách? có la hét hay cường điệu không có trong DNA? |

---

## 8. Tiêu chí nghiệm thu

Thứ tự quyết định: **video > người kiểm đọc prompt > số đo**. Số đo chỉ là tín hiệu, không phải mục tiêu (GEPA 11; Charter 01, 08).

**A. Video (Owner chấm, quyết định cuối):**
1. A1–A3 (U9) PASS trên các clip pilot có sức ép.
2. Nhân vật kiềm chế không bị cường điệu; không có la hét mà DNA và cảnh không gọi đến.
3. B0 và R1–R10 hiện có không kém bản gốc: đúng người, đúng thoại, continuity, nhịp.
4. So mù: Owner xem bản cũ và bản mới không biết nhãn, chọn bản diễn tốt hơn ở ≥ 2/3 cặp. Bản sửa tay v2 là mức tham chiếu: bản pipeline mới nên tiến gần, không bắt buộc vượt.

**B. Prompt (người kiểm độc lập, T12):**
- Không cảnh nào trong 6 cảnh xấu đi về tác dụng phụ (cường điệu, la hét, mất phong cách kiềm chế).

**C. Kỹ thuật:**
- T1–T11 đạt. Golden phim khóa giống từng byte.
- Prompt tăng ≤ +15 % trên clip có sức ép và ≤ +6 % trên cả phim (§1d; prompt sửa tay +32–35 % là trần tham chiếu). Không thêm lượt gọi model.

**D. Không dùng làm tiêu chí:** số acting mỗi shot, số lần đổi giọng, số NOTE. Các số này chỉ để theo dõi.

---

## 9. Kế hoạch render pilot

Mọi render cần Owner duyệt chi phí; route `888api-30img` khoảng 4,5 tệ một lượt.

| Bước | Nội dung | Render |
|---|---|---|
| **P0** (không render) | Owner gửi 2 prompt sửa tay của `EP01-S2-A_v2`/`B_v2`. So diff với prompt gốc để biết chính xác chỉ dẫn nào tạo khác biệt, rồi điều chỉnh câu chữ U1/U2b/U6 nếu cần. Lưu làm fixture tham chiếu, không dùng làm mẫu cho phim khác (GEPA 7) | 0 |
| **P1** (sau U2, U4, U7: sửa ngay) | Dựng lại prompt r044 từ shots.json cũ, chỉ đổi phần compiler. Xác nhận T7. Không render, vì thay đổi quá nhỏ để thấy trên video | 0 |
| **P2** (sau toàn bộ U và W3; trên r044) | Viết lại Performance DNA (U3) và shot plan, rhythm cho 3 segment theo Gate 3: **EP01-S2-B** (đám đông ép), **EP02-S1-A** (Damon phô trương), **EP02-S2-A** (Vivian khóc một mình, kiểm phong cách kiềm chế). Render 2 lần mỗi segment. Chấm mù với bản gốc; với EP01-S2-B so thêm bản v2 tay | 6 |
| **P3** (phim mới, DNA khác BCQB) | Phim kế tiếp dùng `performance_stage: pilot` thật: 3 clip Gate 3 trước khi làm cả phim. Chấm A1–A3 | 3 (+3 nếu render lại) |
| **Dừng hoặc quay lại** | P2 không đạt A1–A2: xem diff prompt và v2 tay trước. Nếu prompt đã đúng mà video vẫn phẳng thì đó là giới hạn model, ghi lại, chuyển nghiên cứu K1–K3. Có tác dụng phụ (cường điệu): lùi câu chữ U1, U6 về phía DNA, không thêm luật cấm mới | – |

Tổng: khoảng 9–12 lượt render, khoảng 40–55 tệ.

---

## 10. Lộ trình triển khai (khi được duyệt)

| Nhóm | Thay đổi | Phụ thuộc | Checkpoint |
|---|---|---|---|
| G0 | P0: thu prompt sửa tay, so diff | Owner gửi file | Ghi chú vào audit §4b |
| G1 | U2, U7, U4 + T1–T4, T6, T7 | Mở khóa Director V1 (compiler, validator) | Tag trước và sau ở repo Seedance |
| G2 | U1, U2b, U3, U5, U6 + T5, T8 | Mở khóa thẻ và brief | Tag |
| G3 | U8, U9, U10 + T9, T10 | – | Tag |
| G4 | W1, W2, W3 + T11 | Owner duyệt văn bản stage Writer | Writer: không commit (theo CLAUDE.md), báo diff |
| G5 | T12 test giấy 6 DNA | G2, G3 | Báo cáo của người kiểm độc lập |
| G6 | Pilot P2 | Owner duyệt chi phí | Phiếu QC đã chấm |
| G7 | Đóng gói v6 | G6 đạt | Zip như v4, v5 |

---

## 11. Rủi ro và cách canh

| Rủi ro | Canh |
|---|---|
| Đẩy sang cường điệu hoặc la hét | Cường độ chỉ lấy từ DNA nhân vật. CLICHE_RE vẫn hoạt động. A3 và T12 kiểm nhân vật kiềm chế. Không có luật sàn |
| Nhồi acting | U6 là phán đoán, SA1 không mở rộng. U8 chỉ NOTE. Theo dõi số acting/shot nhưng không đặt mục tiêu |
| Prompt dài, model bỏ chỉ dẫn | Ước +2 %. Pilot đo R10 ("Within model capacity") |
| Đổi `emotion` làm vỡ phim cũ | Tên trường giữ nguyên; chỉ đổi định nghĩa trong brief cho plan mới. Plan cũ vẫn hợp lệ |
| Brief DNA đổi làm DNA phim mới dài ra | Chỉ đổi câu mô tả, không thêm trường; giữ trần độ dài hiện có |
| Map dày lên (W2) | Không sàn và không trần; chỉ đổi tiêu chí thành "đổi chiến thuật hoặc thái độ chưa rõ trên trang" |
| Biến EP01-S2 thành công thức | Fixture v2 chỉ để so; test giấy trải trên 6 DNA |

---

## 12. Owner cần quyết

1. Duyệt phương án tổng thể (§3), hoặc chọn nhóm (G1–G4).
2. Mở khóa Director V1 cho compiler, validator, thẻ kiến thức và brief (`S:CLAUDE.md:12`), chỉ trong phạm vi U1–U10.
3. U2: **bỏ hẳn** "guarded" (đề xuất), hay giữ `masked` khi `mask: hides`.
4. Gửi 2 prompt sửa tay (P0).
5. Duyệt chi phí pilot P2 (6 render) và chọn dùng Gate 3 thật cho phim kế tiếp (audit F10).
6. Duyệt thay câu ở 3 file stage Writer (W1–W3), theo GEPA, chỉ Owner duyệt.
