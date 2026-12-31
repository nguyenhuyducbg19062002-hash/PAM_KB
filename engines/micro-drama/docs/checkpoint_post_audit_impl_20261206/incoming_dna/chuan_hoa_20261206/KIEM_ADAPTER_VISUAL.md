# Kiểm độc lập: dòng "Hình ảnh kể chuyện" trong 6 ADAPTER (06/12/2026)

Phạm vi: so `genres/<ID>/ADAPTER.md` với `docs/checkpoint_pre_audit_impl_20261206/genres/<ID>/ADAPTER.md` (diff: mỗi adapter đúng một dòng thêm ở cuối bảng mục C; `_TEMPLATE` đúng một gạch đầu dòng thêm ở mục C). Mã mục và dòng lấy từ `tools/dna.py sections <ID>`; phần Visual của mỗi DNA đã đọc nguyên văn. Đã kiểm `manifest.json` → `bind_always.write` của cả 6 DNA: không có mã Visual nào. Không sửa file nào ngoài báo cáo này.

Câu dòng mới giống hệt nhau ở 6 file (chỉ khác số thứ tự và cột mã):

> "Hình ảnh kể chuyện: lời hứa, cơ chế, khoản trả và thành quả đã chọn hiện ra trên màn hình bằng hình ảnh, hành động nào. Chọn mục theo lời hứa của phim, không chọn hết; mục được chọn ghi vào `DNA-USE` và gắn vào tập thực hiện nó ở cột `DNA (mục)` (người viết nhận nguyên văn qua `bind`)"

Hai điểm của câu chung này áp cho cả 6 adapter, nên nêu một lần ở đây rồi chỉ dẫn lại trong từng mục:

- **(P1) "không chọn hết" siết hơn DNA.** Không DNA nào cấm dùng mọi chức năng. DNA chỉ cấm *cố* bao phủ: DI_NANG `X.1` "Không cố bao phủ toàn bộ mô-đun"; HE_THONG `X.1` cùng câu; SINH_TON `XI.1` "Không cố bao phủ toàn bộ bảng dưới đây"; TRUNG_SINH `IX.7` (đoạn Ranh giới) "Không ép mỗi kịch bản dùng đủ bảy chức năng". Ba DNA còn nói rõ các chức năng có thể cùng hiện diện: BATCONG `III-6` (đoạn cuối) "Các chức năng có thể cùng hiện diện trong một tình huống"; HE_THONG `X.2` "có thể giao nhau, xuất hiện độc lập hoặc đồng thời"; XUYEN_KHONG `X` "một tình huống có thể thực hiện nhiều chức năng". "Không chọn hết" thành lệnh cấm tuyệt đối: một phim mà mọi chức năng đều thật sự phục vụ IDEA sẽ buộc phải bỏ một chức năng chỉ để tránh "hết". Như vậy là thêm nghĩa vụ ngược hướng với DNA.
- **(P2) "trên màn hình bằng hình ảnh, hành động nào" thu hẹp phương tiện.** Cả 6 DNA đều nói rõ phương tiện là phối hợp và không ưu tiên ít thoại: BATCONG `III-6` (đoạn cuối) "Hình ảnh, hành động, lời thoại, chữ và âm thanh phối hợp… không mặc định ít thoại tốt hơn"; TRUNG_SINH `IX` cùng ý; DI_NANG `X.1` "Lời thoại, âm thanh và chữ có thể bổ trợ… không bắt hình ảnh thay thế toàn bộ lời nói"; HE_THONG `X.5` "Lời thoại và hình ảnh có thể bổ trợ nhau"; SINH_TON `XI.1` "Thoại và thuyết minh vẫn được dùng"; XUYEN_KHONG `X` (Nguyên tắc vận dụng, nằm trong khoảng dòng của `V6`) "không thay thế lời thoại, chữ, âm thanh hoặc diễn xuất". Câu của adapter chỉ nêu hình ảnh và hành động. Nó không cấm thoại, nhưng đặt câu hỏi thiết kế lệch về đúng mặc định mà DNA bác bỏ. Mức độ: nhẹ.

Phần còn lại của câu đúng với DNA: cụm "lời hứa… đã chọn" và "Chọn mục theo lời hứa của phim" khớp với "chỉ chọn những chức năng … phục vụ IDEA và lời hứa" (DI_NANG `X.1`, HE_THONG `X.1`, SINH_TON `XI.1`, TRUNG_SINH `IX`, XUYEN_KHONG `X` "Chọn theo lời hứa cảm xúc"). Đường đi `DNA-USE` → cột `DNA (mục)` → `bind` là cơ chế sẵn có, không phải bước hay bảng QC mới.

---

## 1. BATCONG_QUABAO (dòng 13; DNA `BATCONG_QUABAO_DNA_V1.3.md`)

1. **Mã mục.** Dòng mới trỏ `III`, `III-1`–`III-6`. Theo `sections`: `III` dòng 569–597 "PHẦN III: VISUAL STORYTELLING…", `III-1` "Quyền lực hữu hình" … `III-6` "Phục hồi giá trị bị tước đoạt" (593–597). Mã đủ, không thừa, không trỏ nhầm; sau `III` không còn mục nào. Ghi chú: đoạn kết của phần Visual ("Các chức năng có thể cùng hiện diện…", "Đây là tri thức thể loại, không phải quy trình viết…") nằm trong khoảng dòng của `III-6`. Đoạn mở đầu ("không phải sáu cảnh, sáu bước tuần tự hay một bộ tiêu chí bắt buộc") chỉ có trong thân `III`.
2. **Diễn giải.** Bị P1 và P2. Ngoài ra không trái với `III` ("Sáu chức năng dưới đây là hướng khai thác mở… Biến hóa theo IDEA").
3. **Nạp máy móc / bước mới.** Không. Phần Visual không nằm trong `bind_always.write`; chỉ mục được chọn mới đi vào `bind`. Không có bước hay bảng QC mới.
4. **Xung đột.** Không xung đột với các dòng 1–12. Dòng 9 và dòng 10 (chủ thể sụp đổ, cơ sở thắng/thua) là luật chung về cùng loại nội dung mà `III-3`, `III-4`, `III-5` biểu đạt. Dòng mới không đổi chủ thể, và `III-5` tự giữ "tính tương xứng theo DNA nền".

## 2. DI_NANG (dòng 12; DNA `DI_NANG_DNA_V1.2.md`)

1. **Mã mục.** Dòng mới trỏ `X`, `X.1`–`X.4`. Theo `sections`: `X` dòng 541–569 "Visual Storytelling — Dị năng – Siêu năng lực", gồm `X.1` "Vai trò và quyền sáng tạo", `X.2` "Những chức năng hình ảnh mở", `X.3` "Ranh giới và dấu hiệu mất chức năng", `X.4` "Căn cứ và giới hạn". Mã đủ và đúng. Không lẫn với `V.1`/`V.2`/`V.3` (Tầng 2/3) ở dòng 3 và 11.
2. **Diễn giải.** Bị P1 và P2. Câu của DNA mà P1 lệch: `X.1` "Một vài hướng khai thác sâu đã đủ tạo bản sắc. Không cố bao phủ toàn bộ mô-đun". `X.4` "không nạp mặc định cho AI sáng tác" nói về file Evidence; adapter không đụng tới file đó, đúng.
3. **Nạp máy móc / bước mới.** Không. `bind_always.write` = `0.3, II, R11, VI, VII`, không có `X`.
4. **Xung đột.** Không. Dòng 3 ("`V.2` chỉ là hướng, không bắt buộc") và dòng 6 (`mechanics.md`: cách hiện → `I.1`, `C1`) cùng hướng với `X.2`. `X.1` tự nói "làm rõ C1–C3 và những cơ chế A/R đã có, không tạo tầng thẩm quyền mới".

## 3. HE_THONG (dòng 13; DNA `HE_THONG_DNA_V1.2.md`)

1. **Mã mục.** Dòng mới trỏ `X`, `X.1`–`X.5`. Theo `sections`: `X` dòng 437–474, gồm `X.1` "Vai trò và quyền tự do sáng tạo", `X.2` "Các chức năng hình ảnh mở", `X.3` "Ranh giới với DNA hỗ trợ", `X.4` "Dấu hiệu làm mất chức năng", `X.5` "Giới hạn sử dụng". Mã đủ và đúng. Dòng 12 cũ trỏ `V.1`–`V.8` (giải phẫu nguồn), khác phần này.
2. **Diễn giải.** Bị P1 và P2. P1 trái câu `X.1` "Không cố bao phủ toàn bộ mô-đun" và câu cuối `X.2` "có thể giao nhau, xuất hiện độc lập hoặc đồng thời". Cụm "cơ chế" trong câu adapter khớp với `X.2` "Làm hiện hữu cơ chế vận hành". Câu không đòi hệ thống phải có giao diện hay hiện diện, đúng với `X.1` "Hệ thống có thể không có hình dạng, không hiện diện thường xuyên…".
3. **Nạp máy móc / bước mới.** Không. `bind_always.write` = `0.3, 0.4, I.2, TANG1, R11, VI, VII.1`. Không có QC mới; `X.5` "Không quy định … QC kỹ thuật tại đây; chưa chốt schema Visual dùng chung" được tôn trọng.
4. **Xung đột.** Không. Dòng 6e ("giao diện, giọng nói, cấp độ là mô típ tự do") và 6c ("Giới hạn, nếu có — không bắt buộc") cùng hướng với `X.2` và `X.4` ("Ép giao diện, nâng cấp… vào IDEA không cần chúng" là dấu hiệu mất chức năng).

## 4. SINH_TON_TAN_THE (dòng 11; DNA `SINH_TON_TAN_THE_DNA_V1.2.md`)

1. **Mã mục.** Dòng mới trỏ `XI`, `XI.1`–`XI.5`. Theo `sections`: `XI` dòng 455–494, gồm `XI.1` "Vai trò và quyền tự do sáng tạo", `XI.2` "Năm chức năng hình ảnh mở", `XI.3` "Ranh giới với DNA hỗ trợ", `XI.4` "Dấu hiệu làm mất chức năng", `XI.5` "Giới hạn sử dụng". Mã đủ và đúng. Adapter không trỏ nhầm sang `IX.3` "Nguồn hình ảnh trực tiếp của V1.2" (thuộc bản đồ nguồn) hay `X` "Ghi chú phiên bản".
2. **Diễn giải.** Bị P1 và P2. P1 trái câu `XI.2` "cũng có phim chỉ cần một hướng xuyên suốt", và câu này không cấm phim dùng nhiều hướng. DNA này có một vế gần bắt buộc: `XI.3` "Khi Sinh tồn là DNA chính hoặc đồng chi phối, ít nhất các bước ngoặt và payoff Sinh tồn đã hứa cần có hệ quả quan sát được". Câu adapter không nới vế này, cũng không lặp lại nó; vì vậy đúng nguyên tắc không tóm tắt luật.
3. **Nạp máy móc / bước mới.** Không. `bind_always.write` không có `XI`. `XI.4` "Các lỗi về camera… thuộc thiết kế dự án, pipeline prompt hoặc QC; không được biến thành luật DNA" được giữ: adapter không thêm QC.
4. **Xung đột.** Không. Dòng 6 ("Giao diện nhiệm vụ, mở rương, bảng độ bền… là mô típ") cùng hướng với `XI.3`. Dòng 10 (phối hợp) và `XI.3` không chồng chéo trái nhau.

## 5. TRUNG_SINH (dòng 15; DNA `TRUNG_SINH_DNA_V1.4.md`)

1. **Mã mục.** Dòng mới trỏ `IX`, `IX.1`–`IX.7`. Theo `sections`: `IX` dòng 426–460 "PHẦN IX: VISUAL STORYTELLING…", gồm `IX.1` "Neo ý nghĩa…" … `IX.7` "Cho thấy thành quả có ý nghĩa…" (454–460). Mã đủ và đúng; `TUYEN-NGON` (462–463) nằm ngoài, đúng. Đoạn "Ranh giới vận dụng" nằm trong khoảng dòng của `IX.7`.
2. **Diễn giải.** Bị P1 và P2. P1: `IX.7` (Ranh giới vận dụng) "Không ép mỗi kịch bản dùng đủ bảy chức năng" là cấm *ép* dùng đủ, không cấm dùng đủ. Câu adapter không thu hẹp quyền sáng tạo mà `IX.7` giữ ("không thu hẹp quyền tự quyết sáng tạo của AI"), trừ hai điểm P1 và P2.
3. **Nạp máy móc / bước mới.** Không. `bind_always.write` = `II, C1, C2, C3, I.2, R8, VI, VII`, không có `IX`.
4. **Xung đột.** Không trực tiếp. Dòng 4 cũ ("Đối chiếu hai kiếp: … khác biệt hiện ra ở đâu, bằng gì" → `I.2`, `I.3`) gần nội dung với `IX.1`. Hai dòng không mâu thuẫn, vì `IX.1` tự nới: "Không bắt buộc tái hiện đầy đủ kiếp trước hay dựng hai cảnh đối xứng".

## 6. XUYEN_KHONG (dòng 12; DNA `XUYEN_KHONG_DNA_V1.2.md`)

1. **Mã mục.** Dòng mới trỏ `X`, `V1`–`V6`. Theo `sections`: `X` dòng 418–448, gồm `V1` "Hiện thực hóa sự dịch chuyển" … `V6` "Thành quả, hệ quả và sự thuộc về" (442–448). Mã đủ và đúng. `V1`–`V6` là mã riêng, khác `V` (Tầng 3, dòng 324–339) mà các dòng 2, 5, 7b dùng. Đoạn "Nguyên tắc vận dụng" và "Cơ sở nghiên cứu" nằm trong khoảng dòng của `V6`. Đoạn "Phạm vi và thẩm quyền" chỉ có trong thân `X`.
2. **Diễn giải.** Bị P1 và P2. P1 trái câu `X` "Chọn theo lời hứa cảm xúc; một tình huống có thể thực hiện nhiều chức năng. Không đặt số lượng…". "Không chọn hết" chính là đặt một trần số lượng. P2 trái câu `V6` (Nguyên tắc vận dụng) "không thay thế lời thoại, chữ, âm thanh hoặc diễn xuất khi các phương tiện đó cần thiết".
3. **Nạp máy móc / bước mới.** Không. `bind_always.write` = `0, C1, C2, C3, R8, R10, VI, VII`, không có `X`. `X` nói "không phải quy trình, dàn ý, QC hay yêu cầu từng cảnh"; dòng mới không tạo những thứ đó.
4. **Xung đột.** Không mâu thuẫn trực tiếp. Có một điểm cần biết, xem Quan sát O1: mục D (dòng 54) đã cấm ghi mã cấp 1 `III`, `IV` vì "mã cấp 1 kéo toàn bộ", trong khi dòng mới liệt kê `X` (cấp 1) cạnh các mã con.

## 7. `_TEMPLATE/ADAPTER.md` mục C

Gạch đầu dòng thêm: "Một dòng 'Hình ảnh kể chuyện' khi DNA có phần Visual Storytelling: trỏ mã mục của phần đó; mục được chọn đi qua `DNA-USE` → cột `DNA (mục)` → `bind`, không vào `bind_always`." Câu này có điều kiện ("khi DNA có"), chỉ trỏ mã, không tóm luật, và nói rõ "không vào `bind_always`". Nó khớp với yêu cầu không nạp máy móc, và không có P1, P2. Đạt.

---

## Quan sát (không bắt buộc sửa)

- **O1. Mã cấp cha.** Cả 6 dòng liệt kê mã cha (`III`, `X`, `XI`, `IX`) trong cùng cột với mã con. `bind` một mã cha sẽ dán toàn bộ phần Visual vào tập, vì `cmd_bind` cắt theo khoảng dòng của mã. Một người thiết kế đọc đúng câu "Chọn mục…" sẽ không chọn mã cha, và cột này mang tiêu đề "đọc nguyên văn" như các dòng khác (`4`, `6`, `VII`). Vì vậy đây không phải lỗi. Nếu muốn chặn chắc, có thể ghi ở mục D một câu kiểu XUYEN_KHONG dòng 54 ("không ghi mã cấp 1 … kéo toàn bộ").
- **O2. Đoạn khung không tới người viết.** Ở BATCONG (`III`), TRUNG_SINH (`IX`) và XUYEN_KHONG (`X`), đoạn mở đầu nói rằng các chức năng là hướng mở, không bắt buộc, chỉ nằm trong thân mã cha. Khi người viết chỉ được `bind` một mã con, họ không nhận đoạn này (đoạn kết thì nằm trong `III-6`, `IX.7`, `V6`). Ở DI_NANG, HE_THONG và SINH_TON, đoạn khung có mã riêng (`X.1`, `XI.1`), nhưng câu "Chọn mục theo lời hứa" không nói rõ có ghi các mục vai trò hay giới hạn hay không. Đây là giới hạn của cách chia mục trong `dna.py`, nằm ngoài phạm vi adapter. Ghi lại để theo dõi khi kiểm bước 7 của phim đầu tiên dùng Visual.

---

Kết luận: Cần sửa

Danh sách mục cần sửa:

1. **P1. "không chọn hết".** File: cả 6 adapter (`genres/BATCONG_QUABAO/ADAPTER.md` dòng 13, `genres/DI_NANG/ADAPTER.md` dòng 12, `genres/HE_THONG/ADAPTER.md` dòng 13, `genres/SINH_TON_TAN_THE/ADAPTER.md` dòng 11, `genres/TRUNG_SINH/ADAPTER.md` dòng 15, `genres/XUYEN_KHONG/ADAPTER.md` dòng 12 của bảng mục C). Chỗ: cụm "không chọn hết". Lý do: DNA chỉ cấm *cố* bao phủ hoặc *ép* dùng đủ (DI_NANG/HE_THONG `X.1`, SINH_TON `XI.1`, TRUNG_SINH `IX.7`) và cho phép nhiều chức năng cùng hiện diện (BATCONG `III-6`, HE_THONG `X.2`, XUYEN_KHONG `X`). Câu adapter biến điều đó thành lệnh cấm tuyệt đối. Sửa tối thiểu: thay "không chọn hết" bằng "không cố bao phủ hết".
2. **P2. "bằng hình ảnh, hành động nào".** File: cùng 6 adapter, cùng dòng. Chỗ: cụm "hiện ra trên màn hình bằng hình ảnh, hành động nào". Lý do: cả 6 DNA nói phương tiện là phối hợp hình ảnh, hành động, lời thoại, chữ, âm thanh, không mặc định ít thoại (BATCONG `III-6` đoạn cuối, TRUNG_SINH `IX`, DI_NANG `X.1`, HE_THONG `X.5`, SINH_TON `XI.1`, XUYEN_KHONG `V6` Nguyên tắc vận dụng). Câu adapter chỉ nêu hình ảnh và hành động. Sửa tối thiểu: thay bằng "khán giả nhận ra được bằng gì trên màn hình" (bỏ việc liệt kê phương tiện), hoặc giữ liệt kê nhưng đủ: "bằng hình ảnh, hành động, lời thoại, chữ hay âm thanh nào".

---

## Kiểm lại (06/12/2026)

Đã đọc lại dòng "Hình ảnh kể chuyện" của từng file từ đĩa: BATCONG_QUABAO dòng 13 (dòng 42 của file), DI_NANG dòng 12 (dòng 44), HE_THONG dòng 13 (dòng 60), SINH_TON_TAN_THE dòng 11 (dòng 40), TRUNG_SINH dòng 15 (dòng 44), XUYEN_KHONG dòng 12 (dòng 48). Cả 6 file có cùng một câu:

> "…đã chọn hiện ra trên màn hình, khán giả nhận ra được bằng gì (hình ảnh, hành động, lời thoại, chữ hay âm thanh). Chọn mục theo lời hứa của phim, không cố bao phủ hết; …"

Cột mã mục không đổi và vẫn đúng như phần kiểm đầu. So với bản checkpoint, mỗi adapter vẫn chỉ khác đúng một dòng thêm; `_TEMPLATE` không đổi so với lần kiểm đầu.

- **P1: đã hết.** Cụm "không cố bao phủ hết" khớp với câu của DNA: DI_NANG/HE_THONG `X.1` "Không cố bao phủ toàn bộ mô-đun", SINH_TON `XI.1` "Không cố bao phủ toàn bộ bảng". Câu mới không còn cấm dùng mọi chức năng, nên không trái với BATCONG `III-6`, HE_THONG `X.2` và XUYEN_KHONG `X`, những nơi cho phép nhiều chức năng cùng hiện diện. Với TRUNG_SINH `IX.7` ("Không ép … dùng đủ bảy chức năng") câu mới cũng khớp.
- **P2: đã hết.** Danh sách phương tiện mới "hình ảnh, hành động, lời thoại, chữ hay âm thanh" trùng với câu của BATCONG `III-6` và TRUNG_SINH `IX` ("Hình ảnh, hành động, lời thoại, chữ và âm thanh"). Câu này bao được DI_NANG `X.1`, HE_THONG `X.5`, SINH_TON `XI.1` (thoại, thuyết minh) và XUYEN_KHONG `V6` (lời thoại, chữ, âm thanh). Câu mới không còn lệch về phía ít thoại.
- **Vấn đề mới: không có.** Danh sách trong ngoặc là câu hỏi cho người thiết kế ("bằng gì"), không phải danh sách đóng hay định mức. Câu không đặt tỷ lệ hay ưu tiên giữa các phương tiện, nên không trái XUYEN_KHONG `X` ("Không đặt … tỷ lệ hình ảnh/lời thoại"). XUYEN_KHONG `V6` có nhắc thêm "diễn xuất". Diễn xuất thuộc phần thực hiện và không bị câu mới loại trừ, nên không cần thêm. Câu vẫn không tạo bước hay bảng QC mới, và không đụng tới `bind_always`. Quan sát O1 và O2 giữ nguyên như trước, vẫn không bắt buộc sửa.

Kết luận kiểm lại: Đạt
