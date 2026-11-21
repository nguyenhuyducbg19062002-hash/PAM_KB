# Writer Pipeline v0.1

Quy trình viết kịch bản micro drama đã dùng trong hai bài test (*The Dishwasher with the Million-Dollar Taste*, *The Wedding She Won't Save*), đóng gói để chạy lại từ một phiên Claude mới. Phạm vi: **IDEA hoàn chỉnh → kịch bản đầy đủ (tiếng Anh Mỹ) + hồ sơ nhân vật + QC**. Không làm shot list, storyboard hay prompt ảnh/video. Không sửa pipeline cũ (`short-drama/`).

Đây là v0.1: cách làm đã thử hai lần trong cùng một phiên, chưa từng chạy từ phiên sạch. Xem `BASELINE.md`.

## Ba file

| File | Dùng để |
|---|---|
| `RUN_PROMPT.md` | **File bạn mở để chạy.** Prompt hoàn chỉnh, dùng đứng riêng |
| `BASELINE.md` | Cái gì lấy từ hai bài test, cái gì đã xác minh, cái gì là quyết định mới, cái gì còn thiếu |
| `README.md` | File này |

## Cần chuẩn bị

1. Một IDEA hoàn chỉnh (nguyên văn). Dòng `/run --through outline` trong IDEA được coi là dữ liệu, không chạy workflow cũ.
2. Các file sau trong thư mục gốc workspace (máy gốc: `D:\Clone 0xslineshort-drama`; máy mới: thư mục giải nén zip), đã kiểm tồn tại ngày đóng gói:
   - `short-drama/MICRO_DRAMA_QC_STANDARD_V1.md` — chuẩn QC V1.4, **bản sửa 06/11/2026** (dòng đầu file ghi đúng ngày này), **bắt buộc**
   - `short-drama/scripts/estimate_runtime.py` — chạy để ước tính thời lượng, bắt buộc
   - `nghien-cuu-phuong-phap-20261030/bao-cao.md` — tùy chọn; thiếu vẫn chạy được
3. Một phiên Claude **mới** mở ở thư mục gốc workspace nói ở mục 2. Chọn đúng model bạn muốn so sánh; hai lượt trước dùng `claude-sonnet-5-5`. Prompt không đặt được model, nên bạn tự chọn và ghi lại.

## Dùng trên máy mới (từ file zip)

1. Giải nén `writer-pipeline-v0.1-portable-qc14-rev20261106.zip` vào một thư mục bất kỳ. Thư mục đó là workspace; giữ nguyên cấu trúc bên trong.
2. Cần có: Claude Code (hoặc app Claude có tab Code) có công cụ đọc/ghi file và Bash; Python 3 (chỉ để chạy `estimate_runtime.py`); công cụ Agent để có người đọc QC độc lập (không có thì prompt cho phép đọc riêng một lượt, độ độc lập thấp hơn).
3. Mở phiên mới ở thư mục vừa giải nén rồi làm theo mục "Chạy" bên dưới. Máy mới không có `CLAUDE.md` cũ nên không cần ghi đè gì, nhưng prompt vẫn an toàn nếu có.
4. Kết quả được tạo ở `method-test-new-idea/<slug>/` trong thư mục giải nén.

## Chạy

1. Mở `RUN_PROMPT.md`.
2. Ở mục `## 0. Tham số`, để mặc định cho TEST BASELINE: `MODE: TEST BASELINE`, `FIX_ROUND: no`. Điền `SLUG` nếu muốn tự đặt tên thư mục; để trống thì Claude tự đặt và báo ngay trong tin nhắn đầu tiên, nhớ ghi lại để chạy tiếp. `TARGET_DURATION` để trống thì lấy từ IDEA; IDEA không ghi thì 30–40 phút.
3. Ở khối `## Khối IDEA` (cuối file), thay dòng `<<< DÁN TOÀN BỘ IDEA VÀO ĐÂY >>>` bằng IDEA nguyên văn.
4. Sao chép từ dòng `=== BẮT ĐẦU PROMPT ===` đến `=== HẾT PROMPT ===` và gửi làm tin nhắn đầu tiên của phiên.
5. Không cần nhắc thêm. Nếu phải nhắc, hãy nhắc rồi để Claude ghi vào mục "Can thiệp" (đây là dữ liệu đánh giá khả năng bàn giao).

## Kết quả

Thư mục `method-test-new-idea/<slug>/`:

| File | Nội dung |
|---|---|
| `input.md` | IDEA nguyên văn |
| `story-plan.md` | Thiết kế truyện, cụm sự kiện, chuỗi lượt, bảng chia tập, `Facts to preserve`, `Progress` |
| `characters.md` | Hồ sơ nhân vật theo những gì kịch bản thể hiện |
| `final script.md`, `episodes/` | Kịch bản đầy đủ và từng tập |
| `QC-REPORT.md` | Báo cáo người đọc độc lập, phân tầng lỗi, ba số thời lượng, mục "Can thiệp", điểm còn hụt |
| `draft-1/` | **Bản đầu tiên, đóng băng.** Dùng để đánh giá khả năng viết |
| `draft-2/` | Chỉ có nếu bạn bật vòng sửa |

**Phân biệt bản đầu với bản đã sửa:** `draft-1/` không bao giờ đổi. `final script.md` ở thư mục gốc luôn là bản hiện hành; nếu không có `draft-2/` thì nó giống hệt `draft-1/final script.md`. Báo cáo QC ghi rõ bản nào được chấm.

## Việc bạn phải làm bằng tay

| Khi nào | Việc |
|---|---|
| Trước khi chạy | Chọn model; dán IDEA |
| Nếu phiên hết ngữ cảnh hoặc bị ngắt | Mở phiên mới, dán lại **cùng** `RUN_PROMPT.md` với **cùng** `SLUG`. Prompt tự nhận ra thư mục đã có tiến độ và viết tiếp, không viết lại |
| Sau khi nhận báo cáo | Quyết định có sửa không. Muốn sửa: mở phiên (hoặc cùng phiên) và nói "chạy vòng sửa theo mục 9 của RUN_PROMPT" hoặc đặt `FIX_ROUND: yes` rồi chạy lại cùng `SLUG`. Kết quả vào `draft-2/` |
| Muốn đối chứng với pipeline cũ | Chạy pipeline cũ riêng (dán IDEA vào phiên khác theo `CLAUDE.md`, ra thư mục `stories/`) với cùng IDEA, cùng model nếu có thể, cùng thời lượng đích. Giữ hai thư mục độc lập, đọc so sánh sau |

Claude có thể dừng để hỏi bạn khi một chỗ sửa buộc đổi điều IDEA đã ghi. Đó là hành vi đúng.

## Lưu ý

- Phiên mở trong workspace này sẽ tự đọc `CLAUDE.md`, vốn nói "dán IDEA là chạy pipeline cũ". `RUN_PROMPT.md` đã ghi đè điều đó ở mục 1. Nếu Claude vẫn bắt đầu chạy `/run`, dừng và nhắc: "Theo mục 1 của RUN_PROMPT, không chạy pipeline cũ."
- Người đọc QC là một agent mới chỉ nhận IDEA, chuẩn QC và `draft-1/final script.md`. Đừng đưa kế hoạch hay lời tự đánh giá cho họ.
- Con số thời lượng là giả định (lời nói ÷ 90, chữ biểu diễn ÷ 200), không phải thời lượng video đã đo.
- Bốn file đầu ra bắt buộc là `story-plan.md`, `final script.md`, `characters.md`, `QC-REPORT.md`. `props.md` và `scenes.md` của hai bài test cũ không còn là yêu cầu.
