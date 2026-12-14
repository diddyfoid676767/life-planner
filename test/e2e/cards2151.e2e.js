// 2.151: collectible cards (ccard.js): the shops show cards, the Hall has a collection book, and Reduce card effects.
// Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node test/e2e/cards2151.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47951' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: SH ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47951/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true; });
  const shot = async (n, sel) => { if (!SH) return; await p.evaluate(() => document.getElementById('knlv')?.remove()); if (sel) await (await p.$(sel)).screenshot({ path: `${SH}/${n}.png` }); else await p.screenshot({ path: `${SH}/${n}.png` }); };
  await p.evaluate(() => {
    const k = knS(); k.dxp['2020-01-01'] = 9000; k.seenLv = 99;
    const s = cdState(); s.got = { l: 3000, e: 3000 };
    const st = ftState(); st.own = ['spark', 'jab', 'bolt', 'calm', 'nova', 'crown', 'dash', 'cleave', 'flurry']; st.eq = { spell: ['spark', 'bolt'], move: ['jab'] };
    st.gear = [{ id: 'g1', slot: 'head', n: 'Rare Study Cap', e: '🎓', r: 'rare', b: { sp: .08, cr: .05 } }, { id: 'g2', slot: 'chest', n: 'Chestplate', e: '🦺', r: 'common', b: { dr: .03, hp: 15 } }];
    st.wear = { chest: 'g2' }; save();
  });
  await p.evaluate(() => { ui.hallSec = { skills: 1, looks: 1, book: 1 }; ui.hallShop = 1; ui.pfCat = 'shop'; bwOpen('hall'); }); await sleep(2500);
  try {
    // 1. the spells shop is cards (2.155: on the Shop page)
    await p.evaluate(() => shopOpen('spell')); await sleep(600);
    const sh = await p.evaluate(() => { const g = document.querySelector('#shop-spell .ccshop'); return { n: g?.querySelectorAll('.cc').length, buy: g?.querySelectorAll('.cc [data-ft=buy]').length, eqd: g?.querySelectorAll('.cc .cc-got').length, rar: !!g?.querySelector('.cc.r-legendary') }; });
    ok(sh.n === 11 && sh.buy > 0 && sh.eqd === 2 && sh.rar, `1. spells shop shows 11 cards with Buy buttons and 2 equipped (${JSON.stringify(sh)})`);
    await shot('shop-spells', '.shop .shop-b');
    // 1b. buying from a card works
    const before = await p.evaluate(() => cdWallet().lumen);
    await p.click('#shop-spell .ccshop .cc [data-ft=buy][data-id=recall]'); await sleep(300);
    ok(await p.evaluate(b => ftState().own.includes('recall') && cdWallet().lumen === b - 160, before), '1b. Buy on a card buys it');
    await p.evaluate(() => bwOpen('hall')); await sleep(1500);
    // 2. the weekly looks shop is cards; clicking the picture tries it on, Buy buys it
    const ls = await p.evaluate(() => ({ n: document.querySelectorAll('#hsec-looks .ccshop .cc').length, pic: document.querySelectorAll('#hsec-looks .ccshop .cc-pic').length }));
    ok(ls.n === 6 && ls.pic >= 3, `2. weekly looks shop shows 6 cards with pictures (${JSON.stringify(ls)})`);
    const id = await p.evaluate(() => cosShop().find(c => !ownsCos(c.id))?.id);
    if (id) {
    await p.click(`#hsec-looks .cc-art[data-id="${id}"]`); await sleep(300);
    ok(await p.evaluate(id => ui.pfTry === id && !!document.querySelector('#hsec-looks .cc.trying'), id), '2b. clicking a look card\'s picture tries it on');
    await p.evaluate(() => document.querySelector('#hsec-looks .ccshop').scrollIntoView()); await sleep(300);
    await shot('shop-looks', '#hsec-looks .hsec-b');
    await p.click(`#hsec-looks .cc [data-act=buyCos][data-id="${id}"]`); await sleep(300);
    ok(await p.evaluate(id => ownsCos(id), id), '2c. Buy on a look card buys it');
    } else console.log('SKIP 2b/2c: every look in this week\'s deals is already unlocked by level');
    // 3. the collection book
    const bk = await p.evaluate(() => { const B = document.getElementById('hsec-book'); return { tabs: B.querySelectorAll('.ccb-tabs button').length, cards: B.querySelectorAll('.ccgrid .cc').length, lit: B.querySelectorAll('.ccgrid .cc:not(.sil)').length, sum: B.querySelector('.hsec-h small').innerText, head: B.querySelector('.ccb-h').innerText }; });
    ok(bk.tabs === 4 && bk.cards === 11 && bk.lit === 6 && /of/.test(bk.sum) && /Legendary\s*1 of 1/.test(bk.head), `3. book: 4 tabs, 11 spells, 6 lit (with the one just bought), counts per rarity (${JSON.stringify(bk)})`);
    await p.evaluate(() => document.getElementById('hsec-book').scrollIntoView()); await sleep(300);
    await shot('book-spells', '#hsec-book');
    await p.click('#hsec-book .ccb-tabs button[data-v=gear]'); await sleep(300);
    const gb = await p.evaluate(() => ({ n: document.querySelectorAll('#hsec-book .ccgrid .cc').length, lit: [...document.querySelectorAll('#hsec-book .ccgrid .cc:not(.sil) .cc-n')].map(x => x.innerText) }));
    ok(gb.n === 90 && gb.lit.length === 2 && gb.lit.includes('Rare Study Cap'), `3b. gear book: 90 cards (5 rarities since 2.156), the 2 you have lit (${JSON.stringify(gb.lit)})`);
    // gear that drops later goes into the book, and stays after scrapping
    await p.evaluate(() => { const p = ftRollGear(2); ftState().gear = ftState().gear.filter(x => x !== p); ui.lastDrop = ccGearKey(p); render(); }); await sleep(200);
    ok(await p.evaluate(() => !!ccSeen().g[ui.lastDrop] && document.querySelectorAll('#hsec-book .ccgrid .cc:not(.sil)').length === 3), '3c. a dropped piece goes in the book and stays after it is gone');
    await shot('book-gear', '#hsec-book');
    await p.click('#hsec-book .ccb-tabs button[data-v=looks]'); await sleep(400);
    ok(await p.evaluate(() => document.querySelectorAll('#hsec-book .ccgrid .cc').length > 40 && document.querySelectorAll('#hsec-book .ccgrid .cc:not(.sil)').length > 10), '3d. looks book lists every look, owned ones lit');
    await p.click('#hsec-book [data-cc=owned]'); await sleep(300);
    ok(await p.evaluate(() => !document.querySelector('#hsec-book .ccgrid .cc.sil')), '3e. "Only what I have" hides the silhouettes');
    await shot('book-looks', '#hsec-book');
    // 4. only one shimmering legendary at a time, and Reduce card effects turns it off
    await p.click('#hsec-book [data-cc=owned]'); await p.click('#hsec-book .ccb-tabs button[data-v=spell]'); await sleep(300);
    const an = await p.evaluate(() => [...document.querySelectorAll('.ccgrid')].map(g => [...g.querySelectorAll('.cc')].filter(c => getComputedStyle(c, '::after').animationName === 'ccSheen').length));
    ok(an.every(n => n <= 1), `4. at most one always-on shimmer per grid (${an})`);
    await p.evaluate(() => { D.settings.ccCalm = true; applyMenu(); }); await sleep(100);
    ok(await p.evaluate(() => document.body.classList.contains('cc-calm') && [...document.querySelectorAll('.cc')].every(c => getComputedStyle(c, '::after').display === 'none')), '4b. Reduce card effects turns the shimmer off');
    await p.evaluate(() => { D.settings.ccCalm = false; applyMenu(); });
    ok(await p.evaluate(() => { view = 'settings'; ui.setTab = 'look'; render(); return typeof ccCalmPick === 'function' && /Reduce card effects/.test(gfxPick()); }), '4c. the switch is in the graphics settings');
    // 5. a lot of cards stay quick to draw
    const t = await p.evaluate(() => { bwOpen('hall'); ui.ccTab = 'looks'; const t0 = performance.now(); for (let i = 0; i < 5; i++) render(); return (performance.now() - t0) / 5; });
    ok(t < 250, `5. the Hall with the looks book renders in ${Math.round(t)} ms`);
  } catch (e) { ok(false, 'threw: ' + e.message); }
  ok(!errs.length, 'no page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
