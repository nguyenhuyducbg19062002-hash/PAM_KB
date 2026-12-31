# HANDOFF SUMMARY — GEPA STUDIO
## Chốt nghiên cứu 6 DNA và chuyển sang tối ưu toàn bộ hệ thống IDEA → Kịch bản → QC

**Ngày chốt lộ trình:** 06/12/2026 (giờ Việt Nam).  
**Nhiệm vụ tại cửa sổ mới:** chuẩn bị yêu cầu Claude audit tổng thể pipeline viết kịch bản. Chưa triển khai sửa code.  
**Repo:** `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`.

Tài liệu này hợp nhất handoff P5/r037 do Owner cung cấp, kết quả nghiên cứu và audit chéo Visual Storytelling của sáu DNA, cùng lộ trình sáu giai đoạn vừa chốt. Không phải báo cáo audit mã nguồn mới. Các nhận định về mã nguồn cần Claude kiểm chứng tại repo.

---

## A. Đóng băng bộ 6 DNA đã hoàn thành

| DNA | Bản chính thức | Số chức năng Visual mở | Evidence (lưu riêng) |
|---|---|---:|---|
| Sinh tồn – Tận thế | `SINH_TON_TAN_THE_DNA_V1.2.md` | 5 | `SINH_TON_TAN_THE_VISUAL_EVIDENCE_V1.0.md` |
| Hệ thống – Nâng cấp | `HE_THONG_DNA_V1.2.md` | 5 | `HE_THONG_VISUAL_EVIDENCE_V1.0.md` |
| Dị năng – Siêu năng | `DI_NANG_DNA_V1.2.md` | 5 | `DI_NANG_VISUAL_EVIDENCE_V1.0.md` |
| Xuyên không | `XUYEN_KHONG_DNA_V1.2.md` | 6 | `XUYEN_KHONG_VISUAL_EVIDENCE_V1.0.md` |
| Trùng sinh | `TRUNG_SINH_DNA_V1.4.md` | 7 | `TRUNG_SINH_VISUAL_EVIDENCE_V1.0.md` |
| Bất công – Quả báo | `BATCONG_QUABAO_DNA_V1.3.md` | 6 | `BATCONG_QUABAO_VISUAL_EVIDENCE_V1.0.md` |

Tất cả đã được tạo ở các cửa sổ nghiên cứu; không mặc định rằng chúng đã được thay thế trong repo Claude. Kiểm tra nội dung và phiên bản thực tế, không suy diễn từ tên file hoặc hậu tố trùng tên. Evidence phục vụ truy xuất nghiên cứu/audit, không nạp mặc định vào Writer.

### A1. Kết luận audit chéo Visual

- Đã đối chiếu trực tiếp sáu phần Visual và điều khoản DNA nền liên quan. Tổng cộng 34 chức năng mở; **không phải 34 tiêu chí QC**. Không phát hiện xung đột trực tiếp giữa các phần Visual. Nguy cơ rập khuôn trong bản thân các phần Visual thấp, nhưng chưa thử trên pipeline.
- Các nguyên lý chung (công dụng thực tế, thay đổi trạng thái, kỳ vọng/giải tỏa, nhân quả, phân định DNA) lặp lại có chủ đích vì mỗi DNA cần hoạt động độc lập. Không xóa các phần này chỉ vì giống tên.
- Bản sắc riêng: Sinh tồn — điều kiện sống/an toàn; Hệ thống — cơ chế điều phối; Dị năng — công dụng khả năng phi thường; Xuyên không — chênh lệch thực tại/thân phận; Trùng sinh — trải nghiệm kiếp trước tác động lựa chọn hiện tại; Bất công — quyền lợi bị xâm phạm, phản công, hậu quả và phục hồi.
- Một tình huống có thể đồng thời tạo giá trị cho nhiều DNA. Ví dụ hệ thống cấp nâng cấp căn cứ, căn cứ chống bão và gia đình được bảo vệ: cơ chế cấp phát thuộc Hệ thống; công dụng sống còn thuộc Sinh tồn. Không tách thêm cảnh chỉ để đủ DNA.
- Không ép tất cả cảnh có biến đổi vật chất, không ép giảm thoại, không bắt nhân vật phải tự lực, không bắt mỗi công dụng phải qua đủ bước nhận–thử–dùng–chứng minh. Nếu cơ chế cho phép kết quả tức thời thì bảo toàn giá trị đó. Hình ảnh, hành động, thoại, chữ, âm thanh và diễn xuất có thể phối hợp.

### A2. Điểm cần lưu ý khi tích hợp

**F01 — Phạm vi Bất công – Quả báo:** DNA nền còn các diễn đạt như mọi Micro Drama phải theo năm cơ chế của nó, chuỗi đối đầu bảy mắt xích, tái hiện chính xác vật/câu sỉ nhục và cắn xé nội bộ. Đây là nguy cơ từ DNA nền chứ không phải lỗi mới của Visual. Claude cần audit cách pipeline áp dụng phạm vi và thẩm quyền, không áp Bất công lên mọi thể loại. Nếu xác nhận mâu thuẫn thật sự thuộc chính DNA, báo Owner riêng; không tự sửa DNA đã duyệt hoặc dùng quy tắc pipeline để âm thầm phủ định nguyên lý đã chọn.

**F02 — Nhầm nguồn giá trị:** phân biệt Hệ thống cấp phát với Dị năng thi triển; ký ức Trùng sinh với chênh lệch Xuyên không; công cụ phản công với ý nghĩa Quả báo; cấp tài nguyên với công dụng Sinh tồn. Một thành quả có thể đồng thời phục vụ nhiều DNA, không bắt gán độc quyền máy móc.

**F03 — Ép trình tự:** không biến các chức năng mở thành chuỗi cảnh bắt buộc, quota, checklist hoặc tiêu chí kiểm tra độ phủ. Không sinh bước trung gian giả tạo để minh họa cơ chế.

### A3. Quyết định về schema Visual

**Chưa tạo `VISUAL_STORYTELLING_SCHEMA_V1.0` độc lập.** Không tạo DNA Visual chung, bước Visual riêng hoặc QC Visual song song. Chuẩn hóa cách vận dụng trong cấu trúc pipeline hiện có nếu audit chứng minh cần. Chỉ cân nhắc schema dữ liệu kỹ thuật khi có nhu cầu cụ thể về giao tiếp giữa các bước, lưu trạng thái, kiểm chứng hoặc xuất dữ liệu mà cấu trúc hiện tại không đáp ứng được.

Nguyên tắc định hướng: Visual Storytelling giúp khán giả trực tiếp cảm nhận giá trị đặc trưng của DNA qua hành động, sự kiện, diễn biến và hệ quả. Khai thác linh hoạt theo IDEA và lời hứa cảm xúc; không cộng dồn chức năng, áp đặt mô típ, tạo cảnh để đủ tiêu chí hoặc làm mềm cảm xúc.

### A4. Giới hạn nghiên cứu

Audit Visual dựa trên báo cáo Gemini và các hồ sơ nghiên cứu, chưa kiểm chứng độc lập toàn bộ video/timestamp, chưa có dữ liệu retention và chưa kiểm nghiệm phim mới. Một số mẫu thiên về quyền lực sẵn có, bàn tay vàng, bối cảnh Trung Quốc. Evidence Bất công còn thiếu URL BQ01. Không tuyên bố hiệu quả thị trường hoặc production đã được xác nhận. Không mở lại nghiên cứu chỉ để bổ sung lý thuyết.

---

## B. Handoff kỹ thuật P5/r037 — căn cứ cho audit pipeline

Phần dưới giữ lại nội dung handoff do Owner cung cấp, cập nhật trạng thái bàn giao bộ DNA. Các số liệu là số liệu đã báo cáo ở checkpoint, chưa được xác minh lại bằng log trong lượt tổng hợp này.

### I. Trạng thái dự án

Repo: `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`

Đã hoàn thành:

- P1: Tích hợp 6 DNA thể loại.
- P2: Thiết kế cơ chế đặc biệt, hệ thống, skill, biến hình và nâng cấp.
- P3: Kiến trúc phối hợp đa DNA.
- P4: Kiểm thử kiến trúc.
- P4.1: Sửa các lỗi phát hiện sau kiểm thử.
- P5: Đã chạy bộ phim kiểm nghiệm thực tế r037 — The Frozen Empire, chưa nghiệm thu chất lượng.
- 191 test tự động đạt, 84 phép so hồi quy không khác biệt tại thời điểm kết thúc P4.1.
- Đã lưu checkpoint `docs/checkpoint_p5_20261205/`.
- Chưa merge vào main.

Owner đã hoàn thành nghiên cứu, bổ sung và audit chéo Visual Storytelling cho cả 6 DNA tại các cửa sổ làm việc riêng. Xem phần A bên trên để lấy đúng phiên bản đã chốt.

**Quyết định:** Hợp nhất việc tích hợp Visual Storytelling và xử lý những vấn đề còn tồn tại của pipeline thành một đợt audit tổng thể. Không sửa từng phần riêng lẻ gây chồng chéo hoặc mâu thuẫn.

---

### II. Kết quả kiểm nghiệm The Frozen Empire

IDEA kết hợp Xuyên không, Sinh tồn – Tận thế, Hệ thống – Nâng cấp và Bất công – Quả báo.

Pipeline tự phân loại:

- Bất công – Quả báo: chính.
- Sinh tồn – Tận thế: đồng chi phối.
- Hệ thống – Nâng cấp: đồng chi phối.
- Xuyên không: bổ trợ.

Kết quả:

- 21 tập, 64 cảnh, thời lượng ước tính 29,8 phút.
- Cổng thiết kế và kịch bản đều đạt.
- QC Bất công – Quả báo chấm 85/100.
- ChatGPT đánh giá chất lượng kịch bản 7,3/10.
- 27 lượt gọi AI, chi phí runner ghi nhận $102,82.
- 45/64 cảnh có Performance Map.

Những cải thiện đã ghi nhận:

- Pipeline phối hợp được nhiều DNA.
- Tự thiết kế hệ thống có bản sắc riêng.
- Quy luật, công dụng và lộ trình nâng cấp tương đối rõ.
- Nhân vật có cá tính và cách phản ứng khác biệt.
- Chỉ đạo ý nghĩa diễn xuất tốt hơn.
- Gieo tình tiết và giải tỏa cảm xúc khá tốt.

Tuy nhiên, chất lượng sáng tạo, chiều sâu khai thác, logic, QC và hiệu quả vận hành chưa đạt yêu cầu để nghiệm thu production.

---

### III. Các vấn đề còn dang dở cần audit

#### 1. Mất cân bằng khi phối hợp đa DNA

Trong P4, từng xảy ra tình trạng DNA phụ lấn át DNA chính.

Sau P4.1, pipeline được bổ sung nguyên tắc bảo vệ xương sống DNA chính, bao gồm hook, nguồn kỳ vọng, cao trào và giải tỏa.

Trong r037, xuất hiện nguy cơ ngược lại: DNA chính chi phối quá mạnh, khiến DNA đồng chi phối bị thu hẹp thành công cụ phục vụ DNA chính.

Biểu hiện:

- Sinh tồn chủ yếu tạo sức ép cho cuộc đối đầu.
- Hệ thống chủ yếu tạo phương tiện đảo ngược địa vị.
- Xuyên không chủ yếu cung cấp lợi thế kiến thức.
- Các cao trào lớn tập trung vào Bất công – Quả báo.
- Hệ thống và Sinh tồn chưa phát huy đủ sức hấp dẫn độc lập.

Cần audit:

- Cách lựa chọn DNA chính từ IDEA.
- Quy tắc bảo vệ xương sống DNA chính.
- Cách thiết kế lời hứa cảm xúc của DNA đồng chi phối.
- Khả năng tạo kỳ vọng, cao trào và phần thưởng riêng khi phù hợp IDEA.
- Cách truyền nguyên lý DNA bổ trợ tới Writer.

Không áp đặt tỷ lệ thời lượng, số cảnh, số cao trào hoặc số DNA cố định.

Chưa kết luận quy tắc xương sống là nguyên nhân chắc chắn; đây là giả thuyết cần xác minh bằng mã nguồn, thẻ bước và đầu ra.

#### 2. Chiều sâu sáng tạo và khai thác tiền đề chưa đạt

`mechanics.md` của r037 có 17 mục trong bản đồ khai thác, nhưng nhiều mục chỉ là các bước triển khai của cùng một hướng diễn biến.

Biểu hiện trong phim:

- Hệ thống khôi phục cả thành phố có tiềm năng rất lớn nhưng quy mô thành quả cuối phim chưa đủ ấn tượng.
- Quá trình nâng cấp lặp lại: tìm công trình, chẩn đoán, thu thập phế liệu, khôi phục.
- Phần thưởng chưa đủ đa dạng về trải nghiệm và giá trị hình ảnh.
- Sinh tồn chủ yếu xoay quanh cái lạnh, thức ăn và thuốc.
- Thế giới song song chưa được khai thác sâu.
- Twist còn dễ đoán.
- Quả báo của một số phản diện chưa được giải tỏa đầy đủ.
- Hệ thống xuất hiện tương đối muộn so với lời hứa của tiền đề.

Cần kiểm tra liệu AI có thực sự khám phá nhiều hướng sáng tạo, đánh giá tiềm năng và lựa chọn phương án hấp dẫn trước khi chốt thiết kế hay chỉ tìm cách triển khai đủ các module DNA.

Phân biệt:

- Thiết kế được cơ chế.
- Khai thác đúng cơ chế.
- Khai thác sâu và sáng tạo cơ chế.
- Chuyển công dụng thành trải nghiệm hấp dẫn mà khán giả thực sự nhìn thấy và cảm nhận.

Đây là nhóm vấn đề có liên quan trực tiếp đến việc tích hợp Visual Storytelling mới.

Không sửa bằng cách bắt buộc mọi phim có nhiều twist, nhiều cấp độ, nhiều phần thưởng hoặc cùng một cấu trúc phát triển.

#### 3. Logic, nhân quả và continuity vẫn chưa đạt

P4 từng phát hiện sai lệch giữa kịch bản và `mechanics.md`.

P4.1 đã cải thiện G4 và G8, nhưng kết quả chưa ổn định:

- QC bắt được lỗi cống thoát nước xuất hiện đúng lúc cứu nguy.
- QC bắt được mâu thuẫn −76°F và −41°F của T3 ở hai lượt kiểm cuối.
- Lỗi lộ trình Anoka vẫn bị bỏ lọt cả bốn lượt QC.

Trong r037 tiếp tục phát hiện:

**Lỗi đã xác nhận:**

- `mechanics.md` quy định nhiệt độ giảm 2–3°F mỗi ngày, nhưng các mốc thời gian không tuân thủ quy luật. Ví dụ ngày 16 là −62°F, ngày 40 là −74°F, chỉ giảm trung bình 0,5°F/ngày.
- QC không phát hiện mâu thuẫn nội tại này dù G8 đã được nâng cấp.

**Các vấn đề cần kiểm chứng thêm:**

- Quy luật biểu hiện hệ thống khi Marcus không có mặt.
- Quyền sử dụng xe cứu hỏa của Rosa.
- Tính nhất quán của thông tin quá khứ liên quan đến việc Marcus hy sinh quyền lợi vì Dale và tuổi của Zoe.
- Tính khẩn cấp khi cứu Zoe: Marcus đã lấy được thuốc nhưng vẫn tiếp tục xử lý việc trừng phạt phản diện.
- Tính hợp lý của việc Preston bị tê cóng nghiêm trọng nhưng vẫn có thể kéo xe phế liệu ngoài trời.
- Một số điều kiện sinh tồn và nguồn dinh dưỡng chưa được giải thích đầy đủ.

Cần audit từ thiết kế đến Writer và QC:

- Nhất quán nội tại của chính tài liệu thiết kế.
- Quan hệ nhân quả của hành động và kết quả.
- Quy luật, thông số, tài nguyên, thời gian, hình thái và trạng thái.
- Tính hợp lý của động cơ và mức độ khẩn cấp.
- Những tình tiết được xếp nhầm là lựa chọn sáng tạo mặc dù có lỗ hổng logic.

Không tạo thêm vòng QC nếu có thể cải thiện vòng hiện có.

Không tiếp tục vá bằng các quy tắc dành riêng cho lỗi nhiệt độ, lộ trình hoặc tình tiết của một phim.

#### 4. QC đang thiên về tuân thủ hơn chất lượng sáng tạo

Pipeline có thể xác nhận:

- Đủ C1–C3.
- Đủ module DNA đã chọn.
- Đủ cam kết IDEA.
- Đủ tài liệu và cấu trúc.
- Cổng kiểm tra mở.

Nhưng những điều này không chứng minh kịch bản thực sự hấp dẫn.

Cần nâng khả năng đánh giá:

- Cường độ cảm xúc.
- Chiều sâu khai thác.
- Mật độ giá trị.
- Sự đa dạng và sức mạnh phần thưởng.
- Kỳ vọng và giải tỏa.
- Mức độ bất ngờ.
- Sức hút riêng của từng DNA.
- Khả năng kể chuyện bằng hành động và hình ảnh.

Tích hợp các nguyên lý Visual Storytelling mới vào khả năng thiết kế, viết và đánh giá chất lượng khi phù hợp.

Không biến QC thành một checklist dài hơn hoặc thêm nhiều tiêu chí trùng lặp với DNA.

Cổng PASS chỉ chứng minh quy trình đã đáp ứng điều kiện kiểm tra, không đồng nghĩa phim hay.

#### 5. Performance Map vẫn quá dài

P4 phát hiện Performance Map T3 bằng khoảng 80% dung lượng kịch bản theo cách đo lúc đó.

P4.1 đã sửa hướng dẫn để giảm lặp và gộp các cảnh ngắn phù hợp.

Tuy nhiên, r037 vẫn có vấn đề:

- 45/64 cảnh có Map.
- REPORT ghi tỷ lệ draft-1 là 67%, có 20 khối vượt khoảng 120 từ.
- REPORT chưa đo được bản cuối bằng `perfmap.py`.
- ChatGPT từng báo cáo toàn bộ Map bản cuối khoảng 9.900 từ, kịch bản khoảng 8.196 từ theo cách đếm khoảng trắng, tức khoảng 121%. Cần Claude đo lại bằng cùng một phương pháp để xác nhận.

Những nội dung cần audit:

- Lặp lại hành động, lời thoại và thông tin đã rõ trong kịch bản.
- Lặp lại mục đích cảnh, ý nghĩa diễn xuất và trạng thái cuối.
- Phụ lục nguồn quá dài.
- Các trường không tạo thêm giá trị.
- Chỉ đạo cả những cảnh vốn không cần diễn giải thêm.
- Nội dung trùng với Visual Storytelling mới.

Mục tiêu của Performance Map vẫn là đạo diễn ý nghĩa diễn xuất, giúp AI hiểu động cơ, quyền lực, phản ứng, trạng thái tâm lý và những điểm dễ diễn sai.

Không xóa bỏ chức năng có giá trị chỉ để giảm số chữ. Không áp đặt trần số chữ máy móc.

Cần làm rõ ranh giới giữa Visual Storytelling và Performance Map để tránh hai cấu phần cùng mô tả một nội dung.

#### 6. Nguy cơ chỉ đạo diễn xuất làm mềm cảm xúc

Performance Map của r037 có nhiều chỉ đạo `Don't play`, một số mang xu hướng hạn chế sự kinh ngạc, tức giận, chiến thắng hoặc cảm giác quyền lực.

Ví dụ tại cảnh hệ thống vừa khôi phục công trình và cứu Zoe:

`Don't play: wonder or a power fantasy — he is reading a work order.`

Việc giữ cá tính điềm tĩnh của Marcus có thể hợp lý, nhưng nếu trở thành khuynh hướng chung sẽ làm giảm cường độ cảm xúc và sự thỏa mãn khi nâng cấp.

Cần kiểm tra liệu pipeline có đang nhầm lẫn:

- Diễn xuất đúng ý nghĩa với diễn xuất tiết chế.
- Tránh diễn lố với giảm cường độ cảm xúc.
- Cá tính nhân vật với lặp lại cùng một phản ứng.

Mục tiêu là diễn xuất đúng ý nghĩa, đúng hoàn cảnh, đa dạng và đủ mạnh; không mặc định tiết chế hoặc cường điệu.

Đây cũng là nhóm vấn đề cần xử lý đồng bộ với Visual Storytelling.

#### 7. Context và chi phí vẫn cao

Các số liệu đã báo cáo:

| Lượt chạy | Chi phí runner | Context đỉnh |
|---|---:|---:|
| r023 — BCQB cũ | $90,80 | 382.166 token |
| T3 — đa DNA | $72,83 | Khoảng 493.000 token |
| r037 — The Frozen Empire | $102,82 | Chưa có số liệu đầy đủ |

P4 và P4.1 đã tiêu tốn tổng cộng khoảng $360 theo log runner, chưa tính đầy đủ các agent phụ.

Các phim khác nhau nên không thể dùng các số trên để kết luận chính xác mức tăng hoặc giảm chi phí do kiến trúc mới.

P4.1 đã sửa:

- Lỗi gate tìm căn cứ trong Performance Map gây vòng kiểm lại thừa.
- Giảm dữ liệu FIX-LOG không liên quan được gửi lại.

Tuy nhiên, context vẫn cao do lượng DNA, thiết kế, kịch bản, Performance Map và dữ liệu QC được nạp.

Cần audit:

- Context tối đa mỗi lượt.
- Tổng token theo từng bước.
- Dữ liệu nạp lặp lại.
- Cơ chế nạp DNA chính, đồng chi phối và bổ trợ.
- Phần dữ liệu Visual Storytelling thực sự cần thiết tại từng bước.
- Chi phí phát sinh do các vòng kiểm tra và sửa.
- Chi phí API quy đổi trong log so với số tiền thực trả.

Không tạo DNA rút gọn cố định, không làm mất nguyên lý và ngoại lệ quan trọng để tiết kiệm token.

---

### IV. Phân tách trách nhiệm khi audit

Ba hệ thống phải độc lập:

**DNA thể loại:**

Chứa bản sắc, nguyên lý cảm xúc, cơ chế giữ chân và nguyên lý Visual Storytelling đặc trưng của thể loại.

**Pipeline viết kịch bản:**

Chịu trách nhiệm lựa chọn và phối hợp DNA, thiết kế câu chuyện, cơ chế đặc biệt, hành động, lời thoại, logic, continuity, ý nghĩa diễn xuất và triển khai Visual Storytelling thành nội dung có thể nhìn thấy trên màn hình.

**Pipeline tạo prompt video:**

Chịu trách nhiệm chuyển kịch bản thành cảnh quay, góc máy, bố cục, hình ảnh tham chiếu và prompt render. Không thuộc phạm vi audit lần này.

Không sửa DNA để vá lỗi triển khai kịch bản.

Không đưa kiến thức kỹ thuật camera hoặc render vào DNA hay pipeline viết một cách không cần thiết.

---

### V. Nguyên tắc bắt buộc khi tối ưu pipeline

- Sửa nguyên nhân gốc, không vá triệu chứng.
- Không làm pipeline ngày càng phình to.
- Không duy trì hai bộ quy tắc song song.
- Không để quy tắc mới và cũ mâu thuẫn.
- Ưu tiên thay thế, hợp nhất và loại bỏ nội dung dư thừa.
- Không thêm bước, file hoặc vòng QC nếu cấu trúc hiện tại giải quyết được.
- Không biến DNA và Visual Storytelling thành công thức tình tiết bắt buộc.
- Pipeline phải tự quyết định các vấn đề sáng tạo và kỹ thuật thường quy.
- Không đẩy quyết định sang Owner một cách không cần thiết.
- Bảo toàn cường độ cảm xúc, chiều sâu, mật độ giá trị và tự do sáng tạo.
- Tối ưu context và chi phí nhưng không đánh đổi chất lượng.
- Không nghiên cứu thêm DNA thứ bảy.
- Không tự ý sửa các bản DNA đã được Owner duyệt.

---

### VI. Tài liệu phục vụ audit

Tài liệu kiến trúc và triển khai:

- `docs/KIEN_TRUC_DA_DNA_CO_CHE_20261205.md`
- `docs/TRIEN_KHAI_DA_DNA_20261205.md`
- `docs/p4/BAO_CAO_P4_20261205.md`
- `docs/p5/BAO_CAO_SUA_LOI_P4_20261205.md`
- `docs/checkpoint_p5_20261205/`

Lượt chạy thực tế:

`runs/r037-frozen-empire/`

Các file quan trọng:

- `00-intake.md`
- `01-story-design.md`
- `mechanics.md`
- `characters.md`
- `final script.md`
- `REPORT.md`
- `export/THE-FROZEN-EMPIRE-Performance-Map.md`
- `qc/`
- Log runner và báo cáo `cost_report.py`.

Bộ 6 DNA mới có Visual Storytelling và 6 hồ sơ Evidence đã hoàn thành. Danh mục phiên bản ở phần A. Owner cần cung cấp chúng cho Claude hoặc đặt vào vị trí đầu vào phù hợp trong repo; chưa xác nhận Claude đã nhận đủ hay pipeline đã nạp các bản này.

Cần kiểm tra phiên bản và nội dung thực tế của DNA mới trước khi tích hợp, tránh nhầm số phiên bản với những bản đã đồng bộ định dạng trước đó.

Không mặc định toàn bộ tài liệu bằng chứng nghiên cứu phải được nạp vào pipeline vận hành.

---

### VII. Phân biệt đã xác minh và chưa xác minh

**Đã xác minh qua đầu ra và báo cáo:**

- Kiến trúc đa DNA hoạt động.
- Pipeline tự thiết kế được cơ chế đặc biệt.
- Chất lượng khai thác tiền đề của r037 chưa tương xứng tiềm năng.
- Mâu thuẫn quy luật nhiệt độ tồn tại trong mechanics.md.
- QC vẫn bỏ lọt lỗi.
- Performance Map vẫn dài.
- Chi phí runner r037 ghi nhận $102,82.

**Cần Claude xác minh bằng audit mã nguồn và log:**

- Quy tắc bảo vệ DNA chính có thực sự gây mất cân bằng đa DNA hay không.
- Nguyên nhân bản đồ khai thác chưa phát huy đủ chiều sâu sáng tạo.
- Nguyên nhân G8 bỏ lọt lỗi nội dung.
- Nguyên nhân Performance Map tiếp tục phình to.
- Nguy cơ làm mềm diễn xuất mang tính hệ thống hay chỉ thuộc r037.
- Context và chi phí chi tiết.
- Những cấu phần cần thay đổi khi tích hợp Visual Storytelling.

ChatGPT chưa trực tiếp kiểm tra mã nguồn repo tại máy Owner.

---

---

## C. Lộ trình chính thức đã được Owner chốt

| Giai đoạn | Nhiệm vụ | Trạng thái / điều kiện chuyển tiếp |
|---|---|---|
| 1 | Hoàn thành 6 DNA và Visual Storytelling | Hoàn thành ở cấp tài liệu; đóng băng, không xây DNA thứ bảy |
| 2 | Claude audit tổng thể pipeline viết | Tiếp theo; chỉ audit và đề xuất phương án, chưa sửa code |
| 3 | Tối ưu pipeline tại lớp gây lỗi | Sau khi duyệt phương án; kiểm thử mục tiêu, giữ checkpoint |
| 4 | Nâng cấp project rút IDEA (`GEPA IDEA LAB — DNA`) | Sau tối ưu pipeline; hỗ trợ đơn DNA/đa DNA |
| 5 | Nâng cấp project `Micro Drama - QC GEPA` | Đánh giá độc lập theo DNA thực tế, không lệ thuộc PASS nội bộ |
| 6 | Test end-to-end bằng IDEA mới hoàn toàn, pipeline mới, QC mới | Nghiệm thu chất lượng và chi phí rồi mới merge main |

Không đảo thứ tự sang sửa project IDEA/QC hoặc chạy phim trước khi hoàn thành các bước cần thiết. Có thể chuẩn bị dữ liệu đầu vào nhưng không tự ý mở rộng phạm vi triển khai. Nếu audit phát hiện phụ thuộc khiến thứ tự cần thay đổi, báo rõ lý do trước khi thực hiện.

### C1. Giai đoạn 2 — Audit tổng thể (việc cần làm ở cửa sổ mới)

Đọc bộ 6 DNA đúng phiên bản, handoff kỹ thuật ở phần B và kết quả audit Visual ở phần A. Yêu cầu Claude kiểm tra mã nguồn, thẻ bước, prompt, gate, cấu trúc dữ liệu, output và log thực tế; không chỉ đọc tài liệu kiến trúc rồi suy đoán nguyên nhân.

Ngoài bảy nhóm vấn đề ở phần B, cần làm rõ:

- **DNA routing:** cách chọn DNA chính/đồng chi phối/bổ trợ từ IDEA, phân phối nội dung cho từng bước, bảo toàn lời hứa riêng, không cộng dồn quy tắc. Phân biệt vai trò đã chọn với việc ép đủ mọi module.
- **Thiết kế cơ chế đặc biệt:** P2 đã có cấu phần thiết kế Hệ thống, skill, biến hình, nâng cấp. Kiểm tra có thực sự thiết kế hình dạng/biểu hiện nhất quán, quy luật, công dụng, lộ trình phát triển và cách hiện thực hóa thành quả không; không xây lại chức năng đã có. Hệ thống có thể vô hình, Dị năng có thể không biến hình, không phải mọi IDEA đều cần nâng cấp. Nếu cần thiết kế mới, chứng minh khoảng trống thực sự.
- **Độ sâu sáng tạo:** phân biệt nhiều ý tưởng khai thác với nhiều thao tác của cùng một vòng lặp. Kiểm tra AI có khai thác cơ hội độc đáo của tiền đề, lựa chọn hướng hấp dẫn và hiện thực hóa giá trị thay vì chỉ đáp ứng cấu trúc hay không.
- **Visual trong Story Design/Writer/QC:** tìm vị trí hiện có để truyền ý nghĩa thể loại vào tình huống, hành động, hệ quả, phần thưởng; không đẩy việc này sang camera hoặc render. Đảm bảo thiết kế cần thiết được Writer nhận đúng và được hiện thực hóa trong script. Performance Map chỉ bổ sung ý nghĩa diễn xuất khi cần, không kể lại sự kiện đã có.
- **Thẩm quyền và ưu tiên:** xác định chỉ dẫn nào điều khiển quyết định; quy tắc nào trùng, cũ, mâu thuẫn hoặc gây làm mềm cảm xúc. Đặc biệt kiểm tra phạm vi Bất công – Quả báo.
- **Chi phí:** đo số token, lượt gọi, vòng sửa, chi phí và context theo từng bước; tìm lặp dữ liệu; phân biệt giá log runner với số tiền thực trả. Không cắt bừa DNA hay ngoại lệ để giảm token.

Báo cáo audit phải phân biệt lỗi đã xác minh, giả thuyết và chưa đủ dữ liệu; nêu file/đường dẫn, đoạn code hoặc rule liên quan, dấu vết ở output/log, nguyên nhân gốc và ảnh hưởng. Đề xuất **một kế hoạch sửa thống nhất** với từng nội dung giữ/sửa/thay thế/hợp nhất/loại bỏ, phạm vi và cách kiểm thử. Không đề xuất tăng cấu trúc chỉ vì muốn thêm một mục Visual. Chưa tự ý sửa code hoặc merge.

### C2. Giai đoạn 3 — Tối ưu pipeline sau khi duyệt

Sửa đúng lớp chịu trách nhiệm. Không dùng DNA để vá logic hay dùng QC để bù lỗ hổng thiết kế; không dùng Performance Map để thay Writer. Tận dụng cấu trúc hiện có; loại bỏ chỉ dẫn cũ khi thay thế, không duy trì hai quy tắc song song. Pipeline tự quyết vấn đề thường quy, không bắt Owner chọn từng chi tiết.

Sau khi duyệt kế hoạch: lưu trạng thái/commit nền theo thực tế repo, triển khai, kiểm tra diff, chạy test tự động và hồi quy có mục tiêu; kiểm chứng lỗi đã biết bằng fixture hoặc đoạn thiết kế/kịch bản thích hợp thay vì chạy lại hàng loạt phim. Cập nhật báo cáo và checkpoint. Phân biệt PASS kỹ thuật với nghiệm thu chất lượng. Chưa merge main.

### C3. Giai đoạn 4 — Nâng cấp project rút IDEA

Project `GEPA IDEA LAB — DNA` trước đây xây chủ yếu quanh DNA Bất công – Quả báo. Giờ phải audit cấu hình, instruction và file tri thức hiện tại trước khi sửa; không giả định đã biết phiên bản đang dùng.

Định hướng đã chốt: khi tạo IDEA, Owner có thể chọn một DNA, nhiều DNA hoặc để AI đề xuất tổ hợp phù hợp. Giữ các chế độ đầu vào và yêu cầu đang có nếu vẫn hữu ích (Owner nhập premise, tham khảo transcript, AI tự sáng tạo). IDEA tập trung vào tiền đề hấp dẫn, không biến thành dàn ý hoặc kịch bản chi tiết. Không áp số DNA bắt buộc, không ghép mô típ cho đủ nhãn, không mặc định Bất công là DNA chính. Với IDEA lai, thể hiện đủ căn cứ để pipeline nhận biết giá trị/lời hứa và cách các DNA bổ trợ nhau; không khóa cứng vai trò nếu premise chưa đủ dữ liệu. Hình thức đầu ra cụ thể phải được audit tương thích với intake pipeline đã tối ưu.

Kiểm thử project IDEA bằng trường hợp đơn DNA, đa DNA, không có Bất công, lựa chọn AI tự phối hợp; kiểm tra tính sáng tạo, sự khác biệt giữa các IDEA, tiềm năng Visual, và không lấn sang Writer. Không chạy sản xuất toàn bộ ở bước này.

### C4. Giai đoạn 5 — Nâng cấp Micro Drama - QC GEPA

QC độc lập phải đánh giá kịch bản dựa trên IDEA và DNA thực sự được chọn, thay vì dùng thước đo Bất công – Quả báo cho mọi phim. Audit instruction/file hiện có trước khi chỉnh; phân biệt với QC nội bộ pipeline đã xử lý ở giai đoạn 3.

Đánh giá bản sắc từng DNA chính/đồng chi phối, vai trò DNA bổ trợ, khả năng kết hợp, chiều sâu khai thác, sáng tạo, cường độ, mật độ giá trị, kỳ vọng và payoff, logic, continuity, ý nghĩa diễn xuất và Visual. Không yêu cầu phủ đủ 34 chức năng, không trừ điểm vì phim không có mô típ không được hứa. Phân biệt sai DNA, lỗi thiết kế, lỗi triển khai Writer và lỗi QC; chỉ ra căn cứ cụ thể trong kịch bản. Không mặc định kịch bản đạt vì pipeline PASS hoặc điểm QC nội bộ cao. Điểm chất lượng và tiêu chuẩn nghiệm thu chi tiết cần chốt sau khi audit project, không tự bịa ngưỡng điểm.

### C5. Giai đoạn 6 — Kiểm nghiệm toàn hệ thống

Tạo một IDEA **hoàn toàn mới** bằng project IDEA đã nâng cấp; chạy pipeline viết đã tối ưu; đánh giá bằng project QC độc lập mới. Không dùng The Frozen Empire làm bài kiểm nghiệm end-to-end cuối. r037 chỉ là bằng chứng audit và mốc tham chiếu; khác IDEA nên so chi phí/điểm số cần thận trọng.

Ghi nhận phiên bản đầu vào, cấu hình runner, run ID, số lượt gọi, token/context, chi phí, file thiết kế, script, Performance Map, QC nội bộ và QC độc lập. Kiểm tra chất lượng thực tế: chiều sâu/sáng tạo, mật độ giá trị, cường độ, payoff, Visual, logic/continuity, diễn xuất, phân phối giá trị đa DNA. Phân biệt chất lượng kịch bản dự kiến với retention thực tế chưa có. Nếu chưa đạt, truy nguyên nhân đúng lớp; không tự mở lại tất cả DNA. Chỉ nghiệm thu và merge main khi Owner duyệt chất lượng sau kiểm nghiệm.

---

## D. Việc đầu tiên cần thực hiện ở cửa sổ mới

ChatGPT tiếp nhận handoff này và hỗ trợ Owner soạn yêu cầu audit cho Claude. Không nghiên cứu lại sáu DNA, không tạo schema chung, không yêu cầu Owner giải thích lại bảy nhóm vấn đề. Nếu cần bản DNA thực tế, tìm đúng các file trong Library hoặc yêu cầu Owner cung cấp nếu không truy cập được. Chưa được coi handoff là bằng chứng đã kiểm tra code.

### Prompt khởi đầu gửi Claude (đính kèm handoff này và cung cấp đúng 6 DNA)

> Đọc toàn bộ handoff GEPA STUDIO đính kèm và kiểm tra repo `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV` tại trạng thái checkpoint P5 hiện tại. Đối chiếu sáu DNA mới có Visual Storytelling với các bản đang được pipeline sử dụng, kiến trúc, code, thẻ bước, prompt, gate, output r037 và log. Audit tổng thể việc lựa chọn/phối hợp đa DNA, thiết kế cơ chế đặc biệt (hình dạng Hệ thống, Dị năng, skill, biến hình, công dụng, lộ trình phát triển khi phù hợp), chiều sâu sáng tạo, hiện thực hóa thành quả, logic/continuity, QC, Performance Map, cường độ diễn xuất, context và chi phí. Xác minh bảy nhóm vấn đề trong handoff, phân biệt nguyên nhân đã có căn cứ với giả thuyết. Kiểm tra đặc biệt nguy cơ cộng dồn 34 chức năng Visual, lấn át DNA và quy tắc cũ mâu thuẫn. Không tạo schema Visual hoặc bước riêng theo mặc định; không tự sửa DNA. Đề xuất một phương án tối ưu thống nhất: giữ, sửa, thay thế, hợp nhất, loại bỏ gì, tại file/lớp nào, vì sao và kiểm thử thế nào. Ưu tiên sửa gốc, giảm dư thừa, bảo toàn sáng tạo/cường độ và quyền tự quyết của pipeline. Báo cáo rõ căn cứ code/output/log, mức độ ưu tiên, rủi ro hồi quy và phần chưa xác minh. **Giai đoạn này chỉ audit và đề xuất, chưa sửa code, chưa chạy phim mới, chưa merge main.** Không mở rộng sang project IDEA, QC độc lập hoặc pipeline prompt video trong lượt này.

---

## E. Quy tắc làm việc và trạng thái xác minh cuối

- Owner muốn tiếng Việt dễ hiểu, phản biện thẳng, tập trung vào vấn đề thực sự, không lặp báo cáo dài không cần thiết. Không bắt duyệt các quyết định sáng tạo thường quy; nhưng giai đoạn audit hiện tại có cổng duyệt phương án trước khi sửa.
- **Đã hoàn thành:** sáu DNA có Visual, audit chéo Visual, quyết định chưa tạo schema, chốt lộ trình 6 giai đoạn. Đã có báo cáo P5/r037 và checkpoint theo handoff.
- **Chưa hoàn thành:** audit mã nguồn đợt mới, tích hợp DNA mới vào repo, tối ưu code, cập nhật hai project, test end-to-end mới, nghiệm thu/merge main.
- **Chưa xác minh:** nguyên nhân gốc ở code; tình trạng branch/working tree mới nhất; chi phí thực trả và context đầy đủ; phiên bản/cấu hình hiện tại của hai project; khả năng cải thiện chất lượng thực tế và retention. Claude cần kiểm tra tại nguồn.
- Không sửa pipeline tạo prompt video trong lộ trình này. Không nạp toàn bộ Evidence mặc định; không xây thêm DNA; không tạo thêm tài liệu quy tắc vận hành nếu cấu trúc hiện có đủ.

**Mục tiêu cuối:** phim AI hấp dẫn, giàu giá trị hình ảnh, khai thác tiền đề sâu, cảm xúc mạnh, logic và continuity ổn định, diễn xuất có ý nghĩa, chi phí hợp lý. Không đánh đồng nhiều quy tắc hoặc nhiều test PASS với chất lượng phim.

# KẾT THÚC HANDOFF
