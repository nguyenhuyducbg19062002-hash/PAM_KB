# Bản Writer ngay trước P4 (15/12/2026)

`tools`, `workflow`, `genres` (có `registry.json`), `tests`, `docs/ARCHITECTURE.md` và các file gốc repo, như lúc P3 đã duyệt. `SHA256.txt` là mã kiểm từng file. `docs/ADD_NEW_DNA.md` và `docs/COMPONENTS.md` bản cũ: lấy từ commit trong `HEAD.txt`.

1. **Dùng bản cũ mà không đụng bản mới** (ví dụ kiểm hay sửa Performance Map riêng của một phim cũ): tạo thư mục mới, chép các thư mục trên và các file trong `root` vào đó, chép lượt chạy vào `runs/<slug>`, rồi chạy `tools/…` tại đó.
2. **Quay lại toàn bộ bản cũ:** xóa `tools`, `workflow`, `genres`, `tests` của repo, chép các thư mục cùng tên từ đây vào, chép các file trong `root` về gốc repo. Phía Seedance phải quay lại cùng lúc (`work/checkpoints/pre-p4-simplification-20261215/RESTORE.md` của repo Seedance), vì bản mới đọc `genres/DNA INDEX.md`.

Lượt chạy phim trong `runs/` không nằm ở đây vì P4 không sửa dữ liệu phim nào.
