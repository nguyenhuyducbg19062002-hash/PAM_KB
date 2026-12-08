# Nhân vật na ná nhau (cùng giới, cùng xuất hiện trong một prompt)

Phim: production-the-dons-forgotten-queen · 597 đoạn · 35 cặp cùng giới từng được gắn chung · 3 cặp giống từ 0.5 trở lên (thang 0–1, 1 = tóc và đồ cùng màu, cùng loại).

Điểm dựa trên chữ trong spec (tóc, màu, loại quần áo), không phải trên ảnh. Ảnh mới là sự thật về nhận dạng: cặp nào bị gắn cờ thì mở ảnh ra xem trước.

| Điểm | Tóc | Đồ | Số đoạn chung | Người 1 | Người 2 |
| --- | --- | --- | --- | --- | --- |
| 0.64 | 1.0 | 0.4 | 7 | `CHAR-MARCUS-BLACK-SHIRT-STUDIO`: dark brown combed-back hair, black open-collar shirt with rolled sleeves | `CHAR-VINCENT`: short dark brown hair, black suit over a mid-gray shirt, no tie |
| 0.60 | 1.0 | 0.3 | 3 | `CHAR-VINCENT-AGE-36-SUIT`: short dark brown hair, black suit over a mid-gray shirt, no tie | `CHAR-MARCUS-AGE-28-SHIRT`: neat dark brown hair, light white open-collar shirt with rolled sleeves, no tie |
| 0.55 | 1.0 | 0.3 | 2 | `CHAR-VINCENT`: short dark brown hair, black suit over a mid-gray shirt, no tie | `CHAR-NATHAN-DARK-BROWN-SUIT`: short dark brown hair, dark chocolate-brown suit, white open-collar shirt |

## Cặp cùng giới gặp nhau nhiều nhất (nguy cơ nhầm cao dù điểm chữ thấp: spec có thể lệch ảnh, ví dụ Marcus spec "tóc nâu", ảnh tóc vàng)

| Số đoạn chung | Điểm chữ | Người 1 | Người 2 |
| --- | --- | --- | --- |
| 42 | 0.20 | `CHAR-DOMINIC-WOUNDED-COAT`: rain-wet black hair, long black overcoat over a black shirt | `CHAR-VINCENT`: short dark brown hair, black suit over a mid-gray shirt, no tie |
| 25 | 0.20 | `CHAR-DOMINIC-BLACK-SUIT-RING`: black hair swept back, black bespoke suit, white shirt, black tie | `CHAR-VICTOR`: silver-gray hair combed back, dark charcoal three-piece suit, dark-red silk tie |
| 18 | 0.40 | `CHAR-DOMINIC-BLACK-SUIT-RING`: black hair swept back, black bespoke suit, white shirt, black tie | `CHAR-VINCENT`: short dark brown hair, black suit over a mid-gray shirt, no tie |
| 18 | 0.36 | `CHAR-MARCUS-NAVY-TUXEDO`: dark brown combed-back hair, deep navy tuxedo, navy bow tie | `CHAR-DOMINIC-BLACK-TUXEDO`: black hair swept back, black tuxedo with satin lapels, black bow tie |
| 18 | 0.20 | `CHAR-ELENA`: dark brown-black hair tied low, pale powder-blue long-sleeved dress | `CHAR-ISABELLA`: dark brown hair in a smooth low bun, cream trouser suit over a greige blouse |
| 18 | 0.09 | `CHAR-NATHAN-DARK-BROWN-SUIT`: short dark brown hair, dark chocolate-brown suit, white open-collar shirt | `CHAR-ADRIAN`: salt-and-pepper grey hair combed back, black formal suit with satin lapels, black tie |
| 15 | 0.15 | `CHAR-ELENA-BLACK-GOWN`: dark brown-black hair in a low bun, long black evening gown | `CHAR-CHLOE`: long golden-blonde waves, champagne-gold evening gown, diamond jewelry |
| 15 | 0.10 | `CHAR-MARCUS-NAVY-TUXEDO`: dark brown combed-back hair, deep navy tuxedo, navy bow tie | `CHAR-ADRIAN`: salt-and-pepper grey hair combed back, black formal suit with satin lapels, black tie |
| 14 | 0.00 | `CHAR-CHLOE-GOLD-GOWN-WINE`: damp golden-blonde waves, champagne-gold gown with wet wine stains, diamond jewelry | `CHAR-ISABELLA`: dark brown hair in a smooth low bun, cream trouser suit over a greige blouse |
| 13 | 0.30 | `CHAR-CHLOE-GOLD-GOWN-WINE`: damp golden-blonde waves, champagne-gold gown with wet wine stains, diamond jewelry | `CHAR-ELENA-BLACK-GOWN-STAINED`: dark brown-black hair in a low bun, black evening gown with a wet champagne stain |
| 13 | 0.27 | `CHAR-DOMINIC-CREAM-TUXEDO`: black hair swept back, pale cream tuxedo jacket, white shirt, black bow tie | `CHAR-VINCENT-WHITE-SHIRT-SUIT`: short dark brown hair, black suit, white shirt, black tie |
| 11 | 0.32 | `CHAR-ELENA-BLUE-CARDIGAN`: dark brown-black hair tied low, powder-blue dress under a cream knit cardigan | `CHAR-ISABELLA`: dark brown hair in a smooth low bun, cream trouser suit over a greige blouse |
