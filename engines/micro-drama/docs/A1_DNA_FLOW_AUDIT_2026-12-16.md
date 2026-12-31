# A1 — Audit luồng DNA (chỉ đọc) · 16/12/2026

Phạm vi: Writer (`D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`) và Seedance (`D:\Seedance25-Pipeline`). Không sửa gì. Báo cáo này không chứa thiết kế A2.

**Nhãn bằng chứng**
- **VERIFIED**: đọc trực tiếp trong code, prompt, log hoặc output.
- **INFERENCE**: suy ra từ các điểm đã kiểm, chưa có thử nghiệm đối chứng.
- **NOT VERIFIED**: chưa kiểm được; xem mục I.

**Ký hiệu đường dẫn.** Dạng `KÝ HIỆU:dòng`.

| Ký hiệu | File |
|---|---|
| `RUN` · `DNAPY` · `GATE` | Writer `tools/run.py` · `tools/dna.py` · `tools/gate.py` |
| `WF` · `GQC` · `STG` | Writer `workflow/WORKFLOW.md` · `workflow/qc/GENERAL_QC.md` · `workflow/qc/STATUS_AND_GATES.md` |
| `S01` `S02` `S03` `S05` `S07` `S08` | Writer `workflow/stages/` — thẻ bước cùng số |
| `BQ` · `BQA` · `BQQ` | Writer `genres/BATCONG_QUABAO/` — DNA V1.3 · `ADAPTER.md` · chuẩn QC V1.4 |
| `TS` `XK` `HE` `DN` `ST` | Writer — file DNA của TRUNG_SINH 1.4, XUYEN_KHONG 1.2, HE_THONG 1.2, DI_NANG 1.2, SINH_TON_TAN_THE 1.2 |
| `GEPA` | Writer `GEPA_PIPELINE_PRINCIPLES.md` |
| `DIR` · `RV` · `COMP` · `HB` · `GD` | Seedance `src/director.mjs` · `src/run-v11.mjs` · `src/compile.mjs` · `knowledge/DIRECTOR.md` · `tools/genre_dna.mjs` |

**Trạng thái nền (trước khi audit)**

| | Writer | Seedance |
|---|---|---|
| Nhánh | `dev/pipeline-v2` | `cut-rhythm-fix` |
| Commit | `4fd85b66d6840ed6d33ef63470f408bbf0735865` | `f448fdcf6ace5074dfbbd2aa5639f7ada1cfa090` |
| Git status | Không có file theo dõi nào bị sửa; 223 file chưa theo dõi, đều trong `docs/` | 20.789 dòng status. Có sẵn sửa đổi chưa commit của P5/phim 45: `knowledge/DIRECTOR.md`, `src/` (`clips`, `compile`, `ingest`, `references`, `resolver`), `tests/` (`cut`, `run-tests`) |
| DNA | `genres/DNA INDEX.md`: BATCONG_QUABAO 1.3 · HE_THONG 1.2 · DI_NANG 1.2 · SINH_TON_TAN_THE 1.2 · XUYEN_KHONG 1.2 · TRUNG_SINH 1.4. Chưa có DNA: TINH_CAM, DOI_DOI, HAI, TRINH_THAM | Không có sổ riêng; gọi sổ của Writer |

Bảng đăng ký DNA không có số phiên bản của chính nó. Phiên bản và mã băm nằm ở `manifest.json` của từng DNA. Seedance được audit **đúng như đang nằm trên đĩa**, gồm cả phần P5 chưa commit; số dòng có thể đổi khi P5 commit.

---

## A. Executive summary

### VERIFIED

1. **DNA tác động mạnh nhất ở Story Design và Design QC, không phải ở Seedance.** Design QC so từng vế nguyên văn của DNA với sự kiện thiết kế. Vế lệch thành `phải sửa`, và `phải sửa` giữ cổng đóng (mục C).
2. **DNA compliance là hard gate thật.** Luật hiện hành còn ghi lệch vẫn là lệch kể cả «khi người kiểm thấy cách khác tương đương hay hay hơn» (S03:41). DNA bổ trợ cũng chịu luật này cho mọi mục đã chọn.
3. **Cổng đó đã thêm sự kiện mà thiết kế chưa có, ở ba phim.**
   - r040: cảnh bắt giữ dời vào giữa tiệc, thêm cảnh kẻ xấu phải cầu xin nhân vật chính, thêm đe dọa công tố.
   - r042: thêm cảnh còng tay và tạm giữ phe phản diện.
   - r045: thêm hai câu người hùa cắt lời.
   - Tất cả đều còn trong `final script.md` (mục F).
4. **Nguồn luật dạng công thức tập trung ở BATCONG_QUABAO.** Năm DNA còn lại chủ yếu viết theo lối cho phép («không phải», «không bắt buộc»).
5. **Cấp tự do mà BATCONG tự khai bị chính các câu khác của nó lấn.** Tầng 2 là linh hoạt, nhưng mục `4`, `8`, `3.3` dùng «phải», «luôn», «lập tức». Các mục `2`, `4`, `5.0`, `7`, `8` được dán vào mọi lô viết khi BATCONG là DNA chính hoặc đồng chi phối.
6. **Multi-DNA là nối thẳng theo vai trò.** Code không gộp, không ghi đè, không dò mâu thuẫn. Việc phối hợp dựa hoàn toàn vào model đọc luật bằng lời.
7. **Nguyên lý giữ chân được viết riêng trong năm DNA**, chiếm khoảng 12–23% số ký tự mỗi file.
8. **Compiler không đọc DNA.** 297 `prompt.txt` của phim r045 không chứa mã hay tên DNA nào. DNA chỉ tới prompt cuối qua sự kiện trong kịch bản và qua chữ đạo diễn viết.
9. **Context DNA mỗi phim rất lớn.** Phim một DNA khoảng 632 nghìn ký tự; phim nhiều DNA từ 885 nghìn tới 2,35 triệu ký tự (mục G).
10. **File Seedance dùng cho r045 không phải bản đã qua cổng QC.** `final script.md` đổi lúc 22:32, sau bản xuất lúc 21:46. Tập 1 đã khác bản được niêm phong.

### INFERENCE

- Cảm giác "phim nào cũng giống nhau" có khả năng đến từ tổ hợp của ba thứ: BATCONG góp mặt ở cả 7 phim đã xem, Design QC đòi đúng từng vế, và QC không có tiêu chí nào hỏi về sự trùng khuôn giữa các phim. Chưa có phép so sánh đối chứng.
- Bảng điểm A–F của BATCONG có 15 điểm cho "Nhóm xã hội", nên có thể tạo động lực thêm người hùa, dù chuẩn đó cấm thêm cho đủ bảng.

### NOT VERIFIED

- Hạ bớt quyền của DNA có làm phim hay hơn hay giữ chân tốt hơn không.
- Writer có tự thêm mô-típ ngoài thiết kế mà không khai báo không.
- Nội dung file kế hoạch `GEPA_YPP_SAFE_STORY_PIPELINE_PLAN_2026-12-16.md`: **không tìm thấy trên máy**.

---

## B. Bản đồ luồng thực tế

### B1. Writer (entrypoint `tools/run.py`)

Thứ tự chạy nằm ở `RUN:1052-1080` (`stages`). Mỗi bước là một lượt gọi `claude` riêng, dựng ở `call` (`RUN:326`).

| # | Bước (hàm) | Loader DNA | Nơi DNA vào context | Output | Chuyển tới |
|---|---|---|---|---|---|
| 0 | Intake `s0_intake` `RUN:551` | `cmd_catalog` `DNAPY:791`, `cmd_identity` `DNAPY:808` | Model đọc danh mục và phép thử nhận diện | `00-intake.md`; code ghi `run.json` (`RUN:587`) | 1 |
| 1 | Story Design `s1_design` `RUN:598` | `stage_files` `DNAPY:604` | `header` `RUN:466` liệt kê file phải đọc toàn văn và chỉ mục mã mục | `01-story-design.md` (dòng `DNA-USE`), `characters.md`, `mechanics.md` | 2 |
| 2 | Chia tập `s2_plan` `RUN:609` | `stage_files` | Như trên | `02-episode-plan.md`, cột `DNA (mục)` | 3 |
| 3 | Design QC `checker_round` `RUN:644` | `stage_files` mức `design_check` | `header`: «đối chiếu nguyên văn từng vế với thiết kế» (RUN:477) | `qc/design-check.md`, niêm phong | 4, rồi cổng |
| 4 | Sửa thiết kế `fix_round` `RUN:803` | `fix_files` `RUN:226` chọn mức `design` khi mức `fix` nhẹ hơn | Nạp lại DNA như bước 1 | Thiết kế mới, `FIX-LOG.md` | kiểm lại |
| 5 | Viết `write_base` `RUN:908` và `s5_write` `RUN:958` | `stage_files` mức `write`; `cmd_bind` `DNAPY:662` | `bound_dna` `RUN:520` dán nguyên văn các mục gắn với lô tập | `episodes/*.md` | 7 |
| 7 | Script QC `checker_round` | `stage_files` mức `script_qc` | `header`: «đối chiếu nguyên văn từng vế với cảnh đã viết» (RUN:478). Lượt xem đầu tiên `first_view_call` `RUN:619` không nhận DNA | `qc/script-qc.md` | 8, rồi cổng |
| 8 | Sửa kịch bản `fix_round`, `fix_story` `RUN:898` | Mức `fix` cộng `bind` | Dán mục DNA của các tập phải sửa | Tập đã sửa, thiết kế cập nhật | kiểm lại |
| 9 | Xuất bản `s9_report` `RUN:992`, `cmd_assemble` `GATE:1387` | Không | Không | `final script.md`, bản `export/` | Seedance |

Điều kiện xuất bản: cả hai cổng phải mở, nếu không runner dừng với «chưa mở — không xuất bản» (RUN:1078).

### B2. Bàn giao và Seedance

| # | Bước | Bằng chứng | DNA ở bước này |
|---|---|---|---|
| 10 | `node src/cli.mjs init` gọi `initFilm` | Seedance `src/intake.mjs:100-109` | Chép kịch bản và `characters.md`; không kiểm cổng QC của Writer |
| 11 | `tools/production_preset.mjs` | Dòng 47 và 66 | `genreDnaOf` `GD:56` đọc `run.json` và `DNA-USE`, rồi gọi `dna.py pack` để khóa file, phiên bản, mã băm vào `film.json` |
| 12 | Reference spec và contract | `RV:97` «only the director's brief names it» | Không nhận DNA |
| 13 | Seedance Director | `loadGenreDna` `DIR:24`, `sceneBrief` `DIR:101`, gọi từ `RV:98` | Brief ghi **đường dẫn** file DNA; đạo diễn tự mở đọc. DNA chính và đồng chi phối đọc toàn văn; bổ trợ chỉ các khoảng dòng của `DNA-USE` |
| 14 | Kiểm bản đạo diễn | `DIR:163-164` (DIR3) | Chỉ đòi tám từ cuối của file DNA làm dấu đã đọc. Không chấm compliance |
| 15 | Compiler | `COMP:314` in dòng `Performance:` | Không đọc DNA; in chữ của đạo diễn |
| 16 | Prompt video cuối | `films/the-million-dollar-junk/segments/*/prompt.txt` | 0/297 file chứa tên DNA, mã DNA, `SCENE INTENT` hay `HIDDEN FROM` |

---

## C. DNA quyết định gì ở từng khâu

### C1. Bảng chính

| Khâu | File / function | DNA nhận được | Cơ chế sử dụng | Mức quyền lực | Output bị ảnh hưởng | Bằng chứng | Rủi ro tạo công thức |
|---|---|---|---|---|---|---|---|
| IDEA / Intake | `s0_intake` | Danh mục và mục nhận diện | Xếp vai trò main, co-dominant, supporting, shell | Metadata (quyết định mọi lượt nạp sau) | `run.json`, `00-intake.md` | `RUN:551`, `WF:19-21` | Thấp |
| Story Design | `s1_design`, `S01` | Chính và đồng chi phối: toàn văn + adapter. Bổ trợ: adapter + trích. Model được mở thêm thân DNA | Trả lời bảng "Bước 1" của adapter; chọn mã vào `DNA-USE` | **Hard** với cốt lõi và mục đã chọn; suggestion với mục chưa chọn | Cụm, nhân vật, khoản trả | `S01:91-95`, `WF:11`, `WF:15` | **Cao** với BATCONG; trung bình với DNA khác |
| Chia tập | `s2_plan`, `S02` | Chính: theo manifest. Khác: adapter + mục luôn áp + mục đã chọn | Mỗi mã `DNA-USE` phải có trong ít nhất một tập | **Hard** (code chặn) | Cột `DNA (mục)`, phân bổ tập | `S02:26`, `use_coverage` `DNAPY:726`, `GATE:1098` | Trung bình: đã chọn là phải diễn |
| **Design QC** | `checker_round`, `S03` | Toàn văn chính và đồng chi phối; BATCONG kèm chuẩn QC riêng | So từng vế: chủ thể, hành vi, đối tượng, người có mặt, thứ tự | **Hard gate** | Sự kiện thiết kế | `S03:37-45`, `STG:11` | **Cao nhất** |
| Sửa thiết kế | `fix_round` | Nạp lại như bước 1 | Sửa mọi mục `phải sửa` bằng cách đổi điều xảy ra | **Hard** | Cụm, hình phạt, lời cắt ngang | Mục F | **Cao** |
| Writer | `write_base`, `s5_write` | Adapter (BATCONG: cả DNA) + nguyên văn mục gắn với tập + mục luôn áp | Đọc lại đoạn DNA trước mỗi tập | **Soft tới hard**: DNA thắng luật chung của thẻ | Cách diễn trong cảnh | `S05:7`, «đoạn DNA thắng» (RUN:530) | Trung bình; cao khi BATCONG là main |
| Script QC | `checker_round`, `S07` | Như Design QC | «một vế bắt buộc trong nguyên văn mà cảnh bỏ hay đổi thành việc khác là `phải sửa`» (S07:38) | **Hard gate**, phạm vi hẹp hơn | Cảnh | `S07:38`, `S07:43` | Trung bình |
| Bàn giao | `cmd_assemble`, `initFilm` | Không nạp | Chép file | Không có | `characters.md` còn mã DNA (dòng 53, 114, 127, 145 của r045) | `GATE:1387` | Thấp |
| Director | `sceneBrief`, `HB` | Chính và đồng chi phối toàn văn; bổ trợ theo dòng | «The genre DNA is knowledge» (HB:16) | **Suggestion**; không được thêm sự kiện | Diễn xuất, khung hình, nhịp | `HB:11`, `HB:16` | Thấp từ DNA; xem C4 |
| Compiler | `COMP` | Không | In chữ đạo diễn | Không có | `prompt.txt` | `COMP:314` | Không thấy |

**Stage sau mang nguyên văn hay diễn giải?**
- Nguyên văn: thiết kế → Writer → Script QC, qua `bind` và `stage_files`.
- Diễn giải: từ kịch bản trở đi chỉ còn sự kiện và lời thoại. Riêng `characters.md` còn mã mục.
- Đạo diễn mở lại file DNA gốc, nhưng chỉ để làm tri thức nền.

### C2. Quyền hạn thật của Writer

**Story Design khóa:** chức năng của từng cụm, ai nắm quyền, ai mất gì, kết cục, cam kết IDEA, và các mục DNA gắn với từng tập.

**Writer được làm:**
- Tự chọn cách nói, hành động, đạo cụ, nhịp (`S05:11`).
- Thay một hành động bằng hành động cùng chức năng mạnh hơn, phải ghi vào `Deviations` (`S05:11`).
- Không được «tự đổi kết cục» (S05:11). «Không thêm tình tiết lấp chỗ» (S05:19).
- Khi sửa theo Script QC: được viết lại cả chuỗi cảnh của một cụm và cập nhật thiết kế (`S08:6`).

**Cơ chế nào có thể sinh mô-típ dù thiết kế không yêu cầu**

| Mô-típ | Câu DNA tạo lực đẩy | Tới bằng đường nào | Lực hãm đang có | Thực tế đã thấy |
|---|---|---|---|---|
| Sỉ nhục bằng đồ vật | «Luôn gắn hành vi sỉ nhục với một đồ vật hoặc hành động cụ thể» (BQ:119) | Mục `2` dán vào mọi lô khi BATCONG là main hoặc co-dominant | `S05:19` | NOT VERIFIED ở bước viết |
| Người hùa | «người hùa lập tức chêm lời miệt thị để lấy lòng chủ» (BQ:160); mắt xích 3 của mục `4` (BQ:171) | `3.3` khi được chọn; mục `4` luôn áp | «không ép cảnh nào cũng có người hùa» (BQA:55); «Cảnh không cần họ thì bỏ họ ra» (S01:50) | VERIFIED ở Design QC: r044 O4, r045 O8 |
| Lật thân phận, ghế quyền lực | «nơi nhân vật chính xuất hiện ở chiếc ghế có thẩm quyền tối cao» (BQ:231) | `DNA-01` khi được chọn | DNA cho phép không chọn module | VERIFIED: r040 O2 |
| Bằng chứng phút cuối | «buộc phải kích hoạt đòn bẩy thẩm quyền cao hơn hoặc bằng chứng không thể chối cãi» (BQ:101) | Mục `2` luôn áp | G4: phương tiện xuất hiện đúng lúc cứu nguy là chưa gieo (`GQC:50`) | QC **chống** mô-típ này: r042 O2 bắt gieo trước |
| Đối chất | «phải vận hành như một chuỗi phản ứng dây chuyền gồm 7 mắt xích liên hoàn» (BQ:169) | Mục `4` luôn áp | «Không bắt mỗi cảnh chứa đủ 7 mắt xích» (BQA:55) | Có trong context; mức tác động NOT VERIFIED |
| Hình phạt | «hình phạt phải được thực thi triệt để, đối xứng và công khai» (BQ:564) | Mục `8` luôn áp; `8.3` khi bổ trợ | Giới hạn "quá tàn bạo" của `DNA-07` | VERIFIED: r045 O16, r042 O5, r040 O1 |

**Writer có thật sự tự thêm không?** Trong 7 phim đã xem (r037, r038, r039, r040, r042, r044, r045), dòng `Deviations` gần như luôn là `none`; chỉ r042 có tập ghi khác. Vì vậy chưa có bằng chứng Writer là nơi phát sinh chính. Các ca đã chứng minh đều phát sinh ở **Story Design và Design QC**.

Một ca thêm ở bước sửa kịch bản: r045 R1 cho Walt đem đòn chặn của Raymond ra quán làm lời chế giễu. Căn cứ của QC là cam kết IDEA I10 và G4, không phải DNA.

### C3. QC thưởng và phạt thế nào

| Câu hỏi | Kết luận | Bằng chứng |
|---|---|---|
| DNA compliance là gì? | Hard gate. Không phải điểm cộng | `S03:45`, `S07:38`, `STG:11`, `GATE:1056` |
| "Đúng DNA" có bù cho nhân quả, agency, payoff yếu không? | **Theo luật: không.** «Không tầng nào thay tầng khác» (GQC:9); «Phép này đạt không bù cho phép kia» (GQC:74); kết luận chung lấy lớp chặt hơn (`GQC:102`) | Không thấy ca bù trừ trong 7 phim |
| Có bù cho originality yếu không? | **Không có gì để bù: không có tiêu chí originality ở cổng.** «Tình tiết mạnh, cực đoan hoặc quen thuộc mà vẫn thực hiện lời hứa» (GQC:121) là lựa chọn hợp lệ; «Mô típ quen và kết quả dễ đoán không phải lỗi» (BQQ:9) | Hệ quả một chiều: thiếu vế DNA thì bị chặn, trùng khuôn thì không ai hỏi |
| Điểm A–F có cho bù trừ số học không? | Có trong phép cộng điểm, nhưng không mở cổng được: «Không duyệt nội dung chỉ dựa vào điểm nếu có» điều kiện chặn (BQQ:153) | `BQQ:127-132` |
| Lỗi có về đúng tầng không? | Phần lớn có. Lỗi thiết kế được sửa ở bước 4. Ở bước 8, Writer sửa cảnh hoặc viết lại cụm và cập nhật thiết kế (`S08:6`). Thiết kế đổi sau khi đã viết do người kiểm kịch bản duyệt (`RUN:1062-1063`) | r045: ba lỗi Script QC đều sửa cục bộ. Không thấy Writer thay cả bộ xương |

**QC phạt vì DNA nhiều tới đâu?** Đếm tay phần đầu ô `Hụt:` của mục `phải sửa` trong lần kiểm đầu, 7 phim:

| | Tổng mục | Có nhắc mã DNA | Căn cứ chỉ là DNA |
|---|---|---|---|
| Design QC | 58 | 37 | 12 |
| Script QC | 28 | 9 | 2 |

Đọc đúng bảng này: đa số lỗi là nhân quả, nhất quán và cam kết IDEA. Phần "chỉ vì DNA" nhỏ, nhưng nó trực tiếp thêm sự kiện. 12 ca đó rải ở sáu phim: r037 (4), r040 (3), r042 (2), r038, r044, r045 (mỗi phim 1).

### C4. Phần giống DNA nằm ngoài DNA

Sổ tay đạo diễn áp cho mọi phim có đoạn «What scenes of this kind live on» (HB:26). Đoạn này nói về chuỗi sức ép, sỉ nhục công khai, người ngả theo phe mạnh và đảo chiều công khai (`HB:27-29`). Nội dung gần với BATCONG dù phim không dùng BATCONG.

Câu chữ có điều kiện và đạo diễn không được thêm sự kiện, nên **không** có bằng chứng nó tạo tình tiết mới. Nó là một nguồn hướng diễn chung cần Owner biết, vì `GEPA:13` yêu cầu tách DNA khỏi pipeline video.

---

## D. Multi-DNA

| Câu hỏi | Thực tế | Bằng chứng |
|---|---|---|
| Thứ tự nạp | DNA chính trước, rồi đúng thứ tự trong `dna_roles` của `run.json` | `run_roles` `DNAPY:552` |
| Vai trò main | Theo `load_at` của manifest | `DNAPY:592` |
| Co-dominant | Toàn văn ở thiết kế và hai lượt QC; chia tập nhận mục luôn áp + mục đã chọn; viết nhận `bind` | `DEFAULT_ROLE_LOAD` `DNAPY:61-70` |
| Supporting | Adapter + phép thử + phân tầng + mục đã chọn; viết chỉ nhận `bind` theo tập | Như trên |
| Shell | Không nạp | Như trên |
| Gộp, nối hay ghi đè? | **Nối thẳng** danh sách file và các đoạn trích. Không có code gộp hoặc ghi đè | `DNAPY:604-645`, `DNAPY:662-723` |
| Ưu tiên | Bằng lời: owner → IDEA → DNA → workflow → QC. Giữa các DNA: «thứ tự ưu tiên khi hai lời hứa tranh cùng một chỗ» (WF:20) | `WF:11-20` |
| Mâu thuẫn IDEA với cốt lõi DNA | Dừng, hỏi Owner | `WF:15` |
| Mâu thuẫn hai mục DNA | Người kiểm không tự chọn; ghi `cần xác minh` để Owner quyết | `S03:47` |
| Dò mâu thuẫn tự động | **Không có** | Đã đọc `dna.py` |
| Khóa phiên bản | `run.json` ghi phiên bản và sha256; `use_pins` và `pinned_file` tìm đúng file theo mã băm, không có thì dừng: «Không dùng bản khác thay thế» (DNAPY:149) | `DNAPY:125-150` |
| Phục hồi ở Seedance | `film.json` ghi phiên bản và sha256; file đổi hay mất thì phim dừng (DNA-ASSIGN) | `DIR:31` |
| **Lỗ hổng khóa** | `run.json` có ghi mã băm của adapter và chuẩn QC, nhưng `use_pins` chỉ dùng mã băm của `dna`. Chạy tiếp một phim cũ sẽ dùng adapter hiện tại | `DNAPY:134-136` |
| **Nhãn lệch** | Adapter BATCONG còn ghi "DNA V1.2" trong khi manifest nạp V1.3 | `BQA:1`, `BQA:3` |

**CORE và mô-típ có bị cộng dồn không?**

- **CORE: có, theo thiết kế.** Cốt lõi của DNA chính và từng DNA đồng chi phối đều bắt buộc (`WF:11`). Cốt lõi của DNA bổ trợ không áp.
- **Mô-típ: không có trần.** Luật ghi «không cộng dồn luật» (WF:22), nhưng không có bước nào đếm hay cân tổng số mục. Code chỉ kiểm chiều ngược lại: mục đã chọn mà không có tập nào diễn là lỗi.
- **Số mục được chọn trong `DNA-USE`:**

| Phim | Vai trò BATCONG | Mục BATCONG | Tổng mục mọi DNA | Module BATCONG (DNA-01…08) |
|---|---|---|---|---|
| r037 | main | 19 | 67 | 5 |
| r038 | main | 16 | 47 | 5 |
| r039 | co-dominant | 27 | 61 | 5 |
| r040 | main | 46 | 46 | 7 |
| r042 | co-dominant | 40 | 84 | 6 |
| r044 | main | 49 | 49 | 7 |
| r045 | supporting | 6 | 37 | 1 |

Trong khi DNA gợi ý «lựa chọn 2-3 đặc tính phù hợp với bối cảnh truyện» cho Tầng 2 (BQ:42). Hai đơn vị này khác nhau (mã mục và đặc tính), nên bảng chỉ cho thấy mật độ, không chứng minh vi phạm. Việc r045 chỉ có 6 mục cho thấy **vai trò supporting thực sự thu hẹp** lượng BATCONG.

---

## E. Phân loại luật cụ thể

**Tiêu chí áp dụng**
- **KEEP**: nêu tác dụng, nhân quả hay ranh giới; không ấn định hình thức bề mặt.
- **OPTIONAL**: chính DNA xếp vào Tầng 2 hoặc 3, hoặc câu đó ấn định đồ vật, nơi chốn, kiểu người.
- **REMOVE**: ấn định chuỗi bước hoặc tuyệt đối hóa; chức năng đã có ở mục khác.
- **MOVE TO RETENTION**: cùng chức năng có ở từ ba DNA trở lên và không riêng thể loại.
- **CONFLICT/REDUNDANT**: có hai đoạn văn cụ thể mâu thuẫn hoặc trùng.

Đây là đề xuất để Owner duyệt. DNA là văn bản đã duyệt, chưa có chữ nào bị đổi.

### KEEP

| # | Trích đoạn | Nguồn | Lý do |
|---|---|---|---|
| K1 | «Bất đối xứng nhận thức giữa các nhân vật» | (BQ:33) | Tầng 1; tạo mong chờ |
| K2 | «Sự leo thang của cái giá phải trả» | (BQ:35) | Tầng 1; tác dụng, không ấn định bước |
| K3 | «Quả báo phản chiếu tương xứng» | (BQ:37) | Tầng 1; lời hứa thể loại. Giữ nguyên lý, tách khỏi cách tái hiện đồ vật (O4) |
| K4 | «Nhân vật chính phải chủ động thực hiện hành động quyết định» | (BQ:410) | Bảo vệ agency |
| K5 | «đảm bảo tính Hợp Lý Của Lòng Tham» | (BQ:83) | Chống phản diện vô cớ |
| K6 | «Nếu bỏ yếu tố trùng sinh mà các lựa chọn then chốt, quan hệ nhân quả» | (TS:41) | Phép thử bản sắc |
| K7 | «Ranh giới nhân quả giữa hai kiếp» | (TS:163) | Luật nhân quả riêng thể loại |
| K8 | «Tầng 2 chỉ ràng buộc chức năng của cơ chế đã chọn» | (XK:20) | Cách viết thẩm quyền đúng: cứng nguyên lý, mở triển khai |
| K9 | «Không ép mọi chiến thắng kích hoạt nguy cơ lớn hơn» | (TS:296) | Chống công thức leo thang |
| K10 | «Không bắt buộc công khai, sỉ nhục, người hùa, kẻ ác» | (HE:196) | Ranh giới chống nhập mô-típ BATCONG |

### OPTIONAL

| # | Trích đoạn | Nguồn | Lý do |
|---|---|---|---|
| O1 | «người hùa lập tức chêm lời miệt thị để lấy lòng chủ» | (BQ:160) | Người hùa là Tầng 2 (`BQ:38`), nhưng câu này viết như quy luật hành vi; đã sinh r045 O8 |
| O2 | «Phản diện chính ra đòn -> người hùa chêm lời cay độc mang tính giai cấp -> đám đông xung quanh xì xào đồng thuận» | (BQ:268) | Ấn định ba vai và thứ tự; đã sinh r044 O4 |
| O3 | «Luôn gắn hành vi sỉ nhục với một đồ vật hoặc hành động cụ thể» | (BQ:119) | Nguyên lý "cụ thể, nhìn thấy được" nên giữ; danh sách hắt nước, ném tiền, quỳ gối là cách thể hiện |
| O4 | «tái hiện chính xác đồ vật hoặc lời nói đó ở màn kết» | (BQ:128) | Một cách của quả báo phản chiếu, không phải cách duy nhất |
| O5 | «nơi nhân vật chính xuất hiện ở chiếc ghế có thẩm quyền tối cao» | (BQ:231) | Một hình thức của bất đối xứng; đã sinh r040 O2 |
| O6 | «bẫy pháp lý sập xuống, chuyển hóa tranh chấp dân sự thành vụ án hình sự bắt giữ quả tang» | (BQ:307) | Kết cục cụ thể; đã sinh r040 O1 và r042 O5 |
| O7 | «sảnh tiệc cưới, phòng họp đại hội cổ đông, nhà hàng 5 sao» | (BQ:114) | Nơi chốn mẫu |
| O8 | «hãy gán cho nhân vật chính một tổn thất không thể lấy lại được» | (BQ:110) | Không phải truyện nào cũng có người phản bội chịu ơn |
| O9 | «người hùa phải thực sự góp phần» | (TS:325) | Đã có điều kiện "Nếu chọn"; giữ nguyên dạng tùy chọn, làm mẫu viết |

### REMOVE

| # | Trích đoạn | Nguồn | Lý do |
|---|---|---|---|
| R1 | «phải vận hành như một chuỗi phản ứng dây chuyền gồm 7 mắt xích liên hoàn» | (BQ:169) | Outline ẩn ở cấp cảnh. Luôn áp. Adapter đã phải giải thích ngược lại (`BQA:55`). Phần đáng giữ là "mỗi lượt đổi thế", đã có ở `S05:12` |
| R2 | «AI phải đẩy 5 yếu tố sau lên mức cực đoan nhất có thể» | (BQ:83) | Biến năm yếu tố, gồm cả đặc tính Tầng 2, thành bắt buộc tối đa. Phần sau câu (K5) vẫn giữ |
| R3 | «AI phải luôn khắc họa cảnh nhân tình đổ tội cho nhau» | (BQ:544) | Ấn định một cảnh cho mọi phim; màn cắn xé là Tầng 2 (`BQ:42`) |
| R4 | «Phản diện cấp thấp phải luôn có sự bao che» | (BQ:101) | Tuyệt đối hóa một cấu hình nhân vật; luôn áp |
| R5 | «Vấn đề trong V1» (lịch sử audit V1, dòng 3–32) | (BQ:13) | Siêu dữ liệu, không phải tri thức sáng tác; nạp lại ở mọi lượt đọc toàn văn. Bảng ba tầng `BQ:33-48` phải giữ |

### MOVE TO RETENTION

| # | Chức năng chung | Nơi đang lặp |
|---|---|---|
| M1 | Lời hứa toàn phim và câu mở | `TS:77`, `XK:92`, `HE:222`, `DN:112`, `ST:228` |
| M2 | Tò mò về cách làm, chờ phản ứng | `TS:82`, `TS:87`, `XK:112`, `HE:250`, `DN:140`, `ST:240`, `ST:256` |
| M3 | Kỳ vọng ngắn và dài đan xen | `TS:90`, `XK:116`, `HE:254`, `DN:159`, `ST:252` |
| M4 | Trì hoãn có chủ đích | `TS:97`, `XK:122`, `HE:258`, `DN:175`, `ST:244` |
| M5 | Giải tỏa từng phần, chuyển tiếp | `TS:100`, `XK:126`, `XK:130`, `HE:258`, `DN:181`, `ST:260` |
| M6 | Giữ sức hút khi nhân vật quá mạnh | `TS:105`, `XK:134`, `HE:262`, `DN:187`, `ST:264` |
| M7 | Cấp vi mô: từng lượt có chức năng | `TS:108`, `XK:138`, `HE:266`, `DN:191`, `ST:268` |

Chứng cứ DNA đã tự coi đây là phần dùng chung: «Phần III mô tả chức năng giữ chân dùng chung, không phải chuỗi bước bắt buộc» (TS:69).

Giới hạn: tôi đối chiếu bằng tên mục và chức năng, **chưa** so từng câu. Mỗi mục có ví dụ và điều kiện riêng của thể loại phải ở lại DNA. `XK:98`, `HE:226`, `DN:122` gắn với quy luật riêng và không nên chuyển nguyên khối.

### CONFLICT / REDUNDANT

| # | Đoạn thứ nhất | Đoạn thứ hai | Loại |
|---|---|---|---|
| C1 | «ƯU TIÊN SỬ DỤNG NHƯNG LINH HOẠT» (BQ:42) | «AI phải luôn khắc họa cảnh nhân tình đổ tội cho nhau» (BQ:544) | Mâu thuẫn về cùng một đặc tính |
| C2 | «ƯU TIÊN SỬ DỤNG NHƯNG LINH HOẠT» (BQ:42) | «không được bỏ người hùa và sự tham gia của nhóm/đám đông» (BQ:219) | Mâu thuẫn một phần; câu sau chỉ áp khi chọn `DNA-02` |
| C3 | «phải vận hành như một chuỗi phản ứng dây chuyền gồm 7 mắt xích liên hoàn» (BQ:169) | «Không bắt mỗi cảnh chứa đủ 7 mắt xích» (BQA:55) | Adapter chữa DNA; nhưng luật ghi DNA thắng adapter (`WF:11`) |
| C4 | «DNA-05.7 không bắt đúng ba hiệp» (BQ:218) | «Đợt 1 (Xung đột nhân thân)» (BQ:378) | DNA tự hòa giải bằng mục đọc; vẫn sinh r040 O3 đòi đúng bậc "tự do pháp lý" |
| C5 | «Kẻ ác phải nếm trải đúng công cụ, đồ vật, hoàn cảnh» (BQ:123) | «Những gì kẻ ác từng dùng để sỉ nhục hoặc tước đoạt của nạn nhân sẽ quay trở lại» (BQ:448) | Trùng: `2.5` và `DNA-07` |
| C6 | «Lệch vẫn là lệch» (S03:41) | «Cứng về nguyên lý, linh hoạt về triển khai, tự do về sáng tạo» (GEPA:12) | **Mâu thuẫn thẩm quyền cần Owner xử lý.** Thẻ 03 dựa trên chỉ dẫn Owner ngày 22/11/2026 (`S03:37`); nguyên tắc GEPA có thẩm quyền quản trị (`GEPA:27`) |

---

## F. Vòng tự củng cố

### Chuỗi 1 — có thật, trọn từ DNA tới prompt video (r045, người hùa Duane)

1. DNA: «chặn đứng mọi nỗ lực thanh minh của nạn nhân» (BQ:160).
2. IDEA chỉ có Ethan, Sarah, Oliver, Raymond, Frank; **không có người hùa**.
3. Story Design thêm Duane và chọn `3.3` cho BATCONG **bổ trợ**.
4. Design QC mục O8: vế chặn lời thanh minh chưa diễn → `phải sửa`. Người kiểm có nêu lối khác là bỏ `3.3` khỏi `DNA-USE`.
5. Bước sửa chọn thêm hai câu cắt lời, ở K1 và K9.
6. Kịch bản tập 1 và tập 11 có hai câu đó.
7. Đạo diễn và compiler: `segments/EP01-S2-A/prompt.txt` có câu «Your husband shook on it, lady. I was there.» kèm tiếng cười của Duane và người phụ.

Design QC là mắt xích **khuếch đại**. Từ kịch bản trở đi, các khâu **truyền lại**, không khuếch đại.

### Chuỗi 2 — có thật tới kịch bản (r040, BATCONG là main)

| Mục QC | Vế DNA bị đòi | Trước khi sửa | Trong `final script.md` |
|---|---|---|---|
| O1 | `DNA-03.2` bắt giữ quả tang lúc ăn mừng | Đã có bắt giữ, nhưng ba ngày sau | Dòng 1809–1811: còng tay tại bàn ký, nhân viên quay phim |
| O2 | `DNA-01.2` ghế thẩm quyền | Olivia quyết | Dòng 1747–1753: Brandon xin Marcus, Marcus từ chối |
| O3 | `DNA-05.1` bậc tự do pháp lý | Mất giấy phép và tiền | Dòng 1219 và 1250: đe dọa công tố |

Cả ba có căn cứ chỉ là DNA. IDEA chỉ hứa Brandon mất hợp đồng, nguồn tiền và gara.

### Chuỗi 3 — có thật tới kịch bản (r042, BATCONG đồng chi phối)

O5 đòi cùng vế `DNA-03.2`. Thiết kế trước đó ghi phản diện chỉ bị điều tra. Bản cuối có cảnh sát còng Dale (dòng 1333) và tạm giữ Julian (dòng 1453–1455).

**Điều chuỗi 2 và 3 cho thấy:** hai phim khác IDEA được kéo về **cùng một hình ảnh** (còng tay giữa sự kiện công khai) bởi cùng một câu DNA. Đây là bằng chứng trực tiếp nhất về cơ chế trùng khuôn trong audit này. Ở cả hai ca, luật cho phép bỏ kích hoạt module (`S03:45`), nhưng bước sửa không chọn lối đó. Ở r042, IDEA cũng đòi phe phản diện chịu hậu quả riêng; hình thức còng tay thì đến từ vế DNA.

### Chuỗi 4 — có thật (r045, hình phạt Raymond)

O16: vế «triệt để» của `8.3` chưa đạt → nợ ngân hàng nâng từ 12.000 lên 40.000 USD, bãi gỗ bị khóa xích. Ca này có thêm căn cứ từ lời hứa IDEA và G6, không chỉ DNA.

### Chuỗi không được chứng minh

- **Writer tự khuếch đại DNA:** chưa thấy.
- **Script QC khuếch đại DNA:** yếu; 2/28 mục có căn cứ chỉ là DNA.
- **Director → Compiler khuếch đại DNA thành sự kiện mới:** không thấy ở các prompt đã đọc; luật sổ tay cấm đổi thứ tự sự kiện và lời thoại (`HB:11`).
- **Vòng phản hồi từ phim cũ về DNA:** không thấy code nào làm việc này.

---

## G. Context / token

**Cách đo**
- Ký tự: **đo** từ kết quả lệnh `Read` trong log thật của runner, không lấy kích thước file.
- Token: ở các lô chỉ chứa file DNA, lấy `cache_creation` từ log API làm số **đo**. Bảy lô như vậy cho 0,594–0,609 token/ký tự.
- Các token còn lại là **ước lượng** = ký tự × 0,602. Không dùng tokenizer cục bộ.
- Đếm một lần mỗi khi nạp. Không cộng các lượt đọc lại từ cache trong cùng phiên.

### G1. Theo khâu (ký tự DNA)

| Khâu | r044 · một DNA (BATCONG) | r045 · 1 main + 2 supporting | r042 · 1 main + 2 co-dominant |
|---|---|---|---|
| Story Design | 82.709 (**50.369 token, đo**) | 126.181 (**76.007 token, đo**): main 73.029 · bổ trợ 53.152. Model mở thêm 39.980 | 242.221 (**144.155 token, đo**): main 86.483 · đồng chi phối 155.738 |
| Chia tập | 82.709 (**50.369, đo**) | 121.421 (**73.152, đo**): 61.714 · 59.707 | 180.446 (**107.604, đo**): 66.697 · 113.749 |
| Design QC | 109.076 (~65 nghìn) | 135.409 (~81 nghìn): 73.029 · 62.380 | 268.588 (~159 nghìn): 86.483 · 182.105 |
| Sửa thiết kế | 82.709 (~50 nghìn) | 126.181 (~76 nghìn) | 242.221 × 3 lượt (~146 nghìn mỗi lượt) |
| Viết, nền | 82.709 | 16.068 (adapter) | 14.181 (adapter) |
| Viết, `bind` | 0 (chỉ chỉ dòng) | 124.434 qua 3 lô | 473.381 qua 6 lô |
| Script QC | 109.076 | 135.403 | 268.588 |
| Sửa kịch bản | 82.709 | 16.068 + `bind` 43.944 | 28.362 + `bind` 147.576 qua 2 lượt |
| Compiler, prompt cuối | 0 | 0 | — |

Đạo diễn r045: bốn phiên, mỗi phiên khoảng 78–84 nghìn ký tự DNA (~47–51 nghìn token, ước lượng): TRUNG_SINH toàn văn, BATCONG 15–19 nghìn, XUYEN_KHONG 7–8 nghìn.

### G2. Tổng phía Writer

| Phim | Cấu hình | Ký tự DNA | Token (ước lượng) |
|---|---|---|---|
| r040 | 1 DNA | 631.697 | ~380 nghìn |
| r044 | 1 DNA | 631.697 | ~380 nghìn |
| r045 | 1 main + 2 supporting | 885.089 | ~533 nghìn |
| r038 | 1 main + 1 co-dominant + 2 supporting | 2.101.561 | ~1,27 triệu |
| r037 | 1 main + 2 co-dominant + 1 supporting | 2.196.857 | ~1,32 triệu |
| r042 | 1 main + 2 co-dominant | 2.350.006 | ~1,41 triệu |

Cảnh báo so sánh: các phim khác số tập và số vòng sửa. r037 và r038 chạy runner cũ, nạp lại cả BATCONG ở mỗi lô viết. Bảng cho thấy độ lớn, không phải phép thử đối chứng. Điều rõ nhất: **vai trò co-dominant đắt hơn nhiều so với supporting**.

### G3. Lặp context có thể không cần thiết

| # | Chỗ lặp | Số đo |
|---|---|---|
| 1 | BATCONG main nạp toàn văn ở nền viết và ở sửa kịch bản, trong khi năm DNA khác chỉ cần adapter + `bind` | 2 × 82.709 ký tự mỗi phim |
| 2 | Mục luôn áp dán lại ở mỗi lô. r045: phần TRUNG_SINH qua ba lô khoảng 103.800 ký tự | Bằng ~1,8 lần toàn văn DNA đó (56.961) |
| 3 | Phần I của BATCONG (lịch sử V1 + bảng ba tầng), dòng 1–57 | 8.766 ký tự, ~15% file, mỗi lượt đọc toàn văn |
| 4 | DNA bổ trợ kéo theo cả adapter. r045: adapter BATCONG 21.550 ký tự cho 6 mục được dùng | Lặp ở thiết kế, chia tập, QC, sửa |
| 5 | Khối giữ chân trùng chức năng trong năm DNA | 12–23% số ký tự mỗi file |
| 6 | Mỗi phiên đạo diễn đọc lại toàn văn DNA chính | ~57 nghìn ký tự mỗi phiên |

Chưa chứng minh bỏ các phần này không làm giảm chất lượng.

---

## H. Phạm vi sửa tối thiểu đề xuất

Chỉ nêu phạm vi. Chưa có thiết kế, chưa sửa gì.

### Có khả năng cần sửa từ A2

| Ưu tiên | File | Vì sao | Nên thay hoặc gỡ gì |
|---|---|---|---|
| 1 | DNA BATCONG_QUABAO (**bản mới, Owner duyệt**; giữ V1.3 để phục hồi phim cũ) | Nguồn gốc của đa số luật O và R ở mục E | **Gỡ** R1–R5; **hạ** O1–O8 về đúng tầng DNA đã khai. Không thêm mục mới |
| 2 | `workflow/stages/03-design-check.md` dòng 37–45, và `07-script-qc.md` dòng 38 | Biến mọi vế của mục đã chọn thành hard gate, kể cả khi cách khác tốt hơn | **Thay** phép so từng vế bằng phép so nguyên lý và tác dụng. Cần Owner vì dòng 37 là chỉ dẫn Owner |
| 3 | `genres/BATCONG_QUABAO/ADAPTER.md`, `manifest.json` | Dòng 89 lặp luật "bỏ vế là `phải sửa`"; mục `2`, `4`, `7`, `8` luôn áp; nhãn V1.2 | **Thu hẹp** danh sách luôn áp; **gỡ** câu lặp |
| 4 | `tools/run.py` dòng 477–478 | Lời giao việc QC lặp luật "từng vế" | Đổi theo thẻ 03; một dòng chữ |
| 5 | Khối giữ chân của TS, XK, HE, DN, ST | Năm bản song song | **Gộp** phần chung. Chỉ làm khi đã so từng câu |
| 6 | Seedance `knowledge/DIRECTOR.md` dòng 26–29 | Hướng diễn giống BATCONG cho mọi phim | Chỉ xem xét **sau khi P5 xong**; chưa có bằng chứng gây hại |

Ba ứng viên nhỏ, độc lập với A2:
- `use_pins` chưa khóa adapter.
- Mã DNA lọt vào `characters.md` giao cho Seedance.
- Seedance nhận `final script.md` mà không đối chiếu với bản đã qua cổng.

### Phải giữ nguyên

- `tools/gate.py`: cơ chế niêm phong, trạng thái, chống hạ mức lỗi.
- `tools/dna.py`: một sổ đăng ký, khóa mã băm, trích nguyên văn, dừng khi thiếu file.
- `GENERAL_QC.md`: G2, G4, §1b và nguyên tắc «Chấm tác dụng, không chấm sự có mặt» (GQC:35). Đây là phần đang bảo vệ nhân quả, agency và payoff.
- `05-write.md` dòng 11–19: quyền của Writer cân bằng, chưa có bằng chứng phải siết.
- Seedance `director.mjs`, `run-v11.mjs`, `compile.mjs`: DNA ở đây là tri thức, không phải luật.
- Phần CORE C1–C3 và phép thử bản sắc của năm DNA còn lại.

### Nguyên tắc cho A2

- Thay hoặc gỡ trước khi thêm (`GEPA:15`).
- Không thêm validator, stage hay agent chống trùng khuôn (`GEPA:16`).
- Tri thức cảm xúc của BATCONG vẫn cần. Vấn đề là **mức cưỡng chế của cách thể hiện**, không phải sự hiện diện của thể loại.

---

## I. Khoảng trống bằng chứng

1. **File kế hoạch không có.** Không tìm thấy `GEPA_YPP_SAFE_STORY_PIPELINE_PLAN_2026-12-16.md` trong ổ D và các thư mục người dùng thông dụng. Audit dựa hoàn toàn vào tin nhắn của Owner. Nếu file có yêu cầu khác về A1, phần đó chưa được xét.
2. **Chưa có thử nghiệm đối chứng.** Không biết cùng một IDEA sẽ ra sao khi bỏ luật "từng vế".
3. **Chưa có dữ liệu khán giả.** Không kết luận được các cảnh QC thêm vào làm phim hay hơn hay dở hơn. Vài cảnh, như lời từ chối của Marcus ở r040, có thể là khoản trả tốt.
4. **Writer tự thêm mà không khai báo.** Chỉ dựa vào dòng `Deviations`. Chưa so từng cảnh với từng dòng thiết kế.
5. **Mẫu phim.** Cả 7 phim đều có BATCONG ở một vai trò nào đó. Chưa có phim đầy đủ nào không dùng BATCONG để so.
6. **Đếm `Hụt:`** là phân loại tay trên phần đầu ô; sai số một vài mục là có thể. Chỉ đếm lần kiểm đầu.
7. **r045 và cổng QC.** Bản Seedance dùng (sha256 `95410383…`) khác bản niêm phong. Chưa xác định ai hoặc phiên nào sửa, và sửa theo chỉ dẫn nào. Người hùa, câu cắt lời và ba tờ 100 USD có trong cả hai bản.
8. **Bốn DNA** XUYEN_KHONG, HE_THONG, DI_NANG, SINH_TON_TAN_THE: đã đọc cấu trúc và quét mọi câu chứa "phải", "luôn", "bắt buộc"; chưa đọc từng câu. BATCONG và TRUNG_SINH được đọc kỹ hơn.
9. **`gate.py`**: đọc các hàm quyết định cổng và ghép kịch bản, không đọc từng dòng toàn file.
10. **Log đạo diễn.** Ba trong bốn phiên ghi TRUNG_SINH với gấp đôi số ký tự. Chưa phân biệt được là đọc hai lần hay log ghi trùng; bảng dùng số một lần.
11. **Video thật** chưa được xem. Mọi kết luận về Seedance dừng ở prompt.
12. **Seedance đang có sửa đổi P5 chưa commit.** Các kết luận về DNA không dựa vào phần đang sửa, nhưng số dòng có thể lệch sau này.

---

## Xác nhận cuối

| Kiểm tra | Writer | Seedance |
|---|---|---|
| Nhánh và commit | Không đổi | Không đổi |
| `git status` so với mốc nền | Thêm đúng một dòng: file báo cáo này | Trùng khớp toàn bộ 20.789 dòng |
| File trong thư mục mã, prompt, DNA, test, cấu hình có thời gian sửa sau mốc nền | Không có | Không có; các sửa đổi P5 giữ nguyên mốc thời gian cũ |

- **Thay đổi duy nhất:** `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\docs\A1_DNA_FLOW_AUDIT_2026-12-16.md` (file mới, chưa commit).
- Không file nguồn, DNA, prompt, test hay cấu hình nào bị thay đổi.
- Trích dẫn có kèm số dòng đã được đối chiếu bằng script với file gốc: 67/67 khớp.
- Dừng ở đây để Owner duyệt. A2 chưa bắt đầu.

---

## ADDENDUM A1 (16/12/2026)

Bổ sung theo yêu cầu của Owner, chỉ bốn điểm. Không audit lại, không sửa code, không thiết kế A2. Kết luận về BATCONG_QUABAO và Design QC **giữ nguyên**. Phần trên của báo cáo được để nguyên văn; chỗ nào bị thay thì ghi ở bảng dưới. Ký hiệu thêm: `IN` = Seedance `src/intake.mjs`.

| Chỗ trong báo cáo | Trạng thái | Thay bằng |
|---|---|---|
| A.4; I.8 | Xác nhận, có giới hạn | Điểm 1 |
| A.1, vế "không phải ở Seedance"; C1 dòng Director ("Thấp") và Compiler ("Không thấy"); C4; mục F, câu "các khâu truyền lại, không khuếch đại" | **Rút lại** phần nói Seedance không khuếch đại | Điểm 2 |
| A.8, câu dùng 297 prompt | Giữ vế "Compiler không đọc DNA"; **rút lại** suy luận từ việc prompt thiếu mã DNA | Điểm 2 |
| A.9; G1 dòng đạo diễn; G2 | Thay cách gọi và **sửa một số đếm sai** | Điểm 3 |
| A.10; I.7 | Đúng nhưng thiếu nhiều | Điểm 4 |

### 1. Bốn DNA đọc đủ từng dòng

Đã đọc toàn văn: XUYEN_KHONG (449 dòng), HE_THONG (477), DI_NANG (570), SINH_TON_TAN_THE (495).

**Kết luận: XÁC NHẬN, có giới hạn.** Lời văn và thẩm quyền của cả bốn DNA là lối cho phép; TRUNG_SINH đã đọc ở lượt trước cũng vậy. Không DNA nào trong bốn có chuỗi beat tuyệt đối như BATCONG. Nhưng lời văn cho phép không bảo đảm khâu sau dùng theo lối cho phép. Có bốn chỗ AI dễ hiểu thành beat bắt buộc:

| # | Cấu trúc | Bằng chứng | Vì sao có rủi ro |
|---|---|---|---|
| a | Chuỗi mũi tên "Nhân quả: … → … → …" ở mọi module A1–A12 của HE, DN, ST | `HE:146`, `DN:245`, `ST:118`. XK không dùng mũi tên | Câu miễn trừ nằm xa chuỗi: DN chỉ nói ở «không phải beat sheet» (DN:481); câu miễn trừ của HE (`HE:270`) chỉ nói về R2→R3→R4 |
| b | Câu biến chuỗi thành ràng buộc sau khi chọn | «Khi chọn cơ chế phải bảo toàn chuỗi chức năng tạo cảm xúc của nó» (DN:98) | Kéo ngược với `DN:481`. ST có câu tương tự nhưng nhẹ hơn (`ST:34`) |
| c | Bảng ví dụ theo lượt | `DN:213-221`: chế giễu, đám đông hùa, có thành quả, đổi cáo buộc, vị thế đổi chiều. `ST:322-327`: tẩy chay, giữ kho, hiểm họa, phải cầu mua | Bản thân ví dụ có ghi không ép. Nhưng `R11` của DN và `R10` của XK nằm trong `bind_always.write`, nên được dán vào **mọi** lô viết khi DNA đó là chính hoặc đồng chi phối |
| d | Danh sách "Lỗi" và bảng làm nhạt | `ST:373-387`, `HE:382-397` | Dễ thành checklist. HE có cột "Không được suy thành luật", là cách viết tốt |

Rủi ro (a) **đã xảy ra một lần**: r037, Design QC mục O3 dẫn vế mũi tên của SINH_TON_TAN_THE `A8` ("→ hệ quả về an toàn và quan hệ") làm phần bị hụt và xếp `phải sửa`. Yêu cầu sửa đó hợp lý với người xem, nhưng nó cho thấy mũi tên đang được dùng như tiêu chí. Đây là cơ chế Design QC đã nêu ở mục C, không phải kết luận mới.

**Phân loại ngắn**

| Nhóm | XUYEN_KHONG | HE_THONG | DI_NANG | SINH_TON_TAN_THE |
|---|---|---|---|---|
| **KEEP** | C1–C3; thẩm quyền ba tầng (`XK:18-20`); chức năng và điều kiện của A | C1–C3; nhất quán quy luật (`0.4`); `HE:34`; cột "Không được suy thành luật" | C1–C3; `0.3`; `DN:30`, `DN:481` | C1–C3; `ST:34`, `ST:88`, `ST:226`, `ST:459` |
| **OPTIONAL** | Ví dụ `R10` (`XK:142-150`); nhóm phối hợp `VI` (`XK:343`); mô típ | Chuỗi mũi tên A1–A12; ví dụ phần V; mô típ | Chuỗi mũi tên A1–A12; bảng D02, D03 (`DN:197-238`); mô típ | Chuỗi mũi tên A1–A12; bảng lượt (`ST:284-327`); mô típ |
| **REMOVE** | Không có | Không có | Không có | Không có |
| **MOVE TO RETENTION** | `XK:102`, `XK:122-138` | `HE:244`, `HE:258-266` | `DN:122`, `DN:175-191` | `ST:232`, `ST:260-268` |
| **CONFLICT** (hoặc lặp) | Không mâu thuẫn; đoạn "không làm mềm đối đầu" lặp (`XK:355`) | Lặp cùng đoạn (`HE:202`, `HE:352`) | `DN:98` với `DN:481`; `DN:330` lỗi thời (nói DNA Hệ thống chưa nghiên cứu); lặp (`DN:474-475`) | Lặp (`ST:209`, `ST:365`) |

- MOVE TO RETENTION chỉ áp cho phần nguyên lý chung (kỳ vọng, trì hoãn, câu kết, sức hút khi nhân vật mạnh). Phần nhân riêng của thể loại ở lại DNA.
- Phần chứng cứ, phiên bản và lịch sử không dạy nghề viết nhưng vẫn vào context khi đọc toàn văn: XK 8%, HE 10%, DN 7%, ST 14% số ký tự. Có thể cân nhắc không nạp; không phải lý do xóa khỏi DNA.

### 2. Kết luận sửa lại về Seedance

**Kết luận mới:** Compiler không đọc DNA. Chưa thấy Director thêm sự kiện mới. Nhưng Director **có** khuếch đại diễn xuất và phản ứng, và chưa tách được phần nào do DNA.

| Câu hỏi | Trạng thái | Bằng chứng và giới hạn |
|---|---|---|
| Compiler có đọc DNA không | **VERIFIED: không** | `src/compile.mjs` không có lệnh nào mở DNA; nó in chữ của đạo diễn (`COMP:314`) |
| Prompt thiếu mã DNA có nghĩa DNA không ảnh hưởng không | **Không. Rút lại suy luận này** | 297 prompt không có mã DNA chỉ chứng minh không có nhãn. Đạo diễn đọc DNA rồi viết lại bằng lời mình |
| **a) Thêm tình tiết** | **VERIFIED trong 6/65 phân đoạn: không thấy** sự kiện, lời thoại hay kết quả mới. **NOT VERIFIED** cho 59 phân đoạn còn lại | Đối chiếu với kịch bản: EP01-S2-A, EP02-S2-A, EP05-S1-B, EP08-S2-B, EP11-S2-C, EP13-S2-D. Chỉ thấy cử chỉ nhỏ được thêm, như Tessa đặt cốc cà phê để rảnh tay |
| **b) Khuếch đại diễn xuất, hình ảnh, phản ứng** | **VERIFIED: có** | EP01: kịch bản viết "Duane laughs. The helper joins in."; prompt viết Duane "laughs big", người phụ cười chậm một nhịp và liếc Duane xem có đúng ý không. EP13: kịch bản chỉ ghi Duane nhìn mà không cười; prompt thêm "He had a laugh ready for this moment and does not find it" |
| Khuếch đại có luôn theo hướng "to hơn" không | **VERIFIED: không** | EP08-S2-B là cảnh lặng, prompt giữ nhỏ: "does not react with anything large" |
| Khuếch đại đó do DNA gây ra | **NOT VERIFIED** | Bốn phiên đạo diễn đều đọc DNA. Nhưng "cười để lấy lòng" cũng có sẵn trong `characters.md`, trong kịch bản và trong sổ tay. Chưa có phép thử đối chứng |
| **c) Thiên kiến chung trong `DIRECTOR.md`: có trong văn bản** | **VERIFIED** | `HB:26-29` nói về chuỗi sức ép, sỉ nhục công khai, người hùa, đảo chiều công khai, và áp cho **mọi** phim bất kể DNA |
| Thiên kiến đó làm đổi prompt | **NOT VERIFIED** | Chưa so phim có và không có đoạn này. Không đề xuất sửa khi P5 còn mở |

DNA có thể tới đạo diễn bằng **ba đường**: đọc thẳng file DNA; qua `characters.md` (còn mã DNA); qua sự kiện trong kịch bản. Sổ tay là nguồn thứ tư, không phải DNA. Các điểm giữ nguyên: sổ tay gọi DNA là kiến thức (`HB:16`), cấm đổi lời thoại và thứ tự sự kiện (`HB:11`), và cho phản ứng đổi nét mặt nhưng không đổi hành động hay kết quả (`HB:31`).

### 3. Bảng token viết lại

**Đo** = số `usage` trong log API. **Ước lượng** = ký tự DNA × 0,602. Các số dưới đây là lượng nạp, **không quy đổi ra chi phí hay quota**.

**3.1. Lớn nhất trong một lần gọi model**

| Phim | Toàn bộ context, lần gọi lớn nhất (**đo**) | Khâu | Riêng DNA, lô nạp lớn nhất trong một lần gọi (**đo**) | DNA nhiều nhất trong một khâu (ước lượng) |
|---|---|---|---|---|
| r040 · 1 DNA | 391.024 | Kiểm lại kịch bản | 50.369 | ~66 nghìn, Design QC |
| r044 · 1 DNA | 355.608 | Kiểm lại kịch bản | 50.369 | ~66 nghìn, Design QC |
| r045 · 3 DNA | 470.219 | Kiểm lại thiết kế | 76.007 | ~100 nghìn, Story Design |
| r038 · 4 DNA | 609.252 | Kiểm lại kịch bản | 123.265 | ~171 nghìn, Story Design |
| r037 · 4 DNA | 609.889 | Kiểm lại kịch bản | 146.142 | ~165 nghìn, Design QC |
| r042 · 3 DNA | 645.683 | Kiểm lại thiết kế | 144.155 | ~162 nghìn, Design QC |

Context của một lần gọi gồm DNA, thẻ bước, thiết kế, kịch bản, báo cáo và lịch sử phiên. DNA chỉ là một phần.

**3.2. Tổng DNA nạp cộng dồn, phía Writer**

Đây là **tổng qua nhiều phiên riêng**, không phải "context của phim". Không có lần gọi nào chứa chừng ấy token.

| Phim | Ký tự DNA (đo) | Token (ước lượng) | Phần token đo trực tiếp ở các lô chỉ chứa DNA |
|---|---|---|---|
| r040 | 631.697 | ~380 nghìn | 100.738 |
| r044 | 631.697 | ~380 nghìn | 100.738 |
| r045 | 885.089 | ~533 nghìn | 149.159 |
| r038 | 2.101.561 | ~1,27 triệu | 364.414 |
| r037 | 2.196.857 | ~1,32 triệu | 417.373 |
| r042 | 2.350.006 | ~1,41 triệu | 295.630 |

**3.3. Cache của cả lượt chạy Writer (đo)**

Cộng mọi lần gọi, mọi nội dung. **Không tách được phần của DNA.** `cache read` đếm lại cùng một nội dung ở mỗi lần gọi, nên không được đọc là lượng thông tin.

| Phim | Số lần gọi | Cache creation | Cache read | Input ngoài cache | Output |
|---|---|---|---|---|---|
| r040 | 193 | 2.170.494 | 30.662.123 | 418 | 644.464 |
| r044 | 175 | 1.970.390 | 21.327.126 | 382 | 541.185 |
| r045 | 200 | 2.264.221 | 35.803.840 | 426 | 651.335 |
| r038 | 402 | 4.545.340 | 99.736.536 | 822 | 970.025 |
| r037 | 318 | 3.923.423 | 83.466.953 | 666 | 898.139 |
| r042 | 280 | 4.158.939 | 73.043.687 | 608 | 924.510 |

**3.4. Đạo diễn Seedance, r045 (đo, trừ chỗ ghi ước lượng)**

| Phiên | DNA đọc, ký tự | DNA, token (ước lượng) | Context lớn nhất một lần gọi | Cache creation | Cache read |
|---|---|---|---|---|---|
| EP01–04 | 67.730 | ~41 nghìn | 353.823 | 443.491 | 11.810.017 |
| EP05–08 | 67.730 | ~41 nghìn | 365.636 | 445.231 | 13.241.857 |
| EP09–12 | 67.730 | ~41 nghìn | 355.103 | 427.542 | 10.983.605 |
| EP13–14 | 70.586 | ~42 nghìn | 366.754 | 439.467 | 14.112.108 |

**Sửa số sai ở G1:** báo cáo ghi mỗi phiên đạo diễn 78–84 nghìn ký tự DNA. Số đúng là **67.730–70.586**. Lượt đo trước đếm hai lần các dòng log trùng ở BATCONG và XUYEN_KHONG. Số phía Writer đã khử trùng, không bị lỗi này. Ba phiên lập hợp đồng phân đoạn không đọc DNA.

Nhận xét còn đứng: DNA đồng chi phối làm tổng nạp tăng mạnh hơn DNA bổ trợ. Các phim khác nhau về số tập và số vòng sửa, nên đây không phải phép thử đối chứng.

### 4. Lỗi bàn giao r045

**VERIFIED: Seedance không xác minh bản niêm phong của `final script.md`.**

- `initFilm` chép file và ghi `sha256_at_copy` (`IN:100-114`). Không chỗ nào trong `src/` và `tools/` đọc lại mã băm đó để so, và không có lệnh nào đọc niêm phong `.gate/` hay dòng `QC gate` của Writer.
- Phía Writer cũng không giúp phát hiện: niêm phong theo dõi từng file tập và `characters.md`, **không** theo dõi `final script.md`.
- `characters.md` cũng đã đổi sau niêm phong cuối (`e2823189…` thành `c42410c2…`).

**Diff giữa hai bản**

| | Bản niêm phong | Bản Seedance đã dùng |
|---|---|---|
| File | 14 file `episodes/`, khớp nguyên văn trong `export/THE-MILLION-DOLLAR-JUNK-Full-Script.md` (21:46) | `final script.md` (22:32), sha256 `95410383…`, trùng byte với bản trong thư mục phim |
| Tổng thời lượng ghi trong kịch bản | 25,3 phút | 26,2 phút |
| Tập thay đổi | — | **12/14 tập**; chỉ tập 6 và 10 giống hệt |

| Tập | Mức đổi | Nội dung |
|---|---|---|
| 1 | Viết lại gần hết; chỉ 1 trong 15 câu thoại giữ nguyên văn | Đảo thứ tự mở đầu: cảnh đập 300 USD lên trước; nói giá gỗ trước khi lộ nợ. 2,8 → 2,1 phút |
| 13 | Thêm một cảnh; thoại 12 → 17 câu | Cảnh 14/11, Tessa trả 24.000 USD còn lại. Raymond nhận 12.000 USD, không còn ra về với 300 USD. 1,9 → 2,7 phút |
| 8 | Vừa | Raymond thấy phiếu cược; đổi giấy nợ gốc lấy séc; Brandt từ chối qua điện thoại |
| 12 | Vừa | Hợp đồng ghi đặt cọc 30% và hai mốc ngày |
| 14 | Vừa | Dân thị trấn thấy thông báo ngân hàng; chìa khóa cổng vô dụng; Tessa ký nghiệm thu |
| 5, 7, 9, 11 | Nhỏ tới vừa | Sửa thoại và hành động; tập 11 Tessa xác nhận mặt bàn khớp bản vẽ |
| 2, 3, 4 | Rất nhỏ | 1–3 dòng mỗi tập |

**Ảnh hưởng tới kết luận A1**

| Kết luận | Bị ảnh hưởng? |
|---|---|
| BATCONG là nguồn công thức chính; Design QC khuếch đại | **Không.** Dựa trên thiết kế, báo cáo QC và nhiều phim khác |
| Số lỗi `Hụt`; các chuỗi bằng chứng r040, r042 | **Không** |
| Chuỗi r045: người hùa cắt lời, "Still smells like it, Sport", nợ ngân hàng 40.000 USD | **Không.** Có trong cả hai bản |
| Multi-DNA, luồng nạp DNA, số token | **Không** |
| A.10 "Tập 1 đã khác" | **Có.** Thay bằng: 12/14 tập và `characters.md` đã khác |
| Mọi cách hiểu rằng cổng QC hay thời lượng r045 xác nhận bản Seedance dùng | **Có, không còn giá trị.** 12 tập trong bản đó chưa qua QC ở dạng hiện tại |
| Liên hệ "kịch bản → prompt" của r045 | **Có, một phần.** So sánh vẫn đúng với bản đã dùng, nhưng không chứng minh prompt theo đúng bản đã niêm phong |
| Dòng `characters.md` còn mã DNA (C1, dòng Bàn giao) | **Có, một phần.** Số dòng là của bản sau niêm phong |

Không truy tìm người sửa. Chưa sửa code. Việc đối chiếu bản niêm phong khi bàn giao vẫn chỉ là ứng viên ở mục H.

### Xác nhận sau addendum

- `git status` chạy lại ở cả hai repo: Writer vẫn chỉ thêm đúng file báo cáo này so với mốc nền; Seedance trùng khớp 20.789 dòng. Nhánh và commit không đổi.
- Trích dẫn kèm số dòng trong toàn báo cáo, gồm addendum: script đối chiếu 69/69 khớp.
- Không sửa code, DNA, prompt, schema hay test. Không tạo stage, agent hay validator. Không commit.
- Dừng ở đây để Owner duyệt. A2 chưa bắt đầu.

**Trạng thái: A1 ĐÃ KHÓA.** Owner duyệt ngày 16/12/2026 ("Duyệt, khóa A1"), gồm cả addendum.
