'use strict';
/* 2.127 (declutter C2 and C3): the Library and the Training hall are each ONE page now, in the style of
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

// ======================= the Notice Board (2.131, declutter C1) =======================
// Today, to-dos, the daily list and the calendar on one page, instead of a window with four tabs and
// the old Today and Calendar pages behind a ⋯ menu. The Today card on launch stays as the short version.
RM.today = { id: 'notice', e: '📜', n: 'Notice Board', sub: 'Today, to-dos, daily list and calendar', col: '#fab005',
  secs: [['day', '☀️', 'Today'], ['todo', '✅', 'To-dos'], ['daily', '🔁', 'Daily list', 'Daily'], ['cal', '📅', 'Calendar'], ['events', '⏰', 'Events & deadlines', 'Events'], ['classes', '🏫', 'Classes & timetable', 'Classes']], folded: ['events', 'classes'] };
// the Tavern (2.131, declutter C4): chats, friends, your house and Rankings (kept as it was) on one page
RM.friends = { id: 'tavern', e: '🍺', n: 'Tavern', sub: 'Friends, chats, your house and rankings', col: '#ff922b',
  secs: [['chats', '💬', 'Chats'], ['friends', '👥', 'Friends'], ['house', '🏰', 'House'], ['rank', '🏆', 'Rankings']], folded: [] };
// open a section without drawing (for old page names that arrive inside render)
function rmJumpSet(v, id) { ui.rmSec = { ...(ui.rmSec || {}) }; ui.rmSec[v] = { ...(ui.rmSec[v] || {}), [id]: 1 }; ui.rmJump = id; }

function ntLeft() {
  const t = today(), now = new Date(), h = now.getHours(), nowT = now.toTimeString().slice(0, 5);
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const todays = agenda(t, t), ck = todays.filter(e => e.checkable), dn = ck.filter(e => e.done).length;
  const mins = D.focusLogs.filter(l => l.date === t).reduce((a, l) => a + l.mins, 0), goal = +D.settings.dailyGoal || 60, s = studyStreak();
  const next = todays.find(e => e.time && e.time >= nowT && !e.done && e.kind !== 'todo');
  const tl = typeof termLine === 'function' ? termLine(t) : '';
  const edit = e => e.kind === 'feed' ? '' : `data-act="edit" data-kind="${e.kind === 'session' ? 'session' : e.kind}" data-id="${esc(e.id)}"`;
  const nx = next ? `<button type="button" class="rm-next" style="--c:${next.color}" ${edit(next)}><span class="rm-cd"><b>${fmtTime(next.time).replace(/\s?[ap]m$/i, '')}</b><small>${/pm$/i.test(fmtTime(next.time)) ? 'pm' : /am$/i.test(fmtTime(next.time)) ? 'am' : ''}</small></span><span class="rm-nt"><small>Next up · ${esc(next.tag || '')}</small><b>${esc(next.title)}</b><em>${esc(next.sub || '')}</em></span></button>`
    : `<p class="hnote nt-clear">${todays.length ? 'Nothing else with a time today.' : 'A clear day. Add a to-do or an event.'}</p>`;
  const study = D.focus ? `<button type="button" class="btn primary big" data-act="focusStop">■ Stop and log</button>` : `<button type="button" class="btn primary big" data-act="focusNew">▶ Start studying</button>`;
  const nA = nextOf(D.assessments, a => !a.done && a.date >= t), nE = nextOf(D.trainingEvents, e => e.date >= t);
  const nD = agenda(t, addDays(t, 366)).find(e => !e.done && (e.tag === 'Deadline' || e.kind === 'todo'));
  const up = (lbl, x, title, c, at) => { if (!x) return ''; const dd = diffDays(t, x.date);
    return `<button type="button" class="rm-next sm ${dd <= 2 ? 'soon' : ''}" style="--c:${c}" ${at}><span class="rm-cd"><b>${dd === 0 ? '!' : dd}</b><small>${dd === 0 ? 'today' : dd === 1 ? 'day' : 'days'}</small></span><span class="rm-nt"><small>${lbl}</small><b>${esc(title)}</b><em>${fmtDate(x.date)}${x.time ? ' · ' + fmtTime(x.time) : ''}</em></span></button>`; };
  const cls = typeof classNowCard === 'function' ? classNowCard() : '';
  return `<div class="rm-big nt-big"><small>${fullDate(t)}${tl ? ' · ' + esc(tl) : ''}</small><b class="nt-greet">${greet}${D.settings.name ? ', ' + esc(D.settings.name) : ''}</b><span>${todays.length ? `${todays.length} thing${todays.length === 1 ? '' : 's'} on today` : 'Nothing planned today'}</span></div>
    ${cls}${nx}
    <div class="rm-btns">${study}${addMenu(t)}</div>
    <div class="rm-stats"><div><b>${dn}/${ck.length}</b><small>ticked off</small></div><div><b>${fmtMins(mins) || '0m'}</b><small>of ${fmtMins(goal)} study</small></div><div><b>⚡ ${s}</b><small>day streak</small></div></div>
    <div class="rm-lh">Coming up</div>
    ${up('Next SAC or exam', nA, nA ? `${subj(nA.subjectId).name}: ${nA.title}` : '', nA ? subj(nA.subjectId).color : '', nA ? `data-act="edit" data-kind="assessment" data-id="${nA.id}"` : '')}
    ${up('Next deadline', nD, nD?.title, nD ? nD.color : '', nD ? edit(nD) : '')}
    ${up('Next race or event', nE, nE?.name, TEVENT_COLOR, nE ? `data-act="edit" data-kind="tevent" data-id="${nE.id}"` : '')}
    ${!nA && !nD && !nE ? '<p class="hnote">Nothing coming up. Add SACs, deadlines and events to see countdowns here.</p>' : ''}`;
}
// Today: the week strip and the picked day's timeline (the old Today page's middle)
function ntDay() {
  const t = today(); if (!ui.daySel) ui.daySel = t;
  const d = ui.daySel, isToday = d === t, items = agenda(d, d), wk = mondayOf(d);
  const dCheck = items.filter(e => e.checkable), dDone = dCheck.filter(e => e.done).length;
  const strip = Array.from({ length: 7 }, (_, i) => {
    const x = addDays(wk, i), list = agenda(x, x), dt = parseYmd(x), c = list.filter(e => e.checkable), n = c.filter(e => e.done).length;
    return `<button class="dpill ${x === d ? 'sel' : ''} ${x === t ? 'today' : ''}" data-act="daySel" data-date="${x}" title="${fullDate(x)}"><span class="dn">${DOW[dt.getDay()]} <b>${dt.getDate()}</b></span>
      <span class="dots">${list.slice(0, 6).map(e => `<i style="background:${e.color}"></i>`).join('')}</span><span class="dbar"><i style="width:${c.length ? n / c.length * 100 : 0}%"></i></span></button>`;
  }).join('');
  return `${typeof sundayRecap === 'function' ? sundayRecap() : ''}${typeof examEveCard === 'function' ? examEveCard() : ''}
    <div class="tweek"><div class="tweek-nav"><button class="btn small" data-act="dayNav" data-n="-7" title="Previous week">«</button><button class="btn small" data-act="dayNav" data-n="-1" title="Previous day">‹</button></div>
      <div class="daystrip">${strip}</div>
      <div class="tweek-nav"><button class="btn small" data-act="dayNav" data-n="1" title="Next day">›</button><button class="btn small" data-act="dayNav" data-n="7" title="Next week">»</button>${isToday ? '' : '<button class="btn small primary" data-act="dayNav" data-n="0">Today</button>'}</div></div>
    <div class="card tday"><div class="card-head"><h3>${isToday ? 'Today' : esc(fullDate(d))}</h3><span class="muted small-text">${isToday ? '' : relDays(diffDays(t, d)) + ' · '}${dDone}/${dCheck.length} done</span><span style="flex:1"></span>${addMenu(d)}</div>
      ${timelineHtml(items, { now: isToday, notes: true, empty: isToday ? 'Nothing on today. Press ＋ Add, or Q anywhere.' : 'Nothing planned for this day yet.' })}</div>`;
}
// To-dos: add box, filters, the list, and what's overdue (the to-do card's open view, minus the daily list, which has its own section)
const NT_TFILT = [['all', 'All'], ['today', 'Today'], ['week', '7 days'], ['nodate', 'No date'], ['high', 'High'], ['done', 'Done']];
function ntTodos() {
  const t = today(), f = NT_TFILT.some(x => x[0] === ui.todoFilter) ? ui.todoFilter : 'all', q = (ui.todoQ || '').toLowerCase();
  const list = D.todos.filter(x => todoMatches(x, f, t) && (!q || (x.text + ' ' + (x.notes || '') + ' ' + (x.list || '')).toLowerCase().includes(q))).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (+b.pri || 0) - (+a.pri || 0));
  const opts = (arr, v) => arr.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(lab)}</option>`; }).join('');
  const missed = agenda(addDays(t, -21), addDays(t, -1)).filter(e => e.checkable && !e.done && e.kind !== 'todo');
  return `<div class="card ttasks"><div class="catchips">${NT_TFILT.map(([k, l]) => `<button class="cchip ${f === k ? 'on' : ''}" data-todo="filter" data-v="${k}">${l}</button>`).join('')}<input type="text" id="todoQ" placeholder="Search" value="${esc(ui.todoQ || '')}" data-todo-search style="max-width:150px;margin-left:auto"></div>
    <form class="todo-add" data-form="todoAdd"><input type="text" name="text" placeholder="＋ Add a to-do and press Enter" maxlength="300" autocomplete="off">
      <input type="date" name="due" title="Due date (optional)" value="${f === 'today' ? t : ''}"><select name="list" title="List"><option value="">No list</option>${opts(todoLists(), ui.todoLastList || '')}</select>
      <select name="pri" title="Priority">${opts(TODO_PRI.map(([v, l]) => [v, l === 'None' ? 'Priority' : l]), f === 'high' ? '3' : '0')}</select><button class="btn primary">Add</button></form>
    ${list.length ? `<ul class="todo-list">${list.map(todoRow).join('')}</ul>` : `<div class="empty">${q ? 'No to-dos match that search.' : f === 'done' ? 'Nothing ticked off yet.' : 'Nothing here. Add a to-do above, or press Q anywhere.'}</div>`}
    ${f === 'done' && list.length ? '<button class="btn small" data-act="clearDone" style="margin-top:10px">Clear completed</button>' : ''}
    ${missed.length ? `<details class="overdue"><summary><b>⚠ ${missed.length} missed in the last 3 weeks</b> <span class="muted small-text">SACs, study and workouts not ticked off</span></summary>${listHtml(missed, '', { showDate: true, move: true })}</details>` : ''}</div>`;
}
function ntEvents() {
  return `<div class="card"><div class="card-head"><h3>Coming events and deadlines</h3><span style="flex:1"></span><button class="btn small primary" data-act="new" data-kind="event">＋ Add an event</button></div>${eventsListHtml('up')}</div>`;
}
function ntClasses() {
  const on = typeof schoolCfg === 'function' && schoolCfg().on;
  return `<div class="rm-acts"><button class="btn primary" data-act="editClasses">✏️ Classes &amp; calendars</button><button class="btn" data-act="new" data-kind="feed">＋ Connect a calendar</button></div>
    ${on && typeof clsAllCard === 'function' ? clsAllCard() : '<p class="hnote">Set up your timetable in Classes &amp; calendars to see each period here and rate your effort.</p>'}`;
}
function viewNotice() {
  const t = today(), open = D.todos.filter(x => !x.done), due = open.filter(x => x.due && x.due <= t), late = due.filter(x => x.due < t).length;
  const dys = typeof dyToday === 'function' ? dyToday(t) : [], dyN = dys.filter(h => dyDone(h, t)).length;
  const wk = agenda(t, addDays(t, 6)).filter(e => !e.done && e.kind !== 'todo'), sacs = wk.filter(e => e.kind === 'assessment');
  const ev = agenda(t, addDays(t, 30)).filter(e => e.kind === 'event' && !e.done), todays = agenda(t, t), ck = todays.filter(e => e.checkable);
  const chips = [];
  if (late) chips.push(['todo', `⚠ ${late} overdue to-do${late === 1 ? '' : 's'}`]);
  if (sacs.length) chips.push(['cal', `📝 ${sacs.length} SAC${sacs.length === 1 ? '' : 's'} this week`]);
  if (dys.length && dyN < dys.length) chips.push(['daily', `🔁 ${dys.length - dyN} daily left`]);
  const secs = [
    rmSec('today', 'day', `${ck.filter(e => e.done).length}/${ck.length} ticked off${todays.length ? ` · ${todays.length} thing${todays.length === 1 ? '' : 's'} on` : ''}`, ntDay),
    rmSec('today', 'todo', late ? `<span class="hhot">${late} overdue</span> · ${open.length} open` : due.length ? `${due.length} due today · ${open.length} open` : open.length ? `${open.length} open` : 'All done 🎉', ntTodos),
    rmSec('today', 'daily', !dyList().length ? 'Habits that repeat every day' : dys.length ? (dyN === dys.length ? 'All done today 🎉' : `${dyN} of ${dys.length} done today`) : 'Nothing set for today', () => typeof dyManageHtml === 'function' ? dyManageHtml() : ''),
    rmSec('today', 'cal', `${wk.length} thing${wk.length === 1 ? '' : 's'} in the next 7 days`, () => `<div class="nt-cal">${viewCalendar()}</div>`),
    rmSec('today', 'events', ev.length ? `${ev.length} in the next 30 days` : 'Your own events and deadlines', ntEvents),
    rmSec('today', 'classes', typeof schoolCfg === 'function' && schoolCfg().on ? 'Today\'s periods and effort ratings' : 'Timetable and connected calendars', ntClasses),
  ];
  return rmPage('today', chips, ntLeft(), secs);
}

// ======================= the Tavern =======================
function tvLeft() {
  const signed = typeof acct === 'object' && acct.signedIn, rows = bwTry(() => allFriendRows().filter(f => f.user), []);
  const st = rows.map(f => [f, bwTry(() => friendStatus(f), { on: false, txt: '' })]).sort((a, b) => b[1].on - a[1].on), on = st.filter(x => x[1].on).length;
  const cs = bwTry(() => shownChats(), []) || [], un = cs.reduce((s, c) => s + (+c.unread || 0), 0);
  const me = bwTry(() => myBoardRow(), null);
  const who = `<div class="rm-big tv-me">${me ? safeBadge(me.av, 96) : ''}<b class="nt-greet">${esc(D.settings.name || 'You')}</b><span>${signed ? atU(acct.username) : typeof acct === 'object' && acct.configured ? 'Not logged in' : 'Just you for now'}</span></div>`;
  if (typeof acct === 'object' && acct.configured && !signed) return `${who}<p class="hnote">Log in to add friends, chat and fight with your house.</p>${bwTry(accountCard, '')}`;
  const list = st.slice(0, 8).map(([f, s]) => `<button type="button" class="tv-fr" ${signed ? `data-chat="dm" data-u="${esc(f.user)}"` : ''} title="Message ${esc(f.name || f.user)}"><i class="bwon ${s.on ? 'on' : ''}"></i><b>${esc(f.name || f.user)}</b><small>${esc(s.txt || '')}</small></button>`).join('');
  return `${who}
    <div class="rm-btns"><button type="button" class="btn primary big" data-chat="new">✏️ New chat</button><button type="button" class="btn" data-rm="jump" data-v="friends">👥 Find friends</button></div>
    <div class="rm-stats"><div><b>${on}</b><small>online now</small></div><div><b>${rows.length}</b><small>friend${rows.length === 1 ? '' : 's'}</small></div><div><b>${un}</b><small>unread</small></div></div>
    ${tvHouseMini()}
    <div class="rm-lh">Friends</div>
    ${list || '<p class="hnote">No friends yet. Search for a name or school email in Friends, or send your invite link.</p>'}`;
}
// the house in one card: this week's boss and how far down it is
function tvHouseMini() {
  if (typeof hsState !== 'function' || (typeof plannerOnly === 'function' && plannerOnly())) return '';
  const st = hsState(); if (!st.id) return `<button type="button" class="rm-next sm" style="--c:#845ef7" data-shell="travel" data-v="house"><span class="rm-cd"><b>🏰</b></span><span class="rm-nt"><small>Your house</small><b>Join your house</b><em>Your study and workouts hit a weekly boss</em></span></button>`;
  const rest = bwTry(() => bossWeek() === 'rest', false), wk = mondayOf(today()), b = bwTry(() => hsBoss(wk), null), f = bwTry(() => hsFight(st.id), null);
  if (rest || !b || !f) return `<button type="button" class="rm-next sm" style="--c:#845ef7" data-shell="travel" data-v="house"><span class="rm-cd"><b>🌴</b></span><span class="rm-nt"><small>Your house</small><b>The boss is resting</b><em>Fly to the house fortress</em></span></button>`;
  const pct = Math.min(100, Math.round(f.dealt / f.hp * 100));
  return `<button type="button" class="rm-next tv-boss" style="--c:#fa5252" data-shell="travel" data-v="boss"><span class="rm-cd"><b>${b.e}</b></span><span class="rm-nt"><small>This week's boss · ${pct}% down</small><b>${esc(hsBossName(b))}</b><em>${f.dead ? 'Defeated 🎉' : '⚔ Fight it'}</em><i class="tv-hp"><u style="width:${100 - pct}%"></u></i></span></button>`;
}
function tvChats() {
  if (typeof ONLINE !== 'undefined' && ONLINE) return '<p class="hnote">Chats live in the PC app.</p>';
  const c = typeof viewChats === 'function' ? viewChats(true) : '';
  return c ? `<div class="social-chats tv-chats">${c}</div>` : '<p class="hnote">Log in to chat with your friends.</p>';
}
function tvFriends() {
  const n = friendsCount(), signed = typeof acct === 'object' && acct.signedIn;
  return `<div class="hduo"><div class="card"><div class="card-head"><h3>Friends</h3>${n ? `<span class="muted small-text">${n}</span>` : ''}<span style="flex:1"></span>${typeof onlineSummary === 'function' ? onlineSummary() : ''}</div>
      ${signed ? friendSearchHtml().replace('<h3>👥 Friends', '<h3 hidden>').replace('class="friendbox"', 'class="friendbox flat"') : ''}
      ${friendSuggestHtml()}
      <details class="codes"><summary>${signed ? 'Friends without an account? Swap friend codes' : 'Swap friend codes (no account needed)'}</summary>${boardSetupHtml().replace('<h3>👥 Friends</h3>', '')}</details></div>
    <div class="stack">${typeof inviteCard === 'function' ? inviteCard() : ''}</div></div>
    ${friendCards() || '<p class="hnote">No friends yet. Search for a name or school email above, or send your invite link.</p>'}`;
}
function tvHouse() {
  if (typeof plannerOnly === 'function' && plannerOnly()) return '<p class="hnote">Houses are for Westbourne students. Solis is in planner-only mode on this computer (Settings, Account).</p>';
  const st = hsState();
  if (!st.id) return `<div class="rm-acts"><button class="btn primary" data-shell="travel" data-v="house">🏰 Find your house</button><span class="hnote">Houses share a fortress and fight a boss each week.</span></div>`;
  hsLoad();
  const h = hsHouse(st.id), wk = mondayOf(today()), b = hsBoss(wk), f = hsFight(st.id), rest = bossWeek(wk) === 'rest';
  const all = HS_HOUSES.map(x => ({ x, f: hsFight(x.id) })).sort((a, b) => b.f.dealt / b.f.hp - a.f.dealt / a.f.hp || b.f.dealt - a.f.dealt);
  const medal = i => ['🥇', '🥈', '🥉'][i] || `${i + 1}.`;
  let visit = '';
  if (typeof hxIsleOn === 'function' && hxIsleOn()) { hxIsleList(); const L = (HX_ISLE.list || []).filter(r => !r.me);
    visit = `<div class="card"><div class="card-head"><h3>Visit a housemate's island</h3></div><div class="bw-list">${L.length ? L.map(r => `<div class="bw-it" data-hx="visit" data-v="${esc(r.uid)}"><span class="bw-l">🏝️ ${esc(r.n || 'Housemate')}</span><span class="bw-r">${r.ut ? 'updated ' + fmtDate(r.ut.slice(0, 10)) : ''}</span></div>`).join('') : `<p class="hnote">${HX_ISLE.list ? 'No housemates have shared an island yet.' : 'Finding your housemates\' islands…'}</p>`}</div></div>`; }
  return `<div class="rm-acts"><button class="btn primary" data-shell="travel" data-v="${rest ? 'house' : 'boss'}">${rest ? '🏰 House fortress' : `⚔ Fight ${esc(hsBossName(b))}`}</button>${rest ? '' : '<button class="btn" data-shell="travel" data-v="house">🏰 House fortress</button>'}<span class="hnote">${typeof hsCrest === 'function' ? hsCrest(h, 16) : h.e} ${esc(h.name)} · ${st.wins} boss${st.wins === 1 ? '' : 'es'} beaten${st.mvp ? ` · ${st.mvp}× MVP` : ''}</span></div>
    ${rest ? '<p class="hnote">School holidays: the Warband is resting.</p>' : `<div class="card tv-bosscard"><div class="card-head"><h3>${b.e} ${esc(hsBossName(b))}</h3><span class="muted small-text">every hit goes on the house's weekly bar</span></div>${hsBar(f)}</div>`}
    <div class="hduo"><div class="card"><div class="card-head"><h3>${esc(h.name)} this week</h3></div><ol class="hslist">${f.rows.slice(0, 10).map((x, i) => `<li class="${x.me ? 'me' : ''}"><span class="hsm">${medal(i)}</span><span>${x.me ? 'You' : esc(x.name)}</span><b>${(x.d || 0).toLocaleString()}</b></li>`).join('')}</ol></div>
      <div class="card"><div class="card-head"><h3>House ranking</h3></div><ol class="hsrank">${all.map(({ x, f }) => `<li class="${x.id === st.id ? 'me' : ''}"><span class="hsdot" style="background:${x.col}"></span><b>${x.e} ${x.name}</b><span class="muted small-text">${f.rows.length} player${f.rows.length === 1 ? '' : 's'}</span><span>${f.dead ? '☠️ ' : ''}${Math.min(100, Math.round(f.dealt / f.hp * 100))}%</span></li>`).join('')}</ol></div></div>
    ${visit}`;
}
// Rankings stays exactly as the Tavern's Rankings tab had it (Eli: keep rankings where they are)
function tvRank() {
  if (typeof acctLoaded !== 'undefined' && !acctLoaded && typeof loadAccount === 'function') loadAccount().then(() => { if (view === 'friends') render(); });
  return `${typeof acct === 'object' && acct.configured && !acct.signedIn && typeof accountCard === 'function' ? bwTry(accountCard, '') : ''}${bwTry(() => myWeekCard(), '')}${bwTry(() => viewBoard(), '<p class="hnote">Couldn\'t load the leaderboard.</p>')}
    <p class="hnote">Resets every Monday. The boss damage ranking is on the boss island.</p>`;
}
function viewTavern() {
  if (typeof ONLINE !== 'undefined' && ONLINE) return '<div class="card"><p>Friends live in the PC app. Open Solis on your computer to see them.</p></div>';
  if (typeof acctLoaded !== 'undefined' && !acctLoaded && typeof loadAccount === 'function') loadAccount().then(() => { if (view === 'friends') render(); });
  const rows = bwTry(() => allFriendRows().filter(f => f.user), []), on = rows.filter(f => bwTry(() => friendStatus(f).on, false)).length;
  const cs = bwTry(() => shownChats(), []) || [], un = cs.reduce((s, c) => s + (+c.unread || 0), 0), n = bwTry(() => friendsCount(), 0);
  const st = typeof hsState === 'function' ? hsState() : {}, hb = st.id ? bwTry(() => hsBoss(mondayOf(today())), null) : null, rest = bwTry(() => bossWeek() === 'rest', false);
  const sc = bwTry(() => overallScores(thisWeekRows()), []), mi = sc.findIndex(r => r.me);
  const chips = [];
  if (un) chips.push(['chats', `💬 ${un} unread`]);
  if (on) chips.push(['friends', `🟢 ${on} online`]);
  const secs = [
    rmSec('friends', 'chats', un ? `<span class="hhot">${un} unread</span> · ${cs.length} chat${cs.length === 1 ? '' : 's'}` : cs.length ? `${cs.length} chat${cs.length === 1 ? '' : 's'}` : 'Message friends and groups', tvChats),
    rmSec('friends', 'friends', n ? `${n} friend${n === 1 ? '' : 's'}${on ? ` · ${on} online` : ''}` : 'Find friends by name or school email', tvFriends),
    rmSec('friends', 'house', typeof plannerOnly === 'function' && plannerOnly() ? 'For Westbourne students' : !st.id ? 'Not in a house yet' : rest ? 'Rest week' : hb ? `This week: ${hb.e} ${esc(hsBossName(hb))}` : 'Your house', tvHouse),
    rmSec('friends', 'rank', sc.length > 1 && mi >= 0 ? `You're #${mi + 1} of ${sc.length} this week` : 'This week\'s leaderboard', tvRank),
  ];
  return rmPage('friends', chips, tvLeft(), secs);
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
