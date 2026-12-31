# Triển khai Giai đoạn 2: M2–M5 (22/11/2026)

**Nguồn:**
- `docs/ROOT_CAUSE_AND_DYNAMIC_QC_AUDIT.md`, các mục M2–M5 và 5.4.
- Sáu lưu ý của chủ dự án ngày 22/11. Hai lưu ý đầu chạm vào M1 nên được làm luôn ở đây.

D1–D4 và X1–X4 chưa làm.

**Không đổi:** DNA V1.1, file V1.4, `runs/` và kiến trúc. Đã đối chiếu mã băm của DNA, V1.4, `seals.json` và năm báo cáo QC của r020: đều giống hệt trước khi sửa. File duy nhất có mã băm khác là `ADAPTER.md`, do được sửa có chủ ý.

## File đã sửa (bản trước khi sửa lưu ở scratchpad `m2-backup/`)

| File | Dòng +/− | Thay đổi |
|---|---|---|
| `workflow/qc/GENERAL_QC.md` | +44 −3 | §0 bước 3b: **Sổ tổn thất và mong chờ** (M2). §0 bước 4: **bảng khoảnh khắc yếu** gồm ba câu hỏi và cột "chức năng" tách riêng (M4). §1b mới: **Cú đảo chiều, hai phép kiểm độc lập** (M3). §5 điểm 4: **thứ tự sửa logic** và nhãn `Hướng sửa:` (M5). G2, G4 trỏ tới các phần mới |
| `workflow/qc/STATUS_AND_GATES.md` | +12 −5 | `cần xác minh` chỉ đóng bằng `đã sửa` hoặc `đã kiểm`. `kiểm ở bước sau` phải có phép kiểm, tiêu chí, lý do bước này không đo được, và nơi tiếp nhận. Thêm mục **Chuyển bước** (thiết kế → bước 5–7; kịch bản → storyboard/render/video/dựng; cái gì đọc được trên văn bản thì không được chuyển sang video; tách mục bằng `liên kết:` hai chiều). Liệt kê ba bảng bắt buộc. Kiểm làm mềm hỏi thêm: bản sửa có thêm quy tắc không |
| `genres/BATCONG_QUABAO/ADAPTER.md` | +9 −3 | F.3: bảng khoản bất công (QC §9) nhập vào sổ tổn thất bằng bốn cột thêm; **bỏ bảng riêng**. F.4: "một câu về cao trào" thay bằng dòng cao trào của bảng Cú đảo chiều; hai phép kiểm trích DNA-06 mục 1, DNA-01/06 mục 5 và Phần II mục 3.4, chỉ trích. F.6: câu (4)–(6) trỏ tới bảng, không viết lại |
| Thẻ `03`, `07` | +5 −5 mỗi thẻ | Bố cục báo cáo có ba bảng mới; luật chuyển bước; khi kiểm lại, `cần xác minh` chỉ đóng bằng `đã sửa` hoặc `đã kiểm` |
| Thẻ `04`, `08` | +3 −1, +2 −1 | Người sửa làm theo thứ tự hành động → bớt quy tắc → thêm quy tắc. Khoảnh khắc yếu: sửa cách giao, giữ chức năng, không chèn đối đầu giả. FIX-LOG ghi quy tắc thêm hoặc bớt |
| Thẻ `09` | +1 −1 | REPORT lấy danh sách chuyển bước từ `gate.py carry` |
| `tools/gate.py` | +205 −23 | Kiểm ba bảng, chuyển bước, `liên kết:`, `Hướng sửa:`, vòng đời của `cần xác minh`. `carry` thêm phần "Chuyển cho công đoạn sau kịch bản". Lệnh mới `revalidate` (chỉ đọc) áp luật hiện tại lên các báo cáo đã niêm phong |
| `tools/run.py` | +1 | Dán đầu ra `carry` vào lời giao việc bước 9 |
| `tests/test_tools.py` | +193 −11 | 18 test mới; hàm dựng báo cáo mẫu có thêm ba bảng |

## Máy kiểm gì (chỉ hình thức và liên kết, không chấm nội dung)

- **Bảng bắt buộc:** báo cáo kiểm đầu (thiết kế, kịch bản) phải có ba bảng, đúng tên cột, có ít nhất một dòng.
- **M2:** dòng `một phần` hoặc `bỏ quên` phải có `Mã` có thật trong bảng phát hiện; dòng `trả` phải có `Trả ở`. Mỗi nhóm là một dòng, không đòi dòng riêng cho từng người.
- **M4:** mỗi khoảnh khắc yếu có `Mã` và đủ ba câu trả lời. Ô "giữ mong chờ bằng gì" chỉ ghi chức năng (ví dụ "cần / điều kiện cho cú lật", "mất cơ sở") mà mục được xếp `lựa chọn sáng tạo` thì bị chặn.
- **M3:** mỗi dòng có hai kết luận riêng (`đạt` / `một phần` / `hụt`) và ô `Thế đổi do`. Phép không đạt phải có `Mã`. `Vai trò nhân quả: hụt` phải trỏ tới `phải sửa` (G2). Không có ngưỡng số; cú lật bằng thể chế hay đồng minh không bị cấm.
- **M5:** `phải sửa` có `Hụt: G4/G8` phải ghi `Hướng sửa:`. Nếu hướng sửa là "thêm quy tắc / thủ tục / giải thích" thì phải ghi "vì".
- **Lưu ý 1 (chuyển bước):**
  - `kiểm ở bước sau` phải có `Phép kiểm:`, `Tiêu chí:`, `Vì sao bước này không đo được:` và `Bước kiểm`.
  - Kiểm thiết kế không được giao thẳng cho storyboard/video; mọi mục thiết kế hẹn kiểm đều phải được QC kịch bản trả lời theo mã. Như vậy kẽ hở đã nêu ở báo cáo M1 đã được đóng.
  - QC kịch bản chỉ được giao cho công đoạn sau kịch bản.
- **Lưu ý 2:**
  - `cần xác minh` không được biến mất ở lần kiểm sau, và không được hạ thành `lựa chọn sáng tạo` hay `kiểm ở bước sau`.
  - `liên kết:` phải trỏ tới mã có thật và phải có chiều ngược lại.

## Bằng chứng trước–sau

**1. Test với gate cũ.** Chạy bộ test mới với `gate.py` trước Giai đoạn 2 (bản sao trong scratchpad): **12 test trượt**, đúng các ca chặn mới. Chạy với gate mới: **55/55 qua**. Các ca dương vẫn qua với cả hai bản:
- nhóm được trả bằng một dòng;
- cảnh tình cảm không có đối đầu;
- cú lật bằng thể chế mà nhân vật chính giữ bản lề;
- `cần xác minh` được đóng bằng `đã kiểm`.

**2. `gate.py revalidate` trên báo cáo thật của r020 (chỉ đọc).**

| Báo cáo | Lỗi lúc niêm phong | Lỗi theo luật hiện tại | Lỗi mới, có ý nghĩa |
|---|---|---|---|
| `design-check.md` | 0 | 12 | O1–O3 sửa logic không ghi hướng sửa; O4, O5 hẹn kiểm thiếu tiêu chí / lý do; thiếu ba bảng |
| `script-qc.md` | 0 | 13 | **R1–R6 (cả 6 mục `phải sửa`) đều là sửa logic G4/G8 mà không ghi hướng sửa**, khớp RC3 của audit; R12 thiếu tiêu chí / lý do; thiếu ba bảng |
| `script-recheck-1.md` | 0 | 2 | R12 thiếu tiêu chí / lý do |

r010 và r015 được niêm phong trước khi có các luật ngày 22/11, nên `revalidate` hiện cả lỗi theo luật cũ (thiếu `Hụt:`, thiếu Bản đồ lời hứa). Không dùng hai lượt này làm bằng chứng cho M2–M5.

**3. Dùng nguyên văn của r020 làm ca test:**

| Ca test | Nguyên văn r020 | Kết quả |
|---|---|---|
| `test_function_is_not_pull_for_creative_choice` | Lý do của R7: "điều kiện công bằng của cú lật Ep17 … Cắt đi thì cú lật mất cơ sở" | Bị chặn |
| `test_absent_at_hinge_cannot_be_creative_choice` | R8: Emily "không có mặt trong văn bản Ep23", xếp `lựa chọn sáng tạo` | Bị chặn |
| `test_forgotten_group_needs_a_finding` | 11 cư dân, `bỏ quên` không có mã | Bị chặn |

**4. Cổng kịch bản phát lại** trên r020, r015, r010 cho kết quả như sau M1. Luật mới chỉ áp vào báo cáo niêm phong sau thời điểm này; niêm phong cũ không bị chấm lại.

## Chưa kiểm được

- **Chưa có lượt model nào chạy với luật mới.** Phép thử T3 là bước kế tiếp: hai lượt `qc_only.py` trên `draft-1/` của r020, tốn khoảng 2 lượt QC.
- **Máy không thấy được những gì người kiểm không viết ra.** Ví dụ:
  - không thể ép người kiểm viết dòng 11 cư dân vào sổ tổn thất;
  - không thể ép người kiểm ghi `hụt` cho Ep23 thay vì `đạt`.

  M2–M4 chỉ buộc người kiểm phải trả lời đúng câu hỏi ở đúng chỗ. Câu trả lời có đúng không vẫn do người kiểm.
- **Mẫu bắt chữ của M4 rất thô.** Người kiểm viết lại câu chữ là né được. Chốt chặn thật là việc cột "chức năng" tách riêng khỏi cột "lực hút".

## Tác dụng phụ và rủi ro

- **Giấy tờ tăng.**
  - `GENERAL_QC.md` dài từ 2,419 lên 3,507 từ (+45%), `ADAPTER.md` từ 3,158 lên 3,464.
  - Với BC–QB: sổ tổn thất thay bảng khoản bất công; bảng khoảnh khắc yếu thay danh sách cũ; bảng Cú đảo chiều thay "một câu về cao trào" và phần lặp của câu hỏi (4)–(6).
  - Thực chất có thêm một bảng (Cú đảo chiều) và nhiều cột hơn. Thể loại không có bảng khoản bất công thì thêm cả sổ tổn thất.
  - Rủi ro: người kiểm dành công điền bảng thay vì phân tích cảnh.
- **Điền cho đủ.** Sổ tổn thất có thể trở thành nhãn như Ledger cũ. Cách giữ: chỉ người kiểm lập sổ, dựng từ màn hình; người viết không có sổ này.
- **Siết quá tay ở M3.** Luật "hụt → phải sửa" có thể khiến người kiểm né bằng cách ghi `một phần`. Cũng có rủi ro người viết tránh cú lật thể chế dù DNA cho phép. Cách giữ: luật chỉ hỏi ai giữ bản lề và người xem thấy gì; có test chứng minh cú lật thể chế vẫn qua.
- **Nhãn bắt buộc** (`Hướng sửa:`, `Vì sao…`) có thể bị điền cho có. Gate chỉ thấy nhãn, không thấy chất lượng lý do.
- **Không thấy rủi ro làm mềm hay giảm sáng tạo** ở phía người viết:
  - không luật nào đòi bớt cường độ;
  - M4 nói rõ không bắt cảnh chuẩn bị hay cảnh tình cảm phải có đối đầu;
  - M5 chỉ đặt thứ tự ưu tiên, vẫn cho thêm quy tắc khi cần.
