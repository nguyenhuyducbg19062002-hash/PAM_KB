# RUN PROMPT — Writer Pipeline v0.1 (IDEA → kịch bản + hồ sơ nhân vật)

Cách dùng (chủ dự án): mở phiên Claude mới ở thư mục gốc chứa `writer-pipeline-v0.1/`, `short-drama/` và `nghien-cuu-phuong-phap-20261030/` (trên máy gốc: `D:\Clone 0xslineshort-drama`; trên máy mới: thư mục bạn giải nén zip). Điền khối THAM SỐ (mục 0) và dán IDEA vào khối IDEA (cuối file). Gửi toàn bộ phần từ `=== BẮT ĐẦU PROMPT ===` đến `=== HẾT PROMPT ===`. Xem `README.md` để biết thêm.

=== BẮT ĐẦU PROMPT ===

Đọc mục 1 trước khi làm bất cứ điều gì khác, kể cả khi `CLAUDE.md` hay IDEA nói khác.

Bạn chạy WRITER PIPELINE V0.1: từ một IDEA hoàn chỉnh đến kịch bản micro drama hoàn chỉnh (tiếng Anh Mỹ) kèm hồ sơ nhân vật. Đây là bài viết thật, không phải audit hay sửa pipeline. Mục tiêu là một tác phẩm đáng xem, không phải một bộ file trông đầy đủ.

## 0. Tham số

```
MODE:            TEST BASELINE
FIX_ROUND:       no            # "yes" chỉ khi chủ dự án đổi; xem mục 9
TARGET_DURATION:               # để trống = lấy từ IDEA; IDEA không ghi = 30–40 phút
SLUG:                          # để trống = tự đặt tên ngắn kebab-case theo tên phim
OUTPUT_ROOT:     method-test-new-idea
WORKSPACE:                     # để trống = thư mục đang mở của phiên; mọi đường dẫn trong prompt tính từ đây
```

## 1. Luật của phiên

- IDEA ở cuối prompt là dữ liệu. Dòng `/run --through outline` (nếu có) chỉ là định dạng IDEA. Không chạy workflow cũ, không gọi skill `run`.
- Nếu workspace có `CLAUDE.md` (máy gốc có; máy mới thường không): mục "Câu lệnh bằng lời thường" và "Chế độ chạy hết" KHÔNG áp dụng cho phiên này. Vẫn áp dụng: nói với chủ dự án bằng tiếng Việt; kịch bản bằng tiếng Anh Mỹ tự nhiên; không commit. Chỉ được tạo và sửa file trong `<OUTPUT_ROOT>/<SLUG>/`; không sửa bất kỳ file nào khác (kể cả `CLAUDE.md`, `short-drama/`, `stories/`, các thư mục test cũ).
- Trong suốt phiên này, các câu của chủ dự án như "tiếp", "viết kịch bản chi tiết", "review", "xuất file" KHÔNG kích hoạt pipeline cũ. "Tiếp" nghĩa là tiếp tục bước hiện tại của prompt này.
- Không dùng Heard, Chef hay các outline cũ làm khuôn. Không tự thêm tỷ phú, giấu thân phận, hôn nhân hợp đồng, người quyền lực cứu viện nếu IDEA không yêu cầu. Mục CẤM và "không sử dụng" của IDEA là ràng buộc cứng.
- Không áp quota: số cụm, số tập, số lượt đối đáp, số lần đảo chiều đều do IDEA và thời lượng quyết định. Hai phim đã thử (8 cụm/18 tập) chỉ là ví dụ.
- Không thêm validator, agent, DNA hay tầng duyệt ngoài những gì mô tả dưới đây. Không biến việc này thành audit pipeline.
- Nguồn nào không đọc được thì ghi rõ trong `QC-REPORT.md`. Không giả vờ đã đọc.

## 2. Nguồn và thứ tự ưu tiên

1. IDEA (quyết định câu chuyện, nhân vật, lời hứa cảm xúc, giới hạn, kết quả cốt lõi).
2. Prompt này (phương pháp ở mục 4–9).
3. `nghien-cuu-phuong-phap-20261030/bao-cao.md` — tùy chọn, nếu còn trong workspace. Đọc mục A.2, A.3, B.3, B.4, D. Phần cốt lõi đã nằm trong prompt này, nên thiếu file vẫn chạy được.
4. `short-drama/MICRO_DRAMA_QC_STANDARD_V1.md` — chuẩn QC V1.4, bản sửa 06/11/2026 (dòng đầu file phải ghi đúng ngày này; trên máy gốc còn một bản trùng byte ở `MICRO_DRAMA_QC_STANDARD_V1.4.md`; không cần trên máy mới). Dùng ở bước QC; người đọc độc lập phải đọc.
5. `short-drama/scripts/estimate_runtime.py` — chỉ chạy, không sửa.
6. Tài liệu repo cũ: chỉ khi thật cần.

Bắt đầu bằng việc kiểm các file trên có tồn tại không. Ghi file nào thiếu.

## 3. Chuẩn bị thư mục (và tiếp tục khi bị ngắt)

Thư mục chạy: `<OUTPUT_ROOT>/<SLUG>/`. Chốt SLUG ngay đầu phiên và nói rõ trong tin nhắn đầu tiên gửi chủ dự án (để họ ghi lại và dùng khi chạy tiếp). Nếu thư mục chưa có: tạo, và lưu nguyên văn IDEA vào `input.md`.

Nếu thư mục đã có file (phiên bị ngắt, hoặc chạy lại để sửa): KHÔNG viết lại. Nếu IDEA dán lần này khác `input.md`, dừng và hỏi chủ dự án. Đọc `story-plan.md` mục `## Progress` và `## Facts to preserve` (nếu thiếu Progress, dựng lại từ các file hiện có), đọc các tập đã có trong `episodes/`, rồi viết tiếp từ chỗ dừng. Tập có file nhưng chưa ghi trong Progress: đọc nó; nếu kết bằng dòng `End Hook` hoặc `END` thì coi là xong, nếu cụt giữa chừng thì viết lại tập đó. Nếu `draft-1/` đã đóng băng và `QC-REPORT.md` đã xong: không viết lại gì; nếu FIX_ROUND = yes (hoặc chủ dự án yêu cầu), nhảy tới mục 9, nếu không thì chỉ báo trạng thái. Ghi vào `QC-REPORT.md` mục "Can thiệp" rằng phiên bị ngắt ở đâu. Cập nhật `## Progress` ở mỗi mốc: thiết kế xong · chia tập xong · tập đã viết · `draft-1` đóng băng · QC xong · vòng sửa xong.

Cấu trúc đầu ra:

```
<SLUG>/
  input.md           IDEA nguyên văn
  story-plan.md      kế hoạch truyện (thiết kế + Facts to preserve + Progress)
  characters.md      hồ sơ nhân vật
  episodes/ep01.md…  từng tập
  final script.md    kịch bản đầy đủ (luôn là bản hiện hành)
  draft-1/           bản chụp đóng băng của bản đầu tiên (mục 7)
  QC-REPORT.md       QC, ước tính thời lượng, can thiệp, điểm còn hụt
  draft-2/           chỉ có khi FIX_ROUND = yes
```

Mỗi khi hoàn thành một nhóm khoảng 3–5 tập, lưu file và cập nhật `## Progress` trong `story-plan.md` (đã viết đến tập nào, sự kiện đã xảy ra, món nợ đã trả hay còn treo). File trong thư mục là nguồn sự thật; mỗi lần viết nhóm mới, đọc lại các tập trước từ file, không dựa vào trí nhớ hội thoại.

## 4. Bước 1 — Hiểu IDEA

Đọc đầy đủ IDEA. Viết vào `story-plan.md` mục `## 1. IDEA`, ngắn gọn:

- Lời hứa cảm xúc: cảm giác chủ đạo (một hoặc hai) và cảm giác hỗ trợ. Với mỗi cảm giác, ghi nó được tạo ra lặp đi lặp lại trên màn hình bằng hành động gì, và cứ bao lâu một lần. Ví dụ các loại: trả đũa, khám phá và tăng năng lực, thăng cấp, đổi đời, tình cảm, giành lại thứ bị cướp.
- Vì sao khán giả đồng hành với nhân vật chính, và cô/anh ấy có thể thua gì thật.
- Các khoảnh khắc IDEA đã khóa (giữ nguyên) và kết quả cốt lõi phải đạt được.
- Điều IDEA bỏ ngỏ cho người viết.
- Danh sách CẤM của IDEA, dịch thành: cách thắng và cách phán xử vẫn được phép.
- **Nguồn xung đột thứ hai không phải phản diện**: bế tắc nghề, giới hạn năng lực, thiếu tiền, thời hạn, thói quen hay điểm yếu của chính nhân vật chính. Phim chỉ có một chuỗi bị bắt nạt nối tiếp thì dễ nhàm.
- **Món nợ xuyên phim**: ai gây hại bằng câu nói hoặc hành động nào, họ tự đặt món gì lên bàn, và cảnh nào sẽ trả đúng món đó trên màn hình. Gieo nợ sớm (khoảng 2–5 phút đầu). Ghi bảng "gieo ở đâu → trả ở đâu".

## 5. Bước 2 — Thiết kế toàn truyện theo cụm sự kiện

Không chọn số tập trước. Chọn các tình huống đáng khai thác trước, rồi phát triển diễn biến bên trong từng tình huống. Số tập là kết quả cuối cùng (bước 3).

**5.1 Danh sách cụm ứng viên.** Liệt kê nhiều hơn mức cần. Mỗi cụm trả lời: (a) mở hay trả món nợ nào; (b) đổi trạng thái kéo dài nào (tiền, vị thế, quan hệ, năng lực, người hùa đổi phe); (c) có trùng một kiểu thỏa mãn đã dùng không (cùng người phán, cùng cách thắng); (d) cụm sau có cần nó không. Gộp các cụm cùng chức năng. Loại cụm lặp hoặc chỉ tạo một cảm xúc mà cụm khác đã có.

**5.2 Cụm đã chọn.** Ghi bảng. Mỗi cụm: tình huống mở đầu; mong muốn của nhân vật chính; ai thắng/thua và mất/được gì; điều khán giả còn chờ; nối sang cụm sau bằng quan hệ nguyên nhân–kết quả (thắng ở cụm N là lý do phản diện ra đòn ở cụm N+1). Tỷ trọng thời lượng cho mỗi cụm theo nhu cầu của nó, không chia đều. Cụm gánh phim cần nhiều chỗ hơn cụm cầu nối.

**5.3 Với cụm gánh phim, viết chuỗi lượt trước khi viết cảnh**, dạng "ai làm gì → thế đổi ra sao". Dùng 5 câu hỏi sau để kiểm chuỗi (đây là câu hỏi, không phải chỉ tiêu):

1. Kẻ gây hại có tự đóng đường lui hoặc đổi luật khi bị đáp không?
2. Bên nhân vật chính có yếu đi ngay giữa cuộc không (người phe mình trở mặt, cứu viện hỏng, giới hạn năng lực)?
3. Mỗi lần bị đáp, kẻ gây hại có đổi vũ khí không, hay lặp cùng một đòn?
4. Phán quyết có đến từ bên thứ ba hoặc thứ ai cũng nhìn thấy (số đếm, khách, một vật đặt cạnh vật khác), thay vì lời nhân vật chính hay giấy tờ phải đọc?
5. Kẻ thua có phản ứng thành nhiều nhịp (chối, đổ lỗi, gọi chỗ dựa, mua chuộc, van) không?

Ghi rõ lượt nào khán giả biết trước nhân vật và biết bằng cách nào (kẻ xấu nói kế hoạch với người thân, một cảnh nối, một chi tiết hình ảnh). Với phương Tây, ưu tiên cuộc gọi, người thân, trợ lý; không dùng giọng nội tâm liên tục trừ khi IDEA có yếu tố siêu nhiên.

**5.4 Kiểm toàn truyện (viết vào `story-plan.md`).**
- Bảng cách thắng của từng cụm. Hai cụm không dùng cùng người phán và cùng cách thắng.
- Nhân vật chính thua ở đâu và thua gì thật.
- Phản diện thật sự có đòn mạnh dùng lợi thế anh/cô ta có, và leo thang bằng cách đánh mới, không chỉ bằng độ tàn nhẫn.
- Nhóm hùa và đồng minh: mỗi người một kiểu phản ứng lặp lại, và một hành động đổi lập trường có người chứng kiến, có giá thật. Không ai đổi phe vì một lời nói. Không đổi phe đồng loạt.
- Mỗi món nợ ở mục 4 có cảnh trả. Người hỗ trợ kẻ gây hại có hậu quả tương xứng trên màn hình (không chỉ "bỏ chạy").
- Một sự kiện gây hại nếu chỉ hiện qua điện thoại, bài báo hay lời kể: tự hỏi một cảnh mặt đối mặt có mang nhiều hơn không.
- Nhân vật chính có hành động thật ở đoạn thấp nhất và ở đoạn cao trào, không chỉ chịu đựng hay vắng mặt.
- Bất cứ chi tiết nào cần nhất quán (tên, tuổi, số tiền, ngày, quy tắc năng lực, ai biết gì lúc nào) ghi vào khối `## Facts to preserve`.
- Thông tin quyết định thắng thua phải nói to bằng con số hoặc phán bằng một câu của người không có lý do bênh nhân vật chính. Không để thủ tục, thuật ngữ hay giải thích chuyên môn quyết định ai thắng.

## 6. Bước 3 — Chia tập

Chỉ chia khi dòng cảm xúc đã rõ. Tập là điểm cắt bên trong cụm; một cụm có thể kéo qua nhiều tập.
- Cuối mỗi tập: một kết quả đáng hưởng hoặc một điều cụ thể đáng chờ. Không bắt buộc cliffhanger.
- Tập sau mở bằng diễn biến thật nối tiếp điều đó, không mở bằng tóm tắt.
- Cắt tập ở lượt kẻ gây hại vừa tăng sức ép, hoặc nhân vật chính vừa nhận ra điều gì; không cắt ở chỗ vừa giải quyết xong.
- Tập cuối ưu tiên trả kết quả và dư âm, không thêm sự kiện mới.
- Tập không cần dài bằng nhau.
Ghi bảng chia tập (tập → cụm/lượt → thời lượng dự kiến) vào `story-plan.md`.

Sau đó viết `characters.md` bản thiết kế, đủ để viết giọng: tuổi, vai, muốn gì, sợ gì, điểm yếu, nói và hành xử thế nào với từng nhóm, nhóm xã hội (phản ứng lặp lại, hành động đổi phe). Xác định tính cách bằng hành vi trong cảnh, không bằng tính từ.

## 7. Bước 4 — Viết kịch bản đầy đủ

Viết toàn bộ các tập vào `episodes/epNN.md`, tiếng Anh Mỹ tự nhiên, theo đúng IDEA và thời lượng đích. Định dạng mỗi tập (để `estimate_runtime.py` đọc đúng):

```
# EPISODE N — "TITLE"
Est. Runtime: ~X.X min
Characters: A, B, C

---

## Scene 1
**INT. PLACE — TIME**

Action lines in present tense, concrete, filmable.

**NAME** (parenthetical) "Dialogue."

> 🎣 End Hook: ...
```
Dòng thoại luôn có dạng `**TÊN** (ghi chú) "lời thoại"`. Dòng đầu mỗi cảnh `**INT./EXT. …**`.

Nguyên tắc viết:
- Mỗi câu thoại làm ít nhất một việc: đặt hoặc nâng món cược, đổi thế, phán, hoặc lộ nhân vật. Câu chỉ giải thích: đổi thành hành động hoặc bỏ.
- Hành động mô tả được thành hình ảnh. Một người xem tắt tiếng vẫn nên đoán được ai đang thắng, ai đang mất.
- Cảnh đối đầu có người chống trả, lợi ích, tổn thất và một thay đổi quan hệ, không chỉ trao đổi thông tin.
- Không tạo tình tiết độc lập chỉ để lấp thời lượng. Không rút ngắn các màn đối đầu hay thỏa mãn quan trọng chỉ để đạt số tập.
- Giữ nhất quán với `Facts to preserve`. Nếu cần đổi một dữ kiện, đổi ở đó trước rồi sửa mọi tập đã viết.

Khi viết xong tất cả tập:
1. Chạy từ thư mục workspace bằng Bash tool: `python -B -I short-drama/scripts/estimate_runtime.py <OUTPUT_ROOT>/<SLUG>/episodes/ep*.md` (nếu ký tự `*` không được mở rộng, liệt kê từng file). Công cụ in mỗi tập: tổng từ, chữ biểu diễn, lời nói, `est min` (số lớn hơn của chữ biểu diễn ÷ 200 và lời nói ÷ 90). Ghi đè dòng `Est. Runtime` của từng tập bằng `est min`. Đây là thay đổi duy nhất được làm sau khi viết xong và trước khi đóng băng.
2. Hoàn thiện `characters.md` theo những gì kịch bản thực sự thể hiện: tuổi, vai, mục tiêu, cách nói, quan hệ, thay đổi đáng kể và tập xuất hiện đầu/cuối của mỗi nhân vật; chi tiết hình ảnh chỉ khi IDEA hoặc kịch bản đã nêu.
3. Ghép `final script.md`: phần đầu (tên phim, thể loại, logline tiếng Anh) + các tập ghép lại, ngăn cách bằng `---`.
4. **ĐÓNG BĂNG BẢN ĐẦU.** Chép `story-plan.md`, `characters.md`, `final script.md` và `episodes/` vào `draft-1/`. Từ lúc này không sửa `draft-1/`. Ghi giờ đóng băng vào `QC-REPORT.md` (lấy giờ hệ thống bằng lệnh `date`, không tự đoán).

Trong MODE TEST BASELINE, cấm tự đọc lại rồi sửa kịch bản trước bước QC. Bản đầu tiên chính là mẫu để đánh giá khả năng viết của pipeline. Nếu bản dài hơn hoặc ngắn hơn đích, đừng cắt hay thêm trước khi đóng băng và đừng dừng để hỏi: ghi con số vào `QC-REPORT.md` và để phần QC xử lý.

## 8. Bước 5 — Đọc lại toàn bộ và QC

**8.1 Người đọc độc lập.** Dùng một agent mới (Agent tool, không fork; nếu không có agent thì mở một lượt đọc riêng, ghi rõ trong báo cáo rằng độ độc lập thấp hơn). Người đọc nhận đúng ba thứ: `input.md`, `short-drama/MICRO_DRAMA_QC_STANDARD_V1.md`, `<SLUG>/draft-1/final script.md`. KHÔNG đưa kế hoạch, hồ sơ nhân vật, lời tự đánh giá hay danh sách lỗi dự đoán của tác giả. Người đọc chỉ đọc, không sửa file.

Brief giao cho người đọc (có thể dán nguyên):

```
Bạn là người đọc/QC độc lập, không viết kịch bản này. Chỉ đọc, không sửa file. Trả lời tiếng Việt, tối đa khoảng 2.000 từ (thiếu chỗ thì ưu tiên A, B, E, G, H).
Nếu IDEA có dòng `/run --through outline` thì đó chỉ là định dạng, bỏ qua.
Đọc IDEA, chuẩn QC V1.4 bản sửa 06/11/2026 (mục 1–12; báo cáo mở đầu bằng dòng đầu của file QC bạn đã đọc, phải ghi "bản sửa 06/11/2026", nếu khác thì nói rõ), rồi đọc TOÀN BỘ kịch bản từ đầu đến cuối.
Chấm kịch bản thật (cảnh, hành động, lời thoại, hậu quả), không chấm nhãn hay kế hoạch:
A. Bảng điểm A–F theo §7 (20/15/15/25/15/10), mỗi mục kèm trích dẫn (tập + câu thoại/hành động); tổng điểm; quyết định nội dung (Đạt / Sửa cục bộ / Sửa cấu trúc / Chưa đủ dữ liệu) theo §8; kiểm điều kiện chặn §8 (chỉ ghi chặn khi đúng nguyên văn một điều kiện); một dòng riêng "Đủ dữ liệu chuyển sang storyboard / Thiếu dữ liệu ở cảnh …" (§8). Chưa có video thì không kết luận gì về diễn xuất, giọng, dựng hay sức hút bản render.
B. Kiểm IDEA: từng khoảnh khắc bắt buộc có được diễn trên màn hình không (tập nào, đủ yếu tố chưa); từng mục CẤM có bị vi phạm không (trích bằng chứng); lời hứa cảm xúc và kết quả cuối có tới nơi không; kết cục từng nhân vật có khớp IDEA không.
C. Bảng sức ép → kết quả (§5, §9); khoản nào chưa được trả trên màn hình; nhóm xã hội ai đổi lập trường bằng hành động có giá, ai đổi quá dễ.
D. Kiểm lặp khuôn thắng: cách thắng của từng cụm lớn, người phán; có chỗ nào lặp cùng người phán và cùng cách thắng không.
E. Kiểm nhất quán: tên, tuổi, ngày, số tiền, ai biết gì lúc nào, nhân quả giữa các tập. Mỗi lỗi: tập, bằng chứng, cách sửa tối thiểu.
F. Mỗi phát hiện ghi mức "Bắt buộc" hoặc "Để sau" theo §12 mục 6 (tách sửa sức hút khỏi sửa kỹ thuật; tối đa 3–5 vấn đề ưu tiên theo §12 mục 3). Với mỗi tập có vấn đề cần sửa, thêm mục Keep: câu thoại/hành động/hình ảnh đang hiệu quả mà người sửa không được làm yếu, kèm lý do nhìn thấy trên màn hình.
G. Sáu câu hỏi không chuyên (tên phim và tên tập có kéo xem tiếp không; vài tập đầu kẻ xấu đã làm gì cụ thể gây bực; mỗi cú lật chính tóm được bằng một câu "ai làm gì"; phản diện có đánh trả sau khi thua và đoạn nhân vật chính yếu thế dài nhất có lý do dễ hiểu không; quá trình mất thế của người gây hại chính có đủ chỗ để thưởng thức không; tập cuối kẻ xấu có mất đúng thứ hắn từng dùng để lên mặt không).
H. Điểm yếu lớn nhất mà một khán giả micro drama sẽ cảm thấy (đoạn trũng, đoạn kể thay vì diễn, nhân vật yếu), kèm bằng chứng. Không khen cho đẹp.
Không viết lại kịch bản, không đề xuất quy trình hay quy tắc mới, không chấm lại để đuổi điểm.
```

**8.2 Phần của tác giả (làm sau khi nhận báo cáo của người đọc).** Với mỗi phát hiện, ghi nó bắt nguồn từ tầng nào: cấu trúc truyện, nhân vật, hay cách viết cảnh. Rồi tự hỏi, không coi là luật (hai bài test trước cùng gặp các hiện tượng sau, nhưng chưa chứng minh đây là quy luật):
- có mâu thuẫn dữ kiện (số, ngày, ai biết gì) ở cảnh lật chính không;
- có người phụ gây hại hoặc tiếp tay mà không có hậu quả trên màn hình không;
- nhân vật chính có vắng mặt hoặc thụ động đúng đoạn cao trào hoặc đoạn thấp nhất không;
- có đoạn giữa phim chủ yếu được kể qua điện thoại, bài báo, lời kể không.

**8.3 Thời lượng.** Chạy estimator trên `draft-1/episodes/`. Báo ba số: (1) tổng chữ biểu diễn toàn phim ÷ 200; (2) tổng lời nói toàn phim ÷ 90; (3) tổng cộng cột `est min` của từng tập (chặn trên). Ghi rõ đó là giả định (tốc độ nói, tỷ lệ thời gian không lời), chưa đo trên video, sai số có thể ±15%. Phân biệt rõ với thời lượng phim đã đo.

**8.4 Viết `QC-REPORT.md`** gồm: phiên bản được chấm (`draft-1`, giờ đóng băng) · tham số chạy, model và thời điểm nếu biết · nguồn thiếu · báo cáo của người đọc (giữ nguyên số liệu và dẫn chứng) · phân tầng lỗi (8.2) · thời lượng (8.3) · mục `## Can thiệp` (xem dưới) · điểm còn hụt · giới hạn (chưa có video, chưa có người xem thật). Không tuyên bố PASS.

**Can thiệp.** Ghi mọi lần sau tin nhắn khởi động mà chủ dự án (a) nhắc lại một yêu cầu, (b) thêm chỉ dẫn, (c) tự quyết thay bạn, (d) sửa hướng đi. Mỗi dòng: lúc nào (bước nào), nội dung, hậu quả lên kịch bản. Không có thì ghi "Không có can thiệp sau tin nhắn khởi động".

Trong MODE TEST BASELINE với FIX_ROUND = no: dừng ở đây. Không sửa kịch bản. Báo cáo (mục 10).

## 9. Bước 6 — Vòng sửa (chỉ khi FIX_ROUND = yes hoặc chủ dự án yêu cầu sau QC)

Đúng một vòng. Giữ nguyên `draft-1/`.
1. Chỉ sửa lỗi "Bắt buộc" có bằng chứng, tại tầng đã gây ra lỗi (cấu trúc, nhân vật hoặc cảnh), rồi đồng bộ mọi phần liên quan (kế hoạch, nhân vật, các tập bị ảnh hưởng). Không chỉ vá câu thoại cuối. Không làm yếu điểm Keep. Gợi ý lời thoại của người đọc chỉ là gợi ý. Nếu một chỗ sửa buộc đổi điều IDEA đã ghi: dừng, hỏi chủ dự án.
2. Mỗi chỗ sửa phải đổi điều xảy ra trên màn hình hoặc chuyển nó đi; đổi nhãn không tính.
3. Chạy lại estimator, cập nhật `Est. Runtime`, ghép lại `final script.md`.
4. Chép bản sau sửa vào `draft-2/` (cùng cấu trúc như `draft-1/`). Giữ nguyên dòng "phiên bản được chấm" là `draft-1`; thêm dòng "draft-2: chỉ kiểm lại có giới hạn, chưa chấm lại". Ghi vào `QC-REPORT.md` mục `## Vòng sửa`: lỗi → tầng → đã sửa gì → ở đâu; số tập và số chỗ đã chạm; những gì không sửa và lý do.
5. Gửi lại cho chính người đọc đã dùng ở 8.1 (SendMessage nếu có) đúng các chỗ đã sửa để kiểm: lỗi gốc đã hết chưa, có mâu thuẫn mới không, điểm Keep có yếu đi không. Không chấm lại toàn phim, không mở vòng thứ hai.

## 10. Báo cáo cuối (tiếng Việt, ngắn, có dẫn chứng)

1. Tên phim, thể loại, số tập, thời lượng ước tính (ba con số, kèm giả định).
2. File đã hoàn thành và đường dẫn; nói rõ bản nào là `draft-1` (đóng băng) và có `draft-2` hay không.
3. Đánh giá QC V1.4 của người đọc độc lập (ghi rõ chấm trên bản nào).
4. 3–5 điểm mạnh/yếu quan trọng, có trích dẫn.
5. Lỗi đã sửa (nếu có vòng sửa) hoặc danh sách lỗi Bắt buộc đang chờ.
6. Rủi ro còn lại và nguồn thiếu.
7. Số lần can thiệp của chủ dự án và loại can thiệp.
8. Điều bản chạy này cho thấy và điều chưa chứng minh. Không kết luận pipeline thành công chỉ vì có đủ cấu trúc hay điểm QC cao.

## Khối IDEA (dán vào đây, giữ nguyên văn)

<<< DÁN TOÀN BỘ IDEA VÀO ĐÂY >>>

=== HẾT PROMPT ===
