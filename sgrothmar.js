'use strict';
/* Grothmar, the Rooted Troll (2.106: the fourth Souls boss, was the Couch Troll). A hulking troll of bark and
   moss with roots growing out of its legs into the ground, a whole tree trunk for a club and little glowing
   mushrooms all over its back, in the Overgrown Hollow: a dark forest clearing with huge roots coiling over
   the ground. Ground control and thrown rocks: slow and heavy, but you fight the floor as much as the troll.
   It rewards never standing still (see boss-souls/plan.md).
   - Root Grasp (roots burst under you and hold you), Boulder Hurl (rocks thrown in an arc at where you'll be),
     Trunk Smash (its one big swing: the club sticks in the ground and a crack runs on down the line), and
     Root Burst (roots erupt in a ring round it when you crowd it).
   - Keep moving: every hit within 2 s of your last does 12% more (up to +60%); stand still for 2 s and it
     resets, and the roots come for you.
   - 70% Spore Rain: spore clouds drift over the clearing and make you drowsy; it throws mushroom bombs that
     burst into more clouds.
   - 40% Uprooted: it tears free and charges down lanes, knocking trees down as new obstacles (jump the logs);
     roots follow your path.
   - 15% The Forest Wakes: it plants itself in the middle and becomes a turret, hurling boulders in volleys of
     three, while roots cover half the clearing and the half keeps turning. Its back (the mushrooms) is the
     weak point, and planted, it turns slowly. */

const GR_KEY = 'Couch Troll', GR_SCALE = 3.6;
const GR_MV = {
  smash: { n: 'Trunk Smash', w: .78, d: .55, wid: 2.8, len: 7.6, open: 1.3, cd: 1.3, delay: [.3, .45, .55, .65], feint: [.08, .12, .16, .2], wait: .15 },
  grasp: { n: 'Root Grasp', w: .55, d: .18, r: 1.5, open: .6, cd: 2.4 },
  hurl: { n: 'Boulder Hurl', w: .72, d: .4, r: 2.1, open: .8, cd: 2.4, delay: [.2, .3, .4, .5] },
  burst: { n: 'Root Burst', w: .6, d: .3, r: 4.9, open: .7, cd: 3 },
  spores: { n: 'Spore Rain', w: .6, d: .2, r: 1.8, open: .6, ph: 1, cd: 6 },
  charge: { n: 'Uprooted', w: .9, d: .55, wid: 3, open: 1.2, ph: 2, cd: 6.5 },
  forest: { n: 'The Forest Wakes', w: 1, d: 0, open: 0, ph: 3, cd: 999 },
};
const GR_PH = [{ at: 1, n: 'A Hundred Years', sp: 1.0 }, { at: .7, n: 'Spore Rain', sp: 1.1 }, { at: .4, n: 'Uprooted', sp: 1.22 }, { at: .15, n: 'The Forest Wakes', sp: 1.32 }];
const GR_ANIM = {
  smash: { c: 'Sword_Attack', hit: .44, after: 1 }, grasp: { c: 'Spell_Simple_Shoot', hit: .42, after: 1 }, hurl: { c: 'OverhandThrow', hit: .5, after: 1.2 },
  burst: { c: 'NinjaJump_Land', hit: .3, after: 1.3 }, spores: { c: 'OverhandThrow', hit: .5, after: 1.2 }, charge: { c: 'Punch_Jab', hit: .3, after: 1 }, forest: { c: 'Spell_Simple_Enter', hit: .5, after: .6 },
};
const GR_HITB = [['pelvis', 1.4], ['spine_02', 1.55], ['spine_03', 1.7], ['Head', .85], ['upperarm_l', .7], ['upperarm_r', .7], ['lowerarm_l', .75], ['lowerarm_r', .75], ['hand_l', .8], ['hand_r', .8], ['thigh_l', .85], ['thigh_r', .85], ['calf_l', .8], ['calf_r', .8]];
const GR_EYE = ['#ffb347', '#ffa94d', '#ff922b', '#ff6b3d'];
// the trees that stand inside the clearing (a charge knocks them down)
const GR_TREES = [[-7.5, -4], [7.2, -5.5], [-6.5, 6.5], [8, 5], [0, -10.2], [-10.6, 1]];

// ---------- the body ----------
function grMake() {
  return sbRig(GR_SCALE, 'grothmar', C => {
    const { wpos, off, mat, seg, fix, at, K, rnd, bone } = C;
    const bark = [mat('#4a3a2a', { flatShading: true }), mat('#3d2f22', { flatShading: true }), mat('#54412d', { flatShading: true })], moss = mat('#4f6b34', { roughness: 1, flatShading: true }), moss2 = mat('#3e5a2a', { roughness: 1, flatShading: true });
    const wood = mat('#6b5238', { flatShading: true }), root = mat('#3a2c1f', { flatShading: true }), tusk = mat('#d8ccb0', { roughness: .6 });
    const eyeM = mat(GR_EYE[0], { emissive: GR_EYE[0], emissiveIntensity: 2 }), shroom = mat('#8ce99a', { emissive: '#69db7c', emissiveIntensity: 1.2, roughness: .5 }), cap = mat('#c94f3a', { roughness: .7 });
    const rock = (bn, a, b, r, sx, sz, m, o = {}) => { const len = a.distanceTo(b), me = new THREE.Mesh(is3rock(new THREE.DodecahedronGeometry(1, 0), rnd, .3), m); me.quaternion.setFromUnitVectors(C.up, b.clone().sub(a).normalize()); me.position.copy(a).lerp(b, o.at ?? .5); me.scale.set(r * sx * K, Math.max(len * .62, r * K * .9), r * sz * K).multiplyScalar(o.k || 1); me.rotateY(rnd() * 6); return fix(bn, me); };
    const SEGS = [['pelvis', 'spine_01', .3, 1.7, 1.4], ['spine_01', 'spine_02', .33, 1.85, 1.5], ['spine_02', 'spine_03', .36, 1.9, 1.55], ['spine_03', 'neck_01', .38, 2, 1.5], ['neck_01', 'Head', .15, 1.3, 1.2],
      ['clavicle_l', 'upperarm_l', .2, 1.2, 1.2], ['clavicle_r', 'upperarm_r', .2, 1.2, 1.2], ['upperarm_l', 'lowerarm_l', .2, 1.1, 1.1], ['upperarm_r', 'lowerarm_r', .2, 1.1, 1.1],
      ['lowerarm_l', 'hand_l', .22, 1.15, 1.1], ['lowerarm_r', 'hand_r', .22, 1.15, 1.1], ['pelvis', 'thigh_l', .22, 1.2, 1.1], ['pelvis', 'thigh_r', .22, 1.2, 1.1],
      ['thigh_l', 'calf_l', .23, 1.2, 1.15], ['thigh_r', 'calf_r', .23, 1.2, 1.15], ['calf_l', 'foot_l', .21, 1.2, 1.1], ['calf_r', 'foot_r', .21, 1.2, 1.1], ['foot_l', 'ball_l', .15, 1.5, 1.1], ['foot_r', 'ball_r', .15, 1.5, 1.1]];
    for (const [a, b, r, sx, sz] of SEGS) { const A = wpos(a), Bp = wpos(b); rock(a, A, Bp, r, sx, sz, bark[Math.floor(rnd() * 3)]); if (r >= .2) rock(a, A, Bp, r * .75, sx * .9, sz * .9, bark[Math.floor(rnd() * 3)], { at: .3 + rnd() * .4, k: .85 }); }
    // a great hunched back of moss, and a pot belly
    const s2 = wpos('spine_02'), s3 = wpos('spine_03'), pel = wpos('pelvis');
    const hump = new THREE.Mesh(is3rock(new THREE.IcosahedronGeometry(.42 * K, 1), rnd, .18), moss); hump.position.copy(s3).add(off(0, .02, -.18)); hump.scale.set(1.25, .85, 1); fix('spine_03', hump);
    const belly = new THREE.Mesh(is3rock(new THREE.IcosahedronGeometry(.36 * K, 1), rnd, .1), bark[2]); belly.position.copy(s2).lerp(pel, .5).add(off(0, -.05, .16)); belly.scale.set(1.15, 1, .95); fix('spine_01', belly);
    for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, p = new THREE.Mesh(new THREE.DodecahedronGeometry((.06 + rnd() * .06) * K, 0), rnd() < .5 ? moss : moss2); p.position.copy(rnd() < .5 ? s3 : wpos(rnd() < .5 ? 'upperarm_l' : 'upperarm_r')).add(off(Math.cos(a) * .2, .1 + rnd() * .1, Math.sin(a) * .2)); fix('spine_03', p); }
    // glowing mushrooms all over its back: the weak point
    const crystal = new THREE.Group(); crystal.position.copy(s3).add(off(0, .05, -.36)); bone('spine_03').attach(crystal);
    const shrooms = [];
    for (let i = 0; i < 14; i++) { const g = new THREE.Group(), h = (.04 + rnd() * .06) * K; g.add(new THREE.Mesh(new THREE.CylinderGeometry(.012 * K, .016 * K, h, 5), tusk)); const c = new THREE.Mesh(new THREE.SphereGeometry((.035 + rnd() * .03) * K, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), i % 3 ? shroom : cap); c.position.y = h / 2; g.add(c); g.position.set((rnd() - .5) * .5 * K, (rnd() - .4) * .35 * K, (-.02 - rnd() * .05) * K); g.rotation.set(-1.1 + (rnd() - .5) * .6, 0, (rnd() - .5) * .8); crystal.add(g); shrooms.push(c); }
    const glow = new THREE.PointLight('#8ce99a', 1, 2.2 * K, 2); glow.position.z = -.2 * K; crystal.add(glow);
    // the head: lumpy, a long drooping nose, tusks, small amber eyes under a heavy brow, twigs for hair
    const hd = wpos('Head');
    const skull = new THREE.Mesh(is3rock(new THREE.IcosahedronGeometry(.17 * K, 1), rnd, .12), bark[0]); skull.position.copy(hd).add(off(0, .1, .03)); skull.scale.set(1.15, 1, 1.05); fix('Head', skull);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(.3 * K, .07 * K, .1 * K), bark[1]); brow.position.copy(hd).add(off(0, .16, .15)); brow.rotation.x = .3; fix('Head', brow);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.055 * K, .22 * K, 6), wood); nose.position.copy(hd).add(off(0, .06, .26)); nose.rotation.x = 1.9; fix('Head', nose);
    const jaw = new THREE.Mesh(is3rock(new THREE.BoxGeometry(.26 * K, .1 * K, .2 * K, 2, 1, 2), rnd, .12), bark[2]); jaw.position.copy(hd).add(off(0, -.04, .1)); fix('Head', jaw);
    const eyes = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(.028 * K, 8, 6), eyeM); e.position.copy(hd).add(off(s * .075, .12, .19)); fix('Head', e); eyes.push(e);
      const t = new THREE.Mesh(new THREE.ConeGeometry(.025 * K, .13 * K, 5), tusk); t.position.copy(hd).add(off(s * .09, .0, .2)); t.rotation.set(-.3, 0, -s * .25); fix('Head', t);
      for (let i = 0; i < 3; i++) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(.008 * K, .016 * K, (.15 + rnd() * .12) * K, 4), root); tw.position.copy(hd).add(off(s * (.05 + i * .05), .26, -.03 - i * .03)); tw.rotation.set(-.4, 0, -s * (.3 + i * .25)); fix('Head', tw); }
    }
    // roots growing out of its legs into the ground
    for (const s of ['l', 'r']) { const f = wpos('foot_' + s), c = wpos('calf_' + s); for (let i = 0; i < 4; i++) { const a = rnd() * 6.28, end = f.clone().add(off(Math.cos(a) * .3, -.08, Math.sin(a) * .3)); seg('calf_' + s, c.clone().lerp(f, .5 + rnd() * .3), end, .03, .012, root, { sides: 5 }); } }
    // the club: a whole young tree, roots and all at the heavy end, held like a sword
    const hq = new THREE.Quaternion(); bone('hand_r').getWorldQuaternion(hq);
    const club = new THREE.Group(), L = 1.5 * K; club.add(new THREE.Mesh(is3rock(new THREE.CylinderGeometry(.13 * K, .07 * K, L, 8, 4), rnd, .05), wood)); club.children[0].position.y = L / 2 - .1 * K;
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.015 * K, .03 * K, (.2 + rnd() * .2) * K, 4), wood); b.position.set(0, (.4 + rnd() * .5) * L, 0); b.rotation.set((rnd() - .5) * 2, 0, (rnd() - .5) * 2.5); b.translateY(.1 * K); club.add(b); }
    for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.ConeGeometry(.03 * K, .3 * K, 4), root); const a = i / 7 * 6.28; r.position.set(Math.cos(a) * .1 * K, L - .05 * K, Math.sin(a) * .1 * K); r.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); club.add(r); }
    for (let i = 0; i < 5; i++) { const m2 = new THREE.Mesh(new THREE.DodecahedronGeometry(.05 * K, 0), moss); m2.position.set((rnd() - .5) * .15 * K, (.3 + rnd() * .6) * L, (rnd() - .5) * .15 * K); club.add(m2); }
    club.position.copy(wpos('hand_r').lerp(wpos('middle_02_r'), .5)); club.quaternion.setFromUnitVectors(C.up, new THREE.Vector3(0, 1, 0).applyQuaternion(hq)); fix('hand_r', club);
    // a boulder it can hold (shown while it winds up a throw)
    const held = new THREE.Mesh(is3rock(new THREE.DodecahedronGeometry(.16 * K, 0), rnd, .25), mat('#6b6458', { flatShading: true })); held.position.copy(wpos('hand_l')).add(off(0, .05, .1)); fix('hand_l', held); held.visible = false;
    return { crystal, shrooms, shroomM: shroom, glow, eyes, eyeM, held, cm: shroom };
  });
}

// ---------- the arena: the Overgrown Hollow ----------
function grScene(S, low) {
  sbLights(S, low, { bg: '#050806', fog: '#0c140d', dens: .022, sky: '#8fb08a', ground: '#1a140c', hemi: .8, key: '#c8dcff', keyI: 1.05, keyAt: [-6, 30, 8] });
  const W = new THREE.Group(); S.add(W); const rnd = seeded('overgrown-hollow'), m = (geo, col, x, y, z, glow) => is3mesh(geo, col, x, y, z, W, glow);
  const fl = m(new THREE.CylinderGeometry(19, 19.5, .6, 48), '#2a2a1c', 0, -.3, 0); fl.receiveShadow = true;
  for (let i = 0; i < 14; i++) { const c = m(new THREE.CircleGeometry(1.2 + rnd() * 2.6, 9), rnd() < .5 ? '#33402a' : '#3a3424', (rnd() - .5) * 26, .012 + i * .0005, (rnd() - .5) * 26); c.rotation.x = -Math.PI / 2; c.castShadow = false; c.receiveShadow = true; }
  for (let i = 0; i < 10; i++) sbDecal(W, (rnd() - .5) * 22, (rnd() - .5) * 22, 2 + rnd() * 3, '#14100a', .45);
  // the forest wall: huge old trunks rising into the dark, their roots spilling into the clearing
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * Math.PI * 2 + rnd() * .1, r = 16.5 + rnd() * 3, x = Math.cos(a) * r, z = Math.sin(a) * r, tr = 1 + rnd() * 1.1;
    const t = m(is3rock(new THREE.CylinderGeometry(tr * .8, tr * 1.25, 30, 9, 5), rnd, .06), rnd() < .5 ? '#2e241a' : '#261e16', x, 14, z); t.castShadow = true;
    const cn = m(new THREE.ConeGeometry(4 + rnd() * 2, 9, 7), '#17231a', x, 26 + rnd() * 3, z); cn.castShadow = false;
    for (let j = 0; j < 3; j++) { const ra = a + Math.PI + (j - 1) * .5 + (rnd() - .5) * .3, rt = m(new THREE.TorusGeometry(1.6 + rnd(), .22 + rnd() * .1, 5, 10, Math.PI), '#2e241a', x + Math.cos(ra) * 1.3, -.2, z + Math.sin(ra) * 1.3); rt.rotation.set(0, -ra, 0); rt.castShadow = true; }
  }
  // great roots coiling over the floor of the clearing
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = 6 + rnd() * 7, rt = m(new THREE.TorusGeometry(1.8 + rnd() * 2, .18 + rnd() * .12, 5, 14, Math.PI * (.6 + rnd() * .5)), '#33281c', Math.cos(a) * r, -.25, Math.sin(a) * r); rt.rotation.set(0, rnd() * 6, 0); rt.castShadow = true; }
  // ferns, glowing mushrooms, fallen leaves, stones
  for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = 11 + rnd() * 4.5, f = m(new THREE.ConeGeometry(.25 + rnd() * .3, .5 + rnd() * .5, 4), rnd() < .5 ? '#2f4a26' : '#3d5a2c', Math.cos(a) * r, .25, Math.sin(a) * r); f.rotation.set((rnd() - .5) * .8, rnd() * 6, (rnd() - .5) * .8); }
  for (let i = 0; i < 18; i++) { const a = rnd() * 6.28, r = 12 + rnd() * 4, x = Math.cos(a) * r, z = Math.sin(a) * r; for (let j = 0; j < 3; j++) { const h = .15 + rnd() * .25, sx = x + (rnd() - .5) * .8, sz = z + (rnd() - .5) * .8; m(new THREE.CylinderGeometry(.03, .04, h, 4), '#d8ccb0', sx, h / 2, sz); const c = m(new THREE.SphereGeometry(.08 + rnd() * .08, 8, 4, 0, 6.3, 0, Math.PI / 2), '#8ce99a', sx, h, sz, true); c.castShadow = false; } if (i % 3 === 0) { const g = soSprite('light_01', '#69db7c', 1.6, .25); g.position.set(x, .4, z); S.add(g); } }
  for (let i = 0; i < 14; i++) { const k = .3 + rnd() * .7, a = rnd() * 6.28, r = 3 + rnd() * 11, s = m(is3rock(new THREE.DodecahedronGeometry(k, 0), rnd, .3), '#55574a', Math.cos(a) * r, k * .35, Math.sin(a) * r); s.rotation.y = rnd() * 6; }
  // moonlight falling through a gap in the canopy
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 6.5, 32, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#b8d0ff', transparent: true, opacity: .05, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.set(-2, 15, 2); beam.rotation.z = .12; S.add(beam);
  // the trees inside the clearing
  SO.grTrees = GR_TREES.map(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); W.add(g);
    is3mesh(is3rock(new THREE.CylinderGeometry(.45, .7, 8, 8, 3), rnd, .06), '#3a2c1f', 0, 4, 0, g);
    for (let j = 0; j < 3; j++) is3mesh(new THREE.ConeGeometry(2.4 - j * .5, 3, 7), j % 2 ? '#22331f' : '#1c2b1a', 0, 7 + j * 1.7, 0, g);
    for (let j = 0; j < 5; j++) { const a = j / 5 * 6.28, rt = is3mesh(new THREE.ConeGeometry(.18, 1.6, 4), '#3a2c1f', Math.cos(a) * .7, .2, Math.sin(a) * .7, g); rt.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); }
    return { i, x, z, g, up: 1, fall: 0, ang: 0 };
  });
  // 2.107: two great fallen logs to fight from (jump up), and thorn brambles that cut and slow you
  for (const [x, z, rot] of [[-8.6, -1.5, .5], [7.8, 3.4, -.9]]) { sbLedge(W, { x, z, w: 1.5, d: 5.2, rot, h: .95 }, '#3a2c1f', '#4a3826', rnd); for (let j = 0; j < 3; j++) { const ms = m(new THREE.SphereGeometry(.2, 8, 5, 0, 6.28, 0, 1.6), '#8ce99a', x + Math.sin(rot) * (j - 1) * 1.6 + .5, 1.02, z + Math.cos(rot) * (j - 1) * 1.6, true); void ms; } }
  SO.grBrambles = [[3.5, 6.5], [-4, 7.8], [.5, -9.5]];
  for (const [x, z] of SO.grBrambles) for (let j = 0; j < 14; j++) { const a = rnd() * 6.28, r = rnd() * 1.6, t = m(new THREE.ConeGeometry(.06, .5 + rnd() * .4, 3), '#4a3a22', x + Math.cos(a) * r, .25, z + Math.sin(a) * r); t.rotation.set((rnd() - .5) * 1.4, 0, (rnd() - .5) * 1.4); t.castShadow = false; }
  // foxfire: pale green flames in old stone bowls round the clearing (lit one by one in the intro)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, r = 13.6, x = Math.cos(a) * r, z = Math.sin(a) * r; m(new THREE.CylinderGeometry(.4, .25, .7, 8), '#4a4a3e', x, .35, z); sbFire(W, x, .8, z, { k: .6, col: '#8ce99a', core: '#e6ffe8', lcol: '#69db7c' }); }
  sbMist(low ? 6 : 12, '#2a3a28', { size: 9, op: .1, r: 13, y: .2 });
  sbMotes(low ? 14 : 44, '#d8f5a2', { size: .08, y0: .5, y1: 5, drift: .1 });
  SO.gs = grMake(); if (SO.gs) { SO.gol = SO.gs; S.add(SO.gs.root); } else { SO.gol = soGolem(); S.add(SO.gol.root); }
}

// ---------- the fight ----------
function grBramblesOn() {
  for (const [x, z] of SO.grBrambles || []) sbPool(x, z, 1.7, { col: '#2a2010', op: .4, puffs: 0, chip: .015,
    onIn: () => { SO.me.slow = Math.max(SO.me.slow || 0, .3); if (!SO.grBrSeen) { SO.grBrSeen = 1; soPop('🌿 Brambles: they cut and slow you. The fallen logs are high ground', 'bad'); } } });
}
function grStart() {
  Object.assign(SO.B, { x: 0, z: -5, face: 0, state: 'sleep', planted: 0, still: 0 });
  SO.grKeep = { stack: 0, last: -9 }; SO.grSpikes = []; SO.grLogs = []; SO.grForest = null; SO.grTrail = []; SO.grStill = 0; SO.grCloudT = 0; SO.grTrailT = 0;
}
function grAlways(dt, ph, sp) {
  const B = SO.B, M = SO.me, K = SO.grKeep;
  // keep moving: stand still for 2 s and the stack is gone, and the roots come for you
  if (M.sp < .5 && M.ground && !M.act) SO.grStill += dt; else SO.grStill = 0;
  if (SO.grStill >= 2 && !SO.over && B.state !== 'sleep') {
    SO.grStill = -1.2; if (K.stack) { K.stack = 0; soPop('🌿 You stood still: your stack is gone', 'bad'); }
    sbMark(M.x, M.z, GR_MV.grasp.r, .7 / Math.sqrt(sp), { col: '#a9744f', mv: { ...GR_MV.grasp }, k: 'grasp', onFire: grRootFire }); soSnd('t_root', M, { gap: 200 });
    if (!SO.grStillSeen) { SO.grStillSeen = 1; soPop('🌿 Keep moving: the roots find anyone who stands still', 'bad'); }
  }
  if (K.stack && SO.time - K.last > 2) K.stack = 0;
  // root spikes rising and falling where roots burst
  SO.grSpikes = SO.grSpikes.filter(s => { s.t += dt; const k = s.t < .15 ? s.t / .15 : s.t > .8 ? Math.max(0, 1 - (s.t - .8) / .4) : 1; s.g.scale.set(1, Math.max(.01, k), 1); if (s.t < 1.2) return true; sbKill(s.g); return false; });
  // trees: standing ones and fallen logs are solid (you can jump the logs)
  for (const T of SO.grTrees) {
    if (T.up) { const d = Math.hypot(M.x - T.x, M.z - T.z); if (d < .85) { M.x = T.x + (M.x - T.x) / Math.max(.01, d) * .85; M.z = T.z + (M.z - T.z) / Math.max(.01, d) * .85; } }
    else if (T.fall < 1) { T.fall = Math.min(1, T.fall + dt * 1.8); T.g.rotation.set(0, 0, 0); T.g.rotateOnWorldAxis(new THREE.Vector3(Math.cos(T.ang), 0, -Math.sin(T.ang)), T.fall * T.fall * Math.PI / 2 * .97); if (T.fall >= 1) { soSnd('t_smash', T, { gap: 60, rate: .7 }); soDust(T.x + Math.sin(T.ang) * 4, T.z + Math.cos(T.ang) * 4, 1.4); SO.shake = Math.max(SO.shake || 0, .3); } }
  }
  for (const L of SO.grLogs) { if (M.y > .9) continue; const dx = L.x2 - L.x1, dz = L.z2 - L.z1, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((M.x - L.x1) * dx + (M.z - L.z1) * dz) / l2)), px = L.x1 + dx * t, pz = L.z1 + dz * t, d = Math.hypot(M.x - px, M.z - pz); if (d < .75) { M.x = px + (M.x - px) / Math.max(.01, d) * .75; M.z = pz + (M.z - pz) / Math.max(.01, d) * .75; } }
  // Spore Rain: clouds drift in from the edge of the clearing
  if (ph >= 1 && !SO.over && (SO.grCloudT -= dt) <= 0) { SO.grCloudT = 7 / sp; const a = Math.random() * 6.28, to = Math.atan2(M.x, M.z); grCloud(Math.sin(a) * 13, Math.cos(a) * 13, (Math.sin(to) * 3 - Math.sin(a) * 13) / 12, (Math.cos(to) * 3 - Math.cos(a) * 13) / 12); }
  // Uprooted: roots follow your path
  if (ph >= 2 && !SO.over && B.state !== 'sleep') {
    if ((SO.grTrailT -= dt) <= 0) { SO.grTrailT = .1; SO.grTrail.push({ x: M.x, z: M.z, t: SO.time }); while (SO.grTrail.length && SO.grTrail[0].t < SO.time - 1.6) SO.grTrail.shift(); }
    if ((SO.grFollow = (SO.grFollow || 0) - dt) <= 0) { SO.grFollow = 1.1 / sp; const p = SO.grTrail.find(q => q.t >= SO.time - 1.2); if (p && Math.hypot(p.x - M.x, p.z - M.z) < 4) sbMark(p.x, p.z, 1.1, .55, { col: '#a9744f', mv: { ...GR_MV.grasp, d: .12 }, k: 'grasp', onFire: grRootFire }); }
  }
  // the Forest Wakes: half the clearing is roots, and the half turns
  const F = SO.grForest;
  if (F) {
    F.t += dt; F.spin -= dt;
    if (F.spin <= 0) { F.spin = 5.5 / Math.sqrt(sp); F.to = F.ang + Math.PI / 2 * (Math.random() < .5 ? 1 : -1); F.warn = 1.1; soSnd('t_root', B, { gap: 100, rate: .8 }); }
    if (F.warn > 0) { F.warn -= dt; F.ghost.rotation.z = F.to - Math.PI / 2; F.ghost.material.opacity = .15 + Math.sin(SO.time * 20) * .08; if (F.warn <= 0) { F.ang = F.to; F.ghost.material.opacity = 0; } }
    F.m.rotation.z += soAng(F.ang - Math.PI / 2 - F.m.rotation.z) * Math.min(1, dt * 6); F.m.material.opacity = Math.min(.5, F.t * .5);
    const ina = Math.abs(soAng(Math.atan2(M.x, M.z) - F.ang)) < Math.PI / 2 && Math.hypot(M.x, M.z) > 2.2 && F.t > 1.2 && F.warn <= 0;
    if (ina && M.y < .6) { if ((F.tk -= dt) <= 0) { F.tk = 1.3; sbChip(.06); M.frozen = Math.max(M.frozen || 0, .45); M.frozenTxt = '🌿 Rooted'; soSnd('t_root', M, { gap: 300, vol: .6 }); for (let i = 0; i < 3; i++) grSpike(M.x + (Math.random() - .5) * 1.4, M.z + (Math.random() - .5) * 1.4, .7); } } else F.tk = Math.min(F.tk, .35);
    if (Math.random() < dt * 10) { const a = F.ang + (Math.random() - .5) * Math.PI, r = 2.5 + Math.random() * 10; soBurst(new THREE.Vector3(Math.sin(a) * r, .2, Math.cos(a) * r), { tex: 'dirt_02', col: '#5a4530', n: 1, size: .3, life: .6, speed: 2, grav: 8, up: 1, add: false, op: .8 }); }
  }
}
function grSpike(x, z, k = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); const mt = SO.grSpikeM || (SO.grSpikeM = new THREE.MeshStandardMaterial({ color: '#4a3726', roughness: .9, flatShading: true }));
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.12 * k, (1 + Math.random() * .7) * k, 4), mt); c.position.set((Math.random() - .5) * .8 * k, .5 * k, (Math.random() - .5) * .8 * k); c.rotation.set((Math.random() - .5) * .7, 0, (Math.random() - .5) * .7); c.castShadow = true; g.add(c); }
  SO.S.add(g); SO.grSpikes.push({ g, t: 0 }); return g;
}
// roots burst from a marked circle; if they caught you, they hold you
function grRootFire(m, hit) {
  for (let i = 0; i < 3; i++) grSpike(m.x + (Math.random() - .5) * m.r, m.z + (Math.random() - .5) * m.r, m.r > 2 ? 1.2 : .9);
  soBurst(new THREE.Vector3(m.x, .3, m.z), { tex: 'dirt_02', col: '#5a4530', n: 6, size: .4, life: .7, speed: 4, grav: 12, up: 1, add: false, op: .9 });
  soSnd('t_root', m, { gap: 50, rate: .9 + Math.random() * .2 });
  if (hit) { SO.me.frozen = Math.max(SO.me.frozen || 0, 1); SO.me.frozenTxt = '🌿 Rooted'; if (!SO.grRootSeen) { SO.grRootSeen = 1; soPop('🌿 Rooted: you can\'t move for a moment', 'bad'); } }
}
// a drifting cloud of spores: slows you and makes you drowsy
function grCloud(x, z, vx = 0, vz = 0) {
  sbZone(x, z, 2.4, 9, { col: '#a9e34b', op: .12, vx, vz, puffs: 4, tex: 'smoke_03', pcol: '#b2d86a', pop: .32, py: 1, h: 2.5,
    onIn: () => { const M = SO.me; M.drowsy = Math.max(M.drowsy || 0, 1.2); if (!SO.grSporeSeen) { SO.grSporeSeen = 1; soPop('🍄 Spores: drowsy, slower, half stamina', 'bad'); } } });
}
// how it gets about: it lumbers towards you (slowly); planted, it only turns, slowly
function grMove(dt, dist, toP, ph, sp) {
  const B = SO.B;
  if (B.planted) { B.face += soAng(toP - B.face) * Math.min(1, dt * .9); B.state = 'idle'; return; }
  B.face += soAng(toP - B.face) * Math.min(1, dt * 2.4 * sp);
  if (dist > 5.5) { const v = 1.7 * sp; B.x += Math.sin(B.face) * v * dt; B.z += Math.cos(B.face) * v * dt; B.state = 'chase'; soBossFence(); if ((B.stepT = (B.stepT || 0) - dt) <= 0) { B.stepT = .55 / sp; soSnd('g_step', B, { gap: 200, rate: .75, vol: .8 }); soDust(B.x, B.z, .4); } }
  else B.state = 'idle';
}
function grWeights(dist, ph) {
  const B = SO.B, M = SO.me, w = {}, front = Math.abs(soAng(Math.atan2(M.x - B.x, M.z - B.z) - B.face)) < 1;
  if (ph >= 3 && !B.planted) { w.forest = 50; return w; }
  if (B.planted) { w.hurl = 3; w.grasp = 2; w.spores = 1.3; if (dist < 5.5) w.burst = 3; if (dist < 7.5 && front) w.smash = 2.5; return w; }
  if (dist < 7.6) w.smash = 3.4; w.hurl = dist > 6 ? 3 : .6; w.grasp = 2; if (dist < 4.8) w.burst = 3; w.spores = 1.4; w.charge = dist > 5 ? 2.4 : .7;
  return w;
}
function grBegin(a) {
  const B = SO.B, M = SO.me;
  if (a.k === 'charge') { a.ang = Math.atan2(M.x - B.x, M.z - B.z); }
  if (a.k === 'hurl' || a.k === 'spores') { if (SO.gs?.held) SO.gs.held.visible = true; soDust(B.x + Math.sin(B.face) * 1.5, B.z + Math.cos(B.face) * 1.5, .9); }
  if (a.k === 'forest') { B.state = 'plant'; B.t = 9; SO.atkId++; soClearTele(); soPop('🌳 The Forest Wakes: it plants itself', 'bad'); }
}
function grTele(a) {
  const B = SO.B, M = SO.me, mv = GR_MV[a.k];
  if (a.k === 'smash') a.tm = sbTele(a, sbLaneGeo(mv.wid, mv.len, .5), '#ff8f3b', B.x, B.z, B.face + Math.PI);
  else if (a.k === 'burst') a.tm = sbTele(a, new THREE.RingGeometry(1.6, mv.r, 44), '#a9744f', B.x, B.z);
  else if (a.k === 'charge') a.tm = sbTele(a, sbLaneGeo(mv.wid, 30, 0), '#ff6b3d', B.x, B.z, a.ang + Math.PI, .15);
}
function grTeleStep(a, p) {
  const B = SO.B, M = SO.me; if (!a.tm) return; a.tm.material.opacity = .18 + p * .5;
  if (a.k === 'smash') { a.tm.position.set(B.x, .06, B.z); a.tm.rotation.z = B.face + Math.PI; }
  if (a.k === 'burst') a.tm.position.set(B.x, .06, B.z);
  if (a.k === 'charge') { if (p < .75) a.ang += soAng(Math.atan2(M.x - B.x, M.z - B.z) - a.ang) * .1; B.face = a.ang; a.tm.position.set(B.x, .06, B.z); a.tm.rotation.z = a.ang + Math.PI; }
}
function grStrike(a, ph) {
  const B = SO.B, M = SO.me, mv = GR_MV[a.k], sp = soSpeed();
  if (SO.gs?.held) SO.gs.held.visible = false;
  if (a.k === 'smash') {
    if (sbInLane(M.x, M.z, B.x, B.z, B.face, mv.wid, mv.len + .5) && M.y < 1.5) soHurtBy({ ...mv, k: 'smash' });
    const hx = B.x + Math.sin(B.face) * 5, hz = B.z + Math.cos(B.face) * 5; soDust(hx, hz, 2); soBoom(hx, hz, '#8a6a4a', 2.8); soSnd('t_smash', { x: hx, z: hz }, { gap: 60 }); SO.shake = .8; sbScar(hx, hz, 4, '#14100a', 7, .85);
    for (let i = 0; i < 5; i++) soBurst(new THREE.Vector3(hx + (Math.random() - .5) * 2, .3, hz + (Math.random() - .5) * 2), { tex: 'dirt_02', col: '#4a3826', n: 2, size: .7, life: .9, speed: 6, grav: 16, up: 1.8, add: false, op: .95 });
    // the crack runs on down the line
    for (let i = 0; i < 6; i++) { const d = mv.len + 1 + i * 1.5, x = B.x + Math.sin(B.face) * d, z = B.z + Math.cos(B.face) * d; if (Math.hypot(x, z) > SO_ARENA) break; sbMark(x, z, 1.1, (.3 + i * .09) / Math.sqrt(sp), { col: '#ff8f3b', mv: { ...mv, d: .22 }, k: 'crack', onFire: m => { soBurst(new THREE.Vector3(m.x, .2, m.z), { tex: 'flame_03', col: '#ff8a3d', n: 1, size: 1.2, life: .35, speed: 0, grow: .6 }); soBurst(new THREE.Vector3(m.x, .2, m.z), { tex: 'dirt_02', col: '#5a4530', n: 3, size: .5, life: .7, speed: 5, grav: 16, up: 1.4, add: false, op: .95 }); soSnd('g_rocks', m, { gap: 80, vol: .6 }); } }); }
    B.stuck = 1.1 / Math.sqrt(sp); sbOpen(B.queue.length ? .2 : mv.open);
    if (!SO.grStuckSeen) { SO.grStuckSeen = 1; soPop('🪵 Its club is stuck: hit it now', 'good'); }
  }
  else if (a.k === 'grasp') {
    const n = [1, 2, 3, 3][ph] + (B.planted ? 1 : 0);
    for (let i = 0; i < n; i++) { const lead = i * .55; sbMark(M.x + M.vx * lead, M.z + M.vz * lead, mv.r, (.85 + i * .35) / Math.sqrt(sp), { col: '#a9744f', mv: { ...mv }, k: 'grasp', onFire: grRootFire }); }
    soSnd('t_root', M, { gap: 100, rate: .8 }); sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'hurl') {
    const n = B.planted ? 3 : 1;
    for (let i = 0; i < n; i++) grBoulder(i, n);
    soSnd('t_throw', B, { gap: 80 }); soSnd('g_whoosh', B, { gap: 60, rate: .7 });
    if (B.planted) sbCast(1.3); else sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'burst') {
    const d = soDist(B, M); if (d > 1.4 && d < mv.r && M.y < 1) { if (soHurtBy({ ...mv, k: 'burst' })) { M.frozen = Math.max(M.frozen || 0, .8); M.frozenTxt = '🌿 Rooted'; } }
    for (let i = 0; i < 14; i++) { const ang = i / 14 * 6.28, r = 2 + Math.random() * 2.6; grSpike(B.x + Math.sin(ang) * r, B.z + Math.cos(ang) * r, 1.3); }
    for (let i = 0; i < 8; i++) { const ang = i / 8 * 6.28 + .2; sbSpike(B.x + Math.sin(ang) * 4.4, B.z + Math.cos(ang) * 4.4, '#3a2c1f', 2.6, .4, { T: 1.2 }); } sbScar(B.x, B.z, 7, '#14100a', 6, .7);
    soSnd('t_root', B, { gap: 50, vol: 1.2, rate: .7 }); soSnd('g_quake', B, { gap: 200, vol: .6 }); SO.shake = .5; soDust(B.x, B.z, 1.5);
    sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'spores') {
    const n = [2, 2, 3, 3][ph];
    for (let i = 0; i < n; i++) {
      const t = (1 + i * .25) / Math.sqrt(sp), tx = M.x + M.vx * t * .6 + (Math.random() - .5) * 4 * (i ? 1 : .2), tz = M.z + M.vz * t * .6 + (Math.random() - .5) * 4 * (i ? 1 : .2), h = SO.gs?.bone('hand_r'), at = h ? new THREE.Vector3().setFromMatrixPosition(h.matrixWorld) : new THREE.Vector3(B.x, 4, B.z);
      const bomb = new THREE.Group(), cap = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 6, 0, 6.3, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c94f3a', emissive: '#3a0f08', roughness: .7 })); bomb.add(cap); const st = new THREE.Mesh(new THREE.CylinderGeometry(.15, .2, .5, 6), new THREE.MeshStandardMaterial({ color: '#d8ccb0' })); st.position.y = -.25; bomb.add(st);
      sbArc(at.x, at.y, at.z, tx, tz, t, { mesh: bomb, r: mv.r, mv: { ...mv, k: 'spores' }, col: '#a9e34b', peak: 5, spin: 4, trail: { tex: 'smoke_03', col: '#b2d86a', n: 1, size: .6, life: .5, speed: .2, add: false, op: .4 },
        onLand: x => { grCloud(x.tx, x.tz); soSnd('t_spore', { x: x.tx, z: x.tz }, { gap: 40 }); soBurst(new THREE.Vector3(x.tx, .6, x.tz), { tex: 'smoke_03', col: '#b2d86a', n: 5, size: 1.6, life: .8, speed: 3, grow: 1, add: false, op: .55 }); } });
    }
    soSnd('t_throw', B, { gap: 80, rate: 1.1 }); sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'charge') {
    B.state = 'charge'; B.t = 2.4; B.chg = { ang: a.ang, hit: 0, go: 0 }; B.face = a.ang;
    soSnd('t_roar', B, { gap: 200, rate: 1.2, vol: .7 }); soSnd('t_crack', B, { gap: 100 });
    for (let i = 0; i < 6; i++) grSpike(B.x + (Math.random() - .5) * 2, B.z + (Math.random() - .5) * 2, .6);
  }
  else sbOpen(.3);
}
// a boulder torn from the ground and thrown in an arc at where you'll be
function grBoulder(i, n) {
  const B = SO.B, M = SO.me, mv = GR_MV.hurl, sp = soSpeed(), t = (1.05 + i * .28) / Math.sqrt(sp), lead = n > 1 ? [.2, .9, -.3][i] : .8;
  const tx = M.x + M.vx * t * lead + (n > 1 && i ? (Math.random() - .5) * 3 : 0), tz = M.z + M.vz * t * lead + (n > 1 && i ? (Math.random() - .5) * 3 : 0), h = SO.gs?.bone('hand_l'), at = h ? new THREE.Vector3().setFromMatrixPosition(h.matrixWorld) : new THREE.Vector3(B.x, 4, B.z);
  const rock = new THREE.Mesh(is3rock(new THREE.DodecahedronGeometry(.7, 0), seeded('b' + Math.random()), .3), new THREE.MeshStandardMaterial({ color: '#6b6458', roughness: .9, flatShading: true })); rock.castShadow = true;
  sbArc(at.x, at.y, at.z, tx, tz, t, { mesh: rock, r: mv.r, mv: { ...mv, k: 'hurl' }, col: '#ff8a3d', peak: 4.5, trail: { tex: 'dirt_02', col: '#6b6458', n: 1, size: .25, life: .4, speed: .5, grav: 6, add: false, op: .8 },
    onLand: x => { soBoom(x.tx, x.tz, '#8a8070', 2.2); soDust(x.tx, x.tz, 1.3); soSnd('g_rocks', { x: x.tx, z: x.tz }, { gap: 40, vol: 1.1 }); SO.shake = Math.max(SO.shake || 0, .35); } });
}
const GR_STATES = {
  // Uprooted: it charges down the lane, knocking down any tree in its way
  charge: (dt) => {
    const B = SO.B, M = SO.me, C = B.chg, v = 15 * Math.sqrt(soSpeed()) * dt;
    B.x += Math.sin(C.ang) * v; B.z += Math.cos(C.ang) * v; C.go += v;
    if ((C.st = (C.st || 0) - dt) <= 0) { C.st = .22; soSnd('g_step', B, { gap: 100, rate: .7 }); soDust(B.x, B.z, .8); }
    if (!C.hit && Math.hypot(M.x - B.x, M.z - B.z) < 2.6 && M.y < 1.6) { C.hit = 1; soHurtBy({ ...GR_MV.charge, k: 'charge' }); }
    for (const T of SO.grTrees) if (T.up && Math.hypot(T.x - B.x, T.z - B.z) < 2.4) { T.up = 0; T.ang = C.ang + (Math.random() - .5) * .8; T.fall = 0; const x1 = T.x, z1 = T.z; SO.grLogs.push({ x1, z1, x2: x1 + Math.sin(T.ang) * 7, z2: z1 + Math.cos(T.ang) * 7 }); soSnd('t_crack', T, { gap: 50 }); if (!SO.grLogSeen) { SO.grLogSeen = 1; soPop('🪵 Fallen trees block the way: jump them', 'bad'); } }
    const r = Math.hypot(B.x, B.z);
    if (r > SO_ARENA - 1.6 || B.t <= 0 || C.go > 26) { soBossFence(); B.state = 'stumble'; B.t = GR_MV.charge.open / Math.sqrt(soSpeed()); B.guard = false; SO.shake = .6; soSnd('t_smash', B, { gap: 60, rate: .8 }); soDust(B.x, B.z, 1.5); }
  },
  stumble: (dt) => { const B = SO.B; if (B.t <= 0) { B.state = 'idle'; B.t = .2; } },
  // the Forest Wakes: it walks to the middle and plants itself, and the roots take half the clearing
  plant: (dt) => {
    const B = SO.B, d = sbWalk(dt, 0, 0, 3 * Math.sqrt(soSpeed()), 4);
    if ((B.stepT = (B.stepT || 0) - dt) <= 0) { B.stepT = .4; soSnd('g_step', B, { gap: 150, rate: .7 }); }
    if (d < .3 || B.t <= 0) {
      B.x = 0; B.z = 0; B.planted = 1; B.state = 'recover'; B.guard = false; B.t = 1.2;
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; grSpike(Math.sin(a) * (1.6 + Math.random()), Math.cos(a) * (1.6 + Math.random()), 1.1); }
      soSnd('t_roar', B, { gap: 100 }); soSnd('t_root', B, { gap: 50, vol: 1.3, rate: .6 }); SO.shake = 1;
      const half = new THREE.CircleGeometry(SO_ARENA + .6, 40, 0, Math.PI), M2 = sbFloor(half, '#5a3d24', 0, 0, 0, 0, .05), G2 = sbFloor(half.clone(), '#ff8f3b', 0, 0, 0, 0, .055);
      M2.material.alphaMap = soTex('dirt_02'); M2.material.needsUpdate = true;
      const ang = Math.atan2(SO.me.x, SO.me.z) + Math.PI; M2.rotation.z = ang - Math.PI / 2;
      SO.grForest = { on: 1, m: M2, ghost: G2, ang, to: ang, t: 0, spin: 5.5, warn: 0, tk: .3 };
      soPop('🌳 Roots cover half the clearing, and the half turns: keep moving', 'bad');
    }
  },
};
// keep moving: chained hits do more
function grMult(o, armour) {
  if (o.dot) return 1; const K = SO.grKeep;
  K.stack = SO.time - K.last < 2 ? Math.min(5, K.stack + 1) : 0; K.last = SO.time;
  return 1 + .12 * K.stack;
}
function grAnim(dt, t) {
  const S = SO.gs, B = SO.B, ph = SO.cine ? 0 : soPhase(); if (!S || !S.play) return;
  sbRigAnim(S, GR_ANIM, dt, t, { sleep: 'Sitting_Idle_Loop', walk: 'Walk_Loop', walkSp: .7, idle: B.planted ? 'Idle_Shield_Loop' : 'Idle_Loop', idleSp: .5,
    states: { charge: S2 => S2.play('Sprint_Loop', { fade: .1, speed: 1.2 }), stumble: S2 => S2.play('Crouch_Idle_Loop', { fade: .15, speed: 1 }), plant: S2 => S2.play('Walk_Loop', { fade: .2, speed: 1.1 }) } });
  S.eyeM.emissive.set(GR_EYE[ph]); S.eyeM.emissiveIntensity = SO.cine && SO.cine.t < soD().cineT.eyes ? 0 : 2 + ph * .3;
  // the mushrooms on its back blaze when it's open to hits
  const open = !SO.cine && B.state !== 'sleep' && soOpenNow();
  S.openK = (S.openK || 0) + ((open ? 1 : 0) - (S.openK || 0)) * Math.min(1, dt * (open ? 16 : 5));
  S.shroomM.emissiveIntensity = .8 + S.openK * (2.2 + Math.sin(t * 14) * .4); S.glow.intensity = .8 + S.openK * 2.2;
  if (B.stuck > 0 && Math.random() < dt * 8) soBurst(new THREE.Vector3(B.x + Math.sin(B.face) * 5, .4, B.z + Math.cos(B.face) * 5), { tex: 'dirt_02', col: '#5a4530', n: 1, size: .25, life: .5, speed: 1.5, grav: 6, up: 1, add: false, op: .8 });
  for (const T of SO.torches || []) { void T; }
  sbMoteStep(t, dt); sbFxStep(dt);
}

// ---------- its intro: the clearing at night; it sits among the roots where it has sat for a hundred years;
// foxfire kindles round the clearing; its amber eyes open; it tears its legs free of the roots and roars ----------
const GR_CINE = { eyes: 3.4, stand: 4.4, roar: 6, title: 6.6, bar: 8.5, back: 9, end: 10 };
function grCine(C, at) {
  const B = SO.B;
  (SO.torches || []).forEach((tc, i) => { if (at(.5 + i * .4)) soTorchLight(tc); });
  if (at(.4) || at(2.2)) soSnd('g_snore', B, { rate: .6, vol: .8 });
  if (at(1.4)) soSnd('t_crack', B, { vol: .5, rate: .6 });
  if (at(GR_CINE.eyes)) { soSnd('g_wake', B, { rate: .8 }); soTorchFlare(.5); if (SO.gs?.eyes) SO.gs.eyes.forEach(e => soBurst(new THREE.Vector3().setFromMatrixPosition(e.matrixWorld), { tex: 'flare_01', col: '#ffb347', n: 1, size: 1.2, life: .5, speed: 0, grow: 1 })); }
  if (at(GR_CINE.stand)) { B.state = 'wake'; soSnd('t_root', B, { vol: 1.2, rate: .6 }); soSnd('t_crack', B); SO.shake = .7; for (let i = 0; i < 10; i++) grSpike(B.x + (Math.random() - .5) * 4, B.z + (Math.random() - .5) * 4, .8); soDust(B.x, B.z, 1.6); }
  if (at(GR_CINE.stand + .8)) soSnd('g_step', B, { vol: 1.2, rate: .7 });
  if (at(GR_CINE.roar)) { B.state = 'roar'; SO.shake = 1.5; soSnd('t_roar', B); soTorchFlare(1.6); SO.rings.push({ x: B.x, z: B.z, r: 1, v: 12, mv: { d: 0 }, m: soRing('#d8f5a2'), cine: 1 }); }
  if (at(GR_CINE.title)) { soSnd('g_title', null); SO.shake = Math.max(SO.shake, .3); }
  if (at(GR_CINE.roar + 1.8)) B.state = 'wake';
}
function grEnd() {
  sbEnd(); (SO.grSpikes || []).forEach(s => sbKill(s.g)); SO.grSpikes = [];
  if (SO.grForest) { sbKill(SO.grForest.m); sbKill(SO.grForest.ghost); SO.grForest = null; }
  if (SO.gs?.held) SO.gs.held.visible = false;
}

SO_DEFS[GR_KEY] = {
  key: GR_KEY, name: 'Grothmar', title: 'Grothmar, the Rooted Troll', lore: 'It has not moved in a hundred years, and it wants you to stay forever too', felled: 'GROTHMAR FELLED',
  ph: GR_PH, br: 2.6, numY: 5.8, hitb: GR_HITB, snd: { die: 't_roar' },
  tips: 'Slow and heavy, but the floor is its weapon: roots burst under you and hold you, boulders land where you\'re going, and its trunk smashes down the orange line and leaves a crack. Keep moving: hits close together stack up to +60%, and standing still brings the roots. After a smash its club is stuck: hit it then. The glowing mushrooms on its back are a weak point. Esc shows the controls.',
  armTxt: '🌳 Bark-armoured: hits barely bite. Strike after its attacks, or while its club is stuck',
  scene: grScene, start: grStart, step: sbStep, anim: grAnim, cine: grCine, cineT: GR_CINE, cineCam: sbCineCam, end: grEnd,
  cineEnd: () => { grBramblesOn(); soPop('🏃 Keep moving: hits close together stack up', 'good'); },
  shellN: 'Its bark hide', shellCol: '#b2f2bb',
  open: () => { const B = SO.B; return B.state === 'down' || B.stag > 0 || B.stuck > 0 || B.state === 'tired' || B.state === 'cast' || B.state === 'stumble' || (B.state === 'recover' && !B.guard); },
  mult: grMult,
  tag: open => { const B = SO.B; return (B.stuck > 0 ? ' · club stuck: hit it now' : B.state === 'stumble' ? ' · stumbling: hit it now' : B.state === 'charge' ? ' · charging!' : B.state === 'plant' ? ' · planting itself…' : B.planted && B.state === 'cast' ? ' · reaching for rocks: hit it now' : B.state === 'tired' ? ' · winded: hit it now' : open ? ' · exposed' : ' · bark-armoured') + (B.planted ? ' · planted: get behind it' : ''); },
  chips: () => [SO.grKeep?.stack && `🏃 Keep moving +${SO.grKeep.stack * 12}%`, SO.grStill > 1 && '🌿 Standing still…'],
  x: {
    MV: GR_MV, weights: grWeights, fol: { smash: ['grasp', 'smash', 'hurl'], grasp: ['hurl', 'smash'], hurl: ['grasp', 'hurl'], burst: ['smash', 'grasp'] }, feints: { smash: ['grasp', 'hurl'] },
    begin: grBegin, tele: grTele, teleStep: grTeleStep, strike: grStrike, move: grMove, always: grAlways, states: GR_STATES, busy: ['charge', 'plant'],
    turn: { smash: 2.6, hurl: 3, grasp: 2, spores: 2.5 }, ringCol: '#d8f5a2', tiredSnd: 'g_breath',
    roar: () => { soSnd('t_roar', SO.B); },
    phTxt: ['', '🍄 Spore clouds drift in: they make you drowsy', '🪵 It tears free and charges: trees fall where it runs', '🌳 It plants itself: roots take half the clearing'],
    windSnd: k => ({ smash: ['t_crack', { vol: .5, rate: 1.3 }], hurl: ['g_grind', { vol: .7, rate: .8 }], grasp: ['t_root', { vol: .5, rate: 1.2 }], burst: ['g_growl', { vol: .7, rate: .7 }], spores: ['t_spore', { vol: .5 }], charge: ['t_roar', { vol: .5, rate: 1.3 }] })[k],
    cam: { h: 4.6, r0: 15, r1: 8, a0: .9, sw: 1.1, y0: 1.2, rf: 6, rb: 10, yb: 1 },
  },
  island: grIsland,
  testPrep: () => { const B = SO.B; B.planted = 0; B.stuck = 0; if (SO.grForest) { sbKill(SO.grForest.m); sbKill(SO.grForest.ghost); SO.grForest = null; } },
  testSeen: s => { if (SO.grForest) s.add('grForest'); },
  test: () => {
    const r = {}, B = SO.B, M = SO.me, K = SO.grKeep; SO.time = 50; Object.assign(B, { state: 'recover', guard: false, t: 1, stag: 0, planted: 0 });
    K.stack = 0; K.last = -9; const a = grMult({}); SO.time += 1; grMult({}); SO.time += 1; grMult({}); SO.time += 1; const c = grMult({});
    r.keepMovingStacks = c > a * 1.25 && K.stack === 3;
    SO.time += 3; r.gapResets = grMult({}) === a && K.stack === 0;
    K.stack = 3; K.last = SO.time; M.act = null; M.sp = 0; M.ground = true; SO.grStill = 1.99; grAlways(.02, 0, 1); r.standingStillResets = K.stack === 0 && SO.sb?.marks?.length > 0;
    sbEnd(); M.frozen = 0;
    grRootFire({ x: M.x, z: M.z, r: 1.5 }, true); r.rootsHold = M.frozen >= 1 && /Rooted/.test(M.frozenTxt); M.frozen = 0;
    B.state = 'idle'; SO.grTrees.forEach(T => { T.up = 1; T.fall = 0; T.g.rotation.set(0, 0, 0); }); SO.grLogs = [];
    const T = SO.grTrees[0]; B.x = T.x - 3; B.z = T.z; B.state = 'charge'; B.t = 2; B.chg = { ang: Math.PI / 2, hit: 0, go: 0 }; for (let i = 0; i < 40 && B.state === 'charge'; i++) GR_STATES.charge(1 / 60); r.chargeFellsTrees = !T.up && SO.grLogs.length > 0;
    const L = SO.grLogs[0]; M.x = (L.x1 + L.x2) / 2; M.z = (L.z1 + L.z2) / 2 + .2; M.y = 0; grAlways(1 / 60, 0, 1); r.logsBlock = Math.hypot(M.x - (L.x1 + L.x2) / 2, M.z - (L.z1 + L.z2) / 2) > .5;
    B.x = 0; B.z = -5; B.state = 'idle'; SO.grTrees.forEach(T2 => { T2.up = 1; T2.fall = 0; T2.g.rotation.set(0, 0, 0); }); SO.grLogs = [];
    SO.dealt = SO.fhp * .9; SO.lastPh = 3; B.queue = []; B.cool = {}; B.hist = []; sbPick(6, 3); r.plantsInLastPhase = B.state === 'plant';
    B.t = 0; GR_STATES.plant(1 / 60); r.becomesTurret = B.planted === 1 && !!SO.grForest;
    M.x = 0; M.z = 6; const hp = SO.P.hp; SO.grForest.ang = 0; SO.grForest.warn = 0; SO.grForest.t = 2; SO.grForest.tk = 0; M.frozen = 0; grAlways(1 / 60, 3, 1); r.rootsTakeHalf = SO.P.hp < hp;
    M.z = -6; const hp2 = SO.P.hp; SO.grForest.tk = 0; M.frozen = 0; grAlways(1 / 60, 3, 1); r.otherHalfSafe = SO.P.hp === hp2;
    B.queue = []; B.cool = {}; B.hist = []; B.state = 'idle'; sbPick(9, 3); r.turretVolleys = B.atk?.k !== 'charge';
    soD().testPrep(); sbEnd(); SO.dealt = 0; SO.lastPh = 0; B.state = 'idle'; M.frozen = 0; SO.P.hp = SO.P.max; return r;
  },
};

// ---------- the boss island in its week: Grothmar sitting among roots and young trees, mushrooms glowing on its back ----------
function grIsland(W, g, top, rnd, dead) {
  if (sbIslandWait()) return false;
  const M = (geo, col, x, y, z, p = W, gl) => is3mesh(geo, col, x, y, z, p, gl);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + .4, r = 3.6 + rnd() * .6, x = Math.sin(a) * r, z = Math.cos(a) * r; M(new THREE.CylinderGeometry(.18, .28, 2.6, 7), '#3a2c1f', x, top + 1.3, z); for (let j = 0; j < 2; j++) M(new THREE.ConeGeometry(1 - j * .25, 1.3, 7), dead ? '#4a4a40' : '#22331f', x, top + 2.6 + j * .8, z); }
  for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, rt = M(new THREE.TorusGeometry(.8 + rnd() * .6, .09, 5, 10, Math.PI), '#33281c', Math.sin(a) * 2.2, top + .2, Math.cos(a) * 2.2); rt.rotation.y = rnd() * 6; }
  const S = grMake(); if (!S) return false;
  S.root.scale.multiplyScalar(.5); S.root.position.set(0, top + .3, -.4); W.add(S.root);
  if (dead) { sbIslandPose(S, true); S.shroomM.emissiveIntensity = 0; S.eyeM.emissiveIntensity = 0; S.glow.intensity = 0; }
  else { S.play('Sitting_Idle_Loop', { speed: .3 }); S.update(0); S.glow.distance = 2; }
  if (typeof biIdle === 'function') biIdle(null, { gs: dead ? null : S, fires: [] });
  return true;
}
