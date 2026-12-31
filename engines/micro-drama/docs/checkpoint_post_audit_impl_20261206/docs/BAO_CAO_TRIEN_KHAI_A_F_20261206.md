# Báo cáo triển khai A–F — 06/12/2026

Căn cứ: Owner phê duyệt triển khai kế hoạch A–F (audit 06/12/2026) kèm điều chỉnh. Kế hoạch: `docs/AUDIT_BO_SUNG_VA_KE_HOACH_20261206.md` §3–4.

Checkpoint:
- Trước triển khai: `docs/checkpoint_pre_audit_impl_20261206/`
- Sau triển khai: `docs/checkpoint_post_audit_impl_20261206/`

Mỗi checkpoint có `SHA256SUMS.txt`. Chưa merge, chưa commit.

## 1. Nguyên nhân gốc đã xử lý

| Mã audit | Nguyên nhân gốc | Sửa ở lớp | Thay đổi |
|---|---|---|---|
| B1.1 | Luật chọn DNA chính nghiêng về DNA của hook và câu kết | Thẻ 00, WORKFLOW §1b | DNA chính là nguồn kỳ vọng lớn nhất trên cả phim (hook, giữa, kết); hook hay kết riêng lẻ không quyết định |
| B1.2–1.4 | Luật "xương sống" xếp đồng chi phối dưới DNA chính; phép tự kiểm và QC chỉ hỏi một chiều | WORKFLOW §1b, thẻ 01/02/03, GENERAL_QC §0 | Thay bằng **bản đồ lời hứa theo vai trò**. Không phải quota; một diễn biến trả được nhiều lời hứa. Tự kiểm hai chiều. Ngân sách theo khoản trả đã hứa của mọi DNA chính và đồng chi phối. Cốt lõi của DNA đồng chi phối chỉ `đủ` khi khoản trả cảm xúc của chính nó tới người xem |
| B1.5 | Điểm QC 100 của BCQB bị đọc như điểm cả phim | GENERAL_QC §4 | Điểm lớp 2 ghi kèm mã DNA (`<MÃ> lớp 2: N/100`) |
| B2 | Câu "mọi kịch bản Micro Drama" của BCQB mang phạm vi toàn ngành | DNA (Owner duyệt) | Đổi thành "thuộc thể loại Bất công – Quả báo, ở mức tương ứng với vai trò của DNA này trong phim" |
| V1, V2 | Khoản trả hụt lời hứa; lệch có hệ thống về phía tiết chế | Thẻ 01/04/08, GENERAL_QC 3b/G6, PERFORMANCE_MAP | `Mức trả` nhỏ hơn lời hứa = `một phần`; khoản đã hứa không được xếp `lựa chọn sáng tạo`. G6 "lệch cường độ" xét cả hai chiều. Sửa khoản hụt bằng cách thiết kế lại cả chuỗi. Thứ tự cắt không bao giờ chạm vào khoản trả đã hứa |
| V3, B3 | Cơ chế bị thiết kế phòng thủ; giới hạn chỉ được xét riêng từng cái | Thẻ 01 mục 2b, GENERAL_QC §2 | Đếm ý tưởng khai thác khác loại (cột `Kind`). Thành quả được dùng tiếp (`State`). Xét tổng hệ giới hạn. Câu hỏi về khí chất nhân vật chính |
| V5, B4 | Lỗi nằm ngay trong thiết kế (bảng lệch với luật của chính nó), không ai kiểm | Thẻ 01 mục 9, GENERAL_QC §2 | Facts gồm dòng thời gian và luật thế giới; mỗi đại lượng phát biểu một lần. Kiểm thiết kế ghi các dòng `Tự nhất quán:`, phép tính được ghi ra (thêm sau T2) |
| V6 | Báo cáo QC thiên về tuân thủ cấu trúc, dài | Thẻ 03/07, GENERAL_QC | `## Trải nghiệm người xem` (3–5 vấn đề theo tác động) đứng đầu. Bảng chỉ ghi ngoại lệ (sổ, G8, module). Một bảng DNA cho cả phim. `gate.py lint-report` chỉ đọc, cho người kiểm tự sửa hình thức trước khi niêm phong |
| V7, B5 | Map dài và trùng kịch bản; số đo của các bên khác nhau | PERFORMANCE_MAP, perfmap.py | Chỉ WHY bắt buộc; PURPOSE, POWER, EXIT là tùy chọn. Bản xuất bỏ Basis và phụ lục nguồn. Ba số đo trên một bộ đếm (`estimate_runtime.performed`) |
| E5 | Người kiểm bước 7 không mở hai Map | run.py `map_reads` | Runner kiểm log; Map chưa đọc → gửi lại một lần, vẫn chưa đọc → dừng. Chạy lại trên log r037 thì bắt đúng Ep02, Ep06 |
| E1 | Không cảnh báo khi các lô viết vượt kế hoạch | gate.py runtime | Thêm "XU HƯỚNG VƯỢT", chiếu theo tỉ lệ của các tập đã viết |
| B6 | Chi phí cộng dồn qua `--resume` bị cộng hai lần; bị đọc như tiền thực trả | run.py, cost_report.py | Chi phí mỗi lượt = phần tăng của tổng phiên. Ghi "chi phí API quy đổi, không phải tiền thực trả". Thêm byte đọc theo nhóm |
| V8, V9 | Context: DNA bị dán hai lần; người viết đọc phim khác | dna.py bind, run.py, thẻ 04/05/07 | Xem mục 2 |
| — | gate.py không duyệt được hunk chỉ xóa chữ | gate.py `quote_in_hunk` | Hunk không có chữ mới thì so với vế cũ |
| V4 | Visual chưa có đường đi tới người viết và QC | Adapter mục C, thẻ 01, G6 | Xem mục 2 (F) |

## 2. Cấu phần: giữ / sửa / thay / hợp nhất / bỏ

| Cấu phần | Quyết định | Ghi chú |
|---|---|---|
| Luật xương sống (WORKFLOW, thẻ 01/02, GENERAL_QC §0) | **Thay** | Bằng bản đồ lời hứa theo vai trò; không còn hai bộ luật |
| Sáu DNA | **Thay nội dung** bằng bản Owner (ghép 3 chiều), **giữ** mã mục | BCQB V1.3 (file mới), các DNA còn lại cập nhật tại chỗ. Người kiểm độc lập: Đạt (`incoming_dna/chuan_hoa_20261206/`) |
| Adapter mục C | **Sửa**: thêm một dòng "Hình ảnh kể chuyện" trỏ mã mục Visual | Người kiểm độc lập: lần đầu "Cần sửa" (2 mục), sau sửa "Đạt" (`KIEM_ADAPTER_VISUAL.md`) |
| Visual | **Dùng đường sẵn có**: `DNA-USE` → cột `DNA (mục)` → `bind` | Không vào `bind_always`; không có bước, schema hay bảng QC riêng. `mechanics.md` "What the audience sees" phủ cả thành quả. G6 đối chiếu khoản trả với mục Visual mà phim đã chọn; phương tiện tự do |
| Sổ tổn thất, bảng G8, bảng module | **Sửa**: chỉ ghi ngoại lệ | Gate vẫn đòi ≥1 dòng; khoản thuộc lời hứa luôn có dòng riêng |
| Bảng DNA lớp 2 khi có nhiều DNA | **Hợp nhất** thành một bảng | Bảng điểm của chuẩn QC lớp 2 riêng (BCQB V1.4) giữ nguyên |
| Kết luận 3–5 câu ở đầu báo cáo | **Thay** bằng `## Trải nghiệm người xem` | |
| Catalog DNA ở bước 7, bảng vai trò (f) ở bước 7 | **Bỏ** | Bước 3 đã lập độc lập |
| `bind` của DNA đã nạp toàn văn | **Thay** bằng con trỏ dòng (`--loaded`) | r037, lô Ep7: 70.275 → 47.951 byte |
| Chỉ mục mục DNA khi đã nạp toàn văn | **Giữ** (lệch kế hoạch) | Adapter dùng mã tự đặt (`TANG1`, `LOI-NOI`, `IV.MANG-KY`) không có trong tiêu đề DNA; chỉ mục chỉ 4,5–7,9 KB mỗi DNA |
| Sao lưu thiết kế trước bước 4 | **Thay**: runner sao lưu nguyên byte, một lần | Mô hình không được ghi vào `backup-pre-design-fix/` |
| Đọc `runs/` khác | **Chặn** | Runner từ chối Read cho mọi thư mục lượt chạy khác |
| `## DNA` của thiết kế, phân tích vai trò của intake trong mỗi lô viết | **Sửa** | Người viết chỉ đọc `DNA-USE`, bảng phối hợp và các dòng chạm tập của lô; bỏ phân tích vai trò. Đây là chỉ dẫn trong thẻ, runner không ép |
| Map: PURPOSE / POWER / EXIT bắt buộc | **Bỏ bắt buộc** | Chỉ WHY, BEATS bắt buộc |
| Người kiểm không có Bash | **Sửa** | Chỉ được chạy `gate.py lint-report` |

## 3. Kiểm thử trước / sau

| Hạng mục | Trước (checkpoint) | Sau |
|---|---|---|
| Test tự động | 191 OK | **197 OK** |
| Test mới | — | chi phí theo phiên; hunk chỉ xóa chữ; Map tùy chọn; `lint-report` chỉ đọc; `bind --loaded`; chặn `runs/` khác và runner sao lưu |
| Test sửa | — | 4 test ghim BCQB V1.2 chuyển sang V1.3; 1 test Map |
| `lint-shared` | OK | OK |
| `resolve` 6 DNA | 0 | 0 |
| `lint-use` r037, p5-t5/t6/t7 | OK | OK. p5-t3-* báo thiếu như trước (công cụ ở checkpoint cũng báo vậy) |
| `bind` mặc định | — | Nội dung y hệt; chỉ số dòng và tên file BCQB đổi |

**Kiểm có mục tiêu** (mỗi cấu hình một lần; Agent mới trong phiên, cùng model Opus 5.5; không phải runner headless):

| Test | Kết quả | Đánh giá |
|---|---|---|
| T1 — bước 0 trên IDEA r037 (`runs/t1-r037-intake/`) | SINH_TON_TAN_THE chính; BATCONG_QUABAO, HE_THONG đồng chi phối; XUYEN_KHONG bổ trợ. r037 cũ: BCQB chính | Đúng hướng audit B1 (tên phim, 3/5 đoạn giữa là sinh tồn – kiến thiết). Lời hứa Bất công vẫn ở vai đồng chi phối. **Chưa biết độ ổn định**: mới chạy 1 lần |
| T2 — bước 3 trên thiết kế r037 (`runs/t2-r037-design/`) | Sửa cục bộ, 3 `phải sửa`; `lint-report` 0 problem; báo cáo 50 KB (r037: 76 KB) | Bắt hai lỗi mà r037 bỏ lọt: màn quả báo Ep20 không ai thực thi; Marcus dùng điều anh chưa thấy ("Ortiz's feet"). **Không bắt** luật nhiệt độ, tuổi Zoe, Preston; G8 ghi "Lịch nhiệt độ M2 khớp các tập" |
| Sửa sau T2 | GENERAL_QC §2: dòng `Tự nhất quán:` ghi phép tính; so bảng với tập không thay phép này | |
| T2b — lặp T2, người kiểm mới (`runs/t2b-r037-design/`) | Sửa cục bộ, 1 `phải sửa` (O1: luật "2–3 độ/ngày" lệch bảng −18 → −31 → −74, có phép tính); 58 KB | **Bắt được nhiệt độ.** Vẫn **không bắt** tuổi Zoe (chỉ so "nine years" với "nine years"), không bắt Preston ngoài trời 24 ngày |
| T3, T4, T5, T6 | **Chưa chạy** | T3 (bước 7 trên draft-1 r037) và T5 (viết lại Ep7/18/19) là phép thử nặng, cần cấu hình runner. Để cho đợt tiếp |

O3 của T2 ("thiết kế ghi đã đọc BCQB V1.2") là do bản chép thử: run.json gốc ghim V1.2 trong khi `genres/` đã là V1.3. Không phải lỗi của pipeline.

## 4. Chất lượng, context, chi phí

- **Chất lượng: chưa đo trên kịch bản.**
  - Chưa có phim nào chạy theo luật mới. Chưa có đọc mù A/B, chưa có video.
  - Các cổng PASS chỉ là PASS kỹ thuật.
- **Context đã giảm:**
  - `bind` của DNA chính khi đã nạp toàn văn: r037 lô Ep7 giảm 32% byte phần dán. Bằng chứng gốc: bind 568.694 byte trên cả phim r037.
  - Catalog bước 7: −14 KB mỗi lượt QC kịch bản.
  - Người viết bỏ khoảng 16 KB phân tích vai trò mỗi lô (r037). Mục `## DNA` (30 KB) chỉ đọc phần liên quan, nhưng runner không ép.
  - Báo cáo kiểm thiết kế ngắn hơn 24–34% ở T2 và T2b.
  - Chưa đo trên một phim đầy đủ.
- **Chi phí:**
  - Baseline r037: 66,05 USD chi phí API quy đổi (không phải tiền thực trả), 28 lượt gọi, context đỉnh 609.889.
  - Các Agent thử trong phiên (T1, T2, T2b, người kiểm adapter) không ghi chi phí USD. Token: T1 khoảng 108k, T2 khoảng 184k, T2b khoảng 168k, người kiểm adapter khoảng 120k.

## 5. Chưa xác minh / còn mở

1. Tuổi Zoe ("nine years ago" so với 7 tuổi) và Preston ngoài trời 24 ngày vẫn lọt kiểm thiết kế, kể cả sau khi sửa. Lỗi chéo giữa câu chữ của hồ sơ với tuổi, và giữa luật phơi nhiễm với một nhân vật vắng mặt trên trang, chưa có phép kiểm làm được.
2. Độ ổn định vai trò ở bước 0 (T1 mới chạy 1 lần; IDEA không có bất công thì có còn xếp BCQB không, chưa thử).
3. Hiệu quả của bản đồ lời hứa, chống tiết chế và Visual trên kịch bản thật: chưa có phim chạy luật mới (T3, T5 chưa chạy).
4. Người viết có đọc đúng phần `## DNA` theo thẻ 05 không: chỉ dẫn mềm, chưa đo.
5. Owner quyết (từ nhóm A):
   - F1: lời trong lịch sử phiên bản.
   - F2: STTT Phần VI vẫn ghi BCQB V1.2.
   - Câu "Nếu thiếu… mất hoàn toàn chất Micro Drama" của BCQB vẫn mang phạm vi toàn ngành.
   - Các file Visual Evidence chưa có.
6. Runner headless chưa chạy với các thay đổi của run.py (lint-report của người kiểm, `--loaded`, sao lưu, chặn `runs/`, map_reads). Mới chỉ có test với mô hình giả lập.

**Cập nhật cùng ngày:** mục 2 (IDEA không bất công, T1b), 5 (D10 đã làm) và 6 (runner headless, T4) đã xử lý; mục 1 còn tuổi Zoe (O11). Xem `docs/BAO_CAO_GIAI_DOAN_3_TOI_UU_20261206.md`.
