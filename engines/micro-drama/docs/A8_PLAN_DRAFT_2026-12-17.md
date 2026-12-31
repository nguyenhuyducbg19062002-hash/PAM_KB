# A8 · Kế hoạch kiểm chứng bằng đầu ra thật (BẢN NHÁP, chưa duyệt)

Ngày 17/12/2026. Chưa triển khai, chưa gọi AI, chưa render. Viết khi **chưa nhận được file handoff** của Owner, nên có thể phải sửa.

## 1. A8 phải trả lời gì

Một quyết định: **có đưa V2 vào production (A9) không?** Cần ba câu trả lời.

1. Kịch bản V2 có hấp dẫn ít nhất bằng V1 không?
2. Seedance sau P5 và A7 có ra video đủ tốt để đăng không?
3. Chi phí, thời gian và việc sửa tay có giảm không?

Tách câu 1 và câu 2, vì một phim duy nhất không cho biết lỗi do kịch bản hay do video.

## 2. Mốc so sánh đã có, không tốn thêm tiền

| Số đo | Phim 45 (V1) | Phim 44 (V1) | P1 (V2) |
|---|---|---|---|
| Chi phí viết kịch bản (quy đổi API) | $38,30 | $30,85 | $18,24 |
| Thời gian mô hình viết | 94 phút | 81 phút | 56 phút |
| Thời lượng ước tính | 25,2 phút | 28,3 phút | 30,0 phút |
| Thời lượng phim thật | 23,5 phút | 34,6 phút | chưa có |
| Clip trên máy | 52, gồm 1 bản `_v2` | 83, gồm 7 bản `_v…` | chưa có |
| Dòng prompt khác bản gốc trước khi render | 26 (10 ảnh, 16 video) | chưa đếm | chưa có |

Các phim khác IDEA và độ dài, nên đây là mốc tham khảo, không phải bằng chứng V2 rẻ hơn. P2 chỉ đo được $10,49 cho phần từ bước viết, không so được với cả phim. Bản render hỏng có thể đã bị xóa, nên số làm lại thật có thể cao hơn. Phim dựng có thể có phần thêm vào khi hậu kỳ.

## 3. Các bước

### Bước 0. Xem lại phim 45 (không tốn tiền AI hay render)
Owner ghi những chỗ khó chịu nhất trong `tap 45.mp4` kèm mốc giây. Tôi truy mỗi chỗ về đúng lớp: kịch bản, ảnh, prompt, model hay dựng. Đây là danh sách lỗi thật để so với bước 1.

### Bước 1. Video: P2, *The Summer of the Lake Queen*
1. Chạy Seedance cho **cả phim** tới khi ra prompt. Đo được chi phí thật, và không phải làm lại nếu đi tiếp.
2. Chỉ render **Tập 1 và Tập 10–11**: mở phim và cao trào.
3. Không sửa tay prompt trước lượt render đầu. Sửa tay sẽ che lỗi hệ thống.
4. Owner xem rồi quyết làm nốt hay dừng.

Vì sao P2: đã có niêm phong, không cần sửa. Phim có giọng trong đầu, giọng radio và một người ở hai độ tuổi, đúng những chỗ P5 vừa sửa.

### Bước 2. Kịch bản: viết lại IDEA 45 bằng V2
- Chạy trọn bằng bản chỉ dẫn cuối, trong lab; cấm đọc lượt chạy cũ. Bỏ r045 khỏi dữ liệu so trùng nếu có, kẻo cổng Originality chặn vì giống chính nó.
- Người đọc mù so kịch bản này với kịch bản V1 của phim 45: cùng IDEA, đảo thứ tự X/Y.
- Không render. Đây là cách duy nhất trong kế hoạch so V1 với V2 mà không lẫn khác biệt về IDEA.
- Kiểm kèm bốn bảo lưu của A6: chỉ dẫn cuối, vòng sửa, phim nhiều DNA, và Trùng sinh có kéo về "buông kiểm soát" không.
- So nhận xét lúc QC đọc lần đầu với kết luận cuối, xem điểm yếu có bị biện hộ không.

### Bước 3. Chỉ khi bước 1 và 2 đều ổn
Làm trọn một phim và đăng. Tỷ lệ giữ chân người xem là bằng chứng duy nhất đủ mạnh về sức hút.

## 4. Tiêu chí, chốt trước khi chạy

| | Đi tiếp | Dừng |
|---|---|---|
| Video | Owner thấy đoạn render đủ mức đăng; không có lỗi làm người xem hiểu sai chuyện | Diễn xuất hoặc kể chuyện bằng hình kém rõ so với phim 45 |
| Kịch bản | Đa số người đọc thấy V2 ngang hoặc hơn ở mở phim, cao trào, muốn xem tiếp | Đa số thấy V2 kém rõ |
| Vận hành | Số dòng phải sửa tay thấp hơn 26; chi phí viết không cao hơn $38,30 | Cần sửa tay nhiều hơn phim 45 |

**Khi gặp lỗi:** chỉ đề xuất sửa pipeline nếu lỗi lặp lại ở ít nhất hai cảnh độc lập và đã rõ lớp gây ra. Lỗi đơn lẻ thì ghi lại, không thêm quy tắc.

## 5. Phản biện

1. **P2 không phải kịch bản mạnh nhất.** Người đọc mù chấm cao trào 7, kết 6; P1 được 8 và 8. Vì vậy không dùng bước 1 để kết luận về sức hút của V2. P1 có mưa đêm, lũ và đám đông trên cầu, nên lỗi giới hạn của model sẽ lẫn với lỗi pipeline.
2. **Bước 1 không có nhóm đối chứng.** Nó trả lời "đủ tốt chưa", không trả lời "P5 và A7 tốt hơn bao nhiêu".
3. **Mỗi bước chỉ một mẫu.** Kết quả có giá trị định hướng.
4. **Người đọc mù là AI**, có thể cùng điểm mù với người viết và QC. Chỉ khán giả thật mới chốt được.
5. **Tôi không đánh giá được diễn xuất, giọng nói và nhịp phim.** Tôi xem được ảnh tĩnh trích từ video; phần còn lại cần Owner hoặc người trong nhóm xem.
6. **Bốn DNA V2 khác và phim không DNA chính vẫn chưa chạy trọn.** Nếu A8 đạt, nên bật V2 theo từng thể loại đã thử, không bật cả sáu.

## 6. Chi phí ước tính

| Khoản | Ước tính | Căn cứ |
|---|---|---|
| Bước 0 | $0 | chỉ trích ảnh tĩnh |
| Bước 1, phần AI | $40–60, **độ tin thấp** | suy từ lab A7, khoảng $0,33 mỗi phân đoạn cho Director; Contract và thiết kế ảnh chưa đo trọn phim |
| Bước 1, render | khoảng 20 clip cộng ảnh tham chiếu | cần Owner cho đơn giá |
| Bước 2 | $20–35 | P1 $18,24 với một DNA; IDEA 45 dùng ba DNA; cộng người đọc mù |

Giá AI là giá API quy đổi, không phải tiền thực trả.

## 7. Mức độ chắc chắn của dữ liệu

- **Đã kiểm trực tiếp:** sao lưu P1/P2, cổng của hai lượt chạy, thời lượng và số clip, chi phí trong nhật ký, trạng thái hai repo.
- **Do các phiên Claude trước báo cáo:** kết quả lab A7, điểm của người đọc mù. 26 dòng khác bản gốc là số đếm được; việc chúng là bản sửa tay là suy luận.
- **Chưa kiểm chứng:** chất lượng ảnh và video từ prompt mới, sức hút với khán giả, ưu thế của Writer V2, QC bắt được kịch bản nhạt.
