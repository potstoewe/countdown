/* fx.js — particles, ambient sparkles, sounds, haptics ♡ */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  /* ---------- shape painters ---------- */
  function heart(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.55, -s * 1.05, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.55, -s * 1.05, s * 1.1, -s * 0.35, 0, s * 0.35);
    ctx.closePath();
    ctx.fill();
  }
  function star(ctx, s, points = 5, inner = 0.48) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 ? s * inner : s;
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }
  function sparkle(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(0, 0, s, 0);
    ctx.quadraticCurveTo(0, 0, 0, s);
    ctx.quadraticCurveTo(0, 0, -s, 0);
    ctx.quadraticCurveTo(0, 0, 0, -s);
    ctx.fill();
  }
  function dot(ctx, s) { ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.fill(); }
  function confetti(ctx, s) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-s * 0.35, -s * 0.8, s * 0.7, s * 1.6, s * 0.3);
    else ctx.rect(-s * 0.35, -s * 0.8, s * 0.7, s * 1.6);
    ctx.fill();
  }
  function droplet(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, 0, s * 0.7, s * 0.8, 0, s * 0.8);
    ctx.bezierCurveTo(-s * 0.7, s * 0.8, -s * 0.9, 0, 0, -s);
    ctx.fill();
  }
  const SHAPES = { heart, star, sparkle, dot, confetti, droplet };

  /* ---------- celebration canvas ---------- */
  const fx = document.getElementById('fx');
  const fctx = fx.getContext('2d');
  let parts = [];
  let rings = [];
  let running = false;

  function sizeCanvas(c) {
    c.width = Math.round(innerWidth * DPR);
    c.height = Math.round(innerHeight * DPR);
  }

  function loop() {
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fctx.clearRect(0, 0, innerWidth, innerHeight);

    for (const r of rings) {
      r.t += 1 / 60;
      if (r.t <= 0) continue;
      const k = Math.min(r.t / r.life, 1);
      const e = 1 - Math.pow(1 - k, 3);
      fctx.globalAlpha = (1 - k) * 0.9;
      fctx.strokeStyle = r.color;
      fctx.lineWidth = 6 * (1 - k) + 1;
      fctx.beginPath();
      fctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, Math.PI * 2);
      fctx.stroke();
    }
    rings = rings.filter(r => r.t < r.life);

    for (const p of parts) {
      p.t += 1 / 60;
      if (p.t < 0) continue;
      p.vx *= p.drag; p.vy *= p.drag;
      p.vy += p.g;
      p.x += p.vx; p.y += p.vy;
      p.rot += p.vr;
      if (p.sway) p.x += Math.sin(p.t * p.sway + p.phase) * 0.6;
      const k = p.t / p.life;
      const grow = Math.min(p.t / 0.12, 1);
      const scale = grow * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
      if (scale <= 0) continue;
      fctx.save();
      fctx.globalAlpha = Math.min(1, (1 - k) * 2);
      fctx.translate(p.x, p.y);
      fctx.rotate(p.rot);
      if (p.shape === 'confetti') fctx.scale(1, Math.abs(Math.cos(p.t * p.flip)) + 0.15);
      fctx.scale(scale, scale);
      fctx.fillStyle = p.color;
      SHAPES[p.shape](fctx, p.size);
      if (p.shine && p.shape !== 'confetti') {
        fctx.fillStyle = 'rgba(255,255,255,.7)';
        fctx.beginPath();
        fctx.arc(-p.size * 0.3, -p.size * 0.35, p.size * 0.18, 0, Math.PI * 2);
        fctx.fill();
      }
      fctx.restore();
    }
    parts = parts.filter(p => p.t < p.life);
    fctx.globalAlpha = 1;

    if (parts.length || rings.length) requestAnimationFrame(loop);
    else { running = false; fctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];

  /** burst of cute stuff from a point */
  function burst(x, y, colors, opts = {}) {
    const n = reduce ? 10 : (opts.count || 34);
    const shapes = opts.shapes || ['heart', 'heart', 'star', 'sparkle', 'dot', 'confetti', 'confetti'];
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(5, opts.power || 15);
      parts.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - rand(2, 5),
        g: opts.gravity ?? 0.32,
        drag: 0.94,
        rot: rand(0, 6.28), vr: rand(-0.25, 0.25),
        flip: rand(4, 10),
        size: rand(7, 14),
        shape: pick(shapes),
        color: pick(colors),
        shine: Math.random() < 0.6,
        life: rand(0.9, 1.6),
        t: -Math.random() * 0.05,
      });
    }
    rings.push({ x, y, r0: 20, r1: opts.ring || 110, t: 0, life: 0.55, color: 'rgba(255,255,255,.95)' });
    rings.push({ x, y, r0: 10, r1: (opts.ring || 110) * 0.7, t: -0.06, life: 0.6, color: colors[0] });
    kick();
  }

  /** splashy droplets (water) */
  function splash(x, y, colors) {
    const n = reduce ? 6 : 18;
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI * 0.95, -Math.PI * 0.05);
      const sp = rand(4, 10);
      parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        g: 0.42, drag: 0.97, rot: 0, vr: 0, flip: 0,
        size: rand(4, 8), shape: Math.random() < 0.75 ? 'droplet' : 'sparkle',
        color: pick(colors), shine: true, life: rand(0.7, 1.1), t: 0,
      });
    }
    rings.push({ x, y, r0: 14, r1: 80, t: 0, life: 0.5, color: 'rgba(255,255,255,.9)' });
    kick();
  }

  /** confetti rain over the whole screen */
  function rain(seconds = 3) {
    if (reduce) seconds = 1;
    const colors = ['#ff8fb8', '#ffc46b', '#fff27a', '#8de3b5', '#88cfff', '#c4a0ff', '#ffffff', '#ff6f99'];
    const shapes = ['confetti', 'confetti', 'confetti', 'heart', 'star', 'sparkle'];
    const total = reduce ? 40 : 220;
    for (let i = 0; i < total; i++) {
      parts.push({
        x: rand(-20, innerWidth + 20), y: rand(-80, -10),
        vx: rand(-1.5, 1.5), vy: rand(2, 5),
        g: 0.06, drag: 0.995, rot: rand(0, 6.28), vr: rand(-0.15, 0.15),
        flip: rand(3, 8), sway: rand(2, 4), phase: rand(0, 6),
        size: rand(5, 10), shape: pick(shapes), color: pick(colors),
        shine: Math.random() < 0.4, life: rand(2.5, 4),
        t: -rand(0, seconds),
      });
    }
    // two side cannons
    for (const side of [0, 1]) {
      for (let i = 0; i < (reduce ? 8 : 50); i++) {
        const a = side ? rand(-2.6, -2.0) : rand(-1.15, -0.55);
        const sp = rand(10, 20);
        parts.push({
          x: side ? innerWidth + 10 : -10, y: innerHeight * 0.75,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          g: 0.3, drag: 0.965, rot: rand(0, 6.28), vr: rand(-0.3, 0.3),
          flip: rand(4, 10), size: rand(5, 10), shape: pick(shapes), color: pick(colors),
          shine: true, life: rand(1.6, 2.6), t: -rand(0, 0.25),
        });
      }
    }
    kick();
  }

  /* ---------- ambient floaties ---------- */
  const amb = document.getElementById('ambient');
  const actx = amb.getContext('2d');
  let floaties = [];
  function makeFloatie(initial) {
    const depth = rand(0.4, 1);
    return {
      x: rand(0, innerWidth),
      y: initial ? rand(0, innerHeight) : innerHeight + 20,
      vy: -(0.15 + depth * 0.35),
      size: 3 + depth * 7,
      depth,
      shape: pick(['heart', 'sparkle', 'sparkle', 'dot', 'star']),
      phase: rand(0, 6.28),
      sway: rand(0.4, 1.2),
      rot: rand(-0.4, 0.4),
      alpha: 0.25 + depth * 0.45,
      tw: rand(1, 3),
    };
  }
  function initFloaties() {
    const n = reduce ? 8 : Math.round(Math.min(34, innerWidth * innerHeight / 14000));
    floaties = Array.from({ length: n }, () => makeFloatie(true));
  }
  let ambT = 0, ambOn = true;
  function ambLoop() {
    if (!ambOn) return;
    ambT += 1 / 60;
    actx.setTransform(DPR, 0, 0, DPR, 0, 0);
    actx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = 0; i < floaties.length; i++) {
      const f = floaties[i];
      f.y += f.vy;
      const x = f.x + Math.sin(ambT * f.sway + f.phase) * 14 * f.depth;
      if (f.y < -20) floaties[i] = makeFloatie(false);
      const tw = f.shape === 'sparkle' ? 0.55 + 0.45 * Math.sin(ambT * f.tw + f.phase) : 1;
      actx.save();
      actx.globalAlpha = f.alpha * tw;
      actx.translate(x, f.y);
      actx.rotate(f.rot + Math.sin(ambT + f.phase) * 0.2);
      actx.fillStyle = '#ffffff';
      SHAPES[f.shape](actx, f.size * (f.shape === 'sparkle' ? tw : 1));
      actx.restore();
    }
    requestAnimationFrame(ambLoop);
  }
  document.addEventListener('visibilitychange', () => {
    const vis = document.visibilityState === 'visible';
    if (vis && !ambOn) { ambOn = true; requestAnimationFrame(ambLoop); }
    else if (!vis) ambOn = false;
  });

  function resize() { sizeCanvas(fx); sizeCanvas(amb); initFloaties(); }
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(ambLoop);

  /* ---------- sounds (tiny synth, no files) ---------- */
  let ac = null;
  let soundOn = true;
  function audio() {
    if (!soundOn) return null;
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // respect the silent switch
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function tone(freq, start, dur, type = 'sine', vol = 0.18, slideTo) {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + start;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  const sound = {
    pop()    { tone(520, 0, 0.12, 'sine', 0.22, 1100); },
    done()   {
      tone(420, 0, 0.1, 'sine', 0.2, 900);
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, 0.07 + i * 0.065, 0.32, 'triangle', 0.09));
    },
    bloop(n = 0) { const b = 300 + Math.min(n, 12) * 35; tone(b, 0, 0.16, 'sine', 0.24, b * 2.4); tone(b * 3, 0.05, 0.12, 'sine', 0.05); },
    fanfare() {
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        tone(f, i * 0.09, i === 6 ? 0.7 : 0.18, 'triangle', 0.12));
      [2093, 2637, 3136].forEach((f, i) => tone(f, 0.7 + i * 0.05, 0.4, 'sine', 0.04));
    },
    undo()   { tone(700, 0, 0.14, 'sine', 0.16, 350); },
    tick()   { tone(1200, 0, 0.04, 'sine', 0.05); },
    set on(v) { soundOn = v; },
  };

  /* ---------- haptics ---------- */
  let hapticLabel = null;
  function haptic() {
    try {
      if (navigator.vibrate) { navigator.vibrate(12); return; }
      if (!hapticLabel) {
        hapticLabel = document.createElement('label');
        hapticLabel.className = 'haptic';
        hapticLabel.setAttribute('aria-hidden', 'true');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('switch', '');
        hapticLabel.appendChild(input);
        document.body.appendChild(hapticLabel);
      }
      hapticLabel.click(); // iOS 18+ Safari gives a little tap
    } catch (e) {}
  }

  /* ---------- pop text ---------- */
  function popText(x, y, text, deep) {
    const el = document.createElement('div');
    el.className = 'pop';
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    if (deep) el.style.setProperty('--c-deep', deep);
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  window.FX = { burst, splash, rain, sound, haptic, popText };
})();
