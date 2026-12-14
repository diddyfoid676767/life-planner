// 2.152: gym presets (save, start with last weights, weights remembered) and dumbbell exercises.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/presets2152.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47952' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept(d.type() === 'prompt' ? 'Push day' : undefined));
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  await p.goto('http://127.0.0.1:47952/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  await ev(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; view = 'training'; ui.bodyPage = 'gym'; render(); });
  ok(await ev(() => exSearch('dumbbell').length > 5 && EXERCISES.filter(e => /^db/.test(e[0])).length >= 40), 'dumbbell exercises searchable');
  // log a session, save as preset
  await ev(() => { startGym(); const g = gymSession(ui.gymEdit); gymAddEx(g, 'dbincline'); gymAddEx(g, 'dbfly'); g.ex[0].sets = [{ w: 20, r: 8 }, { w: 20, r: 8 }]; g.ex[1].sets = [{ w: 10, r: 12 }]; render(); });
  await p.click('[data-fit="preSave"]'); await sleep(200);
  ok(await ev(() => fitCfg().presets?.length === 1 && fitCfg().presets[0].name === 'Push day' && fitCfg().presets[0].ex.length === 2), 'preset saved');
  await ev(() => { fitCfg().gym = []; ui.gymEdit = null; render(); });
  ok(await p.locator('[data-fit="preStart"]').count() === 1, 'preset shown on gym page');
  await p.click('[data-fit="preStart"]'); await sleep(200);
  ok(await ev(() => { const g = gymSession(ui.gymEdit); return g.ex.length === 2 && g.ex[0].sets[0].w === 20 && g.pre; }), 'started with saved weights');
  await ev(() => { const g = gymSession(ui.gymEdit); g.ex[0].sets.forEach(s => s.w = 22.5); g.ex[1].sets[0].w = 12; finishGym(); });
  ok(await ev(() => { const p = fitCfg().presets[0]; return p.ex[0].sets[0].w === 22.5 && p.ex[1].sets[0].w === 12; }), 'preset remembers new weights');
  ok(await ev(() => document.querySelector('[data-fit="preSave"]') !== null), 'Preset button on past sessions');
  ok(errs.length === 0, 'no page errors ' + errs.join(';'));
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})();
