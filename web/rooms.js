'use strict';
/* 2.126 (declutter C2 and C3): the Library and the Training hall are each ONE page now, in the style of
   the 2.113 Hall. Before, each building opened a small window with two tabs, and a ⋯ menu led on to
   the old full Study or Fitness page, and the Hall had a second copy of grades and PRs. Now the
   building opens one full-screen page: on the left the thing you do most (the study timer, or this
   week's training with Start a workout), on the right one scrolling column of sections with a jump
   bar along the top. Rare sections start folded, and folding is remembered while Solis is open.
   The old page names ('study', 'training') open these pages, so every old link lands here. */

const RM = {
  study: { id: 'library', e: '📚', n: 'Library', sub: 'Study, SACs, grades and exams', col: '#4dabf7',
    secs: [['week', '📅', 'This week'], ['sacs', '📝', 'SACs & exams'], ['grades', '🎓', 'Grades'], ['trends', '📈', 'Trends'], ['term', '🎯', 'Term goals'], ['subj', '📚', 'Subjects']], folded: ['term', 'subj'] },
  training: { id: 'training', e: '💪', n: 'Training hall', sub: 'Workouts, PRs, runs and team sports', col: '#ff6b6b',
    secs: [['week', '📅', 'This week'], ['gym', '🏋️', 'Gym'], ['prs', '🏆', 'PRs & records', 'PRs'], ['runs', '🏃', 'Runs & rides', 'Runs'], ['sports', '🏉', 'Team sports', 'Sports'], ['events', '🏁', 'Events'], ['body', '❤️', 'Health & body', 'Health']], folded: ['body'] },
};
const rmOpenOf = (v, id) => { const o = ((ui.rmSec || {})[v] || {})[id]; return o == null ? !RM[v].folded.includes(id) : !!o; };
// open a section on a page and scroll to it (after the next render)
function rmGo(v, id) {
  ui.rmSec = { ...(ui.rmSec || {}) }; ui.rmSec[v] = { ...(ui.rmSec[v] || {}), [id]: 1 }; ui.rmJump = id;
  if (typeof shellRing === 'function') shellRing(false);
  if (view !== v) { view = v; ui.bw = null; window.scrollTo(0, 0); }
  render();
}
function rmScroll() {
  const id = ui.rmJump; if (!id) return; ui.rmJump = '';
  requestAnimationFrame(() => { const el = document.getElementById('rsec-' + id), col = document.querySelector('.room .hall-r'); if (el && col) col.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' }); });
}
function rmSec(v, id, sum, body) {
  const [, e, n] = RM[v].secs.find(x => x[0] === id), open = rmOpenOf(v, id);
  let inner = '';
  if (open) try { inner = body(); } catch (err) { console.error(err); if (typeof lpReportError === 'function') lpReportError(`room ${v} ${id}: ${err && err.message}`, err); inner = '<p class="hnote">This part hit a problem. The rest of the page still works.</p>'; }
  return `<section class="hsec ${open ? 'open' : ''}" id="rsec-${id}">
    <button type="button" class="hsec-h" data-rm="sec" data-v="${id}" aria-expanded="${open}"><span class="hsec-e">${e}</span><b>${n}</b><small>${sum || ''}</small><i class="hsec-chev">${open ? '▾' : '▸'}</i></button>
    ${open ? `<div class="hsec-b">${inner}</div>` : ''}</section>`;
}
// the page around the sections: header, the panel on the left, jump bar and sections on the right
function rmPage(v, chips, left, secs) {
  const R = RM[v], w = cdWallet();
  if (ui.rmJump) setTimeout(rmScroll, 0);
  return `<div class="hall room room-${R.id}" style="--rmc:${R.col}">
    <header class="hall-top">
      <div class="rm-tt"><span class="rm-ic">${R.e}</span><div><b>${R.n}</b><small>${R.sub}</small></div></div>
      <div class="hall-todo">${chips.map(([id, t]) => `<button type="button" class="hall-chip" data-rm="jump" data-v="${id}">${t}</button>`).join('')}</div>
      <span class="hsp"></span>
      <span class="ychip big cd-l" title="Lumen, from study">${LUMEN} <b>${w.lumen.toLocaleString()}</b></span><span class="ychip big cd-e" title="Ember, from training">${EMBER} <b>${w.ember.toLocaleString()}</b></span>
      <button type="button" class="ychip big" data-act="goto" data-v="settings" title="Settings">⚙</button><button type="button" class="ychip big hall-x" data-shell="home" title="Back to your island (Esc)" aria-label="Close">✕</button>
    </header>
    <div class="hall-body">
      <div class="rm-l" data-ks="rm-l-${v}">${left}</div>
      <div class="hall-r" data-ks="rm-r-${v}">
        <nav class="hall-nav">${R.secs.map(([id, e, n, sh]) => `<button type="button" data-rm="jump" data-v="${id}">${e} ${sh || n}</button>`).join('')}</nav>
        <div class="hall-secs">${secs.join('')}</div>
      </div>
    </div>
  </div>`;
}
const rmDot = c => `<i class="bwdot" style="--c:${c}"></i>`;
const rmWhen = d => { const n = diffDays(today(), d); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 0 ? fmtDate(d) : n < 7 ? new Date(d + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' }) : fmtDate(d); };

// ======================= the Library =======================
function libLeft() {
  const t = today(), f = D.focus, goal = +D.settings.dailyGoal || 60, s = studyStreak();
  const mins = D.focusLogs.filter(l => l.date === t).reduce((a, l) => a + l.mins, 0);
  const wk = mondayOf(t), wkMins = D.focusLogs.filter(l => l.date >= wk).reduce((a, l) => a + l.mins, 0), sess = D.focusLogs.filter(l => l.date >= wk && l.mins >= 10).length;
  const timer = f ? `<div class="rm-big live" style="--c:${subj(f.subjectId).color}"><small>Studying ${esc(subj(f.subjectId).name)}${f.pausedAt ? ' · paused' : ''}</small><b class="rm-clock">${focusClock(f, focusElapsed(f))}</b><span>${f.down ? 'counting down' : 'Earning Lumen as you go'}</span></div>
      <div class="rm-btns"><button type="button" class="btn primary big" data-act="focusStop">■ Stop and log</button></div>`
    : `<div class="rm-big"><div class="rm-ring">${ringHtml(mins / goal, '#40c057', 'today', fmtMins(mins) || '0m')}</div><span>${fmtMins(mins) || '0m'} of your ${fmtMins(goal)} goal today</span></div>
      <div class="rm-btns"><button type="button" class="btn primary big" data-act="focusNew">▶ Start studying</button><button type="button" class="btn" data-s2="examStart" title="Full screen; leaving Solis ends the timer with no reward">🔒 Exam mode</button></div>`;
  const ups = D.assessments.filter(a => !a.done && a.date >= t).sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '')).slice(0, 3);
  const nx = ups.map((a, i) => { const sb = subj(a.subjectId), dd = diffDays(t, a.date);
    return `<button type="button" class="rm-next ${i ? 'sm' : ''} ${dd <= 3 ? 'soon' : ''}" style="--c:${sb.color}" data-act="edit" data-kind="assessment" data-id="${a.id}"><span class="rm-cd"><b>${dd === 0 ? 'Today' : dd}</b>${dd ? `<small>day${dd === 1 ? '' : 's'}</small>` : ''}</span><span class="rm-nt"><small>${esc(a.type || 'SAC')} · ${esc(sb.name)}</small><b>${esc(a.title)}</b><em>${fmtDate(a.date)}${a.time ? ' · ' + fmtTime(a.time) : ''}</em></span></button>`; }).join('');
  return `${timer}
    <div class="rm-stats"><div><b>⚡ ${s}</b><small>day streak</small></div><div><b>${fmtMins(wkMins) || '0m'}</b><small>this week</small></div><div><b>${sess}</b><small>session${sess === 1 ? '' : 's'}</small></div></div>
    <div class="rm-lh">Coming up</div>
    ${nx || '<p class="hnote">No SACs or exams coming up. Add them to see countdowns.</p>'}
    <button type="button" class="btn rm-add" data-act="new" data-kind="assessment">＋ Add a SAC or exam</button>`;
}
function libWeek() {
  const t = today(), wk = mondayOf(t), by = {};
  for (const l of D.focusLogs) if (l.date >= wk && l.date <= t) by[l.subjectId] = (by[l.subjectId] || 0) + l.mins;
  const tg = s => { const x = typeof t2Target === 'function' ? t2Target(s, wk) : null; return x ? x.h * 60 : 0; }, rows = D.subjects.map(s => ({ s, m: by[s.id] || 0, g: tg(s) })).sort((a, b) => b.m - a.m);
  const max = Math.max(30, ...rows.map(r => Math.max(r.m, r.g)));
  const recent = D.focusLogs.slice().sort((a, b) => (b.date + (b.end || '')).localeCompare(a.date + (a.end || ''))).slice(0, 8);
  return `<div class="hduo"><div class="card"><div class="card-head"><h3>Studied this week</h3></div>
      ${rows.length ? `<div class="bars">${rows.map(r => `<div class="bar"><span>${esc(r.s.name)}</span><div class="track"><div class="fill" style="width:${r.m / max * 100}%;background:${r.s.color}"></div>${r.g ? `<i class="rm-tgt" style="left:${r.g / max * 100}%" title="Target ${fmtMins(r.g)}"></i>` : ''}</div><span class="muted">${fmtMins(r.m) || '0m'}${r.g ? ` / ${fmtMins(r.g)}` : ''}</span></div>`).join('')}</div>` : '<p class="hnote">Add your subjects (in Subjects below) to see where your time goes.</p>'}
      <p class="hnote" style="margin-top:8px">Time from the study timer. Set weekly targets with 🎯 on the Study tile in the Track panel.</p></div>
    <div class="card"><div class="card-head"><h3>Recent sessions</h3></div>
      ${recent.length ? `<div class="bw-list">${recent.map(l => `<div class="bw-it"><span class="bw-l">${rmDot(subj(l.subjectId).color)}${esc(subj(l.subjectId).name)}</span><span class="bw-r">${rmWhen(l.date)} · ${fmtMins(l.mins)}</span></div>`).join('')}</div>` : '<p class="hnote">Nothing studied yet. Press ▶ Start studying on the left.</p>'}</div></div>`;
}
function libSacs() {
  const t = today(), past = !!ui.assessPast;
  const list = D.assessments.filter(a => past ? a.date < t : a.date >= t).sort((a, b) => past ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
  const rows = list.map(a => {
    const s = subj(a.subjectId), dd = diffDays(t, a.date);
    const tag = a.done && !past ? '<span class="tag green">Done</span>' : dd < 0 ? (a.score ? `<span class="tag green">${esc(String(a.score))}</span>` : '<span class="tag">no result yet</span>') : dd <= 7 ? `<span class="tag red">${relDays(dd)}</span>` : dd <= 21 ? `<span class="tag amber">${dd} days</span>` : `<span class="tag">${dd} days</span>`;
    return `<li class="aitem ${a.done && !past ? 'done' : ''}" style="--c:${s.color}"><input type="checkbox" data-toggle="assessment" data-id="${a.id}" ${a.done ? 'checked' : ''} title="Mark done">
      <div class="main" data-act="edit" data-kind="assessment" data-id="${a.id}"><div class="title">${esc(a.title)}</div><div class="meta">${esc(s.name)} · ${fmtDate(a.date)}${a.time ? ' ' + fmtTime(a.time) : ''}${a.weight ? ' · ' + esc(a.weight) : ''}</div></div>${tag}</li>`;
  }).join('');
  return `${typeof examHub === 'function' ? examHub() : ''}
    <div class="card"><div class="card-head"><div class="seg"><button class="${!past ? 'on' : ''}" data-act="assessPast" data-v="0">Upcoming</button><button class="${past ? 'on' : ''}" data-act="assessPast" data-v="1">Past and results</button></div><span style="flex:1"></span>
      <button class="btn small primary" data-act="new" data-kind="assessment">＋ Add a SAC or exam</button></div>
      ${rows ? `<ul class="alist">${rows}</ul>` : `<div class="empty">${past ? 'No past SACs or exams.' : 'Nothing coming up. Press ＋ to add one.'}</div>`}
      <p class="hnote" style="margin-top:6px">Click one to change it or add its result (like 42/50 or 84%).</p></div>`;
}
function libGrades() {
  const C = cdParts();
  return `<div class="rm-acts"><button class="btn primary" data-mwopen="1" title="Paste your results from myWestbourne">📥 Import results from myWestbourne</button><span class="hnote">or type them in below, one at a time</span></div>
    <div class="hduo"><div class="stack">${typeof gradeCard === 'function' ? gradeCard() : ''}</div><div class="stack">${typeof cdScoresMini === 'function' ? cdScoresMini() : ''}</div></div>
    ${C.scores}`;
}
function libTrends() {
  const t = today(), tw = mondayOf(t), sum = (a, b) => D.focusLogs.filter(l => l.date >= a && l.date <= b).reduce((x, l) => x + l.mins, 0);
  const weeks = Array.from({ length: 8 }, (_, i) => { const w0 = addDays(tw, -7 * (7 - i)); return { w0, m: sum(w0, addDays(w0, 6)) }; });
  const wMax = Math.max(60, ...weeks.map(w => w.m)), wAvg = Math.round(weeks.slice(0, 7).reduce((a, w) => a + w.m, 0) / 7);
  return `<div class="hduo"><div class="card"><div class="card-head"><h3>Last 8 weeks</h3><span class="muted small-text">average ${fmtMins(wAvg) || '0m'} a week</span></div>
      <div class="wtrend">${weeks.map((w, i) => `<div class="wt ${i === 7 ? 'now' : ''}" title="Week of ${fmtDate(w.w0)}: ${fmtMins(w.m) || '0m'}"><b>${w.m ? fmtMins(w.m) : ''}</b><i style="height:${Math.round(w.m / wMax * 100)}%"></i><span>${parseYmd(w.w0).getDate()} ${MON[parseYmd(w.w0).getMonth()]}</span></div>`).join('')}</div></div>
    ${typeof studyPieCard === 'function' ? studyPieCard() : ''}</div>
    ${typeof studyTimeCard === 'function' ? studyTimeCard() : ''}`;
}
function libSubjects() {
  return `<div class="subjects">${D.subjects.map(s => `<span class="subj" style="--c:${s.color}"><span class="dot" style="background:${s.color}"></span>${esc(s.name)}<button class="iconbtn" data-act="edit" data-kind="subject" data-id="${s.id}" title="Edit subject">✎</button></span>`).join('')}<button class="btn small" data-act="new" data-kind="subject">＋ Subject</button></div>
    <p class="hnote">Each subject's colour shows on its sessions, SACs and charts.</p>`;
}
function viewLibrary() {
  const t = today(), wk = mondayOf(t), wkMins = D.focusLogs.filter(l => l.date >= wk).reduce((a, l) => a + l.mins, 0);
  const up = D.assessments.filter(a => !a.done && a.date >= t).sort((a, b) => a.date.localeCompare(b.date)), n = up[0];
  const unscored = D.assessments.filter(a => a.date < t && a.date >= addDays(t, -42) && (a.score == null || a.score === '') && !/practice/i.test(a.type || '')).length;
  const g = typeof myGrades === 'function' ? myGrades() : { o: null }, ex = typeof upcomingExams === 'function' ? upcomingExams().length : 0;
  const chips = [];
  if (n && diffDays(t, n.date) <= 7) chips.push(['sacs', `📝 ${esc(subj(n.subjectId).name)} ${esc(n.type || 'SAC')} ${relDays(diffDays(t, n.date)).toLowerCase()}`]);
  if (unscored) chips.push(['sacs', `🎓 ${unscored} result${unscored === 1 ? '' : 's'} to add`]);
  const secs = [
    rmSec('study', 'week', `${fmtMins(wkMins) || '0m'} studied · ⚡ ${studyStreak()}-day streak`, libWeek),
    rmSec('study', 'sacs', n ? `Next: ${esc(subj(n.subjectId).name)} ${relDays(diffDays(t, n.date)).toLowerCase()}${ex ? ` · ${ex} exam${ex === 1 ? '' : 's'} coming` : ''}` : 'Nothing coming up', libSacs),
    rmSec('study', 'grades', g.o != null ? `Average ${g.o.toFixed(1)}% this year` : 'Import or add your results', libGrades),
    rmSec('study', 'trends', 'Weeks, subjects and time of day', libTrends),
    rmSec('study', 'term', 'Goals for this term', () => typeof t2TermCard === 'function' ? t2TermCard() : ''),
    rmSec('study', 'subj', `${D.subjects.length} subject${D.subjects.length === 1 ? '' : 's'}`, libSubjects),
  ];
  return rmPage('study', chips, libLeft(), secs);
}

// ======================= the Training hall =======================
function trLeft() {
  const t = today(), w = weekTotals(mondayOf(t)), ci = comboInfo(), F = fitCfg(), live = F.live && gymSession(F.live);
  const tile = (icon, big, label) => `<div><b>${icon} ${big}</b><small>${label}</small></div>`;
  const next = D.trainingEvents.filter(e => e.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0];
  const nw = D.workouts.filter(x => !x.done && x.date >= t).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))[0];
  const gm = +F.goalMins || 0;
  return `<div class="rm-big"><div class="rm-ring">${ringHtml(gm ? w.mins / gm : w.planned ? w.done / w.planned : Math.min(1, w.mins / 180), TRAIN_COLOR, 'this week', fmtMins(w.mins) || '0m')}</div><span>${gm ? `${fmtMins(w.mins) || '0m'} of your ${fmtMins(gm)} goal` : 'trained this week'}</span></div>
    <div class="rm-btns">${live ? `<button type="button" class="btn primary big" data-rm="jump" data-v="gym">🏋️ Back to your workout</button>` : `<button type="button" class="btn primary big" data-fit="wmodeNew">▶ Start a workout</button>`}
      <button type="button" class="btn" data-rm="log">＋ Log a workout</button></div>
    ${ui.rmLog ? `<div class="rm-log"><button class="btn" data-fit="gymStart">🏋️ Gym session</button><button class="btn" data-act="new" data-kind="workout">🏃 Run, ride or other</button><button class="btn" data-rm="jump" data-v="sports">🏉 Team sport</button><button class="btn" data-rm="jump" data-v="prs">🏅 PR or test</button></div>` : ''}
    <div class="rm-stats">${tile(EMBER, w.ember.toLocaleString(), 'Ember')}${tile('✅', `${w.done}${w.planned > w.done ? '/' + w.planned : ''}`, 'sessions')}${tile('🔥', ci.combo, 'day streak')}</div>
    <div class="rm-lh">Coming up</div>
    ${nw ? `<button type="button" class="rm-next sm" style="--c:${TRAIN_COLOR}" data-act="edit" data-kind="workout" data-id="${nw.id}"><span class="rm-cd"><b>${nw.date === t ? '🏃' : diffDays(t, nw.date)}</b>${nw.date === t ? '' : `<small>day${diffDays(t, nw.date) === 1 ? '' : 's'}</small>`}</span><span class="rm-nt"><small>Next workout</small><b>${esc(nw.title || nw.sport || 'Workout')}</b><em>${rmWhen(nw.date)}${nw.time ? ' · ' + fmtTime(nw.time) : ''}</em></span></button>` : ''}
    ${next ? `<button type="button" class="rm-next" style="--c:${TEVENT_COLOR}" data-act="edit" data-kind="tevent" data-id="${next.id}"><span class="rm-cd"><b>${diffDays(t, next.date) || 'Today'}</b>${diffDays(t, next.date) ? `<small>day${diffDays(t, next.date) === 1 ? '' : 's'}</small>` : ''}</span><span class="rm-nt"><small>Next event</small><b>${esc(next.name)}</b><em>${fmtDate(next.date)}${next.goal ? ' · Goal: ' + esc(next.goal) : ''}</em></span></button>` : ''}
    ${!nw && !next ? '<p class="hnote">Nothing planned. Add a race, game or comp in Events and build a plan toward it.</p>' : ''}
    <button type="button" class="btn rm-add" data-act="new" data-kind="tevent">＋ Add an event</button>`;
}
function trPrs() {
  const open = ui.prBarOpen; ui.prBarOpen = false;
  const ath = athleticsPage().replace(/<button class="btn primary" data-prb="open">[^<]*<\/button>/, '');
  ui.prBarOpen = open;
  return `<div class="card"><div class="card-head"><h3>🏅 Log a PR</h3><span class="muted small-text">type an event, its result, Enter</span></div>${prBarHtml()}</div>
    ${ath}<h3 class="prsubh">Gym lifts</h3>${gymPage('progress')}`;
}
function trRuns() {
  return `<div class="rm-acts"><button class="btn primary" data-act="new" data-kind="workout">＋ Log a run, ride or other</button></div>
    ${typeof stravaCard === 'function' ? stravaCard() : ''}${recentWorkouts()}`;
}
function trBody() { return bodyTab() + trendCard(); }
function viewTrainHall() {
  // old links name a tab of the old Fitness page: open the matching section
  if (ui.bodyPage) { const m = { progress: 'prs', bests: 'prs', body: 'body', gym: 'gym', train: '', plan: 'events' }[ui.bodyPage]; ui.bodyPage = ''; if (m) { ui.rmSec = { ...(ui.rmSec || {}) }; ui.rmSec.training = { ...(ui.rmSec.training || {}), [m]: 1 }; ui.rmJump = m; } }
  if (ui.gymEdit && !ui.rmJump && !ui.rmGymSeen) { ui.rmGymSeen = ui.gymEdit; ui.rmJump = 'gym'; }
  if (!ui.gymEdit) ui.rmGymSeen = '';
  const t = today(), w = weekTotals(mondayOf(t)), F = fitCfg(), P = liftPRs(), nPr = Object.keys(P).length + Object.keys(myBests()).length;
  const ev = D.trainingEvents.filter(e => e.date >= t).sort((a, b) => a.date.localeCompare(b.date)), sp = D.workouts.filter(x => x.teamSport && x.date >= addDays(t, -30)).length;
  const runs = doneWorkouts().filter(x => !x.teamSport), lastGym = [...F.gym].sort((a, b) => b.date.localeCompare(a.date))[0];
  const chips = [];
  if (F.live && gymSession(F.live)) chips.push(['gym', '🏋️ A workout is still going']);
  const nxt = ev[0]; if (nxt && diffDays(t, nxt.date) <= 7) chips.push(['events', `🏁 ${esc(nxt.name)} ${relDays(diffDays(t, nxt.date)).toLowerCase()}`]);
  const secs = [
    rmSec('training', 'week', `${w.done} session${w.done === 1 ? '' : 's'} · ${fmtMins(w.mins) || '0m'}${w.planned > w.done ? ` · ${w.planned - w.done} still planned` : ''}`, () => trWeekCards()),
    rmSec('training', 'gym', F.live && gymSession(F.live) ? '<span class="hhot">A workout is going</span>' : lastGym ? `Last session ${rmWhen(lastGym.date)}: ${esc(lastGym.name)}` : 'Log sets, reps and weights', () => gymPage('train')),
    rmSec('training', 'prs', nPr ? `${nPr} best${nPr === 1 ? '' : 's'} logged` : 'Log a PR and see its rank', trPrs),
    rmSec('training', 'runs', runs.length ? `Last: ${esc(runs.sort((a, b) => b.date.localeCompare(a.date))[0].title || 'Workout')} ${rmWhen(runs[0].date)}` : 'Strava, Garmin or by hand', trRuns),
    rmSec('training', 'sports', sp ? `${sp} game${sp === 1 ? '' : 's'} or training${sp === 1 ? '' : 's'} in the last 30 days` : 'Games and team training', () => cdParts().sports),
    rmSec('training', 'events', nxt ? `${esc(nxt.name)} ${relDays(diffDays(t, nxt.date)).toLowerCase()}` : 'Races, games and comps to train for', () => trEventsCard()),
    rmSec('training', 'body', 'Body card, weight, heat map and your weekly goal', trBody),
  ];
  return rmPage('training', chips, trLeft(), secs);
}

// ---------- clicks ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-rm]'); if (!el) return;
  const v = view, k = el.dataset.rm;
  if (k === 'jump') { ui.rmLog = false; rmGo(el.dataset.rmv || (RM[v] ? v : 'training'), el.dataset.v); }
  else if (k === 'sec' && RM[v]) { const id = el.dataset.v; ui.rmSec = { ...(ui.rmSec || {}) }; ui.rmSec[v] = { ...(ui.rmSec[v] || {}), [id]: rmOpenOf(v, id) ? 0 : 1 }; render(); }
  else if (k === 'log') { ui.rmLog = !ui.rmLog; render(); }
});
// the study timer ticks on the Library page without redrawing everything
setInterval(() => { if (view !== 'study' || !D?.focus) return; const c = document.querySelector('.room .rm-clock'); if (c) c.textContent = focusClock(D.focus, focusElapsed(D.focus)); }, 1000);
