# Thử nghiệm Rewrite, giai đoạn 1: tổng hợp sáu phim

Ngày 23/12/2026. Phim: r101, r102, r103, r104, r105, r201. Đợt 2 dùng đúng thẻ, model, effort và cách so mù của đợt 1; tôi đã so file, thẻ trùng khít từng byte. Pipeline chính thức, DNA và các lượt chạy gốc không đổi.

Mọi bản thử nằm ở `D:\MICRO_DRAMA_DNA_TEST_LOGS\LAB_REWRITE_P1_20261223\`. Chi tiết đợt 1: `REWRITE_TRIAL_PHASE1_BATCH1_2026-12-23.md`.

## 1. Kết luận

1. **Kịch bản hay hơn, tín hiệu lặp lại ở cả sáu phim.** Bản mới được xếp trên bản gốc ở 44/44 lượt so mù, kể cả r104, phim mà đề xuất không được rút ra chủ yếu từ đó.
2. **Mức hơn phần lớn là nhẹ.** 35/44 lượt ghi "nhẹ", 9 lượt ghi "rõ" (8 ở r102, 1 ở r104).
3. **Chưa đạt mục tiêu sản xuất thẳng.** Bản mới hay hơn nhưng không "quay được ngay" nhiều hơn bản đối chứng: 25/44 so với 29/44. Phim nào cũng còn ít nhất một chỗ cần xử lý.
4. **Nút thắt là QC không ổn định.** Hai lượt QC trên cùng một kịch bản tìm ra tổng cộng 20 lỗi, chỉ trùng nhau 6.
5. **Phương án 1 nên giữ. Phương án 2, phần mốc hook, nên bỏ câu chữ hiện tại.** Ở r102, thẻ cũ bắt được hook muộn, còn thẻ mới nhìn thấy nhưng cho qua.
6. **Giới hạn chính vẫn còn:** mọi giám khảo là model Claude, chưa có người đọc xác nhận.

## 2. Kết quả so mù

**Gốc** là bản pipeline. **Đối chứng** là chạy lại QC thẻ cũ rồi sửa. **Mới** là thẻ mới. **V2** có ở r101, r102, r103, r201. Mỗi ô ghi thắng–thua–hòa của bản đứng trước.

| Tiêu chí | Mới / Gốc | Mới / Đối chứng | Đối chứng / Gốc | V2 / Gốc | Mới / V2 |
|---|---|---|---|---|---|
| Sức hút | 43–0–1 | 36–0–8 | 34–0–10 | 1–28–3 | 32–0–0 |
| Chiều sâu | 44–0–0 | 41–0–3 | 35–0–9 | 19–8–5 | 26–5–1 |
| Cảm xúc | 43–0–1 | 43–0–1 | 28–0–16 | 7–24–1 | 32–0–0 |
| Logic | 43–0–1 | **25–10–9** | 43–0–1 | **30–2–0** | **11–14–7** |
| Phần thưởng cuối | 34–0–10 | 34–0–10 | 16–0–28 | 8–18–6 | 31–0–1 |
| **Tổng thể** | **44–0–0** | **44–0–0** | 39–0–5 | 5–23–4 | 32–0–0 |

**Tổng thể theo phim:**

| Phim | Mới / Gốc | Mức chênh giám khảo ghi | Đối chứng / Gốc | V2 / Gốc |
|---|---|---|---|---|
| r101 | 8–0–0 | nhẹ 8/8 | 8–0–0 | 1–6–1 |
| r102 | 8–0–0 | **rõ 8/8** | 8–0–0 | **4–1–3** |
| r103 | 8–0–0 | nhẹ 8/8 | 5–0–3 | 0–8–0 |
| r104 | 6–0–0 | nhẹ 5/6 | 6–0–0 | không có |
| r105 | 6–0–0 | nhẹ 6/6 | 4–0–2 | không có |
| r201 | 8–0–0 | nhẹ 8/8 | 8–0–0 | 0–8–0 |

"Mức chênh" là đánh giá chung cho cả bảng xếp hạng của lượt đó, không riêng cặp Mới / Gốc.

## 3. Mức cải thiện thực chất

**Tách được hai nguồn cải thiện:**

- **Chạy QC thêm một lần, dù bằng thẻ cũ, đã giúp nhiều.** Bản đối chứng hơn bản gốc 39/44 lượt, chủ yếu về logic.
- **Phần riêng của thẻ mới là cảm xúc, chiều sâu và cái kết.** Nó đến từ mục "đáng nâng", tức quyền giao việc cho chỗ yếu chưa hỏng. Ở logic, thẻ mới không hơn: r102 và r104 còn thua bản đối chứng.

**Những cảnh đổi đáng giá nhất:**

| Phim | Thay đổi |
|---|---|
| r102 Ep11, Ep13 | Vanessa thú nhận "My store's drowning." Alicia tự nhắn "Give it to the yoga people." Video của chính Beatrice được bật giữa bàn ăn |
| r104 Ep11 | Victoria mở ba tin nhắn thoại bị gạt đi từ Ep2: "I listened to your whole message, that's all. Bye, V." |
| r103 Ep11, Ep13 | Nicole có đủ thời gian nói thật mà vẫn không dám. Evelyn cướp micro trước khi sự thật thắng |
| r101 Ep5, Ep13 | Bài đăng gây họa do chính Brittany gõ vì tự hào. Marcus mở phong bì và không gọi |
| r105 Ep9 | Leon kể lần Walter bước vào xưởng: "I raised Marcus." |
| r201 Ep9 | Lauren đặt tay lên vai Chloe, đúng chỗ bàn tay người bố ở Ep1 |

**Ba câu hỏi đặt ra trước đợt 2:**

1. *Tín hiệu có lặp lại ở r104 không?* Có, 6/6 lượt.
2. *r101 viết lại có đủ không?* Viết lại ở mức cảnh vá được các lỗ hổng và hơn bản gốc 8/8 lượt, nhưng chỉ nhẹ. Phần V2 làm tốt hơn, gồm trách nhiệm nợ đứng tên Brittany và thiện ý của Marcus ở Ep1, vẫn chưa có. Tôi chưa có bằng chứng rằng phải thiết kế lại cả phim.
3. *Phương án 2 có bắt được hook muộn của r102 không?* Không (mục 5).

## 4. Lỗi còn sót trong bản mới

Tôi đã đối chiếu các mục này với kịch bản, trừ chỗ ghi là chưa chắc.

| Phim | Còn sót | Thẻ cũ có bắt được không |
|---|---|---|
| r101 | Ep8: điện thoại ở bàn sảnh, cảnh sau nằm trên quầy bếp | có |
| r101 | Ep5: "He gave up everything for you" báo trước phát hiện ở Ep10 | có |
| r102 | Hook tới muộn | có |
| r102 | Ep10: chưa rõ vì sao Alicia không thể lấy séc mà không ký | có |
| r102 | Ep14: không nói đây là mặt bằng khác | có, đã sửa rõ hơn |
| r102 | Ep9: tin "I'll handle Lee tomorrow" là của Mama nhưng ghi thành "Andre's last message" | **không thẻ nào thấy** |
| r103 | Hook tới muộn | không |
| r104 | Ep2: ba tấm ảnh không có Kayla | có |
| r104 | Ep11: không rõ vì sao Evelyn không gọi trường hỏi ngày lễ | có |
| r104 | Ep11: mốc "3 WEEKS AGO" có thể hơi ngắn (chưa chắc) | lỗi mới sinh ra khi viết lại |
| r105 | Ep7: nổ máy trong gara tối, dễ hiểu là tự hại | có |
| r105 | Leon lộ diện muộn | không |
| r201 | Tiền cọc của khách và thương vụ của Nathan chưa đủ rõ | không |

**Độ ổn định của QC, tính theo mục "phải sửa":**

| Phim | Thẻ cũ | Thẻ mới | Trùng nhau | QC lúc sản xuất |
|---|---|---|---|---|
| r101 | 6 | 4 | 3 | 0 mở |
| r102 | 4 | 2 | 1 | 0 mở |
| r103 | 1 | 1 | 1 | 0 mở |
| r104 | 2 | 1 | 0 | 0 mở |
| r105 | 1 | 1 | 0 | 0 mở |
| r201 | 1 | 2 | 1 | 0 mở |
| **Tổng** | **15** | **11** | **6** | |

- Gộp lại có 20 lỗi. Mỗi lượt QC chỉ thấy 55–75% số đó, và con số thật còn cao hơn vì có lỗi cả hai cùng bỏ sót.
- r101 và r102 được sản xuất bằng model Opus 5.5, nên so với lần QC gốc của hai phim này không hoàn toàn ngang hàng. So thẻ cũ với thẻ mới trong thử nghiệm thì ngang hàng.
- **Hệ quả:** kết luận "Đạt, 0 lỗi mở" của pipeline hiện nay chưa đủ để tin là phim sẵn sàng quay.

**"Quay được ngay" theo giám khảo:**

| | Gốc | Đối chứng | Mới | V2 |
|---|---|---|---|---|
| r101 | 0/8 | **8/8** | 4/8 | 0/8 |
| r102 | 2/8 | 3/8 | 4/8 | 1/8 |
| r103 | 3/8 | 3/8 | **8/8** | 0/8 |
| r104 | 1/6 | **5/6** | 1/6 | không có |
| r105 | 0/6 | 3/6 | 1/6 | không có |
| r201 | 3/8 | 7/8 | 7/8 | 0/8 |
| **Tổng** | **9/44** | **29/44** | **25/44** | **1/32** |

Các chỗ còn cần sửa phần lớn là một câu hoặc một động tác, không phải viết lại phim.

## 5. Phương án 2 và mốc 30 giây

- Ở r102, thẻ cũ ghi hook muộn là "phải sửa" và đưa câu "retirement home" từ khoảng giây 61 lên giây 46 theo ước tính.
- Thẻ mới ghi rõ dòng 42.000 đô tới ở nửa sau Ep1, rồi kết luận "Không phải chỗ yếu".
- Lý do nằm ở câu tôi thêm vào thẻ: "Muộn hơn mốc chưa tự là lỗi". Câu này nhằm tránh đổi cảm xúc lấy giây, nhưng thành lối thoát cho QC.
- Phần còn lại của phương án 2, yêu cầu cái giá phải thấy trên màn hình, có dấu hiệu tốt ở r102 Ep11 nhưng chưa đủ để kết luận riêng.

Số giây vẫn là ước tính. Đoạn mở phim thật có thể chỉ bằng 0,72–0,78 lần, dựa trên nhịp dàn của hai phim, chưa có video thật.

## 6. Tác dụng phụ của viết lại

- **Dài thêm:** mục 7.
- **Trùng hợp tiện tay:** r102 Ep14, Lorraine tình cờ đi ngang đúng lúc treo biển.
- **Câu tả không quay được:** r102 Ep13, "no one at this table has ever heard her use that name".
- **Thoại giải thích:** r105 Ep1, câu thêm của Ray.
- **Chậm trước cao trào:** r104 Ep11, cảnh nghe tin nhắn dài và tĩnh. Victoria cũng đáng trách hơn khi vẫn chạy qua trường ở Ep12.
- **Bớt lửng:** r101 Ep13, Marcus nhận phong bì nên câu kết cũ mất một phần dư âm.
- **Người kiểm dễ dãi với đề xuất của chính mình:** cả 14/14 mục "đáng nâng" đều được chấm là hơn bản cũ. Không mục nào bị trả lại, dù giám khảo mù chỉ ra các điểm mất trên.

## 7. Thời lượng

Phút, theo công thức của công cụ chính thức.

| Phim | Đích | Gốc | Đối chứng | Mới | Mới so với đích |
|---|---|---|---|---|---|
| r101 | 30 | 27,9 | 28,6 | 29,4 | −2% |
| r102 | 30 | 30,2 | 30,7 | 32,0 | +7% |
| r103 | 30 | 32,8 | 33,1 | 33,8 | **+13%** |
| r104 | 30 | 31,4 | 31,7 | 32,7 | +9% |
| r105 | 30 | 32,3 | 32,5 | 33,0 | +10% |
| r201 | 15 | 16,4 | 16,6 | 16,7 | **+11%** |

Bản mới dài thêm trung bình khoảng 1,1 phút, bản đối chứng khoảng 0,4 phút. Viết lại chỉ thêm, không cắt bù.

## 8. Chi phí, model, thời gian

**Đợt 2 tốn 34,09 USD, vượt khung 25–30 USD khoảng 4,1 USD.** Tôi ước tính thấp: đợt 1 có r201 là phim ngắn 9 tập, còn cả ba phim đợt 2 đều 14 tập và có nhiều mục phải sửa hơn. Tôi không dừng lại để báo khi sắp vượt; đáng lẽ nên làm.

Mọi lượt chạy effort `medium`. QC, viết lại, kiểm lại dùng `claude-opus-5-6`; giám khảo dùng `claude-opus-5-6` và `claude-sonnet-5-6`. Tổng 88 lượt, không lượt nào lỗi.

| Bước, cả sáu phim | Lượt | Đầu vào mới | Ghi cache | Đọc cache | Đầu ra | USD | Giây máy |
|---|---|---|---|---|---|---|---|
| QC thẻ cũ | 6 | 94 | 781.723 | 2.254.254 | 167.097 | 10,05 | 1.401 |
| QC thẻ mới | 6 | 92 | 781.619 | 2.488.086 | 164.869 | 10,05 | 1.380 |
| Viết lại, đối chứng | 6 | 50 | 443.815 | 893.537 | 46.935 | 4,67 | 388 |
| Viết lại, mới | 6 | 52 | 473.291 | 923.075 | 71.237 | 5,40 | 585 |
| Kiểm lại, đối chứng | 6 | 68 | 594.366 | 2.903.290 | 68.571 | 8,10 | 850 |
| Kiểm lại, mới | 6 | 58 | 507.346 | 2.770.140 | 73.451 | 6,94 | 774 |
| Giám khảo Opus | 22 | 44 | 1.084.103 | 32.154 | 123.103 | 11,14 | 1.109 |
| Giám khảo Sonnet | 22 | 44 | 1.086.265 | 98.274 | 147.145 | 5,83 | 1.016 |
| Kiểm tra giám khảo (đợt 1) | 8 | 16 | 225.208 | 27.120 | 23.814 | 1,71 | 196 |
| **Tổng** | **88** | **518** | **5.977.736** | **12.389.930** | **886.222** | **63,87** | **7.699** |

| | Lượt | Đầu vào mới | Ghi cache | Đọc cache | Đầu ra | USD | Giây máy |
|---|---|---|---|---|---|---|---|
| Đợt 1 | 48 | 268 | 2.782.130 | 6.197.432 | 435.259 | 29,78 | 3.784 |
| Đợt 2 | 40 | 250 | 3.195.606 | 6.192.498 | 450.963 | 34,09 | 3.915 |

USD là giá niêm yết do CLI báo, chưa gồm phiên điều phối này. Nhiều lượt chạy song song nên thời gian chờ thật ngắn hơn.

**Nếu áp dụng thật:** QC không đắt hơn. Viết lại và kiểm lại thêm khoảng **2,1 USD và 4 phút** mỗi phim, so với phim trước đây được bỏ qua bước 8.

## 9. Gốc ở Intake hoặc Design (đợt 2)

| Phim | Vấn đề | Đã xử lý ở cảnh? |
|---|---|---|
| r101 | Thiết kế không định lúc Marcus nhận lại phong bì | có |
| r101 | `characters.md` còn vài dòng của phiên bản khác (Ep8, Ep1), trái với kịch bản | **không; cần sửa trước khi giao khâu video** |
| r102 | Bảng "ai biết gì" không ghi Beatrice đã kể gì cho Andre | có |
| r102 | Tấm séc không bị buộc vào chữ ký | chỉ ở bản đối chứng |
| r104 | "Gọi mỗi ngày" và "nhắn vào hộp thư" mâu thuẫn | có |
| r104 | Ngày lễ tra được, nhưng thiết kế không nói vì sao Evelyn không tra | chỉ ở bản đối chứng |

Sáu phim cùng một kiểu thiếu: **thiết kế không hỏi "người này sao không làm điều hiển nhiên?" và "người kia biết gì vào lúc này?"** Đó đúng là phương án 3, chưa được thử.

## 10. Đề xuất

Theo thứ tự, không mục nào thêm agent, công đoạn hay vòng QC:

1. **Chủ dự án đọc r102 Ep11 và Ep13, r104 Ep11 trước khi quyết.** Đây là chỗ giám khảo thấy hơn nhiều nhất. Nếu anh không thấy hơn thì dừng, vì giám khảo toàn là Claude.
2. **Giữ mục "đáng nâng" tối đa 3, được phép 0.** Bằng chứng tốt ở cả sáu phim.
3. **Bỏ câu "Muộn hơn mốc chưa tự là lỗi", trả lại câu cũ** cho tới khi có câu chữ tốt hơn được thử.
4. **Bù thời lượng:** thêm cảnh thì phải chỉ ra chỗ cắt tương đương khi phim đã ở hoặc vượt đích.
5. **Kiểm lại phải nêu điều mất nặng nhất** của mỗi mục "đáng nâng" trước khi được ghi "HƠN".
6. **Thử phương án 3 ở bước thiết kế trên một IDEA mới.** Đây là cách tấn công gốc của nhiều lỗi sót, thay vì tăng số lần Rewrite.

Mục 3, 4, 5 là chỉnh sửa rút ra từ kết quả này, **chưa được thử**. Chưa có gì được đưa vào pipeline chính thức.

**Đọc nhanh:** trong mỗi thư mục phim, `new\run\episodes-before\` là bản gốc, `new\run\episodes\` là bản mới, `old\run\episodes\` là bản đối chứng.
