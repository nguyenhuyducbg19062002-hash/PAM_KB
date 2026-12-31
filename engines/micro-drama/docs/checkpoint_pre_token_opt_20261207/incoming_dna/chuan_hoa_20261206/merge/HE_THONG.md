# HE_THONG_DNA_V1.2
## GEPA STUDIO — Bộ nguyên lý cảm xúc và cơ chế giữ chân dành cho AI biên kịch Micro Drama Hệ thống – Nâng cấp

**Trạng thái:** V1.2 — bổ sung Visual Storytelling từ hai nguồn HT01/HT02; giữ nguyên nền tảng V1.1 để kiểm nghiệm bằng sáng tác. Chưa nghiệm thu hiệu quả retention hoặc sản xuất.

<<<<<<< genres
**Đồng bộ V1.2 (05/12/2026):** chỉ đồng bộ với năm DNA còn lại: Sinh tồn trong bảng ranh giới I.4 lấy theo định nghĩa của SINH_TON_TAN_THE_DNA và không còn ghi là DNA chưa hoàn thành; "bốn DNA đã chốt" thành "năm DNA đã chốt còn lại"; C1–C3 thành tiêu đề riêng. Không đổi nguyên lý, module, điều kiện hay dẫn chứng.

**Phạm vi hiệu chỉnh:** F01 sắc nét bản sắc; F02 bảo toàn chênh lệch và bất ngờ; F03 mật độ giá trị; F04 khai thác tiềm năng tiền đề; F05 phân định chức năng; F06 chống làm mềm. Giữ 3 cốt lõi, 12 module, 11 nhóm giữ chân. Không bổ sung nguồn hoặc chứng cứ thực nghiệm mới.
=======
**Phạm vi hiệu chỉnh V1.1 (lịch sử):** F01 sắc nét bản sắc; F02 bảo toàn chênh lệch và bất ngờ; F03 mật độ giá trị; F04 khai thác tiềm năng tiền đề; F05 phân định chức năng; F06 chống làm mềm. Giữ 3 cốt lõi, 12 module, 11 nhóm giữ chân. Không bổ sung nguồn hoặc chứng cứ thực nghiệm mới.

**Phạm vi V1.2:** Chỉ bổ sung Phần X (Visual Storytelling) và tham chiếu Evidence riêng; không thay đổi 3C, 12A, 11R hoặc các phần nội dung 0–IX của V1.1. Hai nguồn Visual là báo cáo mới, không phải chứng cứ thực nghiệm retention. Các phát biểu về tập mẫu và phiên bản trong phần 0–IX là lịch sử của V1.1.
>>>>>>> moi

**Triết lý:** CỨNG VỀ NGUYÊN LÝ – MẠNH VỀ CẢM XÚC – LINH HOẠT VỀ TRIỂN KHAI – TỰ DO VỀ SÁNG TẠO.

---

## 0. Phạm vi, chứng cứ và thẩm quyền

### 0.1. Cơ sở nghiên cứu

Tổng hợp ba báo cáo NotebookLM (N1: nghiên cứu ban đầu; N2: audit và bổ sung; N3: nghiên cứu cuối) về 11 video review/tóm tắt YouTube, ký hiệu S01–S11. S01 được N2/N3 xác định là phần 3; S10 được mô tả là bản đầy đủ, nhưng chưa đối chiếu độ bao quát tác phẩm gốc. S02 và S09 có cơ chế gần nhau nhưng điều kiện kích hoạt khác nhau theo báo cáo; chưa có xác nhận độc lập về số tác phẩm duy nhất, danh mục URL, transcript, độ hoàn chỉnh của các nguồn còn lại. Không coi 11 video là 11 tác phẩm độc lập đã xác minh.

Tập mẫu gồm 9 nam chính, 2 nữ chính theo danh mục; thiên về nghịch tập, làm giàu, nhận thức, học tập, sinh kế, tình thân và đối đầu. Thiếu mẫu hệ thống điểm danh, tự động/định kỳ xuyên suốt, hệ thống lựa chọn làm động lực chủ đạo, nhiều ký chủ, hệ thống công khai, hệ thống phát triển chậm, phần thưởng nhỏ, bối cảnh phương Tây. S10 là đối chiếu quan trọng về hệ thống đối kháng; S06 có yếu tố ngẫu nhiên theo N3. Không đánh đồng một ví dụ với chứng minh tính phổ quát.

Mã S trong tài liệu dẫn đến tình tiết do báo cáo ghi nhận, không phải transcript được xác minh độc lập. Không tái tạo lời thoại nguyên văn, số tiền, ngưỡng kích hoạt, biểu cảm, thời điểm hay chi tiết mâu thuẫn nếu không cần cho chức năng. S01 là đoạn muộn nên không suy ra toàn bộ cấu trúc mở đầu/kết thúc; S03, S05, S07, S08 không dùng làm chứng cứ chính cho bản sắc nếu chưa chứng minh được hệ thống chi phối. S10 chưa đủ căn cứ xác định DNA chính ở cấp toàn phim. Các nhận định về sức hút là giả thuyết thiết kế, không phải quan sát tâm lý hoặc dữ liệu retention đã đo. Ví dụ sáng tạo được ghi rõ.

### 0.2. Phân định trách nhiệm

DNA quy định bản sắc, lời hứa cảm xúc, cơ chế kịch tính, giữ chân, nhân quả đặc trưng, điều kiện, ngoại lệ và lỗi làm mất chức năng. Không phải pipeline viết, dàn ý mẫu, công thức số cảnh, số tập, định mức thời lượng hoặc hướng dẫn quay dựng.

Pipeline viết kịch bản chịu trách nhiệm triển khai IDEA/DNA, nhân vật, logic, continuity, hành động, lời thoại, ý nghĩa diễn xuất, nhịp, thời lượng và QC. Pipeline tạo prompt video độc lập. Không sửa năm DNA đã chốt còn lại hoặc hai pipeline từ tài liệu này. Lỗi triển khai thuộc pipeline tương ứng, không tự động bổ sung luật DNA để vá một kịch bản.

### 0.3. Thẩm quyền ba tầng

Tầng 1 bảo toàn bản sắc ở cấp toàn phim nếu Hệ thống là DNA chính hoặc đồng chi phối; Tầng 2 chỉ ràng buộc chức năng của cơ chế đã chọn; Tầng 3 là lựa chọn tự do. Phần giữ chân mô tả chức năng trải nghiệm, không phải trình tự bắt buộc hoặc bộ yêu cầu độc lập thứ hai. Ví dụ, ma trận và tên module không có thẩm quyền tạo luật mới. Ưu tiên nguyên lý và nhân quả trong phạm vi áp dụng.

### 0.4. Nhất quán quy luật, không đồng nhất với tất định

Bảo toàn tiền đề về khả năng, điều kiện, đối tượng, phạm vi, chi phí, quyền hạn, xác suất nếu đã thiết lập, cách phản hồi và hệ quả của hệ thống. Quy luật có thể được khám phá dần, hiểu sai rồi đính chính, hoặc biến đổi theo căn cứ nội tại. Không tùy tiện thay luật, sinh chức năng hoặc ban thưởng để cứu nhân vật hay kéo dài phim.

Hệ thống có thể ngẫu nhiên, thiên vị, lừa dối, có ý thức hoặc vô tri, hào phóng hoặc khắt khe, ổn định hoặc thay đổi. Không bắt buộc minh bạch xác suất, giải thích toàn bộ luật, có giao diện, chống gian lận, giới hạn, nhiệm vụ, hình phạt hay chi phí. Một hệ thống cố tình lừa ký chủ vẫn nhất quán nếu hành vi ấy có căn cứ trong tiền đề, không đồng nghĩa mọi thông báo của nó phải đúng. Không ép hệ thống ngẫu nhiên trả phần thưởng liên quan vật kích hoạt nếu quy luật không quy định như vậy.

Phân biệt nhận được tài nguyên, quyền sử dụng, năng lực thực hiện và hệ quả thực tế. Có quyền mở cửa không mặc định biết cách vận hành cả căn cứ; có điểm không mặc định mua được mọi thứ. Ngược lại, nếu hệ thống đã cấp năng lực hoàn chỉnh hoặc tự thực hiện kết quả, không tự tước công dụng hoặc chèn trở ngại giả. Kiểm tra việc thực thi trong từng cảnh thuộc pipeline viết.

---

## I. Bản sắc và lời hứa cảm xúc

### 1. Một cơ chế điều phối đặc biệt tạo ra những khả năng và hệ quả mới

Trong phạm vi thiết kế GEPA, Hệ thống là một cơ chế giả tưởng điều phối trạng thái, quyền hạn, cơ hội, nhiệm vụ, thông tin, tài nguyên, năng lực hoặc hệ quả theo một chế độ vận hành có ý nghĩa đối với câu chuyện. Nó không chỉ là tên gọi của một khả năng siêu nhiên: **chính hoạt động điều phối, cấp phát, đánh giá, mở khóa, chuyển đổi, phát triển, áp đặt hoặc can thiệp của cơ chế ấy** là nguồn của kỳ vọng và nhân quả trọng tâm.

Dấu hiệu chức năng có thể gồm theo dõi trạng thái hoặc điều kiện có ý nghĩa, xác lập quyền lợi/nhiệm vụ, phân bổ hoặc chuyển đổi nguồn lực, lựa chọn/kích hoạt khả năng, thay đổi trạng thái hay áp đặt quỹ đạo lên một hoặc nhiều đối tượng. Không yêu cầu đủ các dấu hiệu, không dùng riêng một dấu hiệu để tự động phân loại. Dấu hiệu đặc trưng là có thể phân biệt về chức năng giữa cơ chế điều phối và thứ mà nó cấp, kiểm soát hoặc làm thay đổi; sự phân biệt này không đòi hai thực thể tách biệt. Một khả năng biến đồ vật thành vàng theo điều kiện cố định chưa mặc định là Hệ thống; nếu chính quy chế xác lập điều kiện, quyền chuyển đổi, cách cấp hoặc điều chỉnh kết quả trở thành đối tượng kỳ vọng và nhân quả trọng tâm, có căn cứ xem xét Hệ thống hoặc giao thoa. Không coi việc có điều kiện, có quy luật hay có nhiều công dụng tự thân là đủ. S02/S09 được mô tả là chuyển đổi trạng thái nhận thức thành hiện thực; S06 chuyển đổi hành vi và tài nguyên thành nhiều loại lợi ích; S11 tích điểm và đổi tài nguyên; S10 điều phối nhiệm vụ và khí vận theo hướng đối kháng.

Hệ thống có thể thuộc nhân vật chính, phản diện, người thân, cộng đồng hoặc không có ký chủ cụ thể; có thể xuất hiện một lần hoặc xuyên suốt, vận hành chủ động, tự động, theo chu kỳ, theo lựa chọn, ngẫu nhiên, bí mật hoặc công khai. Không bắt buộc nhân vật sở hữu, điều khiển, hưởng lợi, hiểu luật hay muốn nâng cấp. Không đồng nhất Hệ thống với mọi thuật toán thông thường, mọi sức mạnh có điều kiện hay mọi vật phẩm có công dụng lặp lại.

Tên “Hệ thống – Nâng cấp” bao gồm các nhánh phát triển năng lực, tài nguyên, trạng thái hoặc khả năng mới và các nhánh trong đó hệ thống chi phối kỳ vọng dù không tăng cấp. Nâng cấp là một lời hứa/nhánh cơ chế có điều kiện, không phải nghĩa vụ tăng chỉ số của mọi câu chuyện Hệ thống. Tu luyện, tiến hóa tự nhiên hoặc phát triển nghề nghiệp không tự động là Hệ thống.

### 2. Lời hứa cảm xúc có thể khai thác

- **Tò mò và kinh ngạc:** Hệ thống sẽ phản hồi gì, cấp gì, thay đổi gì hoặc còn quy luật nào chưa biết?
- **Thành quả và tiến triển:** Từ một cơ hội có thể phát triển thành kỹ năng, tài sản, sự an toàn, tác phẩm hoặc cuộc sống mới như thế nào?
- **Niềm vui thông minh và sáng tạo:** Nhân vật sử dụng, lựa chọn, phối hợp hoặc khai thác cơ chế ra sao?
- **Tự do và làm chủ:** Những lựa chọn trước đây không thể thực hiện nay trở thành khả thi, hoặc nhân vật thoát khỏi quỹ đạo bị áp đặt.
- **Gắn kết, chăm sóc và chữa lành:** Tài nguyên, quyền hạn hoặc cơ hội hệ thống tạo ra thay đổi quan hệ và đời sống ra sao?
- **Hồi hộp, bí ẩn và chống lại:** Hệ thống muốn gì, kết quả sẽ ra sao, nhân vật có thể chịu tác động, thoát khỏi hoặc đảo ngược cơ chế ấy không?
- **Công nhận và hả hê:** Những ưu thế được tích lũy hoặc cơ chế phản công tạo ra thay đổi nhận thức, vị thế và hậu quả nào?
- **Hài hước và hưởng thụ:** Quy luật kỳ lạ tạo tình huống trớ trêu hoặc trải nghiệm đáng mong chờ ngay cả khi không có phản diện.

Không bắt buộc có đủ. Cảm xúc mạnh không đồng nghĩa áp chế, chiến đấu, giàu lên hoặc phục thù. Khi đã hứa đối đầu, công lý hay phản công mạnh, không làm mềm tùy tiện; khi hứa khám phá, kiến thiết, tận hưởng hoặc tình thân, không chèn kẻ thù để giả tạo kịch tính.

### 3. Phép thử bản sắc và mức độ chi phối

Thử bỏ cơ chế điều phối, giữ các khả năng/tài nguyên tương đương có thể thay thế bằng tiền đề khác; so sánh lời hứa cảm xúc, kỳ vọng trọng tâm, lựa chọn và chuỗi hệ quả. Đồng thời hỏi liệu cái hấp dẫn nằm ở **cách cơ chế tạo/điều phối khả năng và hệ quả**, hay chủ yếu ở **việc sử dụng khả năng đã có**. Không chỉ so sánh kết quả cuối, cũng không giả định người không có hệ thống phải bất lực. Phép thử bổ sung: giả định giữ nguyên công dụng nhưng loại bỏ cơ chế cấp, điều phối hay áp đặt nó; nếu chỉ mất giao diện hoặc nguồn gốc, Hệ thống chưa phải DNA chính. Nếu mất kỳ vọng trọng tâm về việc điều kiện được xác lập, kết quả được phân bổ, quyền lợi thay đổi hoặc cơ chế bị đối phó, Hệ thống có thể đồng chi phối. Phân định theo nội dung thật sự của tiền đề, không bắt buộc cơ chế có nhiều tầng, nhiều phần thưởng hay sự tồn tại độc lập.

- **DNA chính hoặc đồng chi phối:** Hoạt động hoặc ảnh hưởng của hệ thống tạo ra một phần quan trọng của điều khán giả mong chờ ở cấp toàn phim và định hình các tình thế, lựa chọn, hệ quả trọng tâm. Bỏ cơ chế điều phối làm mất đáng kể chức năng này. C1–C3 được bảo toàn.
- **DNA bổ trợ:** Hệ thống có chức năng đáng kể ở một số tình huống, nhưng nguồn hấp dẫn xuyên suốt chủ yếu đến từ DNA khác. Có thể vận dụng module phù hợp mà không ép đủ C1–C3 ở cấp toàn phim.
- **Lớp vỏ:** Tên gọi/giao diện hệ thống có thể thay bằng một phương tiện khác mà gần như không mất chức năng đáng kể; có thể bỏ nếu không phục vụ câu chuyện.

Phân loại theo chức năng, không theo số lần xuất hiện, số cảnh, số nhiệm vụ, chủ sở hữu, khả năng tự quyết hay tính tốt/xấu. Một lần can thiệp vẫn có thể chi phối toàn phim nếu toàn bộ kỳ vọng hướng tới điều kiện, lần can thiệp hoặc hệ quả của nó. Nếu chỉ cấp năng lực ban đầu rồi kỳ vọng tập trung vào năng lực đó, thường là DNA khác với Hệ thống bổ trợ (S03 theo báo cáo).

### 4. Ranh giới với DNA khác

| DNA/nhánh | Nguồn kỳ vọng trọng tâm | Phép phân định |
|---|---|---|
| Dị năng | Khả năng khác thường và những gì có thể làm/biết/chịu tác động | Có năng lực theo luật không mặc định có hệ thống. Hệ thống có thể cấp năng lực; xem khán giả chờ cơ chế điều phối hay khai thác năng lực. |
| Bảo vật | Công dụng và hệ quả của vật phẩm đặc biệt | Bảo vật có thể chứa hệ thống, nhưng công dụng đầu vào–đầu ra đơn thuần chưa đủ. Vị trí vật lý hay khả năng bị trộm không phải ranh giới quyết định. |
| Trùng sinh | Cơ hội thay đổi vận mệnh bằng trải nghiệm đã sống | Hệ thống có thể hỗ trợ lựa chọn; phân định động lực từ ký ức hay cơ chế vận hành. |
| Xuyên không | Khác biệt có ý nghĩa giữa các thực tại | Dịch chuyển có thể do hệ thống tạo ra; phân định sức hút của khác biệt và của cơ chế điều phối. |
| Bất công – Quả báo | Phẫn nộ, phản công, công lý và hậu quả | Nhận thưởng có thể phục vụ trả thù; không biến trả thù thành điều kiện của Hệ thống. |
| Sinh tồn – Tận thế | Điều kiện sống trở thành vấn đề có ý nghĩa: duy trì, bảo vệ, tái lập hoặc nâng cao điều kiện sống | Hệ thống có thể cấp tài nguyên hoặc tạo hiểm họa; xem kỳ vọng sinh tồn và kỳ vọng vận hành có đồng chi phối không. |
| Tu luyện/tiến hóa | Phát triển sức mạnh, hình thái, thành quả | Tăng cấp tự nhiên không mặc định là Hệ thống; cơ chế phân bổ/mở khóa giả tưởng có thể tạo giao thoa. |

Bảo vật ở đây chỉ là đối chiếu khái niệm; không tuyên bố DNA riêng của GEPA đã hoàn thành. Sinh tồn có DNA riêng (SINH_TON_TAN_THE_DNA); dòng Sinh tồn trong bảng chỉ phục vụ phân định, định nghĩa theo DNA đó. Không phân loại loại trừ nhau. S07 là đối chiếu về công dụng nhân bản và phát triển thành quả, không phải chứng cứ chính xác lập bản sắc Hệ thống. S05/S08 là đối chiếu thông tin đặc biệt; vai trò phụ trợ là phân loại tạm theo báo cáo. S10 tách trục chủ thể (phản diện), vai trò (đối kháng) và mức độ chi phối (chưa chốt toàn phim). Không sửa định nghĩa Dị năng (DI_NANG_DNA) thành năng lực nội tại bắt buộc.

---

## II. Kiến trúc ba tầng DNA

### Tầng 1 — Ba cốt lõi ở cấp toàn phim

#### C1. Cơ chế điều phối đặc biệt có chức năng thực sự

Hệ thống tạo, phân bổ, điều chỉnh, mở khóa, chuyển đổi hoặc áp đặt những khả năng, điều kiện, trạng thái hay hệ quả có ý nghĩa thông qua cơ chế vận hành được thiết lập. Không yêu cầu công nghệ, bảng điểm, nhiệm vụ, có ý thức, tính tất định hoặc tỷ lệ lợi ích vượt trội. Cơ chế điều phối phải có chức năng nhận diện được trong tiền đề (cấp, đánh giá, phân bổ, điều chỉnh, chuyển đổi hoặc áp đặt), không chỉ là cách gọi khác của công dụng. Một công dụng cố định có điều kiện không tự động đạt C1; cũng không loại trừ hệ thống đơn chức năng nếu hoạt động điều phối thực sự có ý nghĩa. Đọc cùng phép thử tại I.3 và C2–C3.

#### C2. Kỳ vọng có ý nghĩa phát sinh từ hoạt động của hệ thống

Một phần quan trọng điều khán giả mong chờ đến từ việc cơ chế sẽ phản hồi, cấp phát, mở khóa, tác động, vận hành, được khai thác hoặc bị chống lại như thế nào. Kỳ vọng có thể hướng vào kết quả, quá trình, bí ẩn, mối quan hệ, nguy cơ hay hệ quả; không bắt buộc khán giả tự dự đoán, hiểu hết luật hoặc chờ nhận thưởng lặp lại.

#### C3. Hệ quả có ý nghĩa và không thể thay thế

Cơ chế vận hành của hệ thống định hình đáng kể tình thế, lựa chọn, khả năng, nhận thức, quan hệ hoặc kết quả trọng tâm. Hệ quả có thể tích cực, tiêu cực hoặc hỗn hợp; nhỏ về quy mô nhưng lớn về ý nghĩa. Không cần vượt trần xã hội, trở nên vô địch hoặc lật đổ trật tự quyền lực.

C1 trả lời hệ thống làm gì; C2 trả lời vì sao hoạt động ấy đáng chờ đợi; C3 trả lời hoạt động ấy thực sự thay đổi điều gì. Đây là chuẩn sáng tác GEPA, được đề xuất từ ba báo cáo và audit, không phải ba định luật phổ quát đã kiểm chứng trên mọi tác phẩm. Không bắt cả ba xuất hiện trong mỗi cảnh.

### Tầng 2 — Cơ chế tăng cường có điều kiện

| Mã | Chức năng phân biệt |
|---|---|
| A1 | Khám phá, thử nghiệm và xác lập quy luật |
| A2 | Kích hoạt, phản hồi và nhận kết quả |
| A3 | Chênh lệch giá trị, bất ngờ và quy đổi nghịch lý |
| A4 | Lựa chọn, phân bổ và đánh đổi |
| A5 | Khai thác, phối hợp và biến lợi ích thành công dụng thực tế |
| A6 | Tích lũy, phát triển và mở ra khả năng kế tiếp |
| A7 | Quyền hạn hoặc lợi thế chưa sử dụng |
| A8 | Ranh giới, điều kiện và ma sát trong khai thác |
| A9 | Phản ứng, công nhận và đảo chiều nhận thức |
| A10 | Đối đầu nhiều lượt có cơ chế hệ thống tham gia |
| A11 | Quan hệ với hệ thống, chống áp đặt và giành quyền tự quyết |
| A12 | Hệ quả phi vật chất, gắn kết và tận hưởng thành quả |

Không có số module tối thiểu. Một tình huống có thể thực hiện nhiều chức năng; không lặp tình tiết để đáp ứng nhiều mã. Các module dưới đây là hệ thống hóa phục vụ sáng tác, không phải danh mục được nguồn chứng minh độc lập.

**Phân định nhóm dễ trùng:** A2 là phản hồi/nhận kết quả; A3 là sức nặng chênh lệch hoặc bất ngờ của kết quả; A5 là công dụng thực tế; A6 là khả năng tiếp theo do kết quả mở ra; A7 là kỳ vọng do quyền lợi đã có nhưng chưa dùng; A12 là giá trị trải nghiệm, cảm xúc và quan hệ của thành quả. Một lần nhận và sử dụng phần thưởng có thể đồng thời thực hiện các chức năng này; không phải sáu bước nối tiếp hay sáu tình huống bắt buộc. Chỉ bảo toàn chức năng thực sự được chọn, không thêm cảnh minh họa cho từng mã.

### Tầng 3 — Mô típ sáng tạo mở

Giao diện, giọng nói, thương thành, nhiệm vụ, điểm danh, quay thưởng, lựa chọn, cấp độ, điểm kinh nghiệm, hệ thống hoàn tiền, nghề nghiệp, nuôi dưỡng, lãnh địa, học tập, sinh tồn, bảo vật chứa hệ thống, giao kèo huyền bí, ký chủ tập thể, hệ thống đối kháng, tiền thưởng, vật phẩm, quyền truy cập, danh hiệu, tài nguyên và biến thể khác. Không bắt buộc sao chép vỏ bọc Trung Quốc. Mô típ không phải module độc lập hoặc bằng chứng về bản sắc.

---

## III. Đặc tả các cơ chế tăng cường

### A1. Khám phá, thử nghiệm và xác lập quy luật

**Chức năng:** tạo tò mò về cơ chế và những khả năng nó mở ra. **Nhân quả:** dấu hiệu hoặc phản hồi → giả thuyết, thử hoặc quan sát → kết quả xác nhận/đính chính → khả năng mới có ý nghĩa. Khán giả có thể biết trước, khám phá cùng nhân vật hoặc chỉ biết một phần.

**Điều kiện:** sự không chắc chắn về hoạt động hệ thống có giá trị với câu chuyện. Không buộc thử nghiệm, giải thích dài, bảng hướng dẫn hoặc hệ thống phải có kẽ hở. Luật rõ ngay từ đầu vẫn hợp lệ; thử nghiệm thất bại không bắt buộc. S02, S06, S09 là dẫn chứng được báo cáo về điều kiện nhận thức, quy đổi và ranh giới.

### A2. Kích hoạt, phản hồi và nhận kết quả

**Chức năng:** làm rõ điều đáng chờ và giải tỏa khi cơ chế phản hồi. **Nhân quả:** điều kiện, mốc, lựa chọn, sự kiện hoặc vận hành tự động → hệ thống xử lý → kết quả xuất hiện, bị trì hoãn, thay đổi hoặc không đạt → kỳ vọng được trả lời hoặc biến đổi.

**Điều kiện:** bản thân phản hồi có ý nghĩa. Có thể phản hồi nhanh, chậm, định kỳ, thụ động, định tính, ngẫu nhiên hoặc bất lợi; không cần thông báo thành công hay hành động xứng đáng với phần thưởng. Không áp đặt phản hồi tức thì đầu phim. S01, S02, S06, S09, S11 hỗ trợ các biến thể; S01 chỉ là nguồn phân mảnh. S06 có quay thưởng theo N3.

### A3. Chênh lệch giá trị, bất ngờ và quy đổi nghịch lý

**Chức năng:** kinh ngạc, thỏa mãn, hài hước hoặc cảm giác cơ hội đột phá. **Nhân quả:** thiết lập giá trị hoặc kỳ vọng thông thường → quy luật chuyển đổi tạo ra kết quả khác biệt → thể hiện ý nghĩa chênh lệch đối với mục tiêu hoặc tình thế.

**Điều kiện:** chênh lệch hoặc bất ngờ là nguồn hấp dẫn đã chọn. Phân biệt hai hướng: (a) giá trị vượt xa chuẩn thông thường của thế giới truyện, dù khán giả đã biết chính xác kết quả; (b) kết quả bất ngờ so với điều khán giả dự kiến, dù giá trị không lớn về vật chất. Có thể phối hợp hoặc dùng độc lập. Khi tiền đề hứa phần thưởng phi thường, nhận thưởng dễ dàng, giàu có nhanh hay lợi thế áp đảo, phải bảo toàn sức nặng của chênh lệch ấy; không tự giảm phần thưởng, thêm hình phạt hoặc buộc nhân vật chịu khổ để cân bằng. Thể hiện giá trị bằng hệ quả hoặc trải nghiệm phù hợp, không chỉ con số. Có thể đổi phế phẩm, lời đồn, cảm xúc thành lợi ích (S02, S06, S09, S11); chi phí có thể cao (S01, S04, S10 là đối chiếu). Không bắt lợi ích cực lớn, chi phí cực thấp hoặc luôn vượt dự đoán. Không nâng tiền thưởng vô hạn để thay cho ý nghĩa. Phần thưởng nhỏ đúng lúc vẫn có thể mạnh; cơ chế này không bắt buộc trong truyện hệ thống đối kháng.

### A4. Lựa chọn, phân bổ và đánh đổi

**Chức năng:** mong chờ cách nhân vật chọn và giá trị của hệ quả. **Nhân quả:** có các phương án/nguồn lực/quyền lợi thực sự khác nhau → nhân vật cân nhắc theo mục tiêu hoặc giá trị → lựa chọn làm thay đổi khả năng hay tình thế → hệ quả cho thấy ý nghĩa của quyết định.

**Điều kiện:** lựa chọn có ý nghĩa và luật cho phép. Không ép mọi phương án có giá ngang nhau, mọi lựa chọn gây tổn thất hoặc mọi hệ thống có cửa hàng. S11 được N3 mô tả có phân bổ điểm giữa cứu đói và sinh kế dài hạn; chưa kiểm tra chi tiết gốc. Hệ thống lựa chọn chuyên biệt còn thiếu mẫu; mở rộng là giả thuyết.

### A5. Khai thác, phối hợp và hiện thực hóa lợi ích

**Chức năng:** thỏa mãn trước cách nhân vật biến thứ nhận được thành kết quả đáng quan tâm. **Nhân quả:** hệ thống tạo tài nguyên, khả năng, quyền hạn hoặc thông tin → cách sử dụng có căn cứ → công dụng/hệ quả được thể hiện. Có thể kết hợp nhiều lợi ích, ứng dụng mới, trực tiếp hưởng thụ hoặc để hệ thống tự thực hiện theo tiền đề.

**Điều kiện:** ý nghĩa của phần thưởng không kết thúc ở việc nhận nó, hoặc cách sử dụng là lời hứa quan trọng. S06 được báo cáo có chuỗi vật phẩm/kỹ năng mở ra các cơ hội khác; S11 đổi điểm lấy vật tư; S05/S08 đối chiếu giá trị của thông tin khi chuyển thành quyết định. Không ép thêm trở ngại, nghiệp vụ, đối thủ hoặc nhiều bước; có thể nhận và ứng dụng ngay trong cùng khoảnh khắc. A5 khác A2: A2 là điều xảy ra khi cơ chế phản hồi, A5 là giá trị thực tế của kết quả ấy.

### A6. Tích lũy, phát triển và mở ra khả năng kế tiếp

**Chức năng:** cảm giác tiến triển và kỳ vọng vào chân trời mới. **Nhân quả:** kết quả đã có → thay đổi nguồn lực, quyền hạn, lựa chọn, kỹ năng, hiểu biết hoặc quan hệ → tạo khả năng/mục tiêu tiếp theo. Tái đầu tư là một biến thể, không phải điều kiện.

Tăng tiến có thể theo chiều sâu (hoàn thiện một kỹ năng), chiều rộng (thêm công dụng), quy mô (nhiều tài nguyên hơn), mức độ tự do, chất lượng thành quả, hoặc quan hệ. S01 giai đoạn mở rộng, S04 phát triển học thuật, S06 chuỗi tài nguyên, S11 tích điểm; S07 chỉ là đối chiếu kiến thiết. Không mặc định số liệu tăng liên tục, cấp sau mạnh hơn, mọi phần thưởng phải tái đầu tư hoặc tất cả phim đi từ nghèo đến thống trị. Thành quả có thể ổn định hoặc đạt đủ rồi kết thúc. A6 khác A5: A5 hiện thực hóa công dụng, A6 làm thay đổi khả năng về sau.

### A7. Quyền hạn hoặc lợi thế chưa sử dụng

**Chức năng:** mong chờ thời điểm và cách dùng một thứ đã sở hữu hoặc đã được cấp quyền. **Nhân quả:** lợi thế/quyền lợi có ý nghĩa được gieo → khán giả nhận ra một khả năng áp dụng → tình huống thích hợp xuất hiện → cách sử dụng, lựa chọn không dùng hoặc hệ quả giải tỏa kỳ vọng.

**Điều kiện:** có khoảng cách kỳ vọng có ý nghĩa giữa sở hữu và sử dụng. Có thể là võ thuật chưa bộc lộ (S06), kỹ năng nghề, thuốc cứu người, tài nguyên xây dựng, quyền mở khóa hoặc khả năng giúp người thân (các biến thể sau là minh họa sáng tạo). Không cần giấu đối phương, chờ giao chiến, có người coi thường hay trì hoãn bằng số cảnh. Khác A2: đã có quyền lợi, không còn chờ nhận; khác A5: trọng tâm là sự chờ đợi, không chỉ công dụng.

### A8. Ranh giới, điều kiện và ma sát trong khai thác

**Chức năng:** tò mò về khả năng hợp lệ, sự sáng tạo và bất định có căn cứ. **Nhân quả:** mục tiêu gặp điều kiện hoặc giới hạn đã thiết lập → nhân vật thử, thích nghi, tìm cách hợp lệ hoặc chấp nhận hệ quả → luật được hiểu sâu hơn hoặc tình thế thay đổi. S06 bị từ chối một số cách nhặt phế liệu; S02 được báo cáo loại trừ thông đồng. Không khẳng định chính xác chi tiết khi chưa có nguồn gốc.

**Điều kiện:** ranh giới của hệ thống có chức năng cảm xúc. Không buộc hệ thống có chống gian lận, điểm yếu, trừ điểm, giới hạn hay chi phí; không bổ sung luật mới chỉ để làm nhân vật yếu đi. Khai thác kẽ hở hợp lệ khác với phá quy luật. Tính nhất quán ở Phần 0 luôn có hiệu lực, còn việc khai thác giới hạn để tạo sức hút là tùy chọn. A1 tập trung vào hiểu luật; A8 tập trung vào ma sát và ứng phó với luật.

### A9. Phản ứng, công nhận và đảo chiều nhận thức

**Chức năng:** thỏa mãn, xúc động, hài hước hoặc kinh ngạc khi người khác thay đổi nhận thức. **Nhân quả:** thiết lập niềm tin hoặc kỳ vọng của người liên quan → hoạt động hệ thống hoặc thành quả có căn cứ làm lung lay niềm tin → phản ứng, kiểm chứng hoặc chống trả → nhận thức, hành vi hoặc quan hệ thay đổi. S02, S04, S06, S09 được báo cáo có các dạng khác nhau.

Không bắt buộc công khai, sỉ nhục, người hùa, kẻ ác, phản ứng phóng đại hay bằng chứng pháp lý. Khi đã chọn vả mặt công khai, bảo toàn áp lực và phần thưởng phản ứng tương xứng; không thay phản ứng bằng một câu kể. Với học tập hoặc tình thân, sự tin tưởng, niềm vui hoặc ngưỡng mộ có thể tự đủ. A9 khác A10: không cần hành vi của người phản ứng kích hoạt hệ thống.

### A10. Đối đầu nhiều lượt có cơ chế hệ thống tham gia

**Chức năng:** tăng tiến căng thẳng hoặc hài hước, tạo mong chờ về cách xung đột tự biến đổi bởi quy luật. **Nhân quả:** hành động/lời thoại/niềm tin của một bên làm thay đổi điều kiện vận hành → hệ thống tạo phản hồi hoặc trạng thái mới → các bên nhận thức, điều chỉnh, chống trả → thay đổi điều kiện và hệ quả. Một bên có thể tự củng cố bẫy của chính mình. S02 là dẫn chứng trung tâm về lời đồn và đối đầu; S09 đối chiếu nghịch lý hoài nghi; S10 về thao túng cơ chế đối kháng.

Khi chọn đối đầu nhiều lượt, mỗi lượt phải có giá trị mới: thay đổi thông tin, điều kiện, áp lực, lựa chọn, vị thế hoặc hậu quả; không chỉ lặp khinh thường và thông báo thưởng. Hệ thống có thể làm thay đổi lợi thế của hai phía chứ không nhất thiết đứng về nhân vật chính. Đòn phản công có thể diễn ra ngay, tích lũy hoặc được giải tỏa về sau; không quy định số lượt. Nếu đã có lời hứa quả báo, hậu quả cần tương xứng và nhìn thấy được; không làm mềm hoặc kéo dài giả tạo. Không ép một tình huống không đối đầu sử dụng A10.

### A11. Quan hệ với hệ thống, chống áp đặt và quyền tự quyết

**Chức năng:** hồi hộp, khám phá, tự do, tin cậy hoặc xung đột giữa mục tiêu và cơ chế điều phối. **Nhân quả:** hệ thống đưa ra điều kiện, mục tiêu, thông tin, tác động hoặc quỹ đạo → nhân vật chấp nhận, sử dụng, hợp tác, nghi ngờ, từ chối, chịu đựng hoặc đối phó → hệ quả thay đổi quan hệ với hệ thống hay khả năng lựa chọn. S10 hỗ trợ nhánh hệ thống đối kháng; các hệ thống có ý thức, hợp tác hoặc chia sẻ là hướng mở rộng chưa đủ mẫu.

Không bắt buộc hệ thống có ý thức, âm mưu, có thể từ chối nhiệm vụ hoặc nhân vật luôn giành quyền điều khiển. Nhân vật bị ép buộc hay được bảo vệ tự động vẫn có thể hấp dẫn nếu lời hứa nằm ở khám phá, quan hệ, hậu quả hoặc khả năng tự do. Không biến tự động hóa hợp lệ thành lỗi; lỗi là tước bỏ chức năng cảm xúc đã hứa hoặc thay thế mọi lựa chọn/hệ quả có ý nghĩa bằng cứu nguy tùy tiện. Hệ thống đối kháng có thể là DNA chính, không chỉ một mô típ.

### A12. Hệ quả phi vật chất, gắn kết và tận hưởng thành quả

**Chức năng:** làm cho kết quả có giá trị sống động qua trải nghiệm, quan hệ, cảm xúc hoặc chất lượng cuộc sống. **Nhân quả:** điều hệ thống mở ra → được trải nghiệm, sử dụng hoặc chia sẻ → thay đổi cảm nhận, quan hệ, an toàn, niềm vui, tự do hoặc ý nghĩa cá nhân. S04 đối chiếu niềm vui học tập; S05 và S07 đối chiếu tình thân/kiến thiết; S11 có động lực nuôi con theo báo cáo.

Không đòi nhân vật phải vị tha, làm giàu, xây dựng cộng đồng, hàn gắn tổn thương hoặc có quá khứ khổ đau. Hưởng thụ có thể là phần thưởng trọng tâm. Khoảng nghỉ không phải đoạn vô nghĩa và không chỉ dùng để lấy đà cho xung đột; có thể kết thúc bằng thành quả đủ đầy. A12 khác A9: không cần thay đổi nhận thức của người chứng kiến; khác A6: không cần tạo bậc phát triển mới.

---

## IV. Mạng lưới giữ chân (Retention Engine)

Các R mô tả điều người xem có lý do muốn biết, cảm nhận hoặc chứng kiến. Các A là cơ chế có thể tạo những trải nghiệm đó. Không dùng R và A như hai checklist bắt buộc. Một phim có thể phối hợp nhiều chức năng trong cùng tình huống, không có số tối thiểu, thứ tự cố định hoặc mốc thời lượng. Không khẳng định hiệu quả retention đã được đo.

### R1. Hook và lời hứa xuyên suốt

Cho khán giả đủ sớm một điều đáng quan tâm về hệ thống và hệ quả của nó: một phản hồi lạ, một điều kiện, một khả năng, một tình thế bị áp đặt, hoặc một mục tiêu mà cơ chế có thể làm thay đổi. Có thể mở trước khi hệ thống xuất hiện nếu tình huống tạo kỳ vọng có nghĩa. Không cần nghịch cảnh, thức tỉnh, cảnh thông báo dài hoặc mốc giây. Kết thúc trả lời lời hứa trọng tâm bằng hệ quả thực sự; không nhất thiết hệ thống biến mất, hoàn tất mọi nhiệm vụ hay đạt cấp tối đa.

### R2. Kỳ vọng nhận được gì và khi nào

- **Kết quả đã biết:** người xem biết điều kiện hoặc mục tiêu và mong chờ mốc hoàn thành, cách đạt, khả năng thành công hoặc cái giá. S01 là ví dụ được báo cáo về mục tiêu giảm cân có lợi ích định trước (không suy ra toàn bộ quá trình từ P3).
- **Kết quả chưa biết:** chờ khám phá loại, giá trị, công dụng hoặc hệ quả của phản hồi; S06 có quay thưởng. Không cần ngẫu nhiên mọi lần, công bố xác suất hay cố tình giấu thông tin đã rõ.
- **Kết quả tự động/định kỳ:** kỳ vọng có thể hướng vào lần cấp tiếp theo, cách phân bổ, hệ quả hoặc thay đổi trạng thái thay vì nỗ lực. Mẫu độc lập dạng này còn thiếu, là hướng sáng tác cần kiểm nghiệm.

Kết quả có thể là phản hồi bất lợi hoặc thất bại, không chỉ phần thưởng. Kỳ vọng nhận kết quả khác kỳ vọng ứng dụng sau khi đã nhận.

### R3. Kỳ vọng vào công dụng và thời điểm ứng dụng cụ thể

Gieo rõ thứ vừa nhận hoặc quyền lợi đã có mở ra khả năng gì, tại sao việc áp dụng có ý nghĩa đối với mục tiêu hiện tại hoặc một tình huống được dự báo. Khán giả có thể mong cách dùng, người sẽ được giúp, kết quả, phản ứng hay hệ quả ngoài dự kiến. Không ép trì hoãn nếu sử dụng ngay là hợp lý. S06 có lợi thế kỹ năng trước các tình huống mới; áp dụng trong kiến thiết/học tập là biến thể rộng hơn. Phân biệt quyền lợi chưa nhận (R2), đã nhận nhưng chưa dùng (A7/R3), và đã dùng tạo cơ hội mới (R4).

### R4. Kỳ vọng thành quả mở ra khả năng mới

Một kết quả có thể mở ra tài nguyên, công dụng, hiểu biết, quyền hạn, quan hệ, trải nghiệm hoặc mục tiêu mà trước đó chưa thể có; khán giả muốn chứng kiến chặng tiếp theo. Không cần quy mô tăng liên tục. Kết quả trước có thể được hưởng trọn trước khi phát triển tiếp; có thể dừng ở một thành quả đủ ý nghĩa. S04, S06, S11 hỗ trợ các hướng phát triển; S07 đối chiếu kiến thiết.

### R5. Khán giả tự hình thành kỳ vọng từ quy luật

Khi quy luật đủ dễ hiểu, người xem có thể tự tưởng tượng lần áp dụng tiếp theo, khả năng phối hợp, tình huống trớ trêu hoặc cách chống lại. S02/S09 là nguồn nổi bật: điều kiện tin tưởng/hoài nghi tạo khả năng dự đoán khác nhau. Có thể cho nhân vật thực hiện điều khán giả mong chờ, vượt kỳ vọng có căn cứ, hoặc khiến họ hiểu sâu hơn luật. Không bắt buộc khán giả phải suy đoán, nhân vật phải thông minh hơn người xem hoặc cú twist luôn vượt dự đoán. Cơ chế này cũng có ở Dị năng/Xuyên không; nét riêng ở đây là kỳ vọng hướng vào **hoạt động điều phối của hệ thống**, không chỉ công dụng năng lực. Khi tiền đề gợi ra những khả năng đặc biệt đáng chờ đợi, ưu tiên khai thác các khả năng có sức nặng nhất đối với lời hứa đã chọn; đừng thu hẹp quy luật phong phú thành một kiểu nhận thưởng hoặc một màn đảo chiều lặp lại. Không buộc khai thác mọi khả năng, mở thêm công dụng ngoài luật hay thay đổi tiền đề chỉ để gây bất ngờ.

### R6. Kỳ vọng vào quyết định, điều kiện, bí ẩn và quyền tự quyết

Tạo lý do quan tâm tới cách chọn, điều kiện vận hành, mục đích của hệ thống, cách nhân vật ứng phó, hoặc hệ quả của việc chấp nhận/từ chối. Không cần cả hai phương án đều khó khăn hay hệ thống có động cơ riêng. Với truyện hệ thống đối kháng, kỳ vọng có thể tập trung vào việc giải mã và thoát khỏi tác động chứ không nhận thưởng. S10 là đối chiếu quan trọng; S11 hỗ trợ phân bổ nguồn lực.

### R7. Kỳ vọng về phương thức, phản ứng và đối đầu

Khi kết quả chưa rõ, thể hiện điều còn thiếu, nguy cơ hoặc khả năng xảy ra hệ quả. Khi khán giả tin nhân vật sẽ thắng, sức hút có thể chuyển sang thắng bằng cách nào, thời điểm, phản ứng, công dụng, ý nghĩa hoặc hậu quả. Không nhất thiết thêm đối thủ mạnh hơn. Trong đối đầu có hệ thống tham gia, mỗi lượt có thể đổi điều kiện kích hoạt và tình thế (A10). Trong không đối đầu, phản ứng kinh ngạc, niềm vui, công nhận, khám phá hay hoàn thiện kỹ năng có thể mang giá trị tương đương. Không ép sỉ nhục, vật chứng, người hùa hoặc đảo chiều xã hội.

### R8. Kỳ vọng ngắn, trung và dài hạn đan xen

Có thể phối hợp lời hứa dài hạn với một phần thưởng sắp nhận, quyền lợi chưa dùng, mục tiêu gần, bí ẩn luật hoặc chặng phát triển. Các câu hỏi có ý nghĩa và được giải đáp hoặc chuyển hóa; không mở tuyến chỉ để kéo dài. Một tuyến đơn với nhiều chặng đủ ý nghĩa vẫn hợp lệ; không cần đủ ba tầng thời gian ở mọi đoạn. Mốc mở khóa tương lai có thể tạo kỳ vọng nhưng không cần đồng hồ đếm ngược.

### R9. Trì hoãn, giải tỏa, chuyển tiếp và điểm ngắt

Trì hoãn tốt làm tăng ý nghĩa của kết quả, cung cấp thông tin, thay đổi tình thế hoặc cho phép tiến triển. Nếu đã đủ điều kiện nhận thưởng theo tiền đề, không vô cớ trì hoãn. Giải tỏa có thể là nhận, sử dụng, phát hiện, thất bại có ý nghĩa, thoát áp đặt hoặc tận hưởng thành quả. Câu hỏi mới có thể phát sinh từ hệ quả, khả năng mới, mục tiêu còn lại; không bắt buộc thêm hiểm họa ngay. Điểm ngắt có thể đặt trước phản hồi, trước ứng dụng, tại lựa chọn hoặc hệ quả đáng quan tâm; không gượng cắt trước mọi phần thưởng. Khoảng nghỉ có chức năng tự thân, không phải khoảng trống cần lấp đầy.

### R10. Duy trì sức hút khi nhân vật đã giàu, mạnh hoặc hệ thống tự động

Thay vì mặc định tăng độ khó, có thể chuyển câu hỏi từ có đạt được không sang nhận/khai thác gì tiếp, chất lượng thành quả, lựa chọn, khám phá, sáng tạo, tự do, trải nghiệm, quan hệ hoặc hệ quả. Với hệ thống đã mạnh từ đầu, thể hiện đầy đủ điều hấp dẫn đã hứa; không giảm sức mạnh tùy tiện. S04 minh họa chiều sâu học thuật; S06 chuyển loại lợi ích; S10 minh họa đối phó cơ chế; S07 chỉ đối chiếu kiến thiết và chăm sóc. Truyện tự động hoàn toàn thiếu mẫu chính nên là hướng thử nghiệm, không tuyên bố đã kiểm chứng. Khi sức hút ban đầu đến từ lợi thế phi thường, đừng tự hạ lợi thế; chuyển trọng tâm sang những công dụng, đối tượng, quyết định, hệ quả hoặc trải nghiệm mới có căn cứ mà chính tiền đề mở ra. Có thể giữ một công dụng nếu mỗi lần khai thác tạo giá trị cảm xúc khác biệt; không bắt tăng cấp hay thêm biến cố.

### R11. Giữ chân cấp vi mô

Một lượt hành động, lời thoại, phản ứng hay phản hồi có thể thay đổi điều khán giả biết, mong chờ, lo ngại, hiểu về luật, mục tiêu, lựa chọn, giá trị kết quả hoặc hệ quả. Không ép mỗi lượt tạo cliffhanger hay thông tin mới nếu chức năng là tận hưởng, biểu đạt cảm xúc hoặc củng cố ý nghĩa. Khi dùng đối đầu, tránh nhiều lượt đồng nghĩa; khi dùng nhận thưởng, tránh thông báo liên tiếp không làm thay đổi cảm nhận hay tình thế. **Bảo toàn mật độ giá trị cảm xúc:** ở cấp cụm tình huống, các lượt phải cùng tạo hoặc củng cố điều đáng xem: kỳ vọng, áp lực, hiểu biết, phát hiện, chuyển biến quan hệ, giải tỏa hoặc cảm nhận thành quả. Một phản ứng im lặng, nhịp chờ hoặc khoảng hưởng thụ có thể có giá trị lớn; lỗi là kéo dài hoặc lặp lại mà không làm tăng, chuyển hóa hay hoàn thành chức năng cảm xúc. Không dùng quyền tự do hình thức làm lý do bỏ mắt xích đáng xem. Phân tích chức năng trước, không áp định mức lượt, cảnh, twist hoặc thời gian; kiểm tra nhịp và lời thoại cụ thể thuộc pipeline viết.

**Ba hướng kỳ vọng trung tâm có thể phối hợp:** nhận kết quả (R2) → ứng dụng (R3) → khả năng tiếp theo (R4). Mũi tên minh họa quan hệ nhân quả có thể có, không phải chu trình bắt buộc. Có thể dùng một, nhiều, đảo trật tự, lồng nhau hoặc bỏ nếu kỳ vọng đặc trưng nằm ở bí ẩn, chống lại, tình thế bị tác động. Sức hấp dẫn của kết quả khác sức hấp dẫn của ứng dụng, và cả hai khác sức hấp dẫn của phát triển.

---

## V. Giải phẫu tình huống nguồn và minh họa sáng tạo

Các mô tả nguồn dưới đây là tái cấu trúc chức năng từ báo cáo, không phải transcript, shot list hoặc chuỗi lượt đã xác minh. Không sao chép câu chữ, đạo cụ, con số hoặc dàn cảnh.

### 1. S02 — Đối đầu và quy đổi nhận thức (A1, A2, A9, A10; R5, R7)

- Một người nghi ngờ vị thế của nhân vật và gây áp lực công khai: khán giả muốn biết điều gì sẽ được chứng minh.
- Lời nói và suy diễn của những người xung quanh thay đổi trạng thái tin tưởng: khán giả liên hệ với điều kiện của hệ thống đã gieo.
- Điều kiện đạt và hệ thống hiện thực hóa lợi ích: kỳ vọng về quy luật được giải tỏa.
- Đối phương có thể tiếp tục nghi ngờ thực tại mới; phản hồi và hệ quả thay đổi vị thế: mong chờ phản ứng và kết quả đối đầu.

Giá trị đặc trưng không chỉ là giàu để vả mặt, mà là xung đột có thể tác động ngược vào chính cơ chế tạo lợi ích. Không khẳng định mỗi lời vu khống đều có tác dụng; phải đúng điều kiện được thiết lập. Không buộc các truyện khác dùng livestream, xe sang, giấy tờ hoặc nhiều người tin.

### 2. S09 — Điều kiện hoài nghi và nghịch lý lòng tin (A1, A2, A8, A10; R5, R6)

- Điều kiện hoài nghi tạo ra lợi ích khi lời nói bị nghi ngờ.
- Sự tin tưởng tăng lên có thể khiến điều kiện khó kích hoạt hơn: thành quả quan hệ đồng thời làm thay đổi cách khai thác.
- Nhân vật đưa ra phát ngôn khác thường để tác động vào trạng thái hoài nghi; người xem muốn biết có hợp lệ không.
- Phản hồi và hệ quả cụ thể tạo ra hài hước, giải quyết tình thế hoặc thay đổi quan hệ.

Điểm giá trị là một thay đổi cảm xúc/nhận thức có thể làm biến đổi điều kiện cơ chế. Không áp ngưỡng cụ thể chưa xác minh, không khái quát mọi hệ thống phải có nghịch lý hoặc mục tiêu nhận thức.

### 3. S06 — Khám phá, nhận thưởng và phát triển lợi ích (A1–A3, A5–A8; R2–R5)

- Nhặt phế phẩm và nhận phản hồi bất thường xác lập khả năng đặc biệt.
- Thử cách khai thác khác và bị từ chối theo báo cáo: làm rõ ranh giới.
- Nhặt vật khác hoặc quay thưởng tạo loại lợi ích mới: người xem muốn biết kết quả.
- Lợi ích đã nhận được sử dụng trong tình thế khác, có thể mở thêm nguồn lực hoặc quan hệ: kỳ vọng chuyển từ sở hữu sang công dụng và khả năng tiếp theo.

Không cần cho phần thưởng luôn liên quan vật kích hoạt; nếu có quy luật đó thì bảo toàn. Không quy định luôn có thử gian lận, thắng lớn hoặc phản diện. Phân tích báo cáo không xác nhận chính xác số tiền, vật phẩm hay chuỗi y thuật.

### 4. S04 — Niềm vui học tập và chiều sâu năng lực (A5, A6, A9; R3, R4, R7, R10)

- Bài toán khó tạo lời hứa về phương thức giải và khả năng nhận thức.
- Trạng thái ham học/năng lực được hệ thống hỗ trợ làm thay đổi cách nhân vật tiếp cận vấn đề.
- Kết quả thể hiện sự hiểu biết hoặc mở ra thách thức trí tuệ mới, kèm phản ứng của người liên quan nếu phù hợp.

Không cần phản diện; sức hút có thể nằm trong quá trình hiểu và chinh phục vấn đề. Chưa xác minh liệu hệ thống đồng chi phối toàn phim hay năng lực đã cấp là động lực chính. Không bắt các phim học thuật phải thi đấu, được trường danh tiếng công nhận hoặc trở nên vô địch.

### 5. S11 — Phân bổ nguồn lực và chăm sóc (A2, A4–A6, A12; R2–R4, R6)

- Hành vi tạo kinh ngạc làm thay đổi nguồn điểm theo điều kiện được báo cáo.
- Có nhu cầu tức thời và khả năng phát triển lâu dài; lựa chọn tài nguyên có ý nghĩa khác nhau.
- Tài nguyên được sử dụng cho cuộc sống hoặc sinh kế, thể hiện giá trị và quan hệ.

Giá trị nằm ở cách nguồn lực có thể biến thành lựa chọn và hệ quả, không chỉ số điểm. Không bắt buộc hy sinh, nuôi con hoặc làm kinh ngạc người khác. Chi tiết phân bổ trong N3 chưa được đối chiếu gốc.

### 6. S10 — Hệ thống đối kháng (A1, A8, A10, A11; R5–R7)

- Cơ chế của đối phương gắn nhiệm vụ hoặc tác động với một mục tiêu khác.
- Nhân vật chính nhận ra hoặc suy luận về luật; kỳ vọng hướng đến cách chống lại.
- Hành động làm thay đổi điều kiện/tình thế khiến đối phương và hệ thống phản hồi; cuộc đối đầu biến đổi.
- Hệ quả giải đáp câu hỏi về khả năng thoát khỏi hoặc đảo ngược quỹ đạo bị áp đặt.

Không cần nhân vật chính là ký chủ hoặc được hệ thống thưởng. Không mặc định mọi hệ thống có âm mưu, mọi câu chuyện phải giết hệ thống. Tầm chi phối của Hệ thống so với Trùng sinh, Dị năng, Sinh tồn ở cấp toàn phim chưa xác minh.

### 7. S07 — Nguồn đối chiếu Bảo vật: kiến thiết và tận hưởng

Công dụng nhân bản tạo tài nguyên; tài nguyên được dùng cho sinh kế, bữa ăn và nơi ở; quan hệ hợp tác có thể mở rộng thành quả. Đây là minh họa về ứng dụng, phát triển và hưởng thụ mà không chứng minh chiếc chậu là Hệ thống. Không suy từ đầu vào–đầu ra sang bản sắc. S05/S08 tương tự là nguồn đối chiếu thông tin đặc biệt và ứng dụng.

### 8. Minh họa sáng tạo ngoài tập mẫu (không phải dẫn chứng)

**Hệ thống tự động, không đối thủ:** Một người được cấp mỗi tuần một quyền cải thiện khu vườn với công dụng khác nhau. Người xem chờ quyền tiếp theo (R2), cách kết hợp với những thay đổi đã có (R3), trải nghiệm khu vườn trở thành nơi sinh hoạt mong muốn (R4/A12). Không cần biến thành đế chế, giới hạn giả hoặc phản diện. Nếu chỉ là chiếc xẻng thần có một công dụng cố định, phân định lại bản sắc.

**Hệ thống có chi phí cao:** Một cơ chế cho phép chọn khôi phục một phần ký ức đã mất nhưng mỗi lựa chọn đóng lại một quyền khác theo tiền đề. Lời hứa là lựa chọn, hệ quả và ý nghĩa của ký ức (A4/A11), không phải lợi ích vượt trội. Không áp biến thể đánh đổi lên mọi hệ thống.

**Hệ thống công khai:** Cộng đồng cùng tham gia một cơ chế cấp quyền cải tạo không gian; sự phối hợp, phân bổ và hệ quả của các quyết định là trọng tâm. Không cần ký chủ độc quyền hoặc bảng xếp hạng. Hướng ngoài mẫu cần kiểm nghiệm.

**Lợi ích đã có, không cần vả mặt:** Nhân vật nhận một quyền truy cập xưởng sáng tạo rồi chờ dịp sử dụng để hoàn thành món quà. Kỳ vọng hướng tới cách thực hiện, sản phẩm và phản ứng người nhận. Không bắt hệ thống phải cấp thêm nhiệm vụ sau đó.

---

## VI. Bảo toàn cường độ cảm xúc và nhân quả khi sáng tạo

1. **Giữ lời hứa đã chọn; tự do về hình thức, không thỏa hiệp về chức năng.** Khi hứa phần thưởng lớn, thể hiện sức nặng của nó; khi hứa phát triển, cho thấy sự khác biệt có ý nghĩa; khi hứa chống áp đặt, cho thấy hệ quả của việc đối phó. Không thay thế giá trị đặc trưng bằng thông báo, kể lại hoặc số liệu trống rỗng. Không đồng nhất cường độ với âm lượng, bạo lực, phản diện hay quy mô tài sản. Không tự giảm phần thưởng, chênh lệch, sức mạnh, mức đối đầu, phản ứng hoặc hậu quả đã hứa chỉ vì chúng không phải điều kiện bắt buộc. Không bắt buộc sử dụng một cơ chế không đồng nghĩa được triển khai cơ chế ấy hời hợt. Sức nặng cần tương xứng với lời hứa, không phải tối đa hóa mọi biểu hiện; kết quả tinh tế hoặc tức thời vẫn hợp lệ nếu trả lời trọn vẹn kỳ vọng.
2. **Giữ quyền tự quyết đúng tiền đề.** Nhân vật có thể chủ động, phụ thuộc, bị cưỡng ép, nhận lợi ích thụ động hoặc chịu tác động. Khi câu chuyện hứa trí tuệ và lựa chọn, hệ thống không tùy tiện làm thay mọi quyết định; khi hứa tự động hóa hoặc sức mạnh vượt trội, không bắt nhân vật lao động vô ích để chứng minh phẩm chất. Quyền tự quyết có thể nằm ở mục tiêu, cách sử dụng, quan hệ và hệ quả.
3. **Giữ ý nghĩa của phần thưởng.** Giá trị có thể vật chất, tri thức, quyền hạn, cảm xúc, tự do, công dụng hoặc thay đổi tình thế. Không bắt buộc mọi phần thưởng phải dùng ngay, phải có công dụng lâu dài, phải tái đầu tư hoặc có đạo đức. Nếu đã gieo kỳ vọng quan trọng vào phần thưởng, cần giải đáp hoặc chuyển hóa có căn cứ.
4. **Giữ tăng tiến thực chất khi đã hứa phát triển.** Cho thấy điều đã thay đổi về khả năng, mục tiêu, lựa chọn, chất lượng hoặc ý nghĩa. Không ép thay đổi toàn bộ vị thế xã hội, mở rộng địa bàn hoặc tăng chỉ số. Số liệu có giá trị nếu chính việc đạt mốc là lời hứa và kết quả có ý nghĩa.
5. **Giữ đối đầu mạnh khi đã chọn.** Các hành động và phản ứng có nguyên nhân; mỗi lượt có thể đổi áp lực, thông tin hoặc điều kiện hệ thống. Không làm phản diện vô lý chỉ để tiếp tục sỉ nhục, cũng không làm mềm đòn phản công vì bối cảnh phương Tây. Người hùa, đám đông, hậu quả công khai và quả báo tương xứng được dùng khi đúng lời hứa.
6. **Giữ khoảng hưởng thụ khi có chức năng.** Một bữa ăn, công việc hoàn thành, khoảnh khắc sử dụng khả năng hoặc thay đổi quan hệ có thể là phần thưởng đầy đủ; không chèn hiểm họa ngay sau mỗi kết quả. Không bắt buộc khoảng nghỉ sau mọi đoạn.
7. **Khai thác sâu, không nhồi cơ chế.** Một cơ chế thực hiện sâu, tạo kỳ vọng và hệ quả có thể đủ. Ưu tiên khả năng giàu giá trị cảm xúc mà tiền đề gợi ra (R5/R10), bảo toàn mật độ giá trị ở cấp cụm tình huống (R11) và không biến chúng thành định mức. Không kéo dài chỉ để tăng cường độ, cũng không kể tắt phần người xem đã được hứa chứng kiến. Không chèn nhiệm vụ, cửa hàng, cấp bậc, bí mật, lựa chọn hoặc phản diện chỉ để khớp tên DNA. Cơ chế có điều kiện phải giữ chức năng khi được chọn, không phải giữ hình thức ví dụ.

---

## VII. Bản địa hóa phương Tây và phối hợp DNA

### 1. Bảo toàn chức năng, tự do về hình thức

Có thể dùng hệ thống giả tưởng trực tiếp trong phim người thật phương Tây; không buộc chuyển thành ứng dụng đầu tư, kính AR, bệnh lý hoặc công nghệ có thật. Giao kèo huyền bí, cơ chế siêu nhiên, quyền lợi, hệ thống vô hình hoặc vật chứa hệ thống đều là lựa chọn nếu có chức năng đúng. Không cần giải thích khoa học thực cho tiền đề giả tưởng.

Chuyển đổi tiền tệ, nghề nghiệp, quan hệ, môi trường, biểu tượng, cách ứng xử sao cho dễ hiểu và nhất quán với bối cảnh. Không mặc định phương Tây cần kiện tụng, tài chính phức tạp hay cư xử lịch thiệp; không đưa định kiến về sở thích khán giả thành quy luật. Giữ cường độ đối đầu nếu đã chọn, nhưng không bắt truyện khám phá/kiến thiết phải thêm áp chế. Các ví dụ phương Tây là giả thuyết sáng tác, chưa có tập mẫu đối chứng.

### 2. Phối hợp theo chức năng, không cộng dồn luật

| Phối hợp | Câu hỏi xác định vai trò | Ví dụ chức năng |
|---|---|---|
| Hệ thống + Bất công – Quả báo | Quy luật tạo kỳ vọng riêng hay chỉ cung cấp đòn phản công? | Phản diện vô tình hoàn thành điều kiện; hậu quả trả lời lời hứa công lý. |
| Hệ thống + Trùng sinh | Ký ức và cơ chế điều phối cùng tạo lựa chọn mới ra sao? | Trải nghiệm cũ thay đổi cách dùng quyền lợi hoặc chống hệ thống. |
| Hệ thống + Xuyên không | Khác biệt thực tại và cơ chế hệ thống có vai trò riêng gì? | Quyền kết nối hai nơi tạo cơ hội; khác biệt giữa hai nơi tạo công dụng. |
| Hệ thống + Dị năng | Chờ cơ chế cấp/mở khóa hay chờ năng lực được sử dụng? | Hệ thống phân bổ khả năng, dị năng mở ra ứng dụng đặc trưng. |
| Hệ thống + Sinh tồn | Cơ chế vừa tạo/điều phối điều kiện sống vừa là nguồn kỳ vọng độc lập không? | Phân bổ tài nguyên hoặc chống cơ chế gây hiểm họa. |

Các ví dụ là minh họa, không phải cấu trúc bắt buộc. Khi đồng chi phối, bảo toàn cốt lõi tương ứng ở cấp toàn phim; có thể cùng một tình huống thực hiện nhiều chức năng. DNA bổ trợ chỉ dùng cơ chế phù hợp, không ép mọi nguyên lý của nó lên toàn phim. Nếu xung đột giữa module tùy chọn, ưu tiên lời hứa và nhân quả của câu chuyện; không sửa DNA khác.

---

## VIII. Các lỗi làm mất sức hấp dẫn và hướng phân định

| Lỗi chức năng | Điều cần bảo toàn | Không được suy thành luật |
|---|---|---|
| Hệ thống chỉ là tên gọi/giao diện | C1–C3 nếu Hệ thống là DNA chính | Mọi hệ thống phải xuất hiện liên tục |
| Lặp nhận thưởng mà không thêm giá trị | Ý nghĩa kết quả, trải nghiệm hoặc kỳ vọng phù hợp | Mọi phần thưởng phải mở cấp mới |
| Phần thưởng quan trọng chỉ được kể | Thể hiện giá trị theo lời hứa | Mọi phần thưởng cần một cảnh sử dụng riêng |
| Tăng chỉ số không đổi chức năng đã hứa | Tiến triển thực chất nếu chọn A6 | Cấm số liệu hoặc buộc tăng quy mô |
| Phát thưởng cứu nguy tùy tiện | Nhất quán tiền đề | Mọi hệ thống phải có chi phí/giới hạn |
| Quyền lợi bị tước bỏ vô cớ để kéo dài | Tôn trọng công dụng đã thiết lập | Nhân vật phải luôn thắng |
| Tự động hóa xóa mất chức năng cảm xúc | Giữ ý nghĩa lựa chọn/khám phá/hệ quả | Cấm bảo vệ tự động, cấp thẳng hoặc hưởng thụ |
| Bắt mọi tình huống có nhiệm vụ, đếm ngược | Tự do hình thức và điều kiện | Cấm nhiệm vụ hoặc hình phạt |
| Đối đầu lặp sỉ nhục vô nghĩa | Thay đổi tình thế/điều kiện khi chọn A10 | Bắt số lượt tối thiểu hoặc giấy tờ lật bài |
| Đẩy hết thành quả sang cuối phim | Kỳ vọng và giải tỏa có giá trị | Bắt thắng sau mọi cụm tình huống |
| Bắt trả thù, công nhận, đạo đức hóa thành quả | Giữ lời hứa đã chọn | Cấm phản diện hay công lý |
| Bắt chèn hiểm họa sau mọi lần thưởng | Chuyển tiếp tự nhiên, tận hưởng có ý nghĩa | Cấm cliffhanger hoặc biến cố mới |
| Đánh đồng Dị năng/Bảo vật với Hệ thống | Phép thử chức năng điều phối và kỳ vọng | Bắt phân loại theo giao diện/chủ sở hữu |
| Biến các module thành quy trình viết | Thẩm quyền ba tầng, chức năng có điều kiện | Bắt số module, số cảnh, thứ tự, thời lượng |

Đây là các lỗi thuộc chức năng thể loại; việc một kịch bản cụ thể có lỗi hay không phụ thuộc lời hứa, tiền đề và cách thực thi. Không coi bảng này là checklist pipeline hoặc lý do thêm luật vào DNA khi lỗi thuộc triển khai.

---

## IX. Bản đồ nguồn, độ tin cậy và điểm cần kiểm nghiệm

### 1. Danh mục theo báo cáo, phân loại tạm

| Mã | Cơ chế được báo cáo | Vai trò/chủ thể | Mức chi phối tạm và sử dụng nghiên cứu |
|---|---|---|---|
| S01 | Giảm cân, lợi ích tài chính và phát triển nguồn lực | Ký chủ, hỗ trợ | Chính/đồng chi phối chưa chốt vì chỉ P3; phân tích kỳ vọng và phát triển trong đoạn có dữ liệu |
| S02 | Hiện thực hóa nhận thức tập thể | Ký chủ, hỗ trợ/phản công | Mẫu chính dự kiến; quy luật, kỳ vọng, phản ứng, đối đầu |
| S03 | Cấp ngộ tính rồi rời đi | Ký chủ, xúc tác | Bổ trợ theo báo cáo; đối chiếu Dị năng, không xác lập cốt lõi |
| S04 | Trạng thái ham học và phát triển nhận thức | Ký chủ, hỗ trợ | Đồng chi phối dự kiến, cần phân định với Dị năng; chiều sâu học tập |
| S05 | Nhìn thấu giá trị/thông tin | Ký chủ, hỗ trợ | Bổ trợ dự kiến; đối chiếu ứng dụng thông tin và quan hệ |
| S06 | Quy đổi phế phẩm, kỹ năng, tài nguyên, quay thưởng | Ký chủ, hỗ trợ | Mẫu chính dự kiến; nhận thưởng, ngẫu nhiên, ranh giới, ứng dụng, phát triển |
| S07 | Chậu nhân bản | Người sở hữu, Bảo vật | Đối chiếu Bảo vật; không chứng minh cốt lõi Hệ thống |
| S08 | Thông tin cơ hội kinh tế | Ký chủ, hỗ trợ | Bổ trợ dự kiến; đối chiếu thông tin, chưa xác minh mức chi phối |
| S09 | Hiện thực hóa phát ngôn theo hoài nghi | Ký chủ, hỗ trợ | Mẫu chính dự kiến; điều kiện, nghịch lý, ứng dụng |
| S10 | Hệ thống thiên mệnh và khí vận | Phản diện, đối kháng | Chưa chốt chính/đồng chi phối/bổ trợ; nghiên cứu chống lại hệ thống, báo cáo là Full |
| S11 | Điểm kinh ngạc đổi lợi ích | Ký chủ, hỗ trợ | Mẫu chính dự kiến; quy đổi, lựa chọn, tài nguyên và quan hệ |

S02/S09 khác điều kiện theo báo cáo, chưa xác nhận danh tính độc lập. Không sử dụng phân loại này như kết luận dứt khoát về toàn bộ các tác phẩm. N2 bỏ S11 khỏi bảng; N3 đã khôi phục. N2/N3 có lúc gọi S07 là Hệ thống phần cứng; tài liệu giữ vai trò đối chiếu vì logic nhân bản chưa đủ chứng minh chức năng điều phối đặc trưng. S10 không xếp lớp vỏ vì chủ sở hữu là phản diện. Các mô tả nghịch cảnh, ngưỡng điều kiện, giá trị thưởng và độ hoàn chỉnh giữa báo cáo có thể chưa nhất quán; ưu tiên chức năng thay vì chi tiết chưa xác minh.

### 2. Phân tầng độ tin cậy

- **Được báo cáo ghi nhận:** S02/S09 điều kiện nhận thức khác nhau; S06 chuyển đổi và quay thưởng/chống trục lợi; S03 trao ngộ tính rồi rời đi; S10 hệ thống ở phe đối kháng; S11 quy đổi điểm. Chưa đối chiếu transcript gốc.
- **Suy luận thiết kế dựa trên báo cáo:** phân biệt nhận, ứng dụng, phát triển; kỳ vọng tự hình thành từ quy luật; phản ứng nhiều lượt làm thay đổi điều kiện; tiến triển chiều sâu; cốt lõi C1–C3; phân loại chức năng và cơ chế A/R. Không coi đây là dữ liệu nhân quả tâm lý đã đo.
- **Hướng mở rộng cần kiểm nghiệm:** hệ thống công khai/nhiều ký chủ, tự động/định kỳ xuyên suốt, lựa chọn độc lập, phần thưởng nhỏ, phát triển chậm, không phản diện, hệ thống bất lợi hoặc khó kiểm soát, phương Tây; chưa có mẫu đủ đa dạng hoặc đối chiếu độc lập.

### 3. Điều kiện tiếp tục sử dụng

V1.1 đã hiệu chỉnh sáu điểm audit V1.0, đủ làm tài liệu nền tảng để thử nghiệm bằng sáng tác; không khẳng định hiệu quả thương mại, retention, hiệu quả pipeline hay độ bao quát toàn thị trường. Không cần kéo dài nghiên cứu lý thuyết chỉ để tăng số quy tắc. Chỉ mở lại DNA khi có chứng cứ mới về bản sắc/chức năng/điều kiện, hoặc audit phát hiện mâu thuẫn thực sự. Nếu IDEA và DNA được hiểu đúng nhưng kịch bản yếu ở logic, nhân vật, hành động, nhịp, diễn xuất hoặc continuity, xử lý ở pipeline viết.

**Câu hỏi trung tâm:** Nếu bỏ cơ chế điều phối của hệ thống, điều gì đáng mong chờ và điều gì có ý nghĩa trong câu chuyện sẽ biến mất? Bảo toàn chức năng đó; tự do sáng tạo mọi phương thức thể hiện phù hợp.

<<<<<<< genres
=======
---

## X. Visual Storytelling — Kể chuyện bằng hình ảnh của Hệ thống – Nâng cấp

### 1. Vai trò và quyền tự do sáng tạo

Làm cho khán giả cảm nhận được cơ chế điều phối đặc biệt đang thay đổi những khả năng, điều kiện và hệ quả của câu chuyện. Sức hấp dẫn không nằm ở độ hoành tráng của giao diện hay hiệu ứng mà ở giá trị chúng làm hiện hữu: điều trước đây chưa thể biết, chưa thể làm, chưa thể đạt được hoặc không thể tránh khỏi nay thay đổi ra sao.

Phần này là góc nhìn hình ảnh của C/A/R đã có, không phải tầng thẩm quyền mới. Mỗi dự án chỉ chọn những chức năng phục vụ IDEA và lời hứa thể loại; một vài hướng khai thác sâu đã đủ tạo bản sắc. Không cố bao phủ toàn bộ mô-đun, không tách cảnh để đủ mục và không đánh giá chất lượng bằng số cơ chế xuất hiện. Hệ thống có thể không có hình dạng, không hiện diện thường xuyên, không tăng cấp hoặc không mang lại lợi ích.

### 2. Các chức năng hình ảnh mở

**Làm hiện hữu cơ chế vận hành.** Cho thấy cách hệ thống nhận biết, phản hồi, cấp phát, chuyển đổi hoặc tác động đến tình thế. Hình ảnh có thể làm rõ một phần quy luật, xác thực thông tin hoặc giữ bí ẩn có chủ đích. Không bắt buộc giải thích hết luật; giao diện, thực thể và dấu vết trong thế giới chỉ là những cách thể hiện tùy chọn.

**Biến khả năng tiềm ẩn thành khả năng thực tế.** Làm cho sự thay đổi do hệ thống tạo ra có sức nặng: một quyền hạn trở nên sử dụng được, năng lực mới xuất hiện, tài nguyên trở thành thứ có thể tiếp cận, trạng thái bị thay đổi. Không đồng nhất tiếp nhận với thành thạo hoặc thành quả; nếu hệ thống cấp trực tiếp kết quả hoàn chỉnh, không chèn thêm bước trung gian giả tạo.

**Chứng minh giá trị bằng thành quả.** Để công dụng, chênh lệch giá trị hoặc hệ quả của cơ chế được cảm nhận qua những gì xảy ra với nhân vật và thế giới. Một lợi ích có thể được kiểm chứng ngay, phát huy muộn hoặc tạo hệ quả ngoài dự kiến. Hệ thống không cần xuất hiện trong cảnh ứng dụng; điều quan trọng là quan hệ nhân quả có căn cứ. Không phải mọi lần sử dụng hay mọi chiến thắng đều cần thêm cảnh xác nhận.

**Phát triển và mở rộng không gian khả năng.** Khi IDEA có tiến triển, hình ảnh có thể làm rõ sự thay đổi về quy mô, chiều sâu công dụng, phạm vi tác động hoặc lựa chọn mới. Nhân vật đã chạm trần sức mạnh vẫn có thể khai thác những công dụng khác; nhân vật không tăng cấp vẫn có thể tạo thành quả đáng mong chờ. Không áp đặt thang cấp độ, mốc thưởng hay tốc độ phát triển.

**Làm hiện hữu lựa chọn, giới hạn và hệ quả.** Nếu tiền đề có điều kiện, cạnh tranh lợi ích, đánh đổi, ma sát hoặc phản hồi bất ngờ, hình ảnh có thể giúp khán giả nhận ra điều gì đã thay đổi và vì sao lựa chọn có ý nghĩa. Hành động thành công ở một mặt có thể gây hệ quả bất lợi ở mặt khác. Không buộc hệ thống phải có giá phải trả, thất bại, hình phạt hay giới hạn để tạo kịch tính.

Các chức năng trên có thể giao nhau, xuất hiện độc lập hoặc đồng thời. Không phải trình tự nhận – dùng – chứng minh, cũng không phải cấu trúc cảnh bắt buộc.

### 3. Ranh giới với DNA hỗ trợ

Hệ thống sở hữu ý nghĩa gắn với cơ chế điều phối, kỳ vọng từ cơ chế và hệ quả đặc trưng của nó. Dị năng có thể cung cấp phương thức thi triển; Sinh tồn có thể sở hữu công dụng sống còn; Bất công – Quả báo có thể sở hữu sự đảo chiều và hậu quả đối với kẻ gây hại; Trùng sinh hoặc Xuyên không có thể sở hữu giá trị từ ký ức hoặc chênh lệch thế giới. Một cảnh có thể đồng thời thực hiện nhiều chức năng. Không gán mọi thành quả của ký chủ cho Hệ thống chỉ vì từng được cấp lợi ích; không đồng nhất bảo vật có công dụng cố định với cơ chế điều phối đặc biệt.

### 4. Dấu hiệu làm mất chức năng

- Hiệu ứng hoặc thông báo lặp lại mà không mang thêm ý nghĩa; hoặc kể tắt thành quả quan trọng đã hứa cho khán giả.
- Không làm rõ được quan hệ giữa cơ chế và hệ quả khi quan hệ đó là trọng tâm, hoặc tự tiện đổi luật để tạo payoff.
- Chỉ tăng số lượng, chỉ số hoặc vẻ ngoài trong khi không phát triển giá trị mà tiền đề hứa hẹn.
- Ép giao diện, nâng cấp, khó khăn hoặc vòng lặp thưởng vào IDEA không cần chúng.

### 5. Giới hạn sử dụng

Chưng cất từ hai nguồn HT01 và HT02 theo báo cáo phân tích Gemini, chưa đối chiếu độc lập video gốc hoặc đo retention. Xem `HE_THONG_VISUAL_EVIDENCE_V1.0.md` khi nghiên cứu/audit; không nạp mặc định Evidence cho AI sáng tác. Lời thoại và hình ảnh có thể bổ trợ nhau. Không quy định shot, camera, VFX, bố cục UI hay QC kỹ thuật tại đây; chưa chốt schema Visual dùng chung. Giữ nguyên thẩm quyền C/A/R và phân định pipeline.

---

>>>>>>> moi
# KẾT THÚC HE_THONG_DNA_V1.2
