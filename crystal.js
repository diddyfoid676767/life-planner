'use strict';
/* 2.160: the study timer's growing crystal (replaces the 2.158 sun). A real-time
   canvas gem in the subject's colour: glassy faceted body that turns slowly, inner
   light, a shimmer band, twinkling glints, drifting motes and, in later stages,
   orbiting shards, light rays and halo rings. Each stage (Shard, Facet, Prism, Gem,
   Radiant) has its own shape and adds something new. Reaching a stage plays a pulse
   (pop, flash, shockwave, particle burst) with crystalSfx's chime. Visual only:
   stage times and Lumen bonuses live in focusfx.js. */

// shape per stage (0 = before Spark): sides, rings top to bottom [y, radius, half-step twist]
const CRYS_FORMS = [
  { n: 4, rings: [[-1, 0], [0, .5], [.8, 0]] },
  { n: 4, rings: [[-1, 0], [-.05, .56], [.85, 0]] },
  { n: 6, rings: [[-1, 0], [-.4, .46], [.32, .46], [.9, 0]] },
  { n: 6, rings: [[-1, 0], [-.66, .28, 1], [-.36, .48], [.3, .48], [.62, .26, 1], [.95, 0]] },
  { n: 8, rings: [[-1, 0], [-.74, .24, 1], [-.46, .44], [-.12, .52, 1], [.3, .5], [.66, .26, 1], [.95, 0]] },
  { n: 12, rings: [[-1, 0], [-.82, .2, 1], [-.6, .36], [-.32, .47, 1], [0, .5], [.3, .44, 1], [.6, .28], [.84, .12, 1], [1, 0]] },
];
// size (half height as a share of the canvas), glow, motes, orbiting shards, rays per stage
const CRYS_LOOK = [
  { s: .045, g: .14, motes: 3, shards: 0, rays: 0 },
  { s: .072, g: .3, motes: 7, shards: 0, rays: 0 },
  { s: .098, g: .46, motes: 12, shards: 0, rays: 0, core: 1 },
  { s: .123, g: .6, motes: 18, shards: 3, rays: 0, core: 1, flare: 1 },
  { s: .152, g: .78, motes: 26, shards: 5, rays: 8, core: 1, flare: 1, halo: 1 },
  { s: .182, g: 1, motes: 40, shards: 8, rays: 16, core: 1, flare: 1, halo: 2, prism: 1 },
];
const crysRgb = hex => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return [134, 142, 150]; let h = m[1]; if (h.length === 3) h = h.replace(/./g, c => c + c); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const crysMix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const crysCss = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// a convex gem as 3D faces: [vertices], built from rings around the vertical axis
function crysModel(form) {
  const { n, rings } = form, step = Math.PI * 2 / n, faces = [];
  const ring = ([y, r, tw]) => r === 0 ? [[0, y, 0]] : Array.from({ length: n }, (_, i) => { const a = i * step + (tw ? step / 2 : 0); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  for (let k = 0; k < rings.length - 1; k++) {
    const A = ring(rings[k]), B = ring(rings[k + 1]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (A.length === 1) faces.push([A[0], B[i], B[j]]);
      else if (B.length === 1) faces.push([A[i], A[j], B[0]]);
      else if (!!rings[k][2] === !!rings[k + 1][2]) faces.push([A[i], A[j], B[j], B[i]]);
      else if (rings[k + 1][2]) { faces.push([A[i], A[j], B[i]]); faces.push([B[(i + n - 1) % n], A[i], B[i]]); }
      else { faces.push([A[i], B[j], B[i]]); faces.push([A[i], A[j], B[j]]); }
    }
  }
  return faces;
}
const CRYS_MODELS = CRYS_FORMS.map(crysModel);
const CRYS_SHARD = crysModel({ n: 4, rings: [[-1, 0], [0, .42], [1, 0]] });

const CRYS = { cv: null, ctx: null, raf: 0, last: 0, t: 0, ang: 0, spin: 0, stage: 0, frac: 0, scale: 0, paused: false, rgb: [255, 212, 59], motes: [], burst: [], pulseAt: -9, pulseStage: 0 };

// put the canvas in box (once), then keep it in step with the timer
function crystalMount(box) {
  if (CRYS.cv && box.contains(CRYS.cv)) return;
  box.innerHTML = '<canvas class="ff-crystal" aria-hidden="true"></canvas>';
  CRYS.cv = box.firstChild; CRYS.ctx = CRYS.cv.getContext('2d'); CRYS.motes = []; CRYS.burst = []; CRYS.scale = 0; CRYS.pulseAt = -9;
  if (!CRYS.raf) { CRYS.last = performance.now(); CRYS.raf = requestAnimationFrame(crystalFrame); }
}
function crystalSet({ color, stage, frac, paused }) {
  CRYS.rgb = crysRgb(color); CRYS.stage = Math.max(0, Math.min(5, stage | 0)); CRYS.frac = Math.max(0, Math.min(1, frac || 0)); CRYS.paused = !!paused;
}
function crystalPulse(stage) { CRYS.pulseAt = CRYS.t; CRYS.pulseStage = stage; const L = CRYS_LOOK[stage] || CRYS_LOOK[5]; for (let i = 0; i < 26 + stage * 14; i++) { const a = Math.random() * Math.PI * 2, v = .35 + Math.random() * .55; CRYS.burst.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 1 + Math.random() * .9, r: .004 + Math.random() * .006 * (1 + L.g) }); } }

function crystalFrame(now) {
  const cv = CRYS.cv;
  if (!cv || !cv.isConnected || !focusFullOpen) { CRYS.raf = 0; CRYS.cv = null; return; }
  CRYS.raf = requestAnimationFrame(crystalFrame);
  const dt = Math.min(.05, (now - CRYS.last) / 1000); CRYS.last = now;
  const rate = CRYS.paused ? .2 : 1; CRYS.t += dt * rate;
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
  if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  crystalDraw(CRYS.ctx, w, h, dt * rate);
}

function crystalDraw(c, W, H, dt) {
  const t = CRYS.t, st = CRYS.stage, L = CRYS_LOOK[st], N = CRYS_LOOK[Math.min(5, st + 1)], base = CRYS.rgb, U = Math.min(W, H);
  const white = [255, 255, 255], night = [10, 14, 30], lite = crysMix(base, white, .55), pale = crysMix(base, white, .82), deep = crysMix(base, night, .5);
  // grow: jump at each stage, then creep a little toward the next one
  const target = (st < 5 ? L.s + (N.s - L.s) * .35 * CRYS.frac : L.s) * U;
  CRYS.scale = CRYS.scale ? CRYS.scale + (target - CRYS.scale) * Math.min(1, dt * 1.6) : target;
  const pt = t - CRYS.pulseAt, pul = pt < 2.5 ? pt : 9;
  const pop = pul < 2.5 ? 1 + .2 * Math.exp(-3.2 * pul) * Math.sin(9 * pul) : 1, flash = pul < 2.5 ? 1.3 * Math.exp(-2.4 * pul) : 0;
  CRYS.spin = (CRYS.spin || .32) + ((.32 + (pul < 2.5 ? 2.6 * Math.exp(-1.8 * pul) : 0)) - (CRYS.spin || .32)) * Math.min(1, dt * 6);
  CRYS.ang += dt * CRYS.spin;
  const S = CRYS.scale * pop, cx = W / 2, cy = H / 2 + Math.sin(t * .9) * U * .008, glow = Math.min(1.4, L.g + flash * .6);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);

  // halo behind
  c.globalCompositeOperation = 'lighter';
  const hr = Math.min(U * .49, S * (2.2 + glow * 1.4)), hg = c.createRadialGradient(cx, cy, 0, cx, cy, hr);
  hg.addColorStop(0, crysCss(lite, .32 * glow)); hg.addColorStop(.35, crysCss(base, .16 * glow)); hg.addColorStop(1, crysCss(base, 0));
  c.fillStyle = hg; c.beginPath(); c.arc(cx, cy, hr, 0, 7); c.fill();
  // light rays (Sun, Star)
  if (L.rays) for (let layer = 0; layer < (L.prism ? 2 : 1); layer++) {
    const n = layer ? L.rays / 2 : L.rays, rot = t * (layer ? -.05 : .07) + layer * .3, len = Math.min(U * .49, S * (layer ? 3.6 : 2.8)) * (1 - .05 + .05 * Math.sin(t * 1.3 + layer));
    for (let i = 0; i < n; i++) {
      const a = rot + i / n * Math.PI * 2, wa = (layer ? .05 : .085) * (1 + .3 * Math.sin(t * 2 + i)), g = c.createRadialGradient(cx, cy, S * .3, cx, cy, len);
      g.addColorStop(0, crysCss(pale, (layer ? .16 : .22) * glow)); g.addColorStop(.6, crysCss(base, (layer ? .05 : .07) * glow)); g.addColorStop(1, crysCss(base, 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, len, a - wa, a + wa); c.closePath(); c.fill();
    }
  }
  // halo rings (Sun one, Star two), gently breathing
  for (let i = 0; i < (L.halo || 0); i++) {
    const r = S * (1.75 + i * .5) * (1 + .025 * Math.sin(t * 1.4 + i * 2));
    c.strokeStyle = crysCss(pale, .2 - i * .06); c.lineWidth = U * (.004 - i * .0015); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.setLineDash([U * .006, U * .02]); c.lineDashOffset = -t * U * .02 * (i ? -1 : 1); c.strokeStyle = crysCss(pale, .35 - i * .1); c.beginPath(); c.arc(cx, cy, r + U * .008, 0, 7); c.stroke(); c.setLineDash([]);
  }

  // orbiting shards: behind first, then the gem, then the ones in front
  const shards = [];
  for (let i = 0; i < L.shards; i++) {
    const a = t * (.5 + (i % 3) * .07) + i / L.shards * Math.PI * 2, rx = S * (1.35 + (i % 2) * .25), z = Math.sin(a);
    shards.push({ x: cx + Math.cos(a) * rx, y: cy + z * S * .28 + Math.sin(t * 1.7 + i) * S * .08 - S * .1, z, s: S * (.16 + (i % 3) * .035) * (.8 + .2 * (z + 1) / 2), spin: t * (1.2 + i * .13) + i });
  }
  c.globalCompositeOperation = 'source-over';
  for (const sh of shards) if (sh.z < 0) crysGem(c, CRYS_SHARD, sh.x, sh.y, sh.s, sh.spin, base, lite, deep, .55 + .45 * (1 + sh.z), 0);

  // the gem
  const sil = crysGem(c, CRYS_MODELS[st], cx, cy, S, CRYS.ang, base, lite, deep, 1, L.core ? Math.min(.75, glow) + flash * .4 : glow * .5, t, L.prism);
  // pulse flash over the gem
  if (flash > .02) { c.globalCompositeOperation = 'lighter'; c.save(); c.clip(sil); c.fillStyle = crysCss(white, Math.min(.8, flash * .55)); c.fillRect(0, 0, W, H); c.restore(); }
  c.globalCompositeOperation = 'source-over';
  for (const sh of shards) if (sh.z >= 0) crysGem(c, CRYS_SHARD, sh.x, sh.y, sh.s, sh.spin, base, lite, deep, 1, .3);

  c.globalCompositeOperation = 'lighter';
  // lens flare cross on the tip (Flare and up)
  if (L.flare) {
    const tw = .65 + .35 * Math.sin(t * 2.3), fx = cx, fy = cy - S * .98, fl = S * (.6 + .5 * L.g) * tw * (1 + flash);
    crysSpark(c, fx, fy, fl, U * .006, pale, .7 * tw);
  }
  // twinkling glints on the facets
  const gl = 2 + st * 2;
  for (let i = 0; i < gl; i++) {
    const ph = i * 2.39, k = Math.pow(Math.max(0, Math.sin(t * (1.1 + i * .17) + ph)), 10); if (k < .03) continue;
    const gx = cx + Math.sin(ph * 3.1) * S * .32, gy = cy + Math.cos(ph * 1.7) * S * .62;
    crysSpark(c, gx, gy, S * (.18 + .1 * (i % 3)) * k, U * .004, L.prism ? crysMix(white, [[255, 150, 200], [150, 220, 255], [255, 240, 150]][i % 3], .5) : white, .9 * k);
  }
  // drifting motes
  const want = L.motes;
  while (CRYS.motes.length < want) CRYS.motes.push(crysMote(true));
  if (CRYS.motes.length > want) CRYS.motes.length = want;
  for (const m of CRYS.motes) {
    m.life += dt; if (m.life > m.max) Object.assign(m, crysMote(false));
    const k = m.life / m.max, a = Math.sin(Math.PI * k) * m.a * (.6 + .4 * L.g);
    const x = cx + (m.x + Math.sin(t * m.sw + m.ph) * .02) * U, y = cy + (m.y - m.vy * m.life) * U, r = m.r * U * (1 + .5 * L.g);
    const g = c.createRadialGradient(x, y, 0, x, y, r * 3); g.addColorStop(0, crysCss(pale, a)); g.addColorStop(.3, crysCss(lite, a * .5)); g.addColorStop(1, crysCss(base, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 3, 0, 7); c.fill();
  }
  // pulse: shockwaves and burst
  if (pul < 2.5) for (let i = 0; i < 2; i++) {
    const q = pul - i * .22; if (q <= 0 || q > 1.5) continue;
    const r = S * (.8 + q * (2.2 + CRYS.pulseStage * .25)), a = (1 - q / 1.5) * (.7 - i * .25);
    c.strokeStyle = crysCss(i ? lite : pale, a); c.lineWidth = U * .012 * (1 - q / 1.6); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
  }
  CRYS.burst = CRYS.burst.filter(p => (p.life += dt) < p.max);
  for (const p of CRYS.burst) {
    const k = p.life / p.max, d = (1 - Math.exp(-3 * p.life)) / 3, x = cx + p.vx * d * U * .9, y = cy + p.vy * d * U * .9 + p.life * p.life * U * .01, r = p.r * U * (1 - k * .6);
    const g = c.createRadialGradient(x, y, 0, x, y, r * 2.5); g.addColorStop(0, crysCss(white, 1 - k)); g.addColorStop(.4, crysCss(lite, (1 - k) * .6)); g.addColorStop(1, crysCss(base, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.5, 0, 7); c.fill();
  }
  c.globalCompositeOperation = 'source-over';
}
function crysMote(fresh) { return { x: (Math.random() - .5) * .42, y: .1 + Math.random() * .18, vy: .02 + Math.random() * .035, sw: .6 + Math.random(), ph: Math.random() * 6, life: fresh ? Math.random() * 4 : 0, max: 3.5 + Math.random() * 3, r: .002 + Math.random() * .0035, a: .5 + Math.random() * .5 }; }
// a 4-point sparkle
function crysSpark(c, x, y, len, wid, col, a) {
  if (len <= 0 || a <= 0) return;
  for (const [dx, dy, k] of [[1, 0, 1], [0, 1, 1], [.7, .7, .45], [.7, -.7, .45]]) {
    const g = c.createLinearGradient(x - dx * len * k, y - dy * len * k, x + dx * len * k, y + dy * len * k);
    g.addColorStop(0, crysCss(col, 0)); g.addColorStop(.5, crysCss(col, a)); g.addColorStop(1, crysCss(col, 0));
    c.strokeStyle = g; c.lineWidth = wid * (k < 1 ? .6 : 1); c.lineCap = 'round'; c.beginPath(); c.moveTo(x - dx * len * k, y - dy * len * k); c.lineTo(x + dx * len * k, y + dy * len * k); c.stroke();
  }
  const g = c.createRadialGradient(x, y, 0, x, y, wid * 4); g.addColorStop(0, crysCss([255, 255, 255], a)); g.addColorStop(1, crysCss(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, wid * 4, 0, 7); c.fill();
}
// draw one glassy gem; returns its outline as a Path2D (for the flash)
function crysGem(c, faces, cx, cy, S, ang, base, lite, deep, alpha, core, t = 0, prism = 0) {
  const ca = Math.cos(ang), sa = Math.sin(ang), tilt = .32, ct = Math.cos(tilt), stl = Math.sin(tilt);
  const P = v => { const x = v[0] * ca - v[2] * sa, z0 = v[0] * sa + v[2] * ca, y = v[1] * ct - z0 * stl, z = v[1] * stl + z0 * ct; return [x, y, z]; };
  const Ld = [-.45, -.7, .55], Ln = Math.hypot(...Ld), Lx = Ld[0] / Ln, Ly = Ld[1] / Ln, Lz = Ld[2] / Ln, Hx = Lx, Hy = Ly, Hz = Lz + 1, Hn = Math.hypot(Hx, Hy, Hz);
  const front = [], back = [], sil = new Path2D();
  for (const f of faces) {
    const p = f.map(P), u = p[1].map((v, i) => v - p[0][i]), w = p[2].map((v, i) => v - p[0][i]);
    let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0];
    const ctr = [0, 1, 2].map(i => p.reduce((a, q) => a + q[i], 0) / p.length);
    if (nx * ctr[0] + ny * ctr[1] + nz * ctr[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const pts = p.map(q => [cx + q[0] * S, cy + q[1] * S]);
    (nz > 0 ? front : back).push({ pts, nx, ny, nz, z: ctr[2] });
  }
  const poly = (pts, path) => { const q = path || new Path2D(); q.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) q.lineTo(pts[i][0], pts[i][1]); q.closePath(); return q; };
  c.save(); c.globalAlpha = alpha; c.lineJoin = 'round';
  // the far side, seen through the glass
  c.globalCompositeOperation = 'source-over';
  for (const f of back) { const l = Math.max(0, -(f.nx * Lx + f.ny * Ly)); c.fillStyle = crysCss(crysMix(deep, base, .25 + .4 * l), .78); c.fill(poly(f.pts)); }
  // inner light
  if (core > 0) {
    c.globalCompositeOperation = 'lighter';
    const r = S * (.45 + .25 * core) * (1 + .06 * Math.sin(t * 2.1)), g = c.createRadialGradient(cx, cy - S * .1, 0, cx, cy - S * .1, r);
    g.addColorStop(0, crysCss([255, 255, 255], .5 * Math.min(1, core))); g.addColorStop(.35, crysCss(lite, .32 * Math.min(1, core))); g.addColorStop(1, crysCss(base, 0));
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy - S * .1, r, 0, 7); c.fill();
  }
  // near side: glassy, lit facets
  c.globalCompositeOperation = 'source-over';
  for (const f of front) {
    const lam = Math.max(0, f.nx * Lx + f.ny * Ly + f.nz * Lz), sp = Math.pow(Math.max(0, (f.nx * Hx + f.ny * Hy + f.nz * Hz) / Hn), 28);
    const path = poly(f.pts); poly(f.pts, sil);
    const xs = f.pts.map(q => q[0]), ys = f.pts.map(q => q[1]), g = c.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    const col = crysMix(lam < .5 ? crysMix(deep, base, lam * 2) : crysMix(base, lite, (lam - .5) * 2), [255, 255, 255], Math.min(.7, sp * .7));
    g.addColorStop(0, crysCss(crysMix(col, [255, 255, 255], .18), .5 + .3 * lam)); g.addColorStop(1, crysCss(col, .36 + .3 * lam));
    c.fillStyle = g; c.fill(path);
  }
  // shimmer band sweeping across the gem
  if (t) {
    c.save(); c.clip(sil); c.globalCompositeOperation = 'lighter';
    const ph = ((t * .22) % 1.7) - .35, x0 = cx - S * 1.2 + ph * S * 2.4, g = c.createLinearGradient(x0 - S * .35, cy - S, x0 + S * .35, cy + S * .4);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${prism ? .42 : .32})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(cx - S * 2, cy - S * 1.5, S * 4, S * 3);
    if (prism) { const h = c.createLinearGradient(cx - S * .6, cy - S, cx + S * .6, cy + S); [[255, 120, 170], [255, 220, 120], [140, 255, 200], [120, 180, 255], [200, 140, 255]].forEach((q, i, A) => h.addColorStop(i / (A.length - 1), crysCss(q, .1 + .05 * Math.sin(t * 1.5 + i)))); c.fillStyle = h; c.fillRect(cx - S * 2, cy - S * 1.5, S * 4, S * 3); }
    c.restore();
  }
  // crisp edges
  c.globalCompositeOperation = 'lighter';
  for (const f of front) { const sp = Math.max(0, f.nx * Lx + f.ny * Ly + f.nz * Lz); c.strokeStyle = crysCss(lite, (.2 + .4 * sp) * (faces.length > 60 ? .6 : 1)); c.lineWidth = Math.max(.75, S * (faces.length > 60 ? .008 : .012)); c.stroke(poly(f.pts)); }
  c.restore();
  return sil;
}

// a small still crystal for the timer bar and friends' gardens; pct 0 to 1 grows it
function crystalSvg(color, pct = 1, size = 40) {
  const p = Math.max(0, Math.min(1, pct)), b = crysRgb(color), li = crysCss(crysMix(b, [255, 255, 255], .6)), mid = crysCss(crysMix(b, [255, 255, 255], .2)), dk = crysCss(crysMix(b, [10, 14, 30], .45));
  const h = 14 + 12 * p, w = h * .5, y0 = 32 - h, y1 = 32 - h * .38, y2 = 32 + h * .3, y3 = 32 + h * .85, k = w * .35;
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" class="crystalsvg" aria-hidden="true">
    <circle cx="32" cy="32" r="${(h + 4).toFixed(1)}" fill="${crysCss(b, .1 + .25 * p)}"/>
    <polygon points="32,${y0} ${32 - w},${y1} ${32 - w},${y2} 32,${y3}" fill="${mid}"/><polygon points="32,${y0} ${32 + w},${y1} ${32 + w},${y2} 32,${y3}" fill="${dk}"/>
    <polygon points="32,${y0} ${32 - k},${y1} ${32 - k},${y2} 32,${y3} ${32 + k},${y2} ${32 + k},${y1}" fill="${li}" opacity=".85"/>
    <polygon points="32,${y0} ${32 - k},${y1} ${32 + k},${y1}" fill="#fff" opacity=".7"/>
    <path d="M32 ${y0}L${32 - w} ${y1}V${y2}L32 ${y3}L${32 + w} ${y2}V${y1}Z" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
}
