# Hướng dẫn cài đặt (cho người mới)

Gói này chỉ chứa mã và tài liệu. Máy mới phải tự cài **4 thứ**, theo thứ tự dưới đây. Mất khoảng 10–15 phút.

| # | Cần gì | Dùng để làm gì | Bắt buộc? |
| --- | --- | --- | --- |
| 1 | Node.js bản 18 trở lên | Chạy toàn bộ pipeline (các file `.mjs`) | Có |
| 2 | Python 3 | Ghi và kiểm tra file xlsx | Có, nếu muốn xuất xlsx |
| 3 | thư viện `openpyxl` (của Python) | Đọc/ghi xlsx | Đi kèm Python |
| 4 | Claude Code | Đọc `CLAUDE.md` và điều khiển pipeline | Có |

## Cách nhanh: chỉ cài Claude Code, để Claude cài phần còn lại
1. Cài **Claude Code** (bước 4 bên dưới) và giải nén zip (bước 5).
2. Mở Claude Code trong thư mục `Omni-Flash-Pipeline` và nói: **"Cài môi trường theo CLAUDE.md"**.
3. Claude sẽ hỏi bạn đồng ý rồi cài Node.js, Python, `openpyxl`, chạy `node setup-check.mjs` đến khi báo `READY`. Bạn chỉ cần bấm đồng ý khi được hỏi.

Lưu ý: Claude Code không tự cài được chính nó, và không có bộ cài Node/Python nào trong gói. Nếu cài xong mà Claude báo không thấy `node`, hãy đóng và mở lại Claude Code (Windows cần làm tươi PATH sau khi cài).
Muốn tự cài từng thứ thì làm theo các bước 1–6 dưới đây. Kiểm tra bất cứ lúc nào bằng `node setup-check.mjs`.

---

Không cần `npm install`: pipeline chỉ dùng thư viện có sẵn của Node. Không cần API key hay kết nối mạng để chạy pipeline (Claude Code thì cần đăng nhập tài khoản Claude).

---

## Bước 1. Cài Node.js (bản 18 trở lên)

**Windows** (mở PowerShell):
```powershell
winget install OpenJS.NodeJS.LTS
```
Hoặc tải bản **LTS** tại https://nodejs.org và bấm Next đến hết (giữ ô "Add to PATH").

**macOS:** `brew install node` (hoặc tải từ nodejs.org).
**Linux:** cài `nodejs` bằng trình quản lý gói, hoặc dùng nodejs.org / nvm. Cần bản ≥ 18.

Đóng rồi mở lại cửa sổ terminal, kiểm tra:
```bash
node --version
```
Phải ra `v18.x` hoặc cao hơn (gói đã được thử trên v24).

## Bước 2. Cài Python 3

**Windows:**
```powershell
winget install Python.Python.3.12
```
Hoặc tải tại https://www.python.org/downloads/ và **tick "Add python.exe to PATH"** ở màn hình đầu tiên của bộ cài.

**macOS:** `brew install python` · **Linux:** `sudo apt install python3 python3-pip` (hoặc tương đương).

Mở lại terminal, kiểm tra:
```bash
python --version
```
Pipeline gọi lệnh tên **`python`**. Nếu máy bạn chỉ có `python3` hoặc `py` (thường gặp trên macOS/Linux), xem mục "Lỗi thường gặp" bên dưới.

## Bước 3. Cài openpyxl
```bash
python -m pip install openpyxl
```
Kiểm tra:
```bash
python -c "import openpyxl; print(openpyxl.__version__)"
```
Phải in ra một số phiên bản (đã thử với 3.1.5).

## Bước 4. Cài Claude Code
Làm theo hướng dẫn chính thức tại https://docs.claude.com/en/docs/claude-code (có cả ứng dụng desktop và bản dòng lệnh). Nếu dùng bản dòng lệnh qua npm (đã có Node từ bước 1):
```bash
npm install -g @anthropic-ai/claude-code
```
Chạy `claude` một lần để đăng nhập.

## Bước 5. Giải nén gói và mở Claude Code
1. Giải nén gói bạn chọn (`Omni-Flash-Pipeline-10s-<ngày>.zip` hoặc `Omni-Flash-Pipeline-15s-<ngày>.zip`) vào một thư mục bất kỳ (đường dẫn có dấu cách hoặc tiếng Việt đều được, nhưng nên đặt ngắn, ví dụ `D:\Omni`).
2. Mở terminal **trong thư mục `Omni-Flash-Pipeline`** (thư mục chứa `CLAUDE.md`) rồi chạy `claude`. Hoặc mở đúng thư mục đó trong ứng dụng Claude.
3. Claude tự đọc `CLAUDE.md` nên biết cách chạy pipeline. Bạn chỉ cần nói việc cần làm bằng tiếng Việt.

## Bước 6. Kiểm tra mọi thứ hoạt động
Trong thư mục `Omni-Flash-Pipeline`, chạy hai lệnh:
```bash
node setup-check.mjs
node run-pipeline.mjs --selftest
```
- `setup-check.mjs` phải kết thúc bằng `READY`.
- `--selftest` (khoảng 25 giây) chạy **cả chuỗi "Chạy pipeline"** trên một mẫu 4 cảnh nằm trong gói, ở một thư mục tạm (không để lại gì), và phải kết thúc bằng **`SELFTEST PASSED`**. Nó chứng minh Node, Python/openpyxl, engine và mọi bước đều chạy trên máy này.

## Bắt đầu một truyện thật
1. Bỏ 2 file (một kịch bản, một danh sách nhân vật; tên bất kỳ, `.txt` hoặc `.md`) vào thư mục `inbox/`.2. Mở Claude Code tại thư mục này và nói: **"Chạy pipeline"**.
3. Lấy 6 file ở `output/<tên kịch bản>/`. Chi tiết: `HUONG-DAN-SU-DUNG.md`.

---

## Lỗi thường gặp

| Triệu chứng | Nguyên nhân và cách xử lý |
| --- | --- |
| `node` không được nhận ra | Chưa cài Node hoặc chưa mở lại terminal. Cài lại bước 1, đóng và mở lại terminal. |
| Báo lỗi cú pháp ngay khi chạy `.mjs` | Node quá cũ. Kiểm tra `node --version`, cần ≥ 18. |
| `xlsx_io.py ... failed` hoặc `spawnSync python ENOENT` | Máy không có lệnh `python`. Đặt biến môi trường `PYTHON` trỏ tới lệnh Python thật rồi chạy lại. PowerShell: `$env:PYTHON = "py"` (hoặc `"python3"`). bash: `export PYTHON=python3`. |
| `ModuleNotFoundError: No module named 'openpyxl'` | Chưa làm bước 3, hoặc cài vào nhầm bản Python. Chạy `python -m pip install openpyxl` bằng đúng lệnh Python mà pipeline dùng (xem dòng trên). |
| Windows mở Microsoft Store khi gõ `python` | Đó là lối tắt của Windows, chưa phải Python thật. Cài Python ở bước 2, hoặc tắt lối tắt: Settings → Apps → Advanced app settings → App execution aliases → tắt `python.exe`. |
| `ENOENT ... characters.md` | `INPUT_DIR` chưa đặt, hoặc trỏ sai thư mục. Biến này chỉ cần cho `parse-source` và `prepare-assets`, và chỉ có hiệu lực trong cửa sổ terminal đã đặt nó. |
| Không tìm thấy engine / `Cannot find module ...seedance-production...` | Thư mục `production-<tên>` bị di chuyển. Nó phải nằm **ngay cạnh** thư mục `production/`. |
