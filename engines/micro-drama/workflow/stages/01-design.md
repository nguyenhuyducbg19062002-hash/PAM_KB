# Bước 1 — Thiết kế truyện theo cụm sự kiện

**Mục đích:** tìm những tình huống đáng xem nhất mà IDEA cho phép, rồi phát triển diễn biến bên trong từng tình huống thành một phim nhịp nhanh, nhiều drama, cảm xúc mạnh. Giữ Story Engine, cường độ và lời hứa cảm xúc của IDEA; được làm mạnh hơn, không làm nhạt. Số tập chưa quyết ở đây.

**Đọc:** `input.md`, `00-intake.md`, `workflow/RETENTION.md`, và các file DNA của bước này (`tools/dna.py stage-files <run> design`): CORE của DNA chính; phần vai trò của DNA đồng chi phối và bổ trợ. Không đọc chuẩn QC, không đọc dấu vân tay của phim khác.

CORE nói truyện phải **tạo được tác dụng gì**; nó không chọn chuyện hộ. Bộ xương của phim do bước này quyết, từ IDEA. `GENRE: NONE` thì IDEA và Retention là đủ.

## Làm gì (theo thứ tự này, vì mỗi phần dựa vào phần trước)

1. **Ba phương án, chọn cái hấp dẫn nhất.** Viết `candidates.md` (file nháp, không phải đầu ra) gồm ba phương án, mỗi phương án ba dòng `Story Engine:`, `Climax Action:`, `Victory Mechanism:`.
   - Ba phương án phải khác nhau về cơ chế: điều gì sinh ra chuyện mới, nhân vật làm gì ở điểm quyết định, vì sao việc đó đổi được kết quả. Đổi nghề, nơi chốn hay đồ vật không tạo ra phương án mới. IDEA đã khóa phần nào thì giữ nguyên phần đó ở cả ba.
   - **Xong ba phương án mới mở ANTI-DEFAULTS:** `python -B -I tools/dna.py after-draft <run>` in đường dẫn (trước đó file chưa tồn tại). Nó chỉ ra những cách khai thác làm mô típ mất sức hút: dùng nó để làm phương án hay hơn, không để loại phương án.
   - Chọn phương án người xem muốn xem nhất: ham muốn rõ, tình huống nhiều drama, cảm xúc mạnh, phần thưởng đã, còn sinh được chuyện mới, khó đoán tới cuối phim. Không loại phương án vì mô típ của nó quen, và không chọn chỉ vì nó lạ, kín đáo hay dễ biện minh. Điều chỉ IDEA này mới có (một hình ảnh, một quan hệ, một tình thế) phải nằm trong động cơ và cao trào, không chỉ ở bối cảnh. Rồi viết `## STORY BLUEPRINT`.
2. **Nhân vật và quan hệ** (chi tiết vào `characters.md`, xem dưới). Tìm con người trước, rồi mới tìm việc cho họ: điều mỗi người theo đuổi va vào điều người khác theo đuổi là nơi cảnh hay nhất sinh ra. Quan hệ ghi cả hai chiều: A cần gì ở B, sợ B lấy gì, dùng gì để giữ B.
2b. **Cơ chế đặc biệt** (đặt trước lực cản và cụm, vì cách khai thác cơ chế quyết định cụm nào đáng có). Truyện có cơ chế đặc biệt khi có ít nhất một thứ mang quy luật riêng, không phải khả năng thường của con người, và nó định đoạt kết quả hoặc tự nó là nguồn kỳ vọng: một bộ máy hay giao diện điều phối, một năng lực, một hình thái biến đổi, một vật đặc biệt, một quy luật của thế giới hay hoàn cảnh, một nguồn biết trước. Ghi một dòng trong `01-story-design.md`: `Special mechanism: yes — <vì sao>` hoặc `Special mechanism: no — <vì sao>`. Có thì thiết kế nó trong `mechanics.md` (khung ở dưới); nội dung do IDEA quyết, trong ranh giới CORE.
   1. **Quy luật và hình dạng** chỉ ở mức truyện cần. Được tự sáng tạo quy luật, công dụng, cách phát triển khi có căn cứ sáng tạo hợp lý (IDEA, DNA, tiền đề, logic nội tại). Mỗi giới hạn, điều kiện hay chi phí phải có chức năng kể chuyện ghi rõ (tạo một lựa chọn, một mong chờ, một lần khai thác khéo, một khoản trả; hoặc do IDEA đặt): **không thêm giới hạn, điểm yếu hay chi phí chỉ để làm yếu nhân vật hay tạo khó khăn giả**. Không bắt mọi cơ chế có giao diện, cấp độ, biến hình hay nâng cấp: chỉ có khi truyện chọn.
   2. **Liệt kê nhiều lần khai thác hơn mức cần** (như mục 4 với cụm): mỗi lần dùng hay ứng dụng là một lời hứa nhỏ với người xem. Chọn theo sức hút: kỳ vọng nó tạo ra, phần thưởng khi nó trả, chiều sâu (lần sau dùng khác, khéo hơn, lớn hơn hay tốn hơn lần trước), mật độ giá trị (một lần dùng đổi nhiều thứ). Mỗi lần được chọn nối vào một cụm. Ghi ngắn các phương án mạnh đã bỏ và lý do.
   3. **Đã thiết kế ≠ đã tiết lộ.** Năng lực hay quy luật đã thiết kế nhưng người xem chưa biết là `hidden`: ghi tập lộ và các gợi ý gieo trước (để twist công bằng). Phần cố ý để ngỏ, chưa thiết kế là `open`: ghi phạm vi được phép, ai quyết sau (bước viết chỉ được quyết trong phạm vi đó; không được dùng phần `open` để thắng một cụm quyết định). Không đem điều `hidden` ra kể sớm chỉ vì nó đã có trong hồ sơ.
   4. Tự kiểm (câu hỏi, không chỉ tiêu): có quãng dài cơ chế bị quên không? bản đồ khai thác có bao nhiêu **ý tưởng khác loại**, bao nhiêu dòng chỉ là một lượt nữa của cùng vòng (cột `Kind`)? thành quả đã có được dùng lại ở đâu về sau (`State`), hay biến mất sau tập của nó? có chỗ nhân vật có sẵn khả năng mà không dùng, và người xem không thấy lý do? giới hạn nào chỉ để làm khó, và **cộng lại**, các giới hạn (kể cả giới hạn đạo đức nhân vật tự đặt) có lấy mất điều IDEA và DNA hứa không? tiền đề còn khai thác được hướng nào mạnh hơn mà chưa dùng?
3. **Lực cản.** Người hoặc hoàn cảnh nào tạo áp lực, vì sao họ có quyền hay sức để làm vậy, nhân vật trung tâm không chịu thì mất gì, và khi cách ép đầu không ăn thì họ ép tiếp bằng gì. Khi truyện có nhân vật đối lập chính, thêm **một nguồn xung đột thứ hai** không đến từ họ (giới hạn năng lực, thời hạn, tiền, quan hệ, điểm yếu của chính nhân vật trung tâm) để truyện không chỉ là một chuỗi lặp. Lời hứa không đi qua đối đầu (khám phá, kiến thiết, trải nghiệm, công nhận) không cần một người đối lập: lực kéo là khát khao, kỳ vọng, bất ngờ và thành quả ngày một lớn.
4. **Cụm sự kiện.** Liệt kê nhiều cụm ứng viên hơn mức cần. Mỗi cụm trả lời: người xem được hưởng gì ngay trong nó; mở hay đóng điều gì người xem đang chờ; đổi trạng thái kéo dài nào (vị thế, quan hệ, năng lực, tiền, ai đứng về phía ai); có lặp kiểu thỏa mãn của cụm khác không (cùng cách thắng, cùng người phán); cụm sau có cần nó không. Gộp cụm cùng chức năng, bỏ cụm lặp; cụm chỉ để chuẩn bị thì nhập vào một cụm đáng xem. Đặt danh sách cạnh thời lượng đích trước khi chốt: một cuộc đối đầu diễn trọn, đủ phản ứng và thế đổi, thường chiếm một phút rưỡi tới ba phút phim, nên nửa giờ chỉ chứa khoảng mười cuộc như vậy cùng các cảnh nối. Nhiều hơn thế thì gộp hay bỏ ngay ở đây, đừng để bước viết phải kể lướt hoặc tràn; kết quả của một cụm yếu có thể tới ngay trong cụm mạnh. Ghi bảng cụm đã chọn: tình huống mở, mong muốn của nhân vật trung tâm, ai được/mất gì, **trả gì và nhờ đâu** (bên nào thắng nhờ gì; điều gì đạt được, lộ ra, được công nhận; ai phán hoặc ai cũng thấy), người xem còn chờ gì, nối sang cụm sau bằng nhân quả. Hai cụm không lặp cùng một trải nghiệm, trừ khi lần sau đã đổi điều kiện. Nhân quả cần đủ để người xem tin, không cần đủ để chứng minh trước tòa: thủ tục và giấy tờ là phương tiện, không thay cho hành động và vị thế đổi giữa người với người. Đối thủ không được tự dưng ngu đi để thua.
5. **Chuỗi lượt cho các cuộc đối đầu.** Với mỗi cụm có đối đầu mang sức ép thực sự (một bên ép, bên kia có thứ để mất), viết chuỗi "ai làm gì → thế đổi ra sao" trước khi có cảnh; cụm gánh phim viết đủ, cụm khác viết ngắn. Chuỗi có thể trải qua nhiều cảnh hoặc nhiều tập; không cần đủ mọi mắt xích trong một cảnh, không đặt số lượt: ai muốn ép điều gì; bên kia bẻ lại bằng lý lẽ, chỗ yếu của đối phương hay đòn nào của riêng họ (ghi ý, không viết thoại); bị bẻ thì người ép đổi cách ra sao; ai/điều gì tiếp sức; mất mát hay chuyển thế mới; người xem chờ gì. Một bằng chứng hay bí mật vừa lộ thường mở vòng tranh chấp mới: bên bị bắt thóp, khi còn đường, sẽ chối, đổ lỗi, mặc cả hay cắn lại trước khi thua. Một lượt có giá trị khi nó đổi quyền lực, liên minh, lựa chọn, cái giá, mức lộ mặt hoặc mong chờ; lượt lặp cùng một lý lẽ là lặp đứng yên. Tại bước ngoặt mà truyện đòi nhân vật trung tâm hành động, ghi hành động của họ. Mỗi lời đáp hay hành động phải tạo tác dụng (chặn đòn, đổi thế, nâng cái giá); ghi tác dụng đó, không ghi độ dài lời.
6. **Phân bố thông tin.** Ai biết gì, lúc nào: người xem biết trước nhân vật nào điều gì, biết cùng lúc với nhân vật điều gì, và biết bằng kênh nào (người xem lần đầu, `WORKFLOW.md` §4). Điều chỉ nhân vật biết hay cảm nhận (ký ức, năng lực nhận thức, thông báo riêng, điều vừa nhận ra) mà người xem cần để hiểu một lựa chọn: một dòng ngắn ghi kênh, tập, và cách hiểu khác kênh ấy phải loại nếu có; điều cụm đã tự cho thấy rõ thì không ghi. Điều cố ý giữ lại: ghi giữ lại và tập trả. Mỗi twist: những gợi ý nào đã gieo, ở cụm nào, để khi lật lại người xem thấy công bằng. Mỗi chi tiết sẽ được dùng để thắng/lật (vật, lời nói, kỹ năng, quy tắc) phải được gieo trước khi dùng. Chứng cứ làm đổi thế ở cụm quyết định là thứ người xem thấy là hiểu (một vật, một dấu vết, một việc làm, một lời họ đã nghe); rối tới mức phải giảng thì đơn giản hóa ngay ở đây. Nhân vật trung tâm nắm một bằng chứng hay nguồn lực từ sớm mà dùng muộn: ở mỗi lần thua lớn trước lúc dùng, ghi vì sao họ chưa dùng nó và người xem thấy lý do đó bằng gì.
7. **Cam kết IDEA.** Bảng duy nhất ghi những gì IDEA ràng buộc (xem dưới).
8. **Facts to preserve.** Tên, số tiền, ai biết gì lúc nào: mọi chi tiết các tập sau phải giữ nhất quán. **Dòng thời gian** ở đây: tuổi, ngày, khoảng thời gian và mọi "N năm trước" của hồ sơ, đặt cạnh nhau để thấy chúng khớp, kể cả điều suy ra (tuổi của từng người ở mỗi mốc quá khứ có nhắc tới họ); mỗi cụm diễn ra ngày nào, lúc nào trong ngày, và thời tiết hay trạng thái nơi chốn nếu nó kéo qua cảnh sau. Luật của thế giới hay của cơ chế giới hạn ai làm được gì, sống được bao lâu, đi được tới đâu, lúc nào: ghi ai và cụm nào chịu nó, kể cả người đang ở ngoài trang trong khoảng thời gian đó (luật thì trỏ mã `M#` của `mechanics.md`, nơi duy nhất ghi quy luật, hình dạng, trạng thái và bí mật của cơ chế). Với mỗi vật, bằng chứng, tài sản dùng để thắng hay lật: ai giữ, ở đâu, đổi chủ ở cụm nào; khi có con số thì ghi cả đơn vị đếm (người hay xe, bản gốc hay bản sao). **Mỗi đại lượng phát biểu một lần**, bằng luật (một tốc độ, một quy tắc) hoặc bằng bảng giá trị; có cả hai thì mọi giá trị của bảng phải suy ra được từ luật.

Không viết sẵn đối thoại; mỗi cụm tối đa một hai câu then chốt (câu lật thế, câu sẽ được nhắc lại). Thiết kế mô tả chức năng và hành động; cách nói là việc của bước viết.

## `## STORY BLUEPRINT` (khối đầu của `01-story-design.md`)

Tiếng Anh, mỗi trường 1–3 câu, cả khối chừng 2.000–3.500 ký tự. Không ghi số tập, lời thoại, đạo cụ hay địa điểm cụ thể, trừ khi IDEA khóa. Đây là chỗ duy nhất ghi lời hứa và bộ xương của phim; các phần sau triển khai nó và phải khớp với nó. Khi một cụm buộc bộ xương phải khác đi, sửa Blueprint trước.

- **Central Question:** câu hỏi người xem mang theo từ đầu đến cuối.
- **Protagonist Goal:** điều nhân vật cố đạt, vì sao lúc này, và được hay mất cụ thể điều gì.
- **Story Engine:** cơ chế liên tục sinh ra áp lực, quyết định hoặc tình huống mới, và vì sao nó chưa cạn. Không bắt buộc là một hành động lặp lại.
- **Conflict Mechanism:** vì sao lực cản phải cản, và họ đổi cách cản ra sao.
- **Major Turns:** chỉ những thay đổi không thể quay lại: cái gì đổi, do ai hoặc điều gì. Tối đa khoảng sáu, không có mức tối thiểu.
- **Victory Mechanism:** thứ thật sự làm thay đổi kết quả, được gieo ở đâu, vì sao lực cản không chặn được.
- **Climax Decision/Action:** nhân vật trung tâm chọn hoặc làm gì ở điểm quyết định, trong tình thế nào, việc đó đổi được kết quả nào và điều gì đang treo ở đó.
- **Payoff Promise:** cảm giác mạnh người xem được hứa, được trả dần ra sao dọc phim, và điều kiện coi là đã trả trọn. Có DNA khác ngoài DNA chính thì thêm cho mỗi DNA một dòng `Added promise (<MÃ>):` (đồng chi phối: điều người xem chờ thêm suốt phim) hoặc `Contribution (<MÃ>):` (bổ trợ), nói nó làm hành động, lựa chọn, tình huống, cảm xúc hay hệ quả nào khác đi, ở những bước nào. Nó không cần tuyến, cao trào hay khoản trả riêng, cũng không phải khép cùng lúc với lời hứa chính; nhưng bỏ nó đi thì phim phải mất một điều người xem thấy được.
- **Emotional Transformation:** điều thay đổi về cảm xúc, từ gì sang gì, nhờ điều gì; ở tình thế, vị thế, quan hệ, nhân vật hoặc chính người xem. Nhân vật không bắt buộc có nhu cầu nội tâm, chữa lành, trưởng thành, trả giá hay đổi quan niệm sống; những điều đó được dùng khi làm truyện hay hơn và không trái IDEA.
- **Story Fingerprint:** bảy dòng liền nhau, đặt cuối khối, đúng nhãn: `Opening mechanism:`, `Story Engine:`, `Conflict mechanism:`, `Reversal:`, `Climax action:`, `Victory mechanism:`, `Ending/payoff experience:`. Mỗi dòng khoảng 15 từ, viết bằng chức năng (vai chức năng, làm gì, điều gì đổi); không ghi nghề, nơi chốn, đồ vật, giới tính. Dòng cuối ghi thêm điều gì khác đi sau khoản trả, với ai.

DNA chính quyết loại biến đổi cảm xúc và loại khoản trả, nên Payoff Promise và Emotional Transformation phải đạt CORE. Từ bước sau không ai đọc DNA đồng chi phối hay bổ trợ nữa: phần góp nào không nằm trong Blueprint và các cụm là mất.

## Bảng cam kết IDEA (trong `01-story-design.md`, mục `## IDEA Commitments`)

Chỉ ghi bốn loại có ràng buộc: `moment` (khoảnh khắc IDEA bắt buộc), `promise` (lời hứa cảm xúc IDEA ghi rõ), `outcome` (kết quả IDEA ghi cho một nhân vật có tên — mỗi người một dòng), `assigned-step` (IDEA chỉ định ai làm một bước). Ví dụ, mẹo, khẩu vị trong IDEA không phải cam kết. IDEA định **mốc thời gian** cho mở phim hay một khoản trả ("trong 30 giây đầu người xem đã thấy…") thì mốc là một phần của cam kết: ghi điều người xem phải nhận được tới mốc đó. Nửa phút chỉ giữ được vài việc và lời quanh chúng, nên chọn ngay ở đây việc nào mang những điều ấy và việc nào tới sau mốc; không xếp mọi chi tiết của đoạn mở vào trong mốc.

| ID | Type | Commitment (IDEA wording) | Subject | Visible action / result | Witness | Cluster/Ep | Status | Reason |
|----|------|---------------------------|---------|-------------------------|---------|------------|--------|--------|

`Status` ở bước này: `kept`. Các bước sau chỉ được đổi sang `merged` / `reassigned` / `reframed` / `dropped` khi có lý do và giữ được hiệu quả cảm xúc IDEA muốn; `dropped` không được có lý do "không đủ chỗ". Danh sách CẤM, giới hạn và phần để mở ghi ngay dưới bảng, không đánh số.

## `characters.md`

Hình dung những con người, không điền hồ sơ. Không có danh sách mục phải có: mỗi người viết theo cách làm rõ họ nhất, sâu tới mức vai của họ trong phim cần. Nhân vật có trọng lượng có một mục `## <Tên> — <tuổi, vai>` (khâu sản xuất tìm hồ sơ theo tiêu đề này); người nhỏ và nhóm gom một mục chung, mỗi người một dòng `- **<Tên>** — …`.

Hồ sơ đủ khi người khác đọc xong viết được một cảnh mới mà họ vẫn là chính họ, và người đóng hiểu vì sao họ làm vậy. Chiều sâu nằm ở:

- **Điều họ theo đuổi và lý lẽ của họ.** Muốn gì, vì sao lúc này, sợ mất gì, sẽ đi xa tới đâu; tin gì về mình, về người khác, về đời, khiến họ thấy mình đúng. Người làm điều ác cũng có lý lẽ tự thấy đúng.
- **Cách họ lấy điều mình muốn ở người khác**, và họ đổi sang gì khi cách đầu không ăn. Một người có nhiều cách ép, dụ, chống hay né, chọn theo đối phương.
- **Thế của họ trong từng quan hệ.** Ai trên ai, nhờ đâu, ai cần ai, điều gì làm thế đó đổi.
- **Cách họ dùng lời nói.** Họ nói để làm gì (áp đảo, lấy lòng, chọc, giấu, tự trấn an…), chữ của họ từ đâu ra (nghề, vùng, giai tầng, tuổi), gọi từng người là gì, nói với người này khác người kia thế nào.

**Tách nét ổn định khỏi phản ứng theo tình huống.** Ổn định: khao khát, niềm tin, vốn sống, lối nghĩ, vốn chữ. Đổi theo người đối diện, vị thế, cái giá và người chứng kiến: họ nói nhiều hay ít, cởi hay giữ, chiến thuật nào. Viết phần đổi thành "khi… thì…, vì…" ở những tình huống phim sẽ đặt họ vào, không thành luật "luôn" hay "không bao giờ". Kín đáo, điềm tĩnh, quyền thế là nét người, không phải lệnh nói nhỏ, nói chậm, nói ít hay giấu mặt: người kín đáo vẫn có lúc quát, cười, nói dài, van xin hay vỡ ra. Hồ sơ cho biết con người; nét mặt, giọng, âm lượng và cách diễn là việc của đạo diễn.

**Khác nhau thật.** Đặt các nhân vật quan trọng, kể cả trong cùng một phe, trước cùng một cú đánh: mỗi người muốn cứu cái gì, nên làm gì? Hai người làm và nói như nhau thì tìm lại điều họ theo đuổi, không gắn thêm tật.

**Người phụ họa và đám đông** có mặt vì họ làm cảnh khác đi. Người phụ họa có lợi ích và nỗi sợ riêng: phụ họa để được gì, góp sức ép bằng cách nào của riêng mình, và khi thế đổi thì chối, trốn, quay sang hay bám tới cùng. Đám đông là những người có thái độ: họ tin ai, được gì khi xem, lời hay việc của họ đẩy người trong cuộc tới đâu, và điều gì làm họ đổi phe. Cảnh không cần họ thì bỏ họ ra.

`[OWNER?]` chỉ cho dữ kiện làm đổi thiết kế khóa, một twist, động cơ cốt lõi hay logic toàn phim mà IDEA không cho đủ để quyết. Mọi chi tiết khác là quyền sáng tạo của người viết, không cần nhãn. Không khóa cảnh tương lai, không viết sẵn thoại. Năng lực đặc biệt trỏ mã `M#` của `mechanics.md`; hình dạng hay dấu hiệu của nó nhìn thấy trên người thì tả ngay trong hồ sơ, vì khâu video nhận file này mà không nhận `mechanics.md`. Điều `hidden` không ghi ở đây.

## `mechanics.md` (chỉ khi `Special mechanism: yes`)

Nguồn duy nhất về cơ chế đặc biệt cho mọi bước sau của kịch bản (chia tập, viết, QC): mô tả đủ rõ để hình dạng, biểu hiện và trạng thái giữ nhất quán. Khâu video không nhận file này, nên dấu hiệu, trạng thái, tác dụng và giới hạn phải quay được, và sẽ được viết vào cảnh (thẻ 05). Cơ chế khó hiểu chỉ bằng hình thì chọn ngay ở đây cách cho người xem hiểu: một phép thử trên màn hình, một câu thoại, giọng nội tâm, chữ. Tiếng Anh. Mục nào không có nội dung thật thì bỏ; bắt buộc chỉ có `## M#` và `## Exploitation map` (vì đó là phần thiết kế, công cụ và người kiểm đọc chúng).

```
# Mechanics — <title>

## M1 — <name>
**Function.** What it does in the story; whose situation it changes; what the viewer comes to expect from it.
### Rules
- Trigger / input → what happens → result; scope; who can use it; what it cannot do.
- Each limit, condition or cost: (purpose: <the choice / expectation / payoff it creates>; source: [IDEA] | [premise] | [creative]).
### Form and manifestation
| Form / state / gain | What the audience sees and hears (script level; for a gain or payoff: the visible change in the world or in people, not only a number, a notice or a line of dialogue) | Stable signature (must not drift) |
### Capabilities
| ID | Capability | Trigger | Output | Visible sign | Status | Seeded | Revealed |
(ID M1.K1…; Status: shown | hidden | open; Seeded/Revealed: Ep numbers)
### Roadmap (only if the story develops it)
| ID | Stage | Unlocked by (cause on screen) | What opens | Ep |
(ID M1.S1…)
### State
| After Ep | State (forms, values, inventory, who knows what; gains so far and where they are used again) | Cause |

## Exploitation map
| ID | Use / application | Mechanism | Viewer expects / feels | Seeded | Payoff | Kind: new kind of use, or another round of X# (what differs) |
(ID X1…; Mechanism: M#/M#.K#; Seeded/Payoff: Ep numbers)
**Considered and dropped:** one line each, why.
```

Trong kịch bản: chữ hiện trên màn hình là dòng hành động `ON SCREEN: "…"`; giọng của cơ chế là dòng thoại `**<NAME>** (V.O.) "…"` (thẻ 05). Sau khi chia tập, `python -B -I tools/mechanics.py lint <run>` kiểm cấu trúc (mã, gieo trước khi lộ, mỗi `X#` nằm trong bảng tập).

## Đầu ra

`01-story-design.md` (`## STORY BLUEPRINT`, rồi các phần 3–8 ở trên, phần nào không có nội dung thật thì bỏ, cộng dòng `Special mechanism:`), `characters.md`, và `mechanics.md` khi có cơ chế đặc biệt.

## Tự kiểm trước khi lưu (câu hỏi, không phải chỉ tiêu)

- Đọc như một người xem đang lướt điện thoại. **Mở phim** (khác câu chờ cuối tập và lời hứa toàn phim): khoảng nửa phút đầu Ep1 cho người xem thấy và nghe gì, điều gì giữ họ lại, họ có hiểu đủ để muốn biết tiếp không; đó có phải sức kéo mạnh nhất IDEA cho phép ở vị trí này không (không bắt buộc mở bằng biến cố mạnh nhất hay trả ngay ở Ep1)? Điều kéo nhất của IDEA được diễn ở sức nặng nào, hay chỉ được nhắc qua? Thứ tự kể trong IDEA không tự là thứ tự cảnh, trừ khi IDEA hay chủ dự án khóa. Rồi: ở cụm nào tôi sẽ bỏ xem? Vì sao? Sửa chỗ đó trước.
- Nhân vật trung tâm có hành động thật ở đoạn thấp nhất và ở cao trào không? Nếu họ mở phim trong thế lép hay nhẫn nhịn, người xem sớm thấy việc gì cho biết họ có ý chí, năng lực hay ý đồ riêng? Tính cách họ có để cảm xúc của Payoff Promise tới được người xem (qua chính họ hoặc qua người chứng kiến) không, hay sự kiềm chế của họ nuốt mất khoản trả?
- Có cú lật nào dựa vào điều chưa được gieo không?
- Hạn chót trễ thì mất cụ thể điều gì? Hành động quyết định cứu hay đổi được gì cho ai? Ai sở hữu, ai có quyền với thứ mà cú lật dựa vào? Các chỗ này có khớp nhau giữa Blueprint, cụm và Facts không?
- Có đoạn dài nào chỉ chuẩn bị, kéo dài, hoặc lặp một kiểu mất mát hay một kiểu thắng mà không gì thay đổi không?
