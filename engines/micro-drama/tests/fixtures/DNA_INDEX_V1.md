# DNA INDEX

Nguồn đăng ký DNA thể loại **duy nhất**. Pipeline Writer và pipeline Seedance cùng đọc file này. Không có danh sách DNA nào khác.

**Thêm một DNA:** đặt file DNA (`.md`) vào `genres/` (thẳng trong đó hoặc trong một thư mục con), rồi thêm một dòng vào bảng dưới. Không cần sửa gì khác.

**Nâng phiên bản:** đặt file mới cạnh file cũ, sửa `Phiên bản` và `File` ở dòng của DNA đó. Không xóa file cũ: phim đã làm vẫn dùng đúng bản nó đã ghi.

**Kiểm:** `python -B -I tools/dna.py list`

## DNA đang dùng

Một dòng trong bảng này nghĩa là chủ dự án đã duyệt DNA đó. `Tên khác` và `Nhận diện` có thể để trống. `Nhận diện`: khi nào một IDEA thuộc thể loại này.

| Mã | Tên thể loại | Phiên bản | File | Tên khác | Nhận diện |
|---|---|---|---|---|---|
| BATCONG_QUABAO | Bất công – Quả báo | 1.3 | BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.3.md |  | ADAPTER mục B |
| HE_THONG | Hệ thống – Nâng cấp | 1.2 | HE_THONG/HE_THONG_DNA_V1.2.md |  | ADAPTER mục B |
| DI_NANG | Dị năng – Siêu năng lực | 1.2 | DI_NANG/DI_NANG_DNA_V1.2.md |  | ADAPTER mục B |
| SINH_TON_TAN_THE | Sinh tồn – Tận thế | 1.2 | SINH_TON_TAN_THE/SINH_TON_TAN_THE_DNA_V1.2.md | SINH_TON | ADAPTER mục B |
| XUYEN_KHONG | Xuyên không | 1.2 | XUYEN_KHONG/XUYEN_KHONG_DNA_V1.2.md |  | ADAPTER mục B |
| TRUNG_SINH | Trùng sinh | 1.4 | TRUNG_SINH/TRUNG_SINH_DNA_V1.4.md |  | ADAPTER mục B |

## Thể loại đã biết, chưa có DNA

Pipeline nhận ra các thể loại này để dừng và báo đúng tên. Có DNA rồi thì chuyển dòng lên bảng trên.

| Mã | Tên thể loại |
|---|---|
| TINH_CAM | Tình cảm thuần (không có tuyến bất công – quả báo) |
| DOI_DOI | Đổi đời / thăng cấp thuần |
| HAI | Hài |
| TRINH_THAM | Trinh thám / bí ẩn |
