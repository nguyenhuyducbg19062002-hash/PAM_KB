# Kế hoạch: thoại tự nhiên như người thật nói (02/12/2026)

## Yêu cầu (cách mình hiểu)

Kịch bản do tool viết có thoại "như máy đọc thông tin": câu gọn quá mức, thiếu thán từ, thiếu phản ứng cảm xúc tự nhiên. Ngoài đời, người đang cãi nhau hay bị sốc sẽ:
- kêu lên trước khi nói ý chính ("Oh.", "Wait—", "No. No, no.");
- gọi tên hoặc gọi thân ("Mama…", "Honey");
- lặp lại đúng chữ vừa làm mình đau ("Grandma's? *Your* grandma's?");
- bỏ dở câu, hỏi vặn, sửa lời giữa chừng, dùng từ rút gọn.

Cần sửa ở **khâu viết kịch bản**. Thoại phải có cảm xúc tự nhiên, đúng giọng **từng nhân vật**, nhưng không độn chữ và không phá các khâu sau.

## Đo trên kịch bản "Test" (Tên trên tấm biển, 10 phút)

| Chỉ số | Kết quả |
|---|---|
| Số câu thoại | 58 (≈ 6 câu/phút) |
| Số chữ trung bình mỗi câu | 6,9 |
| Câu hỏi | 3% |
| Câu cảm thán (!) | 2% |
| Câu mở bằng thán từ / phản ứng | 7% |

Câu kiểu điện tín, chỉ liệt kê dữ kiện:
- "Buttermilk. Every Friday. Thirty years."
- "Sunday chicken. June 1994. Buttermilk, overnight. One spoon of peach syrup."

## Nguyên nhân (đã đọc code)

1. **Luật CRAFT mục 7** (`RulesStore.CRAFT`, nạp vào mọi bước viết) ghi "Subtext dialogue: **short**, specific lines with pauses beat explicit speeches". Model hiểu thành: càng ngắn càng tốt.
2. **RUN_PROMPT mục 7** (file phương pháp của sếp, không sửa) có câu: "Mỗi câu thoại làm ít nhất một việc… **Câu chỉ giải thích: đổi thành hành động hoặc bỏ**". Model coi thán từ và phản ứng là "câu thừa" nên gọt sạch.
3. **Không có luật nào nói thoại phải nghe như người thật nói**, và không có bước nào đo chuyện này.

## Cách sửa

### T1. Luật viết (CRAFT, áp cho mọi dự án)
- Sửa mục 7: "specific" không có nghĩa là "cụt". Giữ ý ẩn ý (subtext).
- Thêm **mục 12 "Spoken, not written"**:
  - Phản ứng có trước nội dung: thán từ, gọi tên, lặp lại chữ vừa đau.
  - Cảm xúc làm gãy câu: bỏ dở, hỏi vặn, sửa lời.
  - Nói bằng từ rút gọn và từ đời thường; không biến câu thành danh sách dữ kiện.
  - Cãi nhau thì phải có hỏi, có ngắt lời, có kêu lên.
  - **Tỷ lệ chứ không độn**: khoảng 1/3 số câu có nét nói thật, nhiều hơn ở cao trào. Không chồng "um, uh, like", không thêm câu để kéo dài thời lượng.
  - **Mỗi người một kiểu kêu** (nối với mục 11): người kiệm lời thì "Mm.", người diễn trước máy quay thì "Oh my gosh, you guys!". Hai người không dùng chung một phản ứng mặc định.
  - **Chỉ chữ đọc được mới nằm trong nháy kép.** Tiếng cười, thở dài, nấc không có chữ thì để trong ngoặc ghi chú, vì model video đọc to mọi thứ trong nháy kép. Không có nháy kép lồng trong câu.
  - Thán từ vẫn theo luật nội dung: không chửi thề, không chửi thề trá hình.

### T2. Lệnh viết từng tập (bước 4) và bước sửa (Fix)
- **Bước 4**, thêm câu nói rõ: luật "mỗi câu thoại làm một việc" vẫn giữ, vì thán từ hay phản ứng là một phần của câu đang làm việc, không phải câu thừa.
- **Bước Fix**: không gọt thoại tự nhiên thành câu thông tin, trừ khi FIXLOG yêu cầu sửa chính câu đó.

### T3. Kiểm bằng code: `DialogueVoice` (chỉ báo, không chặn)

Code kiểm sau mỗi tập vừa viết hoặc vừa sửa, và cho cả kịch bản khi ghép xong:
- tỷ lệ câu có nét nói thật (thán từ, câu bỏ dở, câu hỏi, câu cảm thán); dưới 35% thì cảnh báo;
- các câu kiểu điện tín (từ 3 mẩu cụt trở lên, không có từ rút gọn);
- tiếng không lời nằm trong nháy kép ("(laughs)", "*sighs*", "[gasps]");
- một câu kêu dùng chung cho từ 3 nhân vật trở lên.

Kết quả chỉ ghi vào log của Writer. **Không thêm file** vào thư mục giao.

## Không làm hỏng chỗ khác (đã soát)

| Chỗ | Ảnh hưởng | Cách giữ |
|---|---|---|
| File phương pháp RUN_PROMPT, QC_STANDARD của sếp | Không sửa | Luật mới nằm trong code app (CRAFT, lệnh bước 4), nên kiểm toàn vẹn engine R-DEV-1 vẫn đạt |
| Định dạng thoại `**TÊN** (ghi chú) "lời"` (bộ ước tính thời lượng, cầu nối Omni) | Giữ nguyên | Luật cấm nháy kép lồng; tiếng không lời ra ngoặc ghi chú |
| Thời lượng | Thêm vài chữ mỗi câu | Luật cấm độn; bộ ước tính vẫn đo như cũ |
| Bước Omni (thoại giữ nguyên từng chữ) | Mục 12 chỉ áp cho người viết kịch bản | Ghi rõ "later steps keep the lines word for word". Omni chỉ dùng mục này để hiểu cách nói |
| Kiểm thời lượng thoại (KIEM-TRA-THOAI) | Câu dài hơn chút có thể tràn shot | Báo cáo có sẵn vẫn bắt; engine chia cut theo số chữ |
| Nhập kịch bản Word (KB import) | Thoại giữ nguyên chữ của biên kịch | Không đụng |
| Luật nội dung (không chửi thề) | Thán từ có thể là chửi trá hình | Mục 12 nói rõ: thán từ theo luật nội dung |
| Mục 11 (mỗi người diễn theo tính cách) | Có thể bị "mọi người cùng kêu Wait—" | Mục 12 buộc mỗi người một kiểu; code kiểm câu kêu dùng chung |

## Danh sách việc

- [x] T1 RulesStore.CRAFT: sửa mục 7, thêm mục 12
- [x] T2 WriterPipelineService: lệnh bước 4 và bước Fix
- [x] T3 DialogueVoice.java + gọi sau mỗi tập viết/sửa và khi ghép + DialogueVoiceTest
- [x] Build, chạy đủ test app; chạy DialogueVoice trên kịch bản "Test" để có số đối chứng
- [x] Cài vào app, commit

## Kết quả

- App: 70/70 test đạt, trong đó DialogueVoiceTest có 4 test mới. Test toàn vẹn engine R-DEV-1 đạt, vì không đụng file engine của sếp.
- Số đối chứng, đo bằng DialogueVoice trên các kịch bản tool đã viết trước bản sửa:

| Kịch bản | Câu có nét nói thật | Câu điện tín |
|---|---|---|
| test (Tên trên tấm biển) | 17/58 = 29% | 3 |
| test2 | 14/55 = 25% | 1 |
| Quán bài cuối ở Mayfair (app 1) | 67/274 = 24% | 3 |

  Cả ba đều dưới ngưỡng 35%, nên đều bị cảnh báo, khớp với nhận xét "như máy đọc thông tin".
- Ngưỡng chọn 35% vì luật mục 12 muốn khoảng 1/3 số câu trở lên. Bản mẫu "người nói" trong test đạt 62%.
