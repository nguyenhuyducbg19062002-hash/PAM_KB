# Seedance25-Pipeline — gói sản xuất v4

Phiên bản: 6ea297f5 cộng các thay đổi chưa commit (2026-12-13). Có đủ mọi thứ của v3 (prompt gọn, gom clip, các sửa lỗi sau THE LAST KEY, sửa đọc kịch bản, sửa lỗi REQUIRED_NOT_STATED).

## Mới trong v4 (Owner duyệt 2026-12-13, không render thử trước)

- **Route mặc định `888api-30img`:** dành cho model 888API nhận 30 ảnh tham chiếu (khoảng 4,5 tệ/lượt), clip tối đa 30 s.
- **Bỏ trần ký tự prompt:** clip vẫn bị giới hạn bởi 30 s, 24 s thoại và 30 ảnh.
- **Một clip gom tối đa 4 cảnh liền nhau và được nối qua tập.** Clip nối qua tập có cột Clip ID chứa segment của hai tập. Khi dựng, cắt ở mốc "HARD CUT at …s" ghi trong prompt.
- **Sửa ghép clip 3–4 cảnh:** số shot được đánh lại liền mạch, và một ảnh dùng cho nhiều cảnh được ghi đủ các cảnh.

Đo trên tập 41: từ 94 clip (trung bình 22,4 s) xuống 77 clip (trung bình 27,7 s), không còn clip dưới 20 s. Prompt dài nhất ước tính khoảng 9.700 ký tự.

Muốn chạy như v3 (model 10 ảnh, 2 cảnh, trần 6.500 ký tự) thì khi tạo phim chạy:
`node tools/production_preset.mjs films/<slug> --route 888api-manual-ui`

Lưu ý:
- Phim đã tạo từ trước giữ nguyên cấu hình của nó.
- Khi render bằng model 30 ảnh, upload ảnh theo đúng thứ tự @Image 1, 2, … ở cột D của Excel video.

## Cần cài sẵn

- Node.js 18 trở lên.
- Python 3 với `openpyxl` và `Pillow`, để xuất 2 file Excel: `pip install openpyxl pillow`.
- Claude Code (mở thư mục này làm thư mục làm việc).

## Cách chạy một phim mới

1. Giải nén, rồi mở thư mục `Seedance25-Pipeline` trong Claude Code.
2. Gửi kèm 2 file của Writer (`final script.md` và `characters.md`; có thể thêm Performance Map) và gõ: **chạy pipeline**.
3. Claude tự làm hết các bước (skill `chay-pipeline`) và trả về 2 file Excel: một file ảnh tham chiếu, một file prompt video.

Lệnh tay nếu cần (thay `<slug>` bằng tên phim):

```
node src/cli.mjs init films/<slug> --script <script.md> --characters <characters.md> [--performance-map <map.md>]
node src/cli.mjs overview films/<slug>
node tools/production_preset.mjs films/<slug>
node src/cli.mjs run films/<slug>
```

Mã thoát của `run`:
- exit 10: còn file cần Claude viết;
- exit 11: có file cần sửa;
- exit 0: xong.

## Gói này không có

- Phim thử nghiệm và phim đối chứng, video, bộ test của nhà phát triển, báo cáo audit cũ.
- CLAUDE.md và README.md vẫn nhắc tới chúng (the-street, the-thiefs-daughter…). Bỏ qua những dòng đó; chúng không ảnh hưởng việc sản xuất.
- Sửa code pipeline thì làm ở repo gốc, không làm trong gói này.
