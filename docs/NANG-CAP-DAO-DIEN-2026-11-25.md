# Nâng cấp tư duy đạo diễn AI — 25/11/2026

Theo yêu cầu IT "Nâng cấp tư duy đạo diễn AI" + quyết định của chủ app: **góc máy do chủ app định sẵn, AI không tự chọn góc quay**.
Chưa chạy thử một phim thật (tốn ~$25–30): mới kiểm bằng test tự động và chạy giả trên phim mẫu.

## 1. Bối cảnh

- Engine 23/11 **không còn bước TIMING**: số giây của cut do code chia (`planner.mjs`), khung cut ở PLANS bị khóa. Tư duy nhịp cắt nằm ở STAGING (thiết kế cảnh) và PLANS (viết cut, `cutReason`, split).
- Trước nâng cấp, STAGING không bắt đọc tài liệu đạo diễn nào; worker PLANS không được bắt đọc `performance.md`; luật cũ/mới mâu thuẫn (9s ↔ 14s, "≥3 facet kể cả hơi thở" ↔ gate "≥2 chiều nghe được", "diễn đậm" ↔ performance-direction rev2, luật app "tách cut 3–5s" ↔ khung cut khóa…).

## 2. Đã làm

### Engine (bản vá, 12 file — `docs/patches/engine-dao-dien-2026-11-25.patch`)
| File | Thay đổi |
|---|---|
| `production-template/source/camera-grammar.json` (mới) | **Bảng góc máy** 16 tình huống → cỡ cảnh / máy / độ rung / vai set-up / góc thấp-cao; luật chung: máy chuyển động chỉ trên cut ≥3s, tối đa 1 cut chuyển động/segment, 2 cut liền nhau cùng set-up + cỡ cảnh → cảnh báo |
| `scripts/cameragrammar.mjs` (mới) | Điền size/camera/stability còn trống theo bảng; gate chặn giá trị ngoài bảng, thiếu `shotType`, sai vai set-up, máy chuyển động trên cut <3s, >1 cut chuyển động; cảnh báo góc thấp/cao, lặp khung; báo cáo `planning/CAMERA-GRAMMAR-REPORT.md` (số cut mỗi tình huống); phần brief |
| `scripts/gates.mjs` | Gọi gate bảng góc máy (chỉ khi phim có ghim) |
| `tools/build-input.mjs`, `tools/build-full-video-prompts.mjs` | Nạp ghim, điền theo bảng trước mọi kiểm tra, in cảnh báo, ghi báo cáo |
| `tools/pipeline.mjs` | AUTHOR-BRIEF in mục "Camera grammar" (bảng + cách chọn tình huống) |
| `tools/scene-staging.mjs`, `run-pipeline.mjs` | STAGING bắt đặt tên set-up theo vai A/B/C/D/E/I (+ số), có A; lời giao việc STAGING trỏ `director-craft.md` mục 4; FIX nhắc giữ ý đồ (purpose/turn/shotType); selftest tắt ghim cho phim mẫu (plan mẫu viết trước bảng) |
| `references/director-craft.md` (mới) | Cách nghĩ đạo diễn (viết lại bằng lời mình, theo truyền thống Katz / Murch / Weston): câu hỏi của mỗi cut, thứ tự ưu tiên khi cắt (cảm xúc > chuyện > nhịp > mắt > hướng màn hình > không gian), cắt theo thay đổi ý nghĩ, giữ phản ứng, diễn bằng động từ hành động + mục tiêu/chướng ngại/ẩn ý/lắng nghe/vị thế, dựng cảnh ở STAGING, ví dụ chọn shotType |
| `references/author-brief.template.md` | Bắt đọc `performance-direction.md` + `director-craft.md`; luật giọng = ≥2 chiều nghe được (đúng gate); "diễn đậm" → "đúng mức beat, chơi động từ"; dòng size/camera nhường bảng góc máy |
| `references/performance.md` | Trần segment theo `segment-length.json` (14s+1s), bỏ "9s/10s" cứng |
| `tools/camera-grammar-test.mjs` (mới) | 19 kiểm tra đơn vị |

Phim đang làm dở (không có `source/camera-grammar.json`) chạy y như cũ.

### App
- `CameraGrammarStore` + API `/api/camera-grammar` (GET/PUT/reset) + **nút 🎥 Bảng góc máy** (sửa bảng dạng bảng, kiểm hợp lệ). Bảng của người dùng lưu `data/camera-grammar.json`, được đưa vào phim mới lúc tạo (phim đã có plan giữ bảng cũ).
- `RulesStore`: bộ `technique-i2v-space-lock` viết lại (theo bảng góc máy, bỏ "tách cut 3–5s", máy cố định là hợp lệ, dùng set-up B/C/D/E); bản cũ chưa sửa trong `data/rules.json` tự thay bằng bản mới (so hash). Bộ này chỉ vào Omni (`OMNI_ONLY`), không vào Writer/Bridge/Idea/Meta; dự án mới không tick sẵn. CRAFT: phản ứng = một biểu cảm đọc được, chi tiết cơ mặt tối đa 1 lần/segment; thêm `CRAFT_OMNI` (máy theo bảng, khung cut khóa, ngân sách thoại, đọc director-craft).
- `PipelineService`: worker PLANS được dặn đọc performance/performance-direction/director-craft, bỏ dòng `cd` về workspace chính trong brief, dùng shotType; hết log sai "Kiểu prompt: văn xuôi".
- Test: R-DEV-1 = bản gốc + `PATCH-DAO-DIEN.sha256`; thêm R-DIR-6 (luật máy không vào khâu viết), R-DIR-7 (bảng góc máy nối đúng chỗ). 29/29 test qua.

## 3. Đã kiểm
- `camera-grammar-test.mjs`: 19/19 · `--selftest` engine trong app và engine Desktop: PASSED · `mvn package`: 29/29.
- Bật bảng trên phim mẫu: gate bắt đúng plan cũ chọn góc tự do (thiếu shotType, handheld ngoài dòng, 2 cut chuyển động, push-in trên cut 2,5s…); STAGING dừng đúng khi set-up tên F/G; brief có bảng.
- App thật: API đọc/lưu/khôi phục bảng OK, bảng sai bị từ chối, luật space-lock trong `data/rules.json` tự cập nhật.

## 4. Còn lại
1. **Chạy thử 1 phim ngắn thật** (~$25–30) để đo: số lần FIX vì bảng, chi phí, phân bố tình huống trong `CAMERA-GRAMMAR-REPORT.md`, xem mù vài segment.
2. Cập nhật bản cài `D:\Dev\app test\Script-Studio-2` (dựng Setup.exe mới, cài /SILENT). Phần engine đã có hiệu lực ngay vì app dùng engine Desktop.
3. Sau chạy thử: chỉnh bảng (thêm/bớt dòng) nếu hình đều đều hoặc FIX nhiều.
4. Chưa làm: cập nhật số gate "24/25" trong contract.md, tài liệu cũ còn nhắc TIMING trong `docs/YEU-CAU-VA-LUAT-CODE.md` (số liệu lịch sử 21/11, giữ nguyên).
