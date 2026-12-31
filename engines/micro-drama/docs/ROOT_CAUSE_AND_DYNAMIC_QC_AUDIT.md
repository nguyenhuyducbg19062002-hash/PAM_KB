# ROOT CAUSE AND DYNAMIC QC AUDIT — r020-bells *The Bells They Took* (25 tập)

Ngày: 22/11/2026. Phạm vi: workflow `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV` (v2.0-dev), lượt chạy `runs/r020-bells`.
Không sửa file nào của repository ngoài việc tạo báo cáo này. Không chạy lượt QC nào. DNA V1.1 và chuẩn V1.4 giữ nguyên.

**Nhãn căn cứ** dùng trong báo cáo:
- **[QS]** quan sát trực tiếp trong file, có trích dẫn.
- **[Đ]** con số đếm bằng script (phương pháp ghi ở mục 2.0).
- **[NĐ]** nhận định biên tập của người audit.
- **[GT]** giả thuyết chưa kiểm được.

**Đã đọc:**
- IDEA, `00-intake.md`, `01-story-design.md`, `02-episode-plan.md`, `characters.md`. Thiết kế có ba phiên bản: `backup-pre-design-fix/`, `backup-pre-design-fix-2/` và bản hiện hành.
- Các tập Ep2, 12, 13, 17, 19–25 đọc trọn. Diff `draft-1/` ↔ `episodes/` của mọi tập đã đổi. Số đếm thoại/hành động tính cho cả 25 tập.
- Năm báo cáo QC, `FIX-LOG.md`, `REPORT.md`, `OWNER-DECISIONS.md`, `.runner/state.json` (read_coverage).
- `workflow/` (WORKFLOW, GENERAL_QC, STATUS_AND_GATES, 9 thẻ bước), `ADAPTER.md`, manifest, template.
- DNA V1.1: Phần I mục 2; DNA-02, 06, 07; Phần II mục 6–8. QC V1.4 §1–§12.
- `tools/run.py` (prompt thật của runner), `tools/gate.py` (các phép kiểm).
- `docs/AUDIT.md`, `docs/OPEN_ISSUES.md`, `docs/QC_AUDIT_20261122.md`.
- Để đối chiếu xem lỗi có lặp lại không: bảng phát hiện của r010 và r015.

---

## 1. Kết luận về nguyên nhân gốc

Kịch bản r020 có nền vững. Các cụm đối đầu (Ep2, Ep15, Ep17, Ep20–21) mạnh, nhân quả được gieo công bằng, và vòng sửa không làm mềm nội dung. Phần lớn giới hạn chất lượng **không nằm ở bước viết**. Chúng đến từ sáu nguyên nhân của workflow. Không nguyên nhân nào riêng của r020: mỗi cái đều có dấu vết ở r010/r015 hoặc đã được ghi trong `OPEN_ISSUES.md`.

| # | Nguyên nhân gốc | Công đoạn đầu tiên có bằng chứng | Loại |
|---|---|---|---|
| **RC1** | **Không còn luật "người hay thủ tục làm thế đổi".** Workflow cũ (S/) có luật 程序不替代人 (`short-drama/SKILL.md:418`). Khi tách DNA khỏi workflow, luật này bị bỏ với lý do "để cho DNA". Nhưng DNA V1.1 không có luật tương đương: nó còn khuyến khích công cụ thể chế phương Tây làm đòn phản công (Phần II §7.2). `OPEN_ISSUES` C1b đã nêu rủi ro này sau idea015 nhưng chưa được quyết. Ở r020, phần trả nợ của cao trào (Ep22–24) phần lớn do người có thẩm quyền tuyên bố; cụm chuẩn bị Ep12 diễn ra bằng giải thích luật | Bước 1 (thiết kế): bảng "How each cluster is won" chọn cho C8 cách thắng "vendor's raw log (state-obtained), the fund's own billing", người phán là Okafor và Eleanor | **Lỗi phối hợp**: luật rơi vào khe giữa workflow chung và DNA. Cộng thêm một lựa chọn thiết kế mà DNA cho phép |
| **RC2** | **Luật phân loại phát hiện lệch về một phía.** Lỗi kiểm chứng được (số, giờ, mâu thuẫn quy tắc) dễ thành `phải sửa`. Chỗ yếu về trải nghiệm thì gần như luôn thành `lựa chọn sáng tạo`. Lý do hay dùng là "chức năng này cần cho cú lật sau", đúng ra phải hỏi "cách giao chức năng này có giữ được người xem không". Ở r020, hai người kiểm tự nêu 6 khoảnh khắc yếu nhất. Phần "lực hút" của cả 6 đều được xếp "không phải lỗi". Chỉ phần logic ("ai biết gì") của khoảnh khắc #1 ở thiết kế được tách ra thành O1 `phải sửa`. Ở r015 là 5/6; khoảnh khắc duy nhất được sửa là mật độ ngân sách cao trào | Bước 3 và 7 (QC) | **Lỗi QC (đánh giá sai)**. Gốc nằm ở thiết kế luật trạng thái: muốn ghi `phải sửa` phải chứng minh một cơ chế bị *hụt*, mà ở những chỗ này cơ chế vẫn *có mặt*, chỉ yếu |
| **RC3** | **Vòng sửa làm hệ thống quy tắc phình ra và sinh lỗi mới.** QC đòi quy tắc kỹ thuật nhất quán (G4). Người viết vá bằng cách thêm quy tắc: phần "Call system" dài từ 197 lên 468 từ qua hai vòng. Bản vá lại sinh lỗi mới (O11 ở thiết kế, R2 ở kịch bản) | Bước 4 (sửa thiết kế) | **Lỗi phối hợp giữa QC và sửa**. QC V1.4 §10 cấm "tự thêm tài chính/pháp lý/kỹ thuật để vá", nhưng không người kiểm nào áp điều này vào gợi ý sửa của chính mình |
| **RC4** | **Mục `kiểm ở bước sau` không có người chịu trách nhiệm.** O4, O5, O12 được hẹn kiểm ở bước 6–7. QC kịch bản không nhắc tới chúng lần nào (0 lần trong `script-qc.md` và `script-recheck-1.md`). O5 chính là phép kiểm "bỏ thuật ngữ, người xem có còn hiểu không" (giả thuyết 1); O4 và O12 là phép kiểm độ mỏng của chuỗi sụp đổ (giả thuyết 1, 4) | Bước 7 (QC). Thẻ 07 không bảo người kiểm đọc các mục này; `gate.py` không kiểm | **Lỗi phối hợp (cơ chế)**. Pipeline cũ có quy tắc này (`/review` chấm từng mục theo mã O#), bản mới làm mất |
| **RC5** | **Bảng khoản bất công do người kiểm tự chọn dòng**, không dựng từ danh sách tổn thất đã xảy ra trên màn hình. Mười một cư dân bị đuổi trước Dolly ("twelve names") không bao giờ được trả nợ hay nhắc lại sau Ep13, và không bước QC nào ghi lại điều này | Bước 1 (thiết kế: C8/C9 không có khoản trả cho họ) | **Lỗi thiết kế**, và **QC bỏ lọt** ở cả 5 lượt kiểm |
| **RC6** | **Ngân sách chọn bề rộng thay vì chiều sâu.** Phim có 25 tập, ước tính 39.3/40 phút. Cao trào có khoảng 7 lớp trả nợ, mỗi nhịp khoảng 45 từ, nên mỗi lớp sụp chỉ trong một câu. Victoria nói 6 từ ở Ep23 và 16 từ ở Ep24. Kiểm thiết kế đã thấy rủi ro (O4, O12) nhưng hoãn sang bước sau, rồi bước sau không kiểm (RC4) | Bước 1 (`characters.md`: phản ứng mất thế của Victoria được thiết kế thành sáu đòn, mỗi đòn một động tác) và bước 2 (ngân sách) | **Lỗi thiết kế**, cộng với RC4 |

**Không phải nguyên nhân gốc.** Những điểm sau được xếp là lựa chọn sáng tạo hợp lệ hoặc vấn đề nhỏ:
- Okafor và Eleanor làm đồng minh thẩm quyền: DNA §3.4. Chính ví dụ bảy mắt xích của DNA cũng cho FBI bước vào làm cú chuyển thế (Phần II §4, ví dụ 1).
- Emily bình thản, không tự tay trừng phạt (DNA-07 điểm 2).
- Nhà tài trợ quay đi thay vì cười nhạo: đây là đặc tính Tầng 2, tùy chọn.
- Phiên tòa Ep16.
- Hai tập Ep6–7 có tổn thất trên giấy, nhưng có đối thủ trên màn hình và có đồ vật.

**Không có bằng chứng QC bỏ đọc DNA.** `readcheck` ghi lại rằng mọi lượt kiểm đều đọc 548/548 dòng DNA và trọn chuẩn V1.4 (`.runner/state.json` → `read_coverage`). Vấn đề nằm ở cách vận dụng (mục 4), không ở việc nạp.

**Bước viết** (bước 5) thực hiện đúng thiết kế. So sánh `characters.md` với Ep21–24 thì thấy người viết làm đúng chuỗi "denies → blames down → blames up → hides behind residents → appeals → calls for help" mà thiết kế đã định. Không có lỗi nào chỉ sinh ra ở bước viết:
- Ba lỗi liên tục R3, R5, R6 đều có sẵn trong thiết kế hoặc hồ sơ nhân vật (chính QC đã ghi điều này).
- R2 sinh ra khi quy tắc mới của bản sửa O2 gặp cảnh gala ở Ep1.

---

## 2. Bằng chứng

### 2.0. Phương pháp đếm [Đ]

- **Thoại:** các dòng `**NAME** (…) "…"`, gồm cả V.O.
- **Hành động:** các dòng còn lại, trừ tiêu đề, dòng `>` và dòng thoại.
- Đếm trên `episodes/` (bản cuối).
- Toàn phim: thoại 2,687 từ, hành động 4,814 từ. Trung bình mỗi tập: thoại 107, hành động 193.

### 2.1. Giả thuyết 1: đối đầu bị thay bằng thủ tục → **xác nhận ở hai chỗ, bác bỏ ở các cụm đối đầu chính**

**(a) Phần trả nợ của cao trào (Ep22–24)** [QS][Đ]

Liệt kê các lần thế đổi từ Ep21 đến Ep24, xem ai gây ra và bằng cách nào:

| Tập | Thế đổi | Ai gây ra | Bằng gì |
|---|---|---|---|
| 21 | Cảnh sát dừng, Boyd buông Emily | Okafor | thẩm quyền ("I don't need an invitation") |
| 21 | Lộ VBLAKE / DPRUITT / 2,906 | **Emily đọc** | dữ liệu, có phản ứng của phòng sau từng dòng |
| 21 | Chuông sống lại, pager reo | Okafor ra lệnh, Denise làm | lệnh hành chính |
| 22 | Denise trở mặt, đọc tin nhắn | Denise | hành vi |
| 22 | Boyd nộp ổ đĩa | Boyd | hành vi |
| 22 | "I told you to delete that." | Victoria tự lộ | hành vi |
| 22 | Nhà đầu tư bỏ đi | Victoria đọc email; nhà đầu tư | hành vi + văn bản |
| 23 | Thế khó được giải; hợp đồng thuê chấm dứt; Trust trả tiền | Eleanor | **tuyên bố pháp lý** (kèm hành động kéo băng rôn, đậy nắp bút) |
| 24 | Victoria mất quyền nhận, xuất, chuyển viện | Okafor | **tuyên bố pháp lý** ("Effective immediately, the Department suspends…") |
| 24 | Hồ sơ Denise lên Hội đồng Điều dưỡng | Okafor | tuyên bố |
| 24 | Xe chở Ruth quay đầu | Feld (qua điện thoại) | **thủ tục** (rút đồng ý) |
| 24 | Ba cuộc gọi không ai nghe; Boyd tắt bộ đàm | Halvorsen, luật sư, Boyd | hành vi |
| 24 | "Nobody's coming, Victoria." | **Emily** | câu thoại |
| 24 | Victoria bị còng | Cảnh sát, theo lời Okafor | thủ tục, dựa trên câu Victoria tự nói |

- Emily trực tiếp gây ra **2 trong 14** lần thế đổi.
- Lời hứa trung tâm của IDEA ("phải mất quyền quyết định số phận họ") và thế khó của IDEA đều được trao **bằng tuyên bố của người khác**.
- Số từ thoại của Emily: Ep21 103 từ, Ep22 **0**, Ep23 **0**, Ep24 **3**.
- Okafor nói 91 từ ở Ep24; Eleanor nói 102 từ ở Ep23.
- Chính QC đã chọn ba chỗ này làm khoảnh khắc yếu nhất (R7 Ep12, R8 Ep23, R9 Ep24). Cả ba đều được xếp `lựa chọn sáng tạo`.

**(b) Cụm chuẩn bị C6 (Ep12–13)** [Đ][QS]

- Ep13 có nhiều thoại nhất phim (199 từ); Ep12 đứng thứ ba (165 từ, sau Ep21). Hai tập này cũng có ít hành động nhất phim: 95 và 100 từ.
- Không có đối thủ nào trên màn hình. Từ Ep11 đến Ep13 là ba tập liền không có Victoria, Denise hay Boyd.
- Lực cản trong hai tập này là giới hạn thể chế: "A complaint gets a survey. A survey gets the station. Vigil's records take an open case. An injury on that system." (Ep12), và "If. … Bring me something I can't explain away." (Ep13).

**(c) Bác bỏ ở các cụm đối đầu.**
- Ep2: chuông bị giật và ném; Denise giật thẻ; "Keep your job or keep talking."
- Ep15: chuông của Harold tắt mà vẫn kẹp trên thành giường.
- Ep17: Emily bị còng bên giường mẹ.
- Ep20: chuông bị ném lần hai; cư dân bấm chuông chết.

Các cảnh này thắng bằng hành vi, không bằng thủ tục.

**(d) Thủ tục là giọng được thiết kế sẵn** [QS]. `characters.md` viết:
- Victoria: "Cruelty delivered as policy".
- Denise: "doubles down on procedure ('it's documented')".
- Boyd: "all procedural".
- Okafor: "bằng phẳng, đúng luật".

Đây là lựa chọn hợp bối cảnh. Nhưng nó cộng dồn: khi mọi phe đều nói bằng thủ tục, cú lật cũng dễ thành thủ tục.

### 2.2. Giả thuyết 2: nhóm xã hội tác động yếu → **xác nhận một phần, mức nhẹ**

- **Người tiếp sức hoạt động đúng nghĩa QC V1.4 §4.2** [QS]. Lời của Victoria được Denise biến thành giấy tờ ("Daughter agitates resident.", fax "danger to others", giấy AMA ở lề đường), rồi tòa dùng giấy tờ đó để tước quyền giám hộ (Ep16). Đây là chuỗi A → B → C tước quyền thật.
- **Đám đông nhà tài trợ** [QS]:
  - Lúc bị hại (Ep2): "Donors turn back to their plates. Halvorsen chuckles."
  - Ep19: một câu "And they let her near those people."; "Donors lean away from her."
  - Lúc đảo chiều, mỗi phản ứng chỉ là một cử chỉ: đặt ly xuống, đẩy ghế lùi, nắm tay Dolly.
  - Nhà đầu tư nói đúng một câu, ba từ: "We're done, Graham."
  - Hai aide giữ tay Emily ở Ep2 không xuất hiện lại.
- **Đánh giá** [NĐ]:
  - Thiết kế chủ ý chọn "donors look away rather than jeer" (`## DNA` mục 5). Đặc tính Tầng 2 là tùy chọn, nên đây không phải lỗi.
  - Nhưng thiết kế đã *kích hoạt* module DNA-02. DNA-02 nêu "Tác dụng cảm xúc kỳ vọng" là khiến khán giả "khát khao chứng kiến sự trừng phạt giáng xuống toàn bộ nhóm người hùa", và thuật toán của nó có bước "đám đông xung quanh xì xào đồng thuận". Cả hai đều mờ.
  - QC thấy điều này (mục C được 8/10, ghi chú "chỉ một giọng nói") nhưng không đối chiếu với tác dụng kỳ vọng của DNA-02 (mục 4, B4).

### 2.3. Giả thuyết 3: cụm chuẩn bị yếu hơn cụm đối đầu → **xác nhận cho C6 (Ep12–13), không xác nhận cho C3 và C4**

- Số đếm ở 2.1(b).
- Cả hai người kiểm đều xếp Ep12–13 là khoảnh khắc yếu số 1: O6 ở thiết kế, R7 ở kịch bản.
- **Vòng sửa O1 làm Ep12 nhiều thủ tục hơn** [QS]:
  - Bản trước khi sửa: "Okafor says a notebook isn't a record…". Emily im lặng về nhật ký.
  - Bản sau khi sửa: Emily nói trước. Okafor đặt hai tờ giấy lên bàn và đọc quy tắc "open case on that system".
  - Bản sửa giải được lỗi nhân vật trung tâm bị động (đúng). Nhưng nó giải bằng cách *giải thích luật*, không bằng một cuộc giằng co có lực cản trên màn hình.
- **Lý do R7 được cho qua** [QS]: "Cắt đi thì cú lật mất cơ sở". Người kiểm đồng nhất "sửa" với "cắt". Không ai đặt câu hỏi: giữ đúng chức năng ấy nhưng giao bằng một lực cản trên màn hình thì có được không.

### 2.4. Giả thuyết 4: tổn thất quan trọng chưa được trả đủ → **xác nhận một khoản lớn**

- **Mười một cư dân bị đuổi trước Dolly** [QS][Đ]:
  - Ep11: Walt đọc "twelve names since February". Facts: "11 residents Feb 2 – May 9".
  - Sau Ep13 ("eighteen left. Not thirty.") không tập nào nhắc lại họ. Ep25 có Dolly về phòng 112 và các phòng mang tên BRIGGS, PIKE, nhưng không có ai trong số mười một người kia.
  - Tìm "twelve", "names", "notebook" trong Ep14–25 không thấy liên quan đến họ.
  - Không báo cáo QC nào ghi khoản này (tìm trong 5 báo cáo: 0 dòng).
  - IDEA hứa "những người từng bị đối xử như gánh nặng". Phim trả cho 18 người còn ở lại; 11 người đã bị đưa đi thì biến mất.
- **Khoản nhỏ, chưa thành lỗi:** cuộc điều tra hình sự Emily ("elder-neglect investigation") và giấy phạt xâm nhập (Ep17) chỉ được đóng ngầm. Đây là `cần xác minh` khi đọc thử, chưa phải lỗi.
- **Khoản đã được bắt và sửa** (để thấy QC có tác dụng): R1. Chiếc còng mở sẵn và lời "You're leaving in a squad car". Lỗi này **có từ thiết kế**: kế hoạch tập ban đầu ghi Ep20 "Emily leaves in a squad car", còn Ep24 ghi "An investigator walks Victoria out". Ba lượt kiểm thiết kế không nhắc tới (0 lần). QC kịch bản bắt được.

### 2.5. Giả thuyết 5: QC bỏ lọt, đánh giá sai hoặc chấp nhận điểm yếu → **xác nhận**

| # | Hiện tượng | Bằng chứng |
|---|---|---|
| Q1 | Phần lực hút của khoảnh khắc yếu nhất bị cho qua | r020: O6, O7, O8, R7, R8, R9 → `lựa chọn sáng tạo`. Phần logic của khoảnh khắc yếu #1 ở thiết kế được tách thành O1 `phải sửa`; phần "hai tập ngồi nói" (O6) được cho qua. r015: O6, O7, R5, R6, R7 → `lựa chọn sáng tạo` (5/6). Khoảnh khắc còn lại (mật độ cao trào) thành O3 `phải sửa` [Đ]. Ở r020, 7/10 mục `phải sửa` là logic hoặc liên tục (O2, O11, R2–R6), chỉ 3 mục về trải nghiệm hoặc trả nợ (O1, O3, R1) |
| Q2 | Mục hẹn kiểm sau không được kiểm | O4, O5, O12: 0 lần nhắc ở bước 7 và 8. `REPORT.md` tự ghi điều này. Cổng kịch bản vẫn mở |
| Q3 | Bỏ lọt khoản trả | 11 cư dân (2.4); mâu thuẫn "squad car" ở thiết kế (3 lượt) |
| Q4 | Tự nới cam kết IDEA | C13 ("Việc Feld rút đồng ý do Okafor gọi điện, nhưng chuỗi nhân quả do Emily mở") và C14 ("'khiến' của Emily là gián tiếp… Cư dân tự hành động, đó là hiệu quả IDEA muốn") đều được ghi `kept`. Ghi chú không mở đầu bằng `thay thế:`, trái `GENERAL_QC.md` §4. Người kiểm đã đọc đúng bản có luật này (readcheck: 74/74 dòng, khác 0) |
| Q5 | Đếm lần cố giữ thế thay vì xét tác dụng | "Victoria cố giữ thế ít nhất tám lần (Ep19–24)". Sau Ep21, chỉ một lần Victoria lấy lại được thế trong chốc lát (lá chắn thế khó, Ep22 sc3: "Peg's thumb freezes… Okafor doesn't say she's wrong"). Mọi lượt khác kết thúc ngay trong một câu. QC V1.4 §4.1 đòi phản diện "còn khả năng làm khó sau khi nhân vật chống trả" |
| Q6 | Chấm cơ chế DNA theo có mặt | Bảng DNA ghi "Tước điểm tựa: đủ" bằng cách liệt kê điểm tựa nào đã gãy, mà không hỏi *ai* chặt. DNA-06 điểm 1 viết "nhân vật chính ra tay chặt đứt chiếc ô bảo hộ đó trước". Không báo cáo nào trong 3 lượt chạy (r010, r015, r020) dùng mục "Tác dụng cảm xúc kỳ vọng" của DNA làm thước đo [Đ] |
| Q7 | Mặt tốt cần giữ | QC bắt được R1, R2, R3, O1, O2, O3, O11. Không có đề xuất nào làm mềm. Mục Kiểm làm mềm chạy đúng. Các mục Keep có ghi nguồn trên màn hình |

---

## 3. Bảng truy nguyên

Ký hiệu: **✗** là nơi lỗi bắt đầu; **↓** là đi tiếp mà không bị chặn; **⊕** là làm nặng thêm; **✓** là không lỗi; **—** là không liên quan.

| Vấn đề | IDEA | Nhân vật | Thiết kế (B1) | Chia tập (B2) | Viết (B5) | QC | Sửa | Kết quả cuối | Bước đầu tiên · loại |
|---|---|---|---|---|---|---|---|---|---|
| **V1.** Phần trả nợ cao trào do tuyên bố của người khác; Emily im ba tập | ⊕ Thế khó ("người già mất nơi nương tựa") cần một lời giải thể chế. Không lỗi | ⊕ Phản ứng mất thế của Victoria là sáu động tác ngắn; Okafor và Eleanor là người cầm quyền phán | ✗ §7: C8 thắng bằng dữ liệu + hóa đơn, người phán là Okafor và Eleanor; §5 C8 bước 13–17 | ↓ Ep22–24, khoảng 45 từ mỗi nhịp | ✓ làm đúng thiết kế | ✗ O9, R8, R9 → lựa chọn sáng tạo; O12 hoãn, rồi bỏ quên | — | Còn nguyên | **B1 · lỗi phối hợp** (RC1), **QC đánh giá sai** (RC2) |
| **V2.** Ep12–13 nặng giải thích luật, không có lực cản trên màn hình | — | — | ✗ C6: ba cuộc gặp để lấy thông tin và sự cho phép | ↓ | ✓ | ✗ O6, R7 → lựa chọn sáng tạo | ⊕ O1 thêm quy tắc "open case" | Còn, nặng hơn bản trước sửa | **B1 · thiết kế**; vòng sửa làm nặng thêm (RC3) |
| **V3.** Hệ quy tắc kỹ thuật phình ra và sinh lỗi mới | — | — | ✗ Cú lật đặt trên một hệ thống nhiều lớp (trạm 30 ngày / nhà cung cấp 7 năm / bộ lọc / định tuyến) | — | ✗ R2 (khung giờ định tuyến) | ✓ bắt được O2, O11, R2 | ⊕ 197 → 468 từ; O11 và R2 do bản vá sinh ra | Đã nhất quán, nhưng cú lật phụ thuộc vào việc đọc nhật ký | **B1 · thiết kế**; **phối hợp QC ↔ sửa** (RC3) |
| **V4.** 11 cư dân bị đuổi không được trả | ⊕ "không phải nạn nhân duy nhất" | — | ✗ C8/C9 không có khoản trả cho họ | ↓ | ↓ | ✗ 0/5 báo cáo | — | Còn | **B1 · thiết kế**; **QC bỏ lọt** (RC5) |
| **V5.** Chuỗi sụp đổ mỏng (mỗi lớp một câu) | — | ✗ `characters.md`: "when she loses her footing" là sáu động tác | ✗ Bảy lớp trả nợ | ✗ Ngân sách sát trần (38.8/40) | ✓ | ⊕ O4, O12 → kiểm sau; bước 7 không kiểm | — | Victoria: Ep23 6 từ, Ep24 16 từ | **B1–B2 · thiết kế** (RC6) + **phối hợp** (RC4) |
| **V6.** Mâu thuẫn "squad car" | — | — | ✓ | ✗ Ep20 hứa "squad car", Ep24 "an investigator walks her out" | ↓ | ✗ 3 lượt kiểm thiết kế bỏ lọt; ✓ bước 7 bắt (R1) | ✓ R1 sửa đúng tầng | Đã trả | **B2 · thiết kế**; QC thiết kế bỏ lọt |
| **V7.** Nhóm nhà tài trợ mờ | ⊕ "trước mặt mọi người" | — | ✗ (chủ ý) "look away rather than jeer" | ↓ | ✓ | ~ C = 8/10, không xét theo DNA-02 | — | Còn, mức nhẹ | **B1 · lựa chọn sáng tạo**, có rủi ro so với DNA-02 |
| **V8.** Nới cam kết C13, C14 | — | — | — | — | — | ✗ ghi `kept` không có `thay thế:` | — | Cam kết được báo là giữ đủ | **QC** (luật có nhưng không có phép kiểm máy) |

---

## 4. Những lỗ hổng thực sự của QC hiện tại (nhiệm vụ B)

### B1–B2. Tiêu chí nào cố định theo Bất công – Quả báo, tiêu chí nào dùng chung?

| Thành phần | Nằm ở | Đánh giá |
|---|---|---|
| A–F 20/15/15/25/15/10; bảng khoản bất công; sáu câu hỏi về "kẻ xấu"; Kiểm làm mềm bản phản diện | V1.4, ADAPTER F | **Riêng BC–QB**, và đã được cách ly đúng trong pack. Lỗ hổng: thang này cố định cho *mọi dạng truyện trong cùng thể loại*. r020 (lai dạng 2+5) dùng đúng trọng số của một truyện dạng 3 (bội bạc hôn nhân). Tổng điểm (77 → 82) không quyết định điều gì: kết luận lấy từ bảng phát hiện |
| G1–G8, Bản đồ lời hứa, cam kết IDEA, bảng phát hiện, khối Gate, "Hụt:/Tác dụng phụ:" | GENERAL_QC, STATUS_AND_GATES | **Dùng chung thật** |
| G3 "lực cản thua liên tục và dễ dàng"; điều kiện chặn lớp 1 số 2; danh sách Kiểm làm mềm ("lực cản còn đáng sợ không") | GENERAL_QC | **Trung lập có điều kiện**: giả định truyện có một lực cản chủ động. Với Sinh tồn hay Tình cảm, lực cản có thể là hoàn cảnh hoặc chính nhân vật. Không sai, nhưng cần DNA định nghĩa "lực cản" là gì |
| §5.3 cấm đề xuất "cho nhân vật trung tâm tha thứ", "làm đối lập đáng thông cảm" | GENERAL_QC | **Nghiêng BC–QB**, đã có ngoại lệ "trừ khi DNA/IDEA đòi". Với một DNA chữa lành hay chuộc lỗi (như DNA-08), đó lại là cơ chế lõi. Nên chuyển danh sách cụ thể sang adapter, lớp chung chỉ giữ nguyên tắc |

**Kết luận:** lớp chung đã khá sạch (`lint-shared` qua, và kiểm bằng mắt cũng thấy vậy). Vấn đề đa thể loại thật sự là thứ khác. Nếu một thể loại **chưa có chuẩn QC riêng**, lớp 2 của nó chỉ còn "bảng DNA" (đếm cơ chế có mặt). Và lớp 1 không có mô hình "tác dụng kỳ vọng" để bù vào. Một DNA mới sẽ được kiểm *yếu hơn* BC–QB, chứ không phải bị kiểm sai theo BC–QB.

### B3. QC có vận dụng toàn bộ DNA không?

Đọc thì có, và đã được chứng minh bằng máy. Vận dụng thì có chọn lọc:
- Bảng DNA trong ADAPTER F.5 chỉ hỏi năm cơ chế Tầng 1, các đặc tính Tầng 2 đã chọn, các bước thuật toán và các bẫy.
- Nó không hỏi **ai** thực hiện cơ chế. Ví dụ DNA-06 đòi chính nhân vật chính chặt điểm tựa.
- Nó cũng không hỏi cảnh có tạo được **tác dụng kỳ vọng** mà mỗi module tự khai ở mục 5 không. Mỗi module DNA đều có sẵn mục "Tác Dụng Cảm Xúc Kỳ Vọng" và "Điều Kiện Áp Dụng", nhưng QC chưa từng dùng chúng (0/3 lượt chạy).

### B4. QC kiểm tác dụng hay kiểm sự hiện diện?

Nguyên tắc ("chấm tác dụng, không chấm sự có mặt") đã được viết ra, nhưng luật trạng thái đi ngược lại nó:
- `phải sửa` đòi chỉ ra cơ chế bị *hụt*.
- Một cảnh *có* cơ chế nhưng giao yếu thì rơi xuống `lựa chọn sáng tạo` (RC2).
- Lý do cho qua thường là lý do cấu trúc ("luật là điều kiện công bằng của cú lật", "bản lề của Emily nằm ở Ep12, Ep17"). Lý do kiểu này không trả lời được câu hỏi trải nghiệm: ở đúng khoảnh khắc đó người xem chờ gì, và lực nào đang ép trên màn hình.

### B5. QC có kiểm lời hứa IDEA mà không tự đổi cam kết không?

Phần lớn là có: bảng cam kết lập trước, đối chiếu sau, trích nguyên văn IDEA. Lỗ hổng là Q4. Luật `thay thế:` không có phép kiểm máy (QC_AUDIT §5 đã chủ ý không thêm), và người kiểm bỏ qua nó ở đúng hai cam kết chạm vào vai trò của Emily ở cao trào.

### B6. QC có tin nhãn, hồ sơ thiết kế hay kết luận QC trước không?

- **Nhãn và hồ sơ:** thứ tự đọc (nội dung trước, nhãn sau) được giữ. Không thấy chỗ nào dùng nhãn để chứng minh. Riêng con số "giữ thế ít nhất tám lần" trùng với cách đếm của chính kế hoạch tập ("ít nhất bảy lần", `02-episode-plan.md` §4). [GT] Không chứng minh được rằng người kiểm bị ảnh hưởng.
- **Kết luận QC trước:** các báo cáo kiểm lại thừa kế nguyên văn những mục `lựa chọn sáng tạo` ("Như design-check.md", "Giữ như script-qc.md"). Theo luật "không chấm lại", điều này đúng. Hệ quả: một khi đã xếp sai ở lượt đầu thì không cơ chế nào xem lại.
- **QC kịch bản không thừa kế mục hẹn kiểm của QC thiết kế** (RC4). Tức là nó thừa kế sai thứ: giữ lại các mục đã cho qua, bỏ mất các mục đã hẹn kiểm.

### B7. Cơ chế sửa có làm nghèo sáng tạo hoặc tăng thủ tục không?

- **Không làm mềm.** Mục Kiểm làm mềm và bản so trước/sau đều cho thấy điều này. R1 còn làm quả báo nặng hơn.
- **Có tăng thủ tục.** Bằng chứng ở V2 và V3: hệ quy tắc phình 2.4 lần; Ep12 thành cảnh giải thích luật; file thiết kế dài 12,069 từ, dài hơn chính kịch bản (khoảng 7,500 từ).
- Cơ chế gây ra điều này: G4 và G8 đòi quy tắc nhất quán, nhưng không ai đòi gợi ý sửa phải ưu tiên *bớt quy tắc*. QC V1.4 §10 có ý đó ("Sửa đơn giản bằng hành động trước"), nhưng bảng phát hiện không có ô nào buộc người kiểm áp nó vào chính gợi ý của mình.

---

## 5. Kiến trúc QC động theo DNA (nhiệm vụ C)

### 5.1. Nguyên tắc

1. **Ba nguồn, một hồ sơ.** Khi bắt đầu QC, hệ thống ghép một **Hồ sơ QC** từ ba nguồn:
   - (a) quy tắc kể chuyện chung;
   - (b) hợp đồng QC do DNA đã duyệt tự khai;
   - (c) lời hứa và cam kết của IDEA, cùng các lựa chọn mà thiết kế đã thực sự dùng.
   Người kiểm chấm theo hồ sơ này. Không chấm theo một thang cố định.
2. **DNA tự khai tác dụng, QC đo tác dụng.** Mỗi cơ chế trong DNA khai bốn thứ, trích nguyên mục DNA:
   - tầng (cốt lõi / ưu tiên / tùy chọn);
   - tác dụng cảm xúc kỳ vọng;
   - dấu hiệu quan sát được trên màn hình;
   - bẫy làm nhạt.
   DNA V1.1 đã có đủ bốn thứ này cho cả 8 module (mục 2, 5, 6, 7 của mỗi module). Không cần sửa DNA, chỉ cần trích ra trong ADAPTER.
3. **Không thang trọng số mặc định.** Thứ tự ưu tiên lấy từ chính truyện: lời hứa IDEA → cơ chế cốt lõi của DNA → cơ chế ưu tiên mà thiết kế chọn → mô típ tùy chọn (chỉ khi truyện dùng). Thể loại có chuẩn riêng (BC–QB với A–F) có thể giữ bảng điểm làm tham khảo, nhưng tổng điểm không vào kết luận.
4. **Không thêm agent, không thêm vòng.** Vẫn một người kiểm, một vòng phát hiện, một lần kiểm lại. Thứ duy nhất mới là một công cụ ghép hồ sơ (tất định, không gọi model).

### 5.2. Hồ sơ QC: cách hình thành

```
DNA đã duyệt ──► ADAPTER mục "Hợp đồng QC" (bảng trích: cơ chế | tầng | tác dụng kỳ vọng | dấu hiệu | bẫy | mục DNA)
                                │
Thiết kế (## DNA) ──► cơ chế nào được chọn, module nào được kích hoạt, ở cụm nào
                                │
IDEA + 00-intake ──► lời hứa trải nghiệm (nguyên văn), cam kết C#, phần để mở
                                │
QC trước ──► mọi mục `kiểm ở bước sau` còn mở (mã, phép kiểm, tiêu chí)
                                ▼
          tools/qc_profile.py → <run>/qc/profile.md (đưa vào prompt người kiểm)
```

`profile.md` không có nhận định. Nó chỉ liệt kê những thứ người kiểm *phải trả lời*:
- **Các trọng tâm** (thường 4–7): mỗi lời hứa IDEA và mỗi cơ chế cốt lõi đã dùng là một trọng tâm. Mỗi trọng tâm kèm câu hỏi tác dụng lấy từ DNA.
- **Danh sách tổn thất và mong chờ đã gieo**: người kiểm tự điền từ màn hình.
- **Các mục mang sang** (O#).

### 5.3. Báo cáo QC xoay quanh năm câu hỏi của chủ dự án

Báo cáo **thay** một số bảng hiện có, không cộng thêm:

| Câu hỏi | Phần trong báo cáo | Thay cho |
|---|---|---|
| 1. Truyện hứa trải nghiệm gì? | `## Bản đồ lời hứa` (giữ nguyên), thêm dòng "trọng tâm theo thứ tự ưu tiên" lấy từ hồ sơ | — |
| 2. Hành động thực tế có tạo được trải nghiệm đó không? | `## Trọng tâm`: mỗi trọng tâm một dòng gồm cảnh mạnh nhất, cảnh yếu nhất, **ai làm thế đổi và bằng gì** (hành vi/lựa chọn của người, hay văn bản/thủ tục/tuyên bố), và `đạt / một phần / hụt` | Bảng DNA F.5 và tổng A–F trong kết luận |
| 3. Khán giả đang chờ gì? | Bảng vòng giằng co (giữ nguyên) ở các cụm quyết định và **mọi khoảnh khắc yếu nhất** | Sáu câu hỏi không chuyên (với BC–QB, chúng trở thành câu hỏi tác dụng trong hồ sơ) |
| 4. Lời hứa trả đủ, một phần hay bị bỏ quên? | Bảng cam kết (giữ nguyên) + **sổ tổn thất và mong chờ**. Sổ này dựng từ danh sách đã gieo *trên màn hình*, không từ thiết kế. Mỗi dòng: `trả / một phần / bỏ quên` | Bảng khoản bất công do người kiểm tự chọn dòng (với BC–QB, các cột "kẻ gây hại mất gì" nằm trong sổ này) |
| 5. Nếu yếu, bước nào gây ra đầu tiên? | Cột `Xử lý / căn cứ` của mỗi `phải sửa` ghi thêm `Tầng gốc: IDEA / nhân vật / thiết kế / chia tập / viết` (QC V1.4 §11) | — |

### 5.4. Ba luật phân loại để chặn lối thoát (đều dùng chung, không gắn thể loại)

1. **Chức năng cần thiết khác với cách giao đạt.** Một khoảnh khắc yếu nhất chỉ được xếp `lựa chọn sáng tạo` khi người kiểm ghi được hai điều tại đúng khoảnh khắc đó: người xem đang chờ gì, và lực gì đang ép trên màn hình. Câu "chức năng này cần cho cú lật sau" không phải lý do. Sửa ở đây là **sửa cách giao, giữ chức năng**, không phải cắt.
2. **Ai làm thế đổi.** Ở cú lật và ở khoản trả trung tâm, nếu phần lớn thế đổi đến từ văn bản, thủ tục hay tuyên bố của người có quyền, phải có một trong hai thứ:
   - người xem *thấy* bên mất thế phản ứng và mất một thứ cụ thể;
   - nhân vật trung tâm giữ hành động hoặc lựa chọn bản lề ở đúng đoạn đó.
   Nếu không có thì ghi phát hiện. Luật không cấm cú lật thể chế (DNA §7.2 khuyến khích nó). Luật hỏi *ai* và *người xem thấy gì*. Đây là bản trung lập của 程序不替代人.
3. **Gợi ý sửa ưu tiên bớt cơ chế.** Một `phải sửa` về logic phải xét trước cách sửa bằng hành động hoặc bằng cách bớt quy tắc, rồi mới tới thêm quy tắc (QC V1.4 §10). Ô `Tác dụng phụ:` ghi rõ bản sửa thêm bao nhiêu quy tắc hoặc giải thích.

### 5.5. Ví dụ hồ sơ cho r020 (minh họa, dựng từ DNA V1.1 và thiết kế r020)

| Trọng tâm | Nguồn | Câu hỏi tác dụng | Kết quả nếu áp vào bản cuối [NĐ] |
|---|---|---|---|
| T1. Victoria mất quyền quyết định số phận họ | IDEA P1/O1; DNA-07 | Người xem có *thấy* lúc bà ta mất quyền không? Ai làm? | Một phần: tuyên bố của Okafor; được cứu một phần bằng bộ đàm bị tắt và cuộc gọi không ai nghe |
| T2. Emily khiến những người bị coi là gánh nặng không còn ai dám xem thường | IDEA P3; C14 | Cư dân có tự giành vị thế bằng hành động không? Mọi người bị hại đều được trả chưa? | Một phần: Ep14, Ep18, Ep20 mạnh; 11 cư dân bị bỏ quên |
| T3. Hành động quyết định là của Emily | Intake; IDEA A4 | Ở mỗi lần thế đổi của cao trào, ai làm? | Một phần: 2/14 |
| T4. Chặt điểm tựa và cắn xé | DNA-06 ("nhân vật chính ra tay chặt…"; tác dụng: "hả hê… sụp đổ") | Mỗi lớp có thời gian để người xem hưởng không? | Một phần: mỗi lớp sụp trong một câu |
| T5. Sỉ nhục công khai, đám đông khuếch đại | DNA-02 (đã kích hoạt) | Đám đông có làm người xem muốn trừng phạt cả nhóm không? | Yếu, do chọn chủ ý; xét `lựa chọn sáng tạo` có lý do |
| T6. Vật chứng lật bài | DNA-04 | Bỏ thuật ngữ đi, người xem còn hiểu không? (O5) | Chưa kiểm (RC4) |

Đặt cạnh bản cuối, hồ sơ này buộc người kiểm trả lời đúng những câu mà r020 đã né. Nó không thêm bảng nào ngoài sổ tổn thất, và sổ này thay cho bảng khoản bất công.

### 5.6. Với thể loại khác

Ví dụ Trùng sinh hay Sinh tồn: hồ sơ lấy trọng tâm từ hợp đồng QC của DNA *đã duyệt* của thể loại đó. Báo cáo này không tự viết nội dung DNA nào.
- Nếu DNA chưa có hợp đồng QC, `dna.py resolve` báo thiếu và runner dừng, như khi chưa có DNA.
- Lớp chung không chứa "phản diện", "quả báo", "người hùa". Ở lớp chung, "lực cản", "khoản phải trả" và "bên mất thế" được hiểu theo định nghĩa của DNA.

---

## 6. Danh sách file cần sửa và lý do (chưa sửa; chờ duyệt)

### 6.1. Bắt buộc: đã có bằng chứng trực tiếp

| # | File | Sửa gì (tối thiểu) | Ngăn tái diễn thế nào | Bằng chứng |
|---|---|---|---|---|
| M1 | `workflow/stages/07-script-qc.md`, `tools/gate.py`, `tests/test_tools.py` | Thẻ 07: đọc mọi mục `kiểm ở bước sau` trong báo cáo thiết kế đã niêm phong, trả lời theo mã (`đã kiểm` / `phải sửa`). Gate kịch bản đóng nếu một mục O# có `Bước kiểm` chứa 6 hoặc 7 mà không có dòng trong `script-qc` hoặc `script-recheck` | Biến lời hẹn thành nghĩa vụ có máy kiểm. Không còn mục rơi giữa hai bước | RC4: O4, O5, O12 |
| M2 | `workflow/qc/GENERAL_QC.md` §0 bước 3; thẻ 03, 07 | Bản đồ lời hứa thêm mục (f) **sổ tổn thất và mong chờ đã gieo**: người, nhóm hoặc khoản đã chịu tổn thất hay đã được hứa *trên màn hình* → `trả / một phần / bỏ quên`. Với BC–QB, sổ này mang các cột của bảng khoản bất công (ADAPTER F.3 trỏ vào đây, không lập hai bảng) | Danh sách dựng từ màn hình, không từ trí nhớ của người kiểm. Khoản bị quên hiện ra ở dạng một dòng trống | RC5: 11 cư dân, 0/5 báo cáo |
| M3 | `GENERAL_QC.md` G3 và bảng vòng giằng co (`ADAPTER.md` F.2); `ADAPTER.md` F (phân loại lớp 2) | Cột "Ai/cách nào tiếp sức hoặc phản công" ghi rõ *hành vi người* hay *văn bản/thủ tục/tuyên bố*. Thêm luật 5.4-2 vào lớp chung. Thêm vào ADAPTER một quy tắc vận hành QC có ghi nguồn: V1.4 §1 ("Có bằng chứng không đồng nghĩa đã có cao trào"), §10, DNA-06 điểm 1 | Đưa lại ý của 程序不替代人 mà không cấm cú lật thể chế. Người kiểm phải ghi *ai* làm thế đổi | RC1: r020 (2/14), r015 (`OPEN_ISSUES` C1b), r010 (C1). **Cần chủ dự án quyết C1b và D1**, vì đây là thay đổi nội dung adapter |
| M4 | `GENERAL_QC.md` §0 bước 4; `STATUS_AND_GATES.md` §1 | Luật 5.4-1: khoảnh khắc yếu nhất chỉ được `lựa chọn sáng tạo` khi ghi được "người xem chờ gì + lực ép trên màn hình tại đây". "Cần cho cú lật sau" không phải lý do; sửa là sửa cách giao, không cắt | Chặn đúng lối thoát đã dùng ở 11/12 khoảnh khắc yếu nhất của r015 và r020 (tính phần lực hút) | RC2. **Vấn đề có bằng chứng mạnh; hiệu quả của cách sửa chưa chứng minh** (xem 7.1) |
| M5 | `GENERAL_QC.md` §5 điểm 4; thẻ 04 | Luật 5.4-3: gợi ý sửa logic ưu tiên hành động hoặc bớt quy tắc. `Tác dụng phụ:` ghi số quy tắc hoặc giải thích được thêm | Chặn vòng "vá quy tắc → lỗi quy tắc mới" | RC3: 197 → 468 từ; O11, R2 |

### 6.2. Kiến trúc QC động (nhiệm vụ C): bắt buộc nếu chủ dự án chọn đi đa thể loại

| # | File | Sửa gì | Lý do |
|---|---|---|---|
| D1 | `genres/_TEMPLATE/ADAPTER.md`, `docs/ADD_NEW_DNA.md`, `genres/_TEMPLATE/manifest.json` | Thêm mục bắt buộc **"Hợp đồng QC"** (bảng: cơ chế, tầng, tác dụng kỳ vọng, dấu hiệu, bẫy, mục DNA, tất cả trích nguyên văn). Manifest thêm `qc_contract: true`; `dna.py resolve` trả mã lỗi nếu thiếu | Thể loại mới có thước đo tác dụng ngay từ đầu, không phải mượn A–F |
| D2 | `genres/BATCONG_QUABAO/ADAPTER.md` F | Điền hợp đồng QC từ mục 2, 5, 6, 7 của DNA-01…08 và Phần I mục 2. Sáu câu hỏi không chuyên thành câu hỏi tác dụng gắn với từng trọng tâm. A–F giữ làm bảng tham khảo, không vào kết luận | Dùng phần "tác dụng kỳ vọng" DNA đã có mà QC chưa từng dùng (0/3 lượt). **Cần quyết D2** (giữ V1.4 nguyên văn); file V1.4 không đổi byte nào |
| D3 | `tools/qc_profile.py` (mới), `tools/run.py`, `tools/qc_only.py` | Ghép `qc/profile.md` (5.2) và đưa vào prompt người kiểm. `gate.py` kiểm mỗi trọng tâm và mỗi mục mang sang đều có dòng trả lời | Tất định, không gọi model, không thêm agent |
| D4 | `workflow/stages/03-design-check.md`, `07-script-qc.md` | Bố cục báo cáo theo bảng 5.3; bỏ các mục bị thay | Báo cáo ngắn hơn, mỗi phần trả lời một câu hỏi của chủ dự án |

### 6.3. Cải tiến chưa đủ căn cứ: chỉ thử, chưa áp

| # | Đề xuất | Vì sao chưa đủ căn cứ |
|---|---|---|
| X1 | Bảng cam kết tách hai cột "Chủ thể IDEA / Chủ thể trên màn hình". Gate đòi `thay thế:` khi hai cột khác nhau | Bằng chứng chỉ có 2 dòng (C13, C14) trong một lượt; có thể gây điền cho đủ |
| X2 | Thẻ 02: khi kế hoạch ≥ 95% trần thời lượng, ghi cụm nào đang ≤ 1 câu mỗi bên; ưu tiên bỏ một lớp trả nợ thay vì nén mọi lớp | Một lượt chạy. Chưa biết bỏ lớp có làm hụt cam kết `outcome` không |
| X3 | Chuyển danh sách cụ thể ở `GENERAL_QC.md` §5.3 sang adapter | Chưa có thể loại thứ hai để chứng minh danh sách gây hại |
| X4 | Hai lượt QC độc lập hoặc lượt phản biện (D7 hướng 5) | Bằng chứng r020 không đòi hỏi điều này. Lỗi chủ yếu là phân loại và phối hợp, sửa được trong một lượt |

**Không đổi:** DNA V1.1 (giữ nguyên byte), V1.4 (giữ nguyên byte), `runs/`, `.gate/`, kiến trúc một workflow + pack, luật một vòng sửa.

---

## 7. Rủi ro, giới hạn xác minh, phương án kiểm nghiệm tối thiểu

### 7.1. Rủi ro sửa quá mức

- **M3 (người hay thủ tục)** có thể làm người viết tránh mọi cú lật thể chế. Đó là đi ngược DNA §7.2 và ví dụ FBI của chính DNA. Cách giữ: luật chỉ hỏi *ai làm* và *người xem thấy gì*, không đếm và không cấm. Mỗi phát hiện phải chỉ được bên mất thế không có phản ứng nhìn thấy, hoặc nhân vật trung tâm vắng ở bản lề.
- **M4 (khoảnh khắc yếu)** có hai rủi ro ngược chiều:
  - Lối thoát dời sang chỗ khác. Ở V0.3, `lựa chọn sáng tạo` tăng từ 12 lên 43; ở V0.2a, lối thoát dời sang "không phải lõi" (`docs/AUDIT.md` §2.6).
  - Người viết chèn đối đầu giả vào mọi tập cầu nối. Người đọc mù J từng nghiêng về "thêm đối đầu".
  Cách giữ: luật đòi một câu trả lời cụ thể (chờ gì, lực ép gì), không đòi số lượng. Và sửa là sửa *cách giao*.
- **M2 (sổ tổn thất)** có thể thành điền nhãn, như Ledger cũ. Cách giữ: chỉ người kiểm lập sổ, từ màn hình. Người viết không có sổ này.
- **D1–D3 (hồ sơ động)**: nếu mục "tác dụng kỳ vọng" của một DNA mơ hồ, hồ sơ sẽ thành khuôn rỗng. Cách giữ: hồ sơ chỉ trích nguyên văn, và chủ dự án duyệt hợp đồng QC cùng lúc với DNA.
- **Viết an toàn hơn**: không đề xuất nào hạ cường độ. Ba luật ở 5.4 đều đòi *thêm* người, hành vi và phản ứng ở bản lề, không đòi giảm.

### 7.2. Giới hạn xác minh

- Bằng chứng chính chỉ từ một lượt chạy (r020). Lặp lại một phần ở r015 (Q1, C1b) và r010 (C1). Người viết và người kiểm cùng một model.
- Các đánh giá về lực hút ([NĐ]) là đọc văn bản. Chưa có video hay khán giả thật.
- Số đếm dùng regex trên định dạng tập (2.0). Ranh giới thoại / hành động có thể lệch vài phần trăm.
- Không đọc trọn mọi tập. Ep1, 3–11, 14–16, 18 chỉ xem qua số đếm, các trích dẫn trong QC, và diff. Kết luận không dựa vào chi tiết của các tập này.
- Chưa kiểm được rằng các đề xuất sẽ làm QC *bắt nhiều lỗi lõi hơn*. Theo `QC_AUDIT_20261122.md`, hai lượt cùng luật chỉ trùng nhau 29–40%.

### 7.3. Kiểm nghiệm tối thiểu (khi đã được duyệt; không chạy trong nhiệm vụ này)

| Bậc | Phép kiểm | Chi phí | Tiêu chí đạt |
|---|---|---|---|
| T1 | Unit test và phát lại `gate.py` trên các niêm phong có sẵn của r020 | 0 lượt model | Với luật M1, cổng kịch bản r020 phải **đóng** vì O4, O5, O12. Lint-shared OK. Test cách ly thể loại vẫn qua |
| T2 | `tools/qc_profile.py` trên r020, r015, r010 | 0 lượt model | Hồ sơ liệt kê đúng các trọng tâm ở 5.5 và các mục mang sang; không có thuật ngữ BC–QB trong phần chung |
| T3 | `qc_only.py` bước 7 trên `draft-1/` đã đóng băng của r020 với luật mới, **2 lượt** (vì độ lệch giữa các lượt lớn) | khoảng 2 lượt QC | Ở cả 2 lượt: (i) có dòng cho 11 cư dân; (ii) trả lời O5 theo mã; (iii) Ep22–24 hoặc Ep12 có dòng `phải sửa` về cách giao, hoặc `lựa chọn sáng tạo` có đủ "chờ gì + lực ép"; (iv) không có đề xuất làm mềm; (v) số `phải sửa` không quá 2 lần hiện tại. Chấm theo các điểm đã biết này, không theo tổng điểm |
| T4 | Một IDEA thuộc thể loại thứ hai **có DNA đã duyệt**, chạy tới cổng thiết kế | 1 lượt tới thiết kế | Hồ sơ lấy trọng tâm từ hợp đồng QC của DNA đó; không câu hỏi nào về "phản diện / quả báo" nếu DNA không có |

### 7.4. Quyết định cần chủ dự án

1. Có đưa lại luật "người hay thủ tục" (M3) không? Đây là `OPEN_ISSUES` C1b. Đặt ở lớp chung (bản trung lập 5.4-2), ở adapter, hay cả hai?
2. A–F của BC–QB: giữ làm bảng tham khảo, không cộng vào kết luận (D2)? File V1.4 không đổi byte nào.
3. Có làm "Hợp đồng QC" bắt buộc cho mọi DNA mới (D1) không? Nếu có, DNA nào chưa có hợp đồng thì không chạy được.
4. Thứ tự triển khai đề xuất: M1 (máy, rủi ro thấp) → M2, M5 → M4, M3 → D1–D4. Kiểm T1–T2 sau mỗi bước, T3 sau M4 và M3.
