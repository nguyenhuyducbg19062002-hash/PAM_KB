# Khâu đạo diễn hình: audit, thiết kế, kế hoạch (2026-11-07)

Chỉ audit, thiết kế và kế hoạch. **Chưa sửa code vận hành thêm** sau khi bạn ngắt lượt. Mọi số liệu dưới đây đo bằng `docs/baseline-2026-11-07/metrics.mjs` trên `video-full/input.json` + `plan.json` đã có trong repo, đọc lại được.

Quy ước nhãn: **[CM]** chứng minh được bằng code/dữ liệu · **[GT]** giả thuyết · **[RD]** chỉ render mới xác nhận.

---

## 0. Việc tôi đã làm trong phiên này trước khi bạn ngắt (chưa commit)

Cần bạn quyết giữ hay hoàn nguyên, vì một phần trái với nguyên tắc "không chắp vá":

| Thay đổi | Trạng thái | Đề xuất |
| --- | --- | --- |
| Gỡ luật "không vị trí máy nào quá 30% số cut của cảnh" (`cameramotion.mjs`, gates, test 45→40, docs) | xong, test qua | **Giữ.** Phù hợp yêu cầu mới (không quota góc máy). |
| Ghim `mid-scene.json` + `midscene.mjs` | **Đã gỡ hoàn toàn theo yêu cầu (vá một tình huống, tác dụng chưa kiểm chứng).** Test, phim cũ giống từng byte, selftest đều qua. | — |
| Viết lại tay plan `S1`, `S3` của bản test (ba set-up A/B/C, bỏ cửa), build lại `output/the-spare-key-test-excerpt` | xong, 28/28 gate | Chỉ là một **biến thể để so A/B**, không phải kết quả của cơ chế mới. Xem 1.3: bản viết lại này làm camera **bám người nói nhiều hơn**. |
| `check-tools-sync --fix` đã chạy nhầm lên các phim cũ, tôi đã `git checkout` hoàn lại | xong | — |

Zip chưa cập nhật lần nào trong phiên này.

---

## 1. Nguyên nhân gốc

### 1.1 Chuỗi dữ liệu thực tế của khâu đạo diễn hình [CM]

```
build-input → seedPlan (planner.mjs)         ← chia CUT theo giây thoại, đóng gói SEGMENT first-fit ≤ 9 s
     ↓ skeleton khóa (beats / seconds / continues / endHold)
STAGING (lead): scene-staging.json
     positions  → position lock đọc, compiler dùng
     design { audience, reveal, space, camera, light }  ← 5 câu tự do ≤ 700 ký tự
PLANS (tác giả, mỗi cảnh một file): mỗi cut tự chọn size, lens, cameraPosition, camera, composition, ...
gate `performance` + ~25 ghim kiểm HÌNH THỨC (cast, hướng, vị trí, "because", cameraMove ≥ 8 chữ ...)
compiler (lean) → in từng trường cut ra prompt + một đoạn CAMERA hằng số
```

### 1.2 Các phát hiện

**F1. Ý đồ đạo diễn cấp cảnh không nối với bất kỳ thứ gì thực thi được. [CM]**
`designOf` / `describeDesign` chỉ được gọi từ `_show-full.mjs` (in ra cho tác giả đọc). Không gate, không compiler, không test đọc `design.camera`. Luật nói "một cut đi ngược `design` thì ghi `note`" nhưng không có code kiểm. Ý đồ là văn bản khuyến nghị; tác giả có thể bỏ qua mà không ai biết.

**F2. Cut không có chức năng kể chuyện và không có quan hệ với cut trước/sau. [CM]**
Trường của một cut (author-brief): `beats, seconds, size, camera, stability, lens, cameraPosition, cameraMove, composition, characters, action, performance, eyeline, focus, lighting, note`. Không có trường nào nói "cut này để làm gì", "nối với cut trước bằng gì", "vì sao cắt". Chỉ có `note` tự do, và `note` bị gate "because" biến thành chỗ viết lời cho đủ luật (xem F4).

**F3. Skeleton bị khóa trước khi có ý đồ, theo tiêu chí thời gian chứ không theo diễn biến. [CM]**
`seedPlan` gom beat thành cut theo `beatSeconds` (min 2 s) và đóng gói segment first-fit tới 9 s. Tác giả được "không thêm, bớt, gộp, đổi giờ cut"; chỉ chia nhỏ (`cut-split`, đã chính thức từ 2026-11-06). Tác giả **không thể** gộp hai cut thành một cú dài hay dời ranh giới segment tới điểm kịch tính. Đo trên phim đã giao:

| Phim | Ranh giới segment trong cảnh | Ranh giới rơi giữa hai câu thoại của hai người khác nhau |
| --- | --- | --- |
| The Wedding | 198 | 40% |
| Heard Chef | 196 | 49% |
| Ruined Gown v2 | 31 | 3% |
| Spare Key (S1+S3) | 13 | 38% |

Một phần không tránh được (trần 9 s). **[GT]** Không ai chọn được điểm ngắt tốt hơn trong vùng 6–9 s, vì không có mã nào biết điểm nào là chuyển biến. **[RD]** Ranh giới giữa lượt thoại có làm hỏng nhịp diễn hay không cần render.

**F4. Luật camera hiện có kiểm *hình thức*, và sinh ra văn bản tuân thủ. [CM]**
- Gate: segment toàn máy cố định phải có câu chứa "because"; ba cut cùng cỡ phải có "same size because". Sau đó phải thêm `reasonReuseIssues` (cùng một câu "because" ở segment thứ ba bị từ chối) vì tác giả dập khuôn. Sự tồn tại của bộ dò dập khuôn là bằng chứng.
- Bản test hiện tại: 16 câu có chữ "because" trong 2 file plan (6 ở S1, 10 ở S3), phần lớn do tôi viết để qua gate. Đó là văn bản tuân thủ, không phải ý đồ.
- Luật "vị trí ≤ 30%" (đã gỡ) ép đổi góc. Lần render thứ hai của bạn có 13/14 vị trí khác nhau trong 16 prompt.

**F5. Tải luật lên tác giả. [CM]**
Phần 3 của `AUTHOR-BRIEF` có 25 mục luật (≈ 34 KB toàn brief). Template ghim 25 file `source/`. Mỗi mục được thêm sau một sự cố render. Tác giả phải quyết định camera *đồng thời* thỏa cast-continuity, frame-cast, OTS identity, view-geometry, scene-presence, prop-persistence, inner-life, cameraMove... **[GT]** Sự chú ý của tác giả dồn vào qua gate, ít còn lại cho "cảnh này cần kể thế nào".

**F6. Hai mô tả của cùng một vị trí không bao giờ được so sánh. [CM]**
`continuity.mjs` chép `endState` sang `startState` và chỉ đối chiếu *thẻ @*, không đối chiếu nội dung. Trong bản test: `startState` nói "Nora a pace into the kitchen", `composition`/`endHold` nói "Nora small in the garage doorway" (seg 2–5, đọc lại prompt cũ). Đó là dữ liệu mâu thuẫn **đi thẳng vào prompt**. **[GT]** Đây là nguyên nhân khiến Nora đi qua cửa lặp lại; **[RD]** chưa chứng minh. Các giả thuyết cạnh tranh: tư thế "đứng ở ngưỡng cửa, tay đầy túi" tự nó là tư thế đi vào; mỗi clip sinh độc lập, không có "trước đó".

**F7. Vị trí máy không có "thư viện": mỗi cut tự viết lại. [CM]**
Số vị trí máy (chuỗi `cameraPosition`) khác nhau trên mỗi cut, trong cùng cảnh:

| Phim | cut | vị trí khác nhau / cut |
| --- | --- | --- |
| The Wedding | 562 | 0.73 |
| Heard Chef | 538 | 0.64 |
| Ruined Gown v2 | 109 | 0.70 |
| Spare Key (kế hoạch bạn đã render) | 38 | 0.71 |
| Spare Key (tôi viết lại hôm nay, ba set-up) | 38 | 0.32 |

Lưu ý [GT]: chuỗi khác nhau chưa chắc là vị trí vật lý khác nhau (có thể chỉ khác câu chữ). Dù vậy, với bộ render mỗi cut là một ảnh mới, "cùng vị trí viết khác câu" cũng là hai hình khác nhau. Không có nơi nào ghi vị trí một lần để dùng lại.

**F8. Camera bám người nói: một nửa, và bản viết lại hôm nay làm nó tăng. [CM]**
Cut mang một câu thoại chỉ chứa đúng người nói: Wedding 50%, Heard Chef 45%, Ruined Gown 35%, Spare Key cũ 64%. **Bản S1/S3 tôi viết lại hôm nay: 76%.** Tức là tôi đã sửa "vị trí loạn" nhưng thay bằng "mỗi cut đi vào mặt người đang nói". Nhận xét "camera bám người nói thay vì diễn biến cảm xúc" của bạn **đúng và bản viết lại của tôi không giải quyết nó**. Một phần nguyên nhân [CM]: luật "người nói phải trong khung lúc câu bắt đầu" + cut-split "mỗi người nói một cut" + cast-continuity (cut trung/rộng phải liệt kê cả những người còn lại) làm cut hai người đắt hơn cut một mặt.

### 1.3 Không được kết luận (chưa có bằng chứng)

- Model render sai vì prompt dài hay vì cameraMove: không biết.
- Cut ngắn 1,2 s có đọc được không: không biết (`minSplitSeconds` chưa render nào xác nhận, chính file ghim đã nói vậy).
- Cửa lặp: nguyên nhân dữ liệu F6 là *một* ứng viên, chưa phải kết luận.
- Câu "Inner state … out of 10" bị đọc thành hành động: không có bằng chứng.

---

## 2. Kiến trúc đề xuất (tận dụng luồng hiện có, không thêm stage, không thêm agent)

```
             hiện tại                                      đề xuất
STAGING   positions + design(5 câu tự do)      →   CẤP 1 SCENE DIRECTOR: design có cấu trúc nhẹ
                                                     turns / axis / setups / strategy / end
PLANS     mỗi cut tự chọn mọi thứ              →   CẤP 2 SHOT & EDITING: mỗi cut chọn một `setup`
                                                     của cảnh (hoặc "new"), ghi `purpose`, `turn`, `cutReason`
compiler  in từng trường cut                   →   CẤP 3 COMPILER: cameraPosition lấy từ set-up (một nguồn),
                                                     không in purpose/ý đồ
gates     kiểm hình thức rải rác               →   chỉ còn: ràng buộc nhóm A + hình thức của set-up/purpose
```

**Quyết định / thực thi / kiểm tra**

| Cấp | Ai quyết | Ở đâu | Ai thực thi | Ai kiểm |
| --- | --- | --- | --- | --- |
| 1 Scene Director | lead (đã có ở STAGING) | `scene-staging.json` → `design` mở rộng | tác giả đọc qua `_show-full` | code kiểm hình thức: `turn` thuộc beat của cảnh, set-up có vị trí, thẻ @ thật |
| 2 Shot & Editing | tác giả cảnh (đã có ở PLANS) | trường mới trong cut | compiler | gate: `setup` tồn tại, `purpose` có và nhắc một `turn` hoặc nêu rõ chức năng, `cutReason` có; **không đếm, không quota** |
| 3 Compiler | không quyết | `compiler.mjs` | — | test round-trip: vị trí máy trong prompt = vị trí của set-up |

### 2.1 Bốn thay đổi cốt lõi, có thể làm riêng và đo riêng

1. **Set-up của cảnh (giải F7, F6, phần của F8).** Lead viết vài set-up *một lần* ở STAGING (tên, vị trí máy, người/vật là chủ thể, nền thật sau chủ thể). Tác giả chọn set-up cho mỗi cut; compiler in `cameraPosition` từ set-up. Vị trí có đúng một nguồn, nên không thể hai câu mâu thuẫn. Rời set-up là một lựa chọn có tên (`setup: 'new'` + purpose).
2. **Chức năng và quan hệ của cut (giải F2, F4).** Ba trường ngắn: `purpose` (cut này làm gì cho người xem, một câu), `turn` (số beat chuyển biến mà cut phục vụ, nếu có), `cutReason` (vì sao cắt tới cut sau: hết câu thoại, phản ứng, tiết lộ, nối hành động, nối ánh mắt...). Đây thay cho hai gate "because", **không thêm gate đếm**; xóa `reasonReuseIssues` vì không còn câu "because" để dập khuôn.
3. **`design` có cấu trúc nhẹ (giải F1).** Thêm vào khối design hiện có: `turns` (danh sách `{ beat, change: thông tin | cảm xúc | quyền lực | quan hệ, what }`), `axis` (đường nối hai chủ thể chính và phía máy được đứng), `setups`, `strategy` (một đoạn: cảnh dựa vào cú rộng, mặt, hay chi tiết, vì sao), `end`. Hạn mỗi trường như hiện nay. Code kiểm hình thức, và `_show-full` in ra.
4. **Ranh giới segment (giải F3), làm sau cùng và chỉ nếu số đo cho thấy cần.** Giai đoạn a: công cụ chỉ **báo cáo** ranh giới nào rơi giữa lượt thoại / ngay trước một `turn`. Giai đoạn b (chỉ khi bạn duyệt): seed ưu tiên ngắt ở cuối lượt thoại hoặc ngay *trước* một turn trong dải 6–9 s. Giữ nguyên trần 9/10 s, 7 ảnh, định tuyến thoại. Cần dựng lại skeleton sau STAGING (seed là hàm thuần của input + ghim, nên dựng lại là khả thi), và phải quyết trước khi tác giả viết plan, như mọi thay đổi skeleton trước đây. Không thay toàn bộ bộ chia cut.

Không có trường nào kiểu "cỡ cảnh phải khác nhau", "phải có cận cảnh", "phải di chuyển".

### 2.2 Còn bảo toàn mọi thứ nhóm A

Định tuyến thoại, người nói trong khung lúc câu bắt đầu, nhép miệng, giới hạn thời lượng, 7 ảnh, khóa vị trí, frame-cast/cast-continuity/ots-identity (đúng người trong hình), prop-persistence, scene-presence: giữ nguyên, **chỉ đổi chỗ các gate này lấy dữ liệu**: nếu cut dùng set-up có danh sách người trong khung thì cast-continuity đọc từ đó (giảm câu "out of the frame" phải viết lại mỗi cut). Đây là bước 5 bên dưới, tùy chọn.

---

## 3. Xung đột luật và cách xử lý

Phân loại: **A** ràng buộc bắt buộc · **B** quyết định đạo diễn · **C** nguyên tắc tham khảo.

| # | Xung đột [CM trừ khi ghi] | Luật nào đúng | Xử lý |
| --- | --- | --- | --- |
| K1 | Người nói trong khung lúc câu bắt đầu (A) × cut-split mỗi người nói một cut × cast-continuity (cut trung/rộng liệt kê cả phòng) → hai người trong một khung đắt, mặt đơn rẻ → bám người nói | A đúng; hệ quả là thiên lệch | Giữ A. Set-up khai báo sẵn khung hai người (OTS, hai-shot) và ai nằm trong nó; gate đọc từ set-up. Kiểm lại bằng số đo F8 |
| K2 | `camera-motion` mục 1, 2 (phải có câu "because") × nguyên tắc "không quota" | Nguyên tắc đúng | Chuyển thành **C**: bỏ gate, thay bằng `purpose` bắt buộc (mọi cut có chức năng; cố định hay chuyển động đều phải có lý do kể chuyện) |
| K3 | Luật vị trí ≤ 30% (đã gỡ) × yêu cầu coverage nhất quán | Coverage nhất quán đúng | Đã gỡ. Set-up khuyến khích tái dùng |
| K4 | Skeleton khóa theo giây × ý đồ đạo diễn | Ý đồ đúng; skeleton là ràng buộc *thời lượng* (A) nhưng cách chia là **C** | Mục 2.1.4: báo cáo trước, ưu tiên điểm ngắt sau |
| K5 | `startState` (khóa vị trí, theo thẻ) × `composition`/`endHold` (câu chữ cut) mâu thuẫn một vị trí | Một nguồn đúng | Set-up + placement một nguồn; nếu giữ `mid-scene` thì chỉ như kiểm tra nhất quán. Quyết định ở mục 0 |
| K6 | `design.camera` ("cut đi ngược phải ghi note") × không code nào kiểm | Cần chọn | Thay bằng `setups` + `purpose` được kiểm hình thức |
| K7 | `cameraMove` ≥ 8 chữ, cut tối thiểu 1,2 s × cú máy cần ≥ ~3 s mới đọc được [GT] | chưa rõ | Giữ `cameraMove` (A: máy chuyển động phải nói điểm đầu/cuối vì render từng bỏ qua). Thời lượng tối thiểu của cú chuyển động là **C**: ghi trong hướng dẫn, không gate. [RD] |
| K8 | `view-geometry` "không lặp landmark mỗi cut" × `mid-scene`/set-up "dùng đúng chữ cũ" | Hai luật nói về hai thứ (landmark ở nền vs. vị trí máy) | Set-up giữ cả hai: vị trí máy dùng lại, nền thật ghi một lần trong set-up |
| K9 | Nhóm A hiện nằm lẫn trong cùng 25 mục brief với nhóm B/C | — | Tách AUTHOR-BRIEF thành "ràng buộc" (ngắn) và "hướng dẫn đạo diễn". Mục tiêu giảm ≥ 40% dung lượng, không mất ràng buộc A |

Nhóm **C** (không thành luật cứng): 30°, 180°, ưu tiên máy tĩnh/chuyển động, thời lượng shot 2–5 s, `minSplitSeconds` 1,2 s, quy tắc OTS. Đưa vào hướng dẫn; chỉ giữ gate khi vi phạm làm *sai dữ liệu* (ví dụ vị trí máy đảo trái/phải tự mâu thuẫn trong khung đã khai báo).

---

## 4. Mẫu dữ liệu

### 4.1 Ý đồ cảnh (STAGING, `scene-staging.json` → `design`; Spare Key S1)

```json
"design": {
  "audience": "Người xem biết Grant đã nói dối và chờ Nora nổ; cô không nổ. Họ phải thấy một người con gái bị đuổi khỏi nhà bởi người mà cô đang giữ cho sống.",
  "turns": [
    { "beat": 4,  "change": "quan hệ",  "what": "Ông nói cô đã đồng ý: từ người báo tin cô thành người chịu tội." },
    { "beat": 11, "change": "quyền lực", "what": "'I can lose a room': ông chọn con trai, lời cầu xin của cô hết chỗ." },
    { "beat": 16, "change": "quyền lực", "what": "'Okay': cô không cho ông chỗ nào để đẩy lại; người nhỏ đi là ông." }
  ],
  "reveal": "Khoảng cách giữa hai người trước; mặt ông chỉ khi ông ra lệnh; mặt cô được giữ lâu đúng lúc cô nhận cú đánh.",
  "axis": "Đường từ bàn (ông, lưng vào cửa sổ) tới quầy cuối bếp (cô). Máy ở một phía của đường này, không bao giờ ra sau bàn.",
  "setups": [
    { "id": "A", "shows": "cả phòng, khoảng cách", "position": "in the dining-room doorway at the end of the kitchen, at chest height, looking into the room along its length", "behind": "cô nhỏ ở cuối phòng; tủ gỗ sồi và tủ lạnh dọc tường phải" },
    { "id": "B", "shows": "mặt cô", "position": "on the table side of the kitchen at her eye level, looking down the room at her", "behind": "quầy và tủ gỗ sồi" },
    { "id": "C", "shows": "mặt ông", "position": "across the room from the table at his eye level, looking at him", "behind": "cửa sổ bếp tối" }
  ],
  "strategy": "Nền là cú rộng A giữ khoảng cách. Mặt chỉ vào khi có giá phải trả: ông khi ông phán, cô khi cô nhận. Các lượt thoại giữa không cần đổi góc mỗi câu.",
  "end": "Cô quay lưng với tủ lạnh, ông nhỏ ở bàn sau cô: hai người không nhìn nhau."
}
```

### 4.2 Kế hoạch shot (PLANS, thêm vào cut hiện có; trích segment 4–5)

```js
{ beats: [9,9], seconds: 4, size: 'wide', camera: 'static', setup: 'A',
  purpose: 'giữ khoảng cách trong khi ông trút lỗi lên cô; cô nhỏ và một mình, ông to hơn ở trung tâm',
  cutReason: 'câu thoại chưa hết nhưng mắt ông rời cô: người xem cần thấy phản ứng của cô',
  /* cameraPosition = lấy từ set-up A; không viết lại */ ... },
{ beats: [9,9], seconds: 2, size: 'close', camera: 'static', setup: 'B', continues: true,
  purpose: 'phản ứng: vết nứt đầu tiên của cô, giọng ông tiếp tục ngoài khung',
  cutReason: 'ông dứt câu; trở về cú rộng để thấy hệ quả giữa hai người' , ... },
{ beats: [11,12], turn: 11, seconds: 8, size: 'medium', camera: 'push-in', setup: 'B',
  cameraMove: 'starts ... and closes to her eyes as the room line lands',
  purpose: 'turn 11: cô nhận cú đánh. Giữ cú dài hết lượt thoại của ông, không cắt sang mặt ông',
  cutReason: 'hết đoạn, cảnh sau là ông không nhìn cô' , ... }
```
(Ví dụ chỉ để chỉ dạng dữ liệu. Chọn lựa cụ thể là của tác giả; không có chỉ tiêu.)

---

## 5. Kế hoạch thay đổi code, theo thứ tự

Mỗi bước nhỏ, có ghim riêng, phim không ghim vẫn giống từng byte (`compare-engine-ref.mjs`), bước sau chỉ làm khi bước trước qua.

| # | Việc | File | Đầu vào → đầu ra | Kiểm tra | Phụ thuộc |
| --- | --- | --- | --- | --- | --- |
| 0 | Chốt phần mục 0 (giữ/hoàn nguyên `mid-scene`), commit riêng | — | — | test cũ qua | bạn duyệt |
| 1 | **Công cụ đo** `tools/direction-metrics.mjs`, chỉ đọc, không ghim: vị trí khác nhau/cut, cut chỉ chứa người nói, ranh giới rơi giữa lượt thoại / trước turn, số câu "because", độ dài cut | `production-template/tools/` | `video-full/{input,plan}.json` → bảng | chạy lại đúng số liệu ở mục 1.2 | không |
| 2 | **Set-up + design có cấu trúc**: `design.turns/axis/setups/strategy/end` hợp lệ; `_show-full` in; ghim `source/scene-direction.json` | `scene-staging.mjs`, `_show-full.mjs`, `build-input.mjs`, template | `scene-staging.json` → `input.sceneDirection` | `direction-test` mở rộng; hình thức: turn thuộc beat của cảnh, set-up có position, thẻ @ thật | 1 |
| 3 | **Trường cut** `setup`, `purpose`, `turn?`, `cutReason`; compiler lấy `cameraPosition` từ set-up; gate hình thức; khi ghim bật, **tắt** gate "because", "same size because", `reasonReuse` | `gates.mjs`, `compiler.mjs`, `cameramotion.mjs`, author-brief | plan → prompt | test mới: prompt giống set-up từng chữ; phim cũ identical; selftest cập nhật mẫu | 2 |
| 4 | **Tách AUTHOR-BRIEF** thành ràng buộc (A) và hướng dẫn đạo diễn (B/C); xóa hướng dẫn mâu thuẫn | `author-brief.template.md`, `performance.md`, `SKILL.md`, `CLAUDE.md` | — | đếm: ≥ 40% ngắn hơn, mọi mục A còn nguyên | 3 |
| 5 | (Tùy chọn) cast-continuity / frame-cast đọc danh sách người của set-up | `gates.mjs` | set-up → gate | số câu "out of the frame" cần viết giảm; không đổi kết quả gate trên phim cũ | 3 |
| 6 | **Ranh giới segment**: a) báo cáo ranh giới xấu; b) (nếu duyệt) seed ưu tiên điểm ngắt theo `turns` | `planner.mjs`, `run-pipeline.mjs` | `turns` → seed | A/B riêng; skeleton đổi nên phải quyết trước khi viết plan | 2, 1 |
| 7 | Cập nhật zip, handoff | — | — | selftest | tất cả |

Không bước nào thêm stage hay agent: Cấp 1 nằm ở STAGING, Cấp 2 ở PLANS.

---

## 6. Phương án thử A/B

**Ba cảnh** của bản Spare Key, vì cùng kịch bản, cùng ảnh reference, đã có baseline:
1. **Di chuyển / tương tác môi trường / phát hiện đối tượng:** `EP01-S2` (điện thoại rung, cô băng qua bếp tới móc chìa, thấy băng dính SPARE).
2. **Đối thoại căng thẳng:** `EP01-S1` (bếp).
3. **Đối đầu và đảo chiều quyền lực:** `EP01-S3` (phòng ăn, cô nổ rồi ông chọn cô).

**Ba biến thể, chỉ khác khâu đạo diễn:**
- **V0** kế hoạch bạn đã render (13/14 vị trí, trước khi tôi sửa hôm nay). Còn nguyên trong git/scratchpad (`docs/baseline-2026-11-07/sc-EP01-S1.before.mjs`, `S3.before.mjs`).
- **V1** bản tôi viết lại hôm nay (ba set-up, bám người nói).
- **V2** viết bằng cơ chế mới sau bước 3 (cùng agent, cùng script, cùng pin ngoài pin mới).

**Kiểm trên file (không cần render, [CM] về thiết kế và nhất quán):** vị trí khác nhau/cut; tỉ lệ cut chỉ chứa người nói; ranh giới giữa lượt thoại; có cửa/vị trí mâu thuẫn không; mỗi cut có `purpose` nối được với một turn hoặc chức năng nêu rõ không; độ dài prompt.

**Kiểm bằng render [RD]:** mỗi prompt 2 lần sinh (mô hình không tất định). Để tiết kiệm, vòng đầu chỉ gen: S1 prompt 1–4, S2, S3 prompt 1–4 = 9 prompt × 3 biến thể × 2 = 54 lần. Bạn chấm *mù* (V0/V1/V2 xáo tên) theo bảng:

| Tiêu chí | Cách chấm |
| --- | --- |
| Hiểu không gian | Người xem vẽ lại được ai ở đâu? (có/không) |
| Hành động liên tục | Có lặp lại hành động đã xong (như vào cửa) không? |
| Góc máy có mục đích | Với mỗi cut: người chấm nói được cut để cho thấy gì? |
| Thứ tự tiết lộ | Thông tin quan trọng có tới đúng lúc không? |
| Cảm xúc/quyền lực | Điểm chuyển có "đọc được" ở hình không? |
| Cắt vô nghĩa / lặp góc / chuyển máy phi lý | đếm |
| Thực thi trong giới hạn model | nhân vật sai mặt/chỗ, hình lạ, thoại lệch |

**Tiêu chuẩn thành công (đề xuất):** V2 không tệ hơn V1 ở nhân vật/không gian/thoại (nhóm A), tốt hơn ở "mục đích" và "đảo quyền lực", và cửa lặp không còn. Nếu V2 chỉ bằng V1: giữ cơ chế gọn hơn vì ít luật hơn. Nếu V0 thắng V1/V2 về cảm xúc: giả thuyết của audit sai, dừng lại.

---

## 7. Cần bạn quyết trước khi tôi làm tiếp

1. (Đã xong) `mid-scene` đã gỡ.
2. Duyệt kiến trúc mục 2 (bốn thay đổi), có bỏ hay đổi thứ tự không? Đặc biệt mục 2.1.4 (ranh giới segment) chỉ báo cáo hay cho phép đổi seed?
3. Ba cảnh A/B và quy mô render vòng đầu (54 lần sinh) có chấp nhận được không?
4. Hai thay đổi trong phiên này (gỡ luật 30%, bản viết lại S1/S3) đã nằm trong cây làm việc, chưa commit: commit riêng hay để chờ?
