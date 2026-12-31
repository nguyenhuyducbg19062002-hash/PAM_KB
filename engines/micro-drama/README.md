# Workflow viết kịch bản micro drama đa thể loại + DNA riêng — v2.0-dev

**Bản phát triển, chưa thay thế workflow đang dùng.** Không sửa `short-drama/` hay `writer-pipeline-v0.1/`.

- Một workflow dùng chung: `workflow/WORKFLOW.md` + thẻ bước `workflow/stages/`.
- DNA thể loại: đăng ký ở **`genres/DNA INDEX.md`**, nguồn duy nhất. Từ 20/12/2026 trỏ tới sáu DNA V2.1 ở `genres/V2.1/`; V2.0 ở `genres/V2/` và `genres/<MÃ>/` giữ V1 cho phim đã làm. Thêm một DNA: `docs/ADD_NEW_DNA.md`.
- QC hai lớp: `workflow/qc/GENERAL_QC.md` (chung) + chuẩn của DNA; trạng thái/cổng: `workflow/qc/STATUS_AND_GATES.md`.
- Công cụ: `tools/dna.py` (nạp DNA), `tools/gate.py` (cổng, thời lượng, đóng băng, ghép), `tools/run.py` (chạy tự động), `tools/estimate_runtime.py`.
- Ý nghĩa diễn xuất (từ 15/12/2026, phim mới): ghi chú `> SCENE INTENT:` / `> HIDDEN FROM VIEWER:` ngay trong cảnh của `final script.md`, chỉ khi trang chưa cho thấy đủ (thẻ 05). `final script.md` và `characters.md` là hai file nội dung giao cho khâu video. Phim làm trước đó giữ file `performance/` riêng trong thư mục của chúng; Seedance vẫn đọc được.

## Chạy

Tương tác: mở phiên Claude Code ở thư mục này, dán IDEA (thêm dòng `GENRE: <MÃ>` nếu muốn chỉ định). Xem `CLAUDE.md`.

Tự động:
```
python -B -I tools/run.py <slug> --idea <file IDEA> --minutes 30-40
python -B -I tools/run.py <slug> --idea <file IDEA> --until design     # chỉ tới cổng thiết kế
```
Kết quả ở `runs/<slug>/`; log ở `D:\MICRO_DRAMA_DNA_TEST_LOGS\<slug>\` (`status.json`: trạng thái hiện tại; `runner.log`; chi phí, request và hạn mức từng lượt, tách lượt hoàn tất / gián đoạn / phiên điều phối: `python -B -I tools/cost_report.py <slug> [--outer <bản ghi phiên>]`). Hết hạn mức 5 giờ: runner tự chờ tới lúc đặt lại rồi chạy tiếp; hạn mức 7 ngày: dừng, chạy lại đúng lệnh khi có hạn mức. Khi chạy tiếp, các lượt gọi đã xong của bước đang dở không bị gọi lại. Chờ runner mà không tốn token: `python -B -I tools/run.py <slug> --wait` (im lặng tới khi dừng hoặc xong).

Kiểm công cụ: `python -B -I -X utf8 -m unittest discover -s tests -v` (đặt `PYTHONUTF8=1`; console cp1252 làm 7 test runner lỗi mã hóa) và `python -B -I tools/dna.py lint-shared`.

## Tài liệu

| File | Nội dung |
|---|---|
| `docs/AUDIT.md` và các báo cáo có ngày | Hồ sơ lịch sử, không phải hướng dẫn hiện hành. Audit workflow hiện tại (giai đoạn A) |
| `docs/ARCHITECTURE.md` | Sơ đồ kiến trúc, ranh giới, dòng dữ liệu |
| `docs/COMPONENTS.md` | Giữ / sửa / thay / bỏ và lý do |
| `docs/ADD_NEW_DNA.md` | Thêm hoặc nâng phiên bản DNA: đặt file + một dòng trong `DNA INDEX.md` |
| `docs/P4_TOTAL_SIMPLIFICATION_REPORT.md` | Tinh gọn toàn bộ hai pipeline (P4): trước/sau, số đo, rủi ro |
| `docs/TEST_REPORT.md` | Kiểm thử đã chạy, chưa chạy, so sánh với workflow cũ |
| `docs/OPEN_ISSUES.md` | Vấn đề chưa giải quyết, quyết định chờ chủ dự án |
| `docs/QC_AUDIT_20261122.md` | Rà soát QC ba tầng (chung · DNA · IDEA), kiểm nạp DNA, chống làm mềm |
| `docs/IMPLEMENTATION_M1.md` | Giai đoạn 1 (M1): mục `kiểm ở bước sau` của kiểm thiết kế phải được QC kịch bản trả lời theo mã |
| `docs/IMPLEMENTATION_M2_M5.md` | Giai đoạn 2: sổ tổn thất, khoảnh khắc yếu ba câu hỏi, hai phép kiểm cú đảo chiều, thứ tự sửa logic, luật chuyển bước |
| `docs/T3_REPORT_20261122.md` | Phép thử T3: 2 lượt QC mới trên r020 draft-1, so với QC cũ; khuyến nghị K1–K5 |
| `docs/DNA_APPLICATION_AUDIT_20261122.md` | Hướng dẫn sáng tác nằm ở đâu (DNA / chung / lặp / mâu thuẫn); r020 đã dùng DNA thế nào; sửa: chỉ mục mục DNA, cột `DNA (mục)`, trích nguyên văn theo tập (`dna.py sections|excerpt|bind`) |
| `docs/DNA_CONFORMANCE_QC_20261122.md` | QC thiết kế kiểm việc làm đúng nguyên văn DNA (chọn module, từng vế, không nhận "tương đương", không biến tùy chọn thành bắt buộc); F.4 bỏ phần nới DNA-06.1 |
| `docs/DNA_PROPOSALS_20261122.md` | Đề xuất sửa DNA V1.1 (P1–P4), hồ sơ; đã duyệt và áp thành V1.2 |
| `docs/PERFORMANCE_MAP_AUDIT_20261202.md` | Audit: ý nghĩa diễn xuất bị mất ở đâu trong pipeline; nguyên nhân gốc theo đường đi dữ liệu |
| `docs/PERFORMANCE_MAP_ACCEPTANCE_20261202.md` | Nghiệm thu Performance Map: file đã sửa, fixture, thử tự sinh, QC ngữ nghĩa, bước 8, tương thích ngược, điều chưa xác minh |
| `docs/DNA_V1.2_SYNC_20261122.md` | Tạo DNA V1.2 (P1–P4) và đồng bộ workflow (W1, W2, ba điểm ADAPTER); trước/sau và kiểm kỹ thuật |
