# Báo cáo triển khai tối ưu hiệu suất pipeline P1–P10 — 07/12/2026

Nhánh `dev/pipeline-v2`. Owner nghiệm thu sơ bộ 07/12 (đồng ý bỏ P4, đổi P6); đã commit sau kiểm tra cuối (§9); **chưa merge main**. Căn cứ: `docs/AUDIT_TOKEN_HIEU_SUAT_20261207.md`.

## 1. Thay đổi đã triển khai

| Mục | Làm gì | File |
|---|---|---|
| **P1** Thời lượng trong lúc viết | `gate.py runtime` so dự phóng với **đúng trần** QC bước 7 chấm (bỏ hệ số ×1.10). Pipeline tự tính số phút còn lại dưới trần sau mỗi lô và chia theo kế hoạch tập thành bảng **Ngân sách các tập còn lại** (phút / chữ biểu diễn / lời nói), không dùng con số 87% cố định. Runner dán dòng cờ và bảng này vào lời giao lô sau. Thẻ 05: viết trong ngân sách, được chuyển phút giữa các tập, cắt theo thứ tự thẻ 08 §4, không bỏ lượt đối đầu, phản ứng hay khoản trả. | `tools/gate.py`, `tools/run.py`, `workflow/stages/05-write.md` |
| **P2** Hạn mức | Trước mỗi call: ước chi phí call đó (lớn nhất cùng loại trong lượt chạy, nếu chưa có thì lấy lớn nhất r037/r038) × tốc độ tiêu hạn mức **đo trên chính lượt chạy** (gồm cả phiên Claude khác dùng chung tài khoản). Không đủ chỗ trong cửa sổ 5 giờ thì chờ tới giờ đặt lại rồi tự chạy tiếp từ bước đang dở. Cửa sổ 7 ngày thì dừng cho Owner. Call bị cắt giữa chừng: log chuyển vào `aborted_*/`, rồi chờ hoặc dừng; không tính là lỗi pipeline. Không có ngưỡng cứng. | `tools/run.py` |
| **P3** Lint báo cáo trước niêm phong | `gate.py lint-report` chạy thêm đúng luật bằng chứng đóng mã và luật duyệt thay đổi mà `check` dùng. Còn lỗi thì runner cho **chính người kiểm đó** một lượt resume để sửa đúng các lỗi trong báo cáo, không đổi kết luận chỉ để qua lint. | `tools/gate.py`, `tools/run.py` |
| **P4** | **Không triển khai.** Lý do ở mục 5. | — |
| **P5** Nạp gộp | Lô viết và các bước sửa nạp sẵn toàn văn hồ sơ truyện và mọi tập đã viết qua preload có kiểm `readcheck`, thay cho 10–28 request chỉ đọc. Người kiểm giữ nguyên thứ tự đọc mù và preload cũ. | `tools/run.py` |
| **P6** Cache dùng lại giữa phiên | Thay cách cũ bằng **phiên nền được fork**: một phiên nạp phần cố định của bước viết (file thể loại, spec, hồ sơ truyện); mỗi lô fork phiên đó và chỉ đọc thêm phần còn thiếu. Phiên nền tự dựng lại khi file đổi (kiểm bằng sha256). | `tools/run.py` |
| **P7** Phiên con gọn | `--strict-mcp-config`, `--disable-slash-commands`, `--tools` chỉ gồm công cụ của vai trò, tắt auto-memory cho phiên con. | `tools/run.py` |
| **P8** Không theo dõi log bằng AI | Runner tự ghi `status.json` (running / waiting / stopped / complete); CLAUDE/AGENTS/README hướng dẫn dùng một Monitor duy nhất. | `tools/run.py`, `CLAUDE.md`, `AGENTS.md`, `README.md` |
| **P9** Chặn đọc ngoài phạm vi | Cấm Read `tools/`, `tests/`, `docs/`, `incoming_dna/`, `_run/` và các lượt chạy khác. Lệnh kiểm của người kiểm (`lint-report`…) vẫn chạy được. | `tools/run.py` |
| **P10** Đo chi phí đúng | `cost_report.py` tính tiền theo `usage` (bỏ đếm trùng request, tách fork khỏi tổng của phiên cha), tách call bị cắt, ghi mức tăng hạn mức của từng call. | `tools/cost_report.py` |

## 2. Nguyên nhân gốc đã xử lý

- **Vượt thời lượng chỉ lộ ra ở QC bước 7**, kéo theo vòng sửa dài. Cờ cũ có hệ số ×1.10 và không có ngân sách theo tập. r038 vượt trần mà không có cờ nào trước QC.
- **Call bị hạn mức cắt giữa chừng** làm mất công đã chạy. r038 mất $9,05 vào 6 call như vậy.
- **Báo cáo kiểm thiếu trích nguyên văn** chỉ bị `check` phát hiện sau niêm phong, nên phải có cả một vòng kiểm lại theo phạm vi (r038 s8c-3, r037 s4c).
- **Người viết đọc lại từng file bằng request riêng.** Mỗi request gửi lại toàn bộ context 200–300k token.
- **Mỗi lô ghi cache lại từ đầu** phần nạp giống hệt nhau.
- **Phiên con mang 24 công cụ, 36 skill và memory** dù không dùng.
- **Có phiên AI ngồi đọc log định kỳ.**
- **Báo cáo chi phí đếm trùng** ($104 thay vì $66 ở r037).

## 3. Kiểm thử và hồi quy

- `python -B -I -X utf8 -m unittest discover -s tests`: **221/221 đạt**. Trong đó có 23 test mới ở `tests/test_token_opt.py` (fake claude có fork, giới hạn hạn mức, lượt sửa, chi phí). Các test cũ chỉ đổi đúng chỗ hành vi mới phải đổi: thêm lượt `-lint`, giá theo usage.
- `dna.py lint-shared` OK. Không chạm `genres/`, `incoming_dna/`, `.gate/` hay DNA INDEX.
- **Phát lại trên log cũ:**
  - P1: cờ bật sau tập 15 của r038 (xu hướng 41,5 > 40) và sau tập 10 của r037, kèm ngân sách theo tập.
  - P3: `lint-report` mới bắt đúng các lỗi đã gây ra kiểm lại ở r038 (R13, R17) và r037 (O5, O7).
  - P10: r037 $66,05; r038 $84,76, trong đó 6 call bị cắt $9,05. Khớp audit.
- **Probe thật (≈ $1,6, log ở `D:\MICRO_DRAMA_DNA_TEST_LOGS\t5-token-probe\`):**
  - Cờ gọn làm context request đầu giảm từ 35.535 xuống 7.651 token.
  - Hai phiên mới cùng tiền tố inline **không** dùng lại được cache.
  - Fork đọc 37.728 token từ cache và chỉ ghi khoảng 665 token.
  - Người viết vẫn Read/Write/Edit/Glob/Grep được và bị chặn đọc `tools/`, `tests/`, `docs/`. Người kiểm chạy được `lint-report`, không Edit được, không chạy được Bash khác.
- **Dry build trên r038:** phiên nền khoảng 308 KB; mỗi lô fork chỉ phải nạp thêm 26–86 KB thay vì 214–273 KB.

## 4. Mức tiết kiệm

**Đã đo (trên log cũ hoặc bằng probe):**
- P7: context nền giảm khoảng 28k token mỗi request; với 402 request của r038 là khoảng 11,3M token, tức ~$2,25 (trước khi trừ phần trùng với P5).
- P5, phần có thể cắt: r038 có 114 request chỉ đọc trong các call viết và sửa (22,8M token cache-read, $4,56); r037 có 94 request (21,2M, $4,23).
- P2: phần r038 đã mất là $9,05 / 9,2M token.
- P6: fork đọc cache thay vì ghi lại (37,7k đọc / 0,7k ghi trong probe).

**Ước tính, chưa đo:**
- P1: $5–7 mỗi phim.
- P5: cắt 60–80% phần chỉ đọc.
- P6: $2–4 mỗi phim.
- P8: 7–10M token ở phiên ngoài.
- Tổng cho phim cỡ r038: khoảng 60–70M token và $58–63, so với 114M token / $84,76.

Các con số này chỉ được xác nhận khi chạy một phim thật. Các mục có chồng lấn: P5 giảm số request nên P7 tiết kiệm ít hơn; P1 và P3 cùng chặn chuỗi R17 của r038. Không có cặp mục nào triệt tiêu nhau.

## 5. Điều chỉnh so với audit

- **P4 bỏ:** chia đều vẫn là 26 tập trong 6 lô, nên chi phí cố định mỗi lô không đổi. Phần đuôi lô giảm nhờ P5 và P6.
- **P6 đổi cách làm:** probe chứng minh tiền tố inline không dùng lại cache giữa hai phiên, vì CLI chỉ đặt breakpoint ở cuối tin nhắn. Thay bằng `--resume … --fork-session` từ phiên nền.

## 6. Rủi ro chất lượng

- **Người viết:** nhận toàn văn (không bản trích), có kiểm `readcheck`. Nguyên tắc "không thay toàn văn bằng bản trích, không thay việc đọc tập trước bằng tóm tắt" được giữ.
- **QC độc lập:** preload, thứ tự đọc mù, model và mức suy luận giữ nguyên. Lượt lint chỉ sửa định dạng và bằng chứng của báo cáo. Prompt cấm đổi kết luận để qua lint. Tắt auto-memory còn làm người kiểm độc lập hơn.
- **Ngân sách thời lượng** có thể làm lô sau viết chặt tay. Đã giảm rủi ro bằng thứ tự cắt và quy tắc không bỏ lượt đối đầu, phản ứng, khoản trả, nhưng phải xem trên phim thật.

## 7. Còn mở

1. Mức tiết kiệm thật chưa đo được trên một phim; chờ IDEA mới của Owner.
2. Chưa rõ hạn mức có tính nặng hơn cho context dài hay không. Tốc độ tiêu hạn mức được đo lại trên từng lượt chạy, nhưng giá trị ban đầu (prior) lấy từ r038.
3. Fork mất lợi thế nếu cache 1 giờ hết hạn, ví dụ sau một lần chờ hạn mức: phiên fork vẫn đúng nhưng phải ghi cache lại.
4. Muốn Edit một file đã nạp sẵn thì người viết có thể vẫn phải Read lại. Prompt cho phép việc này.
5. (Đã dọn) Thư mục probe `runs/t5-token-probe/` đã xóa; log probe giữ ở `D:\MICRO_DRAMA_DNA_TEST_LOGS\t5-token-probe\`, script probe và phát lại chép vào `docs/audit_token_20261207/`.

## 8. Checkpoint và mã nguồn

- **Trước triển khai:** `docs/checkpoint_pre_token_opt_20261207/` (bản chép, `SHA256SUMS.txt` 136 mục, `GIT_HEAD.txt` = 54b0c00). Rollback: chép đè từ thư mục này.
- **Sau triển khai:** `docs/checkpoint_post_token_opt_20261207/` (cùng quy ước).
- **Diff:** 9 file sửa (+452 / −83) và một file test mới. Line ending giữ như cũ: `run.py` CRLF, các file còn lại LF.
- Đã commit lên `dev/pipeline-v2` sau §9; chưa merge vào `main`.

## 9. Kiểm tra cuối trước commit (Owner 07/12/2026)

Phát hiện 4 lỗi, đã sửa trong phạm vi đã duyệt. Hồi quy: **230/230 đạt** (thêm 9 test), `dna.py lint-shared` OK.

| Điểm | Kết quả kiểm | Sửa |
|---|---|---|
| **P6** lẫn dữ liệu giữa kịch bản | Không lẫn: phiên nền, digest file, chuỗi log (`LOG_ROOT/<slug>/`) và state (`runs/<slug>/.runner/`) đều theo từng phim; fork chỉ từ phiên nền của chính phim; phiên con không đọc được lượt chạy khác. Cache của API khóa theo nội dung, không mang dữ liệu sang phim khác | Thêm test hai phim song song (`BaseIsPerFilm`) |
| **P8** Monitor | **Lỗi:** Monitor tự hết hạn sau tối đa 30 phút và đánh thức AI mỗi lần (phim ~2 giờ, chờ hạn mức tới 5 giờ). Runner chết vì lỗi lạ hay cửa sổ bị đóng thì `status.json` kẹt `running`, nên lệnh chờ không bao giờ thoát | `run.py <slug> --wait`: chạy nền, im lặng khi `running`/`waiting`, in **một** dòng và thoát khi `stopped`/`complete` hoặc tiến trình runner (pid trong `status.json`) mất. Lỗi bất ngờ ghi `stopped`. CLAUDE/AGENTS/README đổi sang lệnh này, bỏ Monitor |
| **P1** sàn | **Thiếu:** chỉ trần có cảnh báo xu hướng và ngân sách; sàn chỉ bị bắt khi phim đã hụt | Cảnh báo `XU HƯỚNG HỤT` theo cùng xu hướng với trần; bảng ngân sách thêm cột **Tối thiểu** (sàn = đích dưới × 0,9, ngưỡng HỤT cũ, không đổi). Lời nhắc: kiểm cụm quyết định có bị nén không, không thêm tình tiết lấp chỗ. Chạy lại r035–r038: không cảnh báo hụt nhầm |
| **P2** chạy tiếp sau chờ | **Lỗi:** chạy tiếp từ đầu bước đang dở nên gọi lại các lượt đã xong của bước (ví dụ người kiểm chấm xong, lượt lint bị cắt thì chấm lại từ đầu) và ghi đè log của chúng | Lượt gọi đã xong của bước chưa xong được ghi lại; sau chờ 5 giờ hoặc dừng 7 ngày, cùng tên lượt trả lại đúng phiên, không gọi lại, không ghi đè log. Dấu bước `.done` và `state.json` không đổi. Dừng vì lý do khác thì làm lại bước như cũ |
| **P10** so sánh công bằng | **Thiếu:** chưa tách phiên điều phối; lượt lỗi hay không có kết quả bị tính là hoàn tất | `cost_report.py`: dòng tách **lượt hoàn tất / lượt gián đoạn (bị cắt, lỗi, không có kết quả) / phiên điều phối** (`--outer <bản ghi phiên Claude Code>`). r038: hoàn tất $75,71 · gián đoạn $9,05. Runner (Python) không dùng mô hình |

Còn mở thêm: nếu một lượt bị cắt đã ghi dở file (ví dụ tập viết dở), lượt chạy lại ghi đè bằng bản đầy đủ. Đây là hành vi như khi chạy lại bằng tay; không mất dữ liệu đã niêm phong.
