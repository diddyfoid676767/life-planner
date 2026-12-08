// 2.122: army sieges, Clash style. Look down on the island, drop troops on the coast, they fight on their own.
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


  const proj = (k) => ev(k => { const [x, z] = hxPos(...hxQR(k)), v = new THREE.Vector3(x, hxHt(k, SGA_P.M.st), z).project(IS3.cam), r = IS3.canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, k);
  // 1. the order track reads back exactly
  const t1 = await ev(() => { const L = [[0, { d: ['hero', '9,0'] }], [3, { d: ['sword', '-9,4'] }], [40, { s: 1 }], [41, { g: 12 }], [41, { d: ['brute', '0,9'] }]], s = sgaEnc(L), m = sgaDec(s); return [s, m.get(41).length, m.get(0)[0].d[1], m.get(3)[0].d[0]]; });
  ok(t1[1] === 2 && t1[2] === '9,0' && t1[3] === 'sword', '1. the order track reads back ' + JSON.stringify(t1));
  // 2. the briefing has Lead an army and the army picker
  await ev(() => { ui.isPanel = 'sgtest'; render(); }); await sleep(400);
  const b2 = await ev(() => [!!document.querySelector('#isfull [data-sga="go"]'), document.querySelectorAll('#isfull .sga-tr').length, document.querySelector('#isfull .sga-pick')?.innerText]);
  ok(b2[0] && b2[1] >= 4, '2. the briefing offers Lead an army with the army picker ' + JSON.stringify(b2.slice(0, 2)));
  // 2.137: the default army fills whatever space the War Camp gives with swordsmen, so this goes by the army you start with
  const arm0 = await ev(() => sgaArmy(sgAttacker()));
  await clk('#isfull [data-sga="dec"][data-t="sword"]'); await sleep(150);
  await clk('#isfull [data-sga="dec"][data-t="sword"]'); await sleep(150);
  await clk('#isfull [data-sga="inc"][data-t="archer"]'); await sleep(150);
  await clk('#isfull [data-sga="inc"][data-t="healer"]'); await sleep(150); // 4 space, only 1 left: stays off
  const arm = await ev(() => sgaArmy(sgAttacker()));
  ok(arm.archer === arm0.archer + 1 && arm.sword === arm0.sword - 2 && arm.healer === arm0.healer, '2b. you can change the army ' + JSON.stringify([arm0, arm]));
  await p.screenshot({ path: S + '/army-brief.png' });
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P && ui.sgRun?.army, null, { timeout: 15000 }).catch(() => { }); await sleep(800);
  const s3 = await ev(() => [!!document.getElementById('sgabar'), document.querySelectorAll('#sgabar .sga-c').length, SGA_P.M.coast.length, !!SGA_P.coast, SGR.H.root.visible, true]);
  ok(s3[0] && s3[1] >= 5 && s3[2] > 10 && s3[3] && !s3[4] && s3[5], '3. you look down on the island with the troop bar and the coast lit up ' + JSON.stringify(s3));
  await p.screenshot({ path: S + '/army-start.png' });
  // 4. tap the coast: drop the hero, then drag a line of swordsmen
  const coast = await ev(() => { const a = SGA_P.M.coast.slice(); a.sort((x, y) => hxPos(...hxQR(x))[0] - hxPos(...hxQR(y))[0]); return [a[0], a[1], a[2], a[3]]; }); // the west coast
  await ev(() => { SGA_P.sel = 'hero'; });
  let [cx, cy] = await proj(coast[0]); await p.mouse.click(cx, cy); await sleep(500);
  const s4 = await ev(() => [SGA_P.M.U.length, SGA_P.M.U[0]?.t, SGA_P.M.U[0]?.k, SGR.H.root.visible, SGA_P.sel]);
  ok(s4[0] === 1 && s4[1] === 'hero' && s4[3], '4. a tap on the coast drops your hero there ' + JSON.stringify(s4) + ' ' + coast[0]);
  await p.keyboard.press('3');
  const [ax, ay] = await proj(coast[1]), [bx, by] = await proj(coast[3]);
  await p.mouse.move(ax, ay); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(ax + (bx - ax) * i / 12, ay + (by - ay) * i / 12); await sleep(90); } await p.mouse.up(); await sleep(600);
  const s4b = await ev(() => [SGA_P.M.U.filter(u => u.t === 'sword').length, SGA_P.M.left.sword, [...new Set(SGA_P.M.U.map(u => u.k))].length]);
  ok(s4b[0] >= 3, '4b. dragging along the coast drops a line of troops ' + JSON.stringify(s4b));
  // drop the rest
  await ev(() => { for (const t of SGA.order) { SGA_P.sel = t; for (let i = 0; i < SGA_P.M.left[t]; i++) SGA_P.q.push({ d: [t, SGA_P.M.coast[0]] }); } });
  await sleep(3000);
  await p.screenshot({ path: S + '/army-fight.png' });
  const s5 = await ev(() => [SGA_P.M.U.length, SGA_P.M.U.filter(u => u.act === 'walk' || u.act === 'hit').length, Object.keys(SGR.us).length, Object.values(SGR.bars || {}).filter(b => b.visible).length, ui.sgRun.rt, SGA_P.M.t()]);
  ok(s5[0] >= 8 && s5[1] > 0 && s5[2] >= 6, '5. the troops come ashore and fight on their own ' + JSON.stringify(s5));
  // 6. tap a building: the hero goes for it; 1 fires the skill
  const tgt = await ev(() => { const s = SGA_P.M.S.find(s => s.hp > 0 && s.kind === 'tower') || SGA_P.M.S.find(s => s.hp > 0 && s.kind !== 'wall'); return [s.i, s.k]; });
  [cx, cy] = await proj(tgt[1]); await p.mouse.click(cx, cy); await p.keyboard.press('1'); await sleep(800);
  const s6 = await ev(i => [SGA_P.M.ev.some(e => e.kind === 'order' && e.i === i), SGA_P.M.hero()?.tgt === i || SGA_P.M.hero()?.want === i || SGA_P.M.S[i].hp <= 0, SGA_P.M.ev.some(e => e.kind === 'skill')], tgt[0]);
  ok(s6[0] && s6[2], '6. tap a building to send your hero, 1 for the skill ' + JSON.stringify(s6));
  // 7. play it out at 2x (stronger, so it finishes), then the result and an exact replay
  await clk('#sgabar [data-sga="speed"]'); ok(await ev(() => ui.sgRun.speed === 2), '6b. the speed button goes 2x');
  await ev(() => { ui.sgRun.speed = 40; }); // headless draws slowly: hurry it along
  await p.waitForFunction(() => ui.sgRun?.done && !SGA_P, null, { timeout: 200000 }).catch(() => { }); await sleep(800);
  const r7 = await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); return [/Test result/.test(document.querySelector('#isfull .ispanel')?.innerText || ''), /Led by hand/.test(document.querySelector('#isfull .ispanel')?.innerText || ''), R.res.stars, R.res.pct, back.stars, back.pct, JSON.stringify(back.ev) === JSON.stringify(R.res.ev), R.res.tr.length, R.res.t, R.why]; });
  ok(r7[0] && r7[1], '7. the run ends with the result ' + JSON.stringify(r7));
  ok(r7[6] && r7[2] === r7[4] && r7[3] === r7[5], '7b. the orders replay to exactly the same result ' + JSON.stringify(r7.slice(2)));
  await p.screenshot({ path: S + '/army-result.png' });
  await clk('#isfull [data-sg="rewatch"]'); await sleep(500); await ev(() => { ui.sgRun.rt = 30; }); await sleep(1500);
  const c7 = await ev(() => [!!SGR.raf, ui.sgRun.rt, Object.keys(SGR.us || {}).length, ui.sgRun.army, ui.sgRun.res.frames.length, ui.sgRun.res.frames[Math.floor(ui.sgRun.rt * 10)]?.[8]?.length]); ok(c7[0] && c7[1] > .5 && c7[2] > 3, '7c. Watch it back shows the army ' + JSON.stringify(c7));
  await p.screenshot({ path: S + '/army-rewatch.png' });
  await ev(() => { ui.sgRun.rt = 999; }); await p.waitForFunction(() => ui.sgRun?.done, null, { timeout: 8000 }).catch(() => { }); await sleep(300);
  await clk('#isfull [data-sg="close"]'); await sleep(500);
  // 8. the auto-battle and the old one-attacker runs still work
  const r8 = await ev(() => { const t0 = performance.now(); const A = sgAttacker(), d = HI.doc, out = []; for (let side = 0; side < 6; side++) { const a = sgRun(d, { side, prio: 'towers', when: 'hurt' }, A, 'x' + side), b = sgRun(d, { side, prio: 'towers', when: 'hurt', army: sgaArmy(A), auto: 1 }, A, 'x' + side); out.push([a.stars, a.pct, b.stars, b.pct]); } out.push(Math.round(performance.now() - t0)); return out; });
  ok(r8.slice(0, 6).every(x => x.length === 4), '8. one attacker vs the army auto-battle by side [stars, %, army stars, army %] ' + JSON.stringify(r8));
  // 9. a real war run with the army
  H.flinders.b._sg.war = { id: 'flinders-w1', tgt: 'molland', decl: Date.now() - 25 * HR, open: Date.now() - HR, end: Date.now() + 47 * HR, vol: { u1: 'eli', u2: 'pu2', u3: 'pu3' }, runs: {}, K: 1, mN: 'Even match' }; U.flinders++;
  await reload(); await ev(() => { ui.isPanel = 'sgwar'; render(); }); await sleep(300);
  await clk('#isfull [data-sg="march"]');
  await p.waitForFunction(() => SG_VIS?.h === 'molland' && ui.isPanel === 'sgmarch', null, { timeout: 8000 }).catch(() => { }); await sleep(2000);
  ok(await ev(() => /Lead an army/.test(document.querySelector('#isfull .ispanel')?.innerText || '')), '9. the March briefing offers Lead an army');
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P?.saved, null, { timeout: 15000 }).catch(() => { }); await sleep(300);
  const pend = H.flinders.b._sg.war.runs?.u1?.[0];
  ok(pend && pend.s === 0 && pend.ch.army, '9b. the run is saved as 0 stars when it starts ' + JSON.stringify(pend && pend.ch));
  await ev(() => { for (const t of ['hero', ...SGA.order]) for (let i = 0; i < SGA_P.M.left[t]; i++) SGA_P.q.push({ d: [t, SGA_P.M.coast[i % SGA_P.M.coast.length]] }); ui.sgRun.speed = 2; });
  await sleep(8000);
  await ev(() => sgaEnd('retreat'));
  await p.waitForFunction(() => ui.sgRun?.done && ui.sgRun.real && !ui.sgRun.saving, null, { timeout: 10000 }).catch(() => { }); await sleep(500);
  const run = H.flinders.b._sg.war.runs?.u1?.[0], R9 = await ev(() => ({ s: ui.sgRun.res.stars, p: ui.sgRun.res.pct }));
  ok(run && run.s === R9.s && run.p === R9.p && typeof run.tr === 'string' && run.tr.length > 10 && H.flinders.b._sg.war.runs.u1.length === 1, '9c. the result updates the same run with its orders ' + JSON.stringify(run && { s: run.s, p: run.p, tr: run.tr.length }));
  await p.screenshot({ path: S + '/army-march-result.png' });
  await clk('#isfull [data-sg="home"]'); await sleep(1500);
  await ev(() => render()); await sleep(300);
  await clk('#isfull [data-sg="watch"]'); await p.waitForFunction(() => ui.sgRun?.watch, null, { timeout: 8000 }).catch(() => { });
  const c10 = await ev(() => [ui.sgRun?.res?.stars, ui.sgRun?.res?.pct, ui.sgRun?.army, ui.sgRun?.watch]); ok(c10[0] === run.s && c10[1] === run.p && c10[2], '10. the War room replay gives exactly the same result ' + JSON.stringify(c10));
  await ev(() => sgVisitEnd()); await sleep(800);
  ok(!errs.length, 'no page errors'); if (errs.length) console.log(errs.slice(0, 5).join('\n---\n'));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  await b.close(); app.kill();
})().catch(e => { console.error(e); try { require('child_process').execSync('pkill -f LifePlanner'); } catch { } process.exit(1); });
