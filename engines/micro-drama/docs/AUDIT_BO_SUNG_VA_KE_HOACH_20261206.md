# Audit bổ sung và kế hoạch triển khai thống nhất — 06/12/2026

Bổ sung cho `docs/AUDIT_TONG_THE_PIPELINE_20261206.md` (gọi tắt: "báo cáo trước"). Tài liệu này chỉ ghi phát hiện mới và những chỗ đổi so với phương án trước.

Handoff đã đọc: `incoming_dna\DNA moi\HANDOFF_GEPA_STUDIO_LO_TRINH_AUDIT_PIPELINE_IDEA_QC.md`.

Giai đoạn này chỉ audit. Chưa sửa code, chưa chạy phim, chưa merge.

Mức tin cậy ghi ở từng mục:
- **[xác minh]**: có bằng chứng trong mã, đầu ra hoặc log.
- **[giả thuyết]**: cần thử.
- **[chưa đủ dữ liệu]**: chưa đủ để kết luận.

---

## 1. Phát hiện bổ sung

### B1. Chọn DNA và thẩm quyền: vì sao DNA đồng chi phối bị thu thành công cụ của DNA chính

Handoff mới coi đây là giả thuyết. Mã, thẻ bước và đầu ra **ủng hộ giả thuyết đó**, qua năm kênh.

**1. Luật chọn DNA chính nghiêng về Bất công [xác minh]**
- Thẻ 00 mục 2 phân định khi hai DNA cùng đủ tư cách: "chọn DNA mang lời hứa của hook và kết làm chính".
- Hook micro drama gần như luôn là một bất công. r037 chọn BCQB vì hook và câu cuối của IDEA (`00-intake.md`).
- Phần giữa IDEA (3/5 đoạn: hệ thống, kiến thiết, cạn kiệt) và chính tên phim "The Frozen Empire" không được tính trọng số.

**2. Phép tự kiểm xương sống chỉ hỏi một chiều và mâu thuẫn với định nghĩa đồng chi phối [xác minh]**
- Thẻ 01 hỏi: "bỏ phần của các DNA khác ra, xương sống có còn đứng… không".
- Định nghĩa vai trò (`WORKFLOW.md` §1b, thẻ 00) lại nói đồng chi phối là DNA mà khi bỏ đi thì lời hứa đổi.
- Thiết kế r037 đạt phép tự kiểm bằng chính điều làm mất vai trò đồng chi phối. `01-story-design.md`, mục "Phối hợp":
  - "Bỏ phần HE_THONG và SINH_TON ra, xương sống vẫn đứng như một truyện bất công – quả báo"
  - "Ledger và nhiệt là phương tiện của cú lật BQ"

**3. Câu chữ của luật đặt đồng chi phối dưới DNA chính [xác minh]**
- §1b ghi đồng chi phối "thực hiện qua và cạnh xương sống đó".
- Thẻ 01 ghi "cao trào của nó phục vụ hoặc nằm cạnh cao trào chính, không thay nó".
- Thẻ 02 ghi ngân sách "bắt đầu từ xương sống của DNA chính… cụm của DNA khác không lấy chỗ của xương sống".
- Hệ quả trong r037:
  - K10 (cao trào BQ) nhận 6,2 phút; K8 ("biggest restoration") chỉ 3,0 phút; K6 nhà kính 1,8 phút kèm ghi chú "must not stretch".
  - K1–K3 (hook BQ) chiếm 6,6 phút trước khi hệ thống xuất hiện ở Ep7. Đây là nguyên nhân của biểu hiện "hệ thống xuất hiện muộn" mà handoff nêu.

**4. QC chỉ kiểm sự có mặt của DNA đồng chi phối [xác minh]**
- GENERAL_QC §0 chỉ phạt một chiều: DNA khác "chiếm các vị trí" của xương sống.
- Lớp 2 của HE_THONG và SINH_TON trong `qc/script-qc.md` chấm C1–C3 là `đủ` bằng cách liệt kê chức năng ("Định giá… cấp quyền… District").
- Không câu nào hỏi lời hứa riêng của DNA đó có được trả bằng cảm xúc của chính nó không. Với HE_THONG A3/A9 đó là "kinh ngạc, thỏa mãn".

**5. Điểm tổng của phim là điểm của chuẩn BCQB [xác minh]**
- Thang 100 điểm thuộc `MICRO_DRAMA_QC_STANDARD_V1.4`, chuẩn lớp 2 riêng của BCQB.
- Các DNA khác không có chuẩn lớp 2 (quyết định 05/12).
- Vì vậy "QC 85/100" thực chất là điểm Bất công, nhưng được đọc như điểm của cả phim (REPORT, handoff mục B.II).

**Ảnh hưởng:** đây là nguyên nhân chính của biểu hiện "Sinh tồn chỉ tạo sức ép, Hệ thống chỉ là phương tiện đảo ngược, cao trào dồn vào Bất công". Nó cũng giải thích một phần vấn đề V1 của báo cáo trước (thiếu quy mô thành quả).

**Không phải nguyên nhân [xác minh]:** cách truyền DNA bổ trợ tới người viết hoạt động đúng. Lời giao việc của lô Ep16–20 có trích nguyên văn XUYEN_KHONG theo cột `DNA (mục)`. Xuyên không mỏng là do vai trò bổ trợ và lựa chọn của thiết kế, không phải do đường nạp.

### B2. Phạm vi Bất công – Quả báo (F01)

**Trong DNA (báo riêng cho Owner, không sửa) [xác minh]**
- `BATCONG_QUABAO_DNA_V1.2.md` dòng 37, Tầng 1: "BẮT BUỘC TUÂN THỦ. Mọi kịch bản Micro Drama đều phải vận hành dựa trên các đòn bẩy này."
- Câu này phát biểu phạm vi toàn ngành, không giới hạn trong thể loại.
- Pipeline hiện chỉ nạp BCQB khi được chọn, nên câu không tự lan. Nhưng khi BCQB là DNA chính trong phim lai, câu này hợp thức hóa việc đặt mọi DNA khác dưới năm cơ chế của BCQB.
- Owner cần quyết cách đọc: "mọi kịch bản *thuộc thể loại này*". Pipeline không được tự phủ định câu này.

**Trong pipeline: lớp 1 "trung tính" mang khung đối đầu của BCQB [xác minh]**
- Nguồn gốc: `GENERAL_QC.md` dòng 5 tự ghi lấy từ "chuẩn QC dự án bản 09/11/2026", tức chuẩn QC của BCQB.
- Ở lớp chung (áp mọi thể loại) có:
  - §1b "Cú đảo chiều" với cột "Bên mất thế: chống đỡ → mất thế → mất gì → hậu quả".
  - G3 "lực cản".
  - §3 điều kiện chặn 2 "lực cản thua liên tục".
  - Thẻ 01 mục 3 (lực cản), mục 5 (chuỗi lượt đối đầu), mục 7 ("bên nào thắng nhờ gì → ai phán").
- HE_THONG dòng 250 nói ngược lại: trong không đối đầu, kinh ngạc, niềm vui, công nhận… "có thể mang giá trị tương đương. Không ép sỉ nhục, vật chứng, người hùa hoặc đảo chiều xã hội."
- `dna.py lint-shared` chỉ chặn *từ ngữ* của thể loại, không chặn *khung cấu trúc*. Câu vá "bên mất thế là lực cản mà DNA định nghĩa" vẫn giữ khung đối đầu.

**Ảnh hưởng [giả thuyết, có căn cứ r037]:** phần thưởng không đối đầu (kiến thiết, khám phá, kinh ngạc) không có chỗ trong các bảng bắt buộc. Thiết kế và QC vì thế dồn sức vào các cuộc đối đầu, và hai mươi phút giữa phim bị đo bằng "ai thắng ai".

### B3. Thiết kế cơ chế đặc biệt: cấu phần P2 có đủ, khoảng trống nằm ở cách đánh giá

**Đã có và hoạt động [xác minh trên r037, p4-t2, p5-t6, p5-t7]**
- Khung `mechanics.md` gồm Rules, Form/manifestation, Capabilities, Roadmap, State, Exploitation map.
- Adapter mục C (ví dụ DI_NANG mục 6) trỏ đúng mục DNA cho từng phần.
- Biến hình, cấp độ, nhiều cơ chế (p4-t2 có M1–M3) đều thiết kế được.
- **Không cần xây lại.**

**Khoảng trống thật [xác minh]**
1. **Bản đồ khai thác không phân biệt "ý tưởng khai thác" với "một lượt của cùng vòng lặp".**
   - r037 có X3, X5, X7, X9, X11, X16 cùng vòng: chẩn đoán → phế liệu → khôi phục.
   - Cột "New vs earlier uses" vẫn ghi được một khác biệt bề mặt cho từng dòng, nên 17 dòng trông như 17 ý tưởng.
2. **Thành quả không được theo dõi như tài sản được dùng tiếp.**
   - Bảng `State` ghi trạng thái nhưng không hỏi thành quả đã có được khai thác về sau không.
   - Xe cứu hỏa và nhà kính gần như biến mất sau tập của chúng. Kết phim gói sáu công trình trong một dòng `ON SCREEN`.
3. **Giới hạn chỉ được xét từng cái một** (đã nêu ở V3 của báo cáo trước).
   - Thẻ 01 mục 2b chỉ đòi mỗi giới hạn có nhãn `purpose:`.
   - Không ai hỏi *tổng* hệ giới hạn có làm mất chức năng mà IDEA và DNA hứa không.
   - r037 có cả giới hạn đạo đức tự đặt ("never uses the Ledger to hurt anyone").

### B4. Logic: lỗi nằm ngay trong tài liệu thiết kế, và không ai kiểm điều đó

**Quy luật nhiệt độ [xác minh]**
- `mechanics.md` M2: "falling two to three degrees a day". Bảng số của chính nó:

  | Mốc | Nhiệt độ | Tốc độ giảm |
  |---|---|---|
  | Ngày 1 → Ngày 2 | −18 → −31 | 13 độ trong 1 ngày |
  | Ngày 14 → Ngày 15 | −52 → −58 | 6 độ/ngày |
  | Ngày 16 → Ngày 40 | −62 → −74 | 0,5 độ/ngày |

- Kịch bản theo đúng bảng, nên G8 (so trang với hồ sơ) thấy khớp.
- Design-check O9 chỉ bắt chỗ trang lệch bảng (−38 ở Ngày 3), không bắt bảng lệch luật.

**Các mục "cần kiểm chứng" trong handoff**

| Mục | Kết quả | Nguồn gốc |
|---|---|---|
| Zoe 7 tuổi, nhưng "nine years ago" Marcus mất "the health plan that would have paid for Zoe's asthma specialist" | **Mâu thuẫn [xác minh].** Lên trang ở Ep5 "I lost her doctor for you." và Ep16. Lọt cả 4 báo cáo QC | `characters.md` dòng 13 |
| Cứu Zoe khẩn cấp | **Lỗ động cơ [xác minh].** Ep20 kết với "Zoe's full inhaler is in his bag, six blocks from her lungs", nhưng Marcus làm xong việc trục xuất trước. Bản sửa R1 chỉ thêm Rosa đưa Zoe tới, không xử lý câu hỏi vì sao anh chưa đi | Thiết kế K10–K11 |
| Preston: ngoài trời từ Ngày 16 đến Ngày 40, "fingertips black", vẫn kéo xe trượt sáu dãy nhà ở −74°F | **Trái quy luật Exposure của M2 [xác minh].** Không có trên trang nơi hắn sống 24 ngày | Thiết kế K11 (bản sửa O6) |
| Hệ thống khi Marcus vắng mặt | **Không mâu thuẫn [xác minh].** Ep18: nhà máy "resumes when force leaves" (M1.K6); nhiệt đã định tuyến từ Ep14 (M1.K7) | — |
| Rosa dùng xe cứu hỏa | **Không trái luật [xác minh].** Rosa có quyền từ Ep9 (M1.K5 "Doors and functions open"). Việc ai quyết định đưa Zoe đi không có trên trang | — |
| Nguồn dinh dưỡng | **[chưa đủ dữ liệu]** để kết luận là lỗi | — |

**Nguyên nhân gốc chung [xác minh]**
- Không bước nào kiểm *tính tự nhất quán của chính tài liệu thiết kế*: luật ↔ bảng số ↔ hồ sơ ↔ dòng thời gian.
  - `mechanics.py lint` chỉ kiểm cấu trúc.
  - Bước 3 kiểm thiết kế có thực hiện lời hứa không.
  - G8 ở bước 7 so trang với hồ sơ, coi hồ sơ là đúng.
- Cùng một con số được phát biểu hai lần (một tốc độ và một bảng giá trị), nên có thể lệch nhau mà không ai thấy.

### B5. Đo Performance Map: các con số khác nhau vì đếm khác thứ

Đo lại r037 bằng nhiều cách [xác minh]:

| Cách đo | Map | Kịch bản | Tỉ lệ |
|---|---|---|---|
| `wc` file xuất Map (có phụ lục "Sources referenced" 2.034 từ) / file xuất kịch bản | 9.353 | 8.058 | 116% (gần số 121% của ChatGPT) |
| `perfmap.py report`, toàn bộ Map / các tập | 7.417 | 7.913 | 94% |
| `perfmap.py report`, bỏ dòng Basis | 5.818 | 7.913 | 74% |
| Chỉ phần ý nghĩa diễn xuất (Meaning + Don't play) | khoảng 2.240 | 7.709 | khoảng 29% |

Phân rã nội dung Map [xác minh]:
- Meaning 23%, EXIT 15%, Basis 14%, PURPOSE 13%, Don't play 6%, POWER 6%.
- Dòng tác nhân trích lại kịch bản và các mục `No map` khoảng 21%.

**Nguyên nhân phình:**
- Khung trường bắt buộc (PURPOSE, POWER, EXIT, Basis, dòng tác nhân) chiếm khoảng 70%.
- Phụ lục xuất chép lại thiết kế và hồ sơ.
- Không phải do phần ý nghĩa diễn xuất dài.

### B6. Chi phí trong log khác tiền thực trả

[xác minh] Runner chạy bằng đăng ký claude.ai (ghi nhớ dự án; lệnh `claude` headless). Số `total_cost_usd` là giá API quy đổi, và còn bị cộng trùng ở các phiên `--resume`.

- **Số thực trả:** thuộc gói đăng ký. Pipeline không đo được số này.
- **Số nên báo:** "chi phí API quy đổi" tính đúng theo từng lượt, khoảng $66 ở r037. Số này dùng để so sánh giữa các phim, không phải hóa đơn.

### B7. Đối chiếu các vấn đề trong handoff với báo cáo trước

| Handoff | Báo cáo trước | Bổ sung lần này |
|---|---|---|
| III.1 Mất cân bằng đa DNA | Chưa có | B1, B2 |
| III.2 Chiều sâu sáng tạo | V1, V3 | B3 (vòng lặp và thành quả); "hệ thống xuất hiện muộn" giải thích ở B1 kênh 3; "twist dễ đoán": xem dưới |
| III.3 Logic | V5 | B4 (lỗi trong thiết kế, quy luật nhiệt độ, 3 lỗi mới xác minh) |
| III.4 QC thiên tuân thủ | V6 | B1 kênh 4–5 (đồng chi phối chỉ chấm sự có mặt; điểm BCQB thành điểm phim) |
| III.5 Map dài | V7 | B5 (phương pháp đo, nguyên nhân là khung trường); bỏ đề xuất trần chữ |
| III.6 Làm mềm diễn xuất | V2 | Đổi cách sửa: cân bằng, không cường điệu (mục 2) |
| III.7 Context, chi phí | V8 | B6; thống nhất phương pháp đo (mục 3) |
| F01 Phạm vi Bất công | Chưa có | B2 |
| F02 Nhầm nguồn giá trị, F03 Ép trình tự | V4 đã chọn đường `DNA-USE`/bind, không checklist | Giữ |

**Twist dễ đoán [xác minh một phần].**
- Cú lộ 11 thùng dầu ở Ep18 người xem đã biết từ Ep9 (cố ý, theo bất đối xứng nhận thức của BCQB).
- Lớp 1 chỉ hỏi twist "có công bằng không" (G4), không hỏi "có bất ngờ với người xem không".
- Đây là khoảng trống của câu hỏi, không cần tiêu chí mới (xem mục 2, thay đổi G4).

---

## 2. Thay đổi so với phương án trước

| Phương án trước | Thay đổi |
|---|---|
| V7: đổi ngưỡng Map thành lỗi lint có ngoại lệ | **Bỏ trần chữ.** Thay bằng sửa khung trường. Xem mục 3, nhóm C |
| V1/V3: "cao trào lớn hơn hoặc khác về chất"; "≥1 nấc phát triển mỗi cụm"; "nhân vật chính chủ động thắng" | **Bỏ.** Chỉ còn một câu hỏi: phần trả ở mỗi vị trí có tương xứng với điều IDEA và chức năng DNA hứa *tại vị trí đó* không. Không quota nấc, không hình thức thắng cố định |
| V2: chống tiết chế | **Đổi thành hai chiều.** Lỗi là *lệch cường độ* so với điều tình huống, nhân vật và DNA đòi, thấp hơn hoặc cao hơn đều tính. `Don't play` không được phủ định cảm xúc mà DNA đòi ở điểm trả, và cũng không được dùng để thêm cường độ không có căn cứ |
| V5: tách người kiểm logic và người kiểm sức hút | **Hạ thành thí nghiệm có mục tiêu** (mục 4, T4), kiểm riêng lỗi nằm giữa hai phạm vi. Trước đó thử phương án nhẹ hơn: giảm tải cho người kiểm duy nhất |
| V8: lô viết 7 tập | **Bỏ.** Giữ 5 tập cho tới khi có số đo chất lượng và chi phí (T6) |
| V8: cách tính chi phí | Thành phương pháp đo thống nhất (mục 3, nhóm E) |
| §3 báo riêng DNA | Thành **nhiệm vụ chuẩn hóa gói DNA riêng** (mục 3, nhóm A) |
| Kiểm nghiệm cuối: chạy lại IDEA r037 | **Bỏ.** Dùng r037 và các lượt chạy cũ làm dữ liệu kiểm thử có mục tiêu. End-to-end bằng IDEA mới thuộc giai đoạn 6 của lộ trình Owner |

---

## 3. Kế hoạch triển khai thống nhất

Nguyên tắc chung:
- Không thêm bước, file vận hành hay vòng QC.
- Mỗi nguyên tắc chỉ ở một nơi; thẻ bước trỏ tới đó.
- Thay thế quy tắc cũ ngay trong lần sửa đó, không để hai bản song song.

### A. Chuẩn hóa gói 6 DNA (nhiệm vụ riêng, chạy song song với B–E, làm trước F)

| Việc | Cách làm |
|---|---|
| Nền | Bản đồng bộ đang nối trong `genres/` (đã duyệt có điều kiện 05/12) |
| Nội dung thêm | Chỉ phần Visual đã duyệt, cắt nguyên văn từ `incoming_dna\DNA moi\`, đặt ở **cuối** mỗi DNA (trước dòng KẾT THÚC nếu có), có tiền tố mã riêng (ví dụ `VS.1`). Không đánh số lại, giữ C1–C3, R1–R8, I.4 |
| Phần cần Owner quyết | Chỉ các chỗ ngoài Visual mà bản mới đổi: STTT §0.1–0.2 và X.2, TS (xóa I.4), dòng trạng thái và phiên bản. Mặc định đề xuất: giữ bản nền, chỉ thêm Visual. Câu "mọi kịch bản" ở BCQB dòng 37 (B2) cũng thuộc nhóm này |
| Phiên bản | Bản ghép mang hậu tố mới (ví dụ V1.2-VS), để không trùng tên với hai nội dung khác nhau |
| Evidence | Lưu để truy xuất, không nạp vào pipeline |
| Kiểm trước tích hợp | (1) diff byte so với bản nền: chỉ có phần thêm; (2) sinh lại chỉ mục bằng `dna.py index`, 0 lỗi; (3) `dna.py resolve` mã 0 cho cả 6; (4) mọi mã mà manifest (`bind_always`, `identity`, `tier_summary`, `mechanics_sections`) và adapter trỏ tới vẫn tồn tại và giữ nghĩa; (5) `lint-use` trên `DNA-USE` của r037, p4-*, p5-* vẫn sạch; (6) toàn bộ test |
| Người kiểm | Agent độc lập đối chiếu nội dung Visual giữa bản ghép và bản nguồn (theo lệ duyệt adapter) |

### B. DNA routing và thẩm quyền (B1, B2)

| Thành phần | Giữ / sửa / thay / hợp nhất / bỏ |
|---|---|
| Phép thử bản sắc từ DNA, phép bỏ hẳn, dừng khi thể loại chưa có DNA | **Giữ** |
| Thẻ 00, luật phân định DNA chính ("lời hứa của hook và kết") | **Thay** bằng: DNA chính là DNA mang nguồn kỳ vọng lớn nhất *xuyên suốt* phim (hook, phần giữa, kết), xét theo phép thử của chính các DNA. Hook bất công không tự quyết |
| Khái niệm "xương sống" (§1b, thẻ 01, 02, GENERAL_QC §0) | **Thay** bằng **bản đồ lời hứa theo vai trò**. Mỗi DNA chính hoặc đồng chi phối có lời hứa riêng: kỳ vọng nó tạo, khoản trả của nó, vị trí trả. Vai trò quyết *thứ tự ưu tiên khi tranh chỗ*, không quyết DNA nào được có cao trào. Đồng chi phối được có cao trào hoặc khoản trả của riêng nó khi IDEA hứa; một sự kiện có thể trả cho nhiều DNA |
| Phép tự kiểm "bỏ DNA khác, xương sống còn đứng" | **Bỏ.** Thay bằng phép hai chiều: bỏ phần của mỗi DNA đồng chi phối thì lời hứa riêng của nó có mất không (phải mất); phần của DNA nào có chiếm chỗ lời hứa của DNA khác không |
| Thẻ 02, ngân sách "bắt đầu từ xương sống" | **Sửa:** lập chỗ theo các khoản trả mà IDEA hứa, của mọi DNA chính và đồng chi phối |
| QC lớp 2 của DNA đồng chi phối (bảng C1–C3 "đủ") | **Sửa** tiêu chí `đủ`: cốt lõi đủ khi khoản trả cảm xúc của chính DNA đó tới được người xem, không chỉ khi chức năng có mặt |
| Điểm 100 của chuẩn BCQB | **Giữ** làm điểm lớp 2 của BCQB. Báo cáo và REPORT ghi rõ là điểm của BCQB, không phải điểm phim (đổi nhãn, không đổi chuẩn) |
| Khung đối đầu ở lớp 1 (G3, §1b, §3 điều kiện 2, thẻ 01 mục 3, 5, 7) | **Sửa** thành điều kiện: áp khi lời hứa đi qua đối đầu. §1b đổi thành "khoản trả quyết định": cột "bên mất thế" chỉ dùng khi có bên đối lập; khoản trả không đối đầu được chấm bằng tác dụng mà DNA khai |
| Câu phạm vi "mọi kịch bản" của BCQB | **Báo Owner** (nhóm A), không vá bằng quy tắc pipeline |

### C. Giá trị, cường độ, cơ chế (V1, V2, V3, B3)

**Tiêu chí sức hút**

| Thành phần | Giữ / sửa / thay / hợp nhất / bỏ |
|---|---|
| Sổ tổn thất và mong chờ, cột `Mức trả` | **Sửa** định nghĩa: khoản trả nhỏ hơn điều IDEA hoặc DNA hứa *tại vị trí đó* là `một phần` |
| `lựa chọn sáng tạo` | **Sửa:** không dùng cho khoản trả mà IDEA hoặc cốt lõi DNA hứa. Ở đó chỉ hỏi đã trả tương xứng chưa |
| Vòng sửa "tối thiểu" (thẻ 04, 08) | **Sửa:** khi `Hụt: lời hứa`, được viết lại chuỗi cảnh của khoản trả (như thẻ 08 đã cho với lỗi cụm) |
| G4, twist | **Sửa** một câu: thêm "có bất ngờ với người xem không, khi lời hứa dựa vào bất ngờ". Bất đối xứng nhận thức có chủ đích vẫn hợp lệ |

**Cường độ diễn xuất**

| Thành phần | Giữ / sửa / thay / hợp nhất / bỏ |
|---|---|
| `PERFORMANCE_MAP.md` §1, ví dụ "Don't play… openly triumphant" | **Thay** ví dụ |
| `Don't play` | **Sửa** thành luật hai chiều (mục 2) |
| GENERAL_QC §1c | **Sửa:** thêm "lệch cường độ so với DNA ở điểm trả" |
| G6, nguy cơ phẳng | **Hợp nhất** với §1c: cùng là lỗi lệch cường độ |
| Thẻ 01, nhân vật | **Thêm một câu hỏi** vào phần tự kiểm có sẵn: tính cách nhân vật chính có cho cảm xúc trả thưởng mà DNA hứa tới được khán giả không (qua họ hoặc qua người chứng kiến)? |

**Cơ chế đặc biệt**

| Thành phần | Giữ / sửa / thay / hợp nhất / bỏ |
|---|---|
| Khung `mechanics.md`, adapter mục C | **Giữ** |
| Cột "New vs earlier uses" | **Sửa** tên và nghĩa: "Khác về loại, hay một lượt của cùng vòng". Người kiểm đọc số *ý tưởng*, không đếm số dòng |
| Bảng `State` | **Sửa** phạm vi: ghi cả thành quả đã có được dùng ở đâu về sau. Không thêm bảng |
| Giới hạn | **Thêm phép thử tổng** ở §2 của GENERAL_QC (thay câu kiểm từng giới hạn): tổng hệ giới hạn, kể cả giới hạn đạo đức tự đặt, có làm mất chức năng IDEA và DNA hứa không |
| Roadmap, biến hình, giao diện | **Giữ** là tùy chọn |

**Thời lượng**

| Thành phần | Giữ / sửa / thay / hợp nhất / bỏ |
|---|---|
| Thứ tự cắt (thẻ 08, STATUS §4) | **Sửa:** cắt giải thích → cầu nối → mô tả không mang khoản trả. Không cắt hình ảnh của khoản trả thuộc lời hứa |
| `estimate_runtime.py` | **Giữ** công thức. Chỉ đổi luật cắt, chưa có dữ liệu video để đổi thước đo |

### D. Logic và thiết kế tự nhất quán (V5, B4)

| Thành phần | Giữ / sửa / thay / hợp nhất / bỏ |
|---|---|
| Luật "một nguồn cho mỗi con số" (thẻ 01) | **Sửa:** một đại lượng phát biểu một lần, hoặc bằng luật hoặc bằng bảng giá trị. Có cả hai thì bảng phải suy ra được từ luật |
| Bước 3 | **Sửa** đọc mục 2: thêm việc kiểm tính tự nhất quán của thiết kế (luật ↔ bảng ↔ hồ sơ ↔ dòng thời gian, tuổi, khoảng thời gian). Đây là một câu của G8 ở cấp thiết kế, không phải bảng mới |
| `Facts to preserve` | **Hợp nhất:** dòng thời gian (ngày, tuổi, "N năm trước") và luật thế giới ảnh hưởng ai, lúc nào, nằm trong Facts. Không tạo file mới |
| Luật riêng cho nhiệt độ, lộ trình, tình tiết một phim | **Không thêm** |
| G8 văn xuôi dài ("ai đi lại, sống sót…") | **Thay** bằng câu ngắn trỏ vào Facts đã hợp nhất |

### E. QC, Map, đo lường, context (V6, V7, V8, B5, B6)

**Báo cáo QC**

| Thành phần | Giữ / sửa / thay / hợp nhất / bỏ |
|---|---|
| Thứ tự báo cáo | **Sửa:** `## Trải nghiệm người xem` đứng đầu, gồm 3–5 vấn đề theo tác động (cả sức hút và logic) |
| Các bảng | **Sửa:** chỉ ghi ngoại lệ |
| Lớp 2 của nhiều DNA | **Hợp nhất** thành một bảng DNA |
| Kiểm định dạng | **Thêm** quyền chạy `gate.py` chỉ đọc trên báo cáo nháp |
| Bảng phát hiện, khối Gate, `Hụt:`, `Tác dụng phụ:` | **Giữ** |

**Performance Map (không trần chữ)**

| Thành phần | Giữ / sửa / thay / hợp nhất / bỏ |
|---|---|
| `PURPOSE` | **Bỏ** trường riêng: chức năng cảnh đã có trên trang và trong bảng tập; ý nào cần thì đưa vào beat đầu |
| Dòng tác nhân | **Sửa:** trỏ ngắn, không chép câu thoại |
| `EXIT` | **Sửa:** chỉ ghi khi trạng thái cần mang sang mà trang không cho thấy |
| `POWER` | **Sửa:** chỉ ghi khi đổi |
| `Basis` | **Giữ** trong `performance/` để chống bịa động cơ; **bỏ** khỏi file xuất |
| Phụ lục "Sources referenced" của file xuất | **Bỏ** |
| `Meaning`, `HIDDEN FROM VIEWER`, `Don't play` (hai chiều), luật thời điểm | **Giữ** |
| Ranh giới với Visual | Map không mô tả sự kiện hay kết quả nhìn thấy; đó là việc của kịch bản và Visual |

**Đo lường thống nhất** (một định nghĩa, hai công cụ sẵn có)

| Đại lượng | Định nghĩa | Nguồn |
|---|---|---|
| Từ kịch bản | Chữ biểu diễn của `episodes/` (thoại, hành động), cùng bộ đếm với `estimate_runtime.py` | `perfmap.py report` |
| Map | Ba số trên cùng bộ đếm: (1) toàn bộ; (2) bỏ Basis; (3) phần ý nghĩa (Meaning + Don't play). Ghi kèm số cảnh có Map trên tổng số cảnh | `perfmap.py report` |
| Không dùng | `wc` trên file xuất | — |
| Chi phí | Chi phí API quy đổi từng lượt = chênh lệch số cộng dồn trong cùng phiên. Ghi rõ "quy đổi, không phải tiền thực trả" | `cost_report.py` |
| Token, context | Token theo loại (cache ghi, cache đọc, output, thinking); context đỉnh mỗi lượt; byte nạp theo nhóm (DNA, chuẩn, hồ sơ truyện, kịch bản, Map, output của chính phiên) | `cost_report.py` |

**Context** (rủi ro thấp, không đụng chiều sâu)

| Thành phần | Giữ / sửa / thay / hợp nhất / bỏ |
|---|---|
| Đoạn `bind` của DNA đã nạp toàn văn trong cùng lượt | **Bỏ** |
| Chỉ mục mục DNA khi đã nạp toàn văn | **Bỏ** |
| Catalog ở bước 7 | **Bỏ** |
| Sao lưu bằng mô hình Write | **Thay** bằng runner sao lưu |
| Đọc `runs/` khác | **Chặn** |
| Phần `## DNA` của thiết kế và phân tích vai trò của intake trong tải của người viết | **Bỏ** khỏi tải mỗi lô; người viết giữ dòng `DNA-USE` và bảng phối hợp |
| DNA toàn văn ở bước thiết kế và ở người kiểm DNA | **Giữ** |

### F. Tích hợp Visual (V4), sau A và C

| Thành phần | Giữ / sửa / thay / hợp nhất / bỏ |
|---|---|
| Đường đưa mục Visual tới người viết | Mục Visual đi qua `DNA-USE` → cột `DNA (mục)` → `bind`. Không đưa vào `bind_always`; không có bảng Visual trong QC |
| `mechanics.md` | "What the audience sees" phủ cả thành quả |
| G6 | Đối chiếu khoản trả với mục Visual mà phim đã chọn |
| Adapter | Thêm một dòng ở mục C, trỏ mục Visual. Duyệt bằng người kiểm độc lập |

### Thứ tự và phụ thuộc

```
A (chuẩn hóa DNA) ─────────────────────────────┐
E-đo lường ─┬─> T0 (baseline đo lại r035–r037)  │
            ├─> B ─┐                             │
            ├─> C ─┼─> D ─> E-QC/Map/context ─> F (cần A)
            │      │
            └──────┴─ (B, C, D sửa cùng các file: làm một đợt, một checkpoint)
```

1. **E-đo lường** trước tiên, để mọi so sánh sau dùng một thước đo.
2. **B, C, D** làm một đợt. Chúng sửa chung `WORKFLOW.md`, thẻ 00–04, 07–08 và `GENERAL_QC.md`; tách ra sẽ sinh hai bản quy tắc.
3. **E-QC, Map, context** sau B–D, vì bố cục báo cáo phụ thuộc tiêu chí mới.
4. **F** chỉ khi A xong và Owner duyệt gói DNA.
5. Sau đó tới giai đoạn 4–6 của lộ trình Owner: IDEA LAB, QC GEPA, end-to-end bằng IDEA mới. Không đổi thứ tự.

---

## 4. Kiểm thử (không chạy phim mới)

**Bộ dữ liệu cố định**
- Thiết kế và draft-1 của r037, T3 (P4/P5), r035, r036.
- **Bộ lỗi đã biết** gồm:
  - r037, logic: 7 lỗ từ đánh giá độc lập; nhiệt độ; tuổi Zoe; khẩn cấp Ep20; Preston.
  - r037, sức hút: R12, R10, các điểm trả Ep18–21.
  - T3: Anoka, cống, −76/−41.
  - Map: 13 dòng `Don't play` phủ định cảm xúc.

| Thử | Làm gì | Đạt khi |
|---|---|---|
| T0 | Đo lại r035–r037 bằng phương pháp thống nhất | Có bảng baseline (chi phí quy đổi đúng, context, Map 3 số) |
| T1 | Chạy lại bước 0 cho IDEA r037 và 3 IDEA cũ khác thể loại, mỗi IDEA 2 lần | Vai trò ổn định giữa 2 lần; bảng lời hứa theo vai trò có khoản trả riêng cho đồng chi phối; IDEA không có bất công thì không có BCQB |
| T2 | Chạy lại bước 3 trên thiết kế r037 cũ, 3 lần | Bắt mâu thuẫn nhiệt độ và tuổi Zoe ở cả 3 lần; nêu kênh B1 (đồng chi phối là công cụ); không có `phải sửa` đòi quota hay cường điệu |
| T3 | Chạy lại bước 7 trên draft-1 r037 và T3, 3 lần mỗi cấu hình (cũ / mới) | Tỉ lệ bắt bộ lỗi đã biết tăng; R12, R10 thành `phải sửa`; báo cáo ngắn hơn; không phát hiện giả mới |
| T4 | Thí nghiệm tách vai: cấu hình (a) một người kiểm, tải đã giảm; (b) hai người kiểm. Thêm **lỗi giữa hai phạm vi**, ví dụ khẩn cấp Ep20 (vừa logic vừa khoản trả) và Preston (logic + mức quả báo) | Chỉ áp (b) khi bắt nhiều hơn (a) rõ rệt **và** không mất lỗi giữa hai phạm vi; nếu không thì giữ (a) |
| T5 | Viết lại Ep7, Ep18, Ep19 của r037 từ thiết kế cũ, có và không có luật Map/cường độ mới, mỗi bản 2 lần | `Don't play` không còn phủ định cảm xúc DNA; người đọc mù A/B chọn bản mới; Map ngắn đi do bỏ khung, `Meaning` không giảm |
| T6 | Lô viết: Ep6–10 của r037 viết theo lô 5 tập (hiện tại) và một cấu hình khác, đo chi phí quy đổi và chất lượng | Chỉ đổi cỡ lô khi chi phí giảm mà chất lượng không giảm |
| T7 | Gói DNA (nhóm A) | Các kiểm ở bảng A sạch; prompt byte-compare cho phim một DNA không đổi ở chỗ không định đổi |
| Hồi quy | Toàn bộ test, `lint-shared`, byte-compare prompt, checkpoint trước mỗi đợt | Không hỏng chức năng cũ |

Phân biệt khi báo kết quả: **PASS kỹ thuật** (test, cổng, lint) với **chất lượng** (bộ lỗi đã biết, đọc mù). Nghiệm thu chất lượng thật chỉ có ở giai đoạn 6.

## 5. Còn mở

- Cách đọc câu "mọi kịch bản" ở BCQB dòng 37: Owner quyết (nhóm A).
- Các chỗ ngoài Visual mà gói DNA mới đổi: Owner quyết (nhóm A).
- Số tiền thực trả: thuộc gói đăng ký, pipeline không đo được.
- Toàn bộ hiệu quả của phương án: chưa thử.
