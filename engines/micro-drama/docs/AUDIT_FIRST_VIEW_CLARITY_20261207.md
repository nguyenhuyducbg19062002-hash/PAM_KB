# Audit: kịch bản thiếu tính dễ hiểu ở lần xem đầu — 07/12/2026

Phạm vi: chỉ audit và đề xuất. Chưa sửa file nào của pipeline, DNA hay lượt chạy.
Dữ liệu: `runs/r038-stolen-talents` (bản xuất 01:26 và bản V2.2 ngoài pipeline lúc 04:30), 9 phim đã viết đủ tập, 37 file `01-story-design.md`, các thẻ bước, chuẩn QC, Performance Map, snapshot trong `docs/`, pipeline gốc `writer-pipeline-v0.1`.

---

## 1. Kết luận ngắn

Đây là **lỗ hổng hệ thống**, không phải lỗi riêng của r038. Có ba nguyên nhân gốc nối tiếp nhau, và QC không bắt được vì một điểm mù riêng:

| # | Nguyên nhân gốc (đã xác minh) | Lớp | Vai trò |
|---|---|---|---|
| N1 | Luật "phương Tây, tránh giọng nội tâm liên tục" bị **mất vế ngoại lệ** "trừ khi IDEA có yếu tố siêu nhiên" khi chuyển từ pipeline v0.1 sang. Khi có thêm Trùng sinh, Dị năng, Xuyên không, Hệ thống (05/12), không ai đặt lại vế này. | Thiết kế (thẻ 01) | Gốc, sớm nhất |
| N2 | Thẻ viết chỉ coi V.O. là "giọng của cơ chế", và gọi câu giải thích là thứ phải đổi thành hành động hoặc bỏ. Thẻ còn chuyển "ý nghĩa" của nhân vật sang Performance Map. Như vậy hệ thống có kênh tiếng nói riêng, còn **nhân vật chính không có kênh nào để nói ra điều mình nhận ra hay suy luận**. | Viết (thẻ 05) | Khuếch đại |
| N3 | Không chỗ nào định nghĩa **cái gì khán giả thực sự thấy và nghe**. Ngày trong tiêu đề cảnh, nhãn `FLASH — past life`, tên và tuổi ở dòng giới thiệu được người viết lẫn người kiểm coi là thông tin "trên màn hình". | Mọi lớp | Gây đánh đồng |
| QC | Phép kiểm dễ hiểu chỉ hỏi về nguyên nhân thắng–thua và cảm xúc quyết định, không hỏi về tiền đề, mốc thời gian, luật cơ chế hay suy luận của nhân vật. Người kiểm đọc IDEA trước kịch bản nên không thể đóng vai người xem lần đầu. Phép "bỏ văn giải thích" chỉ bỏ câu nội tâm, không bỏ nhãn chỉ dành cho người đọc. | QC (03, 07) | Điểm mù |

**Visual Storytelling của DNA không phải nguyên nhân.** DNA nói ngược lại: BCQB V1.3 dòng 597 ghi *"không mặc định ít thoại tốt hơn"*, TRUNG_SINH IX ghi *"không mặc định cảnh ít thoại sẽ mạnh hơn"*, và DI_NANG mục 9 dặn không trộn điều khán giả biết với điều nhân vật biết. Lỗi nằm ở lớp workflow, đã chặn mất ý đó của DNA.

---

## 2. Bằng chứng trong r038

**Tập 1 trên màn hình** (bỏ các nhãn chỉ người đọc thấy):

- Một phụ nữ ôm hộp giấy dưới mưa, nhìn chiếc kéo trong tủ kính. Cắt sang một đám cưới. Tiêu đề `(NOVEMBER 2031)` và `(APRIL 11, 2026)` là tiêu đề cảnh, khán giả không thấy. Khán giả không biết cảnh 1 là tương lai, cũng không biết đây là trùng sinh.
- `FLASH — past life, days later: Nicole's pencil stops mid-line.` Chữ "past life" là nhãn. Khán giả chỉ thấy vài hình chớp và không có gì nối việc đưa kéo với việc mất tài năng.
- Những sợi sáng tuôn ra từ Adrian. Không có câu nào cho biết Nicole hiểu chúng là gì.
- Tập 2: Nicole hủy cưới. Khán giả không biết vì sao.

**Performance Map của tập 1 giữ đúng phần thông tin bị thiếu**, ở chỗ khán giả không đọc được:

> `Meaning: she has woken five years back, one second before the hand-over she knows cost her everything; with 220 guests watching, nothing may show.`
> `Don't play: dazed confusion — she recognizes the moment at once.`

Map vừa chứa tiền đề vừa dặn diễn viên **không để lộ** sự nhận ra. Vậy là cả hình, tiếng lẫn diễn xuất đều không mang được tiền đề. Sc1 thì được miễn Map với lý do *"the image carries the wound"*.

**Thiết kế đã hứa nhưng không nói bằng cách nào.** `01-story-design.md` §6 ghi *"Viewer knows before characters — What Adrian is and what the shears would cost (Ep1)"* nhưng không ghi khán giả biết bằng kênh nào, dù thẻ 01 mục 6 có hỏi "biết bằng cách nào".

**QC chấm cao đúng chỗ hỏng** (`qc/script-qc.md`):

- G6 được chấm **mạnh** với lý do *"hầu như không có câu nội tâm"*, tức coi việc vắng nội tâm là điểm cộng.
- Tiêu chí F "Dễ hiểu" được 8,5/10.
- Cam kết C1 "Nicole trùng sinh về ngày cưới" được ghi `kept`, bằng chứng là *"cắt từ bàn tay trên kính 2031 sang bàn tay trong tay Adrian"*. Người kiểm lấy năm 2031 trong tiêu đề cảnh làm bằng chứng.
- §1c ghi *"Kịch bản tự đủ nghĩa: không thấy cảnh nào chỉ hiểu được nhờ Map"*, trong khi Map Ep1 Sc2 beat 1 chính là cảnh như vậy.

**Bằng chứng đối chứng: bản V2.2 làm ngoài pipeline** (`final script.md`, 04:30, ghi *"first-view clarity pass"*). Bản này thêm 20 dòng `NICOLE (INNER V.O.)` (~470 từ), 4 dòng `AUDIENCE CAPTION`, ghép cắt có chủ đích và ghi rõ quy ước *"Previous-life inserts are explicitly identified"*. Đây chính là phần pipeline đã bỏ thiếu. Bản V2.2 cũng cho thấy hai tác dụng phụ cần tránh:

- Tổng nhãn thời lượng tăng từ 39,8 lên 47,8 phút, vượt đích 30–40.
- Vài câu nói lại điều hình đã cho thấy, ví dụ *"He was telling the truth all along."*

---

## 3. Đường lan truyền lỗi

```
v0.1 RUN_PROMPT:93  "không dùng giọng nội tâm liên tục trừ khi IDEA có yếu tố siêu nhiên"
   │  (mất vế ngoại lệ, có từ snapshot before_r021fix_20261122; lúc đó chỉ có BCQB nên chưa lộ)
   ▼
01-design.md:19  "với bối cảnh phương Tây, tránh giọng nội tâm liên tục"
   │  người thiết kế làm cứng thêm: 17/37 thiết kế ghi "Western setting: no voice-over"
   │  / "no running inner voice" (r037, p4-t6 Dị năng, p4-t7 Xuyên không, r036, r029…)
   ▼
05-write.md:13   "Câu chỉ giải thích: đổi thành hành động hoặc bỏ"
05-write.md:14   phép tắt tiếng + "Ý nghĩa diễn xuất … ghi ở Performance Map,
                 không chèn phân tích tâm lý vào thoại hay hành động"
05-write.md:23   V.O. chỉ được định nghĩa cho "giọng của cơ chế"
05-write.md:56   khi vượt thời lượng, cắt "giải thích" trước
   │  kết quả: hệ thống có ON SCREEN / SYSTEM V.O., nhân vật chính không có kênh nói ra điều mình biết
   ▼
performance/epNN.md  tiền đề và suy luận nằm ở Meaning; "Don't play" chặn luôn tín hiệu diễn xuất
   ▼
03 / 07 QC       đọc IDEA trước → biết hết tiền đề; coi tiêu đề cảnh và nhãn FLASH là "màn hình";
                 G6 chỉ bỏ câu nội tâm; tiêu chí dễ hiểu chỉ xét thắng–thua và cảm xúc
   ▼
Cổng mở, QC 82, F = 8,5. Lỗi chỉ lộ khi có người đọc như khán giả (bản V2.2).
```

**Số đo trên 9 phim đã viết đủ tập** (r021, r029, r032, r035, r036, r037, r038, p4-t3, …):

- Tỷ lệ chữ thoại trên tổng chữ của r038 là 23%, ngang các phim khác (22–30%). Vấn đề **không phải tổng lượng thoại thấp**.
- **Không phim nào có giọng nội tâm của nhân vật chính.** Mọi dòng `(V.O.)` đều là radio, điện thoại, intercom hoặc hệ thống.

---

## 4. Vì sao QC bỏ sót

1. **Thứ tự đọc** (07 mục 1, 03 tương tự): người kiểm đọc `input.md` (IDEA nói hết tiền đề) và `00-intake.md` trước khi đọc tập 1. Vì vậy họ không thể mô phỏng người xem lần đầu.
2. **Không định nghĩa kênh của khán giả.** Không file nào trong `workflow/` hay `ADAPTER.md` nói tiêu đề cảnh, nhãn FLASH hay tên và tuổi ở dòng giới thiệu là thông tin chỉ người đọc thấy. Công cụ `estimate_runtime.py` bỏ qua tiêu đề cảnh khi tính thời lượng, nhưng QC thì vẫn coi đó là màn hình.
3. **Phạm vi phép kiểm quá hẹp.** G6 "phép bỏ văn giải thích" và BCQB QC 6.2 chỉ bỏ câu nội tâm, ẩn dụ, lời bình. Tiêu chí F và G4 (phép người xem hoài nghi) chỉ hỏi về nguyên nhân thắng–thua. Không phép nào hỏi người xem có hiểu *đang ở thời điểm nào, nhân vật vừa nhận ra gì, luật này là gì* hay không.
4. **Thiên lệch được chấm điểm cộng.** G7 ghi lại câu chỉ giải thích như một lỗi. G6 khen việc vắng nội tâm. Người kiểm làm đúng chuẩn, và chính chuẩn đã thưởng cho lỗi.
5. **§1c kiểm đúng hướng nhưng sai thước đo.** Mục này hỏi *"cảnh nào chỉ hiểu được nhờ Map"*, nhưng người kiểm vẫn dùng tiêu đề cảnh và nhãn FLASH làm thước đo cái gì "có trên trang".

---

## 5. Phạm vi ảnh hưởng theo thể loại

| Thể loại | Mức | Lý do |
|---|---|---|
| TRUNG_SINH | **cao** | Ký ức kiếp trước và lựa chọn ngược lại vô hình nếu không có kênh. p4-t3 đỡ hơn r038 nhờ có cảnh chết rồi tỉnh, ngày trên điện thoại và câu thì thầm "Thirty days.", nhưng vẫn dùng nhãn FLASH. |
| XUYEN_KHONG | **cao** | Đầu óc hiện đại trong thân xác cũ. p4-t7 thiết kế ghi "No continuous voice-over", phải dựa vào một câu nói trước gương và nhật ký. |
| DI_NANG | **cao** | Nhận thức và suy luận về năng lực. p4-t6 và p5-t6 ghi "No inner voice". |
| HE_THONG | trung bình | Phía hệ thống có `ON SCREEN` và `SYSTEM V.O.` nên rõ. Phía người dùng hệ thống (vì sao chọn, suy luận gì) vẫn thiếu. |
| SINH_TON_TAN_THE | trung bình | Thông tin chủ yếu đến qua radio và hành động. Phần biết trước (khi kết hợp Trùng sinh) bị ảnh hưởng như Trùng sinh. |
| BATCONG_QUABAO thuần | thấp | Tiền đề nhìn thấy được, nên luật cũ hợp lý cho thể loại này. Phần đánh đồng nhãn với màn hình (ngày, hồi tưởng) vẫn áp dụng. |

---

## 6. Phương án sửa tối thiểu

Nguyên tắc của phương án:

- Sửa ở lớp sớm nhất.
- Thay câu đang có, không thêm bước, không thêm checklist, không thêm file phải đọc.
- Không đụng `genres/*/`.
- Không bắt buộc V.O.: người viết vẫn tự chọn kênh.

**S1 — Thẻ 01 mục 6 (gốc, N1 + N3).** Thay phần trong ngoặc *"(một cảnh, một cuộc gọi, một chi tiết hình ảnh; với bối cảnh phương Tây, tránh giọng nội tâm liên tục)"* bằng ý sau:

> Người xem chỉ biết qua những gì thấy và nghe: hình, hành động, thoại, giọng nội tâm (V.O.), chữ trên màn hình, âm thanh. Tiêu đề cảnh, nhãn hồi tưởng, tên và tuổi ở dòng giới thiệu là của người đọc. Với điều chỉ nhân vật cảm nhận được (ký ức kiếp trước, năng lực nhận thức, hệ thống riêng, linh hồn xuyên không), ghi người xem biết nó bằng kênh nào và ở tập nào. Mơ hồ có chủ đích thì ghi là điều giữ lại. Giọng nội tâm là một kênh hợp lệ, nhưng tránh dùng nó kể lại điều hình đã cho thấy.

Đây là sửa ngay trong câu hiện có, nên các dòng "Viewer knows" phải kèm kênh truyền.

**S2 — Thẻ 05 (N2).** Sửa bốn câu:

- Dòng 13: *"Câu chỉ giải thích"* → *"Câu chỉ lặp lại điều người xem đã thấy hay đã biết: bỏ. Điều người xem cần để hiểu mà hình chưa cho: chọn kênh hiệu quả nhất."*
- Dòng 14: giữ phép tắt tiếng cho đối đầu. Thêm vế ngược lại: *người xem lần đầu, không đọc tiêu đề cảnh hay nhãn, vẫn hiểu điều đang xảy ra.* Tách hai nghĩa của "nội tâm": văn tả không quay được (không được là kênh duy nhất) khác với V.O. (khán giả nghe được). Map ghi ý nghĩa cho diễn viên, không chứa điều khán giả cần biết.
- Dòng 23: V.O. dùng cho cả giọng cơ chế lẫn giọng nội tâm nhân vật. Thêm một quy ước cho chữ dành cho khán giả (mốc thời gian, chú thích), khác với chữ riêng của hệ thống. Hồi tưởng phải có dấu hiệu người xem nhận ra được; nhãn `FLASH` chỉ dành cho người đọc.
- Dòng 56: thứ tự cắt khi vượt thời lượng đổi *"giải thích"* thành *"giải thích lặp lại"*. Không cắt kênh duy nhất đang mang một điểm hiểu.

**S3 — `PERFORMANCE_MAP.md` §1 và §4 (một câu).** Nếu `Meaning` chứa điều người xem cần biết ngay lúc đó mà trang chưa cho (không phải bí mật có chủ đích được đánh dấu `HIDDEN FROM VIEWER`), thì phải sửa kịch bản. `Don't play` không được chặn tín hiệu duy nhất của một sự nhận ra.

**S4 — QC (điểm mù), chỉ sửa câu đang có:**

- `GENERAL_QC.md` G6, *Phép bỏ văn giải thích*: ngoài câu nội tâm, bỏ cả những gì chỉ người đọc thấy (tiêu đề cảnh, nhãn hồi tưởng, tên và tuổi ở dòng giới thiệu, End Hook, Map). Hỏi thêm: người xem có hiểu *đang ở đâu và khi nào, nhân vật vừa nhận ra gì, luật nào đang chạy* hay không, ngoài cảm xúc quyết định. Phân biệt mơ hồ có chủ đích (đã ghi trong thiết kế §6) với khó hiểu do thiếu tin.
- `GENERAL_QC.md` G7: câu giải thích là lỗi khi nó **lặp lại** điều đã có, không phải khi nó là kênh duy nhất của một điểm hiểu.
- `GENERAL_QC.md` §1c, gạch đầu "Kịch bản tự đủ nghĩa": dẫn chiếu đến định nghĩa kênh của G6.
- Thẻ 07 (tùy chọn, cần Owner quyết vì đổi thứ tự đọc): đọc `draft-1/episodes` Ep1–3 **trước** `input.md`, rồi ghi 2–3 dòng "người xem lần đầu hiểu gì" vào mục chỗ yếu đã có. Việc này không tăng context, chỉ đổi thứ tự.

**Không sửa:** DNA, `ADAPTER.md`, chuẩn QC lớp 2 của BCQB (6.2 đã ghi *"Lời thoại cũng là phương tiện nghe được"*, nên đã nhất quán với hướng sửa), code `tools/`. Có thể cân nhắc thêm một dòng cho `estimate_runtime.py` để chắc V.O. được tính là lời nói. Hiện các dòng `**NAME** (V.O.) "…"` đã khớp định dạng thoại; cần kiểm lại khi sửa.

---

## 7. Kế hoạch kiểm nghiệm

**K1 — Hồi quy trên r038, chỉ ở mức thiết kế (rẻ).** Chạy lại bước 1–3 với IDEA 038 trên thẻ đã sửa, so với bản cũ:

- §6 có ghi kênh truyền cho trùng sinh, ý nghĩa của sợi sáng, luật trao vật và lý do hủy cưới không?
- Người kiểm thiết kế có bắt được nếu thiếu không?

**K2 — Phép người xem lần đầu, làm mù (đo tác dụng chính).** Một Agent mới, chỉ nhận Ep1–5 đã lột tiêu đề cảnh, nhãn FLASH và dòng giới thiệu (dùng script tạm ở scratchpad, không vào pipeline), không nhận IDEA. Agent trả lời các câu cố định:

- Nhân vật chính là ai, đang ở thời điểm nào?
- Vì sao cô hủy cưới?
- Sợi sáng là gì?
- Cô định làm gì tiếp?

Chấm theo đúng hoặc sai so với IDEA. Chạy trên ba bản: bản xuất r038 (dự kiến sai nhiều), V2.2 (đối chứng trên), và bản viết lại bằng pipeline đã sửa. Lặp thêm trên p4-t3 (Trùng sinh) để có thể loại thứ hai.

**K3 — Tác dụng phụ, đo trên cùng bản viết lại:**

- Thời lượng theo `estimate_runtime.py` phải ≤ đích. Bản V2.2 vượt 7,8 phút: đó là giới hạn cần tránh.
- Số dòng V.O. và tỷ lệ V.O. trên thoại, chỉ để mô tả, không làm ngưỡng.
- Đếm V.O. lặp lại điều hình đã cho thấy: người kiểm ghi theo G7 đã sửa.
- Điểm G1, G3 và lệch cường độ G6 không giảm so với r038. QC 82 là mức sàn tham khảo.
- Performance Map vẫn lint sạch. Không có `Don't play` chặn sự nhận ra.

**K4 — Phim thật kế tiếp** với IDEA mới có yếu tố siêu nhiên: theo dõi như các chỉ số live-test hiện có, cộng thêm K2 cho Ep1–3.

**K5 — Không làm hỏng BCQB thuần:** chạy K2 và K3 trên một IDEA BCQB đơn (ví dụ r036) để chắc thể loại này không bị nhồi V.O. Với BCQB thuần, đích mong đợi là số V.O. gần như không đổi.

---

## 8. Mục còn mở để Owner quyết

1. Duyệt S1–S4 (sửa câu, không thêm bước).
2. S4 phần thẻ 07: có đổi thứ tự đọc (kịch bản trước IDEA) không?
3. Quy ước trình bày: dùng `(V.O.)` chung hay tách `(INNER V.O.)` như bản V2.2; dùng nhãn nào cho chữ dành cho khán giả.
4. Có làm lại r038 bằng pipeline đã sửa (K2) hay giữ V2.2 làm bản sản xuất.

Chưa kiểm: video, diễn xuất thật, thời lượng đo trên video, phản ứng khán giả thật.
