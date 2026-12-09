'use strict';
/* The Midnight Wraith (2.106: the fifth Souls boss, was the Cram Wraith). A tall ghost in torn black robes with
   no legs, floating, a skull face behind a cracked mask, candlelight flickering through its body and burning
   pages swirling round it, in the Forbidden Archive: a towering library at midnight with endless shelves,
   floating candles and chains hanging from the dark. A teleporting fire caster: fragile but slippery, it
   never stands still (see boss-souls/plan.md). You beat it by revealing it, then bursting it down.
   - Burning Pages (fire circles under you that burn on for 3 s), Candle Bolts (slow homing flames: block them),
     Behind You (it vanishes and slashes from behind: its only melee). Crowd it and it blinks away.
   - Hidden: it's see-through and your hits do 25% until it's revealed. Light spells, Focus skills or a perfect
     dodge (or guard) reveal it for 6 s, and while it's revealed every hit lands in full.
   - 70% The Archive Stirs: books fly off the shelves at you in streams; ink scribes chase you and burst.
   - 40% Mind Fog: fog patches that swap left and right; Soul Drain, a beam that heals it while it's on you.
     Behind You comes twice as often.
   - 15% Final Hour: it splits into three (only the one with a shadow is real) and hides again twice as fast. */

const WR_KEY = 'Cram Wraith', WR_SCALE = 2.3;
const WR_MV = {
  pages: { n: 'Burning Pages', w: .7, d: .2, r: 1.6, open: .7, cd: 2.2 },
  bolts: { n: 'Candle Bolts', w: .8, d: .17, open: .8, cd: 2.6, feint: [.05, .1, .15, .2] },
  behind: { n: 'Behind You', w: .45, d: .3, open: 1.1, cd: 4.2 },
  slash: { n: 'Behind You', w: .42, d: .3, r: 3.4, arc: 1.15, open: 1.2, cd: 0 },
  books: { n: 'The Archive Stirs', w: .6, d: .08, open: 1, ph: 1, cd: 5.5 },
  scribes: { n: 'Ink Scribes', w: .6, d: .18, open: .8, ph: 1, cd: 9 },
  fog: { n: 'Mind Fog', w: .7, d: 0, open: .6, ph: 2, cd: 8 },
  drain: { n: 'Soul Drain', w: .9, d: 0, open: 0, ph: 2, cd: 7.5 },
  split: { n: 'Final Hour', w: .8, d: 0, open: .4, ph: 3, cd: 18 },
};
const WR_PH = [{ at: 1, n: 'Midnight', sp: 1.0 }, { at: .7, n: 'The Archive Stirs', sp: 1.08 }, { at: .4, n: 'Mind Fog', sp: 1.16 }, { at: .15, n: 'Final Hour', sp: 1.32 }];
const WR_ANIM = {
  pages: { c: 'Spell_Simple_Shoot', hit: .45, after: 1 }, bolts: { c: 'Spell_Simple_Shoot', hit: .45, after: 1 }, behind: { c: 'Spell_Simple_Enter', hit: .5, after: 1 },
  slash: { c: 'Sword_Regular_A', hit: .42, after: 1.2 }, books: { c: 'Spell_Simple_Enter', hit: .5, after: .8 }, scribes: { c: 'OverhandThrow', hit: .5, after: 1.1 },
  fog: { c: 'Spell_Simple_Enter', hit: .5, after: .8 }, drain: { c: 'Spell_Simple_Shoot', hit: .45, after: .5 }, split: { c: 'Spell_Simple_Enter', hit: .5, after: .8 },
};
const WR_HITB = [['pelvis', 1.0], ['spine_02', 1.0], ['spine_03', 1.05], ['Head', .6], ['upperarm_l', .45], ['upperarm_r', .45], ['lowerarm_l', .45], ['lowerarm_r', .45], ['hand_l', .45], ['hand_r', .45]];
const WR_EYE = ['#ffb347', '#ff922b', '#ff6b3d', '#ff4d4d'];
const wrHid = () => !(SO.wrRev > 0);

// ---------- the body ----------
function wrMake() {
  return sbRig(WR_SCALE, 'wraith', C => {
    const { wpos, off, mat, seg, fix, K, rnd, bone } = C;
    const robe = mat('#1c1624', { side: THREE.DoubleSide, roughness: 1, emissive: '#2a1a3a', emissiveIntensity: .6 }), robe2 = mat('#2b2033', { side: THREE.DoubleSide, roughness: 1, emissive: '#3a1f1a', emissiveIntensity: .5 }), boneM = mat('#d9cfb8', { roughness: .7 }), mask = mat('#ece4d0', { roughness: .5 });
    const eyeM = mat(WR_EYE[0], { emissive: WR_EYE[0], emissiveIntensity: 2.4 }), flameM = mat('#ffb347', { emissive: '#ff922b', emissiveIntensity: 1.6 });
    // torn cloth: an open tube whose lower rim is ragged
    const rag = (bn, a, b, r0, r1, m, sides = 14, tear = .25) => {
      const len = a.distanceTo(b), g = new THREE.CylinderGeometry(r0 * K, r1 * K, len, sides, 4, true), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -len * .3) { const k = (-y - len * .3) / (len * .7); p.setY(i, y + rnd() * tear * K * k); p.setX(i, p.getX(i) * (1 + (rnd() - .5) * .2)); p.setZ(i, p.getZ(i) * (1 + (rnd() - .5) * .2)); } }
      g.computeVertexNormals(); const me = new THREE.Mesh(g, m); me.position.copy(a).lerp(b, .5); me.quaternion.setFromUnitVectors(C.up, a.clone().sub(b).normalize()); return fix(bn, me);
    };
    const neck = wpos('neck_01'), s3 = wpos('spine_03'), pel = wpos('pelvis');
    rag('spine_03', neck.clone().add(off(0, .02, 0)), pel, .1, .2, robe, 14, .05);
    rag('pelvis', pel.clone().add(off(0, .08, 0)), pel.clone().add(off(0, -.95, -.05)), .19, .36, robe, 16, .5);
    rag('pelvis', pel.clone().add(off(0, 0, .02)), pel.clone().add(off(0, -.75, .04)), .17, .3, robe2, 12, .45);
    for (const s of ['l', 'r']) {
      rag('upperarm_' + s, wpos('upperarm_' + s), wpos('lowerarm_' + s), .07, .08, robe, 10, .02);
      rag('lowerarm_' + s, wpos('lowerarm_' + s), wpos('hand_' + s).lerp(wpos('lowerarm_' + s), -.15), .08, .15, robe, 10, .2);
      // bony claws
      const h = wpos('hand_' + s), q = new THREE.Quaternion(); bone('hand_' + s).getWorldQuaternion(q); const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
      for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.012 * K, .2 * K, 4), boneM); f.position.copy(h).addScaledVector(dir, .1 * K).add(off((i - 1.5) * .025, 0, 0)); f.quaternion.setFromUnitVectors(C.up, dir); fix('hand_' + s, f); }
    }
    // the hood, the skull and the cracked mask
    const hd = wpos('Head');
    const hood = new THREE.Mesh(new THREE.SphereGeometry(.17 * K, 14, 10, Math.PI * .72, Math.PI * 1.56, 0, Math.PI * .72), robe); hood.position.copy(hd).add(off(0, .1, -.01)); hood.scale.set(1, 1.25, 1.1); fix('Head', hood);
    const cowl = new THREE.Mesh(new THREE.ConeGeometry(.08 * K, .2 * K, 8), robe); cowl.position.copy(hd).add(off(0, .3, -.08)); cowl.rotation.x = -.6; fix('Head', cowl);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(.11 * K, 12, 10), boneM); skull.position.copy(hd).add(off(0, .09, .03)); skull.scale.set(.9, 1.1, .95); fix('Head', skull);
    const mk = new THREE.Mesh(new THREE.SphereGeometry(.105 * K, 14, 10, -Math.PI * .5, Math.PI, 0, Math.PI * .8), mask); mk.position.copy(hd).add(off(0, .1, .06)); mk.scale.set(.95, 1.15, .55); fix('Head', mk);
    const crack = new THREE.Mesh(new THREE.BoxGeometry(.006 * K, .16 * K, .01 * K), mat('#120c10')); crack.position.copy(hd).add(off(.03, .12, .115)); crack.rotation.z = .4; fix('Head', crack);
    const crack2 = crack.clone(); crack2.position.copy(hd).add(off(.055, .06, .11)); crack2.rotation.z = -.5; crack2.scale.y = .5; fix('Head', crack2);
    const eyes = [];
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.018 * K, 8, 6), eyeM); e.position.copy(hd).add(off(s * .038, .12, .115)); fix('Head', e); eyes.push(e); }
    // candlelight in its chest
    const heart = new THREE.Mesh(new THREE.SphereGeometry(.05 * K, 8, 6), flameM); heart.position.copy(s3).add(off(0, -.05, .02)); fix('spine_03', heart);
    const glow = new THREE.PointLight('#ffa94d', 1.4, 3 * K, 2); glow.position.copy(heart.position); bone('spine_03').attach(glow);
    // a ragged hem of chain on its waist
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, l = new THREE.Mesh(new THREE.TorusGeometry(.025 * K, .006 * K, 4, 8), mat('#5c5560', { metalness: .6, roughness: .4 })); l.position.copy(pel).add(off(Math.cos(a) * .19, -.05 - (i % 2) * .03, Math.sin(a) * .19)); l.rotation.y = a; fix('pelvis', l); }
    return { eyes, eyeM, heart, flameM, glow, cm: flameM };
  });
}
// how see-through it is: hidden it's a smear of shadow and candlelight, revealed it's solid
function wrAlpha(S, k) {
  if (S.alphaK === k) return; S.alphaK = k;
  for (const m of S.mats) { m.transparent = k < .99; m.opacity = k; m.depthWrite = k > .6; }
}

// ---------- the arena: the Forbidden Archive ----------
function wrSpines(rnd) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#120c0a'; x.fillRect(0, 0, 512, 64);
  const cols = ['#5c1f1f', '#3b2a1a', '#1f3b2f', '#2b2148', '#6b4a1f', '#3a1a2a', '#4a3a28', '#22304a'];
  for (let p = 2; p < 510;) { const w = 6 + Math.floor(rnd() * 12), h = 40 + rnd() * 22; x.fillStyle = cols[Math.floor(rnd() * cols.length)]; x.fillRect(p, 64 - h, w, h); x.fillStyle = 'rgba(214,180,110,.5)'; x.fillRect(p + 1, 64 - h + 6, w - 2, 2); x.fillRect(p + 1, 64 - 10, w - 2, 1); p += w + (rnd() < .1 ? 6 : 1); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; return t;
}
function wrScene(S, low) {
  sbLights(S, low, { bg: '#06040a', fog: '#100a18', dens: .024, sky: '#7c6a9a', ground: '#1a1008', hemi: .75, key: '#ffd8a8', keyI: .8, keyAt: [5, 28, 6] });
  const W = new THREE.Group(); S.add(W); const rnd = seeded('forbidden-archive'), m = (geo, col, x, y, z, glow) => is3mesh(geo, col, x, y, z, W, glow);
  const fl = m(new THREE.CylinderGeometry(19, 19.5, .6, 48), '#2a2027', 0, -.3, 0); fl.receiveShadow = true;
  // an inlaid floor: rings of brass and a star of old stone
  for (const [r0, r1] of [[5.6, 5.9], [9.2, 9.4], [12.6, 13]]) { const g = m(new THREE.RingGeometry(r0, r1, 72), '#6b5a3a', 0, .012, 0); g.rotation.x = -Math.PI / 2; g.castShadow = false; g.receiveShadow = true; }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = m(new THREE.BoxGeometry(.12, .02, 7), '#5a4a30', Math.sin(a) * 9.1, .015, Math.cos(a) * 9.1); b.rotation.y = a; b.castShadow = false; }
  for (let i = 0; i < 12; i++) sbDecal(W, (rnd() - .5) * 22, (rnd() - .5) * 22, 1.5 + rnd() * 3, '#0e0a10', .5);
  // the shelves: a towering ring of bookcases climbing into the dark
  const spines = wrSpines(rnd);
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2, r = 16.6, g = new THREE.Group(); g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); g.rotation.y = a + Math.PI; W.add(g);
    is3mesh(new THREE.BoxGeometry(5.6, 24, .6), '#2a1d14', 0, 12, -.4, g);
    for (const s of [-1, 1]) is3mesh(new THREE.BoxGeometry(.3, 24, 1.3), '#3a2a1e', s * 2.8, 12, 0, g);
    for (let j = 0; j < 10; j++) {
      is3mesh(new THREE.BoxGeometry(5.6, .14, 1.3), '#3a2a1e', 0, .6 + j * 2.2, 0, g);
      const t = spines.clone(); t.needsUpdate = true; t.repeat.set(.55, 1); t.offset.set(rnd(), 0);
      const row = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 1.9), new THREE.MeshStandardMaterial({ map: t, roughness: .9 })); row.position.set(0, .67 + j * 2.2 + .95, .3); g.add(row);
    }
    // a ladder here and there
    if (i % 4 === 1) for (const s of [-1, 1]) { const l = is3mesh(new THREE.BoxGeometry(.08, 9, .08), '#4a3828', 1.2 + s * .35, 4.5, .8, g); l.rotation.x = -.12; }
  }
  // chains hanging from the dark
  for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, r = 6 + rnd() * 9, x = Math.sin(a) * r, z = Math.cos(a) * r, y0 = 9 + rnd() * 7; m(new THREE.CylinderGeometry(.05, .05, 30 - y0, 4), '#3a3640', x, y0 + (30 - y0) / 2, z).castShadow = false; m(new THREE.TorusGeometry(.35, .07, 5, 10), '#4a4650', x, y0 - .3, z).castShadow = false; }
  // stacks of books and a lectern
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 11 + rnd() * 3, x = Math.sin(a) * r, z = Math.cos(a) * r; for (let j = 0; j < 2 + Math.floor(rnd() * 4); j++) { const b = m(new THREE.BoxGeometry(.7, .16, .5), ['#5c1f1f', '#2b2148', '#3b2a1a', '#1f3b2f'][j % 4], x, .08 + j * .16, z); b.rotation.y = rnd() * 6; } }
  const lec = m(new THREE.CylinderGeometry(.2, .35, 1.2, 6), '#3a2a1e', 0, .6, 11); m(new THREE.BoxGeometry(1, .1, .7), '#3a2a1e', 0, 1.25, 11).rotation.x = -.4; void lec;
  // 2.107: three great reading tables to fight from (jump up), and spilled ink and fallen candles on the floor
  for (const [x, z, rot] of [[-8.4, 3.2, .3], [8.6, 2.4, -.4], [.6, 9.4, 1.5]]) { sbLedge(W, { x, z, w: 2.4, d: 3.8, rot, h: 1.0 }, '#3a2a1e', '#4e3622', rnd); const g = SO.terr[SO.terr.length - 1].g; for (let j = 0; j < 3; j++) { const b = is3mesh(new THREE.BoxGeometry(.6, .12, .45), ['#5c1f1f', '#2b2148', '#1f3b2f'][j], (rnd() - .5) * 1.4, 1.08 + j * .12, (rnd() - .5) * 2, g); b.rotation.y = rnd(); } }
  SO.wrSpill = [[-4.6, -2.5, 'ink'], [4.2, -3.8, 'fire'], [-2.5, 6.5, 'fire'], [5, 7.5, 'ink']];
  // floating candles, bobbing in the dark
  SO.wrCandles = [];
  for (let i = 0; i < (low ? 16 : 34); i++) {
    const a = rnd() * 6.28, r = 4 + rnd() * 12, y = 3 + rnd() * 6, g = new THREE.Group(); g.position.set(Math.sin(a) * r, y, Math.cos(a) * r); S.add(g);
    const h = .25 + rnd() * .3; g.add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, h, 6), new THREE.MeshStandardMaterial({ color: '#efe6cf', roughness: .6 })));
    const f = soSprite('flame_03', '#ffb347', .3, .9); f.position.y = h / 2 + .1; g.add(f); const gl = soSprite('light_01', '#ffa94d', 1.1, .25); gl.position.y = h / 2 + .1; g.add(gl);
    SO.wrCandles.push({ g, y, ph: rnd() * 9 });
  }
  // candelabras round the hall (lit one by one in the intro)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .5, r = 13.8, x = Math.cos(a) * r, z = Math.sin(a) * r; m(new THREE.CylinderGeometry(.08, .3, 2, 6), '#5a4a30', x, 1, z); m(new THREE.CylinderGeometry(.3, .1, .2, 8), '#6b5a3a', x, 2.05, z); sbFire(W, x, 2.2, z, { k: .45, col: '#ffb347', core: '#fff3bf', lcol: '#ffa94d' }); }
  sbMist(low ? 6 : 12, '#2b2140', { size: 9, op: .1, r: 12, y: .2 });
  sbMotes(low ? 14 : 40, '#ffc078', { size: .07, y0: .5, y1: 7, drift: .15 });
  // its shadow: the one thing a copy can't fake
  SO.wrBlob = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .55, depthWrite: false, alphaMap: soTex('circle_05') }));
  SO.wrBlob.rotation.x = -Math.PI / 2; SO.wrBlob.position.y = .04; SO.wrBlob.renderOrder = 1; S.add(SO.wrBlob);
  SO.wrPageG = new THREE.Group(); S.add(SO.wrPageG); SO.wrPages = [];
  const pm = new THREE.MeshBasicMaterial({ color: '#ffe8b0', side: THREE.DoubleSide, transparent: true, opacity: .9 });
  for (let i = 0; i < (low ? 6 : 12); i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.32, .42), pm); const f = soSprite('flame_03', '#ff922b', .4, .8); f.position.y = .15; p.add(f); SO.wrPageG.add(p); SO.wrPages.push({ p, a: i / 12 * 6.28, r: 1.4 + (i % 3) * .4, y: 1 + (i % 4) * .7, v: .9 + (i % 5) * .15 }); }
  SO.gs = wrMake(); if (SO.gs) { SO.gol = SO.gs; S.add(SO.gs.root); } else { SO.gol = soGolem(); S.add(SO.gol.root); }
}

// ---------- the fight ----------
function wrSpillOn() {
  for (const [x, z, k] of SO.wrSpill || []) {
    if (k === 'ink') sbPool(x, z, 1.8, { col: '#0a0612', op: .75, puffs: 0, chip: 0, onIn: () => { SO.me.slow = Math.max(SO.me.slow || 0, .3); SO.me.ink = Math.max(SO.me.ink || 0, .6); if (!SO.wrInkSeen) { SO.wrInkSeen = 1; soPop('🖋️ Spilled ink: it slows you and clouds your eyes', 'bad'); } } });
    else { sbPool(x, z, 1.4, { col: '#3a1a08', op: .5, puffs: 2, tex: 'flame_03', pcol: '#ff922b', pop: .5, py: .4, glow: 1, chip: .02, tick: .4, onIn: () => { if (!SO.wrFireSeen) { SO.wrFireSeen = 1; soPop('🔥 Fallen candles: the floor burns there. The tables are high ground', 'bad'); } } }); }
  }
}
function wrStart() {
  Object.assign(SO.B, { x: 0, z: -6, face: 0, state: 'sleep' });
  SO.wrRev = 0; SO.wrPerf = 0; SO.wrBooks = []; SO.wrScribes = []; SO.wrCopies = []; SO.wrBookT = 4; SO.wrFogT = 6; SO.wrBlinkT = 0; SO.wrDrain = null; SO.wrCid = 0;
}
// revealed: 6 s of full hits (3 s in the Final Hour)
function wrReveal(why) {
  const was = SO.wrRev > 0; SO.wrRev = soPhase() >= 3 ? 3 : 6;
  if (!was) { soPop(`🕯️ Revealed${why ? ' by ' + why : ''}: every hit lands now`, 'good'); soSnd('w_reveal', SO.B, { gap: 200 }); soBurst(new THREE.Vector3(SO.B.x, 2.6, SO.B.z), { tex: 'light_01', col: '#ffe8b0', n: 1, size: 5, life: .5, speed: 0, grow: 1 }); }
}
const wrLights = sk => sk && (sk.t === 'light' || sk.st === 'foc');
function wrAlways(dt, ph, sp) {
  const B = SO.B, M = SO.me;
  if (SO.wrRev > 0) { SO.wrRev -= dt; if (SO.wrRev <= 0 && !SO.over && B.state !== 'sleep') { soPop('👻 It fades from sight again', 'bad'); soSnd('w_vanish', B, { gap: 200, vol: .5 }); } }
  // a perfect dodge or guard catches it out
  const pf = SO.stats.perfect + SO.stats.guards; if (pf > SO.wrPerf) { SO.wrPerf = pf; if (B.state !== 'sleep') wrReveal('a perfect dodge'); }
  // the Archive Stirs: streams of books off the shelves
  if (ph >= 1 && !SO.over && B.state !== 'sleep' && (SO.wrBookT -= dt) <= 0) { SO.wrBookT = 7.5 / sp; wrStream(); }
  SO.wrBooks = SO.wrBooks.filter(s => { s.t -= dt; if (s.t > 0) return true; s.t = .2 / Math.sqrt(sp); s.n--; wrBook(s); return s.n > 0; });
  // ink scribes chase you
  SO.wrScribes = SO.wrScribes.filter(s => {
    s.life -= dt; const d = Math.hypot(M.x - s.x, M.z - s.z);
    if (s.fuse == null) { const v = 3.3 * Math.sqrt(sp) * dt, a = Math.atan2(M.x - s.x, M.z - s.z); s.x += Math.sin(a) * v; s.z += Math.cos(a) * v; s.m.rotation.y = a; if (d < 2 || s.life <= 0) { s.fuse = .65; soSnd('w_ink', s, { gap: 80, rate: 1.4, vol: .6 }); } }
    else { s.fuse -= dt; s.m.scale.setScalar(1 + (.65 - s.fuse) * .9); s.body.material.emissive.set(Math.sin(SO.time * 40) > 0 ? '#6741d9' : '#000000'); if (s.fuse <= 0) { wrScribeBoom(s, false); return false; } }
    s.m.position.set(s.x, .45 + Math.abs(Math.sin(SO.time * 9 + s.ph)) * .25, s.z);
    if (Math.random() < dt * 8) soBurst(new THREE.Vector3(s.x, .3, s.z), { tex: 'circle_05', col: '#1a1030', n: 1, size: .3, life: .6, speed: .3, add: false, op: .8 });
    return true;
  });
  // Mind Fog drifts in
  if (ph >= 2 && !SO.over && B.state !== 'sleep' && (SO.wrFogT -= dt) <= 0) { SO.wrFogT = 11 / sp; const a = Math.random() * 6.28; wrFog(M.x + Math.sin(a) * 7, M.z + Math.cos(a) * 7, -Math.sin(a) * .6, -Math.cos(a) * .6); }
  // a stagger breaks the Soul Drain
  if (SO.wrDrain && B.stag > 0) { SO.wrDrain.t = SO.wrDrain.warm + SO.wrDrain.dur; SO.wrDrain = null; soPop('💥 The drain is broken', 'good'); }
  // the copies of the Final Hour throw their own flames
  SO.wrCopies = SO.wrCopies.filter(c => {
    c.t -= dt; c.face = Math.atan2(M.x - c.x, M.z - c.z);
    if ((c.shot -= dt) <= 0 && c.t > 1) { c.shot = (3.2 + Math.random()) / sp; wrBolt(c.x, c.z, c.face, .1, 1); }
    if (c.t > 0 && !SO.over) return true; wrPop(c, true); return false;
  });
}
// a stream of books flies off a shelf at you
function wrStream(n, from) {
  const M = SO.me, a = from ?? Math.atan2(M.x, M.z) + (Math.random() - .5) * 2.2, x = Math.sin(a) * 15.5, z = Math.cos(a) * 15.5;
  SO.wrBooks.push({ x, z, y: 2 + Math.random() * 4, n: n || 5 + Math.min(2, soPhase()), t: .6 });
  soBurst(new THREE.Vector3(x, 3, z), { tex: 'smoke_03', col: '#6b5a3a', n: 4, size: 1.6, life: .8, speed: 1.5, add: false, op: .5 });
  soSnd('w_book', { x, z }, { gap: 100, vol: 1.2 });
  if (!SO.wrBookSeen) { SO.wrBookSeen = 1; soPop('📚 Books fly off the shelves at you: step out of their line', 'bad'); }
}
function wrBook(s) {
  const M = SO.me, g = new THREE.Group(), col = ['#5c1f1f', '#2b2148', '#3b2a1a', '#1f3b2f', '#6b4a1f'][Math.floor(Math.random() * 5)];
  g.add(new THREE.Mesh(new THREE.BoxGeometry(.55, .16, .42), new THREE.MeshStandardMaterial({ color: col, roughness: .8 })));
  const pg = new THREE.Mesh(new THREE.BoxGeometry(.5, .12, .44), new THREE.MeshStandardMaterial({ color: '#efe6cf' })); pg.position.x = .04; g.add(pg);
  const t = Math.hypot(M.x - s.x, M.z - s.z) / 11;
  sbShot(s.x, s.y, s.z, M.x + M.vx * t * .5, 1.1, M.z + M.vz * t * .5, { v: 11, life: 3, r: .75, mesh: g, spin: 9, mv: { ...WR_MV.books, k: 'books' }, trail: { tex: 'smoke_03', col: '#efe6cf', n: 1, size: .3, life: .3, speed: .1, add: false, op: .35 }, boom: { tex: 'smoke_03', col: '#efe6cf', n: 3, size: .5, life: .4, speed: 2, add: false, op: .6 } });
  soSnd('g_whoosh', s, { gap: 60, rate: 1.4, vol: .5 });
}
// a candle flame: slow, homing, can be blocked
function wrBolt(x, z, face, d = WR_MV.bolts.d, home = .9, y = 3) {
  const M = SO.me;
  return sbShot(x + Math.sin(face) * .8, y, z + Math.cos(face) * .8, M.x, 1.2, M.z, { v: 6.2, life: 5, r: .75, home, col: '#ffb347', size: 1.1, tex: 'flame_03', mv: { n: 'Candle Bolt', d, k: 'bolts' },
    trail: { tex: 'flame_03', col: '#ff922b', n: 1, size: .5, life: .35, speed: .2, op: .8 }, boom: { tex: 'flare_01', col: '#ffb347', n: 2, size: 1.2, life: .3, speed: 1 } });
}
function wrPageFire(m, hit) {
  soBurst(new THREE.Vector3(m.x, .3, m.z), { tex: 'flame_03', col: '#ff922b', n: 5, size: 1.4, life: .5, speed: 2, up: 1 }); soSnd('w_fire', m, { gap: 60 });
  sbZone(m.x, m.z, m.r * .95, 3, { col: '#ff6b1a', op: .22, alpha: 'scorch_01', puffs: 3, tex: 'flame_03', pcol: '#ff922b', pop: .7, py: .5, glow: 1, chip: .03, tick: .5, first: .3,
    onIn: () => { if (!SO.wrBurnSeen) { SO.wrBurnSeen = 1; soPop('🔥 The pages burn on for 3 s: get out', 'bad'); } } });
  void hit;
}
function wrFog(x, z, vx = 0, vz = 0) {
  return sbZone(x, z, 2.7, 9, { col: '#adb5bd', op: .13, vx, vz, puffs: 5, tex: 'smoke_03', pcol: '#ced4da', pop: .38, py: 1, h: 2.5,
    onIn: () => { const M = SO.me; M.swap = Math.max(M.swap || 0, .8); if (!SO.wrFogSeen) { SO.wrFogSeen = 1; soPop('🔀 Mind Fog: left and right are swapped inside it', 'bad'); } } });
}
function wrScribe(x, z) {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(.38, 12, 10), new THREE.MeshStandardMaterial({ color: '#120c1c', roughness: .3, metalness: .2, emissive: '#000000' }));
  body.scale.y = 1.15; g.add(body);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.06, 6, 5), new THREE.MeshBasicMaterial({ color: '#e5dbff' })); e.position.set(s * .13, .12, .32); g.add(e); }
  const q = new THREE.Mesh(new THREE.ConeGeometry(.05, .7, 5), new THREE.MeshStandardMaterial({ color: '#efe6cf' })); q.position.set(.3, .45, 0); q.rotation.z = -.5; g.add(q);
  g.position.set(x, .5, z); SO.S.add(g);
  SO.wrScribes.push({ m: g, body, x, z, life: 7, ph: Math.random() * 9 });
}
function wrScribeBoom(s, popped) {
  const M = SO.me;
  soBurst(new THREE.Vector3(s.x, .6, s.z), { tex: 'smoke_03', col: '#1a1030', n: 7, size: 1.6, life: .8, speed: 4, add: false, op: .85 }); soSnd('w_ink', s, { gap: 40 });
  if (!popped && Math.hypot(M.x - s.x, M.z - s.z) < 1.9 && soHurtBy({ ...WR_MV.scribes, k: 'scribes', x: s.x, z: s.z })) { M.ink = Math.max(M.ink || 0, 3.5); soPop('🖋️ Inked: you can barely see', 'bad'); }
  if (popped) soPop('🖋️ Scribe popped', 'good');
  sbKill(s.m); SO.wrScribes = SO.wrScribes.filter(o => o !== s);
}
// the Final Hour: two false copies; only the real one casts a shadow
function wrSplit() {
  const B = SO.B, M = SO.me, base = Math.atan2(B.x - M.x, B.z - M.z), d = Math.max(6, Math.min(8, soDist(B, M)));
  const spots = [0, 1, 2].map(i => { const a = base + i * Math.PI * 2 / 3; return sbClamp(M.x + Math.sin(a) * d, M.z + Math.cos(a) * d, SO_ARENA - 1.5); });
  spots.sort(() => Math.random() - .5);
  soBurst(new THREE.Vector3(B.x, 2.4, B.z), { tex: 'smoke_03', col: '#3b2f4a', n: 8, size: 2, life: .7, speed: 4, add: false, op: .7 });
  B.x = spots[0][0]; B.z = spots[0][1];
  for (let i = 1; i < 3; i++) {
    const S = wrMake(); if (!S) continue; S.root.traverse(o => { if (o.isMesh) o.castShadow = false; }); S.glow.castShadow = false; SO.S.add(S.root);
    S.play('Spell_Simple_Idle_Loop', { speed: .8 + Math.random() * .3 });
    SO.wrCopies.push({ id: SO.wrCid++, S, x: spots[i][0], z: spots[i][1], face: 0, t: 16, shot: 1 + i * .8 });
    soBurst(new THREE.Vector3(spots[i][0], 2.4, spots[i][1]), { tex: 'smoke_03', col: '#3b2f4a', n: 6, size: 2, life: .7, speed: 3, add: false, op: .7 });
  }
  soSnd('w_laugh', B, { gap: 200 });
  if (!SO.wrSplitSeen) { SO.wrSplitSeen = 1; soPop('👥 Three of them: only the real one casts a shadow', 'bad'); }
}
function wrPop(c, quiet) {
  soBurst(new THREE.Vector3(c.x, 2.4, c.z), { tex: 'smoke_03', col: '#6c5a8a', n: 7, size: 1.8, life: .7, speed: 3, add: false, op: .7 });
  if (!quiet) { soSnd('w_vanish', c, { gap: 60 }); soPop('👻 A false copy: it melts away', 'good'); }
  c.S.dispose(); SO.wrCopies = SO.wrCopies.filter(o => o !== c);
}
// how it gets about: it drifts round you at a distance and blinks away when you crowd it
function wrMove(dt, dist, toP, ph, sp) {
  const B = SO.B, M = SO.me;
  B.face += soAng(toP - B.face) * Math.min(1, dt * 4 * sp);
  if (dist < 3.4 && SO.time > SO.wrBlinkT) { SO.wrBlinkT = SO.time + 3.2 / sp; wrVanish('blink', .3); return; }
  const want = 7.5, side = Math.sin(SO.time * .4) > 0 ? 1 : -1, ra = Math.atan2(B.x - M.x, B.z - M.z) + side * .35 * dt * sp, rr = dist + (want - dist) * Math.min(1, dt * 1.2);
  B.x = M.x + Math.sin(ra) * rr; B.z = M.z + Math.cos(ra) * rr; soBossFence(); B.state = 'idle';
}
function wrVanish(next, t) {
  const B = SO.B; B.state = 'air'; B.next = next; B.t = t / Math.sqrt(soSpeed()); B.queue = next === 'behind' ? B.queue : [];
  soBurst(new THREE.Vector3(B.x, 2.4, B.z), { tex: 'smoke_03', col: '#2b2140', n: 7, size: 2, life: .6, speed: 3, add: false, op: .8 }); soBurst(new THREE.Vector3(B.x, 2.4, B.z), { tex: 'flame_03', col: '#ff922b', n: 4, size: .8, life: .5, speed: 4 });
  soSnd('w_vanish', B, { gap: 80 });
}
function wrWeights(dist, ph) {
  const w = {}; w.pages = 2.4; w.bolts = dist > 4 ? 2.6 : 1; w.behind = (dist > 5 ? 1.6 : .8) * (ph >= 2 ? 2 : 1);
  if (ph >= 1) { w.books = 1.5; w.scribes = SO.wrScribes.length ? 0 : 1.4; }
  if (ph >= 2) { w.fog = 1.2; w.drain = 1.6; }
  if (ph >= 3 && !SO.wrCopies.length) w.split = 6;
  return w;
}
function wrBegin(a) {
  const B = SO.B, ph = soPhase();
  if (a.k === 'behind' && ph >= 2) B.cool.behind = SO.time + 2.1 / soSpeed();
  if (a.k === 'bolts' || a.k === 'drain') soBurst(new THREE.Vector3(B.x, 3, B.z), { tex: 'flare_01', col: a.k === 'drain' ? '#96f2d7' : '#ffb347', n: 1, size: 2.4, life: .6, speed: 0, grow: .5 });
}
function wrTele(a) {
  const B = SO.B, mv = WR_MV[a.k];
  if (a.k === 'slash') a.tm = sbTele(a, new THREE.CircleGeometry(mv.r, 24, Math.PI / 2 - mv.arc, mv.arc * 2), '#ff922b', B.x, B.z, B.face + Math.PI);
}
function wrTeleStep(a, p) { const B = SO.B; if (!a.tm) return; a.tm.material.opacity = .2 + p * .5; a.tm.position.set(B.x, .06, B.z); a.tm.rotation.z = B.face + Math.PI; }
function wrStrike(a, ph) {
  const B = SO.B, M = SO.me, mv = WR_MV[a.k], sp = soSpeed();
  if (a.k === 'pages') {
    const n = [1, 2, 3, 3][ph];
    for (let i = 0; i < n; i++) { const lead = .35 + i * .45, j = i ? 1.6 : 0, ja = Math.random() * 6.28; sbMark(M.x + M.vx * lead + Math.sin(ja) * j, M.z + M.vz * lead + Math.cos(ja) * j, mv.r, (.85 + i * .3) / Math.sqrt(sp), { col: '#ff922b', mv: { ...mv }, k: 'pages', onFire: wrPageFire }); }
    for (let i = 0; i < 4; i++) soBurst(new THREE.Vector3(M.x, 6, M.z), { tex: 'flame_03', col: '#ffb347', n: 1, size: .5, life: .9, speed: 1.5, grav: -3, op: .8 });
    soSnd('w_fire', B, { gap: 80, rate: 1.2, vol: .6 }); sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'bolts') {
    const n = [3, 3, 4, 5][ph], home = ph >= 3 ? 1.2 : .9;
    for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * .35; wrBolt(B.x, B.z, B.face + off, mv.d, home, 2.6 + (i % 2) * .6).d.applyAxisAngle(new THREE.Vector3(0, 1, 0), off * .6); }
    soSnd('w_bolt', B, { gap: 80 }); sbCast(.75);
  }
  else if (a.k === 'behind') wrVanish('behind', .55);
  else if (a.k === 'slash') {
    if (sbInCone(M.x, M.z, B.x, B.z, B.face, mv.r + .4, mv.arc) && M.y < 1.6) soHurtBy({ ...mv, k: 'slash' });
    sbArcFx(B.x, B.z, B.face, mv.r, mv.arc, 1.3, '#ffb347'); soSnd('w_slash', B, { gap: 60 }); soSnd('g_swish', B, { gap: 60, rate: .7 });
    sbOpen(B.queue.length ? .2 : mv.open);
  }
  else if (a.k === 'books') { const base = Math.atan2(M.x, M.z); wrStream(6, base + 1.1); wrStream(6, base - 1.1); sbCast(1.3); }
  else if (a.k === 'scribes') {
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; wrScribe(B.x + Math.sin(B.face + s * 1.2) * 1.6, B.z + Math.cos(B.face + s * 1.2) * 1.6); }
    soSnd('w_ink', B, { gap: 80, rate: .8 }); if (!SO.wrScribeSeen) { SO.wrScribeSeen = 1; soPop('🖋️ Ink scribes: they chase you and burst (hit them first)', 'bad'); }
    sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'fog') {
    const ba = Math.random() * 6.28; for (let i = 0; i < 3; i++) { const an = ba + i * 2.1; wrFog(M.x + Math.sin(an) * 3.4, M.z + Math.cos(an) * 3.4, -Math.sin(an) * .25, -Math.cos(an) * .25); }
    soSnd('w_drain', B, { gap: 100, rate: .7, vol: .5 }); sbOpen(B.queue.length ? .15 : mv.open);
  }
  else if (a.k === 'drain') {
    const warm = .8 / Math.sqrt(sp), dur = 2.8;
    SO.wrDrain = sbBeam({ from: () => ({ x: SO.B.x, y: 2.6, z: SO.B.z }), ang: B.face, track: .75 * Math.sqrt(sp), warm, dur, wid: .6, col: '#63e6be', core: '#e6fcf5', touch: wrDrainTouch, step: b => { b.len = Math.min(16, soDist(SO.B, SO.me) + 1); },
      end: () => { SO.wrDrain = null; } });
    B.state = 'cast'; B.guard = false; B.t = warm + dur; soSnd('w_drain', B, { gap: 100 });
    if (!SO.wrDrainSeen) { SO.wrDrainSeen = 1; soPop('💚 Soul Drain: it heals while the beam is on you. Break line or stagger it', 'bad'); }
  }
  else if (a.k === 'split') { wrSplit(); sbOpen(mv.open); }
  else sbOpen(.3);
}
function wrDrainTouch(b, dt) {
  if ((b.tk = (b.tk || 0) - dt) > 0) return; b.tk = .3;
  if (sbChip(.025)) sbBossHeal(SO.fhp * .007);
  soBurst(new THREE.Vector3(SO.me.x, 1.4, SO.me.z), { tex: 'twirl_02', col: '#63e6be', n: 1, size: 1, life: .4, speed: 0, grow: -.5 });
}
const WR_STATES = {
  // vanished: it comes back behind you (and slashes), or somewhere else away from you
  air: (dt) => {
    const B = SO.B, M = SO.me; if (B.t > 0) return;
    if (B.next === 'behind') {
      const f = M.face, d = 2.3; [B.x, B.z] = sbClamp(M.x - Math.sin(f) * d, M.z - Math.cos(f) * d, SO_ARENA - 1.2); B.face = Math.atan2(M.x - B.x, M.z - B.z);
      soBurst(new THREE.Vector3(B.x, 2.4, B.z), { tex: 'smoke_03', col: '#2b2140', n: 6, size: 1.8, life: .5, speed: 2, add: false, op: .8 }); soSnd('w_laugh', B, { gap: 100, vol: .6, rate: 1.2 });
      if (!SO.wrBehindSeen) { SO.wrBehindSeen = 1; soPop('👻 Behind you! Roll: a perfect dodge reveals it', 'bad'); }
      sbBegin('slash', WR_MV.slash.w / Math.sqrt(soSpeed()), true);
    } else {
      const a = Math.atan2(B.x - M.x, B.z - M.z) + (Math.random() - .5) * 2.4, d = 7 + Math.random() * 2;
      [B.x, B.z] = sbClamp(M.x + Math.sin(a) * d, M.z + Math.cos(a) * d, SO_ARENA - 1.5); B.face = Math.atan2(M.x - B.x, M.z - B.z);
      soBurst(new THREE.Vector3(B.x, 2.4, B.z), { tex: 'smoke_03', col: '#2b2140', n: 5, size: 1.8, life: .5, speed: 2, add: false, op: .8 });
      B.state = 'idle'; B.t = .2 + Math.random() * .3;
    }
  },
};
// your swing: a scribe or a false copy in reach takes it
function wrSwing(a, A, base) {
  const M = SO.me, B = SO.B; if (M.y > 1.6) return false;
  const inArc = (x, z) => Math.abs(soAng(Math.atan2(x - M.x, z - M.z) - M.face)) < A.arc + .2;
  for (const s of SO.wrScribes) if (Math.hypot(s.x - M.x, s.z - M.z) < A.reach + .4 && inArc(s.x, s.z)) { wrScribeBoom(s, true); soImpact(1, new THREE.Vector3(s.x, .6, s.z)); return true; }
  const real = soDist(M, B) - soD().br + .3;
  for (const c of SO.wrCopies) { const d = Math.hypot(c.x - M.x, c.z - M.z) - soD().br + .3; if (d < A.reach && inArc(c.x, c.z) && (d < real || B.state === 'air')) { wrPop(c); soImpact(1, new THREE.Vector3(c.x, 2, c.z)); return true; } }
  void base; return false;
}
function wrPartHit(part) {
  const m = /^c(\d+)_/.exec(part || ''); if (!m) return false;
  const c = SO.wrCopies.find(o => o.id === +m[1]); if (c) wrPop(c); return true;
}
function wrHitb() {
  const list = WR_HITB.slice();
  for (const c of SO.wrCopies || []) for (const [n, r] of [['pelvis', 1], ['spine_03', 1.05], ['Head', .6]]) list.push(['c' + c.id + '_' + n, r, c.S.bone(n)]);
  return list;
}
function wrAnim(dt, t) {
  const S = SO.gs, B = SO.B, M = SO.me, ph = SO.cine ? 0 : soPhase(); if (!S || !S.play) return;
  sbRigAnim(S, WR_ANIM, dt, t, { sleep: 'Crouch_Idle_Loop', walk: 'Idle_Loop', walkSp: .6, idle: 'Spell_Simple_Idle_Loop', idleSp: .6, roar: 'Spell_Simple_Enter' });
  const hov = B.state === 'sleep' ? .25 + Math.sin(t * .8) * .06 : .85 + Math.sin(t * 1.7) * .14;
  S.root.position.y += hov; S.root.visible = B.state !== 'air';
  // see-through while hidden; solid while revealed
  const rev = SO.wrRev > 0 || B.state === 'down' || SO.over;
  S.alpha = (S.alpha ?? .25) + ((rev ? 1 : SO.cine && SO.cine.t < WR_CINE.eyes ? .2 : .5) - (S.alpha ?? .25)) * Math.min(1, dt * 6);
  wrAlpha(S, Math.round(S.alpha * 50) / 50);
  S.eyeM.emissive.set(WR_EYE[ph]); S.eyeM.emissiveIntensity = SO.cine && SO.cine.t < WR_CINE.eyes ? 0 : 2.2 + ph * .3 + Math.sin(t * 9) * .3;
  S.glow.intensity = (1.2 + Math.sin(t * 13) * .25 + Math.sin(t * 7.3) * .2) * (rev ? 1.5 : 1); S.flameM.emissiveIntensity = 1.3 + Math.sin(t * 11) * .3;
  // its shadow
  SO.wrBlob.position.set(B.x, .04, B.z); SO.wrBlob.visible = B.state !== 'air'; SO.wrBlob.material.opacity = .7;
  // burning pages swirl round it
  SO.wrPageG.position.set(B.x, hov, B.z); SO.wrPageG.visible = B.state !== 'air' && B.state !== 'sleep';
  for (const p of SO.wrPages) { p.a += dt * p.v * (B.state === 'wind' ? 2.5 : 1); p.p.position.set(Math.cos(p.a) * p.r * WR_SCALE * .55, p.y * WR_SCALE * .5 + Math.sin(t * 2 + p.a) * .2, Math.sin(p.a) * p.r * WR_SCALE * .55); p.p.rotation.set(t + p.a, p.a * 2, t * .5); }
  // the copies move as it does
  for (const c of SO.wrCopies) { c.S.root.position.set(c.x, hov + Math.sin(t * 1.3 + c.id) * .1, c.z); c.S.root.rotation.y = c.face; c.S.update(dt); wrAlpha(c.S, S.alphaK); c.S.eyeM.emissive.set(WR_EYE[ph]); c.S.eyeM.emissiveIntensity = S.eyeM.emissiveIntensity; }
  for (const c of SO.wrCandles || []) c.g.position.y = c.y + Math.sin(t * .7 + c.ph) * .3;
  if (B.state === 'air' && Math.random() < dt * 20) soBurst(new THREE.Vector3(M.x + (Math.random() - .5) * 4, 1.5, M.z + (Math.random() - .5) * 4), { tex: 'flame_03', col: '#ff922b', n: 1, size: .3, life: .4, speed: .5, op: .6 });
  sbMoteStep(t, dt); sbFxStep(dt);
}

// ---------- its intro: the archive at midnight; a smear of shadow hangs bowed between the shelves; candelabras
// kindle one by one; its eyes catch fire behind the mask; it rises, pages flaring round it, and shrieks ----------
const WR_CINE = { eyes: 3.2, stand: 4.2, roar: 5.8, title: 6.4, bar: 8.3, back: 8.8, end: 9.8 };
function wrCine(C, at) {
  const B = SO.B;
  (SO.torches || []).forEach((tc, i) => { if (at(.4 + i * .4)) soTorchLight(tc); });
  if (at(.3) || at(1.9)) soSnd('w_whisper', B, { vol: .7 });
  if (at(1.2)) soSnd('w_book', B, { vol: .5, rate: .8 });
  if (at(WR_CINE.eyes)) { soSnd('g_wake', B, { rate: 1.2 }); soTorchFlare(.5); if (SO.gs?.eyes) SO.gs.eyes.forEach(e => soBurst(new THREE.Vector3().setFromMatrixPosition(e.matrixWorld), { tex: 'flare_01', col: '#ffb347', n: 1, size: 1, life: .5, speed: 0, grow: 1 })); }
  if (at(WR_CINE.stand)) { B.state = 'wake'; soSnd('w_fire', B, { vol: 1 }); for (let i = 0; i < 8; i++) soBurst(new THREE.Vector3(B.x, 2, B.z), { tex: 'flame_03', col: '#ff922b', n: 1, size: .6, life: .8, speed: 4, op: .9 }); }
  if (at(WR_CINE.roar)) { B.state = 'roar'; SO.shake = 1.1; soSnd('w_roar', B); soTorchFlare(1.6); SO.rings.push({ x: B.x, z: B.z, r: 1, v: 12, mv: { d: 0 }, m: soRing('#ffc078'), cine: 1 }); }
  if (at(WR_CINE.title)) { soSnd('g_title', null); SO.shake = Math.max(SO.shake, .3); }
  if (at(WR_CINE.roar + 1.6)) B.state = 'wake';
}
function wrEnd() {
  sbEnd(); (SO.wrScribes || []).forEach(s => sbKill(s.m)); SO.wrScribes = []; (SO.wrCopies || []).slice().forEach(c => wrPop(c, true)); SO.wrCopies = []; SO.wrBooks = []; SO.wrDrain = null;
}

SO_DEFS[WR_KEY] = {
  key: WR_KEY, name: 'Midnight Wraith', title: 'The Midnight Wraith', lore: 'It comes in the last hours before the trial, and it feeds on panic', felled: 'MIDNIGHT WRAITH FELLED',
  ph: WR_PH, br: 1.5, numY: 4.8, hitb: wrHitb, snd: { die: 'w_roar' },
  tips: 'Fragile but slippery, and hidden: it\'s see-through and your hits only do 25% until you reveal it. Light spells, Focus skills or a perfect dodge reveal it for 6 s: then hit it with everything. Step out of the burning pages, block or outrun the candle flames, and when it vanishes, it\'s coming from behind. Later, only the copy with a shadow is real. Esc shows the controls.',
  armTxt: '👻 Hidden: hits barely reach it. Reveal it (light, Focus, a perfect dodge), or strike after its spells',
  scene: wrScene, start: wrStart, step: sbStep, anim: wrAnim, cine: wrCine, cineT: WR_CINE, cineCam: sbCineCam, end: wrEnd,
  cineEnd: () => { wrSpillOn(); soPop('🕯️ Reveal it with light, Focus or a perfect dodge', 'good'); },
  fly: 1, shellN: 'Its paper ward', shellCol: '#ffe8b0',
  open: (o = {}) => { const B = SO.B; if (wrLights(o.sk) && B.state !== 'sleep') wrReveal(o.sk.t === 'light' ? 'light' : 'Focus'); return SO.wrRev > 0 || B.state === 'down' || B.stag > 0 || B.state === 'tired' || B.state === 'cast' || (B.state === 'recover' && !B.guard); },
  mult: o => o.dot ? 1 : wrHid() ? .25 : 1,
  swing: wrSwing, partHit: wrPartHit,
  tag: open => { const B = SO.B; return (SO.wrRev > 0 ? ` · revealed ${Math.ceil(SO.wrRev)} s: hit it now` : ' · hidden') + (B.state === 'cast' ? ' · casting' : B.state === 'air' ? ' · gone…' : open && !(SO.wrRev > 0) ? ' · open' : '') + (SO.wrCopies?.length ? ' · find the one with a shadow' : ''); },
  chips: () => [SO.wrRev > 0 ? `🕯️ Revealed ${Math.ceil(SO.wrRev)} s` : '👻 Hidden: 25%'],
  x: {
    MV: WR_MV, weights: wrWeights, fol: { pages: ['bolts', 'pages', 'behind'], bolts: ['pages', 'behind'], behind: ['pages', 'bolts'], books: ['bolts', 'pages'], fog: ['drain', 'pages'], scribes: ['pages'] }, feints: { bolts: ['behind'] },
    begin: wrBegin, tele: wrTele, teleStep: wrTeleStep, strike: wrStrike, move: wrMove, always: wrAlways, states: WR_STATES, busy: ['air'],
    turn: { pages: 3, bolts: 3, slash: 1.5, drain: 2 }, ringCol: '#ffc078', tiredSnd: 'w_whisper',
    roar: () => { soSnd('w_roar', SO.B); },
    phTxt: ['', '📚 The shelves stir: books and ink scribes come for you', '🔀 Mind Fog swaps left and right; its beam drains you', '👥 The Final Hour: it splits in three and hides faster'],
    windSnd: k => ({ pages: ['w_fire', { vol: .4, rate: 1.3 }], bolts: ['w_whisper', { vol: .5 }], behind: ['w_laugh', { vol: .5 }], books: ['w_book', { vol: .6 }], scribes: ['w_ink', { vol: .5 }], fog: ['w_whisper', { vol: .6, rate: .8 }], drain: ['w_drain', { vol: .4, rate: 1.3 }], split: ['w_laugh', { vol: .7, rate: .8 }] })[k],
    cam: { h: 4.2, r0: 14, r1: 7.5, a0: .8, sw: 1, y0: 1.4, rf: 5.2, rb: 9, yb: 1.2 },
  },
  island: wrIsland,
  testPrep: () => { SO.wrRev = 0; (SO.wrCopies || []).slice().forEach(c => wrPop(c, true)); (SO.wrScribes || []).slice().forEach(s => { sbKill(s.m); }); SO.wrScribes = []; SO.wrBooks = []; },
  test: () => {
    const r = {}, B = SO.B, M = SO.me; SO.time = 50; Object.assign(B, { state: 'idle', guard: false, t: 1, stag: 0 }); SO.wrRev = 0;
    r.hiddenTakesQuarter = soD().mult({}) === .25; SO.wrRev = 4; r.revealedTakesFull = soD().mult({}) === 1; r.revealOpens = soOpenNow(); SO.wrRev = 0; r.hiddenIdleArmoured = !soOpenNow();
    soOpenNow({ sk: { t: 'light', k: 'spell' } }); r.lightReveals = SO.wrRev > 0; SO.wrRev = 0;
    soOpenNow({ sk: { st: 'foc', k: 'move' } }); r.focusReveals = SO.wrRev > 0; SO.wrRev = 0;
    SO.stats.perfect++; wrAlways(1 / 60, 0, 1); r.perfectDodgeReveals = SO.wrRev > 0; SO.wrRev = 0;
    M.x = 0; M.z = 0; M.face = 0; M.y = 0; B.state = 'air'; B.next = 'behind'; B.t = 0; WR_STATES.air(1 / 60); r.behindComesFromBehind = B.z < M.z - 1.5 && B.state === 'wind' && B.atk?.k === 'slash';
    soClearTele(); B.state = 'idle'; B.x = 0; B.z = -6; sbEnd();
    wrPageFire({ x: M.x, z: M.z, r: 1.6 }); r.pagesBurnOn = SO.sb?.zones?.length === 1 && Math.abs(SO.sb.zones[0].life - 3) < .01; sbEnd();
    const hp = SO.P.hp; M.act = null; M.iTo = -1; M.block = false; wrScribe(M.x + 1, M.z); const s = SO.wrScribes[0]; s.fuse = 0; wrAlways(1 / 60, 1, 1); r.scribesBurst = SO.P.hp < hp && M.ink > 0 && !SO.wrScribes.length; M.ink = 0; SO.P.hp = SO.P.max;
    M.swap = 0; wrFog(M.x, M.z); sbHaz(.3); sbHaz(.3); r.fogSwaps = M.swap > 0; M.swap = 0; sbEnd();
    SO.dealt = 1000; M.act = null; wrDrainTouch({}, .5); r.drainHeals = SO.dealt < 1000; SO.dealt = 0; SO.P.hp = SO.P.max;
    SO.dealt = SO.fhp * .9; SO.lastPh = 3; wrSplit(); r.splitsInThree = SO.wrCopies.length === 2;
    let real = 0, fake = 0; SO.gs.root.traverse(o => { if (o.isMesh && o.castShadow) real++; }); SO.wrCopies[0].S.root.traverse(o => { if (o.isMesh && o.castShadow) fake++; }); r.onlyRealCastsShadow = real > 0 && fake === 0;
    const id = SO.wrCopies[0].id; r.hittingACopyPopsIt = wrPartHit('c' + id + '_spine_03') && SO.wrCopies.length === 1;
    wrReveal(); r.finalHourHidesFaster = SO.wrRev === 3;
    soD().testPrep(); sbEnd(); SO.dealt = 0; SO.lastPh = 0; B.state = 'idle'; SO.P.hp = SO.P.max; return r;
  },
};

// ---------- the boss island in its week: the Wraith hanging among shelves and floating candles ----------
function wrIsland(W, g, top, rnd, dead) {
  if (sbIslandWait()) return false;
  const M = (geo, col, x, y, z, p = W, gl) => is3mesh(geo, col, x, y, z, p, gl);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + .5, r = 3.7, x = Math.sin(a) * r, z = Math.cos(a) * r, sh = M(new THREE.BoxGeometry(1.5, 3, .4), '#2a1d14', x, top + 1.5, z); sh.rotation.y = a; for (let j = 0; j < 4; j++) { const b = M(new THREE.BoxGeometry(1.3, .5, .3), ['#5c1f1f', '#2b2148', '#3b2a1a', '#1f3b2f'][j], x * .97, top + .45 + j * .7, z * .97); b.rotation.y = a; } }
  const fires = [];
  for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, r = 1.5 + rnd() * 1.5, y = top + 2 + rnd() * 1.5; M(new THREE.CylinderGeometry(.05, .06, .3, 6), '#efe6cf', Math.sin(a) * r, y, Math.cos(a) * r); if (!dead) { const f = soSprite('flame_03', '#ffb347', .3, .9); f.position.set(Math.sin(a) * r, y + .25, Math.cos(a) * r); W.add(f); } }
  const S = wrMake(); if (!S) return false;
  S.root.scale.multiplyScalar(.5); S.root.position.set(0, top + (dead ? .1 : .7), -.3); W.add(S.root);
  if (dead) { sbIslandPose(S, true); S.eyeM.emissiveIntensity = 0; S.glow.intensity = 0; wrAlpha(S, .5); }
  else { S.play('Spell_Simple_Idle_Loop', { speed: .4 }); S.update(0); S.glow.distance = 2; wrAlpha(S, .8); }
  if (typeof biIdle === 'function') biIdle(null, { gs: dead ? null : S, fires });
  return true;
}
