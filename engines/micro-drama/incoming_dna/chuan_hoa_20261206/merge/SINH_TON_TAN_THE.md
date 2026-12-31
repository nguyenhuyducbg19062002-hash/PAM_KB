# SINH_TON_TAN_THE_DNA_V1.2
<<<<<<< genres
## GEPA STUDIO — Bộ nguyên lý cảm xúc và cơ chế giữ chân dành cho AI biên kịch Micro Drama Sinh tồn – Tận thế
=======
## GEPA STUDIO — Bộ nguyên lý cảm xúc, cơ chế giữ chân và kể chuyện bằng hình ảnh dành cho AI biên kịch Micro Drama Sinh tồn – Tận thế
>>>>>>> moi

**Trạng thái:** V1.2 — giữ nguyên 3 C, 12 A, 11 R của V1.1; bổ sung mô-đun Visual Storytelling Sinh tồn – Tận thế V1.0 đã được tinh gọn thành năm chức năng mở từ phân tích trực tiếp hình ảnh hai phim tham chiếu. Phần kể chuyện và mạng kỳ vọng của V1.1 vẫn là thẩm quyền; mô-đun hình ảnh chỉ giúp các chức năng dự án đã chọn trở nên quan sát được, không tạo một DNA hoặc checklist song song. Chưa xác nhận hiệu quả retention, hiệu quả thị trường hoặc sản xuất.

**Đồng bộ V1.2 (05/12/2026):** chỉ đồng bộ với năm DNA còn lại: danh sách phiên bản chuẩn ở Phần VI cập nhật theo bản đồng bộ; C1–C3 thành tiêu đề riêng. Không đổi nguyên lý, module, điều kiện hay dẫn chứng.

**Triết lý:** CỨNG VỀ NGUYÊN LÝ – MẠNH VỀ CẢM XÚC – SÂU VỀ KHAI THÁC – CAO VỀ MẬT ĐỘ GIÁ TRỊ – LINH HOẠT VỀ TRIỂN KHAI – TỰ DO VỀ SÁNG TẠO.

---

## 0. Phạm vi, chứng cứ và thẩm quyền

### 0.1. Cơ sở nghiên cứu

Ba báo cáo NotebookLM: N1 (nghiên cứu lần đầu, `Pasted text(20261204-172646).txt`), N2 (audit phản biện, `Pasted text(20261204-173210).txt`), N3 (nghiên cứu bổ sung cuối, `Pasted text(20261204-173511).txt`). Theo N3, 12 video đại diện cho 11 tác phẩm độc lập; video 1 và 6 cùng truyện Nhà Cây. Phân loại cuối của báo cáo: 4 chính, 4 đồng chi phối, 3 bổ trợ/bối cảnh chưa phân định riêng. Dùng mã ST01–ST11 tại Phần X, không đồng nhất mã ST với thứ tự video gốc. Chưa đối chiếu độc lập URL, transcript, độ hoàn chỉnh, thứ tự tình tiết hay tính độc lập của tác phẩm.

Tập mẫu thiên về hoạt họa thuyết minh/recast, sảng văn Đông Á, hệ thống, tài nguyên phi thường, nâng cấp, tận thế và lợi thế vượt trội. Thiếu mẫu sinh tồn hiện thực, đảo hoang thuần túy, giải cứu/mắc kẹt, hiểm họa do con người không kèm bàn tay vàng và phim người thật phương Tây. Có mẫu tình thân, hợp tác, khôi phục môi trường nhưng độ bao quát còn hạn chế. Không coi tập mẫu đại diện toàn thể loại hoặc thị trường.

Trong tài liệu, dẫn chứng ST là tình tiết được các báo cáo mô tả, không phải trích dẫn đã xác minh từ phim gốc. Chuỗi lượt diễn biến là tái dựng ở cấp chức năng theo báo cáo, không xác nhận lời thoại nguyên văn, thứ tự cắt cảnh hoặc mốc thời gian. Các hướng ngoài mẫu ghi là giả thuyết/biến thể sáng tác. Mọi nhận định về trải nghiệm khán giả là suy luận thiết kế, không phải dữ liệu retention, bằng chứng tâm lý phổ quát hay xếp hạng thành công. Không sử dụng số lượt xem, tần suất mô típ, Maslow, dopamine, hiệu ứng IKEA để chứng minh hiệu quả.

V1.2 bổ sung nguồn hình ảnh VS01 và VS02 tại Phần X: hai phim YouTube dài khoảng hai giờ được Gemini trong Google AI Studio đọc trực tiếp theo các đoạn 20 phút. Từ mỗi phim chọn 48 sự kiện hình ảnh, tổng cộng 96 sự kiện, rồi tổng hợp và phản biện lại theo chức năng DNA. VS01 thiên mạnh về Hệ thống – Triệu hồi; VS02 thiên về Trùng sinh – Không gian tùy thân – Vả mặt. Các mốc thời gian và mô tả chưa được kiểm chứng độc lập bằng audit thủ công từng khung hình. Chúng hỗ trợ mô-đun Visual Storytelling ở cấp thiết kế, không chứng minh hiệu quả giữ chân hay tính phổ quát.

### 0.2. Phân định trách nhiệm

- **DNA:** bản sắc, lời hứa, chức năng cảm xúc, kỳ vọng, quan hệ nhân quả, điều kiện và ngoại lệ, ranh giới phối hợp, lỗi làm mất chức năng; mô-đun Visual Storytelling chỉ quy định chức năng và biến đổi hình ảnh cấp thể loại.
- **Pipeline viết kịch bản:** biến IDEA và DNA thành nhân vật, dàn ý, logic tình huống, thiết kế hình ảnh cụ thể của dự án, hành động, thoại, ý nghĩa diễn xuất, continuity, nhịp, thời lượng và QC. Repo riêng `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`. Cách nạp và đầu ra kỹ thuật của phần Visual sẽ do audit pipeline quyết định sau, không khóa trong DNA.
- **Pipeline prompt video:** chuyển thiết kế đã duyệt thành shot, camera, ảnh tham chiếu, cấu trúc prompt theo model và QC hình ảnh; không tự diễn giải lại DNA hoặc sáng tạo một bộ quy tắc Visual song song.

Không dùng DNA làm checklist sản xuất, cẩm nang sinh tồn ngoài đời, mô hình vật lý hoặc bộ QC thứ hai. Nếu kịch bản yếu do triển khai dù DNA đúng, sửa pipeline viết thay vì thêm luật vào DNA. Không thay đổi năm DNA đã chốt trong lần tổng hợp này.

### 0.3. Cách đọc ba tầng

Tầng 1 (C) bảo toàn bản sắc ở cấp toàn phim khi Sinh tồn là DNA chính hoặc đồng chi phối. Tầng 2 (A) là các chức năng tăng cường có điều kiện; tự do lựa chọn, khi đã hứa/đã kích hoạt phải bảo toàn chức năng và nhân quả. Tầng 3 là mô típ tự do. Phần R diễn giải mạng kỳ vọng và giữ chân, không phải một bộ luật độc lập song song với A. Ví dụ, bảng, tên module và mã nguồn không tạo nghĩa vụ mới. Không bắt số module, thứ tự, số lần sử dụng, số cảnh hay định mức thời lượng. Một tình huống có thể thực hiện nhiều chức năng; không tách cảnh chỉ để đủ mã.

---

## I. Bản sắc và lời hứa cảm xúc

### 1. Điều kiện sống trở thành vấn đề có ý nghĩa

Sinh tồn khai thác sự sống và điều kiện để sống trong một hoàn cảnh có sức đe dọa, làm gián đoạn hoặc biến đổi đáng kể khả năng tồn tại, an toàn và đời sống của cá nhân hoặc nhóm. Sức hút đặc trưng nằm ở những khả năng, lựa chọn, hành động và hệ quả liên quan đến việc duy trì, bảo vệ, tái lập hoặc nâng cao điều kiện sống trong hoàn cảnh đó.

Hiểm họa có thể đến từ môi trường, sinh vật, dịch bệnh, con người, sự sụp đổ xã hội, quy luật dị thường hoặc sự kết hợp. Có thể đã xảy ra, đang diễn ra, được dự báo hoặc có ý nghĩa qua tương phản với tình trạng đã vượt qua. Không bắt buộc nhân vật chính bị đe dọa trực tiếp liên tục; không cần mọi người đều thiếu thốn, yếu thế hoặc sống trong sợ hãi. Phương thức bảo toàn sự sống có thể là năng lực cá nhân, sự chuẩn bị, vận may, hệ thống, tài nguyên, công nghệ hoặc được người khác bảo vệ.

Tận thế là một phạm vi hoàn cảnh đặc thù, có thể biến đổi sâu rộng điều kiện sống, trật tự và giá trị; không tự động là DNA Sinh tồn. Sinh tồn không bắt buộc có tận thế toàn cầu. Hai khái niệm dùng chung tài liệu ở phần giao chức năng sinh tồn; không lập cốt lõi riêng theo từng loại thảm họa khi chưa đủ chứng cứ. Mở rộng sang đảo hoang, mắc kẹt hoặc hiểm họa xã hội là giả thuyết thiết kế cần kiểm nghiệm, không tuyên bố đã được tập mẫu xác nhận rộng.

### 2. Bốn hướng lời hứa (không phải bốn chặng bắt buộc)

| Hướng | Điều có thể khiến khán giả quan tâm | Kết quả có thể đáng mong chờ |
|---|---|---|
| Duy trì | Liệu điều kiện sống có được giữ vững; làm sao vượt qua hoặc tránh đe dọa? | Sống sót, tiếp tục hành trình, bảo toàn khả năng sống |
| Bảo vệ | Điều đã có hoặc người quan trọng có được an toàn không; bằng cách nào? | Giữ nơi sống, giữ người, đoàn tụ, thoát khỏi sự kiểm soát nguy hiểm |
| Tái lập | Điều bị mất có thể được phục hồi ra sao? | Trở về, tìm nơi sống mới, khôi phục sinh hoạt, cộng đồng |
| Nâng cao | Lợi thế có thể tạo ra cuộc sống tốt đến mức nào trong hoàn cảnh đó? | An toàn hơn, tiện nghi, tự chủ, thịnh vượng, mở rộng khả năng |

Có thể theo một hướng, nhiều hướng đồng thời, chuyển hướng hoặc kết thúc ở bất kỳ hướng nào đã giải tỏa lời hứa. Không mặc định xây căn cứ, phục hồi văn minh, trở thành bá chủ, giải cứu thế giới, có người thân, có phản diện, kết thúc toàn thắng hoặc kết thúc bằng bữa ăn. Kịch tính không đồng nghĩa đau khổ; niềm vui, kinh ngạc, khâm phục, hồi hộp, an tâm, cảm động và hả hê đều có thể mạnh.

### 3. Phép thử bản sắc và mức độ chi phối

Giả định loại bỏ sự đe dọa hoặc biến đổi đáng kể của điều kiện sống, giữ các nhân vật, tài nguyên, năng lực và mục tiêu thông thường có thể giữ được. Hỏi: điều người xem đặc biệt chờ đợi nào biến mất? Những khả năng, lựa chọn, tình thế và hệ quả trọng tâm nào không còn mang cùng ý nghĩa?

- **Chính:** giá trị liên quan đến điều kiện sống trong hoàn cảnh đặc thù là lời hứa trung tâm và định hình diễn biến trọng tâm.
- **Đồng chi phối:** Sinh tồn và một hay nhiều DNA khác đều tạo lời hứa, kỳ vọng và hệ quả đáng kể ở cấp toàn phim. Không cần chia đều số cảnh.
- **Bổ trợ:** một chức năng sinh tồn cụ thể làm giàu lời hứa của DNA khác, nhưng không chi phối toàn phim; chỉ dùng chức năng phù hợp.
- **Lớp vỏ:** tận thế, quái vật, kho đồ hay nơi trú chủ yếu làm phông nền; thay chúng bằng bối cảnh khác mà phần lớn giá trị và chuỗi hệ quả trọng tâm còn nguyên.

Xét tác phẩm thực tế, không chỉ tiêu đề, công cụ hay tỷ lệ thời lượng. An toàn sớm không tự động biến Sinh tồn thành bổ trợ: nếu điều kiện sống đặc thù tiếp tục làm cho việc khám phá, ứng dụng lợi thế, kiến thiết, bảo vệ hoặc tận hưởng có ý nghĩa trọng tâm, Sinh tồn vẫn có thể chi phối. Nếu trục sinh tồn thực sự kết thúc, truyện có thể kết thúc hoặc chuyển DNA theo lời hứa mới; không buộc giữ nhãn cũ bằng cách tạo hiểm họa giả tạo.

---

## II. Kiến trúc ba tầng DNA

### Tầng 1 — Cốt lõi ở cấp toàn phim

#### C1. Hoàn cảnh làm điều kiện sống trở nên có ý nghĩa đặc biệt

Có sự đe dọa, gián đoạn hoặc biến đổi đáng kể liên quan đến khả năng tồn tại, an toàn hay đời sống. Tính chất hoàn cảnh phải có tác động thực sự, không chỉ trang trí: sự đe dọa hoặc biến đổi phải làm thay đổi đáng kể khả năng tiếp cận, duy trì hay bảo vệ các điều kiện thiết yếu để sống, hoặc làm cho việc tái lập/nâng cao các điều kiện ấy mang ý nghĩa đặc thù. Khó khăn kiếm tiền, cạnh tranh địa vị hay cải thiện tiện nghi thông thường không tự chúng xác lập Sinh tồn. Không đòi hỏi nguy cơ tử vong tức thời. Không bắt buộc sụp đổ xã hội, thiếu hụt liên tục, chỉ số, thời hạn hoặc đối đầu. Khi nhân vật có ưu thế tuyệt đối, hoàn cảnh vẫn có thể làm rõ giá trị của ưu thế đó.

#### C2. Kỳ vọng đặc trưng về khả năng sống và điều kiện sống

Tiền đề làm xuất hiện điều đáng quan tâm về việc duy trì, bảo vệ, tái lập hoặc nâng cao điều kiện sống trong hoàn cảnh C1. Có thể chờ kết quả, phương thức, công dụng, lựa chọn, phản ứng, thành quả hoặc ý nghĩa; không cần nhân vật thất bại trước mới tạo kỳ vọng. Kỳ vọng có thể thuộc cá nhân, người được bảo vệ hoặc cộng đồng; không bắt buộc nhân vật tự giải quyết bằng lao động hay chiến đấu.

#### C3. Hệ quả sinh tồn có ý nghĩa

Diễn biến và kết quả trọng tâm hiện thực hóa, thử thách, làm thay đổi hoặc làm rõ lời hứa C2 qua quan hệ nhân quả có thể hiểu được. Nếu bỏ ý nghĩa sinh tồn thì một phần thiết yếu của trải nghiệm mất đi. Hệ quả có thể là giữ nguyên điều quý giá, tránh được mất mát, đạt khả năng mới, hưởng thành quả, bảo vệ người khác, thoát hiểm hoặc thất bại có ý nghĩa; không bắt buộc tiến triển một chiều hay kết thúc hạnh phúc. Bảo toàn sức nặng của phần giải tỏa đã gieo. Không chỉ đặt nhân vật trong hoàn cảnh đặc thù hoặc tuyên bố mục tiêu sống sót: diễn biến phải thực sự cho thấy ý nghĩa của khả năng sống, bảo hộ, mất mát hoặc đời sống trong hoàn cảnh đó. Thất bại, kết thúc mở hay bi kịch có thể giải đáp hoặc chuyển hóa lời hứa theo cách có ý nghĩa, không bắt buộc thành công vật chất.

Ba cốt lõi là một đặc tả thiết kế tổng hợp từ báo cáo, không phải ba định luật đã được thực nghiệm kiểm chứng. C1 là hoàn cảnh có chức năng; C2 là điều đáng chờ; C3 là hệ quả thực sự. Không coi mỗi cốt lõi là một cảnh.

### Tầng 2 — Cơ chế tăng cường có điều kiện

| Mã | Chức năng trọng tâm |
|---|---|
| A1 | Hiểm họa, nhận diện, thoát hiểm và bảo toàn an toàn |
| A2 | Chuẩn bị, dự phòng và hiện thực hóa sự chuẩn bị |
| A3 | Thay đổi giá trị tài nguyên, tìm kiếm và tiếp nhận |
| A4 | Khai thác, thích nghi, ứng biến và kết hợp công dụng |
| A5 | Khám phá, suy luận, kiểm chứng quy luật hoàn cảnh |
| A6 | Lựa chọn, phân bổ, đánh đổi và ưu tiên |
| A7 | Kiến thiết, củng cố, phục hồi và mở rộng khả năng sống |
| A8 | Bảo vệ người có ý nghĩa, gắn kết và đoàn tụ |
| A9 | Lòng tin, hợp tác và tổ chức điều kiện sống chung |
| A10 | Khai thác chênh lệch, ưu thế lớn và đòn bẩy |
| A11 | Xung đột quyền sống, tài nguyên và đối đầu |
| A12 | Tương phản, trải nghiệm an toàn và tận hưởng thành quả |

### Tầng 3 — Mô típ sáng tạo mở

Zombie, virus, băng giá, nắng nóng, lũ lụt, bão cát, mất điện, sương đen, đảo hoang, tàu vô tận, xe nhà, nhà cây, hầm trú, ốc đảo, kho đồ vô hạn, lẩu, nước đá, máy lọc, hệ thống nhiệm vụ, mở rương, bảng độ bền, không gian trữ đồ, lĩnh vực bảo hộ, người yêu cũ, cộng đồng, gia đình, hành trình trở về và các biến thể khác. Không có mô típ bắt buộc. Một mô típ có thể mang chức năng DNA khác; phối hợp theo Phần VII, không nhập nguyên cả bộ quy tắc khác.

---

## III. Đặc tả cơ chế tăng cường

### A1. Hiểm họa, nhận diện, thoát hiểm và bảo toàn an toàn

- **Chức năng:** hồi hộp trước khả năng mất điều quan trọng; mong chờ phương thức ứng phó và sự an toàn được xác nhận.
- **Nhân quả:** đặc điểm hiểm họa và điều có thể bị mất trở nên hiểu được → dấu hiệu, hành động, phản ứng hoặc phòng ngừa có ý nghĩa → kết quả làm rõ tình thế sống còn. Có thể tạo hồi hộp khi nguy cơ chưa xảy ra, hoặc giải tỏa khi biện pháp bảo hộ phát huy hiệu quả đúng như hứa.
- **Vận dụng:** nguy cơ trực tiếp, gián tiếp, đã biết, bí ẩn, theo chu kỳ, từ môi trường hoặc con người. Có thể tập trung vào thời điểm, đường thoát, khả năng phòng hộ, người còn ở ngoài vùng an toàn. Hiểm họa định tính hay định lượng đều hợp lệ. Không phải mọi hiểm họa đều phải leo thang.
- **Điều kiện/ranh giới:** chỉ tạo bất định nếu thực sự có điều chưa biết hoặc chưa được bảo đảm. Nếu đã xác lập căn cứ bất tử, không giả vờ nó sắp vỡ trái quy luật; chuyển sang ý nghĩa bảo hộ, phạm vi công dụng, ứng dụng hoặc kỳ vọng khác. A5 thiên về hiểu quy luật; A1 thiên về an toàn trước hiểm họa.
- **Lỗi làm nhạt:** chỉ kể hiểm họa rất đáng sợ mà không cho thấy ý nghĩa; cứu nguy được gieo rồi kể tắt kết quả; nguy hiểm lặp lại không có giá trị mới; phá luật để gây sốc.
- **Nguồn:** ST01 (Vĩnh Dạ, lõi nhà cây), ST02 (cửa toa tàu), ST04 (bão cát), ST06 (thiên tai); N1 §3.1, N2 §1, N3 §1.1.

### A2. Chuẩn bị, dự phòng và hiện thực hóa sự chuẩn bị

- **Chức năng:** cảm giác làm chủ, mong chờ điều đã chuẩn bị phát huy giá trị, thỏa mãn khi nhận ra sự hữu ích hoặc vượt kỳ vọng.
- **Nhân quả:** biết/nhận ra nhu cầu hoặc khả năng tương lai → hình thành dự định và sự chuẩn bị → hoàn cảnh làm nổi bật giá trị → xác nhận bằng công dụng, sự tránh mất mát hoặc lợi ích mới. Không bắt buộc đủ mọi bước theo thứ tự; có thể tiết lộ ý nghĩa chuẩn bị sau, nếu không lừa người xem bằng chi tiết vô căn cứ.
- **Vận dụng:** vật tư, thông tin, phương án, kỹ năng, quan hệ, nơi an toàn, nguồn thay thế, dự phòng cho người khác. Trùng sinh là một phương thức tạo lợi thế thông tin, không bắt buộc. Chuẩn bị dễ dàng hoặc được cấp miễn phí vẫn có giá trị nếu lời hứa nằm ở sự dồi dào và lần ứng dụng.
- **Điều kiện/ranh giới:** không bắt buộc dự báo chính xác thảm họa, đếm ngược, lao động, bị cười nhạo hoặc mô tả mọi món đồ. Sự chuẩn bị có thể dựa trên khả năng chứ không phải chắc chắn. A3 xét giá trị tài nguyên; A2 xét quan hệ giữa chuẩn bị và điều đáng chờ.
- **Lỗi làm nhạt:** liệt kê kho hàng mà không gieo giá trị; quên thứ đã chuẩn bị; thảm họa đến nhưng lướt qua phần ứng dụng người xem đã chờ; kéo dài chờ đợi bằng sự kiện không liên quan.
- **Nguồn:** ST05 (hầm, thùng nước, vật tư), ST06 (chuẩn bị cho gia đình), ST01 (dự báo thảm họa nước); N1 §3.2, N2 §2.2, N3 §3.

### A3. Thay đổi giá trị tài nguyên, tìm kiếm và tiếp nhận

- **Chức năng:** biến điều vốn bình thường hoặc xa lạ thành điều quý giá; tạo kỳ vọng về việc tìm thấy, nhận được, giữ được hay tận dụng nguồn lực.
- **Nhân quả:** nhu cầu/đặc điểm thế giới làm nguồn lực có ý nghĩa → khả năng tiếp cận được xác lập hoặc xuất hiện → kết quả nhận/tìm thấy làm thay đổi những gì có thể xảy ra. Giá trị có thể được hiểu trước hoặc nhận ra khi gặp hoàn cảnh phù hợp.
- **Vận dụng:** thức ăn, nước, nhiệt, nơi ở, thuốc, công cụ, tri thức, thời gian, năng lượng, quyền tiếp cận và hỗ trợ. Tài nguyên có thể nhỏ mà quý, hoặc dồi dào đến mức phi thường; không áp mức thưởng vừa phải. Nhận quà, tìm kho, trao đổi, phát hiện nguồn mới đều hợp lệ.
- **Điều kiện/ranh giới:** khi có chênh lệch cần cho thấy ý nghĩa với điều kiện sống; không nhất thiết phải có người khác chết đói để làm nền. A3 là nhận diện/tiếp cận giá trị, A4 là biến nó thành công dụng, A10 là khai thác lợi thế chênh lệch ở phạm vi có ý nghĩa.
- **Lỗi làm nhạt:** biến tài nguyên thành số liệu vô nghĩa; liên tục nhận cùng loại vật tư mà không phát triển ý nghĩa; giảm phần thưởng đã hứa chỉ vì thấy quá lớn.
- **Nguồn:** ST02 (bánh quy, vật tư từ túi phúc), ST03 (nước, ốc đảo), ST04 (nhiên liệu), ST05/ST06 (vật tư trước thảm họa); N1 §3.3, N3 §2–3.

### A4. Khai thác, thích nghi, ứng biến và kết hợp công dụng

- **Chức năng:** mong chờ cách nhân vật biến cái đang có thành điều cần thiết; kinh ngạc, nhẹ nhõm hoặc thỏa mãn trước giải pháp có ý nghĩa.
- **Nhân quả:** thiết lập nguồn lực, khả năng hoặc vấn đề → liên hệ giữa công dụng và hoàn cảnh → lựa chọn cách dùng → phản ứng của môi trường/người liên quan và kết quả → có thể mở khả năng mới. Điều bất ngờ vẫn cần phù hợp tiền đề đã xác lập.
- **Vận dụng:** thay thế công cụ thiếu, phối hợp nhiều năng lực, sử dụng vật tưởng vô dụng, đổi đối tượng ứng dụng, tận dụng tài nguyên miễn phí, khai thác quy mô lớn hoặc dùng cách rất đơn giản mà hiệu quả. Không mặc định giải pháp kỹ thuật phức tạp mới sâu.
- **Điều kiện/ranh giới:** không bắt buộc khó khăn, công sức, chi phí hoặc khan hiếm; giá trị có thể nằm ở công dụng dễ dàng nhưng vượt xa thông thường. Dị năng cung cấp khả năng khác thường; A4 xét ý nghĩa sử dụng đối với điều kiện sống. Chi tiết kỹ thuật thuộc pipeline triển khai, không suy ra hướng dẫn thực tế từ truyện hư cấu.
- **Lỗi làm nhạt:** khoe năng lực mà không dùng; chỉ lặp một công dụng; bỏ qua công dụng rõ ràng đã gieo; bịa khả năng mới để giải nguy; ép nhân vật dùng cách kém hiệu quả nhằm tạo khó khăn.
- **Nguồn:** ST03 (cây giữ nước, tận dụng mưa), ST05 (thùng nước vuông), ST04 (hợp thành phương tiện), ST02 (kính nhìn đêm trong môi trường tối); N2 §2.1–2.2, N3 §2.2, §4A.

### A5. Khám phá, suy luận và kiểm chứng quy luật hoàn cảnh

- **Chức năng:** tò mò về thế giới, chờ khám phá có ý nghĩa; cảm giác hiểu được điều từng bất định và thấy tri thức phát huy tác dụng.
- **Nhân quả:** hiện tượng hoặc câu hỏi có liên quan đến điều kiện sống → quan sát, tiếp nhận thông tin, suy luận, thử nghiệm hay khám phá → hiểu biết mới → thay đổi cách lựa chọn, dự báo hoặc khai thác. Thông tin có thể được cung cấp chính xác từ đầu; sức hút khi đó nằm ở hệ quả, không cần bí ẩn giả.
- **Vận dụng:** chu kỳ hiểm họa, đặc điểm sinh vật, vùng an toàn, tài nguyên, hệ sinh thái, nơi chưa biết, nguồn gốc biến cố nếu liên quan lời hứa. Bí ẩn có thể được giải từng phần hoặc dứt điểm.
- **Điều kiện/ranh giới:** luật nhất quán với tiền đề, không nhất thiết hiện thực hay tất định. Không buộc mọi câu chuyện phải giải thích nguyên nhân tận thế. Nếu bí ẩn không còn liên quan điều kiện sống, có thể thuộc trục khám phá khác.
- **Lỗi làm nhạt:** thuyết minh luật dài không có hệ quả; thay luật tùy tiện; nhân vật biết sẵn mọi thứ không có căn cứ; mở bí ẩn rồi bỏ quên lời hứa.
- **Nguồn:** ST01 (sách tiên tri), ST03 (quan hệ thực vật và môi trường), ST02 (di tích, thế giới tối); N2 §2.3, §3.1, N3 §3.2.

### A6. Lựa chọn, phân bổ, đánh đổi và ưu tiên

- **Chức năng:** tạo sự quan tâm tới quyết định và hệ quả, làm rõ điều nhân vật coi trọng, năng lực phán đoán hoặc giá trị của mỗi lựa chọn.
- **Nhân quả:** có khả năng/nhu cầu hoặc ưu tiên khác nhau → thấy ý nghĩa của lựa chọn → quyết định và phản ứng → hệ quả phù hợp với điều đã thiết lập. Có thể là lựa chọn giữa hai phương án đều có lợi, không nhất thiết hy sinh.
- **Vận dụng:** dùng ngay hay dự phòng, bảo vệ cá nhân hay mở rộng bảo hộ, chọn người hợp tác, phân bổ công cụ, nơi ở, thời gian, đầu tư phát triển, xử lý bất định. Lựa chọn đạo đức chỉ dùng khi có cơ sở và nhân vật có điều đáng quan tâm.
- **Điều kiện/ranh giới:** không ép tài nguyên hữu hạn, trả giá, mất người thân, lựa chọn sinh tử giả hoặc trừng phạt sự tử tế. Nếu nhân vật có thể thực hiện cả hai lựa chọn hợp lý, không dựng lưỡng nan vô cớ. A6 làm nổi bật ý nghĩa quyết định; A4 làm nổi bật cách dùng; A9 làm nổi bật quan hệ hợp tác.
- **Lỗi làm nhạt:** phương án giả; nhân vật ngu đi để tạo xung đột; bỏ qua hệ quả quyết định; mọi quyết định đều kết thúc bằng bài học đạo đức áp đặt.
- **Nguồn:** ST01 (lựa chọn dùng tinh hạch), ST02 (quyền tiếp cận vật tư, quyết định bảo vệ nhóm); N2 §2.4, N3 §4B.

### A7. Kiến thiết, củng cố, phục hồi và mở rộng khả năng sống

- **Chức năng:** chờ thành quả, cảm nhận tiến triển hữu hình, giá trị được tích lũy và khả năng mới do thành quả mở ra.
- **Nhân quả:** hiểu điều cần, điều mong muốn hoặc cơ hội phát triển → tạo/nhận/cải thiện điều kiện sống → thấy kết quả cụ thể → nhận ra công dụng, ý nghĩa hoặc khả năng kế tiếp. Có thể từ yếu đến mạnh, tốt đến tốt hơn, thay thế, phục hồi hoặc nâng cấp tức thời.
- **Vận dụng:** nơi trú, phương tiện, tiện nghi, sinh kế, liên lạc, môi trường, hạ tầng, không gian gia đình, đời sống cộng đồng. Tiến triển có thể vật chất, chức năng, chất lượng sống hoặc phạm vi bảo hộ. Có thể dừng ở thành quả vừa đủ nếu đáp ứng lời hứa.
- **Điều kiện/ranh giới:** không bắt buộc lao động chân tay, số cấp, căn cứ bất tử, xây đế chế hay xã hội hoàn chỉnh. Nâng cấp bằng hệ thống vẫn có sức hút nếu thay đổi điều có thể sống, làm hoặc bảo vệ. A7 là biến đổi khả năng sống; A12 là trải nghiệm ý nghĩa của thành quả.
- **Lỗi làm nhạt:** tăng cấp chỉ bằng tên/số; kể tắt kết quả quan trọng; tự phá căn cứ để lặp hành trình; không khai thác công dụng đã hứa; nâng cấp vô hạn mà chất lượng sống không có khác biệt đáng quan tâm.
- **Nguồn:** ST01 (nhà cây), ST02 (toa tàu và tiện nghi), ST03 (ốc đảo), ST04/ST07 (phương tiện); N1 §3.4, N2 §2.5, §3.1, N3 §1.3–1.4, §4C.

### A8. Bảo vệ người có ý nghĩa, gắn kết và đoàn tụ

- **Chức năng:** làm điều kiện sống mang ý nghĩa tình cảm; tạo mong chờ được che chở, cứu giúp, an tâm, đoàn tụ hoặc chăm sóc.
- **Nhân quả:** hiểu người/quan hệ có ý nghĩa thế nào → hoàn cảnh làm sự an toàn của họ trở thành điều đáng quan tâm → hành động, lựa chọn hoặc sự bảo hộ được thể hiện → hệ quả về an toàn và quan hệ. Không bắt buộc người được bảo vệ bất lực hoặc nhân vật phải tự hy sinh.
- **Vận dụng:** gia đình, bạn bè, đồng đội, người được chọn, sinh vật gắn bó, hoặc được người khác bảo vệ. Có thể thể hiện bằng một chỗ ngủ, một món ăn, liên lạc thành công, đưa người về nơi an toàn, hay quyền tiếp tục sống theo cách có phẩm giá.
- **Điều kiện/ranh giới:** không bắt buộc gia đình, tình yêu, bi kịch, mất mát, lòng tốt hoặc vị tha. Giá trị Sinh tồn phải liên hệ điều kiện sống; nếu bảo hộ chỉ tô điểm chuyện tình thì dùng như bổ trợ. A8 thiên về người và quan hệ có ý nghĩa; A9 thiên về phối hợp và đời sống chung.
- **Lỗi làm nhạt:** tuyên bố yêu thương mà không hiện thực hóa sự bảo vệ đã hứa; biến người thân thành con tin lặp đi lặp lại; dùng tình cảm để né cuộc đối đầu đã cam kết; bỏ phản ứng và ý nghĩa khi đoàn tụ.
- **Nguồn:** ST06 (chuẩn bị bảo vệ cha mẹ), ST01 (đưa bố mẹ về sống chung), ST03 (gửi vật tư về mẹ); ST09 chỉ đối chiếu bảo hộ tình cảm; N2 §2.4, N3 §1.2, §6.1.

### A9. Lòng tin, hợp tác và tổ chức điều kiện sống chung

- **Chức năng:** mong chờ người khác có thể tin cậy hay phối hợp ra sao; cảm nhận lợi ích và ý nghĩa của việc sống cùng nhau.
- **Nhân quả:** nhu cầu, mục tiêu hoặc khả năng của các bên có liên hệ → hành động tạo lập, thử thách hoặc củng cố hợp tác → phối hợp hoặc lựa chọn có hệ quả → thay đổi điều kiện sống và quan hệ. Có thể hợp tác ngay vì mục tiêu chung, không cần nghi ngờ, hợp đồng hay phản bội.
- **Vận dụng:** bổ sung thế mạnh, chia sẻ thông tin, trao đổi, phân công, cứu trợ, xây môi trường sống, tạo cộng đồng hoặc bảo vệ quyền tự quyết. Hợp tác có thể vì lợi ích, tình thân, lòng trắc ẩn hoặc nhiều động lực; không bắt ép thiện hay ác.
- **Điều kiện/ranh giới:** không mặc định ai cũng ích kỷ, tử tế là ngu ngốc hay cứu người phải có lợi. Tính hợp lý của quyết định thuộc hoàn cảnh và nhân vật cụ thể. Khi mục tiêu xung đột thực sự, A11 có thể phối hợp.
- **Lỗi làm nhạt:** hợp tác chỉ bằng lời hứa; đồng đội không tạo tác động; phản bội vô cớ; bắt nhân vật tốt nhượng bộ nguy hiểm trái mục tiêu; ép hình thành cộng đồng khi lời hứa là sinh tồn cá nhân.
- **Nguồn:** ST03 (hợp tác chính phủ, chuyên gia và ốc đảo), ST02 (bổ sung trang bị/kỹ năng), ST01 (đời sống chung); N2 §1.1, §2.4, §3.1.

### A10. Khai thác chênh lệch, ưu thế lớn và đòn bẩy

- **Chức năng:** thỏa mãn trước sự vượt trội có ý nghĩa trong hoàn cảnh sinh tồn; mong chờ khả năng sử dụng, quy mô hệ quả, phản ứng và lợi ích tiếp theo.
- **Nhân quả:** xác lập ưu thế và bối cảnh khiến nó đáng giá → hình thành kỳ vọng về công dụng → hiện thực hóa lợi thế ở một hoặc nhiều phạm vi phù hợp → cho thấy kết quả và khả năng mới. Có thể giải tỏa tức thời; không bắt buộc từng nấc hoặc đối thủ.
- **Vận dụng:** kho tài nguyên vô hạn, năng lực mạnh, căn cứ bất khả xâm phạm, phần thưởng khổng lồ, ưu thế thông tin, khả năng tiếp cận, thị trường, bảo hộ hoặc kiến tạo. Khai thác có thể phục vụ cá nhân, gia đình, cộng đồng, vị thế hoặc khám phá. Đòn bẩy kinh tế chỉ là một hướng, không bắt buộc thống trị. Tương phản có thể với môi trường, quá khứ, chuẩn mực cũ hoặc người khác. Nếu lời hứa là sự chênh lệch phi thường, phải làm cho độ lớn của lợi thế được cảm nhận qua những khác biệt có ý nghĩa về khả năng sống, mức tự chủ, phạm vi bảo hộ, chất lượng sống hoặc vị thế; không thu nhỏ sự vượt trội thành lợi ích bình thường. Không nhất thiết thể hiện đủ các chiều này.
- **Điều kiện/ranh giới:** nếu tiền đề đã hứa tuyệt đối, bảo toàn phạm vi công dụng đã xác lập; không tự thêm điểm yếu, giới hạn, trả giá, reset, mất năng lực hoặc hiểm họa vượt cấp để kéo dài. Đây không phải lệnh cấm mọi biến đổi: hậu quả và trở lực có căn cứ từ luật, phạm vi công dụng, lựa chọn hoặc lời hứa thực sự của IDEA vẫn hợp lệ, miễn không tùy tiện phủ định lợi thế đã xác lập. Không suy rộng từ một công dụng tuyệt đối thành vô địch mọi mặt nếu chưa hứa. A3 là giá trị nguồn lực; A4 là ứng dụng; A10 là chức năng của mức chênh lệch và đòn bẩy vượt trội; A12 là cảm nhận thành quả.
- **Lỗi làm nhạt:** giảm sức mạnh vì sợ dễ; chỉ đọc số lượng kho đồ; cho nhận lợi thế rồi bỏ quên; lặp cảnh người ngoài kinh ngạc không có hệ quả mới; biến mọi ưu thế thành trả thù hoặc bóc lột.
- **Nguồn:** ST02 (túi phúc, kính nhìn đêm, trao đổi vật tư), ST01 (lĩnh vực bảo hộ), ST05 (hầm an toàn), ST03 (ốc đảo); N1 §3.3, N2 §1.1, N3 §2–3. Nhận định ưu thế tạo thỏa mãn là giả thuyết tự sự, không phải kết quả đo khán giả.

### A11. Xung đột quyền sống, tài nguyên và đối đầu

- **Chức năng:** hồi hộp, phẫn nộ, kỳ vọng phản công hoặc giải quyết mâu thuẫn khi lợi ích, quyền tiếp cận và sự an toàn bị đe dọa; giải tỏa tương xứng nếu đã hứa đối đầu.
- **Nhân quả:** xác lập mục tiêu, điều có thể mất, thế lực/khả năng liên quan → hành động và phản ứng có tác động thực sự → thay đổi lợi thế, lựa chọn, điều kiện sống hoặc nhận thức → hệ quả giải quyết hay chuyển tiếp có ý nghĩa. Không bắt buộc một kiểu đảo chiều.
- **Vận dụng:** cạnh tranh vật tư, tranh nơi ở, cướp đoạt, đe dọa người thân, bất đồng trong nhóm, xung đột quyền tự quyết. Nếu chọn đối đầu mạnh, cho hành động thực sự gây sức ép và phản ứng tương xứng; khai thác các lượt có giá trị, đòn bẩy, phản công, phản ứng và hậu quả thay vì kể tắt. Có thể áp đảo ngay nếu đó là lời hứa và phần thỏa mãn được thể hiện; không kéo dài bằng đối thủ ngu ngốc hoặc nhân vật tự nhường lợi thế.
- **Điều kiện/ranh giới:** không bắt có phản diện con người, người hùa, sỉ nhục, bạo lực, báo thù, giết chóc hay tha thứ. Hậu quả tùy lời hứa. Khi bất công, phản công và công lý là trục độc lập, phối hợp DNA Bất công – Quả báo V1.2 và giữ cường độ đã chọn; không áp cả DNA đó lên mọi mâu thuẫn sống còn. A11 tập trung vào xung đột giữa những chủ thể có mục tiêu hoặc lợi ích đối nghịch; A1 tập trung vào sự an toàn trước hiểm họa, kể cả khi hiểm họa do con người gây ra. Một cuộc đối đầu có thể đồng thời thực hiện cả hai chức năng; không buộc tách chúng thành hai cảnh. Nếu chỉ có hiểm họa môi trường, A1 có thể đủ.
- **Lỗi làm nhạt:** đối thủ chỉ nói mà không tạo áp lực như đã hứa; nhân vật đột nhiên mất năng lực để kéo dài; hóa giải ngoài màn hình; làm nhẹ hậu quả không căn cứ; ép kẻ ác mới xuất hiện sau khi xung đột đã trọn vẹn.
- **Nguồn:** ST02 (đối đầu kinh tế, tẩy chay và quyền tiếp cận vật tư), ST05 (xung đột gia đình), ST06/ST07 (đối đầu liên quan tài nguyên); N1 §3.5, N2 §3.2, N3 §3.2. Không suy rộng hành vi của nhân vật thành chuẩn mực đạo đức hay hướng dẫn đời thực.

### A12. Tương phản, trải nghiệm an toàn và tận hưởng thành quả

- **Chức năng:** làm người xem cảm nhận giá trị của sự sống, an toàn, tiện nghi, tự do, người thân hoặc khả năng mới; tạo giải tỏa mạnh, an tâm, kinh ngạc, niềm vui hoặc hả hê khi phù hợp.
- **Nhân quả:** bối cảnh, kỳ vọng, trạng thái trước đó hoặc điều đáng lo làm một thành quả có ý nghĩa → thành quả được thể hiện bằng trải nghiệm/hành động/phản ứng đủ sức nặng → người xem có cơ hội cảm nhận điều đã đạt. Tương phản có thể song song hoặc qua ký ức, dự báo, sự thay đổi khả năng; không nhất thiết cần khủng hoảng ngay trước đó.
- **Vận dụng:** một ngụm nước, bữa ăn thịnh soạn, ngủ yên, được tắm, nghe tiếng người thân, trở về, đi lại tự do, nhìn một vùng đất hồi sinh, thử công dụng tiện nghi mới. Từ nhỏ đến phi thường đều hợp lệ. Khi đã hứa sung túc hoặc sự chênh lệch cực lớn, thể hiện trọn giá trị đó; không tự thu nhỏ thành quả hoặc lược bỏ phản ứng quan trọng. Nếu chọn tương phản với người ngoài hoặc phản diện, không né sự khác biệt và hậu quả đã gieo; nếu chọn niềm vui bình yên, không cần thêm nạn nhân chịu khổ để hợp thức hóa niềm vui.
- **Điều kiện/ranh giới:** không bắt buộc có lẩu, thời tiết cực đoan, lao động, nạn nhân chịu khổ hay kẻ phản bội. Tận hưởng có thể đồng thời là bảo hộ, khám phá hoặc kiến thiết; không cần tách ra thành một cảnh riêng. Nếu lời hứa là trả đũa bằng tương phản, không thay phần quả báo bằng lời giáo huấn.
- **Lỗi làm nhạt:** chỉ nói đã an toàn mà không cho thấy ý nghĩa; cắt ngang mọi phút giải tỏa bằng hiểm họa mới; khoe tiện nghi lặp lại mà không còn chức năng; biến trải nghiệm thành bài liệt kê đồ vật; xem mọi đoạn bình yên là thừa.
- **Nguồn:** ST05 (hầm ấm giữa băng giá), ST02 (vòi sen, bữa ăn), ST01 (tiện nghi, gắn bó nhà cây), ST03 (đất hồi sinh); N1 §3.6, N2 §5.4, N3 §4A–C.

---
## IV. Mạng lưới kỳ vọng và cơ chế giữ chân

Các nhóm R dưới đây mô tả điều người xem có lý do để tiếp tục quan tâm; không phải chuỗi beat bắt buộc. Mỗi nhóm có thể được thực hiện bởi một hay nhiều A. Không ép mọi R phải xuất hiện trong mỗi phim hoặc mỗi cụm.

### R1. Lời hứa toàn phim và hook

Tiền đề cần có giá trị dễ nhận ra: điều kiện sống bị biến đổi như thế nào và điều gì đáng mong chờ từ nhân vật trong hoàn cảnh ấy. Hook có thể là hiểm họa, viễn cảnh tương lai, tài nguyên phi thường, cơ hội bảo vệ người thân, khám phá thế giới hoặc tương phản điều kiện sống. Không bắt buộc mở bằng cái chết, trùng sinh, thông báo hệ thống hay đồng hồ đếm ngược. Hook mạnh không nhất thiết tiết lộ hết quy luật và kết quả. Điều đã hứa phải có sự tiếp nối và giải tỏa, không dùng tận thế làm mồi câu rồi bỏ trục chính mà không phát triển lời hứa mới. (A1–A3, A8, A10; ST01–ST08 theo tiền đề được báo cáo.)

### R2. Kỳ vọng tự hình thành từ tiền đề và quy luật

Khi khán giả hiểu một hoàn cảnh và một khả năng có ý nghĩa trong hoàn cảnh ấy, họ có thể tự suy ra điều đáng xem tiếp. Ví dụ nguồn: dự báo rét khắc nghiệt kết hợp hầm cách nhiệt (ST05); nhận kính nhìn đêm vào thời điểm tiến vào thành phố tối theo N3 §2.2 (ST02); dự báo thảm họa nước và khả năng củng cố nhà cây (ST01). Khán giả có thể chờ cách bảo hộ, thời điểm ứng dụng, kết quả, phản ứng, giá trị chênh lệch hoặc điều mới có thể làm. Không cần mỗi kỳ vọng được nói thành câu hỏi, không cần biến kết quả chắc chắn thành rủi ro giả. Cần hiện thực hóa những kỳ vọng nổi bật mà tiền đề đã hứa; không bắt khai thác mọi công dụng tưởng tượng được. (A2–A5, A10.)

### R3. Chờ phát hiện, nhận được hoặc tiếp cận điều có giá trị

Sự khan hiếm, khác biệt, nhu cầu, cơ hội, bí mật hay giá trị chưa biết có thể khiến việc tìm/nhận nguồn lực đáng chờ. Có thể trì hoãn vì cần đến thời điểm, lựa chọn, điều kiện hay thông tin; cũng có thể giải tỏa ngay bằng phần thưởng bất ngờ. Khi nhận một lượng rất lớn, không tự giảm để khôi phục cân bằng; chuyển sang công dụng hoặc hệ quả nếu phù hợp. Không bắt dùng cơ chế nhận thưởng của Hệ thống. (A3, A5, A10; ST02, ST03, ST04.)

### R4. Chờ phương thức và lần ứng dụng cụ thể

Không chỉ chờ liệu nhân vật sống sót hay không mà còn chờ sống bằng cách nào, một thứ cụ thể phát huy tác dụng ở đâu, cho ai, trong điều kiện gì, và kết quả có đáng kinh ngạc không. Khán giả có thể biết chắc lợi thế hiệu quả nhưng vẫn chờ được nhìn thấy hiệu quả đó. Có thể thay đổi đối tượng, hoàn cảnh, cách phối hợp hoặc quy mô mà không thay đổi sức mạnh gốc. Khi một công dụng đã được hứa, tránh kể tắt, bỏ quên hay vô hiệu hóa không có căn cứ. (A2, A4, A5, A10; ST01, ST02, ST03, ST05.)

### R5. Hồi hộp về sự an toàn, lựa chọn và điều có thể mất

Hiểm họa có ý nghĩa, dấu hiệu, giới hạn đã xác lập, người cần bảo vệ, ưu tiên hoặc quyết định có hệ quả tạo ra câu hỏi về điều chưa được bảo đảm. Cường độ có thể tăng qua sự gần kề, giá trị đối tượng, thông tin hoặc tác động, không chỉ qua độ nguy hiểm. Có thể chỉ chờ an toàn được xác nhận. Không tạo thiếu hụt, buộc đánh đổi hoặc làm nhân vật phạm sai lầm trái logic khi lời hứa không cần. (A1, A6, A8, A11; ST01, ST04, ST06.)

### R6. Tò mò về quy luật, thế giới và khả năng mới

Dấu hiệu làm phát sinh câu hỏi, hiểu biết mới làm thay đổi nhận thức, và hệ quả của hiểu biết tạo giá trị. Một quy luật đã biết cũng có thể tự tạo nhiều kỳ vọng ứng dụng mà không cần giấu thông tin. Khám phá có thể liên quan môi trường, vùng mới, tài nguyên, sinh vật hoặc khả năng sống chung; không buộc giải thích toàn bộ tận thế. (A4, A5, A7; ST01, ST02, ST03.)

### R7. Chờ tiến triển, thành quả và khả năng kế tiếp

Sự thay đổi có ý nghĩa trong an toàn, công dụng, quyền tự chủ, phạm vi bảo vệ, quan hệ hoặc chất lượng sống có thể tạo cảm giác tích lũy. Một lần nâng cấp tức thời vẫn có thể giải tỏa mạnh nếu đã hiểu khác biệt mà nó tạo ra. Có thể theo đuổi một thành quả hoặc duy trì thành quả hiện có; không ép đường tăng cấp vô hạn. Cho người xem thấy thành quả và công dụng, thay vì chỉ thông báo cấp mới. (A7, A8, A9, A10, A12; ST01, ST02, ST03, ST07.)

### R8. Chờ phản ứng, quan hệ và đối đầu

Điều kiện sống đặc thù có thể làm thay đổi ý nghĩa của lòng tin, quyền tiếp cận, quan hệ, giá trị tài nguyên và vị thế. Khi đã gieo phản ứng hoặc đối đầu, cần hiện thực hóa sức nặng của từng lượt có giá trị: hành động gây ảnh hưởng, phản ứng có căn cứ, thay đổi lợi thế và hệ quả. Nếu lời hứa là đối đầu nhiều lượt, các lượt phải phát triển tình thế hoặc cảm xúc: sức ép thực sự, cách bên kia phản ứng, lợi thế được chứng minh, sự thay đổi lựa chọn hay vị thế và hậu quả tương xứng. Không thay toàn bộ quá trình bằng lời kể thắng lợi; không bắt cuộc đối đầu một chiều có chủ đích phải biến thành cuộc giằng co giả. Không áp phản diện hay sự hạ nhục lên các phim khám phá/kiến thiết. Không dùng hòa giải dễ dàng để né phần phản công đã hứa. (A6, A8, A9, A10, A11; ST01, ST02, ST03, ST05, ST06.)

### R9. Giải tỏa, tận hưởng và chuyển tiếp kỳ vọng

Giải tỏa có thể là tránh mất mát, nhận được thứ quý, dùng thành công công cụ, được bảo vệ, đoàn tụ, thành quả nhìn thấy, cảm giác ấm no, hoặc đối phương chịu hậu quả phù hợp. Có thể giải tỏa nhiều lớp trong cùng một tình huống; các lớp không bắt buộc là an toàn–vị thế–thu hoạch như ví dụ Nhà Cây của N3. Đừng rút gọn phần thưởng đã hứa thành một câu thông báo; cũng đừng kéo dài hưởng thụ vô chức năng. Chuyển tiếp khi thành quả làm nảy sinh điều đáng chờ khác, nếu còn; không ép mọi cảnh có cliffhanger. Kết thúc xứng đáng là lựa chọn hợp lệ. (A1–A12 tùy lời hứa, đặc biệt A12; ST01, ST02, ST03, ST05.)

### R10. Duy trì sức hút khi đã an toàn, giàu tài nguyên hoặc rất mạnh

Không coi an toàn là mất động lực mặc định. Có thể khai thác sâu chính ưu thế, ứng dụng chưa thực hiện, tương phản, phạm vi bảo hộ, khám phá, kiến thiết, quan hệ, cải thiện đời sống hoặc thưởng thức điều đã đạt. N2–N3 ghi nhận Sa Mạc mở rộng kiến tạo, Nhà Cây/Tàu Hỏa khám phá và phát triển công dụng, Băng Giá khai thác sự tương phản; mức độ chi phối toàn phim vẫn chỉ là phân loại dự kiến. Không bắt buộc nhân vật phải trở nên cao thượng, thống trị, mở rộng trách nhiệm, gặp boss mới hay trả giá. Giữ quyền lựa chọn điểm kết: khi lời hứa đã hoàn tất và không còn kỳ vọng có giá trị, kết thúc thay vì kéo dài. (A4, A5, A7–A12.)

### R11. Giữ chân vi mô — từng lượt có chức năng

Trong cụm tình huống, một lượt hành động, lời thoại, phản ứng, khám phá hay trải nghiệm có thể làm thay đổi điều người xem biết, lo, chờ, cảm nhận hoặc hiểu về giá trị của kết quả. Phân biệt hệ quả trong thế giới truyện (điều thay đổi hoặc được xác nhận về tình thế, khả năng, quan hệ) với chức năng đối với người xem (điều có thể biết, lo, chờ, cảm nhận). Một lượt có thể chỉ làm sâu ý nghĩa của trạng thái đã có, không nhất thiết làm đổi tình thế vật chất. Không bắt mỗi lượt có twist hay thông tin mới; một phản ứng chân thực, khoảnh khắc ngỡ ngàng hay phút tận hưởng cũng có chức năng. Không ép mọi lượt đủ hành động–phản ứng–hệ quả theo ba câu riêng. Phần VI minh họa cách phân tích, không phải beat sheet.

### Mạng kỳ vọng đan xen

Kỳ vọng toàn phim, kỳ vọng cụm và kỳ vọng vi mô có thể tồn tại đồng thời: chờ một nơi sống bền vững, chờ công cụ phát huy, chờ phản ứng khi thấy thành quả. Kỳ vọng có thể được gieo bởi lời hứa, quy luật, công dụng, tài nguyên, sự chuẩn bị, quan hệ hoặc hệ quả trước đó. Có thể phát triển, xác nhận, giải tỏa từng phần, đồng thời, bất ngờ hoặc dứt điểm. Trì hoãn chỉ có giá trị nếu còn làm giàu kỳ vọng, tình thế hoặc trải nghiệm; không áp thời lượng, số lớp, số lượt, thứ tự giải tỏa hay một vòng lặp bắt buộc.

---

## V. Visual Storytelling — chức năng hình ảnh của Sinh tồn – Tận thế

### 1. Vai trò và quyền tự do sáng tạo

Mô-đun này chỉ giúp những chức năng C, A và R đã được dự án chọn trở nên quan sát được. Nó không thêm cốt lõi, không tạo beat sheet, không quy định kỹ thuật quay dựng và không buộc dùng thiên tai, khan hiếm, căn cứ, bàn tay vàng hay mô típ cụ thể.

Mỗi dự án chỉ chọn những chức năng hình ảnh thật sự phục vụ IDEA và lời hứa Sinh tồn; một vài hướng được khai thác sâu đã đủ tạo bản sắc. Không cố bao phủ toàn bộ bảng dưới đây, không tách cảnh để đủ mục và không đánh giá chất lượng bằng số cơ chế xuất hiện. Thoại và thuyết minh vẫn được dùng; chỉ tránh để bước ngoặt hoặc payoff Sinh tồn quan trọng hoàn toàn không có dấu hiệu nhìn/nghe được ngoài lời báo cáo.

### 2. Năm chức năng hình ảnh mở

| Chức năng có thể chọn | Giá trị thể loại trở nên quan sát được khi |
|---|---|
| **Hoàn cảnh đổi điều kiện sống** | Môi trường, cơ thể, đường đi hoặc nhịp sống cho thấy một hoàn cảnh mới đang xâm nhập, leo thang, suy giảm, phục hồi hay chuyển pha; khán giả cảm nhận được điều gì vừa trở nên khó hơn, nguy hiểm hơn hoặc khả thi hơn. |
| **Giá trị sinh tồn trở thành công dụng** | Tài nguyên, công cụ, nơi trú, hạ tầng, kỹ năng hoặc quan hệ không chỉ được trưng ra mà thực sự giúp tìm, giữ, phân bổ, bảo vệ, tái tạo hoặc nâng cao điều kiện sống. Công dụng có thể thành công, thất bại hoặc tạo hệ quả ngoài dự tính. |
| **Ranh giới an toàn và quyền tiếp cận thay đổi** | Một người hay nhóm được mở, mất, giành, bảo vệ hoặc thương lượng quyền đi vào nơi an toàn, tiếp cận nguồn lực, thoát khỏi vùng nguy hiểm hoặc giữ một tuyến sống còn. Ranh giới có thể là vật lý, xã hội hoặc quy tắc. |
| **Áp lực sinh tồn viết lại trật tự** | Khan hiếm, hiểm họa hoặc lợi thế làm lộ lựa chọn, hợp tác, cưỡng ép, phân phối, phản bội, cứu trợ hoặc quyền lực mới; thay đổi ấy tác động trở lại khả năng sống của nhân vật hay cộng đồng. |
| **Chuẩn bị, phát hiện hoặc ưu thế được kiểm chứng** | Điều đã gieo trước đó được dùng tại một nút thắt, cho thấy vì sao nó có giá trị, giới hạn gì và tình thế đổi ra sao. Payoff có thể là thoát hiểm, bảo toàn, thất bại, mất mát, thích nghi hoặc một trải nghiệm đời sống tốt hơn. |

Đây là những khả năng biểu đạt, không phải năm chặng truyện. Một hình ảnh, hành động hoặc cụm cảnh có thể đồng thời thực hiện nhiều chức năng; cũng có phim chỉ cần một hướng xuyên suốt. Trạng thái có thể hiện qua không gian, vật thể, khoảng cách, hành vi, thể trạng, âm thanh, phản ứng hoặc tương phản mà không cần bảng chỉ số.

### 3. Ranh giới với DNA hỗ trợ

Hệ thống, Dị năng, Trùng sinh, Xuyên không hoặc Bất công – Quả báo có thể cung cấp phương thức và spectacle. Một hình ảnh chỉ thuộc lớp Sinh tồn khi giá trị chính của nó nằm ở sự thay đổi điều kiện sống, tài nguyên, an toàn, quyền tiếp cận, thể trạng hoặc tổ chức đời sống. Triệu hồi, HUD, nâng cấp, trả thù hay biến hình chỉ chứng minh sức mạnh không tự động là Visual Storytelling Sinh tồn.

Khi Sinh tồn là DNA chính hoặc đồng chi phối, ít nhất các bước ngoặt và payoff Sinh tồn đã hứa cần có hệ quả quan sát được; không bắt mọi cao trào phải thuộc Sinh tồn và không cấm DNA phụ tạo điểm nhấn lớn hơn ở những đoạn phù hợp.

### 4. Dấu hiệu làm mất chức năng

Chỉ coi là lỗi khi làm hỏng lời hứa đã chọn:

- hiểm họa, thiếu hụt, an toàn hoặc tiến triển quan trọng chỉ được thông báo mà không có trạng thái hay hệ quả quan sát được;
- kho đồ, căn cứ, năng lực hoặc nâng cấp được khoe nhưng công dụng Sinh tồn trung tâm đã hứa không bao giờ được hiện thực hóa;
- spectacle thay thế nhân quả: sức mạnh rất lớn nhưng không làm rõ điều gì trong điều kiện sống đã thay đổi;
- mọi payoff đáng nhớ đều thuộc DNA phụ, khiến Sinh tồn chỉ còn là phông nền dù được xác định là DNA chính.

Các lỗi về camera, hiệu ứng che hành động, continuity hình ảnh, phân biệt hồi tưởng–thực tại và hình thức UI thuộc thiết kế dự án, pipeline prompt hoặc QC; không được biến thành luật DNA ở đây.

### 5. Giới hạn sử dụng

Nguồn VS01–VS02 mạnh về hiểm họa, tài nguyên, hạ tầng, ưu thế phi thường và trật tự xã hội nhưng yếu ở sinh tồn hiện thực, hao mòn dài hạn, tổn thất nhóm, mắc kẹt cục bộ và phim người thật phương Tây. Vì vậy năm chức năng trên là vùng sáng tạo được chứng cứ gợi mở và phù hợp với DNA V1.1, không phải kết luận rằng mọi phim đều cần hoặc đều hiệu quả như nhau. Chi tiết trục trạng thái, set-piece, phản mẫu và sáu trường phân tích được lưu trong hồ sơ Evidence để nghiên cứu/audit, không nạp mặc định cho AI sáng tác.

---

## VI. Giải phẫu tình huống và mật độ giá trị

Dưới đây là cách diễn giải chức năng từ tình tiết báo cáo, không xác nhận cấu trúc cảnh hoặc lời thoại gốc. Các lượt có thể gộp, đảo cách tiết lộ hoặc mở rộng khi sáng tác. Không suy ra khán giả chắc chắn có phản ứng được mô tả.

### 1. ST01 — Lõi nhà cây và lựa chọn công dụng (N3 §4B)

| Diễn biến được báo cáo | Điều có thể thay đổi trong trải nghiệm | Chức năng |
|---|---|---|
| Tinh hạch có thể đổi tiền hoặc đầu tư vào nhà cây | Nhận ra hai khả năng có giá trị khác nhau | A3, A6 |
| Nhân vật chọn để cây hấp thụ, cây thay đổi tầng sinh mệnh | Chờ và thấy tác dụng của lựa chọn | A4, A7 |
| Cây có tiếng nói, được đặt tên và trở thành đối tượng gắn bó | Thành quả không còn chỉ là cấp độ; sự an toàn có thêm ý nghĩa quan hệ | A8, A12 |

Chiều sâu đến từ sự biến đổi ý nghĩa của cùng một tài nguyên, không cần thêm biến cố. Việc lựa chọn có rủi ro ở đây là điều kiện của tình huống, không phải luật mọi truyện. Hệ thống và yếu tố kỳ ảo có thể đồng chi phối; Sinh tồn là giá trị của lõi nơi sống, công dụng bảo hộ và sự gắn bó với nó.

### 2. ST03 — Khai thác trận mưa và hồi sinh vùng đất (N2 §2.2; N3 §4A)

| Diễn biến được báo cáo | Điều có thể thay đổi trong trải nghiệm | Chức năng |
|---|---|---|
| Có khả năng tạo mưa giữa sa mạc, nhưng lợi ích của nước còn có thể được khai thác thêm | Hiểu giá trị của cơ hội và tò mò cách sử dụng | A3, A10 |
| Nhân vật dùng lợi thế để kết hợp thực vật và trận mưa | Nhận ra phương thức tạo giá trị mới | A4, A5 |
| Vùng đất nở hoa, người theo dõi chứng kiến thay đổi | Thấy thành quả, hy vọng về điều kiện sống mới | A7, A12 |

Không cần đối thủ người–người. Năng lực phi thường không làm mất ý nghĩa Sinh tồn; nó mở phương thức kiến tạo. Tình tiết sinh thái trong truyện không phải hướng dẫn kỹ thuật thực tế. Không biến quá trình phủ xanh thành nghĩa vụ của mọi phim.

### 3. ST02 — Tiện nghi toa tàu và bữa ăn (N3 §4C)

| Diễn biến được báo cáo | Điều có thể thay đổi trong trải nghiệm | Chức năng |
|---|---|---|
| Có thiết kế và điều kiện nâng cấp tiện nghi | Kỳ vọng đời sống thay đổi | A3, A7 |
| Toa tàu có không gian vệ sinh, tắm nước nóng | Sự tiến triển được nhìn thấy và có công dụng | A7, A12 |
| Nhóm dùng bữa, trò chuyện, tận hưởng trong hoàn cảnh vẫn khắc nghiệt | Từ tồn tại đến cảm nhận một đời sống chung | A9, A12 |

Giá trị không nằm ở món ăn cụ thể hay việc lắp đặt bằng tay; nó nằm ở thay đổi có ý nghĩa của đời sống. Không cần cảnh bên ngoài có người đau khổ. Nâng cấp tức thời không tự động làm nhạt.

### 4. ST01/ST05 — Chuẩn bị và hiện thực hóa (N3 §3)

ST01: dự báo thảm họa nước → lựa chọn chuẩn bị/củng cố → báo cáo mô tả biện pháp bảo hộ phát huy khi mưa axit đến → mở ra giá trị bảo hộ cho người khác. ST05: thiết lập hầm, vật tư và biện pháp cách nhiệt trong bối cảnh rét khắc nghiệt → kỳ vọng thấy khả năng bảo vệ → tương phản giữa đời sống bên trong và bên ngoài. Các lớp vị thế, thu phí hoặc quả báo là biến thể có điều kiện; không ép nhập vào cơ chế chuẩn bị. Giá trị của phần chuẩn bị bị giảm nếu bỏ qua công dụng quan trọng đã gieo.

### 5. ST06/ST01 — Tài nguyên mang ý nghĩa bảo vệ (N2 §2.4; N3 §1.2)

ST06 chuẩn bị vật tư, nơi ở và phương tiện cho cha mẹ; ST01 đưa bố mẹ về sống chung và nâng cấp điều kiện nơi sống của họ. Báo cáo không đủ lời thoại hoặc diễn biến phản ứng từng lượt để xác nhận vi mô hoàn chỉnh. Có thể suy luận chức năng: hiểu ai đáng bảo vệ → kỳ vọng tài nguyên thực hiện mục tiêu đó → thấy điều kiện sống của họ thay đổi → giá trị tình thân được hiện thực hóa. Khi sáng tác, có thể thể hiện qua hành động, sự nhận ra, phản ứng và trải nghiệm an toàn nếu phù hợp. Không giả định cảnh đoàn tụ cụ thể đã có trong nguồn.

### 6. ST02 — Đối đầu kinh tế và sự thay đổi giá trị (N2 §3.2)

| Diễn biến được báo cáo | Hệ quả trong truyện | Chức năng đối với kỳ vọng |
|---|---|---|
| Ngô Tuấn kích động tẩy chay; giao dịch bị ảnh hưởng | Sức ép xã hội thực sự tác động đến nguồn thu | Lo về ảnh hưởng của tẩy chay hoặc chờ cách phản công |
| Ninh Phong giữ kho vật tư, nhận định nhu cầu thiết yếu quan trọng hơn tiền và sức ép dư luận | Không từ bỏ lợi thế để chạy theo sự công nhận | Chờ hoàn cảnh kiểm chứng nhận định và giá trị vật tư |
| Hiểm họa khiến phe Ngô Tuấn thiếu vật tư thiết yếu | Tiền và vị thế cũ không còn bảo đảm an toàn | Nhận ra sự đảo chiều giá trị và hệ quả của lựa chọn |
| Đối phương phải quay lại cầu mua; báo cáo mô tả giá bị nâng mạnh | Thế thương lượng đảo chiều, đối phương chịu điều kiện bất lợi | Giải tỏa kỳ vọng về phản công và hậu quả nếu đã gieo |

Các lượt trên là phân tích chức năng dựa vào N2, không phải cấu trúc cắt cảnh hay phản ứng khán giả đã đo. Không biến bốn lượt thành công thức bắt buộc. Phần Sinh tồn nằm ở giá trị vật tư gắn với điều kiện sống; phần bất công/đảo chiều/quả báo có thể đồng chi phối. Không áp cách giải quyết kinh tế hoặc tàn nhẫn cho mọi truyện.

### 7. Nguyên tắc mật độ giá trị

Mật độ cao là mức độ các diễn biến đóng góp có ý nghĩa vào lời hứa và trải nghiệm, không phải số sự kiện trên phút. Một cụm có thể đồng thời tạo tri thức, công dụng, lựa chọn, quan hệ, tiến triển và giải tỏa; một cụm cũng có thể chỉ tập trung thật sâu vào một giá trị. Không buộc mỗi cảnh có nhiều lớp. Giá trị có thể tích lũy trong một tình huống dài, xuất hiện nhanh qua nhiều lượt, hoặc được cảm nhận qua khoảng nghỉ. Đánh giá chiều sâu bằng việc những khả năng đáng mong chờ đã gieo có được phát triển tương xứng hay không; không đo bằng số lượng module hoặc twist. Nhịp cụ thể do pipeline viết quyết định.

---

## VII. Ranh giới và phối hợp năm DNA đã chốt

Dùng định nghĩa của phiên bản chuẩn làm thẩm quyền: BATCONG_QUABAO_DNA_V1.2, TRUNG_SINH_DNA_V1.4, XUYEN_KHONG_DNA_V1.2, DI_NANG_DNA_V1.2, HE_THONG_DNA_V1.2. Bảng này phục vụ phân định, không thay đổi DNA đó. Không phân định bằng độ khó, công sức, sự hiện diện của giao diện hay nhãn thể loại.

| DNA | Nguồn kỳ vọng đặc trưng của DNA kia | Câu hỏi phân định với Sinh tồn |
|---|---|---|
| Bất công – Quả báo | Bất công, phẫn nộ, phản công, công lý và hậu quả tương xứng | Mâu thuẫn tài nguyên có tạo lời hứa công lý độc lập không, hay chỉ là đe dọa điều kiện sống? |
| Trùng sinh | Cơ hội viết lại vận mệnh bằng trải nghiệm đã sống, lựa chọn và hệ quả khác | Nếu thay ký ức kiếp trước bằng thông tin tương đương, giá trị hai kiếp nào mất đi? Giá trị sinh tồn nào vẫn còn? |
| Xuyên không | Dịch chuyển hệ quy chiếu, khác biệt có ý nghĩa giữa các thực tại và hệ quả dịch chuyển | Nếu đặt nhân vật sẵn trong hoàn cảnh ấy, mất giá trị khác biệt nào? Hiểm họa có tự tạo lời hứa riêng không? |
| Dị năng | Khả năng khác thường, kỳ vọng về công dụng và hệ quả | Nếu giữ mục tiêu sống nhưng thay phương thức bằng khả năng thông thường tương đương, điều đáng chờ đặc trưng của dị năng nào mất? |
| Hệ thống | Cơ chế điều phối đặc biệt, kỳ vọng từ vận hành, kết quả và hệ quả | Nếu giữ lượng vật tư/công dụng nhưng bỏ hoạt động điều phối, mất kỳ vọng nào về nhận, lựa chọn, mở khóa, áp đặt hoặc phát triển? |

**Ví dụ phối hợp (giả thuyết sáng tác):** nhân vật trùng sinh, có kho thực phẩm vô hạn và biết trước ngày mất điện kéo dài. Sinh tồn có thể chi phối qua giá trị của nguồn thực phẩm, bảo hộ và điều kiện sống. Trùng sinh có thể đồng chi phối nếu đối chiếu hai kiếp và cơ hội sửa sai là lời hứa độc lập. Dị năng có thể đồng chi phối nếu cách khai thác kho phi thường là kỳ vọng trọng tâm. Hệ thống chỉ là DNA riêng khi có hoạt động điều phối có ý nghĩa, không phải vì kho mang tên hệ thống. Quả báo có thể đồng chi phối nếu bất công và phản công được gieo như lời hứa độc lập. Không bắt kết hợp cả năm; không coi mọi truyện có trùng sinh hoặc hệ thống là Sinh tồn thuần túy.

Khi một DNA là bổ trợ, dùng đúng chức năng có ý nghĩa của nó; không áp tất cả cốt lõi và module như thể nó đồng chi phối. Khi phối hợp nhiều DNA chính, bảo toàn từng lời hứa đã chọn và cho chúng hỗ trợ nhau; một tình huống có thể đảm nhiệm nhiều chức năng mà không cần nhân đôi diễn biến. Không ép Sinh tồn phải đứng trên các DNA khác.

---

## VIII. Chống rập khuôn và chống làm mềm

### 1. Giữ chức năng, tự do về mô típ

Không bắt buộc tích trữ, trú ẩn, tăng cấp, khan hiếm, đấu giá, giao dịch trực tuyến, kẻ phản bội, zombie, căn cứ, định lượng, bạo lực, lao động, trả giá, đếm ngược, thịnh vượng hay kết thúc có hậu. Không thay một khuôn mẫu cũ bằng khuôn mẫu mới như bắt dùng kỹ năng kỹ thuật, hao mòn tài nguyên, trách nhiệm cộng đồng hoặc sự tử tế. Tự do chọn nhân vật, quy luật, bối cảnh và hình thức triển khai, nhưng không được bỏ ý nghĩa của cơ chế đã chọn.

### 2. Bảo toàn cường độ đã hứa

- Nếu chọn hiểm họa khắc nghiệt, cho thấy sức nặng thực sự đối với điều quan trọng; không làm môi trường vô hại chỉ để tránh căng thẳng. Nếu đã có phương thức hóa giải vượt trội, cho nó phát huy đúng sức mạnh.
- Nếu chọn ưu thế tuyệt đối, khai thác sự vượt trội đúng phạm vi, giá trị sử dụng và phản ứng/hệ quả tương xứng. Không tự giảm thưởng, tạo nhược điểm, ép lao động hoặc trả giá để hợp thức hóa thành công.
- Nếu chọn đối đầu, không làm nhẹ áp lực, phản công, phản ứng hoặc hậu quả đã hứa; không kể tắt chặng người xem có lý do chờ. Không ép kéo dài nếu kết thúc nhanh phù hợp với lợi thế và mang đủ sức thỏa mãn.
- Nếu chọn bảo hộ, tình thân, kiến thiết hoặc khám phá, cần làm cho thành quả và ý nghĩa của chúng có sức nặng; không coi hướng không có phản diện là lý do để kể nhạt.
- Nếu chọn tận hưởng, cho phép người xem thực sự cảm nhận giá trị; không xem mọi đoạn bình yên là lỗi, cũng không lặp lại hưởng thụ khi nó không còn giá trị mới hoặc chiều sâu cảm xúc.

### 3. Khai thác sâu tiền đề và mật độ giá trị

Chú ý những khả năng nổi bật mà tiền đề, công dụng, sự chuẩn bị, quan hệ và quy luật đã gieo. Khi đã hứa một công dụng đặc biệt, hãy bảo toàn điều đáng chờ của nó qua lựa chọn, triển khai, kết quả hoặc trải nghiệm. Không cần khai thác mọi biến thể; ưu tiên các khả năng nổi bật tạo nên sức hút riêng của IDEA, nhất là những công dụng, đối tượng và hệ quả người xem có lý do chờ đợi từ những gì đã được thiết lập. Phân biệt công dụng phụ có thể lược bỏ với lời hứa trung tâm không thể lược bỏ: nếu bỏ một chặng mà phần đặc sắc của tiền đề gần như biến mất, không dùng lý do tránh rập khuôn để bỏ chặng đó. Mỗi cụm cần có chức năng tương xứng với không gian kể chuyện, nhưng chức năng không chỉ là tạo biến cố. Mật độ cao không đồng nghĩa thêm thông tin hay cắt ngắn phản ứng; một diễn biến kéo dài có thể đáng giá nếu liên tục làm sâu kỳ vọng, áp lực, lựa chọn hoặc trải nghiệm. Không dùng quyền lựa chọn module làm lý do viết ít giá trị, không dùng quyền kết thúc nhanh làm lý do bỏ giải tỏa. Không đánh đồng dễ đạt với nhạt, khó đạt với sâu, bạo lực với cường độ, hay số liệu với giá trị.

### 4. Những lỗi chức năng cần tránh

| Dấu hiệu lỗi | Chức năng bị mất |
|---|---|
| Tận thế chỉ là nhãn, không ảnh hưởng điều đáng chờ hoặc kết quả | Bản sắc C1–C3 |
| Tích trữ nhiều nhưng quên phần sử dụng có ý nghĩa | Kỳ vọng và giải tỏa A2, R2/R4 |
| Nguồn lực chỉ để khoe số lượng, không có ý nghĩa đối với điều kiện sống | Giá trị và công dụng A3–A4/A10 |
| Quy luật, khả năng hoặc căn cứ tự nhiên bị đổi chỉ để tạo trở lực | Nhân quả và niềm tin C3 |
| Luôn lặp thiếu đồ–tấn công–nâng cấp, không thêm giá trị | Mật độ và chiều sâu R7/R11 |
| Tự hạ sức mạnh, ép giá phải trả dù không có căn cứ | Bảo toàn lời hứa A10 |
| Mọi mâu thuẫn đều là phản bội hoặc sỉ nhục | Tự do lựa chọn A8–A11 |
| Né đối đầu, bỏ hậu quả đã hứa vì muốn tránh cực đoan | Cường độ A11/R8 |
| An toàn chỉ được thông báo, không có ý nghĩa hay trải nghiệm | Giải tỏa A12/R9 |
| Tạo tai họa mới chỉ vì đã an toàn, dù lời hứa cũ đã trọn vẹn | Kết thúc và quyền lựa chọn R10 |
| Đặt quota module, cảnh, twist, hiểm họa, lượt thoại, chỉ số | Sai thẩm quyền DNA |

Bảng trên mô tả lỗi khi làm mất chức năng, không tạo checklist QC độc lập hoặc luật áp mọi tình huống. Ví dụ, không trình diễn công dụng của một món đồ phụ không nhất thiết là lỗi nếu chưa từng hứa nó có ý nghĩa. Khi có vấn đề cụ thể phải phân biệt sai DNA với lỗi logic, continuity hoặc triển khai của pipeline viết.

---

## IX. Bản địa hóa Micro Drama người thật phương Tây

Bảo toàn nguyên lý và nhịp cảm xúc, tự do thay đổi mô típ, thói quen, môi trường sống, quan hệ, thiết chế và đạo cụ. Không dịch nguyên mẫu Đông Á sang tên tiếng Anh một cách cơ học. Một bữa lẩu có thể đổi thành bất cứ trải nghiệm no ấm, an toàn hay tiện nghi phù hợp; một toa tàu game hóa có thể được giữ nếu IDEA hứa thế giới đó hoặc đổi thành phương tiện/nơi sống khác. Hệ thống, dị năng, kho đồ vô hạn và quy luật kỳ ảo không cần bị loại bỏ chỉ vì bối cảnh phương Tây. Không mặc định phim phương Tây phải nặng bi kịch tâm lý, chậm, hiện thực hoặc lịch sự; cũng không mặc định người xem phương Tây thích mọi đặc điểm sảng văn của mẫu.

**Biến thể minh họa do tài liệu sáng tạo (chưa kiểm nghiệm):** trong một thành phố Mỹ mất điện kéo dài giữa đợt nóng, khả năng tạo nguồn lạnh liên tục có thể mở lời hứa về bảo vệ người thân, khôi phục tiện nghi, bảo quản những thứ thiết yếu hoặc giúp hàng xóm. Cùng tiền đề đó có thể kể theo hướng ưu thế vượt trội, kiến thiết, gia đình hoặc đối đầu nếu IDEA thực sự gieo xung đột. Không bắt mọi hướng xuất hiện. Sức hút không phụ thuộc vào việc mô tả kỹ thuật tạo lạnh. Những chi tiết thế giới, tính khả thi, thoại và hành động do pipeline triển khai kiểm tra.

Không có căn cứ từ ba báo cáo để xác nhận hiệu quả thị trường phương Tây hoặc đặt thời lượng hook, số cảnh, tần suất cut. Định hướng sản xuất 20–30 phút không phải định mức DNA.

---

## X. Bản đồ nguồn và giới hạn dẫn chứng

### 1. Danh mục theo báo cáo N3 §6

| Mã | Tác phẩm (tên rút gọn) | Video gốc theo N3 | Vai trò Sinh tồn dự kiến | Chức năng có dẫn chứng trong báo cáo |
|---|---|---|---|---|
| ST01 | Sinh Tồn Nhà Cây | 1 và 6 | Chính | Lõi nơi sống, dự báo, chuẩn bị, lựa chọn, kiến thiết, bảo hộ, hưởng thụ |
| ST02 | Sinh Tồn Trên Tàu Hỏa | 3 | Chính | Vật tư, độ bền, túi phúc, khai thác lợi thế, giao dịch, đối đầu, tiện nghi |
| ST03 | Toàn Dân Sinh Tồn Sa Mạc | 5 | Chính | Khai thác nước, ốc đảo, thích nghi, hợp tác, kiến tạo |
| ST04 | Sinh Tồn Trên Xa Lộ Vô Tận | 8 | Chính | Bão cát, nguồn lực phương tiện, hợp thành, nâng cấp |
| ST05 | Tận Thế Băng Giá | 10 | Đồng chi phối | Chuẩn bị, hầm, tương phản, xung đột gia đình, hưởng thụ |
| ST06 | Nhật Ký Sinh Tồn Tận Thế | 12 | Đồng chi phối | Chuẩn bị, bảo vệ gia đình, thiên tai, ứng biến, xung đột |
| ST07 | Tận Thế Giáng Lâm: Xe Khách | 11 | Đồng chi phối | Phương tiện, nâng cấp, vùng an toàn, lợi thế |
| ST08 | Tận Thế Sương Đen | 9 | Đồng chi phối | Căn cứ, hiểm họa, hệ thống triệu hồi, tài nguyên |
| ST09 | Giữa Tận Thế Zombie | 2 | Bổ trợ/bối cảnh, chưa tách | Đối chiếu bảo hộ tình cảm; không là căn cứ chính xác lập cốt lõi |
| ST10 | Thanh Niên Miễn Dịch Zombie | 4 | Bổ trợ/bối cảnh, chưa tách | Đối chiếu dị năng, hành động, phe phái |
| ST11 | Sinh Tồn Ngày Tận Thế | 7 | Bổ trợ/bối cảnh, chưa tách | Đối chiếu hành động/khám phá cơ sở bí mật trong bối cảnh tận thế |

N1 và N3 cùng đưa ra phân bổ 4/4/3; N2 đổi phân loại và bỏ hai tác phẩm khỏi bảng. V1.0 sử dụng danh mục đầy đủ N3 như điểm xuất phát, không coi vai trò đã được xác minh độc lập. ST02/ST05 có thể chuyển trọng tâm ở những chặng khác nhau; cần phân định theo toàn bộ tác phẩm nếu có nguồn gốc. ST09–ST11 không bị loại vì không phải Sinh tồn thuần túy; dùng làm đối chiếu giới hạn. Không dùng ST09 làm phản ví dụ duy nhất cho cốt lõi. ST03 cung cấp tình tiết hợp tác trong mẫu chính; có giá trị phản biện giả định ích kỷ bắt buộc, nhưng không chứng minh hiệu quả giữ chân bằng thực nghiệm. N3 §6.1 gọi đó là giá trị khoa học cao nhất là quá mức chứng cứ.

### 2. Nguồn hình ảnh trực tiếp của V1.2

| Mã | Nguồn | Vai trò phân tích | Thiên lệch cần giữ |
|---|---|---|---|
| VS01 | `https://www.youtube.com/watch?v=dqcEcOyf-L0` — *Tận thế sương đen, thức tỉnh hệ thống triệu hồi* | 48 sự kiện hình ảnh trong khoảng 00:00–123:28; mạnh về hiểm họa dị biến, căn cứ, triệu hồi, ứng dụng lực lượng và payoff sức mạnh | Hệ thống – Triệu hồi chi phối spectacle; Sinh tồn có nguy cơ chỉ giữ khung hoàn cảnh |
| VS02 | `https://www.youtube.com/watch?v=1ZL8H34RqLk` — *Tận thế thiên tai, trùng sinh tích trữ vật tư* | 48 sự kiện hình ảnh trong khoảng 00:00–120:00; mạnh về chuyển pha thiên tai, vật tư, phòng thủ, hạ tầng, trật tự xã hội và tương phản an toàn | Trùng sinh – Không gian tùy thân – Vả mặt; nữ chính có ưu thế lớn, thiếu áp lực cạn kiệt kéo dài |

Phân tích chia phim thành các đoạn 20 phút, chọn tối đa tám sự kiện mỗi đoạn theo cấu trúc trước → biến đổi nhìn thấy → sau → ý nghĩa → phụ thuộc lời thoại → quyền sở hữu DNA. Gemini trực tiếp đọc video; Owner cung cấp và rà soát kết quả theo từng đoạn, sau đó các lỗi phân loại rõ ràng được sửa trước khi chưng cất. Chưa có audit thủ công độc lập toàn bộ 96 timestamp, dữ liệu retention hoặc đối chứng phim yếu/mạnh.

### 3. Mức độ hỗ trợ và điều cần kiểm nghiệm

- **Có nhiều tình tiết báo cáo hỗ trợ:** chuẩn bị, thay đổi giá trị nguồn lực, khai thác công dụng, kiến thiết, ưu thế lớn, tương phản/an toàn và giải tỏa. Đây là vùng mạnh của tập mẫu, không đồng nghĩa bắt buộc trong mọi phim.
- **Có tình tiết nhưng độ bao quát hạn chế:** hợp tác, bảo vệ gia đình, lựa chọn, khám phá, tái lập đời sống, giữ chân không cần phản diện và các hướng khi đã an toàn. Không khẳng định đã khảo sát đủ biến thể.
- **Giả thuyết sáng tác cần kiểm nghiệm:** hiểm họa chủ yếu do con người, sinh tồn không có bàn tay vàng, sinh tồn cục bộ/mắc kẹt, hành trình thoát về, bảo toàn một trạng thái mà không nâng cấp, kết thúc không toàn thắng, mức độ chuyển giao sang người thật phương Tây. Những hướng này được mở để tránh giới hạn giả tạo, không gắn nhãn chứng minh bằng nguồn chưa có.
- **Chưa có chứng cứ:** retention thực tế, mối quan hệ nhân quả tâm lý, hiệu quả phổ quát, độ hấp dẫn của từng module đối với thị trường hoặc mức độ hoàn chỉnh/độ đúng của mọi ví dụ. Các tình tiết kỹ thuật, con số và lời thoại từ báo cáo không phải dữ kiện thực tế hoặc trích dẫn đã kiểm chứng.

---

## XI. Ghi chú phiên bản và trạng thái chốt

V1.0 hiệu chỉnh các điểm chính từ ba báo cáo: mở phạm vi bản sắc, tách hướng lời hứa khỏi cốt lõi; không bắt buộc áp lực liên tục, đánh đổi, nâng cấp, nơi trú, định lượng hay đạo đức cụ thể; giữ ưu thế phi thường đúng phạm vi; tách nguyên lý khỏi công cụ và phân định bằng kỳ vọng/hệ quả; phát triển kỳ vọng tự hình thành, công dụng cụ thể, giải tỏa và vi mô; bảo toàn mật độ và cường độ của cơ chế đã chọn; ghi rõ thiên lệch và giới hạn chứng cứ. Kiến trúc 3 C, 12 A, 11 R là quyết định tổng hợp chức năng, không dựa vào quota từ DNA trước.

**Hiệu chỉnh V1.1 sau audit trực tiếp:** F01 làm sắc nét bản sắc và hệ quả sống còn/đời sống đặc thù, tránh bao trùm mọi khó khăn sinh kế; F02 bảo toàn độ chênh lệch và phần giải tỏa đã hứa; F03 tăng yêu cầu khai thác các kỳ vọng trung tâm và mật độ giá trị mà không áp số lượng; F04 phân biệt hệ quả trong truyện với chức năng trải nghiệm, làm rõ đối đầu nhiều lượt và giải phẫu ví dụ nguồn; F05 phân định A1/A11 và phân biệt biến đổi hợp lệ với việc tự vô hiệu hóa ưu thế; F06 hiệu chỉnh cách mô tả thời điểm nhận kính nhìn đêm theo N3, không tăng mức độ chứng cứ. Không thêm module, nhóm giữ chân hoặc bộ QC song song.

**Bổ sung và tinh gọn V1.2:** VS01–VS02 cung cấp chứng cứ hình ảnh trực tiếp cho mô-đun VS-STTT V1.0. Sau audit nguy cơ bó sáng tạo, DNA chính chỉ giữ năm chức năng hình ảnh mở, quy tắc chọn theo IDEA, ranh giới DNA và bốn dấu hiệu mất chức năng. Sáu trục trạng thái, bảy nhóm set-piece, phản mẫu chi tiết và sáu trường phân tích được chuyển sang hồ sơ Evidence, không nạp mặc định cho AI sáng tác. Không đổi 3 C, 12 A, 11 R; không biến VS thành quota, beat sheet, shot list hoặc QC prompt. Schema dùng chung tiếp tục ở trạng thái dự thảo cho đến khi hoàn thành nghiên cứu các DNA còn lại.

Bản V1.2 được chốt ở cấp nội dung DNA để chuyển sang kiểm nghiệm và audit cách nạp của pipeline; chưa xác nhận hiệu quả bằng kịch bản hoặc phim mới. Đóng băng việc mở rộng danh mục DNA theo quyết định Owner, nhưng cho phép bổ sung lớp Visual Storytelling vào sáu DNA hiện có theo từng cửa sổ nghiên cứu riêng. Nếu phát hiện lỗi trong sáng tác, trước hết phân định lỗi DNA, lỗi thiết kế hình ảnh, lỗi pipeline viết hay lỗi pipeline prompt; không tự thêm luật chỉ vì một kịch bản yếu.

**Tự do về cách tạo cảm xúc — không thỏa hiệp về chất lượng cảm xúc.**
