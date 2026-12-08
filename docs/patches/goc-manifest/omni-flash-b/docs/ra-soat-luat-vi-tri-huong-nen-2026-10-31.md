# Rà soát luật VỊ TRÍ, HƯỚNG NHÌN, GÓC MÁY và NỀN (2026-10-31)

Chỉ đọc, không sửa file nào trong repo. Mọi dòng dưới đây có `file:dòng` mình thật sự đọc thấy; chỗ nào chưa chắc ghi "chưa xác minh". Chưa có render nào kiểm chứng cách model hiểu các câu này: phần "hậu quả với model" là suy luận từ chữ, trừ khi có ghi nguồn render.

Gốc đường dẫn: `D:\Omni Flash V4`. Viết tắt:
- `SK` = `production/seedance/shuohao-skills/skills/seedance-production`
- `TPL` = `production-template/tools`
- `DW` = `production-the-dishwasher-with-the-million-dollar`
- `P7` = dòng 7 của `output/Test 11/FINAL_VIDEO_PROMPTS.txt` (segment E01-07)
- `PLAN` = `DW/planning/full-plan/sc-EP01-S2.mjs`

## 0. Ca lỗi P7 đọc lại đúng theo chữ (để các mục dưới đối chiếu)

| Chỗ | Chữ trong P7 / plan | Nguồn |
| --- | --- | --- |
| SCENE STATE câu đầu (= `blocking`) | Graham "arrives on the dining-room side of the pass and faces the pass window, Miles stands on the kitchen side of the pass facing him, Dane stands one step to the right of Miles" | `PLAN:103` |
| `Opening state:` (= endState E01-06, do code chép và cũng chính là chữ tác giả viết) | Dane "facing Miles"; Miles "one step to the left of Dane ... facing Dane"; không có Graham | `PLAN:3`, `PLAN:104` |
| Cut 1 | máy "on the dining-room side of the pass, looking through the pass window into the kitchen"; Graham trái tiền cảnh, Miles giữa, Dane "on the right of the frame" | `PLAN:112-113` |
| Cut 2 | máy "on the kitchen side of the pass at face height, facing Miles with Dane out of the frame to the right and Graham out of the frame beyond the pass window"; composition "the glowing dining room and a long table blurred beyond the window behind him"; focus "the dining room soft behind him"; eyeline "Miles looks at Graham off frame" | `PLAN:127-128`, `PLAN:137` |
| `Held composition:` (= endState E01-07) | Graham dining side, Miles kitchen side facing Graham, Dane "one step to the right of Miles ... facing Miles", khay trên pass; trong khi cut cuối là cận Miles một mình | `PLAN:4`, `PLAN:105` |

Từ bảng: cùng một prompt có ít nhất bốn phát biểu về cách Miles đối diện: blocking (nhìn Graham), Opening state (nhìn Dane), cut 2 nền (phòng ăn sau lưng, tức lưng quay ra phòng ăn nếu máy nhìn mặt anh), Held composition (nhìn Graham).

---

## A. BẢNG KÊ LUẬT

Cột "Bật?" = trạng thái trên phim dishwasher. Bằng chứng bật/tắt: `DW/planning/omni-input.json` chỉ có các khóa `positionLock=1, speechFusion=1, declaredReferences=1, frameCast=1, promptMode="lean", promptBuilder="omni-prompt/4"` (không có `positionFacing`, `backgroundCast`, `doorRule`, `bodyStates`); `DW/source/` có `position-lock.json`, `frame-cast.json`, `speech-fusion.json`, `prompt-mode.json` (lean), `reference-declaration.json`, `prompt-builder.json`, không có `position-facing.json`, `background-cast.json`, `door-rule.json`, `body-states.json`. `DW/tools/build-input.mjs` giống hệt `TPL/build-input.mjs` (diff không khác).

### A1. Engine code (`SK/scripts/`)

| # | Vị trí | Luật nói gì | Tác động | Bật? |
| --- | --- | --- | --- | --- |
| C1 | `continuity.mjs:92-114` (`lockContinuity`), `:65-80` (`carryFor`) | Segment nối tiếp (`openingOf` = null) nhận `startState` = `endState` segment trước, theo từng mệnh đề: bỏ mệnh đề nêu tag segment này không gắn (`:69`); nếu bỏ làm một tag mất vị trí thì giữ bản tác giả (`:72-73`); nếu mở đầu tác giả nêu tag mà endState trước không có thì giữ bản tác giả (`:76-77`) | Chữ vào prompt: dòng `Opening state:` (compiler `:310`) | BẬT (`position-lock.json`) |
| C2 | `continuity.mjs:117-135` | Bản chép bị rút lại nếu làm hỏng một gate NỘI DUNG mà bản tác giả không làm hỏng ("a content gate"); không có kiểm tra nhất quán vị trí/hướng | Chỉ chọn giữa hai chữ; không sửa chữ | BẬT |
| C3 | `continuity.mjs:52-59` (`lockOpeningOf`), `planner.mjs:102-109` (`openingOf`) | Mở cảnh = cut đầu nhận beat 1; "jump" = beat đầu là hard boundary; còn lại là "continues" | Quyết định segment có bị chép startState hay không | BẬT |
| C4 | `compiler.mjs:304` | `blocking` in nguyên văn làm câu đầu của SCENE STATE | Chữ vào prompt | luôn |
| C5 | `compiler.mjs:310`, `:42-46` (`openingIsDuplicate`) | In `Opening state: <startState>` trừ khi (lean) nó giống từng chữ `blocking` bỏ mệnh đề đầu | Chữ vào prompt. P7 và 297/298 prompt của Test 11 có dòng này (đếm `grep -c "Opening state:"`) | BẬT (lean) |
| C6 | `compiler.mjs:313` | `Closing state:` chỉ in khi KHÔNG compact/lean | Lean: không in | tắt (lean) |
| C7 | `compiler.mjs:359-361`, `protocol.mjs:225-232` (`FINAL_HOLD_LINES`) | Khối `[final hold]`: `Held composition: <endState>` (compact/lean; nếu rỗng thì `endHold.state`) rồi "Hold final composition naturally. Characters remain physically alive ... No new camera movement." | Chữ vào prompt; endState là nguồn DUY NHẤT của "Held composition" ở lean | BẬT |
| C8 | `compiler.mjs:330` | `Hard cut from the previous shot.` chỉ ở bản full (compact/lean bỏ) | Lean chỉ còn 1 câu chung ở CAMERA | tắt (lean) |
| C9 | `protocol.mjs:294` (`CAMERA_LINES_LEAN`) | "Grounded cinematic framing, faces large enough to read. Use only the cuts, actions and speech written here; each block is a hard cut; add nothing else." | Chữ vào prompt. Không nói gì về giữ trục máy, giữ trái/phải | BẬT |
| C10 | `compiler.mjs:331-337`, `:352-353` | In nguyên văn `Shot size/Lens/Camera position/Composition/Camera movement/Action/Eyeline/Focus` của từng cut (Stability chỉ khi khác "stable", `:336`) | Chữ vào prompt | luôn |
| C11 | `gates.mjs:331` (và `:219`, `:710`) | Gate `composition` chỉ kiểm lens/cameraPosition/composition/eyeline/focus KHÔNG RỖNG và blocking/startState/endState không rỗng | Chỉ là gate hình thức | BẬT |
| C12 | `gates.mjs:40-42` (`CAMERA_SEAT_RE`, `cameraSeatWarnings`), in ở `TPL/build-full-video-prompts.mjs:211` | Cảnh báo (không chặn) khi `cameraPosition` đặt máy "in/from ... rear/back/front/driver/passenger seat" | Hướng dẫn tác giả | BẬT (chỉ cảnh báo) |
| C13 | `gates.mjs:53` (`FRAME_TEXT_FIELDS` = composition, cameraPosition, action, focus), `:65-83` (`frameCastIssues`) | (1) tag trong chữ-hình mà không nằm trong `characters` thì lỗi trừ khi câu có "off frame/out of the frame" (`:54`, `:68-73`); (2) khung qua vai phải nêu vai của ai (`:55`, `:74-78`); (3) từ 2 người trở lên mỗi người phải có tag trong cameraPosition/composition/action (`:79-82`). `eyeline` và `endState` KHÔNG thuộc nhóm chữ-hình (`:47`, `:53`) | Chỉ gate (nằm trong gate `performance`, `:355-359`) | BẬT (`frame-cast.json`) |
| C14 | `gates.mjs:505-511` | Kiểm lean/compact: `Opening state:` phải in đúng khi `openingIsDuplicate` sai; không có `Closing state:`; khối final hold phải chứa `Held composition: <endState>` | Gate ép endState vào chữ hold | BẬT |
| C15 | `gates.mjs:324-329` | `endHold.state` vẫn bị kiểm (không động từ đổi) dù ở lean/compact nó không được in (`compiler.mjs:360`) | Chỉ gate; chữ tác giả viết không vào prompt | BẬT |
| C16 | `planner.mjs:126`, `:141-146` (`fusesWithLine`), seed ở `:154+` | Hành động nêu tên người nói + câu thoại kế đó = một khối, mọi cut của khối nhận `beats [a, a+1]`; cử chỉ diễn ra lúc nói | Quyết định cấu trúc cut (khóa), không có chữ vị trí | BẬT (`speech-fusion.json`) |
| C17 | `planner.mjs:160-185` (seed) | `characters` mỗi cut chỉ là gợi ý theo khớp tên; `cameraPosition`, `composition`, `eyeline`, `focus` để rỗng cho tác giả | Không có chữ vị trí do code sinh | luôn |
| C18 | `positions.mjs:30-56` (`resolvePositions`), `:71-78` (`positionLines`), `:81-117` (`positionIssues`), `:15-16` (`POSITION_RULE`); `compiler.mjs:306-307`, `:380`; `gates.mjs:533-536` | Mỗi segment có `positions {start,end}` (who, at, facing); chép từ segment trước cùng cảnh; dòng `Positions:` vào SCENE STATE + `POSITION LOCK:` vào CONSTRAINTS; `at` không được là phía khung hình (`:96`); cảnh rộng phải đặt mọi người đã có chỗ (`:105-115`) | Có chữ vào prompt nếu bật | TẮT trên dishwasher (không có `position-facing.json`; `TPL/build-input.mjs:286-289` chỉ bật khi file có) |
| C19 | `background.mjs:7-8`, `:19-24`, `:30-42`; `compiler.mjs:308-309`, `:381`; `gates.mjs:538-542` | `backgroundCast` = NGƯỜI PHỤ (khách, bảo vệ) nguồn đặt trong địa điểm; dòng `Background:` + `BACKGROUND:`; cảnh wide/medium phải đặt họ vào khung. KHÔNG phải luật "sau lưng nhân vật là gì" | Có chữ vào prompt nếu bật | TẮT (không có `background-cast.json`; `TPL/build-input.mjs:281-282`) |
| C20 | `doors.mjs:1-14`; `compiler.mjs:382`; `gates.mjs` (doorIssues) | Luật cửa: tay ở tay nắm, mở trước khi qua | Liên quan hành động chứ không phải hướng nhìn | TẮT (không `door-rule.json`; `TPL/build-input.mjs:283-285`) |
| C21 | `protocol.mjs:220` / `:328` (`BINDING.location`, `BINDING_LEAN.location`) | "Preserve architecture, materials, spatial layout ..." / lean "preserve architecture, materials, layout." | Chữ vào prompt, gắn với ảnh LOC | BẬT |
| C22 | `declared.mjs:67-88` | Sau khai báo, `@LOC-VOSS` thành "the Voss restaurant" (P7: `@LOC-12 = the Voss restaurant.`) | Chữ vào prompt | BẬT |

### A2. Tài liệu của engine

| # | Vị trí | Luật nói gì | Tác động | Bật? |
| --- | --- | --- | --- | --- |
| D1 | `SK/SKILL.md:58` | Bảng việc: segment mở cảnh/nhảy thì `startState` KHÔNG phải `endState` trước | Hướng dẫn tác giả | luôn |
| D2 | `SKILL.md:126` (luật 13) | Khóa vị trí bằng code; "every `endState` names every character and prop in frame, each with where, facing which way and what in hand"; mở cảnh bắt đầu từ bảng `scene-staging.json`; "make the two agree" là việc của lead | Hướng dẫn + code | BẬT |
| D3 | `SKILL.md:130`, `:134` (luật 15, 17) | compact/lean: `endState` thành "Held composition", nên viết như trạng thái giữ | Hướng dẫn | BẬT |
| D4 | `SKILL.md:132` (luật 16), `references/performance.md:130-137` | "cameraPosition never names a seat or a person's place"; cảnh có chỗ cố định thì MỌI cut nêu chỗ + bên khung hình + vật neo + "same seats as in the shot before"; "The side is the side for THIS cut's camera: after a reverse angle it is the other way round, so write it again" (`performance.md:135`); cử chỉ có một đích (`:136`) | Hướng dẫn; chỉ cảnh báo seat (C12) | BẬT (chỉ nói bằng lời) |
| D5 | `SKILL.md:136` (luật 18), `performance.md:139-147`, `contract.md:164-173` | Frame cast: ai trong khung phải được liệt kê và gọi tên trong cut đó; người không trong khung chỉ được nêu kèm "off frame" | Gate C13 | BẬT |
| D6 | `performance.md:161-162` | Ranh giới segment trong cảnh là điểm cắt: kết thúc trên hình mà segment sau mở; segment mở cảnh không chép endState trước | Hướng dẫn | luôn |
| D7 | `performance.md:117` | Câu của biên kịch về máy ("The camera shows only X's back") cố định chỗ máy, không xoay người ai | Hướng dẫn | luôn |
| D8 | `contract.md:60`, `:63` | `startState/endState`: "inside one scene segment N+1 opens where N closes"; `blocking`: "who is where, facing what, how far apart (opening moment)" | Định nghĩa trường | luôn |
| D9 | `contract.md:148`, `:175-177`, `:179-209` | Gate composition (chỉ kiểm rỗng); mục Position lock; mục Prompt mode compact/lean (mô tả Opening state, Held composition) | Tài liệu | luôn |
| D10 | Không tìm thấy trong `SKILL.md`, `contract.md`, `performance.md`, `author-brief.template.md` | `positions.mjs` (`positionFacing`) và `background.mjs` (`backgroundCast`) không có mục nào trong tài liệu skill (grep `positions.mjs|position-facing|background.mjs|background-cast` chỉ ra code và `TPL/build-input.mjs`, `TPL/build-full-video-prompts.mjs`; tiếng sử: `HANDOFF-V4-KBHA3.md:35-36,73`) | Mồ côi tài liệu | n/a |

### A3. Công cụ template (`production-template/tools/`)

| # | Vị trí | Luật nói gì | Tác động | Bật? |
| --- | --- | --- | --- | --- |
| T1 | `scene-staging.mjs:23-66` (`loadSceneStaging`) | Bảng vị trí đầu cảnh: `place`, `facing`, `holding` là văn xuôi tự do; chỉ kiểm hình thức, nhân vật thuộc cảnh, trích dẫn nguyên văn. "Code does not read the positions" (`:12`) | Chỉ in cho tác giả (`describeStaging :68`, `_show-full.mjs:44`) | BẬT (`DW/source/scene-staging.json`) |
| T2 | `scene-staging.mjs:85-100` (`stagingChecks`) | Segment mở tại một bảng phải NÊU TAG mọi nhân vật được bảng đặt mà segment gắn; không kiểm hướng | Báo cáo | BẬT |
| T3 | `scene-staging.mjs:104-` (`writePositionLockReport`), gọi ở `TPL/build-full-video-prompts.mjs:151-159` | Ghi `POSITION-LOCK-REPORT.md/.json`: danh sách "author openings replaced" kèm dặn "read it once and make the two agree" | Chỉ báo cáo cho lead; không gate | BẬT |
| T4 | `scene-notes.mjs:1-18`, `:114` (`POSITION` regex), `:147`, `:154` | 6 loại ghi chú (geometry, camera-placement ...); code tự tìm câu máy và câu vị trí của kịch bản; "There is no content gate" | In cho tác giả | BẬT; dishwasher không có ghi chú nào cho EP01-S2 (`DW/source/scene-notes.json` chỉ có EP02-S1, EP09-S2, EP10-S1, EP14-S2, EP15-S3; `SCENE-NOTES-REPORT.md` không có EP01-S2) |
| T5 | `asset-sheets.mjs:243-244`, `:255-271` (`panelBlocks`), `:273-283` (`locationPrompt`); `spec-locations.mjs:14`, `:21`; `check-specs.mjs:66-67` | `LOCATION_LAYOUT[id] = {near, far, left, right, center, zone}` "fixes screen left/right so panels agree"; ảnh LOC là tấm 2x2: ESTABLISHING (đứng ở đầu `near` nhìn về `far`), REVERSE (`:266`: "left and right are swapped"), SIDE 90, INTERACTION ZONE | CHỈ dùng sinh PROMPT ẢNH LOC. Không một chữ nào của layout đi vào prompt video | BẬT (để tạo ảnh) |
| T6 | `_show-full.mjs:40` | Segment mở cảnh/nhảy in "OPENING ... do NOT copy the previous segment's endState"; segment nối tiếp KHÔNG in endState trước | Hướng dẫn tác giả | luôn |
| T7 | `pipeline.mjs:422-441` | Sinh `AUTHOR-BRIEF.md` từ template + `brief-film.md`, đóng dấu hash; `brief --check` trên dishwasher: "BRIEF current (rules fa12a70fd1d2)" | Hướng dẫn | BẬT |

### A4. Brief tác giả sinh ra

Nguồn: `SK/references/author-brief.template.md`. Brief của dishwasher (`DW/planning/AUTHOR-BRIEF.md`) có đủ các mục (đã so khớp, chỉ khác phần thay đường dẫn) tại dòng 62-65; template tại dòng 65-68.

| # | Vị trí (template : brief dishwasher) | Luật nói gì | Tác động | Bật? |
| --- | --- | --- | --- | --- |
| B1 | `:65` : `AUTHOR-BRIEF.md:62` | "write `startState` as that copy and write `blocking` and `action` from it; whatever the previous `endState` does not move, nobody has moved ... every `endState` names EVERY character and prop that stays in frame at the end, each with where, facing which way, and what is in hand". `blocking` = "who is where, facing what ... at the opening moment" | Hướng dẫn | BẬT |
| B2 | `:66` : `:63` | "Where people are, cut by cut": (a) cameraPosition không nêu chỗ ngồi; (b) cảnh chỗ cố định: mỗi cut nêu chỗ + bên khung + vật neo + "same seats as in the shot before", "write the side for that cut's camera"; (c) một đích cho cử chỉ | Hướng dẫn | BẬT |
| B3 | `:67` : `:64` | Frame cast (a)-(d); (d) "With two or more characters in a cut, cameraPosition / composition / action names each by tag with where they are in the frame" | Hướng dẫn + gate C13 | BẬT |
| B4 | `:68` : `:65` | endState ở lean là "Held composition", viết như trạng thái giữ | Hướng dẫn | BẬT |
| B5 | `:72-78` : tương ứng | Ghi chú của lead: camera-placement, DECISION NEEDED | Hướng dẫn | BẬT |
| B6 | `DW/source/brief-film.md:52` = `AUTHOR-BRIEF.md:128` | "Each restaurant is one set: vary the camera position and the named landmark (pass, line, walk-in door, chef's counter, pit window) rather than describing a different room." | Hướng dẫn riêng phim | BẬT |

### A5. Dữ liệu phim dishwasher

| # | Vị trí | Nội dung | Tác động | Bật? |
| --- | --- | --- | --- | --- |
| P1 | `DW/source/scene-staging.json:45-70` (EP01-S2) | origin "ai": Miles "at the pass on the kitchen side, facing the tray"; Dane "at the pass on the kitchen side, one step to the right of @CHAR-MILES, facing @CHAR-MILES" (`:58`); Graham "in the dining room, walking toward the pass"; Hollis ở Table 4 | Bảng neo cho segment mở cảnh E01-05; chỉ văn xuôi, không nói "bên phải của ai" | BẬT |
| P2 | `DW/tools/spec-locations.mjs:8-27` (LOC-VOSS `core`), `:235` (`LOCATION_LAYOUT`) | core: "bright open kitchen ... glass-fronted pass looks onto a sixty-four-seat dining room"; "round tables with white linen and a round Table 4 close to the kitchen glass". Layout: `near` = sàn phòng ăn có Table 4, `far` = dây bếp sau pass kính, `left` = quầy chef dọc pass, `right` = hành lang tới văn phòng riêng | Chỉ vào ảnh LOC (T5); ảnh LOC chỉ định cạnh nhìn từ phòng ăn vào bếp là "establishing" | BẬT |
| P3 | `DW/planning/full-plan/sc-EP01-S2.mjs:2-5` | `e05End..e08End` là hằng chuỗi dùng làm `endState` VÀ `startState` kế tiếp (ví dụ `:51`, `:104`, `:145`) | Là nguồn chữ của `Opening state` / `Held composition` | BẬT |
| P4 | `DW/source/position-lock.json`, `frame-cast.json`, `speech-fusion.json`, `prompt-mode.json`, `prompt-builder.json`, `reference-declaration.json` | Các ghim như bảng đầu mục A | | BẬT |
| P5 | `DW/source/position-facing.json`, `background-cast.json`, `door-rule.json` | Không tồn tại | | TẮT |

---

## B. MÂU THUẪN / LUẬT ĐÁ NHAU

Mức độ: N = nổ ra ngay trong P7; M = có khả năng nổ ở segment khác (đã thấy cùng mẫu chữ); T = mâu thuẫn thiết kế giữa các luật, chưa thấy nổ.

### B1. Hai mô tả "khoảnh khắc mở đầu" đứng cạnh nhau trong cùng prompt: `blocking` và `Opening state` (N)
- Hai bên: `contract.md:63` ("blocking ... (opening moment)") và `compiler.mjs:304` in blocking như câu đầu SCENE STATE; `contract.md:60` + `continuity.mjs:92-114` + `compiler.mjs:310` in startState (= endState trước) làm "Opening state". Cả hai đều tự nhận là lúc mở đầu.
- Ca cụ thể (P7): blocking `PLAN:103` có Graham đã tới và Miles "facing him"; Opening state `PLAN:3,104` có Miles nhìn Dane, Dane nhìn Miles, không có Graham, và đảo "right of" thành "left of" (Dane to the right of Miles ở blocking, Miles to the left of Dane ở Opening). Cut 1 lại bắt đầu bằng "Graham arrives" (`PLAN:115`), tức người này chưa có mặt ở lúc mở đầu, nên blocking (đã có mặt, Miles nhìn Graham) mới là mô tả sai về "lúc mở đầu".
- Vì sao code không bắt: `carryFor` (`continuity.mjs:76-77`) chỉ giữ bản tác giả khi bản tác giả có tag MỚI so với endState trước. Ở E01-07 tác giả làm đúng brief (`author-brief.template.md:65`: viết startState như bản chép), nên không có tag mới và bản chép được áp dụng đầy đủ, người sắp bước vào (Graham) vô hình trong Opening state. Ngược lại nếu tác giả có nêu Graham trong startState thì lock bỏ chép. Hành vi của lock vì thế phụ thuộc việc tác giả có nhắc người mới hay không (bất đối xứng).
- Không gate nào so blocking với startState (`gates.mjs:219`, `:331`, `:710` chỉ kiểm không rỗng). Danh sách "author openings replaced" (24 mục ở `DW/planning/POSITION-LOCK-REPORT.md:62-87`) chỉ là báo cáo cho lead "make the two agree" (`scene-staging.mjs:131` / `continuity.mjs:155`); E01-07 thậm chí không nằm trong danh sách vì mở đầu của tác giả trùng endState trước.
- Chữ `openingIsDuplicate` (`compiler.mjs:42-46`) chỉ bỏ Opening khi giống từng chữ blocking: ở Test 11 chỉ 1/298 prompt được bỏ, nên thực tế 297/298 prompt mang hai mô tả mở đầu viết riêng.
- Hậu quả: khung đầu mơ hồ ai nhìn ai; model có thể bắt đầu với Miles quay sang Dane rồi tự xoay sang Graham (hành động bịa), hoặc bỏ Graham khỏi khung đầu.

### B2. Máy đảo góc ở cut 2 nhưng bên trái/phải và nền không đảo theo (N)
- Hai bên: `PLAN:113` (cut 1, máy phía phòng ăn: Dane "on the right of the frame beside Miles") và `PLAN:127` (cut 2, máy phía bếp: Dane "out of the frame to the right"). Nhìn từ hai phía đối diện của cùng một pass thì phía Dane phải đổi (trái ↔ phải). `performance.md:135` có đúng một câu ("after a reverse angle it is the other way round, so write it again") nhưng chỉ trong luật "scene with fixed places (a car, a table, a bench, a bed)"; không có code/gate kiểm (C13 chỉ đòi tag xuất hiện, `gates.mjs:79-82`).
- Nền: `PLAN:128` và focus `PLAN:137` nói "the glowing dining room ... behind him" cho Miles, trong khi blocking/Held/eyeline đều cho Miles đang đứng phía bếp NHÌN phòng ăn (nhìn Graham). Máy "facing Miles ... at face height" nhìn thấy mặt Miles thì phòng ăn là phía trước mặt anh, tức nằm sau MÁY, không phải sau lưng anh; nền sau lưng anh phải là bếp. Chữ vừa nêu "kitchen side" cho máy, vừa nêu phòng ăn ở sau Miles: ba trường (cameraPosition, composition, focus) khẳng định một hướng, ba trường khác (blocking, Held composition, eyeline) khẳng định hướng ngược lại. Model "làm đúng chữ" ra hình đã mô tả trong ca lỗi.
- Nguồn gốc mẫu chữ: cùng câu "the glowing dining room blurred behind him" được dùng đúng cho Graham đứng phía phòng ăn (`PLAN:154`) và sai cho Miles (`PLAN:21`, `:34`, `:60`, `:128`, `:221`). Đếm sơ bộ trên toàn bộ `DW/planning/full-plan/sc-*.mjs`: 35 dòng nêu "dining room" kèm "behind him/her" trong 40 ký tự; trong 641 cặp cameraPosition/composition quét được, 9 cặp có máy "kitchen" và nền "dining room ... behind him/her" (đếm thô bằng regex, chưa duyệt từng cái). Mẫu này lặp ở E01-05, E01-06, E01-07 và EP04-S1 (`sc-EP04-S1.mjs`, chưa đọc kỹ từng dòng).
- Hậu quả: Miles bị vẽ như đứng ngoài, quay lưng về phía phòng ăn (đúng lỗi báo).

### B3. Luật brief của phim "vary the camera position and the named landmark" đá với luật giữ chỗ (M)
- Hai bên: `DW/source/brief-film.md:52` (= `AUTHOR-BRIEF.md:128`) khuyến khích mỗi cut nêu một landmark khác làm nền; `performance.md:135`/`author-brief.template.md:66` đòi mỗi cut nêu chỗ + bên khung + vật neo + "the same ... as in the shot before". Landmark làm nền là thứ phải suy ra từ hướng nhìn, nhưng brief không nói cách suy (xem C1-C3). Tác giả dùng landmark theo mẫu chữ chứ không theo hình học (B2).

### B4. Cùng một cụm "phía bếp / phía phòng ăn" vừa chỉ chỗ người vừa chỉ chỗ máy (M)
- Hai bên: `performance.md:134` + `gates.mjs:40` (cấm/cảnh báo chỉ với từ về GHẾ: rear/back/front/driver/passenger seat) và các dòng `PLAN:103`, `PLAN:112`, `PLAN:127`, `PLAN:4`. Lý do của luật 16(1) ("a model reads it as where the people sit", `performance.md:134`) cũng đúng với "on the kitchen side of the pass": cùng cụm được dùng cho Miles ("stands on the kitchen side", `PLAN:103`) và cho máy (`PLAN:127`). Regex chỉ bắt ghế, nên cụm khu vực không bị cảnh báo.
- Hậu quả: máy "ở phía bếp" đặt cạnh người "ở phía bếp" khiến model có thể đặt máy cùng chỗ với Miles hoặc sau lưng anh (chưa xác minh bằng render).

### B5. `endState` làm hai việc, và Held composition đá với cut cuối (N)
- Hai bên: `compiler.mjs:359-361` + `gates.mjs:510-511` (Held composition BẮT BUỘC bằng endState) và `author-brief.template.md:65` (endState nêu MỌI nhân vật còn ở trong khung, để làm startState sau); trong khi cut cuối của E01-07 là cận Miles một mình (`PLAN:126-137`). P7 `Held composition` liệt kê Graham, Dane, khay (`PLAN:4`) rồi `FINAL_HOLD_LINES` (`protocol.mjs:225-232`) bảo "Hold final composition naturally".
- `frameCastIssues` không áp lên endState (`gates.mjs:53`, `:47`), nên endState nêu người ngoài khung mà không cần "off frame".
- Hậu quả: giây cuối model có thể rút khung rộng để cho ra "composition" 3 người, hoặc giữ cận Miles và bỏ qua khối mô tả.
- Hệ quả phụ: `endHold.state` vẫn bị gate kiểm (C15) nhưng không bao giờ được in ở lean (`compiler.mjs:360`), tức tác giả viết hai chữ "giữ hình", chỉ một chữ có tác dụng.

### B6. Ba bộ từ vựng "trái/phải" không chung gốc (M, dễ đổi nghĩa)
- (a) "one step to the right of @CHAR-MILES" (`scene-staging.json:58`, `PLAN:11,50,103,144`): quan hệ giữa hai người, KHÔNG nói phải theo ai. (b) "left/right of the frame" ở cut (`PLAN:86,113`): theo máy từng cut (`performance.md:135`, `author-brief.template.md:66`). (c) `positions.mjs:96` cấm bên khung trong `at` ("the frame changes with every shot") nhưng nó TẮT.
- Ở cut 1 (máy phía phòng ăn, Miles quay mặt về máy) phải khung của người xem là bên TRÁI của Miles; nên "Dane to the right of Miles" (a) và "Dane on the right of the frame" (b) chỉ khớp nếu (a) được hiểu theo người xem. `PLAN:3` còn viết ngược "Miles one step to the left of Dane" cho cùng cặp người, tức không có quy ước. Không luật/gate nào định nghĩa.

### B7. Frame cast (d) và (1) đẩy tác giả kể thêm người/chỗ NGOÀI khung, đúng chỗ dễ sai (T)
- `gates.mjs:68-73` coi câu có "out of the frame" là hợp lệ để nêu người ngoài khung; `author-brief.template.md:67` (d) đòi mỗi cut nêu vị trí trong khung của từng người. Kết quả `PLAN:127`: cameraPosition kể Dane "out of the frame to the right" và Graham "out of the frame beyond the pass window". Gate chỉ kiểm có cụm "out of the frame", không kiểm hướng (xem B2). Đếm thô: 70 cameraPosition trong `DW/planning/full-plan/sc-*.mjs` có "out of the frame/off frame to the left|right" (regex, chưa duyệt từng cái); mỗi cái là một khẳng định bên-trái/phải chưa được kiểm.

### B8. Lock chép chữ mà không biết máy: Opening state mô tả cả phòng, cut 1 chỉ là một khung (T)
- `continuity.mjs:10` ("Nothing here compares meaning") + `compiler.mjs:310`. Opening state in cả bố trí của endState trước (vd P7 có "an empty bus tub at his feet", "the glowing dining room beyond the pass", `PLAN:3`) trong khi cut 1 ở phía phòng ăn, nơi bồn bus tub và phòng ăn khác vị trí. Không có luật về quan hệ Opening state ↔ khung cut 1 (xem C7).

### B9. Hai chuỗi liên tục có thể đá nhau nếu bật `positions.mjs` (T, chỉ khi bật)
- `continuity.mjs:92-114` (chuỗi endState→startState) và `positions.mjs:30-56` (chuỗi `positions.end`→`positions.start`) là hai chuỗi song song, mỗi chuỗi tự chép; `positions.mjs:39` chỉ cùng cảnh và `openingOf === null` (không có điều kiện `look` như `lockOpeningOf :52-59`). Kết quả khi bật cả hai: SCENE STATE có blocking + `Positions:` + `Opening state:` (ba mô tả). Dishwasher không bật nên không nổ.

### B10. Layout địa điểm (near/far theo một góc) so với cut đổi góc (T)
- `asset-sheets.mjs:255-271` định `LOCATION_LAYOUT` từ góc "establishing" (đứng sàn phòng ăn nhìn vào bếp: `spec-locations.mjs:235`), kèm panel REVERSE có trái/phải đảo (`:266`). Prompt video không có chữ nào về layout hay panel (`protocol.mjs:220/328` chỉ "preserve ... layout"), cũng không bảo cut nào dùng panel nào. Một cut phía bếp (`PLAN:127`) vì vậy phải tự suy từ ảnh 4 panel. Chưa xác minh bằng render.
- Dữ liệu lệch nhau: LOC core nói "round tables ... round Table 4" (`spec-locations.mjs:23`), kịch bản nói "Table four" (`final script.md`, Scene 2), nhưng plan viết "a long table" cho bàn của Pruitt (`PLAN:128`, `:221`). Không gate nào so danh từ landmark của plan với `anchors`/`core` của LOC. ("long table" trong kịch bản chỉ xuất hiện ở EP04-S1 và cảnh khác, không phải EP01-S2: `grep -n "long table"` ra các dòng 269 và 1227.)

### B11. Hai quy tắc "một cut được xem riêng" và "đoạn kể trong cảnh liên tục" (T)
- `performance.md:132` ("the model renders it from that cut's own text") đòi mỗi cut tự đủ chỗ; `CAMERA_LINES_LEAN` `protocol.mjs:294` nói "each block is a hard cut" nhưng không bảo giữ trục máy/cạnh; `compiler.mjs:330` đã bỏ câu "Hard cut from the previous shot." ở lean. Không có luật nào nối cut với cut về trục (C2). Đây là chỗ trống hơn là mâu thuẫn; ghi ở đây vì hai luật trên chỉ chặn một nửa vấn đề.

### B12. `eyeline` nằm ngoài mọi kiểm tra vị trí (M)
- `gates.mjs:47`, `:53`, `:74`: eyeline không thuộc chữ-hình; chỉ được tính là "picture" cho luật qua vai. Không gate nào so eyeline với facing trong blocking/startState/endState. `PLAN:137` "Miles looks at Graham off frame" đúng với blocking nhưng không khớp Opening (B1), và không khớp nền cut 2 (B2).

---

## C. LUẬT THIẾU (không luật nào bao)

| # | Thiếu gì | Bằng chứng |
| --- | --- | --- |
| C1 | **Mô hình không gian của cảnh**: trục chính, các "trạm" (pass, dây bếp, quầy chef, bàn), mỗi trạm quay mặt về đâu, phía sau lưng mỗi trạm là gì. `scene-staging.json` chỉ là văn xuôi ("Code does not read the positions", `scene-staging.mjs:12`), `scene-notes` loại geometry cũng chỉ là văn xuôi, không có gate nội dung (`scene-notes.mjs:6`), `LOCATION_LAYOUT` chỉ vào ảnh LOC (T5) | A3 T1, T4, T5 |
| C2 | **Luật reverse/đảo góc**: khi máy chuyển sang phía đối diện thì (i) trái/phải của mọi người đảo, (ii) nền sau lưng đổi thành thứ ở phía sau mỗi người, (iii) máy không được ở cùng phía với người nó "facing". Chỉ có một câu ở `performance.md:135`, giới hạn cho "fixed places (a car, a table, a bench, a bed)", không code, không brief riêng | B2 |
| C3 | **Kiểm nền so với hướng nhìn**: không gate nào đọc "behind him/her/them" ở composition/focus và so với facing (hoặc với tâm của khung). `background.mjs` không phải luật này (nó là người phụ) | A1 C19 |
| C4 | **Hướng nhìn theo cut cho từng người**: chỉ có `eyeline` văn xuôi và `positions.mjs` (cấp segment, tắt). Không có trường `facing` mỗi cut | A1 C18 |
| C5 | **Quy ước "trái/phải của ai"** cho chữ quan hệ ("one step to the right of X") và cho phía khung | B6 |
| C6 | **Trục máy giữa các cut** (đường 180 độ, hướng màn hình khi cut nối cut, và khi sang segment mới): lean còn đúng một câu "each block is a hard cut" (`protocol.mjs:294`), `Hard cut from the previous shot.` bị bỏ (`compiler.mjs:330`) | A1 C8, C9 |
| C7 | **Opening state ↔ cut 1** và **Held composition ↔ cut cuối**: không gate nào kiểm số/thứ tự người, hướng nhìn, hay việc người ở ngoài khung | B1, B5 |
| C8 | **Mâu thuẫn blocking ↔ startState**: chỉ là ghi chú tay trong `POSITION-LOCK-REPORT.md` (T3), mà không phải mọi trường hợp lọt vào báo cáo (E01-07 không lọt, B1) | `continuity.mjs:155`, `scene-staging.mjs:131` |
| C9 | **Người bước vào/ra giữa segment** so với Opening state: Opening state không có chỗ cho người vào ở cut 1 (`carryFor` chỉ biết tag có/không có trong startState) | B1 |
| C10 | **Chỉ đúng phía của MÁY** (camera vs người dùng chung từ "side/zone"): `CAMERA_SEAT_RE` chỉ có chữ ghế | B4 |
| C11 | **Chọn panel ảnh LOC theo cut**: prompt không nói cut dùng cảnh nhìn nào của ảnh 2x2 | B10 |
| C12 | **So danh từ landmark của plan với `core`/`anchors` của LOC** ("long table" vs "round tables") | B10 |
| C13 | **Hướng nhìn của người ngoài khung** (phía khung nào họ ở khi người trong khung nhìn họ): `OFF_FRAME_RE` chỉ đòi cụm "off frame", không đòi cạnh, nhưng ca P7 chính là loại lỗi này | B7 |

---

## D. LUẬT ĐÃ TẮT / MỒ CÔI

| Module | Trạng thái | Vì sao có | Nên bật / không nên (chỉ ý kiến dựa trên code đã đọc, chưa render) |
| --- | --- | --- | --- |
| `positions.mjs` (`positionFacing`) | Chỉ `production-kbha-tap3-v4/source/position-facing.json` ghim; `production-template/source/` KHÔNG có file này (liệt kê thư mục: không có `position-facing.json`), dishwasher cũng không. `HANDOFF-V4-KBHA3.md:35`, `:73` ghi "Mẫu `production-template` chưa bật sẵn ... Chủ dự án chưa quyết có bật không". Không có trong SKILL.md/contract.md/performance.md/brief (A2 D10) | Render KB Hà: người đổi chỗ/quay ngược giữa shot | Phủ được "hướng nhìn" nhưng chỉ ở cấp segment (`start/end`), không cấp cut; nên chỉ giải quyết một phần B1/B2; thêm một chuỗi song song nữa với lock (B9) và thêm dòng `Positions:` + `POSITION LOCK:` làm prompt dài hơn (lean cố rút). `positionIssues` cấm "side of the frame" trong `at` (`:96`), có ích cho B6. Cần quyết định của chủ dự án |
| `background.mjs` (`backgroundCast`) | Chỉ KB Hà (`production-kbha-tap3-v4/source/background-cast.json`); dishwasher và template không | Người phụ biến mất/không vẽ ra giữa các shot | KHÔNG liên quan đến lỗi nền của P7 (nó kiểm người phụ, không kiểm "sau lưng là gì"). Tên "background" dễ gây hiểu nhầm. Muốn dùng cho "Table 4 diners/Hollis" ở EP01-S2 thì cần file nguồn có trích dẫn |
| `doors.mjs` (`doorRule`) | Chỉ KB Hà; dishwasher không có `door-rule.json` | Cửa tự mở/đi xuyên cửa | Không liên quan lỗi hiện tại; cửa sổ pass không phải cửa theo regex (`doors.mjs` DOOR regex) |
| `bodystate.mjs` | Không có `body-states.json` ở dishwasher | Vết thương/vết bẩn | Không liên quan |
| `LOCATION_LAYOUT` | Bật nhưng chỉ dùng cho prompt ảnh LOC | Giữ nhất quán 4 panel | Không có đường vào prompt video (B10); có thể là nguồn dữ liệu duy nhất đã có về near/far/left/right để dùng lại nếu có luật mới (chỉ ý kiến) |
| `loi-vi-tri-hanh-dong-o-cut-2026-10-22.md` | Tài liệu lịch sử, "Chưa sửa gì" | Liệt kê 5 nguyên nhân lỗi vị trí/hành động ở chỗ cut (xem dòng 7-11 của file đó): thời lượng quá ngắn; cặp qua vai; máy đặt chỗ có người ngoài shot; hành động lặp ở shot sau; người ngồi xe. KHÔNG có mục nào về "nền sau lưng người ngược hướng nhìn" hay "đảo trái/phải khi reverse" | Xác nhận C2/C3 là lỗ hổng chưa từng được ghi nhận trong tài liệu này |
| `HANDOFF-V4-KBHA3.md:35-36,39,73,100` | Lịch sử: commit `6fec801` (positions), `f79271b` (background), `8c7c463` (sửa positions bằng `names`) | Giải thích vì sao tồn tại | Chủ dự án chưa quyết có bật cho mẫu không (dòng 73) |

---

## E. Những gì chưa xác minh

- Cách Omni Flash thật sự đọc các câu trên (mọi "hậu quả với model" ở B1-B12 là suy luận từ chữ; ca P7 là bằng chứng render duy nhất, do bạn báo).
- Hình học thật của pass (máy nào đứng ở đâu cho cut 2). Mình chỉ so chữ với chữ.
- Hai con số đếm thô (35 dòng "dining room ... behind him/her"; 9 cặp máy-bếp/nền-phòng-ăn; 70 cameraPosition có "out of the frame to the left/right") làm bằng regex trên toàn bộ `sc-*.mjs`, chưa duyệt từng cái; dùng để đo cỡ, không phải danh sách lỗi.
- `sc-EP04-S1.mjs` có hai cặp cùng mẫu máy-bếp/nền-phòng-ăn (regex báo); chưa đọc kỹ để kết luận có sai hay không.
- Chưa chạy lại build để xem `--check` có in WARNING nào cho E01-07 (chỉ đọc code của `cameraSeatWarnings`: cameraPosition của E01-07 không chứa chữ ghế nên không có cảnh báo).

## F. Gợi ý hướng gộp luật (không phải đề xuất sửa code)

1. Một nguồn duy nhất cho mô hình không gian của cảnh (trục, trạm, hướng của từng trạm, thứ ở sau lưng mỗi hướng), có định dạng máy đọc được; `scene-staging`, `LOCATION_LAYOUT` và `positions` hiện là ba bản văn xuôi rời nhau.
2. Gộp `blocking` và `Opening state` thành MỘT mô tả mở đầu (hoặc cho `blocking` chỉ là bối cảnh, không chứa vị trí/hướng); tách `endState` thành "trạng thái giữ của khung cuối" và "trạng thái cảnh cho segment sau".
3. Đặt MỘT quy ước trái/phải (theo máy của từng cut) và bỏ "right of X" kiểu quan hệ không có gốc.
4. Thêm hai kiểm tra tối thiểu nếu có mô hình ở mục 1: bên khung đảo khi máy sang phía đối diện; danh từ "behind him" khớp với thứ ở sau lưng theo hướng nhìn.
5. Sửa tín hiệu brief `brief-film.md:52` ("vary the named landmark") để không xung đột với luật giữ chỗ.
6. Quyết định số phận `positions.mjs`/`background.mjs`: ghi vào skill docs (hiện không có) hoặc coi là nhánh KB Hà.
