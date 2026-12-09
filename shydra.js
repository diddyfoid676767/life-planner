'use strict';
/* The Hydra of a Thousand Lies (2.106: the sixth Souls boss, was the Excuse Hydra). A giant swamp serpent with a
   scaly dark-green body and several long necks, each head with different coloured eyes and a forked tongue, in
   the Drowning Marsh: a misty black bog with dead trees, sinking stone paths and glowing will-o'-wisps.
   Many heads, poison and spit: each head does one thing, so the attack mix changes as heads grow and die
   (see boss-souls/plan.md). You beat it by picking heads off and keeping out of the puddles.
   - Heads: Biter (red eyes: bites down on marked circles in turn), Spitter (green: arcing venom balls),
     Hisser (violet: a gas cone that makes you drowsy). It starts with a Biter and a Spitter.
   - It grows a head every 20 s (up to 5, of a random kind). Every third heavy hit, or any Cleave skill, cuts
     a head off and does 50% more. Lose every head and it reels. Tail Sweep: a low sweep all round it (jump it).
   - 70%: venom leaves burning puddles that last, and heads grow every 12 s.
   - 40% The Marsh Rises: the bog floods and only some stone paths stay above it; Spitters fire 5-ball spreads.
   - 15% Endless Lies: two heads grow back for each one cut, and all its heads strike down one lane together. */

const HY_KEY = 'Excuse Hydra';
const HY_MV = {
  bite: { n: 'Bite Flurry', w: .7, d: .2, r: 1.4, open: .8, cd: 1.6, delay: [.2, .3, .4, .5] },
  spit: { n: 'Venom Spit', w: .75, d: .16, r: 1.7, open: .7, cd: 2.4 },
  hiss: { n: 'Hiss', w: .8, d: .1, r: 7.5, arc: .45, open: .8, cd: 4 },
  tail: { n: 'Tail Sweep', w: .7, d: .22, r: 7.4, open: 1, cd: 4, low: 1 },
  spread: { n: 'Venom Spread', w: .85, d: .14, r: 1.4, open: .8, ph: 2, cd: 4 },
  lunge: { n: 'Many-Headed Lunge', w: 1.1, d: .38, wid: 3.4, len: 12, open: 2, ph: 3, cd: 7 },
};
const HY_PH = [{ at: 1, n: 'A Thousand Lies', sp: 1.0 }, { at: .7, n: 'Burning Venom', sp: 1.08 }, { at: .4, n: 'The Marsh Rises', sp: 1.16 }, { at: .15, n: 'Endless Lies', sp: 1.3 }];
const HY_KIND = { biter: { col: '#ff4d4d', n: 'Biter' }, spitter: { col: '#a9e34b', n: 'Spitter' }, hisser: { col: '#b197fc', n: 'Hisser' } };
const HY_SLOT = [[0, 0], [-1.1, .1], [1.1, .1], [-2, .35], [2, .35]];
const HY_STONES = [[0, 6.5], [-5.6, 3.3], [5.6, 3.3], [-7.4, -3], [7.4, -3], [-3.2, -8.6], [3.2, -8.6], [0, 0]];
const HY_RINGS = 22, HY_SIDES = 8;
let HY_V = null;
const hyV = () => HY_V || (HY_V = { up: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3(), p: new THREE.Vector3(), q: new THREE.Vector3() });

// ---------- the body ----------
// a tube drawn each frame through a few points (root-local), tapering from r0 to r1
function hyTubeMesh(mat) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(HY_RINGS * HY_SIDES * 3), idx = [];
  for (let r = 0; r < HY_RINGS - 1; r++) for (let q = 0; q < HY_SIDES; q++) { const a = r * HY_SIDES + q, b = r * HY_SIDES + (q + 1) % HY_SIDES, c = a + HY_SIDES, d = b + HY_SIDES; idx.push(a, c, b, b, c, d); }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.frustumCulled = false; return m;
}
function hyTube(mesh, curve, r0, r1, bumps = 0) {
  const pos = mesh.geometry.attributes.position.array, V = hyV();
  for (let r = 0; r < HY_RINGS; r++) {
    const u = r / (HY_RINGS - 1); curve.getPoint(u, V.p); curve.getTangent(u, V.t);
    V.n.crossVectors(V.t, V.up); if (V.n.lengthSq() < 1e-4) V.n.set(1, 0, 0); V.n.normalize(); V.b.crossVectors(V.n, V.t).normalize();
    const rad = (r0 + (r1 - r0) * u) * (1 + Math.sin(u * 30) * bumps);
    for (let q = 0; q < HY_SIDES; q++) { const a = q / HY_SIDES * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), o = (r * HY_SIDES + q) * 3; pos[o] = V.p.x + (V.n.x * cs + V.b.x * sn) * rad; pos[o + 1] = V.p.y + (V.n.y * cs + V.b.y * sn) * rad; pos[o + 2] = V.p.z + (V.n.z * cs + V.b.z * sn) * rad; }
  }
  mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.computeVertexNormals(); mesh.geometry.computeBoundingSphere();
}
function hyMake() {
  const root = new THREE.Group(), mats = [], rnd = seeded('hydra');
  const mat = (c, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .1, ...o }); mats.push(m); return m; };
  const scale = mat('#2f4a2a', { flatShading: true }), scale2 = mat('#263d23', { flatShading: true }), belly = mat('#6b7a3a', { roughness: .7 }), spine = mat('#c9c08a', { roughness: .6 });
  const add = (geo, m, x, y, z, p = root) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; p.add(me); return me; };
  // the great body, half sunk in the bog, with a ridge of spines
  const body = new THREE.Group(); root.add(body);
  const torso = add(is3rock(new THREE.IcosahedronGeometry(2.6, 2), rnd, .05), scale, 0, 1.1, -.6, body); torso.scale.set(1.25, .8, 1.5);
  add(new THREE.SphereGeometry(2.2, 16, 10, 0, Math.PI * 2, Math.PI * .45, Math.PI * .4), belly, 0, 1.25, .2, body).scale.set(1.05, .9, 1.4);
  for (let i = 0; i < 7; i++) { const s = add(new THREE.ConeGeometry(.28 - i * .02, 1.3 - i * .1, 5), spine, 0, 3.05 - i * .14, 1 - i * .7, body); s.rotation.x = -.6; }
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, h = rnd() * .9, p = add(new THREE.DodecahedronGeometry(.3 + rnd() * .3, 0), rnd() < .5 ? scale : scale2, Math.cos(a) * 2.6 * (1 - h * .5), 1 + h * 1.8, -.6 + Math.sin(a) * 3.2 * (1 - h * .5), body); p.scale.y = .5; }
  // the tail: a long tube curling round behind it (it sweeps all the way round)
  const tailG = new THREE.Group(); root.add(tailG);
  const tail = hyTubeMesh(scale); tailG.add(tail);
  hyTube(tail, new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1, -3.2), new THREE.Vector3(1.4, .6, -5.4), new THREE.Vector3(3.8, .35, -6.2), new THREE.Vector3(6.2, .3, -4.8), new THREE.Vector3(7.2, .25, -2.4)]), 1.2, .12, .03);
  const tip = add(new THREE.ConeGeometry(.25, 1, 5), spine, 7.4, .3, -1.9, tailG); tip.rotation.x = Math.PI / 2;
  const glow = new THREE.PointLight('#a9e34b', .8, 9, 2); glow.position.set(0, 4, 2.5); root.add(glow);
  const S = sbFake(root, { body: torso }, { body, tailG, mats, glow, heads: [], dispose: () => mats.forEach(m => m.dispose()) });
  S.cm = mats[0]; S.mat = { scale, scale2, belly, spine, mat };
  return S;
}
// a head on a long neck, of one kind (it grows out of its slot)
function hyHead(S, kind, slot) {
  const M = S.mat, k = HY_KIND[kind], g = new THREE.Group(), rnd = Math.random;
  const eyeM = new THREE.MeshStandardMaterial({ color: k.col, emissive: k.col, emissiveIntensity: 2.4 }); S.mats.push(eyeM);
  const add = (geo, m, x, y, z, p = g) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; p.add(me); return me; };
  const skull = add(new THREE.BoxGeometry(.9, .6, 1.2, 2, 1, 2), M.scale, 0, .1, .2); skull.scale.set(1, 1, 1);
  const snout = add(new THREE.CylinderGeometry(.3, .44, 1.1, 6), M.scale2, 0, 0, 1.2); snout.rotation.x = Math.PI / 2;
  const jaw = new THREE.Group(); jaw.position.set(0, -.15, .1); g.add(jaw); add(new THREE.BoxGeometry(.7, .18, 1.6), M.belly, 0, -.1, .8, jaw);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const t = add(new THREE.ConeGeometry(.05, .2, 4), M.spine, s * (.28 - i * .03), -.12, 1.55 - i * .3); t.rotation.x = Math.PI; const u = add(new THREE.ConeGeometry(.045, .18, 4), M.spine, s * (.26 - i * .03), .05, 1.4 - i * .3, jaw); void u; }
  // horns and frills: each kind its own
  if (kind === 'biter') for (const s of [-1, 1]) { const h = add(new THREE.ConeGeometry(.1, .7, 5), M.spine, s * .3, .5, -.2); h.rotation.set(-.9, 0, -s * .3); }
  if (kind === 'spitter') { for (let i = 0; i < 5; i++) { const f = add(new THREE.ConeGeometry(.05, .5, 4), eyeM, (i - 2) * .15, .45, -.25); f.rotation.x = -1.1; } add(new THREE.SphereGeometry(.3, 8, 6), M.belly, 0, -.3, .3).scale.set(1, .7, 1.4); }
  if (kind === 'hisser') for (const s of [-1, 1]) { const f = add(new THREE.CircleGeometry(.8, 7, 0, Math.PI), M.scale2, s * .5, .1, -.1); f.material = M.scale2; f.rotation.set(0, s * 1.2, s * .3); }
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(.1, 8, 6), eyeM, s * .36, .28, .55);
  const tongue = new THREE.Group(); tongue.position.set(0, -.12, 1.7); g.add(tongue); for (const s of [-1, 1]) { const t = add(new THREE.CylinderGeometry(.02, .03, .45, 4), new THREE.MeshBasicMaterial({ color: '#c2255c' }), s * .06, 0, .2, tongue); t.rotation.set(Math.PI / 2, 0, s * .25); }
  const gl = soSprite('flare_01', k.col, .9, .5); gl.position.set(0, .3, .6); g.add(gl);
  S.root.add(g);
  const neck = hyTubeMesh(M.scale); S.root.add(neck);
  const anchor = new THREE.Vector3(HY_SLOT[slot][0] * .9, 2.4 + HY_SLOT[slot][1], 1.4);
  const H = { kind, slot, g, jaw, tongue, eyeM, gl, neck, anchor, p: anchor.clone(), want: new THREE.Vector3(), mode: 'grow', t: 0, grow: 0, alive: true, ph: rnd() * 9, curve: new THREE.CatmullRomCurve3([anchor.clone(), anchor.clone(), anchor.clone(), anchor.clone()]) };
  S.heads.push(H); return H;
}

// ---------- the arena: the Drowning Marsh ----------
function hyScene(S, low) {
  sbLights(S, low, { bg: '#050806', fog: '#121a14', dens: .03, sky: '#7a8f7a', ground: '#14120a', hemi: .8, key: '#c8e0d0', keyI: .9, keyAt: [-8, 26, -6] });
  const W = new THREE.Group(); S.add(W); const rnd = seeded('drowning-marsh'), m = (geo, col, x, y, z, glow) => is3mesh(geo, col, x, y, z, W, glow);
  const fl = m(new THREE.CylinderGeometry(19, 19.5, .6, 48), '#1e2418', 0, -.3, 0); fl.receiveShadow = true;
  // black bog pools, glossy, and mud
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r = 3 + rnd() * 12, p = new THREE.Mesh(new THREE.CircleGeometry(.8 + rnd() * 2.2, 14), new THREE.MeshStandardMaterial({ color: '#0b120e', roughness: .12, metalness: .4 })); p.rotation.x = -Math.PI / 2; p.position.set(Math.sin(a) * r, .012 + i * .0004, Math.cos(a) * r); p.receiveShadow = true; W.add(p); }
  for (let i = 0; i < 10; i++) sbDecal(W, (rnd() - .5) * 24, (rnd() - .5) * 24, 2 + rnd() * 3, '#2a2a14', .4, 'dirt_02');
  // the stone paths: slabs that stay above the bog when it rises (some of them)
  SO.hyStones = HY_STONES.map(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); W.add(g); const s = is3mesh(is3rock(new THREE.CylinderGeometry(2, 2.2, .3, 9), rnd, .08), '#5a5e52', 0, .1, 0, g); s.receiveShadow = true; for (let j = 0; j < 3; j++) is3mesh(new THREE.CircleGeometry(.4 + rnd() * .3, 7), '#3f5a30', (rnd() - .5) * 2, .26, (rnd() - .5) * 2, g).rotation.x = -Math.PI / 2; const ring = sbFloor(new THREE.RingGeometry(2.05, 2.35, 36), '#69db7c', x, z, 0, 0, .27); return { i, x, z, r: 2.1, g, ring, sink: 0 }; });
  // the bog that rises (the Marsh Rises)
  SO.hyWater = new THREE.Mesh(new THREE.CircleGeometry(19, 48), new THREE.MeshStandardMaterial({ color: '#16241a', roughness: .1, metalness: .5, transparent: true, opacity: .9 })); SO.hyWater.rotation.x = -Math.PI / 2; SO.hyWater.position.y = -.4; SO.hyWater.receiveShadow = true; S.add(SO.hyWater);
  // dead trees, reeds, roots
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2 + rnd() * .2, r = 15 + rnd() * 3.5, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 7 + rnd() * 7;
    const t = m(is3rock(new THREE.CylinderGeometry(.25, .7, h, 7, 4), rnd, .1), '#2a2620', x, h / 2 - .2, z); t.rotation.set((rnd() - .5) * .25, 0, (rnd() - .5) * .25);
    for (let j = 0; j < 3; j++) { const b = m(new THREE.CylinderGeometry(.05, .16, 2.5 + rnd() * 2, 5), '#2a2620', x + (rnd() - .5), h * (.5 + rnd() * .4), z + (rnd() - .5)); b.rotation.set((rnd() - .5) * 2.2, rnd() * 6, (rnd() - .5) * 2.2); }
    for (let j = 0; j < 2; j++) { const mo = m(new THREE.CylinderGeometry(.02, .02, 1.5 + rnd() * 1.5, 3), '#5a6a4a', x + (rnd() - .5) * 1.2, h * .7, z + (rnd() - .5) * 1.2); mo.castShadow = false; }
  }
  for (let i = 0; i < (low ? 40 : 90); i++) { const a = rnd() * 6.28, r = 9 + rnd() * 7, rd = m(new THREE.ConeGeometry(.04, .9 + rnd() * .9, 3), rnd() < .5 ? '#4a5a30' : '#5a6a3a', Math.sin(a) * r, .45, Math.cos(a) * r); rd.rotation.set((rnd() - .5) * .4, 0, (rnd() - .5) * .4); rd.castShadow = false; }
  // 2.107: two mossy rock mounds to fight from (jump up), and poison pools that never drain
  for (const [x, z] of [[-9, 4.5], [9.2, 3]]) { sbLedge(W, { x, z, r: 1.5, h: 1.05 }, '#4a5040', '#3f5a2a', rnd); }
  SO.hyToxic = [[-4.5, 1], [4.6, -1.2], [-2.6, 5.4]];
  // will-o'-wisps
  SO.hyWisps = [];
  for (let i = 0; i < (low ? 6 : 12); i++) { const sp = soSprite('light_01', '#96f2d7', 1.2, .7), c = soSprite('flare_01', '#e6fcf5', .35, .9); sp.add(c); S.add(sp); SO.hyWisps.push({ sp, a: rnd() * 6.28, r: 10 + rnd() * 5, y: 1 + rnd() * 3, v: (rnd() - .5) * .3, ph: rnd() * 9 }); }
  // swamp-light braziers on stumps (lit in the intro)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .25, r = 13.6, x = Math.cos(a) * r, z = Math.sin(a) * r; m(new THREE.CylinderGeometry(.5, .6, .8, 8), '#2a2620', x, .4, z); sbFire(W, x, .9, z, { k: .55, col: '#96f2d7', core: '#e6fcf5', lcol: '#63e6be' }); }
  sbMist(low ? 8 : 16, '#3a4a3a', { size: 10, op: .13, r: 13, y: .3 });
  sbMotes(low ? 10 : 30, '#c0eb75', { size: .06, y0: .4, y1: 4, drift: .12 });
  SO.gs = hyMake(); SO.gol = SO.gs; S.add(SO.gs.root);
  // it starts with a Biter and a Spitter
  hyHead(SO.gs, 'biter', 1); hyHead(SO.gs, 'spitter', 2); SO.gs.heads.forEach(H => { H.grow = 1; H.mode = 'idle'; });
  SO.hyStart = SO.gs.heads.map(H => H.kind).join();
}

// ---------- the fight ----------
function hyToxicOn() {
  for (const [x, z] of SO.hyToxic || []) sbPool(x, z, 1.6, { col: '#3a5a12', op: .55, puffs: 3, tex: 'smoke_03', pcol: '#94d82d', pop: .22, py: .4, chip: .016, tick: .45,
    onIn: () => { if (!SO.hyToxSeen) { SO.hyToxSeen = 1; soPop('☠️ Poison bog: it eats at you. The rock mounds are high ground', 'bad'); } } });
}
function hyStart() {
  Object.assign(SO.B, { x: 0, z: -5.5, face: 0, state: 'sleep' });
  SO.hyHeavy = 0; SO.hyGrowT = 20; SO.hyRegrow = []; SO.hyMarshT = 6; SO.hyMarsh = null; SO.hyPuddles = 0; SO.hyLunge = null;
}
const hyAlive = () => SO.gs.heads.filter(H => H.alive);
const hyOf = kind => hyAlive().filter(H => H.kind === kind);
function hyGrow(kind, quiet) {
  const S = SO.gs, al = hyAlive(); if (al.length >= 5) return null;
  const used = new Set(al.map(H => H.slot)), slot = [0, 1, 2, 3, 4].find(i => !used.has(i)), ks = Object.keys(HY_KIND);
  const H = hyHead(S, kind || ks[Math.floor(Math.random() * 3)], slot);
  if (!quiet) { soPop(`🐍 A new head grows: a ${HY_KIND[H.kind].n}`, 'bad'); soSnd('h_grow', SO.B, { gap: 100 }); }
  return H;
}
// cut a head off: the one you hit, or the nearest
function hyCut(part) {
  const al = hyAlive(); if (!al.length) return;
  const M = SO.me, B = SO.B, V = new THREE.Vector3();
  let H = part && /^[hn]\d/.test(part) ? al.find(h => h.slot === +part[1]) : null;
  if (!H) { let bd = 1e9; for (const h of al) { V.setFromMatrixPosition(h.g.matrixWorld); const d = Math.hypot(V.x - M.x, V.z - M.z); if (d < bd) { bd = d; H = h; } } }
  H.alive = false; H.mode = 'cut'; H.t = 0;
  V.setFromMatrixPosition(H.g.matrixWorld);
  soBurst(V, { tex: 'circle_05', col: '#5c940d', n: 10, size: .5, life: .8, speed: 6, grav: 14, add: false, op: .9 }); soSnd('h_cut', B, { gap: 50 }); SO.shake = Math.max(SO.shake || 0, .4);
  const left = hyAlive().length;
  soPop(`🪓 A head is cut off! (${left} left)`, 'good');
  if (soPhase() >= 3) { SO.hyRegrow.push(3, 3.6); if (!SO.hyRegrowSeen) { SO.hyRegrowSeen = 1; soPop('🐍 Endless Lies: two grow back for each one cut', 'bad'); } }
  if (!left) { B.state = 'reel'; B.t = 4; B.queue = []; soClearTele(); SO.atkId++; soPop('💫 No heads left: it reels. Hit it now', 'good'); soSnd('h_roar', B, { gap: 100, rate: .7 }); }
}
function hyAlways(dt, ph, sp) {
  const B = SO.B, M = SO.me, S = SO.gs;
  // new heads
  if (B.state !== 'sleep' && !SO.over && (SO.hyGrowT -= dt) <= 0) { SO.hyGrowT = ph >= 1 ? 12 : 20; hyGrow(); }
  SO.hyRegrow = SO.hyRegrow.map(t => t - dt);
  while (SO.hyRegrow.length && SO.hyRegrow[0] <= 0) { SO.hyRegrow.shift(); hyGrow(); }
  S.heads = S.heads.filter(H => { if (H.alive || H.t < 1.6) return true; sbKill(H.g); sbKill(H.neck); return false; });
  for (const H of S.heads) H.t += dt;
  // the Marsh Rises: the bog floods; only the stones that stay up are safe
  if (ph >= 2 && !SO.over && B.state !== 'sleep') {
    const Mr = SO.hyMarsh;
    if (!Mr && (SO.hyMarshT -= dt) <= 0) {
      const ids = SO.hyStones.map(s => s.i).sort(() => Math.random() - .5), safe = ids.slice(0, 3);
      SO.hyMarsh = { on: 1, t: 0, warn: 2.4 / Math.sqrt(sp), dur: 4.5, safe, tk: .4 };
      SO.hyStones.forEach(s => { s.safe = safe.includes(s.i); });
      soPop('🌊 The Marsh Rises: get onto a glowing stone', 'bad'); soSnd('h_splash', M, { gap: 200, rate: .6, vol: 1.2 });
    }
    if (SO.hyMarsh) {
      const R = SO.hyMarsh; R.t += dt;
      const up = R.t < R.warn ? R.t / R.warn : R.t < R.warn + R.dur ? 1 : Math.max(0, 1 - (R.t - R.warn - R.dur) / .8);
      SO.hyWater.position.y = -.4 + up * .62;
      SO.hyStones.forEach(s => { s.ring.material.opacity = s.safe ? .35 + Math.sin(SO.time * 8) * .2 : 0; s.g.position.y = s.safe ? 0 : -up * .5; });
      if (R.t > R.warn && R.t < R.warn + R.dur && M.y < .3 && !hyOnSafe(M.x, M.z)) { M.slow = Math.max(M.slow || 0, .3); if ((R.tk -= dt) <= 0) { R.tk = .6; sbChip(.04); soBurst(new THREE.Vector3(M.x, .3, M.z), { tex: 'smoke_03', col: '#2b3a2a', n: 2, size: .8, life: .5, speed: 1, add: false, op: .6 }); } }
      if (R.t > R.warn + R.dur + .8) { SO.hyMarsh = null; SO.hyMarshT = 10 / sp; SO.hyWater.position.y = -.4; SO.hyStones.forEach(s => { s.g.position.y = 0; s.ring.material.opacity = 0; }); }
    }
  }
}
const hyOnSafe = (x, z) => SO.hyStones.some(s => s.safe && Math.hypot(x - s.x, z - s.z) < s.r);
// venom where it lands: from 70% it leaves a burning puddle that lasts
function hyVenom(x, z, r) {
  soBurst(new THREE.Vector3(x, .3, z), { tex: 'circle_05', col: '#a9e34b', n: 6, size: .5, life: .6, speed: 4, grav: 12, up: 1, add: false, op: .9 }); soSnd('h_splash', { x, z }, { gap: 40, rate: 1.3, vol: .6 });
  if (soPhase() < 1) return;
  SO.hyPuddles++;
  sbZone(x, z, r * .9, 7, { col: '#82c91e', op: .35, alpha: 'scorch_01', puffs: 2, tex: 'smoke_03', pcol: '#a9e34b', pop: .25, py: .4, glow: 1, chip: .03, tick: .5, first: .2,
    onIn: () => { SO.me.slow = Math.max(SO.me.slow || 0, .2); if (!SO.hyPudSeen) { SO.hyPudSeen = 1; soPop('🧪 Burning venom: the puddles last, stay out of them', 'bad'); } } });
}
// where a head is in the world
function hyHeadAt(H) { const v = new THREE.Vector3(); if (H) v.setFromMatrixPosition(H.g.matrixWorld); else v.set(SO.B.x, 4, SO.B.z); if (!H || v.y < .5) v.set(SO.B.x, 4, SO.B.z); return v; }
function hyMove(dt, dist, toP, ph, sp) {
  const B = SO.B;
  B.face += soAng(toP - B.face) * Math.min(1, dt * 1.6 * sp);
  if (dist > 8.5) { const v = 1.2 * sp; B.x += Math.sin(B.face) * v * dt; B.z += Math.cos(B.face) * v * dt; soBossFence(); B.state = 'chase'; } else B.state = 'idle';
}
function hyWeights(dist, ph) {
  const w = {}, b = hyOf('biter').length, s = hyOf('spitter').length, h = hyOf('hisser').length;
  if (b) w.bite = (dist < 9 ? 2.6 : .8) * (1 + b * .25);
  if (s) { w.spit = 2 * (1 + s * .2); if (ph >= 2) w.spread = 2.2; }
  if (h && dist < 8) w.hiss = 2.2;
  if (dist < 7) w.tail = 2;
  if (ph >= 3 && hyAlive().length >= 2) w.lunge = 2.6;
  return w;
}
function hyBegin(a) {
  const B = SO.B, M = SO.me;
  if (a.k === 'lunge') a.ang = Math.atan2(M.x - B.x, M.z - B.z);
  if (a.k === 'hiss') a.ang = Math.atan2(M.x - B.x, M.z - B.z);
  const kind = { bite: 'biter', spit: 'spitter', spread: 'spitter', hiss: 'hisser' }[a.k];
  for (const H of hyAlive()) H.mode = a.k === 'lunge' || a.k === 'tail' ? 'rear' : H.kind === kind ? 'rear' : 'idle';
}
function hyTele(a) {
  const B = SO.B, mv = HY_MV[a.k];
  if (a.k === 'tail') a.tm = sbTele(a, new THREE.RingGeometry(3, mv.r, 48), '#a9e34b', B.x, B.z);
  else if (a.k === 'hiss') a.tm = sbTele(a, new THREE.CircleGeometry(mv.r, 24, Math.PI / 2 - mv.arc, mv.arc * 2), '#b197fc', B.x, B.z, a.ang + Math.PI);
  else if (a.k === 'lunge') a.tm = sbTele(a, sbLaneGeo(mv.wid, mv.len, 1), '#ff6b6b', B.x, B.z, a.ang + Math.PI);
}
function hyTeleStep(a, p) {
  const B = SO.B, M = SO.me; if (!a.tm) return; a.tm.material.opacity = .18 + p * .5; a.tm.position.set(B.x, .06, B.z);
  if (a.k === 'lunge') { if (p < .7) a.ang += soAng(Math.atan2(M.x - B.x, M.z - B.z) - a.ang) * .08; B.face = a.ang; a.tm.rotation.z = a.ang + Math.PI; }
}
function hyStrike(a, ph) {
  const B = SO.B, M = SO.me, mv = HY_MV[a.k], sp = soSpeed();
  if (a.k === 'bite') {
    // each Biter bites down on a marked circle in turn
    const bs = hyOf('biter'), n = Math.max(2, bs.length * 2);
    for (let i = 0; i < n; i++) { const H = bs[i % bs.length], lead = .3 + i * .25; sbMark(M.x + M.vx * lead, M.z + M.vz * lead, mv.r, (.45 + i * .32) / Math.sqrt(sp), { col: '#ff4d4d', mv: { ...mv }, k: 'bite', onFire: m => { H.mode = 'bite'; H.bx = m.x; H.bz = m.z; H.t = 0; soSnd('h_bite', m, { gap: 40 }); soBurst(new THREE.Vector3(m.x, .4, m.z), { tex: 'smoke_03', col: '#2b3a2a', n: 3, size: .7, life: .5, speed: 2, add: false, op: .6 }); } }); }
    sbOpen(B.queue.length ? .2 : mv.open + n * .1);
  }
  else if (a.k === 'spit' || a.k === 'spread') {
    const ss = hyOf('spitter');
    ss.forEach((H, j) => {
      const at = hyHeadAt(H), t = (.9 + j * .15) / Math.sqrt(sp);
      const pts = a.k === 'spread' ? [-2, -1, 0, 1, 2].map(i => { const ang = Math.atan2(M.x - at.x, M.z - at.z) + i * .22, d = Math.hypot(M.x - at.x, M.z - at.z); return [at.x + Math.sin(ang) * d, at.z + Math.cos(ang) * d]; })
        : [[M.x + M.vx * t * .8, M.z + M.vz * t * .8]].concat(j ? [] : [[M.x + (Math.random() - .5) * 4, M.z + (Math.random() - .5) * 4]]);
      pts.forEach(([tx, tz], i) => sbArc(at.x, at.y, at.z, tx, tz, t + i * .05, { r: mv.r, mv: { ...mv }, k: a.k, col: '#a9e34b', peak: 3, mesh: new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), new THREE.MeshBasicMaterial({ color: '#c0eb75' })), trail: { tex: 'circle_05', col: '#a9e34b', n: 1, size: .35, life: .35, speed: .2, op: .8 }, onLand: x => hyVenom(x.tx, x.tz, x.r) }));
      H.mode = 'spit'; H.t = 0;
    });
    soSnd('h_spit', B, { gap: 80 }); if (a.k === 'spread' && !SO.hySpreadSeen) { SO.hySpreadSeen = 1; soPop('🧪 Spitters fire spreads of five now', 'bad'); }
    sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'hiss') {
    if (sbInCone(M.x, M.z, B.x, B.z, a.ang, mv.r, mv.arc + .1) && soHurtBy({ ...mv, k: 'hiss' })) { M.drowsy = Math.max(M.drowsy || 0, 3); soPop('😴 The Hisser\'s gas: drowsy, slower, half stamina', 'bad'); }
    for (let i = 1; i < 4; i++) { const d = i * 2, x = B.x + Math.sin(a.ang) * d, z = B.z + Math.cos(a.ang) * d; sbZone(x, z, .7 + i * .35, 2.5, { col: '#9775fa', op: .1, puffs: 2, tex: 'smoke_03', pcol: '#b197fc', pop: .4, py: 1, h: 2, onIn: () => { M.drowsy = Math.max(M.drowsy || 0, 1.5); } }); }
    hyOf('hisser').forEach(H => { H.mode = 'hiss'; H.t = 0; });
    soSnd('h_hiss', B, { gap: 80 }); sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'tail') {
    const d = soDist(B, M); if (d < mv.r + .3 && d > 2) soHurtBy({ ...mv, k: 'tail' });
    SO.gs.tailSpin = 1; soSnd('h_tail', B, { gap: 60 }); soSnd('g_whoosh', B, { gap: 60, rate: .6 }); SO.rings.push({ x: B.x, z: B.z, r: 3, v: 26, mv: { d: 0 }, m: soRing('#a9e34b'), max: mv.r, hit: 1 });
    sbOpen(B.queue.length ? .2 : mv.open);
  }
  else if (a.k === 'lunge') {
    if (sbInLane(M.x, M.z, B.x, B.z, a.ang, mv.wid, mv.len + 1) && M.y < 1.5) soHurtBy({ ...mv, k: 'lunge' });
    hyAlive().forEach((H, i) => { H.mode = 'lunge'; H.t = 0; const d = 4 + i * 1.7, s = (i % 2 ? 1 : -1) * (.3 + (i >> 1) * .5); H.bx = B.x + Math.sin(a.ang) * d + Math.cos(a.ang) * s; H.bz = B.z + Math.cos(a.ang) * d - Math.sin(a.ang) * s; });
    for (let i = 0; i < 5; i++) soDust(B.x + Math.sin(a.ang) * (3 + i * 2), B.z + Math.cos(a.ang) * (3 + i * 2), 1);
    soSnd('h_bite', B, { gap: 40, rate: .7, vol: 1.3 }); soSnd('g_rocks', B, { gap: 60 }); SO.shake = .7;
    SO.hyLunge = { on: 1, t: mv.open }; soPop('🪓 Its heads are down: cut them!', 'good');
    sbOpen(mv.open);
  }
  else sbOpen(.3);
}
// every third heavy hit (or a Cleave) cuts a head off and does half again
function hyMult(o) {
  if (o.dot) return 1;
  const cleave = o.sk && (o.sk.t === 'cleave' || /cleave/i.test(o.sk.n || ''));
  if (o.label === 'heavy' || cleave) {
    if (!cleave) SO.hyHeavy++;
    if (cleave || SO.hyHeavy % 3 === 0) { hyCut(o.part); return 1.5; }
    if (!SO.hyHeavyTip) { SO.hyHeavyTip = 1; soPop('🪓 Every third heavy hit cuts a head off', 'good'); }
  }
  return 1;
}
function hyHitb() {
  const S = SO.gs, list = [['body', 2.6, S.parts.body]];
  for (const H of S.heads) if (H.alive && H.grow > .5) list.push(['h' + H.slot, 1, H.g]);
  return list;
}
const HY_STATES = {
  reel: (dt) => { const B = SO.B; if (B.t <= 0) { hyGrow(null, true); hyGrow(null, true); soPop('🐍 Two heads burst back out', 'bad'); soSnd('h_roar', B, { gap: 100 }); B.state = 'idle'; B.t = .4; } },
};
function hyAnim(dt, t) {
  const S = SO.gs, B = SO.B, M = SO.me, V = hyV(), ph = SO.cine ? 0 : soPhase(), sleep = B.state === 'sleep';
  // it rises out of the bog
  S.rise = (S.rise ?? 0) + ((sleep ? 0 : 1) - (S.rise ?? 0)) * Math.min(1, dt * 1.2);
  S.root.position.y -= (1 - S.rise) * 2.2; S.body.rotation.z = Math.sin(t * .7) * .03; S.body.position.y = Math.sin(t * 1.1) * .08;
  // the tail sweeps round
  if (S.tailSpin > 0) { S.tailSpin = Math.max(0, S.tailSpin - dt * 1.8); S.tailG.rotation.y = (1 - S.tailSpin) * Math.PI * 2; } else S.tailG.rotation.y = Math.sin(t * .5) * .15;
  const inv = S.root.matrixWorld.clone().invert(), loc = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(inv);
  S.root.updateMatrixWorld(true); inv.copy(S.root.matrixWorld).invert();
  const wind = B.state === 'wind' || B.state === 'hold', wp = wind && B.atk ? Math.min(1, 1 - B.t / B.atk.w) : 0;
  for (const H of S.heads) {
    const sx = HY_SLOT[H.slot][0], sway = Math.sin(t * 1.3 + H.ph) * .35;
    let want = V.q.set(sx * 1.25 + sway * .5, 4.4 + HY_SLOT[H.slot][1] * 1.5 + Math.sin(t * 1.7 + H.ph) * .25, 3.2 + Math.cos(t * .9 + H.ph) * .3), rate = 3;
    if (sleep) want.set(sx * 1.6, .6, 4.2);
    else if (H.mode === 'grow') { H.grow = Math.min(1, H.grow + dt * .8); want.lerpVectors(H.anchor, want.clone(), H.grow); rate = 8; if (H.grow >= 1) H.mode = 'idle'; }
    else if (!H.alive) { want.set(sx * 1.2, -1, 2.4); rate = 2.4; }
    else if (H.mode === 'rear' && wind) { want.set(sx * 1.3, 5.6 + wp * .8, 1.6 - wp * .8); rate = 4; }
    else if (H.mode === 'bite' && H.t < .5) { const p = loc(H.bx, .8, H.bz); want.copy(p); rate = H.t < .18 ? 18 : 4; }
    else if (H.mode === 'lunge' && B.state === 'recover') { const p = loc(H.bx, .6, H.bz); want.copy(p); rate = 14; }
    else if (H.mode === 'spit' && H.t < .35) { want.z += 1.2; want.y -= .3; rate = 10; }
    else if (H.mode === 'hiss' && H.t < 1) { want.z += 1.4; want.y -= 1.2; rate = 6; }
    if (B.state === 'reel') { want.y -= 1.5; }
    else if (H.alive && (SO.openK || 0) > .01 && !wind) { want.y -= SO.openK * 1.8; want.z += SO.openK * .7; } // 2.107: open, the heads droop low within reach
    H.p.lerp(want, Math.min(1, dt * rate));
    // neck: from its anchor up and over to the head
    const P = H.curve.points; P[0].copy(H.anchor); P[1].set(H.anchor.x * 1.1, H.anchor.y + 1.6 * H.grow, H.anchor.z + .6); P[2].lerpVectors(P[1], H.p, .6); P[2].y += .5 * H.grow; P[3].copy(H.p);
    hyTube(H.neck, H.curve, .62, .36, .05);
    H.curve.getTangent(1, V.t); H.g.position.copy(H.p); H.g.quaternion.setFromUnitVectors(V.z, V.t.normalize()); H.g.scale.setScalar(.4 + .6 * H.grow);
    H.g.visible = H.alive || H.t < .1; H.neck.visible = H.alive || H.t < 1.5;
    const open = H.mode === 'bite' && H.t < .3 || H.mode === 'hiss' && H.t < 1 || H.mode === 'spit' && H.t < .3 || (H.mode === 'rear' && wind) || B.state === 'roar';
    H.jaw.rotation.x = (open ? .7 : .08 + Math.sin(t * 2 + H.ph) * .05); H.tongue.visible = Math.sin(t * 3 + H.ph * 3) > .6 || H.mode === 'hiss';
    H.eyeM.emissiveIntensity = sleep && SO.cine && SO.cine.t < HY_CINE.eyes ? 0 : 2.2 + ph * .3; H.gl.material.opacity = sleep ? 0 : .5;
  }
  for (const w of SO.hyWisps || []) { w.a += w.v * dt; w.sp.position.set(Math.cos(w.a) * w.r + Math.sin(t * .6 + w.ph), w.y + Math.sin(t * 1.4 + w.ph) * .4, Math.sin(w.a) * w.r); w.sp.material.opacity = .45 + Math.sin(t * 3 + w.ph) * .2; }
  S.glow.intensity = .6 + ph * .2;
  sbMoteStep(t, dt); sbFxStep(dt);
}

// ---------- its intro: the marsh at night, wisps drifting; the bog bubbles; braziers kindle; its eyes open under
// the water one pair at a time; it rises, heads lifting on their necks, and they all hiss at once ----------
const HY_CINE = { eyes: 3.2, stand: 4.2, roar: 6, title: 6.6, bar: 8.5, back: 9, end: 10 };
function hyCine(C, at) {
  const B = SO.B;
  (SO.torches || []).forEach((tc, i) => { if (at(.5 + i * .4)) soTorchLight(tc); });
  if (at(.4) || at(1.8) || at(2.6)) { soSnd('h_splash', B, { vol: .5, rate: .7 }); soBurst(new THREE.Vector3(B.x + (Math.random() - .5) * 4, .2, B.z + 3), { tex: 'circle_05', col: '#2b3a2a', n: 4, size: .5, life: .6, speed: 2, grav: 8, up: 1, add: false, op: .8 }); }
  if (at(HY_CINE.eyes)) { soSnd('g_wake', B, { rate: .7 }); soTorchFlare(.5); }
  if (at(HY_CINE.stand)) { B.state = 'wake'; soSnd('h_splash', B, { vol: 1.3, rate: .6 }); SO.shake = .8; for (let i = 0; i < 3; i++) soBurst(new THREE.Vector3(B.x, .5, B.z + 2), { tex: 'circle_05', col: '#1e2a20', n: 6, size: .9, life: 1, speed: 6, grav: 10, up: 1.5, add: false, op: .85 }); }
  if (at(HY_CINE.roar)) { B.state = 'roar'; SO.shake = 1.4; soSnd('h_roar', B); soSnd('h_hiss', B, { vol: .8 }); soTorchFlare(1.6); SO.rings.push({ x: B.x, z: B.z, r: 1, v: 12, mv: { d: 0 }, m: soRing('#c0eb75'), cine: 1 }); }
  if (at(HY_CINE.title)) { soSnd('g_title', null); SO.shake = Math.max(SO.shake, .3); }
  if (at(HY_CINE.roar + 1.8)) B.state = 'wake';
}
function hyEnd() {
  sbEnd(); SO.hyMarsh = null; if (SO.hyWater) SO.hyWater.position.y = -.4; (SO.hyStones || []).forEach(s => { s.g.position.y = 0; s.ring.material.opacity = 0; s.safe = false; });
}

SO_DEFS[HY_KEY] = {
  key: HY_KEY, name: 'Hydra', title: 'The Hydra of a Thousand Lies', lore: 'Cut one head, and two more grow back', felled: 'HYDRA FELLED',
  ph: HY_PH, br: 2.9, numY: 6, hitb: hyHitb, snd: { die: 'h_roar' },
  tips: 'Each head does one thing: red Biters bite down on the red circles, green Spitters lob venom, violet Hissers breathe a gas that makes you drowsy. It grows a new head every 20 s, up to five. Every third heavy hit, or any Cleave, cuts a head off and does 50% more; lose them all and it reels. Jump its tail sweep, and later get onto a glowing stone when the marsh rises. Esc shows the controls.',
  armTxt: '🐍 Scaled hide: hits barely bite. Strike after its heads attack',
  scene: hyScene, start: hyStart, step: sbStep, anim: hyAnim, cine: hyCine, cineT: HY_CINE, cineCam: sbCineCam, end: hyEnd,
  cineEnd: () => { hyToxicOn(); soPop('🪓 Every third heavy hit cuts a head off', 'good'); },
  shellN: 'Its scaled hide', shellCol: '#c0eb75',
  open: () => { const B = SO.B; return B.state === 'down' || B.stag > 0 || B.state === 'reel' || B.state === 'tired' || B.state === 'cast' || (B.state === 'recover' && !B.guard); },
  mult: hyMult,
  tag: open => { const B = SO.B; return (B.state === 'reel' ? ' · reeling: hit it now' : B.state === 'recover' && B.atk?.k === 'lunge' ? ' · heads down: cut them' : open ? ' · exposed' : ' · scaled') + ` · ${hyAlive().length} heads`; },
  chips: () => [`🪓 ${3 - (SO.hyHeavy % 3)} heavy to the next cut`, SO.hyMarsh && '🌊 The Marsh Rises'],
  x: {
    MV: HY_MV, weights: hyWeights, fol: { bite: ['spit', 'bite', 'tail'], spit: ['bite', 'hiss'], hiss: ['bite', 'spit'], tail: ['bite', 'spit'], spread: ['bite'] }, feints: {},
    begin: hyBegin, tele: hyTele, teleStep: hyTeleStep, strike: hyStrike, move: hyMove, always: hyAlways, states: HY_STATES, busy: ['reel'],
    turn: { bite: 2, spit: 2, spread: 2, tail: 0 }, ringCol: '#c0eb75', tiredSnd: 'h_hiss',
    roar: () => { soSnd('h_roar', SO.B); },
    phTxt: ['', '🧪 Its venom burns now, and heads grow every 12 s', '🌊 The Marsh Rises: only the glowing stones stay dry', '🐍 Endless Lies: two heads for every one you cut'],
    windSnd: k => ({ bite: ['h_hiss', { vol: .4, rate: 1.3 }], spit: ['h_spit', { vol: .4, rate: .8 }], spread: ['h_spit', { vol: .5, rate: .7 }], hiss: ['h_hiss', { vol: .5, rate: .8 }], tail: ['h_tail', { vol: .4, rate: .8 }], lunge: ['h_roar', { vol: .6, rate: 1.2 }] })[k],
    cam: { h: 4.6, r0: 16, r1: 9, a0: .7, sw: 1, y0: 1.2, rf: 7, rb: 11, yb: 1.2 },
  },
  island: hyIsland,
  testPrep: k => { SO.hyRegrow = []; const need = { bite: 'biter', spit: 'spitter', spread: 'spitter', hiss: 'hisser' }[k]; if (need && !hyOf(need).length) { if (hyAlive().length >= 5) hyCut(); const H = hyGrow(need, true); if (H) { H.grow = 1; H.mode = 'idle'; } } if (k === 'lunge' && hyAlive().length < 2) hyGrow(null, true); SO.hyGrowT = 99; },
  test: () => {
    const r = {}, B = SO.B, M = SO.me; SO.time = 50; Object.assign(B, { state: 'idle', guard: false, t: 1, stag: 0 });
    r.startsWithBiterAndSpitter = SO.hyStart === 'biter,spitter';
    const n0 = hyAlive().length; SO.hyGrowT = 0; hyAlways(1 / 60, 0, 1); r.growsAHead = hyAlive().length === Math.min(5, n0 + 1) && Math.abs(SO.hyGrowT - 20) < .1;
    SO.hyGrowT = 0; hyAlways(1 / 60, 1, 1); r.fasterFrom70 = Math.abs(SO.hyGrowT - 12) < .1;
    for (let i = 0; i < 8; i++) hyGrow(null, true); r.atMostFive = hyAlive().length === 5;
    SO.hyHeavy = 0; const n1 = hyAlive().length, m1 = hyMult({ label: 'heavy' }), m2 = hyMult({ label: 'heavy' }), m3 = hyMult({ label: 'heavy' }); r.thirdHeavyCuts = m1 === 1 && m2 === 1 && m3 === 1.5 && hyAlive().length === n1 - 1;
    const n2 = hyAlive().length; r.cleaveCuts = hyMult({ sk: { t: 'cleave', n: 'Cleave' } }) === 1.5 && hyAlive().length === n2 - 1;
    SO.dealt = SO.fhp * .9; const n3 = hyAlive().length; hyCut(); r.lastPhaseTwoGrowBack = SO.hyRegrow.length === 2; for (let i = 0; i < 260; i++) hyAlways(1 / 60, 3, 1); r.lastPhaseTwoGrowBack = r.lastPhaseTwoGrowBack && hyAlive().length === Math.min(5, n3 + 1); SO.dealt = 0; SO.hyRegrow = [];
    while (hyAlive().length) hyCut(); r.noHeadsItReels = B.state === 'reel' && soOpenNow(); B.t = 0; HY_STATES.reel(1 / 60); r.reelEndsWithTwoHeads = hyAlive().length === 2;
    sbEnd(); hyVenom(M.x, M.z, 1.5); r.noPuddlesAtFirst = !SO.sb?.zones?.length; SO.dealt = SO.fhp * .35; hyVenom(M.x, M.z, 1.5); r.puddlesFrom70 = SO.sb?.zones?.length === 1; sbEnd();
    SO.dealt = SO.fhp * .65; SO.hyMarsh = null; SO.hyMarshT = 0; B.state = 'idle'; hyAlways(1 / 60, 2, 1); r.marshRises = !!SO.hyMarsh && SO.hyMarsh.safe.length === 3;
    const off = SO.hyStones.find(s => !s.safe), on = SO.hyStones.find(s => s.safe);
    SO.hyMarsh.t = SO.hyMarsh.warn + .1; M.x = off.x; M.z = off.z; M.y = 0; let hp = SO.P.hp; SO.hyMarsh.tk = 0; hyAlways(1 / 60, 2, 1); r.floodHurts = SO.P.hp < hp;
    M.x = on.x; M.z = on.z; hp = SO.P.hp; SO.hyMarsh.tk = 0; hyAlways(1 / 60, 2, 1); r.safeStoneSafe = SO.P.hp === hp; hyEnd(); SO.P.hp = SO.P.max;
    SO.dealt = 0; M.x = B.x; M.z = B.z + 5; M.y = 1; hp = SO.P.hp; M.act = null; M.iTo = -1; hyStrike({ k: 'tail' }, 0); r.tailIsJumpable = SO.P.hp === hp; M.y = 0; hyStrike({ k: 'tail' }, 0); r.tailHits = SO.P.hp < hp; SO.P.hp = SO.P.max;
    M.drowsy = 0; M.act = null; hyStrike({ k: 'hiss', ang: Math.atan2(M.x - B.x, M.z - B.z) }, 0); r.hissDrowses = M.drowsy > 0; M.drowsy = 0;
    sbEnd(); SO.dealt = 0; SO.lastPh = 0; B.state = 'idle'; SO.P.hp = SO.P.max; return r;
  },
};

// ---------- the boss island in its week: the Hydra coiled in a little bog among dead trees ----------
function hyIsland(W, g, top, rnd, dead) {
  const M = (geo, col, x, y, z, p = W, gl) => is3mesh(geo, col, x, y, z, p, gl);
  const pool = M(new THREE.CylinderGeometry(2.6, 2.6, .05, 24), '#0b120e', 0, top + .235, 0); pool.receiveShadow = true;
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + .3, r = 3.6, x = Math.sin(a) * r, z = Math.cos(a) * r; const t = M(new THREE.CylinderGeometry(.1, .25, 2.4, 6), '#2a2620', x, top + 1.2, z); t.rotation.z = (rnd() - .5) * .4; for (let j = 0; j < 2; j++) { const b = M(new THREE.CylinderGeometry(.03, .07, 1, 4), '#2a2620', x, top + 1.6 + j * .5, z); b.rotation.set((rnd() - .5) * 2, 0, (rnd() - .5) * 2); } }
  const S = hyMake(); S.root.scale.setScalar(.36); S.root.position.set(0, top + (dead ? -.2 : 0), -.2); W.add(S.root);
  const kinds = dead ? [] : ['biter', 'spitter', 'hisser'];
  kinds.forEach((k, i) => { const H = hyHead(S, k, [1, 2, 0][i]); H.grow = 1; H.p.set(HY_SLOT[H.slot][0] * 1.25, 4.4 + HY_SLOT[H.slot][1] * 1.5, 3); const P = H.curve.points; P[0].copy(H.anchor); P[1].set(H.anchor.x * 1.1, H.anchor.y + 1.6, H.anchor.z + .6); P[2].lerpVectors(P[1], H.p, .6); P[3].copy(H.p); hyTube(H.neck, H.curve, .62, .36, .05); H.g.position.copy(H.p); const V = hyV(); H.curve.getTangent(1, V.t); H.g.quaternion.setFromUnitVectors(V.z, V.t.normalize()); });
  if (dead) S.glow.intensity = 0;
  if (typeof biIdle === 'function') biIdle(null, { gs: null, fires: [] });
  return true;
}
