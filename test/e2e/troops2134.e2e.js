// 2.134: troop stage T1. Troop roles (what each goes for), troop levels, the War Camp and the Drill Yard,
// saved armies, Scamp and Boomcap, army strength in house power and destruction % as the war tiebreak.
// Every house document is mocked, so no sign-in is needed.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/troops2134.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47941' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  p.on('dialog', d => d.accept(d.type() === 'prompt' ? 'Wall crack' : undefined));
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const H = {}, U = {};
  for (const h of ['pascoe', 'molland', 'flinders', 'derrimut', 'strathmore', 'hudson']) { H[h] = {}; U[h] = 1; }
  await p.route('**/api/account/house**', async r => {
    if (r.request().method() === 'GET') { const h = new URL(r.request().url()).searchParams.get('h'); return r.fulfill({ json: { doc: H[h], ut: 'u' + U[h], uid: 'u1', user: 'eli' } }); }
    const j = r.request().postDataJSON(); if (j.ut !== 'u' + U[j.h]) return r.fulfill({ status: 409, json: { error: 'changed' } });
    H[j.h] = j.doc; U[j.h]++; return r.fulfill({ json: { ut: 'u' + U[j.h] } });
  });
  await p.route('**/api/sieges', r => r.fulfill({ json: { paused: false, note: '', cancel: [] } }));
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  await p.goto('http://127.0.0.1:47941/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const clk = async s => { await p.waitForSelector(s, { state: 'attached', timeout: 8000 }); await ev(x => document.querySelector(x).click(), s); };
  const today = await ev(() => today());
  // your island: War Camp level 3, Drill Yard level 2 and a Practice Range level 2, next to the roads
  const placed = await ev(t => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify', 'sieges'];
    window.isLv = () => 12; localStorage.removeItem('lvSeen:home');
    hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true;
    const c = cdState(); c.got = { l: 20000, e: 20000 }; c.isl = { refunded: t };
    c.hx = { v: 1, from: t, b: {}, road: ['1,0', '1,-1', '0,-1', '-1,0', '-1,1', '0,1'], clr: [], mark: { l: 0, e: 0 } };
    hxMigrate();
    const st = hxState(), out = {}, lv = { camp: 3, drill: 2, range: 2 };
    const spots = [...hxLand().keys()].sort((a, b) => hxDist(...hxQR(a)) - hxDist(...hxQR(b)));
    for (const id of Object.keys(lv)) { const k = spots.find(k => { const ch = hxCheck(id, k, st); return ch.ok && !ch.warn.length && hxLinked(k, hxLinks(st), { b: { [k]: { id } } }); }) || spots.find(k => hxCheck(id, k, st).ok); if (k) { st.b[k] = { id, start: '2026-10-01', ready: '2026-10-03', reps: [t], lv: lv[id], rot: 0 }; out[id] = k; } }
    document.querySelectorAll('dialog[open]').forEach(d => d.close()); save(); view = 'islands'; ui.isTab = 'personal'; render(); return out; }, today);
  await p.waitForFunction(() => HX3.kit && IS3.house === 'hex', null, { timeout: 25000 }).catch(() => { }); await sleep(1500);
  await ev(() => heroLoad()); await p.waitForFunction(() => heroReady(), null, { timeout: 20000 }).catch(() => { });
  ok(Object.keys(placed).length === 3, '1. the camp, yard and range fit on the island ' + JSON.stringify(placed));
  const c1 = await ev(() => [trSpace(), trYardLv(), trMaxLv(), hxItem('camp').max, (() => { window.isLv = () => 18; const m = hxItem('camp').max; window.isLv = () => 12; return m; })(), HX_SOON.length, sgaOpen().length]);
  ok(c1[0] === 32 && c1[1] === 2 && c1[2] === 3 && c1[3] === 1 && c1[4] === 2 && c1[5] === 0 && c1[6] === 9, '1b. level 3 camp = 32 space, level 2 yard = troops to level 3, a second camp from level 18, all 9 troops open (2.137: tier 2 opens at player level 8 with a level 2 yard) ' + JSON.stringify(c1));
  await ev(P => { const [x, z] = hxPos(...hxQR(P.camp)); Object.assign(IS3, { yaw: .5, pitch: .62, dist: 16, tgt: [x * .6, z * .6] }); HX3.sig = ''; render(); }, placed); await sleep(1500);
  await p.screenshot({ path: S + '/t1-island.png' });
  // 2. the Drill Yard: train archers to level 2, one at a time, paid in Lumen mostly
  await ev(P => { ui.hxSel = P.drill; render(); }, placed); await sleep(300);
  ok(await ev(() => !!document.querySelector('#isfull [data-v="i2drill"]')), '2. the Drill Yard popup has Train troops');
  await clk('#isfull [data-v="i2drill"]'); await sleep(400);
  ok(await ev(() => document.querySelectorAll('#isfull .tr-row').length === 12), '2b. the Drill Yard lists all twelve troops (2.139: with the Wisp)');
  const w0 = await ev(() => cdWallet());
  await clk('#isfull [data-tr="up"][data-t="archer"]'); await sleep(300);
  const u2 = await ev(w0 => { const A = hxState().army, w = cdWallet(); return { up: A.up, dl: w0.lumen - w.lumen, dx: w0.ember - w.ember, days: (A.up.r - A.up.at) / 864e5, other: !!document.querySelector('#isfull [data-tr="up"][data-t="sword"]:not([disabled])') }; }, w0);
  ok(u2.up?.t === 'archer' && u2.up.lv === 2 && u2.dl === 90 && u2.dx === 30 && Math.abs(u2.days - .9) < .01 && !u2.other, '2c. training starts: 120 (mostly Lumen for archers), 1 day less 10% for the range, one at a time ' + JSON.stringify(u2));
  await p.screenshot({ path: S + '/t1-drill.png' });
  const u3 = await ev(() => { hxState().army.up.r = Date.now() - 1; return [trLevels().archer, hxState().army.up, trLevels().sword]; });
  ok(u3[0] === 2 && !u3[1] && u3[2] === 1, '2d. when it\'s done the archers are level 2 ' + JSON.stringify(u3));
  const u4 = await ev(() => { hxState().army.tl = { ...hxState().army.tl, sword: 3 }; render(); return !!document.querySelector('#isfull [data-tr="up"][data-t="sword"]'); });
  ok(!u4, '2e. the yard caps troop levels (level 2 yard: level 3 at most)');
  // 3. the army picker: 6 troops with levels, 32 space, saved armies
  await ev(() => { ui.isPanel = 'i2army'; render(); }); await sleep(300);
  const p3 = await ev(() => [document.querySelectorAll('#isfull .sga-tr').length, /\/32 space/.test(document.querySelector('#isfull .sga-pick').parentElement.innerText) || document.querySelector('#isfull .sga-pick').parentElement.innerText.slice(0, 200), document.querySelector('#isfull .sga-tr .sga-lv')?.innerText]);
  ok(p3[0] === 12 && p3[1] && p3[2] === 'Lv 3', '3. the army picker has all twelve troops (2.139), their levels and 32 space ' + JSON.stringify(p3));
  for (let i = 0; i < 14; i++) await clk('#isfull [data-sga="dec"][data-t="sword"]');
  for (let i = 0; i < 3; i++) await clk('#isfull [data-sga="inc"][data-t="boom"]');
  for (let i = 0; i < 4; i++) await clk('#isfull [data-sga="inc"][data-t="scamp"]');
  await clk('#isfull [data-tr="svsave"]'); await sleep(200);
  const a3 = await ev(() => ({ a: sgaArmy(sgAttacker()), used: sgaUsed(sgaArmy(sgAttacker())), sv: hxState().army.sv, last: hxState().army.last }));
  ok(a3.a.boom === 3 && a3.a.scamp === 4 && a3.used <= 32 && a3.sv?.[0]?.n === 'Wall crack' && a3.sv[0].a.boom === 3 && a3.last?.boom === 3, '3b. add boomcaps and scamps, save it as "Wall crack" ' + JSON.stringify(a3));
  await ev(() => { ui.sgArmy = { ...SGA.def }; render(); }); await clk('#isfull [data-tr="svload"][data-i="0"]'); await sleep(200);
  ok(await ev(() => sgaArmy(sgAttacker()).boom === 3 && !!document.querySelector('#isfull .tr-sv.on')), '3c. loading the saved army brings it back');
  await p.screenshot({ path: S + '/t1-army.png' });
  // 4. house power counts the army
  const pw = await ev(() => { const A = sgAttacker(), raw = Math.round(A.body + A.mind), k = trArmyK(), p = sgMyPow(); const sv = hxState().army.tl; hxState().army.tl = {}; const camps = Object.entries(hxState().b).filter(([, s]) => s.id === 'camp'); camps.forEach(([k]) => delete hxState().b[k]); const k0 = trArmyK(); camps.forEach(([k, s]) => hxState().b[k] = s); hxState().army.tl = sv; return { raw, k, p, k0 }; });
  ok(pw.k0 === 1 && pw.k > 1.1 && pw.p > pw.raw, '4. house power counts troop levels and camp space ' + JSON.stringify(pw));
  // 5. sim: troop levels, roles, the track decoder
  const s5 = await ev(() => {
    const d = sgFortDoc(5), A = sgAttacker();
    const M1 = sgArmySim(d, { side: 0, army: { sword: 1 } }, A, 'z'), M5 = sgArmySim(d, { side: 0, army: { sword: 1 }, tl: { sword: 5 } }, A, 'z');
    M1.step({ d: ['sword', M1.coast[0]] }); M5.step({ d: ['sword', M5.coast[0]] });
    const hp = [M1.U[0].max, M5.U[0].max];
    // boomcaps go for walls and blow up; scamps go for banks
    const db = sgFortDoc(5); db.b['lbank.1'] = { s: '2026-09-01', r: '2026-09-10', lv: 1, reps: [today()] }; hhMigrate(db);
    const M = sgArmySim(db, { side: 0, army: { boom: 2, scamp: 2 } }, A, 'b'), firstT = {};
    M.step({ d: ['boom', M.coast[0]] }); M.step({ d: ['scamp', M.coast[0]] }); M.step({ d: ['boom', M.coast[3]] }); M.step({ d: ['scamp', M.coast[3]] });
    for (let i = 0; i < 1400 && !M.over(); i++) { M.step(); for (const u of M.U) if (u.tgt != null && !firstT[u.id]) firstT[u.id] = M.S[u.tgt].kind + ':' + (M.S[u.tgt].base || ''); }
    const booms = M.ev.filter(e => e.kind === 'boom');
    const dec = sgaDec('1as3,-9;1kk;ag12;1xx;1hc4,-2'), track = [...dec.entries()].map(([n, os]) => [n, os.map(o => o.d ? o.d.join('@') : o.s ? 'k' : o.x ? 'x' : 'g' + o.g)]);
    return { hp, firstT, booms: booms.length, wallsHit: booms.reduce((a, e) => a + e.hit.length, 0), lostBoom: M.sum.lost.boom, scampBank: M.S.find(s => s.base === 'lbank')?.hp <= 0, track };
  });
  ok(Math.abs(s5.hp[1] / s5.hp[0] - 1.55) < .01, '5. a level 5 swordsman has ×1.55 health ' + JSON.stringify(s5.hp));
  ok(Object.entries(s5.firstT).filter(([, v]) => v.startsWith('wall') || v.startsWith('gate')).length >= 2 && s5.booms >= 1 && s5.wallsHit >= s5.booms && s5.lostBoom >= 1, '5b. boomcaps run at the walls and blow up, taking the walls next to them too ' + JSON.stringify(s5));
  ok(Object.values(s5.firstT).some(v => /^bld:(lbank|ebank|treasury|vault)$/.test(v)), /* 2.140: the practice fortress has its own banks now */ '5c. scamps go for the bank first ' + JSON.stringify(s5.firstT));
  ok(JSON.stringify(s5.track) === JSON.stringify([[46, ['sword@3,-9']], [56, ['k']], [10, ['g12']], [69, ['x']], [53, ['scamp@4,-2']]]), '5d. orders on ticks with letters in them read back right ' + JSON.stringify(s5.track));
  // 6. a played army run on the fortified test island with boomcaps and levels, replayed exactly
  await ev(() => { ui.isPanel = null; ui.hxSel = null; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; HI.at = 0; HI.err = ''; HI.h = ''; ui.isTab = 'house'; render(); });
  await p.waitForFunction(() => HI.doc && IS3.house === 'hexh', null, { timeout: 25000 }).catch(() => { }); await sleep(800);
  await ev(() => sgFortGo(5));
  await p.waitForFunction(() => SG_VIS?.why === 'fort' && HI.doc?.b?._wl?.length, null, { timeout: 8000 }).catch(() => { }); await sleep(1500);
  ok(await ev(() => document.querySelectorAll('#isfull .sga-tr').length === 12 && !!document.querySelector('#isfull .tr-svs')), '6. the test briefing has the twelve troops and the saved armies');
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P && ui.sgRun?.army, null, { timeout: 15000 }).catch(() => { }); await sleep(800);
  const c6 = await ev(() => [SGA_P.ch.tl, SGA_P.ch.army, document.querySelectorAll('#sgabar .sga-c').length]);
  ok(c6[0]?.sword === 3 && c6[1].boom === 3 && c6[2] >= 7, '6b. the run carries the troop levels ' + JSON.stringify(c6));
  await ev(() => { let i = 0; for (const t of ['boom', 'hero', ...SGA.order]) for (let j = 0; j < SGA_P.M.left[t]; j++) SGA_P.q.push({ d: [t, SGA_P.M.coast[(i++ * 3) % SGA_P.M.coast.length]] }); });
  await sleep(5000);
  await p.screenshot({ path: S + '/t1-fight.png' });
  await ev(() => { const u = SGA_P.M.U.find(u => u.t === 'boom' && u.hp > 0) || SGA_P.M.U.find(u => u.t === 'scamp'); if (u) { IS3.tgt = [u.x, u.z]; IS3.dist = 9; is3draw(); } }); await sleep(700);
  await p.screenshot({ path: S + '/t1-close.png' });
  await ev(() => { ui.sgRun.speed = 40; });
  await p.waitForFunction(() => ui.sgRun?.done && !SGA_P, null, { timeout: 200000 }).catch(() => { }); await sleep(800);
  const r6 = await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); return [R.res.stars, R.res.pct, back.stars, back.pct, JSON.stringify(back.ev) === JSON.stringify(R.res.ev), R.res.ev.filter(e => e.kind === 'boom').length, R.res.sum.walls]; });
  ok(r6[4] && r6[0] === r6[2] && r6[1] === r6[3], '6c. the run replays exactly, levels and all ' + JSON.stringify(r6));
  ok(r6[5] >= 1, '6d. the boomcaps blew up on the walls ' + JSON.stringify(r6));
  await p.screenshot({ path: S + '/t1-result.png' });
  // 7. the war tiebreak: exactly 1.5 stars wins only with 50%+ destroyed
  const t7 = await ev(() => { const W = p => ({ vol: { a: 1, b: 1 }, runs: { a: [{ s: 2, p }], b: [{ s: 1, p }] } }); return [sgScore(W(60)).win, sgScore(W(40)).win, sgScore({ vol: { a: 1 }, runs: { a: [{ s: 2, p: 10 }] } }).win, sgScore(W(60)).pct]; });
  ok(t7[0] === true && t7[1] === false && t7[2] === true && t7[3] === 60, '7. a tie on 1.5 stars goes to destruction % ' + JSON.stringify(t7));
  // 8. the Critter Pen shows the troops at their levels
  ok(await ev(() => /Level 3/.test(i2PenHtml(1)) && /Scamp/.test(i2PenHtml(1))), '8. the Critter Pen lists the troops with their levels');
  ok(!errs.length, '9. no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
