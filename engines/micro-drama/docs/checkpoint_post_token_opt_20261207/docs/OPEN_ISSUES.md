# Vấn đề chưa giải quyết và quyết định chờ chủ dự án

Rà soát lại ngày 06/12/2026, sau triển khai A–F và giai đoạn 3 (`docs/BAO_CAO_TRIEN_KHAI_A_F_20261206.md`, `docs/BAO_CAO_GIAI_DOAN_3_TOI_UU_20261206.md`).

Mỗi mục cũ được xếp vào một trong năm loại:
- **Đã giải quyết**
- **Không còn phù hợp**
- **Còn lỗi thực sự**
- **Đã triển khai, chưa kiểm chứng**
- **Giới hạn chấp nhận được**

Mục lịch sử đã đóng không còn là việc đang mở. Bản cũ của file này nằm trong `docs/checkpoint_pre_audit_impl_20261206/docs/`.

**Mục tiêu pipeline (Owner, 06/12/2026):** tạo một bộ phim hấp dẫn, dễ hiểu, giàu cảm xúc, với chất lượng kỹ thuật tốt nhất có thể trong giới hạn công nghệ và chi phí sản xuất; không phải một bộ phim không có lỗi kỹ thuật. Không bỏ qua lỗi continuity, nhưng không đánh đổi diễn xuất và khả năng kể chuyện để theo đuổi sự đồng bộ tuyệt đối. Định hướng này dùng khi kiểm nghiệm O1–O11 (giai đoạn 6) và khi cân nhắc mọi quy tắc QC về sau; chưa đổi quy tắc nào trong đợt này.

## 1. Còn mở

Owner duyệt kết thúc giai đoạn 3 (06/12/2026): giữ nguyên O1–O11, kiểm nghiệm ở giai đoạn 6. Trạng thái: hoàn thành triển khai kỹ thuật, chưa nghiệm thu chất lượng kịch bản thực tế.

| # | Loại | Vấn đề | Căn cứ / việc tiếp theo |
|---|---|---|---|
| O1 | Đã triển khai, chưa kiểm chứng | Bản đồ lời hứa theo vai trò, chống tiết chế, Visual qua `DNA-USE`/`bind`, Map rút gọn: chưa có kịch bản nào viết theo luật mới | Phim kế tiếp theo lộ trình là phép thử thật. Không chạy phim chỉ để thử |
| O2 | Đã triển khai, chưa kiểm chứng | Người khác hoặc thủ tục làm thay ở bản lề (C.1, C.1b cũ) | Luật ở `GENERAL_QC.md` §1b, phép 1. Từ 06/12: bản lề được IDEA hay DNA hứa thì `một phần` và `hụt` đều là `phải sửa`. T3 không có ca hỏng trực tiếp (phép 1 `đạt` toàn bảng), nên hiệu lực chưa đo (`docs/BAO_CAO_GIAI_DOAN_3_TOI_UU_20261206.md` §2) |
| O3 | Đã triển khai, chưa kiểm chứng | Người kiểm dùng `lựa chọn sáng tạo` để cho qua lỗi (C.1c cũ) | Một nguồn quy định: `STATUS_AND_GATES.md` §1. Gate từ chối dòng `lựa chọn sáng tạo` có ghi `Hụt:`. Chạy lại trên r035–r037: không có báo cáo cũ nào vi phạm. T3: nhà kính không trở ngại vẫn `lựa chọn sáng tạo`, có lý do; lớp 2 thêm ô tác dụng DNA (T3b, `docs/BAO_CAO_GIAI_DOAN_3_TOI_UU_20261206.md` §2) |
| O4 | Đã triển khai, chưa kiểm chứng | Logic chéo trong thiết kế (bảng lệch luật, tuổi suy ra từ mốc quá khứ, luật áp lên người ngoài trang) | Dòng `Tự nhất quán:` và "điều suy ra" (`GENERAL_QC.md` §2, G8; thẻ 01 mục 9). T2b, T2c bắt nhiệt độ; T2c bắt thêm Rosa ngủ ngoài trời trái luật phơi nhiễm, không báo lỗi giả (`docs/BAO_CAO_GIAI_DOAN_3_TOI_UU_20261206.md` §2). Phần tuổi suy ra xem O11 |
| O5 | Đã triển khai, chưa kiểm chứng | Người viết chỉ đọc phần liên quan của `## DNA` mỗi lô (thẻ 05) | Chỉ dẫn mềm; đo trong log của phim kế tiếp |
| O6 | Giới hạn chấp nhận được | QC vẫn là cùng một mô hình tự chấm (C.2 cũ) | Owner không thêm vòng QC mặc định. Giảm thiểu bằng: thứ tự đọc, người kiểm mới, gate máy, `Trải nghiệm người xem` |
| O7 | Giới hạn chấp nhận được | Thời lượng là ước tính 90/200 từ mỗi phút (B.6 cũ); hiệu quả Map trên video (C.6 cũ) | Chỉ đo được ở khâu video |
| O8 | Giới hạn chấp nhận được | Chế độ tương tác yếu hơn runner về nguồn gốc báo cáo và kiểm nạp file (B.1, B.7 cũ) | Runner là đường sản xuất; chế độ tương tác dùng cho thử nghiệm |
| O9 | Giới hạn chấp nhận được | `lint-shared` chỉ bắt thuật ngữ có trong danh sách (B.4 cũ) | Người kiểm độc lập khi đổi file dùng chung |
| O10 | Giới hạn chấp nhận được | n nhỏ, người đọc cùng model, chưa có người xem thật (C.5 cũ) | Dữ liệu người xem chỉ có sau khi phát hành |
| O11 | Còn lỗi thực sự (khâu phát hiện) | Tuổi suy ra từ mốc quá khứ (tuổi Zoe) lọt 3/3 lần kiểm thiết kế; Preston ngoài trời lọt trong khi Rosa cùng loại bị bắt | Luật đã viết đúng lớp (§2 "điều suy ra", thẻ 01 Facts). Không thêm luật riêng cho từng ca; đo lại ở phim kế tiếp, nơi thẻ 01 bắt người thiết kế tự ghi tuổi suy ra |
| O12 | Đã triển khai, chưa kiểm chứng | Tối ưu hiệu suất P1–P10 (07/12/2026, Owner nghiệm thu sơ bộ; P4 bỏ, P6 thay bằng fork phiên nền): mức tiết kiệm token, quota, thời gian thật; ảnh hưởng của ngân sách thời lượng (sàn–trần) lên cảm xúc, diễn xuất, Visual Storytelling và payoff | Đo trên phim kế tiếp từ IDEA của Owner: `tools/cost_report.py <slug> --outer <bản ghi phiên>` (so dòng lượt hoàn tất với r038 $75,71), `runtime.md`, báo cáo QC bước 7. `docs/BAO_CAO_TRIEN_KHAI_TOI_UU_TOKEN_20261207.md` |

## 2. Quyết định của Owner, 06/12/2026 (đã ghi, không còn mở)

| # | Quyết định |
|---|---|
| D1 | Duyệt Adapter BCQB, với điều kiện bảo toàn nguyên lý, thẩm quyền và cường độ DNA |
| D2 | QC V1.4 là chuẩn lớp 2 riêng của BCQB, không áp cho toàn thể loại (đã đúng như vậy: GENERAL_QC §0 "Nhiều DNA", §4) |
| D3, D9 | Giữ trạng thái đã đóng |
| D4 | Dừng idea005, không sửa tiếp |
| D5 | Chưa chuyển production, chưa merge main |
| D6 | Chưa đổi model trong đợt này |
| D7 | Hướng 2 (ai biết gì ở thoại bản lề) đã giải quyết: quy tắc `nguồn: EpN` và "Nguồn của thế đổi" (§0, §1b) bắt nguyên nhân chỉ có trong thiết kế (T2 bắt "Look at Ortiz's feet"). Hướng 5 (hai lượt QC) không còn phù hợp: Owner không thêm vòng mặc định. Hướng 6 đã giải quyết: thẻ 03 xếp nhân vật trung tâm bị động ở bước ngoặt vào lỗi thiết kế, cùng phép 1 của §1b |
| D8 | Đã giải quyết: adapter C/D/E đã dùng qua các lượt chạy p4, p5, r035–r037; F.4 và DNA-02.2 được giải quyết ở DNA V1.2 (D9) |
| D10 | Đã làm (06/12): lịch sử phiên bản (DN, HT, XK, TS), STTT Phần VI trỏ BCQB V1.3, các câu phạm vi toàn ngành của BCQB đổi sang phạm vi thể loại và vai trò. Không đổi nguyên lý, số dòng hay mã mục. Nhật ký: `incoming_dna/chuan_hoa_20261206/EDITS_D10.txt`. Evidence lưu riêng ở `incoming_dna/evidence/` khi có, không nạp |

## 3. Mục cũ đã đóng

- **Đã giải quyết:**
  - B.2: cổng thiết kế "cũ" sau vòng sửa kịch bản. Bảng `## Thay đổi sau niêm phong` và mã thoát 2 (r023) xử lý.
  - B.3: bước sửa không chạy công cụ đo thời lượng. Runner chạy; thẻ 08 nói rõ từ 06/12.
  - C.4: chưa kiểm thể loại thứ hai. Đã có 6 DNA, các lượt p4/p5 và r037 đa DNA.
  - C.6: Performance Map chạy headless và tỉ lệ độ dài. Đã chạy r035–r037; đo T0 bằng một bộ đếm.
  - C.3: thiết kế dài. Một đại lượng phát biểu một lần, Facts gộp dòng thời gian. Độ dài thật sẽ đo ở phim kế tiếp.
- **Không còn phù hợp:**
  - B.5: dấu vết định dạng trong đọc mù (thuộc bộ thử mù cũ).
  - D7 hướng 5.
