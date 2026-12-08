# Loạn vị trí và hành động thiếu logic ở chỗ cut: nguyên nhân đo được (2026-10-22)

Nguồn: bảng chấm render lần 1 (`test/bo-chuan-01/BANG-CHAM.xlsx`), lần 4, và đếm trên 597 prompt của KB Hà Tập 3 (`production-the-dons-forgotten-queen/assets/all-video-prompts.txt`). Chưa sửa gì.

| # | Nguyên nhân | Bằng chứng render | Số đoạn dính |
| --- | --- | --- | --- |
| 1 | **Prompt xin ngắn hơn 10 giây, video luôn ra 10 giây.** Model tự bịa phần còn lại: thêm shot, nhảy chỗ, làm lại hành động đã xong | 10 (xin 3,5 s, tự thêm 2 shot, xe đã tới lại đang chạy), 11 (tự thêm shot, Dominic nhảy chỗ), 01 (đứng im 7 s), 06 (tối dần) | **496/597 đoạn xin dưới 7 s** (50 đoạn dưới 5 s, 446 đoạn 5–6,9 s); chỉ 16 đoạn xin từ 9,5 s |
| 2 | **Cặp qua vai đối nhau:** shot sau tả "vai và lưng của X ở mép khung, sát máy"; model vẽ cả hai shot với vai đó, thêm một X nữa | 02 (đoạn 209): Elena nhân đôi ở shot 1 | 345 đoạn có câu "the shoulder and back of …" |
| 3 | **Máy đặt chỗ có người ngoài shot đang đứng:** model vẽ người đó trước ống kính | 07, 08 (đã sửa cho đoạn 161, 172, chủ dự án xác nhận) | còn 158 shot ở 120 đoạn (`camera-people.mjs`) |
| 4 | **Hành động có điểm đầu điểm cuối bị lặp ở shot sau:** shot sau lại bắt đầu ở cửa | 05 (đoạn 148): mở cửa lần 2, phòng đổi | 16 đoạn có "Step by step: the door" (chưa đếm hết mọi loại hành động) |
| 5 | **Người ngồi trong xe in thành "sát máy"** | 09 (đoạn 92): Dominic đứng ngoài xe | 71 đoạn nhắc xe (chưa lọc đoạn dính lỗi) |

## Đề xuất thứ tự (mỗi việc một lần lưu, render kiểm ≥ 2 lần)

1. Lỗi 1 (thời lượng) trước, vì dính gần hết phim và sinh ra phần lớn cảnh nhảy chỗ, lặp hành động ở cuối video. Hai cách:
   - **A. Giãn thời gian các shot cho đủ 9 s + 1 s giữ hình**, giữ nguyên số đoạn và nội dung. Sửa một chỗ trong `compile-v6.mjs`. Rủi ro: hành động chậm, có khoảng chết.
   - **B. Gói thêm beat vào mỗi đoạn cho đủ ~9 s nội dung.** Số đoạn giảm (ước khoảng 400), phải viết lại plan cả phim. Đúng gốc hơn nhưng tốn nhiều.
2. Lỗi 2 (qua vai), lỗi 3 (máy chỗ có người), lỗi 4, lỗi 5 sau đó.
