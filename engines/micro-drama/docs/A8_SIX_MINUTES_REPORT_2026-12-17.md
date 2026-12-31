# Báo cáo A8: SIX MINUTES UNDER trên DNA V2 (thiết kế và kịch bản)

**A8 đã chốt** theo lệnh Owner, 17–18/12/2026. Mục tiêu nghiệm thu là **quy trình tạo kịch bản bằng DNA V2**. Phần thử Seedance (kế hoạch tám clip) đã bỏ; A8 dừng ở kịch bản. Tại thời điểm chốt, sáu manifest trong `genres_next/` còn `approved: false`. Chưa push.

## 1. Kết luận

**Kịch bản đạt. Quy trình V2 cho tín hiệu tốt ở khâu viết và kiểm kịch bản, nhưng chưa được coi là tự vận hành ổn định.**

| Hạng mục | Trạng thái | Căn cứ |
|---|---|---|
| Kịch bản `a8-six-minutes-r3-script2` | **Được chấp nhận về chất lượng** | Owner đọc trọn bản trước, đánh giá mạnh, mới, điện ảnh hơn rõ hai pilot P1/P2. Sau vòng sửa hẹp, Owner chấp nhận bản hiện hành |
| Writer A6.1 | **Tín hiệu tốt** | Hook, cơ chế, nhân vật phụ và cao trào được Owner khen. Writer vẫn tạo hai lỗi bắt buộc (R1, R7), đều sửa trong một vòng |
| Script QC | **Bắt được lỗi logic có giá trị** | R7: Noah buông cần bơm mà cửa vẫn tự khóa, phá nền của cao trào. Bằng chứng từ một phim |
| H1, H3 | **Đạt kỹ thuật** | H1 không còn dòng nào khâu sau không đọc được. H3 `verified: true` |
| Design QC | **Chưa đủ tin cậy** | Mở cổng khi còn hai điểm lớn ở Ep9–10 và Ep12–13. Cả hai lộ ra nhờ đọc mù và Owner |
| Chuẩn YPP về trẻ em | **Thiếu trong cổng kiểm** | Mateo 7 tuổi bị đe dọa tính mạng nhưng Cổng 3 ghi PASS (mục 4b) |
| Khả năng tự vận hành | **Chưa đạt** | Cần ba lần Owner can thiệp: `r2`, `r3`, vòng sửa hẹp |
| Bằng chứng video | **Không có** | Không thuộc mục tiêu nghiệm thu lần này |

**Ba điều giữ nguyên từ các quyết định trước:**
- Cổng OPEN của `r3` được giữ, không có `r4`. Kết quả sau khi Owner can thiệp không tính là năng lực tự phát hiện lỗi của QC V2.
- Suy luận thủy lực ngoài dữ kiện đã khóa không phải lỗi pipeline. Kết luận cũ của phiên điều phối về mốc giây 9 đã rút lại.
- Bảo lưu của A6 vẫn còn: khả năng QC phát hiện kịch bản hợp lý nhưng kém hút **chưa đạt**.

## 2. Các bản và nơi lưu

| Bản | Thư mục | Trạng thái |
|---|---|---|
| V1 (đối chứng) | `D:\MICRO_DRAMA_PROD_V1_20261215\runs\r046-six-minutes-under` | Đóng băng |
| V2 tiêu chuẩn | `D:\MICRO_DRAMA_A8_LAB_20261217\lab\runs\a8-six-minutes` | Thiết kế OPEN, chỉ đọc, hash khớp |
| `r2` | `...\lab\runs\a8-six-minutes-r2` | Thiết kế OPEN, chỉ đọc, hash khớp |
| `r3` | `...\lab\runs\a8-six-minutes-r3` | Thiết kế OPEN, chỉ đọc, hash khớp |
| Kịch bản từ `r3` | `...\lab\runs\a8-six-minutes-r3-script` | Hai cổng OPEN, chỉ đọc, hash khớp |
| **Kịch bản hiện hành** | `...\lab\runs\a8-six-minutes-r3-script2` | Hai cổng OPEN, có `handover.json`, chỉ đọc, hash khớp |

Hash bản hiện hành (SHA-256): `final script.md` `6ce5cf3f650ec765497821df3e374326c559ae4a888578210b3624ac19708a6a`; `characters.md` `56ab28640e6e99ec746c515e73ae8cab2866ad7584cec01bd77aad8a44f23efe`; `handover.json` `4f3b1da606464ff62fb34bc645acd968c833c0d5bf16cc151ff702c091b4a354`. Danh sách đủ 260 file: `D:\MICRO_DRAMA_A8_LAB_20261217\r3-script2.sha256`.

DNA: Sinh tồn V2.0 là chính, Dị năng V2.0 đồng chi phối, tình cảm không gắn DNA. Model mọi lượt: `claude-opus-5-5`, mức high.

## 3. Các vòng sửa thiết kế

| Vòng | Lệnh Owner | Kết quả |
|---|---|---|
| `r2` | Hiểu nhầm Ep9–10; lối thoát Ep12–13 | Noah nói dối "come back through; I'll seat it from here", nên Mara có căn cứ để hiểu nhầm. Ống còn 25 feet, có khí khoảng 15 giây, Noah cần khoảng 10 giây |
| `r3` | Các pha của cửa sổ khí (O9); gieo cú dội ở Ep4 (O10) | Ep4 cho thấy ngưỡng cửa vốn ngập bị rút trơ trong một hơi thở. Các pha: có khí, nước mỏng quay lại, Noah ra ở giây 10–11, đóng ở khoảng giây 15 |

Blueprint, IDEA, luật sáu phút, mười người sống và 14 tập không đổi. Diff `r2` → `r3`: `docs/A8_R3_DIFF_2026-12-17.diff`.

## 4. Writer và Script QC

Luồng đã chạy: Writer ba lô → Script QC → một vòng Fix → kiểm lại → xuất. Không có vòng ngoài chuẩn.

```
OPEN (script) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/script-recheck-1.md
```

**Cách đưa lời Owner vào.** Lời về Ep12–13 đi nguyên văn vào lượt viết Ep11–14 và lượt Fix. Lời về QC đi vào lượt thứ hai của người kiểm, sau khi nhận xét người xem lần đầu đã ghi xong. Không lượt nào mở V1, bài đọc mù hay nhận xét thủy lực của phiên điều phối.

**Hai lỗi bắt buộc, đều do Writer, đã sửa và kiểm lại:**

| Mã | Lỗi | Sửa |
|---|---|---|
| R7, Ep13 | Noah buông cần bơm khi cửa còn hở một foot, cửa tự đóng và khóa. Điều này phá luật "ai bơm thì ở lại", nền của cú lật và cao trào | Noah quay về phía bơm, bơm tới khi chốt khóa ăn rồi mới xuống miệng ống |
| R1, Ep8 | Người xem không rõ vì sao cần chuỗi gương và Luis đứng đâu | Mara thử bằng hộp phấn, chỉ thấy vài bậc thang; một câu thoại; mỗi người có chỗ đứng |

**Năm mục được kiểm:** O6 (độ dày Ep12–13), O11 (lời giải thích của Noah), O3 (Ep5), O4 (Ep7), O5 (Ep14). Cả năm `đã kiểm`. Hồ sơ `r3` chỉ chuyển tiếp chính thức O6 và O11; ba mục còn lại là NOTE về cảnh yếu của kiểm thiết kế, được thêm cho đủ năm theo lệnh. Năm mục chuyển tiếp của V1 không dùng, vì chúng thuộc các tập của V1.

**Khán giả có hiểu bằng hình không.** Người kiểm đọc như người xem lần đầu và theo được mọi chuỗi hành động chính, trừ chuỗi gương Ep8 (đã sửa thành R1). Ep12 cảnh 2 dày lời thuật nhưng theo được. Bản sau sửa được chính người kiểm ấy xem lại; chưa có người đọc mới.

**Còn lại, người kiểm ghi nhận và không sửa:**
- Ep14: nhóm ra từ cầu thang Grand dù đã leo lên phòng quạt ở Shaft 4; trang không nói lối nào.
- Ep1: lý do tàu đã phanh vẫn trượt phải tự suy ra.
- Ep2 và Ep5: cảm giác bị cắt giữa chừng.
- Ep14: "You owe me a mirror" không có cảnh mất gương.

**Nhận xét của phiên điều phối, không phải của người kiểm:**
- Script QC bắt được R7, một lỗi logic thật ở cao trào. Đây là bằng chứng tốt, nhưng chỉ từ một phim.
- Người kiểm tự ghi muốn lướt ở Ep12 cảnh 2 và thấy Ep2, Ep5 như nửa tập, rồi kết luận không cần sửa. Kiểu thấy chỗ yếu rồi giải thích cho qua này trùng với bảo lưu đã ghi khi khóa A6.

## 4b. Vòng sửa hẹp theo lệnh Owner (Mateo, Ep12)

Luồng: người kiểm đã ký ghi hai điểm của Owner thành R8, R9 `phải sửa` → một vòng Fix → kiểm lại. 29/29 đoạn đổi được đánh giá.

```
OPEN (script) · sealed: VERDICT Đạt · REQUIRED-OPEN 0 · BLOCKING none · report qc/script-recheck-3.md
```

- **R8, Mateo 21 tuổi.** Sửa ở Ep1, 3, 4, 5, 10, 11, 12, 14, `characters.md`, `script-header.md`. Anh vẫn không biết bơi.
- **Hệ quả phải đổi theo:** Lena từ 31 thành 46 tuổi; Mateo tan ca gần chỗ mẹ làm và chờ về cùng. `01-story-design.md` chỉ đổi dòng tuổi. Blueprint, kế hoạch tập và `mechanics.md` không đổi.
- **Hình sáu phút ở Ep3 đổi nội dung:** trước là Lena, nước ngang eo, nâng con lên cửa sổ; nay là hai người, nước tới cằm, Mateo nâng mẹ lên khoảng khí sát trần.
- **R9, Ep12.** Các pha nước và khí chuyển từ lời Mara sang hình trong hộp phấn. Câu về radio thành một cái lắc đầu. Ep12 còn 2,8 phút (trước 3,0). Số đếm của June và "ten seconds" giữ nguyên.
- **H1:** không có tiêu đề cảnh hay dòng thoại nào khâu video không đọc được; bộ đọc của Seedance nhận đủ 28/28 cảnh.
- **H3:** `handover.json` được hàm kiểm nguồn của Seedance xác nhận `verified: true` (chỉ đọc, chưa khởi tạo phim).

**Phát hiện A8: trẻ em bị đe dọa tính mạng đi qua mọi cổng.** Design QC có thấy. Báo cáo của nó ghi "Mateo 7 tuổi không biết bơi là lý do Lena đổi ý" và chấm Cổng 3 (YPP) là PASS, vì thẻ `03-design-check.md` ghi trẻ em "tự thân không phải lỗi" và cấm đề xuất làm mềm. Script QC được dặn không chấm lại ba cổng. Định hướng của Owner, không dùng trẻ em bị đe dọa tính mạng làm nguồn kích thích cảm xúc, không có trong thẻ kiểm nào. Đây trước hết là chuẩn bị thiếu, không phải người kiểm đọc sót. Thẻ chưa sửa; cần lệnh riêng.

## 5. Thời lượng

Ước tính từ số chữ: **30,4 phút**, so với đích 30. Các mốc: bản đầu 29,6; sau vòng Fix của Script QC 30,2; sau vòng sửa hẹp 30,4. Công cụ sai số khoảng 10% và không báo vượt. Phim có nhiều khoảng lặng và hành động dưới nước nên video thật có thể dài hơn. Theo Owner, chưa cắt trước; kiểm bằng table read hoặc bản dựng thô.

## 6. Chi phí (quy đổi API)

| Phần | Lượt gọi | Chi phí |
|---|---|---|
| Thiết kế V2 tiêu chuẩn | 10 | $11,55 |
| Hai lượt đọc mù | 2 | $1,84 |
| `r2` | 5 | $4,33 |
| `r3` | 5 | $3,88 |
| Writer, Script QC, Fix, xuất | 16 | $14,26 |
| Vòng sửa hẹp (Mateo, Ep12) | 5 | $4,59 |
| **Tổng A8** | **43** | **$40,46** |

Ba vòng Owner can thiệp tốn $12,80. Phần kịch bản chạy 43 phút, vòng sửa hẹp 10 phút. Phiên điều phối không được đo.

## 7. Giới hạn của bằng chứng

- **Một phim, một cặp DNA** (Sinh tồn và Dị năng). Không đủ để kết luận DNA V2 hơn hay kém DNA V1. V1 của phim này dừng ở thiết kế nên không có kịch bản để so.
- **Ở khâu thiết kế, hai người đọc mù đều nghiêng nhẹ về V1** khi so với V2 tiêu chuẩn, trước `r2` và `r3`. V1 hơn ở độ mới, cách dùng luật, cao trào và quan hệ Mara–Noah; V2 hơn ở sự chủ động của Mara và độ dày. Cặp này không cân: V1 làm tương tác và qua nhiều vòng sửa hơn. Chưa so lại sau can thiệp.
- **Chưa có người đọc mới** cho bản sau sửa; người kiểm lại chính là người đã đọc trước đó.
- **Thời lượng 30,4 phút là ước tính từ chữ.** Chưa có table read.
- **Chưa kiểm video và diễn xuất.** Kế hoạch tám clip đã hủy; `handover.json` chưa được lượt Seedance nào dùng.
- Phim chưa được ghi vào danh mục.

## 8. Đề xuất rollout kịch bản

**Lệnh của Owner sau khi đọc đề xuất (18/12/2026):** bổ sung đúng một nguyên tắc về người chưa thành niên vào cổng YPP hiện hữu, và bật cả sáu DNA V2 trên nhánh phát triển, giữ checkpoint V1, không push. Hai việc đó làm ở commit riêng, sau hồ sơ này. Phần dưới là nguyên văn đề xuất lúc trình.

### Quyết định 1. Có bổ sung một nguyên tắc YPP về trẻ em không?

**Đề nghị: có, một ngoại lệ đặt ngay trong Cổng 3 hiện có.** Không thêm cổng, bảng hay lượt gọi.

Lỗi nằm ở chính lời của thẻ: câu 3 cho qua khi yếu tố dễ tổn thương có vai trò nhân quả, và dòng cuối ghi trẻ em "tự thân không phải lỗi". Mateo có vai trò nhân quả thật, nên người kiểm chấm PASS là đúng thẻ. Sửa đúng một file, `workflow/stages/03-design-check.md`, hai chỗ:

| Chỗ | Hiện nay | Đề nghị |
|---|---|---|
| Câu 3 | "...hay chỉ được đưa vào để cưỡng ép cảm xúc?" | Thêm: "Ngoại lệ: dùng trẻ em bị đe dọa tính mạng làm nguồn kích thích cảm xúc là FAIL, kể cả khi có vai trò nhân quả." |
| Dòng cuối | "...bệnh tật, trẻ em, cái chết..." | "...bệnh tật, trẻ em (trừ ngoại lệ ở câu 3), cái chết..." |

- **Vì sao không trái nguyên tắc 7** (không biến đặc điểm phim test thành luật chung): đây là định hướng Owner đã đặt từ trước, phim này chỉ làm lộ chỗ thiếu.
- **Cần Owner duyệt đích danh** vì nó thu hẹp câu đã khóa ở A2: "Bệnh tật, trẻ em, cái chết... tự thân không phải lỗi".
- **Cách kiểm nếu duyệt:** một người kiểm mới chấm lại thiết kế `r3` trong bản chép, khi Mateo còn 7 tuổi. Phải ra FAIL ở Cổng 3. Khoảng $1–2, suy từ chi phí trung bình mỗi lượt thiết kế.
- **Chỗ còn hở:** Script QC không chấm lại ba cổng. Trẻ em gặp nguy do Writer tự thêm khi viết tập vẫn có thể lọt, và Owner phải để ý khi đọc bản cuối.

### Quyết định 2. Có dùng thử DNA V2 cho phim production tiếp theo không?

**Đề nghị: có, cho đúng một phim, và Owner đọc ở hai điểm thay vì chỉ bản cuối.** Lý do là thu bằng chứng trên phim thật, không phải vì V2 đã được chứng minh tốt hơn V1 (mục 7).

1. **Blueprint, tại cổng thiết kế.** Chỉ cần chạy tới cổng này rồi dừng (runner: `--until design`, như A8), không thêm công đoạn. Hai trong ba lần can thiệp của A8 là lỗi thiết kế mà Design QC cho qua. Chỉ đọc bản cuối thì lỗi loại này lộ ra sau khi đã viết đủ các tập (phần viết của A8 tốn $14,26).
2. **Kịch bản cuối,** trước khi giao khâu sau.

| Điều kiện | Đề nghị |
|---|---|
| Nơi chạy | Bản chép riêng trỏ tới V2, như A8. Repo chính giữ V1 và `approved: false` |
| Thứ tự | Chốt quyết định 1 trước khi phim bắt đầu |
| Chi phí dự kiến | Khoảng $26 nếu không có vòng ngoài chuẩn (A8: $11,55 thiết kế + $14,26 viết). Mỗi lần can thiệp của A8 thêm $3,9–4,6 |
| Đường lui | Phim không đạt thì làm lại bằng V1, tag `checkpoint-post-p4-20261215` |
| Điều cần ghi | Số lần Owner can thiệp, lỗi ở thiết kế hay ở viết, QC có tự thấy không |

Sau phim đó, Owner quyết một trong ba: bật V2, thử thêm một phim, hoặc quay lại sửa khâu thiết kế. Nếu Owner lại phải sửa một lỗi lớn ở Blueprint, tôi đề nghị chưa bật V2.

### Quyết định 3. Bật manifest và push

**Giữ nguyên, chưa làm.** Cả hai chờ lệnh riêng của Owner.
