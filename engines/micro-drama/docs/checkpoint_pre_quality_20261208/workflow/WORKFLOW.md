# Workflow viết kịch bản micro drama dùng chung — v2.0-dev

Một workflow cho mọi thể loại. Workflow tổ chức quá trình sáng tác; **DNA của thể loại** (nạp từ `genres/`) quyết định cơ chế cảm xúc, kiểu nhân vật, xung đột, nhịp, cao trào và kết quả. File này và mọi file trong `workflow/` không chứa luật của thể loại nào (`tools/dna.py lint-shared` kiểm điều này).

Mục tiêu là một kịch bản cuốn hút, không phải một bộ file đủ mục. Mỗi bước chỉ tồn tại vì nó làm câu chuyện mạnh hơn hoặc bắt được lỗi mà bước sau không còn sửa rẻ được.

## 1. Thứ tự ưu tiên của nguồn

1. Chỉ dẫn mới, rõ ràng của chủ dự án trong phiên.
2. IDEA: lời hứa cảm xúc, những gì IDEA đã khóa, danh sách CẤM. Mục IDEA bỏ trống là phần mở cho người viết.
3. Các DNA đã nạp, theo vai trò (§1b), và `ADAPTER.md` của chúng: phần bắt buộc của DNA chính và DNA đồng chi phối, rồi chức năng đã chọn của DNA bổ trợ. DNA và adapter khác nhau thì DNA thắng.
4. File này và các thẻ bước trong `workflow/stages/`.
5. Chuẩn kiểm: `workflow/qc/GENERAL_QC.md` (lớp 1) và chuẩn QC lớp 2 do DNA khai báo. Chỉ người kiểm độc lập đọc chuẩn kiểm; người viết không biến chúng thành danh sách điền.

Nếu IDEA mâu thuẫn với cơ chế bắt buộc của DNA chính hoặc DNA đồng chi phối, hoặc một chỗ sửa phải đổi điều IDEA đã ghi: dừng và hỏi chủ dự án. Không tự làm mềm cho dễ đạt, không tự đổi IDEA.

## 1b. Nhiều DNA: vai trò, phối hợp, nạp chọn lọc

- **Vai trò** (bước 0, `00-intake.md` → `run.json`): `main` — DNA chính, đúng một (dòng `GENRE:`): DNA mang nguồn kỳ vọng lớn nhất **xuyên suốt** phim (hook, phần giữa, kết), xét bằng phép thử của chính các DNA; `co-dominant` — đồng chi phối, cốt lõi bắt buộc như DNA chính; `supporting` — bổ trợ, chỉ những chức năng thiết kế chọn, cốt lõi không áp; `shell` — lớp vỏ, không nạp, mô típ xử lý như lựa chọn sáng tạo dưới DNA chính.
- **Bản đồ lời hứa theo vai trò** (thiết kế, thẻ 01 "Phối hợp nhiều DNA"): mỗi DNA chính và đồng chi phối có lời hứa riêng mà IDEA đưa ra: kỳ vọng nó tạo, khoản trả của nó, chỗ trả. Vai trò chỉ quyết **thứ tự ưu tiên khi hai lời hứa tranh cùng một chỗ**, không quyết DNA nào được có cao trào. Đây không phải quota: không DNA nào buộc phải có cao trào, cảnh hay khoản trả tách riêng; một diễn biến có thể trả nhiều lời hứa cùng lúc. Lỗi là khi một lời hứa IDEA đưa ra không được trả bằng tác dụng cảm xúc của chính nó (chỉ còn làm phương tiện cho lời hứa khác), hoặc phần của một DNA chiếm chỗ lời hứa của DNA khác.
- **Xếp vai trò từ bản chất IDEA, trước khi xét pipeline có DNA cho thể loại đó không.** Vai trò do phép thử bản sắc của chính DNA quyết; chỗ DNA không tự phân vai trò thì theo các định nghĩa sau. Đồng chi phối: nguồn kỳ vọng của cả phim cần cốt lõi của thể loại đó. Một kết quả IDEA đòi (một kẻ phải trả giá, một bí mật phải lộ) là một chức năng; IDEA chỉ cần vài chức năng như vậy, hoặc tự đặt thể loại đó dưới động cơ của thể loại khác → bổ trợ. Lớp vỏ: **bỏ hẳn** yếu tố của thể loại đó (thay bằng một yếu tố trung tính, không phải một biến thể khác của cùng thể loại) mà lời hứa và cách truyện vận hành gần như không đổi. Thể loại chưa có DNA được xếp bằng đúng các định nghĩa này; chưa có DNA không phải lý do hạ vai trò, và không hạ vai trò để lượt chạy đi tiếp (chưa có DNA mà là chính hay đồng chi phối → dừng, thẻ 00). Không có trần cứng về số DNA đồng chi phối: mặc định là ít nhất mà vẫn giữ trọn lời hứa của IDEA.
- **Phối hợp** theo chức năng, không cộng dồn luật (thẻ 01 "Phối hợp nhiều DNA"). Pipeline tự phân định giao thoa bằng vai trò, phạm vi và cách triển khai; chỉ hỏi chủ dự án khi phải đổi điều IDEA hay chủ dự án đã ghi rõ, hoặc khi không giữ được IDEA.
- **Nguồn chuẩn duy nhất là toàn văn DNA đã duyệt.** Không có bản DNA rút gọn cố định. Mọi phần nạp chọn lọc là trích **nguyên văn** theo mã mục, cắt từ file đã kiểm mã băm (`tools/dna.py`), nên giữ nguyên nguyên lý, điều kiện, ngoại lệ và cường độ của mục được trích.
- **Nạp theo vai trò và nhiệm vụ của bước** (`tools/dna.py stage-files <run> <bước>`; bảng nạp: `load_at` của manifest cho DNA chính, `DEFAULT_ROLE_LOAD` của `tools/dna.py` cho vai trò khác): nhận diện bằng danh mục và phép thử trước khi nạp sâu (bước 0); toàn văn DNA chính và DNA đồng chi phối ở thiết kế, ở bước sửa thiết kế và ở hai bước kiểm; chia tập nhận nguyên văn các mục áp mọi tập cộng các mục phim đã chọn; viết và sửa kịch bản nhận các mục gắn với từng tập (`bind`). DNA bổ trợ: adapter cùng trích nguyên văn phép thử, phân tầng và các mục phim chọn ở thiết kế, chia tập và hai bước kiểm; ở bước viết chỉ các mục gắn với tập. Pack nào khai báo nạp toàn văn ở bước viết thì giữ nguyên.
- **Hồ sơ áp dụng DNA của phim** = các dòng `DNA-USE:` trong `## DNA` của thiết kế cộng cột `DNA (mục)` của bảng tập. Lựa chọn được làm một lần ở thiết kế, kiểm ở bước 3, rồi các bước sau dùng lại, không phân tích lại DNA. Người kiểm độc lập vẫn đọc toàn văn DNA chính và DNA đồng chi phối, và đọc được mọi mục của DNA bổ trợ theo chỉ mục, để bắt nguyên lý quan trọng bị bỏ sót.

## 2. Các bước

| # | Bước | Ai làm | Đầu vào chính | Đầu ra | Vì sao có bước này |
|---|---|---|---|---|---|
| 0 | Nạp | người viết | IDEA | `00-intake.md` | Biết rõ thể loại, DNA nào được nạp, IDEA đã khóa gì và để mở gì, trước khi quyết định bất cứ điều gì |
| 1 | Thiết kế truyện | người viết | IDEA, DNA | `01-story-design.md`, `characters.md`, `mechanics.md` (khi có cơ chế đặc biệt) | Chọn tình huống đáng khai thác và chuỗi lượt bên trong chúng; thiết kế cơ chế đặc biệt và bản đồ khai thác của nó; chọn mục DNA cho phim (`DNA-USE`); số tập chưa có ở đây |
| 2 | Chia tập và ngân sách thời lượng | người viết | bước 1, DNA | `02-episode-plan.md` | Cắt cụm thành tập khi dòng cảm xúc đã rõ; kiểm truyện có vừa thời lượng đích không trước khi viết |
| 3 | Kiểm thiết kế độc lập | **người kiểm mới** | IDEA, bước 1–2, DNA, chuẩn kiểm | `qc/design-check.md` | Lỗi thiết kế (nhân vật trung tâm bị động ở bước ngoặt, cụm lặp đứng yên, cú lật thiếu cơ sở) sửa ở thiết kế rẻ hơn sửa ở kịch bản |
| 4 | Sửa thiết kế + kiểm lại | người viết → cùng người kiểm | báo cáo bước 3 | file thiết kế đã sửa, `qc/design-recheck-1.md` | Một vòng sửa có phạm vi; kiểm lại đúng chuỗi bị ảnh hưởng |
| 5 | Viết tập | người viết, theo lô ≤ 5 tập | thiết kế đã qua cổng, các tập trước (đọc từ file), Map liên quan của các tập trước, DNA | `episodes/epNN.md`, `performance/epNN.md` | Viết hành động, đối đáp, phản ứng, chuyển biến; ghi ý nghĩa diễn xuất của các cảnh dễ hiểu sai ngay khi ý đồ còn nguyên (`workflow/PERFORMANCE_MAP.md`) |
| 6 | Ghép, đo, đóng băng | công cụ | các tập, Map | `final script.md`, `draft-1/` (kể cả `performance/`), `runtime.md` | Có một bản đầu bất biến để chấm và so sánh |
| 7 | QC kịch bản độc lập (2 lớp) | **người kiểm mới** | IDEA, `draft-1` (tập trước, Map sau), DNA, chuẩn kiểm | `qc/script-qc.md` | Chấm trải nghiệm người xem từ cảnh thật, không từ nhãn |
| 8 | Sửa kịch bản + kiểm lại | người viết → cùng người kiểm | báo cáo bước 7 | tập đã sửa, `qc/script-recheck-1.md` | Một vòng sửa đúng tầng; kiểm lỗi gốc, điểm Keep và tác dụng phụ |
| 9 | Xuất | công cụ + người viết | bản cuối | `export/` (kịch bản; Performance Map toàn phim nếu có), `REPORT.md` | Bàn giao, nói rõ cổng nào mở, cái gì chưa kiểm |

Chi tiết từng bước nằm trong `workflow/stages/`. Mỗi thẻ bước có một mục **Phần thể loại**: ở đó người làm đọc DNA đã nạp và làm đúng phần `ADAPTER.md` giao cho bước ấy.

## 3. Cổng

- **Cổng thiết kế** (trước mỗi lô viết, trước bước 7, 8b và 9): `python -B -I tools/gate.py check <run> --gate design`. Mở khi báo cáo kiểm thiết kế mới nhất đã niêm phong, `VERDICT: Đạt`, `REQUIRED-OPEN: 0`, `BLOCKING: none`, mọi trạng thái nằm trong danh mục, và không đầu vào nào (IDEA, nạp, đích, thiết kế) đổi sau lần duyệt cuối mà chưa được người kiểm đánh giá (`STATUS_AND_GATES.md` §6).
- **Cổng kịch bản** (trước bước 9): `--gate script`, cùng điều kiện cho `qc/script-*.md` (kể cả các tập, header và thiết kế), và mọi mục `kiểm ở bước sau` của kiểm thiết kế (`tools/gate.py carry`) đã được QC kịch bản trả lời theo mã O#, có tập và trích dẫn thật (`STATUS_AND_GATES.md` §2). Lượt chạy có Performance Map: thêm `performance/` vào các file được theo dõi, không có lỗi cấu trúc (`tools/perfmap.py lint`), và một báo cáo QC kịch bản đã niêm phong có `## Đối chiếu Performance Map` (`GENERAL_QC.md` §1c). Không xuất bản khi một trong hai cổng đóng.
- Mã thoát của `check`: 0 mở; 1 đóng vì mục mở, lỗi định dạng, căn cứ đóng mục chưa đủ; 2 đóng chỉ vì thay đổi chờ người kiểm đánh giá. Runner gửi phần đổi và quyết định của chủ dự án cho người kiểm đã ký; mỗi mục `phải sửa` có một vòng sửa; dừng hỏi chủ dự án khi một mục còn mở sau vòng của nó, khi một mục `cần xác minh` chưa có quyết định, hoặc khi một lượt kiểm không làm cổng tiến triển (`STATUS_AND_GATES.md` §4). Quyết định của chủ dự án chỉ ghi bằng `tools/gate.py decide` (§7).
- Cổng chỉ chứng minh thứ tự, nguồn gốc và rằng báo cáo đã niêm phong không còn mục mở. Nó không chứng minh kịch bản hay. Báo cáo cho chủ dự án luôn nêu riêng: kết luận nội dung của người kiểm, kết quả cổng, và những gì chưa kiểm (video, diễn xuất, thời lượng thật).

Trạng thái phát hiện, bảng phát hiện, khối Gate: `workflow/qc/STATUS_AND_GATES.md` (nguồn duy nhất).

## 4. Luật chung cho mọi bước

- **File là nguồn sự thật.** Mỗi bước đọc file của bước trước, không dựa vào trí nhớ hội thoại. Viết tập theo lô thì đọc lại các tập đã có từ file.
- **Quyết định đúng lúc.** IDEA có thể ngắn. Nhân vật phụ, twist, cảnh, thoại, số tập được phát triển ở bước có đủ thông tin để quyết định chúng. Không bắt bước sớm khóa điều bước sau mới biết (thiết kế không viết sẵn thoại, trừ một hai câu then chốt của mỗi cụm; chia tập không viết lại thiết kế).
- **Không quota.** Số cụm, số tập, số lượt đối đáp, số nhân vật, số lần đảo chiều do câu chuyện và thời lượng quyết định. Các con số trong DNA hay chuẩn kiểm là mô tả, không phải chỉ tiêu, trừ khi tài liệu đó ghi rõ là bắt buộc.
- **Không điền cho đủ.** Mục nào không có nội dung thật thì bỏ, không ghi "none", không bịa hành vi để lấp ô. Những bảng bắt buộc chỉ có: bảng cam kết IDEA, bảng phát hiện, khối Gate (vì người kiểm và công cụ đọc chúng).
- **Mỗi chỗ sửa đổi điều xảy ra trên màn hình**, hoặc chuyển nó đi. Đổi nhãn, thêm câu nói lại điều người xem đã nhận không tính là sửa; thêm một câu (thoại, giọng nội tâm, chữ trên màn hình) đưa tới người xem điều họ cần mà trang chưa cho là sửa. Cảnh đã dày: ưu tiên cắt, gộp, thay; thêm thì phải bỏ phần yếu hơn.
- **Người xem lần đầu** chỉ có điều thấy và nghe: hình, hành động, thoại, giọng nội tâm (`INNER V.O.`), âm thanh, chữ trên màn hình (`ON SCREEN`, `AUDIENCE CAPTION`); tiêu đề cảnh, nhãn `FLASH`, tên/tuổi ở dòng giới thiệu, văn tả nội tâm, Map, thiết kế chỉ người đọc thấy. Xuyên suốt phim họ phải hiểu điều đang xảy ra, mốc thời gian, luật đang chạy, điều nhân vật biết hay vừa nhận ra mà lựa chọn dựa vào; điều thiết kế cố ý giữ lại đến tập trả là bí ẩn hợp lệ. **Có kênh chưa phải đã tới:** điều đã tới khi, ở tập thiết kế định, người xem không biết thể loại không còn giữ được cách hiểu khác hợp lý (lần đầu hay lần nữa, hiện tại hay hồi tưởng, thật hay mơ). Kênh chọn theo hiệu quả, không theo bối cảnh hay thể loại; kể bằng hình không có nghĩa ít thoại.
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
  performance/ep01.md …     Performance Map, một file mỗi tập (lượt chạy có `"performance_map": 1` trong run.json)
  final script.md          bản hiện hành
  draft-1/                 bản đầu, đóng băng
  runtime.md
  qc/design-check.md, design-recheck-1.md, script-qc.md, script-recheck-1.md
  FIX-LOG.md               người viết ghi: mã lỗi → đã sửa gì → ở đâu
  export/<Title>-Full-Script.md, export/<Title>-Performance-Map.md (nếu có Map)
  REPORT.md
  .gate/                   niêm phong (không sửa tay)
  .runner/dna/             trích nguyên văn DNA theo vai trò và bước (tools/dna.py stage-files sinh lại mỗi lần; không sửa tay)
```

## 6. Hai cách chạy

- **Tương tác** (chủ dự án gõ trong phiên mở ở thư mục workflow): xem `CLAUDE.md`. Người kiểm độc lập là Agent mới (không fork); kiểm lại bằng SendMessage tới chính agent đó.
- **Tự động** (để thử nghiệm và so sánh): `python -B -I tools/run.py <slug> --idea <file> [--minutes 30-40]`. Mỗi bước là một lần gọi Claude Code headless với ngữ cảnh mới; kiểm lại dùng `--resume` vào đúng phiên của người kiểm. Runner niêm phong báo cáo ngay sau lượt của người kiểm, trước khi người viết chạy.
