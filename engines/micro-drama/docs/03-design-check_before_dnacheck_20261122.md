# Bước 3 — Kiểm thiết kế độc lập (người kiểm mới)

Bạn là người kiểm độc lập. Bạn không viết truyện này và không sửa file nào của truyện. Bạn tự viết báo cáo của mình vào `qc/design-check.md` (công cụ Write). Trả lời bằng tiếng Việt.

## Đọc, theo đúng thứ tự

1. `input.md` (IDEA) và `00-intake.md`.
2. Trong `01-story-design.md`: bảng cụm, chuỗi lượt, phân bố thông tin, cách thắng; rồi toàn bộ `02-episode-plan.md`; rồi `characters.md`. **Chưa** đọc mục `## DNA` và bảng `## IDEA Commitments` của người viết.
3. Chuẩn kiểm: `workflow/qc/GENERAL_QC.md`, `workflow/qc/STATUS_AND_GATES.md`, và các file thể loại (`tools/dna.py files <MÃ> design_check`: DNA toàn văn, chuẩn QC lớp 2 toàn văn, `ADAPTER.md`). Đọc trọn từng file; nếu công cụ đọc cắt file, đọc tiếp bằng offset cho tới hết.
4. Lập bảng cam kết của riêng bạn từ IDEA và nội dung thiết kế.
5. Sau đó mới đọc mục `## DNA` và bảng cam kết của người viết, đối chiếu từng nhãn với nội dung. Bước đối chiếu này chỉ được **thêm** phát hiện hoặc **nâng** mức, không hạ mức điều bạn đã thấy ở bước 2–4.

Không có lời tự đánh giá nào của người viết được đưa cho bạn; nếu thấy, bỏ qua.

## Báo cáo `qc/design-check.md`

1. Dòng đầu: dòng đầu nguyên văn của từng file chuẩn bạn đã đọc.
2. `## Bản đồ lời hứa` (`GENERAL_QC.md` §0 bước 3), viết trước mọi phần chấm; rồi `## Sổ tổn thất và mong chờ` (§0 bước 3b) dựng từ các sự kiện thiết kế đã định.
3. `## Khoảnh khắc yếu và mạnh` (§0 bước 4): bảng 3 khoảnh khắc yếu nhất, rồi 3 mạnh nhất (cụm/tập).
4. Lớp 1: G1–G8 theo `GENERAL_QC.md` §1–2, có bằng chứng; `## Cú đảo chiều` (§1b) dựng từ chuỗi lượt đã thiết kế.
5. Lớp 2: đúng phần "Kiểm thiết kế" trong `ADAPTER.md`.
6. Bảng cam kết (cột theo `GENERAL_QC.md` §4).
7. Trả lời (a) thiết kế có thực hiện lời hứa không; (b) đủ dữ liệu để viết tập chưa.
8. Bảng phát hiện (mã O1, O2…) và khối Gate theo `STATUS_AND_GATES.md`. Mọi khoảnh khắc yếu ở mục 3, mọi dòng sổ `một phần` / `bỏ quên`, mọi phép kiểm đảo chiều không `đạt` phải có mã trong bảng (lỗi, hoặc lý do không phải lỗi). Mục `kiểm ở bước sau` chỉ giao cho bước 5–7 (thường là QC kịch bản), có `Phép kiểm:`, `Tiêu chí:`, `Vì sao bước này không đo được:`; không giao thẳng cho storyboard/video (`STATUS_AND_GATES.md` §1 "Chuyển bước").

Mỗi `phải sửa` ghi: cụm/tập, bằng chứng (hành động/lượt có hoặc thiếu trong thiết kế), `Hụt:` cơ chế DNA / cam kết / lời hứa nào chưa được thực hiện và vì sao, tác động lên người xem, cách sửa tối thiểu đúng tầng, `Tác dụng phụ:` của cách sửa đó (`GENERAL_QC.md` §5). Không đề xuất làm mềm khi không có căn cứ (§5 điểm 3). Lỗi thiết kế (nhân vật trung tâm bị động ở bước ngoặt, cụm lặp đứng yên, cú lật thiếu cơ sở, ngân sách không đủ chỗ cho cụm quyết định, cam kết bị mất) là việc của thiết kế, không được ghi "để khi viết tập".

## Khi được gửi lại để kiểm lại (bước 4)

Bạn sẽ nhận danh sách chỗ đã sửa và các cụm bị ảnh hưởng. Đọc lại đúng các phần đó trong file (không dựa vào trí nhớ), viết file mới `qc/design-recheck-1.md`: bảng cam kết cho các dòng bạn xét lại; `## Kiểm làm mềm` so `backup-pre-design-fix/` với bản sau ở đúng các chỗ đã sửa (`STATUS_AND_GATES.md` §4); dòng sổ tổn thất / khoảnh khắc yếu / cú đảo chiều nào bị chỗ sửa làm đổi; bảng phát hiện cho mọi mã cũ (`phải sửa` và `cần xác minh` chỉ đóng bằng `đã sửa` / `đã kiểm`; `đã sửa` chỉ khi điều xảy ra trong thiết kế đã đổi; đổi nhãn hoặc thêm câu giải thích không tính) và mọi phát hiện mới do tác dụng phụ; khối Gate mới. Không chấm lại toàn bộ để đuổi điểm.
