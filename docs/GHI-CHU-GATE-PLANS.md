# 06 — Ghi chú gate khi viết plan (STAGING / TIMING / PLANS) — CHƯA DUYỆT

> Nguồn: 14 file auto-memory mà các worker Claude tự ghi khi chạy phim `the-last-card-in-mayfair` (20–21/11/2026), trong
> `~/.claude/projects/D--Dev-app-test-…-engines-omni-flash-b/memory/`. Ngày 21/11/2026 đã tắt auto-memory trong app
> (`ClaudeCli`: `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`) và xóa các file đó; phần còn dùng được chép vào đây, bỏ chi tiết riêng của phim.
> Tài liệu này **chưa được nạp vào prompt nào**. Muốn dùng (để worker bớt vòng sửa–kiểm) thì người phụ trách duyệt trước.
> Không có mục nào nới hay lách bộ quy chuẩn nội dung (`rules.json`) hay gate của engine.

## A. Lỗi của engine cần báo sếp (không phải mẹo viết)

| # | Hiện tượng | Gate / file | Hệ quả |
|---|---|---|---|
| A1 | Chữ vị trí máy do **engine tự sinh** từ spatial model (vd "the glass display case…", "the inner door to the committee room") bị gate `identity-profile-leak` bắt khi trùng cụm chữ trong `profile.role` của nhân vật có mặt. Tác giả không sửa được chữ đó. | `identity-profile-leak`, spatial model | Mọi cut dùng set-up đó đều trượt; worker phải đổi góc máy (close + `cameraPosition` văn xuôi, hoặc `view` gần mốc khác) chỉ để né gate |
| A2 | `prop-persistence.json` ghim một prop cho cảnh mà beat không gọi prop đó bằng alias trong `props.curated.json` → ghi prop thì trượt `reference-manifest`, không ghi thì trượt `performance`. **Không plan nào qua được.** | `prop-persistence`, `reference-manifest` | Phải sửa dữ liệu nguồn (bỏ cảnh khỏi prop-persistence hoặc thêm alias), không phải sửa plan |
| A3 | Bộ tách câu cắt ở mọi dấu chấm: "Mr. Sterling" bị tính là 2 câu. | `dialogue-delivery` | Bắt viết thêm "then" trong delivery dù thoại chỉ 1 câu |
| A4 | `HOLD_EVENT` so theo từ, không theo nghĩa: "close", "open", "turned" dùng làm tính từ vẫn trượt. Thông báo lỗi bị cắt ở dấu `;` đầu tiên nên không hiện từ bị bắt. | `hold-discipline` (`scripts/protocol.mjs`) | Tốn vòng đoán từ |

## B. Quy trình nhanh (giảm token)

- **STAGING:** kiểm `scene-staging.json` bằng `node tools/_show-full.mjs 1` (in dòng SCENE-STAGING ERROR), rồi `node tools/build-input.mjs` để làm mới POSITION-LOCK-REPORT. Một đoạn kịch bản = một beat; dòng "CUT TO:" trơn bị bỏ qua. `place` phải chung một từ với `what` của object `at`; không dùng trái/phải/hướng la bàn trong place/height/framing. `dist` có anchor là object thì đo từ tâm object. Move đi xuyên object `blocks: true` thì trượt (quầy/dãy ghế cần `via`). `why` của closest/details ≥ 4 từ. Chỉ đặt position cho nhân vật trong cast của cảnh (V.O./người không tên thường không có). File JSON lớn: Edit nối thêm theo từng tập.
- **TIMING:** không đọc cả `BEAT-TIMING-WORKLIST.md` (~10k dòng). Grep `^(## |\| \d|Links required)` để lấy bảng beat và link bắt buộc, viết theo từng tập, kiểm bằng `node tools/beat-timing.mjs check` sau mỗi tập. Phim 137 cảnh làm theo cách này hết ≈ $3. Chuỗi with/number không vượt 14s.

## C. Mẹo gate khi viết plan (PLANS)

Các gate so theo **từ và số**, không theo nghĩa. Kiểm các điểm này trước lần `--check` đầu tiên:

- **Ống kính:** cảnh báo "beyond the edge of a 50mm lens (bearing N°)" → mở rộng ống kính; nửa góc ngang phải lớn hơn bearing (35mm ≈ 27°, 28mm ≈ 33°). `view.looks` nhận điểm `[x, y]`: two-shot thì nhắm vào phân giác hai bearing.
- **Set-up có chữ phụ thuộc người di chuyển** ("door … beside @CHAR-X") → trượt `spatial-model` khi người đó đã di chuyển. Dùng `setup: 'new'` + `view: { at, looks, height }` (cut có chuyển động thì thêm `to`), hoặc `cameraPosition` văn xuôi cho cận.
- **OTS bằng dữ liệu:** vai trái → người tiền cảnh nằm BÊN PHẢI khung. Tính bearing trước (máy lùi 0.7 m, lệch 0.45 m về phía vai), không thì vai che 100% người nói. Cut OTS phải ghi mọi người khác trong segment là "out of the frame".
- **Người vào giữa segment:** cần `positions.start` ngoài sân khấu; mọi cut rộng trước khi họ vào phải có "@TAG … out of the frame" trong vòng 40 ký tự sau thẻ (regex `@TAG[^.;]{0,40}out of (the )?frame`). Hướng mặt ở `positions.end` đổi mà không có động từ di chuyển → trượt.
- **Segment một người:** blocking/startState/endState/intent/positions không gắn thẻ người khác; gọi theo vai ("the woman by the wall").
- **Thoại:** `dialogueIntent` ≤ 22 từ, động từ lấy trong danh sách gate (asks, tells, greets, orders, mocks, presses…; "calls" không được). Giọng nhỏ/thấp cần một từ mục đích trong `QUIET_ACT_RE`/`QUIET_FUNCTION_RE` (vd verdict, threat, confidence, pleads, tender, hesitant).
- **Reaction:** phải có danh từ biểu cảm mà gate biết (contempt, fear, shock, resolve…), không chỉ tả tay.
- **cameraMove:** dạng "starts on … and closes to her eyes as the line lands" qua; "closes on/in on/toward …" bị từ chối.
- **Cut 1 của segment** phải nêu một từ chỉ nơi chốn có trong startState.
- **Diễn xuất theo cảnh:** một người nằm trong dải 2 mức suốt 4 segment → trượt `performance`; giãn mức (4→5→6→7→6) hoặc ghi "steady because …". "swallowed", "shakes her head" tính vào ngân sách căng cơ thể.
- **Phản chiếu trong kính:** close văn xuôi (`setup: 'new'` + `cameraPosition`), người trong hình phản chiếu ghi `partial: true`.
- **Từ khung hình:** "the lens" là từ khung của Nhánh B trong action/performance; viết "his camera".

## D. Đã bỏ (không chép)

- `author-copy-engine-link` — cách vòng qua junction hỏng bằng loader `.mjs` tự viết để đổi đường dẫn module. Lỗi junction đã sửa trong app (linkEngine thử lại + chép engine, dấu `.engine-copy`); việc agent tự cài loader can thiệp vào cách engine chạy nên không giữ.
- `MEMORY.md` (mục lục) và mọi chi tiết riêng của phim Mayfair (tên nhân vật, số cảnh).
