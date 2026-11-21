# Audit pipeline Omni Flash V4: đạo diễn, kể chuyện bằng hình, không gian/ánh sáng, liên tục, âm thanh (Agent A, 2026-11-05)

Phạm vi: chỉ repo `D:\Omni Flash V4`. Chỉ đọc, không sửa file vận hành, không chạy build/production. Mọi số đếm dưới đây do script chỉ-đọc in ra stdout (script nằm ngoài repo, xem Phụ lục A). Mức xác minh ghi theo ba mức của yêu cầu: **ĐCM** = đã chứng minh (trên chữ/code/dữ liệu), **GT** = giả thuyết, **CĐDL** = chưa đủ dữ liệu.

Viết tắt đường dẫn:
- `SK` = `production/seedance/shuohao-skills/skills/seedance-production`
- `TPL` = `production-template/tools`
- `WED` = `production-the-wedding-she-won-t-save` (phim mới nhất có đủ plan, 257 segment, xuất 2026-11-04)
- `DW` = `production-the-dishwasher-with-the-million-dollar` (298 segment, xuất 2026-10-31; `output/Test 11/FINAL_VIDEO_PROMPTS.txt` giống từng byte `output/the-dishwasher-with-the-million-dollar/FINAL_VIDEO_PROMPTS.txt`, kiểm bằng `cmp`)
- `HC` = `production-heard-chef` (267 segment, 2026-10-30), `KB` = `production-kbha-tap3-v4` (348 segment, 2026-10-23), `UN` = `production-untitled-micro-drama-the-ruined` (32 segment, 2026-11-04)

Phiên bản đánh giá: **bản trên đĩa ngày 2026-11-05**. Commit cuối là `d778134` (2026-10-23); có 169 file đổi chưa commit (git status). Mọi thứ sau 2026-10-23 (lean, khai báo reference, speech fusion, view-geometry, các phim DW/HC/WED/UN) chỉ có trên đĩa, không có trong lịch sử git; mốc thời gian dựa vào mtime file.

---

## 1. Kết luận

**Khả năng đang có.** Pipeline có một khâu thật sự ra quyết định hình ảnh: model viết plan cho từng segment (`planning/full-plan/sc-*.mjs`), mỗi cut có cỡ cảnh, máy, ống kính, vị trí máy, bố cục, hành động, diễn xuất, hướng nhìn, lấy nét, ánh sáng, tiếng. Compiler chép gần như nguyên văn các trường đó vào prompt cuối (`SK/scripts/compiler.mjs:322-362`). Khi kịch bản có hình ảnh mạnh, plan cho ra lựa chọn có chức năng kể chuyện (insert bàn tay tháo nhẫn, toàn cảnh khán phòng không ai đứng dậy, motif khay bạc và tiếng "clink" lặp lại từ tập 2 sang tập 17; case 1). Chữ của plan tới prompt cuối, nên khâu viết plan là nơi tốt nhất để can thiệp.

**Điểm thiếu.**
1. Không có bước nào quyết định ý đồ hình ảnh ở cấp cảnh: điều khán giả cần biết/chờ, thứ tự hé lộ, ai kiểm soát không gian, chiến lược máy và ánh sáng của cảnh, lý do chọn shot. Brief phim chỉ có cốt truyện, mẫu diễn xuất và quy tắc nguồn; bảng staging chỉ có vị trí lúc mở cảnh. Các quyết định này do từng tác giả segment tự chọn, chạy song song 5–8 agent, không chỗ nào ghi lại hay kiểm (ĐCM, mục 5-D1).
2. Điểm cắt, số cut và thời lượng cut do code chia theo beat và số chữ của câu thoại, rồi bị khóa. Một gate buộc người nói phải có mặt trong cut chứa câu thoại của họ. Kết quả là phim được chia theo lời thoại và máy bám người nói: 100% cut sở hữu một câu thoại có người nói trong khung; 52–63% cut đó chỉ có mình người nói (ĐCM, 5-D2).
3. Phân bố máy thực tế: trung cảnh 47–49%, cận 39–43%, toàn 8–11%. Máy tĩnh 62–97% số cut, đẩy máy 1–30% (prompt in là "slow push in"). Ống 85mm khoảng 40%. Chiều sâu chủ yếu được tả bằng nền mờ (67–80% cut). Đây là phân bố trong chữ của plan, chưa phải trong video (ĐCM về phân bố; quan hệ nhân quả với luật/mẫu là GT, 5-D3).

**Nơi dữ liệu bị mất hoặc sai.**
- Bước lean/compact thay ảnh giữ cuối do tác giả viết (`endHold.state`) bằng `endState` (dữ liệu nối cảnh, liệt kê mọi người). Mất 159/159 `endHold.state` ở WED và 228/229 ở DW. 52% segment WED có "Held composition" gọi tên người không có trong cut cuối (ĐCM, 5-C2).
- Mỗi prompt in hai mô tả "khoảnh khắc mở đầu" (`blocking` và `Opening state`): 257/257 prompt WED. Có ca hai mô tả cho cùng một người quay về hai hướng khác nhau, ví dụ prompt 55 của WED (ĐCM, 5-C1).
- Chữ trên đạo cụ là thông tin hé lộ thì bị luật cấm tên/cấm chữ số làm mất hoặc làm lệch: "MASON" trên màn hình điện thoại thành "a caller name in capital letters"; tờ giấy "Wind over 15 mph" được viết hai kiểu ở hai segment (ĐCM, case 2–3).
- Ảnh reference địa điểm là ảnh trống, tầm mắt, một trạng thái ánh sáng cho mọi cảnh dùng chung. LOC-5 của WED là ảnh ban ngày u ám, dùng cho 19 cảnh từ 1 giờ chiều tới đêm (ĐCM về đầu vào; ảnh hưởng lên video: CĐDL).
- Nhạc: pipeline không xin nhạc. 100% prompt có câu cấm nhạc. Nhưng ở 17 prompt (KB 16, WED 1) phần mô tả âm thanh lại có nhạc diegetic ("live melody", "party music swelling", "a soft melody from a small speaker"), mâu thuẫn ngay trong một prompt. Cue nhạc của kịch bản (♪ ở HC) bị bỏ lặng, không giao cho khâu dựng (ĐCM, 5-A).

**Giới hạn lớn nhất.** Không có clip, khung hình hay âm thanh render nào của builder hiện hành (v4 lean). Bằng chứng render duy nhất trong repo là bộ chuẩn 01 (KB Hà, builder v6 đã bỏ, `test/bo-chuan-01/ket-qua-lan-1/KET-QUA.md`) và lời mô tả ca prompt 7 của DW trong tài liệu. Vì vậy báo cáo dừng ở mức thiết kế và dữ liệu. Báo cáo không kết luận model đã thực thi đúng hay sai, và không kết luận được nhạc trong clip đến từ prompt hay từ model (5-A5).

---

## 2. Pipeline thực tế và trách nhiệm từng bước

Điểm khởi chạy duy nhất: `run-pipeline.mjs` (stages ở `run-pipeline.mjs:147-300`). Luật engine: `SK/SKILL.md`, `SK/references/*.md`. Tool của phim là bản chép của `TPL` (`check-tools-sync.mjs`: DW, WED, UN đồng bộ; HC, KB, phim the-dons lệch 7 chỗ, tức bản tool cũ hơn). Phim `the-dons-forgotten-queen` ghim builder v6 đã bỏ, chỉ là bản cũ, không đánh giá.

```
kịch bản + characters (.md)
  │ FILES/TRANSLATE/INPUT  (code: parse-source.mjs; model dịch nếu cần)
  ▼
input-<phim>/final script.md ──► beats.json / omni-input.json (code: beat action/line/voice, kênh thoại)
  │ SPEAKERS (model phân loại vai phụ)      SPECS (model viết spec nhân vật/địa điểm/đạo cụ, có quote)
  ▼                                          └─► asset-sheets.mjs (code) ─► reference-prompts.txt/xlsx ─► NGƯỜI DÙNG tạo ảnh CHAR/LOC/PROP
seed skeleton (code, planner.seedPlan): cut = nhóm beat, giây cut, segment ≤ 9 s + 1 s giữ, ≤ 7 ảnh   [KHÓA]
  │ BRIEF (model: source/brief-film.md)     STAGING (model: scene-staging.json vị trí đầu cảnh; scene-notes.json)
  ▼
AUTHOR-BRIEF.md (code ghép luật engine + brief-film)
  │ PLANS (model, 5–8 agent song song, mỗi agent vài cảnh): sc-<cảnh>.mjs = mọi trường sáng tạo của cut/segment
  ▼
gates.mjs (code, 25–26 gate) ──► continuity.mjs (code: startState := endState trước) ──► compiler.mjs (code: lean) ──► declared.mjs (thẻ → tên)
  ▼
FINAL_VIDEO_PROMPTS.txt + all-video-prompts.xlsx (+ voice-overlay.xlsx, VOICETAGS, SUMMARIES)
  ▼
NGƯỜI DÙNG: gắn ảnh trong Google Flow (Omni Flash), render từng prompt 10 s, dựng, thêm nhạc
```

**Bước storyboard: không tồn tại.** `novel-storyboard.mjs` chỉ được import 4 hằng số qua `SK/scripts/upstream.mjs:12` (`DEFAULT_PARAMS`, `SHOT_SIZES`, `segSeconds`, `slug`). Trường `cut.keyframe` (ảnh khung bố cục) có trong compiler (`compiler.mjs:356-357`) nhưng 0 file plan nào dùng (`grep -l keyframe production-*/planning/full-plan/*.mjs` → 0). Không có ảnh khung, panel hay animatic nào được tạo hoặc đọc (ĐCM).

### Ai quyết định gì (bằng chứng)

| Quyết định | Nơi quyết | Code hay model | Plan đổi được không | Bằng chứng |
| --- | --- | --- | --- | --- |
| Điểm cắt, số cut, thời lượng cut | `planner.seedPlan` | code tất định: beat hành động = 2,5 s, câu thoại = số chữ ÷ 2,6 + 0,3 s; ghép beat ngắn tới ≥ 2 s; > 5 s thành nhiều cut `continues` | **Không**: "Never add, drop, merge or re-time cuts" | `SK/scripts/planner.mjs:17-22,200-235`; `SK/scripts/protocol.mjs:61-71`; `SK/references/author-brief.template.md:47` |
| Ranh giới segment (≤ 9 s nội dung + 1 s giữ, ≤ 7 ảnh) | `seedPlan` | code | Không | `planner.mjs:236-276` |
| Ai/vật gì trong khung mỗi cut | plan (`characters/props`) | model | Có, nhưng người nói phải có trong cut chứa câu thoại của họ | `gates.mjs:265-271` |
| Cỡ cảnh, máy, ống kính, vị trí máy, bố cục, ổn định | plan | model, chọn từ enum: 5 cỡ, 11 kiểu máy | Có | `SK/SKILL.md:58`; enum `protocol.mjs:181-196`, `novel-storyboard.mjs:39-45` |
| Ánh sáng | plan `cut.lighting` (mỗi cut) + `spec-locations.mjs` `light` (một trạng thái cho ảnh LOC) | model (hai lần, ở hai bước khác nhau, không đối chiếu) | Có | `compiler.mjs:354`; `TPL/asset-sheets.mjs:283` |
| Vị trí đầu cảnh | `source/scene-staging.json` (lead, `origin: script/ai`) | model | Tác giả phải giữ | `run-pipeline.mjs:236-246` |
| Vị trí đầu segment nối tiếp | `continuity.mjs` chép `endState` trước | code | Không (code ghi đè) | `CLAUDE.md` "Khóa vị trí"; `docs/ra-soat-...-10-31.md` A1 C1 |
| Hành động + câu thoại cùng cut | `fusesWithLine` | code | Không | `planner.mjs:141-147` |
| Diễn xuất, giọng | plan (`performance[]`, `dialogueIntent`, `dialogueDelivery`) | model, gate kiểm rất chặt | Có trong khuôn gate | `SK/references/performance.md:12-75`; `gates.mjs:265-300` |
| Âm thanh môi trường | plan `soundscape`, `sfx`, `voiceAcoustics` | model | Có; `music` buộc rỗng | `gates.mjs:571` |
| Khối luật cố định (PERFORMANCE/CAMERA/AUDIO/CONSTRAINTS) | `protocol.mjs` | code | Không | `protocol.mjs:286-306` |

Các bước sau có đọc đầu ra của bước trước không:
- `brief-film.md` được ghép vào `AUTHOR-BRIEF.md` (`run-pipeline.mjs:251`).
- STAGING và NOTE được `_show-full.mjs` in dưới mỗi segment.
- Plan được compile.
- `LOCATION_LAYOUT` (near/far/left/right của địa điểm) **chỉ** vào prompt ảnh LOC, không vào prompt video (xác nhận lại `docs/ra-soat-luat-vi-tri-huong-nen-2026-10-31.md` B10).
- `light` của spec địa điểm chỉ vào prompt ảnh LOC.
- `scene.music` của kịch bản chỉ dừng ở `planning/beats.json` (mục 5-A4).

---

## 3. Các trường hợp truy nguyên (WED, kịch bản `input-the-wedding-she-won-t-save/final script.md`)

Cách đọc: Nhu cầu kể chuyện → quyết định thiết kế → dữ liệu được xuất → bước sau nhận → đầu ra (prompt cuối; không có clip).

### Case 1 — Đối đầu / chuyển thế (MẠNH): EP02-S1 "The Tray", segment E01-15…18

- **Nhu cầu** (script dòng 107-134): Mason ép Tessa trước đám đông, Tessa tháo nhẫn đặt lên khay, Mason đeo nhẫn cho Blair, Blair sai Tessa chụp ảnh. Nhục nhã nơi công cộng, im lặng của khán phòng, quyền lực chuyển qua đồ vật.
- **Thiết kế:**
  - Brief phim có motif: "These three beats rhyme: same tray, same clink, same quiet" (`WED/source/brief-film.md:25`).
  - Staging do AI chọn: khay đặt trên bục để Tessa đặt nhẫn và Mason nhấc lên (`WED/source/scene-staging.json`, mục EP02-S1, `origin: "ai"`, kèm `why`).
- **Plan** (`WED/planning/full-plan/sc-EP02-S1.mjs`):
  - cận bàn tay tháo nhẫn, máy ở mép bục nhìn xuống khay, "her face out of frame above" (dòng 104-112);
  - toàn cảnh 24mm từ sân khấu nhìn ra hàng ghế "No one stands" có 5 người tên, kèm note (dòng 76-89);
  - trung cảnh đeo nhẫn từ lối giữa nhìn lên (dòng 115-125).
  
  Plan ở đây có chọn điều khán giả cần thấy: bàn tay, nhẫn, khán phòng bất động. Motif được mang sang EP17-S2: "a clean clink of the ring on a silver tray" (`sc-EP17-S2.mjs:224,245,251`).
- **Prompt cuối** (`output/the-wedding-she-won-t-save/FINAL_VIDEO_PROMPTS.txt` dòng 17): ba cut được chép đúng thứ tự, đủ máy/bố cục/ánh sáng. Các chỗ yếu:
  - 9/10 cut của cảnh là `static`, 3 cut đầu đều "Static locked-off shot".
  - Cut 3 chỉ có Blair và Tessa, nhưng `[final hold] Held composition` thêm "Mason at the lectern beside them … the silver tray on the lectern". Câu này lấy từ `endState`, không phải khung cuối (5-C2).
  - SCENE STATE in cả `blocking` lẫn `Opening state` (gần trùng ở đây).
- **Kết luận case:** ý đồ được thiết kế ở plan và truyền nguyên vẹn. Mất mát nằm ở khối giữ hình cuối (compiler lean). Mức: ĐCM ở chữ; hiệu quả trên video CĐDL.

### Case 1b — Chuyển thế, liên tục vị trí (YẾU): EP04-S3, segment E01-54/55 ("I hired Tessa." / "Juniper is a building.")

- **Prompt 55, SCENE STATE:** `blocking`: "Tessa stands beside the wheelchair on the aisle side, facing Dahlia"; ngay sau đó `Opening state` (chép từ endState E01-54): "Tessa beside the wheelchair on the aisle side, facing Mason", và câu này không còn Mason. `Held composition`: Tessa "facing Dahlia".
- Một prompt có hai hướng nhìn khác nhau cho cùng một người ở cùng một khoảnh khắc mở đầu. `planning/POSITION-LOCK-REPORT.md:94` có liệt kê E01-55 để lead "make the two agree", nhưng không gate nào chặn.
- **Bước đầu tiên gây lỗi:** compiler in hai mô tả mở đầu (`compiler.mjs:304,310`).
- **Bước khuếch đại:** lock chép theo mệnh đề, không biết hướng nhìn (`continuity.mjs`).
- Mức: ĐCM ở chữ. Ảnh hưởng render (nhân vật quay đầu vô cớ ở giây đầu) là GT.

### Case 2 — Hé lộ (YẾU một phần): EP17-S2 tờ giấy rách, E01-237…240

- **Nhu cầu** (script 1536-1545): Blair rút nửa tờ giấy "Wind over 15 mph, the lake closes.", Mason nhìn chằm chằm, Blair vỡ ra Mason đã giấu cảnh báo. Thông tin chính nằm trên mặt giấy.
- **Thiết kế:** skeleton (speech fusion) gộp beat 4 (rút giấy) với câu "This page." vào **một** cut 3,5 s (`sc-EP17-S2.mjs`, E01-237 cut 3). Plan phải đặt mặt người nói và chữ trên giấy trong cùng một khung: "face at the top of the frame, her hands at the bottom of the frame unfolding a torn half-sheet … reading Wind over fifteen mph, the lake closes".
- **Không có insert riêng cho mặt giấy:** plan không được thêm cut (`author-brief.template.md:47`). Phản ứng của Mason là cut riêng vì beat 6 là một beat hành động riêng.
- **Chữ đạo cụ lệch giữa các segment:**
  - Prompt 181 (EP13-S3, lần tờ giấy xuất hiện đầu) viết "Wind over 15 mph, the lake closes".
  - Prompt 237 viết "Wind over fifteen mph, the lake closes".
  - Kịch bản viết "15 mph" cả hai lần (dòng 1185, 1536).
  - Luật brief "No digits" (`AUTHOR-BRIEF.md:52`) và bộ nhận chữ trên đạo cụ `letteringSpans` (`SK/scripts/lettering.mjs`) đều trả `[]` cho câu "A woman's neat handwriting: *Wind over 15 mph…*", vì "handwriting" không phải từ dẫn. Vì sao prompt 181 vẫn giữ được chữ số thì chưa xác định (CĐDL).
- **Phần coverage còn lại** (E01-239/240): đổi qua lại cận một người theo người nói (shot–reverse–shot), máy tĩnh toàn bộ (16/17 cut của cảnh).
- Mức: ĐCM ở chữ/cấu trúc. Hiệu quả hé lộ trên video CĐDL.

### Case 3 — Tình cảm / phản ứng bằng đồ vật (MẠNH về ý, MẤT thông tin): EP16-S2, E01-226

- **Nhu cầu** (script 1451-1453): "Tessa's phone vibrates. MASON. It stops. MASON again. Nora … turns it face-down. Tessa never looks." Khán giả phải biết **ai** gọi để hiểu sự dứt khoát của Tessa.
- **Plan:**
  - cut riêng cận điện thoại, nhìn từ trên xuống, tay Nora vào khung (`sc-EP16-S2.mjs:85-92`);
  - cut profile Tessa nhìn ông cụ, không nhìn điện thoại (dòng 94-103).
  
  Đây là kể chuyện bằng đồ vật và bằng việc "không phản ứng". Thiết kế tốt.
- **Mất thông tin:** plan viết "the screen lit with a caller name in capital letters" (dòng 90), prompt 226 giữ đúng cụm đó.
  - Nguyên nhân: tên nhân vật bị gate `no-names` cấm ngoài thoại (`gates.mjs:710`).
  - Ngoại lệ "chữ trên đạo cụ" không nhận beat này: `letteringSpans("…phone vibrates. MASON. It stops…")` = `[]` (chạy hàm thuần, chỉ đọc), vì cụm chữ in hoa cần từ dẫn trong danh sách `CAPS_INTRO` (`lettering.mjs:24-26`), và "phone/vibrates" không có trong đó.
  - Model sẽ tự bịa một tên bất kỳ hoặc vẽ chữ vô nghĩa.
- Mức: ĐCM ở chữ. Hiển thị trên video CĐDL.

### Case 4 — Hành động và di chuyển trong không gian (TRUNG BÌNH): EP16-S3 mặt hồ trong gió giật, E01-227…230

- **Nhu cầu** (script 1458-1478): sàn nổi cách bờ 30 feet, gió giật, sàn nghiêng, mũ bay, Vivian đứng dậy bỏ đi, cổng hoa rơi xuống hồ. Cảnh di chuyển, nguy hiểm, quyền lực rời khỏi Mason.
- **Ảnh LOC-12** (`output/the-wedding-she-won-t-save/Asset/reference-prompts/LOC-12.png`, đã mở xem):
  - 4 panel: ESTABLISHING, REVERSE, SIDE 90, INTERACTION ZONE;
  - sàn nổi, cầu tàu, cổng hoa, hàng ghế, cờ, trời u ám, ánh sáng phẳng;
  - khớp với ánh sáng "flat grey overcast" của spec và với plan "cold grey light".
  
  Đầu vào không gian đủ cho cut 1 (máy ở đầu cầu tàu nhìn ra sàn, giống panel ESTABLISHING).
- **Plan** (`sc-EP16-S3.mjs`):
  - Bố cục có chiều sâu: tiền cảnh bà cụ giữ mũ, cầu tàu, sàn xa (cut E01-228/[6,6]). Có góc qua vai Mason gọi qua mặt nước tới Vivian trên bờ (E01-229).
  - Nhưng **8/8 cut static**, kể cả cut cổng hoa bị gió cuốn. Cut đó còn ghi eyeline "the lens follows the arch up and down" trong khi `camera: 'static'` (E01-230, `sc-EP16-S3.mjs:139`), tức hai trường đá nhau.
  - Segment E01-230 xin 4,5 s (3,5 s + 1 s giữ). Bộ chuẩn 01 cho thấy tool luôn trả 10 s và model tự bịa phần thiếu (5-C3).
- Mức: ĐCM ở chữ. Hậu quả của "static + lens follows" và của 5,5 s thiếu là GT, dựa trên render cũ.

---

## 4. Thành phần đang tốt cần giữ

1. **Chữ plan tới prompt gần như nguyên vẹn:** mọi trường cut được in (`compiler.mjs:331-356`). Lean không đụng nội dung cảnh, trừ `endHold.state` (5-C2). Đây là kênh truyền ý đồ duy nhất và nó hoạt động.
2. **Định tuyến thoại theo hiển thị, quy tắc miệng, voice-overlay:** tách lời người không hiện hình ra ngoài prompt (`compiler.mjs:137-146`). Lý do là Omni lip-sync mọi chữ được đưa (`protocol.mjs:66-72`). Mọi thay đổi coverage phải giữ điều này.
3. **Giới hạn 7 ảnh, mỗi reference một bộ trang phục, khai báo reference một lần:** là ràng buộc thực của công cụ (`protocol.mjs:71`).
4. **Frame-cast** (người có ảnh xuất hiện trong khung phải được gọi tên): sinh ra từ render (người nghe qua vai bị đổi mặt, `performance.md:154`). Đây là sửa lỗi gốc về nhận dạng, không làm hẹp lựa chọn máy.
5. **Motif và trích nguồn:** brief phim ghi được motif hình ảnh (khay/nhẫn) và tác giả dùng lại xuyên tập (case 1). Staging ghi `origin`/`why`, nên giả định của AI được tách khỏi chữ của kịch bản.
6. **Rule "Sides, behind and reverse"** (`performance.md:139-150`) là lý thuyết hình học đúng: nền sau mặt một người là phía họ không nhìn; đổi phía máy thì đổi trái/phải. Plan E01-07 của DW đã sửa theo (cut 2 giờ đặt máy phía phòng ăn, nền là bếp).
7. **Câu cấm nhạc có mặt ở 100% prompt;** trường `music` bị gate buộc rỗng (`gates.mjs:571`). Thoại, `Scene ambience`, `sfx` vẫn được giữ: loại nhạc không làm mất âm thanh cần thiết.
8. **Ảnh LOC 2×2 có panel REVERSE** cung cấp cả hai phía của không gian (LOC-12 DW, LOC-12 WED). Giữ, nhưng cần nối với cut (5-B2).

---

## 5. Phát hiện và nguyên nhân, theo nhóm, có mức xác minh

### 5-D. Đạo diễn và kể chuyện bằng hình

**D1. Không có bước thiết kế ý đồ hình ảnh cấp cảnh.** (ĐCM)
- Yêu cầu stage BRIEF chỉ gồm: "cốt truyện ngắn; từng nhân vật với tag … và mẫu diễn xuất riêng; quy tắc dàn cảnh/ghi chú" (`run-pipeline.mjs:220`). STAGING chỉ hỏi vị trí/hướng/cầm gì ở beat 1 (`run-pipeline.mjs:244`).
- `intent` của segment là hành vi lời nói ("who is doing what to whom", `performance.md:43-44`), không phải ý đồ hình ảnh.
- `note` của cut không được in và không được kiểm (wedding: 53 note, 0 vào prompt).
- Luật engine không có chữ nào về hé lộ, giữ thông tin hay lý do chọn shot (grep "reveal|withhold|suspense|purpose of the shot" trong `author-brief.template.md`, `performance.md`, `SKILL.md`: không có). Hướng dẫn coverage duy nhất là chuỗi cho câu thoại dài "medium → close-up → listener's reaction → insert → back" (`performance.md:167`).
- **Bước khuếch đại:** chia việc cho 5–8 agent song song (`CLAUDE.md` "Viết plan"). Mỗi agent tự chọn phong cách. Ví dụ: tỉ lệ máy tĩnh WED 97,2% đều ở mọi file cảnh (EP01-S1 13/13 … EP18-S3 10/10), DW 62,1%, HC 77,7%. Không file nào trong repo giải thích chênh lệch này: brief phim không có chỉ dẫn máy, gate không giới hạn chuyển động máy (`gates.mjs:335` chỉ kiểm enum). Lời dặn của điều phối viên cho các agent không được lưu (CĐDL).

**D2. Cấu trúc skeleton + gate làm phim "chia theo lời thoại, máy theo người nói".** (ĐCM)
- Cut = nhóm beat theo giây (`planner.mjs:200-235`). 65% (WED) và 68% (DW) cut sở hữu đúng một beat. Một segment tối đa 3 cut (WED: 41 segment 1 cut, 127 segment 2 cut, 89 segment 3 cut).
- `gates.mjs:265-271`: câu thoại được in vào video thì người nói phải có trong `characters` của cut sở hữu beat. Đếm: 339/339 (WED), 397/397 (DW), 365/365 (HC) cut sở hữu câu thoại có người nói trong khung; 63%, 62%, 52% cut đó chỉ có người nói.
- Cut phản ứng của người nghe trong lúc câu thoại đang chạy chỉ có được qua cut `continues`, mà cut `continues` chỉ sinh ra khi beat dài hơn 5 s: 29 (WED), 32 (DW), 41 (HC) cut trên 500–640 cut.
- Speech fusion buộc cử chỉ có tên người nói và câu thoại ngay sau vào cùng một cut (`planner.mjs:141-147`, gate `action-with-line`): hé lộ và lời nói phải chung khung (case 2).
- Lý do của gate (lip-sync, routing) là chính đáng (mục 4.2). Nhưng hệ quả là cấu trúc: không phải lỗi của tác giả plan.

**D3. Phân bố máy thực tế, so với điều luật/mẫu khuyến khích.** (ĐCM về số; GT về nhân quả)

| Phim | cut | medium | close | wide | ext. | static | push-in | khác | 85mm | 1 người → close | 2 người → medium | "shoulder" (vị trí/bố cục) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WED | 562 | 47,0% | 43,4% | 9,4% | 0,2% | 97,2% | 1,2% | 1,6% | 43,1% | 215/300 | 138/182 | 7,8% |
| DW | 641 | 48,2% | 41,0% | 9,4% | 1,4% | 62,1% | 29,6% | 8,3% | 41,2% | 218/326 | 174/236 | 9,8% |
| HC | 538 | 48,1% | 42,8% | 8,2% | 0,9% | 77,7% | 19,1% | 3,2% | 41,3% | 170/244 | 139/202 | 15,2% |
| KB | 853 | 49,2% | 39,3% | 10,8% | 0,7% | 77,3% | 15,6% | 7,1% | 38,2% | 281/417 | 256/329 | — |
| UN | 67 | 44,8% | 52,2% | 3,0% | 0 | 56,7% | 41,8% | 1,5% | 53,7% | 34/46 | 15/16 | 20,9% |
| mẫu `examples/selftest` | 54 | 38,9% | 40,7% | 14,8% | 5,6% | 72,2% | 14,8% | 13% | 27,8% | — | — | — |

Các lực kéo về một kiểu quay (chữ có thật trong luật/mẫu):
- `performance.md:170` "One camera move per cut … **Fixed is the default.**"
- `protocol.mjs:183` mọi `push-in` in thành "**slow** push in". DW có 190 dòng "Camera movement: Slow push in". Enum máy không có nhịp hay tốc độ.
- `protocol.mjs:294` (CAMERA lean) "faces large enough to read"; `protocol.mjs:317` (v3) "Keep faces large enough for their expressions to read", đưa vào vì "a camera that is too wide cannot carry the acting". Câu này kéo về trung/cận.
- Brief phim của cả 6 phim có cùng câu "wide cuts for the room, **tight cuts for the speaker** (and the listener who matters)" (`WED/source/brief-film.md:36`, `DW:31`, `HC:36`, `KB:32`, `UN:37`, `dons:32`). Câu được chép từ phim này sang phim khác.
- Mẫu plan `examples/selftest/planning/full-plan` (mẫu định dạng được tham chiếu ở stage BRIEF): 72% static.
- Lực kéo từ thiết kế diễn xuất: 4/7 câu PERFORMANCE v4 nói về mặt và giọng ("Every strong emotion shows on the face…", `protocol.mjs:269-277`). Gate `performance` đòi mọi người trong khung có phản ứng đọc được (`contract.md:146`).

Qua vai: trong plan hiện hành chỉ 1–4% cut có chữ OTS rõ (regex), 8–15% có chữ "shoulder". Triệu chứng "qua vai nhiều" vì vậy không thấy trội trong chữ plan mới. Có thể nó đến từ bộ KB Hà v6 (`docs/loi-vi-tri-hanh-dong-o-cut-2026-10-22.md`: 345 đoạn "the shoulder and back of …"), hoặc từ cách model dựng hai người (CĐDL, cần clip).

**D4. Luật chống lỗi làm hẹp lựa chọn hình ảnh: bằng chứng cụ thể.**

| Luật | Làm hẹp gì | Bằng chứng | Mức |
| --- | --- | --- | --- |
| Người nói phải trong cut (`gates.mjs:268-270`) + skeleton khóa | không đặt được câu thoại lên mặt người nghe, insert hay toàn cảnh không thấy miệng | 5-D2 | ĐCM |
| Không thêm/bớt/đổi giờ cut; `no-padding` (`gates.mjs:311-312`, > 1,5 s ngoài nhu cầu beat là fail) | không có cut im lặng giữ phản ứng, không có shot mở không gian dài hơn nhu cầu beat | `author-brief.template.md:47,62` | ĐCM |
| `no-names` + phạm vi hẹp của `letteringSpans` | chữ tên trên màn hình/đồ vật bị thay bằng mô tả chức năng | case 3 | ĐCM |
| "No digits" trong plan | chữ đạo cụ của kịch bản bị viết lại ("fifteen" thay "15"), lệch giữa các segment | case 2 | ĐCM (cơ chế lệch: CĐDL) |
| `no-static-words` (flat, still, frozen, motionless) + cấm "slight/quietly/barely" trong performance (`contract.md:146-147`) | không tả được khoảnh khắc đứng hình/im lặng có chủ đích, phản ứng tinh tế | `performance.md:31-33,71-72` | ĐCM về chữ; ảnh hưởng hình: GT |
| Từ ngữ hình học (view-geometry) + frame-cast | dẫn tới công thức lặp: UN có 70% `cameraPosition` mở bằng "on the X side of", chỉ 26 vị trí máy khác nhau trên 67 cut, và **một** chuỗi ánh sáng cho cả 67 cut | script `campos.mjs` | GT (một phim, một cảnh duy nhất 62 beat) |
| Tối đa 3 người/cut nếu không có `note`; strain budget 1 kiểu "tic"/segment | ít ảnh hưởng: tác giả dùng `note` khi cần (WED 53 note) | `contract.md`; `check-strain-budget.mjs` | ĐCM (ảnh hưởng nhỏ) |

### 5-B. Bố cục, không gian, ánh sáng

**B1. Chiều sâu được tả chủ yếu bằng nền mờ, ít bằng khoảng cách và lớp.** (ĐCM về chữ; GT về "hình phẳng")
- Trường `focus` có "soft/blur" ở 80% (WED), 67% (DW), 77% (HC) cut. Bố cục có tiền cảnh: 12% / 26% / 17%. Chữ khoảng cách giữa người ("a few steps apart", "across the room", "between them"…): 9% / 13% / 13%. Cận 85mm: 40–43% cut.
- Không luật nào hỏi về khoảng cách người–người, người–nền hay các lớp gần–giữa–xa. `blocking` chỉ đòi "how far apart" (`author-brief.template.md:65`), và plan hiếm khi ghi.

**B2. Ảnh reference địa điểm áp một trạng thái ánh sáng, một kiểu góc trung tính, không có bố trí câu chuyện.** (ĐCM về đầu vào; ảnh hưởng lên video: CĐDL)
- Prompt ảnh LOC:
  - "Lighting state: <light>; the same light fixtures and light direction logic in all four panels" (`TPL/asset-sheets.mjs:283`);
  - "Absolutely no people anywhere; an empty space … Do not depict temporary story events" (`:285`);
  - panel ở tầm mắt, "neutral, slightly wide" (`:257-271`);
  - mỗi panel **in chú thích chữ** (ESTABLISHING…) (`:287`).
- Spec WED LOC-GLASSHOUSE-ROOM: "shown empty and unset" (`WED/tools/spec-locations.mjs` khoảng dòng 22), light "soft grey lake daylight … with warm pendant lights glowing overhead at dusk" (dòng 30). Ảnh `LOC-5.png` (đã mở) là phòng trống, ánh sáng ban ngày u ám đều, không hàng ghế, không bàn tiệc.
- Ảnh này dùng cho 19 cảnh từ "SATURDAY, 1:00 PM" tới "NIGHT" (EP02-S3, EP18-S1…). Plan EP02-S3 tả "dim work light over the stage and cold blue night light through the glass walls".
- Prompt video chỉ bảo "preserve architecture, materials, layout" (`protocol.mjs:328`, lean) và "not as literal starting frames" (`protocol.mjs:212`). Không có câu nào nói ánh sáng lấy từ TIMELINE, không có câu nào nói cut nào dùng panel nào.
- Có thể ánh sáng ban ngày của ảnh lấn ánh sáng ban đêm của plan: GT, cần render.

**B3. Ánh sáng được quyết ở từng cut, không có thiết kế cấp cảnh.** (ĐCM)
- 100% cut có `lighting` (WED 354 chuỗi khác nhau / 562 cut). Chỉ 32–37% nêu hướng nguồn (from the left/side/behind/across her face…). 17% (WED) đến 26% (DW) nêu vùng tối/bóng.
- Hai nơi quyết ánh sáng không đối chiếu nhau: `spec-locations.light` lúc làm SPECS, cho ảnh; `cut.lighting` lúc làm PLANS, cho video. Không gate nào kiểm ánh sáng.
- UN: một chuỗi "cool, subdued chandelier light from above, gentle falloff toward the walls" cho cả 67 cut. Ánh sáng không đổi theo diễn biến.
- Ảnh nhân vật được chụp "neutral soft even studio lighting" (`asset-sheets.mjs:16`). Hợp lý cho nhận dạng; việc model có mang ánh sáng phẳng đó vào cảnh hay không là CĐDL.
- Lean bỏ VISUAL ("Naturalistic lighting", `protocol.mjs:606-614`): không mâu thuẫn, không mất gì của plan.

**B4. Lean bỏ hoặc rút những gì so với plan.** (ĐCM, `protocol.mjs:37-47`, `compiler.mjs:310-372`)

| Bị bỏ/đổi ở lean | Có phải quyết định của plan? | Ghi chú |
| --- | --- | --- |
| `endHold.state` (ảnh giữ cuối do tác giả viết) → thay bằng `endState` | **Có** | 0/159 (WED), 1/229 (DW) vào prompt; `compiler.mjs:360` |
| `cut.note` | có (ghi chú quyết định) | không bao giờ in (mọi chế độ) |
| "Hard cut from the previous shot." | không | CAMERA lean có "each block is a hard cut" |
| "Stability: Stable" | không (hằng) | dòng khác stable vẫn in |
| `Opening state` khi trùng nguyên văn `blocking` | không | thực tế chỉ bỏ 0/257 (WED), 1/298 (DW) |
| VISUAL (naturalistic lighting, grounded color…), "Natural lens perspective", WARDROBE LOCK dài | không | luật chung, không phải ý đồ cảnh |
| "No background music." → "no music" trong một câu chung | không | xem 5-A3 |

Ngoài `endHold.state`, lean không làm mất quyết định nào của plan. Mất mát lớn nằm ở **trước** lean: những quyết định không có trường để ghi (D1), và những quyết định bị cấu trúc chặn (D2, D4).

### 5-C. Tính liên tục và lỗi tái phát

**C1. Hai mô tả mở đầu trong mỗi prompt.** (ĐCM; đã được nêu ở `docs/ra-soat-luat-vi-tri-huong-nen-2026-10-31.md` B1, **chưa sửa**)
- `compiler.mjs:304` in `blocking`, `:310` in `Opening state`. WED 257/257 prompt có cả hai; DW 297/298.
- So hướng nhìn đầu tiên của cùng một người trong hai câu (thô, chỉ so hai từ đầu sau "facing"): WED 8 segment khác nhau, DW 96, HC 88. Phần lớn ca DW/HC là đồng nghĩa ("the window"/"the pass window"). Ca thật: WED E01-55 (case 1b), DW E01-07 (`sc-EP01-S2.mjs`: blocking "Miles … facing him [Graham]", "Dane one step to the right of Miles"; startState "Miles one step to the left of Dane … facing Dane").

**C2. "Held composition" là `endState`, nhưng `endState` là dữ liệu nối cảnh.** (ĐCM; doc 10-31 B5, **chưa sửa**)
- `compiler.mjs:360`. Brief bắt `endState` nêu MỌI người còn trong cảnh (`author-brief.template.md:65`).
- Đếm: 134/257 (WED), 143/298 (DW), 145/267 (HC) segment có `endState` gọi tên người không có trong cut cuối.
- Prompt bảo "Hold final composition naturally": model nhận hai mô tả khác nhau cho giây cuối, gồm khung cut cuối và danh sách người. Hậu quả (rút máy ra rộng, thêm người vào khung) là GT.

**C3. Thời lượng xin < 10 s trong khi video luôn ra 10 s.** (Nguyên nhân ĐCM trên render cũ; tồn tại trên dữ liệu mới: ĐCM; ảnh hưởng trên builder hiện hành: GT)
- Render lần 1 bộ chuẩn 01 (KB Hà v6): "Video luôn dài 10 s, model tự bịa phần còn thiếu", gồm tự thêm 2 shot, nhảy chỗ, đứng im 7 s, tối dần (`test/bo-chuan-01/ket-qua-lan-1/KET-QUA.md`, bảng lỗi).
- `HANDOFF-V4-KBHA3.md:75`: "… vẫn là vấn đề gốc … Chưa đụng."
- Dữ liệu mới, phân bố "Requested duration": WED 64/257 segment < 7 s, 24 segment ≤ 3,5 s; DW 63/298 < 7 s; HC 76/267 < 7 s.
- Lỗi này nằm ở thiết kế "9 s là trần, không phải đích" (`protocol.mjs:63`; `planner.mjs:236-242`), không nằm ở plan.

**C4. Các bản sửa cho KB Hà không nằm trong luồng của phim mới.** (ĐCM về luồng; tái phát: CĐDL)
- `doors.mjs` (sửa lỗi render #05 "mở cửa lần 2"), `positions.mjs`, `background.mjs`, `bodystate.mjs` chỉ được ghim ở `KB/source/` (`door-rule.json`, `position-facing.json`, `background-cast.json`, `body-states.json`).
- `production-template/source/` không có các file này (đã liệt kê thư mục), nên HC, DW, WED, UN đều chạy không có chúng.
- `HANDOFF-V4-KBHA3.md:73`: "Mẫu … chưa bật sẵn … Chủ dự án chưa quyết có bật không."
- Như vậy lỗi cửa/người phụ có thể tái phát ở phim mới vì bản sửa không chạy, không phải vì bản sửa hỏng.

**C5. View-geometry sửa đúng triệu chứng của prompt 7 nhưng không sửa gốc.** (ĐCM)
- Plan DW E01-07 cut 2 nay đặt máy "on the dining-room side … the kitchen line blurred behind him". Đúng.
- Nhưng `blocking` và `startState` của cùng segment vẫn mâu thuẫn hướng nhìn và trái/phải (C1).
- Gate chỉ bắt hai mẫu: nền sau mặt ngược hướng nhìn; hai cut đối diện qua cùng một vật ngăn. Gate "im lặng khi thiếu dữ kiện" (`performance.md:150`).
- Không có luật trục 180° giữa các cut của một segment (doc 10-31 C6, chưa đổi). Lean đã bỏ câu "Hard cut from the previous shot." (`compiler.mjs:330`).
- HC không ghim view-geometry (`HC/source/` không có `view-geometry.json`).

**C6. Ba bộ từ "trái/phải" không chung gốc.** (doc 10-31 B6)
- WED không còn "right/left of @CHAR" trong blocking/startState/endState (0/257). DW còn 7. Đây là dấu hiệu luật mới đã được tác giả WED áp dụng (ĐCM).
- Với từng cut, trái/phải trong khung vẫn không được kiểm khi máy giữ cùng phía (GT về rủi ro).

**C7. Chữ đạo cụ và thông tin hé lộ không có bản chuẩn dùng chung.** Case 2: tờ giấy được viết hai kiểu ở hai segment. Không có `scene-notes` loại `state` cho chữ của đạo cụ (ĐCM về chữ).

Bảng lỗi đã sửa / tái phát (đối chiếu yêu cầu 5.2):

| Lỗi (nguồn) | Bản sửa | Trong luồng hiện hành? | Đầu ra đánh giá tạo trước/sau sửa | Xử lý gốc hay biểu hiện |
| --- | --- | --- | --- | --- |
| Video 10 s, model bịa (render lần 1) | không có | — | mọi phim sau 10-22 | chưa xử lý |
| Qua vai đôi nhân đôi người (render 02) | frame-cast (`d789895`, 10-22) | có (template ghim) | DW/HC/WED sau | gốc nhận dạng; trục/trái-phải chưa |
| Máy đặt chỗ có người (render 07/08) | `943fe85` (v6 SETTING), luật 16 cảnh báo ghế | một phần: cảnh báo chỉ bắt chữ "ghế" (`gates.mjs:42-43`, `CAMERA_SEAT_RE`) | sau | biểu hiện (doc 10-31 B4) |
| Mở cửa lặp (render 05) | `doors.mjs` (10-22) | **không** (chỉ KB) | phim mới không có | không chạy |
| Nền ngược hướng nhìn (prompt 7 DW) | view-geometry (10-31) | có (DW, WED, UN; không HC) | WED sau, DW sửa plan | biểu hiện; C1 còn |
| Thoại phẳng ở lean (10-30) | `AUDIO_VOICE_LEAN` | có | DW, WED, UN sau | chưa render kiểm |

### 5-A. Âm thanh và nhạc

**A1. Pipeline không chủ động xin nhạc.** (ĐCM)
- 100% dòng của 7 FINAL_VIDEO_PROMPTS.txt có câu cấm nhạc. Đếm `grep -ci "no music\|no background music"` bằng số dòng: WED 257/257, DW 298/298, HC 267/267, KB 348/348, UN 32/32, dons 597/597.
- `music` của plan luôn rỗng: gate `protocol-clean` (`gates.mjs:571`); kết quả: 0 trường `music` khác rỗng ở 5 phim.

**A2. Mâu thuẫn trong cùng prompt: cấm nhạc nhưng mô tả nhạc diegetic.** (ĐCM, loại (3))
- KB: 16/348 prompt (dòng 1-3, 6-10, 25-29, 333-335), ví dụ prompt 333: "No background music." … "Scene ambience: … the murmur of the guests hushing as the first notes of a live melody begin"; "Sound: the live melody"; "party music and a crowd swelling"; "a string quartet". Nguồn là kịch bản: "The sound of music and guests chatting drifts out" (dòng 7), "Music begins to play." (dòng 2013).
- WED: 1/257, prompt 73: "no music, narration or internal voice" … "Scene ambience: … a soft melody from a small speaker". Nguồn: "Maya starts the music." (script dòng 515) → `sc-EP06-S1.mjs:178`.
- Luật chỉ nói "`soundscape` = diegetic ambience only (no music)" (`performance.md:195`, `author-brief.template.md:65`). Không gate nào quét `soundscape`/`sfx` tìm từ nhạc (gate chỉ kiểm trường `music`). Không có quy định khi kịch bản có nhạc trong cảnh.
- DW, HC, UN: 0 mô tả nguồn nhạc (HC có 1 cụm lạ "a jazz-less hum", prompt 154).

**A3. Câu cấm ở lean yếu hơn về hình thức.** (CĐDL về tác dụng)
- Full/compact có dòng riêng "No background music." (`protocol.mjs:366,436`). Lean gộp: "Natural diegetic ambience, no music, narration or internal voice." (`protocol.mjs:296`).
- GOAL mở đầu bằng "Cinematic live-action video … Fast-paced Western micro-drama." (`protocol.mjs:207-213`). Thể loại này thường có nhạc nền; việc nó kéo model sinh nhạc là GT.
- Âm có cao độ trong sfx ("a phone screen chime", "the chime of glasses"…): WED 58 dòng có từ thuộc nhóm chime/hum. Rủi ro nhỏ, GT.

**A4. Cue nhạc của kịch bản bị bỏ lặng, không giao cho khâu dựng.** (ĐCM)
- HC có 6 cue "♪ Music cue: …" (script dòng 109, 266, 376, 912, 1231, 1621). `parse-source.mjs:477` đưa chúng vào `scene.music` (có trong `HC/planning/beats.json`), nhưng `omni-input.json` không giữ (0 cảnh có `music`).
- 6 file giao không chứa cue nào (grep FINAL, reference-prompts; quét `voice-overlay.xlsx` và `all-video-prompts.xlsx`: 0).
- Mục tiêu "nhạc nền dài thêm ở khâu dựng" vì vậy không có dữ liệu bàn giao từ kịch bản.

**A5. Không phân biệt được (4) model tự sinh nhạc và (5) nhạc thêm sau.** (CĐDL)
- Không có clip hay âm thanh nào trong repo (tìm *.mp4/mov/webm/wav/mp3: 0).
- Bảng chấm `test/bo-chuan-01/BANG-CHAM.xlsx` không có cột nhạc (đã đọc tiêu đề cột).
- Không có dữ liệu về thiết lập tạo của Flow (âm thanh bật/tắt). `docs/nghien-cuu-omni-flash-2026-10-22.md` chỉ ghi "Clips are up to 10 s, with audio".
- Với 98–100% prompt không có nguồn nhạc mà triệu chứng "nhạc trong nhiều clip" vẫn xảy ra thì nguyên nhân nhiều khả năng ở khâu thực thi (loại 4). Thêm một câu cấm nữa ít khả năng có tác dụng. Đây là GT, cần phép thử A/B ở mục 7.

### 5-G. Nguyên nhân chung giữa các nhóm

- **G1. Trách nhiệm thiết kế hình ảnh bị phân tán, và luật tập trung vào chặn lỗi.** (ĐCM)
  - Thiết kế hình ảnh rơi vào tác giả từng segment. Khối luật dài nhất là diễn xuất/giọng (`performance.md:35-102`, gate `dialogue-delivery` và `performance`) và chặn lỗi (vị trí, frame-cast, view-geometry, từ cấm).
  - Không chỗ nào giữ quyết định hình ảnh cấp cảnh. Hệ quả: D1, D3, B3, và câu mẫu được chép từ phim này sang phim khác.
- **G2. Một trường dữ liệu gánh hai việc.** (ĐCM) `endState` vừa là dữ liệu nối cảnh, vừa là ảnh giữ cuối. `blocking` và `startState` cùng tả lúc mở đầu. Hai việc đó đá nhau (C1, C2).
- **G3. Kiểm chứng bằng gate chữ, không có vòng render cho builder hiện hành.** (ĐCM) Mọi luật sau 10-23 (lean, fusion, view-geometry, `AUDIO_VOICE_LEAN`) ghi "chưa kiểm chứng bằng render" (`CLAUDE.md`). Vì vậy không biết luật nào có tác dụng và luật nào chỉ làm prompt dài.

---

## 6. Kế hoạch sửa theo thứ tự phụ thuộc

Nguyên tắc:
- Mỗi thay đổi đi sau một file ghim trong `source/` (mẫu hiện có: `position-lock.json`, `view-geometry.json`…). Phim cũ không có file thì build y từng byte như trước.
- Mỗi thay đổi là một commit (`GHI-CHU-V7.md` quy tắc 1).
- Không thêm quota góc máy hay thuật ngữ.

### Lượt 0 — Đo nền (không sửa code; điều kiện cho mọi lượt sau)
- **Vấn đề:** không có render của builder hiện hành (G3, A5).
- **Việc:** render bộ thử ở mục 7 bằng prompt hiện có, chấm bảng mở rộng (thêm cột nhạc). Kết quả lượt 0 quyết định A2/A5 là lỗi prompt hay lỗi thực thi.
- **Quay lại:** không cần.

### Lượt 1 — Dọn mâu thuẫn trong prompt (chỉ compiler; không đổi plan, không đổi skeleton)
1. **Ảnh giữ cuối (C2, B4).**
   - File chính: `SK/scripts/compiler.mjs:359-361`, `gates.mjs` (`hold-discipline`, phần đòi Held = endState ở `:515`), `contract.md` mục Prompt mode.
   - Quyết định phục hồi: `Held composition` lấy `endHold.state` khi có. `endState` chỉ còn là dữ liệu nối cảnh (không in, hoặc in các người có trong cut cuối).
   - Dữ liệu tối thiểu: `endHold.state` (đã có ở 159 + 229 cut).
   - Luật: sửa luật "compact: closing state IS the held composition". Giữ `endState` đủ người cho continuity.
   - Ảnh hưởng: regression format (`regression-prompt-format.mjs`), `omni-smoke-test.mjs` (kiểm lean), độ dài prompt giảm.
   - Kiểm: đếm segment có Held gọi người ngoài cut cuối phải bằng 0; render so sánh 1 s cuối.
   - Ghim: `source/held-frame.json`.
2. **Một mô tả mở đầu (C1).**
   - File: `compiler.mjs:304-310`, `continuity.mjs`.
   - Quyết định: khi `positionLock` bật, `blocking` chỉ giữ bối cảnh (nơi chốn, vật cố định), vị trí/hướng chỉ ở `Opening state`. Hoặc in một câu duy nhất. Thêm gate cảnh báo khi cùng một người có hai `facing` khác nhau.
   - Ảnh hưởng: brief tác giả (`author-brief.template.md:65` đoạn `blocking =`), `POSITION-LOCK-REPORT`.
   - Ghim: `source/single-opening.json`.
3. **Nhạc diegetic (A2) và cue nhạc (A4).**
   - File: `gates.mjs` (`protocol-clean` mở rộng sang `soundscape`/`sfx`/`action` với danh sách từ nhạc), `build-input.mjs`/`adapter.mjs` (giữ `scene.music`), `deliver-output.mjs` hoặc `REPORT.md` (xuất danh sách cue nhạc theo segment cho khâu dựng; không thêm file thứ 7 vào `output/` nếu chưa được chủ dự án duyệt).
   - Quyết định cần chủ dự án: nhạc trong cảnh (ban nhạc, loa) thì (a) chỉ tả nguồn câm (người cầm đàn, loa) và ghi cue cho khâu dựng, hay (b) cho phép diegetic.
   - Luật thay thế: "`soundscape` = diegetic ambience only (no music)" thành luật có gate kèm câu xử lý khi kịch bản có nhạc.
   - Ảnh hưởng: voice-overlay không đổi; SUMMARIES có thể nhắc nhạc.
   - Kiểm: grep 0 từ nhạc trong prompt; render các segment KB 1-3, 333-335, WED 73 trước/sau.

### Lượt 2 — Thời lượng 10 s (C3) — cần quyết định của chủ dự án, đã có hai phương án A/B trong `docs/loi-vi-tri-hanh-dong-o-cut-2026-10-22.md`
- File: `planner.mjs` (packing), `protocol.mjs:63-70`, `gates.mjs` (`no-padding`, `segment-packing`).
- **Phải render trước khi áp dụng rộng.** Đổi skeleton thì đổi id segment và bắt viết lại plan, nên chỉ áp cho phim mới (ghim `source/duration-target.json`).
- Tác động chéo: ghép thêm beat làm tăng số người và số ảnh (giới hạn 7), và đụng luật speech fusion.

### Lượt 3 — Thiết kế ý đồ hình ảnh cấp cảnh, dùng cấu trúc đã có (D1, B3, G1)
- **Không thêm stage mới.** Mở rộng `source/scene-staging.json` (STAGING, do lead viết, đã được `_show-full` in cho tác giả) hoặc `scene-notes.json` bằng các trường tùy chọn cho mỗi cảnh:
  - `audience` (khán giả phải biết/cảm/chờ gì ở cuối cảnh);
  - `reveal` (ai/vật gì được thấy trước, sau thông tin nào);
  - `space` (ai giữ vùng nào, ai bị chặn hay bị đẩy xa, khoảng cách);
  - `light` (nguồn, hướng, giờ, khớp với `spec-locations.light` hoặc ghi rõ khác ảnh LOC);
  - `camera` (đứng yên hay chuyển động, vì sao, ở beat nào).
- **Chịu trách nhiệm chính:** lead ở STAGING. Tác giả segment triển khai, không tự thiết kế lại. Muốn khác thì ghi `note`, và note được in vào REPORT.
- **Gate:** chỉ kiểm có mặt, có quote nguồn khi `origin: script`. Không chấm phong cách, không quota.
- **Luật thay thế:**
  - `performance.md:170` "Fixed is the default" sửa thành "chọn máy theo chức năng của beat; tĩnh hợp lệ khi …";
  - bỏ câu mẫu "tight cuts for the speaker" khỏi brief phim (đưa vào phần `audience/space` của cảnh nếu cần);
  - `protocol.mjs:183` "slow push in" đổi thành "push in" và để tốc độ cho plan, nếu render cho thấy cần.
- **Ảnh hưởng:** `AUTHOR-BRIEF.md` sinh lại; `_show-full.mjs` in thêm; `plan-status`. Không đổi compiler.
- **Kiểm:** cảnh dev và cảnh holdout ở mục 7. Đánh giá chuỗi, không đếm góc máy.

### Lượt 4 — Nới các ràng buộc cấu trúc có kiểm soát (D2, D4) — sau lượt 0 và lượt 3
1. **Câu thoại trên mặt người nghe hoặc trên insert** (`gates.mjs:268-270`): thêm cờ cut `speakerOffFrame: true`. Compiler in câu thoại kèm "spoken off frame by X; nobody in the frame moves their lips". Rủi ro: model cho người nghe lip-sync, nên phải render ≥ 2 lần mỗi ca. Giữ nguyên định tuyến voice-overlay.
2. **Cho tách một beat chủ thành 2 cut** khi beat ≥ 4 s (tổng giây giữ nguyên) để chèn insert/phản ứng. Sửa `plan-structure`/`beat-coverage` (`contract.md:132-135`), không đổi skeleton seconds.
3. **Chữ trên đạo cụ:**
   - mở rộng `letteringSpans` cho mẫu "phone vibrates/rings. NAME." và cho từ dẫn "handwriting";
   - cho phép chữ số trong chữ đạo cụ đúng như beat;
   - ghi chữ đạo cụ dùng nhiều segment vào `scene-notes` loại `state`, để mọi tác giả chép một bản.
   
   File: `SK/scripts/lettering.mjs:24-31`, gate `no-names`.

### Lượt 5 — Ảnh địa điểm và ánh sáng (B2) — sau lượt 0
- Phương án (chọn bằng render):
  - (a) thêm một câu cố định ở REFERENCE BINDING: lighting/time of day lấy từ TIMELINE, không từ ảnh địa điểm;
  - (b) biến thể ảnh LOC theo trạng thái sáng (ngày/đêm), giống outfit variant. Tốn ảnh trong giới hạn 7, nhưng thay chứ không cộng thêm;
  - (c) bỏ chú thích chữ trên panel (`asset-sheets.mjs:287`) nếu render cho thấy chữ lọt vào video.
- Ảnh hưởng: `reference-prompts`, `reference-id-aliases` (ID mới cho biến thể), `rename-reference-images.mjs`.

### Lượt 6 — Quyết định số phận các bản sửa KB Hà (C4)
- Chủ dự án quyết bật `doors.mjs`, `background.mjs`, `positions.mjs`, `bodystate.mjs` cho mẫu hay không (`HANDOFF-V4-KBHA3.md:73`).
- Nếu bật `positions.mjs` thì phải xử lý chuỗi song song với lock (doc 10-31 B9) trước, nếu không sẽ có ba mô tả mở đầu.

**Rule giữ:** frame-cast, định tuyến thoại, giới hạn 7 ảnh, khai báo reference, khóa vị trí giữa các segment, `music` rỗng, sides/behind/reverse.
**Rule sửa:** Held = endState, blocking + Opening state, "Fixed is the default", "slow push in", no-names/lettering, no-digits trong chữ đạo cụ, gate người nói trong cut.
**Rule bỏ:** câu mẫu "tight cuts for the speaker" trong brief phim (chuyển thành quyết định theo cảnh).

---

## 7. Kế hoạch thử nghiệm, điều kiện chấp nhận, quay lại

- **Bộ thử (giữ cùng kịch bản, cùng ảnh reference, cùng thiết lập Flow, cùng thứ tự gắn ảnh):**
  - Phát triển (WED, có ảnh thật trong `output/the-wedding-she-won-t-save/Asset/reference-prompts/`): E01-15…18 (case 1), E01-54…55 (1b), E01-225…226 (case 3), E01-227…230 (case 4), E01-237…240 (case 2), E01-73 (nhạc diegetic).
  - Kiểm áp dụng, không dùng khi phát triển: DW E01-05…07 (ảnh thật trong `output/Test 11/asset/video/`), KB prompt 1-3 và 333-335 (nhạc), thêm 3 segment HC chọn ngẫu nhiên.
- **Quy trình:**
  - mỗi prompt render ≥ 2 lần cho bản cũ và bản mới (render lần 1 cho thấy lỗi "lúc có lúc không");
  - dựng nối các segment liên tiếp của một cảnh để chấm chuỗi, không chấm từng clip;
  - chấm mù nếu được (người chấm không biết bản nào).
- **Bảng chấm** (mở rộng `test/bo-chuan-01/BANG-CHAM.xlsx`):
  - nhạc nền (có/không; loại: score / diegetic);
  - nối vị trí / hướng nhìn / nền giữa các cut và giữa các segment;
  - người thừa/mất ở giây cuối (Held);
  - giây thứ ~6-10 của segment xin < 7 s;
  - thông tin hé lộ đọc được (tên trên màn hình, chữ trên giấy);
  - ánh sáng đúng giờ hay bị ảnh LOC áp;
  - nhận dạng và lip-sync (không được kém đi);
  - độ dài prompt; số lần render lại; thời gian vận hành.
- **Tách thiết kế khỏi thực thi:** mỗi lỗi ghi rõ prompt đã nói đúng hay chưa. Lỗi mà prompt đã nói đúng thì tính cho thực thi và không thêm luật.
- **Điều kiện chấp nhận:**
  - Nhạc: bản mới (không còn từ nhạc trong prompt) cho 0 clip có score trên ≥ 24 render. Nếu bản cũ không có từ nhạc mà vẫn có score với tần suất tương đương, kết luận là lỗi thực thi hoặc thiết lập tạo. Khi đó dừng thêm luật nhạc và xử lý ở khâu dựng (tách hoặc thay track âm thanh). Cách tách thì cần thử riêng.
  - Liên tục: số lỗi nối ở bộ holdout giảm và không phát sinh lỗi nhận dạng mới.
  - Kể chuyện: người chấm nhận ra đúng điều khán giả cần biết ở mỗi cảnh thử (case 2, 3) ở bản mới nhiều hơn bản cũ.
  - Hồi quy: `omni-smoke-test.mjs`, `omni-prompt-v4-test.mjs`, `omni-declared-test.mjs`, `view-geometry-test.mjs`, `--selftest` đều qua; phim cũ build lại y từng byte khi không có file ghim mới (`hash-baselines`).
- **Quay lại:** xóa file ghim tương ứng trong `source/` của phim, hoặc `git revert` commit của lượt đó. Phim đã giao không bị đụng vì builder phiên bản/chế độ được ghim theo phim.
- **Ghi nhớ:** PASS gate, prompt dài hơn hay nhiều góc hơn không chứng minh đạt mục tiêu (yêu cầu mục 10). Báo cáo kết quả phải ghi rõ đã render hay chưa.

---

## 8. Dữ liệu còn thiếu và giới hạn kết luận

1. **Không có clip, khung hình hay âm thanh của bất kỳ phim nào dùng builder hiện hành** (v4 lean, DW/HC/WED/UN). Mọi nhận định về cái model thực sự vẽ, nghe hay thêm nhạc là GT. Khung hình của bộ chuẩn 01 là KB Hà v6, builder đã bỏ.
2. **Triệu chứng của chủ dự án** (lặp trung cảnh/qua vai, nhạc nền, nhảy vị trí) chưa gắn với segment hay clip cụ thể. Không xác định được clip nào tạo từ phiên bản nào, ngoài prompt 7 DW.
3. **Thiết lập tạo trong Google Flow** (âm thanh, seed, chế độ Ingredients) không có trong repo.
4. **Lời dặn của điều phối viên cho các agent viết plan không được lưu**, nên không giải thích được vì sao WED 97% static mà DW 62%.
5. **169 file chưa commit:** không truy được lịch sử thay đổi sau 2026-10-23 bằng git. Mốc thời gian dựa vào mtime.
6. **Thống kê dùng regex trên chữ plan** (Phụ lục A). Các con số OTS, khoảng cách, hướng ánh sáng, "facing khác nhau" là đo cỡ, chưa duyệt từng ca. Riêng con số "facing khác nhau" của DW/HC lẫn nhiều đồng nghĩa.
7. **Chưa xác định** vì sao prompt 181 của WED giữ được "15 mph" trong khi `letteringSpans` không nhận câu nguồn.
8. **Không đọc repo `D:\Omni Flash Storyboard`** (ngoài phạm vi). Các tài liệu `docs/Omni-Flash-Runner-*.html/pdf` (11-02) không được đọc kỹ vì không thuộc luồng chạy.

---

## Phụ lục A — Lệnh và script đã dùng (đều chỉ đọc, script ở scratchpad ngoài repo)

Thư mục script: `C:\Users\Grrr\AppData\Local\Temp\claude\8b9489b23d109eff\230d85ba-e964-42f8-97cc-38b914e31b2a\scratchpad\a\`
- `stats.mjs <dir full-plan>`: phân bố size/camera/lens/stability, size theo số người, giây cut, segment toàn static, từ nhạc trong soundscape/sfx, trường `music`.
- `stats2.mjs`: "shoulder", profile, độ cao máy, từ ánh sáng, hướng nguồn sáng, vùng tối, ánh sáng đổi trong segment.
- `speaker.mjs <production-dir>`: cut sở hữu câu thoại, người nói có trong khung, cut `continues` lên người nghe (đọc `planning/omni-input.json` + plan).
- `lost.mjs`: `endHold.state` / `note` có vào prompt (`assets/all-video-prompts.txt`) không; số dòng `Opening state:`.
- `cont.mjs`: "left/right of @CHAR", `facing` khác nhau giữa blocking và startState, `endState` gọi người không có trong cut cuối.
- `focus.mjs`: nền mờ, tiền cảnh, từ khoảng cách, 85mm+close.
- `campos.mjs`: số `cameraPosition` khác nhau, mẫu "on the X side of", số chuỗi ánh sáng khác nhau.
- `perfile.mjs`: tỉ lệ static theo file cảnh.
- `show.mjs <production-dir> <file> [seedId…]`: in plan kèm beat kịch bản cho case.
- Lệnh thường: `grep -c "no music\|no background music"`, `grep -o "Requested duration: …"`, `node check-tools-sync.mjs` (không `--fix`), `cmp` Test 11 với DW, `node -e "import('./lettering.mjs')…letteringSpans(…)"` (hàm thuần), đọc ảnh `LOC-5.png`, `LOC-12.png` (WED), `LOC-12.png` (Test 11).
