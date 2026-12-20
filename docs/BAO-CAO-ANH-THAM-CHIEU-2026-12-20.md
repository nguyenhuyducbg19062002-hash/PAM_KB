# Báo cáo: đủ ảnh tham chiếu + góc máy ảnh góc quay (Seedance) — 20/12/2026

Nhánh `seedance-anh-tham-chieu` trong `D:\IT\app\PAM_KB` (11 commit, **chưa push, chưa PR**). Spec: `docs/KE-HOACH-DU-ANH-THAM-CHIEU-2026-12-20.md`.
Quy trình RPI: nghiên cứu → spec v3 (2 agent chấm) → code từng commit nhỏ → verifier Playwright quay video → 2 agent chấm code → sửa theo chấm.

## Đã làm

### A. Đủ ảnh tham chiếu
| | Trước | Sau |
|---|---|---|
| Nhân vật / bối cảnh có trong cảnh mà quên khai ảnh | chỉ ghi chú chìm trong PENDING.md | engine **dừng** (lỗi RF-UNDECLARED), nói rõ thiếu mã nào. Đạo cụ vẫn tả bằng chữ (giữ luật 13/12) |
| Ảnh camcheck đã loại (nằm trong `_loi`) | vẫn bị đếm là "có ảnh" | không đếm; hiện nhóm **Ảnh sai, cần tạo lại** + rê chuột xem lý do |
| Ảnh góc quay mới, chưa qua kiểm góc máy | không ai biết | nhóm **Chưa kiểm góc máy** (so sha256 với kết quả camcheck; ảnh jpg/webp so theo mã) |
| Lời nhắc | kỹ thuật | "Đủ ảnh: X/7 clip · Còn N ảnh cần tạo, M ảnh cần tạo lại · Bước tiếp: mở Studio Tool → … → Chạy lại (tốn phí nhỏ)" |

Không thêm màn hình mới: sửa bảng "🔎 Kiểm trước khi render" có sẵn ở tab ④ Giao & Render.

### B. Góc máy (luật của đạo diễn, engine tự kiểm)
1. **Góc chính / góc phụ của bảng bối cảnh**: mỗi góc ≥ 2 mốc gọn trong khung, ống 50–90°, hai góc chung ≥ 1 mốc; góc phụ tạo từ mô hình 3D + sơ đồ máy (hết cảnh "sửa ảnh chính" ra ảnh lật).
2. **Mốc dài** (cửa kính, quầy, dãy tủ) khai hai đầu `span`: thấy một phần là tính có trong khung — hết báo nhầm "không thấy cửa kính".
3. **Khoá hướng máy của kịch bản** (`look_lock`, vd. "máy luôn nhìn ra cửa kính"): shot nào nhìn ngược bị chặn (CAM6).
4. **Ảnh góc quay theo từng shot**: phải giữ ≥ 2 mốc; nếu không, xoay 22,5° tìm góc giữ được (ghi lại "đã xoay"); vẫn không được thì: cận cảnh bỏ ảnh góc (giữ bảng bối cảnh), shot trung/toàn bị chặn (CAM7). Miễn luật khi lặp đúng góc bảng bối cảnh đã duyệt với mốc dài ở giữa khung.

## Kiểm tra (không tốn phí)
- **Build + 166 test backend: đạt** (1 test bỏ qua có sẵn từ trước). Thêm 3 file test: `SeedanceReferenceGapsTest`, `RenderLedgerReadinessTest`, `SeedanceCameraRulesTest` (dùng bố cục thật của phim LAST ORBIT).
- **Engine trên bản sao phim LAST ORBIT**:
  - bộ camera bảng bối cảnh gốc gây lỗi → bị chặn (7–8 lỗi);
  - bộ camera đã sửa → 7/7 clip xuất được;
  - 2 ảnh góc nhìn ngược (a2fd39, 409322) bị lỗi trong lần test thật → không còn tạo (cận cảnh bỏ ảnh góc);
  - 324ad9 (lật) → được xoay 22,5° về góc eb3168 (ra đúng ở test thật);
  - 1c30ed: giữ lại vì thấy cả cửa kính lẫn ghế; lần trước nó lật vì chép ảnh góc phụ bị lật — lỗi đó đã sửa ở gốc. **Cần xem lại khi tạo ảnh thật**;
  - thử `look_lock: north` → đúng 3 shot nhìn ngược bị chặn.
- **Verifier Playwright** (app thật, bản sao thư mục giao): loại ảnh eb3168 → bảng đổi 7/7 → 3/7 clip, hiện "Ảnh sai, cần tạo lại" kèm lý do "MIRRORED…". Kết luận tự động: **đạt**. Bằng chứng: `docs/qa/proof/2026-12-20-A2-lan2/` (ảnh chụp + `video-bang-kiem.webm` + `ket-qua.json`).

## Điểm 2 agent chấm
| | Spec v1 | Spec v2 | Code lần 1 | Sau khi sửa |
|---|---|---|---|---|
| Dev nhiều năm | 5 | 7,5 | 7,5 | đã sửa: lý do ảnh loại với tên có số/@, ảnh jpg/webp, cache sha256, verifier tự kết luận, test bỏ qua khi thiếu node |
| Đạo diễn | 6 | 7,5 | 8 | đã sửa: miễn luật chỉ với mốc dài chiếm ≥ 2/5 khung, góc bảng phải có ống kính, xoay tối đa 22,5° và có ghi lại, shot không ghi cast |

## Chưa làm / cần bạn quyết
- **Luật ảnh đạo cụ** (đạo diễn đề nghị: đạo cụ cầm tay ở ≥ 2 clip hoặc có cận cảnh thì có ảnh riêng): **chưa đổi**, vẫn theo luật 13/12, chờ bạn quyết.
- Để sau: câu "nền mờ, <mốc> phía sau bên trái/phải" cho cận cảnh không có ảnh góc; thử dời máy 0,75 m trước khi bỏ ảnh góc; nút "Kiểm lại ảnh" không gọi Claude; camcheck ảnh trạng thái nhân vật (Mara gỡ phù hiệu); gom hàm trùng `wrap/bearing` giữa space3d.mjs và camera.mjs.
- File khoá Excel `~$…xlsx` của Word/Excel đang mở có thể hiện trong danh sách giao.
- Phim test-test cũ: cần chạy lại Seedance trong PAM (engine sẽ đòi sửa camera) rồi tạo lại góc phụ, bảng LOC, ảnh góc quay — tốn tiền nên chưa chạy.

## Cài đặt
PAM Studio đã đóng gói lại và cài đè vào `D:\APP_TEST\PAM-Studio` (dữ liệu giữ nguyên). Bộ cài: `D:\IT\app\PAM_KB\dist\PAM-Studio-Setup.exe`.
