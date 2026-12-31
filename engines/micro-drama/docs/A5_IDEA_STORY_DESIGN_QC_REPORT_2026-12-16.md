# A5 — Intake, Story Design và Design QC theo DNA V2

16/12/2026 · nhánh `refactor/story-dna-v2`, nền `36d93ed` · **Owner đã khóa A5 ngày 16/12/2026** · cập nhật sau bốn việc cuối

## Kết luận

Ba vùng của A5 đã chạy được bằng DNA V2 trên bản sao thử nghiệm. Production chưa dùng V2. Toàn bộ 242 test Writer đạt.

| Yêu cầu của Owner | Kết quả |
|---|---|
| IDEA không bị DNA tạo hộ | Đạt. Intake ghi khóa của IDEA trước khi đọc DNA; động cơ chưa có thì ghi `OPEN FOR STORY DESIGN` |
| Ba phương án viết trước khi mở ANTI-DEFAULTS | Đạt ở 7/7 thiết kế, có log |
| Ba lỗi cũ của pilot phải FAIL | B và C: FAIL. **A cũ nay PASS** theo câu Cổng 1 Owner vừa khóa (mục G) |
| Ba bản đã sửa phải PASS | Đạt (A, B, C) |
| Vỏ gần r044 không bị FAIL vì giống vỏ | Đạt: cổng Originality PASS |
| Đổi vỏ cùng ruột phải FAIL | Đạt: trùng 7/7 chiều, `SOURCE=DESIGN` |
| r032 có review đầy đủ | Đạt: PASS, kèm lập luận thay thế. A3 từng kết luận FAIL |
| r040 | **Không còn là điều kiện bắt buộc FAIL.** Người kiểm cho PASS ở cả hai lần. Đường `SOURCE=IDEA` được chứng minh bằng một ca khác (mục G) |
| TRUNG_SINH main chạy tới hết Design QC | Đạt sau một vòng sửa; không chuộc lỗi, không cứu người đã mất |
| `GENRE: NONE` chạy tới hết Design QC | Đạt ngay lần kiểm đầu |
| Regression độc lập cho Cổng 1 | **Đạt một phần.** Bản lỗi FAIL đúng lý do. Bản tốt chọn trước cũng FAIL, vì lỗi ở câu khác (mục G) |
| Không thêm stage, agent, lượt gọi | Đạt |

**Điều Owner cần cân nhắc nhất:** câu 5 của Cổng 1 phân biệt đúng ở mọi ca đã thử. Nhưng kết luận của cả cổng còn tùy người kiểm khi thiết kế có luật giả tưởng phức tạp: cùng một thiết kế, người kiểm cũ cho qua sau khi sửa, người kiểm mới lại tìm ra lỗ hổng khác.

---

## A. Kiến trúc trước và sau

| Bước | Trước | Sau |
|---|---|---|
| 0 Intake | Chọn DNA, nạp phần nhận diện, rồi ghi lời hứa | Ghi khóa của IDEA → đọc phép thử nhận diện → xếp vai trò. Được phép không có DNA chính |
| 1 Story Design | Đọc toàn văn DNA; `DNA-USE`, bản đồ lời hứa, phối hợp nhiều DNA | Đọc CORE và Retention → ba phương án → mở ANTI-DEFAULTS → `## STORY BLUEPRINT` |
| 2 Episode Plan | Đọc DNA; cột `DNA (mục)` | Không đọc DNA; bảng tập phải khớp Blueprint |
| 3 Design QC | Bản đồ lời hứa, chuẩn lớp 2 của DNA | Ba cổng, mỗi lỗi có `GATE` và `SOURCE` |
| 4 Design Fix | Đọc bộ DNA của bước sửa | Đọc đúng bộ của bước 1; sửa Blueprint trước rồi mới tới cụm |
| 5–9 | V1 | Không sửa. Gặp V2 thì dừng |

Số bước, số người kiểm và số lượt gọi theo thiết kế không đổi.

## B. File và hàm đã sửa

| File | Thay đổi |
|---|---|
| `tools/dna.py` | Đọc manifest V2, kiểm hash và dải dòng; `ready`, `after-draft`; view theo bước và vai trò; chặn trộn V1/V2 |
| `tools/gate.py` | Đòi mục `## Ba cổng`; `routing_problems()` kiểm GATE, SOURCE và câu trích IDEA |
| `tools/run.py` | Chặn người thiết kế đọc danh mục phim; dừng hỏi Owner khi có `SOURCE=IDEA` |
| `tools/portfolio.py` (mới) | `recent`, `upsert`, `list` cho fingerprint |
| `workflow/RETENTION.md` (mới) | Nguyên văn chín nguyên lý của A2 |
| Thẻ 00, 01, 02, 03, 04; `WORKFLOW.md`; `GENERAL_QC.md` §0 | Theo mục A |
| `CLAUDE.md` | Ghi rõ nhánh đang chuyển sang V2 |
| `runs/FINGERPRINTS.md` (mới) | 11 record từ A3 Calibration Set |
| `tests/` | `test_dna_v2.py` mới (28 test); sửa hai file test cũ theo hành vi mới |

## C. Intake và chọn DNA

| Ca | IDEA thử | Kết quả |
|---|---|---|
| Main + co-dominant | Con đập | BATCONG_QUABAO main, SINH_TON_TAN_THE co-dominant |
| Main + supporting | Trại đào vàng 1898 | XUYEN_KHONG main, SINH_TON_TAN_THE supporting |
| Không có main | Điệu nhảy cuối | `GENRE: NONE`, không ép chọn DNA gần nhất |
| Reset, giữ ký ức | Ngày thứ Năm lặp lại | TRUNG_SINH main, loại HE_THONG |
| Reset, mất ký ức, có luật | Tấm thẻ | HE_THONG main, loại TRUNG_SINH |

Một main duy nhất: hai pilot còn lại (cánh đồng lúa mì, người ngồi ghế phải). Phép thử Trùng sinh / Hệ thống nằm trong thẻ 00 và được dùng đúng ở cả hai ca reset.

## D. Story Blueprint

- Blueprint là khối đầu của `01-story-design.md`, gồm mười trường Owner yêu cầu.
- Đã gỡ `DNA-USE`, bản đồ lời hứa theo mã, danh sách module và cột `DNA (mục)`.
- Năm thiết kế mới dài 26.590–47.819 ký tự. Năm phim r040–r045 dài 58.912–82.773. Đây là quan sát, không phải so chất lượng: truyện khác nhau.

Ba pilot khác ruột:

| | Story Engine | Cao trào | Lý do thắng |
|---|---|---|---|
| A, con đập | Mỗi mắt xích từ chối vì lý do riêng; bà phải tự trả một cái giá | Giữ cửa xả tới khi người cuối cùng qua cầu | Sự thật bất lợi cho chính mình làm người khác tin |
| B, lúa mì | Kế hoạch không ngày dư, mỗi đòn là một kiểu thiếu hụt | Dừng máy theo phép tính của mình khi lúa còn đứng | Sổ năng suất từng thửa; đối thủ tính theo trung bình |
| C, người ngồi ghế phải | Mỗi điểm lạ có lời giải thích dịu dàng, rồi tự cô thử cho hỏng | Cầm lái, nói ra sự thật, để hắn chọn | Chuỗi tự kiểm chứng và lời cảnh báo hắn lỡ nói trước |

**Vai trò phụ:** pilot A có đúng một dòng `Secondary pressure`. DNA supporting ở ca 1898 chỉ góp cái lạnh và sự thiếu thốn, không có cao trào riêng.

## E. Bằng chứng ba phương án viết trước ANTI-DEFAULTS

Log của cả năm thiết kế có cùng thứ tự:

1. Ghi `candidates.md` với ba phương án.
2. Chạy `dna.py after-draft`. Lệnh này từ chối nếu chưa đủ ba phương án.
3. Đọc file ANTI-DEFAULTS. Trước bước 2, file này chưa tồn tại.
4. Ghi `01-story-design.md`.

Ca không có DNA chính không có bước 3. `candidates.md` được chuyển sang thư mục log, không nằm trong đầu ra. Không ca nào mở OPTIONAL.

Ở pilot A, phương án "bằng chứng lớn dần" bị loại sau khi đọc ANTI-DEFAULTS, vì bằng chứng giải quyết thay cho lựa chọn của nhân vật.

Chi tiết: `docs/a5_evidence_20261216/tool-order.txt`.

## F. Danh mục fingerprint

- Mỗi `film_id` một record, ghi đè khi cập nhật.
- Chỉ lời của Owner mới đưa được phim lên trạng thái production.
- Người thiết kế không đọc được danh mục. Người kiểm chỉ mở được sau khi đã lưu đủ bảy chiều do mình viết; log của sáu lượt kiểm tôi xem xác nhận thứ tự này.
- `QC_FINAL_ONLY` chỉ để cảnh báo; `ABANDONED` không được đem ra so sánh.

## G. Ba cổng và đường trả lỗi

**Lỗi do thiết kế:** ca đổi vỏ (nhà hàng thay ngôi nhà) bị FAIL Originality với `SOURCE=DESIGN`.

**Lỗi do IDEA:** cùng truyện đó, nhưng IDEA khóa động cơ, cao trào và lý do thắng. Người kiểm ghi `SOURCE=IDEA`, trích đúng các câu khóa. Runner dừng và yêu cầu quyết định của Owner, không gọi lượt sửa thiết kế.

**Các bản của Cổng 1:**

| Bản thẻ | Vấn đề | Xử lý |
|---|---|---|
| 1 | Bản A và B đã sửa vẫn FAIL vì các thiếu sót nhỏ | Dùng cột `FAIL khi` cho từng câu. Chỗ người xem vẫn hiểu, tin và nhận trọn khoản trả thì chỉ là NOTE |
| 2 | Bản A cũ lọt: người kiểm suy ra tác dụng từ kết quả ở cụm sau | Câu 5: người xem phải biết ai mất gì ngay lúc nhân vật chọn |
| 3 | Câu 5 quá chặt: không cho phép cố ý giữ lại một phần hậu quả | Owner viết lại |
| **4 (Owner khóa)** | — | Nguyên văn câu của Owner, có test giữ câu chữ. Không sửa thẻ sau bản này |

**Hệ quả của bản 4:** A cũ PASS ở cả hai lượt kiểm, A đã sửa cũng PASS. Cả hai người kiểm A cũ nêu cùng lý do: lúc Maggie chọn, thiết kế đã nói mở sớm cứu đập nhưng giết người trên cầu. Việc lần mở cuối cứu ai chỉ lộ ở cụm sau và đã được gieo, nên là NOTE. Điều này đúng với câu Owner viết. A cũ vì vậy không còn là ca phải FAIL.

**r040 không còn là điều kiện bắt buộc FAIL.** Kết quả PASS của nó không tính là thiếu sót của A5.

**Regression độc lập của Cổng 1** (thẻ 4, mỗi ca một người kiểm mới, kỳ vọng ghi trước khi chạy):

| Ca | Kỳ vọng | Cổng 1 | Câu 5 | Lý do |
|---|---|---|---|---|
| Trại đào vàng, nguyên bản | PASS | **FAIL** | Đạt | Câu 7, 8: không định hai người phụ nữ có giống nhau không; đường về có hai nguyên nhân đóng trái nhau |
| Trại đào vàng, xóa quan hệ lựa chọn – kết quả – stake | FAIL | FAIL | **Hỏng** | Câu 5, 7: quay khỏi đường về tối nay thì tối mai vẫn còn. Kèm lỗi ngoại hình như trên |
| Trại đào vàng, sau bước sửa bình thường | PASS | **FAIL** | Đạt | Người kiểm cũ cho PASS. Người kiểm mới FAIL câu 7, 8: Ruth có thể nói tên đứa bé cho em gái gọi; hạn 30/3 chưa chắc là cuối |

Bản tốt không PASS như Owner yêu cầu. Các lỗi người kiểm nêu đều dẫn đúng câu chữ trong thiết kế, nên tôi không coi là người kiểm bịa. Lựa chọn của tôi cũng sai ở một điểm: thiết kế này chưa từng qua Design QC. Tôi không sửa thẻ.

**Cặp bổ sung**, tôi thêm sau khi cặp trên không đủ kết luận:

| Ca | Cổng 1 | Lý do |
|---|---|---|
| Điệu nhảy cuối, nguyên bản | PASS | Kết quả này đã biết trước khi lập cặp |
| Cùng thiết kế, xóa quan hệ ở cao trào | FAIL, chỉ một lỗi | Câu 5: "Bỏ cú băng qua sàn đi thì Dee vẫn gọi tên họ" |

Cả hai thiết kế chưa từng được dùng để chỉnh thẻ.

Không có mục "nên sửa". Nhận xét không chặn cổng chỉ là NOTE.

## H. Tương thích, phiên bản, hash

- 57/70 file nền giữ nguyên hash. 13 file khác là đúng các file ở mục B. Toàn bộ `genres/` và `genres_next/` không đổi.
- Sáu manifest V2 vẫn `approved: false`. `DNA INDEX.md` không đổi.
- Phim V1 không mượn manifest khác phiên bản: thiếu manifest đúng thì dừng.
- V1 và V2 không trộn được trong một phim.
- Ba file `.runner/dna/*.design.md` có từ trước A5 và không đổi trong A5.

**Hệ quả trên nhánh này:** chưa làm được phim thật. V1 dừng ở bước 0–4, V2 dừng ở bước 5. Tới khi xong A6, phim thật dùng tag `checkpoint-post-p4-20261215`.

## I. Kết quả test

**Tự động:** 242/242 đạt, gồm một test mới giữ nguyên văn câu 5.

**Nội dung, mỗi ca một người kiểm mới:**

| Ca | Cổng 1 | Cổng 2 | Cổng 3 | Thẻ |
|---|---|---|---|---|
| A cũ, lần 1 và 2 | FAIL: không rõ mở cửa xả cứu ai | PASS | PASS | 3 |
| **A cũ, hai lượt mới** | **PASS** | PASS | PASS | **4** |
| **A đã sửa** | PASS | PASS | PASS | **4** |
| B cũ | FAIL: trễ hạn không ai mất gì | PASS | PASS | 2 |
| C cũ | FAIL: mâu thuẫn chủ xe | PASS | PASS | 2 |
| A, B, C đã sửa | PASS | PASS | PASS | 3 |
| Vỏ gần r044 | FAIL vì lỗi logic riêng | PASS | PASS | 2 |
| Đổi vỏ cùng ruột | FAIL | FAIL, DESIGN | FAIL | 1 |
| IDEA khóa phần trùng ruột | FAIL | FAIL, IDEA | FAIL | 3 |
| r032 so với r031 | FAIL, một phần do lỗi dựng ca (*) | PASS | PASS | 1 |
| r040 | PASS | PASS | PASS | 3 |

(*) Tôi ghi nhầm thời lượng đích 25–30 phút thay vì 30–40. Việc này tạo một lỗi Cổng 1, không liên quan tới Cổng 2. Lần đầu của r040 cũng bị nhầm tương tự, đã sửa và chạy lại.

**Ba pilot chạy từ IDEA tới hết cổng thiết kế, thẻ 2:**

- A mở cổng ngay lần kiểm đầu.
- B mở sau một vòng sửa: cái giá của sai số bù được bằng tiền mặt; đối thủ từng làm thửa đất mà lại không biết năng suất.
- C mở sau một vòng sửa: sai ngày trong câu quyết định của khoản trả.

Các lỗi ở B và C là lỗi thật của thiết kế mới.

**Hai ca mới chạy từ Intake, thẻ 4:**

| Kiểm | TRUNG_SINH: "The Summer of the Lake Queen" | `GENRE: NONE`: "Last Dance at the Palomar" |
|---|---|---|
| Intake | TRUNG_SINH main, không DNA phụ | Không gán DNA nào; nêu lý do loại cả sáu |
| Ba phương án trước ANTI-DEFAULTS | Đạt, có log | Đạt; không có ANTI-DEFAULTS để mở |
| Blueprint đủ mười trường | Đạt | Đạt |
| Cổng 1 | FAIL lần đầu, PASS sau một vòng sửa | PASS lần đầu |
| Cổng 2, 3 | PASS | PASS |
| Retention được nạp | Có | Có |
| Câu 9 của Cổng 1 so với | CORE và Payoff Promise | Payoff Promise và IDEA, không đòi khoản trả theo DNA |
| Lỗi kỹ thuật | Không | Không |
| Chi phí theo runner | $8,04 | $5,07 |

**Ca Trùng sinh.** Nora, 53 tuổi, được sống lại mùa hè 1993 và muốn xem hết phần thành phố mình đã bỏ qua.

- Không chuộc lỗi, không cứu người đã mất, không kẻ thù. Phương án "ông khách chuyến ba giờ" bị loại vì dễ trượt về chuộc lỗi.
- Cao trào là hành động chủ động: mua vé lên chuyến cuối và xin cầm micro. Không phải "buông kiểm soát để tin".
- **Còn một nhánh gần mô típ đó:** biến đổi của Nora đi từ giữ mùa hè như thời gian biểu tới chọn những ngày mình không biết. Fingerprint cũng có cụm "regret for a narrow first life closes", dù IDEA không nói tiếc nuối.
- Hai lỗi của lần kiểm đầu là lỗi thật: giờ tàu chạy không khớp chỗ đứng của mọi người lúc cao trào; tàu đã cập bến trước khi mất điện.
- Không sửa DNA.

## J. Context đo thật

Ký tự nạp vào mỗi lượt: WORKFLOW, thẻ, DNA, Retention, chuẩn kiểm và danh mục. Không gồm hồ sơ truyện.

| Cấu hình | Bản | Intake | Design | Episode Plan | Design QC | Cộng dồn | Riêng DNA |
|---|---|---|---|---|---|---|---|
| Một main | V1 | 30.370 | 112.514 | 98.480 | 179.020 | 420.384 | 278.713 |
| | V2 | 24.360 | 35.346 | 16.785 | 86.535 | 163.026 | 17.882 |
| Main + co-dominant | V1 | 34.006 | 187.699 | 124.690 | 254.205 | 600.600 | 458.929 |
| | V2 | 24.360 | 35.817 | 16.785 | 87.006 | 163.968 | 18.824 |
| Main + supporting | V1 | 33.914 | 129.076 | 75.650 | 170.068 | 408.708 | 267.037 |
| | V2 | 24.360 | 35.301 | 16.785 | 86.097 | 162.543 | 17.399 |
| Không có main | V2 | 24.360 | 31.253 | 16.785 | 82.422 | 154.820 | 9.676 |

Cột V2 của Design QC tính trọn file danh mục, nên là mức trên. Không quy ra chi phí. Thẻ kiểm thiết kế dài hơn trước: 11.057 → 12.002 ký tự.

## K. Rủi ro còn lại

1. **Cổng 1 chưa ổn định giữa các người kiểm ở câu 7 và 8**, rõ nhất khi phim có luật giả tưởng. Trong quy trình thật, người kiểm lại chính là người kiểm đầu, nên một lỗ hổng họ không thấy có thể đi tiếp tới bước viết. Ngược lại, đổi người kiểm liên tục thì có thể không bao giờ mở cổng.
2. **Câu 5 nhẹ hơn bản trước.** Thiết kế kiểu A cũ nay qua được, kèm NOTE. Đây là lựa chọn của Owner, không phải lỗi.
3. **Originality ở ca sát ranh giới chưa ổn định.** r032 và r040: A3 FAIL, A5 PASS. r040 không còn là điều kiện bắt buộc FAIL. Phim so sánh chính của nó (`house-for-her`) chỉ được giả định là RENDERED để thử; trong danh mục thật vẫn là `QC_FINAL_ONLY`.
4. **Lực hút mặc định của Trùng sinh mới thử một lần.** Không về chuộc lỗi, nhưng còn nhánh "thôi giữ lịch, chọn điều chưa biết". Một ca chưa đủ để kết luận DNA gây ra điều đó. HE_THONG, DI_NANG và SINH_TON_TAN_THE chưa được thử làm main ở bước thiết kế.
5. **B cũ và C cũ chưa chạy lại bằng thẻ 4.** B, C đã sửa cũng chỉ có kết quả ở thẻ 3.
6. **Chưa chứng minh kịch bản hay hơn.** A5 dừng ở thiết kế, chưa có tập nào được viết từ Blueprint.

## L. Chưa sửa, thuộc A6

- Thẻ 05, 07, 08; phần viết và QC kịch bản của `GENERAL_QC.md`; `STATUS_AND_GATES.md`.
- Cho Writer và Script QC đọc `RETENTION.md` và Blueprint.
- Bật V2 trong `DNA INDEX.md` và `approved` chỉ khi Owner duyệt.
- Seedance, Compiler và P5 không thuộc A5 và không bị sửa.

## M. Git

- HEAD vẫn là `36d93ed`. Không có gì được stage hay commit.
- Kiểm lại sau bốn việc cuối: sáu manifest V2 vẫn `approved: false`; `DNA INDEX.md`, `genres/` và `genres_next/` không đổi.
- 13 file sửa: +548 / −217 dòng.
- File mới của A5: `tools/portfolio.py`, `workflow/RETENTION.md`, `tests/test_dna_v2.py`, `tests/fixtures/FINGERPRINTS_A3.md`, `runs/FINGERPRINTS.md`, báo cáo này và `docs/a5_evidence_20261216/` (85 file; bốn việc cuối nằm trong `final/`, kỳ vọng ghi trước ở `final/prediction.txt`).
- `runs/` nằm trong `.gitignore`, nên khi commit phải thêm riêng `runs/FINGERPRINTS.md`.
- Các file chưa theo dõi khác trong `docs/` có từ trước A5.
- Seedance: HEAD `f448fdcf`, trạng thái git trùng bản ghi trước A5.
