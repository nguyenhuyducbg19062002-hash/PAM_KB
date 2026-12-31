# Bước 0 — Nạp IDEA và DNA

**Mục đích:** biết chắc truyện này thuộc thể loại nào, DNA nào được nạp với vai trò gì, IDEA đã khóa gì và để mở gì. Không thiết kế truyện ở bước này, không đọc toàn văn DNA.

## Làm gì

1. Lưu IDEA nguyên văn vào `input.md` (nếu chưa có). Dòng lệnh kiểu `/run --through outline` trong IDEA chỉ là định dạng.
2. **Xác định DNA và vai trò** (`WORKFLOW.md` §1b). Nhận diện trước, không nạp sâu:
   - Đọc danh mục `python -B -I tools/dna.py catalog` (mục "Nhận diện" của từng adapter). Lọc ra các DNA có động cơ thật sự xuất hiện trong IDEA.
   - Với mỗi ứng viên, đọc **phép thử bản sắc nguyên văn** của chính DNA đó: `python -B -I tools/dna.py identity <MÃ> …`. Vai trò do phép thử của DNA quyết, không do tên gọi hay mô típ bề mặt.
   - IDEA (hoặc chủ dự án) ghi `GENRE: <MÃ>` → đó là DNA chính. Ghi `DNA-ROLE: <MÃ> <vai trò>` → theo đúng dòng đó.
   - Không ghi → DNA chính là DNA mang nguồn kỳ vọng lớn nhất xuyên suốt phim: điều người xem chờ ở hook, ở phần giữa và ở kết, xét bằng phép thử của chính các DNA (`WORKFLOW.md` §1b). Thể loại của riêng hook hay riêng câu kết không tự quyết; cân cả phần giữa của IDEA và tên phim. Mỗi thể loại khác qua phép thử ở mức chi phối → `co-dominant`; chỉ một vài chức năng của nó phục vụ truyện → `supporting`; bỏ hẳn nó mà gần như không mất chức năng → `shell` (không nạp). Định nghĩa và phép bỏ hẳn: `WORKFLOW.md` §1b; thay yếu tố đó bằng một biến thể khác của cùng thể loại (một vụ án khác, một tai họa khác) không chứng minh lớp vỏ. Mặc định tối ưu là ít DNA đồng chi phối nhất mà vẫn giữ trọn lời hứa của IDEA; số lượng do phép thử quyết, không có trần cứng. Hai DNA cùng đủ tư cách làm DNA chính: chọn DNA có nguồn kỳ vọng xuyên suốt lớn hơn làm chính, DNA kia làm `co-dominant` (cốt lõi và lời hứa riêng của cả hai đều giữ), ghi lý do. Không dừng vì điều này.
   - Mã cũ hay tên ngắn được chuyển theo bảng `aliases` của registry (ví dụ `SINH_TON`). Thể loại chưa có DNA (`known_without_dna` của registry) mà động cơ có trong IDEA: xếp vai trò như mọi thể loại, **trước khi** xét có DNA hay không; bảng vai trò ghi kết quả của phép bỏ hẳn. Chính hoặc đồng chi phối → ghi đúng mã đó (`GENRE:` hay `DNA-ROLE:`; không chọn DNA gần giống, không hạ vai trò); công cụ sẽ dừng ở mục 3. Bổ trợ hay lớp vỏ → không nạp, không ghi dòng `DNA-ROLE:`; chức năng nó góp xử lý dưới các DNA đã nạp.
   - Chỉ hỏi chủ dự án khi muốn giữ trọn IDEA thì phải đổi một điều IDEA hay chủ dự án đã ghi rõ (ví dụ IDEA ghi `GENRE:` mà phép thử cho thấy DNA đó chỉ là lớp vỏ).
3. Chạy `python -B -I tools/dna.py resolve <MÃ>` cho DNA chính và mỗi DNA `co-dominant`/`supporting`.
   - Mã 0: ghi đường dẫn, mã băm, dòng đầu từng file vào `run.json` và `00-intake.md`. Lượt chạy mới: `run.json` có thêm `"performance_map": 1`, `"mechanics": 1`, `"started": "<thời điểm ISO>"` và, khi có DNA khác DNA chính, `"dna_roles"` (chế độ tự động: runner ghi). Các dấu này phân biệt phim mới (Performance Map, `workflow/PERFORMANCE_MAP.md`; hồ sơ cơ chế, thẻ 01 mục 2b) với lượt chạy cũ.
   - Mã 3 (thể loại chưa có DNA), 4 (mã lạ), 5 (pack hỏng): **dừng toàn bộ workflow**, báo nguyên văn thông báo của công cụ cho chủ dự án. Không dùng DNA khác, không chạy "tạm" không DNA.
4. Thời lượng đích: lấy từ IDEA; không có thì 30–40 phút và ghi rõ là mặc định.

## Đầu ra: `00-intake.md` (ngắn)

- Dòng đầu `GENRE: <MÃ DNA chính>`, dòng hai `TARGET: <a>-<b>`, rồi một dòng `DNA-ROLE: <MÃ> <co-dominant|supporting|shell>` cho mỗi DNA khác (máy đọc các dòng này).
- **DNA và vai trò:** bảng `| DNA | Vai trò | Căn cứ trong IDEA | Phép thử (mã mục, kết quả) |`, mỗi DNA ứng viên một dòng, kể cả DNA bị loại hay xếp lớp vỏ và vì sao; cách xác định (IDEA ghi / suy ra); file đã nạp và mã băm.
- **Lời hứa cảm xúc** IDEA đưa ra, bằng lời của IDEA: người xem sẽ muốn gì, chờ gì.
- **Đã khóa:** những gì IDEA ghi rõ (khoảnh khắc bắt buộc, kết cục, ai làm bước nào, CẤM). Ghi đúng ý IDEA, không thêm. Thứ tự IDEA kể các sự việc là thứ tự kể, không phải thứ tự cảnh đã khóa, trừ khi IDEA ghi rõ thứ tự đó là bắt buộc.
- **Để mở:** những gì IDEA không nói. Đây là chỗ các bước sau được sáng tạo; không coi là ô trống phải lấp ngay.
- **Mâu thuẫn hoặc điểm mờ** trong IDEA (nếu có) và cách xử lý: sửa được bằng cách đọc kỹ IDEA thì ghi; phải đổi điều IDEA đã ghi thì dừng hỏi.
- **Thời lượng đích.**

IDEA ngắn là hợp lệ. Không bắt IDEA có sẵn nhân vật phụ, twist, cảnh hay kết quả chi tiết.

## Phần thể loại

Đọc mục "Bước 0" trong `ADAPTER.md` của từng DNA được nạp (`tools/dna.py catalog` in sẵn phần nhận diện) và làm theo.
