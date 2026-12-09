'use strict';
/* The Withering (2.106: the eighth Souls boss, was the Energy Drain). A skeletal, rotting knight in black armour
   with dead vines growing through the gaps and a glowing purple heart in its chest; plants die where it walks.
   In the Dying Garden: a ruined castle garden where everything is grey and dead, with crumbling statues and
   fallen leaves blowing. A drain knight with curses: heavy sword work mixed with drain magic, and it punishes
   careless healing (see boss-souls/plan.md).
   - Blight Cleave (a slow, heavy sword combo of up to three blows), Life Drain (a beam that heals it while it's
     on you), Death Leap (it jumps and lands on your spot).
   - Recharge: every point you heal hurts it for double, unless its drain beam is on you, when it steals the heal.
     Its glowing heart is the weak point, and it's open only after a Life Drain.
   - 70% Rot Spreads: dead patches spread across the floor and drain your stamina; Blight Pulse (three purple
     rings in a row: jump them). More beams.
   - 40% Curse of Weariness: a curse mark on you; hit it within 8 s or lose 20% of your max health for the fight.
   - 15% Last Breath: Final Charge whenever you're under 70% health; the drain beam sweeps there and back. */

const WI_KEY = 'The Energy Drain', WI_SCALE = 2.9;
const WI_MV = {
  cleave: { n: 'Blight Cleave', w: 1, d: .32, r: 4.3, arc: 1.25, open: .4, cd: 2.2, delay: [.3, .4, .5, .6], feint: [.06, .1, .14, .18] },
  cleave2: { n: 'Blight Cleave', w: .55, d: .3, r: 4.3, arc: 1.25, open: .4, cd: 0 },
  cleave3: { n: 'Blight Cleave', w: .75, d: .44, wid: 2.4, len: 6.5, open: 1.4, cd: 0 },
  drain: { n: 'Life Drain', w: .9, d: 0, open: 0, cd: 6.5 },
  leap: { n: 'Death Leap', w: .7, d: .38, r: 2.9, open: 1.3, cd: 4.5 },
  pulse: { n: 'Blight Pulse', w: .8, d: .15, open: .9, ph: 1, cd: 6, low: 1 },
  rot: { n: 'Rot Spreads', w: .7, d: 0, open: .8, ph: 1, cd: 9 },
  curse: { n: 'Curse of Weariness', w: .8, d: 0, open: .8, ph: 2, cd: 14 },
  thorns: { n: 'Thorns of Rot', w: 1.1, d: .3, r: 1.3, open: 1.6, ph: 1, cd: 7 },
  charge: { n: 'Final Charge', w: .9, d: .52, wid: 2.6, open: 1.6, ph: 3, cd: 6 },
};
const WI_PH = [{ at: 1, n: 'The Dying Garden', sp: 1.0 }, { at: .7, n: 'Rot Spreads', sp: 1.08 }, { at: .4, n: 'Curse of Weariness', sp: 1.16 }, { at: .15, n: 'Last Breath', sp: 1.3 }];
const WI_ANIM = {
  cleave: { c: 'Sword_Regular_A', hit: .45, after: .9 }, cleave2: { c: 'Sword_Regular_B', hit: .45, after: .9 }, cleave3: { c: 'Sword_Attack', hit: .44, after: .8 },
  drain: { c: 'Spell_Simple_Shoot', hit: .45, after: .5 }, leap: { c: 'NinjaJump_Start', hit: .8, after: 1 }, pulse: { c: 'Sword_Attack', hit: .44, after: 1 },
  rot: { c: 'Spell_Simple_Enter', hit: .5, after: .8 }, thorns: { c: 'Sword_Attack', hit: .44, after: .7 }, curse: { c: 'Spell_Simple_Shoot', hit: .45, after: 1 }, charge: { c: 'Punch_Jab', hit: .3, after: 1 },
};
const WI_HITB = [['pelvis', 1.1], ['spine_02', 1.15], ['spine_03', 1.25], ['Head', .65], ['upperarm_l', .55], ['upperarm_r', .55], ['lowerarm_l', .55], ['lowerarm_r', .55], ['hand_l', .55], ['hand_r', .55], ['thigh_l', .65], ['thigh_r', .65], ['calf_l', .6], ['calf_r', .6]];
const WI_EYE = ['#b197fc', '#9775fa', '#cc5de8', '#f03e3e'];

// ---------- the body ----------
function wiMake() {
  return sbRig(WI_SCALE, 'withering', C => {
    const { wpos, off, mat, seg, fix, K, rnd, bone } = C;
    const plate = mat('#3e3846', { metalness: .65, roughness: .4, flatShading: true }), plate2 = mat('#2e2934', { metalness: .55, roughness: .48, flatShading: true }), trim = mat('#5a4e64', { metalness: .8, roughness: .35 });
    const boneM = mat('#cfc6b0', { roughness: .7 }), vine = mat('#4a4036', { roughness: 1 }), leaf = mat('#5c5040', { roughness: 1, side: THREE.DoubleSide });
    const heartM = mat('#cc5de8', { emissive: '#be4bdb', emissiveIntensity: 2.2, roughness: .3 }), eyeM = mat(WI_EYE[0], { emissive: WI_EYE[0], emissiveIntensity: 2.6 }), rune = mat('#b197fc', { emissive: '#9775fa', emissiveIntensity: 1.8 });
    const cape = mat('#17131b', { side: THREE.DoubleSide, roughness: 1 });
    // armour plates down each limb, bone showing at the joints
    const box = (bn, a, b, w, d, m, k = .8) => { const len = a.distanceTo(b), me = new THREE.Mesh(new THREE.BoxGeometry(w * K, len * k, d * K), m); me.position.copy(a).lerp(b, .5); me.quaternion.setFromUnitVectors(C.up, b.clone().sub(a).normalize()); return fix(bn, me); };
    const LIMBS = [['upperarm_l', 'lowerarm_l', .13, .13], ['upperarm_r', 'lowerarm_r', .13, .13], ['lowerarm_l', 'hand_l', .12, .12], ['lowerarm_r', 'hand_r', .12, .12], ['thigh_l', 'calf_l', .16, .16], ['thigh_r', 'calf_r', .16, .16], ['calf_l', 'foot_l', .14, .15], ['calf_r', 'foot_r', .14, .15]];
    for (const [a, b, w, d] of LIMBS) { const A = wpos(a), Bp = wpos(b); box(a, A, Bp, w * .8, d * .8, rnd() < .5 ? plate : plate2, .66); seg(a, A, Bp, .035, .03, boneM, { sides: 6 }); }
    for (const s of ['l', 'r']) { const f = wpos('foot_' + s), bl = wpos('ball_' + s); box('foot_' + s, f, bl.clone().add(off(0, 0, .04)), .13, .09, plate, 1.2); }
    // the cuirass, open over the heart, with ribs across it
    const s2 = wpos('spine_02'), s3 = wpos('spine_03'), pel = wpos('pelvis'), nk = wpos('neck_01');
    const back = new THREE.Mesh(new THREE.CylinderGeometry(.2 * K, .17 * K, s3.distanceTo(pel) + .12 * K, 12, 1, false, Math.PI * .62, Math.PI * 1.76), plate); back.position.copy(s3).lerp(pel, .5); fix('spine_02', back);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(.19 * K, .21 * K, .08 * K, 12), trim); belt.position.copy(pel).add(off(0, .04, 0)); fix('pelvis', belt);
    const faulds = new THREE.Mesh(new THREE.CylinderGeometry(.2 * K, .27 * K, .22 * K, 10, 1, true), plate2); faulds.position.copy(pel).add(off(0, -.1, 0)); fix('pelvis', faulds);
    const crystal = new THREE.Group(); crystal.position.copy(s3).lerp(s2, .4).add(off(0, 0, .13)); bone('spine_03').attach(crystal);
    const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(.07 * K, 1), heartM); crystal.add(heart);
    const hglow = new THREE.PointLight('#cc5de8', 1.4, 3 * K, 2); hglow.position.z = .05 * K; crystal.add(hglow);
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.12 * K, .012 * K, 4, 10, Math.PI), boneM); r.position.copy(crystal.position).add(off(0, .1 - i * .06, -.02)); r.rotation.set(0, 0, 0); fix('spine_03', r); }
    // pauldrons with spikes
    for (const s of ['l', 'r']) { const u = wpos('upperarm_' + s), p = new THREE.Mesh(new THREE.SphereGeometry(.15 * K, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), plate); p.position.copy(u).add(off(0, .05, 0)); p.scale.set(1.1, .8, 1.1); fix('clavicle_' + s, p); for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.025 * K, .14 * K, 5), trim); sp.position.copy(u).add(off((s === 'l' ? 1 : -1) * (.02 + i * .04), .14, -.04 + i * .04)); sp.rotation.z = (s === 'l' ? 1 : -1) * .5; fix('clavicle_' + s, sp); } }
    // the helm: a closed visor with a slit of purple light, and swept-back horns
    const hd = wpos('Head');
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(.13 * K, .14 * K, .3 * K, 10), plate); helm.position.copy(hd).add(off(0, .1, .01)); fix('Head', helm);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.13 * K, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), plate); dome.position.copy(hd).add(off(0, .25, .01)); fix('Head', dome);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(.15 * K, .014 * K, .02 * K), eyeM); slit.position.copy(hd).add(off(0, .14, .14)); fix('Head', slit);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(.02 * K, .1 * K, .3 * K), trim); crest.position.copy(hd).add(off(0, .36, -.02)); fix('Head', crest);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(.035 * K, .32 * K, 6), boneM); h.position.copy(hd).add(off(s * .15, .3, -.06)); h.rotation.set(-.9, 0, -s * .7); fix('Head', h); }
    const gorget = new THREE.Mesh(new THREE.CylinderGeometry(.12 * K, .17 * K, .12 * K, 10), plate2); gorget.position.copy(nk); fix('neck_01', gorget);
    // dead vines through the gaps, a few dead leaves on them
    const V = ['spine_02', 'spine_03', 'upperarm_l', 'upperarm_r', 'thigh_l', 'thigh_r', 'lowerarm_l', 'calf_r'];
    for (const bn of V) { const p = wpos(bn); for (let i = 0; i < 2; i++) { const a = p.clone().add(off((rnd() - .5) * .3, (rnd() - .5) * .2, (rnd() - .5) * .3)), b = a.clone().add(off((rnd() - .5) * .35, (rnd() - .5) * .3, (rnd() - .5) * .35)); seg(bn, a, b, .012, .006, vine, { sides: 4 }); if (rnd() < .6) { const l = new THREE.Mesh(new THREE.CircleGeometry(.03 * K, 5), leaf); l.position.copy(b); l.rotation.set(rnd() * 3, rnd() * 3, 0); fix(bn, l); } } }
    // a ragged cape
    const cg = new THREE.CylinderGeometry(.2 * K, .36 * K, 1.25 * K, 14, 4, true, Math.PI * .7, Math.PI * .6), cp = cg.attributes.position;
    for (let i = 0; i < cp.count; i++) { const y = cp.getY(i); if (y < -.3 * K) cp.setY(i, y + rnd() * .2 * K); }
    cg.computeVertexNormals(); const capeM = new THREE.Mesh(cg, cape); capeM.position.copy(s3).add(off(0, -.5, -.04)); fix('spine_03', capeM);
    // the greatsword, a rune of purple down the blade
    const hq = new THREE.Quaternion(); bone('hand_r').getWorldQuaternion(hq);
    const sw = new THREE.Group(), L = .78 * K;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.075 * K, L, .016 * K), mat('#8a8494', { metalness: .85, roughness: .3 })); blade.position.y = L / 2 + .08 * K; sw.add(blade);
    const tipc = new THREE.Mesh(new THREE.ConeGeometry(.053 * K, .12 * K, 4), blade.material); tipc.position.y = L + .14 * K; tipc.rotation.y = Math.PI / 4; tipc.scale.z = .3; sw.add(tipc);
    const rn = new THREE.Mesh(new THREE.BoxGeometry(.016 * K, L * .8, .02 * K), rune); rn.position.y = L * .45 + .08 * K; sw.add(rn);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(.3 * K, .04 * K, .05 * K), trim); guard.position.y = .07 * K; sw.add(guard);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.018 * K, .018 * K, .2 * K, 6), plate2); grip.position.y = -.04 * K; sw.add(grip);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(.03 * K, 8, 6), trim); pom.position.y = -.15 * K; sw.add(pom);
    sw.position.copy(wpos('hand_r').lerp(wpos('middle_02_r'), .5)); sw.quaternion.setFromUnitVectors(C.up, new THREE.Vector3(0, 1, 0).applyQuaternion(hq)); fix('hand_r', sw);
    return { crystal, heart, heartM, hglow, eyes: [slit], eyeM, rune, cm: heartM };
  });
}

// ---------- the arena: the Dying Garden ----------
function wiScene(S, low) {
  sbLights(S, low, { bg: '#16121c', fog: '#2a2430', dens: .024, sky: '#a59ab8', ground: '#2a2420', hemi: .85, key: '#d0c0ff', keyI: .9, keyAt: [7, 26, -6] });
  const W = new THREE.Group(); S.add(W); const rnd = seeded('dying-garden'), m = (geo, col, x, y, z, glow) => is3mesh(geo, col, x, y, z, W, glow);
  const fl = m(new THREE.CylinderGeometry(19, 19.5, .6, 48), '#4a4640', 0, -.3, 0); fl.receiveShadow = true;
  // grey paving in rings, dead grass between
  for (let r = 3; r < 13; r += 2.2) { const n = Math.round(r * 2.2); for (let i = 0; i < n; i++) { if (rnd() < .2) continue; const a = i / n * Math.PI * 2 + r, s = m(new THREE.BoxGeometry(1.3, .06, .9), rnd() < .5 ? '#5c5850' : '#545048', Math.sin(a) * r, .03, Math.cos(a) * r); s.rotation.y = a; s.castShadow = false; s.receiveShadow = true; } }
  const basin = m(new THREE.CylinderGeometry(2.4, 2.4, .12, 24), '#3e3a36', 0, .06, 0); basin.receiveShadow = true; const rim = m(new THREE.TorusGeometry(2.4, .12, 5, 30), '#5c5850', 0, .12, 0); rim.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) sbDecal(W, (rnd() - .5) * 24, (rnd() - .5) * 24, 2 + rnd() * 3, '#2a2228', .45);
  for (let i = 0; i < (low ? 40 : 100); i++) { const a = rnd() * 6.28, r = 2 + rnd() * 13, t = m(new THREE.ConeGeometry(.05, .3 + rnd() * .3, 3), rnd() < .5 ? '#6b6458' : '#58524a', Math.sin(a) * r, .15, Math.cos(a) * r); t.castShadow = false; }
  // dead hedges and crumbling statues round the garden
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 15.2, h = m(is3rock(new THREE.BoxGeometry(3.6, 1.6, 1.2, 3, 2, 1), rnd, .15), '#3e3a34', Math.sin(a) * r, .8, Math.cos(a) * r); h.rotation.y = a; }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + .26, r = 14, x = Math.sin(a) * r, z = Math.cos(a) * r, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a + Math.PI; W.add(g);
    is3mesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), '#6c675e', 0, .6, 0, g); is3mesh(new THREE.CylinderGeometry(.35, .5, 2.2, 8), '#7c766c', 0, 2.3, 0, g);
    if (i % 3) is3mesh(new THREE.SphereGeometry(.32, 8, 6), '#7c766c', 0, 3.7, 0, g);
    const arm = is3mesh(new THREE.CylinderGeometry(.1, .12, 1.3, 6), '#7c766c', .5, 2.6, .2, g); arm.rotation.z = i % 2 ? -1 : -.3;
    for (let j = 0; j < 3; j++) is3mesh(is3rock(new THREE.DodecahedronGeometry(.25, 0), rnd, .3), '#6c675e', (rnd() - .5) * 2, .15, (rnd() - .5) * 2, g);
  }
  // the castle walls beyond, windows glowing purple
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2, r = 19, x = Math.sin(a) * r, z = Math.cos(a) * r, h = 9 + (i % 4 === 0 ? 5 : 0) + rnd() * 2;
    const w = m(new THREE.BoxGeometry(6.4, h, 1.6), '#2e2a30', x, h / 2, z); w.rotation.y = a;
    for (let j = -1; j <= 1; j++) { const c = m(new THREE.BoxGeometry(1, 1, 1.6), '#2e2a30', x + Math.cos(a) * j * 2.2, h + .5, z - Math.sin(a) * j * 2.2); c.rotation.y = a; }
    if (i % 3 === 0) { const wi = m(new THREE.BoxGeometry(.7, 1.4, .2), '#9775fa', x * .955, h * .6, z * .955, true); wi.rotation.y = a; wi.castShadow = false; }
  }
  // dead trees
  for (let i = 0; i < 8; i++) { const a = rnd() * 6.28, r = 16 + rnd() * 1.5, x = Math.sin(a) * r, z = Math.cos(a) * r, h = 5 + rnd() * 3; m(new THREE.CylinderGeometry(.15, .4, h, 6), '#2e2824', x, h / 2, z); for (let j = 0; j < 4; j++) { const b = m(new THREE.CylinderGeometry(.03, .1, 1.6 + rnd(), 4), '#2e2824', x + (rnd() - .5), h * (.6 + rnd() * .35), z + (rnd() - .5)); b.rotation.set((rnd() - .5) * 2.4, rnd() * 6, (rnd() - .5) * 2.4); } }
  // 2.107: four broken plinths to fight from (jump up), and pools of rot that never dry
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, r = 9.4; sbLedge(W, { x: Math.sin(a) * r, z: Math.cos(a) * r, r: 1.5, h: 1.05 }, '#6c675e', '#5c5850', rnd); for (let j = 0; j < 2; j++) m(new THREE.BoxGeometry(.35, .5, .5), '#7c766c', Math.sin(a) * r + (j - .5) * .7, 1.3, Math.cos(a) * r); }
  SO.wiPools = [[-4.5, 3], [5.5, 1.5], [.5, 7.5]];
  // purple braziers (lit in the intro)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .78, r = 13, x = Math.cos(a) * r, z = Math.sin(a) * r; m(new THREE.CylinderGeometry(.35, .2, 1.1, 8), '#3e3a36', x, .55, z); sbFire(W, x, 1.2, z, { k: .55, col: '#b197fc', core: '#f3d9fa', lcol: '#9775fa' }); }
  // fallen leaves blowing across the garden
  SO.wiLeaves = [];
  const lm = new THREE.MeshLambertMaterial({ color: '#6b5a40', side: THREE.DoubleSide, transparent: true, opacity: .85 });
  for (let i = 0; i < (low ? 14 : 30); i++) { const l = new THREE.Mesh(new THREE.CircleGeometry(.06, 5), lm); l.position.set((rnd() - .5) * 30, rnd() * 3, (rnd() - .5) * 30); S.add(l); SO.wiLeaves.push({ l, v: .8 + rnd() * 1.2, ph: rnd() * 9 }); }
  sbMist(low ? 6 : 12, '#4a3e58', { size: 9, op: .1, r: 12, y: .2 });
  sbMotes(low ? 10 : 28, '#d0bfff', { size: .06, y0: .5, y1: 5, drift: .1 });
  SO.gs = wiMake(); if (SO.gs) { SO.gol = SO.gs; S.add(SO.gs.root); } else { SO.gol = soGolem(); S.add(SO.gol.root); }
}

// ---------- the fight ----------
function wiPoolsOn() {
  for (const [x, z] of SO.wiPools || []) sbPool(x, z, 1.7, { col: '#3b2a4a', alpha: 'scorch_01', tex: 'smoke_03', pcol: '#5f3dc4', grow: 0, maxR: 2.6,
    onIn: (zn, dt) => { const M = SO.me; M.st = Math.max(0, M.st - 15 * dt); M.rest = Math.max(M.rest || 0, .3); if (!SO.wiPoolSeen) { SO.wiPoolSeen = 1; soPop('🥀 Rot pools: they burn and drain stamina. The plinths are safe ground', 'bad'); } },
    step: zn => { zn.r = Math.min(zn.maxR, 1.7 + soPhase() * .3); } });
}
function wiStart() {
  Object.assign(SO.B, { x: 0, z: -6, face: 0, state: 'sleep' });
  SO.wiHeart = 0; SO.wiBeam = null; SO.wiCurse = null; SO.wiPulse = []; SO.wiPulsed = 0; SO.wiRotT = 6; SO.wiChargeT = 0; SO.wiTrailT = 0; SO.wiDead = []; SO.wiCursed = 0;
}
const wiDrainOn = () => !!(SO.wiBeam && SO.wiBeam.on);
// Recharge: healing hurts it for double, unless its beam is on you, when it steals the heal
function wiOnHeal(got) {
  const P = SO.P;
  if (wiDrainOn()) { P.hp -= got; sbBossHeal(got * 2); soPop('💜 Its beam stole your heal', 'bad'); return; }
  soHit(got * 2, { dot: true });
  if (!SO.wiHealSeen) { SO.wiHealSeen = 1; soPop('💚 Recharge: your healing burns it for double', 'good'); }
}
function wiAlways(dt, ph, sp) {
  const B = SO.B, M = SO.me, P = SO.P;
  if (SO.wiHeart > 0) { SO.wiHeart -= dt; if (SO.wiHeart <= 0 && !SO.over) soPop('🖤 Its heart closes', 'bad'); }
  // three rings, one after another
  SO.wiPulse = SO.wiPulse.filter(t => { t.t -= dt; if (t.t > 0) return true; SO.rings.push({ x: B.x, z: B.z, r: 1.2, v: 7.5 * Math.sqrt(sp), mv: { ...WI_MV.pulse, k: 'pulse' }, m: soRing('#cc5de8'), max: 16 }); SO.wiPulsed++; soSnd('x_pulse', B, { gap: 60 }); return false; });
  // Rot Spreads: dead patches creep out from where it walks
  if (ph >= 1 && !SO.over && B.state !== 'sleep' && (SO.wiRotT -= dt) <= 0) { SO.wiRotT = 9 / sp; wiRot(B.x, B.z, 1.4); }
  // the plants die where it walks
  if (B.state === 'chase' && (SO.wiTrailT -= dt) <= 0) { SO.wiTrailT = .45; const d = sbDecal(SO.S, B.x + (Math.random() - .5), B.z + (Math.random() - .5), 1.6, '#1a1420', .55); SO.wiDead.push({ d, t: 6 }); }
  SO.wiDead = SO.wiDead.filter(o => { o.t -= dt; o.d.material.opacity = Math.min(.55, o.t * .2); if (o.t > 0) return true; sbKill(o.d); return false; });
  // Curse of Weariness
  const Cu = SO.wiCurse;
  if (Cu) {
    Cu.t -= dt; Cu.sp.position.set(M.x, 3.2 + M.y + Math.sin(SO.time * 4) * .1, M.z); Cu.sp.material.rotation += dt * 2; Cu.sp.material.opacity = .6 + Math.sin(SO.time * (Cu.t < 3 ? 14 : 5)) * .3;
    if (Cu.t <= 0) {
      const cut = Math.round(P.max * .2); P.max -= cut; P.hp = Math.min(P.hp, P.max); SO.wiCursed++;
      soPop(`☠️ The curse takes hold: −${cut} max health for this fight`, 'bad'); soSnd('x_curse', M, { gap: 100, rate: .7 }); soBurst(new THREE.Vector3(M.x, 1.4, M.z), { tex: 'magic_05', col: '#be4bdb', n: 4, size: 1.6, life: .8, speed: 2 });
      SO.S.remove(Cu.sp); SO.wiCurse = null;
    }
  }
  // Last Breath: under 70% health it charges, hard
  if (ph >= 3 && !SO.over && P.hp < P.max * .7 && (B.state === 'idle' || B.state === 'chase') && SO.time > SO.wiChargeT && !B.queue.length) { SO.wiChargeT = SO.time + 7 / sp; B.queue = ['charge']; B.t = 0; }
}
function wiRot(x, z, r) {
  sbZone(x, z, r, 12, { col: '#3b2a4a', op: .55, alpha: 'scorch_01', grow: .35, maxR: 3.6, puffs: 2, tex: 'smoke_03', pcol: '#5f3dc4', pop: .2, py: .3,
    onIn: (zn, dt) => { const M = SO.me; M.st = Math.max(0, M.st - 22 * dt); M.rest = Math.max(M.rest || 0, .3); if (!SO.wiRotSeen) { SO.wiRotSeen = 1; soPop('🥀 Rot: it drains your stamina', 'bad'); } } });
}
function wiMove(dt, dist, toP, ph, sp) {
  const B = SO.B;
  B.face += soAng(toP - B.face) * Math.min(1, dt * 2.6 * sp);
  if (dist > 3.6) { const v = 1.9 * sp; B.x += Math.sin(B.face) * v * dt; B.z += Math.cos(B.face) * v * dt; B.state = 'chase'; soBossFence(); if ((B.stepT = (B.stepT || 0) - dt) <= 0) { B.stepT = .5 / sp; soSnd('x_step', B, { gap: 200, vol: .6 }); } }
  else B.state = 'idle';
}
function wiWeights(dist, ph) {
  const P = SO.P, w = {};
  w.cleave = dist < 5.2 ? 3.4 : .4; w.drain = (dist > 3 ? 1.6 : .8) * (ph >= 1 ? 1.5 : 1); w.leap = dist > 6 ? 2.6 : .7;
  if (ph >= 1) { w.pulse = dist < 8 ? 1.8 : .9; w.rot = 1.1; w.thorns = dist > 3.5 ? 2.2 : .8; }
  if (ph >= 2 && !SO.wiCurse) w.curse = 1.6;
  if (ph >= 3 && P.hp < P.max * .7) w.charge = 3;
  return w;
}
function wiBegin(a, chain) {
  const B = SO.B, M = SO.me;
  if (a.k === 'cleave' && !chain && !a.faked) { const n = Math.random() < .5 ? 2 : 1; B.queue = n === 2 ? ['cleave2', 'cleave3'] : ['cleave2']; }
  if (a.k === 'charge' || a.k === 'cleave3') a.ang = Math.atan2(M.x - B.x, M.z - B.z);
  if (a.k === 'leap') { a.tx = M.x; a.tz = M.z; }
  if (a.k === 'drain' || a.k === 'curse') soBurst(new THREE.Vector3(B.x, 3, B.z), { tex: 'magic_05', col: '#be4bdb', n: 1, size: 3, life: .6, speed: 0, grow: .5 });
}
function wiTele(a) {
  const B = SO.B, mv = WI_MV[a.k];
  if (a.k === 'cleave' || a.k === 'cleave2') a.tm = sbTele(a, new THREE.CircleGeometry(mv.r, 24, Math.PI / 2 - mv.arc, mv.arc * 2), '#cc5de8', B.x, B.z, B.face + Math.PI);
  else if (a.k === 'cleave3') a.tm = sbTele(a, sbLaneGeo(mv.wid, mv.len, .5), '#cc5de8', B.x, B.z, a.ang + Math.PI);
  else if (a.k === 'charge') a.tm = sbTele(a, sbLaneGeo(mv.wid, 28, 0), '#f03e3e', B.x, B.z, a.ang + Math.PI, .15);
  else if (a.k === 'pulse') a.tm = sbTele(a, new THREE.RingGeometry(1, 1.6, 40), '#cc5de8', B.x, B.z);
  else if (a.k === 'thorns') a.tm = sbTele(a, sbLaneGeo(2.4, 12, 1), '#9c36b5', B.x, B.z, B.face + Math.PI, .14);
}
function wiTeleStep(a, p) {
  const B = SO.B, M = SO.me; if (!a.tm) return; a.tm.material.opacity = .18 + p * .5; a.tm.position.set(B.x, .06, B.z);
  if (a.k === 'cleave' || a.k === 'cleave2') a.tm.rotation.z = B.face + Math.PI;
  if (a.k === 'cleave3') { if (p < .6) a.ang += soAng(Math.atan2(M.x - B.x, M.z - B.z) - a.ang) * .1; B.face = a.ang; a.tm.rotation.z = a.ang + Math.PI; }
  if (a.k === 'thorns') { B.face += soAng(Math.atan2(M.x - B.x, M.z - B.z) - B.face) * .08; a.tm.rotation.z = B.face + Math.PI; }
  if (a.k === 'charge') { if (p < .75) a.ang += soAng(Math.atan2(M.x - B.x, M.z - B.z) - a.ang) * .12; B.face = a.ang; a.tm.rotation.z = a.ang + Math.PI; }
}
function wiStrike(a, ph) {
  const B = SO.B, M = SO.me, mv = WI_MV[a.k], sp = soSpeed();
  if (a.k === 'cleave' || a.k === 'cleave2') {
    if (sbInCone(M.x, M.z, B.x, B.z, B.face, mv.r + .3, mv.arc) && M.y < 1.6) soHurtBy({ ...mv, k: 'cleave' });
    sbArcFx(B.x, B.z, B.face, mv.r, mv.arc, 1.2, '#cc5de8'); sbArcFx(B.x, B.z, B.face, mv.r * .8, mv.arc * .9, .5, '#5f3dc4'); soSnd('x_cleave', B, { gap: 60 }); soSnd('g_swish', B, { gap: 60, rate: .6 });
    // the blade drags purple fire along the ground where it passes
    for (let i = 0; i < 5; i++) { const an = B.face - mv.arc + mv.arc * 2 * i / 4, fx = B.x + Math.sin(an) * mv.r * .85, fz = B.z + Math.cos(an) * mv.r * .85; soBurst(new THREE.Vector3(fx, .3, fz), { tex: 'flame_03', col: '#be4bdb', n: 2, size: 1.1, life: .55, speed: 1.2, grav: -3, up: 1 }); sbScar(fx, fz, 1.4, '#2b1a3a', 3.5, .6); }
    SO.shake = Math.max(SO.shake || 0, .25);
    sbOpen(B.queue.length ? .1 : mv.open);
  }
  else if (a.k === 'cleave3') {
    if (sbInLane(M.x, M.z, B.x, B.z, B.face, mv.wid, mv.len) && M.y < 1.5) soHurtBy({ ...mv, k: 'cleave' });
    const hx = B.x + Math.sin(B.face) * 4, hz = B.z + Math.cos(B.face) * 4; soBoom(hx, hz, '#9775fa', 2.8); soDust(hx, hz, 1.6); soSnd('x_slam', { x: hx, z: hz }, { gap: 60 }); SO.shake = .8; sbScar(hx, hz, 3.2, '#1e1028', 6, .8);
    // the slam splits the ground on down the line: blight erupts stone by stone
    sbErupt(B.x, B.z, B.face, 5, 1.6, .07, e => { soBoom(e.x, e.z, '#be4bdb', 1.3 + e.i * .15); soBurst(new THREE.Vector3(e.x, .2, e.z), { tex: 'dirt_02', col: '#3a2a46', n: 3, size: .55, life: .7, speed: 5, grav: 16, up: 1.4, add: false, op: .95 }); sbScar(e.x, e.z, 1.8, '#1e1028', 5, .75); if (e.i === 2) soSnd('g_crumble', e, { gap: 80 }); });
    B.stuck = .9 / Math.sqrt(sp); sbOpen(mv.open);
  }
  else if (a.k === 'drain') {
    const warm = .7 / Math.sqrt(sp), dur = ph >= 3 ? 3.2 : 2.6, swing = ph >= 3, toP = Math.atan2(M.x - B.x, M.z - B.z);
    SO.wiBeam = sbBeam({ from: () => ({ x: SO.B.x, y: 2.4, z: SO.B.z }), ang: swing ? toP - 1 : toP, track: swing ? 0 : .8 * Math.sqrt(sp), sweep: swing ? 2.4 : 0, swing: swing ? 1 : 0, warm, dur, len: 16, wid: .55, col: '#cc5de8', core: '#f3d9fa',
      touch: (b, dt) => { if ((b.tk = (b.tk || 0) - dt) > 0) return; b.tk = .3; if (sbChip(.03)) sbBossHeal(SO.fhp * .008); soBurst(new THREE.Vector3(SO.me.x, 1.4, SO.me.z), { tex: 'twirl_02', col: '#cc5de8', n: 1, size: 1, life: .4, speed: 0, grow: -.5 }); },
      step: b => { if (!b.swing) b.len = Math.min(16, soDist(SO.B, SO.me) + 1.5); }, end: wiDrainEnd });
    B.state = 'cast'; B.guard = false; B.t = warm + dur; B.draining = 1; soSnd('x_drain', B, { gap: 100 });
    if (swing && !SO.wiSwingSeen) { SO.wiSwingSeen = 1; soPop('💜 The beam sweeps there and back now', 'bad'); }
  }
  else if (a.k === 'leap') {
    const T = 1 / Math.sqrt(sp); B.state = 'air'; B.t = T; B.leap = { fx: B.x, fz: B.z, tx: a.tx, tz: a.tz, T };
    sbMark(a.tx, a.tz, mv.r, T, { col: '#cc5de8', mv: { ...mv }, k: 'leap', onFire: m => { soBoom(m.x, m.z, '#9775fa', 3.4); soDust(m.x, m.z, 2); soSnd('x_slam', m, { gap: 60 }); SO.shake = 1; sbScar(m.x, m.z, 5, '#1e1028', 7, .85);
      // the landing throws out a shockwave of blight: jump it
      SO.rings.push({ x: m.x, z: m.z, r: 1, v: 10, mv: { n: 'Death Leap', d: .2, low: 1, w: .7, k: 'leap' }, m: soRing('#cc5de8'), max: 9 });
      for (let i = 0; i < 6; i++) { const an = i / 6 * 6.28; sbSpike(m.x + Math.sin(an) * 2.2, m.z + Math.cos(an) * 2.2, '#3a2a46', 1.6, .3, { glow: '#5f3dc4', T: 1.3 }); } } });
    soSnd('g_whoosh', B, { gap: 60, rate: .7 }); soDust(B.x, B.z, 1.1);
  }
  else if (a.k === 'pulse') {
    SO.wiPulse.push({ t: 0 }, { t: .55 / Math.sqrt(sp) }, { t: 1.1 / Math.sqrt(sp) }); soBoom(B.x, B.z, '#9775fa', 1.8); SO.shake = .4;
    if (!SO.wiPulseSeen) { SO.wiPulseSeen = 1; soPop('🟣 Blight Pulse: three rings, jump each one', 'bad'); }
    sbOpen(B.queue.length ? .15 : mv.open + .8);
  }
  else if (a.k === 'thorns') {
    // it drives its sword into the ground: thorns of rot burst up in a line towards you, and the blade is stuck
    const ang = B.face; soSnd('x_slam', B, { gap: 60 }); soBoom(B.x + Math.sin(ang) * 1.6, B.z + Math.cos(ang) * 1.6, '#9775fa', 1.6); SO.shake = .5;
    for (let i = 0; i < 7; i++) { const x = B.x + Math.sin(ang) * (2.4 + i * 1.5), z = B.z + Math.cos(ang) * (2.4 + i * 1.5);
      sbMark(x, z, mv.r, (.45 + i * .14) / Math.sqrt(sp), { col: '#9c36b5', mv: { ...mv }, k: 'thorns', onFire: m => { for (let j = 0; j < 3; j++) sbSpike(m.x + (Math.random() - .5) * .9, m.z + (Math.random() - .5) * .9, '#3a2a46', 2.2 + Math.random(), .32, { glow: '#7048e8' }); soSnd('t_root', m, { gap: 70 }); soBurst(new THREE.Vector3(m.x, .2, m.z), { tex: 'dirt_02', col: '#3a2a46', n: 3, size: .5, life: .6, speed: 4, grav: 14, up: 1.2, add: false, op: .95 }); } }); }
    if (!SO.wiThornSeen) { SO.wiThornSeen = 1; soPop('🗡️ Thorns of Rot: get off the line, then hit it while its sword is stuck', 'bad'); }
    B.stuck = 1.4; sbOpen(mv.open);
  }
  else if (a.k === 'rot') { const ba = Math.random() * 6.28; for (let i = 0; i < 3; i++) { const an = ba + i * 2.1; wiRot(M.x + Math.sin(an) * 3, M.z + Math.cos(an) * 3, 1.2); } soSnd('x_rot', M, { gap: 100 }); sbOpen(B.queue.length ? .15 : mv.open); }
  else if (a.k === 'curse') {
    const sp2 = soSprite('magic_05', '#be4bdb', 1.6, .8); SO.S.add(sp2);
    if (SO.wiCurse) SO.S.remove(SO.wiCurse.sp);
    SO.wiCurse = { on: 1, t: 8, sp: sp2 }; soSnd('x_curse', M, { gap: 100 });
    soPop('☠️ Cursed: hit it within 8 s, or lose 20% of your max health', 'bad'); sbCast(.9);
  }
  else if (a.k === 'charge') {
    B.state = 'charge'; B.t = 2.2; B.chg = { ang: a.ang, hit: 0, go: 0 }; B.face = a.ang; soSnd('x_roar', B, { gap: 200, rate: 1.2, vol: .7 });
    if (!SO.wiChargeSeen) { SO.wiChargeSeen = 1; soPop('🐎 Last Breath: under 70% health, it charges. Roll aside', 'bad'); }
  }
  else sbOpen(.3);
}
// after the Life Drain its heart is open
function wiDrainEnd() {
  const B = SO.B; SO.wiBeam = null; B.draining = 0; if (SO.over) return;
  SO.wiHeart = 5; soPop('💜 Its heart is open: hit the glowing heart', 'good'); soSnd('x_heart', B, { gap: 100 });
}
const WI_STATES = {
  // Death Leap: in the air, coming down on your spot
  air: (dt) => {
    const B = SO.B, L = B.leap; if (!L) { B.state = 'idle'; return; } const p = Math.min(1, 1 - B.t / L.T);
    B.x = L.fx + (L.tx - L.fx) * p; B.z = L.fz + (L.tz - L.fz) * p; B.y = Math.sin(p * Math.PI) * 5;
    if (B.t <= 0) { B.y = 0; B.x = L.tx; B.z = L.tz; B.leap = null; soBossFence(); sbOpen(WI_MV.leap.open); }
  },
  charge: (dt) => {
    const B = SO.B, M = SO.me, C = B.chg, v = 16 * Math.sqrt(soSpeed()) * dt;
    B.x += Math.sin(C.ang) * v; B.z += Math.cos(C.ang) * v; C.go += v;
    if ((C.st = (C.st || 0) - dt) <= 0) { C.st = .2; soSnd('x_step', B, { gap: 100, rate: 1.2 }); soDust(B.x, B.z, .7); sbScar(B.x, B.z, 2, '#1e1028', 4, .6); soBurst(new THREE.Vector3(B.x, 2, B.z), { tex: 'smoke_03', col: '#5f3dc4', n: 2, size: 2.2, life: .6, speed: .5, add: false, op: .5 }); }
    if (!C.hit && Math.hypot(M.x - B.x, M.z - B.z) < 2.3 && M.y < 1.6) { C.hit = 1; soHurtBy({ ...WI_MV.charge, k: 'charge' }); }
    if (Math.hypot(B.x, B.z) > SO_ARENA - 1.6 || B.t <= 0 || C.go > 24) { soBossFence(); B.state = 'stumble'; B.t = WI_MV.charge.open / Math.sqrt(soSpeed()); B.guard = false; SO.shake = .6; soSnd('x_slam', B, { gap: 60, rate: .8 }); soDust(B.x, B.z, 1.4); }
  },
  stumble: (dt) => { const B = SO.B; if (B.t <= 0) { B.state = 'idle'; B.t = .2; } },
};
function wiAnim(dt, t) {
  const S = SO.gs, B = SO.B, ph = SO.cine ? 0 : soPhase(); if (!S || !S.play) return;
  sbRigAnim(S, WI_ANIM, dt, t, { sleep: 'Idle_Shield_Loop', walk: 'Walk_Formal_Loop', walkSp: .7, idle: 'Idle_Loop', idleSp: .5,
    states: { air: S2 => S2.play('NinjaJump_Idle_Loop', { fade: .1 }), charge: S2 => S2.play('Sprint_Loop', { fade: .1, speed: 1.2 }), stumble: S2 => S2.play('Crouch_Idle_Loop', { fade: .15 }) } });
  S.root.position.y += B.y || 0;
  S.eyeM.emissive.set(WI_EYE[ph]); S.eyeM.emissiveIntensity = SO.cine && SO.cine.t < WI_CINE.eyes ? 0 : 1.4 + ph * .25;
  // the heart blazes when it's open
  const hk = SO.wiHeart > 0 ? 1 : B.draining ? .6 : 0;
  S.openK = (S.openK || 0) + (hk - (S.openK || 0)) * Math.min(1, dt * 8);
  S.heartM.emissiveIntensity = 1.2 + S.openK * (3 + Math.sin(t * 12) * .6) + Math.sin(t * 3) * .3; S.hglow.intensity = 1 + S.openK * 3; S.heart.scale.setScalar(1 + S.openK * .35 + Math.sin(t * 6) * .06);
  S.rune.emissiveIntensity = 1.4 + (B.state === 'wind' ? 1.5 : 0) + Math.sin(t * 5) * .3;
  for (const L of SO.wiLeaves || []) { L.l.position.x += L.v * dt; L.l.position.y = 1 + Math.sin(t * 1.3 + L.ph) * 1.2 + 1; L.l.rotation.set(t * 2 + L.ph, t * 1.5, 0); if (L.l.position.x > 16) L.l.position.x = -16; }
  sbMoteStep(t, dt); sbFxStep(dt);
}

// ---------- its intro: the dead garden at dusk, leaves blowing; it kneels on its sword where it fell long ago;
// purple fire kindles in the braziers one by one; the slit of its helm lights; it rises, and the grass dies round it ----------
const WI_CINE = { eyes: 3.2, stand: 4.3, roar: 6, title: 6.6, bar: 8.5, back: 9, end: 10 };
function wiCine(C, at) {
  const B = SO.B;
  (SO.torches || []).forEach((tc, i) => { if (at(.5 + i * .4)) soTorchLight(tc); });
  if (at(.4) || at(2.1)) soSnd('x_breath', B, { vol: .7 });
  if (at(WI_CINE.eyes)) { soSnd('g_wake', B, { rate: .75 }); soTorchFlare(.5); }
  if (at(WI_CINE.stand)) { B.state = 'wake'; soSnd('x_step', B, { vol: 1.2 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; SO.wiDead.push({ d: sbDecal(SO.S, B.x + Math.sin(a) * 1.6, B.z + Math.cos(a) * 1.6, 2.2, '#1a1420', .55), t: 9 }); } }
  if (at(WI_CINE.roar)) { B.state = 'roar'; SO.shake = 1.2; soSnd('x_roar', B); soTorchFlare(1.6); SO.rings.push({ x: B.x, z: B.z, r: 1, v: 12, mv: { d: 0 }, m: soRing('#d0bfff'), cine: 1, hit: 1 }); }
  if (at(WI_CINE.title)) { soSnd('g_title', null); SO.shake = Math.max(SO.shake, .3); }
  if (at(WI_CINE.roar + 1.8)) B.state = 'wake';
}
function wiEnd() {
  sbEnd(); SO.wiBeam = null; SO.wiPulse = []; if (SO.wiCurse) { SO.S.remove(SO.wiCurse.sp); SO.wiCurse = null; } if (SO.B) { SO.B.y = 0; SO.B.draining = 0; }
}

SO_DEFS[WI_KEY] = {
  key: WI_KEY, name: 'Withering', title: 'The Withering', lore: 'It feeds on sleep, strength and breath', felled: 'THE WITHERING FELLED',
  ph: WI_PH, br: 1.7, numY: 5.6, hitb: WI_HITB, snd: { die: 'x_roar' },
  tips: 'A knight that drains you. Roll its slow sword combo and hit back after the last blow. Its beam heals it while it\'s on you, so get out of the line, and after every Life Drain its heart is open: hit the glowing heart. Heal with care: healing hurts it for double, but if its beam is on you, it steals the heal. Later, jump the purple rings, keep out of the rot, and hit it within 8 s of a curse. Esc shows the controls.',
  armTxt: '🛡️ Black armour: hits barely bite. Strike after its sword falls, or at its heart after a drain',
  scene: wiScene, start: wiStart, step: sbStep, anim: wiAnim, cine: wiCine, cineT: WI_CINE, cineCam: sbCineCam, end: wiEnd,
  cineEnd: () => { wiPoolsOn(); soPop('💚 Healing hurts it for double, unless its beam is on you', 'good'); },
  hpK: 1.2, shellN: 'Its black plate', shellCol: '#d0bfff',
  open: () => { const B = SO.B; return SO.wiHeart > 0 || B.state === 'down' || B.stag > 0 || B.stuck > 0 || B.state === 'tired' || B.state === 'stumble' || (B.state === 'cast' && !B.draining) || (B.state === 'recover' && !B.guard); },
  crystalOn: () => SO.wiHeart > 0, crystalR: .8,
  onHeal: wiOnHeal,
  onHit: (armour, o) => { if (SO.wiCurse && !o.dot) { SO.S.remove(SO.wiCurse.sp); SO.wiCurse = null; soPop('✨ The curse is broken', 'good'); } },
  tag: open => { const B = SO.B; return (SO.wiHeart > 0 ? ` · heart open ${Math.ceil(SO.wiHeart)} s: hit it` : B.draining ? ' · draining' : B.state === 'stumble' ? ' · stumbling: hit it now' : B.state === 'charge' ? ' · charging!' : B.stuck > 0 ? ' · sword stuck: hit it now' : open ? ' · exposed' : ' · armoured'); },
  chips: () => [SO.wiCurse && `☠️ Cursed: hit it within ${Math.ceil(SO.wiCurse.t)} s`, wiDrainOn() && '💜 Draining you', SO.wiCursed && `☠️ −${SO.wiCursed * 20}% max health`],
  x: {
    MV: WI_MV, weights: wiWeights, fol: { leap: ['cleave'], drain: ['leap'], pulse: ['cleave', 'leap'], rot: ['drain'], thorns: ['leap'] }, feints: { cleave: ['leap', 'drain'] },
    begin: wiBegin, tele: wiTele, teleStep: wiTeleStep, strike: wiStrike, move: wiMove, always: wiAlways, states: WI_STATES, busy: ['air', 'charge'],
    turn: { cleave: 2.2, cleave2: 2.6, drain: 2, curse: 2 }, ringCol: '#d0bfff', tiredSnd: 'x_breath',
    roar: () => { soSnd('x_roar', SO.B); },
    phTxt: ['', '🥀 Rot spreads across the garden; purple rings pulse out', '☠️ Curses: hit it within 8 s of one', '🐎 Last Breath: it charges whenever you\'re under 70%'],
    windSnd: k => ({ thorns: ['x_breath', { vol: .6 }], cleave: ['x_cleave', { vol: .4, rate: .7 }], cleave3: ['x_cleave', { vol: .5, rate: .6 }], drain: ['x_drain', { vol: .4, rate: 1.3 }], leap: ['x_breath', { vol: .6 }], pulse: ['x_pulse', { vol: .5, rate: .7 }], rot: ['x_rot', { vol: .5 }], curse: ['x_curse', { vol: .5, rate: 1.2 }], charge: ['x_roar', { vol: .5, rate: 1.3 }] })[k],
    cam: { h: 4.6, r0: 14, r1: 7.5, a0: .8, sw: 1, y0: 1.4, rf: 5.4, rb: 9.5, yb: 1.1 },
  },
  island: wiIsland,
  testPrep: () => { wiEnd(); SO.wiHeart = 0; SO.wiChargeT = 999; },
  test: () => {
    const r = {}, B = SO.B, M = SO.me, P = SO.P; SO.time = 50; Object.assign(B, { state: 'idle', guard: false, t: 1, stag: 0 }); SO.wiHeart = 0;
    SO.dealt = 0; P.hp = P.max - 50; soHeal(40); r.healingHurtsItDouble = SO.dealt >= 75;
    SO.dealt = 1000; P.hp = P.max - 50; SO.wiBeam = { on: true }; soHeal(40); r.beamStealsTheHeal = P.hp === P.max - 50 && SO.dealt < 1000; SO.wiBeam = null; SO.dealt = 0; P.hp = P.max;
    r.heartShutAtFirst = soD().crystalOn() === false; wiDrainEnd(); r.heartOpensAfterDrain = soD().crystalOn() === true && soOpenNow(); SO.wiHeart = 0;
    const mx = P.max; wiStrike({ k: 'curse' }, 2); SO.wiCurse.t = .01; wiAlways(1 / 60, 2, 1); r.curseTakes20 = P.max === mx - Math.round(mx * .2); P.max = mx; P.hp = mx; SO.wiCursed = 0;
    wiStrike({ k: 'curse' }, 2); soD().onHit(false, {}); r.hittingBreaksTheCurse = !SO.wiCurse;
    sbEnd(); M.st = 100; wiRot(M.x, M.z, 1.5); sbHaz(.3); sbHaz(.3); sbHaz(.3); r.rotDrainsStamina = M.st < 100; sbEnd();
    SO.wiPulsed = 0; wiStrike({ k: 'pulse' }, 1); for (let i = 0; i < 90; i++) wiAlways(1 / 60, 1, 1); r.pulseThreeRings = SO.wiPulsed === 3; r.ringsAreJumpable = !!WI_MV.pulse.low;
    B.state = 'idle'; B.queue = []; SO.wiChargeT = 0; P.hp = P.max * .6; wiAlways(1 / 60, 3, 1); r.chargesUnder70 = B.queue[0] === 'charge';
    B.queue = []; SO.wiChargeT = 0; P.hp = P.max * .8; wiAlways(1 / 60, 3, 1); r.noChargeAbove70 = !B.queue.length; P.hp = P.max;
    B.x = 0; B.z = -6; M.x = 3; M.z = 3; M.y = 0; wiStrike({ k: 'leap', tx: M.x, tz: M.z }, 0); for (let i = 0; i < 80 && B.state === 'air'; i++) { B.t -= 1 / 60; WI_STATES.air(1 / 60); } r.leapLandsOnYou = Math.hypot(B.x - 3, B.z - 3) < .5; sbEnd();
    wiStrike({ k: 'drain' }, 3); r.lastPhaseBeamSweepsBack = !!SO.sb?.beams?.[0]?.swing; sbEnd(); SO.wiBeam = null; B.draining = 0;
    soD().testPrep(); SO.dealt = 0; SO.lastPh = 0; B.state = 'idle'; B.x = 0; B.z = -6; P.hp = P.max; return r;
  },
};

// ---------- the boss island in its week: the Withering kneeling on its sword among dead hedges ----------
function wiIsland(W, g, top, rnd, dead) {
  if (sbIslandWait()) return false;
  const M = (geo, col, x, y, z, p = W, gl) => is3mesh(geo, col, x, y, z, p, gl);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .3, r = 3.6, h = M(is3rock(new THREE.BoxGeometry(1.4, .7, .5, 2, 1, 1), rnd, .15), '#3e3a34', Math.sin(a) * r, top + .35, Math.cos(a) * r); h.rotation.y = a; }
  M(new THREE.BoxGeometry(.6, 1, .6), '#6c675e', 2.4, top + .5, -1.8); M(new THREE.CylinderGeometry(.2, .26, 1.2, 6), '#7c766c', 2.4, top + 1.6, -1.8);
  const S = wiMake(); if (!S) return false;
  S.root.scale.multiplyScalar(.5); S.root.position.set(0, top + .1, -.3); W.add(S.root);
  if (dead) { sbIslandPose(S, true); S.heartM.emissiveIntensity = 0; S.eyeM.emissiveIntensity = 0; S.hglow.intensity = 0; }
  else { S.play('Idle_Shield_Loop', { speed: .3 }); S.update(0); S.hglow.distance = 2; }
  if (typeof biIdle === 'function') biIdle(null, { gs: dead ? null : S, fires: [] });
  return true;
}
