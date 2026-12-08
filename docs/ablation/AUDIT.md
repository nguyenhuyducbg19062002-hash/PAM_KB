# Bảng kiểm toán ngữ cảnh agent (bước 1–3 của quy chuẩn)

Ghi lại các quyết định Xóa / Biến thành lint-type-test / Giữ gọn của đợt cắt chữ `02c2a07` (07/12/2026) và đợt rà lại ngày 08/12/2026.
Phần chữ đã cắt chỉ coi là xong khi chấm mù (`README.md`) cho thấy nhóm A không hơn nhóm B từ +2 điểm trở lên.

| File / mục | Hành động | Lý do |
|---|---|---|
| `author-brief.template.md` — "Who is in the picture" (frame cast, OTS, everyone in room, scene-presence, prop-persistence) | BIẾN THÀNH LINT-TYPE-TEST | Đã có gate `--check` (`frame-cast`, `cast-continuity`, `scene-presence`, `prop-persistence`); brief chỉ còn 1 dòng liệt kê các bất biến này |
| `author-brief.template.md` — "Where people are" (continuity, self-contained cuts, held image) | GIỮ THẬT GỌN | Gộp thành 2 gạch đầu dòng; phần vị trí do `space.mjs` tính |
| `author-brief.template.md` — "Sides, behind and reverse" | GIỮ THẬT GỌN — **khôi phục 08/12** | Luật đạo diễn mà gate không tự nói ra được (phía máy, sau lưng, đi qua vật ngăn đổi trái/phải). Cắt đi làm `--selftest` của engine hỏng (engine bắt brief phải có luật này). Thêm câu "cặp qua vai dùng hai vai ngược nhau" (luật engine đã dùng trong lời FIX) |
| `performance.md` — đoạn lặp quy tắc vị trí / trái-phải | XÓA LUÔN | Trùng `space.mjs` và `contract.md` |
| `set-dressing.md` — vị trí đồ vật theo trái/phải khung | BIẾN THÀNH LINT-TYPE-TEST | Gate mới trong `space.mjs`: đồ vật ghi sai phía khung (G6), đạo cụ được liệt kê nhưng ở ngoài khung (G7), `decor` ghi trái/phải (D-3b) |
| Chữ ghi hướng mặt sai so với dàn cảnh | BIẾN THÀNH LINT-TYPE-TEST | Trước chỉ cảnh báo, nay chặn hẳn; vẫn cho qua nếu cut ghi rõ có quay người (test E2) |
| Trục 180° cho cặp không có câu eyeline | BIẾN THÀNH LINT-TYPE-TEST — **thu hẹp 08/12** | Bản `02c2a07` xét cả khi cut chỉ có MỘT người của cặp. Việc đó chặn 4 cut của plan mẫu và để lọt tag `@CHAR-…` chưa khai vào prompt (`reference-tags`). Nay chỉ xét khi CẢ HAI người cùng có trong cut, tức đúng trường hợp hai người đổi bên trong khung (test AX7). Cận mặt một người do đạo diễn chọn |
| Plan mẫu `sc-EP01-S3.mjs` E01-20#2 (qua vai phải Liam → qua vai phải Clara) | SỬA DỮ LIỆU MẪU | Vượt trục thật; sửa thành vai trái, như patch trục 180° ngày 04/12 đã làm với S1 |
| Quy định "mọi sửa engine phải có patch" | BIẾN THÀNH LINT-TYPE-TEST | R-DEV-9 + `docs/patches/make-engine-patch.mjs`. Trước đó 28/42 file vá không có trong `.patch` nào |
| Quy định "PAM chạy song song Script-Studio-2" | BIẾN THÀNH LINT-TYPE-TEST | R-DEV-10 |

## Rà phim test the-spare-key (08/12/2026, 9 video render)

| Lỗi trong video | Hành động | Lý do / chốt chặn |
|---|---|---|
| 005: cảnh rộng hai phụ nữ, Helen bị vẽ mặc đồ y tế của Grace | BIẾN THÀNH CODE | Chỉ cận một người mới nhắc ai mặc gì. Nay cut trung/rộng có ≥ 2 người cùng giới in dòng `Clothes in this shot` (`declared.mjs castLine`, test B6) |
| 003: cùng góc qua vai Grace như 001 nhưng vai bị vẽ sang trái | BIẾN THÀNH CODE | Phía của vai chỉ có ở dòng camera; nay dòng `Foreground figure` ghi mép khung (`planner.mjs otsForegroundLine`, test B7) |
| 010→011: Daniel và Grace đổi bên | BIẾN THÀNH CODE | Hai người cùng "bên trái" chỉ phân biệt gần/xa; nay ghi thêm thứ tự trái-phải (`space.mjs cutPeopleText`, test SO6) + gate chặn đổi bên ở chỗ nối hai segment (`sceneAxisIssues`, test SO1–SO5) |
| Claude đổi `"by Friday"` → `‘by Friday’` trong bản sao | BIẾN THÀNH CODE | Khóa thoại (R-DIR-8): đổi chữ là chặn; riêng kiểu ngoặc coi là như nhau vì prompt bao câu thoại bằng `"…"` |
| 009: Helen nằm trên giường bệnh mang giày thể thao trắng của Grace | BIẾN THÀNH CODE | Bộ đồ bệnh viện không nói gì về chân (ảnh tham chiếu chân trần), đôi giày duy nhất trong prompt là của Grace. Gate SPECS (`check-specs.mjs`, ghim `source/footwear.json`): mỗi trang phục phải ghi giày dép hoặc "barefoot"; dòng `Clothes in this shot` ghi thêm giày dép, bộ đồ riêng không mượn giày bộ thường (test B8) |

## Rà phim test the-recipe-box (08/12/2026, 10 video render + nghe thoại)

| Lỗi trong video | Hành động | Lý do / chốt chặn |
|---|---|---|
| 004: video tự bịa câu điện thoại ("Rosa, please… Something's wrong with mom") | BIẾN THÀNH CODE | Claude khai câu "Girls. Come home…" là `indistinct`; prompt đòi giọng nghe rõ mà không có chữ → model tự nói. Ghim `source/scripted-voices.json`: câu kịch bản có chữ của nhân vật phải là `clear` (`offscreen-audio.mjs`; thử trên phim: bắt đúng beat 15) |
| 002, 003: thêm một người lạ quay lưng ở mép trái | BIẾN THÀNH CODE | Câu phủ định "(never the left)" gợi ra cái nó cấm. Nay tả phía kia là phòng trống (`otsForegroundLine`, test B7b); bỏ "also when someone comes into the frame" khỏi dòng trang phục |
| 005: hai Marta (lưng ở tiền cảnh + mặt trên giường) | BIẾN THÀNH CODE | Cut trước thấy Marta một phần (partial), cut này thấy cả người: in "One person, once…" (`declared.mjs onceLine`, test B9) |
| 007–009: hai chị em đổi chỗ, ngồi hai bên giường | BIẾN THÀNH CODE | (a) người di chuyển mà chữ tác giả giữ yên ("sitting down") bị bỏ khỏi dòng vị trí → nay đặt ở chỗ cuối cut; (b) có ≥ 2 người thì ai cũng được ghi phía khung, kể cả khi tác giả đã ghi (`space.mjs cutPeopleText`, test SO7) |
| 006, 010: "Who moves" in mã `FRONT-DOOR`, `NIGHTSTAND-SIDE` | BIẾN THÀNH CODE | Mã chỗ trong không gian in thành chữ ("the front door") (`stagingchecks.mjs travelLines`); người đang đi không bị in hướng đứng cố định |
| 010: câu cuối "…won't make itself" bị cắt khi hết clip | CHƯA SỬA | Model nói chậm hơn engine tính; báo cáo thoại không bắt được câu này — cần đo thêm nhịp nói thật |
| Prompt giao dài 9.300–17.000 ký tự (cả hai phim test), Seedance chỉ chạy tối đa 5.000 và bỏ chi tiết của prompt dài | BIẾN THÀNH CODE | Chép bộ rút gọn của Script-Studio-2 (`declared.mjs slimPrompt / compressLevel`, giữ nguyên chữ thoại, mốc giây, ai có mặt) + mức 9 riêng cho dòng PAM (`compactPamLines`, test B10) + gate `prompt-budget` (ghim `source/prompt-budget.json`, 5.000). Thử: còn 4.600–7.000 → gate bắt Claude viết plan ngắn lại; brief thêm con số cho composition / action / reaction |

## Rà phim test the-last-ferry lần 2 (08/12/2026, 17 video, prompt ≤ 5.000) — đợt 2

| Lỗi trong video | Hành động | Lý do / chốt chặn |
|---|---|---|
| 003, 010, 015, 016: lẫn mặt / tóc / áo, nhân đôi ở segment 3–4 người (5/6 lỗi nặng) | BIẾN THÀNH LINT-TYPE-TEST | Gate `prompt-budget`: tối đa 3 người / segment (giữ đủ người nói), 2 mặt / cut trung-cận (`castlimit.mjs`, ghim `prompt-budget.json`, test C1). Số liệu Script-Studio-2: ≥ 3 người hỏng 13/31, 1–2 người 5/90. Brief chỉ thêm 1 câu |
| 004: FERRY WORKER (O.S.) bị lộ mặt rồi thay chỗ Noah | BIẾN THÀNH LINT-TYPE-TEST | Gate `heard-only` (ghim `heard-only.json`, test C2) |
| 005: cảnh đêm thành ngày ở cut rộng (cả 2 lần) | BIẾN THÀNH CODE | Giờ in ngay dòng cỡ cảnh của cut trung/rộng (`compiler.mjs timeOfDayPhrase`, ghim `time-of-day.json`, test C3) |
| 016: Hannah mang tóc của June (cả 2 lần) | BIẾN THÀNH CODE | Tóc ngắn gọn trong `Clothes in this shot` và trong `Subject` rút gọn (`declared.mjs hairCore`, test C4) |
| 003, 013: mất câu thoại | CHƯA SỬA — có số liệu | `docs/qa/speech-timing.py` trên 92 câu của 3 phim: mất câu không do thiếu giờ (đủ giờ mất 9/50, thiếu giờ 5/42); render lại clip |
| recipe-box 010 "…won't make itself" bị cắt | KHÔNG CẦN SỬA | Đo bằng mốc từng từ: câu nói đủ, kết thúc 0,5 s trước cuối cut. Câu bị cắt thật là recipe-box 001 (1/92), `SpeechFit` đã báo END |
