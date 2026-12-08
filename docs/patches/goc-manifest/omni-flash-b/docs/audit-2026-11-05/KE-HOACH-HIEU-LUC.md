# Kế hoạch có hiệu lực: triển khai sau audit (bắt đầu 2026-11-05)

Đây là **bản duy nhất còn hiệu lực**. Các file sau chỉ còn giá trị lịch sử:
- `TONG-HOP-audit-va-ke-hoach.md`, mục 6–7;
- `KE-HOACH-DIEU-CHINH.md`.

Phát hiện audit trong hai file đó vẫn đúng. Khi có chỗ khác, yêu cầu triển khai của chủ dự án (05/11) thắng.

Chi tiết repo Storyboard: `D:\Omni Flash Storyboard\docs\audit-2026-11-05\TRIEN-KHAI-SB.md`.

## Nguyên tắc đang áp dụng

- Giữ luồng sản xuất hiện hành:
  - ý đồ đạo diễn nằm ở bước **STAGING** đã có;
  - trạng thái sử dụng của địa điểm nằm ở bước **SPECS** đã có;
  - không thêm stage hay vòng duyệt.
- Mỗi thay đổi có một **file ghim** trong `source/`.
  - Phim không ghim build ra **đúng từng byte** như trước. Kiểm bằng `node production-template/tools/compare-engine-ref.mjs <ref> production-<phim> …`.
  - Byte giữ nguyên **không** chứng minh phim mới tốt hơn.
- Dữ liệu có thêm, gate có thêm hay PASS **không** phải bằng chứng chất lượng hình. Quyết định cuối là render của chủ dự án.
- Không quota góc máy, chuyển động, vật tiền cảnh hay ánh sáng.
- Không chạy lại full production. Không viết lại plan đã giao, trừ cảnh thí điểm.

## Mốc quay lại

- **V4:** nhánh `trien-khai-audit-2026-11-05`. `a894e97` là mốc trạng thái trên đĩa (gồm thay đổi chưa commit và file chưa theo dõi lúc audit). `main` vẫn ở `d778134`.
- **Storyboard:** nhánh `trien-khai-audit-2026-11-05`. `94b68ca` là mốc các thư mục phim chưa theo dõi. Ảnh `.jpg/.png` trong `output-storyboard/` để ngoài git, không bị đụng.

## V4: trạng thái từng việc

| Việc | Trạng thái | Ghim (mẫu) | Commit |
| --- | --- | --- | --- |
| Cổng nhạc `no-music-in-clip` (phân biệt hình với âm, nhẫn "band", rubber band, câu phủ định) | xong; Wedding EP06-S1 sửa chữ âm thanh | `music-gate.json` (bật) | 969dc25, 5f880a5 (nạp ghim), 5fea71e |
| Giữ mọi cue nhạc, sheet "Cue nhạc" thứ hai trong `voice-overlay.xlsx` | xong | `music-cues.json` (bật) | 7a4f2fc |
| Một mô tả mở đầu; hình giữ = `endHold.state`; gate `end-hold-match` | xong | `direction.json` (bật) | 8613bc1 |
| Khối `design` cấp cảnh; dữ liệu không gian (LOCATION_LAYOUT, mốc, ánh sáng ảnh so với giờ cảnh) tới tác giả | xong | `direction.json` | 8613bc1 |
| Bỏ neo "Fixed is the default", "slow push in", "faces large enough to read", "tight cuts for the speaker" | xong (rule + brief); 6 brief-film.md cũ không sửa | `direction.json` (phần prompt) | 8613bc1 |
| Địa điểm: ba lớp cấu trúc, đồ ổn định, trạng thái sử dụng | xong; thí điểm một địa điểm (bếp Juniper Hall) | `location-use.json` (bật) | 83d2f82, f9e15e8 |
| Danh sách cảnh lệch ánh sáng ảnh LOC | xong (công cụ + 3 phim) | — | 662d225 |
| Tách cut cho câu ngắn / đối đáp nhanh | **chính thức (2026-11-06)** | `cut-split.json` (mẫu ghim `"scenes": "all"`) | 44bd9ff |
| Thời lượng: ba phương án (gói lại, thêm nhịp có chức năng, kết ổn định có hướng dẫn cắt) | **chỉ bộ thử**, không đổi pipeline | — | bộ thử |
| Ghim của KB: door-rule, position-facing, background-cast, body-states | phân loại xong, **không bật** cho mẫu (xem dưới) | — | — |
| Chữ trên đạo cụ (MASON) | chưa làm: ngoài phạm vi đợt này | — | — |

## Rule đã giữ, thay, bỏ (V4)

**Giữ:**
- Luật "người nói phải trong khung lúc câu bắt đầu".
- Mỗi câu thoại chỉ có một nơi xuất. Voice-overlay có tag.
- Frame-cast, view-geometry, giới hạn 7 ảnh.
- Khóa vị trí. `endState` vẫn là dữ liệu nối cảnh.
- Câu thể loại "Fast-paced Western micro-drama".
- Câu cấm nhạc. Không thêm câu cấm mới.
- Không người trong ảnh LOC. Không sự kiện tạm thời trong ảnh LOC. Bốn panel theo trục.

**Thay** (khi ghim):
- "Held composition" lấy từ `endHold.state`, không lấy `endState`.
- Mệnh đề `blocking` về người mà `startState` đã đặt bị bỏ khỏi prompt.
- "slow push in" → "push in".
- Lean CAMERA: "at the size each shot states; a face that carries the moment stays readable".
- Prompt LOC: "an empty space" → "not empty of its use". Thêm STABLE DRESSING và STATE OF USE. Vùng tương tác giữ sàn trống thay vì "clear and unobstructed".

**Bỏ:**
- "Fixed is the default" (`performance.md`).
- "tight cuts for the speaker" trong hướng dẫn BRIEF.
- "shown empty"/"unset" trong spec địa điểm: check-specs từ chối khi ghim.

**Chính thức từ 2026-11-06:** `cut-split.json` (mẫu ghim mọi cảnh). `minSplitSeconds` 1,2 giây là giá trị khởi đầu, chưa kiểm bằng render.

## Ghim KB: phân loại (không bật cho mẫu)

| Ghim | Phần chung | Phần riêng KB | Quyết định đợt này |
| --- | --- | --- | --- |
| door-rule | câu DOORS, thứ tự mở → qua → đóng, ranh giới segment | danh sách người hành động `AGENT` (butler, guard…) gây báo sai "door opens by itself" với nurse/chef; "doorway" kéo theo câu DOORS dù không có cánh cửa | giữ KB-only. Muốn bật chung thì trước hết sửa `AGENT` thành "mọi chủ ngữ trước động từ", rồi chạy `--check` trên selftest và Dishwasher |
| position-facing | các kiểm tra tốt: `at` không là phía khung; wide shot đặt đủ người; đổi chỗ phải có hành động | cần trường `positions` mới trong mọi plan và bảng `names` cho từng phim; tạo **mô tả mở đầu thứ ba** song song với blocking và Opening state, không gate nào giữ chúng khớp | giữ KB-only. Nếu dùng, chuyển các kiểm tra sang startState/endState/staging, không thêm trường |
| background-cast | engine, loader, câu BACKGROUND | toàn bộ dữ liệu (khách tiệc, bảo vệ…); gate ép cả shot medium phải nhắc người phụ | không cần ghim (tự bật khi phim có dữ liệu). Là bước tùy chọn của lead cho cảnh đông người |
| body-states | engine, câu BODY CONTINUITY | dữ liệu vết thương của KB | như trên: bước tùy chọn khi kịch bản có vết thương |

## Bằng chứng đã có (chỉ ở mức file)

- **Phim không ghim** ra đúng từng byte: Wedding 257, Dishwasher 298, Heard Chef 267, ruined 32, KB 348, Dons 597 segment.
- **Bật `direction.json` trên dữ liệu đã giao:**
  - prompt ngắn đi 4–6%;
  - `end-hold-match` bắt Wedding 3, Dishwasher 39, Heard Chef 1 segment mà hình giữ trái cut cuối hoặc trái `endState`, ví dụ Dishwasher E01-03: hình giữ có Dane nhưng cut cuối không có Dane;
  - phát hiện 2 + 8 + 1 ca blocking quay người khác bản khóa.
- **Thí điểm Wedding EP04-S3:** bảng quyết định → trường plan → câu trong prompt ở `test/bo-thu-2026-11-05/v4-wedding/DOI-CHIEU-EP04-S3.md`.
- **Test:**
  - smoke 538, declared 15, v2 74, v3 32, v4 33, depiction 11, voice-tags 32, summaries 14, view-geometry 20, input-reader 82, intake 43, direction 37, cut-split 13, music-gate 93;
  - `--selftest` PASSED với mẫu ghim mới.

## Bộ thử

Xem `test/bo-thu-2026-11-05/HUONG-DAN-THU.md`.

## Quyết định đã chốt

- **2026-11-05, chủ dự án:** giữ sheet thứ hai "Cue nhạc" trong `voice-overlay.xlsx` (cả V4 và Storyboard). Bộ giao vẫn đúng 6 file; sheet đầu (thoại + tag ElevenLabs) không đổi cột hay thứ tự dòng. Mốc giây trong sheet là ước lượng, người dựng đối chiếu clip thật.

## Quyết định còn chờ chủ dự án

Xem mục cuối của `HUONG-DAN-THU.md` và báo cáo phiên.
