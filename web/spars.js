'use strict';
/* 2.141 Troop stage T7 (siege-troops plan, 10.4b and 7). Loaded after engines.js.
   - ⚔️ Friendly spars: while visiting a housemate's or a friend's island, lead your army against a copy of it.
     Their island is rebuilt as a fortress: Watchtowers become archer towers, Mage and Catapult towers become mage
     towers, War Camps become guard posts, stone walls stay walls, Lumen and Ember makers become banks, and the rest
     are buildings to knock down. Nothing is saved on their side, nobody loses anything and there's no loot.
     Your best result against each island is kept (hxState().army.spar).
   - 🤝 A thank-you for lending a hand: when a housemate's attack you went on ends, you get a share of their reward
     (AL_CFG.pay), once a run, paid when Solis sees the finished run in the house document.
   - 🏆 Term medals: the season ranking (terms2.js) now hands out 🥇🥈🥉 at the end of each term, and the winner is
     👑 House of the term until the next term ends. */

// 2.141.1: on = friendly spars switched on. Off for now (Eli); everything else here stays
const SP_CFG = { on: false, gen: ['banner', 'yard', 'tent', 'signal'], map: { watch: 'archer', mage: 'magetw', catapult: 'magetw', camp: 'guard', cottage: 'lbank', garden: 'lbank', watermill: 'lbank', lumber: 'ebank', mine: 'ebank', forge: 'ebank', store: 'treasury' } };
AL_CFG.pay = .3; // 2.141: lenders get this share of the run's reward

// ---------- friendly spars ----------
// a house-style document the siege can be played on, from a personal island state (hxVisitState)
function spDoc(st) {
  const t = today(), d = { b: {} }, n = {}, wl = [];
  const add = (id, k, lv, rot) => { n[id] = (n[id] || 0) + 1; d.b[`${id}.${n[id]}`] = { s: addDays(t, -60), r: addDays(t, -30), lv: Math.max(1, Math.min(5, lv || 1)), reps: [addDays(t, -1)], at: k, rot: rot || 0 }; };
  let g = 0;
  for (const [k, s] of Object.entries(st.b || {}).sort(([a], [b]) => a < b ? -1 : 1)) {
    const it = typeof hxItem === 'function' ? hxItem(s.id) : null; if (!it || k === '0,0' || s.c === 'broken' || it.field) continue;
    if (it.wall) { wl.push(k); continue; }
    add(SP_CFG.map[s.id] || SP_CFG.gen[g++ % SP_CFG.gen.length], k, s.lv, s.rot);
  }
  // the page buildings every island has (Library, Training hall, Tavern, Market)
  for (const f of HX_FREE) if (f.at && f.at !== '0,0' && !st.b?.[f.at]) add(SP_CFG.gen[g++ % SP_CFG.gen.length], f.at, 1, f.rot);
  d.b._wl = wl.filter(k => !Object.values(d.b).some(x => x?.at === k));
  d.b._rd = [...new Set([...(st.road || []), ...hxNb('0,0')])].filter(k => !wl.includes(k));
  d.b._sg = { tf: JSON.parse(JSON.stringify(st.tf || {})) };
  return d;
}
const spBest = () => { const a = trSt(); return (a.spar = a.spar || {}); };
function spVisitBtn() {
  const V = ui.hxVisit; if (!SP_CFG.on || !V?.st || !V.uid) return '';
  return `<button class="isbtn" data-spar="go" title="Lead your army against a copy of this island. No loot, nothing is damaged">⚔️<span>Friendly spar</span></button>`;
}
function spGo() {
  const V = ui.hxVisit; if (!SP_CFG.on || !V?.st) return;
  if (!hsState().id) { toast('⚔️ Friendly spar', 'Join a house to lead an army.'); return; }
  if (!window.THREE) { toast('⚔️ Friendly spar', 'Spars need the 3D view.'); return; }
  const back = { uid: V.uid, n: V.n, st: V.st, from: V.from };
  ui.hxVisit = null;
  sgVisit('spar:' + V.uid, spDoc(V.st), 'spar');
  Object.assign(SG_VIS, { nm: `${V.n || 'A friend'}'s island`, spar: back });
  ui.isPanel = 'sgtest'; render(); setTimeout(sgSideMark, 60);
}
function spEnd() {
  const V = SG_VIS, back = V?.spar; if (!back) return;
  sgVisitEnd(null);
  Object.assign(ui, { isTab: 'personal', isPanel: null, hxSel: null, hxP: null, hxVisit: back }); HX3.sig = '';
  if (back.from === 'plaza' && typeof shellTravel === 'function') shellTravel('personal', () => { Object.assign(ui, { hxVisit: back }); HX3.sig = ''; render(); });
  else render();
}
function spHtml() {
  const V = SG_VIS, b = spBest()[V.spar?.uid], st = hhSaved(HI.doc);
  const nT = Object.values(st.b).filter(s => hxW(st).item(s.id)?.slot === 'tower').length, nG = Object.values(st.b).filter(s => hxW(st).item(s.id)?.slot === 'guard').length;
  const test = sgTestHtml(HI.doc).replace(/^\s*<p class="muted small-text">[\s\S]*?<\/p>\s*<p class="small-text">[\s\S]*?<\/p>/, '');
  return `<p class="small-text">A friendly spar against <b>${esc(V.spar?.n || 'their')}</b>'s island, rebuilt as a fortress: their Watchtowers are archer towers, Mage and Catapult towers are mage towers, War Camps are guard posts and their walls stay walls. ${nT} tower${nT === 1 ? '' : 's'}, ${nG} guard post${nG === 1 ? '' : 's'}, ${(HI.doc.b?._wl || []).length} wall hexes.</p>
    <p class="muted small-text">Just for fun: no loot, nothing on their island is damaged and nobody loses anything.${b ? ` Your best here: ${'★'.repeat(b.s)}${'☆'.repeat(3 - b.s)} ${b.p}% (${fmtDate(b.at)}).` : ''}</p>
    ${test}
    <div class="row" style="margin-top:10px"><button class="btn ghost" data-sg="home">🏝️ Back to their island</button></div>`;
}
// keep your best spar against each island
const SP_END0 = sgaEnd;
sgaEnd = async function (why) {
  const P = SGA_P, V = SG_VIS, r = await SP_END0(why);
  try {
    const res = ui.sgRun?.res, uid = V?.why === 'spar' && V.spar?.uid;
    if (P && uid && res && why !== 'cancel') {
      const B = spBest(), o = B[uid];
      if (!o || res.stars > o.s || (res.stars === o.s && res.pct > o.p)) { B[uid] = { s: res.stars, p: res.pct, at: today() }; save(); if (o) toast('⚔️ New best spar', `${'★'.repeat(res.stars)} ${res.pct}% against ${V.spar.n || 'them'}`); }
      const ks = Object.keys(B); if (ks.length > 40) delete B[ks[0]];
    }
  } catch (e) { console.error(e); }
  return r;
};
document.addEventListener('click', e => {
  if (e.target.closest?.('[data-spar="go"]')) { spGo(); return; }
  const h = e.target.closest?.('[data-sg="home"]');
  if (h && SG_VIS?.why === 'spar') { e.stopImmediatePropagation(); e.preventDefault(); if (ui.sgRun) { sgReplayStop(); ui.sgRun = null; } spEnd(); }
}, true);
// leaving the island tab another way ends a spar quietly (siege2.js does the rest)

// ---------- a thank-you for lending a hand ----------
// runs (finished) in our war and in the last wars, where we went along as an ally
function alHelped(d = HI.doc) {
  const g = sgDoc(d), out = [];
  const take = (runs, K, rev, src) => { for (const r of runs || []) if (r && r.u !== HI.uid && r.tr != null && r.sd && (r.ch?.al || []).some(a => a?.u === HI.uid)) out.push({ r, K: (+K || 1) * (rev ? SGW.rev : 1), src }); };
  if (g.war) take(Object.values(g.war.runs || {}).flat(), g.war.K, g.war.rev, g.war.id);
  for (const L of g.log || []) if (L.as === 'att') take(L.runs, L.K, L.rev, L.id);
  return out;
}
const alPay = (s, K) => Math.round((SGW.rew[Math.max(0, Math.min(3, s | 0))] || 0) * K * AL_CFG.pay);
function alPayCheck() {
  if (!HI.uid || !HI.doc || (typeof SG_VIS === 'object' && SG_VIS) || typeof ftAddCurrency !== 'function') return;
  const A = trSt(), paid = A.lhp = A.lhp || {}; let tot = 0; const who = [];
  for (const { r, K } of alHelped()) {
    if (paid[r.sd]) continue;
    paid[r.sd] = today(); const v = alPay(r.s, K); if (v > 0) { tot += v; who.push(`${r.n || 'A housemate'} ${'★'.repeat(r.s)}`); }
  }
  for (const [k, d] of Object.entries(paid)) if (d < addDays(today(), -90)) delete paid[k];
  if (!who.length && !tot) return;
  if (tot) ftAddCurrency(tot, tot);
  save();
  if (tot) toast('🤝 Thanks for the hand', `You fought beside ${who.join(', ')}: +${tot} ${LUMEN} and ${EMBER}`);
}
setInterval(() => { try { alPayCheck(); } catch (e) { } }, 30000);
// the War room card says what lending a hand pays
const AL_WAR0 = alWarHtml;
alWarHtml = function (d) { return AL_WAR0(d).replace('In a war you can go with one attack.', `In a war you can go with one attack, and you get ${Math.round(AL_CFG.pay * 100)}% of its reward as a thank-you.`); };

// ---------- term medals and House of the term ----------
// finished terms, newest first (at most n)
function t2Past(n = 6) {
  const out = []; let T = termOf(); if (today() <= T.to) T = termOf(addDays(T.from, -1));
  for (let i = 0; i < n && T && !out.some(x => x.key === T.key); i++) { if (T.to < today()) out.push(T); T = termOf(addDays(T.from, -1)); }
  return out;
}
// the medals a finished term gave: [{ h, m: 1 to 3 }]; only houses that scored
function t2Medals(T) { return t2Season(T).filter(r => r.pts > 0).slice(0, 3).map((r, i) => ({ h: r.h, m: i + 1, pts: r.pts })); }
// the reigning House of the term: the winner of the last finished term
function t2Champ() { const T = t2Past(1)[0]; if (!T) return null; const w = t2Medals(T)[0]; return w ? { h: w.h, T } : null; }
const t2Crown = h => { const c = t2Champ(); return c && c.h === h ? ` <span class="tag" title="House of the term: ${esc(t2Name(c.T))}">👑 House of the term</span>` : ''; };
function t2MedalHtml() {
  const c = t2Champ(), me = hsState().id, M = { 1: 0, 2: 0, 3: 0 };
  for (const T of t2Past(12)) for (const x of t2Medals(T)) if (x.h === me) M[x.m]++;
  const shelf = [['🥇', M[1]], ['🥈', M[2]], ['🥉', M[3]]].filter(([, k]) => k).map(([e, k]) => `${e}×${k}`).join(' ');
  const ch = c ? hsHouse(c.h) : null;
  return `<div class="t2medals small-text">${ch ? `<p>👑 <b>House of the term</b> (${esc(t2Name(c.T))}): <b>${ch.e} ${esc(ch.name)}</b></p>` : ''}${me ? `<p>${shelf ? `Your house's medals: ${shelf}` : 'Your house hasn\'t won a medal yet.'} <span class="muted">The top 3 houses each term get 🥇🥈🥉, and the winner is House of the term until the next term ends.</span></p>` : ''}</div>`;
}
const T2_CARD0 = t2SeasonCard;
t2SeasonCard = function () {
  const html = T2_CARD0(), c = t2Champ();
  return html.replace(/(<b>)([^<]*)(<\/b>)(?=<span><\/span>)/g, (m0, a, nm, z) => { const x = c && hsHouse(c.h); return x && nm === `${x.e} ${x.name}` ? `${a}${nm}${z} 👑` : m0; }).replace(/<\/div>$/, `${t2MedalHtml()}</div>`);
};
