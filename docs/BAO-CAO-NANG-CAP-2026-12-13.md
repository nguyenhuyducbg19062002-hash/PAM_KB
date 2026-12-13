# BÁO CÁO NÂNG CẤP PAM STUDIO — 13/12/2026

Đọc file này rồi đóng gói theo mục 9. Mọi việc dưới đây làm tự động, không hỏi lại; chỗ nào **chưa làm / chưa chạy thử thật** đều ghi rõ ở mục 8.

---

## 0. Tóm tắt 1 phút

| Hạng mục | Kết quả |
|---|---|
| Sửa prompt thiếu nội dung so với kịch bản (cả 3 nhánh) | **Xong.** Bước “Kiểm độ phủ kịch bản” chạy trước khi giao: chữ trên màn hình so bằng máy, hành động + diễn xuất do Claude chấm theo cảnh, tự sửa tối đa 2 vòng; KB có sẵn phải khớp hoàn toàn (không khớp thì dừng chờ bạn). Chạy thật trên Seedance: lần đầu bắt **5 chỗ lệch** → Claude sửa → **0 chỗ lệch**. |
| Thêm 2 nhánh Seedance (888API 30 ảnh · Happywan 50 ảnh) | **Xong.** Chọn được ở cả Trọn gói (KB all) và KB có sẵn, kèm thời lượng mỗi prompt. Chạy thật **trọn 1 phim** nhánh 888API (ra 2 Excel, 7 clip); nhánh Happywan chạy tới bước tạo phim (kiểm cấu hình đúng 40s/50 ảnh/4 cảnh/không trần) rồi dừng để đỡ tốn. |
| 3 yêu cầu của sếp (chỉ Seedance) | **Xong:** không trần ký tự (prompt thật dài tới 7.831 ký tự), tối đa 4 cảnh / clip, clip nối qua tập. Cấu hình cũ 10 ảnh / 6.500 ký tự **đã bỏ**. Omni giữ nguyên. |
| Giao diện mới | **Xong.** Phong cách “phòng dựng phim”: thanh bên tối, nền giấy ấm, điểm nhấn màu đèn tally; thẻ chọn nhánh + nút thời lượng; thanh bước dạng viên; trang tổng quan có ô số liệu. Mọi API cũ giữ nguyên. |
| Tự kiểm như người thật | **Xong.** Chạy app thật ở cổng riêng, điều khiển trình duyệt bấm 15 kịch bản thao tác (đều qua) + 1 phim Seedance thật. **Tìm và sửa 8 lỗi** (mục 6). |
| Test backend | **127 test, 0 lỗi** (thêm 8 test mới). Build giao diện OK. |
| Chi phí Claude dùng để tự kiểm | **≈ $23,4** (giá quy đổi gói Claude) cho phim Seedance mẫu 4 cảnh. |

---

## 1. Kiểm độ phủ kịch bản (lỗi “prompt thiếu so với kịch bản”)

**Nguyên nhân** (đo trên IDEA_01_09_12 — 163 prompt, 15 tập; chi tiết: `docs/qa/do-phu-IDEA_01_09_12/CHAN-DOAN.md`):
- Thoại 377/377 đúng nguyên văn — **thoại không phải vấn đề**.
- Hành động chỉ **76%** lên prompt; **24–28 chữ trên màn hình** (tin nhắn, tiêu đề…) bị rơi; ~15% câu diễn trái chỉ dẫn trong ngoặc.
- Gốc rễ: cổng kiểm “beat-coverage” của engine chỉ kiểm **số thứ tự beat** đã được nhận, không kiểm prompt có **tả** beat đó không → Claude ghi “đã xảy ra” / bỏ chữ / đổi cảm xúc mà máy vẫn cho qua.

**Đã làm:**
- `FidelityCheck.java` + `resources/fidelity.mjs` (Omni) + `resources/seedance-fidelity.mjs` (Seedance): gom từng segment với các beat kịch bản nó phủ + prompt của nó (không tốn token).
- Chữ trên màn hình: **so bằng máy**, nguyên văn.
- Hành động / diễn xuất / sự việc thêm: **Claude chấm theo cảnh** (có bộ nhớ đệm theo SHA — cảnh không đổi thì không chấm lại).
- Chỗ lệch → giao Claude sửa đúng file plan, tối đa **2 vòng**.
- **KB có sẵn = kiểm nghiêm:** sau 2 vòng vẫn lệch thì **dừng, không giao**. Muốn giao vẫn: bật **“Giao dù còn lệch”** ở khung Thiết lập của dự án.
- Báo cáo `KIEM-TRA-DO-PHU.md` (Tài liệu phụ › Kiểm tra): từng clip — kịch bản có gì, prompt đang ghi gì, sửa gì.
- Lời dặn thêm cho Claude khi viết plan: tả hành động **tại beat của nó** (không ghi như đã xảy ra), chữ màn hình viết nguyên văn trong ngoặc kép, diễn theo chỉ dẫn trong ngoặc.
- Sửa lỗi nhãn “MONTAGE: …” tiếng Việt bị coi là thoại (`KbSource.java`), có test.
- ⚙ Cài đặt: công tắc **“Kiểm độ phủ kịch bản”** (mặc định bật) + dòng chọn model cho bước này (nút 💡 Gợi ý tiết kiệm chọn Sonnet).

---

## 2. Hai nhánh Seedance

### 2.1 Engine
- Chép gói `D:\IT\app\Tai_nguyen\Seedance25-Pipeline` (v4) vào `engines/seedance25/`. Gói Happywan = v4 + 1 route, nên **dùng chung 1 engine**, khác route.
- `config/routes.json` chỉ còn 2 route:
  - `888api-30img`: 30 ảnh, tối đa 30 s;
  - `happywan-45s`: 50 ảnh, tối đa 45 s;
  - cả hai: `max_segments 4`, `cross_episode true`, `prompt_chars null` (không trần).
  - Đã **xóa** `888api-manual-ui` (10 ảnh / 6.500 ký tự) và `888api-api-tool` theo yêu cầu.
- `tools/production_preset.mjs`: thêm `--max-s N` (thời lượng clip người dùng chọn; kiểm 10 ≤ N ≤ trần của route; tự co giới hạn lời nói theo tỉ lệ).
- Ghi sổ đầy đủ theo luật dự án: 60 dòng trong `engines/MANIFEST.sha256`, 2 file sửa trong `PATCH-DAO-DIEN.sha256`, bản gốc ở `docs/patches/goc-manifest/seedance25/`, sinh lại `docs/patches/engine-tong-hop.patch` (áp thử lên bản gốc khớp đủ hash, selftest Omni PASSED).

### 2.2 Chọn nhánh + thời lượng (cả KB all và KB có sẵn)
| Nhánh | Thời lượng mỗi prompt chọn được | Giao |
|---|---|---|
| Omni | Tự động ≤15s · 14 · 13 · 12 · 11 · 10s (như cũ) | 6 file |
| Seedance 888API | 30 · 25 · 20s | 2 Excel |
| Seedance Happywan | 45 · 40 · 35 · 30s | 2 Excel |

- Hộp “Dự án mới” và khung **Nhánh video** đầu trang dự án. Dự án “Chỉ viết kịch bản” không hiện phần này.
- Đổi nhánh khi đã có phim → hỏi xác nhận → làm phim mới ở nhánh kia (phim cũ vẫn giữ trong engine). Thời lượng Seedance khóa khi phim đã tạo (đổi bằng “Chạy lại từ đầu”).
- Dự án cũ tự là Omni, không ảnh hưởng.

### 2.3 Luồng chạy Seedance (tab ③ Prompt Seedance)
1. **Chuyển định dạng bằng code** (`SeedanceScript.java`, không tốn token): `# EP01 —` → `# Episode 1:`; `## Scene 1: INT. …` → `## Scene 1` + `**INT. …**`; `TÊN (ghi chú): lời` → `**TÊN** (ghi chú): lời`; TEXT/ON SCREEN → `SUPER:`; nhãn SFX/INSERT/CUT… → nghiêng. Bản gốc trong input/ không đổi; bản Seedance lưu ở `data/projects/<id>/seedance/`.
2. **Khóa thoại:** sau khi Seedance đọc, so từng câu thoại với kịch bản dự án — lệch 1 câu là dừng.
3. `init` → `overview` (lỗi nhập thì báo INTAKE-REPORT) → `production_preset --route … [--max-s …]`.
4. Lặp `run`: exit 10/11 → Claude viết / sửa đúng file trong `PENDING.md` (chỉ trong `films/<phim>/`; cấm sửa input/, src/, tools/, config/; cấm render / API trả tiền; không đóng quyết định thay chủ dự án).
5. Exit 0 → xuất 2 Excel bằng Python đi kèm → **kiểm độ phủ** → giao.
6. Giao: `<phim>-video-prompts.xlsx` + `<phim>-reference-prompts.xlsx` ở thư mục giao; `Tài liệu phụ/Seedance/`: REPORT, DECISIONS, PENDING, OVERVIEW, QC diễn xuất, prompt từng clip (chỉ đơn vị render thật — clip gộp thay cho segment của nó); `Kịch bản.docx`; bảng render (tab ④) lập tự động.
- Thanh tiến độ có bước riêng: Seedance đọc KB → Ảnh tham chiếu → Scene contract → Nhịp cảnh → Shot plan → Sửa lỗi → Xuất Excel → Giao 2 Excel.
- Tab ③ có thêm thẻ **PENDING.md** và **DECISIONS.md**.
- Tab ② nút **“🔍 Kiểm bằng bộ đọc của Seedance”**: chuyển định dạng + bộ đọc + khóa thoại, không tốn token, không tạo phim.
- Ảnh tham chiếu bạn đặt vào `Ảnh tham chiếu` (tên `<ID>.png/.jpg`) được chép vào phim ở lần chạy sau (jpg tự đổi sang png bằng Pillow).
- Dự báo chi phí có chế độ Seedance (hệ số đo thật: phim mẫu 9 segment = $23,4).
- ⚙ Cài đặt hiện dòng “✅ Seedance25-Pipeline”.

---

## 3. Giao diện mới (dùng plugin frontend-design)

- **Bộ màu / chữ / bo góc dùng chung** (`style.css`): nền giấy ấm, thanh bên mực tối, điểm nhấn hổ phách (màu đèn tally máy quay); chữ tiêu đề Bahnschrift (có sẵn trên Windows, kiểu bảng clapper), chữ thường Segoe UI Variable; Element Plus đổi màu theo biến — mọi nút / bảng / tab đồng bộ.
- **Thanh bên:** nhãn nhánh (OMNI / 888 / HW) từng dự án, chấm sáng nhấp nháy khi đang chạy, vạch màu cho dự án đang mở.
- **Tổng quan:** 4 ô số liệu (dự án · đang chạy · đã giao · tổng chi phí) + cột Nhánh.
- **Dự án mới:** 3 thẻ luồng + 3 thẻ nhánh + nút thời lượng.
- **Trang dự án:** tiêu đề lớn + chi phí; 2 khung “Nhánh video” và “Thiết lập” (công tắc thay ô tích); thanh bước dạng viên (xong = xanh, đang làm = hổ phách, dừng = vàng); tab gạch chân màu tally.
- Giữ nguyên toàn bộ chức năng và API; tôn trọng “giảm chuyển động” của Windows.
- Ảnh chụp: `docs/qa/tu-kiem-2026-12-13/anh/`.

---

## 4. Thêm “file hành vi” để gọi lại
- Skill **`/toi-uu-ngu-canh-agent`** tạo từ `D:\IT\Hanh_vi` (`C:\Users\PC\.claude\skills\toi-uu-ngu-canh-agent\`). Gõ `/toi-uu-ngu-canh-agent` hoặc nói “file hành vi”.
- Ghi nhớ (memory) cách làm việc bạn muốn: tự làm hết không hỏi, tự test như người thật, gửi 1 file báo cáo.

---

## 5. Tự kiểm như người thật — đã làm gì

App chạy thật (`java -jar`) ở **cổng 18097** với thư mục dữ liệu riêng (không đụng dữ liệu của bạn, không đụng cổng 8097). Trình duyệt Edge (playwright) bấm như người dùng; kết quả: `docs/qa/tu-kiem-2026-12-13/ui-log.txt`.

| # | Thao tác | Kết quả |
|---|---|---|
| 1 | Tạo dự án KB có sẵn · Seedance Happywan · 35s | ✅ nhãn “Seedance Happywan · 35s” |
| 2 | Đổi 40s, tải lại trang | ✅ lưu đúng |
| 3 | Đổi sang 888API | ✅ tự về 30s, nút 30/25/20 |
| 4 | Chọn quy chuẩn | ✅ |
| 5 | Dán kịch bản + nhân vật, Lưu, “Kiểm bằng bộ đọc của Seedance” | ✅ đọc đúng 21/21 câu thoại |
| 6 | Tab ③ Prompt Seedance: mô tả, dự báo, nút chạy | ✅ |
| 7 | Thanh tiến độ bước Seedance | ✅ |
| 8 | Dự án Seedance đã giao: tab ③ + tab ④ liệt kê Excel | ✅ |
| 9 | Tạo dự án Trọn gói · Omni | ✅ Omni 15s như cũ |
| 10 | Omni chọn 12s | ✅ |
| 11 | Tạo dự án Chỉ viết kịch bản | ✅ không hiện chọn nhánh |
| 12 | Tổng quan (ô số liệu, cột nhánh) | ✅ |
| 13 | ⚙ Cài đặt (dòng Seedance, công tắc Kiểm độ phủ) | ✅ |
| 14 | 🛡 Quy chuẩn | ✅ |
| 15 | **Chạy thật 1 phim Seedance 888API** (kịch bản mẫu 4 cảnh, 21 câu thoại) | ✅ 9 segment → **7 clip** (2 clip gộp qua cảnh), 2 Excel, độ phủ 5 lệch → 0, bảng render 7 clip; prompt dài nhất 7.831 ký tự (không còn trần 6.500) |
| 16 | Happywan 40s: chạy tới bước tạo phim rồi bấm Dừng | ✅ film.json: route happywan-45s, max_s 40, 50 ảnh, 4 cảnh/clip, nối qua tập, prompt_chars null; khóa thoại 21/21; Dừng hoạt động |
| 17 | “Chạy lại để kiểm / xuất lại” phim đã xong | ✅ $0 (độ phủ dùng bộ nhớ đệm), giao lại đúng 9 prompt |

Kết quả mẫu (Excel, KIEM-TRA-DO-PHU.md, prompt từng clip, REPORT của engine): `docs/qa/tu-kiem-2026-12-13/mau-seedance/`.

---

## 6. Lỗi tìm thấy khi tự kiểm — đã sửa

| # | Lỗi | Sửa |
|---|---|---|
| 1 | App đặt trong thư mục **junction / ổ ảo (subst)** thì engine Seedance **thoát 0 mà không làm gì** (cli.mjs so đường dẫn thật của chính nó) → app tưởng xong | App luôn dùng đường dẫn thật của engine; engine không in gì = báo lỗi rõ ràng |
| 2 | Claude ghi `"ladder": null` cho nhân vật phụ → bộ kiểm của engine **crash (exit 1)**, cả lần chạy dừng (mất ~$4,85 lần đầu) | Dặn Claude không bao giờ ghi null; engine crash vì file Claude viết → tự giao Claude sửa (tối đa 2 lần) thay vì dừng. *Lỗi gốc nằm ở engine — xem mục 7* |
| 3 | Thư mục `clips/` của engine còn **prompt cũ** của lần gộp trước → bộ kiểm độ phủ có thể chấm nhầm prompt cũ, thư mục giao có prompt thừa (“18 prompt” thay vì 9) | Đọc danh sách clip từ `clips.json` (nguồn đúng) ở cả bộ kiểm và bước giao |
| 4 | Bảng render đọc cột “ID reference” của Seedance (`@Image 1 = CHAR-LUCAS`, mỗi ảnh 1 dòng) thành **1 mã dài** → không bao giờ thấy đủ ảnh | Tách theo dòng, bỏ tiền tố `@Image N =` (Omni giữ cách cũ) |
| 5 | Thanh tiến độ hiện **“Nhập kịch bản” 2 lần** | Bước Seedance đổi tên “Seedance đọc KB” |
| 6 | Tab ② ghi “Bộ đọc của Omni” cả khi là dự án Seedance | Nhãn theo nhánh |
| 7 | Dự báo chi phí Seedance thấp hơn thật (ước $12–16, thật $23,4) | Hiệu chỉnh hệ số theo số đo thật (×1,6) |
| 8 | Selftest Omni (bước sinh patch) hỏng ở bước ENVIRONMENT khi Python hệ thống thiếu openpyxl | Chạy bằng Python đi kèm app (`tools/python`); app vốn đã dùng bản này |

---

## 7. Cần báo sếp (engine Seedance — app KHÔNG sửa engine)
1. **`src/performance.mjs` dòng ~104:** `typeof null === 'object'` nên `"ladder": null` lọt qua kiểm kiểu rồi crash ở `Object.entries`. Nên báo lỗi PD3 (exit 11) thay vì crash. App đã chặn ở phía mình (mục 6 #2).
2. **`export/<platform>/clips/`** giữ prompt của clip cũ sau khi gộp lại → nên dọn khi xuất. App đã đọc theo `clips.json`.
3. Phim Seedance mới luôn có **`performance_stage: dry_run`** → mọi clip “chưa sẵn sàng render” cho tới khi **chủ dự án** duyệt cổng diễn xuất (luật engine: Claude không được tự mở). Ngoài ra cần ảnh tham chiếu. Đây là thiết kế của engine, không phải lỗi app.

---

## 8. Chưa làm / chưa chạy thử thật / cần biết
- **Omni chưa chạy lại trọn phim** sau thay đổi (đỡ tốn). Đường Omni không đổi engine; phần app đổi (kiểm độ phủ tách hàm, nhãn) có test tự động + selftest Omni PASSED.
- **Happywan chưa chạy trọn phim** (chỉ tới bước tạo phim). Khác 888API duy nhất ở route; đường code giống hệt.
- **Clip nối qua tập** đã bật trong cấu hình nhưng **chưa thấy trên phim thật** (phim mẫu chỉ 1 tập). Clip gộp qua cảnh đã thấy (2 clip).
- **Chưa render thử** prompt dài (>6.500 ký tự) trên model nào — đúng như sếp duyệt “không cần test render”, nhưng là rủi ro khi render thật.
- **Chi phí Seedance cao hơn Omni:** phim mẫu 4 cảnh tốn $23,4 (gồm ~$2–3 do sự cố null). Phim dài nên xem dự báo trước khi chạy; “Giới hạn mỗi lần chạy” (mặc định $50) vẫn áp dụng — chạm thì tạm dừng, bấm Tiếp tục.
- Bước kiểm độ phủ **tốn thêm token** (Claude đọc lại kịch bản + prompt một lượt, cộng vòng sửa). Tắt được trong ⚙ Cài đặt.
- Những phim đã giao trước đây muốn được kiểm độ phủ thì chạy lại bước prompt.
- Chưa có test tự động cho vòng chạy Seedance (đã kiểm bằng chạy thật).

---

## 9. Đóng gói
1. Tắt app đang chạy (cổng **8097**).
2. Chạy `build.bat` (build giao diện + jar, chạy 127 test — đã thử: BUILD SUCCESS, không cần biến PYTHON).
3. Chạy `build-package.bat`. Gói tự kèm `tools/node`, `tools/python` (đã có **openpyxl + Pillow** — Seedance cần để xuất Excel / đổi ảnh), `engines/omni-flash-b`, `engines/writer-pipeline`, **`engines/seedance25`**; bỏ phim đã chạy (`production-*`, `seedance25/films/<phim>`).
4. Mở app → ⚙ Cài đặt: kiểm 3 dòng ✅ (Omni, Seedance25-Pipeline, Node/Python).

---

## 10. Danh sách file đã đổi / thêm

**Backend (Java)** — `backend/src/main/java/studio/script/`
- Mới: `Seedance.java` (nhánh, route, thời lượng, chuẩn bị đầu vào, kiểm bộ đọc, khóa thoại, đọc PENDING, đồng bộ ảnh, giao), `SeedanceScript.java` (chuyển định dạng), `FidelityCheck.java` (kiểm độ phủ).
- Sửa: `PipelineService.java` (vòng chạy Seedance, sửa crash, kiểm độ phủ + vòng sửa, giao), `ApiController.java` (lưu nhánh / thời lượng, tạo dự án, bước tiến độ Seedance, danh sách file giao, kiểm bộ đọc Seedance, PENDING/DECISIONS, cài đặt), `Engines.java` (engine seedance, đường dẫn thật), `Project.java` (`videoEngine`, `clipSeconds`, `fidelityAccept`), `ForecastService.java` (dự báo Seedance), `RenderLedger.java` (cột ID reference Seedance), `Steps.java`, `Settings.java`, `KbSource.java`.
- Tài nguyên: `resources/fidelity.mjs`, `resources/seedance-fidelity.mjs`.
- Test mới / sửa: `SeedanceScriptTest` (4), `FidelityCheckTest` (4), `KbSourceTest` (+1), `ProjectRulesTest` (cho phép phim runtime của seedance25).

**Giao diện** — `frontend/src/`: `style.css` (viết lại), `App.vue`, mới `components/EnginePicker.vue`, `ProjectView.vue`, `OmniPanel.vue`, `ProgressBar.vue`, `ScriptInput.vue`, `RenderBoard.vue`, `SettingsDialog.vue`, `JobLog.vue`, `WriterPanel.vue` (màu).

**Engine & sổ sách:** `engines/seedance25/` (mới), `engines/MANIFEST.sha256`, `engines/PATCH-DAO-DIEN.sha256`, `docs/patches/engine-tong-hop.patch` + `.stamp`, `docs/patches/goc-manifest/seedance25/`.

**Khác:** `.gitignore` (bỏ phim seedance), `packaging/make-package.mjs` (bỏ phim seedance khi đóng gói), `HUONG-DAN.md` (mục “Ba nhánh video” + “Kiểm độ phủ kịch bản”), `docs/KE-HOACH-THEM-NHANH-SEEDANCE-2026-12-13.md`, `docs/qa/do-phu-IDEA_01_09_12/`, `docs/qa/tu-kiem-2026-12-13/`.

**Môi trường máy (không nằm trong mã nguồn):**
- `tools/node`, `tools/python` chép từ `D:\IT\app\OMNI\app-kich-ban-moi-\tools` (gitignore) + cài **Pillow 13.0.0** vào `tools/python`.
- `npm ci` trong `frontend/` (trước đó thiếu node_modules).
- Plugin Claude Code **frontend-design** (chính thức của Anthropic).
- Skill `toi-uu-ngu-canh-agent`, các file ghi nhớ.
- Chưa commit git (bạn chưa yêu cầu).
