# Omni Flash Pipeline (Google Flow / 15s)

Biến **1 kịch bản + 1 danh sách nhân vật** (`.md`/`.txt`) thành bộ prompt video Omni Flash 1.2 (`omni-prompt/4` lean, tối đa 15s/segment: ≤14s nội dung + ~1s giữ cuối, số giây nguyên) và 6 file giao ở `output/<tên-phim>/`: `FINAL_VIDEO_PROMPTS.txt`, `all-video-prompts.xlsx`, `reference-id-list.txt`, `reference-prompts.txt`, `reference-prompts.xlsx`, `voice-overlay.xlsx` (+ báo cáo duyệt giả định ở `production-<tên-phim>/REPORT.md`). Không gọi model/mạng, không tự tạo ảnh/video.

## Quy trình chạy khi người dùng nói "Chạy pipeline"
1. Chép 2 file đầu vào vào `inbox/` (không sửa file gốc), hoặc truyền `--script <file> --characters <file>`.
2. Chạy **`node run-pipeline.mjs`** (hoặc `node run-pipeline.mjs <tên-phim>`). Script tự in `STAGE: <TÊN>` + mục `VIỆC CỦA CLAUDE` + file worklist cần đọc rồi thoát `EXIT 10`.
3. Hoàn thành đúng việc của stage hiện tại và chạy lại `node run-pipeline.mjs <tên-phim>` đến khi `EXIT 0`.
4. **Ràng buộc bất biến:**
   - Không dừng chờ ảnh reference (người dùng tạo sau).
   - Không nới gate, không sửa engine (`production/`) hay sửa tool trực tiếp trong `production-<phim>/tools/` (nếu sửa tool, sửa tại `production-template/tools/` rồi chạy `node check-tools-sync.mjs --fix`).
   - Không chạy 2 lần build song song trên cùng workspace.
   - Tên thư mục/CLI còn chữ `seedance` là giữ nguyên có chủ ý — không đổi tên.

**Mã thoát:** `0` xong · `10` việc của agent (đọc `STAGE`) · `2` cần người dùng quyết định · `3` thiếu môi trường (`node setup-check.mjs`) · `1` lỗi.

## Các STAGE (chi tiết & worklist do `run-pipeline.mjs` in tại `EXIT 10`)
| STAGE | Việc của agent |
| --- | --- |
| `FILES` | Hỏi người dùng xác định đúng file kịch bản / nhân vật rồi chạy lại với `--script` / `--characters`. |
| `TRANSLATE` | Dịch kịch bản sang tiếng Anh vào `input-<phim>/final script.md` (giữ nguyên cấu trúc, số beat, tên riêng; trừ `--keep-language`). |
| `INPUT` | Sửa lỗi cú pháp input trong `input-<phim>/` theo báo lỗi `file:dòng` (xem `production-template/tools/INPUT-FORMAT.md`). |
| `SPEAKERS` | Phân loại người nói ngoài `characters.md` vào `source/incidental-speakers.json` (có trích dẫn nguyên văn; thiếu vai quan trọng thì hỏi người dùng). |
| `SPECS` | Đọc `references/set-dressing.md`, viết `tools/spec-characters.mjs`, `spec-locations.mjs`, `spec-props.mjs`, `source/props.curated.json` theo `planning/SPEC-WORKLIST.md`; kiểm `node tools/check-specs.mjs`. |
| `PREPARE` | Lỗi khác khi chạy `prepare-assets` (thường ở input hoặc spec): đọc log lỗi, sửa nguyên nhân rồi chạy lại. |
| `BRIEF` | Viết `source/brief-film.md`: tóm tắt cốt truyện, `@CHAR-…` + lối diễn riêng (`references/director-craft.md` mục 6), quy tắc dàn cảnh/xử lý mâu thuẫn kịch bản. |
| `STAGING` | Đọc `POSITION-LOCK-REPORT.md`, `SCENE-NOTES-REPORT.md` và `references/director-craft.md` (mục 4); ghi `source/scene-staging.json` (vị trí, `design`, `turns`, `setups`, `closest`), `scene-notes.json`, `prop-persistence.json`, `scene-presence.json`, `background-cast.json`, `flash-beats.json`. |
| `PLANS` | Đọc `planning/AUTHOR-BRIEF.md` và `references/director-craft.md`, viết `planning/full-plan/sc-<SCENE>.mjs`; kiểm từng cảnh bằng `node tools/build-full-video-prompts.mjs --check planning/full-plan/<file>.mjs`. |
| `FIX` | Sửa đúng file plan bị gate/audit từ chối rồi kiểm lại `--check`. |
| `CONFLICTS` | Giải quyết xung đột khi gộp file hoặc phân tích mâu thuẫn được báo trước khi build. |
| `VOICETAGS` | Gắn tag cảm xúc ElevenLabs v3/v4 vào `source/voice-tags.json` theo `planning/VOICE-TAGS-WORKLIST.md` (`node tools/voice-tags.mjs check`). |
| `SUMMARIES` | Viết tóm tắt tiếng Việt cho từng segment vào `source/segment-summaries-vi.json` theo `planning/SEGMENT-SUMMARIES-WORKLIST.md` (`node tools/segment-summaries.mjs check`). |
| `EXPORT` / `VERIFY` | Đọc thông báo lỗi xuất/kiểm 6 file (thường do thiếu `openpyxl` hoặc lỗi dữ liệu) và báo người dùng. |

## Điều phối `PLANS` cho phim dài (>60 segment)
- Làm **cảnh đầu tiên (pilot)** một mình để qua hết gate và ghi `PILOT-LESSONS.md`, rồi chia các cảnh còn lại theo đợt 5–8 agent.
- Mỗi agent chạy trên bản sao riêng: `node run-pipeline.mjs <phim> --author-copy <agent>` → viết & `--check` trong `work/<phim>-<agent>/production-<phim>/` → gộp bằng `node run-pipeline.mjs <phim> --merge-author <agent>`.
- Ghi `.mjs` bằng Write/Edit (không dùng shell heredoc), escape dấu nháy đơn (`\'`). Ghi `HANDOFF.md` giữa các đợt; xóa `work/` khi xong.

## Bàn giao khi `EXIT 0`
Báo ngắn gọn: đường dẫn `output/<tên-phim>/`, số segment & tổng thời lượng, các giả định `inferred` trong `production-<tên-phim>/REPORT.md` cần duyệt, và nhắc tạo ảnh theo `reference-prompts.txt/xlsx` + gắn đúng thẻ/ID (`CHAR-<TÊN>-<số>`, `LOC-<số>`, `PROP-<số>`) + tạo giọng Eleven v4 từ `voice-overlay.xlsx` + render thử trên Google Flow.

## Kiểm tra
```bash
node setup-check.mjs
node check-tools-sync.mjs
node run-pipeline.mjs --selftest
```
Trong `production-template/`: `node tools/agent-context-lint.mjs`, `node tools/author-brief-test.mjs`, `node tools/segment-length-test.mjs`, `node tools/toi-uu-omni-test.mjs`.
