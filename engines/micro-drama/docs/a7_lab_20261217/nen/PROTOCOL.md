# A7 lab: giao thức, ghi TRƯỚC khi có đầu ra của Director

- Nền: bản sao cây làm việc Seedance (HEAD + P5 chưa commit, xem seedance-base.txt, seedance-P5-uncommitted.diff).
- Mọi nhánh mới (A, B, A-r045) dùng cùng sổ tay trung tính, cùng mã, cùng lời giao việc, cùng model claude-sonnet-5-5 (model của r045).
- A/B: cùng references, cùng Contract, cùng kịch bản và hồ sơ. Khác duy nhất: brief của B có thêm một dòng chỉ tới view Director V2 (3.1 + 3.3 + 3.5) của DNA chính, chép nguyên văn.
- A/C: C là rhythm.json + shots.json lịch sử của r045, dựng lại prompt bằng cùng compiler để chỉ còn khác phần Director. Tham khảo, không phải phép thử kiểm soát (khác DNA, khác sổ tay, khác lượng cảnh mỗi phiên, khác ngày chạy).
- Mỗi nhánh mỗi cảnh chạy MỘT lần. Không chạy lại vì kết quả không như ý; chỉ chạy lại nếu phiên hỏng kỹ thuật, và ghi rõ.
- Cặp: P1 EP01-S3; P1 EP11-S1 + EP11-S3 (cao trào mở cửa xả); P1 EP12-S1; P2 EP01-S3; P2 EP08-S1; r045 EP07-S2; r045 EP09-S2.
- Hai người đọc mới cho mỗi cặp (claude-opus-5-5, phiên riêng, không công cụ, không biết nhánh, không biết mục đích). Nhãn X/Y ngẫu nhiên theo cặp, người đọc 2 nhận thứ tự đảo.
- Quyết định: lỗi đổi nội dung hoặc suy giảm nghiêm trọng ở cao trào không được bù bằng số cảnh thắng. Tương đương thì chọn A. B hơn rõ thì truy thông tin cụ thể trong view tạo ra lợi thế, và nó đã có trong kịch bản / hồ sơ / Scene Intent chưa.
