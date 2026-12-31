# Audit chỉ đạo giọng nói: Acting V2 so với prompt sửa tay (15/12/2026)

Phạm vi: chỉ audit. Không sửa pipeline, không đóng gói V6, không commit.

**Nguồn:**
- Prompt sửa tay: `W:docs/p0_hand_prompts/EP01-S2-{A,B}_v2.txt`.
- Prompt gốc: `..._orig.txt`.
- Prompt V2 đã render: `S:films/the-house-i-gave-you-p2/PILOT-RENDER/`.
- Dữ liệu giọng của từng câu: `S:.../segments/*/shots.json`.
- Mã: `S:src/performance.mjs`, `S:src/perfcheck.mjs`.
- DNA: `S:.../references/performance.json`.
- Hồ sơ Writer: `W:runs/r044-house-gave-you/characters.md`.
- Bản chấm mù trên giấy: scratchpad `three/REVIEW.md`.

Ký hiệu: W là repo Writer, S là repo Seedance.

**Kết luận của Owner (trên video):** giọng của V2 không hay bằng prompt sửa tay, dù QC trên giấy chấm V2 cao hơn.

Hai giới hạn của audit này:
- Prompt sửa tay chỉ có cho EP01-S2-A và EP01-S2-B. Vì vậy cặp so trực tiếp là **EP01-S2-B**.
- Clip EP02-S1-C+EP02-S2-A không có câu thoại, nên không thuộc phạm vi audit giọng nói.

---

## 1. Cùng một câu, ba cách chỉ đạo

Câu thoại: Loretta, EP01-S2-B, shot 7. *"Or don't. And every person here will know you're the woman who wouldn't let my son be happy."*

| Bản | Chỉ dẫn giọng (nguyên văn) | Số từ |
|---|---|---|
| Gốc | sweet; slow, low, voice held, pause before "And", stress "every", stress "son", ends colder, guarded | 16 |
| **V2** | shaming her publicly; slow, pause before "And", stress "every person", stress "my son", then on "And every person here": sweet and carrying, played to the whole doorway, ends colder | 29 |
| **Sửa tay** | a sharp, sarcastic "Or don't", a brief beat, then louder and more animated as she addresses the room; stress "every person here" with public indignation, lean into "you're the woman" as an accusation, and finish "my son be happy" with wounded-mother emphasis turning into a cold, victorious downward cadence | 49 |

Bản sửa tay đi **dọc theo câu, đúng thứ tự thời gian**. Mỗi cụm có một hành động diễn (sarcastic, indignation, accusation, wounded, victorious) và một thay đổi nghe được (sharp, a beat, louder, downward). Năng lượng tăng dần qua cả câu.

Bản V2 khác ở năm điểm:
- Đặt một nhịp chung "slow" cho cả câu.
- Nêu các chữ nhấn trước khúc rẽ, dù khúc rẽ nằm ở đầu câu.
- Nhấn chữ mà không nói nhấn để làm gì.
- Không cho "Or don't" một sắc thái nào.
- Đưa "sweet" quay lại qua khúc rẽ.

---

## 2. Trả lời sáu câu hỏi

### 2.1 Ràng buộc và thông số có triệt tiêu sự linh hoạt không? **Có. Đây là nguyên nhân cơ chế chính.**

**a. Giọng là một bộ thông số cho cả câu.**
- Bộ thông số: `pace`, `volume`, `control`, `breath`, `ending`, `pitch`, cộng tối đa 2 chữ nhấn và 1 khúc rẽ (`S:src/performance.mjs:36-46`, `:443-458`).
- Một câu dài làm 4–5 việc chỉ được một nhịp và một âm lượng.
- Bản sửa tay đổi nhịp, lực và cao độ theo từng cụm.

**b. Trần độ dài.**
- SA6 giới hạn khoảng 14 từ in ra, cộng một khúc rẽ tối đa 10 từ (`:458`, `:450`).
- Câu then chốt của bản sửa tay dùng 49 từ. Pipeline không thể viết ra chỉ dẫn đó dù Director muốn.

**c. Thứ tự in là thứ tự trường dữ liệu, không phải thứ tự của câu.**
- `voiceWords` in lần lượt: pitch → pace → volume → control → breath → pause → stress → turn → ending (`:495-511`).
- Model đọc "slow" đầu tiên như giọng chung của cả câu. Khúc rẽ đến sau, khi giọng đã được định.

**d. Mốc so sánh không nhất quán.** Đây là lỗi gây ra "slow, low" (xem 2.2).
- `pitch` so với giọng riêng của người nói, nên "usual" không in.
- `pace` và `volume` lại so với mốc trung tính của pipeline (`DEFAULT_V`: measured/normal, `:494`).
- Hệ quả: một người mà giọng riêng đã chậm và nhỏ sẽ bị in "slow, low" ở **mọi** câu, như thể đó là chỉ đạo riêng của câu ấy.

**e. Lint phạt cách diễn mà bản sửa tay dùng.**
- `VOICE_PERFORMANCE_MISMATCH` báo lỗi khi người có `mask: hides` lại `volume: raised` (`S:src/perfcheck.mjs:571`).
- Lint này cũng báo lỗi khi mặt có chữ "soft" mà giọng to (`:559-569`).
- Nhưng "cười mà giọng đanh to trước đám đông" chính là cách bản sửa tay làm Loretta thắng trên video. Lint coi một kiểu mặt nạ hợp lệ là mâu thuẫn.

### 2.2 "slow, low" lặp lại có xung đột với pitch, turn và stress không? **Có, và nguồn gốc đã truy được.**

**Dữ liệu.** Loretta có 6 câu trong EP01-S1-A … EP01-S2-B:
- `pace: slow` ở 6/6 câu.
- `volume: low` ở 5/6 câu.
- `control: steady/held` ở 6/6 câu.

Trong khi đó, `emotion` của các câu này đổi đúng: condescending favor → sugary contempt → cutting → dismissive → mock-generous → honeyed threat → shaming her publicly.

**Chuỗi gây lỗi:**
1. Writer viết: *"Voice. Southern sweetness with a blade … never raises her voice — until C8."* Câu này là **giới hạn** (không quát), không phải mô tả giọng nền.
2. Performance DNA dịch thành `pace: "slow and unhurried"`, `volume: "soft; she lets the room be loud for her"`.
   - Basis vẫn ghi `VERIFIED` và trích đúng câu trên, dù trong câu không có chữ "slow" hay "soft".
   - Tức là một suy diễn được dán nhãn đã kiểm chứng.
3. Director chép giọng nền của DNA vào từng câu. Vì 2.1d, chúng được in ra mỗi câu.
4. DNA ladder còn có chuỗi giọng `contempt 2: "sweet and carrying, an appeal to the room"`.
   - Chuỗi này xuất hiện **nguyên văn** trong khúc rẽ của câu shot 7.
   - Brief có dặn "DNA là tham chiếu, không phải danh sách để dùng hết", nhưng không ngăn được việc chép.

**Xung đột trong cùng một câu:**
- "slow" đặt trước "played to the whole doorway": nhịp chậm kéo ngược năng lượng nói với cả phòng.
- "stress" sau "slow, low": chữ nhấn trên nền nhỏ và đều chỉ thành một gợn nhẹ.
- `turn` (một lần) không đủ sức kéo cả câu khỏi giọng nền đã đặt ở đầu.

Bản sửa tay A làm ngược lại và nói thẳng ở đầu clip: *"not a uniformly slow or soft delivery"*.

### 2.3 Chỉ đạo bằng thông số và bằng ngôn ngữ tự nhiên khác nhau thế nào?

| Mặt | Thông số (V2) | Ngôn ngữ tự nhiên (sửa tay) |
|---|---|---|
| Đơn vị | cả câu | từng cụm, theo thời gian |
| Nội dung | bề mặt âm thanh (chậm, nhỏ, nhấn chữ X) | **hành động diễn + lý do** (nhấn "every person here" *với sự phẫn nộ trước công chúng*, "you're the woman" *như lời buộc tội*) |
| Chữ nhấn | trần: `stress "my son"` | có màu: "wounded-mother emphasis turning into a cold, victorious downward cadence" |
| Thay đổi | tối đa 1 khúc rẽ | 3–5 bước, mỗi bước có cò kích hoạt |
| Năng lượng | đặt sẵn từ hồ sơ | đi theo tình huống: nói với cả phòng thì to và sống hơn |
| Niềm vui của kẻ ác | không in gì (U2 đã bỏ "guarded") | "relish the insult", "smug and bright" |

**Điểm mấu chốt:** thông số nói cho model biết **câu nghe ra sao**. Ngôn ngữ tự nhiên nói cho model biết **người nói đang làm gì với người nghe**, và để model tự suy ra giọng. Video của Owner cho thấy model diễn tốt hơn với cách thứ hai.

Mục `emotion` của V2 (thái độ 1–3 từ) đi đúng hướng, nhưng là một nhãn cho cả câu. Phần thông số in sau nó lại kéo câu về bề mặt.

### 2.4 QC có thiên kiến ưu tiên tuân thủ hồ sơ hơn hiệu quả cảm xúc không? **Có. Bằng chứng nằm trong chính bản chấm của em.**

Bản chấm mù trên giấy (`three/REVIEW.md`, người kiểm độc lập) xếp V2 trên bản sửa tay ở EP01-S2-B. Lý do nó đưa ra:

- *"'Louder' contradicts 'never raises her voice'"*; *"The irritation and impatience break her poise"*. → Chấm theo hồ sơ.
- *"five delivery turns in one 17-word line … The model will likely drop most of them"*. → Đoán năng lực model trên giấy. Video đã bác bỏ dự đoán này.
- *"Q turns Loretta into an open, loud villain against her character"* (đây là bản sửa tay A). → Đánh đồng "to hơn" với "cường điệu".
- Người kiểm **có thấy** rủi ro: *"'slow, low' on every line … will push the model toward a monotone"*. Nhưng nó vẫn xếp V2 đứng đầu, vì trong khung chấm, tuân thủ hồ sơ nặng hơn rủi ro đơn điệu.

Thiên kiến này có ở bốn lớp:

| Lớp | Thiên kiến | Đã xử lý chưa |
|---|---|---|
| Khung chấm giấy do em đặt | Tiêu chí đầu tiên là "đúng nhân vật". Người kiểm đọc `characters.md` và lấy "never raises her voice" làm thước đo giọng | Chưa. Đây là lỗi quy trình của em: em đã báo kết quả giấy "v2 > hand > orig" như bằng chứng chất lượng (trái GEPA 11) |
| Lint (`perfcheck`) | Phạt giọng to khi nhân vật giấu cảm xúc (2.1e) | Chưa |
| DNA | Giới hạn "không quát" bị chuyển thành giọng nền "chậm, nhỏ" | Chưa |
| Phiếu QC video | A4 và câu nguyên tắc "to hơn không tự nó là cường điệu" | Đã thêm ở vòng 3, nhưng mới là phiếu cho người xem video, chưa sửa ba lớp trên |

### 2.5 Chỉ đạo nào của bản sửa tay pipeline chưa tái tạo được?

| # | Chỉ đạo trong bản sửa tay | V2 hiện có | Mức tái tạo |
|---|---|---|---|
| H1 | Chỉ đạo dọc theo câu, từng cụm, đúng thứ tự | 1 khúc rẽ, in sau các chữ nhấn | Không |
| H2 | Mỗi chữ nhấn có ý định ("as an accusation", "with public indignation") | Chữ nhấn trần | Không |
| H3 | 3–5 bước đổi chiến thuật trong một câu, có cò | Tối đa 1 | Không |
| H4 | Nhịp theo chức năng ("rattles off", "quicker", "brisk", "a brief beat") | Một `pace` chung, thường là "slow" | Không |
| H5 | Năng lượng tăng khi nói với cả phòng ("louder and more animated as she addresses the room") | "carrying" nhưng kèm "slow" và "sweet" | Một phần, bị triệt tiêu |
| H6 | Kẻ ác **thích thú** ("relish the insult", "smug and bright") | Không in subtext | Không |
| H7 | Câu chống đơn điệu ở đầu clip ("not a uniformly slow or soft delivery", "sharp conversational rhythm") | Ngược lại: "each person plays at their own intensity, **as written**" | Ngược chiều |
| H8 | Giọng nối qua cắt shot ("continues the same taunt off screen without resetting her voice") | Một câu chung ở đầu clip | Một phần |
| H9 | Mang tâm trạng từ clip trước ("Continue Loretta's commanding mood") | In hành động cuối của clip trước | Một phần |
| H10 | Đường chiến thuật gắn cò ("Vivian's refusal triggers irritation, a deliberate switch to public victim-playing, then open moral intimidation") | Chuỗi trạng thái không cò ("manipulative → turning the room → sure of the win") | Một phần: thiếu cò và thiếu động từ chiến thuật |
| H11 | Phản ứng của người hùa nghe được (Bree cười khẩy; khách scoff, snicker) | Chỉ "a low murmur" và gật đầu | Một phần. Người kiểm giấy cho rằng bản sửa tay đổi nghĩa "murmur of agreement"; Owner quyết theo video |
| H12 | Phản ứng trước câu thoại làm cò cho giọng ("tightens her jaw at the untaken pen", "irritated look, then a sudden theatrical smile") | Shot 3 không có; shot 6 "turns sweetly" | Một phần |

H1–H7 là phần giọng nói thuần. H8–H12 là bối cảnh diễn giúp giọng có lý do để đổi.

### 2.6 Hệ thống còn thiếu kiến thức diễn xuất gì?

Phần này là **giả thuyết**, chưa có bằng chứng tách riêng:

- **K-V1. Hành động diễn (actioning) theo cụm.** Thiếu cách nghĩ "câu này *làm gì* với người nghe": buộc tội, lôi kéo, hạ nhục, ban ơn. Schema chỉ có một nhãn thái độ cho cả câu.
- **K-V2. Chữ nhấn có ý định.** Chưa có kiến thức về operative word: nhấn để đối lập, để buộc tội hay để tự hào. Nhấn trần cho kết quả nhấn đều.
- **K-V3. Kiềm chế không đồng nghĩa nhỏ và chậm.** Một người "không bao giờ quát" vẫn có biên độ: giọng mỉa có lên xuống, phụ âm sắc, nhịp nhanh khi kể lể, và vang lên khi nói với cả phòng mà không thành quát. DNA hiện đánh đồng hai việc này.
- **K-V4. Ngữ điệu của khinh miệt, mỉa mai và đắc thắng** cho model âm thanh: lilt, kéo dài nguyên âm, hạ giọng ở cuối câu như đóng cửa.
- **K-V5. Phong cách thể loại.** Bản sửa tay đặt hẳn phong cách ("expressive Chinese-style micro-drama acting in a photorealistic Western live-action setting"). Pipeline chỉ có "Expressive micro-drama acting". Không DNA nào mô tả giọng (đã ghi ở audit trước).
- **K-V6. Model đọc chỉ dẫn giọng thế nào.** Chưa biết Seedance 2.5:
  - ưu tiên tính từ đầu tiên đến đâu;
  - có theo chữ nhấn trần không;
  - có hiểu chuỗi nhiều bước trong một câu không.

  Cần render bóc tách nhỏ mới biết. Đây là nghiên cứu, không phải đoán.

---

## 3. Phân loại: sửa cơ chế hay nghiên cứu kiến thức

### A. Sửa cơ chế (đã có bằng chứng; chưa làm, chờ Owner duyệt)

| Mã | Sửa gì | Lớp | Nguyên tắc |
|---|---|---|---|
| **V-M1** | **Thay** bộ thông số in ra bằng một chỉ dẫn ngôn ngữ tự nhiên dọc theo câu: các cụm theo thứ tự, mỗi cụm có hành động diễn và thay đổi nghe được. Validator giữ những gì cần cho độ chính xác: chữ trích phải có trong câu, không thêm lời, không tên cảm xúc trần. Enum, nếu giữ, chỉ là dữ liệu cho QC, không in | Seedance: schema `voice`, `voiceWords`, brief shot | GEPA 5: thay, không thêm |
| **V-M2** | Giọng nền của người nói không in theo từng câu. Pace và volume so với giọng riêng của họ (như pitch hiện nay); chỉ in phần khác đi | Seedance: `voiceWords`, `DEFAULT_V` | Sửa đúng nguyên nhân gốc của "slow, low" |
| **V-M3** | Brief DNA: một giới hạn ("never raises her voice") ghi ở `forbidden` hoặc ladder, không biến thành giọng nền. Basis `VERIFIED` phải trích đúng điều nó khẳng định | Seedance: `performanceBrief`, kiểm basis | Sửa ở công đoạn sớm nhất |
| **V-M4** | Bỏ hoặc nới hai luật `VOICE_PERFORMANCE_MISMATCH`: mask + giọng to, và chữ "soft" trên mặt + giọng to. Cười mà nói to là một kiểu mặt nạ, không phải mâu thuẫn | Seedance: `perfcheck.mjs:559-571` | Đúng lời Owner: không đánh đồng to hơn với cường điệu |
| **V-M5** | Câu Performance đầu clip: bỏ "each person plays at their own intensity, as written"; ghi đường chiến thuật có cò và "voice changes with each tactic, conversational timing" | Seedance: compile header (U11) | Thay câu, không thêm câu |
| **V-M6** | Ngân sách độ dài theo sức nặng của câu (câu then chốt của clip được dài hơn), trong trần prompt Owner đặt | Seedance: SA6 | **Cần Owner quyết** vì chạm độ dài prompt |
| **V-M7** | Chấm trên giấy chỉ còn dùng cho phần kiểm được trên giấy: lời thoại, tham chiếu, continuity, khung hình. Không dùng để kết luận diễn xuất hay giọng nói hay hơn, không đoán năng lực model. Chất lượng diễn chỉ kết luận bằng video | Quy trình nghiệm thu (của em) | GEPA 11 |

### B. Nghiên cứu bổ sung (chưa đủ bằng chứng để viết luật hay tài liệu)

| Mã | Nghiên cứu gì | Cách làm rẻ nhất |
|---|---|---|
| **R1** (trước tiên) | Bóc tách tác dụng trên model. Câu shot 7 của EP01-S2-B, giữ mọi thứ khác: (a) V2 nguyên; (b) V2 bỏ "slow" và "sweet"; (c) chỉ dẫn dọc câu, chữ nhấn có ý định, không câu đầu clip; (d) bản sửa tay | 4 render × 1–2 lần, cần Owner duyệt chi phí. Kết quả cho biết V-M1, V-M2 hay V-M5 mang phần lớn tác dụng |
| R2 | K-V1–K-V4: hành động diễn theo cụm, chữ nhấn có ý định, biên độ trong kiềm chế, ngữ điệu khinh miệt và đắc thắng | Chỉ viết thành chỉ dẫn ngắn trong brief **nếu** R1 cho thấy cơ chế mới vẫn chưa đủ (GEPA 6) |
| R3 | K-V5: phong cách diễn cấp phim ("Chinese-style micro-drama") là thiết lập phong cách do Owner chọn theo phim, hay mặc định | **Owner quyết** |
| R4 | K-V6: model đọc thứ tự, chữ nhấn trần và nhiều bước trong câu ra sao | Gộp vào R1 |

**Không đề xuất:**
- Không viết tài liệu kiến thức mới trước R1.
- Không sửa DNA thể loại hay Writer. Câu "never raises her voice — until C8" của Writer đúng ở tầng truyện; lỗi nằm ở bước dịch sang DNA diễn.
- Không biến cách diễn của Loretta trong bản sửa tay thành luật chung (GEPA 7).

---

## 4. Thứ tự đề xuất

1. Owner duyệt R1 (bốn biến thể của một câu).
2. Theo kết quả R1, làm V-M1 đến V-M5 như **thay thế**, không cộng thêm. V-M6 chờ Owner.
3. Áp dụng V-M7 ngay cho mọi nghiệm thu sau này, vì nó không đổi pipeline.
4. Regression đủ, rồi render lại đúng 3 clip pilot. Nghiệm thu bằng video, so với bản sửa tay.

---

## 5. Owner duyệt (15/12) và gói R1 đã xuất

Owner duyệt hướng V-M1–V-M7 và R1 với 5 biến thể. Pipeline chính thức chưa sửa: chờ kết quả R1.

Gói render: `S:films/the-house-i-gave-you-p2/PILOT-RENDER/R1-EP01-S2-B/` (`R1-A…E.txt`, `README.md`).

| Biến thể | Nội dung |
|---|---|
| A | V2 nguyên bản |
| B | A bỏ "slow" (giọng nền DNA) |
| C | A với chỉ dẫn 2 câu thoại viết bằng lời tự nhiên theo cụm, có nguyên nhân |
| D | C cộng dòng `Performance:` với phong cách mặc định và đường diễn theo diễn biến |
| E | Bản sửa tay, đối chứng |

- Diff đã kiểm: B/A khác 1 dòng, C/A khác 2 dòng, D/C khác 1 dòng.
- Thoại, ảnh, shot, góc máy, thời lượng và thông số render giống nhau giữa các biến thể.
- E khác thêm ở diễn xuất shot, như đã ghi trong README.
- Câu chữ của C và D viết mới từ kịch bản, Map và DNA, không chép câu của bản sửa tay.
