# Gán ảnh tham chiếu trong prompt: cú pháp chuẩn qua API và tool tự động (2026-10-22)

Nguồn đã đọc trực tiếp: tài liệu Gemini API cho Omni, `SKILL.md` chính thức của Google (`gemini-skills`), trang trợ giúp Flow, và tài liệu của wrapper `useapi.net` (Flow API, trường `referenceImage_N`). Không nguồn nào trả lời trực tiếp chuyện nhầm mặt; phần suy luận ghi rõ là suy luận.

## 1. Bốn cách gán ảnh vào prompt

| Cách | Gán ảnh bằng | Cú pháp trong chữ prompt | Nguồn |
| --- | --- | --- | --- |
| Gemini API (chính thức) | **Vị trí** trong danh sách ảnh, đếm từ 0 | `<IMAGE_REF_0>`, `<IMAGE_REF_1>`… đặt ngay sau danh từ: "woman `<IMAGE_REF_0>` is walking". Prompt phức tạp mở đầu bằng dòng khai báo `[# References <IMAGE_REF_0>@Image1 <IMAGE_REF_1>@Image2]` (nhãn `@ImageN` đếm từ 1). Cuối prompt nên có câu: dùng ảnh làm tham chiếu, không phải khung hình đầu | Tài liệu Gemini API, `SKILL.md` của Google |
| Wrapper tự động hóa Flow (useapi) | **Vị trí** trong các trường `referenceImage_1…7`, `character_1…7` (tổng tối đa 7) | `@referenceImage_1`, `@character_1`. Marker phải có trường tương ứng, thiếu thì API trả lỗi 400. Không có cú pháp theo tên | Tài liệu useapi |
| Flow trên web | **Tên** ảnh: gõ `@` rồi **chọn** từ danh sách | `@Tên-ảnh`. Trang trợ giúp không nói chữ đó là ô chọn (chip) hay chữ thường | Trang trợ giúp Flow |
| Pipeline của mình | Thẻ chữ theo tên ảnh | `@CHAR-MARCUS-BLACK-SHIRT-STUDIO`, `@LOC-…`, `@PROP-…`, kèm khối REFERENCES | `all-video-prompts.txt` |

Ví dụ chính thức nhiều người: "Starting with woman `<IMAGE_REF_0>`, she is holding `<IMAGE_REF_1>` … Then we see the man `<IMAGE_REF_2>`…". Thẻ nằm ngay sau danh từ chỉ người.

## 2. Điểm khác giữa pipeline và cú pháp chuẩn

1. Thẻ của mình (`@CHAR-…`) **không trùng cú pháp nào** ở hai cách đầu. Qua API hoặc wrapper, nếu tool không đổi thẻ này sang `<IMAGE_REF_N>` hay `@referenceImage_N`, model chỉ thấy một chuỗi chữ lạ. Wrapper còn từ chối marker không có trường tương ứng.
2. **Chưa biết tool của anh làm gì với `@CHAR-…`:** biến thành chip, đổi sang cú pháp chuẩn, hay gửi nguyên chữ. Đây là điều cần xác định trước hết.
3. Tên thẻ chứa chữ màu và quần áo (`BLACK-SUIT`, `BLACK-SHIRT-STUDIO`). Nếu thẻ chỉ là chữ, các từ này làm nhiễu: hai nhân vật cùng có `BLACK`.
4. Nếu gán theo vị trí, **thứ tự tải ảnh trở thành danh tính**. Nó phải khớp từng chữ với thứ tự REFERENCES trong prompt. Cột Reference IDs của `all-video-prompts.xlsx` đang ghi đúng thứ tự đó, nhưng cần kiểm tool có tải đúng thứ tự không (thí nghiệm TN1 đã soạn nhưng chưa render, vì thiếu video 13).
5. Câu "ảnh chỉ là tham chiếu nhận dạng, không phải khung hình" của Google, mình chưa có.

**Suy luận chưa kiểm chứng:** nếu có từ hai điểm trên trở lên đúng, lỗi nhầm mặt có thể bắt nguồn từ cách gán ảnh, không chỉ từ ngoại hình giống nhau. Hai nguyên nhân cùng tồn tại và cộng dồn.

## 2b. Cách tool của chủ dự án làm (xác nhận 2026-10-22)

- Tool gửi **nguyên văn prompt**, kèm các ảnh có ID nằm trong prompt.
- Ảnh được tải lên **theo bảng chữ cái của ID**, không theo thứ tự ID được nhắc trong prompt. Ví dụ đoạn 161: CHAR-DOMINIC-BLACK-SUIT, CHAR-ELENA, CHAR-MARCUS-BLACK-SHIRT-STUDIO, CHAR-VINCENT, LOC-…, PROP-OLD-BRUSH-CASE, PROP-OLD-SKETCHBOOK.
- Khối REFERENCES của prompt lại liệt kê theo thứ tự khác (bối cảnh, rồi nhân vật theo thứ tự xuất hiện, rồi đạo cụ). **Thứ tự chữ và thứ tự ảnh không khớp nhau.** Nếu model coi thứ tự là một tín hiệu để ghép ảnh với tên (các hướng dẫn bên thứ ba nói có), đây là một nguồn nhầm.
- Thứ tự tải do tool quyết định, nên thí nghiệm TN1 (đảo thứ tự tải) không còn ý nghĩa. Thí nghiệm thay thế (lần 3): sắp REFERENCES theo đúng thứ tự tool tải ảnh, giữ nguyên mọi thứ khác.

## 3. Cấu trúc chuẩn đề xuất (thử, chưa áp dụng)

Chỉ làm như một định dạng xuất riêng cho đường API/tool, sau khi biết tool của anh nhận gì. Chưa đổi định dạng đang giao, vì quy ước hiện tại của dự án là thẻ gốc `@CHAR-…` cho nhánh Omni.

```
[# References <IMAGE_REF_0>@Image1 <IMAGE_REF_1>@Image2 <IMAGE_REF_2>@Image3 ...]
<nội dung prompt như hiện nay; mỗi lần nhắc một người: "Marcus (man) <IMAGE_REF_1>" ở lần đầu,
 các lần sau chỉ gọi tên>
Use the images as identity and setting references only, not as starting frames. Each named person appears exactly once.
```

Thứ tự `Image1…ImageN` là thứ tự tải ảnh, giống thứ tự REFERENCES hiện có. Cần quyết định: lần nhắc sau có nên giữ thẻ không. Tài liệu không nói.

## 4. Việc cần xác định và thí nghiệm

1. **Tool của anh gửi lệnh bằng cách nào?** Dán vào Flow rồi chọn chip, hay gọi API Gemini, hay wrapper như useapi, hay tool tự viết? Câu trả lời quyết định dùng cú pháp nào ở mục 3.
2. **Thí nghiệm 1 biến:** cùng prompt 161, cùng ảnh, cùng thứ tự; chỉ đổi cách gán: (A) như hiện nay, (B) `<IMAGE_REF_N>` kèm dòng khai báo, (C) thẻ trung tính (`CHAR-MARCUS-01`). Mỗi bên render ít nhất 3 lần.
3. TN1 (đảo thứ tự tải) vẫn cần render để biết ảnh gán theo tên hay theo thứ tự.
