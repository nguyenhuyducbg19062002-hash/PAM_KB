# Spec — Đủ ảnh tham chiếu + góc máy ảnh góc quay (Seedance) — 20/12/2026

> Trạng thái: **v3, chờ duyệt** (quy trình RPI). Điểm 2 người chấm: v1 dev 5 / đạo diễn 6 → v2 dev 7,5 / đạo diễn 7,5 → v3 sửa nốt các điểm còn lại (mục 6).
> Hai phần duyệt riêng: **A — đủ ảnh** (nhỏ, làm trước) và **B — góc máy ảnh góc quay** (engine). Không đụng Omni / Flow / Writer, không thêm lượt gọi Claude.

## 1. Vấn đề đã kiểm trên code

| # | Vấn đề | Bằng chứng |
|---|---|---|
| H1 | Nhân vật / địa điểm có trong hợp đồng cảnh nhưng không khai trong `references.json` → không có prompt ảnh; engine chỉ ghi *Notes*. | `run-v11.mjs:276-277` (phim `continuity: v1.1`, mọi phim mới qua preset); `cli.mjs:108-111` (đường cũ) |
| H2 | Bảng "🔎 Kiểm trước khi render" (tab Giao & Render) đếm ảnh bằng `Files.walk` cả thư mục con → ảnh camcheck loại, đã chuyển vào `Ảnh tham chiếu/_loi`, **vẫn được tính là có**; không có nhóm "ảnh sai"; lần chạy đầu "0/7" trông như lỗi. | `RenderLedger.readiness()` :300-356, `Seedance.sendBack` :278, `RenderBoard.vue` :70-87 |
| H3 | Engine không biết khoá hướng máy của kịch bản ("Camera always looks toward the window") → chọn góc ngược, ảnh sai. | phim test: view-a2fd39, view-409322; `camera.mjs` không có khoá hướng |
| H4 | Mốc chỉ là 1 điểm: cửa kính rộng 10 m bị coi là 1 chấm giữa → luật góc chính/phụ (mới thêm) có thể báo nhầm "ngoài khung" khi kính chiếm nửa hình. | `space3d.mjs` `boardFrame` |
| H5 | Ảnh góc quay theo shot (`view-*`, ảnh rộng 24 mm ≈ 74°) không có chuẩn "≥ 2 mốc gọn trong khung" → góc chỉ thấy 1 mốc vẫn được tạo, dễ lật. | phim test: view-1c30ed, view-324ad9 |

## 2. Phần A — Đủ ảnh (đề xuất làm trước)

**A1 — Engine:** nhân vật hoặc địa điểm không khai → lỗi `issue('RF-UNDECLARED', …)` cùng dạng các lỗi khác (exit 11, Claude thêm vào `references.json` theo brief có sẵn). Đạo cụ không khai giữ như cũ (engine tự tả bằng chữ — luật `textProps`), không tốn vòng sửa. Sửa ở `run-v11.mjs` và `cli.mjs` (cùng một dòng). Test Java gọi node theo mẫu `SeedancePropRuleTest`; cập nhật `PATCH-DAO-DIEN.sha256` + `make-engine-patch` (R-DEV-1/9).

**A2 — App, dùng bảng có sẵn (không thêm giao diện mới):**
- `readiness()` bỏ qua thư mục `_loi`; thêm `rejected`: ảnh trong `_loi` + lý do (`<ID>.ly-do.txt` của `sendBack`), **trừ mã đã có ảnh mới** ở thư mục gốc.
- Thêm nhóm **Chưa kiểm**: ảnh góc quay / góc chính / góc phụ chưa có kết quả camcheck (đọc `films/<slug>/work/camera-checks`, theo sha256) — không tính là đủ.
- Dự án Seedance: ẩn ô "Ảnh có X/Y" (bộ giao Seedance không có `reference-id-list.txt`).
- `RenderBoard.vue`: 4 nhóm *Đủ ảnh / Thiếu ảnh / Ảnh sai (cần tạo lại) / Chưa kiểm*; dòng đầu viết cho nhà sản xuất: "Đủ ảnh: X/Y clip. Còn N ảnh cần tạo, M ảnh cần tạo lại. Bước tiếp: mở Studio Tool → tạo các ảnh này → bấm Chạy lại (có gọi Claude kiểm ảnh mới, tốn phí nhỏ)." Không dùng chữ "Sẵn sàng làm video" (bảng không biết các chặn khác của engine). Khi chưa có ảnh nào: thêm "Bình thường: ảnh được tạo ở bước sau."
- Unit test `RenderLedgerReadinessTest`: ảnh trong `_loi` không tính; mã đã tạo lại rời nhóm sai; ảnh chưa camcheck vào nhóm Chưa kiểm.

## 3. Phần B — Góc máy ảnh góc quay (engine, duyệt riêng)

**B1 — Khoá hướng máy của kịch bản:** `layout.look_lock` (hướng la bàn ± 60°) chỉ khi kịch bản ghi rõ. Khoá là **bộ lọc trong code chọn góc** (`camera.mjs`), không phải lỗi giao Claude; lint chỉ kiểm `look_lock` hợp lệ (`space3d.mjs`) + một dòng trong brief. Ghi chú: khoá này làm cận cảnh người đứng ở cửa kính thành mặt nghiêng 3/4 — đúng ý kịch bản.
**B2 — Mốc lớn đo theo hai đầu:** landmark có `span: [[x1,y1],[x2,y2]]` (cửa kính, tường kính, quầy dài) — "thấy" khi ≥ 30% chiều dài nằm gọn trong khung; khoảng cách giữa các mốc đo từ **tâm phần nằm trong khung**. Áp cho góc chính/phụ (luật 20/12) và B3.
**B3 — Luật ảnh góc quay theo shot** (đo trên khung 74° của ảnh rộng; gọn trong 85% khung, ≥ 1,5 m, 2 mốc cách nhau ≥ 12°):
1. ≥ 2 mốc → đạt.
2. < 2 mốc → xoay tìm góc gần nhất ±22,5°, tối đa 2 bước (chưa dời vị trí); góc mới phải (a) cùng phía trục hai nhân vật, (b) mọi người của shot trong 85% khung, (c) hướng người so với máy lệch ≤ 15°, (d) trong khoá B1. Dò được → dùng, **viết lại câu camera của shot theo góc mới** (`cameraSentence`), ghi log.
3. Không dò được + shot cận (≥ 50 mm hoặc CU/MCU) → không tạo ảnh riêng: mượn ảnh góc hợp lệ cùng phía trục **lệch ≤ 45°**; không có → chỉ dùng góc chính cho vẻ ngoài + câu "nền mờ, <mốc> phía sau bên <trái/phải>" (tính bằng code).
4. Không dò được + shot trung/toàn → chặn, **gom mọi góc bị chặn vào một báo cáo** "cần đạo diễn" (một vòng sửa): thêm vật cố định thật của bức tường vào landmarks, hoặc bỏ góc ngược. Không bịa đồ vật.
Test: Java gọi node, fixture bố cục LAST ORBIT ở `backend/src/test/resources` (không đặt trong `engines/`, R-DEV-1): 4 trường hợp trên + 7 lỗi góc chính/phụ đã bắt 20/12; patch engine.

## 4. Commit nhỏ (nhánh `seedance-anh-tham-chieu`; `build.bat` = build giao diện + `mvnw package` (JUnit + luật lint) phải qua; tắt app 8097 trước)
0. Phần sửa góc chính/phụ đã làm hôm nay + `PATCH-DAO-DIEN.sha256` + `engine-tong-hop.patch/.stamp`.
1. A1 + test + patch. 2. A2 + test. — dừng, verifier phần A.
3. B2 + test + patch. 4. B1. 5. B3 + test + patch. — verifier phần B.
`ARCHITECTURE.md`: không có file/module mới → không phải thêm dòng (R-DEV-11).

## 5. Verifier (bước 4 RPI)
- `docs/qa/verify/` có `package.json` riêng (playwright, dùng Edge có sẵn `channel: 'msedge'`, không tải trình duyệt, không vào bản build frontend). Một script cho một mục đích: `verify-readiness.mjs` mở app 8097 → dự án test (trỏ vào **bản sao** thư mục giao) → tab Giao & Render → chụp + quay video bảng kiểm trước/sau khi chuyển 1 ảnh vào `_loi` của bản sao. **Chỉ đọc, không chạy lại Seedance** (chạy lại có gọi Claude: độ phủ, camcheck).
- Video vào `docs/qa/proof/<ngày>/`, thêm vào `.gitignore`.
- Phần B: chạy engine trên bản sao phim test (không tốn), so số lỗi / góc được dò lại; chưa tạo ảnh thật (tốn tiền — hỏi trước).

## 6. Đã sửa theo người chấm (v1 → v2)
- Dev: C1 sửa sai đường (`cli.mjs` → `run-v11.mjs`); bỏ trường `Project.refStatus`, file TINH-TRANG, giao diện mới ở OmniPanel (trùng `readiness()` / RenderBoard); đạo cụ không chặn (tránh tốn vòng Claude); test theo mẫu Java gọi node; verifier không chạy lại Seedance; Playwright tách package riêng; commit 0 gồm file patch.
- Đạo diễn: thêm khoá hướng máy (B1), mốc lớn (B2), luật số cho ảnh góc quay (B3), câu chữ trạng thái cho nhà sản xuất; đạo cụ chính đưa thành câu hỏi A3 (đụng quyết định chủ dự án 13/12).
- v3: chữ "Đủ ảnh" thay "Sẵn sàng"; "Chạy lại" ghi rõ tốn phí; nhóm Chưa kiểm; ảnh đã tạo lại rời nhóm sai; ẩn ô declared với Seedance; B1 là bộ lọc trong code; B2 đo tâm phần trong khung; B3 bỏ luật "quay lưng > 120°" (trùng 1-4), bỏ dời ô, mượn ảnh ≤ 45°, viết lại câu camera, gom báo cáo; fixture test ngoài engines/; verifier chạy trên bản sao; câu hỏi ảnh đạo cụ chính tách ra hỏi chủ dự án.
- Để sau: nút "Kiểm lại ảnh" không gọi Claude trừ camcheck ảnh mới; tên ảnh bằng chữ thường thay mã; kiểm ảnh nhân vật theo trạng thái (vd. @one-patch không khớp vai giữa các ô) — cần camcheck cho ảnh nhân vật, việc riêng.
