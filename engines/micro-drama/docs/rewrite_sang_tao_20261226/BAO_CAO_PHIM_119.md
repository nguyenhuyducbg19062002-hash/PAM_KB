# Phim thí điểm IDEA 119, HIS ONLY CUSTOMER (26/12/2026)

**Kết luận tạm:** lượt nâng cấp sáng tạo làm phim hay hơn một cách nhất quán nhưng nhẹ, chưa đạt mức "rõ rệt". Còn chờ ChatGPT chấm chéo. Đã dừng, không chạy phim khác.

Từ một bản Writer (W): C = W → QC → sửa. T = W → nâng cấp (N) → QC → sửa. Chỉ khác bước 5b.

| Tiêu chuẩn chốt trước | Kết quả | Đạt |
|---|---|---|
| T thắng C >=3/4 phiên mù | 4/4, cả hai model, cả hai thứ tự | Có |
| Ít nhất hai phiên ghi chênh "rõ" | 0/4, cả bốn ghi "nhẹ" | Không |
| ChatGPT chọn T | Chưa có | Chờ |
| Không lỗi mới mức nặng trong T | Không có lỗi nặng ở cả hai bản | Có |
| Năm khoảnh khắc mạnh nhất của W còn nguyên | 5/5, câu then chốt còn nguyên văn | Có |
| Thời lượng T gần đích 30 hơn hoặc bằng C | T 32,9; C 32,8; W 34,3 phút ước tính | Không, lệch 0,1 |
| Hai cổng mở | Có ở cả hai nhánh | Có |

So từng mặt T với C: cảm xúc 4/4 và thỏa mãn 4/4 nghiêng T; sức hấp dẫn 2 T, 2 ngang; muốn xem tiếp 4 ngang; logic 2 C, 1 T, 1 ngang. N với W: N thắng 4/4, đều "nhẹ".

## Lỗi
- T Ep9, mức vừa: thư của "gia đình Vaughn" trả lời đúng câu Otis chỉ nói miệng trong phòng ngủ. Lỗi có sẵn ở W, không do nâng cấp. QC nhánh C bắt và sửa; QC nhánh T thấy nhưng xếp `ghi nhận`. Hai lần chạy cùng một chuẩn QC xếp mức khác nhau.
- Không thấy lỗi nào do lượt nâng cấp sinh ra trong lần soát T với C.

## Chi phí (USD quy đổi giá API)
| Khoản | USD | Phút model | Token ra |
|---|---|---|---|
| Chung, tới hết W | 10,94 | 31 | 221.518 |
| Nâng cấp | 3,01 | 8 | 60.752 |
| QC và sửa nhánh T | 10,87 | 27 | 227.979 |
| QC và sửa nhánh C | 7,56 | 21 | 179.183 |
| Tạo IDEA, so mù, soát lỗi | 2,78 | | |
| Tổng | 35,15 (trần 47) | | |

Nhánh T đắt hơn nhánh C 6,32 USD: 3,01 cho lượt nâng cấp và 3,31 ở QC. Vòng sửa đầu đẩy phim qua trần 33,0 phút nên phải sửa và kiểm thêm một vòng.

## Giới hạn
Một phim, mỗi nhánh một lần chạy; người chấm là Claude; bốn phiên nêu gần như cùng lý do. Dao động của QC giữa hai nhánh lẫn vào so sánh T với C; phần đo sạch hơn là N với W, trước QC.

## File
`ban_luu/` giữ W, N, T, C (bản người xem). `GUI_CHATGPT_CAP_PHIM_119.md` là cặp ẩn danh; khóa ở `KHOA_CAP_119.json`. Lab: `D:\MICRO_DRAMA_LAB_NC_20261226`. Quay lui: bỏ lab, repo chính không đổi thẻ hay công cụ.
