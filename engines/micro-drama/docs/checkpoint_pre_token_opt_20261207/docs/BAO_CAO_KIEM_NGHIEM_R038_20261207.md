# Báo cáo kiểm nghiệm — r038-stolen-talents (IDEA 38) · 07/12/2026

Đây là phim đầu tiên chạy đủ pipeline sau khi đóng giai đoạn 3. Runner chạy tự động bằng lệnh `tools/run.py r038-stolen-talents --until all`. Trong suốt lượt chạy, pipeline và DNA không bị sửa.

## Thư mục và file

- **Lượt chạy:** `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\r038-stolen-talents` (`explorer "D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\r038-stolen-talents"`)
- **Kịch bản cuối:** `export\THE-MAN-WITH-A-THOUSAND-STOLEN-TALENTS-Full-Script.md` (bản ghép: `final script.md`)
- **Performance Map:** `export\THE-MAN-WITH-A-THOUSAND-STOLEN-TALENTS-Performance-Map.md`
- **Tài liệu trung gian:** `00-intake.md`, `01-story-design.md`, `02-episode-plan.md`, `characters.md`, `mechanics.md`, `FIX-LOG.md`, `runtime.md`, `draft-1\`, `backup-pre-design-fix\`, `episodes\`, `performance\`, `REPORT.md` (do runner viết)
- **Báo cáo QC:** `qc\design-check.md`, `design-recheck-1.md`, `script-qc.md`, `script-recheck-1..3.md`
- **Log, prompt, bản ghi phiên:** `D:\MICRO_DRAMA_DNA_TEST_LOGS\r038-stolen-talents\` (gồm `runner.log`, `TAM_DUNG_20261206.md`, `stops\`, ba thư mục `aborted_*`)

## Kiểm tra trước khi chạy

- **Mã nguồn:** nhánh `dev/pipeline-v2`, commit `54b0c00`, cây sạch. Repo khớp sha256 với `docs/checkpoint_post_audit_impl_20261206`.
- **Test:** 198 test OK khi chạy với `-X utf8`. Không có cờ này thì 8 test lỗi; đó là lỗi mã hóa cp1252 đã biết.
- **DNA:** `dna.py resolve` của cả sáu pack đều trả về 0 (hash khớp manifest): BCQB V1.3, DI_NANG V1.2, HE_THONG V1.2, SINH_TON_TAN_THE V1.2, TRUNG_SINH V1.4, XUYEN_KHONG V1.2.
- **Visual Storytelling:** có trong cả sáu DNA (BCQB Phần III, DI_NANG/HE_THONG/XUYEN_KHONG §X, STTT §XI, TRUNG_SINH Phần IX). `lint-shared` OK.

## Vai trò DNA

Pipeline tự xếp vai trò ở bước 0:

| DNA | Vai trò |
|---|---|
| BATCONG_QUABAO | chính |
| HE_THONG | đồng chi phối |
| DI_NANG | bổ trợ |
| TRUNG_SINH | bổ trợ |

Người kiểm ở bước 3 và bước 7 đánh giá các vế DNA của cả bốn vai trò là đủ hoặc khớp.

## Kết quả cổng (chép nguyên từ `tools/gate.py check`)

```
OPEN (design) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/design-recheck-1.md
OPEN (script) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/script-recheck-3.md
```

Kiểm lại sau khi chạy xong: `mechanics lint` OK, `perfmap lint` có 0 lỗi cấu trúc, `dna-use coverage` OK.

## Kết luận nội dung của người kiểm (tách riêng với cổng)

**Thiết kế.**
- Lần kiểm đầu: Sửa cục bộ, 7 mục phải sửa.
- Sau 1 vòng sửa: kiểm lại kết luận Đạt.

**Kịch bản.**
- Lớp 1: G1–G4, G6 và G7 mạnh; G5 và G8 ở mức được.
- Lớp 2 BCQB: **82/100**, nằm trong mốc 70–84 "có nền nhưng còn hụt".
- Mạnh nhất là chuỗi Ep22–24. Yếu nhất là Ep11, vì ba lần trả tài năng dồn vào một tập.
- Lần kiểm đầu: Sửa cục bộ, 5 mục phải sửa (thời lượng, hai vết liên tục, hai chỉ dẫn biểu hiện trong Map).

**Vòng sửa kịch bản.**
- Vòng 1 cắt 820 chữ và bỏ cảnh Ep21 Sc8. Việc cắt sinh ra hai mục mới:
  - R16: Nicole mất hành động chủ động.
  - R17: thông báo của Hệ thống lệch dạng cố định của M1.
- Vòng sửa có phạm vi khôi phục nguyên văn từ draft-1.
- Recheck-3 chỉ bổ sung trích dẫn căn cứ. Kết luận: Đạt.

**Mục giữ nguyên.** Người kiểm xếp các mục sau là "lựa chọn sáng tạo", không phải lỗi:
- R3: Ep11 dày.
- R4: Ep15 bỏ phiếu chỉ một lượt.
- R8: Adrian và Kyle bị buộc tội chỉ qua dòng chữ.
- R10: cái giá của Dani chưa có cảnh trả.
- R12: bước chuyển của Joanne mỏng.

18/18 cam kết IDEA ở trạng thái `kept`.

## Quy mô, thời lượng, Performance Map

**Quy mô và thời lượng.**
- 26 tập, 96 cảnh.
- Thời lượng ước tính **39,7 phút** (đích 30–40), sát trần; sai số ±15% nên video thật có thể vượt 40 phút.
- Diễn biến: sau 15 tập dự phóng 39,8 → sau 26 tập draft-1 là 43,9 → vòng sửa kịch bản đưa về 39,6–39,7.

**Performance Map.**
- 72/96 cảnh có Map; cảnh nào không có Map đều ghi lý do ở dòng `No map:`.
- Map dài bằng 74% kịch bản. Phần nội dung không tính Basis là **56%**, trên mức thường ≤35%; 7 cảnh vượt giới hạn mềm 120 từ.
- Người kiểm nói Map giúp đúng ở các cảnh khó và kịch bản tự đủ nghĩa. Hai chỉ dẫn biểu hiện trong Map đã sửa.

## Chi phí và context (`tools/cost_report.py`)

**Theo `cost_report`.**
- 37 lượt gọi đã hoàn tất, chi phí API quy đổi **$75.71** (giá niêm yết, không phải tiền thực trả).
- 145 phút thời gian mô hình, 105,3 triệu token.
- **Context đỉnh 609.252 token**, ở `s8c-script-scoped-3`. Lượt kiểm lại thiết kế cũng lên 558.755.

**Theo `runner.log`.** Có 42 dòng `rc=`, tổng **$83.20**. Tổng này gồm hai lượt hỏng vì hạn mức ($1.28 và $3.18). Lượt bị ngắt lúc 16:37 không có dòng chi phí.

**Thời gian chạy thực.** Khoảng 2 giờ 40 phút, chia làm 4 đoạn vì bị dừng 3 lần.

## Bằng chứng hệ thống (ghi lại, không sửa)

**E1 — Tài khoản CLI.** Runner gọi `~/.local/bin/claude.exe`. CLI này đăng nhập riêng, không theo tài khoản của app desktop. Sau khi chủ dự án đổi tài khoản, runner vẫn tính vào tài khoản cũ cho đến khi chạm hạn mức tuần (20:17). Chủ dự án đăng nhập lại CLI thì chạy tiếp được.

**E2 — Hạn mức làm dừng giữa lượt.** Có ba lần:
- 16:37: chủ dự án dừng trước giới hạn 5 giờ.
- 20:17: hạn mức tuần.
- 23:12: hạn mức phiên, dừng giữa QC bước 7, mất $3.18 và 5 phút.

Cả ba lần đều chạy lại sạch, không có file dở. Runner tự lưu trữ `RUNNER-STOP.md`.

**E3 — Lỗi cấu trúc do người viết tạo.** Runner bắt và tự sửa được hết:
- `mechanics lint` 1 lỗi sau bước 2.
- `perfmap lint` 1 lỗi ở lô 1–5 và 4 lỗi ở lô 11–15.

**E4 — Thời lượng vượt trần trong lúc viết.** Từ lô 16–20 thời lượng đã vượt 40 phút nhưng chỉ được xử lý ở QC bước 7. Cùng loại với E1 của r037.

**E5 — Vòng sửa sinh lỗi mới.** Cắt để giảm thời lượng làm mất hành động chủ động (R16) và lệch dạng cơ chế (R17). Gate bắt được, nên cần thêm 2 lượt kiểm lại có phạm vi. Lượt thứ 3 chỉ để bổ sung trích dẫn nguyên văn ≥3 từ theo luật quote của gate ($0.80).

**E6 — Context đỉnh tăng.** 609k khi resume phiên người kiểm; tương đương r037 (610k). Map vẫn trên mức thường (56% không tính Basis, so với ≤35%).

**E7 — REPORT.md của runner chưa có dòng `Size:`.** Phiên bước 9 không có Bash nên không chạy được `perfmap.py report`; báo cáo này đã bổ sung dòng đó ở trên.

## Chưa kiểm

- Video, biểu hiện diễn xuất, giọng, dựng, thời lượng thật.
- Chất lượng nội dung chỉ mới được người kiểm của pipeline đánh giá; chưa có người đánh giá độc lập ngoài pipeline.
