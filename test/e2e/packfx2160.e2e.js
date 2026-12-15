// 2.160: the new pack opening (shop.js shopReveal): tear, charge, burst, flips, summary, skip.
// Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node test/e2e/packfx2160.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47961' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: SH ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47961/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true; document.getElementById('whatsNew')?.close?.();
    const k = knS(); k.dxp['2020-01-01'] = 9000; k.seenLv = 99; const s = cdState(); s.got = { l: 90000, e: 90000 }; s.spent = { l: 0, e: 0 }; s.packs = { n: 0 };
    const st = ftState(); st.own = ['spark', 'jab']; st.eq = { spell: ['spark'], move: ['jab'] }; st.gear = []; st.wear = {}; st.leg = {}; save();
    D.settings.lowQuality = false; D.settings.ccCalm = false; ccApplyCalm(); bwOpen('market'); });
  await sleep(900);
  const shot = async n => { if (SH) await p.screenshot({ path: `${SH}/${n}.png` }); };
  const cls = () => p.evaluate(() => document.getElementById('packov')?.className || '');
  try {
    // a staged Legend pack so the screenshots show every rarity: real cards from the game, a legendary last-but-one
    await p.evaluate(() => {
      const L = r => COSMETICS.find(c => c.price && c.cat !== 'skin' && ccRar(c.rar) === r) || COSMETICS[0];
      const card = (r, nu) => ({ r, nu, bl: nu ? 0 : 40, html: ccLook(L(r), { own: true, tag: nu ? 'New!' : 'Duplicate', foot: nu ? '<button class="btn small">Wear</button>' : '<span class="cc-how">+40 back</span>' }) });
      window._cards = [card('uncommon', 1), card('rare', 1), card('common', 0), card('legendary', 1), card('epic', 1)];
      shopReveal('legend', window._cards);
    });
    await sleep(900); await shot('1-pack-ready');
    ok(/ready/.test(await cls()) && await p.evaluate(() => !!document.querySelector('#packov .pk-pack') && getComputedStyle(document.querySelector('#packov .pk-cards')).display === 'none'), '1. the pack waits to be torn, cards hidden');
    await p.click('#packov .pk-pack', { force: true }); await sleep(1500);
    ok(/shake/.test(await cls()) && /t4/.test(await cls()), '2. clicking the pack charges it at tier 4 (legendary hint)'); await shot('2-pack-charging');
    await p.waitForFunction(() => document.getElementById('packov').classList.contains('torn')); await sleep(150); await p.evaluate(() => document.getAnimations().forEach(a => a.pause()));
    ok(/open/.test(await cls()) && await p.evaluate(() => document.querySelectorAll('#packov .pk-parts i').length > 30), '3. it tears with a burst of sparks'); await shot('3-pack-burst'); await p.evaluate(() => document.getAnimations().forEach(a => a.play()));
    await sleep(1600); await shot('4-cards-dealt');
    ok(await p.evaluate(() => document.querySelectorAll('#packov .pk-c:not(.up)').length === 5), '4. five cards dealt face down');
    await p.click('#packov .pk-c[data-i="1"]', { force: true }); await sleep(700); await shot('5-rare-flip');
    ok(await p.evaluate(() => document.querySelector('#packov .pk-c[data-i="1"]').classList.contains('up') && !!document.querySelector('#packov .pk-c[data-i="1"] .pk-new')), '5. a rare flips at once and shows NEW!');
    await p.click('#packov .pk-c[data-i="3"]', { force: true }); await sleep(500);
    ok(await p.evaluate(() => document.querySelector('#packov .pk-c[data-i="3"]').classList.contains('chg')), '6. a legendary charges up before it flips'); await shot('6-legendary-charging');
    await p.waitForFunction(() => document.querySelector('#packov .pk-c[data-i="3"]').classList.contains('up')); await sleep(150);
    ok(await p.evaluate(() => document.querySelector('#packov .pk-c[data-i="3"]').classList.contains('up') && /legendary/i.test(document.querySelector('#packov .pk-banner')?.textContent || '')), '7. the legendary flips with a LEGENDARY! banner'); await shot('7-legendary-reveal');
    await sleep(1400);
    // Flip all: the epic (the best one left) goes last
    const order = await p.evaluate(() => new Promise(res => { const seen = [], pre = [...document.querySelectorAll('#packov .pk-c.up')].map(c => c.dataset.i); const mo = new MutationObserver(() => document.querySelectorAll('#packov .pk-c.up').forEach(c => { if (!seen.includes(c.dataset.i) && !pre.includes(c.dataset.i)) seen.push(c.dataset.i); })); mo.observe(document.getElementById('packov'), { subtree: true, attributes: true, attributeFilter: ['class'] }); document.querySelector('#packov [data-pk=all]').click(); setTimeout(() => { mo.disconnect(); res(seen); }, 3200); }));
    ok(order.slice(-1)[0] === '4' && order.length === 3, '8. Flip all saves the best card for last ' + order.join());
    await sleep(800); await shot('8-summary');
    const sum = await p.evaluate(() => ({ all: document.getElementById('packov').classList.contains('all'), txt: document.querySelector('#packov .pk-sum').innerText, best: document.querySelector('#packov .pk-c.best')?.dataset.i, crown: getComputedStyle(document.querySelector('#packov .pk-c.best .pk-crown')).display }));
    ok(sum.all && /5 cards/.test(sum.txt) && /4 new/.test(sum.txt) && /Legendary/.test(sum.txt) && /40/.test(sum.txt) && sum.best === '3' && sum.crown === 'block', '9. the summary counts cards, new ones and refunds, and crowns the legendary ' + JSON.stringify(sum));
    await p.keyboard.press('Escape'); await sleep(200);
    ok(!(await p.evaluate(() => !!document.getElementById('packov'))), '10. Esc closes the summary');
    // skip at any point: Esc on a fresh pack jumps to the summary
    await p.evaluate(() => shopBuyPack('look', 0)); await sleep(300);
    await p.keyboard.press('Escape'); await sleep(200);
    ok(await p.evaluate(() => { const ov = document.getElementById('packov'); return ov && ov.classList.contains('all') && !ov.querySelector('.pk-c:not(.up)'); }), '11. Esc (or Skip) on an unopened pack jumps straight to the summary');
    await p.evaluate(() => shopPkClose());
    // keyboard: Space tears, then flips the next card
    await p.evaluate(() => shopBuyPack('scout', 0)); await sleep(300);
    await p.keyboard.press('Space'); await sleep(2000);
    await p.keyboard.press('Space'); await sleep(200);
    await p.keyboard.press('Space'); await sleep(1600);
    ok(await p.evaluate(() => document.getElementById('packov')?.classList.contains('all')), '12. Space tears the pack and flips each card');
    await p.click('#packov .pk-again', { force: true }); await sleep(300);
    ok(await p.evaluate(() => document.getElementById('packov')?.classList.contains('ready') && shopSt().n === 3), '13. Open another starts a fresh pack');
    // closing mid-opening leaves nothing behind
    await p.click('#packov .pk-pack', { force: true }); await sleep(200); await p.evaluate(() => shopPkClose()); await sleep(2500);
    ok(await p.evaluate(() => !document.getElementById('packov') && !document.querySelector('.pk-parts,.pk-banner')), '14. closing mid-opening leaves nothing behind');
    // Reduce card effects: straight to the summary
    await p.evaluate(() => { D.settings.ccCalm = true; ccApplyCalm(); shopBuyPack('look', 0); }); await sleep(200);
    ok(await p.evaluate(() => { const ov = document.getElementById('packov'); return ov.classList.contains('all') && ov.classList.contains('calm'); }), '15. Reduce card effects opens straight to the summary');
    await shot('9-calm'); await p.evaluate(() => shopPkClose());
    // a real pack still credits what it shows (contents unchanged)
    const real = await p.evaluate(() => { D.settings.ccCalm = false; ccApplyCalm(); const n0 = Object.keys(D.arena.owned || {}).length; shopBuyPack('look', 0); const ov = document.getElementById('packov'); const nu = ov.querySelectorAll('.pk-new').length; shopPkClose(); return { nu, got: Object.keys(D.arena.owned || {}).length - n0 }; });
    ok(real.nu === real.got, '16. NEW! badges match the looks actually added ' + JSON.stringify(real));
  } catch (e) { ok(false, 'threw: ' + e.message); }
  ok(!errs.length, 'no page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
