# Phụ lục audit tổng thể pipeline (15/12/2026)

Đi kèm `docs/TOTAL_PIPELINE_ARCHITECTURE_AUDIT.md`. Phần này để tra cứu; đọc báo cáo chính trước.

**W** = `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV` (Writer). **S** = `D:\Seedance25-Pipeline`. Số dòng tính theo file trên đĩa ngày 15/12/2026, gồm cả các sửa đổi chưa commit của Acting V2.

Nhãn: **[BC]** bằng chứng đọc được trong mã, dữ liệu hoặc hồ sơ video. **[GT]** giả thuyết. **[CB]** chưa biết.

Sáu nhóm phân loại:

| Ký hiệu | Nhóm | Xử lý |
|---|---|---|
| K | Bảo vệ kỹ thuật | Giữ |
| S | Kiến thức chuyên sâu | Bảo tồn |
| H | Hướng dẫn hữu ích | Giữ, dạng hướng dẫn |
| C | Giới hạn sáng tạo chưa được chứng minh | Cân nhắc bỏ hoặc nới |
| T | Mâu thuẫn hoặc trùng | Gộp, sửa hoặc bỏ |
| L | Giá trị thấp so với chi phí | Cân nhắc bỏ |

"Bằng chứng video" nghĩa là có tài liệu nối quy tắc với một clip đã render. "Không thấy" nghĩa là tôi không tìm được, không phải là chắc chắn vô ích.

---

## A. Danh mục quy tắc Writer

Quy mô: 13 file workflow, 183.016 byte, khoảng 288 mục và 704 lần dùng từ cấm đoán (không, cấm, đừng, never, not). `tools/gate.py` có khoảng 50 phép kiểm, phần lớn về hình thức báo cáo. Đây là số đếm bằng script nên chỉ gần đúng.

| # | Quy tắc | Vị trí | Bằng chứng giá trị | Trùng, mâu thuẫn, rủi ro | Nhóm và đề xuất |
|---|---|---|---|---|---|
| W1 | Thứ tự bước, người viết tách người kiểm | `tools/run.py`, `WORKFLOW.md` | Mọi lượt chạy hết không cần người trực | — | K giữ |
| W2 | Bắt đọc đủ file, đo độ phủ | `run.py preload`, `tools/readcheck.py` | r044 đọc đủ 597/597 dòng DNA | — | K giữ |
| W3 | Niêm phong, băm file, theo dõi sửa sau duyệt | `tools/gate.py`, `STATUS_AND_GATES.md` §6 | Không thấy ích lợi cho người xem | r041 tốn kiểm lại lần 2 và 3 cho chữ ở đầu kịch bản | K giữ; đầu kịch bản, nhãn nguồn, thời lượng không được chặn |
| W4 | Quyết định của Owner ghi bằng lời trích | `gate.py decide` | — | — | K giữ |
| W5 | Bảng cam kết IDEA | `01-design.md:26-33`, `03`, `GENERAL_QC.md` §4 | r042 O4, O6, O10 và r041 O5 trả lại điều IDEA hứa | Làm hai lần | H giữ một bản |
| W6 | Nhãn nguồn [IDEA]/[inferred]/[OWNER?] | `01-design.md:44` | r040 O6, r041 O9, r042 O11 đều là lỗi nhãn, không đổi phim | Map lặp lại bằng dòng Basis | L giữ [OWNER?], sai nhãn không chặn |
| W7 | Vai trò nhiều DNA | `WORKFLOW.md` §1b, `tools/dna.py` | r042 chạy đúng 3 DNA | — | K giữ |
| W8 | DNA thể loại đã khóa | `genres/*/` | Nguồn kiến thức cảnh, phản diện, người hùa | — | S bảo tồn nguyên văn |
| W9 | Hồ sơ nhân vật khoảng 12 ô | `01-design.md:37-42` | Giọng các vai ở r044 khác nhau rõ | Nhân vật chính "goes quiet" hoặc "quieter" ở 8/9 phim gần nhất | C nới: muốn gì, làm gì để được, tấn công thế nào, giọng đổi theo người nghe ra sao |
| W10 | Giọng viết dạng "never…" | `characters.md` của r036, r038, r042, r044 | Không thấy | Thành âm lượng thấp trong prompt video. Trái tinh thần không làm dịu của DNA | C bỏ dạng "never" |
| W11 | Cơ chế đặc biệt | `01-design.md:11-15`, `tools/mechanics.py` | r042 O9 bắt được chỗ phá luật nghe | Nhắc lại ở 4 file | K chỉ khi phim có cơ chế |
| W12 | Tập 1–3 phút, luật cắt tập | `02-episode-plan.md:11-20` | Điểm móc rõ ở các phim đã đọc | GENERAL_QC G5 | H giữ |
| W13 | 90 từ thoại, 200 từ diễn mỗi phút | `tools/estimate_runtime.py:14-15`, `gate.py` | Chưa từng đối chiếu với video | r042 R17 mở lại kịch bản vì "30.0 > trần 30", bản cắt mất một phản ứng | C chỉ là chỉ báo, có dung sai |
| W14 | Mỗi câu phải làm một việc, cắt câu lặp | `05-write.md:13`, G7 | Câu gọn | Đọc chặt thì lời chêm, lời miệt thị của người hùa thành "không có thông tin mới" | C nới: miệt thị và hùa theo là một việc |
| W15 | Người xem tắt tiếng vẫn hiểu | `05:14`, `WORKFLOW.md` §4, G6 | Sửa rõ ở r040 | Ba nơi. Dễ thành câu giải thích (r044 tập 6, 14) | T gộp một nơi |
| W16 | Người hùa, đám đông | DNA 3.3 và DNA-02.2, `ADAPTER.md:54` | Phát hiện O4 của r044 sinh ra các câu miệt thị giai cấp tốt | Câu "không ép cảnh nào cũng có người hùa" dễ bị đọc là tùy chọn. Đám đông có lời: 0–2 câu mỗi phim | S giữ DNA. Thiết kế phải cho người hùa mục đích riêng. Không đặt số lượng |
| W17 | Không làm dịu | `08:7`, `GENERAL_QC` §5, `STATUS` §4, `ADAPTER:98-101` | Không thấy câu nào bị QC làm dịu | Bốn nơi | T gộp một nơi |
| W18 | Performance Map đầy đủ | `PERFORMANCE_MAP.md`, `tools/perfmap.py` | Tập 1–3 r044: khoảng 5/16 mục có thông tin mới | Phần còn lại lặp kịch bản và hồ sơ | L giảm còn ngoại lệ: điều giấu, niềm tin thật, ẩn ý ngược lời |
| W19 | Dòng "Don't play" | `PERFORMANCE_MAP.md:39-65` | 11/35 dòng của r044 giữ sức nóng | khoảng 21/35 dòng cấm một cảm xúc lộ ra | C bỏ ô bắt buộc |
| W20 | Lượt đọc như người xem lần đầu | `07-script-qc.md` mục 0 | Tự tìm ra cả bốn sửa của r044, hai sửa của r040 | — | H giữ; phần tốt nhất của QC kịch bản |
| W21 | Bảng lời hứa, sổ mất mát, đảo chiều, bảng DNA ở QC kịch bản | `GENERAL_QC` §0, §1b, `07` | Ở QC thiết kế: có lợi rõ. Ở QC kịch bản: 3–6 lỗi mỗi phim, phần lớn một câu | Làm hai lần | L giữ ở thiết kế, bỏ ở kịch bản |
| W22 | G1–G8 | `GENERAL_QC.md:43-58` | Như W21 | Chồng với ADAPTER F và chuẩn QC V1.4 | T gộp |
| W23 | Lint hình thức báo cáo QC | `gate.py:549-750` | Không thấy ích lợi cho người xem | 169–247 KB báo cáo QC mỗi phim | L giữ mã lỗi, kết luận, số mục mở |
| W24 | Một vòng sửa, không hoãn | `STATUS` §1, §4 | Lỗi thiết kế được sửa sớm | Lỗi vặt cũng thành bắt buộc | H thêm quyền "ghi nhận, không đáng một vòng" |
| W25 | Xuất, danh sách giữ nguyên | `09`, `07` mục 8 | Câu mạnh được giữ khi sửa | — | K giữ |

---

## B. Danh mục quy tắc Seedance

Quy mô: 12.054 dòng mã trong 27 file, 207 mã lỗi khác nhau tại 707 chỗ phát, 398 ca test, khoảng 19 công tắc trong `film.json`.

| # | Nhóm | Mã và vị trí | Bằng chứng giá trị | Trùng, mâu thuẫn, rủi ro | Nhóm và đề xuất |
|---|---|---|---|---|---|
| S1 | Thoại nguyên văn | L1 L2 SP3 RM2 C2 C6 | Cấu trúc | RM2 lặp L2 | K giữ |
| S2 | Thoại vừa thời gian | L3 L4 `lint.mjs:78` | Con số 2,6 từ/giây không có render làm gốc | RM5, RM6 | K giữ, chỉnh số theo video |
| S3 | Sổ đồ vật, người, chỗ đứng | B1–B12 CS1–5 OS1–4 | Có video: kéo, đồng hồ, tượng | WS, PROP_STATE, HELD đọc lại cùng dữ liệu | K giữ, gộp bộ đọc |
| S4 | Di chuyển ngoài kịch bản | CS10 `contract.mjs:257` | Lỗi EP18-S1 | Mỗi cử động tự nhiên phải giải trình | K nới về vị trí có trong kịch bản |
| S5 | Màn hình, giấy tờ | CS7–9 OS8 OS10 SP12 | Có video: ảnh bị nhìn từ mặt sau | — | K giữ |
| S6 | Máy quay | CAM1–3 SP11 | Không truy được đến video | Diễn quay lưng phải ghi "body" | K giữ |
| S7 | Ảnh tham chiếu, giới hạn nhà cung cấp | B6 B7 OV RF RT0 | Owner thấy giới hạn ảnh | B6 báo 2.045 lần ở bốn phim | K giữ, báo một lần mỗi ảnh |
| S8 | Nối cảnh | LEDGER RV1 `chain.mjs` | Có ca thật trong test | — | K giữ |
| S9 | Tay và ánh sáng khả thi | HAND_OCCUPANCY… `objstate.mjs:603` | Có ca thật | Chồng SHOT_OVERLOAD | K giữ |
| S10 | Một thay đổi vật lý mỗi shot | SHOT_OVERLOAD `perfcheck.mjs:514` | **Có video**: cả 3 lỗi nặng của lô 09/12 nằm ở shot đổi trạng thái | Cùng mã cũng chặn hai chuyển cảm xúc (`:523`) | K giữ phần vật lý. C nới phần cảm xúc |
| S11 | Dấu diễn không được đổi đồ vật | SA7 `performance.mjs:434` | Một ca trên giấy | — | K giữ |
| S12 | Mỗi nhịp phải thấy mặt | L11 `lint.mjs:174` | Không thấy | **Lỗi mã**: so chuỗi với mảng. 341/629 nhịp của phim mới nhất ghi `who` dạng mảng | L sửa hoặc bỏ cảnh báo |
| S13 | Từ vựng nhịp | RM0 RM1 RM3 RM4 | Không thấy | Nhịp đầu phải là "hook", mô tả ít nhất 6 từ | C nới |
| S14 | Giải trình ý đồ shot | SP0 `shots.mjs:33` | Không thấy | Không bao giờ in ra prompt | L bỏ |
| S15 | Performance DNA | PD0–12 `performance.mjs:69` | Không thấy | 73–80 loại ô mỗi nhân vật. Suy diễn được ghi VERIFIED | T gộp thành hồ sơ ngắn |
| S16 | Bản đồ diễn theo cảnh | PM1–6 `performance.mjs:244` | Không thấy | Bắt buộc có "leak" kể cả khi không giấu gì: 55/128 mục | C nới |
| S17 | Rõ nghĩa cốt truyện | CL1–4, MISSING_ACTION_LINK | Chỉ ca dựng sẵn | Đếm từ | L chỉ cho bước ngoặt có nguyên nhân vật lý |
| S18 | Form diễn xuất | SA1 SA2 SA3 SA5 SA6 | Không thấy | Cấm nêu cảm xúc đứng một mình, giới hạn chữ, một thay đổi mỗi người mỗi shot | C thay bằng lời tự do |
| S19 | Enum giọng | SA4 `performance.mjs:441` | Không thấy | 88% câu của phim mới nhất có hơi thở "steady" | C thay bằng một câu tự do |
| S20 | Giọng khớp mặt | VOICE_PERFORMANCE_MISMATCH `perfcheck.mjs:550` | Không thấy | Coi mâu thuẫn mặt và giọng là lỗi | C bỏ |
| S21 | Danh sách sáo rỗng | GENERIC_PERFORMANCE SA3 PD4 | Có báo sai | Sợ cả khóc và quát | H giữ làm kiến thức, không làm lỗi |
| S22 | Truy vết Map của Writer | PMAP-*, MAP_* | Không thấy | 60% số chữ phải in lại | K chỉ giữ phép kiểm lộ điều giấu |
| S23 | Thời tiết, hiện diện | WEATHER_STATE, PRESENCE_* | Lỗi thật ở các phim đầu | Mẫu kiểm: 10/12 và 5/5 báo sai | T để sổ trạng thái lo |
| S24 | Cảnh báo câu chữ | L8 L10 SP6 SP-OS5 CS11b | Chỉ L10 (prompt dài mất shot) | SP-OS5 khoảng 64% báo sai ở phim mới nhất | L bỏ, sửa SP-OS5 |
| S25 | Mật độ shot theo loại cảnh | L12 `lint.mjs:10` | Trái với video: 14–18 shot chạy tốt | Không bao giờ kích hoạt | L bỏ |
| S26 | STALE | `run-v11.mjs` | Có ích khi đầu vào đổi thật | Sửa một câu cho có để hết STALE | K chỉ băm các ô được đọc |
| S27 | Thẻ kiến thức | `knowledge/cards`, `knowledge.mjs` | Không thử riêng trên video | Thẻ làm nhục chỉ nạp 1 lần trong 349 đoạn | S giữ nội dung, sửa cách nạp |
| S28 | Kiểm ngữ nghĩa | SEM-* `semcheck.mjs` | Lịch sử báo sai | Chỉ báo cáo | H công cụ tùy chọn |

### B2. Giới hạn diễn xuất đang bị chặn bằng lỗi

Không giới hạn nào dưới đây có bằng chứng video. Tất cả trong `S/src/performance.mjs`, trừ khi ghi khác.

| Giới hạn | Dòng | Hệ quả |
|---|---|---|
| Không được nêu cảm xúc mà thiếu bộ phận cơ thể | 422, 52–58 | Lỗi, phải viết lại |
| Phản ứng đầu ≤ 14 từ; nguyên nhân và phần sau ≤ 12; tối đa 2 dấu | 428 | Lỗi |
| Tối đa 2 chữ nhấn, khoảng 14 từ chỉ giọng | 458 | Lỗi |
| Chỗ đổi giọng ≤ 10 từ, chỉ một chỗ | 450–453 | Lỗi |
| Nhịp, âm lượng, kiểm soát, hơi, kết câu, cao độ chọn từ danh sách | 36–46, 441–449 | Lỗi |
| Một mục diễn mỗi người mỗi shot | 416 | Lỗi |
| Cảm xúc không được nhảy quá 2 bậc | 313 | Lỗi |
| Hai chuyển cảm xúc của một người trong một shot | `perfcheck.mjs:523` | Chặn |
| Nhịp giữ ≥ 2 giây; shot hành động ≥ 2 giây | `rhythm.mjs:90`, `lint.mjs:85` | Lỗi |

### B3. Những ô phải điền nhưng không đến prompt

`S/src/performance.mjs:476-512`:

- Không bao giờ in: `mask`, `hold_s`, `end`, ẩn ý của câu (`subtext`).
- Bị bỏ khi dài: nguyên nhân (`perceives`) trên 6 từ, phần sau (`then`) trên 8 từ. Không có cảnh báo.
- Nhịp và âm lượng so với mức chung của pipeline, nên mức nền của nhân vật bị in lại ở mọi câu.

| Phim | Mục diễn có nguyên nhân bị bỏ | Ẩn ý câu thoại đã viết, không in |
|---|---|---|
| the-empty-chair | 242 / 553 | 100 |
| the-dropped-pen | 124 / 771 | 72 |
| the-house-i-built-for-her (một phần) | 14 / 60 | 6 |
| the-house-i-gave-you-p2 | 68 / 224 | 22 |

### B4. Các ca form đẩy AI đến dữ liệu sai sự thật

1. **Nước mắt ghi là "calm".** Map của Writer có câu "Don't play: … rushing the tears". Validator đọc thành cấm nhóm đau buồn, nên cảnh khóc phải ghi "calm" mới qua. Nguồn: `W/docs/ACTING_V2_IMPLEMENTATION_REPORT.md` §5. Đã sửa ca này.
2. **Sửa chữ cho hết STALE.** 18/55 lần viết lại chỉ đổi đúng một ô. Cùng nguồn §7.2.
3. **Bịa dấu che giấu.** 55/128 mục diễn theo cảnh ghi "không giấu gì" nhưng vẫn phải điền dấu lộ ra.
4. **Suy diễn mang nhãn VERIFIED.** Nhịp nói "slow and unhurried" của Loretta mang nhãn VERIFIED, nhưng câu trích dẫn không nói gì về tốc độ. Mục `regulation` của bà lấy ý đồ của một cảnh làm tính cách cả phim.

---

## C. Đo độ đồng nhất của giọng (S, `shots.json`)

| Phim | Câu có chỉ giọng | Nhỏ hoặc thì thầm | Bình thường | To hoặc hét | Hơi thở "steady" |
|---|---|---|---|---|---|
| the-empty-chair | 237 | 147 (62%) | 68 | 22 (9%) | 200 (84%) |
| the-dropped-pen | 328 | 228 (70%) | 69 | 31 (9%) | 293 (89%) |
| the-house-i-built-for-her (một phần) | 48 | 12 (25%) | 26 | 10 (21%) | 44 (92%) |
| the-house-i-gave-you-p2 (Acting V2) | 266 | 128 (48%) | 75 | 63 (24%) | 235 (88%) |

Acting V2 đã tăng câu nói to từ 9% lên 24%, nhưng mỗi nhân vật vẫn có một dấu giọng lặp lại. Vivian mang chữ "low" ở khoảng 62/63 câu. Damon "quick, raised" ở 37/66 câu. Loretta "slow, low" ở 11/14 câu.

Che giấu cảm xúc (`mask` là "hides" hoặc "partial"): 74%, 76%, 75%, 71% số mục diễn, theo thứ tự bảng trên.

---

## D. Vị trí và hướng nhìn

### D1. Lỗi vị trí thấy trên video

Nguồn: khung hình 1 giây/ảnh của video cũ ("xem"), hoặc hồ sơ trong repo ("hồ sơ"). Ba phim gần nhất không có video trong repo.

| Clip, giây | Lỗi | Prompt có nói không | Kết luận |
|---|---|---|---|
| hero-name EP01-S1-B, 0–2 (xem) | Máy sai phía; Richard và Grace đứng dưới đất | Có, rõ | Model không theo |
| hero-name EP01-S2-B, 0–4 (xem) | Lan can nằm trước Martha, tòa án sau lưng | Không nói phía máy | Prompt thiếu |
| hero-name EP01-S2-B, 13–15 (xem) | Samuel dưới đất thay vì bậc 3 | Chỉ nói ở Opening state | Prompt thiếu, cộng model |
| hero-name EP01-S2-B, 15–19 (xem) | Như trên | Không nói ở dòng shot | Lẫn. Sau khi thêm câu ghi bậc vẫn sai |
| hero-name EP02-S1-C, 3–12 (xem) | Hai Richard | Prompt tự mâu thuẫn về lưng và vai | Prompt sai |
| hero-name EP01-S2-B shot 2, bản cũ (hồ sơ) | Grace ở bên trái khung | Ghi "frame right" | Model không theo; lần render sau đúng |
| Lô 1, video 4, EP02-S1-A, shot 15 (xem) | Nicole và Adrian đổi bên | Không nói bên; máy vượt trục | Prompt thiếu |
| EP02-S1-B sang S1-C (xem) | Nicole bình thản ngay sau cái tát, Joanne mất khỏi khung | Shot đầu không nhắc | Phần lớn do prompt |
| Lô 1, video 6 (hồ sơ) | Joanne đứng sau Brianna ở micro | Có, "beside the arch" | Model không theo |

Trong 9 lỗi: 3 do model, 6 do prompt thiếu, sai hoặc chưa đủ. Mẫu nhỏ, phần lớn một lần render.

Một ca giữ đúng: the-thiefs-daughter EP10-S2-A ghi rõ hai người ở bên trái và bên phải khung, và video giữ được (giây 16–23). Đây là một clip, không phải chứng minh.

### D2. Đo trên 267 prompt, 1.826 shot của ba phim gần nhất

| Số đo | Kết quả | Giới hạn khi đọc |
|---|---|---|
| Người có mặt đầu clip được ghi hướng người | 79 / 1.157 (6,8%) | Trống nghĩa là không nói, không phải sai |
| Clip mở đầu có từ hai người ở cùng một chỗ mà không rõ ai đứng thế nào so với ai | 98 / 221 (44%) | Dò bằng mẫu chữ; có thể nói ở shot sau |
| Prompt không có chữ trái hoặc phải nào | 192 / 267 (72%) | Một số không cần |
| Shot nhiều người được in bên trái, bên phải | 82 / 392 (21%) | Thêm 78 shot có "foreground" |
| Cắt qua lại hai mặt cận từ cùng một chỗ máy | 47 / 218 | Chấp nhận được nếu hai người đứng xa |
| Cặp shot liền nhau vượt trục 180° | 55 / 469 | 48 ở the-dropped-pen; có thể cố ý |
| Ranh giới clip có trạng thái sổ lệch không giải thích được | 0 / 175 | Dữ liệu kế thừa đúng |

### D3. Compiler viết sai hoặc mâu thuẫn

| Prompt | Câu in ra | Vấn đề |
|---|---|---|
| the-house-i-gave-you-p2 EP04-S2-C, shot 6 | "The waiver stays in Vivian's hand." | Ngay sau "Damon slaps the waiver out of her hand" |
| cùng phim, EP15-S3 | "sits at the office door at the end of the corridor, behind the walnut desk inside her office" | Hai chỗ trong một câu |
| cùng phim, EP15-S1-A, shot 1 | "behind Damon, looking down at the driveway facing the front steps" | Tên chỗ máy trùng tên chỗ đứng |
| cùng phim, EP01-S2-B, shot 6–7 | Loretta quay ra khách, mặt hướng máy, khách ở sau lưng | Dàn cảnh không làm được |
| the-dropped-pen, EP03-S1-A, shot 2–4 | Hai người phụ nữ đối diện đều được quay từ "the doorway from the main hall" | Một chỗ máy cho hai mặt đối diện |

### D4. Vị trí trong mã

- Hợp đồng cấm ghi "quay mặt về một người": `contract.mjs:296` (CS3).
- Người viết shot bị dặn không ghi trái phải khi hai người ở hai chỗ khác nhau, và không nhắc lại vị trí vì mã sẽ in: `shots.mjs:312`, `:368`.
- Mã chỉ in trái phải khi mỗi người đứng một mình ở chỗ của mình và không ai ở tiền cảnh: `camera.mjs:170-178`.
- Câu "Now:" báo chỗ dừng sau khi di chuyển bị tắt ở các phim dùng prompt gọn: `compile.mjs:901`.

---

## E. Chi phí và thời gian

### E1. Cách đo

- **Writer:** `tools/cost_report.py`, đọc log từng lượt gọi.
- **Seedance:** script riêng, cộng token từ bản ghi phiên làm việc, gồm agent con. Đơn giá niêm yết: đầu vào 4, đọc cache 0,2, ghi cache 5 hoặc 8, đầu ra 20 USD mỗi triệu token.
- Mọi số USD là giá API quy đổi, **không phải tiền thực trả**. Bản ghi phiên Seedance có thể chứa việc khác ngoài phim; r041 là phim dở dang và có lẫn thử nghiệm.

### E2. Writer

| Lượt | USD | Lượt gọi | Phút mô hình | Token đầu ra | Context lớn nhất |
|---|---|---|---|---|---|
| r037 | 66,05 | 28 | 128,7 | 898k | 610k |
| r038 | 75,71 | 43 | 151,1 | 1.009k | 609k |
| r039 | 39,84 | 28 | 95,2 | 646k | 468k |
| r040 | 36,39 | 31 | 94,7 | 644k | 391k |
| r042 | 66,37 | 42 | 133,4 | 925k | 646k |
| r044 | 30,85 | 31 | 80,5 | 541k | 356k |

| Phần việc, USD | r040 | r042 | r044 |
|---|---|---|---|
| Thiết kế và chia tập | 5,96 | 7,61 | 5,85 |
| Viết, gồm sửa Map | 9,40 | 12,72 | 7,20 |
| Kiểm và sửa thiết kế | 9,53 | 27,39 | 7,16 |
| Kiểm và sửa kịch bản | 9,88 | 16,39 | 8,99 |
| **Kiểm và sửa, tỉ lệ** | **53%** | **66%** | **52%** |

**r044 theo bước:**

| Bước | USD | Phút mô hình | Token đầu ra |
|---|---|---|---|
| Nạp IDEA | 0,71 | 1,8 | 12k |
| Thiết kế | 4,12 | 19,6 | 117k |
| Chia tập | 1,73 | 3,1 | 23k |
| Kiểm thiết kế | 3,34 | 8,1 | 54k |
| Sửa thiết kế | 2,74 | 5,7 | 42k |
| Kiểm lại thiết kế | 1,08 | 2,1 | 15k |
| Viết 15 tập | 5,68 | 16,3 | 111k |
| Sửa Map | 1,52 | 3,3 | 22k |
| Đọc như người xem lần đầu | 0,91 | 2,5 | 15k |
| QC kịch bản chính | 4,47 | 12,3 | 88k |
| Sửa kịch bản | 2,59 | 2,4 | 18k |
| Kiểm lại kịch bản | 1,02 | 2,1 | 15k |
| Báo cáo | 0,94 | 1,2 | 8k |

Các lượt chỉ để nạp tài liệu (`.load`) cộng lại $7,45. Số byte đọc vào: hồ sơ truyện 962 KB, DNA và chuẩn QC 826 KB, quy tắc workflow 401 KB, báo cáo QC 233 KB, kịch bản 122 KB, Map 37 KB.

### E3. Seedance, từ kịch bản đến prompt

| Phim | USD | Agent con | Lượt API | Token đầu ra | Lượt chạy có lỗi / tổng |
|---|---|---|---|---|---|
| r038 | ~249 | 30 | 2.830 | 3,89M | 201 / 494 |
| r040 | ~265 | 23 | 3.049 | 4,05M | 125 / 284 |
| r041 (dở dang, lẫn việc khác) | ~105 | 16 | 1.315 | 1,55M | 39 / 121 |
| r042 | ~168 | 21 | 2.024 | 2,61M | 342 / 393 |
| r044 | ~142 | 24 | 1.816 | 2,24M | 262 / 793 |

Mỗi phim gặp 45–77 mã lỗi khác nhau. STALE xuất hiện 107–124 lần ở r038, r040, r044. Nhiều lỗi là lỗi điền form: "duration_s must equal", "see: 1-6 words", "power: above|level|below".

### E4. Dữ liệu trung gian, phim the-house-i-gave-you-p2

| Lớp | Kích thước |
|---|---|
| Prompt cuối (95 đoạn, ghép thành 78 clip) | 405 KB |
| Hợp đồng cảnh | 391 KB |
| Nhịp | 668 KB |
| Shot | 966 KB |
| Bản dựng trung gian của compiler | 2,67 MB |
| Bản giao việc sinh cho AI | 6,09 MB |

Bản giao việc bước shot của EP01-S2-B dài 43,5 KB để ra prompt 6,2 KB. 47,6% là phần diễn xuất và giọng, gồm cả hồ sơ đầy đủ của Damon và Sienna, hai người không có trong clip.

Cơ cấu chữ của prompt cuối: khai báo ảnh 17,9%, hành động 11,5%, khung hình 9,8%, thoại và chỉ giọng 8,5%, dòng Throughout 8,0%, máy quay 7,1%, diễn xuất trong shot 7,1%, câu tóm tắt 5,4%, dòng Performance 5,2%; còn lại là phần khác.

### E5. Không có dữ liệu

- Tiền và thời gian render thật.
- Số lần render lại của ba phim gần nhất. Chỉ có sổ của the-thiefs-daughter: 116 clip, 58 đã khóa, 9 được duyệt render lại, 49 chưa render.
- Thời gian sửa tay của Owner.
- Độ dài video thật so với ước lượng 90/200 từ mỗi phút.

---

## F. Phạm vi và cách làm

- Chỉ đọc. Không chạy pipeline, không render, không sửa file có sẵn.
- Ba lượt đọc độc lập cho quy tắc Writer, quy tắc Seedance và lỗi vị trí. Người viết báo cáo đã kiểm lại các kết luận chính trên file gốc: lỗi L11, điều kiện nạp thẻ làm nhục, số liệu giọng, chi phí theo bước, ca R17, các câu miệt thị của r044, mục diễn "không giấu gì".
- Đánh giá lời thoại và giá trị Map là phán đoán của một người đọc, không phải khán giả.
- Writer: đọc trọn r044, r042, r041 và tập 1–11 của r040.
