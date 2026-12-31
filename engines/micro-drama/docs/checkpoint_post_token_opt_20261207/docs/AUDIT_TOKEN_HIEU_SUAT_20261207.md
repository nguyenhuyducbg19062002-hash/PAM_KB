# Audit hiệu suất token của pipeline — 07/12/2026

Phạm vi: chỉ đo và báo cáo. Không sửa pipeline, DNA hay `.gate/`, không chạy lại phim. Mọi số liệu lấy từ log thật bằng script (thư mục `docs/audit_token_20261207/`), không đọc log bằng tay.

Nguồn dữ liệu:
- Log runner: `D:\MICRO_DRAMA_DNA_TEST_LOGS\<slug>\**\*.jsonl` (stream-json của từng lượt `claude -p`, có cả thư mục `aborted_*`).
- Transcript mọi phiên Claude Code trên máy: `C:\Users\Grrr\.claude\projects\*\` (phiên tương tác, phiên con của runner, subagent).
- Sự kiện `rate_limit_event` trong log runner. Sự kiện này chứa **mức dùng hạn mức Max thật** (5 giờ và 7 ngày), nên đo được quota trực tiếp, không cần suy từ token.

Cách đếm: mỗi lượt gọi API chỉ đếm một lần, theo `message.id`. Stream-json lặp lại cùng `usage` cho mỗi khối nội dung, nên phải lọc trùng. Token mỗi lượt runner lấy từ `result.usage`, là số của riêng lượt đó (đã đối chiếu với tổng các request duy nhất). `modelUsage` và `total_cost_usd` thì cộng dồn theo phiên.

---

## 1. Xác minh con số 88 triệu token

| | r037 | r038 |
|---|---|---|
| Tổng token | **88.289.181** (đúng) | 105,25 triệu ở các lượt hoàn tất, cộng 9,20 triệu ở các lượt bị hạn mức cắt = **114,45 triệu** |
| Cache read | 83,47 triệu (94,5%) | 108,07 triệu (94,4%) |
| Cache write | 3,92 triệu (4,4%) | 5,37 triệu (4,7%) |
| Output | 0,90 triệu (1,0%) | 1,01 triệu (0,9%) |
| Input mới | 666 | 904 |
| Lượt gọi runner / phiên / request API / lần gọi công cụ | 28 / 13 / 318 / 798 | 43 (6 bị cắt) / 21 / 443 / 1.057 |
| Compact / retry | 0 / 0 | 0 / 0 |
| Chi phí API quy đổi | **$66,05** | **$84,76** (trong đó $9,05 là các lượt bị cắt) |

- **Token không bị cộng trùng.** Lượt `--resume` báo `usage` riêng của lượt, không cộng dồn. Không có subagent và không có compact. Sự kiện streaming đã được lọc theo `message.id`.
- **Con số $104 của r037 là cộng trùng.** `runs/r037-frozen-empire/.runner/state.json` cộng `total_cost_usd` cộng dồn của phiên vào mỗi lượt resume (tổng = $103,97). Tính theo mức tăng của từng phiên thì được $66,05, đúng bằng `tools/cost_report.py` hiện nay. Vậy r037 thực tế là **$66**, không phải $104.
- **`cost_report.py` bỏ sót lượt bị cắt** vì chỉ quét thư mục cấp đầu (`folder.glob`). r038 theo `cost_report.py` là $75,71/37 lượt; tính cả các lượt bị cắt là $84,76/43 lượt.
- **94% số token là cache read.** Đây là toàn bộ ngữ cảnh mà mỗi request API phải gửi lại. Phần viết mới (output) chỉ 1%. Con số "88 triệu" vì thế chủ yếu đo *số request × độ dài ngữ cảnh*, không đo khối lượng sáng tác.

### API quy đổi ≠ hạn mức Max (đo trực tiếp)

Hệ số giá rút từ chính log, khớp sai số $0,00 trên 71 lượt: cache read $0,2/M, cache write (TTL 1 giờ) $8/M, output $20/M. Theo tiền, **cache write chiếm ~50%, output ~25%, cache read chỉ ~25%**, dù cache read chiếm 94% số token.

So mức tăng `five_hour utilization` của từng lượt r038 (tài khoản sau khi đăng nhập lại) với token và tiền:

| Lượt | Δ hạn mức 5 giờ | $ quy đổi | Token |
|---|---|---|---|
| s7-script-qc | 11 điểm % | $7,78 | 8,7 triệu |
| script-fix | 10 điểm % | $7,92 | **15,6 triệu** |
| write-ep21-25 | 5 điểm % | $4,71 | 7,8 triệu |
| s7 bị cắt | 7 điểm % | $5,10 | 5,4 triệu |
| s8b-script-recheck (context 524–582k) | 6 điểm % | $2,04 | 5,5 triệu |

s7 và script-fix tốn cùng mức hạn mức và cùng số tiền, nhưng số token chênh gần gấp đôi. Kết luận (độ tin trung bình, vì hạn mức chỉ chia theo 1%): **hạn mức Max đi theo chi phí API quy đổi (~1,3–1,4 điểm % của cửa sổ 5 giờ cho mỗi $1), không đi theo tổng token.** Ngoại lệ là s8b: context rất dài (>500k) tốn 2,9 điểm/$. Có thể context dài bị tính nặng hơn, nhưng chỉ có một điểm dữ liệu rõ, xem mục 7. Với tài khoản này, một phim cỡ r038 ($85) tiêu khoảng **một cửa sổ 5 giờ**.

### r038 chạm giới hạn tuần không phải do r038

- Tài khoản CLI cũ đã ở **92% hạn mức tuần ngay khi r037 bắt đầu** (05/12 10:04). Cả phim r037 chỉ đẩy lên 96%, tức khoảng 4 điểm.
- r038 bắt đầu trên tài khoản đó khi đã ở **98%**. Viết đến lô 16–20 thì chạm 100%.
- Trong cửa sổ tuần (01/12 15:00 → 06/12 20:17), trên máy này: dự án **Seedance25 chiếm 64,5%** số token, phát triển pipeline micro drama (phiên tương tác + subagent kiểm thử) 20,7%, runner viết phim chỉ 14,7%. Log không ghi phiên nào trả bằng tài khoản nào, nên không quy được chính xác theo tài khoản.
- Tài khoản mới đã ở 78% cửa sổ 5 giờ khi runner chuyển sang lúc 22:48. Các phiên Claude Code trên máy này trong cửa sổ đó quá nhỏ để giải thích con số này. Phần còn lại đến từ nơi không có trong log máy này (chat claude.ai, máy khác…), xem mục 7.

---

## 2. Bảng tiêu thụ chi tiết (r038; r037 trong ngoặc)

| Bước | Lượt | Request | Token | Tỷ trọng token | $ | Tỷ trọng $ | Request >150k | Context đỉnh |
|---|---|---|---|---|---|---|---|---|
| 5 viết (6 lô, không tính lượt bị cắt) | 12 | 136 | 29,9M (26,3M) | 26,2% (29,8%) | $23,82 | 28,1% | 108 | 307k |
| 8 sửa kịch bản | 4 | 72 | 16,9M (17,6M) | 14,8% (19,9%) | $9,15 | 10,8% | 58 | 362k |
| 7 QC kịch bản (không tính lượt bị cắt) | 2 | 25 | 8,7M (7,7M) | 7,6% (8,7%) | $7,78 | 9,2% | 24 | 517k |
| 8b/8c kiểm lại kịch bản (resume) | 3 | 22 | 12,7M (4,1M) | 11,1% | $4,00 | 4,7% | 22 | **609k** |
| 4 sửa thiết kế | 2 | 33 | 9,5M (12,5M) | 8,3% | $5,25 | 6,2% | 32 | 340k |
| 3 kiểm thiết kế | 2 | 23 | 8,3M (3,4M) | 7,2% | $8,02 | 9,5% | 22 | 482k |
| 4b kiểm lại thiết kế (resume) | 1 | 14 | 7,4M (6,2M) | 6,5% | $2,58 | 3,0% | 14 | 559k |
| 1 thiết kế | 2 | 18 | 5,3M (4,0M) | 4,6% | $7,83 | 9,2% | 17 | 453k |
| 2 chia tập + sửa cơ chế | 3 | 21 | 3,7M (4,3M) | 3,2% | $3,89 | 4,6% | 13 | 293k |
| 0 nạp, 9 báo cáo | 2 | 25 | 2,2M (2,3M) | 1,9% | $2,81 | 3,3% | 0 | 123k |
| **Lượt bị hạn mức cắt (mất trắng)** | 6 | — | 9,2M | 8,0% | **$9,05** | **10,7%** | — | — |

Theo loại công việc (r038, token): sáng tác 33% · QC 32% · sửa 23% · mất do bị cắt 8% · nạp trước + báo cáo 4%.

**Theo tập** (lô viết, gồm cả lượt nạp trước): lô 1–5 0,77M/tập · 6–10 0,77M · 11–15 1,05M · 16–20 1,05M · 21–25 1,56M · **lô 26 chỉ có 1 tập: 3,94M**. r037 cũng vậy: lô 21 chỉ có 1 tập, 2,80M. Chi phí mỗi tập tăng gấp đôi theo tiến độ vì mỗi lô đọc lại toàn bộ các tập trước. Phí cố định của một lô (~2,5–3M) bị trả trọn cả cho lô chỉ có 1 tập.

Ba lượt bị cắt (write-ep01-05 khi chủ dự án tạm dừng, write-ep16-20 do giới hạn tuần, s7 do giới hạn 5 giờ) nằm ở dòng "bị cắt", không cộng vào bước của chúng.

**Theo độ dài ngữ cảnh** (r038): 340/443 request có context >150k và mang **92% token**. Request >450k: 45 lượt, 21% token, toàn là phiên người kiểm được resume.

**Các phiên >150k cũng có ở ngoài runner:**
- Phiên điều phối r038 (`6d838ebb`): 17,1M token, 123 request, 50 request >150k, đỉnh 201k.
- Phiên phát triển giai đoạn 3 (`8b6dce75`) và các subagent kiểm thử của nó: 120M token trong ngày 06/12, nhiều hơn chính phim r038.
- Theo ngày (giờ VN): 05/12 runner 314M, trong đó các test p4/p5 ~226M và r037 88M. 06/12 phiên phát triển + subagent 161M, runner 75M.

**Model và mức suy luận:** mọi lượt runner đều dùng `claude-opus-5-5`, `--effort high`. Không có model phụ, không có subagent trong runner.

---

## 3. Các điểm lãng phí lớn nhất (có bằng chứng)

1. **Lượt bị hạn mức cắt: $9,05, tức 10,7% chi phí r038.** Ba lần dừng: tạm dừng lúc 16:37, giới hạn tuần lúc 20:17, giới hạn 5 giờ lúc 23:12 khi s7 đã chạy 5 phút. Lượt bị cắt phải làm lại từ đầu. Trong khi đó stream-json **có sẵn** `rate_limit_event.utilization`: trước khi s7 bắt đầu, nó đã báo 0,93 của cửa sổ 5 giờ. `run.py` không đọc trường này (`run_call`, dòng 334–357).
2. **Vượt thời lượng được phát hiện sớm nhưng không chặn → vòng sửa phình to và sinh lỗi mới.**
   - Kế hoạch 37,6 phút/trần 40, tức chỉ còn 6% khoảng dư, trong khi người viết quen viết dài hơn kế hoạch 1,10–1,17 lần (r037: 1,15; r038: 1,17).
   - Dự phóng vượt 40 phút từ sau tập 20 (41,8 → 43,4 → 43,9) nhưng **không có cờ nào bật**: `gate.py cmd_runtime` (dòng 1293–1299) chỉ cảnh báo khi vượt **trần +10% (44 phút)**, còn QC bước 7 lại coi >40 là `phải sửa`.
   - Hệ quả: script-fix phải đọc và sửa gần cả 26 tập (169 Edit, 59 request, 15,5M token, $7,92). Đoạn cắt làm hỏng R16 (mất hành động chủ động) và R17 (lệch dạng cơ chế), cần thêm script-fix-scoped-2, s8c-2 và s8c-3, cộng 8,4M token, $3,19.
   - Đây là lãng phí và cũng là **hại chất lượng** (cắt máy móc làm mất hành động). r037 cũng có R7 thời lượng.
3. **Kiểm lại chỉ vì lỗi định dạng mà gate bắt muộn.**
   - s8c-3 (3,0M token, $0,80) có đúng một lý do: `'Trước:' không trích nguyên văn (≥ 3 từ)`.
   - Luật này nằm ở `close_problem`, chỉ chạy trong `cmd_check` (`gate.py` dòng 1059–1061). `validate`, hàm mà `seal` và `lint-report` dùng (dòng 671, 1357), không kiểm luật này. Nên người kiểm có `lint-report` vẫn không tự sửa được trước khi niêm phong: seal báo `BLOCKING none`, rồi `check` lại đóng cổng.
   - r037: s4c-2 và s4c-3 cùng loại (E2), 3,45M token.
4. **Phiên người kiểm được resume ở 424–609k context.** s4b, s8b, s8c-2, s8c-3 có tổng 22 request ở 488–609k. Riêng phần thừa kế ngữ cảnh cũ là 17,8M token (15,7% token r038). Theo tiền thì nhỏ hơn nhiều ($4–6), vì phần thừa kế là cache read. Nhưng đây là toàn bộ nhóm request >450k.
5. **Lượt viết đọc tuần tự rồi viết tuần tự ở ngữ cảnh 200–300k** (ví dụ `write-ep21-25`, 30 request):
   - Request 0–10 đọc từng nhóm file: WORKFLOW, input, intake, plan, design (2 lần do file 97KB), characters, mechanics, rồi ep01–20. Riêng ep16–20 đọc **hai lần** (request 8 và 9).
   - Request 12–16 đọc **mã nguồn** `perfmap.py`, `estimate_runtime.py`, vì người viết không chạy được công cụ mà muốn biết luật đếm.
   - Request 17–28 viết tập rồi viết Map thành hai lượt riêng cho mỗi tập.
   - Toàn phim r038: 77 request chỉ-đọc trong bước viết (14,6M token), 47 request chỉ-đọc trong bước sửa (9,9M), 46 request chỉ-đọc ở người kiểm (19M, trung bình 410k mỗi request).
   - Trong khi đó lượt nạp trước của runner đọc 5–17 file **chỉ trong 1 request** (mỗi lượt `.load` chỉ có 2 request).
6. **Phiên điều phối dùng AI để theo dõi log.** Phiên điều phối r038 bị `Monitor` đánh thức **67 lần** (9,8M token, $2,7+). r037: 59 lần, 7,1M. Mỗi lần thức dậy gửi lại 150–200k ngữ cảnh chỉ để đọc vài dòng `runner.log`.
7. **Phí nền của mỗi phiên con: 36–43k token/request** (ctx0 của lượt `.load`). Phiên con nạp 24 công cụ không dùng tới (Artifact, Cron, Workflow, SendMessage, Monitor…), danh sách 36 skill, CLAUDE.md và AGENTS.md (phần "phiên tương tác" không liên quan), MEMORY.md. r038: 16,8M token (14,8%). Theo tiền chỉ ~$3, vì phần này là cache read dùng chung giữa các phiên.
8. **Rò đọc ngoài phạm vi ở bước 1.** Người viết r038 đọc `tests/fixtures/perfmap10/01-story-design.md`, tức thiết kế một phim khác (72KB). `other_runs()` (`run.py` dòng 403–405) chỉ chặn `runs/`. Người viết còn đọc toàn văn DNA hỗ trợ DI_NANG (49KB) và TRUNG_SINH (56KB), trong khi hai DNA này đã được nạp dạng trích. Đây vừa là lãng phí vừa là vấn đề độc lập sáng tác.
9. **Mỗi lô viết phiên mới ghi lại vào cache cùng một khối tài liệu** (~120KB DNA + spec, ~190KB hồ sơ truyện). Lượt nạp trước bằng Read có `tool_use_id` khác nhau mỗi phiên, nên không dùng chung cache giữa các phiên (TTL 1 giờ, các lô cách nhau 7–9 phút). Cache write là khoản lớn nhất theo tiền: bước viết r038 ghi 1,57M token cache, $12,6.

---

## 4. Nguyên nhân gốc

| Nguyên nhân | Bằng chứng | Nhóm |
|---|---|---|
| Chi phí ≈ số request × độ dài ngữ cảnh. Kiến trúc "mỗi công cụ một lượt" ở context 200–600k nhân mọi lượt đọc/viết lẻ | 94% token là cache read; 92% token ở request >150k | B |
| Ngữ cảnh ban đầu tăng gấp đôi sau các đợt nâng cấp | ctx0 lô viết: 53k (r021/r022) → 103k (r023, cơ chế nạp trước) → 126–146k (r037/38: thêm Performance Map, mechanics.md, bind). ctx0 người kiểm: 126–131k (r023) → 248–273k (r037/38, đa DNA: 417KB tài liệu chuẩn, gồm toàn văn 2 DNA) | A/B |
| Ngưỡng thời lượng lúc viết (+10%) lệch ngưỡng QC (trần); kế hoạch sát trần | `gate.py` dòng 1293–1299; runtime.md r038 | C |
| Luật bằng chứng của gate không có trong `lint-report`/`seal` | `gate.py` dòng 671 và 1061 | C |
| Runner không đọc hạn mức trước khi mở lượt lớn | `run.py` `run_call`; sự kiện `rate_limit_event` có trong log | C |
| Kiểm lại bằng cách resume nguyên phiên QC | `run.py` dòng 597, 670 (`resume=…checker_sid`) | B (cần quyết định) |
| Đọc tài liệu mỗi lô theo thẻ 05: toàn bộ tập trước + toàn bộ hồ sơ, đọc tuần tự | `05-write.md` dòng 5; lời giao việc "Đọc từ file mọi tập đã có" (`run.py` dòng 783) | B |
| Lô cố định 5 tập, cho phép lô đuôi 1 tập | `run.py` dòng 771 | C |
| Phiên con thừa kế toàn bộ môi trường tương tác (công cụ, skill, memory, CLAUDE.md) | sự kiện `init`: 24 công cụ, 36 skill, `memory_paths` | B |
| Theo dõi tiến độ bằng AI thay vì script | `6d838ebb`: 67 lần đánh thức bởi Monitor | C |

**Tăng trưởng sau các đợt nâng cấp** (lượt hoàn tất):

| Phim | Token | Request | Context TB/request | Tập | Token/tập (viết) | Output |
|---|---|---|---|---|---|---|
| r021 (22/11) | 38,7M | 223 | 173k | 25 | 0,55M | 0,75M |
| r022 (22/11) | 48,8M | 252 | 194k | 26 | 0,63M | 0,85M |
| r023 (23/11, nạp trước) | 39,5M | 212 | 186k | 21 | 0,60M | 0,65M |
| r037 (05/12, đa DNA + Map + cơ chế) | 88,3M | 318 | 278k | 21 | 1,25M | 0,90M |
| r038 (06/12, giai đoạn 3) | 105,3M | 402 | 262k | 26 | 1,18M | 0,97M |

Output gần như không đổi (0,65–0,97M), nhưng token tăng 2,2–2,7 lần. **Phần tăng nằm ở ngữ cảnh và số request, không phải ở khối lượng sáng tác.** Theo bước, từ r023 lên r038: kiểm thiết kế 1,4 → 8,3M; kiểm lại thiết kế 2,1 → 7,4M; QC 3,0 → 8,7M; kiểm lại kịch bản 5,6 → 12,7M; viết 0,60 → 1,18M/tập. r035 và r036 chạy tương tác, không có log runner nên không đưa vào so sánh.

---

## 5. Phân loại token (r038, ước tính; đơn vị: token và $ quy đổi)

| Nhóm | Token | $ | Gồm |
|---|---|---|---|
| **C. Lãng phí** | ~30–37M (26–32%) | ~$20–24 (24–28%) | lượt bị cắt (9,2M/$9,05) · chuỗi vượt thời lượng (~8–14M/$5–7) · s8c-3 định dạng (3,0M/$0,80) · lô đuôi 1 tập (~3M/$2,2) · AI theo dõi log (9,8M/$2,7, ngoài runner) · đọc fixture/mã nguồn công cụ (~1–2M/$1) |
| **B. Tối ưu được, không đụng chất lượng** | ~30–35M (26–30%) | ~$10–14 (12–16%) | đọc tuần tự gom được vào nạp trước (~10–12M) · ghi lại cache mỗi phiên (~$6–8) · phí nền phiên con (~8M/$1,5) · nạp toàn văn DNA cho lượt sửa (~3M/$1) · ngữ cảnh thừa kế khi resume (17,8M, nhưng $ không chắc giảm, xem 5.6) |
| **A. Cần cho chất lượng** | ~45–50M | ~$50–55 | thiết kế, chia tập, viết (output, DNA của lô), QC lượt đầu với tài liệu chuẩn đầy đủ, nội dung các mục `phải sửa` thật, báo cáo |

Ghi chú: nhóm A gồm cả toàn văn 2 DNA và chuẩn QC trong ngữ cảnh người kiểm (~195k token mỗi request). Đây là quyết định "đối chiếu nguyên văn từng vế" đã được duyệt, audit không đề nghị cắt.

---

## 6. Kế hoạch tối ưu theo thứ tự ưu tiên

Ưu tiên theo **$ quy đổi** (vì hạn mức đi theo $), tiếp theo theo token và thời gian. Mỗi mục sửa nguyên nhân gốc, không thêm lớp kiểm hay prompt dài.

**P1. Chặn vượt thời lượng ngay lúc viết.** *(C · `gate.py` 1293–1299, thẻ 02, `run.py` s5_write)*
- **Cách làm:**
  - Ngưỡng cảnh báo khi viết dùng đúng trần mà QC dùng (40), không dùng trần +10%.
  - Kế hoạch chia tập chừa khoảng dư theo tỷ lệ viết/kế hoạch đã đo (~1,15): tổng kế hoạch ≤ ~87% trần.
  - Khi xu hướng vượt trần sau một lô, runner đưa đúng con số vào lời giao việc lô sau: ngân sách phút còn lại cho từng tập.
- **Tiết kiệm:** r038 ~$5–7 và 8–14M token. Cơ sở: phần cắt thời lượng trong script-fix cộng chuỗi scoped-2.
- **Rủi ro chất lượng:** âm, tức là có lợi. Viết gọn ngay từ đầu thay cho cắt máy móc gây R16/R17.
- **Kiểm chứng:** phim sau có dự phóng ≤ trần ở mọi lô; script-fix không còn mục thời lượng; không phát sinh mã mới do cắt.

**P2. Đọc hạn mức trước khi mở lượt lớn.** *(C · `run.py` `run_call`)*
- **Cách làm:** đọc `rate_limit_event.unifiedWindows` của lượt vừa xong. Nếu `five_hour` ≥ ~0,85 hoặc `seven_day` ≥ ~0,95, dừng gọn trước lượt tiếp theo, ghi `resetsAt` và tiếp tục sau. Không còn lượt bị cắt giữa chừng.
- **Tiết kiệm:** r038 $9,05 (10,7%) và 9,2M token, cộng thời gian làm lại.
- **Rủi ro:** không có.
- **Kiểm chứng:** số lượt `rc=1 … limit` bằng 0; thư mục `aborted_*` trống.

**P3. Đưa luật bằng chứng của gate vào `validate`.** *(C · `gate.py` 671, 1061, 1357)*
- **Cách làm:** `seal` và `lint-report` chạy cùng các kiểm `close_problem`/`evidence_problem` mà `check` chạy. Người kiểm tự sửa trích dẫn ngay trong lượt của mình.
- **Tiết kiệm:** mỗi phim một hai lượt kiểm có phạm vi: r038 3,0M token/$0,80; r037 3,45M/$1,16.
- **Rủi ro:** không có, vì không đổi luật, chỉ chạy sớm hơn.
- **Kiểm chứng:** chạy lại `lint-report` trên `script-recheck-2.md` của r038; phải báo đúng lỗi R17 mà `check` từng báo.

**P4. Không để lô viết đuôi 1 tập.** *(C · `run.py` 771)*
- **Cách làm:** chia đều số tập vào các lô ≤5 tập (26 → 5,5,4,4,4,4). Số lô và giới hạn 5 tập giữ nguyên; chủ dự án đã bác lô 7 tập.
- **Tiết kiệm:** r038 ~3M token/$2,2; r037 ~2M/$1,9.
- **Rủi ro:** không có.
- **Kiểm chứng:** token/tập của lô cuối ≈ trung bình các lô.

**P5. Nạp trước cả hồ sơ truyện cho người viết, gom đọc/viết.** *(B · `run.py` `required_reads`/`s5_write`, thẻ 05)*
- **Cách làm:**
  - Đưa các file thẻ 05 bắt buộc đọc mỗi lô (input, intake, design, characters, mechanics, plan, runtime, các tập trước) vào lượt nạp trước có sẵn. Lượt này đọc mọi file trong 1 request và có kiểm chứng đọc đủ.
  - Thẻ 05 cho phép viết tập và Map của tập trong cùng một lượt.
  - Ghi luật đếm thời lượng/Map (2–3 dòng) vào lời giao việc để người viết khỏi đọc mã nguồn công cụ.
- **Tiết kiệm:** ~10–15M token/phim. Theo tiền ~$2–3, vì phần lớn là cache read. Thời gian giảm theo số request.
- **Rủi ro chất lượng:** thấp. Cùng văn bản đầy đủ, lại được chứng minh đã đọc trọn. Không áp cho người kiểm, vì thứ tự đọc của người kiểm có chủ đích (đọc mù).
- **Kiểm chứng:** số request chỉ-đọc mỗi lô từ 11–15 xuống ≤3; so điểm QC và số `phải sửa` với r038.

**P6. Dùng chung cache giữa các phiên.** *(B · cơ chế nạp trước của `run.py`)*
- **Cách làm:** thay Read nạp trước bằng phần đầu lời giao việc **giống hệt nhau** giữa các lô: WORKFLOW, thẻ, DNA, spec, hồ sơ truyện theo thứ tự cố định; phần riêng của lô để cuối. Cache 1 giờ của lô trước được lô sau đọc lại với giá cache read thay vì cache write.
- **Tiết kiệm:** ~$6–8 mỗi phim (7–9%). Cơ sở: mỗi lô hiện ghi lại ~150k token cache với giá $8/M.
- **Rủi ro chất lượng:** không có về nội dung. Rủi ro kỹ thuật: phải giữ bằng chứng "đã nạp trọn" (văn bản nằm trong lời giao việc nên chắc chắn có mặt).
- **Kiểm chứng:** `cache_read` của request đầu lô 2+ ≥ 150k; cache write mỗi lô giảm.
- Cần thử trên một lô trước khi áp dụng.

**P7. Phiên con chỉ nạp cái nó dùng.** *(B · `run.py` `run_call`)*
- **Cách làm:** giới hạn bộ công cụ, không nạp MCP/skill/auto-memory, tách phần CLAUDE.md dành cho phiên tương tác. Cờ cụ thể của CLI 2.1.286 cần một lượt thử nhỏ (~$0,2) để xác nhận.
- **Tiết kiệm:** ~6–10M token (cùng nền 36–43k × 443 request). Theo tiền ~$1–2.
- **Rủi ro:** không có, vì các công cụ này không được dùng.
- **Kiểm chứng:** ctx0 của lượt `.load` < ~20k.

**P8. Bỏ AI khỏi việc theo dõi tiến độ.** *(C · cách vận hành)*
- **Cách làm:** runner tự báo kết quả (dòng STOP/COMPLETE, thông báo hệ điều hành hoặc file trạng thái). Phiên Claude chỉ được gọi khi có STOP hoặc ở cuối, để làm báo cáo. Nếu vẫn dùng Monitor, chỉ lọc dòng `STOP|RUN COMPLETE`.
- **Tiết kiệm:** ~7–10M token/phim ở phiên điều phối.
- **Rủi ro:** không có.

**P9. Chặn đọc ngoài phạm vi.** *(C · `run.py` `other_runs`)*
- **Cách làm:** người viết không đọc được `tests/**` và `tools/**`. Chỉ đọc DNA hỗ trợ dạng trích như runner đã nạp.
- **Tiết kiệm:** ~1–2M token/$1.
- **Lợi ích chất lượng:** giữ độc lập sáng tác, vì không mượn thiết kế phim khác.

**P10. Sửa đo lường.** *(`cost_report.py`, `state.json`)*
- **Cách làm:** quét đệ quy cả lượt bị cắt; ghi Δ hạn mức 5 giờ/7 ngày theo từng lượt từ `rate_limit_event`; không dùng tổng cộng dồn.
- Không tiết kiệm token, nhưng các con số như "$104" sẽ không còn sai.

**Cần chủ dự án quyết, chưa khuyến nghị:**
- **Kiểm lại bằng phiên mới thay cho resume:** nạp chuẩn, báo cáo cũ của chính người kiểm và FIX-LOG. Giảm ~9M token, nhưng theo tiền có thể **không giảm**: nạp lại ~250k token tốn ~$2 cache write, trong khi phần tiết kiệm cache read chỉ ~$0,5–1 mỗi lượt. Đồng thời đổi nguyên tắc "kiểm lại: gửi tới chính người kiểm". Chỉ đáng làm nếu xác nhận được context dài bị tính hạn mức nặng hơn (mục 7).
- **Nạp trích DNA cho lượt sửa** (thay toàn văn DNA chính) và **tóm tắt liên tục thay cho đọc toàn bộ tập trước:** có tiết kiệm (3M và ~2M) nhưng đụng chất lượng/liên tục. Không đề nghị khi chưa có thử nghiệm.

**Không đề nghị:** giảm model hoặc mức suy luận, cắt bước sáng tác, cắt tài liệu chuẩn của người kiểm, sửa DNA.

### Ước tính sau tối ưu (phim cỡ r038: 26 tập, 4 DNA)

| | Hiện tại | Sau P1–P10 (các mục chồng nhau đã trừ) |
|---|---|---|
| Token runner | 114,5M | **~60–70M** (−40–48%) |
| $ quy đổi runner | $84,8 | **~$52–60** (−30–38%) |
| Hạn mức 5 giờ (tài khoản này) | ~1,05–1,15 cửa sổ | ~0,7–0,8 cửa sổ |
| Phiên điều phối | 17,1M | ~5–7M |
| Request API | 443 | ~260–300 |

Cơ sở: cộng các khoản ở trên. P1 và P3 cùng đụng chuỗi scoped. P5 và P6 cùng đụng bước viết, nên lấy cận dưới. **Mức cần thiết thật của một phim chất lượng ước khoảng $50–55, tương đương ~45–55M token**; hiện đang dư khoảng 30–40% theo tiền.

---

## 7. Chưa đủ dữ liệu để kết luận

1. **Trọng số hạn mức cho context dài.** s8b (524–582k) tốn 2,9 điểm/$, các lượt khác 1,1–1,6. Chỉ có một điểm rõ và hạn mức chia theo 1%. Cần ghi Δ hạn mức từng lượt ở phim sau (P10) để quyết có đổi cách kiểm lại hay không.
2. **Phiên nào trả bằng tài khoản nào.** Transcript không ghi tài khoản. Tỷ lệ Seedance/micro drama trong tuần là theo máy, không theo tài khoản. 78% cửa sổ 5 giờ của tài khoản mới trước 22:48 không truy được trong log máy này.
3. **Trọng số của tài khoản cũ:** khoảng 0,06 điểm tuần/$, tài khoản mới ~0,13 điểm tuần/$. Có thể hai gói khác nhau; chưa xác minh.
4. **Phần nào của script-fix r038 là do cắt thời lượng.** Ước 40–60% theo chuỗi Edit trải khắp 26 tập; log không gắn Edit với mã lỗi.
5. **Mức giảm phí nền phiên con (P7):** cần một lượt thử với cờ CLI thật.
6. **r035 và r036** chạy tương tác, không có log từng bước, nên không bóc tách được.
7. **Chất lượng:** audit này không đánh giá nội dung kịch bản. Mọi đề xuất B cần một phim kiểm chứng, so điểm QC, số `phải sửa` và Map với r038.

Script tái lập: `docs/audit_token_20261207/` (`tok_audit.py <slug> --json`, `agg.py`, `sessions.py`, `win.py`, `quota.py`, `qfit.py`, `par.py`, `seq.py`). Chạy bằng `python -I -X utf8`.
