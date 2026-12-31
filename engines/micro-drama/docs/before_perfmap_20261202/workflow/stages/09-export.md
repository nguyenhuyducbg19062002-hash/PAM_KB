# Bước 9 — Xuất và báo cáo

1. `python -B -I tools/gate.py check <run> --gate script` → ghi nguyên văn kết quả.
2. `python -B -I tools/gate.py assemble <run>` → ghép `final script.md` (phần đầu: tên phim, thể loại, logline tiếng Anh, danh sách nhân vật chính + các tập, ngăn cách bằng `---`) và `export/<Title>-Full-Script.md` (thêm dòng `QC gate: OPEN · <kết luận đã niêm phong>` hoặc `CLOSED · <lý do>`). Cổng đóng vẫn xuất được file để đọc, nhưng không được ghi là đã đạt.
3. Viết `REPORT.md` (tiếng Việt, một trang): kết quả cổng + dòng kết luận đã niêm phong chép nguyên; đường dẫn tuyệt đối tới thư mục chạy, `episodes/`, `final script.md`, `export/`, `qc/`; thể loại và DNA đã nạp (mã băm); số tập, thời lượng ước tính (ba số, kèm giả định); kết luận nội dung của người kiểm lớp 1 và lớp 2; "Đủ dữ liệu chuyển sang storyboard / Thiếu dữ liệu ở cảnh …"; đã sửa gì và kết quả kiểm lại; các mục `kiểm ở bước sau` lấy từ `python -B -I tools/gate.py carry <run>` (mã, phép kiểm, tiêu chí, nơi tiếp nhận; chưa kiểm, không phải đã đạt); cam kết IDEA nào không còn `kept` và lý do; rủi ro còn lại. Cổng đóng: ghi **chưa đạt để chốt sản xuất** và liệt kê từng mục mở.

Cổng mở hay validator PASS không có nghĩa kịch bản hay hoặc sẵn sàng sản xuất.
