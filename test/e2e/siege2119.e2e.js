// 2.119 (sieges stage 3): playable sieges. Walk onto a house island in third person and fight it yourself:
// test your own defences by hand, then a real run in a war, saved with its track and replayed exactly.
// Every house document is mocked, so no sign-in is needed.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/siege2119.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47935' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  p.on('dialog', d => d.accept());
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const H = {}, U = {}, puts = [];
  for (const h of ['pascoe', 'molland', 'flinders', 'derrimut', 'strathmore', 'hudson']) { H[h] = {}; U[h] = 1; }
  await p.route('**/api/account/house**', async r => {
    if (r.request().method() === 'GET') { const h = new URL(r.request().url()).searchParams.get('h'); return r.fulfill({ json: { doc: H[h], ut: 'u' + U[h], uid: 'u1', user: 'eli' } }); }
    const j = r.request().postDataJSON(); if (j.ut !== 'u' + U[j.h]) return r.fulfill({ status: 409, json: { error: 'changed' } });
    H[j.h] = j.doc; U[j.h]++; puts.push([j.h, JSON.parse(JSON.stringify(j.doc))]); return r.fulfill({ json: { ut: 'u' + U[j.h] } });
  });
  await p.route('**/api/sieges', r => r.fulfill({ json: { paused: false, note: '', cancel: [] } }));
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  await p.goto('http://127.0.0.1:47935/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const term = await ev(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify', 'sieges'];
    hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; const c = cdState(); c.got = { l: 5000, e: 5000 }; save(); return hiTerm().id; });
  const today = await ev(() => today());
  const clk = async s => { await p.waitForSelector(s, { state: 'attached', timeout: 8000 }); await ev(x => document.querySelector(x).click(), s); };
  await ev(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  const B = (s, r, x = {}) => ({ s, r, reps: [], by: 'eli', lv: 1, ...x }), HR = 3600000, T = (at, lv = 2) => ({ s: '2026-10-01', r: today, reps: [], lv, at });
  const mb = (ids, p) => Object.fromEntries(ids.map(u => [u, { n: 'p' + u, d: today, p }]));
  const ring2 = ['2,0', '1,1', '0,2', '-1,2', '-2,2', '-2,1', '-2,0', '-1,-1', '0,-2', '1,-2', '2,-2', '2,-1'];
  H.flinders = { c: { u1: { n: 'eli', l: 6000, e: 6000 } }, ld: { t: term, u: ['eli'] }, sp: { l: 1000, e: 1000 },
    b: { _rd: ['1,0', '-1,0'], _wl: ring2.filter(k => k !== '2,0' && k !== '-2,0'), library: B('2026-09-01', today, { at: '3,0' }), 'archer.1': T('-4,0', 3), 'spike.1': T('-3,1', 3), 'guard.1': T('-3,-1', 2), _boss: { t: {}, r: {} }, _sg: { mb: { ...mb(['u2', 'u3'], 30) } } } };
  H.molland = { c: { u7: { n: 'max', l: 3000, e: 3000 } }, sp: { l: 0, e: 0 }, b: { _rd: ['1,0', '2,0'], _wl: ['-2,0', '-2,1'], library: B('2026-09-01', '2026-09-29', { by: 'max', at: '3,0' }), _sg: { mb: mb(['u7', 'u8', 'u9'], 25) } } };
  const reload = () => ev(async () => { acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; for (let i = 0; i < 50 && (HI.busy || SGS.syncing); i++) await new Promise(r => setTimeout(r, 100)); HI.at = 0; await hiLoad(true); SGS.at = 0; SGS.syncAt = 0; await sgSync(true); render(); });
  await ev(() => { acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; HI.at = 0; HI.err = ''; HI.h = ''; view = 'islands'; ui.isTab = 'house'; render(); });
  await p.waitForFunction(() => HI.doc && HX3.kit && IS3.house === 'hexh', null, { timeout: 25000 }).catch(() => { }); await sleep(1200);
  await ev(() => heroLoad()); await p.waitForFunction(() => heroReady(), null, { timeout: 20000 }).catch(() => { });

  // 1. the track: written short, read back exactly
  const trk = await ev(() => { const t = [[100, 50, 0]]; for (let i = 0; i < 40; i++) t.push([100 + i * 3, 50 - i, i % 3 ? 1 : 0]); for (let i = 0; i < 300; i++) t.push([220, 10, 1]); t.push([900, -400, 2]); t.push([905, -400, 6]); const s = sgTrackEnc([90, 50], t), back = sgTrackDec([90, 50], s); return [s.length, JSON.stringify(back) === JSON.stringify(t), /\\/.test(s)]; });
  ok(trk[1] && trk[0] < 200 && !trk[2], '1. the track is short and reads back exactly ' + JSON.stringify(trk));
  // 2. Test your defences: Play it yourself
  await ev(() => { ui.isPanel = 'sgtest'; render(); }); await sleep(400);
  ok(await ev(() => !!document.querySelector('#isfull [data-sg="play"]')), '2. the briefing has Play it yourself');
  await clk('#isfull [data-sg="b"][data-k="side"][data-v="3"]'); await sleep(200);
  await clk('#isfull [data-sg="play"]');
  await p.waitForFunction(() => SGP?.on && WK.on, null, { timeout: 15000 }).catch(() => { }); await sleep(800);
  const s0 = await ev(() => [WK.x, WK.z, SGP.spawn, !!document.getElementById('sghud') && getComputedStyle(document.getElementById('sghud')).display !== 'none', /Hold/.test(document.getElementById('wkhud')?.innerText || ''), !!document.querySelector('[data-sg="retreat"]'), ui.sgRun?.live, hxFromXZ(WK.x, WK.z)]);
  ok(s0[3] && s0[4] && s0[5] && s0[6], '2b. you walk onto the island with the siege HUD, the keys and Retreat ' + JSON.stringify(s0));
  ok(Math.hypot(s0[0] - s0[2][0], s0[1] - s0[2][1]) < 1.2 && s0[0] < -6, '2c. you land on the west side ' + JSON.stringify(s0.slice(0, 3)));
  await p.screenshot({ path: S + '/play-start.png' });
  // walk towards the hall (W, the camera faces it)
  await p.keyboard.down('w'); await sleep(3000); await p.keyboard.up('w'); await sleep(300);
  const s1 = await ev(() => [WK.x, WK.z, SGP.L.F.t, SGP.ticks.length, SGP.L.F.k, SGP.L.ev.map(e => e.kind)]);
  ok(Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) > 1 && s1[3] > 5, '2d. you walk, and the sim ticks with you ' + JSON.stringify(s1.slice(0, 5)));
  await p.screenshot({ path: S + '/play-walk.png' });
  // 3. walls block you until broken; water blocks you
  const wl = await ev(() => { const c = wkCell('-2,1'), w = wkCell('9,0'); return [c.a.kind, c.r > 0, hxAt('9,0', SGP.st).kind, w.solid]; });
  ok(wl[1] && wl[3], '3. a wall stops you, and so does the water ' + JSON.stringify(wl));
  // stand next to the wall at -2,1 and swing (hold F); a strong attacker so it doesn't take long
  await ev(() => { SGP.A.body = 400; SGP.A.mind = 300; SGP.A.max = SGP.L.F.hp = 99999; const [x, z] = hxPos(-3, 1), [wx, wz] = hxPos(-2, 1); WK.x = x + (wx - x) * .45; WK.z = z + (wz - z) * .45; });
  await p.keyboard.down('f'); await p.waitForFunction(() => SGP.L.ev.some(e => e.kind === 'break'), null, { timeout: 20000 }).catch(() => { }); await sleep(300); await p.keyboard.up('f'); await sleep(200);
  const s3 = await ev(() => [SGP.gone.has('-2,1') || SGP.gone.has('-2,0') || SGP.L.S.some(s => s.kind === 'wall' && s.hp <= 0), SGP.L.ev.filter(e => e.kind === 'break').map(e => e.id), !wkCell('-2,1').r || SGP.L.S.find(s => s.k === '-2,1')?.hp > 0, SGP.L.frames.slice(-30).some(f => f[4] === 'hit')]);
  ok(s3[0] && s3[2] && s3[3], '3b. swinging breaks what\'s in reach, and broken walls let you through ' + JSON.stringify(s3));
  await p.screenshot({ path: S + '/play-break.png' });
  // 4. the tower shoots, a roll dodges, the guard comes out, the trap springs, the skill fires
  const s4 = await ev(async () => {
    const [x, z] = hxPos(-3, 0), w = async (f, ms) => { for (let t = 0; t < ms && !f(); t += 100) await new Promise(r => setTimeout(r, 100)); };
    WK.x = x; WK.z = z; await w(() => SGP.L.ev.some(e => e.kind === 'shot') && SGP.L.ev.some(e => e.kind === 'guard'), 20000);
    const shots = SGP.L.ev.filter(e => e.kind === 'shot').length, hp = SGP.L.F.hp;
    WK.roll = 30; await w(() => SGP.L.ev.some(e => e.kind === 'dodge'), 20000); WK.roll = 0;
    return [shots, hp < 99999, SGP.L.ev.filter(e => e.kind === 'dodge').length, SGP.L.ev.some(e => e.kind === 'guard'), SGP.L.ev.filter(e => e.kind === 'trap' || e.kind === 'spot').length];
  });
  ok(s4[0] > 0 && s4[1] && s4[2] > 0, '4. the tower shoots you and a roll dodges ' + JSON.stringify(s4));
  ok(s4[3], '4b. the guard comes out ' + JSON.stringify(s4));
  await p.screenshot({ path: S + '/play-fight.png' });
  await p.keyboard.press('1'); await sleep(400);
  ok(await ev(() => SGP.L.ev.some(e => e.kind === 'skill')), '4c. 1 fires your class skill');
  // finish off what's in reach at the hall: the banner
  await ev(() => { WK.x = -1.15; WK.z = 0; }); await p.keyboard.down('f'); await p.waitForFunction(() => SGP.L.F.planted, null, { timeout: 25000 }).catch(() => { }); await p.keyboard.up('f');
  ok(await ev(() => SGP.L.F.planted && SGP.L.ev.some(e => e.kind === 'star')), '4d. swinging at the great hall plants the banner ' + await ev(() => [SGP.L.F.banner, SGP.L.S[0].hp, hxFromXZ(WK.x, WK.z)].join()));
  // 5. retreat: the result, then watch it back; the track replays to exactly the same result
  await clk('[data-sg="retreat"]'); await p.waitForFunction(() => ui.sgRun?.done && !SGP, null, { timeout: 8000 }).catch(() => { }); await sleep(800);
  const r5 = await ev(() => { const R = ui.sgRun, back = sgLiveRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); return [/Test result/.test(document.querySelector('#isfull .ispanel')?.innerText || ''), /played by hand/.test(document.querySelector('#isfull .ispanel').innerText), !WK.on, R.res.stars, R.res.pct, back.stars, back.pct, JSON.stringify(back.ev) === JSON.stringify(R.res.ev), R.res.tr.length, R.res.frames.length]; });
  ok(r5[0] && r5[1] && r5[2], '5. Retreat ends the run with the result ' + JSON.stringify(r5));
  ok(r5[7] && r5[3] === r5[5] && r5[4] === r5[6], '5b. the track replays to exactly the same result ' + JSON.stringify(r5.slice(3)));
  await p.screenshot({ path: S + '/play-result.png' });
  await clk('#isfull [data-sg="rewatch"]'); await sleep(2000);
  ok(await ev(() => !!SGR.raf && ui.sgRun.rt > .5 && !ui.sgRun.done), '5c. Watch it back plays the run as a replay');
  await ev(() => { ui.sgRun.rt = 999; }); await p.waitForFunction(() => ui.sgRun?.done, null, { timeout: 8000 }).catch(() => { }); await sleep(300);
  await clk('#isfull [data-sg="close"]'); await sleep(500);
  ok(puts.every(([h, d]) => !d.b?._sg?.war), '5d. a test saves nothing');
  // 6. a real war: march on Molland and play the run
  H.flinders.b._sg.war = { id: 'flinders-w1', tgt: 'molland', decl: Date.now() - 25 * HR, open: Date.now() - HR, end: Date.now() + 47 * HR, vol: { u1: 'eli', u2: 'pu2', u3: 'pu3' }, runs: {}, K: 1, mN: 'Even match' }; U.flinders++;
  await reload(); await ev(() => { ui.isPanel = 'sgwar'; render(); }); await sleep(300);
  await clk('#isfull [data-sg="march"]');
  await p.waitForFunction(() => SG_VIS?.h === 'molland' && ui.isPanel === 'sgmarch', null, { timeout: 8000 }).catch(() => { }); await sleep(2000);
  ok(await ev(() => /Play it yourself/.test(document.querySelector('#isfull .ispanel')?.innerText || '') && /Auto-battle/.test(document.querySelector('#isfull .ispanel').innerText)), '6. the briefing offers Play it yourself and Auto-battle');
  await p.screenshot({ path: S + '/play-march.png' });
  const got0 = await ev(() => cdState().got.l);
  await clk('#isfull [data-sg="play"]');
  await p.waitForFunction(() => SGP?.on && WK.on && SGP.saved, null, { timeout: 15000 }).catch(() => { }); await sleep(500);
  const pend = H.flinders.b._sg.war.runs?.u1?.[0];
  ok(pend && pend.s === 0 && pend.ch.live === 1 && H.flinders.b._sg.war.sn[pend.sn], '6b. the run is saved as 0 stars as soon as it starts, with a snapshot ' + JSON.stringify(pend && { s: pend.s, ch: pend.ch }));
  ok(await ev(() => hhHid() === 'molland' && SGP.real && hxFromXZ(WK.x, WK.z) !== '0,0'), '6c. you walk on their island');
  await ev(() => { SGP.A.body = 600; SGP.A.mind = 400; const [x, z] = hxPos(2, 0); WK.x = x + .9; WK.z = z; });
  await p.keyboard.down('f'); await p.waitForFunction(() => SGP.L.ev.some(e => e.kind === 'break'), null, { timeout: 20000 }).catch(() => { }); await p.keyboard.up('f');
  await ev(() => { WK.x = 1.15; WK.z = 0; }); await p.keyboard.down('f'); await p.waitForFunction(() => SGP.L.F.planted, null, { timeout: 25000 }).catch(() => { }); await p.keyboard.up('f');
  await clk('[data-sg="retreat"]');
  await p.waitForFunction(() => ui.sgRun?.done && ui.sgRun.real && !ui.sgRun.saving, null, { timeout: 10000 }).catch(() => { }); await sleep(500);
  const run = H.flinders.b._sg.war.runs?.u1?.[0], R6 = await ev(() => ({ s: ui.sgRun.res.stars, p: ui.sgRun.res.pct, l: ui.sgRun.real.l }));
  ok(run && run.s >= 1 && H.flinders.b._sg.war.runs.u1.length === 1 && run.s === R6.s && run.p === R6.p && typeof run.tr === 'string' && run.tr.length > 10, '6d. the result updates the same run, with its track ' + JSON.stringify(run && { s: run.s, p: run.p, b: run.b, tr: run.tr.length }));
  ok(await ev(() => cdState().got.l) - got0 === [20, 40, 70, 100][run.s] && /Your reward/.test(await ev(() => document.querySelector('#isfull .ispanel')?.innerText || '')), '6e. the same personal reward by stars ' + R6.l);
  await p.screenshot({ path: S + '/play-march-result.png' });
  await clk('#isfull [data-sg="home"]'); await sleep(1500);
  // 7. watch it from the War room: the same result, from the track
  await ev(() => render()); await sleep(300);
  await clk('#isfull [data-sg="watch"]'); await p.waitForFunction(() => ui.sgRun?.watch, null, { timeout: 8000 }).catch(() => { });
  ok(await ev(r => ui.sgRun.res.stars === r.s && ui.sgRun.res.pct === r.p && ui.sgRun.res.live === 1, run), '7. the War room replay gives exactly the same result');
  await ev(() => sgVisitEnd()); await sleep(800);
  ok(JSON.stringify(H.flinders).length < 250000, '8. the house document stays small: ' + JSON.stringify(H.flinders).length);
  ok(!errs.length, 'no page errors'); if (errs.length) console.log(errs.slice(0, 5).join('\n---\n'));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  await b.close(); app.kill();
})().catch(e => { console.error(e); try { require('child_process').execSync('pkill -f LifePlanner'); } catch { } process.exit(1); });
