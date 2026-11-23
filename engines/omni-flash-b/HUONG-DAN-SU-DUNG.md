# Hướng dẫn sử dụng (người mới, đã có tài khoản Claude)

Bạn không cần biết lập trình. Bạn **nói tiếng Việt với Claude Code**; Claude chạy lệnh, viết file và báo kết quả. Việc của bạn: đưa 2 file vào, trả lời khi Claude hỏi, duyệt các quyết định thiết kế, tạo ảnh reference bên ngoài.

## Pipeline làm gì
Nhận **một kịch bản đã hoàn chỉnh + một danh sách nhân vật** → cho ra, trong thư mục riêng của kịch bản (`output/<tên kịch bản>/`), **đúng 6 file**:

| File | Dùng để |
| --- | --- |
| `FINAL_VIDEO_PROMPTS.txt` | mỗi **dòng** là một prompt video Omni Flash (dòng k = segment k, tối đa 10 giây/segment ở gói 10s, 15 giây/segment ở gói 15s); ảnh được gọi bằng thẻ `@CHAR-…`, `@LOC-…`, `@PROP-…` |
| `all-video-prompts.xlsx` | cùng các prompt đó dạng bảng: STT segment, nội dung prompt, Reference IDs (đúng các ảnh cần gắn cho segment đó, gọi bằng đúng ID, kể cả ảnh outfit nếu có) |
| `reference-id-list.txt` | danh sách ID ảnh reference cần tạo |
| `reference-prompts.txt` | mỗi dòng một prompt tạo ảnh reference (nhân vật, bối cảnh 2×2, đạo cụ) |
| `reference-prompts.xlsx` | như trên, dạng bảng |
| `voice-overlay.xlsx` | lời thoại phải làm ngoài hình (độc thoại nội tâm, giọng qua điện thoại/TV…): ID segment + nội dung. Mỗi dòng bắt đầu bằng tag cảm xúc/giọng đọc cho ElevenLabs Eleven v3/v4, VD `[cold, whispering] You're my assistant.` |

Pipeline **không** tạo ảnh, không tạo video, không gọi mạng. Bạn tự tạo ảnh và tự chạy prompt trên Omni Flash / Google Flow. Chất lượng diễn xuất/chữ sau khi render chưa được pipeline kiểm chứng.

---

## Phần A. Chuẩn bị một lần

### A1. Tài khoản và Claude Code
1. Đăng nhập tài khoản Claude. Claude Code cần gói có hỗ trợ (ví dụ Pro/Max/Team) hoặc API; nếu không thấy mục Code, kiểm tra gói của bạn trên trang tài khoản.
2. Cài Claude Code theo https://docs.claude.com/en/docs/claude-code (ứng dụng máy tính tab Code, hoặc bản dòng lệnh `claude`).

### A2. Giải nén và mở đúng thư mục
Chọn một trong hai gói: `Omni-Flash-Pipeline-10s-<ngày>.zip` (segment tối đa 10 giây) hoặc `Omni-Flash-Pipeline-15s-<ngày>.zip` (segment tối đa 15 giây, cần Omni 1.2 Flash; `all-video-prompts.xlsx` có thêm cột "Thời lượng (giây)"). Giải nén vào đường dẫn ngắn (ví dụ `D:\Omni`), mở Claude Code và **chọn thư mục `Omni-Flash-Pipeline-10s` hoặc `Omni-Flash-Pipeline-15s`** (thư mục có `CLAUDE.md`). Phải mở đúng thư mục này thì Claude mới tự đọc `CLAUDE.md`.

### A3. Cài môi trường và chạy thử
Gõ cho Claude: **"Cài môi trường theo CLAUDE.md"**. Claude hỏi ý bạn rồi cài Node.js, Python, `openpyxl`; sau đó tự chạy `node run-pipeline.mjs --selftest` (khoảng 25 giây). Phải thấy **`SELFTEST PASSED`**: đó là bằng chứng gói chạy được trên máy này. Nếu Claude báo không thấy `node` sau khi cài, đóng và mở lại Claude Code (Windows cần làm tươi PATH).
(Muốn tự cài: `HUONG-DAN-CAI-DAT.md`.)

---

## Phần B. Chạy một kịch bản

### B1. Hai file đầu vào
Bạn chỉ cần có **một file kịch bản** và **một file danh sách nhân vật** (`.txt` hoặc `.md`). **Không cần đặt tên đặc biệt**: Claude đọc nội dung để biết file nào là file nào (nếu không chắc nó sẽ hỏi bạn). Word/PDF chưa đọc trực tiếp: lưu/xuất ra `.txt` hoặc `.md` trước.
- Kịch bản: tiêu đề tập, cảnh (slugline `INT./EXT. … — GIỜ`), hành động, lời thoại `TÊN: câu` (hoặc `**TÊN:** câu`, `**TÊN (ghi chú):** câu`). Nhiều kiểu trình bày được hiểu; danh sách đầy đủ: `production-template/tools/INPUT-FORMAT.md`.
- Danh sách nhân vật: mỗi nhân vật một khối (tên, tuổi, ngoại hình…). Danh sách bằng tiếng Việt vẫn được.
- Kịch bản **không phải tiếng Anh**: Claude sẽ dịch sang tiếng Anh trước khi chạy (bản gốc được giữ nguyên) và liệt kê những gì đã đổi. Nếu bạn muốn giữ nguyên ngôn ngữ gốc, nói rõ.

### B2. Chạy
1. Bỏ 2 file vào thư mục **`inbox/`** (hoặc đính kèm/chỉ đường dẫn cho Claude, nó tự chép vào).
2. Nói: **"Chạy pipeline"**.
3. Claude làm toàn bộ và chỉ hỏi bạn khi thật sự cần quyết định (ví dụ: không chắc file nào là kịch bản; một nhân vật quan trọng có trong kịch bản mà thiếu trong danh sách nhân vật). Các bước nó tự làm: nhận file → (dịch nếu cần) → đọc → phân loại vai phụ → viết mô tả nhân vật/địa điểm/đạo cụ → viết kế hoạch quay từng segment → kiểm 25 gate → xuất 6 file.
4. Xong, Claude báo đường dẫn `output/<tên kịch bản>/` và **các quyết định cần bạn duyệt** (ngoại hình, trang phục, địa điểm mà kịch bản không nêu — Claude phải tự thiết kế; cảnh mâu thuẫn; chỗ ghép địa điểm; **vị trí nhân vật ở đầu mỗi cảnh mà kịch bản không nêu — Claude tự chọn một cách bố trí hợp lý rồi khóa lại để các shot sau không bị lệch**). Báo cáo đầy đủ: `production-<tên>/REPORT.md` (mục "Vị trí nhân vật" liệt kê các bố trí do Claude chọn; muốn đổi thì sửa `production-<tên>/source/scene-staging.json` hoặc nhờ Claude sửa rồi chạy lại).

**Mất bao lâu?** Phim ngắn (vài cảnh) vài phút; phim dài (hàng trăm segment) có thể rất lâu và tốn nhiều lượt dùng Claude, vì Claude phải viết kế hoạch quay cho từng segment (phim 498 segment từng chia cho 13 agent chạy song song). Nên chạy thử một đoạn ngắn trước.

### B3. Sau khi có 6 file (việc của bạn)
1. Tạo ảnh reference bằng công cụ ảnh bạn dùng, theo `reference-prompts.txt/xlsx` (mỗi dòng một ảnh; bối cảnh là một tấm 2×2). Đặt tên ảnh theo ID trong `reference-id-list.txt` (ví dụ `CHAR-CLARA.png`).
2. Với mỗi dòng của `FINAL_VIDEO_PROMPTS.txt`: gắn đúng các ảnh mà thẻ trong prompt nhắc tới (`@CHAR-…`, `@LOC-…`, `@PROP-…`; mỗi prompt có khối REFERENCE BINDING liệt kê chúng, và cột **Reference IDs** của `all-video-prompts.xlsx` ghi sẵn danh sách ảnh cần gắn), dán prompt, generate. Nếu phim có nhân vật đổi trang phục (outfit): ảnh gốc và ảnh outfit là hai ID riêng. Segment dùng ảnh outfit gọi đúng ID đó trong prompt (`@CHAR-OLIVIA-DRESS`, không phải `@CHAR-OLIVIA`) và cột **Reference IDs** ghi cùng ID; `production-<tên>/REPORT.md` có mục **"Segment dùng ảnh outfit"** liệt kê các segment đó.
3. Lời thoại trong `voice-overlay.xlsx` tạo giọng riêng (ElevenLabs Eleven v4 hoặc v3; dán nguyên dòng kể cả phần `[tag]` ở đầu, chọn giọng đọc được kiểu đó, nghe thử vài bản) rồi ghép vào video. Luật tag: `tools/VOICE-TAGS.md` trong `production-template/`.

---

## Mẹo làm việc với Claude Code
- **Cho phép lệnh:** Claude xin quyền khi chạy lệnh hoặc ghi file. Đọc nhanh rồi cho phép; chỉ làm trong thư mục này.
- **Mỗi kịch bản một thư mục:** `production-<tên>/` (làm việc), `input-<tên>/` (2 file đã nạp, kèm bản gốc), `output/<tên>/` (6 file). Chạy kịch bản mới không đè kịch bản cũ.
- **Đừng di chuyển** thư mục `production-<tên>` nơi khác: nó phải nằm cạnh thư mục `production/`.
- **Xem tiến độ:** nói "kiểm tra tiến độ các phim" (Claude chạy `node run-pipeline.mjs --status`). Trạng thái nằm trong file, không nằm trong trí nhớ của Claude.
- **Cửa sổ đầy / phải mở phiên mới:** đừng đóng đột ngột khi các agent đang chạy. Nói với cửa sổ cũ: *"Dừng giao việc mới; chờ các agent đang chạy xong; rồi ghi HANDOFF.md"*. Ở cửa sổ mới (mở đúng thư mục này): *"Đọc CLAUDE.md và HANDOFF.md rồi chạy tiếp pipeline"* — Claude tự kiểm file thật trên đĩa rồi làm phần còn thiếu.
- **Thấy "failed" khi Claude viết kế hoạch quay:** thường là gate từ chối một segment rồi Claude sửa lại (bình thường). Lỗi thật là `Cannot find module`, `ENOENT`, `openpyxl` — báo Claude hoặc dán lỗi cho Claude.
- **Gate từ chối:** đừng bảo Claude "bỏ qua gate".
