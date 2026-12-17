# Render thử 17/12 — THE WINDOW BOOTH

Mục đích: một kịch bản chạy qua PAM (engine Omni) rồi Studio_tool (Flow, omi-1.2) ra video ổn, sau khi bản LEAVE HER render lỗi.

## Lỗi của LEAVE HER (10 clip đầu, anh render 17/12 sáng)
- Bố trí phòng bị dựng lại sau mỗi cú cắt (cửa sổ, cửa, bàn đổi chỗ); clip 002 bếp đêm thành ban ngày.
- Tư thế nhảy (đang ngồi → đứng, clip 003); hành động bị bỏ (xé phong bì, clip 008).
- Gốc: 3 bối cảnh, 4 nhân vật đi lại nhiều, đạo cụ có chữ và thao tác tay khó, mỗi clip 4–6 cú cắt.

## Cách viết kịch bản để render ổn (đã kiểm bằng render thật)
- 1 bối cảnh, ban ngày, ánh sáng không đổi; vài mốc lớn dễ giữ (dãy cửa sổ, quầy, cửa kính).
- 2 nhân vật khác hẳn nhau (tuổi, giới, màu áo); sau khi vào thì ngồi yên đối diện tới hết.
- Đạo cụ đơn giản, không có chữ; thao tác tay đơn giản (đặt, đẩy, đưa).
- Engine cắt ~1 cú/beat: muốn ít cú cắt thì viết ít dòng hành động hơn cho mỗi đoạn.

## Kết quả
- Engine: 8 segment × 15s, 28/28 gate, flow_contract ĐẠT (`--expect 8`).
- Studio_tool: 7 ảnh tham chiếu (Banana Pro) + 8 clip omi-1.2, 0 lỗi, mỗi clip 15,04s, đều có tiếng.
- Kiểm khung hình (1 hình/giây, cả 8 clip): cùng một quán, cùng ánh sáng ban ngày, chỗ ngồi giữ nguyên bên trái/phải, trang phục giữ nguyên, các hành động trong kịch bản đều có (đặt chìa khóa, xoay mũ, đẩy chìa khóa lại, đẩy đĩa bánh, đưa nĩa).
- Còn sót (nhỏ): clip 007 cú qua vai cuối — áo Ray ở tiền cảnh tối như màu đen; vị trí mũ/chìa khóa xê dịch vài cm giữa các cú. Lời thoại chưa nghe kiểm từng chữ.
- Video: `D:\Dev\PAM-render\the-window-booth\Videos\001–008.mp4`, phim ghép `THE-WINDOW-BOOTH-full.mp4` (120s). Không đưa video vào git.
