# Thử nghiệm Rewrite, giai đoạn 1, đợt 1: r103, r201, r105

Ngày 23/12/2026. Pipeline chính thức, DNA và các lượt chạy gốc không đổi. Mọi bản thử nằm ở `D:\MICRO_DRAMA_DNA_TEST_LOGS\LAB_REWRITE_P1_20261223\`.

## 1. Kết luận

1. **Có tín hiệu cải thiện, đủ để thử tiếp ba phim còn lại.** Bản viết lại theo thẻ mới được xếp trên bản pipeline ở cả 22/22 lượt so mù. Giám khảo luôn ghi mức chênh là "nhẹ", không lần nào ghi "rõ".
2. **Phần hơn không chỉ do chạy thêm một lượt.** Bản mới cũng đứng trên bản đối chứng (thẻ cũ, cùng số lượt) ở 22/22 lượt.
3. **Phương án 1 có tác dụng, phương án 2 chưa chứng minh được.** Cho QC giao việc "đáng nâng" tạo ra các cảnh hay hơn. Yêu cầu chấm theo IDEA gốc thì chưa bắt được hook muộn ở r103 và r105.
4. **Chưa đạt mục tiêu "sản xuất thẳng".** QC mới vẫn bỏ sót lỗi thật, và hai lượt QC trên cùng một phim tìm ra lỗi khác nhau.
5. **Giới hạn lớn nhất:** giám khảo là AI cùng hãng với người viết. Cần chủ dự án đọc vài cảnh để xác nhận (mục 9).

## 2. Cách thử

| Bản | Là gì |
|---|---|
| **Gốc** | Kịch bản cuối của pipeline hiện tại |
| **Đối chứng** | Chạy lại QC bằng thẻ **cũ**, sửa lỗi nó tìm ra, kiểm lại |
| **Mới** | QC bằng thẻ **mới** (phương án 1 + 2), viết lại có chọn lọc, kiểm lại |
| **V2** | Bản của ChatGPT (chỉ có ở r103 và r201) |

Bản đối chứng chỉ dùng cho thí nghiệm, không phải công đoạn đề xuất. Giám khảo là Opus 5.6 và Sonnet 5.6, không biết bản nào của ai, và vị trí các bản được đổi giữa các lượt.

**Kiểm tra giám khảo:** tôi chèn ba đoạn thoại vô thưởng vô phạt vào r103 và r105 rồi cho so với bản gốc. Trong 8 lượt, bản gốc thắng 6, hòa 2, bản chèn thêm thắng 0. Vậy giám khảo không thưởng cho bản chỉ dài hơn.

## 3. Kết quả so mù

Mỗi ô ghi số lượt thắng–thua–hòa của bản đứng trước.

| Tiêu chí | Mới / Gốc | Mới / Đối chứng | Đối chứng / Gốc | V2 / Gốc | Mới / V2 |
|---|---|---|---|---|---|
| Sức hút | 21–0–1 | 14–0–8 | 12–0–10 | 0–16–0 | 16–0–0 |
| Chiều sâu | 22–0–0 | 19–0–3 | 13–0–9 | 10–5–1 | 11–5–0 |
| Cảm xúc | 21–0–1 | 21–0–1 | 6–0–16 | 0–16–0 | 16–0–0 |
| Logic | 22–0–0 | 20–0–2 | 21–0–1 | **14–2–0** | **4–8–4** |
| Phần thưởng cuối | 16–0–6 | 16–0–6 | 0–0–22 | 1–14–1 | 15–0–1 |
| **Tổng thể** | **22–0–0** | **22–0–0** | 17–0–5 | 0–16–0 | 16–0–0 |

- Chạy lại thẻ cũ chủ yếu vá logic. Thẻ mới nâng thêm cảm xúc, chiều sâu và cái kết.
- Ở r105 cái kết hòa cả 6 lượt: bản mới không chạm tới nó.
- 22 lượt không phải 22 bằng chứng độc lập. Thực chất chỉ có ba phim, mỗi phim một lượt viết lại.

**"Quay được ngay" theo giám khảo:**

| Phim | Gốc | Đối chứng | Mới | V2 |
|---|---|---|---|---|
| r103 | 3/8 | 3/8 | **8/8** | 0/8 |
| r201 | 3/8 | 7/8 | **7/8** | 0/8 |
| r105 | 0/6 | 3/6 | **1/6** | không có |

r105 bản mới thấp vì còn cảnh nổ máy trong gara tối ở Ep7, dễ bị hiểu là tự hại. QC mới không thấy lỗi này; QC cũ thì thấy.

## 4. Điểm được, điểm mất của từng bản

### r103

| Bản | Được | Mất, tác dụng phụ |
|---|---|---|
| Mới | Ep11: Daniel dừng lại chờ, Nicole vẫn không dám nói, nên lời nói dối là do cô chọn. Ep13: Evelyn cướp micro ("She's been at his bedside since four"), nên sự thật phải giành mới có. Ep7: Samuel che sẹo, Nicole thấy. | Ep6: câu tả chỗ đứng hơi lộ ý vá lỗi. Samuel tự giấu sẹo hơi chệch với việc ông gợi Daniel hỏi ở Ep8. |
| Đối chứng | Ep4: "With you, that comes with the job. This man's an architect!" sắc hơn cách sửa của bản mới. | Ep8: câu giải thích bài hát nghe như thoại vá lỗi. Daniel nói ra cả hai trùng hợp mà vẫn không nghi. |
| V2 | Nhân quả chặt nhất: Daniel nghi và hỏi, Nicole tự nhận cha, lý do bữa trưa vẫn diễn ra, hậu quả công việc rõ. | Mất bàn tay chìa ra ở Ep1, "Ask me at the wedding", cảnh Daniel tự lần theo tường ảnh. Leonard làm lộ chuyện chiếc xe trước Ep14. |

### r201

| Bản | Được | Mất, tác dụng phụ |
|---|---|---|
| Mới | Ep9: Lauren đặt tay lên vai Chloe "where his used to be", khép lại bức ảnh Ep1. Ep3: giải thích được chiếc bánh hình sao. | Ep3: câu của Isaiah báo trước cú lộ. Ep2: chuyện sân bay nghe như cung cấp thông tin. |
| Đối chứng | Ep2: "What's five more?" đặt đúng lúc chìa bút, hay hơn bản mới. | Không nâng cái kết. |
| V2 | Rõ Nathan bán gì. Hai người phụ nữ phải trả giá thật khi giữ các đám cưới. | Mất hai mẩu giấy vàng và trận cười chung. Cao trào dài, nhiều thoại giao dịch. Ep4 có hai lượt thoại liền nhau của Jasmine. |

### r105

| Bản | Được | Mất, tác dụng phụ |
|---|---|---|
| Mới | Ep9: "I'm Walter Dawson. I raised Marcus." trả lời câu hỏi treo từ Ep1. Ep11: hiểu được vì sao Marcus không thấy Leon rời đi. | Ep1: câu thêm của Ray mang tính giải thích, kém "He what?" đứng một mình. Tôi đồng ý và khuyên bỏ câu này. Ep7 còn lỗi gara. |
| Đối chứng | Ep7: cửa gara mở, hết khả năng hiểu nhầm. | Ep9 và Ep11 giữ nguyên chỗ yếu. |

**V2 không phải bản chuẩn, nhưng chỉ ra đúng thứ QC đang thiếu.** V2 thua về sức hút và cảm xúc, nhưng thắng bản gốc về logic 14/16 lượt. Những thứ nó sửa, gồm kế hoạch của Evelyn, cái giá của chiến thắng ở r201 và thương vụ của Nathan, QC mới vẫn chưa giao đi sửa.

## 5. QC mới làm được gì và chưa làm được gì

| | Thẻ cũ | Thẻ mới |
|---|---|---|
| Lỗi phải sửa | 3 | 4 |
| Mục đáng nâng | không có | 6 |

- **Hai thẻ chỉ trùng nhau 2 lỗi:** vết sẹo ở r103 và chuyện sân bay ở r201. Ở r105, mỗi thẻ tìm ra một lỗi khác nhau.
- **Lần QC gốc cho cả ba phim đạt với 0 lỗi mở; chạy lại đúng thẻ cũ thì phim nào cũng có một lỗi.** Vì vậy báo cáo audit đã quy quá nhiều cho cách viết thẻ. Một phần là QC thiếu ổn định giữa các lần chạy.
- **Người kiểm lại chấm cả 6 mục đáng nâng là "hơn bản cũ".** Nó đang chấm đề xuất của chính mình. Câu của Ray ở r105 cho thấy nó dễ dãi: giám khảo mù coi đó là điểm mất.
- **Giới hạn 3 mục không bị lạm dụng:** các phim có 3, 1 và 2 mục. QC không cố lấp cho đủ.

## 6. Mốc hook 30 giây

Tôi so công thức đếm chữ với nhịp đã dàn cho khâu video của r102 và r201. Ở đoạn mở phim, thời lượng dàn chỉ bằng khoảng **0,72–0,78** lần ước tính.

| Phim | Ước tính theo chữ | Quy đổi | So với 30 giây |
|---|---|---|---|
| r102 | 115 giây | ~80–83 | muộn |
| r103 | 79 | ~57–62 | muộn |
| r105 | 70 | ~50–55 | muộn |
| r104 | 42 | ~30–33 | coi như đúng |
| r201 | 32 | ~23–25 | đúng |
| r103 V2 | 52 | ~37–41 | hơi muộn |

- **Bảng trong báo cáo audit đã nói quá.** Tôi đã ghi đính chính vào đó.
- Hệ số này chỉ dựa trên hai phim và là thời lượng **dàn dựng**, chưa phải video thật. Tôi không tìm thấy video đã render để đo.
- Tổng thời lượng phim thì công thức khá đúng, lệch khoảng 5%. Từng tập có thể lệch tới 30%.
- **Khuyên dùng mốc 30 giây làm tín hiệu cần nhìn lại, không làm cổng chặn.** V2 của r103 đưa cú bấm máy lên sớm hơn, nhưng bỏ bàn tay chìa ra và tràng vỗ tay. Giám khảo coi đó là mất sức nặng.

## 7. Vấn đề gốc ở Intake hoặc Design

Những mục này không ép Rewrite xử lý:

| Phim | Vấn đề | Gốc |
|---|---|---|
| r103 | Cú bấm máy nằm ngoài 30 giây | Intake tự nới mốc của IDEA |
| r103 | Kế hoạch của Evelyn và lý do bữa trưa vẫn diễn ra còn mỏng | Design |
| r201 | Hai người phụ nữ thắng khá dễ, ít phải trả giá | Design |
| r201 | Nathan bán gì, tiền cọc ở đâu chưa đủ rõ | Design |
| r105 | Leon lộ diện sau mốc 30 giây | Intake/Design |
| r105 | Không tập nào được giao kể việc Walter tìm tới Leon | Design. QC mới tự ghi mục này, và Rewrite đã xử lý được ở mức cảnh |

QC mới chỉ tự ghi được mục cuối. Năm mục còn lại do tôi và phần so sánh với V2 chỉ ra. Phương án 3 (sửa phép kiểm thiết kế) nhắm vào nhóm này và chưa được thử.

## 8. Thời lượng, chi phí, model

**Thời lượng phim** (công cụ chính thức, phút):

| Phim | Đích | Gốc | Đối chứng | Mới | V2 |
|---|---|---|---|---|---|
| r103 | 30 | 32,8 | 33,1 | **33,8** | 34,0 |
| r201 | 15 | 16,4 | 16,6 | **16,7** | 18,9 |
| r105 | 30 | 32,3 | 32,5 | **33,0** | không có |

Bản mới dài thêm 0,3–1,0 phút. r103 và r201 vượt đích khoảng 11–13%, quá sai số 10%. Rewrite hiện chỉ thêm, chưa biết cắt bù.

**Chi phí.** Mọi lượt đều chạy effort `medium`. Bước QC, viết lại và kiểm lại dùng `claude-opus-5-6`. 48 lượt đều xong, không lượt nào lỗi.

| Bước | Lượt | Đầu vào mới | Ghi cache | Đọc cache | Đầu ra | USD | Tổng thời gian máy |
|---|---|---|---|---|---|---|---|
| QC thẻ cũ | 3 | 52 | 377.409 | 1.169.161 | 84.212 | 4,94 | 724 giây |
| QC thẻ mới | 3 | 46 | 364.209 | 1.101.937 | 81.837 | 4,77 | 698 |
| Viết lại, đối chứng | 3 | 26 | 210.108 | 472.577 | 19.557 | 2,17 | 169 |
| Viết lại, mới | 3 | 26 | 225.481 | 479.111 | 31.967 | 2,54 | 264 |
| Kiểm lại, đối chứng | 3 | 30 | 250.276 | 1.349.167 | 29.107 | 3,47 | 377 |
| Kiểm lại, mới | 3 | 28 | 162.075 | 1.533.937 | 34.239 | 2,48 | 323 |
| Giám khảo Opus 5.6 | 11 | 22 | 483.080 | 16.077 | 59.247 | 5,05 | 540 |
| Giám khảo Sonnet 5.6 | 11 | 22 | 484.284 | 48.345 | 71.279 | 2,65 | 493 |
| Kiểm tra giám khảo (Opus) | 4 | 8 | 112.605 | 7.236 | 11.742 | 1,14 | 109 |
| Kiểm tra giám khảo (Sonnet) | 4 | 8 | 112.603 | 19.884 | 12.072 | 0,57 | 87 |
| **Tổng** | **48** | **268** | **2.782.130** | **6.197.432** | **435.259** | **29,78** | **3.784** |

- USD là giá niêm yết do CLI báo, không phải hóa đơn. Bảng không gồm token của phiên tôi dùng để dựng và phân tích.
- Nhiều lượt chạy song song nên thời gian chờ thật ngắn hơn tổng này.
- **Nếu áp dụng vào pipeline:** QC vẫn tốn như cũ. Viết lại và kiểm lại thêm khoảng 1,7 USD và 3 phút mỗi phim, khi phim đó trước đây được bỏ qua bước 8.

## 9. Điều chưa biết

- **Người xem thật có thích hơn không.** Mọi giám khảo đều là model Claude, và bản mới cũng do Claude viết. V2 do ChatGPT viết và bị xếp cuối 16/16 lượt về tổng thể, nên không loại trừ thiên vị văn phong.
- Kết quả có lặp lại không, vì mỗi phim mới viết lại một lần.
- Bản mới lên video ra sao.

**Cách kiểm tra nhanh nhất:** chủ dự án đọc r103 Ep11 và Ep13, bản gốc và bản mới. Đây là hai thay đổi lớn nhất.

- Gốc: `…\LAB_REWRITE_P1_20261223\r103\new\run\episodes-before\`
- Mới: `…\LAB_REWRITE_P1_20261223\r103\new\run\episodes\`

## 10. Đề xuất

**Chạy tiếp r101, r102, r104 với đúng thẻ mới hiện tại.** Giữ nguyên thẻ để kết quả sáu phim gộp được với nhau. Ước tính khoảng 25–30 USD, dựa trên chi phí đợt này.

Đợt 2 cần trả lời ba câu:
1. Tín hiệu có lặp lại ở r104 không? Đề xuất không được rút ra chủ yếu từ phim này.
2. Ở r101, phim yếu nhất, viết lại có đủ không, hay phải sửa từ thiết kế?
3. Phương án 2 có bắt được hook muộn của r102 không? Nếu vẫn không, nên bỏ hoặc viết lại phương án này.

Sau đợt 2 mới bàn việc chỉnh thẻ. Ba điểm đã thấy cần chỉnh: bù thời lượng khi thêm cảnh, chặn câu thoại giải thích, và việc người kiểm tự chấm đề xuất của mình. **Chưa nên đưa vào pipeline chính thức.**
