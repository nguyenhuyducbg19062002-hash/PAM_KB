# Triển khai S1–S4: tính dễ hiểu khi xem lần đầu (07/12/2026)

Báo cáo trước đó: `docs/AUDIT_FIRST_VIEW_CLARITY_20261207.md`.
Bằng chứng nằm ở `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\docs\evidence_first_view_20261207\`. Mở bằng:

```
explorer "D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\docs\evidence_first_view_20261207"
```

Phim dùng để thử là `D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\r038-stolen-talents` (không bị sửa). Mọi bản viết thử nằm trong scratchpad và đã được chép vào thư mục bằng chứng.

Thể loại và DNA giữ nguyên như r038: BATCONG_QUABAO (chính), HE_THONG (đồng chi phối), DI_NANG và TRUNG_SINH (hỗ trợ). Lần này không sửa DNA, không thêm công đoạn, chưa commit.

## 1. Đã sửa gì

Tổng cộng thêm 895 từ (thực tăng) vào thẻ bước và chuẩn QC, cộng 27 dòng code. Không thêm file mới vào pipeline.

| File | Thay đổi |
|---|---|
| `workflow/stages/01-design.md` mục 6 | Bỏ câu "bối cảnh phương Tây tránh giọng nội tâm". Với điều chỉ nhân vật biết, ghi kênh truyền tới người xem và tập. Bí ẩn có chủ đích thì ghi tập trả. Không bắt giải thích hết tiền đề. Kênh chọn theo hiệu quả, không theo bối cảnh hay thể loại. |
| `workflow/stages/05-write.md` | Thoại và giọng nội tâm được dùng để đưa người xem điều họ cần; chỉ cắt câu lặp mà không thêm gì. Phép "tắt tiếng" chỉ áp cho cảnh đối đầu. Định nghĩa "người xem lần đầu" cho cả phim. Quy ước mới: `**NAME** (INNER V.O.)`, `AUDIENCE CAPTION:` (chữ kể chuyện như thời gian, nơi chốn) và `ON SCREEN:` (chữ thuộc thế giới phim). `FLASH —` là nhãn chỉ người đọc thấy. Không cắt kênh duy nhất đang mang điều người xem cần. |
| `workflow/stages/08-script-fix.md`, `WORKFLOW.md` §4 | Thứ tự cắt đổi thành: giải thích lặp → cầu nối → mô tả. Thêm một câu đưa người xem điều họ cần được tính là sửa thật. |
| `workflow/PERFORMANCE_MAP.md` §1 | "Trên trang" là điều nghe và thấy được. Map không được là nơi duy nhất chứa điều người xem cần. |
| `workflow/qc/GENERAL_QC.md` (§0, G6, G7, §1c, §3, §5.4) | G6 dùng **phép người xem lần đầu**: chỉ bỏ phần chỉ người đọc thấy (slug, nhãn FLASH, tuổi ở dòng giới thiệu, End Hook, Map), giữ INNER V.O. và chữ trên màn hình. Xét trên cả phim. Bí ẩn có chủ đích là hợp lệ. G7: chỉ câu lặp mà không thêm nhận thức, cảm xúc, suy luận hay sức nặng mới là lỗi. |
| `workflow/stages/07-script-qc.md` | Bước đọc 0: người kiểm đọc kịch bản trước, viết `## Người xem lần đầu`, rồi mới mở IDEA và thiết kế. Phần này giữ nguyên, không sửa sau đó. |
| `tools/run.py`, `tools/qc_only.py` | Lượt đầu của bước 7 chỉ làm bước đọc 0. Phần còn lại chạy tiếp trên cùng phiên, qua chuỗi `-main`. |
| `tests/test_tools.py` | Thêm một test cho thứ tự lượt ở bước 7. Ba bộ test đều OK: multidna, tools, token_opt. |

Công cụ nhận đúng quy ước mới:
- `estimate_runtime` tính INNER V.O. là lời nói, không tính caption.
- `perfmap lint` qua 0 lỗi trên 9 tập viết mới.

## 2. Kiểm nghiệm chi phí thấp

Chưa chạy lại toàn phim.

Các phép thử dùng một tác tử "người xem mù". Tác tử này chỉ đọc bản đã bỏ phần chỉ người đọc thấy, trả lời theo từng mốc và được chấm theo đáp án viết trước (`ANSWER_KEY_r038.md`).

| Phép thử | Kết quả |
|---|---|
| **K1 – thiết kế §6** (r038, thẻ mới) | §6 đã cho kênh cụ thể: thẻ ngày + match cut + một V.O. cho việc sống lại, kênh cho luật và cho chi tiết "màn hình không hiện chỉ" ở Ep19–20, và liệt kê bí ẩn giữ lại. Tác dụng phụ: lần đầu §6 phình từ 734 lên 3155 từ. Sau khi thêm câu "không liệt kê lại điều đã rõ" thì còn 2273 từ. |
| **K2 – viết Ep1–5 bằng thẻ mới** | Có 2 caption thời gian và 7 câu INNER V.O. trong 5 tập. Thời lượng 6.8 phút, bản cũ 6.1. |
| Người xem mù với Ep1–5 | **Đỡ hơn bản cũ:** hiểu đúng thứ tự thời gian; hiểu vì sao cô từ chối đưa kéo ngay từ Ep1; hết nhầm "Nora". **Chưa đạt:** ở Ep1 người xem vẫn chưa chắc đây là "sống lại" hay chỉ là hồi tưởng, vì caption "Five and a half years earlier" đọc như hồi tưởng; chỉ chắc từ Ep3, giống bản cũ. Độ cuốn 7–9, tương đương bản cũ. Có 2 câu V.O. bị chê hơi thừa. |
| **K4 – QC mới trên Ep1–5 cũ** | Bắt được lỗi mà QC cũ chấm G6 "mạnh": việc sống lại và mốc thời gian ở Ep1 chỉ có trong slug, nhãn và Map (`phải sửa`). Thêm 5 phát hiện: Nora, ngày "hôm nay", "bán" lẫn với "trao", một bước suy, một trạng thái chỉ có trong Map. |
| **K4 – QC mới trên Ep1–5 mới** | Không đánh lỗi tràn lan. Bắt đúng 2 câu INNER V.O. lặp: "They all run away from him." và "He never had it. Not one stitch.". Người xem mù cũng chê đúng 2 câu này. Còn 1 lỗi `phải sửa`: cách Adrian hiểu câu "other people's" chỉ có trong Map. |
| **K2b – viết Ep18–21** (cụm giữa phim, nối sau Ep1–17) | Thời lượng 6.0 phút, bản cũ 7.1. Có 2 câu INNER V.O. và 3 caption ngày. Người xem mù xem từ Ep1 đến Ep21: chỗ "No thread" ở Ep19 mà bản cũ làm người xem lạc đã được hiểu ("On a screen, it's just a woman"). Bảng "lost" chỉ còn điều nhỏ: ngày tháng của Delphine, lá thư học bổng. |
| Giám khảo A/B ẩn danh (Ep18–21 cũ và mới) | Nghiêng về bản cũ, độ tin **thấp**. Bản mới hơn ở: mật độ giá trị, kết Ep21, Map dễ diễn hơn, gỡ được chỗ mơ hồ về mật mã. Bản cũ hơn ở: cảm xúc Ep19–20, Nicole chủ động ở đồn. Câu V.O. "Not my walk… Delphine's." nói trước điều Delphine sắp tiết lộ, tức là giải thích thừa. **Lưu ý:** bản cũ đã qua QC và vòng sửa ở bước 8; bản mới mới là bản nháp. |
| K5 – BCQB thuần (r036 Ep1–3) | 0 INNER V.O., 2 caption, thời lượng gần như cũ. Không có dấu hiệu nhồi V.O. vào phim không cần. |

**Chi phí thử** (token của tác tử, ước lượng):

| Việc | Token | Thời gian |
|---|---|---|
| Viết Ep1–5 | 245k | 5.5 phút |
| Viết Ep18–21 | 261k | 6.4 phút |
| K1 – §6 | 170–190k | 3–6 phút |
| Mỗi lần QC thử | khoảng 110–120k | khoảng 3–4 phút |
| Mỗi người xem mù | 70–100k | 1.5–2 phút |

## 3. Tác dụng phụ

- Thẻ bước và chuẩn QC dài thêm khoảng 900 từ. §6 của thiết kế dài gấp khoảng 3 lần (khoảng +1.5k token cho mỗi bước đọc thiết kế).
- Bước 7 thêm một lượt gọi tiếp trên cùng phiên, dùng chung cache.
- Người viết có lúc dùng V.O. để nói lại điều đã rõ (R7, R8, "Delphine's"). QC mới bắt được những câu này, nhưng việc bước 8 cắt chúng đi thì chưa được kiểm.
- Ở cụm giữa phim, bản mới ngắn hơn và đôi chỗ nguội hơn bản cũ. Chưa tách được đâu là do thẻ mới, đâu là biến động giữa các lần viết, và bản cũ là bản đã qua sửa.

## 4. Còn tồn tại

1. Ở Ep1, cách cho người xem biết cô "sống lại" vẫn chưa chắc ngay. Caption "earlier" kéo người xem về phía hiểu là hồi tưởng. Đây là lựa chọn sáng tạo của người viết; thẻ đã đòi kênh, và QC mới coi chỗ này là đã hiểu. Chỉ người xem mù chỉ ra.
2. Header của bước 7 vẫn cho người kiểm biết vai trò thể loại trước khi đọc. Mức nhiễm còn nhỏ, chưa xử lý.
3. Chưa kiểm: Ep6–17 và Ep22–26 viết bằng thẻ mới; vòng sửa ở bước 8; runner thật ở bước 7 (mới có unit test); toàn phim; video, diễn xuất, thời lượng thật.
4. Người xem mù là AI, suy luận giỏi hơn khán giả trung bình. Điều nó còn lạc thì người xem thật chắc chắn lạc; điều nó hiểu thì chưa chắc người xem thật hiểu.

**Kết luận:** sửa đúng gốc ở mức đo được. QC đã thấy loại lỗi trước đây nó bỏ sót. Người viết đưa được thông tin ra màn hình mà không nhồi V.O. Chỗ lạc giữa phim đã hết. Chưa có bằng chứng toàn phim hay hơn bản cũ, chưa thể kết luận thành công. Bước tiếp theo hợp lý là chạy lại r038 toàn bộ bằng runner (khoảng 2 giờ, khoảng $75 theo r038), rồi cho người xem mù xem cả phim và chấm theo cùng đáp án.
