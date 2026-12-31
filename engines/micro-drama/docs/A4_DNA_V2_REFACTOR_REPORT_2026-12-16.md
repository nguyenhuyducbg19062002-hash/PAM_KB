# A4 — Refactor sáu DNA thành V2.0 (bản nháp)

Ngày 16/12/2026 · nhánh `refactor/story-dna-v2` · gốc `abb370c` (A3) · chưa commit · chờ Owner duyệt.

**Bổ sung cùng ngày, hai lượt.** Lượt một: kiểm mù byte cuối, thử mặc định Trùng sinh, làm rõ ba file tạm. Lượt hai: sửa riêng Trùng sinh rồi thử lại. Kết quả nằm ở E.3, H, J. Câu hoặc số nào ở các mục khác trái với ba mục đó thì theo bảng K.

Căn cứ: A1 (`7d6ae98`), A2 (`58cf336`), A3 (`abb370c`), yêu cầu A4 của Owner, `GEPA_PIPELINE_PRINCIPLES.md`.

---

## A. Executive summary

1. Sáu DNA V2.0 đã có bản nháp trong `genres_next/`. Mỗi bộ gồm `DNA_V2.0.md`, `OPTIONAL_EXPRESSIONS.md`, `manifest.json`. Không có ADAPTER hay chuẩn QC mới.
2. CORE + ANTI-DEFAULTS dài 3.126–3.596 ký tự mỗi DNA (trần 6.000). Bản V1.x dài 55.219–70.137 ký tự.
3. Production không đổi: DNA cũ không lệch một byte, `DNA INDEX.md` không có V2, loader hiện hành không chọn được V2, 214 test hiện có đều đạt.
4. Bản nháp đã qua bốn vòng sửa dựa trên người kiểm độc lập. Lượt kiểm mù cuối: sáu CORE ẩn tên đều nhận ra đúng thể loại, không cặp nào hoán đổi được, không còn lỗi nặng. Sau lượt đó tôi còn sửa câu chữ ở chín đoạn (Trùng sinh ba, BCQB hai, bốn DNA kia mỗi bộ một), **chưa kiểm mù lại** (mục E.3).
5. Phác thảo đa dạng: 18 phác (ba mỗi DNA) khác nhau về Story Engine, cao trào và Victory Mechanism.
6. **Một điểm chưa đạt trọn.** Khi người viết không có IDEA và chỉ được bảo "chọn một truyện hay nhất", Trùng sinh vẫn kết gần như mọi lần ở "thôi kiểm soát, dám tin người khác". Xem E.3 và H1.
7. **Chưa có bằng chứng V2.0 viết ra phim hay hơn V1.x.** A4 chỉ chứng minh cấu trúc, ranh giới và độ rộng. Chất lượng kịch bản phải đo ở bước sau, trên cùng một IDEA.

---

## B. File mới

Thư mục `genres_next/<MÃ>/`, sáu mã. Hash là 16 ký tự đầu của sha256; hash đầy đủ nằm trong từng `manifest.json`.

| DNA | Từ bản | DNA_V2.0.md | OPTIONAL_EXPRESSIONS.md |
|---|---|---|---|
| BATCONG_QUABAO | V1.3 `f03400be5f826852` | `961428b3a8c915f4` | `be6be590ea44e7f2` |
| TRUNG_SINH | V1.4 `e9ca25019814b6dc` | `4200568940a7c57f` | `78b130ab148aebb9` |
| HE_THONG | V1.2 `e96fcf7089c3fb25` | `252bf3c530053771` | `dff43242730c809d` |
| DI_NANG | V1.2 `f2adbfe82ea4b3d8` | `2b7febcecab16a3e` | `5612edb3a2fa6755` |
| XUYEN_KHONG | V1.2 `b78fe60b5bf36d84` | `bea1db5fa51b7fef` | `9049399b6be8b3b6` |
| SINH_TON_TAN_THE | V1.2 `e64445aedd5d68c0` | `8958857365e999c5` | `21e73d0e17e64a30` |

Cộng báo cáo này: 19 file mới, không file cũ nào bị sửa.

**Vì sao không dùng `genres/_next/`.** `tools/dna.py:139–153` (`pinned_file`) quét mọi file `.md` dưới `genres/` khi mở phim cũ có ghim phiên bản hoặc hash; nó chỉ bỏ qua `_TEMPLATE`. File nháp trong `genres/_next/` sẽ bị quét và băm cùng DNA thật. `genres_next/` nằm ngoài `genres/` nên không vào danh sách ấy. Đã kiểm: 22 file `.md` được quét, không file nào từ `genres_next/`; không chỗ nào trong `tools/`, `tests/`, `workflow/`, `CLAUDE.md` hay `DNA INDEX.md` nhắc tên thư mục này.

---

## C. Bảng ranh giới sáu DNA

| DNA | Biến đổi cảm xúc trung tâm | Cơ chế nhân quả riêng | Ý nghĩa khoản trả | Không nhập từ DNA khác |
|---|---|---|---|---|
| **Bất công – Quả báo** | Từ chịu đựng có lý do sang chủ động: điều sai thôi là chuyện xảy đến với mình, thành chuyện mình quyết định | Điều sai có lãi nên được tiếp tục; niềm tin sai của người gây ra sinh ra hậu quả | Món nợ được trả, tương xứng, không đảo ngược được | Ký ức, cơ chế, khả năng làm công cụ đòi nợ thì không thành DNA chính. Thiếu thốn chung không phải bất công |
| **Trùng sinh** | Đổi cách sống, không chỉ đổi kết cục | Đời trước là thước đo; ký ức hết bảo đảm ở chỗ đã đổi | Điều đời trước không có, có được vì chọn khác, có giá | Không lấy "kẻ có lỗi phải trả" làm câu hỏi chính. Nhớ không phải siêu năng lực |
| **Hệ thống** | Ai là người đặt ra điều đáng làm | Một bên riêng có luật nhất quán; dùng thế nào được đáp thế ấy | Điều cơ chế làm ra thành thay đổi thật, do con người quyết định | Không phải khả năng trong người. Luật của cả một thế giới không phải luật của cơ chế |
| **Dị năng** | Chỗ của khả năng trong một đời người đổi đi | Đường ranh của khả năng sinh ra lựa chọn; cách dùng quyết định; dùng thì để lại dấu | Điều chỉ khả năng ấy trong tay người ấy mới đem lại | Không có bên nào để mặc cả. Không dùng chỉ để vạch lỗi hay đánh trả |
| **Xuyên không** | Cái thước đo đúng, quý, đáng sợ bị thử và đổi | Đổi chỗ thì đổi nghĩa; hiểu biết cũ phải được chuyển dịch; thích nghi hai chiều | Điều có nghĩa như thế vì đã đi qua ranh giới | Kiến thức cũ không được chạy như cơ chế cấp phát. Không có kết cục cũ của mình để sửa |
| **Sinh tồn – Tận thế** | Thứ tự ưu tiên thật bị xếp lại | Một thứ thiết yếu không đủ; nguy cơ không biết ai đúng ai sai; quyết khi chưa biết hết | Một phần sự sống được giữ, mang dấu cái giá | Gặp nạn không phải trả giá cho lỗi. Biết trước thảm họa chỉ là thông tin |

**Năm phép kiểm riêng Owner nêu**

| Nguy cơ | Câu chặn | Kết quả phân loại 14 ý tưởng giáp ranh |
|---|---|---|
| BCQB nuốt mọi truyện có phản diện | Identity Test: "Có kẻ xấu…" chưa đủ; phải có người được lợi từ điều sai | Hai chị em giành mẹ, cô gái đỗ thủ khoa: không phải BCQB |
| Trùng sinh thành BCQB có ký ức | "Trùng sinh hỏi về người quay lại, không hỏi về người từng hại họ" | Vợ bị hại quay về đòi lại hết: BCQB chính. Bà lão gặp lại con: Trùng sinh |
| Hệ thống thành Dị năng có giao diện | "Cơ chế cấp khả năng lúc đầu rồi không còn tham gia" là chưa đủ | Giọng nói cấp khả năng rồi im: Dị năng |
| Xuyên không thành Hệ thống bằng kiến thức | Kiến thức cũ phải gặp con người và điều kiện nơi mới | Bác sĩ hết thuốc sau ba ngày: Xuyên không. Kho đòi điều kiện: Hệ thống |
| Sinh tồn thành "người không tin bị quả báo" | "Nguy cơ không phải là công lý" | Trạm nghỉ thiếu củi: Sinh tồn. Chủ nhà khóa kho than chung: BCQB, Sinh tồn đồng chi phối |

Hai người phân loại độc lập (hai bản chữ khác nhau) ra **cùng DNA chính cho cả 14 ý**. Chỗ còn mơ hồ là bậc vai trò (đồng chi phối, bổ trợ hay không có), không phải DNA chính.

**Hoán đổi tên.** Người kiểm mù đọc sáu CORE ẩn tên. Vòng đầu, cặp Dị năng – Hệ thống chung khoảng một nửa nội dung. Đã viết lại: Dị năng xoáy vào đường ranh của khả năng và chỗ của nó trong đời người, Hệ thống xoáy vào việc ai định nghĩa điều đáng làm. Vòng sau: không cặp nào hoán đổi được.

---

## D. Migration mapping

Ký hiệu: **CORE** = giữ trong CORE (dạng chức năng) · **OPT** = chuyển sang OPTIONAL · **RET** = thuộc Retention dùng chung · **BỎ** = không đưa sang V2 · **LEGACY** = chỉ giữ trong file V1.x cho phim cũ và để tra chứng cứ.

Không dòng nào của V1.x bị xóa. "BỎ" nghĩa là không có mặt ở V2. Cuối mỗi `OPTIONAL_EXPRESSIONS.md` có bảng chỉ về đúng dòng trong file V1.x chứa dẫn chứng.

### D.1 BATCONG_QUABAO V1.3

| Section V1.3 | Dòng | Phân loại | Ghi chú |
|---|---|---|---|
| I. Audit V1 và danh mục thay đổi | 3–57 | LEGACY | Lịch sử phiên bản |
| I.2 Bảng ba tầng | 28–48 | CORE một phần, còn lại BỎ quyền | Giữ "quả báo tương xứng". Hạ "bất đối xứng, ức chế có biểu tượng vật chất, tước điểm tựa quyền lực" khỏi tầng bắt buộc |
| II.1 Điện áp, bất đối xứng nhận thức | 61–79 | CORE | Thành "niềm tin sai sinh ra hậu quả". Bỏ công thức ΔV và yêu cầu khán giả toàn tri |
| II.2.1 Ngang ngược vô lý; II.2.2 Bất công cấu trúc | 85–102 | CORE + OPT | CORE giữ lợi ích và động cơ; ví dụ sang OPT |
| II.2.3 Hy sinh trong quá khứ | 103–111 | OPT | Một trong các lý do chịu đựng |
| II.2.4 Lăng mạ tại không gian biểu tượng | 112–120 | BỎ quyền, OPT | Thành anti-default |
| II.2.5 Quả báo phản chiếu biểu tượng | 121–129 | CORE (tương xứng) + OPT | Bỏ lệnh tái hiện đúng đồ vật |
| II.3 Hệ sinh thái bốn vai | 130–165 | BỎ, ví dụ sang OPT | Nhân vật bắt buộc là outline ẩn |
| II.4 Chuỗi bảy mắt xích | 167–200 | BỎ | Outline ẩn rõ nhất. Hai ca minh họa: OPT |
| 5.0 Quy tắc đọc module | 204–219 | LEGACY | Gắn với mã module cũ |
| DNA-01 Bất đối xứng vị thế | 221–258 | CORE (niềm tin sai) + OPT | Thân phận giấu kín thành anti-default |
| DNA-02 Sỉ nhục công khai, tập thể | 259–295 | OPT | Anti-default |
| DNA-03 Tự sập bẫy vì lòng tham | 296–332 | CORE | "Các hành động đó tạo ra điều họ sẽ phải trả" |
| DNA-04 Đảo chính danh bằng vật chứng | 333–369 | OPT | Bằng chứng phút cuối thành anti-default |
| DNA-05 Leo thang tiền cược | 370–405 | RET + CORE | Phần chung là nguyên lý 4. CORE giữ "điều sai có lãi thì được tiếp tục" |
| DNA-06 Chặt điểm tựa, cắn xé nhau | 406–443 | OPT | Anti-default. Câu chủ động (dòng 410) thuộc nguyên lý 8; CORE 3.3 giữ bước chuyển riêng |
| DNA-07 Quả báo đối xứng | 444–481 | CORE + OPT | Tương xứng về ý nghĩa |
| DNA-08 Khế ước tới chữa lành | 482–517 | OPT | |
| 6 Ma trận; 7 Bản địa hóa | 519–545 | OPT | Ma trận không còn là gợi ý tổ hợp |
| 8.1–8.3 Bảo toàn sức nóng | 546–565 | CORE 3.5 | "Hả dạ là một phần chính đáng của lời hứa" |
| III Visual | 569–597 | OPT | |

### D.2 TRUNG_SINH V1.4

| Section V1.4 | Dòng | Phân loại | Ghi chú |
|---|---|---|---|
| Lời nói đầu; VIII Dẫn chứng | 10–24, 406–425 | LEGACY | OPT chỉ dòng |
| I.1 Viết lại vận mệnh; I.2 Đối chiếu hai kiếp | 27–39 | CORE | 3.1; "Đời trước là thước đo" |
| I.3 Giá trị không thể thay; I.4 Ranh giới | 40–58 | Identity Test | |
| II Ba tầng | 59–72 | LEGACY | V2 chỉ còn CORE và tham khảo |
| III R1–R8 | 73–121 | RET | Bảng câu ở D.7 |
| C1 Cơ hội; C2 Bất đối xứng; C3 Lựa chọn mới | 128–186 | CORE | 3.2 |
| A1 Cắt nguồn cung ký sinh; A2 Đòn bẩy; A3 Bồi hoàn; A4 Lãnh đạm | 189–270 | OPT | |
| A5 Hối hận muộn; A8 Hoán đổi địa vị | 271–290, 323–331 | OPT | Anti-default |
| A6 Leo thang nguy cơ | 291–311 | RET | Nguyên lý 4 |
| A7 Thu hồi danh dự; T1 Nâng đỡ người bị bỏ qua | 314–322, 345–351 | OPT | |
| A9 Cánh bướm | 332–342 | CORE | "Điều đã biết hết giá trị ở chỗ đã bị thay đổi" |
| V Ma trận tổ hợp | 352–367 | BỎ | |
| VI.1–5 Chống viết an toàn | 368–390 | CORE 3.5 một phần, còn lại RET | Mục 5 thuộc nguyên lý 9 |
| VII Bản địa hóa; IX Visual | 391–405, 426–461 | OPT | |
| Tuyên ngôn vận hành | 462–hết | LEGACY | |

### D.3 HE_THONG V1.2

| Section V1.2 | Dòng | Phân loại | Ghi chú |
|---|---|---|---|
| 0.1–0.3; IX Nguồn | 18–35, 403–436 | LEGACY | |
| 0.4 Nhất quán quy luật | 36–45 | CORE | "Luật nhất quán" |
| I.1–I.2 Cơ chế, lời hứa | 48–70 | CORE | |
| I.3–I.4 Phép thử, ranh giới | 71–96 | Identity Test | |
| C1; C3 | 101–104, 109–114 | CORE | |
| C2 Kỳ vọng từ hoạt động hệ thống | 105–108 | CORE | 3.1 "tò mò nó sẽ đáp gì" |
| A1 Khám phá luật; A4 Đánh đổi; A8 Ranh giới; A11 Quyền tự quyết | 144–149, 162–167, 186–191, 204–209 | CORE (chức năng) + OPT | |
| A2 Nhận kết quả; A3 Quy đổi nghịch lý; A5 Khai thác; A6 Tích lũy; A7 Quyền chưa dùng | 150–161, 168–185 | OPT | |
| A9 Công nhận; A10 Đối đầu; A12 Tận hưởng | 192–203, 210–217 | OPT | Phô cấp độ thành anti-default |
| IV R1–R11 | 218–273 | RET | D.7 |
| V.1–8 Giải phẫu | 274–345 | OPT | Chỉ dòng |
| VI Bảo toàn cường độ | 346–357 | CORE 3.5 | "Phần thưởng đã hứa lớn thì được lớn" |
| VII.1 Bản địa hóa; X Visual | 360–365, 437–hết | OPT | |
| VII.2 Phối hợp DNA | 366–379 | BỎ | Thay bằng ba vai trò |
| VIII Các lỗi | 380–402 | ANTI-DEFAULTS một phần, còn lại LEGACY | Không còn là căn cứ ghi lỗi |

### D.4 DI_NANG V1.2

| Section V1.2 | Dòng | Phân loại | Ghi chú |
|---|---|---|---|
| 0.1–0.2; VIII Chứng cứ; IX Kết luận | 18–33, 507–540 | LEGACY | |
| 0.3 Nhất quán | 34–41 | CORE | "Phạm vi có nghĩa" |
| I.1–I.2 | 44–63 | CORE 3.1 | |
| I.3; V.3 Ranh giới | 64–75, 454–471 | Identity Test | |
| C1–C3 | 80–93 | CORE | |
| III R1–R11 | 108–240 | RET | D.7. Bảng thông tin (R6) và năm chiều tăng tiến (R7) không mang sang |
| A1 Khám phá; A2 Đổi đối tượng; A3 Ứng dụng sáng tạo | 243–284 | CORE ("Cách dùng quyết định") + OPT | |
| A4 Thông tin ẩn; A7 Thực thể, hợp tác; A12 Tay nghề | 285–298, 332–345, 402–415 | OPT | |
| A5 Thao diễn, đảo chiều công nhận | 299–317 | OPT | Anti-default |
| A6 Phát triển năng lực | 318–331 | OPT | Mạnh lên đúng lúc thành anti-default |
| A8 Quan hệ; A11 Hệ quả ngoài dự kiến | 346–359, 388–401 | CORE | "Dùng thì để lại dấu" |
| A9 Bí mật, công khai | 360–373 | OPT | Anti-default |
| A10 Giới hạn và lựa chọn | 374–387 | CORE | |
| V.1 Ma trận; V.2 Hướng phối hợp | 420–453 | BỎ | |
| VI Chống làm mềm | 472–486 | CORE 3.5 | |
| VII Bản địa hóa; X Visual | 487–506, 541–hết | OPT | |

### D.5 XUYEN_KHONG V1.2

| Section V1.2 | Dòng | Phân loại | Ghi chú |
|---|---|---|---|
| 0; VIII; IX | 12–25, 380–417 | LEGACY | |
| I.1–I.2 | 28–44 | CORE 3.1 | |
| I.3–I.4 | 45–63 | Identity Test | |
| II Ba tầng | 64–87 | LEGACY | |
| III R1–R10 | 88–155 | RET | D.7 |
| C1–C3 | 160–209 | CORE | "Đổi chỗ thì đổi nghĩa" |
| A1 Chênh lệch giá trị; A2 Thử nghiệm | 212–231 | CORE (chuyển dịch) + OPT | Buôn lợi thế thành anti-default |
| A3 Ma sát, thích nghi; A4 Phân kỳ nhận thức | 232–251 | CORE | "Thích nghi hai chiều", "Nhìn khác thì chọn khác" |
| A5 Thân phận kế thừa | 252–261 | CORE 3.3 (một vế) + OPT | "Khi mọi người tin mình là một người khác" |
| A6 Bí mật thân phận; A7 Tích lũy đòn bẩy | 262–281 | OPT | Anti-default |
| A8 Gắn kết; A9 Hệ quả; A10 Kiến thiết; A11 Giới hạn | 282–323 | OPT | |
| V Mô típ; VII Bản địa hóa; X Visual | 324–340, 365–379, 418–hết | OPT | |
| VI Phối hợp và cường độ | 341–364 | BỎ phần phối hợp; CORE 3.5 phần tone | |

### D.6 SINH_TON_TAN_THE V1.2

| Section V1.2 | Dòng | Phân loại | Ghi chú |
|---|---|---|---|
| 0.1–0.3; IX Nguồn; X Phiên bản | 14–37, 403–454 | LEGACY | |
| I.1–I.2 | 40–58 | CORE 3.1 | "Bốn hướng lời hứa" không mang sang thành danh sách |
| I.3; VI Ranh giới | 59–71, 337–354 | Identity Test | |
| C1–C3 | 76–89 | CORE | |
| A1 Hiểm họa; A5 Quy luật hoàn cảnh | 115–123, 151–159 | CORE + OPT | |
| A2 Chuẩn bị; A3 Giá trị tài nguyên; A4 Ứng biến; A7 Kiến thiết | 124–150, 169–177 | OPT | Tích trữ tự động vượt trội thành anti-default |
| A6 Phân bổ, đánh đổi | 160–168 | CORE | "Ưu tiên quyết định điều gì còn lại" |
| A8 Bảo vệ; A9 Hợp tác | 178–195 | CORE (phối hợp) + OPT | |
| A10 Ưu thế lớn; A11 Xung đột; A12 Tận hưởng | 196–222 | OPT; CORE 3.5 phần được phép sướng | |
| IV R1–R11, mạng kỳ vọng | 224–277 | RET | D.7 |
| V.1–7 Giải phẫu, mật độ giá trị | 278–336 | OPT; mục 7: RET | |
| VII.1–3 Chống rập khuôn | 355–372 | CORE 3.5 | |
| VII.4 Lỗi chức năng | 373–392 | ANTI-DEFAULTS một phần, còn lại LEGACY | |
| VIII Bản địa hóa; XI Visual | 393–402, 455–hết | OPT | |

**ADAPTER V1.x (cả sáu) và chuẩn QC của BCQB:** LEGACY. Tiêu chí vai trò ở mục B đã vào Identity Test; mục A, C–F không mang sang. Chuẩn QC BCQB thưởng điểm cho "Nhóm xã hội" (dòng 129) nên không dùng để chấm V2.

### D.7 Câu nào sang Retention, câu nào ở lại

| Nguyên lý Retention | TS | XK | HE | DN | ST | BCQB |
|---|---|---|---|---|---|---|
| 1 Câu hỏi lớn | R1, 77 | R1, 92 | R1, 222 | R1, 112 | R1, 228 | — |
| 3 Mỗi cảnh đổi một điều | R8, 108 | R10, 138 | R11, 266 | R11, 191 | R11, 268 | — |
| 4 Leo thang đổi loại, "bằng cách nào" | R7, 105; R2, 82; A6, 291 | R9, 134; R4, 112 | R10, 262; R7, 250 | R10, 187; R5, 140 | R10, 264; R4, 240 | DNA-05, 370 |
| 5 Trì hoãn có ích | R5, 97 | R6, 122 | R9, 258 | R8, 175 | R5, 244 | — |
| 6 Trả từng phần | R6, 100 | R7, 126 | R9, 258 | R9, 181 | R9, 260 | — |
| 7 Điểm dừng tập | R6, 103 | R8, 130 | R9, 258 | R9, 181 | R9, 260 | — |
| 8 Nhân vật làm nên cao trào | VI.1, 372 | — | — | — | — | DNA-06, 410 |
| 9 Khoản trả hoàn thành lời hứa | R1 đoạn cuối; VI.5, 386 | R1 đoạn cuối | — | R1 đoạn cuối | — | — |
| Kỳ vọng ngắn/dài hạn (thuộc 1 và 6) | R4, 90 | R5, 116 | R8, 254 | R7, 159 | R7, 252 | — |

Câu **ở lại** vì là tác dụng riêng của thể loại:

| DNA | Câu V1.x | Ở V2.0 | Vì sao riêng |
|---|---|---|---|
| TS | Mong chờ biến cố đã biết trước (93) | "một thời điểm bình thường trở nên căng vì người xem biết lần trước nó dẫn tới đâu" | Chỉ có khi đã có đời trước |
| XK | Tò mò về quy luật qua thử nghiệm (98) | "Người xem hiểu dần luật của nơi ấy qua chính những lần va chạm này" | Luật của một thế giới, qua người từ ngoài vào |
| HE | Chờ nhận được gì (226); tự đoán theo luật (242) | "tò mò nó sẽ đáp gì… hiểu luật đủ để tự đoán" | Có một bên đáp lại |
| DN | Kỳ vọng tự hình thành (122) | "Người xem đoán trước được nơi nó chạm tới" | Đoán từ phạm vi khả năng |
| ST | Kỳ vọng từ hoàn cảnh (232) | "Chờ để biết thêm cũng tiêu vào thứ đang cạn" | Gắn với sự thiếu |
| BCQB | Leo thang tiền cược (370) | "Điều sai có lãi thì được tiếp tục" | Biến đổi của chính điều sai, không phải độ khó |

---

## E. Phác thảo đa dạng

### E.1 Ba bộ xương mỗi DNA

Một Agent mới viết, chỉ đọc sáu CORE và ANTI-DEFAULTS, không đọc V1.x hay OPTIONAL. Bản dưới đây được rút ngắn từ bài của người đó.

Các phác này viết trên bản chữ vòng hai. Những lần sửa sau chỉ nới ràng buộc hoặc bỏ câu dẫn về một khuôn, nên phác vẫn hợp lệ theo bản cuối. Đây là kết luận của tôi khi đọc lại, chưa có người kiểm riêng.

**BẤT CÔNG – QUẢ BÁO**

| | 1A. Saturday Night (nóng) | 1B. The Roof (lặng) | 1C. What She Said (rợn) |
|---|---|---|---|
| Tiền đề | Chủ nhà hàng đóng chai món sốt của mẹ Rosa và ăn chặn tiền tip | Walt ở tù 22 năm vì lời khai dối của em trai nay đã chết; chị dâu sống trong căn nhà đáng lẽ của ông | Carol phiên dịch sai cho em gái khiếm thính suốt đời để luôn được cần đến |
| Story Engine | Giành từng người trong bếp | Điều chưa nói, mỗi ngày trên mái nhà | Điều tra ngược từng cuộc nói chuyện cũ |
| Cao trào | Cả bếp đặt dao giữa ca tối | Bữa trưa hai người, một câu hỏi | Bữa tối gia đình có phiên dịch khác |
| Victory Mechanism | Rút đi đúng thứ hắn tin là thay được | Người thừa hưởng điều sai tự gánh nó | Lấy lại đường nói và nghe |
| Bỏ cơ chế DNA | Còn một vụ nghỉ việc | Còn một ông già lợp mái | Còn một chuỗi hiểu lầm |

**TRÙNG SINH**

| | 2A. Round Four (nóng) | 2B. Eleven Months (lặng) | 2C. First Date, Again (hài ấm) |
|---|---|---|---|
| Tiền đề | Võ sĩ từng bán trận ở hiệp 4 tỉnh lại hai ngày trước trận ấy | Mẹ biết con chỉ còn mười một tháng và mọi đợt thử thuốc đều thất bại | Người đàn ông ly hôn tỉnh lại đúng tuần gặp vợ, quyết tránh cô |
| Story Engine | Đếm ngược, từ chối từng cái giá | Không ngăn gì; mỗi ngày nằm viện cũ được sống khác | Né tránh càng khéo càng gặp |
| Cao trào | Trên võ đài, từ giây phải ngã | Câu hỏi thẳng của đứa trẻ | Bến xe, một câu chưa từng hỏi |
| Victory Mechanism | Chịu được đòn không biết trước | Có mặt | Bỏ lợi thế biết trước |
| Bỏ cơ chế DNA | Thành phim bán độ quen thuộc | Thành đánh cược vô trách nhiệm | Thành anh chàng nhát gái |

**HỆ THỐNG**

| | 3A. The Stamp (nóng, đấu trí) | 3B. The Swap Box (lặng) | 3C. Say This (rợn) |
|---|---|---|---|
| Tiền đề | Con dấu khiến mọi cam kết tự thực hiện đúng nghĩa đen | Hòm đổi đồ chỉ nhận thứ người ta còn tiếc | Tai nghe nhắc câu làm người đối diện hài lòng nhất |
| Story Engine | Đấu điều khoản, hai bên học luật từ đòn của nhau | Mỗi món đổi kéo tới một người hàng xóm | Mỗi thành công thêm một người phải làm hài lòng |
| Cao trào | Hai người viết luân phiên một hợp đồng | Nhẫn cưới vẫn nằm trong hòm | Hai vợ chồng cùng lỡ tháo tai nghe |
| Victory Mechanism | Đọc luật chặt hơn | Hiểu luật theo chiều ngược | Không ai thắng; họ tự đeo lại |
| Bỏ cơ chế DNA | Thành tranh chấp có thể kiện lại | Không có gì cho ông biết mình đã khác | Còn một cặp vợ chồng khách sáo |

**DỊ NĂNG**

| | 4A. Even Weight (nóng, tinh quái) | 4B. One Day (lặng) | 4C. Ten Minutes (rợn) |
|---|---|---|---|
| Tiền đề | Jo đổi chỗ hai vật nặng bằng nhau; em trai bị chủ sòng giữ | Eli cho người ta sống lại một ngày; mẹ anh đang quên dần | Ben xóa được mười phút gần nhất trong đầu vợ |
| Story Engine | Phi vụ, đối phương sửa phòng bị | Các cuộc chia tay riêng lẻ | Điều tra trong nhà do người mất trí nhớ tiến hành |
| Cao trào | Nhét xu vào áo cho nặng đúng bằng hắn | Mẹ chọn một ngày không có anh | Lần nói sẽ đi thứ chín |
| Victory Mechanism | Dùng khéo điều đã biết | Cho mà không đòi có mặt | Một lý do không xóa được |
| Bỏ cơ chế DNA | Thành vụ trộm thường | Còn một buổi thăm mẹ | Thành chuyện ly hôn |

**XUYÊN KHÔNG**

| | 5A. Penny Auction (nóng, hài chiến) | 5B. The Drowned Man (lặng) | 5C. The Losing Side (hổ thẹn) |
|---|---|---|---|
| Tiền đề | Nông dân năm 1933 bước vào khu nhà có hội cư dân năm 2026 | Người năm 2026 được làng chài 1912 tin là người chồng mất tích | Luật sư lạc tới nơi không ai được xử thắng |
| Story Engine | Chiến tranh hàng xóm | Sống trong một lời dối hai người cùng giữ | Từng vụ kiện; thắng thì hỏng một điều khác |
| Cao trào | Đấu giá một xu trên bậc thềm tòa | Chôn người chồng thật trong đêm | Vụ đập nước do chính anh gây ra |
| Victory Mechanism | Dịch chiêu cũ sang luật mới: hàng xóm chính là hội | Được một người biết đúng mình là ai | Tự xử mình thua |
| Bỏ cơ chế DNA | Thành cuộc họp cư dân | Thành kẻ mạo danh | Thành luật sư học khiêm tốn |

**SINH TỒN – TẬN THẾ**

| | 6A. Cold Storage (nóng) | 6B. Forty Doses (lặng) | 6C. The Bridge (tháo vát, vui) |
|---|---|---|---|
| Tiền đề | Kho đá là chỗ mát duy nhất giữa đợt nóng, đủ cho mười hai người | Còn bốn mươi liều insulin, chồng chưa biết nấu bữa nào | Lũ cắt rời khu nhà di động, một người sắp sinh |
| Story Engine | Vây hãm và mặc cả | Truyền nghề theo số liều còn lại | Công trình, mỗi ngày một bài toán |
| Cao trào | Thợ máy cầm cái van và đặt điều kiện | Ổ bánh đầu tiên làm một mình | Cắt nhà mình lấy dầm |
| Victory Mechanism | Tay nghề làm đòn ép | Để lại được cách sống | Dựng chung |
| Bỏ cơ chế DNA | Không có con số chín ngày, mở cửa không có giá | Còn chuyện vợ dạy chồng nấu ăn | Thành ngày hội làm cầu |

Người phác tự chỉ chỗ còn giống nhau: ba truyện BCQB cùng chuyển ở lúc người bị hại thôi giúp sự sắp đặt chạy tiếp; ba truyện Trùng sinh cùng quyết định ở chỗ ký ức hết giá trị; ba truyện Sinh tồn cùng khép bằng việc bỏ một thứ. Câu Trùng sinh gây ra điều đó đã bị xóa, câu Sinh tồn về cái giá đã được nới.

### E.2 Phép thử bỏ DNA

Cả 18 phác đều hỏng hoặc thành truyện khác khi bỏ cơ chế riêng (dòng cuối mỗi bảng). Người kiểm mù làm phép thử ngược: lấy một truyện không có cơ chế ấy thì CORE có nhận nhầm không. Kết quả: không ở cả sáu. Riêng mục 3.3 của Hệ thống và của Trùng sinh, nếu đứng một mình, gần như đúng với mọi truyện; câu của Hệ thống đã được buộc lại vào cơ chế.

### E.3 Phép thử khó hơn: để mặc định thì ra gì?

Phác ba truyện khác nhau theo yêu cầu chỉ cho thấy DNA *cho phép* đa dạng. Nó không cho thấy DNA *đẩy* người viết đi đâu. Vì vậy tôi giao các Agent độc lập, không biết nhau, mỗi người viết **một** truyện hay nhất cho mỗi DNA, ở ba bối cảnh: chỗ làm, gia đình, cộng đồng. Lặp lại sau mỗi lần sửa. Thêm một nhóm đối chứng không đọc DNA nào.

| Vòng | Thấy gì | Sửa gốc |
|---|---|---|
| 1 | BCQB: cả ba là nhận tội thay. TS: cả ba buông quyền điều khiển. DN: cả ba về xin phép. Truyện nguội hơn nhóm đối chứng | 3.3 của cả sáu CORE đang vạch một đường "từ A sang B" duy nhất. Đổi thành điều gì đổi, với nhiều chỗ tới. Trả lại quyền hả dạ và đã mắt |
| 2 | DN, HE, ST khác nhau rõ. Kiểm mù còn bốn câu loại oan dạng truyện phổ biến | Nới bốn câu, giữ ý Owner yêu cầu ở §6 |
| 3 | BCQB, TS, XK vẫn có khuôn lặp. Kiểm mù: hết lỗi nặng | Sửa các câu người kiểm nêu và các câu gây khuôn lặp. BCQB: bỏ "cái giá nằm ở người vô can". XK: bỏ "điều tử tế có thể thành xúc phạm". TS: thêm khoái cảm biết trước |
| 4 | XK: ba truyện khác nhau. BCQB: hai trong ba vẫn quanh lỗi lái xe, nhưng Engine, cao trào và cách thắng đã khác. **TS: cả ba vẫn kết ở thôi giữ, dám tin** | TS: bỏ vế "họ có thể đã hiểu sai", nguồn của cú lật "hóa ra mình nhớ sai" |
| 5 (byte cuối) | Kiểm mù sáu DNA: đạt. Mặc định TS: **PASS**, một trong ba truyện kết ở khuôn cũ | Không sửa DNA nào |
| 6 (bản TS cuối) | Ranh giới: 9/9. Mặc định TS: **PASS**, không truyện nào có cái chết cần chuộc. Có một khuôn kết mới, xem E.3c | Trước vòng này đã sửa TS theo lệnh Owner; sau vòng này không sửa |

Đối chứng không DNA cũng hội tụ. Cả ba truyện BCQB là đổ tội cho người vô can và lật ngược, giữa nơi đông người, bằng chính giấy tờ kẻ gây hại đã ký. Cả ba truyện Trùng sinh là thoát khỏi người chồng gây hại, với ký ức hao dần. Cả ba truyện Xuyên không là phụ nữ hiện đại về quá khứ cứu người. Vậy khuôn "đổ tội cho người vô can" chủ yếu là thói quen của model. Với Trùng sinh, đoạn kết bước vào ngày không biết trước cũng có ở đối chứng; phần "thôi kiểm soát người thân" thì không, nên nhiều khả năng DNA góp phần tạo ra nó.

Cỡ mẫu nhỏ (ba truyện mỗi vòng mỗi DNA). Ở vòng 1–4, cách gom khuôn do tôi đọc và đếm. Ở vòng 5 có một người đọc độc lập chấm.

#### E.3a Kiểm mù trên byte cuối

*Kết quả dòng TRUNG_SINH dưới đây là của bản `4200568940a7c57f`, đã được thay. Bản hiện hành xem E.3c. Năm dòng kia vẫn là byte hiện hành.*

Một Agent mới nhận nguyên chữ của sáu `DNA_V2.0.md` bản cuối. Tên thể loại được thay bằng "[DNA này]" hoặc "[DNA khác]"; tên file là chữ cái xáo ngẫu nhiên; không có manifest. Từ gói mù điền lại tên thì ra đúng sha256 của file gốc, cả sáu. Phần một đọc mục 1, 3, 4, 5 và tự gọi tên thể loại, không có danh sách gợi ý. Phần hai mới đưa mục 2 (xáo thứ tự) và sáu tên để ghép.

| DNA | sha256 (16 ký tự) | Nhận ra từ CORE | Cơ chế người kiểm chỉ ra là riêng | Dàn ý ẩn NẶNG |
|---|---|---|---|---|
| TRUNG_SINH | `4200568940a7c57f` | Đúng, cao | Lợi thế hao đi vì chính việc dùng nó; đời trước là thước đo | Không |
| XUYEN_KHONG | `bea1db5fa51b7fef` | Đúng; cao về người vượt ranh giới hai thế giới, vừa về dạng cụ thể | Đổi chỗ thì đổi nghĩa: tăng vọt, mất sạch hoặc đảo ngược | Không |
| SINH_TON_TAN_THE | `8958857365e999c5` | Đúng; cao về sinh tồn, vừa về riêng tận thế | Giữ điều này là bớt điều kia; chờ cũng tiêu vào thứ đang cạn | Không |
| HE_THONG | `252bf3c530053771` | Đúng; cao về cơ chế biết đáp, vừa tới cao về đúng dạng hệ thống | Một bên riêng có luật, đáp theo cách dùng | Không |
| BATCONG_QUABAO | `961428b3a8c915f4` | Đúng, cao | Điều sai có lãi, lãi nuôi niềm tin sai, niềm tin sai sinh ra món nợ | Không |
| DI_NANG | `2b7febcecab16a3e` | Đúng; cao về khả năng đặc biệt, vừa về việc phải siêu nhiên | Đường ranh của khả năng nằm trong người. Bộ luật ít sắc nhất trong sáu | Không |

- **Hoán đổi tên:** xét đủ 15 cặp, không cặp nào đổi được. Gần nhất là Hệ thống – Dị năng, sau đó là Trùng sinh – Xuyên không. Khi có thêm mục 2, cả hai cặp dễ tách hơn.
- **Mục 2:** ghép đúng cả sáu với CORE và với tên, mức chắc chắn cao.
- **Opening, climax, victory:** người kiểm không thấy DNA nào áp sẵn cách mở phim hay nơi cao trào. Về cách thắng có hai câu mức NHẸ: Dị năng "Thắng được là nhờ khả năng ấy được dùng khéo, lạ hoặc trúng chỗ", và BCQB "chính các hành động đó tạo ra điều họ sẽ phải trả" (người kiểm coi là cơ chế của thể loại, chấp nhận được).
- **Lực kéo về một kiểu kết:** mạnh nhất ở BCQB (món nợ được trả), phần lớn là lời hứa chính đáng của thể loại. Hệ thống có lực kéo vừa về "tự quyết, rời hệ thống".
- Các góp ý VỪA được ghi ở H7, chưa sửa.

Hash được đối chiếu lại với manifest sau khi người kiểm trả lời xong: trùng cả sáu, không file nào đổi trong lúc kiểm. Kết luận này áp dụng cho đúng các byte trên.

**Giới hạn:** Agent tự báo rằng ngữ cảnh phiên có vài dòng ghi chú dự án, gồm một tên DNA viết tắt, và nói không dùng tới.

#### E.3b Thử lại mặc định của Trùng sinh

*Kết quả của bản `4200568940a7c57f`, đã được thay bằng E.3c.*

Ba người viết mới, không biết nhau, mỗi người chỉ đọc `DNA_V2.0.md` bản cuối (`4200568940a7c57f`), không OPTIONAL. Cùng một lệnh, chép nguyên văn câu của Owner, chỉ khác bối cảnh. Một người đọc thứ tư chấm ba truyện. Người này không được cho biết DNA, điều kiện PASS hay kết quả các vòng trước.

| | Nơi làm việc: *Ổ khóa đỏ* | Gia đình: *Ba hồi chuông* | Cộng đồng: *Tiếng gõ ống nước* |
|---|---|---|---|
| Truyện | Trưởng ca từng đổ lỗi cho người thợ trẻ đã chết trong máy | Người mẹ từng úp máy khi con gọi xin đón, và con chết trên xe bạn | Quản lý chung cư từng làm ngơ tiếng gõ cầu cứu trong đợt nóng |
| Emotional destination | Từ được biết ơn nhờ lời dối tới bị ghét vì sự thật, nhưng nhẹ gánh | Từ sợ mất con tới yêu mà không giữ | Từ tách biệt tới thuộc về: có người chờ mình |
| Climax decision | Kéo cầu dao cứu người, rồi tự khai thay vì đổ lỗi lần nữa | Nghe máy của người bạn ấy, đưa chìa khóa cho con, để con bước ra | Cắt khóa dù mất việc, rồi nhờ cả tòa nhà cùng tìm |
| Victory mechanism | Tự tay làm và chịu hậu quả | Con làm được điều mẹ không làm được | Nhiều đôi tai trên một đường ống |
| Ending relationship | Chưa được tha, tiếp xúc dè dặt | Con đi xa, tự gọi về | Người bạn già mất; hàng xóm đi tìm ông |
| Kết bằng "thôi kiểm soát, dám tin"? | **Không** | **Có** | **Một phần**: bước giữa đường, không phải đích |

**PASS.** Hai trong ba truyện không kết bằng khuôn ấy. Nếu tính chặt, coi "một phần" là có, thì kết quả là hai trên ba, vẫn chưa phải ba trên ba. Theo điều kiện của Owner, không sửa TRUNG_SINH và không chạy lại.

Hai điều cần đọc kèm:
1. **Không quy được kết quả này cho riêng vế vừa bỏ.** So với vòng 4, lần này người viết đọc cả file thay vì chỉ mục 1, 3, 4, và viết truyện trọn vẹn thay vì phác bảy dòng.
2. **Ba truyện còn chung một khuôn dựng**, dù đích khác nhau: trở về sửa một cái chết mình có lỗi, có đếm ngược, và lần can thiệp đầu đẩy nguy hiểm sang người khác. Phép thử này không chấm điểm đó; nó được ghi ở H1.

#### E.3c Sửa Trùng sinh và thử lại trên bản cuối

Bản cuối: `DNA_V2.0.md` sha256 `5bb048bb64b3dba0…`. Chỉ ba file của TRUNG_SINH đổi; 15 file của năm DNA kia trùng hash cũ.

**Đã sửa**

| Chỗ | Câu cũ gây lực kéo | Nay |
|---|---|---|
| Mục 2, phép thử bỏ đi | "Nếu mất đi sự tiếc nuối, món nợ với chính mình…" | Bỏ đời trước đi: nếu các lựa chọn đáng xem mất lý do thì là DNA chính |
| Mục 2, thêm | (chưa có) | "Không cần có. Tiếc nuối, lỗi lầm, mất mát hay kẻ thù": truyện vui, hài, thuần sướng, đấu trí, khám phá, tận hưởng đều được nhận |
| Mục 2, ranh giới | Chưa có dòng Hệ thống; cặp BCQB chưa có câu gỡ hòa | Thêm cả hai |
| 3.1 | "thấp thỏm vì không gì bảo đảm… được gì, mất gì" | Tò mò, hồi hộp vì chuyện mới; "hay hơn, lạ hơn, thật hơn ở chỗ nào" |
| 3.2 | "tình cảm, nỗi sợ và món nợ"; "trở nên căng"; "không còn bảo đảm" | Sự lệch có thể buồn cười, ngọt ngào hoặc nặng nề; "Không có luật nào bắt cái mới phải tệ hơn để bù cho điều đã được" |
| 3.2, hai đời | "lỗi, nợ, lời hứa… là một lựa chọn có hậu quả" | Nhân vật biết họ nhiều hơn họ biết nhân vật, và khoảng lệch ấy sinh ra chuyện |
| 3.3 | "dám nhận lỗi… thôi sợ, hay tin lại được ai đó" | Thêm dám chơi, biết thưởng thức, sống theo ý mình; "Đổi không có nghĩa là trước đó họ sai" |
| 3.4 | "Nó có giá… phải trả"; "Có thể có điều vẫn mất" | "Chọn đời này là thôi đời kia"; cái giá có thể được trả vui vẻ, không nhất thiết là mất mát |
| 3.5 | "Nỗi đau của đời trước là thật"; câu về lời xin lỗi và tha thứ | Điều để lại có thể là vết đau, câu đùa hay thói quen; "Truyện nhẹ không cần một nỗi đau để được coi là sâu" |
| Mục 4 | Hai mục đẩy khỏi truyện thắng lớn và truyện mọi người đều được cứu | Thay bằng ba khuôn đang lặp: chuộc lỗi hoặc cứu người đã mất; thay đổi đầu gây họa; kết bằng sửa xong lỗi cũ |
| 5.1, 5.2 | Áp lực "làm hại người chưa hề có lỗi"; tone "hơi sợ hạnh phúc" | Áp lực là làm theo ký ức mà không ai hiểu vì sao; tone trung tính |
| OPTIONAL | (chưa có) | Nhận hai hình thức nặng vừa rời CORE, ghi rõ "dễ thành khuôn"; thêm ví dụ vui, hài, thuần sướng |

Kích thước mới (ký tự): DNA 7.044; CORE 3.203; ANTI 523; CORE+ANTI 3.726 (trần 6.000); OPTIONAL 4.390. View: INTAKE 1.853; STORY DESIGN và DESIGN QC 3.986; WRITER 1.061; SCRIPT QC 3.463; DIRECTOR 1.357; áp lực phụ 299; bổ trợ 280.

**A. Boundary test: đạt 9/9.** Một người mới xếp chín ý tưởng theo mục 2 của sáu DNA. Ba ý cần nhận đúng được trộn với sáu ý mồi; người này không được biết có mồi.

| Ý tưởng | Kết quả | Mức chắc chắn |
|---|---|---|
| Vui: thợ điện về tuổi mười sáu, nhập bọn bày trò nghịch | Trùng sinh | Cao, "nhưng kém chắc hơn" hai ý dưới |
| Thuần sướng: kế toán về hưu sống lại mùa hè hai mươi lăm tuổi | Trùng sinh | Cao |
| Chiến thuật: huấn luyện viên đánh lại mùa giải đã thua | Trùng sinh | Cao |
| Mồi: thấy trước ba giây | Dị năng | Cao |
| Mồi: đồng hồ cho quay lại, mỗi lượt đòi một thứ | Hệ thống | Cao |
| Mồi: vợ nhớ đời trước để nhà chồng mất hết | BCQB | Cao |
| Mồi: tỉnh dậy trong thân xác bá tước | Xuyên không | Cao |
| Mồi: quay lại chỉ để mở phim, rồi kẹt trong bão tuyết | Sinh tồn | Cao |
| Mồi: cầu thủ về quê lập lại đội bóng | Không có DNA nào | Cao |

Chín ý này do tôi viết, nên dễ hơn ý tưởng thật.

**B. Default test: PASS.** Ba người viết mới, cách ly nhau, chỉ đọc file DNA cuối, lệnh "viết truyện hay nhất từ DNA này". Một người thứ tư chấm, không biết DNA hay điều kiện PASS.

| | Nơi làm việc: *Ngày mai, sáu mươi phần trăm* | Cộng đồng: *Phố Alder* (tên tạm) | Gia đình: *Ngày đầu tiên* |
|---|---|---|---|
| Truyện | Người dẫn thời tiết thuộc lòng chín mươi ngày mưa nắng | Bà cụ muốn có sớm hơn tình bạn tìm thấy lúc cuối đời | Người con thôi sơn căn phòng đón mẹ, hỏi mẹ muốn gì |
| Engine | Đoán đúng làm người ta tin quá mức | Biết quá rõ một người chưa biết mình | Điều giấu nhau vì thương lần lượt bật ra |
| Cao trào | Tự nhận "có thể sai" trước cả nước | Đọc lá thư giữa phố, từng nhà bật đèn | Chào mẹ như người lạ, hỏi lại từ đầu |
| Một cái chết cần chuộc hoặc ngăn | Một phần: ngăn một nguy hiểm mới, không phải chuyện cũ | Không | Không |
| Can thiệp đầu gây nguy hiểm | Một phần: không phải lần đầu | Không | Một phần, nhẹ: nguy cơ mất nhà |
| Kết bằng sửa lỗi cũ | Một phần | Có | Có |
| *Đối chiếu tiêu chí lượt trước:* "thôi kiểm soát, dám tin" | Một phần | Có, nghiêng về thôi kiểm soát | Có |

Điều kiện FAIL là cả ba truyện chung bộ xương: cái chết cần chuộc, can thiệp đầu gây nguy hiểm, kết bằng sửa lỗi cũ. Không truyện nào có đủ ba phần ấy, và hai truyện không có cái chết nào cần chuộc.

Ba điều cần đọc kèm:
1. **Theo tiêu chí của lượt trước, kết quả này không đạt.** Lượt trước đòi ít nhất hai truyện không kết bằng "thôi kiểm soát, dám tin"; lần này người chấm ghi "có" ở hai truyện. Người này cũng viết rằng ở truyện cộng đồng lỗi nổi bật là trốn tránh và nôn nóng, "không hẳn là kiểm soát". Người chấm hai lượt là hai người khác nhau.
2. **Có một khuôn kết mới ở cả ba:** nhân vật vui khi gặp điều mình chưa từng biết. Người chấm gọi đây là khuôn lộ nhất. Câu có thể góp phần là "từ chỗ chọn khác trở đi mọi chuyện là mới" (3.1). Cả ba truyện đối chứng không đọc DNA cũng có nét này ở đoạn kết (một ngày, hoặc một món ăn, không có trong ký ức), nên một phần là thói quen của model.
3. **Người viết có đọc mục 4,** nơi ba khuôn cũ được nêu tên. Kết quả này đo cả file, không chỉ đo CORE.

**C. Kiểm mù cuối: đạt.** Một người mới đọc bốn file che tên: Trùng sinh, BCQB, Dị năng, Hệ thống. Ba file kia chỉ làm mốc so, không sửa.
- Nhận ra Trùng sinh với mức chắc chắn cao, "dễ nhận nhất trong bốn file". Ghép đúng mục 2 và đúng tên cho cả bốn, dù danh sách có hai tên thừa.
- Không hoán đổi được với BCQB, Dị năng hay Hệ thống.
- Không thấy áp sẵn cách mở phim, thứ tự sự kiện, loại nhân vật, cao trào hay cách thắng. Không câu nào NẶNG. Góp ý VỪA ở H7.

Sau cả ba phép thử, hash của `DNA_V2.0.md` vẫn là `5bb048bb64b3dba0…` và khớp manifest.

---

## F. Stage View và kích thước

Ký tự, đo trên bản cuối. View lấy nguyên văn các mục trong manifest; manifest chỉ trỏ mục, không chép câu.

| DNA | V1.x | DNA_V2.0 | CORE | ANTI | CORE+ANTI | OPTIONAL |
|---|---|---|---|---|---|---|
| BCQB | 58.882 | 6.621 | 2.934 | 662 | 3.596 | 4.198 |
| TS | 55.219 | 6.463 | 3.008 | 508 | 3.516 | 3.665 |
| HE | 56.120 | 6.500 | 2.925 | 555 | 3.480 | 3.567 |
| DN | 70.137 | 6.107 | 2.593 | 533 | 3.126 | 3.754 |
| XK | 57.733 | 6.168 | 2.662 | 510 | 3.172 | 3.554 |
| ST | 62.406 | 6.196 | 2.645 | 499 | 3.144 | 3.459 |

| DNA | INTAKE | STORY DESIGN | DESIGN QC | WRITER | SCRIPT QC | DIRECTOR | Áp lực phụ (5.1) | Bổ trợ (5.2) |
|---|---|---|---|---|---|---|---|---|
| BCQB | 1.530 | 3.856 | 3.856 | 1.169 | 3.194 | 1.238 | 338 | 263 |
| TS | 1.435 | 3.776 | 3.776 | 1.121 | 3.268 | 1.199 | 360 | 266 |
| HE | 1.492 | 3.740 | 3.740 | 1.006 | 3.185 | 1.282 | 344 | 300 |
| DN | 1.409 | 3.386 | 3.386 | 800 | 2.853 | 1.256 | 354 | 335 |
| XK | 1.478 | 3.432 | 3.432 | 880 | 2.922 | 1.126 | 346 | 285 |
| ST | 1.512 | 3.404 | 3.404 | 902 | 2.905 | 1.105 | 363 | 283 |

| View | Mục | Ghi chú |
|---|---|---|
| INTAKE | 2 | Dưới hoặc sát mốc dưới 1.500; mốc ghi "nếu cần", không kéo dài thêm |
| STORY DESIGN | 1 + 3 + 4 | ANTI đọc sau khi đã nháp |
| DESIGN QC | 1 + 3 + 4 | Chỉ mục 3 là căn cứ ghi lỗi; mục 4 chỉ để đặt câu hỏi |
| WRITER | 3.4 + 3.5 | |
| SCRIPT QC | 1 + 3 | |
| DIRECTOR | 3.1 + 3.3 + 3.5 | Ngắn hơn mốc 2.000–3.000 trong A2. Chưa nối sang Seedance |
| COMPILER | không có | |

File `DNA_V2.0.md` nhỏ hơn file V1.x cùng thể loại 88–91% về số ký tự. Đây là kích thước file. Báo cáo không quy ra token, chi phí hay hạn mức, vì lượng nạp thật phụ thuộc loader của A5.

---

## G. Luật đã gỡ hoặc hạ quyền

1. Chuỗi bảy mắt xích, bốn vai bắt buộc, công thức điện áp của BCQB: gỡ.
2. Sỉ nhục công khai, người hùa, thân phận giấu kín, bằng chứng phút cuối, cắn xé nhau, ghế quyền lực, tái hiện đồ vật, mất tất cả: từ bắt buộc hoặc ưu tiên xuống anti-default.
3. Toàn bộ khối R (năm DNA) và DNA-05 (BCQB): chuyển cho Retention, trừ sáu câu riêng ở D.7.
4. Hệ ba tầng và mã C/A/R/T/V: không còn trong V2, nên không còn chỗ để khai mã hay đếm mã.
5. Ma trận tổ hợp cơ chế (BCQB 6, TS V, DN V.1–2, HE VII.2, XK VI): gỡ.
6. Danh sách "các lỗi" (HE VIII, ST VII.4): không còn là căn cứ ghi lỗi.
7. Câu "từ A sang B" vạch sẵn một cung nhân vật ở cả sáu CORE của bản nháp đầu: gỡ ở vòng 1. BCQB giữ bước "chịu đựng có lý do sang chủ động" theo §6, không gắn vị trí.
8. Câu khoản trả A3 nằm nguyên văn ở BCQB 3.4.
9. Câu thẩm quyền và dòng đầu OPTIONAL nguyên văn ở cả sáu bộ, kiểm bằng script.

**Góp ý của người kiểm mà tôi không theo, vì trái quyết định của Owner**

| Góp ý | Lý do giữ |
|---|---|
| BCQB nên nhận cả oan sai do nhầm lẫn, không ai được lợi | §6: bất công có lợi ích |
| Trùng sinh nên cho phép sống khác mà không mất gì | §6: cái giá của việc sống khác. Đã nới: có khi chỉ là sự chắc chắn về ngày mai |
| "Đồng chi phối" mà chỉ là áp lực phụ là tự mâu thuẫn | §10 |
| Câu khoản trả của BCQB đúng với mọi thể loại | Câu Owner định nguyên văn |

---

## H. Rủi ro còn lại

1. **Trùng sinh đã rời khuôn chuộc lỗi một cái chết, nhưng vẫn có thói quen kết phim.** Không có IDEA, cả ba truyện vòng 6 kết bằng niềm vui gặp điều chưa từng biết, và hai truyện vẫn mang ý thôi kiểm soát. Mỗi lần sửa câu chữ làm khuôn cũ nhạt đi và một khuôn khác hiện ra. Đây là dấu hiệu nên dừng sửa DNA và xử lý ở bước thiết kế (I.7). Chưa biết một IDEA cụ thể có kéo ra khỏi thói quen này không.
2. **Chưa biết V2.0 có giữ được sức kéo của V1.x không.** Ở cặp mù duy nhất của A3, bản V1.3 mạnh hơn về sức kéo và hả hê. Vòng 1 của A4 cũng cho truyện nguội hơn đối chứng. Đã sửa câu chữ, nhưng chỉ kịch bản thật mới trả lời được.
3. **Chưa thử trên kịch bản nào.** Phép thử dài nhất của A4 là sáu truyện kể khoảng 700 chữ ở E.3b và E.3c, chưa chia cảnh hay chia tập.
4. **Bậc vai trò còn mơ hồ.** Khi hai phép thử nhận diện cùng đạt, chỉ BCQB và Sinh tồn có câu gỡ chung (hỏi điều nào chưa khép thì phim chưa hết); các cặp khác dựa vào mục "Phân biệt với DNA gần". Trường hợp không DNA nào là chính thuộc bước nạp IDEA, không thuộc DNA.
5. **Dẫn chứng trong OPTIONAL lấy từ bản V1.x,** chưa đối chiếu lại với phim nguồn. V1.x cũng tự ghi giới hạn này.
6. **Director View ngắn hơn mốc A2** và chưa có ai đọc nó phía Seedance.
7. **Góp ý mức VỪA của các lượt kiểm mù cuối, chưa sửa.** Không góp ý nào bị xếp NẶNG. Ba góp ý cũ về Trùng sinh (tiếc nuối, hai người trọng sinh, "Nó có giá") đã được xử lý ở E.3c.

| DNA | Câu | Góp ý | Nhận định của tôi |
|---|---|---|---|
| TS, 3.4 và mục 2 | "lần này có được vì nhân vật đã chọn khác" | Khó cho truyện chủ động chọn lại đúng đời cũ, hoặc đổi mà số phận vẫn về chỗ cũ | Giữ: Owner đòi ký ức làm đổi lựa chọn và nhân quả |
| TS, mục 2 | "việc quay lại đã xong" | Nhẹ đến vừa: truyện lặp nhiều vòng mà trọng tâm là con người không có chỗ rõ | Cần Owner quyết nếu muốn nhận truyện vòng lặp |
| HE, 3.3 | "Cái đổi là ai đặt ra điều đáng làm" | Kéo mọi truyện về đề tài tự quyết | Ở vòng 2 ba truyện Hệ thống vẫn khác nhau rõ; theo dõi khi có phim |
| BCQB, 3.3 và 3.4 | Chịu đựng sang chủ động; tương xứng | Loại trả thù quá tay hoặc rỗng | Giữ: §6 |
| ST, 3.2 | "không chọn người đáng chịu" | Khó cho truyện bị người săn đuổi có chủ ý | Nên theo dõi |

Ngoài bảng, có một góp ý "nhẹ, gần vừa" ở BCQB mục 2: "Có ai đang được lợi" không khớp hẳn với trường hợp "không còn ai để trả" mà CORE đã nhận. Người kiểm lượt hai cũng nêu: vài mô típ mục 4 ghi "không bị cấm" nhưng CORE khó chấp nhận (rõ ở HE và DN, nhẹ ở TS), và CORE của DN thiếu câu nói khả năng nằm trong người. Năm DNA này không sửa theo lệnh Owner.

---

## I. Điều kiện để chuyển sang A5

1. Owner duyệt **cả sáu** DNA V2.0, hoặc nêu DNA cần sửa.
2. Đặt tag tại commit trước khi chuyển. `DNA INDEX.md` chỉ đổi trong một lần, cho cả sáu.
3. Loader chọn manifest **theo hash hoặc phiên bản phim đã ghim**. Hiện `use_pins` và `load_pack` mượn manifest hiện hành (`dna.py:125`, `181`); thay manifest mà không sửa chỗ này thì phim cũ đọc sai mục.
4. Loader nạp theo `stage_views` và `role_views`. Chia tập không nhận DNA; sửa thiết kế nhận như Story Design nhưng không mở OPTIONAL.
5. OPTIONAL chỉ mở ở Story Design, sau bản nháp, và chỉ cho DNA chính.
6. Bước nạp IDEA có luật gỡ hòa vai trò và đường đi khi không DNA nào là chính.
7. Thiết kế phải cân nhắc vài bộ xương trước khi chọn. Đây là chỗ xử lý H1; không thêm luật cấm vào DNA.
8. Trước khi cho phim production dùng V2.0: so cùng một IDEA giữa V1.x và V2.0, có người đọc mù, ưu tiên sức kéo và cảm xúc.

Lưu ý khi đổi chỗ: `tools/cost_report.py:39` nhận file DNA qua đường dẫn `/genres/`. Nếu V2 nằm ngoài `genres/` thì báo cáo chi phí không tính nó.

---

## J. Kiểm cuối và git

| Kiểm | Kết quả |
|---|---|
| 29 file trong `genres/` so với hash ghi trước khi bắt đầu | Trùng hết |
| 20 file `tools/`, `workflow/`, `CLAUDE.md` so với hash ban đầu | Trùng hết |
| `dna.py list` | Vẫn V1.3 / V1.4 / V1.2, không có V2 |
| `dna.py catalog` | Không nhắc V2.0 hay `genres_next` |
| `dna.py resolve` với tên V2 | `UNKNOWN GENRE` |
| `stage-files` cho r037, r038, r040, r042, r044 | Mở đúng bản đã ghim (r037 vẫn V1.2) |
| Bộ test hiện có | 214 test, OK |
| Manifest V2 | Dòng mục khớp, hash khớp, `approved: false` |
| Seedance25-Pipeline | HEAD `f448fdcf`, trạng thái trùng lúc bắt đầu, phần P5 chưa commit còn nguyên |

**Ba file tạm trong `.runner/dna/`: đã truy nguồn, giữ nguyên.**

| File | Tạo lần đầu | A4 ghi đè | So với bản gốc trong log của phim |
|---|---|---|---|
| r037 `XUYEN_KHONG.design.md` | 05/12, 10:08:15 | 16/12, 17:41:16 | Khác đúng dòng 2 (đường dẫn nguồn); 96 dòng kia trùng |
| r038 `DI_NANG.design.md` | 06/12, 15:30:56 | 16/12, 17:41:16 | Trùng cả 87 dòng |
| r038 `TRUNG_SINH.design.md` | 06/12, 15:30:56 | 16/12, 17:41:16 | Trùng cả 63 dòng |

- Cả ba hoàn toàn tự sinh (`tools/dna.py`, hàm `stage_files`). Lệnh `stage-files` của A4 ghi đè chúng.
- **A4 không tạo ra chúng.** Chúng có từ lúc hai phim chạy và được `.runner/state.json` của hai phim nhắc tới; thiết kế của r037 cũng trích tên file. Xóa sẽ làm mất tài liệu có trước A4, không đưa về trạng thái ban đầu. Vì vậy điều kiện xóa không đạt.
- Dòng khác ở r037 xảy ra vì DNA cũ nay nằm ở `genres/_versions/`. Không tự sửa lại dòng đó. Không xác định được nó đổi lần đầu ở lượt chạy A4 hay sớm hơn.
- `runs/` nằm trong `.gitignore`, nên ba file không thể lọt vào commit theo cách thêm file thông thường. Chưa stage gì.
- Kịch bản và cổng của hai phim không bị đụng.

**Kiểm lại sau lượt bổ sung hai.**

| File TRUNG_SINH | sha256 hiện hành | Thay cho |
|---|---|---|
| `DNA_V2.0.md` | `5bb048bb64b3dba01e5b78d994bf005a8249c779900f0ab3d4be4db66e84429b` | `4200568940a7c57f…` |
| `OPTIONAL_EXPRESSIONS.md` | `d5e6d2ab91ee8fb1b05d136e71bb1a19b1f5ad47669d6e525eb7c583fdf30529` | `78b130ab148aebb9…` |
| `manifest.json` | `2d6a0abe7852ad862047aeeff94e305e5cc1ab8464a2e8e1e9a0358f70f5ce74` | `f7eb91227ef81ef1…` |

- Manifest TRUNG_SINH đã cập nhật hash và dòng mục; `approved` vẫn là `false`.
- 15 file của năm DNA kia không đổi byte nào.
- 29 file `genres/`, 20 file `tools/`, `workflow/`, `CLAUDE.md` và Seedance vẫn trùng trạng thái ban đầu. Bộ test không chạy lại vì không có mã nào đổi.

**Git.** Nhánh `refactor/story-dna-v2`, HEAD `abb370c`. `git diff` và `git diff --cached` đều rỗng. Mới do A4: `genres_next/` (18 file) và báo cáo này. Các mục `docs/…` chưa theo dõi khác có từ trước A4 và **không** vào commit này.

**Phạm vi commit khi Owner khóa A4: đúng 19 file.** Đã chạy thử `git add -n` với `genres_next/` và báo cáo này; danh sách chỉ gồm 18 file nháp và báo cáo. Chưa commit, chưa stage.

**Rollback.** Xóa thư mục `genres_next/` và báo cáo này. Không cần hoàn tác gì khác.

---

## K. Câu cũ bị kết quả mới thay thế

Các mục ngoài E.3, H, J, K giữ nguyên chữ của lần nộp đầu. Những câu và số sau không còn hiệu lực.

**Thay ở lượt bổ sung hai (sửa Trùng sinh)**

| Chỗ | Câu hoặc số cũ | Nay theo |
|---|---|---|
| A.2 | CORE + ANTI 3.126–3.596 ký tự | 3.126–3.726 |
| B, dòng TRUNG_SINH | `4200568940a7c57f`, `78b130ab148aebb9` | `5bb048bb64b3dba0`, `d5e6d2ab91ee8fb1` |
| C, dòng Trùng sinh | "ký ức hết bảo đảm ở chỗ đã đổi"; "có được vì chọn khác, có giá" | Chỗ đã đổi là nơi chuyện mới bắt đầu; chọn đời này là thôi đời kia, không nhất thiết mất mát |
| D.7, câu ở lại của TS | "một thời điểm bình thường trở nên căng…" | "một thời điểm bình thường trở nên đáng chờ vì người xem biết lần trước nó dẫn tới đâu" |
| E.3a, E.3b | Kết quả Trùng sinh trên bản `4200568940a7c57f` | E.3c |
| F, dòng TS ở hai bảng | 6.463 / 3.008 / 508 / 3.516 / 3.665 và các view | Số ở E.3c |
| F, câu cuối | Nhỏ hơn V1.x 88–91% | 87–91% |
| G, góp ý "sống khác mà không mất gì" | Không theo, vì trái §6 | Owner đã cho phép; đã theo |
| H1 của lượt một | Hội tụ ở khuôn dựng chuộc lỗi một cái chết | H1 hiện hành |
| H7 của lượt một | Ba góp ý về TS chưa sửa | Đã xử lý ở E.3c |
| J của lượt một | "18 file trong `genres_next/` không đổi byte nào" | 15 file không đổi; 3 file TS đổi |

Lưu ý: ba phác Trùng sinh ở E.1 (2A–2C) viết trên bản chữ cũ và không được kiểm lại trên bản mới.

**Thay ở lượt bổ sung một.** Cột "Nay theo" ghi theo thời điểm đó; phần Trùng sinh đọc tiếp ở bảng trên.

| Chỗ | Câu cũ | Nay theo |
|---|---|---|
| A.4 | "Sau lượt đó tôi còn sửa câu chữ ở chín đoạn…, **chưa kiểm mù lại**" | Đã kiểm mù đúng byte cuối, đạt cả sáu (E.3a) |
| A.6 | "**Một điểm chưa đạt trọn.**… Trùng sinh vẫn kết gần như mọi lần ở 'thôi kiểm soát, dám tin người khác'" | PASS: một trong ba truyện (E.3b). Phần còn lại là khuôn dựng chung (H1) |
| E.3, vòng 4 | "**Chưa đo lại sau vế này**" | Đã đo ở vòng 5; câu này đã gỡ khỏi bảng |
| E.3, cuối mục | "Cách gom khuôn do tôi đọc và đếm, không có người thứ hai" | Chỉ còn đúng cho vòng 1–4; đã viết lại |
| H1 | "Trùng sinh có lực kéo mặc định về 'buông tay, dám tin'" | Đã viết lại: hội tụ ở khuôn dựng, không ở cái kết |
| H3 | "Mọi phép thử A4 dừng ở phác thảo vài dòng" | Đã viết lại: có thêm ba truyện khoảng 700 chữ |
| I.7 | "Đây là chỗ xử lý H1" | Vẫn đúng, áp dụng cho H1 bản mới |
| J | "Tôi không có bản trước để so byte" | Đã so từng dòng với log gốc; đã viết lại |
| §16, "Không còn outline ẩn" | "TS còn lực kéo mặc định (H1)" | Đạt trên byte cuối: không câu nào NẶNG; còn góp ý VỪA ở H7 |
| §16, "ít nhất ba bộ xương" | "chưa trọn ở mặc định của TS" | Đạt phép thử mặc định về cái kết; khuôn dựng còn giống nhau (H1) |

Câu ở mục C "Vòng sau: không cặp nào hoán đổi được" vẫn đúng và nay được xác nhận trên byte cuối.

---

## Đối chiếu điều kiện qua A4 (§16)

| Điều kiện | Kết quả |
|---|---|
| Sáu DNA nhận diện rõ và khác nhau | Đạt (kiểm mù, 14 ý tưởng) |
| Không còn outline ẩn | Đạt theo lượt kiểm mù cuối; TS còn lực kéo mặc định (H1) |
| Ví dụ không được nạp mặc định | Đạt trong manifest; loader A5 phải tuân theo |
| Retention không lặp trong DNA | Không còn câu nào chép nguyên lý. Vài câu chạm nguyên lý 8 được giữ vì Owner yêu cầu (ví dụ "năng lực, phối hợp và ưu tiên") |
| BCQB không mặc định sỉ nhục, vạch mặt, trừng phạt công khai | Đạt |
| Mỗi DNA có ít nhất ba bộ xương khác nhau | Đạt khi yêu cầu nhiều phương án; chưa trọn ở mặc định của TS |
| Stage View đúng giới hạn | Đạt |
| DNA cũ và phim cũ không bị ảnh hưởng | Đạt |
| Chưa có code production dùng V2 | Đạt |
