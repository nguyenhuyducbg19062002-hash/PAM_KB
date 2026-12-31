# Phương án thử: Rewrite nâng cấp sáng tạo trước Script QC (26/12/2026, chờ Owner duyệt)

## 1. Triển khai
- Bản sao repo riêng `D:\MICRO_DRAMA_LAB_NC_20261226`. Repo chính không đổi.
- Thêm một thẻ ngắn `05b` (từ lệnh viết lại đã thắng ở nhánh không khán giả) và một lượt gọi trong runner của lab, giữa bước 5 và lúc đóng băng `draft-1`.
- Một phiên Opus mới, một lượt. Đọc: IDEA, Blueprint, characters, mechanics (nếu có), phần DNA chính mà người viết đã đọc, trọn các tập. Không đọc báo cáo QC.
- Tối đa ba điểm nâng cấp, được phép không đổi gì. Không đổi Blueprint và điều IDEA khóa. Ghi `Deviations` như bước 5 khi đổi dữ kiện của kế hoạch tập.
- Độ dài không vượt bản Writer. Bản Writer đã vượt thời lượng mục tiêu thì không được làm lệch thêm.
- Khác bản đã thử: lần trước viết lại trên bản đã qua QC, được dài thêm 2%, không đọc IDEA và DNA. Lần này là bản nháp trước QC, nên kết quả cũ chưa bảo đảm cho vị trí này.

## 2. Hai loại viết lại
| | Nâng cấp sáng tạo (05b) | Sửa lỗi sau QC (08) |
|---|---|---|
| Khi nào | Trước QC, một lần | Sau QC |
| Căn cứ | Chỗ phim chưa đủ cuốn, chưa trả đủ | Mã lỗi QC |
| Được không làm gì | Có | Không, mọi mục `phải sửa` |
| Ai kiểm | QC hiện tại, không đổi | Người kiểm đã nêu lỗi |

## 3. Thử nghiệm
Từ cùng một bản Writer (W), tách hai nhánh:
- Đối chứng: W → QC → sửa → bản cuối C.
- Thử: W → nâng cấp (N) → QC → sửa → bản cuối T.
Hai nhánh dùng người kiểm mới, cùng thẻ, cùng model. Lưu W, N, T, C.

Phim: IDEA 37 (Bất công – Quả báo, 30 phút); một IDEA mới theo DNA Lựa chọn / Hậu quả / Chuyển hóa, 30 phút, soạn theo MASTER_PROMPT V2.3; IDEA 43 (Trùng sinh, kèm Dị năng, 40 phút). Hai IDEA kho chưa có lượt chạy trong repo.

Chạy IDEA 37 trước. Trượt ở mục 4a, hoặc còn lỗi nặng mới trong T: dừng, không chạy hai phim sau.

## 4. Tiêu chuẩn chốt trước
a. T so với C, mù, mỗi phim 4 phiên cách ly (2 Opus, 2 Sonnet, đảo thứ tự): T thắng >=3/4 ở >=2/3 phim, không phim nào thua đa số.
b. ChatGPT chấm cùng ba cặp: đồng ý T ở >=2/3. Chưa có phần này thì chỉ kết luận tạm.
c. T không còn lỗi nặng mới so với W; số mục `phải sửa` QC tìm ở N không quá số ở W cộng 2.
d. Năm khoảnh khắc mạnh nhất của W, do một phiên độc lập chọn trước khi viết lại, còn nguyên hoặc mạnh hơn trong N.
e. Hai cổng mở ở T; thời lượng T không quá C cộng 2%.
f. Báo riêng W so với N (4 phiên mỗi phim), token, USD, thời gian.

Đạt a đến e: đề xuất Owner cho dùng có kiểm soát, chưa tự đưa vào production. Không đạt: bỏ thẻ 05b.

## 5. Chi phí (USD quy đổi giá API)
| Khoản | Phim 30 phút | IDEA 43 |
|---|---|---|
| Tới hết bản Writer | 17–21 | 25–40 |
| Lượt nâng cấp | 1–2 | 1,5–2,5 |
| QC và sửa, hai nhánh | 18–20 | 22–33 |
| So mù và soát lỗi | 3–4 | 4–5 |
Tổng khoảng 130–175; trần dừng cứng 175. Căn cứ: log r044, r106, r042. Phim đầu 39–47.
Nếu đưa vào production, phần tăng thêm chỉ là lượt nâng cấp, khoảng 1–2 USD mỗi phim 30 phút.

## 6. Quay lui
Bỏ thư mục lab là hết. Nếu sau này được duyệt: một thẻ và một lượt gọi sau công tắc mặc định tắt; tắt công tắc là về đúng pipeline hiện tại.
