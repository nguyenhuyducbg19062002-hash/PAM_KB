# MỤC TIÊU VÀ NGUYÊN TẮC PHÁT TRIỂN PIPELINE

## 1. Mục tiêu

Tạo ra bộ prompt và tài nguyên tham chiếu giúp Seedance sản xuất phim hấp dẫn, dễ hiểu, giàu cảm xúc, có chất lượng kỹ thuật tốt nhất trong giới hạn công nghệ và chi phí.

Các mục tiêu chính:

* Diễn xuất tự nhiên, truyền tải đúng ý nghĩa và cảm xúc.
* Visual Storytelling rõ ràng, hấp dẫn.
* Trung thành với kịch bản.
* Đồng bộ nhân vật, bối cảnh, trang phục, vị trí, hướng, trạng thái và đạo cụ.
* Góc máy, nhịp cắt và âm thanh phục vụ kể chuyện.
* Tối ưu khả năng thực thi của model.
* Giảm tỷ lệ render lỗi, thời gian, chi phí và công việc thủ công.
* Vận hành ổn định trên nhiều kịch bản và thể loại.

Diễn xuất và Visual Storytelling là ưu tiên hàng đầu. Không đánh đổi hai yếu tố này để đạt continuity tuyệt đối. Tuy nhiên, lỗi continuity ảnh hưởng đến logic, khả năng hiểu chuyện và trải nghiệm phải được xử lý.

## 2. Nguyên tắc audit và sửa code

01. Lấy video thực tế làm thước đo. Code chạy đúng, prompt hợp lệ và QC đạt không đồng nghĩa với phim hay. Không tối ưu để vượt qua bài kiểm thử thay vì nâng cao chất lượng video.

02. Sửa nguyên nhân gốc. Xác định đúng lớp chịu trách nhiệm. Phân biệt lỗi pipeline, dữ liệu, ảnh tham chiếu, prompt, provider và giới hạn model. Không vá triệu chứng.

03. Thích nghi với Seedance. Thiết kế pipeline theo khả năng thực tế của model. Không biến giả định chưa kiểm chứng thành quy tắc cứng.

04. Tách dữ liệu nội bộ khỏi prompt. Quản lý nội bộ có thể chi tiết, nhưng prompt chỉ chứa thông tin có giá trị thực thi. Kiểm soát trùng lặp, mâu thuẫn và nguồn dữ liệu có thẩm quyền.

05. Tối ưu khả năng thực thi. Đánh giá đồng thời prompt, ảnh tham chiếu, thời lượng, số shot, hành động, lời thoại, diễn xuất và continuity. Không áp đặt giới hạn cứng về độ dài prompt hoặc số shot khi chưa có bằng chứng.

06. Bảo toàn khả năng sáng tạo. Performance Map cung cấp ý nghĩa diễn xuất; pipeline lựa chọn cách thể hiện. Không áp đặt công thức máy móc, không hardcode theo kịch bản đang test.

07. Ưu tiên đơn giản hóa. Đánh giá giá trị của từng cơ chế. Ưu tiên loại bỏ, hợp nhất hoặc sửa cách triển khai trước khi thêm bước, trường dữ liệu, quy tắc và mã QC mới. Không bảo vệ kiến trúc cũ vì chi phí đã đầu tư.

08. QC phục vụ chất lượng phim. Phân biệt kiểm tra cấu trúc với ngữ nghĩa và chất lượng video. Ưu tiên lỗi có ảnh hưởng thực tế, hạn chế báo động giả. Không lách QC hoặc sửa test chỉ để đạt.

09. Kiểm chứng bằng thực nghiệm. Thử nghiệm có kiểm soát, so sánh trước và sau. Tính đến sự ngẫu nhiên của model. Không kết luận chất lượng video chỉ từ văn bản prompt.

10. Tối ưu hiệu quả sản xuất tổng thể. Đánh giá chất lượng, token, thời gian chạy, ảnh tham chiếu, tỷ lệ render đạt, chi phí render lại và công việc thủ công. Pipeline tự quyết các vấn đề kỹ thuật trong phạm vi được duyệt.

## 3. Phương pháp audit

Phân loại từng cơ chế:

* Hữu ích và hoạt động tốt.
* Cần thiết nhưng triển khai chưa hiệu quả.
* Trùng lặp hoặc dư thừa.
* Gây mâu thuẫn hoặc giảm chất lượng.
* Còn thiếu và có bằng chứng cần bổ sung.
* Giới hạn của model hoặc provider.
* Chưa đủ bằng chứng để kết luận.

Mỗi đề xuất phải có bằng chứng, nguyên nhân gốc, tác động, phương án xử lý, rủi ro và cách kiểm chứng.

Không mặc định audit là tìm thêm lỗi để bổ sung luật.

## 4. Nguyên tắc triển khai

* Tạo checkpoint trước khi sửa.
* Không tự ý mở rộng phạm vi.
* Kiểm tra tác động đến các lớp liên quan.
* Chạy kiểm thử hồi quy và so sánh đầu ra.
* Phân biệt đã triển khai, đã kiểm thử kỹ thuật và đã nghiệm thu video.
* Không tự ý render trả phí, sửa phim khóa hoặc merge main.
* Không tự ý thay đổi yêu cầu sản xuất của Owner, pipeline Writer hoặc DNA thể loại.
* Giữ nguyên các quyết định đã duyệt: AUDIENCE CAPTION và ON SCREEN do AI tạo trực tiếp; SUBTITLE bỏ qua.

Mục tiêu cuối cùng là chất lượng phim và hiệu quả sản xuất, không phải số lượng tính năng, quy tắc hay bài kiểm thử đạt.
