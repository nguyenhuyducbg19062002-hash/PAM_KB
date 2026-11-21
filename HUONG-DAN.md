# Script Studio 2

App mới, làm lại từ bộ gốc trong `D:\Dev\Tai nguyen` (Writer Pipeline v0.1 + Omni-Flash-Pipeline Nhánh B 15s).
App cũ `D:\Dev\Script-Studio` không bị đụng tới; hai app chạy độc lập (app mới dùng cổng **8096**, dữ liệu riêng ở `data/`).

## Chạy

- `build.bat`: build giao diện + jar (chạy cả test). Phải tắt app trước khi build.
- `start.bat`: mở app trong cửa sổ riêng. Đóng cửa sổ là tắt app, trừ khi còn tác vụ đang chạy.
- Lần đầu: vào ⚙ Cài đặt và kiểm 4 dấu ✅ (Claude Code, Writer, Omni, Node/Python).

## Ba luồng nghiệp vụ

| Chế độ | Các bước |
|---|---|
| 🚀 Trọn gói | ① IDEA (tự nhập / AI gợi ý / cải biên đối thủ) → Writer Pipeline (thiết kế → chia tập → viết → thời lượng → đóng băng draft-1 → người đọc QC độc lập → QC-REPORT → tùy chọn 1 vòng sửa) → **bạn duyệt** → cầu nối Writer → Omni (tự chạy) · ② xem / sửa đầu vào Omni · ③ **dự báo khối lượng + chi phí → xác nhận** → Omni Nhánh B → 6 file · ④ giao file + **bảng render** · 💰 chi phí |
| ✍ Chỉ viết kịch bản | ① như trên, dừng sau khi duyệt |
| 📄 Kịch bản có sẵn | ② dán kịch bản + nhân vật → đổi định dạng thoại (nếu cần) → kiểm bằng bộ đọc của Omni (không tốn token) · ③ · ④ · 💰 |

Quy chế làm video (🛡 Quy chuẩn, `data/rules.json`, chép nguyên từ app cũ) được nạp vào mọi bước viết / cầu nối / Omni, giống app cũ.
Đúng RUN_PROMPT, người đọc QC độc lập không nhận các luật này.

## Khác app cũ

**Engine: dùng bản gốc, không sửa.** `engines/` là bản chép nguyên từ `D:\Dev\Tai nguyen` (đã kiểm bằng `diff`; `node run-pipeline.mjs --selftest` → SELFTEST PASSED).
App cũ dùng bản Omni đã bị IT sửa thêm 10 commit (+5.777 dòng) cùng phần own-face chưa commit. Kiểu prompt mặc định là văn xuôi Nhánh B, theo ghim của bản gốc (sếp chọn ngày 10/11); vẫn chọn được "Timeline theo shot" trước khi viết plan.

**Chi phí và độ ổn định**

- *Sổ chi phí* `data/projects/<id>/cost-ledger.jsonl`: mỗi lượt gọi Claude được ghi ngay. Tab 💰 gộp theo bước / model / tập-cảnh / luồng và tính $ trên mỗi phút phim. App cũ cộng chi phí lúc job kết thúc, nên app tắt giữa chừng là mất số.
- *Chọn model và effort theo bước* (Cài đặt). Mặc định để trống, tức dùng model chính, chất lượng như cũ. Nút "💡 Gợi ý tiết kiệm" hạ PLANS/FIX/TIMING xuống Sonnet, VOICETAGS/SUMMARIES xuống Haiku.
  Đã thử thật: hạ SPEAKERS xuống Haiku thì engine phải dừng ở INPUT cho Opus sửa, phần sửa đắt gấp ~30 lần số tiết kiệm được. Vì vậy gợi ý không động tới SPEAKERS.
- *Gói Claude chạm hạn mức 5 giờ*: app TẠM DỪNG cả job, giữ tiến độ, không sinh thêm worker. App cũ coi đây là lỗi worker nên cứ sinh worker mới (232 phiên chết ngay ở phim Mayfair).
- *Worker PLANS bị ngắt*: nếu file plan đã qua `--check` thì app vẫn gộp về, không phải làm lại.
- *Worker chỉ đọc 1 plan mẫu* (plan của pilot) thay vì mọi plan đã xong. Mỗi lần kiểm, worker sửa hết lỗi trong một lượt.
- *HANDOFF.md* được ghi giữa các đợt song song, đúng như CLAUDE.md của engine yêu cầu.
- *Junction lỗi trên Windows*: app tự nối bằng `mklink /J`; vẫn không được thì chép engine vào bản sao. Engine không bị sửa.
- *Tắt auto-memory của Claude Code* (`CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`), để worker không tự ghi "bài học" chưa ai duyệt.
- *Writer nạp gọn hơn*: chỉ nạp các mục A.2, A.3, B.3, B.4, D của `bao-cao.md`, đúng như RUN_PROMPT mục 2 chỉ định (trước đây nạp cả file vào mọi lượt).
- *Log* được ghi ra file `data/projects/<id>/logs/` và giới hạn số dòng trong RAM. Job cũ quá 24 giờ được dọn khỏi RAM.

**Tính năng mới**

- *Dự báo trước khi chạy Omni*: số chữ → số segment → phút video → $ / token. Hệ số đo trên Page Six / Mayfair, và tự hiệu chỉnh theo các phim đã xong trong app.
  Lần chạy Omni đầu tiên phải tick xác nhận. Đã thử: mẫu selftest dự báo 17–22 segment, engine chia thật ra 18.
- *Bảng render* (tab ④): danh sách segment lấy từ `all-video-prompts.xlsx`. Ghi Đạt / Lại / Bị chặn từng dòng, hoặc dán hàng loạt (`1-12 ok 20`, `13 chặn PROMINENT_PEOPLE_FILTER_FAILED`).
  Có thống kê tỷ lệ render thừa, lỗi hay gặp, ảnh reference hay đi kèm lỗi, credit và $ render (nhập giá credit ở Cài đặt).
- *Bảng tổng quan dự án*: chế độ, bước Writer, STAGE Omni, tiến độ render, chi phí.

**Đã bỏ**: lớp thử nghiệm v2 (B-Prose, Screenplay IR, PromptCompiler, MultiGenre/DramaLinter, GenreRegistry, DeliveryPackageExporter), Shot list 13–14s, "viết nhanh" không qua QC, Series bible.

## Chưa làm / cần biết

- Chưa chạy trọn một phim thật từ IDEA tới 6 file trong app mới. Đã chạy thật vòng Omni (SPEAKERS → INPUT → SPECS rồi bấm Dừng) và các API không tốn token. Luồng Writer giữ nguyên logic của app cũ (chỉ sửa phần nạp nghiên cứu và phần xử lý tạm dừng).
- Chưa đóng gói thành `.exe` (jpackage) như app cũ. Hiện chạy bằng `start.bat`.
- Dự án của app cũ chưa được chuyển sang. Có thể chép `data/projects/<id>` của app cũ sang; các trường cũ sẽ bị bỏ qua.
