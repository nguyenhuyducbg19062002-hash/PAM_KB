# Tổng hợp audit hai pipeline và kế hoạch sửa (phiên chính, 2026-11-05)

> **ĐÃ THAY THẾ (2026-11-05):** kế hoạch có hiệu lực duy nhất là [KE-HOACH-HIEU-LUC.md](KE-HOACH-HIEU-LUC.md). Phần phát hiện audit trong file này vẫn dùng làm bằng chứng; phần kế hoạch/việc cần làm chỉ còn giá trị lịch sử.

> **Cập nhật cùng ngày:** mục 6–7 của file này được thay bằng [KE-HOACH-DIEU-CHINH.md](KE-HOACH-DIEU-CHINH.md).
>
> Rút lại hai nhận định:
> - "nhạc nhiều khả năng do thực thi hoặc câu thể loại": giờ chỉ là giả thuyết H1–H6;
> - "prompt video storyboard thiếu ánh sáng là lỗ hổng": ánh sáng đi qua ảnh panel, chưa chỉ ra khoảng trống.

Nguồn:
- Báo cáo A, repo text → video: [A-audit-omni-flash-v4.md](A-audit-omni-flash-v4.md).
- Báo cáo B, repo text → storyboard → video: `D:\Omni Flash Storyboard\docs\audit-2026-11-05\B-audit-omni-flash-storyboard.md`.

Hai agent làm độc lập. Agent nào cũng chỉ đọc repo của mình và không dùng kết luận của repo kia làm bằng chứng. Phiên chính đã mở lại các bằng chứng trọng yếu (bảng ở mục 2). Ở đây chỉ ghép những gì đã được đối chiếu.

Ký hiệu mức xác minh:
- **CM**: đã chứng minh trên code, chữ hoặc dữ liệu.
- **GT**: giả thuyết.
- **TD**: chưa đủ dữ liệu.

**Giới hạn chung, áp cho mọi kết luận:** cả hai repo không có clip video, file âm thanh hay thiết lập Google Flow nào của bản đang chạy. Bảng chấm của repo storyboard trống, và repo đó chỉ có 2 ảnh panel. Vì vậy kết luận dừng ở **thiết kế và dữ liệu**. Chưa có kết luận nào về việc model thực thi đúng hay sai, hay nhạc trong clip đến từ đâu.

---

## 1. Kết luận

**Hai repo khác nhau và không dùng chung engine thực thi.**
- **V4**: `run-pipeline.mjs`. Model viết plan cho từng segment, rồi compiler `omni-prompt/4 lean` tạo prompt video. **Không có bước storyboard** (`novel-storyboard` chỉ được import 4 hằng số).
- **Storyboard**: `run-storyboard.mjs`. Model viết sổ cảnh (mặt bằng tọa độ, phase, shot), rồi `sb-compile.mjs` sinh prompt ảnh panel và prompt video "V2" gắn ảnh panel. Engine `production/seedance` gần như không được gọi.
- **Dùng chung**: chỉ một số tool chuẩn bị nằm trong cả hai repo (`parse-source.mjs`, `asset-sheets.mjs`, `intake`, `voice-tags`). Hai repo có bản sao riêng của các tool này.

**Có sáu điểm chung, đã chứng minh ở cả hai repo bằng bằng chứng riêng.**
1. **Không có nơi nào chịu trách nhiệm ý đồ hình ảnh cấp cảnh.** Chưa bước nào quyết định:
   - khán giả cần biết, cảm thấy hay chờ đợi điều gì;
   - thứ tự hé lộ;
   - ai kiểm soát không gian;
   - chiến lược máy và ánh sáng của cảnh;
   - lý do chọn shot.

   V4 chỉ có `intent` dạng hành vi lời nói. Repo storyboard có `choices`, nhưng chỉ cho bố trí khi kịch bản im lặng. Thiết kế v8 của repo storyboard ghi rõ mục tiêu là **đồng bộ**, không phải kể chuyện.
2. **Đơn vị cắt trùng ranh giới beat của kịch bản**, do hai cơ chế khác nhau:
   - V4: code chia cut theo số chữ và giây, rồi khóa (`planner.mjs` `seedPlan`; brief: "Never add, drop, merge or re-time cuts").
   - Storyboard: định dạng cho phép tách hoặc gộp beat, nhưng model mặc định một shot một beat (her-name 97%).

   Vì vậy cả hai ra "chia theo lời thoại, máy theo người nói". Ở V4, 100% cut mang câu thoại có người nói trong khung và 52–63% chỉ có người nói. Ở storyboard, 67–92% shot có thoại chỉ vẽ đủ người nói.
3. **Mặc định kéo về máy tĩnh và cận.**
   - V4 (62–97% tĩnh, khác hẳn giữa các phim):
     - "Fixed is the default" (`performance.md:170`);
     - mọi push-in in thành "slow push in" (`protocol.mjs:183`);
     - "faces large enough to read" (`protocol.mjs:294`);
     - câu "tight cuts for the speaker" có trong brief của cả 6 phim nhưng không có trong template nào, tức tác giả chép từ phim cũ sang;
     - mẫu selftest 72% tĩnh.
   - Storyboard (99–100% shot ghi "Static"):
     - ví dụ định dạng `"Static. Marcus turns around…"` (`STORYBOARD-FORMAT.md:77`);
     - prompt video bảo "Preserve the composition of each panel" (`sb-compile.mjs:385`);
     - ảnh panel là khung đầu của shot.
4. **Chiều sâu bị quy về "nền mờ".**
   - V4: do tác giả viết, 67–80% cut.
   - Storyboard: do compiler ép, mọi shot lens ≥ 50 nhận "BACKGROUND (out of focus… never sharper)" (`sb-compile.mjs:193-194`), khoảng 80% shot. Độ sâu từng người đã được tính nhưng không in ra.
   - Không bên nào thiết kế khoảng cách người–người hay lớp gần–giữa–xa.
5. **Ánh sáng không có thiết kế cấp cảnh; ảnh LOC áp sẵn một trạng thái sáng.**
   - Tool dùng chung `asset-sheets.mjs` in "Lighting state: <một trạng thái>" cho ảnh LOC.
   - V4: LOC-5 của phim Wedding là ảnh ban ngày u ám nhưng dùng cho 19 cảnh, có cảnh đêm.
   - Storyboard: LOC-6 sáng ban ngày nhưng dùng cho 8 cảnh tối hoặc đêm.
   - Ánh sáng của video quyết ở chỗ khác. V4: mỗi cut tự viết, chỉ 32–37% nêu hướng nguồn. Storyboard: một câu cho mỗi nơi, chỉ nằm trong prompt panel; **prompt video không có chữ nào về ánh sáng**.
   - Ảnh LOC có thật sự lấn ánh sáng ghi trong prompt không: **GT**, cần render.
6. **Âm thanh: pipeline không xin nhạc, nhưng có ba lỗ hổng.**
   - **Câu cấm và trường âm thanh đá nhau trong cùng một prompt.** 100% prompt video có câu cấm nhạc, nhưng một số prompt vẫn tả nhạc có nguồn trong cảnh:
     - V4: 17 prompt, ví dụ KB dòng 333 "the first notes of a live melody", Wedding dòng 73 "a soft melody from a small speaker";
     - Storyboard: 63 segment, ví dụ cupid "faint carnival music", her-name 43 segment "the band plays".
   - **Không cổng nào quét trường âm thanh tìm chữ nhạc.** Cổng `no-music` của v6 (`v6.mjs:8-14,57`, kèm luật "a band becomes the crowd, glasses, footsteps") từng có trong V4. Nó bị xóa cùng v6 ngày 29/10 (xóa trên đĩa, chưa commit) và chưa bao giờ được chuyển sang repo storyboard.
   - **Cue ♪ của kịch bản bị `parse-source.mjs` đưa vào `scene.music` rồi bỏ lặng.** Không tới tay khâu dựng.

**Ở V4, phần lớn prompt sạch nhạc (98–100%).** Nếu nhạc vẫn có trong "nhiều clip", nguyên nhân chính nhiều khả năng ở khâu thực thi hoặc ở câu thể loại. Mọi prompt của cả hai repo mở bằng "Western micro-drama" (V4: "Fast-paced…", "heightened micro-drama intensity"; storyboard: `DEFAULT_GENRE`). Đây là **GT**, cần phép thử A/B, không cần thêm câu cấm.

**Ở repo storyboard, phần do pipeline gây ra lớn hơn ở các phim có cảnh nhạc**: her-name có 43/269 segment, khoảng 16%.

**Điểm riêng V4 (CM):**
- **Lean thay ảnh giữ cuối bằng `endState`.** `endHold.state` do tác giả viết bị mất 0/159 ở Wedding. 52% "Held composition" gọi tên người không có trong cut cuối.
- **Mỗi prompt in hai mô tả mở đầu** (`blocking` và `Opening state`). Có ca mâu thuẫn ngay trong một prompt: Wedding dòng 55, Tessa "facing Dahlia" so với "facing Mason".
- **Thời lượng xin dưới 10 giây (64/257 segment) trong khi video luôn ra 10 giây.** Lỗi đã thấy trên render cũ và vẫn ghi "chưa đụng".
- **Bản sửa cửa, vị trí, người nền, vết thương chỉ được bật cho phim KB.** Template không bật, nên mọi phim mới chạy không có chúng.
- **Chữ trên đạo cụ bị mất.** Kịch bản ghi "Tessa's phone vibrates. MASON." (dòng 1451), plan viết "a caller name in capital letters". Bộ nhận diện chữ vật lý không bắt câu chỉ có cụm IN HOA.

**Điểm riêng Storyboard (CM):**
- **Compiler suy khung hình từ lens.** Lens ≥ 85 với người trong khung luôn thành "head and shoulders", kể cả shot chỉ có bàn tay: her-name dòng 23 là shot đặt chìa khóa vào lòng bàn tay.
- **`kind` của model mâu thuẫn với khung của code ở 674 panel** của cupid.
- **Cấm mọi chữ trong panel**, nên mất tin nhắn, tên, nhãn: mất thông tin hé lộ.
- **`gaze.text` đi ngoài hình học**: 70% hướng nhìn của kb-ha-6.
- **Không có cổng trục 180°**, dù thiết kế v8 có.
- **Cấm "whispering"** mâu thuẫn với 30 segment có thoại thì thầm.
- **Thể loại cố định "Western micro-drama"** cho mọi phim.
- **Bộ dons-loi cũ vẫn nằm trong thư mục giao.**

---

## 2. Bằng chứng phiên chính đã mở lại

| Kết luận | Bằng chứng mở lại | Kết quả |
| --- | --- | --- |
| V4: skeleton khóa | `planner.mjs` `seedPlan` (đọc toàn hàm); `author-brief.template.md:47` | đúng |
| V4: người nói phải trong cut | `gates.mjs:262-271` | đúng. Lý do của gate (lip-sync, định tuyến) chính đáng, xem mục 3 (a) |
| V4: held = `endState` | `compiler.mjs:359-361`: `compact && endState ? endState : endHold.state` | đúng. Lean kế thừa compact |
| V4: hai mô tả mở đầu | `compiler.mjs:304,310`; Wedding dòng 55 | đúng, Tessa "facing Dahlia" và "facing Mason" |
| V4: lực kéo về tĩnh/cận | `performance.md:170`; `protocol.mjs:183,294`; 6/6 `brief-film.md` có "tight cuts for the speaker", 0 template có câu này | đúng |
| V4: nhạc mâu thuẫn | KB dòng 333, Wedding dòng 73 | đúng |
| V4: cổng no-music v6 đã có rồi bị xóa | `git show HEAD:.../v6.mjs` dòng 8-14 (regex MUSIC), `author-brief-v6.md:137`; `git status`: `D .../v6.mjs` | đúng (phiên chính tự tìm) |
| V4: chữ "MASON" bị thay | script dòng 1451; `sc-EP16-S2.mjs:90` | đúng |
| V4: ghim KB không có trong template | liệt kê `production-*/source/` | đúng. Chỉ KB có `door-rule`, `position-facing`, `background-cast`, `body-states` |
| Chung: ảnh LOC một trạng thái sáng, có in chú thích | `asset-sheets.mjs:280-287` (bản V4) | đúng |
| SB: khung theo lens, nền mờ, nhóm "small and soft", chỉ in trái→phải | `sb-compile.mjs:180-216` | đúng |
| SB: video không có ánh sáng/máy; câu cấm nhạc + thì thầm | `sb-compile.mjs:355` (LIGHT chỉ ở `sheet`), `:376-395` | đúng |
| SB: nhạc trong `sound` | `grep` FINAL: cupid "faint carnival music", her-name "The band playing on the stage" | đúng |
| SB: cận tay thành head-and-shoulders | her-name `PROMPT-ANH-PANEL.txt` dòng 23 | đúng |
| SB: tách beat do model chọn | `BANG-TRANG-THAI.md` (IDEA 10): shot 6-1 và 6-2 cùng beat 4 | đúng |
| SB: ví dụ "Static." | `STORYBOARD-FORMAT.md:70-78` | đúng |

Phiên chính **chưa** chạy lại các thống kê regex của hai agent: tỉ lệ cỡ cảnh, máy, nền mờ, OTS, hướng nhìn lệch. Các số đó cho biết cỡ của vấn đề, chưa phải số đã duyệt từng ca.

---

## 3. Mâu thuẫn và chỗ cần hiệu chỉnh giữa hai báo cáo

**(a) "Máy bám người nói" ở V4: nguyên nhân là skeleton khóa, không phải gate.**
- A quy một phần cho gate "người nói phải trong cut". Gate này là hệ quả đúng của định tuyến lời thoại: câu nằm trong prompt video thì phải có miệng nói. Câu ngoài hình thì đã đi voice-overlay.
- Ràng buộc thật là: một câu ngắn hơn 5 giây chỉ có đúng một cut, và plan không được tách nó thành cut người nói + cut người nghe (cut `continues` chỉ sinh khi beat dài hơn 5 giây).
- Vì vậy chỗ sửa là **độ mịn của skeleton**, không phải bỏ gate. **CM** về cơ chế; tác dụng khi nới: **GT**.

**(b) Triệu chứng "lặp qua vai" không được giải thích bằng chữ của prompt hiện hành.**
- Cả hai repo có rất ít OTS trong chữ: V4 1–4% (OTS rõ), 8–15% (có chữ "shoulder"); storyboard 1–6%.
- Nguồn có thể là bộ cũ (KB v6 có 345 đoạn "the shoulder and back of…") hoặc cách model dựng khung hai người.
- **TD**: cần clip có ghi ngày và bản tạo. **Không** thêm luật cấm OTS.

**(c) Máy tĩnh: hai cơ chế khác nhau.**
- V4 dao động 57–97% theo phim và theo đợt agent viết plan. Đó là biến thiên ở cấp chỉ dẫn và tác giả: lời dặn của điều phối viên cho các agent không được lưu, **TD**.
- Storyboard đều 99–100%. Đó là neo định dạng (ví dụ "Static.") cộng câu "Preserve the composition".
- Sửa ở hai chỗ khác nhau, không dùng chung một luật.

**(d) Nhạc: A nghiêng về "thực thi", B nói "pipeline gây".** Hai kết luận không loại trừ nhau, chỉ khác tỉ lệ:
- V4: mâu thuẫn chỉ ở 17/khoảng 1.800 prompt.
- Storyboard: 63 segment, dồn ở phim có cảnh nhạc.

Kết luận chung:
- **Mâu thuẫn trong prompt: CM ở cả hai.**
- **Nhạc trong clip đến từ prompt, từ model hay từ thể loại: TD.**
- Phải đo trên clip của từng phim, trước và sau khi dọn mâu thuẫn.

**(e) Thời lượng: hai thiết kế ngược nhau.**
- V4 xin "Requested duration" theo nội dung (có khi dưới 4 giây). Render cũ cho thấy video luôn ra 10 giây và model tự bịa phần thiếu.
- Storyboard luôn xin 10 giây: nội dung ≤ 9 giây, phần còn lại là hold.
- Đây không phải bằng chứng cho V4, nhưng là một phương án đã có sẵn để chủ dự án cân nhắc ở lượt thời lượng.

**(f) "Bản sửa thất bại" hay "bản sửa không chạy".** Cả hai báo cáo đều thấy phần lớn lỗi tái phát là do **bản sửa không nằm trong luồng**:
- V4: ghim KB không bật cho phim mới.
- V4: cổng nhạc v6 bị xóa.
- Storyboard: luật G6.7 bị chủ dự án đảo có chủ đích (`3eefab8`).
- Storyboard: bộ giao cũ tạo trước bản sửa.

Chưa có ca nào chứng minh một bản sửa **đang chạy** mà vẫn thất bại. Cần clip có ngày để kết luận.

---

## 4. Thành phần đang tốt cần giữ

**V4:**
- Chữ của plan tới prompt gần như nguyên văn (mất duy nhất `endHold.state`).
- Plan cho lựa chọn có chức năng khi kịch bản cho hình. Ví dụ case khay bạc: insert bàn tay tháo nhẫn; motif "clink" lặp lại.
- Định tuyến thoại theo hiển thị và voice-overlay có tag.
- Frame-cast và giới hạn 7 ảnh.
- Mỗi thay đổi đều có file ghim; phim cũ build lại không đổi byte nào.

**Storyboard:**
- Hệ tọa độ, phase, event.
- Mốc nền theo hướng máy: khớp ảnh PANEL-19.
- Mặt bằng được chủ dự án duyệt.
- Định tuyến thoại.
- `sound` thường cụ thể, có nguồn.
- PANEL-31 panel 2 cho thấy model ảnh làm được chiều sâu khi khung rộng và có bố trí nhiều lớp.
- Khi kịch bản ghi cỡ cảnh, sổ cảnh làm theo sát.

**Chung:** nguyên tắc "không quota", "không nới gate", một commit cho mỗi thay đổi.

---

## 5. Nguyên nhân ưu tiên

| # | Nguyên nhân | Repo | Triệu chứng liên quan | Mức |
| --- | --- | --- | --- | --- |
| N1 | Không có nơi chịu trách nhiệm ý đồ hình ảnh cấp cảnh | cả hai | 1, 2, 3 | CM (cấu trúc); tác động lên video GT |
| N2 | Đơn vị cắt = beat (V4: code khóa; SB: mặc định của model) | cả hai | 1, 2 | CM |
| N3 | Neo mặc định tĩnh/cận trong luật, ví dụ, brief chép sang phim khác, câu "preserve composition" | cả hai, khác chỗ | 1 | CM (chữ); nhân quả GT |
| N4 | Chiều sâu = nền mờ (SB: compiler ép; V4: thói quen tác giả) | cả hai | 3 | CM (chữ) |
| N5 | Ánh sáng: không thiết kế cấp cảnh; ảnh LOC một trạng thái; SB video không có ánh sáng | cả hai | 3 | CM (thiết kế); ảnh hưởng GT |
| N6 | Prompt tự mâu thuẫn: hai mô tả mở đầu, held ≠ cut cuối (V4); `kind` ≠ khung, cấm thì thầm (SB); nhạc cấm và tả cùng lúc (cả hai) | cả hai | 4, 5, 7 | CM |
| N7 | Nhạc: không cổng quét trường âm thanh; cue ♪ bị bỏ; thể loại "micro-drama" | cả hai | 7 | CM (lỗ hổng); nguồn nhạc trong clip TD |
| N8 | Bản sửa không chảy vào luồng (ghim KB, cổng v6, G6.7, bộ giao cũ) | cả hai | 6 | CM |
| N9 | Thời lượng xin < 10 giây | V4 | 4, 5 (model bịa phần thiếu) | CM (dữ liệu), GT (bản lean) |
| N10 | Chữ vật lý / hé lộ bị mất (V4: bộ nhận diện hẹp, cấm chữ số; SB: cấm tuyệt đối) | cả hai | 2 | CM |
| N11 | Không có vòng render cho bản hiện hành | cả hai | 6 (không biết luật nào có tác dụng) | CM |

---

## 6. Kế hoạch sửa theo thứ tự phụ thuộc

Nguyên tắc chung:
- **Hai repo sửa riêng.** Tool dùng chung (`parse-source.mjs`, `asset-sheets.mjs`) có hai bản sao; sửa ở template của từng repo.
- Mỗi thay đổi đi sau một file ghim trong `source/` (V4) hoặc khóa tương đương (SB). Thiếu file ghim thì build ra đúng từng byte như trước.
- Mỗi thay đổi một commit.
- Không quota góc máy hay ánh sáng; không thêm câu cấm khi bằng chứng chỉ ra lỗi thực thi.

### Lượt 0: nền đối chiếu (không đổi tool; điều kiện cho mọi lượt sau)

1. **Chốt mốc quay lại.**
   - V4 có 169 thay đổi chưa commit (gồm việc xóa v5/v6).
   - Repo storyboard có nhiều thư mục phim chưa theo dõi.
   - Đề xuất commit hoặc tag bản hiện tại của cả hai repo trước khi sửa. **Cần chủ dự án đồng ý.**
2. **Thu clip đang có.** Chủ dự án cho biết các clip đã thấy triệu chứng 1–7, ghi rõ:
   - phim, số dòng prompt, ngày render;
   - thiết lập Flow: model, chế độ, âm thanh bật hay tắt, số lần render.

   Có những clip này mới phân biệt được lỗi tái phát với bản cũ.
3. **Render đo nền** bằng bản hiện hành, mục 7.
4. **SB: đánh dấu `output-storyboard/the-dons-forgotten-queen-loi/` là bản lỗi thời.** Chỉ ghi chú, không xóa. Chủ dự án quyết.

### Lượt 1: âm thanh (độc lập với phần hình; kiểm bằng clip riêng)

**Vấn đề:** N6 (phần nhạc), N7.

**File chính:**
- V4: `gates.mjs` (cổng mới, có ghim) và `performance.md` mục âm thanh.
- SB: `sb.mjs` (cổng) và `sb-compile.mjs:393`.
- Cả hai: `parse-source.mjs` (giữ cue ♪) và bộ xuất xlsx.

**Quyết định cần chủ dự án:**
- Cảnh có nhạc trong kịch bản (ban nhạc, khiêu vũ, "Maya starts the music") xử lý thế nào. Đề xuất: hình vẫn có người chơi hoặc nhảy, âm thanh chỉ là tiếng người, ly, bước chân, còn nhạc thêm ở khâu dựng. Đây là luật "a band becomes the crowd…" của v6.
- Cue nhạc giao cho khâu dựng ở đâu. Đề xuất: một cột hoặc một sheet trong file xlsx đang giao. Việc này đổi định dạng giao nên cần duyệt.

**Thay đổi:**
- Phục hồi cổng quét chữ nhạc trên `soundscape`/`sfx`/`action`/`videoSetting`/`hold`. Lấy regex `MUSIC` của v6, bỏ các từ dễ bắt nhầm như "band" ở "rubber band" hay "wedding band": V4 đang có "the band" là nhẫn.
- SB: bỏ "whispering" khỏi câu cấm khi segment có thoại thì thầm.
- Giữ câu cấm nhạc hiện có, **không thêm câu cấm mới**.

**Phép thử tách nguồn (trước khi kết luận cần thêm luật):** A/B trên cùng prompt sạch nhạc:
- (i) bản gốc;
- (ii) bỏ hoặc trung tính hóa câu thể loại "Fast-paced Western micro-drama" / "heightened micro-drama intensity";
- (iii) nếu Flow có tùy chọn âm thanh, đổi thiết lập.

Nếu (i) đã sạch nhạc mà clip vẫn có nhạc, lỗi ở thực thi. Khi đó dừng thêm luật.

**Rule:**
- Giữ: `music` rỗng, câu cấm.
- Sửa: cấm thì thầm (SB).
- Phục hồi: cổng v6 (V4) / chép sang (SB).

**Ảnh hưởng cần kiểm:**
- thoại và voice-overlay không đổi chữ;
- ambience vẫn có;
- `regression-prompt-format` (số gate tăng 1), `verify-all-video-prompts`, `--selftest`.

**Quay lại:** xóa file ghim.

### Lượt 2: dọn mâu thuẫn trong prompt (chỉ compiler; không đổi plan, không đổi skeleton)

**Vấn đề:** N6 (phần hình).

**V4, `compiler.mjs`:**
- Held composition lấy `endHold.state` nếu có, nếu không thì lấy khung cut cuối. `endState` chỉ làm dữ liệu nối cảnh.
- Mỗi prompt in **một** mô tả mở đầu: `startState`, vì code đã khóa nó. `blocking` chỉ in phần không trùng.

**SB, `sb-compile.mjs:180-216`:**
- Khung suy từ `kind` cộng nội dung shot (insert bàn tay / đồ vật → khung chi tiết), lens chỉ là phụ.
- Nền mờ chỉ khi shot cần.
- In gần–xa cạnh thứ tự trái→phải.
- Cổng: `kind` không được trái khung.

**Dữ liệu tối thiểu:** không thêm trường. SB có thể cần `kind` theo một danh mục cố định.

**Ảnh hưởng cần kiểm:**
- Khóa vị trí (V4 `continuity.mjs` vẫn đọc `endState`).
- Gate frame-cast.
- Độ dài prompt.
- SB: đã có báo cáo tác giả phải hạ cận tay xuống trung cận (her-name `REPORT.md:513,534`). Sau sửa, những shot đó có thể viết lại, nhưng **không bắt buộc**.

**Quay lại:** ghim.

### Lượt 3: thời lượng (V4; chủ dự án quyết; độc lập với lượt 2)

Hai phương án đã có ở `docs/loi-vi-tri-hanh-dong-o-cut-2026-10-22.md`. Thêm phương án của repo storyboard: luôn xin 10 giây, phần thiếu là hold có nội dung giữ. **Thứ tự quyết của chủ dự án.**

Đổi phương án này làm đổi skeleton. Vì vậy chỉ áp cho **phim mới**, không đổi phim đã có plan.

### Lượt 4: chữ vật lý và thông tin hé lộ

**Vấn đề:** N10.

**V4:**
- Mở rộng bộ nhận diện chữ của beat (`lettering.mjs`) cho câu IN HOA đứng riêng ngay sau phone/screen/vibrates.
- Cho chữ số trong phạm vi chữ vật lý.
- Ghi bản chuẩn chữ của đạo cụ vào `scene-notes.json`, loại có sẵn, để các segment viết cùng một kiểu.

**SB:** thay cấm tuyệt đối bằng luật V4 đã có: "text physically part of a prop… may appear", chỉ khi beat đưa chữ ấy lên vật.

**Ảnh hưởng cần kiểm:**
- gate `no-names`;
- `depiction-audit`;
- nguy cơ model vẽ thêm phụ đề: thử 2–3 segment trước.

### Lượt 5: ý đồ hình ảnh cấp cảnh (lõi của "tư duy đạo diễn"; cần chủ dự án duyệt định dạng)

**Vấn đề:** N1, N3, N5. **Phụ thuộc:** lượt 2, để prompt sạch thì mới đo được tác dụng.

**Nơi chịu trách nhiệm chính** (dùng cấu trúc đã có, không thêm stage mới):
- V4: mỗi mục của `source/scene-staging.json`. File đã có một mục cho mỗi cảnh, do model viết, được in dưới mỗi segment qua `_show-full` và được báo cho chủ dự án qua `REPORT.md`.
- SB: đầu file `canh-<CẢNH>.json`.

**Thêm một khối ngắn cho mỗi cảnh, viết bằng câu, không danh mục bắt buộc:**
- khán giả cần biết, cảm thấy, chờ gì;
- điều gì hé lộ khi nào, cho ai thấy trước;
- ai kiểm soát không gian, quan hệ khoảng cách thay đổi ra sao;
- chiến lược máy kèm lý do (kể cả "giữ tĩnh vì…");
- thiết kế ánh sáng: nguồn và hướng theo không gian, vùng tối, thay đổi trong cảnh, khớp hay không khớp ảnh LOC.

**Bước sau:** tác giả segment / shot **triển khai**. Muốn đi trái khối của cảnh thì ghi `why` vào `note` hoặc `choices`.

**Gate:** chỉ kiểm có khối, và mọi người hoặc đạo cụ nhắc tới có thật. Không kiểm "đủ góc".

**Rule:**
- Bỏ câu chép tràn "tight cuts for the speaker" khỏi 6 brief (nó không có nguồn template).
- Sửa "Fixed is the default" (`performance.md:170`) thành "chọn chuyển động theo chức năng; tĩnh khi…", để lựa chọn có lý do, không đổi thành quota.
- SB: thay ví dụ `"Static."` trong `STORYBOARD-FORMAT.md:77`. Câu "Preserve the composition of each panel" chỉ cho khung đầu, để không cấm chuyển động máy ghi trong shot.

**Ảnh hưởng cần kiểm:**
- khối lượng việc của model (thêm chữ cho mỗi cảnh, không cho mỗi cut);
- vị trí (khối không được trái `positions`);
- voice / diễn xuất không đổi.

**Quay lại:**
- V4: plan cũ vẫn build được, vì khối là dữ liệu đọc thêm.
- SB: trường tùy chọn.

### Lượt 6: nới cấu trúc có kiểm soát (sau lượt 5 và render của lượt 5)

**Vấn đề:** N2.

**V4:**
- Cho plan tách một beat câu thoại thành hai cut: người nói, rồi người nghe hoặc insert. Câu chạy qua cả hai cut. Tổng giây của khối và ranh giới segment giữ nguyên.
- Cut thứ hai đánh dấu người nói ngoài khung, nhưng câu vẫn trong prompt.

**Rủi ro:**
- người nghe nhép miệng;
- tiếng của người không có mặt.

Thử 4–6 segment trước. Gate cần biết "người nói ngoài khung ở cut nối", nghĩa là sửa `gates.mjs:265-271` có điều kiện, không bỏ.

**SB:** không cần đổi cấu trúc (đã cho tách beat). Chỉ đổi neo (lượt 5).

### Lượt 7: ảnh LOC và ánh sáng (sau lượt 0; độc lập với lượt 5 về code)

**Vấn đề:** N5. **File chung:** `asset-sheets.mjs` ở mỗi repo.

**Thay đổi:**
- Địa điểm dùng cho nhiều thời điểm thì có một ảnh LOC cho mỗi trạng thái sáng (ngày/đêm), hoặc ảnh LOC trung tính kèm câu trong prompt video "light comes from the shot text, not from the location image". **Chọn theo kết quả render ở lượt 0.**
- Bỏ chú thích chữ in trên panel ảnh LOC. GT: chữ có thể bị chép vào video; cần thử.
- Bổ sung góc thiếu: LOC-1 của cupid không có góc nhìn về vỉa hè.
- SB: thêm một dòng ánh sáng ngắn vào prompt video.
- SB: thí nghiệm `TIGHT_LOC` bật/tắt trên shot chặt. Đây là quyết định đánh đổi của chủ dự án, vì luật G6.7 đã bị đảo có chủ đích.

**Ảnh hưởng cần kiểm:**
- tốn thêm ảnh;
- giới hạn 7 ảnh mỗi segment;
- mapping ID (`reference-id-aliases.json`: số đã cấp không đổi).

### Lượt 8: các bản sửa liên tục chưa chạy (chủ dự án quyết; độc lập)

**V4:** bật hay không cho template các ghim của KB: `door-rule`, `position-facing`, `background-cast`, `body-states`.

**SB:**
- cổng `gaze.at` khi `gaze.text` nhắc một người;
- cảnh báo động từ di chuyển không có event;
- cổng trục 180° (G5.3 của thiết kế v8).

**V4:** luật trục 180° giữa các cut của một segment (doc 10-31 C6).

**Thứ tự đề xuất:**
1. Lượt 0.
2. Lượt 1 và lượt 2: hai commit riêng. Có thể render chung một vòng vì chỉ số âm thanh và hình khác nhau.
3. Lượt 3 và lượt 4 (song song nếu chủ dự án đã quyết).
4. Lượt 5.
5. Lượt 6.
6. Lượt 7 và lượt 8: theo kết quả render, độc lập.

Không gộp lượt 5 với lượt 6, để biết thay đổi nào có tác dụng.

---

## 7. Kế hoạch thử nghiệm, điều kiện chấp nhận, quay lại

**Bộ thử (chuỗi segment liền nhau, không phải ảnh đơn):**

| Repo | Bộ phát triển (dùng để chỉnh) | Bộ kiểm (không dùng khi chỉnh) |
| --- | --- | --- |
| V4 | Wedding EP02-S1 khay (mạnh), EP04-S3 E01-54/55 (liên tục yếu), EP06-S1 (nhạc "Maya starts the music"), EP16-S2 (điện thoại MASON) | DW EP01-S2 (prompt 7, quầy pass), HC một cảnh có cue ♪ |
| SB | cupid EP05-S1 seg 17–19 và 31 (có ảnh panel cũ để so), her-name seg 23 (chìa khóa) và seg 210 (ban nhạc) | kb-ha-6 EP06-S10 (tin nhắn hé lộ), một cảnh đêm dùng LOC ban ngày |

**Điều kiện cố định:**
- cùng kịch bản, cùng ảnh reference (đúng file);
- cùng thiết lập Flow (ghi lại: Omni Flash, chế độ, âm thanh);
- mỗi prompt render 2 lần, cho cả bản cũ và bản mới (HANDOFF đã nói kết quả có lần đúng lần sai).

**Ghi cho từng clip:**
- nhạc: không có / nhạc nền / nhạc có nguồn;
- thoại đủ và đúng người;
- ambience còn;
- vị trí, hướng nhìn, nền nối với clip trước;
- ánh sáng đúng thời điểm;
- khung đúng chức năng;
- chữ trên đạo cụ đúng;
- số lần làm lại;
- độ dài prompt.

Dùng bảng chấm sẵn có (`test/bo-chuan-01/BANG-CHAM.xlsx`; `BANG-CHAM.xlsx` của SB), thêm các cột nhạc, ambience, chức năng kể chuyện (đạt / một phần / không, kèm ghi chú). **Chủ dự án chấm mù**: không biết clip nào là bản cũ, clip nào là bản mới.

**Tách thiết kế khỏi thực thi:**
- Với mỗi lỗi, ghi prompt có đúng không (kiểm bằng chữ) và clip có làm theo prompt không.
- Prompt đúng mà clip sai là lỗi thực thi: không sửa bằng luật.

**Điều kiện chấp nhận:**
- **Lượt 1:** không clip nào có nhạc nền khi prompt không có nguồn nhạc, qua 2 lần render. Ở bộ có cảnh nhạc, thoại và ambience không mất. Nếu bản cũ cũng sạch nhạc ở mức đó, ghi nhận lỗi ở thực thi và chuyển sang phép thử thể loại / thiết lập.
- **Lượt 2:** số lỗi nối (vị trí, hướng, nền, giữ cuối) trên chuỗi không tăng. Ca Wedding E01-55 không còn mâu thuẫn chữ.
- **Lượt 5–6:** chủ dự án chọn bản mới ở đa số cặp về kể chuyện / cảm xúc, **và** lỗi nối không tăng, **và** thoại / lip-sync không xấu đi.
- Nhiều góc hơn, prompt dài hơn hay PASS **không** là tiêu chí.

**Kiểm tác dụng phụ** (chạy sau mỗi lượt):
- mapping ID và cột Reference IDs;
- voice-overlay;
- thời lượng;
- `deliver-output` (kiểm đảo ID);
- `regression-prompt-format`;
- `verify-all-video-prompts`;
- `--selftest` của từng repo;
- V4: `git diff` `assets/all-video-prompts.txt` của phim không ghim phải trống.

**Quay lại:** xóa file ghim, hoặc `git revert` commit của lượt đó. Phim không ghim build ra đúng từng byte, kiểm bằng `hash-baselines` / `git diff`.

---

## 8. Dữ liệu còn thiếu và giới hạn

- Không có clip hay âm thanh nào của builder hiện hành ở cả hai repo. Mọi kết luận về thực thi (nhạc, OTS, ánh sáng ảnh LOC lấn chữ, model có theo khung không) đều là **TD**.
- Không biết các triệu chứng chủ dự án quan sát đến từ phim nào, bản nào, ngày nào. Vì vậy chưa nối được "lỗi tái phát" với bản sửa cụ thể.
- Không có thiết lập Google Flow (âm thanh bật/tắt, chế độ).
- Lời dặn của điều phối viên cho các agent viết plan (V4) và sổ cảnh (SB) không được lưu. Đây là nguồn khả dĩ của chênh lệch phong cách giữa các phim.
- Thống kê của hai agent đo bằng regex; phiên chính chưa chạy lại.
- SB chỉ có 2 ảnh panel. Kết luận "3/6 khung lệch hướng nhìn" dựa trên 6 khung.
- Bản được đánh giá là bản trên đĩa ngày 05/11:
  - V4: commit `d778134` cộng 169 thay đổi chưa commit;
  - SB: HEAD `3a16ee1` cộng các thư mục phim chưa theo dõi.

**Việc tiếp theo cần chủ dự án:**
1. Gửi clip đã thấy triệu chứng, kèm số prompt / ngày.
2. Đồng ý chốt mốc git ở hai repo.
3. Quyết cách xử lý cảnh có nhạc trong kịch bản và nơi giao cue nhạc (lượt 1).
4. Quyết phương án thời lượng (lượt 3).
5. Duyệt định dạng khối ý đồ cấp cảnh (lượt 5).
