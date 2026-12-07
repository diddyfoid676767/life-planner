'use strict';
/* 2.111 Grow your knight, part 1 (character-upgrades/proposal.md, Eli picked "Grow your knight + Daily XP").
   - Talents: one point per level after 1 (49 at level 50). Three branches, each four tiers; a tier opens
     once that branch has enough points in it. Talents add to the same buffs gear gives (fight.js
     ftGearBuffs), so they count in every fight: Souls bosses, duels, sieges and the quick fight.
     Two new buff keys: cs (class skill damage) and sr (stamina comes back faster), used in souls.js.
     A free reset once a week (Monday to Sunday).
   - Level-up moment: a full-screen card the first time Solis sees you at a new level, with what it unlocked.
   - Daily XP: finishing every habit on your Daily list (daily.js) for the day gives XP: 10, plus 2 for each
     day in a row before it, up to 20. Days with no habits set don't break the run. Saved per day in
     cdState().kn.dxp, so deleting a habit later doesn't take XP away. Unticking today takes today's back.
   - HUD: the level pill shows your XP bar and a dot when you have points to spend. C opens Talents.
   State: cdState().kn = { tal: { nodeId: ranks }, reset: 'monday of the last free reset', seenLv, dxp: { date: xp } } */

const KN_BR = [
  { id: 'might', n: 'Might', e: '⚔️', d: 'Hit harder with moves and your class skills', col: '#e8604c', nodes: [
    { id: 'm1', n: 'Sharp Edge', e: '🗡️', max: 5, b: { mv: .03 }, need: 0 },
    { id: 'm2', n: 'Keen Eye', e: '🎯', max: 5, b: { cr: .015 }, need: 3 },
    { id: 'm3', n: 'Finisher', e: '💥', max: 5, b: { wk: .05 }, need: 6 },
    { id: 'm4', n: 'Mastery', e: '🌟', max: 1, b: { cs: .25 }, need: 12, cls: true },
  ] },
  { id: 'arcana', n: 'Arcana', e: '✨', d: 'Stronger spells and sharper weak-point hits', col: '#7c5cff', nodes: [
    { id: 'a1', n: 'Spark of Study', e: '📖', max: 5, b: { sp: .03 }, need: 0 },
    { id: 'a2', n: 'Insightful', e: '🔍', max: 5, b: { wk: .04 }, need: 3 },
    { id: 'a3', n: 'Spellweaver', e: '🌀', max: 5, b: { sp: .03, cr: .01 }, need: 6 },
    { id: 'a4', n: 'Sun Sigil', e: '☀️', max: 1, b: { sp: .1, mv: .05 }, need: 12 },
  ] },
  { id: 'guard', n: 'Guard', e: '🛡️', d: 'More health, less damage taken, more stamina', col: '#2f9e44', nodes: [
    { id: 'g1', n: 'Toughness', e: '❤️', max: 5, b: { hp: 8 }, need: 0 },
    { id: 'g2', n: 'Iron Skin', e: '🪨', max: 5, b: { dr: .02 }, need: 3 },
    { id: 'g3', n: 'Second Wind', e: '💨', max: 5, b: { sr: .05 }, need: 6 },
    { id: 'g4', n: 'Hearthfire', e: '🔥', max: 1, b: { rg: 3, hp: 20 }, need: 12 },
  ] },
];
const KN_NODE = Object.fromEntries(KN_BR.flatMap(B => B.nodes.map(n => [n.id, { ...n, br: B.id }])));
const KN_BUFF_TXT = { cs: ['Class skill damage', v => `+${Math.round(v * 100)}%`], sr: ['Stamina back', v => `+${Math.round(v * 100)}% faster`] };
const knBuffTxt = b => Object.entries(b).map(([k, v]) => { const f = (typeof FT_BUFF === 'object' && FT_BUFF[k]) || KN_BUFF_TXT[k]; return f ? `${f.length === 3 ? f[1] : f[0]} ${(f.length === 3 ? f[2] : f[1])(Math.round(v * 1000) / 1000)}` : ''; }).filter(Boolean).join(', ');

const knS = () => { const c = cdState(); const k = c.kn = c.kn || {}; k.tal = k.tal || {}; k.dxp = k.dxp || {}; return k; };
const knSpent = () => Object.values(knS().tal).reduce((a, n) => a + (+n || 0), 0);
const knBrPts = br => KN_BR.find(B => B.id === br).nodes.reduce((a, n) => a + (+knS().tal[n.id] || 0), 0);
function knPoints() { const lv = typeof solisLevel === 'function' ? solisLevel().n : 1; return Math.max(0, lv - 1 - knSpent()); }
// the buffs your talents give, in gear-buff form
function knBuffs() {
  const g = {}; let k; try { k = knS(); } catch (e) { return g; }
  for (const [id, r] of Object.entries(k.tal)) { const N = KN_NODE[id]; if (!N || !r) continue; for (const [b, v] of Object.entries(N.b)) g[b] = (g[b] || 0) + v * Math.min(r, N.max); }
  return g;
}
const knNodeOpen = N => knBrPts(N.br) >= N.need;
function knAdd(id) {
  const N = KN_NODE[id], k = knS(); if (!N) return;
  const r = +k.tal[id] || 0;
  if (r >= N.max) return;
  if (!knNodeOpen(N)) { toast('Not open yet', `Put ${N.need} points into ${KN_BR.find(B => B.id === N.br).n} first.`); return; }
  if (knPoints() < 1) { toast('No talent points', 'You get one each time you level up. Study and train to level up.'); return; }
  k.tal[id] = r + 1; save(); render(); shellHudSafe();
  if (typeof sfx === 'function') try { sfx(k.tal[id] >= N.max ? 'success' : 'pop'); } catch (e) { }
}
const knFreeReset = () => knS().reset !== mondayOf(today());
function knReset() {
  const k = knS(); if (!knSpent()) return;
  if (!knFreeReset()) { toast('One free reset a week', 'Your next free reset is on Monday.'); return; }
  if (!confirm(`Take back all ${knSpent()} talent points so you can spend them again? You get one free reset a week.`)) return;
  k.tal = {}; k.reset = mondayOf(today()); save(); render(); shellHudSafe();
  if (typeof sfx === 'function') try { sfx('undo'); } catch (e) { }
}
const shellHudSafe = () => { if (typeof shellHud === 'function') try { shellHud(); } catch (e) { } };

// ---------- Daily XP ----------
const KN_DXP = { base: 10, perDay: 2, max: 20 };
const knDailyXpSum = () => { try { return Object.values(knS().dxp).reduce((a, n) => a + (+n || 0), 0); } catch (e) { return 0; } };
// called when a Daily habit is ticked: today's XP is set while every habit for today is done
function knDailyCheck() {
  if (typeof dyToday !== 'function') return 0;
  const t = today(), k = knS(), list = dyToday(t), full = list.length && list.every(h => dyDone(h, t)), had = k.dxp[t] || 0;
  if (!full) { if (had) { delete k.dxp[t]; save(); shellHudSafe(); } return 0; }
  if (had) return had;
  let run = 0, d = addDays(t, -1);
  for (let skip = 0; skip < 14 && run < 50; d = addDays(d, -1)) {
    if (k.dxp[d]) { run++; continue; }
    if (!dyToday(d).length) { skip++; continue; } // nothing set that day: doesn't break it
    break;
  }
  const xp = Math.min(KN_DXP.max, KN_DXP.base + KN_DXP.perDay * run);
  k.dxp[t] = xp; save(); shellHudSafe();
  toast(`🔁 Daily list done: +${xp} XP`, run ? `${run + 1} days in a row. Keep it going for more XP each day (up to ${KN_DXP.max}).` : 'Finish it again tomorrow for more XP.');
  setTimeout(knLevelCheck, 400);
  return xp;
}
const knDailyXpToday = () => { try { return knS().dxp[today()] || 0; } catch (e) { return 0; } };

// ---------- level-up moment ----------
function knUnlocks(n) {
  const out = ['🌟 A talent point to spend'];
  try { for (const s of FT_SKILLS.filter(s => ftSkillLv(s) === n)) out.push(`${s.e} New ${s.k === 'spell' ? 'spell' : 'move'} in the shop: ${s.n}`); } catch (e) { }
  try { for (const [r, lv] of Object.entries(FT_GEAR_LV)) if (lv === n && lv > 1) out.push(`🛡️ You can wear ${r} gear`); } catch (e) { }
  if (n === 8) out.push('🎭 Pick your class in the Hall');
  return out;
}
function knLevelCheck() {
  if (typeof D !== 'object' || !D || typeof solisLevel !== 'function') return;
  let L; try { L = solisLevel(); } catch (e) { return; }
  const k = knS();
  if (k.seenLv == null) { k.seenLv = L.n; save(); return; } // first run: no card for levels you already had
  if (L.n <= k.seenLv) return;
  if ((typeof SO !== 'undefined' && SO) || document.getElementById('knlv') || document.querySelector('dialog[open]')) return; // after the fight
  const from = k.seenLv; k.seenLv = L.n; save();
  const ups = [], pts0 = knPoints(); for (let n = from + 1; n <= L.n; n++) ups.push(...knUnlocks(n).slice(1));
  ups.unshift(`🌟 ${pts0 === 1 ? 'A talent point' : pts0 + ' talent points'} to spend`);
  const pts = knPoints();
  const el = document.createElement('div'); el.id = 'knlv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Level up');
  el.innerHTML = `<div class="knlv-in"><div class="knlv-rays"></div><small>Level up</small><b class="knlv-n">${L.n}</b>
    <p>${L.n - from > 1 ? `You went up ${L.n - from} levels.` : 'Your knight grows stronger.'}</p>
    <ul>${ups.slice(0, 6).map(u => `<li>${esc(u)}</li>`).join('')}${ups.length > 6 ? `<li>…and ${ups.length - 6} more</li>` : ''}</ul>
    <div class="knlv-acts"><button type="button" class="btn primary" data-kn="open">Spend ${pts} talent point${pts === 1 ? '' : 's'}</button><button type="button" class="btn" data-kn="lvx">Later</button></div></div>`;
  document.body.appendChild(el);
  if (typeof sfx === 'function') try { sfx('levelup'); } catch (e) { }
}
setInterval(knLevelCheck, 4000);

// ---------- the Talents tab in the Hall ----------
function knTalHtml() {
  const pts = knPoints(), k = knS(), cls = typeof cdClassInfo === 'function' ? cdClassInfo() : null;
  const col = B => {
    const bp = knBrPts(B.id);
    return `<div class="kn-br" style="--kc:${B.col}"><div class="kn-bh"><span>${B.e}</span><b>${B.n}</b><small>${bp} pt${bp === 1 ? '' : 's'}</small></div><p class="kn-bd">${B.d}</p>
      ${B.nodes.map(n => {
        const N = KN_NODE[n.id], r = +k.tal[n.id] || 0, open = knNodeOpen(N), full = r >= n.max, can = open && !full && pts > 0;
        const name = n.cls && cls ? `${cls.n} Mastery` : n.n;
        const per = knBuffTxt(n.b), now = r ? knBuffTxt(Object.fromEntries(Object.entries(n.b).map(([b, v]) => [b, v * r]))) : '';
        return `<button type="button" class="kn-node ${full ? 'full' : ''} ${open ? '' : 'locked'} ${can ? 'can' : ''}" data-kn="add" data-id="${n.id}" ${can ? '' : 'aria-disabled="true"'}
          title="${esc(name)}: ${esc(per)}${n.max > 1 ? ' per point' : ''}${open ? '' : ` (opens with ${n.need} points in ${B.n})`}">
          <span class="kn-ne">${open ? n.e : '🔒'}</span><span class="kn-nt"><b>${esc(name)}</b><small>${open ? esc(now || per + (n.max > 1 ? ' each' : '')) : `Needs ${n.need} in ${B.n}`}</small></span>
          <span class="kn-nr">${r}/${n.max}</span></button>`;
      }).join('')}</div>`;
  };
  const tot = knBuffs();
  return `<div class="kn-tal"><div class="kn-top">${pts ? `<b class="kn-pts on" title="Talent points to spend">${pts}</b>` : ''}
      <span class="muted small-text">${pts ? 'Click a glowing talent to put a point in.' : 'You get a talent point every level.'} Tiers open as you put points into a branch.</span>
      <button type="button" class="btn small" data-kn="reset" ${knSpent() ? '' : 'disabled'} title="${knFreeReset() ? 'Free this week' : 'Used this week: free again on Monday'}">↺ Reset${knFreeReset() ? '' : ' (Monday)'}</button></div>
    <div class="kn-grid">${KN_BR.map(col).join('')}</div>
    ${Object.keys(tot).length ? `<p class="muted small-text kn-sum"><b>All your talents:</b> ${esc(knBuffTxt(tot))}. They count in every fight, on top of your gear.</p>` : ''}</div>`;
}
if (typeof BW_DEF === 'object' && BW_DEF.hall) {
  const hall0 = BW_DEF.hall;
  BW_DEF.hall = () => {
    const d = hall0();
    d.tabs.splice(1, 0, ['tal', 'Talents', () => {
      const L = solisLevel(), pts = knPoints(), dx = knDailyXpToday();
      return { k: `Level ${L.n}`, v: pts ? `${pts} talent point${pts === 1 ? '' : 's'} to spend` : L.max ? 'Top level' : `${(L.need - L.into).toLocaleString()} XP to level ${L.n + 1}`,
        hint: `XP comes from every Lumen and Ember you earn, plus your Daily list${dx ? ` (+${dx} today)` : ''}`, html: knTalHtml(), list: [] };
    }]);
    // the Character tab says when there are points waiting
    const me = d.tabs.find(t => t[0] === 'me');
    if (me) { const f = me[2]; me[2] = () => { const c = f(), pts = knPoints(); if (pts) (c.list = c.list || []).unshift(bwRow(`🌟 Talent points <button type="button" class="btn small primary" data-kn="open">Spend</button>`, String(pts), 'gold')); return c; }; }
    return d;
  };
}
function knOpen() { document.getElementById('knlv')?.remove(); if (typeof bwOpen === 'function') bwOpen('hall', 'tal'); }

// ---------- events ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-kn]'); if (!b) return;
  e.preventDefault();
  const a = b.dataset.kn;
  if (a === 'add') knAdd(b.dataset.id);
  else if (a === 'reset') knReset();
  else if (a === 'open') knOpen();
  else if (a === 'lvx') document.getElementById('knlv')?.remove();
});
document.addEventListener('keydown', e => {
  const t = e.target;
  if (e.key === 'Escape' && document.getElementById('knlv')) { document.getElementById('knlv').remove(); e.stopPropagation(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
  if (e.key !== 'c' && e.key !== 'C') return;
  if (typeof D !== 'object' || !D || document.querySelector('dialog[open]') || (document.getElementById('cmdk') && !document.getElementById('cmdk').hidden)) return;
  if ((typeof WK === 'object' && WK.on) || (typeof SO !== 'undefined' && SO) || ui.wmode || ui.hxP) return;
  e.preventDefault();
  knOpen();
}, true);

// ---------- 2.112 Grow your knight, part 2 ----------
/* Forging: any gear piece goes +1 to +10 at the Hall's Forge tab. Each + raises its buffs by 10%
   (fight.js ftForged). It costs mostly Ember, more for rarer pieces and higher +. Scrapping a forged
   piece gives back 40% of what forging it cost (fight.js ftScrap). The + lives on the piece (p.f). */
const KN_FORGE = { max: 10, e: 18, l: 6, back: .4 };
const knRarK = p => (typeof ftRar === 'function' ? ftRar(p.r)[2] : 1);
function knForgeCost(p, to = (+p.f || 0) + 1) { const k = knRarK(p); return { l: Math.round(KN_FORGE.l * to * k), e: Math.round(KN_FORGE.e * to * k) }; }
function knForgeRefund(p) { let l = 0, e = 0; for (let i = 1; i <= (+p.f || 0); i++) { const c = knForgeCost(p, i); l += c.l; e += c.e; } return Math.round((l + e) / 2 * KN_FORGE.back); }
function knForge(id) {
  const st = ftState(), p = st.gear.find(x => x.id === id); if (!p) return;
  const f = +p.f || 0; if (f >= KN_FORGE.max) return;
  const c = knForgeCost(p), w = cdWallet();
  if (w.lumen < c.l || w.ember < c.e) { toast('Not enough to forge', `+${f + 1} needs ${c.l} ${LUMEN} Lumen and ${c.e} ${EMBER} Ember. Study and train to earn more.`); if (typeof sfx === 'function') try { sfx('deny'); } catch (e) { } return; }
  ftTake(c.l, c.e); p.f = f + 1; save(); render();
  toast(`🔨 ${p.n} is now +${p.f}`, ftBuffText(ftForged(p)));
  if (typeof sfx === 'function') try { sfx(p.f % 5 === 0 ? 'levelup' : 'success'); } catch (e) { }
}

/* Training: real study and workouts this term train your card stats a little, on top of what your
   scores and PRs give. Study feeds Mind by subject (the same weights as scores, cards.js); workouts feed
   Body by sport. Every 3 hours of matching work this term is +1, up to +5 per stat. It starts again each term. */
const KN_TRAIN = { mins: 180, max: 5 };
const KN_SPORT = { 'Running': { spd: .5, end: .5 }, 'Cycling': { end: .7, str: .3 }, 'Swimming': { end: .6, str: .4 }, 'Triathlon': { end: .8, spd: .2 }, 'Strength / Gym': { str: .8, end: .2 },
  'Speed / Agility': { spd: .5, agi: .5 }, 'Team sport': { agi: .4, spd: .3, end: .3 }, 'Hiking': { end: 1 }, 'Other': { end: .5, agi: .5 } };
let KN_TR_C = { k: '', v: null };
function knTrain() {
  const t = today(), T = typeof termOf === 'function' ? termOf(t) : { from: addDays(t, -90) }, from = T.from;
  const key = t + from + D.focusLogs.length + D.workouts.length + D.subjects.length;
  if (KN_TR_C.k === key) return KN_TR_C.v;
  const m = {};
  const add = (wts, mins) => { for (const [k, v] of Object.entries(wts)) m[k] = (m[k] || 0) + v * mins; };
  const sw = {}; for (const s of D.subjects) sw[s.id] = typeof cdSubjInfo === 'function' ? cdSubjInfo(s.name)[0] : {};
  for (const l of D.focusLogs) if (l.date >= from && l.date <= t && sw[l.subjectId] && +l.mins >= 15) add(sw[l.subjectId], +l.mins);
  for (const w of D.workouts) if (w.done && w.date >= from && w.date <= t && +w.duration >= 15) add(KN_SPORT[w.sport] || KN_SPORT.Other, +w.duration);
  const out = {};
  for (const [k] of [...MIND_STATS, ...BODY_STATS]) { const mins = m[k] || 0, n = Math.min(KN_TRAIN.max, Math.floor(mins / KN_TRAIN.mins)); out[k] = { n, mins: Math.round(mins), next: n >= KN_TRAIN.max ? 1 : (mins % KN_TRAIN.mins) / KN_TRAIN.mins }; }
  KN_TR_C = { k: key, v: out };
  return out;
}
function knTrainRows() {
  const tr = knTrain(), rows = [bwHd('Training this term <small class="bw-pl">study and workouts add up to +5 to each stat</small>')];
  for (const [k, n, col] of [...MIND_STATS, ...BODY_STATS]) { const x = tr[k]; rows.push(bwRow(`<i class="bwdot" style="--c:${col}"></i>${n} <span class="kn-trbar"><u style="width:${Math.round(x.next * 100)}%;background:${col}"></u></span>`, x.n ? `+${x.n}${x.n >= KN_TRAIN.max ? ' max' : ''}` : '+0', x.n ? 'gold' : '')); }
  return rows;
}

// the cape grows grander every 10 levels: trim at 10, double trim at 20, gold sun at 30, stars at 40, a shining crest at 50
const knTier = (lv = typeof solisLevel === 'function' ? solisLevel().n : 1) => Math.min(5, Math.floor(lv / 10));
const KN_TIER_TXT = ['', 'gold trim on your cape', 'a double gold trim', 'a gilded sun crest', 'stars stitched on your cape', 'a shining sun crest'];

if (typeof BW_DEF === 'object' && BW_DEF.hall) {
  const hall1 = BW_DEF.hall;
  BW_DEF.hall = () => {
    const d = hall1();
    const me = d.tabs.find(t => t[0] === 'me');
    if (me) { const f = me[2]; me[2] = () => { const c = f(), tier = knTier(), nx = Math.min(50, (tier + 1) * 10); c.list = [...(c.list || []), bwRow('🧥 Knight look', tier >= 5 ? 'all unlocked' : `level ${nx}: ${KN_TIER_TXT[tier + 1]}`, tier ? 'gold' : ''), ...knTrainRows()]; return c; }; }
    d.tabs.push(['forge', 'Forge', () => {
      const st = ftState(), worn = Object.values(st.wear || {}), w = cdWallet();
      const list = st.gear.slice().sort((a, b) => worn.includes(b.id) - worn.includes(a.id) || knRarK(b) - knRarK(a));
      const row = p => {
        const f = +p.f || 0, c = knForgeCost(p), ok = w.lumen >= c.l && w.ember >= c.e;
        return bwRow(`${ftGearChip(p)}${worn.includes(p.id) ? ' <span class="tag green">Wearing</span>' : ''}`,
          f >= KN_FORGE.max ? '<b class="ftplus">+10 max</b>' : `<button type="button" class="btn small ${ok ? 'primary' : ''}" data-kn="forge" data-id="${p.id}" title="Each + raises its buffs by 10%">🔨 +${f + 1} · ${c.l} ${LUMEN} ${c.e} ${EMBER}</button>`);
      };
      return { k: 'Forge', v: list.length ? `${list.filter(p => p.f).length} of ${list.length} pieces forged` : 'No gear yet',
        hint: `Each + makes a piece 10% stronger, up to +10. You have ${w.lumen.toLocaleString()} ${LUMEN} and ${w.ember.toLocaleString()} ${EMBER}`,
        list: list.map(row), empty: 'Gear drops from boss fights, duels and spars. Bring it here to forge it stronger.' };
    }]);
    return d;
  };
}
document.addEventListener('click', e => { const b = e.target.closest('[data-kn="forge"]'); if (b) { e.preventDefault(); knForge(b.dataset.id); } });
