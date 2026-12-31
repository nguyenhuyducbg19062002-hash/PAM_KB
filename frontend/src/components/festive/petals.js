// Động cơ vẽ cánh hoa mai/đào rơi trên canvas (phỏng theo App-Manager web).
// Tối ưu: ít phần tử, chỉ dùng transform nội bộ canvas + opacity, requestAnimationFrame,
// tạm dừng khi ẩn tab, dọn sạch khi gỡ.
const COLORS = ['#f6b4c0', '#ef7f95', '#e23b4e', '#ffd36b', '#f3c969'];

function rand(a, b) { return a + Math.random() * (b - a); }

function create(canvas) {
  const ctx = canvas.getContext('2d');
  let raf = 0, running = false, w = 0, h = 0, dpr = 1, last = 0;
  let petals = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // số cánh hoa theo diện tích, chặn trên để nhẹ
    const target = Math.max(14, Math.min(34, Math.round((w * h) / 42000)));
    while (petals.length < target) petals.push(spawn(true));
    if (petals.length > target) petals.length = target;
  }

  function spawn(initial) {
    return {
      x: rand(0, w || window.innerWidth),
      y: initial ? rand(0, h || window.innerHeight) : rand(-40, -8),
      s: rand(5, 11),
      vy: rand(16, 42),          // px/giây
      sway: rand(10, 26),
      phase: rand(0, Math.PI * 2),
      pSpeed: rand(0.5, 1.4),
      rot: rand(0, Math.PI * 2),
      rSpeed: rand(-0.8, 0.8),
      alpha: rand(0.45, 0.85),
      color: COLORS[(Math.random() * COLORS.length) | 0],
    };
  }

  function drawPetal(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    const s = p.s;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.85, -s * 0.55, s * 0.85, s * 0.55, 0, s);
    ctx.bezierCurveTo(-s * 0.85, s * 0.55, -s * 0.85, -s * 0.55, 0, -s);
    ctx.fill();
    ctx.restore();
  }

  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    ctx.clearRect(0, 0, w, h);
    for (const p of petals) {
      p.phase += p.pSpeed * dt;
      p.y += p.vy * dt;
      p.x += Math.sin(p.phase) * p.sway * dt;
      p.rot += p.rSpeed * dt;
      if (p.y > h + 16) { Object.assign(p, spawn(false)); p.x = rand(0, w); }
      drawPetal(p);
    }
    raf = requestAnimationFrame(frame);
  }

  function run() {
    if (running) return;
    running = true; last = 0;
    raf = requestAnimationFrame(frame);
  }
  function pause() { running = false; cancelAnimationFrame(raf); }

  function onVisibility() { document.hidden ? pause() : run(); }

  return {
    start() {
      resize();
      window.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', onVisibility);
      run();
    },
    destroy() {
      pause();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      ctx.clearRect(0, 0, w, h);
      petals = [];
    },
  };
}

export default { create };
