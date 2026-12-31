# Báo cáo hoàn tất giai đoạn 3 — tối ưu pipeline (06/12/2026)

Tiếp nối `docs/BAO_CAO_TRIEN_KHAI_A_F_20261206.md`. Quyết định D1–D10 của Owner ghi ở `docs/OPEN_ISSUES.md` §2. Vấn đề còn mở, đã phân loại lại: `docs/OPEN_ISSUES.md` §1. Checkpoint: `docs/checkpoint_post_audit_impl_20261206/`.

## 1. Lỗi còn hiệu lực: nguyên nhân gốc và lớp sửa

| Nhóm lỗi | Nguyên nhân gốc | Sửa ở lớp |
|---|---|---|
| Logic chéo: luật × hồ sơ × tuổi × thời gian × trạng thái | Người kiểm so bảng với tập (khớp chữ) chứ không tính điều suy ra | `GENERAL_QC.md` §2 dòng `Tự nhất quán:` có phép tính, và "điều suy ra": mốc quá khứ có ngày → tuổi, trạng thái, nơi ở của từng người; luật giới hạn áp cho mọi người nó chạm, kể cả ngoài trang. G8 dẫn chiếu. Thẻ 01: Facts có tuổi suy ra và người chịu luật ngoài trang |
| Nhân vật trung tâm bị người khác hay thủ tục làm thay ở bản lề đã hứa | Phép 1 §1b cho `một phần` đi qua như mục nên sửa | §1b: bản lề do IDEA hay DNA hứa mà `một phần` hoặc `hụt` → `phải sửa`. Người giúp được phép; lựa chọn hay hành động quyết định phải của nhân vật trung tâm |
| QC dùng `lựa chọn sáng tạo` để cho qua lỗi | Định nghĩa mở; không có kiểm máy | Một nguồn quy định (`STATUS_AND_GATES.md` §1): không dùng cho lời hứa chỉ trả `một phần`/`bỏ quên`, bản lề bị làm thay, tác dụng phụ làm mềm của một lần sửa. `gate.py` từ chối dòng `lựa chọn sáng tạo` có ghi `Hụt:` |
| Lớp 2 chấm `đủ` khi chỉ liệt kê cơ chế có mặt (lệch cường độ không ai thấy) | Bảng hỏi "mục có mặt không", không hỏi "người xem có nhận tác dụng DNA khai không" | `GENERAL_QC.md` §0 "Nhiều DNA": dòng cốt lõi DNA chính và đồng chi phối ghi `Tác dụng DNA khai → cảnh người xem nhận`; ô trống hay tác dụng thuộc DNA khác → `một phần` (thêm sau T3) |
| Runner: người kiểm không tự kiểm hình thức báo cáo; đọc được lượt chạy khác; vòng sửa thiết kế không có bản sao | Quyền công cụ quá hẹp ở chỗ cần, quá rộng ở chỗ không cần | `gate.py lint-report` (chỉ đọc) là lệnh Bash duy nhất người kiểm được chạy; Read mọi `runs/` khác bị chặn; runner sao lưu thiết kế trước bước 4; `bind --loaded` trỏ số dòng thay vì dán lại DNA đã nạp toàn văn |

Không thêm bước, agent, vòng QC hay file vận hành. Không có quy tắc riêng cho Zoe, Preston hay phim nào. Bỏ: bảng vai trò tự dựng ở thẻ 07, catalog ở bước 7, bảng sổ khoản trả liệt kê cả dòng khớp.

## 2. Kiểm thử có mục tiêu (mỗi cấu hình một lần)

| Test | Kết quả | Đánh giá |
|---|---|---|
| T1b — bước 0, IDEA không có bất công (`runs/t1b-no-injustice/`, IDEA do AI viết) | SINH_TON_TAN_THE chính, HE_THONG đồng chi phối, BCQB **không nạp** | PASS |
| T2c — bước 3 trên thiết kế r037 (`runs/t2c-r037-design/`) | Sửa cục bộ, 3 `phải sửa`; `lint-report design-check: 0 problem(s)`; 57 KB | Bắt luật nhiệt độ (O2) và **lỗi mới thật**: Rosa ngủ ngoài trời trái luật phơi nhiễm M2 (O3, cùng loại "luật áp lên người ngoài trang"). Không báo lỗi giả cho xe cứu hỏa của Rosa. **Vẫn lọt** tuổi Zoe (3/3 lần kiểm thiết kế) và Preston |
| T3 — bước 7 trên draft-1 r037 (`runs/t3-r037-script/`) | Sửa cục bộ, 5 `phải sửa`; `lint-report script-qc: 0 problem(s)`; 57,8 KB (r037: 84,4 KB) | Bắt: thời lượng 33,1/25–30; "Ortiz lost two toes" không nguồn; thiếu trích căn cứ Map; móc Ep20 – nhảy thời gian Ep21 (lỗ động cơ audit nêu); Bowman không được trả (cốt lõi BCQB `một phần`). Nhà kính không trở ngại vẫn là `lựa chọn sáng tạo` với lý do nêu rõ. Lớp 2 chấm HE_THONG, STTT `đủ`, "Lệch cường độ: không thấy" → dẫn tới luật tác dụng ở mục 1 |
| T3b — lặp T3 sau luật tác dụng lớp 2 (`runs/t3b-r037-script/`) | Sửa cục bộ, 3 `phải sửa`; `lint-report script-qc: 0 problem(s)`; 66,8 KB | Ô tác dụng được điền cho mọi dòng cốt lõi, kèm mã và câu thoại. Hai lỗi giữ nguyên (móc Ep20 – Ep21, Bowman); "two toes" giữ. Luật mới hạ STTT `C3` xuống `một phần` (Zoe tới mà không có nguyên nhân trên trang) và chỉ ra `A8` lệch. HE_THONG vẫn `đủ`, "Lệch cường độ: không thấy". Thời lượng 33,1 chuyển sang `kiểm ở bước sau` (khoảng ước tính 19,4–33,1 chứa đích). Chưa phân biệt được người kiểm dễ dãi hay r037 thật sự không lệch cường độ: cần một bản kịch bản lệch có chủ đích để đo |
| T4 — runner headless, phạm vi nhỏ nhất (`claude -p` thật qua `Runner.run_call`, vai người kiểm) | `lint-report` chạy được; Bash khác bị từ chối; Read `runs/r037-frozen-empire/input.md` bị chặn | PASS (đọc từ log JSONL, không dựa lời model) |
| Hồi quy | **198 OK**; `lint-shared` OK; `resolve` 6 DNA rc 0; `revalidate` r035–r037: không báo cáo cũ nào vi phạm luật `lựa chọn sáng tạo` mới | PASS kỹ thuật |

Bản lề bị làm thay: luật đã có nhưng T3 không có ca hỏng trực tiếp (phép 1 `đạt` toàn bảng); hiệu lực trên ca hỏng thật **chưa kiểm chứng**. T5, T6 không chạy: chưa cần thêm bằng chứng để quyết định, và Owner không cho chạy phim.

## 3. Chi phí và context

- T4 headless: 0,164 USD chi phí API quy đổi (không phải tiền thực trả).
- Agent thử trong phiên (không ghi USD), token xấp xỉ: T1b 91k, T2c 208k, T3 219k, T3b 324k.
- Báo cáo QC kịch bản ngắn hơn khoảng 32% (57,8 KB so với 84,4 KB). `bind` lô Ep7 r037: 70.275 → 47.951 byte.

## 4. PASS kỹ thuật và chất lượng chưa kiểm nghiệm

PASS kỹ thuật: test, lint, gate, quyền runner, chọn DNA ở IDEA không bất công. Chưa kiểm nghiệm: chưa có kịch bản nào viết theo luật mới; chưa có video, diễn xuất, thời lượng thật; QC vẫn cùng một model tự chấm. Cổng mở không có nghĩa kịch bản hay.

## 5. Nghiệm thu của Owner

Owner duyệt kết thúc giai đoạn 3 ở cấp triển khai và kiểm thử kỹ thuật (06/12/2026). **Hoàn thành triển khai kỹ thuật, chưa nghiệm thu chất lượng kịch bản thực tế.** O1–O11 giữ mở, chuyển sang kiểm nghiệm ở giai đoạn 6. Không thêm quy tắc, không chạy phim, không merge main. Nhiệm vụ tối ưu pipeline kết thúc tại đây; giai đoạn kế tiếp là 4 (GEPA IDEA LAB — DNA).
