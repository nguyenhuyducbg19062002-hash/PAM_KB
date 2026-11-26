# Kế hoạch: nhập loại kịch bản có sẵn mới (Word + Excel danh mục)

> **Đã làm 26/11/2026** theo các phương án đề xuất: Q1 = (a) app dịch trước, thoại khóa; Q2 = (a) giữ là thoại trong cảnh;
> Q3 = (a) LOC-n + bảng đổi mã; Q4 = chạy thật tới hết bước nhập (cầu nối + bộ đọc Omni), chưa chạy Omni.
> Code: `KbSource` (đọc + ráp), `KbImportService` (dịch), `KbCodes` (ghim mã + bảng đổi mã), test `KbSourceTest`.

Mẫu: `D:\Download\CHỈNH SỬA LẦN 2 KB 25.11-…\CHỈNH SỬA LẦN 2 KB 25.11\`. Mẫu này là phim **TEARS CAN'T BUY BACK LOVE**, có 2 file:

| File | Nội dung |
|---|---|
| `TEARS_KICH_BAN_HOAN_CHINH_QC.docx` | Kịch bản 15 tập, 77 cảnh, khoảng 351 câu thoại. Thoại tiếng Anh, còn hành động, bối cảnh và ghi chú diễn xuất viết bằng tiếng Việt. Mỗi tập có khối "I. NHÂN VẬT VÀ BỐI CẢNH" gắn mã `@CHAR-…` / `@LOC-…`. |
| `TEARS_DANH_MUC_NHAN_VAT_TRANG_PHUC_DIA_DIEM.xlsx` | 5 sheet: 01 Nhân vật (17 mã cho 12 người) · 02 Trang phục (17 mã gốc + 5 mã đề xuất cho hồi tưởng) · 03 Địa điểm (22 mã gốc + 4 mã đề xuất) · 04 Vai phụ/giọng/quần chúng (7 nhóm, chưa có mã khóa) · 05 Phân bổ mã theo từng tập |

Hiện app chỉ nhận `.md/.txt`: 1 file gộp `===== IDEA / KỊCH BẢN / NHÂN VẬT =====` hoặc 1 thư mục. Loại kịch bản này khác ở 3 điểm:
1. **Định dạng Word/Excel.** Engine Omni không đọc trực tiếp được.
2. **Đã có mã nhân vật, trang phục và địa điểm do biên kịch khóa sẵn.** Ảnh tham chiếu sẽ được đặt tên theo các mã này.
3. **Bố cục trình bày khác hẳn chuẩn engine.** Dưới đây là chỗ lệch.

---

## A. Những gì mình đọc ra, so với cách engine Omni hiểu

| # | Trong file Word | Engine cần | Hậu quả nếu đưa thẳng vào |
|---|---|---|---|
| A1 | `TẬP 1 — CAUGHT IN MY OWN BED!` (Heading 1), có dòng `Thời lượng mục tiêu: 02:00` | `# EP01 — CAUGHT IN MY OWN BED! (TARGET 2:00)` | Không nhận ra tập: cả phim thành 1 tập |
| A2 | `CẢNH 1 — BẮT QUẢ TANG!` rồi tới dòng `00:00–00:18 \| Phòng ngủ master – Chiều muộn` | Slugline `INT. BENNETT MASTER BEDROOM — LATE AFTERNOON` | Không có cảnh/địa điểm. Tên địa điểm tiếng Việt cũng không khớp mã `@LOC-…` |
| A3 | Thoại 2 dòng: `MAYA (mắt mở lớn…, nhìn và nói với Marcus cùng lúc):` rồi xuống dòng `"MARCUS?! WHAT THE HELL?!"` | `**MAYA (ghi chú):** MARCUS?! WHAT THE HELL?!` | Có thể đọc được (engine có CUE_EMPTY), nhưng phải kiểm số câu: 351 câu phải đọc đúng 351 |
| A4 | Ghi chú `OFF-SCREEN — CÙNG LÚC …, máy quay chuyển sang cận mặt Marcus…` (10 câu). Người nói vẫn đứng trong phòng, chỉ là máy đang quay người nghe | Engine hiểu `(off-screen)` là **người nói không có trong hình**: câu thoại chỉ đưa vào `voice-overlay.xlsx`, không vào prompt | Nếu chuyển máy móc, các câu này mất khỏi prompt video. **Cần bạn chốt (Q2)** |
| A5 | `nói với Olivia qua điện thoại`, `nói vào điện thoại` (tiếng Việt, khoảng 12 câu) | `(on phone)` / `(phone)` bằng tiếng Anh | Engine không nhận ra cuộc gọi, nên vẽ người ở đầu dây bên kia đứng trong cảnh |
| A6 | `FROM: EVELYN BENNETT`, `SUBJECT: …`, `TEXT ON SCREEN: ONE YEAR LATER…`, máy thanh toán "hiện dòng chữ đỏ" | Chữ trên màn hình là hành động/insert, không phải thoại | Bộ đọc coi `FROM:` là **một người nói tên FROM** |
| A7 | `FLASHBACK — 2–3 GIÂY …` ngay trong cảnh, ở địa điểm khác (bếp, phòng làm việc, cửa biệt thự lúc mưa), kết thúc bằng `CẮT MẠNH VỀ HIỆN TẠI.` | Mỗi đoạn hồi tưởng là một slugline riêng (`… — NIGHT (FLASHBACK)`), sau đó slugline quay lại cảnh cũ (`CONTINUOUS`) | Hồi tưởng bị vẽ trong phòng ngủ, sai trang phục |
| A8 | T15 Cảnh 6 có các mục con I/II/III và **PHÂN ĐOẠN 1–3**, mỗi phân đoạn ở một địa điểm (tòa án → phòng giam nữ → phòng giam nam) | 3 slugline | Cả 3 nơi bị gộp thành 1 địa điểm |
| A9 | Đổi trang phục giữa tập (MAYA-1 ở C1 → MAYA-HOSPITAL-1 ở C2–5 tập 3; MAYA-2 từ C4 tập 10), các mã tù nhân, MARCUS-3 | Engine tự tạo "outfit variant" ở bước SPECS, rồi đánh số khi giao (`CHAR-MAYA-1` là ảnh gốc, `-2`, `-3`… theo thứ tự nó tự xếp) | **Mã giao ra có thể lệch mã biên kịch** (vd. MARCUS-3 thành MARCUS-2; file Excel ghi rõ "không đổi thành -2") |
| A10 | Mã địa điểm `@LOC-BENNETT-MASTER-1`… | Phim mới ghim `reference-declaration.json`, nên địa điểm khi giao chỉ còn số `LOC-1`, `LOC-2`… (lệnh chủ dự án 29/10) | Ảnh địa điểm đặt tên theo mã biên kịch sẽ không khớp |
| A11 | Phần mô tả hành động tiếng Việt | Engine viết prompt tiếng Anh. Bộ đọc không bắt buộc tiếng Anh, nhưng HUONG-DAN engine nói Claude sẽ dịch kịch bản không phải tiếng Anh trước | Có 2 cách làm. **Cần bạn chốt (Q1)** |
| A12 | "HƯỚNG DẪN ĐỌC", "CANON TÀI CHÍNH" ($500k / $1M), "Mạch drama", "Tiếp nối Tập N", "Trạng thái đầu tập" | Không phải cảnh phim | Nên đưa vào IDEA/brief (Writer và Omni đọc để giữ logic), không đưa vào kịch bản |
| A13 | "Mrs. Bennett" có thể chỉ Maya hoặc Evelyn; Maya gọi Evelyn là "Mom" | Engine tự thêm alias "Mrs Bennett" theo chức danh và họ | Có nguy cơ đưa nhầm người vào cảnh. Alias "Bennett" không được gán riêng cho ai |
| A14 | Excel sheet 04: cấp cứu, tổng đài 911, phóng viên (chỉ giọng), điều tra viên, khách mời, HĐQT | Vai phụ không có ảnh là `INC-…`; vai chỉ có giọng đi vào voice-overlay | Không cần hồ sơ đầy đủ; chỉ cần ghi đúng loại vai |

Lỗi nhỏ trong chính kịch bản (sẽ báo lại, **không tự sửa chữ thoại**):
- T1 C5 có dòng `Maya mở lớn mắt VÌ SỐC ĐÔI MẮT NGẤN LỆ`: chữ hoa lạc, thiếu dấu câu.
- T10 thiếu dòng `Tập: 10/15` và hai tiêu đề "I./II.". Tập 2–5 thiếu tiêu đề "II. KỊCH BẢN CHI TIẾT". Code đọc không được dựa vào các tiêu đề này.
- T15 dài 3:00 nhưng C6 bắt đầu lúc `02:00–02:28`, tức C6–C8 kéo dài thêm sau C5. Cần kiểm tổng thời lượng.

---

## B. Danh sách công việc (đề xuất)

### Giai đoạn 1: Đọc Word + Excel (bằng code, không tốn token)
- [ ] **B1.** Nhận `.docx` và `.xlsx` ở mọi chỗ nhập: chọn thư mục, chọn file, kéo thả. Đọc bằng Apache POI (app đã có sẵn `poi-ooxml`). Lưu bản chép nguyên vào `input/imported/`.
- [ ] **B2.** `DocxScriptReader`: đọc tiêu đề Word (Heading 1 = tập, Heading 2 = cảnh, Heading 3 = mục/phân đoạn) ra cấu trúc *tập → cảnh → khối (hành động / thoại / chữ màn hình / hồi tưởng)*. Giữ nguyên từng chữ thoại.
- [ ] **B3.** `CatalogXlsxReader`: đọc 5 sheet theo **tên cột**, không theo vị trí cột, để biên kịch thêm hoặc đổi thứ tự cột vẫn đọc được. Đọc ra: người → các mã (gốc / biến thể), trang phục từng mã, địa điểm (mã, tên, chi tiết, ánh sáng), vai phụ, phân bổ theo tập.
- [ ] **B4.** Nhận diện loại nguồn: thư mục có 1 `.docx` và 1 `.xlsx` (tên có "KICH_BAN" / "DANH_MUC") thì đi luồng mới. Luồng `.md/.txt` cũ giữ nguyên.

### Giai đoạn 2: Chuyển sang định dạng Omni (bằng code)
- [ ] **B5.** Ghi `final script.md`:
  - Tiêu đề tập theo A1.
  - Mỗi cảnh một slugline (A2): **địa điểm lấy theo mã `@LOC`**, khớp tên ở dòng thời gian với sheet 03 trong phạm vi các mã của tập đó (sheet 05). Không khớp chắc thì đánh dấu để Claude chọn ở B9.
  - INT/EXT suy từ mã (hiên, cổng, sân bay → EXT).
  - Giờ quay lấy sau dấu `–` (Chiều muộn → LATE AFTERNOON; Liên tục → CONTINUOUS).
- [ ] **B6.** Thoại: gộp dòng tên với dòng lời thành `**NAME (ghi chú):** lời`. Ghi chú tiếng Việt giữ trong ngoặc. Bỏ cụm lặp lại "nhìn và nói với X cùng lúc" và đổi nó thành hướng nhìn ngắn `(to X)`, vì engine cần biết người nói nhìn ai.
- [ ] **B7.** Kênh thoại:
  - "qua điện thoại / nói vào điện thoại" → `(on phone)` khi người đó không ở địa điểm của cảnh.
  - Phóng viên → `(TV)`.
  - `OFF-SCREEN — CÙNG LÚC …` xử lý theo quyết định Q2.
- [ ] **B8.** Phần đặc biệt:
  - `FROM:/SUBJECT:/TEXT ON SCREEN:` thành dòng hành động (không thành người nói).
  - Mỗi FLASHBACK và mỗi PHÂN ĐOẠN thành slugline riêng (A7, A8).
  - Đầu mỗi cảnh có một dòng ghi trang phục, vd. `(Maya wears CHAR-MAYA-HOSPITAL-1: light blue hospital gown)`, lấy từ khối "I." của tập và sheet 05, để bước SPECS tách outfit đúng.
- [ ] **B9.** Dịch phần không phải thoại theo Q1 (đề xuất: Claude dịch **chỉ hành động/ghi chú**, theo từng tập; thoại khóa bằng code, so lại từng chữ sau khi dịch). Lượt này có nạp `rules.block`, như mọi bước viết.
- [ ] **B10.** Ghi `characters.md` dạng `### CHAR-MAYA — Maya Bennett`, **bằng code**, từ sheet 01 + 02 (Excel đã đủ ngoại hình nên không cần Claude viết lại như cầu nối cũ):
  - Id gốc = phần tên của mã (`CHAR-MAYA`).
  - Các mã biến thể ghi vào phần trang phục / outfit.
  - Aliases: tên, tên ngắn và cue trong thoại. **Không** gán "Mrs. Bennett"/"Bennett" riêng cho ai (A13).
  - Ngoại hình tiếng Việt dịch theo B9.
  - Luật OWN FACE (≥3 nét riêng, không dùng từ khen đẹp) vẫn áp như cầu nối cũ, đánh dấu `(proposed)`.
- [ ] **B11.** IDEA/brief = tên phim, thể loại, "Mạch drama" từng tập, **CANON TÀI CHÍNH**, "Tiếp nối / Trạng thái đầu tập" (A12).
- [ ] **B12.** Kiểm bằng bộ đọc Omni (`parse-source --dry`), không tốn token:
  - Số câu thoại = số câu trong Word.
  - Số tập = 15, số cảnh ≥ 77 (cộng thêm hồi tưởng / phân đoạn).
  - Mọi cue đều có nhân vật hoặc vai phụ.
  - Không có cue lạ (FROM, SUBJECT…).
  - Ghi `bridge-report.md`: bảng đối chiếu cảnh Word ↔ slugline, và danh sách chỗ phải đoán.
- [ ] **B13.** `CastGuard` dùng sheet 05 làm chuẩn: nhân vật có trong phân bổ của tập mà không xuất hiện trong cảnh nào của tập đó, hoặc ngược lại, thì cảnh báo.

### Giai đoạn 3: Giữ mã của biên kịch tới 6 file giao
- [ ] **B14.** Mã nhân vật: sau bước SPECS (engine đã đặt mã outfit nội bộ), app ghép outfit ↔ mã biên kịch theo mô tả trang phục, rồi **ghim trước** `source/reference-id-aliases.json` (vd. `CHAR-MARCUS-<outfit> → CHAR-MARCUS-3`, `CHAR-MAYA-<hospital> → CHAR-MAYA-HOSPITAL-1`). Bộ đánh số của engine tôn trọng số đã ghim, nên **không sửa engine**. Ghép không chắc thì dừng hỏi.
- [ ] **B15.** Mã địa điểm: engine giao `LOC-1, LOC-2…` (A10). App xuất thêm bảng **`LOC-n ↔ @LOC-… của biên kịch`** (đưa vào tab ④ và một file `bang-doi-ma.xlsx` trong thư mục giao). Cách làm thay thế xem Q3.
- [ ] **B16.** Tab ④ "Kiểm trước khi render": nhận ảnh đặt tên theo mã biên kịch (`@CHAR-MAYA-1.jpg`, `LOC-BENNETT-MASTER-1.jpg`), quy đổi qua bảng ở B14/B15, nên không bắt người làm đổi tên ảnh.

### Giai đoạn 4: Giao diện, kiểm thử, đóng gói
- [ ] **B17.** Tab "Kịch bản có sẵn":
  - Ô chọn thư mục / file nhận thêm .docx + .xlsx.
  - Xem trước kết quả đọc trước khi chạy: 15 tập · 77 cảnh · 351 thoại · 12 nhân vật / 17 mã · 26 địa điểm, cùng danh sách chỗ phải đoán.
  - Hiện dự báo: khoảng 31 phút phim → khoảng 160–170 segment, khoảng 3 giờ, khoảng $130–150 (theo hệ số ForecastService hiện có).
- [ ] **B18.** Test tự động (LogicTest): dùng một bản Word/Excel thu nhỏ (2 tập, có hồi tưởng, điện thoại, OFF-SCREEN, FROM:, phân đoạn), kiểm số thoại và slugline. Thêm luật vào ProjectRulesTest: thoại đi qua bộ chuyển phải giống từng chữ.
- [ ] **B19.** Chạy thử thật:
  1. Chỉ cầu nối với phim TEARS, rồi parse-source --dry, rồi gửi bạn xem `final script.md` và `characters.md`.
  2. Sau khi bạn duyệt, chạy Omni **2 tập đầu** để kiểm outfit, mã và phân luồng thoại trước khi chạy cả 15 tập.
- [ ] **B20.** Cập nhật HUONG-DAN.md, build, cập nhật bản cài (`Setup.exe /VERYSILENT /DIR=…Programs\Script-Studio-2`), commit + push (tác giả nguyenhuyduc).

**Không làm:** không sửa engine Omni (R-DEV-1); không sửa chữ thoại; không nới quy chế video (rules.block vẫn nạp ở B9/B10); không đổi luồng `.md/.txt` cũ.

---

## C. Cần bạn chốt (mình đề xuất phương án đầu tiên)

**Q1: Phần tiếng Việt (hành động, ghi chú, ngoại hình):**
- (a) **App gọi Claude dịch sang tiếng Anh trước khi vào Omni** (thoại khóa nguyên). Ước tính khoảng $3–6 cho 15 tập. Prompt chính xác hơn, và bản dịch có thể soát được.
- (b) Để tiếng Việt cho engine tự hiểu ở từng bước. Không tốn lượt dịch, nhưng mỗi worker PLANS tự diễn giải lại, khó kiểm.

**Q2: Câu `OFF-SCREEN — CÙNG LÚC …, máy quay chuyển sang người nghe` (10 câu):**
- (a) **Giữ là thoại trong cảnh** (người nói vẫn ở trong phòng). Phần "máy quay chuyển sang cận X, X làm gì" thành ghi chú cho đạo diễn. Engine tự chia cut người nói / người nghe theo cơ chế gốc.
- (b) Đánh dấu `(off-screen)` thật: câu chỉ có trong voice-overlay, prompt chỉ có hình người nghe. Đúng chữ biên kịch, nhưng clip đó không có khẩu hình.

**Q3: Mã địa điểm khi giao:**
- (a) **Giữ cách giao của engine (`LOC-1…`) và kèm bảng đổi mã** (B15). Không sửa engine.
- (b) Riêng loại kịch bản này thì bỏ ghim `reference-declaration.json`, để giao ra `LOC-<tên nội bộ>`. Mã gần giống của biên kịch nhưng vẫn không trùng hẳn, và đi ngược lệnh 29/10 của chủ dự án.

**Q4: Phạm vi chạy thử:** chạy Omni 2 tập đầu (khoảng 20 segment, khoảng $15–20), hay chỉ làm tới bước cầu nối rồi dừng cho bạn xem?

**Q5: Sau này biên kịch còn gửi kiểu này nữa không, và bố cục có giữ y vậy không** (tiêu đề TẬP/CẢNH, dòng `00:00–00:18 | địa điểm – giờ`, 5 sheet Excel)? Nếu có, mình làm bộ đọc chặt và báo lỗi rõ khi lệch mẫu. Nếu mỗi lần một kiểu, nên cho Claude đọc linh hoạt rồi kiểm bằng code.
