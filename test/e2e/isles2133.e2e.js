// 2.133: new island buildings (siege-troops plan I2). Your island: Study Garden, Streak Fountain, Trophy Hall, Sky Dock,
// Critter Pen, Practice Range, wall levels. House island: War Room, Gatehouse, Mess Hall, Hall of Heroes, house
// decorations, wall levels. House documents are mocked, so no sign-in is needed.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/isles2133.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47939' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  p.on('dialog', d => d.accept());
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const H = { flinders: {} }, U = { flinders: 1 };
  await p.route('**/api/account/house**', async r => {
    if (r.request().method() === 'GET') return r.fulfill({ json: { doc: H.flinders, ut: 'u' + U.flinders, uid: 'u1', user: 'eli' } });
    const j = r.request().postDataJSON(); if (j.ut !== 'u' + U[j.h]) return r.fulfill({ status: 409, json: { error: 'changed' } });
    H[j.h] = j.doc; U[j.h]++; return r.fulfill({ json: { ut: 'u' + U[j.h] } });
  });
  await p.route('**/api/sieges', r => r.fulfill({ json: { paused: false, note: '', cancel: [] } }));
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  await p.goto('http://127.0.0.1:47939/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const today = await ev(() => today());
  // your island: the six new buildings next to the roads round the hall, plus a ring of wall
  const placed = await ev(t => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify', 'sieges'];
    window.solisLevel = () => ({ n: 20 }); localStorage.removeItem('lvSeen:home');
    const c = cdState(); c.got = { l: 20000, e: 20000 }; c.isl = { refunded: t };
    c.hx = { v: 1, from: t, b: {}, road: ['1,0', '1,-1', '0,-1', '-1,0', '-1,1', '0,1'], clr: [], mark: { l: 0, e: 0 } };
    hxMigrate();
    const st = hxState(), out = {}, lv = { garden: 3, sfount: 2, trophyh: 5, dock: 1, pen: 4, range: 2 };
    const spots = [...hxLand().keys()].sort((a, b) => hxDist(...hxQR(a)) - hxDist(...hxQR(b)));
    for (const id of Object.keys(lv)) { const k = spots.find(k => { const ch = hxCheck(id, k, st); return ch.ok && !ch.warn.length; }); if (k) { st.b[k] = { id, start: '2026-10-01', ready: '2026-10-03', reps: [t], lv: lv[id], rot: 0 }; out[id] = k; } }
    document.querySelectorAll('dialog[open]').forEach(d => d.close()); save(); view = 'islands'; ui.isTab = 'personal'; render(); return out; }, today);
  await p.waitForFunction(() => HX3.kit && IS3.house === 'hex', null, { timeout: 25000 }).catch(() => { }); await sleep(2500);
  ok(Object.keys(placed).length === 6, '1. all six new buildings fit on the island ' + JSON.stringify(placed));
  ok(await ev(() => ['garden', 'sfount', 'trophyh', 'dock', 'pen', 'range'].every(id => hxItem(id) && hxItem(id).make)), '1b. each has its own model');
  // 2. each level adds its own parts: a level 5 Trophy Hall has more than a level 1 Sky Dock
  const parts = await ev(P => { const n = k => { let c = 0; IS3.world.traverse(o => { let x = o; while (x && !x.userData?.hk) x = x.parent; if (x?.userData.hk === k && o.isMesh) c++; }); return c; }; return { tro: n(P.trophyh), dock: n(P.dock) }; }, placed);
  ok(parts.tro > parts.dock, '2. a level 5 building has more parts ' + JSON.stringify(parts));
  const d1 = await ev(() => { const g = new THREE.Group(), it = hxItem('garden'); lvDress(g, it, 2, 0, 0, 0, 0, 'blue', null, null); const a = g.children[0].children.length; const g5 = new THREE.Group(); lvDress(g5, it, 5, 0, 0, 0, 0, 'blue', null, null); return [a, g5.children[0].children.length]; });
  ok(d1[1] > d1[0], '2b. the garden looks different at level 5 than level 2 ' + JSON.stringify(d1));
  await ev(P => { const [x, z] = hxPos(...hxQR(P.trophyh)); Object.assign(IS3, { yaw: .5, pitch: .62, dist: 20, tgt: [x * .5, z * .5] }); is3draw(); }, placed); await sleep(800);
  await p.screenshot({ path: S + '/i2-island.png' });
  // 3. the Study Garden: Lumen for goal days, harvested into the wallet
  const g = await ev(t => { D.settings.dailyGoal = 30; D.focusLogs = [1, 2, 3].map(i => ({ date: addDays(t, -i), mins: 45, subject: 'Maths' })); save(); const g = i2GardenNow(); return g && { l: g.l, n: g.n }; }, today);
  ok(g && g.n === 3 && g.l > 30, '3. the garden grows Lumen on goal days ' + JSON.stringify(g));
  await ev(P => { ui.hxSel = P.garden; render(); }, placed); await sleep(300);
  ok(await ev(() => !!document.querySelector('#isfull [data-i2="harvest"]')), '3b. the garden popup has a Harvest button');
  await p.screenshot({ path: S + '/i2-garden.png' });
  const w0 = await ev(() => cdWallet().lumen);
  await ev(() => document.querySelector('#isfull .ispop [data-i2="harvest"]').click()); await sleep(300);
  const w1 = await ev(() => ({ l: cdWallet().lumen, left: i2GardenNow().l }));
  ok(w1.l - w0 === g.l && w1.left === 0, '3c. harvesting adds it to your wallet and empties the garden ' + JSON.stringify([w0, w1]));
  // 4. the Streak Fountain: a missed day doesn't break the study streak
  const sk = await ev(t => { D.focusLogs = [1, 2, 4, 5].map(i => ({ date: addDays(t, -i), mins: 45, subject: 'Maths' })); const a = studyStreak(); const st = hxState(), k = Object.keys(st.b).find(k => st.b[k].id === 'sfount'), s = st.b[k]; delete st.b[k]; const b = studyStreak(); st.b[k] = s; return [a, b]; }, today);
  ok(sk[0] === 4 && sk[1] === 2, '4. the fountain saves the study streak from one missed day ' + JSON.stringify(sk));
  const ck = await ev(t => { const base = D.workouts.length; for (const i of [1, 2, 3, 5, 6, 7]) D.workouts.push({ id: 'tw' + i, date: addDays(t, -i), done: true, title: 'Run', sport: 'Run', duration: 30 }); const a = comboInfo().combo; D.workouts.length = base; return a; }, today);
  ok(ck >= 6, '4b. from level 2 it saves the training streak too (' + ck + ')');
  // 5. Sky Dock, Trophy Hall, Critter Pen, Practice Range popups
  await ev(P => { ui.hxSel = P.dock; render(); }, placed); await sleep(200);
  ok(await ev(() => document.querySelectorAll('#isfull .i2dock [data-is="tab"]').length >= 2), '5. the Sky Dock flies to the other islands');
  await ev(P => { ui.hxSel = P.trophyh; render(); }, placed); await sleep(200);
  await ev(() => document.querySelector('#isfull [data-v="i2trophy"]').click()); await sleep(300);
  ok(await ev(() => /Trophy Hall/.test(document.querySelector('#isfull .ispanel')?.innerText || '')), '5b. the Trophy Hall opens your trophies');
  await ev(P => { ui.isPanel = null; ui.hxSel = P.pen; render(); }, placed); await sleep(200);
  ok(await ev(() => /Troops on show/.test(document.querySelector('#isfull .ispop.bp')?.innerText || '')), '5c. the Critter Pen popup shows its troops');
  await ev(P => { ui.hxSel = P.range; render(); }, placed); await sleep(200);
  ok(await ev(() => !!document.querySelector('#isfull [data-i2="practise"][data-lv="4"]')), '5d. a level 2 Practice Range practises on a level 4 fortress');
  await p.screenshot({ path: S + '/i2-range.png' });
  // 6. the build tray: new cards in their tabs
  await ev(() => { ui.hxSel = null; ui.isPanel = 'shop'; ui.btTab = { personal: 'army' }; render(); }); await sleep(300);
  const army = await ev(() => document.querySelector('#isfull .bt-cards').innerText);
  ok(/Critter Pen/.test(army) && /Practice Range/.test(army) && /War Camp/.test(army), '6. the Army tab has the pen, the range and what\'s coming');
  await p.waitForFunction(() => document.querySelectorAll('#isfull .bt-card .lvpic img').length >= 2, null, { timeout: 15000 }).catch(() => { });
  await p.screenshot({ path: S + '/i2-tray-army.png' });
  await ev(() => { ui.btTab = { personal: 'perk' }; render(); }); await sleep(300);
  ok(await ev(() => /Streak Fountain/.test(document.querySelector('#isfull .bt-cards').innerText) && /Trophy Hall/.test(document.querySelector('#isfull .bt-cards').innerText)), '6b. the Perks tab has the fountain and trophy hall');
  // 7. wall levels on your island
  const wl = await ev(() => { const st = hxState(), ring = [...hxLand().keys()].filter(k => hxDist(...hxQR(k)) === 3); for (const k of ring) if (hxAt(k, st).kind === 'grass') st.b[k] = { id: 'wall', start: today(), ready: today(), reps: [], lv: 1, rot: 0 }; save(); ui.isPanel = null; ui.hxSel = ring.find(k => st.b[k]?.id === 'wall'); render(); return !!document.querySelector('#isfull [data-i2="wallup"]'); });
  ok(wl, '7. a wall\'s popup offers a wall upgrade');
  await ev(() => document.querySelector('#isfull [data-i2="wallup"]').click()); await sleep(400);
  ok(await ev(() => hxState().wlv === 2), '7b. every wall goes up to level 2 at once');
  await ev(() => { hxState().wlv = 5; save(); ui.hxSel = null; HX3.sig = ''; render(); Object.assign(IS3, { yaw: .4, pitch: .7, dist: 26, tgt: [0, 0] }); is3draw(); }); await sleep(800);
  await p.screenshot({ path: S + '/i2-walls.png' });
  // 8. the house island
  const term = await ev(() => { hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; return hiTerm().id; });
  const T = (at, lv) => ({ s: '2026-10-01', r: today, reps: [], by: 'eli', lv, at });
  H.flinders = { c: { u1: { n: 'eli', l: 40000, e: 40000 }, u2: { n: 'sam', l: 3000, e: 1000 } }, ld: { t: term, u: ['eli'] }, sp: { l: 0, e: 0 }, b: { _rd: ['1,0', '2,0', '-1,0', '-2,0'], _wl: ['5,0', '4,1', 'g3,2'], banner: T('3,0', 2), gatehouse: T('0,3', 3), messhall: T('-3,0', 5), heroes: T('0,-3', 4), 'guard.1': T('-3,3', 2) } };
  await ev(() => { HI.at = 0; HI.err = ''; HI.h = ''; view = 'islands'; ui.isTab = 'house'; ui.isPanel = null; ui.isSel = null; render(); });
  await p.waitForFunction(() => HI.doc && IS3.house === 'hexh', null, { timeout: 25000 }).catch(() => { }); await sleep(1500);
  const why = await ev(() => sgOffWhy() ? (/War Room/.test(sgCallWhy.toString()) ? 'War Room (sieges are off today: ' + sgOffWhy() + ')' : 'no check') : sgCallWhy());
  ok(/War Room/.test(why), '8. a siege vote needs a War Room: ' + why);
  const ch = await ev(() => { const d = JSON.parse(JSON.stringify(HI.doc)); d.b.warroom = { s: '2026-10-01', r: today(), reps: [], by: 'eli', lv: 3, at: '2,-2' }; return [i2Chest(HI.doc), i2Chest(d)]; });
  ok(ch[1].l < ch[0].l, '8b. a level 3 War Room makes the war chest cheaper ' + JSON.stringify(ch));
  const sw = await ev(() => { const W = sgWorld(), gate = W.S.find(s => s.kind === 'gate'), wall = W.S.find(s => s.kind === 'wall'), g = W.S.find(s => s.guard); return { gate: gate?.hp, wall: wall?.hp, see: g?.guard.see, slots: hhSlots().guard }; });
  ok(sw.gate > 220 * 1.5 && sw.see > 2.4 && sw.slots >= 1, '8c. the Gatehouse and Mess Hall make gates tougher, guards see further and add a guard post ' + JSON.stringify(sw));
  await ev(() => { ui.isSel = 'heroes'; render(); }); await sleep(300);
  await ev(() => document.querySelector('#isfull [data-v="i2heroes"]')?.click()); await sleep(300);
  ok(await ev(() => /eli/.test(document.querySelector('#isfull .i2heroes')?.innerText || '')), '8d. the Hall of Heroes lists the top contributors');
  // 9. house decorations and house wall levels
  await ev(() => { ui.isSel = null; ui.isPanel = 'shop'; ui.btTab = { house: 'decor' }; render(); }); await sleep(300);
  ok(await ev(() => document.querySelectorAll('#isfull [data-i2="hdeco"]').length >= 10 && /Hall of Heroes/.test(document.querySelector('#isfull .bt-cards').innerText)), '9. the house Decor tab has decorations and the Hall of Heroes');
  await p.waitForFunction(() => document.querySelectorAll('#isfull .bt-card .lvpic img').length >= 4, null, { timeout: 15000 }).catch(() => { });
  await p.screenshot({ path: S + '/i2-house-decor.png' });
  const dec = await ev(() => { const st = hhSt(), k = [...hhLand().keys()].find(k => hxDist(...hxQR(k)) === 2 && sgTfPlan(k, 'd:statue', st).nx); return k && { k, pl: sgTfPlan(k, 'd:statue', st) }; });
  ok(dec && dec.pl.nx.d === 'statue' && dec.pl.x > 0, '9b. a decoration brush puts a statue on a hex, priced from the pool');
  H.flinders.b._sg = { tf: { [dec.k]: { d: 'statue' } } };
  await ev(D0 => { HI.doc.b._sg = { tf: { [D0.k]: { d: 'statue' } } }; HX3.sig = ''; ui.isPanel = 'shop'; ui.btTab = { house: 'def' }; render(); }, dec); await sleep(300);
  ok(await ev(() => !!document.querySelector('#isfull .bt-tray [data-i2="wallup"][data-h="1"]')), '9c. the Defence tab can upgrade the house walls');
  await ev(() => document.querySelector('#isfull .bt-tray [data-i2="wallup"]').click()); await sleep(800);
  ok(H.flinders.b._sg?.wl === 2 && H.flinders.b._sg?.tf, '9d. the house walls go to level 2, decorations kept ' + JSON.stringify(H.flinders.b._sg));
  ok(await ev(() => Object.keys(HI.doc.b).length <= 40), '9e. the house document stays within 40 entries');
  await ev(() => { ui.isPanel = null; ui.isSel = null; HX3.sig = ''; render(); Object.assign(IS3, { yaw: .9, pitch: .75, dist: 36, tgt: [0, 0] }); is3draw(); }); await sleep(900);
  await p.screenshot({ path: S + '/i2-house.png' });
  // 10. the fortified test island still works
  await ev(() => sgFortGo(5)); await sleep(1500);
  ok(await ev(() => SG_VIS?.why === 'fort' && ui.isPanel === 'sgtest' && !!document.querySelector('#isfull [data-sga="go"]')), '10. the fortified test island and Lead an army still work');
  ok(!errs.length, '11. no page errors' + (errs.length ? '\n' + errs.slice(0, 3).join('\n') : ''));
  await b.close(); app.kill(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
