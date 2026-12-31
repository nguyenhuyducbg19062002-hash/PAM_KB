# Báo cáo audit workflow hiện tại (Giai đoạn A) — 21/11/2026

Chỉ đọc; không sửa file nào của `short-drama/` hay `writer-pipeline-v0.1/` (mã băm trước/sau ở `docs/TEST_REPORT.md` §0).

Quy ước: `S/` = `D:\Clone 0xslineshort-drama\short-drama\` · `W/` = `…\writer-pipeline-v0.1\` · `R/` = `D:\Clone 0xslineshort-drama\`. Mức bằng chứng: **[ĐCM]** đã chứng minh bằng đầu ra có file · **[SL]** suy luận có căn cứ · **[GT]** giả thuyết.

## 0. Nguồn đã xác minh

| Nguồn | Vị trí thật | Ghi chú |
|---|---|---|
| DNA đã duyệt | `R/BATCONG_QUABAO_DNA_V1.1.md` (549 dòng, sha256 `d11f842d…`) | Đọc toàn văn. Phần I = audit V1 + ba tầng + danh mục đổi; Phần II = bản quy chuẩn (mục 1–8, 8 module) |
| Chuẩn QC | `R/MICRO_DRAMA_QC_STANDARD_V1.4_REVISED_20261109.md` (sha256 `2cc1a22e…`) | **Trùng byte** với `S/MICRO_DRAMA_QC_STANDARD_V1.md`. Dòng đầu "V1.4, bản cập nhật 09/11/2026" |
| Repo gốc | `S/` — git, 5 commit, commit cuối `1528f9f`; cây làm việc có 10 file sửa chưa commit (SKILL.md, references, QC…) | Entry `S/SKILL.md` (860 dòng) + `R/CLAUDE.md` |
| Repo thử nghiệm | `W/` — **không phải git**; 3 file chạy (`RUN_PROMPT.md`, `README.md`, `BASELINE.md`) + 2 tài liệu audit | Một prompt duy nhất; phụ thuộc QC và estimator trong `S/`. Bản bóc tách 20/11/2026 (`W/phan-tich-repo-20261120/`) ghi chủ dự án xác nhận W là bản trial nhưng là bộ đang dùng để viết; S là repo gốc |

Hai repo không bị nhầm: `S/` có lịch sử git và các lệnh `/run…/export`; `W/` là prompt đóng gói từ hai bài test (Dishwasher, Wedding), chưa từng chạy từ phiên sạch trong workspace này (`W/README.md:5`).

## 1. Workflow hiện tại vận hành thế nào

**S/ (repo gốc):** `/run` (đọc IDEA + thời lượng → **tính số tập**, suy thể loại, tầng phản diện, Toxic Core, hook, tỷ lệ爽点) → `/plan` (`creative-plan.md`: 3 hồi, sóng nhịp, paywall, ma trận爽点, Pressure Arc & Debt Plan, IDEA Commitments) → `/characters` (Pressure Profile 11 trường, Social Field) → `/outline` (`episode-directory.md`: **13 trường mỗi tập**, Anchor/Peak, Social Pressure Map, Pressure Debt Ledger 10 cột) → kiểm dàn ý độc lập + một vòng sửa + seal (`CLAUDE.md` A) → `/episode` theo lô ≤5 với `pipeline_gate.py context` → `/review all` bởi agent mới + một vòng sửa + recheck → `/export`. Hai công cụ: `validate_contract.py` (cấu trúc) và `pipeline_gate.py` (thứ tự, nguồn gốc, bảng phát hiện).

**W/ (thử nghiệm):** một prompt: hiểu IDEA → **cụm sự kiện trước, tập sau**, chuỗi lượt cho cụm gánh phim → chia tập → viết hết → đóng băng `draft-1` → một người đọc độc lập (chỉ IDEA + QC + kịch bản) → vòng sửa tùy chọn. Không validator, không kiểm dàn ý.

**Dữ liệu chuyền giữa các bước (S/):** qua file. `pipeline_gate.py context` in cảnh cuối tập trước, dòng Pressure/hook các tập đã viết, sổ nợ, Map, mục dàn ý của lô — nhưng **không** in IDEA, lời hứa, IDEA Commitments hay `characters.md` (người viết tự nạp) [ĐCM, agent đọc `pipeline_gate.py:500-544`].

## 2. Trả lời sáu câu hỏi

### 2.1 Thành phần hoạt động tốt, nên kế thừa

| Thành phần | Bằng chứng |
|---|---|
| **Cụm sự kiện trước, chia tập sau; chuỗi lượt cho cụm quyết định** (W/) | Thoại chép từ plan chỉ 3–18% so với 56–64% ở S/; chuỗi lượt được giữ gần 1–1 khi viết; bản thử 3 tập Heard, Chef thắng ở đọc mù về đối đầu/phản diện/lực kéo (`method-test-heard-chef-20261030/04-so-sanh-moi-cu.md:138-150`) [ĐCM về quy trình; chất lượng: ĐCM yếu, nhiễu độ dài 14,7 vs 6,2 phút] |
| **Người kiểm độc lập là agent mới, không nhận lời tự đánh giá** | Người đọc tự do bắt lỗi reviewer cũ bỏ sót (Ashby lộ 3 lần, `qc-test6-20261029/TEST6-REPORT.md:15-19`) [ĐCM] |
| **Một vòng sửa + kiểm lại** | Đọc mù chọn bản sau sửa của Wedding 4/4 ở hai lần chạy (`D:\MICRO_DRAMA_NEW_PIPELINE_TEST\T0_QC_RESULT.md:162-173`) [ĐCM, chênh nhỏ–vừa] |
| **Trạng thái phát hiện bản 09/11 (cấm "Để sau", bảng phát hiện)** | Kiểm dàn ý idea015 mù dưới chuẩn 09/11: REQUIRED-OPEN 8 so với 2 ở bản gốc rồi "Đạt" (`pipeline-fix-nodefer-20261109/evidence/…`); brief v0.1 + chuẩn 09/11 đạt 4,5/8 lỗi lõi so với 0–3/8 các QC cũ [SL mạnh] |
| **Seal + phát hiện QC cũ + chống hạ mức** (`pipeline_gate.py`) | Replay đóng cổng đúng ở các đường lọt cũ của idea015/idea014 [ĐCM về nguồn gốc; không nói gì về chất lượng] |
| **File là nguồn sự thật; viết theo lô ≤5, đọc lại tập trước** | idea014: 20 tập viết trong 3 phút 35 giây không đọc lại tập trước (`R/AUDIT-idea014-hotel-20261109.md:20-25`) — luật này sinh ra từ lỗi đã thấy [ĐCM] |
| **IDEA Commitments (moment / promise / outcome / assigned-step + Status/Reason)** | Khung trung lập, sinh ra từ lỗi idea014 (kết cục §9 của IDEA không được coi là core, `AUDIT-idea014:15-19`) [ĐCM về lỗi; khung mới chưa thử trên lần chạy mới] |
| **`estimate_runtime.py`** | Trung lập, có test; hằng số là giả định chưa đo video |
| **Đọc trước nhãn sau; đối chiếu planning chỉ để thêm/nâng** | Đối chiếu planning là nguồn duy nhất bắt 005-K1 ở cả hai lần T0 [ĐCM, n nhỏ]; đọc gỡ nhãn trước tốt hơn ở mức nặng thắng–thua nhưng kém ở lỗi cài–trả → cần cả hai pha (`TEST6-REPORT.md:7-9`) [ĐCM] |

### 2.2 Thành phần làm giảm khả năng sáng tạo

1. **Core Event của dàn ý viết sẵn gần hết thoại; `/episode` chỉ chuyển định dạng.** idea014: Core Event dài hơn thoại cả tập ở 20/20 tập; 56–64% câu thoại khớp Core Event (`R/AUDIT-idea014…:11,118`; `W/AUDIT_CREATIVE_PLAN_IDEA14.md:17`). Heard, Chef: mục dàn ý ≈640 từ, tập ≈525 từ (`R/QC-AUDIT-20261028.md:116`). Luật "Core Event không viết thoại" chỉ in NOTE, không chặn — idea015 vẫn 38% [ĐCM].
2. **Lấp ô theo mẫu 13 trường mỗi tập**: validator bắt mọi tập có đủ nhãn, nên tập không có nội dung vẫn phải ghi `none — …` (`validate_contract.py:36-39,524-527`). SKILL.md tự nói "không phải ô để điền" (`SKILL.md:372`) nhưng công cụ bắt điền [ĐCM về cơ chế; tác động lên sáng tạo: SL].
3. **Giọng phản diện "mềm" thiết kế ở `/characters` rồi chép thẳng xuống.** Heard, Chef: hồ sơ Grant "lower and warmer" → dàn ý "softly" → kịch bản `(mildly)` (`stories/idea011-heard-chef/…characters.md:138`, `episode-directory.md:104`, `episodes/ep011.md:45,59`) [ĐCM về chuỗi chép; làm phim nhạt: SL].
4. **Luật Anchor "mỗi người được gọi tên làm một hành động"** biến cụm đối đầu thành danh sách một câu/người; phản diện thua sau một câu ngay trong dàn ý (idea014 tập 6, 8, 9, 17; "Caleb sits down", `AUDIT-idea014:105,121-125`); review chấm "sits" là "proportional" [ĐCM].
5. **Vòng sửa chỉ thêm vào**: Heard, Chef ep19 thêm "time bridge" mà lỗi 9:30 còn nguyên; idea014 D6 chèn 3 câu vào tập Peak; Wedding mọi chỗ sửa đều là thêm (`QC-AUDIT:77,185`; `AUDIT-idea014:183-186`) [ĐCM].

### 2.3 Thành phần quá cứng, ép chi tiết quá sớm

1. **Số tập chốt ở `/run`** trước khi có câu chuyện (`references/auto-config.md:36-47`, `SKILL.md:120`); `validate_contract.py:518` FAIL nếu dàn ý khác `totalEpisodes`. Hệ quả đo được: Heard, Chef ≈30 tình huống trong 38 phút (≈1,2 phút/tình huống, trong khi cụm sâu của phim mẫu 7–16 phút); idea014 ≈146 từ thoại/tập cho 4–11 người nói, còn dư ≈6 phút ngân sách không dùng (`nghien-cuu-phuong-phap-20261030/bao-cao.md:180-195`; `AUDIT_CREATIVE_PLAN:85`) [số đo ĐCM; quan hệ nhân quả SL/GT — phép kiểm 15 vs 20 tập chưa chạy].
2. **Tên phản diện, Toxic Core, Pressure Style chốt ở `/run`**, trước `/characters` (`auto-config.md:218,263-265`; `validate_contract.py:446-447`).
3. **Móc câu bắt buộc mọi tập, không 3 tập liền cùng loại** (`hook-design.md:225-244,303`).
4. **Tỷ lệ cố định**: 🔥 25–35%, 💰 10–15%, 爽点 60/30/10, tăng:giảm tốc 6:4→9:1, ★ theo giai đoạn ★2→★5, cao trào mỗi 2–3/5–7/3–5 tập, 3–5 cảnh mỗi tập, mỗi tập ít nhất một cảnh đủ 5 bước (`auto-config.md:162-168,217`; `rhythm-curve.md:96-147,220-225`; `satisfaction-matrix.md:318`; `SKILL.md:545`; `social-pressure.md:178`).
5. **★3+ phải gắn một khoản nợ** (`validate_contract.py:559-564`) → idea014 ghi "pays D5/D7" chỉ vì khách chọn Ava; cả 8 khoản `paid` trong khi 6 dòng vẫn "partial" (`AUDIT-idea014:13,158-166`) [ĐCM].
6. IDEA từ master prompt dài 2.800–6.100 từ (idea010–016) và khóa sẵn tên, hành vi, cơ chế lật, thứ tự cách thắng, kết cục từng người, có khi cả câu thoại (`idea-intake/IDEA_TEMPLATE.md:57-96`). Đây là thiết kế của khâu IDEA (ngoài phạm vi); workflow mới phải nhận được cả IDEA ngắn (idea002/003/005: 160–300 từ).

### 2.4 Thành phần chứa quy tắc đặc thù Bất công – Quả báo

Hầu hết tầng nội dung của `S/` là của thể loại này nhưng **viết như luật chung**:

| Nơi | Quy tắc đặc thù, viết như luật chung |
|---|---|
| `SKILL.md:15` | Pressure & Hateability, 4 tầng phản diện, Social-Pressure Cast "áp dụng cho mọi thể loại theo chức năng" |
| `auto-config.md:121,173-195,218-219,263-266` | Tự nhận "default shape for a pressure-and-payback story" nhưng tầng phản diện và Social-Pressure Cast là trường bắt buộc của mọi IDEA; `validate_contract.py:440` FAIL nếu `villainHierarchy` rỗng — kể cả truyện ngọt hay hài |
| `satisfaction-matrix.md:7-9,243-267,313,339` | 爽点 = giải tỏa sức ép, mọi 爽点 quan trọng gắn một Pressure Debt; "toàn phim ít nhất 3 loại 爽点"; "trước 爽点 phải có 1–2 tập kìm nén" |
| `social-pressure.md` (toàn bộ; tự tuyên bố áp dụng mọi thể loại ở dòng 21) | Vai xã hội, chuỗi khuếch đại, sổ nợ, Map, "không quá 2 tập liền chỉ có thủ tục" |
| `villain-design.md:324` | "Mỗi phản diện quan trọng đều phải có Pressure Profile" |
| `rhythm-curve.md:128,255-256,263` | Luật "tập có sức ép phải có người cụ thể", "2 tập liền chỉ bằng chứng/thủ tục → lạnh" nằm trong file nhịp |
| `opening-rules.md:28-46` | Mẫu "直接打脸型": "nhục càng nặng, vả mặt càng sướng" |
| Master prompt IDEA (`MASTER_PROMPT_IDEA_RANDOM.md:20,38,72`) | Chuỗi "hành vi gây ức chế → … → kẻ gây hại mất thế" bắt buộc cho mọi IDEA (ngoài phạm vi sửa) |
| `R/CLAUDE.md` A.2 | Sáu câu hỏi không chuyên, bảng khoản bất công, `outcome` = kết cục của người gây hại — tất cả nằm trong quy tắc vận hành pipeline |
| Chuẩn QC V1.4 §1, §4, §5, §7, §9 | Chuỗi trọng tâm "dòng bất công–quả báo", A–F. Chuẩn tự giới hạn: "Truyện đổi đời, tình cảm, hài hoặc sinh tồn có thể dùng lời hứa khác… không tự đổi trọng số" (§1) |
| `W/RUN_PROMPT.md:75,87-91,98-100,166,172` | Thiết kế viết cho nhiều thể loại (dòng 69) nhưng "món nợ xuyên phim" bắt buộc mọi IDEA, năm câu hỏi chuỗi lượt xoay quanh "kẻ gây hại", brief QC bắt A–F + sáu câu về "kẻ xấu" |

Ngược lại, tầng trung lập thật có ít: ngân sách thoại và thứ tự cắt (`auto-config.md:85-101`), phép thử "một câu đáng giữ khi đổi cục diện" (`rhythm-curve.md:46`, `social-pressure.md:182`), "外力送达" giữ quyền chủ động của nhân vật chính (`satisfaction-matrix.md:267`), tự biện và giọng không suy từ tầng (`villain-design.md:283-318`), điều cấm của móc (treo giả, lộ trước — `paywall-design.md:157-178`), toàn bộ phương pháp cụm của W/ (khi bỏ các câu về "kẻ gây hại").

### 2.5 Trùng lặp, mâu thuẫn, mất thông tin

- **"Không quota" đi cùng ngưỡng cứng**: `auto-config.md:121-124`, `villain-design.md:27`, `SKILL.md:381` nói không quota; cùng lúc `satisfaction-matrix.md:313` "ít nhất 3 loại", `hook-design.md:237,243` "mỗi tập phải có", `social-pressure.md:178` "một tập ít nhất một cảnh đủ 5 bước", validator đếm tập liền nhau.
- **Mâu thuẫn số học**: khoảng cách cao trào "không quá 5 tập" vs "trên 8 tập mới là lỗi chết" (`rhythm-curve.md:253` vs `:264`); kết "không quy định số tập" vs "kết kéo quá 3 tập là lỗi chết" (`:190` vs `:266`); móc đảo chiều tối đa 5–7 lần (`hook-design.md:85`) vs 10–25% số tập (`auto-config.md:216`).
- **Một luật viết ở nhiều nơi với lời khác nhau**: "đối thủ cố giữ thế" ở ≥6 chỗ (`satisfaction-matrix.md:243-267`, `social-pressure.md:164,298`, `villain-design.md:149`, `rhythm-curve.md:189`, `SKILL.md:361`); sổ nợ có ba phiên bản cột (SKILL.md 10 cột, QC §9, CLAUDE.md A.2 8 cột); bảng trạng thái cam kết chép ở 4 nơi.
- **Tham chiếu cũ**: cột `Paid back` và "FATE 词表" vẫn được nhắc (`social-pressure.md:277,368`) dù sổ nợ rev3 đã bỏ; `USES OTHERS` có trong validator mà không có trong bảng trường của `villain-design.md`.
- **W/ lệch chuẩn QC**: `RUN_PROMPT.md:37,164,171,194` khóa QC bản 06/11 và thang "Bắt buộc / Để sau", trong khi file QC thật là bản 09/11 cấm "Để sau" (`W/phan-tich-repo-20261120/1-BOC-TACH-REPO.md` X1) [ĐCM]. W/ phụ thuộc file trong S/ đang đổi (X3).
- **`R/CLAUDE.md` tự nạp chiếm phiên**: dán IDEA là chạy S/; W/ phải tắt luật này ở đầu prompt (`RUN_PROMPT.md:7,25`).
- **Mất thông tin**: gói context không mang IDEA/lời hứa/cam kết/nhân vật; luật "Exit của Map khớp cam kết outcome" không script nào kiểm; lời hứa cảm xúc của IDEA Heard, Chef ("tức giận liên tục…") không vào Commitments [SL — báo cáo gốc chỉ có trong bộ nhớ phiên].
- **Plan tách hai phe, nhân vật chính vắng đối đầu**: idea014 Ava–Derek không nói chuyện trực tiếp tập 5–17; Ava 0 câu ở tập 8, 12, 14, 17 (`AUDIT_CREATIVE_PLAN:16,169`); W/ cũng gặp (Wedding: Tessa vắng tập 13–17) [ĐCM về vị trí; tác động: GT].

### 2.6 QC hiện tại kiểm tác dụng cảm xúc hay chỉ kiểm đủ mục?

- **Validator: chỉ đủ mục.** `validate_contract.py` kiểm nhãn, cột, từ vựng, nhất quán giữa các nhãn tự khai; `pipeline_gate.py` kiểm thứ tự, nguồn gốc, bảng phát hiện. Không check nào đo tác dụng cảm xúc — chính hai script ghi vậy (`validate_contract.py:4-6`, `pipeline_gate.py:23-24`) [ĐCM]. Các check trông "kịch tính" (★3+ gắn nợ, `Debtor loses` không trống, có chữ "Anchor") còn **khuyến khích ghi nhãn sớm** (mục 2.3.5).
- **QC bằng agent: có chấm tác dụng, nhưng bắt được ít và tự cho qua.** Bản tốt nhất bắt 4–4,5/8 lỗi lõi (ngưỡng 6/8 không phiên bản nào đạt); ca giữ riêng WED 0–1/4; lỗi tầng thiết kế bắt được 0 lần trong >70 mục `phải sửa`; HC-K2 và 005-K5 bị bỏ sót 12/12 lượt, nhiều lượt khen cảnh lỗi là mạnh nhất (`D:\MICRO_DRAMA_QC_REWRITE_T0\QC_REWRITE_T0_REPORT.md`; `T0_QC_RESULT.md:61-66`) [ĐCM]. Thêm luật chống lối thoát thì lối thoát dời chỗ: V0.3 tăng `lựa chọn sáng tạo` 12→43; V0.2a dời sang "không phải lõi" ngoài bảng (`QC_V03_REGRESSION.md:13-15`) [ĐCM]. Phần kế toán cũ (/60, Pressure Trace, Crowd Audit) không tạo quyết định sửa nào: 20/20 tập 43–52/60, tập có lỗi lại điểm cao nhất (`QC-AUDIT:16,103-111`) [ĐCM].
- **Người chấm mù cặp (J)**: qua đối chứng rỗng/độn/làm kém; với đối chứng tinh chênh nhỏ, có xu hướng ưa "thêm đối đầu" [ĐCM].

## 3. Không kết luận được

- Chưa có video hay số liệu khán giả nào; mọi kết luận về "nhạt" dựa trên văn bản và phản hồi chủ dự án.
- Việc số tập chốt sớm *gây ra* đối đầu mỏng là SL/GT (phép kiểm 15 vs 20 tập chưa chạy).
- Giọng mềm *làm* Heard, Chef nhạt là SL; chuỗi chép xuống là ĐCM.
- Mô hình đổi giữa chừng ở idea014 (Opus → Sonnet) — chưa đủ dữ liệu.

## 4. Hệ quả cho thiết kế mới (dẫn tới `docs/ARCHITECTURE.md`, `docs/COMPONENTS.md`)

1. Giữ phương pháp cụm của W/ làm lõi thiết kế; tách các câu hỏi về "kẻ gây hại" ra khỏi phần chung, đưa vào pack DNA.
2. Số tập là kết quả của ngân sách thời lượng theo cụm, không phải đầu vào; đo thời lượng **sau mỗi lô** (Pilot B vượt 2× vì chỉ đo một lần sau tập 20, `D:\MICRO_DRAMA_STORY_PILOT_01\_run\AUDIT_S4_S5_RUNTIME.md:13-56`).
3. Thiết kế không viết sẵn thoại; bỏ mẫu 13 trường mỗi tập và các validator đếm nhãn.
4. Giữ kiểm thiết kế độc lập + trạng thái 09/11 + seal; QC hai pha (đọc nội dung trước, đối chiếu nhãn sau chỉ để thêm/nâng); người kiểm phải tự nêu 3 khoảnh khắc yếu nhất và kết luận từng cái trong bảng.
5. Luật thể loại chỉ ở pack DNA; DNA nạp toàn văn; QC V1.4 thành chuẩn lớp 2 của Bất công – Quả báo, không áp cho thể loại khác.
6. Không hứa QC mới bắt được nhiều lỗi hơn: bằng chứng cho thấy thêm luật vào cùng một agent không đổi quyết định. Đây là vấn đề còn mở (`docs/OPEN_ISSUES.md`).
