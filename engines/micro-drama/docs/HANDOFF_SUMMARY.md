# HANDOFF SUMMARY — GEPA Studio, pipeline viết kịch bản micro drama — trạng thái 27/12/2026

Tài liệu tiếp quản cho phiên mới. Chỉ ghi trạng thái hiện hành. Bản cũ: `docs/history/`, không dùng làm chỉ dẫn.

## 1. Trạng thái

| Hạng mục | Trạng thái |
|---|---|
| Bản production | Thư mục `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`, nhánh `refactor/story-dna-v2`, tag `baseline-next-film-20261227` |
| DNA | Bảy DNA V2.1, đăng ký duy nhất ở `genres/DNA INDEX.md` |
| IDEA LAB | Owner đồng bộ riêng: Project Instructions V2.7, Master Prompt V2.6. Không nằm trong repo này |
| Test | 262 đạt; `tools/dna.py lint-shared` OK (đặt `PYTHONUTF8=1` khi chuyển hướng đầu ra) |
| Remote Git | **Chưa có.** Repo chỉ nằm trên máy này và trong các gói ZIP ở `D:\` |

**Bước tiếp theo duy nhất:** chờ IDEA mới của Owner rồi chạy phim production. Không audit, không sửa pipeline, không chạy lại phim cũ hay phim thử riêng.

## 2. Thay đổi được Owner duyệt từ 24/12/2026

- `3955811`: hai người đọc mới trong QC kịch bản (thẻ 07a).
- `3779c44`: kể dày hơn, đối đầu sâu hơn; bước sửa thiết kế xử lý NOTE về sức kéo.
- Commit mang tag ở trên:
  - `workflow/stages/02-episode-plan.md`: ước lượng trung thực; vượt ngân sách thì bỏ, gộp cụm ít giá trị thay vì nén cuộc đối đầu quan trọng.
  - Định hướng sáng tạo chung (mới mà gần, dễ hiểu mà khó đoán, sâu mà vẫn giải trí): nguồn duy nhất là `workflow/RETENTION.md`; `WORKFLOW.md`, thẻ 01, thẻ 07 và `GENERAL_QC.md` trỏ về hoặc khớp theo.

Hiệu quả của các thay đổi này lên chất lượng sáng tác **chưa được chứng minh**.

## 3. Mốc đối chiếu cho phim production tiếp theo

Bốn phim gần nhất, đích 30 phút, đều có hai cổng OPEN và đều làm **trước** các thay đổi của tag. Số phút là ước tính từ chữ, không phải thời lượng thật.

| | r120 | r121 | r122 | r123 |
|---|---|---|---|---|
| Kế hoạch tập (phút) | 30,0 | 30,0 | 30,0 | 31,5 |
| Bản viết đầu tiên, trước khi người viết tự cắt (phút) | 43,9 | 47,9 | chưa đo | 45,8 |
| Lời thoại bị cắt so với bản viết đầu tiên | 25% | 33% | chưa đo | 26% |
| Bản cuối (phút) | 33,0 | 32,8 | 39,5 | 32,9 |
| Từ lời nói mỗi phút, bản cuối | 69 | 74 | 64 | 68 |

Phim tiếp theo xem hai việc, bằng file có sẵn và không gọi thêm model:

1. **Episode Plan:** độ dài bản viết đầu tiên, phần lời thoại bị cắt, và các cuộc đối đầu quan trọng còn nguyên lượt hay không. Bản viết đầu tiên chỉ có trong log của runner (lần Write đầu của mỗi tập).
2. **Định hướng sáng tạo:** nét riêng của IDEA còn sống trong tình huống nào; đoạn nào người xem lần đầu (`qc/script-qc.md`) muốn lướt hay đoán trước; chiều sâu tới qua tình huống hay qua lời giảng.

Các con số để so sánh, không phải chỉ tiêu; một phim chưa đủ để kết luận. Lỗi của phim ghi tiếp vào `docs/HO_SO_NGHIEN_CUU_QC.md`.

## 4. Khi Owner gửi IDEA

1. Đọc `CLAUDE.md`, rồi `workflow/WORKFLOW.md`. Theo lệnh của Owner ngày 21/12/2026: chạy một mạch bước 0–9, không dừng ở cổng thiết kế; STOP-REQUEST thật thì vẫn phải hỏi.
2. Chạy tự động: kiểm tài khoản CLI của runner và hạn mức trước, rồi chạy trong cửa sổ PowerShell riêng `python -B -I tools/run.py <slug> --idea <file>`; đợi bằng `--wait`.
3. Báo cáo theo mục "Báo cáo cho chủ dự án" của `CLAUDE.md`, thêm phần so với mốc ở mục 3.

## 5. Nguyên tắc còn hiệu lực

- Quản trị: `GEPA_PIPELINE_PRINCIPLES.md`. Hướng nghiên cứu đã đóng: `docs/HO_SO_NGHIEN_CUU_QC.md`, đọc trước khi đề xuất thay đổi.
- Không sửa `genres/*/` và `.gate/`. Commit chỉ khi Owner yêu cầu.
- Quyết định của Owner chỉ ghi bằng `tools/gate.py decide` với đúng lời Owner.
- Cổng mở không có nghĩa kịch bản hay.
