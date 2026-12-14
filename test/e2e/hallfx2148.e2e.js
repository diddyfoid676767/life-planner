// 2.148: spells, moves and gear in the Hall are cards: hover for details, drag onto a slot (or click a slot, then a
// card), ▶ test-casts, the slot flashes when something goes in, and gear sits round a knight outline that lights up.
// Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node test/e2e/hallfx2148.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47948' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47948/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true; });
  const shot = async n => { if (SH) { await p.evaluate(() => document.getElementById('knlv')?.remove()); await p.screenshot({ path: `${SH}/${n}.png` }); } };
  await p.evaluate(() => {
    const k = knS(); k.dxp['2020-01-01'] = 9000; k.seenLv = 99;
    const s = cdState(); s.got = { l: 3000, e: 3000 };
    const st = ftState(); st.own = ['spark', 'jab', 'bolt', 'calm', 'nova', 'dash', 'cleave', 'flurry']; st.eq = { spell: ['spark', 'bolt'], move: ['jab'] };
    st.gear = [{ id: 'g1', slot: 'head', n: 'Study Cap', e: '🎓', r: 'rare', b: { sp: .08, cr: .05 } }, { id: 'g2', slot: 'chest', n: 'Chestplate', e: '🦺', r: 'common', b: { dr: .03, hp: 15 } },
      { id: 'g3', slot: 'head', n: 'Helm', e: '🪖', r: 'common', b: { dr: .03, hp: 15 } }, { id: 'g4', slot: 'charm', n: 'Seer Orb', e: '🔮', r: 'epic', b: { wk: .19, sp: .12 }, f: 3 }];
    st.wear = { chest: 'g2', charm: 'g4' }; save();
  });
  await p.evaluate(() => { ui.hallSec = { gear: 1, skills: 1 }; bwOpen('hall'); }); await sleep(2500);
  await p.evaluate(() => document.getElementById('knlv')?.remove());
  const eq = () => p.evaluate(() => JSON.parse(JSON.stringify(ftState().eq)));
  try {
    // 1. the cards
    ok(await p.evaluate(() => document.querySelectorAll('#hsec-skills .skslots .sk.spell:not(.empty)').length === 2 && document.querySelectorAll('#hsec-skills .sk.empty').length === 3), '1. two spell cards, one move card and three empty slots');
    ok(await p.evaluate(() => document.querySelectorAll('#hsec-skills .sktray .sk.mini').length === 8), '1b. your collection shows all 8 you own');
    ok(await p.evaluate(() => /total hit/.test(document.querySelector('.skbuild').innerText)), '1c. a build summary sits on top');
    // 2. hover: the details panel
    await p.evaluate(() => document.getElementById('hsec-skills').scrollIntoView()); await sleep(300);
    await p.hover('#hsec-skills .skslots .sk[data-tid="bolt"]'); await sleep(300);
    const tip = await p.evaluate(() => { const t = document.getElementById('hfxtip'); return t && t.classList.contains('show') ? t.innerText : ''; });
    ok(/Logic Bolt/.test(tip) && /Scales with/.test(tip) && /Hits for about/.test(tip) && /Cooldown/.test(tip), '2. hovering a spell shows its details');
    await shot('skills-hover');
    // 3. test cast
    await p.click('#hsec-skills .skslots .sk[data-tid="bolt"] .sk-cast'); await sleep(250);
    ok(await p.evaluate(() => !!document.querySelector('.sk[data-tid="bolt"] .skfly') && /−\d+/.test(document.querySelector('.sk[data-tid="bolt"] .sknum')?.textContent || '')), '3. ▶ flies the spell off with a damage number');
    await shot('skills-cast'); await sleep(1200);
    ok(await p.evaluate(() => !document.querySelector('.skfly')), '3b. and cleans up after');
    await p.evaluate(() => document.querySelector('#hsec-skills .skrows').scrollIntoView({ block: 'start' })); await sleep(300); // keep the tray clear of the Menu button
    // 4. drag a spell from the collection onto a slot (replaces it)
    await p.dragAndDrop('#hsec-skills .sktray .sk[data-tid="nova"]', '#hsec-skills .skslots .sk[data-k="spell"][data-i="1"]'); await sleep(400);
    ok(JSON.stringify((await eq()).spell) === '["spark","nova"]', '4. dragging Supernova onto Logic Bolt swaps it in');
    ok(await p.evaluate(() => document.querySelector('.skslots .sk[data-tid="nova"]')?.classList.contains('pop')), '4b. the slot flashes');
    await shot('skills-dropped');
    // 4c. a move can't go in a spell slot
    await p.dragAndDrop('#hsec-skills .sktray .sk[data-tid="cleave"]', '#hsec-skills .skslots .sk[data-k="spell"][data-i="0"]'); await sleep(300);
    ok(JSON.stringify(await eq()) === '{"spell":["spark","nova"],"move":["jab"]}', '4c. a move dropped on a spell slot does nothing');
    // 5. drag between slots reorders
    await p.dragAndDrop('#hsec-skills .skslots .sk[data-k="spell"][data-i="0"]', '#hsec-skills .skslots .sk[data-k="spell"][data-i="1"]'); await sleep(300);
    ok(JSON.stringify((await eq()).spell) === '["nova","spark"]', '5. dragging one slot onto another swaps them');
    // 6. drag a slot back onto the collection takes it off
    await p.dragAndDrop('#hsec-skills .skslots .sk[data-k="spell"][data-i="1"]', '#hsec-skills .sktray'); await sleep(300);
    ok(JSON.stringify((await eq()).spell) === '["nova"]', '6. dropping a slot on your collection takes it off');
    // 7. click a slot, then a card
    await p.click('#hsec-skills .skslots .sk.empty[data-k="move"][data-i="1"]'); await sleep(300);
    ok(await p.evaluate(() => ui.skSel === 'move-1' && document.querySelector('.skslots .sk.empty[data-k="move"][data-i="1"]').classList.contains('sel')), '7. clicking an empty slot picks it');
    await p.click('#hsec-skills .sktray .sk[data-tid="flurry"]'); await sleep(300);
    ok(JSON.stringify((await eq()).move) === '["jab","flurry"]', '7b. then clicking Flurry puts it there');
    // 7c. a card first when the row is full, then the slot
    await p.evaluate(() => { ftState().eq.move = ['jab', 'flurry', 'dash']; render(); }); await sleep(200);
    await p.click('#hsec-skills .sktray .sk[data-tid="cleave"]'); await sleep(200);
    ok(await p.evaluate(() => ui.skPick === 'cleave'), '7c. with moves full, clicking Cleave holds it');
    await p.click('#hsec-skills .skslots .sk[data-k="move"][data-i="0"]'); await sleep(300);
    ok(JSON.stringify((await eq()).move) === '["cleave","flurry","dash"]', '7d. and clicking a move slot swaps it in');
    // 8. ✕ takes off
    await p.hover('#hsec-skills .skslots .sk[data-k="move"][data-i="2"]'); await p.click('#hsec-skills .skslots .sk[data-k="move"][data-i="2"] .sk-x'); await sleep(300);
    ok(JSON.stringify((await eq()).move) === '["cleave","flurry"]', '8. ✕ takes a move off');
    // 9. gear: the doll, hover, drag a piece on
    await p.evaluate(() => document.getElementById('hsec-gear').scrollIntoView()); await sleep(900); // the panel scrolls smoothly, and scrolling hides the hover panel
    ok(await p.evaluate(() => document.querySelectorAll('#hsec-gear .hdoll .gs').length === 6 && document.querySelectorAll('.hdoll-fig .dz.on').length === 2), '9. six slots round the knight outline, worn parts lit');
    ok(await p.evaluate(() => /Health \+15/.test(document.querySelector('.hdoll-tot').innerText)), '9b. a gear total under it');
    await p.mouse.move(700, 500); await p.mouse.move(720, 520, { steps: 3 }); await sleep(100);
    await p.hover('#hsec-gear .gs[data-k="charm"]'); await sleep(300);
    const gt = await p.evaluate(() => document.getElementById('hfxtip')?.classList.contains('show') ? document.getElementById('hfxtip').innerText : '');
    ok(/Seer Orb/.test(gt) && /Epic/.test(gt) && /\+3/.test(gt), '9c. hovering worn gear shows its buffs');
    await shot('gear-hover');
    await p.click('#hsec-gear .gs[data-k="head"]'); await sleep(400);
    ok(await p.evaluate(() => document.querySelectorAll('#hsec-gear .hgrow[draggable=true]').length === 2 && !!document.querySelector('#hg-g1 .hcmp.up')), '9d. the head list rows are draggable');
    await p.dragAndDrop('#hg-g1', '#hsec-gear .gs[data-k="head"]'); await sleep(500);
    ok(await p.evaluate(() => ftState().wear.head === 'g1' && document.querySelector('.gs[data-k="head"]').classList.contains('on')), '10. dragging the Study Cap onto Head wears it');
    await shot('gear-worn');
    await p.dragAndDrop('#hsec-gear .hglist .hgrow[data-tid="g3"]', '#hsec-gear .gs[data-k="chest"]'); await sleep(300);
    ok(await p.evaluate(() => ftState().wear.chest === 'g2'), '10b. a helm dropped on Chest does nothing');
    // 11. compare chips: Helm vs Study Cap
    await p.hover('#hsec-gear .hglist .hgrow[data-tid="g3"]'); await sleep(300);
    const ct = await p.evaluate(() => document.getElementById('hfxtip')?.innerText || '');
    ok(/Compared with your Study Cap/.test(ct) && /Health \+15/.test(ct), '11. hovering a bag piece compares it with what you wear');
    // 12. ✕ on a worn slot takes it off, and doesn't reopen the list
    await p.hover('#hsec-gear .gs[data-k="charm"]'); await p.click('#hsec-gear .gs[data-k="charm"] .sk-x'); await sleep(400);
    ok(await p.evaluate(() => !ftState().wear.charm && ui.gearSlot === 'head'), '12. ✕ on Charm takes it off');
  } catch (e) { ok(false, 'threw: ' + e.message); }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); app.kill(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
