Dòng đầu các file chuẩn đã đọc:
- `# QC lớp 1 — chuẩn kể chuyện chung (mọi thể loại) — v2.0-dev`
- `# Trạng thái phát hiện, bảng phát hiện, khối Gate (nguồn duy nhất)`
- `# Giữ người xem: chín nguyên lý`
- `# TRÙNG SINH · DNA V2.0` (TRUNG_SINH.design_check.core.md)
- `# TRÙNG SINH · DNA V2.0` (TRUNG_SINH.design_check.anti.md)

# Kiểm lại thiết kế (vòng 1) — THE SUMMER OF THE LAKE QUEEN (`runs/s-summer/`)

Phạm vi: đọc lại từ file các phần đã sửa và các phần chịu ảnh hưởng. Đã đối chiếu bằng `diff` từng file với `backup-pre-design-fix/`:
- `01-story-design.md`: §4 dòng K9, §5 chuỗi K9 lượt 4–6, §8 Facts (giờ chuyến hoàng hôn, bảng giờ chuyến 3:00).
- `02-episode-plan.md`: §1 dòng K9, §2 dòng Ep11.
- `characters.md`: đoạn "Him and Nora" của Arne.
- `mechanics.md`: không đổi.

Tôi đọc lại cả các phần chịu ảnh hưởng mà không bị sửa: §4 dòng K5, K8, K10; chuỗi K5 và K7; Blueprint (Climax Decision/Action, Victory Mechanism, Payoff Promise); Ep5, Ep9, Ep10, Ep12; `mechanics.md` M1.K4, X11, X12, State K5/K8/K9. Lần này tôi không chấm lại toàn bộ.

## Ba cổng

GATE 1 — Story Quality / Retention: PASS
GATE 2 — Originality / Portfolio: PASS
GATE 3 — YPP Risk: PASS

### GATE 1 sau sửa

- **Câu 8 (dữ kiện).**
  - O1: bảng giờ mới ghi "3:22 the turn for the canal, the canal pier in view → 3:23–3:25 up the canal past the pier and under the bridge inbound → 3:35 grain elevators → 3:45 ore dock". Chuỗi K9 khớp với bảng giờ này:
    - micro được trao "Before the boat enters the canal";
    - Olga đáp "from the pier" và Lyle đáp bằng "the bridge rises and gives the long salute", cả hai trong khoảng 3:23–3:25;
    - đội xưởng hô "Forty seconds!" lúc 3:45.
    
    Người nào được xếp chỗ ở K8 thì đáp lời đúng phút họ đứng.
  - O2: "an 8:10 pm sunset run Fri–Sat (docks 9:40)". Lúc mất điện 9:14 tàu còn ngoài nước, khớp với "Sunset run docks ~9:40 by Nora's lanterns". Cal làm phụ tàu chuyến này, tàu cập 9:40 thì vẫn kịp đưa Nora tới cửa nhà Olga lúc 10:20.
  
  Câu 8 đạt.
- **Câu 9 (khoản trả).** Hình ảnh "with her people answering from shore" nay diễn được trên màn hình. Nora còn tự đọc câu "in under a minute" của Arne để đội xưởng hô lại lời của Ed. Như vậy chính hành động của cô mở khoản trả của Ed. Phần lõi 3.4 ("lần này có được vì nhân vật đã chọn khác") vẫn đạt và rõ hơn trước. Câu 9 đạt.
- **Câu 5, 6.** Không yếu đi: Nora vẫn là người xin micro và cầm micro, và giờ cô gánh thêm một hành động ở bến quặng. Cơ chế thắng (giờ chạy tàu chưa bị chạm + những người đã thay đổi) nay gặp đúng cao trào.
- **Mechanics.** M1.K4, X11, X12 và State K5 vẫn đúng với bảng giờ mới, vì các mốc đổi đều thuộc chặng "untouched". Tôi không chạy được `tools/mechanics.py lint` (lệnh cần duyệt). Lỗi về nội dung không có; việc lint hình thức `mechanics.md` chưa được làm lại.

### GATE 2 sau sửa

Phần sửa không chạm mục nào của Cổng 2. Tôi viết lại dòng Climax action từ nội dung đã sửa: "Banned and publicly staking credibility on a remembered event, the protagonist enters as a paying customer, takes over the opponent's public voice and calls the placed people, who answer on cue." Dòng này cùng loại với bản cũ. Lập luận thay thế ở `design-check.md` (million-dollar-junk; cụm "công khai · sự kiện của đối thủ · lật mặt") vẫn đứng, vì vẫn không có lật mặt và lý do thắng không đổi. PASS.

### GATE 3 sau sửa

Không có thay đổi nào chạm câu 1–5. PASS.

## Kiểm làm mềm

| Chỗ sửa | Trước (backup-pre-design-fix) | Sau | Kết luận |
|---|---|---|---|
| K9 lượt 4–6 (O1) | "At the ore dock Arne reads his line; the crew on the dock shouts "Forty seconds!" Arne laughs for the first time in the film. Nora asks him for the microphone" | "Arne, at the microphone, has the canal-pier line of his script ready and stops; nobody on that pier came for his script." / "He holds it a beat, looks at the pier, hands it over. No apology" / "she reads Arne's own line as written, "in under a minute," and Ed and the crew on the rail shout back "Forty seconds!"" | Không làm mềm, chi tiết dưới bảng |
| Facts giờ chuyến hoàng hôn (O2) | "a 7:30 pm sunset run Fri–Sat" | "an 8:10 pm sunset run Fri–Sat (docks 9:40)" | Chỉ đổi một con số. Lực cản ở K5 vẫn nguyên: Arne vẫn ra lệnh ở lại với két tiền, Nora lần đầu nói không, Olga vẫn giữ giới nghiêm. Không thêm quy tắc |

Chi tiết dòng K9 (O1):
- **Lực cản.** Lực cản chính của K9 (Arne chặn ở cầu lên tàu, bến trống, mưa) nằm ở lượt 1–3 và không đổi. Arne vẫn không xin lỗi, không gỡ vụ bán, và vẫn "holds it a beat" trước khi trao micro.
- **Bản lề.** Nora vẫn giữ hành động và câu then chốt ở bản lề, và nay giữ thêm câu mở khoản trả của Ed.
- **Nặng của kết quả.** Kết quả nặng hơn: ba nhóm người đáp lời đúng lúc cô gọi tên.
- **Tiếng cười của Arne.** Vẫn là lần đầu trong phim và vẫn ở bến quặng.
- **Quy tắc, thủ tục.** Không thêm quy tắc, thủ tục hay lời giải thích nào; sửa bằng thứ tự hành động.

## Bảng phát hiện

| Mã | Lớp | Tập/cảnh | Phát hiện và bằng chứng | Trạng thái | Xử lý / căn cứ | Bước kiểm |
|----|-----|----------|-------------------------|------------|----------------|-----------|
| O1 | 1 | K9 lượt 4–6 / Ep10–Ep11; Facts "three o'clock run" | GATE=1 · SOURCE=DESIGN · Micro trao ở bến quặng (3:45), sau khi những người được xếp chỗ đã ở sau tàu; hình ảnh "her people answering from shore" không diễn được theo bảng giờ | đã sửa | Phát hiện ở `01-story-design.md` §5 K9 → sửa §4 dòng K9, §5 lượt 4–6, §8 bảng giờ; `02-episode-plan.md` dòng K9, Ep11; `characters.md` Arne → kiểm lại K8 (vị trí người không đổi), K9, Ep10–Ep12, M1.K4/X11. Trước: "At the ore dock Arne reads his line; the crew on the dock shouts" · "She tells the city as she lived it, naming the people on shore; they answer." Sau: "Before the boat enters the canal, Nora asks him for the microphone" · "Up the canal (3:23–3:25) she tells the city as she lived it, and names each person as the boat reaches them" · "3:22 the turn for the canal, the canal pier in view". Tác dụng phụ: không làm yếu lực cản hay kết quả (xem Kiểm làm mềm); Arne trao micro trước khi cười, lý do trao là bến đầy cho tàu của ông, đã có trên trang; không thêm quy tắc | — |
| O2 | 1 | K5 / Ep5; Facts "The Lake Queen and the booth" | GATE=1 · SOURCE=DESIGN · Chuyến hoàng hôn 7:30 + 90 phút cập 9:00, trước lúc mất điện 9:14, trong khi K5 cho tàu về nhờ đèn lồng lúc ~9:40 | đã sửa | Phát hiện ở §8 Facts → sửa §8 "The Lake Queen and the booth" → kiểm lại K5 lượt 1, Dated events 31/7, `mechanics.md` State K5, Ep5. Trước: "a 7:30 pm sunset run Fri–Sat". Sau: "an 8:10 pm sunset run Fri–Sat (docks 9:40)". Tác dụng phụ: không có; một con số, không thêm quy tắc, nội dung Ep5 không đổi | — |
| O3 | 1 | Ep3 / K3 | NOTE · Khoảnh khắc yếu: bão, ô, thỏa thuận với Cal, Park Point dồn trong 1.8 phút; cột 3–5 trả lời được | lựa chọn sáng tạo | Không bị chạm bởi vòng sửa; lý do giữ nguyên như `design-check.md` | — |
| O4 | 1 | Ep7 / K6 | NOTE · Khoảnh khắc yếu: gạch nơi chốn "like stops on a route"; tương phản có chủ ý với ngày của Cal | lựa chọn sáng tạo | Không bị chạm; lý do giữ nguyên | — |
| O5 | 1 | Ep9 / K8 | NOTE · Khoảnh khắc yếu: tập lên kế hoạch; giữ bằng cú lật danh sách và cược công khai | lựa chọn sáng tạo | Không bị chạm (vị trí người ở K8 không đổi); lý do giữ nguyên | — |
| O6 | 1 | Facts §8; characters (Arne, Ed) | NOTE · "22 seasons including 1993" (thực là 23); Ed "twenty years" so với 17 mùa từ khi nghỉ | lựa chọn sáng tạo | Không bị chạm; không mục tiêu, bước ngoặt hay khoản trả nào dựa vào | — |
| O7 | 1 | K3, K7 / Ep3, Ep8 | NOTE · "a two-person operation" so với Arne + Cal + Nora; Cal ngồi buồng vé buổi sáng; tiền $20/sáng | lựa chọn sáng tạo | Không bị chạm; O2 đổi giờ chuyến hoàng hôn, không đổi chuyến 10:00 | — |
| O8 | 1 | K7→K8 / Ep9 | NOTE · Báo 25/8 đăng vụ bán; thiết kế không ghi ai đưa tin | lựa chọn sáng tạo | Không bị chạm; vẫn nằm trong luật M1 "blank where changed" | — |
| O9 | 1 | K5→K10 / Ep7, Ep12 | NOTE · Chìa khóa ở Ep7; "a door Olga left unlocked" ở Ep12 | lựa chọn sáng tạo | Không bị chạm | — |
| O10 | 1 | K8–K9 / Ep9–Ep11 | NOTE · Olga xuống bến kênh bằng cách nào; ai khởi xướng việc lên sóng | lựa chọn sáng tạo | Không bị chạm; Olga ở bến vẫn là bất ngờ có chủ đích ("people still arriving out of the drizzle, Olga among them") | — |
| O12 | 1 | mechanics M2.K2 / Ep12 | NOTE · M2.K2 `hidden` ghi "No seed needed" | lựa chọn sáng tạo | Không bị chạm; câu hỏi đặt ở K1, K5, K7; không quyết thắng–thua | — |

Không có phát hiện mới nào do tác dụng phụ.

## Gate
STANDARD-FILES: # QC lớp 1 — chuẩn kể chuyện chung (mọi thể loại) — v2.0-dev || # Trạng thái phát hiện, bảng phát hiện, khối Gate (nguồn duy nhất) || # Giữ người xem: chín nguyên lý || # TRÙNG SINH · DNA V2.0 || # TRÙNG SINH · DNA V2.0
READ-COVERAGE: 01-story-design.md (§4 K5/K8/K9/K10, §5 K5/K7/K9, §8, Blueprint), 02-episode-plan.md, characters.md (Arne), mechanics.md (M1.K4, X11, X12, State); diff toàn bộ với backup-pre-design-fix/
VERDICT: Đạt
REQUIRED-OPEN: 0
BLOCKING: none
