# Audit chất lượng sáng tác pipeline — sau r039 (08/12/2026)

Phạm vi: chỉ audit và đề xuất. Không sửa r039, không sửa DNA, không sửa workflow. Bằng chứng lấy từ r039 (đọc trực tiếp toàn chuỗi IDEA → intake → thiết kế → chia tập → nháp → QC → sửa → bản cuối) và r036, r037, r038 (một agent độc lập truy chuỗi hook của ba phim này; kết quả đã đối chiếu lại với file).

Ký hiệu mức chắc chắn:
- **[XÁC NHẬN]** lỗi hệ thống: thấy ở nhiều phim và truy được tới chữ trong thẻ bước / chuẩn QC / công cụ.
- **[RIÊNG r039]** lỗi của riêng kịch bản này.
- **[GIẢ THUYẾT]** có bằng chứng gợi ý, chưa chứng minh.

Thời gian trong 30 giây đầu là ước lượng (≈2,5 từ/giây cho thoại, 2–4 giây cho mỗi nhịp hành động). Chưa đo trên video.

---

## 0. Tóm tắt một trang

Pipeline hiện tối ưu cho **đúng, đủ, dễ hiểu**, chưa tối ưu cho **sức hút và biên độ cảm xúc**. Năm nguyên nhân gốc:

| # | Nguyên nhân gốc | Mức | Công đoạn sớm nhất | Phạm vi |
|---|---|---|---|---|
| N1 | Hook 30 giây đầu không có chủ: thiết kế không được yêu cầu quyết định sức hút mở đầu; quy tắc duy nhất (thẻ 02) đo **độ rõ** ("muốn/ghét/chờ"), không đo **sức kéo**; QC không chấm riêng 30 giây đầu và gọi End Hook / cung nhiều tập là "hook" | [XÁC NHẬN] | Thiết kế (01) | mọi DNA |
| N2 | Nhân vật chính bị mặc định thành mẫu "ít lời, phẳng, đáp bằng một sự thật/tờ giấy"; Performance Map dùng `Don't play` để cấm hết các cảm xúc lớn của phe chính; QC hợp thức hóa bằng cách đọc sai `DNA-07.2` | [XÁC NHẬN] | Thiết kế (`characters.md`) | mọi DNA (4/4 phim) |
| N3 | Ưu tiên nhân quả kiểm chứng được (bằng chứng hiện tại, "phép người xem hoài nghi", `nguồn: EpN`) đẩy các cú lật về giấy tờ/thủ tục; luật "không lặp cách thắng" không coi "đưa giấy → thắng" là một kiểu | [XÁC NHẬN] cơ chế; mức độ ở r039 [RIÊNG r039] | Thiết kế (chọn cơ chế cụm) | mạnh nhất ở DNA có phản diện thể chế (BCQB, TRUNG_SINH) |
| N4 | Bi kịch và khoản trả lớn bị kể tắt (flash vài giây, chữ ON SCREEN) vì thiết kế ôm quá nhiều cụm và khoản theo dõi trong ngân sách sát trần; QC tính "có mặt" là "trả" | [XÁC NHẬN] cơ chế QC; nguyên nhân ngân sách [GIẢ THUYẾT mạnh] | Chia tập (02), gốc ở thiết kế | mọi DNA |
| N5 | QC phân tán: báo cáo 70–94 KB, hàng chục bảng; phần máy kiểm được (nguồn, liên tục, thời lượng) được làm kỹ, phần sức hút được chấm "mạnh" bằng câu chung; top "Trải nghiệm người xem" toàn lỗi logic/ngày/thời lượng | [XÁC NHẬN] | QC (03, 07) | mọi DNA |

Không nguyên nhân nào nằm ở DNA: cả TRUNG_SINH và BATCONG_QUABAO đều **cấm** đúng những gì r039 làm (xem N2, N3). Lỗi nằm ở cách pipeline diễn giải và ở thứ nó đo.

Đề xuất xử lý chủ yếu là **thay chữ**, không thêm bước hay agent: chuyển quy tắc 30 giây từ thẻ 02 lên thẻ 01 và đổi nó từ "rõ" sang "kéo"; bỏ/viết lại các câu đang bình thường hóa nhân vật ít lời; đổi ví dụ của Performance Map; gộp "đưa giấy → thắng" thành một kiểu thắng; cho QC xếp sức hút lên trước và cắt bớt bảng. Mỗi đề xuất có phép thử rẻ (chạy một bước trên thiết kế đã niêm phong của r038/r039 + đọc mù so sánh) trước khi chạy toàn phim.

---

## 1. Hook 30 giây đầu (ưu tiên cao nhất)

### 1.1 Khán giả thực sự thấy và nghe gì trong 30 giây đầu

| Phim | 0–30 giây (bản cuối) | Điều mạnh nhất IDEA có | Nó tới lúc nào | Nhận định |
|---|---|---|---|---|
| **r039** | Caption "Houston. March 3, 1:40 p.m." trên bàn có mô hình biệt thự, hợp đồng, bút, chìa khóa xe → chữ ON SCREEN "CONSTRUCTION FUNDING & GIFT AGREEMENT" → ba người ngồi bàn → Nicole "Sign today, crew starts Monday…" → Gloria "Family doesn't count dollars. And rent's due the first, baby." → ngòi bút chạm giấy (~20–22 s) → flash bắt đầu: tiếng chìa khóa, biệt thự, khách cầm sâm banh, Nicole váy trắng, Brandon (~22–30 s) | Người đàn ông bị đuổi khỏi căn nhà chính tay xây, giữa tiệc đính hôn của vợ với người khác; vợ đã lừa anh xây trên đất của cô | Câu tàn nhẫn nhất "Leave the keys on the counter" ở ~32 s; "I signed this. Last time." ~38 s; cái bẫy (đất của cô, điều khoản từ bỏ) chỉ rõ ở ~60–80 s và bằng ngôn ngữ hợp đồng | Rõ, nhưng sức kéo trung bình. 20 giây đầu là cảnh ký giấy trong phòng ăn; bi kịch kiếp trước là một tấm bưu thiếp 8–10 giây, Darius không có phản ứng nào ("stands at the counter like hired help"). Tập 1 kết thúc **trước** lúc anh từ chối |
| **r038** | 10 s cold open kiếp trước không chữ, không thoại (mưa, hộp, kéo trong tủ kính); 15 s dựng lễ cưới; câu thoại đầu ở ~25–30 s | Cô dâu nhận ra kẻ phản bội ngay tại lễ cưới và từ chối trước quan khách | Xung đột ~38 s, sợi chỉ ~55 s; từ chối dời sang Ep2 | Yếu: 30 giây không có muốn, sợ hay câu hỏi |
| **r037** | Bé gái kiểm ống hít, thở khò khè; Preston sỉ nhục người lao công trước khách | Thế giới băng giá, cha con bị ném ra tuyết | Thế giới băng chỉ ở beat cuối Ep1; lõi lời hứa tới Ep5–6 | Trung bình; vòng sửa thời lượng còn cắt mất hình băng duy nhất của Ep1 (FIX-LOG R7) |
| **r036** | Người mẹ lau rương khắc tên con; tin nhắn bị chặn; con gái tới, từ chối cái ôm; tấm séc đặt xuống ~25–32 s | Tấm séc $25,000 mua sự vắng mặt của mẹ | Trong 30 s | Mạnh — IDEA đã viết sẵn cảnh hành động ở đầu, thiết kế không có chỗ đổi |

Kết luận: 3/4 phim gần nhất có 30 giây đầu yếu hoặc trung bình, dù IDEA của cả ba đều có chất liệu hook mạnh. Chỗ duy nhất mạnh là khi IDEA tự viết sẵn cảnh mở có hành động.

### 1.2 IDEA r039 có đủ tiềm năng không?

Có [XÁC NHẬN]. IDEA mục 1 và 3 có đủ: hình ảnh phản bội cụ thể (váy trắng, người đàn ông khác, ngay trong nhà anh xây), câu sỉ nhục (bị đuổi "như một người thợ xây không còn giá trị"), cái bẫy có thể nói bằng một câu đời thường (nhà xây trên đất của cô), và hành động đảo ngược ngay trong cảnh (đóng hồ sơ, rút tài trợ, bước ra). Tên phim tự là một câu hỏi.

### 1.3 Sức hút mất ở đâu (r039)

1. **Intake (00) — giữ đúng, nhưng khóa cả thứ tự.** `00-intake.md` ghi "Tình huống mở đầu (theo thứ tự)" vào mục **Đã khóa**. Thẻ 00 dòng 25 yêu cầu ghi "những gì IDEA ghi rõ (khoảnh khắc bắt buộc…)". Thứ tự kể của IDEA (ép ký → ký ức → hỏi → bước ra) bị đọc như thứ tự cảnh bắt buộc. [GIẢ THUYẾT] Khóa này làm thiết kế không cân nhắc mở bằng chính khoảnh khắc bị đuổi. Ở r039 thứ tự IDEA vẫn dùng được, nên đây không phải nguyên nhân chính.
2. **Thiết kế (01) — nơi sức hút bị pha loãng** [XÁC NHẬN]:
   - K1 được ghi "carries the film's hook", nhưng chuỗi lượt chỉ coi flash là một bước chuyển ("Darius holds the pen; flash (M1.K1)"). Không có chỗ nào quyết định khoảnh khắc phát hiện phản bội phải nặng đến đâu, Darius phản ứng gì, người xem đau vì điều gì.
   - Hồ sơ Darius: "If it's aimed at him, nothing visible" (`characters.md` dòng 23) → flash không được phép có phản ứng của anh (xem N2).
   - Cái bẫy được thiết kế thành văn bản: "Construction Funding & Gift Agreement", điều khoản "Builder waives all reimbursement".
3. **Chia tập (02) — cắt cụm K1 trước khoản trả** [XÁC NHẬN]: Ep1 = K1 lượt 1–4, Ep2 = lượt 5–7. Lý do ghi trong bảng ngân sách: "The first 30 seconds must already show what we hate (the pen and the trap) and what we wait for (will he sign)". Đây đúng là cách đọc chữ của thẻ 02 dòng 18 — một tiêu chí **độ rõ**. End Hook Ep1 là "does he sign this time?", một câu hỏi mà thể loại trùng sinh đã trả lời sẵn cho người xem; còn khoản trả mà IDEA đặt ngay ở mở đầu (đóng hồ sơ, bước ra, tin nhắn "Did he sign?") bị dời sang Ep2 dài 1,0 phút.
4. **Viết (05)** làm đúng bảng tập. Không sửa gì ở Ep1 qua QC và vòng sửa (`diff` nháp/cuối: giống hệt).
5. **QC (03, 07)** chấm mở đầu theo độ rõ (mục 1.5).

### 1.4 Chỉ dẫn nào đẩy AI ưu tiên thiết lập, logic, chia tập hơn sức hút mở đầu

- `workflow/stages/02-episode-plan.md:18` — quy tắc 30 giây **duy nhất** của pipeline: "Tập 1 phải cho người xem biết muốn gì / ghét gì / chờ gì trong khoảng 30 giây đầu." Nó (a) đo hiểu chứ không đo kéo; (b) nằm ở bước chia tập, khi thiết kế đã quyết định mở đầu; (c) không bước sau nào kiểm nó. [XÁC NHẬN]
- `01-design.md`, `03-design-check.md`, `07-script-qc.md`: không có câu nào về mở đầu / 30 giây đầu. [XÁC NHẬN, grep]
- `GENERAL_QC.md:52` (G5): "Không áp giây cố định" — câu đúng ý (tránh công thức), nhưng là câu duy nhất QC nói về thời điểm, và nó khiến người kiểm không ước lượng 30 giây đầu. [XÁC NHẬN]
- Các bộ cam kết và sổ tổn thất (C01–C22, X1–X11, `DNA-USE`, "24 DRILLED PIERS", khung biển xe, "rent's due the first") đòi gieo sớm → Ep1 r039 chứa 3 hạt giống cho tập 2, 7 và 9 trong prime time. r038: một manh mối cho Ep20 nằm trong 30 giây đầu. [XÁC NHẬN có hiện tượng; GIẢ THUYẾT về quan hệ nhân quả]

### 1.5 Pipeline có đánh đồng End Hook với hook mở đầu không

Có [XÁC NHẬN]:
- Thẻ 05 có dòng bắt buộc `> 🎣 End Hook:` cho mỗi tập; không có gì tương ứng cho mở đầu.
- r038 design-check: câu hỏi "tập kéo xem" được trả lời bằng "hook bàn tay chìa ở cuối Ep1" (`qc/design-check.md:172`); script QC: "Hook trọn trong 2 tập" (`qc/script-qc.md:69`).
- r037: "hook" = cung Ep1–5 hoặc Ep6–7 (`qc/design-check.md:43, 272, 312`).
- r039 QC G5: "Mỗi tập mở tiếp mong chờ và kết bằng câu hỏi cụ thể (Ep1 bút vẫn trong tay…)" → đánh giá Ep1 bằng câu kết.

### 1.6 Tình tiết hấp dẫn nhất có bị trì hoãn hoặc làm nhẹ không (r039)

- Phát hiện phản bội trong chính căn nhà mình xây: **làm nhẹ** — 8–10 giây hình, không có khoảnh khắc phát hiện, không phản ứng.
- Cái chết của cha: **trì hoãn** sang Ep3 (~3,5 phút), 4 hình tĩnh + một câu V.O. Thiết kế tự thêm nó (IDEA không có) để làm đồng hồ đếm ngược, nhưng không cho nó trọng lượng ở đầu phim.
- Từ chối và bước ra: **trì hoãn** sang Ep2.
- Lời hứa "hai căn nhà đối diện": căn nhà của cha chỉ xuất hiện ở cuối Ep2.

### 1.7 Vì sao QC không phát hiện

- r039 G1 "mạnh" với căn cứ: "Ngay Ep1 người xem đã biết mình muốn gì (anh không ký) và ghét ai" — đúng nguyên văn tiêu chí rõ của thẻ 02. Không ai hỏi "người xem có muốn xem tiếp ở giây 30 không".
- Bảng cam kết C01–C04 đều `kept` vì mọi chi tiết IDEA có mặt; bảng không có cột thời điểm hay sức nặng.
- Lượt "người xem lần đầu" (S1–S4) đúng ra là chỗ bắt được, nhưng nó được định nghĩa để ghi **hiểu / bối rối** (`GENERAL_QC.md:14`), không ghi **muốn xem tiếp**. Bản đọc độc lập r039 chấm Ep1 "Mạnh" cũng bằng tiêu chí hiểu.

### 1.8 Phương án xử lý gốc (không công thức hook)

1. **Chuyển trách nhiệm lên thiết kế, thay chữ chứ không thêm mục.** Ở thẻ 01 mục 4 (cụm), câu "Đọc bảng cụm như một người xem: ở cụm nào tôi sẽ bỏ xem?" (dòng 93) mở rộng thành câu hỏi về mở đầu: *điều kéo nhất của IDEA là gì; người xem chạm tới nó ở khoảng giây nào của Ep1; nó được diễn với sức nặng cảm xúc thật (phản ứng, cái giá thấy được) hay chỉ được nhắc; Ep1 có trả một phần của nó không, hay chỉ hỏi.* Không đặt giây cố định, không quy định dạng (sốc, sỉ nhục, hồi tưởng…).
2. **Thẻ 02 dòng 18**: thay "cho người xem biết muốn gì / ghét gì / chờ gì" bằng "giữ nguyên điều kéo nhất mà thiết kế đã chọn cho mở đầu; không cắt Ep1 trước khoản trả mà IDEA đặt ở mở đầu chỉ để tạo câu hỏi cuối tập".
3. **Intake**: ghi thứ tự của IDEA ở mục mở đầu là *thứ tự kể của IDEA*, không phải thứ tự cảnh đã khóa, trừ khi IDEA ghi rõ. (Thay chữ trong một dòng của thẻ 00.)
4. **QC (07, bước đọc 0 đã có sẵn)**: lượt người xem lần đầu ghi thêm một dòng cho Ep1: *đến khoảng giây 30 tôi đã thấy/nghe gì, có muốn xem tiếp không, vì sao*. Yếu so với tiềm năng IDEA → phát hiện; điều kéo nhất bị trì hoãn hoặc làm nhẹ → `phải sửa` (`Hụt: G1`). Không thêm bảng.
5. **Bảo vệ khi cắt thời lượng**: thẻ 08 mục 4 thêm "30 giây đầu Ep1" vào danh sách không được cắt (r037 R7 là bằng chứng).

**Phép thử chi phí thấp:** lấy thiết kế đã niêm phong của r038 và r039; chỉ chạy lại thiết kế K1 + chia Ep1–2 + viết Ep1–2 bằng chữ mới (ước ~$3–6 mỗi phim, chưa đo). Ba người đọc mù (agent mới, không biết bản nào là mới) nhận Ep1 cũ và mới đã ẩn tên, ghi điều họ thấy ở giây 30 và chọn bản muốn xem tiếp. Đạt khi ≥2/3 chọn bản mới ở cả hai phim **và** lượt người xem lần đầu không báo thêm chỗ khó hiểu (giữ S1–S4).

---

## 2. Chiều sâu khai thác IDEA (r039)

| Vấn đề owner nêu | Quan sát | Nguyên nhân thuộc | Mức |
|---|---|---|---|
| Bi kịch kiếp trước chưa đủ nặng | Ep1 flash 8–10 s, Darius không phản ứng; Ep3 flash cái chết của cha 4 hình + "He died eleven days later." Cả phim không có cảnh nào Darius để lộ nỗi đau kiếp trước | Thiết kế (flash là "bước chuyển"; hồ sơ "nothing visible") → chia tập (ngân sách 2,8 phút cho K1 gồm 7 lượt + gieo 3 khoản) | N2, N4 |
| Hai căn nhà đối diện chưa khai thác tối đa | Có 24 lần "across the street" nhưng chủ yếu là cảnh chèn một dòng (thẻ đỏ, khung dựng đêm, vỏ mục). Không có cảnh nào Nicole buộc phải nhìn nhà cha lớn lên, hay hai bên đối mặt qua đường ở thời điểm tương phản; nhà cha chỉ được nhìn thấy hoàn chỉnh ở Ep17 | Thiết kế: §1 dùng "hai căn nhà" làm bằng chứng nhân quả (cọc/không cọc, thẻ đỏ) hơn là làm đối đầu nhìn thấy | [RIÊNG r039]; [GIẢ THUYẾT] cùng gốc N3 |
| Giữa phim nặng thủ tục | Đếm thuật ngữ thủ tục/giấy tờ mỗi tập: r039 `8 1 3 2 5 3 8 7 6 5 10 9 21 7 5 3 8 4`; r036–r038 phần lớn 0–5. Ep11–13: TRO, phong tỏa tài khoản, bản khai, phiên tòa, séc, luật sư đối chất | IDEA có lõi tài sản (đất đứng tên vợ), nhưng phần giữa IDEA là sức ép con người (gây rối công trường, bôi nhọ trước thợ, kéo khách hàng, dọa ly hôn). TRO, bản khai, lien, đơn ủy thác xây dựng, truy tố là lựa chọn thiết kế | N3 |
| Quả báo phản diện chưa tương xứng | Ep17–18: bản án ly hôn, thông báo phát mãi, tin bắt Brandon đều là chữ ON SCREEN; Brandon không gặp lại Darius; Gloria đọc thông báo "barely"; Nicole "has nothing to say"; Darius "almost smiles" | Thiết kế chọn trả bằng văn bản; Map cấm hả hê ("triumph aimed at Nicole", "gloating"); QC chấm "trả" | N2, N4 |
| Đối đầu chưa đạt cường độ tối ưu | Mọi đối đầu kết thúc bằng một câu ngắn + một vật: "Already did.", "Seventy-two. I counted.", "Read the ticket.", "Count the pier caps." Cả 18 tập không có ai la, khóc, vỡ òa trừ Nicole khóc qua điện thoại (Ep16) và "her voice cracks" (Ep18). design-check đã thấy (O15 "bốn đòn ép bị chặn bằng bốn vật… lặp ở K5, K6, K7") nhưng ghi `lựa chọn sáng tạo` | Hồ sơ nhân vật (N2) + kiểu thắng giấy tờ (N3) | N2, N3 |

Đường lan truyền chung: **thiết kế** chọn cơ chế giấy tờ và tính cách phẳng → **chia tập** cấp ngân sách theo số lượt chứ không theo sức nặng → **viết** đúng thiết kế → **Map** khóa biên độ → **QC** chấm có mặt / đúng logic → **sửa** chỉ xử lý mục `phải sửa` (toàn logic) → bản cuối giữ nguyên các điểm yếu sáng tác.

Công đoạn cắt gọn không phải thủ phạm chính ở r039 (O19 chỉ cắt mô tả); ở r037 nó là thủ phạm của hook.

---

## 3. Làm mềm cảm xúc và diễn xuất (N2)

### 3.1 Bằng chứng [XÁC NHẬN, 4/4 phim]

Hồ sơ nhân vật chính:
- r039 Darius: "brief, flat, never explains himself… Answers her pressure with a fact or an action"; "Under pressure: goes quiet, then acts"; "if it's aimed at him, nothing visible"; "No speeches"; "Never argues the same point twice".
- r038: "Gets quieter and more exact… Under insult answers with one fact, not an explanation."
- r037: "Polite, brief… states facts, once"; "Under pressure. Goes quiet".
- r036: "doesn't answer insults; looks at each face; one sentence when it counts."

Performance Map r039: 45 dòng `Don't play`, khoảng 20 dòng cấm cảm xúc lớn của phe chính, gồm cả ở điểm trả: "anger or accusation", "crushed or tearful", "rage or a speech", "moved", "softened or teary", "smug", "knowing or vindicated", "tender — no embrace, no speech", "triumph or a parting look", "tears or longing", "gloating at Brandon on the curb", "relief at the finished roof", "cold satisfaction", "triumph aimed at Nicole", "tearful thanks", "gloating — the name is a fact". Riêng từng dòng đều có lý; cộng lại, phim không còn chỗ nào nhân vật chính được bùng.

### 3.2 Mâu thuẫn trực tiếp với DNA (DNA không sai, pipeline đọc lệch)

- TRUNG_SINH `C3` mục 6, lỗi làm nhạt cơ chế: "biến mọi phản ứng thành lạnh lùng" (`TRUNG_SINH_DNA_V1.4.md:182`).
- TRUNG_SINH `VI.1`: "Nhân vật có thể lạnh lùng, hài hước, nóng nảy, đau khổ, sợ hãi…" (dòng 373); `VI.3`: "Không bắt buộc câu ngắn, lạnh lùng hay mang số liệu pháp lý… Không tự rút gọn một cuộc đối đầu… thành một câu từ chối" (dòng 379–381).
- BATCONG_QUABAO phần sửa V1, mục 4: lỗi "Triệt tiêu cảm xúc của nhân vật chính ('Không bao giờ than khóc, luôn đứng thẳng lạnh lùng')… như một bức tượng vô cảm" (dòng 18).
- QC r039 bác bỏ lệch cường độ bằng "Sự tiết chế của Darius đúng `DNA-07.2` ('Bình thản, công chính')" (`qc/script-qc.md:310`). Nhưng `DNA-07.2` (dòng 456) nói về **thái độ trừng phạt**: "không ra tay tàn bạo kiểu tiểu nhân mà để cho quy luật nhân quả… tự thực thi". Nó không cấm nhân vật chính có cảm xúc, và không phủ định "sự hả hê, sảng khoái tột bậc" mà chính module DNA-06 hứa cho khán giả (dòng 434).

### 3.3 Chỉ dẫn trong workflow góp phần [XÁC NHẬN có chữ; GIẢ THUYẾT về mức ảnh hưởng]

Workflow **cấm** làm mềm (`GENERAL_QC.md` §5, `PERFORMANCE_MAP.md` §1 "Cường độ theo cả hai chiều", adapter BCQB A.5). Nhưng nhiều câu "rào" lại vô tình bình thường hóa mẫu ít lời:
- `01-design.md:37`: "Giọng ít lời là cách nói, không phải mức chống trả."
- `GENERAL_QC.md:45` (G2): "Nhân vật trung tâm có thể nhẫn nhịn hay ít lời…"; G3 (dòng 47): "Lời đáp ngắn hay sự im lặng… Ít lời không có nghĩa là ít chống trả."
- `05-write.md:12`: "lời đáp ngắn hay một hành động vẫn phải tạo tác dụng"; dòng 15: "câu ngắn".
- `PERFORMANCE_MAP.md:11` và `:48`: cả hai ví dụ mẫu đều là `Don't play` chặn cảm xúc ("defensive — she has already won", "suspicion or a trap"). Mô hình học theo ví dụ: không ví dụ nào cho thấy `Don't play` dùng để chặn sự **kìm nén** sai chỗ.
- S1–S4 (thẻ 05: bỏ câu chỉ lặp điều người xem đã nhận; không nói trước) là đúng, nhưng chính báo cáo S1–S4 ghi "cường độ cảm xúc… bản sạch Ep18–21 vẫn kém nhẹ so với bản nháp cũ dài hơn" (`IMPLEMENTATION_FIRST_VIEW_CLARITY_20261208.md` §7.2). [GIẢ THUYẾT] Một câu "thừa thông tin" vẫn có thể là câu mang sức nặng cảm xúc; luật cắt hiện chỉ có vế thông tin.

### 3.4 Phương án gốc

1. `01-design.md:37`: thay câu "Giọng ít lời…" bằng yêu cầu ghi **biên độ**: hồ sơ nhân vật chính ghi rõ nhân vật bùng ra ở đâu (giận, khóc, cười, nói dài) và vì sao ở đó — mặt nạ (trường đã có) phải ghi chỗ nó nứt trên màn hình. Không đặt số lần.
2. `PERFORMANCE_MAP.md`: thay một trong hai ví dụ bằng một ví dụ `Don't play` chặn sự lạnh sai chỗ (ví dụ "Don't play: stoic — this is the one moment he lets them see what it cost"). Thêm một câu: `Don't play` không được dùng để cấm cảm xúc của phe chính ở khoản trả mà DNA hứa thỏa mãn; phong thái "bình thản" của một DNA nói về cách trừng phạt, không phải mức cảm xúc.
3. `GENERAL_QC.md` §1c "Lệch cường độ": chấm trên **cả phim**, không từng dòng — đọc liền các `Don't play` của nhân vật chính và hỏi: phim có còn khoảnh khắc nào người xem thấy nhân vật chính bùng không. Thay chữ trong điểm đã có, không thêm bảng.
4. Thẻ 05 dòng 13: thêm vế "câu mang sức nặng cảm xúc của khoảnh khắc không phải câu thừa" (đã có cụm "sức nặng cảm xúc" ở cuối câu; chỉ cần đặt nó thành ngoại lệ cho luật bỏ câu lặp).

**Phép thử chi phí thấp:** giữ nguyên thiết kế r039, chỉ viết lại hồ sơ Darius theo (1), viết lại Ep1, Ep13, Ep17 + Map. So mù với bản cũ: người đọc chọn bản nào cảm xúc hơn **và** bản nào nhân vật đáng tin hơn (để bắt quá đà). Đạt khi bản mới hơn ở câu 1 mà không thua ở câu 2.

---

## 4. Năng lực QC (N5, cùng phần QC của N1–N4)

| Owner hỏi | Trả lời | Bằng chứng |
|---|---|---|
| Chấm sự hiện diện thay vì hiệu quả? | Có, dù chuẩn ghi ngược lại ("Chấm tác dụng, không chấm sự có mặt", `GENERAL_QC.md:35`) | Sổ tổn thất r039 ghi `trả` cho "Nicole mất chồng, nguồn tiền, giấc mơ" bằng các chữ ON SCREEN; "Hình ảnh của khoản trả" liệt kê "thẻ đỏ, xe bị kéo, khung sụp, thông báo bán, tin khởi tố" như bằng chứng đạt. Chuẩn §0 3b ghi rõ "chỉ hiện chữ trên màn hình… là `một phần`" nhưng không được áp |
| Chấm đủ cấu trúc thay vì sức hút? | Có | G1 "mạnh" vì Ep1 rõ muốn/ghét; G5 "mạnh" vì mỗi tập có câu kết; r036–r038 G1 cũng "mạnh" (điểm lớp 2: r036 82, r037 85, r038 82, r039 80) |
| Chấp nhận phần thưởng bị kể tắt? | Có | Mục trên; quả báo Brandon = tin tức ON SCREEN |
| Bỏ sót vì ngữ cảnh lớn / chú ý phân tán? | [GIẢ THUYẾT mạnh] Có | Báo cáo r039: design-check 69,6 KB, script-qc 93,5 KB, 14 mục, hàng chục bảng (người xem lần đầu, bản đồ lời hứa, sổ, khoảnh khắc, G1–G8, cú đảo chiều, lớp 2 hai DNA, điểm, cam kết, Map, thời lượng, Keep, phát hiện, Gate). Người kiểm đọc 9 file chuẩn toàn văn trước khi đọc kịch bản |
| Ưu tiên lỗi kỹ thuật nhỏ hơn chất lượng sáng tác? | Có | Bốn vấn đề lớn nhất trong "Trải nghiệm người xem" r039: luật Texas (O11), Harold–Wade không cắn xé (R2), ngày 9/6 vs 13/6 (R1), 30,1 vs 30 phút (O19). Không mục nào về hook, độ nặng bi kịch, mật độ thủ tục, độ phẳng |

Cơ chế gốc [XÁC NHẬN]: những gì máy kiểm được thì có cổng (`gate.py` kiểm `nguồn:`, runtime, perfmap lint, mechanics lint, lint-use, carry). Một phát hiện logic có trích dẫn được thì dễ thành `phải sửa`; một nhận định "tập này không kéo" không có chỗ trích nên thành "mạnh / được". Các lần sửa chuẩn trước (r021, r023, A–F, S1–S4) đều **thêm** phép kiểm logic/liên tục/dễ hiểu, nên tỷ trọng chú ý dịch dần về phía đó.

Thêm một điểm: QC biết nguy cơ nhưng phân loại nhẹ. design-check r039 đã ghi O11 (thắng thua dựa vào khái niệm pháp lý) và O15 (phản công bằng giấy lặp ở K5–K7), nhưng O11 thành "kiểm ở bước sau" với phép kiểm **dễ hiểu** ("một câu đời thường nói ra nguyên nhân"), O15 thành `lựa chọn sáng tạo`. Vòng sửa O11 ở script lại **thêm** giải thích nhân quả. Tức là phép kiểm đã biến một vấn đề sức hút thành một vấn đề độ rõ.

### Phương án gốc (bớt, không thêm)

1. **Đảo thứ tự và trọng tâm báo cáo**: mục đầu `## Trải nghiệm người xem` phải xét trước hết 4 câu sức hút (30 giây đầu Ep1; ba khoảnh khắc cảm xúc lớn nhất IDEA hứa có tới ở quy mô đã hứa không; quãng giữa có chỗ nào chỉ còn thủ tục; khoản trả lớn được diễn hay được báo) rồi mới tới logic. Một mục trong top này mà `phải sửa` thì cổng đóng như mọi mục khác.
2. **Gộp bảng**: sổ tổn thất, bảng cam kết và bảng lớp 2 hiện trùng nhau nhiều dòng (C01–C22 lặp lại lời hứa đã có trong sổ). Đề xuất giữ một bảng "khoản trả lời hứa" với cột *trên màn hình thế nào* và *mức* (`trả` chỉ khi được diễn), bỏ bảng còn lại. Ước giảm 20–30% độ dài báo cáo.
3. **Phép người xem hoài nghi (G4)** giới hạn ở kết quả quyết định mà người xem **thật sự** sẽ hỏi; G8 đã có câu "chấp nhận… giản lược thủ tục" — đặt nó thành luật ưu tiên khi hai yêu cầu va nhau (nhân quả đủ để tin, không đủ để biện hộ trước tòa).

**Phép thử chi phí thấp:** chạy `tools/qc_only.py` (đã có) bằng chuẩn đã sửa trên bản cuối r039 và r038 (~$3–5 mỗi lần, ước). Đạt khi top "Trải nghiệm người xem" nêu được ít nhất 3 trong các vấn đề owner đã thấy (hook, bi kịch nhẹ, thủ tục giữa phim, quả báo kể tắt, đối đầu phẳng) mà không phải gợi ý; đồng thời vẫn bắt lại các lỗi logic thật đã biết (O11/R1 của r039).

---

## 5. N3 và N4 — chi tiết phương án

### N3 — Giấy tờ thắng thay người

- Bằng chứng thêm: thiết kế r039 §2b "Memory is never evidence. Every win uses something that exists now (tickets, plans, a check, county records)". Luật DNA đúng ("Nhớ một tội ác ở kiếp trước không tự tạo thành chứng cứ", TRUNG_SINH `C2`), nhưng thiết kế chọn **giấy tờ** làm lời giải cho mọi cụm (K4 đơn ly hôn đã nộp + sao kê 72 lần chuyển tiền; K5 phiếu giao bê tông + thư rút tên; K6 tờ séc; K7 lien + hồ sơ quận).
- Luật đã có nhưng không bắt: `01-design.md` mục 7 "Hai cụm không dùng cùng cách trả và cùng người phán" — vì người phán đổi (hội đồng, thẩm phán, nhân tình), bốn cú "đưa giấy → thắng" được coi là bốn kiểu.
- DNA cảnh báo: TRUNG_SINH `VII` "Không biến mọi cuộc đối đầu thành tranh chấp pháp lý"; BCQB mục sửa V1 số 3 và 5 (bắt buộc vật chứng là văn bản; đồng nhất phương Tây với pháp lý hóa là lỗi).
- Phương án: một câu trong mục 7 thẻ 01: "Vật chứng giấy/dữ liệu là **một** cách trả, dù người phán khác nhau; dùng lại phải có lý do và đổi điều kiện." Và design-check áp đúng câu đó (O15 r039 sẽ không còn là `lựa chọn sáng tạo`).
- Phép thử: chạy lại riêng bước 1 cho K4–K7 của r039 (thiết kế, không viết tập) + design-check mới; so tỷ lệ cú lật bằng giấy và đọc mù đoạn chuỗi lượt. Ước $4–8.

### N4 — Kể tắt khoản trả lớn

- Bằng chứng: kế hoạch r039 ghi "Headroom is now only about 0.1 minute: the writing step must not grow any episode past its row" — 9 cụm, 18 tập, 22 cam kết, 11 lần khai thác, gieo nhiều chi tiết trong 30 phút. Mỗi khoản lớn nhận một lát mỏng: K1 2,8 phút cho 7 lượt + 3 hạt giống.
- `02-episode-plan.md:12` đã có "bỏ hoặc gộp cụm yếu nhất… Không giữ đủ cụm bằng cách cho mỗi cụm một lượt", nhưng không có chỗ nào bảo đảm **sức nặng** của khoảnh khắc đỉnh (chỉ bảo đảm **đủ lượt**). Cụm 9 trong 30 phút không vi phạm luật nào.
- Phương án: cột "lý do" của bảng ngân sách (đã có) phải gọi tên khoảnh khắc đỉnh của cụm và nó cần bao nhiêu chỗ để **được diễn** (phản ứng, cái giá, người chứng kiến). Thiếu chỗ cho các khoảnh khắc đỉnh thì gộp/bỏ cụm trước khi cắt đỉnh. Một câu trong thẻ 02, không thêm bảng.
- Phép thử: chạy lại bước 2 trên thiết kế r039 với câu mới; xem số cụm và phút cấp cho K1, K8, K9 có tăng không mà không bỏ cam kết IDEA. Rất rẻ (~$1–2).

---

## 6. Phạm vi ảnh hưởng tới các DNA khác

- N1, N2, N5: nằm ở thẻ chung và `GENERAL_QC.md` → mọi DNA (đã thấy ở r036 BCQB, r037 SINH_TON/HE_THONG, r038 BCQB+HE_THONG+DI_NANG+TRUNG_SINH, r039 TRUNG_SINH+BCQB).
- N3: mạnh nhất ở BCQB và TRUNG_SINH (phản diện gia đình/tài sản); có ở r037 (Ep7–8: 9 và 5 thuật ngữ). Ít ở DI_NANG, XUYEN_KHONG nếu cơ chế thắng là năng lực.
- N4: mọi DNA; nặng hơn khi có `mechanics.md` (thêm X#, M#.K# phải có chỗ trong bảng tập).

## 7. Bảo toàn S1–S4

Không đề xuất nào bỏ luật người xem lần đầu, luật "có kênh chưa phải đã tới", luật không nói trước. Các phép thử ở trên đều có điều kiện đạt "không thêm chỗ khó hiểu". Điểm cần theo dõi: luật bỏ câu lặp (S1–S4) cần ngoại lệ cho câu mang sức nặng cảm xúc (mục 3.4 điểm 4).

## 8. Những gì chưa kiểm

- Chưa đo 30 giây trên video; mọi mốc giây là ước lượng từ số từ và nhịp hành động.
- Chưa có phản hồi khán giả thật; nhận định "kéo/không kéo" là nhận định biên tập.
- r036–r038 do một agent đọc; tôi chỉ đối chiếu lại các trích dẫn then chốt, không đọc lại toàn phim.
- Chưa chạy bất kỳ phép thử nào ở trên.

## 9. Thứ tự đề xuất thử nghiệm

1. N1 (hook): thử trên r038 + r039 Ep1–2 — rẻ, tác động lớn nhất với người xem lướt.
2. N2 (biên độ): thử trên r039 Ep1, 13, 17.
3. N5 (QC): chạy `qc_only.py` với chuẩn đã sửa trên r039, r038.
4. N3, N4: thử ở bước thiết kế/chia tập của r039.
5. Chỉ khi cả 4 đạt: chạy một phim mới toàn phần.
