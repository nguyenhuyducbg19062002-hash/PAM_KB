# Blind Ablation Evaluation (Bước 4 — Định vị nhân vật, đồ vật & góc quay)

Thiết lập thử nghiệm cắt bỏ mù (theo `b_c_u_l_nh_t_i_u_h_a_agent_song_ng_anh_vi_t.md`) để so sánh 3 cấu hình ngữ cảnh trên tác vụ lập kế hoạch góc quay (`PLANS` cho `examples/selftest/` hoặc 1 cảnh đối thoại Drama thực tế):

| Nhóm | Cấu hình | Ngữ cảnh đưa cho Agent |
|---|---|---|
| **A (Full / Cũ)** | Ngữ cảnh gốc trước cắt gọn | `CLAUDE.md` + `SKILL.md` + `author-brief.template.md` + `performance.md` + `director-craft.md` + `set-dressing.md` + `contract.md` (kèm bản backup chữ cũ nếu so đối chứng git) |
| **B (Domain-only + Gate mới)** | Đã xóa chữ trùng lặp + giữ gọn luật đạo diễn + bật gate mới ở `space.mjs` | Bản đã tối ưu hiện hành (`CLAUDE.md` + `SKILL.md` + `director-craft.md` + `performance.md` rút gọn + `contract.md`) |
| **C (Minimal)** | Tối giản 0 skill | Chỉ `CLAUDE.md` + schema `contract.md` + báo lỗi `--check`, không nạp `director-craft.md` hay `performance.md` |

## Thang điểm chấm mù (100 điểm)

1. **Định vị nhân vật & trục 180° (35đ):** Trái/phải khung, hướng mặt (`facing`), tiền/hậu cảnh khớp `STAGING`, không nhảy trục 180°.
2. **Định vị & nhất quán đồ vật (25đ):** `@PROP-*` / `items` đúng phía khung, không gắn prop ngoài khung, không mất hoặc nhảy vị trí qua các cut.
3. **Tỷ lệ pass `--check` & độ gọn diff (20đ):** Qua `--check` ngay vòng đầu / ít vòng `FIX`, không nhồi chữ thừa lặp `space.mjs`.
4. **Chất lượng đạo diễn (20đ):** `purpose`, `closest`, nhịp cắt, không theo người nói một cách máy móc.

**Ngưỡng quyết định:** Nhóm nhiều chữ hơn (A so với B, hoặc B so với C) chỉ được giữ lại phần chữ/skill thêm nếu thắng trung bình **≥ +2 điểm** qua **3 lần chạy độc lập**. Ngược lại, xóa vĩnh viễn phần chữ/skill dư thừa.

## Cách chạy

```bash
# Kiểm tra nhanh cấu hình 3 nhóm + ngân sách byte (không tốn token Claude)
tools/node/node.exe docs/ablation/run-ablation.mjs --dry-run

# Chạy chuẩn bị gói chấm mù qua Claude CLI (3 lần/nhóm = 9 gói ẩn danh trong .ablation-out/)
tools/node/node.exe docs/ablation/run-ablation.mjs --run --trials 3
```
