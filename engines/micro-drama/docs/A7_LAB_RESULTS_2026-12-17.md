# A7 · Kết quả đối chứng trên lab

Ngày 17/12/2026. Chỉ chạy trên bản sao lab: chưa sửa mã production, chưa commit, chưa push, chưa render.

## Kết luận

1. **Chọn phương án A: Director không đọc DNA.** A và B tương đương. Trong 10 lượt chấm mù, mỗi bên được 5, tất cả đều ở mức "hơn nhẹ". B chưa cho thấy lợi thế rõ. Theo tiêu chí Owner đã đặt, tương đương thì chọn A.
2. **Cao trào không suy giảm nghiêm trọng ở bên nào.** Không có lỗi trung thành nghiêm trọng. B có một lỗi vừa, mâu thuẫn với cảnh kế tiếp.
3. **A kém bản lịch sử C ở một cảnh ấm của r045.** Cả hai người đọc đều chọn C, một người nói hơn rõ. Điều A làm hụt đã có sẵn trong Scene Intent, nên không phải do thiếu thông tin từ DNA. Phép so này không tách được nguyên nhân.
4. **Gỡ DNA không làm prompt cũ lỗi thời.** Chạy lại toàn bộ r045 bằng mã đã gỡ, 65/65 prompt giống từng byte.

**Giới hạn:** mỗi nhánh mỗi cảnh chạy một lần. Người đọc chấm prompt, chưa ai xem video. Kết quả đủ để nói "không thấy bằng chứng cần giữ DNA", không đủ để chứng minh A và B bằng nhau.

## Cách chạy

| Nhánh | Director nhận gì |
|---|---|
| **A** | Kịch bản, hồ sơ, Contract, Scene Intent, sổ tay trung tính. Không DNA |
| **B** | Như A, thêm một dòng brief trỏ tới view V2 (mục 3.1, 3.3, 3.5 của DNA chính; khoảng 1.300 ký tự) |
| **C** | `rhythm.json` và `shots.json` lịch sử của r045 (DNA V1, sổ tay cũ), dựng lại prompt bằng cùng compiler |

- **Model:** mọi Director dùng `claude-sonnet-5-5`, cùng model với r045. Mỗi cặp có hai người đọc `claude-opus-5-5`, không biết nhánh, thứ tự X/Y đảo nhau.
- **Giao thức** được ghi trước khi có đầu ra. Không chạy lại phiên nào.
- **Nền lab:** Seedance HEAD `f448fdcf` cộng 8 file P5 chưa commit; đã lưu diff và mã băm.
- **C chỉ là bằng chứng tham khảo.** Nó khác A ở DNA, sổ tay, số cảnh mỗi phiên và ngày chạy, nên không cho biết riêng tác dụng của DNA hay của sổ tay.

---

## 1. Toàn bộ kết quả

| Cảnh | Loại | Người đọc 1 | Người đọc 2 |
|---|---|---|---|
| P1 EP01-S3, hiên nhà | đối đầu, có sự thật giấu | B nhẹ | B nhẹ |
| P1 EP11-S1 + S3, mở cửa xả | **cao trào** | A nhẹ | B nhẹ |
| P1 EP12-S1, sườn núi | đám đông, không Scene Intent | A nhẹ | B nhẹ |
| P2 EP01-S3, bến tàu | nhẹ, vui, không Scene Intent | A nhẹ | B nhẹ |
| P2 EP08-S1, bị đuổi việc | đối đầu, sự thật lộ ra | A nhẹ | A nhẹ |
| r045 EP07-S2, căn bếp | ấm | **C rõ** | C nhẹ |
| r045 EP09-S2, quán ăn | đám đông, sỉ nhục rồi đổi chiều | ngang | C nhẹ |

Hai người đọc trái ý nhau ở 3/5 cặp A/B. Khác biệt vì vậy nằm trong mức dao động giữa các người đọc.

Nhịp cắt gần như nhau: A 125 shot, B 122 shot trên cùng thời lượng.

## 2. Nhận xét từng cặp, kèm trích dẫn

### P1 hiên nhà: B hơn nhẹ
- **B** cắt sang người nghe ở câu chốt: Maggie "loosens a fraction on 'right way'". Cửa khép lại cắt ngang Earl, "his mouth working on a word that will not come".
- **A** giữ máy ở người nói. Alma của A đúng Scene Intent hơn: "cold and exact… she is making sure the record is clean". Alma của B có lúc "her face soft behind it", hơi ngược ý cảnh.
- **Lợi thế của B từ đâu?** Từ cách cắt phản ứng và từ ánh mắt Earl nhìn chiếc lọ. View không nói gì về hai việc này. Việc Earl đã tin Maggie khi thấy chiếc lọ nằm sẵn ở dòng `HIDDEN FROM VIEWER` của cảnh.

### P1 mở cửa xả: ngang
- **A** cho Pike một nhịp câm sau câu "It just didn't fall": "His mouth starts to open for an answer and shuts". B không có nhịp này.
- **B** gộp tiếng sắt rên và nước phụt vào một khung, rõ nhân quả hơn. Maggie nói câu ấy "nearly gentle, the worst thing she could say to him".

### P1 sườn núi: ngang
- **A** giữ góc máy mạch lạc và để dành khoảnh khắc không ai quay lại cho đúng chỗ. Điểm yếu là hình ảnh đám đông quen tay: "A woman pulls a child closer, a man looks at his boots".
- **B** có khung hay: Pike buộc tội trong khi xe Maggie ở tiền cảnh. Nhưng B để lộ sớm việc đám đông quay lưng.

### P2 bến tàu: ngang
- **A** dí dỏm hơn: Nora liếc Cal, "bright with 'told you'"; nút dây buộc sai minh họa câu "He can't fold a map".
- **B** kiềm chế hơn và đặt câu tiếc nuối về Ed lên mặt Nora, "something between tenderness and shame". Điểm yếu: Nora phải "called through the window across the dock" với người đang đứng ngay cửa sổ.

### P2 bị đuổi việc: A hơn nhẹ
- **A** cho thấy vì sao Nora sẽ nhận lỗi thay: "her eyes flick toward the bow and back: he knows, and Cal could pay for it". Hai câu "Nobody told me" và "Somebody told you" nằm chung một khung, dồn hơn.
- **B** viết Cal "cannot hear the words", trong khi cảnh sau Cal nói "You sold her?".

### r045 căn bếp: C hơn
- **C** diễn đúng nguyên nhân Frank ở lại: "He has been watching Ethan, and finds that he is watching the boy laugh." Rồi mắt ông trượt xuống mối ghép.
- **A** tách chỗ ấy thành hai shot ngắn, trong đó "Gimme" chỉ một giây. A còn để Sarah mềm lòng sớm: "her face softens before she knows it".

### r045 quán ăn: C ngang hoặc hơn nhẹ
- **A** giàu chi tiết hơn: Ethan vuốt từng tờ tiền, "he squares each one with a fingertip". Nhưng A hiểu sai Victor hai lần: "not a promise but a hope" và "years ahead". Victor biết chắc tương lai, và thứ Hai ấy là ngày 20/10 sắp tới, không phải nhiều năm sau.
- **C** gọn hơn, dồn cả lời đề nghị vào một cú đẩy máy.

## 3. Điểm mạnh và suy giảm

| | Mạnh | Suy giảm |
|---|---|---|
| **A** | Diễn xuất có tác nhân rõ, nhịp câm của Pike, chồng lời tự nhiên, không lỗi nào phá cảnh sau | **Nước mắt sớm ở P2: bốn lần "wet", B không có lần nào.** Thỉnh thoảng dùng hình ảnh quen tay |
| **B** | Cắt phản ứng tốt ở hiên nhà, kiềm chế hơn ở P2 | Một lỗi trung thành vừa, vài ghi chú ví von khó diễn, vị trí máy đôi lúc mâu thuẫn |
| **C** | Nhân quả trong căn bếp rõ, gọn | Vài thêm thắt nhỏ, như tiếng "mallet-tap" không có trong kịch bản |

**Điểm đáng cân nhắc nhất cho B là nước mắt ở P2.** View có câu "Truyện nhẹ không cần một nỗi đau để được coi là sâu", có thể đã giúp B tiết chế. Đây là suy luận từ một lần chạy. Hồ sơ Nora đã có thông tin tương đương ("don't make a fuss", giọng "warm, flat, no argument"), và ở cảnh A có hai lần "eyes wet", cả hai người đọc vẫn chọn A. Vì vậy tôi không coi đây là lý do đưa DNA trở lại, nhưng cần nhìn lại ở phim thật.

## 4. Cao trào, cảnh nhẹ, đám đông, cảnh không có Scene Intent

- **Cao trào:** giữ đủ lực ở cả hai bên. Máu trên vành bánh xe, câu chốt của Maggie và bàn tay không khép lại đều có mặt.
- **Cảnh nhẹ:** A vẫn hài và nhẹ. Sổ tay trung tính không làm cảnh phẳng, nhưng A buồn sớm ở cuối cảnh.
- **Đám đông:** các nhân vật phản ứng khác nhau, không thành một khối. Ở quán ăn, A không yếu hơn C rõ rệt.
- **Cảnh không có Scene Intent:** ba cảnh thuộc nhóm này (EP11-S1, EP12-S1 và bến tàu) đều chạy tốt ở cả hai nhánh. Không có lý do bắt buộc Scene Intent cho mọi cảnh.

## 5. Context, token, thời gian

**Đo được** (mỗi phiên một lần):

| Phiên | Thời gian | Đỉnh context | Đọc cache | Đầu ra | Chi phí |
|---|---|---|---|---|---|
| A · P1 | 640 s | 174.066 | 4,88 triệu | 99.437 | $2,65 |
| B · P1 | 596 s | 178.876 | 4,54 triệu | 91.033 | $2,52 |
| A · P2 | 908 s | 227.402 | 5,23 triệu | 139.002 | $3,33 |
| B · P2 | 647 s | 192.053 | 5,81 triệu | 96.524 | $2,88 |
| A · r045, 6 phân đoạn | 481 s | 159.390 | 2,93 triệu | 80.432 | $2,01 |
| C · r045, mỗi phiên khoảng 16 phân đoạn | 19–20 phút | 353.823–366.754 | 10,98–14,11 triệu | 156–175 nghìn | không so |

Cả phép thử tốn khoảng **$21,7**, gồm $2,98 chuẩn bị Contract và $5,29 cho người đọc.

- **A không rẻ hơn B trong lần đo này.** View V2 chỉ khoảng 1.300 ký tự nên gần như không tốn gì. Chênh lệch là dao động giữa các phiên.
- **Phần tiết kiệm thật đến từ việc bỏ DNA V1.** Ước tính mỗi phiên bớt khoảng 41.000 token context, và các lượt gọi sau không phải đọc lại phần đó. Con số này quy từ số ký tự, chưa đo trực tiếp.
- Không được so A với C theo tổng, vì số phân đoạn mỗi phiên khác nhau.

## 6. Lỗi trung thành

Không nhánh nào đổi thoại, thứ tự sự kiện hay kết quả.

| Mức | Nhánh | Lỗi |
|---|---|---|
| **Vừa** | B | P2 EP08-S1-C: Cal "cannot hear the words", làm mất nguyên nhân của cảnh sau |
| Nhỏ | B | Lộ sớm móc đèn trống ở P2 và việc đám đông quay lưng ở P1 |
| Nhỏ đến vừa | A | r045 EP07-S2-B: Sarah mềm lòng trước lúc kịch bản cho phép |
| Nhỏ | A | r045 EP09-S2: hiểu sai sự chắc chắn của Victor, hai chỗ |
| Nhỏ | A | P1 EP12-S1-A: thêm người phụ nữ kéo con lại |
| Nhỏ | C | Frank đọc giờ "not unkindly", nhẹ hơn ý cảnh |

Hai hiện tượng xuất hiện ở cả A và B do cách cắt lab: cảnh EP11-S1 bị nối từ cảnh hiên nhà vì lab chỉ lấy một phần tập. Không tính là lỗi của Director.

## 7. Kết luận trên bằng chứng

**Chọn A.**

- B không có lợi thế rõ, và lợi thế nhẹ ở hiên nhà không đến từ nội dung view.
- B có lỗi trung thành nặng nhất trong phép thử A/B.
- A bớt một nguồn đầu vào, một cơ chế đồng bộ phiên bản và một điểm có thể dừng phim.
- Cảnh A thua C cho thấy Director đôi khi dùng chưa hết Scene Intent. Đưa DNA lại không xử lý việc này.

**Về sổ tay trung tính:** giữ nguyên bản đã thử, không thêm quy tắc chống nước mắt hay chống cắt vụn. Một lần chạy chưa đủ để viết quy tắc. Tôi cũng chưa chứng minh được sổ tay mới hay hơn sổ tay cũ, vì phép thử không có nhánh tách riêng việc đó.

## 8. Phạm vi sửa mã đề xuất

Tôi đã viết và chạy thử bản vá trên bản sao lab.

| Phần | Thay đổi | Dòng bỏ / thêm |
|---|---|---|
| `src/director.mjs`, `src/run-v11.mjs` | Bỏ nạp DNA, dòng DNA trong brief, kiểm tra "8 chữ cuối", điểm dừng vì thiếu DNA | 42 / 9 |
| `tools/genre_dna.mjs`, `tools/production_preset.mjs` | Xóa file thứ nhất; preset không hỏi DNA nữa | 85 / 5 |
| `config/genre-dna.json` | Xóa | 4 / 0 |
| `tests/director.mjs`, `tests/run-tests.mjs` | Bỏ test DNA, thêm test phim cũ còn ghi DNA vẫn chạy | 72 / 21 |
| `knowledge/DIRECTOR.md` | Bản trung tính đã thử | 15.646 → 14.865 byte |
| `README.md`, `CLAUDE.md`, `AGENTS.md`, `SKILL.md` ở `.claude` và `.agents` | Bỏ câu nói về DNA. Báo cáo trước thiếu bản `.agents` | chưa vá thử |

**Kiểm phụ thuộc:**

| Việc | Kết quả |
|---|---|
| Bộ test | 273 đạt trước khi gỡ; 270 đạt, 0 lỗi sau khi gỡ (bớt 4 test DNA, thêm 1) |
| `film.json` cũ | r045 còn nguyên `genre_dna` vẫn chạy, file không bị sửa |
| Prompt cũ | **65/65 giống từng byte**; 694 file xuất và `PENDING.md` cũng giống |
| Đánh dấu lỗi thời | Không có dấu mới. EP14-S2-A đã lỗi thời từ trước ở cả hai bản, không do DNA |
| Lệnh cũ có `--dna …` | Vẫn chạy, in một dòng báo tham số không còn dùng |
| Cache | Dấu vết quyết định lỗi thời không chứa DNA hay sổ tay, nên đổi hai thứ này không buộc làm lại |

**Điều kiện:** commit P5 trước, rồi mới áp bản vá, vì hai bên cùng chạm `DIRECTOR.md` và `tests/run-tests.mjs`. Lệnh `dna.py pack` bên Writer sẽ không còn ai gọi; để nguyên, xét dọn ở A8.

### Ba lỗi đầu vào, đề xuất xử lý trước A8

Lab chỉ sửa định dạng trên bản sao. File Writer đã niêm phong không bị chạm.

| Lỗi | Thuộc về | Đề xuất |
|---|---|---|
| **P1, dòng 327:** hai câu thoại trên một dòng, chen `To Maggie:` ở giữa | **Writer vi phạm hợp đồng đầu ra.** Thẻ 05 đã quy định người nghe đặt trong ngoặc sau tên | Sửa P1 qua quy trình Writer rồi niêm phong lại. Mở rộng thông báo sẵn có trong `gate.py` về tiêu đề cảnh không đọc được, để báo cả dòng thoại sai dạng. Không thêm bước mới |
| **P2, dòng 33:** "BACK IN THE ATTIC: her bare feet…" bị coi là thoại | **Bộ đọc của Seedance.** Câu hợp lệ; danh sách nhận dạng có "BACK TO" nhưng thiếu "BACK IN" | Thêm "BACK IN" vào `src/intake.mjs:28`, kèm một test. Đã thử: P2 gốc đọc được, 25 kịch bản cũ không đổi kết quả |
| **Toàn vẹn bàn giao (A1):** Seedance ghi mã băm lúc chép nhưng không đối chiếu với bản Writer đã niêm phong | **Chỗ nối giữa hai repo** | Khi `init`, so file vừa chép với mã băm Writer đã có. Dùng lại mã băm sẵn có, không thêm bước. Chưa thử |

## 9. Chưa xác minh

1. **Video.** Chưa render, nên chưa biết khác biệt trên chữ có thành khác biệt trên màn hình không.
2. **Độ lặp lại.** Mỗi nhánh chạy một lần. Chưa biết nước mắt sớm là thói quen của A hay ngẫu nhiên.
3. **Tác dụng riêng của sổ tay trung tính.** Chưa có phép thử tách riêng.
4. **Phạm vi DNA.** Chỉ thử với BATCONG_QUABAO và TRUNG_SINH. Chưa thử bốn DNA còn lại hay phim `GENRE: NONE`.
5. **Cả phim.** Chỉ thử một số cảnh, chưa biết Director giữ mạch thế nào qua cả phim khi không có DNA.
6. **Bảo lưu của A6 vẫn nguyên.** Phép thử này không chứng minh gì thêm về chất lượng kịch bản hay khả năng phát hiện của QC.

## Bằng chứng

`D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\docs\a7_lab_20261217\`

| Thư mục | Nội dung |
|---|---|
| `nen\` | Giao thức, trạng thái nền, diff P5, sổ tay trung tính, hai view, diff định dạng đầu vào |
| `prompt\` | Prompt, shots và rhythm của từng cặp |
| `nguoi_doc\` | 14 bài chấm nguyên văn; dòng đầu ghi X, Y là nhánh nào |
| `thu_go_dna\` | Bản vá thử và kết quả test |

Hai repo không có thay đổi mã. Tám file P5 còn nguyên, mã băm diff vẫn là `acef459c…`.
