# Yêu cầu cho khâu thiết kế nhân vật: ngoại hình và trang phục phải khác nhau rõ (2026-10-22)

Gửi cho: người làm ảnh tham chiếu nhân vật, và người viết spec nhân vật ở bước SPECS.

## Vì sao phải sửa

- Render bộ chuẩn 01: Marcus, Dominic, Vincent bị vẽ lẫn mặt và đồ cho nhau khi gắn từ 2 ảnh trở lên cùng lúc. Có lúc đúng, có lúc sai với cùng một prompt.
- Marcus bị vẽ thành người tóc đen vest đen; Dominic bị đổi sang sơ mi xám và cà vạt của Vincent.
- Trong 597 đoạn, có 145 đoạn gắn chung từ hai nhân vật nam trở lên có ngoại hình gần nhau. Cặp gặp nhau nhiều nhất:
  - Dominic + Vincent: 95 đoạn;
  - Marcus + Dominic: 31 đoạn;
  - Dominic + Victor: 25 đoạn.
- Prompt không được tả tóc và quần áo (quy tắc của chủ dự án), nên **ảnh là nơi duy nhất mang nhận dạng.** Khi ảnh giống nhau thì không còn gì để phân biệt.
- Tài liệu Flow của Google cũng khuyên các ảnh tham chiếu nên có nền trơn và cùng một phong cách. Các hướng dẫn của bên thứ ba khuyên màu trang phục khác nhau giữa các nhân vật hay đứng chung.

## Hiện trạng (đo trên spec và ảnh)

| Nhân vật | Ảnh hiện có | Vấn đề |
| --- | --- | --- |
| Dominic (`BLACK-SUIT`) | Tóc đen, vest đen, **sơ mi đen hở cổ, không cà vạt, không găng** | Kịch bản ghi sơ mi trắng, cà vạt đen, găng tay. Ảnh mất cả ba dấu hiệu, nên còn gần như toàn đen |
| Vincent | Tóc đen, vest đen, sơ mi xám, cà vạt đen | Khác Dominic chỉ ở sơ mi xám. Spec ghi "tóc nâu sẫm" nhưng ảnh tóc đen |
| Marcus (`BLACK-SHIRT-STUDIO`) | Tóc vàng, sơ mi đen, quần xám | Tóc vàng đã khác hẳn, nhưng spec còn ghi "tóc nâu". Sơ mi đen giống áo của Dominic |
| Dominic `BLACK-SUIT` và Vincent `WHITE-SHIRT-SUIT` | | Spec của hai bộ này gần như trùng chữ: vest đen, sơ mi trắng, cà vạt đen. Chỉ khác màu tóc |

Báo cáo đầy đủ các cặp: `docs/nhan-vat-na-na-nhau.md`. Báo cáo này do `character-lookalikes.mjs` sinh ra từ chữ trong spec, nên chỉ để biết cặp nào cần xem trước. Ảnh mới là sự thật.

## Yêu cầu

**1. Chữ ký nhìn xa.**
- Hai nhân vật cùng giới có thể gặp nhau trong một đoạn phải khác nhau ở **ít nhất 2 trong 3** điều sau:
  - màu tóc cộng kiểu tóc;
  - màu chủ đạo của trang phục;
  - dáng người (cao hay thấp, vai rộng hay gầy, râu).
- Khác nhau phải nhìn ra được ở **toàn thân thu nhỏ**, không chỉ ở ảnh mặt.

**2. Dấu hiệu nhận ra từ xa** cho mỗi nhân vật nam chính: một thứ nhìn thấy được ở cỡ toàn thân và có trong kịch bản, ví dụ cà vạt khác màu, găng tay, sơ mi trắng, áo khoác, râu.

**3. Đúng dòng Trang phục của kịch bản.** Nếu cần đổi để dễ phân biệt, đổi ở ảnh và báo lại để cập nhật kịch bản, không đổi ngầm ở ảnh. Ví dụ hiện nay Dominic mất sơ mi trắng và cà vạt.

**4. Mỗi nhân vật nam chính có tông màu riêng, không dùng chung toàn đen.** Gợi ý để team cân nhắc, không bắt buộc:
- Dominic: vest đen kèm sơ mi trắng và cà vạt đen (đúng kịch bản).
- Vincent: tông xám than, tóc khác màu hoặc kiểu, dáng khác Dominic.
- Marcus: tóc vàng đã khác hẳn, nên giữ.
- Victor: tóc bạc, vest ba mảnh xám, cà vạt đỏ sẫm đã khác tốt, nên giữ.

**5. Nghiệm thu bằng ảnh ghép.** Ghép ảnh toàn thân của các nhân vật hay đứng chung thành một hàng (Dominic, Vincent, Marcus, Victor), thu nhỏ còn khoảng 1/4. Nếu nheo mắt không phân biệt được ai là ai thì làm lại. Làm bước này cho mọi bộ trang phục dùng chung với nhau.

**6. Ảnh một người, nền trơn, giữ cùng phong cách** giữa các ảnh (theo hướng dẫn của Flow).

**7. Cập nhật spec khi đổi ảnh.** Spec đang lệch ảnh (Marcus "tóc nâu" nhưng ảnh tóc vàng). Sau khi đổi ảnh, spec phải được sửa cho khớp, nếu không các bước sau đọc spec sai.

## Phần pipeline sẽ làm (chưa làm, cần duyệt)

- Chạy `character-lookalikes.mjs` ngay sau bước SPECS và đưa danh sách cặp cần xem cho người làm ảnh.
- Thêm cảnh báo khi một đoạn gắn chung từ 2 nhân vật cùng giới có điểm giống cao. Chỉ dùng để nhắc, không chặn.
- Tách đoạn khi hai nhân vật giống nhau không cần ở chung khung.
