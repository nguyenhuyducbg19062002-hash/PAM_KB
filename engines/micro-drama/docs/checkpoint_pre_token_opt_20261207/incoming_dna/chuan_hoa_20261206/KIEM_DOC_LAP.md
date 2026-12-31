# Kiểm độc lập — tích hợp 6 DNA (chuan_hoa_20261206)

**Kết luận: Đạt** — không có mục phải sửa. Có 2 mục nên để chủ dự án quyết (F1, F2) và vài mục ghi nhận.

Phạm vi so: `DNA moi\` (bản mới của chủ dự án) ↔ `chuan_hoa_20261206\out\` (bản tích hợp); `_goc_truoc_dong_bo_20261205\` ↔ `genres\<GENRE>\` (phép đồng bộ 05/12). Cách làm: `git diff --no-index` và so từng dòng bằng Python (difflib). Mọi khối khác nhau giữa bản mới và bản tích hợp được đối chiếu với các khối khác nhau giữa bản gốc và bản đồng bộ. Ký tự xuống dòng, BOM và byte cuối file của bản tích hợp giống bản mới ở cả 6 file (BCQB dùng CRLF, 5 file kia dùng LF).

## Bảng phát hiện

| Mã | File (out) | Vị trí | Mô tả | Mức |
|---|---|---|---|---|
| F1 | DI_NANG, HE_THONG, XUYEN_KHONG, TRUNG_SINH | DN dòng 4 và 8; HT dòng 4, 6, 10; XK dòng 4 và 6; TS dòng 4, 6, 12 | Cùng một số phiên bản có hai nghĩa. Dòng trạng thái của chủ dự án nói phần nền "giữ nguyên" (DN: "giữ nguyên toàn bộ phần 0–IX"; HT: "không thay đổi 3C, 12A, 11R hoặc các phần nội dung 0–IX của V1.1"; XK: "giữ nguyên nền tảng V1.1 (Phần 0–IX)"; TS: "giữ nguyên nền tảng V1.3"). Dòng `Đồng bộ` ngay cạnh lại ghi các thay đổi của 05/12 trong chính các phần đó (bảng ranh giới V.3/I.4; TS có thêm mục I.4 và mã R1–R8). TS còn giữ dòng `**Trạng thái:** V1.3 —` trong file V1.4. Mâu thuẫn này nằm ở mô tả lịch sử phiên bản, không ở nguyên lý; người làm không được tự sửa câu của chủ dự án. | Ghi nhận — chủ dự án quyết |
| F2 | SINH_TON_TAN_THE | dòng 339 (Phần VI) | Danh sách "phiên bản chuẩn làm thẩm quyền" vẫn ghi `BATCONG_QUABAO_DNA_V1.2`, trong khi gói này đưa vào BCQB V1.3. Lỗi này có sẵn trong bản đồng bộ 05/12 và cả bản mới, không do phép tích hợp gây ra. Nếu cập nhật thì đó là một thao tác mới, cần chủ dự án duyệt. | Nên sửa (chủ dự án quyết) |
| F3 | SINH_TON_TAN_THE | dòng 441–495 | Vì Visual được chuyển xuống Phần XI nên phần ghi chú phiên bản (X) và câu kết "**Tự do về cách tạo cảm xúc — không thỏa hiệp về chất lượng cảm xúc.**" giờ nằm trước Visual, không còn ở cuối file. Ở Phần IX, thứ tự hai mục con ngược với bản mới (IX.2 Mức độ hỗ trợ, IX.3 Nguồn hình ảnh). Nội dung giống từng byte. EDITS.txt đã khai. | Ghi nhận |
| F4 | BATCONG_QUABAO | dòng 33 (cùng hàng Tầng 1) | Ô định nghĩa cùng hàng vẫn viết theo phạm vi toàn bộ: "Nếu thiếu, tác phẩm sẽ mất hoàn toàn chất Micro Drama." Chủ dự án chỉ duyệt đổi một câu nên không sửa câu này là đúng. Báo để chủ dự án biết. | Ghi nhận |
| F5 | tất cả | manifest/adapter trong `genres\` | Chưa thuộc phạm vi gói `out\`, nhưng sẽ cần làm khi đưa vào `genres\`. Số dòng trong manifest sẽ lệch. Các phần mới (ST XI, DN X, HT X, XK X, TS IX, BCQB Phần III) chưa có mã trong manifest. `genres\BATCONG_QUABAO\` vẫn trỏ V1.2. Tiêu đề V–X, IX.1 và IX.2 của ST trong bản tích hợp vẫn khớp nguyên văn với manifest hiện có. | Ghi nhận |
| F6 | DI_NANG, XUYEN_KHONG | — | EDITS.txt không nhắc hai file này. Kiểm thấy cả hai chỉ khác bản mới ở đúng các khối của phép đồng bộ 05/12, áp lại nguyên văn. Không có thay đổi nào ngoài khai báo. | Ghi nhận |

## 1. Nội dung bản mới có mặt nguyên văn không

**Có.** Mọi dòng của bản mới đều có mặt nguyên văn trong bản tích hợp, trừ ba loại dòng sau:
- (a) Dòng mà phép đồng bộ 05/12 đã thay. Đó là các dòng giống bản gốc, chủ dự án không sửa (C1–C3 in đậm thành tiêu đề `####`, ô mô tả trong bảng ranh giới, danh sách phiên bản ở ST Phần VI).
- (b) Tiêu đề phần và câu dẫn chiếu "Phần …" ở ST đã khai trong EDITS.
- (c) Câu phạm vi BCQB.

Toàn bộ Visual Storytelling có đủ và giống từng byte: BCQB Phần III, DN Phần X, HT Phần X, XK Phần X, TS Phần IX. ST: khối Visual 40 dòng ở Phần XI so khớp tuyệt đối với khối ở Phần V của bản mới. Các dòng và đoạn mới của chủ dự án cũng còn nguyên:
- DN dòng 4 "**Cập nhật V1.2 (05/12/2026):** Bổ sung phần X…";
- HT dòng 4 (Trạng thái V1.2) cùng hai đoạn "**Phạm vi hiệu chỉnh V1.1 (lịch sử):**" và "**Phạm vi V1.2:**";
- ST dòng 4 (Trạng thái), dòng 22 (đoạn VS01/VS02), 0.2 (ba gạch đầu dòng mới), Phần IX.3 (bảng nguồn hình ảnh), ghi chú V1.2 ở Phần X;
- TS dòng 12 ("Bản V1.4 giữ nguyên nền tảng V1.3 và bổ sung Visual Storytelling ở Phần IX.") và dòng 21 (nguồn Visual);
- XK dòng 4 (Trạng thái V1.2).

Ngoài các dẫn chiếu ở ST (mục 3), không thiếu chỗ nào và không có chữ nào khác.

## 2. Chỗ khác nằm ngoài (a) và (b)

**Không có.** Theo từng file:
- DN, XK: chỉ có các khối đồng bộ (DN: dòng Đồng bộ, C1–C3, hai ô bảng V.3; XK: dòng Đồng bộ, bảng I.4, Phần VI).
- HT: chỉ có các khối đồng bộ. Dòng tiêu đề và dòng `# KẾT THÚC … V1.2` thì bản mới đã có sẵn.
- TS: một khối gồm tiêu đề `###`→`##` cùng dòng Trạng thái và dòng Đồng bộ (EDITS "xung đột 1"), cộng các khối đồng bộ còn lại (R1–R8, I.4). Câu ở dòng 12 lấy theo bản mới (EDITS "xung đột 2"). Câu này bao trùm nội dung của câu đồng bộ ("TRUNG_SINH_DNA_V1.4").
- ST: các khối đồng bộ (C1–C3 và danh sách ở VI), tiêu đề phụ lấy theo bản mới, cùng các thao tác dời và đánh số đã khai.
- BCQB: chỉ dòng 37.

## 3. Đánh giá từng thao tác trong EDITS.txt

Tất cả chỉ là hình thức hoặc dẫn chiếu, không đổi nghĩa, nguyên lý hay nội dung nghiên cứu. Riêng BCQB là đổi phạm vi, đã được duyệt.
- HT xung đột 1 và 2; TS xung đột 1 và 2; ST xung đột 1: đều giữ nguyên văn câu của chủ dự án và chỉ thêm dòng Đồng bộ đã duyệt. Hệ quả duy nhất là chỗ mô tả lịch sử phiên bản không khớp nhau (F1).
- ST dời Visual xuống XI và giữ số V–X: đúng mục đích. Ngoài manifest, cách này còn giữ đúng hai dẫn chiếu sang ST nằm trong TS I.4 (bản đồng bộ), dòng 49 và 53: "(SINH_TON_TAN_THE_DNA, Phần VI)". Theo cách đánh số của bản mới, "Phần VI" sẽ là Giải phẫu, tức trỏ sai.
- Kiểm mọi dẫn chiếu "Phần …" trong ST tích hợp:
  - dòng 6 "danh sách phiên bản chuẩn ở Phần VI" → VI Ranh giới: đúng;
  - dòng 16 "Dùng mã ST01–ST11 tại Phần IX" → IX.1 Danh mục: đúng (bản mới: "Phần X" = Bản đồ nguồn);
  - dòng 22 "nguồn hình ảnh VS01 và VS02 tại Phần IX" → IX.3: đúng;
  - dòng 109 "phối hợp theo Phần VI" → Ranh giới: đúng (bản mới: VII = Ranh giới);
  - dòng 270 "Phần V minh họa cách phân tích" → Giải phẫu: đúng (bản mới: VI).

  Ba dòng 16, 109 và 270 nay giống từng byte với bản gốc. Không còn dẫn chiếu nào tới "Phần V" (Visual) hay "Phần XI" (ghi chú) theo số mới. Không tìm thấy dẫn chiếu sai.
- ST IX: giữ IX.2 = "Mức độ hỗ trợ…" (khớp manifest) và đưa bảng nguồn mới thành IX.3. Chỉ đổi thứ tự, nội dung giữ nguyên (F3).

## 4. Câu phạm vi BCQB

Bản mới: "Mọi kịch bản Micro Drama đều phải vận hành dựa trên các đòn bẩy này." Bản tích hợp: "Mọi kịch bản Micro Drama thuộc thể loại Bất công – Quả báo đều phải vận hành dựa trên các đòn bẩy này, ở mức tương ứng với vai trò của DNA này trong phim."

Câu mới đúng hai ý đã duyệt: thu phạm vi về thể loại và gắn với vai trò DNA. "BẮT BUỘC TUÂN THỦ" và năm đòn bẩy giữ nguyên. Tên "Bất công – Quả báo" dùng đúng tên trong bảng mô tả chuẩn. Chữ "ở mức" chỉ diễn đạt lại ý "tương ứng vai trò", không thêm điều kiện mới. Không bớt nghĩa nào khác. Ô cùng hàng xem F4.

## 5. Xung đột nội dung thực sự

**Không có mâu thuẫn ở nguyên lý.** Các ranh giới với DNA khác mà phần Visual của chủ dự án viết đều khớp với định nghĩa đồng bộ:
- HT X.3: "Hệ thống sở hữu ý nghĩa gắn với cơ chế điều phối";
- DN X.3: "Hệ thống có thể cấp hoặc nâng cấp";
- ST XI.3 và XK X: phân biệt Hệ thống/Dị năng với lớp riêng của từng thể loại.

Không câu nào dùng lại mô tả cũ đã bị phép đồng bộ thay ("nhiệm vụ, phần thưởng, chỉ số"; "hiểm họa, thiếu hụt").

Chỉ còn hai điểm, đều ở lớp mô tả trạng thái và phiên bản, cần chủ dự án quyết: F1 (một số phiên bản mang hai nghĩa, câu "giữ nguyên 0–IX" đặt cạnh dòng Đồng bộ) và F2 (BCQB V1.2 trong danh sách thẩm quyền của ST).
