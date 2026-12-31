# P4 — Tinh gọn toàn bộ pipeline Writer và Seedance

15/12/2026. W = `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`, S = `D:\Seedance25-Pipeline`. Chưa commit, chưa render, chưa chạy phim mới.

**Kết luận.** Hai repo nay chỉ còn một kiến trúc vận hành và một sổ đăng ký DNA. Mã nguồn S giảm 30%, bản giao việc của một phim giảm khoảng 96%, và đạo diễn viết nhịp dựng cùng bảng góc máy trong một lượt cho cả cảnh. Về mặt kỹ thuật, hệ thống sẵn sàng cho P5. Chất lượng phim chưa được chứng minh: chưa có video nào làm từ bản này.

Ký hiệu số liệu: **[đo]** là đếm trên file thật hoặc lượt chạy thật; **[ước]** là suy ra từ cấu trúc.

## 1. Kiến trúc trước và sau

| | Trước P4 | Sau P4 |
|---|---|---|
| Writer → Seedance | `final script.md`, `characters.md`, kèm bộ máy Performance Map cho phim cũ | Hai file, Scene Intent nằm trong cảnh. Phim cũ có Map: S đọc Map thành Scene Intent |
| DNA | `registry.json`, manifest, danh sách riêng | `genres/DNA INDEX.md`, cả hai repo cùng đọc |
| Seedance | reference → contract → nhịp từng segment → góc máy từng segment → prompt, cùng các tầng diễn xuất cũ và V1 | reference → contract (sự thật) → **một lượt đạo diễn cho cả cảnh** → prompt |
| Kiến thức nghề | Thẻ rời và quy tắc dán lại vào từng bản giao việc | Hai sổ tay (`knowledge/CONTRACT.md`, `DIRECTOR.md`), đọc một lần mỗi phiên |
| Phim cũ ở S | Nhiều nhánh mã chạy song song | Chỉ chạy phim `director/1`; phim cũ làm tiếp bằng bản checkpoint |

Phân quyền giữ như P1–P3: Writer quyết nội dung, lời thoại, ý đồ và sự thật; đạo diễn quyết cách thể hiện; mã giữ sự thật vật lý.

## 2. Đã loại bỏ

**Seedance**
- Performance DNA, Performance Stage, Acting V1/V2, enum và validator diễn xuất, bộ kiểm ngữ nghĩa cũ, đường chạy V1.
- 6 module trong `src`, 8 thẻ kiến thức, 5 công cụ chỉ phục vụ kiến trúc cũ.
- Hơn 40 mã kiểm (PD, PM, PMAP, SA, RM1/3/4/7, L6–L9, L12, W6, WS1…). Có thêm một mã mới, `STG`, để kiểm trường dàn cảnh.
- 70 báo cáo cũ ở gốc repo chuyển vào `docs/history/`, không xóa.

**Writer**
- `tools/perfmap.py`, `qc_only.py`, thẻ `PERFORMANCE_MAP.md`, bước tự sửa Map trong mỗi lô viết, `registry.json`.
- Đổi tên phim hay logline ở đầu kịch bản không còn đóng cổng. Ở r041 lỗi này tốn hai lượt kiểm lại.

**Cơ chế gây vòng sửa vô ích**
- `STALE` chỉ còn phát sinh khi nội dung mà segment phụ thuộc bị đổi. Đổi ảnh hay dàn cảnh không còn gây `STALE`.
- `run --scene` báo lỗi của riêng cảnh đó ngay trên màn hình, không ghi đè báo cáo của phim.
- Cảnh báo lint trên dữ liệu r044 giảm từ 284 xuống gần 0 **[đo]**.

**T-G2:** nguyên nhân là ảnh tham chiếu được thay sau khi khóa mẫu so sánh. Test này chỉ bảo vệ đường chạy V1, nên được bỏ cùng đường chạy đó, không sửa cho xanh.

Dữ liệu phim, ảnh, prompt đã khóa và sáu DNA còn nguyên; sáu thư mục DNA trùng từng byte với checkpoint **[đo]**.

## 3. Rhythm và Shot Plan: gộp lượt viết, giữ hai file

Đạo diễn nhận một bản giao việc cho cả cảnh và viết `rhythm.json` cùng `shots.json` trong một lượt. Vẫn giữ hai file vì các phép tính giây, độ phủ beat và lời thoại đọc chúng riêng. Nhịp cắt, reaction, cut-on-action và thoại qua góc máy nằm trong sổ tay đạo diễn.

Thử thật trên EP01-S2 của r044 (2 segment, 29 giây mỗi đoạn), một agent mới:

| | P1 | P4 |
|---|---|---|
| Số lượt kiểm tới khi sạch | 8 (4 + 4) | 4, cho cả hai segment |
| Giá trị phải điền ở nhịp và góc máy | 555 và 559 (bản r044 gốc, trước P1) | 385 và 367 |
| Thời gian, token | chưa đo | 6,1 phút; 192.195 token, gồm đọc DNA, kịch bản và sổ tay |

Đây là **một mẫu**. Agent nêu năm chỗ sổ tay thiếu và ba câu do mã chèn bị sai hoặc lặp:
- Đã bổ sung các chỗ sổ tay thiếu.
- Đã sửa câu "still shows the same" lặp 7 lần và câu máy quay tự mâu thuẫn.
- Đã sửa một lỗi báo sai: tờ giấy đọc ở segment trước bị cấm vào khung ở segment sau.

Prompt và kế hoạch của lần thử: `docs/p4_evidence/`.

## 4. Không gian, ngày đêm, ảnh tham chiếu

**Không gian**
- Đạo diễn đổi quan hệ đứng giữa các nhân vật bằng `staging` ngay trong bảng góc máy. Không phải sửa Contract, không làm segment khác `STALE`, và quan hệ mới được giữ sang segment sau.
- Đổi vị trí, tư thế, vào hay ra cảnh vẫn là sự kiện của truyện, do Contract giữ.
- Tầm với chỉ là hướng dẫn trong sổ tay, không có validator.

**Ngày đêm**
- Thời điểm lấy từ tiêu đề cảnh. Cảnh nối liền kế thừa; sau khoảng nhảy mà kịch bản không nói thì pipeline hỏi.
- Ánh sáng và thời tiết giữ nguyên trong cùng thời điểm, trừ khi Contract ghi thay đổi có lý do. Hồi tưởng và tuyến song song theo tiêu đề của chính chúng.

**Ảnh**
- Một địa điểm có thể có ảnh riêng cho từng thời điểm, ví dụ `LOC-VIVIAN-OFFICE@night`, sửa từ ảnh gốc để giữ kiến trúc.
- Thiếu ảnh đúng thời điểm thì segment chờ ảnh; ảnh sai không bao giờ được gắn.

**Kiểm trên r044 [đo]:** 33 cảnh đều ra đúng thời điểm theo kịch bản. 18 segment gắn ảnh biến thể ngày hoặc đêm ở bốn nơi: mặt tiền nhà, văn phòng Vivian, phòng làm việc và bếp. Cả 95 segment biên dịch không lỗi.

**Còn một lỗi ở kịch bản r044, tôi không sửa:** tập 8 cảnh 1 có chữ "The next day" trên cảnh đêm. Đề nghị đổi thành "The next night".

## 5. Thêm một DNA

1. Đặt file DNA vào `genres/`.
2. Thêm một dòng vào `genres/DNA INDEX.md`.

Không sửa mã, workflow, schema hay danh sách nào ở cả hai repo. DNA mới dùng được làm DNA chính, đồng chi phối hoặc bổ trợ.

Nâng phiên bản: đặt file mới, sửa dòng đăng ký. Phim cũ vẫn dùng đúng bản nó đã ghi, tìm theo mã băm; không thấy thì dừng, không thay bản khác. Năm bản cũ mà các phim đã dùng nằm ở `genres/_versions/`.

Đã kiểm ở cả hai repo bằng DNA giả lập trong thư mục tạm; thư viện thật không có DNA giả. Hướng dẫn: `docs/ADD_NEW_DNA.md`.

## 6. Tích hợp Writer – Seedance

Tôi cho runner thật viết hai lần tập 1–5 của r044 từ thiết kế có sẵn (`runs/t6-p4-write`, `runs/t7-p4-hook`), rồi đưa bản thứ nhất sang S tới bước giao việc đầu tiên.

| Điểm cần kiểm | Kết quả |
|---|---|
| Người viết tự đo và tự chỉnh thời lượng | **Chạy thật.** Lần 1: 12,0 → 9,2 phút. Lần 2: 11,4 → 8,4 phút. Kế hoạch 8,9. Người viết báo đã bỏ việc và câu lặp, giữ lượt đối đầu và khoản trả |
| Scene Intent | Đúng vai trò: nói ý đồ và điều giấu, không chỉ đạo diễn |
| DNA sang S | Tự nhận đúng DNA và phiên bản từ lượt Writer |
| Hook đúng thời điểm IDEA định | **Có lỗi, đã sửa một phần** (dưới đây) |
| Tiêu đề cảnh | **Có lỗi, đã sửa:** người viết ghi `MONTAGE — …`, S dừng khi nhận kịch bản. Lệnh đo nay báo ngay trong lô; ở lần 2 người viết tự sửa |

**Hook.** IDEA 44 đòi trong 30 giây đầu người xem đã thấy dấu hiệu quyền lực của Vivian. Ước tính cuộc gọi kết thúc ở giây 56 trong kịch bản r044 đã duyệt, giây 73 ở lần thử 1. Trước đây không có số đo nào cho thấy điều này.

Nay `runtime.md` ghi phim đang ở câu nào tại giây 30, và thẻ thiết kế, thẻ viết, chuẩn QC coi mốc IDEA định là một phần của cam kết. Lần 2 còn khoảng 53 giây, **vẫn trễ**, vì thiết kế cũ của r044 đã khóa tám nhịp vào đoạn mở. Cách chọn nhịp mới ở bước thiết kế chưa được chạy thử.

## 7. Số liệu trước và sau

"Trước" là trước P1 nếu không ghi khác.

| Seedance | Trước | Sau | |
|---|---|---|---|
| Lượt viết của AI cho phim 33 cảnh, 95 segment | Khoảng 225 lượt theo 227 bản giao việc | 66 lượt (33 contract, 33 đạo diễn), thêm 1 reference | [đo] số bản giao việc |
| Bản giao việc cả phim | 6,23 MB | 0,27 MB, thêm 23 KB sổ tay đọc một lần mỗi phiên | [đo] |
| Mã nguồn `src` | 12.026 dòng, 28 file | 8.711 dòng, 24 file | [đo]; 12.409 ngay trước P4 |
| Mã kiểm khác nhau | 122 | 89 | [đo] |
| Test | 5.572 dòng | 4.275 dòng | [đo] |
| Tài liệu điều phối mỗi phiên | khoảng 83 KB | khoảng 21 KB | [đo] so với ngay trước P4 |
| Chi phí và thời gian cả phim | r044 khoảng $142, 20–30 agent | Chưa đo | Cần P5 |

| Writer | Trước | Sau | |
|---|---|---|---|
| Một lô 5 tập | $2,26; 7,2 phút; 47.600 token ra | $1,62 và $1,66; khoảng 5,2 phút; khoảng 35.000 token ra, đã gồm tự đo và viết lại | [đo] r044 so với t7, t6; không tính lượt nạp chung |
| Lượt gọi một phim 15 tập | 31 | 25 | [ước] bỏ 6 lượt sửa Map |
| Mã công cụ | 4.893 dòng | 4.366 dòng | [đo] so với trước P3 |
| Workflow và thẻ bước | 183 KB | 167 KB | [đo] so với trước P3 |
| Chi phí cả phim | $30,85–75,71 | Chưa đo | Cần P5 |

**Độ dài prompt.** Prompt của hai segment thử dài 9.218 và 8.870 ký tự, so với 5.495 và 6.209 trước P1. Việc làm ngắn đã dừng ở chỗ bỏ câu lặp, không đặt giới hạn số từ.

| Route | Ảnh | Prompt | Với r044 |
|---|---|---|---|
| `888api-30img` (mặc định) | 30 | Không khai báo trần | Nhiều nhất 14 ảnh một clip; 76 clip, 19 clip ghép. Dữ liệu này đa phần mang prompt cũ, nên clip thật sẽ dài hơn |
| `888api-manual-ui` | 10 | Ngân sách ghép 6.500 ký tự | Prompt mới vượt ngân sách: có cảnh báo và không ghép clip. 3 clip quá 10 ảnh |

## 8. Kiểm thử trên bản cuối

| | Kết quả |
|---|---|
| Seedance `tests/run-tests.mjs` | **268 đạt, 0 lỗi** (trước P4: 381 đạt, 1 lỗi). Số test giảm vì bỏ test của kiến trúc cũ |
| Writer, ba bộ test | **214 chạy, 0 lỗi** (trước P4: 239). Giảm vì bỏ test của Map |
| Cổng của các phim Writer cũ | Giống hệt trước P4 |
| Dữ liệu r044 qua S | 95 segment xuất, 76 clip, 0 lỗi |
| Khôi phục checkpoint | Cả hai chạy được ở thư mục riêng: W qua 239 test cũ, S xuất lại phim `the-street` |

## 9. Chưa xác minh

1. Chất lượng video, diễn xuất, giọng, và việc Seedance có theo hết prompt gần 10.000 ký tự không.
2. Route `888api-30img` chưa render thử; giới hạn thật về độ dài prompt và số ảnh chưa biết.
3. Lượt đạo diễn gộp mới thử trên một cảnh; chưa thử phim nhiều DNA hay cảnh đông người.
4. Chi phí, thời gian và số vòng sửa của trọn một phim.
5. Hook đúng mốc IDEA khi thiết kế từ đầu bằng thẻ mới.
6. Ảnh ngày và đêm của cùng một nơi có giữ đúng kiến trúc không.

## 10. Rủi ro và khôi phục

| Rủi ro | Xử lý |
|---|---|
| Phim S cũ không chạy trên mã mới | Dùng bản checkpoint ở thư mục riêng |
| Bỏ bớt kiểm tra làm lọt một lỗi | Lời thoại, nhận diện, thời lượng, vị trí, trình tự, điều giấu và giới hạn route vẫn được kiểm. Nếu P5 thấy lỗi lọt, sửa đúng lỗi đó |
| Prompt dài bị bỏ sót chi tiết | P5 nên render trước 2–3 clip dài nhất rồi mới chạy cả phim |

Khôi phục theo `RESTORE.md` trong hai checkpoint. **Nếu quay lại toàn bộ thì quay lại cả hai repo cùng lúc**, vì bản cũ và bản mới đọc hai sổ DNA khác nhau.
- W: `docs/checkpoint_pre_p4_20261215/`
- S: `work/checkpoints/pre-p4-simplification-20261215/`
