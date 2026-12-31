# Bước 2 — Chia tập và ngân sách thời lượng

**Mục đích:** cắt các cụm thành tập khi dòng cảm xúc đã rõ, và thấy trước khi viết rằng truyện vừa thời lượng đích mà không phải nén các cụm quyết định thành một câu mỗi người.

**Đọc:** `01-story-design.md`, `characters.md`, `mechanics.md` (nếu có), `00-intake.md`, các file thể loại của bước này (`tools/dna.py stage-files <run> episode_plan`: theo vai trò, gồm trích nguyên văn các mục áp mọi tập của DNA chính và đồng chi phối và các mục trong `DNA-USE` của thiết kế).

## Ngân sách

- **Phút là chỗ để diễn, không phải nhãn chia đều.** Trên phim, thoại và hành động nối tiếp nhau: ở bốn phim đã làm, một phút giữ được khoảng bảy câu thoại cùng việc quanh chúng, và một cuộc đối đầu diễn trọn chiếm một phút rưỡi tới ba phút. Đó là số đo để hình dung, không phải hạn mức. Đích là thời lượng phim thật; con số ở đây là ước tính, cả phim có thể lệch 10%, nên để lại một khoảng trống dưới mức trên của đích.
- **Đong việc trước khi ghi phút.** Phút của tập là tổng phút các cảnh thật sự phải có trong nó, cộng từ dưới lên. Hình dung từng cảnh chạy trên màn hình: tình huống nào phải diễn ra trọn trước mắt người xem, điều gì chỉ cần một hình ảnh hay một câu đi kèm tình huống đó, điều gì có thể xảy ra giữa hai cảnh. Một cuộc đối đầu có người ép, người chịu, người xem và thế đổi đã đủ đầy một tập ngắn; ba nơi với ba việc trong hai phút chỉ còn là tóm tắt. Nhiều việc hơn chỗ: để một cảnh làm hai việc, cho việc phụ tới qua cảnh đang có, chuyển sang tập khác, hoặc bỏ. Không ghi phút thấp cho vừa tổng.
- Chia ngân sách theo **giá trị của từng tình huống**, không chia đều và không theo số lượt, số cụm hay số cam kết: khoảnh khắc đỉnh (bi kịch nền, cao trào, khoản trả lớn) cần đủ chỗ để được diễn (phản ứng, cái giá, người chứng kiến), và các cuộc đối đầu có sức ép thực sự cần chỗ để đi hết các lượt đã thiết kế, nên lập chỗ cho chúng trước, theo các khoản trả mà IDEA hứa của mọi DNA chính và đồng chi phối (bản đồ lời hứa, thẻ 01 "Phối hợp nhiều DNA"); hai khoản tranh cùng chỗ thì vai trò quyết thứ tự ưu tiên; cụm cầu nối ngắn. Không lập ngân sách sát mức trên của đích đến mức bước viết hay bước sửa phải bỏ lượt đối đầu để vừa.
- Từ ngân sách suy ra số tập (mỗi tập khoảng 1–3 phút). Số tập là kết quả, không phải đầu vào.
- Nếu các cụm đã chọn không vừa: bỏ hoặc gộp cụm yếu nhất, rút lượt lặp, địa điểm và sự việc chỉ để nối, trước khi làm nhẹ một khoảnh khắc đỉnh. Không giữ đủ cụm bằng cách cho mỗi cụm một lượt. Dài hơn không tự là hấp dẫn hơn. Nếu không vừa mà không bỏ cụm IDEA bắt buộc: dừng, báo chủ dự án.

## Quy tắc cắt tập (định dạng micro drama)

- Tập là điểm cắt bên trong cụm; một cụm có thể kéo qua nhiều tập.
- Mỗi tập: mở bằng diễn biến thật nối tiếp tập trước (không tóm tắt); giữa có thay đổi; cuối có một kết quả đáng hưởng hoặc một điều cụ thể đáng chờ. Không bắt buộc cliffhanger, nhưng không cắt ngay sau khi mọi thứ vừa được giải quyết (trừ tập cuối).
- Tập 1 giữ sức kéo mở phim mà thiết kế đã chọn (thẻ 01, tự kiểm "Mở phim"). Điểm cắt Ep1 chọn theo sức kéo cả hai đầu: một câu chờ mà người xem đã đoán chắc câu trả lời (ví dụ thể loại đã trả lời sẵn) kéo yếu hơn một khoản trả một phần cộng một câu hỏi mới.
- Tập cuối ưu tiên trả kết quả và dư âm, không mở sự kiện mới.
- Các tập không cần dài bằng nhau.

## Đầu ra: `02-episode-plan.md`

1. Bảng ngân sách: cụm → phút dự kiến → điều phải diễn ra trọn trong cụm (lý do nó cần ngần ấy chỗ).
2. Bảng tập: `| Ep | Cụm / lượt | Mở bằng | Thay đổi chính | Kết bằng (kết quả hoặc điều chờ) | DNA (mục) | Phút dự kiến | Cam kết (ID) |`; khi có `mechanics.md`, thêm cột `Cơ chế` ngay trước `Phút dự kiến` (cột phút phải đứng áp chót). Mỗi ô một câu; mô tả chức năng, không viết thoại. Không ghi độ dài hay độ ít của lời nói, phản ứng ("nói rất ít", "đáp một câu rồi đi"); ghi lượt và thế đổi. Cột `DNA (mục)` chỉ chứa mã mục của DNA đã nạp (cách nhau bằng dấu phẩy hoặc khoảng trắng; danh sách mã: `tools/dna.py sections <MÃ>`) mà cảnh của tập này phải thực hiện, lấy từ `DNA-USE` và mục `## DNA` của thiết kế; mã của DNA khác DNA chính viết có tiền tố, ví dụ `<MÃ>:A6`; để trống nếu tập không mang mục nào. Không viết lời giải thích vào ô này. Ở bước viết, nguyên văn các mục này được dán cạnh tập (`tools/dna.py bind`), nên đây là chỗ quyết định tập nào nhận chỉ dẫn nào của thể loại. Mã lạ làm bước viết dừng. Mỗi mã trong `DNA-USE` của thiết kế phải nằm ở cột này của ít nhất một tập, trừ các mục áp mọi tập của DNA chính và đồng chi phối (`python -B -I tools/dna.py lint-use <run>` kiểm; chế độ tự động: runner chạy cùng `mechanics.py lint` và giao lại đúng lỗi). Cột `Cơ chế`: mã `X#` (lần khai thác trả ở tập này), `M#.K#` (năng lực được dùng hay lộ), `M#.S#` (nấc phát triển) của `mechanics.md`; mỗi `X#` của bản đồ khai thác phải nằm ở ít nhất một tập (`python -B -I tools/mechanics.py lint <run>` kiểm; chế độ tự động: runner chạy và giao lại đúng lỗi cấu trúc nếu có).
3. Tổng: số tập, tổng phút dự kiến so với đích.
4. Cập nhật cột `Cluster/Ep` của bảng cam kết trong `01-story-design.md` thành số tập thật (đây là chỗ sửa duy nhất được phép trên file thiết kế ở bước này).

## Phần thể loại

Đọc mục "Bước 2" trong `ADAPTER.md` của từng DNA được nạp. Ngân sách giữ chỗ cho cốt lõi của DNA chính và DNA đồng chi phối, và cho các lần khai thác cơ chế mà thiết kế đã chọn.
