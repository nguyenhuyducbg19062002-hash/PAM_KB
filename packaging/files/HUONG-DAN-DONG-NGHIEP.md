# Script Studio 2 — hướng dẫn nhanh

Không cần cài Java, Node hay Python: tất cả đã nằm trong thư mục `tools/`.

## Lần đầu (làm 1 lần)
1. Giải nén cả thư mục `Script-Studio-2` vào một chỗ cố định (vd. `D:\Script-Studio-2`). Không chạy thẳng từ trong file zip.
2. Nhấp đúp **`Dang-nhap-Claude.bat`**: máy chưa có Claude Code thì nó tự cài (cần Internet), rồi mở Claude để bạn đăng nhập
   bằng tài khoản Claude (Pro/Max) của **bạn**. Đăng nhập xong gõ `/exit`.
3. Nếu máy có Avast / Windows Defender chặn: cho phép thư mục `Script-Studio-2`.

## Mỗi lần dùng
Nhấp đúp **`Script Studio 2.bat`** → app mở trong cửa sổ riêng. Đóng cửa sổ là tắt app (trừ khi còn tác vụ đang chạy).

## Các luồng
- **Trọn gói:** IDEA → viết kịch bản (Writer) → Duyệt → cầu nối → Omni → 6 file prompt.
- **Chỉ viết kịch bản.**
- **Kịch bản có sẵn:** tab *Kịch bản có sẵn* → nhập **1 file gộp** gồm 3 phần
  `===== IDEA =====` · `===== KỊCH BẢN =====` · `===== NHÂN VẬT =====` (hoặc chọn thư mục có `input.md` + kịch bản `.md` + `characters.md`)
  → *Nhập + chuyển sang dạng Omni* → duyệt các dòng "(proposed)" ở nhân vật → tab Omni.

Hướng dẫn đầy đủ có ảnh: **`HuongDan-ScriptStudio2.pdf`** (cùng thư mục, hoặc Start Menu → Script Studio 2 → Hướng dẫn sử dụng).

Dữ liệu dự án nằm trong `data/` của thư mục này. Kết quả giao (6 file) ra Desktop (đổi được trong ⚙ Cài đặt).
