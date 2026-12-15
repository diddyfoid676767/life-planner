// 2.157: one scrolling Shop with rotating stock, seven packs, Fortnite-style rarities (shop.js, avatar.js cosDaily).
// Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node test/e2e/shop2157.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47957' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: SH ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47957/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true; document.getElementById('whatsNew')?.close?.(); });
  const shot = async n => { if (SH) await p.screenshot({ path: `${SH}/${n}.png` }); };
  await p.evaluate(() => {
    const k = knS(); k.dxp['2020-01-01'] = 9000; k.seenLv = 99;
    const s = cdState(); s.got = { l: 20000, e: 20000 }; s.spent = { l: 0, e: 0 }; s.packs = { n: 0 };
    const st = ftState(); st.own = ['spark', 'jab']; st.eq = { spell: ['spark'], move: ['jab'] }; st.gear = []; st.wear = {}; st.leg = {}; save();
    D.settings.lowQuality = false; D.settings.ccCalm = false; ccApplyCalm();
  });
  try {
    // 1. rarities: five, in Fortnite order, with uncommon looks, spells and gear
    const rr = await p.evaluate(() => ({ order: CC_RAR_ORDER.join(), ft: FT_RAR.map(r => r[0]).join(), unc: COSMETICS.filter(c => c.rar === 'uncommon').length, sk: FT_SKILLS.filter(s => s.r === 'uncommon').length, lv: FT_GEAR_LV.uncommon }));
    ok(rr.order === 'common,uncommon,rare,epic,legendary' && rr.ft === rr.order && rr.unc > 20 && rr.sk >= 4 && rr.lv === 2, '1. five Fortnite rarities everywhere ' + JSON.stringify(rr));
    ok(await p.evaluate(() => { const st = ftState(); const p1 = ftMakeGear('head', 0, 1), p4 = ftMakeGear('head', 0, 4); const r = p1.r === 'uncommon' && /^Uncommon /.test(p1.n) && p4.r === 'legendary' && st.leg[cdTerm()] === p4.n && ftScrap(p1) === 16; st.gear = []; st.leg = {}; return r; }), '1b. gear can be uncommon, legendary still marks the term, scrap values line up');
    // 2. one page, no tabs: every section is there at once
    await p.evaluate(() => bwOpen('market')); await sleep(900);
    const pg = await p.evaluate(() => ({ view, secs: [...document.querySelectorAll('.shop .shop-sec')].map(s => s.id.slice(5)).join(), jump: document.querySelectorAll('.shop-jump button').length, packs: [...document.querySelectorAll('#shop-packs .shop-pack')].length, err: !!document.querySelector('.shop .hnote')?.innerText.match(/hit a problem/) }));
    ok(pg.view === 'shop' && pg.secs === 'deals,packs,looks,gear,spell,move,island,book' && pg.jump === 8 && pg.packs >= 6, '2. the Shop is one page with 8 sections and 6 or more packs on show ' + JSON.stringify(pg));
    ok(!(await p.evaluate(() => [...document.querySelectorAll('.shop .hnote')].some(n => /hit a problem/.test(n.innerText)))), '2b. no section failed');
    await shot('shop-top');
    await p.click('.shop-jump [data-v=gear]'); await sleep(900);
    const sc = await p.evaluate(() => { const b = document.querySelector('.shop-b'), g = document.getElementById('shop-gear'); return Math.abs(g.getBoundingClientRect().top - b.getBoundingClientRect().top) < 40 && b.scrollTop > 200; });
    ok(sc, '2c. the jump bar scrolls down to a section');
    await shot('shop-gear');
    // 3. weekly packs swap, daily stock rotates, same for everyone
    const rot = await p.evaluate(() => {
      const wk = shopWeekN(), champ = shopPackIn('champion'), leg = shopPackIn('legend');
      const d1 = cosDaily('2026-12-14').map(c => c.id).join(), d2 = cosDaily('2026-12-15').map(c => c.id).join(), d1b = cosDaily('2026-12-14').map(c => c.id).join();
      const r1 = JSON.stringify(shopRack('2026-12-14')), r2 = JSON.stringify(shopRack('2026-12-21'));
      cosDaily(); return { swap: champ !== leg, days: d1 !== d2 && d1 === d1b && d1.split(',').length === 6, rack: r1 !== r2 && shopRack('2026-12-14').length === 6, deal: !!cosDayDeal() && ['rare', 'epic', 'legendary'].includes(cosDayDeal().rar) };
    });
    ok(rot.swap && rot.days && rot.rack && rot.deal, '3. Champion/Legend swap weekly, 6 daily looks change by day, the gear rack by week, a rare+ look of the day ' + JSON.stringify(rot));
    // 4. only in-stock looks can be bought directly
    const stock = await p.evaluate(() => {
      const out = COSMETICS.find(c => c.price && c.cat !== 'skin' && !ownsCos(c.id) && !cosInStock(c.id)), inn = cosDaily().find(c => !ownsCos(c.id));
      const l0 = cdWallet().lumen + cdWallet().ember; buyCos(out.id); const blocked = !ownsCos(out.id) && cdWallet().lumen + cdWallet().ember === l0;
      buyCos(inn.id); return { blocked, bought: ownsCos(inn.id) };
    });
    ok(stock.blocked && stock.bought, '4. a look not in the Shop today can\'t be bought, one in today\'s looks can ' + JSON.stringify(stock));
    const dd = await p.evaluate(() => { const c = cosDayDeal(), p = cosCost(c); return (p.l || p.e) === Math.round((c.price.l || c.price.e) * .6 / 5) * 5; });
    ok(dd, '4b. the Look of the day is 40% off');
    // 5. pack of the day: 25% off, once
    const pd = await p.evaluate(() => {
      const id = shopDay().pack, P = SHOP_PACKS[id], a = shopPackPay(id), w0 = cdWallet();
      shopBuyPack(id, 0); shopPkClose(); const w1 = cdWallet(), b = shopPackPay(id);
      const paid = (w0.lumen - w1.lumen) + (w0.ember - w1.ember);
      return { id, deal: a.deal, after: b.deal, full: (P.pay[0].l || 0) + (P.pay[0].e || 0), cut: a.pay[0].l + a.pay[0].e, again: b.pay[0].l + b.pay[0].e, paidMax: paid };
    });
    ok(pd.deal && !pd.after && pd.cut === Math.round(pd.full * .75 / 5) * 5 * (pd.full > 1000 ? 2 : 1) || pd.deal && !pd.after && pd.cut < pd.full && pd.again === pd.full, '5. the pack of the day is 25% off once, then back to full price ' + JSON.stringify(pd));
    // 6. every pack opens and gives the right kinds of cards
    await p.evaluate(() => { D.settings.ccCalm = true; applyMenu(); });
    const kinds = await p.evaluate(() => {
      const out = {};
      for (const id of Object.keys(SHOP_PACKS)) {
        const P = SHOP_PACKS[id], wk = P.week; if (wk !== undefined) P.week = undefined; // force it in for the test
        const g0 = ftState().gear.length, sk0 = ftState().own.length;
        shopBuyPack(id, 0);
        const cs = [...document.querySelectorAll('#packov .pk-c')], kinds = cs.map(c => c.querySelector('.cc small')?.innerText || '');
        out[id] = { n: cs.length, gear: ftState().gear.length - g0, skills: ftState().own.length - sk0, rs: cs.map(c => [...c.classList].find(x => x.startsWith('r-')).slice(2)) };
        shopPkClose(); P.week = wk;
      }
      return out;
    });
    const k = kinds;
    ok(k.scout.n === 2 && k.look.n === 3 && k.gear.n === 2 && k.gear.gear === 2 && k.mind.n === 3 && k.body.n === 3 && k.champion.n === 4 && k.champion.gear === 1 && k.legend.n === 5 && k.legend.gear === 2, '6. pack sizes and gear counts ' + JSON.stringify(Object.fromEntries(Object.entries(k).map(([a, b]) => [a, [b.n, b.gear, b.skills]]))));
    ok(k.mind.skills === 1 && k.body.skills === 1 && !k.legend.rs.includes('common') && ['epic', 'legendary'].includes(k.legend.rs[4]) && ['rare', 'epic', 'legendary'].includes(k.look.rs[2]), '6b. Mind/Body give a new spell/move, Legend has no commons and ends epic+, Look ends rare+ ' + JSON.stringify([k.mind.rs, k.legend.rs, k.look.rs]));
    // 7. odds: roll lots of cards and check the shape
    const od = await p.evaluate(() => { const c = {}; for (let i = 0; i < 20000; i++) { const r = shopRollR('std'); c[r] = (c[r] || 0) + 1; } const L = {}; for (let i = 0; i < 5000; i++) { const r = shopRollR('legend'); L[r] = (L[r] || 0) + 1; } return { c, L }; });
    ok(Math.abs(od.c.common / 20000 - .45) < .02 && Math.abs(od.c.uncommon / 20000 - .30) < .02 && od.c.legendary > 150 && !od.L.common, '7. std odds about 45/30/17/6.5/1.5, Legend never common ' + JSON.stringify(od));
    // 8. duplicates: with every spell owned, a Mind pack refunds 40%
    const dup = await p.evaluate(() => { const st = ftState(); st.own = FT_SKILLS.map(s => s.id); const l0 = cdWallet().lumen; shopBuyPack('mind', 0); const t = [...document.querySelectorAll('#packov .cc-tag')].map(x => x.innerText); shopPkClose(); return { dupTag: t.includes('Duplicate'), l: l0 - cdWallet().lumen }; });
    ok(dup.dupTag && dup.l < 350, '8. a spell you already have refunds some Lumen ' + JSON.stringify(dup));
    // 9. gear rack: buy one, it sells out for the week
    await p.evaluate(() => { D.settings.ccCalm = false; applyMenu(); render(); });
    const rack = await p.evaluate(() => { const i = shopRack().findIndex(g => g.r !== 'legendary'); const btn = document.querySelector(`#shop-gear [data-shop=gear][data-i="${i}"]`); const n0 = ftState().gear.length; btn?.click(); return { i, had: !!btn, got: ftState().gear.length === n0 + 1 || ftState().gear.length === 40, sold: shopRackSold(i), still: !!document.querySelector(`#shop-gear [data-shop=gear][data-i="${i}"]`) }; });
    ok(rack.had && rack.got && rack.sold && !rack.still, '9. buying from the gear rack works once, then it shows sold out ' + JSON.stringify(rack));
    const dg = await p.evaluate(() => { const b = document.querySelector('#shop-deals [data-shop=dgear]'); const n0 = ftState().gear.length; b?.click(); return { had: !!b, used: shopDealUsed('gear'), gone: !document.querySelector('#shop-deals [data-shop=dgear]') }; });
    ok(dg.had && dg.used && dg.gone, '9b. the gear of the day buys once ' + JSON.stringify(dg));
    // 10. opening animation: a legendary card makes tier 4 with its colour
    const tier = await p.evaluate(() => { shopReveal('legend', [{ r: 'rare', html: '' }, { r: 'legendary', html: '' }]); const ov = document.getElementById('packov'); shopPkTear(ov); const r = { cls: ov.className, tc: ov.style.getPropertyValue('--tc') }; return r; });
    ok(/t4/.test(tier.cls) && /shake/.test(tier.cls) && tier.tc === '#f59f00', '10. a legendary pull shakes at tier 4 in legendary orange ' + JSON.stringify(tier));
    await sleep(300); await shot('pack-legend-shake'); await sleep(2400);
    await p.evaluate(() => shopPkClose());
    await p.evaluate(() => { D.settings.ccCalm = false; applyMenu(); const id = 'look'; shopBuyPack(id, 0); }); await sleep(700);
    await p.click('#packov .pk-pack', { force: true }); await sleep(2900);
    await p.click('#packov [data-pk=all]', { force: true }); await sleep(4500); await shot('pack-look-open');
    await p.keyboard.press('Escape'); await sleep(200);
    // 11. collection is folded and drawn only when opened
    const bk = await p.evaluate(() => document.querySelectorAll('#shop-book .cc').length);
    await p.evaluate(() => { document.querySelector('#shop-book summary').click(); }); await sleep(600);
    const bk2 = await p.evaluate(() => document.querySelectorAll('#shop-book .cc').length);
    ok(bk === 0 && bk2 > 5, `11. the Collection draws only when opened (${bk} then ${bk2})`);
    await p.evaluate(() => { document.querySelector('#shop-book summary').click(); }); await sleep(300);
    // 12. old ways in still work, and the hall's wardrobe marks looks out of stock
    await p.evaluate(() => { ui.hallSec = { skills: 1 }; bwOpen('hall'); }); await sleep(800);
    await p.click('#hsec-skills [data-shop=tab][data-v=spell]'); await sleep(700);
    ok(await p.evaluate(() => view === 'shop' && document.getElementById('shop-spell').getBoundingClientRect().top < 300), '12. the Hall\'s spells button opens the Shop at Spells');
    const t2 = await p.evaluate(() => { shopOpen(); const t0 = performance.now(); for (let i = 0; i < 5; i++) render(); return (performance.now() - t0) / 5; });
    ok(t2 < 250, `13. the whole Shop renders in ${Math.round(t2)} ms`);
    await p.evaluate(() => { ui.pfCat = 'hat'; ui.hallSec = { looks: 1 }; bwOpen('hall'); }); await sleep(1200);
    ok(await p.evaluate(() => /Not in the Shop today|🔄/.test(document.body.innerText)), '14. the wardrobe marks looks that are not in the Shop today');
  } catch (e) { ok(false, 'threw: ' + e.message); }
  ok(!errs.length, 'no page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
