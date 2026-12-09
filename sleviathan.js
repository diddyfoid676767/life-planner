'use strict';
/* The Drowned Leviathan (2.106: the third Souls boss, was the Doomscroll Kraken). An arena boss: the arena is
   the weapon. A colossal deep-sea beast in black water at the edge of the Sunken Abyss, a ring of broken
   stone platforms over a dark sea with ruined ship masts sticking out. It never walks: its body stays in the
   water and the fight is against its reach (see boss-souls/plan.md).
   - Hook Lash: a tentacle rises, a lane is marked, it slams down the lane and then lies there: hit it. Heavy
     hits cut a tentacle (two heavies, or four light hits). The three tentacles shield its head (each one up
     takes a quarter off what reaches the head); cut all three and the head slumps onto the stones, stunned
     for 5 s, and its eyes are a weak point. Cut tentacles grow back after 20 s.
   - Tidal Spit: a slow ink ball that bursts into a puddle; standing in ink darkens your screen.
   - Undertow: a whirlpool opens at the edge and drags you towards it.
   - Maw: crowd its head and it snaps. Dive: it sinks and comes up somewhere else round the edge.
   - The water between the stones is slow, and the deep pulls at you while you're in it: stay on the platforms.
   - 70% Eyes in the Deep: glowing eyes rise round the arena and fire bolts at you one after another.
   - 40% Abyssal Gaze: a sweeping beam of light across the platforms (hide behind a ship's mast); ink lasts twice as long.
   - 15% The Deep Calls: the platforms sink one by one (the arena shrinks), two tentacles slam at once, and a
     final tidal wave you must jump. */

const LV_KEY = 'Doomscroll Kraken', LV_R = 14.4, LV_TR = 13.7, LV_SEG = 16;
// the platforms: one in the middle, six round it (ring platforms face the six places it can surface)
const LV_PLAT = [{ x: 0, z: 0, r: 4.3 }, ...Array.from({ length: 6 }, (_, i) => ({ x: Math.sin(i * Math.PI / 3) * 8.3, z: Math.cos(i * Math.PI / 3) * 8.3, r: 3.7 }))];
// where the masts stand (on three of the ring platforms): they hide you from the Gaze
const LV_MASTS = [1, 3, 5].map(i => ({ x: Math.sin(i * Math.PI / 3 + .25) * 9.4, z: Math.cos(i * Math.PI / 3 + .25) * 9.4 }));
const LV_MV = {
  lash: { n: 'Hook Lash', w: .8, d: .42, wid: 2.2, open: .55, cd: 1.1, delay: [.3, .4, .5, .6], wait: .2 },
  spit: { n: 'Tidal Spit', w: .6, d: .22, r: 2, open: .7, cd: 3.5 },
  undertow: { n: 'Undertow', w: .7, d: .16, open: .9, cd: 9 },
  bite: { n: 'Maw', w: .42, d: .45, r: 5.4, arc: .85, open: .9, cd: 1.4, feint: [.1, .15, .2, .25] },
  dive: { n: 'Dive', w: .5, d: .25, open: 0, cd: 12 },
  eyes: { n: 'Eyes in the Deep', w: .6, d: .2, open: 1, ph: 1, cd: 11 },
  gaze: { n: 'Abyssal Gaze', w: .9, d: .5, open: 1.3, ph: 2, cd: 12 },
  wave: { n: 'The Deep Calls', w: 1.2, d: .55, low: 1, open: 1.4, ph: 3, cd: 17 },
};
const LV_PH = [{ at: 1, n: 'The Black Tide', sp: 1.05 }, { at: .7, n: 'Eyes in the Deep', sp: 1.14 }, { at: .4, n: 'Abyssal Gaze', sp: 1.24 }, { at: .15, n: 'The Deep Calls', sp: 1.36 }];
const LV_EYE = ['#cfeee0', '#b2f2bb', '#96f2d7', '#ff8787'];
const lvAt = a => ({ x: Math.sin(a) * LV_R, z: Math.cos(a) * LV_R });

// ---------- the body: a huge armoured head and neck out of the black water, and three hooked tentacles ----------
function lvMake(o = {}) {
  const root = new THREE.Group(), rnd = seeded('leviathan'), mats = [], k = o.k || 1;
  const mat = (col, x = {}) => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: .55, metalness: .15, flatShading: true, ...x }); mats.push(m); return m; };
  const hide = mat('#1d2c33'), hide2 = mat('#273c44'), plate = mat('#3b4f55', { roughness: .4, metalness: .3 }), belly = mat('#4f6b63'), barn = mat('#8a948f', { roughness: 1 });
  const tooth = mat('#d9d2bb', { roughness: .5 }), maw = mat('#2a0b10', { emissive: '#5c1420', emissiveIntensity: .6 });
  const eyeM = mat(LV_EYE[0], { emissive: LV_EYE[0], emissiveIntensity: 2.2, roughness: .3, flatShading: false });
  const add = (geo, m, x, y, z, p = root) => { const me = new THREE.Mesh(geo, m); me.position.set(x * k, y * k, z * k); me.scale.setScalar(k); me.castShadow = true; me.receiveShadow = true; p.add(me); return me; };
  const grp = (x, y, z, p = root) => { const g = new THREE.Group(); g.position.set(x * k, y * k, z * k); p.add(g); return g; };
  // the neck rising out of the sea, leaning in towards the platforms
  const neck = grp(0, -4, 0); neck.rotation.x = .28;
  add(new THREE.CylinderGeometry(1.75, 2.4, 9, 12, 3), hide, 0, 4.2, 0, neck);
  for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(1.95 - i * .06, 2.1 - i * .06, .5, 12), hide2, 0, 1.4 + i * 1.5, 0, neck);
  for (let i = 0; i < 6; i++) { const s = add(new THREE.ConeGeometry(.35, 1.4 - i * .1, 5), plate, 0, 1 + i * 1.4, -1.9, neck); s.rotation.x = -.9; }
  add(new THREE.SphereGeometry(1.7, 10, 8), belly, 0, 3.5, .7, neck).scale.set(.9 * k, 2.4 * k, .7 * k);
  // the head: a long armoured skull with a heavy brow, rows of pale eyes, an underslung jaw full of teeth
  const head = grp(0, 4.2, 1.2), skull = add(new THREE.IcosahedronGeometry(2.1, 1), hide, 0, 0, 0, head); skull.scale.set(1.05 * k, .78 * k, 1.55 * k);
  add(new THREE.IcosahedronGeometry(1.4, 1), hide2, 0, .35, 2.1, head).scale.set(.95 * k, .55 * k, 1.1 * k);
  for (let i = 0; i < 7; i++) { const p = add(new THREE.BoxGeometry(1.3 - i * .1, .25, 1), plate, 0, 1.35 - i * .02, 1.6 - i * .75, head); p.rotation.x = .25 + i * .06; }
  for (const s of [-1, 1]) {
    const brow = add(new THREE.BoxGeometry(.5, .5, 2.4), plate, s * 1.25, .75, 1.6, head); brow.rotation.set(.2, s * .25, s * .3);
    const horn = add(new THREE.ConeGeometry(.35, 2.6, 6), plate, s * 1.4, 1.2, -1.2, head); horn.rotation.set(-1.9, 0, s * .45);
    for (let i = 0; i < 4; i++) { const b = add(new THREE.DodecahedronGeometry(.16 + rnd() * .12, 0), barn, s * (1.5 + rnd() * .3), -.3 + rnd() * .8, -1 + rnd() * 2.4, head); void b; }
  }
  const eyes = grp(0, 0, 0, head), eyeL = [];
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const e = add(new THREE.SphereGeometry(.15 - r * .03 + (i === 0 ? .05 : 0), 10, 8), eyeM, s * (1.05 + i * .13 + r * .1), .45 - r * .38 + i * .04, 2.4 - i * .45 - r * .15, eyes); eyeL.push(e); }
  const eyeGl = [-1, 1].map(s => { const sp = soSprite('flare_01', LV_EYE[0], 1.6 * k, .8); sp.position.set(s * 1.25 * k, .3 * k, 2 * k); head.add(sp); return sp; });
  const glow = new THREE.PointLight(LV_EYE[0], 1.6, 9 * k, 2); glow.position.set(0, .4 * k, 3 * k); head.add(glow);
  // the jaw hangs from a hinge under the skull and opens to spit, bite and roar
  const jaw = grp(0, -.8, -.6, head), jawM = add(new THREE.BoxGeometry(2.6, .55, 3.6), hide2, 0, -.2, 1.7, jaw); jawM.scale.set(.85 * k, 1 * k, 1 * k);
  add(new THREE.BoxGeometry(1.9, .2, 3), maw, 0, .1, 1.7, jaw);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const t = add(new THREE.ConeGeometry(.1, .5 + rnd() * .25, 4), tooth, s * (.8 - i * .04), .3, 3.2 - i * .42, jaw); void t; const u = add(new THREE.ConeGeometry(.1, .45 + rnd() * .25, 4), tooth, s * (.9 - i * .05), -.65, 3.5 - i * .45, head); u.rotation.x = Math.PI; }
  add(new THREE.BoxGeometry(1.9, .3, 2.6), maw, 0, -.55, 2, head);
  // its back breaks the surface behind it: a ridge of plates and spines
  const back = grp(0, -1.2, -4.8); for (let i = 0; i < 4; i++) { const b = add(new THREE.IcosahedronGeometry(2 - i * .3, 1), hide, 0, .2 - i * .2, -i * 2.2, back); b.scale.set(1.3 * k, .55 * k, 1 * k); const sp = add(new THREE.ConeGeometry(.3, 1.6 - i * .25, 5), plate, 0, 1.1 - i * .3, -i * 2.2, back); sp.rotation.x = -.5; }
  const S = sbFake(root, { head: skull, jaw: jawM, neck, eyes }, { head, jaw, eyes, eyeL, eyeM, eyeGl, glow, back, mats, dispose: () => mats.forEach(m => m.dispose()) });
  S.crystal = eyes; S.cm = eyeM; S.eyes = [];
  return S;
}
// a tentacle: spheres down a curve, getting thinner, with hooks
// (its points are empty anchors the spells aim at; a tapered tube is drawn through them each frame, with hooks along it)
const LV_RINGS = 44, LV_SIDES = 10;
function lvTentacle(i, base) {
  const g = new THREE.Group(), segs = [], hooks = [], m = SO.lvMats;
  for (let j = 0; j < LV_SEG; j++) { const u = j / (LV_SEG - 1), r = .78 * (1 - u * .78), s = new THREE.Object3D(); g.add(s); segs.push({ s, r }); if (j % 2 === 1 && j < LV_SEG - 2) { const h = new THREE.Mesh(m.hookG, m.hook); h.scale.setScalar(1.1 - u * .6); h.castShadow = true; g.add(h); hooks.push({ h, j, u }); } }
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(LV_RINGS * LV_SIDES * 3), idx = [];
  for (let r = 0; r < LV_RINGS - 1; r++) for (let q = 0; q < LV_SIDES; q++) { const a = r * LV_SIDES + q, b = r * LV_SIDES + (q + 1) % LV_SIDES, c = a + LV_SIDES, d = b + LV_SIDES; idx.push(a, c, b, b, c, d); }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const tube = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#33293f', roughness: .45, metalness: .12, emissive: '#000000' })); tube.castShadow = true; tube.frustumCulled = false; g.add(tube);
  SO.S.add(g);
  return { i, g, segs, hooks, tube, ...base, k: 0, kv: 0, st: 'up', t: 0, hp: 4, alive: true, grow: 1, regrow: 0, ph: Math.random() * 9, ang: 0, pts: [] };
}
// the tube through a tentacle's points: thick at the root, a fine point at the tip
let LV_V = null;
function lvTube(T, scale) {
  const pts = T.segs.map(s => s.s.position), c = new THREE.CatmullRomCurve3(pts), pos = T.tube.geometry.attributes.position.array, V = LV_V || (LV_V = { up: new THREE.Vector3(0, 1, 0), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3(), p: new THREE.Vector3() });
  for (let r = 0; r < LV_RINGS; r++) {
    const u = r / (LV_RINGS - 1); c.getPoint(u, V.p); c.getTangent(u, V.t);
    V.n.crossVectors(V.t, LV_V.up); if (V.n.lengthSq() < 1e-4) V.n.set(1, 0, 0); V.n.normalize(); V.b.crossVectors(V.n, V.t).normalize();
    const rad = Math.max(.03, .82 * Math.pow(1 - u, .8) * scale) * (1 + Math.sin(u * 40) * .04);
    for (let q = 0; q < LV_SIDES; q++) { const a = q / LV_SIDES * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), o = (r * LV_SIDES + q) * 3; pos[o] = V.p.x + (V.n.x * cs + V.b.x * sn) * rad; pos[o + 1] = V.p.y + (V.n.y * cs + V.b.y * sn) * rad; pos[o + 2] = V.p.z + (V.n.z * cs + V.b.z * sn) * rad; }
  }
  T.tube.geometry.attributes.position.needsUpdate = true; T.tube.geometry.computeVertexNormals(); T.tube.geometry.computeBoundingSphere();
  // hooks along its underside
  for (const H of T.hooks) { const u = H.j / (LV_SEG - 1); c.getPoint(u, V.p); c.getTangent(u, V.t); V.n.crossVectors(V.t, LV_V.up).normalize(); V.b.crossVectors(V.n, V.t).normalize(); const rad = .82 * Math.pow(1 - u, .8) * scale; H.h.position.copy(V.p).addScaledVector(V.b, -rad * .9); H.h.lookAt(V.p.x - V.b.x * 3, V.p.y - V.b.y * 3, V.p.z - V.b.z * 3); H.h.rotateX(Math.PI / 2); H.h.visible = T.alive && scale > .3; }
}
// where each tentacle's root is, round the head
const LV_TOFF = [-.62, .6, 1.12];
function lvPlaceTents() { const B = SO.B; SO.lvT.forEach((T, i) => { const a = B.ang + LV_TOFF[i] * (i === 2 && B.side ? -1 : 1); T.bx = Math.sin(a) * LV_TR; T.bz = Math.cos(a) * LV_TR; T.ang = Math.atan2(-T.bx, -T.bz); }); }

// ---------- the arena: the Sunken Abyss ----------
function lvScene(S, low) {
  sbLights(S, low, { bg: '#03080c', fog: '#071419', dens: .03, sky: '#4f7d8c', ground: '#020507', hemi: .5, key: '#a8c8dc', keyI: .9, keyAt: [6, 28, -6] });
  const W = new THREE.Group(); S.add(W); const rnd = seeded('sunken-abyss'), m = (geo, col, x, y, z, glow) => is3mesh(geo, col, x, y, z, W, glow);
  // the black sea: a wide sheet that heaves slowly, and cold green light far under it
  const seaG = new THREE.PlaneGeometry(90, 90, low ? 30 : 70, low ? 30 : 70); seaG.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaG, new THREE.MeshStandardMaterial({ color: '#0b1d24', roughness: .12, metalness: .55, transparent: true, opacity: .93 })); sea.position.y = -.22; sea.receiveShadow = true; S.add(sea);
  const deep = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({ color: '#0f3b33', fog: false })); deep.rotation.x = -Math.PI / 2; deep.position.y = -3; S.add(deep);
  const glows = [];
  for (let i = 0; i < 7; i++) { const a = rnd() * 6.28, r = 4 + rnd() * 16, g = soSprite('light_01', '#2fbf8f', 6 + rnd() * 6, .18); g.position.set(Math.cos(a) * r, -1.2, Math.sin(a) * r); S.add(g); glows.push({ g, ph: rnd() * 9 }); }
  if (!low) for (let i = 0; i < 3; i++) { const L = new THREE.PointLight('#2fbf8f', 1.2, 22, 1.6); const a = i * 2.1; L.position.set(Math.cos(a) * 10, -1.4, Math.sin(a) * 10); S.add(L); }
  SO.lvSea = { sea, base: Float32Array.from(seaG.attributes.position.array), glows };
  // the platforms: broken, weed-hung stone discs standing up out of the water
  SO.lvPlat = LV_PLAT.map((p, i) => {
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z); W.add(g);
    const top = is3mesh(is3rock(new THREE.CylinderGeometry(p.r, p.r * 1.12, 3, 16, 1), rnd, .06), i ? '#4a5157' : '#535a60', 0, -1.5, 0, g); top.receiveShadow = true;
    const lip = is3mesh(new THREE.TorusGeometry(p.r * .82, .06, 4, 40), '#3a4146', 0, .02, 0, g); lip.rotation.x = Math.PI / 2; lip.castShadow = false;
    for (let j = 0; j < 7; j++) { const a = rnd() * 6.28, r = rnd() * p.r * .8, t = is3mesh(new THREE.CylinderGeometry(.5 + rnd() * .5, .5 + rnd() * .5, .05, 6), rnd() < .4 ? '#3f5a4a' : '#5c6369', Math.cos(a) * r, .0, Math.sin(a) * r, g); t.castShadow = false; }
    for (let j = 0; j < 9; j++) { const a = rnd() * 6.28, w = is3mesh(new THREE.ConeGeometry(.08, .6 + rnd() * .7, 4), '#2f5a44', Math.cos(a) * p.r * 1.02, -.3, Math.sin(a) * p.r * 1.02, g); w.rotation.z = Math.PI + (rnd() - .5) * .3; }
    return { ...p, g, sunk: 0, warn: 0, y: 0 };
  });
  // 2.107: two wrecked decks on the stones, high ground over the ink (they go down with their platform)
  for (const i of [2, 4]) { const P = SO.lvPlat[i], rot = Math.atan2(P.x, P.z) + .4; sbLedge(P.g, { x: 0, z: 0, w: 2.6, d: 3.2, rot, h: 1.05 }, '#3b2e24', '#5a4632', rnd);
    const t = SO.terr[SO.terr.length - 1]; t.x = P.x; t.z = P.z; t.step = tt => { tt.gone = P.sunk && P.g.position.y < -.3; tt.h = 1.05 + P.g.position.y; };
    for (let j = 0; j < 3; j++) is3mesh(new THREE.BoxGeometry(2.7, .06, .12), '#2b2219', 0, 1.09, (j - 1) * .9, t.g).castShadow = false; }
  // ruined ship masts, broken spars and torn sails on three of the platforms
  LV_MASTS.forEach((p, i) => {
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.set((rnd() - .5) * .12, rnd() * 6, (rnd() - .5) * .12); W.add(g);
    is3mesh(new THREE.CylinderGeometry(.28, .38, 7.5 - i, 8), '#3b2e24', 0, (7.5 - i) / 2, 0, g);
    const spar = is3mesh(new THREE.CylinderGeometry(.13, .13, 4.2, 6), '#3b2e24', 0, 5.2 - i, 0, g); spar.rotation.z = Math.PI / 2 + (rnd() - .5) * .5;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.2, 4, 4), new THREE.MeshStandardMaterial({ color: '#6b665a', side: THREE.DoubleSide, roughness: 1, transparent: true, opacity: .85 })); sail.position.set(.3, 3.8 - i, .1); sail.rotation.y = .3; g.add(sail);
    is3mesh(new THREE.CylinderGeometry(.6, .6, .3, 8), '#2b2219', 0, .15, 0, g);
  });
  // broken pillars and rocks out in the water round the edge, a wrecked hull in the distance
  for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, r = 17 + rnd() * 9, h = 2 + rnd() * 7, rk = m(is3rock(new THREE.DodecahedronGeometry(1.4 + rnd() * 1.6, 0), rnd, .3), rnd() < .5 ? '#2c353b' : '#252d33', Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r); rk.scale.set(1, h / 3, 1); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .5, r = 15.5 + rnd() * 2, h = 3 + rnd() * 5, p = m(new THREE.CylinderGeometry(.55, .7, h, 8), '#4a5157', Math.cos(a) * r, h / 2 - 1.2, Math.sin(a) * r); p.rotation.z = (rnd() - .5) * .3; }
  const hull = new THREE.Group(); hull.position.set(-24, -1, 18); hull.rotation.set(.2, .9, .35); W.add(hull);
  is3mesh(new THREE.BoxGeometry(4, 3, 14), '#2b2219', 0, 0, 0, hull); is3mesh(new THREE.CylinderGeometry(.3, .35, 9, 6), '#2b2219', 0, 5, 1, hull);
  // the lanterns of the drowned (the shared flicker lights them in the intro), drifting mist, and spray in the air
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6, r = 11.6; m(new THREE.CylinderGeometry(.06, .08, 2, 5), '#2b2219', Math.sin(a) * r, 1, Math.cos(a) * r); sbFire(W, Math.sin(a) * r, 2.15, Math.cos(a) * r, { k: .5, col: '#6fe3c8', core: '#e6fff8', lcol: '#4fd1b0' }); }
  sbMist(low ? 6 : 12, '#2c4a52', { size: 9, op: .1, r: 13, y: .2 });
  sbMotes(low ? 12 : 36, '#a9e8dc', { size: .07, y0: .4, y1: 7 });
  // the beast
  SO.lvMats = { ball: new THREE.SphereGeometry(1, 10, 8), t1: new THREE.MeshStandardMaterial({ color: '#2d2438', roughness: .5, metalness: .1 }), t2: new THREE.MeshStandardMaterial({ color: '#3b2f48', roughness: .5, metalness: .1 }), hookG: new THREE.ConeGeometry(.16, .7, 4), hook: new THREE.MeshStandardMaterial({ color: '#d9d2bb', roughness: .5 }) };
  SO.gs = lvMake(); SO.gol = SO.gs; S.add(SO.gs.root);
  SO.lvT = [0, 1, 2].map(i => lvTentacle(i, {})); lvPlaceTents(); SO.lvT.forEach(T => { T.st = 'sunk'; T.k = -2; });
}

// ---------- the fight ----------
function lvStart() {
  const B = SO.B, a = Math.PI, p = lvAt(a);
  Object.assign(B, { ang: a, x: p.x, z: p.z, y: -7, face: a + Math.PI, state: 'sleep', stun: 0, side: 0 });
  SO.lvPools = []; SO.lvEyes = []; SO.lvSink = { next: 0, n: 0 }; SO.lvWet = 0; SO.lvWetT = 0;
  SO.me.z = 8.3; // on the platform it faces
}
// are you on a platform that's still above the water?
function lvOnStone(x, z) { return SO.lvPlat.some(p => !p.sunk && Math.hypot(x - p.x, z - p.z) < p.r - .1); }
const lvAlive = () => SO.lvT.filter(T => T.alive).length;
const lvFree = () => SO.lvT.filter(T => T.alive && T.st === 'up' && T.grow >= 1);
function lvAlways(dt, ph, sp) {
  const B = SO.B, M = SO.me;
  // tentacles: cut ones grow back after 20 s
  for (const T of SO.lvT) {
    T.t -= dt;
    if (!T.alive) { T.regrow -= dt; if (T.regrow <= 0 && B.state !== 'air') { T.alive = true; T.hp = 4; T.grow = .05; T.st = 'up'; T.k = 0; soPop('🦑 A tentacle grows back', 'bad'); soSnd('l_splash', { x: T.bx, z: T.bz }, { gap: 100, vol: .7 }); } }
    if (T.alive && T.grow < 1) T.grow = Math.min(1, T.grow + dt / 1.6);
    if (T.st === 'slam' && T.t <= 0) { // down on the stones: dust where it hit rock, spray where it hit water
      T.st = 'lie'; T.t = T.lieT || 2.4;
      for (let i = 2; i < 18; i += 2) { const x = T.bx + Math.sin(T.lane) * i, z = T.bz + Math.cos(T.lane) * i; if (lvOnStone(x, z)) soDust(x, z, .6); else soBurst(new THREE.Vector3(x, .2, z), { tex: 'circle_05', col: '#9fd6e0', n: 1, size: 1, life: .6, speed: 0, grow: 2, op: .7 }); }
    }
    if (T.st === 'lie' && T.t <= 0) { T.st = 'lift'; T.t = .5; }
    if (T.st === 'lift' && T.t <= 0) T.st = 'up';
  }
  // the water: slow, and the deep pulls at you
  const wet = !lvOnStone(M.x, M.z) && M.y < .3; SO.lvWet = wet ? 1 : 0;
  if (wet) {
    if (!SO.lvWetSeen) { SO.lvWetSeen = 1; soPop('🌊 The deep pulls at you: get back on the stones', 'bad'); }
    SO.lvWetT -= dt; if (SO.lvWetT <= 0) { SO.lvWetT = 1.4; sbChip(.03 + ph * .005); soSnd('l_splash', M, { gap: 300, vol: .35, rate: 1.4 }); }
    if (M.sp > 1 && Math.random() < dt * 10) soBurst(new THREE.Vector3(M.x, .05, M.z), { tex: 'circle_05', col: '#9fd6e0', n: 1, size: .5, life: .6, speed: 0, grow: 2.5, op: .5 });
  } else SO.lvWetT = Math.min(SO.lvWetT, .7);
  // the masts are solid
  for (const p of LV_MASTS) { const d = Math.hypot(M.x - p.x, M.z - p.z); if (d < .75) { M.x = p.x + (M.x - p.x) / Math.max(.01, d) * .75; M.z = p.z + (M.z - p.z) / Math.max(.01, d) * .75; } }
  // whirlpools drag you in
  for (const w of SO.lvPools) {
    const dx = w.x - M.x, dz = w.z - M.z, d = Math.hypot(dx, dz);
    if (d < 7.5 && d > .2 && M.y < 1) { const v = (2.9 * (1 - d / 7.5) + .7) * (soRolling() ? .3 : 1) * dt; M.x += dx / d * v; M.z += dz / d * v; }
    if (d < 1.5 && (w.hit -= dt) <= 0) { w.hit = .9; soHurtBy({ ...LV_MV.undertow, k: 'undertow', x: w.x, z: w.z }); }
  }
  // the stun: all three tentacles cut
  if (B.stun > 0) { B.stun -= dt; if (B.stun <= 0) { B.state = 'idle'; B.t = .4; soPop('🦑 It rears up again', 'bad'); } }
  // eyes in the deep fire one after another
  SO.lvEyes = SO.lvEyes.filter(e => {
    e.t -= dt; e.y = Math.min(1.6, e.y + dt * 2.5); e.g.position.set(e.x, e.y, e.z); e.sp.material.opacity = Math.min(1, e.sp.material.opacity + dt * 2) * (e.t < .35 && e.t > 0 ? 1.4 : 1);
    if (e.t <= 0 && !e.shot) { e.shot = 1; const at = new THREE.Vector3(M.x + M.vx * .35, 1.1, M.z + M.vz * .35);
      sbShot(e.x, e.y, e.z, at.x, at.y, at.z, { v: 15, r: .8, mv: { ...LV_MV.eyes, k: 'eyes' }, col: LV_EYE[1], size: 1, trail: { tex: 'spark_01', col: '#96f2d7', n: 1, size: .25, life: .3, speed: .3 }, boom: { tex: 'spark_01', col: '#96f2d7', n: 6, size: .25, life: .35, speed: 4 } });
      soSnd('l_eye', e, { gap: 40, rate: 1 + Math.random() * .2 }); }
    if (e.t > -1.2 && !SO.over) return true;
    sbKill(e.g); return false;
  });
  // the Deep Calls: platforms sink one by one
  const K = SO.lvSink;
  if (ph >= 3 && !SO.over) {
    if (!K.next) K.next = SO.time + 4;
    if (SO.time >= K.next && K.n < 3) {
      const cand = SO.lvPlat.slice(1).filter(p => !p.sunk && !p.warn);
      if (cand.length) { const p = cand[Math.floor(Math.random() * cand.length)]; p.warn = 3.2; K.n++; soPop('🌊 A platform is sinking', 'bad'); soSnd('l_bubble', p, { gap: 100 }); }
      K.next = SO.time + 15;
    }
  }
  for (const p of SO.lvPlat) {
    if (p.warn > 0) { p.warn -= dt; p.g.position.y = Math.sin(SO.time * 30) * .03 - (3.2 - p.warn) * .02; if (Math.random() < dt * 12) soBurst(new THREE.Vector3(p.x + (Math.random() - .5) * p.r * 2, .1, p.z + (Math.random() - .5) * p.r * 2), { tex: 'circle_05', col: '#9fd6e0', n: 1, size: .4, life: .7, speed: 0, grow: 1.5, op: .6 }); if (p.warn <= 0) { p.sunk = 1; soSnd('l_splash', p, { gap: 50 }); } }
    if (p.sunk) p.g.position.y = Math.max(-1.25, p.g.position.y - dt * 1.2);
  }
}
// it never walks: it waits at the edge, watching; if you hide far off for long it dives to come up nearer
function lvMove(dt, dist, toP, ph, sp) {
  const B = SO.B; B.face += soAng(B.ang + Math.PI - B.face) * Math.min(1, dt * 2);
  B.far = dist > 15 ? (B.far || 0) + dt : 0;
}
function lvWeights(dist, ph) {
  const B = SO.B, free = lvFree().length, w = {};
  if (B.stun > 0) return w;
  if (free) w.lash = 3.2 + (ph >= 3 ? 1 : 0);
  w.spit = 1.8; w.undertow = dist > 5 ? 1.1 : .2;
  if (dist < 5.8) { w.bite = 4; w.dive = B.greed.length >= 3 ? 2.5 : .4; }
  if (B.far > 4) w.dive = 6;
  w.eyes = 1.5; w.gaze = 1.7; w.wave = 1.3;
  return w;
}
function lvBegin(a) {
  const B = SO.B, M = SO.me, ph = soPhase();
  if (a.k === 'lash') {
    const free = lvFree().sort((x, y) => Math.hypot(x.bx - M.x, x.bz - M.z) - Math.hypot(y.bx - M.x, y.bz - M.z));
    a.T = free[Math.random() < .7 ? 0 : free.length - 1]; if (!a.T) { B.state = 'idle'; B.t = .1; return; }
    a.T.st = 'raise'; a.T.L = 19; a.T.lane = Math.atan2(M.x - a.T.bx, M.z - a.T.bz);
    if (ph >= 3) { const o = free.find(T => T !== a.T); if (o) { a.T2 = o; o.st = 'raise'; o.L = 19; o.lane = Math.atan2(M.x + M.vx * .5 - o.bx, M.z + M.vz * .5 - o.bz); } }
  }
  if (a.k === 'dive') { B.state = 'dive'; B.t = .6; SO.atkId++; soSnd('l_splash', B, { gap: 80 }); soClearTele(); }
}
function lvTele(a) {
  const B = SO.B, M = SO.me, mv = LV_MV[a.k];
  if (a.k === 'lash') for (const T of [a.T, a.T2].filter(Boolean)) T.tm = sbTele(a, sbLaneGeo(mv.wid, T.L, 0), '#5ad1c0', T.bx, T.bz, T.lane + Math.PI, .18);
  else if (a.k === 'bite') a.tm = sbTele(a, new THREE.RingGeometry(1.5, mv.r, 40, 1, -mv.arc, mv.arc * 2), '#ff6b6b', B.x, B.z, B.face - Math.PI / 2);
  else if (a.k === 'undertow') { const ang = Math.atan2(M.x, M.z) + (Math.random() - .5) * .7; a.px = Math.sin(ang) * 12.6; a.pz = Math.cos(ang) * 12.6; a.tm = sbTele(a, new THREE.RingGeometry(2.6, 3.2, 40), '#4dabf7', a.px, a.pz); }
  else if (a.k === 'wave') a.tm = sbTele(a, new THREE.RingGeometry(2.5, 3.5, 48), '#a5d8ff', B.x, B.z);
}
function lvTeleStep(a, p) {
  const M = SO.me;
  if (a.k === 'lash') for (const T of [a.T, a.T2].filter(Boolean)) { if (p < .72) { const want = Math.atan2(M.x + M.vx * .25 - T.bx, M.z + M.vz * .25 - T.bz); T.lane += soAng(want - T.lane) * .12; } if (T.tm) { T.tm.rotation.z = T.lane + Math.PI; T.tm.material.opacity = .14 + p * .45; } T.k = -p; }
  else if (a.tm) { a.tm.material.opacity = .2 + p * .55; if (a.k === 'bite') { a.tm.position.set(SO.B.x, .06, SO.B.z); a.tm.rotation.z = SO.B.face - Math.PI / 2; } }
}
function lvStrike(a, ph) {
  const B = SO.B, M = SO.me, mv = LV_MV[a.k], sp = soSpeed();
  if (a.k === 'lash') {
    for (const T of [a.T, a.T2].filter(Boolean)) {
      if (!T.alive) continue;
      T.st = 'slam'; T.t = .11; T.lieT = 2.5 / Math.sqrt(sp);
      if (sbInLane(M.x, M.z, T.bx, T.bz, T.lane, mv.wid, T.L) && M.y < 1.6) soHurtBy({ ...mv, k: 'lash', x: T.bx, z: T.bz });
      if (!SO.lvLieSeen) { SO.lvLieSeen = 1; setTimeout(() => SO && !SO.over && soPop('🪓 Hit the tentacle while it lies there: heavy hits cut it', 'good'), 400); }
    }
    soSnd('l_slam', a.T, { gap: 60 }); SO.shake = .45;
    sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'spit') {
    const t = 1.25 / Math.sqrt(sp), tx = M.x + M.vx * t * .7, tz = M.z + M.vz * t * .7, h = SO.gs.head, at = new THREE.Vector3(0, -.4, 3.4).applyMatrix4(h.matrixWorld);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), new THREE.MeshStandardMaterial({ color: '#0a0c14', roughness: .2, metalness: .4, emissive: '#1a1030', emissiveIntensity: .6 }));
    sbArc(at.x, at.y, at.z, tx, tz, t, { mesh: ball, r: mv.r, mv: { ...mv, k: 'spit' }, col: '#3b5bdb', peak: 5, spin: 3, trail: { tex: 'smoke_03', col: '#11131c', n: 1, size: .8, life: .5, speed: .2, add: false, op: .6 },
      onLand: x => { lvInk(x.tx, x.tz, ph); soSnd('l_spit', { x: x.tx, z: x.tz }, { gap: 40, rate: .8 }); } });
    soSnd('l_spit', B, { gap: 60 }); sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'undertow') { lvPool(a.px, a.pz, ph); sbCast(1); }
  else if (a.k === 'bite') {
    if (sbInCone(M.x, M.z, B.x, B.z, B.face, mv.r, mv.arc) && M.y < 2.5) soHurtBy({ ...mv, k: 'bite' });
    sbArcFx(B.x, B.z, B.face, mv.r, mv.arc, 1.6, '#ffb0a0'); soSnd('l_bite', B, { gap: 60 }); SO.shake = .25;
    sbOpen(B.queue.length ? .12 : mv.open);
  }
  else if (a.k === 'eyes') {
    const n = [4, 5, 6, 7][ph], base = Math.atan2(M.x, M.z);
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * .55 + (Math.random() - .5) * .2, r = 13.8 + Math.random() * 1.4, x = Math.sin(ang) * r, z = Math.cos(ang) * r;
      const g = new THREE.Group(), ball = new THREE.Mesh(SO.lvMats.ball, new THREE.MeshStandardMaterial({ color: '#0d1a1a', emissive: LV_EYE[1], emissiveIntensity: 1.6 })); ball.scale.setScalar(.45); g.add(ball);
      const sp2 = soSprite('flare_01', LV_EYE[1], 2.2, 0); g.add(sp2); SO.S.add(g);
      SO.lvEyes.push({ g, sp: sp2, x, z, y: -1, t: 1.1 + i * .48 / Math.sqrt(sp) });
    }
    soSnd('l_eye', B, { gap: 100, rate: .7 }); soPop('👁️ Eyes in the Deep: keep moving', 'bad');
    sbCast(1.5);
  }
  else if (a.k === 'gaze') {
    const dir = Math.random() < .5 ? 1 : -1, toP = Math.atan2(M.x - B.x, M.z - B.z), h = SO.gs.head;
    B.state = 'gaze'; B.t = .9 + 2.6;
    sbBeam({ from: () => { const v = new THREE.Vector3(0, .5, 2.4).applyMatrix4(h.matrixWorld); return { x: v.x, y: 1.3, z: v.z }; }, ang: toP - dir * 1, sweep: dir * .8 * Math.sqrt(sp), warm: .9, dur: 2.6, len: 30, wid: 1.1, col: '#c3fae8',
      block: (x, z, o) => LV_MASTS.some(p => { const dx = x - o.x, dz = z - o.z, L = Math.hypot(dx, dz), t = ((p.x - o.x) * dx + (p.z - o.z) * dz) / (L * L); if (t <= 0 || t >= 1) return false; return Math.hypot(o.x + dx * t - p.x, o.z + dz * t - p.z) < .95; }),
      touch: b => { if ((b.cd = (b.cd || 0) - 1 / 60) > 0) return; b.cd = .8; soHurtBy({ ...mv, k: 'gaze', x: B.x, z: B.z }); } });
    soSnd('l_beam', B, { gap: 200 }); soPop('🔦 Abyssal Gaze: get behind a mast', 'bad');
  }
  else if (a.k === 'wave') {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 8, 80), new THREE.MeshBasicMaterial({ color: '#c5f6fa', transparent: true, opacity: .7, depthWrite: false })); m.rotation.x = Math.PI / 2; m.position.set(B.x, .3, B.z); SO.S.add(m);
    SO.rings.push({ x: B.x, z: B.z, r: 2.5, v: 6.5, mv: { ...mv, k: 'wave' }, m, max: 30 });
    soSnd('l_roar', B, { gap: 200, rate: 1.2, vol: .8 }); soSnd('l_splash', B, { gap: 50, rate: .6 }); SO.shake = .7; soPop('🌊 The tide: jump it', 'bad');
    sbOpen(mv.open);
  }
  else sbOpen(.3);
}
function lvInk(x, z, ph) {
  sbZone(x, z, 2.5, ph >= 2 ? 13 : 6.5, { col: '#05060c', op: .78, alpha: 'scorch_01', puffs: 3, tex: 'smoke_03', pcol: '#0b0c18', pop: .35, py: .4,
    onIn: () => { SO.me.ink = Math.max(SO.me.ink || 0, 1.2); if (!SO.lvInkSeen) { SO.lvInkSeen = 1; soPop('🦑 Ink: it blinds you, step out', 'bad'); } } });
}
function lvPool(x, z, ph) {
  const w = { x, z, hit: .6 }; SO.lvPools.push(w);
  const rings = [0, 1, 2].map(i => { const r = sbFloor(new THREE.RingGeometry(.7 + i * .9, .9 + i * .9, 36, 1, 0, Math.PI * 1.4), '#74c0fc', x, z, 0, .5, .1 + i * .01); return r; });
  sbZone(x, z, 3.2, 5.5 + ph * .5, { col: '#0b2a3a', op: .6, step: (zn, dt, fin) => { rings.forEach((r, i) => { r.rotation.z += dt * (3 - i * .7); r.material.opacity = .5 * fin; }); if (Math.random() < dt * 14) soBurst(new THREE.Vector3(x + (Math.random() - .5) * 4, .1, z + (Math.random() - .5) * 4), { tex: 'circle_05', col: '#a5d8ff', n: 1, size: .4, life: .5, speed: 0, grow: 1.5, op: .6 }); },
    onEnd: () => { rings.forEach(sbKill); SO.lvPools = SO.lvPools.filter(p => p !== w); } });
  soSnd('l_bubble', w, { gap: 100 }); if (!SO.lvPoolSeen) { SO.lvPoolSeen = 1; soPop('🌀 Undertow: run against the pull', 'bad'); }
}
// its own states: sinking to come up elsewhere, the gaze, stunned on the stones
const LV_STATES = {
  dive: (dt) => { const B = SO.B; if (B.t <= 0) {
    // under: it chooses where to come up (the slot nearest you, but not where it was), and that spot is marked
    const M = SO.me, me = Math.atan2(M.x, M.z), slots = Array.from({ length: 6 }, (_, i) => i * Math.PI / 3).filter(a => Math.abs(soAng(a - B.ang)) > .3).sort((x, y) => Math.abs(soAng(x - me)) - Math.abs(soAng(y - me)));
    const a = slots[Math.random() < .7 ? 0 : 1], p = lvAt(a); B.state = 'air'; B.t = 1.4 / Math.sqrt(soSpeed()); B.next = a; B.side = Math.random() < .5 ? 1 : 0;
    sbMark(Math.sin(a) * 11.4, Math.cos(a) * 11.4, 3.6, B.t, { col: '#4dabf7', mv: { ...LV_MV.dive, k: 'dive' }, free: 1, onFire: () => { soSnd('l_splash', p, { gap: 50, vol: 1.2 }); SO.shake = .5; for (let i = 0; i < 8; i++) soBurst(new THREE.Vector3(p.x * .85 + (Math.random() - .5) * 4, .5, p.z * .85 + (Math.random() - .5) * 4), { tex: 'circle_05', col: '#c5f6fa', n: 1, size: 1.2, life: .7, speed: 2, grow: 2, op: .7, up: 1 }); } });
  } },
  air: (dt) => { const B = SO.B; if (B.t <= 0) { const p = lvAt(B.next); B.ang = B.next; B.x = p.x; B.z = p.z; B.face = B.ang + Math.PI; lvPlaceTents(); SO.lvT.forEach(T => { if (T.alive) { T.st = 'up'; T.k = 0; T.grow = .4; } }); B.state = 'recover'; B.guard = false; B.t = .5; } },
  gaze: (dt) => { const B = SO.B; if (B.t <= 0) sbOpen(LV_MV.gaze.open); },
  stun: (dt) => { },
};
// your swing: a tentacle lying on the stones takes it if it's nearer than the head
function lvSwing(a, A, base) {
  const M = SO.me, B = SO.B; if (M.y > 1.6) return true;
  let best = null, bd = 99;
  for (const T of SO.lvT) {
    if (!T.alive || (T.st !== 'lie' && T.st !== 'slam')) continue;
    const rx = M.x - T.bx, rz = M.z - T.bz, dx = Math.sin(T.lane), dz = Math.cos(T.lane), along = Math.max(0, Math.min(T.L * .9, rx * dx + rz * dz)), px = T.bx + dx * along, pz = T.bz + dz * along, d = Math.hypot(M.x - px, M.z - pz);
    const ang = Math.abs(soAng(Math.atan2(px - M.x, pz - M.z) - M.face));
    if (d - .6 < A.reach && (ang < A.arc || d < .9) && d < bd) { bd = d; best = { T, px, pz }; }
  }
  const head = soDist(M, B) - soD().br + .3;
  if (!best || (head < bd && Math.abs(soAng(Math.atan2(B.x - M.x, B.z - M.z) - M.face)) < A.arc)) return false;
  if (a.sk) soSkillHit(a.sk, false, 't' + best.T.i); else soHit(base * SO.pow, { label: a.k, base: true, part: 't' + best.T.i, cut: a.k === 'heavy' ? 2 : 1 });
  soImpact(a.k === 'heavy' ? 1.6 : 1, new THREE.Vector3(best.px, .6, best.pz));
  return true;
}
// a spell or skill on a tentacle
function lvPartHit(part, n, o) {
  if (!/^t\d/.test(part)) return false;
  soHit(n, { ...o, part: part.slice(0, 2), cut: 1 }); return true;
}
function lvTent(part) { return part && /^t\d/.test(part) ? SO.lvT[+part[1]] : null; }
function lvOnHit(armour, o) {
  const T = lvTent(o.part); if (!T || !T.alive || armour) return;
  T.hp -= o.cut || 1; T.flash = .15;
  if (T.hp <= 0) {
    T.alive = false; T.st = 'cut'; T.regrow = 20; soSnd('l_cut', { x: T.bx, z: T.bz }, { gap: 50 }); soSnd('l_roar', SO.B, { gap: 300, rate: 1.4, vol: .6 });
    const at = T.pts[3] || new THREE.Vector3(T.bx, 1, T.bz); soBurst(at, { tex: 'dirt_02', col: '#3b2f48', n: 10, size: .5, life: .8, speed: 5, grav: 12, up: .5, add: false, op: .95 });
    const left = lvAlive();
    soPop(left ? `✂️ Tentacle cut (${left} left)` : '💥 All three cut: it\'s stunned', 'good');
    if (!left) { const B = SO.B; soClearTele(); B.queue = []; B.state = 'stun'; B.t = 99; B.stun = 5; SO.lvT.forEach(t => { t.regrow = Math.max(t.regrow, 5.5); }); }
  }
}

// ---------- the body and the sea follow the fight ----------
function lvAnim(dt, t) {
  const S = SO.gs, B = SO.B, st = B.state, ph = SO.cine ? 0 : soPhase(), M = SO.me;
  if (!S) return;
  // how high it stands out of the water: under in its sleep and its dive, slumped on the stones when stunned
  const want = st === 'sleep' ? -7.5 : st === 'air' || st === 'dive' ? -9 : st === 'down' ? -6 : B.stun > 0 ? -1.6 : 0;
  B.y += (want - B.y) * Math.min(1, dt * (st === 'dive' ? 2.2 : st === 'wake' ? 1.6 : 2.6));
  const R = S.root; R.position.y = B.y + Math.sin(t * .8) * .25;
  S.root.visible = B.y > -8.8;
  const toP = Math.atan2(M.x - B.x, M.z - B.z), look = Math.max(-.6, Math.min(.6, soAng(toP - B.face)));
  S.head.rotation.y += (look - S.head.rotation.y) * Math.min(1, dt * 3);
  const a = B.atk, wind = st === 'wind' || st === 'hold', wp = wind && a ? 1 - B.t / a.w : 0;
  const jawW = st === 'roar' || (st === 'wake' && SO.cine?.t > soD().cineT.roar) ? .7 : wind && (a.k === 'spit' || a.k === 'bite' || a.k === 'wave') ? wp * .6 : st === 'gaze' ? .35 : B.stun > 0 ? .5 : st === 'down' ? .8 : .05 + Math.sin(t * 1.3) * .03;
  S.jaw.rotation.x += (jawW - S.jaw.rotation.x) * Math.min(1, dt * 10);
  S.head.rotation.x += ((B.stun > 0 ? .45 : wind && a.k === 'bite' ? -.2 * wp : st === 'roar' ? -.35 : 0) - S.head.rotation.x) * Math.min(1, dt * 5);
  // eyes: dim asleep, brighter each phase, blazing when they're a weak point
  const weak = B.stun > 0 || st === 'gaze';
  S.eyeM.emissive.set(LV_EYE[ph]); S.eyeM.color.set(LV_EYE[ph]); S.glow.color.set(LV_EYE[ph]);
  S.eyeM.emissiveIntensity = (SO.cine && SO.cine.t < soD().cineT.eyes ? .1 : 1.8 + ph * .3) * (weak ? 1.6 + Math.sin(t * 14) * .3 : 1); S.glow.intensity = SO.cine && SO.cine.t < soD().cineT.eyes ? .1 : 1.5 + (weak ? 2 : 0);
  S.eyeGl.forEach(g => { g.material.color.set(LV_EYE[ph]); g.material.opacity = (SO.cine && SO.cine.t < soD().cineT.eyes ? .05 : .55 + ph * .1) * (weak ? 1.5 : 1) * (.9 + Math.sin(t * 5) * .1); });
  if (S.flash > 0) S.flash -= dt;
  // tentacles
  for (const T of SO.lvT || []) lvTentStep(T, dt, t);
  // the sea heaves; light glows far down
  const L = SO.lvSea;
  if (L && (L.tk = (L.tk || 0) + dt) > (hxLow() ? .1 : .033)) {
    L.tk = 0; const p = L.sea.geometry.attributes.position, b = L.base;
    for (let i = 0; i < p.count; i++) { const x = b[i * 3], z = b[i * 3 + 2]; p.array[i * 3 + 1] = Math.sin(x * .25 + t * .9) * .12 + Math.sin(z * .31 - t * .7) * .1 + Math.sin((x + z) * .6 + t * 1.7) * .03; }
    p.needsUpdate = true; L.sea.geometry.computeVertexNormals();
  }
  if (L) L.glows.forEach(g => { g.g.material.opacity = .12 + Math.sin(t * .6 + g.ph) * .06; });
  sbMoteStep(t, dt); sbFxStep(dt);
}
// a tentacle's curve: up and swaying (k 0), reared back (k -1), lying down its lane (k 1)
function lvTentStep(T, dt, t) {
  const B = SO.B, st = T.st;
  const target = !T.alive ? 0 : st === 'sunk' || B.state === 'air' || B.state === 'dive' || B.state === 'sleep' || B.state === 'down' ? -2 : st === 'slam' || st === 'lie' ? 1 : st === 'raise' ? T.k : st === 'lift' ? 0 : 0;
  if (st === 'raise') { /* lvTeleStep sets k */ } else T.k += (target - T.k) * Math.min(1, dt * (st === 'slam' ? 30 : st === 'lift' ? 5 : 3));
  const bx = T.bx, bz = T.bz, inA = Math.atan2(-bx, -bz), lane = T.lane ?? inA, k = T.k, sink = Math.min(0, k + 1) * 0 + (k < -1.5 ? (k + 1) * 6 : 0);
  const n = T.segs.length, len = T.alive ? 1 : .18, ph = T.ph;
  T.pts.length = 0;
  for (let j = 0; j < n; j++) {
    const u = j / (n - 1), uu = u * len * T.grow;
    // standing: rises in a hooked curve over the water, swaying
    const sw = Math.sin(t * 1.3 + uu * 3 + ph) * uu * 1.3, cu = Math.sin(t * .9 + ph) * .4;
    const ux = bx + Math.sin(inA) * (uu * 3.5 + uu * uu * 2.2) + Math.cos(inA) * sw, uy = -1.6 + uu * 10 - uu * uu * 2 * (1 + cu), uz = bz + Math.cos(inA) * (uu * 3.5 + uu * uu * 2.2) - Math.sin(inA) * sw;
    let x = ux, y = uy, z = uz;
    if (k > 0) { // down its lane
      const L = (T.L || 18) * uu, lx = bx + Math.sin(lane) * L, lz = bz + Math.cos(lane) * L, ly = .38 + Math.pow(1 - uu, 4) * 1.6 + Math.sin(t * 6 + uu * 9) * .04 * (st === 'lie' ? 1 : 0);
      x = ux + (lx - ux) * k; y = uy + (ly - uy) * k; z = uz + (lz - uz) * k;
    } else if (k < 0 && k >= -1.01) { // reared back over the lane, trembling
      const q = -k, rx = bx - Math.sin(lane) * uu * 2 + Math.sin(lane) * uu * uu * 4, rz = bz - Math.cos(lane) * uu * 2 + Math.cos(lane) * uu * uu * 4, ry = -1.6 + uu * 13 + Math.sin(t * 40) * .05 * q;
      x = ux + (rx - ux) * q; y = uy + (ry - uy) * q; z = uz + (rz - uz) * q;
    }
    y += sink + (B.stun > 0 && T.alive ? -1 : 0);
    const S2 = T.segs[j]; S2.s.position.set(x, y, z);
    T.pts.push(S2.s.position);
  }
  lvTube(T, T.alive ? T.grow : .6);
  if (T.flash > 0 || T.flashed) { T.flash -= dt; T.flashed = T.flash > 0; T.tube.material.emissive.setRGB(T.flashed ? .45 : 0, T.flashed ? .18 : 0, T.flashed ? .12 : 0); }
}

// ---------- its intro: dark water and drifting lanterns; something stirs; pale eyes open far under the surface;
// it breaches in a storm of spray, the tentacles rise, and it roars ----------
const LV_CINE = { eyes: 3.2, stand: 4.3, roar: 5.8, title: 6.4, bar: 8.4, back: 8.9, end: 9.9 };
function lvCine(C, at) {
  const B = SO.B;
  (SO.torches || []).forEach((tc, i) => { if (at(.4 + i * .35)) soTorchLight(tc); });
  if (at(.3) || at(2)) soSnd('l_bubble', B, { vol: .8 });
  if (at(1.2)) soSnd('l_roar', B, { vol: .35, rate: .55 });
  if (at(LV_CINE.eyes)) { soSnd('l_eye', B, { rate: .6 }); soTorchFlare(.5); }
  if (at(LV_CINE.stand)) { B.state = 'wake'; soSnd('l_splash', B, { vol: 1.3, rate: .7 }); SO.shake = .9; SO.lvT.forEach(T => { T.st = 'up'; }); for (let i = 0; i < 16; i++) soBurst(new THREE.Vector3(B.x + (Math.random() - .5) * 8, 1 + Math.random() * 4, B.z + (Math.random() - .5) * 6), { tex: 'smoke_03', col: '#c5f6fa', n: 1, size: 2.4, life: 1.4, speed: 3, grav: 5, grow: 1, add: false, op: .7, up: 1 }); }
  if (at(LV_CINE.roar)) { B.state = 'roar'; SO.shake = 1.4; soSnd('l_roar', B); soTorchFlare(1.6); SO.rings.push({ x: B.x, z: B.z, r: 1, v: 12, mv: { d: 0 }, m: soRing('#c5f6fa'), cine: 1 }); }
  if (at(LV_CINE.title)) { soSnd('g_title', null); SO.shake = Math.max(SO.shake, .3); }
  if (at(LV_CINE.roar + 1.8)) B.state = 'wake';
}
function lvEnd() {
  sbEnd();
  (SO.lvEyes || []).forEach(e => sbKill(e.g)); SO.lvEyes = []; SO.lvPools = [];
  if (SO.over && SO.res?.how === 'felled') (SO.lvT || []).forEach(T => { T.st = 'sunk'; });
}

SO_DEFS[LV_KEY] = {
  key: LV_KEY, name: 'The Drowned Leviathan', title: 'The Drowned Leviathan', lore: 'It pulls the unwary down into an endless deep, and they never look up again', felled: 'LEVIATHAN FELLED',
  ph: LV_PH, br: 2.4, numY: 6.2, snd: { die: 'l_roar' },
  hitb: () => { const G = SO.gs, list = [['head', 2.3, G.parts.head], ['jaw', 1.4, G.parts.jaw], ['neck', 1.9, G.parts.neck]]; for (const T of SO.lvT || []) if (T.alive) for (let j = 2; j < LV_SEG; j += 3) list.push(['t' + T.i + '_' + j, .8, T.segs[j].s]); return list; },
  tips: 'It never leaves the water: you fight its reach. Its tentacles slam down the green lanes and then lie on the stones: hit them there, heavy hits cut them. Every tentacle still up shields its head; cut all three and it\'s stunned and its eyes are a weak point. Ink blinds you, whirlpools drag you, and the water between the stones is slow and pulls at you: stay on the platforms. Esc shows the controls.',
  armTxt: '🦑 Shielded: its tentacles guard the head. Hit a tentacle while it lies on the stones',
  scene: lvScene, start: lvStart, step: sbStep, anim: lvAnim, cine: lvCine, cineT: LV_CINE, cineCam: sbCineCam, end: lvEnd,
  shellN: 'Its slick hide', shellCol: '#96f2d7',
  cineEnd: () => { SO.lvT.forEach(T => { if (T.st === 'sunk') T.st = 'up'; }); SO.B.y = 0; soPop('🦑 Hit its tentacles while they lie on the stones', 'good'); },
  open: (o = {}) => { const B = SO.B, T = lvTent(o.part); if (T) return T.alive && (T.st === 'lie' || T.st === 'slam'); if (B.state === 'gaze' && o.weakHit) return true; return B.state === 'down' || B.stun > 0 || B.stag > 0 || B.state === 'tired' || B.state === 'cast' || (B.state === 'recover' && !B.guard); },
  mult: (o) => { if (lvTent(o.part)) return 1; return SO.B.stun > 0 ? 1.5 : 1 - .25 * lvAlive(); },
  weak: () => SO.B.stun > 0, crystalOn: () => SO.B.stun > 0 || SO.B.state === 'gaze', crystalR: 1.6,
  swing: lvSwing, partHit: lvPartHit, onHit: lvOnHit,
  speedK: () => (SO.lvWet ? .6 : 1) * (SO.me.ink > 0 ? .85 : 1),
  tag: open => { const B = SO.B, n = lvAlive(); return B.stun > 0 ? ` · stunned: hit it now (${Math.ceil(B.stun)}s)` : B.state === 'air' ? ' · under the water…' : B.state === 'gaze' ? ' · Abyssal Gaze: hide behind a mast' : SO.lvT?.some(T => T.st === 'lie') ? ' · a tentacle lies on the stones: hit it' : (open ? ' · exposed' : ' · shielded') + ` · ${n} tentacle${n === 1 ? '' : 's'}`; },
  chips: () => [SO.lvWet && '🌊 In the water'],
  x: {
    MV: LV_MV, weights: lvWeights, fol: { lash: ['lash', 'spit'], spit: ['lash'], bite: ['lash', 'bite'] }, feints: { bite: ['spit', 'lash'] },
    begin: lvBegin, tele: lvTele, teleStep: lvTeleStep, strike: lvStrike, move: lvMove, always: lvAlways, states: LV_STATES, busy: ['air', 'dive', 'gaze', 'stun'],
    turn: {}, ringCol: '#c5f6fa', tiredSnd: 'l_bubble',
    roar: () => { soSnd('l_roar', SO.B); soSnd('l_splash', SO.B, { gap: 100 }); },
    phTxt: ['', '👁️ Eyes rise round the arena and fire at you', '🔦 A beam of light sweeps the stones: hide behind the masts', '🌊 The platforms are sinking'],
    windSnd: k => ({ lash: ['l_splash', { vol: .6, rate: 1.2 }], spit: ['l_bubble', { vol: .7 }], bite: ['l_roar', { vol: .4, rate: 1.5 }], undertow: ['l_bubble'], eyes: ['l_eye', { rate: .7 }], gaze: ['l_beam', { vol: .5, rate: .8 }], wave: ['l_roar', { vol: .8, rate: .8 }] })[k],
    cam: { h: 4.5, r0: 16, r1: 9, a0: .9, sw: 1.2, y0: 1.4, rf: 7, rb: 12, yb: 1.4 },
  },
  island: lvIsland,
  // for the tests: tentacles up and ready, what shows a move happened, and its own rules
  testPrep: () => { SO.B.stun = 0; SO.lvT.forEach(T => { T.alive = true; T.hp = 4; T.grow = 1; T.st = 'up'; T.k = 0; T.regrow = 0; }); SO.lvPools = []; },
  testSeen: s => { (SO.lvT || []).forEach(T => s.add(T.st)); },
  test: () => {
    const r = {}, B = SO.B, M = SO.me; SO.time = 40; soD().testPrep(); if (SO.shell) SO.shell.hp = 0; // 2.107: these check skill damage, so the melee-only shell is off
    const T = SO.lvT[0]; T.st = 'lie'; T.lane = 0; T.L = 18; B.state = 'idle';
    const d0 = SO.dealt; soHit(50, { part: 't0', cut: 2 }); r.tentacleTakesFull = SO.dealt - d0 > 50;
    const d1 = SO.dealt; Object.assign(B, { state: 'recover', guard: false, t: 1 }); soHit(50, { part: 'head' }); r.headShielded = SO.dealt - d1 < (SO.dealt - d0) * .5;
    soHit(50, { part: 't0', cut: 2 }); r.twoHeaviesCut = !T.alive && T.regrow > 15;
    for (const t of SO.lvT.slice(1)) { t.st = 'lie'; soHit(50, { part: 't' + t.i, cut: 2 }); soHit(50, { part: 't' + t.i, cut: 2 }); }
    r.allCutStuns = B.stun > 4 && B.state === 'stun';
    const d2 = SO.dealt; soHit(50, { part: 'head' }); r.stunnedHeadTakesMore = SO.dealt - d2 > 80;
    B.stun = 0; B.state = 'idle'; soD().testPrep();
    M.x = 0; M.z = 4.45; lvAlways(1 / 60, 0, 1); r.waterSlows = soD().speedK() < .7;
    M.ink = 0; const st = SO.lvPlat.find(q => !q.sunk) || SO.lvPlat[0]; M.x = st.x; M.z = st.z; lvAlways(1 / 60, 0, 1); r.stoneIsNot = soD().speedK() === 1;
    lvInk(M.x, M.z, 0); for (let i = 0; i < 40; i++) sbHaz(1 / 60); r.inkBlinds = M.ink > 0;
    sbEnd(); M.ink = 0;
    M.x = 0; M.z = 8.3; M.ink = 0; const w = SO.lvPools; lvPool(0, 12.4, 0); const z0 = M.z; for (let i = 0; i < 30; i++) lvAlways(1 / 60, 0, 1); r.undertowPulls = M.z > z0 + .3; sbEnd(); SO.lvPools = []; void w;
    SO.dealt = SO.fhp * .9; SO.lvSink.next = SO.time - 1; lvAlways(1 / 60, 3, 1); r.platformsSink = SO.lvPlat.some(p => p.warn > 0); SO.lvPlat.forEach(p => { p.warn = 0; p.sunk = 0; p.g.position.y = 0; }); SO.lvSink = { next: 0, n: 0 }; SO.dealt = 0;
    // the gaze is blocked by a mast between you and the head
    const m0 = LV_MASTS[0], o = { x: B.x, z: B.z }, bx = m0.x + (m0.x - o.x) / Math.hypot(m0.x - o.x, m0.z - o.z) * 1.5, bz = m0.z + (m0.z - o.z) / Math.hypot(m0.x - o.x, m0.z - o.z) * 1.5;
    r.mastHides = LV_MASTS.some(p => { const dx = bx - o.x, dz = bz - o.z, L = Math.hypot(dx, dz), t = ((p.x - o.x) * dx + (p.z - o.z) * dz) / (L * L); return t > 0 && t < 1 && Math.hypot(o.x + dx * t - p.x, o.z + dz * t - p.z) < .95; });
    M.x = 0; M.z = 6; return r;
  },
};

// ---------- the boss island in its week: a pool of black water in the arena ring, the beast rising out of it ----------
function lvIsland(W, g, top, rnd, dead) {
  const M = (geo, col, x, y, z, p = W, gl) => is3mesh(geo, col, x, y, z, p, gl);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(4.6, 40), new THREE.MeshStandardMaterial({ color: dead ? '#1b2a30' : '#0b1d24', roughness: .1, metalness: .5 })); pool.rotation.x = -Math.PI / 2; pool.position.y = top + .27; W.add(pool);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + .3, r = 3.4, p = M(new THREE.CylinderGeometry(.75, .85, .5, 10), '#4a5157', Math.sin(a) * r, top + .3, Math.cos(a) * r); p.castShadow = true; }
  const mast = new THREE.Group(); mast.position.set(2.6, top, -2.4); mast.rotation.z = .2; W.add(mast); M(new THREE.CylinderGeometry(.12, .16, 3.2, 6), '#3b2e24', 0, 1.6, 0, mast); M(new THREE.CylinderGeometry(.06, .06, 1.8, 5), '#3b2e24', 0, 2.5, 0, mast).rotation.z = Math.PI / 2;
  const S = lvMake({ k: .32 }); const R = S.root; R.position.set(0, top + (dead ? -1.4 : -.2), -1.6); R.rotation.y = 0; W.add(R);
  if (dead) { S.head.rotation.x = .7; S.jaw.rotation.x = .8; S.eyeM.emissiveIntensity = 0; S.glow.intensity = 0; S.eyeM.color.set('#4a5157'); }
  // two tentacles curling up out of the pool
  const tm = new THREE.MeshStandardMaterial({ color: '#2d2438', roughness: .5 }), ball = new THREE.SphereGeometry(1, 8, 6);
  for (const s of [-1, 1]) for (let j = 0; j < 10; j++) { const u = j / 9, b = new THREE.Mesh(ball, tm); b.scale.setScalar(.26 * (1 - u * .75)); b.position.set(s * (1.6 + u * 1.2 - u * u * .8), top + (dead ? .3 : .2 + u * 2.6 - u * u * .6), -.4 + u * .9); b.castShadow = true; W.add(b); }
  if (typeof biIdle === 'function') biIdle(dead ? null : R, { fires: [] });
  return true;
}
