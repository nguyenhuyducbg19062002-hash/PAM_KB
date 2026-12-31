# DNA V1.2 và đồng bộ workflow — 22/11/2026

Nguồn quyết định: `DNA_V1.2_QUYET_DINH_DA_DUYET_20261122.md` (P1–P4, W1, W2, ba điểm ADAPTER). Không chạy model, không sinh lại r020, không sửa `runs/`, `.gate/`, DNA V1.1, QC V1.4. Kiểm kỹ thuật đạt **không** chứng minh kịch bản hấp dẫn hơn.

## 1. DNA V1.2

`genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.2.md` (sha256 `16863a58…ad2a` sau lần chốt F.5 bên dưới; bản đầu `6fcb6fed…cb48`; 567 dòng, CRLF như V1.1), dựng từ toàn văn V1.1 bằng thay thế chính xác (mỗi chỗ phải khớp đúng một lần). `diff` với V1.1 có đúng 7 chỗ:

| Chỗ | Dòng V1.2 | Nội dung |
|---|---|---|
| Tiêu đề | 1 | `MICRO_DRAMA_DNA_V1.1:` → `V1.2:` (dòng đầu là thứ `gate.py` bắt báo cáo QC trích; báo cáo trích V1.1 không mở cổng của lượt chạy V1.2) |
| Phần II | 59 | `MICRO_DRAMA_DNA_V1.1` → `V1.2` |
| §5 + **P4** | 202–219 | tiêu đề §5 `V1.1` → `V1.2`; thêm `5.0. Quy Tắc Đọc Bảy Mục Của Mỗi Module`: vai trò mục 1–7 và hai cách đọc (`DNA-05` không bắt đúng ba hiệp; `DNA-02.2` không bỏ người hùa/đám đông, không nhận im lặng/ngoảnh đi). Không sửa module nào |
| **P1** | 410 (`DNA-06.1`) | thay phần chủ thể và cảnh chặt điểm tựa: nhân vật chính chủ động tạo hành động quyết định; người có thẩm quyền có thể thực thi; đồng minh không tự tạo chiến thắng thay; điểm tựa chính bị tước **ngay trước mặt kẻ ác**, chúng tận mắt chứng kiến, cố níu giữ và thất bại; sau đó hoảng loạn, cắn xé, hậu quả. Giữ nguyên câu mở ("điểm tựa quyền lực"…, "Thay vì đối đầu trực diện với kẻ hùa") và câu cắn xé gốc. Cụm nối duy nhất do tôi viết: "nhân vật chính nhắm vào chiếc ô bảo hộ đó trước" (thay "ra tay chặt đứt… trước", vì câu cũ chính là phần chủ thể được thay) |
| **P3** | 531 (cuối §6) | đoạn "Cách đọc ma trận (đối chiếu Phần I, mục 2…)": Tầng 1 là yêu cầu cấp toàn truyện, không mặc định kích hoạt đủ 8 module; cột chủ đạo là hướng ưu tiên cho dạng đó, không phải danh sách bắt buộc máy móc, không chọn một module chủ đạo thì thiết kế phải giải thích lý do (câu này chốt ở §6 bên dưới); được thêm module, đã chọn thì làm đủ; truyện lai không cộng gộp máy móc; không suy ra `DNA-02` từ Tầng 1 |
| **P2** | — | `DNA-02` giữ nguyên byte |
| Câu kết | 567 | `MICRO_DRAMA_DNA_V1.1` → `V1.2` |

Phần I (audit V1 → V1.1) giữ nguyên, kể cả tiêu đề "TỪ V1 SANG V1.1".

## 2. File workflow đã sửa

| File | Sửa gì | Vì sao |
|---|---|---|
| `genres/BATCONG_QUABAO/manifest.json` | `dna_version` 1.2; `files.dna` → V1.2 + sha256; `approved_note`; chỉ mục mục tính lại từ dòng tiêu đề V1.2, thêm `5` (cấp 1) và `5.0` (cấp 2); `bind_always.write` = `2, 5.0, 7, 8` | Mọi bước nạp DNA qua manifest. Thêm `5` sửa luôn lỗi cũ: thiếu tiêu đề §5 nên mục `4` kéo tới dòng 500, trích `4` là dán cả 8 module. `5.0` vào `bind_always` để quy tắc đọc module đi cùng mọi đoạn module được dán ở bước 5 và 8 |
| `genres/BATCONG_QUABAO/ADAPTER.md` | tên phiên bản/file; A.2, A.3; C hàng 6, 9, 10; D; E; F.3; F.4 phép 1; F.5 (chọn module, vế module, ví dụ `DNA-02.2`) | W1, ba điểm nhỏ, và trỏ sang câu V1.2 thay cho câu V1.1 / "cách đọc tạm chờ P4". Chỉ trỏ mã mục, không chép DNA |
| `workflow/stages/01-design.md` | câu W1 ở "Phần thể loại" | W1 |
| `workflow/stages/07-script-qc.md` | mục 5 | W2 |
| `tools/run.py` | `header`: bước 7 nhận chỉ mục mục DNA; `required_reads`: bước 7 phải nạp trọn thẻ 03 | W2: ADAPTER F trỏ tới "Đối chiếu DNA" của thẻ 03 và đòi trích "mã mục · nguyên văn vế"; bước 7 trước đây không có cả hai |
| `tests/test_tools.py` | xem §4 | test cũ ghim V1.1 |
| `README.md`, `docs/OPEN_ISSUES.md` (D9), `docs/ADD_NEW_DNA.md` (ví dụ tên file) | trạng thái phiên bản | tài liệu hiện hành |

Không sửa: `GENERAL_QC.md`, `STATUS_AND_GATES.md`, `gate.py`, thẻ 00, 02–05, 08, 09, `WORKFLOW.md`, `CLAUDE.md`. Giữ V1.1 làm hồ sơ: `BATCONG_QUABAO_DNA_V1.1.md` (byte nguyên), `docs/DNA_PROPOSALS_20261122.md`, `docs/DNA_CONFORMANCE_QC_20261122.md`, các bản `docs/*_before_*`, `docs/ARCHITECTURE.md`/`COMPONENTS.md` (lý do thiết kế), `run.json` của các lượt cũ.

## 3. Trước / sau

**W1**
- Thẻ 01. Trước: "Chỗ thiết kế cố ý làm khác một mục DNA thì ghi rõ là lựa chọn và lý do." Sau: chỉ được chọn khác ở chỗ chính DNA cho phép chọn, ghi mã mục cho phép và lý do; khác phần bắt buộc không phải lựa chọn, không làm đúng được thì dừng hỏi chủ dự án (WORKFLOW §1).
- ADAPTER C.9. Trước: "chỗ nào khác thì ghi là lựa chọn và lý do". Sau: khác chủ thể hay bỏ vế bắt buộc không phải lựa chọn; chỉ chọn khác ở chỗ DNA cho phép (ghi mã); không làm đúng được thì dừng (A.7).
- ADAPTER E. Trước: "Nếu thiết kế đã chọn khác đoạn DNA (ghi là lựa chọn trong `## DNA`), giữ lựa chọn của thiết kế." Sau: chỉ giữ lựa chọn ở chỗ DNA cho phép; khác phần bắt buộc thì không tự chọn bên nào, dừng (A.7).

**Ba điểm nhỏ**
- A.2. Trước: "DNA: chọn **2–3** đặc tính hợp bối cảnh". Sau: trích nguyên câu DNA, ghi là gợi ý, không phải số lượng; không đếm.
- C.10. Trước: "Vật chứng lật bài và lượt gieo | `DNA-04`, `I-1`". Sau: "Cơ sở thắng/thua dễ hiểu: cú lật dựa vào gì, gieo ở đâu"; vế riêng của `DNA-04` chỉ áp khi `DNA-04` kích hoạt hoặc IDEA đòi.
- F.3. Trước: "`trả` = đủ, `bỏ quên` = thiếu" (rơi mức giữa). Sau: `trả` = đủ (trả đủ) · `một phần` = một phần (trả một phần) · `bỏ quên` = thiếu (chưa trả); dòng `một phần`/`bỏ quên` có mã (như thẻ 03 mục 8, thẻ 07 mục 10). Nhãn kỹ thuật giữ nguyên vì `GENERAL_QC.md` §0 bước 3b và `gate.py` chỉ nhận `trả / một phần / bỏ quên`.

**W2 (bước 7).** Kiểm: bước 7 nạp `script_qc` = DNA V1.2 + QC V1.4 + ADAPTER (`dna.py files`); thẻ 07 mục 5 trỏ "phần 'QC kịch bản'" (adapter không có tên mục đó); ADAPTER F.4–F.5 trỏ thẻ 03 "Đối chiếu DNA" mà bước 7 không đọc; lời giao việc bước 7 không có chỉ mục mục. Sửa tối thiểu: thẻ 07 mục 5 trỏ đúng mục F và mục "Đối chiếu DNA" của thẻ 03 (áp lên cảnh đã viết, trong các bảng lớp 2 sẵn có); runner in chỉ mục cho bước 7 và kiểm bước 7 đã đọc trọn thẻ 03. Không thêm agent, bước, vòng QC, bảng hay cổng.

## 4. Kiểm kỹ thuật

- `python -B -I -m unittest discover -s tests`: **73/73 đạt** (68 cũ, 5 mới). Trước khi sửa test: 27 lỗi, đều do test ghim V1.1 (22 ở mẫu báo cáo trích dòng đầu V1.1, 5 ở đường dẫn/mã băm/chỉ mục bước 7).
- Test đã đổi: mã băm/đường dẫn V1.2; test "DNA bị sửa thì từ chối" giờ sửa V1.2 (file đang nạp); mẫu báo cáo trích dòng đầu của file DNA mà manifest nạp; test chỉ mục: bước 7 có, bước viết/sửa không.
- Test mới: V1.1 và QC V1.4 đúng mã băm và không bước nào nạp V1.1; trích đoạn mang nguyên văn P1/P3/P4 và `4` không còn nuốt module; `bind` luôn mang `5.0`; bước 7 phải đọc thẻ 03; báo cáo trích dòng đầu V1.1 không mở cổng lượt chạy V1.2, trích V1.2 thì mở.
- `dna.py lint-shared` OK (13 file dùng chung); `dna.py resolve BATCONG_QUABAO` mã 0; `files` mọi bước trỏ V1.2; `bind` thử trên r020 (chỉ đọc) mã 0.
- sha256 không đổi: V1.1 `d11f842d…ac10`, QC V1.4 `2cc1a22e…88bc`. Không file nào trong `runs/` đổi.

Giới hạn: test chỉ chứng minh cấu trúc, đường nạp và nguyên văn tới đúng chỗ. Chưa có lượt model nào chạy trên V1.2; chưa biết người viết/người kiểm có làm đúng P1 ("ngay trước mặt") hay W1 (dừng thay vì ghi "lựa chọn") không.

## 5. Chốt F.5 (chủ dự án, 22/11/2026, cùng ngày)

Chủ dự án chọn nới F.5 có điều kiện. Không lượt chạy nào đã dùng V1.2, nên sửa thẳng câu trong V1.2 và cập nhật mã băm (`6fcb6fed…` → `16863a58…`).

| Chỗ | Trước | Sau |
|---|---|---|
| DNA V1.2 `6` (đoạn "Cách đọc ma trận"), một câu | "các module ở cột … là hướng áp dụng cho dạng đó." | "… là hướng ưu tiên cho dạng đó, không phải danh sách bắt buộc máy móc; không chọn một module chủ đạo thì thiết kế phải giải thích lý do." Các câu khác của đoạn (Tầng 1 bắt buộc cấp toàn truyện, module đã chọn làm đủ, truyện lai, không suy ra `DNA-02`, không làm mềm module đã kích hoạt) giữ nguyên |
| ADAPTER C hàng 6 | "Dạng truyện → module" | thêm "(module chủ đạo nào không chọn: lý do)" |
| ADAPTER F.5 "Chọn module" | module chủ đạo không diễn = lệch mục `6`; câu bắt buộc gồm "cột chủ đạo của `6`" | module chủ đạo là hướng ưu tiên; ghi lý do của thiết kế (hoặc "không ghi lý do") rồi xét bằng nội dung việc bỏ có làm thiếu cơ chế Tầng 1 hay hụt lời hứa cảm xúc không; module đã chọn làm đúng DNA V1.2; câu bắt buộc chỉ còn Tầng 1 của `I-2` |
| ADAPTER "Phân loại phát hiện lớp 2" | "…; module chủ đạo của dạng truyện không được diễn → `phải sửa`" | tách dòng: vế module đã kích hoạt bị bỏ/thay → `phải sửa` (giữ nguyên); không diễn module chủ đạo → `phải sửa` **chỉ khi** thiếu cơ chế Tầng 1 hoặc hụt lời hứa; không gây hụt → `lựa chọn sáng tạo` với lý do (hoặc ghi rõ thiết kế không nêu lý do) |

Không đổi: Tầng 1, quy tắc module đã kích hoạt (`5.0`, F.5 dòng vế), `DNA-06.1`, `DNA-02`, thẻ 03, `STATUS_AND_GATES.md`, `gate.py`. Test: 73/73 đạt (test trích đoạn `6` kiểm thêm hai câu mới và câu Tầng 1). Giới hạn: thiết kế không ghi lý do mà việc bỏ không gây hụt thì không đóng cổng (đúng luật đã chốt: chỉ `phải sửa` khi gây hụt); người kiểm chỉ ghi lại việc thiếu lý do. *(Đã thay bằng mục 5b.)*

### 5b. Thiếu lý do (chủ dự án, 22/11/2026, lần chốt cuối)

| Chỗ | Trước | Sau |
|---|---|---|
| ADAPTER F.5 "Chọn module" | ghi lý do hoặc "không ghi lý do" | thêm: lý do hợp lệ nói được vì sao truyện này không cần module đó (theo IDEA hoặc trục xung đột thực tế); chỉ ghi "lựa chọn"/"không cần" mà không nói vì sao = không ghi lý do |
| ADAPTER "Phân loại phát hiện lớp 2", dòng module chủ đạo | không gây hụt → `lựa chọn sáng tạo` (kể cả khi thiếu lý do) | ba trường hợp: gây hụt → `phải sửa` (như cũ); không gây hụt nhưng thiếu lý do hợp lệ → `phải sửa` (`Hụt: 6`, câu §6 "phải giải thích lý do"), cách sửa là bổ sung lý do vào `## DNA` trước khi chuyển bước, không đòi thêm module; có lý do hợp lệ và không gây hụt → chấp nhận, `lựa chọn sáng tạo` |

Dùng nhãn và cơ chế cổng sẵn có (`phải sửa` đóng cổng cho tới `đã sửa`); không thêm luật, bảng, agent hay vòng QC. Module chủ đạo không thành bắt buộc: cách sửa chỉ là thêm lý do. Test: 73/73 đạt; DNA V1.1, V1.2, QC V1.4 không đổi mã băm; `runs/`, `.gate/` không đổi.

## 6. Còn lại

- Lượt chạy cũ (r020) nếu được chạy tiếp bước 5/8 sẽ nhận trích đoạn V1.2, vì `bind` đọc manifest hiện hành; cổng của nó vẫn đối chiếu dòng đầu V1.1 trong `run.json` của nó.
