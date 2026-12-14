# Kế hoạch: áp quy tắc cắt giảm ảnh đạo cụ (Seedance v5) cho mọi luồng của PAM — 14/12/2026

> **Trạng thái (14/12 10:20): ĐÃ LÀM B1–B7.** Đo trên IDEA_01_10_12: 83 mục → 33 món xét làm ảnh (≥ 2 cảnh), 50 món không làm ảnh (1 cảnh);
> 83/83 mục đọc được mô tả (trước: 0). 134 test đạt (mới: `WriterPropsTest` ×4, `SeedancePropRuleTest` ×2). Đã đóng gói lại `dist/`.
> Chưa đo được số ảnh sau bước SPECS thật: cần nhập lại `idea-10-12-01` bằng jar mới rồi chạy Omni tới hết SPECS.

## Quy tắc gốc (gói sếp `D:\TAI NGUYEN\Tai nguyen\Code\Seedance25-Pipeline`, v5)
> Chỉ món mà khán giả phải nhận ra **đúng là món đó ở từ 2 cảnh trở lên** (hoặc đọc chữ / dấu trên nó ở các cảnh đó) mới có ảnh tham chiếu.
> Mọi món khác, **kể cả món chỉ xuất hiện 1 cảnh**, không làm ảnh; prompt video tả bằng chữ, không chiếm chỗ ảnh, không chặn render.
> (references.mjs dòng 480; kịch bản 38 của sếp: 257 → 145 ảnh.)

## Hiện trạng (đã kiểm)

| Luồng PAM | Ảnh đạo cụ do đâu quyết | Đã theo v5? |
|---|---|---|
| Seedance 888API (30 ảnh) | engine seedance25: `references.mjs` + `resolver.mjs`, bật khi phim có `object_state: v1` | ✅ PAM chạy `production_preset.mjs` cho mọi phim mới → `object_state = 'v1'`. Không phụ thuộc route. Đã thử: 3 món → chỉ 1 món có ảnh |
| Seedance Happywan (50 ảnh) | như trên | ✅ |
| Omni — nhập bộ biên kịch (Word + Excel) | bước SPECS của engine omni-flash-b **+ ghi chú PAM** `WriterProps.specsNote` | ❌ PAM ép: "mọi mục trong danh mục đạo cụ của biên kịch mà hiện trên hình **đều thành một prop**" |
| Omni — Writer → cầu nối → Omni | danh mục do `BridgeService` (dòng 315) nhờ Claude lập, rồi cũng qua `specsNote` | ❌ quy tắc cầu nối: "≥ 2 cảnh **và mọi món 1 cảnh mà câu chuyện xoay quanh**" |

Engine Omni tự nó đã gần v5 ("chỉ khai prop khi cần một dáng ổn định qua các cảnh; đồ thường để chữ trong prompt"). Chỗ làm phình là **phần PAM thêm vào**.

Ví dụ thật, dự án `idea-10-12-01` (IDEA_01_10_12):
- danh mục biên kịch có 83 mã PROP, và cả 83 bị ép thành prop;
- theo dòng `PROPS:` của từng cảnh trong Word, 50 món chỉ ở 1 cảnh, 33 món ở ≥ 2 cảnh. Theo v5 thì còn **tối đa 33**, Claude lọc tiếp món "chỉ cần đúng loại";
- thêm lỗi đọc: `kb-props.json` có `desc = "@PROP-01"`, `defined = 0`, nên tên món ghi trong Word ("@PROP-01 – Bánh sinh nhật 66 tuổi") và trong Excel (Tong_Quan, Loại PROP, cột "Số cảnh") bị mất. Danh mục cũng chỉ đếm theo tập, không đếm theo cảnh.

## Việc sửa

### B1. Đọc danh mục đạo cụ đủ và đếm theo cảnh — `WriterProps.fromKb`
- Nhận dạng `@PROP-01 – mô tả` (trong dòng `PROPS:` của cảnh và ở đoạn văn), lấy mô tả.
- Đọc Excel Tong_Quan / mẫu register: dòng Loại `PROP` → mô tả + "Cảnh theo metadata" + "Số cảnh".
- Thêm trường `scenes` (danh sách cảnh EPxx-SCyy). Nguồn ưu tiên: dòng `PROPS:` của từng cảnh trong Word, rồi Excel, rồi số tập (khi mẫu cũ không có cảnh).
- `kb-props.json` thêm `scenes`; file cũ không có trường này vẫn đọc được.

### B2. Ghi chú bước SPECS theo v5 — `WriterProps.specsNote`
Thay câu "mọi mục hiện trên hình đều thành prop" bằng hai nhóm:
- **Nhóm A, ≥ 2 cảnh:** thành prop (có ảnh) chỉ khi khán giả phải nhận ra đúng món đó qua các cảnh, hoặc đọc chữ / dấu trên nó. Ghi `writerCodes` như cũ.
- **Nhóm B, 1 cảnh** (hoặc nhóm A mà chỉ cần đúng loại): không khai prop, không ảnh; tả bằng chữ trong prompt video. Liệt kê ngắn (mã + tên) để Claude tả đúng món.
- Câu chữ dùng đúng quy tắc v5 để hai engine cùng một luật.

### B3. Danh mục cầu nối Writer → Omni — `BridgeService` (dòng 315)
- Bỏ "và mọi món 1 cảnh mà câu chuyện xoay quanh". Chỉ liệt kê món ≥ 2 cảnh; mỗi món ghi `scenes` để B2 chia nhóm.

### B4. Bảng đổi mã khi giao — `KbCodes` (BANG-DOI-MA.csv)
- Món không có ảnh ghi rõ lý do: "1 cảnh — tả bằng chữ (quy tắc v5)" / "chỉ cần đúng loại — tả bằng chữ", thay cho "lý do ở log bước SPECS".

### B5. Báo số ảnh ở cả hai luồng
- Log cuối bước SPECS (Omni) và bước references (Seedance): "Ảnh đạo cụ: X món / Y món trong kịch bản (Z tả bằng chữ)". Người dùng thấy ngay mức cắt giảm.

### B6. Seedance — không đổi code, thêm test giữ nguyên
- Test: preset đặt `object_state: v1`; `boardPrompts(textProps)` chỉ làm ảnh món `reference_required` (để lần chép engine sau không làm mất).

### B7. Kiểm và giao
- Test Java mới: đếm cảnh của IDEA_01_10_12 (83 mã → 33 nhóm A / 50 nhóm B); `specsNote` có hai nhóm; mẫu cũ (IDEA01 03/12, mẫu 4–6) vẫn đọc được.
- Chạy toàn bộ test, build jar, đóng gói, cài bản test, commit + push.
- Đo thật: chạy bước SPECS của `idea-10-12-01` (sau khi đã nhập lại được), so số prop trước / sau.

## Ảnh hưởng
- Dự án / phim đã qua bước SPECS (Omni) hoặc references (Seedance) giữ nguyên ảnh đã có; chỉ áp khi chạy lại bước đó hoặc khi làm dự án mới.
- Nhân vật và địa điểm không đổi (v5 cũng giữ nguyên hai phần này).
- Rủi ro: món 1 cảnh mà model vẽ lệch (vd. tờ giấy có chữ) → v5 chấp nhận, vì tả bằng chữ. Nếu sếp muốn giữ ngoại lệ "món 1 cảnh có chữ phải đọc", chỉ cần thêm một câu ở B2.
