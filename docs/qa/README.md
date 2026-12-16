# Công cụ rà video (QA) — PAM Studio

Dùng để chấm một bộ video render: xem hình, nghe thoại, đối chiếu prompt. Chạy bằng Node nhúng `tools\node\node.exe` và Python của máy.

| Script | Làm gì | Cách chạy |
|---|---|---|
| `transcribe.py` | Nghe thoại từng video (faster-whisper `small.en`, tách âm bằng ffmpeg) | `python -I docs/qa/transcribe.py "<thư mục phim>"` |
| `seg-summary.mjs` | Tóm tắt từng prompt giao: các shot, cỡ cảnh, camera, action, thoại | `node docs/qa/seg-summary.mjs "<...>/FINAL_VIDEO_PROMPTS.txt"` |
| `sections.mjs` | Đo số ký tự theo mục và theo loại dòng của một prompt (tìm phần làm prompt dài) | `node docs/qa/sections.mjs <prompt.txt>` |
| `show-cuts.mjs` | In các cut của một segment trong plan (người, partial, view, composition) | `node docs/qa/show-cuts.mjs <sc-XXX.mjs> E01-05` |
| `sync-install.mjs` | Đồng bộ bản cài từ `dist/PAM-Studio`: chỉ chép file khác, cất bản cũ vào `backup-<giờ>/`, không đụng `data/`, `tools/`, `app/` và thư mục phim | `node docs/qa/sync-install.mjs dist/PAM-Studio "D:/Dev/app test/PAM-Studio" [--apply]` |
| `speech-timing.py` | Đo nhịp nói thật: mỗi câu thoại của prompt tìm trong lời nghe được (mốc từng từ) → trễ đầu câu, từ/giây, tràn cut, mất chữ / mất câu / cắt cuối clip | `python -I docs/qa/speech-timing.py "<thư mục KET QUA PAM - ...>" [--json out.json]` |
| `flow_contract.py` | Kiểm contract bộ 6 file trước khi đưa Studio_tool/Flow (đánh số, txt = xlsx, ID ảnh khai báo = đính kèm, có LOC, 4/6/8/10/15s, ≤3 người, ≤10 ảnh, đủ cận mặt); `--deliver` chép nguyên tử + MANIFEST.sha256 chỉ khi đạt; đích trùng/lồng nguồn hoặc có file khác (vd `Ảnh tham chiếu/`) thì từ chối, mã 3. Test: `python -I docs/qa/test_flow_contract.py` | `python -I docs/qa/flow_contract.py "<thư mục 6 file>" --expect 30 [--deliver <đích>]` |
| `budget-trial.sh` | Dựng lại prompt của một phim đã chạy trên BẢN SAO tạm với engine repo; in độ dài + dòng quan trọng còn/mất | `bash docs/qa/budget-trial.sh <slug-phim>` |

Trích khung hình để xem (12 khung / video, 1 khung mỗi 1,25 s):

```bash
ffmpeg -v error -y -i 001.mp4 -vf "fps=1/1.25,scale=384:-1,tile=4x3" -frames:v 1 001.jpg
```

Cách chấm tỉ lệ lỗi: xem `docs/KE-HOACH-GIAM-LOI-VIDEO-2026-12-08.md` mục 2.
