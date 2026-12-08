'use strict';
/* 2.104 the Track panel (core-tracking/plan.md). Solis is for four things: Study, Workouts,
   PRs and Grades. This panel docks on the left (about a third of the screen) over the world,
   opens every time Solis opens, and closes with ✕ or T. Each tile shows this week's number,
   a small trend and one big log button, so anything is at most 2 clicks away.
   - Study: start the timer on your last subject, or add a session (subject + minutes). Added
     sessions live in D.studyAdds: they count here but not for Lumen or the leaderboards, which
     only take timed sessions. Weekly targets per subject are the term targets (terms2.js).
   - Workouts: sessions and Ember this week; Gym repeats your last session in workout mode,
     + Log opens the workout form filled in from last time.
   - PRs: your events with their best. Auto-detected from gym sets (est. 1RM) and runs/swims of the
     right distance, shown as "New PR?" until you confirm or reject it; manual PRs always count.
     The list is editable: hide any event, add any other.
   - Grades: weighted SAC average per subject, a rough study score range and an ATAR range
     (VTAC 2025 tables). Clearly estimates.
   - Compare (a switch per tile): your place among Friends, your House or Everyone this week,
     with the top 3. House and Everyone come from /api/account/people?board=<week>.
   - Share (a switch per tile): study/workouts send a hide flag (other apps leave you out of
     Compare); PRs stop sending your bests; grades use the grade share setting (place only).
   D.settings.track holds the switches, targets live in D.term2.tgt, PR confirms in .pr. */

const TK = { open: true, add: null, edit: null, prOpen: false, board: [], boardAt: 0, boardWk: '', loading: false, world: false };
const tkS = () => {
  const s = D.settings.track = D.settings.track || {};
  s.cmp = s.cmp || {}; s.share = Object.assign({ study: true, work: true, pr: true }, s.share || {});
  s.pr = s.pr || {}; s.prHide = s.prHide || []; s.prAdd = s.prAdd || []; s.scope = s.scope || 'friends';
  return s;
};
const tkAdds = () => (D.studyAdds = Array.isArray(D.studyAdds) ? D.studyAdds : []);
const tkWk = () => mondayOf(today());

// ---------- study ----------
function tkStudy(from, to, sid) {
  let m = 0;
  for (const l of D.focusLogs) if (l.date >= from && l.date <= to && (!sid || l.subjectId === sid)) m += +l.mins || 0;
  for (const l of tkAdds()) if (l.date >= from && l.date <= to && (!sid || l.subjectId === sid)) m += +l.mins || 0;
  return m;
}
function tkLastSubj() {
  const all = [...D.focusLogs, ...tkAdds()].filter(l => l.subjectId && D.subjects.some(s => s.id === l.subjectId)).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  return all.length ? all[all.length - 1].subjectId : D.subjects[0]?.id || '';
}
const tkWeeks = (f, n = 6) => Array.from({ length: n }, (_, i) => { const from = addDays(tkWk(), -7 * (n - 1 - i)); return f(from, addDays(from, 6)); });

// ---------- workouts ----------
const tkWorkouts = (from, to) => D.workouts.filter(w => w.done && w.date >= from && w.date <= to);
function tkEmber(from, to) { let e = 0; if (typeof cdDay !== 'function') return 0; for (let d = from; d <= to && d <= today(); d = addDays(d, 1)) e += cdDay(d).ember || 0; return Math.round(e); }

// ---------- PRs ----------
// events: 'x:<exercise>' (est. 1RM from gym sets) or 't:<test>' (athletics/swim tests)
const TK_PR_DEFAULT = ['x:bench', 'x:squat', 'x:deadlift', 't:s1500', 't:tt3k', 't:tt5k', 't:swim50', 't:free100'];
const TK_DIST = { s1500: 1.5, tt1k: 1, tt2k: 2, tt3k: 3, tt5k: 5, tt10k: 10, mile: 1.609, s800: .8, half: 21.1, mara: 42.2, swim50: .05, free100: .1, free200: .2, free400: .4 };
function tkPrList() { const s = tkS(); return [...TK_PR_DEFAULT, ...s.prAdd.filter(k => !TK_PR_DEFAULT.includes(k))].filter(k => !s.prHide.includes(k)); }
function tkPrName(k) {
  if (k[0] === 'x') return typeof exInfo === 'function' ? exInfo(k.slice(2)).name + ' (est. 1RM)' : k;
  const T = TESTS.find(x => x.id === k.slice(2)); return T ? T.name : k;
}
const tkLower = k => k[0] === 't' && !!TESTS.find(x => x.id === k.slice(2))?.lower;
const tkBetter = (k, a, b) => b == null || (a != null && (tkLower(k) ? a < b : a > b));
const tkFmt = (k, v) => v == null ? '–' : k[0] === 'x' ? `${r1(v)} kg` : fmtTest(TESTS.find(x => x.id === k.slice(2)), v);
const tkSame = (a, b) => Math.abs(a - b) < .01;
// every result for an event: {v, date, auto}. Manual entries are trusted; auto ones need a yes.
function tkPrCands(k) {
  const out = [], id = k.slice(2);
  if (k[0] === 'x') {
    if (typeof fitCfg !== 'function') return out;
    for (const g of fitCfg().gym || []) for (const it of g.ex || []) if (it.x === id) {
      const ex = exInfo(id);
      for (const s of it.sets || []) if (!s.warm && +s.r > 0) { const v = setE(ex, s); if (v > 0) out.push({ v, date: g.date, auto: !g.pr }); }
    }
    return out;
  }
  const T = TESTS.find(x => x.id === id); if (!T) return out;
  for (const p of D.arena?.pbs || []) if (p.test === id) out.push({ v: p.value, date: p.date, auto: false });
  const km = TK_DIST[id];
  if (km) for (const w of D.workouts) {
    if (!w.done || !(+w.duration > 0)) continue;
    const swim = /swim/i.test((w.sport || '') + ' ' + (w.title || '')), run = /run|jog|race|parkrun/i.test((w.sport || '') + ' ' + (w.title || ''));
    if (T.cat === 'swim' || id === 'swim50' ? !swim : !run) continue;
    const d = parseFloat(String(w.distance || '').replace(',', '.')) || 0;
    if (d > 0 && Math.abs(d - km) / km <= .03) out.push({ v: +w.duration * 60, date: w.date, auto: true });
  }
  return out;
}
// what to show: the best trusted result, plus an auto-detected one waiting for a yes
function tkPr(k) {
  const st = tkS().pr[k] || {}, no = st.no || [], c = tkPrCands(k).filter(x => !(x.auto && no.some(n => tkSame(n, x.v))));
  let best = null, pend = null;
  for (const x of c) {
    const ok = !x.auto || (st.ok != null && (tkSame(x.v, st.ok) || tkBetter(k, st.ok, x.v)));
    if (ok) { if (tkBetter(k, x.v, best?.v)) best = x; }
    else if (tkBetter(k, x.v, pend?.v)) pend = x;
  }
  if (pend && best && !tkBetter(k, pend.v, best.v)) pend = null;
  return { best, pend };
}
// first time: everything already logged counts as confirmed, so nothing old asks for a yes
function tkPrBaseline() {
  const s = tkS(); if (s.prInit) return; s.prInit = 1;
  for (const k of tkPrList()) { const c = tkPrCands(k); let b = null; for (const x of c) if (tkBetter(k, x.v, b)) b = x.v; if (b != null) s.pr[k] = { ok: b }; }
}
// my best for compare: tests from fit.b, lifts from fit.l
const tkMyPr = k => tkPr(k).best?.v ?? null;
function tkTheirPr(r, k) { const f = r.raw?.fit; if (!f) return null; const v = k[0] === 'x' ? f.l?.[k.slice(2)] : f.b?.[k.slice(2)]; return typeof v === 'number' ? v : null; }

// ---------- grades: study score and ATAR estimates ----------
// VTAC scaling report 2025: scaled score at raw study scores 20, 25, 30, 35, 40, 45, 50
const TK_SCALE = {
  'english': [17, 22, 28, 33, 39, 45, 50], 'englishlanguage': [22, 27, 33, 38, 43, 47, 50], 'literature': [20, 26, 31, 36, 41, 46, 50], 'englishasanadditionallanguage': [15, 21, 27, 33, 40, 46, 50],
  'mathematicalmethods': [21, 28, 35, 41, 46, 49, 51], 'specialistmathematics': [29, 36, 43, 48, 51, 54, 55], 'generalmathematics': [18, 23, 28, 33, 38, 44, 50], 'foundationmathematics': [12, 16, 20, 26, 32, 40, 50],
  'physics': [20, 26, 32, 37, 42, 47, 50], 'chemistry': [22, 28, 34, 39, 44, 47, 50], 'biology': [19, 25, 31, 36, 41, 46, 50], 'psychology': [18, 23, 28, 34, 39, 45, 50],
  'businessmanagement': [17, 22, 27, 32, 38, 44, 50], 'media': [16, 21, 26, 32, 38, 44, 50], 'legalstudies': [18, 23, 28, 34, 40, 45, 50], 'economics': [20, 26, 31, 37, 42, 46, 50],
  'accounting': [20, 25, 31, 36, 41, 46, 50], 'healthandhumandevelopment': [16, 21, 26, 31, 37, 43, 50], 'physicaleducation': [17, 22, 27, 33, 38, 44, 50], 'geography': [18, 23, 28, 34, 39, 45, 50],
  'historyrevolutions': [18, 23, 29, 34, 40, 45, 50], 'australianhistory': [18, 23, 29, 34, 40, 45, 50], 'ancienthistory': [16, 21, 27, 33, 39, 45, 50], 'visualcommunicationdesign': [16, 21, 26, 32, 38, 44, 50],
  'productdesignandtechnologies': [14, 19, 24, 29, 36, 42, 50], 'artcreativepractice': [16, 21, 27, 32, 38, 44, 50], 'artmakingandexhibiting': [15, 20, 25, 31, 37, 44, 50], 'drama': [18, 23, 28, 33, 39, 45, 50],
  'globalpolitics': [21, 27, 32, 37, 42, 46, 50], 'philosophy': [19, 24, 29, 35, 40, 45, 50], 'sociology': [15, 20, 25, 31, 38, 44, 50], 'systemsengineering': [17, 21, 26, 32, 37, 43, 50],
  'foodstudies': [14, 19, 23, 29, 35, 42, 50], 'environmentalscience': [18, 23, 28, 33, 39, 44, 50], 'outdoorandenvironmentalstudies': [15, 20, 24, 30, 36, 42, 50],
  'softwaredevelopment': [17, 22, 28, 33, 39, 45, 50], 'dataanalytics': [16, 21, 26, 32, 38, 44, 50], 'algorithmics': [24, 31, 38, 43, 47, 50, 51],
  'french': [30, 36, 41, 45, 49, 51, 53], 'german': [27, 34, 39, 44, 48, 51, 53], 'italian': [27, 33, 38, 42, 45, 48, 50], 'japanese': [26, 32, 38, 43, 46, 49, 51], 'chinese': [29, 35, 41, 45, 49, 52, 54],
  'indonesian': [26, 32, 38, 42, 46, 49, 52], 'spanish': [26, 31, 35, 40, 44, 47, 50], 'korean': [21, 29, 36, 42, 47, 51, 53], 'latin': [35, 42, 46, 50, 53, 54, 55],
};
const TK_ALIAS = [[/method/, 'mathematicalmethods'], [/spec/, 'specialistmathematics'], [/general ?math|further/, 'generalmathematics'], [/foundation/, 'foundationmathematics'], [/^(lit)/, 'literature'], [/english lang|eng lang/, 'englishlanguage'], [/eal/, 'englishasanadditionallanguage'],
  [/english/, 'english'], [/chem/, 'chemistry'], [/bio/, 'biology'], [/phys(?!ical)/, 'physics'], [/psych/, 'psychology'], [/bus/, 'businessmanagement'], [/legal/, 'legalstudies'], [/econ/, 'economics'], [/account/, 'accounting'],
  [/hhd|health/, 'healthandhumandevelopment'], [/pe$|phys(ical)? ?ed/, 'physicaleducation'], [/geog/, 'geography'], [/revolution/, 'historyrevolutions'], [/australian hist/, 'australianhistory'], [/ancient/, 'ancienthistory'],
  [/vcd|visual com/, 'visualcommunicationdesign'], [/product|pdt/, 'productdesignandtechnologies'], [/politic/, 'globalpolitics'], [/philos/, 'philosophy'], [/sociol/, 'sociology'], [/system/, 'systemsengineering'], [/food/, 'foodstudies'],
  [/environmental sci/, 'environmentalscience'], [/outdoor/, 'outdoorandenvironmentalstudies'], [/software/, 'softwaredevelopment'], [/data an/, 'dataanalytics'], [/algorithm/, 'algorithmics'], [/media/, 'media'], [/drama/, 'drama'],
  [/french/, 'french'], [/german/, 'german'], [/italian/, 'italian'], [/japan/, 'japanese'], [/chinese/, 'chinese'], [/indones/, 'indonesian'], [/spanish/, 'spanish'], [/korean/, 'korean'], [/latin/, 'latin']];
function tkSubjKey(name) { const n = String(name || '').toLowerCase(), k = n.replace(/[^a-z]/g, ''); if (TK_SCALE[k]) return k; const a = TK_ALIAS.find(([re]) => re.test(n)); return a ? a[1] : ''; }
const TK_ENG = ['english', 'englishlanguage', 'literature', 'englishasanadditionallanguage'];
// VTAC 2025 lowest aggregate for an ATAR (below 30 is a rough straight line to 0)
const TK_AGG = [[0, 0], [10, 30], [20, 50], [30, 65.93], [40, 80.53], [50, 94.06], [60, 107.03], [65, 113.64], [70, 120.42], [75, 127.68], [80, 135.65], [85, 144.45], [90, 155.19], [92, 160.53], [94, 166.49], [95, 169.85], [96, 173.56], [97, 178.1], [98, 183.81], [99, 192.1], [99.5, 198.2], [99.95, 211.42]];
function tkAtar(agg) {
  if (agg <= 0) return 0; if (agg >= 211.42) return 99.95;
  for (let i = 1; i < TK_AGG.length; i++) { const [a1, g1] = TK_AGG[i - 1], [a2, g2] = TK_AGG[i]; if (agg < g2) return a1 + (a2 - a1) * (agg - g1) / (g2 - g1); }
  return 99.95;
}
// SAC % -> study score: study scores are set to a mean of 30 and a spread of 7 in every subject,
// so we place your SAC average on a typical moderated SAC spread (mean 68%, spread 13%)
const TK_SAC_MEAN = 68, TK_SAC_SD = 13;
const tkSS = pct => Math.max(15, Math.min(50, 30 + 7 * (pct - TK_SAC_MEAN) / TK_SAC_SD));
function tkScaled(key, ss) {
  const t = TK_SCALE[key]; if (!t) return ss;
  if (ss <= 20) return t[0] * ss / 20;
  const i = Math.min(5, Math.floor((ss - 20) / 5)), f = (ss - 20 - i * 5) / 5; return t[i] + (t[i + 1] - t[i]) * f;
}
// 2.118: grade periods. Term dates come from your term list (school calendar or hand-edited); this year's
// Victorian dates fill in any term that isn't there. Semester 1 = Terms 1+2, Semester 2 = Terms 3+4.
const TK_VIC_TERMS = { 2026: [['2026-01-28', '2026-03-27'], ['2026-04-13', '2026-06-26'], ['2026-07-13', '2026-09-18'], ['2026-10-05', '2026-12-18']] };
function tkTermRange(y, n) {
  const t = termList().find(x => x.y === y && x.n === n && x.from && x.to);
  if (t) return [t.from, t.to];
  const v = (TK_VIC_TERMS[y] || [])[n - 1]; return v ? [v[0], v[1]] : [`${y}-${String((n - 1) * 3 + 1).padStart(2, '0')}-01`, addDays(n === 4 ? `${y + 1}-01-01` : `${y}-${String(n * 3 + 1).padStart(2, '0')}-01`, -1)];
}
function tkPeriods() {
  const y = +today().slice(0, 4), T = [1, 2, 3, 4].map(n => tkTermRange(y, n));
  return [['year', 'This year', `${y}-01-01`, `${y}-12-31`], ['s1', 'Semester 1', T[0][0], T[1][1]], ['s2', 'Semester 2', T[2][0], T[3][1]],
    ...T.map((r, i) => [`t${i + 1}`, `Term ${i + 1}`, r[0], r[1]])];
}
function tkPeriod() {
  const s = tkS(), k = s.gper || 'year';
  if (k === 'custom') { const f = s.gfrom || `${today().slice(0, 4)}-01-01`, t = s.gto || today(); return { k, label: `${fmtDate(f)} to ${fmtDate(t)}`, from: f, to: t < f ? f : t }; }
  const p = tkPeriods().find(x => x[0] === k) || tkPeriods()[0];
  return { k: p[0], label: p[1].toLowerCase(), from: p[2], to: p[3] };
}
function tkGrades(per) {
  const y = today().slice(0, 4), by = {}, P = per || tkPeriod();
  const L = D.assessments.filter(a => scorePct(a.score) != null && (a.date || '').startsWith(y) && a.date >= P.from && a.date <= P.to);
  const W = typeof gradeWeights === 'function' ? gradeWeights(L, /(\d+(?:\.\d+)?)\s*%?/) : L.map(() => 1);
  for (const [i, a] of L.entries()) {
    const p = scorePct(a.score), w = W[i];
    (by[a.subjectId] = by[a.subjectId] || { w: 0, t: 0, c: 0, e: 0 }); by[a.subjectId].w += w; by[a.subjectId].t += p * w; by[a.subjectId].c++;
    if (typeof gradeEst === 'function' && gradeEst(a.score)) by[a.subjectId].e++;
  }
  const subs = Object.entries(by).filter(([id]) => D.subjects.some(s => s.id === id)).map(([id, b]) => {
    const s = subj(id), avg = b.t / b.w, ss = tkSS(avg), key = tkSubjKey(s.name);
    return { id, s, avg, n: b.c, est: b.e, ss, lo: Math.max(15, Math.round(ss - 2)), hi: Math.min(50, Math.round(ss + 2)), key, eng: TK_ENG.includes(key) };
  });
  // ATAR: best English + next 3 best scaled + 10% of the 5th and 6th
  const agg = off => {
    const sc = subs.map(x => ({ eng: x.eng, v: tkScaled(x.key, Math.max(0, Math.min(50, x.ss + off))) })), e = sc.filter(x => x.eng).sort((a, b) => b.v - a.v)[0];
    if (!e || sc.length < 4) return null;
    const rest = sc.filter(x => x !== e).sort((a, b) => b.v - a.v);
    return e.v + rest.slice(0, 3).reduce((a, x) => a + x.v, 0) + .1 * rest.slice(3, 5).reduce((a, x) => a + x.v, 0);
  };
  const lo = agg(-2), hi = agg(2);
  return { subs, atar: lo == null ? null : [tkAtar(lo), tkAtar(hi)], hasEng: subs.some(x => x.eng) };
}
const tkAtarTxt = v => v >= 99.95 ? '99.95' : v < 30 ? 'below 30' : (Math.floor(v * 20) / 20).toFixed(2).replace(/\.?0+$/, '');

// ---------- compare ----------
async function tkLoadBoard(force) {
  const wk = tkWk();
  if (TK.loading || typeof acct !== 'object' || !acct.configured || !acct.signedIn || (typeof ONLINE !== 'undefined' && ONLINE)) return;
  if (!force && TK.boardWk === wk && Date.now() - TK.boardAt < 180000) return;
  TK.loading = true;
  try { const r = await fetch('/api/account/people?board=' + wk, { cache: 'no-store' }); if (r.ok) { TK.board = (await r.json()).map(toBoardRow); TK.boardWk = wk; } } catch (e) { }
  TK.boardAt = Date.now(); TK.loading = false; tkDraw();
}
function tkRows(kind) {
  const s = tkS(), wk = tkWk(), me = typeof myBoardRow === 'function' ? myBoardRow() : { id: 'me', me: true, name: 'You', study: {}, work: {} };
  me.me = true; me.name = 'You';
  me.work = { ...(me.work || {}), n: tkWorkouts(wk, addDays(wk, 6)).length };
  me.raw = { fit: typeof fitPublish === 'function' ? fitPublish() : {}, gr: typeof gradePublish === 'function' ? gradePublish() : undefined };
  let rows;
  if (s.scope === 'friends') rows = (typeof allFriendRows === 'function' ? allFriendRows() : []).filter(f => f.week === wk);
  else {
    tkLoadBoard();
    const mine = typeof acct === 'object' ? acct.username : '', h = typeof hsState === 'function' ? hsState().id : '';
    rows = TK.board.filter(r => r.user !== mine && (s.scope === 'everyone' || (h && r.raw?.hs?.h === h)));
  }
  const hide = r => (kind === 'study' && r.study?.hide) || (kind === 'work' && r.work?.hide);
  return [me, ...rows.filter(r => !hide(r))];
}
// a value per row for a tile, and how to show it
function tkMetric(kind, prk) {
  // timed sessions only, the same number everyone else's apps send (added sessions don't count here)
  if (kind === 'study') return { v: r => r.study?.mins || 0, f: v => fmtMins(v) || '0m', note: 'timed study this week' };
  if (kind === 'work') return { v: r => r.me ? r.work.n : r.work?.n ?? null, f: v => `${v} session${v === 1 ? '' : 's'}`, note: 'workouts this week' };
  if (kind === 'pr') return { v: r => r.me ? tkMyPr(prk) : tkTheirPr(r, prk), f: v => tkFmt(prk, v), lower: tkLower(prk), note: tkPrName(prk) };
  return { v: r => r.me ? (myGrades().o ?? null) : (r.raw?.gr?.r && r.raw.gr.y === +today().slice(0, 4) ? r.raw.gr.o : null), f: (v, r) => r.me || r.raw?.gr?.m ? v.toFixed(1) + '%' : '🔒', note: 'SAC average' };
}
function tkCompare(kind) {
  const s = tkS(), prk = kind === 'pr' ? (tkPrList().includes(TK.prCmp) ? TK.prCmp : tkPrList()[0]) : '';
  if (kind === 'pr' && !prk) return '';
  const m = tkMetric(kind, prk), rows = tkRows(kind).map(r => ({ r, v: m.v(r) })).filter(x => x.v != null && (x.v > 0 || x.r.me));
  rows.sort((a, b) => m.lower ? a.v - b.v : b.v - a.v);
  const meI = rows.findIndex(x => x.r.me), n = rows.length, sc = { friends: 'friends', house: 'your house', everyone: 'everyone' }[s.scope];
  const signed = typeof acct === 'object' && acct.signedIn;
  const pick = kind === 'pr' ? `<select class="tk-sel" data-tkc="prCmp">${tkPrList().map(k => `<option value="${k}" ${k === prk ? 'selected' : ''}>${esc(tkPrName(k))}</option>`).join('')}</select>` : '';
  if (s.scope !== 'friends' && !signed) return `<div class="tk-cmp">${pick}<p class="tk-note">Sign in (⚙️ Settings, Account) to compare with ${sc}.</p></div>`;
  if (s.scope === 'house' && !(typeof hsState === 'function' && hsState().id)) return `<div class="tk-cmp">${pick}<p class="tk-note">Join your house to compare with it.</p></div>`;
  if (meI < 0 || (kind === 'grades' && myGrades().o == null)) return `<div class="tk-cmp">${pick}<p class="tk-note">Log some ${kind === 'grades' ? 'SAC results' : kind === 'pr' ? 'results for this event' : 'time'} to get a place.</p></div>`;
  const ord = i => { const k = i + 1, t = k % 100; return k + (t >= 11 && t <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'); };
  const show = rows.slice(0, 3); if (meI >= 3) show.push(rows[meI]);
  const loading = s.scope !== 'friends' && TK.loading && !TK.board.length;
  return `<div class="tk-cmp">${pick}<div class="tk-place"><b>${n > 1 ? `${ord(meI)} of ${n}` : 'Just you so far'}</b><small>${esc(m.note)} · ${sc}${loading ? ' · loading…' : ''}</small></div>
    <ol class="tk-top">${show.map(x => { const i = rows.indexOf(x); return `<li class="${x.r.me ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1}</span>${safeBadge(x.r.av, 22)}<b>${esc(x.r.name)}</b><em>${m.f(x.v, x.r)}</em></li>`; }).join('')}</ol>
    ${kind === 'grades' ? '<p class="tk-note">Only people who share their place show here, and marks stay 🔒 unless they chose to show them.</p>' : ''}</div>`;
}
// what goes out with your profile (account.js myStatsRow): sessions and Ember this week, and the share switches
function tkPublish(st) {
  if (!st || typeof D !== 'object' || !D) return st;
  const s = tkS(), wk = tkWk(), to = addDays(wk, 6);
  st.work = { ...(st.work || {}), n: tkWorkouts(wk, to).length, e: tkEmber(wk, to) };
  if (!s.share.study) st.study = { ...(st.study || {}), hide: 1 }; else if (st.study) delete st.study.hide;
  if (!s.share.work) st.work.hide = 1;
  if (!s.share.pr) delete st.fit;
  return st;
}

// ---------- the panel ----------
function tkTile(kind, icon, title, big, sub, body, acts, extra = '') {
  const s = tkS(), cmp = !!s.cmp[kind], shared = kind === 'grades' ? (D.settings.gradeShare || 'none') !== 'none' : !!s.share[kind];
  return `<section class="tk-tile tk-${kind}"><header><span class="tk-ic">${icon}</span><h3>${title}</h3><span class="tk-sp"></span>
      <label class="tk-sw" title="Compare with ${esc({ friends: 'friends', house: 'your house', everyone: 'everyone' }[s.scope])}"><input type="checkbox" data-tkc="cmp" data-k="${kind}" ${cmp ? 'checked' : ''}><i></i>Compare</label>
      <button type="button" class="tk-share ${shared ? 'on' : ''}" data-tk="share" data-k="${kind}" title="${shared ? 'Shared: others can compare with you. Click to stop sharing' : 'Private: click to share with others in Compare'}">${shared ? '👁️' : '🔒'}</button></header>
    <div class="tk-num"><b>${big}</b><small>${sub}</small></div>${extra}
    ${cmp ? tkCompare(kind) : body}
    <div class="tk-acts">${acts}</div></section>`;
}
function tkStudyTile() {
  const wk = tkWk(), to = addDays(wk, 6), mins = tkStudy(wk, to), last = tkLastSubj();
  const tg = D.subjects.map(s => ({ s, x: typeof t2Target === 'function' ? t2Target(s, wk) : null, m: tkStudy(wk, to, s.id) })), tot = tg.reduce((a, x) => a + (x.x ? x.x.h * 60 : 0), 0);
  const tr = typeof spark === 'function' ? spark(tkWeeks((f, t) => tkStudy(f, t))) : '';
  let body;
  if (TK.edit === 'study') body = `<div class="tk-list">${D.subjects.map(s => `<label class="tk-row"><span class="dot" style="background:${s.color}"></span><span class="tk-nm">${esc(s.name)}</span><input type="number" min="0" max="40" step="0.5" value="${typeof t2 === 'function' ? t2().tgt[s.id] || '' : ''}" placeholder="0" data-t2tgt="${s.id}"><small>h a week</small></label>`).join('')}</div><p class="tk-note">Goes up a little in the 2 weeks before a SAC or exam.</p>`;
  else {
    const rows = tg.filter(x => x.x || x.m).sort((a, b) => !!b.x - !!a.x || b.m - a.m);
    body = rows.length ? `<div class="tk-list">${rows.map(({ s, x, m }) => { const pct = x ? Math.min(100, Math.round(m / 60 / x.h * 100)) : 0; return `<div class="tk-row"><span class="dot" style="background:${s.color}"></span><span class="tk-nm">${esc(s.name)}</span><span class="tk-v">${fmtMins(m) || '0m'}${x ? ` / ${fmtMins(x.h * 60)}${pct >= 100 ? ' ✅' : ''}` : ''}</span>${x ? `<span class="tk-bar" style="--c:${s.color}"><i style="width:${pct}%"></i></span>` : ''}</div>`; }).join('')}</div>`
      : '<p class="tk-note">Nothing yet this week. Start the timer or add a session you already did.</p>';
  }
  const form = TK.add === 'study' ? `<form class="tk-form" data-tkf="study"><select name="s">${D.subjects.map(s => `<option value="${s.id}" ${s.id === last ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><input name="m" type="number" min="1" max="600" value="${D.settings.track?.lastMins || 30}" title="Minutes"><small>min</small><input name="d" type="date" value="${today()}" max="${today()}"><button class="btn primary small">Save</button><p class="tk-note">Added sessions count here and in your targets. Only timed sessions earn ✦ Lumen and count on leaderboards.</p></form>` : '';
  const run = D.focus ? `<button class="btn primary" data-act="focusStop">■ Stop · ${esc(subj(D.focus.subjectId).name)}</button>` : last ? `<button class="btn primary" data-tk="start" data-s="${last}" title="Start the timer on ${esc(subj(last).name)}">▶ Start ${esc(subj(last).name)}</button><button class="btn" data-act="focusNew" title="Pick another subject or a countdown">▾</button>` : `<button class="btn primary" data-act="focusNew">▶ Start studying</button>`;
  return tkTile('study', '📚', 'Study', fmtMins(mins) || '0m', tot ? `of ${fmtMins(tot)} target this week ${tr}` : `this week ${tr}`, body,
    `${run}<button class="btn" data-tk="add" data-k="study">＋ Add</button><button class="iconbtn" data-tk="edit" data-k="study" title="Weekly targets per subject">${TK.edit === 'study' ? '✓' : '🎯'}</button>`, form);
}
function tkWorkTile() {
  const wk = tkWk(), to = addDays(wk, 6), ws = tkWorkouts(wk, to), mins = ws.reduce((a, w) => a + (+w.duration || 0), 0), em = tkEmber(wk, to);
  const tr = typeof spark === 'function' ? spark(tkWeeks((f, t) => tkWorkouts(f, t).length)) : '';
  const recent = D.workouts.filter(w => w.done && w.date <= today()).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const body = recent.length ? `<div class="tk-list">${recent.map(w => `<div class="tk-row"><span class="tk-nm">${esc(w.title || w.sport)}</span><span class="tk-v">${w.duration ? fmtMins(+w.duration) : ''}${w.distance ? ` · ${w.distance} km` : ''}</span><small>${bwTry(() => bwWhen(w.date), fmtDate(w.date))}</small></div>`).join('')}</div>` : '<p class="tk-note">No workouts logged yet.</p>';
  const lastGym = typeof fitCfg === 'function' ? [...fitCfg().gym].filter(g => g.ex?.length && !g.pr).sort((a, b) => b.date.localeCompare(a.date))[0] : null;
  return tkTile('work', '💪', 'Workouts', `${ws.length}`, `session${ws.length === 1 ? '' : 's'} this week · 🔥 ${em} Ember · ${fmtMins(mins) || '0m'} ${tr}`, body,
    `<button class="btn primary" data-tk="log">＋ Log a workout</button><button class="btn" data-tk="gym" title="${lastGym ? `Repeat “${esc(lastGym.name)}” with last time's weights` : 'Track your sets one at a time'}">🏋️ Gym</button>`);
}
function tkPrTile() {
  const s = tkS(), list = tkPrList(), info = list.map(k => ({ k, ...tkPr(k) }));
  const pend = info.filter(x => x.pend).length, have = info.filter(x => x.best).length;
  let body;
  if (TK.edit === 'pr') {
    const all = [...new Set([...TK_PR_DEFAULT, ...s.prAdd])];
    const opts = typeof prEvents === 'function' ? prEvents().filter(e => !all.includes(e.k) && (e.T || exInfo(e.x).group !== 'Plyos')).map(e => `<option value="${e.k}">${esc(e.n)}</option>`).join('') : '';
    body = `<div class="tk-list">${all.map(k => `<label class="tk-row"><input type="checkbox" data-tkc="prShow" data-k="${k}" ${s.prHide.includes(k) ? '' : 'checked'}><span class="tk-nm">${esc(tkPrName(k))}</span>${TK_PR_DEFAULT.includes(k) ? '' : `<button type="button" class="iconbtn" data-tk="prDel" data-k="${k}" title="Remove">✕</button>`}</label>`).join('')}</div>
      <div class="tk-form"><select data-tkc="prAdd"><option value="">＋ Add an event…</option>${opts}</select></div>`;
  } else body = list.length ? `<div class="tk-list">${info.map(({ k, best, pend }) => `<div class="tk-row ${pend ? 'pend' : ''}"><span class="tk-nm">${esc(tkPrName(k))}</span><span class="tk-v">${best ? tkFmt(k, best.v) : '–'}</span><small>${best?.date ? fmtDate(best.date) : best ? 'date unknown' : ''}</small>${pend ? `<span class="tk-new">New PR? <b>${tkFmt(k, pend.v)}</b>${pend.date ? ` <small>${fmtDate(pend.date)}</small>` : ''}<button type="button" class="iconbtn" data-tk="prYes" data-k="${k}" data-v="${pend.v}" title="Yes, that's right">✓</button><button type="button" class="iconbtn" data-tk="prNo" data-k="${k}" data-v="${pend.v}" title="No, don't count it">✕</button></span>` : ''}</div>`).join('')}</div>`
    : '<p class="tk-note">No events picked. Press ✎ to choose some.</p>';
  const form = TK.prOpen && typeof prBarHtml === 'function' ? `<div class="tk-prbar">${prBarHtml()}</div>` : '';
  return tkTile('pr', '🏅', 'PRs', `${have}`, `of ${list.length} events with a best${pend ? ` · <b class="tk-pend">${pend} to check</b>` : ''}`, body,
    `<button class="btn primary" data-tk="prLog">＋ PR</button><button class="iconbtn" data-tk="edit" data-k="pr" title="Pick which events show">${TK.edit === 'pr' ? '✓' : '✎'}</button><span class="tk-note tk-inline">Found from your workouts too</span>`, form);
}
function tkGradeTile() {
  const P = tkPeriod(), g = tkGrades(P), avg = g.subs.length ? g.subs.reduce((a, x) => a + x.avg, 0) / g.subs.length : null, S = tkS();
  const over = tkPeriods().slice(1).map(p => { const q = tkGrades({ from: p[2], to: p[3] }); return q.subs.length ? `${p[1].replace('Semester ', 'Sem ')} ${(q.subs.reduce((a, x) => a + x.avg, 0) / q.subs.length).toFixed(1)}%` : ''; }).filter(Boolean);
  const pick = `<div class="tk-per"><select class="tk-sel" data-tkc="gper" title="Which part of the year to average">${tkPeriods().map(p => `<option value="${p[0]}" ${p[0] === P.k ? 'selected' : ''}>${p[1]}</option>`).join('')}<option value="custom" ${P.k === 'custom' ? 'selected' : ''}>Pick dates…</option></select>${P.k === 'custom' ? `<input type="date" class="tk-sel" data-tkc="gfrom" value="${P.from}"> to <input type="date" class="tk-sel" data-tkc="gto" value="${P.to}">` : ''}</div>${over.length ? `<p class="tk-note tk-over">Over the year: ${over.join(' · ')}</p>` : ''}`;
  const body = pick + (g.subs.length ? `<div class="tk-list">${g.subs.sort((a, b) => b.avg - a.avg).map(x => `<div class="tk-row"><span class="dot" style="background:${x.s.color}"></span><span class="tk-nm">${esc(x.s.name)}</span><span class="tk-v" ${x.est ? `title="${x.est} of ${x.n} result${x.n === 1 ? ' is' : 's are'} estimated from a letter (middle of its band)"` : ''}>${x.est ? '~' : ''}${x.avg.toFixed(1)}%</span><small title="Rough study score estimate from ${x.n} result${x.n === 1 ? '' : 's'}">SS ~${x.lo}–${x.hi}</small></div>`).join('')}</div>
      <div class="tk-atar">${g.atar ? `<b>ATAR estimate ~${tkAtarTxt(g.atar[0])}–${tkAtarTxt(g.atar[1])}</b>` : `<b>ATAR estimate</b> <small>${g.hasEng ? 'needs results in 4 or more subjects' : 'needs an English result and 4+ subjects'}</small>`}</div>
      ${g.subs.some(x => x.est) ? '<p class="tk-note">~ means some results are only a letter, so they count as the middle of the letter\'s band.</p>' : ''}<p class="tk-note">Estimates only, from your SAC average and the VTAC 2025 scaling and ATAR tables. Real scores depend on the exam and moderation, and the tables change every year.</p>`
    : P.k !== 'year' && D.assessments.length ? `<p class="tk-note">No results in ${P.label} yet.</p>` : '<p class="tk-note">Press 📥 Import to bring in your results from myWestbourne, or add a SAC result (like 42/50 or 84%) and its weighting to see your averages, a study score estimate and an ATAR estimate.</p>');
  const form = TK.add === 'grades' ? `<form class="tk-form" data-tkf="grades"><select name="s">${D.subjects.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select><input name="sc" placeholder="e.g. 42/50, 84%, B+" required size="9"><input name="w" type="number" min="0" max="100" step="0.5" placeholder="Weight %" title="Weighting (% of the study score)"><button class="btn primary small">Save</button></form>` : '';
  return tkTile('grades', '🎓', 'Grades', avg == null ? '–' : `${avg.toFixed(1)}%`, `average ${P.label === 'this year' ? 'this year' : 'in ' + P.label}`, body,
    `<button class="btn primary" data-tk="add" data-k="grades">＋ SAC result</button><button class="btn" data-mwopen="1" title="Paste your results from myWestbourne">📥 Import</button><button class="btn" data-shell="bw" data-v="library">All SACs</button>`, form);
}
function tkToday() {
  const t = today(), bits = [];
  try {
    if (typeof schoolCfg === 'function' && schoolCfg().on && isSchoolDay(t)) {
      const m = nowMin(), bells = schoolCfg().bells, ls = bells.map((b, i) => ({ b, i })).filter(x => !x.b.brk);
      const now = ls.find(x => hmToMin(x.b.start) <= m && hmToMin(x.b.end) > m), next = ls.find(x => hmToMin(x.b.start) > m);
      const lbl = x => { const id = periodSubj(t, x.i); return id ? subjLabel(id) : ''; };
      if (now && lbl(now)) bits.push(`<span class="tk-chip now">Now · ${esc(lbl(now))}</span>`);
      if (next && lbl(next)) bits.push(`<span class="tk-chip">Next · ${esc(lbl(next))} ${fmtTime(next.b.start)}</span>`);
    }
  } catch (e) { }
  const a = nextOf(D.assessments, x => !x.done && x.date >= t);
  if (a) { const n = diffDays(t, a.date); bits.push(`<button type="button" class="tk-chip sac" data-act="edit" data-kind="assessment" data-id="${a.id}">📝 ${esc(subj(a.subjectId).name)} ${esc(a.type || 'SAC')} · ${n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`}</button>`); }
  return bits.length ? `<div class="tk-today">${bits.join('')}</div>` : '';
}
function tkHtml() {
  const s = tkS();
  return `<div class="tk-h"><b>Track</b><small>Week of ${fmtDate(tkWk())}</small><span class="tk-sp"></span>
      <select class="tk-sel" data-tkc="scope" title="Who Compare compares you with">${[['friends', '👥 Friends'], ['house', '🏰 House'], ['everyone', '🌏 Everyone']].map(([k, l]) => `<option value="${k}" ${s.scope === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button type="button" class="tk-x" data-tk="close" title="Close (T)">✕</button></div>
    ${tkToday()}
    <div class="tk-tiles">${[tkStudyTile, tkWorkTile, tkPrTile, tkGradeTile].map(f => { try { return f(); } catch (e) { console.error(e); return `<section class="tk-tile"><p class="tk-note">This tile hit a problem: ${esc(e.message || e)}</p></section>`; } }).join('')}</div>`;
}
function tkDraw() {
  if (typeof D !== 'object' || !D || !D.settings || !document.body.classList.contains('world-on')) { document.body.classList.remove('trk-on'); return; }
  let p = document.getElementById('trackp');
  if (!TK.open) { if (p) p.hidden = true; document.body.classList.remove('trk-on'); tkBtn(); return; }
  if (!p) { p = document.createElement('aside'); p.id = 'trackp'; p.setAttribute('aria-label', 'Track: study, workouts, PRs and grades'); document.body.appendChild(p); }
  p.hidden = false; document.body.classList.add('trk-on'); tkBtn();
  tkPrBaseline();
  const html = tkHtml();
  if (!p.firstChild) p.innerHTML = html; else morphHtml(p, html);
}
// a small Track button over the world when the panel is closed
function tkBtn() {
  let b = document.getElementById('trackBtn');
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'trackBtn'; b.dataset.tk = 'open'; b.title = 'Open Track (T)'; b.innerHTML = '📊 <span>Track</span> <kbd>T</kbd>'; document.body.appendChild(b); }
  b.hidden = TK.open;
}
function tkToggle(on) { TK.open = on == null ? !TK.open : on; TK.add = TK.edit = null; tkDraw(); if (typeof shellWorld === 'function' && typeof D === 'object' && D) try { shellWorld(); } catch (e) { } if (typeof sfx === 'function') try { sfx(TK.open ? 'open' : 'select'); } catch (e) { } }

// ---------- clicks and keys ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-tk]'); if (!el || typeof D !== 'object' || !D) return;
  const s = tkS(), k = el.dataset.k;
  switch (el.dataset.tk) {
    case 'close': tkToggle(false); return;
    case 'open': if (typeof shellRing === 'function') shellRing(false); tkToggle(true); return;
    case 'add': TK.add = TK.add === k ? null : k; TK.edit = null; tkDraw(); setTimeout(() => document.querySelector(`#trackp [data-tkf="${k}"] input:not([type=date])`)?.focus(), 0); return;
    case 'edit': TK.edit = TK.edit === k ? null : k; TK.add = null; if (!TK.edit) render(); else tkDraw(); return;
    case 'start': startFocus(el.dataset.s); return;
    case 'log': {
      const last = D.workouts.filter(w => w.done && !/gym|strength/i.test(w.sport || '')).sort((a, b) => b.date.localeCompare(a.date))[0];
      editors.workout(null, { fill: { ...(last ? { title: last.title, sport: last.sport, duration: last.duration, distance: last.distance, intensity: last.intensity } : {}), date: today(), time: '', done: true, remind: [] } });
      return;
    }
    case 'gym': {
      if (ui.gymEdit && gymSession(ui.gymEdit)) { ui.wmEx = null; wmodeOpen(); return; }
      const last = [...fitCfg().gym].filter(g => g.ex?.length && !g.pr).sort((a, b) => b.date.localeCompare(a.date))[0];
      startGym(last?.id); if (last) for (const it of gymSession(ui.gymEdit).ex) it.sets = it.sets.filter(x => !x.warm).map(x => ({ w: x.w, r: '', tr: x.r }));
      ui.wmEx = null; wmodeOpen(); return;
    }
    case 'prLog': TK.prOpen = !TK.prOpen; TK.edit = null; tkDraw(); if (TK.prOpen) setTimeout(() => document.querySelector('#trackp #prbQ, #trackp #prbVal')?.focus(), 0); return;
    case 'prYes': { const v = +el.dataset.v; s.pr[k] = { ...(s.pr[k] || {}), ok: v }; save(); tkDraw(); toast(`🏅 ${tkPrName(k)}: ${tkFmt(k, v)}`, 'Saved as your best.'); return; }
    case 'prNo': { const v = +el.dataset.v, st = s.pr[k] = s.pr[k] || {}; st.no = [...(st.no || []), v].slice(-30); save(); tkDraw(); return; }
    case 'prDel': s.prAdd = s.prAdd.filter(x => x !== k); s.prHide = s.prHide.filter(x => x !== k); save(); tkDraw(); return;
    case 'share': {
      if (k === 'grades') D.settings.gradeShare = (D.settings.gradeShare || 'none') === 'none' ? 'rank' : 'none';
      else s.share[k] = !s.share[k];
      const on = k === 'grades' ? D.settings.gradeShare !== 'none' : s.share[k];
      save(); tkDraw(); if (typeof publishMe === 'function') publishMe(true);
      toast(on ? '👁️ Shared' : '🔒 Private', k === 'grades' ? (on ? 'Others can see your place on grades, not your marks.' : 'Your grades stay on this PC.') : on ? 'Others can compare with you.' : 'Others won\'t see you in Compare.');
      return;
    }
  }
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.dataset?.tkc || typeof D !== 'object' || !D) return;
  const s = tkS(), k = el.dataset.k;
  switch (el.dataset.tkc) {
    case 'cmp': s.cmp[k] = el.checked; if (el.checked && s.scope !== 'friends') tkLoadBoard(); if (el.checked && typeof refreshFriends === 'function') refreshFriends(); break;
    case 'scope': s.scope = el.value; if (s.scope !== 'friends') tkLoadBoard(true); break;
    case 'gper': s.gper = el.value; break;
    case 'gfrom': s.gfrom = el.value; break;
    case 'gto': s.gto = el.value; break;
    case 'prCmp': TK.prCmp = el.value; tkDraw(); return;
    case 'prShow': if (el.checked) s.prHide = s.prHide.filter(x => x !== k); else if (!s.prHide.includes(k)) s.prHide.push(k); break;
    case 'prAdd': if (el.value && !s.prAdd.includes(el.value)) s.prAdd.push(el.value); s.prHide = s.prHide.filter(x => x !== el.value); break;
    default: return;
  }
  save(); tkDraw();
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-tkf]'); if (!f || typeof D !== 'object' || !D) return;
  e.preventDefault();
  const v = Object.fromEntries(new FormData(f));
  if (f.dataset.tkf === 'study') {
    const m = Math.round(+v.m || 0), d = v.d || today();
    if (!(m >= 1 && m <= 600)) { toast('Minutes from 1 to 600', ''); return; }
    if (d > today()) { toast("That day hasn't happened yet", ''); return; }
    tkAdds().push({ id: uid(), subjectId: v.s, date: d, mins: m, at: new Date().toISOString() });
    tkS().lastMins = m; TK.add = null; save(); render();
    toast(`📚 ${fmtMins(m)} of ${subj(v.s).name} added`, d === today() ? 'Counted in this week\'s study.' : `For ${fmtDate(d)}.`);
  } else if (f.dataset.tkf === 'grades') {
    if (scorePct(v.sc) == null) { toast('Score like 42/50, 84% or B+', ''); return; }
    const w = +v.w > 0 ? `${+v.w}%` : '', n = D.assessments.filter(a => a.subjectId === v.s && /sac/i.test(a.type || '') && (a.date || '').startsWith(today().slice(0, 4))).length + 1;
    upsert('assessments', null, { subjectId: v.s, type: 'SAC', title: `SAC ${n}`, date: today(), time: '', weight: w, score: String(v.sc).trim(), notes: '', done: true, remind: [] });
    TK.add = null; save(); render();
    toast(`🎓 ${subj(v.s).name}: ${String(v.sc).trim()} saved`, 'Edit the title or date any time under All SACs.');
  }
});
document.addEventListener('keydown', e => {
  const t = e.target;
  if (e.key === 'Escape' && TK.add && t && t.closest?.('#trackp')) { TK.add = null; tkDraw(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
  if (e.key !== 't' && e.key !== 'T') return;
  if (typeof D !== 'object' || !D || document.querySelector('dialog[open]') || (document.getElementById('cmdk') && !document.getElementById('cmdk').hidden)) return;
  if ((typeof WK === 'object' && WK.on) || (typeof SO !== 'undefined' && SO) || ui.wmode || ui.hxP) return;
  e.preventDefault(); tkToggle();
});
setInterval(() => { if (TK.open && !document.querySelector('#trackp :focus')) tkDraw(); }, 30000);
