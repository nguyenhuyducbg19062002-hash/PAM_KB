# Audit toàn bộ pipeline Writer trước khi tích hợp DNA V2.1

20/12/2026 · nhánh `refactor/story-dna-v2`, commit `81b94d2` · chỉ đọc, không gọi AI ngoài, không chạy lại phim, không sửa gì ngoài file báo cáo này.

**ĐÃ XÁC MINH** = đọc thấy trong file, mã nguồn hoặc đầu ra đã lưu. **GIẢ THUYẾT** = suy luận hợp lý, chưa thử. Viết tắt: `01:36` là thẻ `workflow/stages/01-design.md` dòng 36; các thẻ khác tương tự.

## 1. Kết luận

**Không cần xây lại pipeline. Phần lớn nguy cơ làm phim nhạt nằm ở bước thiết kế, không ở Writer.** Bốn nguyên nhân chính:

1. **Thiết kế đã dùng ANTI-DEFAULTS như danh sách cấm.** Phương án hấp dẫn bị loại vì "quen". DNA V2.1 đã sửa phần của DNA, nhưng thẻ 01 vẫn ra lệnh loại (V1).
2. **Khung Blueprint đẩy mọi truyện về một kiểu:** nhân vật có khiếm khuyết phải sửa, chiến thắng phải có giá, cuối phim khép một vết thương. Cả bảy truyện thiết kế bằng V2 đều ra như vậy (V2).
3. **Không file nào trong pipeline nói đây là micro-drama thương mại** và phải giữ người xem bằng gì. Đường NONE chịu thiệt nhất (V3).
4. **QC thấy chỗ yếu rồi tự giải thích cho qua,** và nhận xét ấy không tới tay người viết (V5).

Ngoài ra, luật vai trò DNA hiện nay trái với V2.1 (V4). Phải sửa luật này thì V2.1 mới có tác dụng khi phim dùng nhiều DNA.

**Chi phí không còn là vấn đề lớn nhất.** Phim V2 tốn khoảng $18–26 cho luồng chuẩn, phim V1 tốn $31–66. Phần đắt là lỗi thiết kế lộ ra muộn: SIX MINUTES tốn thêm $12,80 cho ba vòng Owner can thiệp, tức khoảng một nửa chi phí luồng chuẩn.

## 2. Năm phát hiện cần xác minh lại

| Phát hiện | Kết quả | Ý nghĩa |
|---|---|---|
| Đồng chi phối chỉ được góp một áp lực phụ | **Đúng** (`WORKFLOW.md:25`, `00:18`, `01:38`, `03:35`, sáu manifest, `tools/dna.py:757`) | Cần sửa: V4 |
| Bổ trợ chỉ được góp tone | **Đúng** (`WORKFLOW.md:26`, `00:19`, `01:46`, `03:35`, manifest, `tools/dna.py:759`) | Cần sửa: V4 |
| Writer chỉ nạp mục 3.4 và 3.5 | **Đúng** (manifest; file `.runner/dna` của SIX MINUTES) | **Không phải lỗi.** Blueprint mới là nơi mang lời hứa. Không nạp thêm DNA cho Writer |
| Chỉ dẫn về mô típ quen làm AI né yếu tố hấp dẫn | **Đúng, có bằng chứng ở đầu ra** | Cần sửa: V1 |
| Bảng STAGE VIEW còn dòng Director | **Đúng**, ở cả V2.0, V2.1 và manifest (`pipeline_stages` rỗng) | Vô hại: không bước nào nạp. Dọn khi tích hợp: V10 |

## 3. Các vấn đề quan trọng

### V1. ANTI-DEFAULTS hoạt động như danh sách cấm. Ưu tiên CAO

- **Khâu:** Story Design. `01:13`: "loại phương án chỉ dựa vào mô típ quen theo quán tính". Cùng hướng: `WORKFLOW.md:23`, `tools/dna.py:779` (bản cho NONE), `07:32`.
- **Bằng chứng, ĐÃ XÁC MINH** trong `docs/a5_evidence_20261216/design/*/candidates.md`:
  - *Bread for the Pass* (Xuyên không): phương án A bị loại vì "dồn ba mô típ quen": "làm giàu/buôn bán để chinh phục nơi mới", "người ngoài bị khinh rồi được cả trại nể", lộ thân phận trước cả trại. Phương án được giữ ghi "kiến thức hiện đại không thắng".
  - *The Woman Who Cried Flood* (Bất công): bản chọn được kiểm theo từng mô típ với kết quả "không có", "không", "không dựng": không màn sỉ nhục, không quyền lực giấu kín, không cầu xin, không mất tất cả.
- **Tác động:** mất phần khoái cảm chính của thể loại. Các lý do loại khác (thắng nhờ bằng chứng thay cho lựa chọn, nhân vật phụ cứu hộ) là hợp lý.
- **Nguồn lỗi:** chủ yếu là mục 4 của DNA V2.0. V2.1 đã viết lại: mô típ được dùng tự do, chỉ nêu cách khai thác làm chúng nhạt. Câu lệnh ở thẻ 01 vẫn còn.
- **Khuyến nghị: THAY.** Đổi `01:13` từ "loại phương án" thành "dùng mục 4 để làm phương án mạnh nhất hấp dẫn hơn; không loại một phương án chỉ vì mô típ của nó quen". Chọn theo sức kéo. Sửa ba chỗ còn lại theo cùng nghĩa.
- **Rủi ro phụ:** phim giống nhau hơn. Cổng 2 so với các phim gần đây vẫn giữ phần này.

### V2. Blueprint và Cổng 1 ngầm đòi trưởng thành, cái giá và vết thương. Ưu tiên CAO

- **Khâu:** Story Design, Design QC. Các câu gây lệch:
  - `01:36`: "điều họ thật sự cần".
  - `01:41`: cao trào phải ghi "cái giá".
  - `01:44`: kết phải ghi "vết thương hoặc niềm tin nào được khép lại".
  - `RETENTION.md:8`: khi nhân vật đã mạnh thì hỏi "với giá nào".
  - `03:27`, `03:29`, `03:31`: Cổng 1 hỏi mọi phim về loại khó khăn, thứ bị đe dọa và hạn chót.
- **Bằng chứng, ĐÃ XÁC MINH:** cả bảy truyện thiết kế bằng V2 đều có câu "cần phải thôi…" hoặc "nhu cầu", và gần như tất cả khép một nỗi đau, hối tiếc hay niềm tin sai. Rõ nhất là *The Summer of the Lake Queen*. IDEA chỉ nói Nora muốn xem hết phần còn lại của mùa hè. Blueprint tự thêm "She needs to stop living on a route", "the price is her last remembered day" và "regret for a narrow first life closes".
- **Giới hạn:** ở *Flood* và SIX MINUTES, chính IDEA cũng có một phần yếu tố này. Cả bảy IDEA đều nghiêng về chính kịch; chưa có IDEA làm giàu hay chinh phục nào để thử.
- **Tác động:** trái V2.1, vốn cho phép nhân vật giữ nguyên tính nết, thắng lớn không trả giá, và coi giàu có hay chinh phục là kết trọn vẹn. Mức hại với phim thỏa mãn mong ước là GIẢ THUYẾT, khả năng cao.
- **Khuyến nghị: THAY câu, BỎ phần ép buộc.**
  - Protagonist Goal: muốn gì, vì sao lúc này, được gì hay mất gì. Nhu cầu nội tâm chỉ ghi khi IDEA có.
  - Climax: hành động, kết quả, và điều người xem được hưởng. Giá chỉ ghi khi truyện có.
  - Fingerprint dòng cuối: điều gì đã khác và người xem còn lại cảm giác gì.
  - Cổng 1 câu 5 và 7: chấp nhận "điều sắp giành được" ngang với "điều sắp mất"; câu về hạn chót chỉ hỏi khi truyện dùng hạn chót.
- **Rủi ro phụ:** nhân vật phẳng hơn ở phim chính kịch. Trường Emotional Transformation vẫn giữ và đã cho phép đổi ở quan hệ, quyền lựa chọn hoặc cách người xem hiểu.

### V3. Không có nền micro-drama chung; NONE chịu thiệt nhất. Ưu tiên CAO

- **Khâu:** nền chung của Design, Episode Plan, Writer, QC. `WORKFLOW.md:5` chỉ nói "kịch bản cuốn hút". `RETENTION.md` có chín nguyên lý kể chuyện đúng nhưng trung tính. Nguyên lý 6 có nói khoản trả giữa phim; không chỗ nào nói nhịp nhanh, mật độ drama, tương phản, giá trị giải trí hay phân đoạn 1–3 phút đáng xem.
- **Bằng chứng, ĐÃ XÁC MINH** (chỗ thiếu): tài liệu IDEA LAB V2.3 (dòng 57) giao đúng việc này cho pipeline Writer, "trên cả đường DNA và NONE". Với NONE, `RETENTION.md` là nguồn duy nhất ngoài IDEA (`tools/run.py:495`).
- **Tác động, GIẢ THUYẾT:** phim đúng cấu trúc nhưng thiếu động cơ giải trí.
- **Khuyến nghị: THAY, không thêm file.** Viết lại `RETENTION.md` với độ dài gần như cũ (hiện 1.632 ký tự): hai ba câu đầu nêu mục tiêu micro-drama thương mại, gộp các nguyên lý trùng, sửa nguyên lý 2 và 4 theo V2. Viết dưới dạng trải nghiệm cần đạt, nói rõ phim nhẹ vẫn phải có tương phản và phần thưởng, không đặt số lượng. Sáu bước đã nạp file này nên không phải sửa code.
- **Rủi ro phụ:** AI hiểu "mật độ" là nhồi thêm cãi vã. Cần một câu nói rõ cường độ không phải là lặp lại va chạm.

### V4. Luật vai trò trái với DNA V2.1. Ưu tiên CAO, bắt buộc sửa khi tích hợp

- **Khâu:** Intake, Design, Design QC, manifest, loader (các vị trí ở mục 2).
- **Bằng chứng, ĐÃ XÁC MINH:** V2.1 mục 5.1 là "thêm một lời hứa cho cả phim": có thể mở lối đi, đem lợi thế, thành quả, hoặc làm chiến thắng đã hơn. Pipeline thu nó về một dòng `Secondary pressure` chỉ để làm lựa chọn khó hơn. Mục 5.2 đòi phần góp phải làm "một hành động, cảm xúc hay hệ quả khác đi", trong khi pipeline cấm bổ trợ thêm sự kiện. Phần "không cần cao trào riêng" thì hai bên đã khớp.
- **Nơi thất lạc:** từ bước 2 trở đi chỉ Blueprint mang phần góp của DNA phụ, và Script QC không chấm riêng phần đó (`GENERAL_QC.md:7`). Lời hứa thứ hai không có trong Blueprint thì mất hẳn.
- **Tác động:** GIẢ THUYẾT. SIX MINUTES vẫn khai thác dị năng tốt vì IDEA đã viết rất kỹ. IDEA ngắn sẽ không có lớp bảo vệ này.
- **Khuyến nghị: THAY.**
  - Đồng chi phối: Payoff Promise ghi thêm một câu về lời hứa thứ hai, được đáp trong phim và khép cùng khoản trả chính. Bỏ dòng `Secondary pressure`.
  - Bổ trợ: một đóng góp thật ở nơi truyện cần.
  - Phép thử ở `00:18` đổi thành "người xem có chờ điều này suốt phim không".
- **Rủi ro phụ:** hai lời hứa tranh nhau. Giữ luật "nhiều nhất một DNA chính" và "không cộng CORE".

### V5. QC thấy chỗ yếu, tự biện minh, rồi nhận xét đó mất. Ưu tiên CAO, sửa thận trọng

- **Khâu:** Design QC (`03:37`, `GENERAL_QC.md:20–24`), Script QC (`07:44`), chuyển tiếp sang Writer.
- **Bằng chứng, ĐÃ XÁC MINH:**
  - SIX MINUTES, kiểm thiết kế, mục O2: nêu đúng chỗ Mara hiểu lầm thiếu cơ sở, rồi ghi "lựa chọn sáng tạo" bằng chính lý do của bản thiết kế. Hai người đọc mù và Owner sau đó coi đây là điểm yếu lớn.
  - O3, O4, O5: bảng bắt buộc tìm ba khoảnh khắc yếu, và cả ba đều được giải thích cho qua.
  - Script QC R4: người xem lần đầu thấy Ep2 và Ep5 như nửa tập, kết luận "ghi nhận".
  - *Lake Queen*: nửa sau gần như không có trở ngại, vẫn qua cổng.
  - Writer chỉ nhận mục `kiểm ở bước sau` (`tools/run.py:980`, `tools/gate.py:502`). Các NOTE về chỗ yếu không tới Writer.
- **Đã thử và không hiệu quả:** A6.1 sửa câu chữ QC, đọc lại tám lượt ($20,43), không mục nào được mở vì "hợp lý nhưng chưa đủ sức". Vì vậy **không nên viết thêm câu cho QC**.
- **Khuyến nghị:**
  1. Sửa ở nguồn trước (V1–V4).
  2. **Thay công dụng của dữ liệu đã có:** NOTE về chỗ yếu đi thẳng vào lượt viết làm thông tin, không làm mục phải đóng. Bỏ cột bắt người kiểm biện minh trong bảng khoảnh khắc yếu.
  3. Chỉ khi hai việc trên chưa đủ: cho người kiểm thiết kế đọc cụm và bảng tập như người xem trước khi đọc Blueprint, thay chứ không thêm lượt. Script QC đang làm cách này và có ích. GIẢ THUYẾT, cần thử trên thiết kế có sẵn.
- **Rủi ro phụ:** Writer sửa quá tay ở chỗ vốn ổn. Nói rõ đó là gợi ý.

### V6. Chuẩn QC dài, trùng và tự mâu thuẫn. Ưu tiên TRUNG BÌNH

- **Khâu:** Design QC, Script QC.
- **Bằng chứng, ĐÃ XÁC MINH:**
  - Chỉ dẫn nạp cho kiểm thiết kế khoảng 71.000 ký tự, kiểm kịch bản 67.600; trong đó 45.800 là hai file chuẩn chung. Writer chỉ nạp 24.300.
  - `03:37` phải tuyên bố thay thế các câu "phải sửa" tự động ở `GENERAL_QC.md` và `STATUS_AND_GATES.md`. Người kiểm đọc cả luật lẫn câu hủy luật.
  - Còn chữ của V1: `GENERAL_QC.md:10` (mục `## DNA`, `Directory deviations`), `:11` và `03:5` (các mục đã bỏ), `:66` ("module đã chọn").
  - Lượt kiểm kịch bản chính của SIX MINUTES là lượt gọi đắt nhất của phim: $3,69 và 95.000 token viết ra. QC chiếm khoảng 34–38% chi phí phim V2.
- **Tác động:** tốn tiền và hướng người kiểm vào việc điền bảng. Phần bắt lỗi logic thì rất có giá trị (R7 cứu cao trào SIX MINUTES).
- **Khuyến nghị: GỘP và BỎ.** Xóa chữ V1 và các câu bị `03:37` hủy. Bảng chỉ ghi ngoại lệ. Giữ bảng phát hiện, khối Gate, lượt người xem lần đầu, phép kiểm logic và cơ chế.
- **Rủi ro phụ:** công cụ đọc vài bảng theo định dạng; phải chạy test sau khi cắt.

### V7. Chia tập không nhìn phần thưởng trải suốt phim. Ưu tiên TRUNG BÌNH

- **Khâu:** Episode Plan. `02:30–32` chỉ đối chiếu với Blueprint. Ngân sách theo giá trị tình huống (`02:11`) là phần tốt.
- **Bằng chứng:** kế hoạch cho Ep2 và Ep5 mỗi tập 1,5 phút; người xem lần đầu thấy bị cắt hơn là muốn xem tiếp (ĐÃ XÁC MINH). Nguy cơ dồn phần thưởng về cuối là GIẢ THUYẾT.
- **Khuyến nghị: THAY** một câu tự kiểm ở `02:32`: đọc dọc bảng tập như người xem, quãng nào chỉ chuẩn bị mà chưa cho họ điều gì thì gộp hoặc dời.
- **Rủi ro phụ:** thấp.

### V8. Intake: dấu hiệu chọn DNA và một mẩu DNA thứ hai. Ưu tiên TRUNG BÌNH

- **Khâu:** Intake.
- **Bằng chứng, ĐÃ XÁC MINH:**
  - `00:15` chỉ tôn trọng dòng `GENRE:` và `DNA-ROLE:`. IDEA LAB được dặn không viết hai dòng đó, mà ghi tên file DNA hoặc `NONE`. Vì thế một IDEA ghi `NONE` không có gì bảo đảm được giữ.
  - `00:9` cho đọc nhận diện cả sáu DNA, kể cả khi IDEA đã chọn NONE.
  - `00:24–27` là luật phân biệt Trùng sinh và Hệ thống, đã có trong mục 2 của hai DNA.
- **Khuyến nghị:** THAY `00:15` để nhận cả dòng DNA của IDEA LAB, gồm `NONE`; IDEA đã ghi NONE thì bỏ qua bước đọc nhận diện. BỎ `00:24–27`. Phần khóa IDEA giữ nguyên, chỉ thêm "cường độ và phần thưởng IDEA đã hứa" vào danh sách ở `00:35`.
- **Rủi ro phụ:** IDEA chọn DNA sai. Luật "phép thử ngược lại thì ghi ra và hỏi" vẫn giữ cho trường hợp có DNA.

### V9. Hồ sơ cơ chế không tới khâu video. Ưu tiên TRUNG BÌNH

- **Khâu:** Design, Export. `01:78` nói `mechanics.md` là nguồn duy nhất về cơ chế cho cả khâu sản xuất, gồm dấu hiệu nhận diện không được trôi. `09:4` chỉ giao `final script.md` và `characters.md`.
- **Bằng chứng, ĐÃ XÁC MINH:** `handover.json` của SIX MINUTES chỉ giao hai file đó; `mechanics.md` chỉ có mã băm. Tìm chữ "mechanics" trong mã, công cụ và tài liệu Seedance không thấy kết quả.
- **Tác động, GIẢ THUYẾT:** hình cơ chế đổi dáng giữa các clip, nhất là phim Hệ thống và Dị năng.
- **Khuyến nghị: THAY** câu ở `01:78` cho đúng thực tế, và để lần đầu cơ chế xuất hiện trong kịch bản tả đủ dấu hiệu nhận diện. Không cần sửa Seedance.
- **Rủi ro phụ:** thấp.

### V10. Phần cũ cần dọn khi tích hợp V2.1. Ưu tiên THẤP

- `OPTIONAL_EXPRESSIONS.md`: viết theo V2.0, dẫn nguồn V1; ví dụ của Hệ thống nghiêng về phim lặng. Nhật ký các lượt chạy V2 đã kiểm (A6, A8) không có lần mở nào. V2.1 không kèm file này. **Bỏ khỏi gói V2.1** cùng nhánh `--optional`.
- Dòng DIRECTOR và các view không bước nào dùng: bỏ trong manifest. Dòng trong sáu file DNA do Owner quyết.
- `genres/V2/XUYEN_KHONG/DNA_V2.0 - Copy.md`: bản chép trùng từng byte, chưa vào git.
- Code V1 còn trong `tools/dna.py` và `tools/run.py`: không ảnh hưởng chất lượng. Để sau.

### V11. Đẩy việc cho Owner. Theo dõi, chưa sửa

Lỗi phải đổi Blueprint hoặc IDEA thì dừng hỏi Owner (`07:42`, `08:11`). Ở ba phim V2 đã viết tập, đường này chưa kích hoạt lần nào. Ba lần Owner can thiệp ở SIX MINUTES là do QC không mở mục, không phải do luật dừng. Giữ khóa Blueprint.

## 4. Đường NONE

- **Thực sự không nạp DNA** từ bước thiết kế trở đi: ĐÃ XÁC MINH trong code và trong lượt thử A5, A6. Ngoại lệ là bước Intake đọc nhận diện của cả sáu (V8).
- **Các bước vẫn chạy được:** *Last Dance at the Palomar* qua kiểm thiết kế ngay lần đầu, viết năm tập, QC có một lỗi. **Chưa có phim NONE nào chạy trọn.**
- **Có bị kéo về tâm lý nhẹ không:** chưa kết luận được. IDEA thử duy nhất vốn là truyện tang thương lặng. Nguy cơ có căn cứ, vì NONE chịu trọn V2 và V3 mà không có CORE nào cân lại.
- Không cần DNA thứ bảy hay pipeline riêng. Sửa V2, V3, V8 là đủ để thử.

## 5. Đối chiếu SIX MINUTES UNDER

Phim mạnh và đã được Owner chấp nhận: mở phim, lần chứng minh 06:00, cú lật góc rộng, cao trào và cảnh kết. Các chỗ yếu truy được về đâu:

| Chỗ yếu | Nguồn | Trạng thái |
|---|---|---|
| Ep9–10: hiểu lầm của Mara thiếu cơ sở | Thiết kế; Design QC thấy (O2) rồi cho qua | Xác minh; đã sửa ở `r2` |
| Ep12–13: lối thoát của Noah | Thiết kế; QC bắt một phần (O1) | Xác minh; đã sửa ở `r2`, `r3` |
| Ep13: cửa tự khóa, phá luật của cao trào | Writer; Script QC bắt được (R7) | Xác minh; đã sửa |
| Ep8: chuỗi gương khó theo | IDEA yêu cầu, Writer viết chưa rõ (R1) | Đã sửa chữ; rủi ro dựng hình chưa kiểm |
| Ep2, Ep5 như nửa tập | Chia tập; QC ghi nhận | Xác minh, còn nguyên |
| Ep12 cảnh 2 dày lời thuật | Thiết kế dồn lượt, Writer; QC thấy rồi bỏ qua | Đã sửa theo lệnh Owner |
| Ep8 tới Ep13 gần như một địa điểm, khoảng 14 trên 30 phút; hình trong thép lặp nhiều lần | Cụm C6–C9 của thiết kế, một phần do IDEA khóa cánh cửa | Địa điểm: xác minh. Làm giảm sức hút: giả thuyết |
| Tên Tanya và lý do đổ vỡ hôn nhân tới Ep10 mới lộ | Phân bố thông tin của thiết kế; trước đó chỉ có vết sẹo, nhẫn, "Technically" | Xác minh; mức hại là giả thuyết |
| Ep1 tàu trượt, Ep14 lối ra, "You owe me a mirror" | Writer; QC ghi nhận | Nhỏ |
| Ảnh phản chiếu lồng nhau, nước, mười người trong khung | Khâu dựng | Chưa có video để kết luận |

Không rút thành luật chung: cánh cửa, nước, gương, sáu phút. Điều dùng được cho mọi phim chỉ là V5 và V7.

**Một nghi vấn bị bác bỏ:** phim không dùng giọng nội tâm nào, nhưng người xem lần đầu vẫn hiểu luật năng lực từ Ep3. *Lake Queen* dùng 27 lần. Thẻ 05 đang để Writer chọn kênh đúng theo phim. Giữ nguyên.

## 6. Chi phí

| Phim | Tổng | Thiết kế và kế hoạch | Viết | Kiểm | Sửa |
|---|---|---|---|---|---|
| *Flood* (V2) | $18,24 | $3,62 | $4,10 | $6,98 | $2,30 |
| SIX MINUTES (V2, luồng chuẩn) | $25,83 | $5,26 | $6,27 | $8,74 | $4,09 |
| r044 (V1) | $30,85 | $5,85 | $7,20 | $10,82 | $5,33 |
| r042 (V1, ba DNA) | $66,36 | $7,61 | $12,72 | $24,31 | $19,47 |

Phần còn lại là Intake và xuất. Đây là phí API quy đổi; các phim khác độ dài và IDEA nên chỉ so được ở mức gần đúng.

## 7. Giữ nguyên

- Ba phương án trước khi mở ANTI-DEFAULTS; chọn cụm theo phần thưởng; luật không bịa giới hạn để làm khó nhân vật (`01:18`).
- Writer nạp ít DNA; phần "Bạn giữ gì, bạn tự do ở đâu" (`05:7–13`); không chỉ đạo diễn xuất.
- Khóa Blueprint sau cổng thiết kế; một vòng sửa; người kiểm độc lập; lượt người xem lần đầu.
- Phép kiểm logic, cơ chế, YPP và so với phim gần đây.
- `GENERAL_QC.md` phần cho phép phim chậm hoặc im lặng.

## 8. Kế hoạch nâng cấp

Không thêm bước, agent, file quy tắc hay bảng điểm. Tổng độ dài chỉ dẫn phải giảm.

| Đợt | Việc | Xử lý | Điều kiện xong |
|---|---|---|---|
| **1. Nền và thiết kế** | Viết lại `RETENTION.md`; sửa Blueprint và Cổng 1; bỏ lệnh loại mô típ; sửa Intake; câu tự kiểm chia tập | V1, V2, V3, V7, V8 | Không còn câu nào trái V2.1; độ dài không tăng |
| **2. Tích hợp DNA V2.1** | Sáu manifest mới, bảng DNA INDEX, luật vai trò, nhãn trong `tools/dna.py`, bỏ OPTIONAL và DIRECTOR, test | V4, V10 | Test đạt; trích đúng mục cho từng bước |
| **3. Dọn QC** | Xóa chữ V1 và câu bị hủy; NOTE chỗ yếu tới Writer; câu bàn giao cơ chế | V5, V6, V9 | Chuẩn kiểm ngắn hơn rõ; test đạt |
| **4. Kiểm bằng đầu ra** | Ba thiết kế, dừng ở cổng: một phim làm giàu hoặc nâng cấp, một phim có DNA đồng chi phối, một phim NONE nhiều kịch tính. Sau đó một phim trọn | Tất cả | Xem dưới |

- **Đợt 1 và 2 nên làm liền nhau.** Chỉ thay DNA mà giữ luật cũ thì V2.1 bị bóp lại ngay ở Blueprint.
- **Đợt 4 đạt khi:** Blueprint không tự thêm khiếm khuyết hay cái giá mà IDEA không có; lời hứa thứ hai còn nguyên; người đọc mù muốn xem tiếp và chỉ ra được phần thưởng ở cả nửa đầu lẫn nửa sau.
- **Chi phí đợt 4:** khoảng $9–12 mỗi thiết kế (*Flood* $8,82, SIX MINUTES $11,56) và $18–26 cho phim trọn. Cần Owner duyệt riêng.
- **Dừng khi đạt.** Bước 3 của V5 chỉ mở nếu đợt 4 vẫn cho thiết kế nhạt qua cổng.

## 9. Điều Owner cần chốt

1. **Trường "điều nhân vật thật sự cần" trong Blueprint:** bỏ khỏi phần bắt buộc, chỉ ghi khi IDEA có. Tôi đề nghị bỏ.
2. **Nhận xét chỗ yếu của QC:** đưa tới Writer làm thông tin thay vì siết cổng. Tôi đề nghị làm vậy.
3. **Dòng DIRECTOR trong sáu DNA V2.1:** sửa file DNA hay để nguyên. Để nguyên không gây hại.

## 10. Giới hạn của bằng chứng

- Ba phim viết bằng V2 và bảy truyện thiết kế; không có phim V2.1 nào. Mọi nhận định về V2.1 là đối chiếu văn bản.
- Hầu hết đánh giá sức hút do model đọc, chưa có khán giả thật, chưa có video của các phim V2.
- Tôi không chạy bộ test. Không đọc trọn `tools/gate.py`, `characters.md` của SIX MINUTES và file OPTIONAL của năm DNA khác ngoài Hệ thống.
