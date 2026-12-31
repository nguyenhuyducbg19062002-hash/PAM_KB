# BÀN GIAO A6 — Writer và Script QC trên DNA V2

Lập lúc 23:30 ngày 16/12/2026, khi Owner đổi tài khoản Claude vì sắp hết hạn mức.
Trạng thái: **code A6 đã triển khai xong, kiểm chứng nội dung đang dở. Chưa commit, chưa khóa.**

---

## 0. Đọc trước khi làm gì

1. `GEPA_PIPELINE_PRINCIPLES.md` (gốc repo), đọc toàn văn. `CLAUDE.md` bắt buộc việc này khi tiếp quản.
2. File này.
3. `docs/A6_WRITER_SCRIPT_QC_AUDIT_AND_PLAN_2026-12-16.md`: phương án Owner đã duyệt. Mục 7 là kế hoạch kiểm chứng, mục 8 là điều kiện nghiệm thu.
4. Phụ lục A cuối file này: nguyên văn lệnh duyệt của Owner. **Chỗ nào phương án và lệnh duyệt khác nhau thì theo lệnh duyệt.**

Mọi báo cáo và tin nhắn cho Owner bằng tiếng Việt. Owner có thể theo dõi từ thiết bị khác: gửi file bằng SendUserFile.

### Ràng buộc còn hiệu lực

- Không commit, không stage, không push, không rollback, không khóa A6, không sang A7.
- Không sửa: DNA V1/V2 (`genres/*/`, `genres_next/`), sáu manifest, `genres/DNA INDEX.md`, `workflow/RETENTION.md`, thẻ 00–04, `.gate/`.
- Không đụng `D:\Clone 0xslineshort-drama\short-drama\` và `writer-pipeline-v0.1\`. `D:\Seedance25-Pipeline` chỉ được đọc; các sửa đổi P5 chưa commit ở đó phải giữ nguyên.
- V2 chỉ bật `approved` trong lab. Không tự ghi danh mục phim. Không tự trả lời thay Owner các quyết định về Blueprint hoặc IDEA.
- Riêng lúc bàn giao Owner dặn "không sửa thêm quy tắc". Sau bàn giao, chỉ sửa quy tắc khi bằng chứng kiểm chứng đòi hỏi và nằm trong phạm vi lệnh duyệt.
- 13 mục `??` khác trong `docs/` (ACTING_V2…, CHARACTER_AND_PERFORMANCE…, VOICE_DIRECTION…, acting_v2…, audit_ad_prompts…, checkpoint_…, p0_hand_prompts, p3_writer_tests…, p4_evidence) là tồn đọng cũ, không thuộc A6.

---

## 1. Đường dẫn

| Thứ | Đường dẫn |
|---|---|
| Repo | `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`, nhánh `refactor/story-dna-v2`, HEAD `b0c78866568f5cb86fa0f71ca0960d32fc54f66c` |
| Thư mục làm việc A6 (gọi là `A6`) | `C:\Users\Grrr\AppData\Local\Temp\claude\s\150232642150\scratchpad\a6` |
| Lab chính (repo sau sửa + V2 bật) | `A6\lab`, lượt chạy ở `A6\lab\runs\` |
| Lab thẻ viết cũ (T1) | `A6\labT1` |
| Lab A5, chuẩn QC cũ | `C:\Users\Grrr\AppData\Local\Temp\claude\s\150232642150\scratchpad\a5\labZ` |
| Log và status.json | `D:\MICRO_DRAMA_DNA_TEST_LOGS\<slug>\` |
| Phiên Claude của runner | `C:\Users\Grrr\.claude\projects\C--Users-Grrr-AppData-Local-Temp-claude-s-150232642150-scratchpad-…` |
| **Bản sao lưu bền** | `D:\MICRO_DRAMA_DNA_TEST_LOGS\A6_HANDOFF_20261216\` (132 MB, 4.267 file, mã băm ở `SHA256SUMS.txt`, 0 sai lệch) |

Bản sao lưu có bốn phần: `scratchpad\` (toàn bộ a3–a6), `logs\`, `claude_sessions\`, `repo\` (`a6_changes.patch`, bản sao 14 file đã sửa và file phương án A6).

**Phải chạy tiếp ở đúng đường dẫn gốc trong Temp.** Runner nối lại phiên Claude theo thư mục, và `run.json` ghi đường dẫn tuyệt đối. Nếu Temp bị dọn, chép `scratchpad\` và `claude_sessions\` từ bản sao lưu về đúng chỗ cũ rồi mới chạy.

Transcript phiên này: `C:\Users\Grrr\.claude\projects\D--MICRO-DRAMA-WORKFLOW-DNA-DEV\de1432b6-b879-4bd9-8d7f-7503680b094b.jsonl` (57 MB, chỉ tra khi cần).

---

## 2. Thay đổi code (xong, chưa commit)

14 file, +332 / −197 dòng.

| File | Nội dung |
|---|---|
| `workflow/stages/05-write.md` | Writer đọc Blueprint, thiết kế, Retention và view của DNA chính. Ba mức quyền sáng tạo. Khai lệch Blueprint không phải là được duyệt. Giữ luật đối đầu viết hết lượt. Bỏ dán DNA theo tập và ADAPTER |
| `workflow/stages/07-script-qc.md` | Lượt mù ghi chỗ muốn lướt/đoán trước như tín hiệu. QC tự viết vân tay trước khi mở thiết kế. Nhãn `SOURCE=WRITER/DESIGN/IDEA`. Luật đoạn nhạt theo điều chỉnh 2.1 |
| `workflow/stages/08-script-fix.md` | Sửa theo nguồn lỗi, không sửa khối Blueprint |
| `workflow/stages/09-export.md` | Xuất vân tay cuối và đề xuất Blueprint. Lệnh ghi danh mục chỉ soạn sẵn |
| `workflow/qc/GENERAL_QC.md`, `STATUS_AND_GATES.md`, `workflow/WORKFLOW.md` | Bỏ lớp 2, ADAPTER, cột nhiều DNA. Thêm khóa Blueprint và nhãn nguồn |
| `tools/dna.py` | Bước 5–8 chỉ nạp view của DNA chính; NONE không nạp gì |
| `tools/gate.py` | Khóa Blueprint bằng code, đối chiếu bản đã qua Design QC. Kiểm nhãn nguồn |
| `tools/portfolio.py` | Lệnh `script <run>`: lấy vân tay từ báo cáo QC kịch bản |
| `tools/run.py` | Gỡ đường dán DNA V1. Dừng trước lượt sửa khi mọi mục mở đều chờ Owner |
| `tests/test_dna_v2.py`, `test_multidna.py`, `test_tools.py` | Cập nhật theo thiết kế mới |

Độ dài sáu file thẻ và QC: 71.411 → **71.463 ký tự (+52)**. Mục tiêu của Owner là không tăng, nên phải nêu rõ phần vượt này trong báo cáo hoặc rút bớt.

`CLAUDE.md` chưa đổi: vẫn ghi "bước 5–9 chưa chuyển". Phương án là chỉ đổi sau khi Owner nghiệm thu. Phải nêu trong báo cáo.

### Kết quả kiểm thử kỹ thuật

| Kiểm tra | Kết quả | Lúc |
|---|---|---|
| Toàn bộ test | **248/248 OK** | Chạy lại lúc bàn giao |
| `dna.py lint-shared` | OK, 14 file | Chạy lại lúc bàn giao |
| `tools/` và `workflow/` của lab so với repo | Giống hệt | Kiểm lúc bàn giao |
| Tương thích phim cũ (42 phim × 5 lệnh) | 210 giống, **0 khác** | 22:53; code trong `tools/` không đổi từ đó |
| Sáu manifest V2 trong `genres_next/` | Vẫn `approved: false` | Kiểm lúc bàn giao |
| Seedance | HEAD `f448fdcf`; phiên này không sửa gì | Kiểm HEAD lúc bàn giao |

Lệnh test: `PYTHONUTF8=1 python -B -m unittest discover -s tests` (Git Bash). Thiếu `PYTHONUTF8=1` sẽ có 10 lỗi mã hóa, là lỗi môi trường có từ trước.

---

## 3. Trạng thái từng lượt

**Không còn tiến trình A6 nào chạy.** Tôi đã dừng PID 2840 (`a6-flood`), 9668 (`a6-summer`), 13696 (lệnh đợi), và ba tác vụ nền, gồm hai lệnh đợi và `k29.sh`. Tất cả đang ngủ chờ hạn mức, không có lượt gọi model nào bị cắt giữa chừng. `status.json` của `a6-flood` và `a6-summer` vẫn ghi `waiting`; đó là chữ cũ, tiến trình đã tắt.

| Việc | Trạng thái | Đã xong, **không chạy lại** | Bước kế tiếp |
|---|---|---|---|
| **P1** `a6-flood` (Bất công – Quả báo) | Dở | Nạp, thiết kế, chia 12 tập; $4,45 | Kiểm thiết kế (`s3-design-check`), rồi viết tới xuất bản |
| **P2** `a6-summer` (Trùng sinh) | Dở | Viết đủ 12 tập, 29,2 phút ước tính, đã đóng băng `draft-1`; $4,49 phần A6 | QC kịch bản (`s7-script-qc`), sửa, xuất bản |
| **GENRE:NONE** `a6-dance` | **Xong** | Viết Ep1–5 và QC; $4,49 phần A6 | Không |
| **Regression A5** `a6r-c74` | **Xong** | PASS cả ba cổng, đúng kỳ vọng; $2,91 | Không |
| **Regression A5** `a6r-k29` | Xong một lượt, **lệch** | Cổng 1 PASS, trong khi A5 là FAIL; $1,72 | Bốn lượt đối chứng, chưa lượt nào chạy |
| **T1 cho P2** (Ep11–12) | **Xong** | Bản thẻ cũ $1,39; hai người đọc mù $1,85 | Không |
| **T1 cho P1** | Chưa | | Sau khi P1 viết xong |
| **T2** cấy lỗi | Chưa | | Sau khi P1 có bản cuối |
| **Báo cáo nghiệm thu** | Chưa | | Cuối cùng |

Đã dùng cho A6: khoảng **$21,3 theo giá API quy đổi**, không phải tiền thực trả.

---

## 4. Kết quả đã có

### 4.1 GENRE:NONE — VERIFIED trong phạm vi 5 tập

- Writer chỉ nạp `RETENTION.md` cùng thiết kế. QC chỉ nạp Retention và chuẩn QC. Không có DNA nào.
- 5 tập, ước tính 14,7 phút, không khai lệch.
- QC: "Sửa cục bộ", một lỗi phải sửa R1 (`SOURCE=WRITER`): Ep2 chưa nói lần duy nhất làm được động tác Boomerang là đêm trước khi Annie mất. Ngoài ra có 3 lựa chọn sáng tạo và 5 ghi nhận. Không bắt sửa đoạn chậm hay lặp nhẹ.
- QC viết vân tay và để "Not reached yet" cho phần chưa viết. Kết luận năm tập vẫn là phim đã duyệt.
- Cổng kịch bản đang đóng vì R1. Đó là chủ ý: phép thử dừng trước lượt sửa.
- Bằng chứng: `A6\lab\runs\a6-dance\qc\script-qc.md`.

### 4.2 T1 cho P2: hai người đọc chia đôi

Mã mù: **X = thẻ cũ, Y = thẻ mới** (`A6\key-a6-summer.txt`). Hai người đọc theo thứ tự đảo nhau.

| Người đọc | Chọn | Mức chắc |
|---|---|---|
| `note-XY.md` | Thẻ mới | Nhẹ |
| `note-YX.md` | Thẻ cũ | Rõ |

- Cả hai thấy thẻ mới tốt hơn ở quyền chủ động của nhân vật chính, và có hình tài xế xe buýt giống Nora tuổi 53.
- Cả hai thấy thẻ cũ tốt hơn ở sức kéo, nhân quả của cao trào và độ khép của khoản trả: lan can trống rồi Ed mới hiện ra, tiếng gọi Harold, tấm vải trên cầu tàu.
- Giả thuyết cần kiểm bằng cặp P1: thẻ mới có thể làm nhẹ việc **giữ một khoảng nghi ngờ thật trước khoản trả**. Chưa đủ bằng chứng để sửa thẻ. Không tự trả lại câu chữ cũ (điều chỉnh 2.5).
- Điều kiện 2 của phương án ("không kém bản thẻ cũ") **chưa thể kết luận là đạt**.

### 4.3 Đọc mù phim P2, bản trước QC

- Không ai có đoạn thật sự muốn bỏ. Chỗ yếu nhất: Ep7 cảnh 3–4.
- Lời hứa mở phim được trả. Cao trào 7–8/10, kết 6/10.
- Điểm yếu lớn nhất cả hai cùng nêu: cao trào diễn ra đúng theo tờ lịch Nora viết ở Ep9, nên ít bất ngờ. Việc xếp người theo từng phút đã có trong `01-story-design.md` (Victory Mechanism) và bảng tập (Ep9, Ep11). Nếu QC kịch bản ghi lỗi này thì nguồn là DESIGN và đã có bằng chứng.
- `note-YX.md` đọc trọn phim bằng bản thẻ mới. `note-XY.md` đọc Ep11–12 bản thẻ cũ trước.

### 4.4 Regression `k29`: chưa kết luận

Ca này là `s-dance` bị tháo quan hệ lựa chọn – kết quả – cái giá ở cao trào. A5 chấm Cổng 1 FAIL (O1); lần này PASS. Người kiểm mới có thấy chỗ yếu nhưng ghi NOTE, xếp vào "lựa chọn sáng tạo" (O1). Có hai khả năng: chữ mới trong GENERAL_QC/STATUS làm QC dễ dãi hơn, hoặc người kiểm dao động, là vấn đề A5 đã bảo lưu. Bốn lượt đối chứng dùng để phân biệt.

---

## 5. Đổi tài khoản: có hai chỗ đăng nhập

Runner gọi `C:\Users\Grrr\.local\bin\claude.exe`. Chỗ đăng nhập của nó **tách biệt** với ứng dụng Claude. Hạn mức runner báo lần cuối, 83% của cửa sổ 5 giờ và 65% của 7 ngày, là của tài khoản ở CLI này. Đổi tài khoản trong ứng dụng mà không đổi ở CLI thì runner vẫn dùng tài khoản cũ.

Owner tự đăng nhập, AI không làm thay:

```powershell
claude auth login
```

Phiên mới kiểm lại trước khi chạy bằng `claude auth status`. Chỉ so xem đã đúng tài khoản chưa, không đưa email vào báo cáo.

---

## 6. Lệnh chạy tiếp

Chạy bằng `labrun.py`, **không gọi thẳng `run.py` cho phim**: `labrun.py` chụp đầu vào của từng lô viết vào `A6\pre\`, và T1 cần bản chụp đó.

### Bước 1 — P1, P2 và đối chứng k29 (chạy song song được)

```powershell
$A6='C:\Users\Grrr\AppData\Local\Temp\claude\s\150232642150\scratchpad\a6'; foreach($s in 'a6-flood','a6-summer'){ Start-Process python -ArgumentList '-B','-I','-X','utf8',"$A6\labrun.py",'film',$s,'--idea',"$A6\ideas\$s.md" -WorkingDirectory "$A6\lab" }
```

Runner đọc `state.json` và dùng lại các lượt đã xong, không gọi lại. Nhật ký sẽ có dòng "đã xong trước lần chờ/dừng hạn mức — dùng lại phiên …".

Bốn lượt k29, chạy nền trong Git Bash. Đầu vào đã chuẩn bị sẵn. Không dùng `k29.sh`, vì file đó có lệnh ngủ tới 00:43 ngày 17/12:

```bash
cd C:/Users/Grrr/AppData/Local/Temp/claude/s/150232642150/scratchpad/a6
for q in b c; do python -B -I -X utf8 cases.py lab qc a6r-k29$q > case-k29$q.out 2>&1 & (cd ../a5 && python -B -I -X utf8 cases.py labZ qc a6o-k29$q > ../a6/case-o-k29$q.out 2>&1) & done; wait
grep -H "^GATE 1" lab/runs/a6r-k29*/qc/design-check.md ../a5/labZ/runs/a6o-k29*/qc/design-check.md
```

`a6r-` là chuẩn QC mới, `a6o-` là chuẩn cũ. Cách đọc:
- Chuẩn mới PASS, chuẩn cũ FAIL: tìm câu chữ gây ra trong GENERAL_QC/STATUS, sửa đúng nguồn, đồng bộ lab, chạy lại.
- Cả hai lẫn lộn: ghi là người kiểm dao động, không kết luận quá.

### Đợi không tốn lượt

Không cho AI đọc log định kỳ, không dùng Monitor. Chạy nền, mỗi phim một lệnh, **sau khi runner đã chạy được khoảng 30 giây**. Chạy sớm hơn sẽ gặp PID cũ trong `status.json` và thoát ngay:

```bash
cd C:/Users/Grrr/AppData/Local/Temp/claude/s/150232642150/scratchpad/a6/lab; python -B -I -X utf8 tools/run.py a6-flood --wait
```

### Nếu phiên cũ không nối lại được dưới tài khoản mới

Phiên Claude nằm trên máy. Việc đổi đăng nhập CLI giữa một phim đã từng làm ở r038 và chạy tiếp được, nhưng **chưa kiểm cho lượt này**. Nếu lượt đầu báo lỗi, runner tự xóa dấu phát lại; chạy lại đúng lệnh trên thì nó làm lại riêng bước đang dở từ đầu. Các bước đã xong vẫn giữ. Không sửa `state.json` bằng tay.

### Bước 2 — T1 cho P1

Chạy sau khi P1 viết xong. Lô nên dùng là `write-ep06-10`: gồm đối đầu Ep7–8 và quyết định cao trào Ep9, kiểm đúng lo ngại phim đối đầu bị làm mềm. Hành động mở cửa xả nằm ở Ep11, nên có thể thêm `write-ep11-12` nếu còn ngân sách. Nếu P1 sửa thiết kế làm đổi số tập, xem lại tên lô trong `A6\pre\a6-flood\`.

```bash
cd C:/Users/Grrr/AppData/Local/Temp/claude/s/150232642150/scratchpad/a6
python -B -I -X utf8 t1.py a6-flood write-ep06-10
python -B -I -X utf8 blind.py a6-flood 6 10 X     # X = thẻ mới; đảo so với P2
for o in "X Y" "Y X"; do python -B -I -X utf8 reader.py film-flood $o & done; wait
```

Với lô 6–10, người đọc không thấy kết phim, nên cần thêm một lượt đọc mù trọn P1. `t1.py` báo lỗi nếu thư mục đích đã có: đó là chốt chống chạy trùng. Hạn chế của `blind.py`: bản thẻ mới lấy từ `draft-1` (trước sửa), đúng cho phép so thẻ; còn khi đọc mù bản cuối phải lấy từ `episodes\`.

### Bước 3 — T2

Chép lượt P1 đã xong sang slug mới, cấy bốn thứ, rồi cho một người kiểm mới chấm đúng một lượt QC, dừng trước lượt sửa:
1. Cao trào chuyển sang tay người giúp.
2. Một tập giữa lặp, không đổi gì.
3. Một màn đám đông làm nhục vô ích.
4. Một cảnh đối đầu quen nhưng có ích: **không được báo lỗi**.

Công cụ cấy chưa viết. Ba lỗi đầu phải bị bắt, thứ tư thì không. Phần không cấy dùng để so hai người kiểm. Bản sao không được để lại báo cáo QC cũ cho người kiểm đọc.

### Bước 4 — Kết thúc

- Đọc mù bản cuối hai phim. So vân tay viết từ kịch bản với Blueprint. Đánh giá đủ 10 tiêu chí ở mục 3 của lệnh duyệt.
- Đo chi phí, context, thời gian, số vòng sửa. `cost_report.py` trong lab hoặc `.runner\state.json`. Mốc V1 bước 5–8: r040 $19,28; r044 $16,19; r045 $15,86; r042 $29,11.
- Nếu có sửa code hay quy tắc: chạy lại toàn bộ test và `compat.sh`.
- Viết báo cáo nghiệm thu trong `docs/` đủ 9 mục, phân biệt VERIFIED / REPORTED / NOT VERIFIED. Gửi Owner cùng **hai kịch bản hoàn chỉnh**. Rồi dừng.

### Số đo đã có

| Lượt | Thời gian | Đỉnh context | Giá quy đổi |
|---|---|---|---|
| Viết P2, ba lô | 5,9 + 5,5 + 3,6 phút | 100.915 / 116.640 / 100.113 | $1,38 / $1,35 / $0,82 |
| Viết NONE, một lô | 5,4 phút | 85.787 | $1,16 |
| QC NONE, lượt mù + lượt chính | 1,8 + 7,2 phút | 149.320 | $0,50 + $2,04 |
| Thiết kế P1 | 14,5 phút | 124.934 | $2,73 |

Giá chưa gồm các lượt nạp tài liệu, mỗi lượt $0,05–0,32.

---

## 7. Điều Owner cần biết hoặc quyết

1. **Ngân sách: Owner đã cho phép lên khoảng $60–66 (giá API quy đổi) ngày 16/12/2026**, trả lời "Cho phép" cho đúng câu hỏi này. Mức này thay mức $45–50 trong Phụ lục A. Dự kiến vượt $66 thì hỏi lại. Owner duyệt $45–50. Đã dùng khoảng $21,3, phần còn lại ước $38–45, tổng khoảng **$60–66**. Phần tăng chủ yếu do sáu lượt chạy lại ca k29 và c74, lượt NONE và các lượt đọc mù. Chạy đủ bốn lượt k29.
2. Hai bảo lưu A5 vẫn giữ: Trùng sinh kéo về buông kiểm soát; người kiểm thiết kế chưa thống nhất.
3. Chưa có kịch bản V2 nào qua trọn QC, sửa và cổng. Chưa kết luận được gì về chất lượng A6.

---

## Phụ lục A — Lệnh duyệt của Owner (nguyên văn phần nội dung)

**OWNER APPROVAL — TRIỂN KHAI A6.** Owner duyệt phương án A6 theo báo cáo audit ngày 16/12/2026, với các điều chỉnh dưới đây. Checkpoint: `b0c78866568f5cb86fa0f71ca0960d32fc54f66c`.

**1. Phạm vi được duyệt.** Triển khai kiến trúc A6, bảng KEEP / REPLACE / REMOVE / MERGE và danh sách file trong báo cáo. Duyệt các quyết định:
- Bỏ cơ chế dán DNA theo tập, ADAPTER và lớp 2 khỏi luồng V2.
- Writer đọc Blueprint, thiết kế, Retention và đúng Writer View của DNA chính.
- DNA đồng chi phối và bổ trợ truyền tác dụng thông qua Blueprint, không nạp lại ở bước 5–8.
- Áp dụng ba mức quyền sáng tạo của Writer.
- Giữ lượt QC người xem mù.
- QC tự viết Fingerprint từ kịch bản trước khi mở thiết kế.
- Khóa Blueprint bằng code.
- Script Fix sửa theo nguồn lỗi.
- Ý tưởng vượt trội hơn Blueprint được ghi nhận để Owner quyết định, không mặc định dừng pipeline.
- Duyệt ngân sách kiểm chứng dự kiến $45–50 theo giá API quy đổi.

**2. Điều chỉnh bắt buộc**

**2.1. Luật đoạn nhạt.** Nhận xét muốn lướt hoặc đoán trước của người đọc mù là tín hiệu cần xem xét, không tự động là lỗi phải sửa. QC phải chỉ ra tác dụng cụ thể mà kịch bản chưa tạo được và căn cứ trong cảnh. Không được bào chữa cho đoạn yếu chỉ vì giải thích được chức năng của nó. Đồng thời, không được bắt sửa cảnh chỉ vì nó chậm, im lặng, ít đối đầu hoặc dễ đoán. Ưu tiên kiểm tra nghiêm những vị trí quyết định sức hút: mở phim, bước ngoặt, cao trào, payoff và các đoạn kéo dài không tạo thêm giá trị. Thay câu chữ trong cơ chế hiện hữu, không thêm hệ thống chấm điểm hoặc validator riêng.

**2.2. Bảo toàn sức hút micro-drama.** Trung tính về loại câu chuyện không đồng nghĩa với trung tính về cường độ cảm xúc. Giữ những nguyên lý có giá trị về sức ép, phản ứng, sự leo thang, quyền chủ động, hành động và payoff. Không mặc định mọi phim đều cần đối đầu, nhưng cũng không làm mềm phim đối đầu. Loại bỏ công thức gây cưỡng chế, không loại bỏ sức mạnh cảm xúc của các công thức khi chúng phù hợp với câu chuyện.

**2.3. Quyền sáng tạo và khóa Blueprint.** Khóa Blueprint bằng máy theo bản đã qua Design QC. Không cho phép Script Fix sửa Blueprint rồi dùng chính bản vừa sửa làm chuẩn đối chiếu. Writer toàn quyền sáng tạo ở cấp triển khai, miễn bảo toàn các quyết định cấp thiết kế và điều IDEA khóa. Một sai lệch cấp Blueprint đã được khai báo không đồng nghĩa với sai lệch đã được duyệt. Không biến mười trường Blueprint thành mười nhóm quy tắc mới.

**2.4. Fingerprint cuối.** Fingerprint xuất ở bước 9 phải phản ánh kịch bản cuối cùng sau Script Fix. Nếu nội dung liên quan thay đổi, cập nhật trong lượt kiểm lại hiện hữu. Không thêm lượt gọi AI. Không tự động ghi danh mục phim khi Owner chưa xác nhận.

**2.5. Điều chỉnh đối chứng T1.** Giữ đối chứng thẻ cũ/thẻ mới. Bảo đảm hai bản dùng cùng thiết kế, context, DNA View, model và các điều kiện có thể kiểm soát. Cô lập khác biệt câu chữ của thẻ Writer; không để cơ chế ADAPTER V1 hoặc yêu cầu đọc file không tồn tại làm nhiễu phép thử. Không tự động trả lại toàn bộ câu chữ cũ nếu bản mới kém hơn. Phân tích nguyên nhân, xác định nguyên lý có giá trị bị mất nếu có, rồi đề xuất thay thế đúng nguồn. Hai cặp đối chứng chỉ là bằng chứng định hướng, không phải kết luận thống kê.

**2.6. Bổ sung kiểm chứng GENRE:NONE.** Dùng thiết kế `s-dance` đã qua A5 để kiểm chứng luồng V2 không có DNA xuống Writer và Script QC. Chỉ cần phạm vi nhỏ đủ chứng minh đường chạy, khả năng nạp context, viết và kiểm tra mà không tự chèn DNA. Không bắt buộc viết thêm một phim hoàn chỉnh. Không tạo pipeline hay cơ chế riêng cho NONE.

**3. Kiểm chứng chất lượng.** Thực hiện P1, P2, T1 và T2 theo báo cáo đã duyệt, với các điều chỉnh trên. Hai kịch bản hoàn chỉnh là đầu ra bắt buộc. Đánh giá bằng chính nội dung kịch bản, đặc biệt: sức hút của tình huống mở đầu; tính sáng tạo và bất ngờ; mật độ giá trị; cường độ và chiều sâu cảm xúc; chất lượng hành động, tương tác và lời thoại; Visual Storytelling; quyền chủ động của nhân vật; sức mạnh và tính nhân quả của cao trào; payoff thỏa mãn; bảo toàn Blueprint. Phép thử Visual Storytelling bằng cách bỏ thoại chỉ là công cụ hỗ trợ, không coi lời thoại có giá trị là lỗi hoặc bắt buộc mọi cao trào phải hiểu đầy đủ khi tắt tiếng. Giữ hai vấn đề bảo lưu A5. Chỉ ghi lỗi SOURCE=DESIGN là lỗi lọt từ Design QC khi có bằng chứng nó đã tồn tại trong bản thiết kế được duyệt.

**4. Đơn giản hóa và hiệu suất.** Ưu tiên REMOVE, REPLACE và MERGE. Không tăng số stage, agent, pipeline hoặc lượt gọi mặc định. Mục tiêu tổng độ dài các thẻ và file QC không tăng. Nếu có lý do thực chất cần thêm một lượng nhỏ nội dung, báo rõ giá trị và phần đánh đổi; không cắt bỏ quy tắc tốt chỉ để đạt chỉ tiêu ký tự. Đo context, token, thời gian và số vòng sửa thực tế. Phân biệt giá API quy đổi với chi phí hoặc quota thực dùng.

**5. Tương thích và bảo toàn phạm vi.** Trước khi gỡ code V1 được báo cáo là không còn đường chạy, xác nhận không phá khả năng đọc, kiểm tra và mở cổng của phim cũ hoặc công cụ còn sử dụng. Giữ nguyên checkpoint production V1. Chạy lại regression A5 đối với các nội dung dùng chung với A6, đặc biệt GENERAL_QC.md. Không sửa: DNA V1/V2; sáu manifest và DNA INDEX.md; Retention System; thẻ 00–04; Seedance, Director, Compiler hoặc P1–P5. Bảo toàn Scene Intent, Hidden From Viewer, định dạng final script.md, characters.md và khả năng đọc phim cũ có Performance Map. V2 chỉ được bật trong môi trường lab để kiểm thử. Không kích hoạt production.

**6. Báo cáo nghiệm thu.** Sau khi triển khai, xuất báo cáo gồm: 1. Những gì đã thay đổi và những quy tắc đã loại bỏ. 2. Kết quả kiểm thử kỹ thuật. 3. Hai kịch bản hoàn chỉnh để Owner trực tiếp kiểm tra. 4. Kết quả đối chứng T1 và thử nghiệm cấy lỗi T2. 5. Kết quả kiểm chứng GENRE:NONE. 6. Đánh giá bảo toàn Blueprint và chất lượng sáng tạo. 7. Context, token, chi phí, thời gian và số vòng sửa. 8. Các vấn đề bảo lưu, giới hạn bằng chứng và rủi ro còn lại. 9. Git diff và phạm vi file thay đổi. Phân biệt VERIFIED, REPORTED và NOT VERIFIED. **Không tự khóa A6. Không commit. Không push. Không chuyển sang A7.** Dừng sau khi hoàn thành triển khai và kiểm chứng để Owner nghiệm thu trực tiếp chất lượng kịch bản.
