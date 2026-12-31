# REPORT — THE WOMAN WHO CRIED FLOOD (a6-flood)

## Kết quả cổng (chép nguyên từ `tools/gate.py`)

```
OPEN (script) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/script-recheck-1.md
assembled 12 episodes · export/THE-WOMAN-WHO-CRIED-FLOOD-Full-Script.md · OPEN (script) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/script-recheck-1.md
```

Cổng mở chỉ chứng minh thứ tự, nguồn gốc và rằng báo cáo đã niêm phong không còn mục mở. Nó không chứng minh kịch bản hay hay đã sẵn sàng sản xuất.

## Đường dẫn

- Thư mục lượt chạy: `C:\Users\Grrr\AppData\Local\Temp\claude\s\150232642150\scratchpad\a6\lab\runs\a6-flood` — mở: `explorer "C:\Users\Grrr\AppData\Local\Temp\claude\s\150232642150\scratchpad\a6\lab\runs\a6-flood"`
- Hai file giao cho khâu video: `...\runs\a6-flood\final script.md` (có `> SCENE INTENT:` / `> HIDDEN FROM VIEWER:` trong cảnh) và `...\runs\a6-flood\characters.md`
- Tập: `...\runs\a6-flood\episodes\` · Xuất: `...\runs\a6-flood\export\THE-WOMAN-WHO-CRIED-FLOOD-Full-Script.md` · QC: `...\runs\a6-flood\qc\`

## Thể loại và DNA

- `GENRE: BATCONG_QUABAO` — DNA duy nhất, vai trò **main** (IDEA ghi đích danh; phép thử bỏ số đo bị sửa làm mất món nợ của phim). Không có DNA co-dominant hay supporting. DNA gần nhất bị loại: SINH_TON_TAN_THE (thảm họa một đêm là thời hạn của điều sai, không phải điều kiện sống kéo dài).
- `genres/V2/BATCONG_QUABAO/DNA_V2.0.md` sha256 `961428b3a8c915f4daf8f18933f4930c379c2677782b8f7c15edc4413da97e5f`; `OPTIONAL_EXPRESSIONS.md` sha256 `be6be590ea44e7f28452a5ac1db30dacbb4d41829ee288063d9a76262fd7efb0` (không nạp).

## Số tập và thời lượng

12 tập. **Ước tính từ chữ** (`runtime.md`): 30.0 phút, đích 25–30 phút; tỷ lệ ước tính/kế hoạch 1.10. Đây là ước tính, sai số cả phim tới khoảng 10%; **thời lượng thật chưa đo**.

## Kết luận nội dung của người kiểm (tách riêng với cổng)

- QC kịch bản lần đầu (`qc/script-qc.md`): **Sửa cục bộ**, 1 mục `phải sửa` (R1). Lời hứa IDEA được thực hiện bằng cảnh, đúng mọi điều IDEA khóa; mỗi mắt xích đổ vì một hành động của Maggie hoặc của Earl, không vì thủ tục. Mạnh nhất: chuỗi Earl ("Go" Ep1 → áo khoác chờ ở cửa Ep4 → "Al. Go." và tự đi bộ khỏi cầu Ep10 → "Maggie… Stay." Ep12), tin nhắn 11:38 (Ep2).
- Kiểm lại (`qc/script-recheck-1.md`): **VERDICT: Đạt**. Năm chỗ sửa không làm cảnh yếu đi, không có mâu thuẫn mới, mọi điểm `## Keep` còn nguyên chữ.
- **Đủ dữ liệu chuyển sang storyboard** (theo người kiểm: mọi cảnh quyết định có hành động, đối đáp và phản ứng quay được).

## Đã sửa gì và kết quả kiểm lại

- **Thiết kế — O1** (`qc/design-check.md`: Gate 1 FAIL): phép mở cửa xả của Ben không đứng sau khi Ben bị đuổi. Sửa: Ben phát tuyên bố và phép mở cửa trong một lần trên kênh quận, điều phối chép lúc 2:28, Pike đuổi lúc 2:29; ở Ep9 Pike chơi nước "phép đó chết rồi" và Maggie tự đáp bằng bản ghi. Kiểm lại: **đã sửa**, ba cổng PASS, không làm mềm.
- **Kịch bản — R1** (SOURCE=WRITER): người xem không biết Pike được gì nhờ lời nói dối. Sửa bằng thoại trong cảnh có sẵn ở Ep3 (khoản sửa bốn triệu, "He sells it Friday"), Ep7 (gieo người mua Hollis), Ep9 ("and Hollis walks"), Ep12 (tin nhắn Hollis không còn chữ "footage"). Kiểm lại: **đã sửa**; thời lượng lên 29.7 → 30.0 phút.

## Mục `kiểm ở bước sau`

`tools/gate.py carry`: Không có mục 'kiểm ở bước sau' mang sang từ kiểm thiết kế.

## Cam kết IDEA và đề xuất Blueprint

- Cam kết IDEA C1–C11 trong `01-story-design.md` §7: tất cả `kept`; không mục nào đổi trạng thái.
- Không tập nào ghi `Deviations: BLUEPRINT`; không có đề xuất đổi Blueprint chờ chủ dự án quyết. Các lệch đã khai chỉ là thời lượng và cách dựng: Ep1 bỏ cuộc gọi bị chặn của Maggie tới Alma (do độ dài); Ep3 xem cửa xả đông qua cửa sổ thay vì dắt tới; Ep1 +0.25, Ep3 +0.6, Ep7 +0.3 phút so với kế hoạch, lấy từ phần dư dưới trần 30.

## Rủi ro còn lại

- Thời lượng ước tính chạm đúng trần 30.0 phút; với sai số ~10%, bản dựng có thể vượt đích. Nếu vượt, chỗ cắt phải chọn khi dựng.
- Ghi nhận / lựa chọn sáng tạo (không phải lỗi mở): R2 Maggie không có lý do cho phán đoán bảo Earl ngồi yên trên cầu (Ep4); R3 lời mặc cả của Pike ở cửa xả đoán trước được, Pike chỉ có lời (Ep9); R4 Alma đáp lời thú nhận của Ben chỉ bằng "Copy, Ben." (Ep8); R5 nhịp đám đông Ep6 sc4 đoán được. Thiết kế: O2–O9 (địa hình đường lên đập, mức nước đường thấp, phép tính "four years", Maggie vắng gần trọn Ep7, phần thu dọn Ep12 trước "Stay").
- Hollis chỉ xuất hiện qua lời Pike (Ep7, Ep9) và một tin nhắn (Ep12); khoản trả của Pike phụ thuộc vào việc người xem nhớ tên này.
- **Chưa kiểm:** video, biểu hiện diễn xuất, giọng, dựng, thời lượng thật.

## Chi phí

Runner: 24 lần gọi AI, chi phí API quy đổi ≈ $17.53 (không phải tiền thực trả). Chi tiết và context: `python -B -I tools/cost_report.py a6-flood` (lượt này không chạy được lệnh, không có số context).

## Story Fingerprint (kịch bản cuối)

- Opening mechanism: A demoted expert brings physical proof of imminent danger and every authority she reaches dismisses her.
- Story Engine: A powerless, discredited truth-teller must win each link of a command chain, each refusing for private reasons.
- Conflict mechanism: A profiteer's falsified record protects his repair savings and sale, keeping believers complicit, grieving, or afraid.
- Reversal: She stops defending her rightness and confesses her real fault to the victim's family; that earns belief.
- Climax action: She frees a seized relief gate by hand and holds it until the last walker leaves the bridge.
- Victory mechanism: Her confession triggers others' confessions and decisions; opening the gate buys walkers minutes to escape.
- Ending/payoff experience: Everyone lives; the disaster itself takes the profiteer's protected sale, and the silenced victim asks her to stay.

Lệnh để chủ dự án quyết (chưa chạy): `python -B -I tools/portfolio.py upsert a6-flood --from runs/a6-flood/REPORT.md`
