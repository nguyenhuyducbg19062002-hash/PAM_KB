# Cài đặt trên máy mới

Gói này là bản pipeline từ commit `cdedcea` (nhánh `refactor/story-dna-v2`), đóng gói ngày 27/12/2026.
Có đủ mã, DNA, tài liệu, lịch sử git và danh mục vân tay `runs/FINGERPRINTS.md`. Không có thư mục các phim đã chạy
(`runs/rNNN-…`), log của runner và bộ nhớ của Claude Code trên máy cũ.

## Cần có

1. **Python 3.10 trở lên** (máy gốc dùng 3.14, chỉ bản này đã được kiểm). Không cần thư viện ngoài.
2. **Claude Code CLI** (`claude`) có trong PATH và đã đăng nhập (`claude` → `/login`). Máy gốc dùng 2.1.286.
   Tài khoản phải dùng được Opus 5.6 (viết, kiểm) và Sonnet 5.6 (hai người đọc mới ở bước 7a).
3. **Git for Windows** (Claude Code dùng Git Bash; cũng để xem lịch sử).
4. **Ổ `D:`** nếu chạy tự động: log của runner ghi cố định vào `D:\MICRO_DRAMA_DNA_TEST_LOGS\`. Máy không có ổ D:
   thì tạo ổ D: ảo trỏ vào một thư mục (phải chạy lại sau mỗi lần khởi động máy):

```
New-Item -ItemType Directory -Force C:\GEPA_D; subst D: C:\GEPA_D
```

## Giải nén và kiểm

Giải nén để có thư mục `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`, mở PowerShell ở đó:

```
$env:PYTHONUTF8 = "1"
python -B -I tools/dna.py lint-shared
python -B -I -X utf8 -m unittest discover -s tests
```

Kết quả đúng: `lint-shared OK` và 262 test, `OK (skipped=1)` (vài phút). Một test bỏ qua vì cần dữ liệu phim cũ r020, không có trong gói.

## Chạy

Xem `README.md` và `CLAUDE.md`. Tương tác: mở Claude Code ở thư mục này rồi dán IDEA. Phiên mới dừng ở cổng thiết kế
theo `CLAUDE.md`; muốn chạy một mạch bước 0–9 thì nói rõ khi dán IDEA. Tự động:

```
python -B -I tools/run.py <slug> --idea <file IDEA> --minutes 30-40
```
