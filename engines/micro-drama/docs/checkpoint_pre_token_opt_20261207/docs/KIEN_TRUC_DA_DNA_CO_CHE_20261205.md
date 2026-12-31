# Đề xuất kiến trúc: tích hợp 6 DNA — cấu phần thiết kế cơ chế đặc biệt và phối hợp nhiều DNA

05/12/2026 · Trạng thái: **đề xuất, chờ chủ dự án duyệt**. Chưa sửa code, thẻ bước hay pack nào.

Nguồn audit: `workflow/WORKFLOW.md`, các thẻ bước 00–08, `workflow/qc/GENERAL_QC.md`, `STATUS_AND_GATES.md`, `PERFORMANCE_MAP.md`, `genres/BATCONG_QUABAO/ADAPTER.md` + `manifest.json`, `genres/_TEMPLATE/`, `genres/registry.json`, `docs/ADD_NEW_DNA.md`, `docs/OPEN_ISSUES.md`; mã `tools/dna.py`, `run.py`, `gate.py`, `perfmap.py`, `readcheck.py`, `qc_only.py`, `tests/test_tools.py`; số liệu phim r035, r036; 6 DNA nguồn trong `incoming_dna/` (mã băm: `incoming_dna/SHA256SUMS_ban_nguon_20261205.txt`).

---

## 1. Kiến trúc hiện tại (phần liên quan)

**Luồng.** Bước 0 nạp → 1 thiết kế (`01-story-design.md`, `characters.md`) → 2 chia tập (`02-episode-plan.md`) → 3 kiểm thiết kế độc lập → 4 sửa + kiểm lại → 5 viết theo lô ≤5 tập (+ Performance Map) → 6 ghép, đóng băng → 7 QC kịch bản độc lập → 8 sửa + kiểm lại → 9 xuất. Hai cổng (`gate.py`) chỉ chứng minh thứ tự, nguồn gốc, không còn mục mở.

**Cách DNA đi vào pipeline.**
- Bước 0 chọn **một** mã. Runner đọc dòng `GENRE:` đầu tiên của `00-intake.md` (`run.py:323`), gọi `dna.py resolve` (kiểm mã băm, `approved`, chỉ mục mục), rồi `dna.py files <mã> <bước>` cho từng bước (`run.py:334-338`).
- `run.json` ghi `genre` (một chuỗi), `dna_version`, `dna_files` phẳng (`dna`/`qc_standard`/`adapter`) (`run.py:340`).
- Mỗi bước đọc **toàn văn** DNA + adapter theo `load_at` của manifest, được nạp trước và chứng minh đã đọc (`run.py:140-211`, `readcheck.py`). Người kiểm có thêm chuẩn QC lớp 2.
- Thiết kế ghi quyết định DNA trong `## DNA` bằng mã mục. Bảng tập có cột `DNA (mục)`. Ở bước viết/sửa, `dna.py bind` dán **nguyên văn** các mục gắn với từng tập cộng `bind_always` (`dna.py:245-276`).
- Lớp 2 QC chỉ được ép bằng lời trong thẻ và adapter mục F. `gate.py` chỉ đòi dòng đầu của file `dna` và `qc_standard` (`gate.py:285-291`).

**Cỡ ngữ cảnh hiện tại (BCQB):** người viết ≈100 KB nạp trước mỗi lần gọi (DNA 72,8 KB + adapter 27,4 KB), người kiểm thiết kế ≈182 KB, người kiểm kịch bản ≈205 KB. Người kiểm dùng ≈310–390 nghìn token mỗi lượt kiểm đầu (r035, r036). `01-story-design.md` đã dài 12–13 nghìn từ.

**Điều công cụ không làm** (agent audit xác nhận): không công cụ nào đọc tiêu đề bên trong `01-story-design.md`. Một mục mới trong file đó vô hình với mọi công cụ. Chỉ `perfmap.py` đọc chuỗi lượt (`### C<n>`, `| t<n> |`).

---

## 2. Khoảng trống 1: không có cấu phần thiết kế cơ chế đặc biệt

### 2.1 Hiện có gì

| Chỗ | Nội dung liên quan | Bản chất |
|---|---|---|
| Thẻ 01 mục 3 | "giới hạn năng lực" là một nguồn xung đột thứ hai | gợi ý |
| Thẻ 01 mục 4 | "năng lực" là một trạng thái cụm có thể đổi | gợi ý |
| Thẻ 01 mục 6 | kỹ năng, quy tắc dùng để thắng phải được gieo trước | chống cú lật thiếu cơ sở |
| Thẻ 01 mục 9 | `Facts to preserve`: "quy tắc năng lực" | sổ lưu |
| `characters.md` | hồ sơ người; vật chỉ được theo dõi ai giữ, ở đâu | không có hồ sơ cho cơ chế |
| GENERAL_QC G4, G8 | điều đã thiết lập; trạng thái đạo cụ | kiểm nhất quán |

Không có chỗ nào **thiết kế** một cơ chế: nó là gì, hiện ra trên màn hình ra sao, người xem chờ gì ở nó, khai thác được những gì, phát triển thế nào, trạng thái đổi ở tập nào.

### 2.2 Nguyên nhân gốc

1. **Workflow chung được dựng quanh động cơ là con người.** Đây là DNA duy nhất từng nạp (BCQB): nguồn kỳ vọng là người ép, người chống, chuỗi lượt. Ở bốn DNA mới, nguồn kỳ vọng nằm ở **chính một cơ chế không phải người**. Ví dụ là C2 của Hệ thống, C2 của Dị năng, C2 của Sinh tồn (kỳ vọng phát sinh từ hoạt động của cơ chế / năng lực / hoàn cảnh), hay C2 của Xuyên không (khác biệt giữa hai thực tại). Pipeline có hồ sơ cho nguồn kỳ vọng là người (`characters.md`), không có cho nguồn kỳ vọng là cơ chế.
2. **Các DNA chủ động giao việc thực thi cho pipeline.**
   - Hệ thống 0.4: "Kiểm tra việc thực thi trong từng cảnh thuộc pipeline viết."
   - Dị năng 0.3: "Kiểm tra thực thi từng cảnh thuộc quy trình viết."
   - Xuyên không 0: "Kiểm tra việc thực thi luật trong từng cảnh thuộc quy trình viết kịch bản."
   - Ba DNA này cũng để giao diện, cấp độ, biến hình, F–SSS ở Tầng 3 (tự do).
   
   Như vậy hình dạng và lộ trình phải do thiết kế quyết theo IDEA, nhưng pipeline không có bước nào quyết.
3. **`Facts to preserve` là sổ lưu, không phải quá trình thiết kế.** Nó ghi điều đã quyết. Nó không bắt ai tạo nhiều phương án khai thác rồi chọn theo sức hút, như mục 4 làm với cụm. Do đó "mật độ giá trị" và "khai thác sâu tiền đề" (Sinh tồn VII.3, Hệ thống F03–F04, Dị năng R10) không có nơi được thiết kế. Chúng chỉ có thể bị bắt ở QC, tức là muộn và đắt.
4. **Không có sổ trạng thái xuyên tập.** Người viết đọc lại toàn bộ tập trước để suy ra trạng thái (điểm, cấp, kho, ai biết bí mật). G8 chỉ nói tới đạo cụ trong `Facts`. Không công cụ nào kiểm "dùng trước khi gieo" hay "trạng thái nhảy không nguyên nhân".

### 2.3 Các bước bị ảnh hưởng

0 (không biết truyện có cơ chế), 1 (không thiết kế), 2 (không phân bổ lần dùng và nấc phát triển vào tập), 3 (không có gì để kiểm ngoài Facts), 5 (không có hồ sơ và sổ trạng thái; không có quy ước trình bày chữ hay giọng của cơ chế trong kịch bản), 7 (G8 không trỏ tới cơ chế), cổng (file mới không được theo dõi), Performance Map (không trích được căn cứ là cơ chế).

---

## 3. Khoảng trống 2: chỉ nạp được một DNA

### 3.1 Giả định một DNA nằm ở mọi tầng

| Tầng | Chỗ | Giả định |
|---|---|---|
| Thẻ bước | 00:9-10 | chọn một mã; không chắc giữa hai mã thì dừng |
| Thẻ bước | 01, 02, 03, 04, 07, 08 | "DNA đã nạp", `<MÃ>` |
| Chuẩn QC | GENERAL_QC §0 dòng 9 | "không dùng DNA … của thể loại khác làm thước đo" |
| Runner | `run.py:323` | lấy dòng `GENRE:` đầu tiên |
| Runner | `run.py:338` | `state["genre"]` là chuỗi; `dna_load` một danh sách mỗi bước |
| Runner | `run.py:268-277` | một chỉ mục mục |
| Runner | `run.py:280-289` | một lần gọi `bind` |
| `run.json` | `run.py:340`, `qc_only.py:54` | `genre`, `dna_version`, `dna_files` phẳng |
| `dna.py` | `dna.py:311-324` | mọi lệnh nhận đúng một mã |
| `dna.py` | `dna.py:252-257` | `bind` đọc `run.json["genre"]` |
| `dna.py` | `dna.py:267-270` | mã mục không có tiền tố pack, nên mã của pack khác báo lỗi 7 |
| `gate.py` | `gate.py:94-95` | `pseudo_values` dựng `run.json#dna` từ một thể loại. Đổi định dạng sẽ làm mọi niêm phong cũ báo "chờ đánh giá" |
| `gate.py` | `gate.py:288-290` | dòng đầu bắt buộc chỉ lấy khóa `dna`/`qc_standard` |
| Test | `test_second_genre_is_isolated`, `DnaBinding`, `report()`, `Gate.setUp`, `R023*`, `PerfMap*` | khóa hành vi một thể loại |
| Tài liệu | ADD_NEW_DNA §3, OPEN_ISSUES D3 | "Workflow không nạp hai DNA cùng lúc" |

### 3.2 Nguyên nhân gốc

1. **Mô hình "một truyện = một thể loại"** được dựng khi chỉ có BCQB, và BCQB không định nghĩa vai trò phối hợp. Bốn DNA mới (Hệ thống, Dị năng, Sinh tồn, một phần Xuyên không) định nghĩa rõ chính / đồng chi phối / bổ trợ / lớp vỏ, kèm phép thử của riêng mình (Hệ thống I.3, Sinh tồn I.3, Dị năng I.3). Ép một DNA làm mất lời hứa của DNA còn lại. Ví dụ, IDEA sinh tồn + hệ thống chỉ nạp Sinh tồn thì C1–C3 của Hệ thống không được thiết kế, không được kiểm.
2. **Đơn vị nạp là "pack" chứ không phải "vai trò".** Pipeline chỉ có hai trạng thái: nạp toàn văn mọi bước, hoặc không nạp. Không có nạp một phần theo vai trò. Vì vậy nạp nhiều DNA chỉ còn cách cộng dồn, trái yêu cầu và quá đắt: mỗi DNA ≈50–65 nghìn ký tự, ước 20–35 nghìn token (chưa đo), nhân với mọi lần gọi.
3. **Mã mục không có không gian tên**, nên không thể ghi "tập này mang A6 của Hệ thống và A8 của Sinh tồn".

---

## 4. Phương án đề xuất

Nguyên tắc chung:
- **Không thêm bước.** Mở rộng bước 0, 1, 2, 3, 5, 7.
- **Một nguồn sự thật cho mỗi loại thông tin.** Luật thể loại chỉ nằm trong DNA (adapter chỉ trỏ). Quy luật cơ chế chỉ nằm trong `mechanics.md`. Vai trò DNA chỉ nằm trong `00-intake.md` → `run.json`.
- **Phim đời thường không đổi gì.** Không có cơ chế thì không có file mới, không thêm đọc. Chỉ một DNA thì đường đi, prompt và mã băm niêm phong y như cũ.

### 4.1 Cấu phần A — Hồ sơ cơ chế đặc biệt (`mechanics.md`)

**Là gì.** Một file thiết kế trung lập về thể loại, ngang hàng `characters.md`. Bước 1 tạo nó **khi và chỉ khi** truyện có ít nhất một cơ chế mang quy luật riêng, không phải năng lực thường của con người, và cơ chế đó (a) định đoạt kết quả hoặc (b) tự nó là nguồn kỳ vọng. Ví dụ: một hệ thống, một năng lực, một hình thái biến đổi, một vật đặc biệt, một quy luật của thế giới hay hoàn cảnh, một nguồn biết trước. Truyện đời thường: không có file. Thiết kế ghi một dòng "Cơ chế đặc biệt: có/không — vì sao" và người kiểm thiết kế kiểm dòng đó.

**Chứa gì** (mục nào không có nội dung thật thì bỏ; không có ô bắt buộc trừ mã định danh):

```
## M1 — <tên>                         (mỗi cơ chế một mục; mã M1, M2…)
- Chức năng trong truyện: nó làm gì, thay đổi điều gì của ai.
- Nguồn kỳ vọng: người xem chờ gì ở nó (theo mục DNA mà ADAPTER chỉ tới).
- Quy luật: kích hoạt / đầu vào → xử lý → kết quả; phạm vi; đối tượng.
  Giới hạn, chi phí, điều kiện chỉ ghi khi có nguồn: [IDEA] / [DNA:<mã mục>] / [tiền đề]
  / [inferred]. Không có giới hạn nào được đặt là hợp lệ và ghi rõ như vậy.
- Ai biết gì, khi nào: người xem với từng nhân vật; phần cố ý để chưa biết.
- Cách hiện trên màn hình: điều người xem thấy/nghe ở mức kịch bản
  (chữ trên màn hình, giọng, âm thanh, dấu hiệu trên người/vật, hình thái).
  Không góc máy, không prompt.
- Kho (khi có): | ID | Tên | Công dụng | Kích hoạt | Dấu hiệu thấy được | Gieo ở | Dùng lần đầu ở |
  (kỹ năng, hình thái biến hình, vật phẩm, quyền hạn; ID dạng M1.K1)
- Lộ trình (chỉ khi truyện chọn phát triển): | Trạng thái | Mở bằng (nhân quả) |
  Khả năng mới mở ra | Cụm/tập |. Không có số cấp cố định nếu IDEA/DNA không đặt.
- Biến trạng thái (khi có): tên, giá trị đầu, đơn vị.

## Bản đồ khai thác
| # | Lần dùng / ứng dụng | Người xem chờ gì, cảm giác nào | Gieo ở | Trả ở | Khác lần trước ở đâu |
Phương án mạnh đã cân nhắc mà bỏ: một dòng mỗi cái, lý do.
```

**Quá trình thiết kế ở thẻ 01** (không chỉ lưu). Thêm mục **2b. Cơ chế đặc biệt**, đặt cạnh "Nhân vật và quan hệ" và trước "Lực cản", "Cụm sự kiện", vì cách khai thác cơ chế quyết định cụm nào đáng có:
1. Từ IDEA và các mục DNA mà ADAPTER chỉ tới, quyết bản chất, quy luật, cách hiện, kho, lộ trình. Quyết chỉ ở mức truyện cần.
2. **Liệt kê nhiều lần khai thác hơn mức cần**, như mục 4 làm với cụm. Chọn theo sức hút với người xem và không lặp kiểu thỏa mãn. Mỗi lần được chọn nối vào một cụm.
3. Tự kiểm (câu hỏi, không chỉ tiêu):
   - Có quãng dài cơ chế bị quên không?
   - Có lần dùng nào lặp đúng kiểu giải tỏa của lần trước không?
   - Có chỗ nhân vật có sẵn khả năng mà không dùng, và người xem không thấy lý do không?
   - Có giới hạn nào được thêm chỉ để tạo khó khăn mà không có nguồn không?

Thẻ 01 mục 9 (`Facts to preserve`) bỏ cụm "quy tắc năng lực", thay bằng một câu trỏ: "quy luật và trạng thái cơ chế: `mechanics.md`". Như vậy chỉ còn một nguồn.

**Phần thể loại quyết nội dung, workflow chỉ cấp khung.** ADAPTER mục C của mỗi pack thêm một dòng "Cơ chế đặc biệt" trỏ tới các mục DNA quyết nó. Ví dụ: Hệ thống → I.1, I.3, 0.4, C1–C3, A1–A12; Dị năng → 0.3 (kể cả "Ranh giới công dụng"), C1–C3; Xuyên không → nguyên tắc quy luật ở Phần 0, C2, A11; Sinh tồn → C1, A5; Trùng sinh → C2, A9. Workflow không chứa từ vựng của thể loại nào, nên `lint-shared` vẫn sạch.

**Đi tiếp qua các bước:**

| Bước | Thay đổi |
|---|---|
| 2 Chia tập | Bảng tập thêm cột `Cơ chế` (chỉ khi có `mechanics.md`): mã lần dùng, mục kho hoặc nấc trạng thái của tập. **Đặt trước `Phút dự kiến`**, để `PLAN_MIN` (`gate.py:1197`, cột phút phải đứng áp chót) không vỡ |
| 3 Kiểm thiết kế | Người kiểm đọc `mechanics.md` cùng thiết kế. GENERAL_QC §2 thêm hai câu: truyện dựa vào cơ chế mà không có hồ sơ, hoặc hồ sơ chỉ có luật mà không có bản đồ khai thác → phát hiện; giới hạn hay chi phí không có nguồn → phát hiện |
| 5 Viết | Người viết đọc `mechanics.md` mỗi lô. Đầu tập thêm dòng tùy chọn `Mechanics:` (lần dùng đầu, nấc trạng thái cuối tập). Đây là lời tự khai như `Deviations`, QC không chấm theo nó. Thẻ 05 thêm quy ước trình bày: chữ trên màn hình là dòng `ON SCREEN: "…"` (tính là chữ biểu diễn); giọng của cơ chế là dòng thoại `**NAME** (V.O.) "…"` (tính là lời nói) |
| Sau mỗi lô | `tools/mechanics.py lint <run>` (công cụ nhỏ, cùng kiểu `perfmap.py lint`) kiểm: mã có trong hồ sơ; không dùng trước khi gieo; trạng thái tập sau khớp tập trước hoặc có nguyên nhân ghi trong `Deviations`; mã của cột `Cơ chế` tồn tại. Chỉ cấu trúc; công cụ không phán chất lượng |
| 7 QC kịch bản | G8 mở rộng: lần theo biến trạng thái và mục kho của `mechanics.md` qua từng tập. Các lần khai thác đã gieo thành dòng trong `## Sổ tổn thất và mong chờ` có sẵn (thuộc loại "vật hay bí mật được dựng để dùng về sau"), không lập bảng mới. Độ sâu khai thác, mật độ giá trị và chống làm mềm chấm ở lớp 2 theo DNA (adapter F) |
| Cổng | `mechanics.md` vào `gate.DESIGN_FILES` (theo dõi đổi sau niêm phong, đóng băng vào `draft-1`, chủ sở hữu "design"). Thẻ 04 sao lưu cả file này. Không thêm tiêu đề bắt buộc trong báo cáo |
| Performance Map | `perfmap.Sources` đọc `mechanics.md`; Basis có thêm thẻ `[mech: M1.K2]`. Ưu tiên thấp |

### 4.2 Cấu phần B — Phối hợp nhiều DNA theo vai trò

**Mô hình vai trò (trung lập, nằm ở workflow).** Định nghĩa này nói về **thẩm quyền và mức nạp**, không nói luật cảm xúc. Việc một DNA thuộc vai trò nào do **phép thử của chính DNA đó** quyết.

| Vai trò | Số lượng | Thẩm quyền | Mức nạp |
|---|---|---|---|
| Chính | đúng 1 | Tầng 1 / cốt lõi bắt buộc ở cấp toàn phim | như hiện nay |
| Đồng chi phối | 0–1 (mặc định; hơn thì dừng hỏi chủ dự án) | cốt lõi bắt buộc như DNA chính | toàn văn ở thiết kế và hai bước kiểm; trích đoạn ở chia tập, viết, sửa (xem bảng nạp) |
| Bổ trợ | 0–n | chỉ những chức năng thiết kế chọn dùng; không áp cốt lõi | chỉ trích đoạn |
| Lớp vỏ | 0–n | không có; mô típ xử lý như Tầng 3 của DNA chính | không nạp; ghi lý do ở bước 0 |

**Bước 0.**
- Đọc `registry.json` và mục "Nhận diện" (B) trong adapter của từng pack (ngắn). Lọc ra DNA ứng viên.
- Với mỗi ứng viên, đọc **đúng mục phép thử bản sắc** của DNA đó qua `dna.py excerpt`, không đọc toàn văn.
- Viết vào `00-intake.md` một bảng `| DNA | Vai trò | Căn cứ trong IDEA | Phép thử (mã mục) |` và các dòng máy đọc được:
  ```
  GENRE: HE_THONG                      ← DNA chính, giữ nguyên dòng cũ
  DNA-ROLE: SINH_TON_TAN_THE co-dominant
  DNA-ROLE: TRUNG_SINH supporting
  DNA-ROLE: XUYEN_KHONG shell
  ```
- IDEA có `GENRE:` thì đó là DNA chính. IDEA có `DNA-ROLE:` thì theo IDEA.
- Không chắc DNA nào là chính → dừng hỏi, như hiện nay.

**Bảng nạp theo vai trò.** Nguồn duy nhất là manifest. Mỗi pack khai báo thêm `identity` (mã mục phép thử) và `tier_summary` (mã mục bảng module, dùng cho vai trò bổ trợ). `load_at` có thêm chiều vai trò; pack không khai báo thì dùng mặc định dưới đây.

| Bước | Chính | Đồng chi phối | Bổ trợ |
|---|---|---|---|
| 0 nạp | — | mục `identity` | mục `identity` |
| 1 thiết kế | toàn văn + adapter | toàn văn + adapter | `identity` + `tier_summary` + mục được chọn |
| 2 chia tập | toàn văn + adapter | adapter + trích mục đã chọn | mục được chọn |
| 3, 7 kiểm | toàn văn + adapter + chuẩn lớp 2 (nếu có) | toàn văn + adapter | mục được chọn + `identity` |
| 5, 8 viết/sửa | toàn văn + adapter + `bind` | `bind` + `bind_always` của pack | `bind` |

**Mã mục có không gian tên.** `PACK:mã`, ví dụ `HE_THONG:A6`, `SINH_TON_TAN_THE:A8`. Mã không tiền tố hiểu là của DNA chính, nên các lượt chạy cũ giữ nguyên. Cột `DNA (mục)` vẫn một cột, mỗi ô có thể chứa mã của nhiều pack.

**Thiết kế (`## DNA`).** Mỗi DNA trong bảng vai trò có một tiểu mục. Thêm bảng **Phối hợp**: `| Cụm / tình huống | Chức năng của DNA nào (mã mục) | Cách một sự kiện phục vụ nhiều chức năng |`. Luật xử lý giao thoa lấy từ chính các DNA (Hệ thống VII.2, Sinh tồn VI, Xuyên không VI, Dị năng V.2: "phối hợp theo chức năng, không cộng dồn luật"), workflow không viết lại. Workflow chỉ thêm thứ tự thẩm quyền và điểm dừng:
- chủ dự án → IDEA → phần bắt buộc của DNA chính **và** đồng chi phối (cả hai đều giữ) → chức năng đã chọn của DNA bổ trợ → workflow;
- hai phần bắt buộc mâu thuẫn trên cùng một sự kiện → dừng hỏi chủ dự án;
- không bao giờ áp phần không được chọn của DNA bổ trợ.

**Kiểm (bước 3, 7).**
- Người kiểm tự xác định vai trò từ IDEA và mục `identity` **trước khi** đọc bảng vai trò của bước 0. Đây đúng nguyên tắc "đọc nội dung trước nhãn" đang dùng.
- Lệch vai trò làm mất hoặc áp thừa lời hứa → `phải sửa`. Mơ hồ thật → `cần xác minh`.
- `## Bản đồ lời hứa` mục (b)(c) liệt kê theo từng DNA và vai trò.
- Lớp 2:
  - DNA chính và đồng chi phối: bốn câu đối chiếu DNA của thẻ 03 + bảng DNA (cốt lõi → `đủ` / `một phần` / `thiếu`) + chống làm mềm theo mục của chính DNA.
  - DNA bổ trợ: chỉ đối chiếu các mục được chọn, và kiểm không ép phần không chọn.
  - Theo quyết định 05/12, năm DNA mới không có chuẩn lớp 2 riêng.
- GENERAL_QC §0 dòng 9 đổi thành: "chỉ dùng các DNA trong bảng vai trò, mỗi DNA theo đúng vai trò của nó; không dùng DNA ngoài bảng làm thước đo".

### 4.3 Thay đổi mã nguồn (tóm tắt; chi tiết khi triển khai)

| File | Thay đổi | Giữ tương thích bằng cách |
|---|---|---|
| `dna.py` | lệnh mức lượt chạy: `files --run <run> <bước>`, `bind` nhiều pack, `excerpt PACK:mã`; đọc `identity`, `tier_summary`, `load_at` theo vai trò; lệnh `index <pack>` sinh chỉ mục mục từ dòng tiêu đề (năm pack mới không phải lập tay); `lint-shared` khử trùng lặp, báo lỗi 5 thay vì traceback khi thiếu manifest | lệnh một mã cũ giữ nguyên |
| `run.py` | đọc thêm `DNA-ROLE:`; `state["dna_roles"]`; `required_reads` và header theo vai trò; chỉ mục mục theo từng pack đã nạp; `bound_dna` nhiều pack; danh sách đọc của người kiểm thêm `mechanics.md` (`run.py:651`) | không có `DNA-ROLE:` thì y như cũ |
| `run.json` | thêm `dna_roles: [{id, role, version, files}]` | giữ `genre`, `dna_version`, `dna_files` của DNA chính |
| `gate.py` | `pseudo_values` chỉ thêm vai trò khi có, nên mã băm của lượt chạy cũ không đổi và niêm phong cũ không bị mở lại; `required_first_lines` lấy dòng đầu của mọi DNA nạp toàn văn cho người kiểm; `DESIGN_FILES` thêm `mechanics.md` | — |
| `perfmap.py` | `Sources` đọc `mechanics.md`; thẻ `[mech: …]` | — |
| `qc_only.py` | nhận bảng vai trò thay cho `--genre` đơn | `--genre` vẫn chạy |
| `tools/mechanics.py` | mới, nhỏ: `lint` | chỉ chạy khi có `mechanics.md` |
| Test | sửa `test_second_genre_is_isolated` thành "pack ngoài bảng vai trò không bao giờ được nạp"; thêm test vai trò, mã có không gian tên, tương thích niêm phong cũ, `mechanics.py lint`, `lint-shared` với 6 pack; **test prompt chuẩn**: lượt chạy một DNA cho ra prompt giống từng byte trước và sau khi sửa | — |

### 4.4 Pack cho năm DNA (điều kiện tiên quyết)

- Mỗi pack có: bản chép nguyên byte của DNA, `manifest.json` (`approved`, `sha256`, `sections` sinh bằng `dna.py index`, `bind_always`, `identity`, `tier_summary`, `load_at`, `shared_lint_terms`), và `ADAPTER.md` (mục A–F, chỉ trỏ mã mục).
- Không có `qc_standard` theo quyết định 05/12. Adapter F ghi rõ lớp 2 = bảng DNA + đối chiếu DNA.
- `registry.json` chuyển các mã sang `genres`.
- `shared_lint_terms` phải là từ đặc trưng (ví dụ "ký chủ", "kiếp trước", "tận thế"), không phải từ chung. "Hệ thống" xuất hiện trong workflow theo nghĩa thường nên không được đưa vào danh sách.
- Adapter là lớp diễn giải (tiền lệ D1), nên cần chủ dự án duyệt.

---

## 5. Giữ, sửa, hợp nhất, loại bỏ

| Loại | Gì |
|---|---|
| **Giữ** | Chuỗi bước 0–9; hai cổng và cơ chế niêm phong; Performance Map; nguyên tắc dán nguyên văn mục DNA theo tập; thứ tự "đọc nội dung trước nhãn" của người kiểm; cách ghi quyết định của chủ dự án; đường đi một DNA (không đổi gì với phim đời thường) |
| **Sửa** | Thẻ 00 (bảng vai trò), 01 (mục 2b, `## DNA` nhiều pack, mục 9 trỏ tới hồ sơ), 02 (cột `Cơ chế`, mã có tiền tố), 03/07 (vai trò, đọc `mechanics.md`, lớp 2 theo vai trò), 04/08 (sao lưu, danh sách đọc), 05 (đọc hồ sơ, dòng `Mechanics:`, quy ước `ON SCREEN:`/`V.O.`); GENERAL_QC (§0 dòng 9, §0 bước 3, G8, §2); WORKFLOW §1, §2, §5; `_TEMPLATE/ADAPTER.md` (dòng "Cơ chế đặc biệt" ở C, vai trò ở B); ADD_NEW_DNA §3; mã nguồn như 4.3 |
| **Hợp nhất** | "Quy tắc năng lực" trong `Facts to preserve` → `mechanics.md`. Kỳ vọng về cơ chế → dòng trong `Sổ tổn thất và mong chờ` có sẵn. Nhất quán cơ chế → G8 có sẵn. Không thêm tiêu chí, bảng hay bộ luật song song |
| **Loại bỏ** | Luật "không chắc giữa hai mã → dừng" (thay bằng bảng vai trò; chỉ dừng khi không rõ DNA chính); câu "workflow không nạp hai DNA cùng lúc" (ADD_NEW_DNA §3); đóng OPEN_ISSUES D3 |
| **Thêm mới** | `mechanics.md` (có điều kiện), `tools/mechanics.py lint`, lệnh `dna.py` mức lượt chạy và `index`. **Không thêm bước** |

## 6. Vì sao chọn như vậy (các phương án đã loại)

| Phương án | Loại vì |
|---|---|
| Thêm bước "1b Thiết kế cơ chế" riêng, một lần gọi riêng | Cách khai thác cơ chế quyết định cụm nào đáng có; tách hai lần gọi thì cụm thiết kế không biết khai thác, hoặc phải làm lại. Thêm một lần gọi đọc lại DNA ≈100 KB |
| Đặt hồ sơ cơ chế thành một mục trong `01-story-design.md` | Mọi công cụ không nhìn thấy (không cổng, không lint, không trích Basis); file thiết kế đã 12–13 nghìn từ; người viết mỗi lô chỉ cần hồ sơ, không cần cả thiết kế |
| Chỉ mở rộng `Facts to preserve` | Lưu không thay thế được thiết kế (đúng nhận định của chủ dự án): không tạo phương án, không chọn theo sức hút, không có lộ trình |
| Nạp toàn văn mọi DNA liên quan | Mỗi DNA ≈20–35 nghìn token (ước) × mọi lần gọi; người kiểm đang ở 310–390 nghìn token. Cộng dồn luật đúng là điều các DNA cấm |
| Viết một "DNA lai" hay bộ luật phối hợp trong workflow | Tạo bộ luật song song và vi phạm sự độc lập DNA–pipeline; các DNA đã tự có luật phối hợp |
| Bắt người kiểm có chuẩn lớp 2 cho thể loại mới | Trái quyết định 05/12 |

## 7. Rủi ro và cách giảm

| Rủi ro | Giảm bằng |
|---|---|
| Xếp sai vai trò → áp thừa hoặc mất lời hứa | Người kiểm tự xác định vai trò trước khi đọc nhãn; IDEA có thể khóa bằng `GENRE:`/`DNA-ROLE:`; thử mù ở mục 9 |
| `mechanics.md` thành form điền ô | "Không điền cho đủ" áp nguyên; mục bỏ được; bản đồ khai thác là phần bắt buộc duy nhất khi có hồ sơ, vì nó là phần thiết kế; người kiểm bắt hồ sơ chỉ có luật |
| Người viết tự thêm điểm yếu hay chi phí để tạo kịch tính (DNA cấm) | Nhãn nguồn bắt buộc cho mọi giới hạn; giới hạn không nguồn là phát hiện ở bước 3 |
| Ngữ cảnh tăng ở phim đồng chi phối | Bảng nạp theo vai trò; viết và sửa chỉ dùng trích đoạn cho DNA đồng chi phối; đo ở phim thử |
| Vỡ niêm phong và test cũ | `pseudo_values` có điều kiện; test prompt chuẩn; chạy `gate.py check` trên r035/r036 trước và sau |
| BCQB không định nghĩa vai trò bổ trợ hay đồng chi phối; chuẩn V1.4 viết cho truyện BCQB làm DNA chính | Cần quyết định của chủ dự án (Q3); trước khi có, BCQB chỉ được làm DNA chính |
| Adapter của năm pack làm nhẹ DNA | Adapter chỉ trỏ mã mục; chủ dự án duyệt; người kiểm đọc nguyên văn |
| `lint-shared` báo sai hàng loạt | Chọn thuật ngữ đặc trưng; khử trùng lặp; test lint với 6 pack |
| Cột mới làm hỏng đọc phút dự kiến | Cột `Cơ chế` đặt trước `Phút dự kiến`; có test |

## 8. Chi phí

**Công triển khai** (ước theo khối lượng, chưa phải cam kết):

| Giai đoạn | Nội dung | Khối lượng |
|---|---|---|
| P1 | 5 pack: `dna.py index`, manifest, adapter, registry, lint | adapter là phần nặng (5 × ~100 dòng); ~1 phiên làm việc + thời gian duyệt |
| P2 | Cấu phần A: thẻ 01/02/03/05/07, GENERAL_QC, `mechanics.py`, nối `gate`/`run`/`perfmap`, test | ~1 phiên |
| P3 | Cấu phần B: `dna.py`/`run.py`/`gate.py`/`qc_only`, thẻ 00/01/03/07, test | lớn nhất, ~1–2 phiên |
| P4 | Kiểm nghiệm (mục 9) | 4 lượt tới cổng thiết kế + 2 phim đầy đủ |

P1 tự nó đã cho phép chạy phim một DNA của năm thể loại mới. P2 không phụ thuộc P3.

**Chi phí AI mỗi phim** (ước lượng, phải đo ở P4):
- Phim đời thường, một DNA: **không đổi**. Test prompt chuẩn bảo đảm điều này.
- Một DNA mới có cơ chế: hồ sơ ≈1–2,5 nghìn từ, được đọc ở bước 2, mỗi lô viết và hai bước kiểm. Ước +25–40 nghìn token đầu vào mỗi phim.
- Có DNA đồng chi phối: + ≈20–35 nghìn token cho mỗi lần gọi nạp toàn văn (thiết kế, kiểm thiết kế, QC kịch bản, cộng ngữ cảnh mang theo của các lần kiểm lại). Ước +100–150 nghìn token đầu vào mỗi phim. Viết và sửa chỉ thêm vài nghìn token trích đoạn mỗi lô.
- DNA bổ trợ: vài nghìn token trích đoạn mỗi lần gọi. Lớp vỏ: 0.

Mốc so sánh: r035, r036 ≈2h05–2h10 mỗi phim; người kiểm ≈310–390 nghìn token mỗi lượt kiểm đầu; ≈$35–40 mỗi phim (OPEN_ISSUES D6).

## 9. Kiểm nghiệm

1. **Hồi quy (máy):** toàn bộ test hiện có; test prompt chuẩn (prompt mọi bước của lượt một DNA giống từng byte); `gate.py check` trên r035, r036 cho cùng kết quả; `dna.py resolve` và `lint-shared` sạch với 6 pack.
2. **Thử tới cổng thiết kế** (`run.py --until design`, rẻ), bốn IDEA:
   - (a) đời thường BCQB: không có `mechanics.md`, chỉ một DNA, prompt như cũ;
   - (b) Hệ thống chính, có lộ trình phát triển;
   - (c) Sinh tồn + Hệ thống đồng chi phối, Trùng sinh bổ trợ;
   - (d) BCQB chính, hệ thống chỉ là lớp vỏ.
   
   Chủ dự án tự lập bảng vai trò cho (b)–(d) **trước** khi xem bảng của pipeline, rồi so.
3. **Hai phim đầy đủ** (b) và (c) tới xuất. Đo:
   - năm chỉ số theo dõi hiện có;
   - số lỗi nhất quán cơ chế còn sống tới QC kịch bản;
   - số dòng bản đồ khai thác được trả trên màn hình;
   - năng lực bị bỏ quên;
   - token và thời gian so với r035, r036;
   - nhận xét đọc mù về mật độ giá trị.
4. **Tiêu chí đạt (đề xuất):**
   - (a) không hồi quy;
   - bảng vai trò khớp chủ dự án ở (b)–(d), hoặc lệch có căn cứ;
   - không lỗi nhất quán cơ chế nào còn ở bản cuối;
   - chi phí trong mức ước ở mục 8.

## 10. Quyết định cần chủ dự án

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Giới hạn mặc định: tối đa 1 DNA đồng chi phối (2 DNA nạp toàn văn); nhiều hơn thì dừng hỏi? | Có |
| Q2 | DNA đồng chi phối ở bước viết/sửa: dùng trích đoạn (`bind` + `bind_always` của pack) thay toàn văn? DNA chính giữ toàn văn như quy định hiện hành | Có |
| Q3 | BCQB làm đồng chi phối hay bổ trợ: phần nào áp (BCQB không tự định nghĩa vai trò)? Chuẩn V1.4 có áp khi BCQB không phải DNA chính? | Tạm thời BCQB chỉ làm DNA chính, cho tới khi có quyết định |
| Q4 | Mã thể loại: `SINH_TON` (như registry) hay `SINH_TON_TAN_THE` (như tên file)? | `SINH_TON_TAN_THE`, khớp tiêu đề DNA |
| Q5 | Tôi soạn adapter cho năm pack, chủ dự án duyệt? | Có |
| Q6 | Duyệt cấu phần A: `mechanics.md` có điều kiện, dòng `Mechanics:`, quy ước `ON SCREEN:`/`V.O.`, `tools/mechanics.py`? | Có |
| Q7 | Thứ tự P1 → P2 → P3 → P4 (P1 cho chạy được phim một DNA sớm)? | Có |
