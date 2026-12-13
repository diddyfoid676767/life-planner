// 2.105: the Sun Knight look. Players get a tabard with their house's colour and animal; villagers get none;
// low quality skips the ink outline. 2.146: no capes at all (not the knight's, not the shop's), and the shop capes are refunded.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/knight2105.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47942' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const until = async (fn, arg, n = 60) => { for (let i = 0; i < n; i++) { if (await p.evaluate(fn, arg)) return true; await sleep(250); } return false; };
  const ev = (fn, arg) => p.evaluate(fn, arg);
  await p.route('https://api.open-meteo.com/**', r => r.abort());
  await p.goto('http://127.0.0.1:47942/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  try {
    await ev(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.querySelectorAll('.boxfx').forEach(d => d.remove()); ui.clsSeen = true; D.settings.setupDone = true;
      D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game']; save(); view = 'islands'; ui.isTab = 'personal'; render(); });
    ok(await until(() => typeof heroReady === 'function' && heroReady(), null, 120), '1. the character pack loads');
    const a = await ev(() => { const H = heroMake({ house: 'flinders' }); const r = { house: H.knight?.house, cape: !!H.knight?.cape, ink: H.outline?.list.length || 0, tab: H.root.getObjectByProperty('type', 'Mesh') != null, head: H.bone('Head')?.scale.x }; H.dispose(); return r; });
    ok(a.house === 'flinders' && !a.cape && a.ink > 0 && a.head > 1.1, '2. a player is a Sun Knight: Flinders tabard, no cape, an ink outline, a bigger head ' + JSON.stringify(a));
    const n = await ev(() => { const H = heroMake({ house: '' }); const r = [H.knight?.house, !!H.knight?.cape]; H.dispose(); return r; });
    ok(n[0] === '' && !n[1], '3. with no house the tabard falls back to the sun (no house set) ' + JSON.stringify(n));
    const v = await ev(() => { let s = 1; const H = heroVillager(() => (s = (s * 9301 + 49297) % 233280) / 233280); const r = H.knight; H.dispose(); return r; });
    ok(v === null, '4. villagers have no cape or tabard');
    const c = await ev(() => { const H = heroMake({ house: 'molland', spec: { ...avatarSpec(), extra: 'x_capeVoid' } }); let n = 0; H.fig.traverse(o => { if (o.isMesh) n++; }); const r = [H.knight?.house, n]; H.dispose(); const H2 = heroMake({ house: 'molland', spec: { ...avatarSpec(), extra: 'x_none' } }); let n2 = 0; H2.fig.traverse(o => { if (o.isMesh) n2++; }); H2.dispose(); return [...r, n2]; });
    ok(c[0] === 'molland' && c[1] === c[2], '5. an old shop cape draws nothing (the tabard stays) ' + JSON.stringify(c));
    const rf = await ev(() => { D.arena.heroRefund = 2; D.arena.owned = { ...(D.arena.owned || {}), x_capeVoid: '2026-01-01' }; D.arena.av = { ...myAv(), extra: 'x_capeVoid' }; const s = cdState(), l0 = s.got?.l || 0; heroRefund(); return [myAv().extra, !!D.arena.owned.x_capeVoid, (cdState().got?.l || 0) - l0, D.arena.heroRefund]; });
    ok(rf[0] === 'x_none' && !rf[1] && rf[2] > 0 && rf[3] === 3, '5b. a bought cape is taken off and refunded once ' + JSON.stringify(rf));
    const lq = await ev(() => { D.settings.lowQuality = true; const H = heroMake({}); const r = H.outline; H.dispose(); D.settings.lowQuality = false; return r; });
    ok(lq === null, '6. low quality skips the outline');
    await ev(() => { D.house = { ...(D.house || {}), id: 'pascoe' }; save(); });
    // 2.105: the Walk button is clear of Track, open or closed
    const clear = async () => p.evaluate(() => { const a = document.querySelector('[data-wk="on"]').getBoundingClientRect(), e = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2); return !!e?.closest('[data-wk="on"]'); });
    await sleep(500); const c1 = await clear(); await ev(() => tkToggle(false)); await sleep(500); const c2 = await clear();
    ok(c1 && c2, '7b. the Walk button is not covered by the Track panel or its button ' + [c1, c2]);
    await p.click('[data-wk="on"]');
    ok(await until(() => WK.on && WK.H?.knight), '8. in walk mode you wear your own house: ' + await ev(() => WK.H?.knight?.house));
    ok(await ev(() => WK.H.knight.house === 'pascoe'), '8b. and it is Pascoe');
    await p.keyboard.press('v'); await until(() => !WK.on, null, 10);
  } catch (e) { console.error(e); fails++; }
  ok(!errs.length, '9. no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
