# Bước 5 — Viết tập (theo lô ≤ 5 tập)

**Chỉ chạy khi cổng thiết kế mở** (`python -B -I tools/gate.py check <run> --gate design`), hoặc chỉ đóng vì những dòng `02-episode-plan.md` mà các lô trước đã đổi theo `Deviations` (mã 2): người kiểm ở bước 7 đánh giá các đoạn đó (`STATUS_AND_GATES.md` §6).

**Đọc cho mỗi lô** (chế độ tự động: runner nạp sẵn): `input.md`, `00-intake.md`, `01-story-design.md`, `characters.md`, `mechanics.md` (nếu có), `02-episode-plan.md`; **toàn bộ các tập đã viết** (từ file, không từ trí nhớ); các mục `kiểm ở bước sau` của kiểm thiết kế (`python -B -I tools/gate.py carry <run>`) và nhận xét của người kiểm thiết kế (`gate.py notes <run>`); `runtime.md` nếu đã có; `workflow/RETENTION.md`; phần của DNA chính cho bước viết (`tools/dna.py stage-files <run> write`; không có DNA chính thì không có file nào). Không đọc chuẩn QC.

## Bạn giữ gì, bạn tự do ở đâu

`## STORY BLUEPRINT` cho biết phim này là phim gì. Giữ nó và làm nó sống; không viết để chứng minh từng trường. Retention và phần DNA cho biết người xem cần nhận được gì, không cho biết phải viết cảnh nào. Mỗi dòng `Added promise` / `Contribution` trong Blueprint phải làm một việc khác đi ngay trên trang, vì bạn không đọc DNA đó.

Nhận xét của người kiểm thiết kế chỉ là thông tin: những chỗ người xem có thể chùng, lẫn hay đoán trước. Dùng điều nào giúp cảnh hay hơn; không phải sửa theo, không trả lời từng mã, không khai.

- **Của bạn, không phải xin hay khai:** cảnh nào, ở đâu, ai nói gì, làm gì, đạo cụ, sự hài hước, khoảng lặng, thứ tự bên trong một cụm, cách mỗi người phản ứng, hình ảnh của khoản trả. Câu thoại ghi trong thiết kế là gợi ý, trừ câu IDEA khóa: có câu sống hơn thì dùng câu sống hơn.
- **Đổi được, có khai:** nguyên nhân hay kết quả của một lượt, ai biết gì lúc nào, gộp hay tách cụm, một hình ảnh thiết kế đã hứa, khi cách mới mạnh hơn và phần sau vẫn đứng. Ghi một dòng `Deviations` và sửa dòng tương ứng của `02-episode-plan.md`. Đặt cạnh các tập trước: điều vừa đổi không được làm hai tập vênh nhau.
- **Không tự đổi:** điều gì sinh ra chuyện, các bước ngoặt lớn, ai làm nên cao trào và bằng hành động gì, vì sao thắng, loại khoản trả, kết cục của mỗi người, điều IDEA khóa. Không sửa khối Blueprint. Thấy cách hơn hẳn: viết theo bản đã duyệt và ghi `Deviations: BLUEPRINT — <điều gì> → <đề xuất, một câu>` để chủ dự án xem; khai không phải là được duyệt. Blueprint mâu thuẫn tới mức không viết tiếp được: dừng và báo.

## Viết

- **Diễn trọn lúc tình thế đổi, ở đúng cường độ của nó.** Mỗi cảnh làm một điều khác đi: thế lực, hiểu biết, sự gần gũi, một lựa chọn, một cái giá, một niềm vui vừa có. Tác động phải chạm tới nhân vật trước khi họ đáp; phản ứng này kéo theo phản ứng kia; điều đổi thấy được hoặc nghe được, bằng một việc làm hay bằng chính lời đáp, và hậu quả tới được người xem. Cảnh không đối đầu không phải là cảnh nhẹ: khát khao, nỗi sợ, tiếng cười hay sự gần gũi cũng phải đi tới cùng.
- **Khi là đối đầu, viết hết các lượt** (chuỗi có thể trải qua nhiều cảnh): bên bị chống ép lại, đổi cách, hoặc mất một thứ nhìn thấy được; không rút đi sau một câu mà thế không đổi. Không dựng thêm người để chống ở cảnh mà truyện không cần.
- Người xem sống cảnh ấy qua người mà cảnh đứng về phía họ. Cho thấy điều vừa xảy ra trúng chỗ nào của người đó, và vì sao họ chọn im, đáp trả, nói dối, ôm lấy hay bỏ đi; chịu đựng mà không ai hiểu vì sao thì thành đứng ngoài cảnh của chính mình. Người đang lép vế hay nhẫn nhịn vẫn là người đang chọn: sớm trong đoạn ấy, một việc trên màn hình cho thấy họ để ý, giữ, làm được hay không nhường điều gì. Không cần phản đòn, không cần nói ra ý đồ, không để lộ điều phim đang giấu.
- Ai có mặt thì góp phần của riêng họ vào cảnh (hồ sơ ghi họ muốn gì), không chỉ làm nền tiếng ồn.
- **Đây là kịch bản để quay, không phải truyện kể.** Hành động viết thành điều quay được: ai làm gì, để được gì, kết quả nhìn thấy ra sao; việc này gây ra việc kia ngay trước mắt người xem. Một hành động quan trọng thì diễn ra, không được tóm bằng lời dẫn hay một đoạn tả dài. Lời nói thường giữ nhịp (`RETENTION.md`), nhưng không có tỷ lệ thoại phải đạt, không cảnh nào bắt buộc có giọng nội tâm. Mỗi điều người xem cần tới bằng kênh truyền tốt nhất cho **người xem lần đầu** (`WORKFLOW.md` §4): hình, việc làm, thoại, giọng nội tâm, âm thanh, chữ. Cảnh có người để nói: ưu tiên để điều nhân vật nhận ra hay quyết định thành lời nói và việc làm với người đó; giọng nội tâm hay lời dẫn cho người xem điều không nói ra được trước mặt người khác (điều đang giấu, một toan tính, một lời mỉa) hoặc đưa họ qua nhanh một quãng chỉ để nối. Không để một kênh nói trước khoản trả hay cú lật của cảnh sau.
- Giữ đúng `Facts to preserve`. Cần đổi một dữ kiện: đổi ở đó trước rồi sửa mọi tập đã viết. Vật, bằng chứng, tài sản chỉ ở đúng người và đúng nơi mà Facts và các tập trước đã để; đổi chủ thì việc đổi chủ xảy ra trên màn hình. Con số giữ đúng đơn vị đếm.
- **Thời điểm và môi trường là trạng thái của truyện.** Mọi tiêu đề cảnh nói trời đang sáng hay tối (DAY, NIGHT, DAWN, DUSK…), theo dòng thời gian của Facts; cảnh nối liền hay cảnh sau đó không lâu ghi cả hai: `— NIGHT — CONTINUOUS`, `— DAY — LATER`. Khi thời gian không trôi, ánh sáng, thời tiết và dấu vết môi trường (mưa, khói, mất điện, đồ vỡ) giữ như cảnh trước. Ngày sang đêm hay ngược lại là một lựa chọn có lý do trong truyện, và người xem nhận ra thời gian đã trôi; chữ dẫn, lời thoại và ánh sáng cùng nói một thời điểm ("The next day" không đứng trên một cảnh đêm).
- **Vừa chỗ bằng ít việc hơn, không bằng câu ngắn hơn.** Trước khi viết, hình dung tập chạy trong số phút của nó và chọn tình huống đáng nhất để diễn trọn. Phần còn lại của dòng kế hoạch đi kèm tình huống đó, xảy ra ngoài màn hình, hoặc tới bằng một hình ảnh; gộp được hai nơi thì gộp. Mỗi lượt tìm cách sắc nhất của nó, không phải ba câu hay ba trò cùng ý. Bớt một việc, một đạo cụ, một lần đổi nơi trước khi động tới câu thoại có giá trị. Cảnh đáng nhiều chỗ hơn kế hoạch thì cho nó, và ghi vào `Deviations` phút đó lấy từ tập nào.
- Không thêm tình tiết lấp chỗ. Nửa phút đầu Ep1 mang sức kéo mở phim thiết kế đã chọn, ở đúng sức nặng của nó; thiết lập, chữ thủ tục hay hạt giống cho tập sau không chiếm chỗ đó. IDEA định mốc thời gian cho mở phim thì tới mốc ấy người xem đã nhận được điều IDEA ghi; thoại dài hơn không được đẩy nó ra sau. Dòng `Mở phim` của số đo cho biết trang tới đâu ở giây 30: lệch rõ thì đưa điều đó lên trước hoặc dời việc khác ra sau nó, không gọt câu.

## Thoại

Một câu thoại là điều người nói làm với người nghe. Nó đáng có mặt khi nó làm người nghe, người đứng xem hoặc khán giả nhận một điều gì: một cú ép, một lời khinh, một mồi nhử, một chỗ đau bị chọc, một sự né tránh, một câu đùa, một lời an ủi, một điều thú nhận, sức nặng của khoảnh khắc, một thay đổi về ai trên ai, hay điều người xem cần biết. Thông tin mới chỉ là một trong các việc đó: câu công kích thứ hai đẩy vết thương sâu hơn, câu đùa giữa hai người đang giận làm họ gần lại một chút, đều là câu có việc. Câu nên bỏ là câu không ai nhận gì từ nó: nói lại điều cảnh vừa làm xong, đọc hồ sơ nhân vật, giải thích hộ kịch bản, hay nói trước cú lật.

- **Thoại bám nhau.** Câu này làm câu kia phải khác đi: chen ngang, hiểu sai có chủ ý, nhặt lại chữ của người kia để giễu, trả lời sang chuyện khác, im để bắt người kia nói tiếp, một người thứ ba nhảy vào. Cách ép không ăn thì người ép đổi cách. Giữa hai câu đang bám nhau, chỉ chen hành động khi nó đổi hay thêm điều gì.
- **Dài ngắn theo người nói và lúc đó.** Người đang thắng có thể thích nghe mình nói; người sợ có thể nói quá nhiều; một đòn lớn có thể cần cả một đoạn để người xem thấy nó trúng. Không gọt mọi người về những câu chốt ngắn, sắc, đều nhau; không kéo dài để cho đủ.
- **Quá khứ, luật lệ, chứng cứ tới qua chuyện đang xảy ra:** một việc làm, một vật, một lựa chọn, một câu hỏi và câu đáp ngắn. Đoạn kể lại chỉ đáng giữ khi chính việc kể làm đổi một quan hệ, quyết định hay tình thế ngay lúc đó. Điều phức tạp đi từng bước dễ hiểu, bước nào cũng kéo theo một phản ứng hay hậu quả. Chứng cứ quyết định là điều người xem tự thấy hay đã tự nghe; lời thoại chỉ gọi tên nó.
- Đòn tấn công có nội dung: nó nhắm vào điều người này quý, sợ hay xấu hổ, bằng chữ chỉ người nói đó mới dùng. Giữ trọn độ gắt mà cảnh đòi.
- Che tên vẫn biết ai nói. Tiếng Anh Mỹ tự nhiên, nói được thành lời, có rút gọn.

## Cơ chế đặc biệt (khi có `mechanics.md`)

- Hồ sơ là nguồn duy nhất của quy luật, hình dạng, biểu hiện và trạng thái. Mỗi lần cơ chế xuất hiện giữ đúng "Stable signature" của dạng đó và đúng trạng thái của bảng `State` sau tập trước; đổi trạng thái thì nguyên nhân xảy ra trên màn hình.
- **Trang phải tự mang cơ chế**: khâu video chỉ nhận kịch bản và `characters.md`, không nhận hồ sơ. Lần đầu cơ chế xuất hiện, và ở mỗi chỗ dạng, trạng thái hay giới hạn của nó đổi hoặc quyết định điều nhân vật làm được, dòng hành động cho thấy: dấu hiệu nhận diện, nó đang ở trạng thái nào, nó làm được gì và lúc này không làm được gì. Các lần khác chỉ cần dấu hiệu đủ nhận ra. Điều hình không tự nói rõ thì tới bằng một phép thử, câu thoại, giọng nội tâm hay chữ. Không chép hồ sơ vào mọi cảnh, không ghi mã `M#`, không chỉ đạo góc máy.
- Làm cho các lần khai thác `X#` của tập (cột `Cơ chế`) trả bằng cảnh: người xem thấy kỳ vọng được đặt, cách dùng, kết quả và cái nó đổi; lần sau khác lần trước như bản đồ ghi. Năng lực `hidden` không lộ sớm hơn tập đã định; gợi ý gieo được viết thành chi tiết thấy được. Không tự thêm giới hạn, chi phí hay điểm yếu ngoài hồ sơ; không thắng cụm quyết định bằng phần `open`.
- Đổi quy luật, năng lực hay lần khai thác so với hồ sơ: sửa `mechanics.md` (và cột `Cơ chế`) trước, ghi vào `Deviations` của tập.

## Định dạng tập

```
# EPISODE N — "TITLE"
Est. Runtime: ~X.X min
Characters: A, B, C
Deviations: none | <đổi gì so với thiết kế → đã sửa dòng nào của 02-episode-plan.md> | BLUEPRINT — <đề xuất>

---

## Scene 1
**INT. PLACE — NIGHT**

Action lines in present tense, concrete, filmable.

**NAME** (to whom) "Dialogue."
> SCENE INTENT: what someone here really wants, means, hides or feels, and why, when the page alone does not show it.
> HIDDEN FROM VIEWER: what a character knows and the audience must not know yet.

> 🎣 End Hook: <một dòng tóm điều người xem chờ; chính điều đó phải xảy ra trong cảnh cuối>
```

- **Thoại:** `**NAME** (nói với ai, qua đâu, đang làm gì) "lời"`, ngoặc chỉ khi trang cần để hiểu câu; giọng nội tâm hay lời dẫn của nhân vật (người xem nghe, nhân vật khác không nghe) `**NAME** (INNER V.O.) "lời"`; giọng của cơ chế `**<NAME>** (V.O.) "lời"`.
- **Hành động:** mọi dòng thường. Chữ dẫn truyện cho khán giả: `AUDIENCE CAPTION: "…"`; chữ thuộc thế giới truyện hay của cơ chế: `ON SCREEN: "…"`. Dòng `FLASH — …` là nhãn cho người đọc: khi người xem không tự nhận ra hồi tưởng hay mốc nào, cho họ một dấu hiệu thấy hoặc nghe được. Tập cuối thay dòng End Hook bằng `> END`.
- **Tiêu đề cảnh:** mỗi `## Scene N` có một dòng `**INT. hoặc EXT. NƠI — BUỔI**`; khâu video dừng ở dạng khác. Montage: mỗi nơi là một cảnh ngắn.
- **Scene Intent:** `> SCENE INTENT:` và `> HIDDEN FROM VIEWER:`, xem dưới. Không quay, không đọc thành lời, khán giả không nhận được.

## Scene Intent (ý đồ cảnh)

Bạn viết truyện và cho biết khoảnh khắc này thật sự là gì; đạo diễn ở khâu video là nơi duy nhất quyết định nó được thể hiện ra sao. Scene Intent là phần bạn biết mà hành động và thoại chưa cho thấy đủ, và thiếu nó thì cảnh dễ bị hiểu sai: ý định thật sau lời nói, động cơ, ẩn ý, cách người này đang ép hay dụ, vì sao thái độ hay mục đích đổi, điều mang từ cảnh trước vào, ý nghĩa của một hành động nhỏ, điều cảnh cần làm khán giả cảm thấy. Đám đông và người phụ họa cũng có thể cần.

- `> SCENE INTENT:` một dòng tiếng Anh, ngay dưới hành động hay câu nó nói tới; nói về cả cảnh thì đặt dưới tiêu đề cảnh. Nhiều người thì mỗi người một dòng.
- `> HIDDEN FROM VIEWER:` cho mọi điều nhân vật biết mà lúc này khán giả chưa được biết. Nhãn này giữ bí mật ở khâu sau, nên điều chưa lộ không nằm trong `> SCENE INTENT:`.
- Nói điều người ta muốn, nghĩ, giấu hay cảm thấy và vì sao; không nói họ phải diễn thế nào.
- Cảnh đã rõ thì không viết; không cảnh nào phải có. Không nói lại trang, không chép hồ sơ.
- Scene Intent không thay được trang. Che nó đi rồi đọc lại cảnh: điều gì không còn hiểu được mà phim không cố ý giấu thì đưa lên màn hình.

**Không chỉ đạo diễn ở bất kỳ chỗ nào trên trang**, kể cả hành động và ngoặc sau tên: nét mặt, ngữ điệu, âm lượng, nhịp nói, cách diễn, góc máy, cỡ cảnh, nhịp cắt. Phản ứng mà người xem phải thấy để hiểu hay cảm được chuyện thì là sự kiện của truyện, viết thành hành động (bật khóc trước mọi người, không nói nổi câu đã định, tay run không cài được chốt cửa); còn diễn nó ra sao là việc của đạo diễn.

## Thời lượng sau mỗi lô

**Lô đầu: đo ngay khi xong tập 2, trước khi viết tập 3**, để biết mình đang viết dài hay ngắn và chọn ít việc hơn cho các tập sau; cắt về sau là lúc dễ làm rơi lý do của cảnh nhất. Sau mỗi lô, chạy `python -B -I tools/gate.py runtime <run>`: ước tính các tập (thoại cộng hành động, không tính Scene Intent), ghi dòng `Est. Runtime` và `runtime.md` với ngân sách các tập còn lại. Tin số đo, không tin cảm giác: người viết thường đoán tập của mình chỉ dài bằng nửa số đo. Tập dài hơn kế hoạch rõ rệt nghĩa là nó đang diễn nhiều việc hơn chỗ của nó. Đọc lại như người xem, tìm việc mà bỏ đi thì cú đánh chính vẫn nguyên hoặc mạnh hơn (một lượt lặp tác dụng, một món đạo cụ, một cảnh nối, một người chen vào), bỏ hẳn nó rồi viết lại quãng ấy cho liền; không tỉa đều từng câu. Trước khi bỏ, xem câu hay việc đó có phải chỗ duy nhất cho thấy vì sao một người làm điều họ làm, hoặc một vật tới được chỗ nó nằm ở cảnh sau; phải thì giữ, hoặc đưa lý do ấy vào chỗ còn lại. Tập đáng dài thì để dài, và bớt việc ở tập khác. Đo lại rồi mới kết thúc lô. Đây là ước tính từ chữ, không phải thời lượng thật của phim, và không phải trần nghệ thuật; nhưng phút viết lố ở phần đầu là phút lấy đi của cao trào. `runtime.md` báo **VƯỢT** (ra ngoài sai số) thì xem lại kế hoạch các tập còn lại trước khi viết tiếp: bớt việc, nơi, cầu nối; không bỏ lượt làm thế đổi, phản ứng, khoản trả hay kênh duy nhất của một điều người xem cần. Báo **HỤT** thì xem cụm quyết định có bị nén không; không thêm tình tiết lấp chỗ. Vượt mà không gọn được nếu không bỏ cụm IDEA bắt buộc: dừng và báo.
