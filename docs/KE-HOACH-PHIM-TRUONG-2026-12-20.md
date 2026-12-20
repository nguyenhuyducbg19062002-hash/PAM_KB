# Spec v2 — "Phim trường": luật ảnh và đạo cụ theo cách làm phim AI (Seedance, 20/12/2026)

Yêu cầu chủ dự án: "ảnh đạo cụ cũng như luật ảnh thì phát triển theo hướng AI làm phim để các agent hiểu và làm đúng; vẽ 3D là vẽ bối cảnh không gian mà từ đó nhân vật làm việc trong đó được cố định, không hỏng khung hình".
Chủ dự án đã chọn hướng: bỏ luật 13/12 "đạo cụ chỉ có ảnh khi ở ≥ 2 cảnh", thay bằng luật đạo cụ theo bộ phận làm phim (dưới đây).

## Mô hình làm phim (một thẻ chung cho mọi agent)
| Phim thật | Trong pipeline | Luật |
|---|---|---|
| Phim trường (set) dựng một lần | ảnh 3D `<LOC>.space` + `layout` đo bằng mét | dựng trước mọi góc máy; mọi ảnh của bối cảnh là "chụp" phim trường này; không vẽ lại theo từng shot |
| Đồ dựng cảnh (set dressing, đồ cố định) | landmarks + props `persistence: fixture` có điểm `ground.fixtures` | nằm TRONG phim trường: có toạ độ, hiện trong ảnh 3D và mọi góc; không có ảnh riêng trừ khi là đạo cụ chủ chốt |
| Vạch đứng của diễn viên (marks) | anchors có `at` | người chỉ đứng trên vạch; vạch để trống trong ảnh phim trường |
| Vị trí máy (camera setups) | layout.cameras + ảnh góc quay | máy đặt trên phim trường; không đổi hướng phòng |
| Diễn viên (casting) | ảnh nhân vật 5 ô | không bao giờ có người trong ảnh phim trường |
| Bàn đạo cụ (hand props) | props `personal`/`loose` | ảnh riêng khi là **đạo cụ chủ chốt** (dưới); còn lại tả bằng chữ |

## Luật đạo cụ chủ chốt (hero prop) — thay luật 13/12
Một đạo cụ cầm tay có ảnh riêng (`reference_class: reference_required`) khi **một** trong:
1. được nhân vật cầm/dùng ở ≥ 2 cảnh;
2. kịch bản dừng lại trên nó (một món quà được nhìn, lá thư được đọc, vật được trao tay và giữ lâu) → sẽ có cú cận/insert;
3. có dấu hiệu khán giả phải đọc được (chữ, hình, vết).
Còn lại: `text_eligible` (tả bằng chữ). LAST ORBIT: quả cầu thuỷ tinh (được trao, nhìn, áp vào ngực) và miếng phù hiệu (được gỡ, trao) đều là đạo cụ chủ chốt.

## Lỗ hổng tìm thấy và cách chặn bằng code (không chỉ bằng chữ)
- **G1 Đồ cố định không có toạ độ**: brief có nói "fixed prop has its point in ground.fixtures" nhưng không kiểm. → phim space3d: prop `persistence: fixture` xuất hiện trong một bối cảnh (states.depicts hoặc contract đặt ở đó) mà không có điểm `ground.fixtures` → lỗi SP3D-FIX. Đồ không toạ độ thì ảnh 3D và các góc máy tự đặt mỗi lần một chỗ = hỏng khung.
- **G2 Đạo cụ được hợp đồng cảnh nâng hạng không có prompt ảnh**: `reference_class_raise` của contract đổi lớp thành reference_required, nhưng bảng prompt ảnh chỉ sinh cho lớp ghi trong references.json → ảnh thiếu mãi, không có prompt để tạo. → sinh prompt ảnh cho mọi prop được nâng hạng ở bất kỳ contract nào.
- **G3 Cú cận (insert) đạo cụ không có ảnh**: shot `close` có `props[].read: detail` của đạo cụ chỉ tả bằng chữ → model tự bịa, mỗi clip một kiểu. → lỗi PROP-INSERT: nâng đạo cụ (references.json hoặc `reference_class_raise` có câu kịch bản) hoặc bỏ cú cận.
- **G4 Không có thẻ chung**: luật nằm rải ở 4 brief. → thêm thẻ "FILM SET" (bảng trên, tiếng Anh, ≤ 12 dòng) vào đầu brief references và brief shots; brief chỉ còn trỏ tới thẻ, không lặp lại.

## Không làm
Tự tạo ảnh đạo cụ; đổi cách vẽ ảnh 3D (đã đúng mô hình phim trường: rỗng, đo bằng mét, la bàn, đồ cố định đúng chỗ); đếm số cảnh tự động thay cho agent (agent khai, validator kiểm khi có dữ liệu).

## Kiểm tra
- Test node/Java: G1 lỗi khi thiếu điểm, hết lỗi khi có; G2 prompt ảnh sinh cho prop được nâng hạng; G3 lỗi insert của prop chữ, hết lỗi khi raise; thẻ FILM SET có trong hai brief.
- LAST ORBIT bản sao: hiện tại quả cầu/phù hiệu là chữ → bước shots sẽ báo PROP-INSERT nếu có cú cận chi tiết (đúng ý: bắt nâng hạng). Ghi kết quả.
- Build + toàn bộ test; rehash; báo cáo.


## v2 — sửa theo 2 agent chấm (dev 6,5 · đạo diễn 7) — đã code
- **Đạo cụ chủ chốt do code tự nâng**, không bắt Claude đoán và không báo lỗi bắt bỏ cú cận (dev: lỗi PROP-INSERT sẽ làm Claude bỏ insert):
  - cú cận đọc chi tiết (close + `props[].read: detail`) → đạo cụ cầm tay thành `reference_required` (trace "hero prop: insert in shot N");
  - đạo cụ đọc chi tiết ở **≥ 2 clip** (đạo diễn: đếm theo clip, không theo cảnh; đếm trên các shots.json đã có) → `reference_required`;
  - đồ dựng cảnh (`persistence: fixture`) **không** bị nâng: nó thuộc phim trường.
- **G2**: mọi đạo cụ mà clip cần ở dạng ảnh (nâng bởi contract hay bởi luật trên) đều có prompt tạo ảnh trong bảng prompt ảnh.
- **G1**: đồ dựng cảnh mà bối cảnh có (states.depicts) phải có toạ độ `ground.fixtures` (hoặc là landmark cùng id) — lỗi SP3D.
- **Thẻ "Film set"** 4 dòng (một hằng `FILM_SET` trong util.mjs) ở đầu brief references và brief shots; luật đạo cụ trong brief thay đúng 1 dòng cũ.
- Kết quả LAST ORBIT (bản sao): quả cầu và miếng phù hiệu tự thành đạo cụ chủ chốt (đọc rõ ở nhiều clip), có prompt ảnh, được gắn vào prompt video ("@Image 4 is a small clear glass sphere … (prop)"); đèn cửa tròn (đồ dựng cảnh) vẫn nằm trong phim trường; 7/7 clip xuất được.
- Test `SeedanceFilmSetTest` (4 test); build + 176 test đạt.

## Để sau (ghi nhận từ đạo diễn)
- Sổ liên tục đạo cụ rời giữa các clip: engine đã có sổ ai cầm / đặt ở đâu (object_state) — chưa thêm kiểm "đầu clip sau khớp cuối clip trước" riêng cho đạo cụ chủ chốt.
- Trao tay giữa hai nhân vật làm tiêu chí nâng hạng; ảnh đạo cụ có bàn tay trung tính và kích thước cm; luật hai đồ giống nhau trong một khung.
