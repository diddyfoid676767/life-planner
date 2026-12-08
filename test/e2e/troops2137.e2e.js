// 2.137: troop stage T3. Three tier 2 troops (Stoneback, Charger, Lumen Mage) with their own models, the new defence
// rules (mage tower blind spot, archer towers finish what they hurt), and two new house defences (Sunlance, Gust trap).
// New runs carry ch.v = 3; runs without it replay with the old rules. Every house document is mocked, so no sign-in is needed.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/troops2137.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47943' }, stdio: 'ignore' });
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
  await p.goto('http://127.0.0.1:47943/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const clk = async s => { await p.waitForSelector(s, { state: 'attached', timeout: 8000 }); await ev(x => document.querySelector(x).click(), s); };
  const today = await ev(() => today());
  const NEW = ['stone', 'charger', 'lmage'];

  // 1. the three new troops build from troops.glb at every level, look different as they level, and have every clip the siege asks for
  const sz = fs.statSync(__dirname + '/../../web/hero/troops.glb').size;
  await ev(() => tmLoad());
  const m1 = await ev(NEW => {
    const out = {};
    for (const t of NEW) { out[t] = []; for (let lv = 1; lv <= 5; lv++) { const h = tmMake(t, lv); if (!h) { out[t].push(null); continue; } let n = 0; h.root.traverse(m => { if (m.isMesh) n++; }); const bx = new THREE.Box3().setFromObject(h.root); out[t].push({ tm: h.tm, n, h: +(bx.max.y - bx.min.y).toFixed(2) }); } }
    const miss = [];
    for (const t of NEW) for (const lv of [1, 5]) { const h = tmMake(t, lv); for (const n of ['Idle', 'Running_A', 'Walking_C', 'Walking_A', 'Death_A', 'Hit_A', 'Jump_Idle', 'Spellcast_Raise', h.swing(0, 0)]) { const a = h.play(n); if (!a || !a.getClip().name.startsWith(t + '|')) miss.push(t + lv + ':' + n + '=' + a?.getClip().name); } h.update(.1); }
    return { out, miss };
  }, NEW);
  ok(sz < 3e6, '1. troops.glb is still under 3 MB (' + sz + ' bytes)');
  ok(Object.values(m1.out).every(a => a.every(x => x && x.tm && x.n > 0) && a[4].n > a[0].n), '1b. Stoneback, Charger and Lumen Mage build at levels 1 to 5 and gain parts ' + JSON.stringify(Object.fromEntries(Object.entries(m1.out).map(([t, a]) => [t, a.map(x => x && x.n)]))));
  ok(!m1.miss.length, '1d. every animation the siege asks for maps to their own clips ' + JSON.stringify(m1.miss));
  await ev(NEW => {
    document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close();
    const c = document.createElement('canvas'); c.width = 1400; c.height = 900; c.id = 'tmlineup'; c.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#9fd3f5'; document.body.appendChild(c);
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true }); r.outputEncoding = THREE.sRGBEncoding; r.setClearColor('#9fd3f5');
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#8a7a60', 1.1)); const sun = new THREE.DirectionalLight('#fff3dc', 1.4); sun.position.set(3, 8, 6); sc.add(sun);
    const cam = new THREE.PerspectiveCamera(30, 1400 / 900, .1, 100); cam.position.set(0, 4.2, 9.5); cam.lookAt(0, .9, 0);
    // columns: levels 1 to 5; rows: the three new troops, plus a back view of each at level 5 on the right
    NEW.forEach((t, i) => { for (let lv = 1; lv <= 6; lv++) { const h = tmMake(t, Math.min(5, lv), 1); h.root.position.set((lv - 3.5) * 1.45, 0, (i - 1) * -1.9); h.root.rotation.y = lv === 6 ? Math.PI - .4 : .35; h.play(lv === 3 ? h.swing(0, 0) : lv === 4 ? 'Running_A' : 'Idle'); h.update(.3 + lv * .1); sc.add(h.root); } });
    r.render(sc, cam); window.__tml = () => { r.dispose(); c.remove(); };
  }, NEW);
  await sleep(500); await p.screenshot({ path: S + '/t3-lineup.png' }); await ev(() => window.__tml());

  // 2. tier 2 is gated: player level 8 and a level 2 Drill Yard
  const g2 = await ev(t => {
    ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify', 'sieges'];
    hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true;
    const c = cdState(); c.got = { l: 20000, e: 20000 }; c.isl = { refunded: t };
    c.hx = { v: 1, from: t, b: {}, road: ['1,0', '1,-1', '0,-1', '-1,0', '-1,1', '0,1'], clr: [], mark: { l: 0, e: 0 } };
    hxMigrate();
    const st = hxState(), spots = [...hxLand().keys()].sort((a, b) => hxDist(...hxQR(a)) - hxDist(...hxQR(b))), out = {};
    const put = (id, lv) => { const k = Object.keys(st.b).find(k => st.b[k].id === id) || spots.find(k => { const ch = hxCheck(id, k, st); return ch.ok && !ch.warn.length && hxLinked(k, hxLinks(st), { b: { [k]: { id } } }); }) || spots.find(k => hxCheck(id, k, st).ok); st.b[k] = { id, start: '2026-10-01', ready: '2026-10-03', reps: [t], lv, rot: 0 }; return k; };
    out.camp = put('camp', 5); put('drill', 1); put('pen', 5);
    window.isLv = () => 12; const a = NEW => NEW.map(x => trOpen(x));
    const NEW = ['stone', 'charger', 'lmage'], yard1 = a(NEW), why = trLockWhy('stone');
    put('drill', 2); const yard2 = a(NEW);
    window.isLv = () => 7; const lv7 = a(NEW); window.isLv = () => 12;
    put('drill', 5); const A2 = trSt(); A2.tl = { ...(A2.tl || {}), sword: 2, stone: 3, charger: 2, lmage: 4 };
    save(); return { yard1, yard2, lv7, why, space: trSpace(), drill: trDrillHtml().includes('Stoneback') };
  }, today);
  ok(g2.yard1.every(x => !x) && g2.yard2.every(x => x) && g2.lv7.every(x => !x) && /level 8/.test(g2.why), '2. tier 2 opens at player level 8 with a level 2 Drill Yard ' + JSON.stringify(g2));
  ok(g2.drill, '2b. the Drill Yard lists the new troops to train');
  const pk = await ev(() => { const h = sgaPickHtml(sgAttacker()), d = document.createElement('div'); d.innerHTML = h; return [d.querySelectorAll('.sga-tr').length, d.querySelectorAll('.sga-tr.off').length, d.querySelector('[data-t="stone"]') ? 1 : 0]; });
  ok(pk[0] === 12 && pk[1] === 3 && pk[2], '2c. the army picker shows all 12 troops, only tier 3 (flyers and the Wisp) locked ' + JSON.stringify(pk));

  // 3. the sim, run straight in the page (no drawing)
  const s3 = await ev(() => {
    const A = { ...sgAttacker(), max: 900, body: 30, mind: 24, pw: 1.2, spd: 1.1, spot: .3, cls: 'striker', dr: 0, dodge: 0, regen: 0 };
    const D6 = sgFortDoc(6), D3 = sgFortDoc(3), D5 = sgFortDoc(5), out = {};
    const kinds = d => Object.keys(d.b).filter(k => k[0] !== '_').map(k => k.split('.')[0]);
    out.fort = { six: ['sunlance', 'gust'].map(x => kinds(D6).includes(x)), three: ['sunlance', 'gust'].map(x => kinds(D3).includes(x)), five: ['sunlance', 'gust'].map(x => kinds(D5).includes(x)) };
    const run = (d, army, side = 0, extra = {}) => sgArmyRun(d, { side, prio: 'towers', when: 'hurt', army, auto: 1, v: 3, ...extra }, A, 'tst|' + JSON.stringify(army) + side, '');
    // the first thing each of a type hits (from the frames), by its kind
    const firstHits = (r, t) => { const seen = {}; for (const f of r.frames) for (const u of f[8] || []) if (u[1] === t && u[6] === 'hit' && u[8] >= 0 && !(u[0] in seen)) seen[u[0]] = r.S[u[8]].kind; return Object.values(seen); };
    // chargers: they jump walls and go for towers
    const rc = run(D5, { charger: 4 });
    out.charger = { jumps: rc.ev.filter(e => e.kind === 'jump').length, first: firstHits(rc, 'charger') };
    // stonebacks: towers first (walls only when in the way)
    const rs = run(D5, { stone: 4 });
    out.stone = { first: firstHits(rs, 'stone'), broke: rs.sum.broke };
    // Lumen Mages: splash hits more than one thing (compare with the splash switched off)
    const rm = run(D5, { lmage: 6 }); const sp = SGA.types.lmage.splash; SGA.types.lmage.splash = 0; const rm0 = run(D5, { lmage: 6 }); SGA.types.lmage.splash = sp;
    out.lmage = { dmg: Math.round(rm.sum.dmgDone), dmg0: Math.round(rm0.sum.dmgDone), broke: rm.sum.broke, broke0: rm0.sum.broke };
    // the mage tower never hits a troop right under it; archer towers stay on whoever they hurt
    const big = { sword: 12, archer: 8, brute: 4, healer: 2, scamp: 4, boom: 2, stone: 1, charger: 1, lmage: 2 };
    // land on the side nearest the Sunlance (and its Gust trap is near the coast on most layouts)
    const Wd = sgWorld(D6), sl = Wd.S.find(s => s.base === 'sunlance'), side = ((Math.round(Math.atan2(sl.z, sl.x) / (Math.PI / 3)) % 6) + 6) % 6;
    // (the walls taken down, so the army gets in among the inner defences within the 3 minutes)
    const D6o = JSON.parse(JSON.stringify(D6)); D6o.b._wl = [];
    const rb = run(D6o, big, side), rb2 = sgArmyRun(D6o, { side, prio: 'towers', when: 'hurt', army: big, auto: 1 }, A, 'tst|old', '');
    const W = sgWorld(D6o), mt = rb.S.filter(s => s.kind === 'tower' && W.S[rb.S.indexOf(s)].base === 'magetw').map(s => rb.S.indexOf(s));
    const mageD = rb.ev.filter(e => e.kind === 'shot' && mt.includes(e.from)).map(e => Math.hypot(e.x - rb.S[e.from].x, e.z - rb.S[e.from].z) / 2);
    const mageD2 = rb2.ev.filter(e => e.kind === 'shot' && mt.includes(e.from)).map(e => Math.hypot(e.x - rb2.S[e.from].x, e.z - rb2.S[e.from].z) / 2);
    const hpAt = (r, t, id) => { const f = r.frames[Math.min(r.frames.length - 1, Math.round(t / SG.dt))], u = (f[8] || []).find(u => u[0] === id); return u ? u[5] : f[3]; };
    const switches = r => { let sw = 0, bad = 0; const last = {}; for (const e of r.ev) if (e.kind === 'shot' && e.tb === 'archer') { const L = last[e.from]; if (L && L.u !== e.u) { sw++; const hp = hpAt(r, e.t - .1, L.u), u = r.frames[Math.round(e.t / SG.dt) - 1]?.[8]?.find(x => x[0] === L.u), s = r.S[e.from]; if (hp > 0 && u && Math.hypot(u[2] - s.x, u[4] - s.z) / 2 < SG.archer.r - .3) bad++; } last[e.from] = e; } return { sw, bad }; };
    out.towers = { mageShots: mageD.length, mageMin: +Math.min(...mageD).toFixed(2), oldMin: +Math.min(...mageD2).toFixed(2), focus: switches(rb), focusOld: switches(rb2) };
    // the Sunlance: a beam that ramps up to ×4; the Gust trap throws small troops back to the coast
    const beams = rb.frames.map(f => f[10]).filter(Boolean).flat(), coast = new Set(sgRim(hhStOf(D6o)));
    // the Gust trap moved onto the way in from the east coast, and small troops landing there
    const Dg = JSON.parse(JSON.stringify(D6o)), stg = hhStOf(Dg), spw = sgSpawn(stg, 0), used = new Set(Object.values(Dg.b).map(v => v?.at)), gk = hxNb(spw).filter(k => !used.has(k) && sgTerr(k, stg).pass).sort((a, b) => hxDist(...hxQR(a)) - hxDist(...hxQR(b)))[0];
    Dg.b['gust.1'].at = gk; const gside = 0;
    const rg = sgArmyRun(Dg, { side: 0, prio: 'towers', when: 'hurt', army: { sword: 10, scamp: 6, archer: 4 }, auto: 1, v: 3 }, { ...A, spot: 0 }, 'tst|gust', '');
    const gu = rg.ev.filter(e => e.kind === 'gust');
    const landed = gu.map(e => { const f = rg.frames[Math.min(rg.frames.length - 1, Math.round((e.t + SG.trap.gust.fly + .3) / SG.dt))], u = (f[8] || []).find(u => u[0] === e.u); return u ? (u[5] <= 0 || coast.has(hxFromXZ(u[2], u[4])) || [...coast].some(k => { const [x, z] = hxPos(...hxQR(k)); return Math.hypot(x - u[2], z - u[4]) < 1.6; })) : true; });
    out.lance = { beams: rb.ev.filter(e => e.kind === 'beam').length, maxK: Math.max(0, ...beams.map(b => b[4])), dmg: Math.round(rb.sum.dmgBy.Sunlance || 0), old: rb2.ev.filter(e => e.kind === 'beam').length + (rb2.frames.some(f => f[10]) ? 1 : 0) };
    out.side = side; out.gust = { thrown: gu.length, types: [...new Set(gu.map(e => e.ut))], landed: landed.every(Boolean), old: sgArmyRun(Dg, { side: 0, prio: 'towers', when: 'hurt', army: { sword: 10, scamp: 6, archer: 4 }, auto: 1 }, { ...A, spot: 0 }, 'tst|gust', '').ev.filter(e => e.kind === 'gust').length };
    // the hero and big troops don't set a Gust trap off: a run with only the hero and stonebacks never throws anyone
    const rh = run(D6o, { stone: 6 }, side); out.gustBig = rh.ev.filter(e => e.kind === 'gust').length;
    out.stars = [rb.stars, rb.pct, rb2.stars, rb2.pct];
    return out;
  });
  ok(s3.fort.six.every(Boolean) && !s3.fort.three.some(Boolean) && !s3.fort.five[0] && s3.fort.five[1], '3. the practice fortress has a Sunlance from level 6 and a Gust trap from level 4 ' + JSON.stringify(s3.fort));
  ok(s3.charger.jumps > 0 && s3.charger.first.length && s3.charger.first.every(k => k === 'tower' || k === 'guard'), '3b. chargers jump walls and go for the towers ' + JSON.stringify(s3.charger));
  ok(s3.stone.first.length && s3.stone.first.every(k => k === 'tower' || k === 'wall' || k === 'gate' || k === 'guard'), '3c. stonebacks go for the towers (breaking walls only on the way) ' + JSON.stringify(s3.stone));
  ok(s3.lmage.dmg > s3.lmage.dmg0 * 1.15, '3d. the Lumen Mage\'s splash hits more than its target ' + JSON.stringify(s3.lmage));
  ok(s3.towers.mageShots > 0 && s3.towers.mageMin >= 1.39, '3e. the mage tower can\'t hit troops right under it ' + JSON.stringify(s3.towers));
  ok(s3.towers.focus.bad === 0, '3f. archer towers stay on whoever they hurt until it falls or leaves range ' + JSON.stringify([s3.towers.focus, s3.towers.focusOld]));
  ok(s3.lance.beams > 0 && s3.lance.maxK > 3 && s3.lance.dmg > 0 && s3.lance.old === 0, '3g. the Sunlance holds a beam that ramps up to ×4 (old runs: no beam) ' + JSON.stringify(s3.lance));
  ok(s3.gust.thrown > 0 && s3.gust.landed && s3.gust.types.every(t => ['sword', 'archer', 'scamp', 'boom'].includes(t)) && s3.gust.old === 0, '3h. the Gust trap throws small troops back to the coast (old runs: never) ' + JSON.stringify(s3.gust));
  ok(s3.gustBig === 0, '3i. big troops and the hero don\'t set a Gust trap off');
  console.log('   test island level 6, mixed army: new rules ' + s3.stars.slice(0, 2) + ', old rules ' + s3.stars.slice(2));

  // 4. the house build tray lists the new defences
  await ev(() => { ui.isPanel = null; ui.hxSel = null; HI.at = 0; HI.err = ''; HI.h = ''; view = 'islands'; ui.isTab = 'house'; render(); });
  await p.waitForFunction(() => HI.doc && IS3.house === 'hexh', null, { timeout: 25000 }).catch(() => { }); await sleep(800);
  await ev(() => { ui.isSel = null; ui.isPanel = 'shop'; ui.btTab = { house: 'def' }; render(); }); await sleep(400);
  const t4 = await ev(() => document.querySelector('#isfull')?.innerText || document.body.innerText);
  ok(/Sunlance/.test(t4) && /Gust trap/.test(t4), '4. the house Defence tab has the Sunlance and the Gust trap');
  await p.screenshot({ path: S + '/t3-shop.png' });
  const look = await ev(() => { const out = {}; for (const id of ['sunlance', 'gust']) { const it = hhItem(id), g = hxMakeModel(it, 'blue'); let n = 0; g.traverse(m => { if (m.isMesh) n++; }); out[id] = n; } return out; });
  ok(look.sunlance > 3 && look.gust > 3, '4b. both have their own 3D look ' + JSON.stringify(look));

  // 5. Lead an army on the level 6 practice fortress with all nine troops: real models, beams, then an exact replay
  await ev(() => { ui.isPanel = null; render(); sgFortGo(6); });
  await p.waitForFunction(() => SG_VIS?.why === 'fort' && HI.doc?.b?._wl?.length, null, { timeout: 8000 }).catch(() => { }); await sleep(1500);
  await p.screenshot({ path: S + '/t3-fort.png' });
  await ev(() => { ui.sgArmy = { sword: 4, archer: 4, brute: 1, healer: 1, scamp: 3, boom: 2, stone: 1, charger: 2, lmage: 2 }; render(); });
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P && ui.sgRun?.army, null, { timeout: 15000 }).catch(() => { }); await sleep(600);
  const c5 = await ev(() => [SGA_P.ch.v, SGA_P.ch.army, SGA_P.ch.tl, sgaHudHtml().includes('Stonebacks')]);
  ok(c5[0] >= 3 && c5[1].stone === 1 && c5[2]?.lmage === 4 && c5[3], '5. the run carries the new rules, the new troops and their levels ' + JSON.stringify(c5));
  await ev(() => { const s = SGA_P.M.S.find(s => s.base === 'sunlance'), near = [...SGA_P.M.coast].sort((a, b) => { const [ax, az] = hxPos(...hxQR(a)), [bx, bz] = hxPos(...hxQR(b)); return Math.hypot(ax - s.x, az - s.z) - Math.hypot(bx - s.x, bz - s.z); }).slice(0, 3); let i = 0; for (const t of ['stone', 'charger', 'boom', 'brute', 'sword', 'hero', 'scamp', 'archer', 'lmage', 'healer']) for (let j = 0; j < SGA_P.M.left[t]; j++) SGA_P.q.push({ d: [t, near[i++ % near.length]] }); });
  await p.waitForFunction(() => !SGA_P || SGA_P.M.U.length >= 21, null, { timeout: 60000 }).catch(() => { }); await sleep(2500);
  const d5 = await ev(() => { const O = Object.values(SGR.us || {}); return { n: O.length, tm: O.filter(o => o.H.tm).length, types: [...new Set(O.map(o => o.t))].sort() }; });
  ok(d5.n >= 18 && d5.tm === d5.n && NEW.every(t => d5.types.includes(t)), '5b. the new troops are on the island with their own models ' + JSON.stringify(d5));
  await p.screenshot({ path: S + '/t3-fight.png' });
  for (const t of NEW) { await ev(t => { const u = SGA_P?.M.U.find(u => u.t === t && u.hp > 0) || SGA_P?.M.U.find(u => u.t === t); if (u) { IS3.tgt = [u.x, u.z]; IS3.dist = 8; is3draw(); } }, t); await sleep(600); await p.screenshot({ path: S + '/t3-close-' + t + '.png' }); }
  // wait for a Sunlance beam to show
  await ev(() => { ui.sgRun.speed = 2; }); let beamSeen = false;
  for (let i = 0; i < 400 && !beamSeen && await ev(() => !!SGA_P); i++) { await sleep(250); beamSeen = await ev(() => (SGR.beams || []).some(m => m.visible)); if (beamSeen) await ev(() => { const s = SGA_P?.M.S.find(s => s.base === 'sunlance'); if (s) { IS3.tgt = [s.x, s.z]; IS3.dist = 12; is3draw(); } }); }
  await p.screenshot({ path: S + '/t3-beam.png' });
  ok(beamSeen || !(await ev(() => SGA_P?.M.S.some(s => s.base === 'sunlance' && s.hp > 0))), '5c. a Sunlance beam is drawn while it\'s on someone');
  await ev(() => { if (ui.sgRun) ui.sgRun.speed = 40; });
  await p.waitForFunction(() => ui.sgRun?.done && !SGA_P, null, { timeout: 200000 }).catch(() => { }); await sleep(800);
  const r5 = await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); return [R.res.stars, R.res.pct, back.stars, back.pct, JSON.stringify(back.ev) === JSON.stringify(R.res.ev), R.res.ev.filter(e => ['jump', 'gust', 'beam'].includes(e.kind)).map(e => e.kind).filter((x, i, a) => a.indexOf(x) === i)]; });
  ok(r5[4] && r5[0] === r5[2] && r5[1] === r5[3], '5d. the run replays exactly ' + JSON.stringify(r5));
  await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); sgReplayStop(); ui.sgRun = { ...R, res: back, rt: 0, done: false, speed: 1, live: false }; render(); sgReplayStart(); });
  await sleep(4000);
  const d6 = await ev(() => { const O = Object.values(SGR.us || {}); return { n: O.length, tm: O.filter(o => o.H.tm).length }; });
  ok(d6.n > 0 && d6.tm === d6.n, '6. watching it back draws the new troops too ' + JSON.stringify(d6));
  const f7 = await ev(() => { const g = TM.gltf; TM.gltf = null; TM.fail = true; const h = ['stone', 'charger', 'lmage'].map(t => sgaMake(t, 3)); TM.gltf = g; TM.fail = false; return h.every(x => x && !x.tm); });
  ok(f7, '7. without troops.glb the new troops fall back to stand-ins');
  ok(!errs.length, '8. no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
