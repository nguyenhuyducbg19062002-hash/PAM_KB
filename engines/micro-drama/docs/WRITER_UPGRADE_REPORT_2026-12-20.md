# Sửa pipeline Writer và tích hợp DNA V2.1 — 20/12/2026

Thực hiện đợt 1, 2, 3 của `docs/WRITER_PIPELINE_AUDIT_2026-12-20.md`, với các điều chỉnh của Owner. Chưa chạy phim hay thiết kế nào bằng AI: **chưa có bằng chứng chất lượng kịch bản tốt hơn.**

## Đã đổi gì

| Nhóm | Thay đổi | File |
|---|---|---|
| V1, V2 | Chọn phương án theo sức hấp dẫn; mô típ quen không phải lý do loại. Bỏ trường bắt buộc "điều họ thật sự cần", "cái giá", "vết thương được khép lại" | thẻ 01, 03, 07 |
| V3 | `RETENTION.md` viết lại cho micro-drama thương mại, dùng chung cho DNA và NONE, không chỉ tiêu | `workflow/RETENTION.md`, `WORKFLOW.md` |
| V7 | Tập chỉ chuẩn bị, kéo dài, lặp thì gộp hoặc bỏ; đọc lại bảng tập như người đang lướt | thẻ 02 |
| V8 | `dna.py catalog <run>` đọc lựa chọn DNA/NONE trong IDEA và chỉ in phép thử còn cần; `dna.py choice <run>` chặn khi `00-intake.md` lệch IDEA; runner gọi sau bước 0 | `tools/dna.py`, `tools/run.py`, thẻ 00 |
| V4, V10 | Sáu gói ở `genres/V2.1/` (chép nguyên byte, không OPTIONAL, không view Director); bảng đăng ký trỏ sang V2.1. Blueprint ghi `Added promise` / `Contribution` cho DNA khác; bước chia tập, viết, hai lượt QC theo dõi đến trang. Writer vẫn chỉ nạp phần của DNA chính | `genres/`, thẻ 01, 02, 03, 05, 07 |
| V5, V6 | Một nơi duy nhất quyết FAIL hay NOTE (thẻ 03); bỏ các luật tự động trái với nó và các chỉ dẫn lỗi thời; không được biện hộ cho chỗ yếu. `gate.py notes <run>` đưa NOTE của Design QC cho người viết, không kèm lý do cho qua, không phải trả lời | thẻ 03, 05, `GENERAL_QC.md`, `STATUS_AND_GATES.md`, `tools/gate.py` |
| V9 | Trang phải tự mang dấu hiệu, trạng thái, tác dụng, giới hạn của cơ chế ở lần đầu và ở chỗ nó đổi hay quyết định hành động; Script QC kiểm điều đó. Kịch bản viết để quay, không phải truyện kể | thẻ 01, 05, 07, 08, `GENERAL_QC.md` G8 |

Giữ nguyên: ba cổng, câu 5 Cổng 1 và luật YPP theo lời Owner, lượt người xem lần đầu, khóa Blueprint, một vòng sửa, số bước và số lượt gọi.

## Đã kiểm bằng kỹ thuật

- 260 test đạt (257 cũ, 9 test cập nhật sang V2.1, 3 test mới).
- 57 thư mục trong `runs/`: kết quả vai trò, `ready`, hai cổng giống hệt trước khi sửa. Hai phim V2.0 (a6-flood, a6-summer) nhận đúng từng byte phần DNA như trước.
- Sáu file DNA V2.1 trùng byte với bản của Owner; `genres/V2/` và V1 không đổi.
- Phần nạp thật của từng bước được dựng bằng chính mã của runner, với phim ba DNA và phim NONE. NONE: không bước nào nhận DNA; RETENTION có ở cả sáu bước.
- Nhận diện lựa chọn DNA thử trên mọi `input.md` đang có: không nhận nhầm phim nào.

## Độ dài chỉ dẫn mỗi bước (ký tự, không kể DNA)

| Bước | Trước | Sau |
|---|---|---|
| Thiết kế | 31.436 | 33.763 |
| Chia tập | 16.968 | 18.817 |
| Kiểm thiết kế | 70.960 | 69.715 |
| Viết (mỗi lô) | 24.317 | 26.940 |
| QC kịch bản | 67.647 | 65.921 |
| Sửa kịch bản | 15.505 | 16.972 |

Phần DNA tăng theo độ dài bản V2.1 (ví dụ phim ba DNA ở bước thiết kế: 4.150 → 5.214). NOTE của kiểm thiết kế thêm khoảng 1.000–4.000 ký tự mỗi lô viết.

## Giả thuyết, chưa kiểm chứng

- Chỉ dẫn mới làm thiết kế kịch tính hơn, ít quy về "vết thương – chữa lành" hơn.
- DNA phụ được cảm nhận thật trên màn hình.
- NOTE giúp người viết sửa chỗ chùng mà không biến thành danh sách phải làm.
- QC bớt biện hộ cho chỗ yếu. Lần siết câu chữ QC ở A6 đã không có tác dụng, nên điều này cần xem ở phim thật.

## Vấn đề còn lại

1. **Giao diện Seedance (chưa sửa, đúng yêu cầu):** `handover.json` chỉ giao `final script.md` và `characters.md`; phía Seedance không có chỗ nhận trạng thái cơ chế. Phim có cơ chế phức tạp phụ thuộc hoàn toàn vào việc trang ghi đủ.
2. Đọc mù của Design QC: chưa làm, theo chỉ đạo.
3. Chỉ dẫn thiết kế và viết dài hơn 8–11%.
4. `genres/V2/XUYEN_KHONG/DNA_V2.0 - Copy.md` (chưa theo dõi bởi git, trùng byte bản gốc) còn đó. Loader đã được sửa để không chọn nhầm bản chép này.
5. `dna.py choice` (chỉnh sau khi Owner yêu cầu xác nhận lại): khóa cứng là `NONE` và các dòng `GENRE:` / `DNA-ROLE:` trong IDEA, cả mã lẫn vai trò. Dòng `DNA:` của IDEA LAB chỉ là đề xuất: Intake quyết vai trò và được bỏ bớt DNA không có vai trò thật. Vẫn chặn khi Intake thêm DNA mà IDEA không nêu, hoặc bỏ hết DNA đã nêu để ghi `NONE`. IDEA viết tên DNA theo cách công cụ không đọc được thì bước 0 tự đọc như trước.
