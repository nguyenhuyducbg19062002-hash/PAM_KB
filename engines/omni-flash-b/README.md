# Omni Flash Pipeline

Gói chạy pipeline **kịch bản → prompt video Omni Flash** (`omni-prompt/4` lean, bản duy nhất; mỗi reference được khai báo một lần rồi gọi bằng tên, xem mục "Khai báo reference một lần" trong `CLAUDE.md`). Chỉ có mã, tài liệu luật và một mẫu thử; **không** có ảnh, backup, audit hay sản phẩm của các lần chạy trước.

## Cách dùng nhanh (đã cài Claude Code)
1. Giải nén zip, mở Claude Code **tại thư mục này** (thư mục có `CLAUDE.md`).
2. Lần đầu trên máy mới: nói **"Cài môi trường theo CLAUDE.md"** (Claude tự cài Node, Python, openpyxl, rồi chạy thử `node run-pipeline.mjs --selftest` — phải in `SELFTEST PASSED`).
3. Bỏ **2 file** vào thư mục `inbox/`: một kịch bản, một danh sách nhân vật (**tên file bất kỳ**, `.txt` hoặc `.md`). Hoặc tải/đính kèm thẳng cho Claude.
4. Nói: **"Chạy pipeline"**. Claude tự nhận file nào là file nào, tạo thư mục riêng cho kịch bản, đọc/viết mọi thứ cần thiết và chạy tới cùng.
5. Kết quả ở **`output/<tên kịch bản>/`** — đúng 6 file:
   `FINAL_VIDEO_PROMPTS.txt` · `all-video-prompts.xlsx` · `reference-id-list.txt` · `reference-prompts.txt` · `reference-prompts.xlsx` · `voice-overlay.xlsx`.
   Báo cáo (những gì cần bạn duyệt) nằm ở `production-<tên>/REPORT.md`.

Đọc theo thứ tự nếu cần chi tiết: `HUONG-DAN-CAI-DAT.md` → `HUONG-DAN-SU-DUNG.md`. Kiểm tra môi trường bất cứ lúc nào: `node setup-check.mjs`.

## Bên trong
| Thư mục / file | Vai trò |
| --- | --- |
| `inbox/` | nơi bỏ 2 file đầu vào |
| `output/<phim>/` | kết quả: đúng 6 file cho mỗi kịch bản |
| `run-pipeline.mjs` | lệnh duy nhất để chạy/tiếp tục (`--selftest`, `--status`) |
| `CLAUDE.md` | hướng dẫn đầy đủ cho Claude Code: quy trình "Chạy pipeline", từng bước, luật, bẫy thường gặp |
| `HUONG-DAN-CAI-DAT.md`, `HUONG-DAN-SU-DUNG.md` | hướng dẫn cho người |
| `production/seedance/shuohao-skills/skills/` | engine dùng chung + tài liệu luật (`seedance-production`) và `novel-storyboard/scripts` (engine import) |
| `production-template/` | mẫu sạch (tools bản mới nhất, đã ghim khóa vị trí `source/position-lock.json`); mỗi phim được nhân bản thành `production-<phim>/` |
| `examples/selftest/` | mẫu 4 cảnh đã chạy thật (input, spec, source, plan): xem định dạng + dùng cho `--selftest` |
| `setup-check.mjs`, `new-story.mjs` | kiểm môi trường; tạo workspace thủ công (ít dùng) |

Giấy phép của engine: `production/seedance/shuohao-skills/LICENSE` và `NOTICE` (giữ nguyên khi chia sẻ).
