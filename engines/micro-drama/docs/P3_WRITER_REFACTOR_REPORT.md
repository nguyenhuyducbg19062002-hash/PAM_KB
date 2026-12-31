# P3 — Cải tổ Writer: báo cáo

Ngày 15/12/2026. Writer: `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV` · Seedance: `D:\Seedance25-Pipeline`. Chưa commit, chưa render, chưa sửa DNA, chưa làm P4.

**Kết luận.** Writer giờ chỉ giao hai file nội dung: `final script.md` (có Scene Intent trong cảnh) và `characters.md`. Performance Map riêng đã bỏ với phim mới. Các mẫu thử cho thấy thoại, nhân vật đối lập và đám đông tốt hơn; QC vẫn bắt đủ lỗi đã cài. Đó là mẫu nhỏ, do AI đọc mù chấm, **chưa có phim nào chứng minh**. Kiến trúc đã được Owner duyệt. Hai việc còn lại (thời lượng, liên tục thời gian) đã xử lý, xem mục 11. Phần ngày/đêm nằm ở Seedance để lại cho P4.

## 1. Kiến trúc trước và sau

| | Trước | Sau |
|---|---|---|
| Bước viết | Viết tập → viết Map từng tập → công cụ kiểm Map → vòng sửa Map | Viết tập, Scene Intent ngay trong cảnh |
| Kiểm kịch bản | Lượt người xem lần đầu + lượt kiểm Map (khi có) + QC chính nạp cả spec Map và thẻ kiểm thiết kế | Lượt người xem lần đầu (bản đã bỏ Scene Intent) + QC chính |
| Giao cho Seedance | Kịch bản, hồ sơ, Map | Kịch bản, hồ sơ |
| Quyết định cách thể hiện | Cả Writer (ngoặc, Map) và Director | Chỉ Director |

Số bước 0–9, hai cổng và người kiểm độc lập giữ nguyên. Không thêm agent, công đoạn hay file đầu ra.

## 2. Cơ chế bỏ, gộp, thay, giữ

- **Bỏ:** Map riêng cho phim mới, các lượt `-maps` và `-mapfix`; luật mỗi câu thoại phải có "ít nhất một việc" theo danh sách; mẫu hồ sơ nhân vật phải điền; gợi ý ghi ngoặc giọng (`low`, `quietly`); các bảng thiết kế lập lại ở QC kịch bản.
- **Gộp:** ý nghĩa diễn xuất vào cảnh; thời điểm và môi trường vào `Facts to preserve` và tiêu chí liên tục (G8) sẵn có.
- **Thay:** trần thời lượng cứng thành ước tính có sai số ±10% ở cổng; chỉ khi ra ngoài mới là lỗi. Cách tính cũng đã đổi (mục 11).
- **Giữ:** sáu DNA (24 file khớp mã băm), lượt người xem lần đầu, hook chấm riêng và trước mọi mặt khác, Visual Storytelling của DNA, cổng và niêm phong, phép kiểm vai trò nhân quả, cam kết IDEA.

"Mục 4F" trong yêu cầu: repo Writer không có mục mang tên này. Tôi hiểu là phần phát hiện mở phim yếu đã triển khai trước đây (G1) và giữ nguyên chức năng đó.

## 3. Nhân vật và thoại

- **Hồ sơ** viết tự do, quanh bốn điều: theo đuổi gì và lý lẽ, cách lấy điều mình muốn, thế trong từng quan hệ, cách dùng lời nói. Tách nét ổn định khỏi phản ứng theo tình huống. Thẻ ghi rõ: kín đáo không có nghĩa là nói nhỏ, nói chậm hay giấu mặt.
- **Người phụ họa, đám đông** có lợi ích, nỗi sợ và điều làm họ đổi phe.
- **Thoại** được định nghĩa bằng việc người nói làm với người nghe; câu hạ nhục thứ hai hay câu phụ họa không bị coi là thừa.
- **Nhân vật trung tâm khi bị ép:** người xem phải thấy cú ép trúng chỗ nào và vì sao họ im, đáp hay bỏ đi. Thêm sau khi thử nghiệm lộ ra điểm yếu này (mục 8).

## 4. Định dạng kịch bản

```
**EXT. HOLLIS ROW HOUSE — NIGHT — CONTINUOUS**

**VIVIAN** "This is my house."
> SCENE INTENT: điều nhân vật thật sự muốn, nghĩ, giấu hay cảm thấy, và vì sao.
> HIDDEN FROM VIEWER: điều nhân vật biết mà khán giả chưa được biết.
```

- Scene Intent không bắt buộc, không lặp lại trang. Điều khán giả cần thì phải nằm trên trang.
- Writer không chỉ đạo nét mặt, ngữ điệu, âm lượng, nhịp nói, góc máy, nhịp cắt. Phản ứng mà người xem phải thấy để hiểu chuyện vẫn là hành động của truyện.
- DNA là kiến thức để vận dụng, không chép thành chỉ đạo diễn.
- Mọi tiêu đề cảnh ghi sáng hay tối, kể cả cảnh nối liền.

## 5. Tương thích Writer – Seedance

- Seedance đọc Scene Intent tách khỏi thoại và hành động: không thành nhịp diễn, không vào prompt, xuất hiện đúng một lần tại đúng chỗ trong brief của Director.
- Lời của `HIDDEN FROM VIEWER` lọt vào prompt thì bị chặn bằng luật có sẵn.
- Brief nói rõ cách thể hiện là việc của Director; gợi ý diễn trong kịch bản cũ chỉ là gợi ý.
- Phim cũ có Map vẫn đọc được. Kịch bản có Scene Intent thì không nhận Map, nên không nạp hai lần.
- DNA của phim vẫn lấy từ dữ liệu lượt chạy Writer.

## 6. QC

- Thứ tự mới: xem như khán giả → IDEA và chuẩn → viết đánh giá → mới mở thiết kế và Scene Intent.
- Thêm trạng thái `ghi nhận`: lỗi nhãn hay chi tiết không làm người xem mất gì thì không mở vòng sửa. Thẻ cấm hạ một lỗi thật xuống mức này.
- G8 có đoạn riêng về thời gian và môi trường (mục 11).

## 7. Lỗi ngày/đêm ở r044 THE HOUSE I GAVE YOU

Đã xem kịch bản, hợp đồng cảnh, ảnh tham chiếu và prompt cuối. Không có file video, nên **tôi chưa xác nhận được cảnh nào trên phim bị sai**.

| Nơi | Bằng chứng | Xử lý |
|---|---|---|
| Writer | Ep8 cảnh 1 ghi NIGHT nhưng chữ dẫn là "The next day"; các cảnh CONTINUOUS, LATER, MONTAGE không ghi sáng hay tối | **P3, đã sửa quy trình** |
| Ảnh tham chiếu | Mỗi địa điểm một ảnh, một ánh sáng: văn phòng Vivian (ảnh ban ngày) dùng cho cảnh đêm EP08-S1, EP09-S1; mặt tiền Habersham (ảnh đêm) dùng cho cảnh ngày EP14-S1, EP15-S1, EP15-S2 | P4 |
| Trạng thái kế thừa | Ánh sáng là chữ tự do từng cảnh, không so với cảnh trước: EP10-S1 "Evening" → S2 nối liền "Dusk" → S3 "Evening" | P4 |
| Prompt cuối | EP08-S3 không có từ chỉ thời gian; nơi khác chỉ nói ở cuối prompt; prompt cũ còn bảo lấy ánh sáng từ ảnh | P4 |

Phần nặng nhất nằm ở Seedance: ảnh sai ánh sáng được gửi kèm mà không có gì nói ánh sáng nào thắng.

- **Đã làm ở P3:** dòng thời gian của `Facts` ghi ngày, buổi và môi trường từng cụm; tiêu đề luôn có ánh sáng; chữ dẫn, thoại và ánh sáng cùng nói một thời điểm; đổi ngày/đêm là lựa chọn có lý do. Seedance hiểu tiêu đề kiểu `NIGHT — CONTINUOUS`; ranh giới cảnh của 11 phim hiện có không đổi.
- **Để P4, dùng Ledger sẵn có:** kế thừa thời điểm và môi trường theo cảnh; đưa vào brief và đầu prompt; chọn ảnh hoặc ghi đè ánh sáng của ảnh.
- **Để P4, ảnh tham chiếu bối cảnh theo ngày/đêm:** chỉ tạo biến thể khi kịch bản thật sự dùng nơi đó ở thời điểm khác. Biến thể giữ nguyên kiến trúc, bố cục và vật cố định, chỉ đổi ánh sáng và trời. Ở r044, hai nơi cần là văn phòng Vivian (thêm đêm) và mặt tiền Habersham (thêm ngày).
- **Nên sửa riêng cho r044:** chữ dẫn Ep8 cảnh 1 thành "The next night". Tôi chưa sửa.

## 8. Kết quả kiểm tra

**Kỹ thuật**

| Phép kiểm | Kết quả |
|---|---|
| Test Writer | 167 + 39 + 33 đạt |
| Test Seedance | 381 đạt, 1 hỏng (T-G2). Lỗi này có từ trước P1, số liệu không đổi |
| Bộ đọc cũ và mới trên 36 kịch bản cũ | Không khác |
| Cổng của các lượt chạy cũ | 78/78 kết quả giữ nguyên |
| Kịch bản mới do AI viết, đọc bằng Seedance | Không lỗi; nhịp diễn giống hệt khi có và không có Scene Intent |

**Viết, đọc mù** (người đọc là AI, không biết bản nào mới; mỗi bản là một lần viết)

| Mẫu | Kết quả |
|---|---|
| r044 Ep6–7 | Bản mới thắng ở cả 2 người đọc, mức nhẹ đến rõ |
| r042 Ep11, thẻ bản đầu | Chia đôi. Cả hai chê nhân vật chính mờ nhạt, lý do im lặng không có trên trang |
| r042 Ep11, sửa lần 1 | Bản cũ thắng nhẹ, cùng lý do |
| r042 Ep11, thẻ cuối | Bản mới thắng nhẹ đến rõ, nhân vật chính sống hơn |
| r044 Ep8–9 | Bản mới thắng rõ đến lớn so với bản nháp thật của r044; bản mới dài hơn khoảng 60%, và bản nháp cũ do runner viết chứ không cùng điều kiện thử |
| Hồ sơ nhân vật r044 | Bản mới thắng ở cả 2 người đọc: sâu hơn, ít khuôn mẫu. Bản cũ hơn ở hướng dẫn giọng và cách xưng hô; đã bổ sung một vế |

Ep11 được viết lại tới khi đạt, nên kết quả cuối của nó là bằng chứng yếu hơn các mẫu khác. Ep8–9 chạy trước khi thêm câu về nhân vật trung tâm.

**QC, 6 lỗi cài vào kịch bản r044** (mở phim nhạt, thoại kể hồ sơ, nhân vật đối lập bị làm mềm, giọng giống nhau, chìa khóa sai chỗ, cao trào tóm tắt):

| | QC cũ | QC mới |
|---|---|---|
| Lỗi bắt được | 6/6 | 6/6 |
| Mở phim yếu | Bắt, xếp đầu | Bắt, xếp đầu |
| Báo cáo | 41.717 byte | 29.146 byte (−30%) |
| Token / thời gian | 290.654 / 451 giây | 264.270 / 230 giây |

Cả hai còn tìm thêm lỗi thật "the thirty-third" ở Ep8. Khác biệt: lời buộc tội trộm không được nói đã hủy là `phải sửa` ở QC cũ, `ghi nhận` ở QC mới.

Ở lần kiểm này G8 còn bỏ sót mâu thuẫn "The next day"/NIGHT ở Ep8; đã sửa, xem mục 11.

**Hiệu suất đo được**

| | Trước | Sau |
|---|---|---|
| Quy tắc nạp ở bước viết (thẻ 05, spec Map) | 28.205 byte | 14.008 byte |
| Quy tắc nạp ở QC kịch bản (chuẩn chung, cổng, thẻ 07, spec Map, thẻ 03) | 108.467 byte | 74.242 byte |
| Lượt AI sửa Map | r044: 6 lượt, $1,52 trong $30,85; r040: 2 lượt, $0,28 | 0 |
| Dữ liệu Map phải đọc lại | 43–47 KB mỗi phim (r040, r042) | 0 |

Thẻ 05 và 01 dài hơn một chút so với trước. Chi phí cả phim, số vòng sửa và thời gian thật **chưa đo**, vì không chạy phim mới.

## 9. File thay đổi

- **Writer:** `workflow/WORKFLOW.md`, `PERFORMANCE_MAP.md` (chỉ ghi chú dùng cho lượt cũ), `qc/GENERAL_QC.md`, `qc/STATUS_AND_GATES.md`, thẻ `00, 01, 02, 03, 05, 07, 08, 09`; `tools/run.py`, `gate.py`, `perfmap.py`, `estimate_runtime.py`; `tests/test_tools.py`, `test_token_opt.py`; `CLAUDE.md`, `AGENTS.md`, `README.md`, `docs/ARCHITECTURE.md`.
- **Seedance:** `src/ingest.mjs`, `director.mjs`, `run-v11.mjs`, `perfmap.mjs`, `intake.mjs`, `contract.mjs`; `tests/director.mjs`; `README.md`; `.claude/skills/chay-pipeline/SKILL.md`.
- **Bằng chứng:** `docs/p3_writer_tests_20261215/` (bản cũ và mới của mọi mẫu trên).

## 10. Rủi ro và cách quay lại

1. **Thời lượng vẫn có thể vượt.** Lô thử có đo còn dài 1,35 lần kế hoạch; dự phóng cả phim 30,8 phút, nhưng nếu giữ tỉ lệ đó tới hết thì là 37,7 phút. Công cụ có báo xu hướng này. Chưa thử các lô sau có kéo lại được không, và chưa thử qua runner thật.
2. **Scene Intent có thể che một cảnh viết thiếu.** Đã gặp một lần; QC đọc bản không có Scene Intent để bắt.
3. **Chất lượng phim chưa được chứng minh.** Chưa có video từ định dạng mới.
4. **Lượt chạy cũ dở dang** có cờ `performance_map`: runner mới không viết Map cho nó nữa. Nên chạy nốt bằng bản khôi phục.
5. **Ngày/đêm trên video** vẫn có thể sai cho tới khi P4 xong.

Quay lại: làm theo `docs/checkpoint_pre_p3_writer_20261215/RESTORE.md` (Writer) và `D:\Seedance25-Pipeline\work\checkpoints\pre-p3-writer-20261215\RESTORE.md` (Seedance). Nên khôi phục cả hai cùng lúc.

## 11. Hai việc xử lý sau khi duyệt kiến trúc

### 11a. Thời lượng

**Ba thứ khác nhau, không gọi lẫn:**

| | Nguồn | r044 |
|---|---|---|
| Ước tính từ chữ | Công cụ của Writer | 34,0 phút (cách tính cũ: 28,3) |
| Số giây đặt cho clip | Seedance; 6 clip đo thử khớp trong khoảng 1 giây | 34,8 phút |
| Phim dựng xong | Bản dựng | Chưa đo |

Đích của r044 là 25–30 phút. Tức là phim đã dài hơn đích ngay ở bản cũ mà công cụ không báo.

**Nguyên nhân**

1. **Thước đo sai.** Cách tính cũ lấy số lớn hơn giữa thoại và cả trang, trong khi trên phim thoại và hành động nối tiếp nhau. Nó thấp hơn số giây Seedance đặt 13–21% ở cả bốn phim đã làm.
2. **Kế hoạch chia phút từ trên xuống.** r044 Ep8 có ba nơi và khoảng bảy việc trong 2 phút. Bản cũ vừa chỗ bằng cách kể lướt.
3. **Người viết không cảm được độ dài.** Khi không đo, họ đoán 2,4–2,8 phút cho những tập dài 3,8–5,8 phút. Trong runner, họ chỉ biết số đo sau khi đã nộp cả lô 5 tập.

**Đã sửa**

- **Thước đo:** cộng thoại (0,5 giây mỗi từ) và hành động (0,29 giây mỗi từ), hiệu chuẩn trên 80 tập. Lệch tới khoảng 10% cho cả phim. `runtime.md` ghi rõ đây không phải thời lượng thật.
- **Bỏ** cột trần số từ ở ngân sách tập và công thức phút × 90, × 200.
- **Thiết kế (thẻ 01):** đặt danh sách cụm cạnh thời lượng. Một cuộc đối đầu diễn trọn thường cần 1,5–3 phút, nên nửa giờ chứa khoảng mười cuộc cùng cảnh nối.
- **Chia tập (thẻ 02):** phút của tập cộng từ các cảnh phải có; việc phụ đi kèm cảnh đang có, xảy ra ngoài màn hình, hoặc bỏ.
- **Viết (thẻ 05):** người viết tự đo lô bằng công cụ sẵn có khi còn sửa được. Dài thì bỏ hẳn một việc rồi viết lại cho liền, không tỉa câu. Runner cấp cho người viết đúng một lệnh đo này. Không thêm công đoạn.

**Kết quả trên dữ liệu r044**

| Mẫu (một lần viết mỗi mẫu) | Kế hoạch | Ước tính | Tỉ lệ |
|---|---|---|---|
| Ep8–9, chỉ sửa câu chữ, lần 1 | 4,5 | 9,1 | 2,0 |
| Ep8–9, chỉ sửa câu chữ, lần 2 | 4,5 | 8,1 | 1,8 |
| Ep1–3, kế hoạch mới lần 1, không đo | 6,8 | 16,8 | 2,5 |
| **Ep1–5, thẻ cuối, trước khi đo** | 8,2 | 14,5 | 1,8 |
| **Ep1–5, thẻ cuối, sau khi đo và bớt việc** | 8,2 | 11,1 | 1,35 |

Bản Ep1–5 cuối gần bằng độ dài bản nháp cũ của r044 (10,2 phút) nhưng nhiều thoại hơn (769 so với 535 từ). Hai người đọc mù (AI), đọc theo thứ tự ngược nhau, đều chọn bản mới ở mức **rõ**; cả hai nói bản cũ mới là bản lướt. Bản mới có yếu đi một chỗ: cuộc gọi đóng băng tiền ở Ep1 đến muộn hơn mốc 30 giây IDEA yêu cầu (theo chính người viết ước).

### 11b. QC liên tục thời gian

**Vì sao bỏ sót.** Yêu cầu cũ là một câu nằm giữa đoạn G8 rất dài. Người kiểm chỉ cộng ngày theo hồ sơ. Khi tách thành đoạn riêng (lần 1), họ có lần theo từng cảnh nhưng tự hòa giải "The next day" với hình đêm thành "đêm hôm sau" rồi cho qua.

**Đã sửa, trong G8 sẵn có.** Người kiểm đi lại phim theo thứ tự chiếu và đứng vào chỗ người xem: cảnh trước để lại lúc nào, cảnh này thấy ánh sáng gì, đọc và nghe gì, họ tin đã trôi bao lâu. Hình và chữ dẫn phải tự nói cùng một lúc; việc người kiểm tự giải thích được trên giấy không tính. Nhảy thời gian, hồi tưởng và hai nơi xen nhau là quyền của truyện khi người xem biết mình đang ở đâu. Báo cáo có một dòng `Thời gian:`. Không dò từ khóa, không thêm công cụ.

| Phép thử (người kiểm mới, không được gợi ý) | Kết quả |
|---|---|
| QC đầy đủ, cài 3 lỗi: nắng trong bếp lúc đêm, "luncheon" giữa tiệc tối, bậc thềm khô ngay sau mưa (câu chữ lần 1) | Bắt 3/3, cả ba từ lượt người xem lần đầu |
| r044 thật, câu chữ lần 1 | Không báo lỗi Ep8 |
| r044 thật, **câu chữ cuối** | Báo đúng lỗi Ep8 cảnh 1, đề xuất "The next night"; thêm Ep5 cảnh 4 (montage không cho biết ngày hay đêm) |
| Bản cài 3 lỗi, **câu chữ cuối** (chỉ G8) | Bắt 3/3 và cả lỗi thật ở Ep8 cảnh 1; không `phải sửa` thừa |
| Các lần nhảy thời gian có chủ đích và cảnh nối liền trong r044 | Không báo nhầm |

Câu chữ cuối mới chạy hai lần, cả hai trên cùng một phim đã dùng để tìm ra lỗi. Hai người kiểm cũng không trùng hết nhau ở các lỗi liên tục khác (7 và 3 mục `phải sửa`).

### 11c. Kiểm tra kỹ thuật

Test Writer 167 + 39 + 33 đạt; cổng lượt chạy cũ 78/78 giữ nguyên; DNA không đổi; Seedance không sửa gì ở lượt này. Chưa thử qua runner thật việc người viết tự đo; mới có test cờ lệnh và một agent chạy cùng thẻ, cùng lệnh.

Mẫu: `docs/p3_writer_tests_20261215/runtime/` và `time_continuity/`.
