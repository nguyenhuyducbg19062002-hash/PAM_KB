# REPORT — THE SUMMER OF THE LAKE QUEEN (a6-summer)

## Cổng (chép nguyên từ `tools/gate.py`, do runner chạy)

```
OPEN (script) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/script-recheck-1.md
assembled 12 episodes · export/THE-SUMMER-OF-THE-LAKE-QUEEN-Full-Script.md · OPEN (script) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/script-recheck-1.md
```

Cổng mở chỉ chứng minh thứ tự, nguồn gốc và rằng báo cáo đã niêm phong không còn mục mở. Nó không chứng minh kịch bản hay hay đã sẵn sàng sản xuất. Phiên bước 9 không tự chạy lại được `gate.py check` (lệnh cần duyệt), nên dòng trên là kết quả runner chạy ngay trước bước này.

## Đường dẫn

- Thư mục lượt chạy: `C:\Users\Grrr\AppData\Local\Temp\claude\s\150232642150\scratchpad\a6\lab\runs\a6-summer` — mở: `explorer "C:\Users\Grrr\AppData\Local\Temp\claude\s\150232642150\scratchpad\a6\lab\runs\a6-summer"`
- Hai file giao cho khâu video: `…\runs\a6-summer\final script.md` (có Scene Intent trong cảnh) và `…\runs\a6-summer\characters.md`
- `…\runs\a6-summer\episodes\` · `…\runs\a6-summer\export\THE-SUMMER-OF-THE-LAKE-QUEEN-Full-Script.md` · `…\runs\a6-summer\qc\`

## Thể loại, DNA, thời lượng

- Thể loại: **TRUNG_SINH** (Trùng sinh). DNA duy nhất, vai trò **main**: `genres/V2/TRUNG_SINH/DNA_V2.0.md`, sha256 `5bb048bb64b3dba01e5b78d994bf005a8249c779900f0ab3d4be4db66e84429b`. Không có DNA đồng chi phối hay bổ trợ (lý do loại BATCONG_QUABAO, HE_THONG, SINH_TON_TAN_THE, DI_NANG, XUYEN_KHONG ở `00-intake.md`). `OPTIONAL_EXPRESSIONS.md` (sha256 `d5e6d2ab…30529`) chỉ được đăng ký trong `run.json`, không nạp mặc định.
- **12 tập**, thời lượng **ước tính 29,4 phút** (`runtime.md`, ước tính từ chữ, sai số cả phim tới khoảng 10%), đích 25–30. Thời lượng thật chưa đo. Header ghi "~28 minutes", còn số ước tính mới nhất là 29,4.
- Chi phí (runner): 24 lần gọi AI, chi phí API quy đổi ≈ $17,66 (không phải tiền thực trả). Chi tiết chi phí và context: `python -B -I tools/cost_report.py a6-summer`. Phiên này không chạy được lệnh đó.

## Kết luận nội dung của người kiểm (tách riêng với cổng)

- QC kịch bản (`qc/script-qc.md`, bước 7): **Sửa cục bộ**, một mục `phải sửa` (R1). Người kiểm thấy lời hứa được thực hiện bằng cảnh. Đoạn mạnh nhất là Ep10 sc3 → Ep11 sc3 (tạnh mưa 3:20, bến đầy người, Olga ở mép nước, còi cầu, "FORTY SECONDS!", Arne bật cười). Đoạn yếu nhất là Ep3 (cảnh bán ô đoán trước được) và phần chuẩn bị ở Ep9 sc2 (Lyle chỉ là một cái tên, Ed không nhận lời).
- Kiểm lại (`qc/script-recheck-1.md`): **Đạt**. R1 đã hết lỗi gốc, không làm mềm, không có mâu thuẫn mới.
- Kiểm thiết kế: lần đầu **Sửa cục bộ** (O1, O2 `phải sửa`). Kiểm lại thì **Đạt**, ba cổng PASS.
- **Đủ dữ liệu chuyển sang storyboard.** Bước 7 ghi đúng một ngoại lệ: văn tả "friends again" ở Ep5 sc1 không quay được. Bản sửa R1 đã thay câu đó bằng hành động và hai câu thoại, và người kiểm lại đã xác nhận.

## Đã sửa gì, kết quả kiểm lại

- **O1** (thiết kế): thứ tự lượt ở K9 lệch bảng giờ chuyến 3:00. Micro được trao lúc 3:22, trước khi tàu vào kênh. Olga và Lyle đáp lời lúc 3:23–3:25, đội thợ hô ở bến quặng lúc 3:45. Kiểm lại: đạt.
- **O2** (thiết kế): chuyến hoàng hôn đổi giờ chạy từ 7:30 sang 8:10, cập bến 9:40, để lúc mất điện 9:14 tàu còn ngoài nước. Kiểm lại: đạt.
- **R1** (kịch bản, Ep5 sc1): thêm `AUDIENCE CAPTION: "Two weeks later."`. Cal giữ chiếc đèn một nhịp rồi hỏi "Checking off the dock now?", Nora đáp "Lighting it, bud." Kiểm lại: đạt. Ep5 tăng từ 1,9 lên 2,1 phút.

## Kiểm ở bước sau (`tools/gate.py carry`)

Không có mục 'kiểm ở bước sau' mang sang từ kiểm thiết kế.

## Cam kết IDEA, đề xuất của người viết

- Cả bốn cam kết I1–I4 (`01-story-design.md` §7) đều `kept`.
- Không có đề xuất `Deviations: BLUEPRINT` nào. Các dòng Deviations của người viết chỉ có ba loại. Ở Ep1 và 02-plan §4, ảnh Harold dời sang Ep5 và cắt đoạn đi "con phố khác"; người kiểm chấm `đạt` ở bảng thay đổi sau niêm phong. Ở Ep9, Lyle được xếp chỗ qua Ed, không gặp trên màn hình (R4, `lựa chọn sáng tạo`). Ở Ep1, Ep6, Ep7, Ep10, Ep11 và Ep12, độ dài vượt kế hoạch, lấy từ phần dư.

## Rủi ro còn lại, những gì chưa kiểm

- **Chưa kiểm:** video, biểu hiện diễn xuất, thời lượng thật. Nếu thời lượng thật lệch +10% so với ước tính 29,4 phút thì phim vượt đích 30 phút.
- **`tools/mechanics.py lint` chưa từng chạy được.** Bước 4 và bước 9 đều bị chặn vì lệnh cần duyệt. `mechanics.md` vẫn ghi mã cụm K1…K10 ở các cột Seeded/Revealed/Payoff, chưa đổi sang số tập như ghi chú đầu file yêu cầu. Người kiểm đã đối chiếu nội dung cơ chế với kịch bản và không thấy lệch, nhưng phép kiểm hình thức thì chưa làm.
- Còn các chỗ vấp nhỏ, người kiểm ghi là `ghi nhận`, chưa sửa: R2 ("forty-one years" trùng số máng 41), R3 ("off at nine-forty"), R16 ("ten to two" dễ nghe nhầm), R10 (LIFT BRIDGE bị gạch dù không có cảnh đi cầu), R11, R12.
- Các chỗ người kiểm ghi là `lựa chọn sáng tạo`, chủ dự án có thể muốn xem lại: R6 (người tài xế ở Ep12 trùng hình Nora 53 tuổi, nên người xem có thể khựng lại), R14 (Arne không còn nhịp nào sau khi tàu cập bến), R15 (lớp nghĩa "Harold gắn với mặt nước" chỉ có trong Scene Intent, không lên màn hình).
- Bản kiểm lại thiết kế ghi nhầm slug thành `runs/s-summer/`, FIX-LOG cũng vậy. Đây chỉ là lỗi ghi chép, không phải nội dung.

## Story Fingerprint (kịch bản cuối)

- Opening mechanism: An older mind wakes in her young body and proves foreknowledge by reciting the morning radio.
- Story Engine: She works through a checklist of unseen places, spending remembered events to buy money, hours and access.
- Conflict mechanism: Each use of foreknowledge changes what it touches and unsettles people who cannot explain how she knows.
- Reversal: Her uncanny knowledge, voiced to protect the boat's last run, gets her fired and banned from that run.
- Climax action: She stakes her public name on remembered weather, summoning the city and her people to the final run.
- Victory mechanism: The remembered rain stop and the people she asked make the city answer; the captain hands her the microphone.
- Ending/payoff experience: Past the deadline, she gives up the known life she would replay and wakes into an unknown day.

Lệnh để chủ dự án quyết (chưa chạy): `python -B -I tools/portfolio.py upsert a6-summer --from runs/a6-summer/REPORT.md`
