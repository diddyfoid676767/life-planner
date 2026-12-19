'use strict';
/* 2.134 Troop stage T1 (siege-troops plan, sections 3, 4 and 7). Loaded after isle2.js.
   - ⛺ War Camp (player level 6): army space 12 → 20 / 26 / 32 / 38 / 44 by level. From player level 18 a
     second camp tops it up, to 48 at most.
   - 🎯 Drill Yard (player level 7): upgrades your troop types, one at a time (its own queue, not a builder),
     1 to 3 days, cheaper in time with the Practice Range (−5% a level). Its level caps troop levels:
     yard 1 → level 2, 2 → 3, 3 → 3, 4 → 4, 5 → 5. Troop levels multiply health and damage
     (×1 / 1.12 / 1.25 / 1.4 / 1.55) and never go down.
   - Tier 1 troops are all open from the start: Swordsman, Archer, Brute, Healer, and the new Scamp (loot first)
     and Boomcap (walls first). Tier 2 and 3 come in later stages and are gated here already.
   - Saved armies: up to 3 named armies on the army picker.
   - House power counts your army too (trArmyK, in sgMyPow).
   Everything lives in your island state (hxState().army): tl = troop levels, up = the upgrade going on,
   sv = saved armies, last = the army you picked last. Runs carry their own troop levels (ch.tl). */

const TR = {
  base: 12, camp: [20, 26, 32, 38, 44], camp2: [1, 2, 2, 3, 4], cap: 48, camp2Lv: 18,
  yardCap: [2, 3, 3, 4, 5],                          // max troop level by Drill Yard level
  cost: { 1: 120, 2: 250, 3: 400 }, costK: 1.6,     // to level 2, then ×1.6 a level
  days: [0, 1, 2, 2, 3],                             // days to reach each level
  rangeCut: .05,                                     // Practice Range: −5% upgrade time a level
  tiers: { 1: { u: 0, yard: 0 }, 2: { u: 8, yard: 2 }, 3: { u: 14, yard: 3 } },
  saves: 3, armyK: .1, armyTop: 6, // 2.140: house power averages your best 6 troop levels
};
const trSt = () => { const st = hxState(); st.army = st.army || {}; return st.army; };

// ---------- the War Camp: army space ----------
// levels of the camps that are working (built, not broken, joined by road), biggest first
function trCamps(st = hxState()) {
  return Object.keys(st.b).filter(k => st.b[k].id === 'camp').map(k => {
    const c = hxCond(k, today(), st); if (!c || c === 'build' || c === 'broken' || !hxLinked(k, hxLinks(st), st)) return 0;
    return hxLvOn(st.b[k]);
  }).filter(Boolean).sort((a, b) => b - a);
}
function trSpace(st) {
  try { const c = trCamps(st); if (!c.length) return TR.base; return Math.min(TR.cap, TR.camp[c[0] - 1] + (c[1] ? TR.camp2[c[1] - 1] : 0)); } catch (e) { return TR.base; }
}

// ---------- the Drill Yard: troop levels ----------
function trYardLv(st = hxState()) {
  const k = Object.keys(st.b).find(k => st.b[k].id === 'drill'); if (!k) return 0;
  const c = hxCond(k, today(), st); if (!c || c === 'build' || c === 'broken' || !hxLinked(k, hxLinks(st), st)) return 0;
  return hxLvOn(st.b[k]);
}
const trMaxLv = (yard = trYardLv()) => yard ? TR.yardCap[yard - 1] : 1;
// a finished upgrade becomes the troop's level
function trFold() {
  const A = trSt(), u = A.up; if (!u || Date.now() < u.r) return false;
  A.tl = { ...(A.tl || {}), [u.t]: Math.max(A.tl?.[u.t] || 1, u.lv) }; delete A.up;
  const C = SGA.types[u.t]; if (C && typeof toast === 'function') setTimeout(() => toast(`🎯 ${C.ns} reached level ${u.lv}`, `${Math.round((SGA.lvm[u.lv - 1] - 1) * 100)}% more health and damage than level 1.`), 0);
  if (typeof save === 'function') save();
  return true;
}
function trLevels() {
  try { trFold(); } catch (e) { }
  const tl = (typeof hxState === 'function' && hxState().army?.tl) || {};
  return Object.fromEntries(SGA.order.map(t => [t, Math.max(1, Math.min(5, tl[t] || 1))]));
}
const trTier = t => SGA.types[t]?.tier || 1;
function trOpen(t) { const T = TR.tiers[trTier(t)]; return !T || (hxLv() >= T.u && trYardLv() >= T.yard); }
function trLockWhy(t) { const T = TR.tiers[trTier(t)]; return T ? `Needs player level ${T.u} and a level ${T.yard} Drill Yard` : 'Locked'; }
// cost of taking troop t to level lv: Lumen and Ember, by its tier (melee troops cost mostly Ember)
function trCost(t, lv) { const C = SGA.types[t], all = (TR.cost[trTier(t)] || 120) * Math.pow(TR.costK, lv - 2); return { l: Math.round(all * (1 - (C.ek ?? .5))), x: Math.round(all * (C.ek ?? .5)) }; }
function trRangeLv() { try { const o = typeof i2On === 'function' && i2On('range'); return o ? o.lv : 0; } catch (e) { return 0; } }
const trDays = lv => TR.days[lv - 1] * (1 - TR.rangeCut * trRangeLv());
function trUpgrade(t) {
  trFold();
  const A = trSt(), lv = trLevels()[t] + 1, yard = trYardLv(), c = trCost(t, lv), C = SGA.types[t];
  if (!C || A.up || !yard || lv > trMaxLv(yard) || !trOpen(t) || !hxCan(c.l, c.x)) { if (typeof sfx === 'function') sfx('deny'); return; }
  ftTake(c.l, c.x);
  A.up = { t, lv, r: Date.now() + Math.round(trDays(lv) * 86400000), at: Date.now() };
  save(); if (typeof sfx === 'function') sfx('levelup');
  toast(`🎯 Training ${C.ns} to level ${lv}`, `Ready in ${trTimeLeft(A.up.r)}.`); render();
}
function trTimeLeft(r) { const ms = Math.max(0, r - Date.now()), h = Math.ceil(ms / 3600000); return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : h > 1 ? `${h}h` : `${Math.max(1, Math.ceil(ms / 60000))}m`; }

// ---------- saved armies and your last pick ----------
const trLast = () => { try { const a = hxState().army?.last; return a && typeof a === 'object' ? a : null; } catch (e) { return null; } };
function trRemember(a) { const A = trSt(); A.last = { ...a }; save(); }
function trSavedHtml(cur) {
  const sv = trSt().sv || [], same = a => SGA.order.every(t => (a[t] || 0) === (cur[t] || 0));
  const chip = (x, i) => `<span class="tr-sv ${same(x.a) ? 'on' : ''}"><button class="btn tiny ${same(x.a) ? 'primary' : ''}" data-tr="svload" data-i="${i}" title="${esc(SGA.order.filter(t => x.a[t]).map(t => `${x.a[t]} ${SGA.types[t].ns}`).join(', '))}">${esc(x.n)}</button><button class="btn tiny ghost" data-tr="svdel" data-i="${i}" title="Forget this army">✕</button></span>`;
  return `<div class="tr-svs"><span class="muted small-text">Saved:</span>${sv.map(chip).join('')}${sv.length < TR.saves ? `<button class="btn tiny" data-tr="svsave">💾 Save this army</button>` : ''}</div>`;
}
function trPickNote() {
  const st = hxState(), lv = hxLv(), camps = Object.values(st.b).filter(s => s.id === 'camp').length, sp = trSpace(st), yard = Object.values(st.b).some(s => s.id === 'drill');
  const tips = [];
  if (!camps) tips.push(lv >= 6 ? '⛺ Build a War Camp on your island for more army space.' : '⛺ A War Camp (player level 6) gives you more army space.');
  else if (sp === TR.base) tips.push('⛺ Your War Camp isn\'t working (still building, broken, or no road to your hall).');
  if (!yard) tips.push(lv >= 7 ? '🎯 Build a Drill Yard to level up your troops.' : '🎯 A Drill Yard (player level 7) levels up your troops.');
  return tips.length ? `<p class="muted small-text">${tips.join(' ')}</p>` : '';
}

// ---------- army strength (for house power) ----------
// 1 for a new player (12 space, all level 1), up to about 1.5 for a full camp of level 5 troops
function trArmyK() {
  // 2.140: the average over your best 6 troop types (an army only uses a few), so opening a new tier never lowers it
  try { const L = trLevels(), top = SGA.order.filter(t => trOpen(t)).map(t => SGA.lvm[L[t] - 1]).sort((a, b) => b - a).slice(0, TR.armyTop || 6), m = top.reduce((a, v) => a + v, 0) / Math.max(1, top.length); return Math.round((1 + TR.armyK * (trSpace() / TR.base * m - 1)) * 1000) / 1000; } catch (e) { return 1; }
}

// ---------- the Drill Yard panel ----------
function trDrillHtml() {
  trFold();
  const A = trSt(), L = trLevels(), yard = trYardLv(), cap = trMaxLv(yard), me = sgAttacker();
  const row = t => {
    const C = SGA.types[t], lv = L[t], nx = lv + 1, open = trOpen(t), m = SGA.lvm[lv - 1], up = A.up?.t === t;
    const hp = Math.round(C.hp * me.max * m), dmg = C.heal ? `heals ${Math.round(C.heal * me.max * m)}/s` : `${Math.round(C.dps * (me.body + me.mind * .4) * m)} dmg/s`;
    let act = '';
    if (!open) act = `<span class="muted small-text">🔒 ${esc(trLockWhy(t))}</span>`;
    else if (up) act = `<span class="tr-up">⏳ Level ${A.up.lv} in ${trTimeLeft(A.up.r)}<i style="width:${Math.round(Math.min(1, (Date.now() - A.up.at) / Math.max(1, A.up.r - A.up.at)) * 100)}%"></i></span>`;
    else if (lv >= 5) act = '<span class="muted small-text">Max level</span>';
    else if (nx > cap) act = `<span class="muted small-text">🔒 ${yard ? `Drill Yard level ${TR.yardCap.findIndex(x => x >= nx) + 1}` : 'Needs a working Drill Yard'}</span>`;
    else { const c = trCost(t, nx), ok = !A.up && hxCan(c.l, c.x); act = `<button class="btn small ${ok ? 'primary' : ''}" data-tr="up" data-t="${t}" ${ok ? '' : 'disabled'} title="${A.up ? 'The Drill Yard trains one troop at a time' : ''}">⬆️ Level ${nx} · ${hxCost(c.l, c.x)} · ${lvDays(Math.max(1, Math.ceil(trDays(nx))))}</button>`; }
    return `<div class="tr-row ${open ? '' : 'off'}"><b class="tr-e">${C.e}</b><div class="tr-main"><b>${C.n}</b> ${lvStars(lv, 5)}<small>${esc(C.d)} · ${C.sz} space</small><small class="muted">Level ${lv}: ${hp} health, ${dmg}${lv < 5 && open ? ` · level ${nx}: +${Math.round((SGA.lvm[nx - 1] / m - 1) * 100)}%` : ''}</small></div><div class="tr-act">${act}</div></div>`;
  };
  return `<p class="small-text">Train one troop type at a time. Levels never go down, and every level gives that troop more health and damage. Troops also grow with your own stats, so studying and training make your whole army stronger.</p>
    <p class="muted small-text">Drill Yard level ${yard || '–'}: troops up to level ${cap}. Army space ${trSpace()} (War Camp).${trRangeLv() ? ` Practice Range: −${Math.round(trRangeLv() * TR.rangeCut * 100)}% training time.` : ''}</p>
    <div class="tr-list">${SGA.order.map(row).join('')}</div>`;
}
function trArmyPanel() {
  return `<p class="small-text">Pick the army you'll take into sieges. It's ready straight away: no training time and no cost per attack.</p>${sgaPickHtml(sgAttacker())}`;
}

// ---------- the two buildings ----------
const TR_MAKE = {
  camp(col) {
    const g = new THREE.Group(); I2M.plate(g, .95, '#a38b5c');
    I2M.part(g, 'tent', col, -.38, -.3, .5, 1.5, .08); I2M.part(g, 'tent', col, .42, -.2, -.4, 1.4, .08);
    I2M.part(g, 'campfire', col, 0, .35, 0, 1.3, .08);
    I2M.part(g, 'flag_' + col, col, .65, .5, 0, 1.3, .08);
    return g;
  },
  drill(col) {
    const g = new THREE.Group(); I2M.plate(g, .95, '#b49a6a');
    I2M.part(g, 'weaponrack', col, -.55, -.35, .5, 1.4, .08); I2M.part(g, 'target', col, .5, -.4, -.3, 1.4, .08);
    // two straw dummies
    for (const [x, z] of [[-.15, .35], [.4, .3]]) { is3mesh(new THREE.CylinderGeometry(.03, .03, .55, 5), '#6b4a2e', x, .35, z, g); is3mesh(new THREE.CylinderGeometry(.1, .12, .28, 8), '#e9c46a', x, .5, z, g); is3mesh(new THREE.SphereGeometry(.08, 8, 6), '#e9c46a', x, .72, z, g); is3mesh(new THREE.BoxGeometry(.36, .04, .04), '#6b4a2e', x, .55, z, g); }
    return g;
  },
};
const TR_LVX = {
  camp(g, lv, col) { // a tent for each level, then a banner, then a glowing fire
    const spots = [[.05, -.65, 0], [-.7, .25, .9], [.7, .1, -.9], [-.3, .7, .3]];
    for (let i = 0; i < Math.min(spots.length, lv - 1); i++) { const [x, z, r] = spots[i]; I2M.part(g, 'tent', col, x, z, r, 1.1); }
    if (lv >= 5) is3mesh(new THREE.OctahedronGeometry(.12, 0), '#ff9b4a', 0, .55, .35, g, true);
  },
  drill(g, lv, col) { // more dummies and racks
    if (lv >= 2) I2M.part(g, 'target', col, .05, -.65, 0, 1.3);
    if (lv >= 3) I2M.part(g, 'weaponrack', col, .7, .2, -.8, 1.3);
    if (lv >= 4) I2M.part(g, 'bucket_arrows', col, -.6, .3, 0, 1.4);
  },
};
HX_ITEMS.push(
  { id: 'camp', n: 'War Camp', e: '⛺', make: TR_MAKE.camp, lvx: TR_LVX.camp, l: 150, x: 400, days: 2, u: 6, b: {}, tab: 'army', get max() { return hxLv() >= TR.camp2Lv ? 2 : 1; },
    pk: lv => `Room for an army of ${TR.camp[lv - 1]} (no camp: ${TR.base}). A second camp from level ${TR.camp2Lv} adds more, up to ${TR.cap}`, st: [['Army space', lv => TR.camp[lv - 1]], ['As a second camp', lv => `+${TR.camp2[lv - 1]}`]] },
  { id: 'drill', n: 'Drill Yard', e: '🎯', make: TR_MAKE.drill, lvx: TR_LVX.drill, l: 350, x: 350, days: 3, u: 7, b: {}, tab: 'army',
    pk: lv => `Level up your troops, one type at a time, up to level ${TR.yardCap[lv - 1]}`, st: [['Max troop level', lv => TR.yardCap[lv - 1]], ['Troop tiers', lv => lv >= 3 ? 3 : lv >= 2 ? 2 : 1]] },
);
HX_SOON.length = 0; // they're real now

// popup buttons and panels (called from isle2.js)
function trPopActs(it) {
  if (it.id === 'drill') { const u = trSt().up; return `<button class="btn small primary" data-hx="panel" data-v="i2drill">🎯 Train troops${u ? ` · ${SGA.types[u.t]?.e || ''} ${trTimeLeft(u.r)}` : ''}</button>`; }
  if (it.id === 'camp') return `<button class="btn small primary" data-hx="panel" data-v="i2army">🪖 Plan your army · ${trSpace()} space</button>`;
  return '';
}
function trPanel(pn) {
  if (pn === 'i2drill') return isPanel('🎯 Drill Yard', trDrillHtml());
  if (pn === 'i2army') return isPanel('⛺ Your army', trArmyPanel());
  return '';
}
// the bubble over the Drill Yard when an upgrade is done (or the yard is idle and something can be trained)
function trBubble(it, k) {
  if (it.id !== 'drill') return '';
  const u = trSt().up; if (u && Date.now() >= u.r) return `<button class="isbub collect" data-b="${k}" data-hx="panel" data-v="i2drill">🎯 ${SGA.types[u.t]?.e || ''} Lv ${u.lv}!</button>`;
  return '';
}

// ---------- clicks ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-tr]'); if (!el) return;
  const a = el.dataset.tr, A = trSt();
  if (a === 'up') trUpgrade(el.dataset.t);
  else if (a === 'svsave') {
    const sv = A.sv || []; if (sv.length >= TR.saves) return;
    const n = (prompt('Name this army (like "Wall crack" or "Bank rush")', `Army ${sv.length + 1}`) || '').trim().slice(0, 20); if (!n) return;
    A.sv = [...sv, { n, a: sgaArmy(sgAttacker()) }]; save(); render();
  } else if (a === 'svload') { const x = (A.sv || [])[+el.dataset.i]; if (!x) return; ui.sgArmy = { ...SGA.def, ...x.a }; ui.sgArmy = sgaArmy(sgAttacker()); trRemember(ui.sgArmy); render(); }
  else if (a === 'svdel') { const sv = [...(A.sv || [])]; sv.splice(+el.dataset.i, 1); A.sv = sv; save(); render(); }
});
// a finished upgrade shows up even if you're not on the island (checked every minute)
setInterval(() => { try { if (typeof D === 'object' && D && hxState().army?.up && trFold() && view === 'islands') { HX3.sig = ''; render(); } } catch (e) { } }, 60000);
