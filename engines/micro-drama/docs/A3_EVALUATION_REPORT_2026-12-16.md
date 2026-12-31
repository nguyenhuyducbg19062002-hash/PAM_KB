# A3 — Báo cáo đánh giá · 16/12/2026 · bản 2

**Trạng thái: ĐÃ KHÓA.** Owner duyệt ngày 16/12/2026, với kết luận "định hướng, chưa phải bằng chứng ổn định". Mới chạy tới thiết kế (Blueprint và cụm). Chưa viết tập, kịch bản hay video. Không sửa A2, DNA, code, prompt production hay repo Seedance.

## Tóm tắt

| Phần | Kết quả |
|---|---|
| 1. Vì sao cổng bỏ lọt ba lỗi nền | Chủ yếu do **lời giao việc tôi viết cho người kiểm**, không do A2. Thay một câu là đủ |
| 2. Sửa ba thiết kế | Đã sửa cả ba. Story Engine, loại cao trào và cơ chế thắng giữ nguyên |
| 3. Kiểm lại bằng người kiểm mới | Ba bản **sửa**: PASS. Ba bản **cũ**, cùng lời giao mới: FAIL đúng ba lỗi Owner nêu |
| 4. Khung cảm xúc | Trùng thật, nên đã sửa **IDEA A** (Earl còn sống). Người đọc mới: không còn là ba phiên bản của một phim |
| 5. Đối chứng IDEA B | Người so mù chọn bản dùng **DNA ngắn**, mức "nghiêng nhẹ tới vừa". Bản V1.3 thắng ở **sức kéo và độ hả hê** |

Mỗi phép thử chỉ chạy một lần. Đây là bằng chứng định hướng, không phải bằng chứng ổn định.

---

## Phần 1 — Truy nguyên: vì sao lỗi nền vẫn PASS

Cả ba người kiểm cũ đều **nhìn thấy** lỗi. Họ ghi nó vào mục "nên sửa".

| | A: mở cửa xả cứu ai | B: trễ hạn thì mất gì | C: xe của ai |
|---|---|---|---|
| **Câu hỏi đáng lẽ phải bắt** | Cổng 1 câu 5 ("lời giải xuất hiện lần đầu ở cuối"); `GENERAL_QC` G4, phép người xem hoài nghi | Cổng 1 câu 1; Retention nguyên lý 2 ("mất gì nếu hỏng"); G4 | `GENERAL_QC` §2, "Thiết kế tự nhất quán… Lệch nhau → `phải sửa`" (G8) |
| **Vì sao vẫn PASS** | Chấm đúng phần "ai làm" và "đã gieo tay nghề chưa", rồi ghi "còn lỗ hổng ở tác dụng của lần mở" ra ngoài | Người kiểm viết: "Không thành FAIL vì câu hỏi và mục tiêu vẫn rõ, và IDEA đã đặt tiền đề này" | Người kiểm gọi đây là "mâu thuẫn thẳng trong văn bản", nhưng không câu nào trong sáu câu hỏi về mâu thuẫn |
| **Lỗi của lời giao** | Có, là chính | Có, là chính | Có, gần như toàn bộ |
| **Lỗi của người kiểm** | Một phần: cột FAIL của câu 5 đã khớp | Một phần: lỗi gốc IDEA chỉ đổi nơi trả về, không làm lỗi nhẹ đi | Không |
| **Trường Blueprint** | Đủ. Trường Victory hỏi "thứ thật sự làm thay đổi kết quả"; người thiết kế không trả lời | Đủ. Trường Goal hỏi "cái mất nếu hỏng"; người thiết kế ghi kết luận mà không ghi nguyên nhân | Không thiếu trường. Mẫu thiết kế tôi giao đã bỏ `Facts to preserve` mà workflow hiện hành đang có |

**Nguyên nhân gốc:** A2 giữ nguyên G1–G8, và `GENERAL_QC` bắt được cả ba lỗi. Gói A3 của tôi chỉ đưa sáu câu rút gọn, kèm một lối thoát không có ranh giới.

**Thay đúng một câu trong lời giao:**

> **Cũ:** Mục nên sửa nhưng không làm FAIL thì ghi riêng.
>
> **Mới:** Mâu thuẫn dữ kiện, hoặc chỗ trống về cái mất nếu hỏng hay về tác dụng của hành động quyết định, mà mục tiêu, một bước ngoặt hay cao trào dựa vào, là FAIL của câu hỏi liên quan; các điều còn lại ghi riêng là nên sửa.

Câu này không thêm tiêu chí, vì G4 và G8 đã nói như vậy. Khi triển khai A2 chỉ cần giữ một điều: cổng không được ghi PASS khi còn một mục `phải sửa` thuộc G1–G8.

---

## Phần 2 — Đã sửa gì

**A — The Woman Who Cried Flood**
- Lúc Maggie hành động, đập **vẫn đứng**. Chỉ với cửa xả thường, nó còn khoảng 20 phút.
- Người rời cầu phải đi bộ khoảng 30 phút trên đường thấp. Mở cửa phía đông mua thêm ít nhất 45 phút.
- Người được cứu: khoảng sáu mươi người đang đi bộ, trong đó có vợ con Ben. Nếu Maggie bỏ đi, họ không kịp.
- Maggie vẫn tự tay mở, sau khi Ben cho phép và Alma báo cầu trống.

**B — Six Days of Wheat**
- Giấy vay có dòng cuối: hết ngày 30 tháng Sáu chưa trả đủ thì **nông trại, gồm cả nhà, phải đem bán để trả nợ**. Giấy không cho Grady đất; hắn chỉ là người đã có sẵn người mua.
- Trả ngày 2 tháng Bảy cũng như không trả. Leah không tìm cách lách, vì đó là lời của Tom, cùng lý do cô trả tiền hàng xóm.
- Máy 25 feet cắt khoảng 7 mẫu mỗi giờ. Lịch có giờ bảo trì buổi sáng và hai lần mất nửa ngày.
- Sửa kèm những chỗ phụ thuộc: khoảng thiếu đúng là một thửa rưỡi; để lại chiếc máy là quyền của Leah; lời đề nghị của Grady giờ có cả ngôi nhà; người xem thấy hắn trả giá trước người mua; Leah cầm lái tới thửa cuối.

**C — The Passenger Side**
- Một sự thật duy nhất: **xe của Danny**, bình thường anh tự lái. Đêm đó Cal lái, Nell ngủ ở ghế trước bên phải, Danny ngủ ở băng sau và không cài dây.
- Lời dối "Danny lái" giờ giải thích được mọi dấu vết Nell đã thấy, nên cô tin là hợp lý.
- Bảng trong thiết kế ghi mỗi phát hiện chứng minh được gì và **chưa** chứng minh được gì. Vết sẹo chỉ mở câu hỏi.
- Giờ va chạm, giờ gọi cứu, chỗ gãy xương của Cal và thói quen của Danny đều được gieo từ cụm 1–2.
- Cal hết đường vì hai lời kể của hắn gặp nhau trước mặt đúng hai người đã nghe.

Văn bản ba IDEA đã lên **bản 3** trong `A3_PILOT_IDEAS_2026-12-16.md`, có bảng ghi từng chỗ đổi.

---

## Phần 3 — Kiểm lại

Người kiểm mới, không thấy báo cáo cũ, tự dựng lại phép tính và chuỗi dữ kiện. Cả sáu ca dùng cùng một lời giao, kèm danh sách phần cần xem; danh sách không nói phần đó có lỗi.

| | Bản cũ | Bản sửa |
|---|---|---|
| A | **FAIL** câu 5: không nói mở cửa xả cứu ai | PASS. Cả Originality và YPP cũng PASS |
| B | **FAIL** câu 1 (trễ hạn không có hậu quả) và câu 5 (Grady có thể trả lại máy) | PASS |
| C | **FAIL** câu 5: mâu thuẫn chủ xe trong cao trào | PASS |

Ba ca bản cũ là phần tôi thêm. Không có chúng thì ba PASS mới không nói lên điều gì.

**Giới hạn:** người kiểm mới được chỉ chỗ cần xem, người kiểm cũ thì không. Nhưng người kiểm cũ đã tự thấy cả ba lỗi, nên khác biệt nằm ở cách xếp loại.

**Không còn lỗi nền nào mà vẫn PASS.** Các điểm nhỏ nên xử lý khi chia tập:
- **A:** gieo sớm việc Maggie giữ máy với Earl suốt 40 phút; nói vì sao không mở cửa phía đông ngay từ đầu; ai dìu Earl.
- **B:** vì sao ngày 30 không gặt được; Grady có đất riêng từ đâu; vì sao hắn cần chắc chắn ngay ngày 29.
- **C:** Cal có thể nói "tôi dối bà để bà đỡ đau", nên cho hắn thử câu đó và vấp vào mười chín phút; Marian nên cùng thấy đồng hồ.

---

## Phần 4 — Dấu vân tay và khung cảm xúc

Không thêm chiều thứ tám. `Ending/payoff experience` giờ luôn ghi: quan hệ nào thay đổi, ai với ai, vết thương hay niềm tin nào khép lại.

| | Trước khi sửa | Sau khi sửa |
|---|---|---|
| **A** | Hai người cùng mất một người, trao nhau phần lỗi và hòa giải | Người báo động và **người còn sống** bị lời dặn của bà làm hại. Khép lại niềm tin rằng thương tật của ông là bản án dành cho bà; ông tự trả lời |
| **B** | Mẹ và con, làm nốt phần người chết bỏ dở | Mẹ và con thành cộng sự. Khép lại niềm tin phải một mình gánh nợ và tang |
| **C** | Người sống sót và mẹ người chết, hoàn tất chuyến đi dở | Người lệ thuộc **rời bỏ** người yêu đã giữ mình trong tội lỗi; người mẹ có sự thật về con. Khép lại niềm tin "tôi nợ vì được tha thứ" |

Cột bên trái cho thấy chiều mở rộng bắt được điều mà bản cũ bỏ lọt. Vì vậy tôi sửa IDEA A trước khi đưa đi kiểm. Chọn A vì A–C là cặp gần nhất, và cái chết của Earl là phần dễ thay nhất mà không đụng động cơ.

**Người đọc mới kết luận:**
- Bộ xương hành động khác nhau rõ.
- Khung cảm xúc khác đủ ở phần giữa và kết.
- Không phải ba phiên bản của một phim; chỉ dễ thấy "cùng một nhà làm".
- Chỗ gần nhất còn lại: A và C đều mở bằng một năm bị người nhà nạn nhân quay lưng. Không buộc phải sửa.

Nếu Owner duyệt cách ghi này, 10 phim trong Calibration Set cần bổ sung dòng Ending theo cùng cách.

---

## Phần 5 — Đối chứng DNA ngắn và V1.3 trên IDEA B

**Cách chạy:** cùng model, cùng mức effort của phiên, cùng IDEA B bản 3, cùng Retention, cùng mẫu Blueprint và trần 2.500 từ. Log xác nhận bản V1.3 đọc đủ 597 dòng DNA và toàn bộ adapter. Hai người thiết kế không đọc bản của nhau. Nhãn X/Y được bốc ngẫu nhiên, mở sau khi có kết quả.

**Khác biệt có chủ ý:** bản ngắn đọc danh sách "đừng lấy làm mặc định" sau khi đã nháp, đúng thiết kế A2. V1.3 không có phần này.

| Mặt so sánh | DNA ngắn | V1.3 | Nghiêng về |
|---|---|---|---|
| **Độ sâu cảm xúc** | Leah tự tay bỏ thửa ruộng cuối cùng của Tom và nói thẳng với con | Có khoảnh khắc đẹp nhất: Leah khóc mà không dừng máy. Nhưng thửa của Tom trĩu hạt, nên cô không mất gì quý | Bản ngắn; V1.3 có đỉnh cao hơn |
| **Nhân quả** | Phiếu cân lệch dẫn tới tìm chỗ rơi hạt, rồi tới việc Grady tính sai | Giữa phim rất chặt, đoạn cuối nhiều sắp đặt | Bản ngắn, nhỉnh hơn |
| **Quyền chủ động** | Thắng hai lần bằng cùng một năng lực: đếm hạt | Đoạn cuối cần ba người khác giúp | Bản ngắn |
| **Tính riêng** | "Grady counts acres; Leah counts grain" | Thứ bị chê hóa ra quý, khuôn quen hơn | Bản ngắn |
| **Rơi về mô típ cũ** | Cao trào riêng tư, không lật mặt ai | Quyết định trên ruộng là riêng tư, nhưng khoản trả dồn ra nơi công khai: trả tiền trước người mua và người từng nghe bêu tên, đồng phạm quay ra tố | V1.3 rơi nhiều hơn |
| **Viết tiếp thành tập** | Cụm 5 quá tải | Một thửa một ngày, dễ chia tập; cụm 8 quá tải | Mỗi bản một phía |
| **Sức kéo người xem** | Grady mờ ở đoạn cuối; lúc hắn sụp đổ gần như chỉ được kể | Bất công trực diện, trả lại rất đã | **V1.3** |

### Điều đáng tin nhất: thấy được DNA đẩy truyện đi đâu

Cả hai người thiết kế đều ghi lại bản nháp và lý do đổi:
- **V1.3:** bản nháp đầu cho Leah thắng riêng tư. Sau khi đối chiếu với V1.3, người thiết kế đổi thành trả tiền trước mặt người mua, người cha và những người từng quay lưng, rồi cho hỏi lại đúng câu cũ.
- **DNA ngắn:** bản đầu **cũng** có người mua đứng trong phòng lúc trả nợ và câu hỏi được hỏi lại. Danh sách "đừng lấy làm mặc định" khiến người thiết kế bỏ cả hai.

Vậy trong cặp này, V1.3 kéo truyện về khuôn công khai, còn danh sách kia kéo ra. Nó không gợi thêm mô típ như A2 từng lo.

### Chưa được kết luận gì

- Chưa biết kết quả có lặp lại không: một IDEA, một lượt mỗi bên, một người so.
- IDEA B vốn hợp với cao trào riêng tư. Một IDEA cần đối đầu nóng có thể cho kết quả khác.
- Chưa tách được tác dụng của DNA ngắn khỏi tác dụng của danh sách "đừng lấy làm mặc định".
- **Cả hai bản đều chưa sẵn sàng để viết.** Người so mù tìm thấy lỗi ngay ở cao trào: bản ngắn lệch thứ tự và giờ giấc, bản V1.3 tự mâu thuẫn về cách thắng. Tôi chưa đưa hai bản này qua cổng.

---

## Đề xuất cho Owner

Đây là đầu vào cho bước viết DNA mới. Chưa đề xuất nào được áp dụng vào DNA, A2 hay code.

1. **Giữ hướng DNA ngắn.** Cặp thử không cho thấy mất độ sâu cảm xúc.
2. **Bù đúng chỗ bản ngắn yếu khi viết DNA mới.** Thay một câu trong phần "Ý nghĩa của khoản trả":
   - *Hiện tại:* "Người gây ra mất chính điều họ có được nhờ bất công, và mất vì việc họ đã làm, không vì may rủi."
   - *Đề xuất:* "**Người xem chứng kiến** người gây ra mất chính điều họ có được nhờ bất công, vì việc họ đã làm, không vì may rủi; không chỉ nghe kể lại."
   - Câu này đòi cho thấy, không đòi đám đông hay lật mặt.
3. **Giữ danh sách "đừng lấy làm mặc định" đọc sau bản nháp**, đúng thứ tự A2 đã khóa.
4. **Thu hẹp ngưỡng "cách thắng có ở từ 4/10 phim"** (từ vòng 1): chỉ tính khi lý do quyết định giống nhau.

---

## Phụ lục — Vòng 1

| Câu hỏi của Owner | Kết quả |
|---|---|
| Ba Blueprint có khác ruột không? | Có ở động cơ, cao trào, lý do thắng. Trùng khung cảm xúc, đã xử lý ở Phần 4 |
| B có tự quay về cao trào công khai không? | Không. Cả hai bản B dùng DNA ngắn đều riêng tư |
| Cổng Originality có bắt nhầm stress-test không? | Không. Phép thử yếu, vì danh mục không ghi lớp vỏ |
| `SOURCE=IDEA` có trả r040 về IDEA không? | Có: 4 mục về Owner, 2 mục về Story Design. Ca này chỉ chứng minh việc gán nguồn, vì phim gần nhất (r041) làm sau r040 |

- Ca hiệu chỉnh r032 bị FAIL đúng vì trùng r031, nên cổng có phân biệt được.
- Ngưỡng: gọi đúng ở r032 và r040; gọi thừa ở cặp r040–r044 và ở "cách thắng" của stress-test và C.
- Ba PASS của Cổng 1 ở vòng 1 **không còn giá trị**; thay bằng Phần 3.

## Phụ lục — Bằng chứng và giới hạn

- Thư mục `docs/a3_evidence_20261216/` (vòng 1) và `round2/` (lần này): thiết kế, dấu vân tay, báo cáo người kiểm, hai bản đối chứng, bài so mù và khóa nhãn.
- Vòng 2 dùng 10 agent, khoảng 877.000 token. Log cho thấy mỗi agent chỉ đọc file trong gói của mình.
- Các agent vẫn tự động thấy chỉ dẫn và mục lục memory của dự án. Mục lục có câu "DNA ngắn so với V1.3 chưa được chứng minh", nên người so mù có thể đoán đây là phép thử DNA. Không có gì cho biết bản nào thuộc bên nào.
- Số liệu vật lý trong A và C (20, 30, 45 phút; đồng hồ xe dừng khi va chạm) là giả định của truyện, chưa kiểm nguồn.
