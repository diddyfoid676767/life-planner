'use strict';
/* 2.141 Troop stage T7: the 🛠️ Siege Workshop (siege-troops plan, section 4d). Loaded after allies.js.
   - A house island building (house level 7, War tab). It builds siege engines for everyone in the house:
     level 1 a 🪵 Battering ram, level 2 and up a ☄️ Catapult as well. The engine's level is the Workshop's.
   - Before you attack (the army picker), pick one engine to bring (or none). It takes no army space and is dropped
     on the coast like a troop (its own card on the bar). Only v7 runs have engines (SGA.engines in siege4.js).
   - The models are made here from simple shapes (no model pack has siege engines), and get iron bands at level 3
     and gold trim at level 5. */

// ---------- the building ----------
function sgeShop(col) {
  const g = new THREE.Group();
  const h = hxModel('building_home_B', col); h.position.set(-.2, 0, -.2); h.scale.setScalar(.75); g.add(h);
  is3mesh(new THREE.BoxGeometry(.75, .05, .5), '#8a6a48', .35, .03, .45, g); // the yard
  const lg = is3mesh(new THREE.CylinderGeometry(.06, .06, .7, 6), '#7a5533', .35, .12, .45, g); lg.rotation.z = Math.PI / 2; // a log being worked
  I2M.part(g, 'flag_' + col, col, -.7, .5, 0, 1.3);
  return g;
}
const SGE_LOOK = {
  make: sgeShop,
  lvx(g, lv, col) { // a small engine waiting in the yard, then more, then gold
    if (lv >= 2) { const c = sgeModel('cata', lv, .45); c.root.position.set(.62, .06, -.05); c.root.rotation.y = -.6; g.add(c.root); }
    if (lv >= 3) { const r = sgeModel('ram', lv, .4); r.root.position.set(.1, .06, .7); r.root.rotation.y = .9; g.add(r.root); }
    if (lv >= 4) I2M.part(g, 'flag_' + col, col, .75, .7, 0, 1.5);
    if (lv >= 5) { const c = is3mesh(new THREE.OctahedronGeometry(.1, 0), '#ffd43b', -.2, 1.55, -.2, g, true); c.scale.y = 1.5; }
  },
};
Object.assign(HH_LOOK, { siegews: SGE_LOOK });
HI_ITEMS.push({ id: 'siegews', u: 7, n: 'Siege Workshop', e: '🛠️', l: 900, x: 900, t: 'week', tab: 'war', d: 'Builds siege engines for the house\'s attacks: a battering ram, then a catapult from level 2. Each attack brings one', st: [['Engines', lv => lv >= 2 ? '🪵 Ram, ☄️ Catapult' : '🪵 Ram'], ['Engine level', lv => lv]] });

// the working Workshop's level in our house document (0 = none), and the engines it has
const sgeLv = (d = typeof alHome === 'function' ? alHome() : HI.doc) => typeof i2HLv === 'function' ? i2HLv('siegews', d || {}) : 0;
const sgeOpen = lv => Object.keys(SGA.engines).filter(t => lv >= SGA.engines[t].ws);
// the engine that goes with a run: { t, lv } or null
function sgeForRun() {
  if (!hsState().id) return null;
  const lv = sgeLv(), t = ui.sgEng; if (!lv || !t || !sgeOpen(lv).includes(t)) return null;
  return { t, lv };
}
// under the army picker
function sgePickHtml() {
  if (!hsState().id) return '';
  const lv = sgeLv();
  if (!lv) return `<div class="sge-pick muted small-text">🛠️ Build a Siege Workshop on the house island (house level 7) to bring a battering ram or a catapult.</div>`;
  const open = sgeOpen(lv), cur = open.includes(ui.sgEng) ? ui.sgEng : '';
  const b = (t, e, n, d) => `<button class="al-row ${cur === t ? 'on' : ''}" data-sge="pick" data-t="${t}" title="${esc(d)}"><b>${cur === t ? '✔' : e}</b><span>${esc(n)}<small>${esc(d)}</small></span></button>`;
  return `<div class="al-pick sge-pick"><div class="ftlbl">🛠️ Siege engine <span class="muted">(Workshop level ${lv}, no army space)</span></div><div class="al-rows">${b('', '➖', 'None', 'Just your army')}${Object.keys(SGA.engines).map(t => { const C = SGA.engines[t]; return open.includes(t) ? b(t, C.e, `${C.n} · Lv ${lv}`, C.d) : `<div class="al-row off"><b>🔒</b><span>${esc(C.n)}<small>Workshop level ${C.ws}</small></span></div>`; }).join('')}</div></div>`;
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-sge="pick"]'); if (!el) return;
  ui.sgEng = el.dataset.t || ''; render();
});

// ---------- the engine models ----------
// { root, play, update, swing, speed, dispose, tm } like a troop's, so the siege draws it the same way
function sgeModel(t, lv = 1, k = 1) {
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g); g.scale.setScalar(k);
  const wood = '#8a5a35', dark = '#5c3d24', iron = lv >= 5 ? '#ffd43b' : '#6c757d', W = [];
  const wheel = (x, z, r = .16) => { const w = is3mesh(new THREE.CylinderGeometry(r, r, .07, 10), dark, x, r, z, g); w.rotation.z = Math.PI / 2; W.push(w); if (lv >= 3) { const h = is3mesh(new THREE.CylinderGeometry(r * .35, r * .35, .09, 8), iron, x, r, z, g); h.rotation.z = Math.PI / 2; } };
  const parts = {};
  if (t === 'ram') {
    for (const [x, z] of [[-.28, -.35], [.28, -.35], [-.28, .35], [.28, .35]]) wheel(x, z);
    is3mesh(new THREE.BoxGeometry(.5, .08, .95), wood, 0, .25, 0, g);
    for (const [x, z] of [[-.22, -.38], [.22, -.38], [-.22, .38], [.22, .38]]) is3mesh(new THREE.BoxGeometry(.06, .5, .06), wood, x, .52, z, g);
    const roof = new THREE.Group(); roof.position.y = .8; g.add(roof);
    for (const s of [-1, 1]) { const r = is3mesh(new THREE.BoxGeometry(.36, .04, 1.05), lv >= 2 ? '#a0522d' : wood, s * .14, 0, 0, roof); r.rotation.z = s * -.6; }
    const log = parts.log = new THREE.Group(); log.position.set(0, .48, 0); g.add(log);
    const l = is3mesh(new THREE.CylinderGeometry(.09, .09, 1.2, 8), '#6b4a2e', 0, 0, .15, log); l.rotation.x = Math.PI / 2;
    const hd = is3mesh(new THREE.CylinderGeometry(.13, .1, .18, 8), iron, 0, 0, .78, log); hd.rotation.x = Math.PI / 2;
    if (lv >= 4) for (const z of [-.2, .3]) { const b = is3mesh(new THREE.TorusGeometry(.1, .02, 4, 10), iron, 0, 0, z, log); }
  } else {
    for (const [x, z] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) wheel(x, z, .14);
    is3mesh(new THREE.BoxGeometry(.55, .08, .8), wood, 0, .2, 0, g);
    for (const s of [-1, 1]) { const p = is3mesh(new THREE.BoxGeometry(.06, .45, .06), wood, s * .2, .45, -.05, g); }
    is3mesh(new THREE.CylinderGeometry(.04, .04, .5, 6), dark, 0, .62, -.05, g).rotation.z = Math.PI / 2;
    const arm = parts.arm = new THREE.Group(); arm.position.set(0, .62, -.05); g.add(arm);
    const a = is3mesh(new THREE.BoxGeometry(.06, .06, .9), '#6b4a2e', 0, 0, -.25, arm);
    const cup = is3mesh(new THREE.SphereGeometry(.1, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), iron, 0, .06, -.68, arm); cup.rotation.x = Math.PI;
    is3mesh(new THREE.IcosahedronGeometry(.07, 0), '#868e96', 0, .1, -.68, arm);
    is3mesh(new THREE.BoxGeometry(.22, .18, .18), '#495057', 0, -.08, .25, arm); // the counterweight
    arm.rotation.x = -.5;
  }
  if (lv >= 5) { const r = is3mesh(new THREE.TorusGeometry(.62, .04, 4, 18), '#ffd43b', 0, .05, 0, g, true); r.rotation.x = Math.PI / 2; }
  let act = 'Idle', sw = 0, sp = 1, dead = 0;
  return {
    root, tm: true, eng: t,
    play(a) { act = a; },
    swing() { return 'hit'; },
    speed(v) { sp = v || 1; },
    update(dt) {
      dt = (dt || 0) * sp;
      if (act === 'Death_A') { dead = Math.min(1, dead + dt * 1.5); g.rotation.z = dead * .5; g.position.y = -dead * .15; return; }
      dead = 0; g.rotation.z = 0; g.position.y = 0;
      if (/Walk|Run/.test(act)) for (const w of W) w.rotation.x += dt * 4;
      if (act === 'hit') sw += dt; else sw = 0;
      if (parts.log) parts.log.position.z = act === 'hit' ? -.18 + Math.abs(Math.sin(sw * 3)) * .3 : 0;
      if (parts.arm) { const c = (sw % 2) / 2; parts.arm.rotation.x = act === 'hit' ? (c < .15 ? -.5 + c / .15 * 1.7 : 1.2 - (c - .15) / .85 * 1.7) : -.5; }
    },
    dispose() { root.traverse(m => { if (m.isMesh) { m.geometry.dispose(); } }); },
  };
}
