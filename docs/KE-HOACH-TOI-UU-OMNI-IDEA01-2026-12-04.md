# Kế hoạch tối ưu Omni sau khi soát phim IDEA_03_12_01 (04/12/2026)

Trạng thái: **CHỜ DUYỆT** — chưa sửa code. Nhánh `toi-uu-omni`.

## 1. Đã soát gì

- 58 video đã render (001–068, thiếu 020, 023, 031, 034, 037, 041, 042, 044, 048, 062).
- Mỗi video được so với prompt của nó, với ảnh tham chiếu CHAR/LOC/PROP và với hai bảng "Cho dựng".
- Có 5 nhóm soát song song, mỗi nhóm khoảng 12 đoạn. Ảnh trích để đối chiếu nằm trong scratchpad `i1`.
- Thời lượng: 58/58 video đúng số giây yêu cầu, nên phần ghim renderSeconds chạy đúng.
- Kết quả: **khoảng 110 lỗi nhìn thấy được**. Khoảng 2/3 truy được về câu chữ trong prompt, phần còn lại là lỗi tự thân của model.

## 2. Lỗi theo nguyên nhân (xếp theo mức nặng)

### A. Lỗi code chắc chắn: sửa được 100%, rủi ro thấp

| # | Lỗi | Bằng chứng | Nguồn |
|---|---|---|---|
| A1 | Tên đạo cụ bị lặp đôi: "the food container the food container", "her shoes the old black work shoes" | Có ở **58/328 prompt** (35 lần "food container", 17 lần "pickup truck keys"…) | PLANS viết "tên + @PROP-x", rồi engine thay mã bằng tên thêm lần nữa |
| A2 | Câu giữ cuối mất người hoặc tả khung khác khung cuối | 055: câu giữ chỉ có đôi giày. 060, 050, 051: câu giữ đưa thêm người ngoài khung vào, sinh người lạ hoặc nhân đôi | Bộ dựng câu giữ cuối không lấy từ Composition của shot cuối |
| A3 | Câu tay mẫu bị chép vào mọi shot ("Grace holds the cleaning cart in one hand") | 001, 003, 004, 014: cận chân, giang tay hoặc cầm điện thoại cả hai tay mà prompt vẫn ghi cầm xe đẩy, nên hiện cán lau nhà lơ lửng | Dòng `hands:` sinh theo đạo cụ của cảnh, không theo hành động của shot |
| A4 | Đạo cụ được nhắc cả khi đang ở ngoài khung | Đôi giày xuất hiện dưới chân người hoặc trên sofa (051, 053, 055) | Prompt nhắc đạo cụ ở mọi shot kèm chữ "out of the frame" |

### B. Nhận dạng người: nặng nhất về mặt hình ảnh

| # | Lỗi | Đoạn | Nguyên nhân phía prompt |
|---|---|---|---|
| B1 | **Grace bị tráo mặt với Đồng nghiệp** (mặt Latina, búi cao, tạp dề yếm) | 001, 003, 009–012 (gần như cả tập 1). Lệch nhẹ ở 015, 016, 018, 040, 053, 063 | Hai người mặc **cùng một bộ đồng phục**. Prompt chỉ ghi "woman, 49" và "woman, 45", không có chữ nào để phân biệt |
| B2 | Frank mọc tóc bạch kim của Dylan; Dylan có mặt già của Frank | 038, 039, 046, 050, 051 và 058, 065 | Hai người nam cùng cảnh, không có câu tả tóc/tuổi. Dylan được gắn ảnh tham chiếu dù đang ở ngoài khung |
| B3 | Nhân bản người: 2 Frank, mất Dylan; 2 Chloe | 043, 063, 014 | Người quay lại khung sau khi "out of the frame" không được tả lại |
| B4 | Cận mặt lấy thân người của shot trước | 025 (June thay Grace), 026 (Grace mặc áo hoodie của Dylan) | Shot cận không nhắc trang phục hay tóc |
| B5 | Đổi trang phục giữa chừng | 027 (Grace mặc áo len của June), 036 (tạp dề yếm thay tạp dề ngang eo), 028/030 (chữ "jacket" biến thành áo Dylan đang mặc) | Trang phục **không được viết bằng chữ**, chỉ ghi "preserve current outfit" |

### C. Dàn cảnh: nhân đôi, người lạ, đứng/ngồi sai

| # | Lỗi | Đoạn | Nguyên nhân phía prompt |
|---|---|---|---|
| C1 | Ba người được đặt cùng một vị trí ("on the left of the frame, in profile, facing frame right"), nên gộp hoặc nhân đôi người | 002, 004 | Không kiểm tra vị trí trùng nhau |
| C2 | Một shot ngắn vừa có đường đi vừa có vị trí đích | 039 (2 Dylan) | Shot 2,5 s mà ghi "gets up… crosses the floor" |
| C3 | Hướng đi mâu thuẫn trong cùng một shot | 053 (2 Chloe) | "walking away" và "walking toward the camera" cùng lúc |
| C4 | Trái/phải và hướng nhìn mâu thuẫn | 019, 021, 026, 033, 060 | Ví dụ "over right shoulder" đi với "left foreground"; một người vừa "facing left" vừa "facing right" |
| C5 | Người đang ngồi bị đứng dậy | 006, 007, 045, 068 | Dòng vị trí không nhắc lại "seated". Các động từ "lifts/rises" bị hiểu thành đứng lên |
| C6 | Sơ đồ chỗ ngồi đảo giữa hai đoạn | 058→059 (sofa), 064→065 (bàn ăn) | Không có sơ đồ chỗ ngồi giữ cố định cho cả cảnh |
| C7 | Người ở tiền cảnh OTS quay mặt vào ống kính | 005, 010, 012 | Người quay lưng lại được giao thoại hoặc biểu cảm mặt |
| C8 | Gọi người ngoài khung bằng quan hệ ("his father") nên model đưa luôn người đó vào khung | 058, 063 | Nên gọi bằng vị trí ("toward the sofa") |
| C9 | Giọng nói ngoài khung bị vẽ thành người | 035 | Thiếu câu "voice only, door stays shut" |
| C10 | Hai shot liên tiếp có camera gần giống nhau nên model gộp lại, người đã ra khỏi khung quay lại | 050, 051, 052 | Không kiểm tra hai shot liền nhau có khác nhau đủ không |
| C11 | "round table for three" sinh thêm người thứ ba | 017 | Chữ số người ở bàn không khớp số người thật |

### D. Đạo cụ và màn hình

| # | Lỗi | Đoạn | Nguyên nhân phía prompt |
|---|---|---|---|
| D1 | Đạo cụ không có mã nên đổi dạng mỗi đoạn | Túi đồ làm (019–024), hộp đồ ăn (027–030 không gắn PROP-12 nên thành bát sứ của ảnh LOC), túi xách (043) | Đạo cụ có nhắc trong prompt nhưng không gắn ảnh |
| D2 | Điện thoại đổi màu giữa Grace và Chloe | 013, 014, 018 | Prompt chỉ ghi "her phone", không nói máy của ai |
| D3 | Màn hình hiện giao diện hoặc chữ đọc được | 016, 017, 019, 055 | Prompt nêu tên app và các bước ("banking app… taps in an amount…"), có cả shot màn hình chiếm hết khung |
| D4 | Hành động mấu chốt không thấy kết quả | 009 (Chloe không đổ nước xuống thảm) | Không tả kết quả vật lý ("water splashes onto the carpet at Grace's shoes") |
| D5 | Sàn gỗ biến thành thảm | 015 | Chữ "carpet level / carpeted aisle" đè lên ảnh LOC |

### E. Nhịp phim và chi phí

| # | Vấn đề | Số liệu |
|---|---|---|
| E1 | **Phim dài khoảng 2,4 lần mục tiêu của biên kịch** | 72 phút (328 đoạn) so với khoảng 30 phút. Tập 01: 4,1 phút so với 1:40. Tập 10 thì ngược lại, ngắn hơn mục tiêu |
| E2 | Shot cuối tĩnh dài cộng câu giữ cuối sinh bóng ma, camera trôi, đầu người lơ lửng | 032 (7,5 s), 046 (7 s cộng phần giữ) |
| E3 | Quá nhiều shot trong 15 s nên model bỏ bớt shot | 061, 056 |

### F. Lỗi tự thân model (prompt không sai)

Gồm: lệch bối cảnh (cửa đổi màu, thêm ghế bành, tủ lạnh), nhảy ánh sáng giữa hai đoạn, kiểu tóc nhảy trong một cận mặt.

Prompt không sửa được nhóm này. Cách xử lý là soát video tự động (N7 trong kế hoạch nâng cấp) để đánh dấu những đoạn cần render lại.

### Điểm tốt cần giữ

- Bối cảnh LOC-7 và LOC-8 giữ rất tốt.
- Trang phục ổn định khi chỉ có một người mặc đồng phục.
- Câu "foreground figure… seen only from behind" dùng tốt.
- Cắt cảnh đúng mốc giây; diễn xuất cảm xúc đạt.
- Phần lớn khung giữ cuối không bị chết.

## 3. Kế hoạch sửa (4 đợt, mỗi đợt có test và đối chứng)

Luật chung khi sửa:

- Không đụng RUN_PROMPT hay QC_STANDARD của sếp.
- Mọi sửa trong engine đều cập nhật `PATCH-DAO-DIEN.sha256` và chạy lại toàn bộ test engine cùng 88 test của app.
- Chạy cả kịch bản cũ (TEARS, KB test2, KB Tes 3) để chắc chắn prompt không đổi ngoài chỗ cần sửa.

### Đợt 1: lỗi code (A1–A4), khoảng nửa ngày

1. **A1:** khi thay `@PROP-x` bằng tên, nếu ngay trước mã đã có đúng tên đó (hoặc tên gần giống) thì bỏ phần trùng. Thêm gate báo lỗi nếu prompt còn cụm "X X" lặp.
2. **A2:** câu giữ cuối chỉ được tả người và đồ có trong Composition của shot cuối. Thêm gate: người trong câu giữ phải nằm trong tập người của shot cuối.
3. **A3:** chỉ sinh dòng `hands:` từ hành động của chính shot đó, và chỉ khi đạo cụ thật sự ở trong khung.
4. **A4:** đạo cụ ở ngoài khung thì không nhắc trong shot đó.

Kiểm tra: chạy lại phần dựng prompt cho IDEA01 từ plan có sẵn, không tốn Claude. Đếm lại: lặp tên phải về 0, câu giữ cuối sai phải về 0.

### Đợt 2: nhận dạng người (B1–B5), khoảng 1 ngày. Đợt này ăn tiền nhất

1. **Dòng nhận dạng bằng chữ cho mỗi người:**
   - SPECS sinh 1 dòng ngắn cho mỗi nhân vật: màu da, tóc, tuổi, nét riêng và bộ đồ đang mặc.
   - Ví dụ: "Grace: Black woman 49, dark skin, black hair in a low curly bun, navy polo, grey waist apron".
   - Dòng này được chèn vào mọi shot có người đó, đặc biệt là shot cận và shot người quay lại khung.
2. **Cặp dễ lẫn:**
   - Engine tự phát hiện hai người cùng giới tính trong cùng một cảnh, nhất là khi trùng đồng phục hoặc độ tuổi gần nhau.
   - Với mỗi cặp như vậy, bắt buộc ghi một câu phân biệt (ví dụ "Coworker: Latina, tight high top-knot, grey bib apron").
   - Bước tạo ảnh được báo để làm hai bộ đồng phục khác nhau thấy rõ (tạp dề ngang eo và tạp dề yếm).
3. **Không gắn ảnh người vắng mặt:** người không xuất hiện trong đoạn, hoặc chỉ là chấm nhỏ ở xa, thì không đưa ảnh CHAR vào đoạn đó. Đây cũng là cách để dành chỗ trong giới hạn 7 ảnh.
4. **Trang phục bằng chữ:** thay "preserve current outfit" bằng tên từng món đồ, lấy từ bộ đồ của cảnh.

Kiểm tra: chạy lại Omni cho tập 01 và tập 03 (khoảng 40 đoạn, cần Claude). Render thử 8–10 đoạn từng lỗi nặng nhất (001, 003, 011, 038, 043, 046, 050, 063). Đếm lại số lần tráo người.

### Đợt 3: gate dàn cảnh (C1–C11, D1–D5), khoảng 1–1,5 ngày

Gate mới, khi vi phạm thì trả về PLANS để sửa tự động:

- Không có hai người trùng vị trí trong một shot.
- Shot ngắn hơn 3 s không được vừa đi vừa đứng ở vị trí đích.
- Hướng đi và hướng mặt không mâu thuẫn; "over X shoulder" phải khớp tiền cảnh trái/phải.
- Người đang ngồi phải được ghi "seated" ở mọi shot, cho đến khi có hành động đứng dậy.
- Người tiền cảnh OTS không có thoại hay biểu cảm mặt.
- Người ngoài khung không được gọi bằng tên hay quan hệ trong câu diễn.
- Hai shot liền nhau phải khác nhau về góc máy hoặc cỡ cảnh.
- Mọi đạo cụ có nhắc phải có mã PROP. Điện thoại phải ghi chủ sở hữu.

STAGING thêm **sơ đồ chỗ ngồi cố định cho mỗi cảnh**, và các đoạn sau phải theo sơ đồ đó.

Màn hình:

- Cấm nêu tên app hay các bước thao tác.
- Màn hình chỉ được tả là "quay đi / ánh sáng xanh trên ngón tay".
- Bỏ shot màn hình chiếm hết khung; chữ trên màn hình đã có bảng CHU-MAN-HINH để chèn khi dựng.

Luật PLANS:

- Hành động mấu chốt phải tả kết quả vật lý.
- Mô tả sàn phải lấy theo chữ của LOC.
- Giọng ngoài khung ghi "voice only".

Kiểm tra: chạy test cũ (space/gates/ots-prop) và thêm test mới cho từng gate, mỗi gate có ví dụ thật lấy từ IDEA01.

### Đợt 4: thời lượng và nhịp phim (E1–E3), khoảng 1 ngày

1. Đọc thời lượng mục tiêu từng tập từ Word của biên kịch (đã có trong file nhập). Engine chia ngân sách giây cho từng cảnh.
2. Màn dự báo chi phí ghi rõ "dự kiến X phút / mục tiêu Y phút". Nếu vượt hơn 30% thì cảnh báo trước khi chạy PLANS.
3. Shot cuối không quá 4 s trước khung giữ. Mỗi đoạn 15 s có tối đa 4 shot.

Kỳ vọng: số đoạn render giảm khoảng 35–50%, tiền render giảm tương ứng, phim nhanh nhịp hơn.

Rủi ro của đợt này: nếu ép quá chặt có thể làm thiếu hành động. Vì vậy chỉ cảnh báo kèm đề xuất cắt, không tự cắt khi chưa có người duyệt.

## 4. Thứ tự đề xuất

Đợt 1 → Đợt 2 → render thử để đối chứng → Đợt 3 → Đợt 4.

Sau mỗi đợt mình báo số liệu trước/sau, anh/chị duyệt rồi mới làm đợt tiếp. Cài vào app (cổng 8096) chỉ khi không có job đang chạy.
