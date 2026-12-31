# Thêm hoặc nâng phiên bản một DNA thể loại

Không sửa mã, workflow, schema hay danh sách nào khác. Chỉ pipeline Writer đọc `genres/DNA INDEX.md`.

**Từ 20/12/2026 nhánh này chạy DNA V2.1** (`genres/V2.1/`). Mọi DNA trong bảng phải có manifest V2 (`stage_views`, `role_views`). Chỉ một dòng trỏ tới DNA không có manifest V2 là `tools/dna.py ready` đóng các bước 0–4 cho mọi phim mới.

## Thêm một DNA

1. Đặt file DNA đã duyệt vào `genres/V2.1/<MÃ>/`, kèm `manifest.json` theo mẫu của một DNA đang dùng (ví dụ `genres/V2.1/DI_NANG/manifest.json`): mã, phiên bản, mã băm, dòng đầu và cuối của từng mục, `stage_views`, `role_views`, `approved: true` khi chủ dự án đã duyệt.
2. Thêm một dòng vào bảng "DNA đang dùng" của `genres/DNA INDEX.md`: mã, tên, phiên bản, file. Nếu thể loại đang nằm ở bảng "chưa có DNA" thì chuyển dòng đó lên. Cột `Nhận diện` nên có một câu: khi nào một IDEA thuộc thể loại này (bước 0 đọc nó).

Kiểm, nếu muốn: `python -B -I tools/dna.py list` in mọi DNA đang dùng và báo dòng sai.

Kiểm bắt buộc trước khi dùng: `dna.py resolve <MÃ>` (mã băm, dòng của từng mục) và `dna.py ready <run mới>` phải in `V2`.

## Nâng phiên bản

Đặt file mới và manifest của nó trong thư mục riêng, sửa cột `Phiên bản` và `File`. Không xóa file cũ.

Mỗi phim ghi mã, phiên bản, đường dẫn và mã băm của DNA nó đã dùng vào `run.json`. Công cụ tìm đúng file có mã băm đó trong `genres/` (kể cả `genres/_versions/`, nơi giữ các bản cũ không còn trong bảng). Không tìm thấy thì dừng và báo; không dùng bản khác thay.

## Bộ V1

`genres/<MÃ>/` giữ DNA V1 cùng `manifest.json` và `ADAPTER.md` cho phim đã làm. `genres/_TEMPLATE/` là mẫu của V1, không dùng cho DNA mới.
