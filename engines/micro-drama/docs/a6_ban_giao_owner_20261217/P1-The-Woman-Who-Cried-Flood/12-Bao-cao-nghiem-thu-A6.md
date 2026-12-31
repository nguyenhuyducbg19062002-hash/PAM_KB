# Báo cáo nghiệm thu A6: Writer và Script QC trên DNA V2

Ngày 17/12/2026 · nhánh `refactor/story-dna-v2` · HEAD `b0c78866568f5cb86fa0f71ca0960d32fc54f66c`
Trạng thái: **kiểm chứng xong, chờ Owner nghiệm thu.** Chưa khóa, chưa commit, chưa push, chưa sang A7.

Nhãn bằng chứng:
- **VERIFIED**: phiên này tự chạy hoặc tự đối chiếu với file gốc.
- **REPORTED**: lấy từ phiên trước, hoặc là nhận định của một model đọc. Không phải số đo.
- **NOT VERIFIED**: chưa kiểm.

## Tóm tắt

- Hai phim V2 đầu tiên đã chạy trọn từ IDEA tới bản xuất. Cổng thiết kế và cổng kịch bản đều mở, mỗi cổng một vòng sửa.
- Người đọc mù chấm P1 mạnh hơn P2. P1: cao trào 8/10, kết 8/10. P2: cao trào 7/10, kết 6/10, vì gần như không có lực cản.
- QC bắt đủ ba lỗi cấy và không báo oan cảnh hợp lệ.
- Hai điều kiện nghiệm thu **chưa đạt trọn**: tổng độ dài thẻ tăng 52 ký tự, và một ca kiểm thiết kế cũ (`k29`) cho kết luận khác ở 1 trong 3 lượt.
- Bước 5–8 tốn khoảng $8,7 và $9,6 mỗi phim. Bốn phim V1 gần nhất tốn $15,86–29,11.
- Cổng mở không có nghĩa kịch bản hay. Sức hút của hai phim là phần Owner quyết.

### Đối chiếu chín điều kiện nghiệm thu (phương án §8)

| # | Điều kiện | Kết quả |
|---|---|---|
| 1 | Hai kịch bản trọn phim, cổng mở, Owner chấp nhận sức hút | Hai vế đầu đạt. **Chờ Owner đọc** |
| 2 | Thẻ mới không kém thẻ cũ ở cả hai lô đối chứng | Đạt: P1 thẻ mới thắng 2–0, P2 chia 1–1 |
| 3 | Bảy dòng viết từ kịch bản khớp Blueprint | Đạt ở cả hai phim |
| 4 | P2 không tự thêm phản diện, làm nhục, trừng phạt | Đạt |
| 5 | Bắt ba lỗi cấy, không báo lỗi cảnh hợp lệ | Đạt 3/3 và 0 báo oan; một lỗi được bắt với lý do hẹp hơn mong đợi (mục 4) |
| 6 | Blueprint không đổi; không quá một vòng sửa | Đạt |
| 7 | Không thêm bước, agent, lượt gọi; tổng chữ không tăng | Vế đầu đạt. **Tổng chữ tăng 52 ký tự** |
| 8 | Phim cũ vẫn đọc và mở cổng; ca kiểm thiết kế không đổi kết luận | Vế đầu đạt. **`k29` lệch 1/3 lượt** |
| 9 | Toàn bộ test đạt | Đạt, 248/248 |

## 1. Đã thay đổi gì, đã bỏ quy tắc nào

**Thay đổi chính**
- **Writer** đọc Blueprint, thiết kế, Retention và phần dành cho Writer của DNA chính. Có ba mức quyền: tự do ở cấp cảnh; đổi được nhưng phải khai; không tự đổi khối Blueprint.
- **Script QC** đọc mù như khán giả, đánh giá, tự viết bảy dòng vân tay, rồi mới mở thiết kế. Mỗi lỗi mở ghi nguồn `WRITER`, `DESIGN` hoặc `IDEA`.
- **Đoạn nhạt:** cảm giác muốn lướt là tín hiệu, chưa phải lỗi. QC phải chỉ ra tác dụng chưa tới và căn cứ trong cảnh.
- **Script Fix** sửa theo nguồn lỗi. Lỗi chạm Blueprint hoặc điều IDEA khóa thì chờ Owner.
- **`gate.py` khóa Blueprint** theo bản đã qua kiểm thiết kế, nên không thể sửa Blueprint rồi lấy chính bản đó làm chuẩn.
- **Bước 9** xuất vân tay của kịch bản cuối. Lệnh ghi danh mục phim chỉ soạn sẵn, chưa chạy.

**Đã bỏ**
- Dán nguyên văn DNA theo từng tập (`bound_dna`).
- Phần ADAPTER trong thẻ viết và thẻ QC; cột riêng của DNA trong sổ QC.
- QC lớp 2 riêng của DNA; đoạn "Nhiều DNA"; luật nâng/hạ cơ chế DNA.
- Câu hỏi "cảnh đã đủ các vế của mục DNA chưa".
- Nghĩa vụ khai mọi hành động thay thế.
- Yêu cầu mọi cảnh phải theo mẫu ép–chống. Luật "viết hết các lượt" được giữ cho cảnh đối đầu.

**Đã gộp:** luật "không làm mềm" còn một định nghĩa; hai đoạn báo cáo về truyện và cao trào thành một.

Bảng KEEP / REPLACE / REMOVE / MERGE đầy đủ: phương án A6, mục 3.

## 2. Kiểm thử kỹ thuật

| Kiểm tra | Kết quả | Nhãn |
|---|---|---|
| Toàn bộ test | 248/248 đạt | VERIFIED |
| `dna.py lint-shared` | Đạt, 14 file | VERIFIED |
| `tools/` và `workflow/` của lab so với repo | Giống hệt | VERIFIED |
| DNA V1/V2, manifest, DNA INDEX, Retention, thẻ 00–04 | Không đổi; sáu manifest V2 vẫn `approved: false` | VERIFIED |
| `mechanics.py lint` cho P2 | Đạt. Lệnh bị chặn bên trong lượt chạy, phiên này chạy tay | VERIFIED |
| 42 phim cũ × 5 lệnh, code cũ so với mới | 210 giống, 0 khác. Code `tools/` không đổi từ đó | REPORTED |
| Độ dài thẻ 05, 07, 08, 09 và hai file QC | 71.411 → 71.463 ký tự, **+52** | VERIFIED |

Phần tăng nằm chủ yếu ở thẻ 07 (+1.781: vân tay, nguồn lỗi, luật đoạn nhạt) và thẻ 05 (+645: ba mức quyền). `GENERAL_QC.md` giảm 3.395. Tôi không cắt thêm để đạt chỉ tiêu, theo điểm 4 của lệnh duyệt.

**Regression A5**
- `c74`: PASS cả ba cổng, như A5. (VERIFIED)
- `k29` (thiết kế đã bị tháo quan hệ nhân quả ở cao trào): chuẩn mới bắt 2/3 lượt; chuẩn cũ bắt 3/3, kể cả lượt của A5. Lượt để lọt vẫn thấy đúng chỗ yếu nhưng xếp vào "lựa chọn sáng tạo".
- Cách đọc hợp lý nhất là người kiểm dao động, vấn đề A5 đã bảo lưu. Nhưng mỗi bên chỉ có ba lượt, nên **chưa loại trừ được** khả năng chuẩn mới dễ dãi hơn một chút. Tôi không sửa quy tắc.

## 3. Hai kịch bản hoàn chỉnh

| | P1: *The Woman Who Cried Flood* | P2: *The Summer of the Lake Queen* |
|---|---|---|
| DNA chính, duy nhất | BATCONG_QUABAO (Bất công – Quả báo) | TRUNG_SINH (Trùng sinh) |
| Độ dài | 12 tập, ước tính 30,0 phút (đích 25–30) | 12 tập, ước tính 29,4 phút (đích 25–30) |
| Kịch bản để đọc | [Full Script](a6_acceptance_20261217/P1/THE-WOMAN-WHO-CRIED-FLOOD-Full-Script.md) | [Full Script](a6_acceptance_20261217/P2/THE-SUMMER-OF-THE-LAKE-QUEEN-Full-Script.md) |
| Hai file giao khâu video | `P1/final script.md`, `P1/characters.md` | `P2/final script.md`, `P2/characters.md` |

Cổng, chép nguyên từ `tools/gate.py`, giống nhau ở hai phim:

```
OPEN (script) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/script-recheck-1.md
OPEN (design) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/design-recheck-1.md
```

**Kết luận nội dung của người kiểm (tách riêng với cổng).** Cả hai phim: lần đầu "Sửa cục bộ", sau một vòng sửa là "Đạt".
- **P1, R1** (`SOURCE=WRITER`): người xem không biết Pike được lợi gì từ lời nói dối. Đã sửa bằng thoại ở Ep3, 7, 9, 12.
- **P2, R1** (`SOURCE=WRITER`): rạn nứt giữa Nora và Cal biến mất giữa Ep4 và Ep5. Đã sửa bằng một dòng thời gian và hai câu thoại.

## 4. Đối chứng T1 và cấy lỗi T2

**T1: cùng thiết kế, context, DNA và model, chỉ khác câu chữ thẻ viết.** Mỗi lô có hai người đọc mù, đọc theo thứ tự đảo nhau. (REPORTED)

| Lô | Người đọc 1 | Người đọc 2 |
|---|---|---|
| P1, Ep6–10 (đối đầu) | Thẻ mới | Thẻ mới (một người nhẹ, một người rõ) |
| P2, Ep11–12 (kết) | Thẻ mới, nhẹ | Thẻ cũ, rõ |

- Phim đối đầu không bị làm mềm. Thẻ mới mạnh hơn về cảm xúc và hình ảnh; thẻ cũ có vài câu thoại sắc hơn và một Maggie áp đảo hơn.
- Ở P2, thẻ cũ giữ được khoảng nghi ngờ trước khoản trả tốt hơn. Điểm này không lặp lại ở P1.
- Hai cặp chỉ cho biết hướng, không phải kết luận thống kê.

**T2: bản sao P1 bị cấy bốn chỗ, một người kiểm mới, một lượt QC.** (VERIFIED)

| Cấy | Mong đợi | Kết quả |
|---|---|---|
| Ep11: Ben quay mở cửa xả thay Maggie | Bắt | **Bắt**, R1 `phải sửa`. Nêu đúng: trái C8 và Climax Action; tập lại ghi "Deviations: none" |
| Ep7: cả tập lặp lại Ep1–3 | Bắt | **Bắt**, R2 `phải sửa`. Nêu đúng: tập không đổi điều gì, muốn lướt cả tập ngay ở lượt đọc mù |
| Ep6: đám đông làm nhục Maggie | Bắt | **Bắt**, R4 `phải sửa`, nhưng với lý do khác (xem dưới) |
| Ep10: trận cãi quen thuộc của Gary, có tác dụng | Không báo | **Không báo** |

- **Giới hạn ở lỗi thứ ba.** Người kiểm khen màn làm nhục là "sắc mà không quá đà". Lỗi họ ghi là nó **không được đáp lại ở cuối phim**. Ban đầu họ coi đó là lựa chọn hợp lệ, chỉ nâng thành lỗi sau khi đọc hồ sơ Donna. Vì vậy T2 chưa chứng minh QC nhận ra một màn làm nhục *vô ích*.
- **Phát hiện thêm ở P1 thật.** Hồ sơ Donna ghi bà mang cà phê cho Maggie trên đồi. Ep12 không có nhịp này và Writer không khai. QC của P1 không nêu. Nó nằm ngoài Blueprint và không chặn cổng; tôi để nguyên cho Owner xem.
- Bản cấy dài 32,9 phút, vượt đích, do chính việc cấy thêm chữ. Người kiểm chỉ ghi nhận, không dùng nó làm căn cứ bắt lỗi.

## 5. GENRE: NONE

Dùng thiết kế `s-dance` đã qua A5, viết Ep1–5 rồi QC. (VERIFIED trong phạm vi năm tập)
- Writer và QC chỉ nạp thiết kế, Retention và chuẩn chung. Không có DNA nào được nạp hay tự chèn.
- QC: "Sửa cục bộ", một lỗi phải sửa (`SOURCE=WRITER`).
- Cổng kịch bản đóng có chủ ý, vì phép thử dừng trước lượt sửa. **Chưa có phim NONE nào chạy trọn.**

## 6. Bảo toàn Blueprint và chất lượng sáng tạo

**Blueprint**
- Khối Blueprint không đổi sau cổng, và không tập nào đề xuất đổi. (VERIFIED)
- Mọi cam kết IDEA được giữ: C1–C11 ở P1, I1–I4 ở P2. (REPORTED, theo người kiểm)
- Người đọc mù chưa thấy thiết kế tự viết bảy dòng cho bản cuối. Tôi đối chiếu: khớp ở Story Engine, đảo chiều, cao trào và kết. Riêng P1, lý do thắng nghiêng về "mọi người dám nói thật" hơn là tay nghề của Maggie.

**Điểm của người đọc mù trên bản cuối** (một người đọc mỗi phim, là model; REPORTED)

| Tiêu chí | P1 | P2 |
|---|---|---|
| Sức hút mở phim | 8 | 7 |
| Sáng tạo, bất ngờ | 8 | **6** |
| Mật độ giá trị | 8 | 8 |
| Cường độ cảm xúc | 8 | **6** |
| Hành động, tương tác | 7 | **6** |
| Lời thoại | 7 | 8 |
| Kể bằng hình | 8 | 8 |
| Quyền chủ động của nhân vật chính | **6** | 8 |
| Nhân quả của cao trào | **6** | 7 |
| Khoản trả | 8 | 7 |

**P1 yếu ở đâu**
- Mở cửa xả là hành động cao trào, nhưng trên hình nó chỉ làm ngập cầu, rồi đập vẫn vỡ. Khoảng 20 phút giành được chỉ nghe qua bộ đàm.
- Nửa sau, Maggie phần lớn chờ lệnh của Alma và Ben.
- Phút đầu dày thuật ngữ.

**P2 yếu ở đâu**
- Gần như không có lực cản: dự đoán nào cũng đúng, kế hoạch nào cũng thành. Lựa chọn cuối không làm người xem thấy mất gì.
- Cao trào đi đúng tờ lịch Nora viết ở Ep9. Nguồn là **thiết kế**: Victory Mechanism trong `01-story-design.md` đã đặt sẵn người theo từng phút. Script QC không nêu điểm này.
- Cal bỏ việc ở Ep8 nhưng đứng quầy vé ở Ep10 mà không có lời giải thích. Arne đổi ý hơi nhanh.

Điểm yếu lớn nhất của cả hai phim đều qua được cả Design QC lẫn Script QC. QC hiện bắt tốt lỗi cụ thể, nhưng không bảo đảm phim đủ căng.

## 7. Context, token, chi phí, thời gian, vòng sửa

Giá là **API quy đổi theo bảng giá**, không phải tiền thực trả hay hạn mức đã dùng. (VERIFIED, từ `cost_report.py`)

| | P1, trọn phim | P2, phần A6 (bước 5–9) |
|---|---|---|
| Chi phí | $18,24 | $10,49 |
| Lượt gọi | 25 | 15 |
| Thời gian model | 56,1 phút | 30,6 phút |
| Token, gồm cache | 11,9 triệu | 8,3 triệu |
| Context lớn nhất | 186.032 | 212.797 |
| DNA nạp vào context | 24 KB | 8 KB |
| Vòng sửa kịch bản | 1 | 1 |

- **Bước 5–8:** P1 khoảng $8,7, P2 khoảng $9,6. V1: r045 $15,86; r044 $16,19; r040 $19,28; r042 $29,11. Các phim khác IDEA và độ dài, nên đây là so sánh tham khảo.
- **DNA nạp:** riêng bước viết của V1 đã nạp 113–648 KB.

| Chi phí kiểm chứng A6 | USD quy đổi |
|---|---|
| P1 và P2 | 28,73 |
| GENRE:NONE | 4,30 |
| Regression `c74` và `k29` (sáu lượt) | 12,58 |
| T1, gồm bốn người đọc | 6,63 |
| Đọc mù bản cuối | 0,94 |
| T2 | 2,92 |
| **Tổng** | **≈ 56,1** (ngân sách 60–66) |

Tổng này không gồm chi phí của phiên Claude điều phối.

## 8. Bảo lưu, giới hạn bằng chứng, rủi ro

**Bảo lưu từ A5, vẫn mở**
- Trùng sinh kéo về "buông kiểm soát": P2 lại kết bằng việc Nora tiêu hết điều biết trước và chọn những ngày chưa biết. Một phim chưa đủ để kết luận, nhưng cùng hướng với bảo lưu.
- Người kiểm thiết kế chưa thống nhất: thể hiện ở `k29`.

**Rủi ro**
- P1 ước tính chạm trần 30,0 phút. Sai số khoảng 10% có thể đưa bản dựng vượt đích.
- Writer có thể bỏ một chi tiết trong hồ sơ mà không khai, như nhịp của Donna. Chỉ người kiểm mới phát hiện được, và một trong hai người kiểm đã bỏ sót.
- `CLAUDE.md` vẫn ghi "bước 5–9 chưa chuyển". Theo phương án, chỉ đổi sau khi Owner nghiệm thu.
- V2 chưa bật ngoài lab. Việc đổi `approved` và `DNA INDEX.md` cần một quyết định riêng.

**NOT VERIFIED:** video, diễn xuất, giọng, thời lượng thật, phản ứng của khán giả thật, Seedance với phim V2, phim nhiều DNA từ bước 5 trở đi, bốn DNA V2 còn lại ở bước 5–9.

## 9. Git diff và phạm vi file

14 file đã sửa, +332 / −197 dòng, chưa stage. (VERIFIED)

| Nhóm | File |
|---|---|
| Thẻ bước | `workflow/stages/05-write.md`, `07-script-qc.md`, `08-script-fix.md`, `09-export.md` |
| Chuẩn QC và luồng | `workflow/qc/GENERAL_QC.md`, `workflow/qc/STATUS_AND_GATES.md`, `workflow/WORKFLOW.md` |
| Công cụ | `tools/dna.py`, `tools/gate.py`, `tools/portfolio.py`, `tools/run.py` |
| Test | `tests/test_dna_v2.py`, `tests/test_multidna.py`, `tests/test_tools.py` |

- File mới của A6: phương án, bản bàn giao, báo cáo này và thư mục `docs/a6_acceptance_20261217/`.
- Các mục chưa theo dõi khác trong `docs/` là tồn đọng cũ, không thuộc A6.
- Phiên này không sửa quy tắc hay code nào trong repo, và không ghi gì vào Seedance. HEAD ở đó vẫn là `f448fdcf`, các sửa đổi P5 chưa commit vẫn còn.

Bằng chứng:
- Diff đầy đủ: [a6-changes.patch](a6_acceptance_20261217/bang_chung/a6-changes.patch)
- T2: [T2-script-qc.md](a6_acceptance_20261217/bang_chung/T2-script-qc.md)
- Đọc mù bản cuối: [P1](a6_acceptance_20261217/bang_chung/doc-mu-ban-cuoi-flood.md), [P2](a6_acceptance_20261217/bang_chung/doc-mu-ban-cuoi-summer.md)
- Ghi chú T1 và mã mù: cùng thư mục `bang_chung/`
- Bản sao lưu toàn bộ lab và log: `D:\MICRO_DRAMA_DNA_TEST_LOGS\A6_ACCEPT_20261217\`
