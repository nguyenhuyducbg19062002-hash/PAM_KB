# Báo cáo ca chạy đêm 16→17/12/2026

Kết quả: phim drama gốc **LEAVE HER — EP01 The Price of Yes**, bộ 6 file Omni có **30 prompt video** (tổng 387s, mỗi prompt 4/6/8/10/15s). Bộ này qua 28/28 gate của engine, qua bộ kiểm contract mới (`--expect 30`) và hai vòng chấm chéo độc lập. Không render thật trên Flow (xem mục 7).

## 1. Tiến trình cũ & nhánh Git

- 22:50 không có job nào ghi vào PAM_KB hay Studio_tool. Các tiến trình `node` đang chạy là của app Codex, không đụng hai repo này nên không phải chờ.
- Nhánh `night-run/pam-studio-drama-30prompts-20261216`:
  - PAM_KB: nhánh đã có sẵn từ 22:39, 0 commit. Ca đêm thêm 7 commit, tất cả nằm trong `docs/`, `ARCHITECTURE.md`, test, `.gitignore`, `.gitattributes`, và **không đụng `engines/`**.
  - Studio_tool: nhánh mới, 2 commit (`ARCHITECTURE.md`, `ArchitectureMapTest`, 1 dòng trong `CLAUDE.md`).
- Working tree sạch ở cả hai repo. Riêng `Studio_tool/.claude/` là file chưa track có từ trước ca, ca đêm không đụng tới.
- Xem nhanh: `git log --oneline main..night-run/pam-studio-drama-30prompts-20261216`.

## 2. Kế hoạch → kết quả

Kế hoạch: `KE-HOACH.md`. Lệch so với kế hoạch:

- **30 segment phải đo bằng engine, không ước lượng.** Kịch bản 1.348 chữ chỉ ra 25 segment (hệ số "965 chữ → 23" của selftest không dùng lại được). Bộ chia segment của engine khóa khung, plan không thêm được segment, nên Agent 5 nới kịch bản và đo bằng chính engine. Kết quả: 1.480 chữ → đúng 30, đo lại trên phim thật có ghim `renderSeconds`.
- **Hai segment chuyển cảnh 4s** (E01-12 cửa kho khép dần thành đen; E01-30 mặt Elena tối dần) là do engine đọc "Cut to black." thành một segment riêng. Tôi giữ chúng vì chúng là video chuyển cảnh thật và có nội dung để render.
- Agent 6 chỉ làm SPECS→STAGING. PLANS do Agent 4 (S1–S3) và Agent 9 (S4–S6) viết song song trên bản sao riêng rồi gộp, đúng quy trình engine.

## 3. Đội AI (10/10) & chấm chéo

| # | Vai | Việc | Kết quả | Ai chấm |
|---|---|---|---|---|
| Lead | Điều phối | Bước 1, cài app, viết bộ kiểm contract, SUMMARIES, sửa nguồn, giao, báo cáo | — | Agent 7, 8 |
| 2 | Graphify | `ARCHITECTURE.md` + `ArchitectureMapTest` cho 2 repo | Đạt | Agent 8 (kiểm 149 đường dẫn) |
| 3 | Flow & nghiên cứu | Studio_tool→Flow, IDEA 38, 24 lỗi cũ, tài liệu Google | Đạt | Lead |
| 4 | Thử prompt | 3 biến thể plan pilot, rồi viết S1–S3 | Đạt | Giám khảo mù, Agent 7 |
| 5 | Biên kịch | Kịch bản gốc + nới tới 30 segment | Đạt | Lead, Agent 7 |
| 6 | Chạy pipeline | SPECS / BRIEF / STAGING (2 lượt) | Đạt | gate engine, Agent 7 |
| — | Giám khảo mù | Chấm 3 packet ẩn danh, 3 lượt | Đạt | Lead (soát lại từng lỗi) |
| 9 | Viết plan | S4–S6 | Đạt | Agent 7 |
| 7 | Kiểm thử + nội dung | Test, đột biến, chấm 30 prompt | Đạt | — |
| 8 | Kiểm kỹ thuật | Code / sơ đồ / git / quy chuẩn | Đạt | — |

- **Không agent nào bị loại.** Không ai làm hỏng test hay lệch trục / vị trí đồ vật.
- Lead đã bác 1 kết luận sai của giám khảo: quay qua vai **phải** của Elena thì cô ấy đứng tiền cảnh **trái**, đó là cách dựng OTS chuẩn, không phải lỗi.
- Các lỗi chấm chéo tìm ra đều đã sửa (mục 7).

## 4. Graphify

- `PAM_KB/ARCHITECTURE.md` và `Studio_tool/ARCHITECTURE.md` gồm sơ đồ kiến trúc, sơ đồ luồng dữ liệu (Mermaid) và bản đồ code.
- Luồng: kịch bản → Writer/QC → cầu nối → các STAGE của Omni → `deliver()` → 6 file → `flow_contract.py` → Studio_tool (`ScriptImportService` đọc xlsx theo tên cột → ghép ảnh theo mã → `FlowVideoService` tải ảnh lên, render, tải video).
- **Tự đồng bộ bằng test, không chỉ bằng chữ** (luật R-DEV-11): `ArchitectureMapTest` làm hỏng build khi một đường dẫn trong bản đồ không còn tồn tại, hoặc khi có thư mục module mới mà bản đồ chưa nhắc tới. Agent 2 và Agent 8 đã đổi tên thử một thư mục để chứng minh test báo hỏng.
- Lưu ý: Studio_tool `build-desktop.ps1` dùng `-DskipTests`, nên test này chỉ chạy khi gọi `mvnw test`.

## 5. Flow / ảnh / góc máy / thử nghiệm

Chi tiết: `NGHIEN-CUU-FLOW-VA-LOI-CU.md` (file:dòng + URL Google). Những điểm chính:

- **Studio_tool chỉ đọc `all-video-prompts.xlsx`.**
  - Flow không biết mã ảnh (ảnh tải lên tên `upload_*.jpg`), nên thứ tự ảnh trong cột Reference IDs chính là cách ghép ảnh với nhân vật.
  - Model mặc định `veo_3_lite` chỉ nhận 3 ảnh và 8s. **Phải chọn Omni (`omi-1.2`)** cho bộ này.
  - Quá 10 ảnh thì cả clip bị dừng.
- **Thử nghiệm:** 3 cách viết plan cho Cảnh 1, đều qua mọi gate, chấm mù 3 lượt. Kết quả: **B "neo không gian" 41,3/60** · A "như brief" 38,0 · C "tối giản" 37,3. B thắng hơn 2 điểm nên GIỮ B, BỎ A và C (đúng ngưỡng `quychuan moi`). B còn ngắn hơn A.
  - Bằng chứng: `thu-nghiem/`. Luật rút ra: `nguon-san-xuat/planning/PILOT-LESSONS.md`.
- **Luật giữ lại (cách B):**
  - Mỗi cut gọi tên mốc cố định của phòng, kèm phía khung.
  - Cận mặt ghi thứ phía sau mặt và giờ trong ngày.
  - Cut có 2 người: mỗi người có phía khung và hướng mặt.
  - Mỗi cut một hành động chính.
  - Đạo cụ luôn kèm chỗ và trạng thái.
  - Thoại không chạy sang cận mặt của người khác.
  - Nhẫn được đính ảnh ở mọi cut thấy tay trái khi đang đeo.
- **Lỗi do bước rút gọn của engine, đã chặn từ dữ liệu nguồn:**
  - `J..` / `W..`: tên đạo cụ kết thúc bằng dấu chấm.
  - "bob with,": engine cắt mô tả tóc lấy 5 từ đầu.
  - "on the windowsill on the … sink": tọa độ khung ảnh nằm trong lòng bồn rửa.
  - "sealed" khi phong bì đã xé, "folded" khi tờ giấy đang mở: tên vật mang trạng thái cố định.
  - Xưởng bị ghi "windows" trong khi ảnh bối cảnh không có cửa sổ: đã thêm cửa sổ cao vào spec cho khớp với chữ engine luôn in.
  - Trạng thái "ướt" của Maeve thay ảnh trang phục: đã tả lại đủ bộ đồ.

## 6. App mới, 6 file, kiểm thử

**Cài app trước khi xuất:** engine `setup-check` OK, `--selftest` ra SELFTEST PASSED (lúc 22:55 và Agent 7 chạy lại).

**App mới `docs/qa/flow_contract.py`** (22 test) kiểm:
- đủ 6 file, prompt đánh số liền mạch, không trùng, txt = xlsx;
- mọi `@ID` được khai báo đúng bằng số ảnh được đính kèm, không thiếu, không thừa, không lặp, không có chữ thường;
- mỗi segment có ảnh bối cảnh `LOC-`, tối đa 10 ảnh và tối đa 3 nhân vật;
- thời lượng thuộc {4, 6, 8, 10, 15}s, timeline liền mạch, có khung giữ cuối, mỗi block có cỡ cảnh và hành động;
- đủ số cận mặt.

Cảnh báo (không chặn): từ chỉ vị trí mơ hồ, cụm từ bị lặp, mở cảnh không bằng cỡ rộng.

`--deliver` chỉ chép khi đạt, ghi MANIFEST, và từ chối khi thư mục đích có file lạ.

**6 file** (`output/`):

| File | Nội dung |
|---|---|
| `FINAL_VIDEO_PROMPTS.txt` | 30 prompt video |
| `all-video-prompts.xlsx` | 30 dòng (prompt + Reference IDs + thời lượng + tóm tắt tiếng Việt) |
| `reference-id-list.txt` | 12 mã: 4 nhân vật, 3 bối cảnh, 5 đạo cụ |
| `reference-prompts.txt` | 12 prompt ảnh tham chiếu |
| `reference-prompts.xlsx` | 12 dòng prompt ảnh tham chiếu |
| `voice-overlay.xlsx` | 0 dòng thoại ngoài hình (phim không có V.O.) + 1 cue nhạc |

**Mạch phim** (6 cảnh):
- Đêm trước đám cưới, Maeve tố bố đã trả tiền cho Jonah.
- Phong bì được xé ra: bố trả tiền để Jonah **bỏ đi**, và Jonah chưa từng lĩnh.
- Elena ngồi một mình trên hiên, không lời thoại.
- Lật ngược lần hai: hôn phu của Maeve cũng từng bị mua chuộc.
- Hai chị em làm lành.
- Rạng sáng nhẫn được đeo lại, rồi Walter đến: "She never left us… And she is still alive."

**Bằng chứng** (lệnh chạy được ngay):
- `python -I docs/qa/test_flow_contract.py` → 22/22 OK.
- `python -I docs/qa/flow_contract.py docs/night-run-2026-12-16/output --expect 30` → ĐẠT. Với `--expect 29` thì trượt, exit 1.
- `sha256sum -c MANIFEST.sha256` → 6/6 OK, kể cả trên một bản checkout sạch (`.gitattributes -text`).
- Giao 2 lần cho manifest giống từng byte. Engine xuất lại thì 3 file txt giống từng byte; 3 file xlsx chỉ khác giờ ghi trong `docProps/core.xml`, mọi ô giống hệt.
- PAM `ArchitectureMapTest + ProjectRulesTest` 22/22; toàn bộ test PAM 139 (0 lỗi, 1 skip, do Agent 8 chạy); Studio_tool `ArchitectureMapTest` 1/1, toàn bộ 145 (Agent 2 chạy).
- Agent 7 đếm độc lập: 30/30 prompt, 45/45 câu thoại đúng nguyên văn, tối đa 7 ảnh/clip; cài 6 lỗi đột biến thì bộ kiểm bắt đủ cả 6.

## 7. Lỗi đã bắt & sửa trong đêm, rủi ro, checklist sáng mai

**Đã sửa:**
1. `--deliver` xóa cả thư mục đích (có thể mất `Ảnh tham chiếu/`, do Agent 8 bắt). Nay không xóa gì ngoài 6 file; từ chối khi đích có file lạ hoặc lồng với nguồn; thay bằng đổi tên .old → .tmp. Có test.
2. Bộ kiểm còn thiếu: mã ảnh lặp trong một dòng, mã có chữ thường, block có `Subject:` nhưng thiếu `Action:`, test đặt sai tên, các luật chưa có test (Agent 8 bắt). Đã sửa hết, 14 → 22 test.
3. Bộ kiểm tự báo nhầm "camera Camera", "prompt khác txt" (do xlsx giữ xuống dòng), "lặp cụm" vắt qua hai câu. Đã sửa, kèm test.
4. MANIFEST lệch khi checkout vì git tự đổi LF→CRLF. Đã thêm `.gitattributes -text`.
5. Prompt (Agent 7 bắt):
   - Tờ giấy thiếu chữ nguyên văn: thêm "reads exactly LEAVE HER. … — W.".
   - E01-26 ghi cận cảnh nhưng tả cả người, lại nhồi 4 việc trong 3s.
   - E01-20 Walter ngồi mà không có động tác ngồi xuống.
   - E01-08 Elena "đi tới" bàn trong 2,5s: dời bước đi sang lúc máy đang cận mặt Jonah, ngoài khung.
   - Séc ghi "crisp and uncreased" khác ảnh tham chiếu.
6. Lỗi dữ liệu nguồn ở mục 5.

**Rủi ro còn lại:**
- 28/30 prompt dài 5.000–11.910 ký tự. Đây là phần cố định của engine (`prompt-budget maxChars: 0`), còn nghiên cứu khuyên ≤ 5.000. **Render thử E01-03 và E01-27 (dài nhất) trước khi chạy cả bộ.**
- E01-21: Elena đi khoảng 5–6 m rồi ngồi trong 2,5s. Khung segment bị khóa nên chưa sửa được; xem khi render.
- Khung ảnh trên bậu cửa sổ nằm trái hoặc phải khung hình tùy góc máy (engine tính theo hình học). Ảnh bối cảnh không chứa khung ảnh vì đạo cụ được tách riêng.
- Lỗi chữ do engine sinh, không sửa được nếu không đụng engine đang khóa hash; đề xuất gửi sếp:
  - "goes to X and reaches X"; "beyond the end of the porch beyond";
  - thoại đặt trong ngoặc kép (Google khuyên dùng dấu hai chấm để tránh model vẽ phụ đề);
  - cụm cố định "dawn, pale light at the windows" trong `compiler.mjs`.
- Contract mới chỉ chạy khi gọi tay, chưa gắn vào `PipelineService.deliver()` hay `build.bat`. Muốn gắn thì sửa Java — chưa làm vì ngoài phạm vi một ca đêm.
- Chấm mù là 1 giám khảo × 3 lượt đổi thứ tự, chưa phải 3 giám khảo độc lập (giới hạn 10 AI).

**Checklist duyệt sáng mai:**
- [ ] Đọc kịch bản `kich-ban/` (đúng gu chưa?).
- [ ] Xem `thu-nghiem/JUDGE.md`: đồng ý chọn cách B?
- [ ] Đọc nhanh 30 dòng tóm tắt tiếng Việt trong `all-video-prompts.xlsx`.
- [ ] Tạo 12 ảnh theo `reference-prompts.xlsx`, tên file = mã (`CHAR-ELENA-1.jpg` …), ở **thư mục giao riêng**, không phải `docs/…/output`.
- [ ] Studio_tool: chọn model **Omni (omi-1.2)**, render thử E01-03, E01-21, E01-27, E01-08.
- [ ] Quyết: gắn `flow_contract.py` vào `deliver()` của app? Gửi sếp các đề xuất sửa engine?
- [ ] Duyệt rồi gộp nhánh `night-run/…` vào `main` ở cả hai repo (chưa push).
