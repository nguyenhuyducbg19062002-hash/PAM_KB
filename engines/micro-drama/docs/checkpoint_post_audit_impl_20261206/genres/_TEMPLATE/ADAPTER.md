# ADAPTER — <MÃ> (<Tên>) · DNA <phiên bản>

File này không thay DNA; nó chỉ nói mỗi bước dùng chung phải lấy mục nào của DNA và quyết định gì. DNA và adapter khác nhau thì DNA thắng.

## A. Nguyên tắc nạp
- Phân tầng của DNA (bắt buộc / thường gặp / tùy chọn) — chép đúng ranh giới, ghi số mục. Người kiểm dùng ranh giới này cho `## Bản đồ lời hứa` (`GENERAL_QC.md` §0).
- Những gì DNA cấm làm mềm.
- Thứ tự khi IDEA mâu thuẫn với cơ chế bắt buộc của DNA: dừng hỏi chủ dự án.

## B. Bước 0 — Nhận diện và vai trò
- Nhận diện: động cơ chính nào thì thuộc thể loại này; mô típ nào không đổi thể loại (`tools/dna.py catalog` in mục này cho bước 0 và người kiểm).
- Phép thử bản sắc (mã mục = `identity` của manifest). DNA tự định nghĩa mức chi phối thì trỏ mã và ánh xạ sang chính / đồng chi phối / bổ trợ / lớp vỏ; không định nghĩa thì ghi rõ.
- Ranh giới và phối hợp với DNA khác (mã mục).

## C. Bước 1 — Thiết kế (mục `## DNA` của `01-story-design.md`)
- Bảng: việc phải quyết → mã mục DNA (theo `manifest.json` → `sections`). Không tóm tắt luật của DNA: người viết đọc nguyên văn mục được trỏ. Quyết định phải nằm trong cụm/chuỗi lượt/hồ sơ nhân vật.
- Một dòng "Cơ chế đặc biệt (`mechanics.md`)": các mục DNA quyết nội dung của hồ sơ cơ chế (quy luật, cách hiện, khai thác, phát triển, giới hạn), và DNA có buộc phải có hồ sơ không.
- Một dòng "Hình ảnh kể chuyện" khi DNA có phần Visual Storytelling: trỏ mã mục của phần đó; mục được chọn đi qua `DNA-USE` → cột `DNA (mục)` → `bind`, không vào `bind_always`.

## D. Bước 2 — Chia tập
- Cột `DNA (mục)` của bảng tập: mục DNA nào thường gắn với loại tập nào (chỉ trỏ mã).
- Cụm nào của thể loại cần chỗ, vì sao (trỏ mục DNA về tác dụng kỳ vọng nếu DNA có).

## E. Bước 5 — Viết
- Không chép luật viết của DNA vào đây. Chỉ dẫn thể loại cho từng tập là nguyên văn các mục gắn với tập (`tools/dna.py bind`) cộng các mục trong `bind_always.write` của manifest.

## F. Kiểm thiết kế và QC kịch bản — lớp 2
- File chuẩn lớp 2 người kiểm phải đọc toàn văn.
- Các bảng lớp 2 (thang điểm của thể loại nếu có; bảng DNA: cơ chế bắt buộc → thực hiện ở đâu; bẫy làm nhạt).
- Bảng DNA: mỗi cơ chế bắt buộc → `đủ / một phần / thiếu` kèm cảnh yếu nhất; `đủ` chỉ khi cảnh tạo được tác dụng, không chỉ có mặt.
- Phân loại phát hiện lớp 2 (cái gì là `phải sửa`, cái gì không phải lỗi).
- Chống làm mềm, bản thể loại: những gì DNA coi là sức mạnh của thể loại (không được QC đề xuất làm nhẹ), giới hạn mà chính DNA đặt ra (trích mục), và danh sách câu hỏi kiểm làm mềm khi kiểm lại bằng thuật ngữ của thể loại.
- Điều kiện chặn lớp 2, nguyên văn.
