# Trạng thái phát hiện, bảng phát hiện, khối Gate (nguồn duy nhất)

Áp dụng cho mọi thể loại, mọi bước kiểm (kiểm thiết kế, QC kịch bản, kiểm lại). Kế thừa nguyên tắc "sửa lỗi tại nguồn, không hoãn lỗi đã biết" của chuẩn QC đang dùng trong dự án (bản 09/11/2026, §8.1) và quy tắc vận hành pipeline cũ; không phụ thuộc thể loại.

## 1. Trạng thái

Phân loại theo nội dung thực tế và khả năng xác minh, không theo tên nhãn, không theo công sức sửa.

| Trạng thái | Khi nào | Xử lý |
|---|---|---|
| `phải sửa` | Có bằng chứng trong đầu ra hiện tại (cảnh, hành động, đối đáp, phản ứng; hoặc nhãn lệch cảnh) và sửa được ở bước này | Sửa đúng tầng trước khi chuyển bước. Cổng không mở khi còn mục này |
| `cần xác minh` | Chưa đủ thông tin để kết luận; ghi rõ bằng chứng còn thiếu. Nếu bằng chứng đã có trong đầu ra hiện tại thì phải tự kết luận, không dùng trạng thái này. Cũng dùng cho lỗi đã rõ mà chỉ chủ dự án được quyết: chạm khối Blueprint đã duyệt hoặc điều IDEA khóa (§2) | Tính là còn mở. Báo cáo kiểm lại phải liệt kê lại mã này; nó chỉ đóng bằng `đã sửa` (đã bổ sung hoặc đổi nội dung) hoặc `đã kiểm` (đã xác minh là không lỗi, kèm bằng chứng). Không được hạ thành `lựa chọn sáng tạo` hay `kiểm ở bước sau` |
| `kiểm ở bước sau` | Chỉ đầu ra của bước sau mới đo được: ở thiết kế là thời lượng thật của tập, chất lượng thoại hoàn chỉnh; sau kịch bản là diễn xuất, giọng, dựng, camera, thời lượng bản render. Ô `Xử lý` ghi `Phép kiểm:`, `Tiêu chí:` và `Vì sao bước này không đo được:`. Ô `Bước kiểm` ghi nơi tiếp nhận. Mục chuyển giao xem "Chuyển bước" bên dưới | Không tính là đã sửa; không dùng để che lỗi văn bản đã thấy |
| `lựa chọn sáng tạo` | Khác khẩu vị nhưng bản hiện tại vẫn thực hiện lời hứa, không có tác động xấu đã chứng minh; ghi lý do. Với một khoảnh khắc yếu: ở kiểm thiết kế, chỉ khi trả lời được người xem chờ gì, cảnh giữ mong chờ bằng gì, sau cảnh đổi gì (`GENERAL_QC.md` §0 bước 4). Giải thích được chức năng ("cần cho cú lật sau") không phải lý do; ở QC kịch bản, thẻ 07 nói khi nào một đoạn yếu là `phải sửa`. Không dùng cho lỗ hổng nguyên nhân của một kết quả quyết định (`GENERAL_QC.md` G4); cho khoản trả mà IDEA hay cốt lõi DNA hứa mà chỉ được trả `một phần` / `bỏ quên` (§0 bước 3b); cho bản lề mà IDEA hay DNA hứa cho nhân vật trung tâm nhưng người khác hay thủ tục làm thay (§1b); cho một tác dụng phụ làm mềm của chỗ sửa (§5). Dòng nào đã ghi `Hụt:` thì không là `lựa chọn sáng tạo`: điều bị hụt là lỗi, không phải khẩu vị | Không tạo việc sửa |
| `ghi nhận` (chỉ ở QC kịch bản và kiểm lại kịch bản) | Một chỗ chưa hay hoặc lệch nhỏ mà sửa hay không cũng không đổi trải nghiệm người xem hay khả năng quay: nhãn, hình thức, vài phút trong sai số của `runtime.md`, một chi tiết không làm ai hiểu sai. Không dùng cho dòng có `Hụt:`, cho sức kéo mở phim, nguyên nhân của kết quả quyết định, khoản trả, hay một mục đã từng `phải sửa` | Không tính là còn mở, không tạo vòng sửa |
| `đã sửa` (chỉ ở báo cáo kiểm lại) | Nội dung trên màn hình đã đổi: phát hiện ở đâu → sửa file/đoạn nào → kiểm lại cảnh/cụm nào → tác dụng phụ. Ô ghi `Trước:` trích nguyên văn (≥ 3 từ, ngoặc kép) chỗ lỗi ở bản trước sửa, `Sau:` trích nguyên văn kết quả ở bản sau sửa, và `Tác dụng phụ:`. File đổi chỉ chứng minh đã sửa file; người kiểm đối chiếu đúng lỗi ban đầu, kết quả và tác dụng phụ trước khi đóng | Đóng mục |
| `đã kiểm` (ở báo cáo kiểm lại; hoặc ở QC kịch bản cho mục O# mang sang từ kiểm thiết kế) | Một mục `kiểm ở bước sau` được kiểm ở bước chịu trách nhiệm và đạt, kèm bằng chứng: tập của mục gốc + trích nguyên văn từ kịch bản + vì sao đạt tiêu chí. Đóng một mục `cần xác minh` bằng `đã kiểm` cũng phải trích nguyên văn bằng chứng từ tập/thiết kế trong phạm vi của mục | Đóng mục |
| `chủ dự án quyết` (chỉ ở báo cáo kiểm lại) | Chủ dự án đã quyết bằng lời của chính họ, được ghi bằng `tools/gate.py decide` (§7), và quyết định trả lời đúng câu hỏi của mã này, rõ ràng, đúng phạm vi. Ô ghi `quyết định: D#` và nó trả lời câu hỏi nào. Quyết định mơ hồ hoặc lệch phạm vi thì không dùng trạng thái này. Chấp nhận một sai lệch không phải `đã kiểm` | Đóng mục `cần xác minh`. Đóng `phải sửa` chỉ khi quyết định ghi rõ chủ dự án bỏ qua lỗi đó (`--override`) |

- **Không có trạng thái hoãn** cho lỗi đã biết, dưới bất kỳ tên nào: Để sau, non-blocking, follow-up, polish later, theo dõi, tracking, Suggestion, Minor-defer… kể cả dưới dạng tiêu đề mục.
- Mục đã ghi `phải sửa` chỉ đóng bằng `đã sửa` (hoặc `chủ dự án quyết` có `--override`). Người kiểm không tự hạ nó thành loại khác; nếu đổi nhận định thì giữ `phải sửa`, ghi lý do, để chủ dự án quyết.
- Tiêu chí của một mục `kiểm ở bước sau` cố định từ lần niêm phong đầu tiên ghi tiêu chí cho mã đó; đó là tiêu chí ràng buộc. Báo cáo sau được viết thêm diễn giải, nhưng mọi cách viết khác (trừ khác biệt chỉ ở chữ hoa, dấu câu, định dạng) chỉ được coi là diễn giải thêm: `tools/gate.py` in tiêu chí ràng buộc lên trước ở `carry`, danh sách chuyển giao và đầu file xuất, và không dùng tỷ lệ giống chữ. Tiêu chí chỉ đổi khi dòng mới trỏ quyết định hợp lệ của chủ dự án về đúng mã đó (`quyết định: D#`, ghi bằng `decide`); trỏ quyết định không hợp lệ thì cổng đóng.
- **Chuyển bước.** Một mục chỉ rời bước hiện tại bằng `kiểm ở bước sau`, và luôn giữ mã, phép kiểm, tiêu chí cùng nơi tiếp nhận.
  - Kiểm thiết kế chỉ giao cho bước 5–7 của workflow. Mọi mục đều phải qua QC kịch bản; không giao thẳng cho storyboard hay video.
  - QC kịch bản chỉ giao cho storyboard, render, video hoặc dựng, và chỉ giao phần mà riêng hình và tiếng mới đo được.
  - Những gì đọc được trên văn bản không được chuyển sang video: thoại, hành động, phản ứng, nhân quả, logic, liên tục, ai biết gì. Người kiểm phải tự kết luận các phần đó.
  - Nếu một mục có cả hai phần: kết luận phần văn bản dưới mã gốc, rồi mở mã mới `kiểm ở bước sau` cho phần còn lại. Hai dòng trỏ nhau bằng `liên kết: <mã>`.
  - `tools/gate.py carry <run>` liệt kê mọi mục đang chuyển bước và nơi tiếp nhận.
- Không biến nhận xét chủ quan thành lỗi: một mục chỉ là `phải sửa` khi nêu được cảnh, hành vi/chuyển biến bị thiếu, tác động lên người xem, và lời hứa / cam kết IDEA / tác dụng trong CORE / tiêu chí chung nào bị hụt. Khác khẩu vị, hay chỉ "chưa hợp lý ngoài đời" mà người xem vẫn hiểu nguyên nhân thắng–thua, không phải lỗi (`GENERAL_QC.md` §5).
- **Ưu tiên sửa** (xếp thứ tự, không để hoãn): mục làm hụt lời hứa cảm xúc của IDEA hoặc cam kết `outcome` / `assigned-step`; mục làm nguyên nhân thắng–thua khó hiểu; mục khiến cảnh quyết định không truyền được bằng hình và tiếng; rồi lỗi thể hiện; rồi liên tục/định dạng. Sửa kỹ thuật không được báo là tăng sức hút.

## 2. Bảng phát hiện (bắt buộc trong mọi báo cáo kiểm)

Đúng tiêu đề cột:

| Mã | Lớp | Tập/cảnh | Phát hiện và bằng chứng | Trạng thái | Xử lý / căn cứ | Bước kiểm |
|----|-----|----------|-------------------------|------------|----------------|-----------|

- `Mã`: `O1, O2…` ở kiểm thiết kế; `R1, R2…` ở QC kịch bản; báo cáo kiểm lại giữ mã cũ, mục mới tiếp số.
- **Mục mang sang**: mỗi mục `kiểm ở bước sau` của kiểm thiết kế (`tools/gate.py carry <run>`) có một dòng giữ mã O# trong bảng của QC kịch bản, trạng thái `đã kiểm` / `phải sửa` / `cần xác minh` (không `lựa chọn sáng tạo`, không hoãn tiếp). Cổng kịch bản đóng nếu thiếu dòng, hoặc dòng đóng mục không nêu tập của mục gốc và không trích nguyên văn được câu có thật trong tập đó. Đây là kiểm tra kỹ thuật, không chứng minh cảnh đạt tiêu chí.
- **Bảng bắt buộc của báo cáo kiểm thiết kế đầu tiên** (QC kịch bản không lập lại): `## Sổ tổn thất và mong chờ`, `## Khoảnh khắc yếu và mạnh` (`GENERAL_QC.md` §0 bước 3b, 4) và `## Cú đảo chiều` (§1b), với đúng tiêu đề cột đã ghi ở đó. Mỗi dòng sổ ở mức `một phần` hoặc `bỏ quên`, mỗi khoảnh khắc yếu, và mỗi phép kiểm đảo chiều không `đạt` phải có `Mã` có thật trong bảng phát hiện. `tools/gate.py` kiểm các liên kết này, không chấm nội dung của chúng.
- `Lớp`: `1` (chuẩn chung `GENERAL_QC.md`) hoặc `2` (CORE của DNA chính); chạm cả hai ghi `1+2`. Một nguyên nhân chỉ một dòng.
- **Mọi** phát hiện nêu ở bất cứ đâu trong báo cáo đều có một dòng. Không có phát hiện thì để bảng trống. Ở báo cáo kiểm thiết kế đầu tiên, mỗi ô không trống của cột `Đoạn yếu nhất` / `Chỗ yếu nhất` trong bảng điểm ghi mã của dòng đó (`tools/gate.py` kiểm).
- Dòng `phải sửa`: ô `Phát hiện và bằng chứng` có `Hụt: …` (lời hứa, cam kết C#, tác dụng trong CORE, hoặc tiêu chí G#); ở kiểm thiết kế, ô `Xử lý / căn cứ` có `Tác dụng phụ: …` (bản sửa có làm yếu sức ép, đối đầu, nhân vật, hậu quả/kết quả không; nếu có thì giữ bằng cách nào). Ở QC kịch bản, mỗi dòng mở ghi thêm `SOURCE=WRITER|DESIGN|IDEA` (thẻ 07). `tools/gate.py` kiểm các nhãn này.
- `Xử lý / căn cứ`: sửa tối thiểu đúng tầng (`phải sửa`), bằng chứng còn thiếu (`cần xác minh`), phép kiểm + tiêu chí (`kiểm ở bước sau`), lý do (`lựa chọn sáng tạo`), bằng chứng đã sửa/đạt (`đã sửa` / `đã kiểm`). Lời thoại mẫu chỉ là gợi ý.
- `Bước kiểm`: chỉ cho `kiểm ở bước sau`; còn lại `—`.
- Sửa đúng tầng: thiếu một câu thì thêm câu; chỗ trả kết quả cần thêm người chứng kiến (khi lời hứa cần) hay một lượt giằng co thì sửa ở cấp cảnh/tập và bù bằng cắt chỗ khác; lỗi thiết kế sửa ở thiết kế. Ưu tiên cách sửa giữ hoặc tăng sức ép; không sửa bằng cách hạ độ gắt, thêm thủ tục hay giải thích khi một hành động sửa được.

## 3. Khối Gate (cuối mọi báo cáo kiểm)

```
## Gate
STANDARD-FILES: <dòng đầu nguyên văn của từng file chuẩn đã đọc, phân cách bằng " || ">
READ-COVERAGE: <các file truyện đã đọc trọn, ví dụ "01-story-design.md, characters.md, 02-episode-plan.md" hoặc "episodes ep01–ep20 (20/20)">
VERDICT: Đạt | Sửa cục bộ | Sửa cấu trúc | Chưa đủ dữ liệu
REQUIRED-OPEN: <số dòng `phải sửa` + `cần xác minh` trong bảng phát hiện của báo cáo này>
BLOCKING: none | <điều kiện chặn nào, nguyên văn>
```

`VERDICT: Đạt` chỉ khi `REQUIRED-OPEN` là 0 và `BLOCKING` là `none`. `tools/gate.py` đọc khối này và bảng phát hiện.

## 4. Vòng kiểm và điểm dừng

- Mỗi lượt QC: một vòng phát hiện, một vòng sửa có phạm vi, một lần kiểm lại **bởi chính người kiểm đó** trên đúng chuỗi bị ảnh hưởng và tác dụng phụ (có làm truyện khó hiểu hơn, giảm đối đầu, biến cao trào thành giải thích, làm yếu điểm Keep không).
- **Kiểm làm mềm** (ở kiểm lại thiết kế: mục `## Kiểm làm mềm`, bắt buộc khi có dòng `đã sửa`; ở kiểm lại kịch bản: cùng câu hỏi, chỉ ghi chỗ bị yếu đi): với mỗi chỗ đã sửa, đặt bản trước (`backup-pre-design-fix/` hoặc `draft-1/`) cạnh bản sau và trả lời ngắn có trích dẫn: lực cản còn đáng sợ và nguy hiểm không; phía đối lập còn tạo sức ép thật không; nhân vật trung tâm còn đủ cơ hội chống trả và còn giữ hành động/câu then chốt ở bản lề không (sửa lỗi "ai biết gì" bằng cách cho họ một nguồn thông tin nhìn thấy được, không bằng cách chuyển câu then chốt sang người khác); lượt đối đầu còn đổi thế không; kết quả/cái giá còn đủ nặng và thỏa mãn so với lời hứa không; bản sửa có thêm quy tắc, thủ tục hay lời giải thích không, và nếu có thì một hành động, một câu đối đáp hay việc bớt quy tắc có làm được thay không (`GENERAL_QC.md` §5 điểm 4). Bản sửa làm giảm các điều này mà không giải quyết được lỗi lớn hơn → một dòng `phải sửa` mới (mã mới). Đây là một mục trong báo cáo kiểm lại sẵn có, không phải vòng kiểm mới.
- Chỗ cắt vì thời lượng là một chỗ sửa: Kiểm làm mềm xét nó như mọi chỗ sửa khác.
- Không chấm lại toàn bộ để đuổi điểm, không tự sinh lỗi giả khi các mục đã xử lý.
- Phân tích sâu giới hạn ở 3–5 vấn đề ưu tiên cộng phần tốt cần giữ; giới hạn này không cho phép bỏ một phát hiện khỏi bảng.
- Còn mục mở sau lần kiểm lại → cổng đóng, dừng hỏi chủ dự án. Không mở vòng sửa thứ hai, không chuyển mục đó sang bước sau.
- Sau lần niêm phong cuối không sửa file truyện nữa; buộc phải sửa thì gửi đúng phần đó cho người kiểm và niêm phong tiếp, nếu không cổng đóng vì QC đã cũ. Runner làm việc này tự động (§6): nó kiểm mọi cổng trước mỗi bước và gửi phần đổi cho người kiểm đã ký.
- Vòng sửa: mỗi mục `phải sửa` có **một** vòng sửa và kiểm lại. Một mục mới phát hiện ở lượt kiểm có phạm vi (§6) cũng có một vòng như vậy. Mục còn mở sau vòng của nó, mục `cần xác minh` không có quyết định, hoặc một lượt kiểm không làm cổng tiến triển → dừng hỏi chủ dự án.

## 5. Hai cổng là hai kết luận riêng

Kết luận nội dung của người kiểm (Đạt / Sửa cục bộ / Sửa cấu trúc / Chưa đủ dữ liệu) và kết quả `tools/gate.py` (mở/đóng) là hai thứ khác nhau. Cổng mở chỉ chứng minh thứ tự, nguồn gốc và rằng báo cáo đã niêm phong không còn mục mở. Không cổng nào, không con số nào chứng minh kịch bản hay.

## 6. Thay đổi sau lần duyệt: QC phụ thuộc mất hiệu lực, người kiểm đánh giá phần đổi

- Mỗi lần niêm phong ghi mã băm và bản chụp của mọi đầu vào nó đã xét: `input.md`, `00-intake.md`, đích phút và DNA trong `run.json`, ba file thiết kế; ở họ kịch bản thêm các tập và `script-header.md`. Đổi `script-header.md` (tên phim, logline: khán giả không thấy) không đóng cổng.
- Bước kiểm của một họ duyệt trọn các đầu vào của họ đó (kiểm thiết kế: IDEA, nạp, đích, thiết kế; QC kịch bản: tập, header), kể cả trong vòng sửa đầu của chính họ đó. Mọi thay đổi khác — thiết kế đổi ở bước 5 (`Deviations`) hay bước 8 (cập nhật cho khớp), một tập đổi sau lần kiểm lại, đích đổi theo quyết định — chỉ được duyệt khi người kiểm **đánh giá từng đoạn đổi**. Đến lúc đó cổng phụ thuộc vào đầu vào ấy đóng (`gate.py check` trả mã 2) và runner gửi đúng các đoạn đổi (`gate.py changes`) cho người kiểm đã ký, trong lần gọi kế tiếp vốn có (bước 7, 8b) hoặc một lượt kiểm có phạm vi (`qc/<họ>-recheck-N.md`). Không chạy lại bước không bị ảnh hưởng.
- **Khối `## STORY BLUEPRINT` không đổi bằng đường này.** Chuẩn đối chiếu là bản kiểm thiết kế đã duyệt; khối khác bản đó thì cổng kịch bản đóng cho tới khi có quyết định của chủ dự án (§7), kể cả khi người viết đã khai hay người kiểm kịch bản đã đánh giá `đạt`.
- Bảng trong báo cáo kiểm (đúng tiêu đề cột):

  ```
  ## Thay đổi sau niêm phong
  | Thay đổi | File | Nội dung đổi | Tác động | Kết luận | Bằng chứng | Mã |
  ```
  - `Thay đổi`: mã đoạn do `gate.py changes` in (`<file>@<8 hex>`); nhiều đoạn cùng một tác động có thể chung một dòng.
  - `Tác động`: thay đổi chạm vào đâu và làm gì với nó — tập (EpN), cụm (C#), cam kết (K#/P#), phát hiện (O#/R#), tiêu chí (G#); có làm yếu đối đầu, nhân quả, khoản trả, lời hứa không.
  - `Kết luận`: `không ảnh hưởng` / `đạt` / `lỗi`. `lỗi` thì mở mã `phải sửa` / `cần xác minh` trong bảng phát hiện và ghi mã ở ô `Mã`.
  - `Bằng chứng`: trích nguyên văn (≥ 3 từ, ngoặc kép) **phần chữ đã đổi**. Ghi đã đọc file, hay `READ-COVERAGE`, không thay được kết luận này.
  - Một dòng `đã sửa` có `Sau:` trích đúng phần chữ đã đổi cũng tính là đã đánh giá đoạn đó.
- `tools/gate.py` chỉ kiểm hình thức của dòng (mã đoạn có thật, có kết luận, có chỗ chạm, trích đúng chữ đã đổi). Nó không biết kết luận đúng hay sai; phần đó là trách nhiệm của người kiểm.

## 7. Quyết định của chủ dự án

- Chỉ ghi bằng `python -B -I tools/gate.py decide <run> --codes <mã> --question "<câu hỏi đã đặt>" --quote "<lời chủ dự án>" --transcript <bản ghi phiên Claude Code>` (thêm `--set target_minutes=…` hoặc `--set accepted_minutes=…` khi quyết định đổi mục tiêu; `--override` khi chủ dự án bỏ qua một lỗi `phải sửa`).
- Công cụ từ chối khi câu trích không có trong tin nhắn chủ dự án **tự gõ** (không phải ghi chú, prompt hay báo cáo do agent viết), khi câu quá chung chung (ok, tiếp, đồng ý…), hoặc khi không ghi câu hỏi. Đổi mục tiêu thì ghi vào `run.json` (nguồn chuẩn), in các kết quả QC phụ thuộc; thay đổi đó thành một đoạn chờ người kiểm đánh giá (§6).
- Người kiểm xét quyết định có trả lời đúng câu hỏi của mã không trước khi ghi `chủ dự án quyết`.
