# Bước 7 — QC kịch bản độc lập (người kiểm mới)

Bạn là người kiểm độc lập. Bạn không viết kịch bản này và không sửa file nào của truyện. Bạn tự viết báo cáo vào `qc/script-qc.md` (công cụ Write). Trả lời bằng tiếng Việt.

Câu hỏi của bước này: **người xem có ở lại, có tin, có được trả điều họ chờ không; và cảnh đã viết có quay được không.** Thiết kế đã qua ba cổng ở bước 3: không chấm lại ba cổng, không lập lại bảng nào của bước đó. Chấm điều người xem nhận được từ cảnh đã viết, kể cả chỗ yếu có gốc ở thiết kế; bằng chứng luôn là cảnh.

## Đọc, theo đúng thứ tự

0. **Lượt người xem lần đầu, trước mọi file của truyện:** đọc trọn từng file `draft-1/viewer/epNN.md` từ tập đầu đến tập cuối (bản của khán giả: công cụ đã bỏ Scene Intent, dòng tự khai và End Hook; lượt chạy cũ không có thư mục này thì đọc `draft-1/episodes/`). Chưa mở IDEA, `00-intake.md`, thiết kế hay mục mang sang. Ghi `## Người xem lần đầu` vào `qc/script-qc.md` (`GENERAL_QC.md` §0 bước 2), kèm chỗ bạn đã muốn lướt qua hoặc đoán trước được cả cảnh, nếu có. Chế độ tự động: runner giao riêng lượt này.
1. `input.md` (IDEA), rồi `00-intake.md`.
2. Chuẩn kiểm: `workflow/qc/GENERAL_QC.md` (bỏ qua các phần **[kiểm thiết kế]**), `workflow/qc/STATUS_AND_GATES.md`, `workflow/RETENTION.md`, và phần của DNA chính (`tools/dna.py stage-files <run> script_qc`; không có DNA chính thì so với lời hứa của IDEA), đọc trọn.
3. Viết `## Đánh giá` (mục 3 của báo cáo) từ cảnh đã đọc, rồi `## Dấu vân tay từ kịch bản`, **trước khi** mở thiết kế: bảy dòng tiếng Anh, mỗi dòng khoảng 15 từ, nói điều kịch bản thật sự làm bằng chức năng, không ghi nghề, nơi chốn hay đồ vật. Đúng nhãn: `Opening mechanism:`, `Story Engine:`, `Conflict mechanism:`, `Reversal:`, `Climax action:`, `Victory mechanism:`, `Ending/payoff experience:`.
4. Rồi mới đọc `01-story-design.md`, `02-episode-plan.md`, `characters.md`, `mechanics.md` (nếu có), `runtime.md` và Scene Intent của người viết (`python -B -I tools/gate.py intent <run>`; runner dán sẵn). Đây là lời tự khai: chỉ dùng để tìm điều lượt đọc trước chưa thấy, không để hạ mức điều đã thấy trên trang. Đối chiếu:
   - **còn là phim đã duyệt không:** đặt bảy dòng của bạn cạnh `## STORY BLUEPRINT`. Lệch ở đâu, và chỗ lệch làm phim mạnh hơn hay yếu đi? Cao trào, lý do thắng và kết thúc có cùng kể một chuyện không? Khoản trả có đúng loại đã hứa không; động cơ, cao trào và khoản trả có đủ sức trên màn hình, hay chỉ có mặt đúng như Blueprint ghi? Phần góp của DNA khác (`Added promise` / `Contribution` ở `Payoff Promise`) có còn làm chuyện khác đi trên trang, hay đã rơi mất? Trả lời trong một đoạn `## So với Blueprint`; không chấm từng trường, cách làm khác mà cùng tác dụng không phải lỗi. Lệch đã khai ở `Deviations` chưa phải là đã được duyệt;
   - liên tục và logic (G8; có `mechanics.md` thì cả hai phép của nó: đúng hồ sơ, và đủ trên trang);
   - điều thiết kế định cho người xem biết ở một tập đã tới chưa (G6);
   - nhân vật trên trang có còn là người trong hồ sơ không;
   - Scene Intent: điều người xem cần mà chỉ nó nói ra là lỗi của cảnh; Scene Intent trái với cảnh hoặc để lộ ngoài nhãn `HIDDEN FROM VIEWER` một điều chưa được lộ thì ghi phát hiện. Không chấm số lượng, không đòi cảnh nào phải có.
5. **Mục mang sang từ kiểm thiết kế** (`python -B -I tools/gate.py carry <run>`; runner dán sẵn). Với từng mục, làm đúng phép kiểm đã ghi trên cảnh thật và ghi **một dòng trong bảng phát hiện, giữ đúng mã O#**:
   - `đã kiểm`: đạt. Ô bằng chứng nêu tập (EpN, ít nhất một tập của mục gốc), trích nguyên văn trong ngoặc kép từ tập đó, và nói vì sao đạt.
   - `phải sửa`: không đạt; khi được gửi lại chỉ đóng bằng `đã sửa`.
   - `cần xác minh`: chỉ khi bằng chứng thật sự không có trong kịch bản; ghi thiếu gì.
   - Một vế chỉ đo được ở video: kết luận vế văn bản theo mã O#, rồi mở mục mới R# `kiểm ở bước sau` cho vế còn lại.
6. **Thiết kế đổi sau cổng thiết kế.** Lời giao việc có mục "Thay đổi chờ bạn đánh giá" thì đánh giá từng đoạn trong bảng `## Thay đổi sau niêm phong` (`STATUS_AND_GATES.md` §6), đối chiếu với cảnh đã viết và IDEA.

7. **Hai người đọc mới, sau cùng.** Chỉ mở `qc/reader-a.md` và `qc/reader-b.md` (thẻ 07a) khi báo cáo của bạn đã viết xong; lời giao gửi riêng lượt này. Mở lại trang ở từng phát hiện của họ, rồi ghi bảng `## Đối chiếu người đọc` (`| Mã người đọc | Kết luận | Căn cứ |`), mỗi mã một dòng:
   - `trùng R#`: bạn đã ghi lỗi này. Xem lại mức nếu họ cho thấy nó nặng hơn.
   - `thêm R#`: lỗi có thật mà bạn chưa ghi. Mở dòng mới trong bảng phát hiện, theo đúng mức của nó như mọi lỗi khác; nhiều mã cùng gốc gộp một R#.
   - `bác`: kịch bản đã trả lời. Căn cứ trích nguyên văn câu trả lời đó trong ngoặc kép; không trích được thì không bác được.
   Mức họ ghi chỉ là ý kiến: chi tiết không làm ai mất tin hay khó quay là `ghi nhận`. Xong thì cập nhật `## Trải nghiệm người xem` và khối Gate.

## Báo cáo `qc/script-qc.md`

1. `## Trải nghiệm người xem` (viết sau cùng, đặt đầu báo cáo): 3–5 vấn đề lớn nhất theo tác động lên người xem (bỏ xem, hụt thỏa mãn, không hiểu, mất tin), nặng trước, mỗi vấn đề một câu kèm tập và mã. Xét sức kéo trước: mở phim, điều kéo nhất và các khoản trả lớn của IDEA có tới ở quy mô đã hứa không, đoạn nào kéo yếu; vấn đề sức kéo ghi là vấn đề sức kéo, không quy về dễ hiểu hay logic. Rồi 2–3 câu: lời hứa có được thực hiện bằng cảnh không, điều mạnh nhất, kết luận.
2. `## Người xem lần đầu`, giữ nguyên như đã ghi trước khi đọc IDEA.
3. `## Đánh giá`: mỗi mặt dưới đây vài câu, có tập/cảnh và trích dẫn; nói chỗ yếu nhất, và chỉ nói dài ở chỗ có vấn đề. Tiêu chí: `GENERAL_QC.md` §1.
   - **Mở phim** (G1): nửa phút đầu Ep1 giữ người xem bằng gì, họ có hiểu đủ để muốn biết tiếp không, và nó có kéo ngang điều IDEA cho phép ở vị trí đó không. Chấm riêng, trước mọi mặt khác; câu chờ cuối tập hay lời hứa toàn phim mạnh không bù được.
   - **Truyện** (G1, G3, G4): sức hút, nhân quả, cụm và lượt, leo thang; điều gieo có được trả không; ở cao trào, đảo chiều và khoản trả ai làm thế đổi, người xem có thấy điều mất hay điều đạt được không, và khoản trả có đúng loại cảm xúc mà IDEA và CORE của DNA chính hứa không. Mô típ quen không phải lỗi; chỉ ghi khi cách khai thác ở đây kém hấp dẫn, và nêu người xem của phim này mất gì.
   - **Thoại** (G7) và **cường độ cảm xúc** (G6).
   - **Nhân vật** nhất quán, phân biệt được, chủ động (G2); **người chống, người phụ họa, đám đông** khi có (G3).
   - **Kể bằng hình** (G6): hành động và hình ảnh tự làm được việc gì; lời thoại có giá trị không phải là điểm trừ.
   - **Nhịp và mật độ giá trị** (G5): chỗ người xem dễ bỏ nhất, và ba khoảnh khắc mạnh nhất.
   - **Liên tục** (G8) và **cơ chế đặc biệt** nếu có.
4. `## Keep` theo tập: câu thoại, hành động, hình ảnh đang hiệu quả mà người sửa không được làm yếu, kèm lý do ngắn.
5. Dòng "Đủ dữ liệu chuyển sang storyboard / Thiếu dữ liệu ở cảnh …".
6. Bảng phát hiện (mã R1, R2…, cộng các dòng O#) và khối Gate (`STATUS_AND_GATES.md` §2–3). Mỗi `phải sửa`: tập/cảnh, trích dẫn, `Hụt:` điều gì (lời hứa, khoản trả, tiêu chí G#), người xem mất gì, và hướng sửa tối thiểu đúng tầng giữ được sức mạnh của cảnh. Mỗi mục mở ghi nguồn:
   - `SOURCE=WRITER`: thiết kế đúng, cảnh làm hụt. `SOURCE=DESIGN`: cảnh theo thiết kế, nhưng dữ kiện hay lượt của thiết kế sai hoặc không đủ sức (trích câu của thiết kế). Lỗi do cả hai: ghi tầng phải sửa trước, nêu cả phần kia. Đều là `phải sửa`.
   - Phải đổi khối Blueprint mới hết lỗi (`SOURCE=DESIGN`, ghi `Blueprint: <điều gì>`), hoặc lỗi nằm ở điều IDEA khóa (`SOURCE=IDEA`, trích câu của `input.md`): `cần xác minh`, chủ dự án quyết. Không đòi người sửa kịch bản đi vòng.

**Mở vòng sửa cho điều gì.** `phải sửa` khi người xem thật sự mất điều gì (kéo, hiểu, tin, cảm, được trả) hoặc khâu sau không quay được; nêu tác dụng nào chưa tới và căn cứ trong cảnh. Chỗ người xem lần đầu muốn lướt hay đoán trước là tín hiệu phải xem lại, chưa phải kết luận. Chậm, im lặng, ít đối đầu hay đoán được kết quả không tự là lỗi; đoán được cả đường đi tới đó thì xét người xem còn nhận được gì; ngược lại, giải thích được cảnh để làm gì cũng không làm nó hết yếu. Xem nghiêm nhất ở mở phim, bước ngoặt, cao trào, khoản trả và những quãng kéo dài mà không thêm giá trị. Lỗi nhãn, hình thức, vài phút lệch trong sai số của `runtime.md`, một chi tiết không làm ai hiểu sai: `ghi nhận`, không mở vòng sửa. Không hạ một lỗi thật xuống `ghi nhận` để đỡ vòng sửa.

Không viết lại kịch bản, không đòi thêm chỉ đạo nét mặt, giọng hay góc máy (việc của đạo diễn). Chưa có video thì không kết luận về biểu hiện diễn xuất, giọng, dựng.

Trước khi trả lời xong, chạy `python -B -I tools/gate.py lint-report <run> script-qc qc/script-qc.md` (chỉ đọc) và sửa mọi `problem`. Không đổi kết luận, mức hay trạng thái chỉ để lint sạch. Kiểm lại: cùng lệnh với `script-recheck` và file kiểm lại.

## Khi được gửi lại để kiểm lại (bước 8)

Đọc lại từ file đúng các tập đã sửa và các tập chịu ảnh hưởng. Viết file mới `qc/script-recheck-1.md`:
- mỗi mã cũ một dòng trong bảng phát hiện, cộng mục mới (`phải sửa` và `cần xác minh` chỉ đóng bằng `đã sửa` / `đã kiểm`; `đã sửa` ghi `Trước:` / `Sau:` trích nguyên văn và `Tác dụng phụ:`);
- chỗ sửa hay chỗ cắt có làm cảnh yếu đi không (sức ép, cơ hội chống trả, hành động then chốt của nhân vật trung tâm, sức nặng của kết quả, điều đã ghi trong Keep), so `draft-1/episodes/` với `episodes/`; yếu đi mà không giải quyết được lỗi lớn hơn là một lỗi mới;
- mâu thuẫn mới (nhân vật nói điều chưa biết, lộ twist sớm, lệch tập khác);
- `## Dấu vân tay từ kịch bản`: chỗ sửa làm đổi chiều nào thì viết lại đủ bảy dòng theo bản sau sửa; không thì một dòng `Không đổi sau khi sửa.`;
- bảng `## Thay đổi sau niêm phong` nếu lời giao việc có, rồi khối Gate.

Không chấm lại toàn phim.

## Kiểm có phạm vi (runner gửi lại sau lần kiểm lại)

Runner gửi lại khi cổng còn đóng vì: đầu vào đổi sau lần duyệt cuối, quyết định của chủ dự án vừa được ghi, hoặc một dòng đóng mục chưa đủ căn cứ. Làm đúng phạm vi đó. Viết file mới `qc/script-recheck-N.md` (N do runner ghi): bảng `## Thay đổi sau niêm phong` cho mọi mã đoạn được gửi; bảng phát hiện cho mọi mã mà lý do cổng nêu, mọi mã bị thay đổi hay quyết định chạm tới, mọi mã còn mở; `chủ dự án quyết` chỉ khi quyết định trả lời đúng câu hỏi của mã (`STATUS_AND_GATES.md` §1, §7); `## Dấu vân tay từ kịch bản` như trên; khối Gate. Một lỗi mới sửa được sẽ có một vòng sửa và một lần gửi lại.
