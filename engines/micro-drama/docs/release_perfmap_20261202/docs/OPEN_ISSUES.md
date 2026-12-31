# Vấn đề chưa giải quyết và quyết định chờ chủ dự án

## A. Quyết định của chủ dự án

| # | Câu hỏi | Vì sao cần chủ dự án |
|---|---|---|
| D1 | Có duyệt `genres/BATCONG_QUABAO/ADAPTER.md` không? | Adapter do tôi viết. Nó chỉ trỏ tới mục DNA, nhưng cách chọn và cách diễn đạt câu hỏi vẫn là một lớp diễn giải. Cần chủ dự án xác nhận nó không làm nhẹ DNA |
| D2 | Có giữ QC V1.4 nguyên văn làm chuẩn lớp 2 của Bất công – Quả báo không? | Chuẩn này viết cho dòng truyện này nhưng kèm cả phần trung lập. Lớp 1 trích lại phần trung lập. Nếu sau này sửa QC thì phải cập nhật mã băm trong manifest |
| D3 | IDEA lai (ví dụ trùng sinh + báo thù): một DNA chính, hay cho nạp hai DNA? | Hiện workflow chỉ nạp một DNA. Chọn thể loại theo dòng `GENRE:` hoặc theo động cơ chính. Nạp hai DNA cần luật ưu tiên khi hai DNA mâu thuẫn |
| D4 | idea005 (IDEA ngắn) dừng ở cổng thiết kế với mục O10 còn mở (Julian nói "A carjacker did us a favor", tức biết điều hắn không thể biết; lỗi phát sinh từ chính bản sửa O3) | Theo luật một vòng sửa: dừng, hỏi chủ dự án. Có hai lựa chọn: sửa O10 rồi gửi người kiểm xem lại, hoặc bỏ lượt này |
| D5 | Có chuyển workflow mới thành bản sản xuất không, và khi nào? | Chưa được duyệt nên không thay thế workflow đang dùng. Bằng chứng mới gồm 2 cặp, mỗi cặp 2 lượt đọc mù (xem TEST_REPORT) |
| D6 | Model và chi phí | Mỗi lượt chạy đầy đủ tốn khoảng $35–40 trên Opus 5.5 effort high, chạy 80–90 phút. Chưa thử model rẻ hơn |
| D7 | QC sau ba phép thử mù 22/11: đã áp hướng 1, 3, 4, 7. Còn chờ quyết: hướng 2 (thoại bản lề "ai biết gì" không được bác bằng G8), 5 (hai lượt QC độc lập hoặc lượt phản biện, khoảng +$4 mỗi kịch bản), 6 (đưa kiểu "người khác làm thay" / "thua quá ngắn" về thiết kế) | Bằng chứng: `D:\MICRO_DRAMA_QCBLIND_20261122_HARNESS\REPORT.md`; thay đổi: `docs/QC_AUDIT_20261122.md` §5. Chưa chạy QC nào với bản đã sửa |
| D8 | Cơ chế gắn DNA theo tập (22/11, `docs/DNA_APPLICATION_AUDIT_20261122.md`): duyệt ADAPTER C/D/E mới (chỉ trỏ mã mục, bản cũ ở `docs/ADAPTER_BCQB_before_20261122.md`)? Chạy thử một lượt mới tới bước 5? Đọc DNA-06.1 (nhân vật chính chặt điểm tựa) ở ADAPTER F.4 thế nào? DNA-02.2 (đám đông hùa) là tùy chọn hay bước của module? | Chưa có lượt model nào dùng cơ chế mới; 67/67 test chỉ chứng minh trích đoạn tới đúng tập |
| D9 | **Đã quyết 22/11/2026**: P1–P4, W1, W2 và ba điểm ADAPTER được duyệt, áp thành DNA V1.2 (`docs/DNA_V1.2_SYNC_20261122.md`). Câu hỏi gốc: đối chiếu DNA ở QC thiết kế (22/11, `docs/DNA_CONFORMANCE_QC_20261122.md`): duyệt P1–P4 (`docs/DNA_PROPOSALS_20261122.md`: ai chặt điểm tựa; đám đông của DNA-02 vào DNA; Tầng 1 và module; vai trò bảy mục của module); W1 (bỏ ba câu cho thiết kế tự ghi lệch DNA là "lựa chọn": thẻ 01, ADAPTER C.9, E); W2 (mở rộng sang thẻ 07). Câu hỏi F.4 và DNA-02.2 của D8 đã chuyển vào đây | QC chỉ áp nguyên văn và ghi `cần xác minh` ở chỗ DNA chưa rõ; chưa chạy lại bước 3 trên r020 nên chưa biết người kiểm mới có bắt được thật không. Sau V1.2: chưa có lượt model nào chạy trên V1.2 |

## B. Giới hạn kỹ thuật đã biết

1. **Nguồn gốc báo cáo ở chế độ tương tác yếu hơn chế độ tự động.** Ở chế độ tự động, runner niêm phong ngay sau lượt của người kiểm. Ở chế độ tương tác, `gate.py` không dựng lại tác giả từ log Claude Code như `pipeline_gate.py` làm. Người viết có thể sửa báo cáo *trước khi* seal mà không bị phát hiện. Muốn chặn được thì cần thêm phép kiểm log.
2. **Cổng thiết kế "cũ" sau vòng sửa kịch bản.** Vòng sửa kịch bản được phép cập nhật file thiết kế cho khớp (bước 8.2), nên `check --gate design` chạy sau đó báo QC đã cũ. Cổng thiết kế chỉ có nghĩa tại thời điểm bắt đầu viết tập (log runner ghi lại). Có thể sửa bằng cách cho cổng thiết kế "đóng sổ" khi bước 5 bắt đầu.
3. **Bước sửa không chạy được công cụ đo thời lượng.** Người viết không có Bash; runner chạy `gate.py runtime` sau vòng sửa, nhưng FIX-LOG của người viết ghi "chưa chạy lại". Đây chỉ là chênh lệch trong báo cáo, không ảnh hưởng số đo.
4. **`lint-shared` chỉ bắt thuật ngữ trong danh sách.** Một luật thể loại diễn đạt bằng từ trung lập vẫn lọt. Hiện chỉ có đọc người mới bắt được.
5. **Đọc mù không gỡ hết dấu vết định dạng.** Kịch bản cũ có dấu `:` sau tên nhân vật và chú thích `*(…)*`. Người đọc không biết bản nào thuộc quy trình nào, nhưng có thể nhận ra hai bản đến từ hai nguồn khác nhau.
6. **Thời lượng vẫn là giả định** (90 / 200 từ mỗi phút). Bản mới nằm sát trần 40 phút, chưa đo bằng đọc diễn hay bản dựng.
7. **Kiểm nạp file chỉ tự động ở chế độ runner** (22/11/2026). `tools/readcheck.py` chứng minh từ transcript rằng DNA và chuẩn kiểm đã được đọc trọn, đúng phiên bản; ở chế độ tương tác (Agent trong phiên) chưa có bước gọi nó. Xem `docs/QC_AUDIT_20261122.md`.

## C. Vấn đề chất lượng còn mở (có bằng chứng)

1. **Người khác làm thay ở cú lật.** Người đọc mù idea010 (lượt sb-ad03e313) chỉ ra: cú sụp quyết định của Paige (tập 15–16) xảy ra khi Avery vắng mặt. Cả kiểm thiết kế lẫn QC kịch bản của workflow mới đều không bắt lỗi này. Đây là kiểu lỗi đã thấy ở v0.1 (Wedding) và ở S/ (idea014). Workflow mới chưa giải quyết được nó.
1b. **Đoạn giữa nặng thủ tục, thắng nhờ điều khoản** (idea015 tập 15–17; cả hai người đọc mù đều nêu). Bản cũ của `S/` có luật "程序不替代人"; workflow mới để luật đó cho DNA. DNA V1.1 xếp "vật chứng giấy trắng mực đen" vào Tầng 2 và không cấm thắng bằng giấy tờ, nên adapter cũng không cấm. Cần chủ dự án quyết: có thêm vào adapter câu hỏi "cú thắng có dựa vào thủ tục hơn là hành vi của người không" (QC V1.4 §10 đã có ý này) hay không.
1c. **Người kiểm vẫn tự cho qua ở kiểm lại.** idea015 R9 (Tessa im lặng trước lời vu khống, người khác bào chữa thay; đây là tác dụng phụ của bản sửa) được xếp `lựa chọn sáng tạo`, kèm lý do. Lý do có thể đúng, nhưng đây đúng là kiểu thoát ra mà T0/V0.3 đã ghi nhận.
2. **QC vẫn là cùng một mô hình tự chấm.** Bằng chứng cũ (T0, V0.3) cho thấy thêm luật không làm người kiểm bắt nhiều lỗi lõi hơn. Workflow mới thay đổi *thứ tự đọc*, bắt buộc nêu 3 khoảnh khắc yếu nhất, và có kiểm thiết kế. Trong 3 lượt chạy, người kiểm thiết kế bắt được nhiều lỗi tầng thiết kế (ngân sách cao trào chia lệch, cam kết chỉ có trên nhãn, nhân vật biết điều chưa biết). Nhưng chưa chạy được bộ lỗi chuẩn (T0) với brief mới, nên không có con số x/8 để so.
3. **File thiết kế dài** (khoảng 9.500–10.600 từ, dài hơn chính kịch bản). Thoại viết sẵn trong thiết kế ít, nhưng chưa đo tỷ lệ chép nguyên văn thiết kế → kịch bản như audit idea014 đã làm.
4. **Chưa kiểm với thể loại thứ hai thật.** Việc cách ly chỉ được chứng minh bằng một pack giả trong test, cộng với việc dừng đúng ở thể loại chưa có DNA.
5. **n nhỏ.** 2 IDEA × 1 lượt mỗi bên, người đọc cùng model với người viết. Chưa có người xem thật, chưa có video.
6. **Performance Map (02/12/2026) — chưa xác minh** (chi tiết: `docs/PERFORMANCE_MAP_ACCEPTANCE_20261202.md`):
   - Runner headless chạy trọn một phim có Map: chưa chạy. Đường đi của runner chỉ được kiểm bằng test với mô hình giả lập; lượt thử dùng agent tương tác.
   - Tỷ lệ độ dài trên toàn phim: chưa đo. Cụm thử Ep10–14 dày đối đầu cho Map ≈70–78% số từ của tập; ngưỡng mềm giữ ~120 từ/cảnh, ~35% toàn phim (chủ dự án, 02/12/2026) cho tới khi có số liệu toàn phim.
   - Chi phí thực tế: chưa đo cùng thước với lô viết cũ; chỉ có ước tính (~+5–7% token đầu ra mỗi lô).
   - Hiệu quả diễn xuất trên video: chưa có video.
   - Người viết AI lập Map cho mọi cảnh trong cụm thử; tính chọn lọc trên toàn phim chưa biết. `POWER` và `EXIT` là chỗ sai nhiều nhất, chỉ người kiểm bắt được.
