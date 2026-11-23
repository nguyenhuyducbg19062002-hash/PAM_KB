# Omni-Flash-v7: quy ước của thư mục này

Thư mục này là nơi làm việc duy nhất từ 2026-10-22. Nó bắt đầu từ bản gộp KB Hà Tập 3 (597 đoạn) đúng như đã giao. Thư mục cũ `D:\Production Omni flash` chỉ còn là kho lưu trữ, chỉ đọc.

## Quy tắc

1. **Mọi thay đổi đi qua Git.** Mỗi lần lưu chỉ đổi một yếu tố. Lời ghi của lần lưu nói rõ đã đổi gì và đã kiểm gì.
2. **Một nguồn cho tool của engine:** `production-template/tools/`.
   - Muốn sửa một tool thì sửa ở template, rồi chép sang phim bằng `node check-tools-sync.mjs --fix`.
   - Không sửa tool ngay trong `production-<phim>/tools/`.
   - `node check-tools-sync.mjs` phải báo "đồng bộ" trước mỗi lần lưu.
3. **Dữ liệu riêng của phim** nằm trong `production-<phim>/`. Trong `tools/` của phim chỉ được khác template ở các file sau:
   - `spec-characters.mjs`, `spec-locations.mjs`, `spec-props.mjs`;
   - tool chỉ dành cho phim đó, khai trong `FILM_ONLY` của `check-tools-sync.mjs`.
4. **Kho cũ** được đọc qua biến môi trường `OMNI_ARCHIVE_ROOT`, mặc định là `D:/Production Omni flash`.
   - Các phim đã giao dùng để so: `tools/films-registry.mjs` (cho `hash-baselines`).
      - Không ghi gì vào kho cũ.

## ID nhân vật khi giao (từ 2026-10-22)

- Bên trong pipeline: `CHAR-<ID>` (ảnh gốc) và `CHAR-<ID>-<CODE>` (bộ trang phục), như trước.
- Trong 6 file giao (`tools/deliver-output.mjs`, gọi từ `run-pipeline`): `CHAR-<TÊN>-<số>`, ảnh gốc là 1. Bảng số ở `source/reference-id-aliases.json`; số đã cấp không bao giờ đổi.
- `all-video-prompts.xlsx` và `reference-prompts.xlsx` có thêm cột cuối "Chú thích ID nhân vật": tên, trang phục (`wardrobeCategory` của spec), màu (`colors`), mã cũ.
- Vì vậy `output/<phim>/` không còn giống từng byte `assets/`; `deliver-output.mjs` tự kiểm: đổi ID ngược lại phải ra đúng `assets/`.

## Kiểm tra sau mỗi thay đổi

Chạy ở thư mục gốc:

```
node check-tools-sync.mjs
node run-pipeline.mjs --selftest
node tools/omni-declared-test.mjs   (trong production-template/)
```

Khi một thay đổi **không** nhằm đổi prompt, `assets/all-video-prompts.txt` phải giống từng byte bản trước. Kiểm bằng `git diff`.

## Đã bỏ (2026-10-29)

omni-prompt/5 và omni-prompt/6 (code, tool, test, ví dụ, tài liệu) đã bị bỏ theo lệnh chủ dự án; chỉ còn omni-prompt/4 lean. Các "việc đã biết" của v6 (trang phục thẻ cảnh, hai chế độ v6, F03–F22) không còn áp dụng. Phim `the-dons-forgotten-queen` ghim v6 nên không build lại được; output đã giao còn nguyên.
