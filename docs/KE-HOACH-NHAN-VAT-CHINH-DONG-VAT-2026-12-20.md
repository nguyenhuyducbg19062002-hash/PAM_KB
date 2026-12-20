# Spec v2 — Seedance: 30 ảnh / clip, máy ưu tiên nhân vật chính, động vật cùng khung (20/12/2026)

Yêu cầu chủ dự án: "phát triển nhánh Seedance để phù hợp tối đa ảnh tham chiếu 1 cảnh là 30 … tập trung chủ yếu góc quay cam vào nhân vật chính; nếu có động vật cùng cam thì phải thể hiện được góc quay đẹp".
Nhánh: `seedance-anh-tham-chieu` (tiếp theo phần A/B). Chỉ engine `engines/seedance25` + test Java; Omni/Flow/Writer không đụng.

## Hiện trạng (nghiên cứu)
- Route `888api-30img` nhận 30 ảnh / clip; LAST ORBIT chỉ dùng 5–7. Khi vượt: bỏ ảnh góc quay (optional) trước, rồi ảnh có thể tả bằng chữ, còn lại thì chặn B7 (không cắt âm thầm). Thứ tự bỏ: `role` (present/body/detail) rồi shot đầu tiên — **không biết ai là nhân vật chính**.
- Nhân vật: `references.json characters` chỉ có người ("one real-looking person", 5 góc, quần áo). Prompt video: "each image is one person … take face, hair, body and clothes". **Không có động vật**: chó sẽ được tạo ảnh như một người. (Omni đã có `species` từ 19/12, commit 78627bc — Seedance chưa.)
- Shot plan: `cam {from, over, toward, height: ground|low|eye|high, lens}`, `shot_type wide|establishing|group|medium|close`, `cast [{who, read: face|body|back|blurred|offscreen}]`. Không có luật nào về nhân vật chính hay về chiều cao máy khi có con vật.
- Không giới hạn số mặt trong một cú máy; không kiểm hai nhân vật cùng clip có quá giống nhau.

## C1. Nhân vật chính (`lead`)
- `references.json characters[].lead: true` cho 1–2 nhân vật chính (validator: ít nhất 1 khi phim có ≥ 2 nhân vật; tối đa 2). Brief: chọn theo kịch bản (người có nhiều thoại/cảnh nhất, người câu chuyện đi theo).
- **Ngân sách 30 ảnh** (resolver, bước 7): khi vượt, thứ tự giữ = (1) ảnh nhân vật / con vật đọc mặt, (2) bảng bối cảnh, (3) ảnh góc quay của shot có nhân vật chính đọc mặt hoặc thân, (4) ảnh góc quay khác, (5) đạo cụ. Nghĩa là ảnh góc quay của shot nhân vật phụ bị bỏ trước ảnh góc quay của nhân vật chính. Không đổi luật "không cắt âm thầm".
- **Độ phủ máy** (lint, lỗi CAM8): trong mỗi clip có nhân vật chính hiện diện và nói thoại / có hành động, nhân vật chính phải được đọc mặt (`read: face`) ở ≥ 1 shot `medium` hoặc `close`. Brief shot: "the camera stays with the lead: the lead's reactions get the close shots; a supporting character's close shot only when they speak a turning line".
- Prompt: không thêm chữ (độ phủ đã nằm trong shot).

## C2. Động vật (`species`)
- `references.json characters[].species` (vd. "dog", "cat", "horse") + `sex`? Validator: con vật không có `wardrobe`; `design` dùng {role, temperament, age, build, coat, markings, posture} (coat = lông/màu, markings = dấu riêng).
- Ảnh tham chiếu con vật: head riêng "real photographs of one real animal of the species …, an original animal", 5 góc (toàn thân nghiêng, chính diện, mặt cận, sau, chi tiết dấu riêng), tỷ lệ thật so với người (thước đo cao vai). Không quần áo; vòng cổ chỉ khi kịch bản có.
- Prompt video: "@Image N is Scout, a dog (one animal in five views; take coat, markings, size and build; show it once)". Không tính vào giới hạn mặt người.
- Hai con cùng loài trong một clip: phải khác `coat` hoặc `markings` (validator so chuỗi khác nhau và brief bắt khác màu chính).

## C3. Người + con vật cùng khung (góc quay đẹp)
Luật của đạo diễn, kiểm trong lint (lỗi CAM9) và viết vào brief shot:
1. Shot `medium`/`close` đọc mặt con vật: máy ở tầm mắt con vật — `height: ground` (chó, mèo nhỏ) hoặc `low` (chó lớn); với ngựa `eye`. Tầm mắt lấy từ `build`/`size` → bảng `ANIMAL_EYE` {small: ground, medium: low, large: eye}.
2. Shot có cả người và con vật cùng đọc mặt/thân: `height: low` (giữa hai tầm mắt) hoặc người hạ thấp (ngồi, quỳ) và máy ở tầm mắt chung; không `high` trừ `wide/establishing`.
3. Con vật không bị cắt đầu/chân ở `medium`: shot `medium` có con vật dùng ống ≤ 40 mm (đủ rộng chứa cả thân); `close` thì là cận mặt con vật hoặc mặt người, không lấp lửng.
4. Câu prompt tự sinh: "The camera is low, at Scout's eye level; Elias and Scout both in frame" (compile dùng `height` sẵn có + tên con vật).
5. Ảnh góc quay (space3d) dùng chiều cao máy thật: `ground`/`low` đã có trong `LIFT` — kiểm lại giá trị.

## C4. Nhiều người — chống nhầm mặt
- Một cú máy `medium`/`close` đọc mặt tối đa 3 người (con vật không tính) — lỗi CAM10; `wide/group` không giới hạn (người xa chỉ thấy dáng).
- `characters[].tells` {sex, age_band (child|teen|20s|30s|40s|50s|60+), skin, hair, outfit_colour}: mỗi cặp nhân vật **cùng xuất hiện trong một clip** phải khác ở ≥ 2 trường — lỗi RF-LOOKALIKE ở bước ảnh tham chiếu (trước khi tốn tiền tạo ảnh).
- Không giới hạn số nhân vật / clip (ngân sách 30 ảnh lo phần đó, chặn B7 nếu vượt).

## Không làm (để sau)
Ảnh "khung hình mẫu" có người; tự sửa shot plan khi vi phạm (engine chỉ báo, Claude sửa như các lỗi khác); camcheck ảnh con vật.

## Kiểm tra
- Test Java (node): bộ dữ liệu mẫu 1 người chính + 1 người phụ + 1 chó + 1 chó khác màu: C1 thứ tự bỏ ảnh, CAM8; C2 câu prompt và head ảnh con vật; C3 CAM9 với height sai; C4 CAM10, RF-LOOKALIKE.
- Engine chạy trên bản sao LAST ORBIT (không có con vật): không đổi gì ngoài yêu cầu `lead` (thêm `lead` cho Mara/Elias vào bản sao).
- Build + toàn bộ test; rehash PATCH-DAO-DIEN; verifier: chạy engine (không tốn phí) và in bảng ảnh/clip.


## v2 — sửa theo 2 agent chấm v1 (dev 5,5 · đạo diễn 6,5) — đã code
- **Nhân vật chính = `tier: principal` của Performance DNA** (không thêm trường `lead`). Bỏ `tells`, bỏ thứ tự giữ 5 mức.
- **Ngân sách 30 ảnh**: 30 là trần, không phải chỉ tiêu (LAST ORBIT dùng 5–7). Chỉ thêm 1 khoá: ảnh góc quay của shot đọc mặt/thân nhân vật chính bị bỏ **sau cùng** khi vượt trần (resolver bước 7).
- **CAM8 theo cảnh** (không theo clip): nhân vật chính xuất hiện trong cảnh thì phải được đọc mặt ở ≥ 1 shot medium/close của cảnh (lỗi); vai chính giữ ≥ 1/2 số cú cận đọc mặt (cảnh báo). Hàm `camera.mjs leadCoverage`. (L11 có sẵn đã chặn phản ứng không đọc mặt theo segment; CAM8 là lớp theo cảnh.)
- **Con vật**: `species`, `size` small/medium/large/huge = tầm mắt 0,3/0,5/0,7/1,7 m (`eye_h` ghi đè), `gender` male|female (theo Omni), `design` {role, temperament, age, build, coat, markings}, không wardrobe; vẫn bảng 5 ô char-board-5/v1 (mọi kiểm bảng giữ nguyên) nhưng prompt tả con vật thật. Câu gắn ảnh: "@Image N is Scout, a dog … (animal: one real animal in five views; take its coat, markings, size and build …)". DNA: con vật chính không cần thang giận/sợ.
- **CAM9** (đạo diễn): cú trung/cận đọc mặt con vật → máy trong ±0,45 m tầm mắt con vật (**lỗi**); ống < 35 mm (cảnh báo: phình mõm); người + con vật cùng đọc mặt, mắt chênh > 0,6 m → cảnh báo kèm 3 cách: người ngồi/quỳ, dàn chiều sâu, máy 1,1–1,3 m chúc nhẹ; thiếu `looks_at` của con vật (cảnh báo). Câu prompt tự sinh: "Camera low, at Scout's eye level, …; Scout looks up at Elias".
- **CAM10**: tối đa 2 mặt người đọc rõ trong cú cận, 3 trong cú trung (con vật, đám đông không tính) — lỗi.

## Để sau (ghi nhận từ chấm)
`best_side` của con vật (bên có dấu riêng), giới hạn ~5 s đọc mặt con vật liên tục, cảnh báo hai nhân vật giống nhau (so design/colours trong cùng hợp đồng cảnh), nâng CAM4 thành lỗi khi ≥ 3 mặt, camcheck ảnh con vật.

## Kiểm tra đã chạy
- LAST ORBIT (không con vật, 2 vai chính): 7/7 clip, **prompt giống hệt từng chữ** trước/sau.
- `SeedanceAnimalShotTest`: khai báo sai bị chặn, ảnh tham chiếu con vật, câu gắn ảnh, CAM9 lỗi/cảnh báo, người quỳ hết cảnh báo, CAM10, CAM8.
- Build + 167 test: đạt.

## v2.1 — sửa theo chấm code (dev 7 · đạo diễn 7) — đã code
- Nấc máy mới **chest = 1,2 m** (người đứng cùng con vật: máy ngang ngực chúc nhẹ). Người đứng + con vật cùng đọc mặt (mắt chênh > 0,6 m) mà máy không phải chest → **lỗi** CAM9, kèm 3 cách: người ngồi/quỳ, người đọc thân (dàn chiều sâu), máy chest.
- Dung sai tầm mắt con vật 0,45 → **0,3 m** (mèo 0,3 m chỉ còn máy ground).
- Tư thế người lấy **theo từng shot** (thấp nhất trong shot), bảng tầm mắt theo đúng danh sách tư thế của engine (standing 1,55 · sitting 1,2 · kneeling 1,0 · down_on_hand 0,6 · lying 0,3).
- Cú cận đếm cả mặt người không tên (mượn mặt vai chính được); CAM8 chỉ tính vai chính khi đọc mặt/thân.
- Ảnh con vật: ghi "mắt cách đất khoảng X cm"; dấu chỉ một bên thì ô P4 chụp bên còn lại; ảnh look sau (ướt, bị thương) nói "animal", không "person".
- Con vật trong spec kiểu cũ (references/1) bị chặn; mẫu shot plan dạy `looks_at` và nấc chest; `NON_NAMED` dùng chung ở util (hết vòng import); `animalsOf(spec)` dùng chung.
- Sửa lỗi test tìm ra: câu máy ghi "looking up at Scout" vì tính mắt chó cao như người → nay đúng tầm mắt con vật.
- Test tách 6 test nhỏ (khai báo, ảnh con vật, câu chữ prompt, CAM9, CAM10, CAM8). Build + 172 test đạt; LAST ORBIT không đổi chữ nào.
