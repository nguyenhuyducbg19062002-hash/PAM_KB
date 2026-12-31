# Bước 1 — Thiết kế truyện theo cụm sự kiện

**Mục đích:** tìm những tình huống đáng xem nhất mà IDEA cho phép, rồi phát triển diễn biến bên trong từng tình huống. Số tập chưa quyết ở đây.

**Đọc:** `input.md`, `00-intake.md`, các file thể loại của bước này theo vai trò (`tools/dna.py stage-files <run> design`: toàn văn DNA chính và DNA đồng chi phối cùng `ADAPTER.md` của chúng; trích nguyên văn phép thử và phân tầng của DNA bổ trợ — mục khác của DNA bổ trợ đọc đúng dòng theo `tools/dna.py sections <MÃ>` khi cần). Không đọc chuẩn QC.

## Làm gì (theo thứ tự này, vì mỗi phần dựa vào phần trước)

1. **Lời hứa thành động cơ.** Cảm giác chủ đạo (một hai cái) và cảm giác hỗ trợ. Với mỗi cảm giác: trên màn hình nó được tạo ra bằng hành động gì, lặp lại thế nào, mạnh dần ra sao. Vì sao người xem đứng về phía nhân vật trung tâm, và họ có thể mất gì thật; nỗi đau hay mất mát làm nền cho lời hứa phải được người xem cảm, không chỉ được biết. Những khả năng riêng mà IDEA mở ra (một hình ảnh, một quan hệ, một tình thế truyện khác không có) được khai thác ở đâu và tới mức nào.
2. **Nhân vật và quan hệ** (chi tiết vào `characters.md`, xem dưới). Tìm con người trước, rồi mới tìm việc cho họ: điều mỗi người theo đuổi va vào điều người khác theo đuổi là nơi cảnh hay nhất sinh ra. Quan hệ ghi cả hai chiều: A cần gì ở B, sợ B lấy gì, dùng gì để giữ B.
2b. **Cơ chế đặc biệt** (đặt trước lực cản và cụm, vì cách khai thác cơ chế quyết định cụm nào đáng có). Truyện có cơ chế đặc biệt khi có ít nhất một thứ mang quy luật riêng, không phải khả năng thường của con người, và nó định đoạt kết quả hoặc tự nó là nguồn kỳ vọng: một bộ máy hay giao diện điều phối, một năng lực, một hình thái biến đổi, một vật đặc biệt, một quy luật của thế giới hay hoàn cảnh, một nguồn biết trước. Ghi một dòng trong `01-story-design.md`: `Special mechanism: yes — <vì sao>` hoặc `Special mechanism: no — <vì sao>`. Có thì thiết kế nó trong `mechanics.md` (khung ở dưới); nội dung do IDEA và các mục DNA mà `ADAPTER.md` mục C trỏ tới quyết.
   1. **Quy luật và hình dạng** chỉ ở mức truyện cần. Được tự sáng tạo quy luật, công dụng, cách phát triển khi có căn cứ sáng tạo hợp lý (IDEA, DNA, tiền đề, logic nội tại). Mỗi giới hạn, điều kiện hay chi phí phải có chức năng kể chuyện ghi rõ (tạo một lựa chọn, một mong chờ, một lần khai thác khéo, một khoản trả; hoặc do IDEA/DNA đặt): **không thêm giới hạn, điểm yếu hay chi phí chỉ để làm yếu nhân vật hay tạo khó khăn giả**. Không bắt mọi cơ chế có giao diện, cấp độ, biến hình hay nâng cấp: chỉ có khi truyện chọn.
   2. **Liệt kê nhiều lần khai thác hơn mức cần** (như mục 4 với cụm): mỗi lần dùng hay ứng dụng là một lời hứa nhỏ với người xem. Chọn theo sức hút: kỳ vọng nó tạo ra, phần thưởng khi nó trả, chiều sâu (lần sau dùng khác, khéo hơn, lớn hơn hay tốn hơn lần trước), mật độ giá trị (một lần dùng đổi nhiều thứ). Mỗi lần được chọn nối vào một cụm. Ghi ngắn các phương án mạnh đã bỏ và lý do.
   3. **Đã thiết kế ≠ đã tiết lộ.** Năng lực hay quy luật đã thiết kế nhưng người xem chưa biết là `hidden`: ghi tập lộ và các gợi ý gieo trước (để twist công bằng). Phần cố ý để ngỏ, chưa thiết kế là `open`: ghi phạm vi được phép, ai quyết sau (bước viết chỉ được quyết trong phạm vi đó; không được dùng phần `open` để thắng một cụm quyết định). Không đem điều `hidden` ra kể sớm chỉ vì nó đã có trong hồ sơ.
   4. Tự kiểm (câu hỏi, không chỉ tiêu): có quãng dài cơ chế bị quên không? bản đồ khai thác có bao nhiêu **ý tưởng khác loại**, bao nhiêu dòng chỉ là một lượt nữa của cùng vòng (cột `Kind`)? thành quả đã có được dùng lại ở đâu về sau (`State`), hay biến mất sau tập của nó? có chỗ nhân vật có sẵn khả năng mà không dùng, và người xem không thấy lý do? giới hạn nào chỉ để làm khó, và **cộng lại**, các giới hạn (kể cả giới hạn đạo đức nhân vật tự đặt) có lấy mất điều IDEA và DNA hứa không? tiền đề còn khai thác được hướng nào mạnh hơn mà chưa dùng?
3. **Lực cản.** Người hoặc hoàn cảnh nào tạo áp lực, vì sao họ có quyền hay sức để làm vậy, nhân vật trung tâm không chịu thì mất gì, và khi cách ép đầu không ăn thì họ ép tiếp bằng gì. Khi truyện có nhân vật đối lập chính, thêm **một nguồn xung đột thứ hai** không đến từ họ (giới hạn năng lực, thời hạn, tiền, quan hệ, điểm yếu của chính nhân vật trung tâm) để truyện không chỉ là một chuỗi lặp. Lời hứa không đi qua đối đầu (khám phá, kiến thiết, trải nghiệm, công nhận) không cần một người đối lập: lực kéo là kỳ vọng và cái giá mà DNA khai.
4. **Cụm sự kiện.** Liệt kê nhiều cụm ứng viên hơn mức cần. Mỗi cụm trả lời: mở hay đóng điều gì người xem đang chờ; đổi trạng thái kéo dài nào (vị thế, quan hệ, năng lực, tiền, ai đứng về phía ai); có lặp kiểu thỏa mãn của cụm khác không (cùng cách thắng, cùng người phán); cụm sau có cần nó không. Gộp cụm cùng chức năng, bỏ cụm lặp. Đặt danh sách cạnh thời lượng đích trước khi chốt: một cuộc đối đầu diễn trọn, đủ phản ứng và thế đổi, thường chiếm một phút rưỡi tới ba phút phim, nên nửa giờ chỉ chứa khoảng mười cuộc như vậy cùng các cảnh nối. Nhiều hơn thế thì gộp hay bỏ ngay ở đây, đừng để bước viết phải kể lướt hoặc tràn; kết quả của một cụm yếu có thể tới ngay trong cụm mạnh. Ghi bảng cụm đã chọn: tình huống mở, mong muốn của nhân vật trung tâm, ai được/mất gì, người xem còn chờ gì, nối sang cụm sau bằng nhân quả.
5. **Chuỗi lượt cho các cuộc đối đầu.** Với mỗi cụm có đối đầu mang sức ép thực sự (một bên ép, bên kia có thứ để mất), viết chuỗi "ai làm gì → thế đổi ra sao" trước khi có cảnh; cụm gánh phim viết đủ, cụm khác viết ngắn. Chuỗi có thể trải qua nhiều cảnh hoặc nhiều tập; không cần đủ mọi mắt xích trong một cảnh, không đặt số lượt: ai muốn ép điều gì, ai chống thế nào, ai/điều gì tiếp sức hoặc phản công, mất mát hay chuyển thế mới, người xem chờ gì. Một lượt có giá trị khi nó đổi quyền lực, liên minh, lựa chọn, cái giá, mức lộ mặt hoặc mong chờ; lượt lặp cùng một lý lẽ là lặp đứng yên. Tại bước ngoặt mà truyện đòi nhân vật trung tâm hành động, ghi hành động của họ. Mỗi lời đáp hay hành động phải tạo tác dụng (chặn đòn, đổi thế, nâng cái giá); ghi tác dụng đó, không ghi độ dài lời.
6. **Phân bố thông tin.** Ai biết gì, lúc nào: người xem biết trước nhân vật nào điều gì, biết cùng lúc với nhân vật điều gì, và biết bằng kênh nào (người xem lần đầu, `WORKFLOW.md` §4). Điều chỉ nhân vật biết hay cảm nhận (ký ức, năng lực nhận thức, thông báo riêng, điều vừa nhận ra) mà người xem cần để hiểu một lựa chọn: một dòng ngắn ghi kênh, tập, và cách hiểu khác kênh ấy phải loại nếu có; điều cụm đã tự cho thấy rõ thì không ghi. Điều cố ý giữ lại: ghi giữ lại và tập trả. Mỗi twist: những gợi ý nào đã gieo, ở cụm nào, để khi lật lại người xem thấy công bằng. Mỗi chi tiết sẽ được dùng để thắng/lật (vật, lời nói, kỹ năng, quy tắc) phải được gieo trước khi dùng. Nhân vật trung tâm nắm một bằng chứng hay nguồn lực từ sớm mà dùng muộn: ở mỗi lần thua lớn trước lúc dùng, ghi vì sao họ chưa dùng nó và người xem thấy lý do đó bằng gì.
7. **Cách trả của từng cụm.** Bảng ngắn: cụm → khoản trả nhờ gì (cụm đối đầu: bên nào thắng nhờ gì; cụm khác: điều gì đạt được, lộ ra, được công nhận) → ai phán hoặc điều gì ai cũng thấy. Hai cụm không lặp cùng một trải nghiệm cho người xem (ví dụ lần nào cũng thắng bằng cách đưa ra một vật chứng, dù người phán khác nhau), trừ khi lần sau đã đổi điều kiện (đối thủ đã biết, khó hơn, phạm vi lớn hơn). Nhân quả cần đủ để người xem tin, không cần đủ để chứng minh trước tòa: thủ tục, giấy tờ, thuật ngữ là phương tiện khi cần, không thay cho hành động, đối đáp, phản ứng và vị thế đổi giữa người với người. Khoản trả lớn ghi cả cách nó tới người xem (ai thấy, ai phản ứng, cái gì đổi trước mặt ai); chữ trên màn hình hay lời kể dùng được khi mang đủ giá trị đó. Đối thủ không được tự dưng ngu đi để thua.
8. **Cam kết IDEA.** Bảng duy nhất ghi những gì IDEA ràng buộc (xem dưới).
9. **Facts to preserve.** Tên, số tiền, ai biết gì lúc nào: mọi chi tiết các tập sau phải giữ nhất quán. **Dòng thời gian** ở đây: tuổi, ngày, khoảng thời gian và mọi "N năm trước" của hồ sơ, đặt cạnh nhau để thấy chúng khớp, kể cả điều suy ra (tuổi của từng người ở mỗi mốc quá khứ có nhắc tới họ); mỗi cụm diễn ra ngày nào, lúc nào trong ngày, và thời tiết hay trạng thái nơi chốn nếu nó kéo qua cảnh sau. Luật của thế giới hay của cơ chế giới hạn ai làm được gì, sống được bao lâu, đi được tới đâu, lúc nào: ghi ai và cụm nào chịu nó, kể cả người đang ở ngoài trang trong khoảng thời gian đó (luật thì trỏ mã `M#` của `mechanics.md`, nơi duy nhất ghi quy luật, hình dạng, trạng thái và bí mật của cơ chế). Với mỗi vật, bằng chứng, tài sản dùng để thắng hay lật: ai giữ, ở đâu, đổi chủ ở cụm nào; khi có con số thì ghi cả đơn vị đếm (người hay xe, bản gốc hay bản sao). **Mỗi đại lượng phát biểu một lần**, bằng luật (một tốc độ, một quy tắc) hoặc bằng bảng giá trị; có cả hai thì mọi giá trị của bảng phải suy ra được từ luật.

Không viết sẵn đối thoại; mỗi cụm tối đa một hai câu then chốt (câu lật thế, câu sẽ được nhắc lại). Thiết kế mô tả chức năng và hành động; cách nói là việc của bước viết.

## Bảng cam kết IDEA (trong `01-story-design.md`, mục `## IDEA Commitments`)

Chỉ ghi bốn loại có ràng buộc: `moment` (khoảnh khắc IDEA bắt buộc), `promise` (lời hứa cảm xúc IDEA ghi rõ), `outcome` (kết quả IDEA ghi cho một nhân vật có tên — mỗi người một dòng), `assigned-step` (IDEA chỉ định ai làm một bước). Ví dụ, mẹo, khẩu vị trong IDEA không phải cam kết.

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

**Tách nét ổn định khỏi phản ứng theo tình huống.** Ổn định: khao khát, niềm tin, vốn sống, lối nghĩ, vốn chữ. Đổi theo người đối diện, vị thế, cái giá và người chứng kiến: họ nói nhiều hay ít, cởi hay giữ, chiến thuật nào. Viết phần đổi thành "khi… thì…, vì…" ở những tình huống phim sẽ đặt họ vào, không thành luật "luôn" hay "không bao giờ". Kín đáo, điềm tĩnh, quyền thế là nét người, không phải lệnh nói nhỏ, nói chậm, nói ít hay giấu mặt: người kín đáo vẫn có lúc quát, cười, nói dài, van xin hay vỡ ra. Một chỉ dẫn DNA về phong thái chỉ áp trong tình huống chính DNA ghi. Hồ sơ cho biết con người; nét mặt, giọng, âm lượng và cách diễn là việc của đạo diễn.

**Khác nhau thật.** Đặt các nhân vật quan trọng, kể cả trong cùng một phe, trước cùng một cú đánh: mỗi người muốn cứu cái gì, nên làm gì? Hai người làm và nói như nhau thì tìm lại điều họ theo đuổi, không gắn thêm tật. Luật phản ứng nhóm của DNA vẫn giữ.

**Người phụ họa và đám đông** có mặt vì họ làm cảnh khác đi. Người phụ họa có lợi ích và nỗi sợ riêng: phụ họa để được gì, góp sức ép bằng cách nào của riêng mình, và khi thế đổi thì chối, trốn, quay sang hay bám tới cùng. Đám đông là những người có thái độ: họ tin ai, được gì khi xem, lời hay việc của họ đẩy người trong cuộc tới đâu, và điều gì làm họ đổi phe. Cảnh không cần họ thì bỏ họ ra.

`[OWNER?]` chỉ cho dữ kiện làm đổi thiết kế khóa, một twist, động cơ cốt lõi hay logic toàn phim mà IDEA không cho đủ để quyết. Mọi chi tiết khác là quyền sáng tạo của người viết, không cần nhãn. Không khóa cảnh tương lai, không viết sẵn thoại. Năng lực đặc biệt trỏ mã `M#` của `mechanics.md`.

## `mechanics.md` (chỉ khi `Special mechanism: yes`)

Nguồn duy nhất về cơ chế đặc biệt cho mọi bước sau (chia tập, viết, QC) và cho các khâu sản xuất sau kịch bản: mô tả đủ rõ để hình dạng, biểu hiện và trạng thái giữ nhất quán. Tiếng Anh. Mục nào không có nội dung thật thì bỏ; bắt buộc chỉ có `## M#` và `## Exploitation map` (vì đó là phần thiết kế, công cụ và người kiểm đọc chúng).

```
# Mechanics — <title>

## M1 — <name>
**Function.** What it does in the story; whose situation it changes; what the viewer comes to expect from it. DNA: <ids>.
### Rules
- Trigger / input → what happens → result; scope; who can use it; what it cannot do.
- Each limit, condition or cost: (purpose: <the choice / expectation / payoff it creates>; source: [IDEA] | [DNA: <id>] | [premise] | [creative]).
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

`01-story-design.md` (các phần 1–9 ở trên, phần nào không có nội dung thật thì bỏ, cộng dòng `Special mechanism:`), `characters.md`, và `mechanics.md` khi có cơ chế đặc biệt. Thêm mục `## DNA` theo phần dưới.

## Phần thể loại

Đọc mục "Bước 1" trong `ADAPTER.md` của từng DNA được nạp và trả lời trong `## DNA` của `01-story-design.md`.

**Hồ sơ áp dụng DNA của phim.** `## DNA` mở đầu bằng một dòng máy đọc cho mỗi DNA được nạp (không cho lớp vỏ): `DNA-USE: <MÃ> <mã mục …>` — các mục DNA mà cảnh của phim này phải thực hiện (cốt lõi bắt buộc của DNA chính và DNA đồng chi phối, các module được chọn, các mục khác mà cảnh dựa vào). Mục chỉ dùng để quyết định ở thiết kế (phép thử, phân tầng, bảng chọn dạng truyện) ghi trong tiểu mục của DNA, không vào `DNA-USE`. Đây là chỗ duy nhất ghi lựa chọn đó: bước chia tập, viết, sửa và người kiểm nạp trích nguyên văn theo nó (`tools/dna.py stage-files`), không phân tích lại DNA từ đầu; mỗi mã trong đó phải tới bước viết qua cột `DNA (mục)` của bảng tập (thẻ 02). DNA bổ trợ: chỉ các chức năng được chọn, cốt lõi của nó không áp. Rồi mỗi DNA một tiểu mục (quyết định, mã mục, chỗ thực hiện).

**Phối hợp nhiều DNA** (khi có hơn một DNA): **bản đồ lời hứa theo vai trò** (`WORKFLOW.md` §1b), bảng `| DNA (vai trò) | Lời hứa riêng: kỳ vọng → khoản trả (mã mục) | Trả ở (cụm / tình huống) | Diễn biến chung với DNA khác |`, mỗi DNA chính và đồng chi phối một dòng, dựng từ IDEA trước khi chia chỗ. Phối hợp theo chức năng, không cộng dồn luật; luật giao thoa lấy từ chính các DNA (mục phối hợp mà adapter mục B trỏ tới). Mỗi lời hứa trả ở quy mô IDEA hứa, bằng tác dụng cảm xúc mà chính DNA đó khai; một diễn biến có thể trả nhiều lời hứa, và không DNA nào buộc phải có cao trào, cảnh hay khoản trả tách riêng. Khi hai lời hứa tranh cùng một chỗ, vai trò quyết thứ tự ưu tiên. Chức năng bổ trợ gắn vào cụm có sẵn. Không có tỷ lệ thời lượng, số cảnh hay số cao trào cố định; tự hỏi theo hai chiều: bỏ phần của một DNA đồng chi phối ra, lời hứa riêng của nó có mất không (phải mất; nếu không mất, nó đang là phương tiện của DNA khác hoặc chỉ là bổ trợ); phần của DNA nào có chiếm chỗ lời hứa của DNA khác không? Thứ tự thẩm quyền: chủ dự án → IDEA → phần bắt buộc của DNA chính và của DNA đồng chi phối (đều giữ) → chức năng đã chọn của DNA bổ trợ → workflow. Hai phần bắt buộc kéo một sự kiện về hai hướng: tự phân định bằng phạm vi (sự kiện này mang chức năng của DNA nào; chức năng kia thực hiện ở sự kiện khác) hay cách triển khai (một sự kiện làm được cả hai). Chỉ dừng hỏi chủ dự án khi giữ cả hai buộc phải đổi điều IDEA hay chủ dự án đã ghi rõ. Không áp phần không được chọn của DNA bổ trợ. Các quyết định của DNA phải nằm trong cụm, chuỗi lượt và hồ sơ nhân vật ở trên, không chỉ trong mục `## DNA`: mục đó chỉ trỏ tới nơi chúng được thực hiện. Mỗi quyết định ghi **mã mục DNA** nó dựa vào (danh sách mã: `python -B -I tools/dna.py sections <MÃ>`; chế độ tự động: runner in sẵn) và làm theo nguyên văn của mục đó, không theo lời tóm của adapter hay của chính bạn. Chỉ được chọn khác ở chỗ chính DNA cho phép chọn (theo cách DNA tự quy định phần bắt buộc và phần tùy chọn; adapter trỏ tới mục đó); khi chọn, ghi mã mục DNA cho phép và lý do. Khác phần DNA bắt buộc không phải lựa chọn và không được ghi là lựa chọn: nếu IDEA hay câu chuyện khiến bạn không làm đúng được, dừng, hỏi chủ dự án (WORKFLOW §1).

## Tự kiểm trước khi lưu (câu hỏi, không phải chỉ tiêu)

- Đọc như một người xem đang lướt điện thoại. **Mở phim** (khác câu chờ cuối tập và lời hứa toàn phim): khoảng nửa phút đầu Ep1 cho người xem thấy và nghe gì, điều gì giữ họ lại, họ có hiểu đủ để muốn biết tiếp không; đó có phải sức kéo mạnh nhất IDEA cho phép ở vị trí này không (không bắt buộc mở bằng biến cố mạnh nhất hay trả ngay ở Ep1)? Điều kéo nhất của IDEA được diễn ở sức nặng nào, hay chỉ được nhắc qua? Thứ tự kể trong IDEA không tự là thứ tự cảnh, trừ khi IDEA hay chủ dự án khóa. Rồi: ở cụm nào tôi sẽ bỏ xem? Vì sao? Sửa chỗ đó trước.
- Nhân vật trung tâm có hành động thật ở đoạn thấp nhất và ở cao trào không? Tính cách họ có để cảm xúc trả thưởng mà DNA hứa tới được người xem (qua chính họ hoặc qua người chứng kiến) không, hay sự kiềm chế của họ nuốt mất khoản trả?
- Có cú lật nào dựa vào điều chưa được gieo không?
- Có đoạn dài nào chỉ lặp một kiểu mất mát mà không gì thay đổi không?
