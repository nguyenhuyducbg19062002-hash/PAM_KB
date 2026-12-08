# Kế hoạch sửa đã điều chỉnh (2026-11-05, sau phản hồi của chủ dự án)

> **ĐÃ THAY THẾ (2026-11-05):** kế hoạch có hiệu lực duy nhất là [KE-HOACH-HIEU-LUC.md](KE-HOACH-HIEU-LUC.md). Phần phát hiện audit trong file này vẫn dùng làm bằng chứng; phần kế hoạch/việc cần làm chỉ còn giá trị lịch sử.

Thay thế mục 6–7 của [TONG-HOP-audit-va-ke-hoach.md](TONG-HOP-audit-va-ke-hoach.md). Phát hiện audit giữ nguyên, trừ nhận định về nhạc: xem mục 3. Kế hoạch này **chưa được duyệt** và **chưa sửa file vận hành nào**.

Bằng chứng mới đọc thêm cho bản này (chỉ những chỗ cần, không audit lại):
- **Cut nối câu thoại** (`compiler.mjs:340-352`): engine đã có. Cut nối in "Dialogue continuation: X keeps speaking the same unbroken line…". Cut sở hữu câu in "Dialogue span: … runs unbroken across this shot and the next".
- **Định tuyến lời thoại**: `routeBeat`, `compiler.mjs:125-146`.
- **Luật miệng** trong `protocol.mjs:294-296`: "Anyone without a line does not speak, lip-sync or mouth words". Thêm `performance.md:86`: "A reaction cut must not hide who is speaking… the listener's mouth stays shut".
- **Luật cut tối thiểu 2 giây** (`planner.mjs`, `minCutSeconds: 2`, `wordsPerSecond: 2.6`) gộp câu ngắn liền nhau vào một cut. Đếm trên bộ khung mà code tạo:
  - Wedding: 48/347 cut có thoại chứa câu của **hai người nói trở lên**;
  - Dishwasher: 45/403.
- **`LOCATION_LAYOUT`** (gần/xa/trái/phải/giữa/mốc của mỗi địa điểm, Wedding có 17 mục) chỉ được `asset-sheets.mjs:274` dùng để tạo prompt ảnh LOC. `_show-full.mjs` và `AUTHOR-BRIEF.md` không in nó, nên tác giả plan không thấy dữ liệu không gian của địa điểm.
- **`scene-staging.mjs:16,35`** từ chối mọi trường lạ (`KEYS` cố định).
- **Repo storyboard, đếm trên prompt video giao:**

  | Phim | Tổng shot | Shot có di chuyển | Shot có trao/cầm/đặt đồ vật | Shot có chuyển động máy trong chữ | Shot có ánh sáng đổi |
  | --- | --- | --- | --- | --- | --- |
  | cupid | 1.521 | 109 | 35 | 2 | 3 |
  | her-name | 725 | 23 | 27 | 0 | 1 |
  | kb-ha-6 | 2.334 | 168 | 75 | 13 | 10 |

- **Wedding, thời lượng xin (kể cả 1 giây giữ):**
  - < 5 giây: 29 segment; 5–7 giây: 35; 7–9 giây: 107; ≥ 9 giây: 86.
  - Trong 64 segment dưới 7 giây: 33 nằm cuối cảnh, 31 nằm giữa cảnh.

---

## 1. Luật "người nói phải trong khung" và cut sang người nghe khi câu còn chạy

### Mục đích kỹ thuật của luật (`gates.mjs:265-271`)

1. **Gắn giọng vào đúng một khuôn mặt.** Omni tạo hình và tiếng cùng lúc. Nếu một câu thoại được giao vào video mà khuôn mặt nói câu đó không có trong khung lúc câu bắt đầu, model không có miệng nào để gắn giọng. Nó có thể cho người đang có trong khung nhép miệng, hoặc tự đặt ra một giọng. Luật miệng của prompt và `performance.md:86` cùng bảo vệ điều này.
2. **Mỗi câu thoại chỉ có một nơi đến.**
   - Câu trong prompt video thì người nói phải thấy được.
   - Câu của người không thấy (điện thoại, ngoài hình, voice-over) đi `voice-overlay.xlsx`.

   Luật này giữ cho hai nơi đến không lẫn vào nhau.
3. **Luật chỉ kiểm ở cut sở hữu câu, tức lúc câu bắt đầu.** Các cut nối (`continues`) không bị kiểm, và người nói không cần có mặt ở đó.

Như vậy luật **không** cấm cắt sang người nghe. Nó chỉ đòi rằng **lúc câu bắt đầu**, người nói phải có trong khung.

### Các trường hợp tương thích (đã chạy được, không cần sửa luật)

| Cách làm | Cơ chế có sẵn | Giới hạn hiện tại |
| --- | --- | --- |
| Mở câu trên người nói, câu chạy tiếp sang cut người nghe hoặc insert | cut `continues` + "Dialogue continuation" (`compiler.mjs:346-349`) | Bộ khung chỉ sinh cut `continues` khi beat dài hơn 5 giây (Wedding: 29 cut / 562) |
| Người nói và người nghe chung khung (hai người, qua vai) | tác giả liệt kê cả hai | đang dùng nhiều. Ví dụ EP04-S3 cut beat 6: Mason nói, Tessa nghe trong cùng khung |
| Cắt sang người nghe **sau** câu nặng | beat kế tiếp | không có giây riêng cho phản ứng nếu kịch bản không có beat phản ứng |
| Người nói không bao giờ xuất hiện trong segment | định tuyến sang voice-overlay | chỉ áp cho điện thoại, ngoài hình, voice-over. Không áp cho người đang đứng trong phòng |

### Các trường hợp không tương thích và cách xử lý

**(a) Câu ngắn hơn 5 giây, muốn mở trên người nói rồi chuyển sang người nghe.**
- Hiện không làm được, vì bộ khung khóa một cut cho mỗi câu.
- **Xử lý:** cho plan tách cut sở hữu câu thành hai: cut sở hữu và một cut nối. Tổng giây không đổi. Cut sở hữu dài tối thiểu khoảng 1–1,5 giây để giọng kịp gắn vào mặt (con số cần render để chốt). Cut nối dùng cơ chế "Dialogue continuation" đã có.
- Gate giữ nguyên ở cut sở hữu. Cut nối đòi người nghe có mặt với ghi chú "miệng khép".
- **Không** nới luật.

**(b) Hai câu ngắn của hai người bị gộp vào một cut**, ví dụ "You hired Juniper." / "Juniper is a building.".
- Luật buộc cả hai người trong khung, nên đối đáp nhanh luôn thành khung hai người. Đây là hệ quả của luật cut tối thiểu 2 giây, không phải của luật người nói.
- **Xử lý:** cho phép mỗi câu một cut khi chúng là của hai người nói khác nhau, dù cut dưới 2 giây. Chỉ khi plan yêu cầu, có cận dưới (ví dụ 1,2 giây; cần render để chốt).
- Rủi ro: cut quá ngắn trong video 10 giây do model tự dựng.

**(c) Câu bắt đầu ngay trên người nghe, người nói đang ở trong phòng nhưng ngoài khung từ chữ đầu** (J-cut).
- Đây là ca duy nhất đụng thẳng mục đích 1 của luật. Có ba cách, chủ dự án chọn:
  1. **Mặc định đề xuất:** đổi về cách (a). Mở câu trên người nói một nhịp ngắn rồi sang người nghe. Chức năng cảm xúc (khán giả nhìn người nghe trong lúc câu đang chạy) gần như giữ nguyên.
  2. **Thử nghiệm:** cho "người nói ngoài khung từ chữ đầu" **chỉ khi** người đó đã nói trên hình trước đó trong cùng segment. Giọng đã được gắn vào mặt, và prompt ghi rõ người nghe khép miệng. Phải render và đo tỉ lệ người nghe nhép miệng trước khi dùng rộng.
  3. Chuyển câu sang voice-overlay (kênh ngoài hình) khi khâu dựng chấp nhận lồng tiếng. Đổi nơi đến của một câu thoại nên phải ghi vào `REPORT.md`.

---

## 2. Ràng buộc đang bảo vệ chất lượng và ràng buộc áp quá rộng

### "Preserve the composition of each panel, identity, clothing and hand placement" (repo storyboard, `sb-compile.mjs:385`)

**Đang bảo vệ:** đây là đường duy nhất đưa quyết định của sổ cảnh vào video. Prompt video không có máy, cỡ cảnh, vị trí hay ánh sáng; tất cả nằm trong ảnh panel. Câu này giữ:
- vị trí, bên trái/phải màn hình, hướng nhìn, phần nền theo hướng máy;
- danh tính, trang phục;
- tay không bị nhân đôi.

Đây là mục tiêu chính của thiết kế v8 và phải **giữ**.

**Cản trở:**
- Câu không giới hạn thời điểm: "giữ bố cục của panel" áp cho cả shot.
- Trong khi đó luật 9 coi panel là **khung đầu** của shot.
- Vì vậy câu đá nhau với:
  - các shot có hành động đổi vị trí (109 / 23 / 168 shot);
  - các shot trao hoặc đặt đồ vật, nơi "hand placement" phải đổi (35 / 27 / 75);
  - chuyển động máy (2 / 0 / 13).

  Đó là khoảng 7% số shot có di chuyển và khoảng 3% có trao đồ vật.

**Khoảng trống cụ thể:** câu thiếu phạm vi thời gian. Không thiếu dữ liệu.

**Đề xuất:** sửa chữ, không bỏ. Ví dụ: "Each shot opens on its panel's composition; positions, hands and camera change only as that shot's action states."
- Không thêm trường.
- Kiểm bằng file: mọi shot có động từ di chuyển hay trao đồ đều có `action` nói rõ điểm đến.
- Kiểm bằng clip: shot di chuyển có diễn ra không, và shot tĩnh có giữ nguyên không.

V4 không có câu này. V4 nói ngược lại: "not as literal starting frames" (`protocol.mjs:212`), và "preserve architecture, materials, layout" chỉ cho ảnh LOC. Bên V4 không có ràng buộc tương đương cần sửa.

### Ánh sáng: có cần truyền bằng chữ sang video không?

**Repo storyboard: không cần thêm.**
- Video gắn ảnh panel, và ảnh panel được tạo với câu LIGHT của sổ cảnh. Trong một shot, ánh sáng đi theo ảnh.
- Các shot có ánh sáng đổi (14 shot trên 3 phim) đã tả việc đổi trong `action`.
- **Rút lại nhận định của báo cáo B** rằng "prompt video không có ánh sáng" là một lỗ hổng. Khoảng trống chưa chỉ ra được.
- Lỗ hổng thật nằm **trước** video, ở bước ảnh panel:
  - ảnh LOC ban ngày được gắn cho cảnh đêm (LOC-6, 8 cảnh);
  - câu LIGHT nằm cuối một prompt dài.

  Muốn kiểm phải có **ảnh panel của một cảnh đêm**. Hiện chưa có, nên đây là **chưa đủ dữ liệu (TD)**.

**V4: chữ là đường duy nhất, và đang có.**
- V4 không có ảnh panel. Ánh sáng của cảnh chỉ đến video qua `Lighting:` của từng cut (100% cut có) và qua ảnh LOC (một trạng thái sáng).
- **Khoảng trống cụ thể** (đã chứng minh trên dữ liệu): khi thời điểm của cảnh khác trạng thái sáng của ảnh LOC, prompt không nói bên nào thắng. Ví dụ: LOC-5 của Wedding là ảnh ban ngày, dùng cho 19 cảnh có cả đêm.
- Model có thật sự lấy ánh sáng ảnh thay chữ không: **TD**.
- **Đề xuất:**
  - lập danh sách cảnh lệch, kiểm được ngay bằng file (giờ trong tiêu đề cảnh so với `light` của spec địa điểm);
  - render thử 1–2 cảnh lệch;
  - chỉ sau đó mới chọn giữa thêm ảnh LOC cho trạng thái sáng khác hoặc thêm một câu nói ánh sáng lấy từ TIMELINE.
- **Không** thêm chữ ánh sáng khi chưa có render.

---

## 3. Âm thanh: sửa lại nhận định và định hướng

**Rút lại câu** "nguồn lỗi nhiều khả năng ở model hoặc câu thể loại" trong báo cáo A và bản tổng hợp. Prompt sạch nhạc ở 98–100% dòng chỉ chứng minh **prompt** không xin nhạc. Nó không chứng minh gì về nguồn nhạc trong clip.

Các khả năng, tất cả đều ngang nhau ở mức **giả thuyết** cho tới khi có clip:

| # | Giả thuyết | Kiểm bằng |
| --- | --- | --- |
| H1 | Prompt tự mâu thuẫn (cấm nhạc nhưng tả nhạc trong cảnh): V4 17 prompt, SB 63 segment | so clip của các prompt này với clip của prompt sạch |
| H2 | Model tự tạo nhạc dù prompt cấm | clip có nhạc từ prompt sạch, qua 2 lần render |
| H3 | Câu thể loại / phong cách ("Western micro-drama", "heightened intensity") | chỉ thử A/B. **Không sửa câu thể loại** |
| H4 | Thiết lập hoặc tính năng của Flow (âm thanh, chế độ) | ghi thiết lập khi render; đổi một thiết lập |
| H5 | Nhạc được thêm sau khi tạo clip (xuất, dựng, công cụ khác) | so file tải về trực tiếp từ Flow với file trong timeline |
| H6 | Âm có cao độ trong ambience bị nghe như nhạc ("chime", "hum", "string lights humming") | nghe lại các clip có từ đó |

Việc của pipeline chỉ là bỏ **H1**: lỗ hổng đã chứng minh trên file. H2–H6 chỉ được ghi nhận, đo và báo lại; không sửa bằng luật mới.

### Định hướng đã chốt: nhạc nền thêm trên timeline dựng chung, không sinh trong từng clip

**Cảnh có nhạc trong kịch bản: giữ nội dung, tách tiếng nhạc ra hậu kỳ.** Ví dụ: Wedding "Maya starts the music" (script dòng 515), "Hannah and Sam dance" (dòng 1579); KB "Music begins to play" (dòng 2013).
- **Hình giữ nguyên chức năng:** người bấm phát nhạc, ban nhạc chơi, cặp đôi nhảy, khách quay về phía sân khấu. Không xóa hay thay nội dung kịch bản.
- **Tiếng trong clip chỉ còn tiếng không phải nhạc:**
  - thoại;
  - tiếng người, bước chân, ly cốc, tiếng bấm nút;
  - ambience của nơi đó.

  Chữ nhạc không được nằm trong `soundscape` / `sfx` / `action` (cổng quét, mục 4, tầng 1).
- **Đồng bộ hậu kỳ.** Cảnh nhảy hoặc biểu diễn ghi **nhịp chuyển động nhìn thấy được** bằng chữ không phải nhạc, ví dụ "they sway in a slow, even rhythm, about one step a second". Khối ý đồ của cảnh ghi nhịp dự kiến (ví dụ khoảng 60 BPM, chậm) để người dựng chọn bản nhạc cùng nhịp. Nhạc đồng bộ ở mức câu nhạc (bắt đầu, dừng, đổi nhịp), không ở mức từng bước chân. Muốn khớp từng phách thì phải chọn bản nhạc **trước** khi render rồi ghi nhịp vào cảnh. Cần chủ dự án quyết; xem mục 8.
- **Mốc nhạc giao cho khâu dựng** (bảng cue): segment, giây, sự kiện, nguồn (cue ♪ của kịch bản, hay hành động "starts the music", "music stops"…), nhịp nếu có.
  - Ví dụ: "E01-73, khoảng 2,0 giây: Maya bấm phát → nhạc vào".
  - Heard Chef có 6 cue ♪ (dòng 109, 266, 376, 912, 1231, 1621) đang bị bỏ.
  - Nơi giao: chủ dự án chọn (mục 8).
- **Hát trên hình:** các kịch bản hiện có không có (đã tìm `sings` / `singing` / `song`). Khi gặp sẽ phải quyết riêng: giọng hát trong clip, nhạc đệm ở hậu kỳ. Chưa đặt luật.
- **Kiểm tác dụng phụ:** thoại và ambience không bị cổng nhạc chặn nhầm.
  - Cổng phải bỏ qua "band" khi là nhẫn: Wedding "the band as she works it off her finger".
  - Cổng phải bỏ qua "rubber band" (Dishwasher).

---

## 4. Kế hoạch theo quan hệ phụ thuộc thực tế

Ký hiệu cho từng việc:
- **[F]**: kiểm được ngay bằng file.
- **[C]**: cần clip.

Mỗi thay đổi đi sau một file ghim (`source/*.json` ở V4; khóa tương đương ở storyboard), một commit một thay đổi. Phim không ghim build ra đúng từng byte.

### Tầng 0: chuẩn bị đo (không đổi tool)

| Việc | Vì sao phải trước | Loại |
| --- | --- | --- |
| 0.1 Chốt mốc git hai repo (V4: 169 thay đổi chưa commit; SB: thư mục phim chưa theo dõi) | không có mốc thì không quay lại được | F, cần chủ dự án đồng ý |
| 0.2 Chốt bộ thử (mục 7) và bảng chấm có cột nhạc / ambience / chức năng kể chuyện | đo trước–sau trên cùng chuỗi | F |
| 0.3 Render nền bộ thử bằng bản hiện hành, ghi thiết lập Flow | không có nền thì không biết sửa đổi có tác dụng không | C (chủ dự án) |

0.3 **không chặn** tầng 1 và 2: các tầng đó sửa và kiểm bằng file trong lúc chờ render. Nó chỉ chặn việc **kết luận** về sản phẩm.

### Tầng 1: tiền đề bắt buộc để sửa đổi chính hoạt động và đo được

| Việc | Phục vụ | Lý do là tiền đề | Loại |
| --- | --- | --- | --- |
| 1.1 Dọn mâu thuẫn trong prompt. V4: giữ hình cuối lấy `endHold.state`, một mô tả mở đầu (`compiler.mjs:304,310,360`). SB: dòng đầu shot và FRAMING không trái nhau. Cả hai: cổng quét chữ nhạc trong trường âm thanh (phục hồi regex v6 ở V4, chép sang SB), bỏ "whispering" khỏi câu cấm khi segment có thoại thì thầm (SB) | liên tục, âm thanh | còn mâu thuẫn thì không phân biệt được lỗi do thiết kế hay do prompt tự đá nhau | F (đếm số prompt mâu thuẫn = 0); tác dụng: C |
| 1.2 Đưa dữ liệu không gian đã có tới tác giả. V4: `_show-full` và worklist STAGING in `LOCATION_LAYOUT` + mốc + `light` của địa điểm cho mỗi cảnh. **Không** đưa vào prompt video. SB: cổng `gaze.at` khi `gaze.text` gọi tên một người; cảnh báo động từ di chuyển không có event | đạo diễn (không gian, chiều sâu), liên tục | khối ý đồ (tầng 2) phải nói về khoảng cách, lối đi, vật cản bằng cùng từ với ảnh LOC; dữ liệu có sẵn nhưng tác giả không thấy | F |
| 1.3 Chỗ chứa khối ý đồ cảnh. V4: thêm trường `design` vào mục `scene-staging.json` (`KEYS` của `scene-staging.mjs`, giữ schema `/1`, file cũ vẫn hợp lệ). `_show-full` in khối dưới mỗi segment; `REPORT.md` liệt kê. SB: khối tương tự ở đầu `canh-<CẢNH>.json`. Chỉ kiểm hình thức | đạo diễn, ánh sáng | khối chưa có chỗ ở thì tầng 2 không viết được | F |
| 1.4 Sửa phạm vi câu "Preserve the composition" (SB) | đạo diễn (hành động) | thêm hành động ở tầng 2 sẽ bị câu này đè | F (chữ); tác dụng: C |

### Tầng 2: việc trực tiếp (thí điểm vài cảnh, chưa áp hàng loạt)

| Việc | Phụ thuộc | Loại |
| --- | --- | --- |
| 2.1 Viết khối ý đồ cho 2–3 cảnh thí điểm (mẫu ở mục 5), viết lại plan / sổ cảnh của các cảnh đó. Bộ khung cut giữ nguyên | 1.2, 1.3 | F (khối có, plan theo khối); chất lượng: C |
| 2.2 Bỏ các neo mặc định đá với khối ý đồ, chỉ trong phạm vi thí điểm: câu "tight cuts for the speaker" của brief (không có nguồn template); "Fixed is the default" (`performance.md:170`) đổi thành "chọn tĩnh hay chuyển động theo chức năng, ghi lý do"; SB thay ví dụ `"Static."` của `STORYBOARD-FORMAT.md:77`. Không quota | 2.1, đo cùng nhau vì cùng một quyết định: ai chọn máy | F; tác dụng: C |
| 2.3 Ánh sáng của cảnh nằm trong khối ý đồ, có nói quan hệ với ảnh LOC. Render 1–2 cảnh có thời điểm lệch ảnh LOC trước khi chọn cách sửa ảnh LOC (mục 2) | 2.1 | C |
| 2.4 Âm thanh của cảnh có nhạc: hình giữ, tiếng tách, nhịp chuyển động, bảng cue giao khâu dựng (mục 3) | 1.1; nơi giao do chủ dự án chọn | F (cue đủ, không chữ nhạc); đồng bộ hậu kỳ: C |
| 2.5 Nới bộ khung (mục 1 a, b): tách cut sở hữu câu thành cut sở hữu + cut nối; mỗi người nói một cut khi đối đáp nhanh | kết quả render của 2.1 (nếu khối ý đồ đã đủ thì không cần nới); quyết định thời lượng (3.1) vì cả hai cùng đổi bộ khung | C (nhép miệng, giọng liền) |

**Thứ tự đề xuất:**
1. 2.1 + 2.2 + 2.3 render chung một vòng (hình).
2. 2.4 render cùng vòng được, vì chỉ số âm thanh tách riêng.
3. 2.5 sau cùng.

### Tầng 3: lỗi độc lập, không chặn tầng 1–2

| Việc | Vị trí và lý do | Loại |
| --- | --- | --- |
| 3.1 Thời lượng V4 (mục 6) | **Độc lập về đo lường, nhưng phải quyết trước 2.5.** Lỗi gây thêm shot, nhảy chỗ, đứng hình (render lần 1, builder cũ), tức là ảnh hưởng thẳng tới liên tục. Để không chặn tầng 2, bộ thử của tầng 2 chọn segment ≥ 8,5 giây (Wedding có 126/257). Thời lượng có bộ thử riêng gồm các segment ngắn | F (phân bố); tác dụng: C |
| 3.2 Chữ trên đạo cụ / hé lộ. V4: bộ nhận diện chữ của beat bắt câu IN HOA đứng riêng sau phone/screen, cho chữ số trong chữ vật lý, ghi bản chuẩn chữ vào `scene-notes`. SB: dùng luật chữ vật lý của V4 thay cho cấm tuyệt đối | Chỉ dính các cảnh hé lộ bằng chữ. Không chặn khối ý đồ. Nếu cảnh thí điểm là cảnh hé lộ bằng chữ thì làm 3.2 trước cảnh đó | F (chữ đúng như kịch bản); vẽ đúng chữ: C |
| 3.3 Ghim KB (cửa, vị trí, người nền, vết thương) cho template V4 | quyết định của chủ dự án; không liên quan khối ý đồ | F |
| 3.4 SB: trục 180°, góc LOC còn thiếu (cupid LOC-1 không có góc nhìn về vỉa hè), thí nghiệm `TIGHT_LOC`, đánh dấu bộ dons-loi lỗi thời | độc lập | F; ảnh: C |
| 3.5 Đo H2–H6 về nhạc (mục 3) | song song với vòng render đầu | C |

**Vị trí của dữ liệu không gian:** phần "đưa dữ liệu có sẵn tới tác giả" là **tiền đề** (1.2). Phần "sửa ảnh LOC / thêm góc / ảnh theo trạng thái sáng" là **việc sau, theo render** (2.3, 3.4).

---

## 5. Mẫu một cảnh: Wedding EP04-S3 (đối đầu / chuyển thế)

Kịch bản (`planning/omni-input.json`): 16 beat.
- Mason mang Blair tới và tuyên bố trước mặt cô dâu Dahlia rằng Tessa xuống vai phụ.
- Dahlia: "I hired Tessa." → Mason: "You hired Juniper." → Dahlia: "Juniper is a building."
- "A silence. Odessa wheels herself a few inches closer to Tessa."
- Dahlia nắm cổ tay Tessa: "I'm calling you first."

Bộ khung (khóa, không đổi trong mẫu này): 5 segment, E01-52…56, 11 cut.
- [1,2] [3,4]
- [5] [6]
- [7] [8,9]
- [10,11] [12,13]
- [14] [15,16]

### Cấu trúc hiện tại

| Bước | Dữ liệu | Ai tạo | Ai đọc |
| --- | --- | --- | --- |
| STAGING | `scene-staging.json`: một mục cho beat 1 (`origin: ai`), 4 người, chỗ đứng, hướng | model | `_show-full` (in dưới mỗi segment), `continuity.mjs` (segment mở cảnh), `REPORT.md` |
| PLANS | `sc-EP04-S3.mjs`: mọi trường của cut | 1 agent viết plan | gates → compiler → prompt |
| compiler (lean) | prompt E01-52…56 | code | Flow |

Kết quả plan hiện tại:
- 10/11 cut là `static`.
- **Vị trí máy giống hệt nhau ở 9/11 cut**: "beside the gravel path on the lawn side, looking across…".
- 1 cận (Dahlia quay đầu, 85mm).
- Ánh sáng là cùng một câu "bright daylight over the lawn…" cho mọi cut.

Những chỗ plan đã tốt:
- Cut beat 6 giữ Tessa trong khung khi Mason tuyên bố.
- Cut beat 8–9 giữ mặt Dahlia tới lúc cô quay lại.
- Cut beat 14 đặt máy thấp cạnh xe lăn, đúng chức năng: liên minh của Odessa với Tessa.

Những chỗ không có quyết định hoặc bị mất:
- Không có chỗ nào nói **ai chiếm không gian**: Mason bước vào chiếm giữa lối đi, Tessa bị đẩy ra mép.
- Điểm lật "Juniper is a building" là cut beat 12–13, khung hai người tĩnh, 3,5 giây nội dung. Hai câu ngắn của hai người bị luật cut tối thiểu 2 giây gộp làm một, nên **bắt buộc** khung hai người.
- `endHold.state` của tác giả ("eyes locked") bị lean thay bằng `endState`.
- Prompt E01-55 có hai mô tả mở đầu mâu thuẫn: Tessa "facing Dahlia" (blocking) và "facing Mason" (Opening state chép từ `endState` của E01-54).
- Tác giả không thấy `LOCATION_LAYOUT` của bãi cỏ Juniper Hall, nên tự đặt tên chỗ đứng.

### Cấu trúc đề xuất (minh họa, chưa ghi vào file nào)

**Thêm vào mục EP04-S3 của `scene-staging.json`** (bước STAGING, model viết, `origin: ai` vì mọi lựa chọn dưới đây là của AI, sẽ được liệt kê cho chủ dự án duyệt):

```json
"design": {
  "audience": "Mason demotes Tessa in front of her client as if it were good news; the audience waits to see whose side Dahlia takes. Turn: Juniper is a building. Aftermath: the family closes ranks around Tessa (beats 14 and 16).",
  "reveal": "Tessa's reaction to the support role is seen before Dahlia's; Dahlia's face is held until she turns (beat 8).",
  "space": "Mason arrives from the drive and takes the open middle of the path; Tessa ends at the edge beside the wheelchair. After the turn Dahlia holds the middle facing Mason. Odessa closing the gap to Tessa (beat 14) shows the alliance by distance, not words.",
  "camera": "Stay on the lawn side of the path for the whole scene (one axis). Beats 1-7 from far enough back that Tessa stays in frame at the edge while Mason performs: her silence is the reaction. From beat 8 move closer on the same side: Dahlia and Mason in singles for the exchange; the hold after Juniper is a building stays on Mason losing the smile. Static where the actors carry the beat; no move for its own sake.",
  "light": "Daylight as in the location image: bright lawn, soft shade under the trees. Tessa and the wheelchair stay in the tree shade, Mason and Blair arrive in full sun. No change during the scene.",
  "tempo": null
}
```

Câu chữ trong khối là **đề xuất của AI**, cần chủ dự án duyệt. Khối chỉ dùng sự kiện có trong beat. Không thêm hành động, thoại hay kết quả.

**Ai đọc và quyết định nào đổi:**

| Bước | Thay đổi | Quyết định đổi |
| --- | --- | --- |
| STAGING (model) | viết thêm `design` | lần đầu có nơi quyết ý đồ hình ảnh của cảnh |
| `scene-staging.mjs` | nhận trường `design`; chỉ kiểm có đủ mục, tên người / ID có thật | không chấm nội dung, không quota |
| `_show-full` | in `design` + `LOCATION_LAYOUT` của địa điểm dưới mỗi segment của cảnh | tác giả plan thấy ý đồ và không gian |
| PLANS (model) | **triển khai** khối. Đi ngược khối thì ghi lý do vào `note` | xem bảng dưới |
| gates, compiler | không đổi vì khối (ngoài sửa 1.1) | khối **không** in vào prompt; prompt chỉ nhận quyết định qua các trường cut như hiện nay |
| `REPORT.md` | liệt kê `design` có `origin: ai` | chủ dự án duyệt |

**Quyết định cấp cut thay đổi (minh họa; bộ khung giữ nguyên):**

| Cut (beat) | Hiện tại | Theo khối ý đồ |
| --- | --- | --- |
| [1,2] | medium static 35, cả nhóm | giữ (đã đúng chức năng: lối dốc Tessa làm) |
| [3,4] | medium static 35, 6 người | khung rộng hơn từ cùng phía: Mason đi từ phía lối xe vào chiếm giữa lối đi, Tessa còn ở mép |
| [5] [6] | medium 50 | giữ. [6] đã có Tessa nghe trong khung |
| [7] | medium 50, Mason + Blair + Tessa | Tessa ở tiền cảnh mép khung, Mason "trình diễn" ở trung cảnh: chiều sâu thể hiện việc bị gạt ra |
| [8,9] | close 85, Dahlia quay | giữ |
| [10,11] | medium hai phụ nữ | giữ |
| [12,13] | medium hai người, tĩnh | trong khuôn hiện tại: Dahlia gần máy hơn Mason, giữ hình cuối là `endHold.state` "Mason's smile gone" (cần sửa 1.1 để không bị mất). Sau 2.5: mỗi câu một cut |
| [14] | thấp cạnh xe lăn | giữ |
| [15,16] | medium ba người | giữ |
| ánh sáng mọi cut | một câu chung | cùng nguồn, nhưng phân vùng: Tessa / xe lăn trong bóng cây, Mason trong nắng |

**Điểm mẫu này cho thấy:**
- **Khối ý đồ chỉ đổi 3–4/11 cut.** Phần còn lại plan đã làm tốt và được giữ.
- **Hai giới hạn còn lại không phải do thiếu ý đồ:**
  - cut [12,13] bị bộ khung gộp (cần 2.5);
  - giữ hình cuối bị lean làm mất (cần 1.1).
- **Khối không cần đi vào prompt.** Không tăng độ dài prompt; chỉ tăng chữ ở bước STAGING, khoảng 120–180 từ cho mỗi cảnh.

**Repo storyboard, cùng cách:** khối đặt ở đầu `canh-<CẢNH>.json`, đọc bởi model viết shot. `sb.mjs` chỉ kiểm hình thức. `sb-compile` không in.

---

## 6. Thời lượng V4

**Sự kiện:**
- **V4 xin thời lượng bằng nội dung + 1 giây giữ.** Wedding có 64/257 segment xin dưới 7 giây và 29 dưới 5 giây. Trong 64 segment đó, 33 nằm cuối cảnh, 31 giữa cảnh.
- **Render lần 1** (bộ chuẩn 01, builder v6, 11 clip) cho thấy video luôn ra 10 giây, và model tự lấp phần thiếu:
  - thêm 1–2 shot;
  - nhảy chỗ;
  - đứng im 7 giây;
  - tối dần.

  Đây là hành vi của công cụ, không phụ thuộc builder. Vẫn cần xác nhận trên render nền (0.3).

| Phương án | Cách làm | Thoại | Diễn xuất | Cut | Giới hạn 10 giây | Rủi ro / chi phí |
| --- | --- | --- | --- | --- | --- | --- |
| T0 giữ nguyên (đối chứng) | xin nội dung + 1 giây | không đổi | không đổi | không đổi | model tự lấp phần thiếu | lỗi đã thấy trên render |
| T1 giãn đều | nhân giây mọi cut cho đủ 9 + 1 | câu không đổi chữ; nhịp nói phải giữ, nên dư thời gian thành khoảng lặng | chậm, có khoảng chết | số cut giữ | đủ 10 | `docs/loi-vi-tri...10-22`: "hành động chậm, có khoảng chết"; không cần viết lại plan |
| T2 giữ dài | xin 10 giây, phần thiếu là giữ hình cuối | không đổi | giữ lâu, dễ đứng hình | giữ | đủ 10 | render cũ: đứng im 7 giây, tối dần. Chỉ chấp nhận khi phần thiếu ≤ 1,5–2 giây |
| T3 gói lại cân bằng | chia beat trong cảnh thành các segment đều độ dài thay vì gói tham lam | không đổi | không đổi | số segment gần như giữ | giảm segment ngắn **giữa cảnh** (31/64); không cứu segment cuối cảnh (33/64) | đổi bộ khung: chỉ phim mới hoặc cảnh được viết lại |
| **T4 lấp có thiết kế (đề xuất)** | luôn xin 10 giây. Phần thiếu ≤ 2 giây → giữ hình cuối do tác giả viết (`endHold.state`, sau sửa 1.1). Phần thiếu > 2 giây → bộ khung cấp "giây trống" để tác giả dùng cho hình **cùng khoảnh khắc**: phản ứng người nghe, insert đạo cụ, toàn cảnh, nhịp lặng trước/sau câu. Không sự kiện mới, không câu mới, không người mới; gate kiểm ba điều đó | không đổi tốc độ nói, không thêm chữ | thêm thời gian phản ứng và nghe: đúng chỗ phim đang thiếu (mục 1) | có thể thêm 1 cut phủ hình ở segment ngắn | luôn đúng 10 = nội dung ≤ 9 + phần lấp | nới có điều kiện gate `no-padding` (không bỏ); đổi bộ khung: phim mới / cảnh viết lại |

**Đề xuất: T4, kết hợp T3 cho phần giữa cảnh.** Lý do:
- **T4 bỏ đúng nguyên nhân đã thấy trên render:** xin ít hơn cái công cụ trả về. Nó giao phần thời gian thừa cho bước đạo diễn quyết định thay vì để model tự bịa.
- Nó tránh hai cách đã có bằng chứng xấu: giữ dài (đứng hình) và giãn đều (khoảng chết).
- Nó dùng cùng cơ chế cut phản ứng của mục 1. Vì vậy phải quyết thời lượng **trước** khi nới bộ khung (2.5): thiết kế một lần.

**Phép thử:**
- Chọn 8–10 segment ngắn (≤ 6 giây; có cuối cảnh và giữa cảnh).
- Render T0, T2, T4, mỗi bản 2 lần.
- Đo: shot tự thêm, nhảy chỗ, đứng hình, thoại đủ, phản ứng có đọc được.
- Plan cũ của các phim đã giao **không** đổi.

---

## 7. Kiểm được ngay bằng file và bắt buộc có clip

| Kiểm ngay bằng file (không cần render) | Bắt buộc có clip |
| --- | --- |
| Số prompt có hai mô tả mở đầu mâu thuẫn; giữ hình cuối khác cut cuối | Model có giữ vị trí / hướng / nền giữa các clip liền nhau không |
| Chữ nhạc trong `soundscape` / `sfx` / `action`; cue ♪ có trong bảng cue | Clip có nhạc không; nhạc đến từ đâu (H1–H6) |
| Khối ý đồ có đủ mục, ID có thật; plan có triển khai khối (đọc đối chiếu) | Cảnh có kể chuyện rõ hơn, cảm xúc hơn không (chủ dự án chấm mù) |
| `LOCATION_LAYOUT` có in tới tác giả | Model có dựng chiều sâu như chữ không; ảnh LOC có lấn ánh sáng của chữ không |
| Danh sách cảnh có thời điểm lệch ảnh LOC | Ánh sáng clip đúng thời điểm không |
| Phân bố thời lượng xin; mọi segment xin 10 giây (T4) | Model còn tự thêm shot / đứng hình không |
| Chữ đạo cụ trong plan trùng nguyên văn kịch bản | Chữ có được vẽ đúng trên vật không, có thêm phụ đề không |
| SB: "Preserve…" có phạm vi; `gaze.at` khi gọi tên người; dòng đầu shot không trái FRAMING | Shot có di chuyển / trao đồ có diễn ra; người nghe có nhép miệng ở cut nối không |
| Không đổi byte nào ở phim không ghim; selftest; `regression-prompt-format`; `verify-all`; đảo ID | — |

Mọi dòng ở cột trái chỉ chứng minh **dữ liệu và prompt đã nhất quán**. Không dòng nào được báo là "đã sửa chất lượng sản phẩm".

---

## 8. Quyết định còn cần chủ dự án chọn

1. **Thứ tự tầng 0 → 1 → 2, tầng 3 song song:** duyệt hay đổi.
2. **Mốc git** ở hai repo (0.1).
3. **Mẫu khối ý đồ** (mục 5): đủ mục chưa (audience / reveal / space / camera / light / tempo), có cần bớt không, có cho thí điểm 2–3 cảnh không.
4. **Ca J-cut** (mục 1 c): chỉ cách 1; hay cho thử cách 2; có chấp nhận cách 3 (chuyển câu sang voice-overlay) không.
5. **Thời lượng:** T4 + T3 (đề xuất) hay phương án khác; chỉ áp cho phim mới hay viết lại cả phim cũ.
6. **Bảng cue nhạc:** nơi giao.
   - Đề xuất: một sheet mới trong `voice-overlay.xlsx`. Đó là file âm thanh hậu kỳ, không đổi số file giao, không đổi các cột prompt mà công cụ tự động đang đọc.
   - Khác: một cột trong `all-video-prompts.xlsx`.
7. **Cảnh nhảy / biểu diễn:** đồng bộ ở mức câu nhạc với nhịp ghi trong khối (đề xuất), hay chọn bản nhạc trước khi render để khớp từng phách.
8. **Ghim KB** (cửa, vị trí, người nền, vết thương) cho template V4.
9. **SB:** thí nghiệm gắn hay không gắn ảnh LOC cho shot chặt (`TIGHT_LOC`, đánh đổi đã chọn ngày 25/10).

## 9. Dữ liệu tối thiểu cần bổ sung

1. **Clip đã thấy triệu chứng:** 2–3 clip cho mỗi triệu chứng 1–7. Mỗi clip kèm phim, số dòng prompt, ngày render, file prompt dùng lúc đó. Riêng nhạc: mọi clip có nhạc mà bạn còn giữ.
2. **Thiết lập Flow khi render:** model, chế độ (Ingredients…), âm thanh bật/tắt hay có tùy chọn gì, số lần render mỗi prompt.
3. **File tải thẳng từ Flow** của 2–3 clip có nhạc, chưa qua dựng (phân biệt H5).
4. **Render nền bộ thử** (0.3).
   - V4: khoảng 12 segment ≥ 8,5 giây + 8–10 segment ngắn cho thời lượng.
   - SB: khoảng 8 segment + ảnh panel của 1 cảnh đêm.
   - Mỗi prompt 2 lần.
5. Nếu có: lời dặn đã dùng khi chia việc viết plan cho các agent (để giải thích chênh lệch máy tĩnh giữa các phim).
