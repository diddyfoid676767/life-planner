'use strict';
/* The Plaza (2.107, roadmap stage 7): the island everyone in Solis shares.
   - Podium: gold, silver and bronze statues of this week's top three players (study + training minutes,
     from everyone who published numbers this week), made from their real characters.
   - Rankings: this week's Everyone boards (study, training, both) and duel ratings. The Tavern keeps
     the friends-only boards.
   - Duels: pick a friend (or anyone on the Plaza) and your character fights theirs on the duel ring,
     played out by the computer from both sides' power (level x gear, as in the Souls fights) and class.
     Stake 15 Lumen + 15 Ember; a win gives it back with 20 + 20 more and a 30% chance of gear. Rating
     starts at 1000 and moves like chess ratings (K 32, so +/-16 between equals). 3 duels a day, one per
     opponent a day. Only your own rating moves (the other player isn't online to lose theirs).
   - Portals: an arch for each friend round the back of the Plaza. Click one to visit their island,
     look only, and come back to the Plaza.
   Numbers live in PZ_C. No Firestore rules change: duel numbers go in the profile's existing pvp stats,
   and friends' islands are the isles/<uid> snapshots islands already share (2.71). */

const PZ_C = { stake: [15, 15], win: [20, 20], gear: .3, day: 3, k: 32, statues: 3, portals: 8, ranks: 25 };
const PZ = { board: null, boardAt: 0, boardBusy: false, isles: {}, islesAt: 0, islesBusy: false, sig: '', raf: 0, anim: [], heroes: [], run: null, tab: 'both' };
// where things stand on the Plaza (the camera starts looking from +x +z)
const PZ_POS = { podium: [-5.2, -5.2], duel: [5.6, -4.2], board: [-6.6, 3.6] };

// ---------- people ----------
const pzSigned = () => typeof acct === 'object' && acct.configured && acct.signedIn && !(typeof ONLINE !== 'undefined' && ONLINE);
function pzPower() { try { return typeof soPower === 'function' ? soPower() : 1; } catch (e) { return 1; } }
// what other players see of you (the profile's pvp stats, published with your other numbers)
function pzPublish() {
  const st = ftState(); let cls = ''; try { cls = cdClass() || ''; } catch (e) { }
  return { r: Math.round(st.r || 1000), w: st.w || 0, l: st.l || 0, c: cls, p: Math.round(pzPower() * 100), lv: isLv() };
}
// a board row (account.js toBoardRow) as a Plaza row
function pzRow(r) {
  const pv = r.raw?.pvp || {};
  return { user: r.user, name: r.name, av: r.av, cls: pv.c || '', p: pv.p ? pv.p / 100 : 0, r: pv.r || 0, w: pv.w || 0, l: pv.l || 0, s: r.study?.mins || 0, t: r.work?.mins || 0, h: r.raw?.hs?.h || '', wk: r.week };
}
function pzMe() {
  const b = typeof myBoardRow === 'function' ? myBoardRow() : { study: {}, work: {} }, st = ftState(); let cls = ''; try { cls = cdClass() || ''; } catch (e) { }
  return { me: true, user: typeof acct === 'object' ? acct.username : '', name: 'You', av: avatarSpec(), cls, p: pzPower(), r: Math.round(st.r || 1000), w: st.w || 0, l: st.l || 0, s: b.study?.mins || 0, t: b.work?.mins || 0, h: typeof hsState === 'function' ? hsState().id || '' : '' };
}
// everyone who published numbers this week (refreshed every 3 minutes while you're on the Plaza)
function pzLoad(force) {
  if (!pzSigned() || PZ.boardBusy || (!force && Date.now() - PZ.boardAt < 180000)) return;
  PZ.boardBusy = true; const wk = mondayOf(today());
  fetch('/api/account/people?board=' + wk, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (Array.isArray(j)) PZ.board = j.map(toBoardRow); })
    .catch(() => { }).finally(() => { PZ.boardBusy = false; PZ.boardAt = Date.now(); if (view === 'islands' && ui.isTab === 'plaza') { PZ.sig = ''; render(); } });
}
const pzFriends = () => (typeof allFriendRows === 'function' ? allFriendRows() : []).filter(f => f.user);
// everyone this week, you included (fresh), friends filled in if the board hasn't loaded
function pzEveryone() {
  const me = pzMe(), wk = mondayOf(today()), seen = new Set([me.user]), out = [me];
  for (const r of [...(PZ.board || []), ...pzFriends().filter(f => f.week === wk)]) { if (!r.user || seen.has(r.user)) continue; seen.add(r.user); out.push(pzRow(r)); }
  return out;
}
const pzScore = (r, k) => k === 'study' ? r.s : k === 'train' ? r.t : k === 'duel' ? (r.w + r.l ? r.r : -1) : r.s + r.t;
function pzTop(k = 'both', n = PZ_C.ranks) { return pzEveryone().filter(r => pzScore(r, k) > 0).sort((a, b) => pzScore(b, k) - pzScore(a, k) || (a.me ? -1 : 1)).slice(0, n); }
// who you can duel: friends first, then anyone on the Plaza with a published character
function pzFoes() {
  const seen = new Set([typeof acct === 'object' ? acct.username : '']), out = [];
  for (const f of pzFriends()) { if (seen.has(f.user)) continue; seen.add(f.user); out.push({ ...pzRow(f), friend: true }); }
  for (const r of PZ.board || []) { if (!r.user || seen.has(r.user)) continue; const x = pzRow(r); if (!x.p) continue; seen.add(r.user); out.push(x); }
  const me = ftState().r || 1000;
  return out.sort((a, b) => (b.friend ? 1 : 0) - (a.friend ? 1 : 0) || Math.abs((a.r || 1000) - me) - Math.abs((b.r || 1000) - me)).slice(0, 24);
}

// ---------- duels ----------
const PZ_KIT = { guardian: 'tank', tactician: 'tank', striker: 'hit', rogue: 'hit', ranger: 'hit', sage: 'mend', bard: 'mend', monk: 'mend' };
const pzDay = () => { const st = ftState(); if (!st.pz || st.pz.d !== today()) st.pz = { d: today(), n: 0, who: [] }; return st.pz; };
const pzLeft = () => Math.max(0, PZ_C.day - pzDay().n);
const pzOdds = (a, b) => 1 / (1 + Math.pow(10, ((b || 1000) - (a || 1000)) / 400));
const pzPowOf = f => f.p || (f.lv ? 1 + .12 * (f.lv - 1) : 1);
// the fight, worked out up front (seeded, so the replay shows exactly what happened)
function pzSim(A0, B0, seed) {
  const rnd = seeded(seed), avg = (pzPowOf(A0) + pzPowOf(B0)) / 2, F = [A0, B0].map(x => ({ hp: 100, p: pzPowOf(x), k: PZ_KIT[x.cls] || '', n: 0 }));
  const ev = []; let side = rnd() < .5 ? 0 : 1, t = .9;
  for (let i = 0; i < 26 && F[0].hp > 0 && F[1].hp > 0; i++) {
    const at = F[side], df = F[1 - side]; at.n++;
    if (at.k === 'mend' && at.n % 3 === 0 && at.hp < 100) { const h = Math.min(100 - at.hp, 4); at.hp += h; ev.push({ t, a: side, heal: h, hp: [F[0].hp, F[1].hp] }); t += .5; } // a small heal, then it still attacks
    const dodge = rnd() < .1, crit = !dodge && rnd() < .13;
    let d = dodge ? 0 : 14 * Math.pow(at.p / avg, .9) * (.75 + rnd() * .5) * (crit ? 1.6 : 1) * (at.k === 'hit' ? 1.08 : 1) * (df.k === 'tank' ? .92 : 1);
    d = Math.min(df.hp, Math.round(d)); df.hp -= d;
    ev.push({ t, a: side, d, crit, dodge, hp: [F[0].hp, F[1].hp] }); t += .85; side = 1 - side;
  }
  const win = F[1].hp <= 0 ? true : F[0].hp <= 0 ? false : F[0].hp !== F[1].hp ? F[0].hp > F[1].hp : rnd() < .5;
  return { ev, win, end: t, hp: [F[0].hp, F[1].hp] };
}
function pzWhyNot(f) {
  if (!pzSigned()) return 'Sign in (in the Steward) to duel';
  if (!pzLeft()) return `That's your ${PZ_C.day} duels for today`;
  if (pzDay().who.includes(f.user)) return 'Already duelled today';
  const w = cdWallet(); if (w.lumen < PZ_C.stake[0] || w.ember < PZ_C.stake[1]) return `Needs ${PZ_C.stake[0]} ${LUMEN} + ${PZ_C.stake[1]} ${EMBER}`;
  return '';
}
function pzDuel(user) {
  const f = pzFoes().find(x => x.user === user); if (!f) return;
  const no = pzWhyNot(f); if (no) { toast('Can\'t duel right now', no); return; }
  const me = pzMe(), st = ftState(), day = pzDay();
  ftTake(...PZ_C.stake); day.n++; day.who.push(f.user);
  const res = pzSim(me, f, `pz|${me.user}|${f.user}|${today()}|${day.n}|${Date.now()}`);
  const r0 = Math.round(st.r || 1000), dr = Math.round(PZ_C.k * ((res.win ? 1 : 0) - pzOdds(r0, f.r || 1000)));
  st.r = Math.max(100, r0 + dr); if (res.win) st.w = (st.w || 0) + 1; else st.l = (st.l || 0) + 1;
  let gear = null;
  if (res.win) { ftAddCurrency(PZ_C.stake[0] + PZ_C.win[0], PZ_C.stake[1] + PZ_C.win[1]); if (Math.random() < PZ_C.gear) gear = ftRollGear(); }
  save(); if (typeof publishMe === 'function') publishMe(true);
  PZ.run = { me, f, res, dr, r: st.r, gear, rt: 0, i: 0, done: false, shown: false };
  if (typeof sfx === 'function') try { sfx('start'); } catch (e) { }
  ui.isPanel = pzCan3D() ? null : 'pzres'; render();
}
const pzCan3D = () => !(typeof shell2D === 'function' && shell2D()) && !!IS3.R && webglOK() && IS3.house === 'plaza';
function pzSkip() { const R = PZ.run; if (!R) return; R.rt = Math.max(R.rt, R.res.end + .2); }
function pzRunEnd() { pzReplayStop(); PZ.run = null; Object.assign(ui, { isPanel: null }); render(); }

// ---------- page ----------
function viewPlaza() {
  pzLoad(); pzIsles();
  const w = cdWallet(), R = PZ.run, wk = mondayOf(today());
  const hud = `<div class="ishud is-tl"><div class="islvl plaza"><b>🏛️</b><div><span>The Plaza</span><small>Everyone in Solis · week of ${fmtDate(wk)}</small></div></div></div>
    <div class="ishud is-tr">${isBar('cd-l', LUMEN, w.lumen, 'Lumen', 1, '')}${isBar('cd-e', EMBER, w.ember, 'Ember', 1, '')}</div>
    ${R && !R.shown ? '' : `<div class="ishud is-bl"><button class="isbtn" data-is="panel" data-v="pzrank">🏆<span>Rankings</span></button><button class="isbtn" data-is="panel" data-v="pzportal">🌀<span>Portals</span></button><button class="isbtn" data-is="panel" data-v="pzhelp">❔<span>How it works</span></button></div>
    <div class="ishud is-br"><button class="isbtn big fight" data-is="panel" data-v="pzduel" title="Duel a friend's character: ${PZ_C.stake[0]} ${LUMEN} + ${PZ_C.stake[1]} ${EMBER} to enter">⚔️<span>Duels · ${pzLeft()} left today</span></button></div>`}`;
  let extra = pzBubbles();
  if (R && !R.shown) extra += pzRunHud(R);
  const pn = ui.isPanel;
  if (pn === 'pzrank') extra += isPanel('🏆 Rankings · this week', pzRankHtml());
  else if (pn === 'pzduel') extra += isPanel('⚔️ Duels', pzDuelHtml());
  else if (pn === 'pzportal') extra += isPanel('🌀 Portals to friends\' islands', pzPortalHtml());
  else if (pn === 'pzhelp') extra += isPanel('❔ The Plaza', pzHelpHtml());
  else if (pn === 'pzres' && R) extra += isPanel(R.res.win ? '🏆 You won the duel' : '⚔️ You lost the duel', pzResHtml(R));
  return isFrame('plaza', hud, extra);
}
const pzMedal = i => ['🥇', '🥈', '🥉'][i] || `${i + 1}.`;
function pzRankHtml() {
  const tabs = [['both', 'Study + training'], ['study', '📚 Study'], ['train', '🏃 Training'], ['duel', '⚔️ Duels']], k = PZ.tab;
  const val = r => k === 'duel' ? `${r.r} <small class="muted">${r.w}W ${r.l}L</small>` : fmtMins(pzScore(r, k)) || '0m';
  const all = pzEveryone().filter(r => pzScore(r, k) > 0).sort((a, b) => pzScore(b, k) - pzScore(a, k)), top = all.slice(0, PZ_C.ranks), mi = all.findIndex(r => r.me);
  const row = (r, i) => `<li class="${r.me ? 'me' : ''}"><span class="hsm">${pzMedal(i)}</span><span class="pzav">${safeBadge(r.av, 26)}</span><span>${r.me ? 'You' : esc(r.name)}${r.h && typeof hsHouse === 'function' && hsHouse(r.h) ? ` <small class="muted">${hsHouse(r.h).e}</small>` : ''}</span><b>${val(r)}</b></li>`;
  return `<div class="pztabs">${tabs.map(([id, n]) => `<button class="${id === k ? 'on' : ''}" data-pz="tab" data-v="${id}">${n}</button>`).join('')}</div>
    ${!pzSigned() ? '<p class="muted small-text">Sign in (in the Steward) to see everyone in Solis. For now this shows you and your friends.</p>' : PZ.board ? '' : '<p class="muted small-text">Loading everyone\'s numbers…</p>'}
    ${top.length ? `<ol class="hslist pzlist">${top.map(row).join('')}${mi >= PZ_C.ranks ? `<li class="gap">…</li>${row(all[mi], mi)}` : ''}</ol>` : `<p class="muted">${k === 'duel' ? 'Nobody has duelled yet. Be the first.' : 'Nobody has logged anything yet this week.'}</p>`}
    <p class="muted small-text">${k === 'duel' ? 'Everyone starts at 1000. Beating a higher-rated player moves you further.' : 'Everyone in Solis who has logged something this week. The top three stand on the podium as statues until Monday.'} Friends-only boards are in the <a href="#" data-act="goto" data-v="board">Tavern</a>.</p>`;
}
function pzDuelHtml() {
  const st = ftState(), foes = pzFoes(), me = Math.round(st.r || 1000), myP = pzPower();
  const chance = f => { const q = pzPowOf(f) / myP; return q > 1.35 ? ['Long shot', 'bad'] : q > 1.1 ? ['Tough', 'warn'] : q < .75 ? ['Favoured', 'good'] : ['Even', '']; };
  const cl = c => CD_CLASSES.find(x => x.id === c);
  const rows = foes.map(f => { const no = pzWhyNot(f), [ch, cc] = chance(f), c = cl(f.cls);
    return `<div class="pzfoe"><span class="pzav">${safeBadge(f.av, 34)}</span><div><b>${esc(f.name)}</b>${f.friend ? ' <small class="tag">Friend</small>' : ''}<small>${c ? `${c.e} ${c.n}` : 'No class'} · power ${pzPowOf(f).toFixed(2)} · rating ${f.r || 1000}</small></div><span class="pzch ${cc}">${ch}</span><button class="btn small ${no ? '' : 'primary'}" data-pz="duel" data-v="${esc(f.user)}" ${no ? `disabled title="${esc(no)}"` : ''}>⚔️ Duel</button></div>`; }).join('');
  return `<div class="pzme"><div><b>${me}</b><small>Your rating</small></div><div><b>${st.w || 0}–${st.l || 0}</b><small>Won–lost</small></div><div><b>${myP.toFixed(2)}</b><small>Power (level × gear)</small></div><div><b>${pzLeft()}</b><small>Duels left today</small></div></div>
    ${!pzSigned() ? '<p class="muted">Sign in (in the Steward) and add friends to duel them.</p>' : rows ? `<div class="pzfoes">${rows}</div>` : '<p class="muted">No one to duel yet. Add friends on the Friends &amp; chats page, or come back when more people are about this week.</p>'}
    <p class="muted small-text">Your character fights theirs on the duel ring, played by the computer: power is level × gear, as in the Souls fights, and classes help a little (Guardians and Tacticians take less damage, Strikers, Rogues and Rangers hit harder, Sages, Bards and Monks heal). Entry is ${PZ_C.stake[0]} ${LUMEN} + ${PZ_C.stake[1]} ${EMBER}. Win and you get it back with ${PZ_C.win[0]} ${LUMEN} + ${PZ_C.win[1]} ${EMBER} more and a ${Math.round(PZ_C.gear * 100)}% chance of gear. ${PZ_C.day} duels a day, one per person.</p>`;
}
function pzPortalHtml() {
  const fr = pzFriends().slice(0, 30);
  if (!pzSigned()) return '<p class="muted">Sign in (in the Steward) and add friends: each friend gets a portal here to their island.</p>';
  if (!fr.length) return '<p class="muted">Add friends on the Friends &amp; chats page: each friend gets a portal here to their island.</p><div class="row"><button class="btn primary" data-act="goto" data-v="friends">Find friends</button></div>';
  return `<div class="hxvlist">${fr.map(f => { const row = PZ.isles[f.user];
    return `<button class="hxvrow" data-pz="visit" data-v="${esc(f.user)}" ${row ? '' : 'disabled'}><span>🌀</span><b>${esc(f.name)}</b><small>${row ? (row.ut ? 'island updated ' + fmtDate(row.ut.slice(0, 10)) : 'visit') : PZ.islesAt ? 'hasn\'t shared an island' : 'looking…'}</small></button>`; }).join('')}</div>
    <p class="muted small-text">Visiting is look only: nothing on a friend's island can be changed or attacked. Islands are shared by players in a house, once they've opened their island in Solis 2.71 or later.</p>`;
}
function pzHelpHtml() {
  return `<p>The Plaza is the island everyone in Solis shares.</p>
    <p class="small-text"><b>🏆 Podium:</b> the three players with the most study and training this week stand on it as statues, gold, silver and bronze, until Monday.</p>
    <p class="small-text"><b>📜 Rankings:</b> this week's boards for everyone in Solis (study, training, both) and duel ratings.</p>
    <p class="small-text"><b>⚔️ Duels:</b> your character against a friend's, played out on the duel ring. Entry ${PZ_C.stake[0]} ${LUMEN} + ${PZ_C.stake[1]} ${EMBER}, a win pays ${PZ_C.win[0]} ${LUMEN} + ${PZ_C.win[1]} ${EMBER} on top and sometimes gear, and moves your rating.</p>
    <p class="small-text"><b>🌀 Portals:</b> an arch for each friend. Step through to look round their island, then come back.</p>
    <p class="muted small-text">Click anything on the Plaza to open it. Fly to the Plaza from the Map, by clicking it in the distance, or along the dock on your island.</p>`;
}
function pzResHtml(R) {
  const f = R.f;
  return `<div class="pzres ${R.res.win ? 'win' : 'lose'}"><div class="pzvs"><div>${safeBadge(R.me.av, 46)}<b>You</b><small>${R.res.hp[0]} HP left</small></div><span>VS</span><div>${safeBadge(f.av, 46)}<b>${esc(f.name)}</b><small>${R.res.hp[1]} HP left</small></div></div>
    <p>${R.res.win ? `You beat ${esc(f.name)}'s character. +${PZ_C.stake[0] + PZ_C.win[0]} ${LUMEN} and +${PZ_C.stake[1] + PZ_C.win[1]} ${EMBER} (your entry back and ${PZ_C.win[0]} + ${PZ_C.win[1]} on top).` : `${esc(f.name)}'s character won this time. Your entry (${PZ_C.stake[0]} ${LUMEN} + ${PZ_C.stake[1]} ${EMBER}) is gone.`}</p>
    <p>Rating <b>${R.r}</b> (${R.dr >= 0 ? '+' : ''}${R.dr}).${R.gear ? ` Gear drop: ${ftGearChip(R.gear)}` : ''}</p>
    <div class="row" style="gap:8px"><button class="btn primary" data-pz="again">⚔️ Duel again</button><button class="btn ghost" data-pz="done">Done</button></div></div>`;
}
function pzRunHud(R) {
  const f = R.f, ev = R.res.ev[R.i - 1], hp = ev ? ev.hp : [100, 100];
  return `<div class="ishud is-tc pzhp"><div class="pzhpc"><b>You</b><i><u id="pzhp0" style="width:${hp[0]}%"></u></i></div><span>⚔️</span><div class="pzhpc r"><b>${esc(f.name)}</b><i><u id="pzhp1" style="width:${hp[1]}%"></u></i></div></div>
    <div class="ishud is-bc"><button class="btn small ghost" data-pz="skip">Skip ⏭</button></div><div id="pznums" class="isbubs"></div>`;
}
// name tags over the statues, the duel ring, the board and the portals
function pzBubbles() {
  const top = pzTop('both', PZ_C.statues);
  let h = top.map((r, i) => `<button class="isbub pzst s${i}" data-b="st${i}" data-is="panel" data-v="pzrank">${pzMedal(i)} ${r.me ? 'You' : esc(r.name)} · ${fmtMins(r.s + r.t)}</button>`).join('');
  if (!PZ.run) h += `<button class="isbub" data-b="duel" data-is="panel" data-v="pzduel">⚔️ Duel ring</button><button class="isbub" data-b="board" data-is="panel" data-v="pzrank">📜 Rankings</button>`;
  for (const f of pzPortals()) h += `<button class="isbub pzpt ${PZ.isles[f.user] ? '' : 'off'}" data-b="p:${esc(f.user)}" ${f.user ? `data-pz="visit" data-v="${esc(f.user)}"` : 'data-is="panel" data-v="pzportal"'}>🌀 ${esc(f.name)}</button>`;
  return `<div class="isbubs">${h}</div>`;
}
const pzPortals = () => { const fr = pzFriends().slice(0, PZ_C.portals); return fr.length ? fr : [{ user: '', name: 'Add friends to open portals' }]; };

// ---------- friends' islands ----------
function pzIsles(force) {
  const names = pzFriends().map(f => f.user).slice(0, 30);
  if (!pzSigned() || !names.length || PZ.islesBusy || (!force && Date.now() - PZ.islesAt < 120000)) return;
  PZ.islesBusy = true;
  fetch('/api/account/isle?u=' + encodeURIComponent(names.join(',')), { cache: 'no-store' }).then(r => r.ok ? r.json() : null)
    .then(j => { if (Array.isArray(j)) { const m = {}; for (const row of j) if (row.u) m[row.u] = row; PZ.isles = m; } })
    .catch(() => { }).finally(() => { PZ.islesBusy = false; PZ.islesAt = Date.now(); if (view === 'islands' && ui.isTab === 'plaza') render(); });
}
function pzVisit(user) {
  const row = PZ.isles[user], f = pzFriends().find(x => x.user === user), st = row && typeof hxVisitState === 'function' ? hxVisitState(row) : null;
  if (!st) { toast('That island isn\'t shared yet', `${f ? esc(f.name) : 'Your friend'} shares their island once they're in a house and open it in Solis 2.71 or later.`); return; }
  if (typeof sfx === 'function') try { sfx('whoosh'); } catch (e) { }
  shellTravel('personal', () => { Object.assign(ui, { hxVisit: { uid: row.uid, n: f?.name || row.n, st, from: 'plaza' }, isPanel: null, hxSel: null, hxP: null }); HX3.sig = ''; render(); });
}

document.addEventListener('click', e => {
  const el = e.target.closest?.('[data-pz]'); if (!el || el.disabled) return;
  e.preventDefault();
  const a = el.dataset.pz, v = el.dataset.v;
  if (a === 'tab') { PZ.tab = v; render(); }
  else if (a === 'duel') pzDuel(v);
  else if (a === 'skip') pzSkip();
  else if (a === 'done') pzRunEnd();
  else if (a === 'again') { pzRunEnd(); ui.isPanel = 'pzduel'; render(); }
  else if (a === 'visit') pzVisit(v);
  else if (a === 'back') { ui.hxVisit = null; HX3.sig = ''; shellTravel('plaza'); }
});
document.addEventListener('keydown', e => {
  if (view !== 'islands' || ui.isTab !== 'plaza' || e.key !== 'Escape') return;
  if (PZ.run && !PZ.run.shown) { pzSkip(); e.stopImmediatePropagation(); }
  else if (PZ.run) { pzRunEnd(); e.stopImmediatePropagation(); }
}, true);

// ---------- 3D ----------
const pzSig = () => [mondayOf(today()), !!HX3.kit, !!HERO.gltf, typeof hxGfx === 'function' ? hxGfx() : '', pzTop('both', PZ_C.statues).map(r => r.user + r.name + JSON.stringify(r.av || '') + r.cls).join(','), pzPortals().map(f => f.user + (PZ.isles[f.user] ? 1 : 0)).join(',')].join('|');
function mountPlaza3D() {
  if (HX3.ghost) { IS3.scene.remove(HX3.ghost); HX3.ghost = null; HX3.ghostModel = null; }
  if (IS3.house === 'hex' || IS3.house === 'hexh') { IS3.sig = ''; IS3.sun.position.set(16, 30, 10); IS3.distK = 1; if (typeof hxSkyReset === 'function') hxSkyReset(); }
  if (IS3.house !== 'plaza') { IS3.house = 'plaza'; Object.assign(IS3, is3home('plaza'), { tgt: [0, 0] }); PZ.sig = ''; }
  IS3.layout = null; IS3.grid = null;
  if (typeof hxKit === 'function' && !HX3.kit) try { if (!HX3.loading) hxKit(); if (HX3.loading && !PZ.kitWait) { PZ.kitWait = 1; HX3.loading.then(() => { PZ.kitWait = 0; if (IS3.house === 'plaza') { PZ.sig = ''; mountPlaza3D(); } }).catch(() => { }); } } catch (e) { }
  if (typeof heroLoad === 'function' && !HERO.gltf && !HERO.fail && !PZ.heroWait) { PZ.heroWait = 1; Promise.resolve(heroLoad()).then(() => { PZ.heroWait = 0; if (IS3.house === 'plaza' && view === 'islands') { PZ.sig = ''; mountPlaza3D(); } }).catch(() => { PZ.heroWait = 0; }); }
  const sig = pzSig(); if (sig !== PZ.sig) { PZ.sig = sig; pzBuild(); }
  is3ghost(null); if (typeof faMount === 'function') faMount();
  if (PZ.run && !PZ.run.shown && !PZ.rp) pzReplayStart();
  pzLoop(); is3draw();
}
function pzMat(col, metal) { return new THREE.MeshStandardMaterial({ color: col, metalness: metal ? .55 : 0, roughness: metal ? .32 : .85, emissive: metal ? col : '#000', emissiveIntensity: metal ? .14 : 0, flatShading: !metal }); }
function pzBuild() {
  is3clear(); pzReplayStop();
  for (const H of PZ.heroes) try { H.dispose(); } catch (e) { } PZ.heroes = []; PZ.anim = []; PZ.pick = [];
  const W = IS3.world, S = 26, top = IS3.top = .3, rnd = seeded('solis-plaza'), kit = typeof HX3 === 'object' && HX3.kit, low = typeof hxLow === 'function' && hxLow();
  Object.assign(IS3.sun.shadow.camera, { left: -S * .7, right: S * .7, top: S * .7, bottom: -S * .7 }); IS3.sun.shadow.camera.updateProjectionMatrix();
  is3base(W, S, top, rnd, 1.5, { turf: '#6fbf54', lip: '#5aa64a', dirt: '#9b8466', dirt2: '#80694f', rock: '#7d7488', rock2: '#6a6276', rock3: '#8d849a', crys: ['#ffd43b', '#4ee6ff'], root: '#4a6b2f' });
  const US = US_LOOP.list; PZ.us = US;
  const pick = (g, d) => { g.userData.pz = d; PZ.pick.push(g); return g; };
  // the paving: a big round square of pale stone, with rings and spokes of a warmer stone
  const pave = is3mesh(new THREE.CylinderGeometry(11.2, 11.4, .14, 48), '#e7dfcf', 0, top + .07, 0, W); pave.receiveShadow = true;
  for (const [r, c] of [[10.6, '#cdbf9f'], [7.4, '#d9ccb0'], [3.9, '#cdbf9f']]) { const m = is3mesh(new THREE.TorusGeometry(r, .12, 3, 64), c, 0, top + .145, 0, W); m.rotation.x = Math.PI / 2; m.scale.z = .25; m.castShadow = false; }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, m = is3mesh(new THREE.BoxGeometry(6.7, .03, .16), '#d3c5a6', Math.cos(a) * 7.25, top + .15, Math.sin(a) * 7.25, W); m.rotation.y = -a; m.castShadow = false; }
  // the fountain in the middle, with the Solis orb floating over it
  { const g = pick(new THREE.Group(), { k: 'help' }); g.position.set(0, top + .14, 0); W.add(g);
    is3mesh(new THREE.CylinderGeometry(2.4, 2.55, .55, 24), '#c9bfae', 0, .27, 0, g); is3mesh(new THREE.CylinderGeometry(2.15, 2.15, .1, 24), '#4aa3df', 0, .5, 0, g).castShadow = false;
    is3mesh(new THREE.CylinderGeometry(.35, .5, 1.3, 10), '#d8cfbf', 0, .9, 0, g); is3mesh(new THREE.CylinderGeometry(1.05, .75, .3, 16), '#c9bfae', 0, 1.55, 0, g);
    const w2 = is3mesh(new THREE.CylinderGeometry(.92, .92, .06, 16), '#74c0fc', 0, 1.69, 0, g); w2.castShadow = false;
    const orb = is3mesh(new THREE.IcosahedronGeometry(.42, 1), '#ffb347', 0, 2.55, 0, g, true);
    const ring = is3mesh(new THREE.TorusGeometry(.7, .035, 4, 24), '#ffe8a3', 0, 2.55, 0, g, true);
    const spray = new THREE.Group(); g.add(spray);
    const wm = new THREE.MeshStandardMaterial({ color: '#d0ebff', transparent: true, opacity: .6, roughness: .2, depthWrite: false });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 4), wm); d.userData.a = a; spray.add(d); }
    PZ.anim.push(t => { orb.position.y = 2.55 + Math.sin(t * 1.4) * .12; orb.rotation.y = t * .6; ring.rotation.set(1.2 + Math.sin(t) * .2, t * .8, 0); ring.position.y = orb.position.y;
      spray.children.forEach((d, i) => { const q = ((t * .7 + i / 8) % 1), a = d.userData.a; d.position.set(Math.cos(a) * (.9 + q * 1.1), 1.72 + Math.sin(q * Math.PI) * .7 - q * .5, Math.sin(a) * (.9 + q * 1.1)); }); }); }
  pzPodium(W, top, pick);
  pzDuelRing(W, top, pick);
  pzBoard(W, top, pick);
  pzPortalRing(W, top, pick, rnd);
  // lamps round the paving and benches by the fountain
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8, g = new THREE.Group(); g.position.set(Math.cos(a) * 9.6, top + .14, Math.sin(a) * 9.6);
    is3mesh(new THREE.CylinderGeometry(.07, .1, 2, 6), '#4a4458', 0, 1, 0, g); is3mesh(new THREE.BoxGeometry(.3, .08, .3), '#4a4458', 0, 2, 0, g); is3mesh(new THREE.OctahedronGeometry(.18, 0), '#ffd86b', 0, 2.2, 0, g, true); W.add(g); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, g = new THREE.Group(); g.position.set(Math.cos(a) * 3.3, top + .14, Math.sin(a) * 3.3); g.rotation.y = -a + Math.PI / 2;
    is3mesh(new THREE.BoxGeometry(1.3, .08, .4), '#a8763f', 0, .42, 0, g); for (const s of [-.5, .5]) is3mesh(new THREE.BoxGeometry(.1, .4, .36), '#5c3d24', s, .2, 0, g); is3mesh(new THREE.BoxGeometry(1.3, .3, .06), '#a8763f', 0, .66, -.2, g); W.add(g); }
  // the grass corners: trees and flowers, and market tents and flags if the building kit has loaded
  for (let i = 0; i < 40; i++) { const sd = Math.floor(rnd() * 4), t = (rnd() - .5) * (S - 1.5), d = S / 2 - .5 - rnd() * 1.6, [x, z] = sd === 0 ? [t, d] : sd === 1 ? [t, -d] : sd === 2 ? [d, t] : [-d, t]; if (Math.hypot(x, z) < 12) continue;
    const g = new THREE.Group(); g.position.set(x, top, z);
    if (kit && rnd() < .6) { const m = hxModel(['tree_single_A', 'tree_single_B', 'trees_A_medium', 'trees_B_small'][Math.floor(rnd() * 4)], 'blue'); m.scale.setScalar(.9 + rnd() * .4); m.rotation.y = rnd() * 6; g.add(m); }
    else if (rnd() < .6) is3tree(g, rnd, 0, 0, .9 + rnd() * .5);
    else { is3mesh(new THREE.CylinderGeometry(.03, .03, .35, 3), '#2b8a3e', 0, .17, 0, g); is3mesh(new THREE.OctahedronGeometry(.12, 0), ['#ffd43b', '#f783ac', '#ffffff', '#74c0fc'][Math.floor(rnd() * 4)], 0, .4, 0, g); }
    W.add(g); }
  if (kit) {
    for (const [x, z, r] of [[-9.6, 8.4, .9], [-6.6, 9.9, .4], [9.4, 7.8, -.8]]) { const m = hxModel('building_market', 'yellow'); m.position.set(x, top + .14, z); m.rotation.y = r; m.scale.setScalar(.9); W.add(m); }
    HX_KCOL.forEach((c, i) => { const a = i / 4 * Math.PI * 2 + Math.PI / 4, m = hxModel('flag_' + c, c); m.position.set(Math.cos(a) * 4.6, top + .14, Math.sin(a) * 4.6); m.scale.setScalar(1.3); W.add(m); });
  }
  if (low) PZ.anim = [];
}
// the podium: three stepped plinths with this week's top three as statues
function pzPodium(W, top, pick) {
  const [px, pz] = PZ_POS.podium, g = pick(new THREE.Group(), { k: 'rank' }); g.position.set(px, top + .14, pz); g.rotation.y = Math.PI / 4; W.add(g);
  g.updateMatrixWorld(true);
  const tops = pzTop('both', PZ_C.statues), M = [['#ffd43b', 1.35, 0], ['#ced4da', .95, -1.75], ['#e8a063', .65, 1.75]];
  is3mesh(new THREE.BoxGeometry(6.2, .18, 2.6), '#cdbf9f', 0, .09, 0, g);
  M.forEach(([col, h, x], i) => {
    is3mesh(new THREE.BoxGeometry(1.6, h, 1.6), '#efe8da', x, .18 + h / 2, 0, g); is3mesh(new THREE.BoxGeometry(1.66, .1, 1.66), col, x, .18 + h, 0, g, true);
    is3mesh(new THREE.BoxGeometry(.5, .5, .02), col, x, .18 + h / 2, .81, g, true); // the place plate on the front
    const r = tops[i], y = .28 + h, sp = new THREE.Group(); sp.position.set(x, y, 0); g.add(sp);
    const H = r ? pzStatue(r, col) : null;
    if (H) { sp.add(H.root); PZ.heroes.push(H); }
    else { // an empty plinth: a stone obelisk waiting for someone
      is3mesh(new THREE.CylinderGeometry(.05, .35, 1.2, 4), '#bfb6a6', 0, .6, 0, sp).rotation.y = Math.PI / 4;
    }
    sp.updateMatrixWorld(true); const v = new THREE.Vector3(0, H ? 2.1 : 1.5, 0); sp.localToWorld(v); if (r) IS3.marks['st' + i] = [v.x, v.y, v.z];
  });
}
// a player's character as a statue in gold, silver or bronze
function pzStatue(r, col) {
  if (typeof heroReady !== 'function' || !heroReady()) return null;
  let H = null; try { H = heroMake({ spec: r.av && typeof r.av === 'object' ? r.av : {}, gear: {}, outfit: heroOutfitOf(r.cls), props: true, scale: .82, house: r.h || '' }); } catch (e) { console.error(e); }
  if (!H) return null;
  const mat = pzMat(col, true);
  H.root.traverse(o => { if (o.isMesh && !(typeof HERO_INK !== 'undefined' && o.material === HERO_INK)) { o.material = mat; o.castShadow = true; } });
  H.mats.push(mat);
  try { H.play('Cheer', { loop: false, fade: 0 }); H.mixer.update(.55); } catch (e) { }
  H.update = () => { }; // statues stay still
  return H;
}
function pzDuelRing(W, top, pick) {
  const [x, z] = PZ_POS.duel, g = pick(new THREE.Group(), { k: 'duel' }); g.position.set(x, top + .14, z); W.add(g);
  is3mesh(new THREE.CylinderGeometry(2.9, 3.05, .32, 24), '#b9ae9c', 0, .16, 0, g); is3mesh(new THREE.CylinderGeometry(2.6, 2.6, .34, 24), '#c99a62', 0, .17, 0, g);
  const rune = is3mesh(new THREE.TorusGeometry(2.25, .05, 4, 40), '#ff922b', 0, .35, 0, g, true); rune.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; is3mesh(new THREE.CylinderGeometry(.08, .1, 1, 6), '#5c3d24', Math.cos(a) * 2.75, .7, Math.sin(a) * 2.75, g);
    const n = (i + 1) / 8 * Math.PI * 2, b = (a + n) / 2, L = 2.75 * 2 * Math.sin(Math.PI / 8), rope = is3mesh(new THREE.CylinderGeometry(.025, .025, L, 4), '#e8d3a8', Math.cos(b) * 2.75 * Math.cos(Math.PI / 8), .95, Math.sin(b) * 2.75 * Math.cos(Math.PI / 8), g); rope.rotation.set(0, -b - Math.PI / 2, Math.PI / 2); rope.castShadow = false; }
  for (const [s, c] of [[-1, '#e03131'], [1, '#1c7ed6']]) { const p = new THREE.Group(); p.position.set(s * 3.4, 0, -1.4); is3mesh(new THREE.CylinderGeometry(.05, .05, 2.4, 5), '#5c3d24', 0, 1.2, 0, p); const f = is3mesh(new THREE.BoxGeometry(.04, .9, .6), c, 0, 1.9, .3, p); f.castShadow = false; g.add(p); }
  const sw = new THREE.Group(); sw.position.set(0, 2.6, -2.2); for (const s of [-1, 1]) { const b = is3mesh(new THREE.BoxGeometry(.08, 1.1, .02), '#dee2e6', 0, 0, 0, sw, true); b.rotation.z = s * .7; }
  PZ.anim.push(t => { sw.position.y = 2.6 + Math.sin(t * 1.8) * .08; rune.material.emissiveIntensity = .6 + Math.sin(t * 2) * .25; }); g.add(sw);
  IS3.marks.duel = [x, top + 3.4, z];
  PZ.ring = { x, z, y: top + .48 };
}
// the rankings board: the week's top five painted on it
function pzBoard(W, top, pick) {
  const [x, z] = PZ_POS.board, g = pick(new THREE.Group(), { k: 'rank' }); g.position.set(x, top + .14, z); g.rotation.y = Math.atan2(-x, -z) + Math.PI; W.add(g);
  for (const s of [-1.3, 1.3]) is3mesh(new THREE.CylinderGeometry(.1, .12, 2.8, 6), '#5c3d24', s, 1.4, 0, g);
  is3mesh(new THREE.BoxGeometry(2.9, .25, .3), '#7a5136', 0, 2.85, 0, g);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 360; const c = cv.getContext('2d');
  c.fillStyle = '#f4e4c1'; c.fillRect(0, 0, 512, 360); c.strokeStyle = '#7a5136'; c.lineWidth = 14; c.strokeRect(0, 0, 512, 360);
  c.fillStyle = '#5c3d24'; c.font = 'bold 40px Georgia, serif'; c.textAlign = 'center'; c.fillText('This week', 256, 58);
  c.font = '22px Georgia, serif'; c.fillText('study + training', 256, 88);
  const rows = pzTop('both', 5); c.textAlign = 'left'; c.font = 'bold 30px Georgia, serif';
  rows.forEach((r, i) => { c.fillStyle = ['#b08900', '#868e96', '#a0522d', '#5c3d24', '#5c3d24'][i]; c.fillText(`${i + 1}. ${(r.me ? 'You' : r.name).slice(0, 16)}`, 40, 140 + i * 46); c.textAlign = 'right'; c.fillText(fmtMins(r.s + r.t) || '0m', 472, 140 + i * 46); c.textAlign = 'left'; });
  if (!rows.length) { c.textAlign = 'center'; c.font = 'italic 26px Georgia, serif'; c.fillText('Nobody yet: be the first!', 256, 200); }
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
  is3mesh(new THREE.BoxGeometry(2.4, 1.7, .1), '#7a5136', 0, 1.85, .06, g); // one material per mesh: is3clear disposes material.map
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.6), new THREE.MeshStandardMaterial({ map: tex, roughness: .9 })); face.position.set(0, 1.85, .115); g.add(face);
  IS3.marks.board = [x, top + 3.4, z];
}
// an arch for each friend round the back of the Plaza
function pzPortalRing(W, top, pick, rnd) {
  const list = pzPortals(), n = list.length, cols = ['#9775fa', '#4dabf7', '#38d9a9', '#ffa94d', '#f783ac', '#ffd43b', '#69db7c', '#e599f7'];
  list.forEach((f, i) => {
    const a = -Math.PI * .5 - Math.PI * .5 + (n > 1 ? (i / (n - 1) - .5) * Math.PI * .85 : 0) + Math.PI * .25, r = 10.3, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const col = f.user ? cols[i % cols.length] : '#868e96', shared = !!PZ.isles[f.user];
    const g = pick(new THREE.Group(), { k: 'portal', user: f.user }); g.position.set(x, top + .14, z); g.rotation.y = -a + Math.PI / 2; W.add(g);
    is3mesh(new THREE.BoxGeometry(2, .16, .7), '#bfb6a6', 0, .08, 0, g);
    for (const s of [-.75, .75]) is3mesh(new THREE.BoxGeometry(.28, 1.9, .34), '#d8cfbf', s, 1.1, 0, g);
    const arch = is3mesh(new THREE.TorusGeometry(.75, .16, 6, 18, Math.PI), '#d8cfbf', 0, 2.05, 0, g); arch.castShadow = true;
    is3mesh(new THREE.OctahedronGeometry(.13, 0), col, 0, 2.95, 0, g, true);
    const sm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: f.user && shared ? .78 : .25, side: THREE.DoubleSide, depthWrite: false });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(.6, 24), sm); disc.position.set(0, 1.55, 0); disc.scale.y = 1.45; g.add(disc);
    const sw = new THREE.Mesh(new THREE.RingGeometry(.15, .5, 24, 1, 0, Math.PI * 1.3), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: f.user && shared ? .45 : .12, side: THREE.DoubleSide, depthWrite: false })); sw.position.set(0, 1.55, .01); sw.scale.y = 1.45; g.add(sw);
    PZ.anim.push(t => { sw.rotation.z = -t * 1.6 - i; });
    IS3.marks['p:' + f.user] = [x, top + 3.35, z];
  });
}
function pzTap(e) {
  if (PZ.run && !PZ.run.shown) return;
  const r = IS3.canvas.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  IS3.ray.setFromCamera(m, IS3.cam);
  const hit = IS3.ray.intersectObjects(PZ.pick, true)[0];
  let o = hit?.object; while (o && !o.userData.pz) o = o.parent;
  const d = o?.userData.pz;
  if (!d) { if (ui.isPanel) { ui.isPanel = null; render(); } return; }
  if (typeof sfx === 'function') try { sfx('select'); } catch (x) { }
  if (d.k === 'portal') { if (d.user) pzVisit(d.user); else { ui.isPanel = 'pzportal'; render(); } return; }
  ui.isPanel = d.k === 'duel' ? 'pzduel' : d.k === 'rank' ? 'pzrank' : 'pzhelp'; render();
}
// one loop for the fountain, the portals, the underside and the duel replay
function pzLoop() {
  if (PZ.raf) return;
  const tick = now => {
    PZ.raf = 0;
    if (IS3.house !== 'plaza' || view !== 'islands' || !IS3.canvas?.isConnected || (typeof SO !== 'undefined' && SO)) { pzReplayStop(); return; }
    const t = now / 1000, dt = Math.min(.1, (now - (PZ.last || now)) / 1000); PZ.last = now;
    const still = typeof hxLow === 'function' && hxLow();
    if (!still) { for (const f of PZ.anim) f(t); if (typeof usQ === 'function' && usQ() !== 'low') for (const a of PZ.us || []) a.fn(t); }
    if (PZ.rp) pzReplayStep(dt);
    if (!still || PZ.rp) is3draw();
    if (!still || PZ.rp || PZ.run) PZ.raf = requestAnimationFrame(tick);
  };
  PZ.raf = requestAnimationFrame(tick);
}

// ---------- the duel replay ----------
const PZ_SWING = { Knight: '1H_Melee_Attack_Slice_Diagonal', Barbarian: '2H_Melee_Attack_Chop', Mage: 'Spellcast_Shoot', Rogue: '1H_Melee_Attack_Stab' };
function pzReplayStart() {
  const R = PZ.run; if (!R || !PZ.ring || !window.THREE) return;
  const g = new THREE.Group(), { x, z, y } = PZ.ring; g.position.set(x, y, z); IS3.scene.add(g);
  const mk = (spec, cls, gear, house, mine) => { let H = null; try { if (heroReady()) H = heroMake({ spec, gear: gear || {}, cls: mine ? (typeof cdClassInfo === 'function' ? cdClassInfo()?.col : '') || '' : '', outfit: heroOutfitOf(cls), props: true, scale: .72, house }); } catch (e) { console.error(e); }
    if (!H) { const w = new THREE.Group(); is3mesh(new THREE.CylinderGeometry(.3, .3, 1.2, 8), mine ? '#ff922b' : '#4dabf7', 0, .6, 0, w); H = { root: w, play() { }, update() { }, dispose() { }, stub: true }; } return H; };
  const d = typeof youAvData === 'function' && typeof pfSpec === 'function' ? (() => { try { return youAvData(pfSpec()); } catch (e) { return null; } })() : null;
  const A = mk(d?.spec || avatarSpec(), R.me.cls, d?.gear, undefined, true), B = mk(R.f.av && typeof R.f.av === 'object' ? R.f.av : {}, R.f.cls, {}, R.f.h || '', false);
  A.root.position.set(-1.1, 0, 0); B.root.position.set(1.1, 0, 0); A.root.rotation.y = Math.PI / 2; B.root.rotation.y = -Math.PI / 2;
  g.add(A.root); g.add(B.root); A.play('2H_Melee_Idle'); B.play('2H_Melee_Idle');
  PZ.rp = { g, H: [A, B], swing: [PZ_SWING[heroOutfitOf(R.me.cls)], PZ_SWING[heroOutfitOf(R.f.cls)]], pend: [], end: 0 };
  // the camera swings round to the ring
  PZ.cam0 = { tgt: IS3.tgt ? [...IS3.tgt] : [0, 0], dist: IS3.dist, yaw: IS3.yaw, pitch: IS3.pitch };
  PZ.camTo = { tgt: [x, z], dist: 13, yaw: Math.atan2(0, 1) + .35, pitch: .38 };
  pzLoop();
}
function pzReplayStep(dt) {
  const R = PZ.run, P = PZ.rp; if (!R || !P) return;
  if (PZ.camTo) { const c = PZ.camTo, k = Math.min(1, dt * 3); IS3.tgt = [IS3.tgt[0] + (c.tgt[0] - IS3.tgt[0]) * k, IS3.tgt[1] + (c.tgt[1] - IS3.tgt[1]) * k]; IS3.dist += (c.dist - IS3.dist) * k; let dy = c.yaw - IS3.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); IS3.yaw += dy * k; IS3.pitch += (c.pitch - IS3.pitch) * k; }
  R.rt += dt;
  const ev = R.res.ev;
  while (R.i < ev.length && ev[R.i].t <= R.rt) {
    const e = ev[R.i++], at = P.H[e.a], df = P.H[1 - e.a];
    if (e.heal) { at.play('Use_Item', { loop: false, restart: true }); pzNum(e.a, '+' + e.heal, 'heal'); }
    else { at.play(P.swing[e.a], { loop: false, restart: true, speed: 1.3 }); P.pend.push({ at: R.rt + .32, df, side: 1 - e.a, e }); if (typeof sfx === 'function') try { sfx('swing', { gap: 60 }); } catch (x) { } }
    const b0 = document.getElementById('pzhp0'), b1 = document.getElementById('pzhp1'); if (b0) b0.style.width = e.hp[0] + '%'; if (b1) b1.style.width = e.hp[1] + '%';
  }
  P.pend = P.pend.filter(p => { if (p.at > R.rt) return true;
    if (p.e.dodge) { p.df.play('Block', { loop: false, restart: true }); pzNum(p.side, 'Dodged', 'miss'); }
    else { p.df.play('Hit_A', { loop: false, restart: true }); pzNum(p.side, (p.e.crit ? 'Crit ' : '') + p.e.d, p.e.crit ? 'crit' : ''); if (typeof sfx === 'function') try { sfx('slam', { gap: 60 }); } catch (x) { } }
    return false; });
  // back to guard once a move has played
  for (const H of P.H) if (!H.stub && H.cur !== '2H_Melee_Idle' && H.cur !== 'Death_A' && H.cur !== 'Cheer' && H.done()) H.play('2H_Melee_Idle');
  if (R.i >= ev.length && !P.end && R.rt > R.res.end) {
    P.end = R.rt; const w = R.res.win ? 0 : 1;
    P.H[1 - w].play('Death_A', { loop: false }); P.H[w].play('Cheer', { loop: true });
    if (typeof sfx === 'function') try { sfx(R.res.win ? 'levelup' : 'deny'); } catch (x) { }
  }
  for (const H of P.H) H.update(dt);
  pzNumPos();
  if (P.end && R.rt > P.end + 1.8 && !R.shown) { R.shown = true; ui.isPanel = 'pzres'; render(); }
}
function pzReplayStop() {
  const P = PZ.rp; if (!P) return;
  IS3.scene?.remove(P.g); for (const H of P.H) try { H.dispose(); } catch (e) { }
  PZ.rp = null; PZ.camTo = null; document.querySelectorAll('.pznum').forEach(n => n.remove());
  if (PZ.cam0 && IS3.house === 'plaza') { Object.assign(IS3, { tgt: PZ.cam0.tgt, dist: PZ.cam0.dist, yaw: PZ.cam0.yaw, pitch: PZ.cam0.pitch }); PZ.cam0 = null; is3draw(); }
}
// floating numbers over a fighter's head
function pzNum(side, txt, cls) {
  const host = document.getElementById('pznums'); if (!host) return;
  const n = document.createElement('b'); n.className = 'pznum ' + (cls || ''); n.textContent = txt; n.dataset.s = side; n.dataset.t = performance.now(); host.appendChild(n); pzNumPos();
}
function pzNumPos() {
  const P = PZ.rp; if (!P || !IS3.cam) return;
  const host = IS3.canvas.parentNode, W = host.clientWidth, H = host.clientHeight, v = new THREE.Vector3(), now = performance.now();
  document.querySelectorAll('.pznum').forEach(n => {
    const age = (now - +n.dataset.t) / 1000; if (age > 1.1) { n.remove(); return; }
    P.H[+n.dataset.s].root.getWorldPosition(v); v.y += 1.7 + age * .6; v.project(IS3.cam);
    n.style.transform = `translate(${(v.x + 1) / 2 * W}px, ${(1 - v.y) / 2 * H}px) translate(-50%, -100%)`; n.style.opacity = String(Math.min(1, 2.2 - age * 2));
  });
}

// ---------- the Plaza far away (workshop.js draws the other islands round the one you're on) ----------
function pzFarIsle(g, r, low) {
  is3mesh(new THREE.CylinderGeometry(r * .95, r * .95, .5, 10), '#6fbf54', 0, -.2, 0, g);
  is3mesh(new THREE.CylinderGeometry(r * .72, r * .72, .52, 24), '#e7dfcf', 0, -.18, 0, g);
  is3mesh(new THREE.CylinderGeometry(r * 1.0, r * .95, .4, 10), '#9b8466', 0, -.65, 0, g);
  is3mesh(new THREE.CylinderGeometry(.6, .7, .3, 12), '#c9bfae', 0, .15, 0, g); is3mesh(new THREE.IcosahedronGeometry(.3, 1), '#ffb347', 0, .9, 0, g, true);
  [['#ffd43b', .9, 0], ['#ced4da', .65, -.6], ['#e8a063', .45, .6]].forEach(([c, h, x]) => { is3mesh(new THREE.BoxGeometry(.55, h, .55), '#efe8da', x - 1.6, h / 2, -1.6, g); if (!low) is3mesh(new THREE.ConeGeometry(.16, .55, 5), c, x - 1.6, h + .28, -1.6, g, true); });
  for (let i = 0; i < 5; i++) { const a = -Math.PI * .95 + i / 4 * Math.PI * .9 + Math.PI * .25; const p = is3mesh(new THREE.TorusGeometry(.32, .08, 4, 10, Math.PI), '#d8cfbf', Math.cos(a) * r * .8, .45, Math.sin(a) * r * .8, g); p.rotation.y = -a + Math.PI / 2; }
  if (typeof usBuild === 'function') usBuild(g, { kind: 'home', n: 6, rot: 0, R: r, y0: -.9, D: r * 1.6, rimY: -.5, rimR: r, glow: ['#ffd43b', '#4ee6ff'], q: low ? 'tiny' : 'far', seed: 'faplaza' });
}
