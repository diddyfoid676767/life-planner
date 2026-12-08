// 2.123: the fortified test island. Look down on the island, drop troops on the coast, they fight on their own.
// Test your own defences, then a real run in a war, saved with its orders and replayed exactly.
// Every house document is mocked, so no sign-in is needed.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/siege2119.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47936' }, stdio: 'ignore' });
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
  await p.goto('http://127.0.0.1:47936/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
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
  // 1. the fortified island has real defences
  await ev(() => { ui.isPanel = 'sgtest'; render(); }); await sleep(400);
  ok(await ev(() => !!document.querySelector('#isfull [data-sg="fort"]')), '1. the briefing has Test a fortified island');
  await clk('#isfull [data-sg="fort"]');
  await p.waitForFunction(() => SG_VIS?.why === 'fort' && HI.doc?.b?._wl?.length, null, { timeout: 8000 }).catch(() => { }); await sleep(2500);
  const c1 = await ev(() => { const W = sgWorld(); const k = {}; for (const s of W.S) k[s.kind] = (k[s.kind] || 0) + 1; return { k, traps: Object.keys(W.traps).length, walls: HI.doc.b._wl.length }; });
  ok(c1.k.tower >= 4 && c1.k.guard >= 1 && c1.traps >= 3 && c1.k.wall >= 20 && c1.k.gate >= 2, '1b. it has towers, guards, traps, walls and gates ' + JSON.stringify(c1));
  await p.screenshot({ path: S + '/fort-island.png' });
  await clk('#isfull [data-sg="fort"][data-lv="7"]'); await sleep(1500);
  const c2 = await ev(() => { const W = sgWorld(); return [W.S.filter(s => s.kind === 'tower').length, Object.keys(W.traps).length, HI.doc.b._wl.length]; });
  ok(c2[0] === 6 && c2[1] === 6, '2. level 7 is stronger ' + JSON.stringify(c2));
  // 3. attack it three ways
  const r3 = await ev(() => { const A = sgAttacker(), d = HI.doc; const a = sgRun(d, { side: 0, prio: 'towers', when: 'hurt' }, A, 'f'), b = sgRun(d, { side: 0, prio: 'towers', when: 'hurt', army: sgaArmy(A), auto: 1 }, A, 'f'); return [a.stars, a.pct, b.stars, b.pct, a.sum.trapsHit]; });
  ok(r3.length === 5, '3. auto-battle and army auto-battle run on it ' + JSON.stringify(r3));
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P && ui.sgRun?.army, null, { timeout: 15000 }).catch(() => { }); await sleep(800);
  await ev(() => { for (const t of ['hero', ...SGA.order]) for (let i = 0; i < SGA_P.M.left[t]; i++) SGA_P.q.push({ d: [t, SGA_P.M.coast[i % SGA_P.M.coast.length]] }); ui.sgRun.speed = 2; });
  await sleep(9000);
  const fx = await ev(() => ({ n: Object.keys(SGR.us).length, fx: Object.values(SGR.us).reduce((a, o) => a + (o.fx?.length || 0), 0), types: [...new Set(Object.values(SGR.us).map(o => o.t))] }));
  ok(fx.n >= 6 && fx.types.length >= 3, '4. all troop types are on the island ' + JSON.stringify(fx));
  await p.screenshot({ path: S + '/fort-army.png' });
  await ev(() => sgaEnd('retreat')); await sleep(800);
  await ev(() => { ui.sgRun = null; ui.isPanel = 'sgtest'; render(); }); await sleep(300);
  await clk('#isfull [data-sg="home"]'); await sleep(800);
  ok(await ev(() => !SG_VIS && ui.isPanel === 'sgtest'), '5. Back returns to our island');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join('|'));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})();
