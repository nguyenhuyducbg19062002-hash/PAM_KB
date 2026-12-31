# A8: kế hoạch thử Seedance, tám clip của SIX MINUTES UNDER

**ĐÃ HỦY theo lệnh Owner, 17/12/2026. Không thực hiện. File chỉ giữ để tra cứu.** Khi hủy: chưa init phim, chưa gọi Director hay Compiler, chưa tạo ảnh, chưa render.

## 1. Tóm tắt

- **Tám clip, tổng 208 giây.** Mỗi clip là một lượt render, không clip nào quá 30 giây.
- **Cần 29 ảnh tham chiếu:** 18 nhân vật, 8 địa điểm, 3 đạo cụ.
- **Chi phí lượt đầu ước tính $15–24.** Còn lại dưới mốc $60 là $19,54, nên có thể không đủ. Tiền render tám clip chỉ khoảng $5; phần khó đoán là AI và đơn giá ảnh.
- **Đề nghị trần A8 là $70:** lượt đầu tối đa $25, dự phòng tối đa $4,5 và chỉ dùng khi Owner ra lệnh riêng.

## 2. Bản đầu vào đã khóa

| Mục | SHA-256 |
|---|---|
| `final script.md` | `6ce5cf3f650ec765497821df3e374326c559ae4a888578210b3624ac19708a6a` |
| `characters.md` | `56ab28640e6e99ec746c515e73ae8cab2866ad7584cec01bd77aad8a44f23efe` |
| `handover.json` | `4f3b1da606464ff62fb34bc645acd968c833c0d5bf16cc151ff702c091b4a354` |
| Danh sách 260 file (lượt chạy + nhật ký) | `606778fa23ac0bcd5c568b7d655a3ee8d78e0cb0b8a9762b26276e9ed85732d7` |

Cả 260 file đã đặt chỉ đọc. Danh sách: `D:\MICRO_DRAMA_A8_LAB_20261217\r3-script2.sha256`.

Mã Seedance đề nghị ghim ở commit `eae683ac`. Commit này mới hơn bản khóa A7/H3 (`495cd248`) và chỉ sửa một câu trong `DIRECTOR.md`: ghi rõ bên của từng người khi ba người trở lên ở chung một chỗ.

## 3. Bảng tám clip

"Beat" là số thứ tự hành động và câu thoại do bộ đọc của Seedance đánh trong từng cảnh.

| # | Cảnh | Beat | Thời lượng | Kiểm chính |
|---|---|---|---|---|
| 1 | EP01-S1 | 1–6 (cả cảnh) | 21 s | Hook, hai thời điểm trong kính |
| 2 | EP03-S2 | 1–11 | 25 s | Đồng hồ 6:00, chín người |
| 3 | EP04-S1 | 12–18 | 30 s | Nước phá cửa, dội lại, rút trơ |
| 4 | EP06-S1 | 6–15 | 28 s | Ba tiếng gõ, diễn gần |
| 5 | EP08-S2 | 7–14 | 24 s | Chuỗi gương, vị trí mười người |
| 6 | EP10-S1 | 30–35 | 25 s | Đảo nghĩa khung hình |
| 7 | EP13-S2 + EP13-S3 | 1–2 + 1–13 | 28 s | Cửa, nước, gõ, thoát ra |
| 8 | EP14-S1 | 9–19 | 27 s | Phản chiếu yên, tình cảm nhỏ |

**Thời lượng là ước tính.** Tôi chạy riêng hàm chia đoạn của Seedance trên kịch bản, với số giây hành động do tôi giả định. Không tạo phim, không gọi AI. Số chính thức do Contract và Director quyết. Route cộng 1 giây đuôi mỗi clip, trừ clip đã đủ 30 giây.

## 4. Chi tiết từng clip

### Clip 1. Ep1, cảnh 1: cửa kính buồng lái

- **Bắt đầu:** ON SCREEN (the dash clock): "12:48".
- **Kết thúc:** "A big man in a pipefitters' union jacket slams into a pole."
- **Vì sao chọn:** đây là 30 giây đầu phim và là chỗ duy nhất đặt toa khô cạnh toa ngập trong cùng không gian. Cảnh 2 và 3 của Ep1 chỉ dùng lại luật này.
- **Người:** Mara, đồng phục lái tàu, khô. Ray, áo khoác hội thợ ống, khô. Hành khách khác chỉ là bóng người trong kính hoặc phía xa.
- **Không gian:** buồng lái, kính trước đen, cửa buồng mở ra toa 1. Mara nhìn kính trước, rồi quay lại nhìn toa thật.
- **Đạo cụ, trạng thái:** đồng hồ thật 12:48, đồng hồ trong kính 12:54; toa thật khô và sáng đèn; phanh khẩn.
- **Ảnh:** Mara khô, Ray khô, toa 1 sáng đèn (3).
- **Rủi ro khó nhất:** model làm nước tràn vào toa thật, hoặc hiện mặt Mara trong kính thay cho tương lai. Chữ số đồng hồ có thể sai.

### Clip 2. Ep3, cảnh 2: đúng sáu phút

- **Bắt đầu:** "Ray heaves the front door open; it rolls shut on the slope."
- **Kết thúc:** MARA (Ray) "Seven."
- **Vì sao chọn:** luật sáu phút được chứng minh trước cả nhóm. Cảnh 1 của Ep3 thuyết phục bằng lời, ít thử thách hình hơn.
- **Người:** Mara, Ray, June, Luis, Dolores, Andre, Mateo, Lena khô. Noah ướt mưa từ Ep2.
- **Không gian:** đầu toa 1, sàn dốc về phía trước. Ray chèn lưng trong khung cửa, tay dang; mọi người chui dưới tay anh xuống lối đi. Mara đứng đếm.
- **Đạo cụ, trạng thái:** đèn đỏ khẩn cấp; điện thoại June 05:54.10 rồi 06:00.00; xà beng trong tay Luis; hộp trang điểm của Andre; đốt tay Ray rách.
- **Ảnh:** chín nhân vật, toa 1 đèn đỏ (10).
- **Rủi ro khó nhất:** nhầm người khi chín người đi qua một khung cửa; "Seven" phải rơi đúng lúc chạm vai Ray.

### Clip 3. Ep4, cảnh 1: nước dội qua cửa

- **Bắt đầu:** "Ray jams the pry bar through the spokes."
- **Kết thúc:** "Noah last, shin-deep, as the water folds back over the sill behind his heels."
- **Vì sao chọn:** cảnh này gieo cơ chế mà cao trào dùng lại. Nửa đầu cảnh chủ yếu là thoại.
- **Người:** chín người như clip 2. Đầu clip ướt tới gối, cuối clip ướt tới ngực.
- **Không gian:** lối đi bê tông trong hầm tàu, cửa thép trên tường, hầm gạch hẹp phía trong. Ray và Luis ở vô lăng cửa; Dolores và Mateo trượt về phía cửa.
- **Đạo cụ, trạng thái:** xà beng; cửa đóng rồi mở vào trong; ngưỡng cửa ngập, trơ ra, ngập lại; đèn điện thoại.
- **Ảnh:** chín nhân vật khô, hầm tàu có cửa (10). Nước tới gối được tả bằng lời.
- **Rủi ro khó nhất:** nước phải đổi hướng hai lần và rút trơ ngưỡng cửa trong một nhịp. Model có thể chỉ vẽ nước chảy hỗn loạn.
- **Clip này sát trần nhất** (cần khoảng 29,2 s). Nếu Director cần quá 30 giây, kết thúc sớm ở NOAH "Now!", khi ngưỡng cửa vừa trơ ra.

### Clip 4. Ep6, cảnh 1: ba tiếng gõ

- **Bắt đầu:** CURTIS "I'm not bothering nobody. I'm going."
- **Kết thúc:** "She knocks: one, two, three. He comes down off the seat into her arms."
- **Vì sao chọn:** đoạn diễn hai người gần nhất phim, có người sợ, người dỗ và lúc nhận ra nhau. Tiếng gõ này trở lại ở Ep13.
- **Người:** Mara ướt sũng. Curtis: áo khoác lính dã chiến, găng len cụt ngón. Noah ướt, giữ cửa phía sau, không nói.
- **Không gian:** cuối toa 4, nước ngang sườn Mara. Curtis đứng trên ghế cuối, lùi vào góc, quay mặt về Mara. Kính sau ở cạnh anh.
- **Đạo cụ, trạng thái:** đèn đỏ; đồng hồ Mara 1:11; ba tiếng gõ chậm, hai lần.
- **Ảnh:** Mara ướt, Noah, Curtis, toa 4 ngập (4).
- **Rủi ro khó nhất:** số lần gõ phải khớp tay và tiếng; nét mặt đổi từ sợ sang nhận ra khi thoại rất ít.
- **Nếu quá 30 giây:** bắt đầu từ MARA "Curtis. It's Mara."

### Clip 5. Ep8, cảnh 2: chuỗi gương

- **Bắt đầu:** MARA "Down here with me. On Andre."
- **Kết thúc:** ANDRE "Captain, I could kiss you."
- **Vì sao chọn:** một clip cho thấy đủ chuỗi và chỗ đứng của từng người. Đoạn đếm "Six" sau đó hay về truyện nhưng chủ yếu là mặt và lời.
- **Người:** cả mười người, ướt sũng.
- **Không gian:** giếng bê tông theo chiều dọc. June trên cùng, đèn chĩa lên. Luis ở chiếu nghỉ thứ hai. Andre ở chiếu nghỉ thứ nhất. Mara và Lena quỳ dưới chân thang. Dolores ở bậc thang cuối, Curtis dựa tường, Ray và Noah dưới sàn. Chỗ của Mateo kịch bản không nói.
- **Đạo cụ, trạng thái:** mảnh kính dài (Luis), gương tay (Andre), hộp phấn (Lena), đèn điện thoại (June). Ô kính tủ cứu hỏa đã vỡ.
- **Ảnh:** chín nhân vật ướt và Curtis trong ảnh duy nhất của ông, trục 4 cửa mở, gương tay (12).
- **Rủi ro khó nhất:** đường nhìn hộp phấn → gương → mảnh kính → đỉnh trục phải hợp lý qua ba tầng. Hình trong hộp phấn phải đọc được là phòng quạt khô có người ngồi.

### Clip 6. Ep10, cảnh 1: đảo nghĩa khung hình

- **Bắt đầu:** JUNE "So which side are you on?"
- **Kết thúc:** "Mara looks from the mirror to Noah, standing in front of her on the dry side, his scarred hand at his side."
- **Vì sao chọn:** cú lật của phim nằm hoàn toàn ở hình, gần như không có lời giải thích. Màn buộc tội trước đó là thoại đối đầu, dễ hơn cho model.
- **Người:** Mara, Noah, June, Andre, Ray, Dolores, Lena, Mateo, đều ướt.
- **Không gian:** Mara trước vỏ thép cạnh cửa ngăn lũ. Andre ở chiếu nghỉ thứ nhất, nghiêng gương xuống. June trên thang. Noah đứng phía khô, trước mặt Mara.
- **Đạo cụ, trạng thái:** cần bơm trong tay Mara; cửa thật đang mở; trong thép chỉ có khe cửa và hai người; trong gương thấy thêm thang và phía sông.
- **Ảnh:** tám nhân vật ướt, trục 4 cửa mở, gương tay, cần bơm (11).
- **Rủi ro khó nhất:** hai hình phản chiếu phải là cùng một khoảnh khắc từ hai góc. Nếu Mara đứng sai bên cửa, cú lật hỏng.
- **Cần biết:** Luis và Curtis không có trong danh sách người của Ep10. Đề nghị để họ ngoài khung.

### Clip 7. Ep13, cảnh 2 và 3: ba tiếng gõ, rồi đi

- **Bắt đầu:** "Black water sliding away down the walls."
- **Kết thúc:** "They haul Noah up out of the pit, streaming and coughing, the water climbing below him."
- **Vì sao chọn:** đây là kết quả của cao trào. Clip nối hai cảnh bằng một cắt cứng, nên cũng kiểm cách Seedance ghép cảnh.
- **Người:** Noah ướt, sẹo bỏng tay phải. Mara, Lena, Mateo, Ray, June ướt. Andre và Luis ở hậu cảnh nếu khung rộng.
- **Không gian:** (a) phía sông: chân tường dưới cửa, miệng ống tròn đen. (b) đáy trục: Mara quỳ, tay thò xuống hố; Ray cạnh hố; Mateo ở bậc thang cuối, rọi đèn.
- **Đạo cụ, trạng thái:** cần bơm cắm ở bơm; cửa đóng; hố trống; lớp nước mỏng quay lại quanh ngón tay Mara.
- **Ảnh:** sáu nhân vật ướt và hai người hậu cảnh, phía sông, trục 4 cửa đóng với hố mở, cần bơm (11).
- **Rủi ro khó nhất:** bàn tay sẹo phải nắm tay Mara từ trong hố, đúng sau "Elev—". Hướng nước và việc hai nơi thông nhau phải hiểu được.
- **Điều đánh đổi:** tiếng BOOM, nước xoáy xuống hố và tay Mara gõ cửa nằm ở cảnh 1, không có trong clip. Ba tiếng gõ chỉ nghe xuyên thép. Gộp cả ba cảnh sẽ vượt 30 giây. Lấy BOOM thì phải bỏ đoạn thoát ra; tôi đề nghị giữ đoạn thoát ra.
- **Nếu quá 30 giây:** kết thúc ở MARA "Ray!", khi bàn tay đã nắm được.

### Clip 8. Ep14, cảnh 1: chiếc áo

- **Bắt đầu:** "Mara stops beside a rescue truck. Its wet door gives back the street."
- **Kết thúc:** "Her hand comes up and covers his on her shoulder."
- **Vì sao chọn:** phản chiếu duy nhất không báo nguy, và cả cảnh dựa vào diễn xuất nhỏ. Phần bắt tay và cảm ơn trước đó đông người hơn nhưng nhẹ hơn.
- **Người:** Mara và Noah, quần áo còn ướt. Kịch bản không nói họ đã khô hay chưa; tôi đề nghị vẫn ướt vì trời còn mưa phùn, và để khỏi làm thêm ảnh. Lính cứu hỏa và những người khác ở xa.
- **Không gian:** phố trước ga Grand lúc rạng đông, mưa phùn. Mara đứng cạnh cửa xe, Noah phía sau cô.
- **Đạo cụ, trạng thái:** áo lính cứu hỏa khô, từ tay Noah sang vai Mara; đồng hồ 6:15 rồi 6:21; mưa thưa dần.
- **Ảnh:** Mara ướt, Noah, phố rạng đông, áo (4).
- **Rủi ro khó nhất:** sáu phút trôi qua trong một clip; chiếc áo xuất hiện trong hình trước khi khoác thật. Model có thể làm diễn xuất quá tay.

## 5. Ảnh tham chiếu: 29 ảnh

| Nhóm | Ảnh | Số |
|---|---|---|
| Nhân vật, khô | Mara, Ray, Lena, Mateo, June, Andre, Dolores, Luis | 8 |
| Nhân vật, ướt sũng | Tám người trên, sửa từ ảnh khô | 8 |
| Nhân vật, một ảnh | Noah (ướt mưa từ lúc xuất hiện), Curtis | 2 |
| Địa điểm | Toa 1 sáng đèn; toa 1 đèn đỏ; toa 4 ngập; hầm tàu có cửa thép; trục 4 cửa mở; trục 4 cửa đóng, hố mở; phía sông; phố rạng đông | 8 |
| Đạo cụ | Gương tay, cần bơm, áo lính cứu hỏa | 3 |

Hộp phấn, mảnh kính, xà beng và điện thoại tả bằng lời, theo quy tắc của Owner: chỉ vẽ đạo cụ quan trọng và lặp lại. Áo lính cứu hỏa chỉ có ở một cảnh, nhưng phải giống nhau trong hình phản chiếu và ngoài đời.

**Clip 5, 6, 7 cần 11–12 ảnh, vượt trần 10 của route cũ.** Phải dùng `888api-30img`. Phim 45 khai route này nhưng clip nhiều nhất chỉ 10 ảnh, nên trên 10 ảnh là chưa thử.

## 6. Cách chạy, chỉ sau khi Owner duyệt

1. Chép Seedance tại `eae683ac` vào lab A8; init từ `handover.json` trong bản chép. Repo thật không đổi.
2. Chỉ khai báo chín cảnh của bảng trên. Đặt chín điểm cắt để máy chia đúng tám clip, tắt ghép clip qua tập.
3. Viết hồ sơ ảnh và Contract cho chín cảnh. Director chỉ viết chín đoạn thuộc tám clip.
4. **Dừng 1:** giao Excel ảnh và Excel video, báo chi phí AI thật. Owner duyệt rồi mới tạo ảnh.
5. **Dừng 2:** Owner duyệt đủ 29 ảnh.
6. Render mỗi clip một lượt, đúng prompt đã giao. **Dừng 3:** Owner xem cả tám.

**Cần Owner cho phép ở bước 2:** điểm cắt và danh sách cảnh được ghi tay vào `resegment.json` và `film.json` của bản lab. Bình thường công cụ tự ghi hai file này. Không sửa mã.

**Quy tắc khi có sự cố:**
- Công cụ lỗi và không ra video: gửi lại nguyên prompt, không tính là render lại.
- Nền tảng từ chối nội dung: ghi lại, không sửa prompt, chờ Owner.
- Clip vượt 30 giây: chỉ dùng điểm cắt dự phòng đã nêu ở mục 4. Clip không có điểm dự phòng thì dừng và báo.

## 7. Chi phí

| Khoản | Ước tính | Căn cứ |
|---|---|---|
| Thiết kế ảnh tham chiếu | $1,5–3,0 | Phỏng đoán, chưa có số đo riêng |
| Tạo 29 ảnh | $1,5–5,8 | **Giả định** $0,05–0,20 một ảnh; cần Owner cho đơn giá |
| Contract 9 cảnh | $3,0–4,5 | Lab A7: $2,98 cho 6 cảnh |
| Director 9 đoạn | $3,0–4,0 | Lab A7: $0,33–0,42 một đoạn |
| Sửa lỗi kiểm tự động | $1,0–2,0 | Phỏng đoán |
| Compiler | $0 | Mã, không gọi AI |
| Tám lượt render đầu | khoảng $5,1 | 4,5 CNY một lượt, 36 CNY; giả định 7,1 CNY = $1 |
| **Cộng lượt đầu** | **$15,1–24,4** | |
| Dự phòng, chưa dùng | $3,9–6,1 | 8 ảnh làm lại; 4 clip render lại (18 CNY); sửa prompt |

| | Thấp | Cao |
|---|---|---|
| A8 hiện tại | $40,46 | $40,46 |
| Sau lượt đầu | $55,6 | $64,9 |
| Kể cả dự phòng | $59,5 | $71,0 |

- **Riêng tám lượt render nằm gọn trong $19,54 còn lại.** Cả gói thì chỉ vừa nếu chi phí ở nửa dưới của khoảng.
- **Nếu Owner giữ $60:** vẫn chạy được tới Dừng 1, rồi quyết tiếp bằng số thật. Không có quỹ render lại chắc chắn.
- Phần AI là giá API quy đổi. Ảnh và render là tiền thật trả cho nhà cung cấp. Chi phí của phiên điều phối không được đo.

## 8. Tiêu chí chấm lượt đầu

Mỗi mục 0, 1 hoặc 2: **2** dùng được ngay, **1** có lỗi nhưng người xem vẫn hiểu, **0** hỏng hoặc hiểu sai. Owner chấm. Tôi chỉ hỗ trợ đối chiếu prompt và ảnh tĩnh, vì không đánh giá được giọng và diễn xuất chuyển động.

| # | Mục | Đạt 2 khi |
|---|---|---|
| 1 | Nhân dạng, trang phục | Nhận ra từng người; khô hoặc ướt đúng trạng thái |
| 2 | Người nói | Mọi câu đúng miệng, đủ lời, không thêm lời |
| 3 | Diễn xuất, thoại | Cảm xúc đúng ý cảnh, không quá tay, giọng hợp người |
| 4 | Vị trí, hướng mặt | Đúng chỗ, đúng bên cửa, nhìn đúng người |
| 5 | Nước, phản chiếu | Người chưa đọc kịch bản phân biệt được hiện tại và tương lai |
| 6 | Nhân quả | Thấy được nguyên nhân, hành động, kết quả |
| 7 | Nhịp cắt | Không vội, không lê; phản ứng có đủ chỗ |
| 8 | Continuity giữa các shot | Đạo cụ, mực nước, tay và đồng hồ không nhảy |
| 9 | Sửa tay | 2: không cần; 1: chỉ cần cắt dựng; 0: phải sửa prompt, ảnh hoặc render lại |

**Nguyên nhân lỗi** ghi một mã cho mỗi lỗi:
- **KB** kịch bản thiếu hoặc mơ hồ;
- **CT** Contract sai dữ kiện;
- **ĐD** Director chọn khung hoặc nhịp sai;
- **PR** prompt ghép sai hoặc thiếu;
- **ẢNH** ảnh tham chiếu sai;
- **MODEL** prompt và ảnh đúng nhưng video không theo;
- **TT** thao tác, nhà cung cấp.

**Đề nghị đọc kết quả như sau:**
- **Đi tiếp:** ít nhất 6/8 clip không có mục nào bằng 0, và clip 1, 6, 7 đạt 2 ở mục 5 hoặc 6.
- **Sửa pipeline:** chỉ khi cùng một nguyên nhân CT, ĐD hoặc PR lặp ở ít nhất hai clip.
- **Cân nhắc lại hình thức:** khi phản chiếu hoặc nước hỏng ở từ ba clip vì MODEL. Khi đó Owner quyết, không tự sửa kịch bản.

## 9. Giới hạn của phép thử

- **Ít thoại.** Tám clip chỉ có khoảng 46 giây lời trong 208 giây. Màn đối đầu dày lời của Ep10 không được thử.
- **Không kiểm mối nối giữa hai clip liền nhau.** Các đoạn rải rác, trái với cách pilot ba đoạn liền mà Owner từng dùng.
- **Mỗi clip một lượt,** nên không tách được lỗi ngẫu nhiên của model với lỗi lặp lại.
- **Phản chiếu cho thấy tương lai chưa từng thử với pipeline này.** Dự kiến ghi bằng trường `displays`, vốn dùng cho màn hình, giấy tờ và ảnh. Đây là rủi ro kỹ thuật lớn nhất.

## 10. Owner cần quyết

1. Duyệt tám đoạn ở mục 3, kể cả đánh đổi ở clip 7.
2. Trần chi phí: $70 như đề nghị, hay giữ $60 và chỉ chạy tới Dừng 1.
3. Cho phép ghi tay điểm cắt trong bản lab (mục 6).
4. Đơn giá tạo một ảnh, và xác nhận 4,5 CNY một lượt render.
