# Báo cáo sửa lỗi sau P4 — 05/12/2026

Phạm vi: lỗi 1–3 của `docs/p4/BAO_CAO_P4_20261205.md`, Performance Map, context. Sáu DNA không đổi (so byte với `docs/checkpoint_p4_20261205/genres`: giống hệt). Không merge vào main. Checkpoint trước sửa: `docs/checkpoint_p4_20261205/`; sau sửa: `docs/checkpoint_p5_20261205/`.

## Đã sửa (nguyên nhân gốc, không thêm bước, vòng hay file)

| Lỗi | Nguyên nhân tìm thấy | Sửa |
|---|---|---|
| 1. DNA khác lấn DNA chính | Định nghĩa vai trò không nói DNA chính giữ gì; "đồng chi phối" chỉ nói "cốt lõi như DNA chính"; một kết quả IDEA đòi (kẻ ác trả giá) bị đọc thành một lõi. Mục `DNA-USE` không có cột tập nên người viết không nhận nguyên văn (T2, T3, T5, T6, T7). | `WORKFLOW.md` §1b: DNA chính giữ **xương sống** (hook, nguồn kỳ vọng chính, cao trào, giải tỏa); đồng chi phối thực hiện qua/cạnh xương sống; một kết quả là chức năng → bổ trợ. Thẻ 01 dựng xương sống trước, tự hỏi bằng phép bỏ, không tỷ lệ. Thẻ 02 lập ngân sách từ xương sống. `GENERAL_QC` §0 kiểm xương sống (G1). `DNA-USE` thu hẹp về mục cảnh phải làm; `tools/dna.py lint-use` + runner sửa một lượt + cổng đóng khi mục không tới tập nào. |
| 2. Thể loại chưa có DNA bị hạ vai trò | Phép thử lớp vỏ "thay đi" bị làm bằng một biến thể cùng thể loại ("thay vụ án bằng bí mật khác"); thể loại chưa có DNA không có phép thử nên rơi xuống lớp vỏ. | Xếp vai trò từ bản chất IDEA **trước** khi xét có DNA; phép **bỏ hẳn** (thay bằng yếu tố trung tính). Thẻ 03: người kiểm xếp chính/đồng chi phối mà intake xếp thấp hơn → `cần xác minh` (quyết định chủ dự án). |
| 3. QC bỏ lọt lỗi logic | Người kiểm thấy lỗ hổng nhưng chấm `lựa chọn sáng tạo` vì "hợp lý"; G8 lấy mẫu `mechanics.md`; nhận lời giải thích của người viết. | G4 **phép người xem hoài nghi** cho mỗi kết quả quyết định: nguyên nhân phải có trên màn hình từ trước khi nguy cơ xuất hiện; phương tiện xuất hiện đúng lúc dùng là chưa gieo; `hidden` có gieo vẫn hợp lệ (twist công bằng giữ nguyên). G8 bảng đối chiếu **mọi** mục `mechanics.md` với mọi tập nó chi phối, kể cả hồi tưởng. `lựa chọn sáng tạo` không dùng cho lỗ hổng nguyên nhân quyết định. |
| Map | T3: 48/82 cảnh có Map, ~119 từ/khối (đúng ngưỡng); tỷ lệ 80–104% do cảnh rất ngắn (~82 từ/cảnh). Lặp: 20% dòng EXIT nói lại Meaning/PURPOSE; `Don't play` 7% số từ, nhiều câu là Meaning phủ định. Không phải do dữ liệu cơ chế. | Cảnh ngắn cùng đơn vị: một khối, `covered by ScM`; EXIT không nói lại Meaning, không chép trạng thái vật/cơ chế đã có; `Don't play` không nói lại Meaning; tỷ lệ toàn phim chỉ là chỉ báo. Không đặt trần chữ. |
| Context | 493k = phiên QC giữ ~233k nạp (2 DNA toàn văn, chuẩn, thiết kế) + đọc kịch bản/Map + ~82k token suy luận và báo cáo của chính nó; các lần kiểm lại nối tiếp phiên. Đỉnh 493k do một vòng kiểm thừa: lỗi `gate.py` không nhận chỗ sửa trích từ Map. | Sửa phạm vi Map trong `gate.py`; lần kiểm lại chỉ nhận phần FIX-LOG của mình (T3: 17,2k → 10,8k ký tự). Phần còn lại là cấu trúc (DNA toàn văn cho người kiểm theo chỉ thị); không cắt. |

Kiểm tự động: 191 test `OK` (thêm 5: lint-use, cổng, phạm vi Map, FIX-LOG); so prompt một-DNA với runner trước đa DNA: 84 phép so, 0 khác; `lint-shared OK`.

## Kiểm nghiệm có mục tiêu

| Lượt chạy | DNA và vai trò | Cổng (`tools/gate.py`, nguyên văn) | Chi phí · đỉnh context |
|---|---|---|---|
| T5 `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\p5-t5-dinang-codinh` | DI_NANG chính · TRINH_THAM đồng chi phối (chưa có DNA) · BCQB bổ trợ | Runner: `STOP: DNA not loaded for TRINH_THAM (co-dominant, rc=3)` | $1,20 · 90k |
| T6 `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\p5-t6-dinang-bienhinh` | DI_NANG chính · BCQB bổ trợ (P4: đồng chi phối) · SINH_TON bổ trợ (P4: vỏ) | `OPEN (design) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/design-recheck-3.md` | $47,01 · 451k (P4 $24,47 · 369k) |
| T7 `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\p5-t7-xuyenkhong` | XUYEN_KHONG chính · BCQB đồng chi phối, qua xương sống | `OPEN (design) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/design-recheck-1.md` | $30,85 · 401k (P4 $26,18 · 397k) |
| T3 QC lại kịch bản cũ, 4 lần `runs\p5-t3-qc…qc4` | như P4 | chỉ chạy bước 7 (không mục mang sang, không sửa) | $7,3–8,3/lần · 435–456k (P4 s7: 429k) |

**Kết luận của người kiểm (tách với cổng):** T5 dừng đúng, lý do từ IDEA và phép bỏ hẳn. T6: người kiểm độc lập xếp vai trò khớp pipeline (P4 lệch); xương sống thuộc Dị năng; chặn ở thiết kế hai lỗ hổng nguyên nhân quyết định (lối vào tủ K8, phạm vi cầu K9), sửa xong mới mở. T7: người kiểm khớp vai trò, xác nhận xương sống Xuyên không (cao trào là cuộc kiểm toán bằng phương pháp 2026); bắt mối đe dọa trung tâm thiếu nguyên nhân (O1); "cảm giác sống trong thế giới cũ" — lời chê chính của P4 — nay là mục O10 chuyển cho QC kịch bản. T3 (lỗi đã biết): bản chữ cuối, 2/2 lần bắt cống thoát khí và −76°F/−41°F là `phải sửa` (P4: 0/2), thêm lỗi cùng loại mà P4 lọt (loa, máy ghi băng chỉ xuất hiện lúc dùng; pizza "mua tối qua"; thư không địa chỉ được quận trả lời). **Lọt 4/4:** lộ trình kiếp trước Anoka → hầm trái M3. Lần 2 (bản chữ có kẽ hở "trước kết quả") còn chấm cống thoát khí là `lựa chọn sáng tạo` → đã sửa chữ; kết quả giữa các lần chạy có dao động.

## Còn mở, chưa kiểm

- Map: luật mới chỉ thấy tác dụng ở phim viết mới; chưa đo. Tác dụng của xương sống lên kịch bản (không chỉ thiết kế) chưa đo. T6/T7 chưa viết tập; chưa có người đánh giá độc lập ngoài người kiểm bước 3.
- Chi phí thiết kế tăng khi QC chặt hơn (T6 gấp đôi). Đỉnh context không giảm đáng kể: nguyên nhân là nạp toàn văn hai DNA và suy luận của chính phiên kiểm.
- Lỗi suy luận ngầm qua nhiều tập (Anoka) chưa bắt được; QC là một lượt AI, không bảo đảm bắt mọi lỗi.
- Chưa kiểm video, biểu hiện diễn xuất, thời lượng thật.

Tiếp theo: kiểm nghiệm bằng một kịch bản mới thực tế (chạy đủ phim).

```
explorer "D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\p5-t6-dinang-bienhinh"
```
