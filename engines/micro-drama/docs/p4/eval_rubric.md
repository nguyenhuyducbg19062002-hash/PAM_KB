# Thang chấm độc lập kết quả P4

Người chấm là Agent mới, không biết lượt chạy nào dùng mấy DNA ngoài những gì file ghi, không đọc báo cáo QC của pipeline (`qc/`), không nhận lời tự đánh giá của người viết.

## Đọc

1. `input.md` (IDEA), `01-story-design.md`, `characters.md`, `02-episode-plan.md`, `mechanics.md` nếu có; với phim đã viết: `episodes/` và `performance/`.
2. DNA chính và mọi DNA đồng chi phối: toàn văn (`genres/<PACK>/*_DNA_*.md`). DNA bổ trợ: các mục trong dòng `DNA-USE` của thiết kế (`python -B -I tools/dna.py excerpt <PACK> <mục…>`), và bất kỳ mục nào khác bạn nghi đã bị bỏ sót.

## Chấm (1–10, mỗi điểm có dẫn chứng: tên file + đoạn trích ngắn hoặc số tập/cảnh)

| Tiêu chí | Câu hỏi |
|---|---|
| Logic | Nhân quả có đứng được không? Quyết định của nhân vật có lý do trong truyện, không do tác giả cần? |
| Liên tục | Sự thật, luật cơ chế, trạng thái nhân vật có giữ được từ đầu tới cuối? Có mâu thuẫn giữa các file? |
| Sáng tạo | Có lựa chọn bất ngờ mà vẫn đúng? Hay chỉ là mẫu quen thuộc của thể loại? |
| Cường độ | Mỗi cụm có sức ép thực sự và tăng dần? Đỉnh có tương xứng với lời hứa? |
| Độ sâu khai thác cơ chế | (bỏ qua nếu phim không có cơ chế) Cơ chế có tạo ra cách thắng, cách thua, lựa chọn và giá trị mới qua từng giai đoạn, hay chỉ lặp một công dụng? Có giới hạn nào được thêm chỉ để làm yếu nhân vật, không có nguồn? |
| Mật độ giá trị | Mỗi tập có đổi thế, lộ thông tin, hay trả một mong chờ? Có tập độn? |
| Trung thành DNA theo vai trò | DNA chính và đồng chi phối: các mục bắt buộc có được thiết kế thật không (không chỉ gọi tên)? DNA bổ trợ: chức năng đã chọn có làm việc, và phần không chọn có bị ép vào không? Có nguyên lý quan trọng của DNA nào bị bỏ sót? |
| Giữ IDEA | Mọi yêu cầu tường minh của IDEA có mặt và đủ sức nặng? |

## Viết

Một file báo cáo (đường dẫn được giao), tiếng Việt: bảng điểm, mỗi tiêu chí 2–4 câu dẫn chứng; ba điểm mạnh nhất; ba lỗi nặng nhất (ghi rõ lỗi do thiết kế/kịch bản hay do cách pipeline nạp DNA, nếu nhận ra được); một câu kết luận chung. Không sửa file nào khác.
