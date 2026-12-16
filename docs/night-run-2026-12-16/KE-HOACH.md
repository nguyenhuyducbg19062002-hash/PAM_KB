# Ca chạy đêm 16/12/2026 — kế hoạch

Nhánh: `night-run/pam-studio-drama-30prompts-20261216` (PAM_KB và Studio_tool). Mục tiêu: 1 phim drama gốc → đúng 30 prompt video ≤15s trong bộ 6 file Omni, đã qua kiểm contract, sẵn để Studio_tool đưa lên Flow.

## Quyết định chính

- **Không sửa engine** (`engines/` bị khóa hash R-DEV-1/R-DEV-9). Chất lượng prompt được điều khiển qua: kịch bản, spec địa điểm/đạo cụ (prompt ảnh tham chiếu), STAGING (tọa độ, trục), plan từng cảnh — đúng các chỗ app giao cho Claude.
- **"App mới" = bộ kiểm contract + giao file** `docs/qa/flow_contract.py` (+ test). Contract được ép bằng code, không viết thành văn: đủ 6 file, prompt đánh số liền 1..N, txt = xlsx, mọi `@ID` được khai báo và được đính kèm (không thiếu, không thừa ảnh), mỗi segment có ảnh bối cảnh `LOC-`, thời lượng ∈ {4,6,8,10,15}s (Flow/Vidora), timeline liền mạch và còn khung giữ cuối, mỗi block có cỡ cảnh + hành động, đủ cận mặt; cảnh báo khi vào bối cảnh mới mà không mở bằng cỡ rộng, khi dùng từ vị trí mơ hồ. Chỉ giao (chép nguyên tử + MANIFEST.sha256) khi đạt; chạy lại ra giống từng byte.
- **Không render thật trên Flow** trong đêm (tốn credit, cần tài khoản đăng nhập — việc hướng ra ngoài). "Thử nghiệm" = dựng nhiều biến thể plan cho cùng cảnh qua engine thật + gate thật + chấm mù độc lập.

## Thứ tự và người làm (≤ 10 AI)

| Bước | Việc | Ai | Nghiệm thu |
|---|---|---|---|
| 1 | Tiến trình đang chạy, nhánh Git | Lead | không job nào ghi vào repo; nhánh tạo ở cả 2 repo |
| 2 | Kế hoạch (file này) | Lead | — |
| 3 | ARCHITECTURE.md (Mermaid + Codebase Map) + test tự đồng bộ cho 2 repo | Agent 2 | test pass; đổi tên 1 path trong map → test fail |
| 4a | Studio_tool → Flow, IDEA 38, lỗi vặt cũ, tài liệu Veo/Flow | Agent 3 | báo cáo có trích file:dòng + URL |
| 4b | Thử ≥ 3 cách viết plan/prompt không gian cho cảnh pilot, chấm mù, giữ cách thắng | Agent 4 (+ 1 giám khảo mù) | biến thể thắng qua mọi gate; lý do bỏ/giữ ghi lại |
| 5a | Kịch bản drama gốc 6 cảnh (~30 segment) | Agent 5 | đúng INPUT-FORMAT, đủ cận mặt / chuyển cảnh / đoạn không thoại |
| 5b | Cài app: setup-check + selftest engine + test bộ kiểm contract | Lead | SELFTEST PASSED; test bộ kiểm (cuối ca: 22/22) |
| 5c | Chạy pipeline Omni tới EXIT 0, đủ 30 segment, xuất 6 file, kiểm contract `--expect 30`, giao | Lead + Agent 6 (plan các cảnh còn lại) | flow_contract ĐẠT |
| 6 | Kiểm thử: unit, selftest, contract, chạy lại (idempotency) | Agent 7 | có lệnh + output |
| 7 | Chấm chéo kỹ thuật: code/test/sơ đồ/quy chuẩn/git | Agent 8 | danh sách lỗi đã sửa |
| — | Báo cáo cuối | Lead | chỉ sau bước 6–7 |

**Loại agent** khi: sai logic/format, lệch trục hoặc vị trí đồ vật giữa các ảnh, không thử/lọc cách kém, làm fail test, viết lan man trái `quychuan moi`. Thay bằng slot dự phòng, ghi lý do vào báo cáo.

## Đầu ra để duyệt sáng mai

- `docs/night-run-2026-12-16/output/` — 6 file + MANIFEST.sha256; `kich-ban/` — kịch bản + nhân vật gốc.
- `docs/night-run-2026-12-16/BAO-CAO.md` — báo cáo cuối.
