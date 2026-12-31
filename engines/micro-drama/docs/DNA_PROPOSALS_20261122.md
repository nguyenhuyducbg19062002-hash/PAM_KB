# Đề xuất sửa DNA V1.1 — chờ chủ dự án duyệt (22/11/2026)

Danh sách này **không** sửa DNA. `BATCONG_QUABAO_DNA_V1.1.md` giữ nguyên byte (sha256 `d11f842d…ac10`). Mỗi mục nêu: câu DNA nguyên văn, chỗ DNA tự nói khác hoặc chưa rõ, việc QC đang làm trong lúc chờ, và phương án để chủ dự án chọn. Câu sửa mẫu chỉ là bản nháp.

Trong lúc chờ, QC thiết kế (thẻ 03, "Đối chiếu DNA") không tự chọn cách đọc: chỗ DNA chưa rõ thành mục `cần xác minh` và cổng đóng.

## P1. Ai chặt điểm tựa (`DNA-06.1`)

- `DNA-06.1`: "nhân vật chính ra tay chặt đứt chiếc ô bảo hộ đó trước."
- Ở các chỗ khác, DNA nói khác hoặc không nói:
  - `DNA-06.2`, bước "Triệt hạ điểm tựa", không ghi chủ thể. Ví dụ của bước này: "bắt giữ…, sa thải…, thu hồi giấy phép".
  - `DNA-06.3`, ví dụ 2: chính người che chở (Tuyết Kỳ) tước chức của kẻ ác. Ví dụ 3: "bà nội Loretta xuất hiện cách chức và FBI bắt giữ".
  - `DNA-06.4`: quỹ đầu tư tự rút vốn, luật sư tự hủy hợp đồng. DNA không ghi ai làm cho bê bối bị phanh phui.
  - `3.4`: đồng minh "cung cấp nguồn tài nguyên quyền lực hợp pháp hoặc xác nhận tính chính danh của nhân vật chính".
- DNA chưa nói rõ: nhân vật chính đưa bằng chứng và đưa người có quyền tới, rồi người đó tước quyền, thì có tính là "ra tay chặt" không. r020 rơi đúng vào trường hợp này: Emily gọi Okafor và đưa Eleanor tới (Ep17); Okafor và Eleanor tước quyền (Ep21–24).
- QC đang làm: ADAPTER F.4 phép 1 đã bỏ câu "đồng minh… làm cú chuyển thế không phải lỗi". Người khác chặt thì ghi lệch `DNA-06.1`. Không rõ có phải "ra tay" không thì ghi `cần xác minh`. Không còn ghi `lựa chọn sáng tạo`.
- Phương án:
  - **(a) Giữ nguyên văn.** Nhân vật chính tự làm hành động tước điểm tựa trên màn hình. Đồng minh chỉ cung cấp quyền lực hoặc xác nhận (`3.4`). Không sửa DNA. Cần một câu xác nhận của chủ dự án để QC thôi ghi `cần xác minh` ở các ca như r020.
  - **(b) Sửa `DNA-06.1` cho khớp `06.3`/`06.4`.** Bản nháp: "nhân vật chính ra tay trước: tự mình chặt, hoặc bằng một hành động trực tiếp trên màn hình buộc người nắm quyền tước điểm tựa ngay trước mặt kẻ ác; đồng minh có thể là người thực thi, không phải người quyết định thay nhân vật chính." Phương án này đổi DNA, nên cần duyệt thành V1.2.

## P2. Đám đông trong `DNA-02` và đám đông ở bảng tầng (`I-2`)

- `I-2` Tầng 2: "Đám đông bàng quan cười nhạo tại sự kiện lớn", "ƯU TIÊN SỬ DỤNG NHƯNG LINH HOẠT".
- `DNA-02.2`: "Phản diện chính ra đòn -> người hùa chêm lời cay độc mang tính giai cấp -> đám đông xung quanh xì xào đồng thuận". `DNA-02.1`: "sự tham gia tung hứng của đám đông hùa theo".
- Chủ dự án đã quyết cho QC (22/11): module đã kích hoạt phải làm đúng nguyên văn. Vì vậy khi `DNA-02` được kích hoạt, vế đám đông là bắt buộc, và đám đông quay đi không tương đương. ADAPTER F.5 đã ghi đúng điều này.
- Đề xuất: đưa quyết định này vào DNA để không phải dựa vào adapter. Bản nháp, thêm vào `DNA-02.7`: "Khi kích hoạt module này, đám đông hùa theo là bước bắt buộc của module, không phải đặc tính Tầng 2 tùy chọn. Không muốn đám đông hùa thì không kích hoạt DNA-02."

## P3. Cơ chế Tầng 1 và module

- `I-2` Tầng 1 liệt kê năm cơ chế bắt buộc nhưng không gắn chúng với module nào.
- ADAPTER A.3 tự gắn: tước điểm tựa ứng với `DNA-06`, quả báo ứng với `DNA-07`. A.3 cũng tự cho phép "thêm module khác khi câu chuyện cần". `6` không nói điều này.
- r020 ghi "Tier 1 also requires DNA-02, DNA-06 and DNA-07". Không câu DNA nào bắt buộc `DNA-02`.
- DNA chưa nói rõ:
  - Thực hiện một cơ chế Tầng 1 có buộc kích hoạt đủ module tương ứng (toàn bộ các bước) không.
  - Truyện có được kích hoạt module ngoài cột chủ đạo của `6` không.
- QC đang làm: ghi một module là bắt buộc thì phải chỉ ra câu DNA bắt buộc nó. Không chỉ ra được thì đó là nhãn biến tùy chọn thành bắt buộc (`phải sửa`, sửa nhãn).
- Đề xuất: thêm vào `I-2` hoặc `6` một câu nói rõ hai điều trên.

## P4. Phần nào của một module là yêu cầu

- Mỗi module có bảy mục. DNA không nói mục nào bắt buộc khi module được kích hoạt.
- ADAPTER F.5 đang đọc tạm như sau:
  - Là yêu cầu: mục 2 (từng gạch đầu dòng, từng mắt xích "->"), mục 7, và chủ thể mà mục 1 gán việc.
  - Là thước đo: mục 5 (đo bằng phép 2) và mục 6 (bẫy phải tránh).
  - Không phải yêu cầu: mục 3 (dẫn chứng) và mục 4 (biến thể).
  - Trong một gạch "tên bước: các trường hợp", phải có tên bước; các trường hợp liệt kê là ví dụ, không phải danh sách đóng. Ví dụ `DNA-02.2`: "Hành động vật chất mang tính biểu tượng: Ném tiền xuống đất, hắt nước, xé nát tài liệu, nhét đồ vu khống".
- Cách đọc này nghiêng về phía **không** biến ví dụ thành bắt buộc (câu 4 của thẻ 03). Nhưng nó vẫn là cách đọc của workflow.
- Đề xuất: chủ dự án xác nhận cách đọc này. Hoặc thêm vào Phần II mục 5 của DNA một câu nói rõ vai trò của bảy mục. Nếu chủ dự án không xác nhận, bỏ đoạn đó khỏi ADAPTER F.5; khi đó mọi chỗ chưa rõ sẽ thành `cần xác minh`.
