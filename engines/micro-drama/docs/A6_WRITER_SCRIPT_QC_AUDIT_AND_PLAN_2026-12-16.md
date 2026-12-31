# A6 — Audit Writer và Script QC, phương án triển khai · 16/12/2026

**Trạng thái: chờ Owner phản biện và duyệt.** Đợt này chỉ đọc. Chưa sửa code, thẻ, DNA hay QC; chưa commit. HEAD vẫn là `b0c7886`.

Ký hiệu: `S05:11` = `workflow/stages/05-write.md` dòng 11 (tương tự `S07`, `S08`, `S09`); `GQC` = `workflow/qc/GENERAL_QC.md`; `STG` = `workflow/qc/STATUS_AND_GATES.md`; `RUN` = `tools/run.py`; `DNA.PY`, `GATE` = `tools/dna.py`, `tools/gate.py`. Mỗi nhận định thuộc một trong hai loại:
- **[Đã chứng minh]**: thấy trong output của phim đã chạy.
- **[Suy luận]**: đọc từ câu chữ của quy tắc, chưa thấy xảy ra.

## Tóm tắt

1. **Writer hiện không phải nơi sinh mô típ chính.** Ở hai phim được so từng cảnh (r044, r045), Writer giữ đúng người làm cao trào và kết quả. Khuôn "tấn công → kẻ hùa → nhân chứng → đáp trả" đến từ thiết kế V1. Writer chỉ làm nó dày thêm chút ít.
2. **Script QC hiện là người soát liên tục và nhân quả, gần như không nâng sức hút.** Trong 34 lỗi `phải sửa` của 8 phim, không lỗi nào mở vì hook yếu, đoạn nhạt hay cụm mỏng (0 lỗi `Hụt: G1`, 0 lỗi `Hụt: G3`). 20/20 "khoảnh khắc yếu" mà chính người kiểm nêu ra đều được xếp là lựa chọn sáng tạo.
3. **Writer thay đổi thiết kế mà không khai.** 165/166 tập ghi `Deviations: none`, nhưng r044 có khoảng 10 điểm lệch, r045 có hơn 20. Phần lớn là chi tiết nhỏ; vài điểm làm rơi một hình ảnh trả hoặc làm hai tập vênh nhau.
4. **Phương án A6 chủ yếu là bỏ và thay.** Bỏ việc dán DNA theo tập, ADAPTER và lớp 2 ở bước viết, kiểm, sửa. Cho ba bước đọc Blueprint, Retention và đúng phần DNA V2 của mình. Viết lại vài câu đang mặc định rằng mọi cảnh là đối đầu. QC tự viết dấu vân tay từ cảnh rồi mới so với Blueprint. Không thêm bước, agent hay lượt gọi.
5. **Tiết kiệm có thật nhưng không lớn:** phần DNA chiếm khoảng 13–23% chi phí bước 5–8 (ước tính). Lý do chính để làm A6 là chất lượng và sự nhất quán, không phải tiền.
6. **Kiểm chứng:** hai kịch bản trọn phim, một đối chứng thẻ cũ/thẻ mới, một bản cấy lỗi cho QC. Ước khoảng $45–50 giá API quy đổi.

---

## 1. Hiện trạng

### 1.1 Mỗi bước đang đọc gì

| Bước | Đọc | DNA vào bằng đường nào |
|---|---|---|
| 5 Viết (lô ≤ 5 tập) | `WORKFLOW.md`, thẻ 05, IDEA, intake, thiết kế, hồ sơ nhân vật, cơ chế, bảng tập, các tập đã viết, `runtime.md`, mục mang sang (`RUN:937–1034`) | **Ba đường:** file DNA + ADAPTER (`stage-files write`); đoạn DNA dán theo từng tập (`bound_dna`, `RUN:554`, `RUN:1027`); mục "Bước 5" của ADAPTER (`S05:79–81`) |
| 6 Ghép, đóng băng | Công cụ | Không |
| 7 QC, lượt người xem | `draft-1/viewer/` và `GENERAL_QC.md` (`RUN:657`) | Không có DNA. Tốt, giữ |
| 7 QC, lượt chính | IDEA, `GENERAL_QC`, `STATUS_AND_GATES`, rồi thiết kế, Scene Intent, mục mang sang | File DNA, chuẩn QC riêng, ADAPTER, mục lục mã DNA (`RUN:484–508`) |
| 8 Sửa | Báo cáo QC, thiết kế, mọi tập, `runtime.md` | File DNA + đoạn DNA của các tập bị lỗi (`RUN:747`, `RUN:859`) |
| 8 Kiểm lại | Cùng phiên người kiểm | Còn nguyên trong phiên |
| 9 Xuất | Cổng, báo cáo QC, `run.json` | Chỉ ghi tên và mã băm |

Writer và Script QC hiện **không đọc `RETENTION.md`** (`RUN:135` ghi rõ để lại cho A6) và thẻ 05, 07, 08 **không nhắc Story Blueprint**.

Với phim V2, ba bước này chưa chạy được: `DNA.PY:734` dừng máy. Với phim V1, runner trên nhánh này dừng ngay từ đầu. Vì vậy nhánh V1 trong `RUN:484–508` và `bound_dna` không còn phim nào đi tới.

### 1.2 Công thức DNA viết cứng ở tài liệu chung

| Chỗ | Nội dung | Vì sao là DNA thứ hai |
|---|---|---|
| `RUN:563–564` | "đoạn DNA thắng" khi khác thẻ | Đặt chữ DNA lên trên thẻ và trên thiết kế |
| `S05:7` | Đọc lại đoạn DNA của tập trước khi viết; luật thẻ chỉ là mặc định | Như trên |
| `S05:12–14` | Sức ép phải chạm tới nhân vật, người phụ họa phải góp phần, hậu quả có người chứng kiến | Mô tả đúng một cảnh Bất công – Quả báo |
| `S05:23` | Ví dụ về thoại: "câu hạ nhục thứ hai đẩy vết thương sâu hơn, câu phụ họa làm người bị ép cô độc hơn" | Ví dụ duy nhất về câu "có việc" là sỉ nhục và người hùa |
| `S05:27`, `GQC:56` | "Giữ độ gắt mà cảnh và DNA đòi" | Độ gắt là mặc định cho mọi phim |
| `S07:38` | "một vế bắt buộc trong nguyên văn mà cảnh bỏ hay đổi… là `phải sửa`" | Chấm đủ vế, không chấm tác dụng |
| `GQC:11` | Đoạn "Nhiều DNA": lớp 2, `DNA-USE`, bản đồ lời hứa theo vai trò | Viết cho V1, trái vai trò V2 ở `WORKFLOW.md` §1b |
| `GQC:54`, `GQC:111`, `GQC:122` | Mục Visual đã chọn; "cơ chế cảm xúc mà DNA quy định"; không hạ cơ chế bắt buộc | V2 không có mục Visual hay cơ chế bắt buộc |
| ADAPTER mục E, F của 6 DNA V1 | Dán đoạn DNA vào mọi lô; vế bị bỏ là `phải sửa`; người hùa, bảng A–F | Không dùng cho V2 |

### 1.3 Thiết kế truyền xuống Writer bằng gì

Bằng trọn `01-story-design.md`, bảng tập, hồ sơ, và cột `DNA (mục)`. Thiết kế V1 rất dài (68.000–77.000 ký tự) và **viết sẵn nhiều lời thoại**. Đếm bằng script, câu trích từ 4 từ trở lên, bỏ câu có sẵn trong IDEA:

| Phim | Câu viết sẵn trong thiết kế | Đi nguyên văn vào kịch bản |
|---|---|---|
| r040 | 71 | 39 (55%) |
| r042 | 141 | 65 (46%) |
| r044 | 87 | 46 (53%) |
| r045 | 71 | 46 (65%) |
| Thiết kế V2 (`s-summer`, `s-dance`) | 18 và 16 | Chưa có kịch bản |

**[Đã chứng minh]** Một nửa hoặc hơn số câu viết sẵn được chép nguyên. Ở r044, r045, những cảnh đọc lên như chép thiết kế là các cảnh thương lượng và cao trào; những cảnh sống nhất là chỗ thiết kế chỉ nêu chức năng (r045 Ep7 hai cha con dính keo, Ep12 chìa khóa xe). A5 đã giảm mạnh số câu viết sẵn, nên phần này đã được xử lý đúng công đoạn. A6 chỉ cần nói rõ câu trong thiết kế là gợi ý, trừ câu IDEA khóa.

### 1.4 Ai được đổi gì

| Bước | Quyền trên giấy | Thực tế |
|---|---|---|
| Writer | Tự do cách nói, hành động, đạo cụ, nhịp; thay hành động cùng chức năng thì ghi `Deviations`; không tự đổi kết cục (`S05:11`) | Không khai hầu hết thay đổi |
| Script QC | Không sửa truyện. Duyệt phần thiết kế đổi sau cổng (`S07:23`, `STG` §6) | Đúng như giấy |
| Script Fix | Viết lại **cả chuỗi cảnh của cụm** và "cập nhật thiết kế cho khớp" (`S08:6`). Chỉ dừng khi đụng IDEA (`S08:11`) | Có sửa thiết kế ở 5/8 phim, đều là dữ kiện hoặc nhịp cụm, chưa thấy đổi bộ xương |

Vòng sửa vô hạn **đã được chặn**: mỗi lỗi một vòng sửa, không tiến triển thì dừng (`RUN:865–915`, `STG` §4). Giữ nguyên.

### 1.5 Performance Map

Phim mới **không còn file Performance Map riêng**. Từ P3, ý nghĩa diễn xuất nằm trong cảnh (`> SCENE INTENT:`, `> HIDDEN FROM VIEWER:`, `S05:63–73`). Nó phụ thuộc vào cảnh đã viết và hồ sơ nhân vật; DNA chỉ chạm tới qua một câu ở `S05:73`. Seedance đọc `final script.md` và `characters.md`. Phương án A6 giữ nguyên định dạng, hai file này và khả năng đọc phim cũ có Map.

---

## 2. Các vấn đề thực chất

### 2.1 Đã chứng minh bằng output

**V1. Script QC không bắt được vấn đề sức hút.** Phân loại 34 lỗi `phải sửa` ở lần kiểm đầu của r037–r042, r044, r045:

| Loại | Số |
|---|---|
| Liên tục, ngày, con số, đạo cụ, ai biết gì | 9 |
| Điều đã gieo hay đã hứa mà bị bỏ quên | 7 |
| Nhân quả, nguồn gốc bằng chứng | 6 |
| Thời lượng | 4 |
| Performance Map (nay đã bỏ) | 3 |
| Khó hiểu | 2 |
| Khoản trả cảm xúc | 2 |
| Thiếu một vế DNA | 1 |
| **Mở phim yếu, đoạn nhạt, cụm mỏng** | **0** |

Nguyên nhân nằm ở luật. `STG:14` cho phép xếp "khoảnh khắc yếu" là lựa chọn sáng tạo nếu người kiểm trả lời được người xem chờ gì, cảnh giữ bằng gì và sau cảnh đổi gì. Câu nào cũng trả lời được, nên 20/20 qua. **Chưa chứng minh** các đoạn đó thật sự làm mất khán giả: chưa có số liệu người xem. Cũng có thể thiết kế đã lọc bớt lỗi sức hút từ trước.

**V2. QC từng thêm mô típ chỉ vì thiếu một vế DNA.** r039 R2: hai nhân vật thua mà "không cắn xé nhau", căn cứ duy nhất là `DNA-06.1`; kịch bản được thêm lượt tố nhau. Một ca trên 34.

**V3. Writer lệch mà không khai, và QC không thấy hết.**
- r044 Ep4 → Ep5: Damon gọi "Your idea. Let's do it.", sáng hôm sau Sienna mới trình bày ý tưởng đó. Cả hai bản kiểm không nhắc, và câu đó vẫn nằm trong bản cuối.
- r045 Ep13: Raymond quay lại ký vì điện thoại ngân hàng rung; trong thiết kế hắn tự dừng lại vì nghĩ tới hạn thứ Sáu. Động lực chuyển từ người sang sự cố.
- r045 Ep14: cảnh lái xe về nhà trong tuyết và nhìn thấy đèn hiên bị rơi; phim nhảy thẳng vào bếp.

Yêu cầu tự khai không cho thông tin đáng tin. Người kiểm độc lập mới là chỗ bắt được.

**V4. Khuôn đối đầu lặp, nhưng gốc ở thiết kế V1.** Khuôn đủ hoặc một phần xuất hiện ở 10/33 cảnh của r044 và 7/28 cảnh của r045. Cả hai thiết kế ghi thẳng "chuỗi ba vế" và "đủ bốn mắt xích". Writer thêm ba câu nhỏ cùng loại ở mỗi phim. Hai con số này do một agent đọc, ranh giới có phần phán đoán.

### 2.2 Rủi ro suy luận, chưa thấy xảy ra

| Mã | Rủi ro | Căn cứ |
|---|---|---|
| S1 | Blueprint ấm, hài hay nội tâm bị kéo về đối đầu | `S05:12–14, 23, 27, 77`, `GQC:47, 56` lấy sức ép làm trường hợp mặc định. `GQC:47` đã có câu cho cụm không đối đầu; thẻ 05 thì chưa |
| S2 | Script Fix đổi bộ xương để qua QC | `S08:6` cho viết lại cụm rồi sửa thiết kế cho khớp. Thay đổi không âm thầm, vì cổng đã buộc người kiểm duyệt từng đoạn đổi (`GATE:222`). Nhưng chính người kiểm ấy đang muốn lỗi được đóng |
| S3 | Phim V2 vẫn viết theo chữ DNA thay vì Blueprint | Câu "đoạn DNA thắng", `S05:7`, `S07:38` |
| S4 | Nhân vật chính mất chủ động khi sửa | Đã có luật chống (`S08:7`, `STG` §4). Rủi ro thấp |
| S5 | Cao trào im lặng hay riêng tư bị chấm là "nén cảm xúc" | `GQC:54` coi "im, nói nhẹ, nhìn xuống" lặp lại là dấu hiệu lệch cường độ |

---

## 3. Phân loại quy tắc

### KEEP

| Quy tắc | Vì sao |
|---|---|
| `S05:11` (ý chính), `S05:15–19` | Quyền sáng tạo, hành động quay được, dữ kiện, thời gian, vừa chỗ bằng ít việc hơn |
| `S05:25, 26, 28` | Thoại bám nhau, dài ngắn theo người, che tên vẫn biết ai nói |
| `S05:30–73` trừ câu DNA ở `:73` | Cơ chế, định dạng, Scene Intent, không chỉ đạo diễn |
| `S07:9`, `RUN:657` | Lượt người xem không biết thể loại: nơi bắt được nhiều lỗi thật nhất |
| `S07:12`, `S07:18–23` | Đánh giá trước khi mở thiết kế; mục mang sang; duyệt phần đổi sau cổng |
| `S07:43`, `S07:53` | Chỉ mở vòng sửa khi người xem mất thật; kiểm chỗ sửa có làm yếu cảnh |
| `GQC:35, 37, 50`, `GQC:112–113` | Chấm tác dụng; bằng chứng trên màn hình; người xem hoài nghi; không làm mềm |
| `S08:5, 8, 10`, `STG` §4, §6, §7; `RUN:865` | Một vòng sửa, sửa đúng tầng, dừng đúng lúc |

### REPLACE

| Đang có | Thay bằng |
|---|---|
| `S05:5, 7` danh sách đọc và "đoạn DNA là chỉ dẫn của cảnh" | Blueprint + Retention + phần Writer của DNA chính |
| `S05:11` nghĩa vụ khai mọi hành động thay thế | Ba mức quyền (mục 4.1); chỉ khai khi đổi nguyên nhân, kết quả, hoặc ai biết gì |
| `S05:12–14` mọi cảnh theo mẫu ép–chống | "Diễn trọn điều đang đổi trong cảnh"; luật không rút sau một câu chỉ áp cho cảnh đối đầu |
| `S05:23, 27` ví dụ hạ nhục; "DNA đòi" | Ví dụ nhiều loại việc của thoại; độ gắt theo cảnh và lời hứa phim |
| `S07:38` đủ vế DNA | "Khoản trả có đúng loại đã hứa không", đọc theo Payoff Promise và CORE |
| `STG:14` (phần khoảnh khắc yếu, chỉ ở QC kịch bản) | Chỗ người xem lần đầu ghi muốn bỏ không được bào chữa bằng chức năng (mục 4.2) |
| `S08:6` "cập nhật thiết kế cho khớp" | Sửa được cụm, không sửa khối Blueprint |
| `RUN:135`, `RUN:484–508`, `DNA.PY:723–749` | Ba bước đi chung đường V2 đang có của bước 0–4 |

### REMOVE

| Bỏ | Vì sao |
|---|---|
| `S05:79–81`, câu cuối `S05:5`, câu DNA ở `S05:73` | ADAPTER và đoạn dán không tồn tại ở V2 |
| `bound_dna` (`RUN:554`) và ba chỗ gọi; nhánh V1 của `header` | Không phim nào còn đi tới |
| `S08:3` phần `bind` | Như trên |
| `GQC:11` "Nhiều DNA"; phần lớp 2 ở `GQC:3–5, 9`; phần Visual ở `GQC:54`; `GQC:122` phần nâng/hạ cơ chế | Viết cho V1. Thẻ 03 đã thay chúng ở kiểm thiết kế |
| `S09` phần "lớp 1 và lớp 2" | Không còn lớp 2 |

Giữ lại trong `dna.py` và `gate.py` các hàm mà cổng của phim cũ còn gọi (`use_coverage`, `bind`, `lint-use`).

### MERGE

| Gộp | Về đâu |
|---|---|
| Luật "không làm mềm" ở `S08:7`, `GQC:113, 123`, `STG` §4 | Một định nghĩa ở `GQC` §5; nơi khác trỏ tới. `S08` giữ một câu vì Writer không đọc QC |
| Câu hỏi hook, mục tiêu, leo thang, khoản trả ở `GQC` G1, G3, G5 và `RETENTION.md` | Không chép Retention vào QC. G1–G8 vẫn là cách thử; Retention là tên của tác dụng bị hụt |
| Hai đoạn báo cáo "Sức hút và logic" và "Cao trào, đảo chiều, khoản trả" ở `S07:31, 36` | Một đoạn "Truyện" |

---

## 4. Kiến trúc A6 đề xuất

```
Thiết kế đã qua cổng (Blueprint ở đầu)
 → 5 Viết      Blueprint + thiết kế + Retention + DNA chính mục 3.4, 3.5
 → 7 QC        người xem mù → đánh giá → tự viết vân tay từ cảnh → mới mở thiết kế, so Blueprint
 → 8 Sửa       một vòng, theo nguồn lỗi; khối Blueprint bị khóa
 → 9 Xuất      báo cáo kèm vân tay cuối và đề xuất sáng tạo còn treo
```

Vẫn bốn bước, số lượt gọi và số phiên như cũ. Phim `NONE` chỉ dùng Blueprint và Retention. DNA đồng chi phối và bổ trợ không nạp ở bước 5–8 vì đã nằm trong Blueprint.

### 4.1 Writer

Blueprint được giới thiệu bằng một câu: *nó cho biết phim này là phim gì; giữ nó và làm nó sống, không viết để chứng minh từng trường.* Không có bảng hay mục tự chấm theo mười trường.

| Mức | Gồm | Cách làm |
|---|---|---|
| **Toàn quyền** | Cảnh, nơi chốn, lời nói, hành động, đạo cụ, hài hước, im lặng, hình ảnh của khoản trả, cách đối thủ phản ứng, thứ tự trong cụm. Câu thoại trong thiết kế là gợi ý, trừ câu IDEA khóa | Làm, không khai |
| **Đổi được, có khai** | Nguyên nhân hay kết quả của một lượt, ai biết gì lúc nào, một cụm gộp hay tách, khi phần sau vẫn đứng | Làm, một dòng `Deviations`, sửa bảng tập |
| **Không tự đổi** | Story Engine, các bước ngoặt lớn, ai làm cao trào và bằng hành động gì, vì sao thắng, loại khoản trả, điều IDEA khóa | Xem dưới |

**Khi Blueprint có vấn đề:**
- *Có cách hay hơn hẳn:* viết theo bản đã duyệt, ghi `Deviations: BLUEPRINT — <trường> → <đề xuất, một câu>`. Không dừng máy. Bước 9 đưa đề xuất vào báo cáo cho Owner.
- *Không viết tiếp được vì Blueprint mâu thuẫn:* ghi `STOP-REQUEST.md`. Đường này đã có (`RUN:469`).

**Câu thay cho `S05:12–14` (bản nháp để Owner xem ý):**

> Mỗi cảnh làm một điều khác đi: thế lực, hiểu biết, sự gần gũi, một lựa chọn, một cái giá, một niềm vui vừa có. Diễn trọn lúc điều đó đổi, qua người mà cảnh đứng về phía họ. Cảnh đối đầu thì bên bị chống còn ép lại, đổi cách, hoặc mất một thứ nhìn thấy được; không rút sau một câu. Cảnh không đối đầu thì không cần tìm ra người để chống. Ai có mặt thì có điều họ muốn.

### 4.2 Script QC

Vẫn hai lượt trong một phiên như hiện nay.

1. **Người xem lần đầu** (giữ nguyên cách che thể loại). Trong mục đang có, ghi thêm *chỗ nào đã muốn lướt hoặc đoán trước được cả cảnh, nếu có*. Không có thì không ghi; không đòi đủ số.
2. **Đánh giá** từ cảnh, theo G1–G8 và Retention, gồm mở phim, nhân quả, quyền chủ động, leo thang, gieo và trả, hành động, thoại, kể bằng hình.
3. **Tự viết Story Fingerprint bảy dòng từ cảnh**, trước khi mở thiết kế.
4. **Mở thiết kế, so Blueprint.** Bảy dòng tự viết đặt cạnh bảy dòng đã duyệt, rồi hỏi bốn câu:
   - Phim đã viết có còn là phim đã duyệt không? Lệch ở đâu, và chỗ lệch làm phim tốt hơn hay kém hơn?
   - Cao trào, lý do thắng và kết thúc có cùng kể một chuyện không?
   - Khoản trả có đúng loại đã hứa và có đủ sức nặng trên màn hình không?
   - Có cảnh nào rơi về khuôn quen mà thiết kế không có, và nó làm mất điều gì?

   Đây là câu hỏi để đọc, trả lời gọn trong một đoạn. Không chấm mười trường.

**Luật về mô típ.** Mô típ chỉ là phát hiện khi nêu được tác dụng bị mất trong chính phim này: làm nhân vật chính mất quyền quyết định, thay khoản trả đã hứa, hoặc lặp lại một cảnh mà không gì mới đổi. Việc nó từng có ở phim khác hay ở DNA V1 không phải căn cứ. QC kịch bản không nạp ANTI-DEFAULTS và không so lại với danh mục phim, trừ khi bộ xương đã đổi.

**Luật về đoạn nhạt.** Chỗ người xem lần đầu đã ghi muốn bỏ thì có hai kết luận:
- `phải sửa`, nêu tác dụng bị hụt, nếu chỗ đó nằm ở mở phim, một bước ngoặt, cao trào, khoản trả, hoặc kéo dài hết một tập.
- `ghi nhận` trong các trường hợp còn lại.

Không được đổi thành lựa chọn sáng tạo chỉ vì giải thích được chức năng. Luật này nhắm đúng V1 mà không ép mở lỗi cho đủ.

**Ba cổng của thẻ 03 không lập lại ở đây.** QC kịch bản chỉ xét điều cảnh đã viết làm được hoặc làm hỏng.

### 4.3 Script Fix

Mỗi dòng `phải sửa` hoặc `cần xác minh` có nhãn nguồn:

| Nguồn | Khi nào | Xử lý |
|---|---|---|
| `SOURCE=WRITER` | Thiết kế đúng, cảnh làm hụt | Sửa cảnh ở bước 8 |
| `SOURCE=DESIGN`, không chạm Blueprint | Dữ kiện, thứ tự, một lượt của cụm sai | Bước 8 sửa cảnh và thiết kế như hiện nay; người kiểm duyệt đoạn đổi |
| `SOURCE=DESIGN`, chạm Blueprint | Chỉ sửa bộ xương mới hết lỗi | `cần xác minh`; hỏi Owner |
| `SOURCE=IDEA` | Lỗi nằm ở điều IDEA khóa | `cần xác minh`; hỏi Owner |

- **Khóa Blueprint trong `gate.py`:** khối `## STORY BLUEPRINT` khác bản đã qua cổng thiết kế mà không có quyết định của Owner thì cổng đóng. Khoảng 20 dòng code, không tốn token. Chưa có ca nào xảy ra vì chưa kịch bản nào viết từ Blueprint. Tôi vẫn đề xuất, vì người duyệt thay đổi hiện nay cũng là người muốn lỗi được đóng.
- Vẫn một vòng sửa cho mỗi lỗi. Không có điểm số để đuổi.
- Phần còn lại của `S08` giữ nguyên: sửa đúng tầng, không làm mềm, không làm yếu `## Keep`.

### 4.4 Fingerprint cuối

Lấy từ báo cáo QC kịch bản. Bước 9 chép vào `REPORT.md` kèm lệnh `portfolio.py upsert` soạn sẵn. **Không tự ghi vào danh mục**: A2 (phụ lục, điểm 4) yêu cầu Owner xác nhận trước.

---

## 5. File dự kiến sửa

| File | Sửa gì |
|---|---|
| `workflow/stages/05-write.md` | Danh sách đọc, ba mức quyền, câu trung tính về cảnh và thoại, bỏ Phần thể loại. Mục tiêu: không dài hơn 11.176 ký tự hiện tại |
| `workflow/stages/07-script-qc.md` | Fingerprint từ cảnh, so Blueprint, luật đoạn nhạt, nhãn nguồn; bỏ vế DNA và bảng lớp 2 |
| `workflow/stages/08-script-fix.md` | Sửa theo nguồn, không đụng Blueprint, bỏ `bind` |
| `workflow/stages/09-export.md` | Vân tay cuối, đề xuất sáng tạo, bỏ lớp 2 |
| `workflow/qc/GENERAL_QC.md` | Bỏ câu V1 ở §0, G6, §5; không đổi G1–G8 về nội dung |
| `workflow/qc/STATUS_AND_GATES.md` | Nhãn nguồn và luật khoảnh khắc yếu cho QC kịch bản; bỏ "cơ chế DNA kèm số mục" |
| `workflow/WORKFLOW.md`, `CLAUDE.md` | Đổi câu "bước 5–9 chưa chuyển", chỉ sau khi nghiệm thu |
| `tools/dna.py` | `v2_stage_files` nhận `write`, `script_qc`, `fix`. Manifest đã khóa chỉ khai `write`, nên bước sửa dùng chung phần của bước viết bằng code |
| `tools/run.py` | `RETENTION_STAGES`, lời dẫn cho ba bước; bỏ `bound_dna` và nhánh V1; nếu chỉ còn mục chờ Owner thì dừng trước khi gọi bước sửa |
| `tools/gate.py` | Khóa Blueprint; kiểm nhãn nguồn ở báo cáo kịch bản V2 |
| `tests/` | Hai test đang khẳng định bước 5–8 bị chặn (`test_dna_v2.py:136`, `:392`) đổi chiều; test về lời dẫn V1 trong `test_multidna.py`, `test_tools.py` bỏ hoặc sửa theo phần runner bị gỡ; thêm test cho khóa và nhãn. Test về cổng và file của phim V1 giữ nguyên |

**Không sửa:** `genres/`, `genres_next/`, thẻ 00–04, `RETENTION.md`, `portfolio.py`, `mechanics.py`, Seedance, P1–P5. Sáu manifest V2 giữ `approved: false`.

`GENERAL_QC.md` cũng được bước 3 đọc. Vì vậy phải chạy lại một ca kiểm thiết kế đã biết kết quả sau khi sửa, để chắc A5 không đổi. Tôi đã cân nhắc tách riêng phần chỉ dành cho kiểm thiết kế (khoảng 9.500 ký tự) và **không đề xuất**: chỉ tiết kiệm vài xu mỗi phim mà thêm một file.

---

## 6. Context và chi phí

### 6.1 Số đo

Nguồn: `cost_report.py`, giá API quy đổi, không phải tiền thực trả.

| | r040 | r044 | r045 | r042 |
|---|---|---|---|---|
| DNA V1 | 1 | 1 | 1 + 2 bổ trợ | 1 + 2 đồng chi phối |
| Bước viết | $9,40 | $7,20 | $6,29 | $12,72 |
| QC | $6,06 | $5,38 | $6,76 | $7,07 |
| Sửa + kiểm lại | $3,82 | $3,61 | $2,81 | $9,32 |
| **Cộng bước 5–8** | **$19,28** | **$16,19** | **$15,86** | **$29,11** |
| DNA đưa vào bước viết (đọc + dán) | 114 KB | 113 KB | 186 KB | 648 KB |
| DNA đưa vào QC | 143 KB | 143 KB | 176 KB | 352 KB |

Kích thước file V2 (đo, sáu DNA):

| Bước | DNA V2 | Retention | Cộng |
|---|---|---|---|
| Viết, sửa | 1,1–1,6 KB | 2,2 KB | 3,2–3,8 KB |
| QC | 3,8–4,7 KB | 2,2 KB | 6,0–6,9 KB |

Hồ sơ truyện (thiết kế, nhân vật, bảng tập, cơ chế): r044 105 KB, r045 126 KB; thiết kế V2 `s-summer` 61 KB, `s-dance` 47 KB. Phần giảm này là công của A5.

### 6.2 Ước tính

Đơn giá suy từ chính các lượt gọi đã đo (khớp từng lượt trong $0,005), quy đổi byte sang token bằng tỷ lệ đo ở r044.

| | r040 | r044 | r045 | r042 |
|---|---|---|---|---|
| Phần DNA trong bước 5–8 | ≈ $2,4 | ≈ $2,4 | ≈ $2,5 | ≈ $6,6 |
| Tỷ lệ | 13% | 15% | 15% | 23% |

- Nếu mọi thứ khác giữ nguyên, A6 bớt gần hết phần này. Thiết kế V2 ngắn hơn có thể bớt thêm.
- Phần lớn chi phí còn lại là chữ model viết ra và suy nghĩ, A6 không làm giảm.
- QC bắt thêm lỗi sức hút thì bước sửa có thể tốn hơn. Không hứa tổng chi phí sẽ giảm.

---

## 7. Kế hoạch kiểm chứng

Chạy trong bản lab ngoài repo; V2 chỉ được bật trong lab.

### 7.1 Chạy gì

| # | Việc | Vì sao cần | Ước tính |
|---|---|---|---|
| P1 | *The Woman Who Cried Flood* (Bất công – Quả báo), trọn bước 0–9 | DNA có lực kéo về khuôn cũ mạnh nhất. IDEA đã được Owner duyệt ở A3. Thiết kế hiện có chưa chia tập nên phải chạy lại từ đầu | ≈ $19–22 |
| P2 | `s-summer` (Trùng sinh, ấm, không phản diện, có cơ chế), từ bước 5 | Thử rủi ro S1 và vấn đề bảo lưu 1. Thiết kế đã qua cổng ở A5 | ≈ $14 |
| T1 | Đối chứng: lô chứa cao trào của P1 và P2 viết lại bằng thẻ 05 cũ, cùng thiết kế, cùng các tập trước, cùng phần DNA | Tách tác dụng của việc đổi thẻ khỏi tác dụng của thiết kế V2 | ≈ $4 |
| T2 | Một lượt QC trên bản P1 đã cấy bốn thứ: cao trào chuyển sang người giúp; một tập giữa lặp không đổi gì; một màn đám đông làm nhục vô ích; **và một cảnh đối đầu quen thuộc nhưng có ích, không được báo lỗi** | Đo QC bắt đúng và báo nhầm. Phần không cấy cho biết hai người kiểm có thống nhất không | ≈ $5–7 |

Cộng khoảng **$45–50**, gồm cả người đọc mù. Dự phòng: `s-dance` (không DNA, đã qua cổng) chỉ chạy khi P2 cho kết quả lẫn lộn.

Hai kịch bản là mức tối thiểu. Nó đủ để thấy lỗi lớn, không đủ để kết luận cho sáu DNA. HE_THONG, DI_NANG, SINH_TON_TAN_THE và XUYEN_KHONG vẫn chưa có kịch bản.

### 7.2 Đánh giá bằng gì

| Điều cần biết | Cách đo |
|---|---|
| Sức hút, sáng tạo | Hai người đọc mù đọc bản người xem, ghi chỗ muốn bỏ, chỗ đoán trước, ba khoảnh khắc nhớ nhất. **Owner đọc trọn hai kịch bản là phán quyết cuối** |
| Mật độ giá trị | Người đọc mù kể mỗi cảnh đổi điều gì; đếm cảnh không kể được |
| Cảm xúc | Người đọc mù gọi tên cảm xúc ở cao trào và kết, rồi mới so với Payoff Promise |
| Kể bằng hình | Xóa thoại ở cao trào và khoản trả: còn hiểu chuyện gì xảy ra không |
| Đa dạng bộ xương | Vân tay viết từ kịch bản, so với danh mục bằng lập luận thay thế của A5 |
| Bảo toàn Blueprint | Người chưa xem thiết kế viết bảy dòng từ kịch bản; so với bảy dòng đã duyệt |
| Vòng sửa | Số lỗi theo nguồn, số lượt kiểm lại, chỗ sửa làm yếu cảnh |
| Context, token, thời gian | `cost_report.py`, cùng cách đo với bảng 6.1 |

### 7.3 Hai vấn đề bảo lưu từ A5

1. **Trùng sinh kéo về buông kiểm soát.** Blueprint của `s-summer` đã có sẵn cung này. P2 chỉ trả lời Writer và QC có kéo nó mạnh thêm không, không kết luận được DNA gây ra.
2. **Người kiểm chưa thống nhất ở câu 7, 8 của Cổng 1.** Ghi mọi lỗi hạn chót, cái giá hay dữ kiện mà QC kịch bản phát hiện với `SOURCE=DESIGN`: đó là lỗi Cổng 1 đã bỏ lọt. Đây là bằng chứng thật đầu tiên về tác hại của sự thiếu thống nhất này. Không sửa A5 trong A6.

---

## 8. Điều kiện nghiệm thu

1. Có hai kịch bản trọn phim, cổng mở, và **Owner đọc và chấp nhận sức hút của chúng**.
2. Người đọc mù không thấy bản thẻ mới kém bản thẻ cũ ở cả hai lô đối chứng. Nếu kém, trả lại câu chữ cũ của thẻ 05, chỉ giữ phần nạp V2.
3. Bảy dòng viết từ kịch bản khớp Blueprint ở Story Engine, cao trào, lý do thắng và kết thúc; hoặc chỗ lệch đã được khai.
4. P2 không có thêm kẻ phản diện, màn làm nhục hay trừng phạt mà thiết kế không có.
5. QC bắt được ba lỗi cấy và không báo lỗi cảnh hợp lệ.
6. Khối Blueprint không đổi khi không có quyết định của Owner. Mỗi lỗi không quá một vòng sửa.
7. Không thêm bước, agent hay lượt gọi. Tổng chữ của thẻ 05, 07, 08, 09 cùng hai file QC không dài hơn hiện nay.
8. Phim cũ vẫn đọc và mở cổng như trước; `final script.md` và `characters.md` giữ nguyên định dạng; ca kiểm thiết kế chạy lại không đổi kết luận.
9. Toàn bộ test đạt. Đây là điều kiện cần, **không phải bằng chứng kịch bản hay**.

---

## 9. Rủi ro và điều chưa xác minh

- **Chưa có kịch bản V2 nào.** Mọi lợi ích chất lượng ở trên là dự đoán.
- **So từng cảnh mới làm ở hai phim**, mỗi phim một agent đọc. Tôi đã tự đối chiếu các ví dụ nêu ở V3, chưa đối chiếu hết các điểm lệch còn lại. Việc phân loại 34 lỗi do tôi làm tay.
- **Luật đoạn nhạt có thể tạo lỗi giả.** Model đọc mù không phải khán giả. Vì vậy luật chỉ mở vòng sửa ở các vị trí quyết định, và T2 có ca chống báo nhầm.
- **Câu chữ trung tính hơn có thể làm phim đối đầu bớt gắt.** P1 và đối chứng T1 nhằm kiểm đúng điều này.
- **Writer vẫn có thể không khai.** Phương án dựa vào người kiểm so lại, không dựa vào lời khai.
- **Đối chứng chỉ có hai cặp**, cho biết hướng chứ không chứng minh thống kê.
- **Chưa kiểm:** video, diễn xuất, thời lượng thật, số liệu người xem, khâu Seedance với phim V2.
- **Chưa bật V2.** Sau A6 vẫn cần một quyết định riêng của Owner để đổi `approved` và `DNA INDEX.md`.

## Điều cần Owner quyết

1. Duyệt phương án để triển khai, hoặc sửa chỗ nào.
2. Khóa Blueprint bằng máy: đề xuất có.
3. Ý tưởng hay hơn Blueprint: đề xuất ghi lại và báo, không dừng máy.
4. Ngân sách kiểm chứng khoảng $45–50 cho hai kịch bản, đối chứng và bản cấy lỗi.
