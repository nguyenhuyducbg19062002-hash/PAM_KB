# Triển khai kiến trúc đa DNA và cơ chế đặc biệt (P1–P4) — 05/12/2026

Thiết kế: `docs/KIEN_TRUC_DA_DNA_CO_CHE_20261205.md`. Chủ dự án duyệt P1–P4 ngày 05/12/2026, có điều chỉnh (không giới hạn cứng số DNA đồng chi phối; BCQB có thể là đồng chi phối hoặc bổ trợ, chỉ qua lớp tích hợp; pipeline tự xử lý chồng lấn; không thêm bước; không tạo bộ DNA rút gọn cố định; đo context và chi phí). Tài liệu này ghi **cái đã làm**, không lặp lại lý do thiết kế.

Bản chụp trước khi sửa: `docs/before_multidna_20261205/` (`SHA256SUMS.txt`). Không sửa văn bản DNA nào; năm DNA mới là bản chép nguyên byte (test `test_multidna` so `sha256` trong manifest).

## 1. Vai trò DNA

| Vai trò | Nghĩa | Ghi ở đâu |
|---|---|---|
| chính | DNA của dòng `GENRE:` | `00-intake.md` dòng 1, `run.json` `genre` |
| đồng chi phối (`co-dominant`) | lời hứa độc lập của IDEA, đọc toàn văn ở thiết kế và hai lần kiểm | `DNA-ROLE: <PACK> co-dominant` |
| bổ trợ (`supporting`) | chỉ dùng chức năng đã chọn; đọc adapter và trích đoạn nguyên văn | `DNA-ROLE: <PACK> supporting` |
| lớp vỏ (`shell`) | chỉ mượn bề mặt, không nạp gì | `DNA-ROLE: <PACK> shell` |

- Bước 0 xếp vai trò bằng `dna.py catalog` (danh mục ngắn) rồi `dna.py identity <PACK…>` (mục bản sắc nguyên văn), sau đó mới đọc sâu. Không giới hạn số DNA đồng chi phối.
- Chỉ dừng khi không xác định được DNA chính, khi thể loại không có DNA là động cơ chính hoặc đồng chi phối, hoặc khi phải đổi một yêu cầu tường minh của chủ dự án hay không giữ được IDEA. Luật cũ "không chắc giữa hai mã → dừng" đã bỏ.
- Mã mục có tiền tố pack ở phim nhiều DNA (`TRUNG_SINH:I.4`). Phim một DNA không đổi gì (không tiền tố, không dòng vai trò).
- Hồ sơ dùng DNA theo phim: dòng `DNA-USE: <PACK> <mục…>` ở thiết kế và cột `DNA (mục)` của bảng tập. Runner tái dùng hồ sơ này ở mọi bước sau; không có bản DNA rút gọn nào được lưu cố định.

## 2. Nạp DNA theo vai trò và bước (`tools/dna.py`)

`python -B -I tools/dna.py stage-files <run> <bước>` là danh sách file duy nhất mỗi bước phải đọc. Trích đoạn được cắt nguyên văn theo mã mục vào `<run>/.runner/dna/<PACK>.<bước>.md`, tạo lại mỗi lần gọi.

| Bước | Chính (pack mới) | Chính (BCQB) | Đồng chi phối | Bổ trợ |
|---|---|---|---|---|
| 0 nạp | adapter | adapter | `@identity` | `@identity` |
| 1 thiết kế, 4 sửa thiết kế | DNA + adapter | DNA + adapter | DNA + adapter | adapter + `@identity` + `@tiers` |
| 2 chia tập | adapter + `@always` + `@use` | DNA + adapter | adapter + `@always` + `@use` | adapter + `@use` |
| 3 kiểm thiết kế, 7 QC | DNA + adapter | DNA + chuẩn QC + adapter | DNA (+ chuẩn QC nếu có) + adapter | adapter + `@identity` + `@tiers` + `@use` |
| 5 viết, 8 sửa | adapter + đoạn gắn theo tập | DNA + adapter + đoạn gắn | đoạn gắn theo tập | không |

- `@identity`, `@tiers`: mã mục trong `manifest.json` (`identity`, `tier_summary`); `@always`: `bind_always.write`; `@use`: `tier_summary` + `DNA-USE` của phim.
- Người kiểm (3, 7) luôn có toàn văn DNA chính và đồng chi phối, nên vẫn đối chiếu được với DNA gốc. DNA bổ trợ: người kiểm có trích đoạn; nghi một nguyên lý quan trọng bị bỏ sót thì đọc đúng mục đó trong file DNA gốc theo chỉ mục mục (thẻ 03, 07).
- Bước 4 (sửa thiết kế): khi danh sách nạp của bước sửa nhẹ hơn của bước 1, runner nạp danh sách bước 1 (`Runner.fix_files`), để người sửa không mất DNA mà người thiết kế đã có.
- Đường đi một DNA BCQB: prompt runner trùng byte với bản trước khi sửa (84 phép so trên r036, r035, r032; 0 khác biệt). `gate.py check` cho cùng kết quả trên r022, r023, r032, r035, r036.

## 3. Cơ chế đặc biệt (`mechanics.md`)

- Chỉ có khi thiết kế xác định phim có cơ chế đặc biệt (dòng `Special mechanism:` ở `01-story-design.md`). Lượt chạy mới mang `"mechanics": 1` trong `run.json`; lượt chạy cũ không bị kiểm.
- Năm phần, mỗi sự thật chỉ ở một chỗ: **luật** (`M#`), **hình thái và năng lực** (`M#.K#`), **bản đồ khai thác** (`X#`, phần bắt buộc duy nhất khi có hồ sơ), **lộ trình** theo tập, **trạng thái** (`M#.S#`: `shown` / `hidden` / `open`; `hidden` phải có tập gieo và tập lộ). "Đã thiết kế nhưng chưa lộ" (`hidden`) tách khỏi "còn mở" (`open`).
- Không bắt buộc giao diện, cấp độ hay nâng cấp. Mọi giới hạn phải có nhãn nguồn (DNA, IDEA hoặc logic đã đặt); giới hạn thêm vào chỉ để làm yếu nhân vật là phát hiện ở bước 3.
- Bảng tập có cột `Cơ chế` (đặt trước `Phút dự kiến`); Performance Map có thẻ `[mech: M1.K2]`.
- `python -B -I tools/mechanics.py lint <run>`: mã trùng, mã mồ côi, trạng thái sai, tập ngoài khoảng, năng lực được dùng trước khi lộ mà không có gieo. Lỗi cấu trúc đóng cả hai cổng (`gate.py`, `Mechanics: …`).

## 4. Đã sửa, hợp nhất, loại bỏ

| Loại | Gì |
|---|---|
| Sửa | `WORKFLOW.md` §1b (vai trò, bảng nạp); thẻ bước 00–05, 07, 08; `GENERAL_QC.md`; `PERFORMANCE_MAP.md` (thẻ `mech`); `_TEMPLATE/ADAPTER.md`, `_TEMPLATE/manifest.json`; `ADD_NEW_DNA.md` §3; `registry.json` (năm pack mới, bảng `aliases`); `CLAUDE.md`; `tools/dna.py`, `run.py`, `gate.py`, `perfmap.py`; `BATCONG_QUABAO/manifest.json` (chỉ thêm `identity`, `tier_summary`) |
| Thêm | Năm pack `HE_THONG`, `DI_NANG`, `SINH_TON_TAN_THE`, `TRUNG_SINH`, `XUYEN_KHONG` (DNA nguyên byte + adapter + manifest); `tools/mechanics.py`; `tools/cost_report.py`; `tests/test_multidna.py`. Không thêm bước, không thêm vòng QC |
| Hợp nhất | "Quy tắc năng lực" trong `Facts to preserve` → `mechanics.md`; kỳ vọng về cơ chế → dòng trong `Sổ tổn thất và mong chờ`; nhất quán cơ chế → G8 có sẵn |
| Loại bỏ | Luật "không chắc giữa hai mã → dừng"; câu "workflow không nạp hai DNA cùng lúc" (`ADD_NEW_DNA.md` §3); OPEN_ISSUES D3 đóng |

Năm adapter mới đều qua người kiểm độc lập (Agent mới) và kiểm lại tới khi đạt: `docs/p4/adapter_review_*.md`, nhật ký sửa `docs/p4/adapter_fix_*.md`. Luật đọc rút ra khi kiểm: danh sách "được phép" trong adapter là danh sách mở nhưng chỉ áp cho câu trao quyền chọn; trong câu cấm hay câu bảo toàn, mỗi vế nối bằng "hoặc" là một mệnh đề riêng; ở module có điều kiện, chỉ việc kích hoạt là tùy chọn, bảo toàn sau khi kích hoạt là bắt buộc.

## 5. Đo chi phí

`python -B -I tools/cost_report.py <slug> [--json]` đọc `D:\MICRO_DRAMA_DNA_TEST_LOGS\<slug>\`: mỗi lần gọi có chi phí, token, context tối đa (input + cache đọc + cache tạo lớn nhất trong một lượt trả lời), byte DNA đã Read, byte prompt, byte đoạn DNA gắn; tổng phim và bảng nạp lặp lại.

Mốc so sánh r023 (BCQB, trước thay đổi): 30 lần gọi, $90,8, context tối đa 382.166 token; DNA và adapter BCQB được 12 lần gọi đọc, ≈1,15 MB.

## 6. Kiểm thử P4

Bảy lượt chạy `runs/p4-t1…t7`, IDEA kiểm thử do AI viết (`docs/p4/ideas/`), vai trò dự kiến do người kiểm mù xác định trước (`docs/p4/roles_blind.md`). Kết quả, chi phí và các điểm còn mở: báo cáo cuối P4 (`docs/p4/BAO_CAO_P4_20261205.md`).
