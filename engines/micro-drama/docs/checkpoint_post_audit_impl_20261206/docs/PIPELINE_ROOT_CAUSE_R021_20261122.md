# Truy nguyên pipeline từ lượt chạy r021-wedding (*TABLE ONE*, IDEA 21) — 22/11/2026

Phạm vi: audit chất lượng pipeline, không sửa r021, DNA V1.2, QC V1.4 hay workflow. Mọi đường dẫn tính từ `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\` (gọi tắt `R/` = `runs/r021-wedding/`, `LOG/` = `D:\MICRO_DRAMA_DNA_TEST_LOGS\r021-wedding\`). Workflow, ADAPTER, DNA và công cụ đều có giờ sửa trước lúc chạy (18:29), mã băm ADAPTER/DNA khớp `R/run.json`, nên các file hiện tại chính là bản đã nạp.

**Thước đo lỗi đã biết.** `R/KICH_BAN_SUA_SAN_XUAT.md` (tạo 21:32, sau khi xuất) là bản sửa sản xuất của `R/final script.md`. Diff hai file cho ra 10 chỗ sửa ở 9 tập: Ep6, Ep7 (×2), Ep10, Ep14, Ep15, Ep21, Ep22, Ep23, Ep25. Chúng trùng đúng năm nhóm lỗi trong yêu cầu audit. **Không bước QC nào (kiểm thiết kế, QC kịch bản, hai lần kiểm lại) mở mã phát hiện cho chỗ nào trong 10 chỗ này.**

---

## A. Kết luận chính

1. **Lỗi đối đầu yếu bắt đầu ở thiết kế, vì workflow thu hẹp phạm vi của DNA §4.**
   - DNA §4 viết: "Một phân cảnh Micro Drama đạt chuẩn phải vận hành như một chuỗi phản ứng dây chuyền gồm 7 mắt xích liên hoàn" (`genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.2.md:169`, tiêu đề "CỤM ĐỐI ĐẦU CẬN CẢNH").
   - Workflow lại chỉ đòi chuỗi lượt cho "các cụm gánh phim (thường ít)" (`workflow/stages/01-design.md:13`) và "các cụm đối đầu quyết định" (`ADAPTER.md` C dòng 7).
   - Hệ quả: C2 (Richard ở bãi xe), C3 (Troy) và C4 (Sloane) chỉ có một dòng tóm tắt.
   - Bảng tập còn ghi sẵn cách diễn mỏng: Ep7 "Daniel says almost nothing", Ep10 "Daniel refuses in one short line about consequences and she leaves" (`R/02-episode-plan.md:37,40`).
   - Mọi luật bắt lỗi phía sau đều dùng cùng phạm vi "cụm quyết định": thẻ 05 "Ở các cụm quyết định, viết hết các lượt"; ADAPTER F "chịu thua sau một lượt… ở một cụm quyết định". Vì vậy không bước nào còn quyền bắt lỗi này.

2. **Người viết tự chọn đoạn DNA mình sẽ nhận, và không ai kiểm việc chọn đó.**
   - Cột `DNA (mục)` do người viết điền ở bước 2.
   - Mục `4` chỉ được gắn cho Ep1–4. Không tập nào từ Ep5 tới Ep25 nhận nguyên văn chuỗi 7 mắt xích, kể cả các tập cao trào Ep19–24.
   - Ep6 và Ep10 lại nhận `8.2` ("Thoại ngắn, sắc bén…"), và hồ sơ Daniel ghi "short declaratives… answers with a fact or a consequence, not an argument" (`R/characters.md:23`).
   - Kết quả: "ít lời" đã thành "ít chống trả" ngay ở hồ sơ và bảng tập, trước khi có tập nào được viết.
   - Thẻ 03 và thẻ 07 không có câu nào kiểm cột này. Cơ chế dán nguyên văn DNA (sửa ngày 22/11) chỉ chuyển đi đúng thứ người viết đã chọn.

3. **QC dùng DNA như danh sách vế cần có, không như thước đo tác dụng. Điểm yếu được thấy nhưng không thành mã.**
   - Bảng vế DNA: design-check có 48 dòng, 46 dòng "khớp/không dính"; script-qc có 19 dòng, 17 khớp, 2 lệch (cả hai đều là Bitsy).
   - Mọi mục `phải sửa` của hai vòng QC chỉ thuộc ba loại: đối chiếu DNA hay sổ (O2, O3, R1, R2), thời lượng (O6), và một lỗi logic (O1). Không mục nào nói về chất lượng đối đầu.
   - Kiểm thiết kế có viết "C3 Daniel 'says almost nothing' trước Troy (chủ ý, nhưng là cụm phản bội của IDEA)" (`R/qc/design-check.md:112`), nhưng không mở dòng phát hiện nào. Điều này trái `workflow/qc/STATUS_AND_GATES.md:40` ("Mọi phát hiện nêu ở bất cứ đâu… đều có một dòng").
   - QC kịch bản còn lấy chính "Ep6 (bãi xe), Ep7 (huy hiệu)" làm bằng chứng mạnh cho mục B (`R/qc/script-qc.md:183`).

4. **Pipeline không có cơ chế theo dõi trạng thái vật chứng hay tài sản. Lỗi liên tục sinh từ thiết kế và kế hoạch, rồi đi thẳng tới bản cuối.**
   - Chiếc trâm bị cảnh sát thu, nhưng Celeste vẫn cầm nó. Lỗi này nằm ngay trong một dòng của thiết kế: Collins "finds… the brooch in the pocket" rồi "Celeste on the evening news holding up the brooch" (`R/01-story-design.md:151`).
   - Chữ "35 xe" xuất hiện lần đầu ở bảng tập (`R/02-episode-plan.md:37`, "Thirty-five trucks pull out"), dù thiết kế và Facts đều ghi 35 tài xế.
   - G8 của QC kịch bản ghi "trạng thái đạo cụ nhất quán" nhưng chỉ lần theo chiếc tạp dề và tấm huy hiệu (`R/qc/script-qc.md:161`).

5. **Mắt xích nguyên nhân của các cú lật không bị buộc phải có nguồn trên màn hình. Thêm vào đó, áp lực trần thời lượng đã được dùng để biện minh cho việc cắt lượt đối đầu.**
   - Điều kiện "hợp đồng thuê kho cứu tòa tháp" chỉ được gieo bằng một câu V.O. ở Ep6 (`R/draft-1/episodes/ep06.md:74`). Đến Ep22 thì thành "NOTICE OF ACCELERATION… DUE IMMEDIATELY" (`ep22.md:66`), không nối gì với Atlas hay hợp đồng thuê.
   - Kiểm thiết kế xếp động cơ quỳ là `lựa chọn sáng tạo` (O11) khi chưa có tập nào. Mục đó không được mang sang bước sau. Ở QC kịch bản, câu hỏi #3 trả lời "con số không mâu thuẫn" (`R/qc/script-qc.md:259`).
   - Bản cuối dài 39,9/40 phút. Lần kiểm lại chấp nhận ba chỗ "yếu nhẹ" vì chúng "nằm trong thứ tự cắt đã duyệt" (`R/qc/script-recheck-2.md:81`). Điều này trái `STATUS_AND_GATES.md:62`: bản sửa làm giảm đối đầu mà không giải quyết lỗi lớn hơn thì chính nó là lỗi mới.

**Cổng không cho qua sai theo luật hiện có.** Cổng chỉ kiểm hình thức (`tools/gate.py` `validate`/`cmd_check`), và báo cáo đã niêm phong không còn mục mở. Lỗi nằm ở nội dung luật và ở cách người kiểm áp luật, không nằm ở cổng. Có một ngoại lệ kỹ thuật: cổng không phát hiện được một phát hiện nằm ngoài bảng phát hiện (kết luận 3).

---

## B. Truy vết từng nhóm lỗi

Ký hiệu loại lỗi: **TK** = có từ thiết kế/kế hoạch · **V** = phát sinh khi viết · **S** = phát sinh khi sửa · **QC-0** = QC không phát hiện · **QC-pl** = QC phát hiện nhưng phân loại sai hoặc không ghi mã · **QC-s** = QC yêu cầu sửa nhưng bản sửa chưa giải quyết · **G** = cổng cho qua sai · **R** = lỗi riêng của truyện.

### B.A — Đối đầu chưa đủ mạnh (Ep6, Ep7, Ep10)

| Bước | Ep6 Richard ở bãi xe (C2) | Ep7 Troy bỏ đi (C3) | Ep10 Sloane ra giá (C4) |
|---|---|---|---|
| Thiết kế | Một dòng: "Daniel keeps his yard by promising Friday payroll and refuses Richard's offer" (`01-story-design.md:106`). Không có chuỗi lượt. Người chứng kiến chỉ đứng nghe: "Daniel's yard crew hear him refuse Richard" (`:222`) | Một dòng (`:107`) | Cụm bị gộp với lý do "strong absurd demand, but no state change on its own" (`:88`) |
| Hồ sơ | Richard chỉ có phản ứng khi mất điểm tựa (`characters.md:53`), không có cách ép lại khi bị từ chối giữa cụm | Daniel với Troy: "After that he says almost nothing to him" (`characters.md:18`) | Sloane "changes tone, not position" (`:81`): hồ sơ có chỗ cho cô ép lại |
| Bảng tập | Có ngân sách (C2 3,2 phút). Cột DNA không có `4` | "says almost nothing and watches what he takes" (`02-episode-plan.md:37`) | "one short line… and she leaves" (`:40`) |
| Viết | Đúng thiết kế: Richard ép lại một lần bằng tiền lương, Daniel không đáp lời đe dọa đó, Richard bĩu môi "Spoken like a man with one truck", hết cảnh (`draft-1/episodes/ep06.md:46-60`) | "Badge." / "With what?" (`ep07.md:44-56`) | Một câu, rồi "Daddy said you'd make a speech." (`ep10.md:19-23`) |
| Sửa | Cặp "forty hours" bị cắt vì thời lượng. Cặp này ở cảnh đồn cảnh sát, không phải cảnh bãi xe. Kiểm lại ghi "yếu nhẹ" | Không đổi | Không đổi |
| Kiểm thiết kế | Ep6 được chọn là khoảnh khắc yếu, nhưng vì "ba thông báo giấy". Cảnh bãi xe lại bị coi là lực giữ, nên ghi O7 `lựa chọn sáng tạo` | Ghi ở ô đoạn yếu nhất của mục B, không có mã | Không xét |
| QC kịch bản | Dùng làm bằng chứng mạnh cho mục B (`script-qc.md:183`). Tập này còn được đưa vào Keep (`:317`) | Dùng làm bằng chứng mạnh | Không xét |
| Loại | TK + QC-0 (QC-pl một phần) | TK + QC-pl + QC-0 | TK + QC-0 |

Vì sao luật hiện có không bắt được:
- Luật ADAPTER F nhắm cảnh "đối thủ **chịu thua** sau một lượt". Ở cả ba tập, phản diện không thua: hắn ném một câu khinh rồi rút đi, và cuộc đối đầu tắt mà thế không đổi. Không câu luật nào gọi tên kiểu yếu này.
- Bảng vòng giằng co ("3–5 cụm quyết định hoặc nghi yếu", ADAPTER F.2) chỉ dựng cho C1, C5, C8 và C9 ở cả hai vòng QC.
- Câu hỏi không chuyên số 4 ("đối thủ chính có cố giữ thế…") chỉ trỏ sang bảng cú đảo chiều, mà bảng đó không có C2, C3 hay C4 (`design-check.md:202`).

Về câu hỏi "ít lời có bị hiểu thành ít chống trả không": **có, và điều đó xảy ra trước bước viết.** Câu hồ sơ "says almost nothing" được chép gần nguyên văn vào ô bảng tập (thẻ 02 yêu cầu ô này mô tả chức năng, không mô tả cách nói). Sau đó, ở Ep6 và Ep10, đoạn `8.2` được dán kèm. Đoạn này nói nhân vật chính không đôi co dài dòng. Nó không nói nhân vật chính bỏ lượt chống, nhưng đặt cạnh ô bảng tập đã ghi sẵn "một câu" thì thành lý do cho lời đáp cụt.

### B.B — Bản ghi livestream có từ Ep5 nhưng đến Ep16–21 mới được dùng

- **Thiết kế cố ý trì hoãn, nhưng lý do chỉ che được việc đăng công khai.**
  - Margaret xin: "Don't make the whole world watch me put on that apron again" (`01-story-design.md:73`).
  - Daniel "watches it for the fall, not the jewelry" (`:211`).
  - Daniel giữ bài vì Vaughn cần phe kia ra tay (`:307`).
  - Không chỗ nào giải thích vì sao Daniel không đưa bản ghi cho cảnh sát (Ep6, Ep15) hoặc cho bên cho vay để chống điều khoản MAC. Ngay ở Ep5, Daniel còn nói "I post the whole thing, it's over tonight" (`draft-1/episodes/ep05.md:60-70`), tức là anh biết bản ghi gỡ được tội cho mình.
- **QC thấy đúng loại lỗi này nhưng chỉ áp cho clip công khai.**
  - O1 hỏi "vì sao không ai chỉ ra từ Ep14", nhưng chỉ xét clip 14 giây (`design-check.md:257`).
  - Kiểm thiết kế chấm vế giữ bài của `DNA-01.7` là "khớp" (`:157`).
  - G4 và G8 của QC kịch bản ghi "Ai biết gì đều có nguồn" (`script-qc.md:160-163`). Không câu hỏi nào nêu khoảng trống này.
- **Bản sửa của chủ dự án** (Ep15, `KICH_BAN_SUA_SAN_XUAT.md:1214-1230`): Daniel đưa file, Collins từ chối. Lý do giờ hiện trên màn hình là kênh cảnh sát bị chặn. Ep6 và hướng chống MAC vẫn chưa được xử lý.
- **Loại: TK + QC-pl** (O1 thấy loại lỗi nhưng không mở rộng phạm vi).
- Về câu hỏi trì hoãn là chủ ý hay do bỏ sót: **chủ ý ở mức đăng công khai, bỏ sót ở mức "dùng riêng".**

### B.C — Lỗi liên tục

| Lỗi | Xuất hiện đầu tiên | Bản nháp | QC | Loại |
|---|---|---|---|---|
| Trâm bị cảnh sát thu rồi Celeste lại cầm | Thiết kế, ngay trong một dòng (`01-story-design.md:151`; cùng ý ở `:167`, `:351`) | `ep14.md:58` trâm rơi ra → `:87` "She lifts the sapphire to the cameras" (cùng tối); `ep20.md:11`; `ep21.md:40` | G8 chỉ lần theo tạp dề và huy hiệu (`script-qc.md:161`). FIX-LOG còn lấy cảnh bản tin làm nguồn (`FIX-LOG.md:54`) | TK + QC-0 |
| "35 xe Cole" thay cho "35 tài xế" | Bảng tập, bước 2 (`02-episode-plan.md:37`), có từ trước vòng sửa thiết kế. Thiết kế và Facts ghi tài xế (`01-story-design.md:107,281`) | `ep07.md:61,65,71`; `ep25.md:40` "Cole trucks. Thirty-five." "A third of the yard" sai số học (35/140 = một phần tư) | QC tiếp nhận nguyên: "35 xe bị kéo đi" (`script-qc.md:63,87,286`) | TK (kế hoạch) + V + QC-0 |

Cơ chế hiện có:
- Một đoạn văn `Facts to preserve`. Thẻ 01 §9 liệt kê "Tên, tuổi, số tiền, ngày, quy tắc năng lực, ai biết gì", không có trạng thái vật chứng hay tài sản.
- Thẻ 05 dặn "Giữ đúng Facts" và đọc lại các tập trước.
- Không công cụ nào so trạng thái đạo cụ giữa các tập (đã grep `tools/gate.py`, `tools/run.py`).
- G8 có nhắc "trạng thái đạo cụ", nhưng ngay câu sau giới hạn: "chỉ đòi sửa logic khi nó làm khó hiểu lựa chọn, cái giá hoặc nguyên nhân thắng–thua" (`GENERAL_QC.md:55`). Lỗi chiếc trâm đúng là nguyên nhân thắng–thua (vật chứng của cú lật Ep20–21), nên ở đây người kiểm không áp luật có sẵn, chứ luật không thiếu.

### B.D — Cú quỳ ở Ep22–24 thiếu mắt xích nguyên nhân

- **Thiết kế có đủ chuỗi:**
  - bên cho vay chỉ tái cấp vốn khi có hợp đồng thuê neo 20 năm ở Harbor Point trước 29/5;
  - Atlas sẽ ký hợp đồng đó;
  - Cole là hãng duy nhất có sức chứa lạnh (`01-story-design.md:59,177,277`).
- **Kịch bản làm rơi hai mắt xích:**
  - Từ Ep7 đến Ep21 không tập nào nhắc lại điều kiện của bên cho vay. Chưa tập nào trước Ep22 nói Atlas là bên sẽ ký thuê.
  - Ep22 ghi "DUE IMMEDIATELY" mà không có nguyên nhân. Ngày 20/5 lại còn trước cả hạn 29/5 lẫn ngày đáo hạn 30/6, nên chi tiết này tự mâu thuẫn trên màn hình.
  - Ep23 ghi "No anchor, the lender takes the tower" mà không nói hợp đồng thuê gỡ được lệnh gọi nợ (`ep23.md:59`).
- **QC:**
  - O11 `lựa chọn sáng tạo` ở bước thiết kế, lập luận "Ep22–23 cho thấy…" khi chưa có Ep22–23. Mục này không được mang sang QC kịch bản, vì chỉ mục `kiểm ở bước sau` mới được chuyển (`STATUS_AND_GATES.md:20`).
  - QC kịch bản: G4 "mạnh", sổ "trả", hai dòng cú đảo chiều "đạt/đạt", câu hỏi #3 "con số không mâu thuẫn".
  - Câu gần nhất với lỗi chỉ chê cách thể hiện: "Cảnh yếu nhất là thông báo đòi nợ ở Ep22, chỉ qua màn hình điện thoại" (`script-qc.md:207`).
- **Bản sửa của chủ dự án:** đổi INSERT thành "MATERIAL ADVERSE CHANGE — ATLAS ANCHOR WITHDRAWN…", thêm một câu của luật sư nói hợp đồng thuê ký tối nay sẽ dừng lệnh gọi nợ, và thêm câu "None can fill that cold dock". Ba câu có hành động, không thêm cơ chế tài chính mới.
- **Loại: V** (mất mắt xích khi chuyển từ thiết kế sang cảnh) **+ QC-pl** (O11 kết luận trước khi có bằng chứng) **+ QC-0** ở bước 7. Luật G4 ("Con số và quy tắc quyết định kết quả có tự mâu thuẫn không?", `GENERAL_QC.md:47`) có sẵn; lỗi nằm ở cách người kiểm thực thi.

### B.E — QC đạt nhưng chất lượng chưa đạt: xem mục C.

---

## C. Đánh giá hệ thống QC

**DNA V1.2 có đang là chuẩn chính không? Có về hình thức, không về tác dụng.**

- Phần đối chiếu DNA chiếm phần lớn nỗ lực:
  - Prompt bước 7 có 152 dòng, trong đó dòng 10–102 là chỉ mục mã DNA kèm lệnh "đối chiếu nguyên văn từng vế" (`LOG/s7-script-qc.prompt.txt`).
  - Thẻ 03 "Đối chiếu DNA" hỏi về chủ thể, hành vi, đối tượng, thứ tự.
  - Ước theo số ký tự: khoảng 36% báo cáo QC kịch bản là đối chiếu, khoảng 25% là nhận định tác dụng lên người xem. Ở kiểm thiết kế là khoảng 55% so với 25%.
- Nguyên tắc "Chấm tác dụng, không chấm sự có mặt" (`GENERAL_QC.md:33`) có câu chữ, nhưng chỉ có ba chỗ thực thi nó:
  - bảng A–F (85/100, ô đoạn yếu nhất không bắt buộc có mã);
  - phép kiểm 2 của bảng cú đảo chiều (chỉ xét 2–5 cú lật quyết định, cả 6 dòng "đạt");
  - bảng 3 khoảnh khắc yếu nhất.
- Bảng 3 khoảnh khắc yếu nhất là cơ chế duy nhất đi săn cảnh yếu, và nó giới hạn ở 3 dòng. Cả ba dòng (Ep11, Ep12, Ep17) đều thành `lựa chọn sáng tạo`. Không dòng nào nằm ở các tập chủ dự án đã sửa.

**Vì sao QC để lọt lỗi, tách theo nguồn:**

| Nguồn | Bằng chứng |
|---|---|
| **Nội dung luật** | Phạm vi "cụm quyết định" ở thẻ 01, thẻ 05 và ADAPTER F. Luật "chịu thua sau một lượt" không phủ kiểu đối thủ rút đi sau một câu khinh. Không có luật nào về trạng thái vật chứng hay tài sản. Không có câu hỏi "nhân vật nắm bằng chứng sao không dùng" cho từng lần thua ở giữa. Mục `lựa chọn sáng tạo` ở cấp thiết kế không bị buộc kiểm lại trên cảnh thật. Không bước nào kiểm cột `DNA (mục)` |
| **Cách model thực hiện** (luật có mà không áp) | Phát hiện ở ô đoạn yếu nhất không mở mã (trái `STATUS:40`). G4 và câu hỏi #3 được trả lời "không mâu thuẫn". G8 không lần theo chiếc trâm. Kiểm lại chấp nhận làm yếu đối đầu vì "thứ tự cắt đã duyệt" (trái `STATUS:62`). Cột 4 của R5 dùng cảnh xảy ra sau (trái `GENERAL_QC.md:28`) |
| **Cách cổng xử lý** | Cổng đúng luật. Cổng chỉ không bắt được phát hiện nằm ngoài bảng. Đây là việc kỹ thuật làm được |

**Khâu sửa giải quyết nguyên nhân hay chỉ sửa hình thức?**
- R1 và R2 thêm nhịp ở Ep25, tức là sửa đúng khoản sổ còn thiếu.
- O6 là cắt chữ để vừa trần. FIX-LOG ghi "không bớt lượt đối đầu" (`FIX-LOG.md:61`), nhưng thực tế có bớt một lượt (Ep6 sc2).
- Vòng sửa không giải quyết được lỗi nào trong năm nhóm, vì QC không giao cho nó lỗi nào trong số đó.

**Lưu ý về độ tin cậy.** Các test mù hôm 22/11 cho thấy QC dao động rất lớn: độ trùng giữa các lượt cùng luật chỉ 29–40%, và các lượt chỉ bắt được 0–2 trên 14 lỗi đã biết. Vì vậy một lượt r021 chưa đủ để tách phần lỗi do luật khỏi phần do dao động. Hai điểm đầu của bảng trên (phạm vi "cụm quyết định", không có sổ trạng thái) không phụ thuộc dao động, vì luật đơn giản là không đòi. Phần còn lại cần kiểm bằng lượt mới.

---

## D′. Kế hoạch cuối đã chốt (quyết định của chủ dự án, 22/11/2026)

**Quyết định:**
1. DNA §4 áp cho mọi cuộc đối đầu có sức ép thực sự, không chỉ cụm quyết định. Không bắt mỗi cảnh chứa đủ 7 mắt xích; chuỗi có thể trải qua nhiều cảnh.
2. DNA §8.2: thoại ngắn, ít lời không có nghĩa là ít chống trả. Nhân vật phải có phản ứng tạo tác dụng, bằng lời hoặc bằng hành động.
3. Duyệt D1–D6. Không đặt số lượt đấu khẩu cố định. Không ép cảnh nào cũng phải có người hùa hay quả báo.
4. D7: giữ đủ thời lượng cho đối đầu và cao trào, không đặt ngưỡng 90% cứng.

**Nguyên tắc:**
- Sửa ở bước đầu tiên làm mất chất lượng.
- Không sửa DNA V1.2 hay QC V1.4.
- Không thêm agent, vòng QC hay bảng mới. Chỉ thay câu hoặc thêm câu vào các luật sẵn có, cộng hai phép kiểm hình thức trong `gate.py` cho các luật đã có.

| # | Bước gây lỗi | File | Sửa | Ngăn lỗi gì |
|---|---|---|---|---|
| D′1 | Thiết kế (bước 1) | `workflow/stages/01-design.md` §5 và phần `characters.md`; `ADAPTER.md` C dòng 7 | Chuỗi lượt cho **mọi cụm có đối đầu với sức ép thực sự**, không chỉ "cụm gánh phim (thường ít)". Cụm khác viết ngắn. Chuỗi có thể trải qua nhiều cảnh hoặc nhiều tập; không đặt số lượt. Hồ sơ ghi cả cách lực cản **ép lại ngay trong cảnh** khi bị chống, không chỉ cách phản ứng khi mất thế | C2, C3, C4 chỉ có một dòng; hồ sơ không cho phản diện cách ép lại |
| D′2 | Chia tập (bước 2) và nạp DNA | `workflow/stages/02-episode-plan.md`; `manifest.json` `bind_always`; `ADAPTER.md` D và E | Ô bảng tập không ghi độ dài hay độ ít của lời nói, chỉ ghi lượt và thế đổi. Mục `4` vào `bind_always.write`, để mọi tập nhận nguyên văn mà không phụ thuộc cột người viết chọn. ADAPTER E ghi lại nguyên văn hai quyết định 1–2 của chủ dự án (cách đọc §4 và §8.2), kèm câu "không ép mọi cảnh có người hùa hay quả báo" | Bảng tập khóa sẵn "says almost nothing" hay "one short line"; người viết không nhận §4; hiểu "ít lời" thành "ít chống trả" |
| D′3 | Viết (bước 5) và QC (bước 3, 7) | `workflow/stages/05-write.md`; `workflow/qc/GENERAL_QC.md` G3; `ADAPTER.md` F.2 và câu phân loại | Thẻ 05: "viết hết các lượt" áp cho mọi cuộc đối đầu có sức ép thực sự; lực cản không "chịu thua hoặc rút đi" sau một câu mà thế không đổi. G3 và F.2 chọn 3–5 dòng của bảng vòng giằng co theo **chỗ chuỗi mỏng nhất** trong các cuộc đối đầu đó, cộng cao trào. Câu phân loại `phải sửa` phủ thêm kiểu "rút lui sau một lượt mà thế không đổi", và kiểu nhân vật trung tâm đáp mà không tạo tác dụng | QC chỉ dựng bảng cho cụm đã mạnh; khen nhầm Ep6, Ep7; luật "chịu thua" không bắt được kiểu rút lui |
| D′4 | Cổng (kỹ thuật) | `tools/gate.py`; `STATUS_AND_GATES.md` §2; `ADAPTER.md` F.1 | Báo cáo kiểm đầu tiên: mỗi ô không trống của cột `Đoạn yếu nhất` hoặc `Chỗ yếu nhất` phải chứa một mã O# hoặc R# có trong bảng phát hiện. Đây là cách thực thi luật đã có ("Mọi phát hiện… đều có một dòng") | Phát hiện ghi ở ô điểm rồi bỏ đó |
| D′5 | Thiết kế, viết, QC (kỹ thuật) | `01-design.md` §9; `05-write.md`; `GENERAL_QC.md` G8 | Facts ghi vật, bằng chứng, tài sản dùng để thắng hay lật: ai giữ, ở đâu, đổi chủ ở tập nào; ghi cả đơn vị đếm. Bước viết đổi chủ thì sửa Facts trước. G8 lần theo đúng các vật đó | Chiếc trâm; 35 xe hay 35 tài xế |
| D′6 | QC (bước 3, 7) | `GENERAL_QC.md` §1b và G4; `03-design-check.md`; `STATUS_AND_GATES.md` §1; `tools/gate.py` | (i) Ở QC kịch bản, ô `Thế đổi do` trích câu hoặc hình nêu nguyên nhân, kèm `nguồn: EpN`; cổng kiểm có `nguồn:`. (ii) G4 hỏi: bằng chứng hay nguồn lực nhân vật trung tâm nắm từ sớm, ở mỗi lần thua lớn giữa chừng, màn hình có cho lý do chưa dùng không? (iii) Ở kiểm thiết kế, một kết luận dựa vào điều các tập *sẽ* cho thấy thì là `kiểm ở bước sau` cho QC kịch bản, không phải `lựa chọn sáng tạo` | Cú quỳ thiếu mắt xích; bản ghi bị giữ không lý do; O11 không được kiểm lại |
| D′7 | Chia tập (bước 2) và sửa (bước 8) | `02-episode-plan.md` (ngân sách); `08-script-fix.md` §4; `07-script-qc.md` (kiểm lại); `STATUS_AND_GATES.md` §4 | Ngân sách lập đủ chỗ cho các lượt của đối đầu và cao trào trước; nếu không vừa thì rút cụm cầu nối hoặc gộp cụm, không nén lượt, không đặt ngưỡng phần trăm. Cắt vì thời lượng thì cắt mô tả và cảnh cầu nối trước; không bỏ một lượt đối đầu trừ khi nó lặp lý lẽ. Lần kiểm lại xét chỗ cắt như mọi chỗ sửa; "thứ tự cắt đã duyệt" không phải lý do | Cắt "forty hours"; các chỗ "yếu nhẹ" được chấp nhận; cao trào bị nén |

**Không đổi:** DNA V1.2, QC V1.4, `run.py`, số agent, số vòng, số bảng. Không đặt số lượt đấu khẩu. Không ép mọi cảnh có người hùa hay quả báo.

**Triển khai và kết quả:** mục G cuối file.

---

## D. Kế hoạch sửa tối thiểu (bản đề xuất ban đầu; bản đã chốt ở D′)

Ưu tiên sửa ở bước đầu tiên làm mất chất lượng. Không thêm agent, vòng QC hay bảng mới. Các đề xuất chia làm hai loại: **nâng chất lượng cảm xúc** (D1–D3) và **bắt lỗi kỹ thuật** (D4–D7).

### Cần chủ dự án quyết trước: cách đọc DNA §4

DNA §4 nói "**Một phân cảnh** Micro Drama đạt chuẩn phải vận hành như một chuỗi … 7 mắt xích", với tiêu đề "cụm đối đầu cận cảnh". Workflow đang đọc là "chỉ các cụm quyết định, thường ít". Theo luật của chủ dự án (DNA đã duyệt là chuẩn bắt buộc), đây là chỗ workflow thu hẹp DNA. Tôi không tự chọn cách đọc. Có hai cách:
- **(a)** §4 áp cho mọi cảnh mà phe gây hại ép nhân vật chính mặt đối mặt.
- **(b)** §4 chỉ áp cho cụm quyết định, và DNA cần ghi rõ điều đó.

D1–D2 dưới đây viết theo cách (a). Nếu chủ dự án chọn (b), D1 và D2 rút về phần "bảng tập không quy định độ ít của lời đáp".

**Một câu hỏi phụ về `8.2`.** DNA không có lỗi ở đây. Đề nghị chủ dự án xác nhận rằng câu "Nhân vật chính không được đôi co giải thích dài dòng… Thoại ngắn, sắc bén" có nghĩa là lời ngắn nhưng vẫn phải là một lượt chống làm đổi thế, không có nghĩa là bỏ lượt. Nếu đúng vậy, thêm một câu vào ADAPTER E (không sửa DNA).

### D1 · Thẻ 01 §5 và ADAPTER C dòng 7: chuỗi lượt cho mọi cuộc đối đầu trực diện

- **Sửa:**
  - Thẻ 01, thay "Với các cụm gánh phim (thường ít)" bằng: "Với mỗi cụm có cảnh phe gây hại ép nhân vật trung tâm mặt đối mặt. Cụm quyết định viết đủ chuỗi; cụm khác viết ngắn: ai ép gì → chống bằng gì → bên ép đáp lại bằng gì → thế/cái giá đổi ra sao, trước ai."
  - ADAPTER C dòng 7: bỏ chữ "quyết định".
  - Không đặt số lượt.
- **Ngăn được:** C2, C3, C4 chỉ có một dòng tóm tắt; Ep6, Ep7, Ep10 kết thúc sau một câu.
- **Tác dụng phụ:** thiết kế dài thêm khoảng 3–4 dòng cho mỗi cụm. Có nguy cơ mọi cảnh đều thành đấu khẩu, nhưng thẻ 01 §5 sẵn có câu "lượt lặp cùng một lý lẽ là lặp đứng yên", và "lượt có giá trị khi đổi quyền lực…" vẫn là tiêu chí.
- **Kiểm chứng:** ở IDEA mới, mọi tập có cảnh phe gây hại ép mặt đối mặt đều có chuỗi trong thiết kế. Người đọc mù không chỉ ra được cảnh đối đầu nào "tắt sau một câu".

### D2 · Thẻ 02: ô bảng tập không quy định độ ít của lời đáp; cột `DNA (mục)` theo cảnh đối đầu

- **Sửa:**
  - Thêm một câu vào quy tắc cột: "Không ghi độ dài hay độ ít của lời nói/phản ứng (ví dụ 'says almost nothing', 'one short line'); ghi lượt và thế đổi."
  - Nếu chọn (a): tập có cảnh đối đầu trực diện ghi `4` trong cột DNA. Cách khác rẻ hơn: thêm `4` vào `manifest.json` → `bind_always.write`, để mọi tập nhận đoạn này (khoảng 34 dòng).
- **Ngăn được:** hồ sơ hay bảng tập khóa sẵn cách diễn mỏng; người viết không nhận đoạn DNA của chuỗi đối đầu.
- **Tác dụng phụ:** prompt viết dài hơn (nếu dùng `bind_always`). Có nguy cơ người viết áp chuỗi 7 mắt xích cho cả cảnh yên, nên cần câu "cảnh không có đối đầu thì đoạn này không áp" ở ADAPTER E.
- **Kiểm chứng:** grep cột bảng tập của lượt mới không còn chỉ dẫn kiểu độ dài. `dna.py bind` in `4` cho các tập đối đầu.

### D3 · ADAPTER F: chọn dòng bảng vòng giằng co theo chỗ yếu, và gọi tên kiểu "rút đi sau một câu"

- **Sửa** (thay câu, không thêm bảng):
  - F.2: thay "3–5 cụm quyết định hoặc nghi yếu" bằng "3–5 cảnh đối đầu trực diện có ít lượt nhất trong các cụm, cộng cao trào".
  - Câu phân loại "Đối thủ chính chịu thua sau một lượt… ở một cụm quyết định": đổi thành "ở một cảnh đối đầu trực diện, đối thủ chịu thua **hoặc rút lui** sau một lượt mà thế không đổi". Giữ nguyên ngoại lệ: im lặng hay rút lui làm bên đó mất một thứ nhìn thấy được thì không phải lỗi.
- **Ngăn được:** QC chỉ dựng bảng cho những cụm vốn đã mạnh và khen nhầm cảnh yếu (Ep6, Ep7).
- **Tác dụng phụ:** có thể sinh thêm mục `phải sửa`, kéo theo nguy cơ "chèn đối đầu giả". Thẻ 04 và thẻ 08 đã có câu chặn ("không chèn đối đầu giả khi sức ép, lựa chọn hay thay đổi quan hệ làm được"). Thời lượng có thể tăng (xem D7).
- **Kiểm chứng:** ở lượt mới, bảng vòng giằng co có ít nhất một cảnh không phải cao trào. Các cảnh người đọc mù chê là yếu nằm trong bảng.

### D4 · `tools/gate.py`: phát hiện nằm ngoài bảng (kỹ thuật)

- **Sửa:** ô "đoạn yếu nhất" của bảng A–F và câu "chỗ yếu nhất" của G1–G8 phải chứa một mã O# hoặc R# có trong bảng phát hiện. Thiếu mã thì cổng đóng. Đây là cách thực thi cho luật đã có (`STATUS:40`), không phải luật mới.
- **Ngăn được:** "C3 says almost nothing" được viết ra rồi bỏ đó.
- **Tác dụng phụ:** thêm vài dòng `lựa chọn sáng tạo` trong bảng phát hiện, tức là thêm giấy tờ. Đó là cái giá của việc buộc người kiểm kết luận.
- **Kiểm chứng:** test đơn vị. Phát lại trên `R/qc/design-check.md` phải đóng ở dòng 112 (chỉ là kiểm công cụ, không chạy lại r021).

### D5 · Thẻ 01 §9: trạng thái vật chứng và tài sản trong `Facts to preserve` (kỹ thuật)

- **Sửa:** thêm vào danh sách của §9: "vật, bằng chứng, tài sản dùng để thắng/lật: ai giữ, ở đâu, đổi chủ ở tập nào; đơn vị đếm (người hay xe)". Thẻ 05 đã có câu "Cần đổi một dữ kiện: đổi ở đó trước rồi sửa mọi tập". Áp câu đó cho cả việc đổi chủ. G8 khi đó lần theo danh sách này.
- **Ngăn được:** chiếc trâm, 35 xe/35 tài xế, và mọi lỗi đổi chủ đồ vật khác.
- **Tác dụng phụ:** Facts dài thêm vài dòng. Có nguy cơ khóa sớm, nhưng chỉ ghi vật đã có chức năng thắng/lật.
- **Kiểm chứng:** ở lượt mới, mỗi vật chứng của cú lật có một dòng trạng thái. Người kiểm (hoặc grep) không tìm thấy vật nào xuất hiện ở chỗ trái với trạng thái đã ghi.

### D6 · GENERAL_QC G4 và quy tắc nguồn: mắt xích nguyên nhân phải có nguồn trên màn hình; bằng chứng đang nắm phải có lý do chưa dùng (bắt lỗi nhân quả)

- **Sửa** (hai câu, mở rộng luật có sẵn):
  - (i) Câu "Bằng chứng phải có nguồn trên màn hình" (`GENERAL_QC.md` §0) áp cho cột `Thế đổi do` của bảng cú đảo chiều: trích câu hoặc hình nêu nguyên nhân, kèm `nguồn: EpN`.
  - (ii) Thêm vào G4: "Khi nhân vật trung tâm nắm một bằng chứng hay nguồn lực từ sớm, ở mỗi lần thua lớn giữa chừng, màn hình có cho lý do họ chưa dùng nó không?"
  - Thêm vào thẻ 03: một mục `lựa chọn sáng tạo` mà lý lẽ dựa vào điều các tập *sẽ* cho thấy thì phải là `kiểm ở bước sau` (đã có đường chuyển cho QC kịch bản).
- **Ngăn được:** cú quỳ thiếu mắt xích (Ep22–23); bản ghi bị giữ không lý do (Ep6, Ep15); O11 không bao giờ được kiểm lại.
- **Tác dụng phụ:** nguy cơ đẩy người viết thêm giải thích tài chính hay pháp lý. G8 đã dặn "sửa bằng hành động trước, không thêm cơ chế". Câu (i) chỉ đòi điều đã có trong thiết kế phải hiện trên màn hình, không đòi cơ chế mới (bản sửa Ep23 của chủ dự án là ví dụ: ba câu, không cơ chế mới).
- **Kiểm chứng:** ở lượt mới, mọi dòng cú đảo chiều có trích dẫn và nguồn. Câu hỏi #3 không còn trả lời chung kiểu "con số không mâu thuẫn" mà nêu câu "ai làm gì → vì sao bên kia buộc phải mất".

### D7 · Thẻ 02 và thẻ 08: chừa khoảng thời lượng, không cắt lượt đối đầu để vừa trần

- **Sửa:**
  - Thẻ 02: ngân sách lập tới khoảng 90% mức trên của đích. Đây là lề sai số, không phải chỉ tiêu nội dung. Đích 30–40 phút mà kế hoạch lập 39,9 phút thì không còn chỗ cho D1–D3.
  - Thẻ 08 §4: khi cắt vì thời lượng, cắt mô tả và cảnh cầu nối trước; không bỏ một lượt của cảnh đối đầu trừ khi lượt đó lặp lý lẽ. Lần kiểm lại không được dùng "thứ tự cắt đã duyệt" thay cho câu hỏi của `STATUS:62`.
- **Ngăn được:** cắt "forty hours" và các chỗ "yếu nhẹ" được chấp nhận; nén cụm cao trào (C8 dự kiến 9,7 phút, đo được 8,9).
- **Tác dụng phụ:** ít tập hơn hoặc cụm cầu nối ngắn hơn. Nếu đích của chủ dự án là "càng sát 40 càng tốt" thì đề xuất này đi ngược ý đó, nên cần chủ dự án quyết.
- **Kiểm chứng:** bản nháp đầu của lượt mới ≤ khoảng 36 phút; vòng sửa không có dòng "yếu nhẹ" do cắt vì thời lượng.

**Không đề xuất:**
- Không sửa DNA V1.2 hay QC V1.4.
- Không thêm agent, vòng QC hay bảng mới.
- Không đặt số lượt thoại.
- Không biến các chi tiết riêng của r021 thành luật: livestream, chiếc trâm, hợp đồng thuê là lỗi riêng của truyện. Luật chỉ lấy kiểu lỗi chung: bằng chứng chưa dùng, trạng thái đồ vật, mắt xích nguyên nhân.

---

## E. Cách kiểm nghiệm bằng IDEA mới

1. Áp các đề xuất chủ dự án duyệt. Chạy test đơn vị (`tests/`) và phát lại cổng trên các báo cáo đã niêm phong (chỉ chạy công cụ, không gọi model).
2. Một lượt `tools/run.py` với một IDEA Bất công – Quả báo **mới** (khoảng $35–60, theo chi phí r021 là $62,95), cùng model và cùng đích thời lượng.
3. Chấm trên bản nháp đầu (`draft-1/`), trước vòng sửa, để tách tác dụng của luật viết khỏi tác dụng của QC:
   - **Thiết kế** (D1, D2): đếm số cảnh đối đầu trực diện có chuỗi lượt so với tổng số; bảng tập không có chỉ dẫn kiểu độ dài lời.
   - **Kỹ thuật** (D4–D6): số lỗi liên tục hoặc nhân quả mà chủ dự án tìm thấy khi đọc; mỗi lỗi đó có bị QC mở mã không.
   - **Cảm xúc** (D1–D3, D7): chủ dự án đọc mù hai tập đối đầu không phải cao trào và cảnh cao trào, chấm "tắt sau một câu / có giằng co". Lấy 10 chỗ sửa ở r021 làm mẫu kiểu lỗi, không làm đáp án.
   - **QC** (D3, D4): trong các chỗ chủ dự án sẽ sửa ở lượt mới, bao nhiêu chỗ đã có mã trong bảng phát hiện. Ở r021 là 0/10.
4. **Tiêu chí giữ đề xuất:** thiết kế đủ chuỗi; tỷ lệ chỗ chủ dự án sửa mà QC đã có mã tăng rõ so với 0/10; độ dài và mật độ giải thích không tăng (đo `runtime.md` và số câu thủ tục ở các cảnh lật).
5. Một lượt chưa đủ để kết luận vì QC dao động lớn (mục C). Nếu kết quả mơ hồ, chủ dự án quyết có chạy lượt thứ hai không. Không tự mở thêm vòng.

---

## F. Giới hạn xác minh

- **Danh sách lỗi đã biết** lấy từ yêu cầu audit và diff `KICH_BAN_SUA_SAN_XUAT.md`. Tôi giả định file này là bản sửa của chủ dự án (giờ tạo sau khi xuất; không có ghi chú tác giả). Nếu không phải, mục "0/10" cần đọc lại.
- **Lập luận của model.** Tôi không đọc các file `LOG/*.jsonl`, nên không biết vì sao model chọn bỏ qua ở từng chỗ. Phân loại "nội dung luật" hay "thực thi" dựa trên việc luật có hay không có câu đòi, không dựa trên lập luận của model.
- **DNA V1.2.** Tôi đọc chỉ mục và §4. Các trích `8.2`, `3.2` lấy từ prompt viết (`LOG/write-ep06-10.prompt.txt`), qua agent phụ. Hơn mười câu trích then chốt đã được tôi mở lại file để kiểm. Các trích còn lại lấy từ báo cáo của ba agent đọc, chưa kiểm từng câu.
- **Các con số** "36%/25%" và "55%/25%" là ước lượng theo số ký tự của từng phần báo cáo, không phải phân loại từng câu.
- **Prompt bước 1 và bước 2** (`s1-design`, `s2-plan`) chưa đọc. Chưa biết đoạn `8.2` có ảnh hưởng tới việc viết "one short line" ở bảng tập không, hay câu đó chỉ đến từ hồ sơ.
- **Một điểm nghi chưa kiểm:** tiền bán nhà vừa trả lương (Ep9) vừa trả tiền bảo lãnh $50.000 (Ep15).
- Một lượt chạy không đủ tách phần do luật khỏi phần do dao động của model. D1, D2 và D5 không phụ thuộc vào điều này; D3, D4 và D6 cần lượt mới để chứng minh.

---

## G. Triển khai D′1–D′7 (22/11/2026)

**Bản trước khi sửa:** 12 file được sao nguyên vào `docs/before_r021fix_20261122/` (cùng cấu trúc thư mục).

**Không đổi:**
- `BATCONG_QUABAO_DNA_V1.2.md` (sha `16863a58…`) và `MICRO_DRAMA_QC_STANDARD_V1.4_REVISED_20261109.md` (sha `2cc1a22e…`).
- `tools/run.py`, `tools/dna.py`, `readcheck.py`.
- Mọi thư mục `runs/` (`.gate/seals.json` và `final script.md` của r021 vẫn giữ giờ sửa 20:55).
- Số agent, số vòng QC, số bảng.

### File đã đổi

| File | Dòng (+/−) | Nội dung |
|---|---|---|
| `workflow/stages/01-design.md` | +4/−4 | §5: chuỗi lượt cho **mọi cụm có đối đầu mang sức ép thực sự**. Cụm gánh phim viết đủ, cụm khác viết ngắn. Chuỗi có thể trải qua nhiều cảnh hoặc tập; không đặt số lượt. Ít lời không có nghĩa là ít chống trả. §6: bằng chứng hay nguồn lực nắm sớm mà dùng muộn thì ghi vì sao chưa dùng ở mỗi lần thua lớn. §9: Facts ghi ai giữ vật, bằng chứng, tài sản, đổi chủ ở đâu, và đơn vị đếm. `characters.md`: lực cản bị chống thì ép lại bằng gì ngay trong cảnh; giọng ít lời là cách nói, không phải mức chống trả (D′1, D′5, D′6) |
| `workflow/stages/02-episode-plan.md` | +2/−2 | Ngân sách lập chỗ trước cho các lượt của đối đầu và cao trào; không lập sát trần đến mức phải bỏ lượt (không ngưỡng phần trăm). Ô bảng tập không ghi độ dài hay độ ít của lời, chỉ ghi lượt và thế đổi (D′2, D′7) |
| `workflow/stages/03-design-check.md` | +1/−1 | Một kết luận dựa vào điều các tập *sẽ* cho thấy là `kiểm ở bước sau` cho QC kịch bản, không phải `lựa chọn sáng tạo` (D′6) |
| `workflow/stages/05-write.md` | +3/−3 | "Viết hết các lượt" áp cho mọi cuộc đối đầu có sức ép thực sự. Lời đáp ngắn vẫn phải tạo tác dụng. Lực cản không chịu thua hay rút đi sau một câu mà thế không đổi. Vật và tài sản ở đúng người, đúng nơi; đổi chủ thì xảy ra trên màn hình; giữ đơn vị đếm. Lô sau viết gọn thì gọn ở mô tả và cảnh cầu nối, không bỏ lượt (D′3, D′5, D′7) |
| `workflow/stages/07-script-qc.md` | +1/−1 | Khi kiểm lại: chỗ cắt vì thời lượng được xét như mọi chỗ sửa; "thứ tự cắt đã duyệt" không làm nó hết là lỗi (D′7) |
| `workflow/stages/08-script-fix.md` | +1/−1 | §4: cắt vì thời lượng thì cắt mô tả và cảnh cầu nối trước; không bỏ lượt đối đầu hay cao trào trừ khi lượt đó lặp lý lẽ; không vừa thì dừng, báo chủ dự án (D′7) |
| `workflow/qc/GENERAL_QC.md` | +5/−4 | §1: chỗ yếu nhất là một phát hiện, có mã. G3: xét các cuộc đối đầu có sức ép thực sự, ưu tiên chỗ chuỗi mỏng nhất; thêm kiểu "rút đi sau một câu"; lời đáp ngắn phải có tác dụng. G4: câu hỏi về bằng chứng đã nắm mà chưa dùng. G8: lần theo vật trong Facts. §1b: điểm mới "Nguồn của thế đổi" (`nguồn: EpN` ở QC kịch bản) (D′3, D′4, D′5, D′6) |
| `workflow/qc/STATUS_AND_GATES.md` | +2/−1 | §2: ô `Đoạn yếu nhất` / `Chỗ yếu nhất` ghi mã (cổng kiểm). §4: chỗ cắt vì thời lượng là một chỗ sửa (D′4, D′7) |
| `genres/BATCONG_QUABAO/ADAPTER.md` | +12/−8 | C dòng 7: bỏ giới hạn "quyết định". D: thêm `4` vào nhóm mục áp cho mọi tập; ngân sách cho chuỗi `4`. E: thêm `4` vào danh sách dán, cùng đoạn **"Cách đọc đã duyệt (chủ dự án, 22/11/2026)"** cho `4` và `8.2`, gồm câu không ép người hùa hay quả báo ở mọi cảnh. F.1: ô đoạn yếu nhất có mã. F.2: chọn dòng theo chỗ chuỗi mỏng nhất. Phân loại: thêm kiểu rút lui sau một lượt mà thế không đổi (`Hụt: 4`), và phản ứng của nhân vật chính không tạo tác dụng (`Hụt: 8.2`). sha mới `33daa281…` |
| `genres/BATCONG_QUABAO/manifest.json` | +2/−1 | `bind_always.write` = `2, 4, 5.0, 7, 8`, kèm ghi chú (D′2) |
| `tools/gate.py` | +33/−2 | `weakest_problems`: ở báo cáo kiểm đầu, mỗi ô không trống của cột `Đoạn yếu nhất` / `Chỗ yếu nhất` phải có mã O# hoặc R# có trong bảng phát hiện; bỏ qua dòng Tổng và ô "không có". Bảng cú đảo chiều ở QC kịch bản: ô `Thế đổi do` phải có `nguồn: EpN` (D′4, D′6) |
| `tests/test_tools.py` | +73/−1 | 6 test mới (`R021Fixes`, `R021Binding`). Mẫu cú đảo chiều mặc định nay có `nguồn: Ep2` |

Các file thuộc `workflow/` không chứa thuật ngữ riêng của thể loại (`lint-shared` OK). Những chỗ nói theo thể loại (người hùa, quả báo, `8.2`) chỉ nằm trong ADAPTER.

### Test kỹ thuật

- `python -B -I -m unittest discover -s tests`: **79/79 OK** (trước khi sửa là 73/73).
- `python -B -I tools/dna.py lint-shared`: OK (13 file dùng chung). `dna.py resolve BATCONG_QUABAO`: OK.
- **Phát lại luật mới trên các báo cáo đã niêm phong** (`gate.py revalidate`, chỉ đọc, không gọi model, không chạy lại r021):
  - r021 `design-check.md`: 4 lỗi định dạng mới, đều là ô đoạn yếu nhất của A–F không có mã. Trong đó có dòng B "C3 Daniel 'says almost nothing'" (dòng 112).
  - r021 `script-qc.md`: 10 lỗi mới. 6 ô `Thế đổi do` không có `nguồn: EpN`, kể cả dòng cú quỳ Ep22–24. 4 ô đoạn yếu nhất không có mã, kể cả dòng B.
  - Nghĩa là với luật mới, hai báo cáo này không niêm phong sạch được: người kiểm sẽ phải mở mã cho các ô đó và chỉ ra nguồn trên màn hình của nguyên nhân.
  - r020, r015, r010 cũng có lỗi mới cùng loại.
- Kết quả cổng đã lưu không đổi: r021 script vẫn OPEN. r020, r015, r010 vẫn CLOSED như từ đợt M1 (vì mục mang sang), không do lần sửa này. Lý do: `check` dùng lỗi định dạng ghi lúc niêm phong, luật mới chỉ áp cho lần niêm phong sau.

### Giới hạn của đợt này

- **Phép kiểm của cổng chỉ là hình thức.** Cổng biết ô có mã và có `nguồn:`, không biết mã đó kết luận đúng hay sai, cũng không biết nguồn có thật sự nêu nguyên nhân không. Người kiểm vẫn có thể ghi `lựa chọn sáng tạo` cho một đối đầu yếu.
- **Các câu luật về chất lượng đối đầu** (D′1–D′3, D′7) chưa có lượt viết nào dùng. Không được coi là đã cải thiện kịch bản cho tới khi chạy kiểm nghiệm ở mục E với một IDEA mới.
- **Rủi ro cần theo dõi ở lượt mới:**
  - Lời giao việc dài thêm (đoạn `4` khoảng 34 dòng ở mọi tập).
  - Bảng phát hiện dài thêm vài dòng `lựa chọn sáng tạo`.
  - Có thể xuất hiện đấu khẩu giả ở cảnh không cần. Các thẻ đã có câu chặn: "không chèn đối đầu giả", "lượt lặp cùng lý lẽ là lặp đứng yên", và "cảnh không có đối đầu mang sức ép thì `4` không áp".
  - Thời lượng có thể tăng vì không còn được nén lượt.
- **Những điểm đã nêu ở mục C nhưng chủ dự án chưa duyệt sửa, nên chưa làm:**
  - kiểm toàn bộ cột `DNA (mục)` ngoài mục `4`;
  - giới hạn 3 dòng của bảng khoảnh khắc yếu.
