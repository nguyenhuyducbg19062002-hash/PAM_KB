# Nguyên nhân nhầm mặt: thứ tự ảnh trong Google Flow (chủ dự án xác nhận 2026-10-22)

**Phát hiện của chủ dự án:**
- Tool **tải ảnh lên đúng thứ tự**.
- Nhưng trong dự án Google Flow, mỗi ảnh load xong với tốc độ khác nhau, và **Flow sắp ảnh theo ảnh nào load xong trước**. Vì vậy thứ tự ảnh trong Flow không cố định, không giữ số thứ tự lúc tải.
- Kéo tay đúng thứ tự thì không nhầm.

## Kết luận của chủ dự án (đã chốt, đừng hỏi lại)

1. **Pipeline không sai.** Không sửa pipeline vì chuyện này.
2. **Cảnh dễ nhầm nhân vật: tạo thủ công** (kéo ảnh bằng tay đúng thứ tự).
3. Giữ cách gán ID chuẩn Google Flow như hiện tại.
4. Thiết kế nhân vật khác nhau rõ thì model tạo video dễ hơn (`docs/yeu-cau-thiet-ke-nhan-vat.md`).
5. ID nhân vật đổi sang dạng `CHAR-<TÊN>-<số>` (ví dụ `CHAR-DOMINIC-1`, `CHAR-DOMINIC-2`), kèm cột chú thích trong xlsx: ID đó là trang phục gì, màu gì, phong cách gì.

## Hệ quả cho các lần test trước

- Kết quả lần 1–4 có thể bị lệch thứ tự ảnh, nên kết luận "IMAGE_REF làm xấu hơn" ở lần 4 không đáng tin.
- Bộ lần 5, lần 6 (đổi ảnh Marcus, `CHAR-DOMINIC-2`) không cần render nữa.
