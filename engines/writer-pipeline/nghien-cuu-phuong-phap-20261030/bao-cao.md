# Báo cáo: cơ chế sáng tác micro drama Trung Quốc và cách thiết kế phim 30–40 phút

Ngày 30/10/2026. Thay cho nhiệm vụ rút gọn ba tập Heard, Chef, theo điều chỉnh của chủ dự án. Không sửa pipeline, không viết lại Heard, Chef, không tạo DNA, WF hay bộ quy tắc mới. Phần D là đề xuất để chủ dự án xét, chưa triển khai.

---

## 0. Nguồn, cách đọc, giới hạn

| Phim | File | Độ dài | Kiểm tra |
|---|---|---|---|
| **Lâm Nghị** (nghe tiếng lòng người và đồ vật) | `Kịch bản mẫu 1.txt` | 0:07 → 2:25:47 | Không lặp |
| **Giang Bắc** (người hái sơn hào được Sơn Thần truyền năng lực) | `Kịch bản mẫu 2.txt` (bản bổ sung) | 0:00 → 2:17:25 | Dòng 975–1946 chép lại nguyên văn dòng 2–973 (đã kiểm bằng `diff`). Phim thực chỉ có một bản |
| **Tiêu Chính** (bảo vệ giấu sức mạnh, hôn nhân hợp đồng) | `Kịch bản mẫu 3.txt` | 0:08 → 1:31:46 | Không lặp |

Ba file khác MD5, khác nhân vật, khác độ dài. Đây là ba câu chuyện riêng biệt.

**Cách đọc.**
- Mỗi phim được một agent đọc trọn và lập sơ đồ cụm sự kiện theo cùng một khuôn: thời gian, động cơ thỏa mãn, các lượt bên trong, cái được và cái còn chờ, phụ thuộc giữa các cụm.
- Với Giang Bắc, phim dùng làm ví dụ ở phần C, tôi tự đọc lại trục chính 4:47–47:48 và các mốc 1:00:35–1:01:35, 1:19:50–1:23:13, 1:31:24–1:36:39. Mọi mốc tôi đối chiếu đều khớp với sơ đồ.
- Lâm Nghị và Tiêu Chính tôi đã đọc trọn ở lần thử trước (tài liệu `method-test-heard-chef-20261030/01`). Các mốc chính của sơ đồ mới khớp với ghi chép đó.
- Sơ đồ đầy đủ của Giang Bắc ở [phu-luc-so-do-giang-bac.md](phu-luc-so-do-giang-bac.md). Sơ đồ hai phim còn lại được tóm trong báo cáo này.

**Giới hạn.**
- Transcript là phụ đề nhận dạng tự động: sai tên, không có hình, không có nhạc.
- Số lượt mỗi agent đếm theo độ chi tiết hơi khác nhau. Dùng các con số để so sánh tương đối, không nên coi là phép đo chính xác.
- Cả ba phim đều là nam chính có năng lực và gần như không thua thật. Mẫu cho kiểu nữ chính bị đánh gục ở giữa phim vẫn chưa có.

---

## A. Cơ chế sáng tác thực tế rút ra từ ba phim

### A.1. Mỗi phim bán một kiểu thỏa mãn khác nhau

| | Lâm Nghị | Tiêu Chính | Giang Bắc |
|---|---|---|---|
| **Vì sao muốn xem** | Biết trước: nghe tiếng lòng kẻ gian (15:28, 16:17, 33:37) nên chờ họ ngã. Bậc thang tiền 20.000 → 800.000 → 110 triệu → 5 tỷ → 5800 tỷ | Chờ người khác phát hiện anh là ai. Ba bí mật gieo trong 12 phút đầu: sức mạnh từ đâu, "tối hôm đó", có thai không | **Khám phá và tăng năng lực**: mỗi chuyến lên núi tìm thấy gì, đáng bao nhiêu. Thanh tiến độ Sơn Thần 1% → 100% |
| **Nhân vật chính mang lại** | Mồm mép, biết tuốt. Từ chối phần thưởng để tỏ ra hơn người (42:45). Cứu người yếu (cô Văn, Khả Hân) | Lười nhác rồi nghiền nát đối thủ ("chưa khởi động", 1:10:31). Trả lại đúng lời kẻ xấu (16:52 → 17:48). Trao quyền xử phạt cho vợ (18:33) | **Đứa con nghèo làm cha mẹ ngẩng mặt**: 10 vạn đặt lên bàn (6:09), nhà mới được làng khen (17:29). Giấu năng lực, nói "gặp may" (2:45, 7:48) |
| **Phản diện chủ yếu dùng** | Ném tiền, dán nhãn "ăn vạ", "trai bao". Tự đặt cược. Thua thì đổi luật, gọi chỗ dựa | Quỵt nợ, dọa người thân. Nói thẳng "tôi bắt nạt anh đấy" (37:21). Sa thải người bênh anh (36:53) | Khinh, cướp mối, phá ngầm, xúi đám đông, cuối cùng thuê giết. **Bạo lực đến muộn và không làm hại được ai** |
| **Ai chịu đau** | Hầu như không ai | Người anh bảo vệ: vợ, em vợ, cô nhi viện | Cha mẹ (bị chê nhà nát). Bắc mất thật đúng một lần: bị cắt hợp đồng (39:13) |

Hệ quả cho phương pháp: **không bắt đầu từ phản diện.** Bắt đầu từ việc phim bán cảm giác gì và cảm giác đó lặp lại ra sao. Giang Bắc cho thấy phản diện có thể chỉ là một trong ba động cơ:
- 10 phút đầu phim không có vòng "gây hại → đáp trả → phán quyết" nào trọn vẹn (sơ đồ mục 1).
- Phim vẫn có lực kéo nhờ chuỗi "tìm thấy → định giá thành tiếng → tiền mặt → cha mẹ phản ứng".
- Trong 6 phút đầu có đúng một va chạm: Trương chê nhà nát (4:47–5:20).

### A.2. Một sự kiện lớn được khai thác thành nhiều lượt

Đây là phát hiện quan trọng nhất. Các cụm gánh phim dài 7–16 phút, với 24–59 lượt đáng chú ý:

| Cụm | Phim | Thời lượng | Số lượt |
|---|---|---:|---:|
| Món nợ 20 triệu: Giám đốc Hồ, Lục gia | Tiêu Chính 8:49–20:05 | 11,3′ | ~30 |
| Họp báo vu khống | Tiêu Chính 44:50–52:13 | 7,4′ | ~24 |
| Nhà họ Chu trả thù | Tiêu Chính 1:03:20–1:14:43 | 11,4′ | ~32 |
| Sòng cược đá | Lâm Nghị 14:51–24:30 | 9,6′ | 27 (~8 cú lật) |
| Nhà họ Lạnh: cổ độc, đứa con giả | Lâm Nghị 29:28–44:59 | 15,5′ | 28 (~8 cú lật) |
| Lý Dương phá ngầm → ghi âm → cổ phần → nợ | Giang Bắc 31:04–47:57 | ~11′ | 49 |
| Phan Gia Viên: Lữ Nham đánh tráo | Giang Bắc 1:44:21–1:56:48 | 12,5′ | 59 |

Đọc kỹ các cụm này, phần sâu của một sự kiện được dựng bằng **năm loại lượt** xuất hiện lặp lại:

1. **Kẻ xấu tự đóng đường lui**, nên nhân vật chính có lý do chính đáng để đánh trả.
   - Tiêu Chính: vợ xin bỏ nợ, Lục gia đáp "vốn chẳng định trả" (15:01–15:05).
   - Lâm Nghị: quản lý sòng đổi luật "khách mới không được nhân đôi" (19:52), rồi rút súng (20:43).
2. **Bên mình yếu đi ngay giữa cuộc.**
   - Có người cùng phe trở mặt: Lưu Khải Minh xin theo Lục gia (15:23).
   - Có người cứu viện thất bại: nhà Thẩm rút người, bỏ Thẩm lại (1:08:22).
   - Đồng minh quay lưng: Trần Giao cắt hợp đồng, còn Lý Dương đứng ngay cạnh (39:13).
3. **Mỗi lần nhân vật chính đáp, kẻ xấu đổi vũ khí.** Họp báo Tiêu Chính có bốn vòng:
   - Biên lai bị gọi là "diễn kịch".
   - Có lịch sử quyên góp thì Hàng tự gọi ngân hàng, và ngân hàng xác nhận.
   - Hàng chuyển sang đòi A50, chuyên gia xác nhận.
   - Hàng bỏ chạy thì bị chặn bằng video.
4. **Phán quyết đến từ bên thứ ba hoặc một thứ ai cũng thấy**, không từ lời nhân vật chính:
   - bảng điện (Lâm Nghị 14:08)
   - chuyên gia nói một câu ai cũng hiểu: "tuổi sâm không đủ" (Giang Bắc 22:03)
   - bình thật đặt cạnh bình giả (Giang Bắc 1:51:44)
   - chính kẻ xấu tự đọc con số: "cổ tức 10% một năm là 20 tỷ" (Giang Bắc 46:45).
5. **Kẻ thua phản ứng thành nhiều nhịp**: chối, gọi chỗ dựa, van, đổ lỗi, thề trả thù.
   - Lý Dương: "chắc chắn là giả", xé giấy (47:01–47:39). Về sau mẹ hắn sang vay, dọa chết (1:00:35–1:01:35). Đến lúc mất nhà, hắn nói "tôi muốn hắn chết" (1:32:54).

Một cụm thiếu cả năm loại thì chỉ còn là một tình huống kể qua. Ví dụ là Heard, Chef cũ, tập 1: *"He doesn't. The line moves anyway."*

### A.3. Khán giả biết trước, nên mỗi lượt đều có mong chờ

- **Kẻ xấu nói kế hoạch cho đồng bọn hoặc người nhà nghe.** Giang Bắc dùng nhiều nhất:
  - mẹ con Lý bàn cướp mối (19:45)
  - bàn phá ngầm (31:04–31:40)
  - tự khoe "Trần Giao đúng là ngốc", và chính câu khoe ấy thành bằng chứng (41:09)
  - Từ tổng bàn chiếm mỏ (2:07:29).
- **Tiếng lòng** (Lâm Nghị): khán giả nghe chủ sòng nghĩ "con mồi béo" trước khi ván cược bắt đầu (15:28).
- **Cảnh nối cho thấy kẻ đứng sau** ngay sau mỗi trận thắng (Tiêu Chính 20:05, 41:12, 52:13, 1:14:43).
- **Lời thật bị cười trước, để dành cho cú lật.** Tiêu Chính tự xưng là chỉ huy lính đánh thuê, vợ cười (1:14:06). Đến 1:29:10, chính đoàn lính phe địch thuê về quỳ chào anh.

### A.4. Thông tin được nói thành tiếng hoặc đặt cạnh nhau cho dễ thấy

- **Con số nói to và leo dần.** Ở Giang Bắc: 2000 tệ/cân → 10 vạn → 570 vạn → 10 triệu → 38 triệu → 1 tỷ → 60 tỷ → 230 tỷ. Phim còn nói **giá chuẩn trước** để người xem tự so: "trị giá 40 tỷ" (1:12:09) rồi "cao hơn 20 tỷ" (1:14:45).
- **Chuyên gia nói một câu.** Không cần hiểu nghề, chỉ cần thấy ai phán và phán thế nào.
- **Người ngoài cuộc nói hộ cảm xúc**: dân làng "y như biệt thự trên tivi" (17:29), người qua đường "biết ai là người xấu" khi gấu chỉ đuổi Lý Dương (23:14).

### A.5. Thắng xong thì mở thêm một món nợ, kéo vào một phòng lớn hơn, hoặc cho phản diện lý do ra tay

- **Giang Bắc.** Vả mặt bằng tấm séc, rồi Bắc nói "lát nữa có người mang cơ hội" (18:28), và Trần Giao đến (18:34). Mẹ con Lý nghe được con số 10 triệu, liền bàn cướp mối (19:45).
- **Tiêu Chính.** Thắng Lục gia làm lộ A50. Thắng Hàng khiến hắn trộm A50. Phế Chu Ngạn Thanh thì cả nhà họ Chu vào cuộc.
- **Lâm Nghị.** Thắng sòng đá thì có lời tiên tri về nhà Lạnh, dẫn sang cụm nhà Lạnh.

### A.6. Người hùa là thước đo cảm xúc, và đổi phe bằng một hành động có người chứng kiến

- Đám đông đoán trước kết quả: "làm được 50 cái là cùng" (Tiêu Chính 1:53).
- Đổi phe bằng hành động mất mặt:
  - ba đại sư bỏ danh hiệu xin làm học trò (Lâm Nghị 55:35)
  - đám thợ săn quỳ "Thần núi tha mạng" rồi bỏ mặc Lý Dương (Giang Bắc 1:22:05–1:23:13)
  - khách dự tiệc chuyển từ chê sang tranh mua (Giang Bắc 59:25–59:52).
- Hoàng Diễm có ba trạng thái nhìn thấy được: khinh → bò → bị từ chối (Lâm Nghị 1:11:00–1:16:00).

### A.7. Phản diện leo thang bằng chiến thuật, không bằng độ tàn nhẫn

Lý Dương đi từ khinh → cướp → phá ngầm → xúi đám đông → thuê giết. Mỗi bậc là một **cách đánh mới**, mỗi bậc giải quyết trong 1–5 phút. Riêng phá ngầm kéo dài khoảng 10 phút.

Bạo lực thể xác chỉ xuất hiện ở bậc cuối và không làm hại được ai. Trước đó Bắc đã có thân thể đao thương bất nhập (1:35:38).

Ở cả ba phim, cái làm người xem ghét là **sự khinh miệt nói ra miệng, gian lận, cướp công và làm nhục trước đám đông**, không phải thương tích.

### A.8. Năng lực có giới hạn và đến đúng lúc bế tắc

Ở Giang Bắc, năng lực mới đến đúng lúc Bắc bế tắc:
- Ngự thú không điều khiển được gấu, Bắc phải dùng ong quấy (12:17–12:51).
- Đơn hàng tăng gấp bốn, Bắc lo rừng trụi, thì mốc 30% cho không gian sơn thần (35:10–36:42).
- Tìm nửa ngày không thấy tuyết liên thì có mốc 70% (1:35:10).

Bế tắc nhỏ không do phản diện tạo ra vẫn là xung đột: tiệm thuốc không đủ vốn mua sâm (13:43). Đây là nguồn xung đột thứ hai, nhẹ và rẻ, mà phim báo thù thuần không có.

### A.9. Chỗ ba phim yếu đi, cũng là bằng chứng

- **Lặp khuôn thắng.**
  - Lâm Nghị dùng hai lần màn "kẻ khinh gọi chỗ dựa, chỗ dựa quỳ trước Lâm", với cùng một Hàn Thiên Minh (1:42–1:45, 1:58–2:04).
  - Tiêu Chính dùng năm lần khuôn "khinh bảo vệ quèn → gọi người → bị đánh gục → quỳ".
  - Giang Bắc đòi cổ phần năm lần và có bốn lần đấu giá.
  - Phim giữ độ mới bằng cách đổi báu vật, đổi nơi chốn, đổi người phán xử, nhưng từ khoảng 1:24 xung đột vẫn thưa dần.
- **Món nợ chính không được trả trên màn hình.**
  - Lục Tử Ngang (Lâm Nghị) không có cú ngã cuối.
  - Lâm Lôi, người khởi đầu mọi chuyện ở Tiêu Chính, biến mất sau 52:41.
  - Kết cục của Lý Dương bị bỏ lửng ("kết cục tự anh gánh", 1:39:01).
- **Đoạn độn**: Lâm Nghị khoảng 20 phút, Giang Bắc 6 cụm độn hoặc gần độn, Tiêu Chính có cả tuyến Thẩm.

Bản ngắn phải tránh những chỗ này ngay từ thiết kế. Không được chép lại chúng.

---

## B. Chọn và giảm sự kiện mà không giảm cường độ

### B.1. Ba phim dài vì có nhiều cụm, không vì mỗi cụm sâu

| | Thời lượng | Số cụm | Cụm sâu (≥7′) | Cụm độc lập hoặc lặp, độn |
|---|---:|---:|---:|---|
| Lâm Nghị | 145′ | 19 | 9 (nhưng C10, C11, C16 phần lớn là độn hoặc lặp) | C8, C9, C10, C11, C12, C15, C16, C19 (khoảng 20′ độn thuần) |
| Tiêu Chính | 91′ | 17 + 2 cầu nối | 4 | Tuyến Thẩm (C5, C6, C10, C14, khoảng 20′), C4 |
| Giang Bắc | 137′ | 29 | 5 | Cụm 3, 10, 13, 14, 18, 19, 20, 25, 28; lặp ở 17, 24, 27 |

Hai agent đọc Lâm Nghị và Tiêu Chính **tự đề xuất** một bộ khung khoảng 35 phút gồm 5–7 cụm, mà không cần thống nhất với nhau:
- Tiêu Chính: C2 → C3 → (C7 + C8 + C9) → (C11 + C12) → C16.
- Lâm Nghị: C1 → C2 → C5 → (C7 hoặc C14) → C18, cộng thêm cú ngã của Lục mà bản gốc thiếu.

Cả hai đều giữ:
- một phản diện xuyên suốt
- 2–3 cụm sâu
- cụm mở đầu ngắn và gắt.

Cả hai đều bỏ:
- các cụm phản diện dùng một lần mà không mở món nợ nào
- các cụm lặp một kiểu thỏa mãn đã có
- tuyến chỉ cung cấp một cảm xúc mà tuyến khác đã có (ghen trong tuyến Thẩm, ghen đó có thể chuyển sang Hàng hoặc Chu).

### B.2. Heard, Chef: đo, không mặc định

Đo bằng `estimate_runtime.py` theo quy ước dự án:

| | Thời lượng | Đơn vị kể chuyện | Thời gian cho mỗi tình huống |
|---|---:|---|---|
| Heard, Chef cũ (20 tập, 71 cảnh) | 38,1′ | Khoảng 30 tình huống riêng, đếm theo Key Words của từng tập: walk-in hỏng, lương, crudo, dị ứng + khay, thử việc, tủ trống, ống ga, cà phê, chìa khóa, tin nhắn 11:40, công bố trước toàn bếp, bản tin, đổi khóa, tấm séc… | Khoảng 1,2′. Mỗi tập dài 1,1–3,1′ và chứa 2–3 tình huống. Màn làm nhục bắt buộc (tập 3, khay bẩn) chiếm một cảnh trong tập 2,6′ |
| Bản thử ba tập (`method-test…/03`) | 14,7′ | 3 tình huống | Khoảng 5′, mỗi tình huống 10–15 lượt đổi thế (đếm ở `method-test…/04 §2.2`) |
| Cụm sâu của phim mẫu | — | — | 7–16′, 24–59 lượt |

Từ số liệu này có thể nói:

- **Heard, Chef cũ không nhiều sự kiện hơn phim mẫu.** Phim mẫu có 17–29 cụm. Điểm khác là phim mẫu có 90–145 phút cho số cụm đó. Heard, Chef chia 38 phút cho khoảng 30 tình huống, nên không tình huống nào có chỗ cho năm loại lượt ở A.2. Bằng chứng nằm ngay trong cảnh: tập 1 cảnh 1 kết thúc xung đột bằng một câu mô tả, còn tập 3 cảnh 3 (khay bẩn) chỉ có tranh luận, không có lượt kẻ xấu đổi vũ khí.
- **Bản thử dài hơn là vì nó thêm đúng những lượt phim mẫu dùng**:
  - món cược (kẻ khinh tự đặt cược)
  - Kim và Rico chống lại ngay giữa màn chứng minh (lực cản trong cảnh)
  - Theo nói thật rồi bị phạt (sức ép đổ lên người được bảo vệ)
  - Grant đổi vũ khí bốn lần trong một cảnh
  - cái bẫy khán giả được thấy trước.

  Ở độ sâu khoảng 5 phút một cụm, bản thử mới đi được nửa đường tới các cụm sâu của phim mẫu.
- **Kết luận đúng không phải là cắt những lượt đó.** Kết luận đúng là phim 30–40 phút chỉ chứa được khoảng 6–9 cụm. Danh sách sự kiện phải được chọn cho quy mô đó **từ đầu**. Pipeline cũ chọn số tập (20) trước, rồi đổ sự kiện vào từng tập dài 1–3 phút. Thứ tự đó tự động tạo ra khoảng 30 tình huống nông.

### B.3. Cách chọn cụm cho phim 30–40 phút

**Bước 1. Liệt kê nhiều cụm ứng viên hơn mức cần**, rồi chấm từng cụm bằng năm câu hỏi:

| Câu hỏi | Giữ khi |
|---|---|
| Cụm này mở hay trả **món nợ xuyên phim**? | Có |
| Cụm này **thay đổi một trạng thái kéo dài**: tiền, năng lực, quan hệ, vị thế, người hùa đổi phe? | Có |
| Cụm này dùng **kiểu thỏa mãn đã có** ở cụm trước, cùng người phán, cùng cách thắng? | Không |
| Cụm sau có **cần** cụm này không? | Có, hoặc cụm này là đỉnh cuối |
| Phản diện của cụm là **dùng một lần**? | Chỉ giữ khi cụm mở ra một căn phòng mới và nuôi trục chính |

**Bước 2. Gộp những cụm cùng chức năng.** Ví dụ từ ba phim:
- Tiêu Chính: gộp bài kiểm tra (C1) vào cụm đòi nợ (C3); gộp bỏ thuốc (C11) với nhà họ Chu trả thù (C12).
- Giang Bắc: gộp Trương sang vay với nhà bị siết; gộp đám thợ săn với băng sát thủ (phần C).

**Bước 3. Chia thời lượng theo nhu cầu của từng cụm**, không chia đều:
- 2–3 **cụm sâu**, mỗi cụm 6–9 phút, đủ năm loại lượt ở A.2
- 3–5 **cụm vừa**, mỗi cụm 2,5–5 phút, có ít nhất bị khinh hoặc bế tắc → đáp → phán → hệ quả
- **cầu nối** dưới 1,5 phút, chỉ để gieo nợ hoặc cho thấy kẻ đứng sau.

**Bước 4. Dời năng lực và tiết lộ tới đúng lúc bế tắc.** Một năng lực hay một bí mật không giải quyết bế tắc nào thì bỏ.

**Bước 5. Trả món nợ chính trên màn hình**, có phản ứng của kẻ thua. Cả ba phim mẫu đều hụt ở điểm này (A.9).

**Bước 6. Tập là điểm cắt bên trong cụm, không phải một sự kiện.**
- Một cụm sâu 8 phút có thể kéo qua 3–4 tập.
- Cắt tập ở lượt kẻ xấu vừa tăng sức ép, hoặc ở lượt nhân vật chính vừa nhận ra điều gì, không cắt ở lượt đã giải quyết xong.
- Như vậy không cần tạo thêm sự kiện mới mỗi lần chuyển tập.

### B.4. Lượt nào không được cắt khi rút gọn

Ba agent độc lập cùng chỉ ra các nhịp xương sau. Gộp lại:

1. **Lời khinh có giá và người khinh tự đặt nó lên bàn.** Lâm Nghị: ném 20 tệ (0:29). Tiêu Chính: cược 500 tệ (1:15). Giang Bắc: khoe nhà 60 vạn (4:47–5:20).
2. **Kẻ xấu đóng đường lui** (Tiêu Chính 15:05) **hoặc đổi luật khi thua** (Lâm Nghị 19:52).
3. **Người phe mình trở mặt, hoặc mất thật một lần.** Tiêu Chính: Lưu Khải Minh bán đứng (15:23). Giang Bắc: bị cắt hợp đồng, mất mát thật duy nhất của Bắc, có món nợ dài nhất phim (37:42–40:27).
4. **Chính miệng kẻ xấu thành bằng chứng hoặc thành phán quyết.** Giang Bắc: ghi âm (41:09) và Lý tự tính cổ tức (46:45). Tiêu Chính: Hàng tự gọi ngân hàng (48:59).
5. **Trả lại đúng thứ kẻ xấu đã dùng.** Tiêu Chính: hai lựa chọn được trả ngược (17:48). Giang Bắc: Lý mất đúng căn nhà từng khoe (1:32:15). Tiêu Chính: lời thật bị cười rồi được chứng minh (1:14:06 → 1:29:10).
6. **Thắng xong lại mở rủi ro mới.** Lâm Nghị: bà kế tự thú nhưng giữ thuốc giải làm con tin (35:20–36:40). Tiêu Chính: tuyên bố anh đã chết, rồi anh bước vào (1:09:12–1:09:38).

Những thứ có thể cắt khi rút gọn:
- lượt lặp lời chê (cùng một nhãn nói lần thứ ba)
- màn trình diễn không có người chống, như phần đua xe của Tiêu Chính (25:46–30:57)
- cảnh độn tình cảm hoặc hở da thịt
- báo cáo con số không đổi trạng thái gì.

---

## C. Ví dụ: Giang Bắc tinh gọn còn khoảng 37 phút

Chọn Giang Bắc vì phim này khó rút nhất: lực kéo không chỉ đến từ báo thù. Bản ngắn phải giữ được cả ba động cơ:
1. Khám phá và tăng năng lực.
2. Tiền và gia đình đổi đời.
3. Món nợ Lý Dương.

Đây là sơ đồ cấu trúc, không phải kịch bản. Số cụm gốc theo phụ lục. Số phút là ngân sách dự kiến cho bản ngắn, không đo trên video.

### C.1. Các cụm giữ lại

| # | Cụm (nguồn) | Phút | Động cơ | Các lượt phải có trong cụm | Khán giả được gì / còn chờ gì |
|---|---|---|---|---|---|
| 1 | **Truyền thừa và món hàng đầu** (Cụm 1, rút gọn) | 0–2,5 | Khám phá, năng lực, tiền | Núi hiểm, nhà nghèo → Sơn Thần chọn → thử xuyên thấu → tự định giá thành tiếng → người hái khác ghen "may mắn", Bắc giấu năng lực → chủ buôn tranh giá → cầm tiền | Năng lực thật, tiền thật. / Tiền dùng vào việc gì? |
| 2 | **Nhà nát và lời thề** (Cụm 2, giữ nguyên) | 2,5–4 | Bị khinh, gia đình | Trương chê nhà nát, khoe nhà 60 vạn của con → Bắc đáp, bị gạt "vận may" → cha mẹ bị nhục → lời thề "nhà đẹp nhất làng" → 10 vạn đặt lên bàn | Cha mẹ sững sờ. / **Món nợ đầu tiên**: Trương phải thấy |
| 3 | **Sâm trăm năm** (Cụm 4, rút gọn) | 4–7,5 | Năng lực có giới hạn, bế tắc nhỏ, tiền | Mốc 1% ngự thú → gấu không nghe lệnh (giới hạn) → mẹo dùng ong → đào được sâm → tiệm không đủ vốn (bế tắc không do phản diện) → ông Trần thẩm định, 570 vạn | Con số lớn. / Đem về đâu? |
| 4 | **Tấm séc trước mặt mẹ con Lý** (Cụm 5, giữ gần nguyên) | 7,5–10 | Vả mặt, gia đình | Mẹ con Lý chê "nhà hái thuốc đòi xây nhà" → Bắc thách → rút séc → "sao có thể" → nhà mới, dân làng khen → Trương rủa "trắng tay, đi ăn xin" → Bắc: "lát nữa có người mang cơ hội" | Món nợ 1 được trả. / Chứng minh không chỉ "gặp may"? |
| 5 | **Mối sâm đỏ và cú cướp "ai đào trước"** (Cụm 6, rút gọn) | 10–15 | Bị cướp rồi đòi lại, tiền | Trần Giao tìm tới, 10 triệu → **mẹ con Lý bàn cướp, khán giả nghe** → lên núi, người của Lý chặn "Dừng tay", viện luật núi → Lý khoe công ty, chê "thằng nhà quê" → Trần Giao tự phán sâm của Lý kém chuẩn → gấu chỉ đuổi Lý, người ngoài "biết ai là người xấu" → Bắc thành nhà cung cấp → cha mẹ mừng | Lý bẽ mặt, có hợp đồng. / Lý sẽ trả đũa |
| 6 | **Đơn hàng tăng, bế tắc nguồn hàng** (gộp gieo mầm của Cụm 9 với Cụm 8, bỏ Cụm 7) | 15–18 | Năng lực đến lúc bế tắc, khám phá | **Lý nói kế phá ngầm cho mẹ nghe**: đợi lúc họ đắc ý nhất → đơn tăng gấp bốn, lo núi trụi, lo vận chuyển → mốc 30%: không gian cất trữ, cây lớn nhanh → bế tắc được giải → tìm ra loài hoa quý Trần Giao từng nhờ, giữ làm quà | Bắc ở đỉnh. / **Khán giả biết bẫy sắp sập, Bắc chưa biết** |
| 7 | **Phá ngầm và đoạn ghi âm** (Cụm 9, cụm sâu nhất) | 18–26 | Mất thật, đòi lại, vả mặt, tiền | Kẻ giả người giao hàng → lễ tân lạnh nhạt (báo trước) → Lý ngồi sẵn trong văn phòng → Trần Giao cắt hợp đồng, dọa luật sư → Lý châm "đi hái thuê" → **Bắc rời đi, mất thật** → Bắc tính kế, sai thú bám theo → Lý tự khoe với mẹ "Trần Giao ngốc" → Trần Giao nghe, tự trách → đối thủ tới giành nhà cung cấp, giá leo 2–3 nấc → Bắc đòi làm cổ đông, đối thủ rút → Trần Giao xin lỗi, Bắc tặng hoa quý, nhận 10% → Lý tới chế "căn nhà sắp phải đền" → Bắc đưa hợp đồng, **Lý tự đọc ra 20 tỷ/năm** → "chắc chắn là giả" → hóa đơn bồi thường 38 triệu, hạn 15 ngày | Đảo ngược lớn nhất. / **Hạn nợ của Lý** treo lơ lửng |
| 8 | **Bữa tiệc ở kinh đô** (Cụm 12, rút gọn; 20 giây phát hiện phỉ thúy lấy từ Cụm 11, bỏ rồng) | 26–30 | Phòng lớn hơn, kẻ khinh mới tự đặt cược, tiền | Bắc thấy khối phỉ thúy trong vách núi → được mời vì là cổ đông → giới thượng lưu chê "nhà quê", chê nhà họ Trần suy tàn → Bắc nói có khối lớn, bị gọi "khoác lác" → đặt giá 100 triệu, bị nói "đi cướp còn hơn" → cắt đá tại chỗ, ông Kim phán → người chê quay sang tranh mua, giá lên 1 tỷ → **Bắc bán cho người tin mình từ đầu** | Bị khinh ở phòng to nhất vẫn thắng, và thấy được tính cách của Bắc. / Tin 1 tỷ về tới làng |
| 9 | **Lý mất nhà** (gộp Cụm 13 và 21, cụm vừa) | 30–32,5 | Kẻ thù sa sút theo từng bậc | Trương làm loạn đòi vay, dọa chết ngay trong nhà Bắc → bị từ chối thẳng → hạn nợ đến, nhà Lý bị siết, Lý kêu "đây là nhà tôi" → Lý đổ hết cho Bắc, "tôi muốn hắn chết" → thuê băng cầm dao, **xúi thợ săn trong làng** cùng lên núi cướp | Lý mất đúng căn nhà hắn từng khoe ở cụm 2. / Hắn sẽ làm đến đâu? |
| 10 | **Trận trên núi** (gộp Cụm 18 và 23, cụm sâu) | 32,5–36 | Đe dọa an toàn, người hùa đổi phe, năng lực đến lúc cần | Thú báo tin → Bắc dựng sông và sói chặn đường → **thợ săn quỳ "thần núi tha mạng", bỏ mặc Lý** → băng xông lên, dao chém xuống → mốc 70% thân thể sơn thần đến đúng lúc, dao không vào → Lý vẫn ngoan cố, đổ lỗi → Bắc nói thẳng điều Lý ghen → băng khai Lý sai khiến → **hậu quả của Lý hiện trên màn hình** (bản gốc để mơ hồ ở 1:39:01, bản ngắn phải trả rõ) | Kẻ thù chính ngã hẳn, đám hùa cuối cùng rời hắn. / — |
| 11 | **Kết** (Cụm 29, rút gọn) | 36–37 | Gia đình, năng lực trọn vẹn | Cha mẹ trong ngôi nhà, cả làng nể → Sơn Thần 100%: sứ mệnh là bảo vệ ngọn núi, nối với trận ở cụm 10 | Lời thề cụm 2 trọn vẹn |

### C.2. Các cụm bỏ và vì sao không mất sức hút

| Bỏ | Lý do | Mất gì |
|---|---|---|
| Cụm 3 (lên núi cùng cha) | Lặp khuôn của Cụm 1: tìm thấy, định giá, tiền, cha mẹ choáng | Nhịp cha nghi rồi tin (6:50–7:03). Có thể nhét 10 giây vào cụm 3 nếu cần |
| Cụm 7 (cứu Trần Giao khỏi gấu, mốc 10%) | Gấu đã dùng hai lần (cụm 3, 5). Lòng tin của Trần Giao đã có qua cha cô và chất lượng hàng | **Món ơn cứu mạng làm cú trở mặt ở cụm 7 đau hơn.** Đây là tổn thất thật. Có thể giữ bản 40 giây nếu ngân sách cho phép |
| Cụm 8 phần sóc, Cụm 10, 14, 19 | Độn hoặc cầu nối không đổi trạng thái gì | Không đáng kể |
| Cụm 11 phần rồng | Rồng chỉ dùng để dọa ở cụm sau. Thân thể sơn thần và thú đã làm việc đó | Một hình ảnh lạ mắt |
| Cụm 15, 16 (bám đuôi, gỗ sét) | Động cơ của Lý đã có từ tin 1 tỷ và căn nhà mất | Năng lực nói chuyện với cây |
| Cụm 17, 20, 24 (đấu giá gỗ, hang phỉ thúy, tuyết liên) | **Lặp khuôn** "bị nghi → chuyên gia → giá leo → đòi cổ phần" đã dùng ở cụm 7 và 8 | Quy mô tiền leo tới mức cả nước. Cảnh cha mẹ ăn tuyết liên (động cơ gia đình) |
| Cụm 25 (Phan Gia Viên, Lữ Nham) | Cụm rất giàu lượt (59) nhưng **độc lập**: phản diện dùng một lần, không cụm sau nào cần | Màn đánh tráo có khán giả thấy trước. Đây là **ứng viên tốt cho một phim ngắn khác**, không phải phần cần giữ ở phim này |
| Cụm 26–28 (mỏ, đấu thầu, Từ tổng) | Phần Từ tổng lặp Cụm 18 (kẻ vào núi bị thiên nhiên dọa chạy). Con số cấp quốc gia làm mất chất gia đình | Đích "giàu nhất thế giới" |

**Vì sao bỏ mà sức hút còn:**
- Mỗi động cơ của phim gốc vẫn còn ít nhất hai lần, ở năm căn phòng khác nhau:
  - khám phá: cụm 1, 3, 6, 8
  - năng lực: cụm 1, 3, 6, 10
  - tiền: cụm 1, 3, 4, 5, 7, 8
  - gia đình: cụm 2, 4, 5, 11
  - bị khinh rồi vả mặt: cụm 2, 4, 5, 7, 8
  - năm căn phòng là chợ, tiệm thuốc, văn phòng, tiệc kinh đô, núi.
- Mất mát thật duy nhất của phim vẫn ở nguyên chỗ (cụm 7).
- Phần bị bỏ chủ yếu là các lần lặp, các phản diện dùng một lần, và quy mô tiền leo tiếp.

**Cái giá phải chấp nhận:**
- Cảm giác phát tài không giới hạn của nửa sau phim gốc.
- Sự đa dạng của báu vật.

### C.3. Các cụm nối với nhau thế nào

```
(2) Trương chê nhà ──nợ──► (4) tấm séc ──► Trương rủa ──► (5) Trần Giao tới + Lý nghe được 10 triệu
                                                                    │
(1)(3)(6) năng lực tăng dần, mỗi mốc giải một bế tắc ────────────────┤
                                                                    ▼
          (6) Lý bàn kế, khán giả biết ──► (7) mất thật → ghi âm → 10% → Lý nợ 38 triệu
                                                                    │
                       (8) tiệc kinh đô, 1 tỷ ──► tin về làng ──────┤
                                                                    ▼
                         (9) hạn nợ, Lý mất đúng căn nhà từng khoe ──► thuê băng, xúi thợ săn
                                                                    ▼
                         (10) núi: người hùa bỏ Lý, dao không vào, Lý ngã ──► (11) nhà, núi, cha mẹ
```

Mỗi trận thắng của Bắc là nguyên nhân trực tiếp của đòn kế tiếp của Lý:
- 10 triệu dẫn tới cướp mối.
- Hợp đồng dẫn tới phá ngầm.
- 10% cổ phần dẫn tới món nợ.
- Tin 1 tỷ cộng căn nhà mất dẫn tới thuê giết.

Tuyến năng lực chạy song song. Mỗi mốc cho Bắc công cụ để đứng ở bậc sức ép tiếp theo.

### C.4. Bản ngắn có nhịp nào phim gốc chưa có

1. Kết cục của Lý hiện trên màn hình (cụm 10).
2. Thân thể sơn thần đến đúng lúc dao chém xuống. Ở phim gốc, năng lực này đến lúc đang tìm hoa.
3. Đám thợ săn, tức đám hùa của Lý, nằm trong trận cuối. Ở phim gốc, họ ở một cụm riêng, cách trận cuối 14 phút.

Cả ba thay đổi đều là dời chỗ, không thêm sự kiện mới.

---

## D. Đề xuất phương pháp sáng tác cho IDEA mới

Đây là đề xuất, chưa triển khai và chưa chứng minh trên một phim hoàn chỉnh. Thứ tự dưới đây đảo ngược thứ tự của pipeline cũ: chọn số tập sau cùng, không chọn trước.

### D.1. Từ IDEA tới lời hứa (một trang)

1. **Động cơ thỏa mãn chính** (1–2 cái), ví dụ khám phá và đổi đời, bị khinh rồi vả mặt, bảo vệ người yếu, lộ thân phận, đòi lại thứ bị cướp, tình cảm có giá. Ghi cảm giác đó lặp lại bằng hành động gì trên màn hình, và bao lâu một lần.
2. **Món nợ xuyên phim**: ai khinh, khinh bằng câu gì, tự đặt món gì lên bàn, và cảnh nào trả đúng món đó trên màn hình. Món nợ phải được gieo trong 2–5 phút đầu.
3. **Nguồn xung đột thứ hai không phải phản diện**: bế tắc nghề, giới hạn năng lực, thiếu tiền, thời hạn. Đây là bài học từ Giang Bắc. Nguồn này giúp phim không thành một chuỗi bắt nạt nối tiếp.
4. **Danh sách CẤM của IDEA** được dịch ra thành cách phán quyết được phép. Ví dụ Heard, Chef cấm hợp đồng và camera, nên phán quyết phải là khách, món ăn, sự phối hợp, lựa chọn của đồng nghiệp.

### D.2. Nhân vật, thiết kế cùng lúc với cảnh đối đầu

Với mỗi người gây sức ép, ghi:
- cái nhãn họ dán lên nhân vật chính
- món họ tự đặt cược hoặc chỗ dựa họ khoe
- **thang chiến thuật**: khinh → cướp → phá → mua người → đe dọa. Thang này leo bằng cách đánh, **không leo bằng mức tàn nhẫn hay thương tích**
- cảnh họ mất đúng món đó, và phản ứng thành nhiều nhịp khi mất.

Với mỗi người hùa: một kiểu phản ứng lặp lại để khán giả nhận ra, và một hành động đổi phe có người chứng kiến.

Với đồng minh: một lần trở mặt hoặc một lần cứu không thành.

Hồ sơ tính cách chỉ viết vừa đủ để diễn. Giọng nói của phản diện quyết định bằng hành vi trong cảnh, không bằng tính từ trong hồ sơ.

### D.3. Cấu trúc: chọn cụm trước, chia tập sau

1. Liệt kê 12–15 cụm ứng viên.
2. Chấm bằng năm câu hỏi ở B.3 bước 1.
3. Gộp những cụm cùng chức năng.
4. Chọn 6–9 cụm cho phim 30–40 phút: 2–3 cụm sâu, 3–5 cụm vừa, cầu nối ngắn.
5. Viết **bảng nối** như C.3: thắng ở cụm N là nguyên nhân đòn của phản diện ở cụm N+1, kèm câu "khán giả được gì / còn chờ gì" sau mỗi cụm.
6. Kiểm lặp: không hai cụm nào cùng người phán và cùng cách thắng. Phải đổi phòng, đổi người phán, đổi kiểu thắng (năng lực, lời nói dối tự sụp, người hùa đổi phe, từ chối, lựa chọn tập thể).

### D.4. Bên trong từng cụm: viết chuỗi lượt trước khi viết cảnh

Với mỗi cụm, viết danh sách lượt theo dạng "ai làm gì, thế đổi ra sao". Cụm sâu khoảng 15–30 lượt, cụm vừa khoảng 6–12 lượt.

Cụm sâu phải có đủ năm loại lượt ở A.2:
1. Kẻ xấu đóng đường lui hoặc đổi luật.
2. Bên mình yếu đi.
3. Kẻ xấu đổi vũ khí mỗi lần bị đáp.
4. Phán quyết từ bên thứ ba hoặc thứ ai cũng thấy.
5. Kẻ thua phản ứng thành nhiều nhịp.

Ghi rõ lượt nào khán giả biết trước nhân vật, và biết bằng cách nào: kẻ xấu nói kế hoạch, hoặc một cảnh nối.

**Chỉ sau bước này mới chia tập.** Mỗi tập cắt ở một lượt kẻ xấu vừa nâng sức ép, hoặc một lượt nhân vật chính vừa nhận ra điều gì. Số tập là kết quả của số lượt cộng ngân sách thời lượng, không phải con số định trước.

### D.5. Cảnh và lời thoại

- Mỗi câu thoại làm ít nhất một việc: đặt hoặc nâng món cược, đổi thế, hoặc phán. Câu chỉ giải thích thì đổi thành hành động hoặc bỏ.
- Thông tin quyết định được **nói to bằng con số**, **phán bằng một câu** của người không có lý do bênh nhân vật chính, hoặc **đặt cạnh nhau** để mắt thấy. Không nằm trong giấy tờ phải đọc.
- Kẻ xấu nói kế hoạch cho đồng bọn nghe thay cho tiếng lòng. Ở bối cảnh phương Tây nên dùng cách này: cuộc gọi, người thân, trợ lý. Không nên dùng giọng đọc nội tâm liên tục, trừ khi thể loại có yếu tố siêu nhiên.
- Người ngoài cuộc nói hộ cảm xúc bằng một câu ngắn.
- **Kiểm "tắt tiếng"**: tắt hết lời thoại, người xem có còn theo được ai đang thắng và ai đang mất không?

### D.6. Kiểm sau khi viết

1. Đọc lại chuỗi nhân quả sau mỗi lần cắt. Lần thử trước có hai lỗi phát sinh đúng ở bước cắt (`method-test…/04 §6.2`).
2. Sổ nợ: món nợ nào đã mở mà chưa trả trên màn hình?
3. Kiểm lặp khuôn thắng.
4. Đọc mù A/B bằng một agent không viết kịch bản, như lần thử trước. Không thay việc này bằng điểm QC.

### D.7. Áp dụng cho bối cảnh phương Tây

| Thứ phim Trung Quốc dùng | Bản tương đương phương Tây |
|---|---|
| Sĩ diện gia đình trước cả làng | Cha mẹ trước hàng xóm, quê nhà, đồng nghiệp cũ, nhóm phụ huynh |
| Cược công khai | Cá cược trong chỗ làm, lời thách trước nhóm, cược trên mạng xã hội |
| Chuyên gia phán | Nhà phê bình, thanh tra, người mua, giám khảo, khách VIP |
| Con số tiền | Lương, hóa đơn, giá thầu, số follower, điểm đánh giá |
| Tiếng lòng | Kẻ xấu nói ra với người thân cận. Hoặc một chi tiết hình ảnh khán giả thấy trước |

Cần dè chừng: hóa đơn luật sư hay hợp đồng làm phán quyết (Giang Bắc 46:36–47:39, Tiêu Chính 50:21). Nhiều IDEA phương Tây, trong đó có Heard, Chef, cấm loại phán quyết này. Phải thay bằng phán quyết của người, như mục D.1.4.

### D.8. Bước tiếp theo đề xuất (chờ chủ dự án quyết)

1. Thử phương pháp trên một IDEA **mới**, khác Heard, Chef về tình tiết và nhân vật. Chỉ làm tới bảng cụm, bảng nối và chuỗi lượt của 2 cụm sâu, rồi để chủ dự án đọc trước khi viết cảnh.
2. Nếu bảng cụm đạt, viết đúng một cụm sâu thành kịch bản hoàn chỉnh (chia 2–4 tập), đo thời lượng và đọc mù.
3. Chỉ sau đó mới cân nhắc đóng gói thành quy trình.

---

## Ghi chú về các kết quả cũ

- Năm tài liệu trong `method-test-heard-chef-20261030/` giữ nguyên, không sửa.
- Bản nháp rút gọn ba tập (dở dang, chưa đo, đã dừng theo điều chỉnh) nằm ở scratchpad của phiên này, thư mục `short/`. Bản nháp đó không thuộc báo cáo này.
