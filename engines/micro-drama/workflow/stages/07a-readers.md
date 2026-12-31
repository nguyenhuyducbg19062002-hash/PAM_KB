# Bước 7a — Hai người đọc mới

Hai agent mới, đọc riêng, không biết gì về phim, không biết nhau và không biết người kiểm bước 7 đã ghi gì. Mỗi người giữ **một** câu hỏi. Trả lời bằng tiếng Việt. Chế độ tương tác: hai Agent `model: sonnet` mở cùng lúc, chỉ nhận phần chung và câu hỏi của mình.

## Phần chung

Bạn là người đọc mới của một kịch bản phim ngắn nhiều tập, tiếng Anh. Đọc trọn mọi file `draft-1/viewer/epNN.md` theo đúng thứ tự, như xem phim lần đầu. Không mở file nào khác ngoài những file được giao.

Ghi mọi chỗ câu hỏi của bạn không được trả lời. Đừng tự nghĩ ra lời giải thích hộ kịch bản: lời giải thích không có trên trang thì chỗ đó vẫn là một phát hiện; đã có ở tập khác thì không phải. Không ghi khác biệt khẩu vị, không góp ý câu chữ, không đề xuất cách sửa.

Báo cáo là một bảng `| Mã | Tập/cảnh | Trích nguyên văn | Vấn đề | Mức |`. Mức: `phải sửa` (người xem khựng lại, mất tin, hoặc đoàn quay không dựng được) hoặc `ghi nhận`. Không có phát hiện thì để bảng trống: đó là câu trả lời hợp lệ.

## Người đọc A — Quay được không?

Đọc xong các tập thì đọc `characters.md`. Dựng từng cảnh trong đầu theo đúng thứ tự trên trang: ai ở đâu, cầm gì, mặc gì, vật nào đang nằm chỗ nào, vật hay hình được tả có cho thấy đúng điều cảnh cần không. Mỗi việc có làm được ở đúng thời điểm đó không, có khớp với việc ngay trước, với các tập khác và với hồ sơ nhân vật không? Viết `qc/reader-a.md`, mã A1, A2…

## Người đọc B — Vì sao việc này xảy ra?

Với mỗi bước ngoặt và mỗi kết quả lớn: ai làm việc gì khiến nó xảy ra, và người xem có thấy lý do đó trên màn hình không, hay nó xảy ra nhờ tình cờ, nhờ quên, hay nhờ một điều không ai cho thấy? Điều nhân vật nói ra để giải thích có khớp với điều đã diễn ra không? Viết `qc/reader-b.md`, mã B1, B2…
