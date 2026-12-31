# S1–S4 vòng 2: kiểm nghiệm và tối ưu trước khi chạy toàn phim (08/12/2026)

Báo cáo này nối tiếp `docs/IMPLEMENTATION_FIRST_VIEW_CLARITY_20261207.md`. Bằng chứng nằm ở hai nơi:

```
explorer "D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\docs\evidence_first_view_20261208"
explorer "D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\t038-firstview"
```

- **`runs/t038-firstview`**: lượt chạy thử bằng runner thật.
  - Đầu vào: thiết kế r038 đã niêm phong, Ep1–5 và Ep18–21 viết bằng thẻ mới, các tập còn lại lấy từ bản cuối của r038.
  - Chỉ chạy bước 7 và bước 8.
  - DNA giữ như r038: BATCONG_QUABAO là DNA chính, HE_THONG đồng chi phối, DI_NANG và TRUNG_SINH hỗ trợ.
- **r038 gốc** không bị sửa.
- Chưa commit.

## 1. QC bỏ sót lỗi tiền đề: truy ra hai nguyên nhân

1. **Người kiểm biết thể loại trước khi đọc.** Trong lượt "người xem lần đầu", runner gửi kèm tên các DNA (có TRUNG_SINH) và nạp sẵn toàn văn DNA. Một người đọc đã biết là phim trùng sinh thì hiểu ngay câu "Last time…". Người xem mù không có gợi ý đó nên vẫn đọc cảnh là hồi tưởng.
2. **Chuẩn G6 chỉ hỏi có kênh hay không, không hỏi kênh đã tới người xem chưa.** QC cũ ghi nguyên văn "đúng kênh §6 ghi" rồi chấm là đã hiểu. Trong khi chính mục "Người xem lần đầu" của nó đã ghi rằng cảnh "đọc như hồi tưởng… phải tự ghép".

**Đã sửa:**
- **Runner** (`tools/run.py`, `tools/qc_only.py`): lượt đầu của bước 7 chỉ nạp `GENERAL_QC.md`, không có tên thể loại hay DNA. Tên thể loại và DNA được nạp ở lượt thứ hai. Test đơn vị khẳng định điều này.
- **`WORKFLOW.md` §4**: định nghĩa "người xem lần đầu" giờ nằm ở một chỗ duy nhất, kèm luật "Có kênh chưa phải đã tới". Một thông tin coi là đã tới khi, ở đúng tập thiết kế định, người xem không biết thể loại không còn giữ được cách hiểu khác hợp lý.
- **G6**: phán theo mục "Người xem lần đầu". Nếu ở đúng tập đó mục này còn ghi hai cách hiểu, hoặc ghi "phải tự ghép", thì thông tin chưa tới.
- **§0**: mục "Người xem lần đầu" phải ghi cả hai cách hiểu và tập nào loại được một trong hai.
- **Thẻ 01 mục 6**: mỗi kênh ghi thêm cách hiểu khác mà nó phải loại, nếu có.
- **Không ép giải thích sớm**: tiền đề nào thiết kế ghi là giữ lại đến tập trả vẫn là bí ẩn hợp lệ.

**Bằng chứng (runner thật):**
- Mục "Người xem lần đầu" của bước 7 ghi đúng hai cách hiểu: "(a) hồi tưởng… hay (b) được sống lại lần nữa… Ep2 loại được phần lớn, Ep3 loại hẳn".
- Bước 7 xếp lỗi này là R1 `phải sửa`.
- Bước 8 sửa: bỏ dòng "earlier", thêm "Young. Dry." và "I'm back. My wedding day.".
- Người xem mù xem bản đã sửa: ngay sau Ep1 đã trả lời "relived her way back to her wedding day". Trước khi sửa, người xem phải tới Ep3 mới chắc.

## 2. Độ dài và chi phí

| Hạng mục | Vòng 1 (07/12) | Hiện tại |
|---|---|---|
| Chữ thêm thực vào thẻ và chuẩn QC so với bản đã commit | khoảng 910 từ (đo lại đúng cách) | **965 từ** |
| Mục §6 của thiết kế | 2273 từ | **1967 từ** (bản gốc 734) |

**Về chữ thêm vào thẻ và chuẩn:**
- Đã gộp năm chỗ lặp định nghĩa "người xem lần đầu" (thẻ 01, thẻ 05, G6, §0, PERFORMANCE_MAP) thành một mục trong WORKFLOW §4; các chỗ khác chỉ trỏ tới đó.
- Tổng số chữ gần như không giảm, vì vòng này có thêm bốn luật mới: "có kênh chưa phải đã tới", ưu tiên nói ra với người khác, không nói trước khoản trả, và "chỉ nghĩ không tính là hành động".
- WORKFLOW.md được đọc ở mọi bước (+191 từ). Ước chừng thêm dưới 3k token cho mỗi lượt gọi, phần lớn đã nằm trong cache.

**Về §6:** dài thêm khoảng 1.2k từ, tức khoảng 2k token cho mỗi lần một bước đọc thiết kế.

**Chi phí bước 7–8 bằng runner, so với r038:**

| Bước | t038 thử | r038 |
|---|---|---|
| Bước 7 | $11,28 · 28 phút · đỉnh ngữ cảnh 650k | $12,89 · 20 phút · 517k |
| Sửa | $3,84 · 3 phút | $9,15 · 14 phút |
| Kiểm lại lần 1 | $6,27 · 11 phút · 771k | $2,04 · 3 phút |

- Lượt người xem lần đầu tách riêng làm bước 7 dài thêm khoảng 8 phút và đỉnh ngữ cảnh cao hơn. Đây là tác dụng phụ cần theo dõi khi chạy toàn phim.
- Chi phí các phép thử của vòng này, ngoài runner: khoảng 1.9 triệu token tác tử (mỗi người viết 240–270k, mỗi giám khảo 80–105k, mỗi người xem mù 60k).

## 3. Sức hút của Ep18–21

**Ba nguyên nhân làm bản thử trước yếu hơn:**
1. **Cảnh bị nén.** Lời giao việc thử của tôi bắt giữ đúng số phút trong bản chia tập (6.0), trong khi bản nháp cũ viết 8.0. Đây là lỗi của cách thử.
2. **Điều Nicole nhận ra bị đẩy vào giọng nội tâm**, thay vì nói với người khác.
3. **Giọng nội tâm nói trước điều cảnh sau sẽ tiết lộ** ("Delphine's.").

Ngoài ra còn một yếu tố gây nhiễu: các bản thử trước đã đọc `characters.md` bản V2.2 của chủ dự án, trong đó có sẵn mục "Inner voice (V2.2)".

**Đã sửa:**
- **Thẻ 05**: ở cảnh có người để nói, ưu tiên để điều nhân vật nhận ra hay quyết định thành hành động và lời nói với người đó. Giọng nội tâm vẫn được dùng, để thêm điều không thể nói ra. Không để một kênh nào nói trước khoản trả của cảnh sau.
- **Chuẩn QC**: phép kiểm vai trò nhân quả không tính điều nhân vật chỉ nghĩ là hành động; G7 ghi lỗi cho câu nói trước điều cảnh sau sẽ lật.

**Bằng chứng (viết lại sạch: thẻ hiện hành, hồ sơ nhân vật trước V2.2, §6 v3, thời lượng như runner thật cho phép):**
- **Ep18–21**: 0 câu giọng nội tâm, 7.1 phút.
  - Ep20: Nicole nói "That's not my walk… It's not even Brianna's." với luật sư.
  - Ở đồn: "Who else has that code, Detective?".
  - Giám khảo ẩn danh so với bản nháp cũ chọn **bản mới, độ tin thấp**. Bản mới hơn về: tính dễ hiểu, tính chủ động, mật độ giá trị, ít làm mềm xung đột. Bản cũ hơn về: cường độ cảm xúc, kể bằng hình, độ cuốn (nhẹ).
  - Vẫn còn một chỗ lộ sớm: câu "since 2019" của Nicole đi trước lời Delphine. Theo G7 mới, đây là lỗi QC phải bắt.
- **Ep1–5**: 9 câu giọng nội tâm, nhiều hơn bản bị nhiễm V2.2 (7 câu). Vậy mật độ V.O. đến từ thẻ chứ không từ V2.2.
  - Người xem mù không chê câu nào là thừa; ba câu "Last time…" ở Ep3 được xem là một mô-típ có chủ ý.
  - Riêng bản nháp này, Ep1 vẫn còn hơi lưỡng lự giữa hồi tưởng và sống lại. Muốn chắc ngay từ Ep1 thì phải nhờ vòng QC rồi sửa, như mục 1 đã chứng minh.
- **So bản cuối với bản cuối** (cả hai đã qua QC và sửa; bản mới vẫn là bản có nhiễm V2.2):
  - Ep1–5: bản mới hơn nhẹ, nhờ tiền đề rõ.
  - Ep18–21: bản cũ hơn, độ tin trung bình, vì Ep20 cũ chưa được sửa trong vòng ấy.
  - QC hẹp chạy với luật mới bắt được câu "The press line…" nói trước ở Ep18, và việc thiếu phản ứng khi được giải oan. Nhưng nó vẫn coi "Delphine's." là suy luận đáng giữ.

## 4. Chuỗi QC → sửa → QC lại bằng runner thật

- **QC phát hiện đúng lỗi:** 7 mục `phải sửa`.
  - Tiền đề Ep1.
  - Đồng hồ ông nội.
  - Câu "You told me…".
  - Luật màn hình ở Ep19.
  - 9 chỗ Map trích sai sau khi ghép.
  - Căn nhà của Delphine.
  - Hồ sơ của Kiara.
- **Bước sửa xử lý hết R1–R7.** Thời lượng 39,8/40 phút. Lint Map và lint cơ chế đều OK.
- **Không phát sinh lỗi mới:** kiểm lại kết luận "không làm mềm, không có mâu thuẫn mới", VERDICT Đạt, REQUIRED-OPEN 0. Vì không còn lỗi quan trọng, pipeline đã dừng sửa.
- **Người xem mù hiểu đúng sau sửa** (Ep1–3).
- **Runner dừng ở lint báo cáo kiểm lại, do lỗi dựng phép thử của tôi.** Tôi chép nguyên `.gate` của r038, nên lịch sử niêm phong cũ dùng trùng mã R1, R2, R13, R14, O12. Người kiểm không sửa báo cáo cho qua lint mà ghi STOP-REQUEST, tức là hành xử đúng. Lượt chạy thật mới tinh sẽ không gặp chuyện này.
- **QC chưa bắt hết lời thừa ở cỡ toàn phim.** G7 cỡ toàn phim chấm "mạnh" và bỏ qua 4–5 câu giọng nội tâm thừa mà QC hẹp và giám khảo đều chỉ ra. Lý do: chú ý bị loãng khi đọc 26 tập.

## 5. Người xem mù có nên vào pipeline sản xuất không

Đề xuất **không**. Người xem mù là công cụ kiểm nghiệm.
- Trong vận hành, lượt "người xem lần đầu" không biết thể loại ở bước 7 đã làm đúng việc này với giá $1,3 và 4 phút, và đã bắt được lỗi Ep1.
- Thêm một người xem mù cho toàn phim tốn khoảng 150k token cho mỗi phim, tức là thêm một công đoạn.
- Người xem mù vẫn đáng giữ để kiểm nghiệm sau mỗi lần đổi thẻ hoặc chuẩn.

## 6. File đổi trong vòng này

- `tools/run.py` và `tools/qc_only.py`: lượt người xem lần đầu không biết thể loại.
- `tests/test_tools.py`: thêm các kiểm định cho lượt đó.
- `workflow/WORKFLOW.md` §4: định nghĩa chung và luật "có kênh chưa phải đã tới".
- `workflow/qc/GENERAL_QC.md`: §0, G6, G7, phép kiểm 1.
- `workflow/stages/01-design.md`, `05-write.md`, `07-script-qc.md`, `PERFORMANCE_MAP.md`: trỏ về định nghĩa chung. Thẻ 05 có thêm luật ưu tiên nói ra và không nói trước.
- Lint thể loại OK. Ba bộ test OK.

## 7. Còn tồn tại

1. Lời thừa và lộ sớm do giọng nội tâm hay câu thoại chỉ được QC hẹp bắt chắc chắn. Ở cỡ toàn phim, đây là rủi ro còn mở.
2. Cường độ cảm xúc và kể bằng hình của bản sạch Ep18–21 vẫn kém nhẹ so với bản nháp cũ dài hơn.
3. Lượt `t038-firstview` có hai chỗ không sạch:
   - Ep1–5 và Ep18–21 trong lượt này là bản viết khi đã nhiễm V2.2.
   - Các tập khác là bản cuối của r038.
4. Chưa kiểm: toàn phim bằng thẻ mới, Ep6–17 và Ep22–26, video, diễn xuất, thời lượng thật. Người xem mù là AI.

## 8. Đề xuất về chạy toàn phim

Đủ điều kiện để chạy một phim mới hoàn toàn bằng runner, với các mốc kiểm sau:
- Bước 7 phải ghi được hai cách hiểu nếu có, và bắt được lỗi tiền đề.
- Không có giọng nội tâm nói trước khoản trả.
- Thời lượng nằm trong đích.
- Đo đỉnh ngữ cảnh và thời gian của bước 7.

Có hai lựa chọn phim:
- **Chạy lại r038 từ đầu:** so được trực tiếp với bản cũ và với bộ đáp án của người xem mù.
- **Chạy một IDEA mới:** tránh việc thiết kế và người viết đã "quen" phim này.

Quyết định thuộc về chủ dự án.
