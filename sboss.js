'use strict';
/* 2.106: the shared kit for Souls bosses 3-8 (the Drowned Leviathan, Grothmar, the Midnight Wraith, the
   Hydra, the Grey Veil and the Withering). Somnus (souls.js + sgolem.js) and Morrow (smorrow.js) were each
   written in full; these six share one brain and one set of hazards, so each boss's own file is only what
   makes it itself: its body, its arena, its moves and its special rules (see boss-souls/plan.md).

   - The brain (sbStep): a new phase stops it and it roars (and the phase's own warning pops up); moves are
     picked by weight for the distance and phase, never the same thing twice in a row, chained at random
     with a tempo that never settles, sometimes held or faked; then an opening, and after long chains it
     tires. A boss adds its own states (a dive, a charge, a blink) and its own every-frame rules.
   - Hazards: marked circles that fill and then burst (sbMark), things thrown in an arc to a marked spot
     (sbArc), bolts that fly straight or home in (sbShot), patches that linger or drift (sbZone), and
     sweeping beams (sbBeam). All of them are cleared when the fight ends (sbEnd).
   - sbRig builds a body on the hero's animation rig (like Morrow and Somnus); sbFake wraps a hand-made
     body (no rig: a sea beast, a serpent, a cloud of mist) so the fight engine can aim at it. */

// ---------- bodies ----------
// a body on the hero's rig: build(C) hangs meshes on its bones and returns extras (crystal, eyes, materials...)
function sbRig(scale, seed, build) {
  const G = HERO.gltf; if (!G) return null;
  const root = new THREE.Group(), rig = THREE.SkeletonUtils.clone(G.scene), drop = [];
  rig.traverse(m => { if (m.isMesh || m.name.startsWith('W_')) drop.push(m); });
  drop.forEach(m => m.parent?.remove(m));
  root.add(rig); root.scale.setScalar(scale); root.updateMatrixWorld(true);
  const K = scale, bone = n => rig.getObjectByName(n), rnd = seeded(seed), mats = [];
  const mat = (col, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: .9, metalness: 0, ...o }); mats.push(m); return m; };
  const wpos = n => new THREE.Vector3().setFromMatrixPosition(bone(n).matrixWorld);
  const up = new THREE.Vector3(0, 1, 0), off = (x, y, z) => new THREE.Vector3(x, y, z).multiplyScalar(K);
  const fix = (bn, mesh) => { mesh.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); bone(bn).attach(mesh); return mesh; };
  // a tube between two points (radius r0 at a, r1 at b), bound to bone bn
  const seg = (bn, a, b, r0, r1, m, o = {}) => {
    const g = new THREE.CylinderGeometry(r1 * K, r0 * K, a.distanceTo(b), o.sides || 10, o.hs || 1, !!o.open, o.ts || 0, o.tl || Math.PI * 2);
    const mesh = new THREE.Mesh(g, m); mesh.position.copy(a).lerp(b, .5); mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); return fix(bn, mesh);
  };
  const at = (bn, mesh, p) => { mesh.position.copy(p); return fix(bn, mesh); };
  const extra = build({ root, rig, bone, K, rnd, mat, wpos, off, fix, seg, at, up, mats }) || {};
  root.updateMatrixWorld(true);
  const mixer = new THREE.AnimationMixer(rig), acts = {}, clip = n => G.animations.find(a => a.name === n);
  const S = {
    root, rig, bone, mixer, mats, eyes: [], cm: { emissiveIntensity: 0 }, cur: '', act: null, flash: 0, flinch: 0, ...extra,
    play(name, { fade = .25, loop = true, speed = 1, restart = false, from = 0, held = false } = {}) {
      const c = clip(name); if (!c) return null;
      let a = acts[name]; if (!a) a = acts[name] = mixer.clipAction(c);
      if (name === S.cur && !restart) { if (!held) a.timeScale = speed; return a; }
      a.reset(); a.setLoop(loop && !held ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop || held; a.enabled = true; a.setEffectiveWeight(1);
      a.timeScale = held ? 0 : speed; a.time = from * c.duration;
      if (S.act && S.act !== a) a.crossFadeFrom(S.act, fade, false); a.play();
      S.cur = name; S.act = a; return a;
    },
    pose(k) { const a = S.act; if (!a) return; a.paused = false; a.timeScale = 0; a.time = Math.max(0, Math.min(.999, k)) * a.getClip().duration; },
    done() { const a = S.act; return !a || (a.loop === THREE.LoopOnce && a.time >= a.getClip().duration - .03); },
    update(dt) { mixer.update(dt); },
    dispose() { root.parent?.remove(root); mixer.stopAllAction(); mats.forEach(m => m.dispose()); root.traverse(o => o.geometry?.dispose()); extra.dispose?.(); },
  };
  S.play('Idle_Loop', { speed: .5 });
  return S;
}
// a hand-made body (no rig): parts is { name: Object3D } for aiming, crystal the weak point (or null)
function sbFake(root, parts, extra = {}) {
  const S = {
    root, parts, crystal: null, eyes: [], cm: { emissiveIntensity: 0 }, cur: '', flash: 0, flinch: 0, ...extra,
    bone: n => parts[n] || root, play() { return null; }, pose() { }, done() { return true; }, update() { },
    dispose() { root.parent?.remove(root); root.traverse(o => { o.geometry?.dispose(); if (o.material && !o.isSprite) o.material.dispose?.(); }); extra.dispose?.(); },
  };
  return S;
}

// ---------- the floor: warnings and marks ----------
const sbMat = (c, o = .3) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
function sbFloor(geo, c, x, z, rot = 0, o = .3, y = .06) { const m = new THREE.Mesh(geo, sbMat(c, o)); m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, y, z); m.renderOrder = 2; SO.S.add(m); return m; }
function sbKill(m) { if (!m) return; m.parent?.remove(m); m.traverse?.(o => { if (!o.isSprite) o.geometry?.dispose(); if (o.material && !o.material.shared) o.material.dispose?.(); }); }
// a warning that belongs to the move being wound up (soClearTele clears it when the move lands or is cut short)
function sbTele(a, geo, c, x, z, rot = 0, o = .3) { const m = sbFloor(geo, c, x, z, rot, o); SO.tele.push({ m, a }); return m; }
// a lane: a strip w wide and len long from (x, z) towards ang (the rotation for sbFloor is ang + PI)
function sbLaneGeo(w, len, from = 0) { const g = new THREE.PlaneGeometry(w, len); g.translate(0, len / 2 + from, 0); return g; }
const sbClamp = (x, z, m = SO_ARENA - .4) => { const l = Math.hypot(x, z); return l > m ? [x * m / l, z * m / l] : [x, z]; };
// is (px, pz) in the lane from (x, z) along ang, w wide and len long?
function sbInLane(px, pz, x, z, ang, w, len) { const dx = Math.sin(ang), dz = Math.cos(ang), rx = px - x, rz = pz - z, along = rx * dx + rz * dz, across = Math.abs(rx * dz - rz * dx); return along > -.5 && along < len && across < w / 2 + .35; }
// is (px, pz) in a cone from (x, z) facing ang?
function sbInCone(px, pz, x, z, ang, r, arc) { return Math.hypot(px - x, pz - z) < r && Math.abs(soAng(Math.atan2(px - x, pz - z) - ang)) < arc; }

// ---------- small hurts (no stagger): burning, poison, the deep ----------
function sbChip(share) {
  const P = SO.P; if (SO.over || soIfr()) return 0;
  let n = Math.max(1, Math.round(P.max * share * (1 - Math.min(.5, (P.g?.dr || 0) + (P.cls === 'guardian' ? .2 : 0)))));
  const sh = Math.min(P.shield || 0, n); P.shield = (P.shield || 0) - sh; n -= sh;
  P.hp = Math.max(0, P.hp - n); if (n) soNum(n, 'me'); SO.hurtT = .18; return n;
}
// the boss heals: takes back some of this fight's damage (never below zero)
function sbBossHeal(n) { const got = Math.min(SO.dealt, Math.round(n)); if (got <= 0) return 0; SO.dealt -= got; soNum(got, 'heal'); return got; }

// ---------- hazards ----------
const sbL = () => SO.sb || (SO.sb = { marks: [], arcs: [], shots: [], zones: [], beams: [], fx: [], seq: [] });
// a marked circle that fills, then fires: hurts with o.mv if you're inside, then o.onFire(m, hit)
function sbMark(x, z, r, T, o = {}) {
  if (!o.free) [x, z] = sbClamp(x, z);
  const col = o.col || '#ff6b6b', fill = sbFloor(new THREE.CircleGeometry(r, 32), col, x, z, 0, .25), edge = sbFloor(new THREE.RingGeometry(Math.max(.05, r - .12), r, 40), o.edge || col, x, z, 0, .8);
  fill.scale.setScalar(.01);
  const m = { x, z, r, t: T, T, fill, edge, ...o }; sbL().marks.push(m); return m;
}
// something thrown in an arc from (fx, fy, fz) to (tx, tz), landing after T s on a marked circle of radius o.r
function sbArc(fx, fy, fz, tx, tz, T, o = {}) {
  [tx, tz] = sbClamp(tx, tz);
  const r = o.r || 1.8, col = o.col || '#ff8a3d', a = { fx, fy, fz, tx, tz, T, t: 0, r, ...o };
  a.tm = sbFloor(new THREE.RingGeometry(Math.max(.05, r - .14), r, 36), col, tx, tz, 0, .3);
  a.fill = sbFloor(new THREE.CircleGeometry(r, 28), col, tx, tz, 0, .12); a.fill.scale.setScalar(.01);
  if (a.mesh) SO.S.add(a.mesh);
  sbL().arcs.push(a); return a;
}
// a bolt from (x, y, z) towards (tx, ty, tz) at o.v m/s; o.home turns it towards you (radians a second)
function sbShot(x, y, z, tx, ty, tz, o = {}) {
  const d = new THREE.Vector3(tx - x, ty - y, tz - z).normalize();
  const s = { x, y, z, d, v: o.v || 12, life: o.life || 3, r: o.r || .8, ...o };
  if (!s.mesh) { s.mesh = soSprite(o.tex || 'flare_01', o.col || '#ffd08a', o.size || 1.2, 1); s.own = 1; }
  s.mesh.position.set(x, y, z); SO.S.add(s.mesh); sbL().shots.push(s); return s;
}
// a patch on the floor that lingers (and can drift and grow): o.onIn(z, dt) while you're in it, o.chip (share) every o.tick s
function sbZone(x, z, r, life, o = {}) {
  const col = o.col || '#6741d9', zn = { x, z, r, life, t: 0, tk: o.first ?? .25, ...o };
  zn.m = sbFloor(new THREE.CircleGeometry(1, 36), col, x, z, 0, 0, o.y ?? .05); zn.m.scale.setScalar(r);
  if (o.alpha) { zn.m.material.alphaMap = soTex(o.alpha); zn.m.material.needsUpdate = true; }
  zn.puffs = [];
  for (let i = 0; i < (o.puffs || 0) * (hxLow() ? .5 : 1); i++) { const sp = soSprite(o.tex || 'smoke_03', o.pcol || col, r * (.8 + Math.random() * .7), 0, !!o.glow); sp.renderOrder = 3; SO.S.add(sp); zn.puffs.push({ sp, a: Math.random() * 6.28, k: Math.random(), ph: Math.random() * 9 }); }
  sbL().zones.push(zn); return zn;
}
// a sweeping beam from o.from() (a point), pointing at o.ang, turning o.sweep radians a second (or tracking you at o.track);
// warms up for o.warm s (a thin line on the floor), then burns for o.dur s. o.touch(dt) while it's on you (o.block(x, z) can hide you)
function sbBeam(o) {
  const b = { t: 0, len: 22, wid: .9, warm: .7, dur: 2, col: '#b197fc', ...o };
  const g = new THREE.BoxGeometry(b.wid * 2, b.wid * .7, 1); g.translate(0, 0, .5);
  b.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: b.col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  b.core = new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ color: b.core || '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  b.core.scale.set(.35, .35, 1); b.m.add(b.core); SO.S.add(b.m);
  b.line = sbFloor(sbLaneGeo(.25, b.len), b.col, 0, 0, 0, .5);
  sbL().beams.push(b); return b;
}
// ---------- 2.107: effects that make the blows look as heavy as they hit ----------
// a spike (thorn, root, rot, ice) that bursts up out of the floor and sinks again
function sbSpike(x, z, col, h = 2.2, r = .35, o = {}) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), new THREE.MeshStandardMaterial({ color: col, roughness: .6, emissive: o.glow || '#000000', emissiveIntensity: o.glow ? .8 : 0, flatShading: true }));
  m.position.set(x, -h / 2, z); m.rotation.set((Math.random() - .5) * .35, Math.random() * 6, (Math.random() - .5) * .35); m.castShadow = true; SO.S.add(m);
  sbL().fx.push({ m, t: 0, T: o.T || 1.1, h, k: 'spike' }); return m;
}
// a scorch or crack on the floor that fades
function sbScar(x, z, size, col, life = 4, op = .7, tex = 'scorch_01') { const d = sbDecal(SO.S, x, z, size, col, op, tex); sbL().fx.push({ m: d, t: 0, T: life, op, k: 'scar' }); return d; }
// a run of blasts one after another along a line (a sword slam's eruption, a crack running through the stones)
function sbErupt(x, z, ang, n, gap, step, fn) { for (let i = 0; i < n; i++) sbL().seq.push({ t: i * step, x: x + Math.sin(ang) * gap * (i + 1), z: z + Math.cos(ang) * gap * (i + 1), i, fn }); }
// ---------- 2.107: the arena's own ground: raised ledges to fight from, and pools that hurt ----------
// a ledge you can stand on (soLedge does the standing); kind 'disc' (x, z, r) or 'box' (x, z, w, d, rot)
function sbLedge(W, t, col = '#5c5850', top = null, rnd = Math.random) {
  soLedge(t); const g = new THREE.Group(); g.position.set(t.x, 0, t.z); W.add(g);
  if (t.r != null) { const m = is3mesh(is3rock(new THREE.CylinderGeometry(t.r, t.r * 1.12, t.h + .3, 10, 2), rnd, .1, .4), col, 0, (t.h - .3) / 2, 0, g); m.receiveShadow = true; if (top) { const c = is3mesh(new THREE.CylinderGeometry(t.r * .96, t.r * .96, .06, 14), top, 0, t.h + .02, 0, g); c.castShadow = false; } }
  else { g.rotation.y = -(t.rot || 0); const m = is3mesh(new THREE.BoxGeometry(t.w, t.h + .3, t.d), col, 0, (t.h - .3) / 2, 0, g); m.receiveShadow = true; if (top) is3mesh(new THREE.BoxGeometry(t.w * .96, .06, t.d * .96), top, 0, t.h + .02, 0, g).castShadow = false; }
  t.g = g; return g;
}
// a pool that never dries: it hurts a little while you stand in it (and does o.onIn too)
function sbPool(x, z, r, o = {}) {
  return sbZone(x, z, r, 1e9, { op: .55, puffs: 2, pop: .18, py: .3, h: .6, chip: o.chip ?? .012, tick: .5, first: .4, fadeIn: .1, ...o, perm: 1 });
}
function sbFx(dt) {
  const L = sbL();
  L.seq = L.seq.filter(e => { e.t -= dt; if (e.t > 0 && !SO.over) return true; if (!SO.over) e.fn(e); return false; });
  L.fx = L.fx.filter(f => {
    f.t += dt; const p = f.t / f.T;
    if (f.k === 'spike') { const up = Math.min(1, f.t / .09), down = Math.max(0, (p - .6) / .4); f.m.position.y = -f.h / 2 + f.h * .85 * up - f.h * down; }
    else if (f.k === 'scar') f.m.material.opacity = f.op * Math.min(1, (1 - p) * 3);
    if (p < 1 && !SO.over) return true; sbKill(f.m); return false;
  });
}
function sbHaz(dt) {
  sbFx(dt);
  const L = sbL(), M = SO.me, sp = soSpeed();
  L.marks = L.marks.filter(m => {
    m.t -= dt; const k = 1 - Math.max(0, m.t / m.T);
    m.fill.scale.setScalar(Math.max(.01, k)); m.fill.material.opacity = .14 + k * .3; m.edge.material.opacity = .45 + Math.sin(SO.time * (8 + k * 22)) * .3;
    m.step?.(m, k, dt);
    if (m.t > 0 && !SO.over) return true;
    if (!SO.over) {
      const hit = !!m.mv && Math.hypot(m.x - M.x, m.z - M.z) < m.r && M.y < (m.h ?? 2.2) && soHurtBy({ ...m.mv, k: m.k || 'mark', x: m.x, z: m.z });
      if (m.onFire) m.onFire(m, hit); else { soBoom(m.x, m.z, m.col || '#ff6b6b', 1.6); soDust(m.x, m.z, .7); }
    }
    sbKill(m.fill); sbKill(m.edge); return false;
  });
  L.arcs = L.arcs.filter(a => {
    a.t += dt; const p = Math.min(1, a.t / a.T), y = a.fy * (1 - p) + Math.sin(p * Math.PI) * (a.peak ?? 4) + (a.ty || .3) * p;
    if (a.mesh) { a.mesh.position.set(a.fx + (a.tx - a.fx) * p, y, a.fz + (a.tz - a.fz) * p); if (a.spin !== 0) { a.mesh.rotation.x += dt * (a.spin || 6); a.mesh.rotation.z += dt * (a.spin || 6) * .6; } }
    a.tm.material.opacity = .3 + p * .55; a.fill.scale.setScalar(Math.max(.01, p)); a.fill.material.opacity = .1 + p * .25;
    if (a.trail && (a.tr = (a.tr || 0) + dt) > .04 && a.mesh) { a.tr = 0; soBurst(a.mesh.position, a.trail); }
    if (p < 1 && !SO.over) return true;
    if (!SO.over) {
      const hit = !!a.mv && Math.hypot(a.tx - M.x, a.tz - M.z) < a.r && M.y < 1.4 && soHurtBy({ ...a.mv, k: a.k || 'arc', x: a.tx, z: a.tz });
      if (a.onLand) a.onLand(a, hit); else { soBoom(a.tx, a.tz, a.col || '#ff8a3d', 2); soDust(a.tx, a.tz, 1); }
    }
    if (a.mesh) sbKill(a.mesh); sbKill(a.tm); sbKill(a.fill); return false;
  });
  L.shots = L.shots.filter(s => {
    s.life -= dt;
    if (s.home && !SO.over) { const want = new THREE.Vector3(M.x - s.x, 1.1 + M.y - s.y, M.z - s.z).normalize(); s.d.lerp(want, Math.min(1, s.home * dt)).normalize(); }
    const v = s.v * dt * (s.slowK ?? Math.sqrt(sp)); s.x += s.d.x * v; s.y += s.d.y * v; s.z += s.d.z * v;
    s.mesh.position.set(s.x, s.y, s.z); if (s.spin) { s.mesh.rotation.y += dt * s.spin; s.mesh.rotation.x += dt * s.spin * .7; }
    if (s.own) s.mesh.material.rotation += dt * 6;
    if (s.trail && (s.tr = (s.tr || 0) + dt) > .035) { s.tr = 0; soBurst(s.mesh.position, s.trail); }
    let gone = s.life <= 0 || s.y < -.2 || Math.hypot(s.x, s.z) > 18 || SO.over;
    if (!gone && Math.hypot(s.x - M.x, s.z - M.z) < s.r && s.y > M.y - .3 && s.y < M.y + 2.4) {
      const hit = s.mv && soHurtBy({ ...s.mv, k: s.k || 'shot', x: s.x - s.d.x * 3, z: s.z - s.d.z * 3 });
      if (hit || !soIfr()) { s.onHit?.(s, hit); gone = true; }
    }
    if (!gone && s.y < .25 && s.ground) { s.ground(s); gone = true; }
    if (!gone) return true;
    if (s.boom && !SO.over) soBurst(s.mesh.position, s.boom);
    s.onEnd?.(s); if (s.own) { SO.S.remove(s.mesh); s.mesh.material.dispose(); } else sbKill(s.mesh); return false;
  });
  L.zones = L.zones.filter(z => {
    z.t += dt; z.life -= dt;
    if (z.vx || z.vz) { z.x += (z.vx || 0) * dt; z.z += (z.vz || 0) * dt; if (Math.hypot(z.x, z.z) > SO_ARENA + 2) z.life = Math.min(z.life, .5); }
    if (z.grow) z.r = Math.min(z.maxR || 99, z.r + z.grow * dt);
    const fin = Math.min(1, z.t / (z.fadeIn || .4)) * Math.min(1, Math.max(0, z.life) / (z.fade || .8));
    z.m.position.set(z.x, z.y ?? .05, z.z); z.m.scale.setScalar(z.r); z.m.material.opacity = (z.op ?? .35) * fin;
    z.puffs.forEach(p => { p.a += dt * .3; const rr = z.r * .55 * p.k; p.sp.position.set(z.x + Math.cos(p.a) * rr, (z.py ?? .7) + Math.sin(SO.time * .8 + p.ph) * .25, z.z + Math.sin(p.a) * rr); p.sp.material.opacity = (z.pop ?? .3) * fin; p.sp.material.rotation += dt * .2; });
    z.step?.(z, dt, fin);
    const inside = !SO.over && fin > .5 && Math.hypot(z.x - M.x, z.z - M.z) < z.r && M.y < (z.h ?? 1.2);
    if (inside) { z.onIn?.(z, dt); if (z.chip && (z.tk -= dt) <= 0) { z.tk = z.tick || .5; sbChip(z.chip); } } else z.tk = Math.min(z.tk, z.first ?? .25);
    if (z.life > 0 && !SO.over) return true;
    sbKill(z.m); z.puffs.forEach(p => { SO.S.remove(p.sp); p.sp.material.dispose(); }); z.onEnd?.(z); return false;
  });
  L.beams = L.beams.filter(b => {
    b.t += dt; const o = b.from(), on = b.t > b.warm;
    if (b.track && on) b.ang += soAng(Math.atan2(M.x - o.x, M.z - o.z) - b.ang) * Math.min(1, dt * b.track);
    else if (b.track && !on) b.ang = Math.atan2(M.x - o.x, M.z - o.z);
    if (on && b.sweep) b.ang += b.sweep * dt * (b.swing ? Math.cos((b.t - b.warm) / b.dur * Math.PI * 2 * b.swing) : 1);
    b.line.position.set(o.x, .07, o.z); b.line.rotation.z = b.ang + Math.PI; b.line.material.opacity = on ? 0 : .2 + b.t / b.warm * .5;
    const y = o.y ?? 1.2; b.m.position.set(o.x, y, o.z); b.m.lookAt(o.x + Math.sin(b.ang) * 10, y + (b.tilt || 0), o.z + Math.cos(b.ang) * 10); b.m.scale.set(1, 1, b.len);
    const k = on ? Math.min(1, (b.t - b.warm) / .15) * Math.min(1, (b.warm + b.dur - b.t) / .2) : 0;
    b.m.material.opacity = k * .28 + (on ? Math.sin(SO.time * 40) * .04 : 0); b.core.material.opacity = k * .4;
    if (on && k > .5 && !SO.over) {
      const rx = M.x - o.x, rz = M.z - o.z, along = rx * Math.sin(b.ang) + rz * Math.cos(b.ang), across = Math.abs(rx * Math.cos(b.ang) - rz * Math.sin(b.ang));
      const touch = along > 0 && along < b.len && across < b.wid + .3 && M.y < 2.6 && !b.block?.(M.x, M.z, o, b);
      if (touch) b.touch?.(b, dt);
      b.on = touch;
    }
    b.step?.(b, dt, o);
    if (b.t < b.warm + b.dur && !SO.over) return true;
    sbKill(b.m); sbKill(b.line); b.end?.(b); return false;
  });
}
function sbEnd() {
  const L = SO?.sb; if (!L) return;
  L.marks.forEach(m => { sbKill(m.fill); sbKill(m.edge); });
  L.arcs.forEach(a => { if (a.mesh) sbKill(a.mesh); sbKill(a.tm); sbKill(a.fill); });
  L.shots.forEach(s => { if (s.own) SO.S.remove(s.mesh); else sbKill(s.mesh); });
  L.zones.forEach(z => { sbKill(z.m); z.puffs.forEach(p => SO.S.remove(p.sp)); });
  L.beams.forEach(b => { sbKill(b.m); sbKill(b.line); });
  (L.fx || []).forEach(f => sbKill(f.m));
  SO.sb = null;
}

// ---------- the brain ----------
// X (the boss's def.x): MV (its moves: n name, w wind-up, d damage share, open, ph first phase, cd cooldown,
// feint/delay chances by phase, wait), weights(dist, ph) the moves it would like, fol (what chains into what),
// tele(a) / teleStep(a, p) its warnings, strike(a, ph) the blow, move(...) how it gets about between moves,
// states { name: fn } its own states, always(dt, ph) its own every-frame rules, phTxt the warning for each phase.
function sbStep(dt) {
  const D = soD(), X = D.x, B = SO.B, M = SO.me, ph = soPhase(), sp = soSpeed();
  if (ph !== SO.lastPh) {
    const busy = (X.busy || []).includes(B.state);
    if (SO.lastPh != null && ph > SO.lastPh && !busy) {
      soPop(`${D.name}: ${D.ph[ph].n}`, 'phase'); soClearTele(); B.queue = []; B.atk = { k: 'roar', w: 1.6, n: 'Roar' }; B.state = 'roar'; B.t = 1.6; B.stuck = 0; SO.atkId++;
      SO.shake = .8; soTorchFlare(1); SO.rings.push({ x: B.x, z: B.z, r: 1, v: 9, mv: { n: 'Roar', d: .12, r: 5 }, m: soRing(X.ringCol || '#ffe0a0') });
      X.roar?.(ph);
      const tx = X.phTxt?.[ph]; if (tx) setTimeout(() => { if (SO && !SO.over && SO.def === D) soPop(tx, 'bad'); }, 1200);
      X.onPhase?.(ph);
      SO.lastPh = ph;
    } else if (SO.lastPh == null || ph < SO.lastPh || !busy) SO.lastPh = ph;
  }
  if (B.mark > 0) B.mark -= dt; if (B.stuck > 0) B.stuck -= dt;
  for (const d of B.dot) { d.t -= dt; if (d.t <= 0 && d.left > 0) { d.t = 1; d.left--; soHit(d.n, { dot: true }); } } B.dot = B.dot.filter(d => d.left > 0);
  B.greed = B.greed.filter(t => SO.time - t < 2.4);
  X.always?.(dt, ph, sp);
  sbHaz(dt);
  if (B.stag > 0) { B.stag -= dt; return; }
  const dist = soDist(B, M), toP = Math.atan2(M.x - B.x, M.z - B.z);
  B.t -= dt; B.back = 0;
  const own = X.states?.[B.state]; if (own) { own(dt, dist, toP, ph, sp); return; }
  switch (B.state) {
    case 'roar': { if (B.t <= 0) { B.state = 'idle'; B.t = .1 + Math.random() * .4; } break; }
    case 'idle': case 'chase': {
      X.move?.(dt, dist, toP, ph, sp);
      if ((B.state === 'idle' || B.state === 'chase') && B.t <= 0) sbPick(dist, ph);
      break;
    }
    case 'wind': {
      const a = B.atk, turn = X.turn?.[a.k] ?? 0;
      if (turn) B.face += soAng(toP - B.face) * Math.min(1, dt * turn * sp);
      X.teleStep?.(a, 1 - B.t / a.w, dt);
      if (a.feint && B.t <= a.w * (1 - a.feint)) { sbFeint(a); break; }
      if (B.t <= 0) {
        // it waits for your roll to finish before it lets go
        if (a.delay && !a.held && soRolling() && SO.time < M.iTo + .1) { a.held = 1; B.t = Math.max(0, M.iTo - SO.time) + .1 + Math.random() * .16; B.state = 'hold'; break; }
        if (a.wait && !a.held) { a.held = 1; B.t = a.wait; B.state = 'hold'; break; }
        soClearTele(); X.strike(a, ph);
      }
      break;
    }
    case 'hold': { const a = B.atk, turn = X.turn?.[a.k] ?? 0; if (turn) B.face += soAng(toP - B.face) * Math.min(1, dt * turn * .6); X.teleStep?.(a, 1, dt); if (B.t <= 0) { soClearTele(); X.strike(a, ph); } break; }
    case 'cast': { B.face += soAng(toP - B.face) * Math.min(1, dt * 2); if (B.t <= 0) { B.state = 'recover'; B.guard = false; B.t = (X.MV[B.atk?.k]?.open || .4) * SO_PACE.open / sp; } break; }
    case 'recover': { if (B.t <= 0) (X.after || sbAfter)(ph); break; }
    case 'tired': { if (B.t <= 0) { B.state = 'idle'; B.t = .05; } break; }
    default: { if (B.t <= 0) { B.state = 'idle'; B.t = .2; } }
  }
}
// what it does next: weighted by distance and phase, never the same thing over and over, chaining at random
function sbPick(dist, ph, o = {}) {
  const X = soD().x, B = SO.B, c = B.cool, now = SO.time, rnd = Math.random, MV = X.MV, can = k => MV[k] && !(c[k] > now) && ph >= (MV[k].ph || 0);
  let k, chain = false;
  B.guard = false;
  if (B.queue.length) { k = B.queue.shift(); chain = true; B.chainN = (B.chainN || 0) + 1; }
  else {
    const w0 = X.weights(dist, ph, o) || {}, w = {};
    for (const m in w0) if (w0[m] > 0 && can(m)) w[m] = w0[m];
    for (const m in w) { const n = B.hist.filter(x => x === m).length; w[m] *= Math.pow(.4, n); if (B.hist[B.hist.length - 1] === m) w[m] *= .25; }
    const tot = Object.values(w).reduce((a, b) => a + b, 0);
    if (!tot) { B.t = .12; B.state = 'idle'; return; }
    let r = rnd() * tot; for (const m in w) { r -= w[m]; if (r <= 0) { k = m; break; } } k = k || Object.keys(w)[0];
    B.chainN = 0;
    if (X.fol?.[k] && rnd() < (X.chain || [.3, .42, .55, .7])[ph] * SO_PACE.chain) {
      const n = 1 + Math.floor(rnd() * (ph + 1.2)); let prev = k;
      for (let i = 0; i < Math.min(n, 2); i++) { const opts = (X.fol[prev] || []).filter(m => ph >= (MV[m]?.ph || 0)); if (!opts.length) break; prev = opts[Math.floor(rnd() * opts.length)]; B.queue.push(prev); }
    }
  }
  B.hist.push(k); if (B.hist.length > 4) B.hist.shift();
  const sp = soSpeed();
  c[k] = now + (MV[k].cd ?? 2) * (.7 + rnd() * .6) / sp;
  const tempo = o.fast ? .5 + rnd() * .25 : chain ? [.7, .85, 1, 1.15, 1.35][Math.floor(rnd() * 5)] : .85 + rnd() * .6;
  sbBegin(k, Math.max(.3, MV[k].w * tempo / sp * SO_PACE.wind), chain);
}
function sbBegin(k, w, chain) {
  const X = soD().x, B = SO.B, ph = soPhase(), mv = X.MV[k], rnd = Math.random;
  const a = B.atk = { k, w, n: mv.n };
  if (mv.feint && !chain && rnd() < mv.feint[ph]) a.feint = .5 + rnd() * .2;
  else if (mv.delay && rnd() < mv.delay[ph]) a.delay = 1;
  if (mv.wait && rnd() < mv.wait) a.wait = .2 + rnd() * .6;
  B.state = 'wind'; B.t = w; SO.atkId++;
  X.begin?.(a, chain);
  if (B.state === 'wind') X.tele?.(a);
  const s = X.windSnd?.(k); if (s) soSnd(s[0], B, { gap: 100, ...(s[1] || {}) });
}
// a fake-out: the wind-up stops short and something else comes instead
function sbFeint(a) {
  const X = soD().x, B = SO.B, opts = X.feints?.[a.k]; if (!opts?.length) { a.feint = 0; return; }
  soClearTele();
  const k = opts[Math.floor(Math.random() * opts.length)], w = X.MV[k].w * (.55 + Math.random() * .25) / soSpeed() * SO_PACE.wind;
  B.atk = { k, w, n: X.MV[k].n, faked: 1 }; B.t = w; SO.atkId++; X.begin?.(B.atk, true); if (B.state === 'wind') X.tele?.(B.atk);
}
// after a blow: an opening (shorter, and guarded, if more is coming); after a long chain it tires
function sbOpen(t) {
  const B = SO.B, sp = soSpeed(); B.state = 'recover'; B.guard = B.queue.length > 0;
  B.t = B.guard ? t * .4 / sp : Math.max(1, t * (.9 + Math.random() * .3) * SO_PACE.open / sp); if (!B.guard && (B.chainN || 0) >= 2) B.tiredNext = 1;
}
// busy with a spell: exposed
function sbCast(t) { const B = SO.B; B.state = 'cast'; B.guard = false; B.t = t / Math.sqrt(soSpeed()); }
function sbAfter(ph) {
  const B = SO.B, X = soD().x;
  if (B.queue.length) { B.state = 'idle'; B.t = .02; return; }
  if (B.tiredNext) { B.tiredNext = 0; B.state = 'tired'; B.t = (1.1 + Math.random() * .7) / Math.sqrt(soSpeed()); const s = X.tiredSnd; if (s) soSnd(s, B, { gap: 100, vol: .6, rate: .85 }); return; }
  const r = Math.random();
  B.state = 'idle'; B.t = (r < .2 ? .12 : r < .75 ? .3 + Math.random() * .45 : .8 + Math.random() * .6) * SO_PACE.idle / soSpeed() * (ph >= 3 ? .7 : 1);
}
// walk towards a spot (or away), turning as it goes
function sbWalk(dt, tx, tz, v, turn = 3) {
  const B = SO.B, dx = tx - B.x, dz = tz - B.z, d = Math.hypot(dx, dz); if (d < .05) return 0;
  B.face += soAng(Math.atan2(dx, dz) - B.face) * Math.min(1, dt * turn);
  const s = Math.min(d, v * dt); B.x += Math.sin(B.face) * s; B.z += Math.cos(B.face) * s; soBossFence(); return d;
}
// a sweeping light arc where a big swing went
function sbArcFx(x, z, face, r, arc, y, col) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r * .35, r, 40, 1, -arc, arc * 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
  m.rotation.set(-Math.PI / 2, 0, face - Math.PI / 2); m.position.set(x, y, z); SO.S.add(m); SO.fx.push({ m, a: 0, x, z, t: .3, s: 0, arc: 1 });
}
// the blade arcs fade out (soDraw's own fx list moves the rest)
function sbFxStep(dt) { SO.fx.forEach(e => { if (e.arc) { e.t -= dt; e.m.material.opacity = Math.max(0, e.t / .3) * .55; if (e.t <= 0) { SO.S.remove(e.m); e.m.geometry.dispose(); e.done = 1; } } }); SO.fx = SO.fx.filter(e => !e.done); }

// ---------- a rig body follows the fight (a wind-up plays its clip up to the blow and holds; the blow snaps through) ----------
function sbRigAnim(S, ANIM, dt, t, o = {}) {
  const B = SO.B, st = B.state, a = B.atk, mv = a && ANIM[a.k];
  if (st === 'sleep') S.play(o.sleep || 'Idle_FoldArms_Loop', { speed: .3 });
  else if (st === 'wake') S.play(o.wake || 'Idle_Loop', { fade: .9, speed: .5 });
  else if (st === 'roar') { S.play(o.roar || 'Spell_Simple_Enter', { held: true, fade: .3 }); S.pose(.5 + Math.sin(t * 40) * .006); }
  else if (st === 'down') S.play('Death01', { loop: false, fade: .3, speed: .55 });
  else if (B.stag > 0) S.play('Hit_Chest', { loop: false, fade: .1, speed: .8 });
  else if (o.states?.[st]) o.states[st](S, t, dt);
  else if ((st === 'wind' || st === 'hold') && mv) {
    if (S.atk !== SO.atkId) { S.atk = SO.atkId; S.play(mv.c, { held: true, restart: true, fade: .14 }); }
    const wp = st === 'hold' ? 1 : 1 - B.t / a.w;
    S.pose(mv.hit * (.08 + .88 * sgEase(wp)) + (st === 'hold' ? Math.sin(t * 50) * .006 : 0));
  }
  else if (st === 'recover' && mv && S.cur === mv.c && S.struck !== SO.atkId) {
    // 2.107: after a blow that leaves it open, it's stuck: frozen in the follow-through, straining to pull free,
    // for most of the opening; then the swing plays out. Between the blows of a combo it recovers at once.
    S.struck = SO.atkId; const A = S.act; A.paused = false; A.time = Math.max(A.time, mv.hit * A.getClip().duration);
    S.stuckT = B.guard ? 0 : Math.min(B.t * .7, 2.4); A.timeScale = S.stuckT > 0 ? 0 : mv.after; S.stuckAt = A.time;
  }
  else if (st === 'recover' && mv && S.cur === mv.c && S.stuckT > 0) {
    S.stuckT -= dt; const A = S.act, D = A.getClip().duration, yank = Math.max(0, Math.sin(t * 5.5)) ** 6;
    A.time = Math.min(D - .02, S.stuckAt + (Math.sin(t * 47) * .004 + yank * .03) * D);
    if ((S.tugT = (S.tugT || 0) - dt) <= 0) { S.tugT = .55; const h = S.bone?.('hand_r'); if (h) { const v = new THREE.Vector3().setFromMatrixPosition(h.matrixWorld); soBurst(v, { tex: 'spark_04', col: '#ffd08a', n: 3, size: .35, life: .45, speed: 3, grav: 4 }); soDust(v.x, v.z, .35); } }
    if (S.stuckT <= 0) A.timeScale = mv.after;
  }
  else if (st === 'recover' && mv && S.cur === mv.c && !S.done()) { /* the blow plays out */ }
  else if (st === 'cast') S.play(o.cast || 'Spell_Simple_Idle_Loop', { fade: .15, speed: 1.1 });
  else if (st === 'tired') S.play('Crouch_Idle_Loop', { fade: .25, speed: 1.2 });
  else if (st === 'chase' || st === 'stalk') S.play(o.walk || 'Walk_Loop', { fade: .3, speed: (o.walkSp || .8) * soSpeed() });
  else if (st === 'idle' && B.back) S.play(o.walk || 'Walk_Loop', { fade: .3, speed: -.6 * soSpeed() });
  else S.play(o.idle || 'Idle_Loop', { fade: .3, speed: o.idleSp || .6 });
  if (S.flinch > 0) S.flinch = Math.max(0, S.flinch - dt * 3);
  S.update(dt);
  if (S.flinch > 0) S.bone('spine_02').rotation.x -= Math.sin(S.flinch * Math.PI) * .2;
  // stuck: it hunches over the buried weapon, heaving
  if (S.stuckT > 0 && st === 'recover') { const sp2 = S.bone('spine_02'); if (sp2) sp2.rotation.x += .18 + Math.sin(t * 5.5) * .05; }
}

// ---------- the intro camera: a slow walk in from the far side, up to its face, low as it roars, then back behind you ----------
// X.cam: h (its face height), r0 / r1 (start / end distance of the walk in), a0 (start angle off its front), rf (face close-up distance)
function sbCineCam(cam) {
  const X = soD().x, Cc = X.cam || {}, C = SO.cine, B = SO.B, T = soD().cineT, t = C.t, H = Cc.h || 4, f = B.face;
  const at = (a, r, y) => new THREE.Vector3(B.x + Math.sin(f + a) * r, y, B.z + Math.cos(f + a) * r);
  const look = new THREE.Vector3(B.x, H, B.z);
  let pos;
  if (t < T.eyes) { const k = t / T.eyes, e = k * k * (3 - 2 * k), r0 = Cc.r0 || 14, r1 = Cc.r1 || 7.5; pos = at((Cc.a0 ?? .8) - e * (Cc.sw ?? 1.1), r0 - e * (r0 - r1), (Cc.y0 ?? 1.6) + e * H * .5); look.y = H * .7 + e * H * .3; }
  else if (t < T.roar) { const k = Math.min(1, (t - T.eyes) / 1.4), e = k * k * (3 - 2 * k), rf = Cc.rf || 5; pos = at(-.25, rf + e * 3, H * 1.05 - e * H * .35); look.y = H * 1.1 - e * H * .1; }
  else if (t < T.back) { pos = at(.25, Cc.rb || 10, Cc.yb ?? 1.1); look.y = H * .95; }
  else { const k = Math.min(1, (t - T.back) / (T.end - T.back)), e = k * k * (3 - 2 * k), M = SO.me, C2 = SO.cam;
    const end = new THREE.Vector3(M.x + Math.sin(C2.cy) * Math.cos(C2.cp) * C2.cd + Math.cos(C2.cy) * .9, 1.55 + Math.sin(C2.cp) * C2.cd, M.z + Math.cos(C2.cy) * Math.cos(C2.cp) * C2.cd - Math.sin(C2.cy) * .9);
    pos = at(.25, Cc.rb || 10, Cc.yb ?? 1.1).lerp(end, e); look.lerp(new THREE.Vector3(M.x + Math.cos(C2.cy) * .9 - Math.sin(C2.cy) * 14, 2.75 - C2.cp * 6, M.z - Math.sin(C2.cy) * .9 - Math.cos(C2.cy) * 14), e); }
  if (SO.shake > 0) { SO.shake -= .016; pos.x += (Math.random() - .5) * SO.shake * .5; pos.y += (Math.random() - .5) * SO.shake * .5; }
  pos.y = Math.max(.5, pos.y);
  cam.position.copy(pos); cam.lookAt(look);
}

// ---------- the arena's lights and air: shared by the six halls ----------
// fires (braziers, candles, lanterns) go in SO.torches so the shared flicker and intro lighting in souls.js drives them
function sbFire(W, x, y, z, o = {}) {
  const k = o.k || .7, col = o.col || '#ff9a3a', gfx = typeof hxGfx === 'function' ? hxGfx() : 'high';
  const f1 = soSprite('flame_03', col, 1.1 * k, 1), f2 = soSprite('fire_01', o.core || '#ffe0a0', .7 * k, .9), gl = soSprite('flare_01', col, 3.6 * k, .2);
  f1.position.set(x, y + .25 * k, z); f2.position.set(x, y + .12 * k, z); gl.position.set(x, y + .1, z); [f1, f2, gl].forEach(sp => { sp.renderOrder = 3; SO.S.add(sp); });
  const T = { x, y, z, k, f1, f2, gl, big: !!o.big, lit: 0, base: o.base || (o.big ? 2.4 : 1.3), ph: Math.random() * 100, light: null, flare: 0, sides: [] };
  const idx = (SO.torches = SO.torches || []).length;
  if (o.light !== false && (o.big || gfx === 'high' || (gfx === 'medium' && idx % 2 === 0))) { const L = T.light = new THREE.PointLight(o.lcol || col, 0, o.big ? 22 : 13, 1.7); L.position.set(x, y + .4, z); SO.S.add(L); }
  SO.torches.push(T); return T;
}
function sbMotes(n, col, o = {}) {
  SO.motes = SO.motes || []; const low = hxLow();
  for (let i = 0; i < (low ? n / 3 : n); i++) { const sp = soSprite(o.tex || 'spark_01', col, (o.size || .09) * (.8 + Math.random() * .8), .5); const a = Math.random() * 6.28, r = (o.r0 ?? 2) + Math.random() * ((o.r1 ?? 14) - (o.r0 ?? 2)); sp.position.set(Math.cos(a) * r, (o.y0 ?? 1) + Math.random() * (o.y1 ?? 8), Math.sin(a) * r); SO.S.add(sp); SO.motes.push({ sp, ph: Math.random() * 9, y: sp.position.y, a, r, v: o.drift ? (Math.random() - .5) * o.drift : 0 }); }
}
function sbMoteStep(t, dt) { for (const m of SO.motes || []) { if (m.v) { m.a += m.v * dt; m.sp.position.x = Math.cos(m.a) * m.r; m.sp.position.z = Math.sin(m.a) * m.r; } m.sp.position.y = m.y + Math.sin(t * .4 + m.ph) * .6; m.sp.material.opacity = .25 + Math.sin(t * .9 + m.ph) * .22; } }
function sbMist(n, col, o = {}) {
  SO.mist = SO.mist || [];
  for (let i = 0; i < (hxLow() ? Math.ceil(n / 2) : n); i++) { const sp = soSprite('smoke_03', col, (o.size || 8) * (.7 + Math.random() * .6), o.op ?? .08, false); const a = Math.random() * 6.28, r = Math.random() * (o.r || 12); sp.position.set(Math.cos(a) * r, (o.y ?? .6) + Math.random() * .6, Math.sin(a) * r); sp.renderOrder = 1; SO.S.add(sp); SO.mist.push({ sp, a, r, v: (Math.random() - .5) * .05, y: sp.position.y }); }
}
// the standard hall lights: a sky/ground fill, and a key light that casts shadows
function sbLights(S, low, o) {
  S.background = new THREE.Color(o.bg); S.fog = new THREE.FogExp2(o.fog, o.dens || .024);
  S.add(new THREE.HemisphereLight(o.sky, o.ground, o.hemi ?? .45));
  const L = new THREE.DirectionalLight(o.key, o.keyI ?? 1); L.position.set(...(o.keyAt || [-8, 26, 10])); L.target.position.set(0, 0, 0); S.add(L.target);
  L.castShadow = !low; L.shadow.mapSize.set(low ? 512 : 2048, low ? 512 : 2048); Object.assign(L.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 80 }); L.shadow.bias = -.0006; S.add(L);
  return L;
}
// a scorched or stained floor mark
function sbDecal(W, x, z, s, col, op, tex = 'scorch_01') { const sc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: col, alphaMap: soTex(tex), transparent: true, opacity: op, depthWrite: false })); sc.rotation.set(-Math.PI / 2, 0, Math.random() * 6); sc.scale.setScalar(s); sc.position.set(x, .03, z); sc.renderOrder = 1; W.add(sc); return sc; }

// ---------- the boss island: a boss on the hero's rig waits until the animations have loaded ----------
function sbIslandWait() {
  if (typeof HERO !== 'undefined' && HERO.gltf) return false;
  if (typeof heroLoad === 'function' && !HERO.fail && !BI_IDLE.wait) { BI_IDLE.wait = 1; heroLoad().then(() => { BI_IDLE.wait = 0; if (HERO.gltf && IS3.house === 'boss' && view === 'islands') { is3bossBuild(); is3draw(); } }); }
  return true;
}
// lay a rig body down dead (grey, still) or leave it idling
function sbIslandPose(S, dead, idle) {
  if (dead) { S.play('Death01', { loop: false, fade: 0 }); S.act.time = S.act.getClip().duration - .01; S.update(0); }
  else { S.play(idle || 'Idle_Loop', { speed: .4 }); S.update(0); }
}
