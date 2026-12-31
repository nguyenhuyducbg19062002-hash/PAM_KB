# Chuẩn hóa gói 6 DNA (nhóm A) — 06/12/2026

Căn cứ: Owner duyệt triển khai A–F ngày 06/12/2026. Nội dung chuẩn là 6 DNA mới (`incoming_dna/DNA moi/`); bản đồng bộ trong `genres/` là căn cứ kỹ thuật (mã mục, chỉ mục, adapter).

## Cách làm

- Ghép ba chiều (`git merge-file`) cho DI_NANG, HE_THONG, SINH_TON_TAN_THE, TRUNG_SINH, XUYEN_KHONG:
  - gốc chung: `_goc_truoc_dong_bo_20261205/`;
  - bên 1: bản đồng bộ trong `genres/`;
  - bên 2: bản mới của Owner.
  
  Như vậy mọi thay đổi của Owner đều vào bản tích hợp, các thay đổi hình thức của phép đồng bộ 05/12 (C1–C3, R1–R8, mục I.4 của TS, bảng ranh giới) cũng được giữ, và không khôi phục nội dung cũ nào.
- BATCONG_QUABAO: lấy nguyên bản V1.3 của Owner, chỉ đổi đúng câu phạm vi đã được duyệt.
- Kết quả trung gian:
  - `merge/` (có dấu xung đột);
  - `out/` (bản cuối);
  - `EDITS.txt` (mọi thao tác ngoài phép ghép).

## Thao tác ngoài phép ghép (nguyên văn trong `EDITS.txt`)

- **5 chỗ xung đột**, đều ở tiêu đề hoặc dòng trạng thái:
  - HE_THONG: giữ dòng Đồng bộ của bản đồng bộ cùng hai đoạn phạm vi của Owner.
  - TRUNG_SINH: giữ tiêu đề `##` và dòng Trạng thái/Đồng bộ, lấy câu V1.4 của Owner.
  - SINH_TON_TAN_THE: lấy tiêu đề phụ của Owner.
- **SINH_TON_TAN_THE, giữ mã mục.** Bản mới đặt Visual ở Phần V và đánh số lại V→VI … X→XI. Bản tích hợp chuyển Visual xuống cuối thành Phần XI và giữ số V–X, vì:
  - Có sửa 4 câu dẫn chiếu "Phần …" cho khớp.
  - Trong Phần IX, mục "Mức độ hỗ trợ" giữ số 2 (mã IX.2); bảng nguồn hình ảnh mới thành mục 3.
  - Nếu đánh số lại, mã `VI`, `VII.x` trong manifest, adapter và `DNA-USE` của các lượt chạy cũ sẽ trỏ sang phần khác mà không báo lỗi.
  - Hai dẫn chiếu "(SINH_TON_TAN_THE_DNA, Phần VI)" ở I.4 của Trùng sinh cũng vẫn đúng.
- **BATCONG_QUABAO dòng 37.** Câu cũ: "Mọi kịch bản Micro Drama đều phải vận hành dựa trên các đòn bẩy này". Câu mới: "Mọi kịch bản Micro Drama thuộc thể loại Bất công – Quả báo đều phải vận hành dựa trên các đòn bẩy này, ở mức tương ứng với vai trò của DNA này trong phim".
- **Phiên bản.** Tên file và số phiên bản giữ như Owner đặt: BCQB V1.3; DN, HT, STTT, XK V1.2; TS V1.4.
  - Các bản trước được giữ trong `docs/checkpoint_pre_audit_impl_20261206/genres/`.
  - BCQB V1.1 và V1.2 vẫn nằm trong pack làm bản lưu.

## Mã mục mới (sinh bằng `tools/dna.py index`; BCQB bổ sung tay theo lệ chỉ mục của pack)

| DNA | Mã Visual |
|---|---|
| BATCONG_QUABAO | `III`, `III-1` … `III-6` (sau dòng END) |
| DI_NANG | `X`, `X.1` … `X.4` |
| HE_THONG | `X`, `X.1` … `X.5` |
| SINH_TON_TAN_THE | `XI`, `XI.1` … `XI.5`; thêm `IX.3` (nguồn hình ảnh) |
| TRUNG_SINH | `IX`, `IX.1` … `IX.7` |
| XUYEN_KHONG | `X`, `V1` … `V6` |

Không mã cũ nào mất, đổi tiêu đề hay đổi thứ tự. Mã duy nhất có dòng tiêu đề đổi chữ là STTT `HEAD`, do Owner đổi tiêu đề phụ.

## Kiểm trước tích hợp

| Kiểm | Kết quả |
|---|---|
| (1) So với bản nền chỉ có phần thêm và các thao tác đã khai | Đạt (diff dòng; người kiểm độc lập xác nhận) |
| (2) Chỉ mục sinh lại, 0 lỗi | Đạt |
| (3) `dna.py resolve` cả 6 | mã 0 |
| (4) Mã trong `bind_always`, `identity`, `tier_summary`, `mechanics_sections` và adapter | còn đủ, cùng tiêu đề |
| (5) `lint-use` trên r037, p4-*, p5-* | kết quả giống hệt trước khi tích hợp (các run p4 vốn đã báo thiếu từ trước) |
| (6) Toàn bộ test | 194 OK (sau khi cập nhật 4 test ghim BCQB V1.2 sang V1.3) |
| T7: so byte nội dung các đoạn runner dán (`bind`) trên 6 lượt chạy cũ | giống hệt; chỉ số dòng trong tiêu đề trích và tên file BCQB đổi |
| `lint-shared` | OK |
| Người kiểm độc lập (Agent mới) | **Đạt**, không có mục phải sửa: `KIEM_DOC_LAP.md` |

## Còn mở — cần Owner quyết (không chặn tích hợp)

- **F1.** Các dòng trạng thái của Owner ghi "giữ nguyên nền tảng V1.1/V1.3". Ngay cạnh đó, dòng Đồng bộ ghi các thay đổi hình thức ngày 05/12 cũng nằm trong các phần ấy. TS còn dòng "Trạng thái: V1.3" trong file V1.4. Đây là chỗ lệch trong lịch sử phiên bản, không phải trong nguyên lý; pipeline không tự sửa câu của Owner.
- **F2.** Danh sách phiên bản thẩm quyền ở STTT Phần VI vẫn ghi `BATCONG_QUABAO_DNA_V1.2`. Lỗi này có từ trước. Sửa nó là sửa nội dung DNA, cần Owner duyệt.
- Câu cùng hàng Tầng 1 của BCQB ("Nếu thiếu, tác phẩm sẽ mất hoàn toàn chất Micro Drama") vẫn mang phạm vi toàn ngành. Owner chỉ duyệt đổi một câu nên câu này giữ nguyên.
- Các file `*_VISUAL_EVIDENCE_V1.0.md` chưa có. Khi có, lưu ở `incoming_dna/evidence/`; pipeline không nạp.
