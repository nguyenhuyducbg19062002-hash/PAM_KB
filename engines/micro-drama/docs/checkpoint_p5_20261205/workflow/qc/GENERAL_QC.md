# QC lớp 1 — chuẩn kể chuyện chung (mọi thể loại) — v2.0-dev

Lớp 1 chấm tay nghề kể chuyện mà thể loại nào cũng cần. Lớp 2 (chuẩn do DNA khai báo) chấm việc thực hiện bản sắc cảm xúc của thể loại. Lớp 1 không có thang điểm có trọng số và không cộng thành tổng: mỗi thể loại có lời hứa khác nhau, nên lớp 1 chấm theo lời hứa của chính IDEA.

Phần lớn nội dung dưới đây lấy từ các mục không phụ thuộc thể loại của chuẩn QC dự án (bản 09/11/2026: §2, §3, §6, §8 điều kiện 1, 3, 4 và điều kiện thể hiện, §10, §11), diễn đạt lại không gắn với một dòng truyện cụ thể. Khi DNA đã nạp có chuẩn QC riêng, chuẩn đó được đọc toàn văn ở lớp 2; lớp 1 không thay nó.

## 0. Cách đọc

QC có ba tầng thước đo, dùng cùng lúc: **chuẩn chung** (file này), **các DNA trong bảng vai trò của lượt chạy, mỗi DNA theo đúng vai trò** (`WORKFLOW.md` §1b), và **lời hứa của chính IDEA**. Không tầng nào thay tầng khác; không dùng DNA ngoài bảng vai trò hay công thức của thể loại khác làm thước đo.

**Nhiều DNA.** DNA chính và DNA đồng chi phối: cốt lõi bắt buộc của từng DNA áp ở cấp toàn phim, lớp 2 theo mục F của adapter của từng DNA; chuẩn QC lớp 2 riêng (nếu DNA khai báo) áp cho phạm vi mà DNA đó chi phối (các cụm của bảng phối hợp trong `## DNA`; một DNA chính đơn lẻ thì là toàn phim). DNA bổ trợ: không áp cốt lõi, không áp chuẩn QC lớp 2 riêng của nó; chỉ đối chiếu các mục trong `DNA-USE` và kiểm không ép phần không chọn. Lớp vỏ: không phải thước đo. Một nguyên lý quan trọng của một DNA trong bảng bị bỏ sót mà lời hứa cần → phát hiện, kể cả khi mục đó không có trong `DNA-USE`. **Xương sống** (`WORKFLOW.md` §1b): ở G1, hỏi hook, nguồn kỳ vọng chính, cao trào và giải tỏa cuối có thuộc lời hứa của IDEA và DNA chính không. Phần của một DNA khác chiếm các vị trí đó, hay chiếm phần lớn chỗ đến mức lời hứa chính mỏng đi → `phải sửa` (`Hụt:` lời hứa / mục DNA chính bị làm mỏng), kể cả khi mọi DNA đều đủ mục; đây cũng là dấu hiệu áp thừa vai trò (bảng (f)). Không dùng tỷ lệ thời lượng hay số cảnh làm ngưỡng; bằng chứng là điều người xem chờ và được trả ở các vị trí đó.

1. Đọc IDEA và `00-intake.md` (lời hứa, phần đã khóa, CẤM).
2. **Đọc toàn bộ đầu ra trước khi đọc nhãn.** Ở kiểm thiết kế: phần cụm, chuỗi lượt, bảng tập; ở QC kịch bản: từng file tập từ đầu đến cuối. Chỉ sau đó mới đọc các mục tự khai của người viết (mục `## DNA`, bảng cam kết, `Directory deviations`) và đối chiếu từng nhãn với nội dung. Nhãn không chứng minh chức năng mà nội dung chưa thực hiện.
3. **Trước khi chấm, viết `## Bản đồ lời hứa`** (vài dòng, từ IDEA, DNA đã đọc và nội dung, chưa dựa vào nhãn của người viết): (a) lời hứa cảm xúc chính, bằng lời IDEA; (b) các cơ chế **bắt buộc** của DNA áp vào truyện này; (c) các cơ chế **tùy chọn** của DNA mà truyện thực sự chọn dùng; (d) các **lựa chọn sáng tạo riêng** của IDEA và của người viết trong phần IDEA để mở; (e) truyện định tạo ra hiệu quả đó bằng chuỗi nào (cụm/tập); (f) khi lượt chạy có nhiều DNA hoặc IDEA có động cơ của DNA khác: bảng vai trò của chính người kiểm `| DNA | Vai trò | Căn cứ (IDEA + phép thử, mã mục) | So với 00-intake.md |`, lập từ IDEA trước khi đọc bảng của người viết và thiết kế, theo định nghĩa ở `WORKFLOW.md` §1b (thể loại chưa có DNA cũng có một dòng). Mục (b)(c) liệt kê theo từng DNA và vai trò. Ranh giới bắt buộc / tùy chọn / lựa chọn riêng lấy đúng theo phân tầng của DNA (mục A của `ADAPTER.md` trỏ tới). Sau đó chấm theo bản đồ này: không đòi một cơ chế tùy chọn mà truyện không chọn, không bỏ qua cơ chế bắt buộc, không áp công thức của một truyện khác.
3b. **Sau bản đồ, lập `## Sổ tổn thất và mong chờ`** từ chính đầu ra đang kiểm: ở thiết kế là các sự kiện thiết kế đã định, ở kịch bản là cảnh đã viết. Không lập từ sổ, bảng hay nhãn của người viết.

   | Khoản | Ai / nhóm | Gieo ở | Mất gì / được hứa gì | Trả ở | Trả thế nào trên màn hình | Mức trả | Mã |
   |---|---|---|---|---|---|---|---|

   - Mỗi tổn thất hay lời hứa mà người xem có lý do chờ được trả là một dòng: tổn thất của một người có tên; một nhóm được gọi tên hoặc đếm số; lời hứa, lời đe dọa hay câu hỏi được nói ra; vật hay bí mật được dựng để dùng về sau.
   - **Một nhóm là một dòng.** Nhóm được tính là đã trả khi người xem thấy hoặc nghe rõ số phận chung của nhóm (một hình ảnh, một danh sách, một người đại diện…). Không đòi trả riêng từng người trong nhóm, không đòi cảnh riêng cho nhân vật phụ. Nhưng một nhóm đã được gieo thì không được biến mất: không có dòng trả thì là `bỏ quên`.
   - `Mức trả`: `trả` / `một phần` / `bỏ quên`. Dòng `trả` hoặc `một phần` ghi `Trả ở`. Dòng `một phần` hoặc `bỏ quên` ghi `Mã` của một dòng trong bảng phát hiện. Ghi `phải sửa` khi khoản đó thuộc lời hứa IDEA hoặc cơ chế bắt buộc của DNA, hoặc khi một chờ đợi đã gieo rõ bị bỏ lơ. Ghi `lựa chọn sáng tạo` khi khoản được cố ý để ngỏ, kèm phần trả còn thiếu và lý do nó vẫn hợp lời hứa.
   - DNA có thể thêm cột riêng cho sổ này (mục F của `ADAPTER.md`). Khi đó sổ thay luôn bảng tương ứng của DNA; không lập hai bảng.
4. **Viết ngay `## Khoảnh khắc yếu và mạnh`**: bảng 3 khoảnh khắc yếu nhất (chỗ một người xem bình thường dễ bỏ xem nhất), rồi 3 khoảnh khắc mạnh nhất, mỗi cái kèm tập/cảnh.

   | Khoảnh khắc yếu | Chức năng trong truyện | Người xem đang chờ gì | Cảnh giữ mong chờ bằng gì | Sau cảnh đổi gì | Mã |
   |---|---|---|---|---|---|

   - **Chức năng không phải lực hút.** Cột 2 ghi cảnh làm gì cho cốt truyện: gieo, chuẩn bị cú lật, chuyển cảnh. Cột 3–5 ghi người xem trải qua gì ngay tại cảnh, bằng điều có trên màn hình (ở thiết kế: trong sự kiện đã thiết kế). Câu "cảnh cần cho cú lật sau" chỉ chứng minh chức năng, không chứng minh lực hút, nên không được dùng ở cột 4.
   - Có nhiều cách giữ mong chờ: sức ép tăng, một lựa chọn khó, bí mật sắp lộ, quan hệ đổi, đếm ngược, sự gần gũi, đối đầu… Không đòi mọi cảnh chuẩn bị hay cảnh tình cảm phải có đối đầu trực tiếp hoặc có lực cản trên màn hình.
   - Mỗi dòng có `Mã` trong bảng phát hiện. Chỉ ghi `lựa chọn sáng tạo` khi cột 3–5 trả lời được cụ thể. Nếu cột 4 trống hoặc chỉ nhắc lại chức năng, ghi `phải sửa` (`Hụt: G1`). Cách sửa là **đổi cách giao, giữ chức năng**; chỉ cắt cảnh khi chức năng của nó đã có ở chỗ khác.
5. Phân biệt ba loại căn cứ: quan sát trong văn bản; nhận định biên tập; phản hồi người dùng. Chưa có video thì không kết luận về **biểu hiện** diễn xuất (nét mặt, giọng, nhịp), dựng hay sức hút bản render. **Ý nghĩa** diễn xuất (nhân vật muốn gì, che gì, vì sao đổi, quyền lực về tay ai, trạng thái mang sang cảnh sau) là việc của văn bản: kết luận được và phải kết luận ở QC kịch bản (G2, G6, G8, §1c); không giao nó cho video.

**Chấm tác dụng, không chấm sự có mặt.** Một cơ chế DNA hay một cam kết IDEA chỉ được coi là thực hiện khi cảnh tạo ra đúng hiệu quả nó nhắm tới trên người xem (sức ép chạm tới nhân vật, lượt đối đầu đổi thế, kết quả đọc được, cảm giác IDEA hứa thật sự xảy ra). Có cảnh mang tên cơ chế nhưng hiệu quả yếu ở cụm quyết định thì ghi `một phần` kèm cảnh yếu nhất, không ghi `đủ`.

**Bằng chứng phải có nguồn trên màn hình.** Câu thoại hay hành động được dùng làm bằng chứng (kể cả ở `## Keep`) mà nhắc tới một vật, chữ ký, con số, giờ, lời nói hay việc đã xảy ra trước đó: ghi tập/cảnh nơi điều đó xuất hiện trên màn hình (`nguồn: Ep9 sc2`). Không tìm thấy nguồn thì đó là một phát hiện (nhân vật biết hoặc nói điều chưa xảy ra trên màn hình), không phải điểm mạnh. Thiết kế không thay được nguồn trên màn hình.

## 1. Các tiêu chí

Mỗi tiêu chí: nhận xét có bằng chứng (tập/cảnh + hành động hoặc câu thoại), mức `mạnh / được / yếu / hỏng`, và chỗ yếu nhất. Chỗ yếu nhất (ở đây và ở mọi bảng điểm của lớp 2) là một phát hiện: ghi mã của nó trong bảng phát hiện, là lỗi hay lý do không phải lỗi (`STATUS_AND_GATES.md` §2). Không cộng thành tổng.

**G1. Lời hứa và lực hút.** Người xem muốn gì, chờ gì, vì ai? Có cảnh làm mong muốn đó mạnh lên, hay chỉ logline nói nó tồn tại? Mỗi đoạn dài (nhất là đoạn nhân vật trung tâm yếu thế) có gì giữ người xem: đối đầu, sức ép tăng, mong chờ, lựa chọn, quan hệ đổi? Đoạn nào chỉ lặp một kiểu mất mát mà không gì thay đổi?

**G2. Nhân vật, động cơ, lựa chọn.** Muốn gì, sợ mất gì, dựa vào đâu — có thấy qua lựa chọn thực tế không? Hồ sơ hay mà cảnh không dùng thì không tính. Nhân vật trung tâm có thể nhẫn nhịn hay ít lời, nhưng phải hiểu vì sao chưa hành động, đã thử gì, bị chặn ở đâu. Tại bước ngoặt mà truyện (hoặc IDEA) đòi họ hành động, họ có hành động không? Chỉ đứng xem ở đúng chỗ đó là lỗi `phải sửa`; im lặng có chức năng ở một tập đơn lẻ không tự là lỗi. Ở các cú đảo chiều, câu này trả lời bằng phép kiểm 1 của §1b. Giọng nói của các nhân vật chính có phân biệt được khi che tên không? **Phản ứng theo tính cách:** ở các cảnh nhiều người cùng phản ứng với một tác nhân, mỗi người phản ứng có hợp động cơ, mục tiêu và chiến thuật trong hồ sơ của chính họ không, hay phản ứng chỉ là của tình huống? Hai người được phép cùng một cảm xúc hay biểu hiện khi tình huống đòi; luật phản ứng nhóm của DNA thể loại giữ nguyên. Lỗi là khi phản ứng trái hồ sơ không có nguyên nhân, hoặc khi những người có động cơ khác nhau làm và nói như một người đến mức người xem không còn biết ai muốn gì. Không đòi tạo khác biệt bề mặt để vượt QC.

**G3. Cụm và lượt.** Với các cuộc đối đầu có sức ép thực sự (chuỗi có thể trải qua nhiều cảnh), ưu tiên chỗ chuỗi mỏng nhất và cao trào, không chỉ các cụm đã mạnh; dựng lại chuỗi bằng hành động đã viết: ai muốn ép điều gì → chống trả → ai/điều gì tiếp sức hoặc phản công → mất mát/chuyển thế mới → người xem chờ gì. Một lượt có giá trị khi đổi quyền lực, liên minh, lựa chọn, cái giá, mức lộ mặt hoặc mong chờ. Lực cản có còn khả năng gây khó sau khi bị chống không, hay thua liên tục và dễ dàng, hay chịu thua/rút đi sau một câu mà thế không đổi? Lời đáp ngắn hay sự im lặng của nhân vật trung tâm có tạo tác dụng (chặn đòn, đổi thế, nâng cái giá, hoặc tác dụng cảm xúc rõ) không? Ít lời không có nghĩa là ít chống trả. Nhiều địa điểm hay biến cố không thay cho chiều sâu một cụm.

**G4. Nhân quả, thông tin, twist.** Cụm sau có mọc ra từ kết quả cụm trước không? Mỗi cú thắng/lật dựa trên điều đã được thiết lập đủ để hiểu không? Gợi ý có được gieo trước twist không, lật lại có công bằng không? Có thông tin, vật, quy tắc, lời hứa nào được dựng rồi bỏ quên không (sổ ở §0 bước 3b)? Con số và quy tắc quyết định kết quả có tự mâu thuẫn không? Có lặp cùng cách thắng và cùng người phán mà điều kiện không đổi không? Nhân vật trung tâm nắm một bằng chứng hay nguồn lực từ sớm mà dùng muộn: ở mỗi lần thua lớn trước lúc dùng, màn hình (ở thiết kế: thiết kế) có cho lý do họ chưa dùng nó không?
**Phép người xem hoài nghi.** Với mỗi kết quả quyết định (thắng, lật, sống sót, thoát, được cứu, bị lộ, bên kia thất bại), đặt câu hỏi của một người xem khó tính: vì sao được như vậy, và vì sao bên kia (hay hoàn cảnh) không làm khác đi? Câu trả lời phải là một nguyên nhân đã có trên màn hình (ở thiết kế: trong sự kiện thiết kế) **từ trước khi nguy cơ hay tình thế đó xuất hiện**: một hành động, một vật, một quy luật, một thông tin đã gieo. Một phương tiện (vật, đường đi, kỹ năng, đồng minh, năng lực) lần đầu xuất hiện đúng lúc nó giải quyết kết quả là chưa gieo, kể cả khi hợp tiền đề hay hợp nghề của nhân vật. "Có thể xảy ra", "đời thường cũng vậy" không thay cho điều đã gieo; lời giải thích của người viết (`## DNA`, Map, `Deviations`, thiết kế khi kiểm kịch bản) không thay cho màn hình. Năng lực hay quy luật quyết định kết quả: có trong `mechanics.md` là `hidden` và có gợi ý gieo trước → twist hay năng lực lộ bất ngờ hợp lệ, không phải lỗi; không có trong hồ sơ, hay không có gợi ý nào trước lúc dùng → `phải sửa` (§3 điều kiện 1). Lỗ hổng chạm nguyên nhân của một kết quả quyết định không được ghi `lựa chọn sáng tạo`.

**G5. Nhịp tập và toàn truyện.** Mỗi tập mở tiếp nối mong chờ, giữa có thay đổi, cuối trả một phần hoặc tạo câu hỏi rõ. Không áp giây cố định; tập nghỉ phải làm quan hệ, lựa chọn hoặc mong chờ thay đổi. Đạo cụ hay ánh mắt cuối cảnh không tự là móc. Tập cuối có trả kết quả và dư âm không, hay chỉ tuyên bố?

**G6. Thể hiện bằng hình và tiếng.** Ở các điểm đổi trạng thái: hành động quan sát được (ai làm gì với ai/đồ vật/không gian); mục đích trong đối đầu; phản ứng có đối tượng và hậu quả; kết quả đọc được trên màn ảnh. **Phép bỏ văn giải thích:** tạm bỏ câu nội tâm, ẩn dụ, lời bình ("cô hiểu ra", "hắn cảm thấy mất thế"); phần còn nhìn/nghe được có giữ thông tin cảm xúc quyết định không? Nếu toàn phim chỉ "nói nhẹ, nhìn xuống, im, đáp sắc", ghi nguy cơ phẳng. **Tác nhân của thay đổi:** mỗi lần cảm xúc, mục tiêu hay chiến thuật của một nhân vật đổi trong cảnh, có tác nhân trên trang (một câu, một hành động, một thông tin) không? Đổi không có tác nhân → phát hiện. Ghi chú trong ngoặc kiểu `(quietly)`, `(low)` mô tả biểu hiện, không chứng minh ý nghĩa.

**G7. Thoại.** Mỗi câu làm ít nhất một việc: đặt/nâng cái giá, đổi thế, phán, lộ nhân vật. Câu chỉ giải thích, câu nhãn ("I'm doing this because…") đọc như điền hồ sơ, thoại thủ tục/thuật ngữ quyết định thắng thua thay cho hành vi của người: ghi lại. Tiếng Anh Mỹ tự nhiên.

**G8. Liên tục, logic, thời lượng.** Tên, tuổi, ngày, số tiền, ai biết gì lúc nào, trạng thái đạo cụ: lần theo từng vật, bằng chứng, tài sản mà `Facts to preserve` ghi (ai giữ, ở đâu, đơn vị đếm) qua mọi tập nó xuất hiện; có `mechanics.md` thì lần theo **mọi** mục của nó, không lấy mẫu: từng quy luật, con số (kèm đơn vị), năng lực, hình dạng ("Stable signature") và dòng `State`, đối chiếu với từng lần nó xuất hiện trên trang và với mọi việc trên trang mà nó ràng buộc dù không được nhắc tên, kể cả trong hồi tưởng (ai đi lại, sống sót, liên lạc, có mặt ở đâu, lúc nào trong điều kiện quy luật giới hạn) (dùng trước khi gieo, lộ sớm hơn tập đã định, trạng thái nhảy không nguyên nhân, con số hay đơn vị khác hồ sơ, làm được điều quy luật nói không làm được, hay có sẵn khả năng mà không dùng ở lúc cần mà màn hình không cho lý do). Ghi gọn trong G8 một bảng `| Mục mechanics.md | Tập đã đối chiếu | Khớp / lệch (trích) |`, mỗi mục một dòng; cột giữa liệt kê mọi tập có cảnh mà mục đó chi phối (kể cả hồi tưởng), không chỉ các tập mà thiết kế gắn mục đó. Lệch với hồ sơ là `phải sửa` dù nhỏ, vì hồ sơ là nguồn duy nhất cho các bước sau; sai trạng thái của một vật dùng để thắng hay lật là lỗi nguyên nhân thắng–thua. Ưu tiên dễ hiểu với khán giả mục tiêu (phần lớn người trẻ); chấp nhận cường điệu nội tại và giản lược thủ tục; chỉ đòi sửa logic khi nó làm khó hiểu lựa chọn, cái giá hoặc nguyên nhân của một kết quả quyết định (phép người xem hoài nghi ở G4); sửa bằng hành động trước, không thêm cơ chế tài chính/pháp lý/kỹ thuật để vá. **Liên tục trạng thái qua ranh giới cảnh:** trạng thái cần duy trì của một nhân vật hay một quan hệ (tâm lý có ý nghĩa, quan hệ, mục tiêu hay quyết định đang giữ, quyền lực trong quan hệ, điều nhân vật đã biết) có được giữ ở lần xuất hiện sau của chính họ không, kể cả qua tập và ở cảnh không có Performance Map? Thay đổi có nguyên nhân, sự kiện hay khoảng chuyển hợp lý thì không phải lỗi. Không so quyền lực của hai cảnh khác nhân vật, khác quan hệ hay khác tình huống. Thời lượng: dùng số của `tools/estimate_runtime.py` (giả định, chưa đo video); nhãn phút không chứng minh thời lượng.

## 1b. Cú đảo chiều: hai phép kiểm độc lập

Viết `## Cú đảo chiều`. Mỗi cú đảo chiều quyết định là một dòng: cú lật của từng cụm quyết định, khoản trả trung tâm và cao trào. Thường có 2–5 dòng.

| Cú đảo chiều | Bản lề IDEA giao cho ai | Nhân vật trung tâm làm gì ở bản lề | Vai trò nhân quả | Thế đổi do | Bên mất thế: chống đỡ → mất thế → mất gì → hậu quả | Tác dụng đảo chiều | Mã |
|---|---|---|---|---|---|---|---|

- **Phép kiểm 1, vai trò nhân quả** (G2, so với lời hứa IDEA). Hỏi: hành động hoặc lựa chọn của nhân vật trung tâm có phải là nguyên nhân của thế đổi không?
  - `đạt`: đúng là như vậy; hoặc IDEA giao bản lề cho người khác và màn hình làm đúng như IDEA.
  - `một phần`: nhân vật trung tâm có mặt, nhưng nguyên nhân chính là người khác hoặc một thủ tục mà IDEA không giao.
  - `hụt`: nhân vật trung tâm vắng mặt hoặc chỉ đứng xem ở bản lề IDEA giao cho họ.
- **Phép kiểm 2, tác dụng đảo chiều** (G3, G6, theo tác dụng mà DNA khai cho cơ chế đó). Hỏi: người xem có thấy bên mất thế chống đỡ, mất thế, mất một thứ cụ thể, và hậu quả của nó không? Có đủ chỗ để người xem hưởng khoảnh khắc đó không? Ghi `đạt` / `một phần` / `hụt`.
- **Hai phép kết luận riêng.** Phép này đạt không bù cho phép kia. Mỗi phép không `đạt` ghi `Mã` của một dòng trong bảng phát hiện.
- **Không cấm** thắng bằng quyền lực, thủ tục, văn bản hay đồng minh. Cột `Thế đổi do` ghi rõ thế đổi đến từ hành vi của người, hay từ văn bản, thủ tục, tuyên bố, đồng minh.
  - Khi phần lớn thế đổi đến từ văn bản, thủ tục, tuyên bố hay đồng minh, phép 2 chỉ `đạt` khi người xem thấy bên mất thế phản ứng và mất một thứ cụ thể.
  - Trong trường hợp đó, phép 1 chỉ `đạt` khi nhân vật trung tâm giữ hành động hoặc lựa chọn bản lề ở đúng đoạn ấy, hoặc khi IDEA giao bản lề cho người khác.
- **Nguồn của thế đổi.** Ở QC kịch bản, ô `Thế đổi do` trích câu hoặc hình nêu nguyên nhân thế đổi, kèm `nguồn: EpN` (quy tắc nguồn ở §0; `tools/gate.py` kiểm có `nguồn:`). Nguyên nhân chỉ có trong thiết kế mà không có trên màn hình, hoặc mâu thuẫn với một con số hay quy tắc đã nói, là một phát hiện `Hụt: G4` có mã ở cột `Mã`. Ở kiểm thiết kế ghi cụm/lượt.
- **Không dùng con số làm ngưỡng.** Số lượt thoại, số từ, số lần thế đổi hay một tỷ lệ chỉ được dùng làm bằng chứng mô tả. Một lượt giằng co thật mà đổi được thế là đủ.
- Truyện không có bên đối lập là người: bên mất thế là lực cản mà DNA định nghĩa.

## 1c. Đối chiếu Performance Map (chỉ QC kịch bản, lượt chạy có Map)

Spec: `workflow/PERFORMANCE_MAP.md`. Map là lời tự khai của người viết: đọc **sau** khi đã chấm tập (như `## DNA` và bảng cam kết), chỉ để **thêm** hoặc **nâng** phát hiện, không hạ mức điều đã thấy trên trang. `tools/perfmap.py lint` đã chặn lỗi cấu trúc chắc chắn; `tools/perfmap.py report` (runner dán sẵn) chỉ đưa gợi ý. **Đúng schema không có nghĩa là đạt.**

Viết `## Đối chiếu Performance Map` (cổng kịch bản đóng khi không báo cáo QC kịch bản nào có mục này), gồm:

1. Một câu: Map có giúp hiểu đúng các cảnh khó không, và chỗ yếu nhất.
2. Các điểm dưới đây, mỗi điểm ghi `không thấy` hoặc nêu cảnh + mã R# trong bảng phát hiện:
   - **Kịch bản tự đủ nghĩa (kiểm trước tiên):** cảnh nào chỉ hiểu được nhờ Map (thiếu hành động, tác nhân, thông tin, quan hệ nhân quả trên trang)? Đó là lỗi **kịch bản** (G6/G4), sửa ở tập; ghi vào Map không làm cảnh đạt. Với bí mật có chủ đích: Map ghi điều nhân vật biết; trang chỉ cho người xem điều họ được biết lúc đó.
   - Cảm xúc hay chiến thuật đổi mà không có tác nhân (trên trang hoặc ở beat).
   - Phản ứng không hợp hồ sơ, hoặc nhiều nhân vật phản ứng như một người dù động cơ khác (G2; không đòi khác biệt giả).
   - Lời thoại có ý ngầm quan trọng mà Map không ghi, ở cảnh dễ diễn sai.
   - Beat không có căn cứ: `Basis` không đỡ `Meaning`, hoặc beat chỉ dựa vào `[inferred]`/`[creative]` mà trái hồ sơ, thiết kế hay cảnh (động cơ tự bịa). Chi tiết sáng tạo hợp lý trong phạm vi viết không phải lỗi chỉ vì IDEA không ghi sẵn.
   - Cảnh quan trọng thiếu Map hoặc thiếu `EXIT` cần thiết; một miễn (`No map:`) che một cảnh thuộc các trường hợp của spec §2.
   - Liên tục (G8): dùng bảng đối chiếu của `report`; mỗi `EXIT` được giữ, đổi có nguyên nhân, hay có `ENTRY` — kể cả ở cảnh không có Map.
   - Map quá dài, phân tích từng câu thoại, hay chép hồ sơ (ngưỡng ở spec §7 là mềm: cảnh cao trào được vượt khi cần).
   - Chỉ dẫn lấn sang nét mặt, giọng nói, nhịp thở, góc máy hay vi biểu cảm. Từ trong danh sách gợi ý của `report` chỉ là ứng viên; phán theo ngữ cảnh.
   - `[OWNER?]`: ảnh hưởng đáng kể tới câu chuyện (thiết kế đã khóa, twist, động cơ cốt lõi, logic toàn phim) → `cần xác minh`; chi tiết sáng tạo thông thường → không phải lỗi.

Phân loại theo `STATUS_AND_GATES.md`: lỗi làm người diễn hay người xem hiểu sai một cảnh quyết định, động cơ tự bịa trái nguồn, cảnh chỉ đủ nghĩa nhờ Map, chỉ dẫn biểu hiện/quay phim → `phải sửa`; Map dài hơn cần nhưng đúng → ghi nhận, không phải lỗi. Mục này không mở thang điểm mới.

## 2. Ở cấp thiết kế (bước 3)

Thiết kế (IDEA + `01-story-design.md` + `characters.md` + `02-episode-plan.md` đủ tập) là đủ dữ liệu để chấm ở cấp thiết kế; chưa có kịch bản không phải lý do ghi "Chưa đủ dữ liệu". Không chấm câu thoại hoàn chỉnh, diễn xuất, camera. Nhưng thiết kế phải cung cấp đủ hành động, mục đích đối đầu, lượt phản công, chuyển thế và hậu quả ở các cụm quyết định (cùng người chứng kiến khi DNA hoặc lời hứa IDEA cần); thiếu thì vẫn là lỗi ở cấp thiết kế. Thêm: ngân sách thời lượng có thực tế không (cụm quyết định có đủ chỗ đi hết các lượt không, hay mỗi người chỉ còn một câu)?

**Cơ chế đặc biệt** (khi thiết kế ghi `Special mechanism: yes`, hoặc truyện thực ra dựa vào một cơ chế mà ghi `no`): hồ sơ `mechanics.md` có thiết kế, không chỉ lưu? Bản đồ khai thác có khai thác tiền đề tới mức lời hứa cần (kỳ vọng được đặt rồi trả, phần thưởng thấy được, lần sau sâu hơn hay khác lần trước, một lần dùng đổi nhiều thứ), hay để cơ chế bị quên những quãng dài, lặp một kiểu giải tỏa? Mỗi giới hạn, chi phí, điểm yếu có chức năng kể chuyện, hay chỉ làm yếu nhân vật? Điều `hidden` có gợi ý gieo trước tập lộ; cụm quyết định không thắng nhờ phần `open`? Mỗi `X#` là một dòng của `## Sổ tổn thất và mong chờ` (loại "vật hay bí mật được dựng để dùng về sau"), không lập bảng riêng. Không đòi giao diện, cấp độ, biến hình hay nâng cấp mà truyện không chọn.

Trả lời riêng hai câu: (a) thiết kế có thực hiện lời hứa không; (b) đã đủ dữ liệu để viết tập chưa (có / thiếu gì). Storyboard và video: "chưa áp dụng".

## 3. Điều kiện chặn lớp 1

Không duyệt (kể cả khi mọi tiêu chí khác tốt) nếu có:
1. Cú thắng hoặc cú lật quyết định dựa trên mâu thuẫn, hoặc trên quyền lực/bằng chứng/năng lực chưa được thiết lập đủ để hiểu.
2. Chuỗi trọng tâm chỉ cung cấp thông tin hoặc gắn nhãn cảm xúc, thiếu giằng co, sức ép tăng hoặc lực hút thay thế; lực cản thua liên tục và dễ dàng khiến lời hứa không thực hiện.
3. Thiếu bản đầy đủ, hoặc bỏ mất nhân vật/chi tiết quyết định.
4. (Chỉ ở QC kịch bản) Các cảnh quyết định chỉ tồn tại dưới dạng giải thích nội tâm, thiếu hành động/đối đáp/phản ứng để truyền cảm xúc → không đủ dữ liệu chuyển sang storyboard.

Ghi `BLOCKING` chỉ khi đúng một trong các điều kiện này hoặc điều kiện chặn của lớp 2, không mở rộng.

## 4. Kết luận

- Nội dung: **Đạt / Sửa cục bộ / Sửa cấu trúc / Chưa đủ dữ liệu**, có lý do. Kết luận chung của báo cáo là kết luận chặt hơn giữa lớp 1 và lớp 2.
- Ở QC kịch bản thêm một dòng: **Đủ dữ liệu chuyển sang storyboard / Thiếu dữ liệu ở cảnh …** (chỉ dựa vào hành động, đối đáp, phản ứng đã viết).
- Cam kết IDEA: bảng `| ID | Cam kết | Tập | Chủ thể | Hành động nhìn thấy | Trạng thái | Ghi chú |`, người kiểm lập từ IDEA và nội dung **trước khi** đọc bảng cam kết của người viết, rồi đối chiếu; cột `ID` ghi mã C# tương ứng. Trạng thái: `kept / merged / reassigned / reframed / dropped`, cộng `partial` và `missing` (chỉ người kiểm dùng). Ô `Cam kết` trích nguyên động từ và chủ thể của IDEA (ví dụ "được chính những người có liên quan xác nhận"); ô `Hành động nhìn thấy` ghi ai làm gì trên màn hình, ở tập nào. `kept` chỉ khi hành động trên màn hình có đúng động từ và chủ thể đó, đủ phần. Chấp nhận một tương đương (chủ thể khác, cách khác) thì ô `Ghi chú` mở đầu bằng `thay thế:` và nêu IDEA đòi gì, màn hình có gì, vì sao hiệu quả cảm xúc IDEA muốn vẫn giữ; không nêu được thì là `partial`. Thiếu một phần là `partial`. `missing`, `partial`, hoặc đổi trạng thái mà không có lý do → một dòng `phải sửa`.
- Bảng phát hiện và khối Gate: theo `STATUS_AND_GATES.md`.

## 5. QC không làm nghèo sáng tạo

QC có nhiệm vụ làm kịch bản thực hiện lời hứa cảm xúc hiệu quả hơn, không làm nó an toàn hơn.

1. **Thước đo là lời hứa IDEA và DNA đã chọn.** Không dùng chuẩn văn học hiện thực, phép lịch sự, tính hợp lý đời thường hay cân bằng đạo đức để thay cho cơ chế cảm xúc mà DNA quy định.
2. **Cường điệu có cơ sở nội tại không phải lỗi**: tình huống ngang ngược cực đoan, nhân vật đối lập độc ác, đấu khẩu gay gắt, quyền lực phóng đại, hậu quả nặng. Chỉ đòi sửa logic khi nó làm người xem khó hiểu động cơ, tổn thất, lựa chọn hoặc nguyên nhân của một kết quả quyết định (G4, G8). Cường điệu là mức độ, không phải nguyên nhân: kết quả quyết định vẫn cần nguyên nhân đã gieo.
3. **Không đề xuất làm mềm khi không có căn cứ**, trừ khi chính DNA hoặc lời hứa IDEA đòi điều đó (ví dụ DNA tự đặt giới hạn mức hậu quả, hoặc IDEA hứa một cuộc hòa giải): giảm độ gắt của lời công kích cho nhân vật lịch sự hơn; làm nhân vật đối lập đáng thông cảm hơn; cho nhân vật trung tâm tha thứ để có kết nhân văn; thay đối đầu trực diện bằng giải thích hoặc thủ tục; chuyển hành động hay câu then chốt của nhân vật trung tâm sang người khác để vá lỗi logic; giảm hậu quả chỉ vì thấy quá nặng; bỏ tình huống phóng đại chỉ vì hiếm gặp ngoài đời.
4. **Mỗi `phải sửa` trả lời bốn câu**, trong các ô sẵn có của bảng phát hiện, không thêm biểu mẫu: lỗi nằm ở đâu (cảnh, câu, hành động); vì sao nó làm giảm trải nghiệm — ghi `Hụt: <cơ chế DNA (số mục) / cam kết IDEA (C#) / lời hứa / tiêu chí G#>` ở ô *Phát hiện*; thay đổi tối thiểu nào sửa được; và ghi `Tác dụng phụ: <không làm yếu … / có thể làm yếu … → cách giữ>` ở ô *Xử lý* (sức ép, đối đầu, nhân vật, hậu quả/kết quả). Bản sửa không tốt hơn chỉ vì hợp lý hơn hoặc dễ vượt QC hơn.
   - **Sửa logic** (mục có `Hụt: G4` hoặc `Hụt: G8`) đề xuất theo thứ tự sau:
     (a) một hành động hay câu đối đáp làm nguyên nhân hiện ra trên màn hình;
     (b) bớt, gộp hoặc đơn giản hóa một quy tắc hay cơ chế đang có;
     (c) chỉ khi (a) và (b) không đủ để người xem hiểu nguyên nhân thắng–thua mới thêm quy tắc, thủ tục hay lời giải thích.
   - Ô *Xử lý* ghi `Hướng sửa: hành động | đối đáp | bớt quy tắc | thêm quy tắc vì <lý do (a), (b) không đủ>`. `Tác dụng phụ:` nêu bản sửa thêm hoặc bớt bao nhiêu quy tắc, thủ tục hay lời giải thích.
   - Không vá logic bằng thủ tục mới khi một hành động làm được việc đó.
5. **Tình tiết mạnh, cực đoan hoặc quen thuộc mà vẫn thực hiện lời hứa** là `lựa chọn sáng tạo` hợp lệ; ghi lý do. Không tạo vòng sửa vì người kiểm thích phong cách khác.
6. **QC không viết lại DNA.** Không thêm, bớt, giản lược hay làm nhẹ cơ chế DNA đã duyệt; không nâng cơ chế tùy chọn thành bắt buộc, không hạ cơ chế bắt buộc thành tùy chọn. Thấy DNA có vấn đề thì ghi cho chủ dự án, không tự chấm theo bản DNA mình muốn.
7. **Kiểm làm mềm khi kiểm lại** (`STATUS_AND_GATES.md` §4): bản sửa làm giảm sức ép, đối đầu, cơ hội chống trả hay sức nặng của kết quả mà không giải quyết được lỗi lớn hơn thì chính bản sửa là một lỗi mới.
