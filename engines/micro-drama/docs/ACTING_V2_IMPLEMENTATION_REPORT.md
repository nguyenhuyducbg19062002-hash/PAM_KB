# Báo cáo triển khai nâng cấp diễn xuất (acting v2), 15/12/2026

Căn cứ:
- `docs/CHARACTER_AND_PERFORMANCE_UPGRADE_PLAN.md`, bản đã cập nhật theo P0 (§1b–1d);
- quyết định của chủ dự án: duyệt U1–U10 và W1–W3; mở khóa Director V1 trong phạm vi này; bỏ hẳn ánh xạ hides→guarded; duyệt chi phí pilot P2 và dùng Gate 3 thật; hoãn K1–K5.

Không commit. Không sửa `genres/` và `.gate/`. Không thêm công đoạn hay agent nào vào pipeline.

## 1. Kết quả P0 (so prompt sửa tay với prompt gốc)

- Đã so toàn bộ, chi tiết ở kế hoạch §1b–1d. Fixture lưu tại `docs/p0_hand_prompts/`.
- Phần kế hoạch cũ chưa bao phủ, nay đã bổ sung:
  - **U11**: dòng Performance cấp clip (D1, D8, D9);
  - **U12**: cao độ và một chỗ đổi giọng trong câu (D4, D5);
  - **U13**: phản ứng dây chuyền của người chứng kiến (D10).
- Đường truyền cao độ bị đứt ở schema giọng của Director (§1c). Đã nối lại bằng W1 và U12.
- Câu "a natural reaction" giữ nguyên, vì bản sửa tay cũng không đổi câu này.

## 2. Đã triển khai

Repo nguồn: `D:\Seedance25-Pipeline`.
- Bản lưu trước khi sửa: `_backups/checkpoint-acting-v2-pre-20261215`.
- Mọi thay đổi nằm sau cờ `film.json "acting": "v2"`; preset bật cờ này cho phim mới.

| Mục | File | Nội dung |
|---|---|---|
| U2 | `src/performance.mjs` voiceWords | Bỏ hẳn "guarded" ở phim v2 |
| U2b, U6 | `src/shots.mjs`, brief shot | `emotion` là thái độ diễn được; acting đặt ở mặt **hoặc tay** chịu sức ép |
| U3 | brief DNA, PD3 | Tách giọng cố định và cách dùng giọng; thang cảm xúc đặt tên theo điều nhân vật thật sự leo; `forbidden` chỉ ghi luật cả phim; giới hạn có điểm kết thúc chuyển sang thang hoặc breaking point |
| U4 | `speaks()` | Vai nền có thoại phải có voice |
| U5, U11 | brief rhythm, `tone`, compiler, `clips.mjs` | Shift khi đổi chiến thuật hoặc người nghe. Dòng Performance gồm: phong cách diễn của phim, đường thái độ của từng người, và giữ giọng qua cắt. Clip ghép: phong cách in một lần, đường thái độ in theo từng cảnh |
| U7 | actingSentence | In `then` cả khi người đó đang nói |
| U12 | voice `pitch`, `turn`, `falls` | Ví dụ in ra: `pitch higher, then on "…": quicker, sharply emphatic, ends falling` |
| U13 | brief shot | Người chứng kiến phản ứng nối nhau; tiếng phi ngôn ngữ đi qua `audio.source` |
| U1 | `knowledge/cards/acting-v2/` | 5 thẻ, mỗi thẻ thay một câu. Router chỉ đọc chúng cho phim v2 |
| U8 | `src/perfcheck.mjs` actingSignal | NOTE `VOICE_UNCHANGED` và `PRESSURE_FACE_NEUTRAL`; không bao giờ là FAIL |
| U9 | `src/export.mjs` | Phiếu QC có A1–A3 kèm mốc lấy từ Map; bỏ câu "Is it flat?" |
| U10 | `src/perfmap.mjs`, skill `chay-pipeline` | Dòng `printed` ghi rõ "matched by words only: read it…"; skill thêm một câu yêu cầu so ngược nghĩa |
| Preset | `tools/production_preset.mjs` | `acting: "v2"` cộng `acting_line` mặc định (chủ dự án sửa được) |

Writer (`D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`, bản lưu ở `docs/checkpoint_acting_v2_writer_20261215/`):
- **W1** `01-design.md`: giọng gồm chất giọng và cách dùng theo người nghe, vị thế, chiến thuật; "không bao giờ…" phải kèm lúc hết hiệu lực; không nhân vật nào chỉ có một trạng thái; nhóm có cách góp sức ép riêng.
- **W2** `PERFORMANCE_MAP.md`: thêm một beat cho mỗi lần đổi chiến thuật hoặc thái độ mà trang chưa nói rõ; bỏ "1–4" ở dòng BEATS. Dòng cấm ghi biểu hiện giữ nguyên.
  - **Lệch kế hoạch:** sửa thêm một cụm trong `05-write.md` ("1–4 beat quan trọng" → "beat theo spec (§3, §7)"), vì cụm này nhắc lại trần cũ. Kế hoạch W4 ghi không sửa `05-write.md`; cụm này là chỉ dẫn Map nằm trong file đó, không phải chỉ dẫn viết.
  - Ngưỡng mềm §7 (≤120 từ mỗi cảnh) và cảnh báo mềm của `perfmap.py` giữ nguyên.
- **W3** `GENERAL_QC.md` G6: cảnh có người gây áp lực có chỗ đổi chiến thuật không; người đứng về phe họ hay đám đông có góp sức ép không.
  - Lint của file dùng chung bắt các từ riêng của BCQB ("người hùa", "phản diện", "sỉ nhục"). Đã đổi sang từ trung tính để áp dụng được cho cả 6 DNA.

## 3. Kiểm thử

| Kiểm | Kết quả |
|---|---|
| Seedance `node tests/run-tests.mjs` | **354 đạt, 1 lỗi**. Lỗi T-G2 (hero-name lệch 21 chỗ) đã có trong mốc trước khi sửa, do thay đổi chưa commit có sẵn trong repo |
| Test mới `tests/acting.mjs` (T1–T10) | 13/13 |
| Phim khóa (the-empty-chair, the-dropped-pen, the-house-i-built-for-her), `tools/ab-compat.mjs` so với mã checkpoint | **IDENTICAL (0 file khác)** |
| Phim r044 không bật cờ | 95/95 prompt giống từng byte với bản v5 |
| Writer `unittest` (236) | Đạt hết khi console dùng UTF-8. Với cờ `-I` có 10 ERROR do mã hóa cp1252, lỗi môi trường đã biết |
| `perfmap.py lint` r044 | 0 lỗi |
| `dna.py lint-shared` | OK, 6 DNA |

**T13 và T14 (Writer trước và sau W1–W2, mỗi phiên bản do một agent độc lập, người kiểm chấm mù):** bằng chứng ở `docs/acting_v2_writer_tests_20261215/`.

| Cặp | Bản thắng | Ghi chú |
|---|---|---|
| T13 r044 (BCQB) | **Mới** | 4/4 vai gây áp lực có chất giọng và cách dùng giọng (bản cũ: 0/4 có chất giọng) |
| T13 r038 (4 DNA) | **Mới** | 5/5 vai có chất giọng (bản cũ: 2/5); "never raises his voice" có điểm kết thúc ở C10 |
| T14 Map r044 Tập 1–2 | **Mới (sát nút)** | Mỗi lần Loretta đổi chiến thuật có beat riêng; không có chữ chỉ biểu hiện. Bản cũ có "Don't play: anger or a raised voice" |

Tác dụng phụ đã thấy:
- Hồ sơ mới dài hơn **11–14 %**, vượt ngưỡng ≤ 10 % của T13.
- Có thêm thoại trích sẵn và một ít chi tiết vi mô.
- Cả hai bản Map đều bỏ sót beat của Sienna ở Tập 2.
- Chỉ có một mẫu mỗi bên, nên đây là tín hiệu, chưa phải kết luận.

## 4. Pilot P2: sẵn sàng render, chưa render

- Bản sao: `D:\Seedance25-Pipeline\films\the-house-i-gave-you-p2`. Phim gốc không bị chạm.
- Cấu hình: `acting: v2`, `performance_stage: pilot`, segment pilot EP01-S2-B, EP02-S1-A, EP02-S2-A. Lời duyệt của chủ dự án ghi trong `performance_pilot.opened`.
- Đã viết lại `performance.json` theo U3, cùng rhythm và shots của EP01-S2-A/B, EP02-S1-A, EP02-S2-A. Bốn segment này không còn lỗi.

Prompt cần render, mỗi segment 2 lần (`export/image-en/clips/<SEG>/prompt.txt`):

| Segment | Gốc → mới (ký tự) | Mức tăng |
|---|---|---|
| EP01-S2-B (đám đông ép) | 5209 → 6015 | +15,5 % |
| EP02-S1-A (Damon phô trương) | 5361 → 6665 | +24,3 % |
| EP02-S2-A (Vivian một mình, kiểm phong cách kiềm chế) | 2301 → 2670 | +16,0 % |
| EP01-S2-A (không thuộc Gate 3; chỉ để so với bản tay A nếu muốn) | 4656 → 5173 | +11,1 % |

Về prompt:
- Cả ba segment pilot vượt ngưỡng +15 % đặt cho clip có sức ép (EP01-S2-B vượt sát, EP02-S1-A vượt nhiều nhất). Phần tăng nằm ở acting cho người chứng kiến và dòng Performance. Chủ dự án quyết định: giữ để pilot đo tác dụng, hay cắt bớt trước khi render.
- Loretta ở EP01-S2-B vẫn ngọt ("sweetly accusing", "sweetly certain") vì chính trang kịch bản ghi "Loretta turns, sweetly, to the room". Bản tay đẩy bà sang tự mãn, ra lệnh.
  - Nếu pilot cho thấy bà vẫn chưa đủ đáng ghét, nguyên nhân nằm ở lớp Writer (trang và hồ sơ). W1–W3 chỉ áp cho phim viết mới.
- Bị chặn REFERENCE_MISSING vì bản sao không chứa ảnh tham chiếu: render bằng bộ ảnh gốc của phim, như lần v2.

## 5. Mục còn mở (bằng chứng từ pilot, chưa sửa)

1. `perfmap.mjs` FAMILY_WORDS coi chữ "tears" trong Don't play ("ashamed or rushing the tears") là cấm cả họ grief.
   - Ở EP02-S2-A, operator phải ghi shift nước mắt là "calm" thì mới qua.
   - Đây là kiểm tra theo chữ cho kết quả sai nghĩa. Chưa sửa vì nằm ngoài phạm vi U đã duyệt. Đề xuất: chỉ xét chữ chỉ họ cảm xúc khi nó đứng làm cảm xúc bị cấm, không xét chữ chỉ cách diễn.
2. Nhóm khách (CHAR-GUEST) không có id trong `references.json`, nên không có DNA, không có giọng, không được đứng trong cast.
   - Brief v2 đã sửa để không hứa điều validator không cho.
   - Muốn nhóm có giọng riêng thì phải đưa nhóm vào references, tức là thay đổi ở lớp Resolver. Cần chủ dự án quyết.
3. Các luật câu chữ chỉ lộ ra khi gặp lỗi: dấu hiệu phải có từ chỉ bộ phận cơ thể theo một danh sách cố định; `instinct` chỉ tả âm thanh thì bị báo GENERIC.
   - Brief nay đã ghi rõ trần 2 chỗ nhấn. Hai luật kia giữ nguyên.
4. Chuỗi phụ thuộc: EP01-S1-A/B (chưa viết lại) còn lỗi họ cảm xúc cũ. Khi sửa chúng, bốn segment pilot sẽ thành STALE và phải duyệt lại.
5. Đã sửa trong đợt này:
   - B10: compiler chưa đăng ký kiểu câu IR mới;
   - thẻ v2 dài hơn làm vượt ngân sách 6 KB, khiến thẻ confrontation bị loại ở 12 segment. Đã viết thẻ gọn lại, nay 0 segment bị loại;
   - brief DNA không được ghi lại khi `performance.json` đã tồn tại. Nay phim v2 luôn được ghi lại.

## 6. Chưa kiểm

- Video, tức biểu hiện diễn xuất thật.
- Thời lượng thật.
- Tác dụng của từng khác biệt D1–D12 riêng lẻ.
- T12: đã chạy ở vòng 2 (mục 7.4).
- Chưa đóng gói V6: chỉ làm sau khi chủ dự án nghiệm thu video pilot.

---

## 7. Vòng 2 (15/12/2026): sửa trước render theo duyệt của chủ dự án

Chủ dự án duyệt render pilot với độ dài prompt hiện tại và giao 5 việc trước khi render.

### 7.1 Đã sửa (repo Seedance `D:\Seedance25-Pipeline`, chưa commit)

| Việc | Sửa | File |
|---|---|---|
| 1. FAMILY_WORDS | Câu "Don't play" được tách thành từng cách đọc sai. Phần mở đầu bằng động từ chỉ cách diễn ("rushing the tears", "hiding the hurt") là cấm một cách diễn, không cấm họ cảm xúc. Phần là chính cảm xúc ("crying", "tears", "open grief", "anger") vẫn cấm như cũ. Áp dụng cho cả PMAP-PLAY và từ cảm xúc in ra | `src/perfmap.mjs` (`ruledOut`) |
| 2. Resolver–Cast–DNA | Phim v2: người nói hoặc nhóm trong kịch bản không có mục trong references.json (như CHAR-GUEST) được có mục DNA hạng background (giọng, baseline, forbidden). Khi contract liệt kê họ trong cảnh, họ vào cast và được Resolver tả bằng lời ("Guest (no image): …"): không ảnh, không chiếm slot, không chặn render. Không cần tạo ảnh tham chiếu, không thêm công đoạn | `src/performance.mjs` (PD0/PD1), `src/resolver.mjs` (`textChars`), `src/run-v11.mjs` |
| 3. "sweetly" | Brief v2 (shot và Map cảnh): cách nói kịch bản ghi (sweetly, kindly, politely, with a smile) là âm sắc, không phải thái độ. Director đọc thái độ từ tác động của câu lên người nghe, ẩn ý và nghĩa trong Map, rồi diễn cả hai: cách nói ở giọng, thái độ ở mắt, nhấn và nhịp. `tone` là thái độ, không phải cách nói. Kịch bản không sửa | `src/performance.mjs` |
| 4. STALE | Viết lại cả chuỗi EP01-S1-A → EP02-S2-A (8 segment, rhythm và shots) theo DNA mới. Mỗi carry_in khớp exit trước về trạng thái, họ, mức và tone. Không dùng `--accept`. Tia nước mắt EP02-S2-A trả về đúng grief 1→3 (không còn "calm") | dữ liệu phim `films/the-house-i-gave-you-p2` |

Test bổ sung: AV-14 (tears/grief, đủ chiều cấm và không cấm), AV-15 (DNA cho người không có ảnh: chỉ v2, chỉ hạng background).

### 7.2 Thay đổi ngoài phạm vi đã duyệt (báo rõ)

- Agent viết lại đã sửa **contract** của bản sao pilot (không phải phim gốc):
  - `contracts/EP01-S2.json`: thêm CHAR-GUEST vào ở beat 8, trích nguyên câu "Guests drift to the doorway behind Loretta, glasses in hand.".
  - `contracts/EP02-S1.json`: thêm CHAR-GUEST vào `characters`.
- Để xóa STALE mà không `--accept`, agent viết lại vài câu action/function trong EP01-S2-A…EP02-S1-C. Nội dung không đổi, chỉ đổi chữ. Đây là lỗ hổng quy trình (mục 7.5).

### 7.3 Kiểm thử sau sửa

| Kiểm | Kết quả |
|---|---|
| `node tests/run-tests.mjs` | 356 đạt, 1 lỗi. Lỗi là T-G2 có từ trước: hero-name 21 khác biệt thật, đúng như trước mọi thay đổi; the-street và pilot-ep01-s2 không có khác biệt thật nào |
| `tests/acting.mjs` | 15/15 |
| `ab-compat --compare` (the-empty-chair, the-dropped-pen, the-house-i-built-for-her) | IDENTICAL |
| Test Writer (`unittest`, UTF-8) | OK (repo Writer không sửa ở vòng này) |
| Pipeline trên bản sao pilot | 8 segment chuỗi: 0 lỗi, 0 STALE. PERFORMANCE-QC PASS cả 8. PERFMAP-QC 0 BLOCK, không dòng nào đọc ngược Map. Còn lại 1 lỗi PM5 ở EP02-S2-B (ngoài chuỗi). EP03 trở đi còn STALE (ngoài pilot, chưa viết lại) |

Prompt đem render (ký tự): EP01-S2-B 6 209; EP02-S1-A 7 038; clip EP02-S1-C+EP02-S2-A 6 433 (riêng phần EP02-S2-A 2 702).

### 7.4 So sánh và T12 (trên giấy, người kiểm độc lập, mù)

**Ba phiên bản (gốc / sửa tay / pipeline v2)**, chỉ EP01-S2-A và EP01-S2-B có đủ ba bản. Xếp hạng theo khóa:

| Cảnh | Xếp hạng | Ghi chú của người kiểm |
|---|---|---|
| EP01-S2-A | v2 > sửa tay > gốc | Bản gốc đọc ra ấm áp. Bản sửa tay biến Loretta thành phản diện ồn ào, trái nhân vật |
| EP01-S2-B | v2 > sửa tay > gốc | Bản sửa tay có "louder" trái "never raises her voice", năm lần đổi giọng trong một câu, shot 2 giây bị quá tải |

- Thoại: cả ba bản đúng nguyên văn.
- Tham chiếu: cả ba bản giống nhau; chỉ bản v2 định nghĩa "Guest (no image)".
- Continuity: chỉ bản v2 bỏ được mâu thuẫn "No one changes place" và giữ đúng "closed on the phone and key".
- Nhịp cắt: bản v2 vừa với shot 2 giây.

Điểm yếu của v2 theo người kiểm:
- "slow, low" lặp ở mọi câu của Loretta, dễ thành đều đều;
- một vài câu thừa ("each person plays at their own intensity", "foot of the steps" lặp);
- lỗi chữ "ends softens" (có từ v5, hàm in enum).

**T12 (6 cảnh, 5 DNA, gói chỉ dẫn cũ và mới sinh thẳng từ mã):**
- Kết quả theo khóa: v2 thắng A (BCQB, r044), B (r037), C (TRUNG_SINH/SINH_TON, p4-t3), D (r038), F (r038). Hòa E (r042).
- Không bên nào thêm nước mắt, la hét hay suy sụp cho nhân vật kiềm chế, và không bên nào thêm thoại hay sự kiện.
- Điểm yếu của v2: đôi khi thêm động tác lệch tính cách (F: "Joanne stares at her own hand"; E: Ava cầm máy quay trái với Map của chính nó).

Lưu ý: ở bản cũ, "trường `emotion`" nằm trong brief shot chung, không nằm trong gói diễn xuất trích ra. Đây là giới hạn của cách dựng test.

Báo cáo đầy đủ trong scratchpad phiên:
- `C:\Users\Grrr\AppData\Local\Temp\claude\s\527737624096\scratchpad\t12\REVIEW.md` (khóa `KEY.txt`);
- `C:\Users\Grrr\AppData\Local\Temp\claude\s\527737624096\scratchpad\three\REVIEW.md` (khóa `THREE_KEY.txt`).

### 7.5 Còn tồn tại

1. **Render chưa làm được.**
   - Repo không có công cụ render.
   - Bản sao pilot và cả phim gốc v5 không có ảnh tham chiếu (REFERENCE_MISSING). Chủ dự án render bằng ảnh của mình.
2. **Phạm vi pilot vướng clip ghép.**
   - Bộ đóng clip ghép EP02-S1-C với EP02-S2-A. Clip đó bị chặn PERF-STAGE-PILOT-ONLY vì EP02-S1-C không thuộc danh sách pilot.
   - Bản xuất riêng của EP02-S2-A có NOT-CURRENT, không được render.
   - Cần chủ dự án quyết: thêm EP02-S1-C vào pilot (segment này đã viết lại sạch), hay đổi segment thứ ba.
3. RF7 vẫn ghi CHAR-GUEST "fine only for voices never seen on screen", trái với luật mới. Đây chỉ là cảnh báo, chưa sửa câu chữ.
4. Xóa STALE không `--accept` đôi khi buộc phải đổi chữ cho có. Cần một cách xác nhận "đã đọc lại, vẫn đúng" theo từng segment.
5. Brief chưa nói:
   - bộ in bỏ instinct/leak trùng action và "then" dài hơn 8 từ;
   - cần tone carry_in cho người vào giữa segment.
6. Prompt dài hơn (đã duyệt giữ). Chưa tối ưu cho đến khi video cho biết chỉ dẫn nào có giá trị.

---

## 8. Vòng 3 (15/12/2026): chuẩn bị bàn giao render

Chủ dự án duyệt: "Duyệt thêm EP02-S1-C vào phạm vi pilot để render clip ghép với EP02-S2-A. Giữ nguyên cơ chế đóng clip hiện tại."

### 8.1 Đã làm (repo Seedance, chưa commit)

| Việc | Sửa | File |
|---|---|---|
| EP02-S1-C vào pilot | Thêm trường `performance_pilot.clip_partners` [{segment, with, owner_quote, date}]. Một segment được bộ đóng clip ghép cùng một segment pilot sẽ render cùng nó khi chủ dự án ghi tên. Runner kiểm hai segment thật sự nằm chung một clip (PG2). Gate 3 vẫn là đúng 3 segment; cơ chế đóng clip không đổi. Lời chủ dự án ghi nguyên văn vào `film.json` của bản sao pilot | `src/perfgates.mjs`, `src/run-v11.mjs` |
| "ends softens" | Phim v2 in câu tiếng Anh đúng ngữ pháp: "ends softer / breaking / rising / trailing off / falling". Phim khác giữ nguyên | `src/performance.mjs` |
| RF7 | Phim v2: cảnh báo nói người nói không có ảnh cần mục DNA background để có giọng, và contract liệt kê họ thì họ vào shot bằng lời. Phim khác giữ câu cũ | `src/references.mjs`, `src/run-v11.mjs` |
| Tone cho người vào giữa segment | Brief Map v2: carry_in là thái độ họ mang theo khi bước vào (từ kịch bản và exit trước nếu có), chỉ diễn từ shot họ xuất hiện | `src/performance.mjs` |
| Xác nhận lại STALE | Lệnh `--reconfirm SEG[:rhythm\|shots] --reason "…"` (mục 8.2) | `src/cli.mjs`, `src/run-v11.mjs`, skill `chay-pipeline` |
| Tiêu chí nghiệm thu | Phiếu QC v2 thêm mục A4 "giọng đổi theo câu", với ví dụ đúng trường hợp "slow, low", và hai nguyên tắc chấm: lớn, cao hay mạnh giọng không tự nó là cường điệu; chấm theo cái video cho thấy, không chỉ theo mức khớp hồ sơ | `src/export.mjs` |

Không tự sửa hàng loạt "slow, low" trước pilot; mục này đưa vào trọng tâm nghiệm thu (`PILOT-RENDER/RENDER-LIST.md`, A4).

### 8.2 Cơ chế xác nhận lại STALE

- **Dữ liệu vẫn đúng.** Validator chạy trước bước khóa đầu vào. Vì vậy file chỉ được xác nhận khi đã qua mọi kiểm tra với DNA, Map, trạng thái mang vào và contract hiện hành.
- **Kiểm phụ thuộc.**
  - Với rhythm: segment ngay trước, tức nguồn của "previous scene" và "carried in", phải hợp lệ trong cùng lượt chạy (đã biên dịch, không STALE, không lỗi).
  - Với shots: mọi segment trước trong cảnh phải hợp lệ.
  - Nếu không đạt, lệnh bị từ chối (lỗi `RECONFIRM`) và file vẫn STALE. Xác nhận phải đi từ trên xuống theo thứ tự phim.
- **Dấu xác nhận.** Ghi vào `inputs.lock.json` → `history`:
  - `how: reconfirm`, `reason`;
  - `inputs_moved` (băm cũ → mới);
  - `depends_on` (segment phía trên kèm băm rhythm và shots);
  - `checks`.
- **Ràng buộc.** Không nhận `all`; bắt buộc `--reason`; xác nhận theo từng loại file. Không cần đổi chữ.
- **Đã thử trên bản sao tạm** (đã xóa sau khi thử):
  - đổi DNA Loretta → 7 rhythm STALE;
  - xác nhận riêng EP01-S2-B → bị từ chối vì EP01-S2-A đang STALE;
  - xác nhận theo thứ tự EP01-S1-A → EP01-S2-B → cả 8 file qua, dấu xác nhận đúng.
- Test AV-16.

### 8.3 T12 bổ sung DNA còn thiếu

Không run nào có trang kịch bản mà DI_NANG hay XUYEN_KHONG là động cơ chính; các run p4/p5 của hai DNA này chỉ dừng ở thiết kế.
- **DI_NANG:** r042 ghi cơ chế "Ava hears dogs (M1, DI_NANG main)", nên cảnh E đã phủ.
- **XUYEN_KHONG:** thêm hai cảnh r037, nơi XUYEN_KHONG phụ trách đúng chức năng chênh lệch tri thức và ma sát với thế giới khác:
  - G = ep02 Scene 1, tỉnh dậy ở một Chicago khác;
  - H = ep13 Scene 2, chẩn đoán bị bác rồi được nhận.
- Gói v2 dùng bản hiện hành có các sửa vòng 3 (`pack-new2.md`).

Kết quả theo khóa: v2 thắng G (cho Marcus một nhịp mất phương hướng nhưng tự chủ) và H (diễn qua cả lúc bị bác, phát hiện và được nhận; Zoe và Rosa phản ứng riêng). Ở G, bản cũ bịa "crowd surge".

**Tổng T12, 8 cảnh, 6 DNA: v2 thắng 7, hòa 1 (E).** Không cảnh nào v2 thêm nước mắt, la hét hay thoại cho nhân vật kiềm chế. Báo cáo: `…\scratchpad\t12\REVIEW.md`, `REVIEW-GH.md` (khóa `KEY.txt`).

Giới hạn: XUYEN_KHONG chỉ được kiểm ở vai trò phụ, vì không có cảnh nào nó là động cơ chính.

### 8.4 Kiểm thử

| Kiểm | Kết quả |
|---|---|
| `node tests/run-tests.mjs` | 357 đạt, 1 lỗi. Lỗi là T-G2 có từ trước: hero-name 21 khác biệt thật, như trước mọi thay đổi; the-street và pilot-ep01-s2 không có khác biệt thật |
| `tests/acting.mjs` | 16/16 |
| 3 phim khóa (`ab-compat --compare`) | IDENTICAL |
| Bản sao pilot | Chuỗi 8 segment 0 lỗi, 0 STALE; Gate 3 liệt kê EP01-S2-B, EP02-S1-A, EP02-S2-A, EP02-S1-C. Ba clip chỉ còn REFERENCE_MISSING (ảnh ở phía chủ dự án) |

### 8.5 Bàn giao render

`D:\Seedance25-Pipeline\films\the-house-i-gave-you-p2\PILOT-RENDER\` gồm:
- `RENDER-LIST.md`: thứ tự ảnh theo slot, thời lượng, sha prompt, tên file lưu, trọng tâm nghiệm thu;
- mỗi clip có `prompt.txt`, `renderspec.json`, phiếu clip `QC-REVIEW.md` và phiếu segment `QC-ACTING-<segment>.md` (A1–A4).

| Clip | Ảnh theo slot |
|---|---|
| EP01-S2-B (29 s) | 1 Vivian · 2 Loretta · 3 Bree · 4 LOC-HABERSHAM-FRONT · 5 PROP-WAIVER |
| EP02-S1-A (27 s) | 1 Delphine · 2 Loretta · 3 Bree · 4 Vivian · 5 Damon · 6 Sienna · 7 LOC-HABERSHAM-FRONT · 8 PROP-STAFF-KEY |
| EP02-S1-C+EP02-S2-A (30 s) | 1 Vivian · 2 Loretta · 3 Bree · 4 LOC-HABERSHAM-FRONT · 5 PROP-FATHER-PHOTO · 6 PROP-WAIVER · 7 LOC-VIVIAN-CAR |

### 8.6 Còn tồn tại

1. Phiếu QC của **clip** chưa có mục diễn xuất A1–A4; tạm dùng phiếu segment đi kèm.
2. Thông báo STALE trong PENDING vẫn chỉ gợi ý `--accept`; `--reconfirm` mới được ghi trong skill. Câu thông báo chưa đổi để giữ nguyên PENDING của phim khóa.
3. EP03 trở đi của bản sao pilot còn STALE, và EP02-S2-B còn lỗi PM5. Cả hai ngoài pilot, chưa viết lại.
4. "slow, low", độ dài prompt và tác dụng thật của từng chỉ dẫn: chờ video.
