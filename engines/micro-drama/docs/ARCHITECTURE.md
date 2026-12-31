# Kiến trúc: một workflow dùng chung + DNA riêng cho từng thể loại

## 1. Sơ đồ

```
                         IDEA (ngắn hoặc dài, từ master prompt bên ngoài)
                                         │
                         ┌───────────────▼────────────────┐
                         │ 0. NẠP                          │  tools/dna.py resolve <MÃ>
                         │  xác định GENRE (ghi rõ / suy ra)│──► genres/DNA INDEX.md
                         └───────┬───────────────┬─────────┘
                    có DNA đã duyệt│               │ chưa có DNA / mã lạ / pack hỏng
                                 │               └──► DỪNG + báo nguyên văn (không thay DNA khác)
                                 ▼
   ┌──────────────────── WORKFLOW DÙNG CHUNG (workflow/, trung lập thể loại) ────────────────────┐
   │                                                                                             │
   │ 1. THIẾT KẾ TRUYỆN ─► 2. CHIA TẬP + NGÂN SÁCH ─► 3. KIỂM THIẾT KẾ ─► 4. SỬA 1 VÒNG ─► [CỔNG] │
   │   lời hứa→động cơ       số tập = kết quả         (người kiểm mới)     + kiểm lại     thiết kế │
   │   nhân vật, lực cản     của ngân sách cụm         lớp 1 + lớp 2        (cùng người)          │
   │   cụm + chuỗi lượt                                                                          │
   │   phân bố thông tin                                                                         │
   │   cam kết IDEA                                                                              │
   │                                                                                             │
   │ 5. VIẾT THEO LÔ ≤5 (Scene Intent ngay trong cảnh) ─► đo thời lượng ─► 6. ĐÓNG BĂNG draft-1  │
   │   đọc lại tập trước từ file                                                                 │
   │                                                                                             │
   │ 7. QC KỊCH BẢN ─► 8. SỬA 1 VÒNG ĐÚNG TẦNG + KIỂM LẠI ─► [CỔNG kịch bản] ─► 9. XUẤT + BÁO CÁO   │
   │   (người kiểm mới; đọc nội dung trước, nhãn sau)                                            │
   └───────▲───────────────────▲──────────────────────────────▲───────────────────────────────────┘
           │ mỗi bước có mục   │ "Phần thể loại": đọc đúng     │ người kiểm đọc chuẩn lớp 2
           │                   │ mục ADAPTER cho bước đó        │ toàn văn (chỉ ở bước kiểm)
   ┌───────┴───────────────────┴──────────────────────────────┴──────────┐
   │ DNA CỦA PHIM (đăng ký ở genres/DNA INDEX.md), nạp theo vai trò       │
   │   manifest.json   (tùy chọn) bước nào nạp file nào, mã mục           │
   │   <DNA>.md        DNA đã duyệt, chép nguyên byte, nạp TOÀN VĂN       │
   │   <QC lớp 2>.md   chuẩn QC của thể loại (nếu có), chỉ người kiểm đọc │
   │   ADAPTER.md      (tùy chọn) bước dùng chung → mục DNA; lỗi lớp 2    │
   └──────────────────────────────────────────────────────────────────────┘

   QC HAI LỚP trong mỗi báo cáo kiểm:
     Lớp 1  workflow/qc/GENERAL_QC.md  (G1–G8, điều kiện chặn chung, không thang có trọng số)
     Lớp 2  chuẩn của DNA              (ví dụ BATCONG_QUABAO: QC V1.4 toàn văn)
     Chung  workflow/qc/STATUS_AND_GATES.md (trạng thái 09/11, bảng phát hiện, khối Gate)
     Cổng   tools/gate.py  (thứ tự, nguồn gốc, QC cũ, mục mở — không đo chất lượng)
```

**Với DNA V2 (đang dùng từ 18/12/2026, A9):** DNA nằm ở `genres/V2/<MÃ>/`, không có ADAPTER hay chuẩn QC lớp 2 riêng. Mỗi bước chỉ nhận phần nguyên văn mà manifest khai cho vai trò đó (`WORKFLOW.md` §1b). Sơ đồ trên và các dòng ADAPTER, lớp 2, "toàn văn" bên dưới mô tả phim V1.

## 2. Ranh giới trách nhiệm

| Phần | Chịu trách nhiệm | Không được chứa |
|---|---|---|
| `workflow/` + `CLAUDE.md` | Tổ chức sáng tác: thứ tự bước, cái gì quyết định ở bước nào, ai đọc gì, cổng, sửa đúng tầng, định dạng micro drama (tập 1–3 phút, mở/giữa/cuối tập, 30 giây đầu) | Thuật ngữ, cơ chế, thang điểm của bất kỳ thể loại nào (`dna.py lint-shared` chặn) |
| `genres/<MÃ>/` DNA | Cơ chế cảm xúc, kiểu nhân vật, xung đột, nhịp, cao trào, kết quả của thể loại | Quy trình (DNA V1.1 Phần I mục 1.6 tự tách DNA khỏi quy trình) |
| `genres/<MÃ>/ADAPTER.md` | Nối bước → mục DNA; câu hỏi thiết kế của thể loại; phân loại lỗi lớp 2 | Tóm tắt thay DNA; luật mới không có trong DNA (trừ quy tắc vận hành QC được ghi rõ nguồn) |
| `tools/` | Nạp + kiểm mã băm, cách ly, lint, cổng, đo thời lượng, chạy tự động | Phán xét nội dung |

## 3. Dòng dữ liệu (file là nguồn sự thật)

| Bước | Đọc | Ghi |
|---|---|---|
| 0 | IDEA, `genres/DNA INDEX.md`, adapter | `input.md`, `00-intake.md`, `run.json` (runner) |
| 1 | IDEA, `00-intake.md`, DNA, adapter | `01-story-design.md` (cụm, chuỗi lượt, thông tin, cách trả, cam kết, Facts, `## DNA`), `characters.md` |
| 2 | bước 1, DNA, adapter | `02-episode-plan.md` (ngân sách cụm, bảng tập) |
| 3 | IDEA → nội dung thiết kế → chuẩn → (sau cùng) nhãn tự khai | `qc/design-check.md` (người kiểm tự viết) → runner seal |
| 4 | báo cáo, thiết kế | thiết kế đã sửa, `FIX-LOG.md`; người kiểm: `qc/design-recheck-1.md` → seal |
| 5 | toàn bộ thiết kế, **mọi tập đã viết**, `runtime.md`, mục `kiểm ở bước sau`, DNA | `episodes/epNN.md` (kịch bản + Scene Intent); `runtime.md` (người viết đo trong lô, runner đo lại sau lô) |
| 6 | — | `draft-1/` (`episodes/`, `viewer/`: bản người xem, không có Scene Intent) |
| 7 | `draft-1/viewer/` (người xem lần đầu) → IDEA → chuẩn → đánh giá → (sau cùng) thiết kế và Scene Intent để thêm/nâng | `qc/script-qc.md` → seal |
| 8 | báo cáo (+ `## Keep`), tập, thiết kế | tập đã sửa, `FIX-LOG.md`; người kiểm: `qc/script-recheck-1.md` → seal |
| 9 | mọi thứ | `final script.md` (có Scene Intent), `export/`, `REPORT.md` |

## 4. Vì sao cấu trúc này (tóm tắt từ `docs/AUDIT.md`)

- **Cụm trước, tập sau** vì dàn ý theo tập 13 trường của S/ đã viết sẵn 56–64% thoại và khóa số tập trước khi có truyện.
- **Ngân sách thời lượng ở bước 2 và đo sau mỗi lô** vì số tập chốt sớm dàn mỏng đối đầu (idea014 ≈146 từ thoại/tập) và vì Pilot B vượt 2× khi chỉ đo một lần.
- **Kiểm thiết kế độc lập** vì lỗi thiết kế (O3/O4 Willow Creek) rẻ nhất khi sửa ở thiết kế; QC kịch bản chưa từng bắt được lỗi tầng thiết kế (0/>70).
- **Người kiểm đọc nội dung trước nhãn**, phải nêu 3 khoảnh khắc yếu nhất, đối chiếu nhãn chỉ để thêm/nâng — vì nhãn tự khai bị dùng để chứng minh chức năng chưa có, và vì đối chiếu planning là nguồn duy nhất bắt 005-K1.
- **Runner niêm phong ngay sau lượt người kiểm** (chế độ tự động): nguồn gốc báo cáo được bảo đảm bằng cấu trúc, không cần dựng lại từ log như `pipeline_gate.py`.
- **DNA nạp toàn văn, có mã băm** để không thể chạy trên bản DNA bị sửa hay bị tóm tắt nhẹ đi.
