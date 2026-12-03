# Lỗi video KB test2 "The Trophy with No Name" và kế hoạch sửa tool (03/12/2026)

32 video (`C:\Users\admin\Desktop\KB test2\phim`). Mỗi cảnh được đối chiếu với prompt của nó (FINAL_VIDEO_PROMPTS.txt) và 13 ảnh tham chiếu. Bạn báo cảnh 4–7, phần còn lại do soát thêm.

## 1. Danh sách lỗi theo nguyên nhân

| # | Nhóm lỗi | Cảnh gặp | Ví dụ | Nguyên nhân gốc (đã đọc code / dữ liệu) |
|---|---|---|---|---|
| 1 | **Tráo mặt Walter ↔ "Đám đông"** | 4, 12, 16, 17, 19, 22, 25 | Walter thành người đàn ông da trắng mặc đồ Walter; cảnh 16 người xách xô bóng là "Đám đông" | Cầu nối tạo `CHAR-CROWD` = **một** người đàn ông 35 tuổi mũ xám, áo xám (gần giống Walter: mũ navy, áo khoác xám). Cảnh nào nạp ảnh này là mặt Walter bị thay |
| 2 | **Nhóm người thành bản sao một người** | 11, 21, 24 | Khán đài toàn người mũ xám hoodie xám; 2 Lorraine | "Đám đông" (20 người) và "Ban phụ huynh" (6 người) mỗi nhóm có ảnh của một người |
| 3 | **Người không có ảnh bị nhân bản người chính** | 5, 8, 28, 30, 31 | 2 Walter (cảnh 5); người polo đỏ thành Brad (31); "hai đứa trẻ", "cả đội" thành nhiều Danny | Cầu nối **bỏ sót** "Trợ lý của Brad" (không lời, xuất hiện cảnh 2→9, cầm đồ, trao đồ), nên trợ lý không có ảnh. Người phụ mặc màu đặc trưng của người chính |
| 4 | **Nhiều ảnh người trong một cảnh → mất mặt** | 4, 11, 14, 15 | Lorraine thành người da trắng (11, 15); Danny mang mặt Kevin (14) | 6–7 ảnh người/cảnh; hai cậu bé cùng cảnh. Bỏ nhóm (#1, #2) giảm 1–2 ảnh mỗi cảnh |
| 5 | **Đồ vật không có ảnh tham chiếu đổi hình** | 6, 17, 18, 20, 22, 24, 27, 32 | Hộp bánh nắp vuông thân tròn; xô bóng kim loại → nhựa đen → nhựa trắng (chứa gậy); 2 micro; máy quay đổi kiểu; chân micro bàn ↔ sàn | `props.curated.json` chỉ lấy cúp và sổ. Hộp bánh chỉ có trong ảnh Lorraine; xô bóng, mặt nạ, micro, máy quay không có ảnh |
| 6 | **Động tác phi lý của đồ vật** | 7, 15 | Nắp hộp thiếc xoay như có ren | **Bước viết kịch bản** ghi "Lorraine screws the lid back on", characters.md "vặn chặt nắp" → plan viết "twisted / screwed shut" |
| 7 | **Đồ có ảnh nhưng không gắn vào cảnh** | 9, 24, 28 | 2 chiếc cúp trong cốp xe / trên bàn; cúp biến mất | Prompt nhắc chiếc cúp nhưng `REFERENCE BINDING` không có PROP-2 |
| 8 | **Một đồ ở hai chỗ cùng lúc** | 21, 23, 24, 30 | Cúp lơ lửng giữa không trung, rồi thành 2 cúp | Bảng vị trí ghi "on the table, in the dugout bench"; đồ đặt trên bàn không có trong sơ đồ không gian bị in "on the ground" |
| 9 | **Chữ đổi nhưng không ghi lại** | 31 | Biển về lại "COACH BRAD KELLER" sau khi đã dán băng "COACH WALTER BROOKS" | Plan viết "the taped plaque" trống chữ |
| 10 | **Video dài hơn timeline → model bịa thêm** | 3, 8, 9, 24 (mọi cảnh 11–14 s) | Rosa thứ hai (8); Brad bắt tay Danny không có trong kịch bản (24) | Tool render (Vidora, omi-1.2) chỉ tạo **4/6/8/10/15 s**: cảnh 11 s ra video 15 s, 4 s cuối model tự bịa |
| 11 | **Hướng mặt trái với composition** | 12, 14, 16, 19, 23, 29 | "facing the lens" và "back to the camera for the whole shot" trong cùng một shot | Bảng vị trí (space.mjs, từ sơ đồ) và composition (Claude viết) không khớp nhau |
| 12 | **Người "ngoài khung" vẫn hiện ra** | 13, 16, 18, 21, 22, 24 | Walter ngồi ở bàn trao cúp khi lẽ ra ở khán đài | Ảnh người đó vẫn nạp vào cảnh; cử chỉ hoặc ánh nhìn của người khác chĩa về phía họ |
| 13 | **Quá nhiều việc nhỏ trong một shot ngắn** | 21, 28, 31, 32 | Ba phụ huynh làm 3 việc trong 2,5 s; cầm sổ + micro + xem đồng hồ | Luật "1 việc lớn/cut" có sẵn nhưng không nói về số tay |
| 14 | **Cận cảnh không ghi nền** | 24, 25, 32 | Nền đổi từ trời chiều sang đêm trong một khung giữ | Camera position không ghi khán đài / sân / tường phía sau |
| 15 | Ánh sáng nhảy, chữ nhòe ở xa, cái cây dị hình (cảnh 4) | 4, 13, 15, 16, 21 | | Giới hạn của model; prompt đúng |

## 2. Đã sửa (03/12)

| Sửa | Ở đâu | Chặn lỗi số |
|---|---|---|
| **Luật viết CRAFT mục 13**:<br>(a) đồ vật làm đúng cơ chế thật (hộp thiếc nắp ấn không vặn);<br>(b) đồ được mở / trao / mang ở từ 2 cảnh trở lên có MỘT mô tả cố định (hình, màu, cỡ, cách mở);<br>(c) người không lời xuất hiện nhiều cảnh hoặc trao đồ là một cá nhân có ngoại hình riêng, không mặc màu đặc trưng của người chính; nhóm người tả như nhóm, không bao giờ là một người đại diện;<br>(d) mỗi tay một việc;<br>(e) chữ đổi thì ghi chữ mới | `RulesStore.CRAFT`, nạp vào mọi bước viết (Writer) và bước Omni | 3, 5, 6, 9, 13 |
| **Cầu nối, luật**: người không lời mà xuất hiện từ 2 cảnh trở lên hoặc trao đồ thì PHẢI là nhân vật (CHAR-ASSISTANT); nhóm (đám đông, ban, đội, phụ huynh) không bao giờ là nhân vật | `BridgeService` | 1, 2, 3 |
| **Cầu nối, code `CastGroups`**: tự bỏ khối nhân vật mang tên nhóm (crowd, board, parents, team, players…) khi nhóm đó không có thoại, ghi log. Lượt sửa tạo hình sau đó cũng không đưa nhóm trở lại | `CastGroups.java` + `CastGroupsTest` (4 test) | 1, 2, 4 |
| **Engine, SPECS**: đồ được mở / trao / mang ở từ 2 cảnh trở lên là PROP, kể cả khi luôn nằm trong tay một người; spec ghi cách mở / đóng thật | `run-pipeline.mjs` | 5, 6 |
| **Engine, PLANS** (5 luật):<br>• động tác đúng cơ chế và mỗi tay một việc;<br>• nhắc đồ có PROP thì gắn PROP, và một đồ chỉ ở một chỗ;<br>• chữ đổi thì ghi chữ MỚI bằng chữ IN HOA;<br>• người phụ không mặc màu của người chính, và người ngoài khung không làm đích cho cử chỉ / ánh nhìn;<br>• composition không trái hướng mặt, và cận cảnh ghi nền | `run-pipeline.mjs` | 6, 7, 8, 9, 11, 12, 13, 14 |
| **Engine, final hold**: thêm câu "khung giữ kéo đến hết video dù video dài hơn timeline, không thêm shot" | `protocol.mjs` FINAL_HOLD_LINES | 10 (một phần) |

## 3. Không làm hỏng chỗ khác (đã soát)

| Chỗ | Cách giữ |
|---|---|
| Nhóm có thoại (CROWD: "Boo!") | `CastGroups` giữ nhóm nào trùng tên hoặc bí danh với người nói, vì Omni cần ánh xạ người nói |
| Người đơn lẻ tên nghề (UMPIRE, ASSISTANT) | Chỉ danh từ chỉ nhóm mới bị bỏ; test kiểm UMPIRE, BRAD'S ASSISTANT, DANNY KELLER đều giữ |
| File đúng xuống dòng CRLF / LF | Giữ nguyên kiểu xuống dòng của file (có test) |
| Nhập kịch bản Word (KB import) | Đi qua cùng hàm `bridge()` nên cũng được lọc nhóm; thoại không đổi |
| Kiểm toàn vẹn engine (R-DEV-1) | Cập nhật mã băm 2 file đã sửa trong `PATCH-DAO-DIEN.sha256` |
| "Requested duration" | **Không đổi**: 6 chỗ đối chiếu con số này (gate, smoke test, Excel, SpeechFit…). Chỉ thêm 1 câu cố định vào final hold; gate dùng chung hằng số nên vẫn khớp |
| Test | App 74/74 (4 test mới); engine space-test 170, omni-smoke 538, ots-prop 26, selftest PASSED |

## 3b. Thời lượng 4/6/8/10/15 s (lỗi 10): đã chặn hẳn khi chạy full từ ý tưởng (theo yêu cầu 03/12)

- **Chạy full từ ý tưởng (mode FULL)**:
  - App ghim thêm `"renderSeconds": [4, 6, 8, 10, 15]` vào `source/segment-length.json`. Các mức lớn hơn độ dài đã chọn thì bỏ.
  - Engine kéo dài **khung giữ cuối** để mỗi segment dài đúng một mức Vidora tạo được: nội dung 11 s + giữ 4 s = 15 s; 7 s + 1 = 8 s. Hàm `protocol.endHoldFor` làm việc này, planner gieo và `build-input` kiểm.
  - Nội dung, cut, beat và cách gom segment không đổi. Video không còn phần thừa để model bịa cảnh.
  - Chỉ khi có ghim này thì trần khung giữ mới tăng (1,5 s → 6 s; tỷ lệ 0,4 → 0,9).
- **Kịch bản có sẵn (mode SCRIPT)**: giữ ghim mặc định 15 s của template như cũ. Đổi mode về SCRIPT thì app trả lại đúng ghim template.
- Chỉ ghim được trước khi viết plan, như luật cũ. Phim đã có plan thì không bị đụng.
- Test:
  - engine `segment-length-test` 58/58, trong đó 11 kiểm mới (R): mọi segment dài đúng một mức; nội dung, cut, beat y hệt bản ghim thường; không gate nào hỏng thêm;
  - app `SegmentLengthTest` thêm 1 test cho FULL và SCRIPT.
- Lưu ý: chọn 11–14 s mỗi prompt thì segment nội dung ≥ 10 s không có mức nào ≤ trần để làm tròn, nên vẫn bị render 15 s. Nên giữ mặc định 15 s. Chế độ 10 s không có ghim nên chạy như cũ.

## 4. Chưa sửa (ghi lại để quyết)
- **"on the ground" cho đồ đặt trên bàn không có trong sơ đồ (lỗi 8)**: nằm ở `space.mjs` `locateItem`. Mới chặn bằng luật PLANS (đồ chỉ ở một chỗ); sửa code thì đụng tới 170 kiểm của space-test.
- **Giới hạn số ảnh người mỗi cảnh (lỗi 4)**: hiện tối đa 7 ảnh (sếp đã thử). Bỏ ảnh nhóm đã giảm 1–2 ảnh mỗi cảnh.
- Ánh sáng nhảy, chữ nhòe ở xa, cây dị hình: giới hạn của model.
- Hiệu lực: chỉ áp dụng cho **lần chạy mới** (Writer, Cầu nối, Omni). Video và prompt của KB test2 đã làm thì không đổi.

## 5. Ảnh bối cảnh tone ấm, nhiều đồ; nơi đông người (góp ý 03/12)

| Việc | Làm hay không | Ở đâu |
|---|---|---|
| Tone ấm mặc định (nắng chiều, đèn vàng, gỗ, vải). Không phủ lọc cam; chỉ giữ lạnh khi kịch bản nói rõ (bệnh viện, nhà xác, đồn cảnh sát, đêm mưa) | **Làm** | `asset-sheets.mjs` `WARM_LOCATION` (prompt ảnh LOC); `run-pipeline.mjs` SPECS: spec `light` chọn ấm khi kịch bản im lặng |
| Bày kín đồ: tường, kệ, bề mặt, góc, mép sàn đều có đồ; chỉ chừa lối đi và chỗ người đứng | **Làm** | `asset-sheets.mjs` `DRESSED_LOCATION` |
| Nơi đông người, xe cộ: ảnh LOC có đồ cố định (xe đỗ dọc lề, mặt tiền, quầy, đèn đường), **không** có người và xe đang chạy | **Làm** | `DRESSED_LOCATION` + SPECS |
| Người nền và xe qua lại vào video bằng `source/background-cast.json` (cơ chế có sẵn của engine: dòng Background trong prompt + gate buộc mọi cut rộng / trung thấy họ) | **Làm**. Cần đi cùng lần bỏ ảnh nhóm (CastGroups), không thì khán đài và phố trống người | `run-pipeline.mjs` STAGING bước 2e |
| Code đếm số đồ tối thiểu trong spec | **Không làm**: dễ chặn pipeline vô cớ, lệnh tạo ảnh đã đủ rõ | — |

Đã kiểm trên bản sao phim KB test2:
- Prompt của 2 ảnh LOC có đủ 2 dòng mới.
- Thêm một nhóm "người nền" thì prompt in dòng Background, và gate chặn các shot rộng chưa đưa nhóm vào. Phim mới ghi nhóm trước khi viết plan nên plan sẽ có nhóm.
- Engine đạt 25/26 bộ test. `author-brief-test` lỗi sẵn từ trước, bản chưa sửa cũng lỗi y hệt. Selftest PASSED; app 75/75.

Chỉ áp dụng cho ảnh bối cảnh và phim **mới**.
