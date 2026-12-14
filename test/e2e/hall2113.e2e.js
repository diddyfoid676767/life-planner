// 2.113 the Hall as one full-screen page: knight on the left, every section on the right, no more window + tabs.
// Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node test/e2e/hall2113.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47921' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47921/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true; });
  const shot = async n => { if (SH) { await p.evaluate(() => document.getElementById('knlv')?.remove()); await p.screenshot({ path: `${SH}/${n}.png` }); } };
  // a level 12 knight with some Lumen, Ember and gear
  await p.evaluate(() => {
    const k = knS(); k.dxp['2020-01-01'] = 9000; k.seenLv = 99;
    const s = cdState(); s.got = s.got || { l: 0, e: 0 }; s.got.l += 3000; s.got.e += 3000;
    const st = ftState(); st.gear.push({ id: 'hg1', slot: 'head', n: 'Scholar Hood', e: '🎓', r: 'rare', b: { sp: .05 } }, { id: 'hg2', slot: 'chest', n: 'Iron Plate', e: '🦺', r: 'common', b: { hp: 10 } }, { id: 'hg3', slot: 'head', n: 'Old Helm', e: '🪖', r: 'common', b: { dr: .02 } });
    st.wear.chest = 'hg2'; save();
  });

  // 1. the Hall building opens the page, not a small window
  await p.evaluate(() => bwOpen('hall')); await sleep(2500);
  ok(await p.evaluate(() => view === 'profile' && !!document.querySelector('.hall') && !document.querySelector('.bw')), '1. the Hall opens as one page');
  const box = await p.evaluate(() => { const r = document.querySelector('.content').getBoundingClientRect(); return { w: r.width, h: r.height }; });
  ok(box.w > 1300 && box.h > 850, `1b. it fills the screen (${Math.round(box.w)} x ${Math.round(box.h)})`);
  ok(await p.evaluate(() => document.body.classList.contains('hall-on') && getComputedStyle(document.getElementById('hudc')).display === 'none'), '1c. the HUD counters step aside (the page shows them)');
  ok(await p.evaluate(() => ['gear', 'stats', 'tal', 'skills', 'looks', 'class', 'rec', 'grades', 'acct'].every(id => document.getElementById('hsec-' + id))), '1d. every section is on the one page');
  ok(await p.evaluate(() => ['gear', 'stats', 'tal', 'skills', 'looks', 'class'].every(id => document.querySelector(`#hsec-${id} .hsec-b`)) && !document.querySelector('#hsec-rec .hsec-b')), '1e. everyday sections open, Records/Grades/Account folded');
  await p.waitForFunction(() => AV3.hero || AV3.fig, null, { timeout: 30000 }).catch(() => { }); await sleep(800);
  ok(await p.evaluate(() => !!document.querySelector('.hall-l .pfstage.has3d')), '1f. your 3D knight stands on the left');
  ok(await p.evaluate(() => [...document.querySelectorAll('.hall-chip')].some(c => /talent point/.test(c.textContent))), '1g. a header chip says talent points are waiting');
  await shot('hall-top');

  // 2. gear: click a slot, preview, wear, forge, all on the page
  await p.click('.gs[data-v="head"]'); await sleep(500);
  ok(await p.evaluate(() => document.querySelectorAll('#hsec-gear .hgrow').length === 2), '2. clicking Head lists the two head pieces right there');
  await p.click('[data-ft="try"][data-id="hg1"]'); await sleep(600);
  ok(await p.evaluate(() => /Previewing/.test(document.querySelector('.hall-lb').textContent)), '2b. preview shows under the knight');
  await shot('hall-gear');
  await p.click('#hsec-gear [data-ft="wear"][data-id="hg1"]'); await sleep(400);
  ok(await p.evaluate(() => ftState().wear.head === 'hg1'), '2c. wear it');
  const l0 = await p.evaluate(() => cdWallet().ember);
  await p.click('#hsec-gear [data-kn="forge"][data-id="hg1"]'); await sleep(400);
  const fg = await p.evaluate(() => ({ f: ftState().gear.find(x => x.id === 'hg1').f, e: cdWallet().ember }));
  ok(fg.f === 1 && fg.e < l0, `2d. forge it to +1 from the same list (+${fg.f}, ember ${l0} to ${fg.e})`);

  // 3. talents on the page
  await p.click('.hall-chip'); await sleep(900);
  const pts0 = await p.evaluate(() => knPoints());
  await p.click('.kn-node[data-id="g1"]'); await sleep(400);
  ok(await p.evaluate(p0 => knPoints() === p0 - 1 && knS().tal.g1 === 1, pts0), '3. spend a talent point in the Talents section');
  ok(await p.evaluate(() => { const r = document.querySelector('.hall-r'), s = document.getElementById('hsec-tal'); return Math.abs(r.scrollTop - (s.offsetTop - 8)) < 400; }), '3b. the chip scrolled to Talents');

  // 4. fold and open a section, and the jump bar opens folded ones
  await p.click('#hsec-stats .hsec-h'); await sleep(300);
  ok(await p.evaluate(() => !document.querySelector('#hsec-stats .hsec-b')), '4. a section folds');
  await p.click('#hsec-stats .hsec-h'); await sleep(300);
  await p.click('.hall-nav [data-v="rec"]'); await sleep(900);
  ok(await p.evaluate(() => !!document.querySelector('#hsec-rec .hsec-b [data-v="training"]')), '4b. the jump bar opens Records (a summary since 2.127)');
  await p.click('.hall-nav [data-v="grades"]'); await sleep(600);
  await p.click('.hall-nav [data-v="acct"]'); await sleep(900);
  ok(await p.evaluate(() => !!document.querySelector('#hsec-grades .hsec-b') && !!document.querySelector('#hsec-acct .hsec-b input[data-setting="name"]')), '4c. Grades and Account open with no problem');
  ok(!(await p.evaluate(() => !!document.querySelector('.pageerr'))), '4d. no page error');
  await shot('hall-bottom');

  // 5. spells shop and looks
  await p.click('.hall-nav [data-v="skills"]'); await sleep(700);
  ok(await p.evaluate(() => !!document.querySelector('#hsec-skills [data-shop=tab][data-v=spell]')), '5. the spells section links to the Shop (2.155)');
  await p.click('#hsec-skills [data-shop=tab][data-v=spell]'); await sleep(400);
  ok(await p.evaluate(() => view === 'shop' && document.querySelectorAll('#shop-spell .ccshop .cc').length === 11), '5b. it opens the Shop on Spells');
  await p.evaluate(() => bwOpen('hall')); await sleep(800);
  await p.click('.hall-lbtn [data-v="looks"]'); await sleep(800);
  await p.click('#hsec-looks [data-pf="cat"][data-v="hair"]'); await sleep(400);
  ok(await p.evaluate(() => document.querySelectorAll('#hsec-looks .pfitem').length > 3), '5c. Looks shows hair styles on the page');
  await shot('hall-looks');

  // 6. the old ways in still land here
  await p.evaluate(() => { view = 'islands'; render(); }); await sleep(400);
  await p.evaluate(() => knOpen()); await sleep(800);
  ok(await p.evaluate(() => view === 'profile' && ui.hallSec.tal === 1), '6. C / the level pill open the Hall at Talents');
  await p.evaluate(() => { view = 'islands'; ui.hallSec = {}; render(); }); await sleep(300);
  await p.evaluate(() => { ui.youTab = 'rec'; view = 'profile'; render(); }); await sleep(800);
  ok(await p.evaluate(() => !!document.querySelector('#hsec-rec .hsec-b')), '6b. the Library\'s "Scores and records" link opens Records');
  await p.evaluate(() => { view = 'islands'; render(); }); await sleep(300);
  await p.evaluate(() => bwOpen('market')); await sleep(800);
  const v6 = await p.evaluate(() => view + ' ' + document.querySelectorAll('.shop .shop-tabs button').length + ' ' + (document.querySelector('.pageerr')?.innerText || ''));
  ok(/^shop 8/.test(v6), '6c. the Market opens the Shop (2.155) ' + v6);
  await p.click('.hall-x'); await sleep(500);
  ok(await p.evaluate(() => view === 'islands' && !document.body.classList.contains('hall-on')), '6d. ✕ goes back to the island');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
