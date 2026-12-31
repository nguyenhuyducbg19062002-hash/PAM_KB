# Prompt thử A–D, cảnh EP01-S2-B (THE HOUSE I GAVE YOU)

Làm cho audit 15/12/2026. Chưa render bản nào trong gói này. Pipeline và phim không bị sửa.

## Bốn bản

| File | Là gì | Ai viết phần diễn xuất |
|---|---|---|
| `A.txt` | Acting V2 hiện tại. Giống từng byte prompt pilot đã render | Đạo diễn AI điền form, compiler rút gọn |
| `B.txt` | Đạo diễn tự do, viết lời tự nhiên, **có** Performance Map cả phim | AI, không form, không giới hạn số chữ |
| `C.txt` | Như B, **không có** Map | AI, cùng model, cùng lời giao việc |
| `D.txt` | Bản sửa tay Owner đã đánh giá tốt hơn. Giống từng byte `docs/p0_hand_prompts/EP01-S2-B_v2.txt` | Người |

`du-phong/B2.txt` và `C2.txt` là lần viết thứ hai của B và C, với đúng đầu vào cũ. Chúng cho biết AI tự dao động bao nhiêu giữa hai lần viết. Không dùng chúng để chọn bản đẹp hơn thay cho B hoặc C.

`dau-vao-B-C/` là toàn bộ đầu vào của B. C nhận đúng các file đó, trừ `Performance-Map.md`.

## Ảnh tham chiếu, đúng thứ tự

| @Image | Ảnh |
|---|---|
| 1 | CHAR-VIVIAN |
| 2 | CHAR-LORETTA |
| 3 | CHAR-BREE |
| 4 | LOC-HABERSHAM-FRONT |
| 5 | PROP-WAIVER |

Gói này không kèm file ảnh. Dùng đúng bộ ảnh Owner đã dùng khi render bản V2 và bản sửa tay.

## Thông số render, giống nhau cho cả bốn

- Seedance 2.5, chế độ reference, 16:9, 720p, có âm thanh.
- Route 888api-30img, render 30 s (phim 29 s).
- 2 lượt mỗi bản, tổng 8 render. Nếu đặt được seed: một seed chung cho cả bốn bản ở lượt 1, một seed chung khác ở lượt 2. Nếu không đặt được, ghi lại điều đó.
- Nếu đã có video cũ của A và D với đúng ảnh và thông số này, có thể dùng lại làm một lượt. Ghi rõ là video cũ.

## Những gì giống và khác (đã kiểm bằng máy)

Cả bốn bản giống nhau từng chữ ở: hai câu thoại, 11 shot cùng mốc giây và cỡ cảnh, mọi dòng Camera, câu tóm tắt đầu clip, dòng Throughout.

| | A | B | C | D |
|---|---|---|---|---|
| Số từ | 1.073 | 1.728 | 1.715 | 1.175 |
| Ảnh và thứ tự ảnh | như nhau | như nhau | như nhau | như nhau |
| Dòng "Guest (no image)" | có | có | có | **không** |
| Opening state | gốc | gốc | gốc | thêm "No one changes place in this clip." |
| Câu nối clip trước | có chỉ dẫn diễn | chỉ còn "Loretta tips the uncapped pen toward Vivian." | như B | như B |
| Dòng Audio (tiếng khách) | murmur | AI tự viết | AI tự viết | scoffs, snickers, murmur |
| Hành động gốc của shot | gốc | gốc | gốc | **viết lại ở shot 1, 3, 4, 6, 7, 8, 10, 11** |

Vì vậy:

- **B so với C** là phép so sạch nhất. Khác biệt duy nhất ở đầu vào là Map.
- **A so với B/C** đo cả cơ chế diễn xuất hiện tại: Performance DNA, form, validator, giới hạn số chữ và compiler. Nó không cho biết riêng phần nào có lỗi. B/C còn dài hơn A khoảng 60%.
- **D không phải bản chỉ đổi giọng.** D đổi cả hành động, đám đông và một câu khóa vị trí. Dùng D làm mức cần đạt.
- Shot 11 của D ghi Vivian nhìn lần lượt từng khuôn mặt sau Loretta. Kịch bản không có việc này.

## Điều đã thấy trên giấy, trước khi render

Cả B, C, B2, C2 đều chọn lối diễn tiết chế: giọng Loretta ngọt và không bao giờ cao, khách thương hại chứ không hùa, "honey" nói thật lòng. D thì ngược lại: mỉa mai, to dần, khách cười khẩy, "honey" khinh thường. Nghĩa là **bỏ form chưa chắc đủ để ra bản D**. Nếu video xác nhận điều này, đầu vào còn thiếu là ý đồ cảm xúc của cảnh và kiến thức thể loại, không phải thêm quy tắc.

## Chấm, chỉ từ video

Nhờ người khác đổi tên file trước khi xem. Với mỗi video, ghi giây và một câu cho từng mục:

1. Xem xong có ghét Loretta và muốn xem tiếp không?
2. Câu của Loretta có đổi giọng theo từng ý không, hay một giọng từ đầu đến cuối?
3. Bà ta có đáng sợ và thích thú khi làm nhục Vivian không?
4. Khách và Bree có thật sự hùa vào không? "Honey" nghe coi thường hay tử tế?
5. Mặt có sống và đổi theo việc vừa xảy ra không?
6. Lỗi kỹ thuật: sai chữ, sai người nói, đổi vị trí, sai hướng nhìn, cử động thừa.
7. Xếp hạng bốn bản.

## Đọc kết quả

| Kết quả ở cả hai lượt | Ý nghĩa |
|---|---|
| B và C đều hơn A | Form và compiler đang làm mất chất lượng. Thay bằng lời đạo diễn tự do |
| B và C ngang A, D vẫn hơn | Form không phải nguyên nhân chính. Cái thiếu là ý đồ cảm xúc và kiến thức thể loại. Làm phép thử tiếp theo bên dưới |
| B hơn C | Map có ích cho cảnh này. Thử thêm hai cảnh trước khi kết luận |
| C ngang hoặc hơn B | Map không có ích cho cảnh này. Thử thêm hai cảnh trước khi bỏ |
| Hai lượt trái nhau | Chưa kết luận được. Không sửa pipeline dựa trên cảnh này |

Một cảnh không đủ để quyết định cho cả pipeline. Kế hoạch các cảnh tiếp theo nằm ở mục 11 của `docs/TOTAL_PIPELINE_ARCHITECTURE_AUDIT.md`.

**Phép thử tiếp theo, chưa tạo:** giữ nguyên đầu vào của C, thêm hai thứ: nguyên văn đoạn DNA thể loại đã gắn với tập 1, và một câu nói rõ người xem phải cảm thấy gì ở cảnh này. Không thêm quy tắc.

## Liên hệ với gói R1 đã có

`D:\Seedance25-Pipeline\films\the-house-i-gave-you-p2\PILOT-RENDER\R1-EP01-S2-B\` có R1-A (= A) và R1-E (= D). R1-B, C, D ở đó chỉ đổi lời chỉ giọng và dòng Performance. Gói đó trả lời câu hỏi hẹp hơn về giọng. Tôi không tìm thấy kết quả render nào của R1. Nếu ngân sách render có hạn, làm gói A–D này trước.
