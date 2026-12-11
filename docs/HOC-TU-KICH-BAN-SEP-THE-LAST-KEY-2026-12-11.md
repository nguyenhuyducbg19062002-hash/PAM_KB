# Học từ bộ kịch bản mới của sếp — THE LAST KEY (11/12/2026)

Nguồn: `D:\KBTESSS\IDEA 40\` — `kịch bản\` (IDEA, characters, Full Script 24 tập ~40 phút, **Performance Map**), `prompt video\` (148 prompt Seedance, 199 prompt ảnh tham chiếu, 18 video đã render EP01–EP04, `.ark/project.json`: Ark Studio · API888 `seedance2.5-flash-720p` · có tiếng).

Engine của sếp là bản mới hơn cùng dòng với engine PAM (cùng gốc `seedance-production`), nên phần lớn so sánh được trực tiếp.

## 1. Chấm 18 video của sếp (thang mục 2 của `KE-HOACH-GIAM-LOI-VIDEO-2026-12-08.md`)

Xem khung hình (1 khung / 1,5 s) và nghe thoại (whisper) từng video, đối chiếu với prompt.

| Kết quả | Video | Ghi chú |
|---|---|---|
| **Đạt 12 (67%)** | 01-A, 01-D, 01-E, 02-A, 02-C, 02-D, 02-E, 03-S1-A, 03-S3-B, 04-S2-A, 04-S3-A, 04-S3-B | 04-S2-A: ông Okafor trông rất giống một diễn viên nổi tiếng ngoài đời (xem 3.3) |
| **Nhẹ 6 (33%)** | 01-B, 01-C, 02-B | Xe Mustang đổi màu: đỏ đô → **xanh** → **đen** → đỏ |
| | 03-S1-B | **Lỗi nối cảnh**: clip trước Marcus xách hộp đồ đi ra cửa, clip này Marcus lại từ cửa đi vào (đúng ca anh nêu) |
| | 04-S1-A | "Promise." bị nói 3 lần |
| | 04-S2-B | Brandon nói vào khoảng trống (không có người nghe trong khung); Marcus khóc, trái với Performance Map ("không diễn cảnh suy sụp") |
| **Nặng 0** | — | |

- **Thoại**: 61/61 câu có mặt (chỗ khớp thiếu chỉ là số "340", "$38" do whisper ghi khác), 1 câu bị lặp.
- **Không có ca lẫn mặt nào**, dù mỗi clip có 4–7 người. PAM (THE SECOND FACE): Đạt 57% · Nhẹ 26% · Nặng 17%, phần lớn lỗi nặng là lẫn người khi có từ 3 người trở lên.
- Mẫu nhỏ (18 clip, 4 tập đầu), nhưng khác biệt về lẫn mặt là rõ.

## 2. So sánh cách viết prompt

| Mục | Sếp (THE LAST KEY) | PAM hiện tại |
|---|---|---|
| Độ dài clip | **9–30 s**, theo nhịp cảnh (trung vị 20 s) | 15 s cố định + giữ khung cuối |
| Độ dài prompt | 2.690–9.423 ký tự (trung vị 5.532) | ≤ 5.000 (gate `prompt-budget`) |
| Người / clip | 1–8 (73% clip ≥ 3 người) | ≤ 3 (gate) |
| Ảnh nhân vật | **5 góc**: toàn thân trước, mặt, **nghiêng 90°**, **sau lưng**, 1 chi tiết nhận dạng; mã màu hex cho da / tóc / từng món đồ; đồ thay = sửa từ ảnh gốc | Toàn thân + mặt + 3 ảnh chi tiết; không có góc nghiêng và sau lưng |
| Ảnh bối cảnh | **2 góc ngược nhau** trong cùng 1 ảnh (từ cửa nhìn vào / từ trong nhìn ra) | 1 góc |
| Gắn ảnh | "@Image 1 is Marcus Reed … show each person once; ignore the backgrounds", "(location only; take no people from it)" | REFERENCE BINDING theo tag |
| Nối clip | "This clip goes straight on from the previous clip, which ends on: …" + Opening state | Position lock (chép endState) + giữ khung cuối |
| Thoại | `{câu}` + (giọng; nhịp, stress "từ", ends rises / softens) | dialogueDelivery tương tự |
| Phản ứng | "…; then keeps standing where he is" (trạng thái sau phản ứng) | stimulus → reaction → shift → response |
| Âm thanh | `<tiếng>` từng shot + Ambience | sfx (bị bỏ ở mức rút gọn 2) |
| Chữ trên hình | Có caption khán giả khi kịch bản ghi ("Monday.") | Cấm mọi chữ phủ lên hình |
| Khâu viết | **Performance Map**: mỗi cảnh WHY / POWER / BEATS (Meaning + **Don't play**) / EXIT, "HIDDEN FROM VIEWER" | inner-life theo segment |

## 3. Kết luận: học gì, chưa học gì

### 3.1 Học được — ĐÃ LÀM hôm nay

**Nối cảnh logic khi có người đi ra (gate `exit-turn`, ghim `source/exit-turn.json`, skill `exitturn.mjs`).**

Ca lỗi: EP03-S1-A kết thúc khi Marcus đi về phía cửa, Brandon gọi với theo. Sang EP03-S1-B, model vẽ Marcus **từ cửa đi vào**. Nguyên nhân: clip B không nói "anh ấy đang đi ra, quay lưng vào phòng", còn Opening state lại đặt Marcus đứng ở bàn. Lỗi này xảy ra ở cả hai engine.

Luật mới:
- Người được xem là **đang đi ra** khi `travel` đưa họ tới lối ra (cửa, ngưỡng cửa, cầu thang, hành lang, ra ngoài…) hoặc câu action cho họ đi ra hay bỏ đi. Đi **vào** qua cửa, tới cửa để đóng / mở / chặn, lùi về phía cửa thì không tính.
- Cut kế tiếp có người đó — trong cùng segment, hoặc ở 1–2 segment sau của cùng cảnh — phải ghi `exitCarry: [{ who, at: 'the open bay door', then: 'turn' | 'leave' }]`:
  - `turn` → prompt in: *"From the last shot: Marcus is at the open bay door with the back to the room, on the way out; here Marcus stops and turns back to face the room, on screen, before anything else; Marcus never walks in from the open bay door."*
  - `leave` → họ đi tiếp ra ngoài, không quay lại.
- Trong cùng segment, nếu action đã ghi rõ người đó quay lại / đi trở vào / dừng ở cửa thì coi như đã nối. **Qua hai clip thì luôn phải có `exitCarry`**, vì mỗi video được tạo riêng (đây đúng là ca EP03).
- Ca của anh: "A đi ra, B nói (cả một clip), A xuất hiện lại" cũng bắt được. Nếu A vắng 2 clip trở lên thì coi là A đã đi hẳn; lần xuất hiện sau là một lần vào cảnh mới, không bắt quay đầu.

Kiểm tra:
- `exit-turn-test.mjs`: 40 kiểm tra (E1–E7), dựng lại đúng EP03-S1-A → S1-B và các ca báo nhầm đã gặp.
- Chạy trên bản sao 4 phim cũ:
  - THE SECOND FACE (335 segment): **4 ca thật** (Zola đứng ở cửa với vali, Marcus đi ra cửa phòng làm việc, nhóm đi về phía vòm cửa…). Lần đầu chạy báo nhầm 61 ca; đã sửa từng nguồn nhầm: "his head toward the door", "the colour leaving her face", tới cửa để mở / đóng cửa, "the key slips out", "watch the group go out".
  - the-spare-key, the-recipe-box, the-last-ferry: 0 ca.
- Prompt có dòng mới vẫn ≤ 5.000 ký tự (4.875).
- `--selftest` PASSED, toàn bộ test engine qua (riêng `omni-smoke-test` hỏng 1 mục từ trước, không liên quan), `ProjectRulesTest` qua, patch tổng hợp đã sinh lại (59 file), đã cài vào bản test.

### 3.2 Học được — nên làm đợt sau (xếp theo lợi ích)

1. **Ảnh tham chiếu nhân vật 5 góc** (thêm nghiêng 90° và sau lưng, mã màu hex). Bằng chứng mạnh nhất: 0 lẫn mặt ở clip 4–7 người. PAM có nhiều cut quay qua vai hoặc từ sau lưng, nên model đang phải tự đoán phía sau của nhân vật. Việc cần làm: sửa khuôn ảnh trong `reference-sheets`, rồi thử A/B trên THE SECOND FACE ở các segment hay lẫn mặt (Marcus–Harris/Carter).
2. **Ảnh bối cảnh 2 góc ngược nhau** trong 1 ảnh. Giúp cảnh quay ngược giữ đúng căn phòng (trùng với lỗi "đổi phía" PAM đang chặn bằng trục 180°).
3. **Câu gắn ảnh rõ vai trò**: "location only; take no people from it", "show each person once; ignore the backgrounds". Rẻ, chỉ một câu.
4. **"Don't play" của Performance Map** đưa vào khâu viết / diễn xuất. Ví dụ: "Don't play: tears in front of them". Chặn diễn quá tay, đúng hướng "phim hay hơn".
5. **Caption khán giả** (ngày, địa điểm) khi kịch bản có AUDIENCE CAPTION. Hiện PAM cấm mọi chữ trên hình nên bỏ mất thông tin này.

### 3.3 Chưa học được — phải thử trước, không chép ngay

1. **Giới hạn 5.000 ký tự**: prompt của sếp dài 5,5–9,4 nghìn ký tự mà vẫn render (API888 · seedance2.5-flash). Cần hỏi hoặc thử nhà cung cấp trước khi nới gate `prompt-budget`. Bằng chứng cũ của PAM là "prompt dài thì mất chi tiết".
2. **Clip dài 18–30 s theo nhịp cảnh**: ít chỗ nối hơn, nên ít lỗi nối hơn. Nhưng phải đổi khung segment 15 s + giữ khung cuối, và kiểm model PAM đang dùng có cho > 15 s không. Lưu ý: clip sếp bị lặp câu ("Promise" ×3) đúng ở clip dài, không có khung giữ cuối.
3. **Nhiều người / clip (tới 8)**: chưa nới gate 3 người. Video sếp không lẫn mặt có thể là nhờ ảnh 5 góc và model mới, chứ không phải vì nhiều người là an toàn. Làm mục 3.2-1 trước rồi mới đo lại.

### 3.4 Lỗi trong bộ của sếp — không học theo

1. **Xe đổi màu** qua các clip 01-B, 01-C, 02-B: ảnh PROP-MUSTANG chỉ gắn ở clip A, các clip sau không gắn nên model tự chọn màu. PAM đã có `prop-persistence`; giữ luật "đồ vật trong khung thì phải gắn ảnh".
2. **"No one changes place in this clip"** được ghi ngay cả khi có người đi (EP03-S1-A), và Opening state đặt lại vị trí sai. Đây là nguyên nhân của lỗi nối cảnh. PAM có position lock (chép endState) và nay thêm `exit-turn`.
3. **Nhân vật giống người thật** (Okafor): prompt ảnh đã có câu "does not resemble any real actor" mà vẫn ra giống. Cần xem bằng mắt ảnh tham chiếu trước khi render (rủi ro hình ảnh / bản quyền).
4. **Nói vào khoảng trống**: người nghe không có trong khung, cũng không có vai đặt ở tiền cảnh. PAM đã có luật quay qua vai.
