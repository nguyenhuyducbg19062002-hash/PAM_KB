# ADAPTER — DI_NANG (Dị năng – Siêu năng lực) · DNA V1.2

File này **không thay DNA** `DI_NANG_DNA_V1.2.md`; DNA và adapter khác nhau thì **DNA thắng**. Adapter chỉ trỏ mã mục (danh sách: `python -B -I tools/dna.py sections DI_NANG`) cho từng việc của từng bước; người làm đọc **nguyên văn** mục được trỏ, không dựa vào lời của adapter. Thấy chỗ adapter làm nhẹ hoặc làm nặng DNA thì báo chủ dự án.

## A. Nguyên tắc nạp

- **Phân tầng và thẩm quyền:** `II` (đoạn "Thẩm quyền" nằm cuối `TANG3`). Ranh giới:
  - Tầng 1 — cốt lõi ở cấp toàn phim, `TANG1`: `C1` Khả năng vượt ngoài quy luật thông thường; `C2` Khả năng khác thường tạo kỳ vọng có ý nghĩa; `C3` Hệ quả có ý nghĩa và không thể thay thế.
  - Tầng 2 — cơ chế tăng cường có điều kiện, `TANG2`: module `A1`–`A12` (`IV`).
  - Tầng 3 — mô típ và lựa chọn sáng tạo, `TANG3`.
- **Nền nhất quán và ranh giới công dụng:** `0.3`. **Phân định trách nhiệm DNA / quy trình viết:** `0.2`. **Phạm vi chứng cứ (mã D, minh họa không phải luật):** `0.1`, `VIII`.
- **Chống làm mềm / bảo toàn cường độ:** `VI` (điểm 1 là bảo toàn cường độ của cơ chế đã chọn); câu bảo toàn chuỗi chức năng của module trong `TANG2`; đoạn cuối `I.2`.
- **Chỗ chính DNA cho phép chọn:** lời hứa (`I.2`), module (`TANG2`), mô típ (`TANG3`), năm chiều tăng tiến (`R7`), hướng phối hợp module (`V.2`), cách dùng các chức năng giữ chân (`III`, đoạn mở đầu), trình tự và thời lượng (`VI` điểm 8), giới hạn của năng lực (`0.3`), cùng các câu "không bắt buộc" ngay trong từng mục (đọc nguyên văn). Phần DNA không tự ghi là tùy chọn thì không ghi là "lựa chọn".
- **IDEA mâu thuẫn cốt lõi** (chỉ khi DI_NANG là `chính` hoặc `đồng chi phối`): IDEA làm mất `C1`, `C2` hoặc `C3` ở cấp toàn phim → dừng, hỏi chủ dự án; không tự chọn bên nào, không tự hạ vai trò DNA.

## B. Bước 0 — Nhận diện và vai trò

- **Phép thử bản sắc:** `I.3` (cũng là `identity` của manifest; đọc kèm `I.1`; nguyên văn: `python -B -I tools/dna.py identity DI_NANG`). Đoạn đầu `I.3`: "Thử bỏ năng lực hoặc thay bằng khả năng, tiền bạc, quyền lực, công nghệ hay thông tin thông thường trong cùng thế giới; đối chiếu lời hứa cảm xúc, kỳ vọng xuyên suốt, lựa chọn then chốt, quan hệ nhân quả và phần thưởng trọng tâm, không chỉ kết quả cuối."
- **Vai trò:** DNA tự định nghĩa mức chi phối trong `I.3`, ánh xạ sang bốn vai trò của workflow bằng đúng chữ của DNA:
  - "DNA chính hoặc đồng chi phối" → `chính` hoặc `đồng chi phối` (DNA gộp hai mức này trong một vế; khi nhiều DNA cùng đạt vế ấy, DNA này không quyết DNA nào là `chính`). Tiêu chí (`I.3`): "Năng lực là nguồn quan trọng của điều khán giả có lý do mong chờ ở cấp toàn phim và thực sự định hình những lựa chọn, tình thế hoặc hệ quả trọng tâm. Bỏ năng lực làm biến đổi đáng kể cả lời hứa/kỳ vọng đặc trưng lẫn cách câu chuyện vận hành."
  - "DNA bổ trợ" → `bổ trợ`. Tiêu chí (`I.3`): "Năng lực có chức năng đáng kể ở một số tình huống hoặc nút thắt, nhưng phần lớn lời hứa và kỳ vọng chi phối câu chuyện đến từ động lực khác."
  - "Lớp vỏ" → `lớp vỏ` (không nạp). Tiêu chí (`I.3`): "Năng lực chủ yếu là nhãn gọi, có thể thay thế bằng phương tiện thông thường mà hầu như không mất chức năng cảm xúc hoặc nhân quả đáng kể."
  - Cách phân loại (không theo số lần dùng, số cảnh, thời lượng, thời điểm kích hoạt) và minh họa truyện trả thù chỉ dùng đọc suy nghĩ để lật bài cuối phim: đoạn cuối `I.3`.
- **Ranh giới, giao thoa với DNA khác:** `V.3`. **Phối hợp module:** `V.1`, `V.2`. Cơ chế vay mượn từ DNA khác không tạo tầng mới: đoạn "Thẩm quyền" của `TANG3`. **Câu kích hoạt phối hợp nằm trong module, ngoài `V.3`:** `A5` ("Nếu dùng quả báo, phải bảo toàn sức nặng của hành vi gây hại và hậu quả tương xứng theo DNA Bất công – Quả báo."), `A6` ("Nếu vòng nhiệm vụ–thưởng–mở khóa là động lực chi phối, cần phối hợp DNA Hệ thống – Nâng cấp khi bộ đó được nghiên cứu."). Khi IDEA hay thiết kế định dùng các nhánh này, xét vai trò của DNA được nêu theo phép thử của chính DNA đó (`WORKFLOW.md` §1b; với Hệ thống, `V.3` dòng Hệ thống – Nâng cấp: "phân định theo phép thử của HE_THONG_DNA (I.3)").
- **Nhận diện:** thuộc thể loại này khi có "một khả năng đặc biệt mang tính giả tưởng" (`I.1`) và đạt trọn tiêu chí "DNA chính hoặc đồng chi phối" ở trên (`I.3`: cả vế "nguồn quan trọng của điều khán giả có lý do mong chờ ở cấp toàn phim" lẫn vế "thực sự định hình những lựa chọn, tình thế hoặc hệ quả trọng tâm"), xét bằng phép thử bỏ/thay năng lực; chỉ đạt tiêu chí "DNA bổ trợ" thì là `bổ trợ`. Tên năng lực, cấp bậc, hệ thống cấp năng lực, trường học, phản diện… là "những lựa chọn mở" (`TANG3`), không đổi thể loại; nghề giỏi, kỹ năng hiếm, công nghệ thông thường không phải dị năng (`I.1`).

## C. Bước 1 — Thiết kế (mục `## DNA`, `mechanics.md`)

Mỗi quyết định ghi ngắn trong `## DNA` kèm mã mục và cụm/lượt thực hiện nó; dòng `DNA-USE: DI_NANG <mã>` liệt kê các mục được chọn.

| # | Việc phải quyết | Mục DNA (đọc nguyên văn) |
|---|---|---|
| 1 | Lời hứa cảm xúc được chọn; câu hỏi dài hạn và cách kết thúc trả lời nó | `I.1`, `I.2`, `R1` |
| 2 | `C1`, `C2`, `C3` thực hiện ở cụm nào, bằng sự kiện gì (cấp toàn phim) | `TANG1` |
| 3 | Module Tầng 2 được chọn: mỗi module xét theo đoạn "Điều kiện, lỗi và ngoại lệ" của chính nó; phân định module dễ trùng | `TANG2`, `A1`–`A12`, `V.1`; `V.2` chỉ là hướng, không bắt buộc |
| 4 | Mô típ Tầng 3 (nếu có) | `TANG3` |
| 5 | Giữ chân: hook, tò mò quy luật, kỳ vọng có đích, phân bổ thông tin, tiến triển, trì hoãn, phần thưởng/điểm ngắt, sức hút khi năng lực mạnh | `R1`–`R10` |
| 6 | **Cơ chế đặc biệt (`mechanics.md`)** — nội dung từng phần: quy luật, điều kiện, phạm vi, ranh giới công dụng, giới hạn (nếu có) → `0.3`, `A10`, `VI` (điểm 3, 4); dạng và nguồn năng lực, cách hiện → `I.1`, `C1`; tiềm năng khai thác (bản đồ khai thác) → `R3`, `R4`, `A2`, `A3`; lộ trình phát triển → `R7`, `A6`; điều đã thiết kế nhưng chưa tiết lộ, thứ tự hiểu ra quy luật → `R2`, `R6`, `A1`; thành quả không bị reset → `VI` (điểm 6), `R9`. Tên năng lực, cấp bậc, hệ thống cấp năng lực, biến hình là mô típ mở → `TANG3` | xem cột trái |
| 7 | Khai thác sâu tiền đề (DNA không có mục mang tên "mật độ giá trị") | `R3`, `R4`, `R10`, `A2` |
| 8 | Cấp vi mô: đối đầu nhiều lượt (chỉ khi truyện chọn đối đầu) và chuỗi khám phá (khi hứa khám phá: `R11` "Khi cảnh hứa hẹn khám phá, không bỏ qua dấu hiệu, bước kiểm chứng hoặc khoảnh khắc nhận ra điều đáng giá.") | `R11`, `VI` (điểm 1, 2) |
| 9 | Hồ sơ nhân vật: năng lực không quyết tính cách; thực thể có ý thức | `VI` (điểm 7), `A7`, `A8` (khi chọn) |
| 10 | Bản địa hóa phương Tây | `VII` |
| 11 | Phối hợp với DNA khác (vai trò, phạm vi, chỗ giao); khi định dùng quả báo hoặc vòng nhiệm vụ–thưởng–mở khóa, xét vai trò của DNA được nêu theo phép thử của chính DNA đó (mục B) | `I.3`, `V.3`; câu kích hoạt phối hợp trong `A5` ("Nếu dùng quả báo…"), `A6` ("Nếu vòng nhiệm vụ–thưởng–mở khóa…") |
| 12 | Hình ảnh kể chuyện: lời hứa, cơ chế, khoản trả và thành quả đã chọn hiện ra trên màn hình, khán giả nhận ra được bằng gì (hình ảnh, hành động, lời thoại, chữ hay âm thanh). Chọn mục theo lời hứa của phim, không cố bao phủ hết; mục được chọn ghi vào `DNA-USE` và gắn vào tập thực hiện nó ở cột `DNA (mục)` (người viết nhận nguyên văn qua `bind`) | `X`, `X.1`–`X.4` |

**`mechanics.md` bắt buộc** khi DI_NANG là `chính` hoặc `đồng chi phối`: năng lực là động cơ của thể loại theo `I.3` và `C1`, và phải vận hành theo tiền đề đã thiết lập (`0.3`). Khi DI_NANG là `bổ trợ`: theo luật chung của workflow, DNA này không đòi thêm.

## D. Bước 2 — Chia tập

- Cột `DNA (mục)`: ghi ở tập nơi chức năng **được diễn**, mục nhỏ nhất đủ dùng (module là một mã `A…`). Mục trong `bind_always.write` (`0.3`, `II`, `R11`, `VI`, `VII`) không cần ghi. Thường gặp:
  - Tập mở, tập cuối: `R1`; tập trả thưởng / điểm ngắt: `R9`.
  - Tập gieo một ứng dụng có đích: `R3`; tập chờ, tiến gần lần ứng dụng đã gieo: `R8`; tập trả lần ứng dụng đã gieo: `R3`, `R9`.
  - Tập khám phá, thử, kiểm chứng: `R2`, `A1`.
  - Tập dùng năng lực cho đối tượng / hoàn cảnh / mục tiêu mới: `R4`, `A2`; cách dùng mới, đảo công năng: `A3`.
  - Tập năng lực cho biết điều ẩn: `A4`, `R6`; tập bí mật / công khai: `A9`.
  - Tập thao diễn, phản ứng, công nhận: `R5`, `A5`, `R6`; tập tay nghề, kiến thiết: `R5`, `A12`.
  - Tập tích lũy, tiến triển: `R7`, `A6`; thực thể, công cụ, hợp tác: `A7`; cứu giúp, quan hệ: `A8`.
  - Tập khai thác quy luật, giới hạn, lựa chọn: `A10`; hệ quả ngoài dự kiến: `A11`; năng lực mạnh hoặc hết mới lạ: `R10`.
- **Ngân sách:** cụm mà sức hút nằm ở quá trình thực hiện, phản ứng được hứa, khám phá được hứa, hoặc đối đầu nhiều lượt đã chọn cần đủ chỗ cho các mắt xích ấy (`R5`, `R6`, `R11`, `A5`). Riêng quá trình thực hiện và đối đầu: trừ khi sự dứt khoát chính là phần thưởng (`R5` "Có thể dùng thao diễn đơn giản và trực tiếp nếu chính sự dứt khoát là phần thưởng."; `R11` "Nếu một đòn dứt khoát chính là lời hứa, giữ tốc độ và phần thưởng trọn vẹn."). Phản ứng và khám phá đã hứa không có ngoại lệ này (`A5` "Khi kỳ vọng đặt ở phản ứng, không cắt phản ứng quan trọng."; `R11` "Khi cảnh hứa hẹn khám phá, không bỏ qua dấu hiệu, bước kiểm chứng hoặc khoảnh khắc nhận ra điều đáng giá."). Khi thiết kế chọn khoảng nghỉ để thưởng thức thành quả hoặc cảm nhận mất mát (`R9` cho phép: "Khoảng nghỉ cho phép thưởng thức thành quả hoặc cảm nhận mất mát."), giữ chỗ cho nó. Không đặt số cảnh, số lượt (`VI` điểm 8).

## E. Bước 5 — Viết (và bước 8 — sửa)

Chỉ dẫn thể loại cho từng tập là **nguyên văn các mục gắn với tập** (cột `DNA (mục)`) cộng `bind_always.write`: `0.3`, `II`, `R11`, `VI`, `VII` (`python -B -I tools/dna.py bind <run> <tập đầu> <tập cuối>`). Adapter không chép luật viết. Khi luật chung của thẻ 05 và đoạn DNA nói khác về cùng một việc, **đoạn DNA thắng**. Thiết kế chỉ khác đoạn DNA ở chỗ chính DNA cho phép chọn (mục A); khác phần không được chọn → dừng, hỏi chủ dự án.

## F. Kiểm thiết kế (bước 3) và QC kịch bản (bước 7) — lớp 2

Không có chuẩn QC lớp 2 riêng (quyết định 05/12/2026); lớp 2 = bảng DNA + Đối chiếu DNA của thẻ 03. Người kiểm đọc toàn văn DNA.

1. **Bảng DNA:** `C1`, `C2`, `C3` (`TANG1`) → thực hiện ở cụm/tập nào, bằng sự kiện gì → `đủ / một phần / thiếu`, kèm cảnh yếu nhất. `đủ` chỉ khi cảnh tạo được tác dụng. Cấp chấm theo `TANG1` (đọc đoạn cuối).
2. **Module đã chọn** (thẻ 03 "Đối chiếu DNA"): `mã · vế nguyên văn (trích ngắn) · sự kiện thiết kế · khớp / lệch`. DNA không có mục riêng quy định cách đọc các phần của một module; các câu liên quan: chuỗi chức năng phải được bảo toàn (`TANG2`), ví dụ và Tầng 3 không tạo luật (`TANG3` "Thẩm quyền", `0.1`), chuỗi nhân quả trong module không phải beat sheet (`VI` điểm 8), hai nhánh độc lập của `A5` (`A5`). Không rõ một vế là yêu cầu hay ví dụ → `cần xác minh` theo thẻ 03.
3. **Lỗi làm nhạt / mất sức hút:** đoạn "Điều kiện, lỗi và ngoại lệ" của từng module đã chọn (`A1`–`A12`); `VI`; câu cuối `C1`; vế "Lớp vỏ" của `I.3`; lặp chức năng (`R4`); năng lực mạnh hoặc hết mới lạ (`R10`).
4. **Giữ chân và khai thác tiền đề:** `R1`–`R11`; `R3`, `R4`, `A2`. Chấm tác dụng, không đếm.
5. **Chống làm mềm, bản thể loại:**
   - DNA coi là sức mạnh (không được đề xuất làm nhẹ): cường độ của lời hứa và phần thưởng đã chọn (`VI` điểm 1, đoạn cuối `I.2`); đối đầu có sức nặng khi được chọn (`VI` điểm 2, `R11`); năng lực rất mạnh hoặc rất rộng đã được thiết lập (`VI` điểm 3, `R10`); dùng đầy đủ năng lực vốn kết hợp nhiều chức năng (`0.3`); không bắt buộc điểm yếu (`VI` điểm 4).
   - Giới hạn chính DNA đặt: nhất quán quy luật và ranh giới công dụng (`0.3`); công dụng tùy tiện ngoài luật (`VI` điểm 3); lạm phát chỉ số hay phản ứng (`VI` điểm 5); reset tiến trình (`VI` điểm 6); dùng cường độ để ép thể loại khác (`VI` điểm 1, câu cuối); không ép đủ lượt hay kéo dài xung đột đã giải quyết (`R11` "Không ép đủ lượt hoặc kéo dài xung đột đã được giải quyết."); không kéo dài đối đầu bằng khinh miệt lặp lại, không bắt sỉ nhục (`A5` "Không kéo dài đối đầu bằng lời khinh miệt lặp lại. A5 không phải nghĩa vụ phải sỉ nhục công khai."; đoạn cuối `I.2` "không cần chèn sỉ nhục để tạo kịch tính"); không công thức hóa số lượt đối đầu, số cảnh (`VI` điểm 8). Viện dẫn phải trích đúng mục.
   - **Kiểm làm mềm khi kiểm lại** (bản trước ↔ bản sau, có trích): lời hứa đã chọn và phần thưởng tương ứng còn nguyên sức nặng không (`VI` điểm 1); đối đầu đã chọn còn các lượt đổi thế hay bị kể tắt (`R11`); chỗ sửa có tự thêm điểm yếu để kéo dài không (`VI` điểm 4 "Không tự thêm thời gian hồi, đau đớn, mất năng lực hoặc đối thủ vượt cấp để kéo dài."); chỗ sửa có bịa điểm yếu để làm khó hay tạo bất lực giả không (`R8` "Không tự bịa điểm yếu để làm khó."; `A10` "Không tạo bất lực giả, không vi phạm giới hạn đã thiết lập."); khi năng lực vốn kết hợp nhiều chức năng, chỗ sửa có tước bớt công dụng, chèn bước kiểm chứng hay tạo trở lực giả không (`0.3` "Nếu năng lực vốn kết hợp nhiều chức năng, được sử dụng đầy đủ; không tự tước bớt công dụng, chèn bước kiểm chứng hay tạo trở lực giả."); khi đã chọn `A4`, có kéo dài kiểm chứng khi luật đã bảo đảm độ chính xác không (`A4` "Không kéo dài kiểm chứng vô ích khi luật đã bảo đảm độ chính xác."). Bước kiểm chứng có thể là mắt xích được hứa (`R11` "Khi cảnh hứa hẹn khám phá, không bỏ qua dấu hiệu, bước kiểm chứng…"; `A1` khi chọn); thành quả, phản ứng đã hứa có bị cắt hay reset không (`R6`, `R9`, `VI` điểm 6).
6. **Phân loại:** cốt lõi thiếu hoặc chỉ trên nhãn → `phải sửa`; vế của module đã chọn bị bỏ hoặc thay → `phải sửa`; lỗi làm nhạt có bằng chứng ở cụm quyết định → `phải sửa`; không dùng một module Tầng 2 hay mô típ Tầng 3 → không phải lỗi.
7. **Khi DI_NANG là `bổ trợ`:** chỉ đối chiếu các mục trong dòng `DNA-USE: DI_NANG …` và kiểm thiết kế không ép phần không chọn; `C1`–`C3` không áp (`I.3`, vế "DNA bổ trợ"). `0.3` có trong `tier_summary` nên vai trò bổ trợ nhận nguyên văn; DNA không ghi `0.3` chỉ áp cho động lực chính. Nguyên lý quan trọng bị bỏ sót mà lời hứa cần, kể cả ngoài `DNA-USE` → phát hiện (`GENERAL_QC.md` §0).
8. **Điều kiện chặn lớp 2:** DNA không đặt điều kiện chặn riêng; dùng điều kiện chặn lớp 1.
