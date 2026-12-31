# Audit pipeline qua phim r118 *The Price of Dad*, 26/12/2026

Chỉ audit. Không sửa kịch bản, thẻ bước, DNA, QC hay công cụ; không chạy lại pipeline; không commit.

## Kết luận

1. **Kịch bản mạnh, quay được, nhưng chưa phải bản không còn chỗ yếu.** Còn hai lỗ hổng logic mức vừa ở đúng hai cảnh quyết định (Ep12, Ep14) và một quãng giữa phim lặp kiểu.
2. **QC và Rewrite có ích thật, nhưng không bảo đảm chất lượng.** Pipeline chỉ bảo đảm "không còn lỗi bắt buộc mà người kiểm nhìn ra". Cả hai lỗ hổng trên đều đi qua QC; ở Ep12, QC còn khẳng định ngược với trang kịch bản.
3. **Cơ chế thật khác với mô tả trong đề bài.** Hai người đọc độc lập hiện hành không phải "Đạo diễn" và "Khán giả". Pipeline không chấm điểm, và không có mốc 96/100 ở bước nào.

## 1. Chất lượng bản cuối

Cách chấm: tôi ghi nhận xét trước khi mở báo cáo QC, nhưng đã biết 8 nghi vấn nên không hoàn toàn mù. Vì vậy tôi cho hai agent mới đọc bản cuối, không biết 8 nghi vấn và không biết báo cáo cũ. Tôi không cho điểm số, vì không có thang nào đã được hiệu chuẩn.

| | Đạo diễn (mù) | Khán giả lần đầu (mù, đọc từng tập) |
|---|---|---|
| Kết luận | Sửa nhỏ rồi quay. 0 lỗi nghiêm trọng, 4 vừa, 4 nhỏ | Muốn xem tiếp 7–10 trên 10 ở mọi tập, cao nhất Ep10 |
| Mạnh nhất | Mở phim; Ep10 viết tay trái; Ep11 bàn tay chặn tờ giấy; Ep13 không ôm con | Ep10, Ep12, Ep5 |
| Yếu nhất | Ep12 và Ep14 hở logic; quả báo của Ray nhẹ; một đêm, hai căn phòng | Ep6; cuộc cãi ở Ep8–9; nửa sau Ep14 |
| 30 giây đầu | Đạt, hiểu ngay ai mất gì | Giữ được, nhờ tin nhắn còn $212 và "That's my money." |
| Thỏa mãn | "Buồn hơn là hả dạ" | "Lặng chứ không hả hê"; Ray trả giá chưa đủ |

## 2. Timeline

Giờ Việt Nam, theo bản ghi phiên. Cả lượt chạy khoảng 21 phút, ở chế độ tương tác, không qua runner.

| Giờ | Việc | Kết quả |
|---|---|---|
| 00:20 | Nạp IDEA, chọn BCQB V2.1 | |
| 00:23–00:26 | Ba phương án, thiết kế, chia tập | |
| 00:26–00:29 | Kiểm thiết kế (Opus, agent mới) | **FAIL**, 2 phải sửa: O1 (Ray có thể nói "có" mà không mất gì), O2 (sao bán van mà không bán xe đỏ) |
| 00:30–00:31 | Sửa thiết kế, chính người đó kiểm lại | Đạt |
| 00:32–00:34 | Writer viết 15 tập, đóng băng `draft-1` | 31,4 phút ước tính |
| 00:34 | Mở cùng lúc QC chính (Opus), người đọc A và B (Sonnet) | |
| 00:35 / 00:36 | B xong / A xong | B: 0 phải sửa, 4 ghi nhận. A: 1 phải sửa, 9 ghi nhận |
| 00:37 | QC chính xong, chưa xem A và B | **Đạt, 0 phải sửa** |
| 00:39 | QC đối chiếu A và B | **Sửa cục bộ, 1 phải sửa**: R8 (Marcus là ai, Daniel mất gì) |
| 00:39 | Rewrite | Sửa R8 và khoảng mười chi tiết nhỏ, ở 8 tập |
| 00:40 | Chính người QC đó kiểm lại, cổng mở, ghép bản cuối | Đạt, 31,8 phút |

**Điểm từng lượt: không có.** `GENERAL_QC.md` ghi "Không có thang điểm có trọng số, không cộng thành tổng".

**Không xác minh được:**
- Báo cáo đánh giá bên ngoài: tôi chỉ có 8 câu hỏi, không có bản gốc.
- Nhận xét "Người xem lần đầu" của QC trước khi nó đọc thiết kế: không có bản nào được lưu (mục 5).

## 3. Tám nghi vấn và đường đi của từng lỗi

| # | Phán quyết | Xuất hiện từ | QC | Rewrite |
|---|---|---|---|---|
| 1. Xung đột lặp Ep2–11 | **Đúng một phần** | IDEA đặt khung, thiết kế chia nhịp | Thấy (R1, R2), xếp nhẹ | Không giao, còn nguyên |
| 2. Dễ đoán | **Đúng về kết quả, sai về cách tới** | IDEA khóa kết cục | Thấy từng chỗ, không gộp thành nhận định | Không giao |
| 3. Động cơ Daniel | **Đủ về cảm xúc, yếu ở lúc lấy tiền** | IDEA | Chỉ hỏi "có thành kẻ ác không" | Không giao |
| 4. Ep12, chở đi Tampa | **Đúng, là lỗi thật** | **Writer** | **Bỏ sót, khẳng định ngược** | Không giao |
| 5. Bán van, giữ SUV | **Đúng một nửa** | Thiết kế | Kiểm thiết kế thấy; đóng khi mới giải quyết một nửa | Sửa bề mặt |
| 6. Quả báo | **Đúng DNA; phần của Ray nhẹ** | IDEA | Chấm đạt, không nêu chỗ nhẹ | Không giao |
| 7. Văn chương hơn thương mại | **Không xác nhận ở toàn phim** | IDEA | Không ai được hỏi riêng câu này | |
| 8. Ngân hàng, giấy xe | **Nhất quán, đủ dùng** | | Kiểm đúng | Vá hai chỗ nhỏ |

**#1.** Điều Daniel muốn không đổi từ Ep2 tới Ep11, nhưng thứ anh đòi mẹ trả thì đổi: im lặng, tên bà, việc làm, chỗ ngồi, tội khiến Ray bỏ đi. Vì vậy phim không dậm chân toàn bộ. Hai quãng yếu thật:
- Hoãn nói thật ở Ep2–4: "I will.", rồi "After we eat."
- Cùng câu hỏi "ai trả tiền xe" ở Ep7–9.

R2 ghi Ep8 là "lần thứ hai hai mẹ con nói riêng về tiền trong bếp". Thực ra là lần thứ ba, vì Ep7 cảnh 2 cũng vậy. QC đếm thiếu nên xếp nhẹ hơn thực tế.

**#2.** Khán giả mù đoán bố không ở lại từ Ep1–3, "xe hỏng" là bịa ở Ep3, bán van ở Ep7. Không đoán được: mẹ phủ nhận trước khách (Ep5), mẹ ngồi xuống ăn (Ep9), "so I bought him a *car!*" (Ep10). Mong muốn xem tiếp vẫn cao, nên dễ đoán chưa làm phim mất sức kéo.

**#3.** Găng tay, thẻ quà và lời nói dối của mẹ làm động cơ đáng tin. Chỗ mới chỉ được nói ra là lúc lấy tiền: "It was just sitting there." Khán giả mù mất cảm tình ở Ep8, khi anh xin mẹ 64 tuổi đi làm tiếp. IDEA cố ý dựng Daniel như vậy, nên đây là rủi ro cảm tình, chưa phải lỗi logic.

**#4, bằng chứng rõ nhất của audit này.**
- Thiết kế C11 chỉ cho Ray một lý do: "how's he supposed to get there?" Lời đề nghị chở đi trả lời trọn lý do đó.
- Writer thêm một lý do ở Ep12: **"You can't live down there without a car, champ."** Lời đề nghị không trả lời lý do này.
- QC viết: "Vì sao không để con chở đi? … **Không còn cớ nào.**" Câu trên trang nói ngược lại.
- Người đọc B không ghi gì. Ep12 trong `draft-1` và bản cuối giống nhau từng byte.
- Giảm nhẹ: Ep13 có phép thử sạch hơn ("No car. Just sit down.", Ray vẫn đi). Vì vậy tôi xếp mức vừa. Đạo diễn mù cũng tự thấy lỗi này.

**#5.** Phát hiện O2 nêu hai điều: vì sao không bán xe đỏ, và "anh chỉ đổi một chiếc xe lấy chiếc ngang giá". Bản sửa trả lời điều đầu: xe đỏ chỉ được 30.000, thiếu 8.400. Điều thứ hai không ai trả lời: Daniel vẫn giữ một chiếc xe 30.000 có thể bán để làm lại. Người kiểm vẫn ghi `đã sửa`. Người đọc B vấp ở cái thang trên xe đỏ (B4), nhưng việc đó được gộp vào chuyện Marcus. Cả hai người đọc mù của tôi đều vấp lại ở đây.

**#6.** Hậu quả sinh từ chính hành động của Ray: tay ông chặn tờ giấy. Điều đó đúng CORE. Nhưng chuyện bỏ con 24 năm không ai gọi tên trước mặt ông, và ông còn nhận được 40 đô. IDEA chỉ hứa Ray mất món quà và cơ hội. Muốn hả dạ hơn là quyết định ở cấp IDEA, không phải việc của QC.

**#7.** Mở phim và các đòn phản công kéo tốt. Rủi ro thương mại nằm ở hình ảnh ít đổi (một đêm, hai phòng) và khoản trả thiên về buồn.

**#8.** Các phép tính khớp: 38.400 + 212 = 38.612; 39.000 − 38.400 = 600. Luật "tên ai trên giấy thì xe của người đó" giữ nguyên ở Ep2, 11, 14. Tiện tay nhưng chấp nhận được: tiền báo chuyển xong đúng lúc trao chìa, séc ngân hàng ngày thứ Bảy.

## 4. Pipeline đã làm tốt

- **Kiểm thiết kế là tầng mạnh nhất.** O1 tạo ra cú chữ "D" và bàn tay Ray ở Ep11, được đạo diễn mù gọi là "đòn tốt nhất phim".
- **Hai người đọc mới có giá trị.** QC một mình cho 0 lỗi; nhờ A và B mà thấy R8. Qua 11 phim r108–r118, số mục phải sửa tăng từ 29 lên 61 sau lượt này, và phim nào cũng tăng.
- **Rewrite sửa đúng gốc khi được giao rõ.** R8 đã hết, không thấy lỗi mới.

## 5. Kiểm định cơ chế

| Câu hỏi | Trả lời |
|---|---|
| Hai QC có độc lập? | **A và B: có.** Phiên riêng, mở trước khi có báo cáo nào, chỉ đọc file được giao. Nhưng QC chính là người phân xử phát hiện của họ, rồi tự kiểm lại bản sửa. |
| Hai vai có khác biệt hữu ích? | **Có.** A bắt đạo cụ và liên tục, B bắt nguyên nhân. Trùng nhau một chỗ (Marcus). |
| QC khán giả có như khán giả đại chúng? | **Không có vai đó.** B hỏi "vì sao việc này xảy ra". Sức kéo, chán, thỏa mãn chỉ do QC chính xét, trong cùng phiên với hơn chục tiêu chí khác, và giọng báo cáo là giọng người phê bình tay nghề. |
| QC phân biệt động cơ được giải thích với động cơ thuyết phục? | **Chưa ở phim này.** Quy tắc có (G2, G4). Báo cáo không xét câu hỏi về người đàn ông 33 tuổi. |
| Điểm tổng che lỗi? | **Không, vì không có điểm.** Thứ che là nhãn `lựa chọn sáng tạo`: chỗ yếu được ghi lại mà không tạo việc sửa. |
| Rewrite đúng lúc, đúng phạm vi? | Đúng luật, nhưng chỉ chạy khi có `phải sửa`. Nếu không có A và B, phim này không có vòng sửa nào. |
| Nghiệm thu đo tuyệt đối hay cải thiện? | **Không phải cả hai.** Nó đo "mã cũ đã đóng, chỗ sửa không gây hại". Thẻ 07 ghi "Không chấm lại toàn phim". |
| Đáng tin với mục tiêu 96/100? | **Không.** Không có thang điểm hay mốc 96 trong quy trình. Cổng mở chỉ có nghĩa là không còn mục mở. |

**Sai quy trình ở riêng lượt này.** Thẻ 07 đòi QC ghi phần "Người xem lần đầu" trước khi mở IDEA. Ở r118, QC đọc IDEA lúc 00:35:19, đọc thiết kế lúc 00:35:39 và chỉ viết báo cáo lúc 00:37:50. Nó tự khai điều này và `REPORT.md` có ghi lại, nhưng cổng vẫn mở. Runner tự động tách lượt này; chế độ tương tác chỉ dựa vào lời dặn.

## 6. Nguyên nhân gốc: cá biệt hay hệ thống

| Nguyên nhân | Loại | Căn cứ |
|---|---|---|
| **N1.** Không người đọc mới nào giữ câu hỏi "có muốn xem tiếp, có thỏa mãn không"; chỗ kéo yếu mà QC thấy thường không thành việc sửa | **Dấu hiệu hệ thống** | 10 trên 11 phim r108–r118 có chỗ kéo yếu hay dễ đoán bị xếp `lựa chọn sáng tạo`. Trong 61 mục phải sửa, chỉ 2 mục gắn G1/G5. Phản chứng: r116 có một mục loại này được giao và được sửa. Tôi chưa kiểm từng chỗ có đáng sửa không. |
| **N2.** Đóng một phát hiện khi mới trả lời một nửa (O2) | Cá biệt, cần theo dõi | Thấy rõ ở một phim |
| **N3.** QC tự trả lời phép hoài nghi mà không đối chiếu câu ngược lại trên trang (Ep12) | Cá biệt, đã có tiền lệ gần giống | Audit 23/12 ghi ở r102: QC khen một cái giá mà trang không cho thấy |
| **N4.** Lượt người xem lần đầu bị ghi muộn | Cá biệt | Kiểm 11 phim từ r107 tới r117: đều ghi trước khi mở thiết kế, trừ r112 ghi sau khi đọc IDEA |

## 7. Phương án tối thiểu

**Đề xuất: chưa sửa pipeline. Thử N1 ngoài pipeline trước (mục 8).** Nếu phép thử đạt thì mới làm P1.

| | Thay đổi | Tác động | Nguy cơ |
|---|---|---|---|
| **P1** (cho N1) | Chuyển lượt "Người xem lần đầu" từ QC chính sang một người đọc mới, đọc từng tập và ghi dự đoán, mức muốn xem tiếp, chỗ muốn lướt. **Chuyển chỗ, không thêm lớp:** QC chính bỏ mục đó và phải trả lời phát hiện của người này như với A và B | Có giọng khán giả thật sự tách khỏi giọng phê bình; giải quyết luôn N4 | Sửa theo khẩu vị, làm phẳng phim. Thêm một agent, khoảng 86 nghìn token và hơn một phút mỗi phim |
| **P2** (cho N2, N3) | Thay câu chữ sẵn có, không thêm luật: khi đóng `đã sửa`, trả lời đủ từng vế của phát hiện gốc; khi trả lời phép hoài nghi, trích cả lý do nhân vật nêu lẫn câu đáp lại nó | Chặn đúng hai lỗi lọt của phim này | Báo cáo dài hơn. Căn cứ mới có một phim, nên chờ thêm phim |

**Không nên làm:**
- Đặt ngưỡng 96/100: không có thang hiệu chuẩn, dễ thành đuổi điểm.
- Bắt sửa mọi `lựa chọn sáng tạo`: đợt thử 23–24/12 siết thẻ chỉ tốt hơn chút ít và không đạt nghiệm thu.
- Bỏ A hoặc B để lấy chỗ: họ đang bắt nhiều lỗi thật nhất.

**Riêng phim này,** nếu Owner muốn sửa trước khi quay, chỉ cần vài câu: bỏ câu "You can't live down there without a car, champ." ở Ep12, và ở Ep14 cho thấy vì sao Daniel giữ xe đỏ. Phim đã niêm phong nên phải kiểm lại phần đổi.

## 8. Cách kiểm chứng

1. Lấy `draft-1/viewer` của 6 phim đã xong (r108, r110, r112, r113, r115, r117). Cho mỗi phim một người đọc khán giả như P1. Không chạy lại pipeline. Ước tính khoảng 0,5 triệu token.
2. Trộn phát hiện mới với các chỗ QC đã xếp `lựa chọn sáng tạo`, giấu nguồn. **Owner chấm** từng chỗ: đáng sửa hay không.
3. Giữ P1 nếu người đọc này tìm ra ít nhất một chỗ Owner thấy đáng sửa mà QC bỏ sót hoặc xếp nhẹ, ở 4 trên 6 phim trở lên, và phần lớn phát hiện của họ không phải khẩu vị.
4. Theo dõi N2 và N3 trên ba phim tiếp theo. Lặp lại thì làm P2.

**Giới hạn:** mọi người đọc trong audit này đều là model Claude, có thể chung điểm mù. Chưa có người xem thật và chưa có video.

## Bằng chứng

- Ba bản chấm mù: `docs/audit_r118_20261226/`
- Lượt chạy: `runs/r118-price-of-dad/` (`qc/`, `script-qc.before-readers.md`, `draft-1/`, `FIX-LOG.md`)
- Bản ghi phiên: `e07845bf-52c0-4e03-911c-2c27dd8446c3` và bốn agent con
