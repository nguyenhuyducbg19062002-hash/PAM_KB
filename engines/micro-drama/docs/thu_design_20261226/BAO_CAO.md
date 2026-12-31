# Thử hai thay đổi ở Design và Cổng 1 trên IDEA 118, 26/12/2026

**Kết luận: không đạt tiêu chuẩn đã chốt, không triển khai.** Bản mới kéo người xem hơn nhưng kém cảm xúc hơn, tổng thể hòa 2/2. Kết quả chỉ là sơ bộ vì đối chứng không tương đương hoàn toàn.

## Đối chứng
Bản Writer r118 cũ cùng model, effort (medium), IDEA, bản nạp, DNA và thẻ cũ. Khác: viết trong phiên tương tác, người viết đã đọc thẻ kiểm, sổ dấu vân tay và tập của r116. Tôi mở nhánh đối chứng chạy lại bằng runner (C); nó qua cổng thiết kế, nhưng viết tập và so mù sẽ đưa tổng lên khoảng 16 USD, vượt trần, nên dừng ở đó. Việc đổi đối chứng được ghi trong `TIEU_CHUAN.md` trước mọi phiên so mù.

## Kết quả (4 phiên mù: 2 Opus, 2 Sonnet, đảo thứ tự)
| Tiêu chuẩn | Kết quả | Đạt |
|---|---|---|
| Thắng tổng thể >= 3/4 | 2/4 (Opus chọn mới, Sonnet chọn cũ) | Không |
| >= 2 phiên thắng ghi "rõ" | 0, cả bốn ghi "nhẹ" | Không |
| >= 3/4 nghiêng bản mới ở "muốn xem tiếp" | 4/4 | Có |
| Không lỗi nặng chỉ có ở bản mới | Không có; 1 lỗi vừa (Ep4/13, lời xin làm thêm ba năm bị bỏ lửng) | Có |
| <= 33 phút; nếu quá 30 thì không dài hơn bản cũ | 31,9 so với 31,4 | Không |

Các mặt khác: sức hấp dẫn 4/4 bản mới; thỏa mãn 4/4 bản mới; cảm xúc 4/4 bản cũ; logic 3 bản cũ, 1 ngang.

## Từng thay đổi có tác dụng gì
- **Ba phương án thành ba chuỗi sự kiện (thẻ 01): có tác dụng thật.** Ba hướng khác nhau rõ, phương án chọn lấy sự kiện từ hai hướng kia. Người chấm nêu Daniel nghe mẹ xin làm thêm ba năm rồi vẫn bấm YES, Ray lỡ miệng nói đúng số tiền, câu "Was this you?" quay lại ở cuối.
- **Cái mất:** bí mật mẹ giả chữ bố trên thẻ quà, "I need the car, kid", bóc chữ khỏi xe van. Người chấm nói bản mới "nhiều cơ chế chồng chéo", Helen gần như không có lỗi. Đây đúng là rủi ro Owner đã cảnh báo: thêm cơ chế không đồng nghĩa hay hơn.
- **Cổng 1 (thẻ 03): chưa thấy tác dụng.** Cả nhánh mới lẫn nhánh thẻ cũ chạy lại đều chỉ có một mục phải sửa, đều là nhân quả (G4). Người kiểm mới làm đúng thứ tự, đối chiếu ba phương án sau cùng, nhưng không ghi thiếu hụt sức hút hay cảm xúc nào, trong khi cả bốn phiên mù đều thấy bản mới kém cảm xúc.
- Cổng cuối của nhánh mới: `OPEN (design) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none`.

## Chi phí (USD quy đổi)
Nhánh mới: Design tới cổng 5,09, Writer 2,77. Nhánh đối chứng tới cổng 4,44. So mù 0,77, soát lỗi 0,48. Tổng ghi nhận 13,55; một phiên soát lỗi bị ngắt giữa chừng không báo chi phí. Trần 15.
Ước tính 11 USD ban đầu giả định dùng lại đối chứng cũ.

## Giới hạn
Một phim, một lần chạy mỗi bên, người chấm là Claude, bản trước Script QC, chưa có video. Chưa phân biệt được phần mất cảm xúc do thẻ mới hay do ngẫu nhiên.

## File
`GUI_CHATGPT_CAP_118.md` (cặp ẩn danh), `KHOA_CAP_118.json` (không gửi), `01-design.diff`, `03-design-check.diff`, `ban_luu/`. Lab: `D:\MICRO_DRAMA_LAB_DS_20261226`.

## ChatGPT chấm chéo (26/12/2026, sau khi mở khóa)
Chọn bản thẻ mới, mức "nhẹ". Sức hấp dẫn, muốn xem tiếp, thỏa mãn: bản thẻ mới. Cảm xúc, logic: bản r118 cũ. Không nêu lỗi nặng. Theo quy tắc đã báo trước (chỉ hơn "nhẹ" thì dừng): dừng cách sửa này, giữ nguyên production.
