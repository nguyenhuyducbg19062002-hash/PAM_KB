# Nghiệm thu giai đoạn 2 — Performance Map (02/12/2026)

Phạm vi: chỉ logic pipeline viết kịch bản trong `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`. Chưa có video, chưa đo diễn xuất. Audit giai đoạn 1: `docs/PERFORMANCE_MAP_AUDIT_20261202.md`. Spec và hướng dẫn dùng: `workflow/PERFORMANCE_MAP.md`.

## 1. Checkpoint trước sửa

`docs/before_perfmap_20261202/`: bản chép `workflow/`, `tools/`, `tests/`, `CLAUDE.md`, `AGENTS.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/COMPONENTS.md`, kèm `SHA256SUMS.txt` và `BASELINE_TESTS.txt`.

Repo không phải git, nên checkpoint là bản chép tay. Không có thay đổi dở dang nào bị ghi đè.

## 2. File đã sửa và lý do

Không đụng tới: `genres/*` (mã băm DNA không đổi), `.gate/`, mọi `runs/r0xx` và `runs/x-old*` / `t-stop-*`, `STATUS_AND_GATES.md`, `estimate_runtime.py`, `dna.py`, `readcheck.py`.

| File | Thay đổi | Lý do |
|---|---|---|
| `workflow/PERFORMANCE_MAP.md` (mới) | Spec duy nhất: khi nào cần Map, định dạng, Basis theo thời điểm viết, `HIDDEN FROM VIEWER`, continuity theo nhân vật/quan hệ, ngưỡng mềm, ai làm gì, hướng dẫn phim mới | Một nguồn cho mọi thẻ bước, tránh lặp |
| `workflow/stages/00-intake.md` | `run.json` có `"performance_map": 1` và `"started"` | Phân biệt phim mới với phim cũ (quyết định 2) |
| `workflow/stages/01-design.md` | Hồ sơ thêm (khi có nội dung thật): khi bị tổn thương, mặt nạ / điều che giấu, khác người gần nhất; nhãn nguồn `[IDEA]` / `[inferred]` / `[OWNER?]` | Map cần chỗ trỏ về; C2, C4 |
| `workflow/stages/03-design-check.md` | `[OWNER?]` chỉ thành `cần xác minh` khi ảnh hưởng đáng kể; nhãn `[IDEA]` sai thì `phải sửa` | Quyết định 5 |
| `workflow/stages/05-write.md` | Viết `performance/epNN.md` ngay sau mỗi tập; chỉ đọc Map liên quan của lô trước; ghi chú trong ngoặc không thay cho nghĩa; lint sau lô | Quyết định 1, 10; C3, C6 |
| `workflow/stages/07-script-qc.md` | Bước đọc 4b: đọc tập trước, Map sau; mục `## Đối chiếu Performance Map`; ý nghĩa diễn xuất được kết luận trên văn bản | Quyết định 6; C5, C8 |
| `workflow/stages/08-script-fix.md` | Sửa tập thì sửa Map; sửa Map của cảnh trước khi ý nghĩa của nó đổi; lỗi "chỉ hiểu nhờ Map" sửa ở tập | C3, C5 |
| `workflow/stages/09-export.md` | Xuất Map toàn phim; `REPORT` ghi số cảnh có Map và kết luận đối chiếu | Quyết định 1; C7 |
| `workflow/qc/GENERAL_QC.md` | §0 điểm 5 tách *ý nghĩa* (văn bản) với *biểu hiện* (video); G2 phản ứng theo hồ sơ, không ép khác; G6 thay đổi phải có tác nhân; G8 liên tục trạng thái qua ranh giới cảnh; §1c "Đối chiếu Performance Map" (không thêm G9) | Quyết định 6; C1, C2, C5, C8 |
| `workflow/WORKFLOW.md`, `docs/ARCHITECTURE.md`, `CLAUDE.md`, `AGENTS.md` | Bảng bước, cây thư mục, cổng kịch bản, "viết lại tập N" kèm Map, báo cáo cho chủ dự án | Tài liệu khớp pipeline |
| `tools/perfmap.py` (mới, 625 dòng) | Xem dưới | C8 |
| `tools/gate.py` (+34 −1) | Theo dõi `performance/` như các tập (đổi sau niêm phong → chờ người kiểm); lỗi cấu trúc đóng cổng kịch bản; cổng đóng khi không báo cáo QC kịch bản nào có `## Đối chiếu Performance Map`; `freeze` chép Map; `assemble` xuất Map riêng | Quyết định 7; C8 |
| `tools/run.py` (+48 −1) | Ghi dấu ở bước 0; spec vào danh sách phải đọc (bước 5/7/8); lời giao việc bước 5 và 7; một lượt sửa lỗi cấu trúc rồi `Stop` | Quyết định 7 |
| `tests/test_tools.py` (+~300 dòng) | 33 test mới (7 lớp `PerfMap*`) | §8 |
| `tests/fixtures/perfmap10/` (mới) | r032 Ep10–14 (11 cảnh liên tiếp) + Map viết tay; một câu thoại sửa (R10, xem §5) | Quyết định 9 |

`tools/perfmap.py` có bốn lệnh:
- `status`: phim này có bắt buộc Map không, và vì sao.
- `lint`: chỉ lỗi cấu trúc chắc chắn, mã thoát 1. Bắt các lỗi sau:
  - cảnh không có Map mà cũng không được miễn;
  - cảnh không tồn tại, slug sai;
  - Map trùng cho một cảnh, cảnh vừa có Map vừa được miễn;
  - thiếu trường bắt buộc, `WHY` ngoài 1–7, beat thiếu tác nhân hoặc Basis;
  - Basis không truy được hoặc trỏ tới tập chưa viết;
  - thiếu file Map của một tập, lượt chạy mới không có Map.
- `report`: gợi ý cho người kiểm, không bao giờ chặn. Gồm số đo, ngưỡng mềm, từ có thể lấn sang biểu hiện, Basis yếu, `[OWNER?]`, chỗ có thể chép hồ sơ, các miễn cần xem, Map trỏ vào tập đã đổi, và bảng đối chiếu liên tục theo nhân vật/quan hệ (gồm cả cảnh không có Map).
- `export`: xuất Map toàn phim kèm phụ lục chỉ chứa đúng các dòng hồ sơ / lượt thiết kế được trỏ tới.

## 3. Đường đi dữ liệu sau sửa

```
characters.md (bước 1) ─ trường phản ứng + mặt nạ + "khác người gần nhất" + nhãn nguồn
01-story-design.md §5 chuỗi lượt, §6 ai biết gì ─────────────┐
                                                             ▼ (Basis trỏ tới, không chép)
bước 5, mỗi tập:  episodes/epNN.md  ──►  performance/epNN.md   (WHY · PURPOSE · POWER · 1–4 beat · EXIT)
                      ▲                        │
                      └─ lô sau đọc EXIT liên quan ◄┘   (ý đồ không còn chết theo phiên)
   runner: perfmap.py lint → lỗi cấu trúc: 1 lượt sửa → còn lỗi: Stop
bước 6: freeze → draft-1/episodes + draft-1/performance
bước 7: người kiểm đọc tập → chấm → rồi đọc Map + perfmap.py report → ## Đối chiếu Performance Map (chỉ thêm/nâng)
bước 8: sửa tập + Map; Map đổi sau niêm phong → hunk chờ người kiểm (cơ chế r023 sẵn có)
cổng kịch bản: + lint sạch + có mục đối chiếu
bước 9: final script.md (không đổi, không chứa Map) + export/<Title>-Performance-Map.md (+ phụ lục nguồn)
```

## 4. Ví dụ before / after

**(a) Ý đồ qua ranh giới lô (nguyên nhân gốc 2 của audit).**
- *Before, r032:* Ep9 ("Has my mother offered you anything?") và Ep13 ("I wanted you to say yes.") nằm ở hai phiên viết khác nhau. Không file nào ghi Alexander muốn gì khi hỏi.
- *After, lượt thử:* Map Ep10 Sc1 ghi `HIDDEN FROM VIEWER: he has known since Day 6…`, kèm `EXIT: Lily … doesn't know why he didn't ask`. Người viết lô 2 (phiên mới) báo đã dùng đúng `EXIT` đó. Ep13 Sc2 mới viết: `"I came here to tell you." / "I know."` rồi `"The elevator… 'Has my mother offered you anything?'" / "You said no." / "And you said okay." … "And to my father. 'No rush.'"`. Nghĩa của câu hỏi ở thang máy giờ nằm trên trang, không còn mơ hồ.

**(b) Điều thiết kế để mở.**
- *Before, r032 Ep14:* "Both of them." Thiết kế ghi "Neither he nor the viewer knows what that means". Không ai quyết, nên diễn viên không có câu trả lời.
- *After, Map tự sinh Ep14 Sc1:* `HIDDEN FROM VIEWER: she hasn't chosen the speech; she has chosen that no one else, Margaret or him, chooses it or hears it first.` Kèm `Don't play: a hint of either speech, or revenge; she isn't bluffing.` Người viết quyết trong phạm vi được giao (quyết định 4), không phải hỏi chủ dự án.

**(c) Sự thật bị giấu trong cảnh hôn.**
- *Before, fixture vòng 1:* Map Ep11 Sc1 chỉ có beat cho Lily. Người kiểm ghi R1 `phải sửa`: "I'd know" có nghĩa thứ hai, và diễn có ẩn ý thì lộ Twist 2.
- *After vòng sửa:* `2. Alexander ← "So you'd know if someone broke it." Meaning: a joke that is also literally true. HIDDEN FROM VIEWER: he knows what she signed; the kiss is not part of the run. Don't play: a double edge — nothing may tell the viewer he knows.`

`final script.md` của phim mới không chứa một chữ nào của Map (test `test_assemble_exports_a_separate_map_and_leaves_the_script_clean`).

## 5. Fixture viết tay (r032 Ep10–14, 11 cảnh)

**Thành phần (đủ các loại cảnh yêu cầu):**
- đối đầu: Ep12 Sc1;
- che giấu: Ep10 Sc2, Ep11 Sc1–2;
- phát hiện sự thật: Ep13 Sc1;
- chuyển quyền lực: Ep13 Sc2, Ep14 Sc1;
- nối cảm xúc qua cảnh liên tục: Ep13 Sc2 → Ep14 Sc1;
- cảnh miễn hợp lệ: Ep10 Sc1, Ep10 Sc3, Ep12 Sc2.

**Kiểm máy:** `lint` 0 lỗi. Mỗi lỗi cấu trúc ở mục C8 có một bản đột biến bắt được (§8).

**Kiểm ngữ nghĩa độc lập** (agent mới, đọc tập trước, Map sau):
- *Vòng 1:* 5 `phải sửa`, 1 `cần xác minh` (`docs/perfmap_acceptance_20261202/fixture-semantic-qc.md`):
  - R1: Ep11 thiếu sự thật bị giấu của Alexander.
  - R2: Ep10 Sc2 có PURPOSE trái trang và thiếu beat của Lily.
  - R3: chuỗi POWER Ep12–13 sai.
  - R4, R5: `EXIT` Ep14 bỏ trạng thái cốt lõi.
  - R10: câu "crying in a car" không có nguồn trên trang.
- *Sửa → kiểm lại 1:* hết cả 6 mục, sinh 1 `phải sửa` mới (R12: POWER Ep13 Sc2 mâu thuẫn `WHY`).
- *Sửa → kiểm lại 2:* **0 mục mở** (`fixture-semantic-recheck-1.md`, `-2.md`). Bản trước mỗi vòng lưu ở `fixture-before-recheck*/`.

**Bonus, lỗi có sẵn của r032:**
- R10 lộ ra một lỗi liên tục mà QC r032 không bắt được. Ep14 r032 có "You had a man take pictures of me crying in a car.", nhưng Lily khóc ở cầu thang bệnh viện (Ep5 sc3), không khóc trong xe (Ep6).
- Trong fixture đã sửa câu này (ghi chú trong `run.json` của fixture). **`runs/r032-hired-bride` không sửa.**

## 6. Kiểm thử tự sinh Map bằng bước viết thật

Sandbox `runs/x-perfmap-trial/`:
- chép chỉ đọc thiết kế, hồ sơ, kế hoạch và Ep01–09 từ r032 (Ep01–09 giống từng byte);
- không có niêm phong cổng, vì đây là thử bước 5, không phải một phim.

Bốn agent mới, mỗi agent một phiên riêng, không đọc fixture hay các lượt chạy khác:

| Bước | Kết quả |
|---|---|
| Bổ sung hồ sơ theo thẻ 01 mới | Thêm mặt nạ / "khác người gần nhất" / khi tổn thương cho 5 nhân vật chính; 7 nhân vật phụ cố ý để trống. Không dùng `[OWNER?]`. Tự báo một nhãn `[IDEA]` có thể sai ("grandfather's hotels"). Hồ sơ 1.911 → 2.466 từ (+29%) |
| Lô 1: Ep10–12 + Map | `lint` 0 lỗi lần đầu. 5/5 cảnh có Map. Người viết tự sửa 2 cảnh suýt "chỉ hiểu nhờ Map" (thêm hành động lên trang) |
| *(siết spec §7 về độ dài sau lô 1, xem §10)* | |
| Lô 2: Ep13–14 + Map (đọc Map lô 1) | `lint` 0 lỗi lần đầu. 4/4 cảnh có Map. Liệt kê đúng các `EXIT` của Ep10–12 đã dùng và ở đâu; không cần `ENTRY`; tự quyết "both contracts" trong phạm vi được giao |
| QC ngữ nghĩa độc lập | `runs/x-perfmap-trial/qc/perfmap-semantic-qc.md` |

**Kết quả QC ngữ nghĩa của Map tự sinh:** 3 `phải sửa`, 4 `lựa chọn sáng tạo`.
- Mục `phải sửa`:
  - R1: Ep14 Sc1 không ghi nỗi nghi "mái nhà có thật không" — lời hứa trung tâm của IDEA.
  - R2: POWER đầu Ep12 sai.
  - R4: `EXIT` Ep13 Sc1 ghi điều Lily chưa thể biết.
- Người kiểm kết luận:
  - không cảnh nào chỉ hiểu được nhờ Map;
  - không có chỉ dẫn máy quay;
  - hồ sơ làm các nhân vật phản ứng khác nhau theo động cơ, không có khác biệt giả;
  - mọi thay đổi cảm xúc chính đều có tác nhân trên trang;
  - chỉ có 2 lời cấm gọi tên nét mặt ("a knowing look", "tears").
- Vòng sửa bước 8 cho bộ này **chưa chạy** (xem §10).

## 7. Kết quả cổng và test

| Kiểm | Kết quả |
|---|---|
| Baseline trước sửa (UTF-8) | 121 test OK |
| Sau sửa (UTF-8, `PYTHONUTF8=1`) | **154 test OK** (121 cũ + 33 mới) |
| Console cp1252 mặc định | 7 ERROR `UnicodeEncodeError` trong `R023RunnerFlow`, **trùng khớp danh sách baseline** (lỗi môi trường có sẵn, không phải regression) |
| `dna.py lint-shared` | OK (14 file dùng chung, kể cả spec mới) |
| Tương thích ngược, 18 lượt chạy cũ thật | Công cụ cũ (checkpoint) và mới chạy trên cùng bản sao: `check --gate design/script`, `--json`, `carry`, `revalidate`, `assemble` → stdout và mọi file sau `assemble` **giống từng byte, 18/18**; không sinh file mới |
| Ghi chú | 11/18 lượt chạy cũ, khi ghép lại hôm nay (bằng công cụ cũ hay mới đều như nhau), cho `final script.md`/export khác bản đang lưu, do được ghép bằng phiên bản công cụ trước đó. Khác biệt có sẵn, không do thay đổi này; các lượt chạy thật không bị ghép lại |

33 test mới:
- `PerfMapFixture` (5): fixture sạch; báo cáo đếm cảnh; cảnh miễn vẫn vào bảng liên tục; từ biểu hiện và độ dài chỉ là gợi ý; lý do miễn nhắc cảnh khác không bị đọc nhầm.
- `PerfMapStructural` (14): mọi lỗi C8 kèm bản đột biến, gồm Basis trỏ tập sau (C3), Basis trỏ tập trước hợp lệ, Basis không truy được, thiếu file, lượt chạy mới không có Map.
- `PerfMapVersioning` (4): phim cũ không bắt buộc; phim mới thiếu dấu vẫn bắt buộc; runner ghi dấu.
- `PerfMapGate` (5): `freeze` chép Map; cổng đóng khi chỉ đúng schema mà chưa có đối chiếu; lỗi cấu trúc đóng cổng; Map sửa sau niêm phong → mã 2; `assemble` xuất riêng, script sạch, phụ lục nguồn có `[char:]`/`[design:]`.
- `PerfMapRunner` (4): spec vào danh sách phải đọc; một lượt sửa lỗi cấu trúc; còn lỗi → `Stop`; Map sạch → không gọi thêm.
- `PerfMapLegacy` (1): phim cũ không theo dõi `performance/`, không xuất Map.

## 8. Mức tăng dữ liệu, token, thời gian

**Đo được (số từ):**

| | Tập (từ) | Map tất cả | Map nội dung (không tính `Basis`) | Cảnh có Map |
|---|---|---|---|---|
| Fixture viết tay sau 2 vòng QC | 1.571 | 1.345 (86%) | 1.090 (**69%**) | 8/11 |
| Tự sinh lô 1 (Ep10–12) | 1.212 | 1.148 (95%) | 947 (78%), 229–264 từ/cảnh | 5/5 |
| Tự sinh lô 2 (Ep13–14, sau khi siết spec) | 781 | 723 (93%) | 564 (72%), 147–182 từ/cảnh | 4/4 |

- `final script.md`: **+0 từ do Map**.
- Kịch bản tự sinh Ep10–14 dài hơn bản r032 cùng tập: 1.839 so với 1.471 từ (+25%), ước 7,8 so với 6,5 phút. Một phần do người viết đưa nghĩa lên trang (khuyên tai rơi, "That wasn't a loan."). Không tách được phần nào do Map, phần nào do người viết khác.
- Hồ sơ nhân vật +29%.

**Token và thời gian:**

| Lượt | Thời gian | Token |
|---|---|---|
| Bổ sung hồ sơ | 3,6 phút | 140k |
| Lô 1 (3 tập) | 7,5 phút | 242k |
| Lô 2 (2 tập) | 6,3 phút | 240k |
| QC ngữ nghĩa | 11,1 phút | 240k |
| Kiểm lại 1 | 2,2 phút | — |
| Kiểm lại 2 | 3,6 phút | — |

- Token ở đây là tổng token của agent theo số liệu của harness, không phân tách vào/ra.
- Nền so sánh: lô 5 tập cũ (runner headless, r020–r023) mất 3,0–7,7 phút, 17–50k token đầu ra, $2,0–3,4.
- Hai cách đếm không cùng thước, nên **không kết luận được mức tăng token đo thật**.

**Ước tính (không phải số đo):**
- Map ≈ 1,3 token/từ → ~2,4k token đầu ra cho 5 tập, tức khoảng +5–7% so với ~35k token đầu ra một lô cũ.
- Thêm đầu vào: spec (~3k token) cho mỗi lượt viết/kiểm, cộng Map liên quan của lô trước (~1–2k).
- `lint` / `report` chạy dưới 1 giây.

## 9. Hướng dẫn cho phim mới

Xem `workflow/PERFORMANCE_MAP.md` §8 (ai làm gì) và §10 (năm bước):
1. Chạy như cũ. Runner tự ghi `"performance_map": 1`; phiên tương tác ghi tay ở bước 0 (`CLAUDE.md`).
2. Bước 1: hồ sơ có nhãn nguồn và các trường mới khi có nội dung thật.
3. Bước 5: mỗi tập một `performance/epNN.md`, chạy `python -B -I tools/perfmap.py lint <run> --eps a-b`.
4. Bước 7: báo cáo có `## Đối chiếu Performance Map`. Thiếu mục này thì cổng kịch bản đóng.
5. Bước 9: bàn giao `final script.md` cùng `export/<Title>-Performance-Map.md`. Mẫu: `docs/perfmap_acceptance_20261202/sample-export-Performance-Map.md`.

Chạy test: `PYTHONUTF8=1 python -B -I -X utf8 -m unittest discover -s tests`.

## 10. Vấn đề còn tồn tại

1. **Độ dài vượt ngưỡng mềm ở cụm dày đối đầu.**
   - Cả Map viết tay đã qua QC lẫn Map tự sinh đều ở mức ~70–78% số từ của tập trên Ep10–14, xa mục tiêu ~35%. Cảnh micro drama ngắn (~150–200 từ), nên ~100–150 từ ý nghĩa cho một cảnh khó đã gần bằng cảnh.
   - Người kiểm độc lập đánh giá phần lớn phần vượt ở fixture là thông tin cần; ở bản tự sinh lô 1 có ~25–30% có thể cắt.
   - Sau khi siết spec §7 (Meaning 1–2 câu, phần lớn cảnh 1–2 beat), lô 2 ngắn hơn ~40% mỗi cảnh nhưng vẫn trên 120 từ.
   - Chưa đo trên toàn phim (các cụm cầu nối sẽ kéo tỷ lệ xuống). **Cần chủ dự án quyết:** giữ ngưỡng 120 từ / 35% (QC tiếp tục ghi nhận phần vượt) hay nâng ngưỡng mềm.
2. **Tính chọn lọc của Map tự sinh yếu:** hai người viết AI đều lập Map cho 100% cảnh (9/9), trong khi fixture miễn 3/11. Đoạn thử dày đối đầu, nên chưa kết luận được trên toàn phim.
3. **`POWER` và `EXIT` là chỗ sai nhiều nhất** ở cả Map người viết lẫn AI viết: chuỗi quyền lực mâu thuẫn, `EXIT` bỏ trạng thái cốt lõi hay ghi điều nhân vật chưa biết. Không công cụ nào bắt được những lỗi này, chỉ người kiểm (đã bắt được trong thử nghiệm).
4. **[Đã giải quyết ở §10b]** ~~Bước 8 với người viết AI chưa chạy thử:~~ 3 `phải sửa` của Map tự sinh còn mở. Cơ chế giữ cổng khi Map đổi sau niêm phong đã có test, nhưng chất lượng một vòng sửa Map do AI làm chưa được kiểm.
5. **Runner headless chưa chạy thật** với Map: đường đi của runner chỉ được kiểm bằng test với mô hình giả lập. Lượt thử dùng agent tương tác. Lần chạy phim mới đầu tiên là lần kiểm thật.
6. **Danh sách từ gợi ý biểu hiện có nhiễu**, ví dụ "second" (thứ hai) bị gắn cờ. Không sao vì nó chỉ là gợi ý, nhưng người kiểm phải lọc.
7. **Lỗi có sẵn trong r032:** Ep14 "crying in a car" không có nguồn. Chưa sửa, vì không được sửa lượt chạy cũ; chủ dự án quyết.
8. **Sandbox `runs/x-perfmap-trial/` còn lại** để tham khảo: không có niêm phong, Ep01–09 không có Map (`lint` toàn bộ báo 9 lỗi, đúng thiết kế). Người viết lô 2 thêm một biên lai $61.000 chưa có trong Facts; ở phim thật, QC kịch bản sẽ xét.

## 10b. Hoàn tất nghiệm thu (chỉ dẫn của chủ dự án, 02/12/2026)

**Bước 8 trên sandbox `runs/x-perfmap-trial/`.** Chuỗi chạy:
1. `gate.py freeze` (tạo `draft-1/performance/`).
2. Một người viết mới làm bước 8 theo thẻ 08 cho R1, R2, R4. Cả ba là lỗi Map nên chỉ sửa `performance/`; trang đã đủ nghĩa, không tập nào đổi. `FIX-LOG.md` có mục `## Kịch bản`.
3. Runner `lint`: 0 lỗi.
4. Cùng người kiểm đã ký báo cáo kiểm lại (`qc/perfmap-semantic-recheck-1.md`): R1, R2, R4 → `đã sửa`, có Trước/Sau, không làm mềm. Người kiểm nêu thêm R8 (`phải sửa`): POWER Ep13 Sc1 → Sc2 mâu thuẫn — sót từ lần chấm đầu, không do vòng sửa.
5. Vòng sửa duy nhất của R8: Ep13 Sc1 đổi thành `POWER: none at stake` (cảnh một người). Theo gợi ý R5, bỏ thêm beat thừa ở Ep11 Sc2.
6. Kiểm có phạm vi (`qc/perfmap-semantic-recheck-2.md`): R8 `đã sửa`, **không mâu thuẫn mới, 0 mục mở**.

**Trạng thái ba lỗi được giao:** R1 `đã sửa` · R2 `đã sửa` · R4 `đã sửa`. Còn lại R3, R5, R6, R7 là `lựa chọn sáng tạo`; R5 là độ dài, Map Ep10–14 còn 76% số từ của tập.

**Spec làm rõ** (`workflow/PERFORMANCE_MAP.md`, không thêm module hay cơ chế QC):
- §3 `POWER`: chỉ khi cảnh thực sự có vấn đề kiểm soát hay vị thế; tự nguyện phá quy tắc tình cảm rồi hôn nhau không mặc nhiên là chuyển quyền; cho phép `none at stake`.
- §3 `EXIT`: không tóm tắt cảnh; không bao giờ gán điều nhân vật chưa biết.
- §7: không tạo beat khi ý nghĩa đã rõ trên trang, không có nguy cơ diễn sai đáng kể và không có trạng thái cần truyền tiếp.
- Ngưỡng mềm **giữ nguyên**: ~120 từ/cảnh, ~35% toàn phim, phần lớn cảnh 1–2 beat, cảnh phức tạp được vượt khi thật sự cần.

**Phụ lục nguồn khi export:** chỉ còn nội dung của đúng trường hồ sơ hay lượt thiết kế được trỏ tới, bỏ dòng mô tả nhân vật lặp ở mỗi trường. Basis dạng trích dẫn chỉ ghi nơi lấy, không lặp lại câu đã có trong Map. Mẫu: 780 → 642 từ (−18%); khả năng truy xuất giữ nguyên.

**Kiểm cuối:**
- 154 test OK (UTF-8). Console cp1252 cho đúng 7 lỗi cũ như baseline.
- `lint-shared` OK.
- 18 lượt chạy cũ giống từng byte giữa công cụ cũ và mới.
- Mã băm DNA không đổi.
- Kiểu xuống dòng của mọi file sửa khớp bản gốc.

**Checkpoint phiên bản hoàn thành:** `docs/release_perfmap_20261202/` (kèm `SHA256SUMS.txt`).

## 11. Đã xác minh / chưa xác minh

**Đã xác minh:**
- Cấu trúc và cổng: lint, theo dõi sau niêm phong, `freeze`, `export`, tương thích ngược giống từng byte trên 18 lượt chạy cũ.
- Test: 154 OK, không regression; `lint-shared` OK.
- Map tự sinh qua lint ngay lần đầu ở cả hai lô.
- Truyền trạng thái qua ranh giới lô bằng `EXIT` hoạt động trên một cặp lô.
- Người kiểm độc lập bắt được lỗi ngữ nghĩa thật (POWER, EXIT, sự thật bị giấu) mà schema không bắt.
- Fixture đạt sau hai vòng sửa.
- Bước 8 do AI làm trên Map tự sinh: 3 lỗi được giao đã sửa; mục mới R8 có một vòng sửa; còn 0 mục mở (§10b).
- Map không chứa chỉ đạo máy quay; chỉ có 3 lời cấm gọi tên nét mặt, đều đã được ghi nhận.
- Không cảnh nào chỉ hiểu được nhờ Map.

**Chưa xác minh:**
- Hiệu quả diễn xuất trên video.
- Một phim mới chạy trọn qua runner headless.
- Tỷ lệ độ dài trên toàn phim.
- Chi phí thực tế (mức tăng token và tiền đo cùng thước với lô cũ).
- Thời lượng thật.
