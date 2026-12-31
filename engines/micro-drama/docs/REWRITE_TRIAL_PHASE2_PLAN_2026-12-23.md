# Phương án thử nghiệm giai đoạn 2 (23/12/2026)

**Trạng thái:** chủ dự án duyệt phương án một nhánh, trần 65 USD. Bước 1 đã chạy hai lượt và đạt (mục 8, 9). Chưa chạy phim, chờ IDEA mới. Pipeline chính thức chưa đổi.

## 1. Vì sao Design QC để lọt lỗi

Tôi đối chiếu báo cáo kiểm thiết kế của sáu phim với các lỗi còn sót trong kịch bản. **Người kiểm thiết kế đã thấy một phần các lỗi đó, nhưng xếp là `NOTE`.** NOTE chỉ là thông tin cho người viết, không ai phải xử lý.

| Phim | Design QC đã ghi | Lý do cho qua | Kết quả |
|---|---|---|---|
| r102 O8 | Beatrice biết những gì, từ đâu? | "giải được bằng một cử chỉ hoặc một câu" | Lỗi "ai biết gì" lọt tới kịch bản |
| r102 O6 | Số phận cửa hàng của Vanessa không được nói | "người viết có thể…" | Ep14 vẫn chưa nói rõ |
| r105 O8 | Walter tìm ra Leon bằng cách nào? | "mỗi câu một chi tiết… là xong" | Không tập nào nhận việc này |
| r103 O9 | Evelyn mất gì? Không ai nhìn bà | "một ánh nhìn hay một câu ngắn… là đủ" | Vẫn thiếu |

Thẻ 03 hiện hành cho phép đúng cách lập luận này: người viết giải được bằng một câu thì là NOTE. Đó là chỗ sửa chính.

Phần còn lại là lỗi Design QC **không thấy**, ví dụ tấm séc không gắn với chữ ký (r102) và các khoản cọc chưa rõ (r201). Câu hỏi 6 hiện chỉ xét cách thắng cuối phim, không xét từng bước ngoặt.

## 2. Thay đổi cụ thể

Sáu file, tăng 2.936 byte (1,7% bộ thẻ, đã gồm câu thêm ở mục 9). Không thêm agent, công đoạn, vòng QC, bảng hay trạng thái. DNA và công cụ giữ nguyên. Thẻ nạp, thiết kế, chia tập và viết cũng giữ nguyên.

### Design QC và sửa thiết kế

| # | File | Hiện nay | Bản thử |
|---|---|---|---|
| 1 | Thẻ 03, FAIL hay NOTE | Người viết giải được bằng một câu hay cử chỉ → NOTE | Hỏi: **nếu người viết không làm gì**, người xem có còn hiểu, tin và nhận trọn khoản trả không? Không còn → FAIL, kể cả khi chỉ thiếu một câu. FAIL phải nêu bước ngoặt nào gãy và người xem sẽ hỏi câu gì; không nêu được thì là NOTE |
| 2 | Thẻ 03, câu 6 | Chỉ xét cách thắng | Xét từng bước ngoặt lớn, cao trào và cách thắng: mỗi người lúc đó biết gì, từ đâu; việc hiển nhiên họ sẽ làm là gì; vì sao họ không làm |
| 3 | Thẻ 03, câu 8 | Quyền sở hữu, thời gian, con số | Thêm tiền: ai trả, ai nhận |
| 4 | Thẻ 04 | Không nói về lỗ hổng nhỏ | Lỗ hổng chỉ cần một câu thì ghi câu đó vào cụm, bảng tập và `Facts`, không thêm cụm. Người viết vì vậy phải dựng nó |

### QC kịch bản và Rewrite

| # | File | Giữ hoặc sửa gì | Nhằm vào |
|---|---|---|---|
| 5 | STATUS, thẻ 07 | **Giữ** tối đa 3 mục nâng, được phép 0, không giới hạn lỗi phải sửa. Ghi là `NÂNG` trong trạng thái `ghi nhận` sẵn có | Cơ chế đã thắng ở giai đoạn 1 |
| 6 | GENERAL_QC G1 | **Bỏ** câu "Muộn hơn mốc chưa tự là lỗi". Giữ câu cũ, thêm: so với câu chữ của IDEA, không với cách hiểu ở bước nạp | Hook muộn của r102, r103 |
| 7 | Thẻ 08 | Sửa là thay, không chồng thêm: đủ đích phút thì thêm bao nhiêu bớt bấy nhiêu. Mục nâng không có chỗ bớt thì giữ cảnh cũ | Phim dài thêm trung bình 1,1 phút |
| 8 | GENERAL_QC §5, thẻ 08 | Không vá logic bằng trùng hợp tiện lợi hay câu chỉ để giải thích. Điều thêm vào phải thấy hoặc nghe được | r102 Ep13–14, r105 Ep1 |
| 9 | Thẻ 07, kiểm lại | Ghi **điều mất lớn nhất trước**, rồi mới kết luận. Không hơn thì trả lại cảnh cũ | Người kiểm tự chấm đề xuất của mình "hơn" 14/14 lần; r104 Ep11 chậm |
| 10 | GENERAL_QC | Cái giá, nguyên nhân thắng và khoản trả phải trích được từ màn hình, không từ Scene Intent | Lỗi chỉ có trên giấy |

**Giới hạn đã biết:**
- Hai lượt QC trên cùng kịch bản chỉ trùng 6/20 lỗi. Phương án này giảm số lỗi đi tới QC kịch bản, không làm QC ổn định hơn.
- Mục nâng chỉ được viết khi có ít nhất một lỗi phải sửa, vì runner chỉ mở bước 8 khi đó. Sửa điều này phải đổi công cụ, nên tôi để nguyên.
- Thay đổi 1 có thể làm Design QC bắt lỗi quá tay. Bước 1 bên dưới kiểm riêng rủi ro này.
- r103 O9 có thể vẫn chỉ là NOTE theo thẻ mới. Tôi không ép quy tắc theo từng phim cũ.

## 3. Cách thử

Toàn bộ chạy trong bản sao riêng, Opus 5.6, effort high. Ghi model, effort, token, chi phí và thời gian từng lượt.

| Bước | Làm gì | Dừng khi |
|---|---|---|
| 1. Thử nhỏ | Design QC mới đọc lại thiết kế r102 **trước khi sửa** | Không bắt được "ai biết gì" lẫn tấm séc, hoặc có từ 2 FAIL vô căn cứ: dừng, sửa thẻ, báo lại |
| 2. IDEA mới | Nạp, thiết kế, chia tập (thẻ như hiện nay) | |
| 3. So Design QC | Thẻ cũ và thẻ mới kiểm **cùng một thiết kế**. Bản cũ chỉ để so | |
| 4. Hoàn thành phim | Bản mới đi tiếp tới final script | Cổng cần anh quyết |
| 5. Đọc độc lập | 4 lượt tìm lỗi trên final script (2 Opus, 2 Sonnet), tôi đối chiếu từng lỗi với trang. 4 lượt so mù bản nháp với bản cuối | |
| 6. Anh đọc | Final script | |

## 4. Tiêu chí nghiệm thu

"Phải sửa" là lỗi làm người xem không hiểu hoặc không tin một cảnh quyết định, hay làm khâu quay không dựng được. Khác khẩu vị không tính.

1. **Quyết định:** anh đọc final script và không thấy chỗ nào phải sửa tay trước khi sản xuất.
2. Đọc độc lập: 0 lỗi "phải sửa" được xác nhận.
3. Thời lượng ước tính không vượt quá 5% đích của IDEA.
4. Không có trùng hợp tiện lợi, văn không quay được, câu chỉ để giải thích, hay cảnh chậm ngay trước cao trào.
5. Design QC mới bắt được lỗ hổng thật mà bản cũ bỏ hoặc xếp NOTE, với tối đa 1 FAIL vô căn cứ. Thiết kế không có lỗ hổng nào như vậy thì ghi "chưa kết luận được".
6. So mù: bản cuối không kém bản nháp ở sức hút, chiều sâu, cảm xúc, logic và phần thưởng cuối.

Hụt tiêu chí 1 hoặc 2 là **không đạt**, dù các mục khác tốt. Đạt cả sáu cũng chỉ là một phim: đủ để đề nghị áp dụng, chưa đủ để nói pipeline luôn đạt.

## 5. Ngân sách

Căn cứ: ba phim một DNA đã chạy bằng runner (r039, r040, r044: 30,85–39,84 USD/phim) và giá mỗi lượt đọc ở giai đoạn 1. USD là giá niêm yết quy đổi.

| Khoản | USD |
|---|---|
| Thử nhỏ trên r102 | 3,5–6 |
| Nạp, thiết kế, chia tập | 6,5–8 |
| Design QC cũ để so | 3,5–6 |
| Bản mới, từ Design QC tới final script | 24–32 |
| Dự phòng thêm một lượt sửa thiết kế | 0–5 |
| Đọc độc lập và so mù | 3–5 |
| **Tổng** | **khoảng 41–62** |

- **Trần cứng: 65 USD.** Sau cổng thiết kế, nếu đã quá 30 USD thì dừng và báo trước khi viết. Khi tổng chạm 60 USD thì dừng runner và báo.
- Thời gian máy khoảng 2 giờ, chưa tính chờ hạn mức.
- Số này cho phim 30 phút, một DNA. Phim nhiều DNA từng tốn 66–76 USD, nên nếu IDEA mới cần nhiều DNA, tôi báo lại ngân sách trước khi chạy.

**Phương án đầy đủ hơn:** cho cả bản cũ đi tới final script rồi so mù hai phim. Tổng khoảng 62–91 USD, trần 95. Nó cho biết thẻ mới hơn thẻ cũ bao nhiêu trên phim này, nhưng một phim vẫn không đủ để khái quát. Tôi khuyên phương án 65 USD, vì tiêu chí chính là final script dùng được ngay, và tiêu chí đó không cần bản đối chứng.

## 6. Đã kiểm trước, không tốn phí

- Bộ test của công cụ chạy trên bản sao có thẻ nháp: 260/260 đạt.
- Báo cáo có mục `NÂNG` qua được phép kiểm của cổng.
- DNA và `run.py` trong bản sao giống hệt bản chính thức.
- **Chưa biết:** model có làm đúng thẻ mới không. Đó là việc của lần chạy thử.

## 7. Cần từ anh

1. Duyệt phương án và trần 65 USD.
2. **Một IDEA mới.** Thư mục IDEA hiện có 101–105 và 201, tất cả đã làm phim.

Bản nháp: `D:\MICRO_DRAMA_LAB_PHASE2_20261223\repo\workflow\`. Mọi chỗ cũ → mới: `D:\MICRO_DRAMA_LAB_PHASE2_20261223\bin\build.py`.

## 8. Kết quả bước 1: Design QC mới trên thiết kế r102 trước khi sửa

Opus 5.6, effort high, một lượt. Token: vào mới 14, ghi cache 132.697, đọc cache 405.273, ra 32.120. 4,4 phút, **1,79 USD**. Người kiểm không đọc hồ sơ hay báo cáo cũ của r102.

| Lỗ hổng | Bản cũ (Opus 5.5, high) | Bản mới |
|---|---|---|
| Beatrice biết gì khi gọi Vanessa | NOTE | **FAIL (O2)** |
| Vanessa trả nợ căn nhà từ tháng 6, sao việc nhà thuộc về Andre lại là tin động trời | không thấy | **FAIL (O1).** Tôi đối chiếu: có căn cứ, và final script vẫn còn |
| Tấm séc đứng tên Alicia, lĩnh được mà không cần ký | không thấy | không thấy |
| Ngày 19/12 tới 24/12 là năm ngày, tập lại nói "three days" | FAIL | NOTE (O3) |
| Facts và Ep2 trái nhau về việc Darius biết gì | FAIL | NOTE (O4) |
| Beatrice sao không tự trả nợ thay Andre | FAIL | NOTE (O6) |
| Số phận cửa hàng của Vanessa | NOTE | một phần, NOTE (O7) |

- **Qua điều kiện dừng:** bắt được một trong hai lỗi đã nêu; 0 FAIL vô căn cứ.
- **Tác dụng phụ:** ba lỗi trước là FAIL nay thành NOTE. Hai trong số đó là dữ kiện trái nhau, loại lỗi phải sửa tay nếu lọt tới final script. Câu thử mới ("người xem có còn hiểu, còn tin không?") cho phép xếp như vậy. Hai lượt khác model và chỉ có một lượt mỗi bên, nên chưa chắc do thẻ.
- **Đề nghị, chưa làm:** thêm vào thẻ 03 một câu: "Dữ kiện trái nhau mà người xem sẽ thấy hay nghe, hoặc người viết phải chọn một (ngày, số, ai biết gì), luôn là FAIL." Rồi chạy lại bước 1, khoảng 2 USD, trong trần đã duyệt.

## 9. Chạy lại bước 1 sau khi thêm câu về dữ kiện (chủ dự án duyệt)

Opus 5.6, effort high. Token: vào mới 18, ghi cache 127.278, đọc cache 605.097, ra 33.030. 4,6 phút, **1,80 USD**. Tổng giai đoạn 2 tới nay: **3,59 USD**.

7 FAIL, cả 7 có căn cứ khi tôi đối chiếu với IDEA và thiết kế:

| Mã | Lỗ hổng | Bản cũ | Lượt 1 |
|---|---|---|---|
| O1 | Người nhận tiền đứng ngay đó mà không ai hỏi tiền đâu | không thấy | không thấy |
| O2 | Vanessa trả nợ nhà mà không nhận ra nhà của Andre | không thấy | FAIL |
| O3 | Vừa làm nhục Alicia hôm trước, hôm sau Beatrice xin tiền; IDEA ghi "tiếp tục yêu cầu" | NOTE | không thấy |
| O4 | Séc đứng tên Alicia, lĩnh được không cần ký | không thấy | không thấy |
| O5 | Theo câu chữ tờ giấy, người mang nợ là Alicia, ngược với IDEA | không thấy | không thấy |
| O6 | "three days" thay vì năm ngày | FAIL | NOTE |
| O7 | Hồ sơ và Ep2 trái nhau về Darius | FAIL | NOTE |

**Còn yếu:** cuộc gọi sáng thứ Bảy của Beatrice (lượt 1 là FAIL) lần này không được nêu. Câu Beatrice có thể tự trả nợ thay Andre (bản cũ là FAIL) cũng không. Hai lượt cùng model chỉ chung một FAIL (Vanessa trả nợ nhà); phần chênh gồm cả tác động của câu mới lẫn dao động giữa các lượt, một lượt mỗi bên không tách được. Một lượt kiểm vẫn không phải bằng chứng thiết kế hết lỗi.

**Kết luận bước 1:** đạt điều kiện dừng. Dùng bản thẻ này cho IDEA mới, không chỉnh thêm theo r102.

## 10. Kết quả trên phim mới: IDEA 106, "The Millionaire Next Door"

**Kết luận: chưa đạt.** Kịch bản mạnh và hai cổng đều mở, nhưng đọc độc lập tìm được hai chỗ phải sửa ở phần trả thưởng, và phim dài hơn đích 9,7%. Tiêu chí 1 còn chờ chủ dự án đọc.

| # | Tiêu chí | Kết quả |
|---|---|---|
| 1 | Chủ dự án đọc, không cần sửa tay | **Chờ** |
| 2 | 0 lỗi phải sửa được xác nhận | **Không đạt: 2** |
| 3 | Thời lượng ước tính không quá đích 5% | **Không đạt:** 32,9 phút so với 30 (+9,7%) |
| 4 | Không trùng hợp tiện lợi, văn không quay được, câu chỉ giải thích, cảnh chậm | Đạt phần lớn. Còn hai chỗ nhỏ: lá thư của Reed ở Ep2 không rõ từ đâu; mẩu giấy ăn trưa rơi ra đúng lúc ở Ep11, dù đã gieo từ Ep2 |
| 5 | Design QC mới bắt lỗ hổng bản cũ bỏ hoặc xếp NOTE | **Đạt**, một lượt mỗi bên |
| 6 | Bản cuối không kém bản nháp | **Đạt:** tổng thể 4/4 chọn bản cuối, đều "nhẹ". Riêng sức hút hòa |

### Lỗi còn lọt tới final script

| Tập | Lỗi | Bao nhiêu lượt thấy | Vì sao lọt |
|---|---|---|---|
| Ep17 | Celeste mua lại nhà 1,4 triệu đô; không câu nào nói tiền ở đâu. Biển SOLD nhà Simone hiện ở cảnh sau, không ai nối hai việc | 4/4 lượt tìm lỗi (2 gọi là phải sửa) | Script QC có thấy (R20) nhưng ghi "ghép được" và để `ghi nhận` |
| Ep16 | Keisha đưa cảnh sát bốn phiếu chỉ mang tên chị, cảnh sát lại đi theo Marcus. Không gì nối 140.000 đô với ông ta | 4/4 (1 gọi là phải sửa) | Có từ thiết kế. Script QC chỉ hỏi vì sao không bắt Diane (R19) |
| Ep11–12 (nên sửa) | "TWO WEEKS LATER" mà Diane còn đeo vòng tay bệnh viện | 6/8 lượt; 3 lượt so mù coi là chỗ cần sửa | **Do bước sửa sinh ra**, theo đúng gợi ý của QC (R4); lượt kiểm lại ghi không có tác dụng phụ |

Mức "phải sửa" của hai dòng đầu là phán xét của tôi: người đọc chia nhau về mức, không chia nhau về việc có vấp.

### Design QC cũ và mới, cùng một thiết kế chưa sửa

| Lỗ hổng | Cũ | Mới |
|---|---|---|
| Chữ ký khác nhau mà Simone không đòi so | FAIL | FAIL |
| Hai chị từng ở nhà này mà không ai nói | FAIL | FAIL |
| Marcus tới đúng phút với đúng tập giấy, không có nguồn tin | không thấy | **FAIL** |
| Tiền mặt mua xưởng không ai trả lời | NOTE | **FAIL** |
| Keisha vắng ở tập cuối | NOTE, một phần | không thấy (Script QC bắt sau) |
| Bằng chứng với Marcus ở Ep16; nguồn tiền 1,4 triệu | không thấy | không thấy |

0 FAIL vô căn cứ ở bản mới. Bốn FAIL đều được sửa trong thiết kế và không người đọc nào vấp lại.

### So mù bản nháp với bản cuối (2 Opus, 2 Sonnet, đổi vị trí)

| Mặt | Bản cuối hơn | Hòa | Bản nháp hơn |
|---|---|---|---|
| Sức hút | 1 | 2 | 1 |
| Chiều sâu | 3 | 1 | 0 |
| Cảm xúc | 4 | 0 | 0 |
| Logic | 3 | 1 | 0 |
| Phần thưởng cuối | 4 | 0 | 0 |
| Tổng thể (đều "nhẹ") | 4 | 0 | 0 |

Script QC chỉ đề nghị một điểm nâng (R7, Diane gọi được tên Keisha), và nó được chấm hơn. Giá phải trả nằm ở việc cắt một phút: mất vài câu đối đáp hay ở Ep2–5, và cả bốn lượt đều tiếc.

### Thời lượng và mốc 30 giây

- Kế hoạch tập đã là 32,0 phút trước khi viết. Công cụ chỉ báo vượt khi quá 33,0 (10%), nên bước sửa dừng ở 32,9. Tiêu chí 5% không có trong thẻ nào.
- Lời buộc tội của Simone vào khoảng giây 30, chìa khóa rơi ngay sau đó. Đây là ước tính từ số chữ, không phải thời lượng dựng.

### Chi phí, token, thời gian

Effort high; riêng so mù dùng medium. USD là giá niêm yết quy đổi.

| Phần | Model | Cache đọc | Cache ghi | Ra | Phút máy | USD |
|---|---|---|---|---|---|---|
| Bước 1, hai lượt trên r102 | Opus 5.6 | — | — | 65.150 | khoảng 9 | 3,59 |
| Phim r106, 29 lượt gọi | Opus 5.6 | 10.281.467 | 1.595.521 | 499.318 | 69,4 | 24,81 |
| Design QC cũ để so | Opus 5.6 | 579.417 | 126.140 | 31.290 | 4,4 | 1,75 |
| Thử cửa sổ 1M | Opus 5.6 | — | — | — | — | 0,05 |
| 8 lượt đọc (Opus 1,71; Sonnet 1,13) | Opus, Sonnet 5.6 | 15.688 | 228.388 | 106.552 | khoảng 3 (song song) | 2,83 |
| **Tổng** | | | | | | **33,2 / trần 65** |

### Sự cố và giới hạn

- Lượt kiểm lại thiết kế đầu tiên bị nén ngữ cảnh ở mức 163.000 token, runner dừng. Tôi bỏ lượt đó (1,35 USD, đã tính), chuyển sang cùng model với cửa sổ 1 triệu token, và bắt người kiểm đọc lại toàn bộ chuẩn. Các bước trước đó chạy với cửa sổ 200.000.
- Một phim, một lượt. Người đọc đều là model Claude. Không so được final script này với final script của thẻ cũ. Chưa kiểm video, diễn xuất, thời lượng thật.

### Đề nghị cho thẻ, chưa làm

1. Thẻ 07: ở khoản trả cuối phim (tiền, nhà, danh dự, kẻ xấu bị bắt), người xem phải tự ghép mới hiểu thì là `phải sửa`, không phải `ghi nhận`.
2. Thẻ 07 và 08: khi thêm chi tiết để vá một lỗi, đối chiếu nó với mốc thời gian đang hiện trên màn hình.
3. Thẻ 02: kế hoạch tập không quá đích 5%, để không phải cắt câu hay về sau.

## 11. Sửa ba lỗi sau đọc độc lập (24/12/2026, chủ dự án duyệt)

Mục 10 là kết quả của pipeline và giữ nguyên: bản sửa này do phiên điều phối viết, sau khi người ngoài pipeline chỉ ra lỗi, nên **không tính là pipeline đã đạt**. Bản đã chấm: `D:\MICRO_DRAMA_LAB_PHASE2_20261223\r106-evaluated-20261223`.

| Tập | Trước | Sau |
|---|---|---|
| Ep16 | "I froze the account at nine this morning. That one, I read." | "I froze the account at nine. My name's on the slips. The money went to an account in yours. That one, I read." Keisha đưa thêm giấy của ngân hàng |
| Ep17 | "That, I can sign, Avery." | "My girl sold hers for it. That, I can sign, Avery." |
| Ep11, 12 | vòng tay bệnh viện | hộp thuốc chia ngày, bước chậm |

- Người kiểm cũ đánh giá 11/11 đoạn đổi, Đạt, 0 mục phải sửa. Hai cổng mở.
- Bốn lượt đọc mới (2 Opus, 2 Sonnet, chưa đọc bản cũ): không lượt nào còn nêu ba lỗi trên là lỗi. 3 lượt "quay được ngay", 1 lượt gọi Ep14 là phải sửa: đoạn ghi âm phát qua loa giữa phòng đông mà không ai phản ứng. Đợt đọc trước cả bốn lượt cũng nêu chỗ này, ở mức NÊN. Tôi xếp NÊN, chưa sửa vì ngoài phạm vi được duyệt.
- Thời lượng ước tính 33,0 phút (thêm khoảng 4 giây), vẫn quá mức 5%.
- Chi phí 5,51 USD (kiểm lại 2,41; báo cáo 1,30; đọc 1,81), hơi quá ước tính 3–5. **Tổng giai đoạn 2: 38,75 / 65 USD.**

## 12. Chạy lại r106 với sáu thay đổi chữ trong thẻ QC/rewrite (24/12/2026, chủ dự án duyệt)

Lab: `D:\MICRO_DRAMA_LAB_PHASE2B_20261224` (`bin\build.py` ghi đúng sáu chỗ thay). Xuất phát từ bản nháp trước Script QC, người kiểm mới, không sửa tay. Model `claude-opus-5-6[1m]`, effort high. Thẻ dài thêm khoảng 44 từ. Các thẻ chính thức không đổi.

**Kết luận: tốt hơn nhẹ, chưa đạt.** Hai lỗi cũ hết hoặc gần hết, hai lỗi còn. Theo điểm dừng đã hẹn: thôi sửa câu chữ trong thẻ.

| | Lượt cũ | Lượt mới |
|---|---|---|
| Mục `phải sửa` của Script QC | 6 | 8 (thêm: Marcus thua quá dễ, cơn tim cắt lời thú nhận, hộp công thức bị bỏ qua) |
| Ep16 bằng chứng với Marcus | 4/4 lượt vấp, 1 phải sửa | 1/4 nêu, NÊN |
| Ep11 vòng tay bệnh viện | 6/8 | hết |
| Ep17 nguồn 1,4 triệu | 4/4 | **vẫn 4/4, 2 phải sửa** |
| Ep14 loa không ai phản ứng | 4/4 | **3/4, 1 phải sửa** |
| "Quay được ngay" / "cần sửa trước" | 2 / 2 | 2 / 2 |
| Thời lượng ước tính | 32,9 | 32,7 (đích 30) |

- So mù bản pipeline cũ với bản mới: tổng thể bản mới 3, bản cũ 1, đều "nhẹ".
- Tác dụng phụ: "Then I hired you two" (Ep16) bị cả bốn lượt so mù nêu là gợn; mất vài câu ấm ("Yes, ma'am, I ate", "She's the only mother I've got", "This time it's Keisha's name").
- Ep17: ở lượt xem đầu chính người kiểm ghi "Tôi đoán tiền từ nhà Simone vừa bán", rồi R19 viết "biển SOLD cho thấy nguồn tiền" và không mở mục về nguồn tiền. Chỉ dẫn mới có trong context và không được làm theo.
- Qua hai đợt đọc tìm lỗi (bản cũ và bản mới), Opus luôn kết luận "quay được ngay" (4/4), Sonnet luôn "cần sửa trước" (4/4), dù cùng thấy chỗ Ep17. Mẫu nhỏ; có thể Sonnet nghiêm quá.
- Giới hạn: một phim, một lượt; không tách được phần do thẻ mới và phần do dao động giữa hai lượt chạy.
- Chi phí 12,06 USD (QC 3,70 · sửa 4,56 · kiểm lại 1,09 · đọc 2,71). **Tổng giai đoạn 2: 50,81 / 65 USD.** Chưa kiểm: video, diễn xuất, thời lượng thật.

## 13. Thay người kiểm lại bằng một người đọc mới, Sonnet (24/12/2026, chủ dự án duyệt)

Lab: `D:\MICRO_DRAMA_LAB_PHASE2C_20261224` (`bin\build.py`, `bin\film.py`). Xuất phát từ bản §12 ngay sau lượt sửa. Người đọc mới (`claude-sonnet-5-6`, effort high) xem trọn bản đã sửa như khán giả trước khi mở file nào khác, rồi kiểm lại các mã cũ. Người viết vẫn là Opus. Không sửa tay. Sáu thay đổi thẻ của §12 vẫn còn trong lab này. Mục người đọc mới để mở được vòng sửa sẵn có thay vì dừng hỏi chủ dự án.

**Kết luận: có tác dụng, chưa đủ.** Bắt và sửa được lỗi tiền nhà Ep17; vẫn cho qua đoạn loa Ep14.

- Người đọc mới mở 2 mục phải sửa: R19 (Ep17, nguồn 1,4 triệu; bác thẳng nhận định cũ rằng biển SOLD đã đủ) và R26 (Ep15, "I made him." dễ nghe thành xúi lấy tiền). Rewrite đổi đúng hai câu.
- Ep14: lượt xem đầu có ghi "Phòng và Diane có nghe không? Không thấy ai phản ứng", rồi hạ xuống `ghi nhận`. Cùng kiểu tự cho qua như người kiểm cũ.
- Bốn lượt đọc tìm lỗi sau đó:

| | §12 | §13 |
|---|---|---|
| Hỏi nguồn tiền Ep17 | 4/4, 2 phải sửa | 0/4 |
| Ep14 loa | 3/4, 1 phải sửa | 2/4, 1 phải sửa |
| "Quay được ngay" | 2/4 | 3/4 |
| Ep16 bằng chứng với Marcus | 1/4 | 4/4, đều NÊN (chữ không đổi) |
| Ep17 "It cost me the club" (đã mất từ Ep8) | không đếm riêng | 3/4, đều NÊN (chữ không đổi) |

- Ep16 không đổi chữ nào mà số lượt nêu nhảy từ 1 lên 4: số lượt đọc dao động mạnh, đừng đọc chênh lệch 1–2 lượt như bằng chứng.
- Không so mù vì chỉ hai câu khác nhau. Không tách được phần do "người mới" và phần do "Sonnet".
- Vận hành: tên model không có `[1m]` làm phiên bị nén ngữ cảnh hai lần lúc viết báo cáo; runner dừng đúng luật. Đã nạp lại chuẩn trong cùng phiên, cho người đọc tự soát báo cáo rồi chạy tiếp.
- Hai cổng OPEN; ước tính 32,8 phút (đích 30).
- Chi phí 7,49 USD, vượt ước 3–6: người đọc mới 4,21 (trong đó 1,00 do sự cố nén; cách cũ 1,09) · sửa 1,16 · kiểm lại phần sửa 0,22 · đọc 1,90. **Tổng giai đoạn 2: 58,30 / 65 USD.** Chưa kiểm: video, diễn xuất, thời lượng thật.
