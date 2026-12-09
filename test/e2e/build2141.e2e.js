// 2.141: one Build mode on your island and the house island. B and the Build button turn it on, hovering a hex
// shows a menu of what you can do there, clicking pins it, keys 1-9 run an option, "Build here…" puts the tray
// card straight onto that hex, the dock holds the drag tools, Undo and Done. House documents are mocked.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/build2141.e2e.js DIR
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
  await p.goto('http://127.0.0.1:47941/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const today = await ev(() => today());
  await ev(t => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify', 'sieges'];
    window.solisLevel = () => ({ n: 20 }); try { knS().seenLv = 20; } catch { } localStorage.removeItem('lvSeen:home');
    D.fired = D.fired || {}; for (const d of [addDays(t, -1), t]) { D.fired['bed:s:' + d] = 1; D.fired['bed:w:' + d] = 1; } // no bedtime screen in late-evening runs
    const c = cdState(); c.got = { l: 9000, e: 9000 }; c.isl = { refunded: t };
    const B = (id, lv, x = {}) => ({ id, start: '2026-10-01', ready: '2026-10-03', reps: [t], lv, rot: 0, ...x });
    c.hx = { v: 1, from: t, b: { '1,1': B('cottage', 2), '-1,2': B('store', 5), '2,1': B('well', 1), '-3,1': B('forge', 4) }, road: ['1,0', '1,-1', '0,-1', '-1,0', '-1,1', '0,1'], clr: [], mark: { l: 0, e: 0 } };
    document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.getElementById('knlv')?.remove(); save(); view = 'islands'; ui.isTab = 'personal'; render(); }, today);
  await p.waitForFunction(() => HX3.kit && IS3.house === 'hex', null, { timeout: 25000 }).catch(() => { }); await sleep(1500);
  await ev(() => { document.getElementById('knlv')?.remove(); document.querySelectorAll('#bedov, .bedov').forEach(x => x.remove()); });
  const scr = (q, r) => ev(([q, r]) => { const [hx, hz] = hxPos(q, r), v = new THREE.Vector3(hx, 0, hz).project(IS3.cam), R = IS3.canvas.getBoundingClientRect(); return [R.left + (v.x + 1) / 2 * R.width, R.top + (1 - v.y) / 2 * R.height]; }, [q, r]);
  const at = async k => { const [q, r] = k.split(',').map(Number); return scr(q, r); };
  const menu = () => ev(() => document.getElementById('bmhov')?.innerText || '');
  const free = (fn, skip = []) => ev(([fn, skip]) => { const f = new Function('k', 'a', 'return ' + fn); const ks = []; for (let r = -5; r < 6; r++) for (let q = -5; q < 6; q++) ks.push(q + ',' + r); ks.sort((a, b) => hxDist(...hxQR(a)) - hxDist(...hxQR(b)) || a.localeCompare(b)); return ks.find(k => !skip.includes(k) && hxDist(...hxQR(k)) >= 2 && f(k, hxAt(k))); }, [fn, skip]);
  try {
    // 1. the Build button, then B
    ok(await ev(() => !!document.querySelector('#isfull .bmfab [data-bm="on"]')), '1. a Build button sits by Menu');
    await p.keyboard.press('b'); await sleep(500);
    ok(await ev(() => ui.bm === 'personal' && !!document.querySelector('#isfull .bmdock') && !document.querySelector('#isfull .bmfab') && view === 'islands'), '1b. B turns Build mode on (no Workshop window)');
    // 2. hover open grass: a menu with build, road, decor and terrain options, with prices
    const g = await free("a.kind === 'grass' && hxCheck('mage', k).ok && hxCheck('road', k).ok");
    let [x, y] = await at(g); await p.mouse.move(x, y, { steps: 6 }); await sleep(600);
    const mg = await menu();
    ok(/Build here/.test(mg) && /Road/.test(mg) && /Decor here/.test(mg) && /Forest/.test(mg) && /✦ 5/.test(mg), '2. hovering grass lists what you can do there, with prices');
    await p.screenshot({ path: S + '/bm-hover.png' });
    // 3. hover a building: upgrade with its price, move, turn, details; a click pins it
    await p.mouse.move(700, 120, { steps: 3 }); await sleep(400); // off the island first, so the open menu doesn't sit in the way
    [x, y] = await scr(1, 1); await p.mouse.move(x, y, { steps: 6 }); await sleep(600);
    const mb = await menu();
    ok(/Upgrade to level 3/.test(mb) && /Move/.test(mb) && /Turn/.test(mb) && /Details/.test(mb), '3. hovering a building lists upgrade, move, turn and details');
    await p.mouse.click(x, y); await sleep(400);
    ok(await ev(() => BM.pin === '1,1' && !ui.hxSel && document.getElementById('bmhov')?.classList.contains('pin')), '3b. clicking pins the menu instead of opening the popup');
    await p.mouse.move(x + 200, y + 150, { steps: 4 }); await sleep(400);
    ok(await ev(() => BM.k === '1,1'), '3c. a pinned menu stays when the mouse moves away');
    await p.screenshot({ path: S + '/bm-pin.png' });
    // 4. turn from the menu, then details opens the full popup
    await ev(() => document.querySelector('#bmhov [data-bm="turn"]').click()); await sleep(300);
    ok(await ev(() => hxState().b['1,1'].rot === 1), '4. Turn turns the building');
    await ev(() => document.querySelector('#bmhov [data-hx="sel"]').click()); await sleep(400);
    ok(await ev(() => ui.hxSel === '1,1' && !!document.querySelector('#isfull .ispop.bp') && !document.getElementById('bmhov')), '4b. Details opens the building popup');
    await p.keyboard.press('Escape'); await sleep(300);
    ok(await ev(() => !ui.hxSel && ui.bm === 'personal'), '4c. Esc closes the popup and stays in Build mode');
    // 5. keys: pin grass, press the Road number
    [x, y] = await at(g); await p.mouse.move(x, y, { steps: 4 }); await p.mouse.click(x, y); await sleep(400);
    const ri = await ev(() => [...document.querySelectorAll('#bmhov .bm-a')].findIndex(b => /Road/.test(b.innerText)) + 1);
    const w0 = await ev(() => cdWallet());
    await p.keyboard.press(String(ri)); await sleep(400);
    ok(await ev(g => hxState().road.includes(g), g), `5. key ${ri} lays a road on the hex`);
    ok(await ev(() => /Remove/.test(document.getElementById('bmhov')?.innerText || '')), '5b. the pinned menu now shows the road\'s options');
    await ev(() => document.querySelector('#isfull .bmdock [data-bm="undo"]').click()); await sleep(300);
    ok(await ev(([g, l]) => !hxState().road.includes(g) && cdWallet().lumen === l, [g, w0.lumen]), '5c. Undo takes the road back and refunds it');
    // 6. terrain from the menu, then undo
    await ev(g => { BM.pin = null; bmPin(g); }, g); await sleep(200);
    await ev(() => document.querySelector('#bmhov [data-b="forest"]').click()); await sleep(300);
    ok(await ev(g => hxState().tf?.[g]?.t === 'forest', g), '6. Forest paints the hex');
    await ev(() => document.querySelector('#isfull .bmdock [data-bm="undo"]').click()); await sleep(300);
    ok(await ev(g => !hxState().tf?.[g]?.t, g), '6b. Undo puts the grass back');
    // 7. Build here: the tray opens for that hex and the card goes straight there
    await ev(g => { BM.pin = null; bmPin(g); }, g); await sleep(200);
    await ev(() => document.querySelector('#bmhov [data-bm="buildat"]').click()); await sleep(500);
    ok(await ev(g => ui.isPanel === 'shop' && ui.bmAt === g && /hex you chose/.test(document.querySelector('#isfull .bt-tray').innerText), g), '7. Build here opens the tray for that hex');
    await p.screenshot({ path: S + '/bm-tray.png' });
    await ev(() => { ui.btTab.personal = 'perk'; render(); }); await sleep(200);
    await ev(() => document.querySelector('#isfull [data-hx="buy"][data-id="mage"]').click()); await sleep(500);
    ok(await ev(g => hxState().b[g]?.id === 'mage' && !ui.hxP && ui.isPanel !== 'shop', g), '7b. picking a card builds it on that hex, no extra placing');
    // 8. Decor here
    const g2 = await free("a.kind === 'grass' && tfPlan(k, 'statue').nx", [g]);
    await ev(g => { BM.pin = null; bmPin(g); }, g2); await sleep(200);
    await ev(() => document.querySelector('#bmhov [data-bm="decoat"]').click()); await sleep(400);
    ok(await ev(() => ui.isPanel === 'shop' && ui.btTab.personal === 'decor'), '8. Decor here opens the Decor tab');
    await ev(() => document.querySelector('#isfull .bt-card[data-lv="deco"][data-v="statue"]').click()); await sleep(400);
    ok(await ev(g => hxState().tf?.[g]?.d === 'statue' && !ui.hxP, g2), '8b. the decoration goes straight onto that hex ' + JSON.stringify(await ev(g => ({ tf: hxState().tf?.[g], P: ui.hxP, at: ui.bmAt, t: document.querySelector('.toast, #toast')?.innerText }), g2)));
    // 9. the dock: drag tools sit above it, Done
    await ev(() => document.querySelector('#isfull .bmdock [data-v="road"]').click()); await sleep(300);
    const tb = await ev(() => { const d = document.querySelector('#isfull .bmdock').getBoundingClientRect(), t = document.querySelector('#isfull .hxbar').getBoundingClientRect(); return { on: ui.hxP?.id === 'road', above: t.bottom <= d.top + 2, hl: document.querySelector('#isfull .bmdock [data-v="road"]').classList.contains('on') }; });
    ok(tb.on && tb.above && tb.hl, '9. Roads in the dock starts the road tool, its bar sits above the dock ' + JSON.stringify(tb));
    await p.screenshot({ path: S + '/bm-roads.png' });
    await ev(() => document.querySelector('#isfull .bmdock [data-v="tf"]').click()); await sleep(300);
    ok(await ev(() => ui.hxP?.id === 'tf' && !!document.querySelector('#isfull .tfbar')), '9b. Terrain starts the terrain brushes');
    await ev(() => document.querySelector('#isfull .bmdock [data-v="sel"]').click()); await sleep(300);
    ok(await ev(() => !ui.hxP && ui.bm === 'personal'), '9c. Select goes back to hovering');
    await ev(() => document.querySelector('#isfull .bmdock [data-bm="more"]').click()); await sleep(200);
    ok(await ev(() => /Perks/.test(document.querySelector('#isfull .bm-more')?.innerText || '') && /Lock view/.test(document.querySelector('#isfull .bm-more').innerText)), '9d. More has perks, looks and the view buttons');
    await ev(() => document.querySelector('#isfull .bmdock [data-bm="off"]').click()); await sleep(300);
    ok(await ev(() => !ui.bm && !document.querySelector('#isfull .bmdock') && !!document.querySelector('#isfull .bmfab')), '9e. Exit leaves Build mode');
    // 10. outside Build mode a click still opens the popup as before; the Workshop opens Build mode
    [x, y] = await scr(1, 1); await p.mouse.move(x, y, { steps: 3 }); await p.mouse.click(x, y); await sleep(400);
    ok(await ev(() => ui.hxSel === '1,1' && !document.getElementById('bmhov')), '10. outside Build mode, a click opens the popup as before');
    await ev(() => { ui.hxSel = null; hxOpen('workshop'); }); await sleep(300);
    ok(await ev(() => ui.bm === 'personal' && view === 'islands'), '10b. the Workshop building opens Build mode');
    await p.keyboard.press('b'); await sleep(300);
    ok(await ev(() => !ui.bm), '10c. B again toggles it off');
    await ev(() => { view = 'today'; render(); bwOpen('workshop'); }); await sleep(400);
    ok(await ev(() => ui.bm === 'personal' && view === 'islands'), '10d. B from a page goes to your island in Build mode');
    await ev(() => bmStop()); await sleep(200);
    // 11. the house island
    const term = await ev(() => { hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; return hiTerm().id; });
    const T = (at, lv) => ({ s: '2026-10-01', r: today, reps: [], by: 'eli', lv, at });
    H.flinders = { c: { u1: { n: 'eli', l: 40000, e: 40000 } }, ld: { t: term, u: ['eli'] }, sp: { l: 0, e: 0 }, b: { _rd: ['1,0', '2,0'], _wl: [], banner: T('3,0', 4), library: T('-3,0', 2), 'archer.1': T('-4,2', 5), lbank: T('3,-2', 3) } };
    await ev(() => { HI.at = 0; HI.err = ''; HI.h = ''; view = 'islands'; ui.isTab = 'house'; ui.isPanel = null; ui.isSel = null; render(); });
    await p.waitForFunction(() => HI.doc && IS3.house === 'hexh', null, { timeout: 25000 }).catch(() => { }); await sleep(1500);
    ok(await ev(() => !!document.querySelector('#isfull .bmfab.house')), '11. leaders get a Build button on the house island');
    await ev(() => { ui.hiMenu = 'house'; render(); }); await sleep(200);
    ok(await ev(() => !!document.querySelector('#isfull .hhring [data-bm="on"]') && !document.querySelector('#isfull .hhring [data-hi="tool"]')), '11b. the house menu has one Build mode entry instead of Roads, Walls, Gates and Shape');
    await ev(() => document.querySelector('#isfull .hhring [data-bm="on"]').click()); await sleep(400);
    ok(await ev(() => ui.bm === 'house' && !!document.querySelector('#isfull .bmdock.house')), '11c. it opens house Build mode');
    const hg = await ev(() => { const st = hhSt(); for (let r = -3; r < 4; r++) for (let q = -4; q < 5; q++) { const k = q + ',' + r; if (hxAt(k, st).kind === 'grass' && hxCheck('road', k, st).ok && hxDist(...hxQR(k)) >= 2) return k; } });
    [x, y] = await at(hg); await p.mouse.move(x, y, { steps: 6 }); await sleep(600);
    const mh = await menu();
    ok(/project here/.test(mh) && /Road/.test(mh) && /Wall/.test(mh) && /Forest/.test(mh), '11d. hovering house ground lists projects, roads, walls and land');
    await p.screenshot({ path: S + '/bm-house.png' });
    await p.mouse.click(x, y); await sleep(300);
    await ev(() => document.querySelector('#bmhov [data-bm="paint"][data-v="road"]').click()); await sleep(1200);
    ok(H.flinders.b._rd.includes(hg), '11e. Road from the menu is saved to the house');
    await p.keyboard.press('Escape'); await sleep(200); // unpin, so the menu follows the mouse again
    [x, y] = await scr(3, 0); await p.mouse.move(x, y, { steps: 6 }); await sleep(600);
    ok(/Upgrade to level 5/.test(await menu()), '11f. a house building offers its upgrade ' + (await menu()).slice(0, 80).replace(/\n/g, ' '));
    await p.mouse.click(x, y); await sleep(300);
    await ev(() => document.querySelector('#bmhov [data-hi="upgrade"]').click()); await sleep(1200);
    ok(H.flinders.b.banner.up?.lv === 5, '11g. the upgrade is saved to the house');
    // build a project on a picked hex
    const pid = await ev(() => HI_ITEMS.find(it => !it.slot && !hiCanStart(HI.doc, it))?.id);
    const hg2 = await ev(([hg, pid]) => { const st = hhSt(); for (let r = -4; r < 5; r++) for (let q = -5; q < 6; q++) { const k = q + ',' + r; if (k !== hg && hxAt(k, st).kind === 'grass' && hxCheck(pid, k, st).ok) return k; } }, [hg, pid]);
    await ev(k => { BM.pin = null; bmPin(k); }, hg2); await sleep(200);
    await ev(() => document.querySelector('#bmhov [data-bm="buildat"]').click()); await sleep(400);
    const id = pid; await ev(pid => { ui.btTab.house = hiTabOf(hiItem(pid)); render(); document.querySelector(`#isfull .bt-tray button[data-hi="start"][data-id="${pid}"]`).click(); }, pid); await sleep(1500);
    ok(id && Object.entries(H.flinders.b).some(([k, s]) => k.split('.')[0] === id && s.at === hg2), `11h. Build a project here starts ${id} on that hex`);
    await p.keyboard.press('Escape'); await sleep(300); // closes the new project's card
    ok(await ev(() => ui.bm === 'house' && !ui.isSel && view === 'islands'), '11i. Esc closes the new project\'s card first');
    await p.keyboard.press('Escape'); await sleep(300);
    ok(await ev(() => !ui.bm), '11j. Esc leaves house Build mode');
    // 12. a housemate who isn't a leader gets no Build button
    await ev(() => { HI.doc.ld = { t: hiTerm().id, u: ['someone'] }; HI.doc.c.u2 = { n: 'someone', l: 90000, e: 90000 }; render(); }); await sleep(300);
    const nl = await ev(() => ({ lead: hiAmLeader(), fab: !!document.querySelector('#isfull .bmfab') }));
    ok(!nl.lead ? !nl.fab : true, '12. no Build button for non-leaders ' + JSON.stringify(nl));
    // 13. What's new
    ok(await ev(() => CHANGELOG[0].v === '2.141.0' && CHANGELOG[0].notes.length <= 4), '13. What\'s new has 2.141.0');
  } catch (e) { console.log('ERR', e); fails++; }
  console.log('page errors:', errs.length, errs.slice(0, 3).join('\n---\n'));
  console.log(fails ? fails + ' FAILED' : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})();
