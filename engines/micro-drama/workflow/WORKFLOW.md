# Workflow viết kịch bản micro drama dùng chung — v2.0-dev

Một workflow cho mọi thể loại. Workflow tổ chức quá trình sáng tác; **DNA của thể loại** (nạp từ `genres/`) quyết định cơ chế cảm xúc, kiểu nhân vật, xung đột, nhịp, cao trào và kết quả. File này và mọi file trong `workflow/` không chứa luật của thể loại nào (`tools/dna.py lint-shared` kiểm điều này).

Mục tiêu là một phim micro-drama thương mại cuốn hút: câu chuyện mới lạ đánh vào cảm xúc quen thuộc của khán giả đại chúng, dễ hiểu mà khó đoán, có chiều sâu mà không đánh đổi tính giải trí, nhịp nhanh và có phần thưởng xuyên suốt (nguồn: `workflow/RETENTION.md`); không phải một bộ file đủ mục. Mỗi bước chỉ tồn tại vì nó làm câu chuyện mạnh hơn hoặc bắt được lỗi mà bước sau không còn sửa rẻ được.

## 1. Thứ tự ưu tiên của nguồn

1. Chỉ dẫn mới, rõ ràng của chủ dự án trong phiên.
2. IDEA: lời hứa cảm xúc, những gì IDEA đã khóa, danh sách CẤM. Mục IDEA bỏ trống là phần mở cho người viết.
3. CORE của DNA chính (§1b), rồi lời hứa DNA đồng chi phối thêm vào, rồi phần góp của DNA bổ trợ. DNA nói tác dụng phải đạt, không chọn chuyện.
4. File này và các thẻ bước trong `workflow/stages/`.
5. Chuẩn kiểm: ba cổng ở thẻ 03 (thiết kế), `workflow/qc/GENERAL_QC.md`, và CORE của DNA chính. Chỉ người kiểm độc lập đọc chuẩn kiểm; người viết không biến chúng thành danh sách điền.

Nếu giữ IDEA buộc phải bỏ CORE của DNA chính, hoặc một chỗ sửa phải đổi điều IDEA đã ghi: dừng và hỏi chủ dự án. Không tự làm mềm cho dễ đạt, không tự đổi IDEA.

## 1b. DNA trong phim: vai trò và phần được nạp

Áp cho mọi bước. Phim mới dùng DNA V2.1; phim đã ghi V2.0 vẫn đọc đúng bản 2.0 của nó. Phim V1.x chạy trọn bằng tag `checkpoint-post-p4-20261215`, không chạy bằng bản này. Không trộn DNA V1 và V2 trong một phim.

Từ bước 5, Blueprint đã duyệt mang tác dụng của mọi DNA, kể cả phần DNA khác góp vào: chỉ DNA chính còn được nạp, và chỉ phần manifest khai cho bước đó.

- **IDEA và Story Design sở hữu truyện.** DNA không cung cấp premise, động cơ, cao trào hay cái kết. Nó cho biết loại cảm xúc phải đạt và cách khai thác nào làm một mô típ mất sức hút. Mô típ quen được dùng tự do.
- **main** (nhiều nhất một): quyết loại biến đổi cảm xúc và loại khoản trả. Nạp CORE; ANTI-DEFAULTS là file riêng, chỉ mở sau khi đã có ba phương án (thẻ 01).
- **co-dominant**: thêm một lời hứa hấp dẫn chạy suốt phim, đi vào đúng việc tuyến chính đang theo đuổi.
- **supporting**: góp vào nơi truyện cần; phần góp làm một hành động, lựa chọn, tình huống, cảm xúc hay hệ quả khác đi.
- Hai vai trò này không cần tuyến truyện, cao trào hay khoản trả riêng, và không phải khép cùng lúc với lời hứa chính. Phần góp của chúng ghi ở `Payoff Promise` của Blueprint (thẻ 01) và phải còn sống tới kịch bản cuối.
- **`GENRE: NONE`** là một đường sáng tạo đầy đủ: không bước nào đọc DNA, sức hút lấy từ chính IDEA và `workflow/RETENTION.md`.
- Vai trò xếp ở bước 0 bằng phép thử của chính DNA (thẻ 00). Phần nạp ở mỗi bước do manifest của DNA khai và `tools/dna.py stage-files <run> <bước>` cắt nguyên văn từ file đã kiểm mã băm.
- Cách giữ người xem là chuyện chung của mọi thể loại, nằm ở `workflow/RETENTION.md`, không nằm trong DNA.

## 2. Các bước

| # | Bước | Ai làm | Đầu vào chính | Đầu ra | Vì sao có bước này |
|---|---|---|---|---|---|
| 0 | Nạp | người viết | IDEA | `00-intake.md` | Biết rõ thể loại, DNA nào được nạp, IDEA đã khóa gì và để mở gì, trước khi quyết định bất cứ điều gì |
| 1 | Thiết kế truyện | người viết | IDEA, DNA | `01-story-design.md`, `characters.md`, `mechanics.md` (khi có cơ chế đặc biệt) | Quyết bộ xương (`## STORY BLUEPRINT`), chọn tình huống đáng khai thác và chuỗi lượt bên trong chúng; thiết kế cơ chế đặc biệt và bản đồ khai thác của nó; số tập chưa có ở đây |
| 2 | Chia tập và ngân sách thời lượng | người viết | bước 1 | `02-episode-plan.md` | Cắt cụm thành tập khi dòng cảm xúc đã rõ; kiểm truyện có vừa thời lượng đích không trước khi viết |
| 3 | Kiểm thiết kế độc lập | **người kiểm mới** | IDEA, bước 1–2, DNA, chuẩn kiểm | `qc/design-check.md` | Ba cổng: chất lượng truyện, trùng ruột với phim khác, rủi ro kiếm tiền. Lỗi thiết kế (nhân vật trung tâm bị động ở bước ngoặt, cụm lặp đứng yên, cú lật thiếu cơ sở) sửa ở thiết kế rẻ hơn sửa ở kịch bản |
| 4 | Sửa thiết kế + kiểm lại | người viết → cùng người kiểm | báo cáo bước 3 | file thiết kế đã sửa, `qc/design-recheck-1.md` | Một vòng sửa có phạm vi; kiểm lại đúng chuỗi bị ảnh hưởng |
| 5 | Viết tập | người viết, theo lô ≤ 5 tập | thiết kế đã qua cổng (Blueprint ở đầu), các tập trước (đọc từ file), Retention, phần Writer của DNA chính | `episodes/epNN.md` | Viết hành động, đối đáp, phản ứng, chuyển biến; chỗ trang chưa cho thấy đủ ý nghĩa thì ghi chú ngay trong cảnh (thẻ 05) |
| 6 | Ghép, đo, đóng băng | công cụ | các tập | `final script.md`, `draft-1/` (kể cả `viewer/`: các tập không có Scene Intent, cho lượt người xem lần đầu), `runtime.md` | Có một bản đầu bất biến để chấm và so sánh |
| 7 | QC kịch bản độc lập | **người kiểm mới**, rồi hai người đọc mới (thẻ 07a) mà người kiểm đối chiếu | IDEA, `draft-1`, Retention, DNA chính, chuẩn kiểm | `qc/script-qc.md`, `qc/reader-a.md`, `qc/reader-b.md` | Chấm trải nghiệm người xem từ cảnh thật, không từ nhãn; xem phim đã viết có còn là phim đã duyệt; hai người đọc bắt chỗ không dựng được và chỗ thiếu lý do |
| 8 | Sửa kịch bản + kiểm lại | người viết → cùng người kiểm | báo cáo bước 7 | tập đã sửa, `qc/script-recheck-1.md` | Một vòng sửa đúng nguồn, không đổi Blueprint; kiểm lỗi gốc, điểm Keep và tác dụng phụ |
| 9 | Xuất | công cụ + người viết | bản cuối | `export/`, `REPORT.md` | Bàn giao, nói rõ cổng nào mở, cái gì chưa kiểm |

Chi tiết từng bước nằm trong `workflow/stages/`.

## 3. Cổng

- **Cổng thiết kế** (trước mỗi lô viết, trước bước 7, 8b và 9): `python -B -I tools/gate.py check <run> --gate design`. Mở khi báo cáo kiểm thiết kế mới nhất đã niêm phong, `VERDICT: Đạt`, `REQUIRED-OPEN: 0`, `BLOCKING: none`, mọi trạng thái nằm trong danh mục, và không đầu vào nào (IDEA, nạp, đích, thiết kế) đổi sau lần duyệt cuối mà chưa được người kiểm đánh giá (`STATUS_AND_GATES.md` §6).
- **Cổng kịch bản** (trước bước 9): `--gate script`, cùng điều kiện cho `qc/script-*.md` (kể cả các tập, header và thiết kế), và mọi mục `kiểm ở bước sau` của kiểm thiết kế (`tools/gate.py carry`) đã được QC kịch bản trả lời theo mã O#, có tập và trích dẫn thật (`STATUS_AND_GATES.md` §2). Không xuất bản khi một trong hai cổng đóng.
- Mã thoát của `check`: 0 mở; 1 đóng vì mục mở, lỗi định dạng, căn cứ đóng mục chưa đủ; 2 đóng chỉ vì thay đổi chờ người kiểm đánh giá. Runner gửi phần đổi và quyết định của chủ dự án cho người kiểm đã ký; mỗi mục `phải sửa` có một vòng sửa; dừng hỏi chủ dự án khi một mục còn mở sau vòng của nó, khi một mục `cần xác minh` chưa có quyết định, hoặc khi một lượt kiểm không làm cổng tiến triển (`STATUS_AND_GATES.md` §4). Quyết định của chủ dự án chỉ ghi bằng `tools/gate.py decide` (§7).
- Cổng chỉ chứng minh thứ tự, nguồn gốc và rằng báo cáo đã niêm phong không còn mục mở. Nó không chứng minh kịch bản hay. Báo cáo cho chủ dự án luôn nêu riêng: kết luận nội dung của người kiểm, kết quả cổng, và những gì chưa kiểm (video, diễn xuất, thời lượng thật).

Trạng thái phát hiện, bảng phát hiện, khối Gate: `workflow/qc/STATUS_AND_GATES.md` (nguồn duy nhất).

## 4. Luật chung cho mọi bước

- **File là nguồn sự thật.** Mỗi bước đọc file của bước trước, không dựa vào trí nhớ hội thoại. Viết tập theo lô thì đọc lại các tập đã có từ file.
- **Quyết định đúng lúc.** IDEA có thể ngắn. Nhân vật phụ, twist, cảnh, thoại, số tập được phát triển ở bước có đủ thông tin để quyết định chúng. Không bắt bước sớm khóa điều bước sau mới biết (thiết kế không viết sẵn thoại, trừ một hai câu then chốt của mỗi cụm; chia tập không viết lại thiết kế).
- **Không quota.** Số cụm, số tập, số lượt đối đáp, số nhân vật, số lần đảo chiều do câu chuyện và thời lượng quyết định. Các con số trong DNA hay chuẩn kiểm là mô tả, không phải chỉ tiêu, trừ khi tài liệu đó ghi rõ là bắt buộc.
- **Không điền cho đủ.** Mục nào không có nội dung thật thì bỏ, không ghi "none", không bịa hành vi để lấp ô. Những bảng bắt buộc chỉ có: bảng cam kết IDEA, bảng phát hiện, khối Gate (vì người kiểm và công cụ đọc chúng).
- **Mỗi chỗ sửa đổi điều xảy ra trên màn hình**, hoặc chuyển nó đi. Đổi nhãn, thêm câu nói lại điều người xem đã nhận không tính là sửa; thêm một câu (thoại, giọng nội tâm, chữ trên màn hình) đưa tới người xem điều họ cần mà trang chưa cho là sửa. Cảnh đã dày: ưu tiên cắt, gộp, thay; thêm thì phải bỏ phần yếu hơn.
- **Người xem lần đầu** chỉ có điều thấy và nghe: hình, hành động, thoại, giọng nội tâm (`INNER V.O.`), âm thanh, chữ trên màn hình (`ON SCREEN`, `AUDIENCE CAPTION`); tiêu đề cảnh (trừ ánh sáng ngày hay đêm, họ thấy bằng hình), nhãn `FLASH`, tên/tuổi ở dòng giới thiệu, văn tả nội tâm, `> SCENE INTENT:` / `> HIDDEN FROM VIEWER:`, thiết kế chỉ người đọc thấy. Xuyên suốt phim họ phải hiểu điều đang xảy ra, mốc thời gian, luật đang chạy, điều nhân vật biết hay vừa nhận ra mà lựa chọn dựa vào; điều thiết kế cố ý giữ lại đến tập trả là bí ẩn hợp lệ. **Có kênh chưa phải đã tới:** điều đã tới khi, ở tập thiết kế định, người xem không biết thể loại không còn giữ được cách hiểu khác hợp lý (lần đầu hay lần nữa, hiện tại hay hồi tưởng, thật hay mơ). Kênh chọn theo hiệu quả, không theo bối cảnh hay thể loại; kể bằng hình không có nghĩa ít thoại.
- **Người kiểm độc lập** là một phiên/agent mới, chưa thấy hội thoại của người viết, không nhận lời tự đánh giá của người viết. Người kiểm không sửa file của truyện; nó tự viết báo cáo của mình. Người viết không sửa, không chép lại báo cáo của người kiểm.
- **Đọc trọn.** Người kiểm đọc từng file tập (không chỉ một file ghép dài, vì công cụ đọc có thể cắt cụt) và ghi trong báo cáo đã đọc những file nào.
- Trao đổi với chủ dự án bằng tiếng Việt; mọi sản phẩm kịch bản (thiết kế, nhân vật, tập) bằng tiếng Anh Mỹ tự nhiên.
- Chỉ viết kịch bản: không làm shot list, storyboard, prompt ảnh/video.

## 5. Thư mục của một lượt chạy

```
runs/<slug>/
  input.md                 IDEA nguyên văn
  run.json                 DNA chính và `dna_roles` (vai trò, đường dẫn + mã băm), thời lượng đích, model
  00-intake.md
  01-story-design.md
  characters.md
  mechanics.md             hồ sơ cơ chế đặc biệt (chỉ khi thiết kế ghi `Special mechanism: yes`)
  02-episode-plan.md
  episodes/ep01.md …
  final script.md          bản hiện hành, có Scene Intent trong cảnh; cùng characters.md là đầu vào nội dung của khâu video (khâu đó không nhận mechanics.md)
  handover.json            mã băm bàn giao, chỉ có khi hai cổng mở (gate.py assemble ghi; không sửa tay)
  draft-1/                 bản đầu, đóng băng (viewer/: bản người xem, không có Scene Intent)
  runtime.md
  qc/design-check.md, design-recheck-1.md, script-qc.md, reader-a.md, reader-b.md, script-recheck-1.md
  FIX-LOG.md               người viết ghi: mã lỗi → đã sửa gì → ở đâu
  export/<Title>-Full-Script.md
  REPORT.md
  .gate/                   niêm phong (không sửa tay)
  .runner/dna/             trích nguyên văn DNA theo vai trò và bước (tools/dna.py stage-files sinh lại mỗi lần; không sửa tay)
```

## 6. Hai cách chạy

- **Tương tác** (chủ dự án gõ trong phiên mở ở thư mục workflow): xem `CLAUDE.md`. Người kiểm độc lập là Agent mới (không fork); kiểm lại bằng SendMessage tới chính agent đó.
- **Tự động** (để thử nghiệm và so sánh): `python -B -I tools/run.py <slug> --idea <file> [--minutes 30-40]`. Mỗi bước là một lần gọi Claude Code headless với ngữ cảnh mới; kiểm lại dùng `--resume` vào đúng phiên của người kiểm. Runner niêm phong báo cáo ngay sau lượt của người kiểm, trước khi người viết chạy.
