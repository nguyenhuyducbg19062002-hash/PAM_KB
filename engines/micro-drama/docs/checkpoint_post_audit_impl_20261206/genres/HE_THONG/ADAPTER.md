# ADAPTER — HE_THONG (Hệ thống – Nâng cấp) · DNA V1.2

File này không thay `HE_THONG_DNA_V1.2.md`; DNA và adapter khác nhau thì DNA thắng. Adapter chỉ trỏ mã mục (danh sách: `tools/dna.py sections HE_THONG`) và nói việc nào ở bước nào; người làm đọc **nguyên văn** mục được trỏ, không dựa vào cách gọi tên ở đây. Thấy chỗ adapter làm nhẹ hay làm cứng DNA thì báo chủ dự án.

## A. Nguyên tắc nạp

1. Thẩm quyền ba tầng: `0.3`. Phân định trách nhiệm DNA / pipeline: `0.2`. Nhất quán quy luật luôn có hiệu lực: `0.4` (câu trong phần "Điều kiện" của `A8`).
2. Ranh giới:
   - **Tầng 1 — cốt lõi cấp toàn phim** (`TANG1`), khi Hệ thống là DNA chính hoặc đồng chi phối: `C1` Cơ chế điều phối đặc biệt có chức năng thực sự; `C2` Kỳ vọng có ý nghĩa phát sinh từ hoạt động của hệ thống; `C3` Hệ quả có ý nghĩa và không thể thay thế.
   - **Tầng 2 — cơ chế tăng cường có điều kiện** (`TANG2`; đặc tả `A1`–`A12` trong `III`).
   - **Tầng 3 — mô típ sáng tạo mở** (`TANG3`).
   - Mạng lưới giữ chân `R1`–`R11` (`IV`): vị trí và thẩm quyền theo `0.3` và đoạn mở của `IV`.
3. Chống làm mềm / bảo toàn cường độ (danh sách dùng chung cho bước 1, mục C #9, và bước kiểm, mục F.5): `VI` (điểm 1–7), đoạn cuối `I.2`; `0.4` đoạn 1 ("Không tùy tiện thay luật, sinh chức năng hoặc ban thưởng để cứu nhân vật hay kéo dài phim") và đoạn 3 ("Ngược lại, nếu hệ thống đã cấp năng lực hoàn chỉnh hoặc tự thực hiện kết quả, không tự tước công dụng hoặc chèn trở ngại giả."); `R9` ("Nếu đã đủ điều kiện nhận thưởng theo tiền đề, không vô cớ trì hoãn"); `R10`; `VII.1` đoạn 2 ("Giữ cường độ đối đầu nếu đã chọn, nhưng không bắt truyện khám phá/kiến thiết phải thêm áp chế"); trong module đã chọn: phần "Điều kiện" của `A3`, đoạn 2 của `A9`, đoạn 2 của `A10`.
4. Chỗ chính DNA cho phép chọn — **danh sách mở**: mọi câu của chính DNA trao cho người viết một quyền chọn ("có thể", "Không bắt buộc" / "không bắt buộc", "tùy chọn", "là lựa chọn"). Với câu gắn điều kiện ("Khi đã chọn", "nếu đã chọn", "nếu chọn", "khi được chọn"), chỉ việc kích hoạt là lựa chọn; khi đã kích hoạt, phần bảo toàn đi sau là bắt buộc (ví dụ đoạn 2 của `A9`). Câu phân loại như "có thể đồng chi phối" ở `I.3` là kết luận của phép thử, không phải quyền chọn. Câu cấm hay bảo toàn dùng cùng chữ (ví dụ `VI` điểm 1: "Không bắt buộc sử dụng một cơ chế không đồng nghĩa được triển khai cơ chế ấy hời hợt.") là ràng buộc. Ví dụ: lời hứa trong `I.2` (đoạn cuối); chủ thể và cách vận hành của hệ thống (`I.1` đoạn 3, `0.4` đoạn 2); module (`TANG2`, đoạn sau bảng); mô típ (`TANG3`); hình thức bản địa hóa (`VII.1`); cách phối hợp chức năng giữ chân (`IV` đoạn mở, đoạn "Ba hướng kỳ vọng trung tâm" trong `R11`).
5. IDEA mâu thuẫn `C1`–`C3` khi Hệ thống là chính hay đồng chi phối → **dừng hỏi chủ dự án**, không tự chọn bên nào. Khi Hệ thống là bổ trợ, DNA "không ép đủ C1–C3 ở cấp toàn phim" (`I.3`), nên không dừng vì cốt lõi.

## B. Bước 0 — Nhận diện và vai trò

- Phép thử bản sắc (`identity`): `I.3`, đọc cùng định nghĩa `I.1`.
- DNA tự định nghĩa mức chi phối trong `I.3`, ánh xạ sang workflow:
  - "DNA chính hoặc đồng chi phối" → `chính` hoặc `đồng chi phối`. DNA gộp hai mức trong một tiêu chí, không tự tách chính với đồng chi phối; phân định với DNA cùng phim bằng câu hỏi xác định vai trò ở `VII.2` và phép thử của DNA kia.
  - "DNA bổ trợ" → `bổ trợ`.
  - "Lớp vỏ" → `lớp vỏ` (không nạp).
  - Đoạn cuối `I.3` nói phân loại theo gì và không theo gì.
- Ranh giới với DNA khác: `I.4`. Phối hợp: `VII.2`.
- Nhận diện: thuộc thể loại này khi "chính hoạt động điều phối … của cơ chế ấy là nguồn của kỳ vọng và nhân quả trọng tâm" (`I.1` đoạn 1, `C1`). Không đổi thể loại:
  - mô típ Tầng 3 (`TANG3`, câu cuối);
  - tu luyện / tiến hóa tự nhiên / phát triển nghề nghiệp (`I.1` đoạn cuối);
  - giao diện hay tên gọi có thể thay mà gần như không mất chức năng — lớp vỏ (`I.3`);
  - thuật toán thông thường, sức mạnh có điều kiện, vật phẩm có công dụng lặp lại, hay việc có điều kiện, có quy luật, có nhiều công dụng tự thân (`I.1` đoạn 3: "Không đồng nhất Hệ thống với mọi thuật toán thông thường, mọi sức mạnh có điều kiện hay mọi vật phẩm có công dụng lặp lại."; `I.1` đoạn 2: "Không coi việc có điều kiện, có quy luật hay có nhiều công dụng tự thân là đủ.");
  - năng lực theo luật, công dụng đầu vào–đầu ra của vật phẩm (`I.4` dòng Dị năng: "Có năng lực theo luật không mặc định có hệ thống."; dòng Bảo vật: "công dụng đầu vào–đầu ra đơn thuần chưa đủ").
- Trong `00-intake.md` ghi kết quả phép thử `I.3` (cả phép thử bổ sung) và vai trò tạm thời. Phép thử bổ sung chỉ cho hai kết luận DNA nêu ("Hệ thống chưa phải DNA chính"; "Hệ thống có thể đồng chi phối"); vai trò xếp theo ba tiêu chí gạch đầu dòng của `I.3` (chính hoặc đồng chi phối / bổ trợ / lớp vỏ), không suy thẳng từ kết luận của phép thử bổ sung.

## C. Bước 1 — Thiết kế (mục `## DNA`, `mechanics.md`; bước 4 sửa thiết kế cũng theo mục này)

Dòng máy đọc: `DNA-USE: HE_THONG <mã>` gồm `TANG1` và `VIII` khi chính / đồng chi phối (`VIII` được ghi để người chia tập nhận nguyên văn cho ngân sách, mục D; theo chính `VIII`, bảng của nó không phải checklist), các module A đã chọn và các mục khác được chọn dùng; khi Hệ thống là bổ trợ, gồm cả các mục bảo toàn cần cho chức năng đã chọn (mục D). Mỗi quyết định nằm trong cụm, chuỗi lượt, hồ sơ nhân vật hoặc `mechanics.md`; mục `## DNA` ghi quyết định, mã mục và chỗ thực hiện.

| # | Việc phải quyết | Mục DNA (đọc nguyên văn) |
|---|---|---|
| 1 | Lời hứa cảm xúc đã chọn | `I.2` |
| 2 | Vai trò của Hệ thống trong phim (xác nhận bước 0) | `I.3`, `I.4`, `VII.2` |
| 3 | Cốt lõi Tầng 1: `C1`, `C2`, `C3` thực hiện ở cụm nào | `TANG1` (`C1`–`C3`, đoạn cuối `C3`) |
| 4 | Module Tầng 2: chọn theo "Điều kiện" của chính module; với module chọn, Chức năng / Nhân quả / Điều kiện ở cụm, lượt nào; phân định nhóm dễ trùng | `TANG2`, `A1`–`A12` |
| 5 | Mô típ Tầng 3 (hình thức của hệ thống) | `TANG3`, `VII.1` |
| 6 | **Cơ chế đặc biệt (`mechanics.md`)** — 6a: chức năng | `I.1`, `C1` |
| 6b | Quy luật, điều được khám phá dần, điều chưa tiết lộ | `0.4` (+ `A1` khi chọn) |
| 6c | Giới hạn, nếu có — không bắt buộc (`0.4` đoạn 2: "Không bắt buộc minh bạch xác suất, giải thích toàn bộ luật, có giao diện, chống gian lận, giới hạn, nhiệm vụ, hình phạt hay chi phí."; `VIII` dòng "Phát thưởng cứu nguy tùy tiện", cột "Không được suy thành luật": "Mọi hệ thống phải có chi phí/giới hạn") | `0.4`, `VIII` (+ `A8` khi chọn) |
| 6d | Phân biệt tài nguyên / quyền / năng lực / hệ quả | `0.4` đoạn 3 |
| 6e | Hình dạng, biểu hiện; giao diện, giọng nói, cấp độ là mô típ tự do | `TANG3`, `VII.1` |
| 6f | Chủ thể; cách vận hành | `I.1` đoạn 3 |
| 6g | Bản đồ khai thác | `R5`, `R10`, `VI` điểm 7 (+ `A5`, `A7` khi chọn) |
| 6h | Lộ trình phát triển ("nâng cấp" là nhánh có điều kiện) | `I.1` đoạn cuối, `R4` (+ `A6` khi chọn) |
| 6i | Quan hệ với hệ thống | `A11` khi chọn |
| 7 | Giữ chân: hook và kết; hướng kỳ vọng; trì hoãn và điểm ngắt | `R1`–`R10`; đoạn "Ba hướng kỳ vọng trung tâm" trong `R11` |
| 8 | Mật độ giá trị và khai thác sâu tiền đề | `R11`, `R5`, `R10`, `VI` điểm 7 |
| 9 | Cường độ của lời hứa đã chọn | danh sách ở A.3: `VI`, `I.2`, `0.4`, `R9`, `R10`, `VII.1` (+ `A3`, `A9`, `A10` khi chọn) |
| 10 | Bản địa hóa phương Tây | `VII.1` |
| 11 | Phối hợp với DNA khác | `VII.2`, `I.4` |
| 12 | Dùng nguồn: `V.1`–`V.8` là giải phẫu / minh họa, không tạo luật | `V`, `0.1`, `0.3` |
| 13 | Hình ảnh kể chuyện: lời hứa, cơ chế, khoản trả và thành quả đã chọn hiện ra trên màn hình, khán giả nhận ra được bằng gì (hình ảnh, hành động, lời thoại, chữ hay âm thanh). Chọn mục theo lời hứa của phim, không cố bao phủ hết; mục được chọn ghi vào `DNA-USE` và gắn vào tập thực hiện nó ở cột `DNA (mục)` (người viết nhận nguyên văn qua `bind`) | `X`, `X.1`–`X.5` |

`mechanics.md` **bắt buộc** khi Hệ thống là chính hoặc đồng chi phối, vì chính cơ chế điều phối là động cơ của thể loại (`I.1`, `C1`). Khi Hệ thống là bổ trợ: theo luật chung của thẻ 01, chỉ ghi phần thuộc các mục trong `DNA-USE`.

## D. Bước 2 — Chia tập

Cột `DNA (mục)`: ghi mục nhỏ nhất đủ dùng; chỉ ghi module có trong `DNA-USE`.
- Khi Hệ thống là chính hoặc đồng chi phối: không cần ghi mục trong `bind_always` (đã dán cho mọi tập ở bước viết/sửa).
- Khi Hệ thống là bổ trợ: `bind_always` không được dán, nên thiết kế (dòng `DNA-USE`) và chia tập ghi các mục bảo toàn cần cho chức năng đã chọn (ví dụ `HE_THONG:0.4`, `HE_THONG:VI`) ở các tập diễn chức năng đó. Căn cứ: `A8` "Tính nhất quán ở Phần 0 luôn có hiệu lực"; `VI` điểm 7 "Cơ chế có điều kiện phải giữ chức năng khi được chọn".

Mục thường gắn với loại tập (gợi ý, không đầy đủ):

| Loại tập | Mục |
|---|---|
| Mở, hook | `R1` (+ `A1`, `A2` khi chọn) |
| Khám phá, đính chính quy luật giữa phim | `R5` (+ `A1`) |
| Chờ và nhận kết quả | `R2`, `R9` (+ `A2`, `A3`) |
| Tập kết bằng điểm ngắt trước phản hồi, trước ứng dụng hay trước phần thưởng | `R9` |
| Ứng dụng; quyền lợi chưa dùng | `R3` (+ `A5`, `A7`) |
| Khả năng kế tiếp | `R4` (+ `A6`) |
| Lựa chọn, đánh đổi | `R6` (+ `A4`) |
| Ma sát với luật | `R5` (+ `A8`) |
| Phản ứng, đối đầu nhiều lượt | `R7` (+ `A9`, `A10`) |
| Đối phó / chống áp đặt | `R6` (+ `A11`) |
| Hưởng thụ, khoảng nghỉ | `R9` (+ `A12`) |
| Khi nhân vật đã giàu, mạnh hoặc hệ thống tự động | `R10` |
| Đan tuyến kỳ vọng | `R8` |
| Tập kết | `R1` (câu về kết thúc) |

Ngân sách: DNA không đặt công thức số cảnh, số tập hay thời lượng (`0.2`, dòng cuối `VIII`). Cụm cần chỗ là cụm thể hiện điều lời hứa đã hứa cho người xem chứng kiến: `VI` điểm 1 và 7, các dòng "Phần thưởng quan trọng chỉ được kể" và "Đẩy hết thành quả sang cuối phim" của `VIII`, `R11`. Nguyên văn ở bước này: `VI` và `R11` có sẵn khi Hệ thống là chính hoặc đồng chi phối (nằm trong `bind_always.write`, được nạp ở bước chia tập); `VIII` tới bước này khi thiết kế ghi nó vào `DNA-USE`: khi Hệ thống là chính hoặc đồng chi phối, thiết kế ghi `VIII` vào `DNA-USE` để người chia tập lập ngân sách theo hai dòng nói trên.

## E. Bước 5 — Viết (và bước 8 — sửa)

Chỉ dẫn thể loại cho mỗi tập = nguyên văn các mục gắn với tập đó trong cột `DNA (mục)` (`tools/dna.py bind`) cộng `bind_always.write` khi Hệ thống là chính hoặc đồng chi phối: `0.3`, `0.4`, `I.2`, `TANG1`, `R11`, `VI`, `VII.1`. Khi Hệ thống là bổ trợ: chỉ các mục trong cột của tập (gồm các mục bảo toàn ghi theo mục D), không có `bind_always`; DNA "không ép đủ C1–C3 ở cấp toàn phim" (`I.3`). Luật chung của thẻ 05 và đoạn DNA nói khác về cùng một việc thì đoạn DNA thắng. Adapter không chép luật viết. Kiểm thực thi trong từng cảnh thuộc pipeline (`0.4` câu cuối, `0.2`).

## F. Kiểm thiết kế (bước 3) và QC kịch bản (bước 7) — lớp 2

Không có chuẩn QC lớp 2 riêng (quyết định 05/12/2026); lớp 2 = bảng DNA + Đối chiếu DNA của thẻ 03.

1. **Bảng DNA** (khi chính / đồng chi phối): `C1`, `C2`, `C3` → thực hiện ở cụm / cảnh nào → `đủ / một phần / thiếu`, kèm cảnh yếu nhất. `đủ` chỉ khi cảnh tạo được tác dụng. Cốt lõi xét ở cấp toàn phim (`TANG1`, đoạn cuối `C3`).
2. **Module đã chọn**: vế nguyên văn (Chức năng, Nhân quả, Điều kiện của mục `A1`–`A12` đã chọn) → sự kiện → khớp / lệch, theo "Đối chiếu DNA" của thẻ 03. Cách DNA tự quy định vế nào ràng buộc: `0.3` (Tầng 2 chỉ ràng buộc chức năng của cơ chế đã chọn), `TANG2` (đoạn sau bảng), `VI` điểm 7 (giữ chức năng, không giữ hình thức ví dụ). Tách vế: trong dòng chức năng hay câu nêu cách vận dụng, các phương án nối bằng "hoặc" hay "có thể" là một vế chung; trong câu cấm hay câu bảo toàn, mỗi mục là một vế riêng, vi phạm một mục là lệch. Câu dạng "Không buộc / Không bắt buộc / Không bắt / Không cần / Không ép / Không mặc định / Không quy định / Không áp đặt / Không đòi / Không yêu cầu …" là giới hạn DNA đặt cho việc đòi hỏi: QC không đòi phần được nêu. Phạm vi đó **không gồm** các điều cấm ràng buộc người viết, kể cả khi chúng đứng cùng câu với một vế "Không buộc…": `A3` "không tự giảm phần thưởng, thêm hình phạt hoặc buộc nhân vật chịu khổ để cân bằng" (khi "tiền đề hứa phần thưởng phi thường, nhận thưởng dễ dàng, giàu có nhanh hay lợi thế áp đảo") và "Không nâng tiền thưởng vô hạn để thay cho ý nghĩa"; `A8` "không bổ sung luật mới chỉ để làm nhân vật yếu đi"; `A9` "không thay phản ứng bằng một câu kể" (khi "đã chọn vả mặt công khai"); `A10` "không làm mềm hoặc kéo dài giả tạo" (khi "đã có lời hứa quả báo"); ngoài module, `R9` "không vô cớ trì hoãn" (khi "đã đủ điều kiện nhận thưởng theo tiền đề"); và `VI` điểm 1 "Không bắt buộc sử dụng một cơ chế không đồng nghĩa được triển khai cơ chế ấy hời hợt." QC áp các câu này đúng nguyên văn và đúng điều kiện đi kèm. Không rõ một vế là yêu cầu hay ví dụ → `cần xác minh` (thẻ 03).
3. **Lỗi làm nhạt / mất sức hút**: `VIII`, đọc đủ ba cột và đoạn cuối; thêm `R11` (mật độ giá trị), `VI` điểm 7. Đoạn cuối `VIII`: việc kịch bản có lỗi hay không phụ thuộc lời hứa, tiền đề và cách thực thi.
4. **Giữ chân và mật độ giá trị**: `R1`–`R11`, đoạn "Bảo toàn mật độ giá trị cảm xúc" trong `R11`; `R5`, `R10` cho khai thác sâu. Chấm tác dụng, không đếm (`IV` đoạn mở).
5. **Chống làm mềm, bản thể loại**:
   - Danh sách chung ở A.3. Sức mạnh DNA bảo vệ: `VI` điểm 1–7; `I.2` đoạn cuối; `A3` "Điều kiện"; `A9` đoạn 2; `A10` đoạn 2; `R10`; `VII.1` đoạn 2.
   - Giới hạn chính DNA đặt: `0.4` đoạn 1 ("Không tùy tiện thay luật, sinh chức năng hoặc ban thưởng để cứu nhân vật hay kéo dài phim") và đoạn 3 ("nếu hệ thống đã cấp năng lực hoàn chỉnh hoặc tự thực hiện kết quả, không tự tước công dụng hoặc chèn trở ngại giả"); `A8` "Điều kiện"; `R9` (trì hoãn); `VI` điểm 1 (sức nặng tương xứng lời hứa); `VI` điểm 6–7 và `I.2` (không chèn để giả kịch tính hay khớp tên DNA).
   - Câu hỏi kiểm làm mềm khi kiểm lại (so trước / sau ở chỗ sửa):
     - Chỗ sửa có giảm phần thưởng, chênh lệch, sức mạnh, mức đối đầu, phản ứng hay hậu quả đã hứa không (`VI` điểm 1, `A3`)?
     - Khi hệ thống đã cấp năng lực hoàn chỉnh hoặc tự thực hiện kết quả: có tự tước công dụng hay chèn trở ngại giả không (`0.4` đoạn 3)? Có tước bỏ quyền lợi vô cớ để kéo dài không (dòng "Quyền lợi bị tước bỏ vô cớ để kéo dài" của `VIII`)?
     - Có thêm luật, chi phí, hình phạt một cách tùy tiện, "chỉ để làm nhân vật yếu đi" hay "để cân bằng" không (`0.4` đoạn 1; `A8` "Điều kiện"; `A3` "Điều kiện")? Luật "được khám phá dần, hiểu sai rồi đính chính, hoặc biến đổi theo căn cứ nội tại" là hợp lệ (`0.4` đoạn 1).
     - Có sinh chức năng hay ban thưởng tùy tiện để cứu nhân vật hay kéo dài phim không (`0.4` đoạn 1; dòng "Phát thưởng cứu nguy tùy tiện" của `VIII`)?
     - Có thay giá trị bằng thông báo, kể lại hay số liệu không (`VI` điểm 1, `VIII`)?
     - Có trì hoãn khi đã đủ điều kiện nhận không (`R9`)?
     - Có chèn hiểm họa, kẻ thù, nhiệm vụ chỉ để giữ kịch tính không (`I.2`, `VI` điểm 6–7)?
6. **Phân loại**:
   - Cốt lõi `thiếu` hoặc chỉ có trên nhãn → `phải sửa`.
   - Vế của module đã chọn bị bỏ hoặc bị thay → `phải sửa`.
   - Lỗi làm nhạt có bằng chứng ở cụm quyết định → `phải sửa`.
   - Không dùng một module Tầng 2 hay mô típ Tầng 3 → không phải lỗi (`TANG2`, `TANG3`).
   - Lỗi logic, nhân vật, nhịp, lời thoại, continuity là lớp 1, không ghi là lệch DNA (`0.2`, `IX.3`).
7. **Khi Hệ thống là bổ trợ**: chỉ đối chiếu các mục trong `DNA-USE` và kiểm không ép phần không chọn (`I.3`, đoạn cuối `VII.2`). DNA "không ép đủ C1–C3 ở cấp toàn phim" (`I.3`). `0.4` và `VI` có trong `tier_summary` nên vai trò bổ trợ nhận nguyên văn; các chức năng đã chọn đối chiếu với chúng (`A8` "Tính nhất quán ở Phần 0 luôn có hiệu lực"; `VI` điểm 7). Tiêu chí bổ trợ của `I.3`: "Hệ thống có chức năng đáng kể ở một số tình huống"; ở tình huống đã chọn mà hệ thống gần như không còn chức năng đáng kể thì đối chiếu với tiêu chí "Lớp vỏ" của `I.3` và ghi phát hiện về vai trò. Nguyên lý quan trọng bị bỏ sót mà lời hứa cần, kể cả ngoài `DNA-USE` → phát hiện (`GENERAL_QC.md` §0).
8. **Điều kiện chặn lớp 2**: DNA không đặt điều kiện chặn riêng; dùng điều kiện chặn lớp 1.
