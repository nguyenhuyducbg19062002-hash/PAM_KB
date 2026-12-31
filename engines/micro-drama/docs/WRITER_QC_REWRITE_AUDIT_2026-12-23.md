# Audit năng lực Writer – QC – Rewrite, 23/12/2026

Chỉ audit. Không sửa code, thẻ bước, DNA hay kịch bản nào; không gọi AI trả phí ngoài phiên này; không commit.

**Đã đọc:** ba phim được giao là r103 *The Father She Rented*, r201 *The Other Family Portrait*, r101 *The Perfect Couple*. Tôi thêm r102 *The Favorite Daughter-in-Law* vì phim này cũng có bản V2, và mở một phần r104, r105 để xem lỗi có lặp không.

**Thiếu dữ liệu:**
- Không tìm thấy báo cáo hay bảng điểm nào của ChatGPT. Tôi không kiểm được con số 90–91, cũng không biết lý do trừ điểm. Tôi chỉ so được bản V2 với bản của pipeline.
- Việc các bản V2 đến từ ChatGPT là suy luận từ lời anh nói ngày 22/12. Riêng r101 bị sửa thẳng vào `final script.md`; bản pipeline gốc còn trong `export/`.

---

## A. Kết luận chính

**Giới hạn lớn nhất nằm ở QC và điều kiện dừng, chưa thấy ở khả năng viết của model.** Pipeline đang trả lời câu "còn lỗi bắt buộc nào không?". Không bước nào trả lời câu "chỗ yếu nhất đã được làm hay hơn chưa?".

**Đã xác minh:**

1. **Rewrite gần như không chạy.** Ở r101 và r201, bản cuối giống bản nháp đầu từng tập một, vì QC ghi 0 mục phải sửa. r103 chỉ đổi 4 trên 14 tập.
2. **QC thấy chỗ yếu rồi xếp nó vào loại không phải làm gì.** Trong 16 vấn đề mà bản V2 đã sửa ở bốn phim, QC từng nhìn thấy 7. Không mục nào trong 7 mục đó được giao sửa.
3. **QC cũng bỏ sót thật: 9 trên 16.** Chỉ đổi cách phân loại sẽ không đủ.
4. **Hai lỗi bỏ sót lặp lại giữa các phim:** đỉnh của đoạn mở phim tới muộn hơn mốc 30 giây IDEA khóa, và cái giá của chiến thắng không có trên màn hình.
5. **Khi nhận yêu cầu sửa cụ thể, Rewrite làm tốt.** Hai lỗi cảnh của r103 được sửa đúng gốc, không gây lỗi mới.

**Mới là giả thuyết:** effort thấp làm giảm chất lượng; chuẩn QC dài làm loãng chú ý; người kiểm cùng model có cùng điểm mù với người viết.

**Về mốc 96:** không nên dùng làm ngưỡng nghiệm thu. Chính bộ quy tắc của ChatGPT Project gọi đó là "điểm chất lượng tham khảo", trọng số chọn theo từng phim, và không phải ngưỡng tự động. Bản V2 cũng không tốt hơn ở mọi chỗ (mục B4).

**Phản biện có cơ sở:** cả ba phim đều đã mạnh và quay được. Tiền đề, thoại và đồ vật mang nghĩa là điểm mạnh thật. Trong 12 mục QC xếp "lựa chọn sáng tạo" ở bốn phim, bản V2 chỉ động rõ tới 4; phần còn lại nhiều khả năng đúng là khẩu vị. Vì vậy không nên bắt sửa hết.

---

## B. Bằng chứng từ kịch bản

### B1. Mốc 30 giây: quy tắc và số đo đã có, nhưng không ai dùng

Tôi đo bằng chính công thức của `tools/estimate_runtime.py`. Đây là ước tính từ số chữ.

> **Đính chính sau đợt thử 1 (23/12/2026):** các số giây trong bảng cao hơn thực tế dự kiến. Đối chiếu với nhịp đã dàn cho khâu video của r102 và r201, đoạn mở phim chỉ dài khoảng 0,72–0,78 lần ước tính này. Quy đổi: r102 khoảng 80–83 giây, r103 57–62, r105 50–55, r104 30–33, r201 khoảng 25. Vì vậy r104 coi như đúng mốc; r102, r103 và r105 vẫn muộn nhưng ít hơn bảng ghi. Chi tiết: `REWRITE_TRIAL_PHASE1_BATCH1_2026-12-23.md`.

| Phim | Đỉnh của hook theo IDEA | Bản pipeline | Bản V2 | QC viết gì |
|---|---|---|---|---|
| r102 | Vanessa đưa bằng chứng 42.000 USD | ~giây 115 | ~giây 50 | "Không có điểm yếu ở mở phim" |
| r103 | Samuel chụp ảnh con gái với người cha giả | ~giây 79 | ~giây 52 | "Mạnh… ngang mức IDEA cho phép" |
| r105 | Walter chọn Leon khiêng quan tài | ~giây 70 | không có | "Không thấy chỗ kéo yếu" |
| r104 | "I helped her quit" | ~giây 42 | không có | "Đúng mốc IDEA khóa" |
| r201 | Lauren nhìn hai chiếc nhẫn | ~giây 32 | không so | đúng |

r101 không có mốc giây trong IDEA nên không tính.

Ở r103 thấy rõ lỗi đi từ đâu tới đâu:
- IDEA để cú bấm máy trong mục "Hook 30 giây đầu".
- `00-intake.md` dòng 57 tự nới: cú bấm máy "tới ngay sau đó".
- QC chấm theo bản đã nới ("đúng cách hiểu ở `00-intake.md`"), không theo IDEA gốc.

r201 làm ngược lại: bước nạp giữ đủ các việc ở một chiếc bàn, và phim tới đúng mốc. Vậy pipeline làm được việc này.

### B2. Từng phim, theo bảy câu hỏi

"Không giao" nghĩa là QC không mở việc sửa, nên Rewrite không có gì để làm và lỗi còn nguyên trong bản cuối.

**r103, *The Father She Rented* (mạnh nhất trong ba phim)**

| Vấn đề | Phát sinh | QC thấy? | Yêu cầu sửa và kết quả |
|---|---|---|---|
| Mở phim tới đỉnh muộn (Ep1) | Bước nạp | Không | Không giao |
| Daniel nghe chuyện cánh tay bỏng (Ep4), đứng cạnh vết sẹo của Samuel (Ep6–7), không hề nghi | Thiết kế | Không, dù chuẩn G4 có phép thử "người xem hoài nghi" | Không giao |
| Câu hỏi bị cắt ngang ba lần (Ep4, 8, 11) | Viết | Có, R4: "thấy tay người viết" | Xếp sáng tạo, không giao |
| Điện thoại tự bắt máy (Ep5) | Viết | Có, R7 | Ghi nhận, không giao |
| Kế hoạch của Evelyn và hậu quả chưa rõ (Ep12–14) | Thiết kế | Không | Không giao |
| Cám dỗ ở Ep12 chỉ nằm trong lời tả (R1) | Viết | Có, phải sửa | Yêu cầu đúng và đủ, **sửa được gốc** |
| Không thấy Samuel nghe con gọi tên mình (Ep13, R2) | Viết | Có, phải sửa | Yêu cầu đúng và đủ, **sửa được gốc** |

**r201, *The Other Family Portrait***

| Vấn đề | Phát sinh | QC thấy? | Yêu cầu sửa và kết quả |
|---|---|---|---|
| Không rõ tờ giấy trao cho ai cái gì (Ep2), Magnolia là ai (Ep4). IDEA đã dặn phải rõ | Thiết kế, viết | Có, ở lượt người xem lần đầu | **Rơi mất**: không vào bảng phát hiện, dù quy định mọi phát hiện phải có một dòng |
| Hai mẩu giấy vàng tự thú (Ep4) | Thiết kế | Có, hai lần (O13, R1): "hơi tiện" | Xếp sáng tạo cả hai lần, không giao |
| Nathan thua nhanh, hai người phụ nữ gần như không mất gì (Ep8) | Thiết kế | Không; QC viết "Đối thủ không thua dễ" | Không giao |

**r101, *The Perfect Couple* (yếu nhất trong ba phim)**

| Vấn đề | Phát sinh | QC thấy? | Yêu cầu sửa và kết quả |
|---|---|---|---|
| Marcus muốn nói riêng nhưng bước vào giữa buổi live (Ep1) | IDEA, thiết kế | Không | Không giao |
| Lý do cô ký hợp đồng còn mỏng (Ep2) | Thiết kế | Không | Không giao |
| Đăng địa chỉ studio (Ep5) | Thiết kế | Có: "thấy cô 'ngu' hơn là 'bị cuốn'" | Xếp sáng tạo (R2), không giao |
| Ep9 dễ đoán, "quãng kéo yếu nhất phim" | Thiết kế | Có, hai lần (O5, R3) | Xếp sáng tạo cả hai lần, không giao |
| Căn nhà đứng tên ai (Ep9, 12) | Thiết kế | Có, R4 | Ghi nhận, không giao |

**r102, *The Favorite Daughter-in-Law* (phim đối chứng thêm)**

| Vấn đề | Phát sinh | QC thấy? | Yêu cầu sửa và kết quả |
|---|---|---|---|
| Mở phim tới đỉnh muộn (Ep1) | Thiết kế, viết | Không | Không giao |
| Bàn ăn thiếu bằng chứng nhìn thấy được (Ep12) | Viết | Không | Không giao |
| Alicia mất studio nhưng không có trên màn hình | Viết | Không | Không giao |

Mục cuối là bằng chứng sạch nhất. Thiết kế ghi ngày 27/10 cô mất chỗ đó và về sau mở ở chỗ nhỏ hơn. Kịch bản không có cảnh nào cho thấy cô mất chỗ cũ; việc chỗ mới nhỏ hơn chỉ nằm trong dòng tiêu đề cảnh Ep14, khán giả không đọc được. Họ thấy cô treo biển ở một mặt bằng Bishop Arts, nên dễ tin cô được trả lại hết. QC vẫn khen "lời từ chối có giá thật (studio)".

Một điểm cần nhìn lại ở r101 Ep10: đoạn phim cũ có câu "Halo said YES!", trong khi Ep2 Celeste nói "Welcome to Halo". Thiết kế có ghi một lần hợp tác trước, nhưng kịch bản không nói. Cả QC lẫn V2 đều không nhắc. Đây là chỗ dễ gây lẫn, chưa phải lỗi chắc chắn.

### B3. Rewrite nội bộ đem lại gì

| Phim | Mục phải sửa ở QC kịch bản | Tập thay đổi |
|---|---|---|
| r101 | 0 | 0 / 14 |
| r201 | 0 | 0 / 9 |
| r105 | 1 | 4 / 14 |
| r102 | 2 | 4 / 14 |
| r104 | 2 | 6 / 14 |
| r103 | 3 | 4 / 14 |

Chi phí thấp: ở r103, từ lúc có báo cáo QC tới lúc kiểm lại xong chưa đầy 2 phút.

### B4. Bản V2 so với bản pipeline: được và mất

| Phim | Được | Mất hoặc lỗi mới |
|---|---|---|
| r103 | Mở phim nhanh hơn; Daniel biết nghi; hậu quả của Evelyn rõ | Mất "Don't ask him." và "Ask me at the wedding."; Daniel không còn tự nhận ra qua bức tường ảnh vì Nicole thú nhận trước |
| r201 | Hợp đồng rõ; Nathan có đòn phản công; chiến thắng có giá | Thêm nhiều thoại thương mại dù IDEA muốn giữ trọng tâm gia đình; mất tiếng cười gãy ở Ep4 |
| r101 | Marcus có lý do hơn; động cơ ký rõ | **Trái IDEA ở Ep8**: phản xạ với điện thoại không còn khiến Marcus bỏ đi; mất "I know you didn't. That's what scares me."; buổi cà phê Chủ nhật bị bỏ lửng vì Ep10–14 không đổi |
| r102 | Mở phim nhanh gấp đôi; bằng chứng và cái giá đều lên hình | Ep13 dài thêm khoảng 0,6 phút |

V2 mạnh hơn rõ ở logic, mở phim và cái giá. V2 yếu hơn ở vài khoảnh khắc cảm xúc. Chưa có so sánh mù nên tôi không kết luận bản nào hay hơn tổng thể.

---

## C. Nguyên nhân gốc

### Có hệ thống

1. **Định nghĩa trạng thái triệt tiêu việc cải thiện.** `STATUS_AND_GATES.md` §1 gộp hai thứ vào `lựa chọn sáng tạo`: khác khẩu vị, và "một chỗ yếu chưa tới mức phải sửa". Cả hai đều không tạo việc sửa. Audit ngày 17/12 đã nêu mẫu này; hai lần siết câu chữ sau đó không làm nó biến mất.
2. **Cổng mở khi hết lỗi bắt buộc.** Không có đường nào cho một bản "đạt nhưng còn chỗ yếu".
3. **QC tin cách hiểu và ý định của người viết.** Đã xác minh ở mốc 30 giây của r103. Ở r102, QC khen một cái giá mà trang kịch bản không cho thấy; điều này khớp với việc biết trước ý định, nhưng tôi không chứng minh được QC lấy nó từ thiết kế.
4. **Lỗi sâu nằm ở thiết kế.** Khoảng ba phần tư số vấn đề bắt đầu, ít nhất một phần, ở bước nạp hoặc thiết kế (theo phân loại của tôi). Sau cổng thiết kế, Blueprint bị khóa nên sửa rất đắt.

### Từng trường hợp

- Tín hiệu người xem lần đầu bị rơi trước khi vào bảng (r201).
- Người kiểm r103 mở file thiết kế trước khi viết đánh giá, trái thẻ 07.

### Khác biệt về cách đánh giá

- ChatGPT vừa chấm vừa sửa, và chấm điểm theo trọng số tự chọn từng phim. Nó dễ thấy mọi chỗ còn có thể tốt hơn. QC nội bộ chỉ hỏi chỗ nào hỏng.
- Vì vậy khoảng cách từ 90 lên 96 gồm cả lỗi thật lẫn khẩu vị. Thiếu báo cáo gốc nên không tách được tỷ lệ.

### Các giả thuyết còn lại

| Giả thuyết | Kết luận |
|---|---|
| QC quá chú trọng tuân thủ | Đúng một phần. Báo cáo có đọc trải nghiệm, nhưng kết luận dừng ở "đạt chuẩn" |
| Context quá lớn | Chưa chứng minh. QC kịch bản nạp khoảng 66 nghìn ký tự chuẩn, chưa tính DNA, và làm xong trong 3–6 phút |
| Effort thấp | Chưa chứng minh. r101 chạy effort high lại là phim yếu nhất; r103 và r201 chạy medium |
| Giới hạn model | Không phải nút thắt chính theo bằng chứng hiện có. Trong thử nghiệm ngày 08/12, lượt viết lại của AI thắng bản nháp đầu 9/9 lần, kể cả khi dùng thẻ cũ. Người chấm khi đó cũng là AI |
| Rewrite chỉ sửa cục bộ | Không phải nguyên nhân chính. Nó làm đúng phần được giao; vấn đề là được giao quá ít |

**Sai lệch ghi chép:** r103 ghi effort high nhưng thực tế là medium; r201 ghi low nhưng thực tế là medium. Ba phim r103–r105 chạy chung một phiên và bị nén context hai lần. Các lần chạy này vì vậy không so sánh sạch với nhau được.

---

## D. Phương án cải thiện

Xếp theo tác động dự kiến. Không phương án nào thêm agent, vòng QC hay công đoạn.

| # | Thay đổi | Thay cho | Tác động | Chi phí | Rủi ro và cách chặn |
|---|---|---|---|---|---|
| **1** | QC chọn **tối đa 3 chỗ yếu nhất làm người xem mất nhiều nhất** và giao cho bước 8, kể cả khi 0 mục phải sửa. `lựa chọn sáng tạo` chỉ còn nghĩa khác khẩu vị | Nửa sau định nghĩa `lựa chọn sáng tạo`; điều kiện bỏ qua bước 8 | Cao | Thấp: bước 8 và kiểm lại đã có, thêm vài phút mỗi phim | Sửa cho có, làm mất câu hay. Chặn: giữ `Keep`; người kiểm so trước và sau, không hay hơn thì trả về bản cũ; được phép ghi "không có chỗ nào đáng sửa" |
| **2** | QC chấm theo **IDEA gốc và điều có trên trang**. Mốc giây so thẳng với `input.md`. Cái giá, nguyên nhân thắng và khoản trả phải trích được câu trên màn hình | Thói quen chấm theo cách hiểu trong `00-intake.md` (hiện thẻ không cấm); câu "lệch ít không phải lỗi" ở G1, thay bằng yêu cầu ghi số giây | Cao, nhắm vào hai lỗi lặp | Rất thấp | Mở phim bị nhồi. Chặn: chỉ đỉnh hook phải tới đúng mốc, việc khác dời ra sau |
| **3** | Kiểm thiết kế hỏi ba câu của người xem khó tính: ai đáng lẽ phải nhận ra điều này? đối thủ mạnh nhất sẽ làm gì? người thắng mất gì? | Viết lại phép "người xem hoài nghi" sẵn có ở G4, không thêm danh sách | Trung bình tới cao | Thấp | Đẻ thêm luật và thủ tục. Chặn: ưu tiên một hành động nhìn thấy được, như thẻ 04 đã quy định |
| **4** | Mỗi phim một phiên, ghi đúng model và effort thực tế | Cách chạy nhiều phim một phiên | Chưa rõ; cần để đo được mọi thứ khác | Thấp | Gần như không có |
| **5** | Rút gọn chuẩn QC kịch bản, đưa trải nghiệm người xem lên trước tuân thủ | Gộp các đoạn trùng giữa thẻ 07, GENERAL_QC và STATUS | Chưa chứng minh | Trung bình | Mất phép kiểm đang có ích. Chỉ làm sau khi 1–3 có kết quả |

**Không đề xuất lúc này:** đổi model người kiểm, tăng effort, thêm vòng QC, hoặc đặt ngưỡng điểm. Chưa có bằng chứng cho cái nào.

**Lưu ý:** phương án 1 mà thiếu phương án 2 sẽ không chạm tới 9 lỗi bị bỏ sót. Nên thử hai cái cùng nhau.

---

## E. Kế hoạch nghiệm thu

### Giai đoạn 1: thử trên kịch bản đã có, chưa đổi pipeline

- Viết bản nháp thẻ mới (phương án 1–3) ở thư mục thử nghiệm.
- Chạy trên bản pipeline của r101, r102, r103, r201. r104 và r105 làm phim kiểm tra, vì đề xuất không được rút ra chủ yếu từ chúng.
- Phần thử này đo phương án 1 và 2. Phương án 3 tác động ở thiết kế nên chỉ đo được ở giai đoạn 2.
- So mù từng cặp: bản hiện tại, bản thử, và bản V2 nếu có. Bỏ nhãn, đảo thứ tự, ba người đọc độc lập mỗi phim. Câu hỏi là "bạn muốn xem tiếp bản nào, vì sao", không chấm điểm.
- Anh đọc mù thêm hai cặp Ep1, vì người đọc AI có thể cùng thiên lệch.

**Đạt khi:**
- bản thử được chọn hơn bản hiện tại ở ít nhất 4 trên 6 phim;
- không phim nào vi phạm IDEA hay mất một câu trong `Keep` mà không có lý do;
- hai lỗi lặp (mốc mở phim, cái giá) được bắt ở các phim có lỗi;
- ở phim không có chỗ yếu đáng sửa, QC không bịa ra việc.

**Chi phí ước tính:** khoảng 4–6 triệu token, suy từ thử nghiệm ngày 08/12 (3 phim, 3,7 triệu token, khoảng 25 phút).

### Giai đoạn 2: ba phim mới

- Chỉ làm nếu giai đoạn 1 đạt. Ba IDEA khác nhau, gồm một phim `GENRE: NONE`; mỗi phim một phiên, cùng model và effort.
- **Thước đo chính:** anh đưa thẳng sang Seedance mà không sửa nội dung ở ít nhất 2 trên 3 phim.
- Ghi thêm thời gian và chi phí mỗi phim. Tăng quá 20% thì phải cắt bớt.
- Nếu anh vẫn gửi ChatGPT, hãy lưu nguyên báo cáo của nó vào thư mục phim. Đó là dữ liệu còn thiếu của lần audit này.

**Dừng và quay lại bản cũ khi:** giai đoạn 1 không đạt, hoặc bản thử làm yếu những khoảnh khắc đang mạnh.

---

## Quyết định cần từ anh

Có cho chạy giai đoạn 1 hay không. Tôi đề xuất chạy. Chưa có gì được thay đổi trong pipeline.
