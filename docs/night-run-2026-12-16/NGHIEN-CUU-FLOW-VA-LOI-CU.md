# Agent 3: Flow, ghép ảnh tham chiếu và nghiên cứu prompt Veo/Flow (16/12/2026)

Chỉ đọc, không sửa file nào trong repo. Đường dẫn code tính từ `D:\Dev\Studio_tool\backend\src\main\java\ark\`.

---

## 1. Studio_tool nhận file từ engine rồi gửi lên Google Flow

### 1.1 Đọc file Excel (`service/ScriptImportService.java`)
- **Nhận file theo tiêu đề cột, không theo tên file.** Hàm `headerWith` dò tiêu đề trong 30 dòng đầu, đổi chữ hoa kiểu `vi` (dòng 716–742).
  - Sheet có cột `REFERENCE IDS` / `STT SEGMENT`, hoặc có `Segment ID`/`Clip ID` kèm cột `ID reference`, được coi là sheet cảnh (`isSegmentHeader`, ~d.749).
  - Sheet có cột `REFERENCE ID` là sheet prompt ảnh. Sheet có cột `ID SEGMENT` là sheet thoại.
- **all-video-prompts.xlsx** (`readSegments`, d.557–636). File Omni có các cột `STT segment | Nội dung prompt của segment | Reference IDs | Thời lượng (giây) | Tóm tắt segment | Chú thích ID nhân vật`.
  - Mã clip lấy từ `STT` và đổi thành dạng 001 (`segmentCode`). Prompt lấy từ cột **đầu tiên** có chữ "PROMPT" (d.563), rồi bỏ số "1. " ở đầu.
  - Cột Reference IDs được tách theo `; , / xuống dòng` (d.591). Hàm nhận được cả dạng `@Image 1 = CHAR-X` (lấy phần sau dấu `=`), rồi bỏ `@` ở đầu.
  - Mã phải khớp `^[A-Za-z0-9][A-Za-z0-9_@-]{0,99}$`. Mã sai thì chỉ bị **cảnh báo** và bỏ khỏi danh sách.
  - Thời lượng lấy từ cột; nếu cột trống thì lấy từ "Requested duration: N seconds" trong prompt. Không có cả hai thì để **15 s** (d.615). Dưới 4 s thì nâng lên 4 s (d.616).
  - Tên mã lấy từ dòng `@LOC-8 = …` trong REFERENCE BINDING (regex `BINDING`, d.65) và từ cột Chú thích.
- **reference-prompts.xlsx** (`readReferencePrompts`, d.638–657). Lấy cột `REFERENCE ID` (khớp đúng tên) và cột có chữ "PROMPT"; prompt ảnh được ưu tiên đặt lên đầu (d.656).
- **voice-overlay.xlsx** (`readVoice`, d.661): lấy cột `ID SEGMENT` và cột có chữ "THOẠI".
- **Mã biến thể** (d.282–310):
  - `CHAR-DANIEL-2` lấy ảnh gốc khuôn mặt là mã có số nhỏ nhất của nhân vật đó.
  - `CHAR-X@look` lấy `CHAR-X` làm gốc. Phần này dùng để **tạo ảnh**, không phải lúc render video.
- **Không đọc** `FINAL_VIDEO_PROMPTS.txt`, `reference-id-list.txt` hay `reference-prompts.txt`. Chỉ đọc các file xlsx (README và ScriptView chỉ nhắc tên các file đó).

### 1.2 Ghép ảnh với mã
- **Dự án theo thư mục** (`service/ProjectFolderService.java` d.209–262):
  - Chỉ quét ảnh nằm ngay trong `Ảnh tham chiếu/`, không quét thư mục con. Nhận đuôi `jpg jpeg png webp bmp` (d.41).
  - Hàm so tên là `AssetLibraryService.nameMatchesCode` (d.163–168): tên file (bỏ đuôi, chữ thường) phải **bằng mã**, hoặc bằng `mã + [ _.-](vN|N|final|ok)`. Có nhiều file khớp thì lấy **file sửa gần nhất**.
- **Kéo thả hoặc chọn thư mục** (`service/ScriptFileMatcher.java`): chấm điểm từng cặp file–mã.
  - Tên file chứa đúng mã: 100 điểm. Chứa mã bỏ tiền tố: 95. Tên thư mục cho biết loại + số thứ tự: 85. Trùng từ với tên/mô tả: tối đa 75. Dưới 30 điểm thì bỏ.
  - Mỗi file chỉ gán cho **một** mã và mỗi mã chỉ nhận **một** file (d.144).
- **Lúc render** (`service/veo/VeoPromptBuilder.java` d.52–72):
  - Ảnh xếp theo đúng thứ tự cột Reference IDs.
  - Quá số ảnh tối đa của model thì cả clip bị dừng bằng `VeoGaveUp`; ảnh **không** bị cắt bớt im lặng (d.54).
  - Mã chưa có ảnh thì báo lỗi "Chưa gán ảnh cho mã" (d.62).
  - Đuôi khác `.jpg/.jpeg/.png/.webp` thì bị dừng (d.66).

### 1.3 Gửi lên Flow (`service/veo/FlowVideoService.java`, `integration/flow/FlowVideoRequests.java`)
- **Model và giới hạn** (`VeoModels.java` d.18–44):

  | Model | Số ảnh tối đa | Thời lượng |
  |---|---|---|
  | `veo_3_lite` (mặc định, d.24) | 3 | luôn 8 s |
  | `veo_3_1_t2v_lite_low_priority` (0 credit, chỉ Ultra) | 3 | 8 s |
  | `omi-1.2` (Omni) | 10 | 4/6/8/10/15 s |

  - Thời lượng của kịch bản được làm tròn **lên** mốc gần nhất. Dài hơn mốc lớn nhất thì cắt về mốc lớn nhất (d.43).
- **Tải ảnh lên** (d.161–184):
  - Mọi ảnh được chuyển thành JPEG, cạnh dài tối đa 1280 px, nền trắng nếu ảnh trong suốt (`FlowImages` d.26, 47).
  - Tên file gửi lên là `upload_<thời điểm>.jpg` (d.167), nên **mã ảnh không đi theo ảnh**.
  - Ảnh cùng nội dung (cùng mã băm) dùng lại mediaId cũ. **Hai mã cùng một ảnh thì chỉ gửi một ảnh** (d.65).
- **Lệnh tạo video** (`FlowVideoRequests.video` d.63–80): `[[null,null,[[[prompt]]]], [[null,imageId]…], modelKey, aspect, null, ids]`.
  - Model Omni có ảnh gửi mã `macaron_cookie_r2v_<giây>s` (d.46).
  - `aspect` = 1 (9:16) hoặc 2 (16:9). Tỉ lệ 1:1, 4:3… bị đổi thành 16:9 (`VeoPromptBuilder.aspectRatio` d.47).
  - Prompt gửi đi **nguyên văn** cột prompt (d.42).
- **Không hỗ trợ khung đầu / khung cuối.** Chỉ có chế độ ảnh tham chiếu (r2v) và chế độ chỉ có chữ (t2v).

### 1.4 Chỗ ảnh có thể mất hoặc ghép sai
1. **Mã trong prompt không gắn với ảnh.**
   - Flow chỉ nhận danh sách mediaId theo thứ tự; dòng `@CHAR-JUNE-1 = …` trong REFERENCE BINDING là chữ thường với model.
   - Model chỉ ghép được nhờ thứ tự và mô tả. Thứ tự bị lệch là sai người.
   - Đã kiểm the-last-ferry: 18/18 segment có thứ tự cột Reference IDs trùng thứ tự BINDING. Cần giữ điều này bằng một gate.
2. **Gộp ảnh trùng làm lệch thứ tự** (FlowVideoService d.65). Hai mã trỏ cùng một file (ví dụ ảnh tạm dùng chung) thì từ ảnh thứ hai trở đi, vị trí N trong prompt không còn khớp ảnh N.
3. **Thời lượng không khớp mốc.**
   - Segment 11–14 s được render 15 s, model tự bịa phần đuôi. Đây là lỗi số 10 trong tài liệu lỗi cũ.
   - Với `veo_3_lite` (model mặc định), prompt 15 s bị render **8 s**, mất nửa sau.
   - Clip 17–30 s (dạng Seedance như IDEA 38) qua Omni chỉ ra 15 s.
4. **Quá số ảnh: không mất im lặng nhưng hỏng cả clip.**
   - Veo Lite chỉ nhận 3 ảnh, nên segment Omni có 4–6 mã bị `VeoGaveUp`, rồi chuyển sang Seedance nếu dự án bật chuyển.
   - Omni nhận tối đa 10 ảnh. IDEA 38 có clip 11–17 ảnh.
5. **Mã viết sai hoặc khác hoa thường.**
   - Mã trong Excel phân biệt hoa thường (`refMap`, `kindOf` d.110–115). Viết `char-daniel-1` sẽ tạo mã mới loại OTHER và không có ảnh.
   - Tên file thì không phân biệt hoa thường (`nameMatchesCode` đổi về chữ thường).
6. **Hậu tố tên file bắt nhầm.** `nameMatchesCode("CHAR-NICOLE-2.png", "CHAR-NICOLE")` trả về đúng, vì `-2` được hiểu là số phiên bản. Mã gốc không số có thể lấy ảnh bộ trang phục 2, lấy file mới nhất.
7. **Có thêm ảnh mới hơn cùng mã thì ảnh tự đổi.** Ví dụ `LOC-3.png` và `LOC-3_v2.png`: lấy file sửa gần nhất, nên mở hay chép lại một file cũ là ảnh đổi theo.
8. **Đuôi .bmp**: được đếm và gán ở thư mục, nhưng Veo từ chối khi render (d.66). Lỗi chỉ hiện lúc chạy.
9. **Ảnh trong thư mục con** của `Ảnh tham chiếu/` không được quét.
10. **Mã có trong clip nhưng không có trong danh sách prompt ảnh** chỉ bị cảnh báo (d.243). IDEA 38 có `CHAR-FANS` và `CHAR-GUEST` như vậy.
11. **Cột prompt chọn theo chữ "PROMPT" đầu tiên** (d.563). Nếu sau này thêm cột "Prompt (VN)" đứng trước, tool sẽ đọc nhầm cột.
12. **Dấu `/` dùng để tách mã** (d.591), nên mã có `/` bị cắt đôi.
13. **Ảnh trong suốt bị phủ nền trắng** và thu nhỏ về 1280 px. Bảng nhân vật 5 khung 1920 px mất chi tiết mặt ở các khung nhỏ.

---

## 2. Kịch bản mẫu IDEA 38 ("the-man-with-a-thousand-stolen-talents")
Đọc bằng openpyxl với `python -I`. Thư mục này được coi là dữ liệu không tin cậy.

### 2.1 Cấu trúc
- **reference-prompts.xlsx**: 1 sheet, 145 mã, 4 cột `STT | Reference ID | Prompt tạo reference | ID reference`.
  - Cột D là **mã ảnh gốc** của biến thể; 24 dòng có giá trị.
  - Prompt dài 638–6.520 ký tự, trung bình 3.537.
  - Mã dạng `CHAR-NICOLE`, `CHAR-NICOLE@everyday`, `PROP-SWAN-GOWN@stained`, `LOC-BROOKS@emptied`. Biến thể ghi sau `@`, không phải `-n` như Omni.
- **video-prompts.xlsx** có 3 sheet:
  - `seedance`: 135 clip, cột `STT | Clip ID | Thời lượng | ID reference | Prompt Seedance`.
  - `Ghi chú`: giải thích quy ước.
  - `Trang thai`: các cột `Sẵn sàng render`, `Chặn render bởi`, `Số ảnh`, `Số ký tự prompt`.
- **Thời lượng**: 17–30 s (57 clip 30 s). Một clip gồm 1–4 segment nối bằng cắt cứng; mã nối bằng `+`. Cộng thêm 1 s đuôi.
- **Số ảnh mỗi clip**: 2–17, phần lớn 4–8; 29 clip có trên 8 ảnh.
- **Độ dài prompt video**: 3.668–10.262 ký tự, trung bình 6.041.
- **Trạng thái**: 135/135 clip "KHÔNG sẵn sàng". Chặn bởi: 617 lượt REFERENCE_MISSING, 251 lượt LOOK-STATE-NEEDED, 135 lượt PERF-STAGE-DRY-RUN.

### 2.2 Cách khai và dùng mã ảnh
- Cột D của sheet video ghi `@Image N = <ID>`, đúng thứ tự tải ảnh lên.
- Đoạn đầu prompt gắn từng ảnh vào vai: "@Image 1 is Nicole Carter, … (characters: each image is one person in five views of one look; take face, hair, body and clothes from it; show each person once; ignore the backgrounds). @Image 4 is … one place in two views (upper: …; lower: …) (location only; take no people from it). @Image 5 is … (prop)."
- Đồ không có ảnh được tả bằng chữ: "The vale tag (no image): a small engraved brass display tag…".

### 2.3 Ba dòng tiêu biểu (tóm tắt, prompt đầy đủ ở `scratchpad\s\out2.txt`)
1. **EP01-S1-A** (26 s, 7 ảnh, 10 shot, độc thoại câm).
   - Bố cục: Audio → tóm tắt cảnh → "Opening state" → từng dòng `[0-3s] Shot 1: …` + `Camera: …` → "Throughout" (ánh sáng/không khí).
   - Shot không thoại tả hành động nhỏ kèm diễn xuất: "Nicole: her breath stops, lips part, no sound comes…; then stays with her eyes on the glass".
   - Chuyển cảnh ghi "(match cut)". Âm thanh trong `<…>`.
   - Chữ trên hình ghi rõ vị trí và kiểu chữ: "Caption laid over the picture: "NOVEMBER 2031" in small clean white capitals at the lower left".
2. **EP10-S1-B** (18 s, 4 ảnh, 5 shot, đi trong hành lang).
   - Có câu nối: "This clip goes straight on from the previous clip, which ends on: …".
   - Ghi bên khung ở cut hai người: "Nicole at frame left, Adrian at frame right".
   - Máy quay gắn mốc: "high on the west wall where the security camera hangs".
3. **EP21-S4-B** (24 s, 8 ảnh, 9 shot, 2 bối cảnh, có montage "Days pass").
   - Shot 5–9 **không có dòng Camera**. Thời gian shot hết ở 23 s trong khi clip 24 s.
   - Dùng "Dani's color samples" dù Dani không có trong clip.

### 2.4 Điểm mạnh nên học
- **Bảng tham chiếu có bố cục cố định:**
  - Nhân vật: 5 khung (toàn thân trước, mặt, nghiêng 90°, sau lưng, chi tiết nhận dạng), cùng một ánh sáng 5600K, tay trống, không chữ.
  - Đạo cụ: 1 ảnh lớn + 2 ảnh cận, không có tay, không vật so kích thước.
  - Bối cảnh: 2 khung xếp dọc, cùng một mặt bằng.
- **Ảnh bối cảnh có mặt bằng cố định**: mỗi mốc gắn với một bức tường/hướng (vd "glass front door: east end of the south wall"). Mỗi khung ghi vị trí máy, hướng nhìn và **thứ tự trái → phải**, kèm danh sách "Not in this panel" và "places where people will stand". Có câu cấm lật gương hay dời mốc.
- **Biến thể là ảnh sửa từ ảnh gốc**: "Edit the supplied approved base board… Keep exactly… Change only this". Cách này giữ khuôn mặt tốt hơn tạo lại từ đầu.
- **Màu ghi bằng mã hex** cho da, tóc, mắt, từng món đồ.
- **Ghi rõ món nào không có ảnh** để model tả bằng chữ, theo quy tắc chỉ làm ảnh đạo cụ khi món đó xuất hiện từ 2 cảnh trở lên.
- **Mỗi shot có cỡ cảnh** (wide/medium/close/insert) và một hành động chính.
- **Có dòng "Opening state"** và câu nối từ clip trước sang.
- **Lặp lại chỗ máy** bằng "Camera: same spot as shot 2", giúp giữ trục và nền.
- **Câm có diễn**: shot không thoại vẫn có diễn xuất cụ thể, kết bằng "then stays…". Âm thanh tách bằng `<…>`. Có câu cấm nhạc.
- **Có sheet trạng thái** chặn render khi thiếu ảnh.

### 2.5 Điểm yếu / lỗi thấy được
- **Vượt giới hạn Flow/Omni**: 17–30 s mỗi clip (Omni tối đa 15 s); tới 17 ảnh (Omni tối đa 10); prompt 6–10k ký tự (bài học PAM là ≤5.000).
- **Shot quá ngắn**: nhiều shot 2 s (EP01 shot 6–7, 9; EP10 shot 1), mỗi shot vẫn có hành động kèm diễn xuất.
- **Lỗi chữ**:
  - "Camera: high high on the west wall" (lặp chữ).
  - "…to Odette.Opening state" (thiếu dấu cách).
  - "In this state: no —; no stuffed." (câu hỏng trong prompt LOC-CARTER-ATELIER).
  - "The three sketches … shows".
  - "Nicole stands there, wearing her black leather tote" ("wearing" một chiếc túi).
- **Thiếu dòng Camera** ở EP21-S4-B shot 5–9. Có người không mặt trong clip ("Dani's").
- **Mâu thuẫn trong một clip**: "No one changes place in this clip" nhưng EP21-S4-B chuyển sang bối cảnh thứ hai.
- **"Camera: at Odette's eye line"**: vị trí máy tương đối, không có mốc không gian.
- **Vị trí "centre" mơ hồ**: "the brass tag lie there", "the giant campaign image lies on the far sidewalk under the campaign image" (lặp).
- **4 mã có prompt ảnh nhưng không clip nào dùng**; 2 mã được dùng nhưng không có prompt ảnh.
- **Nhân vật xuất hiện trong ảnh trên tường/màn hình được gắn @Image** (shot 5, shot 7 của EP01). Đây chính là bài học 3d-3 của PAM: model dễ đưa người đó ra ngoài đời thật hoặc vẽ mã thành chữ.

---

## 3. Lỗi vặt cũ khi render video (đã gộp trùng)
| # | Lỗi | Nguyên nhân (1 dòng) |
|---|---|---|
| 1 | Lẫn mặt, tráo mặt, ghép đầu người này thân người kia | Có từ 3 người trong segment hoặc từ 3 mặt trong cut trung/cận; hai người cùng giới mô tả giống nhau |
| 2 | Nhân đôi (hai Noah, hai Walter) | Video dài hơn timeline (11–14 s → 15 s), hoặc người thấy một phần lại được giao việc đi/đứng/ngồi |
| 3 | Người lạ hoặc nhóm thành bản sao một người | Nhóm (đám đông, ban, đội) được làm thành một ảnh người; người không có ảnh bị nhân bản người chính |
| 4 | Người chỉ nghe tiếng (O.S., điện thoại) lộ mặt hoặc thay chỗ người khác | Người đó vẫn có ảnh tham chiếu trong segment |
| 5 | Người "ngoài khung" vẫn hiện ra | Ảnh vẫn nạp vào segment; ánh nhìn của người khác chĩa về phía họ |
| 6 | Đêm thành ngày ở cut rộng hoặc sau cận cảnh | Thẻ giờ chỉ ở dòng SCENE STATE; cảnh CONTINUOUS không kế thừa giờ; cận cảnh không có thẻ giờ |
| 7 | Mã nội bộ hiện thành chữ (LOC-1 trên tường, PROP-38 trên màn hình) | Gắn mã @ cho nội dung trong màn hình/ảnh; prompt quá dài |
| 8 | Phụ đề hoặc chữ bịa, bảng giờ đổi chữ | Thoại đặt trong ngoặc kép; chữ ở xa; chữ đổi mà không ghi chữ mới |
| 9 | Mất câu, mất chữ, câu cuối bị cắt | Cut ngắn hoặc có người đang đi tới; câu ở cut cuối dưới 2,5 s; lỗi render ngẫu nhiên |
| 10 | Thoại bịa | Giọng ngoài khung ghi "indistinct"; video dài hơn timeline |
| 11 | Sai bên khung, lật vai, đổi thứ tự qua 2 segment | Prompt thiếu trái/phải khung cho từng người; vượt trục 180° ở chỗ nối segment |
| 12 | Hướng mặt trái với bố cục ("facing the lens" và "back to camera" trong cùng shot) | Bảng vị trí của engine và chữ của tác giả mâu thuẫn |
| 13 | Đồ ở hai chỗ cùng lúc, đồ lơ lửng, hai cái cúp | Đồ đang cầm vẫn mang chỗ đặt trong tên; đồ không có trong sơ đồ không gian |
| 14 | Đồ không có ảnh đổi hình qua các cut | Món dùng nhiều cảnh không có ảnh, hoặc không có một mô tả cố định |
| 15 | Đồ có ảnh nhưng không gắn vào segment | Prompt nhắc đồ nhưng REFERENCE BINDING thiếu PROP |
| 16 | Đồ làm động tác phi lý (nắp hộp thiếc xoay như có ren) | Kịch bản hoặc plan ghi động tác sai cơ chế thật |
| 17 | Quá nhiều việc nhỏ trong một shot ngắn | Không giới hạn số việc mỗi tay và mỗi người trong cut dưới 3 s |
| 18 | Nền cận cảnh đổi (chiều thành đêm) | Vị trí máy của cận cảnh không ghi nền phía sau |
| 19 | Mặc trọn đồ người khác, dính tóc người khác | Dòng trang phục không ghi tóc và giày; hai người cùng giới cùng cut |
| 20 | Hành động kịch bản không lên hình (hôn, trao vật) | Plan đẩy hành động vào startState; gate `beat-coverage` chỉ đếm số beat |
| 21 | Diễn trái kịch bản | Plan tự viết `dialogueDelivery`, không bám chỉ dẫn trong ngoặc |
| 22 | Câu sai ngữ pháp do engine ghép ("at behind the camera", "from the door to the door", "goes to in front of") | Mẫu chữ của `space.mjs` |
| 23 | Letterbox ở cut đầu, ánh sáng nhảy, cây dị hình | Giới hạn của model |
| 24 | Ảnh bối cảnh sơ sài, phòng trống | Mẫu spec cũ yêu cầu bối cảnh gọn; thiếu các lớp đồ trang trí |

Lỗi gate làm tốn vòng (theo BAO-SEP): leak vị trí máy do engine sinh; `prop-persistence` mâu thuẫn với `reference-manifest`; "Mr." bị tách thành câu riêng; regex HOLD bắt nhầm tính từ.

---

## 4. Nghiên cứu web: Veo 3.x / Flow (≤20 luật)
Nguồn chính thức:
- Vertex prompt guide: https://docs.cloud.google.com/vertex-ai/generative-ai/docs/video/video-gen-prompt-guide
- Vertex best practices: https://docs.cloud.google.com/vertex-ai/generative-ai/docs/video/best-practice
- Google Cloud "Ultimate prompting guide for Veo 3.1": https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1
- DeepMind: https://deepmind.google/models/veo/prompt-guide/
- Flow Help: https://support.google.com/flow/answer/16353334
- Vertex reference images: https://docs.cloud.google.com/vertex-ai/generative-ai/docs/video/use-reference-images-to-guide-video-generation
- Vertex first/last frame: https://docs.cloud.google.com/vertex-ai/generative-ai/docs/video/generate-videos-from-first-and-last-frames

Nguồn phụ (không chính thức):
- Replicate: https://replicate.com/blog/using-and-prompting-veo-3
- Screen direction: https://hackernoon.com/ai-video-generation-forgets-where-the-camera-was-heres-the-screen-direction-workflow-that-fixes-it, https://www.pippit.ai/blog/keep-screen-direction-consistent-ai-video

### Luật
1. **Công thức prompt** [Cinematography] + [Subject] + [Action] + [Context] + [Style & Ambiance] (Cloud blog). Prompt "clear and direct", tránh câu mơ hồ (best practices).
2. **Gọi tên cỡ cảnh rõ ràng**: wide/establishing, full, medium (ngang thắt lưng, dùng cho thoại), close-up (mặt), extreme close-up (chi tiết), over-the-shoulder, two-shot (Vertex guide).
3. **Gọi tên góc máy**: eye-level, low, high, top-down, Dutch. Google ghi chú: "Some advanced camera angles… are not officially supported".
4. **Phân biệt dolly/truck/pedestal** (máy dời chỗ) **với zoom** (đổi ống kính). Ghi "static" khi máy đứng yên. Ống kính: wide-angle, telephoto, shallow/deep DOF, rack focus.
5. **Nhiều shot trong một lần tạo**: Google có mẫu prompt theo mốc giờ `[00:00-00:02] … [00:02-00:04] …` (Cloud blog). Video ngắn thì mỗi prompt tập trung một khoảnh khắc; chuỗi nhiều sự việc thì tách clip (best practices).
6. **Ảnh tham chiếu (ingredients)**:
   - Dùng để giữ nhân vật/đồ/nơi chốn nhất quán. Prompt phải nói rõ **mỗi ảnh dùng làm gì** (Flow Help).
   - Vertex Veo 3.1 nhận tối đa **3 ảnh chủ thể** và chỉ trả video 8 s. Flow/Omni trong Studio_tool cho tối đa 10 ảnh.
7. **Ảnh chủ thể và đạo cụ chụp trên nền trơn hoặc đã tách nền.** Ảnh bối cảnh và phong cách không chứa người thừa (Flow Help: "Make sure location and style references don't contain extra subjects").
8. **Các ảnh tham chiếu cùng một kiểu nhìn** (ánh sáng, độ chân thực) để model trộn tốt (Flow Help).
9. **Chữ không mâu thuẫn ảnh**: "Your text prompt should complement, not contradict, your visual inputs". Prompt phải nhắc tới từng ảnh đã cấp.
10. **Khung đầu / khung cuối**: prompt tả **chuyển động/chuyển cảnh giữa hai khung**, không tả lại hình (Flow Help, Cloud blog). Có ảnh nguồn thì chỉ prompt chuyển động và gọi người là "the woman"/"the subject" (best practices).
11. **Nhất quán nhân vật**:
    - Mỗi người có tên, giọng và bộ đặc điểm cố định.
    - **Dán nguyên mô tả không đổi vào mọi prompt**, chỉ đổi hành động/bối cảnh.
    - Dùng cùng seed (best practices).
12. **Ghi người nói rõ ràng**: gắn người nói bằng đặc điểm dễ phân biệt ("The woman wearing pink says: …"). Người mô tả giống nhau dễ bị lẫn lời (Replicate).
13. **Định dạng thoại**:
    - Google best practices: **dùng dấu hai chấm, không ngoặc kép**, để model không vẽ chữ lên hình ("A man says: …").
    - Cloud blog thì dùng ngoặc kép. Nên **ưu tiên dấu hai chấm** khi đã thấy lỗi phụ đề.
    - Thêm "(no subtitles)" nếu cần (Replicate).
14. **Độ dài thoại**: khoảng 8 s lời cho một clip 8 s. Quá nhiều chữ thì nói nhanh, quá ít thì im lặng gượng hoặc lời vô nghĩa (Replicate). Suy ra: khoảng 2,5–3 từ/s, khớp số đo PAM 2,75–3,18 từ/s.
15. **Âm thanh**: viết bằng câu riêng (Vertex). Dùng nhãn `SFX:` và `Ambient noise:` (Cloud blog). Ghi rõ không khí mong muốn để tránh tiếng khán giả ảo (Replicate).
16. **Loại trừ**: tả cái muốn có thay vì "no …" ("a desolate landscape with no buildings" thay "no man-made structures"). Danh sách loại trừ ghi dạng liệt kê ("wall, frame"), không ghi "don't show" (Vertex).
17. **Chi tiết cụ thể** (nghề, chất liệu, màu) để tránh kết quả chung chung. Ảnh nguồn sắc nét, bố cục tốt (Vertex).
18. **Hướng màn hình** (nguồn phụ): chọn trục hành động trước, mọi máy ở một phía, ghi **frame-left/frame-right và hướng ánh nhìn cho từng người ở mỗi shot**. Kiểm hướng mặt trong ảnh tham chiếu vì ảnh có thể "mang" hướng đó vào cảnh.
19. **Độ dài prompt**: Google không đặt giới hạn ("long and short"). Nguồn phụ gợi ý 100–150 từ cho một clip 8 s.
    - Số đo PAM cho thấy rút từ 12–19k xuống ≤5k ký tự **không** giảm lỗi nặng, nhưng hết mã hiện thành chữ và hết lặp câu.
    - Nên giữ ≤5k ký tự cho 15 s.
20. **Tỉ lệ khung**: Veo chỉ có 16:9 và 9:16. Thời lượng gốc là 4/6/8 s (Veo 3.1) hoặc 4/6/8/10/15 s (Omni). Viết timeline **đúng bằng** mốc sẽ render.

---

## 5. Tổng hợp: luật prompt kiểm được bằng máy

### 5.1 Prompt ảnh tham chiếu: GIỮ
| # | Luật (kiểm được) | Vì sao |
|---|---|---|
| R1 | Nhân vật: bảng 5 khung cố định (toàn thân trước, mặt, nghiêng 90°, sau lưng, chi tiết), nền xám trơn, ánh sáng 5600K giống nhau, tay trống, đứng thẳng. Kiểm: có đủ 5 từ khoá khung | Flow cần nền trơn; tay trống tránh dính đạo cụ; ảnh sau lưng giúp các cut quay lưng |
| R2 | Một mã = một bộ trang phục = một thời điểm. Ghi tóc + giày dép + màu hex. Kiểm: có "hair", có giày hoặc "barefoot", có ≥3 mã hex | Lỗi 19 (mặc đồ người khác, dính tóc) |
| R3 | Biến thể (`@look` / `-n`) là prompt **sửa** ảnh gốc ("Keep exactly … change only …") và đính ảnh gốc khi tạo | Giữ khuôn mặt (IDEA 38) |
| R4 | Bối cảnh có **mặt bằng cố định**: mỗi mốc ghi "<vật>: <tường/hướng>". Có 2 góc nhìn A/B, mỗi góc ghi vị trí máy + hướng nhìn + thứ tự trái → phải + "Not in this panel". Kiểm: mỗi mốc xuất hiện đúng 1 lần trong mặt bằng | Làm mốc cho trái/phải và trục 180° ở prompt video |
| R5 | Bối cảnh không có người, không có chữ (trừ chữ thật của biển hiệu, ghi nguyên văn chữ IN HOA), không lật gương, có chỗ trống ở nơi người sẽ đứng | Flow Help: ảnh nơi chốn không chứa người thừa; lỗi 7 |
| R6 | Bối cảnh chia theo **trạng thái ánh sáng** (ngày/đêm) bằng mã biến thể riêng khi cảnh có cả hai | Lỗi 6 (đêm thành ngày): ảnh tham chiếu ngày kéo cảnh đêm sáng lên |
| R7 | Đạo cụ chỉ làm ảnh khi xuất hiện từ 2 cảnh trở lên hoặc phải đọc được chữ/dấu trên đó. Ảnh đạo cụ: nền trơn, không tay, không vật so kích thước, ghi trạng thái (mới/vỡ/dính bẩn) bằng biến thể | Giảm số ảnh/segment (giới hạn 10); lỗi 14 |
| R8 | Ảnh tham chiếu đều 16:9 và cùng kiểu chân thực; prompt có danh sách loại trừ dạng liệt kê (illustration, CGI, text, watermark, second person) | Flow Help (cùng kiểu nhìn); Vertex (loại trừ dạng liệt kê) |

### 5.2 Prompt video (15 s): GIỮ
| # | Luật (kiểm được) | Vì sao |
|---|---|---|
| V1 | **Tổng timeline = đúng mốc render** (4/6/8/10/15 với Omni). Segment không tròn mốc thì kéo dài hoặc thêm khung giữ cuối. Gate: tổng giây = `VeoModels.seconds(...)` | Lỗi 2 và 10; Studio_tool làm tròn lên |
| V2 | **Thứ tự cột Reference IDs = thứ tự REFERENCE BINDING = thứ tự ảnh gửi lên**; không có hai mã cùng một file ảnh. Gate trong Studio_tool: cảnh báo khi mã băm trùng | Flow không biết tên mã (upload_*.jpg); gộp ảnh trùng làm lệch thứ tự |
| V3 | Mỗi ảnh có một câu vai trò: "image N is <tên>, <tuổi, tóc, trang phục>; take face/hair/clothes; show once" / "location only, take no people" / "prop" | Flow Help: nói rõ dùng ảnh thế nào; IDEA 38 làm tốt |
| V4 | Số ảnh ≤ giới hạn model (Omni 10). Tối đa **3 người/segment** và **2 mặt/cut trung-cận** | Lỗi 1: segment ≥3 người hỏng ~42%, 1–2 người ~6% |
| V5 | Mỗi shot có đủ: `[a-b s]` + cỡ cảnh + vị trí máy gắn **mốc cố định trong mặt bằng** (vd "from the glass door at the south-east, looking north-west") + bố cục | Lỗi 11 và 18; Vertex: gọi tên cỡ cảnh |
| V6 | Cut có từ 2 người: **mỗi người** có frame-left/centre/right + hướng mặt (facing camera / profile facing frame-right / back to camera). Hai người không cùng "centre" | Lỗi 11–12; luật hướng màn hình |
| V7 | **Giữ trục 180°**: qua các cut cùng cảnh và chỗ nối 2 segment, người A luôn ở một phía. Muốn đổi phía phải có shot máy đi qua trục ghi rõ ("arc", "camera crosses to …") | Lỗi 11 |
| V8 | **Cận cảnh có mốc nền**: dòng vị trí máy ghi vật/tường phía sau và thẻ giờ ("close-up, night, dark window behind her") | Lỗi 6 và 18 |
| V9 | **Mỗi cut một hành động chính**, mỗi tay một việc. Cut dưới 3 s không có di chuyển chỗ đứng. Không shot nào dưới 2 s | Lỗi 2 và 17; IDEA 38 có shot 2 s |
| V10 | **Thoại**: `<Tên + đặc điểm>, <giọng>, says: <câu>`, dùng dấu hai chấm, không ngoặc kép. Mỗi cut tối đa 1 câu. Câu nằm trong cut ≥ (số từ/2,75 + 0,8 s). Không đặt ở cut cuối dưới 2,5 s | Google best practices (tránh phụ đề); số đo PAM; lỗi 8–9 |
| V11 | **Shot câm** ghi rõ "no one speaks", có một diễn xuất cụ thể (ánh mắt, hơi thở, tay) và âm thanh `SFX:` / `Ambient noise:` | Tránh thoại bịa (lỗi 10); Cloud blog |
| V12 | **Chuyển cảnh** ghi rõ "hard cut" hoặc "match cut on <vật/động tác>". Khung giữ cuối: "hold to the end: no new cut, action, speech or camera move" | Lỗi 2 (đuôi bịa) |
| V13 | Mỗi cut trung/rộng của cảnh đêm/chạng vạng có thẻ giờ, kể cả cảnh CONTINUOUS (kế thừa từ cảnh trước) | Lỗi 6 |
| V14 | **Chữ trên hình** chỉ khi kịch bản có: ghi nguyên văn IN HOA + vị trí + kiểu. Không gắn mã @ cho ảnh/màn hình; tả người trong ảnh bằng chữ ("a photo of a woman with black shoulder-length hair") | Lỗi 7–8 |
| V15 | Người chỉ nghe tiếng thì không có ảnh trong segment. Người ngoài khung thì không ai nhìn/chỉ về phía họ | Lỗi 4–5 |
| V16 | Đồ đang cầm thì không kèm chỗ đặt. Mỗi đồ ở đúng một chỗ trong "Opening state". Đổi trạng thái (trao/mở/vỡ) thì ghi trạng thái mới | Lỗi 13 và 15 |
| V17 | Audio một câu cố định: không nhạc, không lời dẫn, "no subtitles". Loại trừ viết dạng tả điều muốn có | Vertex, Replicate |
| V18 | Prompt ≤ 5.000 ký tự; có "Opening state" + câu nối "goes straight on from previous clip, which ends on …" | Số đo PAM; IDEA 38 |
| V19 | Gate ngữ pháp/chính tả trước khi giao: chữ lặp ("high high"), thiếu dấu cách sau dấu chấm, "to the X to the X", "at behind", câu rỗng ("no —") | Lỗi 22; IDEA 38 |

### 5.3 Nên BỎ (rủi ro)
- Từ vị trí mơ hồ: "there", "nearby", "beside her", "in the centre" cho hai người, "at X's eye line" mà không có mốc tường/vật.
- Đổi phía nhân vật giữa hai cut hoặc hai segment liền nhau mà không có shot máy đi qua trục.
- Nhiều hơn 1 hành động lớn trong một cut; shot 2 s có cả hành động lẫn diễn xuất; montage "days pass" nhét vào một clip 15 s.
- Cận cảnh không có mốc nền và không có thẻ giờ.
- Timeline ngắn hơn thời lượng render (11–14 s trên 15 s), hoặc dài hơn (clip 17–30 s kiểu Seedance đưa sang Omni).
- Hai mã trỏ cùng một ảnh; mã gốc không số (`CHAR-X`) cùng tồn tại với file `CHAR-X-2.png`; ảnh .bmp; ảnh nằm trong thư mục con.
- Gắn @Image cho người xuất hiện trong ảnh/poster/màn hình.
- Thoại trong ngoặc kép (rủi ro phụ đề) và nhiều câu trong một cut ngắn.
- Ghi "no …" rải rác; nên dùng một câu tả điều muốn có + danh sách loại trừ.
- Bối cảnh có người, có chữ, hoặc sáng ngày cho cảnh đêm.
- Hơn 3 người trong segment, hơn 2 mặt trong cut trung/cận, hơn 10 ảnh trong clip.
- Dùng `veo_3_lite` (3 ảnh, 8 s) cho segment Omni 15 s.
