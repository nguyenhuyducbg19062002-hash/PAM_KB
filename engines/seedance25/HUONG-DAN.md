# Seedance25-Pipeline — gói sản xuất v6 (chưa nghiệm thu bằng video)

Đóng gói 2026-12-23 từ nhánh `master`, commit `67457ba3`, cộng bản sửa file hướng dẫn cho Codex (`.agents`). Thay cho gói v5 (2026-12-14). Gói này dành cho 888API: video tối đa 30 s, 30 ảnh tham chiếu. Làm video 45 s bằng HJ-Happywan thì dùng gói `Happywan-2026-12-22`.

## Cấu hình mặc định

- **Route `888api-30img`:** clip tối đa 30 s, 30 ảnh, không có trần ký tự prompt.
- **Gom clip:** tối đa 4 cảnh liền nhau trong một clip; clip được nối qua tập (khi dựng, cắt ở mốc "HARD CUT at …s" ghi trong prompt).
- Model 10 ảnh: thêm `--route 888api-manual-ui` vào lệnh `production_preset` bên dưới.

## Mới so với v5

- Kiến trúc `director/1`: mỗi cảnh được đạo diễn trong một lượt; bỏ các lớp diễn xuất cũ và genre DNA.
- Cẩm nang đạo diễn viết lại, thêm ghi chú theo loại cảnh (`knowledge/`).
- Ảnh bối cảnh theo trạng thái của nơi đó; hình trên màn hình có ảnh riêng.
- Prompt nói mỗi sự việc một lần; hai clip chỉ nối khi thật sự liền nhau.
- Sửa lỗi trạng thái, vị trí, đồ cầm tay, góc máy, giọng qua điện thoại và video.
- Nhận mọi kịch bản, kể cả bản tự sửa sau khi Writer giao.

## Cần cài sẵn

- Node.js 18 trở lên.
- Python 3 với `openpyxl` và `Pillow`: `pip install openpyxl pillow`.
- Claude Code (mở thư mục này làm thư mục làm việc).

## Cách chạy một phim mới

1. Giải nén vào một thư mục mới (không chép đè lên gói cũ), rồi mở `Seedance25-Pipeline` trong Claude Code.
2. Gửi kèm `final script.md` và `characters.md`, rồi gõ: **chạy pipeline**.
3. Claude trả về 2 file Excel: ảnh tham chiếu và prompt video. Khi render, upload ảnh theo đúng thứ tự ở cột D của Excel video.

Lệnh tay nếu cần:

```
node src/cli.mjs init films/<slug> --script <script.md> --characters <characters.md>
node src/cli.mjs overview films/<slug>
node tools/production_preset.mjs films/<slug>
node src/cli.mjs run films/<slug>
```

Mã thoát của `run`: 10 = còn file cần Claude viết; 11 = có file cần sửa; 0 = xong.

Phim đang làm dở bằng gói cũ: làm nốt bằng gói cũ, hoặc `init` lại từ đầu.

## Gói này không có

Phim cũ, video, bộ test và báo cáo của nhà phát triển. `CLAUDE.md`, `README.md` và `films/README.md` vẫn nhắc tới chúng; bỏ qua những dòng đó, chúng không ảnh hưởng việc sản xuất.
