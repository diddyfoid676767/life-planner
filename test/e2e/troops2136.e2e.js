// 2.136: troop stage T2. The troops' own models (web/hero/troops.glb): KayKit Adventurers for the swordsman, archer,
// brute and healer, Quaternius monsters for the scamp and boomcap, a new look at each level, per-type animations,
// in the army siege, the replays and the Critter Pen. The sim is unchanged, so runs replay exactly.
// Every house document is mocked, so no sign-in is needed.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/troops2136.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47942' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  p.on('console', m => { if (m.type() === 'error' && /troop/.test(m.text())) errs.push(m.text()); });
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const H = {}, U = {};
  for (const h of ['pascoe', 'molland', 'flinders', 'derrimut', 'strathmore', 'hudson']) { H[h] = {}; U[h] = 1; }
  await p.route('**/api/account/house**', async r => {
    if (r.request().method() === 'GET') { const h = new URL(r.request().url()).searchParams.get('h'); return r.fulfill({ json: { doc: H[h], ut: 'u' + U[h], uid: 'u1', user: 'eli' } }); }
    const j = r.request().postDataJSON(); if (j.ut !== 'u' + U[j.h]) return r.fulfill({ status: 409, json: { error: 'changed' } });
    H[j.h] = j.doc; U[j.h]++; return r.fulfill({ json: { ut: 'u' + U[j.h] } });
  });
  await p.route('**/api/sieges', r => r.fulfill({ json: { paused: false, note: '', cancel: [] } }));
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  await p.goto('http://127.0.0.1:47942/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const clk = async s => { await p.waitForSelector(s, { state: 'attached', timeout: 8000 }); await ev(x => document.querySelector(x).click(), s); };
  const today = await ev(() => today());

  // 1. the file loads, and every type builds at every level with its own look
  const sz = fs.statSync(__dirname + '/../../web/hero/troops.glb').size;
  await ev(() => tmLoad());
  const m1 = await ev(() => {
    const out = {};
    for (const t of SGA.order) {
      out[t] = [];
      for (let lv = 1; lv <= 5; lv++) {
        const h = tmMake(t, lv); if (!h) { out[t].push(null); continue; }
        const names = []; h.root.traverse(m => { if (m.isMesh && !m.userData.ink) names.push(m.name.replace(/_\d+$/, '')); });
        const b = new THREE.Box3().setFromObject(h.root);
        out[t].push({ tm: h.tm, n: names.length, sig: names.sort().join(','), h: +(b.max.y - b.min.y).toFixed(2) });
      }
    }
    return out;
  });
  ok(sz < 3e6, '1. troops.glb is under 3 MB (' + sz + ' bytes)');
  ok(Object.values(m1).every(a => a.every(x => x && x.tm && x.n > 0)), '1b. all 6 tier 1 troops build at levels 1 to 5 from the real models');
  ok(Object.values(m1).every(a => new Set(a.map(x => x.sig)).size >= 3 || a[4].n > a[0].n), '1c. each troop looks different as it levels up ' + JSON.stringify(Object.fromEntries(Object.entries(m1).map(([t, a]) => [t, a.map(x => x.n)]))));
  const c1 = await ev(() => {
    const miss = [];
    for (const t of SGA.order) for (const lv of [1, 3, 5]) {
      const h = tmMake(t, lv);
      for (const n of ['Idle', 'Running_A', 'Walking_C', 'Death_A', 'Hit_A', 'Spellcast_Raise', h.swing(0, 0), h.swing(1, 1)]) { const a = h.play(n); if (!a) miss.push(t + lv + ':' + n); else if (!(a.getClip().name.startsWith('K|') || a.getClip().name.startsWith(t + '|'))) miss.push(t + ':' + a.getClip().name); }
      h.update(.1);
    }
    return miss;
  });
  ok(!c1.length, '1d. every animation the siege asks for exists for each type ' + JSON.stringify(c1));
  // a lineup picture: rows are levels 1 to 5, columns the six troops
  await ev(m1 => {
    document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close();
    const c = document.createElement('canvas'); c.width = 1400; c.height = 900; c.id = 'tmlineup'; c.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#9fd3f5'; document.body.appendChild(c);
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true }); r.outputEncoding = THREE.sRGBEncoding; r.setClearColor('#9fd3f5');
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#8a7a60', 1.1)); const sun = new THREE.DirectionalLight('#fff3dc', 1.4); sun.position.set(3, 8, 6); sc.add(sun);
    const cam = new THREE.PerspectiveCamera(30, 1400 / 900, .1, 100); cam.position.set(0, 7.5, 15); cam.lookAt(0, 1.3, 0);
    const hs = [];
    SGA.order.forEach((t, i) => { for (let lv = 1; lv <= 5; lv++) { const h = tmMake(t, lv, 1); h.root.position.set((i - 2.5) * 1.9, 0, (lv - 3) * -1.6); h.root.rotation.y = .35; h.play(lv === 3 ? h.swing(0, 0) : lv === 5 ? 'Running_A' : 'Idle'); h.update(.35 + lv * .1); sc.add(h.root); hs.push(h); } });
    r.render(sc, cam); window.__tml = () => { r.dispose(); c.remove(); };
  }, m1);
  await sleep(500); await p.screenshot({ path: S + '/t2-lineup.png' }); await ev(() => window.__tml());

  // 2. your island with a Critter Pen at level 5: the pen shows the real models
  const placed = await ev(t => { ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify', 'sieges'];
    window.isLv = () => 12; localStorage.removeItem('lvSeen:home');
    hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true;
    const c = cdState(); c.got = { l: 20000, e: 20000 }; c.isl = { refunded: t };
    c.hx = { v: 1, from: t, b: {}, road: ['1,0', '1,-1', '0,-1', '-1,0', '-1,1', '0,1'], clr: [], mark: { l: 0, e: 0 } };
    hxMigrate();
    const st = hxState(), out = {}, lv = { camp: 3, drill: 5, pen: 5 };
    const spots = [...hxLand().keys()].sort((a, b) => hxDist(...hxQR(a)) - hxDist(...hxQR(b)));
    for (const id of Object.keys(lv)) { const k = spots.find(k => { const ch = hxCheck(id, k, st); return ch.ok && !ch.warn.length && hxLinked(k, hxLinks(st), { b: { [k]: { id } } }); }) || spots.find(k => hxCheck(id, k, st).ok); if (k) { st.b[k] = { id, start: '2026-10-01', ready: '2026-10-03', reps: [t], lv: lv[id], rot: 0 }; out[id] = k; } }
    st.army = { ...(st.army || {}), tl: { sword: 2, archer: 4, brute: 3, healer: 5, scamp: 3, boom: 4 } };
    document.querySelectorAll('dialog[open]').forEach(d => d.close()); save(); view = 'islands'; ui.isTab = 'personal'; render(); return out; }, today);
  await p.waitForFunction(() => HX3.kit && IS3.house === 'hex', null, { timeout: 25000 }).catch(() => { }); await sleep(1500);
  await ev(P => { const [x, z] = hxPos(...hxQR(P.pen)); Object.assign(IS3, { yaw: .5, pitch: .5, dist: 6, tgt: [x, z] }); HX3.sig = ''; render(); }, placed); await sleep(2000);
  const pen = await ev(() => { let tm = 0, kk = 0; IS3.scene?.traverse(m => { if (m.isSkinnedMesh && (/^body_/.test(m.name) || /^(scamp|boom)__/.test(m.parent?.name || ''))) tm++; if (m.isSkinnedMesh) kk++; }); return { tm, kk }; });
  ok(placed.pen && pen.tm >= 6, '2. the Critter Pen shows the troops with their own models ' + JSON.stringify({ placed, pen }));
  await p.screenshot({ path: S + '/t2-pen.png' });

  // 3. Lead an army on the fortified test island: all six types, real models, then the run replays exactly
  await ev(() => { ui.isPanel = null; ui.hxSel = null; HI.at = 0; HI.err = ''; HI.h = ''; ui.isTab = 'house'; render(); });
  await p.waitForFunction(() => HI.doc && IS3.house === 'hexh', null, { timeout: 25000 }).catch(() => { }); await sleep(800);
  await ev(() => sgFortGo(5));
  await p.waitForFunction(() => SG_VIS?.why === 'fort' && HI.doc?.b?._wl?.length, null, { timeout: 8000 }).catch(() => { }); await sleep(1000);
  await ev(() => { ui.sgArmy = { sword: 6, archer: 4, brute: 2, healer: 1, scamp: 3, boom: 2 }; render(); });
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P && ui.sgRun?.army, null, { timeout: 15000 }).catch(() => { }); await sleep(600);
  const c3 = await ev(() => [SGA_P.ch.tl, SGA_P.ch.army]);
  ok(c3[0]?.healer === 5 && c3[1].scamp === 3, '3. the run carries the army and its levels ' + JSON.stringify(c3));
  await ev(() => { let i = 0; for (const t of ['boom', 'brute', 'sword', 'hero', 'scamp', 'archer', 'healer']) for (let j = 0; j < SGA_P.M.left[t]; j++) SGA_P.q.push({ d: [t, SGA_P.M.coast[(i++ % 4) * 2]] }); });
  await p.waitForFunction(() => !SGA_P || SGA_P.M.U.length >= 19, null, { timeout: 60000 }).catch(() => { }); await sleep(1500);
  const d3 = await ev(() => { const O = Object.values(SGR.us || {}); return { n: O.length, tm: O.filter(o => o.H.tm).length, stand: O.filter(o => o.stand).length, types: [...new Set(O.map(o => o.t))].sort() }; });
  ok(d3.n >= 15 && d3.tm === d3.n && !d3.stand && d3.types.length === 6, '3b. every troop on the island is drawn with its own model ' + JSON.stringify(d3));
  await p.screenshot({ path: S + '/t2-fight.png' });
  for (const [t, f] of [['brute', 't2-close-brute'], ['archer', 't2-close-archer'], ['scamp', 't2-close-scamp'], ['boom', 't2-close-boom']]) {
    await ev(t => { const u = SGA_P?.M.U.find(u => u.t === t && u.hp > 0) || SGA_P?.M.U.find(u => u.t === t); if (u) { IS3.tgt = [u.x, u.z]; IS3.dist = 7; is3draw(); } }, t); await sleep(500);
    await p.screenshot({ path: S + '/' + f + '.png' });
  }
  // frame time with this army on screen (swiftshader: only a rough number, for comparing)
  const fps = await ev(async () => { IS3.dist = 30; const t0 = performance.now(); let n = 0; await new Promise(r => { const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); return +(n / 3).toFixed(1); });
  console.log('   frames per second with the army (software GL): ' + fps);
  await ev(() => { ui.sgRun.speed = 40; });
  await p.waitForFunction(() => ui.sgRun?.done && !SGA_P, null, { timeout: 200000 }).catch(() => { }); await sleep(800);
  const r3 = await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); return [R.res.stars, R.res.pct, back.stars, back.pct, JSON.stringify(back.ev) === JSON.stringify(R.res.ev)]; });
  ok(r3[4] && r3[0] === r3[2] && r3[1] === r3[3], '3c. the run replays exactly ' + JSON.stringify(r3));
  // 4. watching a replay draws the real models too (a fresh replay of the same run)
  await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); sgReplayStop(); ui.sgRun = { ...R, res: back, rt: 0, done: false, speed: 1, live: false }; render(); sgReplayStart(); });
  await sleep(4000);
  const d4 = await ev(() => { const O = Object.values(SGR.us || {}); return { n: O.length, tm: O.filter(o => o.H.tm).length }; });
  ok(d4.n > 0 && d4.tm === d4.n, '4. a replay draws the troops with their models ' + JSON.stringify(d4));
  await p.screenshot({ path: S + '/t2-replay.png' });
  // 5. if the models can't load, the T1 stand-ins still work
  const f5 = await ev(() => { const g = TM.gltf; TM.gltf = null; TM.fail = true; const h = sgaMake('scamp', 2); TM.gltf = g; TM.fail = false; return !!h && !h.tm; });
  ok(f5, '5. without troops.glb the troops fall back to the stand-ins');
  ok(!errs.length, '6. no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
