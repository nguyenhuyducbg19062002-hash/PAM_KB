# Audit giai đoạn 1 — Ý nghĩa diễn xuất bị mất ở đâu trong pipeline (02/12/2026)

Phạm vi: chỉ repo `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`. Giai đoạn 1 không sửa code, thẻ bước, chuẩn QC, `genres/`, fixture hay output. File này là tài liệu mới duy nhất.

**Thuật ngữ.** Trong repo này "DNA" là **DNA thể loại** (`genres/<MÃ>/`, khóa bằng mã băm, không được sửa). Cái yêu cầu gọi là "Character DNA" tương ứng với **`characters.md`** của từng lượt chạy. Báo cáo dùng "hồ sơ nhân vật" để không lẫn hai thứ.

**Mẫu dùng để truy vết:** `runs/r032-hired-bride` (lượt chạy đầy đủ mới nhất, 25 tập, 74 cảnh, ~8.960 từ trong tập), đối chiếu thêm `r031`, `r030b` và các `qc/script-qc.md` cũ.

**Baseline test (chỉ chạy, không sửa):** `python -B -I -m unittest discover -s tests` → 121 test, **OK** khi console UTF-8 (`PYTHONUTF8=1`). Với console cp1252 mặc định: 7 ERROR trong `R023RunnerFlow`, đều là `UnicodeEncodeError` — lỗi môi trường đã biết, không liên quan nội dung.

---

## 1. Sơ đồ pipeline hiện tại (đường đi của dữ liệu nhân vật)

```
IDEA (input.md) ── tính cách thô: "Lily… không hoàn toàn ngây thơ"; "Alexander… quen dùng người khác như quân cờ"
   │
0 00-intake.md ── lời hứa, phần khóa / để mở (không có dữ liệu nhân vật riêng)
   │
1 01-story-design.md ─┬─ §2 Nhân vật và quan hệ (tóm)
   │                  ├─ §5 Chuỗi lượt: | t | Who does what | Change |   ← quyền lực ở cấp CỤM, đôi khi ghi trạng thái biết
   │                  └─ §6 Phân bố thông tin: ai biết gì, lúc nào       ← dữ liệu "nhân vật đang biết" CÓ ở đây
   │  characters.md ── Wants / Fears / Draws strength / With X / Under pressure / When blocked /
   │                   When loses position / Price / Voice                ← dữ liệu phản ứng CÓ, khá giàu
   │
2 02-episode-plan.md ── 1 câu/ô: Mở bằng | Thay đổi chính | Kết bằng (móc cho NGƯỜI XEM) | DNA (mục)
   │                     ← NÚT THẮT 1: nén thành sự kiện cốt truyện; không có ý đồ, ý ngầm, trạng thái nhân vật
3–4 kiểm/sửa thiết kế (không có tiêu chí về ý nghĩa phản ứng theo cảnh)
   │
5 episodes/epNN.md ── lô ≤5 tập, MỖI LÔ LÀ PHIÊN MỚI (chế độ tự động)
   │   định dạng: hành động + **NAME** (ghi chú) "thoại"
   │   ← NÚT THẮT 2: ý đồ của người viết sống trong ngữ cảnh phiên rồi mất; kênh duy nhất ghi được là
   │     ghi chú trong ngoặc (biểu hiện: low, quiet, lightly, unbothered)
6 draft-1/ (đóng băng) · runtime.md
7 qc/script-qc.md ── G2 (giọng phân biệt khi che tên), G6 (nguy cơ phẳng), G8 (liên tục: vật, số, ai biết gì)
   │   ← NÚT THẮT 3: không có phép kiểm ý đồ/ý ngầm/tác nhân/trạng thái thoát; §0.5 cấm kết luận về diễn xuất
   │     trước video → nhịp không lời bị đẩy sang video (r032 R12)
8 sửa tập (không có dữ liệu ý nghĩa để giữ nhất quán)
9 tools/gate.py assemble → final script.md = script-header.md + episodes/*.md
      ← NÚT THẮT 4: §5–§6 thiết kế và characters.md KHÔNG đi ra đầu ra; sản xuất chỉ nhận chữ trên trang
```

Các bước tạo từng loại dữ liệu:

| Loại | Bước / file | Ghi chú |
|---|---|---|
| Hồ sơ nhân vật | 1 · `characters.md` (thẻ `workflow/stages/01-design.md:32`) | Có phản ứng dưới áp lực / khi bị cản / khi mất thế; **không** có mặt nạ, điều che giấu, khác người khác ra sao, nguồn gốc dữ liệu |
| Outline | 1 · `01-story-design.md` §4 cụm | |
| Scene plan | **không có tầng riêng**; §5 chuỗi lượt là cấp cụm, 02 là cấp tập | Cảnh chỉ xuất hiện lần đầu ở bước 5 |
| Beat | 1 · §5 cột `Change`; 2 · cột `Thay đổi chính` | Beat cốt truyện, không phải beat diễn xuất |
| Thoại, hành động | 5 · `episodes/epNN.md` | |
| Continuity | 1 · §9 Facts + §6 thông tin; 7 · G8 | Chỉ vật, số, ngày, ai biết gì; không có trạng thái cảm xúc/quan hệ/quyền lực qua ranh giới cảnh |
| Final script | 9 · `gate.py cmd_assemble` (`tools/gate.py:1258`) | Ghép header + tập, không gì khác |
| QC | 3, 7 · `GENERAL_QC.md` G1–G8 + lớp 2 của DNA | |

## 2. Điểm mất dữ liệu diễn xuất

| Dữ liệu | Có ở đâu | Mất ở đâu | Bằng chứng |
|---|---|---|---|
| Mục tiêu trong cảnh | Hồ sơ có mục tiêu **dài hạn**; §5 có "ai làm gì" | Không tầng nào hạ mục tiêu dài hạn xuống thành mục tiêu **của cảnh**. 02 cấm ghi phản ứng (`02-episode-plan.md:25` "Không ghi độ dài hay độ ít của lời nói, phản ứng") | Ep9 sc3: Alexander hỏi "Has my mother offered you anything?" — muốn gì khi hỏi? Không file nào ghi |
| Tác nhân phản ứng | Thường thấy trong hành động (tốt) | Khi tác nhân nằm ở cảnh/tập/lô trước, không gì nối lại | Ep23 Sophia đứng dậy vì câu "thank me for the ring" ở **cuối Ep22**; ổn vì liền tập, nhưng không gì kiểm |
| Ý ngầm | Chỉ trong đầu người viết | Bước 5: không có chỗ ghi; G6 + `05-write.md:14` đẩy nội tâm ra khỏi trang (đúng cho kịch bản) mà không có chỗ thay thế | Ep13 "I wanted you to say yes." — "yes" là thú nhận hay nhận lời mẹ anh? Người viết Ep13 (lô 11–15, phiên mới) phải tự dựng lại ý của Ep9 (lô 6–10) |
| Mặt nạ công khai | Hồ sơ ghi rải rác ("maternal on camera, owner in private") | Không có trường riêng; không truyền xuống cảnh | Ep5 "It's a job." — nói thật, tự dối, hay che để Margaret khỏi có đòn bẩy? Không ghi |
| Chuyển biến cảm xúc | §5 ghi điểm gãy ("Breaking point shown, not explained") | Tập ghi biểu hiện (khóc, run tay), không ghi nghĩa của trạng thái mới | Ep5 sc3 "Bring the paper." — đầu hàng trong xấu hổ hay đã tính đường lùi? Ep6 đọc to điều khoản: thận trọng hay âm mưu? Cách diễn quyết định Twist 1 có còn sức nặng ở Ep21 ("It's true.") |
| Chuyển giao quyền lực | §5 cột `Change` (cấp cụm); tập thể hiện tốt khi có con số (tally 64–36 → 49–51) | Quyền lực **quan hệ** (ai đang nắm ai trong cảnh hai người) không được ghi | Ep14 sc1: Lily giữ nhẫn, "Both of them" — ai nắm thế cuối cảnh? Kịch bản cho "He has nothing", nhưng không ghi Lily đã quyết hay chưa |
| Trạng thái cuối cảnh | 02 `Kết bằng` = móc cho người xem | Không có trạng thái thoát của **nhân vật**; không ai đối chiếu với đầu cảnh sau | Ep14 → Ep15: Lily "lạnh, đeo nhẫn như đồng phục" (hồ sơ) — chỉ hồ sơ biết, không cảnh nào ghi lúc bắt đầu |
| Ai biết gì (đã có) | §6 thiết kế; C3 t5 "he already knows (viewer doesn't)" (`01-story-design.md:140`) | **Không ra khỏi thiết kế**: `assemble` chỉ ghép tập | Sản xuất đọc Ep9 không biết Alexander đã biết từ Day 6 |

## 3. Nguyên nhân gốc (chứng minh bằng đường đi dữ liệu)

1. **Không có tầng cảnh giữa thiết kế và tập.** Thiết kế ghi theo cụm, 02 ghi theo tập (một câu/ô, cấm mô tả phản ứng), bước 5 đi thẳng ra hành động + thoại. Ý đồ cấp cảnh chỉ được quyết trong đầu người viết ở bước 5 và **không có file nào để ghi nó**.
2. **Ý đồ chết theo phiên.** Chế độ tự động gọi mỗi lô là một phiên mới (`tools/run.py` `s5_write`). Luật "file là nguồn sự thật" (WORKFLOW §4) đúng, nhưng file không chứa ý đồ → lô sau đọc lại chữ và **đoán** ý lô trước. Ep9 (lô 2) → Ep13 (lô 3) là ví dụ.
3. **Kênh ghi chú duy nhất là kênh biểu hiện.** r032: 45/370 dòng thoại có ghi chú; ngoài V.O. và vị trí, đa số là biểu hiện giọng/thái độ: `low`, `quiet`, `quietly`, `lightly`, `unbothered`, `amused`, `low, vicious`. Không dòng nào ghi nghĩa. Pipeline đang vô tình khuyến khích đúng loại chỉ dẫn mà yêu cầu cấm.
4. **Các luật chống nội tâm đúng nhưng thiếu chỗ thay thế.** `05-write.md:14`, G6 "phép bỏ văn giải thích", DNA `8.1` (cấm độc thoại nội tâm của phản diện) giữ kịch bản sạch — nên ý nghĩa bị **bỏ** chứ không được **chuyển chỗ**.
5. **QC không có phép kiểm cho ý nghĩa phản ứng.** G2 chỉ hỏi "giọng phân biệt khi che tên" (r010, r031… đều chấm đạt), G6 hỏi nguy cơ phẳng, G8 lần theo vật/số/ai biết gì. Không kiểm: cảm xúc đổi có tác nhân không, phản ứng có khác nhau theo hồ sơ không, ý ngầm, trạng thái qua ranh giới cảnh. `GENERAL_QC.md:31` ("Chưa có video thì không kết luận về diễn xuất") khiến người kiểm đẩy luôn **nghĩa** của nhịp không lời sang video (r032 R12: "độ đọc được của diễn xuất… chỉ đo trên video"), dù nghĩa là việc của văn bản.
6. **Đầu ra cắt mất dữ liệu đã có.** `cmd_assemble` chỉ ghép tập. §6 "ai biết gì", hồ sơ nhân vật, ghi chú như "he already knows (viewer doesn't)" không đến tay sản xuất.
7. **Phản ứng giống nhau một phần do thiết kế thể loại.** DNA `3.3` (`BATCONG_QUABAO_DNA_V1.2.md:160`) quy định người hùa phản ứng theo **nhóm**: chêm lời, chặn, "lập tức quay xe". Đó là luật bắt buộc, không phải lỗi; nhưng hồ sơ không có trường "khác những người cùng nhóm thế nào", nên phần khác nhau (động cơ quay xe) chỉ còn một câu thoại mỗi người (Ep23: Kane, Graham, Vivian, Ryan quay xe trong ~8 dòng).

Không phải nguyên nhân: thiếu hành động hay thoại. r032 có hành động quan sát được tốt và người kiểm ghi "Đủ dữ liệu chuyển sang storyboard". Vấn đề là **nghĩa** của hành động, không phải sự có mặt của nó.

## 4. Những phần có thể tái sử dụng

| Có sẵn | Dùng cho Performance Map như thế nào |
|---|---|
| `characters.md` các trường Wants / Fears / Under pressure / When blocked / When loses position | Nguồn **căn cứ** của từng beat (trích tên trường, không chép lại) |
| §5 chuỗi lượt, cột `Change` | Mầm của dòng POWER ở cảnh mang lượt đó |
| §6 phân bố thông tin, §9 Facts | Trạng thái "biết gì" — trỏ tới, không chép |
| Luật "đọc nội dung trước nhãn" (thẻ 03/07) | Người kiểm đọc Map **sau** tập, như đọc nhãn tự khai: chỉ thêm/nâng phát hiện |
| Bảng phát hiện, trạng thái, khối Gate, `## Keep` (`STATUS_AND_GATES.md`) | Phát hiện về Map dùng đúng mã R#, không bảng mới |
| `gate.py` theo dõi file đổi sau niêm phong, `freeze`, `assemble` | Thêm thư mục `performance/` vào họ "script"; đóng băng cùng `draft-1/`; xuất thành file riêng |
| Dòng `Deviations` của tập | Mẫu cho dòng `No map:` (khai báo cảnh cố ý bỏ trống) |
| `estimate_runtime.py` chỉ đọc file tập | Map nằm ngoài `episodes/` → thời lượng không đổi, không cần sửa |
| `dna.py lint-shared` | Chặn thuật ngữ thể loại lọt vào spec dùng chung mới |

## 5. Những phần thực sự còn thiếu

1. Một file ý nghĩa diễn xuất **thưa** theo cảnh, viết ngay lúc viết tập (chưa có gì tương đương — đã kiểm §5, §6, 02, ghi chú trong ngoặc, `Deviations`).
2. Ba trường trong hồ sơ: **mặt nạ / điều che giấu**, **khác người gần nhất ở đâu**, và **nhãn nguồn** (`[IDEA]` / `[inferred]` / `[OWNER?]`). Hồ sơ r032 trộn dữ kiện IDEA với dữ kiện người viết tự nghĩ ra (ví dụ nỗi sợ "being refused" của Margaret) mà không đánh dấu.
3. Phép kiểm QC cho: tác nhân của thay đổi cảm xúc, phản ứng trái hồ sơ, các nhân vật phản ứng giống nhau, ý ngầm không được ghi, beat không căn cứ, cảnh quan trọng thiếu trạng thái thoát, Map dài/phân tích từng câu, Map lấn sang biểu hiện/quay phim.
4. Phép kiểm liên tục **trạng thái** (cảm xúc, quan hệ, quyền lực, mục tiêu) qua ranh giới cảnh và ranh giới lô.
5. Công cụ kiểm phần cơ học của Map (cấu trúc, độ dài, từ cấm, cảnh tồn tại, thoát→vào) — phần nghĩa vẫn do người kiểm.
6. Xuất Map thành file riêng kèm kịch bản.

## 6. Schema Performance Map đề xuất (tối thiểu)

Vị trí: `runs/<slug>/performance/epNN.md`, một file mỗi tập, **ngoài** `episodes/`. Tiếng Anh Mỹ như mọi sản phẩm kịch bản. Tập không có cảnh nào cần Map vẫn có file một dòng (`No map: all`) để phân biệt "cố ý trống" với "quên".

```
# EPISODE N — PERFORMANCE MAP
No map: Sc1, Sc4 (setup / transition)

## Sc3 — <SLUG>
WHY: <1–7, các trường hợp trong yêu cầu>          ← lý do cảnh cần Map; thiếu thì cảnh không được có Map
PURPOSE: <một câu: điều cảnh phải làm được về kịch tính>
POWER: <ai kiểm soát đầu cảnh> → <ai kiểm soát cuối cảnh>
ENTRY: <chỉ ghi khi khác EXIT của cảnh có Map trước đó, kèm nguyên nhân>   ← tùy chọn
BEATS:
1. <Nhân vật> ← <tác nhân trên trang: câu/hành động/thông tin>
   Meaning: <muốn gì / che gì / chiến thuật đổi ra sao>
   Basis: <[script: trích ≤8 từ] | [char:<Tên>/<trường>] | [design:§6] | [IDEA] | [inferred] | [OWNER?]>
   Don't play: <chỉ khi có nguy cơ diễn sai đáng kể>
(1–4 beat)
EXIT: <trạng thái tâm lý / quan hệ / quyền lực / điều đã biết, mang sang cảnh sau>
```

Luật của schema:
- Tối đa 4 beat, khoảng ≤120 từ mỗi cảnh. Không beat cho từng câu thoại.
- `Meaning` và `Don't play` chỉ nói nghĩa và chiến thuật. Cấm: lông mày, môi, mắt, nhìn sang, nghiêng đầu, hơi thở, cao độ, âm lượng, tốc độ, số giây, góc máy, cỡ cảnh, chuyển động máy, vi biểu cảm.
- Mỗi beat có ít nhất một `Basis`. Beat chỉ có `[inferred]` mà không có `[script]` là phát hiện (Map đang bịa).
- Không chép hồ sơ: trỏ tên trường (`[char:Lily/Fears]`), không dán nội dung.
- Khi kịch bản cố ý giấu điều gì khỏi người xem, Map vẫn ghi sự thật của nhân vật, đánh dấu `HIDDEN FROM VIEWER` (cần chủ dự án duyệt, xem §10).

## 7. Cảnh mẫu (rút gọn) — r032 Ep9 Sc3, thang máy phục vụ

Kịch bản (giữ nguyên, không đổi chữ nào):
> **ALEXANDER** (lightly) "Has my mother offered you anything?" / **LILY** "No." / He holds her look one beat too long. / **ALEXANDER** "Okay." / … Her hand, at her side, is shaking.

Map:
```
## Sc3 — SERVICE ELEVATOR
WHY: 1, 4, 6
PURPOSE: Alexander gives Lily one clean chance to confess; she refuses it, and the lie becomes knowingly hers.
POWER: Alexander (knows, asks) → Alexander (still knows; now holds her lie too)
BEATS:
1. Alexander ← her tablet speech; the 412 jobs he just named
   Meaning: wants her to say yes so he won't have to use her as evidence. HIDDEN FROM VIEWER: he has known since Day 6.
   Basis: [design:§6 "he already knows"] [char:Alexander/With Lily] [script: "I wanted you to say yes" Ep13]
   Don't play: suspicion or a trap — the viewer must not read that he knows.
2. Lily ← the direct question, right after the guilt of the locker row
   Meaning: lies to protect the shop money; the lie costs her because she now likes him.
   Basis: [char:Lily/Fears] [script: "Her hand… is shaking"]
EXIT: Lily has lied to his face once, by choice. Alexander lets it run (Sc5). Knowledge unchanged: he knows; she doesn't know he knows.
```

~110 từ cho một cảnh ~45 từ. Cái Map trả lại cho sản xuất: diễn viên Alexander biết không được diễn nghi ngờ (lộ Twist 2) và không diễn trung tính (Ep13 "since day six" thành gượng); người viết lô sau biết "say yes" nghĩa là thú nhận.

### Ba cảnh xung đột đã phân tích

| Cảnh | Dữ liệu đã có | Dữ liệu bị mất | Công đoạn sau phải đoán |
|---|---|---|---|
| **A. Ep9 Sc3** (che giấu, ý ngầm hai phía) | §5 C3 t5/t7 "he already knows", "Clue for Twist 2"; §6; hồ sơ Alexander "After Day 6 he knows and says nothing" | Mục tiêu của câu hỏi; luật "không để lộ"; nghĩa của lời nói dối của Lily. Hai lô viết khác nhau (Ep9 lô 6–10, Ep13 lô 11–15) | Alexander diễn nghi ngờ, đau, hay trung tính; "say yes" ở Ep13 nghĩa là gì |
| **B. Ep5 Sc1→Sc3** (đối đầu → gãy, nối cảm xúc qua 3 cảnh) | §5 C2 t3–t5 (từ chối → nâng cược → gãy); hồ sơ Lily "When she breaks (Ep5)…"; tác nhân gãy có trên trang (y tá, tấm biển của Anna) — **phần này tốt** | "It's a job." là mặt nạ hay thật; "Bring the paper." là đầu hàng trong xấu hổ hay đã tính toán; trạng thái mang sang Ep6 | Nếu Ep6 diễn thành âm mưu, Twist 1 ("lời cáo buộc là sự thật") và "It's true." ở Ep21 mất sức nặng — IDEA phụ thuộc vào điểm này |
| **C. Ep23 Sc1–2** (chuyển quyền lực, nhiều người phản ứng) | §5 C9 t7–t8 rất chi tiết; hồ sơ có "When the pillar breaks" cho Kane, Graham, Vivian, Ryan và "When she turns" cho Sophia; quyền lực bằng con số rất rõ | Sophia đứng dậy vì mình hay vì Lily (hồ sơ: "Afterward: no friendship"); Margaret ba lần níu giữ — còn tin mình thắng hay đã biết thua; bốn người quay xe khác động cơ ra sao | Diễn Sophia ấm với Lily (mâu thuẫn Ep25); diễn bốn người quay xe cùng một kiểu hoảng loạn (đúng luật nhóm DNA `3.3` nhưng phẳng) |

Thêm một trường hợp chính thiết kế để mở: **Ep14 "Both of them."** — §5 C5 t4 ghi "Neither he nor the viewer knows what that means" (`01-story-design.md:162`). Không ai quyết Lily lúc này đã chọn hay chưa, nên diễn viên không có câu trả lời (xem §10, quyết định 4).

## Phụ lục A — Vị trí sinh Performance Map (đề xuất)

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| Bước 1–2 (thiết kế/chia tập) | Có sớm | Chưa có cảnh; trái "quyết định đúng lúc" (WORKFLOW §4); khóa trước điều bước viết mới biết | Không |
| **Bước 5, cùng người viết, ngay sau mỗi tập** | Ý đồ còn nguyên trong phiên; lô sau đọc Map lô trước (giải nguyên nhân 2); không tạo bước mới | Người viết tự khai → cần người kiểm đối chiếu | **Đề xuất** |
| Một lượt riêng sau `draft-1` (agent khác) | Độc lập | Dựng ý đồ sau khi viết = đúng rủi ro "AI tự bịa tâm lý"; thêm một lượt đọc toàn phim | Không làm người sinh; vai độc lập đã có ở bước 7 |

Dòng chảy đề xuất: bước 5 ghi `performance/epNN.md` → bước 6 đóng băng vào `draft-1/performance/` → bước 7 người kiểm đọc tập **trước**, chấm, rồi mới đọc Map (như nhãn tự khai; chỉ thêm/nâng) → bước 8 sửa tập và Map cùng lúc → bước 9 xuất `export/<Title>-Performance-Map.md` cạnh kịch bản; `final script.md` **không đổi**.

## Phụ lục B — Ước tính dữ liệu tăng thêm

- Số cảnh có ≥2 người nói: r032 53/74, r031 39/63, r030b 46/63. Ước tính cảnh đạt ít nhất một trong 7 trường hợp: **25–35 cảnh/phim** (khoảng 40–50% tổng cảnh).
- ~70–120 từ mỗi cảnh có Map → **~2.000–3.500 từ/phim**, tức **+25–40%** so với chữ trong tập (~8.900 từ), nằm trong **file riêng**.
- `final script.md`: **+0 từ**. Thời lượng ước tính: không đổi (`estimate_runtime.py` chỉ đọc tập).
- `characters.md`: +3 dòng mỗi nhân vật chính (~+15–20%).
- Chi phí: người viết thêm ~25–40% token đầu ra ở bước 5; người kiểm bước 7 đọc thêm một tập file ngắn.
- Đề xuất trần cảnh báo: Map toàn phim ≤ ~35% số từ trong tập.

## Phụ lục C — Rủi ro

| Rủi ro | Cách chặn |
|---|---|
| Kịch bản bị dài | Map ở file riêng; `final script.md` không nhận gì; công cụ so độ dài tập trước/sau |
| Lặp hồ sơ nhân vật | `Basis` trỏ tên trường; công cụ báo khi một câu trong Map trùng nguyên văn một dòng hồ sơ dài |
| Chỉ dẫn chung chung ("she is hurt") | Mỗi beat bắt buộc có tác nhân (`←`) và `Meaning` nói muốn/che/đổi chiến thuật; người kiểm ghi phát hiện khi Meaning áp được cho bất kỳ cảnh nào |
| AI tự bịa tâm lý | Mọi beat có `Basis`; beat chỉ `[inferred]` không có `[script]` là phát hiện; `[OWNER?]` không được dùng như sự thật |
| Mâu thuẫn giữa cảnh | `EXIT` → (`ENTRY` hoặc POWER đầu) của cảnh có Map kế tiếp, kể cả qua tập và qua lô; công cụ in cặp đối chiếu, người kiểm chấm |
| Có dữ liệu mà không truyền ra | `freeze` + `assemble` xuất Map; Map được theo dõi như tập (đổi sau niêm phong → chờ người kiểm) |
| Map thay cho kịch bản | Luật: beat nào không có `[script]` mà mang nguyên nhân thắng–thua → lỗi kịch bản (G6), sửa ở tập, không sửa ở Map |
| Lấn sang biểu hiện/quay phim | Công cụ chặn danh sách từ cấm trong Map; người kiểm chấm phần còn lại |
| Xung đột với DNA thể loại | Map không thêm luật; luật nhóm `3.3` vẫn thắng — trường "khác người khác" chỉ phân biệt **cách** và **động cơ**, không phân biệt **có quay xe hay không** |

## 8. Danh sách file dự kiến phải sửa (giai đoạn 2)

Không đụng `genres/*/`, `.gate/`, `runs/*`.

| File | Thay đổi |
|---|---|
| `workflow/PERFORMANCE_MAP.md` (mới) | Nguồn duy nhất của schema, luật, từ cấm, ví dụ đúng/sai, hướng dẫn dùng cho phim sau |
| `workflow/stages/01-design.md` | Hồ sơ thêm: mặt nạ/điều che giấu; khác người gần nhất; nhãn nguồn `[IDEA]/[inferred]/[OWNER?]` |
| `workflow/stages/03-design-check.md` | `[OWNER?]` ở dữ kiện ảnh hưởng cụm quyết định → `cần xác minh` |
| `workflow/stages/05-write.md` | Viết `performance/epNN.md` sau mỗi tập; đọc Map các lô trước; ghi chú trong ngoặc giữ cho vị trí/đối tượng, không thay cho nghĩa |
| `workflow/stages/07-script-qc.md` | Thứ tự đọc (tập → chấm → Map); phép kiểm Map |
| `workflow/stages/08-script-fix.md` | Sửa tập thì sửa Map của cảnh đó |
| `workflow/stages/09-export.md` | Xuất Map; REPORT ghi số cảnh có Map |
| `workflow/qc/GENERAL_QC.md` | G2 (phản ứng khác nhau theo hồ sơ), G6 (thay đổi có tác nhân), G8 (trạng thái qua ranh giới cảnh); mục ngắn "Đối chiếu Performance Map"; làm rõ §0.5: kết luận về **nghĩa** được, về **biểu hiện** thì chưa |
| `workflow/WORKFLOW.md`, `docs/ARCHITECTURE.md`, `CLAUDE.md`, `AGENTS.md` | Bảng bước, cây thư mục, "viết lại tập N" kèm Map |
| `tools/perfmap.py` (mới, nhỏ) | `lint` (cấu trúc, ≤4 beat, độ dài, từ cấm, cảnh tồn tại, beat thiếu Basis/tác nhân, `No map:`) và `continuity` (in cặp EXIT → cảnh kế tiếp; báo POWER đầu ≠ POWER cuối trước đó mà không có ENTRY) |
| `tools/gate.py` | `performance/` vào họ "script" (đổi sau niêm phong → chờ duyệt); `freeze` chép; `assemble` xuất file Map riêng; lượt chạy không có `performance/` đi y như cũ |
| `tools/run.py` | Lời giao việc bước 5/7/8; `workflow/PERFORMANCE_MAP.md` vào danh sách phải đọc của người viết; chạy `perfmap.py lint` sau mỗi lô |
| `tests/test_tools.py`, `tests/fixtures/perfmap10/` (mới) | Xem §9 |

## 9. Test dự kiến bổ sung

Tự động (unittest, không gọi API):
1. `lint`: block hợp lệ qua; >4 beat; thiếu EXIT ở cảnh có Map; beat thiếu tác nhân hoặc Basis; scene id không có trong tập; từ cấm (`eyebrow`, `close-up`, `two seconds`, `tilts her head`, `pitch`) → báo.
2. Beat chỉ `[inferred]` → cảnh báo; `No map:` hợp lệ → cảnh trống không bị báo.
3. `continuity`: POWER cuối cảnh trước ≠ POWER đầu cảnh sau, không ENTRY → báo; có ENTRY kèm nguyên nhân → qua; qua ranh giới tập và lô.
4. Tương thích ngược: chép một lượt chạy cũ (không `performance/`) vào thư mục tạm → `gate check`, `freeze`, `assemble` cho kết quả giống hệt baseline; `final script.md` giống từng byte.
5. Có Map: `freeze` tạo `draft-1/performance/`; `assemble` tạo file Map riêng; `final script.md` không chứa chữ nào của Map.
6. Sửa `performance/ep03.md` sau niêm phong → `check --gate script` mã 2 (chờ người kiểm).
7. `dna.py lint-shared` vẫn qua với các file workflow mới.
8. Toàn bộ 121 test cũ (chạy với `PYTHONUTF8=1`).

Fixture 10+ cảnh: đề xuất **chép** r032 Ep10–Ep14 (11 cảnh liên tiếp) vào `tests/fixtures/perfmap10/` kèm hồ sơ rút gọn và Map viết tay. Có: đối đầu (Ep12 sc1, Margaret), che giấu (Ep11 sc2 đọc Contract B một mình), phát hiện sự thật (Ep13), chuyển quyền lực (Ep14 sc1), nối cảm xúc liên tục (Ep13 sc2 → Ep14 sc1 "CONTINUOUS"), cảnh không cần Map (Ep10 sc1 đo may, nếu đúng là thiết lập). Mỗi lỗi máy bắt được có một bản "đột biến" lỗi tương ứng.

Không kiểm được bằng unittest (phải là một lượt người kiểm độc lập trên fixture, ghi báo cáo): hồ sơ có thật sự tạo phản ứng khác nhau; phản ứng trái tính cách; động cơ có căn cứ hay bịa; Meaning chung chung. Báo cáo giai đoạn 2 sẽ tách rõ hai loại này.

## 10. Những quyết định cần chủ dự án duyệt

1. **Vị trí:** người viết sinh Map ở bước 5, `performance/epNN.md` mỗi tập (đề xuất) — hay một file `performance-map.md` cho cả phim?
2. **Bắt buộc hay tùy chọn:** bật mặc định cho lượt chạy mới, lượt chạy cũ không có Map đi như cũ (đề xuất) — hay chỉ bật bằng cờ trong `run.json`?
3. **Ngôn ngữ của Map:** tiếng Anh Mỹ như mọi sản phẩm kịch bản (đề xuất) — hay tiếng Việt cho đội sản xuất?
4. **Sự thật giấu khỏi người xem:** Map ghi sự thật của nhân vật kèm `HIDDEN FROM VIEWER` (đề xuất). Khi chính thiết kế để mở (Ep14 "Both of them"), người viết phải quyết và ghi, hay ghi `[OWNER?]` để chủ dự án quyết?
5. **`[OWNER?]` trong hồ sơ:** chỉ chặn cổng thiết kế khi dữ kiện đó nằm ở cụm quyết định (đề xuất) — hay mọi `[OWNER?]` đều chặn?
6. **Chỗ đặt phép kiểm QC:** mở rộng G2/G6/G8 + một mục ngắn "Đối chiếu Performance Map" (đề xuất) — hay thêm G9 riêng? Và đồng ý sửa câu §0.5 thành "kết luận về nghĩa được; về biểu hiện thì chưa có video".
7. **Mức xử lý lỗi công cụ:** lỗi cấu trúc và từ cấm của `perfmap.py lint` chỉ cảnh báo (người kiểm quyết) hay đóng cổng kịch bản?
8. **Trần độ dài:** ≤4 beat, ~≤120 từ/cảnh, toàn phim ≤ ~35% chữ trong tập — duyệt hay đổi số?
9. **Fixture:** chép r032 Ep10–Ep14 (dữ liệu thật) hay viết một fixture mới hoàn toàn?
10. **Ghi chú trong ngoặc ở tập:** giữ nguyên luật hiện tại (đề xuất; chỉ thêm câu "ghi chú không thay cho nghĩa") — hay cấm hẳn ghi chú kiểu giọng (`low`, `quietly`) trong `final script.md`?

---

Giai đoạn 1 dừng ở đây. Chưa sửa code, thẻ bước, chuẩn QC, fixture hay output nào.
