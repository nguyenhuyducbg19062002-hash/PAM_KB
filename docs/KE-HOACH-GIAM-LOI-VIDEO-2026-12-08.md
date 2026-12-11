# Kế hoạch giảm lỗi video — PAM Studio (bàn giao 08/12/2026)

Tài liệu để làm tiếp ở phiên / app khác. Đọc mục 1–3 để nắm tình hình, làm theo mục 4, kiểm theo mục 5, chú ý mục 6.

## 1. Tình hình

- Repo: `D:\Dev\PAM_KB` (GitHub `nguyenhuyducbg19062002-hash/PAM_KB`, nhánh `main`). Người viết git: `nguyenhuyduc`, **không** thêm dòng đồng tác giả Claude (`.claude/settings.json`).
- App anh em: `D:\Dev\Script-Studio-2` (cổng 8096). PAM dùng cổng **8097**; hai app chạy song song được (luật R-DEV-10).
- Bản cài để test: `D:\Dev\app test\PAM-Studio` (và `D:\Dev\app test\Script-Studio-2`). Dữ liệu dự án: `...\PAM-Studio\data\projects\`. Phim trong engine: `...\engines\omni-flash-b\production-<phim>`, `input-<phim>`, `output\<phim>`.
- Kịch bản test: `D:\Dev\kich-ban-test\` — `the-spare-key` (3 người), `the-recipe-box` (3 người), `the-last-ferry` (4 người + 1 vai phụ, ~18 prompt). Kết quả mỗi lần chạy: `KET QUA PAM - <tên dự án>\phim\*.mp4`.
- Video render bằng Ark Studio (Seedance, qua API888).

## 2. Kết quả đo (chấm theo video)

**Cách chấm:** mỗi video (segment 15 s) là một mẫu, tính một lần theo lỗi nặng nhất. Xem 12 khung / video + nghe thoại (whisper) + đối chiếu prompt của đúng cut (`docs/qa/`).
- **Đạt:** không thấy lỗi.
- **Nhẹ:** người đúng nhưng sai chỗ / chi tiết — sai phía khung, lật vai, đổi thứ tự qua 2 segment, lẫn 1 món đồ, thiếu người phụ, đi sai hướng, câu cuối bị cắt, mất / nói không rõ 1 câu thoại.
- **Nặng:** sai người hoặc sai nội dung — nhân đôi, người lạ, mất người, ghép đầu người này thân người kia, mặc trọn đồ người khác, thoại bịa, nhảy ngày / đêm, mã nội bộ hiện thành chữ.

| Lần | Prompt | Video | Đạt | Nhẹ | Nặng |
|---|---|---|---|---|---|
| Test 1 the-spare-key | 12–15k ký tự | 9 | 5 (56%) | 3 (33%) | 1 (11%) |
| Test 2 the-recipe-box | 9–17k | 10 | 2 (20%) | 4 (40%) | 4 (40%) |
| Test 3 the-last-ferry, lần 1 | 10,8–19,3k | 18 | 7 (39%) | 5 (28%) | 6 (33%) |
| Test 3 the-last-ferry, lần 2 | **≤ 5.000** | 17 (thiếu 007) | 7 (41%) | 4 (24%) | 6 (35%) |
| Phim thật THE SECOND FACE (đợt 2, 09/12) | ≤ 5.000 | 221 / 335 | 127 (57%) | 57 (26%) | 37 (17%) |

**Kết luận đến nay**
1. Rút prompt về ≤ 5.000 ký tự **không giảm lỗi nặng** (mẫu nhỏ); sửa được "LOC-1" trên tường, hết nhân đôi 001/017, hết lặp câu; sinh lỗi mới 003/004/015 và mất 2 câu thoại (003 "It's lighter than I thought.", 013 "He wanted you to have this.").
2. **5/6 lỗi nặng lần 2 là lẫn người**, đều ở segment có 3–4 nhân vật (giới hạn của model). Số liệu S2: segment ≥ 3 người hỏng ~42% (13/31), 1–2 người ~6% (5/90).
3. **Lỗi lặp lại ở cùng segment cả 2 lần** (có hệ thống): 005 cảnh đêm thành ban ngày ở cut rộng; 016 dì Hannah mang tóc của June, Miles mặc áo của Noah.

Chi tiết từng video lần 2:

| Video | Kết quả | Lỗi |
|---|---|---|
| 002, 006, 008, 009, 011, 014, 018 | Đạt | — |
| 001 | Nhẹ | bảng giờ đổi chữ ("LAST DEPARTURE 1:43") |
| 012 | Nhẹ | "You don't have to." nói không rõ |
| 013 | Nhẹ | mất "He wanted you to have this." |
| 017 | Nhẹ | Miles vẫn đeo đồng hồ sau khi trao; Miles đứng thay vì ngồi |
| 003 | Nặng | Noah mang mặt Miles; mất "It's lighter than I thought." |
| 004 | Nặng | người bán vé (kịch bản: O.S., chỉ nghe tiếng) lộ mặt rồi thay chỗ Noah |
| 005 | Nặng | đêm → ngày ở cut rộng |
| 010 | Nặng | hai anh em tráo mặt |
| 015 | Nặng | thoáng có hai Noah |
| 016 | Nặng | Hannah tóc của June; Miles áo của Noah |

## 3. Đã làm hôm nay (đã push)

| Việc | Chỗ | Test |
|---|---|---|
| Chạy song song Script-Studio-2 (cổng 8097, kiểm mã app, thư mục giao "PAM …") | `ScriptStudioApplication`, `Project.deliverDest` | R-DEV-10 |
| Patch tổng hợp engine (mọi sửa so với bản gốc sếp), sinh lại có selftest chốt | `docs/patches/make-engine-patch.mjs`, `engine-tong-hop.patch` | R-DEV-9 |
| Khóa thoại: câu giao đúng nguyên văn kịch bản, kiểm sau mỗi lượt Claude + trước khi giao; kiểu ngoặc ' " coi là một | `DialogueLock.java`, `resources/dialogue-lock.mjs` | R-DIR-8, `DialogueLockTest` |
| Sửa kịch bản rồi "chạy lại để xuất lại" → dừng, chỉ "Chạy lại từ đầu" | `PipelineService.changedSinceFilm` | `ScriptChangedSinceFilmTest` |
| Trục 180° chỉ xét khi cả hai người cùng trong cut; chặn đổi bên ở chỗ nối 2 segment | `space.mjs sceneAxisIssues` | space-test AX7, SO1–SO5 |
| Dòng vị trí: thứ tự trái-phải cho người cùng phía; người ngồi xuống được đặt chỗ cuối cut; ≥ 2 người thì ai cũng có phía khung | `space.mjs cutPeopleText` | SO6, SO7 |
| Dòng trang phục cho cut ≥ 2 người cùng giới (cut đầu + cut có người mới vào), kèm giày dép | `declared.mjs castLine` | B6, B8 |
| Gate SPECS: trang phục phải ghi giày dép hoặc "barefoot" | `check-specs.mjs`, ghim `source/footwear.json` | thử trên spec the-spare-key |
| Vai tiền cảnh ghi mép khung, phía kia "open room" (không câu phủ định) | `planner.mjs otsForegroundLine` | B7, B7b |
| "One person, once" khi cut trước thấy người đó một phần | `declared.mjs onceLine` | B9 |
| Câu thoại kịch bản của giọng ngoài hình phải `clear` (không `indistinct` → hết thoại bịa) | `offscreen-audio.mjs`, ghim `source/scripted-voices.json` | thử trên the-recipe-box |
| "Who moves" in chữ thay mã (`FRONT-DOOR` → "the front door") | `stagingchecks.mjs travelLines` | — |
| Giới hạn prompt 5.000 ký tự: chép `slimPrompt`/`compressLevel` của S2 + mức 9 `compactPamLines` + gate `prompt-budget` | `declared.mjs`, `build-full-video-prompts.mjs`, ghim `source/prompt-budget.json` | B10 |

## 3b. Đợt 2 (08/12, commit `f5dbaa5` + sau) — đã làm mục 4.1–4.6

| Việc | Chỗ | Test / kết quả |
|---|---|---|
| 4.1 Tối đa **3 người / segment** (luôn giữ đủ người nói trên hình) và **2 mặt / cut trung-cận** (cut rộng giữ cả phòng) | skill `castlimit.mjs castLimitFailures`, gate `prompt-budget`; ghim `prompt-budget.json` `maxCharacters: 3`, `maxFacesPerCut: 2`; 1 dòng brief | C1. Thử bản sao the-last-ferry: bắt 004, 015, 016, 017, 018 (4 người) + 012#1, 017#3 (3 mặt) — trùng các segment hỏng nặng 004, 015, 016 |
| 4.2 Người chỉ nghe tiếng (O.S. / điện thoại) không lộ mặt ở cut nói câu đó; người cả phim chỉ có tiếng và không hành động nào nhắc tên thì không bao giờ vào khung | `castlimit.mjs heardOnlyFailures`, gate `heard-only`, ghim `source/heard-only.json`; 1 dòng brief | C2. Thử: bắt đúng 004#4 (FERRY WORKER) |
| 4.3 Cut trung / rộng của cảnh đêm / bình minh / chạng vạng ghi giờ ngay dòng cỡ cảnh: `Shot size: Wide shot — night, dark sky` | `compiler.mjs timeOfDayPhrase`, ghim `source/time-of-day.json` | C3 |
| 4.4 Dòng `Clothes in this shot` ghi thêm tóc ngắn gọn ("with short white hair, in …"); dòng `Subject` ở mức rút gọn 8 giữ tóc | `declared.mjs hairCore / castLine / compressLevel 8` | C4, B6 |
| Mức rút gọn 10: tên trang phục trong dòng Clothes về phần lõi (bỏ "with a corduroy collar over …"), chỉ khi còn vượt 5.000 | `declared.mjs compactClothes` | C5. Thử: phần thêm 4.3 + 4.4 làm 7/18 prompt vượt 6–150 ký tự → còn 1 (01, dư 25) cho FIX |
| 4.5 / 4.6 Đo nhịp nói thật | `docs/qa/speech-timing.py` | xem dưới |

**Đo thoại 3 phim test (92 câu, whisper mốc từng từ):**
- Đủ 78 · mất chữ 7 · mất câu 6 · cắt cuối clip 1 (recipe-box 001, câu 12 từ ở cut cuối 5 s — `SpeechFit` của app đã báo END cho câu này).
- Câu đủ: nhịp **2,75–3,18 từ/giây** (trung vị từng phim), trễ đầu câu **0,6–0,77 s** (p75 ≈ 1 s).
- Công thức app `SpeechFit` (2,5 từ/s + 0,5 s + 0,25 s/chỗ ngắt) đoán thiếu giờ 6/78 câu (p90 sai +0,26 s) → **giữ nguyên**. Công thức engine (2,6 từ/s + 0,3 s) đoán thiếu 14/78; không đổi vì đổi là đổi số giây khung xương của mọi phim, mà cắt cuối clip chỉ 1/92.
- Câu bị mất **không** do thiếu giờ: câu đủ giờ theo công thức mất 9/50, câu thiếu giờ mất 5/42; cũng không thấy liên quan cỡ cảnh / thấy mặt. 3 câu mất chữ / mất câu của recipe-box (002, 005, 006) rơi vào cut có người đang đi tới ("arriving"); 013 mất gần hết thoại cả clip (lỗi render, nên render lại). Chưa đủ mẫu để thêm gate — **không sửa engine**, render lại clip mất câu.

**Đã cài:** engine vào `D:\Dev\app test\PAM-Studio` (bản cũ ở `backup-20261208-1016`); phim `production-the-last-ferry` đã chép `build-input.mjs`, `build-full-video-prompts.mjs` + 3 file ghim (bản cũ ở `backup-truoc-gioi-han-nguoi/`). Bước tiếp: trong app bấm "▶ Chạy lại để kiểm / xuất lại" cho the-last-ferry → FIX sửa 7 segment bị gate → render → chấm theo mục 2.

### 3c. THE SECOND FACE kẹt FIX (08/12 tối, commit `586445d`)

FIX lặp 11 vòng, khoảng $360, ở EP08-S1 (E01-160/161/162).

- **Nguyên nhân**: Elena và Carter bị tính là có mặt trong cảnh, dù họ không có ở đó.
  - Elena chỉ được nhắc trong "picks up Elena's mother's necklace".
  - Carter chỉ được nhắc trong câu thoại "Save your excuses for Carter.".
  - Vì vậy khung tính 9 reference và tách beat 10–15 thành 3 segment. Plan đúng chỉ cần 7 reference, nên gate `segment-packing` đòi gộp. Nhưng khung đã khóa, không gộp được, nên vòng lặp không có lối ra.
- **Sửa 1, gỡ kẹt (ghim `source/frame-lock-packing.json`)**: `segment-packing` không đòi gộp hai segment mà chính khung khóa đã không gộp được (`gates.mjs` ctx.frameLock). Đã chép ghim này vào phim the-second-face trong bản cài; `--check sc-EP08-S1` qua 4/4.
- **Sửa 2, lỗi gốc cho phim mới (ghim `source/mention-cast.json`)**:
  - Một người chỉ được nhắc trong thoại, hoặc chỉ là chủ sở hữu kiểu "X's mother/father/…", không còn được tính vào cast của cảnh (`namematch.presenceText`, `adapter.finishScene`).
  - Những người bị bỏ ra được liệt kê ở `planning/MENTION-CAST-REPORT.md`.
  - Ghim này **không** chép vào phim the-second-face, vì nó đổi khung và sẽ đánh lại số các segment.
- **Kiểm**: `tools/mention-cast-test.mjs` qua 17/17. `omni-smoke-test` lỗi 1/538 (mục "brief"), lỗi này có từ trước, không do lần sửa này.

### 3d. Chấm THE SECOND FACE (09/12) và ghim time-of-day v2

**Kết quả chấm.** Đã chấm 221 video có trong `KET QUA PAM - IDEA_05_12_04\phim` (114 segment chưa render). Cách chấm theo mục 2: 5 agent xem khung hình, whisper nghe thoại, có kiểm tay lại vài video.
- Kết quả: Đạt 127 (57%), Nhẹ 57 (26%), Nặng 37 (17%).
- Lỗi nặng chỉ còn khoảng một nửa so với the-last-ferry lần 2 (35%).
- Thoại (`speech-timing.py`): 266/279 câu đủ; mất chữ 8, mất câu 3, cắt cuối 2.

37 lỗi nặng chia theo loại:

| Loại | Số | Video |
|---|---|---|
| Lẫn người / nhân đôi / người lạ | 19 | 018, 030–032 (Marcus mang mặt Harris), 034, 035 (ảnh cưới / chân dung trên TV sai người), 048, 057, 077, 116, 120, 139, 167, 191, 255, 257, 258 (Marcus mang mặt Carter), 267, 279 |
| Đêm thành ngày (cửa sổ sáng) | 13 | 061, 165, 169, 209, 211, 213, 216, 240, 246, 249, 276, 280, 283 |
| Chữ trên hình | 4 | 041 ("Marcus 46 years"), 043, 245 (mã PROP-38 / LOC-6 / PROP-12 hiện trong đoạn ghi hình chiếu trên màn), 268 (phụ đề) |
| Đạo cụ phá cốt truyện | 1 | 075 (hộp khuy đủ 2 chiếc) |

**Tự duyệt bài học:**
1. **Đêm thành ngày: sửa engine** (ghim `time-of-day.json` lên version 2). Có 3 nguyên nhân:
   - 31 cảnh CONTINUOUS / MOMENTS LATER không nói giờ, nên không cut nào có thẻ giờ. Các video 209, 211, 213 nằm ở nhóm này.
   - Cận cảnh bị loại khỏi thẻ, trong khi cửa sổ sáng nằm ngay sau cận cảnh: 165, 246, 249, 280, 283.
   - Thẻ "evening, lamps on" vẫn ra vườn nắng: 276, 280, 283.

   Cách sửa ở version 2:
   - `build-input.inheritSceneHours` gán `scene.hour` từ cảnh trước. Riêng nhảy ngày / tuần / năm (ví dụ "ONE YEAR LATER") thì không kế thừa.
   - Cận cảnh cũng mang thẻ giờ.
   - Cảnh evening trong nhà dùng thẻ "evening, dark windows".
   - "LATE AFTERNOON" không còn bị coi là đêm.
   - Level 11 của `slimPrompt` (`compactCloseHour`) rút thẻ khi prompt vượt trần: cận cảnh còn chữ giờ, rồi bỏ hẳn, rồi cut rộng chỉ còn chữ giờ.

   Thử dựng lại phim này (`budget-trial.sh`): 332/335 qua, 3 segment vượt trần 5–11 ký tự. FIX sẽ rút gọn 3 segment này như lỗi budget thường. Version 1 vẫn dựng y như cũ.
2. **Lẫn mặt giữa hai người đàn ông** (Marcus với Harris / Carter, cả ở segment chỉ có 2 người): giới hạn của model. Chưa có cách sửa engine chắc chắn, theo dõi tiếp.
3. **Ảnh / màn hình chứa người** (034, 035, 198, 245): ghi việc cho Quy chuẩn plan.
   - Không gắn mã @ cho nội dung trong màn hình hay đoạn ghi hình. Mã được vẽ thành chữ (245).
   - Chân dung trên TV / ảnh cưới phải tả rõ người ("Elena, black shoulder-length hair").
4. **Bỏ qua** (lỗi nhẹ, không hệ thống): letterbox ở cut đầu (5 video), Marcus mất cà vạt, phòng đổi màu tường.

### 3e. Học từ kịch bản mới của sếp THE LAST KEY + nối cảnh "quay đầu lại" (11/12)

Phân tích đầy đủ ở `docs/HOC-TU-KICH-BAN-SEP-THE-LAST-KEY-2026-12-11.md`. Chấm 18 video của sếp: Đạt 67% · Nhẹ 33% · Nặng 0%, không có ca lẫn mặt nào dù clip có 4–7 người.

- **Đã làm: gate `exit-turn`** (ghim `source/exit-turn.json`, skill `exitturn.mjs`, test `exit-turn-test.mjs` 40 kiểm tra). Người đã đi ra cửa mà cut hoặc clip sau thấy lại thì cut đó phải ghi `exitCarry` (`turn`: dừng và quay đầu lại trên hình; `leave`: đi tiếp ra). Prompt in thêm dòng "From the last shot: …". Thử trên bản sao THE SECOND FACE: chỉ bắt 4/335 ca thật; 3 phim test còn lại 0 ca. Đã cài vào bản test.
- Phim cũ muốn dùng thì chép `exit-turn.json` vào `production-<phim>/source/`, và `build-input.mjs`, `build-full-video-prompts.mjs` vào `production-<phim>/tools/`. Phim mới tự có.
- **Việc tiếp** (mục 3.2 của file phân tích): ảnh nhân vật 5 góc (nghiêng + sau lưng, mã màu) thử A/B trên các segment hay lẫn mặt; ảnh bối cảnh 2 góc; "Don't play" vào khâu viết. **Chưa nới** giới hạn 5.000 ký tự và giới hạn 3 người khi chưa thử.

## 4. Việc tiếp theo (theo thứ tự tác động) — *đợt 2 đã làm, xem 3b*

### 4.1 Giới hạn số người mỗi segment / mỗi cut (đòn bẩy lớn nhất — lỗi lẫn người)
- **Nguồn:** S2 `engines/omni-flash-b/production-template/tools/build-full-video-prompts.mjs` (gate `prompt-budget` phần `maxCharacters`, dùng `cutDialogue` để không đẩy người đang nói ra khỏi khung) và `production-template/source/profile2.json` (`maxCharacters`, `maxFacesPerCut`).
- **Làm:** chép `cutDialogue` (hoặc viết tương đương từ `cutSpeech` của PAM) + gate `maxCharacters` (S2 dùng 4; đề xuất thử **3**) + `maxFacesPerCut` (S2 dùng 3; đề xuất **2** cho cut trung / cận). Người không nói trong segment để ngoài khung (gate trả Claude: "keep the people who do not speak … out of every cut").
- Thêm một dòng brief (ngắn) nói giới hạn; test mới trong `toi-uu-omni-test.mjs` hoặc file test riêng.
- **Đo:** dựng lại the-last-ferry (mục 5), đếm segment bị gate, render lại, chấm.

### 4.2 Người "chỉ nghe tiếng" (O.S. / phone) không được lộ mặt
- Lỗi 004: kịch bản `FERRY WORKER (O.S.)` nhưng plan cho lộ mặt ở quầy → có ảnh tham chiếu `@CHAR-FERRYWORKER-1` → model đưa mặt ông ta vào chỗ Noah.
- **Làm:** gate trong plan check (gates.mjs, nhóm `frame-cast` / `performance`): một beat có kênh `off_screen` / `on_phone` / `speakerphone` thì người nói **không** được có trong `characters` của cut chứa beat đó, và không được có ảnh tham chiếu nếu cả phim họ chỉ có tiếng. Kiểm bằng `channelOf` (build-input) + danh sách incidental heard-only.

### 4.3 Thời điểm trong ngày ở từng cut (lỗi 005 lặp lại)
- Cảnh EP01-S2 "NIGHT": cut rộng thứ 3 thành ban ngày cả 2 lần. Prompt chỉ nói "night" ở SCENE STATE; `slimPrompt` giữ Lighting ở cut đầu, bỏ ở các cut sau.
- **Làm:** từ slugline (`time` của scene: NIGHT / DAWN / MORNING) in một cụm ngắn ở mỗi cut rộng / trung, ví dụ "night, dark sky" — hoặc giữ chữ chỉ giờ trong dòng Lighting của mọi cut khi slim (sửa `slimPrompt`: không bỏ Lighting nếu có từ chỉ thời điểm). Test: prompt của mọi cut cảnh đêm có "night".

### 4.4 Segment 016 (tóc June dính sang Hannah — lặp cả 2 lần)
- Mở `production-the-last-ferry/video-full/16/prompt.txt` + plan cut 4 (`docs/qa/show-cuts.mjs`), xem: Hannah và June cùng cut? dòng `Clothes`/`Subject` có nói tóc? ảnh tham chiếu Hannah (`Ảnh tham chiếu/CHAR-HANNAH-1.jpg`).
- Giả thuyết: dòng trang phục chỉ có áo, không có **tóc** → model lấy tóc của người kia. Nếu đúng: `castLine` thêm tóc (`look.hair`) khi hai người cùng giới cùng cut.

### 4.5 Mất câu thoại (003, 013 lần 2)
- Khóa thoại đạt (câu có trong prompt) → model bỏ câu. Kiểm: câu bị mất có nằm ở cut ngắn / cut có nhiều chỉ dẫn không; so số từ / giây (`KIEM-TRA-THOAI.md`).
- Có thể cần: câu thoại không được nằm ở cut < 2,5 s, hoặc một cut một câu.

### 4.6 Câu cuối bị cắt khi hết clip (recipe-box 010) — chưa sửa
- Báo cáo thoại không bắt được. Cần đo nhịp nói thật từ whisper (giây bắt đầu / kết thúc câu so với mốc shot) trên các video đã có → chỉnh `SpeechFit.WORDS_PER_SECOND` / LEAD hoặc gate dialogue-fit của engine.

## 5. Cách kiểm một thay đổi engine

1. Test engine (trong `engines/omni-flash-b`): `space-test`, `toi-uu-omni-test`, `ots-prop-test`, `agent-context-lint`, `author-brief-test`, `segment-length-test`; rồi `node run-pipeline.mjs --selftest` phải **SELFTEST PASSED**.
2. Thử trên phim thật (bản sao, không đụng bản cài): `bash docs/qa/budget-trial.sh the-last-ferry`. Phim cần có trong bản cài.
3. Cập nhật hash file engine đã sửa trong `engines/PATCH-DAO-DIEN.sha256` (sha256 sau CRLF→LF; file mới thì thêm dòng), rồi `tools\node\node.exe docs\patches\make-engine-patch.mjs`.
4. `build.bat` (chạy cả luật R-DEV / R-BIZ / R-DIR). Ghi chú: `LogicTest.deleteTreeOnlyUnlinksJunctionsAndNeverEntersTheEngine` có lúc hỏng vì Windows chặn `mklink /J` ("Access is denied"), chạy riêng thì qua — lúc đó build bằng `mvnw -q package "-Dtest=!LogicTest#deleteTreeOnlyUnlinksJunctionsAndNeverEntersTheEngine" -Dsurefire.failIfNoSpecifiedTests=false` và ghi rõ.
5. `build-package.bat` → `dist\PAM-Studio`. Lần đầu có thể báo "Access denied" khi ghi `dist`: chạy lại.
6. Cài vào bản test (mục 6), commit + push.

## 6. Lưu ý vận hành

- **Không cài engine khi PAM đang chạy pipeline.** Kiểm: không có `node.exe` với `omni-flash-b` trong dòng lệnh, không có `claude.exe` con của `javaw.exe` (PowerShell `Get-CimInstance Win32_Process`).
- Cài engine: `node docs/qa/sync-install.mjs dist/PAM-Studio "D:/Dev/app test/PAM-Studio" --apply` (không đụng `app/`). Jar mới: đặt `app\pam-studio.jar.new`, người dùng đóng app, **chờ ~3 phút** cho server tự tắt, chạy `Cap-nhat-app.bat`. Đừng gọi `/api/ping` lúc chờ (làm server chờ lại từ đầu).
- **Mỗi phim giữ bản `tools/` riêng** (chép từ template lúc tạo phim). Sửa `production-template/tools/*` chỉ áp cho phim mới; phim cũ muốn dùng thì chép `build-input.mjs`, `build-full-video-prompts.mjs`, `space.mjs` … vào `production-<phim>/tools/` và file ghim vào `production-<phim>/source/` (cất bản cũ). Sửa `production/seedance/.../scripts/*` thì áp cho mọi phim.
- Chạy lại một phim đã có: "▶ Chạy lại để kiểm / xuất lại" (giữ plan) — chỉ khi kịch bản không đổi; đã sửa kịch bản thì "Chạy lại từ đầu".
- Dự án bật quy chuẩn **Thị trường Mỹ** (`market-us`) sẽ đổi tạo hình nhân vật thành người Mỹ da trắng ("(proposed)") — có chủ đích, không phải lỗi.
- Engine của sếp: mọi sửa đổi phải nằm trong `PATCH-DAO-DIEN.sha256` + patch tổng hợp (R-DEV-1, R-DEV-9). Sếp gửi engine mới → `patch -p1 < docs/patches/engine-tong-hop.patch` rồi `--selftest`.
