# Báo cáo triển khai N1–N5 (chất lượng sáng tác sau r039) — 08/12/2026

Nhánh `dev/pipeline-v2`. Thay đổi quy tắc ở commit `70e4ae6`; mốc trước khi sửa là tag `baseline-pre-quality-20261208`, có bản chép ở `docs/checkpoint_pre_quality_20261208/`. Thư mục thử là `runs/t040-quality-ab/`, không có `.gate/` và không kế thừa niêm phong. Chưa chạy r040, chưa merge main, chưa nghiệm thu.

## 1. Nguyên nhân

**Đã xác nhận** (bằng đầu ra thật ở mục 3; bản viết theo thẻ cũ tái tạo lỗi, bản viết theo thẻ mới không):

- **N1.** Thẻ thiết kế không có câu hỏi nào về sức kéo của nửa phút đầu. Quy tắc 30 giây duy nhất (02:18) đo độ rõ, và End Hook bị gộp với hook mở phim.
- **N2.** Nhân vật chính bị mặc định lạnh và ít lời:
  - chỉ dẫn phong thái của BCQB bị dùng thành tính cách cho cả phim;
  - các dòng `Don't play` dồn lại thành một nhân vật không được bùng lên.
- **N3.** Thẻ 01 mục 7 cho phép thắng bằng vật chứng lặp lại, miễn là "người phán khác nhau". Ở pha 2, agent viết theo thẻ cũ giữ các cú thắng bằng giấy và viện dẫn đúng câu này.
- **N4.** Kênh truyền tải khoản trả do thiết kế chọn (chữ trên màn hình, lời luật sư), và QC chấp nhận chỉ vì khoản trả "có mặt".

**Đã bác bỏ ở r039:** giả thuyết N4 cho rằng ngân sách thời lượng ép khoản trả. Ep2 chỉ dùng 1,0 trên 1,5 phút kế hoạch.

**Còn là giả thuyết:**

- N5, phần QC: lỗi sáng tạo bị bỏ qua ở QC gốc của r039 vì báo cáo đầy đủ quá dài (70–94 KB) làm phân tán chú ý. Thử thu hẹp không chứng minh được giả thuyết này (mục 3c).
- Mở phim r039 yếu: cả hai bản QC đều chấm mở phim "mạnh/được". Người đọc mù thì chấm bản gốc thấp nhất về sức kéo cuối Ep2 (6/10) và về cảm xúc (4/10). Nghĩa là QC (cả chuẩn cũ lẫn mới) chưa bắt được lỗi mà người đọc thấy.

## 2. Thay đổi (commit `70e4ae6`)

9 file trong `workflow/`. Không sửa DNA, `.gate/`, công cụ, và không thêm bước, agent hay bảng.

- **Thay thế:**
  - câu "Ít lời không có nghĩa là ít chống trả" (01, 05, GENERAL_QC G3);
  - câu "Giọng ít lời là cách nói" ở mục characters.md;
  - mục 7 của thẻ 01 (vật chứng lặp, giấy tờ, kênh truyền tải khoản trả);
  - dòng tự kiểm đầu tiên của thẻ 01, nay là câu hỏi "Mở phim";
  - dòng 18 của thẻ 02 (điểm cắt Ep1);
  - "câu ngắn" trong thẻ 05, nay là "nói được thành lời".
- **Thu gọn:** bảng Cam kết IDEA trong QC chỉ còn liệt kê ngoại lệ. Không công cụ nào đọc bảng này; đã kiểm trước khi đổi.
- **Thêm câu** (không thêm mục):
  - thẻ 00: thứ tự IDEA kể không phải thứ tự cảnh đã khóa;
  - thẻ 02: ngân sách theo giá trị tình huống, "dài hơn không tự là hấp dẫn hơn";
  - thẻ 05: nửa phút đầu Ep1;
  - thẻ 08: khi cắt, giữ sức kéo mở phim và các câu mang sức nặng cảm xúc;
  - PERFORMANCE_MAP: phạm vi của chỉ dẫn DNA về phong thái, đọc lại các `Don't play` qua cả phim, thêm một ví dụ;
  - GENERAL_QC: G1 tách ba lớp (mở phim / cuối tập / lời hứa cả phim), G4, G5, G6 và Mức trả;
  - thẻ 03 và 07: "xét sức kéo trước".
- **Kích thước:** 176.173 → 181.993 byte, tăng 5,8 KB (+3,3%, khoảng 2 nghìn token cho mỗi lượt đọc trọn bộ thẻ).

## 3. Kết quả trước và sau (A/B mù; 3 người đọc AI độc lập, đọc theo thứ tự khác nhau, không biết bản nào là bản nào)

**a) N1 + N2, mở phim (Ep1–2) của r036, r038, r039.** Ba bản mỗi phim: gốc / viết lại theo thẻ cũ (P) / viết lại theo thẻ mới (Q), cùng thiết kế đầu vào.

- Q đứng đầu ở **9/9** lượt chấm (3 người × 3 phim).
- P đứng thứ hai 9/9, bản gốc đứng cuối 9/9. Ở r039, người đọc 1 chấm Q và P ngang nhau.
- Chênh lệch Q–P "nhỏ đến vừa", chênh lệch Q–gốc "rõ".
- P thắng bản gốc ở mọi lượt, nghĩa là riêng việc rà và viết lại đã cải thiện bản gốc. Tác dụng của thẻ mới phải đọc từ so sánh Q với P, không phải Q với bản gốc.
- Độ rõ không giảm: Q chấm 8–9; P 7–9; gốc 5–9. Bản gốc r038 chỉ 5 vì không nói rõ nhân vật đã trùng sinh.
- Cường độ cảm xúc: Q 8, gốc 4–6 (người đọc 3).

**b) N2–N4, đoạn giữa và khoản trả (Ep13–14 r039, kèm Performance Map).**

- Q đứng đầu **3/3**, P thứ hai 3/3, bản gốc cuối 3/3.
- Đời sống cảm xúc của nhân vật chính: Q 8–9, P 6–7, gốc 4–5.
- Không người đọc nào chấm Q là cường điệu hay sướt mướt.
- `Don't play` trong Map: bản gốc có câu "flat, almost bored" ép khoản trả về vô cảm. Bản Q dùng `Don't play` để chặn sự lạnh ("composed or businesslike", "stoic or holding it in", "cold or flat").
- Ep14 bản Q bỏ cú thắng bằng phong bì; thay bằng Darius bênh cha giữa mặt Nicole và các hành động trả lương thợ, trả tiền cho Hector.

**c) N5, QC thu hẹp trên bản nháp 1** (chuẩn cũ so với chuẩn mới).

- **r039:** cả hai chuẩn đều bắt được thắng bằng giấy, khoản trả cha–con bị nén (kể cả dòng Map "flat, almost bored"), và khoản vay của Brandon (O11).
  - Chỉ chuẩn mới bắt được lỗi lệch ngày 9/6 / 13/6.
  - Chỉ chuẩn cũ bắt được "CONTRACTOR OF RECORD", nguyên nhân cái chết của Samuel và câu của Tasha.
  - Không chuẩn nào bắt được Harold–Wade hay mở phim yếu.
- **r036** (đối chứng báo động sai): chuẩn mới chấm mở phim "mạnh" và không đặt `phải sửa` nào cho phần mở, tức không có báo động sai.
- **Kết luận:** chưa chứng minh được lợi ích của N5 ở phía QC. Khác biệt giữa hai chuẩn giống nhiễu giữa hai lần chạy, cũng chưa thấy hồi quy.

**Khóa ẩn danh:**

| Phim | Bản gốc | Thẻ cũ (P) | Thẻ mới (Q) |
|---|---|---|---|
| r036 | Y | X | Z |
| r038 | Y | X | Z |
| r039 | X | Y | Z |
| Ep13–14 | K | M | L |

`cards-P` là thẻ cũ, `cards-Q` là thẻ mới.

## 4. Tác dụng phụ và hồi quy

- **Thời lượng:** Ep1 của bản Q dài hơn ở r036 (2,2 phút) và r039 (2,2 phút). Tổng Ep1+2 không đổi ở r039; r038 tăng 0,2 phút; r036 chưa xác nhận tổng. Số liệu ước theo số từ, chưa chạy công cụ thời lượng.
- **r038 Q** mở bằng đám cưới rồi chen hồi tưởng. Người đọc khen là rõ, nhưng đổi thứ tự cảnh khiến bảng cam kết và `mechanics.md` cần sửa theo (agent tự báo; không sửa vì ngoài phạm vi thử).
- **Ep13 bản Q:** hai người đọc thấy một bước nhảy nhỏ (Samuel từ hàng ghế khán giả lên ngay bục làm chứng). Lỗi liên tục nhỏ, không phải lỗi logic.
- **Kiểm hồi quy:** 234 test đạt. Lint thể loại đạt sau khi bỏ một từ thể loại khỏi PERFORMANCE_MAP.
- S1–S4 còn nguyên: các câu về độ rõ không bị xóa. Độ rõ của bản Q không giảm.

## 5. Context, token, thời gian, chi phí

- **Phần thẻ:** +5,8 KB, khoảng +2 nghìn token cho mỗi lượt đọc trọn bộ thẻ. Một phim có khoảng 10 lượt như vậy, tức khoảng +20 nghìn token mỗi phim, dưới 1% so với r039.
- **Đợt thử này** (agent con trong phiên, không qua runner, nên không có số đô la đo được):

| Nhóm agent | Token |
|---|---|
| 8 agent viết | 0,214–0,299 triệu mỗi agent, tổng khoảng 2,16 triệu |
| 4 agent QC | khoảng 1,09 triệu |
| 6 người đọc mù | khoảng 0,42 triệu |
| Tổng | khoảng 3,7 triệu token, khoảng 25 phút đồng hồ |

- Chưa đo được thời gian và chi phí của một phim đầy đủ dưới thẻ mới. Đây là việc của r040.

## 6. Giới hạn của phép thử

- Người đọc là AI, không phải bằng chứng về giữ chân người xem thật. Mỗi nhóm chỉ có 3 người đọc, mỗi ô 1 mẫu.
- Do agent làm, không qua runner. Không đủ chuỗi bước 3–8: không có kiểm thiết kế, sửa thiết kế hay QC đầy đủ.
- r036 được tái tạo với DNA BCQB V1.3; bản gốc dùng V1.2.
- Phép thử QC chỉ chạy phần thu hẹp, nên tác dụng của việc gọn báo cáo chỉ được kiểm một phần.

## 7. Còn mở

- **N5 phía QC:** cả chuẩn cũ lẫn mới đều không bắt được mở phim yếu (r039) mà người đọc mù thấy. Đề xuất: giữ nguyên, không thêm luật; đánh giá lại bằng QC đầy đủ của r040.
- **Kích thước +3,3%:** chưa cắt bù. Phần câu ở QC (khoảng +2 KB ở GENERAL_QC, 03, 07) là ứng viên gỡ bỏ nếu r040 tiếp tục không cho thấy lợi ích. Việc gỡ thay đổi N5 đã duyệt là quyết định của Owner.
- **Lỗi đã biết của r039:** Harold–Wade và phần thắng bằng giấy ở Ep5–10 chưa được kiểm trực tiếp dưới thẻ mới.

## 8. Đối chiếu GEPA_PIPELINE_PRINCIPLES.md

- Ưu tiên thay thế và thu gọn: phần lớn thay đổi là thay câu cũ. Không thêm bước, agent, bảng hay checklist.
- Đánh giá bằng đầu ra thật, không bằng PASS: có, qua A/B mù trên kịch bản thật.
- Không mã hóa đặc điểm của phim thử thành luật chung: các ví dụ trong thẻ dùng tình huống chung, không nêu tên nhân vật hay phim. Ví dụ "Marcus" trong PERFORMANCE_MAP là nhân vật hư cấu, không thuộc phim thử nào.
- **Không đạt trọn:** quy tắc tăng 3,3% mà phần QC chưa chứng minh được lợi ích. Đã ghi ở mục 7 và chưa mở rộng thêm.

## 9. Sẵn sàng chạy r040?

Có, với điều kiện Owner đồng ý. Phía viết (N1–N4) cho thấy cải thiện nhất quán trong A/B mù và không hồi quy về độ rõ. Phía QC (N5) trung tính.

r040 nên dùng một IDEA mới. Cần theo dõi:

- điểm sức kéo nửa phút đầu ở bước 0 của QC (người xem lần đầu);
- số dòng `Don't play` chặn cảm xúc;
- số lần thắng bằng giấy;
- thời lượng Ep1;
- chi phí so với r039 ($39,84).
