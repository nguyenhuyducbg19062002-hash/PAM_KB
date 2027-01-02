# Yêu cầu, luật code bắt buộc và kế hoạch — PAM Studio

> Tài liệu gốc cho mọi thay đổi của app. Mỗi yêu cầu theo 3 vai: **Đạo diễn** (chất lượng phim, đúng phương pháp của sếp),
> **Giám đốc sản xuất / CTO** (ổn định, tự động, không sửa engine), **Kinh doanh** (chi phí đo được, có phanh, kiếm tiền được).
> Phần lớn yêu cầu được biến thành **luật lint chạy tự động** (`backend/src/test/java/studio/script/ProjectRulesTest.java`).
> Luật chạy trong `build.bat` / `mvnw package`: vi phạm thì **build hỏng**, báo mã luật và file:dòng.

## 1. Yêu cầu theo vai

### Đạo diễn

| Mã | Yêu cầu | Vì sao |
|---|---|---|
| Y-DIR-1 | Mọi bước có gọi Claude đều nạp **quy chế làm video** (`rules.block` của bộ quy chuẩn đã tick) | Quy chế của chủ dự án, không được bỏ hay nới |
| Y-DIR-2 | **Người đọc QC độc lập** chỉ nhận 3 thứ: IDEA, chuẩn QC V1.4, `draft-1/final script.md`. Brief lấy nguyên văn RUN_PROMPT 8.1 | RUN_PROMPT 8.1; độc lập thật thì điểm QC mới có nghĩa |
| Y-DIR-3 | **Không thêm luật vào khâu viết**. Phương pháp đọc nguyên văn từ `RUN_PROMPT.md`; không áp giây cố định hay "hook 3s" | RUN_PROMPT §1; QC V1.4 §9 ("không áp giây cố định") |
| Y-DIR-4 | **draft-1 bất biến** sau khi đóng băng | RUN_PROMPT §7: draft-1 là mẫu đánh giá khả năng viết |
| Y-DIR-5 | Nội dung phát hành lấy từ kịch bản (thumbnail, End Hook) phải **trích đúng nguyên văn** | Không để model bịa khoảnh khắc không có trong phim |
| Y-DIR-6 | Hook / tiêu đề / cắt bản ngắn chỉ nằm ở **lớp phát hành, sau bước Duyệt** | Tách nghệ thuật viết khỏi đóng gói phân phối |
| Y-DIR-7 | **Khóa thoại (mọi chế độ):** mọi câu thoại trong bộ giao (prompt video + voice-overlay) đúng **nguyên văn** kịch bản gốc, kể cả chữ hoa / dấu câu (chỉ kiểu ngoặc ' " được đổi); sai là không giao | Chủ dự án 08/12/2026: bên kịch bản duyệt đúng chữ mình viết. Đã gặp ở phim test the-spare-key: Claude đổi `"by Friday"` trong bản sao |

### Giám đốc sản xuất / CTO

| Mã | Yêu cầu | Vì sao |
|---|---|---|
| Y-DEV-1 | **Engine gốc của sếp giữ nguyên từng byte** (Writer Pipeline v0.1, Omni Nhánh B 15s), so bằng `engines/MANIFEST.sha256` | CLAUDE.md của engine: "không sửa engine, không sửa tools để cho qua" |
| Y-DEV-2 | Gọi Claude **chỉ qua cổng chung** `ClaudeService` / `ClaudeCli` | Một chỗ cho model, sổ chi phí, xử lý hạn mức, tắt auto-memory |
| Y-DEV-3 | Việc chạy lâu **chỉ qua `JobRegistry`** | Có nút Dừng, log ra file, sổ chi phí, một Omni mỗi lúc |
| Y-DEV-4 | **Không gắn cứng đường dẫn máy** (D:\Dev…, C:\Users…) | App giải nén ở máy khác vẫn chạy (`Paths2`, Cài đặt) |
| Y-DEV-5 | Phiên Claude Code của app **tắt auto-memory** | Kết quả chỉ phụ thuộc prompt của app, không phụ thuộc "bài học" chưa ai duyệt |
| Y-DEV-6 | Chạm hạn mức gói Claude → **TẠM DỪNG**, giữ tiến độ, không sinh worker mới | Phim Mayfair từng có 232 phiên chết ngay vì app coi đây là lỗi |
| Y-DEV-7 | Giao diện gọi server **chỉ qua `api.js`** | Một chỗ báo lỗi, timeout |

### Kinh doanh

| Mã | Yêu cầu | Vì sao |
|---|---|---|
| Y-BIZ-1 | Chi phí **chỉ được ghi qua `Job.addUsage`**, vào sổ `cost-ledger.jsonl`, ngay sau mỗi lượt gọi | App cũ cộng lúc job kết thúc nên mất số (Page Six ghi $39, thực tế ≈ $88) |
| Y-BIZ-2 | Mỗi lượt gọi Claude mang một **khóa bước** (`Steps`). Mọi khóa đều chọn được model / effort trong Cài đặt | Hạ model đúng chỗ (PLANS ≈ 85–90% token), chi phí gộp được theo bước |
| Y-BIZ-3 | Mỗi dịch vụ gọi Claude có **phanh chi phí**: `checkBudget(...)` trước mỗi lượt, hoặc khai `lint:bounded-calls(N≤3)` | Không có vòng lặp nào đốt tiền vô hạn |
| Y-BIZ-4 | Lần chạy Omni đầu tiên phải **xác nhận dự báo** khối lượng / chi phí | Chi phí tỷ lệ với số segment; chủ dự án quyết trước khi tiêu |

## 2. Luật lint (bản thi hành của yêu cầu)

| Luật | Vai | Kiểm gì | Vi phạm thì sửa thế nào |
|---|---|---|---|
| R-DEV-1 | CTO | Mọi file trong `engines/` khớp `MANIFEST.sha256` + `PATCH-DAO-DIEN.sha256` (trừ các file đã cắt bỏ có chủ đích trong `PATCH-CONTEXT-REMOVED.txt`, bỏ qua khác biệt CRLF/LF); không có file lạ, trừ thư mục phim engine tự tạo (`production-<phim>`, `input-*`, `work`, `output`, `inbox`; Seedance `films/<phim>`; MICRO_DRAMA `runs/<phim>`, `__pycache__`) | Trả file về bản gốc, hoặc cập nhật `PATCH-DAO-DIEN.sha256` / `PATCH-CONTEXT-REMOVED.txt` khi có bản vá được duyệt |
| R-DEV-2 | CTO | Chỉ `ClaudeService` tạo client Anthropic. Chỉ `ClaudeService`/`PipelineService` gọi `cli.run`. Chỉ `ClaudeCli` chạy `claude.exe` | Gọi `claude.text(...)` |
| R-DEV-3 | CTO | `new Thread`, `Executors.`, `CompletableFuture.*Async` chỉ có trong JobRegistry, PipelineService, ClaudeCli, AgentTools | Bọc việc bằng `jobs.start(projectId, kind, job -> …)` |
| R-DEV-4 | CTO | Không có chuỗi chứa `D:\Dev` / `C:\Users` trong code Java / Vue (chú thích thì được) | Dùng `Paths2.home()`, `Paths2.data()`, hoặc Cài đặt |
| R-DEV-5 | CTO | `ClaudeCli` đặt `CLAUDE_CODE_DISABLE_AUTO_MEMORY` | Không gỡ dòng đó |
| R-DEV-6 | CTO | `JobRegistry` và `PipelineService` xử lý `RateLimitPause` | Bắt `RateLimitPause` → PAUSED, dừng đợt song song |
| R-DEV-7 | CTO | Component Vue không `import axios`, không gọi `fetch(`, không ghi cứng cổng | `import api from '../api'` |
| R-DEV-8 | CTO | Tài liệu ngữ cảnh & prompt hệ thống (`CLAUDE.md`, `SKILL.md`, `references/`, `RulesStore.CRAFT/CRAFT_OMNI`, `Acting.PROFILE_RULES`) nằm trong giới hạn byte, mọi `Steps.OMNI` có trong `CLAUDE.md`, không trỏ file đã xóa | Xóa chữ thừa/nhật ký lặp, giữ gọn quy tắc nghiệp vụ không thể kiểm bằng code |
| R-DEV-9 | CTO | Mọi file trong `PATCH-DAO-DIEN.sha256` / `PATCH-CONTEXT-REMOVED.txt` có trong `docs/patches/engine-tong-hop.patch`, và `engine-tong-hop.stamp` khớp hai file đó (patch sinh lại sau lần đổi engine gần nhất) | `tools\node\node.exe docs\patches\make-engine-patch.mjs` (bản gốc chưa có trong git thì chép vào `docs/patches/goc-manifest/`) |
| R-DEV-10 | CTO | Chạy song song với Script-Studio-2: `server.port` ≠ 8096 và khớp `ScriptStudioApplication.PORT` + proxy `vite.config.js`; `/api/ping` trả mã app; cổng bận thì kiểm mã app (`isPamRunning`) trước khi mở cửa sổ; thư mục giao mặc định không dùng "KB …" / "KET QUA - …" | Sửa cả ba chỗ cổng cùng lúc; giữ tên thư mục giao có chữ PAM |
| R-DEV-11 | CTO | Mọi đường dẫn trong "Bản đồ code" của `ARCHITECTURE.md` tồn tại và mọi thư mục module có trong bản đồ (`ArchitectureMapTest`) | Sửa `ARCHITECTURE.md` trong cùng thay đổi |
| R-DEV-12 | CTO | Luồng Seedance (888API + Happywan, chung code Java; từ 30/12/2026 mỗi nhánh một engine: `engines/seedance25`, `engines/seedance25-happywan`) tách riêng: vòng chạy nằm ở `SeedanceRun.java`; `PipelineService` chỉ rẽ nhánh `new SeedanceRun(this).run(...)`; `SeedanceRun` không dùng phần của Omni | Chuyển code Seedance về `SeedanceRun` / `Seedance` / `SeedanceScript`; phần khác nhau giữa 888API và Happywan đặt ở `routes.json` |
| R-DEV-13 | CTO | Claude làm trong engine chỉ chạy đúng các script kiểm và chỉ ghi vào phần việc của mình (`AgentRules`, dùng cho cả Claude Code và API key); không cho chạy cả một trình thông dịch | Engine bảo chạy script mới thì thêm tên vào `AgentRules.OMNI_SCRIPTS` |
| R-BIZ-1 | KD | `.cost +=` / `totalCost` chỉ có ở `Job.java`; `addUsage(` chỉ có ở Job / ClaudeService / ClaudeCli | Để cổng Claude tự ghi |
| R-BIZ-2 | KD | Mọi `claude.text(...)` truyền `Steps.*` (hoặc biến `step`). Mọi khóa trong `Steps.APP` và `Steps.OMNI` đều có dòng trong `STEPS` của `SettingsDialog.vue`. `ClaudeService` từ chối khóa lạ lúc chạy | Thêm hằng vào `Steps.java` và một dòng vào `SettingsDialog.vue` |
| R-BIZ-3 | KD | File gọi Claude (trừ cổng) có `checkBudget(` hoặc dấu `lint:bounded-calls(N)` với N ≤ 3 | Thêm `checkBudget(job)` trong vòng lặp, hoặc dấu kèm lý do số lượt tối đa |
| R-BIZ-4 | KD | `ApiController.runOmni` từ chối lần đầu khi thiếu `acceptForecast` | Không bỏ bước xác nhận |
| R-DIR-1 | ĐD | File gọi Claude (trừ cổng) có `rules.block(` | Nạp `rules.block(p.ruleIds)` vào system prompt; thiếu thì báo lỗi |
| R-DIR-2 | ĐD | Khâu viết là runner MICRO_DRAMA của sếp (từ 31/12/2026, bộ v0.1 đã gỡ): `WriterPipelineService` / `MicroDramaWriter` không gọi Claude trực tiếp; `MicroDramaWriter` chạy `tools/run.py` của gói | Để runner làm mọi bước viết / kiểm; app chỉ chạy lệnh, đọc kết quả |
| R-DIR-3 | ĐD | `WriterPipelineService` + `MicroDramaWriter` không có chữ "3 giây / 3 seconds / hook 3s / cliffhanger bắt buộc" | Hook / nhịp cố định chỉ đặt ở lớp phát hành (`EpisodeMetaService`) |
| R-DIR-4 | ĐD | Ngoài `WriterPipelineService` không dòng nào vừa nhắc `draft-1` vừa ghi / copy / move / delete | Đọc draft-1 thôi; bản sửa vào draft-2 |
| R-DIR-5 | ĐD | `EpisodeMetaService` bỏ thumbnail không trích đúng nguyên văn | Giữ phép kiểm `text.contains(...)` |
| R-DIR-8 | ĐD | Khóa thoại (Y-DIR-7): `deliver()` chạy `DialogueLock.scan(..., true, …)` trước khi chép 6 file và dừng khi không đạt; vòng pipeline kiểm bản sao `input-<phim>/` sau mỗi lượt Claude (sai thì bắt trả nguyên văn, 2 lần rồi tạm dừng); `keepDialogue = true` mọi chế độ. Chạy thật: `DialogueLockTest` | Không gỡ bước kiểm; câu nào cần đổi thì người dùng sửa trong kịch bản của mình |

**Đổi luật:** sửa bảng này trước (lý do, ai duyệt), rồi mới sửa `ProjectRulesTest`. Không tắt luật để build qua.
Đã thử: cố ý sửa 1 file engine và thêm 1 file lạ thì R-DEV-1 báo đúng cả hai và build hỏng.

## 3. Kế hoạch — làm từng việc một

| # | Việc | Vai chính | Trạng thái |
|---|---|---|---|
| 1 | Yêu cầu + luật lint (tài liệu này, `ProjectRulesTest`, `Steps`, manifest engine) | cả 3 | ✅ 21/11 |
| 2 | Chuyển 4 lỗi engine cho sếp (`docs/BAO-SEP-LOI-ENGINE.md`), có bằng chứng. Đã kiểm: cả 4 thuộc engine gốc | Đạo diễn + CTO | ✅ 21/11 |
| 3 | Shortcut Desktop "Script Studio 2" (chạy bằng javaw.exe có chữ ký, né Avast) | CTO | ✅ 21/11 |
| 4 | Nhập dự án từ app cũ (nút “⤓ Nhập từ app cũ”): input, writer, nơi giao + bảng render, chi phí cũ. Không nhập phim trong engine. Đã nhập 3 dự án | CTO + KD | ✅ 21/11 |
| 5 | Chạy trọn mẫu selftest 4 cảnh trong app tới 6 file: 12 segment, 2,52 phút, $10,33, 27 phút, không bước nào lặp. Đã dùng để sửa công thức dự báo | CTO + KD | ✅ 21/11 |
| 6 | Chạy trọn một IDEA ngắn (*The Receipt*) qua Writer (QC 72/100, Sửa cục bộ) → 1 vòng sửa → Duyệt draft-2 → cầu nối → Omni: 33 segment, 6,73 phút, 6/6 file. Tổng $27,77 (Writer 4,74 · cầu nối 0,14 · Omni 22,90), khoảng 2 giờ | cả 3 | ✅ 21/11 |
| 8 | Tối ưu cho phim dài (30 phút / 150 segment): máy tính mục tiêu (ra ~30 cảnh, 4–6 segment/cảnh); PLANS gom cảnh ~6 segment/worker, việc to chạy trước; STAGING + TIMING chạy song song theo cảnh (đã thử thật: engine chấp nhận phần gộp ngay vòng đầu) | CTO + KD | ✅ 21/11 |
| 7 | Giai đoạn 3 (đa kênh, phân tích A/B từ số liệu thật, thương mại hóa): làm sau khi có số liệu thật từ 5–6 | KD | để sau |

## 4. Số liệu thật (21/11/2026, gói Claude, Opus 5.5 effort high; $ là giá quy đổi)

| Phim | Segment | Phút video | Omni $ | $/phút (Omni) | PLANS chiếm | Vòng lặp lại |
|---|---|---|---|---|---|---|
| Mẫu selftest 4 cảnh | 12 | 2,52 | 10,33 | 4,10 | 56% | 0 |
| The Receipt (2 tập) | 33 | 6,73 | 22,90 | 4,12 | 69% | 0 |

- Dự báo Omni cho The Receipt là $13–27; thực tế $22,90.
- Phần dựng phim (SPEAKERS…TIMING) tốn $6,23. Phần theo segment tốn $16,67, tức $0,51/segment.
- Lần tới nên thử hạ PLANS/FIX xuống Sonnet trên một phim ngắn như thế này, rồi so chất lượng plan và tỷ lệ qua gate.
- Thấy khi kiểm worker: vài lệnh shell bị luật quyền chặn nên worker phải đổi cách, tốn thêm vài lượt. Chưa đo được tốn bao nhiêu; cần xem log nếu muốn cho phép thêm lệnh chỉ đọc.

### STAGING / TIMING song song (thử thật 21/11, 4 cảnh, 2 Claude)

| Bước | Tuần tự | Song song |
|---|---|---|
| STAGING | 6,3 phút · $1,98 | 4,6 phút · $2,45 |
| TIMING | 1,4 phút · $0,40 | 1,1 phút · $0,52 |

- Nhanh hơn nhưng tốn hơn khoảng 25% token, vì mỗi Claude tự đọc phần nền.
- Chỉ bật khi còn từ 3 cảnh trở lên và Cài đặt cho phép hơn 1 Claude song song.
- Phim 150 segment: STAGING ước rút từ khoảng 60 phút xuống khoảng 10 phút (6 Claude).
