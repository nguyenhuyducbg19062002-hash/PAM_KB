# Kế hoạch nâng cấp: bối cảnh · diễn xuất theo tính cách · vị trí nhân vật — 02/12/2026

Nguồn yêu cầu: user (bối cảnh sơ sài; vị trí nhân vật chạy loạn) + feedback sếp mục 3 (chỉ đạo diễn xuất phải đúng tính cách từng nhân vật, không áp chung).
Engine đang chạy: `C:\Users\admin\Desktop\New folder\Omni-Flash-Pipeline-15s` (= `engines/omni-flash-b`, giống hệt).

## Chẩn đoán (có số liệu)

| Vấn đề | Bằng chứng | Nguyên nhân |
|---|---|---|
| Bối cảnh sơ sài | `Desktop\Dũng IDEA 22\Tham chiếu\LOC-1.jpg`: phòng trống, tường trơn, vài món đồ lớn | Mẫu `spec-locations.mjs` dặn "Realism is not dirt, age or clutter", mặc định `finish B` (gọn), `decor` 1 câu, `objects` chỉ là đồ để diễn → thiếu các lớp đồ trang trí; trang trí theo sự kiện (hoa cưới…) bị loại khỏi ảnh tham chiếu |
| Diễn xuất na ná nhau | *Table One*: Daniel (chính diện) "cold 67 · hard 56 · contempt 28", Richard (phản diện) "hard 123 · cold 28 · contempt 11" | (1) **Mọi dự án thật (ide-28 → 32) có 0 dòng `Pressure/Countered/Falls/Returns/Breaks when/Mask`** trong `characters.md`: Cầu nối và Nhập bộ biên kịch chỉ ghi `Voice` (cao độ/tốc độ) → planner không có tính cách để phân biệt, dù file nhân vật của Writer có rất kỹ ("Under pressure", "When blocked", "With X"). (2) Luật chung áp cho mọi người: `director-craft.md` §5 (bản vá 25/11 của app) "người có quyền ít cử động, không nhìn đi trước"; ví dụ mẫu trong `performance.md` bị chép lại |
| Vị trí chạy loạn | *Table One*: 158/298 cut nhiều người (53%) không ghi đủ trái/phải khung cho từng người; seg 002 cut 2: máy "nhìn Margaret, tường kính phía sau" nhưng theo sơ đồ bà đang quay lưng về máy, còn chữ tả mặt bà | Engine đã tính đủ hình học (`space.mjs` `frameOf`: bên khung, quay mặt/quay lưng, nền) nhưng **chỉ dùng để kiểm chữ của tác giả**, không in vị trí người vào prompt (chỉ in đồ vật — `cutItemsText`); chữ tác giả thiếu thì model tự chọn |

## Danh sách việc

### A. Diễn xuất đúng tính cách
- [x] A1 `BridgeService` (Cầu nối Writer → Omni): ghi thêm `Pressure / Countered / Falls / Returns / Breaks when / Mask` cho từng nhân vật, chắt từ file nhân vật của Writer + kịch bản; riêng từng người, không hai người trùng cách phản ứng; thói quen cơ thể riêng và điều nhân vật KHÔNG BAO GIỜ làm.
- [x] A2 `KbImportService` (Nhập bộ biên kịch): cùng các nhãn đó.
- [x] A3 `RulesStore.CRAFT` (mọi bước viết): mục 7 "Diễn theo tính cách" — chỉ dẫn diễn trong ngoặc của kịch bản và phản ứng trong prompt lấy từ hồ sơ người đó; cấm bảng biểu cảm chung cho cả dàn.
- [x] A4 Engine `director-craft.md` §5 viết lại: bỏ câu áp chung, thêm "đọc behaviour của người này trước, mỗi người một cách thể hiện quyền lực/đau/giận"; chính diện ≠ phản diện.
- [x] A5 Engine `run-pipeline.mjs` (chữ giao việc STAGING / PLANS): nhắc đọc `behavior` của từng nhân vật.

### B. Bối cảnh đầy đặn
- [x] B1 Engine `references/set-dressing.md` (mới): bày bối cảnh theo lớp (tường · bề mặt · sàn · trần/đèn · vải · cảnh ngoài cửa · đồ nói lên chủ nhân/thời đại/giàu nghèo), tiền cảnh – chiều sâu, "gọn ≠ trống"; trạng thái sự kiện chiếm phần lớn các cảnh (cưới, tiệc, tang) thì vẽ luôn vào ảnh; giữ luật cũ (không người, không chữ, đồ cố định một chỗ).
- [x] B2 Engine `production-template/tools/spec-locations.mjs` (chú thích mẫu) + `run-pipeline.mjs` (chữ giao việc SPECS): trỏ tới set-dressing.md.
- [x] B3 `RulesStore.CRAFT_OMNI`: nhắc bối cảnh đầy đặn.

### C. Vị trí nhân vật
- [x] C1 Engine `space.mjs`: hàm `cutPeopleText` — từ sơ đồ + máy của cut, in cho mỗi người trong khung: bên trái/giữa/phải khung, quay mặt/quay lưng/nghiêng, đứng ở đâu; người ngoài khung không in.
- [x] C2 Engine `build-full-video-prompts.mjs`: nối câu đó vào Composition của mọi cut có máy của sơ đồ; bật bằng ghim `source/frame-people.json` (có trong `production-template` → chỉ phim mới; phim cũ dựng lại y như trước).
- [x] C3 Cảnh báo (không chặn) khi người có phản ứng diễn (`performance`) mà theo sơ đồ quay lưng về máy.
- [x] C4 `space-test.mjs`: test cho C1.

### D. Báo cáo kiểm (chỉ báo, không chặn) — ghi khi giao file
- [x] D1 `KIEM-TRA-DIEN-XUAT.md`: từ biểu cảm theo từng nhân vật, cặp nhân vật diễn na ná (độ trùng), chỗ trái hồ sơ (hồ sơ "không quát" mà prompt "shout").
- [x] D2 `KIEM-TRA-VI-TRI.md`: cut nhiều người thiếu bên khung, người có diễn mà quay lưng.
- [x] D3 `KIEM-TRA-BOI-CANH.md`: bối cảnh có phần đồ trang trí mỏng (đếm món trong STABLE DRESSING + dấu vết sử dụng của prompt ảnh tham chiếu).

### E. Đóng gói
- [x] E1 Patch engine `docs/patches/engine-boi-canh-dien-xuat-vi-tri-2026-12-02.patch` + bản gốc + hash vào `engines/PATCH-DAO-DIEN.sha256`; đồng bộ engine Desktop.
- [x] E2 `--selftest` engine, `space-test`, `mvn package` (test R-DEV-1…).
- [x] E3 Thử không tốn tiền: dựng lại prompt *Table One* có bật ghim C2 → đếm lại cut thiếu bên khung (trước 158/298).
- [x] E4 Commit (không đồng tác giả Claude), cập nhật bản cài `D:\Dev\app test\Script-Studio-2` khi không dự án nào đang chạy.

## Không làm
- Không bảng/chỉ tiêu góc máy, không quota biểu cảm (user đã cấm kiểu này 25/11).
- Không đổi luật gate gốc của engine; phần code engine chỉ thêm chữ vị trí (có ghim) và cảnh báo.

## Kết quả (02/12/2026)

- Engine: `space-test` 152/152 (8 test mới H1–H4), `--selftest` PASSED; app: 66/66 test (R-DEV-1 theo hash mới trong `engines/PATCH-DAO-DIEN.sha256`).
- Thử không tốn tiền trên *Table One* (dựng lại prompt từ plan cũ, bản sao trong scratchpad):
  - Không ghim `frame-people.json`: prompt giống hệt bản cũ (phim cũ không đổi).
  - Có ghim: 210/210 segment qua mọi gate; 244 cut có dòng "positions in this shot"; cut nhiều người thiếu bên khung 158 → 92 (số còn lại chủ yếu là người được ghi "ngoài khung"). Ví dụ seg 002 cut 2: Margaret trước bị tả như quay lưng về máy, giờ ghi "in profile, facing frame right" + Celeste "on the right of the frame".
  - Báo cáo trên *Table One* (bản cũ): 3 cặp diễn na ná (Richard↔Sloane 88%, Celeste↔Sloane 87%, Troy↔Bitsy 86%), Daniel ("không bao giờ lớn tiếng") bị ghi "shout" ở segment 127, 4/14 nhân vật thiếu hồ sơ diễn, 24/35 bối cảnh dưới 15 món.
- Đã đồng bộ engine Desktop + bản cài `D:\Dev\app test\Script-Studio-2` (engine + jar; jar cũ `.bak-20261202`), app đã mở lại.
- Chưa làm: chạy 1 phim mới thật để xem ảnh bối cảnh / video (cần bên video render).
