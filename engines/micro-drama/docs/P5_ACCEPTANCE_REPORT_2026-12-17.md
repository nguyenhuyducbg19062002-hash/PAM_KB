# Báo cáo nghiệm thu P5 (phim 45) — 17/12/2026

**TRẠNG THÁI: OWNER ĐÃ KHÓA P5 (17/12/2026). Nghiệm thu kỹ thuật, có bảo lưu về chất lượng ảnh và video thực tế.** Commit: `3de4fe93`, nhánh `cut-rhythm-fix`, chưa push. Các bảo lưu nằm ở mục 11.

**Kết luận đề xuất:** P5 đủ điều kiện **kỹ thuật** để khóa và commit đúng 8 file, kèm các bảo lưu ở mục 8. Chưa có ảnh hay video nào làm từ prompt của P5, nên không ghi là "đã kiểm chứng bằng phim".

**Cập nhật cùng ngày:** Owner yêu cầu xử lý việc mất sofa, cầu thang và cửa cuốn trước khi khóa. Đã sửa tại nguồn, xem mục 10. Các số ở mục 5–8 là số sau khi sửa.

Không chạy lại pipeline, không render.

- Repo: `D:\Seedance25-Pipeline`, nhánh `cut-rhythm-fix`, HEAD `f448fdcf`. Diff P5 hiện tại sha256 `bf05aa03…`; trước lần sửa ở mục 10 là `acef459c…`, đã lưu tại `work\checkpoints\p5-scene-views-2026-12-17\`.
- **Trước P5:** `D:\Seedance25-Pipeline\work\checkpoints\r045-qc-2026-12-16\` và hai Excel gốc trong `films\the-million-dollar-junk\handoff\`.
- **Sửa tay:** hai Excel trong `Desktop\IDEA 45\`. Không file nào mang tên "FIXED". Phiên P5 suy ra đây là bản đã sửa vì nó khác bản gốc ở 10 dòng ảnh và 16 dòng video.
- **Sau P5:** phim 45 đã được biên dịch bằng code P5 sẵn trong lab A7 (trên bản sao).

## 1–4. Lỗi, nguyên nhân, cách sửa, kết quả

"Dữ liệu" là dữ liệu do AI viết cho riêng phim 45. Phần sửa dữ liệu nằm trong thư mục phim, **không thuộc 8 file**.

| # | Lỗi | Nguyên nhân gốc | Sửa tại nguồn | Trước → sau |
|---|---|---|---|---|
| 1 | "Only X speaks" mâu thuẫn với V.O. và điện thoại | Compiler: một nhãn "(V.O.)" dùng cho cả giọng nội tâm, giọng trong máy và người đang cầm máy. Câu mở đầu chỉ cho phép lời thoại | Ba nhãn riêng. Câu đầu và câu cuối nêu đủ các giọng. Nghe V.O. thì nhân vật "stays silent" thay vì "listens" | 12/12 clip có giọng không thấy người bị câu mở đầu loại trừ → 0/12 |
| 2 | Chọn sai ảnh cửa Corliss ở `EP11-S2-B` | Bộ chọn ảnh chỉ xét trạng thái ở đầu phân đoạn, khi cửa chưa xuất hiện | Chọn theo trạng thái lúc vật được thấy lần đầu | Ảnh gốc → `@restored`, khớp bản sửa tay. Không phân đoạn nào khác bị đổi ảnh |
| 3 | Raymond đang đứng nhưng "does not get up" | Dữ liệu AI. Ngoài ra Compiler viết mọi vật là "lies", kể cả lịch treo tường | Sửa dữ liệu. Thêm một vế vào `DIRECTOR.md`. Đổi "lies" thành "is" | Câu sai đã hết. Cụm "lies + vị trí": 85 → 17 chỗ; phần còn lại là câu do AI viết hoặc người nằm thật |
| 4 | Lặp mô tả ánh sáng | Compiler in ánh sáng theo từng mốc thời gian, kể cả khi cùng một nơi | Mỗi ánh sáng, mỗi tên nơi chỉ in một lần | 3 phân đoạn lặp → 0 |
| 5 | Ảnh gốc chứa cả trước và sau biến đổi | Dữ liệu AI; bản chỉ dẫn không nói một ảnh chỉ có một trạng thái | Sửa chỉ dẫn. Sửa dữ liệu cửa, mặt bàn, nhà chim | 3 ảnh chứa hai trạng thái → 0. Chìa bướm: xem mục 8 |
| 6 | Ảnh môi trường tự mâu thuẫn về khung hình | AI liệt kê chỗ đứng, code tính khung hình, hai bên không đối chiếu | Bỏ chỗ đứng nằm ngoài khung theo sơ đồ mặt bằng. Sửa dữ liệu sân, quầy bar, bãi gỗ Cole | 7 bối cảnh vừa đòi vừa loại một chỗ đứng → 0. Tác dụng phụ đã xử lý, mục 10 |
| 7 | Hale và Victor thành hai người | Dữ liệu AI; chỉ dẫn không nói tới một người ở hai độ tuổi | Ảnh người này được dựng từ ảnh người kia, dùng lại trường `source_sheet` sẵn có | Victor không có ảnh nguồn → có `CHAR-HALE` |
| 8 | Vừa cầm BlackBerry vừa tay trống | AI ghi điện thoại vào trang phục; bộ lọc bỏ sót | Sửa chỉ dẫn, bộ lọc và dữ liệu | Mâu thuẫn đã hết |
| 9 | Tạo hình nặng về hoàn cảnh sống | Hồ sơ Writer không nói Ethan gầy gò. Khâu thiết kế tự thêm. Chưa có nguyên tắc theo vai trò; prompt đặt địa vị ngang gương mặt | Đưa nguyên tắc của Owner vào chỉ dẫn. Địa vị chỉ thể hiện qua trang phục và chải chuốt | Chỉ có prompt minh họa cho Ethan, Sarah, Raymond; chưa áp vào phim |
| + | Kịch bản bị dừng khi nạp (dòng 821) | Bộ đọc không nhận câu hành động đứng sau câu thoại | Đọc câu trọn vẹn đó thành một nhịp hành động. Chữ rời vẫn dừng | Dừng → nạp được |

Sửa kèm: câu nối clip từng gọi cùng một cửa hàng ở giờ khác là "a different place". Nay là "another time at the same place" (2 chỗ).

Minh chứng lỗi 9: `D:\Seedance25-Pipeline\work\r045-qc-2026-12-16\NHAN-VAT-TRUOC-SAU.md`.

## 5. Quy tắc thêm, thay, bỏ

- **Thay:** nhãn giọng nói; câu mở đầu và kết thúc âm thanh; "lies" → "is"; cách chọn ảnh theo trạng thái; nhãn ROLE và SOCIAL STATUS; câu nối clip cùng nơi.
- **Thêm vào chỉ dẫn thiết kế ảnh:** tạo hình theo vai trò; đặc điểm lâu dài khác trạng thái tạm; trang phục không gồm vật cầm tay; một người ở hai tuổi; một ảnh một trạng thái; chỗ đứng phải nằm trong khung.
- **Thêm vào `DIRECTOR.md`:** một vế, không viết câu trái với tư thế đang có.
- **Thay (mục 10):** code xoay máy để giữ chỗ đứng đã liệt kê, thay cho việc im lặng bỏ chỗ đó.
- **Nới:** luật RF10 cho phép khai thay đổi ngoại hình khi ảnh dựng từ nhân vật khác.
- **Bỏ:** đoạn `DIFFERENTIATION` cũ ("Do not idealize…"). Đây là chữ chết, không nơi nào trong code gọi tới.
- **Không có:** bước, agent, validator, cấu trúc dữ liệu hay lượt gọi AI mới.

Một điểm nhỏ theo GEPA 7: ví dụ "does not get up" trong `DIRECTOR.md` lấy từ ca thử. Nguyên tắc là chung, ví dụ là ca riêng. Tôi không đề nghị sửa trước khi commit.

## 6. Ảnh hưởng

| Hạng mục | Trước | Sau | Thay đổi |
|---|---|---|---|
| Prompt video (50 clip so được), trung bình | 6.503 ký tự | 6.534 | +0,5% |
| 41 prompt ảnh, tổng | 136.098 ký tự | 136.072 | gần như không đổi |
| Chỉ dẫn thiết kế ảnh, phần cố định (đọc một lần mỗi phim) | 7.072 ký tự | 9.399 | **+33%**, khoảng 600 token |
| `DIRECTOR.md` (đọc mỗi lượt Director) | 15.569 ký tự | 15.646 | +77 ký tự |
| Code trong `src/` | – | – | +125/−46 dòng |

- 44/50 clip đổi chữ; 28 clip trong đó chỉ đổi động từ "lies/is". 6 clip giữ nguyên.
- 26/41 prompt ảnh đổi; 12 cái trong đó chỉ đổi nhãn.
- Chất lượng: prompt bớt mâu thuẫn. Chưa có bằng chứng ảnh hay video đẹp hơn.
- Phần tăng đáng kể duy nhất là chỉ dẫn thiết kế ảnh. Token là ước tính từ số ký tự.

## 7. Phạm vi 8 file (+208/−49)

| File | +/− | Nội dung |
|---|---|---|
| `knowledge/DIRECTOR.md` | 1/1 | Lỗi 3 |
| `src/clips.mjs` | 10/4 | Câu nối clip; âm thanh của clip ghép |
| `src/compile.mjs` | 41/22 | Lỗi 1, 3, 4 |
| `src/ingest.mjs` | 5/1 | Lỗi đọc kịch bản |
| `src/references.mjs` | 61/17 | Lỗi 5–9 và mục 10 |
| `src/resolver.mjs` | 8/2 | Lỗi 2 |
| `tests/cut.mjs` | 17/1 | Test giọng nói, ánh sáng |
| `tests/run-tests.mjs` | 65/1 | Test cho các lỗi còn lại và mục 10 |

Thư mục `films\the-million-dollar-junk\`, `work\` và `docs\` chưa được git theo dõi và không thuộc commit này. Vì vậy commit P5 chỉ lưu cơ chế, **không lưu phần sửa dữ liệu phim 45**.

## 8. Đã và chưa xác minh

**Đã xác minh**
- 274 test đạt, 0 lỗi, chạy sau lần sửa ở mục 10 (trước đó là 273). Không sửa kỳ vọng của test cũ nào.
- Sáu file còn lại của P5 giống từng byte so với trước mục 10. Bản vá A7 vẫn áp được lên cây hiện tại.
- Các con số trước/sau ở mục 1–4 và 6 được đếm lại hôm nay trên bản biên dịch có sẵn.
- Danh sách ảnh tham chiếu khớp bản sửa tay ở 50/50 clip so được. Clip thứ 51 (`EP13-S2-E+EP14-S1-A+EP14-S2-A`) không so được, vì `EP14-S2-A` đang chờ làm lại.

**Chưa xác minh**
1. **Chỉ dẫn mới chưa được AI nào dùng.** Lỗi 5, 7, 8, 9 và một phần lỗi 3, 6 dựa vào việc AI làm theo chỉ dẫn. Dữ liệu phim 45 là do sửa trực tiếp. Phim mới đầu tiên mới là phép thử thật.
2. **Chưa có ảnh hay video từ prompt P5.** `Desktop\IDEA 45\` đã có 51 clip, một clip làm lại và `tap 45.mp4`. Phim đó có trước khi P5 được duyệt, và không thấy Excel nào của P5 trong thư mục. Nhiều khả năng nó làm từ bản sửa tay. Tôi chưa xem video.
   - Ảnh Hale và Victor trong thư mục đó trông là cùng một người ở hai độ tuổi. Nó ủng hộ cách dựng ảnh từ ảnh, nhưng bằng câu chữ sửa tay.

**Còn tồn tại**
- **Đính chính lỗi 6:** con số "→ 0" chỉ đếm chỗ đứng. Trong `LOC-DOTS-DINER`, lời tả góc A vẫn nói quầy và máy tính tiền "on the left", còn danh sách nói chúng ngoài khung. Góc B có đủ cả hai. Đây là câu chữ riêng của một prompt nên không sửa code.
- Chìa bướm: bản sửa tay ghi rõ ảnh chỉ có chìa đã khắc. P5 giữ nguyên prompt ảnh và chỉ nói trạng thái chưa khắc trong video `EP04-S1-A`.
- `PROP-SAMPLE-TABLE@keyed` vẫn tả mặt bàn đã đánh dầu, trong khi `EP04-S1-B` chưa tới bước đó.
- Chạy lại phim 45 sẽ dừng ở `EP14-S2-A` vì dữ liệu cảnh đã sửa. Thư mục `handoff\` vẫn là prompt trước P5.
- Chỗ rút ngắn khoảng nghỉ V.O. ở `EP14-S4-B` trong bản sửa tay không được đưa vào, vì thuộc nhịp thoại mà Owner đã khoanh lại.

## 9. Đánh giá

**Đủ điều kiện khóa và commit về kỹ thuật.** Cả 9 lỗi và lỗi đọc kịch bản đều có nguyên nhân rõ. Phần lỗi do code đã sửa tại nguồn và có số đo trước/sau. Diff nằm đúng phạm vi Owner giao.

Vấn đề Owner nêu trước khi khóa đã xử lý (mục 10). Không còn lỗi nào tôi biết cần chặn commit. Đề nghị ghi vào biên bản khóa: "đạt kỹ thuật, chưa kiểm chứng bằng AI thiết kế mới, ảnh và video".

Nếu Owner duyệt, thứ tự là:
1. Commit đúng 8 file, không push.
2. Áp bản vá A7, chạy các kiểm tra sau tích hợp, báo cáo rồi dừng. Không commit A7.
3. H1, H2, H3 làm sau, commit riêng.

## 10. Sofa, cầu thang, cửa cuốn bị mất khỏi các góc máy

### Chức năng trong kịch bản: cả ba đều cần

| Chi tiết | Cảnh | Chức năng |
|---|---|---|
| Sofa | `EP14-S4`, cảnh kết | Oliver ngủ trên sofa, nắm tay áo Ethan khi Ethan đắp chăn |
| Cầu thang | `EP14-S4` | Sarah đứng đó nói "He wouldn't go to bed till you were home" |
| Cửa cuốn | `EP01-S2`, `EP01-S3`, `EP08-S1` | Sarah chặn cửa không cho chở gỗ; Raymond đứng đó gọi điện |

### Nguyên nhân: lỗi hệ thống

- AI **viết đúng ý** nhưng **nhẩm sai số đo**. Lời tả góc B của bếp ghi "the couch and the stairs on the left", còn số đo máy quay lại đặt chúng ngoài khung. AI không có cách nào thấy khung hình từ số nó viết.
- Code làm theo số đo. Trước P5 điều này tạo câu mâu thuẫn. Sau P5 nó thành im lặng bỏ chỗ đứng.
- Đây không phải chuyện riêng của hai prompt: 5/8 bộ phim có sơ đồ mặt bằng có ít nhất một chỗ diễn nằm ngoài cả hai khung.

### Cách sửa (chỉ trong `src/references.mjs`)

1. Khi một chỗ đứng đã liệt kê không nằm trong khung nào, **code xoay máy của góc liệt kê nó** vừa đủ để thấy. Máy không đổi chỗ đứng và vẫn giữ hướng AI đã tả. Góc rộng tối đa bằng mức mặc định sẵn có. Nếu góc kia đã thấy thì không xoay.
2. Nếu không thể xoay để thấy, chỗ đó được ghi vào **cảnh báo sẵn có** của sơ đồ mặt bằng, không còn im lặng.
3. Câu chỉ dẫn cho AI được **thay**, ngắn hơn 57 ký tự: AI liệt kê chỗ cần thấy, code lo góc máy.
4. Phép cắt sẵn có ở lời tả góc máy nay nhận cả dấu ";". Nhờ đó góc A của cửa hàng không còn câu "bay door… on the right" trái với danh sách.

Không thêm bước, agent, trường dữ liệu hay điều kiện chặn. Không bắt mọi vật có mặt ở mọi góc.

### Kết quả

| | Trước | Sau |
|---|---|---|
| Chỗ diễn của phim 45 không nằm trong khung nào | 3/47 | **0/47** |
| Bếp, góc B | bàn, cửa sau | cầu thang, sofa, bàn, cửa sau |
| Cửa hàng, góc B | không có cửa cuốn | có cửa cuốn |

- Phim 45: 3/41 prompt ảnh đổi: `LOC-KITCHEN`, `LOC-SHOP` và `LOC-BOX-TRUCK` (bỏ một cụm lặp).
- Ở góc B của cửa hàng, bàn của Sarah ra ngoài khung để nhường chỗ cho cửa cuốn. Bàn này có ở góc A.
- Đối chiếu 140 bảng bối cảnh của mọi phim cũ, chỉ tính chữ: 16 bảng đổi. 6 bảng có máy xoay; số còn lại chỉ bớt phần liệt kê lặp sau dấu ";".
- Không ghi gì vào thư mục phim nào.

### Giới hạn
- Chưa có ảnh nào làm từ hai prompt mới. Chưa biết công cụ vẽ ảnh có đặt đúng các vật đó không.
- Code chỉ giữ được chỗ mà AI **đã liệt kê**. Nếu AI quên liệt kê, không có gì phát hiện.
- Phim cũ `the-house-i-built-for-her`: `LOC-NEW-HOUSE-INT` vẫn có một cửa sổ không góc nào giữ được, nay được cảnh báo. Ở `LOC-PRUITT`, góc xoay để thấy hiên nhà Ruby làm ngôi nhà gỗ ra khỏi góc đó; góc kia vẫn có. Phim này không làm lại ảnh.
- Ảnh hiện dùng của phim 45 không đổi. Nếu làm lại ảnh bếp hoặc cửa hàng, dùng prompt mới.

## 11. Biên bản khóa và các vấn đề bảo lưu

Owner khóa ngày 17/12/2026, giữ nguyên code và chỉ dẫn như đã nghiệm thu. Không sửa thêm `LOC-DOTS-DINER`, không bổ sung quy tắc bối cảnh.

**Chưa được kiểm chứng bằng đầu ra thực tế**
1. Chưa có ảnh nào làm từ prompt P5, kể cả hai prompt mới của bếp và cửa hàng. Chưa biết công cụ vẽ ảnh có đặt đúng sofa, cầu thang, cửa cuốn không.
2. Chưa có video nào xác nhận được là làm từ prompt P5. `tap 45.mp4` nhiều khả năng làm từ bản sửa tay, nên không phải bằng chứng cho P5.
3. Chưa có AI nào thiết kế phim mới bằng chỉ dẫn mới. Lỗi 5, 7, 8, 9 và một phần lỗi 3, 6 phụ thuộc vào việc AI làm theo chỉ dẫn.
4. Tạo hình theo vai trò (lỗi 9) mới có prompt minh họa, chưa áp vào phim.

**Giới hạn đã biết, chấp nhận để nguyên**
5. Code chỉ giữ được chỗ diễn mà AI đã liệt kê. Nếu AI quên liệt kê, không có gì phát hiện.
6. `LOC-DOTS-DINER`: lời tả góc A nói quầy và máy tính tiền "on the left", còn danh sách nói chúng ngoài khung. Góc B có đủ.
7. Góc B của `LOC-SHOP` không còn bàn của Sarah (góc A vẫn có).
8. `the-house-i-built-for-her`: một cửa sổ của `LOC-NEW-HOUSE-INT` không góc nào giữ được, nay có cảnh báo. Ở `LOC-PRUITT`, ngôi nhà gỗ ra khỏi một góc; góc kia vẫn có.

**Dữ liệu phim 45, nằm ngoài commit**
9. Phần sửa dữ liệu phim 45 chỉ nằm trên ổ đĩa, không có trong git.
10. Chạy lại phim 45 sẽ dừng ở `EP14-S2-A`. Thư mục `handoff\` vẫn là prompt trước P5.
11. Chìa bướm, `PROP-SAMPLE-TABLE@keyed` và khoảng nghỉ V.O. ở `EP14-S4-B` còn khác bản sửa tay (mục 8).

**Cần theo dõi ở phim mới đầu tiên:** ảnh có đủ chỗ diễn không; mỗi ảnh có đúng một trạng thái không; một người ở hai độ tuổi có cùng gương mặt không; giọng V.O. và điện thoại có ra đúng người không; chỉ dẫn thiết kế ảnh dài thêm 33% có đáng không.

---

## Phụ lục: H3 sau điều chỉnh của Owner (đề xuất, chưa triển khai)

**Owner đồng ý về nguyên tắc ngày 17/12/2026.** Kịch bản đã được nhận diện là của Writer V2 thì không được chuyển sang ngoại lệ phim cũ hay kịch bản ngoài để bỏ qua kiểm tra, kể cả khi có lời xác nhận. Chưa triển khai.

**Nguyên tắc:** mặc định là chặt. Thiếu bản ghi thì dừng, không tự hiểu là "kịch bản ngoài".

**Căn cứ xác thực duy nhất được chấp nhận** là `handover.json` có mã băm khớp với đúng file đang nạp và khớp với hồ sơ niêm phong. Dòng nguồn gốc chỉ giúp **nhận diện**: có nó thì chặt hơn, không có nó thì không được nới gì (Owner, 17/12/2026).

**Bên Writer**, trong lệnh `gate.py assemble` hiện có:
- Ghi `handover.json` cạnh `final script.md` chỉ khi **cả hai cổng đều mở**. Cổng đóng thì xóa bản ghi cũ.
- Mã băm kịch bản tính từ file vừa ghép, đọc lại từ đĩa. Mã băm `characters.md`, `script-header.md` và từng tập phải bằng mã đã duyệt trong lần niêm phong cuối. Bản ghi nêu tên lượt chạy và báo cáo đã niêm phong.
- Thêm một dòng nguồn gốc ở đầu kịch bản ghép, chỉ để hỗ trợ nhận diện khi file bị chép riêng ra ngoài.

**Bên Seedance**, trong lệnh `init` hiện có:

| Tình huống | Xử lý |
|---|---|
| Có `handover.json`, mọi mã khớp | Chạy, ghi nguồn `writer-v2` |
| Có `handover.json`, một mã lệch | Dừng, nêu đúng file lệch |
| Thiếu, và có dấu hiệu Writer V2 (dòng nguồn gốc, hoặc `run.json` ghi DNA 2.x) | Dừng. **Khai là phim cũ hay nguồn ngoài cũng không qua được** |
| Thiếu, không có dấu hiệu V2 | **Vẫn dừng**, và nói rõ: không xác định được nguồn |
| Như trên, và Owner xác nhận đây là phim cũ hoặc kịch bản ngoài | Chạy; ghi loại nguồn và **nguyên văn lời Owner** vào `film.json`, kèm cảnh báo "nguồn chưa xác thực" |

- Vì vậy xóa dòng nguồn gốc, xóa `handover.json`, hay xóa cả hai đều chỉ dẫn tới **dừng**. Lối đi duy nhất còn lại là lời xác nhận của Owner, và pipeline không được tự viết lời đó.
- Dấu hiệu V2 được xét từ nhiều nơi: `run.json` ghi DNA 2.x, hồ sơ niêm phong cạnh kịch bản, và dòng nguồn gốc.
- Phim đã nạp từ trước không bị kiểm lại.
- Không thêm stage, agent hay lượt gọi AI. Seedance chỉ đọc file và tính mã băm, không gọi Python.
- **Giới hạn:** nếu Owner xác nhận nhầm một bản V2 đã bị xóa hết dấu vết là "nguồn ngoài" thì máy không phát hiện được. Cảnh báo sẽ nằm lại trong phim.
- **Phải kiểm khi làm:** bộ đọc kịch bản của Seedance bỏ qua được dòng nguồn gốc.

H1 và H2 giữ nguyên như đề xuất đã duyệt.
