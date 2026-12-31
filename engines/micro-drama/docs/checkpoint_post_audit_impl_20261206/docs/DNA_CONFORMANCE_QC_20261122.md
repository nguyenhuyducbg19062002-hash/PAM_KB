# QC thiết kế kiểm việc làm đúng DNA — 22/11/2026

Tiếp theo `DNA_APPLICATION_AUDIT_20261122.md`. Nguyên tắc chủ dự án chốt: DNA đã duyệt là chuẩn bắt buộc. Workflow và QC không diễn giải khác, không nới, không thay. DNA có chỗ mâu thuẫn hay không hợp lý thì báo cáo, đề xuất sửa DNA và chờ duyệt.

Không audit lại. Không chạy model. Không sinh lại r020. Không sửa DNA V1.1, V1.4, `runs/` hay `.gate/`.

## 1. Đã sửa

| File | Sửa gì |
|---|---|
| `workflow/stages/03-design-check.md` | Bước đọc 4: tự xác định phần DNA phải áp và phần truyện chọn từ IDEA + DNA, trước khi đọc `## DNA`. Bước đọc 5: nhãn "lựa chọn / tương đương / đúng IDEA" không hợp thức hóa chỗ lệch. Mục mới **"Đối chiếu DNA"**: bốn câu, mỗi câu dựa trên nguyên văn có mã mục; cách phân loại; DNA chưa rõ → `cần xác minh`. Mục kiểm lại: mục lệch DNA chỉ `đã sửa` khi thiết kế làm đúng vế đã trích |
| `genres/BATCONG_QUABAO/ADAPTER.md` F.4 phép 1 | Bỏ câu "đồng minh… làm cú chuyển thế không phải lỗi" và câu "chỉ hỏi bản lề… như IDEA giao". Thay bằng: so với chủ thể `DNA-06.1`; `3.4`, `4` ví dụ 1 và `DNA-07.2` không được dùng để thay chủ thể đó |
| `genres/BATCONG_QUABAO/ADAPTER.md` F.5 (bảng DNA sẵn có) | Dòng "Module đã kích hoạt" tách thành: **chọn module** (theo `6`; ghi bắt buộc phải chỉ ra câu DNA) và **từng vế** (`mã · nguyên văn · sự kiện thiết kế · khớp / lệch`). Thêm ví dụ cách đọc `DNA-02.2`. Phân loại lớp 2 thêm một dòng |
| `tools/run.py` `header` | Bước 3 nhận chỉ mục mục DNA (mã và dòng), giống bước 1–2, để người kiểm đọc và trích đúng dòng. Người kiểm không có Bash nên không tự gọi được `dna.py` |
| `tests/test_tools.py` | +1 test: lời giao việc bước 3 có chỉ mục; bước viết và bước 7 không có |
| `docs/DNA_PROPOSALS_20261122.md` | Mới: P1–P4, đề xuất sửa DNA chờ duyệt |

Bản trước khi sửa: `docs/03-design-check_before_dnacheck_20261122.md`, `docs/ADAPTER_BCQB_before_dnacheck_20261122.md`.

Không đổi:
- Cơ chế trích nguyên văn ở bước 1, 2, 5, 8 (`dna.py sections|excerpt|bind`, cột `DNA (mục)`, `bound_dna`, `must_fix_eps`).
- `GENERAL_QC.md`, `STATUS_AND_GATES.md`, `gate.py`, thẻ 07.
- Không thêm bảng, agent, vòng QC, trạng thái hay tiêu chí cảm xúc nào.

## 2. QC bắt sai lệch DNA bằng cách nào

- Người kiểm lập phần (b)(c) của `## Bản đồ lời hứa` từ IDEA và DNA, trước khi xem `## DNA` của người viết. Phần đó gồm phần DNA phải áp và phần truyện chọn.
- Ở bảng DNA, mỗi vế của module đã kích hoạt là một dòng. Mỗi dòng đặt **nguyên văn vế** cạnh **sự kiện thiết kế**.
- Lệch là lệch, dù người viết ghi "lựa chọn" hay người kiểm thấy cách khác "tương đương". Mục lệch là `phải sửa`, ô *Phát hiện* ghi `Hụt: <mã mục>` (đã có sẵn trong `STATUS_AND_GATES.md`). Cổng đóng cho tới khi thiết kế làm đúng vế đó, hoặc bỏ kích hoạt phần đó khi DNA cho phép.
- Chỗ DNA tự mâu thuẫn hay chưa rõ thì ghi `cần xác minh`, chờ chủ dự án quyết. Cổng đóng, nên vấn đề lên tới chủ dự án thay vì bị người kiểm tự chọn cách đọc.
- Bằng chứng là sự kiện thiết kế. Đủ mã mục hay đủ từ khóa không chứng minh vế nào được làm. `gate.py` không kiểm phần này.

### Dò tay trên r020

Đây là dò tay để xem quy tắc mới áp vào đâu. Không phải một lượt QC, không niêm phong.

| Vế nguyên văn | Thiết kế r020 | Kết quả theo quy tắc mới | QC cũ đã ghi |
|---|---|---|---|
| `DNA-02.2` "người hùa chêm lời cay độc mang tính giai cấp" | C1 bước 5: Denise giật thẻ, Boyd chặn và đẩy Ruth đi. Hồ sơ cho giọng thủ tục. Không có câu nào | lệch; dính bẫy `DNA-02.6` thứ hai → `phải sửa` | bảng DNA ghi "người hùa chặn/giật thẻ", không bẫy |
| `DNA-02.2` "đám đông xung quanh xì xào đồng thuận" | "the donors look away"; `## DNA` mục 5: "look away rather than jeer" | lệch (ADAPTER F.5 ghi rõ quay đi không tương đương) → `phải sửa` | "nhà tài trợ quay mặt… đúng IDEA". IDEA chỉ ghi "trước mặt mọi người" |
| `## DNA` mục 6 "Tier 1 also requires DNA-02" | — | không câu DNA nào bắt buộc `DNA-02` (I-2 chỉ liệt kê cơ chế; dạng 2 và 5 ở `6` không có `DNA-02`) → nhãn biến tùy chọn thành bắt buộc → `phải sửa` | không ghi |
| `DNA-06.1` "nhân vật chính ra tay chặt đứt" | "Cut: Eleanor (lease, fund), Okafor (authority)" | lệch, hoặc `cần xác minh` nếu chưa rõ việc Emily đưa họ tới (Ep17) có tính là "ra tay" không (P1). Không còn là `lựa chọn sáng tạo` | O9 `lựa chọn sáng tạo`, dẫn F.4, `3.4` và `DNA-07.2` |

Chưa kiểm: một người kiểm mới có thật sự làm như vậy không. Muốn biết phải chạy lại bước 3 trên r020. Lần này không chạy theo yêu cầu.

## 3. ADAPTER F.4 và DNA-06.1

**Có.** Bản cũ cho đồng minh thay vai trò mà `DNA-06.1` giao cho nhân vật chính, ở ba chỗ:
1. Ngay sau khi trích `DNA-06.1`, bản cũ ghi "đồng minh hay người có thẩm quyền bước vào làm cú chuyển thế không phải lỗi".
2. Bản cũ dẫn `3.4` và `4` ví dụ 1 làm căn cứ, nhưng hai câu đó nói việc khác:
   - `3.4` giao cho đồng minh "cung cấp nguồn tài nguyên quyền lực… hoặc xác nhận tính chính danh", không giao việc chặt.
   - `4` ví dụ 1 là mắt xích "chuyển thế", không phải "chặt điểm tựa". "Chuyển thế" và "chặt điểm tựa" bị gộp làm một.
3. Câu cuối bản cũ ("chỉ hỏi bản lề… như IDEA giao") đổi phép kiểm DNA thành phép kiểm IDEA. Khi IDEA không nói ai chặt, `DNA-06.1` không còn được kiểm. Người kiểm r020 còn thêm `DNA-07.2` (thái độ khi thi hành trừng phạt) để chấp nhận O9.

Đã làm: bỏ phần nới, chỉ áp nguyên văn. Không đổi nghĩa DNA. Bản thân DNA chưa thống nhất về chủ thể (`06.1` so với `06.2`–`06.4`). Phương án để chủ dự án chọn ở P1.

## 4. Kiểm kỹ thuật

- `python -B -I -m unittest discover -s tests`: **68/68 đạt** (67 cũ + 1 mới).
- `dna.py lint-shared`: OK. Thẻ 03 không có thuật ngữ thể loại.
- `dna.py resolve BATCONG_QUABAO`: mã thoát 0.
- sha256 của DNA và V1.4 không đổi.

## 5. Còn chờ chủ dự án

- **P1–P4** trong `DNA_PROPOSALS_20261122.md`.
- **W1, workflow (không phải DNA).** Ba câu vẫn cho thiết kế tự ghi lệch DNA là "lựa chọn":
  - thẻ 01 (phần thể loại): "Chỗ thiết kế cố ý làm khác một mục DNA thì ghi rõ là lựa chọn và lý do";
  - ADAPTER C.9: "chỗ nào khác thì ghi là lựa chọn và lý do";
  - ADAPTER E: "Nếu thiết kế đã chọn khác đoạn DNA…, giữ lựa chọn của thiết kế".

  Các câu này trái nguyên tắc mới. Bước 3 giờ không nhận nhãn đó, nên thiết kế sẽ bị trả về và tốn một vòng. Tôi chưa sửa vì yêu cầu giữ nguyên bước 1, 2, 5, 8. Đề xuất thay bằng: "không làm đúng được thì dừng, hỏi chủ dự án".
- **W2.** ADAPTER F dùng chung cho bước 3 và bước 7, nên F.4 và F.5 mới cũng áp ở QC kịch bản. Nhưng bốn câu "Đối chiếu DNA" chỉ nằm ở thẻ 03, và bước 7 không nhận chỉ mục mục. Có mở rộng sang thẻ 07 không?
