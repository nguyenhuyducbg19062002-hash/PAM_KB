# Báo cáo kiểm thử và so sánh chất lượng — 21–22/11/2026

Model: `claude-opus-5-5`, effort high, Claude Code 2.1.286, chạy headless. Mỗi bước là một ngữ cảnh mới. Người viết, người kiểm và người đọc mù đều dùng cùng một model (giới hạn: không có góc nhìn khác model).

## 0. Repo sản xuất không bị đụng

Mã băm SHA-256 của 330 file (`short-drama/`, `writer-pipeline-v0.1/`, `CLAUDE.md` gốc, DNA, QC) được chụp lúc bắt đầu chạy thử và chụp lại lúc kết thúc: **trùng hoàn toàn** (`D:\MICRO_DRAMA_DNA_TEST_INPUTS\prod-hashes-start.txt` / `-end.txt`). `git status` của `short-drama` không đổi. Các thư mục `stories/idea010…` và `stories/idea015…` dùng để so sánh không có file nào mới hơn ảnh chụp. Mọi thứ mới nằm ở `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\` và các thư mục thử nghiệm `D:\MICRO_DRAMA_DNA_TEST_*`.

## 1. Kiểm thử đã chạy

| # | Kiểm | Cách | Kết quả |
|---|---|---|---|
| T1 | Công cụ nạp DNA, cổng, đo thời lượng | `python -B -I -m unittest discover -s tests -v` — 17 test, mỗi test chạy trên bản sao tạm | **17/17 OK** |
| T2 | DNA bị sửa thì không chạy | test `test_modified_dna_is_refused`: đổi "BẮT BUỘC TUÂN THỦ" → "NÊN CÂN NHẮC" | `dna.py` từ chối, mã 5 |
| T3 | Quy tắc Bất công – Quả báo không nằm trong phần chung | `dna.py lint-shared` trên 13 file `workflow/` + `CLAUDE.md` với 27 thuật ngữ của pack; test chèn "Phản diện…" thì bị bắt | OK; chèn thì báo lỗi mã 6 |
| T4 | Thể loại chưa có DNA được báo rõ, không âm thầm dùng DNA khác | (a) test với TRUNG_SINH / SINH_TON / XUYEN_KHONG; (b) **chạy thật** bước 0 trên 2 IDEA tổng hợp: một IDEA ghi `GENRE: SINH_TON`, một IDEA xác sống không ghi thể loại (có cả yếu tố "sống lại từ tương lai" và một băng cướp) | Cả hai lượt thật **dừng ở bước nạp**. Lượt không ghi thể loại tự chọn SINH_TON, có lý do. Nó cân nhắc TRUNG_SINH và giải thích vì sao **không phải** BATCONG_QUABAO. Thông báo nguyên văn: "Không dùng DNA của thể loại khác thay thế". Mỗi lượt tốn $0,44–0,57 (`runs/t-stop-*`) |
| T5 | Pack thứ hai không kéo file của pack khác | test `test_second_genre_is_isolated` (pack giả TEST_SURVIVAL) | Mỗi pack chỉ trả file của chính nó; thuật ngữ của pack mới cũng bị lint |
| T6 | DNA được nạp và tác động đúng công đoạn | Đọc `00-intake.md`, mục `## DNA` của thiết kế, kịch bản và báo cáo QC của 3 lượt chạy | Xem §2 |
| T7 | Chạy từ IDEA đến kịch bản, 2 IDEA Bất công – Quả báo khác mô típ | idea010 (cướp công nơi làm việc, hậu trường nhà hát, IDEA 2.755 từ) và idea015 (kỳ thị giai cấp, hội cư dân, IDEA 3.760 từ) | Cả hai **chạy hết 0→9** không cần can thiệp. Xem §3 |
| T8 | IDEA ngắn | idea005 (157 từ), chạy tới cổng thiết kế | Thiết kế phát triển đủ phần IDEA để mở. **Cổng thiết kế đóng** sau một vòng sửa vì một lỗi do chính bản sửa gây ra; runner dừng chờ chủ dự án, đúng luật. Xem §3.3 |
| T9 | So với workflow cũ trên cùng IDEA | Đọc mù theo cặp, 2 người đọc mỗi IDEA, đổi thứ tự A/B | **4/4 chọn bản mới**, mức "vừa". Xem §4 |
| T10 | Cùng thước đo | Cùng brief QC hai lớp, người kiểm mới, chấm kịch bản cũ | Xem §4.2 |
| T11 | Thoại có bị viết sẵn ở thiết kế không | Tỷ lệ câu thoại có 40 ký tự đầu nằm nguyên văn trong file thiết kế | Bản mới 13% / 13%; bản cũ 36% / 47%, idea014 64% (khớp audit cũ) |
| T12 | Đọc chất lượng bằng mắt người viết workflow (tôi) | Đọc cụm cao trào idea010 (cũ ep18 vs mới ep17), idea015 ep21, ep3 | Xem §4.3 |

## 2. DNA tác động ở đâu (T6)

- **Bước 0:** cả 3 lượt thật nạp `BATCONG_QUABAO`, ghi mã băm của DNA, QC và adapter vào `run.json`. Ghi dạng truyện theo ma trận (idea015: lai 2+1, có lý do; không giấu thân phận vì IDEA cấm).
- **Bước 1:** mục `## DNA` trả lời đủ 12 điểm của adapter và trỏ vào cụm cụ thể. Ví dụ idea015: ΔV; trục bất đối xứng ("Cynthia mù vì nhãn 'the help'"); 5 cơ chế Tầng 1 → cụm; chọn 3 đặc tính Tầng 2, nói rõ không dùng "đồng minh quyền lực" vì IDEA cấm; Tầng 3 không dùng; 6 module kích hoạt, mỗi module ghi bước thuật toán, bẫy và điều kiện; 8 cặp quả báo đối xứng; kế hoạch sụp đổ cho từng kẻ gây hại; §8.3 ai được tha. Không nhồi đủ 8 module (DNA-08 không kích hoạt). Cụm cao trào C9 có 11 lượt; đối thủ cố giữ thế 6 lần, mỗi lần một đòn bẩy khác nhau.
- **Bước 3 (lớp 2):** người kiểm dùng adapter §D để bắt lỗi chia tập. idea015 O3: "ngân sách không đủ cho phần cắn xé là lỗi chia tập". idea010 O1: nhãn DNA-04 lệch cảnh, sợi dây vật chứng không quay lại.
- **Bước 5:** cảnh thực hiện cơ chế bằng đồ vật và hành động. idea015 ep3: khăn lau bị ấn vào tay, dây nhung, Lauren cười to nhất. ep21: liên minh cắn xé, Martin định chuồn bị chặn ở cửa. idea010 ep17: vật chứng của Paige giữ chặt ngay trong tay Paige.
- **Bước 7:** người kiểm lập bảng A–F theo QC V1.4 (lớp 2) và G1–G8 (lớp 1), đọc 24/24 và 21/21 tập.

## 3. Kết quả từng lượt

| | r010-label (idea010) | r015-willow (idea015) | r005-short (idea005) |
|---|---|---|---|
| Tên | It Only Opens If You Mean It | The Street They Thought They Owned | (thiết kế) |
| Kiểm thiết kế | Sửa cục bộ, 4 `phải sửa` | Sửa cục bộ, 5 `phải sửa` | Sửa cục bộ, 4 `phải sửa` |
| Kiểm lại thiết kế | Đạt, 0 mở | Đạt, 0 mở (C9 chia lại 6 tập, 9,9 phút) | **Sửa cục bộ, 1 mở (O10, lỗi mới do bản sửa)** → dừng |
| Số tập / thời lượng ước tính | 21 tập · 38,8 phút (lời ÷ 90 = 27,2; biểu diễn ÷ 200 = 38,4) · đích 35–40 | 24 tập · 39,9 phút (29,4 / 39,4) · đích 30–40 | — |
| Thời lượng thực đo / kế hoạch sau từng lô | 0,98 | 1,05–1,06 | — |
| QC kịch bản (draft-1) | 83/100, Sửa cục bộ, 3 `phải sửa` | 82/100, Sửa cục bộ, 4 `phải sửa` | — |
| Kiểm lại | Đạt, 0 mở | Đạt, 0 mở (2 mục mới, xếp `lựa chọn sáng tạo`) | — |
| Cổng kịch bản | **OPEN** | **OPEN** | — |
| Lần gọi AI · chi phí · thời gian | 15 · $36,97 · 81 phút | 15 · $40,69 · 85 phút | 6 · $15,22 |

### 3.1 Lỗi người kiểm bắt được (mẫu)

Tầng thiết kế. Các lượt QC cũ chưa từng bắt được lỗi ở tầng này (0 trong hơn 70 mục `phải sửa`).
- idea015 O1: số phiếu ở cao trào tự mâu thuẫn (61→54→50 trong khi chỉ 3 hộ bước vào; 50 proxy mà 49 phiếu).
- idea015 O3: ngân sách cao trào chia lệch, khoảng 19 từ mỗi nhịp ở phần cắn xé.
- idea010 O3: đoạn quả báo thành "mỗi người một câu, xếp hàng nhận phạt".
- idea010 O2: cam kết IDEA về Jordan chỉ có trên nhãn.
- idea005 O1: phe ác biết camera bị truy cập mà vẫn bị bất ngờ.

Tầng kịch bản: cả 7 mục `phải sửa` của hai lượt thuộc một trong ba loại: nhân vật nói điều chưa thể biết; cam kết IDEA một phần; số liệu lệch.

### 3.2 Vòng sửa có đổi điều trên màn hình không

Có. FIX-LOG ghi rõ dòng nào đổi thành gì, và người kiểm xác nhận lại từ file. Ví dụ idea010 R1: "And you signed it." → "And you fired her.", vì chỉ việc đuổi việc mới có thật trên màn hình. idea015 R4: "Four lines of ink" → "Six lines of ink". Vòng sửa thiết kế idea015 thay đổi cấu trúc: C9 từ 5 thành 6 tập, thêm nhịp hạn chót, thêm cảnh tấm bia.

### 3.3 Cổng dừng đúng (idea005)

Bản sửa O3 thêm câu "A carjacker did us a favor" cho Julian. Người kiểm khi kiểm lại phát hiện Julian không thể biết có kẻ cướp xe, vì hắn đã nhận dạng thi thể là vợ mình. Cổng đóng; runner dừng, không mở vòng hai. Đây đúng hành vi đã thiết kế. Nó cũng là bằng chứng rằng bản sửa có thể sinh lỗi mới, và kiểm lại bắt được lỗi đó.

## 4. So sánh với workflow cũ trên cùng IDEA

### 4.1 Đọc mù theo cặp (T9)

Thiết lập (đăng ký trước, mã băm prompt trong `D:\MICRO_DRAMA_DNA_TEST_COMPARE\PREREG.sha256`, ghi lúc 22:32 trước khi có kịch bản mới):
- Bản cũ là `stories/<idea>/episodes/` (bản cuối của pipeline `short-drama/`, đã qua review và sửa). Bản mới là `runs/<slug>/episodes/` (bản cuối, sau một vòng sửa).
- Cả hai được gỡ nhãn theo cùng một cách (dòng `>`, nhãn góc máy, emoji, dòng header).
- Mỗi IDEA có 2 sandbox với thứ tự A/B ngược nhau. Người đọc là phiên mới, chỉ thấy `IDEA.md`, `A/`, `B/`; bảng ánh xạ để ngoài sandbox.

| IDEA | Lượt | Chọn | Mức | Độ chắc |
|---|---|---|---|---|
| idea010 | sb-3cc2f3f3 (A=cũ) | **mới** | vừa | cao |
| idea010 | sb-ad03e313 (A=mới) | **mới** | vừa | vừa |
| idea015 | sb-dd25b1c2 (A=cũ) | **mới** | vừa | cao |
| idea015 | sb-8de71a3d (A=mới) | **mới** | vừa | cao |

**Lý do người đọc nêu** (trích ý, file `JUDGMENT.md` trong từng sandbox):
- Đối thủ của bản mới thắng được các ván công khai và đổi đòn sau mỗi lần bị chống.
- Cao trào là một cuộc đấu nhiều lượt, có nội chiến trong phe gây hại. Bản cũ thì "gần như là một hàng người làm chứng nối nhau rồi thắng 81–1" (idea015), hoặc "Paige sụp trong một tập".
- Quả báo của bản mới được thấy tận mắt, soi đúng thứ đã dùng để làm nhục.
- Móc tập ở bản mới mạnh hơn. Bản cũ trũng nhịp ở tập 10–14 (idea010) và kết bằng danh sách.

**Điểm bản cũ hơn bản mới, theo người đọc:**
- Tay nghề hình ảnh tinh tế hơn, vài nét đời sống cộng đồng hay hơn (idea015).
- Cung "tin nhầm người" và "phản kháng sai cách" (idea010).

**Điểm yếu lớn nhất của bản mới, theo người đọc:**
- idea010: cú sụp quyết định của Paige xảy ra khi Avery vắng mặt; người khác làm thay ở cú lật.
- idea015 (cả hai người đọc): tập 15–17 nặng thủ tục (proxy, điều lệ, chuyển thư); cú thắng dựa đáng kể vào một điều khoản điều lệ.

**Yếu tố nhiễu phải tính khi đọc kết quả:**
- Độ dài: bản mới dài hơn 11% (idea010: 8.612 so với 7.751 từ) và 21% (idea015: 8.813 so với 7.254 từ), nhiều tập hơn (21/20, 24/20). Một người đọc nói phần dài thêm "gần như dồn hết vào cao trào và đổi thế", một người khác nói "độ dài không quyết định". Nhưng bằng chứng T0 cũ cho thấy người đọc mù có xu hướng ưa "thêm đối đầu", nên không loại được ảnh hưởng của độ dài.
- Cùng model viết và chấm; người đọc cùng họ model với người viết bản mới. Bản cũ được viết bởi model và ngày khác (không kiểm được model nào).
- n = 2 IDEA × 2 lượt đọc; mỗi bên chỉ một lượt viết. Chưa đo phương sai giữa các lượt viết.
- Định dạng còn dấu vết khác nhau (dấu `:` sau tên nhân vật ở bản cũ). Người đọc không biết bản nào thuộc quy trình nào, nhưng có thể nhận ra hai nguồn khác nhau.

### 4.2 Cùng thước đo (T10)

Cùng brief QC hai lớp (`07-script-qc.md`), mỗi bản một lượt người kiểm mới, không đưa file thiết kế cho bản cũ:

| IDEA | Bản cũ (đã sửa) | Bản mới `draft-1` (chưa sửa) |
|---|---|---|
| idea010 | 76/100 · 4 `phải sửa` | 83/100 · 3 `phải sửa` |
| idea015 | 74/100 · 5 `phải sửa` | 82/100 · 4 `phải sửa` |

Phép so sánh này nghiêng về phía bản cũ (bản cũ đã qua vòng sửa, bản mới chưa), vậy mà bản mới vẫn cao hơn 7–8 điểm. Mỗi bản chỉ một lượt chấm; bằng chứng T0 cho thấy phương sai giữa các lượt lớn. Điểm là nhận định biên tập, không phải số đo.

### 4.3 Tôi đọc cảnh thật (T12)

- **idea010, cụm cao trào.** Bản cũ ep18 không phẳng: Paige có lượt cố giữ thế (gọi bảo vệ, "I signed your hours", van "Name it") rồi lùi về sau vạch. Bản mới ep17 làm DNA-04 bằng hành động: Avery dựng lại vật chứng trên bàn, dây giữ chặt trong chính tay Paige, đầu chỉ cho thấy bị cắt, Paige "opens her mouth. Nothing comes." Bản mới để nhân vật chính tự làm cú lật ở tập này. Nhưng như người đọc mù chỉ ra, ở tập 15–16 người khác làm thay.
- **idea015.** ep3: khăn lau, dây nhung, cả phòng cười, Eleanor gật theo. Sự sỉ nhục gắn với đồ vật đúng DNA §2.4. ep21: cắn xé ba chiều trên màn hình; Martin định chuồn bị chặn ở cửa và phải ngồi xuống; Greg đọc lại chính caption của Paige.
- **Thoại.** Bản mới tự nhiên, câu ngắn, ít câu nhãn. Thoại viết sẵn trong thiết kế bị chép xuống chỉ 13% (T11), so với 36–64% ở pipeline cũ.

## 5. Chưa chạy / giới hạn

- **Chưa chạy:**
  - T0 với bộ lỗi chuẩn bằng brief QC mới: không có con số "bắt x/8 lỗi lõi" để so với V0.2/V0.2a. Bộ lỗi đó cũng đã bị dùng quá nhiều.
  - Lặp lại lượt viết để đo phương sai.
  - Người đọc khác model.
  - Người xem thật, video, đọc diễn để đo thời lượng.
  - Thể loại thứ hai với DNA thật (chỉ có pack giả trong test).
  - Chế độ tương tác (chỉ chạy chế độ tự động).
- **Không loại được:** ảnh hưởng của độ dài lên lựa chọn của người đọc mù; ảnh hưởng của việc tôi biết trước các lỗi cũ của idea015 khi thiết kế workflow (tôi không đọc kịch bản cũ trước khi chạy, nhưng đã đọc audit về chúng).
- **Kết luận được phép:** trên 2 IDEA, workflow mới tạo ra kịch bản mà 4/4 lượt đọc mù và 2/2 lượt chấm cùng thước đánh giá cao hơn bản của pipeline cũ, ở mức vừa. Thoại viết sẵn trong thiết kế giảm rõ. Thời lượng nằm trong đích. DNA được nạp đúng và có tác động thấy được ở thiết kế, cảnh và QC. **Chưa** được phép nói workflow mới "viết hay hơn" một cách chung, cũng chưa được phép nói QC mới bắt lỗi tốt hơn trên bộ lỗi chuẩn.
