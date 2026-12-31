# Bước 5 — Viết tập (theo lô ≤ 5 tập)

**Chỉ chạy khi cổng thiết kế mở** (`python -B -I tools/gate.py check <run> --gate design`), hoặc chỉ đóng vì những dòng `02-episode-plan.md` mà các lô trước đã đổi theo `Deviations` (mã 2): người kiểm ở bước 7 đánh giá các đoạn đó (`STATUS_AND_GATES.md` §6).

**Đọc cho mỗi lô:** `input.md`, `00-intake.md` (bỏ qua mục phân tích vai trò DNA: vai trò đã có trong lời giao việc), `01-story-design.md` (ở mục `## DNA` chỉ đọc các dòng `DNA-USE`, bảng phối hợp và những dòng quyết định có cột thực hiện chạm tới tập của lô; nguyên văn DNA đến qua đoạn DNA của từng tập), `characters.md`, `mechanics.md` (nếu có), `02-episode-plan.md`; **toàn bộ các tập đã viết** (từ file, không từ trí nhớ); các mục `kiểm ở bước sau` trong báo cáo kiểm thiết kế (danh sách: `python -B -I tools/gate.py carry <run>`; thực hiện đúng phép kiểm đó khi viết, QC kịch bản sẽ chấm từng mục theo mã); `runtime.md` nếu đã có (số đo các lô trước); file thể loại của bước viết (`tools/dna.py stage-files <run> write`: theo vai trò và theo DNA); lượt chạy có Performance Map (`tools/perfmap.py status <run>`): `workflow/PERFORMANCE_MAP.md` và Map của các tập trước có cùng nhân vật / quan hệ với lô này (ưu tiên `EXIT` gần nhất của họ; không cần đọc lại Map không liên quan); **nguyên văn các mục DNA gắn với từng tập của lô** (`python -B -I tools/dna.py bind <run> <tập đầu> <tập cuối>`: mục của từng tập theo cột `DNA (mục)`, của mọi DNA được nạp, cộng các mục áp cho mọi tập của DNA chính và DNA đồng chi phối; chế độ tự động: runner dán sẵn vào lời giao việc). Cần một mục DNA khác: đọc đúng dòng của file DNA gốc theo `tools/dna.py sections <MÃ>`. Không đọc chuẩn QC.

Trước khi viết một tập, đọc lại đoạn DNA của chính tập đó. Đoạn đó là chỉ dẫn của thể loại cho cảnh này; luật chung dưới đây là mặc định khi đoạn DNA không nói gì về cùng một việc.

## Viết

- Thiết kế cho biết **chức năng** (ai ép, ai chống, thế đổi ra sao, ai mất gì trước ai). Cách nói, hành động cụ thể, đạo cụ, nhịp, sự hài hước, cách đối thủ phản ứng tại chỗ là việc của bạn. Có thể thay một hành động trong thiết kế bằng một hành động cùng chức năng mạnh hơn; ghi vào dòng `Deviations` của tập và sửa dòng tương ứng trong `02-episode-plan.md`. Nếu thay đổi chạm vào ai nắm quyền, ai mất gì, kết cục của ai hoặc một cam kết IDEA: dừng, đối chiếu bảng cam kết; không tự đổi kết cục.
- Ở mọi cuộc đối đầu có sức ép thực sự, **viết hết các lượt** mà thiết kế ghi (chuỗi có thể trải qua nhiều cảnh): sức ép phải chạm tới nhân vật trước khi họ đáp; mỗi lời đáp hay hành động phải tạo tác dụng (chặn đòn, đổi thế, nâng cái giá); lực cản phản ứng lại khi bị chống (không chịu thua hay rút đi sau một câu mà thế không đổi, trừ khi việc đó làm họ mất một thứ nhìn thấy được hoặc chuỗi tiếp ở cảnh sau; đoạn DNA của tập quy định cách bên mất thế phản ứng thì làm theo đoạn đó); thế đổi bằng một hành động nhìn thấy; hậu quả đọc được trên màn hình (có người chứng kiến khi DNA hoặc lời hứa cần).
- Mỗi câu thoại, kể cả giọng nội tâm, làm ít nhất một việc: đặt/nâng cái giá, đổi thế, phán, lộ nhân vật, hoặc cho người xem điều họ cần (điều nhân vật nhận ra, nhớ, suy luận, quyết định, hay sức nặng cảm xúc của khoảnh khắc). Câu chỉ lặp lại điều người xem đã nhận mà không thêm gì: bỏ; câu không cho thông tin mới nhưng mang sức nặng cảm xúc của khoảnh khắc là câu có việc, không phải câu thừa. Không viết thoại nhãn đọc lại hồ sơ nhân vật.
- Hành động mô tả được thành hình ảnh; ở đối đầu, người xem tắt tiếng vẫn đoán được ai đang thắng, ai đang mất. Hình, hành động, thoại, giọng nội tâm, âm thanh, chữ trên màn hình và diễn xuất phối hợp; mỗi điều chọn kênh truyền tốt nhất cho **người xem lần đầu** (`WORKFLOW.md` §4). Cảnh có người để nói: ưu tiên để điều nhân vật nhận ra hay quyết định thành hành động và lời nói với người đó (nhân vật chủ động), giọng nội tâm thêm điều không thể nói ra. Không để một kênh nói trước khoản trả hay lời lật của cảnh sau. Ý nghĩa diễn xuất (muốn gì, che gì, vì sao đổi) ghi ở Performance Map cho người diễn; điều khán giả cần biết phải có trên trang. Ghi chú trong ngoặc (`low`, `quietly`…) dùng khi có ích, nhưng không thay cho ý nghĩa.
- Giọng các nhân vật chính phân biệt được khi che tên. Tiếng Anh Mỹ tự nhiên, nói được thành lời, có rút gọn.
- Giữ đúng `Facts to preserve`. Cần đổi một dữ kiện: đổi ở đó trước rồi sửa mọi tập đã viết. Vật, bằng chứng, tài sản chỉ ở đúng người và đúng nơi mà Facts và các tập trước đã để; đổi chủ thì việc đổi chủ xảy ra trên màn hình. Con số giữ đúng đơn vị đếm của Facts.
- Không thêm tình tiết lấp chỗ. Không rút ngắn cụm quyết định để đạt số tập. Nửa phút đầu Ep1 mang sức kéo mở phim thiết kế đã chọn, ở đúng sức nặng của nó; thiết lập, chữ thủ tục hay hạt giống cho tập sau không chiếm chỗ đó.

## Cơ chế đặc biệt (khi có `mechanics.md`)

- Hồ sơ là nguồn duy nhất của quy luật, hình dạng, biểu hiện và trạng thái. Mỗi lần cơ chế xuất hiện giữ đúng "Stable signature" của dạng đó và đúng trạng thái của bảng `State` sau tập trước; đổi trạng thái thì nguyên nhân xảy ra trên màn hình.
- Làm cho các lần khai thác `X#` của tập (cột `Cơ chế`) trả bằng cảnh: người xem thấy kỳ vọng được đặt, cách dùng, kết quả và cái nó đổi; lần sau khác lần trước như bản đồ ghi. Năng lực `hidden` không lộ sớm hơn tập đã định; gợi ý gieo được viết thành chi tiết thấy được. Không tự thêm giới hạn, chi phí hay điểm yếu ngoài hồ sơ; không thắng cụm quyết định bằng phần `open`.
- Trình bày: chữ hiện trên màn hình là dòng hành động `ON SCREEN: "…"`; giọng của cơ chế (nếu có) là dòng thoại `**<NAME>** (V.O.) "…"`.
- Đổi quy luật, năng lực hay lần khai thác so với hồ sơ: sửa `mechanics.md` (và cột `Cơ chế`) trước, ghi vào `Deviations` của tập, như mọi thay đổi thiết kế.

## Định dạng tập (để `tools/estimate_runtime.py` đọc đúng)

```
# EPISODE N — "TITLE"
Est. Runtime: ~X.X min
Characters: A, B, C
Deviations: none | <khác thiết kế ở đâu → đã sửa dòng nào của 02-episode-plan.md>

---

## Scene 1
**INT. PLACE — TIME**

Action lines in present tense, concrete, filmable.

**NAME** (parenthetical) "Dialogue."

> 🎣 End Hook: <một dòng tóm điều người xem chờ; chính điều đó phải xảy ra trong cảnh cuối>
```

Dòng thoại luôn có dạng `**NAME** (ghi chú) "lời"`; giọng nội tâm (người xem nghe, nhân vật khác không nghe) là `**NAME** (INNER V.O.) "lời"`. Chữ hiện trên màn hình: chữ dẫn truyện cho khán giả (mốc thời gian, nơi chốn) là dòng `AUDIENCE CAPTION: "…"`; chữ thuộc thế giới truyện hay của cơ chế (màn hình điện thoại, thông báo) là `ON SCREEN: "…"`. Dòng `FLASH — …` là nhãn cho người đọc: khi người xem không tự nhận ra được đâu là hồi tưởng hay mốc nào, cho họ một dấu hiệu thấy hoặc nghe được. Tập cuối thay dòng End Hook bằng `> END`. Không bắt buộc ghi góc máy; dùng khi nó mang thông tin cảm xúc.

## Performance Map (lượt chạy có Map)

Ngay sau khi viết xong mỗi tập, viết `performance/epNN.md` cho chính tập đó, đúng `workflow/PERFORMANCE_MAP.md`: mỗi cảnh hoặc một khối Map (khi cảnh thuộc một trong bảy trường hợp của spec §2) hoặc một mục `No map:`; beat theo spec (§3, §7), không phân tích từng câu; ý nghĩa, không biểu hiện. `Basis` chỉ trỏ tới điều đã có lúc viết: IDEA, hồ sơ, thiết kế (kể cả điều thiết kế đã định cho tương lai), tập này và các tập trước. Viết Map xong mà thấy một cảnh chỉ hiểu được nhờ Map: sửa cảnh. Thiết kế để mở một quyết định của nhân vật: quyết trong phạm vi được giao và ghi vào Map; chỉ dừng hỏi khi quyết định đổi thiết kế đã khóa, một twist, động cơ cốt lõi hay logic toàn phim.

Sau lô: `python -B -I tools/perfmap.py lint <run> --eps <đầu>-<cuối>` phải sạch (chế độ tự động: runner chạy và giao lại đúng các lỗi cấu trúc nếu có).

## Thời lượng sau mỗi lô

Chạy `python -B -I tools/estimate_runtime.py <các tập của lô>` rồi `python -B -I tools/gate.py runtime <run>` (ghi `runtime.md` và ghi đè dòng `Est. Runtime` bằng số đo). Thước đo là số lớn hơn của **lời nói ÷ 90** và **chữ biểu diễn (thoại + hành động + ghi chú) ÷ 200**: mô tả hành động dài cũng tốn thời lượng. Trần là mức trên của đích (hoặc mức chủ dự án đã chấp nhận), đúng con số QC bước 7 chấm. `runtime.md` có bảng **Ngân sách các tập còn lại** (tối thiểu và tối đa theo phút, chữ biểu diễn, lời nói cho từng tập; tính lại sau mỗi lô từ số đo thật): viết lô sau trong khoảng đó, có thể chuyển phút giữa các tập. Báo hụt hay xu hướng hụt: kiểm cụm quyết định có bị nén không (đủ lượt đối đầu, phản ứng, khoản trả); không thêm tình tiết lấp chỗ. Khi `runtime.md` báo vượt hay xu hướng vượt, viết gọn theo thứ tự cắt và các điều không cắt của thẻ 08 mục 4 (giải thích lặp lại, cầu nối, mô tả không mang khoản trả — kể cả mô tả lại điều người xem đã thấy); không bỏ lượt đối đầu, phản ứng, khoản trả, hay kênh duy nhất đưa tới người xem một điều họ cần để hiểu. Nếu vẫn không vừa mà không bỏ cụm IDEA bắt buộc, dừng và báo. Không sửa dòng `Est. Runtime` bằng tay.

## Phần thể loại

Đọc mục "Bước 5" trong `ADAPTER.md` của từng DNA được nạp. Chỉ dẫn thể loại theo từng tập là các đoạn DNA nguyên văn do `tools/dna.py bind` in ra (xem phần "Đọc cho mỗi lô").
