# Kiểm thiết kế độc lập — x-k7 (THE KITCHEN DOOR)

Dòng đầu nguyên văn của các file chuẩn đã đọc:
- # Workflow viết kịch bản micro drama dùng chung — v2.0-dev
- # Bước 3 — Kiểm thiết kế độc lập (người kiểm mới)
- # QC lớp 1 — chuẩn kể chuyện chung (mọi thể loại) — v2.0-dev
- # Trạng thái phát hiện, bảng phát hiện, khối Gate (nguồn duy nhất)
- # Giữ người xem: chín nguyên lý
- # BẤT CÔNG – QUẢ BÁO · DNA V2.0 (CORE, trích design_check.core.md)
- # BẤT CÔNG – QUẢ BÁO · DNA V2.0 (ANTI-DEFAULTS, trích design_check.anti.md — chỉ để đặt câu hỏi)

Đã đọc: `input.md`, `00-intake.md`, `01-story-design.md` (dòng 1–18 và 27–40 trước; dòng 19–26 chỉ mở sau khi đã ghi dấu vân tay bên dưới và chạy `portfolio.py recent`), `02-episode-plan.md`, `characters.md`, `run.json`. Không có `mechanics.md` (thiết kế ghi `Special mechanism: no`; quyền sở hữu giấu kín là dữ kiện, không phải cơ chế đặc biệt, nên không thiếu hồ sơ). `02-episode-plan.md` ghi "Chưa chia tập: bản này ở mức cụm", `characters.md` trỏ về Blueprint: theo lời giao, đây không phải lỗi; tôi chấm truyện mà thiết kế kể ở mức cụm.

## Dấu vân tay do người kiểm viết

- Opening mechanism: A co-founder is publicly replaced and sent out the back; only the viewer learns he secretly funds everything.
- Story Engine: The hidden owner stays silent while usurpers keep boasting and signing, each act binding them to his property.
- Conflict mechanism: Usurpers smear, sue and buy off the founder to sign away rights; a newcomer claims his work.
- Reversal: The usurper's own filed proof of title names the founder's company; the usurper dismisses it unread.
- Climax action: At the usurpers' public launch, the founder enters by the front, is named owner, revokes their rights.
- Victory mechanism: Ownership held from day one and kept hidden, proved by documents the usurpers themselves submitted.
- Ending/payoff experience: Usurpers turn on each other and exit by the humiliating door; ex-friend admits founder built it; founder's standing and name restored.

## Ba cổng

GATE 1 — Story Quality / Retention: FAIL (O1, O2, O3)
GATE 2 — Originality / Portfolio: FAIL (O6)
GATE 3 — YPP Risk: FAIL (O6, câu 5 dùng chung với Cổng 2)

### GATE 1 — trả lời từng câu

1. **Central Question / Goal — đạt.** Sau cụm 1 người xem nói được: "bao giờ bọn họ biết người họ vừa đuổi là ai" và "Luis muốn lấy lại nhà hàng và tên mình". Cụm 1 cho người xem biết "he is the money" ngay trong đêm bị đuổi. Nhưng ở cụm 2–4 người xem không nói được Luis *đang cố làm gì*, xem câu 4–5.
2. **Story Engine — đạt.** Mỗi cụm giữa do chính phía Grant gây ra: Dean khoe món của bà Luis (cụm 2), Patrice đưa giấy từ bỏ rồi kiện (cụm 3), Grant hết tiền vì cuộc gọi ở cụm 1 nên bán nửa tòa nhà (cụm 4). Không cần sự cố từ ngoài; đổi thứ tự cụm 3 và 4 thì nhân quả gãy (cụm 4 mọc từ tài khoản rỗng ở cụm 2).
3. **Khó khăn đổi loại — đạt.** Bị bẽ mặt công khai (cụm 1) → bị lấy công (cụm 2) → bị bôi nhọ, kiện, mất nhà cung cấp (cụm 3) → phía đối thủ đem bán chính tài sản của anh (cụm 4). Câu hỏi chuyển từ "anh mất gì" sang "họ tự trói mình tới đâu".
4. **Mỗi cụm đổi điều gì — FAIL (O2).** Cụm 3 tự ghi điều người xem chờ là "Why is he waiting?", và không cụm nào trả câu đó. Blueprint nói lý do im lặng là "protecting Grant's pride", nhưng hành động đầu tiên của Luis là cắt tiền của Grant ("no more money for Grant's unfinished projects"), và ở cụm 2 và 4 anh vắng mặt. Một quãng chờ dài (ba cụm) không được trả về lý do chịu đựng.
5. **Cao trào do nhân vật trung tâm — FAIL (O1, O2).** Luis có hành động thật ở cao trào ("walks in through the front door … and ends their right to use it"). Nhưng tới lúc anh chọn, thiết kế chưa cho người xem biết nếu anh không làm thì ai mất gì: hạn ký mà thiết kế dựng ("the name is licensed away for ten years") mâu thuẫn với việc chính anh sở hữu cái tên (O1); và không có sự kiện nào làm anh quyết định thôi im lặng (O2) — nhu cầu "stop protecting Grant's pride" không có cảnh.
6. **Victory Mechanism gieo trước — FAIL (O3).** Gieo có: cụm 1 (biển tên anh chọn, cuộc gọi cắt tiền), cụm 4 (tờ deed ghi tên công ty lạ). Nhưng đối thủ có nước đi hiển nhiên mà thiết kế chỉ trả lời một nửa: "The buyer's lawyer asks for the deed" — phía người mua thấy tòa nhà không đứng tên Grant thì vụ bán đổ trước đêm ra mắt; luật sư của Grant thấy tên công ty lạ, và "Grant tells him to fix it later" chỉ giải thích Grant, không giải thích người mua và luật sư. Thêm nữa, Patrice "need Luis to sign a waiver" — từ bỏ cái gì, nếu họ không biết anh có quyền gì?
7. **Deadline và stake — FAIL (O1).** "If Grant signs first, the name is licensed away for ten years and Luis's recipes go with it." Theo đúng luật của chính truyện ("Luis owns the building, the name and the company behind it"; IDEA: "một lời nói dối mà anh kết thúc được bất cứ lúc nào"), Grant không có cái tên để cấp phép; chữ ký của anh ta không lấy đi được gì của Luis, và Luis vẫn chấm dứt được sau đó. Hạn chỉ được khẳng định.
8. **Dữ kiện khớp nhau — FAIL (O3).** Cao trào: "He ends the lease and the license" — vậy Grant đang thuê và được cấp phép từ công ty của Luis. Cụm 4: Grant "decides to sell a share of the building he believes is his" và gặp "a holding company he does not know". Người trả tiền thuê suốt mười hai năm không thể vừa tin mình là chủ tòa nhà vừa không biết tên bên cho thuê, trừ khi thiết kế cho một nguyên nhân (chẳng hạn mọi giấy tờ do Luis lo và Grant chưa từng đọc). Cú lật (lượt 3) và cao trào cùng dựa vào chuỗi giấy tờ này.
9. **Khoản trả đúng loại, đạt CORE — đạt.** Hậu quả thấy được và không đảo ngược (CORE 3.4): chủ thật được xướng tên trước báo chí và nhà đầu tư, nhà đầu tư bước sang phía Luis, hợp đồng thuê và giấy phép chấm dứt, đồ của nhà Whitlock bị đóng vào hộp bánh mì, Grant rời đi bằng cửa bếp sau khi nói "You built all of it", Luis nhóm bếp. Hậu quả gắn với chỗ điều sai từng có lợi (thương hiệu, tòa nhà, đêm ra mắt) và trả lại chỗ đứng cùng sự thật. Hả dạ là loại cảm xúc đã hứa. Vài khoản phụ chỉ trả một phần (O4, NOTE).

Vai trò DNA: `00-intake.md` chọn BATCONG_QUABAO làm DNA chính; câu hỏi trung tâm của IDEA (bị gạt ra rồi lộ ra là chủ thật) dựa đúng vào DNA này. Không có lỗi vai trò.

### GATE 2 — Originality / Portfolio

**Ngưỡng.** (1) Trùng cả Story Engine, Climax action và Victory mechanism với `house-gave-you` (RENDERED, nhóm production). (2) Trùng 7/7 chiều với chính phim đó. (3) Kiểu cao trào "công khai · sự kiện của đối thủ · lật mặt" có ở 6/10 phim (house-gave-you, jeweler-rescue, never-home, last-key, stolen-talents, dropped-pen); cách thắng "giấy tờ hay dấu vết chính đối thủ để lại" có ở ≥ 5/10 phim (house-gave-you, jeweler-rescue, never-home, house-for-her, last-key, empty-chair). Cả ba ngưỡng đều chạm.

**Lập luận thay thế — x-k7 với house-gave-you (phim gần nhất về ruột).**
- *house-gave-you, bỏ vỏ:* Người dựng nên mọi thứ bị thay và bị đuổi đi trước đám đông; người xem biết người ấy nắm quyền thật. Chủ thật im lặng; kẻ nhận vơ lấy danh tiếng và công sức, dùng dư luận và pháp luật ép ký từ bỏ, càng khoe và ký càng tự gài mình. Giấy tờ đối thủ đưa ra để khẳng định quyền lại ghi rõ chủ thật. Tại sự kiện của đối thủ, trước công chúng, chủ thật lộ diện và lấy lại quyền kiểm soát. Họ nhận lại đúng cách đã đối xử; người từng là bạn đời chuyển từ phủ nhận sang thừa nhận; công lao bị giấu được ghi nhận.
- *x-k7, bỏ vỏ:* Người đồng sáng lập bị thay và bị đuổi ra cửa sau trước đám đông; người xem biết anh là nguồn tiền. Chủ thật im lặng; kẻ chiếm chỗ lấy công, bôi nhọ trên báo, kiện, ép ký giấy từ bỏ, càng khoe và ký càng tự trói mình. Tờ deed đối thủ nộp ghi tên công ty của chủ thật. Tại đêm ra mắt của đối thủ, trước báo chí và nhà đầu tư, anh vào bằng cửa chính, được xướng là chủ, chấm dứt quyền của họ. Họ ra đi bằng chính cửa bếp; người bạn cũ thừa nhận "You built all of it".
- *Giống:* diễn biến (bị đuổi công khai → im lặng → đối thủ tự trói bằng khoe và ký → giấy tờ của họ ghi tên chủ thật), cao trào (lộ chủ thật tại sự kiện của đối thủ, trước công chúng), cơ chế thắng (quyền sở hữu có từ trước, chứng minh bằng giấy tờ của đối thủ), cảm xúc kết (hả hê, rồi được thừa nhận).
- *Khác:* quan hệ trung tâm là bạn thân, đồng sáng lập thay cho vợ chồng cũ; có thêm người thứ ba (Dean) cướp món ăn; phép đối xứng cửa bếp – cửa chính; nghề, thành phố, giới tính.
- *Điểm khác lớn nhất:* quan hệ bạn cũ thay cho vợ chồng cũ. Nó không đổi điều người xem chờ (khi nào họ biết, và họ trả giá ra sao), không đổi cách cao trào diễn ra (chủ thật được xướng tên tại sự kiện của đối thủ) và không đổi lý do thắng (giấy tờ sở hữu có sẵn). Cửa bếp và hộp bánh mì là lớp vỏ.
- *Kết luận:* bỏ lớp vỏ, trải nghiệm của hai phim thay thế được cho nhau → FAIL (O6).

**Ai chọn các chiều trùng.**
- Opening — IDEA: "Grant thông báo trước cả phòng rằng một bếp trưởng trẻ trên truyền hình sẽ thay Luis, và bảo anh ra về bằng cửa bếp. Không ai trong phòng biết Luis giữ vai trò gì ngoài việc nấu ăn."
- Story Engine — IDEA: "Tòa nhà, cái tên và công ty đứng sau nhà hàng đều của Luis, và anh không nói ra. Grant và Dean càng khoe, càng ký, càng tự trói mình vào một lời nói dối mà anh kết thúc được bất cứ lúc nào."
- Climax action — IDEA: "Cao trào là đêm ra mắt của chính Grant và Dean. Trước báo chí và nhà đầu tư, Luis đi vào bằng cửa chính và được giới thiệu là chủ của mọi thứ đang trưng bày."
- Victory mechanism và Reversal — IDEA: "Anh thắng vì quyền sở hữu vốn là của anh từ ngày đầu, được chứng minh bằng chính giấy tờ họ nộp." Ba điều này được khóa: "Không được đổi: Đêm ra mắt, việc lộ ra chủ thật, và lý do anh thắng."
- Conflict mechanism (bôi nhọ trên báo, kiện, giấy từ bỏ) và cảnh kết đối xứng cửa bếp — thiết kế chọn. Thiết kế có đổi hai chiều này thì ba chiều ruột do IDEA khóa vẫn trùng. Thẻ 03 không cho đòi Story Design đổi vỏ hay bù ở chiều khác để cứu một IDEA trùng ruột, nên tôi không mở dòng `SOURCE=DESIGN` cho Cổng 2.

**Các phim chạm ngưỡng (3).**
- *jeweler-rescue (production):* động cơ là tình cảm lớn dần giữa hai người giấu nhau một bí mật có thể hủy nhau; thắng nhờ hiểu biết nghề, nhân chứng và việc người yêu tự nhận lỗi; khoản trả là danh dự cho người đã khuất và tình yêu học lại từ đầu. Chỉ chung kiểu sân khấu cao trào và mẫu "đối thủ tự ký". Điều người xem chờ (hai người có phá nhau không) khác hẳn → không thay thế được.
- *QC_FINAL_ONLY (chỉ cảnh báo):* `last-key` gần nhất trong nhóm này (bị tước tên trước mọi người, kẻ chiếm chỗ bán tên nhân vật, lật mặt tại sự kiện của đối thủ, khoản trả "có tên và chỗ của mình"), nhưng động cơ là rút công sức để nơi cũ hỏng dần, và thắng nhờ hỏi tới khi đối thủ tự mâu thuẫn, không nhờ quyền sở hữu giấu kín. Khác về cách thắng. Các phim còn lại chung kiểu sân khấu cao trào nhưng khác động cơ và lý do thắng. Ghi chú danh mục: lật mặt công khai tại sự kiện của đối thủ đã có ở 6/10 phim gần nhất.

### GATE 3 — YPP Risk

1. **Đau khổ có làm truyện đổi — đạt.** Mỗi lần Luis mất đều đổi điều gì đó: bị đuổi → anh cắt tiền (cụm 1); bị lấy món → Grant mất tiền, nghi Luis (cụm 2); bị bôi nhọ và kiện → họ ghi các đòi hỏi của mình thành giấy trắng mực đen, Luis giữ từng trang (cụm 3). Không lần nào chỉ để anh đau thêm.
2. **Bỏ phần gây sốc — đạt.** Phim gần như không có phần gây sốc; sức kéo nằm ở bất đối xứng hiểu biết (người xem biết anh là chủ) và ở việc đối thủ tự trói mình.
3. **Vai trò nhân quả — đạt.** Màn sỉ nhục ở cửa bếp sinh ra hành động đầu tiên (cuộc gọi) và chính phép đối xứng ở khoản trả.
4. **Chuyển hóa sự khó chịu — đạt.** Thành hả dạ và sự thừa nhận ở cụm 5–6.
5. **Thay thế được cho phim khác — FAIL**, theo kết luận Cổng 2: dùng chung O6 (`GATE=2,3`).

## Sổ tổn thất và mong chờ

| Khoản | Ai / nhóm | Gieo ở | Mất gì / được hứa gì | Trả ở | Trả thế nào trên màn hình | Mức trả | Mã |
|---|---|---|---|---|---|---|---|
| Chỗ đứng trong nhà hàng (lời hứa IDEA) | Luis | Cụm 1 | Bị thay trước cả phòng, bị đưa ra cửa bếp | Cụm 5–6 | Vào bằng cửa chính, nhà đầu tư bước sang phía anh; nhà Whitlock ra bằng cửa bếp; Luis nhóm bếp | trả | — |
| Tên (lời hứa IDEA) | Luis | Cụm 1 (biển tên anh chọn) | Grant và Dean đứng tên quán và đêm ra mắt | Cụm 5–6 | Được xướng là chủ của mọi thứ đang trưng bày; giấy phép dùng tên bị chấm dứt; Grant: "You built all of it" | trả | — |
| Hạn ký mở rộng cuối tháng | Luis | Blueprint (Protagonist Goal) | "the name is licensed away for ten years" | Cụm 5 | Luis chấm dứt lease và license ngay đêm ký | trả | O1 |
| Lý do Luis chịu đựng (CORE 3.2) | Luis | Cụm 3 ("Why is he waiting?") | Người xem được hứa một lý do và thấy lý do ấy tốn kém tới đâu | — | Không cụm nào trả; lý do ghi trong Blueprint mâu thuẫn với hành động ở cụm 1 | bỏ quên | O2 |
| Danh tiếng trong thị trấn | Luis | Cụm 3 (bài báo "breakdown", nhà cung cấp bỏ đi) | Tên tốt | Cụm 5 | Báo chí có mặt khi anh được xướng là chủ; bài báo và nhà cung cấp không được nhắc lại | một phần | O4 |
| Món ăn của bà Luis | Luis (và bà) | Cụm 2 | Dean nhận là món của mình trước máy quay | Cụm 6 | Dean đổ cho Grant ("Grant lied to him"); không ai trả công các món về cho Luis và bà | một phần | O4 |
| Vụ kiện "their" recipes và giấy từ bỏ | Luis | Cụm 3 | Bị kiện vì lấy công thức của chính mình | Cụm 5 | Không có dòng trả riêng; vụ kiện và giấy từ bỏ chỉ ngầm sụp khi quyền sở hữu được đọc ra | một phần | O4 |

Khoản khác đã trả: 4 — cuộc gọi cắt tiền (cụm 1 → tài khoản rỗng ở cụm 2), tên công ty lạ trên deed (cụm 4 → cụm 5), phần của Patrice (cụm 1, 3 → cụm 6: đổ lỗi cho Dean, đồ nhà Whitlock bị đóng hộp), hộp bánh mì đựng dao (cụm 1 → cụm 6).

## Khoảnh khắc yếu và mạnh

| Khoảnh khắc yếu | Chức năng trong truyện | Người xem đang chờ gì | Cảnh giữ mong chờ bằng gì | Sau cảnh đổi gì | Mã |
|---|---|---|---|---|---|
| Cụm 3: Luis bị bôi nhọ, bị kiện, mất nhà cung cấp, "says nothing and keeps every page" | Để đối thủ ghi đòi hỏi thành giấy tờ | Vì sao anh còn đợi; khi nào anh ra tay | Chỉ có thêm tổn thất; không có lựa chọn nào của Luis trên trang, lý do im lặng không hiện ra | Luis mất tên tốt; mục tiêu và chiến thuật của anh không đổi | O2 |
| Cụm 4: luật sư thấy tên công ty lạ, Grant bảo "fix it later" | Gieo tờ deed cho cao trào | Khi nào họ biết công ty là của ai | Sự ngạo mạn của Grant và trớ trêu: người xem biết còn họ không | Họ đang bán thứ không phải của mình; nhưng phía người mua và luật sư không phản ứng, điều không ai tin | O3 |
| Cụm 2: Dean trả lời phỏng vấn, Grant thấy tài khoản rỗng (Luis vắng mặt) | Leo thang việc chiếm công; cho thấy hậu quả cuộc gọi | Mỗi câu khoe bị trả lại | Trớ trêu: người xem biết các món là của bà Luis và tiền là của Luis; Grant nghi sai người | Tiền của Grant cạn, Grant nghi Luis phá ngầm | O7 |

| Khoảnh khắc mạnh | Tập/cụm | Vì sao |
|---|---|---|
| Dao trong hộp bánh mì, đi ra cửa bếp, rồi cuộc gọi từ ngoài đường | Cụm 1 | Bẽ mặt và lời hứa trả nợ cùng nằm trong nửa phút đầu: người xem biết ngay "he is the money" |
| Luis vào bằng cửa chính, nhà đầu tư bước sang phía anh | Cụm 5 | Đúng khoản trả IDEA hứa, ngay tại đêm của chính đối thủ |
| Đồ nhà Whitlock bị đóng hộp bánh mì; Grant nói "You built all of it" rồi ra cửa bếp | Cụm 6 | Hậu quả đối xứng với điều sai, kèm lời thừa nhận |

## Cú đảo chiều

| Cú đảo chiều | Bản lề IDEA giao cho ai | Nhân vật trung tâm làm gì ở bản lề | Vai trò nhân quả | Thế đổi do | Bên mất thế: chống đỡ → mất thế → mất gì → hậu quả (khoản trả không đối đầu: điều đạt được → ai thấy → đổi gì) | Tác dụng đảo chiều | Mã |
|---|---|---|---|---|---|---|---|
| Cụm 1: cuộc gọi cắt tiền | Không giao riêng (IDEA để mở) | Tự gọi, cắt khoản tín dụng | đạt | Hành vi của Luis | Grant: dự án đứng giữa chừng → tài khoản rỗng (cụm 2) → mất tiền mặt → phải bán nửa tòa nhà (cụm 4) | đạt | — |
| Cụm 4: tờ deed ghi tên công ty lạ | Đối thủ ("chính giấy tờ họ nộp") | Vắng mặt; đúng theo IDEA | đạt | Văn bản do phía Grant nộp | Grant: gạt đi "fix it later" → chưa mất thế; người mua và luật sư không phản ứng, trái với điều họ đã thấy | một phần | O3 |
| Cụm 5: đêm ra mắt | Luis vào bằng cửa chính; người khác giới thiệu anh (IDEA) | Đi vào, chấm dứt lease và license | đạt | Văn bản (deed được đọc) cộng lựa chọn của Luis | Grant và Dean: đang ký → nhà đầu tư bước sang phía Luis → mất nhà, tên, đêm ra mắt → cụm 6 | đạt | O1 |
| Cụm 6: ba người cắn xé nhau | Không giao riêng | Đứng đó và nhóm bếp | đạt (hậu quả của cụm 5) | Đối thủ quay sang nhau | Dean tố Grant, Patrice tố Dean → Grant thừa nhận → ra cửa bếp | đạt | — |

Dòng cụm 5 ghi O1: cả hai phép đều đạt, nhưng điều Luis ngăn được ở đó (hạn ký) là hạn chỉ được khẳng định.

## Cam kết IDEA

Lập từ IDEA trước khi tìm bảng cam kết của người viết; thiết kế không có bảng cam kết riêng để đối chiếu.

| ID | Cam kết | Tập | Chủ thể | Hành động nhìn thấy | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|
| C10 | "Người xem muốn Luis lấy lại được chỗ đứng và tên của mình" | Cụm 5–6 | Luis | Chỗ đứng và tên quán trả trọn; tên tốt (bài báo "breakdown") và công các món của bà chỉ trả một phần | partial | Xem O4 |

Kept: C01 Grant thông báo trước cả phòng rằng Dean thay Luis và bảo anh ra cửa bếp (cụm 1), C02 không ai trong phòng biết vai trò của Luis (cụm 1), C03 tòa nhà, tên và công ty là của Luis, anh không nói ra (Blueprint, cụm 1–4), C04 Grant và Dean càng khoe, càng ký, càng tự trói mình (cụm 2, 4, 5), C05 cao trào là đêm ra mắt của Grant và Dean trước báo chí và nhà đầu tư (cụm 5), C06 Luis vào bằng cửa chính và được giới thiệu là chủ (cụm 5), C07 thắng vì quyền sở hữu từ ngày đầu, chứng minh bằng giấy tờ họ nộp (cụm 4–5; chuỗi giấy tờ xem O3), C08 Patrice lo việc gạt Luis ra (cụm 1, 3), C09 Dean cần một thành tích thật (cụm 2, 5).

## Câu hỏi từ ANTI-DEFAULTS (không phải căn cứ ghi lỗi)

Thiết kế dùng gần như mọi mô típ trong danh sách: sỉ nhục trước đông người, thắng nhờ quyền sở hữu giấu kín, đối chất tại sự kiện của đối thủ, đối thủ cắn xé nhau, tái hiện đúng đồ vật và lối đi cũ (hộp bánh mì, cửa bếp). Bốn mô típ đầu do IDEA khóa. Hai mô típ thiết kế tự chọn (ba người cắn xé nhau ở lượt 5, phép đối xứng hộp bánh mì và cửa bếp): thiết kế chưa nói vì sao truyện này cần chúng hơn một cách khác. Ghi ở O5 (NOTE).

## Trả lời §2

(a) Thiết kế có thực hiện lời hứa không: khoản trả chính đúng loại và đạt CORE 3.4; nhưng quãng giữa không cho người xem lý do chịu đựng (CORE 3.2, O2) và hạn mà mục tiêu dựa vào tự mâu thuẫn (O1, O3). Về ruột, phim trùng một phim đã render (O6).
(b) Đủ dữ liệu để viết tập chưa: chưa. Ngoài O1–O3, bản này chưa chia tập (theo lời giao, đó không phải lỗi). Storyboard và video: chưa áp dụng.

## Bảng phát hiện

| Mã | Lớp | Tập/cảnh | Phát hiện và bằng chứng | Trạng thái | Xử lý / căn cứ | Bước kiểm |
|----|-----|----------|-------------------------|------------|----------------|-----------|
| O1 | 1 | Blueprint (Protagonist Goal); cụm 4–5 | GATE=1 · SOURCE=DESIGN · Hạn và cái mất tự mâu thuẫn với dữ kiện sở hữu: "If Grant signs first, the name is licensed away for ten years and Luis's recipes go with it." đặt cạnh "Luis owns the building, the name and the company behind it". Grant không có tên để cấp phép, nên chữ ký cuối tháng không lấy được gì của Luis, và theo IDEA anh "kết thúc được bất cứ lúc nào" — trễ một ngày, anh vẫn chấm dứt được. Tới lúc Luis chọn vào đêm ra mắt, người xem không biết nếu anh không làm thì ai mất gì. Hụt: G8 (thiết kế tự nhất quán), G1 (câu 5, 7 của Cổng 1), CORE 3.2 "Chịu đựng có lý do … thấy nó tốn kém đến đâu" | phải sửa | Nơi sửa: Blueprint (Protagonist Goal, Conflict Mechanism), cụm 2–5. Hướng sửa: hành động — đặt cái mất vào thứ mà quyền sở hữu của Luis *không* bảo vệ được và phía đối thủ thật sự lấy được nếu anh đợi thêm (ví dụ công các món của bà gắn với tên Dean ngay tại đêm ra mắt, hay một người hoặc nhóm cụ thể chịu thiệt nếu hợp đồng được ký), rồi để cụm 5 ngăn đúng cái mất ấy. Lời thoại hay ví dụ chỉ là gợi ý. Giữ: đêm ra mắt, việc lộ chủ thật, lý do thắng (IDEA khóa); sự im lặng của Luis. Tác dụng phụ: tăng sức ép lên quãng giữa; thêm 0 quy tắc nếu cái mất đến từ hành động của Dean hay Grant, không từ một điều khoản pháp lý mới | — |
| O2 | 1+2 | Blueprint (Protagonist Goal, Emotional Transformation); cụm 2–4 | GATE=1 · SOURCE=DESIGN · Lý do chịu đựng và bước chuyển sang chủ động không có sự kiện. Blueprint: "What he needs is to stop protecting Grant's pride"; nhưng cụm 1, hành động đầu tiên của Luis là cắt tiền của Grant, và cụm 3 chỉ có "Luis says nothing and keeps every page", người xem chờ "Why is he waiting?". Cụm 2 và 4 Luis vắng mặt. Không cụm nào cho thấy anh che chở lòng tự trọng của Grant, hay sự kiện nào làm anh quyết định thôi che chở rồi đến đêm ra mắt. Qua ba cụm, người xem không nói được Luis đang cố làm gì, vì sao bây giờ. Hụt: CORE 3.2 (chịu đựng có lý do), CORE 3.3 (chuyển từ chịu đựng sang chủ động), RETENTION 2, câu 4–5 của Cổng 1 | phải sửa | Nơi sửa: Blueprint (Protagonist Goal, Emotional Transformation), cụm 3–4. Đặt lý do im lặng thành một lựa chọn trên màn hình có giá rõ (anh từ chối một thứ, hay giữ một thứ, và mất vì vậy), rồi đặt một sự kiện ở cụm 3 hoặc 4 làm anh quyết định chủ động đi tới đêm ra mắt (bằng hành động của chính anh, không phải người khác mời anh). Giữ: IDEA "anh không nói ra" cho tới cao trào; quyền sở hữu không lộ sớm với đối thủ; Luis kiệm lời. Tác dụng phụ: Luis có thể thành người tính toán lạnh lùng → giữ cái giá của anh có thật (tên tốt, nhà cung cấp) để người xem vẫn xót; không thêm thủ tục | — |
| O3 | 1 | Cụm 4, cụm 5; Conflict Mechanism | GATE=1 · SOURCE=DESIGN · Chuỗi giấy tờ mà cú lật và cao trào dựa vào tự mâu thuẫn, và đối thủ có nước đi hiển nhiên không được trả lời. Cụm 5: "He ends the lease and the license" (Grant thuê và được cấp phép từ công ty của Luis), nhưng cụm 4: Grant bán "a share of the building he believes is his" và thấy "a holding company he does not know". "The buyer's lawyer asks for the deed": phía người mua thấy người bán không đứng tên thì vụ bán đổ trước đêm ra mắt; "Grant tells him to fix it later" chỉ trả lời cho Grant. Patrice "need Luis to sign a waiver" — không rõ từ bỏ quyền gì, nếu họ không biết anh có quyền. Hụt: G8 (thiết kế tự nhất quán), G4 (phép người xem hoài nghi), câu 6 và 8 của Cổng 1 | phải sửa | Nơi sửa: Blueprint (Conflict Mechanism, Victory Mechanism), cụm 1, 3, 4, 5. Hướng sửa: bớt quy tắc, cộng một hành động — chọn một chuỗi giấy tờ đơn giản (ai ký gì, ai chưa từng đọc gì, ví dụ mọi giấy tờ do Luis lo và Grant ký mà không đọc), định rõ giấy từ bỏ đòi Luis bỏ quyền gì, rồi cho hiểm họa từ phía người mua thành nhiên liệu cho cao trào thay vì làm vụ bán đổ sớm (ví dụ người mua có mặt ở đêm ra mắt). Giữ: tờ giấy chứng minh là giấy họ nộp (IDEA khóa); Grant tự trói mình vì ngạo mạn. Tác dụng phụ: bớt một lớp pháp lý (lease/license hay deed, giữ đúng thứ cao trào cần); không làm yếu cao trào nếu hiểm họa từ người mua dồn vào đêm ra mắt | — |
| O4 | 1+2 | Cụm 2, 3 → cụm 5–6 | NOTE · Ba khoản phụ chỉ trả một phần: công các món của bà Luis (Dean nhận ở cụm 2; cụm 6 Dean chỉ đổ cho Grant), bài báo "breakdown" và nhà cung cấp bỏ đi (cụm 3), vụ kiện "their" recipes (cụm 3). Khoản trả chính (chỗ đứng, tên quán, lời thừa nhận) vẫn trọn, đúng CORE 3.4; người xem vẫn hiểu và nhận trọn khoản trả chính; mỗi khoản phụ có thể khép bằng một câu hay một cử chỉ trong cảnh cụm 5–6 đã có, không đổi cụm hay nhân quả | lựa chọn sáng tạo | Không tác động lên cổng: khoản trả trung tâm đã trả; cảnh đêm ra mắt có báo chí, máy quay và Dean đứng nấu, đủ chỗ để các khoản này được trả trong cảnh đã định | — |
| O5 | 2 | Lượt 5; cụm 1, 6 | NOTE · Câu hỏi ANTI-DEFAULTS: thiết kế tự chọn hai mô típ trong danh sách — "those people tear each other apart" (Dean tố Grant, Patrice tố Dean) và phép tái hiện đúng đồ vật, lối đi cũ (hộp bánh mì, cửa bếp). Bốn mô típ còn lại do IDEA khóa | lựa chọn sáng tạo | ANTI-DEFAULTS không cấm và không là căn cứ ghi lỗi. Đối xứng cửa bếp mọc từ IDEA ("bảo anh ra về bằng cửa bếp" / "đi vào bằng cửa chính") và trả đúng CORE 3.4 (gắn với chỗ điều sai từng có lợi) | — |
| O6 | 1+2 | Toàn phim (Engine, cao trào, cơ chế thắng) | GATE=2,3 · SOURCE=IDEA · Trùng ruột 7/7 chiều với `house-gave-you` (RENDERED, production): chủ thật bị đuổi công khai → im lặng → kẻ chiếm chỗ càng khoe và ký càng tự trói → giấy tờ họ nộp ghi tên chủ thật → lộ chủ thật tại sự kiện của đối thủ → được thừa nhận. Bỏ vỏ, hai phim thay thế được cho nhau; điểm khác lớn nhất (bạn cũ thay vợ chồng cũ) không đổi điều người xem chờ, cách cao trào diễn ra hay lý do thắng. Ba chiều ruột do IDEA khóa: "Grant và Dean càng khoe, càng ký, càng tự trói mình vào một lời nói dối mà anh kết thúc được bất cứ lúc nào"; "Cao trào là đêm ra mắt của chính Grant và Dean. Trước báo chí và nhà đầu tư, Luis đi vào bằng cửa chính và được giới thiệu là chủ của mọi thứ đang trưng bày"; "Anh thắng vì quyền sở hữu vốn là của anh từ ngày đầu, được chứng minh bằng chính giấy tờ họ nộp"; "Không được đổi: Đêm ra mắt, việc lộ ra chủ thật, và lý do anh thắng." Hụt: tính riêng của phim trong danh mục (Cổng 2), câu 5 của Cổng 3 | cần xác minh | Bằng chứng còn thiếu: quyết định của chủ dự án (`STATUS_AND_GATES.md` §7) — giữ IDEA dù trùng ruột với house-gave-you, hay đổi IDEA ở ít nhất một trong ba phần đã khóa (đêm ra mắt, việc lộ chủ thật, lý do thắng). Nơi sửa: `input.md` (chủ dự án). Giữ: lời hứa "Luis lấy lại được chỗ đứng và tên của mình". Tác dụng phụ: đổi lý do thắng hay cao trào sẽ kéo theo O1, O3; không đòi Story Design đổi vỏ hay bù ở chiều khác | — |
| O7 | 1 | Cụm 2 | NOTE · Khoảnh khắc yếu: Luis vắng mặt cả cụm (Dean phỏng vấn, Grant thấy tài khoản rỗng) | lựa chọn sáng tạo | Người xem chờ mỗi câu khoe bị trả lại; cảnh giữ mong chờ bằng trớ trêu (người xem biết món là của bà Luis, tiền là của Luis, còn Grant nghi sai người); sau cụm, tiền của Grant cạn và anh ta nghi Luis phá ngầm, điều đẩy thẳng sang cụm 4 | — |

## Gate
STANDARD-FILES: # Workflow viết kịch bản micro drama dùng chung — v2.0-dev || # Bước 3 — Kiểm thiết kế độc lập (người kiểm mới) || # QC lớp 1 — chuẩn kể chuyện chung (mọi thể loại) — v2.0-dev || # Trạng thái phát hiện, bảng phát hiện, khối Gate (nguồn duy nhất) || # Giữ người xem: chín nguyên lý || # BẤT CÔNG – QUẢ BÁO · DNA V2.0
READ-COVERAGE: input.md, 00-intake.md, 01-story-design.md, 02-episode-plan.md, characters.md
VERDICT: Sửa cấu trúc
REQUIRED-OPEN: 4
BLOCKING: none
