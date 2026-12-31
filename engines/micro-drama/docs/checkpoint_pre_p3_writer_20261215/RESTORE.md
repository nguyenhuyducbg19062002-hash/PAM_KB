# Khôi phục Writer về trước P3 (15/12/2026)

Bản chụp gồm cả các sửa đổi chưa commit có từ trước P3 (Acting V2), nên khôi phục bằng cách chép file, không dùng `git checkout`. Từ gốc repo, PowerShell:

```powershell
Copy-Item -Recurse -Force docs\checkpoint_pre_p3_writer_20261215\workflow, docs\checkpoint_pre_p3_writer_20261215\tools, docs\checkpoint_pre_p3_writer_20261215\tests -Destination .
```
```powershell
Copy-Item -Force docs\checkpoint_pre_p3_writer_20261215\CLAUDE.md, docs\checkpoint_pre_p3_writer_20261215\AGENTS.md, docs\checkpoint_pre_p3_writer_20261215\README.md -Destination .
```
```powershell
Copy-Item -Force docs\checkpoint_pre_p3_writer_20261215\docs\ARCHITECTURE.md -Destination docs\
```

`AGENTS.md`, `README.md`, `docs/ARCHITECTURE.md` chưa có sửa đổi nào khi P3 bắt đầu; bản ở đây lấy từ HEAD (`HEAD.txt`). P3 không thêm file mới vào `workflow/`, `tools/`, `tests/` và không sửa `genres/` (`GENRES-SHA256.txt`). Kiểm: `python -B tests/test_tools.py` (165 test đạt ở trạng thái này).

Khôi phục cả hai repo cùng lúc: Writer cũ giao Map riêng, Writer mới giao Scene Intent trong kịch bản. Seedance mới đọc được cả hai; Seedance cũ bỏ qua Scene Intent (không lỗi, nhưng mất ý đồ cảnh). Phim đã viết bằng Writer mới vẫn giữ nguyên.
