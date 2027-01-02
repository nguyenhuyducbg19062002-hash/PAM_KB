# Kiến trúc PAM Studio

> **Luật đồng bộ:** mọi thay đổi code / luồng / schema / prompt / test / cấu trúc thư mục phải cập nhật file này **trong cùng thay đổi**.
> `ArchitectureMapTest` (chạy trong `build.bat` / `mvnw package`) làm build hỏng khi một đường dẫn trong **Bản đồ code** không còn,
> hoặc có thư mục module mới mà bản đồ chưa nhắc tới.

Vận hành, chế độ chạy: `HUONG-DAN.md`. Luật code bắt buộc (R-DEV / R-BIZ / R-DIR): `docs/YEU-CAU-VA-LUAT-CODE.md`.

## 1. Kiến trúc

```mermaid
flowchart LR
  UI["frontend (Vue 3, Vite)<br/>api.js → /api"] -->|HTTP :8097| API["ApiController"]
  API --> JR["JobRegistry / Job<br/>(job nền, log, Dừng)"]
  JR --> WPS["WriterPipelineService"]
  JR --> BR["BridgeService"]
  JR --> PS["PipelineService (Omni)"]
  JR --> SD["Seedance (nhánh phụ)"]
  JR --> FC["FlowConvertService<br/>Seedance → Flow Omni ≤15s"]
  WPS & BR & PS & SD & FC --> CS["ClaudeService / ClaudeCli<br/>(cổng Claude duy nhất)"]
  CS --> CL["CostLedger<br/>cost-ledger.jsonl"]
  PS -->|node, khóa hash| OM["engines/omni-flash-b"]
  WPS -->|"python tools/run.py (MicroDramaWriter)"| MD["engines/micro-drama"]
  SD -->|"node (888API)"| S25["engines/seedance25"]
  SD -->|"node (Happywan)"| S25H["engines/seedance25-happywan"]
  API --> ST["ProjectStore · SettingsStore · RulesStore<br/>data/"]
```

Engine (`engines/`) là bản gốc của sếp, khóa bằng `engines/MANIFEST.sha256` + `PATCH-DAO-DIEN.sha256` (R-DEV-1, R-DEV-9): không sửa.
Node / Python đi kèm ở `tools/` (không vào git), `Paths2` tìm thư mục gốc app.

## 2. Luồng dữ liệu

```mermaid
flowchart TD
  I["IDEA (tự nhập / gợi ý / cải biên)<br/>IdeaService"] --> W["MICRO_DRAMA (runner của sếp)<br/>bước 0–4 → cổng thiết kế → bước 5–9<br/>(kiểm độc lập + sửa do runner làm)"]
  W --> Q["Chép runs/&lt;slug&gt;/ về dự án → đóng băng draft-1<br/>QC-REPORT = REPORT.md của runner"]
  Q --> A{"Chủ dự án duyệt"}
  K["Kịch bản có sẵn<br/>Word + Excel (KbImportService)"] --> B
  A --> B["Cầu nối BridgeService<br/>kịch bản + characters.md → input Omni"]
  B --> F["ForecastService<br/>dự báo segment / $ → xác nhận"]
  F --> O["Omni Nhánh B: run-pipeline.mjs<br/>EXIT 10 → Claude làm STAGE → chạy lại"]
  O --> S["TRANSLATE · INPUT · SPEAKERS · SPECS · BRIEF · STAGING<br/>PLANS · FIX · CONFLICTS · VOICETAGS · SUMMARIES"]
  S --> X["EXPORT / VERIFY → EXIT 0"]
  X --> D["deliver(): DialogueLock + FidelityCheck + QualityReports"]
  D --> G["Thư mục giao: 6 file<br/>FINAL_VIDEO_PROMPTS.txt · all-video-prompts.xlsx<br/>reference-id-list.txt · reference-prompts.txt/.xlsx · voice-overlay.xlsx<br/>+ Ảnh tham chiếu/ (tên file = ID)"]
  G --> C["docs/qa/flow_contract.py: kiểm contract 6 file<br/>(số prompt, ID ảnh khai báo = đính kèm, LOC mỗi segment,<br/>4/6/8/10/15s, ≤3 người, ≤10 ảnh) → giao nguyên tử + MANIFEST"]
  C --> T["Studio_tool: đọc thư mục giao, render Google Flow / Seedance"]
  G --> R["RenderLedger: bảng render (tab ④)"]
  SX["Bộ Seedance 2 file Excel<br/>(clip 17–45s, nhánh Seedance hoặc IDEA tải về)"] --> FV["FlowConvertService: mỗi clip 1 lượt Claude<br/>(flow-convert-rules.md) → FlowSpec.validate<br/>(≤15s, ≤5 cú, khóa trái/phải, không chữ chồng hình; sai → Claude sửa ≤2 lượt)"]
  FV --> FO["Thư mục kết quả: 2 file Excel cùng định dạng + PROMPTS.txt<br/>.flow-convert/ (kết quả từng clip, chạy lại dùng lại)"]
  G -->|"flowAfterOmni (mặc định bật): tự chạy sau khi giao"| FV
  FO --> T
```

Thư mục giao chỉ để những gì Studio_tool đọc; tài liệu khác vào `Tài liệu phụ/` (`PipelineService.EXTRA_DIR`, `DeliveryTidyTest`).

## 3. Bản đồ code (Codebase Map)

| Đường dẫn | Vai trò |
|---|---|
| `HUONG-DAN.md` | Hướng dẫn chạy, ba luồng nghiệp vụ, khác app cũ |
| `build.bat` | Build giao diện + jar, chạy toàn bộ test (luật lint) |
| `start.bat` | Mở app trong cửa sổ riêng (cổng 8097) |
| `build-package.bat` | Đóng gói bản cài (dùng `packaging/`) |
| `.github/workflows/release.yml` | Tự cập nhật: mỗi lần đẩy lên main → build + test + đóng gói trên GitHub Actions → Release `v2.6.N` có `PAM-Studio-Setup.exe` |
| `packaging/` | Tệp đóng gói bản phát hành |
| `docs/` | Kế hoạch, báo cáo, hướng dẫn |
| `docs/YEU-CAU-VA-LUAT-CODE.md` | Yêu cầu theo vai + bảng luật lint |
| `docs/SO-LOI.md` | Sổ lỗi đã sửa: mỗi lỗi một dòng + test giữ |
| `docs/patches/engine-tong-hop.patch` | Mọi sửa đổi engine so với bản gốc (một file) |
| `docs/patches/make-engine-patch.mjs` | Sinh lại patch tổng hợp (R-DEV-9) |
| `docs/qa/` | Script kiểm chất lượng thủ công |
| `docs/qa/flow_contract.py` | Kiểm contract 6 file trước Studio_tool/Flow; `--deliver` chỉ chép khi đạt (test: `test_flow_contract.py`) |
| `docs/ablation/` | Thử nghiệm ablation engine |
| `docs/huong-dan/` | Nguồn hướng dẫn HTML/PDF |
| `data/rules.json` | Bộ quy chuẩn nội dung (quy chế làm video) |
| `backend/pom.xml` | Maven, Spring Boot, jar `pam-studio.jar` |
| `backend/src/main/java/studio/script/` | Toàn bộ backend (một package phẳng) |
| `backend/src/main/java/studio/script/ScriptStudioApplication.java` | Điểm vào Spring Boot, cổng, mở cửa sổ |
| `backend/src/main/java/studio/script/ApiController.java` | Toàn bộ REST `/api` (dự án, Writer, cầu nối, Omni, render, chi phí) |
| `backend/src/main/java/studio/script/WebConfig.java` | Bộ lọc: không lưu đệm index, và **cổng đăng nhập** chặn `/api/**` khi chưa có quyền |
| `backend/src/main/java/studio/script/LicenseClient.java` | Client App Manager (đăng nhập, mã máy, giấy phép ký Ed25519) — bản gốc ở `D:/Dev/App-Manager/client-java` |
| `backend/src/main/java/studio/script/LicenseService.java` | Trạng thái quyền (địa chỉ máy chủ + khóa công khai nhúng sẵn); tự kiểm lại quyền + mạng bằng việc định kỳ của JobRegistry, tới hạn thì dừng việc / tắt app |
| `backend/src/main/java/studio/script/DraftStore.java`, `backend/src/main/java/studio/script/DraftController.java` | Nháp các ô soạn (`drafts.json`); ghi được cả lúc đang khóa, đọc thì phải đăng nhập |
| `backend/src/main/java/studio/script/AccessGuard.java` | Luật đếm giờ khi thu quyền / mất mạng / đăng xuất; hằng số 5 phút nằm ở đây |
| `backend/src/main/java/studio/script/NetProbe.java` | Dò máy có mạng không qua các điểm độc lập với máy chủ quản lý |
| `backend/src/main/java/studio/script/LicenseController.java` | REST đăng nhập: `/api/license/status · login · logout` |
| `backend/src/main/java/studio/script/JobRegistry.java` | Chạy job nền duy nhất (R-DEV-3), xử lý tạm dừng hạn mức |
| `backend/src/main/java/studio/script/Job.java` | Một job: log, trạng thái, `addUsage` ghi chi phí |
| `backend/src/main/java/studio/script/AgentRules.java` | Claude trong engine được chạy script nào, ghi vào đâu (Claude Code và API key) |
| `backend/src/main/java/studio/script/NodeGuard.java` | Rào cho mọi lệnh node trong engine (qua NODE_OPTIONS): file .mjs Claude viết chỉ được nạp như dữ liệu; lệnh Claude gọi chỉ ghi được trong thư mục làm việc |
| `backend/src/main/resources/node-guard/` | `guard.mjs` (kiểm và in lại file dữ liệu) + `babel-parser.cjs` (@babel/parser 7.29.17, MIT, chép nguyên) |
| `backend/src/main/java/studio/script/WinJob.java` | Job Object của Windows (qua JNA): nhóm tiến trình của một việc, tắt được cả tiến trình mồ côi chưa lượt quét nào thấy |
| `backend/src/main/java/studio/script/ProcessTree.java` | Cây tiến trình con của một việc: nhớ cả con cháu đã mồ côi để tắt hết, không đụng tiến trình ngoài app |
| `backend/src/main/java/studio/script/ClaudeService.java` | Cổng gọi Claude chung, chọn model theo bước, phanh chi phí |
| `backend/src/main/java/studio/script/ClaudeCli.java` | Chạy `claude.exe -p`, tắt auto-memory |
| `backend/src/main/java/studio/script/Steps.java` | Khóa bước của mọi lượt gọi Claude |
| `backend/src/main/java/studio/script/CostLedger.java` | Sổ chi phí `cost-ledger.jsonl` |
| `backend/src/main/java/studio/script/IdeaService.java` | Ba nguồn IDEA |
| `backend/src/main/java/studio/script/WriterPipelineService.java` | Khâu viết: chạy MICRO_DRAMA (MicroDramaWriter), chép kết quả runs/<slug>/ về, đóng băng draft-1, duyệt |
| `backend/src/main/java/studio/script/UpdateService.java` | Tự cập nhật: hỏi Release mới nhất trên GitHub, so số bản (`pam-version.properties` do CI ghi), tải + kiểm SHA-256, chạy bộ cài im lặng `/RELAUNCH` |
| `backend/src/main/java/studio/script/MicroDramaWriter.java` | Bộ viết MICRO_DRAMA v2.0-dev (bộ viết duy nhất từ 31/12/2026; Writer Pipeline v0.1 đã gỡ, tag `truoc-bo-writer-v01`): lệnh runner `tools/run.py`, log từng dòng, status.json, cổng thiết kế |
| `backend/src/main/java/studio/script/BridgeService.java` | Cầu nối Writer → input Omni |
| `backend/src/main/java/studio/script/KbImportService.java` | Nhập kịch bản có sẵn (Word + Excel) thành input Omni |
| `backend/src/main/java/studio/script/KbSource.java` | Bộ đọc Word/Excel của biên kịch |
| `backend/src/main/java/studio/script/KbCodes.java` | Giữ mã ảnh tham chiếu của biên kịch tới 6 file |
| `backend/src/main/java/studio/script/WriterProps.java` | Danh mục đạo cụ (mã PROP) cho bước SPECS |
| `backend/src/main/java/studio/script/CastGuard.java` | Giữ đủ dàn nhân vật trước khi sang Omni |
| `backend/src/main/java/studio/script/CastLook.java` | Kiểm tạo hình nhân vật theo thị trường |
| `backend/src/main/java/studio/script/Acting.java` | Hồ sơ diễn xuất theo tính cách |
| `backend/src/main/java/studio/script/ForecastService.java` | Dự báo segment / chi phí trước Omni |
| `backend/src/main/java/studio/script/PipelineService.java` | Chạy Omni (vòng EXIT 10 → Claude), song song STAGING/PLANS, `deliver()` 6 file |
| `backend/src/main/java/studio/script/AgentTools.java` | Công cụ file/shell cho Claude, khóa trong thư mục pipeline |
| `backend/src/main/java/studio/script/AutoPilot.java` | Chế độ tự động: trả lời câu hỏi, chạy tiếp có giới hạn |
| `backend/src/main/java/studio/script/DialogueLock.java` | Khóa thoại nguyên văn trước khi giao (R-DIR-8) |
| `backend/src/main/java/studio/script/FidelityCheck.java` | Độ phủ kịch bản trong prompt đã giao |
| `backend/src/main/java/studio/script/QualityReports.java` | Báo cáo KIEM-TRA-* khi giao |
| `backend/src/main/java/studio/script/EditorSheets.java` | Bảng "Cho dựng" |
| `backend/src/main/java/studio/script/ScriptDocx.java` | Xuất `Kịch bản.docx` |
| `backend/src/main/java/studio/script/RenderLedger.java` | Sổ render từng segment (tab ④) |
| `backend/src/main/java/studio/script/EpisodeMetaService.java` | Metadata phát hành theo tập (sau bước Duyệt) |
| `backend/src/main/java/studio/script/VisualBible.java` | Visual Bible theo series |
| `backend/src/main/java/studio/script/Seedance.java` | Nhánh Seedance: chuẩn bị input, đọc PENDING.md |
| `backend/src/main/java/studio/script/SeedanceScript.java` | Đổi kịch bản sang định dạng Seedance |
| `backend/src/main/java/studio/script/FlowConvertService.java` | Chuyển bộ prompt Seedance (clip dài) sang Google Flow Omni ≤15s: đọc 2 file Excel, Claude viết lại từng clip, xuất cùng định dạng |
| `backend/src/main/java/studio/script/FlowSpec.java` | Một prompt Flow Omni: luật kiểm bằng code (≤15s, ≤5 cú, trái/phải, chữ cấm) + khuôn chữ cố định |
| `backend/src/main/resources/flow-convert-rules.md` | Luật chuyển đổi gửi Claude (rút từ render thật 17/12/2026) |
| `backend/src/main/java/studio/script/RulesStore.java` | Quy chuẩn nội dung, `rules.block` nạp vào prompt |
| `backend/src/main/java/studio/script/ProjectStore.java` | Lưu `project.json` |
| `backend/src/main/java/studio/script/SettingsStore.java` | Cài đặt app |
| `backend/src/main/java/studio/script/Paths2.java` | Thư mục gốc app (không gắn cứng đường dẫn) |
| `backend/src/main/java/studio/script/Engines.java` | Chọn thư mục engine Writer / Omni |
| `backend/src/main/resources/application.properties` | Cổng 8097, cấu hình Spring |
| `backend/src/main/resources/dialogue-lock.mjs` | Script Node so thoại với kịch bản (DialogueLock) |
| `backend/src/main/resources/fidelity.mjs` | Script Node đo độ phủ (FidelityCheck) |
| `backend/src/main/resources/seedance-fidelity.mjs` | Độ phủ cho nhánh Seedance |
| `backend/src/test/java/studio/script/ProjectRulesTest.java` | Luật lint R-DEV / R-BIZ / R-DIR |
| `backend/src/test/java/studio/script/ArchitectureMapTest.java` | Kiểm bản đồ này còn khớp cây thư mục |
| `backend/src/test/java/studio/script/DialogueLockTest.java` | Chạy thật khóa thoại |
| `backend/src/test/java/studio/script/DeliveryTidyTest.java` | Thư mục giao chỉ chứa cái Studio_tool đọc |
| `backend/src/test/java/studio/script/FlowSpecTest.java` | Luật FlowSpec, đọc / xuất Excel Seedance → Flow (không gọi Claude) |
| `frontend/vite.config.js` | Dev server + proxy `/api` |
| `frontend/src/draftQueue.js`, `frontend/test/` | Hàng đợi ghi nháp (không phụ thuộc Vue) + test bằng `npm test` |
| `frontend/src/drafts.js` + `components/DraftNote.vue` | Tự giữ nháp các ô soạn dài, khôi phục khi vào lại; ô soạn mới phải dùng `useDraft` |
| `frontend/src/api.js` | Cổng gọi server duy nhất (R-DEV-7) |
| `frontend/src/Root.vue` | Cổng đăng nhập: chỉ hiện App khi tài khoản còn quyền (App Manager) |
| `frontend/src/App.vue` | Khung app, danh sách dự án |
| `frontend/src/components/` | Các tab/panel giao diện (gồm `LoginGate.vue` màn đăng nhập) |
| `frontend/src/components/festive/` | Hiệu ứng Tết 2027 cho màn đăng nhập (cánh hoa mai/đào rơi `petals.js` + lồng đèn `TetBackground.vue`, confetti `TetConfetti.vue`, trạng thái dùng chung `useFestive.js` — tôn trọng reduced-motion) |
| `frontend/src/components/ProjectView.vue` | Màn hình một dự án (các bước ①–④) |
| `frontend/src/components/WriterPanel.vue` | Bước Writer / duyệt |
| `frontend/src/components/ScriptInput.vue` | Nhập kịch bản có sẵn |
| `frontend/src/components/OmniPanel.vue` | Dự báo + chạy Omni |
| `frontend/src/components/RenderBoard.vue` | Bảng render, kiểm ảnh trước render |
| `frontend/src/components/UpdateBanner.vue` | Nút Cập nhật ở thanh bên: hỏi bản mới lúc mở app + mỗi 30 phút, thông báo; bấm → xác nhận → cài (Tự cài bản mới bật thì khỏi bấm) |
| `frontend/src/components/SettingsDialog.vue` | Cài đặt, model theo bước (R-BIZ-2) |
| `engines/MANIFEST.sha256` | Hash khóa engine gốc |
| `engines/PATCH-DAO-DIEN.sha256` | Hash các file engine đã vá có duyệt |
| `engines/omni-flash-b/` | Omni Nhánh B 15s (không sửa) |
| `engines/omni-flash-b/run-pipeline.mjs` | Điểm vào Omni, mã thoát 0/10/2/3/1 |
| `engines/omni-flash-b/CLAUDE.md` | Định nghĩa các STAGE của Omni |
| `engines/seedance25/` | Engine Seedance nhánh 888API — gói `Seedance25-Pipeline-2026-12-30-v11` của sếp (director/1, có bước 4b đọc lại prompt): route 888api-30img 30 s; PAM chỉ vá `tools/production_preset.mjs` (`--max-s`). Bản 24/12: tag `truoc-seedance-30-12`; bản trước nữa: tag `truoc-seedance-v6` |
| `engines/seedance25-happywan/` | Engine Seedance nhánh Happywan — gói `Seedance25-Pipeline-Happywan-2026-12-30-b` của sếp: route happywan-45s 45 s, 50 ảnh, prompt ≤ 18.000 ký tự; cùng bản vá `--max-s`. Phim Happywan làm dở ở `seedance25/films` được chuyển sang đây ở lần chạy sau |
| `engines/micro-drama/` | Bộ viết MICRO_DRAMA v2.0-dev của sếp (DNA thể loại, commit cdedcea 27/12/2026; không có `.git`). PAM chỉ vá `tools/run.py` + `tools/cost_report.py`: `MICRO_DRAMA_LOG_ROOT` (app đặt `data/micro-drama-logs`). Lượt chạy ở `runs/<slug>/` |
