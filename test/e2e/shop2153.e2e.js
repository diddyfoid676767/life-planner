// 2.153: the Shop page (shop.js): every purchase in one place, packs with card flips, pick-and-buy gear.
// Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node test/e2e/shop2153.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47953' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: SH ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47953/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true; document.getElementById('whatsNew')?.close?.(); });
  const shot = async n => { if (SH) await p.screenshot({ path: `${SH}/${n}.png` }); };
  await p.evaluate(() => {
    const k = knS(); k.dxp['2020-01-01'] = 9000; k.seenLv = 99;
    const s = cdState(); s.got = { l: 5000, e: 5000 }; s.spent = { l: 0, e: 0 }; s.packs = { n: 0 };
    const st = ftState(); st.own = ['spark', 'jab', 'bolt']; st.eq = { spell: ['spark', 'bolt'], move: ['jab'] }; st.gear = []; st.wear = {}; save();
  });
  try {
    // 1. the Market opens the Shop page, with every tab
    await p.evaluate(() => bwOpen('market')); await sleep(800);
    const t = await p.evaluate(() => ({ view, tabs: [...document.querySelectorAll('.shop-tabs button')].map(b => b.dataset.v), packs: document.querySelectorAll('.shop-pack').length }));
    ok(t.view === 'shop' && t.tabs.join() === 'packs,deals,spell,move,looks,gear,island,book' && t.packs === 2, `1. the Market opens the Shop with 8 tabs and 2 packs (${JSON.stringify(t)})`);
    await shot('shop-packs');
    // 2. a look pack: pay, shake, 3 face-down cards, flip them
    await p.evaluate(() => { D.settings.lowQuality = false; D.settings.ccCalm = false; ccApplyCalm(); });
    const w0 = await p.evaluate(() => cdWallet().lumen), own0 = await p.evaluate(() => Object.keys(D.arena.owned || {}).length);
    const sk = await p.evaluate(() => { document.querySelector('.shop-pack [data-shop=open][data-v=look][data-i="0"]').click(); return document.getElementById('packov')?.className; });
    ok(/shake/.test(sk), '2. the pack shakes first ' + sk);
    await sleep(2500);
    const pk = await p.evaluate(() => ({ n: document.querySelectorAll('#packov .pk-c').length, up: document.querySelectorAll('#packov .pk-c.up').length, open: document.getElementById('packov').classList.contains('open') }));
    ok(pk.open && pk.n === 3 && pk.up === 0, `2b. then 3 cards lie face down (${JSON.stringify(pk)})`);
    await shot('pack-down');
    await p.click('#packov .pk-c[data-i="0"]'); await sleep(700);
    ok(await p.evaluate(() => document.querySelectorAll('#packov .pk-c.up').length === 1), '2c. clicking a card flips it');
    await p.click('#packov [data-pk=all]'); await sleep(1200);
    await shot('pack-up');
    const after = await p.evaluate(() => ({ l: cdWallet().lumen, own: Object.keys(D.arena.owned || {}).length, all: document.getElementById('packov').classList.contains('all'), n: shopSt().n }));
    ok(after.all && after.n === 1 && after.own > own0 && after.l <= w0 - 200 + 400, `2d. all flipped, looks added, 200 Lumen paid (${JSON.stringify(after)})`);
    ok(await p.evaluate(() => { const r = shopRollLooks(3); return r.length === 3 && new Set(r.map(c => c.id)).size === 3 && ccRar(r[2].rar) !== 'common'; }), '2e. a look pack has 3 different looks, the third rare or better');
    await p.click('#packov [data-pk=done]'); await sleep(200);
    ok(await p.evaluate(() => !document.getElementById('packov')), '2f. Done closes it');
    // 3. a gear pack
    await p.evaluate(() => { D.settings.ccCalm = true; applyMenu(); });
    await p.click('.shop-pack [data-shop=open][data-v=gear]'); await sleep(400);
    const g = await p.evaluate(() => ({ gear: ftState().gear.length, up: document.querySelectorAll('#packov .pk-c.up').length, w: cdWallet() }));
    ok(g.gear === 2 && g.up === 2, `3. a gear pack gives 2 pieces, shown at once with reduced effects (${JSON.stringify(g)})`);
    await p.keyboard.press('Escape'); await sleep(200);
    ok(await p.evaluate(() => !document.getElementById('packov') && view === 'shop'), '3b. Esc closes the pack, not the Shop');
    await p.evaluate(() => { D.settings.ccCalm = false; applyMenu(); });
    // 4. pick-and-buy gear
    await p.click('.shop-tabs [data-v=gear]'); await sleep(300);
    await p.click('.shop [data-shop=gr][data-v=rare]'); await sleep(300);
    const gc = await p.evaluate(() => document.querySelectorAll('.shop .ccgrid .cc [data-shop=gear]').length);
    ok(gc === 18, `4. 18 gear pieces to pick from (${gc})`);
    await shot('shop-gear');
    const e0 = await p.evaluate(() => cdWallet().ember);
    await p.click('.shop .cc [data-shop=gear][data-v=chest][data-i="0"]'); await sleep(300);
    const gb = await p.evaluate(() => { const x = ftState().gear.at(-1); return { n: x.n, r: x.r, slot: x.slot, e: cdWallet().ember }; });
    ok(gb.n === 'Rare Hoodie' && gb.r === 'rare' && gb.e === e0 - 400, `4b. buying a picked piece gives exactly that, for 400 each (${JSON.stringify(gb)})`);
    // 5. spells and moves
    await p.click('.shop-tabs [data-v=spell]'); await sleep(300);
    ok(await p.evaluate(() => document.querySelectorAll('.shop .ccgrid .cc').length === 11 && !document.querySelector('.shop .seg')), '5. Spells tab: 11 spell cards');
    await p.click('.shop .cc [data-ft=buy][data-id=recall]'); await sleep(300);
    ok(await p.evaluate(() => ftState().own.includes('recall')), '5b. buying a spell works');
    await shot('shop-spells');
    await p.click('.shop-tabs [data-v=move]'); await sleep(300);
    ok(await p.evaluate(() => document.querySelectorAll('.shop .ccgrid .cc').length === 11), '5c. Moves tab: 11 move cards');
    // 6. looks, deals, island, book
    await p.click('.shop-tabs [data-v=looks]'); await sleep(400);
    await p.click('.shop [data-shop=cat][data-v=hat]'); await sleep(400);
    const lk = await p.evaluate(() => ({ n: document.querySelectorAll('.shop .ccgrid .cc').length, buy: document.querySelectorAll('.shop .ccgrid [data-act=buyCos]').length }));
    ok(lk.n > 5 && lk.buy > 0, `6. Looks tab shows every hat as cards (${JSON.stringify(lk)})`);
    await shot('shop-looks');
    const hid = await p.evaluate(() => document.querySelector('.shop .ccgrid [data-act=buyCos]').dataset.id);
    await p.click(`.shop .ccgrid [data-act=buyCos][data-id="${hid}"]`); await sleep(300);
    ok(await p.evaluate(id => ownsCos(id), hid), '6b. buying a look from the Looks tab works');
    await p.click('.shop-tabs [data-v=deals]'); await sleep(400);
    ok(await p.evaluate(() => document.querySelectorAll('.shop .ccshop .cc').length === 6), '6c. This week: 6 deals');
    const did = await p.evaluate(() => cosShop().find(c => !ownsCos(c.id))?.id);
    if (did) { await p.click(`.shop .cc-art[data-id="${did}"]`); await sleep(600); ok(await p.evaluate(id => view === 'profile' && ui.pfTry === id, did), '6d. clicking a deal\'s picture tries it on in the Hall'); await p.evaluate(() => shopOpen('island')); await sleep(400); }
    else await p.evaluate(() => shopOpen('island'));
    ok(await p.evaluate(() => document.querySelectorAll('.shop .ccgrid .cc').length >= 3 && !!document.querySelector('.shop [data-shop=isle][data-v=build]')), '6e. Island tab: island looks and a way to build');
    await shot('shop-island');
    await p.click('.shop-tabs [data-v=book]'); await sleep(400);
    ok(await p.evaluate(() => document.querySelectorAll('.shop .ccbook .cc').length > 5), '6f. Collection tab shows the book');
    // 7. ways in: the Hall's spells section, the Menu ring, Ctrl+K
    await p.evaluate(() => { ui.hallSec = { skills: 1 }; bwOpen('hall'); }); await sleep(800);
    await p.click('#hsec-skills [data-shop=tab][data-v=spell]'); await sleep(400);
    ok(await p.evaluate(() => view === 'shop' && ui.shopTab === 'spell'), '7. the Hall\'s spells section opens the Shop');
    ok(await p.evaluate(() => { const b = [...document.querySelectorAll('#ring > button[data-shell=bw]')].find(x => x.dataset.v === 'market'); return !!b && /Shop/.test(b.innerText) && /6/.test(b.innerText); }), '7b. Shop is in the main Menu ring with key 6');
    await p.evaluate(() => { view = 'islands'; render(); }); await sleep(300);
    await p.keyboard.press('6'); await sleep(500);
    ok(await p.evaluate(() => view === 'shop'), '7c. key 6 opens the Shop');
    const t2 = await p.evaluate(() => { shopOpen('looks'); const t0 = performance.now(); for (let i = 0; i < 5; i++) render(); return (performance.now() - t0) / 5; });
    ok(t2 < 250, `8. the Looks tab renders in ${Math.round(t2)} ms`);
  } catch (e) { ok(false, 'threw: ' + e.message); }
  ok(!errs.length, 'no page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
