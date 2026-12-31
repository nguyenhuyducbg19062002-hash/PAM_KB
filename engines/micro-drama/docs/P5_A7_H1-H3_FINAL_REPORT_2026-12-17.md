# Báo cáo tổng hợp P5, A7, H1, H2, H3 (17/12/2026)

**Kết quả:** cả năm hạng mục đã commit riêng, test đạt. Không push, không render, không gọi AI, không triển khai A8, không bật DNA V2 cho production.

## 1. Commit

| Mục | Repo | Hash | Phạm vi |
|---|---|---|---|
| P5 | Seedance | `3de4fe937fb03be510a9452ee5d5a16ae35f1d46` | 8 file, +208/−49 |
| A7 | Seedance | `8d1f348786e8e54ddf771afb90f2fcf8567b2851` | 13 file, +52/−227, trùng mã băm bản đã nghiệm thu |
| H2 | Seedance | `fa9cf51dc4fed7a9dd000b79782a2a8ad0d83734` | 2 file, +9/−1 |
| H1 | Writer | `be361c2660da38a3ba3b4369ca06ab01ba26e0ba` | 2 file, +29 |
| H3 (1/2) | Writer | `515f06d1ce68981773c85d7a8c47f526a4ce39b1` | 4 file, +120/−4 |
| H3 (2/2) | Seedance | `495cd248c95913d7d238642c4c3b5e4536cf4e71` | 8 file, +123/−11 |

Hai commit H3 cần nhau: Writer ghi bản ghi, Seedance đọc nó. Commit Seedance ghi mã của commit Writer.

**Trạng thái hai repo**
- Seedance: `D:\Seedance25-Pipeline`, nhánh `cut-rhythm-fix`, HEAD `495cd248`. Không còn file được theo dõi nào đang sửa.
- Writer: `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`, nhánh `refactor/story-dna-v2`, HEAD `515f06d`. Không còn file được theo dõi nào đang sửa.
- Tài liệu báo cáo trong `docs\` và dữ liệu phim vẫn chưa đưa vào git.

## 2. Đã giải quyết

**H2. "BACK IN THE ATTIC".** Thêm "BACK IN" cạnh "BACK TO" trong danh sách chỉ dẫn hình ảnh. P2 nguyên bản đọc được. Kết quả đọc của 25 kịch bản cũ không đổi. Dòng "TÊN: lời" sai dạng vẫn bị chặn.

**H1. Thoại sai định dạng.** Lệnh `gate.py runtime` sẵn có nay nêu tên dòng thoại khâu video không đọc được; người viết thấy ngay sau mỗi lô.
- Bắt đúng dòng 327 của P1. Không báo dòng nào trong 25 kịch bản cuối.
- So với bộ đọc thật của Seedance trên 23.231 dòng thoại: không lệch dòng nào.
- Ở bản tập của hai phim cũ (r030, r031) có 3 dòng bị báo. Đó là sai dạng thật, không phải báo oan.
- Chỉ là cảnh báo, không đóng cổng. Chưa sửa dữ liệu P1.

**H3. Toàn vẹn bàn giao.**
- **Writer:** `assemble` xóa bản ghi cũ trước, rồi chỉ ghi `handover.json` khi hai cổng mở và các file đúng bản niêm phong. Bản ghi gồm mã băm của kịch bản, hồ sơ nhân vật và mọi file mà hai cổng đã chấm.
- **Seedance:** `init` tính mã băm đúng những byte nó chép vào phim, và kiểm cả các file đã niêm phong. Lệch hoặc thiếu thì dừng, không tạo thư mục phim.

| Tình huống | Kết quả |
|---|---|
| Bàn giao hợp lệ (lượt V2 thật) | Nạp được, ghi nguồn đã xác thực |
| Sửa kịch bản sau niêm phong | Dừng, nêu tên file |
| Sửa `characters.md` sau niêm phong | Dừng, nêu tên file |
| Thiếu `handover.json` | Dừng |
| Cổng đóng lại, bản ghi cũ còn nằm đó | Dừng ở Seedance; `assemble` lần sau xóa bản ghi |
| Bản ghi của lượt chạy khác | Dừng |
| Kịch bản lượt này, nhân vật lượt khác | Dừng |
| Writer V2 xin đi lối phim cũ hoặc kịch bản ngoài | Dừng, kể cả khi có lời Owner |
| Xóa dòng nguồn gốc, xóa bản ghi, hoặc xóa cả hai | Dừng |
| Chép kịch bản V2 ra ngoài, hoặc dùng bản trong `export\` | Dừng |
| Phim cũ, kịch bản ngoài, không có lời Owner | Dừng |
| Phim cũ, kịch bản ngoài, có lời Owner | Nạp được; lưu nguyên văn lời Owner và cảnh báo |

Một tác dụng phụ phát hiện khi kiểm và đã sửa trước khi commit: chạy `assemble` trên phim DNA V1 sẽ gắn nhãn V2 lên phim cũ. Nay phim V1 ghép ra giống hệt trước (kiểm trên 4 phim).

## 3. Test và hồi quy

| Kiểm tra | Kết quả |
|---|---|
| Test Seedance | 271 sau A7 → 272 sau H2 → **276 sau H3**, 0 lỗi |
| Test Writer | 249 sau H1 → **254 sau H3**, 0 lỗi |
| Phim 45 biên dịch lại trên bản sao | 65 prompt và 700 file xuất giống từng byte so với A7 |
| Phim đã nạp trước đây | Không bị kiểm lại; thư mục phim 45 thật không đổi byte nào |
| `runtime` trên 34 lượt chạy cũ | 32 giống hệt; 2 lượt có thêm đúng dòng cảnh báo mới |

Các đính chính đã ghi trong commit A7: phim 45 theo hiện trạng ra 64/65 phân đoạn vì `EP14-S2-A` còn chờ làm lại; 65/65 chỉ có trên bản sao đã chấp nhận phân đoạn đó; mốc cắt `EP08-S1`; `GENRE: NONE` mới chứng minh đường chạy kỹ thuật.

## 4. Giới hạn của kiểm tra mã băm

- Bắt được file bị sửa, lẫn lượt chạy, hoặc chưa niêm phong. Không chống được người cố ý viết lại cả bản ghi.
- Code không chứng minh được ai đã gõ lời xác nhận của Owner. Quy tắc cấm AI tự viết lời đó nằm trong `CLAUDE.md`, `AGENTS.md` và skill.
- Kịch bản V2 bị xóa sạch mọi dấu vết rồi được Owner xác nhận là "nguồn ngoài" thì máy không nhận ra. P1 và P2 trong `docs\a6_acceptance_20261217\` đang ở dạng không dấu vết này.
- Đổi tên thư mục lượt chạy sau khi ghép thì phải chạy `assemble` lại.

## 5. Hệ quả Owner cần biết

- **Phim production hiện nay** viết trên bản `checkpoint-post-p4-20261215` (DNA V1), bản đó không sinh `handover.json`. Từ nay mỗi phim như vậy cần lời xác nhận của Owner khi nạp vào Seedance.
- `genres\DNA INDEX.md` vẫn ghi "Writer và Seedance cùng đọc file này". Câu đó không còn đúng sau A7. Tôi không sửa vì thư mục `genres\` bị khóa.

## 6. Bảo lưu chưa được kiểm chứng

- **P5:** chưa có ảnh hay video làm từ prompt mới; chưa AI nào dùng chỉ dẫn thiết kế ảnh mới trong phim thật.
- **A7:** chưa chứng minh riêng tác dụng của sổ tay trung tính, độ lặp lại, hay chất lượng video. Không tuyên bố phương án A tốt hơn.
- **A6, A6.1:** bảo lưu giữ nguyên, gồm việc QC chưa đạt yêu cầu phát hiện vấn đề sức hút.
- **H1, H3:** chưa chạy trong một phim viết mới từ đầu tới cuối.

## 7. Sẵn sàng sang A8

**Về kỹ thuật: đủ để lập kế hoạch A8.** Chưa đủ để kết luận về chất lượng; đó là việc A8 phải trả lời.

| Đầu vào có thể dùng | Trạng thái |
|---|---|
| P2, *The Summer of the Lake Queen* | Sẵn sàng. Kịch bản và nhân vật trùng bản Owner đã nhận; bàn giao hợp lệ; nạp được vào Seedance (42 cảnh, 213 câu thoại) trên bản sao |
| P1, *The Woman Who Cried Flood* | Cần sửa một dòng thoại ở tập 4 qua Writer, kiểm lại và niêm phong lại |
| IDEA mới | Cần Owner quyết cách chạy V2 thử; V2 chưa bật cho production |

**Cần quyết trong kế hoạch A8**
1. Dùng P2, P1 hay IDEA mới, và phạm vi render.
2. **Chỗ lưu hai lượt chạy gốc: đã xong, và đính chính.** Bản trước của báo cáo này nói hồ sơ niêm phong chỉ nằm trong thư mục tạm. Điều đó sai: `D:\MICRO_DRAMA_DNA_TEST_LOGS\A6_ACCEPT_20261217\` đã có bản sao đầy đủ. Kho lưu trữ riêng, đã đối chiếu từng file: `D:\MICRO_DRAMA_ARCHIVE\A6_P1_P2_20261217\`. Bản có bàn giao hợp lệ: `runs\a6-flood` và `runs\a6-summer` của repo Writer.

**Owner đã nghiệm thu P5, A7 và H1–H3 theo báo cáo này (17/12/2026).**
