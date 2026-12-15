// 2.158: themed packs (shop.js). Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node test/e2e/packs2158.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47958' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47958/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true;
    const k = knS(); k.dxp['2020-01-01'] = 9000; k.seenLv = 99; const s = cdState(); s.got = { l: 90000, e: 90000 }; s.spent = { l: 0, e: 0 }; s.packs = { n: 0 };
    const st = ftState(); st.own = ['spark', 'jab']; st.eq = { spell: ['spark'], move: ['jab'] }; st.gear = []; st.wear = {}; st.leg = {}; save(); D.settings.ccCalm = true; applyMenu(); });
  try {
    const r = await p.evaluate(() => {
      const out = {}, cat = id => COSMETICS.find(c => c.id === id)?.cat;
      for (const id of Object.keys(SHOP_PACKS)) {
        const P = SHOP_PACKS[id], wk = P.week, fr = P.from; P.week = undefined; P.from = undefined;
        const owned0 = Object.keys(D.arena.owned || {}), g0 = ftState().gear.length;
        shopBuyPack(id, 0);
        const cs = [...document.querySelectorAll('#packov .pk-c')], newOwned = Object.keys(D.arena.owned || {}).filter(x => !owned0.includes(x));
        out[id] = { n: cs.length, want: P.slots.length, cats: newOwned.map(cat), gear: ftState().gear.slice(g0).map(g => g.slot), skills: ftState().own.length };
        shopPkClose(); P.week = wk; P.from = fr;
      }
      return out;
    });
    const all = Object.keys(r);
    ok(all.length >= 16 && all.every(id => r[id].n === r[id].want), '1. every pack opens with the right number of cards ' + all.join());
    ok(r.pet.cats.every(c => c === 'pet') && r.scene.cats.every(c => c === 'bg' || c === 'pet') && r.head.cats.every(c => ['hat', 'hair', 'eyes', 'face'].includes(c)) && r.outfit.cats.every(c => ['kit', 'shoes', 'extra'].includes(c)), '2. look packs only give their kind of look ' + JSON.stringify([r.pet.cats, r.scene.cats, r.head.cats, r.outfit.cats]));
    ok(r.armour.gear.join() === 'head,chest,legs' && r.charm.gear[0] === 'charm' && r.charm.gear[1] === 'charm' && ['feet', 'hand'].includes(r.charm.gear[2]), '3. gear packs give their slots ' + JSON.stringify([r.armour.gear, r.charm.gear]));
    // season window and daily deal
    const se = await p.evaluate(() => { const P = SHOP_PACKS.winter, res = {}; for (const d of ['12-15', '01-05', '01-07', '07-01', '11-30', '12-01']) res[d] = shopSeason(P, d); return res; });
    ok(se['12-15'] && se['01-05'] && se['12-01'] && !se['01-07'] && !se['07-01'] && !se['11-30'], '4. the Winter pack is in only from 1 Dec to 6 Jan ' + JSON.stringify(se));
    ok(await p.evaluate(() => { for (let d = 1; d < 30; d++) { const k = shopDay('2026-07-' + String(d).padStart(2, '0')).pack; if (SHOP_PACKS[k].from || SHOP_PACKS[k].week !== undefined) return false; } return true; }), '5. daily deals never pick a limited or weekly pack');
    await p.evaluate(() => bwOpen('market')); await sleep(900);
    const pg = await p.evaluate(() => ({ n: document.querySelectorAll('#shop-packs .shop-pack').length, th: !!document.querySelector('#shop-packs .shop-h h3') && document.querySelectorAll('#shop-packs .shop-h').length === 2, err: /hit a problem/.test(document.body.innerText) }));
    ok(pg.n >= 14 && pg.th && !pg.err, '6. the Packs section shows everyday and themed packs ' + JSON.stringify(pg));
    ok(errs.length === 0, '7. no page errors ' + errs.join('|'));
  } catch (e) { console.log('FAIL exception', e.message); fails++; }
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})();
