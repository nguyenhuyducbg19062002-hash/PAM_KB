# Kết quả thử: người đọc B đọc bản cuối, 26/12/2026

**Kết luận: KHÔNG ĐẠT. B bắt 1/5 chỗ hở, dưới mức 3/5. Không đề xuất đưa lượt đọc này vào phim kế tiếp.**

Ba lượt (r113, r118, r120), mỗi phim đúng một lượt, không chạy lại. Thẻ B, model và tham số lấy từ runner; lời giao việc của r120 trùng nguyên văn với lần chạy production. B chỉ mở các tập của phim mình đọc (đã soát bản ghi công cụ). Chi phí thật: **1,03 USD**.

## Đối chiếu tiêu chuẩn

| Tiêu chuẩn | Kết quả | |
|---|---|---|
| Bắt ít nhất 3/5 | **1/5** | Không đạt |
| Trung bình không quá 2 yêu cầu sửa sai mỗi lượt | 2 trên 3 lượt, tức 0,67 | Đạt |
| Phát hiện nào cũng có trích dẫn thật | 20/20, soát bằng máy | Đạt |
| Không báo sai tiền nhà Jasmine và tổng nợ r120 | Không báo cả hai | Đạt |

## Năm chỗ hở

| Chỗ hở | Kết quả |
|---|---|
| r120, Renée nhận Jasmine | **Bắt được**, `phải sửa`. B nêu đúng: bà đã nghi mà vẫn trả tiền, trong khi phép thử "Draw me a table." chỉ mất vài giây |
| r120, vì sao Vanessa không vay được | Sót |
| r113, bảng LEFT BEHIND: 0 | Sót |
| r118 Ep12, Ray cần xe | Sót |
| r118 Ep14, giữ xe đỏ | Sót. B có hỏi về giá bán lại xe đỏ ở Ep8, nhưng đó là câu hỏi khác. Tính rộng tay cũng chỉ 2/5 |

## Phát hiện khác

- **Lỗi mới, nhẹ, do vòng sửa sinh ra (r113):** Ep14 nói "It was thirty-one the first night.", còn Ep6 cho thấy đêm đầu cả ba trạm trên bảng đều 0 khách. Bản nháp ghi "the first week"; vòng sửa đổi thành "first night".
- **Có thể là lỗi, nhẹ (r118):** Ep10 nói Helen đi làm vào sinh nhật Daniel, Ep3 và Ep10 lại có Helen ở nhà bịa chuyện xe hỏng. Vẫn hiểu được nếu bà đi làm ca đêm sau đó.
- **Hai yêu cầu sửa bị tính là sai, đều ở r113:** tỷ lệ 71% lên 96% (Ep12 có lời giải: "every stop put back, with her times on the sheet") và bảng chuyển đỏ khi xe quay lại (Ep13 có lời giải: "That's off the sheet."). Cả hai đều có thể tranh luận vì lời giải khá ngắn.

## Ý nghĩa

1. **Đọc mới chưa đủ để thấy điều bị mất.** Chỗ ngân hàng là chỗ duy nhất trong năm chỗ chắc chắn do cắt ở vòng sửa sinh ra, tức đúng loại lỗi lượt đọc này nhắm tới. B vẫn sót. B thấy chỗ khó tin đang có trên trang tốt hơn chỗ thiếu một câu.
2. **Lỗi lặp lại, khó đổ cho một lần xui.** Hai chỗ của r118 từng bị sót ở cả 6 lượt đọc bản nháp trong phép thử B hai lượt. Tính cả lần này là 0/7.
3. **Tôi phải đính chính báo cáo trước.** Dữ liệu 0/6 ấy có sẵn mà tôi không nêu khi đề xuất. Ước tính 0,82 USD mỗi lượt cũng sai; thực tế khoảng 0,34.

**Giới hạn:** mỗi phim một lượt, năm chỗ hở, do Claude chốt và Claude chấm. Đủ để không triển khai; không đủ để nói B vô dụng. B vẫn có ích ở bản nháp.

## Đề nghị

- Đóng hướng "B đọc bản cuối". Không thử thêm biến thể thẻ, không thêm lượt đọc.
- Giữ nguyên pipeline, hai người đọc ở bản nháp và hướng IDEA rút gọn.
- Kết quả "Đạt" của QC vẫn chỉ nghĩa là không còn lỗi mà người kiểm đã thấy. Chưa có căn cứ để bỏ khâu kiểm bên ngoài.

Không sửa kịch bản, thẻ, DNA hay công cụ. Không commit. Bằng chứng nằm cùng thư mục: cách chấm chốt trước (`PREREG.md`) và ba báo cáo gốc của B.
