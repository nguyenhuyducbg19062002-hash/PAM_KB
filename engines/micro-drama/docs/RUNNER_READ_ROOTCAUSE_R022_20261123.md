# r022: hai lần runner dừng vì "chưa đọc trọn tài liệu" — nguyên nhân gốc và sửa (23/11/2026)

Phạm vi: chỉ `tools/run.py` và `tools/readcheck.py` (cộng test). Không sửa DNA, ADAPTER, thẻ bước, luật QC, kịch bản r022. Bản trước sửa: `docs/before_preload_fix_20261123/`.

## 1. Hai lỗi, truy từ bản ghi công cụ (session transcript) của chính hai lần gọi

| Lần dừng | Bằng chứng | Điều thực sự xảy ra |
|---|---|---|
| Viết tập 16–20 (session `ea9d7720`): DNA 157/567 dòng | Thứ tự công cụ: Read WORKFLOW, ADAPTER (đủ), 15 tập trước, **Write ep16…ep20**, rồi mới Read DNA `limit=62` và `offset=440 limit=95` | Người viết **viết xong cả lô trước**, sau đó mới đọc lấy lệ hai đoạn DNA. Lời giao việc đã có đoạn DNA nguyên văn gắn với từng tập (`dna.py bind`), nên mô hình coi như đủ. Cùng lời giao việc, lần gọi lại (session `6e73ba37`) đọc DNA 1–361 và 361–568 **trước** khi viết. Tức là: tuân thủ thứ tự "đọc trước" là ngẫu nhiên, không được bảo đảm. |
| QC kịch bản (session `9e1a14d5`): thẻ 03 0/46 dòng | Người kiểm đọc đủ 5 file chuẩn bằng Read, rồi dùng **Grep** `Đối chiếu DNA -A…` trên `03-design-check.md` | Thẻ 07 mục 5 và ADAPTER mục F bảo người kiểm "đọc mục Đối chiếu DNA của thẻ 03"; người kiểm làm đúng bằng Grep và lấy đúng mục đó. `readcheck` chỉ tính kết quả công cụ **Read**, còn `required_reads` lại đòi **cả file 46 dòng** → báo 0/46. Cùng kiểu lỗi ở r021 (27/46 khi dùng Read có offset). |

## 2. Nguyên nhân gốc (không phải một lỗi, mà hai khiếm khuyết của cơ chế)

1. **Kiểm sau, không nạp trước.** Runner chỉ *dặn* mô hình đọc, rồi *kiểm sau khi cả lượt đã xong*. Nếu thiếu, cả lô viết hoặc cả báo cáo QC (tốn 2–5 USD, 5–13 phút) đã sinh ra trong ngữ cảnh thiếu tài liệu, rồi bị bỏ hoặc phải xin ngoại lệ. Lô 16–20 lần đầu thật sự được viết khi chưa đọc DNA.
2. **Yêu cầu của thẻ và yêu cầu của bộ kiểm lệch nhau.** Thẻ cho phép đọc một mục (Grep/Read có offset) nhưng bộ kiểm đòi toàn file bằng Read. Không phải bộ kiểm ghi nhận sai: Grep đúng là không đưa nguyên văn cả file vào ngữ cảnh và không nên được tính là đã đọc. Cũng không phải do nội dung bị cắt hay file không được cấp: các file đều có, đọc được.

Đã loại trừ: tài liệu không được cấp (các file nằm trong `required_reads` và trong lời giao việc), lệnh Read lỗi (không có `ERR`), nội dung bị cắt (DNA 567 dòng đọc đủ ở các lần khác, chia hai lần Read vì giới hạn token của công cụ).

## 3. Sửa

`tools/run.py` — **tiền nạp có xác minh trước khi giao nhiệm vụ** (`Runner.preload`, bọc quanh mọi lần gọi có `need`):

1. Phiên mới nhận lời giao *chỉ để nạp*: danh sách lệnh `Read(file_path, offset, limit)` do runner tính từ số dòng thật của từng file (mỗi lần ≤ 250 dòng, tránh bị cắt theo giới hạn token). Cấm viết/sửa file.
2. Runner dùng `readcheck.gaps()` trên bản ghi Read: còn dòng thiếu hay file đã khác phiên bản thì **resume cùng phiên** và yêu cầu đúng các đoạn thiếu (tối đa 3 vòng).
3. Chỉ khi đủ 100% mới giao nhiệm vụ thật **vào cùng phiên đó** (kèm ghi chú: file đã được nạp và xác minh). Nếu vẫn thiếu sau 3 vòng: dừng **trước** khi viết bất cứ file truyện nào.
4. Kiểm sau lượt (`verify_reads`) giữ nguyên làm lưới an toàn (bắt trường hợp nén ngữ cảnh làm mất phần đã nạp). Chuỗi bản ghi của phiên (kể cả các lần nạp) lưu ở `state.json["chains"]` để lần `--resume` kiểm lại tính đúng.

`tools/readcheck.py` — thêm `gaps()` (liệt kê đoạn dòng thiếu); `check()` giữ nguyên, Grep vẫn **không** được tính.

Điều không đổi (theo yêu cầu): vẫn bắt DNA toàn văn ở mọi bước có trong `load_at`; không có đường tắt niêm phong; đoạn DNA gắn từng tập (`dna.py bind`) vẫn là trích đoạn bổ sung chứ không thay bản đọc toàn văn; runner không và không thể tự ghi dấu "đã đọc" — bằng chứng chỉ là kết quả công cụ Read trong bản ghi của phiên. Thẻ 03 (46 dòng) giờ được nạp toàn bộ ở bước 7, rẻ, không cần đổi thẻ 07 hay ADAPTER.

## 4. Kiểm tra (không gọi mô hình thật)

- `tests/test_tools.py`: 79 → 87 test, tất cả đạt; `dna.py lint-shared` OK.
- `ReadCoverage`: Grep không tính là đọc; `gaps()` ra đúng khoảng thiếu.
- `PreloadMechanism` (runner thật + `claude` giả ghi bản ghi stream-json): (a) nạp đủ → mới giao nhiệm vụ, nhiệm vụ nằm cùng phiên, có ghi chú runner; (b) lần nạp đầu bị cắt ở 62 dòng (đúng kiểu r022: thiếu 63–567) → được sửa bằng lần resume đúng đoạn thiếu **trước** nhiệm vụ; (c) mô hình không chịu đọc → dừng sau 1+3 lần nạp và **không có lần giao nhiệm vụ nào**; (d) lần `--resume` kiểm lại tái dùng bản ghi nạp cũ; (e) bước không có yêu cầu (intake) không đổi; (f) kế hoạch Read phủ mọi dòng, mỗi lần ≤ 250.
- Giới hạn: test dùng `claude` giả; chưa chứng minh mô hình thật luôn làm theo danh sách Read (nhưng nếu không làm, runner dừng trước khi tốn nhiệm vụ). Chưa chạy lại agent thật nào sau sửa.

## 5. Tiếp tục r022 mà không chạy lại toàn bộ (đề xuất, chưa thực hiện)

Mọi mốc `.done` của bước 0–6 còn nguyên; cổng thiết kế vẫn OPEN; 26 tập và `draft-1/` đã đóng băng. Chỉ bước 7 chưa xong. Cách làm:

1. Chuyển `qc/script-qc.md` (báo cáo chưa niêm phong, của lần gọi bị bỏ) và `RUNNER-STOP.md` ra thư mục hồ sơ ngoài lượt chạy, để người kiểm mới không đọc được; ghi vào `RUN-NOTES.md`.
2. Chạy lại **đúng lệnh runner cũ**: bỏ qua bước 0–6, vào thẳng `s7-script-qc` với tiền nạp mới (người kiểm mới), rồi sửa → kiểm lại → xuất như thường lệ. Ước tính 12–25 USD cho phần còn lại (bước 7, 8, 8b, 9).
3. Rủi ro đã biết, không liên quan đợt sửa này: ghi chú r021 cho thấy cổng `script` có thể đóng vì lỗi định dạng liên kết `R#↔O#` trong báo cáo kiểm lại; nếu xảy ra, dừng và hỏi chủ dự án.
