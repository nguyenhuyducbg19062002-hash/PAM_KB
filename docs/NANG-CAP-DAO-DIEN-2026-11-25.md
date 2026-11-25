# Nâng cấp tư duy đạo diễn AI — 25/11/2026

Theo yêu cầu IT "Nâng cấp tư duy đạo diễn AI". Quyết định cuối của chủ app: **dùng cơ chế chọn góc máy có sẵn của engine gốc** (thiết kế cảnh ở STAGING: `turns` / `axis` / `setups` / `strategy` / `closest` / `details` / `end`; mỗi cut: `setup` / `purpose` / `turn` / `cutReason`; không bảng, không chỉ tiêu — xem `docs/dao-dien-hinh-audit-thiet-ke-2026-11-07.md` trong engine), chỉ nâng cấp trên nền đó.

Lịch sử: sáng 25/11 có thử một "bảng góc máy" (shotType → cỡ cảnh/máy cố định, gate chặn). Đã gỡ hoàn toàn vì đi ngược cơ chế gốc có số liệu: mặc định về máy tĩnh (lỗi 452/476 cut tĩnh của phim Bennett), chỉ tiêu "1 chuyển động/segment" (loại luật sếp đã gỡ vì ép đổi góc vô cớ), lệch với `closest`.

## Đã làm

### Engine — bản vá 4 file chữ (`docs/patches/engine-dao-dien-2026-11-25.patch`), không đụng code gate / planner / compiler
| File | Thay đổi |
|---|---|
| `references/director-craft.md` (mới) | Cách nghĩ đạo diễn trên đúng các trường gốc, viết lại bằng lời mình theo truyền thống Katz / Murch / Weston: câu hỏi của mỗi cut (`purpose`), thứ tự ưu tiên khi cắt (cảm xúc > chuyện > nhịp > mắt > hướng màn hình > không gian); chọn khung: cỡ cảnh = khoảng cách cảm xúc, dồn dần tới `closest`, người nói không mặc nhiên là chủ thể, quay lại `setups`, cảnh của ai, góc cao/thấp chỉ khi cảnh về quyền lực, máy chỉ chuyển động khi có thứ để đi theo, dùng `details`; nơi đổi hình (`cutReason`, split): cắt theo thay đổi ý nghĩ, giữ phản ứng ≥2s, giữ sau turn, phủ lời thoại dài; STAGING: tìm turn trước, cung cảm xúc, trục, vài set-up mỗi cái một việc, khoảng cách là quan hệ, hình kết; diễn xuất: động từ hành động, mục tiêu/chướng ngại, ẩn ý, lắng nghe, tay có việc thật, vị thế bằng sự tĩnh |
| `references/author-brief.template.md` | Bắt đọc `performance-direction.md` + `director-craft.md`; luật giọng = ≥2 chiều nghe được, đúng tên gate đọc (trước dạy "≥3 facet kể cả hơi thở", trái gate v4); "diễn đậm" → "đúng mức beat, chơi động từ"; cỡ cảnh dồn tới `closest`, chuyển động cần ~3s |
| `references/performance.md` | Trần segment theo `segment-length.json` (14s + 1s), bỏ "9s / 10s" cứng; nhịp 2–5s là nhịp thoại thường |
| `run-pipeline.mjs` (chỉ chữ giao việc) | STAGING: đường dẫn đầy đủ tới performance.md và bắt đọc `director-craft.md` mục 4; khối design gợi ý `emotion` (cung cảm xúc — trường engine đã nhận nhưng trước giờ không được yêu cầu); FIX: sửa mà giữ setup / purpose / turn / cutReason |

### App
- `technique-i2v-space-lock` viết lại theo cơ chế gốc (cut chọn set-up của cảnh, cỡ/chuyển động suy từ purpose và closest, không mặc định, không chỉ tiêu; bỏ "tách cut 3–5s" trái khung cut khóa). Bản cũ chưa sửa trong `data/rules.json` tự thay bằng bản mới (so hash).
- Bộ đó chỉ vào Omni (`OMNI_ONLY`), không vào Writer/Bridge/Idea/Meta; dự án mới không tick sẵn. CRAFT: phản ứng = một biểu cảm đọc được, chi tiết cơ mặt ≤1 lần/segment; `CRAFT_OMNI`: máy theo thiết kế cảnh của engine, danh sách CRAFT chỉ là từ vựng không phải mặc định, khung cut khóa, ngân sách thoại, đọc director-craft.
- Worker PLANS: đọc performance / performance-direction / director-craft; bỏ dòng `cd` về workspace chính của brief (làm trong bản sao). Hết log sai "Kiểu prompt: văn xuôi".
- Test: R-DEV-1 = bản gốc + `PATCH-DAO-DIEN.sha256`; R-DIR-6 (luật máy không vào khâu viết), R-DIR-7 (không ghim bảng góc máy, director-craft nạp ở brief / STAGING / worker).

## Đã kiểm
- `mvn package` 29/29 test; `--selftest` PASSED ở engine trong app và engine Desktop (đã đồng bộ, giống hệt).
- App thật: luật space-lock tự cập nhật, API bảng góc máy đã gỡ (404).

## Còn lại
1. Chạy thử 1 phim ngắn thật (~$25–30), so với phim cũ cùng kịch bản: số vòng FIX, chi phí, phân bố cỡ cảnh/chuyển động (`planning/FRAME-PROGRESSION-REPORT.md`), xem mù vài segment.
2. Cập nhật bản cài `D:\Dev\app test\Script-Studio-2` (Setup.exe mới) cho phần app; phần engine đã có hiệu lực ngay (app dùng engine Desktop).
