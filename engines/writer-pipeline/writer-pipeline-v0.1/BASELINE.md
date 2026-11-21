# BASELINE — những gì lấy từ hai bài test

Nhãn: **[XM]** xác minh từ tài liệu hoặc transcript · **[SR]** suy ra từ đầu ra · **[TL]** không còn đủ dữ liệu · **[V0.1]** quyết định đóng gói mới, chưa thử.

**Lưu ý phiên bản (04/11/2026):** hai bài test dưới đây được chấm theo QC V1.3; từ ngày này chuẩn đi kèm gói là V1.4 (thang 100 điểm, trọng số và bốn điều kiện chặn §8 giữ nguyên). Các dòng nhắc V1.3 bên dưới là sự kiện lịch sử, không sửa.

Hai bài test: *The Dishwasher with the Million-Dollar Taste* (30/10/2026) và *The Wedding She Won't Save* (04/11/2026). Đóng gói ngày 04/11/2026.

## 1. Nguồn đã dùng

| Nguồn | Trạng thái |
|---|---|
| Transcript phiên `2243e334-27d5-4154-b7a9-05e09619df9c` (`C:\Users\Grrr\.claude\projects\D--Clone-0xslineshort-drama\…jsonl`): chứa **cả hai** bài test, mọi lệnh Write/Edit/Agent | [XM] đọc và đếm |
| Prompt giao việc test 1 (tin nhắn đầu, 11.293 ký tự, 5 giai đoạn) | [XM] |
| Tin nhắn giao việc test 2: chỉ có "sử dụng pipeline mới này để viết thêm 1 kịch bản…" + IDEA | [XM] |
| IDEA test 1: `D:\Omni Flash V4\input-heard-chef\IDEA mới.txt` (22.731 byte); IDEA test 2: `…\wedding-she-wont-save\input.md` | [XM] tồn tại |
| Báo cáo nghiên cứu `nghien-cuu-phuong-phap-20261030/bao-cao.md` | [XM] tồn tại; nội dung đã tóm trong `RUN_PROMPT.md`. Transcript ba phim mẫu không đọc lại |
| `story-plan.md`, `characters.md`, `props.md`, `episodes/`, `final script.md`, `QC-REPORT.md` của hai bài test | [XM] đọc |
| Bản chụp trước QC: test 1 `…\scratchpad\script-snapshot-v1.md` (58.124 byte, thư mục tạm); test 2 `…\scratchpad\wedding-v1\` và `wedding-she-wont-save\backup-pre-fix\` | [XM] còn; thư mục tạm có thể mất |
| Chuẩn QC V1.3: `short-drama/MICRO_DRAMA_QC_STANDARD_V1.md`; bản ở gốc `MICRO_DRAMA_QC_V1_3_CLEAN.md` trùng byte (47.332) | [XM] `diff` rỗng |
| Năm tài liệu `method-test-heard-chef-20261030/` | không đọc lại trong lượt này |

## 2. Hai bản được tạo ra như thế nào

**Chung [XM]:** cả hai chạy trong **cùng một phiên** (có một lần nén ngữ cảnh ở giữa), cùng model `claude-sonnet-5-5` (mọi tin nhắn assistant có ghi model trong transcript; model của subagent không kiểm được, [TL]). Thứ tự file: kế hoạch và nhân vật được ghi **trước** các tập (test 1: 13:03 vs 13:04–13:17; test 2: 16:04–16:06 vs các tập sau đó). Không có tin nhắn can thiệp của chủ dự án giữa chừng ở cả hai bài (transcript chỉ có tin giao việc, một câu hỏi "kịch bản viết để ở đâu", và tin giao việc đóng gói này).

| | Test 1 (Dishwasher) | Test 2 (Wedding) |
|---|---|---|
| Quy trình đến từ | Prompt chủ dự án: 5 giai đoạn (hiểu IDEA → cụm sự kiện trước, tập sau → viết trọn → QC độc lập thực tế, một vòng sửa → thời lượng) | Không có prompt quy trình. Tôi lặp lại phương pháp từ ngữ cảnh phiên, có thêm bài học từ test 1 |
| Thiết kế trước khi viết | `story-plan.md` (cụm A–H, thang chiến thuật, chuỗi 15 và 14 lượt cho 2 cụm sâu), `characters.md` | Như trên, thêm bảng nợ xuyên phim, chuỗi lượt cho 4 cụm sâu, kiểm lặp, mục "bài học mang sang" |
| Viết tập | 18 tập, ~9.700 từ | 18 tập, ~8.800 từ |
| Sửa **trước** QC | 5 tập viết lại (cắt thời lượng, bản đầu đo ~40,2 phút) + 10 lệnh Edit | 2 tập viết lại + 7 lệnh Edit (thêm lá thư bàn giao, mở rộng 4 tập, Blair chia trách nhiệm) |
| QC | 1 agent mới đọc bản chụp: ~77/100, "Sửa cục bộ", không chặn §8 | 1 agent mới: ~77/100, "Sửa cục bộ", không chặn §8 (agent khác, không so điểm được) |
| Vòng sửa | 33 lệnh Edit, 15 mục lỗi | 16 lệnh Edit, 13 mục lỗi; cùng agent kiểm lại có giới hạn, không còn lỗi Bắt buộc |
| `props.md` | viết **sau** khi viết tập | viết **sau** khi viết tập |

(Số lệnh đếm theo mã tool call, đã khử trùng lặp. Đây là số lần chạm, không phải số chỗ sửa.)

**Hệ quả quan trọng [XM]:** bản được đưa cho người đọc độc lập ở cả hai bài **không phải bản đầu tiên**: nó đã qua tự sửa. Bản đầu tiên đúng nghĩa không còn dưới dạng file (chỉ còn trong các lệnh Write của transcript). Điểm ~77 vì vậy đo bản "đã tự cứu một lần", không phải mẫu thô của khả năng viết.

## 3. Hai cụm được đối chiếu với cảnh thực tế

### 3.1 Pier Night (Dishwasher, tập 6–9)
Chuỗi 15 lượt trong `story-plan.md §4` (viết trước các tập) khớp gần 1–1 với cảnh [XM, đối chiếu từng lượt]:

| Lượt trong kế hoạch | Cảnh thực tế |
|---|---|
| Graham đặt quầy cạnh bãi rác | Tập 6 c1 — chỉ qua câu của Harper, không có cảnh Graham làm; **lệch** |
| Cass livestream, Dane đặt cược rửa bát | Tập 6 c2 |
| Graham nâng cược 50.000 USD, đóng cửa quán nếu thua | Tập 6 c3 |
| Harper–Miles cãi: "You bet my father's restaurant" | Tập 7 c1 |
| Miles chờ khách nạp bơ và truffle | Tập 7 c2 |
| 8:15 khói bắp cải, Hale phán | Tập 7 c3 |
| Dane đổi vũ khí: rượu miễn phí; rồi Cass "bắp cải bãi rác" | Tập 8 c1–c2 (Miles bắt Cass ngửi, Cass đổi phe trên sóng) |
| Miles đọc quá nhiều lô, vị giác tê; Harper cứu bằng mũi | Tập 8 c3 |
| Evelyn đếm token 1.184–612; Dane chối; Graham "Pay up" | Tập 9 c1–c2 |
| Séc 50.000, "A bake sale. Enjoy it." | Tập 9 c2 |
| Dane rửa bát, Brielle đứng nhìn | Tập 9 c3 |
| Graham nhắn "Pull Moretti's account" | **Đổi ở vòng sửa** thành "Who supplies that kitchen? … Remember the name"; `story-plan.md` không được cập nhật nên giờ lệch cảnh |

Thứ **chỉ xuất hiện lúc viết cảnh** [SR, vắng trong kế hoạch]: câu cược của Miles "Smell it. If it smells like trash, I'll walk off this pier"; Evelyn làm chứng "I watched Rosa all night… She dropped nothing"; "You're fired by me"; các câu cụ thể của Dane, Rosa, Cass.
Thứ **QC bắt được sau** [XM, QC-REPORT]: 400 khách × 3 token = 1.200 < 1.796 token đếm được (đổi thành 5 token mỗi khách); thứ tự nhân quả vụ Gus; doanh thu 11.420 USD/ngày cho 38 ghế.

### 3.2 Showcase (Wedding, tập 11–12)
Chuỗi 15 lượt trong kế hoạch (cụm E) khớp gần 1–1 với hai tập [XM]: lời tuyên bố "every Juniper bride is protected" → Dahlia đặt tờ kịch bản xuống → "Where is Tessa Rowan?" / "No longer with us" → bài đăng "bỏ 11 cô dâu" → "Name one bride" → "I called all eleven" → Blair ra hiệu cắt mic → Eli chiếu 340/1.126 khung hình → Blair "good at moving chairs" → Nora nhặt hoa → Vivian hỏi "would she pick up?" → Tessa đến cửa → Mason gạch tên Nora, Eli.

Thứ **chỉ xuất hiện sau thiết kế**:
- Lá thư của Jenna, cú ngắt của Kyle và "I've been yelled at by experts" — thêm khi tự sửa trước QC, kèm lá thư bàn giao 11 cô dâu gieo ở tập 4. Kế hoạch có "I called all eleven" nhưng chưa có bằng chứng làm nó đáng tin. [XM]
- Câu của Nora "I said I'd deliver the flowers…" và "I took none of them" của Tessa — thêm ở vòng sửa sau QC. [XM]
- Tập 12 kết bằng Mason không tìm được phím tắt màn hình — có trong bản viết đầu, không có trong kế hoạch. [SR]

### 3.3 Điều hai cụm cho thấy [SR]
Chuỗi lượt viết ở mức "ai làm gì, thế đổi ra sao" được giữ gần nguyên trong cảnh; phần cụ thể của lời thoại, chi tiết và các câu chốt đến lúc viết. Chỗ chuỗi lượt chưa đủ là **bằng chứng nằm ngoài cụm**: một lời tố trong cụm chỉ đứng được nếu một tập trước đã gieo vật chứng (lá thư tập 4). Kế hoạch ở cả hai bài là bản thiết kế trước khi viết, không được cập nhật sau khi sửa.

## 4. Quyết định theo tầng

| Tầng | Ở test 1 và 2 | Nhãn |
|---|---|---|
| Thiết kế truyện (trước tập) | Chọn cụm trước, tập sau; bảng cụm và nối nhân quả; thang chiến thuật phản diện; kiểm lặp khuôn thắng; chuỗi lượt cho cụm sâu; (test 2) bảng nợ gieo→trả | [XM] file có trước tập |
| Lúc viết cảnh | Lời thoại, vật chứng cụ thể, nhân vật phụ nhỏ (Jess, Pastor Hutchins, Rosa), chi tiết hài, câu chốt tập | [SR] |
| Tự sửa trước QC | Cắt thời lượng (test 1); thêm vật chứng, mở rộng tập mỏng, Blair chia trách nhiệm (test 2) | [XM] đếm lệnh |
| Người đọc độc lập | Chấm theo QC V1.3 trên bản chụp; do tôi quyết định dùng agent mới, không đưa kế hoạch (prompt test 1 chỉ ghi "QC độc lập"; test 2 không nhắc) | [XM] |
| Vòng sửa | Một vòng, sửa theo tầng, kiểm lại; test 2 có kiểm lại có giới hạn bằng SendMessage | [XM] |
| Chủ dự án | Viết prompt (test 1), chọn IDEA, chọn "pipeline mới" (test 2). **Không can thiệp giữa chừng ở cả hai bài.** | [XM] |

## 5. Số đo (kèm giới hạn)

| | Dishwasher | Wedding |
|---|---:|---:|
| Thời lượng: chữ biểu diễn/200 · lời nói/90 · tổng max từng tập | 39,2 · 37,4 · 43,4 | 34,7 · 29,7 · 36,7 |
| Điểm QC độc lập (bản đã tự sửa, trước vòng sửa) | ~77 | ~77 |
| Kết luận phân loại | Sửa cục bộ | Sửa cục bộ |
| Thay đổi bản chụp → bản cuối (dòng khác nhau / tổng dòng) | ~132 / 1.645 | ~91 / 1.501 |

Thời lượng là công thức (lời nói ÷ 90, chữ biểu diễn ÷ 200) chưa đo trên video; hai điểm 77 do hai agent khác nhau chấm, không dùng làm so sánh hiệu quả.

## 6. Mẫu lặp lại ở cả hai báo cáo QC (giả thuyết, chưa phải luật)

| Hiện tượng | Dishwasher | Wedding |
|---|---|---|
| Mâu thuẫn số/ngày/ai biết gì ở tầng cảnh | token 1.200 < 1.796; 11.420 USD/ngày; "Fourth-year stage" và 45 vs 40 ngày | "I took none with me" vs khách riêng; thư gửi 25/4 vs 14/4 |
| Người phụ gây hại hoặc tiếp tay không bị trả trên màn hình | ba nhà đầu tư Table 4 biến mất; lương cuối Miles; Graham–Gus | Kyle; Blair chiếm ý tưởng |
| Nhân vật chính thụ động hoặc vắng đúng đoạn cao trào | Miles đứng yên ở tập 16 | Tessa vắng tập 13–17 |
| Đoạn giữa phim kể qua điện thoại, bài báo | tập 10–13 | tập 7–10 trũng, sự nghiệp riêng nảy nở ngoài màn hình |
| Cụm sâu nông hơn phim mẫu | ~9–10 phút, 14–15 lượt | ~4–6 phút, 15–17 lượt |

`RUN_PROMPT.md §8.2` dùng bốn hiện tượng đầu như câu hỏi cho tác giả. Không dùng như quy tắc.

## 7. Không tái tạo được / thiếu dữ liệu

| Thiếu | Ảnh hưởng đến việc chạy lại |
|---|---|
| Bản đầu tiên thật của cả hai (đã bị ghi đè; chỉ còn trong lệnh Write của transcript) | Không biết mức "thô" của pipeline. v0.1 đóng băng `draft-1/` ngay sau khi viết để sửa điều này |
| Chưa từng chạy từ phiên sạch | Không biết file bàn giao có đủ. Chính đó là mục đích của TEST BASELINE |
| Test 2 chạy khi ngữ cảnh đã có bài học test 1 | Điểm tương đương không phải do quy trình thuần |
| Model của subagent; thời gian chạy | Không so thời gian được |
| Video, người xem thật, đọc mù A/B, nghe thoại thành tiếng | "Đáng xem" vẫn chưa được chứng minh ở cả hai |
| Đối chứng pipeline cũ cho hai IDEA này | Chưa có số để nói tốt hơn hay kém hơn |
| Transcript ba phim mẫu | Phần nghiên cứu dựa vào báo cáo tóm; không kiểm lại ở đây |
| Lượt can thiệp ngoài phiên này | Chỉ biết trong transcript này |

## 8. Quyết định đóng gói mới của v0.1 [V0.1]

1. `RUN_PROMPT.md` tự chứa phương pháp; báo cáo nghiên cứu chỉ là nguồn tùy chọn. Lý do: bài test 2 chỉ chạy được vì phương pháp nằm trong ngữ cảnh phiên.
2. Mở đầu prompt tắt luật "dán IDEA là chạy pipeline cũ" của `CLAUDE.md`. Lý do: phiên sạch trong workspace này sẽ đọc `CLAUDE.md` tự động.
3. `draft-1/` đóng băng ngay khi viết xong, không tự sửa trước QC; chỉ cập nhật dòng `Est. Runtime`. Lý do: mục 2, hệ quả quan trọng.
4. `FIX_ROUND = no` mặc định; vòng sửa là một lượt riêng lưu `draft-2/`. Lý do: đo được lượng công phải cứu.
5. Có `## Facts to preserve` và `## Progress` trong `story-plan.md` ngay từ khi thiết kế. Lý do: cả hai bài `props.md` được viết sau, nên không ngăn được mâu thuẫn dữ kiện; và để phiên bị ngắt chạy tiếp được.
6. `characters.md` hoàn thiện sau khi viết xong từ những gì kịch bản thể hiện. Lý do: yêu cầu khâu sản xuất; bản test chỉ có thiết kế trước.
7. Bỏ `props.md` và `scenes.md` khỏi đầu ra bắt buộc (chức năng chính chuyển vào `Facts to preserve`).
8. Mục "Can thiệp" trong `QC-REPORT.md` để đo khả năng bàn giao. Không có dữ liệu cũ để so.
9. Bốn hiện tượng ở mục 6 chỉ làm câu hỏi cho tác giả sau khi người đọc xong, không đưa cho người đọc, để không neo người đọc.
