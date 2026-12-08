// 2.131 the Notice Board and the Tavern as one full-screen page each (declutter C1 and C4), like the 2.127 Library.
// Usage: build the app into DIR/LifePlanner (go build -tags noseed) with a planner in DIR/data, then: node test/e2e/rooms2131.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47928' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: SH ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  // a signed-in account with three friends, two chats and housemates, all faked here (no friends server in tests)
  const now = Date.now(), wk = (() => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); })();
  const prof = (u, d, mins, work, st, hs) => ({ username: u, display: d, updated_at: new Date(now - 60000).toISOString(), hs, stats: { week: wk, study: { mins, streak: 4, trees: 9 }, work: { mins: work }, st, hs } });
  const people = [prof('sam', 'Sam', 340, 120, { t: now - 60000, s: 'Methods', at: now - 25 * 60000 }, { h: 'flinders', wk, d: 820, e: 400, a: 900, m: 41, b: 30 }), prof('mia', 'Mia', 210, 300, { t: now - 120000 }, { h: 'flinders', wk, d: 610, e: 350, a: 700, m: 35, b: 44 }), prof('jack', 'Jack', 95, 60, { t: now - 3 * 3600e3 }, { h: 'pascoe', wk, d: 300, e: 200, a: 400, m: 20, b: 25 })];
  const chats = [{ id: 'c1', is_group: false, unread: 2, members: [{ u: 'eli' }, { u: 'sam', d: 'Sam' }], last: { id: 5, body: 'you doing the methods SAC prep tonight?', at: new Date(now - 600000).toISOString(), u: 'sam' } },
    { id: 'c2', is_group: true, name: 'Year 12 study', unread: 0, members: [{ u: 'eli' }, { u: 'mia', d: 'Mia' }, { u: 'jack', d: 'Jack' }], last: { id: 9, body: 'library at 4?', at: new Date(now - 7200e3).toISOString(), u: 'mia' } }];
  await p.route('**/api/account', r => r.request().method() === 'GET' ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ configured: true, signedIn: true, username: 'eli', name: 'Eli' }) }) : r.fulfill({ contentType: 'application/json', body: '{}' }));
  await p.route('**/api/account/**', r => { const u = r.request().url(); r.fulfill({ contentType: 'application/json', body: JSON.stringify(/people\?(u|houseweek)=/.test(u) ? people : []) }); });
  await p.route('**/api/chat**', r => { let fn = ''; try { fn = JSON.parse(r.request().postData() || '{}').fn; } catch { } r.fulfill({ contentType: 'application/json', body: JSON.stringify(r.request().method() === 'GET' ? [{ id: 1, body: 'you doing the methods SAC prep tonight?', created_at: new Date(now - 600000).toISOString(), p: { username: 'sam' } }, { id: 2, body: 'yeah, library after school', created_at: new Date(now - 300000).toISOString(), p: { username: 'eli' } }] : { result: fn === 'my_chats' ? chats : [] }) }); });
  await p.goto('http://127.0.0.1:47928/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.welcomed = true; document.querySelectorAll('dialog[open]').forEach(d => d.close()); });
  const shot = async n => { if (SH) { await p.evaluate(() => { document.getElementById('knlv')?.remove(); document.querySelectorAll('.toast, #toasts > *').forEach(x => x.remove()); }); await p.screenshot({ path: `${SH}/${n}.png` }); } };
  // a planner with today's lessons, to-dos (one overdue), daily habits, SACs and events
  await p.evaluate(() => {
    const t = today(), s = D.subjects.length ? D.subjects : (D.subjects = [{ id: 's1', name: 'Biology', color: '#40c057' }, { id: 's2', name: 'Methods', color: '#4dabf7' }]);
    D.settings.name = 'Eli'; D.friendsU = ['sam', 'mia', 'jack']; D.house = { id: 'flinders', since: t, rev: {}, seen: {}, wins: 3, mvp: 1 };
    D.todos = [{ id: 't1', text: 'Finish Methods worksheet 4', due: t, list: 'School', pri: 2, done: false }, { id: 't2', text: 'Email Ms Hart about the SAC extension', due: addDays(t, -1), done: false, pri: 3 },
      { id: 't3', text: 'Buy new running shoes', due: addDays(t, 3), list: 'Personal', done: false }, { id: 't4', text: 'Print the Biology practice exam', due: '', done: false }, { id: 't5', text: 'Pack gym bag', due: t, done: true, doneAt: t }];
    D.dailies = [{ id: 'd1', text: 'Stretch 10 min', dow: [0, 1, 2, 3, 4, 5, 6], created: addDays(t, -20), done: { [addDays(t, -1)]: 1, [addDays(t, -2)]: 1, [t]: 1 } }, { id: 'd2', text: 'Read 20 pages', dow: [0, 1, 2, 3, 4, 5, 6], time: '21:00', created: addDays(t, -20), done: { [addDays(t, -1)]: 1 } }, { id: 'd3', text: 'Flashcards: Biology', dow: [1, 2, 3, 4, 5], created: addDays(t, -10), done: {} }];
    D.events.push({ id: 'e1', title: 'Footy training', date: t, time: '17:30', endTime: '19:00', category: 'Sport', repeat: 'none' }, { id: 'e2', title: 'Study group', date: t, time: '16:00', category: 'Personal', repeat: 'none' },
      { id: 'e3', title: 'Chemistry report due', date: addDays(t, 4), category: 'Deadline', repeat: 'none' }, { id: 'e4', title: 'Dentist', date: addDays(t, 6), time: '10:30', category: 'Personal', repeat: 'none' });
    D.sessions.push({ id: 'ss1', subjectId: s[0].id, date: t, time: '20:00', duration: 45, topic: 'Immunity' });
    D.assessments = D.assessments.filter(a => a.date < addDays(t, -60) || a.date > addDays(t, 40));
    D.assessments.push({ id: 'a1', subjectId: s[0].id, title: 'SAC 3: Immunity', type: 'SAC', date: addDays(t, 2), time: '09:00' }, { id: 'a2', subjectId: s[1 % s.length].id, title: 'Application task', type: 'SAC', date: addDays(t, 9) });
    D.trainingEvents.push({ id: 'te1', name: 'Zatopek 10k', date: addDays(t, 18), sport: 'Run', goal: 'Under 40 min' });
    D.focusLogs.push({ id: 'fl1', date: t, subjectId: s[0].id, mins: 35, start: Date.now() - 3 * 3600e3, end: '15:00' });
    save();
  });
  await p.evaluate(async () => { await loadAccount(); await refreshFriends(true); await refreshChats(true); if (typeof hsLoad === 'function') await hsLoad(true); });

  // 1. the Notice Board opens one page, not a window with tabs
  await p.evaluate(() => bwOpen('notice')); await sleep(900);
  ok(await p.evaluate(() => view === 'today' && !!document.querySelector('.hall.room-notice') && !document.querySelector('.bw')), '1. the Notice Board opens as one page');
  const box = await p.evaluate(() => { const r = document.querySelector('.content').getBoundingClientRect(); return { w: r.width, h: r.height }; });
  ok(box.w > 1380 && box.h > 850, `1b. it fills the screen (${Math.round(box.w)} x ${Math.round(box.h)})`);
  ok(await p.evaluate(() => ['day', 'todo', 'daily', 'cal', 'events', 'classes'].every(id => document.getElementById('rsec-' + id))), '1c. every Notice Board section is on the one page');
  ok(await p.evaluate(() => ['day', 'todo', 'daily', 'cal'].every(id => document.querySelector(`#rsec-${id} .hsec-b`)) && !document.querySelector('#rsec-events .hsec-b') && !document.querySelector('#rsec-classes .hsec-b')), '1d. everyday sections open, Events and Classes folded');
  ok(await p.evaluate(() => !!document.querySelector('.rm-l [data-act="focusNew"]') && document.querySelectorAll('.rm-l .rm-next').length >= 2), '1e. next up, study and what is coming are on the left');
  ok(await p.evaluate(() => [...document.querySelectorAll('.hall-chip')].some(c => /overdue/.test(c.textContent)) && [...document.querySelectorAll('.hall-chip')].some(c => /daily left/.test(c.textContent))), '1f. header chips flag an overdue to-do and the daily list');
  ok(await p.evaluate(() => document.querySelectorAll('#rsec-todo .todo-item').length === 4 && document.querySelectorAll('#rsec-daily .dy-item').length === 3 && !!document.querySelector('#rsec-cal .cal')), '1g. to-dos, daily list and the month calendar are all there');
  await shot('notice-top');
  // 2. adding and ticking a to-do on the page
  await p.fill('#rsec-todo [data-form="todoAdd"] input[name=text]', 'Return library books'); await p.press('#rsec-todo [data-form="todoAdd"] input[name=text]', 'Enter'); await sleep(400);
  ok(await p.evaluate(() => D.todos.some(x => x.text === 'Return library books') && [...document.querySelectorAll('#rsec-todo .todo-item')].some(li => /library books/.test(li.textContent))), '2. a to-do added on the page shows straight away');
  await p.click('#rsec-daily .dy-item:not(.done) input[data-dy="tick"]'); await sleep(400);
  ok(await p.evaluate(() => D.dailies.filter(h => h.done[today()]).length === 2), '2b. ticking a daily habit works');
  await p.click('.hall-nav [data-v="cal"]'); await sleep(900);
  ok(await p.evaluate(() => { const el = document.getElementById('rsec-cal'), c = document.querySelector('.room .hall-r'); return Math.abs(el.offsetTop - c.scrollTop) < 80; }), '2c. the jump bar scrolls to the calendar');
  await shot('notice-calendar');
  // 3. old page names land on the right section
  await p.evaluate(() => { view = 'islands'; render(); view = 'calendar'; render(); }); await sleep(900);
  ok(await p.evaluate(() => view === 'today' && !!document.querySelector('.room-notice')), '3. the old calendar page name opens the Notice Board');
  await p.evaluate(() => bwOpen('notice', 'todo')); await sleep(1500);
  ok(await p.evaluate(() => { const el = document.getElementById('rsec-todo'), c = document.querySelector('.room .hall-r'); return Math.abs(el.offsetTop - c.scrollTop) < 80; }), '3b. an old link to the To-dos tab jumps to To-dos');

  // 4. the Tavern
  await p.evaluate(() => bwOpen('tavern')); await sleep(1200);
  ok(await p.evaluate(() => view === 'friends' && !!document.querySelector('.hall.room-tavern')), '4. the Tavern opens as one page');
  ok(await p.evaluate(() => ['chats', 'friends', 'house', 'rank'].every(id => document.querySelector(`#rsec-${id} .hsec-b`))), '4b. chats, friends, house and rankings are on the one page');
  ok(await p.evaluate(() => document.querySelectorAll('#rsec-chats .chatlist li').length === 2 && document.querySelectorAll('#rsec-friends .fcard').length === 3), '4c. the chats and friends are listed');
  ok(await p.evaluate(() => !!document.querySelector('#rsec-rank .board .podium') && !!document.querySelector('#rsec-rank .fme')), '4d. Rankings shows the same leaderboard as before');
  ok(await p.evaluate(() => !!document.querySelector('#rsec-house .hsbar') && document.querySelectorAll('#rsec-house .hsrank li').length === 6), '4e. the house section has the boss bar and the house ranking');
  ok(await p.evaluate(() => [...document.querySelectorAll('.hall-chip')].some(c => /unread/.test(c.textContent)) && document.querySelectorAll('.rm-l .tv-fr').length === 3), '4f. unread chats are flagged and friends are on the left');
  await shot('tavern-top');
  await p.click('#rsec-chats .chatlist li[data-id="c1"]'); await sleep(900);
  ok(await p.evaluate(() => document.querySelectorAll('#rsec-chats .chatmsg').length === 2), '4g. a chat opens inside the Chats section');
  await shot('tavern-chat');
  await p.click('.hall-nav [data-v="rank"]'); await sleep(900);
  await shot('tavern-rank');
  await p.click('.hall-nav [data-v="house"]'); await sleep(900);
  await shot('tavern-house');
  // 5. old Rankings links land on the Tavern's Rankings section
  await p.evaluate(() => { view = 'islands'; render(); view = 'board'; render(); }); await sleep(1800);
  ok(await p.evaluate(() => { const el = document.getElementById('rsec-rank'), c = document.querySelector('.room .hall-r'); return view === 'friends' && Math.abs(el.offsetTop - c.scrollTop) < 80; }), '5. the old leaderboard page opens the Tavern at Rankings');
  ok(!errs.length, '6. no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
