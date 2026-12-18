# Kế hoạch: luồng Seedance riêng + dựng không gian 3D + nâng cấp tạo ảnh Studio Tool (bản 2, 18/12/2026)

Nhánh `seedance-khong-gian-3d` (tách từ `nang-cap-seedance-2026-12-13`), thư mục làm việc `D:\Dev\PAM_KB-seedance`.

## 0. Đã chốt (18/12/2026)

| # | Câu hỏi | Chốt |
|---|---|---|
| 1 | Phạm vi | Chỉ luồng Seedance. **888API và Happywan sửa như nhau** (chung code, cùng cấu trúc làm AI); khác nhau chỉ ở route trong `config/routes.json`. Omni giữ nguyên. |
| 2 | Tách luồng | Seedance là luồng riêng: sửa Seedance không chạm Omni. |
| 3 | Duyệt ảnh không gian | **Chạy tự động**, không dừng chờ người duyệt. |
| 4 | Studio Tool | Thêm chế độ mới "PAM Seedance", không sửa luồng tạo ảnh cũ. |

## 1. Ý tưởng

Dựng không gian 3D của mỗi địa điểm **trước**, rồi mới "đặt máy" vào đúng không gian đó để tạo ảnh từng góc quay. Mỗi địa điểm có một bản gốc duy nhất, nên các cảnh khớp nhau: đồ vật không đổi chỗ, trái/phải không đảo.

Hướng này khớp cách làm đang được nghiên cứu cho video AI: dựng hoặc tái tạo cảnh 3D trước rồi chọn góc máy bên trong nó; tạo các khung "neo" nhất quán nhiều góc trước khi tạo video (VideoFrom3D, CineScene, 3D Scene Prompting).

## 2. Engine đã có sẵn (mở rộng, không làm lại — Charter 07)

| Có sẵn | Ở đâu |
|---|---|
| Bảng nhân vật 5 góc (char-board-5/v1), đổi trang phục bằng ảnh sửa | `src/references.mjs` |
| Bảng địa điểm 2 góc (env-board-2/v1), `layout.landmarks` có tọa độ | `src/references.mjs` |
| Mặt bằng tính bằng mét (`ground`), vị trí máy (`shots[].cam`), tính ai thấy ai / trái phải | `src/camera.mjs` |
| Bảng đạo cụ | `src/references.mjs` |

**Còn thiếu:** ảnh 3D toàn cảnh của địa điểm; ống kính / tiêu cự cho từng shot; kiểm trục 180° và lệch góc 30° giữa hai shot; ảnh tham chiếu theo từng góc quay; kiến thức đặt máy cho Claude.

## 3. Quy trình mới (cả 888API và Happywan)

1. **Đầu vào**: kịch bản, ảnh đồ vật, ảnh nhân vật (người dùng đưa hoặc app tự tạo).
2. **Dựng không gian**: Claude ghi `ground` cho **mọi** địa điểm (hiện chỉ bắt buộc với nơi nhiều tầng / nhiều vùng). Thêm 1 ảnh **3D nhìn chéo từ trên xuống (isometric)** của căn phòng không người, cùng 2 góc env-board sẵn có. Ảnh isometric làm ảnh gốc; các ảnh góc khác sửa từ nó.
3. **Bảng nhân vật**: giữ char-board-5/v1 như hiện tại.
4. **Đặt máy**: Claude chọn vị trí máy, độ cao, **tiêu cự**, cỡ cảnh cho từng shot theo card `knowledge/cards/camera-placement.md`. Code tính: ai bên trái / phải, ai tiền cảnh, phía sau là gì; báo **cảnh báo** (không chặn) khi vượt trục 180° hoặc lệch dưới 30°.
5. **Ảnh góc quay**: mỗi góc máy chính có 1 prompt ảnh = ảnh isometric + vị trí máy + tiêu cự + bảng nhân vật. Ảnh này làm tham chiếu cho Seedance trong giới hạn ảnh của route (30 / 50). Vượt giới hạn thì cắt theo thứ tự: giữ ảnh không gian gốc và bảng nhân vật → giữ góc quay của shot chính → bỏ góc phụ.

Tất cả nằm sau cờ `film.json "space3d": "v1"` do `production_preset` bật cho phim mới. Phim cũ, phim khóa, phim đối chứng: prompt giữ nguyên từng byte.

## 4. Đầu ra PAM → Studio Tool

`reference-prompts.xlsx` thêm cột:

| Cột | Ý nghĩa |
|---|---|
| Route | `888api-30img` / `happywan-45s` |
| Đợt | 1 = đồ vật / nhân vật, 2 = không gian, 3 = góc quay |
| Ảnh dùng làm tham chiếu | mã ảnh phải có trước (vd. `LOC-01-iso`, `CHAR-A`) |
| Tỉ lệ khung | 16:9 cho góc quay |
| Tên file ra | `references/<ID>.png` (như hiện tại) |

## 5. Studio Tool (`D:\Dev\Studio_tool`)

1. Chế độ mới "PAM Seedance", tách khỏi chỗ nhập ảnh cũ.
2. Đọc Excel mới (cột Đợt, Ảnh dùng làm tham chiếu, Tỉ lệ khung, Route).
3. Chạy theo đợt 1 → 2 → 3; ảnh của đợt trước tự gắn làm tham chiếu cho đợt sau. Không dừng chờ duyệt (chốt #3).
4. Chỉ dùng model nhận nhiều ảnh tham chiếu (dòng Nano Banana); kiểm số ảnh tối đa của từng model trên Flow / 888API.
5. Giữ giới hạn luồng: Flow 10 video / 30 ảnh mỗi tài khoản, tổng 50; 888API không giới hạn.
6. Trả ảnh về `references/<ID>.png`.
7. Phát hành: bump-version + publish-release (GitHub Releases).

## 6. Thứ tự làm

| GĐ | Việc | Kiểm | Trạng thái |
|---|---|---|---|
| 1 | Tách luồng Seedance (`SeedanceRun.java`, luật R-DEV-11); card `camera-placement.md` | Test app + engine đạt, Omni không đổi | **Xong 18/12** |
| 2 | Bước 2–3: `layout` + `ground` bắt buộc cho mọi địa điểm + prompt ảnh 3D toàn cảnh | Chạy 1 kịch bản mẫu, xem prompt ảnh không gian | **Xong 18/12** |
| 3 | Bước 4–5: tiêu cự trong `cam`, kiểm 180°/30°, prompt ảnh góc quay, Excel mới | Test engine; phim cũ byte-identical | **Xong 18/12** |
| 4 | Studio Tool chế độ PAM Seedance | Chạy trọn 3 đợt với Excel của GĐ3 | **Xong code 18/12** (chưa chạy với Flow / 888API thật) |
| 5 | Chạy thử 1 kịch bản trên cả 888API và Happywan tới video | So với cách cũ: không gian đồng bộ hơn không | |

## 7. Ghi chép GĐ1

- `backend/.../SeedanceRun.java`: toàn bộ vòng chạy Seedance (trước nằm trong `PipelineService.runSeedance` / `deliverSeedance`). `PipelineService` chỉ còn 1 dòng rẽ nhánh. Hành vi không đổi.
- `ProjectRulesTest.rDev11_seedanceIsItsOwnFlow`: canh không cho code Seedance quay lại file chung, không cho `SeedanceRun` dùng phần của Omni.
- `engines/seedance25/knowledge/cards/camera-placement.md`: kiến thức đặt máy (trục 180°, 30°, cỡ cảnh ↔ tiêu cự, độ cao máy, coverage hội thoại, chọn hậu cảnh). Chưa nối vào bộ chọn card (`src/knowledge.mjs`), nên chưa đổi prompt nào; nối ở GĐ3 sau cờ `space3d`.
- Đã ghi file mới vào `engines/PATCH-DAO-DIEN.sha256` và sinh lại `docs/patches/engine-tong-hop.patch` (R-DEV-1, R-DEV-9).

## Nguồn tham khảo

- 30-degree rule: https://en.wikipedia.org/wiki/30-degree_rule
- Tiêu cự và cảm xúc: https://www.premiumbeat.com/blog/filmmaking-conveying-emotions-with-lenses , https://wolfcrow.com/what-is-focal-length-in-cinematography/
- Một cảnh 3D, nhiều góc máy cho video AI: https://forums.unrealengine.com/t/one-3d-scene-multiple-camera-angles-a-workflow-for-ai-video/2880133
- VideoFrom3D: https://arxiv.org/html/2509.17985v1 ; CineScene: https://www.arxiv.org/pdf/2602.06959 ; 3D Scene Prompting: https://arxiv.org/html/2510.14945v1

## 8. Ghi chép GĐ2 (18/12/2026)

- Cờ `film.json "space3d": "v1"`: `tools/production_preset.mjs` bật cho mọi phim mới, cả `888api-30img` và `happywan-45s`. Không có cờ thì brief và prompt giữ nguyên từng byte (đã so với bản trước bằng script).
- `engines/seedance25/src/space3d.mjs`: công tắc, phần dặn Claude trong brief ("Space first"), bước kiểm SP3D: mỗi địa điểm phải có `layout.size` (mét), ≥ 2 mốc có tọa độ, 2 vị trí máy, `ground` với `at` cho mọi anchor; mọi điểm nằm trong phòng; không dùng `one-pass`.
- `src/references.mjs`: bước mới **ảnh 3D toàn cảnh** (`board-work/<LOC>.space.png`), tạo trước mọi góc nhìn. Ảnh chụp như một phim trường thật bị cắt 2 bức tường gần, máy đặt cao trên góc tây-nam nhìn chéo xuống; mỗi mốc ghi vị trí bằng hướng la bàn + khoảng cách tới tường, tính từ tọa độ. Ảnh này là ảnh 1 của góc chính và là ảnh cuối của góc phụ (để góc phụ vẽ đúng phía bên kia của phòng). Hai góc nhìn in thêm "trong khung từ trái sang phải có gì", tính từ `layout.cameras`.
- App (`Seedance.java`): ảnh người dùng đặt tên `LOC-X.space` / `.primary` / `.secondary` giờ được chép vào `board-work/` (trước đây chép nhầm vào `references/`).
- Chạy thử trên bản sao engine với một kịch bản nhỏ (nhánh Happywan): preset bật cờ → brief có phần Space first → `references.json` mẫu qua bước kiểm → prompt theo thứ tự 04 ảnh 3D → 05 góc chính (chờ hàng 4) → 06 góc phụ (chờ hàng 4, 5) → Excel xuất PASS. Cột "ID reference" của Excel đã cho Studio Tool biết thứ tự tạo ảnh.
- Chưa làm (GĐ3): đưa ảnh 3D vào ảnh tham chiếu của video; tiêu cự trong `shots[].cam`; kiểm 180°/30°; nối card `camera-placement`; ảnh từng góc quay.

## 9. Ghi chép GĐ3 (18/12/2026)

- **Tiêu cự**: `cam.lens` (mm, full-frame, 14–200). Câu camera trong prompt ghi "85 mm lens"; phần hình học dùng góc nhìn của ống kính đó (50 mm ≈ 40°, 24 mm ≈ 74°) để kiểm ai nằm trong khung.
- **Card đặt máy** `camera-placement.md` được nạp cho mọi segment của phim space3d, cộng thêm vào ngân sách 6 KB nên không đẩy các card diễn xuất ra ngoài. Brief viết shot dặn chọn tiêu cự theo cỡ cảnh.
- **Kiểm trục / cắt** (chỉ cảnh báo, không chặn — theo "phim hay hơn không lỗi"): CAM4 máy vượt đường nối 2 người (đổi trái/phải); CAM5 hai shot liền nhau cùng chủ thể, cùng cỡ, máy xoay dưới 30° và dời dưới 1 m (jump cut).
- **Ảnh góc quay**: mỗi kiểu đặt máy (địa điểm + vị trí + hướng + độ cao + tiêu cự) có 1 prompt `references/<LOC>.cam-<mã>.png`, tạo từ bảng địa điểm (ảnh 1) + ảnh 3D toàn cảnh (ảnh 2): căn phòng trống nhìn từ đúng máy đó, ghi vị trí máy bằng hướng la bàn + mét, tiêu cự, và "trong khung từ trái sang phải có gì" tính từ tọa độ. Nhiều shot dùng chung một máy thì dùng chung một ảnh.
- **Gắn vào video**: ảnh góc quay nào đã có file thì được gắn vào clip như ảnh tham chiếu loại phụ (optional); câu camera của shot ghi "the view of @ImageN". Chưa có ảnh thì không gắn, **không chặn render**. Quá giới hạn ảnh của route (30 / 50) thì ảnh góc quay bị bỏ trước tiên, giữ nhân vật, địa điểm, đạo cụ.
- Thứ tự ảnh trong Excel: nhân vật → đạo cụ → ảnh 3D → góc chính → góc phụ → ảnh góc quay. Ảnh góc quay chỉ có sau khi Claude viết xong shot (vòng ảnh thứ 2); cột "ID reference" ghi ảnh phải có trước.
- Kiểm: script so với bản trước — phim không bật cờ thì prompt ảnh, bộ chọn ảnh, bộ chọn card y nguyên; các tình huống vượt trục / jump cut / không đổi máy đều báo đúng; chạy thử trên bản sao engine cả 2 route tới bước Scene Contract không lỗi. Test app 128 đạt.
- **Chưa kiểm bằng video thật** (Charter 09): cần GĐ5 render thử để biết ảnh góc quay có giúp Seedance giữ không gian hơn không.

## 10. Ghi chép GĐ4 (18/12/2026)

Studio Tool: nhánh `pam-seedance-anh-theo-dot`, thư mục `D:\Dev\Studio_tool-pam`.
- Thay cho "chế độ mới" trong kế hoạch: không cần màn hình riêng. Studio Tool tự nhận theo cột **ID reference** của `reference-prompts.xlsx`; Excel không có cột này (bộ cũ) chạy y như trước.
- Mã có dấu chấm (`LOC-X.space`, `.primary`, `.secondary`, `.cam-<mã>`) trước đây bị **bỏ qua khi nhập** (luật mã không cho dấu chấm). Đã cho phép.
- Mã có ảnh đầu vào chỉ tạo khi mọi ảnh đầu vào đã có và đã duyệt; ảnh đầu vào gửi đúng thứ tự cho Seedream / Banana trên Flow / 888API. Màn hình ghi "Chờ ảnh đầu vào X (đợt trước)".
- Bước trung gian (mã có dấu chấm) **tự duyệt** để đợt sau chạy liền (chốt #3 "chạy tự động"). Nhân vật / đạo cụ vẫn theo cài đặt "tự duyệt" của dự án.
- Giới hạn luồng Flow giữ nguyên (code cũ, không đụng).

PAM (cùng GĐ4):
- Ảnh góc quay lấy góc chính + góc phụ + ảnh 3D làm đầu vào (trước là bảng ghép `LOC-X.png`, mà bảng ghép không có dòng prompt nào → Studio Tool sẽ chờ mãi).
- App tự ghép bảng địa điểm: có `board-work/<LOC>.primary.png` + `.secondary.png` mà `references/<LOC>.png` chưa có hoặc cũ hơn → chạy `tools/pack_env_board.py` (trước đây làm tay). Đã thử script với 2 ảnh 16:9 mẫu: ra 1920x2190.

Vòng chạy trọn gói: PAM xuất Excel (vòng 1: nhân vật, đạo cụ, ảnh 3D, 2 góc) → Studio Tool tạo theo đợt vào `Ảnh tham chiếu/` → PAM chạy tiếp: chép ảnh, ghép bảng, Claude viết contract / shot → xuất Excel vòng 2 (thêm ảnh góc quay) → Studio Tool tạo ảnh góc quay → PAM chạy lại: ảnh góc quay được gắn vào clip.

## 11. Học từ video FB reel 1097753559526226 (18/12/2026)

Video "giữ bối cảnh đồng nhất khi đổi góc máy" (62 s). Cách làm: (1) ảnh mô hình thu nhỏ cắt tường, có 4 hướng Đ-T-N-B; (2) ảnh tĩnh cho từng hướng máy, kèm sơ đồ khung dây chỉ chỗ máy đứng và hướng nhìn (机位示意); (3) khi tạo video thì gắn chung ảnh mô hình (tham chiếu không gian), ảnh tĩnh đúng hướng máy (tham chiếu hình ảnh) và ảnh nhân vật; (4) một ảnh chỉ thấy một hướng, nên phải tạo trước góc nhìn của phía bị khuất (空间补全). Bước (1) đã làm ở commit 4778d5a. Phần còn lại (chỉ chạy khi bật cờ `space3d`):

- **Ảnh mô hình gắn vào clip** (resolver §3c, compile): `<LOC>.space` gắn làm ảnh optional, xếp sau mọi ảnh góc quay và là ảnh bỏ trước tiên khi vượt giới hạn route. Chỉ gắn khi file đã có (`board-work/`, run-v11 `findImage`), không bao giờ gây REFERENCE_MISSING. Câu gắn: "the 3D cut-away model … (space map …)".
- **Sơ đồ vị trí máy do code vẽ** (`src/plan-image.mjs`, Node thuần, không cần thư viện, cùng dữ liệu thì cùng byte): nhìn thẳng từ trên xuống, Bắc ở trên, chữ N/S/W/E, tường, chấm xám là mốc cố định, chấm đỏ là máy, vùng đỏ là phần ống kính thấy. `writeCameraPlans` vẽ `board-work/<LOC>.cam-xxxxxx.plan.png` cho mọi góc quay. Ảnh này là **ảnh 4** của prompt ảnh góc quay. Excel có thêm dòng `… .plan` (kind "camera plan (drawn by PAM, no AI)").
- **Bổ sung hướng bị khuất** (`fillDirs`, `fillView`, `envFillPrompt`): góc quay nào lệch quá 67,5° so với hướng của mọi góc đã có (góc chính, góc phụ) thì tạo trước một góc rộng nhìn thẳng về hướng la bàn gần nhất (`<LOC>.look-n/e/s/w`, 20 mm, đứng sát tường đối diện, 1,6 m). Ảnh 1 của ảnh góc quay là góc đã có gần hướng máy nhất (có thể là góc bổ sung), ảnh 2 là góc chính hoặc góc phụ, ảnh 3 là mô hình, ảnh 4 là sơ đồ.
- **App** (`Seedance.java`): khi giao thư mục thì chép `board-work/*.plan.png` sang "Ảnh tham chiếu/". Ảnh `.plan` và `.look-x` nhận về thì vào `board-work/`. Test: `SeedanceCameraPlanTest`.
- **Studio Tool** (nhánh `pam-seedance-anh-theo-dot`): mã `….plan` không bao giờ được tạo bằng AI (`ScriptReference.isPamPlan`). File có sẵn trong "Ảnh tham chiếu" được đồng bộ vào mã như ảnh thường. Tạo hàng loạt bỏ qua mã đã có file.
- **Kiểm** trên bản sao phim test-test (D:\Dev\_thu-so-do-may):
  - Engine chạy hết, exit 0, không lỗi.
  - 148 sơ đồ được vẽ, thêm 4 góc bổ sung; 61/148 ảnh góc quay lấy góc bổ sung làm ảnh 1.
  - 39/39 segment gắn ảnh mô hình; prompt clip chỉ thêm đúng câu gắn đó.
  - Lỗi chặn và cảnh báo L1 giống bản trước.
  - Test app 131 đạt; Studio Tool 151 đạt.
- **Chưa kiểm bằng ảnh / video thật** (Charter 09): cần GĐ5 để biết sơ đồ và góc bổ sung có làm ảnh góc quay đúng phòng hơn không. Cái giá: số ảnh AI tăng 4 (góc bổ sung); sơ đồ không tốn tiền.
