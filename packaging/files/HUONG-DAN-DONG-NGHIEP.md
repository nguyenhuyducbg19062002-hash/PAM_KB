# PAM Studio — hướng dẫn nhanh (Drama & Google Flow)

Không cần cài Java, Node hay Python: tất cả đã nằm trong thư mục `tools/`.

## Lần đầu (làm 1 lần)
1. Giải nén cả thư mục `PAM-Studio` vào một chỗ cố định (vd. `D:\PAM-Studio`). Không chạy thẳng từ trong file zip.
2. Nhấp đúp **`Dang-nhap-Claude.bat`**: máy chưa có Claude Code thì nó tự cài (cần Internet), rồi mở Claude để bạn đăng nhập
   bằng tài khoản Claude (Pro/Max) của **bạn**. Đăng nhập xong gõ `/exit`.
3. Nếu máy có Avast / Windows Defender chặn: cho phép thư mục `PAM-Studio`.

## Mỗi lần dùng
Nhấp đúp **`PAM Studio.bat`** → app mở trong cửa sổ riêng. Đóng cửa sổ là tắt app (trừ khi còn tác vụ đang chạy).

## Các luồng
- **Trọn gói:** IDEA → viết kịch bản (Writer) → Duyệt → cầu nối → Omni → 6 file prompt.
- **Chỉ viết kịch bản.**
- **Kịch bản có sẵn:** tab *Kịch bản có sẵn* → nhập **1 file gộp** gồm 3 phần `===== IDEA =====` · `===== KỊCH BẢN =====` · `===== NHÂN VẬT =====` (hoặc chọn thư mục / bộ Word + Excel) → *Nhập + chuyển sang dạng Omni* (**giữ nguyên 100% câu thoại gốc, không sửa lời thoại**) → duyệt các dòng "(proposed)" ở nhân vật → tab Omni → xuất 6 file để tạo ảnh tham chiếu và render video drama trên **Google Flow**.

Hướng dẫn đầy đủ có ảnh: **`HuongDan-PAMStudio.pdf`** (cùng thư mục, hoặc Start Menu → PAM Studio → Hướng dẫn sử dụng).

Dữ liệu dự án nằm trong `data/` của thư mục này. Kết quả giao (6 file) ra Desktop (đổi được trong ⚙ Cài đặt).
