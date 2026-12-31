// Trạng thái hiệu ứng Tết dùng chung cho các component trang trí màn đăng nhập.
// Skin Tết luôn BẬT trên màn đăng nhập (tông đỏ–vàng cố định trong CSS); ở đây chỉ
// quyết định CÓ chạy animation hay không — tôn trọng prefers-reduced-motion:
// khi người dùng yêu cầu giảm chuyển động thì tắt canvas/confetti nhưng giữ nguyên màu sắc.
import { ref } from 'vue';

const rmq = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false, addEventListener() {} };

export const animate = ref(!rmq.matches);
try { rmq.addEventListener('change', (e) => { animate.value = !e.matches; }); } catch { /* Safari cũ */ }
