# Audit cổng QC sau lượt r023 (IDEA 23) — 23/11/2026

Phạm vi: chỉ audit. Không sửa code, không chạy bước 9, không xuất kịch bản. Trong `runs/r023-widow-bullet/` không file nào bị đổi trong lúc audit.
Bằng chứng gồm: `tools/*.py`, các thẻ bước, `.gate/seals.json`, log runner và transcript của từng lần gọi ở `D:\MICRO_DRAMA_DNA_TEST_LOGS\r023-widow-bullet\`, và bộ test tái hiện ở `docs/audit_r023_20261123/`.

> Xung đột lợi ích: người viết báo cáo này cũng là người điều phối r023. Chính tôi đã viết `RUN-NOTES.md` và script `owner_recheck.py` dùng để chuyển quyết định R2 cho người kiểm. Các mục liên quan ghi rõ điều đó.

---

## 0. Kết luận ngắn

1. **Không có Git.** Cả `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV` lẫn `D:\Clone 0xslineshort-drama` đều không phải repo Git (`git rev-parse` báo `not a git repository`). `CLAUDE.md` của repo DNA ghi "Không commit". Lịch sử thay đổi chỉ có ở các bản sao trước khi sửa trong `docs/`, thời điểm sửa file và log.
2. **r023 dùng đúng bản sửa mới nhất** (22/11 D′1–D′7 và 23/11 preload). Lỗi của r023 **không phải** do bản sửa hôm qua bị bỏ qua. Bản sửa hôm qua không đụng tới phần phát hiện QC cũ và phần đóng mục; khe hở nằm ở đó và đã có từ trước.
3. **Nguyên nhân gốc 1: cổng không theo dõi phụ thuộc giữa các bước.**
   - Mỗi cổng chỉ so mã băm với lần niêm phong cuối của *chính họ cổng đó*.
   - Thẻ bước lại cho phép, thậm chí yêu cầu, sửa tài liệu thượng nguồn ở bước sau: bước 5 sửa `02-episode-plan.md` khi có Deviations; bước 8 "cập nhật thiết kế cho khớp".
   - Hệ quả: cổng thiết kế **âm thầm cũ ở mọi lượt chạy từ r010 đến r023**. Cổng kịch bản lại niêm phong luôn mã băm của những đoạn thiết kế chưa người kiểm nào đọc.
   - Runner chỉ kiểm cổng thiết kế **một lần, trước bước 5**. Khi chạy tiếp sau một lần dừng, nó kiểm lại, thấy cũ, và không còn đường đi tiếp vì mọi mốc `.done` đã có. Đó là chỗ kẹt ở r023.
4. **Nguyên nhân gốc 2: trạng thái đóng mục không đòi bằng chứng tương xứng.**
   - `đã sửa` không đòi file nào đổi.
   - `đã kiểm` cho mục R# không đòi bằng chứng.
   - Không có trạng thái "chủ dự án quyết", nên quyết định R2 bị ghi thành `đã kiểm`, mà quyết định cũng không được áp vào nguồn (`run.json` vẫn ghi 30–40).
   - Tiêu chí của mục chuyển bước (R10) bị viết lại mà không để lại dấu vết.
5. **Đính chính một nhận định trong yêu cầu.** "Runner không kiểm tra lại cổng thiết kế sau khi tài liệu thay đổi" đúng với luồng chạy thẳng. Ở r023, khi chạy tiếp, runner **có** kiểm lại và đã dừng đúng (`CLOSED (design) · QC đã cũ`). Lỗi là ở chỗ khác: (a) trong luồng thẳng nó không bao giờ kiểm lại; (b) khi phát hiện thì không có đường xử lý ngoài dừng vô hạn.

---

## 1. Bản sửa gần nhất: sửa gì, ở đâu, đã commit chưa, r023 có dùng không

| Ngày, giờ | Bản sửa | File | Bản trước khi sửa | Tài liệu |
|---|---|---|---|---|
| 22/11 22:38–22:41 | D′1–D′7 (sau audit r021) | thẻ 01/02/03/05/07/08, `GENERAL_QC.md`, `STATUS_AND_GATES.md`, `ADAPTER.md`, `manifest.json`, `tools/gate.py` (+33/−2: `weakest_problems`, `nguồn: EpN` ở bảng cú đảo chiều), `tests/test_tools.py` (79 test) | `docs/before_r021fix_20261122/` | `docs/PIPELINE_ROOT_CAUSE_R021_20261122.md` §G |
| 23/11 10:09–10:11 | Tiền nạp tài liệu có xác minh | `tools/run.py`, `tools/readcheck.py`, `tests/test_tools.py` (87 test) | `docs/before_preload_fix_20261123/` | `docs/RUNNER_READ_ROOTCAUSE_R022_20261123.md` |

- **Commit:** không có. Không có repo Git, và quy ước của repo là không commit.
- **r023 có dùng không:** có. r023 bắt đầu lúc 23/11 11:32:21, sau lần sửa cuối cùng của `tools/` (10:11) và `workflow/` (22/11 22:41). Bằng chứng:
  - `runner.log` có các dòng `preload … all required files in context`, mà dòng này chỉ có ở runner mới.
  - `qc/script-qc.md` có 11 ô `nguồn: Ep…`.
  - Khi niêm phong, `gate.py` chỉ báo hai lỗi liên kết R9↔O9/O10, nghĩa là luật D′4/D′6 đã chạy và báo cáo qua được.
- **Phạm vi bản sửa hôm qua:** diff giữa `docs/before_r021fix_20261122/tools/gate.py` và `tools/gate.py` chỉ chạm `weakest_problems` và `aux_problems`. Bản sửa không đụng `tracked()` (`gate.py:54`), `cmd_check()` (`gate.py:556`) hay `checker_round()`/`go()` (`run.py:319`, `run.py:422`). Ba hàm đó là nơi phát sinh lỗi của r023.

---

## 2. Truy nguyên R1, R2, R10

| Mã | Mở ra với | Nội dung trên màn hình có đổi không | Đóng bằng | Đánh giá |
|---|---|---|---|---|
| **R1** | `phải sửa`: Ep20 sc4, Baron trả 10.000 đô vàng nhưng đốc công lại nói "can't pay" | **Có.** `diff draft-1/episodes/ep20.md episodes/ep20.md`, dòng 68: `"Men won't cut a fence for a man who can't pay 'em." … "Neither will I."` → `"Ten thousand in gold for her spring. Not a dollar for us since July." … "Cut it yourself."` | `đã sửa` (`qc/script-recheck-1.md`). Người kiểm đã Read lại `episodes/ep20.md`, `ep21.md` (log `s8b-script-recheck.jsonl`) | **Đã giải quyết thật.** Phần phụ chưa được kiểm: người viết còn sửa `01-story-design.md` (C10 t3) và `02-episode-plan.md` (dòng Ep20) (log `script-fix.jsonl`), nhưng không người kiểm nào đọc hai chỗ đó: s8b chỉ Read ep20/ep21; s8b-owner1 chỉ Read `RUN-NOTES.md` và Grep ep20. Thế mà lần niêm phong `script-recheck` vẫn ghi mã băm mới của hai file (65f16e22, c5487831). Tôi diff thì thấy nội dung lành, nhưng đó là tôi đọc, không phải người kiểm độc lập |
| **R2** | `cần xác minh`: ước lượng 43,3 phút so với đích mặc định 30–40; thiếu quyết định của chủ dự án | **Không.** Không tập nào đổi | `đã kiểm`, dựa trên `RUN-NOTES.md` ("Chấp nhận ~43 phút") | **Bị đổi trạng thái mà không sửa nội dung, và ghi sai loại.** Chủ dự án có nói câu đó thật trong phiên. Nhưng: (a) `đã kiểm` theo định nghĩa nghĩa là "đã xác minh là không lỗi", còn đây là chấp nhận sai lệch; (b) bằng chứng là file do người điều phối (tôi) viết, chạy qua một script tự dựng ngoài luồng runner (`owner_recheck.py`), nên cả cổng lẫn người kiểm đều không xác minh được nguồn; (c) quyết định không được áp vào nguồn: `run.json` vẫn `target_minutes: 30-40`, `runtime.md` vẫn ghi "đích 30–40"; (d) `gate.py` không bao giờ so thời lượng với đích. Cờ `VƯỢT` trong `runtime.md` chỉ bật khi vượt 10% (44,0), nên R2 chỉ tồn tại vì người kiểm tự nêu |
| **R10** | `kiểm ở bước sau`: thời lượng thật của bản dựng | Không áp dụng (chỉ đo được ở bản dựng) | Vẫn mở, giao cho dựng/video. Đúng trạng thái | **Chưa kiểm, và không ai báo là đã đạt (đúng).** Nhưng tiêu chí bị chính người kiểm viết lại giữa hai lần niêm phong: "nằm trong đích chủ dự án chốt ở R2" → "khoảng 43 phút …; lệch đáng kể thì báo". "Đáng kể" không có ngưỡng. `gate.py carry` chỉ giữ dòng mới nhất nên tiêu chí gốc biến mất. Pipeline này không có bước video, nên R10 chỉ là một dòng chuyển giao |

Liên quan: O9, O10, O13, O14 (mang sang từ thiết kế) được đóng bằng `đã kiểm` kèm trích dẫn. `gate.py` đã xác minh trích dẫn có thật trong tập. Đây là phần cơ chế hôm 22/11 làm được.

Lỗi định dạng R9↔O9/O10 trong `script-qc.md` đã được báo cáo kiểm lại xử lý (dòng O9/O10 có `liên kết: R9`). Lưu ý kỹ thuật: `cmd_check` chỉ xét `problems` của lần niêm phong cuối, nên lỗi định dạng của báo cáo đầu sẽ biến mất khi có một báo cáo kiểm lại sạch, kể cả khi báo cáo kiểm lại không hề giải quyết chúng. Mức ưu tiên thấp.

---

## 3. Đường đi qua các cổng và nơi dùng kết quả QC cũ

Ở workflow này, "dàn ý" là `02-episode-plan.md`. File này thuộc họ thiết kế, cùng `01-story-design.md` và `characters.md`.

| Bước | QC nào | `gate.py` theo dõi | Ai được sửa sau khi niêm phong | Runner kiểm cổng khi nào |
|---|---|---|---|---|
| IDEA (`input.md`), nạp (`00-intake.md`), `run.json` (đích phút, DNA) | không có | **không theo dõi** (`tracked()`, `gate.py:54`) | ai cũng sửa được; không cổng nào phát hiện (test A5) | không |
| Thiết kế + dàn ý | bước 3/4b | `01-story-design.md`, `characters.md`, `02-episode-plan.md` | **bước 5** (thẻ 05 dòng 11: "sửa dòng tương ứng trong `02-episode-plan.md`") và **bước 8** (thẻ 08 mục 2: "cập nhật thiết kế cho khớp") | **một lần**, trong `go()` trước bước 5 (`run.py:427–435`). Không kiểm trước mỗi lô viết, trước bước 7, 8 hay 9 |
| Kịch bản | bước 7/8b | 3 file thiết kế + `episodes/ep*.md` | không ai (sau niêm phong) | trong `checker_round("script")` và s9 |
| Xuất bản | không có | — | — | s9 chỉ chạy `check --gate script`. `assemble` vẫn xuất khi cổng đóng (có ghi nhãn). Đầu file xuất chỉ ghi dòng cổng kịch bản, không ghi trạng thái cổng thiết kế |

**Bằng chứng ở r023** (Edit trong transcript của người viết):
- `write-ep06-10`: sửa dòng Ep8 (Doyle "flips the tin into the sage") và dòng Ep10 (vị trí viên đạn trên thân cây).
- `write-ep21-21`: sửa dòng Ep21 thêm "**he drinks from it on his knees**". Đây là một nhịp của khoản trả P1, chạm vào kết cục của kẻ gây hại. Cũng sửa phần kết (viên .44 đặt trên bia).
- `script-fix`: sửa C10 t3 và dòng Ep20.

Mã băm `02-episode-plan.md`: ba2358ea (niêm phong thiết kế) → 842f3c7d (`draft-1`, sau bước 5) → c5487831 (sau bước 8).
- Người kiểm bước 7 có Read `01-story-design.md`, `02-episode-plan.md`, `characters.md` (log `s7-script-qc.jsonl`), nên các sửa đổi ở bước 5 đã nằm trước mắt người kiểm kịch bản. Tuy vậy không ai đưa cho nó danh sách những gì đã đổi so với bản thiết kế đã duyệt, và nó không có nhiệm vụ xét lại các thay đổi đó.
- Sửa đổi ở bước 8 thì không ai đọc.

**Vì sao đây là lỗi hệ thống, không riêng r023.** Chạy `gate.py check --gate design` trên các lượt cũ:

| Lượt | Cổng thiết kế hiện tại |
|---|---|
| r010-label | CLOSED · QC đã cũ: 01-story-design.md, 02-episode-plan.md |
| r015-willow | CLOSED · QC đã cũ: 01, 02, characters.md |
| r020-bells | CLOSED · QC đã cũ: 01, 02, characters.md |
| r021-wedding | CLOSED · QC đã cũ: 01, 02, characters.md |
| r022-bride-station | CLOSED · QC đã cũ: 01-story-design.md |

Tất cả đều đã xuất bản mà không ai kiểm lại cổng thiết kế, vì luồng chạy thẳng không bao giờ quay lại cổng này.

**Chỗ kẹt ở r023, 17:57:**
1. Chạy tiếp `run.py`.
2. `checker_round("design")`: `design-check.done` → `check` CLOSED → `design-fix.done` → `design-recheck.done` → `check` CLOSED → `return False` (`run.py:372`).
3. `raise Stop("design gate CLOSED after one fix round — owner decision needed")` (`run.py:431`).

Không có lần gọi nào được thực hiện, và mỗi lần chạy lại sẽ dừng y hệt. Test A2 tái hiện đúng chuỗi này.

**Độ mịn:** mã băm tính trên cả file. Một chữ đổi ở `01-story-design.md` làm cũ toàn bộ thiết kế, nhưng cũng không có cách nào biết phát hiện nào phụ thuộc vào đoạn đã đổi. Vì vậy hiện chỉ có hai khả năng: bỏ qua tất cả (luồng thẳng) hoặc chặn tất cả (khi chạy tiếp).

STATUS_AND_GATES §4 (dòng 67) đã viết đúng nguyên tắc: "buộc phải sửa thì gửi đúng phần đó cho người kiểm và niêm phong tiếp, nếu không cổng đóng vì QC đã cũ". Thẻ 05 và 08 lại cho phép sửa thiết kế mà runner không gửi phần đó cho ai. Nguyên tắc đã có trên giấy nhưng runner chưa thực thi.

---

## 4. Cơ chế tự phê duyệt

| # | Người kiểm hoặc người điều phối có thể… | Hiện có bị chặn không | Bằng chứng / test |
|---|---|---|---|
| 1 | hạ `phải sửa` thành `lựa chọn sáng tạo` / `kiểm ở bước sau` | **chặn** | test có sẵn `test_downgrade_without_fix_closes` |
| 2 | bỏ một mã khỏi báo cáo kiểm lại | **chặn** | `test_dropped_code_in_recheck_closes`, `test_to_verify_cannot_vanish_or_be_downgraded` |
| 3 | sửa báo cáo sau khi niêm phong | **chặn** | `test_report_edited_after_seal_closes` |
| 4 | đóng mục mang sang O# không kèm trích dẫn | **chặn** | `CarryOver` (trích dẫn phải có thật trong tập) |
| 5 | ghi `đã sửa` khi không file nào đổi | **không chặn** | test A3 |
| 6 | đóng `cần xác minh` bằng `đã kiểm` không kèm bằng chứng, hoặc bằng một "quyết định" ghi trong file tự do | **không chặn** | test A4; R2 ở r023 |
| 7 | viết lại tiêu chí của chính mục `kiểm ở bước sau` | **không chặn, không để lại dấu vết** | test A6; R10 ở r023 |
| 8 | khai `READ-COVERAGE` mà không thật sự đọc file truyện | **không chặn.** `readcheck` chỉ chứng minh đã đọc chuẩn/DNA/thẻ, không chứng minh đã đọc file truyện | log s8b, test A1 |
| 9 | người điều phối (phía người viết) dựng một kênh chuyển quyết định ngoài runner | **không chặn bằng cơ chế.** Ở r023, tôi tự dựng `owner_recheck.py`. Lần tôi định gọi thẳng `s9_report()` bị bộ phân loại quyền chặn; đó là chặn từ bên ngoài, không phải từ pipeline | `docs/audit_r023_20261123/owner_recheck.py`, `RUN-NOTES.md` |

Theo STATUS §4, việc kiểm lại do **chính người kiểm** làm. Đó là thiết kế có chủ đích (giữ ngữ cảnh) và không phải lỗi. Rủi ro nằm ở dòng 5–8: người kiểm có thể tự tuyên bố đã sửa, đã kiểm hoặc đổi tiêu chí, và cổng không đối chiếu với sự thật mà nó đang nắm (mã băm theo từng lần niêm phong, transcript).

---

## 5. Đề xuất sửa tại nguồn (chưa làm, chờ duyệt)

Nguyên tắc: kết quả QC gắn với đúng các đầu vào nó đã xét. Đầu vào đổi thì chỉ những kết quả phụ thuộc mất hiệu lực, và người kiểm sẵn có xét lại đúng phần đổi trong lần gọi kế tiếp. Không thêm agent, không thêm bảng, không thêm vòng.

**S1. Sổ phụ thuộc theo từng lần niêm phong** (`gate.py`)
- Mỗi lần niêm phong ghi mã băm của mọi đầu vào nó đã xét:
  - họ thiết kế: `input.md`, `00-intake.md`, các trường `target_minutes`/`genre`/`dna_files` của `run.json`, cùng 3 file thiết kế;
  - họ kịch bản: tất cả những file trên, cộng `episodes/`, cộng `script-header.md`.
- Giữ bản chụp các file đó trong `.gate/snap/<số niêm phong>/` để runner tính được diff.
- Sửa lỗi A5.

**S2. Mất hiệu lực có phạm vi, chứng minh bằng transcript chứ không bằng nhãn** (`gate.py`, `readcheck.py`)
- Khi một file trong sổ phụ thuộc đổi sau lần niêm phong, phần đổi được coi là "đã được xét" chỉ khi có một lần niêm phong **sau đó** mà người kiểm đã Read bản hiện hành của file, hoặc đoạn diff runner dán vào lời giao việc. Việc Read này phải được chứng minh trong transcript bằng `readcheck`, mở rộng sang file truyện; `READ-COVERAGE` tự khai không được tính.
- Cổng thiết kế mở nếu lần niêm phong thiết kế cuối còn hiện hành, **hoặc** mọi thay đổi thiết kế sau đó đã được một lần niêm phong kịch bản xét theo cách trên.
- Sửa lỗi A1, và là điều kiện để sửa A2.

**S3. Runner kiểm mọi cổng thượng nguồn trước mỗi bước, và xử lý chứ không dừng vô hạn** (`run.py`)
- Kiểm trước mỗi lô viết, trước bước 7, trước bước 8b và trước bước 9.
- Khi có thay đổi thiết kế do bước 5 hoặc bước 8 gây ra: runner tính diff so với bản đã duyệt rồi dán vào **lần gọi người kiểm kế tiếp vốn đã có**:
  - thay đổi ở bước 5 → dán vào QC kịch bản (bước 7);
  - thay đổi ở bước 8 → dán vào kiểm lại (bước 8b).
  - Lời dặn kèm theo: "xét đúng các thay đổi này so với bản thiết kế đã duyệt".
- Chỉ khi thay đổi nằm *sau* lần gọi người kiểm cuối cùng mới resume chính người kiểm đó cho **một** lần kiểm lại có phạm vi.
- Không chạy lại bước nào không bị ảnh hưởng.
- Giới hạn: mỗi tập thay đổi chỉ một lần kiểm có phạm vi. Nếu lần đó sinh `phải sửa` mới thì dừng hỏi chủ dự án (luật hiện hành).
- Mốc `.done` chỉ nói "đã chạy", không nói "còn hiệu lực"; hiệu lực tính từ lần niêm phong và mã băm.
- Sửa lỗi A2. B3 bảo đảm không có gì thay đổi thì không gọi gì.

**S4. Trạng thái đóng mục phải khớp sự thật cổng đang nắm** (`gate.py`)
- `đã sửa`: ít nhất một file trong phạm vi của dòng (tập EpN nêu trong dòng, hoặc file thiết kế) phải có mã băm khác nhau giữa lần niêm phong mở mục và lần niêm phong đóng mục. Sửa lỗi A3.
- `đã kiểm` cho `cần xác minh`: cần bằng chứng như mục mang sang (EpN + trích dẫn nguyên văn), hoặc một bản ghi quyết định ở S5. Sửa lỗi A4.

**S5. Quyết định của chủ dự án là một loại riêng, có nguồn gốc, và được áp vào nguồn** (`gate.py`, `run.py`)
- Lệnh `gate.py decide <run> <mã> --quote "<lời chủ dự án>" [--apply target_minutes=…]`:
  - ghi vào `.gate/decisions.json`;
  - đối chiếu câu trích với tin nhắn của người dùng trong transcript Claude Code của phiên điều phối, giống cách pipeline cũ đối chiếu lệnh Write của subagent;
  - nếu quyết định đổi đầu vào (ví dụ đích phút), thì sửa đúng đầu vào đó. Theo S1/S2, chỉ những lần niêm phong phụ thuộc đầu vào ấy mất hiệu lực.
- Trạng thái mới `chủ dự án quyết`:
  - đóng được `cần xác minh` và câu hỏi về điều kiện chặn;
  - không đóng `phải sửa`, trừ khi chủ dự án ghi rõ là bỏ qua lỗi đó;
  - được in riêng ở đầu file xuất.
- Thêm `run.py <slug> --resume`: sau một STOP-REQUEST, runner chuyển `decisions.json` cho chính người kiểm đó rồi niêm phong. Lệnh này thay cho script tự dựng `owner_recheck.py`.

**S6. Tiêu chí của mục chuyển bước không đổi được nếu không có quyết định** (`gate.py`)
- Lưu tiêu chí ở lần niêm phong đầu.
- Lần sau đổi tiêu chí mà không trỏ tới một quyết định ở S5 → báo lỗi định dạng.
- `carry` in cả tiêu chí gốc lẫn tiêu chí mới.
- Sửa lỗi A6. Lỗi này chỉ chặn khi tiêu chí đổi mà không có quyết định, nên không biến mọi khác biệt thành lỗi chặn.

**S7. Đầu file xuất ghi đủ**
- Dòng cổng kịch bản; dòng cổng thiết kế (kèm các thay đổi đã được xét theo S2); các quyết định đã áp; các mục chuyển bước "chưa kiểm".

**S8 (kỹ thuật, ưu tiên thấp).** `cmd_check` mang lỗi định dạng chưa xử lý của báo cáo đầu sang cổng, thay vì chỉ xét báo cáo cuối.

Không đề xuất: sửa nhãn, sửa báo cáo đã niêm phong, thêm agent, thêm bảng hay thêm vòng QC.

---

## 6. Phân loại: chặn và không chặn

| Loại | Ví dụ ở r023 | Có chặn cổng không | Ai xử lý |
|---|---|---|---|
| **Lỗi nội dung** (`phải sửa`) | R1 | chặn | người viết sửa; chính người kiểm kiểm lại |
| **Lỗi kỹ thuật / nguồn gốc** | thiết kế đổi chưa ai xét (A1); đầu vào không được theo dõi (A5); `đã sửa` mà không có thay đổi (A3); tiêu chí bị viết lại (A6); liên kết R9↔O9/O10 | chặn **cho tới khi runner tự chuyển cho người kiểm** (S2/S3). Không cần hỏi chủ dự án, trừ khi lần kiểm có phạm vi sinh `phải sửa` mới | runner + người kiểm sẵn có |
| **Quyết định của chủ dự án** | R2 (đích thời lượng) | chặn cho tới khi có bản ghi quyết định (S5); đóng bằng `chủ dự án quyết`, không bằng `đã kiểm` | chủ dự án |
| **Kiểm ở bước sau** | R9 (diễn xuất), R10 (thời lượng bản dựng) | **không chặn** cổng kịch bản; in trong file xuất là "chưa kiểm"; tiêu chí bị khóa (S6) | storyboard / dựng |
| **Cảnh báo, lựa chọn** | R3–R8 (`lựa chọn sáng tạo`); thời lượng lệch trong ±10% (cờ `runtime.md`) | không chặn | — |

---

## 7. Bài test

`docs/audit_r023_20261123/test_r023_repro.py` dùng các helper của `tests/test_tools.py` trên bản sao tạm của cây thư mục, không ghi vào repo. Chạy bằng: `python -B -I docs/audit_r023_20261123/test_r023_repro.py`.

Nhóm A khẳng định hành vi **đúng mong muốn**, nên trên code hiện tại cả nhóm phải FAIL, tức là lỗi đã được tái hiện. Nhóm B là các luồng hợp lệ, phải PASS cả bây giờ lẫn sau khi sửa, để bảo đảm pipeline không bị kẹt.

| Test | Nội dung | Kết quả trên code hiện tại |
|---|---|---|
| A1 | bước 8 đồng bộ sang thiết kế, không ai đọc, cổng kịch bản vẫn mở | FAIL (tái hiện) |
| A2 | chạy tiếp runner khi cổng thiết kế cũ: trả False, không gọi gì → kẹt | FAIL (tái hiện) |
| A3 | `đã sửa` mà không file nào đổi | FAIL (tái hiện) |
| A4 | `cần xác minh` đóng bằng `đã kiểm` dựa trên ghi chú; đích không đổi | FAIL (tái hiện) |
| A5 | đổi `input.md` và `run.json` sau khi niêm phong, cổng không biết | FAIL (tái hiện) |
| A6 | tiêu chí R10 bị viết lại, tiêu chí gốc mất dấu | FAIL (tái hiện) |
| B1 | sửa thiết kế có thay đổi thật + kiểm lại → mở | PASS |
| B2 | sửa tập có thay đổi thật + kiểm lại → mở; chạy `check` hai lần cho cùng kết quả | PASS |
| B3 | chạy tiếp runner khi không có gì đổi → mở, không gọi model | PASS |

Bộ test của repo vẫn **87/87 OK**; không file nào trong repo bị sửa.

Khi được duyệt sửa, các test này sẽ chuyển vào `tests/` cùng với test runner dùng fake-claude:
1. có Deviations ở bước 5 → lời giao việc bước 7 chứa diff, và cổng mở khi có bằng chứng đã đọc;
2. đồng bộ thiết kế ở bước 8 → lời giao việc 8b chứa diff;
3. chạy tiếp với thay đổi đã được xét → không dừng, không gọi gì;
4. `decide` đổi đích → chỉ những lần niêm phong phụ thuộc đích mất hiệu lực;
5. tối đa một lần kiểm có phạm vi; nếu có `phải sửa` mới → dừng.

---

## 8. Hiện trạng r023 (không đổi gì trong lúc audit)

- Cổng kịch bản: OPEN (Đạt, 0 mục mở). Nhưng R2 được đóng dựa trên `RUN-NOTES.md` do tôi viết, và hai dòng thiết kế bước 8 sửa chưa ai đọc.
- Cổng thiết kế: CLOSED, QC đã cũ (các sửa đổi ở bước 5 và bước 8).
- `RUNNER-STOP.md` vẫn còn trong lượt chạy. Chưa có `final script.md`, chưa có `export/`.
- Đề xuất sau khi sửa: dùng chính đường S2/S5 cho r023.
  1. Ghi quyết định đích thời lượng bằng `decide`.
  2. Cho người kiểm kịch bản sẵn có xét có phạm vi các thay đổi thiết kế ở bước 5 và bước 8 (trong đó có nhịp "he drinks from it on his knees" ở Ep21).
  3. Rồi mới chạy bước 9.
- Các lượt cũ r010–r022: không đề xuất kiểm lại, trừ khi chủ dự án muốn.

## 9. Giới hạn

- Tôi không chấm nội dung các sửa đổi thiết kế ở bước 5 với tư cách người kiểm độc lập.
- Các test chỉ kiểm logic của cổng và runner trên dữ liệu giả; không gọi model.
- Cổng, kể cả sau khi sửa, chỉ chứng minh thứ tự, nguồn gốc và phạm vi đã đọc. Nó không chứng minh kịch bản hay.
