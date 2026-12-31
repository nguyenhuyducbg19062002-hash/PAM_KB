# Bước 8 — Sửa kịch bản (một vòng)

**Đọc:** `qc/script-qc.md` (không sửa, không chép lại), các tập trong `episodes/`, thiết kế, `runtime.md`, DNA + `ADAPTER.md` (`tools/dna.py files <MÃ> fix`); nguyên văn các mục DNA gắn với những tập sẽ sửa (`python -B -I tools/dna.py bind <run> --eps <các tập>`; chế độ tự động: runner dán sẵn cho các tập mà mục `phải sửa` nêu). Bản sửa phải còn làm đúng đoạn DNA của tập đó.

1. `draft-1/` không bao giờ đổi. Sửa trên `episodes/` (bản hiện hành).
2. Sửa **mọi** mục `phải sửa` trong một vòng, theo thứ tự ưu tiên. Sửa ở tầng gây lỗi: lỗi cảnh sửa cảnh; lỗi cụm (cụm quyết định thiếu lượt, nhân vật trung tâm bị động ở bước ngoặt, cú lật thiếu cơ sở) **viết lại cả chuỗi cảnh của cụm** thay vì vá một câu cuối; cập nhật thiết kế cho khớp và ghi lý do (runner gửi các đoạn thiết kế đã đổi cho người kiểm đánh giá, `STATUS_AND_GATES.md` §6).
3. Không làm mềm khi sửa (`GENERAL_QC.md` §5): bản sửa không được hạ độ gắt của đối đầu, làm lực cản dễ thông cảm hơn, thay hành động bằng giải thích/thủ tục, chuyển câu hoặc hành động then chốt của nhân vật trung tâm sang người khác (lỗi "ai biết gì" thì sửa bằng một nguồn thông tin nhìn thấy được), hay giảm hậu quả, trừ khi chính điều đó là lỗi đã nêu. Gợi ý của người kiểm làm yếu những điều này thì chọn cách sửa khác giữ được hiệu quả và ghi vào FIX-LOG. Không làm yếu điều đã ghi trong `## Keep`; buộc phải đụng tới thì ghi lý do. Lời thoại mẫu của người kiểm chỉ là gợi ý; trước khi dùng, kiểm không tạo mâu thuẫn mới (nhân vật nói điều chưa biết, lộ twist, trái quy tắc truyện, lệch tập khác).
3b. Lỗi logic (`Hụt: G4` / `G8`): thử trước hành động hay đối đáp, rồi bớt/gộp quy tắc; chỉ thêm quy tắc, thủ tục hay giải thích khi cần để hiểu nguyên nhân thắng–thua (`GENERAL_QC.md` §5 điểm 4). Khoảnh khắc yếu `phải sửa`: đổi cách giao, giữ chức năng; không chèn đối đầu giả khi sức ép, lựa chọn hay thay đổi quan hệ làm được.
4. Cảnh đã dày: ưu tiên cắt, gộp, chuyển, thay. Thêm thì bỏ phần yếu hơn, ghi đã bỏ gì. Cắt vì thời lượng: cắt mô tả và cảnh cầu nối trước; không bỏ một lượt của cuộc đối đầu hay cao trào, trừ khi lượt đó lặp cùng lý lẽ. Không vừa thời lượng mà không làm yếu đối đầu: dừng, báo chủ dự án (mục 5). Sau khi sửa chạy lại `tools/gate.py runtime <run>`.
5. Nếu một chỗ sửa buộc đổi điều IDEA đã ghi, hoặc không sửa hết được trong một vòng mà không làm hỏng điều khác: dừng, liệt kê mục còn lại, báo chủ dự án.
6. Ghi `FIX-LOG.md` mục `## Kịch bản`: mã → tầng → đã sửa gì → ở tập/cảnh nào → đã bỏ gì (nếu có) → quy tắc/thủ tục/giải thích thêm hay bớt (nếu có) → các tập chịu ảnh hưởng.
7. Gửi cho **chính người kiểm ở bước 7** danh sách đó và các tập chịu ảnh hưởng. Người kiểm viết `qc/script-recheck-1.md`.

Sau lần niêm phong cuối không sửa tập, thiết kế hay nhân vật nữa.
