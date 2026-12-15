# Quy chuẩn kịch bản FORM 3 cho PAM — học từ bộ của sếp Sơn (15/12/2026)

Nguồn: `D:\Thang_12\11_12_2026\11_12_2026 SƠN\`
- `IDEA_11_12_01.docx`: **THE BILLIONAIRE'S SECRET BRIDE** V4.5, FORM 3 (Story Lock → Timeline → Master Reference → Episode → Scene Template). 22 tập, 48 cảnh, 90 beat, tổng 41:49, thoại tiếng Anh, mô tả tiếng Việt.
- `MA_IDEA_11_12_01.xlsx`: 148 mã tài nguyên (`Tong_Quan`), bản đồ 48 cảnh (`Scene_Map`), 90 beat (`Beat_Map`), 6 dữ kiện bất biến (`Canon`).

Mục đích: từ nay kịch bản đưa vào PAM viết theo mẫu này, kèm các luật ở mục 3. Trước khi nạp, chạy công cụ kiểm (mục 5). Như vậy lỗi bị bắt ngay ở kịch bản, trước khi tốn tiền render.

> Phần **nhập file** mẫu này (gọi là "mẫu 8" trong `KbSource.java`: tách "Mã gốc: … | Nhận diện: … | Trang phục: …", nhãn "Victoria Hale • 44 • 1,69 m") đang được một phiên khác làm ngày 15/12, chưa commit. Tài liệu này không đụng vào phần đó.

## 1. Đối chiếu hai file: khớp hoàn toàn

Đã kiểm bằng máy:
- 48/48 cảnh: danh sách nhân vật trong docx trùng với `Scene_Map` của xlsx.
- 48/48 cảnh: cộng thời lượng các beat bằng đúng thời lượng cảnh. Tổng 90 beat = 2.509 s = 41:49.
- Mọi cảnh có đủ OPENING STATE và CLOSING STATE / Continuity.

Về mặt cấu trúc, bộ này không cần sửa gì. Các lỗi ở mục 4 đều nằm ở cách viết nội dung.

## 2. Những điểm của mẫu FORM 3 nên giữ làm chuẩn

| # | Điểm | Vì sao giúp PAM ít lỗi |
|---|---|---|
| 2.1 | **Mã biến thể trang phục**: `@CHAR-VICTORIA-1…8`, mỗi mã ghi "Mã gốc", cùng phần nhận diện, chỉ khác trang phục. Cảnh nào dùng bộ nào được ghi rõ trong `CHARACTERS` | Không còn chuyện nhân vật đổi đồ giữa cảnh. Ảnh đồ mới được sửa từ ảnh gốc nên vẫn giữ mặt |
| 2.2 | **OPENING STATE** (ai đứng / ngồi ở đâu, cầm gì) và **CLOSING STATE & HANDOFF** (vị trí cuối) cho từng cảnh. Cảnh sau mở bằng "Nối vị trí cuối tập trước" | Khớp với position lock và gate `exit-turn` của PAM. Nguồn vị trí lấy thẳng từ kịch bản, không phải đoán |
| 2.3 | **Công thức thoại**: `TÊN (biểu cảm, giọng; nhìn và nói với NGƯỜI NGHE cùng lúc): "English."` | Biết người nghe là ai nên dựng được góc qua vai. 298/298 câu có người nghe, không câu nào nói vào khoảng trống |
| 2.4 | **(V) VOICE ONLY / (O) OFF-SCREEN** ghi ngay trong `CHARACTERS` | Thẳng vào gate heard-only: người chỉ có giọng không bị vẽ ra |
| 2.5 | **Quy chuẩn cảm xúc theo nhân vật**, ví dụ "EP18–20: không cười hả hê trước người quỳ" | Giống "Don't play" của THE LAST KEY: chặn diễn quá tay |
| 2.6 | **Chữ trên màn hình / giấy viết nguyên văn tiếng Anh** trong ngoặc kép (24 chỗ). Có luật "chưa có chữ thì ghi cần duyệt, không tự tạo" | Model không phải tự bịa chữ |
| 2.7 | **CANON LOCK** (tuổi, quan hệ, số tiền, ai biết gì vào lúc nào) | Người viết plan không làm lệch truyện khi rút gọn |
| 2.8 | **@VIDEO-xx** cho đoạn phim được chiếu lại (CCTV, video quay lén), có các mục SOURCE / VISIBLE / EXCLUDE / REUSE | Đúng loại lỗi "màn hình có người" PAM còn mở (`technique-screen-playback`) |

## 3. Quy chuẩn: 13 điểm kiểm (K1–K13)

Mức: **LỖI** = sửa kịch bản trước khi chạy. **CẢNH BÁO** = PAM tự xử lý nhưng phải xem lại. **GHI CHÚ** = để biết.
Cột cuối là số ca trong SECRET BRIDE.

| Mã | Mức | Luật cho người viết kịch bản | PAM làm gì | SECRET BRIDE |
|---|---|---|---|---|
| **K1** | LỖI | docx và xlsx phải khớp: cùng danh sách nhân vật mỗi cảnh, cộng beat = thời lượng cảnh | Lệch thì nhập sai người / sai giây | 0 |
| **K2** | LỖI | **Ai nói thì phải có câu thoại.** Không viết "Richard khoe với khách…", "vị khách nhắc biệt danh…", "Victoria yêu cầu đăng cải chính…" trong đoạn hành động. Hoặc thêm câu thoại, hoặc đổi thành hành động không lời (gật đầu, đưa giấy) | Model video sẽ tự bịa lời (sai thoại, sai khóa thoại) hoặc diễn môi mấp máy không tiếng | **5** |
| **K3** | GHI CHÚ | Chữ trên màn hình / giấy: viết nguyên văn tiếng Anh, ngắn (≤ 8 từ thì dễ đọc). Đề mục kiểu "SIX MONTHS LATER" ghi rõ là **caption cho khán giả** | PAM cấm chữ phủ lên hình. Caption khán giả phải chèn ở khâu dựng | 24 |
| **K4** | LỖI | **Không dùng dấu `*` để nhấn giọng** (`*NOW*`, `*WORKING*`). Ghi nhấn giọng trong ngoặc: "(nhấn vào 'now')" | Dấu * đi thẳng vào prompt, model có thể đọc thành tiếng hoặc in ra chữ | **2** |
| **K5** | CẢNH BÁO | Một câu thoại ≤ 30 từ (≈ 12 s). Câu dài hơn thì tách thành 2 câu, ở giữa có một phản ứng hoặc động tác | Một clip PAM chỉ có 14 s nội dung, nên câu 44 từ (18 s) sẽ bị cắt ngang câu | 5 (dài nhất: EP19-SC01-B02, Victoria 44 từ) |
| **K6** | CẢNH BÁO | Lời nói ≤ 80% thời lượng beat (tính 145 từ/phút). Phần còn lại dành cho phản ứng của người nghe | Beat kín thoại thì người nghe đứng im, hoặc thoại bị dồn nhanh | 12 |
| **K7** | CẢNH BÁO | Cảnh > 3 người trên hình: **ghi ở từng beat ai đang trong khung, ai ở nền**. Người không thoại thì ghi một hành động cụ thể hoặc ghi "ở nền, không quay tới" | Gate PAM: ≤ 3 người / segment, ≤ 2 mặt / cut trung–cận. Kịch bản không ghi thì PAM phải tự chọn | 25 cảnh. EP16–EP20 có 11–13 nhân vật / cảnh |
| **K8** | GHI CHÚ | "Nhìn A, nói với B" và "nói với khách mời / hội đồng" (người nghe là nhóm) phải ghi đúng như vậy, đừng gộp thành một người | PAM có luật hướng nhìn và luật nói với nhóm | 1 + 24 |
| **K9** | CẢNH BÁO | Một beat = một địa điểm, một khoảng thời gian liền. Đổi phòng (`@LOC-03 → @LOC-21`) hoặc đêm sang sáng ("Ánh sáng ngoài cửa sổ dần sáng") thì tách thành beat / cut riêng | Một clip chỉ dùng một ảnh bối cảnh và một ánh sáng | 2 cảnh hai phòng, 1 lần thời gian trôi (EP02) |
| **K10** | CẢNH BÁO | **Hai nhân vật cùng giới, xuất hiện chung cảnh, phải khác nhau ít nhất 2 nét nhìn thấy ngay**: màu tóc, kiểu tóc, kính, râu, vóc dáng. Không chỉ khác tuổi. **Mỗi mã nhân vật có phần nhận diện riêng.** Không viết một đoạn tả chung cho cả hai | Lẫn mặt là lỗi nặng số 1 của PAM (THE SECOND FACE: Marcus–Harris/Carter). Công cụ engine: `tools/character-lookalikes.mjs` | 8 cặp, xem 4.2 |
| **K11** | CẢNH BÁO | Video / màn hình có người bên trong: chỉ dùng @VIDEO đã khai báo, ghi rõ ai trong đó và quay từ góc nào | Người trong màn hình phải đúng mặt nhân vật (`technique-screen-playback`) | 3 (EP14, EP20) |
| **K12** | CẢNH BÁO | Beat dài (> 14 s) **không có thoại** mà dồn nhiều sự kiện (montage) thì chia thành từng nhịp có giây riêng | Model dồn sự kiện, bỏ bớt, hoặc tự thêm lời | 1: EP22-SC02-B01, 44 s, khoảng 9 sự kiện |
| **K13** | LỖI / CẢNH BÁO | Không chạy khi còn "chờ duyệt / cần duyệt / chưa có trong nguồn" ở nội dung lên hình. Mục đó phải chốt trước | PAM sẽ tự điền, nên kết quả có thể khác ý sếp | 1 trong cảnh (EP22-SC02 dòng phụ bản tin), 12 mã tài nguyên |

## 4. Kết quả kiểm SECRET BRIDE: cần sửa gì trước khi chạy

**Tổng: LỖI 8 · CẢNH BÁO 69 · GHI CHÚ 67.** Báo cáo đầy đủ: chạy lệnh ở mục 5.

### 4.1 Tám lỗi phải sửa

- **K2, có người nói mà không có câu thoại** (5 chỗ):
  - EP04-SC01-B01: Richard khoe với khách; vị khách nhắc "The Architect". Đây là câu cài cắm quan trọng, nên phải thành thoại.
  - EP06-SC01-B01: bạn học hỏi công việc, Eleanor trả lời thay.
  - EP09-SC01-B02: một thành viên hội đồng đề nghị tạm dừng giải ngân; Victoria yêu cầu ghi nhận.
  - EP16-SC01-B02: vài khách phụ họa.
  - EP20-SC01-B01: Victoria yêu cầu đăng cải chính; Daniel yêu cầu các trang cải chính.
  - Cách sửa: thêm câu thoại có người nghe, hoặc đổi thành hành động không lời.
- **K4, dấu `*`**: EP01-SC01-B01 `*NOW*`, EP06-SC01-B01 `*WORKING*`.
- **K13**: EP22-SC02 chưa có chữ tiếng Anh của dòng phụ bản tin.

### 4.2 Cảnh báo nặng nhất: lẫn mặt (K10)

| Cặp | Giống nhau | Chung cảnh | Rủi ro |
|---|---|---|---|
| **Charles (45) ↔ Richard (56)** | Da nâu trung bình, tóc đen điểm bạc, cùng **tuxedo đen** ở tiệc / gala | 14 | **Cao nhất**: cùng giới, cùng tuổi trung niên, cùng đồ |
| Alexander (25) ↔ Charles (45) / Richard (56) | Da nâu trung bình, tóc đen | 18 / 14 | Vừa. Khác tuổi, nhưng ở gala cả ba mặc tuxedo đen |
| **Scarlett (24) ↔ Eleanor (44)** | Da nâu sáng, tóc nâu, mắt nâu, nét sắc, dáng mảnh | 17 | Cao: hai vai phản diện nữ hay đứng cạnh nhau |
| **Vệ sĩ A ↔ Vệ sĩ B** | Trong xlsx, `@CHAR-GUARD-1` và `-2` **dùng chung một đoạn nhận diện** (tả cả A và B) | 2 | Cao: ảnh của hai người sẽ dựng từ cùng một đoạn chữ |
| Victoria ↔ Nathan | Mẹ con, giống nhau là cố ý | 21 | Thấp (khác giới) |

Đề nghị sếp chốt lại trước khi tạo ảnh:
- Richard: tóc muối tiêu cắt sát, có râu quai nón, và **tuxedo xanh đêm** thay vì tuxedo đen.
- Scarlett: tóc vàng mật ong hoặc đỏ nâu.
- Tách đoạn nhận diện của Vệ sĩ A và Vệ sĩ B thành hai đoạn riêng.

### 4.3 Cảnh đông người (K7)

EP16–EP20 (gala và hội nghị Atlas) có 11–13 nhân vật cùng 1 nhóm nền trong 1 phòng, chiếm 20 beat, khoảng 10 phút phim. Theo kinh nghiệm THE SECOND FACE, lỗi nặng tập trung ở đây.
- Cách viết của sếp đã có vị trí đầu cảnh và cuối cảnh. Còn thiếu **ai trong khung ở từng beat**.
- Ví dụ EP20-SC01-B01 dài 60 s, có 5 người nói (Daniel, Alexander, Richard, Scarlett, Martin) cộng phần chiếu 3 video.
- Nên tách thành 2 beat và ghi ở mỗi beat: "trong khung: …; nền: …".

## 5. Cách áp dụng vào PAM

1. **Trước khi nạp** kịch bản mới, chạy:
   ```
   python -X utf8 docs/qa/kiem-kich-ban-form3.py KICH_BAN.docx MA.xlsx --out bao-cao-kiem.md
   ```
   - Mã thoát 1 = còn LỖI: sửa kịch bản (hoặc nhờ sếp sửa) rồi mới chạy.
   - Chỉ đọc, không sửa file.
   - Đọc được docx FORM 3 (Heading 1 = cảnh, Heading 3 = beat) và xlsx có các sheet `Tong_Quan` / `Scene_Map`.
2. **Gửi lại sếp danh sách mục 4.1 + 4.2** để sửa ngay trong bản V4.6. Sửa ở kịch bản rẻ hơn nhiều so với vá trong engine.
3. **Việc engine (đợt sau, chưa làm)**, xếp theo lợi ích:
   - a. Khi nhập: bỏ dấu `*` trong thoại và chuyển thành ghi chú nhấn giọng (K4).
   - b. Khi nhập: nếu nhiều mã CHAR dùng chung một đoạn nhận diện (ca vệ sĩ A/B) thì báo lỗi ngay (K10).
   - c. Chạy `character-lookalikes.mjs` sau khi tạo ảnh. Với các cặp ở 4.2, thử ảnh tham chiếu 5 góc (mục 3.2-1 của file THE LAST KEY).
   - d. Người viết plan đọc "trong khung / nền" theo beat nếu kịch bản có (K7).
4. Không thêm chữ vào prompt cho các luật trên. Chấm mù cho thấy prompt dài thì điểm thấp hơn. Luật ở đây áp vào **kịch bản đầu vào** và công cụ kiểm, không áp vào prompt video.
