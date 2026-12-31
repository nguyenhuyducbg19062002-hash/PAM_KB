# A7 · Trạng thái tích hợp và đề xuất H1, H2, H3

> **Đã được thay bằng `A7_INTEGRATION_REPORT_2026-12-17.md`** (P5 đã commit, A7 đã áp, kèm đính chính con số 65/65). H3 ở đây cũng đã cũ: bản có hiệu lực nằm trong phụ lục của `P5_ACCEPTANCE_REPORT_2026-12-17.md`.

Ngày 17/12/2026. Phương án A đã được Owner duyệt. **Chưa tích hợp vào Seedance, vì P5 chưa được nghiệm thu và chưa commit.**

## 1. Trạng thái P5

| Mục | Trạng thái |
|---|---|
| Repo | `D:\Seedance25-Pipeline`, nhánh `cut-rhythm-fix`, HEAD `f448fdcf` (P1–P4) |
| Thay đổi P5 | 8 file đang sửa dở, +167 / −43 dòng, chưa commit |
| Nội dung | Sửa tại nguồn 9 lỗi phát hiện khi nghiệm thu phim 45, và một lỗi đọc kịch bản |
| Nghiệm thu | Phiên P5 kết thúc bằng câu hỏi xin Owner duyệt commit. Không tìm thấy câu trả lời nào |
| Kiểm chứng đã có | 273 test đạt; biên dịch lại phim 45 trên bản sao. Chưa có ảnh hay video |

Theo điều kiện ở mục 2 của lệnh duyệt, tôi dừng tích hợp, không commit P5 và không trộn hai phạm vi. Mã băm diff P5 trước và sau phiên này đều là `acef459c…`.

## 2. Gói A7 đã sẵn sàng trong lab

**File:** `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\docs\a7_lab_20261217\thu_go_dna\A7-integration.patch`

- 13 file, +52 / −227 dòng. Phần mã giữ đúng bản đã kiểm chứng.
- Phần mới soạn là tài liệu: `README.md`, `CLAUDE.md`, `AGENTS.md` và `SKILL.md` ở cả `.claude` lẫn `.agents`.
- `git apply --check` trên cây P5 hiện tại: áp được, không xung đột.

### Chạy thử mục 4 trên bản sao của cây P5

| Kiểm tra | Kết quả |
|---|---|
| Bộ test | 270 đạt, 0 lỗi (trước khi vá: 273) |
| Prompt r045, dùng lại đầu ra Director đã có | **65/65 giống từng byte** |
| File xuất, `clips.json`, `PENDING.md` | Giống hoàn toàn (694 file xuất) |
| Khác biệt còn lại trong thư mục phim | Dấu thời gian, và dòng DNA biến mất khỏi 29 brief của Director |
| Trạng thái lỗi thời | Không có dấu mới. EP14-S2-A đã lỗi thời từ trước |
| Đường chạy mới, `film.json` không ghi DNA | Cây hiện tại chặn 8/8 phân đoạn. Cây đã vá cho qua và ra đủ 8 prompt |
| `GENRE: NONE` | Cây hiện tại dừng ở preset với lỗi `UNKNOWN GENRE`. Cây đã vá chạy tới bước khai báo ảnh tham chiếu, không lỗi |
| P5 còn nguyên | 51/51 dòng P5 thêm vào hai file trùng phạm vi vẫn còn; 6 file P5 còn lại không đổi byte nào |

**Đây là kết quả chạy thử.** Sau khi P5 được commit, phải chạy lại toàn bộ trên repo thật. Nếu P5 thay đổi trước khi commit, phải kiểm lại bản vá.

## 3. Bảo lưu

- Chưa chứng minh riêng tác dụng của sổ tay trung tính.
- Chưa chứng minh độ lặp lại và chất lượng video thật.
- A và B chưa có ưu thế rõ trên mẫu thử. Không tuyên bố A vượt trội về chất lượng hoặc chi phí.
- Cần theo dõi ở phim thật: nước mắt sớm; hiểu sai trạng thái, động cơ, và điều nhân vật biết.
- Bảo lưu A6 và A6.1 vẫn nguyên.

## 4. Đề xuất tối thiểu cho ba vấn đề trước A8

Chưa triển khai. Mỗi vấn đề là một commit riêng sau A7. Không thêm bước, agent hay lượt gọi AI.

### H1. Writer xuất thoại sai định dạng

- **Sửa ở đâu:** `tools/gate.py`, lệnh `runtime`. Lệnh này đã chạy sau mỗi lô viết và sau vòng sửa, và đã báo tiêu đề cảnh mà khâu video không đọc được.
- **Sửa gì:** báo thêm dòng thoại sai dạng, theo cùng một cách. Khoảng 5 dòng mã và một test.
- **Đã thử riêng biểu thức nhận dạng:** bắt đúng dòng 327 của P1; không báo nhầm dòng nào trong 25 kịch bản đã có.
- **Kịch bản P1:** chỉ cần sửa nếu dùng lại ở A8. Sửa tập 4 qua quy trình Writer, rồi người kiểm xác nhận và niêm phong lại.

### H2. Seedance nhận nhầm "BACK IN THE ATTIC"

- **Sửa ở đâu:** danh sách từ chỉ dẫn hình ảnh ở `src/intake.mjs:28`.
- **Sửa gì:** nhận cả "BACK IN" bên cạnh "BACK TO". Một chỗ, kèm một test.
- **Đã thử:** P2 nguyên bản đọc được; kết quả đọc của 25 kịch bản cũ không đổi.

### H3. Toàn vẹn bàn giao

**Bằng chứng trên phim thật.** Cả hai file bàn giao của r045 hiện khác bản đã niêm phong:
- `characters.md` khác mã băm đã duyệt. Chạy cổng kịch bản bây giờ thì cổng **đóng** vì lý do này.
- `final script.md` khác bản ghép từ các tập đã niêm phong, dù cả 14 tập vẫn đúng mã băm.

Seedance không có cách nào biết điều đó.

**Đề xuất:**

1. **Bên Writer:** lệnh `assemble` đã kiểm cổng khi ghép kịch bản. Khi cổng kịch bản mở, nó ghi thêm mã băm của `final script.md` và `characters.md` vào `.gate/handover.json`. Cổng đóng thì không ghi, và xóa bản ghi cũ.
2. **Bên Seedance:** lệnh `init` đã tính mã băm hai file lúc chép. Nó so với bản ghi đó; lệch thì dừng và nêu tên file.
3. Kịch bản không có bản ghi (phim cũ, hoặc không từ Writer): vẫn chạy, in một dòng "chưa đối chiếu được".

**Vì sao không hợp thức hóa được sai lệch:** chỉ `assemble` ghi mã băm. Nó luôn ghép lại kịch bản từ các tập, và cổng đóng nếu tập hay hồ sơ khác bản đã niêm phong. Seedance chỉ đọc, không ghi lại.

**Cần một file dữ liệu mới** vì bản niêm phong hiện có mã băm của từng tập, không có mã băm của kịch bản đã ghép. Để Seedance tự ghép lại thì phải chép logic của Writer sang repo thứ hai.

**Hệ quả Owner cần biết:** kịch bản chỉnh tay sau khi niêm phong, như r045, sẽ bị Seedance từ chối cho tới khi sửa đổi đi qua Writer và được niêm phong lại.

## 5. Thứ tự sau khi Owner quyết

1. Owner nghiệm thu và cho commit P5 (chỉ 8 file mã, sổ tay, test; không gồm thư mục phim).
2. Áp `A7-integration.patch`, chạy lại mục 4 trên repo thật, báo `git diff`. Chờ lệnh commit.
3. Sau A7: H2, H1, H3, mỗi việc một commit, khi có lệnh.

Phiên này không sửa mã trong repo nào, không commit, không push, không render.
