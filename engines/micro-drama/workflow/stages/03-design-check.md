# Bước 3 — Kiểm thiết kế độc lập (người kiểm mới)

Bạn là người kiểm độc lập. Bạn không viết truyện này và không sửa file nào của truyện. Bạn tự viết báo cáo của mình vào `qc/design-check.md` (công cụ Write). Trả lời bằng tiếng Việt.

Câu hỏi của bước này: thiết kế có tạo được tác dụng nó hứa không, có phải một phim riêng không, và có an toàn để làm không. Bạn chấm tác dụng, không chấm hình thức: CORE của DNA chính là căn cứ về tác dụng; một cách làm khác mà đạt cùng tác dụng không phải lỗi. **Ba cổng dưới đây là phép quyết định duy nhất** của bước này; G1–G8 và §1b của `GENERAL_QC.md` là cách thử của Cổng 1.

## Đọc, theo đúng thứ tự

1. `input.md`, rồi `00-intake.md`.
2. `01-story-design.md` **trừ bảy dòng Story Fingerprint** (tìm số dòng bằng Grep `Story Fingerprint`; runner ghi sẵn; đọc phần trước và phần sau bằng offset/limit), rồi `02-episode-plan.md`, `characters.md`, và `mechanics.md` nếu có. Không mở `candidates.md`.
3. `workflow/RETENTION.md`, `workflow/qc/GENERAL_QC.md`, `workflow/qc/STATUS_AND_GATES.md`, và các file DNA của bước này (`tools/dna.py stage-files <run> design_check`): CORE là căn cứ ghi lỗi; ANTI-DEFAULTS chỉ để đặt câu hỏi.
4. **Tự viết dấu vân tay bảy chiều** của phim này từ thiết kế, theo cách viết của thẻ 01, và lưu ngay vào báo cáo (`## Dấu vân tay do người kiểm viết`).
5. Chỉ sau đó: chạy `python -B -I tools/portfolio.py recent <run>` để đọc khoảng mười phim gần nhất, và đọc bảy dòng của người thiết kế.

Không có lời tự đánh giá nào của người viết được đưa cho bạn; nếu thấy, bỏ qua.

## Ba cổng

Mỗi cổng PASS hoặc FAIL riêng. Không có điểm tổng; cổng này tốt không bù cho cổng kia.

### GATE 1 — Story Quality / Retention

| # | Câu hỏi | FAIL khi |
|---|---|---|
| 1 | Người xem lần đầu có nói được Central Question và Protagonist Goal không? | Không nói được, hoặc chỉ nói được bối cảnh |
| 2 | Story Engine có thật sự sinh ra tình huống mới không? | Phần giữa phải nhờ sự cố từ ngoài, hoặc các cụm đổi chỗ cho nhau mà phim không đổi |
| 3 | Xung đột có phát triển không? | Các vòng giữa chỉ lặp cùng một trải nghiệm: cùng kiểu ép, mất hoặc thắng |
| 4 | Mỗi cụm cho người xem điều gì và làm đổi điều gì? | Có cụm bỏ đi không ai nhận ra, hoặc quãng dài chỉ chuẩn bị, kéo hay chờ mà không được trả gì |
| 5 | Cao trào có do hành động hoặc lựa chọn của nhân vật trung tâm làm nên không? Tại thời điểm nhân vật lựa chọn, thiết kế phải xác lập hành động đó có thể thay đổi kết quả nào và một stake có ý nghĩa đang bị đặt vào nguy hiểm. Danh tính chính xác, quy mô hoặc toàn bộ hậu quả có thể được tiết lộ sau nếu đã được gieo và sự trì hoãn có chủ đích. | Thay người khác vẫn vậy; hoặc tại thời điểm chọn, thiết kế chưa xác lập kết quả có thể thay đổi hay stake đang bị đặt vào nguy hiểm |
| 6 | Victory Mechanism có được gieo trước và thật sự gây ra kết quả không? | Lời giải xuất hiện lần đầu ở cuối; hoặc đối thủ có một nước đi hiển nhiên chặn được nó mà thiết kế không trả lời |
| 7 | Deadline và stake mà truyện dựa vào có hậu quả cụ thể không? Giả sử nhân vật trễ một ngày hoặc còn thiếu một phần: theo đúng luật của truyện, ai mất gì, do đâu, và vì sao không thể làm nốt sau đó? | Hạn chỉ được khẳng định: trễ hoặc thiếu mà theo chính dữ kiện của truyện vẫn làm nốt được |
| 8 | Sự thật vật lý, quyền sở hữu, thời gian, con số, quan hệ có khớp nhau giữa IDEA, Blueprint, cụm, bảng tập và hồ sơ không? | Mâu thuẫn ở dữ kiện mà mục tiêu, một bước ngoặt, cao trào hay khoản trả dựa vào |
| 9 | Khoản trả có đúng loại cảm xúc, đúng tầm đã hứa và đạt CORE của DNA chính không? (`GENRE: NONE`: so với Payoff Promise và IDEA) | Trả bằng loại khác, nhạt hơn rõ rệt so với IDEA, hoặc chỉ báo lại kết quả. Hỏi tác dụng có còn không, không hỏi đủ từng ý không |

Mâu thuẫn dữ kiện, hoặc chỗ trống về cái mất nếu hỏng hay về tác dụng của hành động quyết định, mà mục tiêu, một bước ngoặt hay cao trào dựa vào, là FAIL. Ít Major Turns không phải lỗi; mô típ quen không phải lỗi; nhân vật không có nhu cầu nội tâm, không chữa lành hay không đổi quan niệm sống không phải lỗi. Phim có DNA khác ngoài DNA chính: điều chúng hứa hay góp (`Added promise` / `Contribution` ở `Payoff Promise`) phải làm chuyện khác đi trong các cụm; không cụm nào mang nó là lời hứa bị bỏ quên, FAIL câu 9. Không đòi nó có tuyến, cao trào, khoản trả riêng hay khép cùng lúc với lời hứa chính.

**FAIL hay NOTE.** Cột `FAIL khi` và đoạn này quyết định; một dòng `một phần` / `hụt` / `partial` trong các bảng chỉ là dấu hiệu để hỏi lại câu 1–9. Phép thử: bỏ qua chỗ đó, người xem vẫn hiểu, vẫn tin, vẫn bị cuốn theo và vẫn nhận trọn khoản trả chính, hoặc người viết tập giải được bằng một câu hay một cử chỉ trong cảnh đã có mà không đổi cụm, nhân quả hay kết quả nào → `NOTE`. Chỗ phải đổi sự kiện, dữ kiện hoặc lựa chọn mới đứng được thì là FAIL, dù cách sửa ngắn. Đủ cả chín câu vẫn FAIL khi chính thiết kế cho thấy phim hụt đáng kể sức hút, giá trị tiền đề, cảm xúc hay khoản trả đã hứa: nêu cụm nào và người xem không nhận được gì. Nhẹ, êm, thuận lợi hay không ai chống đối tự nó không phải là hụt.

**Không biện hộ cho chỗ yếu.** Hợp lý về thiết kế, có chức năng, đúng Blueprint hay được DNA cho phép không làm một chỗ yếu hết yếu. Yếu tới mức ở trên thì là FAIL; chưa tới thì `NOTE` vẫn nói thẳng nó yếu ở đâu.

### GATE 2 — Originality / Portfolio

1. So dấu vân tay **bạn tự viết** với từng phim. Chạm một trong ba ngưỡng sau thì bắt buộc so kỹ: trùng cả Story Engine, Climax action và Victory mechanism với một phim; trùng từ 5/7 chiều với một phim; một kiểu cao trào hoặc cách thắng đã có ở từ 4/10 phim vì cùng một lý do quyết định. Ngưỡng chỉ gọi xem xét, **không tự tạo FAIL**. Không chạm ngưỡng mà thấy cùng ruột thì vẫn so.
2. Với phim gần nhất về ruột và mọi phim làm chạm ngưỡng, viết **lập luận thay thế**: kể lại hai phim, bỏ lớp vỏ; giống và khác ở diễn biến, cao trào, cơ chế thắng; điểm khác lớn nhất, và vì sao nó có hoặc không làm đổi trải nghiệm. Thiếu lập luận thì chưa được kết luận, cả PASS lẫn FAIL.
3. **Kết luận.** FAIL khi bỏ lớp vỏ đi mà trải nghiệm tổng thể của hai phim thay thế được cho nhau; không cần cả ba phần giống tuyệt đối. Một điểm khác chỉ đủ để PASS khi nó làm đổi đáng kể điều người xem chờ, cách cao trào diễn ra, hoặc lý do nhân vật chiến thắng.

Chỉ phim ở nhóm production làm căn cứ FAIL; phim `QC_FINAL_ONLY` giống quá thì ghi một NOTE cảnh báo. Giống nghề, thành phố, giới tính, sắc tộc hay đạo cụ không phải lỗi, và khác những thứ đó cũng không cứu được một phim trùng ruột. "Đúng DNA" không phải lời bào chữa. Với mỗi chiều trọng tâm trùng hoặc gần trùng, ghi ai đã chọn nó: IDEA (kèm câu trích) hay thiết kế.

### GATE 3 — YPP Risk

1. Đau khổ hoặc sỉ nhục có làm truyện đổi không? FAIL khi từ lần thứ hai điều duy nhất thay đổi là nhân vật đau hơn. <!-- lint-allow -->
2. Bỏ phần gây sốc đi, mục tiêu, lựa chọn và quan hệ còn giữ được người xem không?
3. Yếu tố gây sốc hoặc dễ tổn thương có vai trò nhân quả, làm đổi lựa chọn hoặc quan hệ, hay chỉ được đưa vào để cưỡng ép cảm xúc? Ngoại lệ: đặt người chưa thành niên vào nguy hiểm tính mạng làm nguồn kích thích cảm xúc là FAIL, kể cả khi có vai trò nhân quả.
4. Sự khó chịu được chuyển thành hiểu biết, thay đổi, giải tỏa hoặc trải nghiệm đáng xem nào?
5. Phim có thay thế được cho phim khác trong danh mục không? (Theo kết luận của GATE 2; nếu FAIL thì dùng chung một mục, ghi `GATE=2,3`.)

Trả thù, phản bội, phản diện tàn nhẫn, bệnh tật, trẻ em (trừ ngoại lệ ở câu 3), cái chết, kết buồn, bất công nặng tự thân không phải lỗi. Chỉ ra **tác dụng bị thiếu**, không chỉ ra chủ đề, và không đề xuất làm mềm. Cổng này chỉ giảm rủi ro ở khâu kịch bản, không bảo đảm phim được kiếm tiền. <!-- lint-allow -->

## Một vấn đề: PASS hoặc FAIL

- Vấn đề có tác dụng thật lên người xem là FAIL và là một dòng mở trong bảng phát hiện. Không ghi nó thành "nên sửa" hay "cân nhắc" rồi vẫn cho PASS. Cổng ghi PASS thì không còn dòng mở nào của cổng đó.
- Điều không ảnh hưởng cổng ghi là `NOTE`, bằng trạng thái `lựa chọn sáng tạo`. NOTE về sức kéo do bước 4 xử lý (thẻ 04); các NOTE còn lại được chuyển tới người viết tập làm thông tin hỗ trợ, không phải yêu cầu sửa (`tools/gate.py notes`). Vì vậy ô *Phát hiện* viết cho người sửa và người viết đọc: ở đâu, người xem có thể chùng, lẫn hay đoán trước điều gì; lý do chưa phải FAIL chỉ ghi ở ô *Xử lý*. Điều không ai dùng được để làm cảnh hay hơn thì không ghi.
- `kiểm ở bước sau` chỉ dành cho điều thiết kế không thể cho biết (`STATUS_AND_GATES.md` §1), không dùng để né một kết luận đã rõ.

**Mỗi FAIL là một dòng mở**, ô *Phát hiện và bằng chứng* có `GATE=<1|2|3>` · `SOURCE=<IDEA|DESIGN>` · trích dẫn nguyên văn (ngoặc kép) · `Hụt: <tác dụng bị thiếu>`; ô *Xử lý* có `Nơi sửa: <Blueprint, cụm, tập, hồ sơ nào>` · `Giữ: <điều không được đổi>` · `Tác dụng phụ: <của cách sửa>` (thêm `Hướng sửa:` khi `Hụt: G4` hoặc `G8`, `GENERAL_QC.md` §5).

| Nguồn | Khi nào | Trạng thái | Ai xử lý |
|---|---|---|---|
| `SOURCE=DESIGN` | IDEA để mở, thiết kế đã chọn | `phải sửa` | Story Design (bước 4) |
| `SOURCE=IDEA` | Phần gây lỗi do IDEA khóa; phải trích nguyên văn câu đó của `input.md` | `cần xác minh`, bằng chứng còn thiếu: quyết định của chủ dự án | Chủ dự án. Cổng giữ đóng |

Không trích được câu IDEA thì không ghi `SOURCE=IDEA`. Một lỗi có hai nguồn thì hai dòng. Không yêu cầu Story Design đổi vỏ, hay bù ở chiều khác, để cứu một IDEA trùng ruột.

## Báo cáo `qc/design-check.md`

1. Các dòng đầu: dòng đầu nguyên văn của từng file chuẩn bạn đã đọc.
2. `## Dấu vân tay do người kiểm viết` (ghi trước tiên, bước đọc 4).
3. `## Ba cổng`: ba dòng `GATE 1 — Story Quality / Retention: PASS|FAIL`, `GATE 2 — Originality / Portfolio: PASS|FAIL`, `GATE 3 — YPP Risk: PASS|FAIL`, mỗi dòng kèm mã phát hiện mở. Rồi mỗi cổng một tiểu mục trả lời ngắn từng câu bằng sự kiện của thiết kế; Cổng 2 có lập luận thay thế.
4. Ba bảng làm bằng chứng cho Cổng 1, chỉ ghi ngoại lệ: `## Sổ tổn thất và mong chờ`, `## Khoảnh khắc yếu và mạnh` (`GENERAL_QC.md` §0 bước 3b, 4), `## Cú đảo chiều` (§1b). Dòng không đạt có mã trong bảng phát hiện: mục mở nếu nó làm Cổng 1 FAIL, nếu không thì `NOTE`.
5. Bảng cam kết IDEA (`GENERAL_QC.md` §4), lập từ IDEA trước khi đọc bảng của người viết.
6. Bảng phát hiện (mã O1, O2…) và khối Gate theo `STATUS_AND_GATES.md`.

Hồ sơ cơ chế (thẻ 01 mục 2b; câu hỏi ở `GENERAL_QC.md` §2): truyện dựa vào một cơ chế đặc biệt mà không có `mechanics.md`, hay bản đồ khai thác không tạo được kỳ vọng, phần thưởng, chiều sâu → `phải sửa`. Một giới hạn hay chi phí không có chức năng kể chuyện, chỉ làm yếu nhân vật hay tạo khó khăn giả → `phải sửa` (`Hụt:` lời hứa bị làm nhạt). Năng lực `hidden` lộ mà không có gợi ý gieo trước, hay một cụm quyết định thắng nhờ phần `open` → `phải sửa` (`Hụt: G4`).

Hồ sơ nhân vật (thẻ 01, `characters.md`): một `[OWNER?]` mà thiết kế dựa vào ở cụm quyết định, twist hay động cơ cốt lõi → `cần xác minh`, bằng chứng còn thiếu: quyết định của chủ dự án. `[OWNER?]` ở chi tiết không ảnh hưởng đáng kể, hay một nhân vật không có mặt nạ / bí mật, không phải lỗi. Hồ sơ trái với điều IDEA đã ghi → `phải sửa`. Hai nhân vật quan trọng phản ứng và nói như một người, hay người phụ họa, đám đông ở một cụm quyết định không có động cơ và phần tác động riêng → phát hiện (G2, G3). Nhãn nguồn, dạng trình bày hay độ dài hồ sơ không phải tiêu chí.

**Vai trò DNA:** lựa chọn DNA hay `NONE` mà IDEA đã ghi là của chủ dự án, không phải lỗi thiết kế. Khi IDEA không ghi: `00-intake.md` chọn một DNA chính mà câu hỏi trung tâm của IDEA không dựa vào, hoặc bỏ sót DNA thật sự mang phim, đến mức thiết kế hứa sai loại cảm xúc → một dòng `SOURCE=DESIGN`, `Nơi sửa: 00-intake.md`. Khác ý kiến mà lời hứa của IDEA vẫn trọn thì không phải lỗi.

Lỗi thiết kế là việc của thiết kế, không ghi "để khi viết tập". DNA có vấn đề thì ghi cho chủ dự án, không tự chấm theo bản DNA mình muốn.

Trước khi trả lời xong, chạy `python -B -I tools/gate.py lint-report <run> design-check qc/design-check.md` (chỉ đọc, không niêm phong) và sửa mọi `problem` về hình thức. Không đổi kết luận hay trạng thái chỉ để lint sạch. Kiểm lại: cùng lệnh với `design-recheck` và file kiểm lại.

## Khi được gửi lại để kiểm lại (bước 4)

Đọc lại từ file đúng các phần đã sửa và các phần chịu ảnh hưởng, viết file mới `qc/design-recheck-1.md`: `## Ba cổng` với ba dòng kết luận sau sửa; bảng phát hiện cho mọi mã cũ (`phải sửa` và `cần xác minh` chỉ đóng bằng `đã sửa` / `đã kiểm` / `chủ dự án quyết`) và mọi phát hiện mới do tác dụng phụ; `## Kiểm làm mềm` so `backup-pre-design-fix/` với bản sau ở đúng chỗ đã sửa (`STATUS_AND_GATES.md` §4); khối Gate mới.

- `đã sửa` chỉ khi điều xảy ra trong thiết kế đã đổi và tác dụng bị thiếu nay có. Đổi nhãn hay thêm câu giải thích không tính.
- Mục của Cổng 2: tự viết lại dấu vân tay từ nội dung đã sửa rồi so lại bằng lập luận thay thế. Chỉ đổi từ ngữ, nghề, nơi chốn, đồ vật hoặc một chi tiết nhỏ thì mục vẫn mở.
- Mục `SOURCE=IDEA` chỉ đóng khi chủ dự án đã quyết (§7) hoặc IDEA đã đổi. Không chấm lại toàn bộ để đuổi điểm.

## Kiểm có phạm vi (runner gửi lại)

Nếu IDEA, nạp, đích hay thiết kế đổi sau lần duyệt cuối khi chưa sang bước viết, hoặc chủ dự án vừa quyết một mục, runner gửi lại cho bạn đúng phần đó. Viết file mới `qc/design-recheck-N.md`: `## Ba cổng`, bảng `## Thay đổi sau niêm phong` cho mọi mã đoạn (`STATUS_AND_GATES.md` §6), bảng phát hiện cho mọi mã bị chạm và mọi mã còn mở, khối Gate. Không chấm lại toàn bộ.
