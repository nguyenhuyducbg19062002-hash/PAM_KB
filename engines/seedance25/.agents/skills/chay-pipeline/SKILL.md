---
name: chay-pipeline
description: Seedance25-Pipeline — từ "final script.md" + "characters.md" của Writer chạy toàn bộ pipeline (intake, reference spec, scene contract, đạo diễn, prompt, kiểm tra, export) và xuất 2 file Excel giống hero-name - Excel tạo ảnh tham chiếu và Excel prompt video. Dùng khi Owner gõ "chạy pipeline" (hoặc "run pipeline") trong repo này, kèm hai file đó. Không phải skill cinematic-grace. Không tạo ảnh, không render, không gọi API trả tiền.
---

# Chạy pipeline: script + characters → 2 file Excel

Owner đưa `final script.md` và `characters.md`. Đầu ra là 2 file trong `films/<slug>/handoff/`:
- `<slug>-reference-prompts.xlsx`: sheet `reference-prompts`, các cột STT | Reference ID | Prompt tạo reference | ID reference.
- `<slug>-video-prompts.xlsx`: sheet `seedance` (STT | Clip ID | Thời lượng | ID reference | Prompt Seedance; phim có `clips`: mỗi dòng là một clip render, Clip ID = các segment nối bằng `+`), sheet `Ghi chú` và sheet `Trang thai`.

Owner tự tạo ảnh và render video. Đọc `CLAUDE.md` và `README.md` trước khi làm; mọi quy tắc trong đó vẫn áp dụng. Trả lời Owner bằng tiếng Việt.

## 1. Đầu vào và tên phim

- Lấy đường dẫn hai file từ tin nhắn của Owner. Kịch bản mới chỉ có hai file này: Scene Intent nằm ngay trong cảnh (`> SCENE INTENT:`, `> HIDDEN FROM VIEWER:`) và pipeline tự đọc. Chỉ kịch bản cũ mới có file thứ ba, Performance Map (`*Performance-Map.md`, trong `export/` của run Writer hoặc cạnh script): có thì truyền `--performance-map`. Nếu tin nhắn không có, tìm trong `inbox/` ở gốc repo. Không thấy thì hỏi Owner.
- Đặt `<slug>` theo tên phim trong dòng `#` đầu tiên của script, viết kebab-case chữ thường. Nếu Owner đã đặt tên thì dùng tên đó.
- Nếu `films/<slug>/` đã có thì dừng lại và hỏi Owner: chạy tiếp phim đó hay đặt tên khác. `init` không bao giờ ghi đè một phim.
- **Chạy lại một phim đã có** (Owner vừa thêm ảnh, hoặc chọn xong một quyết định mở): bỏ qua mục 2, đi thẳng tới mục 3 rồi mục 5.
  - Ảnh mới cho một ID trước đó còn thiếu: export tự cập nhật.
  - Ảnh thay cho một ảnh đã có: export cũ bị gắn `NOT-CURRENT.md`. Xem ảnh mới trước, rồi chạy `--accept-assets <SEG,...>`, chỉ ghi tên các segment cụ thể. Không render từ export đang có `NOT-CURRENT.md`.
  - Quyết định mở còn chờ Owner: chỉ ghi lựa chọn mà Owner đã nói rõ vào contract (`chosen_by: "owner"`, `owner_quote`).

## 2. Intake

```
node src/cli.mjs init films/<slug> --script "<final script.md>" --characters "<characters.md>" [--performance-map "<Performance-Map.md>"] --title "<tên phim>"
node src/cli.mjs overview films/<slug>
node tools/production_preset.mjs films/<slug>
```

- Kịch bản nào cũng chạy, kể cả bản Owner tự sửa (Owner 21/12/2026). `init` không dừng vì nguồn và không hỏi Owner: nó chỉ ghi vào `film.json` `source.origin` là bản Writer niêm phong (`writer-v2`), bản đã sửa sau niêm phong (`edited`) hay không có `handover.json` (`unsealed`). Không sửa hay tự viết `handover.json`.
- Nếu `overview` dừng với exit 1, không sửa file của Writer. Báo Owner đúng các dòng mà `work/INTAKE-REPORT.md` nêu, rồi dừng.
- Nếu `OVERVIEW.md` báo có thoại không phải tiếng Anh, đó là quyết định của Owner: hỏi Owner trước khi đi tiếp.
- `production_preset` đưa mọi scene vào phim và đặt route `888api-30img` (30 ảnh, clip tối đa 4 cảnh liền nhau, không trần ký tự prompt; cấu hình 10 ảnh: thêm `--route 888api-manual-ui`).

## 3. Vòng chạy

Lặp lại `node src/cli.mjs run films/<slug>` cho tới khi được exit 0.

- **Exit 10:** đọc `PENDING.md`, viết từng file được nêu theo brief của nó, rồi chạy lại.
- **Exit 11:** sửa đúng file bị nêu tên, rồi chạy lại. Lỗi của một file được báo đủ trong một lần: sửa hết rồi mới chạy.
- **`STALE`:** xem đầu vào nào đã đổi, viết lại phần không còn đúng. Nếu đọc lại thấy mọi thứ vẫn đúng: `--accept <SEG> --reason "<vì sao>"`, theo tên từng segment, không bao giờ `--accept all`.
- **Exit 1:** dừng và báo lỗi cho Owner.

Thứ tự do pipeline giao:

1. `references/references.json` (`briefs/references.md`).
2. `contracts/<scene>.json`: **ghi lại sự thật** của cảnh (ai, ở đâu, cầm gì, điều gì thay đổi ở beat nào, ngày hay đêm, ánh sáng). Không đạo diễn ở bước này. Đọc `knowledge/CONTRACT.md` và `briefs/contract-ids.md` một lần mỗi phiên.
3. `segments/<seg>/rhythm.json` + `shots.json`: **một lượt đạo diễn cho cả cảnh**. Đọc một lần mỗi phiên: `knowledge/DIRECTOR.md`, cả kịch bản và hồ sơ nhân vật. Công cụ Read trả tối đa khoảng 25 nghìn token mỗi lần, nên đọc tiếp tới dòng cuối. Sau đó mỗi cảnh chỉ cần đọc `briefs/direct-<scene>.md`.

Giao việc: một phiên viết nhiều cảnh liền nhau theo thứ tự phim, để chỉ đọc sổ tay và kịch bản một lần. Phim dài thì chia cho vài subagent, mỗi subagent một dải cảnh liên tục. Giao cho subagent: đường dẫn repo, dải cảnh, câu "đọc sổ tay và brief rồi viết các file được nêu", và mục 4. Không chép brief, kịch bản hay quy tắc vào lời giao việc. Trước khi trả bài, mỗi subagent tự chạy `run films/<slug> --scene <KEY>` (in lỗi của riêng cảnh đó ra màn hình, không đụng báo cáo của phim) và sửa hết. Viết xong contract của cả phim, phiên chính chạy `run` toàn phim cho sạch rồi mới giao phần đạo diễn.

## 4. Quy tắc khi viết file

- Chỉ viết các file ở mục 3. Không sửa tay file khác, kể cả `input/`.
- Không thêm sự kiện, câu thoại hay động cơ mà kịch bản không có. Động tác cầu nối mà kịch bản làm cho chắc chắn (đứng dậy rồi mới ra cửa, đặt cốc xuống rồi mới bê hộp) thì ghi ở đúng beat của nó, với `cause.forced_by` là chữ nguyên văn của beat đó.
- Scene Intent cho biết khoảnh khắc có nghĩa gì; đạo diễn quyết định cách thể hiện. Điều ghi `HIDDEN FROM VIEWER` không được hiện hay nói ra.
- Thiếu dữ kiện hoặc câu hỏi sáng tạo: tìm trong kịch bản, cảnh trước, references trước. Nếu vẫn còn thì ghi quyết định mở (2–3 phương án, có đề xuất) và viết tiếp phần còn lại. Không tự đặt `chosen_by: "owner"`.
- Quy tắc của Owner cho `references.json`:
  - Nhân vật: ảnh photoreal, `board.layout: "char-board-5/v1"` (5 góc). Mỗi look là một board riêng.
  - Địa điểm: `board: {"layout": "env-board-2/v1", "generation": "one-pass", "template": "env-master/v2"}` và có `layout`.
  - Ghi `time` cho mỗi địa điểm. Chỉ khi kịch bản thật sự dùng nơi đó ở thời điểm khác thì thêm một `states[]` có `time` riêng (ảnh `LOC-X@night`), sửa từ board đầu để giữ nguyên kiến trúc. Nơi không có cửa sổ, ánh sáng giờ nào cũng như nhau: `"any"`.
  - Thêm `ground` cho nơi có bậc, nhiều khu, hoặc người quay về nhiều hướng. Điền `setting` khi script nêu thời đại, vùng.

## 5. Xuất Excel (sau exit 0)

```
python -I tools/export_reference_xlsx.py films/<slug> films/<slug>/handoff/<slug>-reference-prompts.xlsx
python -I tools/export_video_xlsx.py films/<slug>
```

Cả hai công cụ tự mở lại file vừa ghi để kiểm. Nếu một công cụ từ chối ghi (exit 1), sửa nguyên nhân mà nó nêu, chạy lại pipeline, rồi xuất lại.

## 6. Báo cáo cho Owner (tiếng Việt, ngắn)

- Đường dẫn hai file Excel; số ảnh cần tạo; số segment và số clip render; tổng thời lượng.
- Quyết định chờ Owner và quyết định pipeline đã tự chọn (`DECISIONS.md`), segment `HELD`, ảnh còn thiếu, cảnh báo đáng đọc trong `PENDING.md`.
- Việc tiếp theo của Owner:
  1. Tạo ảnh theo Excel tham chiếu, đi từ trên xuống. Ảnh ở cột D phải có trước dòng đó.
  2. Lưu mỗi ảnh thành `films/<slug>/references/<Reference ID>.png`, đúng tên ở cột B.
  3. Gõ "chạy pipeline" lại: pipeline cập nhật trạng thái, rồi xuất lại Excel video. Dòng vàng là segment chưa sẵn sàng render.
  4. Render bằng Excel video. Ảnh upload theo thứ tự ở cột D, và nằm trong `export/image-en/<Segment>/refs/`.

Không tạo ảnh, không render, không gọi API trả tiền, không commit.
