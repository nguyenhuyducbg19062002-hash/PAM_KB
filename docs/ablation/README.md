# Chấm mù (Blind Ablation) — bước 4 của quy chuẩn tối ưu ngữ cảnh agent

Quy chuẩn: `D:\Dev\quychuan moi]\b_c_u_l_nh_t_i_u_h_a_agent_song_ng_anh_vi_t.md`. Bảng kiểm toán bước 1–3: `AUDIT.md`.

So 3 bộ ngữ cảnh trên tác vụ PLANS thật của engine (viết plan cảnh `EP01-S1` của mẫu selftest, 23 segment cả phim):

| Nhóm | Ngữ cảnh | Nguồn |
|---|---|---|
| **A — đủ chữ** | `CLAUDE.md` + 5 tài liệu tham chiếu (`author-brief.template.md`, `performance.md`, `director-craft.md`, `set-dressing.md`, `contract.md`) | bản trước khi cắt chữ, ghim cứng `02c2a07~1` |
| **B — nghiệp vụ gọn** | như A | bản hiện hành (đã cắt chữ, gate dời sang `space.mjs`) |
| **C — tối giản** | `CLAUDE.md` + `author-brief.template.md` + `contract.md` | bản hiện hành, bỏ `performance.md`, `director-craft.md`, `set-dressing.md` |

Brief của phim (`planning/AUTHOR-BRIEF.md`) do engine sinh lại từ template của từng nhóm, đúng như app chạy thật.

## Mỗi lượt chạy

1. Bản sao engine riêng, dựng từ `--selftest` (đặt trong thư mục tạm, ngoài repo nên không dính `CLAUDE.md` nào khác). Engine phải `SELFTEST PASSED`, không thì dừng.
2. Thay tài liệu tham chiếu theo nhóm, xóa plan `EP01-S1` và `AUTHOR-BRIEF.md`. Engine dừng ở PLANS và sinh brief từ template của nhóm (kiểm khô xác nhận việc này).
3. Claude viết plan với đúng cờ của app (`PipelineService.runAgentCli`): chỉ được ghi `planning/full-plan/`, auto-memory tắt, prompt đi qua stdin (dòng lệnh Windows tối đa 32 767 ký tự).
4. `--check` chấm phần tất định. Thứ tự các lượt được xáo trộn, mỗi lượt mang mã `blind-NN`. Đáp án nằm riêng trong `answer-key.PRIVATE.json`.
5. Một model khác (mặc định `sonnet`, model viết mặc định `opus`) chấm mù, không công cụ, trong thư mục trống. Giám khảo chỉ thấy kịch bản, dàn cảnh, plan và kết quả `--check`.

## Thang điểm (100)

| Tiêu chí | Điểm | Ai chấm |
|---|---|---|
| Định vị nhân vật & trục 180° | 35 | giám khảo mù |
| Định vị & nhất quán đồ vật | 25 | giám khảo mù |
| Chất lượng đạo diễn (purpose, closest, nhịp cắt) | 20 | giám khảo mù |
| Tỷ lệ segment qua `--check` | 20 | tất định: 20 × qua / tổng |

**Ngưỡng:** nhóm nhiều chữ hơn (A so với B, B so với C) chỉ được giữ phần chữ thêm khi điểm trung bình hơn **≥ +2** qua **3 lượt độc lập**. Không đạt thì bỏ phần chữ thêm đó. Báo cáo ghi rõ khi một nhóm có dưới 3 lượt.

## Cách chạy

```bat
rem kiểm khô, không tốn token: lint + test + selftest + dựng thử workspace 3 nhóm + tìm claude.exe
tools\node\node.exe docs\ablation\run-ablation.mjs

rem chạy thật: 9 lượt viết plan + 9 lượt chấm → docs\ablation\.ablation-out\report.md
tools\node\node.exe docs\ablation\run-ablation.mjs --run --trials 3

rem tùy chọn: --variants A,B  --model opus  --judge-model sonnet  --effort high
rem chấm lại plan đã sinh: --judge-only
```

Chi phí ước tính: mỗi lượt viết plan cho một cảnh khoảng PLANS của 1 cảnh trong app ($1–3 với Opus), chấm khoảng $0,05/lượt. 9 lượt ≈ $10–25.

## Kết quả lần chạy 08/12/2026 (9 lượt, opus viết, sonnet chấm, cảnh EP01-S1 mẫu selftest)

| Nhóm | Điểm TB /100 | Lệch chuẩn | --check | Chi phí viết |
|---|---|---|---|---|
| A — đủ chữ (02c2a07~1) | 82,7 | 2,6 | 12/12 mọi lượt | $11,13 |
| B — bản hiện hành | 85,3 | 0,9 | 12/12 | $8,65 |
| C — tối giản (bỏ performance / director-craft / set-dressing) | 85,0 | 1,4 | 12/12 | $8,91 |

- **A so với B: −2,7** → giữ việc cắt chữ của `02c2a07`, không khôi phục.
- **B so với C: +0,3** (dưới ngưỡng +2) → theo quy chuẩn thì bỏ `performance.md`, `director-craft.md`, `set-dressing.md`. **Chưa bỏ**: thang điểm chỉ chấm vị trí người / đồ vật / trục (60 điểm) và đạo diễn (20), không chấm diễn xuất — mà `performance.md` là phần diễn xuất, thứ chủ dự án đặt trên continuity. Muốn quyết, chạy thêm một vòng có tiêu chí diễn xuất (biểu cảm đúng beat, khác biệt giữa các nhân vật), hoặc so riêng từng file (C + `set-dressing.md`, C + `director-craft.md`).
