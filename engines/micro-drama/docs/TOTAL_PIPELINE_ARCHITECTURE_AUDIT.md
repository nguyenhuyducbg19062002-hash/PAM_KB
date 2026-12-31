# Audit tổng thể pipeline: chất lượng, đơn giản, hiệu quả

Ngày 15/12/2026. Chỉ audit. Chưa sửa pipeline, chưa render, chưa commit.

- **W** = pipeline Writer, `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`
- **S** = pipeline Seedance, `D:\Seedance25-Pipeline`
- Bảng quy tắc và số đo chi tiết: `docs/TOTAL_PIPELINE_ARCHITECTURE_AUDIT_APPENDIX.md` (gọi là "PL")
- Prompt thử A–D: `docs/audit_ad_prompts_20261215/`

Nhãn: **[BC]** bằng chứng. **[GT]** giả thuyết. **[CB]** chưa biết.

---

## 1. Tóm tắt điều hành

**Kết luận.** Giữ kiến trúc lớn và phần bảo vệ kỹ thuật. Thay đúng một chỗ: đoạn đường chỉ đạo diễn xuất từ Writer đến prompt. Không xây lại toàn bộ, không thêm công đoạn.

Năm phát hiện quan trọng nhất:

1. **Quy tắc vật lý có bằng chứng video. Quy tắc diễn xuất thì không.** Sổ đồ vật, một thay đổi vật lý mỗi shot, màn hình và thoại nguyên văn đều nối được với lỗi thật. Với các enum giọng, giới hạn số chữ, "mask", "leak" và bậc cảm xúc, tôi không tìm thấy clip nào chứng minh. [BC]
2. **Ý diễn xuất đi qua 5 lần viết lại, và mỗi lần hẹp hơn.** Câu "không bao giờ cao giọng, cho tới C8" của Loretta trở thành tính cách cả phim, rồi thành "slow" và "soft" ở từng câu thoại. [BC]
3. **Chỉ bỏ form có thể chưa đủ.** Tôi cho AI đạo diễn cảnh EP01-S2-B tự do bốn lần, có Map và không có Map. Cả bốn bản vẫn chọn lối diễn kín và nhẹ. Bản sửa tay thì ngược lại. Đạo diễn AI hiện không nhận kiến thức thể loại, và không ai nói với nó người xem phải cảm thấy gì. [BC về văn bản, GT về video]
4. **Vị trí: dữ liệu không mất giữa các clip, nhưng thiếu quan hệ giữa người với người.** Hệ thống lưu mỗi người đứng ở đâu. Nó không lưu ai quay về ai và ai ở bên nào. Vài câu compiler tự thêm còn mâu thuẫn với hành động. [BC]
5. **Chi phí nằm ở Seedance và ở khâu kiểm.** Làm prompt tốn gấp 2,5–7 lần viết kịch bản cho cùng phim. Trong Writer, kiểm và sửa chiếm 52–66%, viết chỉ 19–26%. [BC]

**Khuyến nghị: Phương án 2, đơn giản hóa có chọn lọc.** Bước đầu tiên không phải sửa mã mà là render bốn prompt A–D. Kết quả đó quyết định có thay đoạn diễn xuất hay không.

---

## 2. Bản đồ kiến trúc hiện tại

### Writer

| Bước thật sự chạy | Giá trị | Nhận xét |
|---|---|---|
| Nạp IDEA, gán DNA | Cần | Giữ |
| Thiết kế truyện và nhân vật | **Cao** | Nơi quyết định kịch tính |
| Chia tập | Cần | Giữ |
| Kiểm thiết kế, sửa, kiểm lại | **Cao** | Tạo ra cảnh Brandon bị bắt và phải cầu xin (r040), các câu miệt thị giai cấp mạnh (r044) |
| Viết ba lô, kèm Performance Map | **Cao** cho kịch bản, chưa rõ cho Map | Map thêm khoảng 5/16 thông tin mới ở tập 1–3 r044 |
| Đọc như người xem lần đầu | **Cao**, rẻ | Tự tìm ra cả bốn lỗi của r044 |
| QC kịch bản chính, sửa, kiểm lại | Thấp so với chi phí | 3–6 lỗi mỗi phim, phần lớn một câu |
| Xuất | Cần | Giữ |

### Seedance

| Lớp | Giá trị | Nhận xét |
|---|---|---|
| Ảnh tham chiếu, nhận diện | **Cao** | Giữ |
| Performance DNA | Chưa chứng minh | 73–80 loại ô mỗi nhân vật |
| Hợp đồng cảnh: vị trí, đồ vật | **Cao** | Phần kỹ thuật giữ; phần diễn xuất lặp lớp trên |
| Nhịp (rhythm) | Một phần | Nơi quyết định hình dáng cảnh nhưng không được nạp thẻ kiến thức nào |
| Shot: góc máy, cắt, diễn, giọng | **Cao** cho hình, chưa chứng minh cho form diễn | 224 giá trị mỗi đoạn |
| Compiler | Cần | Ghép ảnh, giờ, thoại tốt. Rút gọn diễn xuất có hại |
| Lint và QC | Lẫn lộn | 207 mã lỗi |
| Render và chấm video | **Cao nhất** | Làm tay, gần như không có hồ sơ kết quả |

Còn một lớp ẩn. Mỗi phim, phiên điều phối tự viết lại 9–12 KB hướng dẫn cho agent con, chủ yếu là mẹo để qua validator. Các file đó nằm trong thư mục tạm rồi mất. Đây là dấu hiệu quy tắc đã quá rải rác để dùng trực tiếp. [BC]

---

## 3. Nguyên nhân gốc của lỗi đã biết

### 3.1 Thoại và diễn xuất

**Tách hai việc.** Bản sửa tay giữ nguyên từng chữ thoại mà Owner vẫn thấy hay hơn hẳn. Vậy ở cảnh này lời thoại không phải nguyên nhân chính. [BC, một cảnh]

**Truy vết câu "Or don't. And every person here will know…":**

| Lớp | Nội dung | Chuyện gì xảy ra |
|---|---|---|
| DNA thể loại | Phản diện ra đòn, người hùa lập tức chêm lời miệt thị, đám đông đồng tình | Mạnh và rõ |
| Kịch bản | "Loretta turns, sweetly, to the room." "A murmur of agreement." | Người hùa còn một câu. Chất miệt thị của đám đông nhẹ đi |
| Hồ sơ nhân vật | "never raises her voice — until C8" | Viết giọng thành điều cấm |
| Performance DNA | nhịp "slow and unhurried", âm lượng "soft", nhãn VERIFIED | Câu trích không hề nói về tốc độ |
| Nhịp | "voice still soft" | Chốt trước khi nghĩ đến góc máy |
| Shot và compiler | "slow, pause before…, stress…, sweet and carrying" | Danh sách thông số, không có ý đồ |
| Video | Owner: giọng kém hơn bản sửa tay | — |

**Nguyên nhân, xếp theo độ chắc:**

| # | Nguyên nhân | Nhãn |
|---|---|---|
| 1 | Giọng bị ép vào vài giá trị, nên dồn về giữa. Câu nhỏ hoặc thì thầm chiếm 48–70% ở ba phim trọn vẹn. 84–92% câu có hơi thở "steady". Vivian mang chữ "low" ở khoảng 62/63 câu | [BC] |
| 2 | Compiler lặng lẽ bỏ nguyên nhân cảm xúc dài hơn 6 từ: 242/553 mục ở the-empty-chair, 68/224 ở phim mới nhất. Ẩn ý câu thoại được viết nhưng không bao giờ in | [BC] |
| 3 | Đạo diễn AI không nhận DNA thể loại. Sáu bộ DNA dừng lại ở Writer. Cả kho thẻ nghề của Seedance chỉ 12,8 KB, không có thẻ nào về giọng hay phản diện | [BC] |
| 4 | Thẻ "làm nhục và chống trả" chỉ nạp 1 lần trong 349 đoạn vì điều kiện nạp đòi hai nhãn chính xác | [BC] |
| 5 | Hồ sơ nhân vật theo khuôn. Nhân vật chính "goes quiet" hoặc "quieter" ở 8/9 phim gần nhất. Bốn phản diện được viết "never raises…" | [BC] |
| 6 | Dòng "Don't play" của Map cấm một cảm xúc lộ ra ở khoảng 21/35 dòng của r044 | [BC về chữ, GT về video] |
| 7 | AI có sẵn thiên hướng diễn kín kiểu phim nghệ thuật, kể cả khi không có form | [GT], bốn mẫu văn bản |

**Performance Map và Performance Stage.** Không thấy bằng chứng cần cả hai. Map có ích ở chỗ kịch bản không nói được: điều nhân vật giấu, niềm tin thật, ẩn ý ngược lời. Performance Stage chủ yếu viết lại hồ sơ nhân vật và Map thành ô dữ liệu. Nó còn biến ý đồ của một cảnh ("cần khách gây sức ép hộ") thành tính cách cả phim của Loretta. [BC về dữ liệu, CB về video]

**Đạo diễn AI đang đạo diễn hay điền form?** Với góc máy và nhịp cắt: đạo diễn thật. Với diễn xuất và giọng: chủ yếu điền form. Mỗi đoạn phim mới nhất phải điền trung bình 224 giá trị ở bước shot. [BC]

**Lời thoại, xét riêng.** r044 tốt rõ: giọng các vai khác nhau, phản diện đổi nhiều chiến thuật. r041 và r042 bị nén: 59 và 57 cảnh trong khoảng 30 phút, so với 35 cảnh của r044. Câu thoại dài trung bình 8,3 và 7,7 từ, so với 10,6. Ba điểm yếu lặp lại ở nhiều phim: đám đông gần như chỉ là tiếng động, phản diện "há miệng, không nói được gì" lúc sụp đổ, và luật "câu nào cũng phải có thông tin mới" đọc chặt thì loại lời chêm của người hùa. Nguyên nhân là [GT].

### 3.2 Vị trí nhân vật

Tám câu hỏi theo đúng yêu cầu:

| # | Câu hỏi | Trả lời |
|---|---|---|
| 1 | Vị trí được tạo ở đâu? | Ở hợp đồng cảnh, khi AI đọc kịch bản và gắn mỗi người vào một chỗ của bối cảnh. Chỗ mở đầu mà kịch bản bỏ trống thì AI tự chọn [BC] |
| 2 | Một nguồn hay nhiều nguồn? | Một nguồn chính là sổ trạng thái. Dữ liệu máy quay và văn xuôi của shot là hai nguồn phụ, có thể mâu thuẫn với sổ [BC] |
| 3 | Ai được đổi vị trí? | Chỉ sự kiện trong hợp đồng cảnh. Người viết shot không được đổi, nhưng văn xuôi vẫn có thể nói khác [BC] |
| 4 | Kế thừa có đúng không? | Dữ liệu đúng: 0/175 ranh giới clip lệch không giải thích được. Nhưng câu nối clip chỉ mang hành động cuối, không mang chỗ đứng [BC] |
| 5 | Có đảo hướng theo góc máy không? | **Đây là chỗ mất chính.** Hợp đồng cấm ghi "quay mặt về một người". Người viết shot bị dặn để mã lo trái phải, mã chỉ in được ở 21% shot nhiều người. 47/218 lần cắt giữa hai mặt cận dùng cùng một chỗ máy. 55/469 cặp shot vượt trục mà không có phép kiểm [BC về prompt] |
| 6 | Compiler có làm mất hay sai không? | Có ca cụ thể. Ví dụ "The waiver stays in Vivian's hand" ngay sau khi Damon hất nó khỏi tay cô [BC] |
| 7 | Prompt sai hay model sai? | Trong 9 lỗi video: 3 do model, 6 do prompt thiếu, sai hoặc chưa đủ. Mẫu nhỏ, từ phim cũ [BC yếu] |
| 8 | Có quá nhiều chỉ dẫn không gian không? | Lượng vừa phải (17–22% số chữ) nhưng sai loại: nhiều chỗ đứng tuyệt đối, ít quan hệ giữa người. Có làm model rối hay không: [CB] |

**Cảnh báo.** Thêm luật vị trí từng thất bại. Tháng 11, thêm câu ghi bậc thang vào shot cho kết quả 0/2, rồi bị gỡ. Vì vậy tôi đề xuất sửa câu sai trước, rồi thử đúng một thay đổi về quan hệ.

**Giới hạn.** Không có video nào của ba phim gần nhất trong repo. Audit này chưa mở khoảng 100 clip ở `Desktop\IDEA 31\Videos`. Đó là nguồn bằng chứng tốt nhất tiếp theo.

---

## 4. Quy tắc: giữ, bỏ, gộp, thay

Danh mục đủ ở PL mục A và B.

| Nhóm | Gồm | Xử lý |
|---|---|---|
| **Bảo vệ kỹ thuật** | Thoại nguyên văn; sổ đồ vật và chỗ đứng; một thay đổi **vật lý** mỗi shot; màn hình; tay khả thi; ảnh tham chiếu; giới hạn nhà cung cấp; niêm phong và quyết định của Owner | Giữ |
| **Kiến thức chuyên sâu** | Sáu DNA thể loại; thẻ nghề về cắt, phản ứng, đối đầu | Giữ nguyên văn, đưa đến đúng người dùng |
| **Hướng dẫn hữu ích** | Đọc như người xem lần đầu; danh sách cử chỉ sáo rỗng; cam kết IDEA; điểm móc tập | Giữ, không làm lỗi chặn |
| **Giới hạn sáng tạo chưa chứng minh** | Enum giọng; giới hạn số chữ diễn xuất; cấm nêu cảm xúc; bắt buộc có dấu che giấu; một chuyển cảm xúc mỗi shot; giọng "never…"; ô "Don't play" | Bỏ hoặc nới, sau khi A–D cho tín hiệu |
| **Trùng hoặc mâu thuẫn** | "Không làm dịu" ở 4 nơi; đối chiếu DNA ở 4 nơi; hồ sơ diễn xuất ở 4 lớp; nhiều bộ đọc sổ trạng thái | Gộp còn một nơi |
| **Giá trị thấp so với chi phí** | Giải trình ý đồ shot (SP0); cảnh báo mật độ shot (L12, không bao giờ kích hoạt và trái video); L8; UNMODELED_OP; lint hình thức báo cáo QC; phần lớn Map | Bỏ |

**Các ca quy tắc buộc AI ghi sai sự thật để qua cổng** [BC]:

- Cảnh khóc phải ghi "calm" vì Map có chữ "rushing the tears". Ca này đã sửa.
- 55/128 mục diễn ghi "không giấu gì" nhưng vẫn phải điền dấu lộ ra.
- Suy diễn về giọng mang nhãn VERIFIED.
- Sửa một câu cho có để hết cảnh báo STALE: 18/55 lần viết lại.

---

## 5. Công đoạn có thể đơn giản hóa

| Hiện tại | Đề xuất | Vì sao |
|---|---|---|
| Hồ sơ nhân vật → Performance DNA → diễn xuất ở hợp đồng → ở nhịp → ở shot → compiler rút gọn | Hồ sơ nhân vật → một lần đạo diễn viết lời tự nhiên → compiler in nguyên văn | Mỗi lớp làm mất nghĩa; bản sửa tay chỉ có một lớp |
| Nhịp và shot là hai bước | Thử gộp một bước, đạo diễn đọc cả cảnh và có kiến thức nghề | Bước nhịp chốt hình dáng cảnh khi chưa có thẻ nghề |
| Bản giao việc nạp hồ sơ của mọi nhân vật | Chỉ nạp người có trong clip | EP01-S2-B nạp cả Damon và Sienna, không có trong clip |
| Đọc lần đầu, rồi QC kịch bản đầy đủ | Đọc lần đầu, thêm kiểm liên tục cứng, tối đa vài lỗi ảnh hưởng người xem | Bản r044 tốn $8,99 cho vài dòng |
| Map cho mọi cảnh | Chỉ ngoại lệ: điều giấu, niềm tin thật, ẩn ý ngược lời. Hoặc bỏ, tùy B so với C | Phần lớn nội dung lặp kịch bản |

Bước kiểm thiết kế **không** cắt. Đó là khâu kiểm duy nhất tôi thấy làm phim hay lên rõ.

---

## 6. Bản đồ kiến thức và chỗ mất thông tin

| Kiến thức | Đến được đâu | Tình trạng |
|---|---|---|
| DNA thể loại | Thiết kế, viết, QC | **Không nạp** cho Seedance |
| Ý đồ cảm xúc với người xem | Ngầm trong DNA và thiết kế | **Không nạp** cho người viết shot |
| Giọng và tính cách | Đến prompt | **Nạp nhưng bị quy tắc chặn** và **sai khi chuyển**: ý một cảnh thành tính cách cả phim |
| Nguyên nhân cảm xúc, ẩn ý | Đến shots.json | **Mất khi chuyển**: compiler bỏ |
| Thẻ làm nhục | Có trong kho | **Không nạp**: điều kiện sai |
| Chỉ đạo giọng cho Seedance, nghề diễn phản diện | Không có thẻ | **Thiếu kiến thức**. Bản sửa tay là mẫu tốt duy nhất |
| Góc máy, nhịp cắt | Đến prompt và video | Hoạt động: 14–18 shot trong 30 giây render tốt |
| Vị trí từng người | Đến prompt | Đủ |
| Quan hệ giữa người | Không được lưu | **Bị quy tắc chặn** |
| Độ cao trên bậc thang | Đến prompt | Một phần là **model không làm được** |

---

## 7. Token, thời gian, chi phí

Giá API quy đổi, **không phải tiền thực trả**. Cách đo ở PL mục E.

**Đã đo:**

| Phim | Writer | Seedance làm prompt | Seedance so với Writer |
|---|---|---|---|
| r038 | $75,71 | ~$249 | 3,3 lần |
| r040 | $36,39 | ~$265 | 7,3 lần |
| r042 | $66,37 | ~$168 | 2,5 lần |
| r044 | $30,85 | ~$142 | 4,6 lần |

- Writer: 80–151 phút mô hình mỗi phim. Kiểm và sửa chiếm 53%, 66%, 52% ở r040, r042, r044.
- Nạp lại tài liệu trước mỗi bước tốn $7,45 trong $30,85 của r044. Bộ DNA được đọc ở 7 lượt.
- Seedance: 1.800–3.000 lượt gọi và 20–30 agent con mỗi phim.
- Seedance: 45–77 mã lỗi khác nhau mỗi phim. Nhiều lỗi chỉ là điền form sai.
- Phim mới nhất: 6,09 MB bản giao việc để ra 405 KB prompt.

**Ước lượng, chưa đo:** phần tiết kiệm nếu đơn giản hóa. Tôi không đưa con số vì chưa có lần chạy đối chứng.

**Thiếu dữ liệu:** tiền render, số lần render lại của ba phim gần nhất, giờ sửa tay của Owner, độ dài video thật.

**Mã phình ra:** mã nguồn Seedance từ 940 KB lên 1.134 KB trong 13 ngày (02–15/12). File workflow của Writer tăng 8% trong 9 ngày.

---

## 8. Audit QC

| Loại QC | Kết quả | Đề xuất |
|---|---|---|
| **Kỹ thuật bằng mã** | Phần vật lý có ích. Nhiều báo sai: L11 so sánh sai kiểu dữ liệu, ảnh hưởng 341/629 nhịp của phim mới nhất; SP-OS5 sai khoảng 64%; WEATHER_STATE sai 10/12 mẫu | Sửa lỗi mã, bỏ cảnh báo không ai cần |
| **Nghệ thuật trên giấy** | **Không đáng tin cho diễn xuất.** QC giấy chấm Acting V2 cao hơn bản sửa tay; video cho kết quả ngược lại | Không dùng để duyệt diễn xuất. Giữ kiểm thiết kế và đọc lần đầu cho kịch bản |
| **Video** | Khâu quan trọng nhất nhưng gần như không có hồ sơ. Gói R1 đã chuẩn bị, tôi không tìm thấy kết quả | Một phiếu chấm ngắn cho mỗi clip Owner xem: hay hơn hay kém hơn, lỗi gì, giây nào |

398 ca test của Seedance không có ca nào nói về chất lượng video. Một số test còn khóa cứng giới hạn đáng ngờ, ví dụ câu đổi giọng tối đa 10 từ. Test PASS không chứng minh phim hay.

---

## 9. So sánh phương án

| | PA1: giữ kiến trúc, chỉ bỏ giới hạn gây hại | PA2: đơn giản hóa có chọn lọc | PA3: thiết kế lại toàn bộ đoạn từ cảnh đến prompt |
|---|---|---|---|
| Nội dung | Xóa enum, giới hạn chữ, phép kiểm giọng–mặt. Giữ mọi lớp | PA1, cộng: gộp các lớp diễn xuất thành một lần đạo diễn tự do; đưa DNA và ý đồ đến đạo diễn; QC kịch bản gọn | Một AI đọc kịch bản và viết thẳng prompt. Bỏ hợp đồng, nhịp, shot |
| Chất lượng diễn xuất | Có thể tốt hơn, nhưng ý vẫn đi qua 5 lớp | Khả năng tốt nhất, A–D kiểm được | Có thể bằng PA2 |
| Tự do sáng tạo | Trung bình | Cao ở diễn xuất, góc máy, nhịp | Cao nhất |
| Số bước, lượt gọi | Gần như cũ | Giảm | Giảm nhiều nhất |
| Token, thời gian | Giảm ít, nhờ ít vòng sửa form | Giảm rõ ở bản giao việc và vòng sửa [GT] | Giảm nhiều [GT] |
| Độ phức tạp, bảo trì | Vẫn cao | Thấp hơn | Thấp nhất |
| Rủi ro với thành quả hiện có | Thấp | Thấp đến vừa. Sổ đồ vật, ảnh, góc máy giữ nguyên | **Cao.** Mất lớp từng chặn lỗi đồ vật, đổi người, sai màn hình |
| Chi phí chuyển đổi | Thấp | Vừa, làm từng phần | Cao |
| Cách kiểm | A so với B/C | A–D, rồi 2 cảnh nữa, rồi một phim | Phải so cả phim |

**Chọn PA2.** PA1 rẻ nhưng để nguyên chuỗi làm mất nghĩa. PA3 bỏ đi đúng phần đã chứng minh giá trị. PA2 cũng dừng được sau mỗi bước nếu video không tốt hơn.

---

## 10. Kiến trúc tối giản đề xuất

**Writer**

1. Nạp IDEA, gán DNA.
2. Thiết kế. Hồ sơ nhân vật gọn: muốn gì, làm gì để được, tấn công thế nào, giọng đổi theo người nghe ra sao.
3. Kiểm thiết kế độc lập, một vòng sửa.
4. Viết.
5. Đọc như người xem lần đầu, kiểm liên tục cứng, sửa lỗi ảnh hưởng người xem.
6. Xuất.

**Seedance**

1. **Kỹ thuật:** ảnh, chỗ đứng, đồ vật, thoại. Mã giữ sự thật.
2. **Đạo diễn:** một lần cho mỗi clip. Đọc trọn cảnh, hồ sơ người có mặt, đoạn DNA gắn với tập, và một câu về cảm xúc người xem. Quyết định shot, máy, diễn, giọng bằng lời tự nhiên.
3. **Compiler:** ghép, in nguyên văn lời đạo diễn. Không rút gọn ý.
4. **Kiểm kỹ thuật:** chỉ những lỗi chắc chắn hỏng hình.
5. **Render, Owner chấm video.**

Không thêm công đoạn, agent, schema hay validator nào. Trách nhiệm rõ: Writer lo câu chuyện và lời thoại; đạo diễn lo cách diễn và cách quay; mã lo sự thật vật lý; video là trọng tài.

### Mười đề xuất, mỗi đề xuất trả lời bốn câu hỏi

| # | Thay đổi | Vì sao, bằng chứng | Có cách đơn giản hơn không? | Kiểm giá trị thật thế nào |
|---|---|---|---|---|
| Đ1 | Thay form diễn xuất và giọng bằng lời tự nhiên, in nguyên văn | Mục 3.1, nguyên nhân 1 và 2; bản sửa tay | Chỉ nới số chữ. Vẫn còn 5 lớp | Video A so với B/C |
| Đ2 | Đưa đoạn DNA của tập và một câu về cảm xúc người xem cho đạo diễn | Bốn mẫu tự do vẫn diễn kín; DNA không đến Seedance | Nạp đúng thẻ làm nhục (Đ3). Nên thử trước | Thêm đúng hai đầu vào này vào C, render |
| Đ3 | Sửa lỗi mã: L11, câu "stays in hand" sai, điều kiện nạp thẻ, câu chỗ đứng ghép trùng | PL B, D3 | Bỏ hẳn L11 cảnh báo và câu tự thêm. Chọn cách này nếu không ai cần chúng | Đọc lại prompt đã nêu; render một clip có ca đó |
| Đ4 | Bỏ luật không ích lợi: SP0, L12, L8, UNMODELED_OP, phép kiểm giọng–mặt | PL B | Đây đã là cách đơn giản nhất | Prompt của phim cũ không xấu đi; ít vòng sửa hơn |
| Đ5 | Để đạo diễn nói ai ở bên nào và quay về ai, một lần cho mỗi trục cảnh | Mục 3.2 | Chỉ bỏ lệnh cấm. Thử cách này trước | the-dropped-pen EP03-S1-A, 2 lượt có và 2 lượt không |
| Đ6 | Hồ sơ nhân vật bốn ý, không viết giọng dạng "never" | 8/9 nhân vật chính cùng một phản ứng | Giữ câu chữ đã sửa trong Acting V2. Được, nhưng hồ sơ dài hơn 11–14% | Cùng thiết kế, viết ba tập, đọc mù, rồi một cảnh video |
| Đ7 | Người hùa có mục đích và lượt trong chuỗi tấn công, ngay từ thiết kế. Không đặt số lượng | Đám đông có lời chỉ 0–2 câu mỗi phim; r044 sửa ở thiết kế cho kết quả tốt | Để khâu kiểm thiết kế bắt. Có lúc sót | Cùng phép thử với Đ6 |
| Đ8 | QC kịch bản gọn; nhãn, đầu kịch bản và lệch thời lượng nhỏ không chặn | r041, r042 tốn vòng sửa cho chữ đầu trang và cho "30.0 > 30" | Chỉ thêm dung sai thời lượng. Chỉ xử lý một ca | Chạy hai bản QC trên nháp r040, r044; so số lỗi người xem thấy |
| Đ9 | Map chỉ còn ngoại lệ, hoặc bỏ | Khoảng 5/16 mục có thông tin mới; B và C khác nhau rất ít trên giấy | Bỏ hẳn. Là nhánh C của phép thử | B so với C, ba cảnh |
| Đ10 | Gộp nhịp và shot; chỉ nạp người có trong clip | 47,6% bản giao việc là phần diễn, gồm cả người vắng mặt | Chỉ lọc người vắng mặt. Làm trước | Một tập: so số token và video |

---

## 11. Kế hoạch thử cô lập

Nguyên tắc: mỗi phép thử đổi một thứ, hai lượt render mỗi bản, chấm mù, chỉ từ video.

| Thứ tự | Phép thử | Trả lời câu hỏi |
|---|---|---|
| **T1** | A, B, C, D cho EP01-S2-B. Đã sẵn sàng, 8 render | Form có làm mất chất lượng không? Map có ích không? Còn cách bản sửa tay bao xa? |
| **T2** | C thêm đoạn DNA và cảm xúc người xem, cùng cảnh | Cái thiếu có phải là kiến thức thể loại không? Chỉ cần nếu D vẫn hơn B và C |
| **T3** | Bản thắng so với A ở hai cảnh khác loại: một cảnh cảm xúc riêng tư, một cảnh đối đầu nam | Có đúng ngoài cảnh này không? |
| **T4** | Vị trí: cùng prompt, có và không có câu nói ai bên nào | Nói quan hệ có giúp không? |
| **T5** | Chỉ đổi lời thoại, cùng cách diễn | Lời thoại có phải nguyên nhân không? Chỉ làm nếu T1–T3 vẫn để lại thoại nhạt |

**Giới hạn của T1.**
- A so với B/C đo cả cơ chế hiện tại, không tách được từng phần. B/C dài hơn A khoảng 60%.
- D đổi cả hành động và đám đông ở tám shot, không chỉ giọng.
- Danh sách khác biệt đầy đủ ở README của gói.

---

## 12. Lộ trình ưu tiên

| Ưu tiên | Việc | Điều kiện bắt đầu |
|---|---|---|
| **1** | Render T1 | Owner duyệt chi phí render |
| **2** | Đ3 và Đ4: sửa câu sai, bỏ luật chết | Owner duyệt. Không phụ thuộc T1 |
| **3** | T2, T3 | Có kết quả T1 |
| **4** | Đ1, và Đ2 nếu T2 tốt; Đ9 | T1–T3 cho thấy bản mới hay hơn |
| **5** | T4, rồi Đ5 | Sau khi sửa câu sai ở Đ3 |
| **6** | Đ6, Đ7, Đ8 ở Writer | Độc lập, trước phim mới |
| **7** | Đ10 | Sau Đ1 |
| **8** | Một phim đầy đủ, rồi khóa | Mục 13 |

Nếu T1 cho thấy B và C không hơn A, và T2 cũng không hơn, thì **không làm Đ1 và Đ2**. Khi đó nguyên nhân nằm ở chỗ khác, và phần diễn xuất nên dựa vào sửa tay cho các cảnh trọng điểm.

---

## 13. Nghiệm thu và điểm dừng

Tôi không đặt mục tiêu phần trăm vì chưa có mốc nền về lỗi video.

**Lấy mốc nền trước:** Owner hoặc một người xem chấm khoảng 20 clip đã có của phim cũ theo phiếu ngắn: kéo xem tiếp hay không, giọng, phản diện, đám đông, lỗi vị trí, lỗi đồ vật.

**So trước và sau:**

| Mặt đo | Cách đo | Mốc nền đã có? |
|---|---|---|
| Sức hút, thoại, diễn và giọng, Visual Storytelling | Owner xem mù, xếp hạng, ghi giây | Chưa |
| Lỗi vị trí, tham chiếu, liên tục | Đếm trên video theo phiếu | Chưa |
| Tỉ lệ render lại, tiền render | Owner ghi mỗi clip: giữ hay làm lại | Chưa |
| Công đoạn, lượt gọi, token, thời gian | `tools/cost_report.py` và bản ghi phiên | Có, mục 7 |
| Vòng kiểm và sửa, số lượt có lỗi | Log lượt chạy | Có, PL mục E |

**Nhận một thay đổi khi đủ cả bốn:**

1. Owner chấm mù và chọn bản mới ở ít nhất hai trong ba cảnh, không cảnh nào tệ hơn rõ.
2. Không có lỗi nặng mới: đổi người, đồ vật sai tay, mất hành động, sai người nói.
3. Không tốn hơn bản cũ.
4. Số quy tắc hoặc số lớp giảm, hoặc ít nhất không tăng.

Không đạt thì gỡ thay đổi đó, không vá thêm.

**Khóa pipeline khi:** một phim đầy đủ chạy trên bản đã đơn giản hóa; Owner xem và không còn lỗi quan trọng nào lặp lại do pipeline; mốc nền cho thấy không có mặt nào tệ đi. Sau đó chỉ mở lại khi cùng một lỗi quan trọng xuất hiện ở ít nhất hai phim và truy được về pipeline.

Số ca test PASS không phải tiêu chí.

---

## 14. Những điều chưa đủ bằng chứng

- **Bỏ form diễn xuất có làm video hay hơn không.** Chưa có render nào. Đây là giả thuyết trung tâm của báo cáo.
- **Performance Map có ích cho video không.** Cả ba vòng A/B trước đều chấm trên giấy.
- Bản sửa tay hay hơn nhờ phần nào: giọng, hành động hay đám đông.
- Lỗi vị trí nào do câu chữ, lỗi nào do model. Mẫu chỉ 9 lỗi, từ phim cũ.
- "Same spot as shot N", ảnh bối cảnh hai nửa và thứ tự shot có gây lỗi không.
- Vì sao lời thoại không đều giữa các phim. Các phim nhiều cảnh có thoại cộc hơn, nhưng mới có bốn phim để so và r042 còn dùng ba DNA.
- Con số 2,6 từ mỗi giây và 90/200 từ mỗi phút có đúng với video không.
- Chi phí thật gồm render và sửa tay.
- Đánh giá lời thoại và giá trị Map là phán đoán của AI đọc văn bản, không phải của khán giả.
