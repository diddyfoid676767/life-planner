// 2.125 the Library and the Training hall as one full-screen page each (declutter C2 and C3), like the 2.113 Hall.
// Usage: build the app into DIR/LifePlanner (go build -tags noseed) with a planner in DIR/data, then: node test/e2e/rooms2125.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47925' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: SH ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  await p.goto('http://127.0.0.1:47925/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; document.querySelectorAll('dialog[open]').forEach(d => d.close()); });
  const shot = async n => { if (SH) { await p.evaluate(() => { document.getElementById('knlv')?.remove(); document.querySelectorAll('.toast, #toasts > *').forEach(x => x.remove()); }); await p.screenshot({ path: `${SH}/${n}.png` }); } };
  // a planner with a few weeks of study, SACs with results, workouts, gym sessions and PRs
  await p.evaluate(() => {
    const t = today(), s = D.subjects.length ? D.subjects : (D.subjects = [{ id: 's1', name: 'Biology', color: '#40c057' }, { id: 's2', name: 'Methods', color: '#4dabf7' }]);
    for (let i = 0; i < 40; i++) { const d = addDays(t, -i); if (i % 3 === 2) continue; D.focusLogs.push({ id: 'fl' + i, date: d, subjectId: s[i % s.length].id, mins: 25 + (i * 17) % 70, start: new Date(d + 'T' + String(15 + i % 6).padStart(2, '0') + ':10').getTime(), end: '17:00' }); }
    D.assessments = D.assessments.filter(a => a.date < addDays(t, -60) || a.date > t);
    D.assessments.push({ id: 'a1', subjectId: s[0].id, title: 'SAC 3: Immunity', type: 'SAC', date: addDays(t, 2), time: '09:00' }, { id: 'a2', subjectId: s[1 % s.length].id, title: 'Application task', type: 'SAC', date: addDays(t, 9) },
      { id: 'a3', subjectId: s[1 % s.length].id, title: 'Exam 1 (tech-free)', type: 'Exam', date: addDays(t, 20), time: '09:00' }, { id: 'a4', subjectId: s[0].id, title: 'SAC 2: Enzymes', type: 'SAC', date: addDays(t, -12), score: '42/50', weight: '25%' },
      { id: 'a5', subjectId: s[2 % s.length].id, title: 'Essay', type: 'SAC', date: addDays(t, -20), score: '78%' }, { id: 'a6', subjectId: s[3 % s.length].id, title: 'Test 2', type: 'SAC', date: addDays(t, -5) });
    for (let i = 0; i < 14; i++) if (i % 2 === 0) D.workouts.push({ id: 'w' + i, title: ['Easy run', 'Gym: upper', 'Footy training', 'Tempo run'][i % 4], sport: 'Run', date: addDays(t, -i), duration: 40 + i * 3, distance: i % 4 === 0 ? 6 + i / 2 : '', intensity: 'Moderate', done: true });
    D.workouts.push({ id: 'wp', title: 'Long run', sport: 'Run', date: addDays(t, 1), time: '07:00', duration: 60, done: false });
    D.workouts.push({ id: 'ts1', title: 'Football (AFL) game', sport: 'Team sport', teamSport: 'afl', date: addDays(t, -3), duration: 80, intensity: 'Hard', done: true });
    D.trainingEvents.push({ id: 'te1', name: 'Zatopek 10k', date: addDays(t, 18), sport: 'Run', goal: 'Under 40 min' });
    const F = fitCfg(); F.gym.push({ id: 'g1', date: addDays(t, -2), name: 'Upper A', mins: 60, ex: [{ x: 'bench', sets: [{ w: 70, r: 5 }, { w: 72.5, r: 4 }] }, { x: 'ohp', sets: [{ w: 42.5, r: 6 }] }] }, { id: 'g2', date: addDays(t, -9), name: 'Upper A', mins: 55, ex: [{ x: 'bench', sets: [{ w: 67.5, r: 5 }] }] });
    D.arena.pbs = [...(D.arena.pbs || []), { id: 'p1', test: 'tt5k', value: 1210, date: addDays(t, -30) }, { id: 'p2', test: 'tt5k', value: 1175, date: addDays(t, -6) }];
    save();
  });

  // 1. the Library building opens one page, not a window with tabs
  await p.evaluate(() => bwOpen('library')); await sleep(900);
  ok(await p.evaluate(() => view === 'study' && !!document.querySelector('.hall.room-library') && !document.querySelector('.bw')), '1. the Library opens as one page');
  const box = await p.evaluate(() => { const r = document.querySelector('.content').getBoundingClientRect(); return { w: r.width, h: r.height }; });
  ok(box.w > 1380 && box.h > 850, `1b. it fills the screen (${Math.round(box.w)} x ${Math.round(box.h)})`);
  ok(await p.evaluate(() => ['week', 'sacs', 'grades', 'trends', 'term', 'subj'].every(id => document.getElementById('rsec-' + id))), '1c. every Library section is on the one page');
  ok(await p.evaluate(() => ['week', 'sacs', 'grades', 'trends'].every(id => document.querySelector(`#rsec-${id} .hsec-b`)) && !document.querySelector('#rsec-term .hsec-b')), '1d. everyday sections open, Term goals and Subjects folded');
  ok(await p.evaluate(() => !!document.querySelector('.rm-l [data-act="focusNew"]') && document.querySelectorAll('.rm-l .rm-next').length >= 2), '1e. the timer and the coming SACs are on the left');
  ok(await p.evaluate(() => [...document.querySelectorAll('.hall-chip')].some(c => /SAC/.test(c.textContent)) && [...document.querySelectorAll('.hall-chip')].some(c => /result/.test(c.textContent))), '1f. header chips flag a SAC this week and a missing result');
  ok(await p.evaluate(() => !!document.querySelector('#rsec-grades [data-mwopen]') && !!document.querySelector('#rsec-grades .cdscores:not(.mini)')), '1g. grades has the import and the SAC scores');
  await shot('library-top');
  await p.click('.hall-nav [data-v="grades"]'); await sleep(900);
  ok(await p.evaluate(() => { const el = document.getElementById('rsec-grades'), c = document.querySelector('.room .hall-r'); return Math.abs(el.offsetTop - c.scrollTop) < 80; }), '1h. the jump bar scrolls to a section');
  await shot('library-grades');
  await p.click('#rsec-term .hsec-h'); await sleep(300);
  ok(await p.evaluate(() => !!document.querySelector('#rsec-term .hsec-b')), '1i. a folded section opens with a click');
  // 2. the timer runs on the page and ticks without a full redraw
  await p.evaluate(() => { D.focus = { subjectId: D.subjects[0].id, sessionId: '', startedAt: Date.now() - 65000, pausedAt: 0, pausedMs: 0 }; render(); document.getElementById('focusFull')?.remove(); }); await sleep(1300);
  const c1 = await p.evaluate(() => document.querySelector('.rm-clock')?.textContent); await sleep(2100);
  const c2 = await p.evaluate(() => document.querySelector('.rm-clock')?.textContent);
  ok(c1 && c2 && c1 !== c2, `2. the study clock ticks on the Library page (${c1} → ${c2})`);
  await p.evaluate(() => { D.focus = null; save(); render(); });
  // 3. the old Study links land on the Library page
  await p.evaluate(() => { view = 'islands'; render(); view = 'study'; render(); }); await sleep(300);
  ok(await p.evaluate(() => !!document.querySelector('.room-library')), '3. the old study page name opens the Library page');

  // 4. the Training hall
  await p.evaluate(() => bwOpen('training')); await sleep(900);
  ok(await p.evaluate(() => view === 'training' && !!document.querySelector('.hall.room-training')), '4. the Training hall opens as one page');
  ok(await p.evaluate(() => ['week', 'gym', 'prs', 'runs', 'sports', 'events', 'body'].every(id => document.getElementById('rsec-' + id))), '4b. every Training section is on the one page');
  ok(await p.evaluate(() => !!document.querySelector('#rsec-week .weekboard') && !!document.querySelector('#rsec-prs #prbQ') && !!document.querySelector('#rsec-sports #cdSport') && !document.querySelector('#rsec-body .hsec-b')), '4c. week board, PR bar and sports log are there, Health folded');
  await shot('training-top');
  await p.click('.rm-l [data-rm="log"]'); await sleep(300);
  ok(await p.evaluate(() => document.querySelectorAll('.rm-log .btn').length === 4), '4d. Log a workout offers gym, run, team sport and PR');
  await p.click('.rm-log [data-v="prs"]'); await sleep(900);
  ok(await p.evaluate(() => { const el = document.getElementById('rsec-prs'), c = document.querySelector('.room .hall-r'); return Math.abs(el.offsetTop - c.scrollTop) < 80; }), '4e. PR or test jumps to the PRs section');
  await shot('training-prs');
  await p.evaluate(() => { view = 'training'; ui.bodyPage = 'body'; render(); }); await sleep(900);
  ok(await p.evaluate(() => !!document.querySelector('#rsec-body .hsec-b')), '4f. an old link to the Body tab opens Health & body');
  await shot('training-body');

  // 5. the Hall keeps one copy: grades moved to the Library, PRs to the Training hall
  await p.evaluate(() => bwOpen('hall')); await sleep(1500);
  await p.evaluate(() => { hallGo('rec'); }); await sleep(600);
  ok(await p.evaluate(() => !document.querySelector('#hsec-rec #prbQ') && !!document.querySelector('#hsec-rec [data-shell="bw"][data-v="training"]') && !!document.querySelector('#hsec-rec [data-shell="bw"][data-v="library"]')), '5. Hall Records is a short summary that links to the two pages');
  await p.evaluate(() => { hallGo('grades'); }); await sleep(600);
  ok(await p.evaluate(() => !document.querySelector('#hsec-grades .hsec-b')?.innerHTML.includes('🎓 Grades')), '5b. the Hall no longer shows a second grades card');
  await shot('hall-records');
  ok(!errs.length, '6. no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
