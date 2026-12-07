/* 색종이 연출. 캔버스 하나에 그리고, 다 떨어지면 스스로 멈춘다. */
(function (M) {
  'use strict';

  const COLORS = ['#FF6B4A', '#FFC533', '#2FBF71', '#4DA3FF', '#FF8FB1', '#9B6BFF', '#FFFFFF'];
  let canvas = null;
  let ctx = null;
  let pieces = [];
  let running = false;
  let last = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function ensure() {
    if (canvas) return true;
    canvas = document.getElementById('confetti');
    if (!canvas || !canvas.getContext) return false;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    return true;
  }

  function frame(now) {
    const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
    last = now;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const floor = window.innerHeight + 40;
    pieces = pieces.filter((p) => p.y < floor && p.life > 0);
    for (const p of pieces) {
      p.vy += 1500 * dt;
      p.vx *= 1 - 1.2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      p.life -= dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.color;
      // 뒤집히는 느낌: 세로 길이를 주기적으로 줄였다 늘린다.
      const flip = Math.cos(p.rot * 1.7);
      if (p.round) {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size / 2, Math.abs(flip) * p.size / 2 + 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, (-p.size * 0.3) * flip, p.size, p.size * 0.6 * flip);
      }
      ctx.restore();
    }
    if (pieces.length) requestAnimationFrame(frame);
    else {
      running = false;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  /**
   * 한 점에서 색종이를 터뜨린다.
   * @param {{x?: number, y?: number, count?: number, power?: number}} [options] x, y 는 화면 비율(0~1)
   */
  function confetti(options) {
    if (M.reducedMotion() || !ensure()) return;
    const o = Object.assign({ x: 0.5, y: 0.4, count: 110, power: 1 }, options);
    const ox = o.x * window.innerWidth;
    const oy = o.y * window.innerHeight;
    for (let i = 0; i < o.count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
      const speed = (380 + Math.random() * 620) * o.power;
      pieces.push({
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 14,
        size: 7 + Math.random() * 9,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        round: Math.random() < 0.3,
        life: 1.6 + Math.random() * 1.2,
      });
    }
    if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }

  M.fx = { confetti };
})((window.MENU = window.MENU || {}));
