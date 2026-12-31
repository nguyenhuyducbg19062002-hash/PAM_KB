# Bước 8 — Sửa kịch bản (một vòng)

**Đọc:** `qc/script-qc.md` (không sửa, không chép lại), các tập trong `episodes/`, thiết kế (kể cả `mechanics.md` nếu có), `runtime.md`, file thể loại của bước sửa (`tools/dna.py stage-files <run> fix`); nguyên văn các mục DNA gắn với những tập sẽ sửa (`python -B -I tools/dna.py bind <run> --eps <các tập>`; chế độ tự động: runner dán sẵn cho các tập mà mục `phải sửa` nêu). Bản sửa phải còn làm đúng đoạn DNA của tập đó.

1. `draft-1/` không bao giờ đổi. Sửa trên `episodes/` (bản hiện hành).
2. Sửa **mọi** mục `phải sửa` trong một vòng, nặng trước. Sửa ở tầng gây lỗi: lỗi cảnh sửa cảnh; lỗi cụm (cụm quyết định thiếu lượt, nhân vật trung tâm bị động ở bước ngoặt, cú lật thiếu cơ sở, khoản trả hụt lời hứa) **viết lại cả chuỗi cảnh của cụm** thay vì vá một câu cuối; cập nhật thiết kế cho khớp và ghi lý do. Mục `ghi nhận` không phải việc phải làm; tiện tay thì sửa khi đang ở đúng cảnh đó.
3. Không làm mềm khi sửa: không hạ độ gắt của đối đầu, không làm lực cản dễ thông cảm hơn, không thay hành động bằng giải thích hay thủ tục, không chuyển câu hoặc hành động then chốt của nhân vật trung tâm sang người khác, không giảm hậu quả, trừ khi chính điều đó là lỗi đã nêu. Gợi ý của người kiểm làm yếu những điều này thì chọn cách sửa khác giữ được hiệu quả. Không làm yếu điều trong `## Keep`; buộc phải đụng tới thì ghi lý do. Lời thoại mẫu của người kiểm chỉ là gợi ý; trước khi dùng, kiểm không tạo mâu thuẫn mới.
4. Lỗi logic: thử trước một hành động hay câu đối đáp làm nguyên nhân hiện ra, rồi bớt hoặc gộp quy tắc; chỉ thêm quy tắc, thủ tục hay giải thích khi cần để hiểu nguyên nhân thắng–thua.
5. Cảnh đã dày: ưu tiên thay, gộp, cắt phần yếu hơn. Chỉ cắt vì thời lượng khi `runtime.md` báo **VƯỢT**, theo thứ tự: giải thích lặp → cầu nối và nơi chốn gộp được → việc phụ không mang khoản trả; câu thoại có giá trị để sau cùng. Không cắt lượt đối đầu, phản ứng, câu mang sức nặng cảm xúc, hình ảnh của một khoản trả, sức kéo mở phim ở đầu Ep1, hay kênh duy nhất đưa tới người xem một điều họ cần. Không vừa mà không làm yếu đối đầu: dừng, báo chủ dự án.
6. Đổi một cảnh thì xem Scene Intent ngay trong cảnh đó còn đúng không; không còn đúng thì sửa hoặc bỏ. Lỗi "chỉ Scene Intent nói ra" sửa ở cảnh.
7. Một chỗ sửa buộc đổi điều IDEA đã ghi, hoặc không sửa hết được trong một vòng mà không làm hỏng điều khác: dừng, liệt kê mục còn lại, báo chủ dự án.
8. Sau khi sửa chạy lại `tools/gate.py runtime <run>` (chế độ tự động: runner chạy). Ghi `FIX-LOG.md` mục `## Kịch bản`: mã → đã sửa gì → ở tập/cảnh nào → các tập chịu ảnh hưởng.
9. Gửi cho **chính người kiểm ở bước 7** danh sách đó (chế độ tự động: runner gửi). Người kiểm viết `qc/script-recheck-1.md`.

Sau lần niêm phong cuối không sửa tập, thiết kế hay nhân vật nữa.
