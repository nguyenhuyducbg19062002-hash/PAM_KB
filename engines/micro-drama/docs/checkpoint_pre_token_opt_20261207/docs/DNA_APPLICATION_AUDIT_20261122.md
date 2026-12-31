# Vận dụng DNA trong workflow: nơi chứa hướng dẫn, r020 đã dùng gì, và sửa cơ chế — 22/11/2026

Phạm vi:
- workflow `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV` (v2.0-dev) và lượt chạy `runs/r020-bells` (*The Bells They Took*, 25 tập).
- Không sửa DNA V1.1, chuẩn QC V1.4, `runs/` hay `.gate/`.
- Không chạy model nào. Không chép thêm luật sáng tác nào của DNA vào `workflow/`.

Nguồn đã đọc:
- DNA V1.1 toàn văn (548 dòng), `ADAPTER.md`, `WORKFLOW.md`, các thẻ 00–09, `GENERAL_QC.md`, `tools/run.py`, `tools/dna.py`.
- r020: `00-intake.md`, `01-story-design.md`, `characters.md`, `02-episode-plan.md`, báo cáo QC, `FIX-LOG.md`.
- Log của người viết ở các bước s1, write-ep01-05, write-ep21-25 (`D:\MICRO_DRAMA_DNA_TEST_LOGS\r020-bells\`).
- Đủ 25 tập `draft-1/episodes/`. Một agent đọc độc lập, không xem `qc/` và `docs/`. Tôi đã kiểm lại các trích dẫn chính của agent trong file.

---

## 1. Hướng dẫn sáng tác đang nằm ở đâu

| Nơi | Ai đọc, ở bước nào | Nội dung sáng tác | Loại |
|---|---|---|---|
| `genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.1.md` Phần II §1–§8, DNA-01…08 | Người viết đọc toàn văn ở bước 1, 2, 5, 4/8. Người kiểm đọc ở bước 3, 7 | Cơ chế cảm xúc, bốn nhóm nhân vật, năm cực đoan, chuỗi bảy mắt xích, tám module, bản địa hóa, kiểm soát sức nóng | **DNA thật** |
| DNA Phần I §2 (bảng ba tầng) | như trên | Ranh giới bắt buộc / thường gặp / tùy chọn | **DNA thật** |
| DNA Phần I §1, §3 | như trên | Báo cáo audit V1 và danh mục thay đổi. Có vài nguyên tắc nằm lẫn trong đó (không quota §1.2, nạn nhân được khóc §1.4, vật chứng không chỉ là giấy §1.3) | Lai: phần lớn là lịch sử phiên bản, nhưng có luật thật |
| `ADAPTER.md` A, B | mọi bước | Cách nạp, ba tầng (diễn đạt lại), thứ tự ưu tiên, nhận diện thể loại | Lớp nối, có diễn đạt lại DNA |
| `ADAPTER.md` C, D, E (bản cũ) | bước 1, 2, 5 | 12 điểm thiết kế, 3 điểm chia tập, 7 điểm viết. **Gần như toàn bộ là tóm tắt lại luật của DNA** | Bản sao diễn giải của DNA |
| `ADAPTER.md` F | bước 3, 7 | Bảng lớp 2, phân loại, chống làm mềm | Lớp QC của thể loại |
| `WORKFLOW.md` §1, §4 | mọi bước | Thứ tự nguồn; quyết định đúng lúc; không quota; không điền cho đủ; mỗi chỗ sửa phải đổi điều trên màn hình | **Chung** |
| Thẻ 01 (thiết kế) mục 1–9 và tự kiểm | bước 1 | Lời hứa thành động cơ; quan hệ hai chiều; nguồn xung đột thứ hai; cụm sự kiện; chuỗi lượt; phân bố thông tin; cách thắng; facts | **Chung** |
| Thẻ 02 (chia tập) | bước 2 | Ngân sách theo nhu cầu cụm; luật cắt tập; tập 1 trong 30 giây | **Chung** (định dạng micro drama) |
| Thẻ 05 (viết) | bước 5 | Viết hết các lượt; mỗi câu thoại làm một việc; hành động quay được; giọng phân biệt; facts | **Chung** |
| Thẻ 04/08 (sửa) | bước 4, 8 | Không làm mềm, sửa đúng tầng, thứ tự sửa logic | **Chung** |
| `GENERAL_QC.md`, chuẩn V1.4 | chỉ người kiểm | G1–G8, §5 chống làm mềm; A–F | Thước đo, không phải chỉ dẫn viết. Người viết không nạp |
| `01-story-design.md` mục `## DNA` và `characters.md` của từng lượt chạy | bước 2, 5, 8 | Bản dịch DNA sang quyết định của truyện, do chính người viết làm ở bước 1 | **Đầu vào có hiệu lực thật ở bước viết** (mục 3) |

### 1.1. Phần lặp

| Ý | Nằm ở |
|---|---|
| Không quota số học | DNA I §1.2, I §3.2 · ADAPTER A.4 · WORKFLOW §4 · GENERAL_QC §1b |
| Đối thủ không tự ngu để thua | DNA §2 (Tính Hợp Lý Của Lòng Tham), DNA-03.6 · ADAPTER A.5 · thẻ 01 mục 7 |
| Gieo trước khi dùng | DNA-04.6 · ADAPTER C.10 · thẻ 01 mục 6 · G4 |
| Lực cản phản công, không thua sau một câu | DNA-05.1 · ADAPTER C.8, D, F · thẻ 05 · V1.4 §4.1 |
| Nhân vật trung tâm hành động ở bước ngoặt | thẻ 01 mục 5 và tự kiểm · G2 · ADAPTER F |
| Không làm mềm | DNA §2, §7, §8 · ADAPTER A.5, E, F · GENERAL_QC §5 · thẻ 04, 08 |
| Gần như toàn bộ DNA Phần II | **ADAPTER C1–C12 và E** (tóm tắt lại từng mục) |

Phần lặp giữa workflow chung và DNA vô hại: hai bên nói cùng một ý. Phần lặp nguy hiểm là ADAPTER C/E, vì nó là **bản tóm tắt thứ hai của DNA**. Người viết trả lời theo bản tóm tắt đó, không theo DNA (mục 3).

### 1.2. Mâu thuẫn và chỗ căng

1. **ADAPTER C.9 bỏ chủ thể của DNA-06.1.**
   - DNA: "nhân vật chính ra tay chặt đứt chiếc ô bảo hộ đó trước".
   - Adapter: "điểm tựa của hắn là gì và bị chặt thế nào". Câu này không nói ai chặt.
2. **ADAPTER C.4 bỏ một vế của §3.3.**
   - DNA: người hùa "quay xe, tố cáo chủ mưu để van xin lòng trắc ẩn của nhân vật chính".
   - Adapter chỉ còn "quay xe tố cáo chủ mưu khi chủ mưu ngã".
3. **ADAPTER C.6 bỏ mục 5 của mọi module.**
   - Adapter chỉ hỏi bước thuật toán, bẫy và điều kiện.
   - Nó không hỏi "Tác Dụng Cảm Xúc Kỳ Vọng". Đó lại là thứ quyết định một cụm cần bao nhiêu chỗ.
4. **ADAPTER C.12 thu hẹp §7.1 và §8.1.**
   - Adapter chỉ cấm giọng phản diện "nhẹ nhàng, ấm áp".
   - DNA cấm phản diện "lịch sự, nói năng hòa nhã" và đòi khinh miệt giai cấp. Với người hùa, DNA-02.6 còn cấm thoại "quá hiền lành, thiếu tính sát thương giai cấp".
   - Hồ sơ giọng "nói bằng ngôn ngữ thủ tục" lọt qua phép kiểm hẹp của adapter.
5. **Thẻ 05 có ngoại lệ chung "trừ khi im lặng làm họ mất một thứ nhìn thấy được".**
   - Ở cú lật, DNA-01.2 đòi "khắc họa biểu cảm chết lặng, sụp đổ". §4 (ca 1, mắt xích 7) cho thấy "đổ sụp… cuống cuồng van xin".
   - Luật chung vì vậy cho phép đúng điều DNA muốn tránh ở cảnh đó.
   - Theo WORKFLOW §1, DNA thắng. Nhưng ở bước viết, luật chung nằm ngay trong thẻ bước, còn câu của DNA nằm cách đó 548 dòng.
6. **Bên trong DNA: bảng tầng và module nói khác nhau về đám đông.**
   - Bảng tầng xếp "đám đông bàng quan cười nhạo" vào Tầng 2 (tùy chọn).
   - Thuật toán DNA-02.2 lại có bước "đám đông xung quanh xì xào đồng thuận", mà r020 đã kích hoạt DNA-02.
   - Đây là chỗ DNA cần chủ dự án giải thích. Workflow không được tự chọn.
7. **ADAPTER F.4 phép 1 nới DNA-06.1 ở QC.**
   - Adapter trích DNA-06.1, rồi ngay sau đó ghi "đồng minh… bước vào làm cú chuyển thế không phải lỗi".
   - Người kiểm r020 (O9) còn dẫn DNA-07.2 ("để cho… pháp luật tự thực thi") để chấp nhận việc Okafor/Eleanor chặt điểm tựa.
   - DNA-07.2 nói về **thi hành trừng phạt**, DNA-06.1 nói về **chặt điểm tựa**. Đó là hai việc khác nhau.
   - Lần này tôi không sửa mục F: chủ dự án đã dừng việc thêm luật QC. Đây là quyết định D1.

---

## 2. Phần nào thực sự thuộc DNA, phần nào là quy tắc chung

- **DNA** (chỉ đúng cho thể loại Bất công – Quả báo):
  - Phần II §1–§8 và DNA-01…08.
  - Bảng ba tầng (Phần I §2).
  - Các nguyên tắc nằm trong Phần I §1.3, §1.4 (vật chứng không chỉ là giấy; nạn nhân được khóc).
- **Quy tắc chung** (thể loại nào cũng cần), đang nằm đúng chỗ ở `workflow/`:
  - không quota;
  - quyết định đúng lúc;
  - gieo trước khi dùng;
  - đối thủ không tự ngu;
  - viết hết các lượt;
  - thoại phải làm việc;
  - hành động quay được;
  - không làm mềm (nguyên tắc chung; danh sách cụ thể thuộc DNA).
- **Không thuộc cả hai, nên bỏ:** bản tóm tắt DNA trong ADAPTER C/E. Adapter chỉ nên nói *bước nào cần quyết điều gì* và *mục DNA nào quyết nó* (đã làm, mục 4).

---

## 3. r020: DNA thực sự đi tới cảnh bằng đường nào

1. **Bước 1:**
   - Người viết đọc DNA toàn văn và adapter (log s1: Read DNA, Read ADAPTER, Read DNA offset 369).
   - Sau đó nó viết `## DNA` gồm 12 mục, **trùng 1:1 với ADAPTER C.1–C.12** (cùng thứ tự, cùng tiêu đề).
   - DNA đi vào thiết kế qua bản tóm tắt của adapter.
2. **Bước 2:**
   - Bảng tập không có chỗ nào nói tập nào mang cơ chế DNA nào.
   - Mục "Phần thể loại" của kế hoạch chỉ ghi chung cho các cụm.
3. **Bước 5:**
   - Mỗi lô, người viết đọc lại DNA toàn văn, rồi thiết kế, hồ sơ và kế hoạch.
   - Sau đó nó viết năm tập liền, mỗi tập một lệnh Write.
   - Báo cáo cuối lô chỉ nói "bám thiết kế" và thời lượng. Không lô nào nhắc tới một mục DNA cụ thể cho một cảnh cụ thể.
   - Ở bước viết, nguồn có hiệu lực thật là **thiết kế + hồ sơ + thẻ 05**. DNA chỉ là một bản đọc nền ở đầu lô.

Hệ quả: chỗ nào bản tóm tắt của adapter làm rơi chi tiết, hoặc hồ sơ nhân vật chọn khác DNA, thì bước viết không có gì kéo lại. Ngay cả câu có sẵn trong adapter E ("thoại người hùa có tính sát thương giai cấp") cũng không thành cảnh.

## 4. r020 đã dùng những hướng dẫn DNA nào

Kèm trích dẫn từ `draft-1/episodes/`.

| Mảng | Hướng dẫn DNA đã dùng | Trên màn hình |
|---|---|---|
| Nhân vật | §3.2: lòng tham cụ thể | $750,000 + 2% cổ phần; "the covenant is paper" (Ep3) |
| Nhân vật | §3.1: lõi giá trị là tay nghề, và có lý do nhẫn nhịn | Emily đọc cơn đau của Harold (Ep8); Okafor "I can't" và nêu quy tắc (Ep12) |
| Nhân vật | §3.4: đồng minh nhận ra giá trị từ tương tác đời thường | "What is that sound?" (Ep1); Okafor xem Emily với Harold (Ep8) |
| Nhân vật | DNA-06.7: liên minh thuần giao dịch | Lời hứa chức cho Denise và Boyd (Ep3) |
| Cụm | DNA-05: ba đợt, đối thủ tăng nguồn lực | Bảo vệ → nhân sự và Hội đồng Điều dưỡng → dàn cảnh khảo sát → tòa án, cảnh sát (Ep2 → 6–9 → 15–17) |
| Cụm | §2.1: yêu sách nói như ban ơn | "Most daughters would say thank you." (Ep7) |
| Cụm | §2.2: cấp trên bao che, kênh khiếu nại thất bại | "A family member. Very emotional." (Ep2); "unsubstantiated" (Ep9) |
| Cụm | DNA-03: kẻ ác tự sập bẫy | "Pull the bells… until the 29th" (Ep14) → báo cáo thương tích (Ep15) → "She opened it." (Ep17) |
| Cao trào | DNA-04: gieo vật chứng, phản diện vung vật chứng trước đám đông | Gieo ở Ep1, 3, 8, 9, 12, 15, 16; vung ở Ep16, Ep19; lật ở Ep21 "7:42, impact. Offline… That's when you threw it." |
| Cao trào | §2.5 / DNA-07: quả báo phản chiếu | "Nobody is coming for you. Stop ringing." (Ep2) → các cuộc gọi bị từ chối, bộ đàm bị tắt → "Nobody's coming, Victoria." (Ep24) |
| Cao trào | DNA-06.2: màn tự cắn xé | "Denise had my password." → Denise đọc tin nhắn → "So are you." → "I told you to delete that." (Ep22) |
| Cao trào | §8.3: không hòa giải đại đồng | Boyd: "That's all, Mr. Boyd." (Ep25) |
| Thoại | §8.2 (nhân vật chính) | "Think about that bell. The next person who asks you about it won't be on your payroll." (Ep7); "If she dies in that motel, it's not a finding. It's a charge." (Ep10) |
| Thoại | §8.1: phản diện không phân bua | Không có đoạn nào |

## 5. Hướng dẫn bị bỏ qua, hiểu sai hoặc bị quy tắc khác làm yếu

Xếp theo tác động lên người xem.

| # | Hướng dẫn DNA | Trên màn hình r020 | Bắt đầu ở đâu | Cái gì làm yếu nó |
|---|---|---|---|---|
| 1 | **DNA-06.1**: nhân vật chính chặt điểm tựa trước | Okafor chặt quyền hành (Ep21, Ep24), Eleanor chặt tiền và hợp đồng thuê (Ep23). Emily trực tiếp gây ra khoảng 3 trong khoảng 20 cú đổi thế ở Ep18–25, và không có câu thoại nào ở Ep22–23 | Thiết kế, `## DNA` mục 6: "Cut: Eleanor…, Okafor…, the enforcers' defection" | ADAPTER C.9 bỏ chủ thể (§1.2 điểm 1). QC chấp nhận vì F.4 và cách đọc DNA-07.2 (§1.2 điểm 7). Tiếp tục bỏ qua: O9, R8 → `lựa chọn sáng tạo` |
| 2 | **DNA-02.6 / adapter E**: thoại người hùa phải có sát thương giai cấp | Denise: "It's documented." ×3 (Ep5, 8, 20), "Per policy.", "Noted.". Boyd: "Property line, ma'am." ×2 (Ep10, 19). Không có câu khinh miệt giai cấp nào | Hồ sơ nhân vật: Denise "charting language… 'noted,' 'per policy'"; Boyd "few words, all procedural… Never raises his voice". Bước viết làm đúng hồ sơ, và còn bỏ luôn câu có nọc độc mà hồ sơ đã ghi ("this isn't the ICU, Carter") | ADAPTER C.12 chỉ cấm giọng "nhẹ nhàng, ấm áp" (§1.2 điểm 4). Thẻ 05 khuyên câu ngắn, mỗi câu làm một việc, mà câu thủ tục ngắn thì qua được luật đó |
| 3 | **DNA-01.2**: cú sốc nhận thức, biểu cảm chết lặng và sụp đổ | Ep21 chỉ có "Victoria's smile holds. Nothing behind it.", rồi chối ngay. Khoảnh khắc sụp đổ có chỗ đứng chỉ đến ở Ep24 | Hồ sơ: "She doesn't break down into a sympathetic figure. She stays herself". Câu này đọc §8.1 (cấm phân bua *giữa lúc bắt nạt*) thành "cấm sụp đổ lúc lộ chân tướng" | Ngoại lệ chung của thẻ 05 (§1.2 điểm 5). QC: "Vẫn đủ" |
| 4 | **§3.3 + DNA-06.2**: người hùa quay sang van xin nhân vật chính và làm chứng | Denise nói với cả phòng và nộp thẻ cho Okafor. Boyd "without asking for anything" | Hồ sơ Boyd; ADAPTER C.4 bỏ vế này (§1.2 điểm 2) | Không có |
| 5 | **Module, mục 5 (tác dụng kỳ vọng)** | Cao trào bảy lớp, mỗi lớp khoảng 45 từ (RC6 của audit trước); Victoria nói 6 từ ở Ep23 | `## DNA` mục 6 không ghi tác dụng của module nào. Ngân sách bước 2 không có căn cứ để cho chỗ | ADAPTER C.6 không hỏi mục 5 (§1.2 điểm 3) |
| 6 | **DNA-02.2 + §2.4**: sỉ nhục trước đám đông, đám đông hùa theo | Chiếc chuông bị ném ở hành lang giặt là, ngoài tầm mắt nhà tài trợ (Ep2 sc2); nhà tài trợ "turn back to their plates" (Ep2 sc3) | Thiết kế chọn "look away rather than jeer", ghi ở mục Tầng 2, không ghi là lệch so với DNA-02 đã kích hoạt | DNA tự căng (§1.2 điểm 6) |
| 7 | **§7.1**: khinh miệt giai cấp trực diện | Câu khinh miệt chỉ có ở chỗ riêng ("All that, to wipe chins on nights.", Ep6). Ở atrium, Victoria nói ngôn ngữ đánh bóng hình ảnh và đưa ra một bản báo cáo | Hồ sơ: "Cruelty delivered as policy… business terms" | ADAPTER C.12 (như #2) |
| 8 | **§8.2**: không giải thích hay cầu xin khi đối phương đang thắng | "You know that!" (Ep7); "She'll ring all night for me." nói với Feld (Ep16) | Bước viết | Nhẹ: một phần là khuyết điểm nhân vật thiết kế có chủ ý |

Hai điểm cần nói rõ:
- **Bước viết không phải nguồn chính của lệch.**
  - Lệch 1, 4, 5, 6 có từ thiết kế. Lệch 2, 3, 7 có từ hồ sơ nhân vật.
  - Bước viết làm đúng thiết kế. Nó chỉ thêm lệch 8 và bỏ câu "this isn't the ICU".
  - Nhưng bước viết cũng không có cơ chế nào kéo cảnh về DNA khi thiết kế đã trượt.
- **Lỗi lặp lại một kiểu.**
  - Bốn trong năm lệch lớn trùng đúng chỗ ADAPTER C diễn đạt lại DNA mà làm rơi chi tiết: C.4, C.6, C.9, C.12.
  - Phần còn lại là chỗ luật chung ngắn gọn ở thẻ bước thắng câu DNA ở xa.

---

## 6. Sửa: đưa nguyên văn DNA tới đúng tập, thay vì thêm luật

Nguyên tắc sửa:
- Không chép luật nào của DNA vào `workflow/`.
- Bỏ lớp tóm tắt ở adapter.
- Thay bằng **con trỏ theo mã mục** và **trích nguyên văn bằng máy** ở đúng bước cần.

| Công đoạn | Trước | Sau | File |
|---|---|---|---|
| Pack | DNA chỉ đọc được nguyên khối | **Chỉ mục mục** (91 mã: `1.1`…`8.3`, `DNA-01`…`DNA-08`, `DNA-0N.1`…`.7`, `I-1`…`I-3`), mỗi mã trỏ đúng dòng tiêu đề. `dna.py` từ chối pack nếu một dòng tiêu đề không khớp file đã băm. `bind_always.write = 2, 7, 8` (những mục ADAPTER A.5 đã ghi là áp cho mọi bước) | `genres/BATCONG_QUABAO/manifest.json` |
| Công cụ | — | `dna.py sections` (danh sách mã), `excerpt` (trích nguyên văn theo dòng), `bind <run> <a> <b>` / `--eps` (đọc cột `DNA (mục)` của bảng tập, in nguyên văn các mục của từng tập cộng `bind_always`; mã lạ thì trả mã thoát 7). Công cụ chỉ cắt theo dòng, không diễn đạt lại | `tools/dna.py` |
| Bước 1 | Trả lời 12 điểm adapter đã tóm tắt | ADAPTER C thành bảng "việc phải quyết → mã mục DNA, đọc nguyên văn". Mục 6 trỏ cả mục 5 của module (tác dụng kỳ vọng). Mục 9 bảo ghi "đúng chủ thể mà mục DNA ghi", lệch thì ghi là lựa chọn kèm lý do. Thẻ 01: mỗi quyết định ghi mã mục. Runner in danh sách mã vào lời giao việc | `ADAPTER.md` C; `01-design.md`; `run.py` header |
| Bước 2 | Không biết tập nào mang cơ chế nào | Bảng tập thêm cột `DNA (mục)`, đặt trước `Phút dự kiến` nên công cụ đo thời lượng vẫn đọc đúng; test kiểm điều này. ADAPTER D: gắn mục ở tập nơi cơ chế được diễn; ngân sách theo tác dụng kỳ vọng | `02-episode-plan.md`; `ADAPTER.md` D |
| Bước 5 | Đọc toàn văn DNA ở đầu lô, rồi thẻ 05 và 7 dòng tóm tắt ở adapter E | Runner dán **nguyên văn** các mục của từng tập trong lô ngay sau nhiệm vụ. Thẻ 05: đọc lại đoạn của tập trước khi viết tập đó; khi đoạn DNA và luật chung nói khác nhau về cùng một việc, đoạn DNA thắng (đây là WORKFLOW §1, chỉ đặt lại ở đúng chỗ). ADAPTER E bỏ 7 dòng tóm tắt | `run.py` `s5_write`, `bound_dna`; `05-write.md`; `ADAPTER.md` E |
| Bước 8 | Đọc toàn văn | Runner dán nguyên văn các mục của những tập mà cột `Tập/cảnh` của dòng `phải sửa` nêu tên. Trên r020, cách này lấy được đúng Ep1, 10, 19, 20, 21, 23, 24. Bản sửa phải còn làm đúng đoạn đó | `run.py` `must_fix_eps`; `08-script-fix.md` |
| Thể loại mới | — | Mẫu manifest có `sections` và `bind_always`. Mẫu adapter C/D/E chỉ trỏ mã, không chép luật. `ADD_NEW_DNA.md` hướng dẫn | `genres/_TEMPLATE/`; `docs/ADD_NEW_DNA.md` |

**Không đổi:**
- DNA V1.1 và chuẩn V1.4: mã băm giữ nguyên.
- Phần còn lại của ADAPTER F (QC). `GENERAL_QC.md`, `STATUS_AND_GATES.md`, thẻ 03, 07, `gate.py`.
- `runs/`.
- Luật "DNA đọc toàn văn": trích đoạn chỉ là phần thêm, không thay bản đọc toàn văn.

**Kích thước:**
- ADAPTER giảm từ 3.464 xuống 2.966 từ.
- Lời giao việc mỗi lô viết dài thêm khoảng 2.800–3.300 từ nguyên văn DNA. Thử trên bản sao kế hoạch r020: lô 1–5 có 131 dòng, lô 21–25 có 170 dòng.

**Thử lại trên r020** (bản sao ở scratchpad; `runs/r020-bells` không bị đụng):
- Tôi điền cột `DNA (mục)` theo đúng `## DNA` của chính r020.
- Lô 21–25 khi đó nhận nguyên văn DNA-06.2, có dòng "Người hùa quay sang van lạy nhân vật chính…", dán cạnh Ep22.
- Lô đó cũng nhận DNA-01.2 ("Cú sốc nhận thức: Khắc họa biểu cảm chết lặng, sụp đổ") và DNA-01.6 (bẫy "phản diện nhận ra… quá dễ dàng"), dán cạnh Ep21.
- Lô 1–5 nhận DNA-02.6 ("Lời thoại của người hùa quá hiền lành…") cạnh Ep2.
- Đây chỉ là bằng chứng rằng chỉ dẫn **tới được** cảnh. Nó không chứng minh người viết sẽ làm theo.

## 7. Kiểm

- `python -B -I -m unittest discover -s tests`: **67/67 đạt**. 56 test cũ, cộng 11 test mới trong lớp `DnaBinding`:
  - chỉ mục khớp DNA đã băm;
  - lệch một dòng thì pack bị từ chối;
  - trích đoạn đúng nguyên văn và dừng ở mục kế tiếp;
  - trích đúng mục con của module;
  - mã lạ bị từ chối;
  - lô nhận đúng mục của từng tập cộng mục áp mọi tập, không lặp đoạn đã nằm trong mục lớn;
  - lấy theo danh sách tập;
  - mã lạ trong kế hoạch làm bước viết dừng;
  - kế hoạch cũ không có cột vẫn chạy;
  - công cụ đo thời lượng vẫn đọc bảng có cột mới;
  - pack không có chỉ mục vẫn chạy.
- `dna.py lint-shared`: OK, 13 file dùng chung không có thuật ngữ thể loại.
- `dna.py resolve BATCONG_QUABAO`: mã thoát 0.
- **Chưa kiểm:**
  - Chưa có lượt chạy model nào dùng cơ chế mới.
  - Chưa biết người viết bước 2 có gắn mục đúng và đủ không, và bước 5 có làm theo đoạn được dán không.
  - Người kiểm thiết kế hiện không được giao xem cột `DNA (mục)`. Gắn sai hay thiếu sẽ chỉ lộ ra ở QC kịch bản.

## 8. Quyết định chờ chủ dự án

1. **D1, phần adapter:** duyệt ADAPTER C/D/E mới (chỉ trỏ mã, không tóm tắt), thay bản cũ. Bản cũ lưu nguyên ở `docs/ADAPTER_BCQB_before_20261122.md`.
2. **Chạy thử:** một lượt mới tới hết bước 5 (khoảng $35–40) để xem cột `DNA (mục)` và trích đoạn có đổi cảnh không. So với r020 ở ba chỗ: thoại người hùa, cú sốc của Victoria, ai chặt điểm tựa.
3. **DNA-06.1 và ADAPTER F.4 phép 1:** giữ cách đọc "đồng minh làm cú chuyển thế không phải lỗi", hay đọc DNA-06.1 như DNA viết. Phải quyết trước khi QC có thể bắt lệch 1. Tôi chưa sửa F.
4. **DNA tự căng ở DNA-02.2 và bảng tầng:** đám đông hùa theo là tùy chọn (bảng tầng) hay là bước của module đã kích hoạt? Chỉ chủ dự án hoặc người viết DNA quyết được.
