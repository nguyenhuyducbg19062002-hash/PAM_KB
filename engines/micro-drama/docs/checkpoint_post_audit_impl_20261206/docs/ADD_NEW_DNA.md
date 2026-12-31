# Bổ sung DNA cho một thể loại mới (không sửa workflow chung)

Ví dụ: thêm `TRUNG_SINH`. Không file nào trong `workflow/`, `tools/` hay `CLAUDE.md` cần sửa.

## 1. Điều kiện trước

- DNA của thể loại đã được **chủ dự án duyệt** (một file tài liệu, như `BATCONG_QUABAO_DNA_V1.2.md`). Không tự viết DNA cho thể loại chưa có tài liệu.
- Biết chuẩn QC lớp 2 của thể loại: một chuẩn riêng đã duyệt, hoặc ghi rõ "chưa có — chỉ dùng lớp 1 + bảng DNA". **Không** mượn thang A–F hay chuẩn QC của thể loại khác (chuẩn QC V1.4 tự ghi: với truyện không hợp thang của nó thì báo giới hạn, không tự đổi trọng số).

## 2. Các bước

1. Tạo `genres/<MÃ>/` và chép **nguyên byte** file DNA đã duyệt (và chuẩn QC lớp 2 nếu có) vào đó. Không sửa nội dung.
2. Chép `genres/_TEMPLATE/manifest.json` và `genres/_TEMPLATE/ADAPTER.md` vào `genres/<MÃ>/`, rồi điền:
   - `manifest.json`: `id`, `name`, `dna_version`, `approved: true` (chỉ khi chủ dự án đã duyệt), `files` với `sha256` của từng file đã chép (`python -c "import hashlib,sys;print(hashlib.sha256(open(sys.argv[1],'rb').read()).hexdigest())" <file>`), `first_line` của chuẩn QC nếu có; `load_at` (thường giữ như mẫu: người viết không nạp chuẩn QC); `shared_lint_terms`: các thuật ngữ đặc thù của thể loại, không được xuất hiện trong workflow chung. `sections` (chỉ mục mục của DNA: mã, cấp, số dòng, dòng tiêu đề nguyên văn; DNA viết bằng tiêu đề `#` thì sinh bằng `python -B -I tools/dna.py index genres/<MÃ>/<file>`), `identity` (mã mục phép thử bản sắc: bước 0 và người kiểm đọc trước khi nạp sâu), `tier_summary` (mã mục phân tầng và phối hợp: điều DNA bổ trợ cần để biết phần nào bắt buộc), Nên thêm và `bind_always.write` (mục DNA tự ghi là áp mọi nơi): nhờ đó thiết kế trỏ mục bằng mã, bảng tập gắn mục cho từng tập (cột `DNA (mục)`), và runner dán nguyên văn đúng các mục đó vào lời giao việc của bước viết/sửa (`tools/dna.py sections|excerpt|bind`). Thiếu `sections` vẫn chạy được, nhưng bước viết chỉ có bản đọc toàn văn.
   - `ADAPTER.md`: mỗi bước dùng chung (0, 1, 2, 5, kiểm thiết kế, QC kịch bản) trỏ tới mục nào của DNA và phải quyết định gì; cách phân loại phát hiện lớp 2; điều kiện chặn lớp 2 (lấy nguyên văn từ chuẩn của thể loại). Adapter **chỉ trỏ và hỏi**, không tóm tắt hay làm nhẹ DNA. Nếu DNA có phân tầng bắt buộc / thường gặp / tùy chọn, adapter giữ đúng ranh giới đó.
3. Trong `genres/registry.json`: chuyển mã từ `known_without_dna` sang `genres` (`"<MÃ>": {"name": …, "manifest": "<MÃ>/manifest.json"}`).
4. Kiểm:
   ```
   python -B -I tools/dna.py resolve <MÃ>
   python -B -I tools/dna.py lint-shared
   python -B -I tools/dna.py sections <MÃ>      # nếu có chỉ mục
   python -B -I -m unittest discover -s tests -v
   ```
   `resolve` phải trả mã 0; `lint-shared` phải OK (nếu báo thuật ngữ của thể loại mới nằm trong workflow chung, sửa workflow chung cho trung lập, không xóa thuật ngữ khỏi danh sách lint).
5. Chạy thử một IDEA của thể loại đó tới cổng thiết kế: `python -B -I tools/run.py <slug> --idea <file> --until design`. Đọc `00-intake.md` (đúng mã, đúng file đã nạp) và mục `## DNA` của `01-story-design.md` (quyết định của DNA có nằm trong cụm và chuỗi lượt không).

## 3. Cách ly giữa các thể loại

- `tools/dna.py stage-files <run> <bước>` chỉ trả file của các DNA trong bảng vai trò của lượt chạy; DNA ngoài bảng không bao giờ được nạp. Test `test_second_genre_is_isolated` và `MultiDna` kiểm điều này.
- Luật của thể loại chỉ nằm trong pack của nó. `lint-shared` chặn thuật ngữ của **mọi** pack đã đăng ký trong `workflow/` và `CLAUDE.md`.
- Một IDEA lai (ví dụ trùng sinh + báo thù): bước 0 xếp vai trò bằng phép thử của chính các DNA (`WORKFLOW.md` §1b): một DNA chính, DNA đồng chi phối, bổ trợ, lớp vỏ. Chủ dự án có thể khóa bằng `GENRE:` / `DNA-ROLE:` trong IDEA. Pack mới không cần khai báo gì thêm cho vai trò; muốn đổi bảng nạp mặc định của một vai trò thì thêm `role_load` vào manifest.

## 4. Đổi phiên bản DNA đã có

Chép file mới vào pack, cập nhật `sha256`, `dna_version`, rà lại `ADAPTER.md` theo số mục mới. Mã băm cũ không khớp thì `dna.py` từ chối chạy (mã 5), nên không thể vô tình chạy trên bản DNA chưa duyệt.
