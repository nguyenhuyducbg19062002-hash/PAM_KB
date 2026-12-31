# Báo cáo kiểm nghiệm P5 — phim thật r037 *The Frozen Empire* — 05/12/2026

Lượt chạy: `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\r037-frozen-empire` · mở: `explorer "D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\r037-frozen-empire"`
Log runner: `D:\MICRO_DRAMA_DNA_TEST_LOGS\r037-frozen-empire\runner.log` · IDEA: `docs/p5/ideas/R037-frozen-empire.txt` (nguyên văn chủ dự án)
Cách chạy: `python -B -I tools/run.py r037-frozen-empire --idea docs/p5/ideas/R037-frozen-empire.txt --until all`, pipeline sau sửa P4, không can thiệp, không sửa DNA/pipeline. 10:04:13 → 12:14:35 (2 giờ 10 phút), `RUN COMPLETE`.

## 1. Phân loại và phối hợp DNA (bước 0, pipeline tự xếp)

| DNA | Vai trò | Lý do chính (00-intake.md) |
|---|---|---|
| BATCONG_QUABAO | chính — giữ xương sống | Hook (cha con bị sỉ nhục, đuổi ra tuyết) và kết (người bị vứt bỏ nắm vận mệnh cộng đồng) đều thuộc trục bất công – đảo chiều |
| SINH_TON_TAN_THE | đồng chi phối | Bỏ đi thì bị đuổi không còn là án tử; nhiệt/nhiên liệu không còn là quyền lực |
| HE_THONG | đồng chi phối | Kỳ vọng nằm ở hoạt động điều phối (khôi phục – nâng cấp từng bước, bị chiếm đoạt); kèm điều kiện: không được thu thành "chạm là sửa" |
| XUYEN_KHONG | bổ trợ | Bỏ dịch chuyển thì truyện gần như giữ nguyên, chỉ mất đòn bẩy "kiến thức về Chicago gốc" |

Loại: DI_NANG (cùng một cơ chế với Hệ thống, nạp thêm là cộng dồn luật); ĐỔI ĐỜI, TÌNH CẢM (chưa có DNA) không phải động cơ riêng → không dừng. Người kiểm độc lập bước 3 tự xếp vai trò trước khi đọc intake: **khớp cả bốn**; xác nhận xương sống thuộc BQ, điều kiện của Hệ thống "đạt — không thu thành chạm là sửa".

## 2. Kết quả cổng (chép nguyên từ `tools/gate.py check`)

- `OPEN (design) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/design-recheck-3.md`
- `OPEN (script) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/script-recheck-1.md`
- Lint: `mechanics lint: OK` (sau bước 2, sau sửa thiết kế, sau sửa kịch bản); `perfmap lint: 0 structural error(s) · OK` (mỗi lô và sau sửa).

## 3. Kết luận nội dung của người kiểm (tách với cổng)

- **Thiết kế (bước 3):** Sửa cục bộ, 9 `phải sửa`: hai lỗ nhân quả ở cao trào (O1 khách sạn lẽ ra "ngủ" vì luật M1 khi bị giữ bằng súng; O2 chẩn đoán không có nguồn trên màn hình), phần trả cho Zoe không có trên màn hình (O3), cơn hen ép Marcus vào bẫy không có nguyên nhân (O4), một kẻ thực thi được tha trái `8.3` (O5), mức quả báo cuối đọc như án tử (O6), tập cao trào bị nén (O7), lỗi nhãn và nhiệt độ lệch mechanics (O8, O9). Một vòng sửa → `Đạt`. 4 mục mang sang QC kịch bản (O10–O12, O16).
- **Kịch bản (bước 7):** Sửa cục bộ, **85/100** (nhận định biên tập). 4 `phải sửa`: R1 Marcus cầm ống xịt duy nhất mà không về với con, Zoe tới khách sạn không có nguyên nhân; R2 "Ortiz lost two toes" là dữ kiện chỉ có trong thiết kế; R3 Bowman (kẻ thực thi tàn nhẫn nhất) thoát không hậu quả; R7 thời lượng 33,1 phút. Mạnh nhất theo người kiểm: Ep4–5 ("She's seven. Say your rule to her.") và chuỗi đối xứng Ep18–21. O10, O11, O12, O16 đều `đã kiểm`. Một vòng sửa → kiểm lại `Đạt`: cả bốn lỗi hết trên trang, không có lỗi mới do sửa, Keep còn nguyên.

## 4. Số đo

| Mục | Kết quả |
|---|---|
| Kịch bản | 21 tập, 64 cảnh, 7.913 từ; `export/THE-FROZEN-EMPIRE-Full-Script.md`, `final script.md` |
| Thời lượng dự kiến (`runtime.md`) | **29,8 phút** (chặn trên: chữ biểu diễn ÷ 200); lời ÷ 90 = 19,2 phút; kế hoạch 28,7; đích 25–30. Bản nháp 1 là 33,1 phút, gọn lại trong vòng sửa R7 |
| Lượt gọi AI | **28** (17 lượt làm việc + 11 lượt nạp trước); người kiểm mới 2 phiên (bước 3, bước 7) |
| Vòng sửa | Thiết kế: 1 vòng sửa + 3 lần kiểm lại (1 đầy đủ + 2 theo phạm vi). Kịch bản: 1 vòng sửa + 1 lần kiểm lại |
| Chi phí | **$103,97** · thời gian mô hình 128,7 phút |
| Token | tổng 88.289.181 (cache đọc 83.466.953 · cache ghi 3.923.423 · output 898.139 · input 666) |
| Context đỉnh | **609.889** ở `s8b-script-recheck` (phiên QC nối tiếp); bước 7 lần đầu 539.124; kiểm lại thiết kế lần 3 500.791 |
| Theo giai đoạn | Thiết kế tới cổng: $51,16 · 57 phút. Viết 21 tập: $22,03 · 32 phút. QC + sửa + kiểm lại + báo cáo: $30,79 · 40 phút |

## 5. Performance Map

File: `export/THE-FROZEN-EMPIRE-Performance-Map.md`. **45/64 cảnh có Map (70%)**. Map 7.417 từ so với kịch bản 7.913 từ (94%); chữ nội dung không tính dòng căn cứ: **74%** (mức thường ≤35%). 21 khối vượt ~120 từ (dài nhất Ep17 Sc1 233). Người kiểm thấy 67% trên bản nháp 1 → R9 `lựa chọn sáng tạo` ("dài hơn cần nhưng đúng"). Kết luận đối chiếu của người kiểm: Map giúp hiểu đúng các cảnh dễ diễn sai (Dale cúi nhìn thảm là xấu hổ, không đồng lõa; Marcus sưởi khách sạn "is not forgiving Preston"); Map không che lỗi R1, R2. So sánh: r035 42%, r036 52%, r037 74%.

## 6. Vấn đề còn tồn tại

**Của kịch bản:** R8 thời lượng thật chuyển cho bước dựng (29,8 phút sát mức trên). Các `lựa chọn sáng tạo` có thể bị chủ dự án nhìn khác: R4 Marcus gần như im khi bị lấy vụ mùa (Ep12), R10 module chủ đạo `DNA-03` không được diễn, R11 Preston được giao xe kéo phế liệu và giường đội ở Ngày 40 (không phải tha thứ, theo người kiểm), R12 nhà kính phục hồi chỉ bằng hai dòng ON SCREEN.

**Lỗi pipeline (chỉ ghi bằng chứng, chưa sửa):**

| # | Bằng chứng | Tầng |
|---|---|---|
| E1 | Dự phóng thời lượng sau từng lô: 28,1 → 30,3 → 32,4 → 32,8 → 33,1. Cảnh báo VƯỢT (> đích +10% = 33,0) chỉ bật **sau lô cuối** với chỉ dẫn "Lô sau phải viết gọn hơn" khi không còn lô nào; từ lô 2 đã vượt 30 nhưng dưới ngưỡng nên không có tín hiệu. QC bắt (R7), vòng sửa kéo về 29,8. | `tools/run.py` (đo sau lô) + thẻ bước 5 |
| E2 | Kiểm lại thiết kế lần 1 kết luận `Đạt` nhưng cổng đóng: 30/39 đoạn sửa chưa được đánh giá, và "đã sửa" của O5, O7 thiếu trích nguyên văn ≥3 từ → 2 lần kiểm lại phạm vi, thêm $15,22 và đẩy context lên 500k. Cùng loại với r036 (4 lần) và P5-T6 (3 lần). | Thẻ kiểm lại / định dạng báo cáo của người kiểm (gate.py làm đúng luật) |
| E3 | Context đỉnh 609.889 — cao hơn mọi lượt P4/P5 trước (493k, 539k) — do kiểm lại nối tiếp phiên QC đã ở 539k. | Runner: chiến lược nối phiên khi kiểm lại |
| E4 | Map 74% chữ nội dung dù đã có quy tắc gọn Map của P5; vòng sửa cắt mô tả kịch bản (33,1 → 29,8) nhưng không gọn Map tương ứng nên tỷ lệ tăng (67% → 74%). `GENERAL_QC` §1c cho Map dài là không lỗi nên không có gì buộc gọn. | Thẻ bước 5/8 + `PERFORMANCE_MAP.md`, `GENERAL_QC` §1c |
| E5 | QC bước 7 ghi đọc Map 19/21 tập; ep02, ep06 chỉ qua `report`. Runner không chặn. | Kỷ luật đọc của người kiểm / `readcheck` |
| E6 | Lỗi cùng loại lặp ở hai tầng: thiết kế sửa O5 (Ortiz được tha) nhưng không rà các kẻ thực thi khác; tới kịch bản lại thành R3 (Bowman). QC bắt được, nên đây là quan sát, chưa chắc là lỗi. | Vòng sửa thiết kế (sửa theo mục, không theo loại) |

## 7. Đã xác minh / chưa xác minh

**Đã xác minh (bằng công cụ hoặc đối chiếu trực tiếp):** kết quả hai cổng (`gate.py check` rc=0 cả hai); lint mechanics và perfmap; số liệu chi phí, token, context (`tools/cost_report.py`); thời lượng theo công thức (`runtime.md`); runner nạp đúng file DNA hiện hành ("text matches current file"); vai trò DNA khớp giữa intake và người kiểm độc lập; các chỗ sửa R1, R2, R3 có trên trang (Ep21 "Stacks came back. Figured that was you.", Ep18 "Look at Ortiz's feet.", Ep21 Bowman bị đóng cửa ngoài và "Brooke and Bowman went with him.").

**Chưa xác minh:** chất lượng kịch bản ngoài kết luận của người kiểm pipeline (tôi chưa đọc toàn bộ kịch bản; P4 cho thấy cổng có thể bỏ lọt lỗ logic mà người đánh giá độc lập bắt được; P5 cho thấy kết quả QC dao động giữa các lần chạy, ở đây chỉ chạy một lần); điểm 85/100 là nhận định biên tập; thời lượng thật trên video; biểu hiện diễn xuất, giọng, dựng; Map ep02, ep06 chưa được người kiểm đọc trọn.
