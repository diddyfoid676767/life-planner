// 2.107: the Plaza (roadmap stage 7): travel there, podium statues of the week's top three, Everyone rankings,
// a duel against a friend's character played out on the duel ring, and a portal to a friend's island and back.
// Usage: build the app into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/plaza2107.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47941' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const until = async (fn, arg, n = 60) => { for (let i = 0; i < n; i++) { if (await p.evaluate(fn, arg)) return true; await sleep(250); } return false; };
  const ev = (fn, arg) => p.evaluate(fn, arg);
  await p.route('https://api.open-meteo.com/**', r => r.abort());
  const wk = await (async () => { const d = new Date(); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); return d.toISOString().slice(0, 10); })();
  const row = (u, n, s, t, pvp, av) => ({ username: u, display: n, stats: { week: wk, study: { mins: s }, work: { mins: t }, pvp, hs: { h: 'molland' } }, avatar: av || null, updated_at: new Date().toISOString() });
  const BOARD = [row('sam', 'Sam', 600, 120, { r: 1040, w: 3, l: 1, c: 'striker', p: 130, lv: 4 }), row('alex', 'Alex', 300, 300, { r: 990, w: 1, l: 2, c: 'sage', p: 150, lv: 6 }), row('jo', 'Jo', 90, 0, { r: 1000, w: 0, l: 0, c: 'guardian', p: 110, lv: 2 }), row('kim', 'Kim', 20, 10)];
  const ISLE = { v: 1, b: { '1,1': ['cottage', 2, 'ok', 0] }, road: ['1,0', '0,1'], clr: [], tf: {}, th: 'autumn', col: 'red' };
  let pub = null;
  await p.route('**/api/account/**', r => {
    const u = new URL(r.request().url()), m = r.request().method();
    if (u.pathname === '/api/account/people' && u.searchParams.get('board')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(BOARD) });
    if (u.pathname === '/api/account/people' && u.searchParams.get('u')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(BOARD.filter(x => u.searchParams.get('u').split(',').includes(x.username))) });
    if (u.pathname === '/api/account/isle' && u.searchParams.get('u')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ uid: 'U-sam', u: 'sam', me: false, n: 'Sam', d: JSON.stringify(ISLE), ut: '2026-12-01T10:00:00Z' }]) });
    if (u.pathname === '/api/account/profile' && m === 'PUT') { pub = JSON.parse(r.request().postData()); return r.fulfill({ body: '{"ok":true}' }); }
    if (m === 'GET') return r.fulfill({ contentType: 'application/json', body: '[]' });
    return r.fulfill({ body: '{"ok":true}' });
  });
  await p.route(/\/api\/account(\?.*)?$/, r => r.request().method() === 'GET' ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ configured: true, signedIn: true, username: 'me1', name: 'Me' }) }) : r.fulfill({ body: '{}' }));
  await p.goto('http://127.0.0.1:47941/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await ev(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); document.querySelectorAll('dialog[open]').forEach(d => d.close());
    const st = document.createElement('style'); st.textContent = '.boxfx{display:none!important}'; document.head.appendChild(st);
    D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game']; ui.clsSeen = true; D.settings.setupDone = true;
    const c = cdState(); c.got = { l: 2000, e: 2000 }; c.spent = { l: 0, e: 0 };
    Object.assign(acct, { configured: true, signedIn: true, username: 'me1', name: 'Me' });
    D.focusLogs = D.focusLogs.filter(l => l.date < mondayOf(today())); D.workouts = D.workouts.filter(w => w.date < mondayOf(today())); D.focusLogs.push({ id: uid(), date: today(), mins: 200, subjectId: '' }); const f = ftState(); Object.assign(f, { r: 1000, w: 0, l: 0 }); delete f.pz; save(); view = 'islands'; ui.isTab = 'personal'; render(); }).catch(e => console.log(e));
  await ev(b => { friendRows = b.slice(0, 2).map(toBoardRow); Object.assign(acct, { configured: true, signedIn: true, username: 'me1', name: 'Me' }); D.friendsU = ['sam', 'alex']; save(); view = 'islands'; ui.isTab = 'personal'; render(); }, BOARD);
  await until(() => !!HX3.kit && HX3.sig);
  ok(await until(() => FA.pick.some(o => o.userData.fa?.id === 'plaza')), '1. the Plaza floats in the distance from your island');
  // the map's Plaza button is live and flies there
  await ev(() => shellMap(true)); await sleep(300);
  ok(await ev(() => !!document.querySelector('#shmap [data-shell="travel"][data-v="plaza"]') && !/later update/.test(document.getElementById('shmap').textContent)), '2. the Map has a working Plaza button (no "Coming in a later update")');
  await p.click('#shmap [data-v="plaza"]');
  ok(await until(() => IS3.house === 'plaza' && ui.isTab === 'plaza' && PZ.pick.length > 5), '3. travelling lands on the Plaza');
  ok(await until(() => PZ.heroes.length === 3, null, 80), '4. three statues stand on the podium');
  ok(await ev(() => { const t = pzTop('both', 3); return t[0].name === 'Sam' && t[1].name === 'Alex' && t[2].me; }), '5. the podium is the week\'s top three (study + training), you included');
  ok(await until(() => [...document.querySelectorAll('#isfull .isbub.pzst')].filter(b => b.style.display !== 'none').length === 3), '6. name tags over the statues');
  ok(await ev(() => FA.pick.some(o => o.userData.fa?.id === 'personal') && FA.pick.some(o => o.userData.fa?.id === 'boss')), '7. your island and the boss island float round the Plaza');
  await sleep(800); await p.screenshot({ path: S + '/plaza.png' });
  // rankings
  await p.click('#isfull [data-is="panel"][data-v="pzrank"]'); await sleep(300);
  ok(await ev(() => document.querySelectorAll('.pzlist li').length === 5 && /Sam/.test(document.querySelector('.pzlist li').textContent)), '8. Everyone rankings list this week\'s players');
  await p.click('[data-pz="tab"][data-v="duel"]'); await sleep(200);
  ok(await ev(() => document.querySelectorAll('.pzlist li').length === 2 && /1040/.test(document.querySelector('.pzlist li').textContent)), '9. the duels board ranks by rating (only people who have duelled)');
  await p.screenshot({ path: S + '/plaza-rank.png' });
  // a duel
  await p.click('#isfull [data-is="close"]').catch(() => { }); await sleep(200);
  await p.click('#isfull [data-is="panel"][data-v="pzduel"]'); await sleep(300);
  ok(await ev(() => document.querySelectorAll('.pzfoe').length === 3 && /Friend/.test(document.querySelector('.pzfoe').textContent)), '10. the duel list puts friends first, then others on the Plaza');
  await p.screenshot({ path: S + '/plaza-duels.png' });
  const w0 = await ev(() => cdWallet());
  await p.click('[data-pz="duel"][data-v="sam"]');
  ok(await until(() => !!PZ.rp && !!document.querySelector('.pzhp')), '11. the duel plays out on the ring with health bars');
  await sleep(2500); await p.screenshot({ path: S + '/plaza-duel.png' });
  ok(await until(() => ui.isPanel === 'pzres' && !!document.querySelector('.pzres'), null, 160), '12. the result shows when it ends');
  await p.screenshot({ path: S + '/plaza-result.png' });
  const res = await ev(() => ({ win: PZ.run.res.win, r: ftState().r, w: ftState().w, l: ftState().l, left: pzLeft(), wal: cdWallet() }));
  ok(res.w + res.l === 1 && res.left === 2 && res.r !== 1000, `13. the duel counts: rating ${res.r}, ${res.left} left today`);
  ok(res.win ? res.wal.lumen === w0.lumen + 20 && res.wal.ember === w0.ember + 20 : res.wal.lumen === w0.lumen - 15 && res.wal.ember === w0.ember - 15, `14. stake and winnings are right (${res.win ? 'won' : 'lost'})`);
  ok(pub && pub.stats.pvp && pub.stats.pvp.r === res.r && pub.stats.pvp.p > 0, '15. your duel numbers are published for others');
  await p.click('[data-pz="done"]'); await sleep(300);
  ok(await ev(() => !PZ.rp && !PZ.run && Math.abs(IS3.tgt[0]) < .01), '16. Done clears the ring and the camera returns');
  await p.click('#isfull [data-is="panel"][data-v="pzduel"]'); await sleep(300);
  ok(await ev(() => document.querySelector('[data-pz="duel"][data-v="sam"]').disabled), '17. one duel per person a day');
  await p.click('#isfull [data-is="close"]').catch(() => { }); await sleep(200);
  // a portal
  ok(await until(() => !!PZ.isles.sam), '18. friends\' islands are found for the portals');
  await ev(() => pzVisit('sam'));
  ok(await until(() => ui.hxVisit?.from === 'plaza' && IS3.house === 'hex' && hxCur().b['1,1']?.id === 'cottage' && !PZ.pick.some(o => o.parent)), '19. a portal visits the friend\'s island (look only)');
  await sleep(1500); await p.screenshot({ path: S + '/plaza-visit.png' });
  await p.click('#isfull [data-pz="back"]');
  ok(await until(() => IS3.house === 'plaza' && !ui.hxVisit), '20. Back to the Plaza returns');
  ok(!errs.length, '21. no page errors ' + errs.join('\n'));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})();
