# Audit tầng IDEA → Design → Writer, 26/12/2026

Chỉ đọc artifact có sẵn (20 phim r101–r119 và r201; soi kỹ r110, r113, r118, r119). Không gọi thêm model, không sửa thẻ, không commit.

## Kết luận
Trần hấp dẫn của phim được đặt ở **chuỗi sự kiện của Design**, và hiện không khâu nào buộc chuỗi đó phải mạnh. Khâu sau chỉ được làm cho nó đúng và viết hay hơn. Nên sửa ngay trong bước Design và Cổng 1 hiện có, không thêm lượt gọi.

## Bằng chứng then chốt: sự kiện mới làm phim khác đi, câu chữ mới thì không
| Phim thử | Bản viết lại thêm gì | "Muốn xem tiếp" (phiên mù) | Mức chênh |
|---|---|---|---|
| r110 | **Sự kiện:** nộp tiền ở tòa sát giờ, kẻ săn nhà thua trước mặt | 8/8 chọn bản mới | 8/8 "rõ" |
| r118 | **Sự kiện:** xe nổ máy, Daniel tưởng bố bỏ đi | 8/8 chọn bản mới | 8/8 "nhẹ" |
| r113 | Chứng minh và khoản trả tốt hơn trong cảnh có sẵn | 8/8 hòa | 8/8 "nhẹ" |
| r119 | Câu gọi lại, khoản trả trong cảnh có sẵn | 8/8 hòa | 8/8 "nhẹ" |

Hai sự kiện đó không có trong Design. r110 dựng hạn đấu giá suốt phim, nhưng thiết kế dừng ở lúc chạy đi nộp rồi sang "bốn tuần sau".
Giới hạn: bốn phim, người chấm là Claude, các phiên thường lặp ý nhau. Đây là quan hệ quan sát được, chưa phải nhân quả đã chứng minh.

## Trả lời năm câu hỏi
**1. Design đã khai thác tối đa IDEA chưa? Chưa.** Nó diễn IDEA thành cảnh tốt, nhưng ít cạnh tranh giữa các hướng:
- Ba phương án chỉ là ba dòng mỗi cái, do cùng một phiên viết rồi tự chọn. 18/19 phim có ghi lựa chọn chọn phương án A; A thường dài gấp rưỡi tới gấp đôi B, C.
- Người kiểm thiết kế bị cấm mở `candidates.md`, nên không ai biết có hướng mạnh hơn bị bỏ.

**2. Điểm yếu sinh ở đâu?** Phân loại của tôi:
| Điểm yếu | Gốc |
|---|---|
| r110: hạn đấu giá không có kết quả trên màn hình | Design |
| r110: mẹ không bị nói thẳng về đám tang | Design (QC thấy, đã bắt sửa) |
| r113: lời giải lộ từ Ep10, Ep12 hết bất ngờ | IDEA và Design. Kiểm thiết kế đã thấy (O5), chỉ ghi NOTE; QC gặp lại |
| r113: "ngày mai thì sao" chưa trả | Design |
| r118: hai mẹ con lặp chuyện tiền trong bếp | IDEA đặt khung, Design chia. Đã thấy (O6), chỉ ghi NOTE; QC gặp lại (R2) |
| r118: kết cục đoán được từ sớm | IDEA khóa |
| r118: Daniel không xin lỗi; giữa phim thiếu cú sợ mất bố | Design |
| r118: lỗ hổng "chở đi Tampa" ở Ep12 | **Writer** |
| r119: điếu văn, đồng xu, Curtis bị oan được gieo mà trả thiếu | Design không ghi; Writer được phép thêm nhưng không thêm |

Phần lớn có từ Design. Writer chủ yếu gây lỗ hổng cục bộ và bỏ lỡ chỗ gọi lại.

**3. Lựa chọn bị khóa có bó sáng tạo không? Có, ở hai lớp.**
- Thẻ 05 cấm Writer đổi bước ngoặt, cao trào, cách thắng, kết cục. Điều này đúng để giữ truyện, nhưng nghĩa là Design yếu thì không khâu nào cứu.
- IDEA càng khóa nhiều, Design càng ít đất. Ở r118, IDEA để ngỏ "điều gì khiến Daniel nghe ra sự thật"; Design lấp bằng nét chữ tay trái (Ep10) và bàn tay chặn tờ giấy (Ep11), được đạo diễn mù xếp mạnh nhất. IDEA 119 khóa gần hết: bốn trong năm khoảnh khắc mạnh nhất đã nằm sẵn trong IDEA.
- Mật độ: phim 30 phút trung bình có 13,4 cụm, trong khi thẻ 01 ước nửa giờ chứa khoảng mười cuộc đối đầu cùng cảnh nối. Hai phim 10 cụm dài 27,9 và 30,2 phút; các phim r107–r118 từ 12 cụm trở lên dài khoảng 32–33.

**4. Cải thiện ngay trong Design được không? Được.** 20/20 phim đều đã có vòng kiểm rồi sửa thiết kế; vòng đó đang dùng gần hết cho logic.

**5. Cổng có từ chối được kịch bản đúng mà chưa hấp dẫn không? Trên giấy có, thực tế gần như không.**
- Thẻ 03 cho phép FAIL khi "hụt đáng kể sức hút". Nhưng trong 53 mục phải sửa ở thiết kế, 47 (89%) là nhân quả hoặc liên tục; chỉ 2 có mã sức hút, đối đầu hay nhịp (G1, G3, G5). Ở QC kịch bản là 4/84.
- Khoảng 150 nhận xét khác của kiểm thiết kế thành NOTE, "không phải yêu cầu sửa". Chỗ chùng, chỗ đoán trước được rơi vào đây.
- Trong 204 kết luận QC ở `runs/`, không lần nào là "Sửa cấu trúc".
- Chuẩn so là "có hụt so với IDEA không". IDEA vừa phải thì bản vừa phải vẫn qua.

## Đề xuất: hai chỗ thay thế, không thêm bước
**Sửa 1, thẻ 01 mục 1.** Thay ba phương án ba dòng bằng ba **chuỗi sự kiện** trọn phim để chúng cạnh tranh thật. Dự thảo:
> Viết `candidates.md`: ba phương án, mỗi phương án là cả phim kể bằng khoảng tám tới mười sự kiện lớn, mỗi sự kiện một câu: chuyện gì xảy ra trước mắt người xem, và nó làm đổi điều họ đang chờ ra sao. Phần IDEA khóa giữ ở cả ba; phần IDEA để ngỏ là chỗ ba phương án phải khác nhau. Viết cả ba hết sức như nhau rồi mới chọn. Chọn chuỗi người xem khó bỏ dở nhất; sự kiện mạnh hơn ở phương án kia thì lấy sang nếu nhân quả vẫn đứng. Sự kiện nào người xem đoán được trọn vẹn, lặp trải nghiệm trước, hay bỏ đi không ai tiếc thì thay hoặc gộp. Hạn, lời đe dọa, vết thương đã dựng lớn thì kết quả của nó là một sự kiện nhìn thấy.

Ba nhãn `Story Engine:`, `Climax Action:`, `Victory Mechanism:` vẫn giữ ở mỗi phương án vì `tools/dna.py` kiểm đủ ba nhãn đó; công cụ không phải sửa. Phần cụm ở mục 4 phát triển từ chuỗi đã chọn.

**Sửa 2, thẻ 03 Cổng 1.** Đổi ngưỡng FAIL/NOTE cho sức hấp dẫn. Dự thảo, thay câu "Đủ cả chín câu vẫn FAIL khi…":
> Đủ cả chín câu vẫn FAIL khi phim đúng mà chưa đáng xem tiếp. Lấy ba khoảnh khắc yếu nhất: nếu ở một bước ngoặt, cao trào, khoản trả lớn hay một quãng dài, người xem đoán trước được trọn vẹn hoặc chỉ nhận lại điều đã có, và chính IDEA này cho phép một sự kiện mạnh hơn rõ rệt mà bạn nêu được trong một câu, thì đó là `phải sửa` (`Hụt: G1`), không phải NOTE. Người thiết kế không bắt buộc dùng sự kiện bạn nêu. Không nêu được thì là NOTE. Nhẹ, êm hay ít đối đầu tự nó không phải là yếu.

**Không đổi:** DNA, IDEA khóa, Writer, Script QC, hai người đọc, số agent.

**Rủi ro:** người kiểm có thể đòi cú lật cho có; phim có thể ồn hơn mà không hay hơn.

## Phép thử nhỏ nhất
IDEA 119, trong lab, dùng lại bản nạp và bản Writer cũ làm đối chứng (không tốn thêm). Chỉ chạy Design → chia tập → kiểm và sửa thiết kế → Writer, rồi so mù hai bản Writer. Ước khoảng 11 USD (lần trước các bước này tốn khoảng 10); trần đề nghị 15.

- **Đạt:** thắng ít nhất 3/4 phiên, ít nhất hai phiên ghi "rõ", và ít nhất 3/4 phiên nghiêng về bản mới ở "muốn xem tiếp", mặt đã hòa toàn bộ ở lượt trước. Không lỗi nặng mới; thời lượng không quá bản cũ.
- **Không đạt:** dừng, không vá thêm câu chữ.
- **Giới hạn:** IDEA 119 khóa nhiều nên là phép thử khó cho Sửa 1. Một lần chạy có thể do may rủi; đạt thì mới xin lặp lại trên một IDEA để ngỏ hơn trước khi nghĩ tới production.
