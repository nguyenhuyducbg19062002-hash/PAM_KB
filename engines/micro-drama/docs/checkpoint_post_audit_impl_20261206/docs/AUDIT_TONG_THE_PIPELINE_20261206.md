# Audit tổng thể pipeline viết kịch bản GEPA Studio — 06/12/2026

Giai đoạn: chỉ audit và đề xuất. Không sửa code, DNA, thẻ bước. Không chạy phim mới.

## 0. Phạm vi và cách làm

**Nguồn đã đọc trực tiếp:**
- Repo: `WORKFLOW.md`, 9 thẻ bước, `GENERAL_QC.md`, `STATUS_AND_GATES.md`, `PERFORMANCE_MAP.md`.
- Công cụ: `tools/run.py` (prompt, preload, kiểm lại), `tools/gate.py` (hunk, trích dẫn), `tools/dna.py` (bảng nạp theo vai trò), adapter HE_THONG mục F.
- Lượt chạy r037: toàn bộ đầu ra, log JSONL trong `D:\MICRO_DRAMA_DNA_TEST_LOGS\r037-frozen-empire\`, 6 báo cáo QC.

**Phần giao cho 3 agent độc lập.** Tôi đã tự kiểm lại các điểm then chốt của từng phần.
- So gói DNA mới với bản đang nối.
- Đánh giá kịch bản r037 như một biên tập viên khó tính, không đọc REPORT.
- Phân tích token và chi phí từ log.

**Về handoff.** Tin nhắn không kèm file handoff. Tôi dùng `docs/p5/BAO_CAO_KIEM_NGHIEM_R037_20261205.md`, `docs/p5/BAO_CAO_SUA_LOI_P4_20261205.md` và ghi nhớ dự án làm bản tương đương. Nếu handoff thật có nhận định khác, cần đối chiếu lại.

**Mức tin cậy.** Mỗi vấn đề ghi một trong hai mức:
- **[xác minh]**: có bằng chứng trong mã, đầu ra hoặc log.
- **[giả thuyết]**: cần kiểm chứng bằng phim thử.

---

## 1. Kết luận chính

1. **Pipeline đang tối ưu cho "không sai", không tối ưu cho "đáng xem".** Mọi cơ chế ép buộc (cổng, trạng thái `phải sửa`, vòng sửa) chỉ kích hoạt khi có *lỗi*. Hệ quả:
   - Khai thác tiền đề yếu, phần thưởng nhỏ hơn lời hứa, cao trào thấp hơn giữa phim: tất cả đều thoát qua nhãn `lựa chọn sáng tạo`.
   - Vòng sửa được định nghĩa là "sửa tối thiểu", nên không bao giờ nâng cấp nội dung.
   - Kịch bản r037 qua cả hai cổng với điểm 85/100. Người đánh giá độc lập thấy tiền đề "đế chế" bị thu nhỏ, chỉ 3 khoảnh khắc "wow" của hệ thống được cho thấy trọn, và các điểm trả bị nén.
2. **Có một độ lệch có hệ thống về phía tiết chế cảm xúc.** Không quy tắc nào ra lệnh "làm mềm". Lệch đến từ chỗ khác:
   - Rất nhiều chốt chặn chống diễn lố / chống thắng dễ.
   - Trường `Don't play` chỉ phủ định.
   - Hồ sơ nhân vật chính kiểu "stoic".
   - Không có lực nào kéo về phía cường độ mà DNA đòi.
   - Bằng chứng: Map r037 có 13 dòng cấm "triumph / wonder / gloating / satisfaction" ở đúng các điểm trả, và cấm "collapse / caught or nervous" cho phản diện ở cảnh lật mặt. DNA BCQB lại đòi "biểu cảm chết lặng, sụp đổ của phản diện".
3. **QC bỏ lọt lỗi logic không phải vì thiếu luật.** Đã thêm luật hai lần (G4 người xem hoài nghi, G8 bảng đối chiếu đầy đủ), vậy mà r037 vẫn lọt 7 lỗ logic. Nguyên nhân nằm ở cấu trúc:
   - Người kiểm mang khoảng 200k token DNA và chuẩn kiểm, trong khi kịch bản chỉ chiếm khoảng 5% context.
   - Báo cáo phải điền hàng chục bảng tuân thủ.
   - Không ai theo dõi hệ quả của luật thế giới lên nhân vật qua nhiều tập.
4. **Gói DNA Visual mới chưa tích hợp được.**
   - 5/6 file được dựng lại trên bản *trước* đồng bộ 05/12, nhưng vẫn mang cùng số phiên bản.
   - Chỉ mục mục DNA vỡ ở SINH_TON_TAN_THE và TRUNG_SINH. Nhiều mã mà adapter dẫn tới (C1–C3, R1–R8, I.4) biến mất hoặc đổi nghĩa.
   - Việc này thuộc DNA, báo riêng ở §3. Nó chặn mọi bước tích hợp Visual.
5. **Chi phí thật của r037 khoảng $66, không phải $104.** Runner cộng số `total_cost_usd` cộng dồn của các phiên `--resume`.
   - Context đỉnh 610k gây vấn đề cho chất lượng hơn là cho tiền.
   - Giảm được khoảng 30% chi phí và đưa đỉnh context về khoảng 400k mà không chạm chiều sâu sáng tạo.
6. **Người viết đọc thiết kế của phim khác làm mẫu.** Ở bước 0–2 của r037, người viết đã Read `runs/p5-t3-qc4/01-story-design.md`, `mechanics.md` và `runs/p4-t3-…/02-episode-plan.md`. Nguy cơ rập khuôn, kéo theo lựa chọn và lỗi của phim trước.
7. **Bộ quy tắc phình theo kiểu vá.** Mỗi lỗi sau P4/P5 được sửa bằng thêm câu vào thẻ hoặc chuẩn kiểm.
   - Cùng một nguyên tắc ("không làm mềm khi sửa") được chép ở 5 nơi.
   - Thiết kế của r037 dài 14.400 từ, gấp gần 2 lần kịch bản (7.700 từ). Riêng phần `## DNA` dài khoảng 5.000 từ, được mọi bước sau đọc lại.

---

## 2. Các vấn đề

Mỗi vấn đề trình bày theo thứ tự: bằng chứng → lớp chịu trách nhiệm → nguyên nhân gốc → ảnh hưởng → phương án → giữ / sửa / thay / hợp nhất / bỏ → rủi ro và cách thử.

### V1. Không có cơ chế buộc khai thác tiền đề tới quy mô lời hứa (mục 3, 6)

**Bằng chứng [xác minh]**
- IDEA hứa "vượt xa công nghệ của thế giới cũ" và "vượt ngoài sức tưởng tượng". Trên trang có:
  - 2 lần nâng cấp, mỗi lần 1–2 câu (Ep8, Ep10).
  - Nhà kính chỉ có 2 dòng ON SCREEN.
  - Sáu công trình gói trong `ON SCREEN: "RESTORED: 6."` (Ep21).
- Thang leo bị ngược: khách sạn ở cao trào `RESTORE: 400` (Ep19), rẻ hơn nhà máy `1,500` (Ep13).
- Chính kế hoạch tập tự hãm: "pure building must not stretch" (`02-episode-plan.md` dòng K6).
- QC có thấy, nhưng đều xếp vào loại không phải sửa:
  - R12 (nhà kính 2 dòng) và R10 (module chủ đạo `DNA-03` không được diễn): `lựa chọn sáng tạo`.
  - Ở thiết kế, O13 và O15 cũng `lựa chọn sáng tạo`.
  - Kết luận QC: "đều sửa được bằng một câu/một nhịp".

**Lớp:** chuẩn trạng thái (`STATUS_AND_GATES.md` §1), `GENERAL_QC.md` §0 bước 4 và §5, thẻ 03/07, thẻ 04/08.

**Nguyên nhân gốc [xác minh trong văn bản quy tắc]**
- (a) `lựa chọn sáng tạo` chỉ cần "trả lời được người xem chờ gì, cảnh giữ mong chờ bằng gì". Tiêu chí này đo *có lực hút hay không*, không đo *trả có tương xứng lời hứa không*.
- (b) §5 điểm 5 "Không tạo vòng sửa vì người kiểm thích phong cách khác" và "sửa tối thiểu đúng tầng" khóa vòng sửa ở mức vá.
- (c) Không có câu hỏi nào so *quy mô* phần trả với từ ngữ lời hứa IDEA và DNA, hay so *đường leo thang* (cao trào ≥ giữa phim).
- (d) Thẻ 01 mục 2b đã có câu "tiền đề còn khai thác được hướng nào mạnh hơn mà chưa dùng?". Nhưng đó là tự kiểm của người viết; người kiểm không có tiêu chí tương ứng.

**Ảnh hưởng:** đây là nguyên nhân lớn nhất làm phim "đúng nhưng nhạt". Chi phí không tăng, nhưng giá trị mỗi đô la thấp.

**Phương án (dùng cấu trúc sẵn có, không thêm bảng)**
- Sổ tổn thất và mong chờ (§0 bước 3b) đã có cột `Mức trả`. Định nghĩa lại: phần trả *nhỏ hơn quy mô từ ngữ lời hứa* của IDEA hoặc cốt lõi DNA là `một phần`, và khoản thuộc lời hứa thì `phải sửa` (`Hụt: lời hứa`). Đây là thay tiêu chí, không thêm cột.
- G1 thêm một câu hỏi: đường cong phần thưởng của phim có leo không (cao trào lớn hơn hoặc khác về chất so với các lần trả trước)?
- Thu hẹp `lựa chọn sáng tạo`: không dùng cho điểm trả mà IDEA hay cốt lõi DNA hứa. Ở đó chỉ hỏi "đã trả đủ quy mô chưa".
- Thẻ 04/08: cho phép **nâng cấp chuỗi cảnh** khi `Hụt: lời hứa` (viết lại cụm, như thẻ 08 đã cho với lỗi cụm). Không giới hạn ở "một câu".

**Giữ / sửa / bỏ**
- Giữ: §5 chống làm nghèo sáng tạo.
- Sửa: định nghĩa `lựa chọn sáng tạo`, `Mức trả`.
- Bỏ: cách hiểu "sửa tối thiểu" khi lỗi là thiếu quy mô.

**Rủi ro:** người kiểm có thể đòi "to hơn" một cách máy móc, thêm spectacle rỗng.
- Chặn bằng cách giữ chuẩn "tác dụng, không đếm" và mốc so sánh là *từ ngữ lời hứa*, không phải khẩu vị.
- **Cách thử:** chạy lại bước 7 trên `draft-1` của r037 ba lần. Đạt khi R12, R10 và phần thưởng Ep19–21 thành `phải sửa`, và không có `phải sửa` mới đòi spectacle ở cảnh không mang lời hứa.

### V2. Lệch có hệ thống về phía tiết chế cảm xúc (mục 8)

**Bằng chứng [xác minh]**
- Map r037 có 44 dòng `Don't play`, trong đó 13 dòng cấm cảm xúc thưởng đúng ở điểm trả:
  - Ep7 "Don't play: wonder or a power fantasy" (lúc hệ thống thức tỉnh).
  - Ep13 "Don't play: wonder at the system".
  - Ep19, Ep21 "Don't play: triumph"; Ep20 "gloating, or relish in revenge"; Ep21 "satisfaction, or a lesson".
- Cho phản diện ở cảnh lật mặt: Ep18 "Don't play: caught or nervous", "Don't play: collapse — he hasn't given up".
- DNA nói ngược lại:
  - BCQB_V1.2 dòng 232: "Khắc họa biểu cảm chết lặng, sụp đổ của phản diện khi phát hiện chân tướng".
  - Dòng 18–19 bác bỏ kiểu nhân vật chính "Triệt tiêu cảm xúc… tước bỏ nó sẽ biến nhân vật chính thành kẻ ngạo mạn đáng ghét".
  - HE_THONG A3/A9 lấy "kinh ngạc, thỏa mãn" làm chức năng.
- Hồ sơ Marcus: "rage he never lets into his voice", "No speeches", "Never answers class with class".
- Người đánh giá độc lập thấy cùng một hiện tượng:
  - Marcus im ở các điểm trả: Ep12 "Marcus says nothing.", Ep20.
  - Phản ứng đám đông Ep18 chỉ "The murmur becomes a roar."
  - Kết cục của Dale, Brooke, Bowman diễn ra ngoài màn hình (Ep21).

**Lớp:** `PERFORMANCE_MAP.md` §1 và §3, thẻ 05, `GENERAL_QC.md` §1c, thẻ 01 phần nhân vật.

**Nguyên nhân gốc**
- (a) [xác minh] Ví dụ chuẩn trong spec dạy đúng mẫu này: "Don't play: defensive, or openly triumphant." (`PERFORMANCE_MAP.md` dòng 11).
- (b) [xác minh] `Don't play` là trường duy nhất về cách diễn và chỉ có chiều phủ định. Không có chỗ nói "cường độ này phải đến được với khán giả".
- (c) [xác minh] Các chốt chặn chỉ một chiều:
  - Chống diễn lố: Map §1, G6 "(quietly) không chứng minh ý nghĩa".
  - Chống thắng dễ: thẻ 05 "lực cản phản ứng lại… không chịu thua sau một câu".
  - Không có chốt chiều ngược lại ở điểm trả: phản diện sụp, nhân chứng chết lặng, cảm giác quyền lực.
- (d) [xác minh] §1c chỉ kiểm Map có lấn sang *biểu hiện* không. Không kiểm Map có *phủ định cảm xúc mà DNA đòi* không.
- (e) [giả thuyết] Model mặc định thích "understatement có phẩm giá", và pipeline không có lực đối trọng.

**Ảnh hưởng:** trực tiếp làm giảm cảm giác hả hê, chiến thắng, quyền lực, tức đúng sản phẩm cảm xúc của BCQB và HE_THONG.

**Phương án**
- Thay ví dụ ở `PERFORMANCE_MAP.md` §1 bằng một ví dụ không phủ định cảm xúc chiến thắng.
- Thêm một luật vào chính §3 (không thêm trường): ở beat mang khoản trả của DNA, `Don't play` chỉ được loại một *cách diễn sai* (ví dụ "triumph *bằng lời nói*"), không được loại *cảm xúc* mà DNA đòi.
- §1c thêm một điểm: Map hoặc hồ sơ phủ định cảm xúc của DNA ở điểm trả → `phải sửa` (`Hụt: <mục DNA>`).
- Thẻ 01 thêm một câu tự hỏi: tính cách nhân vật chính có cho phép cảm xúc trả thưởng mà DNA hứa đến được khán giả không, qua chính họ hoặc qua người chứng kiến?
- Ở điểm trả, phản ứng của phản diện và nhân chứng phải đủ chỗ trên trang. G3 và §1b đã có ý này; cần nêu rõ.

**Giữ / sửa / bỏ**
- Giữ: Map không chỉ đạo biểu hiện; G6.
- Sửa: ví dụ, luật `Don't play`, §1c.

**Rủi ro:** quay về diễn lố, thoại gào thét.
- Chặn bằng cách giữ nguyên cấm chỉ dẫn nét mặt và giọng.
- **Cách thử:** chạy lại bước 5 cho Ep7, 18, 19 của r037 với thiết kế cũ. So số `Don't play` phủ định cảm xúc DNA (mục tiêu 0) và đọc mù A/B với người đánh giá độc lập.

### V3. Cơ chế đặc biệt bị thiết kế thành phòng thủ thụ động (mục 2)

**Bằng chứng [xác minh]**
- Thiết kế tự đặt giới hạn: "Marcus never uses the Ledger to hurt anyone and never cuts the hotel's heat" (`01-story-design.md` dòng 210).
- Ba cổng chồng nhau: chẩn đoán đúng, đủ Salvage, ngủ đông khi bị cưỡng đoạt.
- Luật ngủ đông phạt phe Marcus trước (Ep11).
- Mô thức "bác → tìm sổ → nhận" lặp 2 lần; công thức chẩn đoán "Built to… died of…" lặp 6 lần.
- Không có tiến cấp kỹ năng. Giọng SYSTEM chỉ có "Restoring."
- `Considered and dropped` loại đúng các hướng mạnh nhất (đóng băng phòng Preston, …) vì lý do đạo đức.

**Lớp:** thẻ 01 mục 2b, khung `mechanics.md`, `GENERAL_QC.md` §2.

**Nguyên nhân gốc [xác minh]**
- Thẻ 01 cấm "giới hạn chỉ để làm yếu" nhưng chỉ kiểm theo *từng giới hạn*: mỗi giới hạn có nhãn `purpose:` là qua. Không ai hỏi *tổng* các giới hạn có biến cơ chế thành bị động không.
- `Roadmap` là tùy chọn. Không có câu hỏi nào về đường phát triển (kỹ năng mới, biến hình, quy mô) khi IDEA hứa "từng bước sở hữu".
- Cột "New vs earlier uses" chỉ đòi *khác*, không đòi *lớn hơn / sâu hơn* ở cao trào.

**Phương án (sửa câu hỏi, không thêm bảng)**
- §2 của GENERAL_QC và thẻ 03 thêm hai phép thử:
  - Tổng hệ giới hạn có buộc nhân vật chính chỉ phản ứng mà không chủ động thắng ở cụm quyết định không?
  - IDEA hứa phát triển thì bản đồ khai thác có leo về quy mô và độ mới tới cao trào không?
- Khung `mechanics.md`: đổi tên cột "New vs earlier uses" thành "Bigger / deeper / new vs earlier". Vẫn một cột.
- Visual của HE_THONG (X.2 "khả năng tiềm ẩn thành khả năng thật", X.3 "chứng minh giá trị bằng thành quả") và DI_NANG (X) là nguồn chuẩn cho phép thử này khi đã tích hợp (V4).

**Rủi ro:** quá đà thành "power fantasy" không còn sức ép.
- Chặn bằng HE_THONG `0.4`, `A8` (giữ ma sát có chức năng).
- **Cách thử:** chạy lại bước 1–3 với IDEA r037. Kiểm có ≥1 nấc phát triển thấy được mỗi cụm, cao trào có quy mô lớn nhất, và người kiểm bước 3 không đóng mục bằng nhãn.

### V4. Tích hợp Visual Storytelling (mục 4)

**Bằng chứng [xác minh]**
- 34 chức năng Visual không phải một danh sách chung. Đó là tổng 6 + 5 + 5 + 5 + 7 + 6 của từng DNA.
- Tất cả đặt dạng **thực đơn tùy chọn**, ví dụ BCQB: "hướng khai thác mở, không phải sáu cảnh, sáu bước tuần tự"; TS: "không phải quy tắc quay phim".
- Không chỉ đạo góc máy hay vi biểu cảm, nên không trùng chức năng với Performance Map. Map ghi *ý nghĩa cho người diễn*; Visual ghi *sự kiện và kết quả khán giả thấy*.
- Với bảng nạp hiện tại, Visual **không tới người viết** ở 5 DNA:
  - Bước viết chỉ nhận adapter và `bind`. `DEFAULT_ROLE_LOAD` đồng chi phối có `"write": []`.
  - Chỉ BCQB ở vai trò chính tới được, vì nạp toàn văn ở `load_at.write`.
- Xung đột thật với công cụ: thước đo thời lượng tính "chữ hành động ÷ 200", nên vòng sửa R7 của r037 cắt đúng chi tiết hình ảnh:
  - Ep19 bỏ "Frost slides off the walls in sheets".
  - Ep8 bỏ "wheels fold".
  - Kiểm làm mềm không soi phần hình ảnh của khoản trả.

**Lớp:** manifest và adapter (đường nạp), thẻ 01/02/05/08, G6, `tools/estimate_runtime.py`.

**Phương án (không schema riêng, không checklist)**
1. **Sau khi gói DNA được dựng lại (§3).** Sinh lại chỉ mục và đưa các mục Visual vào đường nạp sẵn có:
   - Thiết kế chọn mục Visual cần cho phim trong `DNA-USE`, như mọi module.
   - Cột `DNA (mục)` của bảng tập gắn chúng vào đúng tập mang khoản trả.
   - `bind` tự dán nguyên văn cho người viết.
   - Không đưa Visual vào `bind_always`: tránh 34 mục mỗi lô và tránh biến thành checklist.
2. **`mechanics.md`.** Bảng "Form and manifestation" đã có cột "What the audience sees". Mở rộng phạm vi sang *thành quả* của từng `X#`: khán giả thấy kết quả gì, không chỉ hình dạng. Không thêm cột.
3. **G6.** Thêm một câu: giá trị thể loại ở điểm trả có chuyển thành sự kiện và kết quả nhìn thấy không, hay chỉ ở ON SCREEN, thoại hoặc tóm tắt? Đối chiếu với mục Visual mà phim đã chọn. Chỉ ON SCREEN ở khoản trả thuộc lời hứa → `một phần` (nối với V1).
4. **Cắt thời lượng (thẻ 08 mục 4, `STATUS_AND_GATES` §4).** Thứ tự cắt: lời giải thích và thoại thừa → cảnh cầu nối → mô tả không mang khoản trả. **Không** cắt hình ảnh của khoản trả thuộc lời hứa. Kiểm làm mềm thêm câu hỏi đó.

**Giữ / sửa / bỏ**
- Giữ: Performance Map tách khỏi Visual.
- Sửa: đường nạp, G6, thứ tự cắt.
- Không tạo: schema Visual, bảng Visual trong báo cáo QC.

**Rủi ro:** người viết rải mục Visual cho đủ.
- Chặn bằng `lint-use` (mã phải tới tập) cộng nguyên tắc chấm tác dụng.
- **Cách thử:** prompt byte-compare cho phim một DNA (không đổi khi không chọn Visual); một phim HE_THONG chính có chọn X.3 và kiểm bind tới đúng tập.

### V5. QC vẫn bỏ lọt lỗi logic và continuity (mục 5)

**Bằng chứng [xác minh]**

Người đánh giá độc lập tìm thấy 7 lỗ mà cả 4 báo cáo QC đều lọt:
- Preston sống từ Ngày 16 đến Ngày 40 ở −62 đến −74°F, không dầu, không ăn, trái quy luật M2 về một đêm ngoài trời.
- Rosa ở ngoài khoảng 36 giờ ở −38°F (Ep8→9).
- Không ai chiếm nhà kính dù khách sạn đang ăn 1/8 khẩu phần.
- Preston lặp đúng sai lầm cưỡng đoạt sau khi Dale báo "Like a switch".
- Chẩn đoán khách sạn "Lost its steam" thừa, vì hơi nước đã vào từ Ep14 và Ep18.
- "Lật" 11 thùng dầu mà Marcus đã biết từ Ep9 và Ep13.
- Ep11 Marcus tự lộ luật mà Ep9 nói phải giữ kín; QC còn đưa câu này vào Keep.

Lịch sử cùng loại: P5 cho T3 lọt 4/4 lần lỗi lộ trình Anoka. Hai lần đã sửa bằng thêm luật (G4, G8), vậy mà G8 đã ghi rõ phải theo "ai đi lại, sống sót… lúc nào trong điều kiện quy luật giới hạn", và vẫn lọt.

**Lớp:** kiến trúc bước 3 và bước 7 (một người kiểm làm mọi việc), không phải câu chữ của chuẩn.

**Nguyên nhân gốc**
- (a) [xác minh] Phân bổ context ở người kiểm bước 7:
  - DNA và chuẩn kiểm khoảng 202k token (33%).
  - Kịch bản khoảng 15k (khoảng 5%).
  - Output của chính nó khoảng 140k.
- (b) [xác minh] Báo cáo dài 14.769 từ, gấp 1,9 lần kịch bản. Phần lớn là bảng tuân thủ: Sổ tổn thất 2.037 từ, bảng phát hiện 2.221, bảng DNA BCQB 1.570, cộng ba lớp 2 của ba DNA kia.
- (c) [giả thuyết, cần thử] Suy luận nhân quả qua nhiều tập cần một lượt đọc chỉ làm việc đó. Hiện nó cạnh tranh với khoảng 30 nhiệm vụ điền bảng.
- (d) [xác minh] Không có nguồn theo dõi trạng thái *nhân vật × luật thế giới* theo ngày:
  - Bảng `State` của mechanics chỉ theo dõi cơ chế.
  - `EXIT` của Map chỉ theo dõi tâm lý.
  - `Facts to preserve` chỉ có dữ kiện tĩnh.

**Phương án**
- **Tách vai, không thêm vòng.** Lượt QC ở bước 7 (và bước 3) do hai người kiểm mới chạy song song với tải nạp tách rời.
  - **Người kiểm logic:** kịch bản, `Facts`, `mechanics.md`, `characters.md`, bảng tập. Không DNA, không lớp 2. Context khoảng 60–80k. Làm G4, G8, sổ "ai biết gì", trạng thái theo ngày.
  - **Người kiểm sức hút và DNA:** như hiện tại nhưng bỏ G8 chi tiết.
  - `gate.py` niêm phong hai báo cáo cùng họ. Bảng phát hiện dùng hai dải mã (Rx, Lx). Đây là một lượt gọi thêm, nhưng tổng token gần như bằng, vì người kiểm logic nhẹ và người kiểm DNA bớt việc.
- **Hợp nhất nguồn trạng thái.** Trong `Facts to preserve` của thiết kế, có một bảng "World rule → who is exposed, when" cho các luật chết người hoặc giới hạn. Thay thế phần G8 dạng văn xuôi, không thêm file.
- **Không thêm luật mới vào GENERAL_QC cho logic.** Lịch sử cho thấy luật thêm không có tác dụng.

**Rủi ro:** hai người kiểm cùng một họ có thể chồng mã; gate phải gộp.
- **Cách thử:** dựng **bộ lỗi chuẩn** gồm 7 lỗ của r037, 4 lỗi đã biết của T3, và các lỗi P4. Chạy bước 7 hiện tại và bước 7 tách vai, mỗi bên 3 lần, trên đúng các draft đó, rồi so tỉ lệ bắt và độ dao động. Chỉ áp khi tỉ lệ bắt tăng rõ.

### V6. QC thiên về tuân thủ cấu trúc (mục 6)

**Bằng chứng [xác minh]**
- Điểm 85/100 và Keep gần như toàn câu đối xứng hoặc hạt giống (chìa khóa, VALUE: 0). Không mục nào về cảnh tượng của hệ thống.
- Bốn lỗi `phải sửa` của QC đều là nhân quả hoặc thời lượng. Không lỗi nào về sức hút.
- Adapter mục F (ví dụ HE_THONG) dạy người kiểm *tách vế* theo "hoặc", "không buộc", tức đọc DNA như văn bản luật.
- Mỗi DNA một lớp 2 riêng, nên báo cáo lặp bảng theo số DNA.
- Riêng format đã gây 2 lần kiểm lại thiết kế (recheck-2: trích dẫn chưa đủ 3 từ; recheck-3: lỗi do chính recheck-2 sinh ra), tốn khoảng 23 phút.

**Lớp:** `GENERAL_QC.md` §0–§1, adapter F, thẻ 03/07, định dạng của `gate.py`.

**Nguyên nhân gốc [xác minh]**
- Báo cáo QC được thiết kế để *công cụ kiểm được* (bảng, mã, trích ≥3 từ), nên phần lớn công sức của người kiểm đổ vào phần công cụ đọc.
- Không có phần nào bắt người kiểm xếp hạng vấn đề theo tác động lên người xem trước khi điền bảng.

**Phương án**
- **Đảo thứ tự báo cáo.**
  - Mở đầu là `## Trải nghiệm người xem`: 3–5 vấn đề lớn nhất xếp theo tác động, gồm cả thiếu quy mô (V1) và cường độ (V2), mỗi vấn đề có mã.
  - Các bảng còn lại chuyển sang **báo cáo theo ngoại lệ**: chỉ ghi dòng `một phần`/`thiếu`/`lệch`. Dòng `đủ` chỉ cần liệt kê mã.
- **Hợp nhất lớp 2** của mọi DNA thành **một bảng DNA** (cột DNA / vai trò) thay cho một phần cho mỗi DNA. Phần riêng chỉ còn khi DNA có chuẩn QC lớp 2 riêng (BCQB).
- **Bỏ thang 100 điểm** nếu nó không được dùng ra quyết định. Nó tạo cảm giác "đạt" sai.
- **Tự kiểm định dạng:** cho người kiểm chạy `gate.py` ở chế độ chỉ đọc (validate báo cáo nháp) trước khi kết thúc lượt. Loại hẳn vòng kiểm lại chỉ vì định dạng.

**Giữ / sửa / bỏ**
- Giữ: bảng phát hiện, khối Gate, `Hụt:`/`Tác dụng phụ:`, đọc tự khai sau.
- Hợp nhất: lớp 2 nhiều DNA.
- Sửa: thứ tự báo cáo, quy tắc liệt kê.
- Bỏ: liệt kê dòng `đủ`, điểm tổng (nếu chủ dự án đồng ý).

**Rủi ro:** báo cáo theo ngoại lệ có thể che việc người kiểm không kiểm.
- Chặn bằng `READ-COVERAGE` và danh sách mã đã kiểm.
- **Cách thử:** chạy lại bước 7 trên r037; so độ dài báo cáo, số `phải sửa` về sức hút, và tỉ lệ bắt bộ lỗi chuẩn (V5).

### V7. Performance Map dài, trùng kịch bản, không gọn lại khi sửa (mục 7)

**Bằng chứng [xác minh]**
- Map r037 dài 7.345 từ, gần bằng kịch bản (7.709). Nội dung chiếm 74%, trong khi ngưỡng mềm là 35%. Các phim trước: r035 42%, r036 52%.
- Có 21 khối vượt 120 từ.
- Vòng sửa cắt kịch bản nhưng không cắt Map (67% → 74%).
- §1c ghi "Map dài hơn cần nhưng đúng → ghi nhận, không phải lỗi", nên R9 thành `lựa chọn sáng tạo`.

**Nguyên nhân gốc**
- (a) [xác minh] Ngưỡng mềm không có lực thi hành nào. Chủ dự án đã quyết giữ ngưỡng mềm "cho tới khi có dữ liệu cả phim"; nay đã có 3 phim.
- (b) [xác minh] Mọi cảnh phải có Map hoặc `No map`, beat phải có `Basis`, nên chi phí định dạng cao.
- (c) [giả thuyết] Người viết viết Map trong cùng lượt với tập, nên có xu hướng giải thích lại cảnh mình vừa viết.

**Phương án**
- Dùng dữ liệu 3 phim để chuyển ngưỡng khối thành **lỗi lint có ngoại lệ khai báo**: khối quá ~150 từ nội dung phải có `WHY` chứa 3 (chuyển quyền lực) hoặc là cao trào; còn lại lint báo lỗi. Đây là quyết định của chủ dự án.
- Thẻ 08 mục 5b: cắt cảnh thì cắt Map của cảnh đó.
- `EXIT` chỉ ghi khi cảnh sau *khác* người hoặc khác tập.
- Giữ nguyên chức năng ý nghĩa diễn xuất, `HIDDEN FROM VIEWER`, luật `Basis`.
- Không gộp Map vào Visual.

**Rủi ro:** mất beat cần thiết ở cảnh khó.
- **Cách thử:** chạy `perfmap.py report` trên r035–r037 với ngưỡng mới, đếm khối bị chặn, rồi cho người kiểm đọc mẫu 10 khối bị cắt.

### V8. Context và chi phí (mục 9)

**Bằng chứng [xác minh]**

Con số chi phí sai:
- `tools/run.py` dòng 321 và `tools/cost_report.py` dòng 66 cộng thẳng `total_cost_usd` cho từng lượt. Với phiên `--resume`, số này là số **cộng dồn của cả phiên**.
- Các lượt kiểm lại nhỏ được báo $6,73 / $7,32 / $7,90, thực tế khoảng $0,6–1,4 mỗi lượt.
- Agent tính lại theo usage riêng của từng lượt ra khoảng **$66**.
- Lưu ý: đơn giá do agent suy ra từ các lượt phiên mới. Cần đối chiếu với hóa đơn.

Các khoản trùng lặp đo được:
- Đoạn `bind` của BCQB trùng nguyên văn với DNA BCQB đã nạp toàn văn, khoảng 80k token qua 6 lượt.
- Chỉ mục mục DNA 23 KB được dán ở 5 lượt dù DNA đã nạp toàn văn.
- `01-story-design.md` 82 KB được đọc ở 10 lượt; trong đó khoảng 29 KB là `## DNA` tiếng Việt, không dùng cho việc viết.
- `00-intake.md` 24 KB, phần lớn là phân tích vai trò, được đọc ở mọi lô viết.
- Bước sửa thiết kế dùng mô hình Write 127 KB bản sao lưu.
- Bước 7 Write báo cáo 84 KB hai lần.

Thành phần chi phí:
- Cache ghi khoảng 47%, output khoảng 27%, cache đọc khoảng 25%.
- Preload là cần thiết theo chính sách r022. Phí riêng của cơ chế chỉ khoảng $0,4; khoản lớn là giá của việc *bắt nạp toàn văn*.

**Lớp:** `tools/run.py`, `tools/dna.py` (bảng nạp), `tools/cost_report.py`, thẻ 04 và 05.

**Phương án, xếp theo rủi ro**
- **Rủi ro 0:**
  - Sửa cách tính chi phí: lấy chênh lệch giữa các lượt của cùng phiên.
  - Bỏ `bind` của DNA đã nạp toàn văn ở cùng lượt.
  - Bỏ chỉ mục khi DNA đã nạp toàn văn.
  - Runner tự sao lưu bằng `shutil` thay cho mô hình Write.
  - Bỏ catalog ở bước 7, vì việc tự xếp vai trò đã làm ở bước 3; nếu vẫn muốn bước 7 tự xếp thì giữ.
- **Rủi ro thấp:**
  - Tách `## DNA` của thiết kế ra khỏi phần người viết phải đọc mỗi lô. Người viết đã nhận nguyên văn qua `bind`, nên chỉ cần dòng `DNA-USE` và bảng phối hợp.
  - Người viết không đọc phần phân tích vai trò của `00-intake.md`.
  - Effort medium cho s9 và các lượt kiểm có phạm vi.
- **Rủi ro trung bình (cần chủ dự án quyết):**
  - Bước sửa thiết kế nạp theo mã lỗi thay cho toàn bộ tải bước 1 (`run.py` dòng 165–170).
  - Người kiểm logic không nạp DNA (V5).
  - Lô viết 7 tập.
- **Ước tính:** khoảng 12–15% chi phí với nhóm rủi ro thấp; khoảng 30% và đỉnh context khoảng 400k khi thêm nhóm trung bình.

**Không làm:** cắt DNA toàn văn ở bước thiết kế và người kiểm DNA. Đó là chiều sâu sáng tạo.

**Cách thử:**
- Prompt byte-compare (đã có tiền lệ, scratch `cmp_prompts.py`).
- Chạy lại `--until design` cùng IDEA r037; so chi phí đã sửa cách tính và chất lượng thiết kế bằng người kiểm mù.

### V9. Người viết đọc phim khác làm mẫu (mục 3, 10)

**Bằng chứng [xác minh]**
- Log `s1-design.jsonl` Read `runs\p5-t3-qc4\01-story-design.md` và `mechanics.md`.
- `s0-intake.jsonl` Read `runs\p4-t3-tanthe-trungsinh\00-intake.md`.
- `s2-plan.jsonl` Read `runs\p4-t3-…\02-episode-plan.md`.
- P4-T3 cũng là truyện sinh tồn giá lạnh, cũng có lỗi nhiệt độ.

**Lớp:** runner (thư mục làm việc là gốc repo, không giới hạn đọc) và độ phức tạp định dạng (model tìm mẫu để điền `DNA-USE`, mechanics).

**Ảnh hưởng [giả thuyết]:** rập khuôn cấu trúc, lối giải và cả lỗi; giảm độ đa dạng giữa các phim.

**Phương án:**
- Runner cấm đọc `runs/` ngoài lượt chạy hiện tại (quyền công cụ của lượt gọi headless).
- Định dạng nào khó đến mức cần mẫu thì đưa một ví dụ ngắn, trung tính vào chính thẻ bước.

**Cách thử:** grep log sau phim thử (0 lần Read `runs/` khác).

### V10. Kiến trúc và thẩm quyền: quy tắc chồng lấn, đẩy việc về chủ dự án (mục 10)

**Bằng chứng [xác minh]**
- "Không làm mềm khi sửa" có ở `GENERAL_QC` §5, `STATUS_AND_GATES` §4, thẻ 04 mục 3, thẻ 08 mục 3, adapter F.5. "Sửa logic: hành động trước, quy tắc sau" có ở 4 nơi.
- Luật dừng hỏi chủ dự án:
  - Mỗi `phải sửa` còn mở sau vòng của nó → dừng.
  - Mọi `cần xác minh` → dừng; quy định này áp cả cho câu hỏi cách đọc DNA ("không rõ một vế là bắt buộc hay ví dụ → `cần xác minh`, quyết định chủ dự án").
  - Lượt kiểm không tiến triển → dừng.
- Đọc DNA "như văn bản của nó; không diễn giải khác" cộng quy tắc tách vế khiến người kiểm phải hỏi chủ dự án về câu chữ, thay vì tự phán theo chức năng mà DNA tự tuyên bố (ví dụ HE_THONG `VI` điểm 7 "giữ chức năng, không giữ hình thức ví dụ").
- Thiết kế 14.400 từ cho phim 25–30 phút. Bảng cam kết, `## DNA`, phối hợp và self-check chiếm gần nửa.

**Nguyên nhân gốc [xác minh qua lịch sử docs]:** mỗi sự cố được vá bằng thêm câu tại chỗ xảy ra (r021, r022, r023, P4, P5). Không có bước hợp nhất định kỳ.

**Phương án**
- Một đợt **hợp nhất quy tắc**: mỗi nguyên tắc một nơi (`GENERAL_QC` §5 làm nguồn); thẻ bước chỉ trỏ tới.
- Phân quyền tự quyết cho pipeline:
  - Câu hỏi cách đọc DNA được người kiểm tự phán theo chức năng mà chính DNA tuyên bố, ghi lý do.
  - Chỉ hỏi chủ dự án khi phải đổi điều IDEA đã ghi, hoặc hai mục DNA mâu thuẫn trực tiếp về kết quả.
  - Mục `phải sửa` còn mở sau vòng sửa thì cho thêm **một** vòng nếu lượt kiểm cho thấy có tiến triển, thay vì dừng ngay.
- Thiết kế: đặt giới hạn mềm theo thời lượng phim. Chuyển "Phối hợp nhiều DNA" thành bảng ngắn.

**Rủi ro:** pipeline tự quyết sai về DNA.
- Chặn bằng ghi lý do và mã mục, cộng báo cáo cho chủ dự án.
- **Cách thử:** đếm số lần dừng hỏi ở các phim thử và đọc lý do tự quyết.

---

## 3. Báo riêng: vấn đề thuộc DNA (không sửa, chờ chủ dự án)

Có bằng chứng diff, đã tự kiểm lại một phần.

1. **5/6 file trong `incoming_dna\DNA moi\` (DI_NANG, HE_THONG, SINH_TON_TAN_THE, TRUNG_SINH, XUYEN_KHONG) được dựng trên bản gốc trước đồng bộ 05/12, nhưng giữ số phiên bản V1.2 / V1.4.**
   - Mất các thay đổi đồng bộ đã duyệt có điều kiện.
   - Ví dụ HE_THONG dòng 28 quay lại "bốn DNA đã chốt"; bản đang nối ghi "năm DNA đã chốt còn lại".
   - Diff với bản gốc 37–90 dòng, với bản đang nối 46–104 dòng.
   - BCQB V1.3 đúng là V1.2 cộng Phần III.
2. **SINH_TON_TAN_THE chèn Visual vào giữa và đánh số lại các phần.**
   - `VI` từ "Ranh giới" thành "Giải phẫu tình huống"; `VIII` đổi nghĩa; V.1–V.5 đổi nội dung.
   - Mã đổi nghĩa mà không báo lỗi; manifest `bind_always` và khoảng 55 tham chiếu của adapter trỏ sai.
3. **TRUNG_SINH xóa mục I.4 và đổi R1–R8 thành III.1–III.8.** Manifest và adapter vỡ (PACK BROKEN khi sinh lại chỉ mục).
4. **DI_NANG, HE_THONG, SINH_TON_TAN_THE:** C1–C3 không còn là tiêu đề, nên mất mã mà adapter dẫn khoảng 50 lần.
5. **BCQB V1.3:**
   - Phần III nằm sau câu kết END.
   - Dòng 59 vẫn ghi "MICRO_DRAMA_DNA_V1.2".
   - Không có tiêu đề `#`, nên mục "1.–6." của Phần III sẽ trùng mã với Phần II nếu không thêm tiền tố.
6. **Các chỗ dẫn chiếu cũ:**
   - STTT VII dẫn phiên bản cũ của 4 DNA khác.
   - HE_THONG và STTT tự ghi schema Visual dùng chung "chưa chốt".
   - Không tìm thấy trong repo các hồ sơ `*_VISUAL_EVIDENCE_V1.0.md` được dẫn.

**Đề xuất cho dự án DNA:**
- Dựng lại 5 file bằng *bản đồng bộ trong `genres/`* cộng đúng phần Visual.
- Đặt Visual ở **cuối** mỗi DNA, có tiền tố mã riêng, để không đánh số lại.
- Sau đó pipeline sinh lại chỉ mục và mã băm (dna.py), không sửa tay.

Không có xung đột nội dung giữa Visual và luật pipeline: không góc máy, không làm dịu cảm xúc, không trùng Map. Rủi ro nhỏ: các mục "Dấu hiệu làm mất chức năng" (HT X.4, STTT V.4, DN X.3) có thể bị người kiểm dùng thành checklist. Nên đọc chúng qua nguyên tắc chấm tác dụng.

---

## 4. Phản biện các nhận định trước đây

| Nhận định (báo cáo r037, P5) | Dữ liệu thực tế | Kết luận |
|---|---|---|
| Chi phí r037 $103,97; giai đoạn thiết kế $51 | Số cộng dồn của phiên `--resume` bị cộng lại; thật khoảng $66 | **Sai** (lỗi công cụ đo) |
| E2: kiểm lại thiết kế tốn thêm $15,22 | Thật khoảng $1,2 (hai lượt định dạng) | **Sai độ lớn**; vấn đề định dạng vẫn có thật |
| E3: đỉnh 610k do nối phiên, là vấn đề chi phí | Nối phiên *rẻ hơn* mở phiên mới; đỉnh do DNA và chuẩn (33%) cộng output của chính người kiểm (23%) | **Một phần**: là vấn đề chất lượng, không phải tiền |
| Sau P5, G4/G8 làm QC bắt lỗi logic | r037 lọt 7 lỗ cùng loại | **Không được ủng hộ** |
| "Cổng OPEN, QC 85, Keep còn nguyên" như dấu hiệu chất lượng | Người đánh giá độc lập: tiền đề bị thu nhỏ, điểm trả bị nén | Cổng đúng vai trò (thứ tự, nguồn gốc); **không** được dùng làm tín hiệu chất lượng |
| E4: Map tăng vì vòng sửa không cắt Map | Đúng, nhưng 67% đã cao từ bản nháp; ngưỡng mềm không có lực | **Một phần**; nguyên nhân gốc là ngưỡng không có lực thi hành |
| E6: lỗi cùng loại lặp (Ortiz → Bowman) | Có thật; cùng gốc với V5 (sửa theo mục, không theo loại) | **Đúng** |
| r022: phải nạp toàn văn ở mọi bước để model chịu đọc | Đúng cho thiết kế và người kiểm DNA; ở bước viết thì `bind` đã trùng DNA toàn văn, ở bước sửa thiết kế thì nạp thừa | **Cần thu hẹp phạm vi** |
| Visual có nguy cơ trùng Performance Map | Visual nói sự kiện và kết quả; Map nói ý nghĩa | **Không được ủng hộ**; trùng thật là giữa Map và kịch bản |

---

## 5. Kế hoạch tối ưu tổng thể

Nguyên tắc: không thêm bước, không thêm vòng QC, không schema Visual. Mỗi giai đoạn có phép thử trước khi sang giai đoạn sau.

| GĐ | Nội dung | Vấn đề | Phụ thuộc | Ai quyết |
|---|---|---|---|---|
| **0a** | Sửa cách tính chi phí; cấm đọc `runs/` khác; runner tự sao lưu | V8, V9 | — | Chủ dự án duyệt |
| **0b** | Dự án DNA dựng lại gói Visual trên bản đồng bộ, Visual ở cuối, tiền tố mã riêng | §3 | — (song song) | Dự án DNA |
| **1** | **Giá trị trước tuân thủ:** định nghĩa lại `Mức trả` và `lựa chọn sáng tạo` ở điểm trả; câu hỏi leo thang G1; phép thử tổng giới hạn cơ chế; cho phép nâng cấp chuỗi cảnh khi `Hụt: lời hứa`; luật `Don't play` và ví dụ Map; §1c kiểm phủ định cảm xúc DNA; thứ tự cắt thời lượng giữ hình ảnh khoản trả | V1, V2, V3, V4.4 | 0a (để đo đúng) | Chủ dự án duyệt nguyên văn |
| **2** | **Hợp nhất quy tắc:** mỗi nguyên tắc một nơi; thẩm quyền tự quyết cách đọc DNA; báo cáo QC đảo thứ tự, theo ngoại lệ, một bảng DNA; self-validate định dạng | V6, V10 | Làm cùng 1 (cùng file) | Chủ dự án |
| **3** | **Tích hợp Visual qua đường sẵn có:** sinh lại chỉ mục; Visual chọn qua `DNA-USE` → bind theo tập; `mechanics.md` thành quả thấy được; G6 | V4 | 0b, 1 | Người duyệt adapter độc lập (theo lệ) |
| **4** | **Tách vai người kiểm** (logic / sức hút + DNA) ở bước 3 và 7; bảng "luật thế giới → ai bị phơi" trong Facts | V5 | 2 (báo cáo mới) | Chủ dự án, sau thử bộ lỗi chuẩn |
| **5** | **Đòn bẩy context:** bỏ trùng bind, chỉ mục, catalog; tách `## DNA` khỏi tải của người viết; tải bước sửa thiết kế theo mã; effort theo lượt; Map ngưỡng cứng có ngoại lệ | V7, V8 | 3, 4 (đo sau khi cấu trúc ổn) | Chủ dự án quyết các mục rủi ro trung bình |
| **6** | **Kiểm nghiệm:** (a) chạy lại IDEA r037 đủ phim, so mù A/B với r037; (b) một IDEA mới khác thể loại chính (HE_THONG hoặc DI_NANG chính); (c) bộ lỗi chuẩn 3 lần mỗi cấu hình | tất cả | 1–5 | Chủ dự án |

**Kiểm hồi quy chung cho mọi giai đoạn**
- Toàn bộ test hiện có (`tests/test_tools.py`, `tests/test_multidna.py`).
- `dna.py lint-shared`.
- Prompt byte-compare cho phim một DNA ở những chỗ không định đổi.
- Checkpoint trước mỗi giai đoạn trong `docs/`, như lệ.
- **Chỉ số theo dõi:**
  - Tỉ lệ bắt bộ lỗi chuẩn.
  - Số khoản trả "chỉ ON SCREEN".
  - Số `Don't play` phủ định cảm xúc DNA.
  - Map %.
  - Chi phí thật và đỉnh context.
  - Số lần dừng hỏi chủ dự án.
  - Đánh giá mù của người đọc độc lập theo `docs/p4/eval_rubric.md`.

## 6. Chưa kiểm

- Video, biểu hiện diễn xuất, thời lượng thật.
- Đơn giá token chưa đối chiếu hóa đơn.
- Tác dụng thật của các phương án: tất cả là đề xuất, chưa thử.
- Đánh giá sức hút dựa trên một người đánh giá AI độc lập cộng phần tôi đọc trực tiếp: Ep7, Ep18, mechanics, hồ sơ Marcus, Map.
- Handoff gốc không được đính kèm.
