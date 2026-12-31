# A2 — Đặc tả mục tiêu: Story Design và DNA · 16/12/2026

**Trạng thái:** A2 APPROVED — Owner duyệt và khóa ngày 16/12/2026, gồm cả addendum ở cuối file. Chỗ nào addendum khác phần trước thì dùng addendum. Chưa sửa code, DNA, prompt hay test. Chưa chạy A3.
**Nền:** A1 đã khóa ở commit `7d6ae98`. Chỗ nào addendum A1 khác phần trước thì dùng addendum.

**Nhãn:** VERIFIED = đọc hoặc đo trực tiếp. INFERENCE = suy luận. NOT VERIFIED = chưa có bằng chứng. Phần thiết kế không mang nhãn vì là đề xuất.

**Viết tắt nguồn:** `GEPA` = GEPA_PIPELINE_PRINCIPLES.md; `WF` = workflow/WORKFLOW.md; `S00`–`S09` = thẻ bước; `GQC` = workflow/qc/GENERAL_QC.md; `BQ`, `BQA`, `BQQ` = DNA V1.3, ADAPTER và chuẩn QC của BATCONG_QUABAO (gọi tắt BCQB); `TS`, `XK`, `HE`, `DN`, `ST` = năm DNA còn lại; `RUN`, `DNAPY`, `GATE` = tools/run.py, dna.py, gate.py; `HB` = Seedance knowledge/DIRECTOR.md.

## Tóm tắt

1. **Story Design sở hữu bộ xương.** Bộ xương nằm trong một khối khoảng một trang, gọi là Story Blueprint, ở đầu `01-story-design.md`. Khối này thay các phần cũ, không cộng thêm.
2. **DNA còn lại một lõi ngắn (CORE).** CORE nói cảm xúc, nhân quả và ý nghĩa của khoản trả. Ví dụ tách riêng. Khâu kiểm, khâu viết và đạo diễn không đọc ví dụ.
3. **QC có ba cổng độc lập** trong hai báo cáo đã có. Một thiết kế đúng DNA vẫn có thể trượt vì trùng khuôn.
4. **Không thêm khâu, lượt gọi hay agent.** Có thêm hai file chữ ngắn: `workflow/RETENTION.md` và `runs/FINGERPRINTS.md`.
5. **Phát hiện mới khi thử dấu vân tay trên 11 phim cũ:** 9/11 phim có cùng một kiểu cao trào là lật đối thủ trước công chúng, tại sự kiện hoặc sân của chính họ. Ở 5/9 phim đó, **chính IDEA đã đòi** sự kiện đó. Vì vậy chỉ sửa DNA là chưa đủ, cần cả cổng Originality (D.5).

---

## A. Kiến trúc mục tiêu tối giản

```
IDEA
 └─► Story Design  ── khóa BLUEPRINT (bộ xương) + cụm, nhân vật, chia tập
       └─► Design QC ── 3 cổng ── FAIL: về Story Design (một vòng sửa đã có)
             └─► Writer ── viết cảnh trong bộ xương
                   └─► Script QC ── 3 cổng ── FAIL: về Writer, hoặc báo lỗi tầng thiết kế
                         └─► Seedance Director ── diễn xuất, hình
                               └─► Compiler ── ghép prompt ─► Render
```

Đây là các bước 0–9 đang có. "Story Design" gồm bước 1, 2 và 4. "Writer" gồm bước 5 và 8.

| Khâu | Quyết định | Được đọc | Không được quyết định | Giao cho khâu sau |
|---|---|---|---|---|
| **Intake** (0) | DNA nào, vai trò nào; điều IDEA đã khóa | IDEA; danh mục DNA; phép thử bản sắc | Cốt truyện; mô típ | `00-intake.md`, `run.json` |
| **Story Design** (1, 2, 4) | Toàn bộ bộ xương: mười trường Blueprint, cụm, nhân vật, chia tập | IDEA; CORE và ANTI-DEFAULTS; Retention; ví dụ của DNA chính khi đã có bản nháp | Đổi điều IDEA đã khóa | `01-story-design.md` (Blueprint ở đầu), `characters.md`, `02-episode-plan.md` |
| **Design QC** (3) | PASS/FAIL ba cổng; lỗi ở đâu | IDEA; thiết kế; CORE và ANTI-DEFAULTS; Retention; dấu vân tay 10 phim gần nhất | Viết lại truyện; đòi một cách thể hiện cụ thể | `qc/design-check.md` |
| **Writer** (5, 8) | Cảnh, lời thoại, hành động, đạo cụ, nhịp | Blueprint; thiết kế; các tập đã viết; Retention; phần payoff và tone của CORE | Đổi Story Engine, Victory Mechanism, Climax, Payoff | `episodes/` |
| **Script QC** (7) | PASS/FAIL ba cổng trên cảnh đã viết; lỗi thuộc thiết kế hay câu chữ | Kịch bản; IDEA; Blueprint; CORE; Retention | Đặt lại câu hỏi thiết kế đã đóng khi không có bằng chứng mới từ cảnh | `qc/script-qc.md` |
| **Seedance Director** | Diễn xuất, khung hình, nhịp trong cảnh | `final script.md`; `characters.md`; phần cảm xúc, biến đổi và tone của DNA chính | Sự kiện, lời thoại, kết quả; thêm mô típ thể loại | Hợp đồng phân đoạn |
| **Compiler** | Ghép chữ đúng định dạng | Output của Director | Nội dung nghệ thuật. Không đọc DNA | Prompt cuối |

Bàn giao Writer → Seedance cần một yêu cầu toàn vẹn. Yêu cầu này chỉ được ghi nhận ở mục L, không giải quyết ở đây.

---

## B. Retention System bản ngắn

Dự kiến ở `workflow/RETENTION.md`. Văn bản đề xuất:

> **Giữ người xem: chín nguyên lý**
>
> Mỗi nguyên lý nói một tác dụng, không nói cách làm. Không phải danh sách phải điền hay thứ tự phải theo.
>
> 1. **Một câu hỏi lớn.** Rất sớm, người xem biết có tình thế nào cần được giải quyết và muốn thấy nó ngã ngũ. Phần mở đặt ra sức kéo thật, không phải thông tin nền.
> 2. **Một mục tiêu đang được theo đuổi.** Người xem luôn nói được nhân vật trung tâm đang cố làm gì, vì sao bây giờ, và mất gì nếu hỏng. Mục tiêu có thể đổi khi tình thế đổi.
> 3. **Mỗi cảnh đổi một điều.** Sau cảnh, ít nhất một thứ khác trước: thế lực, hiểu biết, quan hệ, lựa chọn còn lại hoặc cái giá. Cảnh bỏ đi mà không ai nhận ra thì bỏ.
> 4. **Leo thang bằng cách đổi loại khó khăn.** Lần sau không chỉ là lần trước to hơn. Khi nhân vật đã mạnh, câu hỏi chuyển từ "có thắng không" sang "bằng cách nào", "với giá nào", "ai sẽ bị ảnh hưởng".
> 5. **Trì hoãn phải có ích.** Chờ lâu hơn thì kỳ vọng phải rõ hơn, đắt hơn hoặc đổi hướng. Trì hoãn chỉ để kéo dài là lỗi.
> 6. **Trả từng phần.** Giữa phim có những khoản trả thật, dù nhỏ. Khoản trả khép một điều chờ và thường mở một điều khác. Không bắt mỗi khoản trả gây thêm nguy hiểm.
> 7. **Điểm dừng tập đa dạng.** Có thể dừng ở câu hỏi, quyết định, kết quả, phát hiện, thay đổi quan hệ hay một khoảng lặng có sức nặng. Không lặp một kiểu dừng suốt phim.
> 8. **Nhân vật trung tâm làm nên cao trào.** Kết quả quyết định đến từ lựa chọn hoặc hành động của chính họ, dựa trên điều đã được gieo. Người khác có thể giúp hay thực thi, không làm thay.
> 9. **Khoản trả hoàn thành lời hứa.** Phần kết trả đúng loại cảm xúc phim đã hứa, trả lời câu hỏi lớn và cho thấy điều gì đã khác đi mãi mãi.

Độ dài đo được: **1.633 ký tự** (~980 token ước lượng).

**Ai dùng:** Story Design, Design QC, Writer, Script QC. Intake, Seedance và Compiler không đọc.

**Quan hệ với `GENERAL_QC`:** Retention nói điều cần đạt; các mã G1–G8 nói cách thử. Ba cổng (mục I) dùng lại mã G, không viết tiêu chí lần hai.

### Phần trùng trong năm DNA, sau này gỡ

| Nguyên lý | Đang lặp ở |
|---|---|
| 1 | `TS:77`, `XK:92`, `HE:222`, `DN:112`, `ST:228` |
| 3 | `TS:108`, `XK:138`, `HE:266`, `DN:191`, `ST:268` |
| 4 | `TS:105`, `XK:134`, `HE:262`, `DN:187`, `ST:264`; phần "bằng cách nào" ở `TS:82`, `XK:112`, `HE:250`, `DN:140`, `ST:240` |
| 5 | `TS:97`, `XK:122`, `HE:258`, `DN:175`, `ST:244` |
| 6, 7 | `TS:100`, `XK:126`, `XK:130`, `HE:258`, `DN:181`, `ST:260`; kỳ vọng ngắn và dài ở `TS:90`, `XK:116`, `HE:254`, `DN:159`, `ST:252` |
| 2, 8, 9 | Không có khối riêng trong năm DNA. Đang nằm rải ở `GENERAL_QC` và BCQB (`BQ:410`) |

Các mục chứa phần trùng dài: TS 7.878 · XK 8.769 · HE 4.023 · DN 10.485 · ST 5.129 ký tự (đo). Đây là **trần trên** của phần gỡ được, vì các mục này lẫn cả câu riêng của thể loại.

**Phải ở lại DNA:** `TS:93` (chờ biến cố đã biết trước), `XK:98`, `HE:226`, `DN:122`, và mọi câu nói về quy luật riêng như ký ức, hệ thống, dị năng, khan hiếm. Khi chuyển đổi phải so từng câu. A1 mới đối chiếu theo tên mục và chức năng.

---

## C. Story Blueprint

**Chỗ đặt:** khối `## Story Blueprint` ở đầu `01-story-design.md`, viết tiếng Anh, mục tiêu 2.000–3.500 ký tự. Không có file hay schema mới.

**Thay cho:** phần 1 (lời hứa thành động cơ), phần 7 (cách trả của từng cụm; cột trả nhập vào bảng cụm ở phần 4), và toàn bộ `## DNA` gồm bản đồ lời hứa và dòng `DNA-USE`. Ở 8 phim đo được, riêng `## DNA` dài 12.150–29.368 ký tự (VERIFIED). Blueprint ngắn hơn phần nó thay.

| Trường | Định nghĩa | Story Design khóa | Writer tự do | QC kiểm tác dụng |
|---|---|---|---|---|
| **Central Question** | Câu hỏi người xem mang theo từ đầu đến cuối | Câu hỏi, và thời điểm nó xuất hiện | Cách làm nó hiện ra trong cảnh mở | Sau khoảng nửa phút, người xem có nói lại được không? Phần kết có trả lời không? |
| **Protagonist Goal** | Điều nhân vật cố đạt; điều họ thật sự cần | Mục tiêu, lý do lúc này, cái mất nếu hỏng | Cách họ nói hoặc giấu mục tiêu | Họ có hành động vì nó, hay chỉ bị đẩy đi? |
| **Story Engine** | Cơ chế sinh ra tình huống mới suốt phim: hành động nào gây hệ quả nào, và vì sao lặp lại mà không nhàm | Vòng nhân quả trong 1–3 câu | Từng tình huống cụ thể | Bỏ động cơ này đi phim có còn chạy không? Còn thì chưa có động cơ |
| **Conflict Mechanism** | Vì sao lực cản phải cản, và họ đổi cách cản ra sao | Lợi ích của lực cản; các loại áp lực khác nhau | Lời, chiến thuật tại chỗ, nhân vật phụ | Áp lực có đổi loại, hay chỉ to hơn? |
| **Major Turns** | 4–6 thay đổi không quay lại được | Mỗi lượt một câu: cái gì đổi, do ai làm | Diễn lượt đó ở đâu, bằng gì | Mỗi lượt có là hệ quả của lượt trước không? |
| **Victory Mechanism** | Thứ thật sự làm thay đổi kết quả, và nó được gieo ở đâu | Cơ chế; chỗ gieo; vì sao lực cản không chặn được | Vật, câu nói, cách lộ ra | Người xem có hiểu vì sao thắng không? Có phải của nhân vật chính không? |
| **Climax Decision/Action** | Lựa chọn hoặc hành động của nhân vật trung tâm ở điểm quyết định, và cái giá | Lựa chọn, cái giá, ai chịu tác động | Dàn cảnh, đối đáp, phản ứng | Thay bằng người khác thì kết quả có đổi không? Không đổi là thiếu agency |
| **Payoff Promise** | Cảm giác người xem được hứa, và điều kiện coi là đã trả | Loại cảm xúc; khoản phải trả; cảm giác còn lại | Hình thức trả | Khoản trả có đúng loại và đủ sức nặng không? |
| **Emotional Transformation** | Người xem và nhân vật đi từ trạng thái nào tới trạng thái nào | Điểm đầu, điểm cuối, điều làm nó đổi | Dấu hiệu nhìn thấy được | Có thấy sự thay đổi qua việc làm không? |
| **Story Fingerprint** | Bảy dòng ở mục D | Bảy dòng, viết bằng chức năng | Không áp dụng | So với 10 phim gần nhất |

**Phim có nhiều DNA:** thêm một dòng `Secondary pressure:` trong Conflict Mechanism (mục H). Không có bảng riêng.

**Không phải outline:**
- Mỗi trường 1–3 câu; Major Turns tối đa 6 dòng. Blueprint không ghi số tập, lời thoại hay đạo cụ, trừ khi IDEA khóa.
- Cụm và chuỗi lượt vẫn ở phần 4–5 của thiết kế, và vẫn là chức năng, không phải cảnh viết sẵn. Quyền đổi cách làm của Writer ở `S05:11` giữ nguyên.
- Blueprint phải khớp với cụm. Khi vòng sửa đổi bộ xương, Blueprint được sửa trước.

**Mẫu minh họa.** Dựng lại từ thiết kế r045 để thử độ dài, không phải thiết kế lại phim:

> **Central Question:** Can a man who died alone earn a place in a family that has every reason to refuse him, before the last thing they own is sold as scrap?
> **Protagonist Goal:** Keep the wood and the shop past the creditor's deadline by turning both into paid work. What he needs, and cannot buy, is to be let in.
> **Story Engine:** He alone sees value where everyone sees junk. Each time he proves it, the proof buys one more step of time and trust, and puts something larger at risk.
> **Conflict Mechanism:** The creditor profits only if the family stays poor, so every success makes him change tools: ridicule, temptation, debt, then splitting the partners. *Secondary pressure:* wounds left by the man whose life he now lives, which he must answer for without having caused them.
> **Major Turns:** (1) He stops the sale on a claim nobody believes. (2) The first finished piece proves him right to one person. (3) He refuses the easy way back to who he was. (4) His wife makes the decision that frees the shop. (5) The partners hold when the buyer tries to divide them. (6) The rival's own hoard becomes worthless to him.
> **Victory Mechanism:** Finished work plus a partner who will not be split off. He knows this buyer's playbook because it was once his own; the partner is what he never had.
> **Climax Decision/Action:** He lets his partner hold the line instead of closing the deal alone.
> **Payoff Promise:** The warmth of being chosen, and the quiet pleasure of being right. Paid when the door that was shut is left open for him.
> **Emotional Transformation:** Viewer: from pity and doubt to pride. Hero: from earning alone to belonging.
> **Story Fingerprint:** *Opening:* an outcast blocks a bad sale. *Engine:* unseen value, proven step by step. *Conflict:* a creditor who needs them poor changes tools. *Reversal:* the person he once overpaid for is his own partner. *Climax action:* trusting a partner in a negotiation. *Victory:* proven work plus loyalty. *Ending:* admitted to a home.

Độ dài đo được: **1.994 ký tự**.

---

## D. Story Fingerprint

### D.1. Bảy chiều

| Chiều | Câu phải trả lời |
|---|---|
| Opening mechanism | Điều gì xảy ra với ai khiến người xem ở lại? |
| Story Engine | Hành động nào lặp lại và sinh ra hệ quả mới? |
| Conflict mechanism | Lực cản được lợi gì và cản bằng cách nào? |
| Reversal | Hiểu biết hoặc thế lực đổi chiều nhờ điều gì? |
| Climax action | Nhân vật trung tâm làm gì, trong kiểu tình thế nào? |
| Victory mechanism | Vì sao việc đó làm đổi được kết quả? |
| Ending/payoff experience | Người xem ra về với cảm giác gì, về điều gì? |

Trọng tâm là ba chiều **Story Engine, Climax action, Victory mechanism**.

### D.2. Cách viết

- Công thức: *vai chức năng – làm gì – điều gì đổi*. Mỗi chiều tối đa khoảng 15 từ.
- Không ghi nghề, thành phố, giới tính, sắc tộc, tuổi, tên đồ vật hay ngành. Đó là vỏ.
- Phép thử: đổi hết nghề, nơi chốn và đồ vật, dòng đó còn đúng không? Còn đúng thì viết đúng.

### D.3. Cách QC phát hiện "khác vỏ, cùng ruột"

Làm trong Design QC, cùng phiên và cùng báo cáo:

1. Người kiểm **tự viết** dấu vân tay từ thiết kế trước khi đọc dòng của người thiết kế. Nhờ vậy người thiết kế không thể đổi chữ để né trùng.
2. Đặt cạnh danh sách khoảng 10 phim gần nhất, ghi từng chiều: giống, gần giống hay khác.
3. Với phim gần nhất về ruột, kể cả hai bằng ba câu không có vỏ. Một người đọc có phân biệt được hai phim không?
4. Kết luận:

| Kết quả | Xử lý |
|---|---|
| Giống cả ba chiều trọng tâm, hoặc giống từ 5/7 chiều với cùng một phim | **FAIL**, về Story Design |
| Một giá trị của Climax action hoặc Victory mechanism đã có ở từ 4/10 phim gần nhất, và IDEA không đòi | **FAIL** vì mòn khuôn, về Story Design |
| Trùng ở chiều mà IDEA đã khóa | Không tính là lỗi của thiết kế. Story Design phải tạo khác biệt ở các chiều còn mở |
| IDEA khóa cả ba chiều trọng tâm và trùng phim cũ | Hỏi Owner một câu theo cơ chế hiện có, vì đây là quyết định về IDEA |
| Còn lại | PASS, ghi phim gần nhất và điểm khác chính |

Các ngưỡng 3 chiều, 5/7 và 4/10 là **điểm khởi đầu**, cần chỉnh sau A3. Chúng giúp người kiểm nhất quán và không thay cho bước 3.

### D.4. Lấy dấu vân tay cũ ở đâu

Một file chữ `runs/FINGERPRINTS.md`, mỗi phim một khối bảy dòng. Bước 9 (xuất) chép khối của phim vào cuối file. Runner dán 10 khối mới nhất vào lời giao Design QC, như đang dán danh mục DNA.

| Vì sao cần một file | Bằng chứng |
|---|---|
| Runner chặn mọi lượt gọi đọc thư mục phim khác, và nên giữ nguyên | `RUN:504` |
| Phim cũ không có khối này, thiết kế của chúng đã niêm phong nên không chèn được | Cơ chế `.gate/` |
| `runs/` lẫn lượt thử nghiệm và lượt chạy lại; phải chỉ tính phim thật | Ví dụ r039 và r041 cùng một IDEA |

**Story Design không được xem danh sách trước.** Người thiết kế dễ bám vào phim cũ. Khi bị FAIL, vòng sửa mới nhận đúng khối bị trùng.

### D.5. Thử khả thi trên 11 phim cũ

Nguồn: dòng cụm, dòng khoản trả và dòng tập 1 trong thiết kế (VERIFIED). Cách tóm và xếp nhóm là INFERENCE của tôi. r039 và r041 tính là một phim.

| Phim | Story Engine | Cao trào | Cơ chế thắng | IDEA đòi sự kiện công khai đó? |
|---|---|---|---|---|
| r031 | Yêu người mình định phản bội | Lật đối thủ trước người mua, đúng căn phòng cũ | Hiểu biết nghề + lời ghi lại của đối thủ | Không thấy |
| r032 | Yêu người mình định phản bội | Lật đối thủ trong cuộc bỏ phiếu, đúng phòng khiêu vũ cũ | Hợp đồng và bản ghi của đối thủ | Không thấy |
| r035 | Sự chăm sóc che việc lấy cắp công sức | Lật đối thủ tại buổi trình diễn của họ | Tay nghề + băng ghi của đối thủ | Không thấy |
| r036 | Trả tiền để giấu mẹ, rồi nhận lại mẹ | Lật tại đám cưới mà đối thủ dùng để đổi chác | Giấy tờ của mình + lựa chọn của con | Có |
| r037 | Khôi phục thứ người khác phải cần | Lật tại chính phòng mình từng bị đuổi | Phơi kho giấu; đám đông đổi phe | Không |
| r038 | Trả lại tài năng bị lấy | Lật trên sân khấu của đối thủ | Người bị lấy đòi lại + đồng phạm khai | Có |
| r039 | Rút hỗ trợ, mỗi đòn ép tự hại người ép | Tòa và lời khai | Lời khai + đối thủ tố nhau | — |
| r040 | Rút công sức, kẻ bám sụp dần | Lật tại buổi giới thiệu của đối thủ | Dấu tay nghề + câu hỏi khiến họ tự buộc tội | Có |
| r042 | Nghe được nạn nhân, dò ra hệ thống | Lật tại gala của đối thủ | Công cụ của đối thủ quay lại chống họ | Có |
| r044 | Chủ thật im lặng trong khi kẻ khác khoe | Lật tại buổi ra mắt của đối thủ | Nhân chứng + giấy tờ của mình | Có |
| r045 | Thấy giá trị người khác bỏ, dựng dần | Để đối tác giữ vững trong đàm phán | Sản phẩm mẫu + lòng trung thành | — |

**Đọc kết quả**
- **9/11 phim có cùng kiểu cao trào.** Cả chín có BCQB là DNA chính hoặc đồng chi phối (VERIFIED về vai trò). Hai phim không có kiểu này: r039 cũng có BCQB đồng chi phối, r045 có BCQB bổ trợ. Vì BCQB giữ vai trò đó ở 10/11 phim, bảng này **không tách được** ảnh hưởng của DNA khỏi thói quen của IDEA hay của model. Bằng chứng DNA thêm mô típ vẫn là các chuỗi r040, r042 và r045 trong A1.
- **5/9 phim do IDEA đòi:** r036 (`input.md:113`), r038 (`input.md:35`), r040 (`input.md:75`), r042 (`input.md:129`), r044 (`input.md:75`). Phần tự thiết kế chọn là r031, r032, r035, r037.
- **r031 và r032 trùng cả ba chiều trọng tâm.** Theo luật ở D.3, r032 sẽ FAIL dù đúng DNA. Thời đó không có cổng nào hỏi câu này: `GQC:121` coi tình tiết quen thuộc là hợp lệ, và BCQB ghi «Mô típ quen và kết quả dễ đoán không phải lỗi» (BQQ:9).
- **r040 và r044 gần trùng:** cao trào và lớp thắng giống nhau, động cơ khác một bậc. Đây là ca cần người kiểm lập luận, không máy móc đếm được.
- Chưa có dữ liệu người xem. Không kết luận được trùng khuôn đã làm giảm lượt xem hay ảnh hưởng YPP.

---

## E. Cấu trúc DNA mục tiêu

```
1. CORE                  lời hứa · quy luật biến đổi · nhân quả riêng · ý nghĩa payoff · ranh giới
2. OPTIONAL EXPRESSIONS  ví dụ, dữ liệu phim nguồn, mô típ
3. ANTI-DEFAULTS         lựa chọn đầu tiên dễ mòn của thể loại này
4. STAGE VIEWS           khâu nào đọc phần nào
```

| Phần | Chứa gì | Thẩm quyền | Cỡ mục tiêu |
|---|---|---|---|
| **CORE** | Câu nói về tác dụng và nhân quả | Bắt buộc về **chức năng**. QC chỉ dẫn phần này | Cùng ANTI-DEFAULTS ≤ 6.000 ký tự |
| **OPTIONAL** | Các cách thể hiện đã biết | Không có. Không được dẫn làm căn cứ ghi lỗi | Không giới hạn, vì không nạp mặc định |
| **ANTI-DEFAULTS** | 5–8 phương án thường bị lấy theo quán tính | Câu hỏi "vì sao phim này cần nó?". Không phải lệnh cấm | Trong phần trên |
| **STAGE VIEWS** | Một câu trỏ tới `manifest.json` | Bảng nạp nằm ở manifest; DNA không chép lần hai | 1–3 dòng |

### E.1. Phép thử "có phải CORE không"

Thay lần lượt **người làm, đồ vật, nơi chốn, thứ tự, hình thức** trong câu đó:
- Cảm xúc và nhân quả vẫn còn → phần bị thay là ví dụ. Giữ nguyên lý ở CORE, chuyển chi tiết sang OPTIONAL.
- Cảm xúc hoặc nhân quả mất → câu đó thuộc CORE.

| Câu hiện nay | Sau phép thử |
|---|---|
| «Nhân vật chính phải chủ động thực hiện hành động quyết định» (BQ:410) | CORE. Thay người làm là mất tác dụng |
| «Luôn gắn hành vi sỉ nhục với một đồ vật hoặc hành động cụ thể» (BQ:119) | CORE: "bất công phải nhìn thấy được". Đồ vật: OPTIONAL |
| «phải vận hành như một chuỗi phản ứng dây chuyền gồm 7 mắt xích liên hoàn» (BQ:169) | Gỡ. Phần đúng đã ở Retention nguyên lý 3 |
| «Ranh giới nhân quả giữa hai kiếp» (TS:163) | CORE. Quy luật riêng của thể loại |

### E.2. Viết ví dụ để AI không hiểu thành beat

- Mỗi chức năng có **ít nhất ba cách khác hẳn cơ chế**, trong đó ít nhất một cách không ồn ào hoặc không công khai.
- Viết theo mẫu "có phim làm X để đạt Y". Không dùng "phải", "luôn", "lập tức". Không đánh số thứ tự, không nối bằng mũi tên.
- Không gộp ba vai hoặc ba bước vào một ví dụ.
- Đầu phần ghi một lần: "Không ví dụ nào là yêu cầu. Thiếu ví dụ không phải lỗi."
- Chỗ chắn thật sự là **không nạp**. QC, Writer và Director không nhận phần này nên không thể đòi theo nó.

### E.3. Danh sách "lỗi"

| Loại lỗi đang ghi | Cách xử lý |
|---|---|
| Nêu mất tác dụng (ví dụ kiến thức vô hạn không căn cứ) | Giữ, viết thành câu hỏi về tác dụng trong CORE |
| Nêu thiếu một mô típ | Gỡ |
| Trùng Retention hoặc `GENERAL_QC` | Gỡ khỏi DNA |

Mẫu tốt sẵn có là cột "Không được suy thành luật" của HE_THONG (A1, addendum điểm 1).

### E.4. Giữ bản sắc mà không giữ outline ẩn

- CORE trả lời: "Bỏ điều gì thì phim không còn thuộc thể loại này?" Mẫu là phép thử ở `TS:41`.
- CORE **không** nói: phim mở thế nào, có mấy bước, ai chứng kiến, thắng bằng gì, phạt ra sao.
- Phép thử cuối: từ CORE của một DNA phải phác được **ba Blueprint có ba chiều trọng tâm khác nhau**. Không làm được thì trong CORE còn outline ẩn.

Câu thẩm quyền mới, đặt ở đầu mỗi DNA và thay luật ngày 22/11/2026, dùng nguyên văn quyết định 6 của Owner:

> DNA bắt buộc ở CORE, quy luật nhân quả và chức năng biến đổi. Không bắt buộc phải tái hiện đúng từng chủ thể, hành vi, đồ vật, địa điểm, thứ tự hoặc hình thức trong ví dụ. Phương án khác đạt cùng tác dụng hoặc tốt hơn không bị coi là lệch DNA.

---

## F. BCQB pilot view cho A3

**Chỉ dùng cho A3.** Không thay V1.3, không vào registry, chưa phải V2. Văn bản:

> **BẤT CÔNG – QUẢ BÁO · bản nhìn thử nghiệm A3**
>
> Bắt buộc là tác dụng và nhân quả dưới đây, không phải một cách thể hiện. Phương án khác đạt cùng tác dụng hoặc tốt hơn là đúng DNA.
>
> **1. Lời hứa cảm xúc**
> Người xem chứng kiến một người bị đối xử bất công, hiểu cái giá của việc đó, và tin rằng nó sẽ không bị bỏ qua. Phim giữ họ bằng sự căng của điều chưa được sửa, rồi giải tỏa khi thực tế buộc người gây ra phải đối mặt với việc mình đã làm.
>
> **2. Quy luật biến đổi**
> - *Bất công có lý do.* Người gây ra được lợi một điều cụ thể và tin rằng mình an toàn hoặc có quyền. Việc họ làm phải hợp lý với lòng tham, nỗi sợ hay niềm tin của họ.
> - *Niềm tin sai có hậu quả.* Họ đánh giá sai người, sai giá trị hoặc sai tình thế. Chính vì tin sai mà họ tự đi những bước dẫn tới mất mát.
> - *Chịu đựng có lý do.* Nhân vật trung tâm đang bảo vệ một điều đáng giá, hoặc chưa đủ điều kiện hành động. Người xem phải hiểu vì sao họ chưa đáp trả.
> - *Cái giá đổi loại.* Mỗi vòng chạm vào một điều khác hoặc sâu hơn, và mỗi lần đáp trả làm thế đổi thật.
> - *Từ chịu đựng sang chủ động là một lựa chọn.* Nhân vật trung tâm tự quyết định và chấp nhận cái giá. Người khác có thể giúp, làm chứng hay thực thi; không ai làm thay bước quyết định.
>
> **3. Ý nghĩa của khoản trả**
> - Người gây ra mất chính điều họ có được nhờ bất công, và mất vì việc họ đã làm, không vì may rủi.
> - Sự thật đến được người cần biết, và làm họ cư xử khác đi. Đó có thể là một người.
> - Nhân vật trung tâm lấy lại giá trị, vị thế hoặc quyền tự quyết, và không quay về sự sắp đặt cũ.
> - Cảm giác cuối là nhẹ lòng và đáng, không chỉ hả giận.
>
> **4. Ranh giới tone**
> - Đối đầu được phép sắc và người gây hại được phép tàn nhẫn. Không làm họ dễ thông cảm chỉ để phim hiền hơn.
> - Hậu quả tương xứng với điều đã làm. Không nhẹ đến mức vô nghĩa, không kéo dài sự hành hạ để thỏa mãn.
> - Tha thứ là một lựa chọn có giá của nhân vật, không xóa hậu quả.
> - Không giữ nhân vật trong đau khổ khi nó không còn làm gì đổi.
>
> **5. Đừng lấy làm mặc định**
> Các phương án sau không bị cấm. Chỉ dùng khi IDEA đòi, hoặc khi nói được vì sao truyện này cần nó hơn một cách khác.
> - Mở phim bằng việc làm nhục ai đó trước đám đông.
> - Nhân vật phụ chỉ có việc hùa theo kẻ mạnh.
> - Lật đối thủ ngay tại sự kiện của họ, trước đúng những người họ cần.
> - Thắng nhờ thân phận, tài sản hay quyền lực được giấu kín.
> - Thắng nhờ bằng chứng hoặc bản ghi xuất hiện đúng lúc.
> - Chứng minh hậu quả bằng bắt giữ, cầu xin hoặc những kẻ xấu quay sang hại nhau.
> - Trả đũa bằng cách lặp lại y nguyên vật hay câu nói cũ.

Độ dài đo được: **2.520 ký tự** (~1.520 token ước lượng). V1.3 cùng adapter là 80.121 ký tự.

**Nguồn:** phần 1–4 rút từ bảng Tầng 1 (`BQ:33`–`BQ:37`), `BQ:83` (hợp lý của lòng tham), `BQ:410` (agency) và Part III (`BQ:571`–`BQ:597`), phần vốn đã viết theo chức năng và ghi «Không áp đặt đạo cụ, địa điểm» (BQ:597).

| Anti-default | Bằng chứng |
|---|---|
| Làm nhục trước đám đông | `BQ:119`, `BQ:268`; phần mở của r031, r032, r035, r037, r040, r044 (D.5) |
| Người hùa | A1 O1, O2; chuỗi r045 |
| Lật tại sự kiện của đối thủ | Nơi chốn mẫu: A1 O7. Tần suất 9/11: bảng D.5, **mới ở A2** |
| Thân phận, quyền lực giấu kín | A1 O5; r040 |
| Bằng chứng, bản ghi đúng lúc | Cơ chế thắng của r031, r032, r035 (D.5), **mới ở A2** |
| Bắt giữ, cầu xin, cắn xé | A1 O6, R3; chuỗi r040 và r042 |
| Lặp lại đồ vật | A1 O4 |

**Rủi ro cần quan sát ở A3:** liệt kê mô típ, dù để tránh, vẫn có thể gợi chúng. Nếu A3 cho thấy điều đó thì rút phần 5 khỏi khâu thiết kế và chỉ giữ cho người kiểm.

---

## G. Stage Views

Cỡ DNA tính bằng ký tự, cho phim một DNA. "Nay" lấy từ r044 (A1 G1, đo), trừ chỗ ghi khác. "Đích" là mức thiết kế, chưa chạy thử.

| Khâu | Phần DNA được đọc | Ví dụ? | Retention? | Mức quyền lực của DNA | Giới hạn | Nay → đích |
|---|---|---|---|---|---|---|
| **Intake** | Danh mục và phép thử bản sắc | Không | Không | Chọn thể loại và vai trò | Không gợi ý cốt truyện | Danh mục 14.158 + adapter 13–21 nghìn → danh mục + ~2.500 |
| **Story Design** | CORE + ANTI-DEFAULTS của main | **Chỉ khi cần**, chỉ của main, sau khi đã nháp ba chiều trọng tâm | Có | Bắt buộc về chức năng | Ví dụ là gợi ý. Không có `DNA-USE` | 82.709 → ≤ 6.000, mở thêm ví dụ ≤ 8.000 |
| *Chia tập* | Không. Dùng Blueprint và cụm | Không | Có | Không | Không có cột `DNA (mục)` | 82.709 → 0 |
| **Design QC** | CORE + ANTI-DEFAULTS | Không | Có | Căn cứ ghi lỗi chỉ là CORE | Không đòi hình thức. ANTI-DEFAULTS chỉ để đặt câu hỏi | 109.076 → ≤ 6.000 |
| *Sửa thiết kế* | Như Story Design, không mở ví dụ | Không | Có | Như trên | Sửa đúng tác dụng bị nêu | 82.709 → ≤ 6.000 |
| **Writer** | Phần payoff và tone của CORE main | Không | Có | Hướng cảm xúc; Blueprint mới là chỉ dẫn | Không có "đoạn DNA của tập" | 82.709 → ~730 (đo trên F, phần 3–4) |
| **Script QC** | CORE | Không | Có | Như Design QC | Không chấm lại thiết kế | 109.076 → ≤ 6.000 |
| **Seedance Director** | Lời hứa, biến đổi nhân vật, tone của main | Không | Không | Kiến thức, không phải luật (`HB:16`) | Không thêm sự kiện. **Chỉ làm sau khi P5 xong** | 67.730–70.586 mỗi phiên (r045) → ~2.000–3.000 |
| **Compiler** | Không | Không | Không | Không | — | 0 → 0 |

**Cách thực hiện mà không thêm cơ chế lớn**
- `manifest.load_at` đã có bảng nạp theo khâu và đã cắt được trích nguyên văn (`DNAPY:56`). Cần thêm khóa cho CORE và ANTI-DEFAULTS, và gỡ các khóa cũ.
- Phía Seedance đã đọc được theo khoảng dòng cho DNA bổ trợ. Cùng cách đó áp được cho DNA chính.
- "Chỉ khi cần" nghĩa là lời giao việc ghi đường dẫn phần ví dụ mà không bắt đọc. Log sẽ cho thấy nó có được mở hay không.

**Adapter và chuẩn QC riêng**
- Tiêu chí vai trò và phép thử bản sắc của adapter chuyển sang phần Intake. Phần còn lại được CORE, thẻ bước và ba cổng thay thế.
- Chuẩn QC riêng của BCQB không dùng cho DNA dạng mới. Lý do: nó chấm điểm tổng, và có hàng 15 điểm cho "Nhóm xã hội" (`BQQ:129`), tức thưởng một mô típ. Năm DNA kia vốn không có chuẩn riêng.

---

## H. Multi-DNA mới

| Vai trò | Được quyết định | Đưa vào thiết kế bằng | Không được |
|---|---|---|---|
| **main** (đúng 1) | Biến đổi cảm xúc trung tâm, ý nghĩa payoff, ranh giới | CORE + ANTI-DEFAULTS; ví dụ mở được khi cần | Tự thêm mô típ bề mặt |
| **co-dominant** (thường 0–1) | **Đúng một** áp lực hoặc xung đột phụ | Design đọc CORE của nó **một lần**, viết một dòng `Secondary pressure:`. Các khâu sau chỉ dùng dòng đó | Có cao trào, khoản trả hay danh sách cụm riêng |
| **supporting** (thường 0–2) | Màu sắc hoặc góc nhìn | Đoạn tone của CORE, ≤ 600 ký tự | Thêm sự kiện, nhân vật hay khoản trả |

**Một áp lực hợp lệ** nói được ba ý trong một câu: ai hoặc điều gì gây áp lực, nhắm vào đâu của nhân vật trung tâm, và làm lựa chọn chính khó hơn thế nào. Nếu bỏ nó đi mà cao trào vẫn dễ như cũ thì đó là tone, không phải đồng chi phối.

**Mâu thuẫn:** Owner → IDEA → CORE của main → áp lực của co-dominant → tone của supporting. Vai trò thấp hơn nhường. Chỉ hỏi Owner khi giữ IDEA buộc phải bỏ CORE của main.

**Khi IDEA đòi nhiều hơn một áp lực phụ:** dùng thêm một đồng chi phối, mỗi DNA vẫn một dòng. Điều IDEA hứa luôn được theo dõi bằng bảng cam kết IDEA, không cần DNA bảo vệ. Vì vậy hạ vai trò một DNA không làm mất lời hứa của IDEA.

**Chặn cộng dồn:** chỉ main có ví dụ được mở. Co-dominant và supporting không có đường nào đưa phần OPTIONAL vào context.

**Trần nạp ở Story Design:** main ≤ 6.000 (+ ≤ 8.000 ví dụ), mỗi co-dominant ≤ 6.000, mỗi supporting ≤ 600 ký tự. r042 (1 main, 2 đồng chi phối) nay nạp 242.221.

### H.1. Version và hash

**Đã kiểm, chỉ đọc (VERIFIED):** với 14 lượt chạy r030–r045 có `run.json`, mọi DNA và chuẩn QC đã ghi đều còn đúng file theo sha256 trong `genres/`. Adapter của phim từ r038 trở đi cũng còn. Adapter bản cũ của r030–r037 không còn trong `genres/` hay git, nhưng còn bản sao đúng hash ở các thư mục checkpoint trong `docs/` (ví dụ `docs/checkpoint_p5_20261205/`), vốn chưa được git theo dõi.

**Một bẫy phải tránh (VERIFIED trong code):** `use_pins` chỉ khóa file DNA (`DNAPY:125`). Khi phim cũ dùng DNA bản cũ, `load_pack` mượn **manifest hiện hành** để dựng bảng nạp (`DNAPY:181`). Nếu manifest hiện hành đổi sang dạng mới ngay tại chỗ, phim cũ sẽ nạp DNA cũ theo bảng nạp mới. Kết quả không còn giống lúc phim được làm.

**Quy tắc:**
1. DNA dạng mới ở **thư mục riêng**, có manifest riêng. Không sửa file cũ.
2. Chọn manifest theo file DNA mà phim đã khóa: sửa một chỗ trong `load_pack`, dùng hash đã có trong `run.json`.
3. Trước khi chuyển production, gắn git tag cho thẻ bước và công cụ, và đưa adapter cũ của r030–r037 vào chỗ git theo dõi.
4. Muốn chạy tiếp một phim dạng cũ thì dùng đúng tag đó. Thẻ bước mới không mang hai nhánh luật.
5. Chỉ chuyển production khi **cả sáu DNA** đã có dạng mới và được Owner duyệt. Tránh một phim trộn DNA cũ với DNA mới.

---

## I. Ba cổng QC

Ba cổng nằm trong báo cáo `design-check.md` và `script-qc.md` đã có. Mỗi cổng PASS hoặc FAIL riêng. Không có điểm tổng.

**Ghi kết quả:** một câu trượt thành một mục `phải sửa` với `Hụt:` và mã tương ứng. Cơ chế cổng hiện tại đã giữ cổng đóng khi còn mục này và không giới hạn chữ sau `Hụt:`, nên không cần sửa `gate.py` (đọc code, chưa chạy thử). Đầu báo cáo có ba dòng: tên cổng, PASS/FAIL, mã mục.

**Giới hạn:** máy không kiểm được trường hợp người kiểm ghi FAIL mà quên tạo mục. Thẻ bước phải nói rõ mỗi FAIL có ít nhất một mục.

### Cổng 1 — Story Quality / Retention (`Hụt: G…`)

| # | Câu hỏi | FAIL khi | Tầng lỗi → trả về |
|---|---|---|---|
| 1 | Người xem lần đầu có nói được câu hỏi lớn và mục tiêu không? | Không nói được, hoặc chỉ nói được bối cảnh | Trường Blueprint → Design; cảnh mở → Writer |
| 2 | Có động cơ tự sinh tình huống không? | Các cụm đổi chỗ cho nhau mà phim không đổi | Design |
| 3 | Khó khăn có đổi loại không? | Các vòng giữa chỉ lặp cùng một kiểu ép hoặc mất | Design |
| 4 | Mỗi cảnh có đổi một điều và có khoản trả giữa đường không? | Có đoạn bỏ đi không ai nhận ra, hoặc chờ dài không được trả gì | Cụm → Design; cảnh → Writer |
| 5 | Cao trào có do nhân vật trung tâm làm nên, bằng điều đã gieo không? | Thay người khác vẫn vậy, hoặc lời giải xuất hiện lần đầu ở cuối | Design; riêng lỗi gieo trong cảnh → Writer |
| 6 | Khoản trả có đúng loại cảm xúc đã hứa và CORE của main không? | Trả bằng loại khác, hoặc chỉ báo lại kết quả | Design; diễn quá mỏng → Writer |

Câu 6 là chỗ **duy nhất** chấm DNA. Câu hỏi là "tác dụng có còn không", không phải "vế có khớp không".

### Cổng 2 — Originality / Portfolio (`Hụt: ORIGINALITY`)

| # | Câu hỏi | FAIL khi | Trả về |
|---|---|---|---|
| 1 | Bỏ vỏ đi, phim này có trùng ruột với một phim gần đây không? | Theo bảng D.3 | Design |
| 2 | Cao trào hoặc cơ chế thắng có mòn trong danh mục không? | Đã có ở từ 4/10 phim và IDEA không đòi | Design |
| 3 | Mỗi anti-default được dùng có lý do riêng của truyện không? | Lý do áp được cho mọi phim cùng thể loại | Design |
| 4 | Điều chỉ IDEA này mới có được có nằm trong động cơ và cao trào không? | Nó chỉ là bối cảnh hoặc nghề nghiệp | Design |
| 5 | Cảnh đã viết có rơi về khuôn quen mà thiết kế không có không? *(chỉ Script QC)* | Writer thêm mô típ làm hai phim giống nhau | Writer |

Ở Script QC, câu 1–4 không chấm lại trừ khi thiết kế đã đổi. "Đúng DNA" không phải lời bào chữa cho cổng này.

### Cổng 3 — YPP Risk (`Hụt: YPP`)

Căn cứ: [chính sách kiếm tiền của YouTube](https://support.google.com/youtube/answer/1311392?hl=en), đọc ngày 16/12/2026. Trang này yêu cầu nội dung không được «mass-produced, generic, repetitive, or manipulative», và nói người duyệt xem cả kênh: chủ đề chính, video mới nhất, video nhiều lượt xem, tiêu đề và ảnh bìa. Các câu hỏi dưới đây là **cách suy ra của dự án**, không phải tiêu chí của YouTube.

| # | Câu hỏi | FAIL khi | Trả về |
|---|---|---|---|
| 1 | Cảnh sỉ nhục hoặc đau khổ có làm truyện đổi không? | Từ lần thứ hai, điều duy nhất thay đổi là nhân vật đau hơn | Design; kéo dài trong cảnh → Writer |
| 2 | Bỏ phần gây sốc đi thì còn truyện không? | Không còn mục tiêu, lựa chọn hay quan hệ nào giữ người xem | Design |
| 3 | Cảm xúc có được kiếm bằng điều người xem đã thấy không? | Phim ép phản ứng bằng thông tin giả, bệnh tật, trẻ em hay cái chết không có vai trò nhân quả | Design hoặc Writer, theo chỗ lỗi |
| 4 | Sự khó chịu có đổi thành giá trị gì không? | Hết phim chỉ còn bực bội: không hiểu thêm, không nhẹ lòng, không có thay đổi đáng xem | Design |
| 5 | Phim có thay thế được cho một phim khác của kênh không? | Cổng 2 câu 1 hoặc 2 đã FAIL | Design; dùng chung mục với Cổng 2, không ghi hai lần |

**Không phải lý do FAIL:** có trả thù, phản bội, phản diện tàn nhẫn, đối đầu gay gắt, kết buồn, hay bất công nặng. `GQC:112` (cường điệu có cơ sở không phải lỗi) và luật không làm mềm ở `GQC:113` vẫn áp dụng. Người kiểm phải chỉ ra **tác dụng bị thiếu**, không chỉ ra **chủ đề**.

**Giới hạn:** cổng này giảm rủi ro ở khâu kịch bản. Nó không bảo đảm YPP, vì hình, giọng, tiêu đề, ảnh bìa và nhịp đăng nằm ngoài phạm vi.

---

## J. Phạm vi sửa tối thiểu

Chưa sửa gì. Danh sách áp dụng cho giai đoạn sau A3.

### J.1. Có khả năng phải sửa

Không thay đổi nào dưới đây thêm khâu hoặc lượt gọi model.

| # | File | Thay cơ chế nào | Ảnh hưởng phim cũ | Rollback |
|---|---|---|---|---|
| 1 | Sáu DNA: **file mới ở thư mục mới**; `genres/DNA INDEX.md` trỏ sang | Toàn văn 55–70 nghìn ký tự → CORE và ba phần còn lại | Không. File cũ giữ nguyên | Trỏ INDEX về bản cũ |
| 2 | `workflow/RETENTION.md` (mới, ngắn) | Năm khối giữ chân trùng | Không | Xóa file |
| 3 | `01-design.md` | Phần 1, 7, `## DNA`, `DNA-USE`, bản đồ lời hứa → Blueprint | Không, dùng tag | `git revert` |
| 4 | `02-episode-plan.md` | Gỡ cột `DNA (mục)` | Như trên | Như trên |
| 5 | `03-design-check.md` dòng 35–49 và 55 | "Đối chiếu DNA" từng vế → ba cổng | Như trên | Như trên |
| 6 | `04`, `05`, `07`, `08` | Câu "đoạn DNA của tập" (`S05:7`), bước đọc DNA, câu chấm thể loại (`S07:38`) → Blueprint, CORE, ba cổng | Như trên | Như trên |
| 7 | `WORKFLOW.md` §1 mục 3 và §1b | Co-dominant bắt buộc như main; «Không có bản DNA rút gọn cố định» (WF:23); nạp toàn văn → mục G và H | Như trên | Như trên |
| 8 | `GENERAL_QC.md` §0 mục bản đồ lời hứa, `GQC:111`, `GQC:121` | Làm rõ: quen thuộc hợp lệ về **chất lượng**, nhưng Originality là câu hỏi riêng | Như trên | Như trên |
| 9 | `tools/dna.py` | Khóa trích CORE và ANTI-DEFAULTS; chọn manifest theo file đã khóa (H.1); gỡ `bind` và `lint-use` khi không còn DNA dạng cũ | Sửa cho an toàn hơn | `git revert` |
| 10 | `tools/run.py` | Lời giao «đối chiếu nguyên văn từng vế với thiết kế» (RUN:477) và `RUN:478`; phần dán `bind`; thêm dán dấu vân tay | Không, dùng tag | `git revert` |
| 11 | `09-export.md` và `runs/FINGERPRINTS.md` | Chưa có cơ chế nào so các phim. Thêm một lần chép chữ ở bước đã có | Không | Bỏ dòng đó |
| 12 | `tests/` | Kiểm thử `bind`, `lint-use`, vai trò → kiểm thử view mới | — | `git revert` |
| 13 | Seedance: view của DNA chính trong `tools/genre_dna.mjs`; `DIRECTOR.md` dòng 26–32 | Toàn văn DNA → phần cảm xúc, biến đổi, tone | Dự án đang có giữ file DNA đã chép | **Chỉ sau khi P5 xong và đã commit** |

Mục 11 là chỗ duy nhất thêm một cơ chế chưa có tiền thân. Lý do: kết quả 9/11 ở D.5, và quyết định 8 của Owner.

### J.2. Giữ nguyên

- `tools/gate.py`: niêm phong, trạng thái, chống hạ mức lỗi.
- `GENERAL_QC`: G1–G8, §1b, «Chấm tác dụng, không chấm sự có mặt» (GQC:35), luật không làm mềm.
- `S05:11`–`S05:19`: quyền sáng tạo của Writer. Chưa có bằng chứng phải siết.
- Bảng cam kết IDEA, `Facts to preserve`, `mechanics.md`, Scene Intent, kiểm thời lượng.
- Sáu DNA hiện hành, adapter, chuẩn QC riêng: giữ làm bản lưu.
- Seedance `compile.mjs`, `run-v11.mjs` và mọi phần của P5.

### J.3. Cơ chế cũ cần gỡ hoặc thay

| Cơ chế | Thay bằng |
|---|---|
| «Lệch vẫn là lệch» (S03:41) | Quyết định 6 của Owner |
| «Một vế» bị bỏ là `phải sửa` (`BQA:89`) | Cổng 1, câu 6 |
| Hồ sơ `DNA-USE`, cột `DNA (mục)`, `lint-use`, `bind` | Blueprint |
| Bản đồ lời hứa theo từng DNA | Payoff Promise và một dòng `Secondary pressure` |
| `bind_always.write` (mục luôn dán vào mọi lô viết) | Phần payoff và tone, nạp một lần mỗi lô |
| Adapter dài với bảng quyết định cho từng bước | Phần Intake ngắn trong manifest hoặc DNA |
| Thang điểm A–F của BCQB | Ba cổng PASS/FAIL |
| Phần giữ chân trong năm DNA | `RETENTION.md` |

Cột `DNA-USE` đáng gỡ vì nó biến lựa chọn thành nghĩa vụ: mỗi mã đã chọn buộc phải nằm ở một tập nào đó. Bảy phim ghi từ 37 tới 84 mã (A1, đo).

---

## K. Token và context mục tiêu

**Hai loại số, không cộng lẫn:**
- *Mỗi lượt gọi*: DNA chiếm bao nhiêu trong một lần model đọc. Ảnh hưởng tới sự tập trung.
- *Cộng dồn*: tổng DNA nạp qua nhiều phiên riêng. Không phải context của phim và không quy ra tiền.

Token ước lượng = ký tự × 0,602 (hệ số đo ở A1).

| Khâu, mỗi lượt | r044 nay (1 DNA) | r042 nay (1 main + 2 đồng chi phối) | Trần đích 1 DNA | Trần đích 3 DNA |
|---|---|---|---|---|
| Story Design | 82.709 | 242.221 | 14.000 | 26.000 |
| Chia tập | 82.709 | 180.446 | 0 | 0 |
| Design QC | 109.076 | 268.588 | 6.000 | 6.000 + một dòng áp lực |
| Viết, mỗi lô | 82.709 | 14.181 + ~79.000 | 2.000 | 2.000 |
| Script QC | 109.076 | 268.588 | 6.000 | 6.000 |
| Director, mỗi phiên | 67.730–70.586 (r045) | — | 3.000 | 3.000 |

Các khâu dùng Retention cộng thêm 1.633 ký tự. Trần là để giữ văn bản ngắn và để Owner xem lại khi vượt. Không làm thành cổng máy.

**Cộng dồn hiện nay phía Writer (A1, đo):** 631.697 ký tự (r044) tới 2.350.006 ký tự (r042).

**Không hứa phần trăm giảm.** DNA chỉ là một phần context. Ví dụ r044: lần gọi lớn nhất 355.608 token, trong khi DNA nhiều nhất ở một khâu khoảng 66 nghìn. Số vòng sửa cũng có thể đổi theo hai chiều. Chỉ A3 và các phim sau mới đo được mức giảm thật.

**Không còn cần nạp toàn văn ở bất kỳ khâu nào:** lịch sử phiên bản và chứng cứ nghiên cứu, dẫn chứng phim nguồn, module A, bảng ví dụ theo lượt, khối giữ chân, adapter, chuẩn QC riêng.

**Giữ đủ để sáng tạo đúng bản sắc:** CORE, ANTI-DEFAULTS, ví dụ của main mở khi cần, và mọi dữ liệu truyện (IDEA, Blueprint, cụm, nhân vật). **NOT VERIFIED:** view ngắn có giữ được độ sâu cảm xúc như toàn văn hay không. Đây là câu hỏi chính của A3.

---

## L. Vấn đề tách riêng, chưa sửa

| Vấn đề | Trạng thái |
|---|---|
| **r045: chỉnh tay sau niêm phong** | VERIFIED. 12/14 tập và `characters.md` mà Seedance dùng khác bản đã qua cổng; Seedance không so. **Yêu cầu toàn vẹn bàn giao:** bản Seedance nhận phải trùng bản đã niêm phong; sửa tay thì phải niêm phong lại. Giải pháp sau này dùng lại seal/hash hiện có, không thêm agent hay khâu, không trộn vào P5 |
| **59/65 phân đoạn Seedance** | Chưa so với kịch bản. Chỉ 6 phân đoạn đã so và không thấy thêm sự kiện |
| **DNA có gây khuếch đại diễn xuất không** | NOT VERIFIED. Có khuếch đại trong các phân đoạn đã so, chưa tách được nguồn |
| **Thiên kiến ở `HB:26`–`HB:29`** | VERIFIED là có trong văn bản. Tác động tới prompt: NOT VERIFIED |
| **Trùng khuôn có làm giảm người xem không** | NOT VERIFIED. Không có dữ liệu người xem |

A2 không giải quyết vấn đề nào trong bảng này.

---

## M. Điều kiện qua A2

| Điều kiện | Đạt? | Ở đâu |
|---|---|---|
| Không thêm stage, agent, schema nặng | Đạt trên thiết kế. Thêm hai file chữ ngắn | A, B, D.4 |
| Cơ chế mới thay hoặc gỡ cơ chế cũ | Đạt, trừ dấu vân tay là cơ chế mới có lý do riêng | J.1 mục 11, J.3 |
| Story Design sở hữu bộ xương | Đạt | C |
| DNA không còn áp đặt mô típ | Đạt trên thiết kế: ví dụ không tới QC, Writer, Director | E, G |
| QC có thể FAIL thiết kế đúng DNA nhưng rập khuôn | Đạt: r032 sẽ trượt theo D.3 | D.5, I |
| Writer và Director còn quyền sáng tạo | Đạt. `S05:11`–`S05:19` giữ nguyên | C, J.2 |
| Phim cũ phục hồi bằng version/hash | Đạt **có điều kiện**: phải làm bốn việc đầu ở H.1 trước khi chuyển | H.1 |
| Có rollback rõ | Đạt | J.1 |
| Đủ cơ sở chạy A3, chưa sửa production | Đạt: có sẵn văn bản B và F, mẫu Blueprint, luật D.3, câu hỏi I | B, C, D, F, I |

"Đạt" ở đây nghĩa là **đạt trên giấy**. Chưa có phim nào chạy theo đặc tả này.

### Các mặc định Owner duyệt cùng A2

1. Ngưỡng khởi đầu của Originality: ba chiều trọng tâm, 5/7, và 4/10.
2. Một file chữ `runs/FINGERPRINTS.md`. Khối của 11 phim cũ do tôi soạn từ thiết kế, Owner xem trước khi dùng.
3. Không dùng thang điểm A–F của BCQB cho phim dạng mới.
4. Chuyển production một lần khi cả sáu DNA đã xong, không chạy hai bộ luật song song.

---

## Xác nhận cuối

- Trích dẫn kèm số dòng đã được script đối chiếu với file gốc: 10/10 câu trích khớp. Độ dài ba văn bản B, C, F là số đo.
- Repo Writer: `git diff` trống, không có gì đang staged. So với mốc trước A2, `git status` chỉ thêm đúng file này.
- Repo Seedance: `git status` trùng khớp mốc nền 20.789 dòng. Các sửa đổi P5 chưa commit còn nguyên.
- Không sửa code, DNA, prompt, schema hay test. Không chạy A3. Không tạo branch. **A2 chưa commit.**
- Dừng ở đây để Owner duyệt trước A3.

---

## A2 REVIEW ADDENDUM — OWNER DECISION

Ngày 16/12/2026. **A2 APPROVED.** Owner khóa A2 kèm addendum này, sau khi sửa luật FAIL ở điểm 1. Addendum chỉ xử lý năm điểm. **Chỗ nào khác phần trên thì dùng addendum.** Phần trên được để nguyên văn; bảng cuối mục liệt kê các câu bị thay.

### 1. Originality: ngưỡng chỉ để gọi xem xét

**Ba ngưỡng là REVIEW TRIGGER trong A3**, không tự tạo FAIL:
- trùng cả ba chiều trọng tâm với một phim;
- trùng từ 5/7 chiều với một phim;
- một kiểu cao trào hoặc cách thắng đã có ở từ 4/10 phim gần nhất.

Chạm ngưỡng thì người kiểm phải so kỹ và ghi kết luận. Không chạm ngưỡng mà thấy hai phim cùng ruột thì vẫn được so.

**Luật kết luận (câu chữ của Owner):**

> Người kiểm bắt buộc phải phân tích đủ ba phần: diễn biến, cao trào và cơ chế chiến thắng. Không yêu cầu cả ba phải giống tuyệt đối. FAIL khi sau khi bỏ lớp vỏ, những phần giống nhau khiến trải nghiệm tổng thể của hai phim có thể thay thế cho nhau. Một điểm khác chỉ đủ để PASS nếu nó làm thay đổi đáng kể điều người xem chờ đợi, cách cao trào diễn ra hoặc lý do nhân vật chiến thắng. Người kiểm phải giải thích vì sao khác biệt đó có hoặc không làm đổi trải nghiệm.

Mỗi lần so kỹ, dù kết luận PASS hay FAIL, người kiểm ghi một **lập luận thay thế** gồm:
1. Kể lại hai phim, không có vỏ.
2. Giống và khác ở từng phần: diễn biến, cao trào, cơ chế chiến thắng.
3. Điểm khác lớn nhất, và vì sao nó có hoặc không làm đổi trải nghiệm.

Không đếm số phần giống nhau để kết luận. Thiếu lập luận thì chưa được kết luận, cả PASS lẫn FAIL.

**Câu 2–5 của Cổng 2** là dữ kiện cho lập luận này. Riêng từng câu không tạo FAIL.

**Không qua cổng bằng đổi nhãn.** Khi kiểm lại, người kiểm tự viết dấu vân tay mới từ nội dung đã sửa rồi so lại theo luật kết luận trên. Chỉ đổi từ ngữ, nghề, nơi chốn, đồ vật hoặc một chi tiết nhỏ thì mục vẫn mở.

**Sau A3** mới quyết định giữ, đổi hay bỏ các ngưỡng. A3 cần ghi: ngưỡng nào đã gọi đúng, gọi thừa, hoặc bỏ sót.

**Hệ quả cho ví dụ cũ:** r031 và r032 *chạm ngưỡng*. A2 chưa chứng minh r032 phải FAIL. Cặp này và cặp r040–r044 là ca hiệu chỉnh cho A3.

### 2. Trả lỗi đúng nguồn

Mỗi mục FAIL ở cả ba cổng mang một nhãn, ghi cạnh `Hụt:` trong bảng phát hiện đã có:

| Nhãn | Dùng khi | Trả về |
|---|---|---|
| `SOURCE=IDEA` | Phần gây lỗi do IDEA khóa. Phải trích đúng câu của IDEA | Owner |
| `SOURCE=DESIGN` | IDEA để mở, Story Design đã chọn | Story Design |
| `SOURCE=WRITER` | Thiết kế không có, cảnh viết thêm hoặc làm lệch | Writer |

- **Opening, climax hoặc victory mechanism bị trùng và đã do IDEA khóa → `SOURCE=IDEA`.** Không yêu cầu Story Design đổi vỏ hay bù ở chiều khác để cứu.
- Một lỗi có hai nguồn thì ghi hai mục, mỗi mục một nhãn.
- Không trích được câu IDEA thì không được ghi `SOURCE=IDEA`.
- Chỉ hỏi Owner khi đã đủ lập luận FAIL, không hỏi mỗi lần chạm ngưỡng.

**Không thêm stage hay agent.** Mục `SOURCE=IDEA` dùng trạng thái `cần xác minh` có sẵn: cổng giữ đóng, vòng sửa không đụng vào mục này, rồi dừng hỏi Owner. Owner chấp nhận trùng hoặc đổi IDEA; lời quyết được ghi bằng `gate.py decide` như hiện nay. Luồng này mới đọc từ quy tắc, chưa chạy thử.

**Phát hiện của A2, ghi lại cho rõ:**

> 5/9 phim có cao trào lật công khai đã được IDEA yêu cầu. Vì vậy DNA là nguồn khuếch đại lớn nhưng không phải nguyên nhân duy nhất.

Vế "5/9" dựa trên bảng D.5. Vế "DNA khuếch đại" dựa trên các chuỗi bằng chứng ở A1; riêng bảng D.5 không tách được ảnh hưởng của DNA.

### 3. Ba định nghĩa Blueprint

| Trường | Định nghĩa mới | Story Design khóa | QC kiểm tác dụng |
|---|---|---|---|
| **Story Engine** | Cơ chế liên tục sinh ra áp lực, quyết định hoặc tình huống mới. Không bắt buộc là một hành động lặp lại | Điều gì sinh ra chuyện mới, và vì sao nó chưa cạn | Phần giữa phim có tự sinh ra chuyện mới từ cơ chế này, hay phải đưa sự cố từ ngoài vào? |
| **Major Turns** | Chỉ các thay đổi không thể quay lại. Tối đa khoảng sáu, **không có mức tối thiểu** | Mỗi lượt một câu: cái gì đổi, do ai hoặc điều gì | Sau lượt này có quay về tình thế cũ được không? Được thì không phải Major Turn |
| **Emotional Transformation** | Điều thay đổi về cảm xúc. Có thể nằm ở nhân vật, quan hệ, quyền lựa chọn, hoặc cách người xem hiểu câu chuyện. Không bắt buộc nhân vật chính đổi tính cách | Thay đổi nằm ở đâu, từ gì sang gì, nhờ điều gì | Người xem có nhận ra sự thay đổi qua điều họ thấy không? |

- Quyền sáng tạo của Writer ở ba trường này giữ như bảng C.
- Chiều Story Engine của dấu vân tay (D.1) đổi câu hỏi thành: "Điều gì liên tục sinh ra áp lực, quyết định hoặc tình huống mới?"
- Ít Major Turns không phải lỗi. Số lượng không được dùng làm căn cứ ghi lỗi.

### 4. Fingerprint Index

1. **Một `film_id`, một dấu vân tay.** Các lượt chạy lại của cùng một phim dùng chung `film_id`. Ví dụ r039 và r041 là một phim.
2. **Ghi kiểu upsert.** Có `film_id` rồi thì thay khối cũ, chưa có thì thêm. Chạy lại nhiều lần cho cùng một kết quả.
3. **Không đưa vào portfolio:** test, pilot, bản bỏ, rerun.
4. **Chỉ ghi sau khi Owner xác nhận** bản đó là production candidate. Xuất xong kịch bản hay qua cổng QC không tự đủ điều kiện. Nếu Owner chọn bản chạy lại, bản đó thay khối cũ của cùng `film_id`.
5. **11 dấu vân tay cũ là dữ liệu pilot** để Owner và A3 hiệu chỉnh, không phải nhãn tuyệt đối. Chúng nằm ngoài portfolio cho tới khi Owner xác nhận từng phim.

Portfolio hiện **chưa có phim nào**. Trong A3, 11 phim cũ chỉ là tập so sánh thử.

**Còn thiếu cho A3:** bảng D.5 mới có ba chiều trọng tâm. Muốn thử ngưỡng 5/7 thì phải soạn nốt bốn chiều kia cho 11 phim và để Owner xem.

A2 không triển khai code cho phần này.

### 5. Thứ tự đọc ANTI-DEFAULTS và câu 3 của YPP Gate

**Trong cùng một lượt gọi Story Design:**
- a. Đọc CORE và Retention.
- b. Tự nháp Story Engine, Climax Action và Victory Mechanism, ghi vào khối Blueprint.
- c. Sau đó mới đọc ANTI-DEFAULTS để kiểm bản nháp, và sửa nếu cần.

Không thêm lượt gọi. ANTI-DEFAULTS phải là một trích đoạn riêng, không nằm chung file với CORE, vì đọc chung thì thứ tự này vô nghĩa. Log đọc và ghi file cho phép kiểm thứ tự. Ở A3, phần 5 của văn bản F được tách ra theo cách này.

Một phương án trùng ANTI-DEFAULTS vẫn được giữ nếu nó là lựa chọn tốt nhất cho truyện này.

**YPP Gate, câu 3, thay bằng:**

> Yếu tố gây sốc hoặc dễ tổn thương có vai trò nhân quả, làm đổi lựa chọn hoặc quan hệ, hay chỉ được đưa vào để cưỡng ép cảm xúc?

- **PASS** khi nó có vai trò nhân quả, hoặc làm đổi lựa chọn hay quan hệ.
- **FAIL** khi bỏ nó đi mà nhân quả, lựa chọn và quan hệ vẫn nguyên, và nó chỉ còn việc ép người xem phản ứng.
- Trả về theo nhãn `SOURCE` ở điểm 2.

Bệnh tật, trẻ em, cái chết, phản bội, trả thù hoặc kết buồn **tự thân không phải lỗi**.

### Câu cũ bị addendum thay thế

| Dòng | Chỗ | Câu hoặc ý cũ | Thay bằng |
|---|---|---|---|
| 25 | Sơ đồ A | FAIL: về Story Design (một vòng sửa đã có) | Điểm 2: theo nhãn SOURCE |
| 27 | Sơ đồ A | FAIL: về Writer, hoặc báo lỗi tầng thiết kế | Điểm 2: theo nhãn SOURCE |
| 37 | A, Story Design | IDEA; CORE và ANTI-DEFAULTS; Retention; ví dụ của DNA chính khi đã có bản nháp | Điểm 5: ANTI-DEFAULTS đọc sau bản nháp |
| 99 | C | Cơ chế sinh ra tình huống mới suốt phim: hành động nào gây hệ quả nào, và vì sao lặp lại mà không nhàm | Điểm 3 |
| 101 | C | 4–6 thay đổi không quay lại được | Điểm 3 |
| 105 | C | Người xem và nhân vật đi từ trạng thái nào tới trạng thái nào | Điểm 3 |
| 139 | D.1 | Hành động nào lặp lại và sinh ra hệ quả mới? | Điểm 3 |
| 165 | D.3 | **FAIL**, về Story Design | Điểm 1: REVIEW TRIGGER |
| 166 | D.3 | **FAIL** vì mòn khuôn, về Story Design | Điểm 1: REVIEW TRIGGER |
| 167 | D.3 | Story Design phải tạo khác biệt ở các chiều còn mở | Điểm 2: `SOURCE=IDEA`, về Owner |
| 168 | D.3 | IDEA khóa cả ba chiều trọng tâm và trùng phim cũ | Điểm 2: chỉ cần một trong opening, climax, victory bị IDEA khóa và đã đủ lập luận FAIL |
| 171 | D.3 | Các ngưỡng 3 chiều, 5/7 và 4/10 là **điểm khởi đầu** | Điểm 1 |
| 175 | D.4 | Bước 9 (xuất) chép khối của phim vào cuối file. | Điểm 4: upsert theo `film_id`, sau khi Owner xác nhận |
| 206 | D.5 | Theo luật ở D.3, r032 sẽ FAIL dù đúng DNA. | Điểm 1: r032 chạm ngưỡng, chưa kết luận |
| 336 | G, Story Design | **Story Design** / CORE + ANTI-DEFAULTS của main | Điểm 5: hai trích đoạn, đọc theo thứ tự a–b–c |
| 360 | H | CORE + ANTI-DEFAULTS; ví dụ mở được khi cần | Điểm 5: cùng thứ tự |
| 393 | I, mở đầu | một câu trượt thành một mục `phải sửa` với `Hụt:` và mã tương ứng | Điểm 1 và 2: thêm nhãn SOURCE; `SOURCE=IDEA` dùng `cần xác minh` |
| 399 | I, Cổng 1 | Tầng lỗi → trả về | Điểm 2: tầng lỗi ghi bằng nhãn SOURCE; lỗi do IDEA khóa thì về Owner |
| 414 | I, Cổng 2 câu 1 | Theo bảng D.3 | Điểm 1: theo lập luận thay thế |
| 415 | I, Cổng 2 câu 2 | Đã có ở từ 4/10 phim và IDEA không đòi | Điểm 1: chỉ là REVIEW TRIGGER |
| 416 | I, Cổng 2 câu 3 | Lý do áp được cho mọi phim cùng thể loại | Điểm 1: dữ kiện, không tự tạo FAIL |
| 417 | I, Cổng 2 câu 4 | Nó chỉ là bối cảnh hoặc nghề nghiệp | Điểm 1: dữ kiện, không tự tạo FAIL |
| 418 | I, Cổng 2 câu 5 | Writer thêm mô típ làm hai phim giống nhau | Điểm 1 và 2: cần lập luận thay thế; `SOURCE=WRITER` |
| 430 | I, Cổng 3 câu 3 | Phim ép phản ứng bằng thông tin giả, bệnh tật, trẻ em hay cái chết không có vai trò nhân quả | Điểm 5: phép thử chức năng |
| 432 | I, Cổng 3 câu 5 | Cổng 2 câu 1 hoặc 2 đã FAIL | Điểm 1: khi Cổng 2 FAIL bằng lập luận thay thế |
| 460 | J.1 mục 11 | Thêm một lần chép chữ ở bước đã có | Điểm 4: upsert sau khi Owner xác nhận; không tự ghi ở bước xuất |
| 543 | M | Đạt: r032 sẽ trượt theo D.3 | Điểm 1: có cơ chế, chưa có ca chứng minh; A3 phải thử |
| 553 | M, mặc định 1 | Ngưỡng khởi đầu của Originality: ba chiều trọng tâm, 5/7, và 4/10. | Điểm 1 |
| 554 | M, mặc định 2 | Khối của 11 phim cũ do tôi soạn từ thiết kế, Owner xem trước khi dùng. | Điểm 4: dữ liệu pilot, ngoài portfolio |

Các phần không có trong bảng giữ nguyên. Việc duyệt "các mặc định cùng A2" nay hiểu theo addendum.

### Xác nhận sau addendum

- So với bản A2 trước addendum, phần trên chỉ đổi dòng **Trạng thái** ở đầu file. Các câu cũ khác giữ nguyên; bảng trên cho biết câu nào đã bị thay.
- Không sửa code, DNA, prompt hay test. Không chạy A3. Repo Seedance và P5 không bị đụng tới.
- A2 đã khóa. Trước khi tạo ba IDEA của A3, phải có bảng bảy chiều của 10 phim sản xuất gần nhất được Owner duyệt. Đó là dữ liệu chuẩn bị A3, không phải sửa A2.
