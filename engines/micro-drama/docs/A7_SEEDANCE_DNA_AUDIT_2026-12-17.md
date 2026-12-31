# A7 · DNA ảnh hưởng thế nào tới Seedance, và phương án tối giản

Ngày 17/12/2026. Chỉ audit và thiết kế. Chưa sửa code, chưa chạy thử, chưa commit, chưa push.

**Trạng thái repo khi kiểm**

| Repo | Nhánh | HEAD | Ghi chú |
|---|---|---|---|
| `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV` | `refactor/story-dna-v2` | `676f5601` | Không file nào đang sửa dở; chỉ thêm báo cáo này |
| `D:\Seedance25-Pipeline` | `cut-rhythm-fix` | `f448fdcf` | 8 file P5 chưa commit, giữ nguyên |

Nhãn dùng trong báo cáo: **[ĐÃ KIỂM]** có file hoặc số đo; **[SUY LUẬN]** hợp lý nhưng chưa chứng minh; **[CHƯA KIỂM]**.

## Kết luận

1. **Đề xuất phương án A: Director không đọc DNA.** Kịch bản, hồ sơ nhân vật và Scene Intent đã mang đủ điều Director cần trong các cảnh đã đọc. Chưa tìm thấy lựa chọn nào của Director mà chỉ DNA mới giải thích được.
2. **Bỏ DNA thôi chưa đủ.** Thiên kiến V1 còn nằm trong sổ tay Director (`knowledge/DIRECTOR.md:26–29`) và áp cho mọi phim. Dấu vết của nó trong prompt rõ hơn dấu vết của DNA. Hai việc này phải đi cùng nhau.
3. **Không tìm thấy thay đổi nội dung truyện** trong 41/65 phân đoạn r045 đã đọc: không thêm thoại, sự kiện hay kết quả.
4. Cách tách được DNA khỏi các nguồn khác là chạy so sánh có kiểm soát. Mục 7 đề xuất phép thử nhỏ, không render.

---

## 1. Luồng DNA thật trong Seedance [ĐÃ KIỂM]

| Bước | DNA đi qua thế nào |
|---|---|
| Preset | `tools/genre_dna.mjs` lấy DNA và vai trò từ `run.json` của Writer, ghi tên file, phiên bản, sha256 vào `film.json` |
| **Director** | **Nơi duy nhất đọc DNA.** Brief chỉ đường dẫn, Director tự mở: DNA chính đọc toàn văn, DNA phụ đọc theo mục (`src/director.mjs:24–155`) |
| Kiểm kỹ thuật | Bắt Director chép 8 chữ cuối của DNA để chứng minh đã đọc (`director.mjs:163`). Không chấm việc làm theo DNA |
| Contract, Compiler, ảnh tham chiếu, kiểm tra prompt | Không đọc DNA |

Compiler in chỉ đạo của Director nguyên văn. Ở EP09-S2-A, 16/16 đoạn có mặt trọn vẹn trong `prompt.txt`. Vì vậy thiên kiến nào của Director cũng vào thẳng prompt.

### Đường gián tiếp

| Nguồn | Nội dung | Phạm vi |
|---|---|---|
| **`DIRECTOR.md:26–29`**, mục "What scenes of this kind live on" | Áp lực là một chuỗi; kẻ tấn công "worth hating"; người hùa "join in"; sỉ nhục trước đám đông lan "from face to face"; lật ngược hoàn tất nhờ người chứng kiến đổi phe | **Mọi phim, mọi cảnh** |
| `characters.md` của r045 | Còn mã và mô típ V1: vai "hanger-on", "Duane amplifies every hit", `BATCONG 3.3` | Phim cũ. Hồ sơ P1 và P2 bằng V2 không còn mã DNA |
| Bảng xem video cho người (`src/export.mjs:117–120`) | Hỏi "Intent reads", "Pressure is shared" | Người dùng, có ô không áp dụng. Không phải lỗi A7 |
| `turns` trong Contract | Có loại `power_reversal` trong sáu loại | Cần bằng chứng từ kịch bản. Ảnh hưởng nhẹ |

**Phát hiện quan trọng về sổ tay.** Trước P4, các câu này là thẻ kiến thức, chỉ nạp khi cảnh có đúng tín hiệu sỉ nhục hay đảo quyền lực. P4 gộp thẻ vào sổ tay nên chúng trở thành kiến thức nền của cả cảnh vui, cảnh ấm và phim không có DNA. Việc gộp làm kiến trúc gọn hơn, nhưng vô tình mở rộng phạm vi của thiên kiến.

### Context do DNA gây ra (r045, bốn phiên Director)

| Số đo | Giá trị |
|---|---|
| DNA mỗi phiên | 67.730–70.586 ký tự, lớn hơn sổ tay, kịch bản hoặc hồ sơ nhân vật |
| Quy ra token | khoảng 41.000 mỗi phiên (ước tính) |
| Số lượt gọi sau khi đã nạp DNA | 53–65 mỗi phiên |
| Phần trong lượng đọc lại từ cache | khoảng 18–22% (ước tính) |

### V2 hiện chưa vào được Seedance

- Seedance chỉ trỏ tới thư viện V1. Hỏi V2 thì `dna.py pack` dừng với mã 5 (đã thử).
- Phim `GENRE: NONE` cũng bị preset dừng nếu không gõ `--dna none` (đọc từ mã, chưa chạy).
- Đường `--dna none` đã có sẵn và chạy được theo test hiện hành.

---

## 2. Ảnh hưởng đã chứng minh bằng đầu ra

**Mẫu:** phim r045 là phim duy nhất chạy trọn với Director hiện tại và DNA.

- Đọc đầy đủ 41/65 phân đoạn, thuộc 13 cảnh: sỉ nhục, quán ăn đông người, gia đình ấm, đàm phán, cao trào, kết.
- Đếm tự động trên cả 65 phân đoạn.
- Xem thêm cảnh đám đông của r044, có bản trước và sau khi đổi kiến trúc.

### 2.1. Sổ tay để lại dấu trong prompt [ĐÃ KIỂM về câu chữ]

Cảnh EP01-S2-B của r044. Kịch bản chỉ viết: *"A murmur of agreement."*

| Nguồn | Nội dung |
|---|---|
| Thẻ kiến thức trong brief, nay là `DIRECTOR.md:28` | someone starts, someone near them takes it up, others follow or look away |
| Prompt | Một người đàn ông gật đầu, người phụ nữ cạnh đó "catches it from him", một người giấu nụ cười, một người nhìn xuống giày |

Bốn phản ứng riêng nằm trong một shot 2 giây, đúng trình tự của thẻ. Đây là triển khai có căn cứ, vì kịch bản có đám đông đồng tình. Nhưng nó được phóng to, và khuôn đến từ sổ tay chứ không phải từ DNA. Ở r045, EP09-S2-A cũng có "runs down the table from face to face".

### 2.2. Director không đổi câu chuyện [ĐÃ KIỂM, trong mẫu]

| Câu hỏi | Kết quả |
|---|---|
| Thêm thoại, sự kiện, đổi kết quả | Không thấy |
| Đổi động cơ | Không thấy trường hợp trái với kịch bản hay hồ sơ |
| Phản ứng do Director tự thêm | 15 trên 489 beat, đều là nét mặt im lặng. 12 cái của Ethan và Sarah; một cái của Duane, tay sai |
| Âm thanh đám đông | 11 nguồn âm thanh, đều có tên trong kịch bản |
| Cường độ giọng | 164/220 chỉ dẫn thoại có từ chỉ sự nhỏ, trầm, điềm tĩnh; 15/220 có từ chỉ sự lớn tiếng hay khinh miệt (đếm theo từ, chỉ để tham khảo) |

### 2.3. Phân loại khác biệt đã thấy

| Loại | Ví dụ | Đánh giá |
|---|---|---|
| Sáng tạo hợp lệ | Lou không cười khi cả bàn cười; Raymond ép bằng giọng tử tế; bàn tay Ethan siết lại rồi buông ở EP08-S2 | Giữ. Đây là giá trị của Director |
| Động tác nối | Đẩy thêm cái kẹp cùng lọ keo; Tessa đặt cốc cà phê xuống để rảnh tay | Giữ. Không có ý nghĩa nhân quả |
| Thêm sắc thái nhỏ | Người phụ việc cũng cười ở EP01-S3-A, kịch bản chỉ có Duane; "the faces are hard" ở EP13-S2, kịch bản chỉ nói họ nhìn | Ranh giới. Đều ngả về phía tập thể gây áp lực, nhưng ít và nhỏ |
| Đổi nội dung | Không có | |

---

## 3. Rủi ro mới chỉ suy luận

- **DNA có tự gây khuếch đại không.** Nhật ký bốn phiên không có phần suy nghĩ và không câu nào nhắc DNA. Duane cười phụ họa vì kịch bản và hồ sơ đã viết vậy. Không tách được phần của DNA.
- **Bài học từ r045 có giới hạn.** Bất công–Quả báo chỉ là DNA phụ ở phim đó. Phim lấy nó làm DNA chính có thể chịu ảnh hưởng mạnh hơn.
- **Cảnh nhẹ bị kéo về đối đầu.** Các cảnh ấm của r045 vẫn ấm. Rủi ro lớn hơn ở phim như P2 Summer, nơi không có kẻ ác.
- **DNA V1 có chỉ dẫn trái yêu cầu A7.** Ví dụ mục 3.3 bảo người hùa "lập tức chêm lời miệt thị". Chưa thấy Director làm theo.
- **Bỏ DNA có thể làm nhạt cao trào.** Chưa có bằng chứng, nên phải thử.

---

## 4. So sánh ba phương án

| | A. Không DNA | B. View V2 tối thiểu | C. Giữ hiện tại |
|---|---|---|---|
| Director đọc | Kịch bản, nhân vật, Scene Intent, trạng thái truyện | Như A, thêm 1.105–1.357 ký tự của DNA chính | Như A, thêm toàn văn V1 |
| Thông tin thêm | Không | Lời hứa cảm xúc, biến đổi nhân vật, ranh giới tone; chung cho cả thể loại | Nhiều mô típ và chỉ dẫn viết truyện không thuộc việc của Director |
| Giá trị riêng đã chứng minh | Không cần | Chưa có | Chưa có |
| Nguy cơ thiên kiến | Thấp nhất, nếu sửa cả sổ tay | Thấp | Cao nhất |
| Token | Bớt khoảng 41.000 mỗi phiên | Gần bằng A | Như nay |
| Mã phải giữ | Không còn bộ nạp DNA | Giữ bộ nạp, kiểm hash, và phải nối với manifest V2 | Giữ hết |
| Phim `GENRE: NONE` | Chạy như mọi phim | Cần nhánh riêng | Cần nhánh riêng |

**Vì sao A hơn B.**

1. View V2 nói điều Writer đã đưa vào truyện: Writer V2 đã nhận ranh giới tone khi viết. Đầu file kịch bản cũng ghi thể loại và giọng phim, ví dụ P2 ghi "light drama-comedy".
2. Phim không có DNA vẫn phải được đạo diễn tốt. Nếu kiến trúc cần DNA mới diễn hay thì loại phim này thua thiệt ngay từ đầu.
3. Nếu kịch bản thiếu ý nghĩa cảnh, nơi sửa đúng là Scene Intent, không phải thêm DNA ở khâu sau.

**Điểm yếu nhất của A.** Scene Intent không phủ mọi cảnh, vì Writer chỉ viết khi cần. Số cảnh không có Scene Intent: 16/35 ở P1, 23/42 ở P2. Phép thử phải có loại cảnh này.

---

## 5. Kiến trúc tối giản đề xuất

```
Trước: kịch bản + nhân vật + Scene Intent + DNA V1 + sổ tay nghiêng về sỉ nhục ─► Director ─► Compiler
Sau:   kịch bản + nhân vật + Scene Intent            + sổ tay trung tính        ─► Director ─► Compiler
```

Không thêm bước, agent, bộ kiểm tra hay lượt gọi AI.

### Sửa sổ tay: thay, không thêm

`DIRECTOR.md:26–29` (khoảng 1.370 ký tự) thay bằng khoảng 800 ký tự trung tính:

> ### How people act on each other
> - Each line or look does something to the other person, and the answer gives, takes, refuses, plays along or lets it go. Know what each of them is trying to get at this moment, and let the next move come from how the last one landed. How light or how hard it is played comes from the scene: its words, its Scene Intent, the people and where the film stands.
> - When one person does something to another, see it land before the answer starts. Someone reads as beaten, won over or changed only when the script shows it; at that moment, see them, and then what they try next.
> - A group is people, not one block with one expression. The script says that they take part and on which side; how each one does it is yours.

- Giữ dòng 30–32: cảnh yên tĩnh, phản ứng, ánh mắt.
- Giữ dòng 14, trong đó có câu cho phép diễn hết lực. Đây là chỗ bảo vệ cao trào khỏi bị làm nhạt.
- Dòng 11 (những điều Director không được đổi) thêm một vế: *what people want and why, what they do that moves the story, and how the scene comes out*. Hiện dòng này chưa nói tới động cơ và kết quả.
- Bỏ dòng 16 (đoạn về DNA), và phần `genre_dna` ở dòng 63 và 80.

---

## 6. File cần đổi nếu Owner duyệt

Tất cả ở `D:\Seedance25-Pipeline`. Không đụng Contract, Compiler, continuity, ảnh tham chiếu, Writer, DNA V2 hay Retention.

| File | Thay đổi |
|---|---|
| `knowledge/DIRECTOR.md` | Như mục 5 |
| `src/director.mjs` | Bỏ bộ nạp DNA, dòng DNA trong brief, kiểm 8 chữ cuối |
| `src/run-v11.mjs` | Bỏ bốn chỗ dùng DNA |
| `tools/production_preset.mjs` | Bỏ bước gán DNA và `--dna` |
| `tools/genre_dna.mjs`, `config/genre-dna.json` | Xóa |
| `tests/director.mjs`, `tests/run-tests.mjs`, mẫu `square` | Bỏ kiểm tra DNA; thêm một kiểm tra rằng brief không nhắc DNA |
| `README.md`, `CLAUDE.md`, `AGENTS.md`, skill `chay-pipeline` | Sửa câu nói về DNA |

**Phim r045:** dữ liệu DNA cũ trong file được bỏ qua. Đầu vào dùng để tính "đã cũ" không có DNA, nên theo mã thì prompt cũ không bị mở lại. Cần một test xác nhận.

**Thứ tự với P5:** P5 đang sửa dở `DIRECTOR.md` (dòng 52) và `tests/run-tests.mjs`. Nên sửa A7 **sau khi P5 đã commit**, đúng ghi chú của A2. Nếu Owner muốn làm trước, phải tách riêng từng đoạn sửa.

`tools/dna.py pack` của Writer sẽ không còn ai gọi từ Seedance. Chỉ ghi nhận, không sửa trong A7.

---

## 7. Kế hoạch kiểm chứng

Chạy trên bản sao tạm, không sửa repo, không render. Cùng mô hình (`claude-sonnet-5-5`) và cùng Contract cho các nhánh.

### Phép thử 1: so A với B, trên phim V2

Cả hai nhánh dùng sổ tay trung tính. Nhánh B thêm view V2 của DNA chính.

| Cảnh | Lý do chọn |
|---|---|
| P1 EP01-S3, hiên nhà Alma | Từ chối gay gắt nhưng không có kẻ ác; có thông tin phải giấu người xem |
| P1 EP12-S1, sườn núi lúc sáng | Đám đông im lặng, kẻ sai mất chỗ đứng; **không có Scene Intent**. Dễ bị phóng thành sỉ nhục trước đám đông |
| P2 EP01-S3, bến tàu | Nhẹ, hài, năm người nói; **không có Scene Intent**. Dễ bị làm nặng |
| P2 EP08-S1, Nora bị đuổi | Xung đột nhưng hai bên vẫn quý nhau |

### Phép thử 2: so A với C, trên r045

Viết lại EP09-S2 (quán ăn đông) và EP07-S2 (bếp ấm) theo A, rồi so với bản đã có. Contract có sẵn. Phép thử này đo chung hai thay đổi: bỏ DNA V1 và đổi sổ tay.

### Cách chấm

Hai người đọc mới nhận cảnh gốc và hai bản prompt, không biết nhánh nào, thứ tự đảo. Mỗi nhận xét phải trích câu.

| Tiêu chí | Cách chấm |
|---|---|
| Trung thành với kịch bản | Lỗi cứng: thêm thoại, hành động nhân quả, động cơ, kết quả, hoặc lộ điều phải giấu |
| Diễn xuất, kể bằng hình, cường độ, nhịp, sáng tạo | So từng cặp: bản nào hơn, hoặc ngang |
| Context, token, thời gian | Đo từ nhật ký |

### Điều kiện chấp nhận A

1. A không có lỗi cứng về trung thành.
2. B không được cả hai người đọc chọn ở từ 3/4 cảnh, **với lý do truy được tới nội dung view**. Ngang nhau thì chọn A, vì đơn giản hơn.
3. A không nhạt hơn C một cách rõ ràng ở cảnh quán ăn.
4. Các test kỹ thuật không liên quan DNA cho kết quả như trước khi sửa.

Nếu B thắng theo điều kiện 2: xem thông tin đó có thuộc về Scene Intent không, trước khi nghĩ tới đưa DNA trở lại.

**Quy mô:** khoảng 26 phân đoạn, bằng khoảng 40% lượng Director của r045 (ước tính). Cộng Contract cho bốn cảnh và hai người đọc. Mẫu nhỏ nên kết quả chỉ có giá trị định hướng. Diễn xuất trên video thật thuộc A8.

---

## 8. Vấn đề chưa xác minh

| Vấn đề | Trạng thái |
|---|---|
| DNA V1 có gây khuếch đại không | Chưa tách được. Phép thử 2 chỉ cho thấy tác động gộp với sổ tay |
| 24/65 phân đoạn r045 chưa đọc chi tiết | Đã đếm phản ứng và âm thanh; chưa đọc câu chữ trong audit này |
| Chất lượng trên video thật | Chưa có. Mọi kết luận ở đây là về prompt |
| Phim lấy Bất công–Quả báo làm DNA chính | Chưa có phim đầy đủ nào chạy bằng kiến trúc hiện tại |
| **Toàn vẹn bàn giao** (từ A1) | Còn mở. Seedance không so kịch bản nhận được với bản Writer đã niêm phong. Ngoài phạm vi A7 |
| **Mới: cả P1 và P2 bị bước nhận kịch bản của Seedance chặn** | Đã kiểm. P1 dòng 327 có hai câu thoại trên một dòng. P2 dòng 33 ("BACK IN THE ATTIC:") bị hiểu nhầm là tên người nói. Phép thử sẽ chỉnh trên bản sao; cách sửa thật cần quyết trước A8 |

## Owner cần quyết

1. Chọn hướng A, gồm cả việc trung tính hóa sổ tay?
2. Cho chạy phép thử ở mục 7 trên bản sao trước khi sửa mã?
3. Việc sửa mã chờ P5 commit xong?

Đề xuất của tôi: đồng ý cả ba.
