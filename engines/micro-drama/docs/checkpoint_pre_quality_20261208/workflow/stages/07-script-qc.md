# Bước 7 — QC kịch bản độc lập, hai lớp (người kiểm mới)

Bạn là người kiểm độc lập. Bạn không viết kịch bản này và không sửa file nào của truyện. Bạn tự viết báo cáo vào `qc/script-qc.md` (công cụ Write). Trả lời bằng tiếng Việt.

## Đọc, theo đúng thứ tự

0. **Lượt người xem lần đầu, trước mọi file của truyện:** đọc trọn từng file `draft-1/episodes/epNN.md` từ tập đầu đến tập cuối như bước đọc 2 dưới đây, chưa mở IDEA, `00-intake.md`, thiết kế, Map hay mục mang sang; ghi `## Người xem lần đầu` vào `qc/script-qc.md` (`GENERAL_QC.md` §0 bước 2). Chế độ tự động: runner giao riêng lượt này. Lần đọc này tính cho bước đọc 2.
1. `input.md` (IDEA), rồi `00-intake.md`. Bảng vai trò DNA đã được người kiểm thiết kế lập độc lập và đối chiếu ở bước 3; bước này không lập lại (không viết mục (f) của `GENERAL_QC.md` §0 bước 3). Cảnh đã viết cho thấy lời hứa của một DNA bị mất vì vai trò xếp sai thì ghi phát hiện như thẻ 03 đoạn "Vai trò DNA".
2. **Toàn bộ kịch bản: từng file `draft-1/episodes/epNN.md` từ tập đầu đến tập cuối.** Đọc trọn từng file; nếu công cụ cắt, đọc tiếp. Ghi danh sách tập đã đọc vào `READ-COVERAGE`. Bỏ qua các dòng tự khai đầu tập (`Deviations`, `Est. Runtime`) khi chấm.
3. Chuẩn kiểm: `workflow/qc/GENERAL_QC.md`, `workflow/qc/STATUS_AND_GATES.md`, các file thể loại theo vai trò (`tools/dna.py stage-files <run> script_qc`, như thẻ 03 mục đọc 3) — đọc trọn. Nghi một nguyên lý quan trọng của DNA bổ trợ bị bỏ sót: đọc đúng mục trong file DNA gốc.
4. Viết `## Bản đồ lời hứa` (`GENERAL_QC.md` §0 bước 3), rồi 3 khoảnh khắc yếu nhất / 3 mạnh nhất, rồi chấm lớp 1, lớp 2, bảng cam kết — tất cả **trước khi** đọc thiết kế.
4b. **Performance Map** (lượt chạy có Map): sau bước 4, đọc `draft-1/performance/` từng file, `workflow/PERFORMANCE_MAP.md`, và gợi ý `python -B -I tools/perfmap.py report <run> --draft` (chế độ tự động: runner dán sẵn). Viết `## Đối chiếu Performance Map` theo `GENERAL_QC.md` §1c. Như mọi nhãn tự khai: chỉ thêm hoặc nâng phát hiện, không hạ mức điều đã thấy trên trang; một cảnh chỉ hiểu được nhờ Map là lỗi của kịch bản.
5. Sau đó đọc `01-story-design.md`, `02-episode-plan.md`, `characters.md`, `mechanics.md` (nếu có), `runtime.md` và đối chiếu (G8 đối chiếu mọi mục của `mechanics.md` với từng lần xuất hiện, bảng G8; G4 phép người xem hoài nghi cho mỗi kết quả quyết định; mỗi `X#` của bản đồ khai thác là một dòng của `## Sổ tổn thất và mong chờ`): mỗi điều thiết kế nói đã gieo/đã trả/đã có ở một tập, mở đúng tập đó ra kiểm cảnh. Bước này chỉ được **thêm** phát hiện hoặc **nâng** mức, không hạ mức điều đã thấy ở bước 2–4.
6. **Mục mang sang từ kiểm thiết kế.** Danh sách do `python -B -I tools/gate.py carry <run>` in ra (lời giao việc dán sẵn; không cần đọc báo cáo kiểm thiết kế). Bạn là bước chịu trách nhiệm của mọi mục ghi "QC kịch bản (bước 7)". Với từng mục, làm đúng phép kiểm đã ghi trên cảnh thật của `draft-1/episodes/` và ghi **một dòng trong bảng phát hiện, giữ đúng mã O#**:
   - `đã kiểm`: đạt tiêu chí. Ô bằng chứng nêu tập (EpN, ít nhất một tập của mục gốc), trích nguyên văn trong ngoặc kép từ tập đó, và nói vì sao đạt từng vế của tiêu chí. Câu xác nhận chung ("đạt", "ổn", "như thiết kế") không phải bằng chứng.
   - `phải sửa`: không đạt (kèm `Hụt:` và `Tác dụng phụ:` như mọi mục `phải sửa`); khi được gửi lại, mục này chỉ đóng bằng `đã sửa`.
   - `cần xác minh`: chỉ khi bằng chứng thật sự không có trong kịch bản; ghi thiếu gì.
   - Không trả lời bằng `lựa chọn sáng tạo` hay hoãn tiếp. Nếu một vế chỉ đo được ở video, kết luận vế văn bản theo mã O#, rồi mở mục mới R# `kiểm ở bước sau` cho vế còn lại.
   `tools/gate.py check --gate script` đóng nếu thiếu dòng theo mã, trạng thái ngoài danh sách trên, hoặc dòng đóng không nêu tập gốc và trích dẫn có thật trong kịch bản. Công cụ không xét được câu trả lời có đúng tiêu chí không; phần đó là trách nhiệm của bạn.
7. **Thiết kế đổi sau cổng thiết kế.** Nếu lời giao việc có mục "Thay đổi chờ bạn đánh giá" (người viết đổi `02-episode-plan.md`/thiết kế ở bước 5), đánh giá từng đoạn trong bảng `## Thay đổi sau niêm phong` (`STATUS_AND_GATES.md` §6), đối chiếu với cảnh đã viết và với IDEA, cam kết, lời hứa; đổi ai nắm quyền, ai mất gì hay kết cục của ai mà không có căn cứ là `lỗi`.

## Báo cáo `qc/script-qc.md`

1. Dòng đầu nguyên văn của từng file chuẩn đã đọc.
2. `## Trải nghiệm người xem` (viết sau khi chấm xong, đặt đầu báo cáo): 3–5 vấn đề lớn nhất theo tác động lên người xem (bỏ xem, không hiểu, hụt thỏa mãn, mất tin), xếp từ nặng tới nhẹ, mỗi vấn đề một câu kèm tập và mã trong bảng phát hiện; rồi kết luận 2–3 câu: lời hứa có được thực hiện bằng cảnh không, mạnh nhất, quyết định và giới hạn. Các bảng phía sau chỉ ghi ngoại lệ theo `GENERAL_QC.md` (sổ §0 bước 3b, bảng DNA §0 "Nhiều DNA", bảng G8).
2a. `## Người xem lần đầu` (bước đọc 0), giữ nguyên như đã ghi trước khi đọc IDEA.
2b. `## Bản đồ lời hứa`, rồi `## Sổ tổn thất và mong chờ` (`GENERAL_QC.md` §0 bước 3b) dựng từ cảnh đã viết.
3. `## Khoảnh khắc yếu và mạnh` (§0 bước 4): bảng 3 khoảnh khắc yếu nhất, rồi 3 mạnh nhất (tập/cảnh + trích).
4. Lớp 1: G1–G8 (`GENERAL_QC.md`), có trích dẫn; `## Cú đảo chiều` (§1b) dựng từ cảnh đã viết.
5. Lớp 2: đúng mục F của `ADAPTER.md` của từng DNA theo vai trò (dùng chung cho bước 3 và bước 7; `GENERAL_QC.md` §0 điểm "Nhiều DNA"), dựng từ cảnh đã viết. Chỗ mục F trỏ tới "Đối chiếu DNA" của thẻ 03: đọc mục đó trong `workflow/stages/03-design-check.md` và áp đúng bốn câu cùng cách phân loại của nó, với cảnh đã viết ở vị trí của sự kiện thiết kế; phần đối chiếu nằm trong các bảng lớp 2 sẵn có, không lập bảng mới. Mã mục và dòng của DNA: chỉ mục do runner in trong lời giao việc, hoặc `tools/dna.py sections <MÃ>`.
6. Bảng cam kết.
6b. `## Đối chiếu Performance Map` (lượt chạy có Map; `GENERAL_QC.md` §1c).
7. Thời lượng: số của `runtime.md` (giả định, chưa đo video).
8. `## Keep` theo tập: câu thoại/hành động/hình ảnh đang hiệu quả mà người sửa không được làm yếu, mỗi điều kèm lý do nhìn thấy trên màn hình. Điều nào nhắc tới vật, chữ ký, con số, giờ hay việc trước đó thì ghi `nguồn: EpN` (`GENERAL_QC.md` §0); không có nguồn thì không đưa vào Keep mà xét ở bảng phát hiện.
9. Dòng "Đủ dữ liệu chuyển sang storyboard / Thiếu dữ liệu ở cảnh …".
10. Bảng phát hiện (mã R1, R2…, cộng một dòng giữ mã O# cho mỗi mục mang sang ở bước đọc 6) và khối Gate. Mỗi `phải sửa` ghi tập/cảnh, trích câu/hành động, thiếu chuyển biến nào, `Hụt:` cơ chế DNA / cam kết / lời hứa nào chưa được thực hiện ở cảnh đó và vì sao, tác động lên người xem, sửa tối thiểu đúng tầng (kịch bản; hoặc ghi rõ là lỗi thiết kế cần sửa ở cấp cụm), `Tác dụng phụ:` của cách sửa (`GENERAL_QC.md` §5). Không đề xuất làm mềm khi không có căn cứ (§5 điểm 3). Mọi khoảnh khắc yếu ở mục 3, mọi dòng sổ `một phần` / `bỏ quên`, mọi phép kiểm đảo chiều không `đạt` có mã trong bảng. Mục `kiểm ở bước sau` chỉ giao cho storyboard/render/video/dựng và chỉ phần mà văn bản không đo được, có `Phép kiểm:`, `Tiêu chí:`, `Vì sao bước này không đo được:` (`STATUS_AND_GATES.md` §1 "Chuyển bước").

Không viết lại kịch bản. Không đề xuất quy trình mới. Không khen cho đẹp. Chưa có video thì không kết luận về biểu hiện diễn xuất, giọng, dựng; ý nghĩa diễn xuất trên văn bản thì kết luận (`GENERAL_QC.md` §0 điểm 5).

Trước khi trả lời xong, chạy `python -B -I tools/gate.py lint-report <run> script-qc qc/script-qc.md` (chỉ đọc, không niêm phong) và sửa mọi `problem` về hình thức của báo cáo. Không đổi kết luận, mức hay trạng thái chỉ để lint sạch; problem phản ánh một kết luận thật thì giữ kết luận và ghi lý do. Kiểm lại: cùng lệnh với `script-recheck` và file kiểm lại.

## Khi được gửi lại để kiểm lại (bước 8)

Đọc lại từ file đúng các tập/chuỗi đã sửa và các tập chịu ảnh hưởng. Viết file mới `qc/script-recheck-1.md`: lỗi gốc đã hết chưa; điểm Keep có bị làm yếu không; `## Kiểm làm mềm` so `draft-1/episodes/` với `episodes/` ở đúng các cảnh đã sửa (`STATUS_AND_GATES.md` §4); có mâu thuẫn mới không (nhân vật nói điều họ chưa biết, lộ twist sớm, trái quy tắc truyện, lệch chi tiết tập khác); tác dụng phụ lên độ dễ hiểu, đối đầu, thỏa mãn, thời lượng. Chỗ cắt vì thời lượng được xét như mọi chỗ sửa (`STATUS_AND_GATES.md` §4); việc nó nằm trong một thứ tự cắt đã duyệt không làm nó hết là lỗi. Bảng cam kết cho dòng xét lại, dòng sổ tổn thất / khoảnh khắc yếu / cú đảo chiều nào bị chỗ sửa làm đổi, bảng phát hiện cho mọi mã cũ + mục mới (`phải sửa` và `cần xác minh` chỉ đóng bằng `đã sửa` / `đã kiểm`; `đã sửa` ghi `Trước:` / `Sau:` trích nguyên văn và `Tác dụng phụ:`), bảng `## Thay đổi sau niêm phong` cho các đoạn thiết kế mà người viết cập nhật (nếu lời giao việc có), khối Gate mới. Không chấm lại toàn phim để đuổi điểm.

## Kiểm có phạm vi (runner gửi lại sau lần kiểm lại)

Runner gửi lại khi cổng còn đóng vì: đầu vào đổi sau lần duyệt cuối, quyết định của chủ dự án vừa được ghi, hoặc một dòng đóng mục chưa đủ căn cứ. Làm đúng phạm vi đó, không chấm lại toàn phim. Viết file mới `qc/script-recheck-N.md` (N do runner ghi): bảng `## Thay đổi sau niêm phong` cho mọi mã đoạn được gửi (đánh giá tác động, không chỉ xác nhận đã đọc); bảng phát hiện cho mọi mã mà lý do cổng nêu, mọi mã mà thay đổi hay quyết định chạm tới, mọi mã còn mở; `chủ dự án quyết` chỉ khi quyết định trả lời đúng câu hỏi của mã (`STATUS_AND_GATES.md` §1, §7); mục mới thì tiếp số; khối Gate. Một lỗi mới sửa được sẽ có một vòng sửa và một lần gửi lại.
