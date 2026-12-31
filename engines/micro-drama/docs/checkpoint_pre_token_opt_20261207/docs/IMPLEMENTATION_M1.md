# Triển khai M1: chuyển giao mục `kiểm ở bước sau` (22/11/2026)

Nguồn: `docs/ROOT_CAUSE_AND_DYNAMIC_QC_AUDIT.md` RC4 và M1. Chỉ làm giai đoạn 1; M2–M5, D1–D4 chưa làm.
Không đổi: DNA V1.1, chuẩn V1.4, `ADAPTER.md`, `runs/` (mã băm `seals.json` và năm báo cáo QC của r020 được kiểm trước và sau: giống hệt).

## File đã sửa

| File | Thay đổi |
|---|---|
| `tools/gate.py` | Lệnh mới `carry <run>`: liệt kê mục có trạng thái mới nhất `kiểm ở bước sau` qua **mọi** niêm phong thiết kế, đọc lại từ báo cáo đã niêm phong (đối chiếu mã băm). `check --gate script` đóng khi: (a) một mục mang sang không có dòng cùng mã O# trong bảng phát hiện của `qc/script-*.md`; (b) dòng đó trả lời bằng trạng thái khác `đã kiểm` / `phải sửa` / `cần xác minh` / `đã sửa`; (c) dòng đóng mục (`đã kiểm`, `đã sửa`) không nêu tập của mục gốc, hoặc không có trích dẫn nguyên văn ≥ 3 từ tìm thấy trong file tập đó. `seal` báo trước các lý do này. Kiểm thiết kế: dòng `kiểm ở bước sau` thiếu `Bước kiểm` là lỗi định dạng. Mục có `Bước kiểm` chỉ ghi việc sau kịch bản (storyboard/render/video…) được liệt kê, không bắt QC kịch bản trả lời |
| `workflow/stages/07-script-qc.md` | Bước đọc 6: trả lời từng mục mang sang theo mã, sau khi đã tự chấm và đối chiếu thiết kế; ba trạng thái được dùng; không `lựa chọn sáng tạo`, không hoãn tiếp; vế chỉ đo được ở video thì mở R# mới |
| `workflow/qc/STATUS_AND_GATES.md` | `đã kiểm` dùng được ở QC kịch bản cho mục O# mang sang; thêm mục "Mục mang sang" ở §2 |
| `workflow/WORKFLOW.md` §3 | Điều kiện cổng kịch bản ghi thêm mục mang sang |
| `workflow/stages/05-write.md` | Trỏ tới `gate.py carry` |
| `tools/run.py` | Dán đầu ra `gate.py carry` vào lời giao việc bước 7 và bước 5. Người kiểm nhận phép kiểm và tiêu chí, không nhận báo cáo kiểm thiết kế (tránh bị kết luận cũ dẫn dắt) |
| `tests/test_tools.py` | 12 test mới (lớp `CarryOver`) |

## Bằng chứng lỗi cũ bị chặn

- Phát lại `check --gate script` trên r020 (chỉ đọc): **trước** `OPEN`; **sau** `CLOSED` với đúng ba lý do: O4 và O12 (từ `design-recheck-1.md`, bước 6–7), O5 (từ `design-recheck-2.md`, bước 7). O4 và O12 không còn được nhắc ở `design-recheck-2.md`; công cụ vẫn tìm ra vì lấy trạng thái mới nhất của từng mã qua mọi niêm phong.
- Cùng lỗi này có ở các lượt cũ: r015 (O11), r010 (O5, O8, O9). Cổng kịch bản của cả hai nay cũng đóng.
- Ca dương trên bản sao r020 (trong scratchpad, không phải `runs/`): thêm dòng O4 trích "Documented, Denise? Show me." (Ep22) và O5 trích một đoạn dòng nhật ký Ep21 thì được nhận. Dòng O12 chỉ ghi "Đạt." thì bị chặn.

## Test kỹ thuật

`python -B -I -m unittest discover -s tests`: 37/37 qua (25 cũ + 12 mới). `tools/dna.py lint-shared`: OK.
Các ca mới: thiếu dòng; xác nhận hình thức; trích dẫn không có trong kịch bản; trích đúng nhưng sai tập; trả lời bằng `lựa chọn sáng tạo` hoặc hoãn tiếp; `phải sửa` rồi `đã sửa`; mục bị bỏ khỏi lần kiểm lại sau; mục sau kịch bản; thiếu `Bước kiểm`; phát lại trên bản sao r020.

## Chưa kiểm được

- Chưa có lượt model nào chạy với thẻ 07 mới. Chưa biết người kiểm có trả lời O# thật hay chỉ điền cho qua cổng.
- Cổng chỉ kiểm hình thức của bằng chứng: có tập, có câu trích có thật. Nó không biết câu trích có chứng minh được tiêu chí không. Một dòng như "Dòng '…' có phản ứng ngay sau. Đạt" vẫn qua cổng.
- Trích dẫn ≥ 3 từ có thể khớp một cụm phổ biến. Ngưỡng này thấp có chủ ý, để không ép người kiểm trích dài.

## Rủi ro

- Thêm một nghĩa vụ cho người kiểm. Mỗi mục là một dòng trong bảng sẵn có, không thêm bảng hay vòng nào, nhưng QC có thể nặng thêm vì phải viết cho đủ.
- Người kiểm thiết kế có thể né bằng cách ghi `Bước kiểm` là "video" cho một mục văn bản. Mục đó khi ấy chỉ được liệt kê, không bắt trả lời. Thẻ 03 chưa đổi; luật cũ (`kiểm ở bước sau` ở thiết kế chỉ cho những gì phải có kịch bản mới đo được) vẫn là chốt chặn duy nhất.
- Không thấy rủi ro làm giảm sáng tạo: luật không đổi nội dung nào được viết, chỉ đòi trả lời phép kiểm đã hẹn.
