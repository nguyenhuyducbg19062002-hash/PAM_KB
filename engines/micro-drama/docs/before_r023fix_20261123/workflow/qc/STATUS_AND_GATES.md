# Trạng thái phát hiện, bảng phát hiện, khối Gate (nguồn duy nhất)

Áp dụng cho mọi thể loại, mọi bước kiểm (kiểm thiết kế, QC kịch bản, kiểm lại). Kế thừa nguyên tắc "sửa lỗi tại nguồn, không hoãn lỗi đã biết" của chuẩn QC đang dùng trong dự án (bản 09/11/2026, §8.1) và quy tắc vận hành pipeline cũ; không phụ thuộc thể loại.

## 1. Trạng thái

Phân loại theo nội dung thực tế và khả năng xác minh, không theo tên nhãn, không theo công sức sửa.

| Trạng thái | Khi nào | Xử lý |
|---|---|---|
| `phải sửa` | Có bằng chứng trong đầu ra hiện tại (cảnh, hành động, đối đáp, phản ứng; hoặc nhãn lệch cảnh) và sửa được ở bước này | Sửa đúng tầng trước khi chuyển bước. Cổng không mở khi còn mục này |
| `cần xác minh` | Chưa đủ thông tin để kết luận; ghi rõ bằng chứng còn thiếu. Nếu bằng chứng đã có trong đầu ra hiện tại thì phải tự kết luận, không dùng trạng thái này | Tính là còn mở. Báo cáo kiểm lại phải liệt kê lại mã này; nó chỉ đóng bằng `đã sửa` (đã bổ sung hoặc đổi nội dung) hoặc `đã kiểm` (đã xác minh là không lỗi, kèm bằng chứng). Không được hạ thành `lựa chọn sáng tạo` hay `kiểm ở bước sau` |
| `kiểm ở bước sau` | Chỉ đầu ra của bước sau mới đo được: ở thiết kế là thời lượng thật của tập, chất lượng thoại hoàn chỉnh; sau kịch bản là diễn xuất, giọng, dựng, camera, thời lượng bản render. Ô `Xử lý` ghi `Phép kiểm:`, `Tiêu chí:` và `Vì sao bước này không đo được:`. Ô `Bước kiểm` ghi nơi tiếp nhận. Mục chuyển giao xem "Chuyển bước" bên dưới | Không tính là đã sửa; không dùng để che lỗi văn bản đã thấy |
| `lựa chọn sáng tạo` | Khác khẩu vị nhưng bản hiện tại vẫn thực hiện lời hứa, không có tác động xấu đã chứng minh; ghi lý do. Với một khoảnh khắc yếu nhất: chỉ khi trả lời được người xem chờ gì, cảnh giữ mong chờ bằng gì, sau cảnh đổi gì (`GENERAL_QC.md` §0 bước 4). "Cần cho cú lật sau" không phải lý do | Không tạo việc sửa |
| `đã sửa` (chỉ ở báo cáo kiểm lại) | Nội dung trên màn hình đã đổi: phát hiện ở đâu → sửa file/đoạn nào → kiểm lại cảnh/cụm nào → tác dụng phụ | Đóng mục |
| `đã kiểm` (ở báo cáo kiểm lại; hoặc ở QC kịch bản cho mục O# mang sang từ kiểm thiết kế) | Một mục `kiểm ở bước sau` được kiểm ở bước chịu trách nhiệm và đạt, kèm bằng chứng: tập của mục gốc + trích nguyên văn từ kịch bản + vì sao đạt tiêu chí | Đóng mục |

- **Không có trạng thái hoãn** cho lỗi đã biết, dưới bất kỳ tên nào: Để sau, non-blocking, follow-up, polish later, theo dõi, tracking, Suggestion, Minor-defer… kể cả dưới dạng tiêu đề mục.
- Mục đã ghi `phải sửa` chỉ đóng bằng `đã sửa`. Người kiểm không tự hạ nó thành loại khác; nếu đổi nhận định thì giữ `phải sửa`, ghi lý do, để chủ dự án quyết.
- **Chuyển bước.** Một mục chỉ rời bước hiện tại bằng `kiểm ở bước sau`, và luôn giữ mã, phép kiểm, tiêu chí cùng nơi tiếp nhận.
  - Kiểm thiết kế chỉ giao cho bước 5–7 của workflow. Mọi mục đều phải qua QC kịch bản; không giao thẳng cho storyboard hay video.
  - QC kịch bản chỉ giao cho storyboard, render, video hoặc dựng, và chỉ giao phần mà riêng hình và tiếng mới đo được.
  - Những gì đọc được trên văn bản không được chuyển sang video: thoại, hành động, phản ứng, nhân quả, logic, liên tục, ai biết gì. Người kiểm phải tự kết luận các phần đó.
  - Nếu một mục có cả hai phần: kết luận phần văn bản dưới mã gốc, rồi mở mã mới `kiểm ở bước sau` cho phần còn lại. Hai dòng trỏ nhau bằng `liên kết: <mã>`.
  - `tools/gate.py carry <run>` liệt kê mọi mục đang chuyển bước và nơi tiếp nhận.
- Không biến nhận xét chủ quan thành lỗi: một mục chỉ là `phải sửa` khi nêu được cảnh, hành vi/chuyển biến bị thiếu, tác động lên người xem, và cơ chế DNA / cam kết IDEA / lời hứa / tiêu chí chung nào bị hụt. Khác khẩu vị, hay chỉ "chưa hợp lý ngoài đời" mà người xem vẫn hiểu nguyên nhân thắng–thua, không phải lỗi (`GENERAL_QC.md` §5).
- **Ưu tiên sửa** (xếp thứ tự, không để hoãn): mục làm hụt lời hứa cảm xúc của IDEA hoặc cam kết `outcome` / `assigned-step`; mục làm nguyên nhân thắng–thua khó hiểu; mục khiến cảnh quyết định không truyền được bằng hình và tiếng; rồi lỗi thể hiện; rồi liên tục/định dạng. Sửa kỹ thuật không được báo là tăng sức hút.

## 2. Bảng phát hiện (bắt buộc trong mọi báo cáo kiểm)

Đúng tiêu đề cột:

| Mã | Lớp | Tập/cảnh | Phát hiện và bằng chứng | Trạng thái | Xử lý / căn cứ | Bước kiểm |
|----|-----|----------|-------------------------|------------|----------------|-----------|

- `Mã`: `O1, O2…` ở kiểm thiết kế; `R1, R2…` ở QC kịch bản; báo cáo kiểm lại giữ mã cũ, mục mới tiếp số.
- **Mục mang sang**: mỗi mục `kiểm ở bước sau` của kiểm thiết kế (`tools/gate.py carry <run>`) có một dòng giữ mã O# trong bảng của QC kịch bản, trạng thái `đã kiểm` / `phải sửa` / `cần xác minh` (không `lựa chọn sáng tạo`, không hoãn tiếp). Cổng kịch bản đóng nếu thiếu dòng, hoặc dòng đóng mục không nêu tập của mục gốc và không trích nguyên văn được câu có thật trong tập đó. Đây là kiểm tra kỹ thuật, không chứng minh cảnh đạt tiêu chí.
- **Bảng bắt buộc của báo cáo kiểm đầu** (kiểm thiết kế, QC kịch bản): `## Sổ tổn thất và mong chờ`, `## Khoảnh khắc yếu và mạnh` (`GENERAL_QC.md` §0 bước 3b, 4) và `## Cú đảo chiều` (§1b), với đúng tiêu đề cột đã ghi ở đó. Mỗi dòng sổ ở mức `một phần` hoặc `bỏ quên`, mỗi khoảnh khắc yếu, và mỗi phép kiểm đảo chiều không `đạt` phải có `Mã` có thật trong bảng phát hiện. `tools/gate.py` kiểm các liên kết này, không chấm nội dung của chúng.
- `Lớp`: `1` (chuẩn chung `GENERAL_QC.md`) hoặc `2` (chuẩn của DNA). Một nguyên nhân chỉ một dòng; nếu nó chạm cả hai lớp ghi `1+2`.
- **Mọi** phát hiện nêu ở bất cứ đâu trong báo cáo đều có một dòng. Không có phát hiện thì để bảng trống. Ở báo cáo kiểm đầu, mỗi ô không trống của cột `Đoạn yếu nhất` / `Chỗ yếu nhất` trong bảng điểm ghi mã của dòng đó (`tools/gate.py` kiểm).
- Dòng `phải sửa`: ô `Phát hiện và bằng chứng` có `Hụt: …` (cơ chế DNA kèm số mục, cam kết C#, lời hứa, hoặc tiêu chí G#); ô `Xử lý / căn cứ` có `Tác dụng phụ: …` (bản sửa có làm yếu sức ép, đối đầu, nhân vật, hậu quả/kết quả không; nếu có thì giữ bằng cách nào). `tools/gate.py` kiểm hai nhãn này.
- `Xử lý / căn cứ`: sửa tối thiểu đúng tầng (`phải sửa`), bằng chứng còn thiếu (`cần xác minh`), phép kiểm + tiêu chí (`kiểm ở bước sau`), lý do (`lựa chọn sáng tạo`), bằng chứng đã sửa/đạt (`đã sửa` / `đã kiểm`). Lời thoại mẫu chỉ là gợi ý.
- `Bước kiểm`: chỉ cho `kiểm ở bước sau`; còn lại `—`.
- Sửa đúng tầng: thiếu một câu thì thêm câu; chỗ trả kết quả cần thêm người chứng kiến (khi DNA/lời hứa cần) hay một lượt giằng co thì sửa ở cấp cảnh/tập và bù bằng cắt chỗ khác; lỗi thiết kế sửa ở thiết kế. Ưu tiên cách sửa giữ hoặc tăng sức ép; không sửa bằng cách hạ độ gắt, thêm thủ tục hay giải thích khi một hành động sửa được.

## 3. Khối Gate (cuối mọi báo cáo kiểm)

```
## Gate
STANDARD-FILES: <dòng đầu nguyên văn của từng file chuẩn đã đọc, phân cách bằng " || ">
READ-COVERAGE: <các file truyện đã đọc trọn, ví dụ "01-story-design.md, characters.md, 02-episode-plan.md" hoặc "episodes ep01–ep20 (20/20)">
VERDICT: Đạt | Sửa cục bộ | Sửa cấu trúc | Chưa đủ dữ liệu
REQUIRED-OPEN: <số dòng `phải sửa` + `cần xác minh` trong bảng phát hiện của báo cáo này>
BLOCKING: none | <điều kiện chặn nào, lớp nào, nguyên văn>
```

`VERDICT: Đạt` chỉ khi `REQUIRED-OPEN` là 0 và `BLOCKING` là `none`. `tools/gate.py` đọc khối này và bảng phát hiện.

## 4. Vòng kiểm và điểm dừng

- Mỗi lượt QC: một vòng phát hiện, một vòng sửa có phạm vi, một lần kiểm lại **bởi chính người kiểm đó** trên đúng chuỗi bị ảnh hưởng và tác dụng phụ (có làm truyện khó hiểu hơn, giảm đối đầu, biến cao trào thành giải thích, làm yếu điểm Keep không).
- **Kiểm làm mềm** (mục `## Kiểm làm mềm` của báo cáo kiểm lại, bắt buộc khi có dòng `đã sửa`): với mỗi chỗ đã sửa, đặt bản trước (`backup-pre-design-fix/` hoặc `draft-1/`) cạnh bản sau và trả lời ngắn có trích dẫn: lực cản còn đáng sợ và nguy hiểm không; phía đối lập còn tạo sức ép thật không; nhân vật trung tâm còn đủ cơ hội chống trả và còn giữ hành động/câu then chốt ở bản lề không (sửa lỗi "ai biết gì" bằng cách cho họ một nguồn thông tin nhìn thấy được, không bằng cách chuyển câu then chốt sang người khác); lượt đối đầu còn đổi thế không; kết quả/cái giá còn đủ nặng và thỏa mãn so với lời hứa không; bản sửa có thêm quy tắc, thủ tục hay lời giải thích không, và nếu có thì một hành động, một câu đối đáp hay việc bớt quy tắc có làm được thay không (`GENERAL_QC.md` §5 điểm 4). DNA đã nạp có thể có danh sách riêng (mục F của `ADAPTER.md`). Bản sửa làm giảm các điều này mà không giải quyết được lỗi lớn hơn → một dòng `phải sửa` mới (mã mới). Đây là một mục trong báo cáo kiểm lại sẵn có, không phải vòng kiểm mới.
- Chỗ cắt vì thời lượng là một chỗ sửa: Kiểm làm mềm xét nó như mọi chỗ sửa khác. "Nằm trong thứ tự cắt đã duyệt" không phải lý do chấp nhận một chỗ làm yếu đối đầu hay cao trào.
- Không chấm lại toàn bộ để đuổi điểm, không tự sinh lỗi giả khi các mục đã xử lý.
- Phân tích sâu giới hạn ở 3–5 vấn đề ưu tiên cộng phần tốt cần giữ; giới hạn này không cho phép bỏ một phát hiện khỏi bảng.
- Còn mục mở sau lần kiểm lại → cổng đóng, dừng hỏi chủ dự án. Không mở vòng sửa thứ hai, không chuyển mục đó sang bước sau.
- Sau lần niêm phong cuối không sửa file truyện nữa; buộc phải sửa thì gửi đúng phần đó cho người kiểm và niêm phong tiếp, nếu không cổng đóng vì QC đã cũ.

## 5. Hai cổng là hai kết luận riêng

Kết luận nội dung của người kiểm (Đạt / Sửa cục bộ / Sửa cấu trúc / Chưa đủ dữ liệu) và kết quả `tools/gate.py` (mở/đóng) là hai thứ khác nhau. Cổng mở chỉ chứng minh thứ tự, nguồn gốc và rằng báo cáo đã niêm phong không còn mục mở. Không cổng nào, không con số nào chứng minh kịch bản hay.
