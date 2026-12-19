# Phân tích ảnh góc quay (space3d) — phim test THE FLOWER SHOP, 18/12/2026

Nguồn kiểm: `Desktop\KB Seedance 30 prompt - THE FLOWER SHOP\KET QUA PAM - test` (10 video, 148 ảnh góc quay + 148 sơ đồ, 2 địa điểm).

## 1. Cái gì đúng

- Chuỗi gốc khớp nhau ở cả 2 địa điểm: ảnh mô hình 3D (`.space`) → góc chính → góc phụ → góc bổ sung `.look-e`. Đồ cố định ở đúng tường, đúng phía.
- Video (Seedance 888API) giữ không gian khá tốt ở mức toàn cảnh. Ví dụ tiệm hoa: tủ hoa ở góc tây-bắc, rèm xanh ở tường bắc, kệ hoa ở tường đông, cửa ra vào có chuông và cửa sổ có ghế tulip ở tường nam — đều ổn định qua các clip.

## 2. Lỗi ở ảnh góc quay

Mẫu soi tay: 14 ảnh. Khoảng một nửa đúng; phần còn lại rơi vào các lỗi dưới.

| # | Lỗi | Số liệu / ví dụ | Nguyên nhân |
|---|---|---|---|
| L1 | **Khung vuông 1024×1024 (.jpg)** thay vì 16:9 | **97 / 148** ảnh góc quay và cả `look-w` của 2 địa điểm | Studio Tool không gửi tỉ lệ khung cho model ảnh (Flow Banana / MF-NanoBanana) → model ra 1:1. Excel PAM có ghi 16:9 trong prompt nhưng không có cột / tham số tỉ lệ. |
| L2 | **Bỏ qua tiêu cự**: góc máy ống kính dài vẫn ra toàn cảnh | 70% góc máy là 50–100 mm (cận / trung cận). `cam-15f247` (90 mm) ra y như góc chính. `cam-f88fd9` (85 mm) ra cảnh rộng. | Model ảnh không hiểu "85 mm"; ảnh căn phòng trống mà ống kính dài chỉ còn một mảng tường, nên model tự kéo rộng ra. |
| L3 | **Dính bố cục ảnh 1**: hướng máy bị kéo về góc chính / góc phụ | `cam-1852d8` (máy ở tường đông nhìn tây-bắc) ra giống hệt góc chính; `cam-91bde8` (nhìn tây-tây-nam) ra giống hệt góc phụ. | Ảnh 1 là góc có sẵn gần hướng nhất. Model sửa ảnh luôn bám bố cục ảnh 1, còn chữ "đứng ở đâu, nhìn hướng nào" và sơ đồ (ảnh 4) chỉ là gợi ý yếu. |
| L4 | **Lật trái/phải, thêm đồ không có** | Bếp `cam-e2b04e` (nhìn về bắc): tủ chén của tường đông lại ở bên trái. `cam-20aad8`: có cửa sổ trên tường đông, nơi vốn không có. Tiệm hoa `cam-35ce96`: rèm của tường bắc lại hiện ở cuối phòng khi máy đứng ngay ở tường bắc. | Không có bước kiểm ảnh góc quay. Bảng bối cảnh có `check_board.py`, ảnh góc quay thì không. |
| L5 | **Quá nhiều ảnh** | 148 ảnh góc quay + 148 sơ đồ; mỗi clip gắn khoảng 8 ảnh góc quay → tải ảnh lâu, tốn tiền, nhiều chỗ để sai | Mỗi kiểu đặt máy (vị trí + hướng + độ cao + **tiêu cự**) là một ảnh. Cùng chỗ đứng và hướng nhìn nhưng khác tiêu cự vẫn tách thành nhiều ảnh. |

## 3. Kế hoạch phát triển (đề xuất, theo thứ tự lợi / công)

1. **Tỉ lệ khung (L1)** — PAM ghi cột "Tỉ lệ khung" (16:9 cho LOC-*, `.space`, góc quay, góc bổ sung). Studio Tool đọc cột này và gửi đúng tham số cho từng model (888API: `size`/`aspect_ratio` theo bảng giá; Flow: aspect của Banana). Ảnh ra sai tỉ lệ thì tự tạo lại.
2. **Tách tiêu cự khỏi ảnh (L2 + L5)** — chỉ tạo bằng AI **một ảnh rộng** (24–28 mm) cho mỗi chỗ đứng + hướng nhìn (gộp các máy cách nhau dưới 0,7 m và lệch dưới 20°). Góc ống kính dài là **phần cắt giữa** của ảnh rộng đó, do code cắt theo tỉ số tan(FOV/2) — đúng tiêu cự tuyệt đối, không tốn tiền. Dự kiến 148 ảnh còn khoảng 30–40.
3. **Kiểm ảnh góc quay bằng mắt máy (L3 + L4)** — như `check_board.py`: Claude xem ảnh góc quay cạnh sơ đồ + danh sách "trong khung từ trái sang phải" (đã có trong prompt). Sai hướng / lật / thiếu / thừa mốc → FAIL kèm lý do, Studio Tool tạo lại (tối đa 2 lần); vẫn sai thì gắn ảnh góc có sẵn gần nhất thay vì ảnh sai.
4. **Bớt dính ảnh 1 (L3)** — đưa sơ đồ + ảnh mô hình 3D lên trước (ảnh 1–2), các góc có sẵn xuống sau và chỉ dùng cho "chất liệu, màu, ánh sáng". Thử A/B với cách hiện tại trên 20 góc, chấm bằng bước 3.
5. **Góc bổ sung đủ 4 hướng khi cần (L3)** — hiện chỉ tạo hướng còn thiếu. Tạo đủ N/E/S/W cho địa điểm có trên 10 kiểu đặt máy, để ảnh 1 luôn lệch dưới 45°.

Đo sau mỗi bước trên cùng phim THE FLOWER SHOP: tỉ lệ ảnh góc quay đạt (bước 3 chấm), số ảnh AI, thời gian tải ảnh của clip, và chấm mù 10 video.

## 4. Đã làm (19/12/2026)

- **Bước 3** (18/12, commit a9275af): kiểm ảnh góc quay bằng mắt (src/camcheck.mjs), ảnh FAIL không gắn và chuyển vào `_loi`.
- **Bước 2 (dạng gọn) + bước 4**: mỗi chỗ đứng + hướng nhìn chỉ còn **một ảnh rộng 24 mm** (`<LOC>.view-xxxxxx`, ô lưới 0,75 m, độ cao 0,5 m, hướng 22,5°; camera.mjs `viewOf` / `shotView`); mọi shot rơi vào ô đó gắn ảnh này, tiêu cự riêng của shot vẫn nằm trong chữ của prompt video. Prompt ảnh: **ảnh 1 = mô hình 3D, ảnh 2 = sơ đồ máy** (quyết định vị trí, hướng, trái/phải); ảnh 3–4 = góc chính / phụ chỉ quyết định chất liệu, màu, ánh sáng, "never repeat their framing". Thử trên THE FLOWER SHOP: 148 ảnh góc quay → 64. Chưa cắt ảnh theo tiêu cự (phần cắt bằng code của bước 2 chưa làm).
- **Bước 1** (Studio Tool 2.1.13): model 888API chỉ ghi tỉ lệ (C3-nanobanana, MF-NanoBanana, image2.5-pro…) giờ nhận `size: "16:9"` — trước đây gửi trống nên ra 1024×1024.
