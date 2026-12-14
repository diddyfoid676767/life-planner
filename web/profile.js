'use strict';
/* The Hall (2.113): your character on one full-screen page. Your 3D knight on the left; on the
   right one scrolling column of sections: Gear (with forging), Stats, Talents, Spells & moves,
   Looks (cosmetics and the weekly shop), Class, then Records & scores, Season and Account,
   which start folded. A bar along the top jumps to any section. It replaced the small Hall window
   and the old four-tab You page. Settings sits behind the gear button. */

const PF = {};
const PF_CATS = [['look', '🪞 Look like me'], ['shop', '🛒 Shop'], ['hair', '💇 Hair'], ['hairCol', '🎨 Hair colour'], ['face', '😀 Face'], ['hat', '🧢 Headwear'], ['kit', '👕 Kit'], ['shoes', '👟 Shoes'], ['extra', '✨ Extras'], ['pet', '🐶 Pet'], ['bg', '🌄 Background'], ['skin', 'Skin tone']];
const YOU_LEFT = ['head', 'chest', 'hand'], YOU_RIGHT = ['legs', 'feet', 'charm'];
function pfSpec() {
  const av = myAv(), tryId = ui.pfTry && cos(ui.pfTry), cat = ui.pfCat || 'shop';
  const s = { ...avatarSpec(av) };
  if (tryId) { s[tryId.cat] = tryId.id; if (tryId.cat === 'kit') s.kitC = tryId.c || s.kitC; }
  if (cat === 'look' && hallIsOpen('looks')) { s.hat = 'hat_none'; s.eyes = 'eye_none'; } // so you can see your face while you change it
  return s;
}
// what's worn, with the piece you're previewing swapped in
function youWear() {
  const st = ftState(), w = { ...st.wear }, t = ui.gearTry && st.gear.find(x => x.id === ui.gearTry);
  if (t) w[t.slot] = t.id; else ui.gearTry = null;
  return w;
}
function youSlot(k) {
  const st = ftState(), [, n, e] = FT_GEAR_SLOTS.find(s => s[0] === k), w = youWear(), p = st.gear.find(x => x.id === w[k]), tr = ui.gearTry && p?.id === ui.gearTry, S = p && ftSetOf(p);
  const have = st.gear.filter(x => x.slot === k).length;
  return `<button type="button" class="ygslot ${p ? 'on' : ''} ${tr ? 'trying' : ''} ${ui.gearSlot === k ? 'open' : ''}" data-pf="slot" data-v="${k}" ${p ? `style="--rc:${ftRar(p.r)[3]}"` : ''} title="${p ? esc(ftBuffText(ftForged(p))) : `No ${n.toLowerCase()} gear on`}">
    <span class="yge">${p ? p.e : e}</span><span class="ygt"><small>${n}${tr ? ' · preview' : ''}</small><b>${p ? esc(p.n) : 'Empty'}</b>${S ? `<em>${S.e} ${S.n}</em>` : have ? `<em>${have} in bag</em>` : ''}</span></button>`;
}
// set bonuses under the equipment slots
function youSets() {
  const st = ftState(), sets = ftSets(st, youWear());
  return sets.length ? `<div class="ysets">${sets.map(({ S, n }) => `<div class="${n >= 3 ? 'live' : ''}" title="3 pieces: ${esc(ftBuffText(S.b3))} · 5 pieces: ${esc(ftBuffText(S.b5))}">${S.e} <b>${S.n} set</b> ${n}/${S.pcs.length >= 6 ? 6 : 5}<small>${n >= 5 ? ftBuffText({ ...S.b3, ...Object.fromEntries(Object.entries(S.b5).map(([k, v]) => [k, v + (S.b3[k] || 0)])) }) : n >= 3 ? `${ftBuffText(S.b3)} · 5 for more` : `wear 3 for ${ftBuffText(S.b3)}`}</small></div>`).join('')}</div>`
    : '<p class="ynote">Wear 3 matching pieces (Scholar, Ironclad or Athlete) for a set bonus.</p>';
}
// what the 3D avatar shows: your look, cosmetics, and the gear you wear (where no cosmetic covers it)
function youAvData(spec) {
  const st = ftState(), wear = youWear(), gear = {}, cls = cdClassInfo();
  if (!D.settings.avHideGear || ui.gearTry) for (const id of Object.values(wear)) { const p = st.gear.find(x => x.id === id); if (p && (!D.settings.avHideGear || p.id === ui.gearTry)) { const b = ftGearBase(p); if (b) gear[b] = ftRar(p.r)[3]; } }
  const tryP = ui.gearTry && st.gear.find(x => x.id === ui.gearTry);
  return { spec, gear, cls: cls ? cls.col : '', force: tryP ? ftGearBase(tryP) : '' };
}
function youClassCard() {
  const st = cdState(), cls = cdClassInfo(), SL = solisLevel(), need = solisLvXp(CD_CLASS_LV);
  if (!cls && SL.n < CD_CLASS_LV) return `<div class="card yclass locked"><span class="yce">🔒</span><div><b>Classes unlock at level ${CD_CLASS_LV}</b><div class="muted small-text">${(need - SL.xp).toLocaleString()} XP to go (${SL.xp.toLocaleString()} / ${need.toLocaleString()}). Then you choose one of ${CD_CLASSES.length} classes for good: a title, an aura and two skills only that class has.${st.cls ? ` You picked ${cdClassInfo(st.cls)?.n} earlier, and you'll get to confirm it then.` : ''}</div><div class="cdtrack" style="margin-top:6px"><i style="width:${Math.min(100, SL.xp / need * 100)}%;background:linear-gradient(90deg,#f59f00,#4dabf7)"></i></div></div></div>`;
  if (!cls) return `<div class="card yclass ready"><span class="yce">✨</span><div><b>You've reached level ${CD_CLASS_LV}: choose your class</b><div class="muted small-text">It's permanent, so take a look at all ${CD_CLASSES.length}.</div></div><button class="btn primary" data-cls="open">Choose a class</button></div>`;
  const F = FT_CLASS[cls.id];
  return `<div class="card yclass" style="--cc:${cls.col}"><span class="yce">${cls.e}</span><div><b>${cls.n}</b> <span class="muted">· ${esc(cls.title)}</span><div class="small-text">${esc(F.p)} · Skills: ${ftClassSkills(cls.id).map(s => `${s.e} ${esc(s.n)}`).join(', ')}</div></div>
    ${st.respec > 0 ? `<button class="btn" data-cls="open" title="Use a Respec Scroll to pick a new class">📜 Respec (${st.respec})</button>` : '<span class="muted small-text" title="A very rare drop when your house kills the weekly Warband">📜 No Respec Scrolls</span>'}</div>`;
}
// 2.127: PRs and grades each have one home now (the Training hall and the Library); the Hall keeps a short summary
function youRecords() {
  const B = myBests(), bests = TESTS.filter(T => B[T.id] != null).map(T => { const rk = rankOf(testLevel(T, B[T.id]) ?? 0); return `<div class="lbest" style="--rk:${rk.col}"><small>${esc(T.name)}</small><b>${fmtTest(T, B[T.id])}</b>${rankTag(rk)}</div>`; }).slice(0, 6);
  const latest = cdScores(), subs = D.subjects.filter(s => latest[s.id]).map(s => `<div><span><span class="dot" style="background:${s.color}"></span> ${esc(s.name)}</span><b>${latest[s.id].pct}%</b></div>`);
  return `<div class="hduo"><div class="card"><div class="card-head"><h3>🏅 Your bests</h3><span style="flex:1"></span><button class="btn small" data-shell="bw" data-v="training">💪 PRs in the Training hall</button></div>
      ${bests.length ? `<div class="lbests">${bests.join('')}</div>` : '<p class="hnote">Log a PR in the Training hall and it shows here with its rank.</p>'}</div>
    <div class="card"><div class="card-head"><h3>🎓 SAC averages</h3><span style="flex:1"></span><button class="btn small" data-shell="bw" data-v="library">📚 Grades in the Library</button></div>
      ${subs.length ? `<div class="cdmini">${subs.join('')}</div>` : '<p class="hnote">Add or import your results in the Library and your averages show here.</p>'}
      <p class="hnote">Your SAC scores build your Mind stats, and your PRs your Body stats.</p></div></div>`;
}
// ---------- 2.113 the Hall: one big page for your character ----------
/* Eli: "the You / Hall thing should be one page where you can do everything, and simpler".
   Before, the Hall was a small window (Character, Talents, Gear, Forge) that sent you on to the You
   page (Character, Records, Stats, Account). Now the Hall IS that page, full screen: your knight
   stands on the left, and everything else is one scrolling column of plain sections on the right,
   with a bar along the top to jump to any of them. The everyday sections are open; Records, Grades
   and Account start folded. Folding or opening a section is remembered while Solis is open. */
const HALL_SECS = [['gear', '🛡️', 'Gear'], ['stats', '📊', 'Stats'], ['tal', '🌟', 'Talents'], ['skills', '⚔️', 'Spells & moves', 'Spells'], ['looks', '🪞', 'Looks'], ['book', '📖', 'Collection book', 'Book'], ['class', '🎭', 'Class'], ['rec', '🏆', 'Records & scores', 'Records'], ['grades', '🗓️', 'Season'], ['acct', '👤', 'Account']];
const HALL_FOLDED = ['book', 'rec', 'grades', 'acct']; // 2.151: the collection book starts folded (it's big)
const hallIsOpen = id => { const o = (ui.hallSec || {})[id]; return o == null ? !HALL_FOLDED.includes(id) : !!o; };
// open a section and scroll to it (after the next render)
function hallGo(id) {
  ui.hallSec = { ...(ui.hallSec || {}), [id]: 1 }; ui.hallGo = id;
  if (view !== 'profile') { view = 'profile'; window.scrollTo(0, 0); }
  render();
}
function hallScroll() {
  const id = ui.hallGo; if (!id) return; ui.hallGo = '';
  requestAnimationFrame(() => { const el = document.getElementById('hsec-' + id), col = document.querySelector('.hall-r'); if (el && col) col.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' }); });
}
function hallSec(id, sum, body, cls = '') {
  const [, e, n] = HALL_SECS.find(x => x[0] === id), open = hallIsOpen(id);
  return `<section class="hsec ${open ? 'open' : ''} ${cls}" id="hsec-${id}">
    <button type="button" class="hsec-h" data-pf="sec" data-v="${id}" aria-expanded="${open}"><span class="hsec-e">${e}</span><b>${n}</b><small>${sum || ''}</small><i class="hsec-chev">${open ? '▾' : '▸'}</i></button>
    ${open ? `<div class="hsec-b">${body()}</div>` : ''}</section>`;
}
// what's waiting for you: shown as bright chips in the header
function hallTodo() {
  const out = [], pts = typeof knPoints === 'function' ? knPoints() : 0;
  if (pts) out.push(['tal', `🌟 ${pts} talent point${pts === 1 ? '' : 's'} to spend`]);
  if (!cdClassInfo() && solisHas(CD_CLASS_LV)) out.push(['class', '🎭 Choose your class']);
  const st = ftState(), lv = solisLevel().n, free = FT_GEAR_SLOTS.filter(([k]) => !st.wear[k] && st.gear.some(p => p.slot === k && lv >= ftGearLv(p))).length;
  if (free) out.push(['gear', `🛡️ ${free} empty slot${free === 1 ? '' : 's'} you have gear for`]);
  const sp = FT_SPELLS - st.eq.spell.length, mv = FT_MOVES - st.eq.move.length, spare = st.own.filter(id => { const s = ftSkill(id); return s && !st.eq[s.k].includes(id) && (s.k === 'spell' ? sp : mv) > 0; }).length;
  if (spare) out.push(['skills', `⚔️ ${spare} spell${spare === 1 ? '' : 's'} or move${spare === 1 ? '' : 's'} not equipped`]);
  return out;
}
// the stats: overall, Mind and Body bars (with what training added), and what you bring to a fight
function hallStats() {
  const ch = cdChar(), st = ftState(), wear = youWear(), tr = typeof knTrain === 'function' ? knTrain() : {};
  const g = ftGearBuffs(st, wear), hp = ftMaxHp(ch.all, g);
  const base = ui.gearTry ? ftGearBuffs(st) : null, hp0 = base ? ftMaxHp(ch.all, base) : hp;
  const txt = b => typeof knBuffTxt === 'function' ? knBuffTxt(b) : ftBuffText(b);
  const diff = base ? Object.keys({ ...g, ...base }).filter(k => k !== 'hp' && Math.abs((g[k] || 0) - (base[k] || 0)) > .001).map(k => { const d = (g[k] || 0) - (base[k] || 0); return `<span class="${d > 0 ? 'up' : 'down'}">${esc(txt({ [k]: Math.abs(d) })).replace('+', d > 0 ? '+' : '−')}</span>`; }) : [];
  const bars = stats => stats.map(([k, n, c]) => { const v = ch.m[k] ?? ch.b[k], t = tr[k]; return `<div class="hbar" title="${t ? `Training this term: +${t.n} (${fmtMins(t.mins) || '0m'} of matching study or workouts${t.n < 5 ? `, ${Math.round(t.next * 100)}% to the next +1` : ', the most it can add'})` : ''}"><span>${n}</span><div class="cdtrack"><i style="width:${v}%;background:${c}"></i></div><b>${v}</b>${t && t.n ? `<em>+${t.n}</em>` : '<em></em>'}</div>`; }).join('');
  const buffs = Object.fromEntries(Object.entries(g).filter(([k, v]) => k !== 'hp' && v));
  return `<div class="hstats">
    <div class="hovr"><div><small>Overall</small><b>${ch.ovr}</b></div><div><small>🧠 Mind</small><b>${ch.mind}</b></div><div><small>💪 Body</small><b>${ch.body}</b></div><div><small>❤️ Health</small><b>${hp}${hp !== hp0 ? ` <span class="${hp > hp0 ? 'up' : 'down'}">${hp > hp0 ? '+' : ''}${hp - hp0}</span>` : ''}</b></div></div>
    <div class="hbars"><div>${bars(MIND_STATS)}</div><div>${bars(BODY_STATS)}</div></div>
    ${Object.keys(buffs).length ? `<p class="hnote"><b>In fights</b> (gear, sets, talents and island perks): ${esc(txt(buffs))}</p>` : ''}
    ${diff.length ? `<p class="hnote hdiff">If you wear it: ${diff.join(' ')}</p>` : ''}
    <details class="hmore"><summary>How to raise your stats</summary>
      <p class="hnote">Mind comes from your SAC scores (add them in Records &amp; scores below). Body comes from your PRs and sports. On top of that, every 3 hours of study or workouts this term adds +1 to the stats they train, up to +5 each (the small gold number).</p>
      ${cdParts().stats}</details></div>`;
}
// gear: six slots; click one to see everything you have for it, then preview, wear, forge or scrap
function hallGear() {
  const st = ftState(), k = ui.gearSlot, lvN = solisLevel().n, w = cdWallet();
  let list = '';
  if (k) {
    const name = k === 'all' ? 'All your gear' : FT_GEAR_SLOTS.find(s => s[0] === k)[1];
    const items = st.gear.filter(p => k === 'all' || p.slot === k).sort((a, b) => (st.wear[b.slot] === b.id) - (st.wear[a.slot] === a.id) || FT_RAR.findIndex(x => x[0] === b.r) - FT_RAR.findIndex(x => x[0] === a.r));
    const forge = p => { if (typeof knForgeCost !== 'function') return ''; const f = +p.f || 0; if (f >= KN_FORGE.max) return '<span class="ftplus">+10 max</span>'; const c = knForgeCost(p), ok = w.lumen >= c.l && w.ember >= c.e; return `<button type="button" class="btn small ${ok ? 'hforge' : ''}" data-kn="forge" data-id="${p.id}" title="Forge it to +${f + 1}: each + makes it 10% stronger">🔨 +${f + 1} · ${c.l} ${LUMEN} ${c.e} ${EMBER}</button>`; };
    const scrap = p => `<button class="iconbtn" data-ft="scrap" data-id="${p.id}" title="Scrap for ${ftScrap(p)} ${LUMEN} and ${EMBER}">♻️</button>`;
    const rows = items.map(p => {
      const on = st.wear[p.slot] === p.id, gl = ftGearLv(p), R = ftRar(p.r), S = ftSetOf(p), tr = ui.gearTry === p.id;
      if (!on && lvN < gl) return `<div class="hgrow locked" id="hg-${p.id}"><span class="ftgear" style="--rc:${R[3]}">${p.e} ${R[1]} ${FT_GEAR_SLOTS.find(s => s[0] === p.slot)[1].toLowerCase()} piece</span><span class="muted small-text">buffs hidden</span><span class="hsp"></span><span class="tag">🔒 Level ${gl}</span>${scrap(p)}</div>`;
      const worn = st.gear.find(x => x.id === st.wear[p.slot]), cmp = on ? '' : hfxCompare(p, worn);
      return `<div class="hgrow ${tr ? 'trying' : ''} ${on ? 'on' : ''}" id="hg-${p.id}" data-tip="g" data-tid="${p.id}" ${on ? '' : `draggable="true" data-hdrag="gear" data-id="${p.id}"`}><div class="hgi">${on ? '' : '<span class="hgrip" title="Drag onto a slot">⠿</span>'}${ftGearChip(p)}${cmp ? `<div class="hcmps">${cmp}</div>` : ''}${S ? ` <span class="tag">${S.e} ${S.n}</span>` : ''}${k === 'all' ? ` <small class="muted">${FT_GEAR_SLOTS.find(s => s[0] === p.slot)[1]}</small>` : ''}</div><span class="hsp"></span>
        ${on ? `<span class="tag green">Wearing</span>${forge(p)}<button class="btn small" data-ft="unwear" data-k="${p.slot}">Take off</button>` : `<button class="btn small ${tr ? 'on' : ''}" data-ft="try" data-id="${p.id}">${tr ? 'Stop preview' : '👁 Preview'}</button><button class="btn small primary" data-ft="wear" data-id="${p.id}">Wear</button>${forge(p)}${scrap(p)}`}</div>`;
    }).join('');
    list = `<div class="hglist" data-hdrop="bag"><div class="hglist-h"><b>${name}</b><span class="hsp"></span>${k !== 'all' ? '<button type="button" class="ylink" data-pf="slot" data-v="all">Show all gear</button>' : ''}<button type="button" class="isx" data-pf="slot" data-v="" title="Close">✕</button></div>
      ${rows || `<p class="hnote">No ${k === 'all' ? '' : name.toLowerCase() + ' '}gear yet. Gear drops from boss fights, duels and spars.</p>`}
      ${st.gear.length ? `<p class="hnote">🔨 Forging makes a piece 10% stronger for each +, up to +10. You have ${LUMEN} ${w.lumen.toLocaleString()} and ${EMBER} ${w.ember.toLocaleString()}.</p>` : ''}</div>`;
  }
  const gs = ks => ks.map(hfxGearSlot).join('');
  return `<div class="hdoll"><div class="hdoll-c">${gs(['head', 'chest', 'legs'])}</div><div class="hdoll-m">${hfxDoll()}</div><div class="hdoll-c">${gs(['charm', 'hand', 'feet'])}</div></div>
    ${hfxGearTotals()}
    ${list || `<p class="hnote">Click a slot to change, preview or forge your gear, or drag a piece onto it. Hover anything for its buffs.${st.gear.length ? ` <button type="button" class="ylink" data-pf="slot" data-v="all">Show all ${st.gear.length} pieces</button>` : ''}</p>`}
    ${youSets()}
    <label class="hnote htoggle"><input type="checkbox" data-pf="hidegear" ${D.settings.avHideGear ? 'checked' : ''}> Hide gear on my knight (it still counts in fights)</label>`;
}
// spells and moves: 2.148 cards you can drag into slots, hover for details and test-cast; the shop folded underneath
function hallSkills() {
  const st = ftState(), cls = cdClass(), csk = typeof ftClassSkills === 'function' ? ftClassSkills(cls) : [];
  const [sk, si] = (ui.skSel || '').split('-'), pick = ui.skPick && ftSkill(ui.skPick);
  const row = k => [0, 1, 2].map(i => { const id = st.eq[k][i], s = id && ftSkill(id), sel = sk === k && +si === i; return s ? hfxSkillCard(s, { slot: { k, i }, sel }) : hfxEmptySlot(k, i, sel); }).join('');
  const own = [...new Set(st.own)].map(ftSkill).filter(Boolean), eq = [...st.eq.spell, ...st.eq.move].map(ftSkill).filter(Boolean).concat(csk);
  const col = k => own.filter(s => s.k === k).map(s => hfxSkillCard(s, { mini: true, inb: st.eq[k].includes(s.id), sel: ui.skPick === s.id || sk === k && st.eq[k][+si] === s.id })).join('');
  const tot = eq.reduce((n, s) => n + hfxHit(s), 0), heals = eq.filter(s => s.fx === 'heal' || s.heal).length, shields = eq.filter(s => s.fx === 'shield').length, stuns = eq.filter(s => s.stun).length;
  const hint = pick ? `Now click a ${pick.k} slot to put <b>${pick.e} ${esc(pick.n)}</b> in it.` : sk ? `Now click a ${sk} in your collection to put it in that slot (Esc to cancel).` : 'Drag a card onto a slot, or click a slot and then a card. Hover any card for the details, or ▶ to test it.';
  return `<div class="skbuild"><span class="skb-t">Your build</span><span>⚔ <b>${tot}</b> total hit</span>${heals ? `<span>💚 ${heals} heal${heals === 1 ? '' : 's'}</span>` : ''}${shields ? `<span>🛡️ ${shields} shield${shields === 1 ? '' : 's'}</span>` : ''}${stuns ? `<span>💫 ${stuns} stun${stuns === 1 ? '' : 's'}</span>` : ''}<span>${eq.length} skill${eq.length === 1 ? '' : 's'} in fights</span></div>
    <div class="skrows">
      <div class="skrow"><div class="ylbl">🧠 Spells <small>use Mind</small></div><div class="skslots">${row('spell')}</div></div>
      <div class="skrow"><div class="ylbl">💪 Moves <small>use Body</small></div><div class="skslots">${row('move')}</div></div>
      <div class="skrow"><div class="ylbl">🎭 Class skills <small>always in</small></div><div class="skslots cls">${csk.length ? csk.map(s => hfxSkillCard(s, { cls: true })).join('') : `<p class="hnote">${solisHas(CD_CLASS_LV) ? 'Choose your class to get its two skills.' : `Classes unlock at level ${CD_CLASS_LV}.`}</p>`}</div></div></div>
    <div class="sktray ${sk ? 'pick-' + sk : ''}" data-hdrop="tray"><div class="sktray-h"><b>Your collection</b><span class="hnote">${hint}</span></div>
      <div class="sktray-c">${col('spell')}${col('move')}</div><div class="sktray-drop">Drop here to take it off</div></div>
    <div class="hshopln"><span class="hnote">New spells and moves are in the Shop.</span><button type="button" class="btn small primary" data-shop="tab" data-v="spell">🛒 Buy spells and moves</button></div>`;
}
// looks: the cosmetics, right on the page (try one on and your knight on the left wears it)
function hallLooks(spec) {
  const av = myAv(), cat = ui.pfCat || 'shop';
  return `<div class="pfcats hcats">${PF_CATS.map(([k, l]) => `<button class="${cat === k ? 'on' : ''}" data-pf="cat" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="pfopts">${cat === 'look' ? lookEditor() : pfGrid(cat, av, spec)}</div>`;
}
function hallAccount() {
  return `<div class="hacct"><div class="card"><h3>About you</h3>
      <div class="frow"><div class="field"><label>Display name</label><input type="text" data-setting="name" value="${esc(D.settings.name || '')}" maxlength="30" placeholder="What friends see"></div>
        <div class="field"><label>Jersey number</label><input type="number" min="0" max="99" data-setting="jerseyNo" value="${esc(D.settings.jerseyNo ?? 11)}" style="width:90px"></div></div>
      ${acct.signedIn ? '<p class="muted small-text">Every jersey number can only be worn by one player. First come, first served.</p>' : acct.configured && !ONLINE ? '<p><a href="#" data-pf="login">Log in to show friends</a></p>' : ''}
      ${typeof myBadges !== 'undefined' && myBadges.length ? `<div class="pfbadges">${myBadges.filter(b => BADGES[b]).map(b => `<div class="pfbadge ${b}"><span>${BADGES[b][0]}</span><div><b>${BADGES[b][1]}</b><small>${esc(BADGES[b][2])}</small></div></div>`).join('')}</div>` : ''}
      <div class="row" style="margin-top:12px"><button class="btn" data-act="feedback">💬 Send feedback</button><button class="btn" data-act="goto" data-v="settings">⚙ All settings</button>${ONLINE ? '' : '<button class="btn" data-act="checkUpdateNow">Check for updates</button>'}</div></div>
    ${accountCard()}</div>`;
}
function viewProfile() {
  // links from elsewhere still say which old tab they meant: open that section instead
  if (ui.youTab) { const m = { rec: 'rec', stats: 'grades', acct: 'acct' }[ui.youTab]; if (m) { ui.hallSec = { ...(ui.hallSec || {}), [m]: 1 }; ui.hallGo = m; } ui.youTab = ''; }
  if (ui.youLook) { ui.youLook = false; ui.hallSec = { ...(ui.hallSec || {}), looks: 1 }; ui.hallGo = 'looks'; }
  if (!ui.clsSeen && !ui.clsPick && !cdClass() && solisHas(CD_CLASS_LV)) { ui.clsPick = true; ui.clsSel = cdState().cls || ''; setTimeout(clsPickerDraw, 0); }
  if (ui.hallGo) setTimeout(hallScroll, 0);
  const spec = pfSpec(), SL = solisLevel(), cls = cdClassInfo(), st = ftState(), w = cdWallet();
  const av = JSON.stringify(youAvData(spec)).replace(/"/g, '&quot;'), user = acct.signedIn ? atU(acct.username) : '';
  const sky = BG_CSS[spec.bg] || `radial-gradient(ellipse at 50% 38%, ${cls ? cls.col + '55' : '#4a5296'}, #1b1f38 55%, #0d0f1f)`;
  const tryP = ui.gearTry && st.gear.find(x => x.id === ui.gearTry);
  const tryBar = tryP ? `<div class="ytry"><span>Previewing <b>${tryP.e} ${esc(tryP.n)}</b></span><button class="btn small primary" data-ft="wear" data-id="${tryP.id}">Wear it</button><button class="btn small" data-ft="try" data-id="${tryP.id}">Cancel</button></div>`
    : ui.pfTry ? `<div class="ytry"><span>Trying on <b>${esc(cos(ui.pfTry)?.name || '')}</b></span>${pfBuyBtn(cos(ui.pfTry))}<button class="btn small" data-pf="untry">Take off</button></div>` : '';
  const todo = hallTodo(), pts = typeof knPoints === 'function' ? knPoints() : 0;
  const worn = FT_GEAR_SLOTS.filter(([k]) => st.wear[k]).length, ch = cdChar();
  const lookOpen = (ui.pfCat || 'shop') === 'look' && hallIsOpen('looks'), faceCam = lookOpen && !ui.lkFar; // 2.116: Look like me zooms in on your face
  const lookCat = PF_CATS.find(x => x[0] === (ui.pfCat || 'shop'))?.[1] || '';
  const secs = [
    hallSec('gear', `${worn} of ${FT_GEAR_SLOTS.length} worn${st.gear.length ? ` · ${st.gear.length} in your bag` : ''}`, hallGear),
    hallSec('stats', `Overall ${ch.ovr} · Mind ${ch.mind} · Body ${ch.body}`, hallStats),
    hallSec('tal', pts ? `<span class="hhot">${pts} point${pts === 1 ? '' : 's'} to spend</span>` : `${typeof knSpent === 'function' ? knSpent() : 0} points spent · one more every level`, () => typeof knTalHtml === 'function' ? knTalHtml() : '', 'wide'),
    hallSec('skills', `${st.eq.spell.length} spell${st.eq.spell.length === 1 ? '' : 's'} and ${st.eq.move.length} move${st.eq.move.length === 1 ? '' : 's'} equipped`, hallSkills, 'wide'),
    hallSec('looks', `Hair, kit, pets and more · showing ${esc(lookCat.replace(/^\S+ /, ''))}`, () => hallLooks(spec), 'wide'),
    hallSec('book', (() => { const [n, t] = typeof ccBookCount === 'function' ? ccBookCount() : [0, 0]; return `${n} of ${t} cards collected`; })(), () => typeof ccBook === 'function' ? ccBook() : '', 'wide'),
    hallSec('class', cls ? `${cls.e} ${cls.n} · ${esc(cls.title)}` : solisHas(CD_CLASS_LV) ? '<span class="hhot">Ready to choose</span>' : `Unlocks at level ${CD_CLASS_LV}`, youClassCard, 'wide'),
    hallSec('rec', 'Your bests and SAC averages', youRecords, 'wide'),
    hallSec('grades', 'This term\'s season with your friends', () => typeof seasonCard === 'function' ? seasonCard() : '', 'wide'),
    hallSec('acct', esc(D.settings.name || 'Name, jersey, badges and sign-in'), hallAccount, 'wide'),
  ];
  return `<div class="hall" id="hall" style="--ysky:${sky}">
    <header class="hall-top">
      <div class="hall-me"><b class="hall-lv" title="Your level">${SL.n}</b><div><div class="hall-nm">${esc(D.settings.name || 'You')}${typeof badgeTags === 'function' ? badgeTags(myBadges) : ''}${user ? `<small>${user}</small>` : ''}${cls ? `<em style="color:${cls.col}">${cls.e} ${cls.n}</em>` : ''}</div>
        <div class="hall-xp"><i style="width:${SL.max ? 100 : Math.max(2, Math.round(SL.into / SL.need * 100))}%"></i></div><small>${SL.max ? 'Top level' : `${(SL.need - SL.into).toLocaleString()} XP to level ${SL.n + 1}`} · 🔥 ${studyStreak()}-day streak</small></div></div>
      <div class="hall-todo">${todo.map(([id, t]) => `<button type="button" class="hall-chip" data-pf="jump" data-v="${id}">${t}</button>`).join('')}</div>
      <span class="hsp"></span>
      <span class="ychip big cd-l" title="Lumen, from study">${LUMEN} <b>${w.lumen.toLocaleString()}</b></span><span class="ychip big cd-e" title="Ember, from training">${EMBER} <b>${w.ember.toLocaleString()}</b></span>
      <button type="button" class="ychip big" data-act="goto" data-v="settings" title="Settings">⚙</button><button type="button" class="ychip big hall-x" data-shell="home" title="Back to your island (Esc)" aria-label="Close">✕</button>
    </header>
    <div class="hall-body">
      <div class="hall-l">
        <div class="ystage pfstage">
          <div class="av3host" id="av3host" data-av="${av}" data-zoom="${faceCam ? 'face' : ''}"></div>${lookOpen ? `<button type="button" class="ychip lkzoom" data-pf="zoom">${faceCam ? '🧍 Whole body' : '🙂 Close-up'}</button>` : ''}
          <div class="pf2d on">${avatarFull(spec, { size: 300, cls: 'idle' })}${petHtml(spec.pet, 60)}</div>
        </div>
        <div class="hall-lb">${tryBar}<div class="hall-lbtn"><button type="button" class="btn" data-pf="jump" data-v="looks">🪞 Change my look</button><button type="button" class="btn" data-pf="jump" data-v="gear">🛡️ Change gear</button></div><span class="pfhint">Drag to turn · double-click to spin</span></div>
      </div>
      <div class="hall-r" data-ks="hall-r">
        <nav class="hall-nav">${HALL_SECS.map(([id, e, n, sh]) => `<button type="button" data-pf="jump" data-v="${id}">${e} ${sh || n}</button>`).join('')}</nav>
        <div class="hall-secs">${secs.join('')}</div>
      </div>
    </div>
  </div>`;
}

function pfBuyBtn(c) {
  if (!c) return '';
  if (ownsCos(c.id)) return `<button class="btn small primary" data-act="wearCos" data-id="${c.id}">Wear it</button>`;
  if (c.price && !cosInStock(c.id)) return `<span class="tag" title="Looks rotate in the Shop every day. Packs can give any look.">🔄 Not in the Shop today</span>`; // 2.156
  if (c.price) { const w = cdWallet(), p = cosCost(c), can = p.l <= w.lumen && p.e <= w.ember; return `<button class="btn small ${can ? 'primary' : ''}" data-act="buyCos" data-id="${c.id}" ${can ? '' : 'title="Not enough yet"'}>Buy for ${cosPrice(c)}</button>`; }
  const r = cosReq(c); return r ? `<span class="tag">🔒 ${esc(r.label)}</span>` : '';
}
// 2.58 the weekly shop: 6 looks for Lumen or Ember, new ones every Monday
const PF_SHOP_IC = { hair: '💇', hairCol: '🎨', hat: '🎩', eyes: '🕶️', kit: '👕', shoes: '👟', extra: '✨', pet: '🐾' };
function pfShop(av) {
  const w = cdWallet(), days = 7 - ((new Date(today() + 'T12:00').getDay() + 6) % 7);
  return `<div class="pfshophead"><span>This week's deals: 30% off · ${days === 1 ? 'new deals tomorrow' : `new deals in ${days} days`}</span><span class="cd-l">${LUMEN} <b>${w.lumen.toLocaleString()}</b></span><span class="cd-e">${EMBER} <b>${w.ember.toLocaleString()}</b></span></div>
  <div class="ccgrid ccshop">${cosShop().map(c => { // 2.151: the weekly deals are cards
    const own = ownsCos(c.id), on = av[c.cat] === c.id, trying = ui.pfTry === c.id, p = cosCost(c), can = p.l <= w.lumen && p.e <= w.ember;
    const foot = own ? (on ? '<span class="cc-got">✓ Wearing</span>' : `<button class="btn small" data-act="wearCos" data-id="${c.id}">Wear</button>`)
      : `<span class="cc-price ${can ? '' : 'short'}"><s>${(c.price.l || c.price.e).toLocaleString()}</s>${ccPrice(p, can)}</span><button class="btn small ${can ? 'primary' : ''}" data-act="buyCos" data-id="${c.id}" ${can ? '' : 'title="Not enough yet"'}>Buy</button>`;
    return ccLook(c, { own, foot, tag: trying ? 'Trying on' : own ? '' : '-30%', artAttrs: `data-pf="pick" data-id="${c.id}" title="Try it on" role="button" tabindex="0"`, cls: 'pick' + (trying ? ' trying' : '') });
  }).join('')}</div>
  <p class="muted small-text">Click a card's picture to try it on your 3D self first. Bought looks are yours for good. Other looks rotate through the Shop every day, and packs can give any look. Lumen comes from study, Ember from training.</p>`;
}
function pfGrid(cat, av, spec) {
  if (cat === 'shop') return pfShop(av);
  const items = COSMETICS.filter(c => c.cat === cat && !heroGone(c.id));
  if (cat === 'hair') items.sort((a, b) => (LOOK_HAIR3D.indexOf(a.id) + 1 || 99) - (LOOK_HAIR3D.indexOf(b.id) + 1 || 99));
  const base = { ...spec, hat: av.hat, eyes: av.eyes }, w = cdWallet();
  const ownN = items.filter(c => ownsCos(c.id)).length;
  return `<div class="pfgridhead"><span>${ownN} of ${items.length} unlocked</span><span class="cd-l">${LUMEN} <b>${w.lumen.toLocaleString()}</b></span><span class="cd-e">${EMBER} <b>${w.ember.toLocaleString()}</b></span></div>
  <div class="pfgrid">${items.map(c => {
    const own = ownsCos(c.id), on = av[cat] === c.id, trying = ui.pfTry === c.id, r = cosReq(c), R = c.rar && COS_RAR[c.rar];
    const preview = { ...base, [cat]: c.id, ...(cat === 'kit' ? { kitC: c.id === 'kit_gear' ? avatarSpec({ ...av, kit: 'kit_gear' }).kitC : c.c } : {}) };
    const pic = cat === 'hair' && hairIcon(c.id) ? `<div class="wmini">${hairIcon(c.id, 84)}</div>` // 2.120: the knight wearing it, not the 2D cartoon
      : itemIcon(c.id) ? `<div class="wmini">${itemIcon(c.id, 84)}</div>` // 2.150: the same for the real 3D hats, extras and pets
      : cat === 'bg' ? `<div class="wbg" style="background:${BG_CSS[c.id] || 'var(--panel2)'}"></div>` : cat === 'pet' ? `<div class="wbg dance">${c.e || '🚫'}</div>`
      : `<div class="wmini">${avatarFull(preview, { size: 92 })}</div>`;
    const tag = on ? '<span class="tag green">Wearing</span>' : own ? '<span class="tag">Owned</span>' : c.price && !cosInStock(c.id) ? '<span class="tag" title="Not in the Shop today">🔄</span>' : c.price ? `<span class="tag pfprice">${cosPrice(c)}${cosInShop(c.id) || cosDayDeal()?.id === c.id ? ' <small>deal</small>' : ''}</span>` : r ? `<span class="tag ${r.ok ? 'green' : ''}">🔒 ${esc(r.label)}</span>` : '';
    return `<button class="pfitem ${on ? 'on' : ''} ${own ? 'own' : 'locked'} ${trying ? 'trying' : ''}" data-pf="pick" data-id="${c.id}" ${R ? `style="--rc:${R[1]}" data-rar="${c.rar}"` : ''}>${pic}<b>${esc(c.name)}</b>${R && !own ? `<small class="pfrar">${R[0]}</small>` : ''}${tag}</button>`;
  }).join('')}</div>
  <p class="muted small-text">Click anything you own to wear it. Locked looks cost a little Lumen or Ember: click one to try it on first, then buy it from the bar under your avatar.</p>`;
}

// clicking an item wears it when it's yours, otherwise tries it on
function pfAction(el) {
  const a = el.dataset.pf;
  if (a === 'cat') { ui.pfCat = el.dataset.v; ui.pfTry = null; render(); }
  else if (a === 'sec') { const id = el.dataset.v; ui.hallSec = { ...(ui.hallSec || {}), [id]: hallIsOpen(id) ? 0 : 1 }; if (id === 'gear' && !ui.hallSec.gear) { ui.gearSlot = ''; ui.gearTry = null; } render(); }
  else if (a === 'jump') hallGo(el.dataset.v);
  else if (a === 'tab') { ui.youTab = el.dataset.v; render(); }
  else if (a === 'look' || a === 'shop') { if (a === 'shop') ui.pfCat = 'shop'; hallGo('looks'); }
  else if (a === 'zoom') { ui.lkFar = !ui.lkFar; render(); }
  else if (a === 'hidegear') { D.settings.avHideGear = !D.settings.avHideGear; save(); render(); }
  else if (a === 'slot') { ui.gearSlot = ui.gearSlot === el.dataset.v ? '' : el.dataset.v; if (!ui.gearSlot) ui.gearTry = null; render(); }
  else if (a === 'goRec') hallGo('rec');
  else if (a === 'pick') {
    const c = cos(el.dataset.id); if (!c) return;
    if (ownsCos(c.id)) { ui.pfTry = null; wearCos(c.id); }
    else { ui.pfTry = ui.pfTry === c.id ? null : c.id; render(); }
  }
  else if (a === 'untry') { ui.pfTry = null; render(); }
  else if (a === 'login') { ui.setTab = 'account'; view = 'settings'; render(); }
}
document.addEventListener('click', e => { const el = e.target.closest('[data-pf]'); if (!el) return; const f = e.target.closest('[data-ft]'); if (f && el.contains(f) && f !== el) return; e.preventDefault(); pfAction(el); });
