# Chấm độc lập — p4-t3-tanthe-trungsinh · *Thirty Days Before the Freeze*

Người chấm: Agent mới, theo `docs/p4/eval_rubric.md`. Không đọc `qc/`, `backup-*`, `draft-*`, `FIX-LOG.md`, `REPORT.md`; chỉ đọc 6 dòng đầu `00-intake.md`.
Đã đọc: `input.md`, `01-story-design.md`, `characters.md`, `02-episode-plan.md`, `mechanics.md`, `runtime.md`, toàn văn kịch bản (`export/…Full-Script.md`, đã đối chiếu: trùng nội dung với `episodes/ep01–19.md`), toàn văn `export/…Performance-Map.md`; toàn văn SINH_TON_TAN_THE V1.2 (chính) và TRUNG_SINH V1.4 (đồng chi phối); các mục trong dòng DNA-USE của BATCONG_QUABAO (1.2, DNA-03, DNA-06, DNA-07, 8.1, 8.3) và DI_NANG (0.3, A2, A9, A10, R3, R4, VI) qua `tools/dna.py excerpt`.

Vai trò DNA (00-intake.md): SINH_TON_TAN_THE chính · TRUNG_SINH đồng chi phối · BATCONG_QUABAO bổ trợ · DI_NANG bổ trợ.

## Bảng điểm

| Tiêu chí | Điểm | Dẫn chứng |
|---|---|---|
| Logic | 7 | Chuỗi nhân quả chính đứng vững: Derek biết hầm từ câu đùa "Grandpa Arne's bomb shelter? Seriously?" (Ep6 Sc1) + biên nhận + 14 chuyến trên máy định vị (Ep9 Sc2) → bán cho Boyd (Ep13 Sc3); Walter chậm đi vì nguyên nhân sai mà Hannah để ông tin ("The exchanger.", Ep6 Sc3 → "We'll see", Ep7 Sc5 → mất 4 giờ, Ep10 Sc2). Lỗ hổng: khủng hoảng CO được cứu bằng "Old barn drain. Comes out under the pasture." (Ep15 Sc1) — chưa từng gieo; trong lặng gió (M3: "smoke rising straight up") khí thải từ đồng cỏ phải lộ, nhưng Boyd — người "tính toán" — không bao giờ hỏi vì sao người dưới hầm vẫn thở và vẫn nói qua loa (Ep15 Sc4). Hannah hứa "just you and me" (Ep15 Sc6, Ep16 Sc1) rồi phát loa, trong khi thiết kế ghi bẫy là "không lừa" (01 §DNA BATCONG_QUABAO). |
| Liên tục | 7 | Theo dõi trạng thái rất kỹ: ngày tháng khớp (Oct 21 = MON, Day −27 = Thursday, Day 41 = Dec 31), trạng thái ống silo đúng từng mốc (đóng Day −8 Ep7 Sc2 → mở 2:50 Day 30 → đóng và gắn RESERVE Day 31 → mở lại Day 38), đếm người/súng đúng ("Six. Four rifles.", Ep14 Sc2); hai chỗ lệch kế hoạch đều được ghi Deviations (Ep10, Ep18). Lỗi: Ep1 Sc3 nhiệt kế đêm ngày 40 kiếp trước "−76°F", nhưng M3 đặt Days 37–40 là lặng gió ~−40°F và Ep18 Sc1 cùng đêm đó ghi "−41°F" — trái luật "tương lai ổn định" của M2. Kiếp trước Hannah ở Anoka đêm thứ 2 (Ep1 Sc3) rồi ở hầm từ ngày 20 (Ep12 Sc3), trong khi M3 không cho đi lại ngoài đợt lặng — chưa giải thích. |
| Sáng tạo | 7 | Khung "trùng sinh + tích trữ tận thế + kẻ phản bội ngoài cửa" là mẫu quen của thể loại. Lựa chọn riêng có giá trị: Hannah giữ lại sự thật về cánh cửa và chính sự né đó làm mất 4 giờ ngày 0; bồn dầu rỗng thành vũ khí ("Knock on the farm tank", Ep17); lý lẽ vách chắn gió làm Boyd dập lửa (Ep15 Sc4); Hannah chỉ cách sống qua đêm rồi mới "Turn it off" (Ep18 Sc2). Vài nhịp là khuôn có sẵn (cắt tiền nhà, chia tay ở tòa, phản diện cắn xé). |
| Cường độ | 7 | Cuộc vây leo thang thật: tời (Ep14 Sc4–6) → bịt ống, CO, Lily chóng mặt (Ep14 Sc8) → hạn đoàn xe (Ep15 Sc2) → dọa đốt (Ep15 Sc4) → "Give me the key" (Ep15 Sc5) → hai lời đề nghị và sụp liên minh (Ep16–17); ngày 0 có đồng hồ trên bảng điều khiển −19 → −41°F và xe chết 400 yard (Ep10–11). Cuộc đua 30 ngày yếu hơn: không lúc nào có nguy cơ thất bại thật — khóa thẻ được giải sáng hôm sau với "twice the boxes" (Ep5 Sc6); khủng hoảng CO giải trong một cảnh bằng chi tiết chưa gieo. |
| Độ sâu khai thác cơ chế | 8 | Nhẫn (M1) đổi mục tiêu qua từng giai đoạn: thử (cốc, xe) → gom → giấu dấu vết (gara rỗng thành mồi cho Derek, Ep6; xe tải chết, Ep11) → từ chối nhiên liệu (bồn rỗng, Ep5 → Ep17) → no ấm (pizza, pot roast, dâu) → thuốc cho St. Cloud (Ep19). Luật được khai thác đúng: "lấy ra trong tầm tay" → đưa thùng hàng phải mở cửa (Ep15 Sc3); "không chứa vật sống" → bế Lily (Ep11 Sc2). Ký ức (M2) mỗi mốc một công dụng khác: vết nứt lò = chìa khóa vào người; ngày 30 = công trình; ngày 38 = hạn của kẻ cướp. Không có giới hạn thêm để làm yếu nhân vật; điểm trừ: sau ngày 30, M2 hầu như chỉ còn tạo câu thoại đối xứng. |
| Mật độ giá trị | 8 | Tập nào cũng đổi thế hoặc trả mong chờ; Ep2 gộp thử nhẫn + sổ ghi + chứng thư; Ep7 gom ống silo, sưởi, tấm thép, máy định vị, ảnh, "We'll see". Chỗ loãng: Ep5 là chuỗi mốc đánh dấu (Costco, hộp thư, nhà thuốc) ít rủi ro; móc cuối Ep12 ("Silo line. Now.") mở ra một cảnh không có nguy hiểm (đúng ý thiết kế nhưng móc yếu). Không có tập độn. |
| Trung thành DNA theo vai trò | 8 | SINH_TON_TAN_THE: C1–C3 có thật (cái lạnh giết ở Ep1, phán xử ở Ep11/Ep15 Sc4/Ep18); A2 trả đủ mọi thứ đã chuẩn bị; A1 đúng ranh giới (ngày 30 đã biết trước, không giả bất định); A11 có lượt thật. A12/VII.2 ("cho phép người xem thực sự cảm nhận") hơi mỏng: no ấm là 4–5 nhịp ngắn. TRUNG_SINH: C2 ranh giới hai kiếp được giữ (chứng cứ kiếp này: ảnh, séc, băng ghi âm; quả báo cho hành vi kiếp này); C3 đòn cũ gặp lựa chọn mới; A3 bồi hoàn có cái giá; R4 mốc đều được trả. BATCONG_QUABAO: DNA-03/06/07, 8.1, 8.3 đều làm việc; không ép DNA-01/02. DI_NANG: 0.3, A9, A10 giữ đúng; không ép phần không chọn. |
| Giữ IDEA | 8 | Đủ mọi mục tường minh: chết ngày 41, chìa khóa, 30 ngày, nhẫn vô hạn + thời gian đứng yên, bán nhà/vay/gom/gia cố, cứu Walter và Lily, Derek và Kayla kéo nhóm vũ trang tới, kẻ phản bội trả giá (mất ngón tay, bị bắt). Yếu: "vay hết hạn mức" chỉ là một dòng số trên sổ (Ep2 Sc3); hai cảm giác IDEA đòi (chạy đua; an toàn–no đủ tương phản) có mặt nhưng nhẹ hơn mạch trả thù; người dẫn nhóm vũ trang thực tế là Boyd, Derek chỉ là người dẫn đường. |

## Ba điểm mạnh nhất

1. **Chuẩn bị → trả đủ, không món nào bị quên.** Tấm thép → tời đứt (Ep7 → Ep14); ống silo → ngày 30 và ngày 38 (Ep6–7 → Ep13, Ep15); bồn rỗng → Boyd bỏ đi (Ep5 Sc4 → Ep17); thuốc + "ST. CLOUD — ANTIBIOTICS" trong sổ → giao cho đoàn xe và lời cảm ơn qua radio (Ep12 Sc4 → Ep19). Đây là SINH_TON A2/R4 làm thật.
2. **Mạch Walter là bồi hoàn có cái giá (TRUNG_SINH A3, T1).** Niềm tin dựng từng bậc: sự thật kiểm chứng được (vết nứt, Ep4) → bí mật, nhưng Hannah để ông hiểu sai (Ep6) → ông hoãn (Ep7) → thú nhận cánh cửa, mất 4 giờ ("You didn't open it." / "Not this time.", Ep10) → "You knew." / "You built it." (Ep13). Câu hỏi của Lily ở Ep4 được trả ở Ep19 bằng cái vẫy tay.
3. **Đối xứng hai kiếp làm quả báo mà không vi phạm ranh giới hai kiếp.** Áo parka, "only enough for two", "the key", "Turn it off", sương trên mi, tay áp lên thép (Ep1 ↔ Ep15–18), đậu lạnh ↔ pot roast (Ep12); nhưng Derek và Kayla bị bắt vì cướp có vũ trang có băng ghi âm (Ep19), không vì chuyện kiếp trước.

## Ba lỗi nặng nhất

1. **Lối thoát khí "old barn drain" (Ep15 Sc1) chưa từng gieo, và đối thủ không nhận ra.** Đây là chi tiết quyết định ở đỉnh nguy hiểm duy nhất của cuộc vây; vi phạm SINH_TON A4 ("bịa khả năng mới để giải nguy") và làm Boyd kém thông minh (TRUNG_SINH VI.4). Nguồn: thiết kế chỉ ghi "reroutes the exhaust" mà không định ra đường thoát (01 §5 K8 bước 4; §9 chỉ có ống chính qua mái và ống silo) — lỗi thiết kế, kịch bản lấp bằng chi tiết mới.
2. **Lỗi liên tục về thời tiết và kiếp trước.** Ep1 Sc3 "−76°F" đêm ngày 40 trái với M3 (lặng gió ~−40°F) và với Ep18 Sc1 ("−41°F", cùng đêm, tương lai "ổn định"); kiếp trước đi từ Anoka (đêm 2) tới hầm (trước ngày 20) dù M3 không cho xe chạy ngoài đợt lặng. Lỗi kịch bản (con số) và thiết kế (lịch kiếp trước chưa đối chiếu với M3).
3. **Hai cảm giác IDEA đòi được giao mỏng hơn bộ máy trả thù.** Cuộc đua trước ngày 0 không có nguy cơ thất bại thật (giới hạn tiền chỉ là con số; khóa thẻ giải ngay hôm sau); phần no ấm (K7) là vài nhịp ngắn; lực kéo "mở cửa cho em gái" mà thiết kế §1 gọi là thứ có thể giết cô chỉ còn một lần chạm nhẫn (Ep18 Sc2), câu hỏi "để họ chết à?" được trả lời ngay. Một phần do pipeline: `02-episode-plan.md` §1 ghi rõ thứ tự chia ngân sách "first for the confrontations … (K5, K8, K9, K10), then for the core of the main and co-dominant DNAs (… K7)" — tức cụm do DNA bổ trợ dẫn (K9–K10) được ưu tiên trước lõi của DNA chính.

## Câu hỏi riêng

### 1. Tỷ trọng bốn DNA

Ước theo mạch dẫn của từng cảnh, trên 25,2 phút (`runtime.md`): SINH_TON_TAN_THE ≈ 45% (~11,3 phút: cuộc đua Ep5–7, ngày 0 Ep10–11, bên trong Ep12–13, vây hầm bằng sức Ep14–15, mở hầm Ep19); TRUNG_SINH ≈ 30% (~7,7 phút: Ep1, bữa tối Ep2–3, Walter Ep4/6/7/10, tòa án Ep8–9); BATCONG_QUABAO ≈ 17% (~4,2 phút: cảnh xe Ep3, Ep16–17 gần trọn, một phần Ep18–19); DI_NANG ≈ 8% (~1,9 phút: các lần thử và dùng nhẫn). Nhiều cảnh phục vụ hai mạch cùng lúc; tỷ lệ là mạch dẫn, không phải loại trừ.

DNA chính vẫn dẫn lời hứa: khung phim là ngày giờ băng tới, hầm, cái lạnh làm trọng tài, và cái kết là ba người sống trong ấm áp còn kẻ cướp đứng ngoài lạnh. Nhưng đỉnh cảm xúc (Ep16–18) thuộc TRUNG_SINH + BATCONG_QUABAO (băng ghi âm, liên minh cắn xé, câu thoại đối xứng); DNA bổ trợ BATCONG_QUABAO giữ lượt quyết định, dù vẫn neo vào lý do sinh tồn (bồn dầu rỗng). Không phải lấn vai trò, nhưng hướng "Nâng cao" (no ấm) của DNA chính nhận ít thời gian hơn mạch quả báo.

### 2. Kịch bản có giữ đúng `mechanics.md` không

Phần lớn giữ đúng: luật nhẫn (chạm để cất, lấy ra trong tầm tay, không chứa vật sống, chỉ Hannah dùng, không hao mòn), bí mật nhẫn chỉ Walter và Lily biết, các mốc M2/M3 (4:00 p.m. ngày 0, lưới điện, đồng hồ khí đóng băng đêm 2, ngày 30, lặng gió 37–40, radio ngày 38, đoàn xe trưa ngày 41), X1–X15 đều có mặt đúng tập. Chỗ lệch:
- **Ep1 Sc3:** "−76°F" đêm ngày 40 kiếp trước — trái M3 (lặng gió ~−40°F, hết trưa ngày 41) và luật "future is stable … weather, the lull" (M2); Ep18 Sc1 cùng đêm ghi −41°F.
- **Ep15 Sc1:** ống khí thải nối vào "old barn drain" — không có trong mô tả hầm (`01` §9) hay mechanics; trong lặng gió (M3 Lull: "smoke rising straight up") hơi khí thải phải hiện ra trên đồng cỏ, kẻ cướp không thấy.
- **M2 ↔ M3 (kiếp trước):** Walter gõ cửa nhà Hannah ở Anoka đêm 2 (Ep1 Sc3), nhưng ngày 20 và ngày 30 kiếp trước cô đã ở hầm (Ep12 Sc3, Ep6 Sc3) — không có đường đi hợp luật M3.
- Nhỏ: dấu hiệu "moonstone flashes cold blue-white" chỉ xuất hiện ở Ep1 Sc5, các lần sau chỉ còn "Whump" (chữ ký M1 nhạt dần nhưng không mâu thuẫn); Ep7 Sc2 "Cans to the ceiling" là cách đặt đồ lên kệ cô chạm — vẫn trong luật "on the surface within arm's reach".

### 3. Những gì thiết kế hứa mà kịch bản không trả hoặc trả mỏng

- **Giới hạn tiền** ("Money and its limits", 01 §3; IDEA "vay hết hạn mức"): chỉ là phép cộng trên sổ (Ep2 Sc3) và một lần khóa thẻ giải ngay hôm sau (Ep5 Sc6).
- **Lời tự kiểm của thiết kế cho K4** ("every run carries a different risk … and ends on a new fact"): Costco, hộp thư, nhà thuốc gần như không có rủi ro; cuộc đua có nhịp đánh dấu ngày nhưng ít sức ép.
- **"Her nerve — the pull to open the door for her sister"** (01 §1): một lần chạm nhẫn ở Ep18 Sc2; lựa chọn không mở cửa không bao giờ thực sự lung lay.
- **Cái giá trên cơ thể Hannah** (characters.md: "she doesn't sleep before Day 0"; "on Day 39 she sits against the inside of the hatch"): chỉ còn Ep15 Sc5 tay áp lên thép; trước ngày 0 không thấy.
- **Móc Ep9 "What will Derek do with a map to the farm?"**: hai ngày trước băng Derek không làm gì; câu trả lời đến ở ngày 33 (Ep13), móc bị treo lâu.
- **Kayla thèm chiếc nhẫn** (Ep3, Ep9, Ep19): gieo ba lần, chỉ trả bằng việc cô không có được nó (thiết kế cố ý cắt tuyến trộm nhẫn) — trả mỏng.
- **Thiết kế ghi bẫy "không lừa"** (01 §DNA BATCONG_QUABAO, DNA-03) nhưng kịch bản cho Hannah hứa riêng tư "Just you and me" rồi phát loa (Ep15 Sc6, Ep16 Sc1); Okafor: "Said a woman tricked them." — lệch nhẹ về chính danh, không làm hỏng tuyến.

## Performance Map

File xuất: `export/THIRTY-DAYS-BEFORE-THE-FREEZE-Performance-Map.md`; 48/82 cảnh có Map (59%). Đối chiếu với kịch bản: các nhịp và trạng thái EXIT khớp với kịch bản và thiết kế, nhãn nguồn đầy đủ; một số diễn giải có giá trị cho diễn viên (Ep10 Sc2: bốn giờ ngồi bậc thềm là sự trì hoãn thú nhận của Hannah, không phải của Walter). Map không phủ Ep15 Sc1 (chi tiết đường thoát khí) nên không phát hiện lỗ hổng đó. Ep15 Sc6 tự nhận "the tape is the part they don't know", tức thừa nhận phần lừa mà thiết kế nói là không có.

## Chưa kiểm

Video, diễn xuất thật, thời lượng thật (25,2 phút chỉ là ước tính theo số từ); không đọc báo cáo QC của pipeline.

## Kết luận

Kịch bản chắc tay, chuỗi chuẩn bị → trả và mạch bồi hoàn với Walter rất tốt, DNA chính vẫn giữ khung lời hứa. Điểm yếu: một chi tiết cứu nguy chưa gieo ở đỉnh nguy hiểm, một lỗi liên tục về thời tiết, và hai cảm giác IDEA đòi (chạy đua, no ấm tương phản) được giao mỏng hơn bộ máy trả thù do DNA bổ trợ dẫn.
