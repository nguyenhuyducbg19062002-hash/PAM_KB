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

## 4. Lỗi tiềm ẩn: chưa lộ ở IDEA01 nhưng sẽ lộ ở kịch bản khác

Rút ra từ cùng các nguyên nhân gốc ở mục 2. Sửa luôn trong các đợt ở mục 3, không làm riêng.

| # | Lỗi tiềm ẩn | Vì sao sẽ xảy ra | Gộp vào |
|---|---|---|---|
| T1 | **Prompt quá dài**: trung vị 12.194 ký tự, dài nhất 21.625 | Model bỏ qua phần cuối, nên shot cuối và câu giữ bị lờ (061, 056 đã bỏ shot). Thêm dòng nhận dạng còn dài hơn nữa | Đợt 2: thêm dòng nhận dạng thì phải bỏ phần chữ mẫu lặp ("X is not in the shot", câu tay, đạo cụ ngoài khung). Thêm gate trần độ dài, mục tiêu ≤ 9.000 ký tự |
| T2 | Bản khác tuổi (Grace 17 / 32 / 49) xuất hiện cùng đoạn với bản chính, ví dụ cảnh hồi tưởng xen hiện tại | Cùng mặt, khác tuổi: lại là một "cặp dễ lẫn" như B1 | Đợt 2: tự đưa vào danh sách cặp dễ lẫn. Dòng nhận dạng phải ghi rõ tuổi và nét tuổi |
| T3 | Trẻ em và người nhỏ tuổi (Chloe-CHILD, Dylan-CHILD) | Model hay vẽ trẻ thành người lớn thu nhỏ, hoặc lấy mặt bố mẹ | Đợt 2: dòng nhận dạng có chiều cao so với người lớn |
| T4 | Đưa đồ từ tay người này sang tay người kia (chìa khóa, phong bì, tiền) | Không ai ghi đồ đang ở tay ai sau mỗi shot nên đồ nhân đôi hoặc biến mất (đã thấy 036, 047) | Đợt 3: STAGING ghi "đồ đang ở tay ai" theo shot, gate kiểm tra liên tục |
| T5 | Cảnh trong xe (pickup truck), hai người ngồi sát nhau | Không gian hẹp, OTS và người trùng chỗ dễ gộp nhất | Đợt 3: luật riêng cho xe: ghế lái/ghế phụ cố định, không OTS qua vô-lăng |
| T6 | Gọi điện thoại hai đầu (hai địa điểm) | Model ghép hai nơi vào một khung | Đợt 3: mỗi đầu dây là một shot riêng, một LOC; giọng bên kia ghi "voice only" |
| T7 | Gương, kính, cửa kính | Dễ sinh người thứ hai (bóng phản chiếu thành người thật) | Đợt 3: cấm tả phản chiếu người, trừ khi kịch bản bắt buộc |
| T8 | Cùng một LOC ở giờ khác (ngày/đêm) | Ảnh LOC chỉ có một giờ nên ánh sáng nhảy (049, 054, 056) | Đợt 3: câu ánh sáng của cảnh nhắc lại ở mọi shot, đoạn liền nhau cùng cảnh phải cùng câu ánh sáng |
| T9 | Đổi đồ giữa các tập: cùng một người, tập sau mặc lại đồ tập trước | Bảng trang phục theo cảnh có, nhưng nếu biên kịch không ghi thì engine tự chọn | Đợt 2: cảnh không ghi đồ thì lấy đồ của cảnh gần nhất cùng ngày truyện, không tự đổi |
| T10 | Cảnh đông người (tiệc, bệnh viện, đường phố) | Người nền mô tả mơ hồ thì nhân đôi người chính (014, 017) | Đợt 3: người nền chỉ tả là "dáng mờ ở hậu cảnh", không quần áo giống người chính |
| T11 | Sửa A1 (bỏ tên lặp) có thể xóa nhầm câu đúng ("the bag" xuất hiện hai lần hợp lệ) | Rủi ro của chính bản sửa | Đợt 1: chỉ bỏ khi lặp **liền kề** và đúng tên đạo cụ. Test với toàn bộ prompt cũ: số ký tự đổi = đúng số chỗ lặp |
| T12 | Gate mới chặn quá tay làm PLANS lặp 4 lần rồi dừng | Bản sửa sinh lỗi mới | Mỗi gate mới phải chạy trên 3 phim cũ trước: số lần bị bắt phải hợp lý (không quá 1 lần cho mỗi 5 đoạn) |

## 5. Đợt 5: nút "🤖 Tự động hoàn toàn"

Mục tiêu là bấm một nút: từ ý tưởng hoặc kịch bản ra thẳng 6 file giao, không cần người duyệt. **Điều kiện là không hạ chất lượng.** Nguyên tắc: máy chỉ thay **người bấm**, không bỏ **bước kiểm tra** nào. Chỗ nào người duyệt vì lý do chất lượng thì phải có một kiểm tra tự động thay vào.

### Các điểm hiện đang dừng chờ người và cách tự xử lý

| Điểm dừng hiện tại | Khi bật Tự động hoàn toàn | Vì sao không hại chất lượng |
|---|---|---|
| Duyệt kịch bản sau QC | Dùng "✅ Tự duyệt" có sẵn: Đạt thì duyệt; "Sửa" thì chạy một vòng sửa rồi chấm QC **lại** (hiện chưa chấm lại); chỉ duyệt nếu lần chấm sau Đạt hoặc Sửa cục bộ. "Chưa đủ dữ liệu" thì sửa thêm 1 vòng, vẫn không đạt thì **dừng** | Ngưỡng duyệt chặt hơn người bấm vội. Người đọc QC vẫn độc lập theo RUN_PROMPT |
| Xác nhận dự báo trước Omni | Tự xác nhận khi tổng thời lượng ≤ mục tiêu × 1,3 (theo Đợt 4). Vượt thì cho PLANS một lần gộp hoặc gọn shot, rồi xét lại; vẫn vượt thì dừng | Chặn được đúng lỗi E1 (phim dài 2,4 lần) |
| Claude hỏi người (EXIT 2) | Gửi câu hỏi cho một **"giám đốc sản xuất" tự động** (Claude, lệnh riêng). Lệnh này buộc chọn phương án **an toàn nhất cho hình ảnh**: giữ kịch bản gốc, ít người trong khung, không bịa thêm. Mọi quyết định ghi vào `QUYET-DINH-TU-DONG.md` trong bộ giao | Có biên bản để xem lại. Câu hỏi thuộc loại "thiếu dữ liệu bắt buộc" (không có ảnh, kịch bản trống) thì vẫn dừng |
| Bước lặp 4 lần chưa qua | Chạy lại bước đó với **phiên Claude mới**, kèm toàn bộ lỗi gate đã gặp, tối đa 2 lần. Vẫn không qua thì dừng | Không hạ gate, chỉ thử thêm |
| Hết số vòng tối đa | Tự bấm Tiếp tục, tối đa 2 lần | Như trên |
| Nhập bộ biên kịch (KB): danh mục nhân vật/đồ | Tự nhận nếu không có cảnh báo thiếu mã hoặc mã lẫn. Có cảnh báo thì Claude sửa 1 vòng, vẫn còn thì dừng | Cảnh báo hiện có được giữ làm cổng chặn |
| Bộ giao xong | **Vòng tự soát cuối**: đọc báo cáo "Kiểm tra" và chạy lại các gate mới trên toàn bộ prompt. Có lỗi thì chạy FIX cho đúng các đoạn đó, 1 vòng. Kết quả ghi vào "Kiểm tra/TU-SOAT.md" | Bộ giao không bao giờ kém hơn chế độ có người duyệt |

### Không bao giờ tự động (vẫn dừng)

- Chạm giới hạn chi phí cho một lần chạy. Đây là tiền, người quyết. Bản tự động thêm một **giới hạn tổng của cả chuỗi**, đặt ở cùng chỗ cài đặt.
- Hết hạn mức Claude: tự chờ rồi chạy tiếp, không bỏ bước.
- Ảnh trong "Ảnh chờ duyệt / từ bible" không bao giờ tự gắn, giữ nguyên quy tắc cũ.
- Không đụng RUN_PROMPT / QC_STANDARD.

### Chạy qua đêm (yêu cầu 04/12): tối bấm, sáng có bộ giao

Mục tiêu: không có điểm nào bắt người phải dậy bấm.

- **Hết hạn mức Claude:** tự chờ đến giờ mở lại rồi chạy tiếp, từ đúng bước đang dở.
- **Giới hạn chi phí:** thêm ô "Ngân sách một đêm" trong cài đặt. Còn trong ngân sách thì không dừng. Vượt ngân sách thì dừng, kèm ghi chú tiến độ để sáng bấm Tiếp tục.
- **Kịch bản QC vẫn không đạt sau 2 vòng sửa:** vẫn đi tiếp bằng bản tốt nhất, để sáng ra có bộ giao, nhưng đánh dấu đỏ "KỊCH BẢN CHƯA ĐẠT QC — xem trước khi render" trong báo cáo sáng. Chỉ dừng hẳn khi thiếu dữ liệu bắt buộc.
- **Báo cáo sáng `BAO-CAO-SANG.md`** nằm trong bộ giao, ghi:
  - đã xong bước nào;
  - các quyết định máy đã tự đưa ra;
  - số lỗi gate đã tự sửa;
  - danh sách đoạn nên xem kỹ trước khi render;
  - chi phí.
- **Prompt giao đi** vẫn theo khuôn của công cụ render đang dùng (Vidora omi-1.2: **mỗi prompt tối đa 15 s**, đoạn ngắn hơn làm tròn lên 4/6/8/10/15 s; tối đa 7 ảnh tham chiếu). Không đợt nào được đổi giới hạn này; Đợt 4 chỉ giảm số đoạn, không kéo dài đoạn. Không thay đổi gì với phần gửi đi làm phim.

### Giao diện

- Thêm một nút gạt **"🤖 Tự động hoàn toàn"** cạnh "⏭ Tự chạy hết" và "✅ Tự duyệt". Bật nút này là bật cả hai nút kia cùng các xử lý ở trên. Có tooltip ghi rõ các điểm vẫn dừng.
- Thanh tiến độ ghi "🤖 tự quyết: …" ở mỗi chỗ máy thay người.
- Khi xong có tóm tắt: số quyết định tự động, số vòng sửa, các đoạn đã chạy FIX.
- Mặc định **tắt**. Dự án cũ không đổi hành vi.

### Kiểm tra trước khi cài

1. Chạy trọn một ý tưởng mới (chế độ FULL) và một bộ KB (IDEA01) ở chế độ tự động hoàn toàn.
2. So bộ giao với lần chạy có người duyệt: số lỗi gate, thời lượng, số đoạn.
3. Render thử 10 đoạn để xem bằng mắt.
4. Test đơn vị cho từng điểm dừng: có xử lý, ghi biên bản, giới hạn số lần, và dừng khi phải dừng.

Thời gian: khoảng 1–1,5 ngày. **Nên làm sau Đợt 1–3**, vì vòng tự soát cuối dựa trên các gate mới.

## 6. Thứ tự đề xuất

Đợt 1 → Đợt 2 → render thử đối chứng → Đợt 3 → Đợt 4 → Đợt 5.

Sau mỗi đợt mình báo số liệu trước/sau, anh/chị duyệt rồi mới làm đợt tiếp. Cài vào app (cổng 8096) chỉ khi không có job đang chạy.

## 7. Đã làm (04/12/2026, nhánh `toi-uu-omni`, đã cài vào app cổng 8096)

Đo bằng cách dựng lại 328 prompt IDEA01 từ plan có sẵn (không tốn Claude). Bản dựng bằng code cũ khớp từng byte với bản đã giao, nên số liệu trước/sau là so sánh đúng.

| Đợt | Commit | Kết quả đo trên IDEA01 |
|---|---|---|
| 0 | `904846f` | `.gitignore` từng bỏ qua cả `production-template/tools/` (công cụ engine chưa từng vào git); nay đã theo dõi |
| 1 | `311f1b5` | Tên đạo cụ lặp: sửa **1.116 chỗ / 190 prompt**. Câu giữ cuối: 54 prompt (055 giữ đúng khung điện thoại, 060 hết "the couple"). Dòng tay: 173 → 106; "cầm xe đẩy" sai chỗ 12 → 1 (chỗ còn lại đúng). Đồ "out of the frame": 81 → 16 (còn lại là người) |
| 2 | `f3fa3d2` | Khai báo người có da, tóc, bộ đồ (Dylan "dyed honey-blond", Frank "salt-and-pepper beard"). Câu tách cặp giống nhau (Grace / Đồng nghiệp, Dylan / Frank). **260** cận một người có dòng "Subject". Gate gốc của sếp (identity-profile-leak / identity-descriptors) giữ nguyên, vì phần thêm chỉ chèn ở bản giao |
| 3 | `2028edc` | "seated" ở **288** dòng vị trí. Nhiều người cùng bên khung có thêm chữ xa/gần (80). Chiều đi theo chữ tác giả (053). Gate mới: màn hình / đi quá nhanh / cut trùng máy, trả về PLANS **13/328** đoạn. Luật PLANS mới |
| 4 | `7f9510d` | Dự báo so với mục tiêu: IDEA01 **72 phút / 30 phút (×2,4)**, tô đỏ 13 tập vượt |
| 5 | `99811a9` | Nút 🤖 Tự động hoàn toàn, Ngân sách một đêm, `BAO-CAO-SANG.md` |
| 6 | (chiều 04/12) | **Trục 180°** (ghim `source/axis-rule.json`, phim mới tự có): đo trên IDEA01, **70/328 đoạn** quay hai người nhìn nhau từ cả hai phía trục (ví dụ 041→042: Frank nhìn sang phải rồi sang trái; 077: Grace bên phải Frank rồi bên trái). Gate mới chặn cut vượt trục trong cảnh (cut wide được đặt lại phía); prompt giao có câu "Screen direction" ở CAMERA (244/328 đoạn). Bớt chữ lặp (nền đã có ở Camera position, người đã "out of the frame", gộp câu im lặng): trung bình 12.672 → 12.109 ký tự (−4,4%), chưa tính câu trục. Mật độ thoại: 0 đoạn > 35 từ/15 s (chỉ cảnh báo). Không ghim: dựng lại giống từng byte. Bản vá `docs/patches/engine-truc-180-2026-12-04.patch` |

Test:
- engine: `toi-uu-omni-test` 45, cùng toàn bộ test engine cũ (trừ `author-brief-test`, lỗi có từ trước), selftest qua (cả bản dev và bản cài);
- app: 97/97 (thêm `ForecastLengthTest`, `AutoPilotTest`).

Độ dài prompt: trung vị 12.225 → 13.0xx ký tự (+6%).

### Chưa làm / giới hạn

- **Render thử để đối chứng:** cần người render 8–10 đoạn (001, 003, 011, 038, 043, 046, 050, 063) bằng prompt mới.
- **Phim IDEA01 đã giao vẫn là prompt cũ:**
  - muốn có prompt mới miễn phí (Đợt 1–2, phần code của Đợt 3): dựng lại từ plan có sẵn;
  - muốn qua gate mới của Đợt 3: cần một vòng PLANS cho 13 đoạn (tốn Claude).
- **Không chặn được bằng gate** (bắt quá nhiều, chỉ thành luật PLANS):
  - người quay lưng có biểu cảm mặt: 367 chỗ;
  - gọi người vắng mặt bằng quan hệ: 131 chỗ.
- **Shot cuối dài** (219/328 > 4,5 s) do khung segment khóa số giây; người dựng cắt theo `KHUNG-GIU-CUOI.csv`.
- **Chưa làm:**
  - sơ đồ chỗ ngồi cố định giữa các đoạn (C6);
  - câu ánh sáng cố định giữa các đoạn (T8);
  - làm lại ảnh Đồng nghiệp với tạp dề yếm cho khác Grace.
- **Lệch bối cảnh / ánh sáng do model** (nhóm F): cần soát video tự động (N7).
