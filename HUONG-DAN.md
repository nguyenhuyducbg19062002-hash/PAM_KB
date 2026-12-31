# PAM Studio — Kịch Bản Drama & Video Google Flow

App mới, làm lại từ bộ gốc trong `D:\Dev\Tai nguyen` (Omni-Flash-Pipeline Nhánh B 15s). Từ 31/12/2026 khâu viết là bộ MICRO_DRAMA v2.0-dev của sếp; Writer Pipeline v0.1 đã gỡ (tag `truoc-bo-writer-v01`).
App cũ `D:\Dev\Script-Studio` không bị đụng tới. PAM Studio chạy song song được với Script-Studio-2: PAM dùng cổng **8097** (Script-Studio-2 giữ 8096), dữ liệu riêng ở `data/`, cửa sổ riêng (`%LOCALAPPDATA%\PAMStudio`), thư mục giao mặc định riêng (`PAM <tên>` / `KET QUA PAM - <tên>`). Luật R-DEV-10 giữ việc tách này.

## Chạy

- `build.bat`: build giao diện + jar (chạy cả test). Phải tắt app trước khi build.
- `start.bat`: mở app trong cửa sổ riêng. Đóng cửa sổ là tắt app, trừ khi còn tác vụ đang chạy.
- Lần đầu: vào ⚙ Cài đặt và kiểm 4 dấu ✅ (Claude Code, Writer, Omni, Node/Python).

## Ba luồng nghiệp vụ

| Chế độ | Các bước |
|---|---|
| 🚀 Trọn gói | ① IDEA (tự nhập / AI gợi ý / cải biên đối thủ) → MICRO_DRAMA (bước 0–4 → cổng thiết kế, bạn đọc → bước 5–9: viết, QC độc lập, sửa, xuất) → **bạn duyệt** → cầu nối Writer → Omni (tự chạy) · ② xem / sửa đầu vào Omni · ③ **dự báo khối lượng + chi phí → xác nhận** → Omni Nhánh B → 6 file · ④ giao file + **bảng render** · 💰 chi phí |
| ✍ Chỉ viết kịch bản | ① như trên, dừng sau khi duyệt |
| 📄 Kịch bản có sẵn | ② dán/nhập kịch bản + nhân vật (**giữ nguyên 100% câu thoại gốc, không sửa lời thoại**) → kiểm bằng bộ đọc của Omni (không tốn token) · ③ · ④ giao 6 file qua **Google Flow** tạo ảnh tham chiếu & render video drama · 💰 |

Quy chế làm video (🛡 Quy chuẩn, `data/rules.json`, chép nguyên từ app cũ) được nạp vào mọi bước viết / cầu nối / Omni, giống app cũ.
Đúng RUN_PROMPT, người đọc QC độc lập không nhận các luật này.

## Khác app cũ

**Engine: dùng bản gốc, không sửa.** Từ 23/11/2026 `engines/omni-flash-b` là bản chép nguyên `C:\Users\admin\Desktop\New folder\Omni-Flash-Pipeline-15s` (đã kiểm bằng `diff`; `node run-pipeline.mjs --selftest` → SELFTEST PASSED). Bản này bỏ bước TIMING và kiểu prompt văn xuôi (chỉ còn prompt theo shot, omni-prompt/4 lean). Bản Omni cũ cất ở `D:\Dev\Script-Studio-2-engine-backup-20261123`.

**Bản vá đạo diễn 25/11/2026 (sửa có chủ đích, có ghi lại).** Engine = bản gốc của sếp + đúng 4 file chữ trong `engines/PATCH-DAO-DIEN.sha256` (test R-DEV-1 khóa cả hai; không đụng code gate/planner, chọn góc máy vẫn theo cơ chế gốc setups + purpose + closest). Patch: `docs/patches/engine-dao-dien-2026-11-25.patch`; bản gốc của các file đó: `docs/patches/goc-20261123/`. Chi tiết: `docs/NANG-CAP-DAO-DIEN-2026-11-25.md`.

**Sếp gửi engine mới → áp MỘT file:** `docs/patches/engine-tong-hop.patch` chứa mọi sửa đổi engine so với bản gốc (hiện 42 file sửa/thêm, 22 file xóa; các patch theo đợt trong `docs/patches/` chỉ còn làm lịch sử, không đủ). Chép engine mới vào `engines/`, ở thư mục gốc repo chạy `patch -p1 < docs/patches/engine-tong-hop.patch`, rồi `--selftest`. Sửa thêm engine → cập nhật `PATCH-DAO-DIEN.sha256` rồi chạy `tools\node\node.exe docs\patches\make-engine-patch.mjs` (luật R-DEV-9 làm build hỏng nếu quên).

**Chi phí và độ ổn định**

- *Sổ chi phí* `data/projects/<id>/cost-ledger.jsonl`: mỗi lượt gọi Claude được ghi ngay. Tab 💰 gộp theo bước / model / tập-cảnh / luồng và tính $ trên mỗi phút phim. App cũ cộng chi phí lúc job kết thúc, nên app tắt giữa chừng là mất số.
- *Chọn model và effort theo bước* (Cài đặt). Mặc định để trống, tức dùng model chính, chất lượng như cũ. Nút "💡 Gợi ý tiết kiệm" hạ PLANS/FIX xuống Sonnet, VOICETAGS/SUMMARIES xuống Haiku.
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

**Đợt 2 (21/11/2026), theo Giai đoạn 2 của kế hoạch**

- *Kiểm trước khi render* (tab ④): đối chiếu ID ảnh reference cần cho từng segment với ảnh có trong `Ảnh tham chiếu` (tên file = ID, vd. `Images/CHAR-LEO-1.jpg`). Cho biết segment nào đủ ảnh để render, ảnh nào còn thiếu và bao nhiêu segment đang chờ ảnh đó. Không tốn token.
- *Visual Bible theo series* (tab 📣): lưu nhân vật (Id / Visual / Voice) và ảnh đã duyệt của một phim vào `data/series/<series>/`.
  Cầu nối của phim sau cùng series sẽ dùng lại nguyên Visual/Voice, tức khuôn mặt đã qua bộ lọc Flow, thay vì đề xuất mặt mới.
  Ảnh trùng ID được chép vào `Ảnh chờ duyệt/từ bible` để người làm xem lại; app không tự gắn ảnh.
- *Phát hành theo tập* (tab 📣): đọc kịch bản đã duyệt để lấy tên tập, cảnh mở, End Hook nguyên văn, và segment đầu/cuối của mỗi tập sau khi Omni chia (dùng để cắt bản ngắn TikTok/Reels).
  Nút "Gợi ý" gọi 1 lượt Claude, cho 3 tiêu đề A/B, loại hook mở/cuối, và khoảnh khắc thumbnail; app kiểm thumbnail phải trích đúng nguyên văn. Có xuất CSV.
  Toàn bộ phần này chạy sau bước Duyệt, không đổi kịch bản, nên không trái RUN_PROMPT §1 và chuẩn QC V1.4 §9 ("không áp giây cố định").
- *Thống kê bước Omni* (tab ③ → 📈): mỗi STAGE có số vòng, số lần lặp lại đúng yêu cầu cũ (tức bị kẹt), số phút và số $. Đây là bằng chứng để đề xuất sếp sửa engine.

**Đã bỏ**: lớp thử nghiệm v2 (B-Prose, Screenplay IR, PromptCompiler, MultiGenre/DramaLinter, GenreRegistry, DeliveryPackageExporter), Shot list 13–14s, "viết nhanh" không qua QC, series bible dạng văn bản của app cũ (thay bằng Visual Bible).

**Không làm, kèm lý do**

- *Bản địa hóa bằng cách dịch `voice-overlay.xlsx`*: kế hoạch ban đầu sai. File này chỉ chứa thoại ngoài hình (nội tâm, V.O., ví dụ Page Six chỉ có 7 dòng); thoại trên hình do model video tự nói, khớp khẩu hình, nằm ngay trong prompt.
  Muốn ra bản tiếng khác thì phải dịch thoại trong prompt rồi render lại, hoặc làm phụ đề. Việc này cần chủ dự án quyết.
- *Sắp lại prompt Writer để cache trúng hơn*: ở chế độ Claude Code CLI mỗi lượt gọi là một tiến trình mới, chỉ phần system prompt (giống nhau giữa các lượt) được cache. Sắp lại phần user không giúp được, nên không sửa.

**Bộ biên kịch Word + Excel (26/11/2026)** — tab "Kịch bản có sẵn", chọn thư mục có 1 `.docx` kịch bản + 1 `.xlsx` danh mục (mẫu: TEARS CAN'T BUY BACK LOVE). Kế hoạch: `docs/KE-HOACH-NHAP-KICH-BAN-DOCX-XLSX.md`.

- *Đọc bằng code* (`KbSource`): Word `TẬP n — …` (Heading 1) / `CẢNH n — …` (Heading 2) / dòng `00:00–00:18 | địa điểm – giờ` / `PHÂN ĐOẠN` (Heading 3); Excel đọc theo tên cột (nhân vật, trang phục theo mã, địa điểm, vai phụ, phân bổ theo tập). Bấm xem trước là thấy số tập / cảnh / câu thoại và lỗi gõ trong Word.
- *Thoại giữ nguyên từng chữ*, không gửi đi dịch. Claude chỉ dịch phần tiếng Việt (hành động, ghi chú diễn xuất): 1 lượt cho danh mục + 1 lượt mỗi tập; mỗi lượt lưu ở `input/kb-cache/`, nhập lại cùng nguồn không tốn thêm. Engine Omni chỉ chạy tiếng Anh (bước TRANSLATE), nên phải dịch trước.
- *Chuyển cấu trúc*: hồi tưởng, phân đoạn và chỗ "cắt sang nơi khác" thành cảnh Omni riêng (đúng địa điểm, đúng trang phục); `OFF-SCREEN — CÙNG LÚC …` giữ là thoại trong cảnh (phần máy quay thành ghi chú); "qua điện thoại" → kênh `on phone`; tin nhắn `ZOLA: "…"` và chữ màn hình `FROM:` / email → hành động có chữ trong ngoặc kép (không thành người nói); `HẾT TẬP` → `END OF EPISODE.`
- *characters.md* dạng `### CHAR-MAYA — Maya Bennett`, mỗi mã trang phục của biên kịch kèm đúng các cảnh Omni dùng nó (để bước SPECS tách outfit đúng). Không gán alias họ chung ("Mrs. Bennett").
- *Giữ mã khi giao*: sau SPECS, app ghim số ảnh outfit theo mã biên kịch vào `source/reference-id-aliases.json` (CHAR-MARCUS-3 vẫn là CHAR-MARCUS-3), không sửa engine. Địa điểm engine giao `LOC-1, LOC-2…` → app kèm `BANG-DOI-MA.csv` + bản gốc Word/Excel trong thư mục giao; tab ④ nhận cả ảnh đặt tên theo mã biên kịch.
- *Kiểm*: bộ đọc của Omni phải đọc đúng số câu thoại của Word (TEARS: 349/349), báo cáo đối chiếu cảnh Word → cảnh Omni ở `input/bridge-report.md`.

**Kiểm độ phủ kịch bản (13/12/2026)** — vì sao: phim IDEA_01_09_12 có thoại đúng 100% nhưng chỉ 76% hành động lên prompt, 24–28 chữ trên màn hình bị bỏ, ~15% câu diễn xuất trái chỉ dẫn (chẩn đoán: `docs/qa/do-phu-IDEA_01_09_12/CHAN-DOAN.md`). Gate `beat-coverage` của engine chỉ kiểm chỉ số beat được nhận, không kiểm nội dung.

- *Khi nào chạy*: engine báo xong (exit 0), trước khi giao 6 file. Bật/tắt ở Cài đặt → "Kiểm độ phủ kịch bản" (mặc định bật); model theo bước `fidelity` (Sonnet là đủ).
- *Chữ trên màn hình* (tin nhắn, email, tiêu đề…): máy so nguyên văn (`resources/fidelity.mjs`), không tốn token.
- *Hành động / diễn xuất / chi tiết bịa thêm*: Claude chấm theo cảnh, có cache theo nội dung cảnh (`planning/fidelity-cache.json`) nên chạy lại chỉ chấm cảnh đã đổi.
- *Tự sửa*: chỗ chặn được giao Claude sửa plan (giữ khung cut, `--check`), tối đa 2 vòng, rồi dựng lại và chấm lại.
- *Kịch bản có sẵn (SCRIPT / KB)*: phải khớp hoàn toàn — mọi hành động thiếu đều chặn; sau 2 vòng còn lệch thì DỪNG chờ người. Tick "🎯 Giao dù còn lệch" ở đầu dự án để vẫn giao. Kịch bản Writer: chỉ chặn chỗ mức trung bình/cao.
- *Báo cáo*: `KIEM-TRA-DO-PHU.md` trong thư mục giao › Tài liệu phụ (từng clip: thiếu gì, prompt đang ghi gì, cần sửa gì).
- *Dòng nhãn không phải nhân vật* kiểu `MONTAGE (…): “câu tiếng Việt”` giờ là mô tả cảnh (được dịch), không còn lọt nguyên tiếng Việt vào prompt.

## Quản lý dự án theo ngày (14/12/2026)

- Mỗi dự án có **Ngày chạy**. Thanh bên gom dự án thành nhóm theo ngày (mới nhất trên cùng; “Hôm nay / Ngày mai / Hôm qua”), bấm tiêu đề ngày để gập / mở, số KB của ngày hiện cạnh tên.
- **＋ Dự án mới** → ô “Ngày chạy”: chọn ngày đã có (hiện số KB của ngày đó) hoặc “＋ Ngày mới…” rồi chọn ngày trên lịch. Mặc định hôm nay.
- Nút **＋** trên tiêu đề một ngày = tạo kịch bản vào đúng ngày đó.
- Chuyển kịch bản sang ngày khác: ô ngày trong khung **Thiết lập** của dự án.
- Thanh bên gom 2 tầng **Tháng → Ngày → kịch bản**. Tháng hiện tại mở sẵn, tháng cũ gập lại (bấm để mở).
- Tổng quan: cột Ngày chạy + lọc theo ngày hoặc cả tháng. Dự án cũ chưa có ngày tự lấy ngày tạo.
- **Xóa:** rê chuột lên tiêu đề ngày / tháng → 🗑 xóa cả ngày / cả tháng. Tổng quan → **🧹 Dọn dự án cũ**: chọn mốc cũ hơn 1 / 2 / 3 / 6 tháng, app tick sẵn các dự án cũ hơn mốc (bỏ tick cái muốn giữ) rồi Xóa. Dự án đang chạy luôn được giữ lại. Chỉ xóa dữ liệu trong app; thư mục kết quả đã giao (KET QUA PAM…) không bị xóa. Không hoàn tác được.

## Bỏ giới hạn ký tự prompt Omni (14/12/2026)

- Omni không còn trần 5.000 ký tự: prompt chỉ được rút phần lặp lại (lượt rút gọn cố định của engine), không bị cắt dần cho vừa trần, không còn lỗi "prompt-budget … the limit is 5000". Giới hạn số người mỗi segment (3) và số mặt mỗi cut trung-cận (2) vẫn giữ.
- Cả 3 nhánh giờ đều không giới hạn ký tự prompt.

## Ba nhánh video: Omni · Seedance 888API · Seedance Happywan (13/12/2026)

Mỗi dự án (Trọn gói hoặc Kịch bản có sẵn) chọn **1 trong 3 nhánh** và **thời lượng mỗi prompt** (1 prompt = 1 clip) — ở hộp “Dự án mới” hoặc khung **Nhánh video** đầu trang dự án:

| Nhánh | Engine | Ảnh tham chiếu | Thời lượng chọn được | Kết quả giao |
|---|---|---|---|---|
| Omni | `engines/omni-flash-b` (như cũ) | theo Omni | Tự động ≤15s, hoặc trần 14/13/12/11/10s | 6 file |
| Seedance 888API | `engines/seedance25` (gói 888API của sếp), route `888api-30img` | 30 | 30 / 25 / 20s | 2 Excel (prompt video + prompt ảnh) |
| Seedance Happywan | `engines/seedance25-happywan` (gói Happywan riêng của sếp, từ 30/12/2026), route `happywan-45s` | 50 | 45 / 40 / 35 / 30s | 2 Excel |

Yêu cầu của sếp — **chỉ áp cho 2 nhánh Seedance** (Omni giữ nguyên): không trần ký tự prompt (`prompt_chars: null`), tối đa **4 cảnh trong 1 clip**, clip **nối qua tập**. Cấu hình cũ 888API 10 ảnh / 6.500 ký tự đã bỏ.

Luồng Seedance (tab ③ Prompt Seedance): app đổi kịch bản trong `input/` sang định dạng Seedance bằng code (`# Episode N:`, `## Scene N` + `**INT. …**`, `**TÊN** (ghi chú): lời`, `SUPER:`), **khoá thoại** (Seedance phải đọc đúng từng câu, lệch là dừng) → `init` → `overview` → `production_preset --route … --max-s …` → lặp `run`: exit 10/11 thì Claude viết / sửa đúng file trong `PENDING.md` → xuất 2 Excel bằng Python đi kèm → kiểm độ phủ kịch bản → giao + lập bảng render.

- Nút **🔍 Kiểm bằng bộ đọc của Seedance** (tab ②) chạy chuyển định dạng + bộ đọc + khoá thoại, không tốn token, không tạo phim.
- Đổi nhánh khi đã có phim = làm phim mới ở nhánh kia (phim cũ giữ trong engine). Thời lượng Seedance khoá khi đã tạo phim (muốn đổi: “Chạy lại từ đầu”).
- Gói 30/12/2026: sau khi `run` exit 0, Claude làm **bước 4b của SKILL — đọc lại prompt** (lần đầu đọc hết bằng subagent theo dải clip, lần sau chỉ phần đã đổi; lưu `work/READ-video.txt`, `work/READ-images.txt`) rồi app mới xuất 2 Excel.
- Phim Seedance nằm ở `engines/seedance25/films/<tên>` (888API) hoặc `engines/seedance25-happywan/films/<tên>` (Happywan); bộ giao: 2 Excel ở thư mục giao, báo cáo / DECISIONS / prompt từng clip ở `Tài liệu phụ/Seedance`.
- Ảnh tham chiếu bạn để vào `Ảnh tham chiếu` của thư mục giao (tên `<ID>.png/.jpg`) được chép vào phim ở lần chạy sau.
- Chi phí Seedance chưa có số hiệu chỉnh — dự báo lấy hệ số Omni nhân độ dài segment.

## Tự cập nhật khi dev đẩy lên main (31/12/2026)

- Mỗi lần đẩy lên nhánh `main` của GitHub, workflow `.github/workflows/release.yml` build giao diện + jar, chạy toàn bộ test, đóng gói `PAM-Studio-Setup.exe` và đăng Release `v2.6.<số lần chạy>`. Test lỗi thì không có bản mới (xem tab Actions của repo).
- Thanh bên trái có nút **🔄 Kiểm tra cập nhật** (dưới “Nhập từ app cũ”), ghi bản đang chạy. App hỏi GitHub lúc mở và mỗi 30 phút; có bản mới thì hiện thông báo và nút đổi thành **⬇ Cập nhật lên vX**.
- Bấm nút → xác nhận → app tải bộ cài (kiểm SHA-256), cài im lặng vào đúng thư mục app (giữ `data\` và phim đã chạy), tự tắt rồi tự mở lại. Đang có tác vụ chạy thì nút chờ tới khi xong (hoặc bấm Dừng).
- ⚙ Cài đặt → **Tự cài bản mới** (mặc định tắt): bật thì khỏi bấm, app tự cài khi không có tác vụ đang chạy.
- Bản chạy từ mã nguồn (máy dev, `start.bat`) không tự cập nhật: dev dùng `git pull`. Bản cài build tay trước khi có tính năng này được tính là `0.0.0`, nhưng nó chưa có mã tự cập nhật — cài tay một lần bản phát hành đầu tiên.

## Bộ viết MICRO_DRAMA v2.0-dev — DNA thể loại (31/12/2026)

Tab ① Kịch bản dùng bộ `MICRO_DRAMA v2.0-dev` (gói sếp gửi 27/12/2026, ở `engines/micro-drama`) — bộ viết duy nhất; Writer Pipeline v0.1 đã gỡ. Dự án cũ viết bằng v0.1 đã có QC vẫn duyệt / dùng được; đang viết dở thì “Làm lại từ đầu”.

- App chạy đúng runner của gói: `python -B -I tools/run.py <slug> --idea <input.md> [--minutes …] --until design|all`. Mỗi bước là một phiên Claude Code riêng (cùng tài khoản đã đăng nhập; model / effort lấy theo bước “Writer” trong Cài đặt; người đọc mới ở bước 7a dùng model runner tự chọn).
- Lần bấm đầu: bước 0–4 rồi **dừng ở cổng thiết kế**; đọc tab “Thiết kế” và “Kiểm thiết kế độc lập” rồi bấm **Chạy tiếp** để viết các tập (5–9). Bật Tự duyệt / Tự động hoàn toàn thì chạy một mạch.
- Thể loại: thêm dòng `GENRE: <MÃ>` hoặc `GENRE: NONE` vào IDEA (danh sách ở `genres/DNA INDEX.md`). IDEA ghi thể loại chưa có DNA thì runner dừng và báo nguyên văn.
- Hết hạn mức 5 giờ: runner tự chờ rồi chạy tiếp. Bấm Dừng rồi chạy lại: làm tiếp từ bước đang dở. Log: `data/micro-drama-logs/<slug>/` (`runner.log`, `status.json`).
- Xong (hai cổng mở): app chép `final script.md`, `characters.md`, `episodes/`, `REPORT.md` vào thư mục writer của dự án, đóng băng draft-1; QC-REPORT = REPORT.md của runner. Không có “vòng sửa” riêng của app (runner đã tự kiểm, tự sửa).
- Sau khi duyệt: nhánh **Seedance** đọc thẳng `runs/<slug>/final script.md` + `characters.md` (có Scene Intent, `handover.json`); nhánh **Omni** qua cầu nối như cũ, bỏ các dòng `> SCENE INTENT:` / `> HIDDEN FROM VIEWER:`.
- Runner dừng vì cần quyết định của chủ dự án (STOP-REQUEST): mở Claude Code ở `engines/micro-drama`, ghi quyết định bằng `tools/gate.py decide …` theo `CLAUDE.md` của gói, rồi bấm Chạy tiếp.
- Chi phí của runner không vào sổ chi phí của app (runner tự gọi Claude Code); log in số `$` runner báo. Xem chi tiết: `python -B -I tools/cost_report.py <slug>` (đặt `MICRO_DRAMA_LOG_ROOT` = `data/micro-drama-logs`).

## Chuyển bộ Seedance sang Google Flow Omni ≤15s (17/12/2026)

Tab ③, thẻ **🎬 Chuyển sang Google Flow Omni**: đưa vào một thư mục có 2 file Excel của Seedance (`*-video-prompts.xlsx` sheet `seedance` + `*-reference-prompts.xlsx`) — bộ nhánh Seedance vừa giao hoặc một IDEA tải về — app viết lại từng clip 17–45s thành các prompt **≤15s** cho Flow (omi-1.2). Nguồn cũng có thể là **thư mục kết quả Omni** (6 file): mỗi segment thành đúng 1 prompt cùng thời lượng, viết lại theo khuôn ngắn này, ảnh tham chiếu đã duyệt được chép kèm (không phải tạo lại), xuất **cùng định dạng 2 file** (Studio_tool mở thẳng, chọn VEO → omi-1.2) + `PROMPTS.txt` để đọc.

- Luật (rút từ render thật, `docs/test-render-2026-12-17/GHI-CHU.md`): mỗi prompt 4/6/8/10/15s, 1–5 cú, mỗi cú ≥1,5s, khung giữ cuối 1–5s; khối **FIXED STAGING** ghi ánh sáng + ai ở đâu + phía khung (LEFT/RIGHT); cận / qua vai luôn ghi nửa khung và hướng nhìn; trong xe một hướng máy; hồi tưởng khác bối cảnh tách prompt riêng, dùng ảnh đúng trang phục (ID@biến thể); bỏ chữ chồng hình (liệt kê ở sheet “Ghi chú” để thêm khi dựng); giữ nguyên thoại.
- Mỗi clip 1 lượt Claude (bước **flow** trong Cài đặt), code kiểm (`FlowSpec`), sai thì gửi lại Claude sửa tối đa 2 lượt, vẫn sai thì dừng và báo clip nào. Kết quả từng clip lưu ở `<kết quả>/.flow-convert/` — chạy lại chỉ gọi Claude cho clip chưa có / đã đổi. Có phanh chi phí như các bước khác.
- **Chạy thử N clip đầu** (mặc định 3) để render kiểm trước, rồi đặt 0 để chuyển cả phim. Thư mục kết quả phải nằm ngoài thư mục nguồn (không ghi đè bộ gốc).

**Tự động sau Omni (17/12/2026):** ô “Tự viết lại prompt khuôn ngắn (khóa trái/phải) khi xong” ở tab ③ (mặc định bật): Omni / Seedance giao xong thì app tự chạy bước chuyển này vào `<thư mục giao> - FLOW` — mở thư mục đó trong Studio_tool. Bước viết plan của Omni cũng nhận thêm luật trái/phải đã kiểm bằng render (bộ “Giữ bối cảnh, vị trí đồ vật và hướng nhìn”: cận ghi nửa khung + hướng nhìn, mỗi cảnh một phía máy, trong xe một hướng máy, qua vai ghi mép, cut mở ghi chỗ cửa). Bản rules.json chưa sửa tay được nâng cấp tự động.

## Chưa làm / cần biết

- Chưa chạy trọn một phim thật từ IDEA tới 6 file trong app mới. Đã chạy thật vòng Omni (SPEAKERS → INPUT → SPECS rồi bấm Dừng) và các API không tốn token. Luồng Writer giữ nguyên logic của app cũ (chỉ sửa phần nạp nghiên cứu và phần xử lý tạm dừng).
- Chưa đóng gói thành `.exe` (jpackage) như app cũ. Hiện chạy bằng `start.bat`.
- Dự án của app cũ chưa được chuyển sang. Có thể chép `data/projects/<id>` của app cũ sang; các trường cũ sẽ bị bỏ qua.

## Gửi app cho đồng nghiệp

Chạy `build.bat` rồi `build-package.bat` → **đúng 1 file** `dist\PAM-Studio-Setup.exe` (~150 MB): app + Java 17 cắt gọn + Node + Python + 2 engine (không kèm phim đã chạy) + hướng dẫn PDF. Cài cho riêng người dùng (không cần admin) vào `%LOCALAPPDATA%\Programs\PAM-Studio`, tạo lối tắt Desktop + Start menu (có mục Hướng dẫn sử dụng (PDF)), lần đầu tự mời cài/đăng nhập Claude Code; gỡ trong Settings → Apps (hỏi có xóa dữ liệu dự án không).

**Gửi cho người dùng:** chỉ file `PAM-Studio-Setup.exe` đó. Máy đóng gói không có Inno Setup 6 thì file duy nhất là `dist\PAM-Studio.zip` (giải nén, chạy `Dang-nhap-Claude.bat` một lần rồi mở `PAM Studio.bat`). Thư mục dựng `dist\PAM-Studio\` tự xóa sau khi đóng gói (23/12/2026).

**Hướng dẫn PDF** (`docs/HuongDan-PAMStudio.pdf`, nguồn `docs/huong-dan/`): giao diện đổi thì chụp lại ảnh bằng `docs/huong-dan/shots.js` (chạy với một bản app riêng ở cổng 18096, `studio.home` tạm — không chụp bản đang dùng), sửa `guide.html`, rồi `node docs/huong-dan/pdf.js <playwright-core> docs/huong-dan/guide.html docs/HuongDan-PAMStudio.pdf`.
