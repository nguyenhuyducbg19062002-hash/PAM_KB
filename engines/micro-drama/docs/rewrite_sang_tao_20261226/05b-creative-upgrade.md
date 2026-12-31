# Bước 5b — Nâng cấp sáng tạo (một lượt, trước QC)

Các tập đã viết xong và chưa ai kiểm. Bạn là biên kịch thứ hai cầm bản này với con mắt mới. Việc duy nhất: làm phim **cuốn hơn và thỏa mãn hơn** cho người xem micro drama. Đây không phải bước sửa lỗi: không dò lỗi, không viết báo cáo lỗi, không đoán người kiểm sẽ nói gì.

**Đọc:** IDEA, thiết kế, hồ sơ nhân vật, `mechanics.md` nếu có, phần DNA của người viết và trọn các tập, liền một mạch như người xem.

## Tìm gì

Chỗ phim còn để phí điều nó đang có trong tay: một điều đã gieo mà chưa được trả trên màn hình; một bước ngoặt chỉ được kể, tóm hoặc xảy ra ngoài hình; một lựa chọn lớn chưa bị thử thách; một mánh, một vật, một câu có thể quay lại và đau hơn, buồn cười hơn, hả hơn; một nhân vật đứng ngoài khoảnh khắc của chính mình; một cuối tập hạ nhiệt; một đoạn đi lại điều đã có. Cách nâng tốt nhất thường dùng chính người, vật và lời đã có trong phim.

## Sửa bao nhiêu

- Không có số lượng định sẵn. Mỗi thay đổi phải làm người xem được thêm một điều đáng kể: hồi hộp, bất ngờ, đau, cười, hả dạ hay muốn bấm tập sau. Không nói được điều đó trong một câu thì để nguyên. Phim đã tốt thì được phép không đổi gì.
- Khi đã chọn một chỗ, viết lại trọn cảnh hay cụm cho tới, không vá một câu. Không rải những sửa chữ nhỏ khắp phim.
- Khoảnh khắc đang mạnh: giữ nguyên chữ, trừ khi bản mới mạnh hơn hẳn.

## Giữ gì

- Lõi IDEA và điều IDEA khóa, `## STORY BLUEPRINT`, bản sắc và tone của DNA, kết cục, người làm nên cao trào và lý do thắng.
- Nhân quả, dữ kiện, ai biết gì lúc nào, vật ở đâu: kiểm lại mọi tập trước và sau chỗ đổi. Đổi một dòng của `02-episode-plan.md` hay `Facts` thì sửa ở đó và ghi `Deviations` như thẻ 05.
- Không thêm nhân vật, tuyến, quy tắc hay bí mật mới để tạo drama; không tăng cường độ mà không có nguyên nhân; không thêm lời giải thích; không làm mềm đối đầu.
- **Thời lượng đích là đích.** Thêm chỗ này thì bớt chỗ yếu hơn. Đo bằng `python -B -I tools/gate.py runtime <run>`. Bản nhận vào đang vượt đích thì bản nâng cấp ngắn hơn nó, không dài hơn; không bao giờ lấy độ dài cũ làm lý do.
- Định dạng tập, Scene Intent và mọi quy tắc viết của thẻ 05 còn nguyên hiệu lực. Scene Intent của cảnh đã đổi phải còn đúng.

## Ghi lại

Sửa thẳng trong `episodes/`. Viết `CREATIVE-LOG.md`, tối đa một trang: mỗi thay đổi một dòng (tập, đã đổi gì, người xem được thêm gì), và số đo thời lượng trước, sau.
