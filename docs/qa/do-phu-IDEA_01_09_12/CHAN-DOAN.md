# Chẩn đoán: prompt thiếu nội dung kịch bản — IDEA_01_09_12 THE QUIET HEIRESS (13/12/2026)

Phim mẫu chạy nhánh Omni ở chế độ KB có sẵn (Word + Excel): 15 tập, 50 cảnh, 163 prompt. Bộ giao: `KET QUA PAM - IDEA_09_12_01`.

## Kết quả đo

| Hạng mục | Kết quả | Cách đo |
|---|---|---|
| Thoại | **377/377 câu đúng nguyên văn (100%)** | code |
| Hành động trong kịch bản có lên prompt | **341/449 beat (76%)**: 108 beat bị thiếu hoặc đổi | 5 agent Sonnet so từng cảnh |
| Chữ trên màn hình (tin nhắn, email, tiêu đề, chú thích) | **24 chỗ thiếu**, 13 chỗ mức nặng | agent |
| Chỉ dẫn diễn xuất trong ngoặc của câu thoại | **58/391 câu bị diễn trái kịch bản (15%)** | agent |
| Prompt tự thêm sự việc | 20 chỗ, phần lớn là cử chỉ nhỏ | agent |

Chi tiết từng chỗ nằm trong các file JSON cạnh file này.

Hai lưu ý khi đọc số liệu:
- Có vài mục "ADDED" do công cụ đo gán nhầm segment vào cảnh, vì một câu thoại lặp ở nhiều cảnh. Các mục đó không phải lỗi.
- Số beat là ước lượng của agent khi đọc kịch bản, không phải số engine đếm.

### Các chỗ thiếu nặng (ví dụ)

- **EP01-S1**: cảnh Thomas ôm eo và hôn Sabrina, cảnh Evelyn mở cửa bước vào. Prompt mở bằng trạng thái "tay Thomas ở eo Sabrina", tức cảnh hôn không xảy ra.
- **EP01-S2**: tin nhắn "MR. WREN, WE'RE READY FOR YOUR SPEECH"; Thomas dắt Sabrina ra cửa; Evelyn đi ra.
- **EP14-S2**: Sabrina tháo dây chuyền, đặt vào tay Evelyn, Evelyn trao cho Lillian. Cả chuỗi trao vật bị mất.
- **EP15-S3**: Maya chạy ra mở cửa, Charles và Lillian đến, cả nhà ôm nhau.
- **EP10-S1**: 2 tin nhắn "MOM — I'm sorry…" / "I love you both. Always." không lên hình.
- **EP10-S2**: vòng tay E.M. bị đổi thành dây chuyền.
- **Diễn xuất**: EP01-S1 "How long?". Kịch bản ghi "giọng gấp, cao dần, mắt đỏ dần"; prompt ghi "low and level as a verdict", và Evelyn quay lưng về máy quay.

## Nguyên nhân

Bước dịch tiếng Việt sang tiếng Anh **không phải nguyên nhân chính**. Đối chiếu EP01-SC01: bản dịch đủ ý. Riêng 1 lỗi phụ: chú thích MONTAGE của EP02-S3 còn nguyên tiếng Việt.

Nội dung rơi ở **bước Claude viết plan** của engine Omni. **Các gate không bắt được**, vì 4 lý do:

1. **Gate `beat-coverage` chỉ kiểm số thứ tự beat**, không kiểm nội dung (`gates.mjs`, dòng 846–897). Một beat là một đoạn hành động 4–6 câu, ví dụ: mở cửa, hôn, dừng lại, buông tay, chỉnh tóc, siết hoa. Cut chỉ cần ghi `beats: [1, 1]` là gate coi beat đó đã có. Phần `action` của cut chỉ tả 1 động tác ("Evelyn stops dead") mà vẫn qua.
2. **Hành động bị đẩy vào `startState` / `blocking`.** Việc lẽ ra phải *xảy ra trên hình* (hôn, dựng biển, ngồi xuống) được viết thành *trạng thái đã có sẵn* lúc mở clip.
3. **Chữ trên màn hình bị né.** Luật chữ (lettering) của engine coi chữ trên hình là rủi ro. Nhiều tin nhắn / email / tiêu đề bị bỏ, hoặc prompt ghi "no lettering", trong khi kịch bản có chữ nguyên văn.
4. **Diễn xuất bị plan viết lại.** Bộ đọc của engine giữ chỉ dẫn trong ngoặc (`beat.parenthetical`), nhưng plan tự viết `dialogueDelivery`. Gate `delivery` chỉ đòi *có* chỉ dẫn, không đòi *khớp* chỉ dẫn của kịch bản.

Thêm một yếu tố: hành động ra / vào ở cuối cảnh hay bị bỏ. Lý do là khung giữ cuối (held end frame) cấm hành động mới, và clip 15 s không đủ chỗ cho cả thoại lẫn hành động.

## Cách sửa (đưa vào app, áp cho cả Omni và Seedance)

1. **Khóa chữ trên màn hình (code, không tốn token)**, giống khóa thoại.
   - Mọi `TEXT:`, `TEXT MESSAGE`, chữ trong ngoặc kép trên điện thoại / màn hình / bìa hồ sơ ở kịch bản phải có **nguyên văn** trong đúng prompt của cảnh đó.
   - Thiếu thì giao Claude sửa plan của segment đó.
2. **Kiểm độ phủ hành động theo câu.**
   - Code tách mỗi beat hành động thành từng câu.
   - Sau PLANS, một lượt Claude (Sonnet) chấm mỗi segment, trả JSON: câu nào có trên hình, câu nào thiếu, câu nào bị đổi.
   - Segment thiếu được giao lại cho bước sửa plan kèm đúng câu thiếu, tối đa 2 vòng.
   - Chế độ KB có sẵn: còn thiếu thì **không giao**; báo đỏ, kèm nguyên văn.
3. **Khóa diễn xuất.**
   - Chỉ dẫn trong ngoặc của kịch bản phải được đưa vào `dialogueDelivery`. Plan được thêm chi tiết, không được nói ngược (chấm cùng lượt ở mục 2).
   - Người nói phải thấy được mặt khi nói câu cảm xúc mạnh.
4. **Luật viết plan cho chế độ KB có sẵn**, thêm vào nhiệm vụ giao worker PLANS:
   - việc xảy ra trong kịch bản phải xảy ra trên hình, không đưa vào startState;
   - chữ trên màn hình ghi nguyên văn;
   - ra / vào cửa cuối cảnh phải có cut riêng;
   - không đủ giờ thì thêm segment, không được bỏ beat.
5. Báo cáo **`KIEM-TRA-DO-PHU.md`** trong `Tài liệu phụ/Kiểm tra` và cột "Độ phủ" trong Excel.
6. Sửa lỗi phụ: dịch nốt dòng MONTAGE CAPTION còn tiếng Việt.

Hệ quả: số segment sẽ tăng (đủ hành động thì cần nhiều giây hơn), nên chi phí render tăng theo.
