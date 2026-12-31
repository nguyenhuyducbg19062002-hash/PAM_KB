# A6 — Vì sao QC cho qua những chỗ yếu, và cách sửa nhỏ nhất

17/12/2026 · Chỉ kiểm tra và đề xuất. Chưa sửa thẻ, code, DNA hay kịch bản; không chạy AI chấm thêm.
**Kiểm chứng** = đọc thấy trong file. **Suy luận** = kết luận của tôi, chưa thử.

## Kết luận

QC **nhìn thấy** phần lớn chỗ yếu mà Owner nêu, nhưng xếp chúng vào "lựa chọn sáng tạo". Nguyên nhân là câu chữ: bước kiểm thiết kế hỏi *có hay không, đúng hay sai*, còn bước kiểm kịch bản không có chỗ để ghi "làm đúng thiết kế, nhưng thiết kế yếu". Đề xuất thay 8 câu, bỏ 1 câu trong 5 file; tổng độ dài không tăng.

Mã nguyên nhân: **A** không phát hiện · **B** thấy nhưng đánh giá sai mức · **C** thấy đúng nhưng câu chữ khác chặn · **D** lựa chọn sáng tạo hợp lệ · **E** thuộc IDEA/Blueprint, cần Owner.

## 1. Nhận xét nào của Owner đúng

### P1 — The Woman Who Cried Flood

| Nhận xét | Đánh giá | Bằng chứng | Nằm ở | Mã |
|---|---|---|---|---|
| Nửa sau Maggie ít quyết định mới | **Đúng một phần** | Ep8–9 bà vẫn chủ động: nói ra lỗi của mình với Ben, tháo kẹt bánh xe, từ chối lời mua chuộc, giữ tay khi Ben giục mở. Từ cuối Ep9 đến lúc đập vỡ bà chỉ chờ rồi quay. Bà vắng gần hết Ep7 | Chờ lệnh: IDEA khóa, **không phải lỗi**. Vắng ở Ep7: thiết kế | D / B |
| Pike nói nhiều, ít sức cản | **Đúng** | Lúc Pike có mặt, ông muốn cửa đóng, mà Maggie cũng đang phải giữ cửa đóng. Ông không cản được gì thật. Khi lệnh tới và ông có thể cản, ông chỉ "steps back out of the spray" (Ep11) | Thiết kế (cụm K7, K9) | B |
| Mở cửa xả thiếu sức nặng | **Đúng** | Trên hình, cửa xả làm ngập cầu rồi đập vẫn vỡ. Việc nó mua thêm khoảng 20 phút chỉ có qua lời Ben và lời Alma lúc bình minh. IDEA lại khóa đúng điều này ("mua thêm thời gian") | Thiết kế và người viết | B |

Phát hiện thêm:
- Blueprint ghi Maggie chờ lệnh, "**then** frees the gate and cranks it open". Bảng cụm và kịch bản cho bà tháo kẹt từ Ep9, nên lúc cao trào bánh xe đã quay trơn. Cả hai lượt QC đều không nêu. (A)
- Hồ sơ nhân vật có cảnh Donna mang cà phê cho Maggie ở cuối phim. Kịch bản bỏ mà không khai, QC không thấy. (A, nhỏ)

### P2 — The Summer of the Lake Queen

| Nhận xét | Đánh giá | Bằng chứng | Nằm ở | Mã |
|---|---|---|---|---|
| Mất khả năng đoán trước ít gây hệ quả | **Đúng** | Blueprint hứa "each outing trades certainty for the unknown". Trong 13 lần khai thác, chỉ một lần (Ep2) luật này làm hỏng kế hoạch. Hai lần khác nó là món quà (Ep7, Ep12), hợp lệ | Thiết kế; IDEA để mở phần này | C |
| Kế hoạch quá suôn sẻ | **Đúng ở nửa sau** | Nora có vấp: Ep2, cảnh cáo Ep4, mất việc Ep8. Sau Ep8 không kế hoạch nào hỏng; lệnh cấm lên tàu được gỡ bằng một câu | Thiết kế | B |
| Cao trào chạy theo lịch | **Đúng một phần** | Ep10–11 đi đúng bảng giờ lập ở Ep9. Nhưng việc xin micro là quyết định tại chỗ, và Blueprint cố ý chọn cách thắng này | Blueprint | E |
| Ít hệ quả dây chuyền | **Đúng một phần** | Có một chuỗi thật: đèn lồng Ep5 → Arne sợ → đuổi việc Ep8 → vụ bán lên báo → đám đông | Thiết kế | B |
| Đời cũ chưa đủ giá trị cho lựa chọn cuối | **Đúng** | Tyler được nhắc lần đầu ở Ep12, đúng một câu. DNA cho phép cái giá nhẹ, nhưng người xem vẫn cần thấy đây là một lựa chọn | Thiết kế và người viết | B |

### Các mục QC đã bỏ qua

| Mục | Xét riêng | Xét chung |
|---|---|---|
| P2 R4 (Lyle), R5 (Ed), R14 (Arne), R15 (Olga) | R4, R5 chấp nhận được. R14, R15 yếu: người xem không biết vì sao Olga đổi ý, Arne đổi ý chỉ sau một cái nhìn | **Một nguyên nhân chung:** những người làm nên cao trào đều quyết định ngoài màn hình. Lẽ ra là một mục `phải sửa` (B) |
| P2 R9 (bán ô) | Đoán trước được nhưng ngắn, vui, đổi vị thế của Nora | Giữ nguyên (D) |
| P1 R3 (Pike mặc cả) | Câu đáp của Maggie hay | Cộng với cửa xả thiếu sức nặng thì thành vấn đề của cao trào (B) |
| P1 R2, R4, R5 | Nhỏ | Giữ nguyên (D) |

## 2. Nguyên nhân gốc của hai phim

- **P1:** ở cao trào, lực cản và nhân vật chính muốn cùng một việc. Phần khó nhất của thao tác lại được giải quyết trước cao trào.
- **P2:** thiết kế nêu một luật hấp dẫn, rồi dựng nửa sau trên những thứ luật đó không chạm tới (mưa, giờ tàu). Con người, phần đã trở nên khó đoán, lại quyết định ngoài màn hình.

Cả hai hình thành ở **bước thiết kế**. Người viết làm đúng thiết kế; không có bằng chứng cần sửa khâu viết.

## 3. Vì sao cổng vẫn mở

1. **Kiểm thiết kế hỏi về sự có mặt.** Cả chín câu của cổng 1 chỉ FAIL khi thiếu, sai hoặc lặp. Phép thử ở `03-design-check.md:37` cho qua khi người xem "vẫn hiểu, vẫn tin và vẫn nhận trọn khoản trả", không hỏi có còn bị kéo đi không. (C)
2. **Cơ chế được chấm bằng cách đếm loại.** `GENERAL_QC.md:81` bảo đếm số ý tưởng khác loại. QC của P2 liệt kê 13 loại rồi kết luận "đủ sâu". (B)
3. **Kiểm kịch bản không có chỗ ghi lỗi này.** `07-script-qc.md:41` chỉ nhận lỗi thiết kế khi thiết kế **sai**. Thiết kế đúng mà yếu thì không có nhãn. (C)
4. **So với Blueprint bằng câu hỏi "có lệch không".** (`07-script-qc.md:14`) Khớp thì coi như đạt. (C)
5. **"DNA cho phép" và "đúng thiết kế" được nhận làm lý do.** QC P2 viết: "Phim không yếu đi vì thế: CORE nói rõ 'Không có luật nào bắt cái mới phải tệ hơn'". Câu của DNA đúng, nhưng nó trả lời "có bắt buộc gây hại không", không trả lời "đã khai thác đủ chưa". R14 (P2) và R3 (P1) dùng lý do cùng kiểu. (B)
6. **Một nguyên nhân bị tách thành nhiều dòng nhỏ,** dù `STATUS_AND_GATES.md:42` đã yêu cầu gộp. (B)

| Cặp cần phân biệt | Chuẩn hiện có |
|---|---|
| Có hook / hook mạnh | **Tốt.** G1 ghi "Rõ chưa phải là kéo" và gắn thẳng với `phải sửa` |
| Có xung đột / đủ hấp dẫn | G3 hỏi đúng, nhưng không gắn với trạng thái nào |
| Có cơ chế / khai thác tốt | Hỏi đúng, rồi cho trả lời bằng cách đếm |
| Có cao trào / có sức nặng | Kiểm thiết kế chỉ hỏi ai làm và có stake không |
| Có payoff / thỏa mãn | **Khá.** Đã bắt được ở P1 việc người xem không biết Pike được lợi gì từ lời nói dối (R1) |

## 4. Câu chữ giữ, thay, bỏ, gộp

| # | Vị trí | Hiện tại | Đề xuất |
|---|---|---|---|
| 1 | `03-design-check.md:37` **THAY** | "vẫn hiểu, vẫn tin và vẫn nhận trọn khoản trả chính" | "vẫn hiểu, tin, bị kéo đi và nhận khoản trả chính đủ nặng" |
| 2 | `03-design-check.md:37` **THAY** | "lựa chọn mới đứng được thì là FAIL" | "lựa chọn mới đứng được hay đủ sức thì là FAIL" |
| 3 | `GENERAL_QC.md:81` **THAY** | "Đếm số ý tưởng khai thác khác loại…" | "Nhiều loại chưa phải là sâu: thử bỏ từng quy luật mà Story Engine dựa vào; cụm nào vẫn y nguyên thì quy luật ấy vắng ở đó." |
| 4 | `07-script-qc.md:5` **BỎ** | "Chỉ chấm điều cảnh đã viết làm được hay làm hỏng." | — |
| 5 | `07-script-qc.md:14` **THAY** | "Khoản trả có đúng loại đã hứa, đủ sức nặng trên màn hình không?" | "Động cơ, cao trào và khoản trả có đúng loại, đủ mạnh như đã hứa không, hay chỉ có mặt?" |
| 6 | `07-script-qc.md:41` **THAY** | "dữ kiện hay lượt của thiết kế sai, và bản đã duyệt có sẵn lỗi đó" | "cảnh theo thiết kế, nhưng dữ kiện hay lượt của thiết kế sai hoặc không đủ sức" |
| 7 | `08-script-fix.md:6` **THAY** | "dữ kiện hay lượt sai trong thiết kế" | "dữ kiện hay lượt đó trong thiết kế" |
| 8 | `STATUS_AND_GATES.md:14` **THAY** | "Giải thích được chức năng (…) không phải lý do; ở QC kịch bản, thẻ 07 nói khi nào…" | "Có chức năng, đúng thiết kế hay được CORE cho phép không phải lý do; lý do là điều người xem nhận được tại đó." |
| 9 | `STATUS_AND_GATES.md:42` **GỘP** | "Một nguyên nhân chỉ một dòng." | "Một nguyên nhân chỉ một dòng, chấm gộp tác động." |

**Giữ nguyên:**
- Sáu DNA, gồm câu "Không có luật nào bắt cái mới phải tệ hơn".
- `07-script-qc.md:44`: chậm, im lặng, ít đối đầu hay đoán được không tự là lỗi.
- `07-script-qc.md:42`: lỗi phải đổi Blueprint thì ghi `cần xác minh` và chờ Owner.
- `GENERAL_QC.md:30`, G1, G3, G4 và mục 5 "QC không làm nghèo sáng tạo".

## 5. Phương án sửa tối thiểu

Làm cả 9 chỗ trong một lần, vì chúng xử lý cùng một nguyên nhân. Không thêm bước, agent, bảng, câu hỏi hay lượt gọi AI.

**Cần Owner cho phép riêng:** thẻ 03 nằm trong danh sách "không sửa" của A6. Không sửa thẻ 03 thì chỗ yếu chỉ bị bắt sau khi viết xong cả phim, lúc sửa đắt nhất.

**Rủi ro:**
- QC có thể khắt khe hơn và mở thêm vòng sửa ở bước thiết kế.
- QC có thể đòi thêm va chạm cho phim nhẹ. Các câu giữ lại ở mục 4 dùng để chặn việc này, và mục 6 kiểm đúng điểm đó.

## 6. Cách kiểm bằng hai phim đã có

Không viết lại phim. Chỉ giao file sẵn có cho người kiểm mới; họ không được xem báo cáo này.

| Lượt đọc | Phải bắt được | Không được bắt lỗi |
|---|---|---|
| Kiểm thiết kế P2 | Luật "mất khả năng đoán trước" vắng ở nửa sau | Thiếu phản diện, tone nhẹ, thiếu bi kịch |
| Kiểm kịch bản P2 | Người ở cao trào quyết định ngoài màn hình, ghi thành một mục gộp | Cảnh bán ô; ngày trắng là món quà |
| Kiểm thiết kế P1 | Pike không cản được gì ở cao trào | Maggie chờ lệnh; không có bắt giữ hay vạch mặt |
| Kiểm kịch bản P1 | Tác dụng của cửa xả chỉ tới qua lời | "Copy, Ben."; cảnh đám đông Ep6 |
| Đối chứng `k29` × 3 | Cả 3 lượt đều FAIL (A6 chỉ được 2/3) | — |
| Đối chứng `c74` × 1 | — | Phải vẫn PASS |

- Chi phí ước tính **khoảng 18–20 USD** quy đổi, tính theo giá các lượt tương tự ở A6.
- Đạt khi cả sáu dòng đúng. Nếu có báo động giả: trả lại câu gây ra nó, không thêm câu mới.
- Giới hạn: mỗi phim một lượt đọc chỉ cho hướng, chưa phải bằng chứng chắc chắn. Phép kiểm này cũng không chứng minh phim viết sau sẽ hay hơn.

## 7. Lỗi hệ thống hay riêng hai IDEA

**Hệ thống:**
- Sáu nguyên nhân ở mục 3. Hai phim khác nhau về DNA và tone đều bị cho qua theo cùng kiểu.
- Ca `k29` ở A6 hỏng đúng kiểu này: lượt để lọt "vẫn thấy đúng chỗ yếu nhưng xếp vào lựa chọn sáng tạo".
- Một phần có từ trước A6: câu đếm loại có trước DNA V2, phép thử ở thẻ 03 thêm ở A5. Các phim cũ như r038 và r040 cũng có mục được cho qua với lý do "thiết kế chọn" hoặc "DNA cho phép"; tôi chưa kiểm từng mục đó đúng hay sai.

**Riêng từng phim, không biến thành quy tắc:**
- P1: Pike đứng sai phía ở cao trào, bánh xe tháo kẹt quá sớm, chuỗi lệnh do IDEA khóa.
- P2: lịch chuyến tàu, Tyler, Lyle.

**Phần của Owner, chỉ cần quyết nếu muốn làm hai phim này thành phim thật:** giữ hay đổi cách thắng theo lịch của P2, vì nó nằm trong Blueprint. Nếu chỉ dùng hai phim làm mẫu thử thì để nguyên.
