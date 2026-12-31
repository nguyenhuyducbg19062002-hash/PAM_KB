# Seedance25-Pipeline — bản HJ-Happywan 45 s (chưa nghiệm thu trên cả một phim)

Đóng gói 2026-12-30 từ nhánh `happywan-45s`; commit nằm trong ghi chú (comment) của file ZIP. Gói này dành cho HJ-Happywan: video tối đa 45 s, tối đa 50 ảnh tham chiếu, giá cố định mỗi video. Thay cho gói `Happywan-2026-12-30`.

## Cấu hình Happywan

- **Route `happywan-45s`:** clip tối đa 45 s, tối đa 50 ảnh, tối đa 36 s thoại trong một clip.
- **Gom clip:** tối đa 4 cảnh liền nhau trong một clip; clip được nối qua tập (khi dựng, cắt ở mốc "HARD CUT at …s" ghi trong prompt).
- **Trần prompt: 18.000 ký tự** (Owner nới từ 12.000 ngày 2026-12-22).

## Mới so với gói Happywan-2026-12-30

- **Đọc lại prompt trước khi xuất Excel:** ở lần xuất đầu, agent không viết các shot đó đọc hết prompt video và prompt ảnh, so với kịch bản, rồi mới xuất. Các lần chạy sau chỉ đọc câu đã đổi. Với phim khoảng 90 phút, riêng việc đọc tốn ước chừng 0,5–0,6 triệu token, chưa kể sửa lỗi.
- **Chạy cùng lúc:** hai lượt chạy trên cùng một phim tự chờ nhau, không ghi đè trạng thái của nhau.
- **Ảnh chụp có trong truyện** (ảnh cưới, ảnh cũ) lấy chính ảnh nhân vật làm gốc (`pictures`), để ra đúng người.
- **Hồi tưởng:** lời kể đè lên cảnh hồi tưởng không còn hiện trên môi người trong cảnh đó; đồ vật của quá khứ không sót lại ở hiện tại.
- **Trạng thái mở đầu clip:** đồ vật giữ một tên trong cả prompt; đồ trong túi ghi đúng túi nào; người đứng cạnh ghế không bị ghi là đứng trên ghế.
- **Ảnh bối cảnh:** `PENDING.md` cảnh báo khi lời tả góc máy nhìn vào một vật mà khung hình tính ra không có.
- Tất cả các mục trên tìm ra khi đọc lại 137 prompt của một phim; chưa kiểm chứng trên ảnh hay video.

## Đã có từ gói Happywan-2026-12-30

- **Nhịp dựng (2026-12-28):** độ dài đoạn tính theo nhịp một phim đã dựng: 3,0 từ/giây, không cộng thêm giây quanh câu thoại. Độ dài đó là giới hạn: đạo diễn được rút ngắn, không được kéo dài. Khoảng lặng chỉ có khi cảnh cần. Chỉ áp dụng cho phim mới (`init`). Ước tính từ kế hoạch: phim r116 từ 38 còn 29 phút, 54 còn 42 clip. Chưa kiểm chứng trên video: để ý câu thoại bị vội, động tác nhỏ bị mất và quá nhiều shot 1–2 s.
- **Bàn đông người:** một bản phác thảo chỗ ngồi cho mỗi cảnh cần giữ chỗ (`SKETCH-<cảnh>`, dòng cuối của Excel ảnh), góc toàn quay từ phía của bản phác, ai nói thì quay riêng người đó. Owner chốt ngày 2026-12-29 sau lần render thứ ba của hai clip.
- **Ảnh nhóm:** 2–6 người luôn đi cùng nhau dùng chung một ảnh, để mỗi clip không vẽ ra người mới. Chưa kiểm chứng trên video.
- **Các hình thái của một nhân vật:** hình thái sau được tạo từ ảnh hình thái trước (`evolves_from`), nên phải duyệt ảnh gốc trước. Owner đã xem ảnh của một phim; chưa kiểm chứng trên video.
- **Mỗi hành động một lần, trong một shot;** hành động quá ngắn bị chặn. `PENDING.md` có mục "Read each before the export", đọc trước khi render.
- **Sửa lỗi:** báo động giả của bước kiểm tra tiền đề; "come here from" giữa hai phòng trùng tên; giọng qua loa; "seen through the window" chỉ nói ở cảnh có cửa sổ; đạo cụ giữ tên từ cảnh trước; phía khung hình của người đứng giữa nhóm.

## Đã có từ các gói 2026-12-26 và 2026-12-27

- **Tuyển vai như phim thương mại (2026-12-27):** mỗi người lớn trong dàn có một câu `casting` nêu điểm cuốn hút, vai chính nổi bật nhất, đúng tuổi và đúng dáng của hồ sơ. Board được chụp như diễn viên sẵn sàng lên hình. Owner đã xem 4 ảnh thử; chưa kiểm chứng trên cả một dàn hay trên video.
- Thiết kế nhân vật theo cơ chế đã chốt ngày 2026-12-26: mỗi nhân vật có ý tưởng, chi tiết và tư thế riêng, khớp với hồ sơ của Writer.
- Thực thể không phải người có board riêng (`views-board/v1`), góc chụp chọn theo hình thể.
- Phong cách hình ảnh khác photoreal (`style`) và quy luật riêng của thế giới (`world`), chỉ dùng khi kịch bản, hồ sơ hoặc Owner nêu.
- Chữ trên biển hiệu đứng riêng một dòng không còn bị báo là thoại sai định dạng; người trong cuộc gọi video nói trên màn hình.
- Giới hạn đã biết: `docs/KNOWN-LIMITS.md`. Lịch sử thay đổi: `docs/CHANGELOG.md`.

Khi nhập phim vào Studio Tool, bật "Tự duyệt ảnh AI" cho từng dự án mới (mặc định đang tắt).

## Đã có từ gói 2026-12-22

- Kiến trúc `director/1`: mỗi cảnh được đạo diễn trong một lượt; bỏ các lớp diễn xuất cũ và genre DNA.
- Cẩm nang đạo diễn viết lại, thêm ghi chú theo loại cảnh (`knowledge/`).
- Ảnh bối cảnh theo trạng thái của nơi đó; hình trên màn hình có ảnh riêng.
- Prompt nói mỗi sự việc một lần; hai clip chỉ nối khi thật sự liền nhau.
- Sửa lỗi trạng thái, vị trí, đồ cầm tay, góc máy, giọng qua điện thoại và video.
- Nhận mọi kịch bản, kể cả bản tự sửa sau khi Writer giao.

**Mới render từng phần.** Đã render các clip của một phim (a-chair-for-grandpa) và sửa lỗi theo đó; các bản sửa sau cùng chưa được render lại. Trước khi chạy cả phim, nên render thử một clip dài. Nếu có prompt gần 18.000 ký tự, dán thử vào HJ-Happywan để chắc là không bị cắt: prompt dài nhất của phim đó khoảng 13.000.

## Cần cài sẵn

- Node.js 18 trở lên.
- Python 3 với `openpyxl` và `Pillow`: `pip install openpyxl pillow`.
- Claude Code (mở thư mục này làm thư mục làm việc).

## Cách chạy một phim mới

1. Giải nén vào một thư mục mới (không chép đè lên gói cũ), rồi mở `Seedance25-Pipeline-Happywan` trong Claude Code.
2. Gửi kèm `final script.md` và `characters.md`, rồi gõ: **chạy pipeline**. Skill tự dùng route `happywan-45s`.
3. Claude trả về 2 file Excel: ảnh tham chiếu và prompt video. Mỗi dòng của Excel video là một video Happywan, tối đa 45 s.

Lệnh tay nếu cần (phải có `--route happywan-45s`, nếu không phim sẽ theo cấu hình 888API 30 s / 30 ảnh):

```
node src/cli.mjs init films/<slug> --script <script.md> --characters <characters.md>
node src/cli.mjs overview films/<slug>
node tools/production_preset.mjs films/<slug> --route happywan-45s
node src/cli.mjs run films/<slug>
```

Mã thoát của `run`: 10 = còn file cần Claude viết; 11 = có file cần sửa; 0 = xong.

Phim đang làm dở bằng gói cũ không chuyển sang gói này được: làm nốt bằng gói cũ, hoặc `init` lại từ đầu.

## Gói này không có

Phim cũ, video, bộ test và báo cáo của nhà phát triển. `CLAUDE.md`, `README.md` và `films/README.md` vẫn nhắc tới chúng; bỏ qua những dòng đó, chúng không ảnh hưởng việc sản xuất.
