# Báo cáo đêm A8–A9, 18/12/2026

**Kết quả: xong cả ba phần, ba commit riêng, không blocker.** Sáu DNA V2 đã bật trên nhánh phát triển `refactor/story-dna-v2`. Không push, không gọi AI ngoài hay pipeline viết phim, không chạy Seedance, không tạo ảnh hay video.

## 1. Ba commit

| # | Hash đầy đủ | Nội dung |
|---|---|---|
| 1 | `cc1029a311eadd7775918f8f09810aa47d1b1251` | Chốt hồ sơ A8 |
| 2 | `517d765f46be7fdad323b224a9d7c06244d1a731` | Nguyên tắc YPP về người chưa thành niên, hai test |
| 3 | `81b94d24a1acb1d5ae6798971548e693f04d52fc` | A9: bật sáu DNA V2 |

Commit nền trước đêm nay: `515f06d1ce68981773c85d7a8c47f526a4ce39b1`.

## 2. File đã đổi

**Commit 1 (2 file mới).** `docs/A8_SIX_MINUTES_REPORT_2026-12-17.md`, `docs/A8_R3_DIFF_2026-12-17.diff`. Kế hoạch tám clip đã hủy nên không nằm trong commit; file vẫn còn trên máy.

**Commit 2 (2 file).**
- `workflow/stages/03-design-check.md`: câu 3 của Cổng 3 thêm "Ngoại lệ: đặt người chưa thành niên vào nguy hiểm tính mạng làm nguồn kích thích cảm xúc là FAIL, kể cả khi có vai trò nhân quả." Dòng cuối ghi "trẻ em (trừ ngoại lệ ở câu 3)".
- `tests/test_dna_v2.py`: một test phải bắt, một test hợp lệ.

**Commit 3 (29 file).**

| Nhóm | Thay đổi |
|---|---|
| `genres_next/` → `genres/V2/` | Chuyển chỗ 18 file. 12 file DNA giữ nguyên từng byte |
| 6 `manifest.json` | `approved: true`, trạng thái `APPROVED`, ghi chú duyệt, và từ khóa lint chép từ manifest V1. Mã băm DNA không đổi vì nội dung không đổi |
| `genres/DNA INDEX.md` | Sáu dòng trỏ tới V2.0, cập nhật phần hướng dẫn |
| `tools/dna.py` | Sửa một lỗi do việc bật V2 gây ra (mục 3), cập nhật phần mô tả |
| `tools/run.py` | Một dòng: lệnh cấm model đọc thẳng DNA V2 đi theo thư mục mới |
| Test | `test_dna_v2.py`, `test_tools.py`, fixture `DNA_INDEX_V1.md` |
| Tài liệu | `CLAUDE.md`, `AGENTS.md`, `README.md`, `docs/ADD_NEW_DNA.md`, `docs/ARCHITECTURE.md` |

Báo cáo này chưa commit, để giữ đúng ba commit.

## 3. Kiểm tra đã chạy

| Kiểm | Kết quả |
|---|---|
| Test trước khi sửa | 254/254 đạt |
| Test sau commit 2 | 256/256 đạt. Hai test mới đều hỏng khi thẻ chưa sửa |
| Test trước commit 3 | 257/257 đạt |
| Test trên bản sao sạch của commit 3 | 257 chạy, đạt, 1 bỏ qua vì cần dữ liệu phim r020 không có trong git |
| `lint-shared` | Đạt, 14 file, 6 DNA |
| `resolve` cho sáu DNA | Đạt: mã băm, dòng từng mục, giới hạn |
| Regression phim V1 | **52 lượt chạy, 1.130 kết quả, 0 khác** so với mã ở `515f06d` |
| Cổng của mọi lượt chạy | 0 khác |
| V2 so với thư viện đã chạy A8 | Phần trích của sáu DNA ở cả bảy bước giống hệt |
| Kịch bản A8 `r3-script2` dưới thư viện mới | Hai cổng vẫn OPEN |

**Khác biệt đúng như mong đợi:** hai pilot V2 (`a6-flood`, `a6-summer`) trước đây báo thiếu DNA, nay đọc được. Ba thư mục thử chưa ghi DNA nay nhận V2.

**Lỗi gặp và đã sửa:** lần regression đầu cho thấy phim dùng V1 đời cũ, gồm r037, mất mã mục vì công cụ lấy nhầm manifest V2. Lỗi do việc bật V2 gây ra. Đã sửa trong `tools/dna.py`, thêm một test, chạy lại thì không còn khác biệt. Bản sửa đầu làm hỏng một test cũ về việc mất manifest V1; đã sửa lại trước khi commit.

## 4. Trạng thái hai repo

| | Writer | Seedance |
|---|---|---|
| Đường dẫn | `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV` | `D:\Seedance25-Pipeline` |
| Nhánh | `refactor/story-dna-v2` | `cut-rhythm-fix` |
| HEAD | `81b94d24a1acb1d5ae6798971548e693f04d52fc` | `eae683acd2dfe47c126430c94d45d3a4298f3205` |
| File đang theo dõi bị sửa dở | Không | Không |
| Đêm nay | Ba commit | Không đổi gì |

File untracked có sẵn ở cả hai repo không bị đụng tới. Tám danh sách mã băm của lab A8 đều khớp. Repo Writer không khai báo remote nào.

## 5. V2 đã bật ở đâu

- **Đã bật:** chỉ trong `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`, nhánh `refactor/story-dna-v2`. Phim mới tạo ở đây nhận V2.
- **Vẫn là V1:** tag `checkpoint-post-p4-20261215` (`4fd85b66d6840ed6d33ef63470f408bbf0735865`) và thư mục `D:\MICRO_DRAMA_PROD_V1_20261215`.
- **Seedance không bị ảnh hưởng:** từ A7, mã của nó không còn đọc thư viện DNA.

## 6. Cách rollback về V1

**Cách 1, chỉ tắt V2, giữ báo cáo A8 và nguyên tắc YPP:**

```powershell
git -C D:\MICRO_DRAMA_WORKFLOW_DNA_DEV revert --no-edit 81b94d24a1acb1d5ae6798971548e693f04d52fc
```

Đã thử trong bản sao: cây file trở lại đúng như commit 2, DNA INDEX về V1.x, 256 test đạt. Cách này đóng V2, nhưng nhánh này vẫn **không viết phim V1 mới** được, vì các bước 0–4 chỉ nhận V2 từ A5.

**Cách 2, để viết phim V1:** dùng `D:\MICRO_DRAMA_PROD_V1_20261215`, hoặc lấy bản sạch từ tag:

```powershell
git clone -c core.autocrlf=false --branch checkpoint-post-p4-20261215 D:\MICRO_DRAMA_WORKFLOW_DNA_DEV D:\MICRO_DRAMA_V1_ROLLBACK
```

Đã thử trên thư mục tạm: sáu DNA V1 nạp được và bước thiết kế mở. Phải có `core.autocrlf=false`, vì Git trên máy này mặc định đổi ký tự xuống dòng, làm sai mã băm DNA.

## 7. Chưa kiểm và cần Owner quyết

1. **Nguyên tắc YPP chưa được thử với người kiểm AI.** Hai test chỉ chứng minh thẻ có đúng câu và cổng không nhận PASS khi còn lỗi mở. Muốn biết người kiểm có áp dụng không thì cần một lượt chấm lại thiết kế cũ, khi Mateo còn 7 tuổi, khoảng $1–2. Đêm nay không được gọi AI nên chưa làm.
2. **Trẻ em gặp nguy do Writer tự thêm khi viết tập vẫn có thể lọt,** vì Script QC không chấm lại ba cổng. Owner cần để ý khi đọc bản cuối.
3. **Phim production tiếp theo có chạy V2 không?** Tài liệu hiện ghi: chỉ khi Owner nói rõ. Tôi vẫn đề nghị Owner đọc cả Blueprint lẫn bản cuối, vì Design QC chưa đủ tin cậy.
4. **Lệnh cấm đọc thẳng `genres/V2/` chưa chạy trong một lượt viết thật.** Test chỉ xác nhận lệnh có mặt. Phim V2 đầu tiên sẽ kiểm điều này.
5. **Push và merge:** chưa làm, chờ lệnh.
6. **Hai file kế hoạch A8** (`A8_PLAN_DRAFT`, `A8_SEEDANCE_8CLIP_PLAN`) còn untracked trong `docs/`. Giữ hay xóa là quyết định của Owner.
