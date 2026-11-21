# Báo sếp: 4 chỗ của engine Omni Nhánh B làm worker phải viết vòng để qua gate

> Gửi: chủ dự án / sếp (người duy nhất được duyệt sửa engine). Người lập: IT, 21/11/2026.
> **App không sửa engine** (luật R-DEV-1: engine phải khớp đúng bản gốc). Tài liệu này chỉ báo lỗi và đề xuất; sửa hay không là quyết định của sếp.

## Nguồn bằng chứng

- Phim **the-last-card-in-mayfair** (342 segment), chạy 20–21/11/2026. Các worker PLANS tự ghi lại khi gặp lỗi; IT đã rà và chép phần dùng được vào `docs/GHI-CHU-GATE-PLANS.md`.
- Lần chạy đó dùng bản engine IT đã sửa thêm. **Đã kiểm lại trên bản gốc** (`engines/omni-flash-b`, khớp Tai nguyen): cả 6 gate liên quan đều có ở bản gốc, và `HOLD_EVENT` trong `scripts/protocol.mjs` giống hệt. Vậy cả 4 chỗ dưới đây thuộc engine gốc, không do IT gây ra.
- Ảnh hưởng chi phí: mỗi vòng "sửa → `--check` lại" của một worker gửi lại ~150k+ token ngữ cảnh. Mayfair có ~8 lần Edit cho mỗi cảnh.

## 4 chỗ cần sếp quyết

| # | Gate (file gốc) | Hiện tượng | Hệ quả | Đề xuất (chờ sếp) |
|---|---|---|---|---|
| 1 | `identity-profile-leak` (`scripts/gates.mjs` ~d.883) | Chữ vị trí máy do **engine tự sinh** từ spatial model (vd. "the glass display case on a marble plinth", "the inner door to the committee room") trùng cụm chữ trong `profile.role` của nhân vật có mặt → mọi cut dùng set-up đó trượt gate. Tác giả không sửa được câu do engine sinh | Worker phải đổi cả góc máy (close + cameraPosition văn xuôi, hoặc view gần mốc khác) chỉ để né gate. Mất lựa chọn góc máy, tốn vòng | Gate bỏ qua cụm chữ do chính engine sinh ra (text của set-up / view), hoặc leak-scope tự miễn cụm trùng tên vật trong spatial model |
| 2 | `prop-persistence` (~d.134, 340) với `reference-manifest` (~d.879) | `source/prop-persistence.json` ghim một prop cho cảnh mà beat không gọi prop đó bằng alias trong `props.curated.json`. Ghi prop thì trượt `reference-manifest` ("không phải prop của cảnh"); không ghi thì trượt `performance` | **Không plan nào qua được**: cảnh kẹt cho tới khi người sửa dữ liệu nguồn (gặp ở Mayfair EP04-S6) | Khi ghim prop-persistence, tự kiểm alias khớp beat (báo ngay ở STAGING, không để tới PLANS); hoặc ghim kéo theo prop vào danh sách prop của cảnh |
| 3 | `dialogue-delivery`, câu có hai câu cần `TURN_RE` (`scripts/protocol.mjs` ~d.607) | Bộ tách câu cắt ở mọi dấu chấm: "Good morning, Mr. Sterling." bị tính là 2 câu → bắt delivery phải có "then" | Delivery viết gượng chỉ để có chữ "then" | Bỏ qua dấu chấm sau Mr. / Mrs. / Ms. / Dr. / St. khi đếm câu |
| 4 | `hold-discipline`, `HOLD_EVENT` (`scripts/protocol.mjs` d.825) | Regex so theo từ: "close", "open", "turned" dùng làm **tính từ** ("close before her", "half turned", "open inner door") vẫn trượt. Thông báo lỗi bị cắt ở dấu `;` đầu nên không thấy từ bị bắt | Tốn vòng đoán từ nào bị bắt | (a) Thông báo in ra từ khớp; (b) chỉ bắt dạng động từ (`opens|closes|turns`), không bắt tính từ |

## Không phải lỗi, chỉ cần biết

Phần C của `docs/GHI-CHU-GATE-PLANS.md` là các mẹo viết plan để qua gate (ống kính, OTS, người vào giữa segment, động từ intent, reaction…). Những mẹo đó đúng với thiết kế hiện tại của gate. Nếu sếp đồng ý, có thể đưa vào `AUTHOR-BRIEF` của engine để worker không phải tự dò. Việc này cũng là sửa engine nên cần sếp duyệt.

## Sau khi sếp quyết

Nếu sếp sửa engine thì làm theo thứ tự:
1. Sếp đưa bản engine mới vào `D:\Dev\Tai nguyen`.
2. IT chép sang `engines/`, rồi sinh lại `engines/MANIFEST.sha256` từ bản Tai nguyen mới.
3. Ghi trong commit: phiên bản nào, sếp duyệt ngày nào.
4. Chạy `node run-pipeline.mjs --selftest` phải PASSED.
