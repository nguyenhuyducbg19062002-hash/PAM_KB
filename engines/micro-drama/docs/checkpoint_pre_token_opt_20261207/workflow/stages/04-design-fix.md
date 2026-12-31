# Bước 4 — Sửa thiết kế (một vòng)

**Đọc:** `qc/design-check.md` (đọc, không sửa, không chép lại), các file thiết kế (kể cả `mechanics.md` nếu có), file thể loại của bước sửa (`tools/dna.py stage-files <run> fix`; khi bộ đó nhẹ hơn bộ của bước 1 thì đọc bộ của bước 1: `stage-files <run> design`, vì bước này sửa thiết kế); mục DNA mà một `phải sửa` nêu: đọc đúng dòng của file DNA theo `tools/dna.py sections <MÃ>`.

1. Sao lưu `01-story-design.md`, `characters.md`, `02-episode-plan.md` (và `mechanics.md` nếu có) nguyên byte vào `backup-pre-design-fix/` (chế độ tự động: runner đã sao lưu; không ghi vào thư mục đó).
2. Sửa **mọi** mục `phải sửa`, theo thứ tự ưu tiên trong `STATUS_AND_GATES.md`. Mỗi chỗ sửa phải đổi điều xảy ra (cụm, lượt, ai làm gì, ai mất gì) hoặc chuyển nó đi; đổi nhãn không tính. Mục `cần xác minh`: bổ sung đúng thông tin còn thiếu vào thiết kế. Mục `lựa chọn sáng tạo` không phải việc phải làm. Mục `kiểm ở bước sau` sẽ được chuyển cho người viết tập.
   - Lỗi logic (`Hụt: G4` / `G8`): thử trước một hành động hay câu đối đáp làm nguyên nhân hiện ra, rồi tới bớt hoặc gộp một quy tắc; chỉ thêm quy tắc, thủ tục hay giải thích khi hai cách kia không đủ để hiểu nguyên nhân thắng–thua (`GENERAL_QC.md` §5 điểm 4). Gợi ý của người kiểm thêm quy tắc mà một hành động làm được thì chọn hành động.
   - Khoảnh khắc yếu `phải sửa`: đổi cách giao, giữ chức năng; không chèn đối đầu giả vào cảnh chuẩn bị hay cảnh tình cảm nếu một sức ép, lựa chọn hay thay đổi quan hệ làm được việc đó.
   - Khoản trả hụt lời hứa (`Hụt: lời hứa`, hay khoản IDEA/cốt lõi DNA hứa chỉ được trả `một phần`): được thiết kế lại cả chuỗi sự kiện của khoản trả đó (cụm, lượt, ngân sách), không chỉ vá một dòng. Trả tương xứng không có nghĩa là cường điệu (`GENERAL_QC.md` G6 "lệch cường độ").
3. Không làm mềm khi sửa (`GENERAL_QC.md` §5): bản sửa không được hạ độ gắt của đối đầu, làm lực cản dễ thông cảm hơn, thay hành động bằng giải thích/thủ tục, chuyển câu hoặc hành động then chốt của nhân vật trung tâm sang người khác (lỗi "ai biết gì" thì sửa bằng một nguồn thông tin nhìn thấy được), hay giảm hậu quả, trừ khi chính điều đó là lỗi đã nêu. Gợi ý của người kiểm làm yếu những điều này thì chọn cách sửa khác giữ được hiệu quả và ghi vào FIX-LOG.
4. Không sửa bảng cam kết cho khớp thiết kế: trạng thái cam kết phải phản ánh điều thiết kế thực sự làm. Nếu một chỗ sửa buộc đổi điều IDEA đã ghi: dừng, hỏi chủ dự án.
5. Sửa xong kiểm lại ngân sách thời lượng trong `02-episode-plan.md`; có `mechanics.md` thì `python -B -I tools/mechanics.py lint <run>` phải sạch.
6. Viết `FIX-LOG.md` mục `## Thiết kế`: mã → đã sửa gì → ở file/mục nào → quy tắc/thủ tục/giải thích thêm hay bớt (nếu có) → các cụm/tập bị ảnh hưởng. Không chép lại hay diễn giải trạng thái của người kiểm.
7. Gửi cho **chính người kiểm ở bước 3** danh sách đó (chế độ tự động: runner làm việc này). Người kiểm viết `qc/design-recheck-1.md`.

Sau lần niêm phong cuối không sửa thiết kế nữa. Còn mục mở sau kiểm lại: cổng đóng, dừng, báo chủ dự án.
