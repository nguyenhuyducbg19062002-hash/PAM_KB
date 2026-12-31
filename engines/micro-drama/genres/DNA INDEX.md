# DNA INDEX

Nguồn đăng ký DNA thể loại **duy nhất**. Pipeline Writer đọc file này. Không có danh sách DNA nào khác. Từ 20/12/2026 bảng trỏ tới DNA V2.1 trong `genres/V2.1/`; bản V2.0 (`genres/V2/`) và V1 (`genres/<MÃ>/`) ở lại cho phim đã làm.

**Thêm một DNA:** đặt file DNA (`.md`) vào `genres/` (thẳng trong đó hoặc trong một thư mục con), kèm manifest V2 của nó, rồi thêm một dòng vào bảng dưới. Cách làm: `docs/ADD_NEW_DNA.md`.

**Nâng phiên bản:** đặt file mới kèm manifest của nó, sửa `Phiên bản` và `File` ở dòng của DNA đó. Không xóa file cũ: phim đã làm vẫn dùng đúng bản nó đã ghi.

**Kiểm:** `python -B -I tools/dna.py list`

## DNA đang dùng

Một dòng trong bảng này nghĩa là chủ dự án đã duyệt DNA đó, trừ dòng ghi CHỜ DUYỆT: manifest của nó còn `approved: false`, nên bước 0 không đề xuất và công cụ không nạp. `Tên khác` và `Nhận diện` có thể để trống. `Nhận diện`: khi nào một IDEA thuộc thể loại này.

| Mã | Tên thể loại | Phiên bản | File | Tên khác | Nhận diện |
|---|---|---|---|---|---|
| BATCONG_QUABAO | Bất công – Quả báo | 2.1 | V2.1/BATCONG_QUABAO/BATCONG_QUABAO_V2.1.md |  | Mục 2 của DNA |
| HE_THONG | Hệ thống – Nâng cấp | 2.1 | V2.1/HE_THONG/HE_THONG_V2.1.md |  | Mục 2 của DNA |
| DI_NANG | Dị năng – Siêu năng lực | 2.1 | V2.1/DI_NANG/DI_NANG_V2.1.md |  | Mục 2 của DNA |
| SINH_TON_TAN_THE | Sinh tồn – Tận thế | 2.1 | V2.1/SINH_TON_TAN_THE/SINH_TON_TAN_THE_V2.1.md | SINH_TON | Mục 2 của DNA |
| XUYEN_KHONG | Xuyên không | 2.1 | V2.1/XUYEN_KHONG/XUYEN_KHONG_V2.1.md |  | Mục 2 của DNA |
| TRUNG_SINH | Trùng sinh | 2.1 | V2.1/TRUNG_SINH/TRUNG_SINH_V2.1.md |  | Mục 2 của DNA |
| LUA_CHON_HAU_QUA_CHUYEN_HOA | Lựa chọn / Hậu quả / Chuyển hóa | 2.1 | V2.1/LUA_CHON_HAU_QUA_CHUYEN_HOA/LUA_CHON_HAU_QUA_CHUYEN_HOA_V2.1.md | CHOICE_CONSEQUENCE_TRANSFORMATION | “Nhân vật có thay đổi trước khi đánh mất điều quan trọng nhất không?” Chờ xem kẻ gây bất công sẽ bị trả giá thế nào thì là BATCONG_QUABAO; chờ xem nhân vật có thay đổi cách lựa chọn trước mất mát hay không thì là DNA này. Mục 2 của DNA |

## Thể loại đã biết, chưa có DNA

Pipeline nhận ra các thể loại này để dừng và báo đúng tên. Có DNA rồi thì chuyển dòng lên bảng trên.

| Mã | Tên thể loại |
|---|---|
| TINH_CAM | Tình cảm thuần (không có tuyến bất công – quả báo) |
| DOI_DOI | Đổi đời / thăng cấp thuần |
| HAI | Hài |
| TRINH_THAM | Trinh thám / bí ẩn |
