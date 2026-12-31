# Bước 0 — Nạp IDEA và DNA

**Mục đích:** biết chắc truyện này thuộc thể loại nào, DNA nào được nạp, IDEA đã khóa gì và để mở gì. Không thiết kế truyện ở bước này.

## Làm gì

1. Lưu IDEA nguyên văn vào `input.md` (nếu chưa có). Dòng lệnh kiểu `/run --through outline` trong IDEA chỉ là định dạng.
2. **Xác định thể loại** theo thứ tự:
   - IDEA (hoặc chủ dự án) ghi rõ `GENRE: <MÃ>` → dùng đúng mã đó.
   - Không ghi → đọc IDEA, đối chiếu `genres/registry.json` và mục "Nhận diện" trong `ADAPTER.md` của từng DNA có sẵn; chọn một mã và viết lý do bằng chính chi tiết của IDEA. Nếu động cơ chính của truyện khớp một thể loại trong `known_without_dna`, chọn mã đó (không chọn DNA gần giống). Không chắc giữa hai mã → dừng, hỏi chủ dự án.
3. Chạy `python -B -I tools/dna.py resolve <MÃ>`.
   - Mã 0: ghi đường dẫn, mã băm, dòng đầu từng file vào `run.json` và `00-intake.md`. Lượt chạy mới: `run.json` có thêm `"performance_map": 1` và `"started": "<thời điểm ISO>"` (chế độ tự động: runner ghi). Dấu này phân biệt phim mới (bắt buộc có Performance Map, `workflow/PERFORMANCE_MAP.md`) với lượt chạy cũ.
   - Mã 3 (thể loại chưa có DNA), 4 (mã lạ), 5 (pack hỏng): **dừng toàn bộ workflow**, báo nguyên văn thông báo của công cụ cho chủ dự án. Không dùng DNA khác, không chạy "tạm" không DNA.
4. Thời lượng đích: lấy từ IDEA; không có thì 30–40 phút và ghi rõ là mặc định.

## Đầu ra: `00-intake.md` (ngắn)

- **Thể loại và DNA:** mã, cách xác định (IDEA ghi / suy ra + lý do), file đã nạp và mã băm.
- **Lời hứa cảm xúc** IDEA đưa ra, bằng lời của IDEA: người xem sẽ muốn gì, chờ gì.
- **Đã khóa:** những gì IDEA ghi rõ (khoảnh khắc bắt buộc, kết cục, ai làm bước nào, CẤM). Ghi đúng ý IDEA, không thêm.
- **Để mở:** những gì IDEA không nói. Đây là chỗ các bước sau được sáng tạo; không coi là ô trống phải lấp ngay.
- **Mâu thuẫn hoặc điểm mờ** trong IDEA (nếu có) và cách xử lý: sửa được bằng cách đọc kỹ IDEA thì ghi; phải đổi điều IDEA đã ghi thì dừng hỏi.
- **Thời lượng đích.**

IDEA ngắn là hợp lệ. Không bắt IDEA có sẵn nhân vật phụ, twist, cảnh hay kết quả chi tiết.

## Phần thể loại

Đọc mục "Bước 0" trong `ADAPTER.md` của DNA đã nạp và làm theo.
