# Hồ sơ nghiên cứu nâng chất lượng: hướng đã thử và quyết định

Đọc trước khi đề xuất bất kỳ thay đổi nào cho QC, người đọc hay bước viết lại. Không phải thẻ bước, không nạp vào lượt gọi model viết.

## Hướng đã đóng

| Ngày | Hướng | Kết quả | Quyết định của Owner | Bằng chứng |
|---|---|---|---|---|
| 26/12/2026 | Người đọc B hai lượt, thêm vai khán giả | Vai khán giả không thêm giá trị so với viết lại thường | Đóng | `docs/thu_b2_20261226/` |
| 26/12/2026 | Rewrite sáng tạo trước QC | Thắng so mù 4/4 nhưng ở mức nhẹ, $35,15 | Không thành bước bắt buộc | `docs/rewrite_sang_tao_20261226/` |
| 26/12/2026 | Hai thay đổi thẻ Design | Giữ người xem hơn, cảm xúc kém hơn; không đạt | Không triển khai | `docs/thu_design_20261226/` |
| 26/12/2026 | Người đọc B đọc bản cuối | **1/5 chỗ hở, cần 3/5**; $1,03 | **Đóng.** Không thử thêm biến thể thẻ, model, prompt, không tăng số lượt đọc | `docs/thu_b_ban_cuoi_20261226/` |

## Bài học

- Người đọc thấy điều khó tin **đang có** trên trang tốt hơn điều **đã bị cắt mất**. Thêm mắt đọc không chữa được loại thứ hai.
- Trước khi chọn lỗi đối chứng, tra điểm cũ: hai chỗ của r118 đã bị sót 6/6 lượt trước đó.
- Người QC cũ cũng bỏ sót câu ngân hàng bị cắt ở r120 và chỉ nhận ra khi được chỉ đúng chỗ (`runs/r120-baby-shower-i-paid-for/qc/script-recheck-2.md`).

## Trạng thái từ 26/12/2026

- Pipeline production giữ nguyên, gồm hai người đọc A/B ở bản nháp. Tạm dừng nghiên cứu mở rộng QC.
- Tiếp tục IDEA rút gọn. **Chưa kết luận** đó là nguyên nhân duy nhất khiến r120 tốt hơn.

## Theo dõi 3–5 phim production kế tiếp

Chỉ dùng file có sẵn (`draft-1/`, `episodes/`, `qc/`, `FIX-LOG.md`, `runtime.md`). Không gọi thêm model để lấy số liệu, không nhờ Owner đọc hay chấm tiếng Anh. Mỗi lỗi ghi vào đúng một cột:

- **Có từ bản nháp:** chỗ hở đã có trong `draft-1/`.
- **Do sửa hoặc cắt:** `draft-1/` không có, bản cuối có; ghi rõ do cách sửa hay do cắt thời lượng.
- **Chất lượng sáng tạo:** không sai logic nhưng yếu về sức hút hay cảm xúc. Không gọi là lỗi.

| Phim | Có từ bản nháp | Do sửa hoặc cắt | Chất lượng sáng tạo |
|---|---|---|---|
| r120 (mốc so sánh, không tính vào 3–5 phim) | Renée nghi mà vẫn chốt với Jasmine; gốc là vòng sửa thiết kế O1. Đã sửa | Mất câu ngân hàng ở Ep8 khi cắt từ 35,0 xuống 33,0 phút. Đã sửa | Ep8 dày điều khoản (R7) |
| r121 (phim 1) | 10 mục (R1–R5, R7, R14–R17), chủ yếu thiếu nguyên nhân hoặc gieo muộn. Đã sửa | Hai chỗ mất nhẹ do cắt 35,1 → 32,8 phút (R24, R25), để nguyên | Nửa đầu Ep7 nhiều số; giọng thoại đều tay (R8) |
| r122 (phim 2) | 9 mục (R1–R3, R13–R18), chủ yếu thiếu nguyên nhân hoặc gieo muộn. Đã sửa | Không thấy; vòng sửa làm phim dài thêm 37,7 → 39,5 phút, Owner nhận 39,5 | Ep12 nhiều việc sắp xếp (R4); giọng thoại đều tay (R7) |
| r123 (phim 3) | 8 mục (R1–R4, R8, R14–R16), chủ yếu thiếu nguyên nhân hoặc gieo muộn. Đã sửa | R23 (ảnh 3 triệu lượt thích) do cách sửa R15, để nguyên | Ep8 dễ lướt nhất (R5) |

Chỉ đề xuất cải tiến khi cùng một nhóm lỗi lặp lại ở nhiều phim và có bằng chứng trích được.
