# Performance Map — ý nghĩa diễn xuất theo cảnh (v2.0-dev, 02/12/2026)

**Chỉ cho lượt chạy cũ** (trước 15/12/2026, có thư mục `performance/`). Phim mới không có Map riêng: ý nghĩa nằm trong cảnh của `final script.md` (thẻ 05, "Ghi chú ý nghĩa"). File này giữ lại để đọc, kiểm cổng và xuất lại các Map cũ.

Nguồn duy nhất về Performance Map. Thẻ bước 05, 07, 08, 09 và `GENERAL_QC.md` trỏ về đây; công cụ là `tools/perfmap.py`.

## 1. Để làm gì, và không làm gì

Kịch bản cho thấy **điều xảy ra**. Performance Map ghi **điều đó có nghĩa gì với nhân vật** ở những cảnh mà người diễn, người dựng hay người viết lô sau dễ hiểu sai: nhân vật muốn gì, che gì, câu thoại thực sự làm gì, chiến thuật đổi ở đâu, quyền lực đi về tay ai, trạng thái nào phải mang sang cảnh sau.

Map quyết định **ý nghĩa**, không quyết định **biểu hiện**. Không ghi: chuyển động lông mày, môi, mắt, hướng nhìn, góc nghiêng đầu, nhịp thở, cao độ, âm lượng, tốc độ từng câu, số giây, góc máy, cỡ cảnh, chuyển động máy, chuỗi vi biểu cảm, mô tả hình ảnh kiểu prompt video.

- Đúng: *Celeste plays cooperative to make Adrian admit on his own that he has no proof. Don't play: defensive — she has already won and lets him find that out.*
- Đúng: *Marcus says out loud, for the first time, what the eight years cost him, so she has to hear it in front of her mother. Don't play: composed — this is the moment he stops protecting her from it.*
- Sai: *Celeste raises one eyebrow, purses her lips, lowers her voice and looks right for two seconds.*

**Cường độ theo cả hai chiều.** Ở điểm trả và bước ngoặt, `Meaning` và `Don't play` giữ đúng cảm xúc mà tình huống, nhân vật và DNA đòi: không phủ định cảm xúc DNA hứa trao cho người xem (cấm hả hê, cấm vỡ òa, cấm kinh ngạc ở đúng khoản trả đó), và không đẩy cường độ lên khi tình huống và hồ sơ không có căn cứ (`GENERAL_QC.md` G6 "lệch cường độ"). Một chỉ dẫn DNA về phong thái nhân vật (bình thản, thoại ngắn, im lặng…) chỉ áp trong tình huống chính DNA ghi, không thành lý do cấm cảm xúc ở cảnh khác. Mỗi `Don't play` đúng ở cảnh của nó vẫn có thể cộng lại thành một nhân vật không bao giờ được bùng lên, mềm xuống hay vui: đọc lại các `Don't play` của cùng một nhân vật qua phim trước khi thêm cái mới. Map không mô tả sự kiện hay kết quả nhìn thấy: đó là việc của kịch bản.

**Kịch bản phải tự đủ nghĩa.** Map là dữ liệu bổ trợ. Hành động, tác nhân, thông tin hay quan hệ nhân quả mà khán giả cần để hiểu phim mà chưa có trên trang thì sửa **kịch bản**; ghi nó vào Map không làm cảnh đạt. "Trên trang" là điều người xem lần đầu thấy và nghe (`WORKFLOW.md` §4). `Meaning` chứa điều người xem cần biết ngay tại cảnh mà trang chưa cho, và không phải bí mật có chủ đích (§5 `HIDDEN FROM VIEWER`): sửa kịch bản. `Don't play` không được chặn tín hiệu duy nhất cho người xem thấy nhân vật vừa nhận ra hay quyết định. Ghi chú trong ngoặc của kịch bản (`low`, `quietly`…) vẫn được dùng khi có ích, nhưng không thay cho ý nghĩa.

## 2. Cảnh nào cần Map

Một cảnh có Map khi có ít nhất một trường hợp dưới đây (số dùng ở dòng `WHY`):

1. Nhân vật nói một đằng nhưng muốn một nẻo.
2. Mục tiêu hoặc cảm xúc thay đổi trong cảnh.
3. Quyền lực chuyển từ người này sang người khác.
4. Một sự thật bị hiểu sai, che giấu hoặc bị lợi dụng.
5. Phản ứng của nhân vật quyết định cách khán giả hiểu cảnh.
6. Nhân vật phải che giấu cảm xúc thật trước người khác.
7. Một quyết định trong cảnh ảnh hưởng đến cảnh sau.

Cảnh chuyển tiếp, thiết lập bối cảnh, hành động đơn giản: khai báo miễn ở dòng `No map:`. Nhiều cảnh ngắn liền nhau cùng một đơn vị kịch tính (cùng người, cùng mục tiêu, cảnh sau chỉ tiếp hành động của cảnh trước) có một khối Map ở cảnh mang thay đổi chính; các cảnh kia ghi `No map: ScN — covered by ScM`. Không bắt mọi cảnh có ý ngầm hay chuyển giao quyền lực; không bắt mọi nhân vật có mặt nạ, bí mật hay động cơ phức tạp.

## 3. File và định dạng

- Bước 5: `runs/<slug>/performance/epNN.md`, **một file cho mỗi tập**, viết ngay sau khi viết xong tập đó. Tiếng Anh Mỹ.
- Mỗi cảnh của tập (`## Scene N` trong `episodes/epNN.md`) có **đúng một** trong hai: một khối `## ScN — <slug>` hoặc một mục trong `No map:`.
- `<slug>` chép đúng dòng địa điểm của cảnh (bỏ dấu `**`), ví dụ `INT. SERVICE ELEVATOR — CONTINUOUS`.

```
# EPISODE 9 — PERFORMANCE MAP
No map: Sc1 — setup; Sc4 — transition

## Sc3 — INT. SERVICE ELEVATOR — CONTINUOUS
WHY: 1, 4, 6
BEATS:
1. Alexander ← her tablet speech
   Meaning: gives her one clean chance to confess, so he won't have to use her as evidence. HIDDEN FROM VIEWER: he has known since Day 6.
   Basis: [design: C3 t5] [char: Alexander/With Lily]
   Don't play: suspicion or a trap — the viewer must not read that he knows.
2. Lily ← his direct question
   Meaning: lies to protect the shop money; the lie costs her because she now likes him.
   Basis: [char: Lily/Fears] [script: "Her hand, at her side, is shaking."]
EXIT:
- Lily ↔ Alexander: he knows about the deal; she doesn't know he knows.
```

`No map: none` khi mọi cảnh đều có Map.

| Trường | Bắt buộc | Nội dung |
|---|---|---|
| `WHY` | có | Các số 1–7 ở §2 |
| `POWER` | khi đổi | `<ai kiểm soát đầu cảnh> → <ai kiểm soát cuối cảnh>`, trong một quan hệ cụ thể, chỉ khi quyền lực, vị thế hay kiểm soát trong quan hệ đó **thực sự đổi** trong cảnh; không đổi thì bỏ dòng. Không biến mọi tương tác thành cuộc đấu quyền lực. `POWER` đầu cảnh khớp với điều trang và `EXIT` gần nhất của cùng quan hệ cho thấy |
| `ENTRY` | khi cần | Chỉ khi trạng thái vào cảnh khác trạng thái đã mang ra từ trước mà trang không cho thấy vì sao (ví dụ khoảng thời gian đã qua): ghi trạng thái và nguyên nhân |
| `BEATS` | có | `N. <nhân vật> ← <tác nhân trên trang>` (tác nhân trỏ ngắn vài chữ, không chép câu thoại) rồi `Meaning:`, `Basis:`, `Don't play:` (chỉ khi có nguy cơ diễn sai đáng kể) |
| `EXIT` | khi cần | Chỉ khi có trạng thái phải mang sang mà trang chưa cho thấy rõ. Mỗi dòng `- <Nhân vật>: …` hoặc `- <A> ↔ <B>: …`. Chỉ trạng thái **cần duy trì** sang cảnh sau: tâm lý có ý nghĩa, quan hệ, mục tiêu hay quyết định đang giữ, quyền lực trong quan hệ, điều nhân vật đã biết. Không tóm tắt lại cảnh, không nhắc lại `Meaning`, không chép trạng thái đồ vật hay cơ chế mà trang và bảng `State` của `mechanics.md` đã giữ (trừ khi đó là điều nhân vật biết hay che mà lần sau cần). **Không bao giờ gán cho nhân vật điều họ chưa biết** tại cuối cảnh đó (chỉ điều trang đã cho họ biết) |

Không có trường mục đích cảnh: chức năng cảnh đã có trên trang và trong bảng tập; ý nào người diễn cần thì đưa vào `Meaning` của beat đầu. Không phân tích từng câu thoại. Không chép lại hồ sơ nhân vật: trỏ tới nó bằng `Basis`. `Basis` ở lại trong `performance/` để người kiểm chống động cơ tự bịa; file xuất (bước 9) không mang `Basis` và không có phụ lục nguồn.

## 4. Căn cứ (`Basis`) — chỉ dùng điều đã có khi viết

| Nhãn | Nghĩa | Công cụ kiểm |
|---|---|---|
| `[IDEA]` hoặc `[IDEA: "trích"]` | Dữ kiện có nguồn, đã khóa trong IDEA | đoạn trích phải có trong `input.md` |
| `[char: <Tên>/<Trường>]` | Một trường của hồ sơ nhân vật (`characters.md`), ví dụ `[char: Lily/Fears]` | tên và trường phải tìm thấy |
| `[design: C3 t5]` hoặc `[design: "trích"]` | Một lượt của chuỗi lượt, hoặc một đoạn trích từ `01-story-design.md` / `02-episode-plan.md` (kể cả điều thiết kế đã định cho tương lai) | lượt hoặc đoạn trích phải có |
| `[mech: M1.K2]` | Một mục của hồ sơ cơ chế đặc biệt `mechanics.md` (`M#`, `M#.K#`, `M#.S#`, `X#`) | mã phải có trong `mechanics.md` |
| `[script: "trích"]` | Câu thoại / hành động của tập này | đoạn trích phải có trong tập này |
| `[script EpN: "trích"]` | Của một tập **đã viết trước** | N ≤ tập của Map, đoạn trích phải có trong tập N |
| `[creative]` | Chi tiết sáng tạo hợp lệ trong phạm vi được giao, phù hợp thiết kế | — |
| `[inferred]` | Suy luận cần người kiểm đối chiếu | — |
| `[OWNER?]` | Dữ kiện quan trọng chưa được xác định, cần chủ dự án | — |

Luật thời điểm: Map của tập N chỉ được dựa vào IDEA, hồ sơ, thiết kế (kể cả điều thiết kế đã định cho tương lai), tập N và các tập trước nó, và sáng tạo/suy luận trong phạm vi được giao. Không viện dẫn tập hay câu chưa tồn tại (`[script Ep13: …]` trong Map Ep9 là lỗi).

`Basis` phải thực sự đỡ `Meaning`, không chỉ có mặt cho đủ ô. Một chi tiết sáng tạo hợp lý (`[creative]`) không phải lỗi chỉ vì IDEA không ghi sẵn. Beat chỉ dựa vào `[inferred]` / `[creative]` thì người kiểm xét nó có mâu thuẫn hồ sơ, thiết kế hay cảnh không.

`[OWNER?]` chỉ dùng cho điều ảnh hưởng đáng kể tới câu chuyện (thiết kế đã khóa, twist, động cơ cốt lõi, logic toàn phim). Chi tiết sáng tạo thông thường thì người viết tự quyết.

## 5. Sự thật bị giấu

Map ghi sự thật của nhân vật nếu đã xác định, kể cả khi kịch bản giấu nó khỏi người xem; đánh dấu `HIDDEN FROM VIEWER` ở đúng chỗ, để người diễn biết điều nhân vật biết mà khán giả chưa được biết. Khi thiết kế để mở một quyết định của nhân vật, người viết quyết trong phạm vi sáng tạo được giao và ghi vào Map. Chỉ hỏi chủ dự án (`STOP-REQUEST.md`) khi quyết định đó đổi thiết kế đã khóa, một twist, động cơ cốt lõi hay logic toàn phim.

## 6. Liên tục (continuity)

Mỗi dòng `EXIT` là một trạng thái của **một nhân vật** hoặc **một quan hệ** cần mang tiếp. Đối chiếu nó với lần xuất hiện tiếp theo của chính nhân vật / quan hệ đó, **kể cả ở cảnh không có Map**:

- Trạng thái được giữ, hoặc
- Thay đổi có nguyên nhân thấy được (sự kiện trên trang, thông tin mới, khoảng chuyển hợp lý), hoặc
- Cảnh sau có `ENTRY` ghi trạng thái mới và nguyên nhân.

Không so máy móc `POWER` cuối cảnh trước với `POWER` đầu cảnh sau khi khác nhân vật, quan hệ hay tình huống. `tools/perfmap.py report` in bảng đối chiếu theo từng nhân vật / quan hệ để người kiểm đọc; công cụ không phán.

## 7. Độ dài (ngưỡng mềm)

Thông thường 1–4 beat và khoảng ≤120 từ nội dung mỗi cảnh có Map (không tính dòng `Basis`); toàn phim khoảng ≤35% số từ trong các tập. Đây là ngưỡng cảnh báo cho người kiểm, không phải giới hạn cứng: cảnh cao trào được vượt nếu thông tin thực sự cần. Tỷ lệ toàn phim chỉ là chỉ báo: phim nhiều cảnh ngắn có tỷ lệ cao dù từng khối gọn; khi đó xét từng khối (mỗi beat có thêm điều trang chưa nói không) và gộp cảnh ngắn cùng đơn vị (§2).

Cách giữ ngắn (thử nghiệm 02/12/2026: Map tự sinh dài gấp đôi khi không có các luật này):
- Một beat cho mỗi lần một nhân vật đổi chiến thuật hoặc thái độ với người khác mà trang không tự nói rõ ý nghĩa, kể cả người gây áp lực, người đứng về phe họ và một nhóm (như Guests). **Không tạo beat cho một thông tin khi cả ba điều sau đúng:** ý nghĩa của hành động đã rõ trên trang; không có nguy cơ diễn sai đáng kể; không có trạng thái quan trọng cần truyền tiếp. Cảnh mà mọi thông tin đều như vậy thì miễn (`No map:`).
- `Meaning` một hai câu ngắn. `EXIT` chỉ những trạng thái thật sự phải mang sang mà trang chưa cho thấy, mỗi dòng một mệnh đề.
- `Don't play` chỉ khi có một cách diễn sai cụ thể, có khả năng xảy ra; không dùng để nói lại `Meaning` dưới dạng phủ định, và không phủ định cảm xúc DNA hứa ở điểm trả (§1).
- Viết xong một cảnh, đếm lại; quá ~120 từ nội dung thì cắt beat yếu nhất trước, rồi mới giữ phần vượt nếu thật sự cần.

## 8. Ai làm gì

| Bước | Việc với Map |
|---|---|
| 0 | `run.json` có `"performance_map": 1` (runner tự ghi; phiên tương tác ghi tay cùng `"started"`). Lượt chạy cũ không có dòng này và không có `performance/` thì không áp |
| 1 | Hồ sơ nhân vật có nhãn nguồn và các trường phản ứng (thẻ 01); Map trỏ vào đó |
| 5 | Viết `performance/epNN.md` ngay sau mỗi tập. Trước khi viết một lô, đọc Map của các tập trước có cùng nhân vật / quan hệ (ưu tiên `EXIT` gần nhất của họ), không cần đọc lại mọi thứ. Sau lô: `python -B -I tools/perfmap.py lint <run> --eps a-b` phải sạch |
| 6 | `gate.py freeze` chép `performance/` vào `draft-1/performance/` |
| 7 | Người kiểm đọc tập trước, chấm, rồi mới đọc Map (như đọc nhãn tự khai): chỉ thêm hoặc nâng phát hiện. Viết `## Đối chiếu Performance Map` (`GENERAL_QC.md` §1c) |
| 8 | Sửa tập thì sửa Map của cảnh đó; chỗ sửa làm đổi ý nghĩa một cảnh trước thì sửa Map cảnh đó và ghi vào FIX-LOG. `perfmap.py report` liệt kê Map trỏ vào tập đã đổi |
| 9 | `gate.py assemble` xuất `export/<Title>-Performance-Map.md` (toàn phim, không dòng `Basis`, không phụ lục). `final script.md` không chứa Map |
| "Viết lại tập N" | Viết lại cả `performance/epNN.md`, chạy `lint`, rồi QC lại các tập chịu ảnh hưởng như mọi chỗ sửa |

## 9. Kiểm máy và kiểm người

`tools/perfmap.py lint` **chặn cổng kịch bản** (qua `gate.py check --gate script`) ở lượt chạy mới khi có lỗi cấu trúc chắc chắn: thiếu `performance/` hay thiếu file của một tập; cảnh không có Map cũng không được miễn; cảnh không tồn tại; slug sai; Map trùng cảnh; cảnh vừa có Map vừa được miễn; thiếu trường bắt buộc; `WHY` ngoài 1–7; beat thiếu tác nhân hoặc `Basis`; `Basis` không truy được hoặc trỏ tới tập chưa viết. Sửa Map sau khi báo cáo đã niêm phong thì cổng chờ người kiểm như mọi file khác.

Mọi điều cần phán đoán (động cơ không hợp lý, phản ứng trái hồ sơ, Meaning chung chung, Basis không đỡ Meaning, liên tục tâm lý, từ ngữ có thể lấn sang biểu hiện, độ dài) là việc của người kiểm ở bước 7. `tools/perfmap.py report` chỉ đưa gợi ý; đúng schema không có nghĩa là đạt.

## 10. Bắt đầu một phim mới

1. Chạy như cũ (`CLAUDE.md`). Runner ghi `"performance_map": 1`; phiên tương tác thì ghi tay ở bước 0.
2. Bước 1: hồ sơ nhân vật có nhãn nguồn và các trường ở thẻ 01.
3. Bước 5: mỗi tập một file Map; `lint` sạch sau mỗi lô.
4. Bước 7: báo cáo có `## Đối chiếu Performance Map`.
5. Bước 9: bàn giao `final script.md` cùng `export/<Title>-Performance-Map.md`.
