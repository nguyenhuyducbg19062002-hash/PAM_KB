---
name: chay-pipeline
description: Seedance25-Pipeline — từ "final script.md" + "characters.md" của Writer chạy toàn bộ pipeline (intake, reference spec, scene contract, segment, rhythm, shot plan, compile, lint, export) và xuất 2 file Excel giống hero-name - Excel tạo ảnh tham chiếu và Excel prompt video. Dùng khi Owner gõ "chạy pipeline" (hoặc "run pipeline") trong repo này, kèm hai file đó. Không phải skill cinematic-grace. Không tạo ảnh, không render, không gọi API trả tiền.
---

# Chạy pipeline: script + characters → 2 file Excel

Owner đưa `final script.md` và `characters.md`. Đầu ra là 2 file trong `films/<slug>/handoff/`:
- `<slug>-reference-prompts.xlsx`: sheet `reference-prompts`, các cột STT | Reference ID | Prompt tạo reference | ID reference.
- `<slug>-video-prompts.xlsx`: sheet `seedance` (STT | Clip ID | Thời lượng | ID reference | Prompt Seedance; phim có `clips`: mỗi dòng là một clip render, Clip ID = các segment nối bằng `+`; phim cũ không có `clips`: Segment ID), sheet `Ghi chú` và sheet `Trang thai`.

Owner tự tạo ảnh và render video. Đọc `CLAUDE.md` và `README.md` trước khi làm; mọi quy tắc trong đó vẫn áp dụng. Trả lời Owner bằng tiếng Việt.

## 1. Đầu vào và tên phim

- Lấy đường dẫn hai file từ tin nhắn của Owner. File thứ ba của Writer, Performance Map (`*Performance-Map.md`, trong `export/` của run Writer hoặc cạnh script), là tùy chọn: có thì truyền `--performance-map`; không có thì chạy như cũ. Nếu tin nhắn không có, tìm trong `inbox/` ở gốc repo. Không thấy thì hỏi Owner.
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

- Nếu `overview` dừng với exit 1, không sửa file của Writer. Báo Owner đúng các dòng mà `work/INTAKE-REPORT.md` nêu, rồi dừng.
- Nếu `OVERVIEW.md` báo có thoại không phải tiếng Anh, đó là quyết định của Owner: hỏi Owner trước khi đi tiếp.
- `production_preset` đưa mọi scene vào phim và bật cấu hình sản xuất: episode-packing kèm `clips` (gom segment của tối đa 4 scene liền nhau, được nối qua tập, thành clip render sát 30 s; không trần ký tự prompt; Owner 2026-12-13), world_state, Continuity V1.1, route `888api-30img` (model 888API nhận 30 ảnh; muốn cấu hình cũ 10 ảnh thì thêm `--route 888api-manual-ui`), và kiến trúc sản xuất `"performance": "dna/1"` + `"object_state": "v1"` (mặc định cho mọi phim mới, không bật tay; README "Pipeline authority"). Excel video có một dòng cho mỗi clip.

## 3. Vòng chạy

Lặp lại `node src/cli.mjs run films/<slug>` cho tới khi được exit 0.

- **Exit 10:** đọc `films/<slug>/PENDING.md`. Với mỗi file được liệt kê, viết file đó theo đúng brief trong `briefs/`, rồi chạy lại.
- **Exit 11:** sửa đúng file bị nêu tên theo lỗi ghi trong `PENDING.md`, rồi chạy lại.
- **`STALE`:** viết lại file theo brief của nó. Chỉ dùng `--accept <SEG>` theo tên, sau khi đã kiểm file với phần đầu vào vừa thay đổi. Không bao giờ dùng `--accept all`.
- **Exit 1:** dừng và báo lỗi cho Owner.

Thứ tự viết do pipeline quyết định:
1. `references/references.json`;
2. mỗi scene một `contracts/<scene>.json`;
3. mỗi segment một `segments/<seg>/rhythm.json`;
4. mỗi segment một `segments/<seg>/shots.json`.

Phim có Performance Map: contract ghi thêm `map_intents` (mỗi beat của Map neo vào beat kịch bản nơi người đó diễn, trích nguyên văn, hoặc `not_played` có lý do); `shots.json` ghi `map_intents` {map, who, shot, sign, reads_as, avoids}. Writer quyết định ý nghĩa, pipeline quyết định biểu hiện: không chép chữ của Map vào chỉ đạo hay thoại; HIDDEN FROM VIEWER không được hiện hay nói ra. `PMAP-SHA` (Map viết cho script khác) thì dừng và báo Owner; `PMAP-STALE` là cảnh không dùng Map, báo lại Owner/Writer. Trong cùng một scene, viết theo thứ tự thời gian.

Phim dài thì có thể giao các file độc lập cho subagent chạy song song: contract của các scene khác nhau, rhythm map, shot plan của các scene khác nhau. Mỗi subagent nhận đường dẫn brief, đường dẫn file cần viết và các quy tắc ở mục 4. Sau đó phiên chính chạy `run` để kiểm.

## 4. Quy tắc khi viết file

- Chỉ viết `references/references.json`, `contracts/*.json`, `segments/*/rhythm.json` và `segments/*/shots.json`. Không sửa tay mọi file khác, kể cả `input/`.
- Không thêm sự kiện, câu thoại hay động tác mà script không có. Phản ứng do mình diễn giải thì ghi `origin: "director"`.
- Không tự chọn một quyết định mở: để `status` là `"open"`. Pipeline vẫn xuất prompt; chỉ việc render của các segment đó bị chặn.
- Phân loại lỗi (README "Errors and Owner decisions"): lỗi nhóm A (kỹ thuật, `(class A)` trong `PENDING.md`) và B (bước kịch bản làm cho chắc chắn, như đứng dậy trước khi ra cửa) thì tự sửa, không hỏi Owner. Nước đi `ai`/`director` phải có `cause.forced_by {quote}` là chữ nguyên văn của chính beat đó. Pipeline tự thêm hành động cầu nối (đặt vật xuống, rảnh một tay, mở cửa, đổi tư thế) đúng beat của nó, dạng op class B có `cause.forced_by`. Nhóm C (sáng tạo) và D (thiếu dữ kiện): tìm trong kịch bản, cảnh trước, contract, references trước; nếu còn mở thì ghi quyết định mở với `class`, `who`, `beats`, `premise`, 2–3 phương án và `recommended`. Phim có `object_state`: phương án không thêm sự kiện và không đổi ý nghĩa thì pipeline tự chọn (`chosen_by: "policy"`, `policy {rule, why}`), ghi vào `DECISIONS.md` để Owner xem sau; chỉ để mở cho Owner khi mọi phương án đều thêm sự kiện hay đổi ý nghĩa, hoặc thiếu dữ kiện cốt lõi. Không bao giờ tự đặt `chosen_by: "owner"`. Lỗi QC mức BLOCK quay về file tác giả (exit 11), tối đa 2 lần viết lại mỗi file; không tiến triển thì segment `HELD`, phần còn lại chạy tiếp.
- Contract ghi lại những gì scene đó làm thay đổi. Bỏ một đồ vật ra khỏi contract không làm nó biến mất.
- Quy tắc của Owner cho `references.json`:
  - Ảnh nhân vật là ảnh photoreal, dùng `board.layout: "char-board-5/v1"` (5 góc). Mỗi look là một board riêng.
  - Mỗi địa điểm dùng `board: { "layout": "env-board-2/v1", "generation": "one-pass", "template": "env-master/v2" }` và có `layout` (khóa không gian; định dạng ở README, mục "Location board prompts").
  - Thêm `ground` cho nơi có bậc, nhiều khu, hoặc người quay về nhiều hướng, theo brief.
  - Điền `setting` (thời đại và vùng) khi script có nêu.
  - Không có ảnh cũ nào làm nguồn, nên không dùng `source_sheet`.
- Mỗi clip tối đa số ảnh của route (`888api-30img`: 30; `888api-manual-ui`: 10). Clip nối qua tập thì lúc dựng cắt ở mốc HARD CUT mà prompt ghi. Prompt có tiền tố số và render thêm 1 s là thói quen của Owner, không phải lỗi.

## 5. Xuất Excel (sau exit 0)

```
python -I tools/export_reference_xlsx.py films/<slug> films/<slug>/handoff/<slug>-reference-prompts.xlsx
python -I tools/export_video_xlsx.py films/<slug>
```

Cả hai công cụ tự mở lại file vừa ghi để kiểm. Nếu một công cụ từ chối ghi (exit 1), sửa nguyên nhân mà nó nêu, chạy lại pipeline, rồi xuất lại.

## 6. Báo cáo cho Owner (tiếng Việt, ngắn)

- Đường dẫn hai file Excel; số ảnh cần tạo; số segment và số clip render; tổng thời lượng.
- Danh sách quyết định chờ Owner lấy từ `DECISIONS.md` (chỉ nhóm C và D còn mở, mỗi mục có phương án, đề xuất và các segment/clip bị chặn), các quyết định pipeline đã tự chọn ("Taken by the pipeline") và các segment `HELD`, cùng cảnh báo trong `PENDING.md`.
- Việc tiếp theo của Owner:
  1. Tạo ảnh theo Excel tham chiếu, đi từ trên xuống. Ảnh ở cột D phải có trước dòng đó.
  2. Lưu mỗi ảnh thành `films/<slug>/references/<Reference ID>.png`, đúng tên ở cột B.
  3. Gõ "chạy pipeline" lại: pipeline cập nhật trạng thái, rồi xuất lại Excel video. Dòng vàng là segment chưa sẵn sàng render.
  4. Render bằng Excel video. Ảnh upload theo thứ tự ở cột D, và nằm trong `export/image-en/<Segment>/refs/`.

Không tạo ảnh, không render, không gọi API trả tiền, không commit.
