# Workflow viết kịch bản micro drama dùng chung — v2.0-dev

Một workflow cho mọi thể loại. Workflow tổ chức quá trình sáng tác; **DNA của thể loại** (nạp từ `genres/`) quyết định cơ chế cảm xúc, kiểu nhân vật, xung đột, nhịp, cao trào và kết quả. File này và mọi file trong `workflow/` không chứa luật của thể loại nào (`tools/dna.py lint-shared` kiểm điều này).

Mục tiêu là một kịch bản cuốn hút, không phải một bộ file đủ mục. Mỗi bước chỉ tồn tại vì nó làm câu chuyện mạnh hơn hoặc bắt được lỗi mà bước sau không còn sửa rẻ được.

## 1. Thứ tự ưu tiên của nguồn

1. Chỉ dẫn mới, rõ ràng của chủ dự án trong phiên.
2. IDEA: lời hứa cảm xúc, những gì IDEA đã khóa, danh sách CẤM. Mục IDEA bỏ trống là phần mở cho người viết.
3. DNA của thể loại đã nạp (toàn văn) và `ADAPTER.md` của nó. DNA và adapter khác nhau thì DNA thắng.
4. File này và các thẻ bước trong `workflow/stages/`.
5. Chuẩn kiểm: `workflow/qc/GENERAL_QC.md` (lớp 1) và chuẩn QC lớp 2 do DNA khai báo. Chỉ người kiểm độc lập đọc chuẩn kiểm; người viết không biến chúng thành danh sách điền.

Nếu IDEA mâu thuẫn với cơ chế bắt buộc của DNA, hoặc một chỗ sửa phải đổi điều IDEA đã ghi: dừng và hỏi chủ dự án. Không tự làm mềm cho dễ đạt, không tự đổi IDEA.

## 2. Các bước

| # | Bước | Ai làm | Đầu vào chính | Đầu ra | Vì sao có bước này |
|---|---|---|---|---|---|
| 0 | Nạp | người viết | IDEA | `00-intake.md` | Biết rõ thể loại, DNA nào được nạp, IDEA đã khóa gì và để mở gì, trước khi quyết định bất cứ điều gì |
| 1 | Thiết kế truyện | người viết | IDEA, DNA | `01-story-design.md`, `characters.md` | Chọn tình huống đáng khai thác và chuỗi lượt bên trong chúng; số tập chưa có ở đây |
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
- **Mỗi chỗ sửa đổi điều xảy ra trên màn hình**, hoặc chuyển nó đi. Đổi nhãn, thêm câu giải thích không tính là sửa. Cảnh đã dày: ưu tiên cắt, gộp, thay; thêm thì phải bỏ phần yếu hơn.
- **Người kiểm độc lập** là một phiên/agent mới, chưa thấy hội thoại của người viết, không nhận lời tự đánh giá của người viết. Người kiểm không sửa file của truyện; nó tự viết báo cáo của mình. Người viết không sửa, không chép lại báo cáo của người kiểm.
- **Đọc trọn.** Người kiểm đọc từng file tập (không chỉ một file ghép dài, vì công cụ đọc có thể cắt cụt) và ghi trong báo cáo đã đọc những file nào.
- Trao đổi với chủ dự án bằng tiếng Việt; mọi sản phẩm kịch bản (thiết kế, nhân vật, tập) bằng tiếng Anh Mỹ tự nhiên.
- Chỉ viết kịch bản: không làm shot list, storyboard, prompt ảnh/video.

## 5. Thư mục của một lượt chạy

```
runs/<slug>/
  input.md                 IDEA nguyên văn
  run.json                 thể loại, DNA đã nạp (đường dẫn + mã băm), thời lượng đích, model
  00-intake.md
  01-story-design.md
  characters.md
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
```

## 6. Hai cách chạy

- **Tương tác** (chủ dự án gõ trong phiên mở ở thư mục workflow): xem `CLAUDE.md`. Người kiểm độc lập là Agent mới (không fork); kiểm lại bằng SendMessage tới chính agent đó.
- **Tự động** (để thử nghiệm và so sánh): `python -B -I tools/run.py <slug> --idea <file> [--minutes 30-40]`. Mỗi bước là một lần gọi Claude Code headless với ngữ cảnh mới; kiểm lại dùng `--resume` vào đúng phiên của người kiểm. Runner niêm phong báo cáo ngay sau lượt của người kiểm, trước khi người viết chạy.
