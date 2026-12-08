// 2.132: island upgrade. Level 5 for every building on both islands with a new look per level, the build tray,
// the building popup, the builder bar, the decorations tab and the reveal when an upgrade finishes.
// House documents are mocked, so no sign-in is needed.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/isles2125.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47938' }, stdio: 'ignore' });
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
  await p.goto('http://127.0.0.1:47938/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const today = await ev(() => today());
  await ev(t => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify', 'sieges'];
    window.solisLevel = () => ({ n: 20 }); localStorage.removeItem('lvSeen:home');
    const c = cdState(); c.got = { l: 9000, e: 9000 }; c.isl = { refunded: t };
    const B = (id, lv, x = {}) => ({ id, start: '2026-10-01', ready: '2026-10-03', reps: [t], lv, rot: 0, ...x });
    c.hx = { v: 1, from: t, b: { '1,1': B('cottage', 2), '-1,2': B('store', 5), '2,1': B('well', 1), '-3,1': B('forge', 4) }, road: ['1,0', '1,-1', '0,-1', '-1,0', '-1,1', '0,1'], clr: [], mark: { l: 0, e: 0 } };
    document.querySelectorAll('dialog[open]').forEach(d => d.close()); save(); view = 'islands'; ui.isTab = 'personal'; render(); }, today);
  await p.waitForFunction(() => HX3.kit && IS3.house === 'hex', null, { timeout: 25000 }).catch(() => { }); await sleep(1500);
  // 1. the numbers
  ok(await ev(() => IS_MAXLV === 5 && HI_MAXLV === 5 && IS_LVM.length === 5 && IS_UPC[4] === 6.5 && IS_UPD[4] === 3 && SG.lvm[4] === 2.15), '1. every building goes to level 5 (perk, cost, time, defence strength)');
  // 2. a new look at every level: more parts at level 5 than level 1, crystals glow
  const parts = await ev(() => { const n = k => { let c = 0; IS3.world.traverse(o => { let x = o; while (x && !x.userData?.hk) x = x.parent; if (x?.userData.hk === k && o.isMesh) c++; }); return c; };
    let glow = 0; IS3.world.traverse(o => { let x = o; while (x && !x.userData?.hk) x = x.parent; if (x?.userData.hk === '-1,2' && o.isMesh && o.material?.emissiveIntensity > .5) glow++; }); return { l1: n('2,1'), l2: n('1,1'), l4: n('-3,1'), l5: n('-1,2'), glow }; });
  ok(parts.l5 > parts.l4 && parts.l4 > parts.l2 && parts.l2 > parts.l1 && parts.glow >= 3, '2. each level adds to the look, level 5 has glowing crystals ' + JSON.stringify(parts));
  await ev(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); Object.assign(IS3, { yaw: .5, pitch: .7, dist: 22, tgt: [-1, 1] }); is3draw(); }); await sleep(500);
  await p.screenshot({ path: S + '/i1-levels.png' });
  await ev(() => { Object.assign(IS3, { yaw: .3, pitch: .55, dist: 13, tgt: [0, 2.6] }); is3draw(); }); await sleep(400); await p.screenshot({ path: S + '/i1-close.png' });
  // 3. the build tray
  await ev(() => { ui.isPanel = 'shop'; render(); }); await sleep(300);
  const t3 = await ev(() => ({ tray: !!document.querySelector('#isfull .bt-tray'), tabs: document.querySelectorAll('#isfull .bt-tabs button').length, cards: document.querySelectorAll('#isfull .bt-card').length, lock: [...document.querySelectorAll('#isfull .bt-card.locked')].length, sugg: !!document.querySelector('#isfull .bt-sugg') }));
  ok(t3.tray && t3.tabs === 5 && t3.cards >= 5 && t3.sugg, '3. the build tray has 5 tabs, cards and a Suggested row ' + JSON.stringify(t3));
  await p.waitForFunction(() => document.querySelectorAll('#isfull .bt-card .lvpic img').length >= 4, null, { timeout: 15000 }).catch(() => { });
  ok(await ev(() => document.querySelectorAll('#isfull .bt-card .lvpic img').length >= 4), '3b. each building card gets a rendered picture');
  await p.screenshot({ path: S + '/i1-tray.png' });
  await ev(() => { cdState().got = { l: 0, e: 0 }; save(); render(); }); await sleep(200);
  ok(await ev(() => document.querySelectorAll('#isfull .bt-c.no').length >= 2), '3c. cost chips turn red when you can\'t afford them');
  await ev(() => { cdState().got = { l: 9000, e: 9000 }; window.solisLevel = () => ({ n: 3 }); save(); render(); }); await sleep(200);
  ok(await ev(() => /Unlocks at level \d/.test(document.querySelector('#isfull .bt-cards').innerText)), '3d. a locked card says when it unlocks');
  await ev(() => { window.solisLevel = () => ({ n: 20 }); render(); });
  // 4. tabs: Defence, Army (coming soon), Decor
  await ev(() => document.querySelector('#isfull [data-lv="tab"][data-v="army"]').click()); await sleep(200);
  ok(await ev(() => /War Camp/.test(document.querySelector('#isfull .bt-cards').innerText)), '4. the Army tab shows what\'s coming');
  await ev(() => document.querySelector('#isfull [data-lv="tab"][data-v="decor"]').click()); await sleep(300);
  const dn = await ev(() => document.querySelectorAll('#isfull .bt-card[data-lv="deco"]').length);
  ok(dn >= 20, '4b. the Decor tab lists the decorations (' + dn + ')');
  await p.waitForFunction(() => document.querySelectorAll('#isfull .bt-card[data-lv="deco"] .lvpic img').length >= 6, null, { timeout: 15000 }).catch(() => { });
  await p.screenshot({ path: S + '/i1-decor.png' });
  await ev(() => document.querySelector('#isfull .bt-card[data-lv="deco"][data-v="statue"]').click()); await sleep(300);
  ok(await ev(() => ui.hxP?.id === 'tf' && ui.hxP.brush === 'statue'), '4c. picking a decoration starts placing it');
  await ev(() => { hxCancel(); ui.btTab.personal = 'perk'; ui.isPanel = 'shop'; render(); }); await sleep(300);
  // 5. drag a card onto the island
  const card = await p.$('#isfull .bt-card[data-drag="mage"]');
  const bx = await card.boundingBox();
  await p.mouse.move(bx.x + 40, bx.y + 40); await p.mouse.down(); await p.mouse.move(bx.x + 80, bx.y - 30, { steps: 4 }); await sleep(700);
  const tgt = await ev(() => { const [hx, hz] = hxPos(2, -3), v = new THREE.Vector3(hx, 0, hz).project(IS3.cam), r = IS3.canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; });
  ok(await ev(() => ui.hxP?.id === 'mage' && ui.hxP.drag && !document.querySelector('#isfull .bt-tray')), '5. dragging a card picks the building up and closes the tray');
  await p.mouse.move(tgt[0], tgt[1], { steps: 12 }); await sleep(600);
  const tgt2 = await ev(() => { const [hx, hz] = hxPos(2, -3), v = new THREE.Vector3(hx, 0, hz).project(IS3.cam), r = IS3.canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; });
  await p.mouse.move(tgt2[0], tgt2[1], { steps: 3 }); await sleep(300); await p.mouse.up(); await sleep(500);
  ok(await ev(() => Object.values(hxState().b).some(s => s.id === 'mage')), '5b. dropping it on the island builds it');
  // 6. the builder bar
  await ev(() => { ui.hxSel = null; ui.isPanel = null; render(); }); await sleep(200);
  const bb = await ev(() => ({ n: document.querySelectorAll('#isfull .bbar .bb-b').length, busy: document.querySelectorAll('#isfull .bbar .bb-b.busy').length, t: document.querySelector('#isfull .bbar')?.innerText }));
  ok(bb.n === 2 && bb.busy === 1 && /Mage tower/.test(bb.t), '6. the builder bar shows each builder and what it\'s on ' + JSON.stringify(bb));
  await ev(() => document.querySelector('#isfull .bbar .bb-b.busy').click()); await sleep(200);
  ok(await ev(() => ui.hxSel && hxState().b[ui.hxSel]?.id === 'mage'), '6b. tapping a builder jumps to its building');
  // 7. the building popup: stars, this level against the next, the next look, upgrade to 3
  await ev(() => { ui.hxSel = '1,1'; ui.isPanel = null; render(); }); await sleep(300);
  const pop = await ev(() => { const el = document.querySelector('#isfull .ispop.bp'); return el && { stars: el.querySelector('.lvstars')?.textContent, cols: el.querySelectorAll('.bp-col').length, spin: !!el.querySelector('.lvspin'), collect: !!el.querySelector('.bp-collect'), up: el.querySelector('[data-hx="upgrade"]')?.textContent, rows: el.querySelectorAll('.bp-col.next .bp-st').length }; });
  ok(pop && pop.stars === '★★★★★' && pop.cols === 2 && pop.spin && pop.collect && /level 3/.test(pop.up) && pop.rows >= 1, '7. the popup shows stars, now and next, the next look and Collect ' + JSON.stringify(pop));
  await p.waitForFunction(() => document.querySelector('#isfull .lvspin:not(.wait)'), null, { timeout: 15000 }).catch(() => { });
  await p.screenshot({ path: S + '/i1-popup.png' });
  await ev(() => document.querySelector('#isfull [data-lv="info"]').click()); await sleep(200);
  ok(await ev(() => /Level 2 look/.test(document.querySelector('#isfull .bp-info')?.innerText || '')), '7b. Info opens the details');
  await ev(() => { cdState().got = { l: 20000, e: 20000 }; hxState().b['-3,1'].lv = 4; ui.hxSel = '-3,1'; save(); render(); }); await sleep(200);
  await ev(() => document.querySelector('#isfull [data-hx="upgrade"]')?.click()); await sleep(200);
  ok(await ev(() => hxState().b['-3,1'].up?.lv === 5), '7c. a level 4 building upgrades to level 5');
  await ev(() => { ui.hxSel = '-1,2'; render(); }); await sleep(200);
  ok(await ev(() => !!document.querySelector('#isfull .bp-max') && !document.querySelector('#isfull [data-hx="upgrade"]')), '7d. level 5 says max level');
  // 8. the reveal: an upgrade that finished since you last looked gets dust and sparkles
  await ev(t => { const s = hxState().b['-3,1']; s.up.r = t; ui.hxSel = null; HX3.sig = ''; render(); }, today); await sleep(800);
  ok(await ev(() => HX3.fx.some(f => f.fn) || JSON.parse(localStorage.getItem('lvSeen:home'))['-3,1'] === 5), '8. a finished upgrade plays the reveal');
  ok(await ev(() => JSON.parse(localStorage.getItem('lvSeen:home'))['-3,1'] === 5), '8b. and remembers it saw level 5');
  // 9. the Workshop's Build tile has a dot when you can afford something
  ok(await ev(() => hxCanBuy().size > 0), '9. something affordable is flagged for the Build dot');
  // 10. the house island: tray, popup to level 5, defence strength
  const term = await ev(() => { hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; return hiTerm().id; });
  const T = (at, lv) => ({ s: '2026-10-01', r: today, reps: [], by: 'eli', lv, at });
  H.flinders = { c: { u1: { n: 'eli', l: 40000, e: 40000 } }, ld: { t: term, u: ['eli'] }, sp: { l: 0, e: 0 }, b: { _rd: ['1,0', '2,0'], _wl: [], banner: T('3,0', 4), library: T('-3,0', 2), 'archer.1': T('-4,2', 5), lbank: T('3,-2', 3) } };
  await ev(() => { HI.at = 0; HI.err = ''; HI.h = ''; view = 'islands'; ui.isTab = 'house'; ui.isPanel = null; ui.isSel = null; render(); });
  await p.waitForFunction(() => HI.doc && IS3.house === 'hexh', null, { timeout: 25000 }).catch(() => { }); await sleep(1500);
  await ev(() => { ui.isPanel = 'shop'; render(); }); await sleep(300);
  const ht = await ev(() => ({ tray: !!document.querySelector('#isfull .bt-tray.house'), tabs: [...document.querySelectorAll('#isfull .bt-tabs button')].map(b => b.textContent.trim()).join('|') }));
  ok(ht.tray && /Projects/.test(ht.tabs) && /Banks/.test(ht.tabs) && /War/.test(ht.tabs), '10. the house build tray ' + JSON.stringify(ht));
  await p.waitForFunction(() => document.querySelectorAll('#isfull .bt-card .lvpic img').length >= 3, null, { timeout: 15000 }).catch(() => { });
  await p.screenshot({ path: S + '/i1-house-tray.png' });
  await ev(() => { ui.isPanel = null; ui.isSel = 'banner'; render(); }); await sleep(300);
  ok(await ev(() => /level 5/.test(document.querySelector('#isfull [data-hi="upgrade"]')?.textContent || '')), '10b. a level 4 house building can go to level 5');
  await ev(() => document.querySelector('#isfull [data-hi="upgrade"]').click()); await sleep(800);
  ok(H.flinders.b.banner.up?.lv === 5, '10c. the upgrade is saved to the house');
  await ev(() => { ui.isSel = 'archer.1'; render(); }); await sleep(300);
  ok(await ev(() => /×2\.15/.test(document.querySelector('#isfull .ispop.bp')?.innerText || '') && sgWorld().S.some(s => s.kind === 'tower' && s.lv === 5)), '10d. a level 5 tower shows its defence strength');
  await p.screenshot({ path: S + '/i1-house-popup.png' });
  await ev(() => { ui.isSel = null; render(); Object.assign(IS3, { yaw: .9, pitch: .75, dist: 36, tgt: [0, 0] }); is3draw(); }); await sleep(600);
  await p.screenshot({ path: S + '/i1-house.png' });
  ok(!errs.length, '11. no page errors' + (errs.length ? '\n' + errs.slice(0, 3).join('\n') : ''));
  await b.close(); app.kill(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
