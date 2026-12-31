# Tiêu chuẩn chốt trước khi chạy, 26/12/2026

Phim: r110, r113, r118. Trần chi phí: 30 USD (dừng cứng). Phiên cách ly: thư mục ngoài repo, không công cụ, không CLAUDE.md, không bộ nhớ.

**Lượt đọc** (trên draft-1/viewer, Sonnet 5.6, effort high). Mỗi phim 3 phiên B hiện tại (nguyên văn thẻ 07a) và 3 phiên B hai lượt: nhận từng tập một, trả lời rồi mới nhận tập sau; viết báo cáo khán giả; cuối cùng nhận nguyên văn câu hỏi B.

**Lỗi nhân quả đã biết** (lấy từ bảng QC cũ và audit, không do phép thử này tìm ra): r110 R3 R4 R6 R13 R14 R15; r113 R1 R13 R15 R16 R17; r118 R8, Ep12, Ep14. Tổng 14, mỗi nhánh 42 cơ hội. Người chấm mới, báo cáo ẩn nhánh và xáo thứ tự.

**Cửa 1, giữ năng lực nhân quả:** tỷ lệ bắt của lượt lý do trong B hai lượt không thấp hơn B hiện tại quá 10 điểm phần trăm.

**Rewrite** (Opus): từ bản hiện hành, chỉ dựa vào báo cáo khán giả của phiên số 1 (production chỉ có một phiên), tối đa 3 điểm, được phép không sửa, không đổi Blueprint, độ dài lệch tối đa 2%.

**Cửa 2, giá trị thật:** mỗi phim 8 phiên so mù trọn kịch bản, 4 Opus và 4 Sonnet, mỗi thứ tự một nửa. Đạt khi bản sửa thắng >=6/8 ở ít nhất 2/3 phim, không phim nào thua >=5/8, tổng phiếu thắng >=2/3 số phiếu có chọn, và lượt soát riêng không thấy lỗi mới nặng.

Không đạt cửa 2: không đề xuất đưa vai khán giả vào production, dù tìm được nhiều phát hiện. Đạt cả hai: mới bàn nhánh đối chứng "Rewrite thêm một lần không cần khán giả".

## Nhánh đối chứng, chốt sau khi cửa 2 đạt 24/24, trước khi chạy
Rewrite cùng lệnh, cùng model, cùng trần ba điểm và 2%, bỏ báo cáo khán giả. So mù bản có khán giả với bản không khán giả: mỗi phim 4 phiên (2 Opus, 2 Sonnet, mỗi thứ tự một nửa). Khán giả có giá trị riêng khi thắng >=8/12 và thắng đa số ở >=2/3 phim. Không đạt: phần được là do lượt viết lại, không phải do người đọc khán giả.
