# Báo cáo nghiệm thu cuối A6 / A6.1

Ngày 17/12/2026 · nhánh `refactor/story-dna-v2` · commit nền `b0c78866568f5cb86fa0f71ca0960d32fc54f66c`

**Trạng thái: ĐÃ KHÓA, nghiệm thu có bảo lưu**, theo lệnh của Owner ngày 17/12/2026. Commit chứa báo cáo này là bản khóa. Chưa push, chưa làm A7, chưa bật V2 cho production.

Báo cáo này thay phần kết luận của hai báo cáo trước (`A6_ACCEPTANCE_REPORT`, `A6_1_REPORT`). Riêng đề xuất "Owner tự đọc kịch bản để đánh giá sức hút" trong báo cáo A6.1 **không được chấp nhận** làm cách vận hành lâu dài.

## Kết luận

- **Kiến trúc A6 đạt:** Writer, Script QC, Script Fix và bản xuất chạy được với DNA V2. Blueprint được khóa bằng code.
- **Mục tiêu chất lượng của A6.1: CHƯA ĐẠT, không ghi PASS.** Chưa có bằng chứng QC nhận ra tốt hơn điểm yếu về sức hấp dẫn, chiều sâu khai thác tiền đề hay sức nặng cao trào.
- Câu chữ A6.1 được giữ vì đã bỏ các giới hạn không hợp lý. Hiệu quả thực tế chưa được chứng minh.
- Kiểm kỹ thuật cuối đạt.
- Hai câu còn lệch trong chuẩn QC đã được đồng bộ trước khi khóa, theo lệnh Owner (mục 4). **Chưa có lượt AI nào thử hai câu này**, nên không tuyên bố chúng cải thiện QC.

## 1. Mục tiêu đã đạt

| Mục tiêu | Bằng chứng |
|---|---|
| Phim V2 chạy trọn từ IDEA tới bản xuất | Hai phim P1, P2; cả hai cổng mở sau một vòng sửa |
| Writer và QC chỉ nạp phần cần của DNA chính | Nhật ký nạp file của hai phim; test |
| Script QC đọc mù, tự viết bảy dòng trước khi mở thiết kế | P1, P2, T2 và hai lượt A6.1 |
| Blueprint không bị Writer hoặc người sửa đổi | Khối Blueprint của hai phim không đổi; khóa bằng `gate.py`; có test |
| Mỗi lỗi mở ghi nguồn lỗi | `gate.py` bắt buộc; nhãn có căn cứ ở các lượt đã chạy |
| Không tự thêm phản diện hay trừng phạt vào phim nhẹ | P2 |
| Không báo lỗi oan các lựa chọn hợp lệ đã theo dõi | T2 và tám lượt A6.1 |
| Không thêm stage, agent, checklist, thang điểm hay lượt gọi mặc định | Đối chiếu diff |
| Phim cũ vẫn dùng được | 42 phim × 5 lệnh: 210 giống, 0 khác |

Cổng của P1 và P2, chạy lại bằng công cụ và chuẩn cuối, giống nhau ở cả hai phim:

```
OPEN (design) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/design-recheck-1.md
OPEN (script) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/script-recheck-1.md
```

Đây là kết quả kỹ thuật. Cổng mở không có nghĩa kịch bản hay.

## 2. Có tín hiệu tích cực, chưa đủ bằng chứng

| Mục tiêu | Tín hiệu | Còn thiếu |
|---|---|---|
| Thẻ Writer mới không kém thẻ cũ | P1 thắng 2–0 | P2 chia 1–1, người chọn thẻ cũ chọn rõ. Báo cáo A6 ghi "Đạt"; tôi hạ xuống mức này |
| QC bắt lỗi nội dung nghiêm trọng | 3/3 lỗi cấy bị bắt | Màn làm nhục bị bắt vì lý do hẹp hơn mong đợi |
| QC nêu đúng lỗi do cả thiết kế lẫn Writer | Kịch bản P1 nêu đủ hai phần | Mới một ca |
| Phim không có DNA chính | Năm tập, không tự chèn DNA | Chưa có phim trọn |
| Giảm chi phí viết và kiểm | Bước 5–8: $8,7 và $9,6; phim V1: $15,86–29,11 | Khác IDEA và độ dài |
| Sức hút của kịch bản | Người đọc mù: P1 cao trào 8, kết 8; P2 cao trào 7, kết 6 | Một model đọc mỗi phim, chưa có khán giả thật |

## 3. Mục tiêu chưa đạt

| Mục tiêu | Thực tế |
|---|---|
| **QC phân biệt thiết kế hợp lý với thiết kế cuốn hút** | Tám lượt A6.1: không mục nào mở vì "hợp lý nhưng chưa đủ sức" |
| **QC nhận ra chiều sâu khai thác tiền đề còn thiếu** | Cả hai lượt P2 khen luật "chỗ đã đổi thì trống", không xét nửa sau |
| **QC nhận ra cao trào thiếu sức nặng** | P2: người kiểm ghi "hồi hộp ở Ep10 mỏng" rồi đánh giá là "trì hoãn có ích". P1: không nêu Pike không thật sự cản được Maggie |
| Kết quả kiểm thiết kế ổn định | `k29`: 2/3 lượt ở A6, vẫn 2/3 ở A6.1; chuẩn cũ 3/3 |
| Độ dài chỉ dẫn không tăng | Sáu file trong chỉ tiêu: 71.411 → 71.820, **+409 ký tự** (A6 +52, A6.1 +357); Owner chấp nhận mức này. Sau hai câu đồng bộ còn +397. Thẻ 03 nằm ngoài chỉ tiêu, tăng 312 |

A6.1 còn bỏ sót hai lỗi P2 mà A6 từng bắt. Mỗi bên chỉ có một lượt, nên chưa biết đó là dao động hay tác dụng phụ của chữ mới.

### Vấn đề cần nghiên cứu tiếp

**Quan sát:** QC có thể nhận ra điểm yếu ở lần đọc đầu. Khi đánh giá lại, nó dùng Blueprint, CORE hoặc chức năng của cảnh để hợp thức hóa điểm yếu đó.

**Chưa kết luận nguyên nhân.** Có thể do câu chữ, thứ tự đọc, cách một người kiểm tự biện hộ, hoặc dao động của model. Dữ liệu hiện có không tách được các khả năng này.

**Hướng ưu tiên của Owner khi xử lý:** cải thiện phương pháp đánh giá trong lượt QC hiện có, không thêm luật và không tăng lượt gọi AI. Việc Owner tự đọc toàn bộ kịch bản không phải giải pháp lâu dài.

### Bảo lưu được giữ khi khóa

1. QC đánh giá sức hấp dẫn, chiều sâu tiền đề và sức nặng cao trào: **chưa đạt**.
2. Tính ổn định của Design QC: **chưa đạt**.
3. Ưu thế của Writer mới, chất lượng kịch bản và hiệu quả chi phí: có tín hiệu tích cực, chưa đủ bằng chứng.
4. Chưa có phim hoàn chỉnh chạy với phiên bản chỉ dẫn cuối.
5. Chưa kiểm chứng vòng sửa theo quy tắc mới.

## 4. Đồng bộ trước khi khóa, và việc tiếp theo

### Hai câu đồng bộ bổ sung

Đây là sửa lỗi triển khai của A6.1, không thêm tiêu chí hay ngoại lệ.

| Vị trí | Trước | Sau |
|---|---|---|
| `workflow/qc/GENERAL_QC.md:11` | "…chỉ thành `phải sửa` khi nó làm **một câu của cổng** FAIL theo thẻ 03." | "…chỉ thành `phải sửa` khi nó làm **cổng** FAIL theo thẻ 03." |
| `workflow/stages/03-design-check.md:37` | "Cột `FAIL khi` quyết định, không phải số chỗ còn thiếu." | "Cột `FAIL khi` **và các điều kiện trong đoạn này** quyết định, không phải số chỗ còn thiếu." |

Lý do: A6.1 cho phép cổng FAIL cả khi đủ chín câu, nếu thiết kế hụt đáng kể và có bằng chứng. Hai câu cũ nói ngược lại. Tôi đã rà các câu liên quan ở thẻ 03 (dòng 37, 59, 60, 77) và `GENERAL_QC.md:11`: không còn câu nào đòi một câu trong chín câu phải FAIL.

Tám lượt kiểm A6.1 chạy **trước** khi đồng bộ. Hai câu cũ có thể đã làm giảm tác dụng ở sáu lượt kiểm thiết kế; điều này chưa được kiểm.

### Phạm vi định hướng do Owner đặt, chưa phải lệnh triển khai

| Giai đoạn | Phạm vi |
|---|---|
| A7 | Giới hạn ảnh hưởng DNA xuống Seedance Director; kiểm rủi ro tồn đọng từ A1; bảo toàn kiến trúc P1–P4; không xâm phạm P5 đang phát triển |
| A8 | Kiểm chứng end-to-end bằng đầu ra thực tế: kịch bản, vòng sửa, video, diễn xuất, thoại, continuity, chi phí, hiệu suất |
| A9 | Rollout, registry và tài liệu production sau khi Owner duyệt |

Hạn chế về năng lực QC tiếp tục là **bảo lưu của A6**, không chuyển thành việc của A7. Chỉ quyết phương án khi có thêm bằng chứng.

### Việc để lại cho A8 kiểm bằng phim thật

1. Một phim trọn với chỉ dẫn cuối, gồm cả vòng sửa. P1 và P2 chạy trước A6.1.
2. Điểm yếu thấy ở lượt đọc đầu có đi tới kết luận cuối không, hay bị biện hộ.
3. Đường phải hỏi Owner về Blueprint hoặc IDEA. Hiện mới có test, chưa có lượt chạy thật.
4. Bốn DNA V2 còn lại ở bước 5–9, phim nhiều DNA, và một phim không DNA chính chạy trọn.
5. Trùng sinh có tiếp tục kéo truyện về "buông kiểm soát" không (bảo lưu từ A5).
6. Video, diễn xuất, giọng, thời lượng thật và phản ứng khán giả. P1 ước tính đúng trần 30,0 phút.

**Chữ cũ còn lại, không ảnh hưởng kết quả:** `workflow/stages/03-design-check.md:5` còn nhắc các mục đã bỏ của `GENERAL_QC.md`. Nó nằm ngoài phạm vi được phép sửa nên để nguyên.

## 5. Thay đổi ngoài phạm vi ban đầu

| Thay đổi | Tình trạng |
|---|---|
| `tools/portfolio.py`: thêm lệnh `script` để lấy bảy dòng từ báo cáo QC. Phương án A6 ghi không sửa file này | Owner đã chấp nhận |
| `workflow/WORKFLOW.md`: đổi sớm, trong khi phương án để sau nghiệm thu | Owner đã chấp nhận |
| Độ dài thẻ và chuẩn QC +52 ở A6 | Owner đã chấp nhận |
| `03-design-check.md` thuộc A5 | Owner cho phép sửa giới hạn ở A6.1 |
| `03-design-check.md:77`, ngoài 9 vị trí đã duyệt | Đã báo trong báo cáo A6.1; sửa để tránh mâu thuẫn |
| Độ dài +637 ở A6.1, gồm 280 ở thẻ 03 | Đã báo |
| Chi phí A6.1 vượt $0,43 so với đầu trên | Đã báo sau khi chạy |
| Hai câu đồng bộ ở mục 4 | Owner cho phép trước khi khóa |
| `CLAUDE.md:19` và chú thích đầu `tools/dna.py`: đổi câu "bước 5–9 chưa chuyển" | Owner yêu cầu khi khóa; không đổi code chạy |

## 6. Chi phí

Giá API quy đổi, không phải tiền thực trả; không gồm phiên Claude điều phối.

| Phần | USD | Mức được duyệt |
|---|---|---|
| A6 | ≈ 56,1 | 60–66 (nâng từ 45–50) |
| A6.1 | 20,43 | khoảng 18–20 |
| Nghiệm thu cuối và khóa | 0 | không chạy lượt chấm AI nào |
| **Tổng** | **≈ 76,5** | |

## 7. Diff cuối và kiểm tra sau sửa

Các kiểm tra dưới đây chạy lại **sau** hai câu đồng bộ và hai chỗ cập nhật trạng thái.

| Kiểm tra | Kết quả |
|---|---|
| Toàn bộ test | 248/248 đạt |
| `dna.py lint-shared` | Đạt, 14 file |
| 42 phim cũ × 5 lệnh, công cụ ở commit nền so với bản khóa | 210 giống, 0 khác |
| Cổng thiết kế và kịch bản của P1, P2 | Cả bốn cổng vẫn mở |
| DNA V1/V2, `DNA INDEX.md`, Retention, thẻ 00–02 và 04, GEPA | Không đổi |
| Sáu manifest V2 | Vẫn `approved: false` |
| Seedance | HEAD `f448fdcf`; không ghi gì vào |

**Diff: 16 file, +338 / −202 dòng (chưa tính hồ sơ trong `docs/`).**

- Công cụ (4): `tools/dna.py`, `gate.py`, `portfolio.py`, `run.py`
- Chỉ dẫn (9): `CLAUDE.md`; `workflow/WORKFLOW.md`; thẻ `03`, `05`, `07`, `08`, `09`; `GENERAL_QC.md`; `STATUS_AND_GATES.md`
- Test (3): `test_dna_v2.py`, `test_multidna.py`, `test_tools.py`

**Hồ sơ đi kèm commit:** sáu tài liệu `docs/A6_*.md`, `docs/a6_acceptance_20261217/`, `docs/a6_1_20261217/` và thư mục gói đọc hai phim `docs/a6_ban_giao_owner_20261217/`.

**Không đưa vào commit**
- 13 mục tồn đọng cũ trong `docs/` (Acting V2, Voice, các checkpoint, P0, P3, P4).
- Hai file `.zip` của gói đọc, vì trùng nội dung với thư mục đã commit.

Mốc production V1 `checkpoint-post-p4-20261215` vẫn ở `4fd85b6`. Nhánh chưa có upstream.
