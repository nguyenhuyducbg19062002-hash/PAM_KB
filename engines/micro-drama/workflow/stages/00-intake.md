# Bước 0 — Nạp IDEA và DNA

**Mục đích:** biết chắc IDEA đã khóa gì, để mở gì, sức hút của nó nằm ở đâu, và DNA nào mang phim này. Không thiết kế truyện ở bước này. IDEA là nguồn duy nhất của truyện: không lấy từ DNA một mô típ, một cao trào hay một cái kết nào để lấp chỗ IDEA chưa nói.

## Làm gì, đúng thứ tự

1. **Đọc IDEA** (lưu nguyên văn vào `input.md` nếu chưa có) khi chưa mở bất cứ phần DNA nào. Dòng lệnh kiểu `/run --through outline` trong IDEA chỉ là định dạng.
2. **Ghi IDEA LOCKS và IDEA OPEN FIELDS** vào `00-intake.md` (cấu trúc ở dưới). Chỉ ghi điều IDEA nói, trích lời IDEA khi câu chữ quan trọng. Thứ tự IDEA kể không phải thứ tự cảnh đã khóa, trừ khi IDEA ghi rõ.
3. **Sau đó mới chạy** `python -B -I tools/dna.py catalog <run>`. Lệnh đọc lựa chọn DNA ghi trong IDEA (dòng `DNA:` hay dòng tiêu đề của IDEA LAB, tên file DNA, `GENRE:`) và chỉ in phần còn phải đọc: IDEA chọn `NONE` thì không in DNA nào; IDEA nêu đích danh DNA thì chỉ in phép thử của các DNA đó; IDEA không nói thì in phép thử của mọi DNA. Không mở phần nào khác của DNA.
4. **Chọn vai trò** theo phần dưới, rồi `python -B -I tools/dna.py resolve <MÃ>` cho từng DNA được chọn. Mã thoát khác 0: dừng, báo nguyên văn thông báo của công cụ. Không thay bằng DNA khác. Ghi xong `00-intake.md`, chạy `python -B -I tools/dna.py choice <run>`: lệch lựa chọn của IDEA thì sửa lại.
5. Thời lượng đích: lấy từ IDEA; không có thì 30–40 phút, ghi rõ là mặc định.

## Vai trò DNA

**Giữ lựa chọn của IDEA.** IDEA chọn `NONE`: ghi `GENRE: NONE`, không thêm DNA nào, không đọc DNA để tham khảo. IDEA đã ghi `GENRE:` hoặc `DNA-ROLE:`: giữ đúng DNA và vai trò ở dòng đó. Phép thử nghiêng rõ sang hướng khác thì vẫn giữ hai loại khóa này và ghi một câu ở `## CHƯA QUYẾT`. IDEA chỉ nêu tên DNA (dòng `DNA:`, tiêu đề của IDEA LAB): vai trò chính thức do bước này quyết. Main lấy trong các DNA đó, không thêm DNA ngoài; DNA nào không có vai trò thật thì không ghi vai trò và nêu lý do ở `## DNA ROLES`.

Vai trò do phép thử của chính DNA quyết, không do tên gọi, bối cảnh hay mô típ bề mặt:

- **main** (nhiều nhất một): bỏ động cơ của DNA này đi thì điều người xem chờ mất theo.
- **co-dominant** (thường không có, hiếm khi quá một): không giữ câu hỏi trung tâm, nhưng thêm một lời hứa hấp dẫn chạy suốt phim.
- **supporting**: góp vào vài chỗ một hành động, lựa chọn, tình huống, cảm xúc hay hệ quả khác đi.
- Còn lại: không ghi. Bối cảnh, nghề nghiệp hay một mô típ đơn lẻ không phải vai trò.

**Hai DNA tranh vai trò chính:** hỏi cơ chế nào sinh ra nhân quả của phim, và cơ chế nào giữ được câu hỏi trung tâm khi bỏ cơ chế kia. DNA giữ được là chính; DNA kia nhiều nhất là co-dominant. Không cộng CORE của hai DNA.

**IDEA không nói và không DNA nào là chính:** ghi `GENRE: NONE` kèm lý do. Không chọn DNA gần nhất cho có. IDEA ghi đích danh một thể loại chưa có DNA thì dừng theo thông báo của `resolve`.

## Đầu ra: `00-intake.md` (ngắn, không bảng dài, không điểm số)

Đầu file là các dòng máy đọc: `GENRE: <MÃ DNA chính>` hoặc `GENRE: NONE`; `TARGET: <a>-<b>`; một dòng `DNA-ROLE: <MÃ> <co-dominant|supporting>` cho mỗi DNA khác.

- `## IDEA LOCKS`: premise; **sức hút IDEA hứa**: loại cảm xúc, ở cường độ nào, những phần thưởng và khoảnh khắc IDEA đã nêu (trích); Central Question, Protagonist Goal và Story Engine **nếu IDEA đã nói**; opening, climax, victory, ending nào IDEA đã khóa (kèm câu trích); factual assumptions (luật, quyền sở hữu, chuyên môn, thời hạn… mà truyện dựa vào); những điều không được đổi.
- `## IDEA OPEN FIELDS`: những điều trong danh sách trên mà IDEA chưa quyết, mỗi điều ghi `OPEN FOR STORY DESIGN`. IDEA không có Story Engine thì ghi đúng như vậy; bước này không chọn hộ và không gợi ý.
- `## DNA ROLES`: mỗi DNA được chọn một dòng: vai trò, câu IDEA làm căn cứ, nó hứa hay góp điều gì cho phim này. `NONE`: một dòng ghi IDEA chọn hay vì sao.
- `## CHƯA QUYẾT`: mâu thuẫn hoặc điểm mờ trong IDEA. Đọc kỹ mà gỡ được thì ghi cách hiểu; phải đổi điều IDEA đã ghi thì dừng, hỏi chủ dự án.

IDEA ngắn là hợp lệ. Chế độ tương tác: ghi thêm `run.json` (DNA, vai trò, đường dẫn và mã băm từ `resolve`, `"started": "<thời điểm ISO>"`, `"mechanics": 1`); chế độ tự động: runner ghi.
