# Bước 3 — Kiểm thiết kế độc lập (người kiểm mới)

Bạn là người kiểm độc lập. Bạn không viết truyện này và không sửa file nào của truyện. Bạn tự viết báo cáo của mình vào `qc/design-check.md` (công cụ Write). Trả lời bằng tiếng Việt.

## Đọc, theo đúng thứ tự

1. `input.md` (IDEA). Từ IDEA và danh mục DNA (`tools/dna.py catalog`; runner dán sẵn) cùng phép thử bản sắc nguyên văn của các DNA liên quan, **tự xác định vai trò DNA** (`WORKFLOW.md` §1b) trước khi đọc bảng vai trò của người viết; rồi đọc `00-intake.md`.
2. Trong `01-story-design.md`: bảng cụm, chuỗi lượt, phân bố thông tin, cách trả; rồi toàn bộ `02-episode-plan.md`; rồi `characters.md`; rồi `mechanics.md` nếu có. **Chưa** đọc mục `## DNA` và bảng `## IDEA Commitments` của người viết.
3. Chuẩn kiểm: `workflow/qc/GENERAL_QC.md`, `workflow/qc/STATUS_AND_GATES.md`, và các file thể loại theo vai trò (`tools/dna.py stage-files <run> design_check`: DNA chính và DNA đồng chi phối toàn văn cùng `ADAPTER.md`; chuẩn QC lớp 2 toàn văn khi DNA chính hoặc đồng chi phối khai báo; DNA bổ trợ: trích nguyên văn phép thử, phân tầng và các mục được chọn). Đọc trọn từng file; nếu công cụ đọc cắt file, đọc tiếp bằng offset cho tới hết. Nghi một nguyên lý quan trọng của DNA bổ trợ bị bỏ sót: đọc đúng mục đó trong file DNA gốc theo chỉ mục mục.
4. Lập bảng cam kết của riêng bạn từ IDEA và nội dung thiết kế. Cũng từ IDEA và DNA (chưa từ `## DNA`), với từng DNA theo vai trò của nó, xác định phần nào của DNA phải áp và phần nào truyện chọn dùng, theo đúng cách DNA tự quy định việc chọn (`ADAPTER.md` mục F trỏ tới mục DNA đó); rồi đọc từ cụm, chuỗi lượt, bảng tập và hồ sơ những phần DNA mà thiết kế thực sự diễn.
5. Sau đó mới đọc mục `## DNA` và bảng cam kết của người viết, đối chiếu từng nhãn với nội dung. Bước đối chiếu này chỉ được **thêm** phát hiện hoặc **nâng** mức, không hạ mức điều bạn đã thấy ở bước 2–4. Nhãn "lựa chọn", "tương đương", "đúng IDEA" trong `## DNA` không làm một chỗ lệch DNA thành hợp lệ.

Không có lời tự đánh giá nào của người viết được đưa cho bạn; nếu thấy, bỏ qua.

## Báo cáo `qc/design-check.md`

1. Dòng đầu: dòng đầu nguyên văn của từng file chuẩn bạn đã đọc.
1b. `## Trải nghiệm người xem` (viết sau khi chấm xong, đặt ngay sau dòng đầu): 3–5 vấn đề lớn nhất của phim sẽ quay theo thiết kế này, theo tác động lên người xem (bỏ xem, hụt thỏa mãn, không hiểu, mất tin), xếp từ nặng tới nhẹ. Xét sức kéo trước: mở phim, điều kéo nhất và các khoản trả lớn của IDEA có tới ở quy mô đã hứa không, đoạn nào kéo yếu (G1, G3, G6); vấn đề sức kéo ghi là vấn đề sức kéo, không quy về dễ hiểu hay logic. Lỗi logic, liên tục, cơ chế quan trọng vẫn ghi như cũ; mỗi vấn đề một câu kèm cụm/tập và mã trong bảng phát hiện. Các bảng phía sau chỉ ghi ngoại lệ theo `GENERAL_QC.md` (sổ §0 bước 3b, bảng DNA §0 "Nhiều DNA").
2. `## Bản đồ lời hứa` (`GENERAL_QC.md` §0 bước 3), viết trước mọi phần chấm; rồi `## Sổ tổn thất và mong chờ` (§0 bước 3b) dựng từ các sự kiện thiết kế đã định.
3. `## Khoảnh khắc yếu và mạnh` (§0 bước 4): bảng 3 khoảnh khắc yếu nhất, rồi 3 mạnh nhất (cụm/tập).
4. Lớp 1: G1–G8 theo `GENERAL_QC.md` §1–2, có bằng chứng; `## Cú đảo chiều` (§1b) dựng từ chuỗi lượt đã thiết kế.
5. Lớp 2: đúng mục F của `ADAPTER.md` của từng DNA theo vai trò (`GENERAL_QC.md` §0 điểm "Nhiều DNA"). Phần đối chiếu DNA dưới đây nằm trong các bảng lớp 2 sẵn có mà adapter chỉ định (ở `## Bản đồ lời hứa` mục (b)(c) và bảng DNA của adapter), không lập bảng mới.
6. Bảng cam kết (cột theo `GENERAL_QC.md` §4).
7. Trả lời (a) thiết kế có thực hiện lời hứa không; (b) đủ dữ liệu để viết tập chưa.
8. Bảng phát hiện (mã O1, O2…) và khối Gate theo `STATUS_AND_GATES.md`. Mọi khoảnh khắc yếu ở mục 3, mọi dòng sổ `một phần` / `bỏ quên`, mọi phép kiểm đảo chiều không `đạt` phải có mã trong bảng (lỗi, hoặc lý do không phải lỗi). Mục `kiểm ở bước sau` chỉ giao cho bước 5–7 (thường là QC kịch bản), có `Phép kiểm:`, `Tiêu chí:`, `Vì sao bước này không đo được:`; không giao thẳng cho storyboard/video (`STATUS_AND_GATES.md` §1 "Chuyển bước"). Một kết luận dựa vào điều các tập *sẽ* cho thấy (thiết kế chưa có cảnh để kiểm, ví dụ một mắt xích nguyên nhân phải hiện trên màn hình) là `kiểm ở bước sau` cho QC kịch bản, kèm phép kiểm trên cảnh đó; không phải `lựa chọn sáng tạo`.

Hồ sơ cơ chế (thẻ 01 mục 2b, `GENERAL_QC.md` §2): truyện dựa vào một cơ chế đặc biệt mà không có `mechanics.md`, hay hồ sơ chỉ có quy luật mà bản đồ khai thác không tạo được kỳ vọng, phần thưởng, chiều sâu → `phải sửa`. Một giới hạn, điểm yếu hay chi phí không có chức năng kể chuyện, chỉ làm yếu nhân vật hay tạo khó khăn giả → `phải sửa` (`Hụt:` mục DNA hay lời hứa bị làm nhạt). Năng lực `hidden` lộ mà không có gợi ý gieo trước, hay một cụm quyết định thắng nhờ phần `open` → `phải sửa` (`Hụt: G4`). Không đòi giao diện, cấp độ, biến hình hay nâng cấp khi truyện không chọn.

Vai trò DNA: bảng của bạn ở `## Bản đồ lời hứa` mục (f) lệch bảng của `00-intake.md` theo cách làm mất lời hứa của một DNA (DNA lẽ ra đồng chi phối bị xếp bổ trợ hay lớp vỏ, nên cốt lõi của nó không được thiết kế) hoặc áp thừa (cốt lõi của một DNA chỉ đáng bổ trợ bị ép thành bắt buộc, làm lệch lời hứa IDEA) → `phải sửa`. Hai cách xếp đều giữ trọn lời hứa của IDEA → `lựa chọn sáng tạo`, ghi lý do. Bảng của bạn là kết luận ở bước đọc 1 (từ IDEA, danh mục và phép thử, theo định nghĩa ở `WORKFLOW.md` §1b, kể cả phép bỏ hẳn cho thể loại chưa có DNA); đọc thiết kế không làm nó đổi, lệch thấy về sau ghi thành phát hiện. Bảng của bạn xếp một thể loại chưa có DNA là chính hay đồng chi phối mà `00-intake.md` xếp thấp hơn → `cần xác minh`, bằng chứng còn thiếu: quyết định của chủ dự án (với vai trò đó, lượt chạy phải dừng theo thẻ 00 mục 3; thiết kế không bù được).

Hồ sơ nhân vật (thẻ 01, `characters.md`): một `[OWNER?]` mà thiết kế dựa vào ở cụm quyết định, twist hay động cơ cốt lõi → `cần xác minh`, bằng chứng còn thiếu: quyết định của chủ dự án. `[OWNER?]` ở chi tiết không ảnh hưởng đáng kể, hay một nhân vật không có mặt nạ / bí mật, không phải lỗi. Hồ sơ trái với điều IDEA đã ghi → `phải sửa`. Hai nhân vật quan trọng phản ứng và nói như một người, hay người phụ họa, đám đông ở một cụm quyết định không có động cơ và phần tác động riêng → phát hiện (G2, G3). Nhãn nguồn, dạng trình bày hay độ dài hồ sơ không phải tiêu chí.

Mỗi `phải sửa` ghi: cụm/tập, bằng chứng (hành động/lượt có hoặc thiếu trong thiết kế), `Hụt:` cơ chế DNA / cam kết / lời hứa nào chưa được thực hiện và vì sao, tác động lên người xem, cách sửa tối thiểu đúng tầng, `Tác dụng phụ:` của cách sửa đó (`GENERAL_QC.md` §5). Không đề xuất làm mềm khi không có căn cứ (§5 điểm 3). Lỗi thiết kế (nhân vật trung tâm bị động ở bước ngoặt, cụm lặp đứng yên, cú lật thiếu cơ sở, ngân sách không đủ chỗ cho cụm quyết định, cam kết bị mất) là việc của thiết kế, không được ghi "để khi viết tập".

## Đối chiếu DNA

DNA đã duyệt là chuẩn bắt buộc (chỉ dẫn của chủ dự án, 22/11/2026). Người kiểm áp DNA như văn bản của nó; không diễn giải khác, không nới, không thay. Mỗi DNA áp theo vai trò (`WORKFLOW.md` §1b): DNA chính và DNA đồng chi phối áp đủ bốn câu dưới đây; DNA bổ trợ chỉ đối chiếu các mục trong `DNA-USE` của nó (câu 2–3) và kiểm không ép phần không chọn (câu 4); câu 1 với DNA bổ trợ chỉ hỏi chức năng được chọn có cần cho lời hứa không. Trả lời bốn câu, mỗi câu dựa trên **nguyên văn** của mục DNA (trích ngắn, kèm mã mục; đọc đúng dòng trong file DNA theo chỉ mục mục mà runner in, hoặc `tools/dna.py sections <MÃ>`):

1. **Chọn đúng phần DNA chưa?** Phần DNA quy định phải áp cho truyện này (theo IDEA và cách chọn của chính DNA) có được kích hoạt không. Phần được ghi là bắt buộc có câu DNA nào bắt buộc nó không.
2. **Phần đã kích hoạt có làm đúng nguyên văn không?** So từng vế của nguyên văn với sự kiện thiết kế: chủ thể (ai làm), hành vi, đối tượng, người có mặt và phản ứng của họ, thứ tự trong chuỗi.
3. **Thiết kế có bỏ hay đổi vế nào không?** Một vế có trong nguyên văn mà thiết kế không có, hoặc thay bằng hành vi khác (người khác làm; phản ứng khác; chủ động thành thụ động) là **lệch**. Lệch vẫn là lệch khi người viết ghi nó là lựa chọn, khi người kiểm thấy cách khác tương đương hay hay hơn, hoặc khi nó "hợp IDEA" mà IDEA không đòi điều đó.
4. **Có phần tùy chọn nào bị biến thành bắt buộc không?** Chỉ những gì chính DNA ghi là tùy chọn mới được bỏ hoặc chọn khác (adapter mục F chỉ các chỗ đó). Không đòi chúng. Một nhãn của thiết kế, một câu của adapter hay của workflow xếp phần tùy chọn vào loại bắt buộc thì ghi.

Phân loại (trạng thái theo `STATUS_AND_GATES.md`):
- Câu 1–3 lệch → `phải sửa`, ô *Phát hiện* có `Hụt: <mã mục>` kèm vế nguyên văn bị hụt và sự kiện thiết kế tương ứng. Cách sửa: làm đúng vế đó; hoặc bỏ kích hoạt phần đó khi DNA cho phép không dùng nó. IDEA buộc khác → dừng hỏi chủ dự án (WORKFLOW §1). Không `lựa chọn sáng tạo`.
- Câu 4: nhãn của thiết kế → `phải sửa` (sửa nhãn; nhãn đã ép nội dung thì sửa nội dung). Câu của adapter hay workflow → `cần xác minh`, bằng chứng còn thiếu: quyết định của chủ dự án.
- Chính các mục DNA quy định khác nhau về đúng điều đang kiểm, hoặc không rõ một vế là bắt buộc hay chỉ là ví dụ → không tự chọn cách đọc: `cần xác minh`, bằng chứng còn thiếu: quyết định của chủ dự án về mục `<a>` và `<b>` (`GENERAL_QC.md` §5 điểm 6).

Đây là cách đọc phần lớp 2 sẵn có, không phải tiêu chí cảm xúc mới. Có mặt đủ mã mục hay đủ từ khóa không chứng minh vế nào được thực hiện; bằng chứng là sự kiện thiết kế.

Trước khi trả lời xong, chạy `python -B -I tools/gate.py lint-report <run> design-check qc/design-check.md` (chỉ đọc, không niêm phong) và sửa mọi `problem` về hình thức của báo cáo. Không đổi kết luận, mức hay trạng thái chỉ để lint sạch; problem phản ánh một kết luận thật thì giữ kết luận và ghi lý do. Kiểm lại: cùng lệnh với `design-recheck` và file kiểm lại.

## Khi được gửi lại để kiểm lại (bước 4)

Bạn sẽ nhận danh sách chỗ đã sửa và các cụm bị ảnh hưởng. Đọc lại đúng các phần đó trong file (không dựa vào trí nhớ), viết file mới `qc/design-recheck-1.md`: bảng cam kết cho các dòng bạn xét lại; `## Kiểm làm mềm` so `backup-pre-design-fix/` với bản sau ở đúng các chỗ đã sửa (`STATUS_AND_GATES.md` §4); dòng sổ tổn thất / khoảnh khắc yếu / cú đảo chiều nào bị chỗ sửa làm đổi; bảng phát hiện cho mọi mã cũ (`phải sửa` và `cần xác minh` chỉ đóng bằng `đã sửa` / `đã kiểm`; `đã sửa` chỉ khi điều xảy ra trong thiết kế đã đổi; đổi nhãn hoặc thêm câu giải thích không tính; mục lệch DNA chỉ `đã sửa` khi sự kiện thiết kế mới làm đúng vế nguyên văn đã trích, hoặc phần DNA đó đã được bỏ kích hoạt mà DNA cho phép) và mọi phát hiện mới do tác dụng phụ; khối Gate mới. Không chấm lại toàn bộ để đuổi điểm.

## Kiểm có phạm vi (runner gửi lại)

Nếu IDEA, nạp, đích hay thiết kế đổi sau lần duyệt cuối khi chưa sang bước viết, runner gửi lại cho bạn đúng các đoạn đổi. Viết file mới `qc/design-recheck-N.md`: bảng `## Thay đổi sau niêm phong` cho mọi mã đoạn (`STATUS_AND_GATES.md` §6: đánh giá tác động, trích phần chữ đã đổi), bảng phát hiện cho mọi mã bị chạm và mọi mã còn mở (quyết định của chủ dự án theo §1, §7), khối Gate. Không chấm lại toàn bộ.
