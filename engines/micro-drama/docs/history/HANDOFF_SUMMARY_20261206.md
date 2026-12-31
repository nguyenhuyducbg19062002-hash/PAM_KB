> **LỊCH SỬ — không phải nhiệm vụ hiện hành.** Ảnh chụp lúc chuyển phiên 06/12/2026 (kèm một dòng cập nhật 07/12). Mọi chỉ dẫn vận hành, câu hỏi chờ duyệt và kế hoạch dưới đây đã hoàn thành hoặc hết hiệu lực. Trạng thái hiện hành: `docs/HANDOFF_SUMMARY.md`.

# HANDOFF SUMMARY — audit pipeline GEPA Studio, chuyển phiên — 06/12/2026

Tài liệu này để một phiên Claude Code mới tiếp quản mà không phải audit lại. Đọc hết trang này trước khi làm gì khác.

**Trạng thái mới nhất (07/12/2026):** tối ưu hiệu suất P1–P10 đã triển khai và commit trên nhánh `dev/pipeline-v2` (P4 bỏ, P6 thay bằng fork phiên nền), Owner nghiệm thu sơ bộ; 230 test OK; checkpoint `docs/checkpoint_post_token_opt_20261207/`; báo cáo `docs/BAO_CAO_TRIEN_KHAI_TOI_UU_TOKEN_20261207.md`. Chưa merge main. Sẵn sàng chạy phim mới khi Owner gửi IDEA (đo theo O12 trong `docs/OPEN_ISSUES.md`). Ghi chú: thư mục này nay là repo Git (nhánh `dev/pipeline-v2`); bảng 1.1 dưới đây là ảnh chụp 06/12.

**Trạng thái một dòng (cập nhật 06/12/2026, cuối ngày):** Owner đã duyệt kết thúc giai đoạn 3. **Hoàn thành triển khai kỹ thuật, chưa nghiệm thu chất lượng kịch bản thực tế.** A–F và giai đoạn 3 đã làm; 198 test OK; checkpoint `docs/checkpoint_post_audit_impl_20261206/`. Báo cáo: `docs/BAO_CAO_TRIEN_KHAI_A_F_20261206.md`, `docs/BAO_CAO_GIAI_DOAN_3_TOI_UU_20261206.md`. O1–O11 giữ mở (`docs/OPEN_ISSUES.md`), kiểm nghiệm ở giai đoạn 6; O11 là lỗi thật chưa giải quyết hoàn toàn. Chưa merge main, chưa production. Việc kế tiếp do Owner mở: giai đoạn 4 (GEPA IDEA LAB — DNA). Phần dưới đây là ảnh chụp lúc chuyển phiên trước khi triển khai, giữ làm lịch sử.

Trạng thái cũ: audit xong (2 tài liệu); kế hoạch triển khai thống nhất đã viết; Owner chưa duyệt triển khai.

**Mục tiêu pipeline (Owner, 06/12/2026):** tạo một bộ phim hấp dẫn, dễ hiểu, giàu cảm xúc, với chất lượng kỹ thuật tốt nhất có thể trong giới hạn công nghệ và chi phí sản xuất; không phải một bộ phim không có lỗi kỹ thuật. Không bỏ qua lỗi continuity, nhưng không đánh đổi diễn xuất và khả năng kể chuyện để theo đuổi sự đồng bộ tuyệt đối. Định hướng này dùng khi kiểm nghiệm O1–O11 (giai đoạn 6) và khi cân nhắc mọi quy tắc QC về sau; chưa đổi quy tắc nào trong đợt này.

---

## 1. Trạng thái hiện tại

### 1.1 Repo và Git

| Thư mục | Vai trò | Git |
|---|---|---|
| `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV` | **Bản phát triển**, nơi làm việc | **Không phải repo Git** (`git rev-parse` báo "not a git repository"). Lịch sử giữ bằng các thư mục checkpoint trong `docs/` |
| `D:\Clone 0xslineshort-drama\short-drama` | **Pipeline đang dùng**. "Main" mà Owner nói "chưa merge" là nhánh `main` ở đây | Repo Git. Nhánh hiện tại `pipeline/pressure-qc-zenstory-20261027` (commit `1528f9f`), có `main` và `adapt/idea-duration-western`. Có 16 dòng `git status` chưa commit, **không phải của phiên này, không được đụng** |
| `writer-pipeline-v0.1\` | Pipeline cũ | Không được sửa từ bản dev (CLAUDE.md) |

### 1.2 Pipeline dev (đo ngày 06/12/2026)

- Test: `PYTHONIOENCODING=utf-8 python -B -m unittest discover -s tests` → **Ran 191 tests, OK** (77 giây).
  - Không dùng `-I` khi chạy test hoặc lệnh in ra console: trên máy này `-I` bỏ qua `PYTHONIOENCODING`, gây UnicodeEncodeError cp1252.
- Mốc ổn định gần nhất: `docs/checkpoint_p5_20261205/`, gồm AGENTS.md, CLAUDE.md, README.md, SHA256SUMS.txt, docs, genres, tests, tools, workflow.
  - Từ mốc này tới nay **không có file code hoặc quy tắc nào bị sửa**. Phiên audit chỉ thêm tài liệu trong `docs/`.
- Kiến trúc đa DNA (P1–P4 cộng các sửa sau P4) đã chạy trong `genres/`. 6 DNA đã nối:
  - BATCONG_QUABAO V1.2
  - DI_NANG V1.2
  - HE_THONG V1.2
  - SINH_TON_TAN_THE V1.2
  - XUYEN_KHONG V1.2
  - TRUNG_SINH V1.4
- Phim kiểm nghiệm gần nhất: `runs/r037-frozen-empire/` (*The Frozen Empire*, 4 DNA, hai cổng OPEN). Báo cáo: `docs/p5/BAO_CAO_KIEM_NGHIEM_R037_20261205.md`.
  - Báo cáo r037 ghi chi phí $103,97. Số đúng là **$66,05**, chi phí API quy đổi; xem §2.3.
- Log runner: `D:\MICRO_DRAMA_DNA_TEST_LOGS\<slug>\`.

### 1.3 Lộ trình 6 giai đoạn của Owner (từ handoff)

| GĐ | Nội dung | Trạng thái |
|---|---|---|
| 1 | Chốt DNA | Xong (có điều kiện; gói Visual mới cần chuẩn hóa, xem nhóm A) |
| 2 | Audit pipeline | **Xong, chờ Owner duyệt kế hoạch** |
| 3 | Tối ưu pipeline | Chưa bắt đầu |
| 4 | Nâng cấp project GEPA IDEA LAB — DNA | Chưa; cấm làm trước GĐ 3 |
| 5 | Nâng cấp project Micro Drama - QC GEPA | Chưa; cấm làm trước GĐ 3 |
| 6 | End-to-end bằng IDEA hoàn toàn mới, rồi mới merge | Chưa |

---

## 2. Kết quả audit và tài liệu

### 2.1 Tài liệu (đọc theo thứ tự)

1. **`docs/AUDIT_BO_SUNG_VA_KE_HOACH_20261206.md`**: **kế hoạch hiện hành**.
   - §1: phát hiện bổ sung B1–B7.
   - §2: bảng thay đổi so với phương án trước.
   - §3: kế hoạch nhóm A–F, mỗi nhóm có bảng giữ / sửa / thay / hợp nhất / bỏ.
   - §4: kiểm thử T0–T7.
   - §5: còn mở.
2. `docs/AUDIT_TONG_THE_PIPELINE_20261206.md`: báo cáo audit đầu tiên.
   - §2: V1–V10, có bằng chứng, nguyên nhân, phương án.
   - §3: vấn đề của gói DNA.
   - §4: phản biện các nhận định cũ.
   - **§5 (kế hoạch GĐ 0a–6) đã bị thay** bởi §3–4 của tài liệu 1, ở những chỗ tài liệu 1 §2 ghi đổi. Không dùng §5 cũ làm kế hoạch.
3. `incoming_dna\DNA moi\HANDOFF_GEPA_STUDIO_LO_TRINH_AUDIT_PIPELINE_IDEA_QC.md`: handoff của Owner (lộ trình, F01–F03, bảy nhóm vấn đề của §B.III).
4. `docs/p5/BAO_CAO_KIEM_NGHIEM_R037_20261205.md`: số đo r037 và các lỗi pipeline E1–E6.
5. Bối cảnh, khi cần:
   - `docs/KIEN_TRUC_DA_DNA_CO_CHE_20261205.md`
   - `docs/TRIEN_KHAI_DA_DNA_20261205.md`
   - `docs/p5/BAO_CAO_SUA_LOI_P4_20261205.md`
   - `docs/p4/BAO_CAO_P4_20261205.md`
   - `docs/PERFORMANCE_MAP_ACCEPTANCE_20261202.md`
   - `incoming_dna/DONG_BO_20261205.md`
6. Quy tắc vận hành:
   - `CLAUDE.md`, `workflow/WORKFLOW.md`, `workflow/stages/*`
   - `workflow/qc/GENERAL_QC.md`, `workflow/qc/STATUS_AND_GATES.md`
   - `workflow/PERFORMANCE_MAP.md`

### 2.2 Phát hiện chính (chi tiết và bằng chứng nằm trong hai tài liệu audit)

| Mã | Phát hiện | Mức |
|---|---|---|
| V1 / B3 | Tiền đề không được khai thác tới quy mô lời hứa. Bản đồ khai thác đếm "lượt của cùng vòng" như ý tưởng mới; thành quả không được dùng tiếp; giới hạn chỉ xét từng cái | xác minh |
| V2 | Lệch về tiết chế: 13/44 dòng `Don't play` phủ định cảm xúc mà DNA đòi; ví dụ trong `PERFORMANCE_MAP.md` dạy điều đó | xác minh |
| V3 | Cơ chế đặc biệt bị thiết kế thành phòng thủ thụ động, tự đặt giới hạn đạo đức | xác minh |
| V4 | Visual chưa tới người viết; đường đúng là `DNA-USE` → `DNA (mục)` → `bind`, không checklist, không schema | xác minh |
| V5 / B4 | QC lọt lỗi logic. Lỗi nằm ngay trong tài liệu thiết kế: nhiệt độ M2 tự mâu thuẫn; Zoe 7 tuổi nhưng "9 năm trước"; khẩn cấp Ep20; Preston sống 24 ngày ở −74°F. Không bước nào kiểm thiết kế tự nhất quán | xác minh |
| V6 | QC thiên tuân thủ; báo cáo dài, bảng trước trải nghiệm | xác minh |
| V7 / B5 | Map dài do khung trường (PURPOSE, EXIT, Basis, dòng tác nhân, phụ lục xuất). Phần ý nghĩa thật khoảng 29% kịch bản. Bốn con số 116% / 94% / 74% / 29% là bốn cách đếm | xác minh |
| V8 / B6 | Chi phí bị cộng trùng phiên `--resume` (`tools/run.py` dòng 321, 758; `tools/cost_report.py` dòng 66). r037 thật là **$66,05**, chi phí API quy đổi (tính lại 06/12 từ 13 session id, lấy số lớn nhất mỗi phiên). Runner chạy bằng gói đăng ký claude.ai nên đây không phải tiền thực trả | xác minh |
| V9 | Người viết đọc `runs/` khác làm mẫu (s0/s1/s2 của r037 đọc p4-t3, p5-t3) | xác minh |
| V10 | Quy tắc chồng lấn nhiều nơi; việc thường quy bị đẩy về Owner | xác minh |
| B1 | DNA đồng chi phối bị thu thành công cụ của DNA chính, qua 5 kênh: luật chọn DNA chính theo "hook và kết"; phép tự kiểm xương sống một chiều; câu chữ "phục vụ hoặc nằm cạnh" và ngân sách "từ xương sống"; QC chỉ chấm sự có mặt; điểm 85/100 là điểm chuẩn BCQB | xác minh |
| B2 | Phạm vi BCQB: câu "mọi kịch bản" ở dòng 37 DNA (Owner quyết); lớp QC chung mang khung đối đầu của BCQB (G3, §1b, §3 điều kiện 2, thẻ 01 mục 3/5/7) | xác minh |
| B7 | Twist dễ đoán: G4 chỉ hỏi "công bằng", không hỏi "bất ngờ" | xác minh một phần |
| E1–E6 | Lỗi pipeline từ r037. Đã đánh giá lại ở §4 báo cáo đầu: E2 và E3 sai độ lớn; E6 đúng, cùng gốc V5 | xác minh |
| — | `gate.py` `quote_in_hunk`: hunk chỉ xóa chữ không bao giờ được duyệt (từ r036). Cách tránh: đổi xóa thành thay | xác minh; chưa sửa |

### 2.3 Vấn đề của gói DNA mới `incoming_dna\DNA moi\`

Chi tiết ở báo cáo đầu §3.

- 5/6 file dựng trên bản trước đồng bộ, làm mất thay đổi đồng bộ đã duyệt.
- STTT đánh số lại các phần.
- TS xóa I.4 và đổi R1–R8 thành III.x.
- C1–C3 không còn là tiêu đề ở DN, HT, STTT.
- BCQB V1.3 đặt Phần III sau END, không có tiêu đề `#`.
- Thiếu các file `*_VISUAL_EVIDENCE_V1.0.md`.
- Diff đã làm trong scratchpad của phiên cũ, **sẽ mất khi đổi tài khoản**. Sinh lại bằng:

```powershell
git diff --no-index --stat "D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\genres\HE_THONG\HE_THONG_DNA_V1.2.md" "D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\incoming_dna\DNA moi\HE_THONG_DNA_V1.2.md"
```

Lặp cho từng DNA. Bản gốc trước đồng bộ nằm ở `incoming_dna/_goc_truoc_dong_bo_20261205/`.

---

## 3. Quyết định Owner đã chốt

### 3.1 Từ trước audit (vẫn hiệu lực)

- 02/12: Performance Map được nghiệm thu, mốc `release_perfmap_20261202`.
- 05/12, về 6 DNA:
  - Duyệt có điều kiện, **văn bản DNA đóng băng**.
  - Không ép trường module hay thứ tự mục đồng nhất.
  - HE_THONG giữ bảng thất bại tập trung (VIII).
  - DNA mới dùng QC lớp 1 cộng bảng DNA, chưa có chuẩn lớp 2.
- 05/12, về kiến trúc đa DNA P1–P4:
  - Không giới hạn cứng số DNA đồng chi phối.
  - BCQB có thể là đồng chi phối hoặc bổ trợ.
  - Pipeline tự xử lý chồng lấn.
  - Không thêm bước.
  - Adapter chỉ truyền đạt DNA.
  - Người kiểm AI độc lập xếp vai trò.
  - Phải đo chi phí và context.
  - Không dùng bản DNA rút gọn; chỉ trích nguyên văn theo mã mục.
- Sửa adapter phải qua người kiểm độc lập (Agent mới), kiểm lại bằng SendMessage.

### 3.2 Từ hai tin nhắn audit 06/12

**Nguyên tắc nội dung**
- Không biến 34 chức năng Visual thành checklist.
- Không mặc định tạo Visual Storytelling Schema độc lập.
- Không mặc định thêm bước, file, schema, module hay vòng QC.
- Không mặc định tiết chế cảm xúc. **Chống tiết chế không có nghĩa là cường điệu**: lỗi là lệch cường độ theo cả hai chiều.
- Không đánh đổi chiều sâu sáng tạo để đạt PASS hoặc giảm token.
- Pipeline tự quyết việc thường quy, không đẩy sang Owner.
- Không duy trì hai bộ quy tắc song song. Sửa gốc: hợp nhất, thay, bỏ; không làm phình.
- Phân biệt chất lượng với tuân thủ.

**Performance Map:** **không giới hạn cứng số từ**. Xử lý nguyên nhân trùng lặp, dư thừa, thiếu giá trị; giữ chức năng chỉ đạo ý nghĩa diễn xuất.

**Không ép hình thức:** không bắt buộc mỗi cụm có nấc phát triển, cao trào quy mô lớn nhất, hay nhân vật chính chủ động thắng theo hình thức cố định. Đánh giá theo lời hứa IDEA và chức năng DNA.

**BCQB:** không áp lên mọi kịch bản.

**Tách QC logic và QC sức hút:** phải kiểm nghiệm có mục tiêu trước khi đổi kiến trúc, đặc biệt lỗi nằm giữa hai phạm vi.

**Lô viết:** không mặc định 7 tập khi chưa có căn cứ.

**Đo lường:** thống nhất phương pháp đo Map, token, context, chi phí.

**Đồng bộ 6 DNA là nhiệm vụ chuẩn hóa riêng**
- Dùng bản nền đã đồng bộ, thêm đúng phần Visual đã duyệt, bảo toàn mã mục và nguyên lý.
- Không đổi nội dung nghiên cứu.
- Kiểm diff, chỉ mục, manifest, adapter, mã tham chiếu, tương thích trước khi tích hợp.

**Kiểm nghiệm**
- **Không chạy lại toàn bộ The Frozen Empire.**
- Dùng r037 và lượt cũ làm dữ liệu thử có mục tiêu, hồi quy, lỗi đã biết.
- End-to-end bằng IDEA hoàn toàn mới **chỉ sau** khi tối ưu pipeline **và** nâng cấp hai project.

---

## 4. Còn chờ Owner quyết

1. **Duyệt kế hoạch triển khai** (`AUDIT_BO_SUNG…` §3–4). Câu hỏi đã đặt, chưa có trả lời:
   > "Anh có duyệt kế hoạch này để bắt đầu triển khai từ bước thống nhất phương pháp đo không?"
2. **BCQB dòng 37** ("Mọi kịch bản Micro Drama đều phải vận hành dựa trên các đòn bẩy này"):
   - Có đọc là "mọi kịch bản *thuộc thể loại này*" không.
   - Thuộc dự án DNA; pipeline không tự vá.
3. **Các chỗ ngoài Visual mà gói DNA mới đổi:** STTT §0.1–0.2 và X.2; TS xóa I.4; dòng trạng thái và phiên bản.
   - Đề xuất mặc định: giữ bản nền, chỉ thêm Visual.
4. **Tên phiên bản cho bản ghép** (ví dụ `V1.2-VS`), và việc cung cấp các file Visual Evidence còn thiếu.
5. **Câu hỏi "giá log và tiền thực trả" của handoff:** đã trả lời (giá API quy đổi, không phải hóa đơn). Owner chưa phản hồi.

---

## 5. Kế hoạch: thứ tự, kiểm thử, nghiệm thu

Nguyên văn đầy đủ: `AUDIT_BO_SUNG_VA_KE_HOACH_20261206.md` §3–4. Tóm tắt:

### 5.1 Thứ tự

```
A (chuẩn hóa gói DNA, song song) ─────────────────────────┐
E-đo lường ─> T0 baseline ─> [B + C + D một đợt] ─> E-QC/Map/context ─> F Visual (cần A + Owner duyệt gói)
                                                                    └─> GĐ 4, 5, 6 của Owner
```

| Nhóm | Nội dung chính |
|---|---|
| **E-đo lường** (trước tiên) | `cost_report.py` và `run.py` tính chi phí theo chênh lệch trong cùng phiên. `perfmap.py report` ra 3 số Map (toàn bộ / bỏ Basis / Meaning + Don't play) cùng số cảnh có Map. Context đỉnh từng lượt; byte nạp theo nhóm |
| **A** | Nền là `genres/`; nối nguyên văn phần Visual vào cuối, tiền tố mã riêng; giữ C1–C3, R1–R8, I.4; sinh lại chỉ mục bằng `dna.py index`; `resolve`; kiểm mã trong manifest và adapter; `lint-use` trên các run cũ; test; người kiểm độc lập đối chiếu Visual |
| **B** | Luật chọn DNA chính theo nguồn kỳ vọng xuyên suốt. "Xương sống" thay bằng **bản đồ lời hứa theo vai trò**. Phép tự kiểm hai chiều. Ngân sách lập theo khoản trả của mọi DNA chính và đồng chi phối. Lớp 2 đồng chi phối: "đủ" nghĩa là khoản trả cảm xúc tới người xem. Ghi nhãn 85/100 là điểm BCQB. Khung đối đầu ở lớp 1 thành điều kiện |
| **C** | `Mức trả` theo lời hứa tại vị trí. `lựa chọn sáng tạo` không dùng cho khoản trả đã hứa. Sửa được chuỗi cảnh khi `Hụt: lời hứa`. G4 hỏi thêm về bất ngờ. `Don't play` hai chiều, thay ví dụ. Hợp nhất §1c với G6. Cột "khác về loại hay cùng vòng". `State` ghi việc dùng tiếp thành quả. Phép thử tổng giới hạn. Thứ tự cắt thời lượng không cắt hình ảnh của khoản trả |
| **D** | Mỗi đại lượng một nguồn (luật hoặc bảng; có cả hai thì bảng phải suy ra từ luật). Bước 3 kiểm thiết kế tự nhất quán. Dòng thời gian và luật thế giới hợp nhất vào `Facts to preserve`. G8 rút gọn trỏ về Facts. Không thêm luật riêng cho một phim |
| **E-QC/Map/context** | Báo cáo QC mở bằng "Trải nghiệm người xem" (3–5 vấn đề); bảng chỉ ghi ngoại lệ; một bảng DNA; `gate.py` chỉ đọc trên bản nháp. Map: bỏ PURPOSE; dòng tác nhân ngắn; EXIT và POWER khi cần; Basis không vào file xuất; bỏ phụ lục xuất. Context: bỏ bind, chỉ mục, catalog trùng; chặn đọc `runs/` khác; runner tự sao lưu; bỏ `## DNA` khỏi tải mỗi lô viết |
| **F** | Visual qua `DNA-USE` → `bind`; `mechanics.md` "What the audience sees" phủ cả thành quả; G6 đối chiếu; adapter thêm một dòng ở mục C, duyệt bằng người kiểm độc lập |

Ngoài kế hoạch chính, gộp vào nhóm E khi làm: lỗi `quote_in_hunk` (khi `changed_new` rỗng thì dùng `changed_old`); E1 cảnh báo thời lượng bật quá muộn; E5 `readcheck` không chặn khi đọc thiếu Map.

### 5.2 Kiểm thử (không chạy phim mới)

**Dữ liệu cố định**
- r037 (thiết kế, draft-1), T3 (`runs/p4-t3…`, `runs/p5-t3…`), r035, r036.
- **Bộ lỗi đã biết**
  - r037: 7 lỗ logic từ đánh giá độc lập; nhiệt độ; tuổi Zoe; khẩn cấp Ep20; Preston; R10, R12; các điểm trả Ep18–21.
  - T3: Anoka, cống, −76/−41.
  - Map: 13 dòng `Don't play` phủ định cảm xúc.

| Thử | Đạt khi |
|---|---|
| T0 | Có bảng baseline r035–r037 theo phương pháp đo mới |
| T1 | Chạy lại bước 0 (IDEA r037 cộng 3 IDEA cũ, mỗi IDEA 2 lần): vai trò ổn định; đồng chi phối có khoản trả riêng; IDEA không có bất công thì không có BCQB |
| T2 | Chạy lại bước 3 trên thiết kế r037, 3 lần: lần nào cũng bắt được nhiệt độ và tuổi Zoe; nêu kênh B1; không có `phải sửa` đòi quota hay cường điệu |
| T3 | Chạy lại bước 7 trên r037 và T3, 3 lần mỗi cấu hình cũ/mới: tỉ lệ bắt bộ lỗi tăng; R10, R12 thành `phải sửa`; báo cáo ngắn hơn; không phát hiện giả mới |
| T4 | So một người kiểm (tải đã giảm) với hai người kiểm, có lỗi giữa hai phạm vi (Ep20, Preston): chỉ tách khi bắt nhiều hơn rõ **và** không mất lỗi giữa hai phạm vi |
| T5 | Viết lại Ep7, Ep18, Ep19, có và không có luật mới, mỗi bản 2 lần: không còn `Don't play` phủ định cảm xúc DNA; người đọc mù chọn bản mới; Map ngắn đi mà `Meaning` không giảm |
| T6 | Ep6–10, lô 5 tập so với cấu hình khác: chỉ đổi cỡ lô khi chi phí giảm mà chất lượng không giảm |
| T7 | Gói DNA: các kiểm của nhóm A sạch; prompt phim một DNA byte-compare không đổi ở chỗ không định đổi |
| Hồi quy (mọi đợt) | 191 test OK; `dna.py lint-shared`; byte-compare prompt; checkpoint trước mỗi đợt (`docs/checkpoint_<tên>_<ngày>/`, như lệ) |

### 5.3 Tiêu chí nghiệm thu

- Mỗi nhóm chỉ coi là xong khi phép thử của nó đạt **và** hồi quy sạch.
- Báo cáo tách hai phần: **PASS kỹ thuật** (test, cổng, lint) và **chất lượng** (bộ lỗi đã biết, đọc mù).
- Cổng mở không có nghĩa kịch bản hay.
- Nghiệm thu chất lượng thật chỉ ở GĐ 6 (IDEA mới, end-to-end), sau GĐ 4 và 5. **Merge vào `main` của `short-drama` chỉ sau GĐ 6 và khi Owner duyệt.**
- Chỉ số theo dõi:
  - Tỉ lệ bắt bộ lỗi.
  - Số khoản trả "chỉ ON SCREEN".
  - Số `Don't play` phủ định cảm xúc DNA.
  - Map (3 số).
  - Chi phí quy đổi và context đỉnh.
  - Số lần dừng hỏi Owner.
  - Đánh giá mù theo `docs/p4/eval_rubric.md`.

---

## 6. Nguyên tắc và giới hạn không được vi phạm

**Đến khi Owner duyệt**
- Chưa sửa code hay quy tắc.
- Chưa chạy phim mới.
- Chưa merge `main`.
- Chưa nâng cấp project GEPA IDEA LAB — DNA và Micro Drama - QC GEPA.
- **Không can thiệp pipeline tạo prompt video.**

**Thư mục và file**
- **Không sửa `genres/*/`**: DNA và chuẩn QC là bản chép nguyên byte. Vấn đề thuộc DNA thì báo riêng kèm căn cứ.
- **Không sửa `.gate/` bằng tay.**
- **Không commit.** Không sửa `short-drama\` hay `writer-pipeline-v0.1\` từ bản dev.

**Người kiểm và quyết định của Owner**
- Người kiểm độc lập (bước 3, 7; duyệt adapter; duyệt gói DNA) là **Agent mới, không fork**. Nó chỉ nhận danh sách file phải đọc, không nhận lời tự đánh giá; tự viết báo cáo; kiểm lại bằng SendMessage tới chính agent đó.
- Quyết định Owner về STOP-REQUEST hay mã còn mở chỉ ghi bằng `tools/gate.py decide … --quote "<nguyên văn>"`. Không suy ra đồng ý từ câu mơ hồ.

**Sản phẩm và báo cáo**
- Sản phẩm: chỉ kịch bản (tiếng Anh Mỹ); không shot list, storyboard, prompt ảnh hay video.
- Báo cáo cho Owner: tiếng Việt, một trang, đúng các mục CLAUDE.md quy định. Tách "đã xác minh" và "chưa xác minh".

**Kỹ thuật trên máy này**
- `python -B -I` khi stdout bị chuyển hướng sẽ chết vì cp1252. Runner phải chạy trong cửa sổ console riêng (`Start-Process`, không `-NoNewWindow`).
- Lệnh kiểm tra in ra console dùng `PYTHONIOENCODING=utf-8 python -B` (không `-I`).
- File lẫn LF và CRLF: `workflow/*.md`, `gate.py`, `test_tools.py`, `CLAUDE.md` là LF; `run.py` và `episodes` là CRLF. Sửa bằng Edit, hoặc đọc/ghi bằng bytes; không dùng `Path.write_text`.
- Chi phí trong log là giá API quy đổi, không phải tiền thực trả.

---

## 7. Bước chính xác để tiếp tục ở phiên mới

1. Đọc trang này, rồi `docs/AUDIT_BO_SUNG_VA_KE_HOACH_20261206.md` (đủ), rồi `CLAUDE.md`. Báo cáo đầu tiên chỉ đọc mục được dẫn tới. **Không audit lại.**
2. Kiểm trạng thái không đổi:

```powershell
$env:PYTHONIOENCODING='utf-8'; python -B -m unittest discover -s tests
```

   Kết quả phải là 191 test OK. Nếu `genres/`, `tools/` hoặc `workflow/` khác `docs/checkpoint_p5_20261205/` thì dừng và báo Owner. Có thể đối chiếu bằng `SHA256SUMS.txt` trong checkpoint.
3. **Hỏi Owner câu duyệt** ở §4 mục 1, kèm các mục 2–4 nếu Owner chưa trả lời. Không bắt đầu khi chưa có câu "duyệt" rõ ràng.
4. Khi Owner duyệt:
   - Tạo checkpoint `docs/checkpoint_pre_audit_impl_<ngày>/` (cùng cấu trúc với `checkpoint_p5_20261205`).
   - Làm **nhóm E-đo lường**: sửa cách cộng chi phí trong `tools/cost_report.py` (dòng 66) và `tools/run.py` (dòng 321, 758); thêm 3 số Map vào `perfmap.py report`; thêm test.
   - Chạy **T0** đo lại r035, r036, r037. Đích đối chiếu: r037 chi phí quy đổi phải ra **$66,05**.
5. Song song, nếu Owner duyệt nhóm A: bắt đầu chuẩn hóa gói DNA trong thư mục làm việc riêng (ví dụ `incoming_dna/chuan_hoa_<ngày>/`), **không** đụng `genres/` cho tới khi qua đủ các kiểm của bảng A và Owner duyệt.
6. Sau đó làm B + C + D một đợt, rồi E-QC/Map/context, rồi F. Mỗi đợt có checkpoint, phép thử, báo cáo một trang.
