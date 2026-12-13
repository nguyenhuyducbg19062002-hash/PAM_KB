# Kế hoạch nâng cấp PAM Studio: 2 nhánh Seedance + độ phủ kịch bản + giao diện mới (bản 2, 13/12/2026)

Bản 2: đã chốt theo trả lời ngày 13/12/2026. Thay bản 1 cùng ngày.

## 0. Đã chốt

| # | Câu hỏi | Chốt |
|---|---|---|
| 1 | Thời lượng video | Là độ dài **mỗi prompt = 1 clip**. Mỗi nhánh có định dạng và thời lượng riêng: Omni 10–15 s, Seedance 888API tối đa 30 s, Seedance Happywan tối đa 45 s. |
| 2 | Trần ký tự | **Bỏ ở cả 2 nhánh Seedance**, gồm cả Happywan (gói gốc đang 12.000). |
| 3 | Cấu hình cũ 888API 10 ảnh / 2 cảnh / 6.500 ký tự | **Bỏ**, chỉ dùng cấu hình mới. |
| 4 | Phạm vi 3 yêu cầu của sếp | **Chỉ áp cho 2 nhánh Seedance.** Omni giữ nguyên. |
| 5 | Mới | Sửa lỗi **prompt thiếu nội dung so với kịch bản**. Với kịch bản có sẵn, prompt phải khớp hoàn toàn kịch bản. |
| 6 | Mới | **Làm lại giao diện** cho hiện đại, dễ dùng, có dùng skill thiết kế bên ngoài. |

## Phần A. Thêm 2 nhánh Seedance

### A1. Engine (1 engine, 2 route)

- `engines/seedance25/` chép nguyên gói Seedance25-Pipeline v4.
  - Gói này đã có route 888api-30img: 30 s, 30 ảnh, không trần ký tự, 4 cảnh/clip, nối qua tập.
- Thêm route **happywan-45s** vào `config/routes.json`: 45 s, 50 ảnh, thoại tối đa 36 s, 4 cảnh/clip, nối qua tập, `prompt_chars: null`.
  - Code của v4 đã nhận `null`, nên không phải sửa code.
- **Xóa route 888api-manual-ui và 888api-api-tool** (cấu hình 10 ảnh cũ) khỏi bản trong app, vì đã chốt bỏ.
- Ghi các sửa đổi engine vào `PATCH-DAO-DIEN.sha256` và `engine-tong-hop.patch` (luật R-DEV-9).
- Cài đặt có thêm dấu ✅ kiểm Node + Python có openpyxl và Pillow.

### A2. Chọn nhánh và thời lượng

- `Project.java` thêm 2 trường:
  - `videoEngine`: OMNI | SEEDANCE_888 | SEEDANCE_HAPPYWAN. Dự án cũ giữ OMNI.
  - `clipSeconds`: thời lượng tối đa của một clip.
- Khoảng thời lượng theo nhánh:

| Nhánh | Thời lượng chọn được | Ảnh tham chiếu / clip | Gom cảnh |
|---|---|---|---|
| Omni Nhánh B | 10–15 s (đang có) | như hiện tại | 1 cảnh |
| Seedance 888API | 20 / 25 / **30** s | 30 | tối đa 4 cảnh, nối qua tập |
| Seedance Happywan | 30 / 35 / 40 / **45** s | 50 | tối đa 4 cảnh, nối qua tập |

- Chọn được ở cả 2 chế độ 🚀 Trọn gói (KB all) và 📄 Kịch bản có sẵn.
- Phim đã tạo thì 2 ô này bị khóa. Muốn đổi thì bấm "Chạy lại từ đầu".
- Chọn thời lượng thấp hơn trần: app ghi vào `film.json` sau bước production_preset. Ở GĐ0 phải kiểm engine có chạy đúng với mức thấp hơn trần không. Nếu không, chỉ cho chọn đúng mức trần.

### A3. Chuyển định dạng kịch bản (code, không tốn token)

- App đang sinh kịch bản theo định dạng Omni. Seedance cần dạng khác:
  - tập: `# Episode N: Title`;
  - cảnh: `## Scene N` + dòng `**INT. PLACE — TIME**` in đậm;
  - thoại: `**NAME:** line`.
- Thêm `SeedanceScript.java` để đổi bằng code, giữ nguyên chữ của thoại.
- Kiểm bằng máy:
  - số câu thoại trước và sau khi đổi phải bằng nhau;
  - `overview` của Seedance phải ra exit 0.
- `characters.md` (dạng `### CHAR-ID — NAME`) cũng phải kiểm xem Seedance đọc có đủ không.

### A4. Bộ chạy SeedanceService

1. Tạo phim: `init` → `overview` → `production_preset --route <route>`.
2. Lặp `node src/cli.mjs run films/<slug>`:
   - **exit 10**: giao Claude viết đúng các file nêu trong PENDING.md theo brief. Các cảnh chạy song song (dùng lại parallelWorkers và cách chạy pilot).
   - **exit 11**: giao Claude sửa đúng file bị nêu, tối đa 2 lần mỗi file; quá số đó thì segment thành HELD.
   - **exit 0**: xuất 2 Excel.
   - **exit 1**: dừng và báo lỗi.
3. Dùng lại các phần đang có:
   - quy chuẩn nội dung;
   - khóa thoại;
   - sổ chi phí;
   - tạm dừng khi chạm hạn mức 5 giờ;
   - phát hiện lặp lại.
4. **Quyết định mở nhóm C/D**: hỏi người dùng giống luồng EXIT 2 của Omni. Chế độ tự động không tự chọn thay chủ dự án.
5. **Giao file**:
   - 2 Excel (reference-prompts, video-prompts);
   - FINAL_VIDEO_PROMPTS.txt;
   - thư mục ảnh refs theo từng clip;
   - **báo cáo độ phủ kịch bản** (phần B).

### A5. Tab ④ cho Seedance

- Bảng render đọc video-prompts.xlsx: Clip ID có dạng `SEG+SEG`, ghi chú mốc HARD CUT ở clip nối tập.
- Kiểm ảnh theo `references/<ID>.png`.
- Thêm hoặc thay ảnh → bấm Chạy lại; chỉ dùng `--accept-assets` theo tên segment.
- Phát hành theo tập: clip nối tập thì ghi mốc cắt.
- Dự báo chi phí: hệ số chưa có, sẽ đo ở phim chạy thử đầu tiên.

## Phần B. Sửa lỗi prompt thiếu nội dung kịch bản (cả 3 nhánh)

### B1. Phải tìm nguyên nhân trước khi sửa

Hiện chưa có bằng chứng lỗi nằm ở tool hay ở prompt. Có 4 chỗ có thể làm rơi nội dung:

| Chỗ | Cách rơi nội dung | Áp cho |
|---|---|---|
| ① Dịch KB Việt → Anh (KbImportService) | Claude dịch phần hành động / ghi chú diễn xuất có thể **tóm tắt** thay vì dịch đủ | KB có sẵn |
| ② Bộ đọc kịch bản của engine | dòng không đúng định dạng bị bỏ qua hoặc đọc sai (readerReport.skipped) | cả 3 nhánh |
| ③ Claude viết plan/shots | gộp hoặc bỏ beat hành động nhỏ, cảm xúc, đạo cụ để vừa thời lượng | cả 3 nhánh |
| ④ Dựng prompt (compiler, prompt gọn omni-prompt/4, trần ký tự cũ 6.500) | cắt bớt chữ khi prompt dài | Omni; Seedance trước khi bỏ trần |

Đo 3 phim gần nhất ở từng chỗ ①→④ để biết nội dung rơi ở đâu.

- Đang có 2 phim trong Thùng rác ổ D ("KB Hà. Tập 6", "Phim 1. KB Hà 8") đủ để làm mẫu đo.
- Cần thêm 1 cặp *prompt + đoạn kịch bản gốc* mà bạn đã đưa ChatGPT so.

### B2. Cổng kiểm độ phủ (bắt buộc trước khi giao)

- **Lập danh sách beat** bằng code từ kịch bản gốc: thoại, hành động, cảm xúc/diễn xuất, đạo cụ, chữ trên màn hình, chuyển cảnh. Mỗi beat có mã, dạng `EP01-S3-B07`.
- **Thoại**: kiểm bằng máy, phải đúng từng chữ và nằm trong đúng 1 prompt, theo đúng thứ tự (mở rộng DialogueLock từ "bản sao kịch bản" sang chính các prompt giao đi).
- **Hành động / cảm xúc / đạo cụ**: một lượt Claude chấm theo từng clip, trả về JSON:
  - beat nào được thể hiện, beat nào thiếu, beat nào sai;
  - prompt có thêm thứ mà kịch bản không có không.
  - Model rẻ (Sonnet), chỉ đọc đoạn kịch bản của clip đó và prompt của clip đó.
- **Sửa tự động**: clip thiếu hoặc sai thì giao lại Claude sửa đúng plan/shots của segment đó (không sửa kịch bản), tối đa 2 vòng. Còn thiếu thì đánh dấu đỏ để người xem.
- **Chế độ 📄 Kịch bản có sẵn = nghiêm**: không được thiếu beat nào. Beat hành động không đưa vào hình được (vd. suy nghĩ trong đầu) phải ghi rõ lý do trong báo cáo, không được bỏ im lặng.
- **Báo cáo** `DO-PHU-KICH-BAN.md` + cột "Độ phủ" trong Excel:
  - mỗi clip được bao nhiêu % beat;
  - thiếu những beat nào, kèm nguyên văn.
- Nếu B1 cho thấy rơi ở ① (dịch tóm tắt): thêm kiểm "dịch đủ ý" theo từng dòng (số dòng nguồn = số dòng dịch, có so độ dài) và dịch lại dòng bị rút gọn.
- Engine của sếp **không sửa**: cổng này nằm trong app, chạy sau khi engine xong và trước bước giao. Nếu nguyên nhân là ② hoặc ④ trong engine thì ghi thành bản vá có ghi lại, theo cùng quy trình patch đang dùng.

## Phần C. Làm lại giao diện

### C1. Hướng thiết kế

- Giữ **Vue 3 + Vite**, không đổi backend và API.
- Bỏ phong cách Element Plus mặc định. Dựng **design system riêng**: màu, font, khoảng cách, bo góc; có giao diện sáng/tối.
- Bố cục mới:
  - **thanh bên trái**: danh sách dự án, tìm kiếm, trạng thái từng dự án;
  - **màn dự án dạng các bước (stepper)**: Ý tưởng/Kịch bản → Nhánh video → Chạy → Kiểm độ phủ → Ảnh & Render → Phát hành;
  - **thẻ chọn nhánh video** trực quan: 3 thẻ Omni / 888API / Happywan, mỗi thẻ ghi rõ thời lượng, số ảnh, cách gom cảnh, chi phí ước tính.
- Màn tiến độ:
  - thanh tiến trình theo bước;
  - log thu gọn;
  - nút Dừng / Tiếp tục cố định;
  - thông báo khi Claude cần hỏi.
- Bảng render và độ phủ: lọc, tô màu theo trạng thái, xem prompt cạnh đoạn kịch bản gốc (so 2 cột, tô chỗ thiếu).
- Toàn bộ chữ tiếng Việt, câu ngắn. Có trạng thái trống / đang tải / lỗi rõ ràng.

### C2. Skill thiết kế bên ngoài

- Dùng plugin **frontend-design** (marketplace chính thức của Anthropic, đã có trong danh mục plugin của máy) để dựng giao diện có thẩm mỹ, tránh kiểu "giao diện AI mặc định".
- Cài plugin cần bạn đồng ý.
- Trước khi code: dựng **bản mẫu tương tác (mockup)** 3–4 màn chính để bạn và sếp duyệt giao diện. Duyệt xong mới chuyển sang Vue.

### C3. Không làm hỏng chức năng

- Làm theo từng màn, giữ nguyên các API đang có.
- Cập nhật ảnh chụp và hướng dẫn PDF (`docs/huong-dan/shots.js`) sau khi xong.

## Thứ tự làm và thời gian

| GĐ | Việc | Xong khi | Ước lượng |
|---|---|---|---|
| 0 | Engine Seedance + route Happywan không trần, bỏ route cũ; kiểm Python/Pillow; kiểm chọn thời lượng < trần | production_preset cả 2 route in "prompt no cap" | 0,5 ngày |
| 1 | **Tìm nguyên nhân thiếu nội dung (B1)** trên 2–3 phim mẫu | có bảng: nội dung rơi ở ①/②/③/④ bao nhiêu | 1 ngày |
| 2 | Cổng độ phủ (B2) cho Omni (nhánh đang dùng) + báo cáo + vòng tự sửa | phim mẫu: thoại 100%, beat thiếu được sửa hoặc báo rõ | 2–3 ngày |
| 3 | Chuyển định dạng Seedance (A3) + test trên các KB mẫu | overview exit 0, thoại khớp 100% | 1–2 ngày |
| 4 | SeedanceService (A4) + cổng độ phủ cho Seedance | chạy thử 3–5 segment mỗi nhánh ra 2 Excel | 2–3 ngày |
| 5 | Mockup giao diện → duyệt → làm lại giao diện Vue (C) gồm chọn nhánh/thời lượng, tab ③ ④ cho Seedance | dự án cũ mở được, đủ chức năng như trước | 4–6 ngày |
| 6 | Chạy thật 1 KB ngắn qua 3 nhánh, render thử vài clip dài nhất (nhất là Happywan); cập nhật HUONG-DAN + PDF | bàn giao | 1–2 ngày |

Tổng khoảng **12–18 ngày làm việc**.

- GĐ1–2 làm trước, vì lỗi thiếu nội dung đang ảnh hưởng ngay tới nhánh Omni đang dùng.
- Mockup giao diện (đầu GĐ5) làm song song được từ sớm để bạn có thời gian duyệt.

## Rủi ro

- Prompt Seedance không trần (dài nhất khoảng 9.700 ký tự, có thể dài hơn ở Happywan 45 s) **chưa render thử**. Model có thể bỏ qua phần cuối của prompt rất dài. Đây cũng là một nguồn "thiếu nội dung", nên cổng độ phủ cần kiểm trên cả video render thật ở GĐ6.
- Ép "khớp hoàn toàn" có thể làm clip quá tải hành động trong 15/30/45 s. Khi đó báo để chia clip, không được bỏ beat.
- Chấm độ phủ bằng Claude tốn thêm token. Ước tính khoảng 1 lượt Sonnet nhỏ cho mỗi clip; con số thật đo ở GĐ2.
- Giao diện mới đụng tới mọi màn hình, nên phải làm từng màn và kiểm lại từng chức năng.

## Cần bạn gửi / đồng ý

1. 1–2 cặp **prompt + đoạn kịch bản gốc** mà ChatGPT báo không khớp (hoặc đồng ý cho mình dùng 2 phim KB Hà trong Thùng rác làm mẫu).
2. Đồng ý **cài plugin frontend-design** để làm giao diện.
3. Đồng ý **thứ tự ưu tiên**: sửa thiếu nội dung → Seedance → giao diện.
