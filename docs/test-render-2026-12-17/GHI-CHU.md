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

## Vòng 2 — sửa vị trí nhân vật (anh báo lỗi vị trí)
Kiểm từng cú (1 khung/cú, so với prompt) thấy 4 lỗi ở bản 1:
- 001 (0–2.5s): Nora ngồi quay lưng về cửa ra vào, các cú sau lại nhìn ra cửa.
- 003 (6–9s) và 005 (0–5s): cận Nora lật phía — vai Ray ở mép phải, Nora nhìn sang phải (cảnh rộng Ray luôn bên trái).
- 007 (10–13s): cú qua vai, áo nâu của Ray ra màu đen.

Nguyên nhân: cú cận nào có hướng nhìn "frame left/right of the lens" thì đúng; cú chỉ ghi "nhìn xuống cốc" thì model tự chọn phía và chọn sai. Prompt còn ghi "cửa sổ sau lưng" cho cả hai người (không thể cùng đúng).

Sửa trong plan (không sửa engine): mọi cận Nora ghi "nửa phải khung, quay về bên trái nơi Ray ngồi ngoài khung, cửa sổ bên trái khung"; hướng nhìn luôn có "frame left"; cảnh mở ghi rõ nhìn từ phía cửa ra vào; cú qua vai của 007 đổi thành cú hai người ngang bàn (gate cấm tả lại tóc/áo nhân vật trong prompt). Engine 28/28, contract ĐẠT, chỉ 5 prompt đổi (1, 2, 3, 5, 7).

Render lại 5 clip đó: kiểm từng cú — Ray luôn bên trái, Nora luôn bên phải, cận ai cũng nhìn đúng về phía người kia, áo Ray đúng màu. Phim ghép: `THE-WINDOW-BOOTH-full-v2.mp4`; bản 1 giữ ở `Videos-v1/`.

**Luật rút ra cho plan:** mỗi cú cận/đơn phải ghi người đó nằm nửa nào của khung, quay về phía nào, người kia ở ngoài khung phía nào, và hướng nhìn luôn kèm "frame left/right of the lens" — kể cả khi nhân vật nhìn xuống đồ vật.

## THE LAST BUS (anh render 17/12) — lỗi lật phía trong xe
Cú nhìn qua kính chắn gió từ phía trước (tài xế hiện bên PHẢI khung) trộn với cú từ phía sau/bên hông (tài xế bên TRÁI) → hai anh em đổi phía liên tục. Lỗi do kịch bản ghi "WIDE SHOT - Through the windshield". **Luật:** trong xe chỉ chọn MỘT hướng máy cho cả cảnh (hoặc luôn từ trước kính, hoặc luôn từ trong ca-bin nhìn ra trước), không trộn.

## IDEA 38 — viết lại 4 clip đầu cho Flow Omni
Prompt gốc (pipeline Seedance): clip 24–30s (Flow chỉ nhận ≤15s), 9–11 cú/clip, cú cận ghi "at Adrian's eye line" không nói trái/phải, chữ chồng lên hình, cảnh xưởng dùng ảnh Nicole mặc váy cưới.
`idea38/make_idea38_test.py` viết lại EP01-S1-A, EP01-S2-A/B/C thành 9 prompt (8–15s, 2–5 cú, 2,3–3,5 nghìn ký tự):
- khối FIXED STAGING mỗi prompt: ai đứng đâu, máy luôn ở phía khách → Nicole luôn trái, Adrian luôn phải; cận ai cũng ghi nửa khung + hướng nhìn;
- tách hồi tưởng xưởng (đèn đêm / ngày 2029) khỏi đám cưới; xưởng dùng ảnh CHAR-NICOLE@everyday, CHAR-ADRIAN@studio;
- bỏ 3 chữ chồng hình (thêm khi dựng); chữ trong cảnh giữ ngắn (THE BRIDE — BY ADRIAN VALE, CARTER, chương trình cưới).
Thư mục render: `D:\Dev\PAM-render\idea38-test\` (Studio_tool quét: đọc được, không lỗi).
