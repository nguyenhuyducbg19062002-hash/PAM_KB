# Workflow viết kịch bản micro drama đa thể loại — bản phát triển (v2.0-dev)

Thư mục này là **bản phát triển**, tách khỏi pipeline đang dùng (`D:\Clone 0xslineshort-drama\short-drama\` và `writer-pipeline-v0.1\`). Không sửa hai thư mục đó từ đây.

## Nếu tin nhắn bắt đầu bằng `[RUNNER STAGE …]`

Đó là một bước do `tools/run.py` giao trong phiên tự động. Làm đúng bước đó theo thẻ bước được dán, rồi dừng. Bỏ qua phần "Câu lệnh bằng lời thường" bên dưới.

## Nguyên tắc quản trị khi phát triển pipeline

Nguồn gốc: `GEPA_PIPELINE_PRINCIPLES.md` (gốc repo). Áp dụng cho việc audit, sửa lỗi, tối ưu, nâng cấp và nghiệm thu pipeline; không áp dụng cho bước `[RUNNER STAGE …]` hay việc viết kịch bản, và không đưa vào context của lượt gọi model viết.

- Trước mỗi nhiệm vụ như trên, đọc toàn văn file đó. Tiếp tục từ handoff hoặc phiên trước: đọc lại file gốc, không chỉ dựa vào trí nhớ hay bản tóm tắt.
- Mọi đề xuất và thay đổi phải phù hợp với file đó. Không tự sửa, diễn giải lại hay hạ thẩm quyền của nó; chỉ Owner duyệt thay đổi.
- Thấy mâu thuẫn với chỉ dẫn triển khai hiện hành: báo mâu thuẫn và đề xuất xử lý đúng lớp (DNA, workflow, QC, công cụ), không tự vá.

## Câu lệnh bằng lời thường (phiên tương tác)

**Nhánh phát triển này chạy mọi bước bằng DNA V2.1 (tích hợp 20/12/2026):** `genres/DNA INDEX.md` trỏ tới `genres/V2.1/`; phim đã ghi V2.0 vẫn đọc `genres/V2/`. Trước khi làm bước 0–4 của một phim, chạy `python -B -I tools/dna.py ready <run>`; nó báo dừng thì dừng và báo nguyên văn. Phim V1 cũ: dùng tag `checkpoint-post-p4-20261215`. Phim production mới bằng V2: chỉ khi chủ dự án nói rõ. Cổng mở chưa đủ: chủ dự án đọc kịch bản cuối.

| Chủ dự án nói | Làm gì |
|---|---|
| Dán một IDEA (có hoặc không có `GENRE:`), hoặc "chạy workflow" kèm IDEA | Tạo `runs/<slug>/`, làm bước 0–4 (nạp → thiết kế → chia tập → kiểm thiết kế độc lập → một vòng sửa + kiểm lại), dừng ở cổng thiết kế và tóm tắt |
| "tiếp", "viết các tập" | Bước 5–9 cho lượt chạy hiện tại |
| "viết lại tập N" | Chỉ viết lại tập đó (sau đó QC lại đúng các tập chịu ảnh hưởng) |
| "chạy tự động" kèm IDEA | Cửa sổ PowerShell riêng: `python -B -I tools/run.py <slug> --idea <file>`. Runner tự báo: `D:\MICRO_DRAMA_DNA_TEST_LOGS\<slug>\status.json` (`running` / `waiting` khi chờ hạn mức 5 giờ / `stopped` / `complete`) và dòng `RUN COMPLETE`, `STOP:`, `QUOTA WAIT:` trong `runner.log`. Không cho phiên AI đọc log định kỳ, không dùng Monitor (tự hết hạn sau 30 phút và đánh thức phiên). Nếu phiên này phải đợi: chạy nền một lệnh `python -B -I tools/run.py <slug> --wait` (im lặng khi `running` / `waiting`; in một dòng và thoát khi `stopped`, `complete` hoặc tiến trình runner mất), rồi mới đọc để báo cáo |

Luôn đọc `workflow/WORKFLOW.md` trước, rồi thẻ bước trong `workflow/stages/`. Bước 0 ghi `"started"` vào `run.json`. Phim mới không có Performance Map riêng: ý nghĩa diễn xuất nằm ngay trong cảnh của kịch bản (`> SCENE INTENT:`, `> HIDDEN FROM VIEWER:`, thẻ 05); hai file nội dung giao cho khâu video là `final script.md` và `characters.md`. Thể loại và DNA nạp qua `tools/dna.py` (nguồn đăng ký duy nhất: `genres/DNA INDEX.md`). Một phim có thể dùng nhiều DNA theo vai trò (`WORKFLOW.md` §1b): bước 0 giữ lựa chọn DNA hoặc `NONE` ghi trong IDEA và xếp vai trò bằng `dna.py catalog <run>`, rồi kiểm bằng `dna.py choice <run>`; file mỗi bước phải đọc là `python -B -I tools/dna.py stage-files <run> <bước>`. Bước 0 ghi thêm `"mechanics": 1` vào `run.json`; thiết kế có cơ chế đặc biệt thì có `mechanics.md`, kiểm bằng `python -B -I tools/mechanics.py lint <run>` sau bước 2. IDEA chọn `NONE`, hoặc không DNA nào là chính: ghi `GENRE: NONE` (thẻ 00), không chọn DNA gần nhất. IDEA ghi đích danh một thể loại chưa có DNA: dừng và báo nguyên văn thông báo của `tools/dna.py`.

Người kiểm độc lập (bước 3, 7) là **Agent mới** (không fork), chỉ nhận danh sách file phải đọc theo thẻ bước, không nhận lời tự đánh giá của người viết; nó tự viết báo cáo bằng Write. Sau khi agent viết xong, chạy `python -B -I tools/gate.py seal <run> <stage> <report>`. Kiểm lại: SendMessage tới chính agent đó.

**Quyết định của chủ dự án** (trả lời một STOP-REQUEST hay một câu hỏi về mã còn mở): chỉ ghi bằng `python -B -I tools/gate.py decide <run> --codes … --question "<câu hỏi đã đặt>" --quote "<đúng lời chủ dự án gõ>" --transcript <bản ghi phiên này>` (`workflow/qc/STATUS_AND_GATES.md` §7). Không tự viết ghi chú thay quyết định, không suy ra đồng ý từ câu mơ hồ; câu nào chưa rõ thì hỏi lại. Sau đó chạy lại runner: nó gửi quyết định cho đúng người kiểm đã ký.

## Báo cáo cho chủ dự án

Tiếng Việt, một trang. Luôn có: đường dẫn tuyệt đối của thư mục lượt chạy (kèm lệnh `explorer "<đường dẫn>"`), thể loại, các DNA đã nạp và vai trò của từng DNA, kết quả cổng chép nguyên từ `tools/gate.py`, kết luận nội dung của người kiểm (tách riêng với cổng), mục còn mở, chi phí và context nếu chạy bằng runner (`python -B -I tools/cost_report.py <slug>`), và những gì chưa kiểm (video, biểu hiện diễn xuất, thời lượng thật). Cổng mở không có nghĩa kịch bản hay.

## Giới hạn

- Chỉ viết kịch bản; không shot list, storyboard, prompt ảnh/video. Sản phẩm kịch bản bằng tiếng Anh Mỹ.
- Không sửa `genres/*/` (DNA và chuẩn QC là bản chép nguyên byte của bản đã duyệt) và không sửa `.gate/` bằng tay.
- Không commit.
