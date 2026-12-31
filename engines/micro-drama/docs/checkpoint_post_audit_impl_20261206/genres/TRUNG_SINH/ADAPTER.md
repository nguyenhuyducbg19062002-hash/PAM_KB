# ADAPTER — TRUNG_SINH (Trùng sinh) · DNA V1.4

File này không thay DNA `TRUNG_SINH_DNA_V1.4.md`; DNA và adapter khác nhau thì DNA thắng. Adapter chỉ trỏ mã mục (danh sách: `python -B -I tools/dna.py sections TRUNG_SINH`) và nói mỗi bước dùng chung phải quyết gì; người làm đọc **nguyên văn** mục được trỏ. Adapter không tóm tắt, không đặt lại luật của DNA. Thấy chỗ adapter làm nhẹ DNA thì báo chủ dự án.

## A. Nguyên tắc nạp

1. Nạp theo vai trò và bước (`manifest.json` → `load_at`, `bind_always`).
2. **Phân tầng và thẩm quyền:** `II` (ba tầng và "Quy tắc đọc tài liệu"); phạm vi và tinh thần "cứng / linh hoạt": `LOI-NOI`, `TUYEN-NGON`.
   - **Tầng 1 — bản sắc cốt lõi, bảo toàn chức năng ở cấp toàn phim** (`TANG1`): C1 Cơ hội thay đổi vận mệnh (`C1`); C2 Bất đối xứng nhận thức và trải nghiệm (`C2`, gồm đoạn "Ranh giới nhân quả giữa hai kiếp"); C3 Lựa chọn mới và hệ quả mới (`C3`).
   - **Tầng 2 — tăng cường có điều kiện**: A1–A6 (`TANG2`), A7–A9 (`TANG2-2`); mỗi module kích hoạt theo `II` (Tầng 2: "Chỉ kích hoạt khi phù hợp với lời hứa cảm xúc và logic câu chuyện.") và mục 7 của chính nó ("Điều kiện kích hoạt & Ranh giới" ở A1–A6, "Điều kiện" ở A7–A9).
   - **Tầng 3 — mô típ sáng tạo, danh sách mở** (`TANG3`, `T1`).
3. **Chống làm mềm / bảo toàn cường độ:** `VI` (`VI.1`–`VI.5`); phạm vi của nó do `II` giới hạn (đoạn "Quy tắc đọc tài liệu", câu về Phần VI).
4. **Chỗ chính DNA cho phép chọn — danh sách mở:** mọi câu cho phép của chính DNA (câu ghi là lựa chọn, "có thể", "không bắt buộc", "không cần", "không ép", "không buộc", "tùy"…), ở bất kỳ mục nào. Câu cấm hay câu bảo toàn dùng cùng các chữ ấy là ràng buộc, không phải chỗ cho phép (ví dụ `C2`, đoạn ranh giới nhân quả: "không mặc định đó là hành vi đã xảy ra ở kiếp này"; `I.1`: "không mặc định xóa hết tổn thương, nghĩa vụ hoặc hậu quả"); trong các câu đó, mỗi vế nối bằng "hoặc" giữ riêng. Ví dụ (không đầy đủ): `II` (Tầng 1: "Không bắt buộc mỗi cảnh triển khai cả ba"; Tầng 2; Tầng 3); mở đầu `III` ("công cụ sáng tác, không phải số liệu retention đã được chứng minh"); `I.1` ("ký ức cũng không bắt buộc hoàn chỉnh"); các câu cho phép trong `I.2`, `I.3`, `R1`–`R8`, `C1`–`C3` (Tầng 1 vẫn bắt buộc ở cấp toàn phim, A.2); `V` (tổ hợp là minh họa; "Không yêu cầu dùng đủ module"); `TANG3`, `T1`; các câu cho phép trong mục 2 và mục 7 của module (`A1`: "Không bắt buộc mất 100% tài nguyên hay sụp đổ tức thì"; `A3`: "Không buộc người bị hại tha thứ"; `A5`: "không bắt buộc có bạn đời mới"; `A6`: "Không ép mọi chiến thắng kích hoạt nguy cơ lớn hơn"); `VI.2` ("Tha thứ là lựa chọn sáng tạo có điều kiện, không tự động đồng nghĩa khôi phục quan hệ, quyền lực hay miễn hậu quả"); `VI.3` ("Không bắt buộc câu ngắn, lạnh lùng hay mang số liệu pháp lý"); `VI.4` ("Năng lực vượt trội vẫn có thể tạo chiến thắng nhanh nếu đã được thiết lập và phần thưởng đủ mạnh"); `VI.5` ("Không buộc phần thưởng là giàu sang, địa vị hoặc tình yêu mới"); `VII` ("không mặc định mọi câu chuyện phải dùng tài phiệt, tài chính hoặc nghề nghiệp danh giá"). Câu cho phép chỉ cho phép đúng điều nó ghi, kèm điều kiện của chính nó; câu bắt buộc trong cùng mục vẫn áp (`A1` mục 2 vẫn có: "Nếu mục tiêu là đoạn tuyệt triệt để, không trả lại nguồn lực dễ dàng hoặc bỏ qua hậu quả."). Không rõ một câu là bắt buộc hay cho phép → `cần xác minh` (thẻ 03 "Đối chiếu DNA", phần phân loại).
5. **IDEA mâu thuẫn một cơ chế Tầng 1** (khi TRUNG_SINH là chính hoặc đồng chi phối): dừng, hỏi chủ dự án; không tự chọn bên nào (`WORKFLOW.md` §1). Khi TRUNG_SINH là bổ trợ, cốt lõi Tầng 1 không áp: đây là luật vai trò của workflow (`WORKFLOW.md` §1b, `GENERAL_QC.md` §0), không phải câu của DNA (mục F.7).

## B. Bước 0 — Nhận diện và vai trò

- **Phép thử bản sắc:** `I.3` ("Phép đối chiếu bản sắc": bỏ yếu tố trùng sinh thì "các lựa chọn then chốt, quan hệ nhân quả, kỳ vọng của khán giả và kết quả chính" có "gần như giữ nguyên" không); đọc cùng `I.1` (động lực) — đây là `identity` của manifest.
- **Vai trò:** DNA không tự định nghĩa vai trò phối hợp; vai trò xác định bằng phép thử ở `I.3` (các vai trò là của `WORKFLOW.md` §1b). Bảng `I.4` dùng chữ "đồng chi phối" / "cùng chi phối" khi phân định với DNA khác, và tự ghi "Phép đối chiếu bản sắc của Trùng sinh vẫn là mục 3". Khi xếp vai trò, đọc thêm: `I.3` câu cuối ("Tránh dùng trùng sinh như một đoạn mở đầu gây sốc nhưng không còn ảnh hưởng đến diễn biến sau đó.") và `I.4` hàng Sinh tồn – Tận thế ("Nếu thay ký ức kiếp trước bằng thông tin tương đương, giá trị hai kiếp nào mất đi?").
- **Ranh giới / giao thoa:** `I.4`. **Phối hợp:** `I.4` (đoạn dưới bảng); khi TRUNG_SINH là chính hoặc đồng chi phối, `V` (đoạn cuối): "Nếu câu chuyện dùng cả DNA khác, không nhập toàn bộ quy tắc của thể loại đó thành nghĩa vụ của Trùng sinh."
- **Nhận diện:** động cơ chính thuộc thể loại là cơ hội viết lại vận mệnh với "ký ức, trải nghiệm hoặc nhận thức có ý nghĩa từ kiếp trước" (`I.1`); phép thử là bốn chiều của `I.3` nêu trên. Mô típ Tầng 3 (`TANG3`: quay về thời học sinh, đấu giá, ngày cưới, năng lực đặc biệt, hai người cùng nhớ kiếp trước…) là "Danh sách mở, không phải danh mục bắt buộc" (`II`); "Các mô típ ngoài mẫu chỉ là gợi ý sáng tạo, không phải phát hiện từ nguồn" (`TANG3`). Năng lực đặc biệt: phân định với Dị năng ở `I.4` ("Ký ức kiếp trước không tự động là dị năng; tiên tri hoặc cảm quan khác thường là khả năng riêng").
- Trong `00-intake.md` ghi tạm: mục tiêu cảm xúc dự kiến theo hàng của `V` (hoặc dạng lai).

## C. Bước 1 — Thiết kế (mục `## DNA`, `mechanics.md`)

Mỗi quyết định ghi trong `## DNA` kèm mã mục và cụm thực hiện. Dòng `DNA-USE: TRUNG_SINH <mã>` (thẻ 01, "Hồ sơ áp dụng DNA của phim") liệt kê mọi mục phim thực hiện: `C1 C2 C3` khi TRUNG_SINH là chính hoặc đồng chi phối; module và mô típ được chọn; các mục khác thiết kế dựa vào, gồm các mục mà mục D cần chỗ trong ngân sách và phim dùng (`R3`, `R4`, `R6`, `R8`, `VI.3`, `VI.5`…). Bước 2 chỉ nhận trích nguyên văn theo dòng này.

| # | Việc phải quyết | Mục DNA (đọc nguyên văn) |
|---|---|---|
| 1 | Lời hứa cảm xúc, câu hỏi trung tâm, điều khán giả muốn thấy hoàn thành | `I.1`, `I.2`, `R1` |
| 2 | Điểm rơi trùng sinh: vì sao thời điểm quay lại quan trọng, điều gì còn thay đổi được | `C1` |
| 3 | Cốt lõi Tầng 1 thực hiện ở cụm nào (cấp toàn phim) | `C1`, `C2`, `C3`; `II` |
| 4 | Đối chiếu hai kiếp: sự kiện kiếp trước được gieo ở đâu, khác biệt hiện ra ở đâu, bằng gì | `I.2`, `I.3` |
| 5 | Module Tầng 2: chọn theo `II` (Tầng 2) và mục 7 của chính module; tổ hợp theo mục tiêu cảm xúc chỉ là minh họa | `A1`–`A9` (`TANG2`, `TANG2-2`); `V`; cách đọc: `II` |
| 6 | Mô típ Tầng 3 (nếu dùng) | `TANG3`, `T1` |
| 7 | Giữ chân: kỳ vọng ngắn/dài, biến cố đã biết trước, trì hoãn, giải tỏa từng phần, điểm ngắt, nhân vật rất mạnh | `R2`–`R7` |
| 8 | Đối đầu khai thác quán tính kiếp trước: chuỗi lượt, chỗ giải quyết nhanh | `C3` (mục 2), `R8`, `VI.3` |
| 9 | **Cơ chế đặc biệt (`mechanics.md`)**: nguồn biết trước — nhân vật biết gì, bằng cách nào, giới hạn; luật ký ức và thời gian; ranh giới nhân quả hai kiếp; mốc đã biết và cách khai thác; tương lai ổn định hay lệch; ngoại lệ (người khác cùng nhớ, vật đi qua hai kiếp, ký ức thay đổi) và mô típ năng lực | `C2`, `C1`, `I.1`, `R4`, `R7`, `A9` (khi chọn), `TANG3` (khi dùng mô típ), `I.4` |
| 10 | Khai thác giá trị tiền đề | `I.3`; DNA không có mục riêng về mật độ giá trị |
| 11 | Nhân vật, quyền chủ động, cái giá, đối thủ | `VI.1`, `VI.4`; hồ sơ trong `characters.md` |
| 12 | Giải tỏa cuối xứng đáng | `R1` (đoạn 2), `VI.5`, `VI.2` |
| 13 | Bản địa hóa phương Tây | `VII` |
| 14 | Phối hợp với DNA khác (vai trò, phạm vi, cách triển khai) | `I.4`, `V` (đoạn cuối) |
| 15 | Hình ảnh kể chuyện: lời hứa, cơ chế, khoản trả và thành quả đã chọn hiện ra trên màn hình, khán giả nhận ra được bằng gì (hình ảnh, hành động, lời thoại, chữ hay âm thanh). Chọn mục theo lời hứa của phim, không cố bao phủ hết; mục được chọn ghi vào `DNA-USE` và gắn vào tập thực hiện nó ở cột `DNA (mục)` (người viết nhận nguyên văn qua `bind`) | `IX`, `IX.1`–`IX.7` |

**`mechanics.md` bắt buộc** khi TRUNG_SINH là chính hoặc đồng chi phối: nguồn biết trước từ kiếp trước là động cơ của thể loại theo `I.3` và là cốt lõi Tầng 1 `C2`. Khi là bổ trợ: theo quy tắc chung của bước 1; nội dung lấy từ các mục ở dòng 9 mà `DNA-USE` chọn. Khung của hồ sơ là của workflow; nội dung theo các mục ở dòng 9. Trường `mechanics_sections` của manifest liệt kê đúng các mục ở dòng 9 để tham khảo khi thiết kế `mechanics.md`; không phải danh sách nạp và không làm mục "khi chọn" thành bắt buộc.

**Khi TRUNG_SINH là bổ trợ và phim dùng ký ức hai kiếp:** `DNA-USE` ghi `C2`, và tiểu mục TRUNG_SINH của `## DNA` ghi rõ những vế của `C2` mục 7 và đoạn "Ranh giới nhân quả giữa hai kiếp" mà phim dùng (ví dụ "Nhớ một tội ác ở kiếp trước không tự tạo thành chứng cứ ở kiếp này."; "Kiến thức không tự sinh ra tiền bạc, kỹ năng, quyền hạn, vật chứng hay khả năng có mặt đúng lúc."). Ghi như vậy để các vế đó được trích và đối chiếu (mục F.7); `C2` không vì thế mà áp như cốt lõi (`WORKFLOW.md` §1b).

## D. Bước 2 — Chia tập

Cột `DNA (mục)`: ghi mã ở tập nơi cơ chế **được diễn**, mục nhỏ nhất đủ dùng (module là mục nhỏ nhất của Tầng 2). Không ghi các mục `bind_always` (`II`, `C1`, `C2`, `C3`, `I.2`, `R8`, `VI`, `VII`).

| Loại tập | Mã thường gắn |
|---|---|
| Mở, thiết lập lời hứa | `R1` |
| Gieo hoặc đến mốc biến cố đã biết trước | `R4` (thêm `A9` khi mốc lệch ký ức) |
| Thắng bằng cách nào / với cái giá gì | `R2`, `R7` |
| Phản ứng, kiểm chứng, đổi niềm tin của người khác | `R3` |
| Trì hoãn có chủ đích; giải tỏa từng phần; điểm ngắt | `R5`, `R6` |
| Tập mang module đã chọn | mã module (`A1`…`A9`) |
| Tập sau đó, khi đối phương tìm cách lấy lại điều đã mất, cầu xin quay lại hoặc hối hận đòi khôi phục | gắn lại mã module đã chọn có vế áp cho lúc đó (`A1`, `A4`, `A5`: mục 2, mục 6) |
| Tập có hòa giải, xin lỗi hay tha thứ giữa người bị hại và người có lỗi (khi đã chọn `A3`) | gắn lại `A3` (mục 2, mục 6: "Cho người thân tha thứ quá nhanh chỉ sau một bữa ăn hoặc một lời xin lỗi") |
| Mô típ T1 | `T1` |
| Tập cuối | `R1` |
| Mục của DNA khác | `MÃ:<mã>` |

Cụm cần chỗ trong ngân sách: mốc biến cố đã biết (`R4`: hành động, phản ứng người khác, khác biệt so với kiếp trước); đối đầu khai thác quán tính (`C3` mục 2, `R8`, `VI.3`); phản ứng nhân vật (`R3`); phần thưởng đã chờ không bị cắt cho điểm ngắt (`R6`); giải tỏa (`VI.5`). Giới hạn ngược chiều do chính DNA đặt: `R8` (đoạn 3, câu cuối), `VI.3` (câu cuối).

## E. Bước 5 — Viết (và bước 8 — sửa)

Chỉ dẫn thể loại cho từng tập là nguyên văn các mục gắn với tập (cột `DNA (mục)`, `python -B -I tools/dna.py bind <run> <tập đầu> <tập cuối>`) cộng `bind_always.write`: `II`, `C1`, `C2`, `C3`, `I.2`, `R8`, `VI`, `VII` (`II` mang "Quy tắc đọc tài liệu": Tầng 1 bảo toàn ở cấp toàn phim, "Không bắt buộc mỗi cảnh triển khai cả ba"; phạm vi của `VI`; ví dụ chỉ minh họa). Dùng lại một cơ chế ở nhiều tập: `V` (đoạn cuối, câu 1) — "Có thể dùng một cơ chế nhiều lần nếu mỗi lần tạo thay đổi khác biệt; tránh lặp cùng một kiểu nhục mạ, phản công hoặc phần thưởng." Khi luật chung của thẻ 05 và đoạn DNA nói khác về cùng một việc, đoạn DNA thắng. Thiết kế chỉ được khác đoạn DNA ở chỗ DNA cho phép chọn (A.4); khác phần bắt buộc thì dừng, hỏi chủ dự án (A.5). Tham chiếu chéo cũ trong DNA: `C2` (mục 2) trỏ "Phần III.4", `VI.3` trỏ "Phần III.8"; dòng "Đồng bộ V1.4" của DNA đã đổi Phần III sang mã `R1`–`R8`, nên đó là `R4`, `R8` (chưa có xác nhận của chủ dự án; có nghi ngờ thì hỏi).

## F. Kiểm thiết kế (bước 3) và QC kịch bản (bước 7) — lớp 2

Không có chuẩn QC lớp 2 riêng (quyết định 05/12/2026); lớp 2 = bảng DNA + Đối chiếu DNA của thẻ 03.

1. **Bảng DNA:** `C1`, `C2`, `C3` → thực hiện ở cụm/cảnh nào → `đủ / một phần / thiếu`, kèm cảnh yếu nhất. `đủ` chỉ khi cảnh tạo được tác dụng (mục 5 "Tác dụng cảm xúc & Giữ chân" của module), không chỉ có mặt (`GENERAL_QC.md` §0, "Chấm tác dụng"). Cấp đánh giá: toàn phim (`II`, mục 7 của `C1`–`C3`). `C1`–`C3` cũng đối chiếu vế nguyên văn như module (thẻ 03 "Đối chiếu DNA", câu 2–3): mục 2, mục 7, và với `C2` cả đoạn "Ranh giới nhân quả giữa hai kiếp".
2. **Module đã chọn:** vế nguyên văn → sự kiện thiết kế/kịch bản → khớp/lệch (thẻ 03 "Đối chiếu DNA"). Cách đọc module do `II` quy định (Tầng 2 có thẩm quyền trong phạm vi cơ chế được chọn; giữ mắt xích chức năng, không bắt sao chép minh họa); dẫn chứng và biến thể (mục 3–4) là minh họa theo `II`, `VIII`. Không rõ một vế là yêu cầu hay ví dụ → `cần xác minh`.
3. **Lỗi làm nhạt:** mục 6 của `C1`–`C3` và của module đã chọn; `I.3` (câu cuối); `R5` (câu cuối); `V` (đoạn cuối, câu 1: "tránh lặp cùng một kiểu nhục mạ, phản công hoặc phần thưởng").
4. **Giữ chân:** `R1`–`R8`; khai thác giá trị tiền đề: `I.3`. Chấm tác dụng, không đếm.
5. **Chống làm mềm:** sức mạnh DNA bảo vệ — `VI` (`VI.1`–`VI.5`; câu mở, vế "bảo vệ cường độ khi AI sáng tác"), `VI.5` (câu cuối, vế "Không tự hạ cường độ cho vừa khuôn đạo đức"), `R7` (câu đầu), `VI.4` (câu cuối), `LOI-NOI` ("Mục tiêu: giúp AI tự tạo chuyện hấp dẫn, có cường độ cao, tránh làm mềm xung đột và sao chép mô típ."; vế "Cứng về chức năng cảm xúc và quan hệ nhân quả"). Giới hạn chính DNA đặt — `II` (câu về Phần VI), `VI` (câu mở, vế "không ép toàn bộ câu chuyện vào cùng một thái độ hoặc kết cục"), `VI.3` (câu cuối), `VI.5` (câu cuối, vế "cũng không tăng độ tàn nhẫn vô cớ khi không phục vụ lời hứa"), `R7` (câu cuối), `C2` mục 7 (chỉ vế "không ép đối phương luôn mù quáng hoặc khán giả luôn toàn tri"), `C3` mục 7 (câu 2), `LOI-NOI` (vế "linh hoạt về cách thể hiện, số lượng, thứ tự, bối cảnh và tính cách"). Phần còn lại của `C2` mục 7 và đoạn "Ranh giới nhân quả giữa hai kiếp" là yêu cầu, đối chiếu theo F.1. Câu hỏi khi kiểm lại, mỗi câu đọc theo mã:
   - Chỗ sửa có biến hành động mới thành lời tuyên bố đã thay đổi không? (`C3` mục 6)
   - Lời hứa đoạn tuyệt / chuộc lỗi có bị thay bằng xin lỗi, giảng đạo, hòa giải hay tha thứ dễ dãi không? (`VI.2`; `A3`, `A4`, `A5` mục 6 khi chọn)
   - Cuộc đối đầu có bị rút thành một câu từ chối, một lời xin lỗi hay một đoạn kể hậu quả không? (`VI.3`, `R8`)
   - Cái giá, giới hạn, đối thủ có bị làm nhẹ không? (`VI.4`)
   - Phản ứng và hậu quả nhìn thấy được có bị bỏ không? (`R3`, `R6`, `VI.5`)
   - Khác biệt giữa hai kiếp còn hiện ra trên màn hình không? (`I.2`, `I.3`)
   - Ký ức kiếp trước có bị dùng làm chứng cứ ở kiếp này, hay kiến thức có tự sinh ra "tiền bạc, kỹ năng, quyền hạn, vật chứng hay khả năng có mặt đúng lúc" không? Diễn biến có "tự mâu thuẫn với luật đã dùng" không? (`C2` mục 7 và đoạn "Ranh giới nhân quả giữa hai kiếp"; `A7` mục 2 khi chọn)
6. **Phân loại** (trạng thái theo `STATUS_AND_GATES.md`; nguồn của từng ngưỡng ghi trong ngoặc): cốt lõi Tầng 1 thiếu hoặc chỉ có trên nhãn → `phải sửa` (thẻ 03 "Đối chiếu DNA", câu 1–3); vế của `C1`–`C3` hay của module đã chọn bị bỏ/thay → `phải sửa` (thẻ 03, câu 2–3); lỗi làm nhạt có bằng chứng ở cụm quyết định → `phải sửa` (ngưỡng "cụm quyết định" lấy từ `GENERAL_QC.md` §0 "Chấm tác dụng", không phải từ DNA); lỗi làm nhạt ngoài cụm quyết định, và mức `một phần` của bảng F.1 → phân loại theo lớp 1 (`GENERAL_QC.md`, `STATUS_AND_GATES.md`); không dùng một module Tầng 2 hay mô típ Tầng 3 → không phải lỗi (`II`, `V`, `TANG3`). Chỗ DNA cho phép chọn: A.4 (danh sách mở).
7. **Khi TRUNG_SINH là bổ trợ** (luật vai trò của workflow: `WORKFLOW.md` §1b, `GENERAL_QC.md` §0, thẻ 03 "Đối chiếu DNA"; không phải câu của DNA): chỉ đối chiếu các mục trong `DNA-USE`; kiểm không ép phần không chọn; cốt lõi Tầng 1 không áp. Phim dùng ký ức hai kiếp: các vế của `C2` mà thiết kế ghi vào `DNA-USE` (mục C, đoạn "Khi TRUNG_SINH là bổ trợ và phim dùng ký ức hai kiếp") được đối chiếu như mọi mục trong `DNA-USE`. Một nguyên lý quan trọng bị bỏ sót mà lời hứa cần vẫn là phát hiện (`GENERAL_QC.md` §0).
8. **Điều kiện chặn lớp 2:** DNA không đặt điều kiện chặn riêng; dùng điều kiện chặn lớp 1.
