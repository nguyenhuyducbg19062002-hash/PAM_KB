# Thành phần: giữ lại, sửa đổi, thay thế, bỏ — và lý do

Hồ sơ quyết định khi tách workflow v2 khỏi bản cũ (11/2026). Kiến trúc hiện hành: `docs/ARCHITECTURE.md`, `workflow/WORKFLOW.md`.

`S/` = `short-drama/` (repo gốc) · `W/` = `writer-pipeline-v0.1/`. Bằng chứng chi tiết: `docs/AUDIT.md`.

## Giữ lại (gần như nguyên)

| Thành phần | Từ | Ở đâu trong bản mới | Lý do |
|---|---|---|---|
| `estimate_runtime.py` | `S/scripts/` | `tools/estimate_runtime.py` (trùng byte, sha `3215d362…`) | Trung lập, có test; hằng số vẫn là giả định |
| Trạng thái phát hiện 09/11, cấm hoãn, cấm hạ mức, bảng phát hiện, khối Gate | `R/CLAUDE.md` A.2, QC §8.1 | `workflow/qc/STATUS_AND_GATES.md` | Bằng chứng tốt nhất hiện có (idea015 mù: 8 mục mở so với 2) |
| Người kiểm là agent mới, không nhận lời tự đánh giá; tự viết báo cáo; người viết không chép lại | `S/` + `W/` | bước 3, 7 | Bắt lỗi reviewer cũ bỏ sót |
| Một vòng sửa + kiểm lại bởi cùng người kiểm; dừng hỏi nếu còn mở | `S/` CLAUDE.md A.3/B.3, `W/` §9 | bước 4, 8 | Wedding: bản sau sửa thắng 4/4 đọc mù |
| Mục `## Keep`, "lời thoại mẫu chỉ là gợi ý", kiểm mâu thuẫn mới trước khi dùng | `S/` CLAUDE.md B.3 | bước 7–8 | Chống làm yếu điểm mạnh và chép nguyên thoại sai ("Last time, you drove me there") |
| Viết theo lô ≤5, đọc lại tập trước từ file | `S/` | bước 5 | idea014 viết 20 tập trong 3 phút 35 giây không đọc lại |
| Seal + phát hiện QC cũ + kiểm báo cáo không bị sửa | `pipeline_gate.py` | `tools/gate.py` (rút gọn) | Chống các đường lọt đã thấy |
| Sáu câu hỏi không chuyên, bảng khoản bất công, "Payoff without loss", đối thủ chính phải cố giữ thế | `R/CLAUDE.md` A.2, `S/SKILL.md` /review | **chuyển vào pack** `genres/BATCONG_QUABAO/ADAPTER.md` §F | Hữu ích nhưng đặc thù thể loại |

## Sửa đổi

| Thành phần | Từ | Sửa thành | Lý do |
|---|---|---|---|
| Thiết kế theo cụm + chuỗi lượt | `W/` §5 | `workflow/stages/01-design.md`: bỏ "món nợ xuyên phim" và năm câu hỏi về "kẻ gây hại" khỏi phần chung; thêm phân bố thông tin/twist, nguồn xung đột thứ hai, cách thắng không lặp, cam kết IDEA | Giữ phương pháp đã thấy hiệu quả, làm nó trung lập thể loại |
| IDEA Commitments | `S/SKILL.md` /plan mục 11 | Bảng trong `01-story-design.md`; `outcome` = kết quả cho một nhân vật có tên (không mặc định là người gây hại); trạng thái giữ nguyên | Trung lập; giữ khả năng truy cam kết |
| Kiểm dàn ý độc lập | `R/CLAUDE.md` A.2 | Bước 3: đọc nội dung trước, nhãn sau; đối chiếu nhãn chỉ thêm/nâng; bắt buộc nêu 3 khoảnh khắc yếu nhất + kết luận từng cái; QC hai lớp | Bằng chứng: lối thoát "không phải lõi" nằm ngoài bảng (V0.2a); đối chiếu planning bắt 005-K1 |
| QC kịch bản | `S/` /review, `W/` §8 | Bước 7: đọc **từng file tập** (Read cắt file ghép dài ở 4/10 lượt), ghi `READ-COVERAGE`; hai lớp; hai pha | Hạ tầng + tách thể loại |
| Chia tập | `W/` §6 | Bước 2 có **ngân sách thời lượng theo cụm**; số tập là kết quả | idea014 đối đầu mỏng, Pilot B vượt 2× |
| Đo thời lượng | chạy một lần cuối (`W/`, Pilot B) | `gate.py runtime` sau **mỗi lô**, ghi đè `Est. Runtime`, dự phóng toàn phim, cảnh báo vượt/hụt 10% | Pilot B: nếu đo sau lô 1 đã thấy tỷ lệ 1,91 |
| Chuẩn QC V1.4 | luật chung của `S/` và `W/` | Chuẩn **lớp 2** của `BATCONG_QUABAO` (chép nguyên byte, mã băm); không áp cho thể loại khác | Chuẩn tự giới hạn ở §1 |
| `pipeline_gate.py` (38 KB, dựng lại tác giả từ log Claude Code) | `S/scripts/` | `tools/gate.py`: runner seal ngay sau lượt người kiểm; kiểm QC cũ, báo cáo bị sửa, mục mở, hạ mức, mã bị bỏ khỏi bảng | Đơn giản hơn; ở chế độ tương tác yếu hơn (xem OPEN_ISSUES) |

## Thay thế

| Bỏ | Thay bằng | Lý do |
|---|---|---|
| `/run` tính số tập, tầng phản diện, Toxic Core, tỷ lệ爽点/🔥/💰 ngay từ đầu | Bước 0 chỉ xác định thể loại, lời hứa, phần khóa/mở; quyết định chuyển về đúng bước | Khóa quá sớm (AUDIT 2.3) |
| `episode-directory.md` 13 trường/tập + `validate_contract.py` đếm nhãn | `02-episode-plan.md` một bảng 7 cột, mỗi ô một câu chức năng; không validator cấu trúc nội dung | Core Event thành thoại; lấp ô `none — …` |
| Pressure Profile 11 trường, 4 tầng phản diện, Social Field, Social Pressure Map, Pressure Debt Ledger 10 cột | Hồ sơ nhân vật bằng hành vi (chung) + quyết định DNA (pack): hệ sinh thái 4 nhóm, chỗ dựa, kế hoạch sụp đổ cho từng kẻ gây hại, cặp quả báo đối xứng; QC lớp 2 lập bảng khoản bất công **từ nội dung** | Giữ chức năng, bỏ kế toán; DNA V1.1 Phần I bỏ định mức cơ học |
| References `S/references/*` (13 file, phần lớn đặc thù thể loại, mâu thuẫn số học) | Không nạp. Phần trung lập cần thiết đã đưa vào thẻ bước; phần thể loại do DNA V1.1 đảm nhận | DNA đã duyệt là nguồn thể loại mới; tránh hai nguồn luật mâu thuẫn |
| Móc bắt buộc mọi tập, không 3 tập liền cùng loại | "Cuối tập có kết quả đáng hưởng hoặc điều cụ thể đáng chờ; không cắt ngay sau khi vừa giải quyết" (`W/` §6) | Không quota; DNA V1.1 bỏ "bắt buộc cliffhanger cuối mọi cảnh" |
| Thang "Bắt buộc / Để sau" của `W/` | Trạng thái 09/11 | `W/` lệch chuẩn QC thật |
| `CLAUDE.md` gốc tự nạp | `CLAUDE.md` riêng của thư mục phát triển (ngoài repo) + chế độ `[RUNNER STAGE]` | Phiên chạy thử không bị pipeline cũ chiếm |

## Bỏ, không thay

- `/start`, `/overseas`, `/compliance`, `paywall-design.md` (💰 chỉ là marker trong fork; không có bằng chứng giá trị).
- `/60`, Pressure Trace, Crowd Audit (không tạo quyết định sửa nào, `QC-AUDIT:16,103-111`).
- Yêu cầu ghi góc máy (QC §6.4: kịch bản không cần chứa mọi góc máy; góc máy để ở storyboard).

## Mới

| Thành phần | Vai trò |
|---|---|
| `genres/DNA INDEX.md`, `manifest.json`, `tools/dna.py` | Chọn và nạp đúng DNA, kiểm mã băm, dừng khi thể loại chưa có DNA |
| `ADAPTER.md` | Nối bước dùng chung với mục DNA; phân loại lỗi lớp 2 |
| `workflow/qc/GENERAL_QC.md` | QC lớp 1 trung lập (G1–G8) |
| `tools/dna.py lint-shared` + test cách ly | Chặn luật thể loại rò vào phần chung; chứng minh pack thứ hai không kéo file của pack khác |
| `tools/run.py` | Chạy tự động, mỗi bước một ngữ cảnh mới; người kiểm được `--resume` để kiểm lại đúng phiên của mình |
