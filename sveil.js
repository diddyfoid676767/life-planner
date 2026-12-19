'use strict';
/* The Grey Veil (2.106: the seventh Souls boss, was the Fog of Distraction). A giant shifting cloud of grey mist in
   the shape of a veiled woman, with long trailing sleeves and no face, just two dim lights; ghostly hands reach
   out of the fog. In the Hollow Mire: a foggy, colourless moor with ruined archways appearing and fading.
   Illusions and summons: it barely attacks itself; its fog and phantoms do the work. A "find the real one"
   fight (see boss-souls/plan.md).
   - Phantom Hands (hands burst up on marked circles in waves), Drift (it floats away, leaving clouds that swap
     your controls), Veil Ring (a slow ring of mist: jump it), Grasping Mist (a sweeping beam of fog that drags at
     you), and a lash of its sleeve if you crowd it.
   - Foggy: 45% of your hits miss, unless you landed a Focus skill in the last 8 s or just perfect-dodged.
     Monks and Rangers always see through it.
   - 70% Lost Ones: three grey phantoms walk at you and swing; killing one reveals the Veil for 5 s.
   - 40% Mirror Veil: two fake copies of itself; only the real one leaves footprints.
   - 15% Whiteout: the fog closes in from the edge; phantoms and hands come together, and clouds last longer. */

const GV_KEY = 'Fog of Distraction';
const GV_MV = {
  hands: { n: 'Phantom Hands', w: .75, d: .26, r: 1.5, open: .8, cd: 2 },
  drift: { n: 'Drift', w: .5, d: 0, open: .9, cd: 4.5 },
  ring: { n: 'Veil Ring', w: .8, d: .28, open: .9, cd: 4, low: 1 },
  mist: { n: 'Grasping Mist', w: .9, d: 0, open: .3, cd: 6 },
  sleeve: { n: 'Sleeve Lash', w: .55, d: .32, r: 4.6, arc: 1.4, open: 1, cd: 2.2 },
  wail: { n: 'Wail of the Lost', w: 1.15, d: .34, r: 11, arc: .42, open: 1.6, ph: 1, cd: 7 },
  lost: { n: 'Lost Ones', w: .8, d: 0, open: .8, ph: 1, cd: 14 },
  mirror: { n: 'Mirror Veil', w: .8, d: 0, open: .6, ph: 2, cd: 16 },
  whiteout: { n: 'Whiteout', w: 1, d: 0, open: .4, ph: 3, cd: 999 },
};
const GV_PH = [{ at: 1, n: 'The Hollow Mire', sp: 1.0 }, { at: .7, n: 'Lost Ones', sp: 1.06 }, { at: .4, n: 'Mirror Veil', sp: 1.15 }, { at: .15, n: 'Whiteout', sp: 1.26 }];
const gvMat = (c, op = .6, em = '#495057') => new THREE.MeshStandardMaterial({ color: c, emissive: em, emissiveIntensity: .5, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, roughness: 1 });

// ---------- the body: a veiled woman made of mist ----------
function gvHandMesh(m, k = 1) {
  const g = new THREE.Group(), add = (geo, x, y, z) => { const me = new THREE.Mesh(geo, m); me.position.set(x * k, y * k, z * k); g.add(me); return me; };
  add(new THREE.BoxGeometry(.5 * k, .62 * k, .16 * k), 0, .3, 0);
  for (let i = 0; i < 4; i++) { const f = add(new THREE.CylinderGeometry(.04 * k, .055 * k, (.42 + (i === 1 || i === 2 ? .08 : 0)) * k, 5), -.18 + i * .12, .82, .03); f.rotation.x = .25 + i * .05; }
  const th = add(new THREE.CylinderGeometry(.045 * k, .06 * k, .35 * k, 5), .3, .35, .05); th.rotation.z = -.8;
  add(new THREE.CylinderGeometry(.18 * k, .14 * k, .7 * k, 8), 0, -.3, 0);
  return g;
}
function gvMake(copy) {
  const root = new THREE.Group(), mats = [], rnd = seeded('veil' + (copy || ''));
  const mk = (c, op, em) => { const m = gvMat(c, op, em); mats.push(m); return m; };
  const robe = mk('#adb5bd', .5), veil = mk('#ced4da', .62), dark = mk('#495057', .7, '#212529'), hand = mk('#dee2e6', .55, '#868e96');
  const eyeM = new THREE.MeshBasicMaterial({ color: '#f1f3f5', transparent: true, opacity: .9 }); mats.push(eyeM);
  const add = (geo, m, x, y, z, p = root) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); p.add(me); return me; };
  const body = new THREE.Group(); root.add(body);
  // a long gown that frays into mist at the hem
  const g = new THREE.ConeGeometry(1.7, 4.4, 20, 4, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -1) { p.setX(i, p.getX(i) * (1 + (rnd() - .5) * .25)); p.setZ(i, p.getZ(i) * (1 + (rnd() - .5) * .25)); p.setY(i, y + rnd() * .5); } }
  g.computeVertexNormals();
  const gown = add(g, robe, 0, 2.3, 0, body);
  add(new THREE.CylinderGeometry(.42, .7, 1.5, 12, 1, true), veil, 0, 4.2, 0, body);
  // the veiled head: no face, just two dim lights
  const head = add(new THREE.SphereGeometry(.52, 16, 12), veil, 0, 5.25, .05, body); head.scale.set(1, 1.25, 1);
  add(new THREE.ConeGeometry(1.05, 2, 16, 1, true), veil, 0, 4.6, -.05, body);
  add(new THREE.SphereGeometry(.42, 12, 10), dark, 0, 5.2, .18, body).scale.set(.9, 1.1, .6);
  const eyes = [-1, 1].map(s => add(new THREE.SphereGeometry(.06, 8, 6), eyeM, s * .16, 5.3, .5, body));
  const eyeGl = [-1, 1].map(s => { const sp = soSprite('flare_01', '#e9ecef', .7, .5); sp.position.set(s * .16, 5.3, .55); body.add(sp); return sp; });
  // long trailing sleeves, ghostly hands at their ends
  const arms = [-1, 1].map(s => {
    const a = new THREE.Group(); a.position.set(s * .7, 4.5, 0); body.add(a);
    const sl = add(new THREE.ConeGeometry(.42, 3, 12, 1, true), robe, 0, -1.5, 0, a); sl.rotation.x = Math.PI;
    const h = gvHandMesh(hand, 1.1); h.position.set(0, -3.1, .1); h.rotation.x = Math.PI; a.add(h);
    return { a, s, h };
  });
  // mist curling off it
  const puffs = [];
  for (let i = 0; i < 9; i++) { const sp = soSprite('smoke_03', '#ced4da', 2.4 + rnd() * 1.4, .3, false); sp.position.set((rnd() - .5) * 2, 1 + rnd() * 4, (rnd() - .5) * 2); body.add(sp); puffs.push({ sp, a: rnd() * 6.28, y: sp.position.y, ph: rnd() * 9 }); }
  const S = sbFake(root, { body: gown, head, hand_l: arms[0].h, hand_r: arms[1].h }, { body, head, arms, eyes, eyeGl, eyeM, puffs, mats, dispose: () => mats.forEach(m => m.dispose()) });
  S.cm = veil; return S;
}

// ---------- the arena: the Hollow Mire ----------
function gvScene(S, low) {
  sbLights(S, low, { bg: '#8a9098', fog: '#9aa0a8', dens: .045, sky: '#dee2e6', ground: '#495057', hemi: .95, key: '#f1f3f5', keyI: .7, keyAt: [-4, 26, 10] });
  const W = new THREE.Group(); S.add(W); const rnd = seeded('hollow-mire'), m = (geo, col, x, y, z, glow) => is3mesh(geo, col, x, y, z, W, glow);
  const fl = m(new THREE.CylinderGeometry(19, 19.5, .6, 48), '#5c6066', 0, -.3, 0); fl.receiveShadow = true;
  for (let i = 0; i < 18; i++) { const c = m(new THREE.CircleGeometry(1 + rnd() * 2.6, 10), rnd() < .5 ? '#686c72' : '#50545a', (rnd() - .5) * 28, .012 + i * .0004, (rnd() - .5) * 28); c.rotation.x = -Math.PI / 2; c.castShadow = false; c.receiveShadow = true; }
  // heather and grey grass
  for (let i = 0; i < (low ? 50 : 120); i++) { const a = rnd() * 6.28, r = 3 + rnd() * 14, t = m(new THREE.ConeGeometry(.15 + rnd() * .2, .3 + rnd() * .4, 4), rnd() < .5 ? '#73777d' : '#868a90', Math.sin(a) * r, .15, Math.cos(a) * r); t.castShadow = false; }
  // standing stones, and ruined archways that appear and fade in the fog
  for (let i = 0; i < 10; i++) { const a = rnd() * 6.28, r = 14.5 + rnd() * 3, h = 2 + rnd() * 2.5, s = m(is3rock(new THREE.BoxGeometry(1, h, .6, 2, 3, 1), rnd, .1), '#6c7076', Math.sin(a) * r, h / 2, Math.cos(a) * r); s.rotation.set((rnd() - .5) * .2, rnd() * 6, (rnd() - .5) * .2); }
  SO.gvArches = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + .2, r = 15.5 + rnd() * 2, g = new THREE.Group(); g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); g.rotation.y = a; S.add(g);
    const mt = new THREE.MeshStandardMaterial({ color: '#868e96', roughness: 1, transparent: true, opacity: 1 });
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.8, 6, .8), mt); c.position.set(s * 2, 3, 0); c.castShadow = true; g.add(c); }
    const top = new THREE.Mesh(new THREE.TorusGeometry(2, .4, 6, 12, Math.PI), mt); top.position.y = 6; g.add(top);
    if (i % 2) { g.children[1].scale.y = .55; g.children[1].position.y = 1.65; top.visible = false; }
    SO.gvArches.push({ g, mt, ph: rnd() * 9 });
  }
  // 2.107: three flat-topped standing stones to climb: up there you're above the fog and your hits never miss.
  // And sinking mire: it drags and slows you
  for (const [x, z] of [[-8.8, 2.5], [8.4, 4.4], [1.2, 9.6]]) sbLedge(W, { x, z, r: 1.35, h: 1.15 }, '#6c7076', '#7a7e84', rnd);
  SO.gvMire = [[-4.2, 4.8], [5.2, -1.4], [-1.5, -8.6]];
  // grey lanterns on posts (lit in the intro)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .5, r = 13.6, x = Math.cos(a) * r, z = Math.sin(a) * r; m(new THREE.CylinderGeometry(.1, .14, 2.2, 6), '#3a3e44', x, 1.1, z); sbFire(W, x, 2.35, z, { k: .45, col: '#e9ecef', core: '#ffffff', lcol: '#dee2e6' }); }
  sbMist(low ? 10 : 22, '#ced4da', { size: 10, op: .16, r: 13, y: .4 });
  sbMotes(low ? 10 : 30, '#f1f3f5', { size: .06, y0: .4, y1: 5, drift: .1 });
  // the Whiteout: fog closing in from the edge
  SO.gvWallM = new THREE.Mesh(new THREE.RingGeometry(1, 2.4, 64), new THREE.MeshBasicMaterial({ color: '#f1f3f5', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  SO.gvWallM.rotation.x = -Math.PI / 2; SO.gvWallM.position.y = .08; SO.gvWallM.renderOrder = 2; S.add(SO.gvWallM);
  SO.gvWallP = []; for (let i = 0; i < (low ? 16 : 30); i++) { const sp = soSprite('smoke_03', '#f1f3f5', 7, 0, false); sp.renderOrder = 3; S.add(sp); SO.gvWallP.push({ sp, a: i / (low ? 16 : 30) * 6.28, ph: rnd() * 9 }); }
  SO.gs = gvMake(); SO.gol = SO.gs; S.add(SO.gs.root);
}

// ---------- the fight ----------
function gvMireOn() {
  for (const [x, z] of SO.gvMire || []) sbPool(x, z, 1.8, { col: '#2e3236', op: .6, puffs: 3, tex: 'smoke_03', pcol: '#ced4da', pop: .25, py: .3, chip: .012,
    onIn: () => { SO.me.slow = Math.max(SO.me.slow || 0, .35); if (!SO.gvMireSeen) { SO.gvMireSeen = 1; soPop('🌫️ Sinking mire: it drags at you. Climb a standing stone to see clearly', 'bad'); } } });
}
function gvStart() {
  Object.assign(SO.B, { x: 0, z: -6, face: 0, state: 'sleep' });
  SO.gvClear = 0; SO.gvRev = 0; SO.gvPerf = 0; SO.gvPh = []; SO.gvCopies = []; SO.gvPrints = []; SO.gvWhite = null; SO.gvHandL = []; SO.gvPid = 0; SO.gvStepT = 0; SO.gvStepS = 1; SO.gvLast = null;
}
const gvSees = () => { const c = SO.P?.cls; return c === 'monk' || c === 'ranger'; };
// Foggy: 45% of hits miss unless it can be seen
const gvHigh = () => SO.me.y > .8 && SO.me.ground;
function gvMiss(o) {
  if (o.dot) return false;
  if (gvHigh()) { if (!SO.gvHighSeen) { SO.gvHighSeen = 1; soPop('⛰️ Above the fog: your hits can\'t miss up here', 'good'); } return false; }
  if (o.sk?.st === 'foc') { const was = SO.gvClear > 0; SO.gvClear = 8; if (!was) soPop('🧘 Focus: you see through the fog for 8 s', 'good'); return false; }
  if (gvSees() || SO.gvClear > 0 || SO.gvRev > 0) return false;
  const miss = Math.random() < .45; if (miss && !SO.gvMissSeen) { SO.gvMissSeen = 1; soPop('🌫️ Foggy: your hits can miss. A Focus skill or a perfect dodge clears it', 'bad'); }
  return miss;
}
function gvAlways(dt, ph, sp) {
  const B = SO.B, M = SO.me;
  if (SO.gvClear > 0) SO.gvClear -= dt; if (SO.gvRev > 0) SO.gvRev -= dt;
  const pf = SO.stats.perfect; if (pf > SO.gvPerf) { SO.gvPerf = pf; SO.gvClear = Math.max(SO.gvClear, 3); soPop('✨ Perfect dodge: you see it clearly for a moment', 'good'); }
  // footprints: only the real one leaves them
  const L = SO.gvLast || (SO.gvLast = { x: B.x, z: B.z }), moved = Math.hypot(B.x - L.x, B.z - L.z);
  if (B.state !== 'sleep' && B.state !== 'air' && ((SO.gvStepT -= dt) <= 0 || moved > .9)) { SO.gvStepT = 1.1; SO.gvLast = { x: B.x, z: B.z }; gvPrint(B.x, B.z, B.face); }
  SO.gvPrints = SO.gvPrints.filter(p => { p.t -= dt; p.m.material.opacity = Math.max(0, Math.min(1, p.t / 1.5)) * .65; if (p.t > 0) return true; sbKill(p.m); return false; });
  // hands rising and sinking
  SO.gvHandL = SO.gvHandL.filter(h => { h.t += dt; const y = h.t < .15 ? -1.4 + h.t / .15 * 1.4 : h.t < .6 ? 0 : -(h.t - .6) / .5 * 1.6; h.g.position.y = y; if (h.t < 1.1) return true; sbKill(h.g); return false; });
  // the Lost Ones walk at you and swing
  SO.gvPh = SO.gvPh.filter(P => {
    P.t -= dt; const d = Math.hypot(M.x - P.x, M.z - P.z), a = Math.atan2(M.x - P.x, M.z - P.z);
    if (P.hp <= 0) { return false; }
    if (P.st === 'walk') { P.face = a; if (d > 1.6) { const v = 2.2 * Math.sqrt(sp) * dt; P.x += Math.sin(a) * v; P.z += Math.cos(a) * v; } else if (P.t <= 0) { P.st = 'wind'; P.t = .6 / Math.sqrt(sp); P.tm = sbFloor(new THREE.CircleGeometry(2, 18, Math.PI / 2 - .9, 1.8), '#dee2e6', P.x, P.z, a + Math.PI, .25); } }
    else if (P.st === 'wind') { if (P.tm) { P.tm.position.set(P.x, .06, P.z); P.tm.material.opacity = .25 + (1 - P.t / .6) * .4; } if (P.t <= 0) { sbKill(P.tm); P.tm = null; if (sbInCone(M.x, M.z, P.x, P.z, P.face, 2.2, .95) && M.y < 1.4) soHurtBy({ n: 'Lost One', d: .13, k: 'lost', x: P.x, z: P.z }); sbArcFx(P.x, P.z, P.face, 2, .9, 1, '#dee2e6'); soSnd('g_swish', P, { gap: 60, rate: 1.2 }); P.st = 'rest'; P.t = 1 + Math.random() * .6; } }
    else if (P.t <= 0) P.st = 'walk';
    P.g.position.set(P.x, Math.sin(SO.time * 3 + P.id) * .08, P.z); P.g.rotation.y = P.face; P.arm.rotation.x = P.st === 'wind' ? -2.4 * (1 - P.t / .6) : P.st === 'rest' && P.t > .7 ? .6 : Math.sin(SO.time * 4 + P.id) * .25;
    return true;
  });
  // the Mirror Veil: copies drift as it does
  SO.gvCopies = SO.gvCopies.filter(c => {
    c.t -= dt; const toP = Math.atan2(M.x - c.x, M.z - c.z), d = Math.hypot(M.x - c.x, M.z - c.z);
    c.ra = (c.ra ?? Math.atan2(c.x - M.x, c.z - M.z)) + c.dir * .25 * dt; const rr = d + (7 - d) * Math.min(1, dt * .8);
    [c.x, c.z] = sbClamp(M.x + Math.sin(c.ra) * rr, M.z + Math.cos(c.ra) * rr, SO_ARENA - 1.5); c.face = toP;
    if (c.t > 0 && !SO.over) return true; gvPop(c, true); return false;
  });
  // Whiteout: the fog closes in
  const Wt = SO.gvWhite;
  if (Wt) {
    Wt.t += dt; Wt.r = Math.max(7.5, SO_ARENA - Wt.t * .5);
    if (Math.hypot(M.x, M.z) > Wt.r && !SO.over) { M.slow = Math.max(M.slow || 0, .3); if ((Wt.tk -= dt) <= 0) { Wt.tk = .6; sbChip(.045); if (!SO.gvWhiteSeen) { SO.gvWhiteSeen = 1; soPop('🌫️ The whiteout: stay inside the clear ground', 'bad'); } } } else Wt.tk = Math.min(Wt.tk, .3);
    // phantoms and hands come together
    if ((Wt.sum -= dt) <= 0) { Wt.sum = 12 / sp; if (SO.gvPh.length < 2) gvSummon(1); }
  }
}
function gvPrint(x, z, face) {
  SO.gvStepS = -SO.gvStepS;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.38, .7), new THREE.MeshBasicMaterial({ color: '#e7f5ff', transparent: true, opacity: .65, depthWrite: false, alphaMap: soTex('circle_05') }));
  m.rotation.set(-Math.PI / 2, 0, face); m.position.set(x + Math.cos(face) * .35 * SO.gvStepS, .05, z - Math.sin(face) * .35 * SO.gvStepS); m.renderOrder = 1; SO.S.add(m);
  SO.gvPrints.push({ m, t: 4 });
}
function gvHandUp(x, z, k = 1.4) {
  const g = gvHandMesh(SO.gvHandMat || (SO.gvHandMat = Object.assign(gvMat('#dee2e6', .7, '#adb5bd'), { shared: true })), k); g.position.set(x, -1.4, z); g.rotation.y = Math.random() * 6; SO.S.add(g);
  SO.gvHandL.push({ g, t: 0 });
}
// a cloud left behind as it drifts: inside it, left and right are swapped
function gvCloud(x, z) {
  const life = SO.gvWhite ? 12 : 7;
  sbZone(x, z, 2.3, life, { col: '#e9ecef', op: .14, puffs: 4, tex: 'smoke_03', pcol: '#f1f3f5', pop: .42, py: 1, h: 2.5,
    onIn: () => { const M = SO.me; M.swap = Math.max(M.swap || 0, .8); if (!SO.gvSwapSeen) { SO.gvSwapSeen = 1; soPop('🔀 Lost in the cloud: left and right are swapped', 'bad'); } } });
}
// the Lost Ones: grey phantoms of people who came here and forgot why
function gvSummon(n) {
  const B = SO.B;
  for (let i = 0; i < n; i++) {
    const a = B.face + (i - (n - 1) / 2) * .9, x = B.x + Math.sin(a) * 2.5, z = B.z + Math.cos(a) * 2.5, g = new THREE.Group();
    const mt = SO.gvPhMat || (SO.gvPhMat = Object.assign(gvMat('#ced4da', .6, '#868e96'), { shared: true }));
    const add = (geo, px, py, pz, p = g) => { const me = new THREE.Mesh(geo, mt); me.position.set(px, py, pz); p.add(me); return me; };
    add(new THREE.ConeGeometry(.55, 1.4, 10, 1, true), 0, .7, 0); add(new THREE.CylinderGeometry(.24, .34, .8, 8), 0, 1.5, 0); add(new THREE.SphereGeometry(.26, 10, 8), 0, 2.1, 0);
    const arm = new THREE.Group(); arm.position.set(.36, 1.8, 0); g.add(arm); add(new THREE.CylinderGeometry(.08, .1, .9, 6), 0, -.45, 0, arm);
    add(new THREE.CylinderGeometry(.08, .1, .9, 6), -.36, 1.4, 0);
    const sp = soSprite('smoke_03', '#dee2e6', 2, .3, false); sp.position.y = 1.2; g.add(sp);
    g.position.set(x, 0, z); SO.S.add(g);
    SO.gvPh.push({ id: SO.gvPid++, g, arm, x, z, face: a, hp: 3, st: 'walk', t: .5 + i * .3 });
    soBurst(new THREE.Vector3(x, 1, z), { tex: 'smoke_03', col: '#dee2e6', n: 4, size: 1.6, life: .6, speed: 2, add: false, op: .6 });
  }
  soSnd('v_whisper', B, { gap: 100 });
}
// a Lost One takes a hit; killing one reveals the Veil for 5 s
function gvPhHit(P, n) {
  P.hp -= n; soImpact(.8, new THREE.Vector3(P.x, 1.4, P.z)); soNum(Math.max(1, Math.round(n)), 'miss');
  if (P.hp > 0) return;
  soBurst(new THREE.Vector3(P.x, 1.2, P.z), { tex: 'smoke_03', col: '#f1f3f5', n: 8, size: 1.8, life: .8, speed: 3, add: false, op: .7 }); soSnd('v_pop', P, { gap: 60 });
  sbKill(P.g); if (P.tm) sbKill(P.tm); SO.gvPh = SO.gvPh.filter(o => o !== P);
  SO.gvRev = 5; soPop('👁️ A Lost One is freed: the Veil is revealed for 5 s', 'good');
}
// the Mirror Veil: two fakes; only the real one leaves footprints
function gvMirror() {
  const B = SO.B, M = SO.me, base = Math.atan2(B.x - M.x, B.z - M.z), d = Math.max(6, Math.min(8, soDist(B, M)));
  const spots = [0, 1, 2].map(i => sbClamp(M.x + Math.sin(base + i * 2.1) * d, M.z + Math.cos(base + i * 2.1) * d, SO_ARENA - 1.5)).sort(() => Math.random() - .5);
  soBurst(new THREE.Vector3(B.x, 3, B.z), { tex: 'smoke_03', col: '#dee2e6', n: 8, size: 2.4, life: .8, speed: 3, add: false, op: .7 });
  B.x = spots[0][0]; B.z = spots[0][1];
  for (let i = 1; i < 3; i++) { const S = gvMake(i); SO.S.add(S.root); SO.gvCopies.push({ id: SO.gvPid++, S, x: spots[i][0], z: spots[i][1], face: 0, t: 16, dir: i === 1 ? 1 : -1 }); }
  soSnd('v_laugh', B, { gap: 100 });
  if (!SO.gvMirrorSeen) { SO.gvMirrorSeen = 1; soPop('🪞 Three of it: only the real one leaves footprints', 'bad'); }
}
function gvPop(c, quiet) {
  soBurst(new THREE.Vector3(c.x, 3, c.z), { tex: 'smoke_03', col: '#f1f3f5', n: 8, size: 2.4, life: .8, speed: 3, add: false, op: .7 });
  if (!quiet) { soSnd('v_pop', c, { gap: 60 }); soPop('🪞 Only mist: a false Veil', 'good'); }
  c.S.dispose(); SO.gvCopies = SO.gvCopies.filter(o => o !== c);
}
function gvMove(dt, dist, toP, ph, sp) {
  const B = SO.B, M = SO.me;
  B.face += soAng(toP - B.face) * Math.min(1, dt * 2 * sp);
  const ra = Math.atan2(B.x - M.x, B.z - M.z) + (Math.sin(SO.time * .3) > 0 ? 1 : -1) * .22 * dt * sp, rr = dist + (7 - dist) * Math.min(1, dt * .8);
  B.x = M.x + Math.sin(ra) * rr; B.z = M.z + Math.cos(ra) * rr; soBossFence(); B.state = 'idle';
}
function gvWeights(dist, ph) {
  const w = { hands: 3, ring: dist < 9 ? 1.8 : .8, mist: 1.4, drift: dist < 4.5 ? 2.6 : 1 };
  if (dist < 4.2) w.sleeve = 2.6;
  if (ph >= 1) w.wail = dist > 3 ? 2.2 : 1;
  if (ph >= 1 && !SO.gvPh.length) w.lost = 3;
  if (ph >= 2 && !SO.gvCopies.length) w.mirror = 3;
  if (ph >= 3 && !SO.gvWhite) w.whiteout = 50;
  return w;
}
function gvBegin(a) {
  const B = SO.B, M = SO.me;
  if (a.k === 'mist') a.ang = Math.atan2(M.x - B.x, M.z - B.z);
  if (a.k === 'drift') { const away = Math.atan2(B.x - M.x, B.z - M.z) + (Math.random() - .5) * 1.6; [a.tx, a.tz] = sbClamp(B.x + Math.sin(away) * 8, B.z + Math.cos(away) * 8, SO_ARENA - 2); }
}
function gvTele(a) {
  const B = SO.B, mv = GV_MV[a.k];
  if (a.k === 'sleeve') a.tm = sbTele(a, new THREE.CircleGeometry(mv.r, 24, Math.PI / 2 - mv.arc, mv.arc * 2), '#dee2e6', B.x, B.z, B.face + Math.PI);
  else if (a.k === 'ring') a.tm = sbTele(a, new THREE.RingGeometry(1.4, 2, 40), '#f1f3f5', B.x, B.z);
  else if (a.k === 'wail') a.tm = sbTele(a, new THREE.CircleGeometry(mv.r, 24, Math.PI / 2 - mv.arc, mv.arc * 2), '#ced4da', B.x, B.z, B.face + Math.PI);
}
function gvTeleStep(a, p) { const B = SO.B; if (!a.tm) return; a.tm.material.opacity = .2 + p * .5; a.tm.position.set(B.x, .06, B.z); if (a.k === 'sleeve' || a.k === 'wail') a.tm.rotation.z = B.face + Math.PI; }
function gvStrike(a, ph) {
  const B = SO.B, M = SO.me, mv = GV_MV[a.k], sp = soSpeed();
  if (a.k === 'hands') {
    // waves of hands on marked circles; two waves from 70%
    const waves = ph >= 1 ? 2 : 1, n = ph >= 2 ? 5 : 4;
    for (let w = 0; w < waves; w++) for (let i = 0; i < n; i++) {
      const lead = .4 + w * .6, ang = Math.random() * 6.28, rr = i ? 1.6 + Math.random() * 2.2 : 0;
      sbMark(M.x + M.vx * lead + Math.sin(ang) * rr, M.z + M.vz * lead + Math.cos(ang) * rr, mv.r, (.9 + w * .75 + i * .08) / Math.sqrt(sp), { col: '#dee2e6', mv: { ...mv }, k: 'hands', onFire: m => { gvHandUp(m.x, m.z); soSnd('v_hand', m, { gap: 50 }); soBurst(new THREE.Vector3(m.x, .3, m.z), { tex: 'smoke_03', col: '#dee2e6', n: 3, size: 1, life: .5, speed: 2, add: false, op: .6 }); } });
    }
    if (ph >= 3 && SO.gvPh.length < 3) gvSummon(1);
    sbCast(.7);
  }
  else if (a.k === 'drift') { B.state = 'drift'; B.t = 2; B.drift = { tx: a.tx, tz: a.tz, n: 0, d: 0, lx: B.x, lz: B.z }; soSnd('v_whoosh', B, { gap: 100 }); }
  else if (a.k === 'ring') {
    SO.rings.push({ x: B.x, z: B.z, r: 1.5, v: 5 * Math.sqrt(sp), mv: { ...mv, k: 'ring' }, m: soRing('#f1f3f5'), max: 15 });
    if (ph >= 1) sbL().seq.push({ t: .75 / Math.sqrt(sp), fn: () => { SO.rings.push({ x: SO.B.x, z: SO.B.z, r: 1.5, v: 6 * Math.sqrt(sp), mv: { ...mv, k: 'ring' }, m: soRing('#dee2e6'), max: 15 }); soSnd('v_ring', SO.B, { gap: 100 }); } });
    soSnd('v_ring', B, { gap: 100 }); soBurst(new THREE.Vector3(B.x, .5, B.z), { tex: 'smoke_03', col: '#f1f3f5', n: 8, size: 2, life: .9, speed: 4, add: false, op: .6 });
    if (!SO.gvRingSeen) { SO.gvRingSeen = 1; soPop('🌫️ Veil Ring: jump the ring of mist', 'bad'); }
    sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'mist') {
    const dir = Math.random() < .5 ? 1 : -1, warm = .6 / Math.sqrt(sp), dur = 1.8;
    sbBeam({ from: () => ({ x: SO.B.x, y: 1.4, z: SO.B.z }), ang: a.ang - dir * 1.1, sweep: dir * 2.2 / dur * Math.sqrt(sp), warm, dur, len: 14, wid: .85, col: '#dee2e6', core: '#f8f9fa',
      touch: (b, dt) => { const M2 = SO.me; M2.slow = Math.max(M2.slow || 0, .4); const p = Math.atan2(M2.x - SO.B.x, M2.z - SO.B.z); M2.x -= Math.sin(p) * dt * 2.5; M2.z -= Math.cos(p) * dt * 2.5; if ((b.tk = (b.tk || 0) - dt) <= 0) { b.tk = .35; sbChip(.05); } } });
    soSnd('v_mist', B, { gap: 100 }); B.state = 'cast'; B.guard = false; B.t = warm + dur;
  }
  else if (a.k === 'sleeve') {
    if (sbInCone(M.x, M.z, B.x, B.z, B.face, mv.r + .3, mv.arc) && M.y < 1.6) soHurtBy({ ...mv, k: 'sleeve' });
    sbArcFx(B.x, B.z, B.face, mv.r, mv.arc, 1.2, '#f1f3f5'); soSnd('v_whoosh', B, { gap: 60, rate: 1.3 }); soSnd('g_swish', B, { gap: 60, rate: .6 });
    SO.gs.lash = 1; sbOpen(B.queue.length ? .2 : mv.open);
  }
  else if (a.k === 'wail') {
    // a scream down a long cone: it hurts and throws you back. Then it sags, spent
    if (sbInCone(M.x, M.z, B.x, B.z, B.face, mv.r, mv.arc + .08) && M.y < 3) { if (soHurtBy({ ...mv, k: 'wail' })) { const p = Math.atan2(M.x - B.x, M.z - B.z); M.vx += Math.sin(p) * 9; M.vz += Math.cos(p) * 9; } }
    soSnd('v_roar', B, { gap: 100 }); SO.shake = .6;
    for (let i = 1; i <= 6; i++) { const d = i * 1.7; soBurst(new THREE.Vector3(B.x + Math.sin(B.face) * d, 1.4, B.z + Math.cos(B.face) * d), { tex: 'smoke_03', col: '#f1f3f5', n: 2, size: 1.2 + i * .35, life: .6, speed: 2, add: false, op: .55 }); }
    SO.rings.push({ x: B.x, z: B.z, r: 1, v: 16, mv: { d: 0 }, m: soRing('#f8f9fa'), max: 6, hit: 1 });
    if (!SO.gvWailSeen) { SO.gvWailSeen = 1; soPop('😱 Wail: get out of the cone. After it, it sags: hit it', 'bad'); }
    sbOpen(mv.open);
  }
  else if (a.k === 'lost') { gvSummon(3); soPop('👥 The Lost Ones: kill one to reveal the Veil', 'bad'); sbCast(1); }
  else if (a.k === 'mirror') { gvMirror(); sbOpen(mv.open); }
  else if (a.k === 'whiteout') { SO.gvWhite = { on: 1, t: 0, r: SO_ARENA, tk: .5, sum: 4 }; soSnd('v_roar', B, { gap: 100, vol: .7 }); soPop('🌫️ Whiteout: the fog closes in', 'bad'); sbCast(1.6); }
  else sbOpen(.3);
}
const GV_STATES = {
  // Drift: it floats away, leaving clouds behind it
  drift: (dt) => {
    const B = SO.B, D = B.drift, d = sbWalk(dt, D.tx, D.tz, 5 * Math.sqrt(soSpeed()), 6);
    D.d += Math.hypot(B.x - D.lx, B.z - D.lz); D.lx = B.x; D.lz = B.z;
    if (D.d > 2.2 * (D.n + .5) && D.n < 3) { D.n++; gvCloud(B.x, B.z); }
    if (d < .3 || B.t <= 0) { if (!D.n) gvCloud(B.x, B.z); sbOpen(GV_MV.drift.open); }
  },
};
// your swing: a Lost One or a false copy in reach takes it
function gvSwing(a, A, base) {
  const M = SO.me, B = SO.B; if (M.y > 1.6) return false;
  const inArc = (x, z) => Math.abs(soAng(Math.atan2(x - M.x, z - M.z) - M.face)) < A.arc + .2;
  for (const P of SO.gvPh) if (Math.hypot(P.x - M.x, P.z - M.z) < A.reach + .5 && inArc(P.x, P.z)) { gvPhHit(P, a.k === 'heavy' ? 2 : 1); return true; }
  const real = soDist(M, B) - soD().br + .3;
  for (const c of SO.gvCopies) { const d = Math.hypot(c.x - M.x, c.z - M.z) - soD().br + .3; if (d < A.reach && inArc(c.x, c.z) && d < real) { gvPop(c); soImpact(1, new THREE.Vector3(c.x, 3, c.z)); return true; } }
  void base; return false;
}
function gvPartHit(part) {
  let m = /^c(\d+)$/.exec(part || ''); if (m) { const c = SO.gvCopies.find(o => o.id === +m[1]); if (c) gvPop(c); return true; }
  m = /^p(\d+)$/.exec(part || ''); if (m) { const P = SO.gvPh.find(o => o.id === +m[1]); if (P) gvPhHit(P, 1.5); return true; }
  return false;
}
function gvHitb() {
  const S = SO.gs, list = [['body', 1.6, S.parts.body], ['head', .8, S.parts.head]];
  for (const c of SO.gvCopies || []) list.push(['c' + c.id, 1.7, c.S.parts.body]);
  for (const P of SO.gvPh || []) list.push(['p' + P.id, .8, P.g.children[1]]);
  return list;
}
function gvBody(S, t, k, lash) {
  S.body.position.y = .6 + Math.sin(t * 1.1) * .2; S.body.rotation.z = Math.sin(t * .7) * .04;
  S.arms.forEach(A => { A.a.rotation.x = -.25 + Math.sin(t * 1.3 + A.s) * .12 - (lash || 0) * 1.6; A.a.rotation.z = A.s * (.12 + Math.sin(t * .9) * .05) + (lash ? A.s * lash * .6 : 0); });
  S.puffs.forEach(p => { p.a += .01; p.sp.position.y = p.y + Math.sin(t * .6 + p.ph) * .4; p.sp.material.opacity = (.18 + Math.sin(t * .8 + p.ph) * .08) * k; p.sp.material.rotation += .004; });
  S.mats.forEach(m => { if (m.userData.op == null) m.userData.op = m.opacity; m.opacity = m.userData.op * k; });
}
function gvAnim(dt, t) {
  const S = SO.gs, B = SO.B, M = SO.me, ph = SO.cine ? 0 : soPhase(), sleep = B.state === 'sleep';
  S.lash = Math.max(0, (S.lash || 0) - dt * 2.5);
  const wind = (B.state === 'wind' || B.state === 'hold') && B.atk;
  const raise = wind && (B.atk.k === 'hands' || B.atk.k === 'ring' || B.atk.k === 'lost' || B.atk.k === 'mirror' || B.atk.k === 'whiteout' || B.atk.k === 'wail') ? 1 - B.t / B.atk.w : B.state === 'cast' ? 1 : 0;
  const k = sleep && SO.cine && SO.cine.t < GV_CINE.eyes ? .35 : SO.gvRev > 0 || SO.gvClear > 0 || gvSees() ? 1 : .8;
  gvBody(S, t, k, S.lash ? Math.sin(S.lash * Math.PI) : wind && B.atk.k === 'sleeve' ? -.4 * (1 - B.t / B.atk.w) : 0);
  if (raise) S.arms.forEach(A => { A.a.rotation.x = -.25 - raise * 2.2; });
  // 2.107: open, it sags: the mist slumps low and its sleeves hang
  const sag = SO.openK || 0; if (sag > .01) { S.body.position.y -= sag * .7; S.body.rotation.x = sag * .28; S.arms.forEach(A => { A.a.rotation.x = -.25 + sag * .9; }); }
  S.eyeM.opacity = sleep && SO.cine && SO.cine.t < GV_CINE.eyes ? 0 : .9; S.eyeGl.forEach(e => { e.material.opacity = (sleep && SO.cine && SO.cine.t < GV_CINE.eyes ? 0 : .4 + ph * .1) * (SO.gvRev > 0 ? 2 : 1); });
  if (B.state === 'drift') S.root.rotation.y = B.face;
  for (const c of SO.gvCopies) { c.S.root.position.set(c.x, 0, c.z); c.S.root.rotation.y = c.face; gvBody(c.S, t + c.id, k, 0); c.S.eyeM.opacity = S.eyeM.opacity; c.S.eyeGl.forEach((e, i) => e.material.opacity = S.eyeGl[i].material.opacity); }
  for (const A of SO.gvArches || []) A.mt.opacity = Math.max(0, Math.min(1, .5 + Math.sin(t * .25 + A.ph) * .9));
  // the whiteout wall
  const Wt = SO.gvWhite, r = Wt ? Wt.r : SO_ARENA + 6;
  SO.gvWallM.scale.setScalar(r); SO.gvWallM.material.opacity = Wt ? Math.min(.6, Wt.t * .3) : 0;
  SO.gvWallP.forEach(p => { p.sp.position.set(Math.sin(p.a) * (r + 1), 1.6 + Math.sin(t * .7 + p.ph) * .5, Math.cos(p.a) * (r + 1)); p.sp.material.opacity = Wt ? Math.min(.55, Wt.t * .25) : 0; p.sp.material.rotation += dt * .1; });
  sbMoteStep(t, dt); sbFxStep(dt);
  void M;
}

// ---------- its intro: the moor in thick fog; ruined arches loom and fade; grey lanterns kindle; a cloud gathers
// into the shape of a veiled woman; two dim lights open where a face should be; it raises its sleeves and wails ----------
const GV_CINE = { eyes: 3.2, stand: 4.2, roar: 5.8, title: 6.4, bar: 8.3, back: 8.8, end: 9.8 };
function gvCine(C, at) {
  const B = SO.B;
  (SO.torches || []).forEach((tc, i) => { if (at(.4 + i * .4)) soTorchLight(tc); });
  if (at(.3) || at(2)) soSnd('v_whisper', B, { vol: .7 });
  if (at(GV_CINE.eyes)) { soSnd('g_wake', B, { rate: 1.3, vol: .6 }); soTorchFlare(.5); }
  if (at(GV_CINE.stand)) { B.state = 'wake'; soSnd('v_whoosh', B); for (let i = 0; i < 6; i++) soBurst(new THREE.Vector3(B.x + (Math.random() - .5) * 3, 2 + Math.random() * 3, B.z), { tex: 'smoke_03', col: '#f1f3f5', n: 1, size: 3, life: 1.2, speed: 1, add: false, op: .5 }); }
  if (at(GV_CINE.roar)) { B.state = 'roar'; SO.shake = .9; soSnd('v_roar', B); soTorchFlare(1.6); SO.rings.push({ x: B.x, z: B.z, r: 1, v: 12, mv: { d: 0 }, m: soRing('#f1f3f5'), cine: 1 }); }
  if (at(GV_CINE.title)) { soSnd('g_title', null); SO.shake = Math.max(SO.shake, .3); }
  if (at(GV_CINE.roar + 1.6)) B.state = 'wake';
}
function gvEnd() {
  sbEnd(); (SO.gvPh || []).forEach(P => { sbKill(P.g); if (P.tm) sbKill(P.tm); }); SO.gvPh = []; (SO.gvCopies || []).slice().forEach(c => gvPop(c, true)); SO.gvCopies = [];
  (SO.gvHandL || []).forEach(h => sbKill(h.g)); SO.gvHandL = []; SO.gvWhite = null;
}

SO_DEFS[GV_KEY] = {
  key: GV_KEY, bright: 1, name: 'Grey Veil', title: 'The Grey Veil', lore: 'A mist that steals your purpose, until you forget why you came', felled: 'THE GREY VEIL FELLED',
  ph: GV_PH, br: 1.5, numY: 6, hitb: gvHitb, snd: { die: 'v_roar' },
  tips: 'It barely fights you itself: its hands, clouds and phantoms do. Foggy: 45% of your hits miss, unless you landed a Focus skill in the last 8 s or just perfect-dodged (Monks and Rangers always see through it). Step off the pale circles before the hands come up, jump the ring of mist, and keep out of the clouds that swap left and right. Later, kill a Lost One to reveal it, and follow the footprints to find the real Veil. Esc shows the controls.',
  armTxt: '🌫️ Only mist: hits barely touch it. Strike while it casts, or after it drifts',
  scene: gvScene, start: gvStart, step: sbStep, anim: gvAnim, cine: gvCine, cineT: GV_CINE, cineCam: sbCineCam, end: gvEnd,
  hpK: 1.25, fly: 1, shellN: 'Its veil of mist', shellCol: '#f1f3f5',
  cineEnd: () => { gvMireOn(); soPop(gvSees() ? '👁️ You see through its fog: your hits won\'t miss' : '🧘 Land a Focus skill or a perfect dodge to see through the fog', 'good'); },
  miss: gvMiss,
  open: () => { const B = SO.B; return SO.gvRev > 0 || B.state === 'down' || B.stag > 0 || B.state === 'tired' || B.state === 'cast' || (B.state === 'recover' && !B.guard); },
  swing: gvSwing, partHit: gvPartHit,
  tag: open => { const B = SO.B; return (SO.gvRev > 0 ? ' · revealed: hit it now' : B.state === 'cast' ? ' · casting: hit it now' : B.state === 'drift' ? ' · drifting' : open ? ' · exposed' : ' · mist') + (SO.gvCopies?.length ? ' · follow the footprints' : ''); },
  chips: () => [gvSees() ? '👁️ You see through the fog' : SO.gvClear > 0 ? `🧘 Clear sight ${Math.ceil(SO.gvClear)} s` : '🌫️ Foggy: 45% miss', SO.gvRev > 0 && `👁️ Revealed ${Math.ceil(SO.gvRev)} s`],
  x: {
    MV: GV_MV, weights: gvWeights, fol: { hands: ['ring', 'drift', 'hands'], ring: ['hands', 'mist'], mist: ['hands'], sleeve: ['sleeve', 'drift', 'hands'], drift: ['hands', 'ring'], wail: ['hands'] }, feints: {},
    begin: gvBegin, tele: gvTele, teleStep: gvTeleStep, strike: gvStrike, move: gvMove, always: gvAlways, states: GV_STATES, busy: ['drift'],
    turn: { sleeve: 2.4, hands: 2, ring: 0, wail: 1.6 }, ringCol: '#f1f3f5', tiredSnd: 'v_whisper',
    roar: () => { soSnd('v_roar', SO.B); },
    phTxt: ['', '👥 The Lost Ones come: kill one to reveal it', '🪞 Mirror Veil: follow the footprints to the real one', '🌫️ Whiteout: the fog closes in from the edge'],
    windSnd: k => ({ wail: ['v_whisper', { vol: .8 }], hands: ['v_whisper', { vol: .5 }], ring: ['v_mist', { vol: .5, rate: 1.2 }], mist: ['v_mist', { vol: .5 }], sleeve: ['v_whoosh', { vol: .5, rate: .8 }], lost: ['v_whisper', { vol: .7, rate: .8 }], mirror: ['v_laugh', { vol: .6 }], whiteout: ['v_roar', { vol: .4, rate: 1.3 }] })[k],
    cam: { h: 5, r0: 15, r1: 8.5, a0: .8, sw: 1, y0: 1.6, rf: 6, rb: 10, yb: 1.3 },
  },
  island: gvIsland,
  testPrep: () => { gvEnd(); SO.gvRev = 0; SO.gvClear = 0; },
  testSeen: s => { if (SO.gs?.lash > 0) s.add('sleeve'); },
  test: () => {
    const r = {}, B = SO.B, M = SO.me, P = SO.P, cls = P.cls; SO.time = 50; Object.assign(B, { state: 'idle', guard: false, t: 1, stag: 0 }); SO.gvClear = 0; SO.gvRev = 0;
    P.cls = 'guardian'; let miss = 0; for (let i = 0; i < 400; i++) if (gvMiss({})) miss++; r.foggyMissesNearHalf = miss > 120 && miss < 240;
    r.focusClears = gvMiss({ sk: { st: 'foc' } }) === false && SO.gvClear === 8; miss = 0; for (let i = 0; i < 50; i++) if (gvMiss({})) miss++; r.clearSightNeverMisses = miss === 0; SO.gvClear = 0;
    SO.stats.perfect++; gvAlways(1 / 60, 0, 1); r.perfectDodgeClears = SO.gvClear > 0; SO.gvClear = 0;
    P.cls = 'monk'; miss = 0; for (let i = 0; i < 100; i++) if (gvMiss({})) miss++; r.monksSeeThrough = miss === 0; P.cls = 'ranger'; miss = 0; for (let i = 0; i < 100; i++) if (gvMiss({})) miss++; r.rangersSeeThrough = miss === 0; P.cls = cls;
    gvSummon(3); r.lostOnesCome = SO.gvPh.length === 3; gvPhHit(SO.gvPh[0], 9); r.killingOneReveals = SO.gvRev === 5 && soOpenNow() && SO.gvPh.length === 2; SO.gvRev = 0;
    gvEnd(); gvMirror(); r.mirrorMakesTwoFakes = SO.gvCopies.length === 2;
    SO.gvPrints.forEach(p => sbKill(p.m)); SO.gvPrints = []; B.state = 'idle'; for (let i = 0; i < 30; i++) { B.x += .1; gvAlways(1 / 60, 2, 1); } r.onlyTheRealOneLeavesFootprints = SO.gvPrints.length > 0 && SO.gvPrints.every(p => Math.hypot(p.m.position.x - B.x, p.m.position.z - B.z) < 3.5);
    const id = SO.gvCopies[0].id; r.hittingAFakePopsIt = gvPartHit('c' + id) && SO.gvCopies.length === 1; gvEnd();
    M.swap = 0; gvCloud(M.x, M.z); sbHaz(.3); sbHaz(.3); r.cloudsSwap = M.swap > 0; M.swap = 0; sbEnd();
    r.ringIsJumpable = !!GV_MV.ring.low;
    SO.gvWhite = { on: 1, t: 0, r: SO_ARENA, tk: 0, sum: 99 }; for (let i = 0; i < 60; i++) gvAlways(.2, 3, 1); r.whiteoutCloses = SO.gvWhite.r <= 7.6;
    M.x = 11; M.z = 0; M.iTo = -1; M.act = null; P.shield = 0; P.hp = P.max; let hp = P.hp; SO.gvWhite.tk = 0; gvAlways(1 / 60, 3, 1); r.whiteoutHurtsOutside = P.hp < hp; M.x = 2; hp = P.hp; SO.gvWhite.tk = 0; gvAlways(1 / 60, 3, 1); r.insideIsSafe = P.hp === hp;
    soD().testPrep(); sbEnd(); SO.dealt = 0; SO.lastPh = 0; B.state = 'idle'; P.hp = P.max; return r;
  },
};

// ---------- the boss island in its week: the Veil hanging in mist between two ruined arches ----------
function gvIsland(W, g, top, rnd, dead) {
  const M = (geo, col, x, y, z, p = W, gl) => is3mesh(geo, col, x, y, z, p, gl);
  for (const s of [-1, 1]) { M(new THREE.BoxGeometry(.4, 2.6, .4), '#868e96', s * 2.6, top + 1.3, -1); }
  M(new THREE.BoxGeometry(5.6, .4, .4), '#868e96', 0, top + 2.7, -1);
  for (let i = 0; i < 4; i++) { const sp = soSprite('smoke_03', '#dee2e6', 2.5, .35, false); sp.position.set((rnd() - .5) * 4, top + .6 + rnd(), (rnd() - .5) * 4); W.add(sp); }
  const S = gvMake('isl'); S.root.scale.setScalar(.42); S.root.position.set(0, top, -.2); W.add(S.root);
  gvBody(S, 0, dead ? .35 : 1, 0); if (dead) { S.eyeM.opacity = 0; S.eyeGl.forEach(e => e.material.opacity = 0); S.body.rotation.x = .3; }
  if (typeof biIdle === 'function') biIdle(null, { gs: null, fires: [] });
  return true;
}
