# HANDOFF SUMMARY — GEPA Studio, pipeline viết kịch bản micro drama — trạng thái 07/12/2026

Tài liệu tiếp quản cho phiên mới. Chỉ ghi trạng thái hiện hành. Lịch sử, kế hoạch cũ và các câu hỏi duyệt đã xong nằm ở `docs/history/HANDOFF_SUMMARY_20261206.md`; không dùng làm chỉ dẫn.

## 1. Trạng thái

| Hạng mục | Trạng thái |
|---|---|
| GEPA IDEA LAB — DNA | **Hoàn thành** |
| Micro Drama – QC GEPA | **Chờ kịch bản thực tế** để review và nghiệm thu |
| Pipeline viết kịch bản (bản dev) | **Đã tối ưu (P1–P10) và commit** trên nhánh `dev/pipeline-v2`; Owner nghiệm thu kỹ thuật 07/12/2026 |
| Test | **230/230 đạt** (`python -B -I -X utf8 -m unittest discover -s tests`), `python -B -I tools/dna.py lint-shared` OK |
| Merge / production | **Chưa merge `main`, chưa chuyển production** |
| Vấn đề mở | O1–O12 giữ nguyên trạng thái trong `docs/OPEN_ISSUES.md` |

**Bước tiếp theo duy nhất:** kiểm nghiệm End-to-End bằng **IDEA mới do Owner cung cấp**, đồng thời đánh giá O1–O12. Chưa có IDEA thì không làm gì thêm: không audit, không sửa pipeline, không chạy lại phim cũ, không sửa DNA, không tự chạy phim mới.

**Mục tiêu pipeline (Owner, 06/12/2026):** phim hấp dẫn, dễ hiểu, giàu cảm xúc, với chất lượng kỹ thuật tốt nhất có thể trong giới hạn công nghệ và chi phí. Không bỏ qua lỗi continuity, nhưng không đánh đổi diễn xuất và khả năng kể chuyện để theo đuổi đồng bộ tuyệt đối.

## 2. Repo và mốc

- **Bản dev:** `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV`, repo Git, nhánh `dev/pipeline-v2`.
  - `9e5970d`: tối ưu P1–P10.
  - `54b0c00`: đóng giai đoạn 3.
  - Commit mới nhất: xem `git log -1`.
- **Pipeline đang dùng:** `D:\Clone 0xslineshort-drama\short-drama` và `writer-pipeline-v0.1\`. Không sửa từ bản dev (CLAUDE.md).
- **Checkpoint gần nhất:** `docs/checkpoint_post_token_opt_20261207/` (có `SHA256SUMS.txt`). Bản trước tối ưu: `docs/checkpoint_pre_token_opt_20261207/`.
- **DNA đang dùng (đóng băng, chép nguyên byte trong `genres/`):** BATCONG_QUABAO V1.3, DI_NANG V1.2, HE_THONG V1.2, SINH_TON_TAN_THE V1.2, XUYEN_KHONG V1.2, TRUNG_SINH V1.4. Danh mục: `genres/registry.json`, `tools/dna.py catalog`.
- **Phim kiểm nghiệm gần nhất:** r038-stolen-talents (4 DNA, hai cổng OPEN, QC 82). Báo cáo: `docs/BAO_CAO_KIEM_NGHIEM_R038_20261207.md`. Chạy trước tối ưu; chi phí lượt hoàn tất $75,71 là mốc so sánh.

## 3. Khi Owner gửi IDEA: kiểm nghiệm End-to-End

1. Đọc `CLAUDE.md`, rồi `workflow/WORKFLOW.md`. Không cần đọc lại tài liệu audit.
2. Kiểm tài khoản CLI của runner (`~/.local/bin/claude.exe`, có thể khác tài khoản desktop) và hạn mức còn lại trước khi chạy.
3. Chạy trong **cửa sổ PowerShell riêng**. Chuyển hướng stdout sẽ làm runner chết vì cp1252.

   ```powershell
   python -B -I tools/run.py <slug> --idea <file>
   ```

   - Hết hạn mức 5 giờ: runner tự chờ rồi chạy tiếp, không gọi lại lượt đã xong.
   - Hạn mức 7 ngày: runner dừng; chạy lại đúng lệnh khi có hạn mức.
4. Nếu một phiên AI phải đợi, chạy nền `python -B -I tools/run.py <slug> --wait`.
   - Lệnh này im lặng, thoát đúng một lần khi `stopped`, `complete` hoặc khi runner mất.
   - Không đọc log định kỳ, không dùng Monitor.
   - Trạng thái: `D:\MICRO_DRAMA_DNA_TEST_LOGS\<slug>\status.json`.
5. **Báo cáo Owner** theo mục "Báo cáo cho chủ dự án" của CLAUDE.md. Thêm hai phần:
   - **Chi phí:** `python -B -I tools/cost_report.py <slug> --outer <bản ghi phiên điều phối>`. So sánh dòng **lượt hoàn tất** với r038; tách riêng lượt gián đoạn và phiên điều phối.
   - **Đánh giá O1–O12:** mỗi mục ghi đã chứng minh / chưa chứng minh / còn lỗi, kèm bằng chứng từ phim. O12 = mức tiết kiệm thật, cùng ảnh hưởng của ngân sách thời lượng sàn–trần lên cảm xúc, diễn xuất, Visual Storytelling và payoff.
6. Kịch bản xong thì chuyển cho Micro Drama – QC GEPA review và nghiệm thu. Merge `main` hoặc production chỉ khi Owner duyệt.

## 4. Nguyên tắc còn hiệu lực

- **Không sửa:**
  - `genres/*/` (DNA, DNA INDEX, chuẩn QC). Vấn đề thuộc DNA thì báo riêng kèm căn cứ.
  - `.gate/` bằng tay.
  - Pipeline tạo prompt video.
- **DNA và pipeline viết kịch bản là hai hệ thống độc lập.**
- **Commit chỉ khi Owner yêu cầu. Không merge `main` khi chưa có Owner duyệt.**
- **Người kiểm độc lập (bước 3, 7):**
  - Là Agent mới, không fork; chỉ nhận danh sách file phải đọc.
  - Kiểm lại bằng SendMessage tới chính agent đó.
- **Quyết định của Owner:** chỉ ghi bằng `tools/gate.py decide … --quote "<nguyên văn>"`. Không suy ra đồng ý từ câu mơ hồ.
- **Không đánh đổi** chất lượng nội dung, cảm xúc, diễn xuất, Visual Storytelling, logic hay continuity để tiết kiệm token. Không giảm model hay mức suy luận.
- **Sản phẩm:** chỉ kịch bản (tiếng Anh Mỹ). Báo cáo bằng tiếng Việt, một trang; tách "đã xác minh" và "chưa xác minh". Cổng mở không có nghĩa kịch bản hay.
- **Kỹ thuật:**
  - `tools/run.py` dùng CRLF; các file code và quy tắc khác dùng LF. Sửa bằng Edit hoặc ghi bytes.
  - Chi phí trong log là giá API quy đổi, không phải tiền thực trả.

## 5. Tài liệu tham chiếu

- Vấn đề mở O1–O12: `docs/OPEN_ISSUES.md`
- Tối ưu P1–P10:
  - Báo cáo triển khai: `docs/BAO_CAO_TRIEN_KHAI_TOI_UU_TOKEN_20261207.md` (§9: kiểm tra cuối).
  - Audit: `docs/AUDIT_TOKEN_HIEU_SUAT_20261207.md`.
  - Bằng chứng: `docs/audit_token_20261207/`, log probe ở `D:\MICRO_DRAMA_DNA_TEST_LOGS\t5-token-probe\`.
- Giai đoạn trước: `docs/BAO_CAO_TRIEN_KHAI_A_F_20261206.md`, `docs/BAO_CAO_GIAI_DOAN_3_TOI_UU_20261206.md`
- Quy tắc vận hành:
  - `CLAUDE.md`, `workflow/WORKFLOW.md`, `workflow/stages/*`
  - `workflow/qc/GENERAL_QC.md`, `workflow/qc/STATUS_AND_GATES.md`
  - `workflow/PERFORMANCE_MAP.md`
- Lịch sử: `docs/history/`
