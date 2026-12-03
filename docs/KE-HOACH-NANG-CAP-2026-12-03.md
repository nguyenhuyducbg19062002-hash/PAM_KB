# Kế hoạch nâng cấp Script Studio 2: "prompt đúng" → "phim đúng" (03/12/2026)

- **Nhánh git:** `nang-cap`. Chưa cài vào app; duyệt xong mới gộp vào `main` và cài.
- **Nguồn:** góp ý theo góc nhìn đạo diễn và nhà sản xuất sau 4 bộ test:
  - KB Test (36 video);
  - KB test2 (32 video);
  - KB Tes 3 (50 video);
  - IDEA01 (kịch bản nhập 15 tập).

## Giai đoạn 1: làm trên nhánh này (lợi nhất cho tiền và chất lượng)

| # | Việc | Vì sao | Trạng thái |
|---|---|---|---|
| N1 | **Ép thời lượng 4/6/8/10/15 s cho cả kịch bản nhập.** Kèm bảng **"khung giữ cuối"** cho khâu dựng: số giây đứng hình cuối mỗi đoạn, để cắt | KB Tes 3: phần đuôi 1–4 s do tool render làm tròn là nguồn chính của phân thân và ảnh đè ảnh. Kịch bản nhập (bộ giá trị nhất) vẫn đang bị | xem mục Kết quả |
| N2 | **Chữ trên màn hình điện thoại / app / tiêu đề thời gian ghép khi dựng**, không để model vẽ. Prompt chỉ cho thấy màn hình sáng, mờ, không đọc được; chữ đưa vào bảng **"chữ màn hình"** (đoạn nào, chữ gì) | Model không viết chữ đúng ("UMLAROE", "MOPEREDY"). IDEA01 có hơn 20 màn hình, số tiền $42,000 → $30,000 là cốt truyện | xem mục Kết quả |
| N3 | **Câu hỏi tạo hình rõ ràng cho mỗi dự án:** "Giữ đúng tạo hình kịch bản" hay "Áp luật thị trường" | Luật "Thị trường Mỹ" đang chạy không nhất quán (KB Tes 3 đổi Hattie da đen → da trắng; IDEA01 giữ Grace gốc Phi). Người sản xuất không đoán được | xem mục Kết quả |

## Giai đoạn 2: làm sau khi duyệt giai đoạn 1

| # | Việc | Ghi chú |
|---|---|---|
| N4 | **Duyệt danh mục sản xuất trước khi render.** App xuất bảng nhân vật, trang phục theo cảnh, đạo cụ ra Excel và dừng chờ; bạn sửa rồi bấm Tiếp, app đọc lại | Kịch bản app tự viết hiện do máy lập danh mục, không ai xem; Excel của biên kịch có thể sai (ô bị Excel đổi thành ngày) |
| N5 | **Chạy lại từ một bước** (SPECS / STAGING / PLANS) mà không mất phần trước | Mỗi lần sửa quy trình hiện phải nhập lại dự án mới (IDEA01 mất khoảng $5,27) |
| N6 | **Pilot render 1 tập:** render tập 1, duyệt, rồi mới render cả bộ | Hiện mới có pilot ở bước viết plan |

## Giai đoạn 3: chất lượng tự động

| # | Việc | Ghi chú |
|---|---|---|
| N7 | **Soát video tự động** sau render: lấy khung hình, Claude nhìn, báo đoạn phân thân, tráo mặt, ảnh đè, video dài hơn kịch bản, chữ méo → danh sách đoạn cần render lại | Mỗi bộ hiện phải xem tay; 60–70% lỗi đã thấy phát hiện được bằng máy |
| N8 | **Rủi ro nội dung trước render:** trẻ em, cảnh sát, tai nạn, trại giam, người giống người nổi tiếng | Google từ chối ảnh / video (PROMINENT_PEOPLE) gây làm lại |
| N9 | **Luật lặp lỗi 2 lần thành gate:** một việc mỗi shot; cảnh đêm phải là đêm; không quay qua vai hai người ngồi cùng hàng; tối đa 3–4 người mỗi đoạn | Luật bằng lời bị bỏ qua (cốc cà phê chỉ hết khi thành gate) |
| N10 | **Cài đặt một lệnh** (build, chép jar và engine, kiểm khớp, khởi động lại) + xử lý `author-brief-test` đang lỗi sẵn | Cài tay dễ lệch phiên bản; test lỗi bị bỏ qua lâu che lỗi thật |

## Nguyên tắc

- Không sửa file phương pháp của sếp (RUN_PROMPT, QC_STANDARD). Sửa engine thì cập nhật `PATCH-DAO-DIEN.sha256` và chạy đủ test engine.
- Mỗi việc có test. Kịch bản cũ (TEARS, IDEA01) phải đọc ra y hệt, trừ đúng phần việc đó đổi.
- Thiết lập mới có giá trị mặc định giữ hành vi hiện tại, hoặc ghi rõ ở đây nếu đổi mặc định.

## Kết quả giai đoạn 1 (đã làm trên nhánh, chưa cài)

| # | Đã làm | File | Hành vi thay đổi |
|---|---|---|---|
| N1 | Ép thời lượng 4/6/8/10/15 s cho mọi dự án làm video: cả kịch bản nhập (SCRIPT), không chỉ chạy từ ý tưởng. Khi giao kèm **`Cho dựng/KHUNG-GIU-CUOI.csv`**: mỗi đoạn có tổng giây, giây nội dung, giây giữ cuối, và gợi ý cắt bớt (phần giữ quá 1 s tự nhiên) | `PipelineService.applySegmentLength`, `EditorSheets` | **Đổi so với quyết định trước** ("kịch bản có sẵn giữ mặc định 15 s"), cần bạn duyệt. Nội dung, thoại, beat không đổi; chỉ khung giữ cuối dài ra và được ghi để dựng cắt |
| N2 | Kịch bản nhập: tin nhắn, màn hình app, chữ thời gian **không đưa chữ vào prompt**. Video thấy "A new text message from Chloe lights up the phone screen; the screen stays soft and out of focus, no words or numbers readable". Chữ tiêu đề ("LATER", "Several months later") không có hình. Mọi chữ vào **`Cho dựng/CHU-MAN-HINH.csv`**: mã T-01…, đoạn, tập, cảnh, loại, người gửi, chữ | `KbSource.build(…, true)`, `KbImportService`, `EditorSheets` | Bắt buộc có khâu dựng ghép chữ. Thoại, cảnh, số câu y nguyên (có test). Hàm ráp cũ giữ nguyên cho test cũ |
| N3 | Ô chọn **"🎭 Tạo hình: theo luật thị trường / theo kịch bản"** trên thanh dự án. "Theo kịch bản" thì quy chuẩn thị trường (Mỹ, Anh, châu Âu…) không nạp vào bước nào: viết, cầu nối, nhập, Omni, kiểm tạo hình | `Project.casting` + `Project.rules()`, mọi chỗ đọc quy chuẩn, `ApiController`, `ProjectView.vue` | Mặc định "theo luật thị trường" = **như cũ**. Danh sách quy chuẩn đã tick không bị xóa |

- **Test:** app 87/87, trong đó có:
  - `NangCapTest`: 3 test (tạo hình, bảng khung giữ cuối, bảng chữ màn hình, không có dữ liệu thì không ghi file);
  - `KbSourceTest`: thêm 1 test N2 (không chữ nào cho model vẽ; thoại, cảnh, số câu y nguyên; chữ vào `screenText` với cảnh + beat).
- **Giao diện:** build được.
- **Chưa làm:** chạy thật một bộ qua app (vì chưa cài). Khi duyệt, nên chạy lại IDEA01 thành dự án mới để kiểm cả 3 việc cùng lúc.

### Điều cần biết trước khi gộp

- **N1:** khung giữ cuối có thể tới 4–5 s ở đoạn ngắn nội dung. Nếu không cắt khi dựng, phim sẽ chậm.
- **N2:**
  - Đoạn có màn hình là đoạn dựng phải ghép chữ. File CSV ghi đoạn theo beat của cảnh; beat đếm theo đoạn văn của kịch bản đã ráp, nên có thể lệch một đoạn liền kề. Khi lệch, bảng ghi mọi đoạn của cảnh đó.
  - Kịch bản **app tự viết** chưa có N2: chữ màn hình nằm lẫn trong câu hành động, chưa tách được bằng code. Để giai đoạn 2, làm cùng N4 (danh mục sản xuất).
