// 2.115 (roadmap R6): walking on raised terrain. You stand on each hex's real flat top, walk up and down one step,
// jump up two, can't get up three or a cliff, stand on the real bumpy surface of hills (and go slower there),
// and Stairs (a new Terraform piece) take you up to the higher hex they face.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/terrain2115.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47945' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const until = async (fn, arg, n = 60) => { for (let i = 0; i < n; i++) { if (await p.evaluate(fn, arg)) return true; await sleep(250); } return false; };
  const ev = (fn, arg) => p.evaluate(fn, arg);
  await p.route('https://api.open-meteo.com/**', r => r.abort());
  await p.goto('http://127.0.0.1:47945/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  try {
    await ev(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.querySelectorAll('.boxfx').forEach(d => d.remove()); ui.clsSeen = true; D.settings.setupDone = true;
      D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game']; save(); if (typeof tkToggle === 'function') tkToggle(false); view = 'islands'; ui.isTab = 'personal'; render(); });
    await until(() => typeof HX3 === 'object' && !!HX3.kit);
    // five lanes of open grass, each four hexes long going east, away from the buildings
    const lanes = await ev(() => {
      const st = hxState(), out = [], used = new Set(), Ld = hxLand(), open = k => ['grass', 'tree', 'rock'].includes(hxAt(k, st).kind) && ['grass', 'forest', 'rock'].includes(Ld.get(k)?.t) && !st.tf?.[k] && hxDist(...hxQR(k)) <= HX_R - 1 && hxDist(...hxQR(k)) >= 3;
      for (const k of [...hxLand().keys()].sort()) {
        const [q, r] = hxQR(k), L = [0, 1, 2, 3].map(i => hxK(q + i, r));
        if (L.every(open) && L.every(x => !used.has(x)) && L.every(x => hxNb(x).every(n => !used.has(n)))) { out.push(L); L.forEach(x => used.add(x)); }
        if (out.length >= 7) break;
      }
      for (const L of out) for (const k of L) if (!st.clr.includes(k)) st.clr.push(k); // cleared of trees and rocks
      return out;
    });
    ok(lanes.length >= 7, '0. found open lanes to test on ' + lanes.length);
    // shape them: [start, next] heights (and a cliff, stairs, a hill)
    await ev(L => {
      const st = hxState(); st.tf = st.tf || {};
      st.tf[L[0][1]] = { h: 1 };                                  // 1: one step up
      st.tf[L[1][1]] = { h: 2 };                                  // 2, 3: two steps up
      st.tf[L[2][1]] = { h: 3 };                                  // 4: three steps up
      st.tf[L[3][1]] = { h: 2, c: 1 };                            // 5: a cliff
      st.tf[L[4][1]] = { d: 'stairs', r: 0 }; st.tf[L[4][2]] = { h: 3 }; // 6: stairs up three steps
      st.tf[L[5][1]] = { t: 'hill' };                             // 7: a hill
      st.tf[L[6][0]] = { h: 1 };                                  // 8: one step down
      save(); HX3.sig = ''; render();
    }, lanes);
    await sleep(1500);
    await p.click('[data-wk="on"]');
    ok(await until(() => WK.on && WK.H), '1. walk mode starts'); await sleep(500);
    await ev(() => { cancelAnimationFrame(WK.raf); WK.raf = -1; }); // we drive it frame by frame from here
    // walk east from the middle of a hex for n frames; jump when this far along (in hexes) past the start
    const walk = (k0, o = {}) => ev(([k0, o]) => {
      const [x0, z0] = hxPos(...hxQR(k0)); Object.assign(WK, { x: x0, z: z0, vx: 0, vz: 0, vy: 0, ground: true, air: 0, roll: 0, rollBuf: 0, swim: false, cells: null, stam: 100, tired: false });
      WK.y = wkGround(x0, z0); WK.cy = Math.atan2(-1, 0); WK.keys = { w: true };
      let t = performance.now() + 1e6, jumped = false, air = 0, maxY = WK.y, ys = [];
      for (let i = 0; i < (o.n || 160) && WK.x - x0 < (o.to || 2); i++) { if (o.jump && !jumped && WK.x - x0 >= o.jump) { wkJump(); jumped = true; } WK.cellsT = t; wkStep(t += 16, .016); if (!WK.ground) air++; maxY = Math.max(maxY, WK.y); ys.push(+WK.y.toFixed(2)); }
      WK.keys = {}; for (let i = 0; i < 40; i++) wkStep(t += 16, .016);
      return { k: hxFromXZ(WK.x, WK.z), dx: +(WK.x - x0).toFixed(2), y: +WK.y.toFixed(2), air, maxY: +maxY.toFixed(2), ys };
    }, [k0, o]);
    const s = await ev(() => HX_TF.hStep);
    let r = await walk(lanes[0][0]);
    ok(r.k === lanes[0][1] && Math.abs(r.y - s) < .03 && r.air === 0, '2. one step up: you just walk up it ' + JSON.stringify({ ...r, ys: undefined }));
    r = await walk(lanes[1][0]);
    ok(r.k === lanes[1][0] && r.y < .05, '3. two steps up: walking into it stops you ' + JSON.stringify({ ...r, ys: undefined }));
    r = await walk(lanes[1][0], { jump: .55 });
    ok(r.k === lanes[1][1] && Math.abs(r.y - 2 * s) < .03, '3b. but a jump gets you up ' + JSON.stringify({ ...r, ys: undefined }));
    r = await walk(lanes[2][0], { jump: .55 });
    ok(r.k === lanes[2][0], '4. three steps: even a jump can\'t ' + JSON.stringify({ ...r, ys: undefined }));
    r = await walk(lanes[3][0], { jump: .55 });
    ok(r.k === lanes[3][0], '5. a cliff (rock sides) blocks a jump too ' + JSON.stringify({ ...r, ys: undefined }));
    r = await walk(lanes[4][0], { to: 4 });
    ok(r.k === lanes[4][2] && Math.abs(r.y - 3 * s) < .04 && r.air === 0, '6. stairs take you up three steps without a jump ' + JSON.stringify({ ...r, ys: undefined }));
    const mid = r.ys.filter(y => y > .1 && y < 3 * s - .1).length;
    ok(mid >= 5, '6b. climbing them step by step, not in one jump (' + mid + ' frames on the way up)');
    r = await walk(lanes[5][0], { n: 60 });
    const hill = await ev(k => { const [x, z] = hxPos(...hxQR(k)); const ys = []; for (let i = -6; i <= 6; i++) ys.push(wkGround(x + i * .12, z)); return ys.map(y => +y.toFixed(2)); }, lanes[5][1]);
    ok(Math.max(...hill) > .3 && new Set(hill).size > 4, '7. on a hill you stand on its real bumpy surface ' + JSON.stringify(hill));
    const sp = await ev(k => { const [x, z] = hxPos(...hxQR(k)); Object.assign(WK, { x, z, y: wkGround(x, z), vx: 0, vz: 0, ground: true, cells: null }); WK.keys = { w: true }; let t = performance.now() + 2e6; for (let i = 0; i < 20; i++) wkStep(t += 16, .016); const v = WK.sp; WK.keys = {}; return +v.toFixed(2); }, lanes[5][1]);
    ok(sp < 2.7 * .85 && sp > 1.5, '7b. and go a bit slower there ' + sp);
    r = await walk(lanes[6][0]);
    ok(r.k === lanes[6][1] && r.y < .03 && r.air === 0, '8. one step down: you walk down it without falling ' + JSON.stringify({ ...r, ys: undefined }));
    // the Stairs piece in Terraform: it turns to face the higher hex, and says why when there isn't one
    const pl = await ev(L => { const st = hxState(); return [tfPlan(L[1][0], 'stairs', st, 3), tfPlan(L[0][3], 'stairs', st, 0)]; }, lanes);
    ok(pl[0].nx?.d === 'stairs' && pl[0].nx.r === 0 && /higher hex/.test(pl[1].why || ''), '9. Stairs face the higher hex by themselves, and need one ' + JSON.stringify(pl));
    ok(await ev(() => tfCatItems('shape').some(([id]) => id === 'stairs')), '9b. Stairs are in the Shape list');
    // a picture
    await ev(L => { const [x, z] = hxPos(...hxQR(L[4][1])); Object.assign(WK, { x: x - .6, z, cy: Math.atan2(-1, 0) + .5, cp: .35 }); WK.y = wkGround(WK.x, WK.z); wkAnim(0, .016); is3render(); }, lanes);
    await sleep(300); await p.screenshot({ path: S + '/terrain-stairs.png' });
    await ev(() => { wkToggle(false); IS3.dist = 16; HX3.sig = ''; render(); }); await sleep(1200);
    await ev(L => { IS3.tgt = hxPos(...hxQR(L[4][1])); is3draw(); }, lanes); await sleep(500); await p.screenshot({ path: S + '/terrain-top.png' });
  } catch (e) { ok(false, 'threw ' + e.stack); }
  ok(!errs.length, 'no page errors ' + errs.join('\n'));
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})();
