'use strict';
/* Sieges, stage 3 (2.119.0): playable sieges. Loaded after walk.js. Design: house-raids/plan.md (3. "v2: playable
   sieges", 3b; 8. "Sieges B": playable solo third person).
   Instead of watching the auto-battle you can walk onto the island yourself, with the walk mode controls
   (WASD, mouse camera, Shift to sprint, a tap of Shift to roll, Space to jump), and fight:
   - Hold left click (or F) to swing at whatever is in reach: a guard first, then the nearest wall, tower,
     guard post, building or the great hall. Swinging slows you down. Body hits walls and buildings harder,
     Mind hits towers and guards harder, exactly as in the auto-battle.
   - 1 fires your class skill (once a run), the same skills as the auto-battle.
   - Towers shoot at you in range, traps spring when you step on them (or get spotted and disarmed), guards
     come out and chase you, forest hides them. A roll dodges arrows, bolts and guard hits.
   - Walls and buildings stop you until they're broken, water stops you, cliffs need a ramp.
   - Same stars, same 3-minute cap, same rewards and the same best-5 average as the auto-battle.
   The sim is the same kind as siege.js: a fixed 0.1 s tick, seeded, driven by where you are and what you
   pressed on each tick. Those inputs are saved with the run as a short text track (tr), so anyone can watch
   the exact replay, and the result can be re-checked. A real run is saved as 0 stars the moment it starts
   and updated when it ends, so leaving early can't undo a bad run.
   Squads (2-4 housemates together, live) need live multiplayer and come later (plan 3b). */

const SGL = {
  q: 20,            // positions are kept to 1/20 of a unit (a hex is 2 across)
  reach: .8,        // you can hit a structure whose hex middle is this close (in hexes)
  guardReach: .62,  // and a guard this close
  guardStop: .42,   // guards stop and swing this close
  odd: 1.4,         // further than this in one tick (units) is flagged as odd in the result
};
let SGP = null; // the playable siege going on now

// ---------- the live sim ----------
// sgLive(d, ch, A, seed).tick(x, z, flags): flags 1 = swinging, 2 = rolling, 4 = class skill. .res() = the result,
// in the same shape as sgRun's, so the replay, the HUD and the result panel all work on it.
function sgLive(d, ch, A, seed) {
  const { st, S, own, traps } = sgWorld(d), rnd = sgRnd(seed + '|live|' + (ch.side || 0));
  const pos = k => hxPos(...hxQR(k)), dist = (x1, z1, x2, z2) => Math.hypot(x1 - x2, z1 - z2) / 2; // in hexes
  const start = sgSpawn(st, ch.side || 0), [sx, sz] = pos(start), q = v => Math.round(v * SGL.q) / SGL.q;
  const F = { A, hp: A.max, x: q(sx), z: q(sz), y: hxHt(start, st), k: start, t: 0, shield: 0, root: 0, sil: 0, buff: 0, buffK: 1, smoke: 0, eagle: 0, skill: false, banner: 0, planted: false, act: 'idle', yaw: 0, rolling: false };
  const ev = [], frames = [], sum = { dmgBy: {}, trapsHit: 0, trapsSpot: 0, guardsBeat: 0, broke: 0, walls: 0, odd: 0 };
  const E = (kind, o = {}) => ev.push({ t: +F.t.toFixed(2), kind, ...o });
  const scored = S.filter(s => s.kind !== 'wall' && s.kind !== 'gate'), pct = () => scored.length ? scored.filter(s => s.hp <= 0).length / scored.length : 1;
  const starN = () => (pct() >= .5 ? 1 : 0) + (F.planted ? 1 : 0) + (pct() >= 1 ? 1 : 0);
  let stars = 0; const starCheck = () => { const n = starN(); while (stars < n) { stars++; E('star', { n: stars }); } };
  const guards = S.filter(s => s.guard), towerCd = {};
  const hurt = (dmg, from, pierce) => {
    if (F.rolling || (A.dodge && rnd() < A.dodge)) { E('dodge', { from }); return; }
    dmg *= 1 - A.dr;
    if (F.shield > 0 && !pierce) { const s = Math.min(F.shield, dmg); F.shield -= s; dmg -= s; }
    F.hp -= dmg; sum.dmgBy[from] = (sum.dmgBy[from] || 0) + dmg;
  };
  const useSkill = () => { if (F.skill || F.sil > 0) return; F.skill = true; const sk = SG_SKILL[A.cls] || SG_SKILL['']; sk[1](F); E('skill', { n: sk[0] }); };
  const spotAround = () => {
    for (const n of [F.k, ...hxNb(F.k)]) {
      const tr = traps[n]; if (!tr || tr.done) continue;
      const c = F.eagle ? 1 : Math.min(.95, A.spot * (n === F.k ? .5 : 1));
      if (n !== F.k && rnd() < c) { tr.done = 'spot'; sum.trapsSpot++; E('spot', { k: n, n: tr.n }); }
    }
  };
  const trigger = k => {
    const tr = traps[k]; if (!tr || tr.done) return;
    tr.done = 'hit'; sum.trapsHit++; E('trap', { k, tk: tr.kind, n: tr.n });
    if (tr.kind === 'spike') hurt(SG.trap.spike.dmg * tr.lvm, tr.n, true);
    else if (tr.kind === 'snare') { if (!A.noRoot) F.root = SG.trap.snare.root * tr.lvm; }
    else if (tr.kind === 'rune') F.sil = SG.trap.rune.sil * tr.lvm;
  };
  const brk = s => { s.hp = 0; sum.broke++; if (s.kind === 'wall' || s.kind === 'gate') sum.walls++; E('break', { i: s.i, id: s.id, sk: s.kind }); };
  spotAround();
  let n = 0, over = false;
  const tick = (x, z, fl = 0) => {
    if (over) return;
    const dt = SG.dt; n++; F.t = n * dt;
    F.root = Math.max(0, F.root - dt); F.sil = Math.max(0, F.sil - dt); F.buff = Math.max(0, F.buff - dt); F.smoke = Math.max(0, F.smoke - dt);
    if (A.regen) F.hp = Math.min(A.max, F.hp + A.max * A.regen * dt);
    F.rolling = !!(fl & 2);
    // where you are now
    const mv = Math.hypot(x - F.x, z - F.z); if (mv > SGL.odd) sum.odd++;
    if (mv > 1e-3) F.yaw = Math.atan2(x - F.x, z - F.z);
    F.x = x; F.z = z; const k = hxFromXZ(x, z); F.y = hxHt(k, st);
    if (k !== F.k) { F.k = k; trigger(k); spotAround(); }
    if (fl & 4) useSkill();
    // guards come out when you get close (later in forest), chase you and swing when they reach you
    for (const g of guards) {
      const G = g.guard; if (G.hp <= 0) continue;
      if (!G.out && dist(F.x, F.z, g.x, g.z) <= (G.forest ? SG.guardU.seeForest : SG.guardU.see)) { G.out = true; G.first = G.forest; E('guard', { id: g.id, forest: G.forest }); }
      if (!G.out) continue;
      const dd = dist(F.x, F.z, G.x, G.z);
      if (dd > SGL.guardStop) { const step = Math.min((dd - SGL.guardStop) * 2, SG.guardU.sp * 2 * dt), u = step / Math.max(.01, dd * 2); G.x += (F.x - G.x) * u; G.z += (F.z - G.z) * u; G.act = 'walk'; }
      else { G.act = 'hit'; hurt(G.dps * dt * (G.first ? SG.guardU.ambush : 1), 'Guard', false); if (G.first) { G.firstT = (G.firstT || 0) + dt; if (G.firstT > 1.5) G.first = false; } }
    }
    // towers shoot when you're in range (higher ground reaches further); smoke hides you
    for (const s of S) {
      if (s.kind !== 'tower' || s.hp <= 0) continue;
      const C = s.base === 'magetw' ? SG.mage : SG.archer, r = C.r + Math.min(SG.hiRMax, (s.h || 0) * SG.hiR);
      towerCd[s.i] = (towerCd[s.i] || 0) - dt;
      if (towerCd[s.i] > 0 || F.smoke > 0 || dist(F.x, F.z, s.x, s.z) > r) continue;
      towerCd[s.i] = C.cd; hurt(C.dmg * s.m, s.n, s.base === 'magetw'); E('shot', { from: s.i, tb: s.base, x: +F.x.toFixed(2), z: +F.z.toFixed(2) });
    }
    if (F.hp <= 0) { F.act = 'dead'; E('dead'); frames.push(sgFrame(F, guards)); over = true; return; }
    F.act = F.root > 0 ? 'root' : mv > .02 ? 'walk' : 'idle'; F.tgt = null;
    // swinging: a guard in reach first, then the nearest structure
    if (fl & 1) {
      F.act = 'hit';
      let G = null, gd = SGL.guardReach;
      for (const g of guards) { const u = g.guard; if (!u.out || u.hp <= 0) continue; const dd = dist(F.x, F.z, u.x, u.z); if (dd < gd) { gd = dd; G = g; } }
      if (G) {
        const u = G.guard; F.yaw = Math.atan2(u.x - F.x, u.z - F.z); F.tgt = G.i;
        u.hp -= sgDps(A, 'guardU', F) * dt; if (u.hp <= 0) { sum.guardsBeat++; E('guardDown', { id: G.id }); }
      } else {
        let T = null, td = SGL.reach, tx = 0, tz = 0;
        for (const s of S) { if (s.hp <= 0) continue; for (const hk of s.hexes) { const [hx, hz] = pos(hk), dd = dist(F.x, F.z, hx, hz); if (dd < td) { td = dd; T = s; tx = hx; tz = hz; } } }
        if (T) {
          F.yaw = Math.atan2(tx - F.x, tz - F.z); F.tgt = T.i;
          if (T.kind === 'hall' && !F.planted) { F.banner += dt; if (F.banner >= SG.bannerT) { F.planted = true; E('banner'); } }
          const dmg = sgDps(A, T.kind, F) * dt; T.hp -= dmg; sum.dmgDone = (sum.dmgDone || 0) + dmg;
          if (T.hp <= 0) brk(T);
          starCheck();
        }
      }
    }
    frames.push(sgFrame(F, guards));
    if (n >= Math.round(SG.len / SG.dt) || S.every(s => s.hp <= 0)) over = true;
  };
  const res = () => {
    starCheck(); const s = starN();
    return { stars: s, pct: Math.round(pct() * 100), t: +F.t.toFixed(1), dead: F.hp <= 0, hp: Math.max(0, Math.round(F.hp)), max: A.max, frames, ev, sum, start, live: 1,
      S: S.map(s => ({ id: s.id, kind: s.kind, n: s.n, e: s.e, x: s.x, z: s.z, k: s.k, hexes: s.hexes, left: Math.round(s.hp), max: Math.round(s.max) })), traps: Object.values(traps).map(t => ({ k: t.k, n: t.n, kind: t.kind, done: t.done || '' })) };
  };
  return { F, S, ev, frames, st, start, tick, res, over: () => over, stars: () => stars, pct };
}

// ---------- the track: where you were and what you pressed, each tick, as short text ----------
// Each tick is 3 characters: the step in x and z (in 1/20 units, -43..43) and the buttons (0-7).
// A big jump is written whole: ~x,z,b (base 36). |n| repeats the last tick n more times (standing still swinging).
const SGT_A = (() => { let s = ''; for (let c = 35; c <= 122; c++) if (c !== 92) s += String.fromCharCode(c); return s; })(), SGT_O = 43;
function sgTrackEnc(start, ticks) {
  let [px, pz] = start, out = '', last = null, rep = 0, lastTok = '';
  const flush = () => { if (!rep) return; out += rep <= 2 ? lastTok.repeat(rep) : `|${rep.toString(36)}|`; rep = 0; };
  for (const [x, z, b] of ticks) {
    const dx = x - px, dz = z - pz; px = x; pz = z;
    if (Math.abs(dx) <= SGT_O && Math.abs(dz) <= SGT_O) {
      const tok = SGT_A[dx + SGT_O] + SGT_A[dz + SGT_O] + b;
      if (last && tok === lastTok) { rep++; continue; }
      flush(); out += tok; lastTok = tok; last = 1;
    } else { flush(); out += `~${x.toString(36)},${z.toString(36)},${b}`; lastTok = SGT_A[SGT_O] + SGT_A[SGT_O] + b; last = 1; }
  }
  flush(); return out;
}
function sgTrackDec(start, s) {
  const out = []; let [px, pz] = start, i = 0, lt = null;
  while (i < s.length) {
    const c = s[i];
    if (c === '|') { const j = s.indexOf('|', i + 1), n = parseInt(s.slice(i + 1, j), 36); for (let r = 0; r < n; r++) { px += lt[0]; pz += lt[1]; out.push([px, pz, lt[2]]); } i = j + 1; continue; }
    if (c === '~') { const j = s.indexOf(',', i), k = s.indexOf(',', j + 1); px = parseInt(s.slice(i + 1, j), 36); pz = parseInt(s.slice(j + 1, k), 36); const b = +s[k + 1]; out.push([px, pz, b]); lt = [0, 0, b]; i = k + 2; continue; }
    const dx = SGT_A.indexOf(s[i]) - SGT_O, dz = SGT_A.indexOf(s[i + 1]) - SGT_O, b = +s[i + 2]; px += dx; pz += dz; out.push([px, pz, b]); lt = [dx, dz, b]; i += 3;
  }
  return out;
}
const sgTrackStart = (d, side) => { const st = hhStOf(d || {}), [x, z] = hxPos(...hxQR(sgSpawn(st, side || 0))); return [Math.round(x * SGL.q), Math.round(z * SGL.q)]; };
// replay a played run from its track: exactly the same result
function sgLiveRun(d, ch, A, seed, tr) {
  if (ch?.army && typeof sgArmyRun === 'function') return sgArmyRun(d, ch, A, seed, tr); // 2.122: a played army siege
  const L = sgLive(d, ch, A, seed);
  for (const [x, z, b] of sgTrackDec(sgTrackStart(d, ch.side), tr || '')) { if (L.over()) break; L.tick(x / SGL.q, z / SGL.q, b); }
  return L.res();
}

// ---------- playing ----------
const sgpAtk = () => !!SGP && !SGP.dead && (SGP.atkMouse || SGP.atkKey);
// mode 'test' (your own island, nothing counts) or 'march' (a real run in a war)
async function sgpStart(mode) {
  if (SGP?.on || !HI.doc) return;
  if (!window.THREE || !IS3.R || (typeof shell2D === 'function' && shell2D())) { toast('🎮 Play it yourself', 'Playable sieges need the 3D view. Use ⚔️ Attack to auto-battle instead.'); return; }
  if (!heroReady()) { if (HERO.fail) { toast('🎮 Play it yourself', 'Your character couldn\'t load. Use ⚔️ Attack to auto-battle instead.'); return; } toast('🎮 Play it yourself', 'Getting your character ready…'); const g = await heroLoad(); if (g && view === 'islands') sgpStart(mode); return; }
  const B = sgBrief(), ch = { side: B.side, prio: B.prio, when: B.when, live: 1 }, real = mode === 'march';
  let W = null, seed = 'test|' + hsState().id + '|' + Date.now(), d = HI.doc, i = 0;
  if (real) {
    const V = SG_VIS; if (!V?.home || V.why !== 'march') return;
    W = sgDoc(V.home.doc).war; if (!W || Date.now() < W.open || Date.now() >= W.end) { toast('Siege', 'The siege window isn\'t open.'); return; }
    i = (W.runs?.[HI.uid] || []).length; if (i >= sgRunsPer(W) || !W.vol?.[HI.uid] || SGS.cfg?.paused) return;
    seed = `${W.id}|${HI.uid}|${i}`; d = sgSnap(HI.doc);
  }
  const A = real ? sgRoundA(sgAttacker()) : sgAttacker(), L = sgLive(d, ch, A, seed), q = SGL.q;
  const sk = SG_SKILL[A.cls] || SG_SKILL[''];
  SGP = { on: true, mode, real, W, i, d, ch, A, seed, L, st: hhSaved(), gone: new Set(), spawn: [L.F.x, L.F.z], acc: 0, ticks: [], start: [Math.round(L.F.x * q), Math.round(L.F.z * q)], skN: sk[0], skillReq: false, atkMouse: false, atkKey: false, root: 0, pose: null, dead: false, evI: 0, endT: 0 };
  ui.isPanel = null; ui.isSel = null; ui.hxP = null; ui.hiMenu = null;
  if (HX3.sgMark) { HX3.sgMark.parent?.remove(HX3.sgMark); HX3.sgMark = null; }
  ui.sgRun = { live: true, res: { ev: L.ev, S: L.S, max: A.max, t: 0, sum: L.res().sum }, A, B: { ...B }, rt: 0, speed: 2, follow: false, done: false };
  WK.cells = null; wkToggle(true);
  if (!WK.on) { SGP = null; ui.sgRun = null; render(); return; }
  sgpFxInit();
  if (typeof sfx === 'function') sfx('start');
  if (real) { // the run counts from now: saved as 0 stars, updated at the end
    const run = { u: HI.uid, n: HI.user, s: 0, p: 0, sd: seed, ch, A, sn: sgHash(JSON.stringify(d)), b: [], at: Date.now(), lv: 1 };
    const ok = await sgHomeWrite(h => {
      const G = sgG(h), WW = G.war; if (!WW || WW.id !== W.id || !WW.vol?.[HI.uid]) return false;
      const mine = WW.runs?.[HI.uid] || []; if (mine.length >= sgRunsPer(WW) || Date.now() >= WW.end) return false;
      WW.runs = { ...(WW.runs || {}), [HI.uid]: [...mine, run] }; WW.sn = WW.sn || {}; if (!WW.sn[run.sn] && Object.keys(WW.sn).length < SGW.snaps) WW.sn[run.sn] = d;
    });
    if (!ok && SGP?.on) { toast('Siege', 'Couldn\'t start the run (no connection, or it\'s used up). Nothing was counted.'); SGP.cancel = true; sgpEnd('cancel'); return; }
    if (SGP) SGP.saved = true;
  }
}
// each frame of walk mode: tick the sim at 0.1 s with where you are, then draw guards, shots and the HUD
function sgpFrame(dt) {
  const P = SGP; if (!P?.on) return;
  const L = P.L, R = ui.sgRun, q = SGL.q;
  if (P.dead) { P.endT -= dt; if (P.endT <= 0) sgpEnd('dead'); }
  else {
    P.acc += dt;
    while (P.acc >= SG.dt && !L.over()) {
      P.acc -= SG.dt;
      const x = Math.round(WK.x * q), z = Math.round(WK.z * q), b = (sgpAtk() ? 1 : 0) | (WK.roll > 0 ? 2 : 0) | (P.skillReq ? 4 : 0);
      P.skillReq = false; P.ticks.push([x, z, b]); L.tick(x / q, z / q, b);
    }
    P.root = L.F.root;
    P.pose = L.F.hp <= 0 ? 'Death_A' : sgpAtk() ? '1H_Melee_Attack_Chop' : L.F.root > 0 ? 'Hit_A' : null;
    if (L.over()) { if (L.F.hp <= 0) { P.dead = true; P.endT = 1.6; WK.keys = {}; if (typeof sfx === 'function') sfx('deny'); } else sgpEnd(L.S.every(s => s.hp <= 0) ? 'all' : 'time'); }
  }
  if (!SGP?.on || !R) return;
  R.rt = L.F.t; R.res.t = L.F.t;
  // what's broken no longer blocks you, and its model crumbles
  const fr = L.frames[L.frames.length - 1] || [L.F.x, L.F.y, L.F.z, L.F.hp, 'idle', 0, []];
  if (SGR.world !== IS3.world) sgpFxWorld();
  while (SGR.evI < L.ev.length) {
    const e = L.ev[SGR.evI++];
    if (e.kind === 'break') { for (const k of L.S[e.i].hexes) P.gone.add(k); WK.cells = null; }
    if (e.kind === 'shot' || e.kind === 'trap') sgpHitFx(e);
    sgReplayEv(e, R, WK.x, WK.y, WK.z);
  }
  sgpGuards(fr, dt);
  sgpFx();
  sgHudUpdate(R, fr);
}
// a red flash when something hurts you
function sgpHitFx(e) {
  const el = document.getElementById('sghud'); if (!el) return;
  el.classList.remove('sg-ouch'); void el.offsetWidth; el.classList.add('sg-ouch');
}
// end the run: 'all' (everything broken), 'time', 'dead', 'retreat', 'left' (walked off another way), 'cancel'
async function sgpEnd(why) {
  const P = SGP; if (!P?.on || P.ending) return; P.ending = true;
  const L = P.L, res = L.res(), R = ui.sgRun;
  if (P.saved || !P.real) res.tr = sgTrackEnc(P.start, P.ticks);
  P.on = false;
  if (WK.on) wkToggle(false);
  if (document.pointerLockElement) document.exitPointerLock();
  SGP = null;
  if (why === 'cancel' || !R) { sgReplayStop(); ui.sgRun = null; render(); return; }
  R.res = res; R.rt = res.t + 1; R.done = true; R.why = why; R.seed = P.seed; R.ch = P.ch;
  if (P.real && P.saved) {
    R.saving = true; render();
    const run = { u: HI.uid, n: HI.user, s: res.stars, p: res.pct, sd: P.seed, ch: P.ch, A: P.A, sn: sgHash(JSON.stringify(P.d)), b: res.S.filter(s => s.left <= 0 && ['bld', 'tower', 'guard'].includes(s.kind)).map(s => s.id), at: Date.now(), tr: res.tr };
    const ok = await sgHomeWrite(h => {
      const WW = sgG(h).war; if (!WW || WW.id !== P.W.id) return false;
      const mine = [...(WW.runs?.[HI.uid] || [])], j = mine.findIndex(r => r.sd === P.seed); if (j < 0) return false;
      mine[j] = { ...run, at: mine[j].at }; WW.runs = { ...WW.runs, [HI.uid]: mine };
    });
    if (ok) {
      const K = P.W.K * (P.W.rev ? SGW.rev : 1), rl = Math.round(SGW.rew[res.stars] * K), gear = res.stars >= 2 && typeof ftRollGear === 'function' ? ftRollGear() : null;
      ftAddCurrency(rl, rl); save();
      R.real = { l: rl, gear: gear ? `${gear.e} ${gear.n}` : '' };
    } else { R.real = { l: 0, gear: '' }; toast('Siege', 'Couldn\'t save the result. The run counts as 0 stars.'); }
    R.saving = false;
  }
  render();
  if (typeof sfx === 'function') sfx(res.stars >= 2 ? 'success' : 'deny');
}

// ---------- drawing: guards, shots, crumbling buildings ----------
function sgpFxInit() {
  sgReplayStop(true);
  const g = SGR.g = new THREE.Group(); IS3.scene.add(g);
  const ban = SGR.ban = new THREE.Group(); is3mesh(new THREE.CylinderGeometry(.02, .02, .8, 5), '#5c3d24', 0, .4, 0, ban); is3mesh(new THREE.BoxGeometry(.35, .22, .02), '#ff5b3d', .18, .68, 0, ban, true); ban.visible = false; g.add(ban);
  SGR.H = { root: new THREE.Group(), play() { }, update() { } }; SGR.ring = new THREE.Group();
  SGR.gs = {}; SGR.fx = []; SGR.hid = {}; SGR.evI = 0; SGR.last = performance.now();
  sgpFxWorld();
}
// the island's models by hex, so broken ones can be hidden (again, if the island was redrawn)
function sgpFxWorld() {
  SGR.world = IS3.world; SGR.byHex = {}; if (!IS3.world) return;
  IS3.world.traverse(o => { if (o.userData?.hk) (SGR.byHex[o.userData.hk] = SGR.byHex[o.userData.hk] || []).push(o); });
  for (const k of SGP?.gone || []) for (const o of SGR.byHex[k] || []) if (o.visible) { o.visible = false; (SGR.hid[k] = SGR.hid[k] || []).push(o); }
}
function sgpGuards(f, dt) {
  const seen = new Set(), st = SGP?.st || hhSaved();
  for (const [gi, gx, gz, ghp, gact] of f[6] || []) {
    seen.add(gi); let G = SGR.gs[gi];
    if (!G) { let gh = null; try { if (heroReady()) gh = heroMake({ outfit: 'Knight', cls: hsHouse(hhHid())?.col, scale: WK_C.scale * 1.05, spec: { ...avatarSpec(), hair: 'h_short' }, house: hhHid() }); } catch (e) { } if (!gh) { const w = new THREE.Group(); is3mesh(new THREE.CylinderGeometry(.12, .12, .5, 8), '#4dabf7', 0, .25, 0, w); gh = { root: w, play() { }, update() { } }; } SGR.g.add(gh.root); G = SGR.gs[gi] = { H: gh }; if (typeof sfx === 'function') sfx('clank'); }
    G.H.root.position.set(gx, hxHt(hxFromXZ(gx, gz), st), gz); G.H.root.rotation.y = Math.atan2(WK.x - gx, WK.z - gz); G.H.root.visible = ghp > 0;
    G.H.play(ghp <= 0 ? 'Death_A' : gact === 'hit' ? '1H_Melee_Attack_Slice_Diagonal' : 'Running_A', { loop: ghp > 0 }); G.H.update(dt);
  }
  for (const [gi, G] of Object.entries(SGR.gs)) if (!seen.has(+gi)) G.H.root.visible = false;
}
function sgpFx() {
  const now = performance.now();
  SGR.fx = SGR.fx.filter(o => {
    const q = (now - o.t0) / o.dur; if (q >= 1) { SGR.g.remove(o.m); return false; }
    if (o.from) o.m.position.set(o.from[0] + (WK.x - o.from[0]) * q, o.from[1] + (WK.y + .35 - o.from[1]) * q + Math.sin(q * Math.PI) * (o.arc || 0), o.from[2] + (WK.z - o.from[2]) * q); // shots fly at you
    if (o.grow) { o.m.scale.setScalar(1 + q * o.grow); o.m.material.opacity = 1 - q; }
    return true;
  });
  if (SGR.ban?.visible && !SGR.ban.userData.set) { SGR.ban.userData.set = 1; SGR.ban.position.set(WK.x + .25, WK.y, WK.z + .15); }
}

// ---------- buttons ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-sg="play"],[data-sg="retreat"],[data-sg="rewatch"]'); if (!el) return;
  const a = el.dataset.sg;
  if (a === 'play') { if (ui.sgRun) { sgReplayStop(); ui.sgRun = null; } sgpStart(SG_VIS?.why === 'march' ? 'march' : 'test'); }
  else if (a === 'retreat') { if (SGP?.on && confirm('Retreat now? The run ends here and keeps the stars you have.')) sgpEnd('retreat'); }
  else if (a === 'rewatch') { const R = ui.sgRun; if (!R?.res?.frames) return; ui.sgRun = { res: R.res, A: R.A, B: R.B, rt: 0, speed: 2, follow: !R.army, done: false, real: R.real, watch: R.watch, live: false, army: R.army }; render(); sgReplayStart(); }
});
