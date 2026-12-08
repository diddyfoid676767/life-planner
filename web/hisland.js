'use strict';
/* House island (2.50, islands stage 4). One shared island per house, kept in
   one Firestore document (houses/<id>, via /api/account/house). The house pool
   (House Lumen and House Ember) is everyone's contributions minus what the
   house has spent: a fixed 10% of what each member earns goes in automatically,
   and anyone can donate extra. Leaders (2 a term, voted in during the term's
   first 2 weeks) start projects and repairs. Projects take a week, a month or
   a term; month and term projects need a house-wide vote first. Chains give no
   perk until every part is built, unless a part works alone. House perks only
   apply in weekly Warband fights. Buildings wear and break like the
   personal island (slower), are never destroyed, and are repaired from the pool. */

const HI_SHARE = .1, HI_LEADERS = 2, HI_ELIG = 200, HI_VOTE_DAYS = 14, HI_PROP_DAYS = 3, HI_MAX_BUILDING = 2;
const HI_WEAR = 28, HI_BREAK = 56, HI_LEN = { week: 7, month: 28, term: 56 };
// at = extra house fights a week; other keys are FT_BUFF battle buffs (house fights only)
const HI_ITEMS = [
  { id: 'banner', u: 1, n: 'Banner Hall', e: '🚩', m: 'hut', col: '#ffd43b', l: 300, x: 100, t: 'week', b: { sp: .03, mv: .03 } },
  { id: 'yard', u: 1, n: 'Training Yard', e: '🥋', m: 'wall', col: '#c9a26b', l: 100, x: 300, t: 'week', b: { hp: 20 } },
  { id: 'tent', u: 2, n: 'Healer\'s Tent', e: '⛺', m: 'spring', col: '#63e6be', l: 200, x: 200, t: 'week', b: { rg: 1 } },
  { id: 'signal', u: 2, n: 'Signal Fire', e: '🔥', m: 'fire', col: '#ff922b', l: 150, x: 150, t: 'week', b: { cr: .02 } },
  { id: 'library', u: 3, n: 'Great Library', e: '📚', m: 'dome', col: '#748ffc', l: 1200, x: 400, t: 'month', b: { sp: .06, wk: .05 } },
  { id: 'warforge', u: 4, n: 'War Forge', e: '⚒️', m: 'forge', col: '#868e96', l: 400, x: 1200, t: 'month', b: { mv: .06 } },
  { id: 'bastion', u: 4, n: 'Bastion', e: '🏯', m: 'tower', col: '#a0785a', l: 800, x: 800, t: 'month', b: { dr: .05, at: 1 } },
  { id: 'pier', u: 3, n: 'Pier', e: '⚓', m: 'wall', col: '#8d6e4c', l: 400, x: 400, t: 'week', ch: 'harbour', alone: { dg: .01 } },
  { id: 'beacon', u: 5, n: 'Harbour Beacon', e: '🗼', m: 'light', col: '#f8f9fa', l: 1000, x: 1000, t: 'month', ch: 'harbour', req: 'pier' },
  { id: 'steps', u: 5, n: 'Temple Steps', e: '🪜', m: 'wall', col: '#e9ecef', l: 700, x: 700, t: 'month', ch: 'temple' },
  { id: 'pillars', u: 6, n: 'Temple Pillars', e: '⛩️', m: 'shrine', col: '#f08c00', l: 900, x: 900, t: 'month', ch: 'temple', req: 'steps' },
  { id: 'sundome', u: 7, n: 'Sun Dome', e: '☀️', m: 'dome', col: '#ffa94d', l: 1500, x: 1500, t: 'term', ch: 'temple', req: 'pillars' },
  // 2.66: banks, vault, treasury and defences (hxhouse.js has how they look). Defences do nothing until sieges arrive.
  { id: 'lbank', u: 3, n: 'Lumen Bank', e: '🏦', l: 600, x: 200, t: 'week', bank: 'l', d: 'Earns the house 1% a day on up to 500 × its level of House Lumen' },
  { id: 'ebank', u: 3, n: 'Ember Bank', e: '🏦', l: 200, x: 600, t: 'week', bank: 'e', d: 'Earns the house 1% a day on up to 500 × its level of House Ember' },
  { id: 'vault', u: 4, n: 'Vault', e: '🔐', l: 500, x: 500, t: 'week', d: 'A safe store for when sieges arrive: space 2,000 × the Treasury\'s level' },
  { id: 'treasury', u: 5, n: 'Treasury', e: '💰', l: 800, x: 400, t: 'week', d: 'Gives the Vault its space, and will guard the pool from siege loot' },
  { id: 'archer', u: 3, n: 'Archer tower', e: '🏹', l: 150, x: 400, t: 'week', slot: 'tower', d: 'Fast single shots at attackers, on the ground and in the air' },
  { id: 'magetw', u: 4, n: 'Mage tower', e: '🔮', l: 400, x: 150, t: 'week', slot: 'tower', d: 'Slow splash spells at attackers on the ground (not flyers)' },
  { id: 'spike', u: 4, n: 'Spike pit', e: '📌', l: 150, x: 150, t: 'week', slot: 'trap', d: 'A hidden trap that hurts attackers, when sieges arrive' },
  { id: 'snare', u: 4, n: 'Snare', e: '🪢', l: 150, x: 150, t: 'week', slot: 'trap', d: 'A hidden trap that roots attackers, when sieges arrive' },
  { id: 'rune', u: 4, n: 'Rune trap', e: '🔯', l: 150, x: 150, t: 'week', slot: 'trap', d: 'A hidden trap that silences spells, when sieges arrive' },
  // 2.137 (troop stage T3)
  { id: 'sunlance', u: 6, n: 'Sunlance', e: '🎯', l: 500, x: 500, t: 'week', slot: 'tower', d: 'Holds a beam on one attacker that gets 4× stronger over 4 seconds. Melts big troops' },
  { id: 'gust', u: 4, n: 'Gust trap', e: '🌀', l: 150, x: 150, t: 'week', slot: 'trap', d: 'A hidden trap that throws 1 to 3 small troops (by its level) back to the coast' },
  // 2.138 (troop stage T4): the air defences
  { id: 'skybolt', u: 5, n: 'Skybolt', e: '🪁', l: 450, x: 450, t: 'week', slot: 'tower', d: 'A long-range bolt thrower that only shoots flyers, and hits them hard' },
  { id: 'skysnare', u: 5, n: 'Sky snare', e: '☁️', l: 200, x: 200, t: 'week', slot: 'trap', d: 'A hidden net that springs on the first flyer to pass over it, hurts it and holds it in the air' },
  { id: 'guard', u: 5, n: 'Guard post', e: '🛡️', l: 200, x: 200, t: 'week', slot: 'guard', d: 'Holds a housemate standing guard, when sieges arrive' },
];
const HI_CHAINS = { harbour: { n: 'Harbour', b: { wk: .08, cr: .03 } }, temple: { n: 'Sun Temple', b: { hp: 40, sp: .08, mv: .08, at: 1 } } };
const hiItem = id => HI_ITEMS.find(x => x.id === String(id).split('.')[0]);
const hiBig = it => it.t !== 'week';
const hiBuffText = b => Object.entries(b).map(([k, v]) => k === 'at' ? `+${v} house fight a week` : `${FT_BUFF[k][1]} ${FT_BUFF[k][2](v)}`).join(' · ');
const hiCost = (it, f = 1) => [it.l && `${LUMEN} ${Math.round(it.l * f)}`, it.x && `${EMBER} ${Math.round(it.x * f)}`].filter(Boolean).join(' + ');

// local bits: when you joined the island (your 10% starts then), what you donated, last known perks
const hiLocal = () => { const c = cdState(); return (c.hi = Object.assign({ from: '', don: { l: 0, e: 0 }, perks: {} }, c.hi || {})); };
function hiFrom() { if (!hsState().id) return ''; const h = hiLocal(); if (!h.from) h.from = today(); return h.from; }
function hiMine() { const w = cdWallet(), d = hiLocal().don; return { l: w.hl + (d.l || 0), e: w.he + (d.e || 0) }; }

// ---------- the shared document ----------
let HI = { doc: null, ut: '', uid: '', user: '', at: 0, busy: false, err: '' };
async function hiLoad(force) {
  const h = hsState().id;
  if (!h || HI.busy || SG_VIS || (!force && HI.h === h && Date.now() - HI.at < 60000)) return;
  HI.busy = true;
  try {
    if (!acctLoaded) await loadAccount();
    if (!acct.configured || !acct.signedIn) throw new Error('signin');
    const r = await fetch('/api/account/house?h=' + h, { cache: 'no-store' }), j = await r.json();
    if (!r.ok) throw new Error(j.error || 'failed');
    Object.assign(HI, { doc: j.doc || {}, ut: j.ut || '', uid: j.uid, user: j.user, h, err: '' });
    HI.at = Date.now(); HI.busy = false;
    await hiTidy();
  } catch (e) { HI.err = e.message; HI.at = Date.now(); HI.h = h; } // 2.63: remember which house failed, or a signed-out render loops forever
  HI.busy = false;
  hiLocal().perks = hiPerks(); save();
  if (view === 'islands' && ui.isTab === 'house') render();
}
// change the document and save it; if someone else saved first, reload and try once more
async function hiWrite(fn, again = true, quiet = false) {
  if (SG_VIS) return false; // 2.89: never write while showing another house's island
  const doc = JSON.parse(JSON.stringify(HI.doc || {}));
  if (fn(doc) === false) return false;
  const r = await fetch('/api/account/house', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ h: HI.h, ut: HI.ut, doc }) });
  if (r.status === 409 && again) { HI.at = 0; await hiLoad(true); return hiWrite(fn, false, quiet); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); if (!quiet) toast('House island', j.error === 'changed' ? 'Someone else just changed the island. Try again.' : 'Couldn\'t save: ' + (j.error || r.status) + '. Your profile may need to publish first, try again in a minute.'); return false; }
  HI.doc = doc; HI.ut = (await r.json()).ut; hiLocal().perks = hiPerks(); save(); return true;
}
// keeps your contribution up to date, and locks in this term's leaders when voting closes
async function hiTidy() {
  const d = HI.doc, mine = hiMine(), c = d.c?.[HI.uid];
  const needC = !c || mine.l > (c.l || 0) || mine.e > (c.e || 0) || c.n !== HI.user;
  const t = hiTerm(), lock = today() >= t.voteEnd && d.ld?.t !== t.id;
  const mig = typeof hhMigrated === 'function' && !hhMigrated(d), bank = typeof hhBankDue === 'function' && hhBankDue(d);
  const sg = typeof sgTidyDue === 'function' && sgTidyDue(d);
  if (!needC && !lock && !mig && !bank && !sg) return;
  await hiWrite(doc => {
    if (mig && !hhMigrated(doc)) hhMigrate(doc); // 2.66: the island moves onto hexes, once
    if (bank) hhBankTick(doc);
    if (sg) sgTidy(doc); // 2.89: who's active, for sieges
    if (needC) { const o = doc.c?.[HI.uid] || {}; doc.c = doc.c || {}; doc.c[HI.uid] = { n: HI.user, l: Math.max(mine.l, o.l || 0), e: Math.max(mine.e, o.e || 0) }; }
    if (lock) { const r = hiTally(doc, t.id); doc.ld = { t: t.id, u: [...new Set(Object.values(r))], r }; }
  }, true, true);
}

// ---------- pool, terms, leaders and votes ----------
function hiPool(d = HI.doc || {}) {
  let l = 0, e = 0; for (const x of Object.values(d.c || {})) { l += +x.l || 0; e += +x.e || 0; }
  l += +d.b?.lbank?.i || 0; e += +d.b?.ebank?.i || 0; // 2.66: bank interest
  l += +d.b?._sg?.cr?.l || 0; e += +d.b?._sg?.cr?.e || 0; // 2.89: siege loot, rewards and refunds
  return { l: Math.max(0, Math.round(l - (+d.sp?.l || 0))), e: Math.max(0, Math.round(e - (+d.sp?.e || 0))), n: Object.keys(d.c || {}).length };
}
function hiTerm(d = today()) {
  // 2.63: real terms. Voting runs in Weeks 2 and 3; until it closes last term's leaders stay on
  const T = termOf(d), id = T.key, start = T.from, prev = termOf(addDays(start, -1)).key, w1 = mondayOf(start);
  return { id, start, prev, voteStart: addDays(w1, 7), voteEnd: addDays(w1, HI_VOTE_DAYS + 7) };
}
// who can be a leader: anyone who has put HI_ELIG or more into the pool
const hiEligible = d => Object.values(d.c || {}).filter(x => (+x.l || 0) + (+x.e || 0) >= HI_ELIG).map(x => x.n);
const hiTop = d => Object.values(d.c || {}).sort((a, b) => (b.l + b.e) - (a.l + a.e)).map(x => x.n);
// 2.74 (stage 4): six voted house roles replace the 2 leaders. One role each; houses under
// HI_ROLES_FULL members fill only Champion, Warlord and Architect, and the Champion covers the rest.
const HI_ROLES = [
  { id: 'champion', n: 'Champion', e: '👑', d: 'Heads the house: puts big projects to a vote and covers any empty role.' },
  { id: 'warlord', n: 'Warlord', e: '⚔️', d: 'Defences: walls, gates, towers, traps and guard posts. Plans sieges when they arrive.' },
  { id: 'architect', n: 'Architect', e: '🏗️', d: 'Starts, places, moves, upgrades and repairs house buildings.' },
  { id: 'treasurer', n: 'Treasurer', e: '💰', d: 'Looks after the pool and the Lumen and Ember banks, and can pay for repairs.' },
  { id: 'vanguard', n: 'Vanguard', e: '🛡️', d: 'Leads the weekly Warband and the Term Boss: who fights when, and the plan.' },
  { id: 'herald', n: 'Herald', e: '📯', d: 'Recruits and welcomes new members, and shares house news and the Chronicle.' },
];
const HI_ROLES_FULL = 8, HI_ROLE_SMALL = ['champion', 'warlord', 'architect'];
const hiRole = id => HI_ROLES.find(r => r.id === id);
const hiRoleIds = (d = HI.doc || {}) => hiPool(d).n >= HI_ROLES_FULL ? HI_ROLES.map(r => r.id) : HI_ROLE_SMALL;
function hiTally(d, term) {
  const el = new Set(hiEligible(d)), r = {}, taken = new Set(), ids = hiRoleIds(d);
  for (const id of ids) {
    const n = {};
    for (const v of Object.values(d.v || {})) { const who = v.t === term && (v.r?.[id] || (id === 'champion' && v.ld)); if (who && el.has(who)) n[who] = (n[who] || 0) + 1; }
    const won = Object.entries(n).filter(([u]) => !taken.has(u)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    if (won) { r[id] = won[0]; taken.add(won[0]); }
  }
  // empty seats go to the top contributors, in role order
  for (const id of ids) if (!r[id]) { const u = hiTop(d).find(x => !taken.has(x)); if (u) { r[id] = u; taken.add(u); } }
  return r;
}
// the 2.50-2.73 leaders become this term's Champion and Architect
const hiFromOld = u => { const r = {}; if (u?.[0]) r.champion = u[0]; if (u?.[1]) r.architect = u[1]; return r; };
// this term's roles; during voting, last term's holders (or the top contributors) stay on
function hiRoles(d = HI.doc || {}) {
  const t = hiTerm(), lr = d.ld?.r || hiFromOld(d.ld?.u);
  let r, how;
  if (d.ld?.t === t.id) { r = lr; how = 'voted'; }
  else if (today() >= t.voteEnd) { r = hiTally(d, t.id); how = 'voted'; }
  else if (d.ld?.t === t.prev) { r = lr; how = 'last'; }
  else { r = {}; const top = hiTop(d); hiRoleIds(d).forEach((id, i) => { if (top[i]) r[id] = top[i]; }); how = 'top'; }
  return { r, how, u: [...new Set(Object.values(r))] };
}
const hiLeaders = hiRoles;
// you hold the role, or you're the Champion and nobody else does
function hiHas(id, R = hiRoles()) { return R.r[id] === HI.user || (!R.r[id] && R.r.champion === HI.user); }
const hiMyRoles = (R = hiRoles()) => HI_ROLES.filter(x => R.r[x.id] === HI.user);
// building on the house island: the Architect or the Warlord (or the Champion standing in)
const hiAmLeader = () => { const R = hiRoles(); return hiHas('architect', R) || hiHas('warlord', R); };
const hiCanRepair = () => { const R = hiRoles(); return hiAmLeader() || hiHas('treasurer', R); };
// the house-wide vote on a big project: open HI_PROP_DAYS, passes with more yes than no
function hiProp(d = HI.doc || {}) {
  const p = d.pr; if (!p || !hiItem(p.b)) return null;
  const k = p.b + '@' + p.at; let y = 0, n = 0;
  for (const v of Object.values(d.v || {})) if (v.p?.k === k) v.p.y > 0 ? y++ : n++;
  const open = today() < addDays(p.at, HI_PROP_DAYS), passed = !open && y > n && y >= Math.min(2, hiPool(d).n);
  return { ...p, k, y, n, open, passed, stale: !open && today() > addDays(p.at, HI_PROP_DAYS + 14) };
}

// ---------- buildings: condition and perks ----------
function hiCond(id, d = today(), doc = HI.doc || {}) {
  const s = doc.b?.[id]; if (!s || d < s.s) return null;
  if (d < s.r) return 'build';
  const reps = new Set(hiRepsOn(s, d)), hits = new Set(s.hit || []), paused = isPaused(); let act = 0;
  for (let x = s.r; x < d; x = addDays(x, 1)) { if (reps.has(x)) act = 0; if (hits.has(x)) act = hiSmash(act); if (!paused(x)) act++; }
  if (reps.has(d)) act = 0; else if (hits.has(d)) act = hiSmash(act); // 2.53: a boss raid knocks it down one stage
  return act >= HI_BREAK ? 'broken' : act >= HI_WEAR ? 'worn' : 'ok';
}
function hiActDays(id) { const s = HI.doc?.b?.[id]; if (!s) return 0; const reps = new Set(hiRepsOn(s)), p = isPaused(); let a = 0; for (let x = s.r; x <= today(); x = addDays(x, 1)) { if (reps.has(x)) a = 0; if (!p(x)) a++; } return a; }
function hiPerks() {
  if (!HI.doc || SG_VIS) return hiLocal().perks || {};
  const g = {}, add = (b, m) => { for (const [k, v] of Object.entries(b)) g[k] = (g[k] || 0) + (k === 'hp' || k === 'rg' || k === 'at' ? Math.round(v * m) : v * m); };
  const lk = typeof hhLinkedKeys === 'function' ? hhLinkedKeys(HI.doc) : null, on = id => isMult(hiCond(id)) * (!lk || lk.has(id) ? 1 : 0) * (typeof sgDmgM === 'function' ? sgDmgM(id) : 1); // 2.66: roads link perks
  for (const it of HI_ITEMS) { const m = on(it.id) * IS_LVM[Math.max(0, hiLvOn(HI.doc.b?.[it.id]) - 1)]; if (!m) continue; if (it.b) add(it.b, m); if (it.alone) add(it.alone, m); }
  for (const [cid, ch] of Object.entries(HI_CHAINS)) { const ms = HI_ITEMS.filter(x => x.ch === cid).map(x => on(x.id)); if (ms.every(m => m)) add(ch.b, Math.min(...ms)); }
  return g;
}
// your gear buffs plus the house island's, for Warband fights
function hiFightBuffs(g) { const o = { ...g }; for (const [k, v] of Object.entries(hiPerks())) if (FT_BUFF[k]) o[k] = (o[k] || 0) + v; return o; }

// ---------- levels, upgrades and the grid (2.51) ----------
const HI_N = 22, HI_MAXLV = 5, HI_UPD = [1, .5, .75, 1, 1.25]; // upgrade time as a share of the project length (2.132: to level 5)
// house level: rises with everything the house has ever put in the pool
const HI_LVT = [0, 800, 2000, 4000, 7000, 11000, 16000, 22000, 30000, 40000, 52000, 66000];
const hiTotal = (d = HI.doc || {}) => Object.values(d.c || {}).reduce((a, x) => a + (+x.l || 0) + (+x.e || 0), 0);
const hiLevel = (d = HI.doc || {}) => { const t = hiTotal(d); return HI_LVT.filter(x => t >= x).length; };
const hiNeedLv = (it, lv) => it.u + (lv - 1) * 2;
const hiLvOn = (s, d = today()) => s ? (s.up && d >= s.up.r ? s.up.lv : s.lv || 1) : 0;
const hiSmash = act => act >= HI_WEAR ? Math.max(act, HI_BREAK) : HI_WEAR;
const hiRepsOn = (s, d = today()) => [...(s.reps || []), ...(s.up && d >= s.up.r ? [s.up.r] : [])];
const hiBusy = (d, now = today()) => Object.keys(d.b || {}).filter(k => { const s = d.b[k]; return k[0] !== '_' && hiItem(k) && s && (now < s.r || (s.up && now < s.up.r)); }).length;
const hiUpDays = (it, lv) => Math.ceil(HI_LEN[it.t] * HI_UPD[lv - 1]);
const hiBuffTextM = (b, m) => Object.entries(b).map(([k, v]) => k === 'at' ? `+${v} house fight a week` : `${FT_BUFF[k][1]} ${FT_BUFF[k][2](k === 'hp' || k === 'rg' ? Math.round(v * m) : v * m)}`).join(' · ');
const hiPerkM = (it, m = 1) => it.d ? it.d : it.b ? hiBuffTextM(it.b, m) : it.alone ? `Works alone: ${hiBuffTextM(it.alone, m)}` : `Part of ${HI_CHAINS[it.ch].n}`;

// ---------- page ----------
function viewHouseIsland() {
  const hs = hsState();
  // 2.55: the House page lives here now, as a panel on the house island
  if (!hs.id) return isFrame('house', '', `<div class="ispanel iscentre iswide"><div class="ispanel-b">${hsPicker()}</div></div>`);
  const hsBtn = `<div class="ishud is-br" style="right:96px"><button class="isbtn" data-hi="panel" data-v="house">🏰<span>House</span></button></div>`;
  if (ui.isPanel === 'house') return isFrame('house', '', isPanel('🏰 Your house this week', viewHouse()).replace('class="ispanel"', 'class="ispanel iswide"'));
  if (SG_VIS?.home && typeof sgVisitView === 'function') return sgVisitView(); // 2.89: on another island (a siege or a replay)
  hiLoad();
  if (typeof sgSync === 'function') sgSync();
  const h = hsHouse(hs.id);
  if (!HI.doc) return isFrame('house', hsBtn, `<div class="ispanel iscentre"><div class="ispanel-h"><h3>${h.e} ${h.name} island</h3></div><div class="ispanel-b">${`<p class="muted">${HI.err === 'signin' ? 'The house island is shared, so you need to be signed in. Sign in on the Friends page.' : HI.err ? 'Couldn\'t reach the house island: ' + esc(HI.err) : 'Loading the house island…'}</p>${HI.err ? `<button class="btn" data-hi="reload">Try again</button>` : ''}`}</div></div>`);
  const d = HI.doc, pool = hiPool(), L = hiRoles(), lead = hiAmLeader(), pr = hiProp(), hl = hiLevel(), busy = hiBusy(d);
  const nextT = HI_LVT[hl], tot = hiTotal(), prevT = HI_LVT[hl - 1] || 0;
  const P = ui.hxP, lk = hhLinkedKeys(d);
  const bubs = hiKeys(d).map(key => {
    const it = hiItem(key), s = d.b[key], c = hiCond(key);
    const t = c === 'build' ? `⏳ ${isTimeLeft(s.r)}` : s.up && today() < s.up.r ? `⬆️ ${isTimeLeft(s.up.r)}` : (c === 'broken' || c === 'worn') && (s.hit || []).some(x => x >= addDays(today(), -7)) ? '💥 Smashed' : c === 'broken' ? '🔴 Repair' : c === 'worn' ? '🟠 Worn' : lk && !lk.has(key) ? (hhItem(key.split('.')[0]).need ? '🌊 Needs water' : '🛣️ No road') : '';
    return t ? `<button class="isbub" data-b="${key}" data-is="sel" data-id="${key}">${t}</button>` : '';
  }).join('');
  const hud = `<div class="ishud is-tl"><div class="islvl house" style="--hc:${h.col}"><b>${hl}</b><div><span>${typeof hsCrest === 'function' ? hsCrest(h, 20) : h.e} ${esc(h.name)} · house level ${hl}</span>${nextT ? `<i style="width:${Math.round((tot - prevT) / (nextT - prevT) * 100)}%"></i>` : ''}</div></div>
      <div class="isbuilders">🔨 ${HI_MAX_BUILDING - busy}/${HI_MAX_BUILDING} builders free · ${hiMyRoles(L).length ? hiMyRoles(L).map(x => `${x.e} You're ${x.n}`).join(' · ') : L.r.champion ? `👑 Champion: ${esc(L.r.champion)}` : 'No roles yet'}</div></div>
    <div class="ishud is-tr">${isBar('cd-l', LUMEN, pool.l, 'House Lumen', 1, '')}${isBar('cd-e', EMBER, pool.e, 'House Ember', 1, '')}</div>
    ${P ? '' : hiHouseHud(h, lead, hl, pr)}`;
  // 2.88: watching a Test your defences replay (siege.js): just the replay's own HUD
  if (ui.sgRun && typeof sgRunHtml === 'function') return isFrame('house', `<div class="ishud is-tl"><div class="islvl house" style="--hc:${h.col}"><b>${hl}</b><div><span>${typeof hsCrest === 'function' ? hsCrest(h, 20) : h.e} ${esc(h.name)} · test siege</span></div></div></div>`, sgRunHtml());
  let extra = `<div class="isbubs">${bubs}</div>${!P && typeof sgBanner === 'function' ? sgBanner() : ''}`, pn = ui.isPanel;
  if (!P && typeof lvBuilders === 'function') extra += lvBuilders(hiKeys(d).map(k => { const s = d.b[k], it = hiItem(k), c = hiCond(k); return c === 'build' ? { e: it.e, n: it.n, lv: 1, r: s.r, sel: `data-is="sel" data-id="${k}"` } : s.up && today() < s.up.r ? { e: it.e, n: it.n, lv: s.up.lv, r: s.up.r, sel: `data-is="sel" data-id="${k}"` } : null; }).filter(Boolean), HI_MAX_BUILDING, true); // 2.132: the builder bar
  if (P) extra += hhPlaceBar(P, P.mode === 'tool');
  else if (pn === 'shop') extra += hiShopHtml(d, pool, lead, pr, hl, busy); // 2.132: the build tray (bldlv.js)
  else if (pn === 'pool') extra += isPanel(`🏦 ${h.name} house pool`, hiPoolHtml(pool));
  else if (pn === 'leaders') extra += isPanel(`👑 House roles · ${cdTermName(hiTerm().id)}`, hiLeadHtml(d, L));
  else if (pn === 'vote') extra += isPanel('🗳️ House vote', hiVoteHtml(d, pr, lead));
  else if (pn && pn.startsWith('sg') && typeof sgPanel === 'function') extra += sgPanel(pn, d);
  else if (pn === 'i2heroes' && typeof i2HeroesHtml === 'function') extra += isPanel('🗿 Hall of Heroes', i2HeroesHtml(d));
  else if (pn === 'trophy' && typeof hhTrophyHtml === 'function') extra += isPanel('🏆 Trophy hall', hhTrophyHtml()).replace('class="ispanel"', `class="ispanel hhpanel" style="--hc:${h.col}"`); // 2.114 (fortress.js)
  else if (pn === 'perks' || pn === 'hall') {
    const pk = hiPerks(), sl = hhSlots(hl), ring = hhRingOf(d), off = lk ? hiKeys(d).filter(k => !lk.has(k) && hiCond(k) && hiCond(k) !== 'build').length : 0;
    const slots = `<p class="small-text">🛡️ Defence space at house level ${hl}: ${hhSlotUsed(d, 'wall')}/${sl.wall} wall hexes · ${hhSlotUsed(d, 'tower')}/${sl.tower} towers · ${hhSlotUsed(d, 'trap')}/${sl.trap} traps · ${hhSlotUsed(d, 'guard')}/${sl.guard} guard posts</p>`;
    extra += isPanel(pn === 'hall' ? `${typeof hsCrest === 'function' ? hsCrest(h, 20) : h.e} ${h.name} great hall` : '✨ House perks', `${pn === 'hall' ? `<p>House level <b>${hl}</b>. ${nextT ? `${(nextT - tot).toLocaleString()} more in the pool (from anyone) for level ${hl + 1}.` : 'Top level!'} New projects, upgrades and defence space unlock as the house levels up.</p>${typeof hhTierHtml === 'function' ? hhTierHtml(hl) : ''}` : ''}${Object.keys(pk).length ? `<p>${hiBuffText(pk)}</p>` : '<p class="muted small-text">No house perks working yet.</p>'}
      ${off ? `<p class="small-text">🛣️ ${off} building${off === 1 ? ' isn\'t' : 's aren\'t'} joined to the great hall by road, so ${off === 1 ? 'its perk is' : 'their perks are'} off.</p>` : ''}
      <p class="small-text">${ring ? '🧱 The walls close a ring round the great hall: the Friday boss raid can\'t get in.' : '🧱 Close a ring of wall round the great hall to keep the Friday boss raid out.'}</p>${pn === 'hall' ? slots : ''}
      <p class="muted small-text">House perks only count in weekly Warband fights (on the <a href="#" data-act="goto" data-v="house">House</a> page), for everyone in ${h.name}.</p>`);
  }
  else if (ui.isSel && String(ui.isSel).startsWith('hex:')) extra += hhHexPop(ui.isSel.slice(4));
  else if (ui.isSel && d.b?.[ui.isSel]) extra += hiPopHtml(ui.isSel, d, pool, lead, hl, busy);
  return isFrame('house', hud, extra);
}
// 2.97: one round button in the house's colour, next to the Menu button, opens everything as a list of
// pills like the main Menu (most used first, then the leaders' building tools)
function hiHouseHud(h, lead, hl, pr) {
  const sp = typeof sgPing === 'function' && sgPing(), on = ui.hiMenu === 'house';
  const it = ([k, v, e, n, sub, ping]) => `<button class="${ping ? 'ping' : ''}" ${k === 'sg' ? `data-sg="${v}"` : `data-hi="${k}" data-v="${v}"`}><i>${e}</i><span>${n}<small>${sub}</small></span></button>`;
  const main = [['panel', 'shop', '🏗️', 'Projects', 'Build together from the pool'], ['panel', 'sgwar', '⚔️', 'War room', 'Sieges', sp], ['panel', 'house', '🐉', 'This week', 'The house boss fight'], ['panel', 'vote', '🗳️', 'Vote', 'House votes', pr?.open], ['panel', 'pool', '🏦', 'Pool', 'House Lumen and Ember'], ['panel', 'leaders', '👑', 'Roles', 'Who leads the house'], ['panel', 'perks', '✨', 'Perks', 'What the house gives you'], ['panel', 'sglooks', '🎨', 'Island look', 'Fortress and more'], ['panel', 'sgtest', '🎯', 'Test defences', 'A practice siege']];
  const tools = lead ? [['tool', 'road', '🛣️', 'Roads', 'Drag to lay'], ...(hl >= HH_WALL_LV ? [['tool', 'wall', '🧱', 'Walls', 'Drag to lay'], ['tool', 'gate', '🚪', 'Gates', 'Drag to lay']] : []), ['sg', 'shape', '⛰️', 'Shape the land', 'Forest, hills, cliffs, moats']] : [];
  return `<div class="ishud hhhud ${on ? 'on' : ''}" style="--hc:${h.col}"><nav class="himenu hhring">${main.map(it).join('')}${tools.length ? `<hr><b class="hhlbl">${esc(h.name)} builders</b>${tools.map(it).join('')}` : ''}</nav>
    <button class="hhbtn ${pr?.open || sp ? 'ping' : ''}" data-hm="house" title="Everything for ${esc(h.name)}">${typeof hsCrest === 'function' ? hsCrest(h, 24) : h.e}<span>House</span></button></div>`;
}
// the menu opens on its button and closes on any other click (items keep their own click handlers)
document.addEventListener('click', e => {
  const m = e.target.closest?.('[data-hm]');
  if (m) { ui.hiMenu = ui.hiMenu === m.dataset.hm ? null : m.dataset.hm; render(); return; }
  if (ui.hiMenu) { ui.hiMenu = null; if (!e.target.closest?.('.himi, .hhring button')) render(); }
}, true);
// 2.132 (island upgrade I1): the house build tray and building popup use the same pieces as your own island (bldlv.js)
const HI_TABS = [['proj', '🏗️ Projects'], ['def', '🛡️ Defence'], ['bank', '🏦 Banks'], ['war', '⚔️ War'], ['decor', '🌸 Decor']];
const hiTabOf = it => it.tab || (it.slot ? 'def' : it.d ? 'bank' : 'proj');
function hiShopHtml(d, pool, lead, pr, hl, busy) {
  const sl = hhSlots(hl), col = hxCol(), tab = ui.btTab?.house || 'proj', h = hsHouse(hhHid()) || {};
  const canPay = it => pool.l >= it.l && pool.e >= it.x;
  const card = it => {
    const s = !it.slot && d.b?.[it.id], lock = hl < it.u, reqOk = !it.req || ['ok', 'worn', 'broken'].includes(hiCond(it.req)), can = canPay(it) && busy < HI_MAX_BUILDING;
    const used = it.slot ? hhSlotUsed(d, it.slot) : 0, full = it.slot && used >= sl[it.slot];
    let act = '', go = false;
    if (s) act = '';
    else if (full && !lock) act = `<span class="muted small-text">${sl[it.slot] ? `All ${sl[it.slot]} ${HH_SLOT_N[it.slot]} spaces used` : 'No space yet'}</span>`;
    else if (lock) act = '';
    else if (!reqOk) act = `<span class="muted small-text">Needs ${hiItem(it.req).n}</span>`;
    else if (hiBig(it) && !(pr?.b === it.id && pr.passed)) act = pr?.b === it.id ? `<span class="muted small-text">${pr.open ? 'House vote open' : 'Vote failed'}</span>` : hiHas('champion') && !(pr?.open) ? `<button class="btn small" data-hi="propose" data-id="${it.id}">Put to a vote</button>` : `<span class="muted small-text">Needs a house vote</span>`;
    else if (lead) { go = can; act = `<button class="btn small ${can ? 'primary' : ''}" data-hi="start" data-id="${it.id}" ${can ? '' : 'disabled'}>${can ? 'Build' : busy >= HI_MAX_BUILDING ? 'Builders busy' : 'Pool too low'}</button>`; }
    else act = '<span class="muted small-text">Leaders start it</span>';
    const hz = hhItem(it.id).hz;
    return lvCard({ pic: lvPic('h', it.id, 1, col, lock ? '🔒' : it.e), n: it.n, d: lock ? 'A new house building' : hiPerkM(it) + (hz > 1 ? ` · ${hz} hexes` : ''), cost: [it.l, it.x], can: { l: pool.l >= it.l, x: pool.e >= it.x }, time: lvDays(HI_LEN[it.t]) + (hiBig(it) ? ' · vote' : ''), count: it.slot ? `${used}/${sl[it.slot]}` : s ? '✓ Built' : '', lock: lock && `House level ${it.u}`, act,
      attrs: go ? `data-hi="start" data-id="${it.id}" role="button" tabindex="0"` : '', cls: `${go ? 'canbuy' : ''} ${s ? 'owned' : ''}`, drag: go ? it.id : '' });
  };
  let cards = '';
  if (tab === 'def') cards = (hl >= HH_WALL_LV ? [['wall', '🧱', 'Walls', 'Drag to lay. Close a ring round the great hall to keep the Friday raid out.', HH_WALL], ['gate', '🚪', 'Gates', 'Walls your side can walk through.', HH_GATE]] : []).map(([id, e, n, dd, c]) => lvCard({ pic: `<div class="lvpic"><span>${e}</span></div>`, n, d: dd, cost: [c.l, c.x], can: { x: pool.e >= c.x }, time: 'instant', count: `${hhSlotUsed(d, 'wall')}/${sl.wall} hexes`, attrs: lead ? `data-hi="tool" data-v="${id}" role="button" tabindex="0"` : '', cls: lead ? 'canbuy' : '', act: lead ? '' : '<span class="muted small-text">The Warlord lays walls</span>' })).join('') + (hl >= HH_WALL_LV && typeof i2WallHtml === 'function' ? lvCard({ pic: '<div class="lvpic"><span>🧱</span></div>', n: 'Wall levels', d: 'Every wall and gate goes up a level together', act: i2WallHtml(true), cls: 'i2wcard' }) : '') + HI_ITEMS.filter(x => x.slot || x.tab === 'def').map(card).join('');
  else if (tab === 'bank') cards = HI_ITEMS.filter(x => hiTabOf(x) === 'bank').map(card).join('');
  else if (tab === 'war') cards = lvCard({ pic: '<div class="lvpic"><span>⚔️</span></div>', n: 'Go to war', d: 'Sieges: scout, declare war and lead an army', attrs: 'data-hi="panel" data-v="sgwar" role="button" tabindex="0"', cls: 'canbuy' }) + lvCard({ pic: '<div class="lvpic"><span>🎯</span></div>', n: 'Test defences', d: 'A practice siege on your own island', attrs: 'data-hi="panel" data-v="sgtest" role="button" tabindex="0"', cls: 'canbuy' }) + HI_ITEMS.filter(x => x.tab === 'war').map(card).join('');
  else if (tab === 'decor') cards = lvCard({ pic: '<div class="lvpic"><span>⛰️</span></div>', n: 'Shape the land', d: 'Forest, hills, cliffs and moats, paid from the pool', attrs: lead ? 'data-sg="shape" role="button" tabindex="0"' : '', cls: lead ? 'canbuy' : '', act: lead ? '' : '<span class="muted small-text">Leaders shape the land</span>' }) + HI_ITEMS.filter(x => x.tab === 'decor').map(card).join('') + (typeof i2HDecoCards === 'function' ? `<div class="bt-sep">🏮 Decorations · paid from the pool, placed by the Architect or Warlord</div>` + i2HDecoCards(hhCanEdit(), pool) : '');
  else cards = HI_ITEMS.filter(x => hiTabOf(x) === 'proj' && !x.ch).map(card).join('') + Object.entries(HI_CHAINS).map(([cid, ch]) => `<div class="bt-sep">⛓️ ${ch.n} chain · when complete: ${hiBuffText(ch.b)}</div>${HI_ITEMS.filter(x => x.ch === cid).map(card).join('')}`).join('');
  // dots: something a leader could start right now
  const dots = new Set(); if (lead && busy < HI_MAX_BUILDING) for (const it of HI_ITEMS) if (hl >= it.u && canPay(it) && !hiBig(it) && (it.slot ? hhSlotUsed(d, it.slot) < sl[it.slot] : !d.b?.[it.id]) && (!it.req || hiCond(it.req))) dots.add(hiTabOf(it));
  // suggested: the cheapest upgrade the house can afford
  let sugg = '';
  if (lead && busy < HI_MAX_BUILDING) {
    const o = hiKeys(d).map(k => { const it = hiItem(k), s = d.b[k], cur = hiLvOn(s), nx = cur + 1, f = IS_UPC[nx - 1]; if (nx > HI_MAXLV || (s.up && today() < s.up.r) || hiCond(k) === 'build' || hl < hiNeedLv(it, nx) || pool.l < it.l * f || pool.e < it.x * f) return null; return { k, it, nx, c: (it.l + it.x) * f }; }).filter(Boolean).sort((a, b) => a.c - b.c)[0];
    if (o) sugg = `<button class="bt-sugg" data-is="sel" data-id="${o.k}"><i>💡</i><span><small>Suggested</small>Upgrade ${o.it.e} <b>${esc(o.it.n)}</b> to level ${o.nx}${o.it.b ? `: ${hiBuffTextM(o.it.b, IS_LVM[o.nx - 1])}` : ''}</span><b>Open ›</b></button>`;
  }
  return lvTray({ title: `🏗️ ${esc(h.name || 'House')} projects · house level ${hl}`, sub: `Paid from the house pool (${hxCost(pool.l, pool.e)}) · ${HI_MAX_BUILDING - busy}/${HI_MAX_BUILDING} house builders free · perks for everyone in the house`, tabs: HI_TABS.map(([id, n]) => [id, n, dots.has(id)]), tab, cards, sugg, close: 'data-is="close"', island: 'house', hc: h.col });
}
function hiPopHtml(key, d, pool, lead, hl, busy) {
  const it = hiItem(key), s = d.b[key], c = hiCond(key), lk = hhLinkedKeys(d), cur = hiLvOn(s), nx = cur + 1, upping = s.up && today() < s.up.r, col = hxCol();
  let acts = '', next = null;
  if (c === 'build') acts = `<span class="muted small-text">👷 Ready in ${isTimeLeft(s.r)}</span>`;
  else if (upping) acts = `<span class="muted small-text">👷 Upgrading to level ${s.up.lv}, ready in ${isTimeLeft(s.up.r)}</span>`;
  else {
    if (nx <= HI_MAXLV) {
      const need = hiNeedLv(it, nx), f = IS_UPC[nx - 1], l = it.l * f, x = it.x * f, ok = pool.l >= Math.round(l) && pool.e >= Math.round(x) && busy < HI_MAX_BUILDING && hl >= need;
      next = { lv: nx, pic: lvPic('h', hiBase(key), nx, col, it.e, true), cost: lvCostChips(l, x, pool.l >= Math.round(l), pool.e >= Math.round(x)), time: lvDays(hiUpDays(it, nx)), need: hl < need ? `needs house level ${need}` : busy >= HI_MAX_BUILDING ? 'both house builders are busy' : '' };
      acts += lead ? `<button class="btn small ${ok ? 'primary' : ''}" data-hi="upgrade" data-id="${key}" ${ok ? '' : 'disabled'}>⬆️ Upgrade to level ${nx}</button>` : '<span class="muted small-text">Leaders upgrade from the pool</span>';
    }
    if (c === 'worn' || c === 'broken') { const f = IS_REPAIR[c], ok = pool.l >= Math.round(it.l * f) && pool.e >= Math.round(it.x * f); acts += hiCanRepair() ? `<button class="btn small ${ok ? 'primary' : ''}" data-hi="repair" data-id="${key}" ${ok ? '' : 'disabled'}>🔧 Repair · ${hiCost(it, f)}</button>` : `<span class="muted small-text">Leaders can repair (${hiCost(it, f)})</span>`; }
  }
  if (typeof sgRepairHtml === 'function') acts = sgRepairHtml(key, d, pool) + acts; // 2.89: siege damage
  if (c !== 'build' && typeof i2HPopActs === 'function') acts = i2HPopActs(it, key) + acts; // 2.133 (isle2.js)
  if (lead) acts += `<button class="btn small ghost" data-hi="move" data-id="${key}">✥ Move</button>`;
  const hh = hhItem(hiBase(key)), off = lk && !lk.has(key) && c !== 'build', N = nx <= HI_MAXLV ? nx : 0;
  const row = (n, f) => ({ n, now: f(cur), next: N ? f(N) : '', f: +String(f(cur)).replace(/[^\d.]/g, '') / +String(f(HI_MAXLV)).replace(/[^\d.]/g, ''), fn: N ? +String(f(N)).replace(/[^\d.]/g, '') / +String(f(HI_MAXLV)).replace(/[^\d.]/g, '') : 0 });
  const rows = it.bank ? [row('Interest on up to', v => (HH_BANK.cap * v).toLocaleString())] : it.id === 'treasury' ? [row('Vault space', v => (HH_VAULT * v).toLocaleString())]
    : it.st ? i2Rows(it.st, cur, N, HI_MAXLV) : it.slot && typeof SG === 'object' ? [row('Defence strength', v => '×' + SG.lvm[Math.min(SG.lvm.length - 1, v - 1)])] : lvRows(it.b || it.alone, cur, N);
  const info = [`<b>Level ${cur} look:</b> ${LV_LOOK[cur - 1].toLowerCase()}.`, `<b>What it does:</b> ${hiPerkM(it, IS_LVM[cur - 1])}.`, it.bank ? `Earned so far: ${it.bank === 'l' ? LUMEN : EMBER} ${Math.round(+s.i || 0).toLocaleString()}.` : '', it.id === 'vault' ? `Space now: ${hhVaultSpace(d).toLocaleString()}${hhVaultSpace(d) ? '' : ' (build a Treasury)'}.` : '', `Built by ${esc(s.by || '?')}. House buildings go up to level ${HI_MAXLV}.`].filter(Boolean).map(t => `<p>${t}</p>`).join('');
  return lvPop({ e: it.e, pic: lvPic('h', hiBase(key), cur, col, it.e), n: esc(it.n), lv: cur, max: HI_MAXLV, close: 'data-is="close"', tags: `<span class="tag">${IS_LABEL[c]}</span>${off ? ` <span class="tag hxbad">${hh.need ? '🌊 Must touch the water' : '🛣️ Needs a road to the great hall'}</span>` : ''}`, rows, nx: next, acts, info });
}
function hiPoolHtml(pool) {
  const mine = hiMine(), w = cdWallet();
  return `<div class="cdwallet"><div class="card cdcoin cd-l"><div class="cdbig">${LUMEN} ${pool.l.toLocaleString()}</div><div><b>House Lumen</b></div></div><div class="card cdcoin cd-e"><div class="cdbig">${EMBER} ${pool.e.toLocaleString()}</div><div><b>House Ember</b></div></div></div>
    <p class="muted small-text">${Math.round(HI_SHARE * 100)}% of the Lumen and Ember you earn goes in automatically. You've put in ${LUMEN} ${mine.l.toLocaleString()} and ${EMBER} ${mine.e.toLocaleString()}. ${pool.n} member${pool.n === 1 ? '' : 's'} so far. Everything put in also raises the house level.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><input type="number" min="0" step="10" id="hiDonL" placeholder="${LUMEN} Lumen" style="width:110px"><input type="number" min="0" step="10" id="hiDonE" placeholder="${EMBER} Ember" style="width:110px"><button class="btn small primary" data-hi="donate">Donate</button><span class="muted small-text">You have ${LUMEN} ${w.lumen} · ${EMBER} ${w.ember}</span></div>`;
}
function hiLeadHtml(d, L) {
  const t = hiTerm(), myVote = d.v?.[HI.uid] || {}, mine = myVote.t === t.id ? myVote.r || (myVote.ld ? { champion: myVote.ld } : {}) : {}, el = hiEligible(d).filter(n => n !== HI.user), voting = today() >= t.voteStart && today() < t.voteEnd;
  const ids = hiRoleIds(d), small = ids.length < HI_ROLES.length, tally = {};
  for (const v of Object.values(d.v || {})) if (v.t === t.id) for (const [id, n] of Object.entries(v.r || (v.ld ? { champion: v.ld } : {}))) (tally[id] = tally[id] || {})[n] = (tally[id][n] || 0) + 1;
  const card = r => { const on = ids.includes(r.id), who = L.r[r.id];
    return `<div class="hirole ${on ? '' : 'off'}"><div class="hirole-b">${r.e}</div><div class="hirole-t"><b>${r.n}</b> ${who ? `<span class="tag">${esc(who)}${who === HI.user ? ' (you)' : ''}</span>` : on ? '<span class="muted small-text">empty</span>' : '<span class="muted small-text">the Champion covers this</span>'}<div class="muted small-text">${r.d}</div>
      ${voting && on && el.length ? `<div class="hirole-v">${el.map(n => `<button class="btn small ${mine[r.id] === n ? 'primary' : ''}" data-hi="lvote" data-r="${r.id}" data-u="${esc(n)}">${esc(n)} · ${tally[r.id]?.[n] || 0}</button>`).join('')}</div>` : ''}</div></div>`; };
  return `<p class="muted small-text">${L.how === 'voted' ? 'Voted in for this term.' : L.how === 'last' ? `Last term's role-holders stay on until voting closes ${fmtDate(t.voteEnd)}.` : 'Until a vote is done, the top contributors hold the roles.'} One role each. Anyone who has put ${HI_ELIG}+ into the pool can stand.${small ? ` Houses under ${HI_ROLES_FULL} members fill only Champion, Warlord and Architect.` : ''} Big projects still need a house vote.</p>
    <div class="hiroles">${HI_ROLES.map(card).join('')}</div>
    ${voting ? `<p class="small-text"><b>Voting is open until ${fmtDate(t.voteEnd)}.</b> ${el.length ? 'Pick one person for each role; you can change your mind until it closes.' : 'Nobody else can stand yet.'}</p>` : `<p class="muted small-text">${today() < t.voteStart ? `Voting for this term's roles opens in Week 2 (${fmtDate(t.voteStart)}).` : 'The next vote opens in Week 2 of next term.'}</p>`}`;
}
function hiVoteHtml(d, pr, lead) {
  if (!pr) return `<p class="muted">No vote open. Month and term projects need one: ${lead ? 'put one to a vote from Projects.' : 'the Champion puts them to a vote.'} Votes stay open ${HI_PROP_DAYS} days and pass with more yes than no.</p>`;
  const myVote = d.v?.[HI.uid] || {}, it = hiItem(pr.b);
  return `<h4>${it.e} ${it.n}</h4><p class="small-text">${hiPerkM(it)} · ${hiCost(it)} · ${HI_LEN[it.t]} days</p><p class="small-text">Put forward by ${esc(pr.by)} on ${fmtDate(pr.at)}. ${pr.open ? `Open until ${fmtDate(addDays(pr.at, HI_PROP_DAYS))}.` : pr.passed ? 'Passed: the Architect can start it.' : 'Didn\'t pass.'} 👍 ${pr.y} · 👎 ${pr.n}</p>
    ${pr.open ? `<div class="row" style="gap:8px"><button class="btn small ${myVote.p?.k === pr.k && myVote.p.y > 0 ? 'primary' : ''}" data-hi="pvote" data-y="1">👍 Yes</button><button class="btn small ${myVote.p?.k === pr.k && myVote.p.y < 0 ? 'primary' : ''}" data-hi="pvote" data-y="-1">👎 No</button></div>` : lead && !pr.passed ? `<button class="btn small ghost" data-hi="clearprop">Clear</button>` : ''}`;
}

document.addEventListener('click', async e => {
  const el = !e.hxDone && e.target.closest('[data-hi]'); if (!el) return;
  const key = el.dataset.id, it = hiItem(key), now = today();
  let ok = false;
  switch (el.dataset.hi) {
    case 'reload': HI.at = 0; HI.err = ''; render(); hiLoad(true); return;
    case 'panel': Object.assign(ui, { isPanel: el.dataset.v, isSel: null }); break;
    case 'donate': {
      const w = cdWallet(), l = Math.min(w.lumen, Math.max(0, Math.round(+document.getElementById('hiDonL')?.value || 0))), x = Math.min(w.ember, Math.max(0, Math.round(+document.getElementById('hiDonE')?.value || 0)));
      if (!l && !x) return; if (!confirm(`Donate ${[l && LUMEN + ' ' + l, x && EMBER + ' ' + x].filter(Boolean).join(' + ')} to the house pool?`)) return;
      const got = ftTake(l, x), d = hiLocal().don; d.l = (d.l || 0) + got.l; d.e = (d.e || 0) + got.e; save();
      await hiTidy(); toast('🏰 Thanks!', 'Your donation is in the house pool.'); break;
    }
    case 'lvote': { const t = hiTerm().id, role = el.dataset.r || 'champion'; ok = await hiWrite(d => { d.v = d.v || {}; const o = d.v[HI.uid] || {}, r = o.t === t ? { ...(o.r || {}) } : {}; for (const k of Object.keys(r)) if (r[k] === el.dataset.u) delete r[k]; r[role] = el.dataset.u; d.v[HI.uid] = { t, r, ...(o.p ? { p: o.p } : {}) }; }); break; }
    case 'pvote': { const p = hiProp(); if (!p?.open) return; ok = await hiWrite(d => { d.v = d.v || {}; d.v[HI.uid] = { ...(d.v[HI.uid] || {}), p: { k: p.k, y: +el.dataset.y } }; }); break; }
    case 'propose': if (!it || !hiHas('champion') || hiProp()?.open) return; if (!confirm(`Put ${it.n} (${hiCost(it)}, ${HI_LEN[it.t]} days) to a house vote?`)) return;
      ok = await hiWrite(d => { d.pr = { b: it.id, at: now, by: HI.user }; }); ui.isPanel = 'vote'; break;
    case 'clearprop': if (!hiHas('champion')) return; ok = await hiWrite(d => { delete d.pr; }); break;
    case 'start': { if (!it || !hiAmLeader()) return; const why = hiCanStart(HI.doc, it, now); if (why) { toast('Can\'t start that now', why); return; } hxStartPlace({ id: it.id, mode: 'new', rot: 0 }); return; }
    case 'move': { const s = HI.doc?.b?.[key]; if (!it || !s || !hiAmLeader() || typeof s.at !== 'string') return; hxStartPlace({ id: it.id, key, mode: 'move', from: s.at, rot: s.rot || 0, rot0: s.rot || 0 }); return; }
    case 'tool': if (!hiAmLeader()) return; hxStartPlace({ id: el.dataset.v, mode: 'tool', n: 0, ops: ui.hxP?.ops || [], was: ui.hxP?.id }); return;
    case 'unhex': hhRemoveHex(el.dataset.k); return;
    case 'upgrade': {
      if (!it || !hiAmLeader()) return;
      const s0 = HI.doc.b?.[key], nx = hiLvOn(s0) + 1, f = IS_UPC[nx - 1], days = hiUpDays(it, nx);
      if (!confirm(`Upgrade ${it.n} to level ${nx} for ${hiCost(it, f)} from the house pool? It takes ${days} days and keeps working meanwhile.`)) return;
      ok = await hiWrite(d => {
        const s = d.b?.[key], p = hiPool(d), l = Math.round(it.l * f), x = Math.round(it.x * f);
        if (!s || now < s.r || (s.up && now < s.up.r) || hiLvOn(s) + 1 !== nx || nx > HI_MAXLV || hiLevel(d) < hiNeedLv(it, nx) || p.l < l || p.e < x || hiBusy(d, now) >= HI_MAX_BUILDING) return false;
        if (s.up) { s.lv = s.up.lv; s.reps = [...(s.reps || []), s.up.r]; }
        d.sp = { l: (+d.sp?.l || 0) + l, e: (+d.sp?.e || 0) + x }; s.up = { lv: nx, s: now, r: addDays(now, days) };
      });
      if (ok) toast(`⬆️ Upgrading ${it.n}`, `Level ${nx} ready ${fmtDate(addDays(now, days))}.`); break;
    }
    case 'repair': {
      if (!it || !hiCanRepair()) return;
      ok = await hiWrite(d => {
        const f = IS_REPAIR[hiCond(key, now, d)], p = hiPool(d); if (!f) return false;
        const l = Math.round(it.l * f), x = Math.round(it.x * f); if (p.l < l || p.e < x) return false;
        d.sp = { l: (+d.sp?.l || 0) + l, e: (+d.sp?.e || 0) + x }; const s = d.b[key]; s.reps = [...(s.reps || []).filter(r => r >= addDays(now, -400)), now];
      });
      if (ok) toast(`${it.e} ${it.n} repaired`, 'Its perk is back to full for the whole house.'); break;
    }
  }
  render();
});
