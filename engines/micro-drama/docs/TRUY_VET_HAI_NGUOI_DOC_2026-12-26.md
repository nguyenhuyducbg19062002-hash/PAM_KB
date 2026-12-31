# Truy vết hai người đọc A và B: từ lúc duyệt 24/12 tới r118

26/12/2026. Chỉ đọc và đối chiếu. Không sửa pipeline, không commit. Phép thử P1 đã dừng.

Không nhận được ảnh đính kèm; đối chiếu theo nguyên văn đề xuất trong bản ghi phiên 24/12, 16:21 (giờ VN), Owner trả lời "Duyệt" lúc 16:23.

## 1. Đã duyệt gì, đã làm gì

| Điều được duyệt | Hiện trạng | Kết luận |
|---|---|---|
| Đo độ dài sau tập 1–2; trước khi cắt, xem câu đó có mang lý do của cảnh không | Thẻ 05 và 08, commit 3955811 | Đủ |
| A "như đạo diễn: cảnh này có dựng được không?" | Thẻ 07a, "Quay được không?" | Câu hỏi đủ; mất chữ "như đạo diễn" |
| B "như khán giả: vì sao việc này xảy ra, tôi có thấy lý do không?" | Thẻ 07a, "Vì sao việc này xảy ra?" | Câu hỏi đủ; **mất chữ "như khán giả"** |
| QC tổng hợp; bác lỗi phải trích câu trong kịch bản | Thẻ 07 mục 7; `gate.py` chặn nếu thiếu trích dẫn | Đủ |
| Sửa một lần, QC cũ kiểm lại | Thẻ 07, 08 | Đủ |

Thẻ 07a chỉ có một phiên bản, chưa từng bị sửa sau ngày duyệt. Lời giao cho A và B ở r118 khớp với thẻ.

## 2. Vì sao B không chấm sức hấp dẫn

- Đề xuất gọi B là "khán giả" nhưng chỉ giao một câu hỏi nhân quả. Nó sinh ra để bắt lỗi "chỗ then chốt thiếu nguyên nhân" lọt ở 104, 105, 107. Sức hấp dẫn không nằm trong bài toán lúc đó, và đề xuất không nói ra giới hạn này.
- Khi viết thẻ, chữ "khán giả" bị bỏ, và phần chung còn cấm: "Không ghi khác biệt khẩu vị". Một B thấy chán không có chỗ để ghi.
- Kết quả: 91 phát hiện của B trên 11 phim đều hỏi về lý do, không mục nào nói chán hay hụt thỏa mãn.
- B cũng không xem như khán giả: ở cả 8 phim r111–r118, B mở nhiều tập trong một lệnh, nên không có lúc nào phải đoán tập sau.
- Sức hấp dẫn vẫn có người giữ là QC chính. QC chính có thấy chỗ yếu, nhưng thường xếp `lựa chọn sáng tạo` (10/11 phim), nên không thành việc sửa.

## 3. Vì sao Ep12 và Ep14 vẫn lọt

Luật "bác phải có trích dẫn" chỉ chạy khi có người nêu lỗi và QC muốn bác. Trên 11 phim, QC bác 23 trong 224 phát hiện. Hai lỗi này không đi qua cửa đó.

**Ep12.** Thiết kế C11 chỉ cho Ray một cớ: làm sao tới Tampa. Writer thêm "You can't live down there without a car, champ." Lời đề nghị chở đi không trả lời câu này.
- B được hỏi đúng loại lỗi này ("Điều nhân vật nói ra để giải thích có khớp với điều đã diễn ra không?") nhưng không ghi.
- QC tự viết "Không còn cớ nào." Luật trích dẫn không áp cho lời khẳng định của chính QC.
- Không ai nêu nên không có gì để sửa hay kiểm lại. Ep12 không đổi một byte.

**Ep14.** Kiểm thiết kế đã thấy (O2) và nêu hai vế: vì sao không bán xe đỏ; và "anh chỉ đổi một chiếc xe lấy chiếc ngang giá".
- Bản sửa chỉ trả lời vế một, O2 vẫn được đóng `đã sửa`.
- Mục đã đóng không được mang sang QC kịch bản, và QC kịch bản không được đọc báo cáo thiết kế.
- B4 chạm lại nó qua cái thang trên xe đỏ. QC gộp vào R8 (Marcus là ông chủ). R8 sửa xong thì vế xe đỏ biến mất.

## 4. Thuộc loại lỗi nào

| Vấn đề | Loại |
|---|---|
| Không ai mới giữ câu hỏi sức hấp dẫn | **Thiết kế thẻ**, có từ đề xuất |
| Mất chữ "như khán giả" khi viết thẻ | **Lệch khi triển khai**, nhỏ; giữ lại chữ đó cũng chưa đổi được câu hỏi |
| Ep12, B và QC không thấy | **Hạn chế của model**: câu hỏi đã có mà vẫn sót |
| Ep12, QC khẳng định sai không ai kiểm | **Thiết kế thẻ**: luật trích dẫn chỉ một chiều |
| Ep14, đóng khi mới trả lời một vế | **Thực thi** của người kiểm; công cụ không phát hiện được |
| QC r118 đọc IDEA và thiết kế trước khi ghi "Người xem lần đầu" | **Sai quy trình**, chỉ thấy khi chạy tương tác; chưa chứng minh là nguyên nhân của hai lỗi trên |

## 5. Mở rộng B thay vì thêm người thứ ba

**Phản biện.** Gộp thẳng hai câu hỏi vào B là phương án không nên làm:
- B đang có ích: góp vào 20 mục phải sửa mới trên 11 phim (một số mục chung với A; tổng mục mới là 32).
- Hai câu hỏi cần hai thái độ ngược nhau: khán giả ghi cảm giác và cho qua; người dò lý do không được cho qua.
- Số đo 24/12 nghiêng về "mỗi người một câu hỏi": khác câu hỏi 6/6, cùng câu hỏi 5/6, một người 4/6. Mẫu nhỏ và có phần thuận lợi.
- B một câu hỏi mà vẫn sót Ep12.

**Phương án khả thi: B đọc hai lượt, cùng một phiên.**
1. Lượt khán giả: từng tập một, ghi ngay mức muốn xem tiếp, dự đoán, chỗ muốn lướt. Ghi xong là khóa.
2. Lượt lý do: câu hỏi hiện tại, giữ nguyên chữ, mở lại trang.

Không thêm agent. Còn ba nguy cơ:
- Lượt hai có thể hời hợt vì đã "xem xong".
- Lời dặn "ghi ngay sau mỗi tập" không đủ: người đọc P1 duy nhất chạy xong đã tự nhận không ghi giữa các tập. Muốn chắc phải tách lượt bằng cách giao việc.
- QC chính vẫn là người xếp mức, nên phát hiện mới vẫn có thể rơi vào `lựa chọn sáng tạo`.

**Hai lỗ hổng rẻ hơn, không cần người đọc nào**, sửa bằng cách thay câu trong thẻ, không thêm bước:
- QC khẳng định "đã chặn hết cớ" thì phải trích đủ các cớ trên trang.
- Phát hiện nhiều vế thì mỗi vế có một câu trả lời mới được đóng hay gộp.

Chưa có bằng chứng hai câu này có tác dụng: thử 106 cho thấy sửa chữ trong thẻ QC gần như không giúp gì.

## 6. Đề xuất thứ tự

1. **Owner chấm 18 dòng `lựa chọn sáng tạo` đã có của 6 phim: đáng sửa hay không.** Không tốn lượt chạy nào. Phần lớn không đáng sửa thì không cần P1 lẫn mở rộng B. Phần lớn đáng sửa thì lỗi nằm ở khâu xếp mức, thêm mắt đọc chưa chắc giúp.
2. Chỉ khi bước 1 cho thấy thiếu mắt khán giả: thử B hai lượt ngoài pipeline trên 3 phim, cạnh B hiện tại chạy lại trên cùng phim. Sáu lượt đọc, khoảng 0,5 triệu token.
   - Giữ khi B hai lượt không bắt ít lỗi nhân quả hơn B hiện tại, và có phát hiện khán giả mà Owner thấy đáng sửa.
   - Không đạt thì B giữ nguyên.

## 7. Thẩm quyền QC khi IDEA khóa một lựa chọn kém hút

Đường báo Owner có thật: `SOURCE=IDEA` giữ cổng đóng tới khi Owner quyết. Nhưng chưa lần nào được dùng trong 19 phim chạy từ 16/12. Thước đo của QC là lời hứa của IDEA, nên một lựa chọn đúng lời hứa mà tự nó kém hút dễ được chấm đạt. Quả báo nhẹ của Ray ở r118 là ví dụ. Chưa chứng minh có phim nào đáng ra phải báo.

## 8. Trạng thái P1 và giới hạn

- Sáu người đọc đã mở; một người xong (r117, 83.509 token, 51 giây), năm người bị dừng, không có báo cáo và không đo được token. Không dùng kết quả nào để kết luận về P1.
- Người đọc ấy báo ngữ cảnh khởi tạo có sẵn chỉ dẫn dự án, chỉ mục ghi nhớ và tin nhắn về audit. Nó không mù hoàn toàn. A và B ở chế độ tương tác nhiều khả năng cũng vậy; phép thử sau phải chạy ở phiên cách ly.
- Mọi người đọc đều là model Claude. Chưa có người xem thật, chưa có video.
