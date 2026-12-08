// 2.125: boss fight quality: fast start on weak graphics, adaptive resolution, fast mode, the Graphics setting.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/fightperf2125.e2e.js DIR

const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47932' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  await p.goto('http://127.0.0.1:47932/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1200);
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const shot = n => p.screenshot({ path: S + '/' + n + '.png' });
  const until = async (fn, arg, n = 60) => { for (let i = 0; i < n; i++) { if (await p.evaluate(fn, arg)) return true; await sleep(250); } return false; };
  const ev = (fn, arg) => p.evaluate(fn, arg);
  try {
    await ev(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); document.querySelectorAll('dialog[open]').forEach(d => d.close());
      const st = document.createElement('style'); st.textContent = '.boxfx{display:none!important}'; document.head.appendChild(st); D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game']; save();
      soGolemWeek = () => true; soWeekDef = () => SO_DEFS[SO_BOSS]; // 2.106: every week has its own boss now; this test is Somnus's
      ftState().att = {}; ftState().bonus = {}; delete ftState().soIntroSeen; const s = hsState(); if (!s.id) s.id = HS_HOUSES[0].id; save(); });
    await ev(() => { localStorage.setItem('solisDev', '1'); ui.isTab = 'boss'; ui.isPanel = null; view = 'islands'; render(); }); await sleep(900);
    const open = async () => { await ev(() => { ftState().att = {}; delete ftState().soIntroSeen; ftState().soIntroSeen = 1; }); await p.click('.is-br [data-so="house"]'); await sleep(400); await p.click('[data-so="go"]');
      await until(() => SO && SO.R && !SO.cine, null, 120); await sleep(500); };
    const stop = async () => { await ev(() => { soEnd('quit'); }); await sleep(300); await ev(() => soClose()); await sleep(300); };
    // 1. SwiftShader is a weak card: auto starts on fast
    await open();
    ok(await ev(() => SO.fast === true && SO.pr <= 1 * .8 + .001 && !SO.R.shadowMap.enabled), '1. auto starts on fast for a weak graphics card (ratio ' + await ev(() => SO.pr) + ')');
    ok(await ev(() => hxLow() === true && hxGfx() === 'low'), '1b. the fight reads as low graphics while it runs');
    await stop();
    ok(await ev(() => !SO && hxLow() === false), '1c. back to normal graphics after the fight');
    // 2. Full quality keeps the full look
    await ev(() => { D.settings.fightQ = 'full'; save(); });
    await open();
    ok(await ev(() => SO.fast === false && SO.R.shadowMap.enabled === false ? true : SO.fast === false), '2. Full quality is not fast');
    await ev(() => { SO.perf = { t: 0, n: 0, wait: 0, calm: 0 }; for (let i = 0; i < 400; i++) soPerf(.05); });
    ok(await ev(() => SO.rs === 1 && !SO.fastNow), '2b. Full quality never drops by itself');
    await stop();
    // 3. Auto adapts: slow frames shrink the picture, then go fast, then draw every other frame, and it is remembered
    await ev(() => { D.settings.fightQ = 'auto'; delete D.settings.fightAuto; soWeakGpu = () => false; save(); });
    await open();
    ok(await ev(() => SO.fast === false && SO.rs === 1), '3. a strong card starts at full quality');
    await ev(() => { SO.paused = false; SO.perf = { t: 0, n: 0, wait: 0, calm: 0 }; for (let i = 0; i < 40; i++) soPerf(.04); });
    ok(await ev(() => SO.rs < 1), '3b. slow frames shrink the picture (' + await ev(() => SO.rs) + ')');
    await ev(() => { for (let i = 0; i < 600; i++) soPerf(.04); });
    ok(await ev(() => SO.rs === .55 && SO.fastNow && !SO.R.shadowMap.enabled && D.settings.fightAuto === 'fast'), '3c. still slow: shadows and extra lights go, and Auto remembers');
    await ev(() => { for (let i = 0; i < 300; i++) soPerf(.04); });
    ok(await ev(() => SO.cap === true), '3d. the slowest computers draw every other frame');
    await sleep(1500);
    ok(await ev(() => Number.isFinite(SO.P.hp) && SO.R.info.render.frame > 5), '3e. the fight keeps drawing in fast mode');
    await shot('fp-fast'); await stop();
    ok(await ev(() => { soWeakGpu = () => false; return soFastStart(); }), '3f. the next fight starts on fast');
    // 4. the setting
    await ev(() => { ui.isPanel = null; document.querySelector('[data-mn="gfx"]') ; });
    ok(await ev(() => gfxPick().includes('data-mn="fightq"')), '4. Boss fights option in the Graphics settings');
    await ev(() => { const s = document.createElement('select'); s.dataset.mn = 'fightq'; s.innerHTML = '<option value="fast" selected>f</option>'; document.body.appendChild(s); s.dispatchEvent(new Event('change', { bubbles: true })); s.remove(); });
    ok(await ev(() => D.settings.fightQ === 'fast' && !D.settings.fightAuto), '4b. picking Fast saves it');
  } catch (e) { fails++; console.log('ERR', e); }
  ok(!errs.length, 'no page errors ' + errs.join('\n'));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})();
