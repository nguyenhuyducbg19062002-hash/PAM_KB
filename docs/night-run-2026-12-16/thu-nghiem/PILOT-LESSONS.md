# PILOT LESSONS — leave-her (pilot EP01-S1, ca đêm 16/12)

Pilot viết 3 cách, đều qua mọi gate, chấm mù 3 lượt (6 tiêu chí, /60): **B "neo không gian" 41,3** · A "như brief" 38,0 · C "tối giản" 37,3. B thắng ≥ +2 → mọi cảnh viết theo B. Prompt B không dài hơn A (phần cố định của engine ~7.000 ký tự).

## Cách B (bắt buộc)
- Mỗi cut: `composition` / `cameraPosition` gọi tên ≥ 1 mốc cố định của nơi đó, kèm phía khung (bếp: cửa sổ + bồn rửa có khung ảnh trên bậu, bàn sồi dưới đèn đồng, cửa hiên, tủ chén xanh; xưởng: cửa kho đôi, bàn thợ có ngăn kéo dưới đèn treo, ghế bập bênh trên tấm phủ, bảng treo dụng cụ; hiên: ba bậc, cửa bếp + đèn lồng, xích đu).
- Cận mặt: ghi thứ ở phía sau mặt + ánh sáng đêm/bình minh của cảnh. Chỉ nhắc mưa/kính tối khi khung có cửa sổ hoặc cửa mở; trong nhà không có "rainy night" sau lưng tủ.
- Cut 2 người: mỗi người có phía khung + hướng mặt. Mỗi cut một hành động chính (2–3 s = một động tác tay).
- Đạo cụ luôn kèm chỗ + trạng thái (phong bì niêm / đã xé; tấm séc nguyên / xé đôi; tờ giấy gấp / mở; nhẫn trên tay / trên bàn / trong túi áo Jonah; khung ảnh trên bậu / úp trên bàn / trong tay Walter).
- Cut không thoại: một phản ứng đọc được (mắt, hơi thở, tay), không chỉ "buồn".

## Sửa từ chấm mù (áp cho mọi cảnh)
- `composition` và `action` của cùng cut không được mâu thuẫn (composition không tả kết quả mà action còn đang làm).
- Một câu thoại không chạy sang cut cận mặt nhìn thẳng của người khác (rủi ro người nghe nhép môi). Cắt sang người nghe sau khi câu dứt, hoặc người nghe ở cỡ trung/rộng/quay lưng.
- `@PROP-RING` có trong mọi cut thấy bàn tay trái của Elena khi nhẫn đang đeo (S1; S2 tới lúc tháo; S6 từ lúc đeo lại) — ảnh nhân vật không có nhẫn.
- Không lặp một vật hai chỗ trong cùng cut ("bàn ở dưới khung" và "bàn giữa khung").
- Câu ghi đúng 1 lần mỗi chi tiết; đọc lại prompt `SHOW_PROMPT` tìm cụm lặp / câu cụt do bước rút gọn (vd "small green stone gold with its small green stone") và viết lại field nguồn.

## Segment chuyển cảnh
- E01-12 (S2, cửa kho đóng → tối đen): khung cố định trên cửa kho đôi khép lại, ánh đèn trong xưởng hẹp dần thành một vệt rồi tắt hẳn.
- E01-30 (S6, "Cut to black."): giữ mặt Elena, tay đeo nhẫn ở miệng, ánh bình minh rút dần tới tối hẳn. Không cảnh mới, không người mới.
- S3 cả cảnh không thoại: kể bằng tay (vết nhẫn, ngón cái trên nét chữ, lòng bàn tay áp cửa) + hơi thở.

## Gate hay vướng (đỡ mất lượt)
`intent` / `dialogueIntent` cần động từ hành ngôn (accuses, presses, refuses…); câu hai vế cần chữ báo chỗ đổi giọng ("then"); giọng nhỏ phải nêu mục đích; mỗi phản ứng có từ chỉ biểu cảm; ≤ 1 tic cơ thể mỗi segment; cấm "flat", "still"; nhấn giọng ≤ 3 từ; "ring finger" vướng `identity-profile-leak`; cut có người đi lại không dùng setup có tên (dùng `setup: 'new'` + view); thời lượng giữ cuối khóa theo `planning/all-segments.json`.
