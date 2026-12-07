// 2.114 (roadmap R5 leftovers): the house fortress grows in tiers with the house level, and the trophy hall
// shows every beaten boss as a gold statue. The house document API is mocked, so no sign-in is needed.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/fortress2113.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47934' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  let doc = null, ut = 1;
  await p.route('**/api/account/house**', async r => {
    if (r.request().method() === 'GET') return r.fulfill({ json: { doc, ut: 'u' + ut, uid: 'u1', user: 'eli' } });
    const j = r.request().postDataJSON(); if (j.ut !== 'u' + ut) return r.fulfill({ status: 409, json: { error: 'changed' } });
    doc = j.doc; ut++; return r.fulfill({ json: { ut: 'u' + ut } });
  });
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  await p.goto('http://127.0.0.1:47934/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const term = await ev(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify'];
    hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; save();
    window.hxNow = () => { const d = new Date(); d.setHours(13, 0, 0, 0); return d; }; // daylight for the pictures
    if (typeof tkToggle === 'function') tkToggle(false); return hiTerm().id; });
  await ev(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  const B = (s, r, x = {}) => ({ s, r, reps: [], by: 'eli', lv: 1, ...x });
  const mk = n => ({ c: { u1: { n: 'eli', l: n, e: n } }, ld: { t: term, u: ['eli'] }, sp: { l: 1000, e: 1000 },
    b: { _rd: ['1,0', '2,0', '-1,0', '-2,0', '0,1'], _wl: [], library: B('2026-09-01', '2026-09-29', { at: '3,0' }), lbank: B('2026-10-01', '2026-10-08', { at: '-3,0' }),
      _boss: { t: { '2026-11-02': 'Snooze Golem', '2026-11-09': 'Doomscroll Kraken', '2026-11-16': 'Snooze Golem' }, r: {} } } });
  const show = async n => {
    doc = mk(n); ut++;
    await ev(() => { acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; HI.at = 0; HI.err = ''; HI.h = ''; HI.doc = null; view = 'islands'; ui.isTab = 'house'; ui.isPanel = null; render(); });
    await p.waitForFunction(() => HI.doc && HX3.kit && IS3.house === 'hexh', null, { timeout: 25000 }).catch(() => { }); await sleep(1500);
  };
  const shot = async (name, at, d = 30) => { await ev(([at, d]) => { IS3.dist = d; IS3.pitch = .75; IS3.tgt = at ? hxPos(...hxQR(at)) : [0, 0]; HX3.sig = ''; is3draw(); }, [at, d]); await sleep(900); await p.screenshot({ path: S + '/' + name }); };
  // 1. a new house: Camp
  await show(100);
  ok(await ev(() => hiLevel() === 1 && hhTierOf() === 0 && hhTier().n === 'Camp'), '1. house level 1 is a Camp ' + await ev(() => [hiLevel(), hhTierOf()].join()));
  ok(await ev(() => D.settings.hhTier?.flinders === 0), '1b. the tier is remembered without a note the first time');
  const th = await ev(() => hhWorld().free[1]?.at);
  ok(!!th && await ev(k => hxAt(k, hhSt()).kind === 'free' && hxAt(k, hhSt()).it.id === 'trophy' && hxDist(...hxQR(k)) === 2, th), '1c. the trophy hall stands on open grass next to the great hall ' + th);
  ok(await ev(k => { const st = hhSt(); return !st.b[k] && !st.road.includes(k); }, th), '1d. not on a building or road');
  ok(await ev(() => hhCampSpots(hhSt()).length === 2), '1e. the camp has a campfire and a watchtower');
  await shot('fort-camp.png'); await shot('fort-camp-near.png', '1,0', 13);
  // 2. tapping the trophy hall opens its list
  await ev(k => hhTap(k), th); await sleep(400);
  const tro = await ev(() => document.querySelector('#isfull .ispanel')?.innerText || '');
  ok(/Trophy hall/.test(tro) && /2 of 8/.test(tro) && /twice|2 times/.test(tro) && /Not beaten yet/.test(tro), '2. the trophy list: 2 of 8 beaten, Somnus twice ' + JSON.stringify(tro.slice(0, 160)));
  // 2b. you can't build or lay a road on it
  ok(await ev(k => { const c = hxCheck('road', k, hhSt()); return c && !c.ok; }, th), '2b. no road over the trophy hall');
  // 3. the great hall's window says the tier and what's next
  await ev(() => { ui.isPanel = null; hhTap('0,0'); }); await sleep(300);
  const hall = await ev(() => document.querySelector('#isfull .ispanel')?.innerText || '');
  ok(/Camp/.test(hall) && /Stronghold at house level 3/.test(hall), '3. the great hall shows the tier ' + JSON.stringify(hall.match(/fortress[^\n]*/)?.[0]));
  await ev(() => { ui.isPanel = null; render(); });
  // 4. growing: Stronghold, Castle, Citadel, with a note each time
  const toasts = [];
  await p.exposeFunction('__toast', t => toasts.push(t));
  await ev(() => { const t0 = toast; window.toast = (a, b) => { window.__toast(a); return t0(a, b); }; });
  await show(1500); ok(await ev(() => hiLevel() === 3 && hhTierOf() === 1), '4. level 3 is a Stronghold'); await shot('fort-stronghold.png');
  await show(6000); ok(await ev(() => hhTierOf() === 2), '4b. level 6 is a Castle'); await shot('fort-castle.png');
  await show(16000); ok(await ev(() => hiLevel() >= 9 && hhTierOf() === 3), '4c. level 9+ is a Citadel'); await shot('fort-citadel.png'); await shot('fort-trophy-near.png', await ev(() => hhWorld().free[1].at), 9); await shot('fort-citadel-far.png', null, 60);
  ok(['Stronghold', 'Castle', 'Citadel'].every(n => toasts.some(t => t.includes(n))), '4d. a note each time it grows ' + JSON.stringify(toasts));
  // 5. the far fortress follows the tier
  ok(await ev(() => typeof faIsle === 'function' && !!faIsle({ id: 'house', kind: 'house', ac: '#ffd43b' }, false)), '5. the far fortress still builds');
  ok(!errs.length, 'no page errors ' + errs.join('\n'));
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})();
