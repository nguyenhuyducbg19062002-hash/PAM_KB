# A7 · Báo cáo tích hợp trên nền P5 (17/12/2026)

**Kết quả:** bản vá A7 đã áp vào `D:\Seedance25-Pipeline`, **chưa commit, chưa khóa, chưa push**. Mọi kiểm tra kỹ thuật đều đạt. Không render, không gọi AI.

## 1. P5 đã commit

| Mục | Giá trị |
|---|---|
| Commit | `3de4fe937fb03be510a9452ee5d5a16ae35f1d46`, nhánh `cut-rhythm-fix`, chưa push |
| Phạm vi | Đúng 8 file, +208/−49. Không có dữ liệu phim 45, không có A7 |
| Nội dung | Mã băm diff của commit là `bf05aa03…`, bằng bản Owner đã nghiệm thu |
| Test trước commit | 274 đạt, 0 lỗi |
| Bảo lưu | `docs\P5_ACCEPTANCE_REPORT_2026-12-17.md`, mục 11 |

## 2. A7 trong repo

- Bản vá đã duyệt (`A7-integration.patch`, sha256 `e8c00032…`) áp thẳng, không xung đột. Từng dòng thêm và bớt trong `git diff` giống bản vá.
- 13 file, +52/−227. Sha256 của diff hiện tại: `086149fb…`.
- Khâu đạo diễn không còn đọc DNA thể loại. Sổ tay `DIRECTOR.md` từ 15.646 xuống 14.865 ký tự.
- Không đụng Contract, Compiler, continuity, ảnh tham chiếu, Writer, DNA V2 hay Retention.
- Muốn quay lui: trở về commit `3de4fe93`.

## 3. Kiểm thử

Code "trước" là commit P5. Code "sau" là chính repo thật. Phim luôn là bản sao nằm ngoài repo. Prompt và file xuất cũ bị xóa trước khi chạy, nên mọi file so sánh đều do code sinh lại.

| Kiểm tra | Trước A7 | Sau A7 |
|---|---|---|
| Bộ test | 274 đạt, 0 lỗi | **271 đạt, 0 lỗi** |
| Phim 45, chạy như hiện trạng | 64 prompt, 694 file xuất | **giống từng byte 64/64 và 694/694** |
| Phim 45, đủ 65 phân đoạn (xem mục 5) | 65 prompt, 700 file xuất | **giống từng byte 65/65 và 700/700** |
| Dấu lỗi thời | chỉ `EP14-S2-A` | chỉ `EP14-S2-A`, không có dấu mới |
| Phim không ghi DNA ở đâu cả | 0/65 phân đoạn ra được prompt | **64 ra được, giống phim 45; `EP14-S2-A` vẫn bị chặn như cũ** |
| `GENRE: NONE`, từ `init` tới prompt | dừng ở preset: `UNKNOWN GENRE` | **65/65 prompt giống phim 45**, không còn chữ DNA nào |
| Lệnh cũ có `--dna` | – | chạy được, báo "not used", không ghi gì vào phim |

**Số test giảm 3** vì các test về thư viện DNA bị bỏ cùng tính năng. Năm test (`DIR-3`, `DIR-4`, `DIR-7`, `DIR-11`, `T-G0`) được viết lại theo hành vi mới. Không test nào khác biến mất.

**Khác biệt duy nhất trong thư mục phim** (ngoài dấu thời gian và đường dẫn): 29 brief đạo diễn mất đúng các dòng nêu DNA.

**P5 còn nguyên:** 6/8 file của P5 không bị A7 đụng tới. Ở hai file chung (`DIRECTOR.md`, `run-tests.mjs`), 66/66 dòng P5 đã thêm vẫn còn.

## 4. Phim cũ

- **Phim 45** (`director/1`, có ghi DNA trong `film.json` và trong kế hoạch quay): chạy nguyên, không cần sửa dữ liệu. Thư mục phim thật không đổi byte nào.
- **11 phim cũ hơn:** pipeline từ chối chạy lại chúng từ trước A7, vì chúng thuộc kiến trúc cũ. Sau A7 thông báo vẫn y nguyên. Prompt và file xuất của chúng không bị chạm.

## 5. Đính chính và lưu ý

1. **Con số "65/65" trong báo cáo chạy thử trước là chưa chặt.** Lần đó một prompt (`EP14-S2-A`) là file cũ còn trên đĩa, không phải do code sinh lại; tương tự một phần trong "694 file". Lần này tôi xóa hết rồi chạy lại. Để có đủ 65, tôi dùng `--accept EP14-S2-A` **trên hai bản sao trong lab**. Phân đoạn này của phim thật vẫn đang chờ làm lại.
2. **Mốc cắt của `EP08-S1` ở phim 45** không tái tạo được nếu làm lại phim từ đầu bằng dữ liệu hiện có: 2 phân đoạn lệch mốc. Code trước A7 bị đúng như vậy (cùng 16 lỗi), nên không phải do A7. Với mốc cắt phim đã ghi, kết quả là 65/65. Không ảnh hưởng phim mới.
3. Phép thử `GENRE: NONE` dùng kịch bản và dữ liệu đạo diễn có sẵn của phim 45. Nó chứng minh **đường chạy kỹ thuật**, không chứng minh chất lượng của một phim thật không có DNA.

## 6. Bảo lưu của A7

- Chưa chứng minh riêng tác dụng của sổ tay trung tính. Sổ tay mới chưa được AI nào dùng trong repo thật sau khi tích hợp.
- Chưa có ảnh hay video. Chưa chứng minh độ lặp lại.
- Không tuyên bố phương án A hơn bản cũ về chất lượng hoặc chi phí.
- Cần theo dõi ở phim thật: nước mắt sớm; hiểu sai trạng thái, động cơ và điều nhân vật biết.
- Bên Writer, lệnh `dna.py pack` nay không còn ai gọi. Giữ nguyên theo lệnh Owner.
- Bảo lưu của A6, A6.1 và P5 vẫn nguyên.

## 7. Việc chưa làm

H1, H2, H3 chưa triển khai; H3 theo bản mới nhất trong phụ lục của báo cáo P5, đã được Owner đồng ý về nguyên tắc. Chưa commit A7, chưa triển khai A8, chưa bật V2 cho production.
