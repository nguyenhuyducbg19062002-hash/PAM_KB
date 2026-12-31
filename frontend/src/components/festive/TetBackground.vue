<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { animate } from './useFestive.js'
import petals from './petals.js'

// Lớp nền Tết: cánh hoa mai/đào rơi nhẹ (canvas) + lồng đèn đung đưa (SVG/CSS).
// Nhẹ: transform/opacity + requestAnimationFrame; tạm dừng khi ẩn tab; dọn sạch khi gỡ;
// tôn trọng reduced-motion (không chạy canvas, lồng đèn đứng yên nhưng vẫn hiện).
const canvas = ref(null)
let engine = null

function start() {
  if (engine || !canvas.value || !animate.value) return
  engine = petals.create(canvas.value)
  engine.start()
}
function stop() {
  if (engine) { engine.destroy(); engine = null }
}

watch(animate, (on) => { on ? start() : stop() })
onMounted(() => { if (animate.value) start() })
onBeforeUnmount(stop)
</script>

<template>
  <div class="tet-layer" aria-hidden="true">
    <canvas ref="canvas"></canvas>
    <!-- Lồng đèn tinh tế hai góc -->
    <svg class="tet-lantern left" viewBox="0 0 60 96" fill="none">
      <line x1="30" y1="0" x2="30" y2="12" stroke="#b8860b" stroke-width="2" />
      <ellipse cx="30" cy="48" rx="22" ry="27" fill="#d4213b" />
      <ellipse cx="30" cy="48" rx="22" ry="27" fill="url(#lg)" />
      <rect x="16" y="18" width="28" height="7" rx="3" fill="#e6b94f" />
      <rect x="16" y="71" width="28" height="7" rx="3" fill="#e6b94f" />
      <path d="M26 24 V72 M34 24 V72" stroke="#f3c969" stroke-width="1.4" opacity=".6" />
      <path d="M30 78 V92 M26 78 V90 M34 78 V90" stroke="#e6b94f" stroke-width="2" stroke-linecap="round" />
      <defs>
        <radialGradient id="lg" cx="40%" cy="38%" r="70%">
          <stop offset="0%" stop-color="#ff6b78" />
          <stop offset="100%" stop-color="#9c0c1f" />
        </radialGradient>
      </defs>
    </svg>
    <svg class="tet-lantern right" viewBox="0 0 60 96" fill="none">
      <line x1="30" y1="0" x2="30" y2="12" stroke="#b8860b" stroke-width="2" />
      <ellipse cx="30" cy="48" rx="22" ry="27" fill="#d4213b" />
      <ellipse cx="30" cy="48" rx="22" ry="27" fill="url(#lg2)" />
      <rect x="16" y="18" width="28" height="7" rx="3" fill="#e6b94f" />
      <rect x="16" y="71" width="28" height="7" rx="3" fill="#e6b94f" />
      <path d="M26 24 V72 M34 24 V72" stroke="#f3c969" stroke-width="1.4" opacity=".6" />
      <path d="M30 78 V92 M26 78 V90 M34 78 V90" stroke="#e6b94f" stroke-width="2" stroke-linecap="round" />
      <defs>
        <radialGradient id="lg2" cx="40%" cy="38%" r="70%">
          <stop offset="0%" stop-color="#ff6b78" />
          <stop offset="100%" stop-color="#9c0c1f" />
        </radialGradient>
      </defs>
    </svg>
  </div>
</template>

<style scoped>
.tet-layer { position: absolute; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
.tet-layer canvas { position: absolute; inset: 0; width: 100%; height: 100%; }

.tet-lantern { position: absolute; top: -6px; width: 44px; filter: drop-shadow(0 6px 10px rgba(0, 0, 0, .18)); transform-origin: 50% -8px; }
.tet-lantern.left { left: 18px; animation: sway 4.6s ease-in-out infinite; }
.tet-lantern.right { right: 18px; animation: sway 4.6s ease-in-out infinite reverse; animation-delay: -1.4s; }
@keyframes sway { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }

/* ẩn lồng đèn khi màn hẹp để không chạm thẻ đăng nhập */
@media (max-width: 640px) { .tet-lantern { display: none; } }
@media (prefers-reduced-motion: reduce) {
  .tet-lantern { animation: none !important; }
}
</style>
