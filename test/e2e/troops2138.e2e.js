// 2.138: troop stage T4, air. Two tier 3 flyers (Armabee, Ember Drake) with their own models that fly over walls,
// moats, cliffs and ground traps, and two air defences (Skybolt, Sky snare). Archer towers, Sunlances and guards hit
// flyers; the mage tower can't. New runs carry ch.v = 4; older runs replay with the old rules.
// Every house document is mocked, so no sign-in is needed.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/troops2138.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47944' }, stdio: 'ignore' });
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
  await p.goto('http://127.0.0.1:47944/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const clk = async s => { await p.waitForSelector(s, { state: 'attached', timeout: 8000 }); await ev(x => document.querySelector(x).click(), s); };
  const today = await ev(() => today());
  const NEW = ['bee', 'drake'];

  // 1. the two flyers build from troops.glb at every level, gain parts as they level, and have every clip the siege asks for
  const sz = fs.statSync(__dirname + '/../../web/hero/troops.glb').size;
  await ev(() => tmLoad());
  const m1 = await ev(NEW => {
    const out = {};
    for (const t of NEW) { out[t] = []; for (let lv = 1; lv <= 5; lv++) { const h = tmMake(t, lv); if (!h) { out[t].push(null); continue; } let n = 0; h.root.traverse(m => { if (m.isMesh) n++; }); out[t].push({ tm: h.tm, n }); h.dispose(); } }
    const miss = [];
    for (const t of NEW) for (const lv of [1, 5]) { const h = tmMake(t, lv); for (const n of ['Idle', 'Running_A', 'Walking_C', 'Walking_A', 'Death_A', 'Hit_A', 'Jump_Idle', 'Spellcast_Raise', h.swing(0, 0)]) { const a = h.play(n); if (!a || !a.getClip().name.startsWith(t + '|')) miss.push(t + lv + ':' + n + '=' + a?.getClip().name); } h.update(.1); h.dispose(); }
    return { out, miss };
  }, NEW);
  ok(sz < 3e6, '1. troops.glb is still under 3 MB (' + sz + ' bytes)');
  ok(Object.values(m1.out).every(a => a.every(x => x && x.tm && x.n > 0) && a[4].n > a[0].n), '1b. Armabee and Ember Drake build at levels 1 to 5 and gain parts ' + JSON.stringify(Object.fromEntries(Object.entries(m1.out).map(([t, a]) => [t, a.map(x => x && x.n)]))));
  ok(!m1.miss.length, '1c. every animation the siege asks for maps to their own flying clips ' + JSON.stringify(m1.miss));
  await ev(NEW => {
    document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close();
    const c = document.createElement('canvas'); c.width = 1400; c.height = 900; c.id = 'tmlineup'; c.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#9fd3f5'; document.body.appendChild(c);
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true }); r.outputEncoding = THREE.sRGBEncoding; r.setClearColor('#9fd3f5');
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#8a7a60', 1.1)); const sun = new THREE.DirectionalLight('#fff3dc', 1.4); sun.position.set(3, 8, 6); sc.add(sun);
    const cam = new THREE.PerspectiveCamera(30, 1400 / 900, .1, 100); cam.position.set(0, 4.2, 11); cam.lookAt(0, 1, 0);
    // columns: levels 1 to 5, then a back view at level 5; rows: Armabee in front, Ember Drake behind
    NEW.forEach((t, i) => { for (let lv = 1; lv <= 6; lv++) { const h = tmMake(t, Math.min(5, lv), 1); h.root.position.set((lv - 3.5) * (i ? 2.1 : 1.5), .3, (i ? -1 : 1) * 1.4); h.root.rotation.y = lv === 6 ? Math.PI - .4 : .35; h.play(lv === 3 ? h.swing(0, 0) : lv === 4 ? 'Running_A' : 'Idle'); h.update(.3 + lv * .17); sc.add(h.root); } });
    r.render(sc, cam); window.__tml = () => { r.dispose(); c.remove(); };
  }, NEW);
  await sleep(500); await p.screenshot({ path: S + '/t4-lineup.png' }); await ev(() => window.__tml());

  // 2. tier 3 is gated: player level 14 and a level 3 Drill Yard
  const g2 = await ev(t => {
    ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify', 'sieges'];
    hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true;
    const c = cdState(); c.got = { l: 20000, e: 20000 }; c.isl = { refunded: t };
    c.hx = { v: 1, from: t, b: {}, road: ['1,0', '1,-1', '0,-1', '-1,0', '-1,1', '0,1'], clr: [], mark: { l: 0, e: 0 } };
    hxMigrate();
    const st = hxState(), spots = [...hxLand().keys()].sort((a, b) => hxDist(...hxQR(a)) - hxDist(...hxQR(b))), out = {};
    const put = (id, lv) => { const k = Object.keys(st.b).find(k => st.b[k].id === id) || spots.find(k => { const ch = hxCheck(id, k, st); return ch.ok && !ch.warn.length && hxLinked(k, hxLinks(st), { b: { [k]: { id } } }); }) || spots.find(k => hxCheck(id, k, st).ok); st.b[k] = { id, start: '2026-10-01', ready: '2026-10-03', reps: [t], lv, rot: 0 }; return k; };
    out.camp = put('camp', 5); put('drill', 2); put('pen', 5);
    window.isLv = () => 16; const a = NEW => NEW.map(x => trOpen(x));
    const NEW = ['bee', 'drake'], yard2 = a(NEW), why = trLockWhy('bee');
    put('drill', 3); const yard3 = a(NEW);
    window.isLv = () => 13; const lv13 = a(NEW); window.isLv = () => 16;
    put('drill', 5); const A2 = trSt(); A2.tl = { ...(A2.tl || {}), bee: 3, drake: 2 };
    save(); return { yard2, yard3, lv13, why, space: trSpace(), drill: trDrillHtml().includes('Armabee') && trDrillHtml().includes('Ember Drake') };
  }, today);
  ok(g2.yard2.every(x => !x) && g2.yard3.every(x => x) && g2.lv13.every(x => !x) && /level 14/.test(g2.why), '2. tier 3 opens at player level 14 with a level 3 Drill Yard ' + JSON.stringify(g2));
  ok(g2.drill, '2b. the Drill Yard lists the flyers to train');
  const pk = await ev(() => { const h = sgaPickHtml(sgAttacker()), d = document.createElement('div'); d.innerHTML = h; return [d.querySelectorAll('.sga-tr').length, d.querySelectorAll('.sga-tr.off').length, d.querySelector('[data-t="bee"]') ? 1 : 0, d.querySelector('[data-t="drake"]') ? 1 : 0]; });
  ok(pk[0] === 12 && pk[1] === 0 && pk[2] && pk[3], '2c. the army picker shows all 12 troops, none locked ' + JSON.stringify(pk));
  const tr2 = await ev(() => { const s = sgaEnc([[5, { d: ['bee', '9,-3'] }], [40, { d: ['drake', '-9,2'] }], [41, { s: 1 }]]), m = sgaDec(s); return [s, m.get(5)?.[0]?.d, m.get(40)?.[0]?.d]; });
  ok(tr2[1]?.[0] === 'bee' && tr2[1][1] === '9,-3' && tr2[2]?.[0] === 'drake', '2d. played runs record and read back flyer drops ' + JSON.stringify(tr2));

  // 3. the sim, run straight in the page (no drawing)
  const s3 = await ev(() => {
    const A = { ...sgAttacker(), max: 900, body: 30, mind: 24, pw: 1.2, spd: 1.1, spot: 0, cls: 'striker', dr: 0, dodge: 0, regen: 0 };
    const out = {}, kinds = d => Object.keys(d.b).filter(k => k[0] !== '_').map(k => k.split('.')[0]);
    out.fort = Object.fromEntries([4, 5, 6, 7].map(lv => [lv, ['skybolt', 'skysnare'].map(x => kinds(sgFortDoc(lv)).includes(x))]));
    const D5 = sgFortDoc(5), W5 = sgWorld(D5), walls = new Set(W5.S.filter(s => s.kind === 'wall' || s.kind === 'gate').flatMap(s => s.hexes));
    const run = (d, army, v = 4, side = 0, extra = {}) => sgArmyRun(d, { side, prio: 'towers', when: 'hurt', army, auto: 1, v, ...extra }, A, 'air|' + JSON.stringify(army) + side, '');
    const isAir = t => t === 'bee' || t === 'drake';
    // flyers never hit walls, fly over them (high up), and never set off ground traps
    const ra = run(D5, { bee: 6, drake: 1 });
    let wallHits = 0, overWall = 0, lowest = 9; for (const f of ra.frames) for (const u of f[8] || []) { if (!isAir(u[1]) || u[5] <= 0) continue; if (u[6] === 'hit' && u[8] >= 0 && walls.has(ra.S[u[8]].k)) wallHits++; const k = hxFromXZ(u[2], u[4]); if (walls.has(k)) overWall++; lowest = Math.min(lowest, u[3] - hxHt(k, hhStOf(D5))); }
    out.fly = { wallHits, overWall, lowest: +lowest.toFixed(2), stars: ra.stars, pct: ra.pct };
    // a moat right round the hall (ring 4): ground troops can't reach anything inside, flyers can
    const Dm = JSON.parse(JSON.stringify(D5)); Dm.b._wl = []; const ring = []; for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) if (hxDist(q, r) === 4) ring.push(hxK(q, r));
    Dm.b._sg = { ...(Dm.b._sg || {}), tf: Object.fromEntries(ring.map(k => [k, { t: 'water' }])) };
    const inner = sgWorld(Dm).S.filter(s => s.hexes.every(h => hxDist(...hxQR(h)) < 4)).map(s => s.i);
    const hitIn = (r, f) => { let n = 0; for (const fr of r.frames) for (const u of fr[8] || []) if (f(u[1]) && u[6] === 'hit' && inner.includes(u[8])) n++; return n; };
    out.moat = { ground: hitIn(run(Dm, { sword: 20, brute: 4 }), () => true), air: hitIn(run(Dm, { bee: 6, drake: 1 }), isAir) };
    // a spike pit and a Sky snare on the way in from the east coast: swordsmen set off the spikes, flyers the Sky snare
    const Dt = JSON.parse(JSON.stringify(D5)); Dt.b._wl = []; const stt = hhStOf(Dt), spw = sgSpawn(stt, 0), used = new Set(Object.values(Dt.b).map(v => v?.at));
    const free = hxNb(spw).filter(k => !used.has(k) && sgTerr(k, stt).pass && hxDist(...hxQR(k)) < hxDist(...hxQR(spw))).sort();
    const tk = Object.keys(Dt.b).filter(k => /^(spike|snare|rune|gust|skysnare)\./.test(k)); for (const k of tk) if (!/^(spike\.1|skysnare\.1)$/.test(k)) delete Dt.b[k];
    // spike pits on every hex inland from the landing hex but one, and the Sky snare on that one
    free.slice(1).forEach((k, i) => { Dt.b['spike.' + (i + 1)] = { ...Dt.b['skysnare.1'], at: k }; }); Dt.b['skysnare.1'].at = free[0];
    const drop = (army, v = 4) => { const ch = { side: 0, prio: 'towers', when: 'hurt', army, v }, M = sgArmySim(Dt, ch, A, 'trap|' + JSON.stringify(army)); let n = 0; for (const t of Object.keys(army)) for (let i = 0; i < army[t]; i++) M.step({ d: [t, spw] }); while (!M.over() && M.n() < 400) M.step(); return M.res(); };
    const tg = drop({ sword: 6 }), ta = drop({ bee: 4 }), ta3 = drop({ bee: 4 }, 3);
    const trapsOf = r => r.ev.filter(e => e.kind === 'trap').map(e => e.tk);
    const held = ta.frames.some(f => (f[8] || []).some(u => u[1] === 'bee' && u[6] === 'root' && u[3] > 1));
    out.traps = { at: free, ground: trapsOf(tg), air: trapsOf(ta), held, dmg: Math.round(ta.sum.dmgBy['Sky snare'] || 0), old: trapsOf(ta3) };
    // which towers shoot what (open layout, so everything gets in range): Skybolts only flyers, mage towers never
    const Do = JSON.parse(JSON.stringify(sgFortDoc(6))); Do.b._wl = [];
    const big = { bee: 4, drake: 1, sword: 6, archer: 4, healer: 1 };
    const Wo = sgWorld(Do), sb = Wo.S.find(s => s.base === 'skybolt'), sl = Wo.S.find(s => s.base === 'sunlance'), sideOf = s => ((Math.round(Math.atan2(s.z, s.x) / (Math.PI / 3)) % 6) + 6) % 6;
    const rm = run(Do, big, 4, sideOf(sb)), rl = run(Do, { bee: 4, drake: 1 }, 4, sideOf(sl)), base = i => Wo.S[i].base;
    const typeOf = (r, id) => r.U.find(u => u.id === id)?.t || 'hero';
    const shots = {}; for (const e of rm.ev) if (e.kind === 'shot') { const k = base(e.from) + ':' + (isAir(typeOf(rm, e.u)) ? 'air' : 'ground'); shots[k] = (shots[k] || 0) + 1; }
    const beams = {}; for (const r of [rm, rl]) for (const e of r.ev) if (e.kind === 'beam') { const k = isAir(typeOf(r, e.u)) ? 'air' : 'ground'; beams[k] = (beams[k] || 0) + 1; }
    const rg = run(Do, { sword: 10, archer: 6, brute: 2 }, 4, sideOf(sb));
    out.towers = { shots, beams, groundOnly: rg.ev.filter(e => e.kind === 'shot' && base(e.from) === 'skybolt').length, stars: [rm.stars, rm.pct] };
    // the old rules (ch.v 3): Skybolts never shoot and Sky snares never spring, whatever comes
    const r3 = run(Do, big, 3, sideOf(sb));
    out.old = { sky: r3.ev.filter(e => e.kind === 'shot' && base(e.from) === 'skybolt').length, snare: r3.ev.filter(e => e.kind === 'trap' && e.tk === 'skysnare').length, flyHigh: r3.frames.some(f => (f[8] || []).some(u => isAir(u[1]) && u[3] > 1.6)) };
    return out;
  });
  ok(!s3.fort[4].some(Boolean) && s3.fort[5].every(Boolean) && s3.fort[6].every(Boolean) && s3.fort[7].every(Boolean), '3. the practice fortress has a Skybolt and a Sky snare from level 5 ' + JSON.stringify(s3.fort));
  ok(s3.fly.wallHits === 0 && s3.fly.overWall > 0 && s3.fly.lowest > 1, '3b. flyers never hit walls, fly over them and stay up in the air ' + JSON.stringify(s3.fly));
  ok(s3.moat.ground === 0 && s3.moat.air > 0, '3c. with a moat round the hall, only flyers reach what\'s inside ' + JSON.stringify(s3.moat));
  ok(s3.traps.ground.includes('spike') && !s3.traps.ground.includes('skysnare') && s3.traps.air.includes('skysnare') && !s3.traps.air.includes('spike') && s3.traps.held && s3.traps.dmg > 0, '3d. ground troops set off the spike pit, flyers pass over it and spring the Sky snare, which holds them ' + JSON.stringify(s3.traps));
  ok(!s3.traps.old.includes('skysnare'), '3e. old runs (v3) never spring a Sky snare ' + JSON.stringify(s3.traps.old));
  const T = s3.towers.shots;
  ok((T['skybolt:air'] || 0) > 0 && !T['skybolt:ground'] && s3.towers.groundOnly === 0, '3f. Skybolts only shoot flyers ' + JSON.stringify(s3.towers));
  ok(!T['magetw:air'] && (T['magetw:ground'] || 0) > 0, '3g. the mage tower never shoots flyers');
  ok((T['archer:air'] || 0) > 0 && (s3.towers.beams.air || 0) > 0, '3h. archer towers and the Sunlance hit flyers too');
  ok(s3.old.sky === 0 && s3.old.snare === 0 && !s3.old.flyHigh, '3i. under the old rules (v3) nothing flies and the air defences stay quiet ' + JSON.stringify(s3.old));

  // 4. the house build tray lists the air defences
  await ev(() => { ui.isPanel = null; ui.hxSel = null; HI.at = 0; HI.err = ''; HI.h = ''; view = 'islands'; ui.isTab = 'house'; render(); });
  await p.waitForFunction(() => HI.doc && IS3.house === 'hexh', null, { timeout: 25000 }).catch(() => { }); await sleep(800);
  await ev(() => { ui.isSel = null; ui.isPanel = 'shop'; ui.btTab = { house: 'def' }; render(); }); await sleep(400);
  const t4 = await ev(() => document.querySelector('#isfull')?.innerText || document.body.innerText);
  ok(/Skybolt/.test(t4) && /Sky snare/.test(t4), '4. the house Defence tab has the Skybolt and the Sky snare');
  await p.screenshot({ path: S + '/t4-shop.png' });
  const look = await ev(() => { const out = {}; for (const id of ['skybolt', 'skysnare']) { const it = hhItem(id), g = hxMakeModel(it, 'blue'); let n = 0; g.traverse(m => { if (m.isMesh) n++; }); out[id] = n; } return out; });
  ok(look.skybolt > 3 && look.skysnare > 3, '4b. both have their own 3D look ' + JSON.stringify(look));

  // 5. Lead an army on the level 6 practice fortress with flyers: real models up in the air with shadows, then an exact replay
  await ev(() => { ui.isPanel = null; render(); sgFortGo(6); });
  await p.waitForFunction(() => SG_VIS?.why === 'fort' && HI.doc?.b?._wl?.length, null, { timeout: 8000 }).catch(() => { }); await sleep(1500);
  await ev(() => { ui.sgArmy = { sword: 4, archer: 4, healer: 1, bee: 4, drake: 1 }; render(); });
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P && ui.sgRun?.army, null, { timeout: 15000 }).catch(() => { }); await sleep(600);
  const c5 = await ev(() => [SGA_P.ch.v, SGA_P.ch.army, SGA_P.ch.tl, sgaHudHtml().includes('Armabees') && sgaHudHtml().includes('Ember Drakes')]);
  ok(c5[0] >= 4 && c5[1].bee === 4 && c5[1].drake === 1 && c5[2]?.bee === 3 && c5[3], '5. the run carries the v4 rules, the flyers and their levels ' + JSON.stringify(c5));
  // the flyers by key, on the coast nearest the Skybolt
  const kk = await ev(() => sgaCardKeys()); // 2.139: the keys follow the cards on the bar
  await p.keyboard.press(kk.bee); const selB = await ev(() => SGA_P.sel); await p.keyboard.press(kk.drake); const selD = await ev(() => SGA_P.sel);
  ok(selB === 'bee' && selD === 'drake', '5b. their keys pick the Armabee and the Ember Drake ' + [selB, selD]);
  await ev(() => { const s = SGA_P.M.S.find(s => s.base === 'skybolt'), near = [...SGA_P.M.coast].sort((a, b) => { const [ax, az] = hxPos(...hxQR(a)), [bx, bz] = hxPos(...hxQR(b)); return Math.hypot(ax - s.x, az - s.z) - Math.hypot(bx - s.x, bz - s.z); }).slice(0, 3); let i = 0; for (const t of ['drake', 'bee', 'hero', 'sword', 'archer', 'healer']) for (let j = 0; j < SGA_P.M.left[t]; j++) SGA_P.q.push({ d: [t, near[i++ % near.length]] }); });
  await p.waitForFunction(() => !SGA_P || SGA_P.M.U.length >= 15, null, { timeout: 60000 }).catch(() => { }); await sleep(3500);
  const d5 = await ev(() => { const O = Object.values(SGR.us || {}), st = SGA_P?.M.st, air = O.filter(o => o.t === 'bee' || o.t === 'drake'); return { n: O.length, tm: O.filter(o => o.H.tm).length, air: air.length, high: air.filter(o => o.H.root.visible && o.H.root.position.y - hxHt(hxFromXZ(o.H.root.position.x, o.H.root.position.z), st) > 1).length, shadows: air.filter(o => o.shadow?.visible).length }; });
  ok(d5.n >= 12 && d5.tm === d5.n && d5.air === 5 && d5.high >= 1 && d5.shadows >= 1, '5c. the flyers are drawn with their own models, up in the air with a shadow below ' + JSON.stringify(d5));
  await p.screenshot({ path: S + '/t4-fight.png' });
  for (const t of NEW) { await ev(t => { const u = SGA_P?.M.U.find(u => u.t === t && u.hp > 0) || SGA_P?.M.U.find(u => u.t === t); if (u) { IS3.tgt = [u.x, u.z]; IS3.dist = 9; is3draw(); } }, t); await sleep(700); await p.screenshot({ path: S + '/t4-close-' + t + '.png' }); }
  await ev(() => { const s = SGA_P?.M.S.find(s => s.base === 'skybolt'); if (s) { IS3.tgt = [s.x, s.z]; IS3.dist = 12; is3draw(); } }); await sleep(900); await p.screenshot({ path: S + '/t4-skybolt.png' });
  await ev(() => { if (ui.sgRun) ui.sgRun.speed = 40; });
  await p.waitForFunction(() => ui.sgRun?.done && !SGA_P, null, { timeout: 200000 }).catch(() => { }); await sleep(800);
  const r5 = await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); return [R.res.stars, R.res.pct, back.stars, back.pct, JSON.stringify(back.ev) === JSON.stringify(R.res.ev), JSON.stringify(back.frames) === JSON.stringify(R.res.frames)]; });
  ok(r5[4] && r5[5] && r5[0] === r5[2] && r5[1] === r5[3], '5d. the run replays exactly ' + JSON.stringify(r5));
  await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); sgReplayStop(); ui.sgRun = { ...R, res: back, rt: 0, done: false, speed: 1, live: false }; render(); sgReplayStart(); });
  await sleep(5000);
  const d6 = await ev(() => { const O = Object.values(SGR.us || {}); return { n: O.length, tm: O.filter(o => o.H.tm).length, air: O.filter(o => o.t === 'bee' || o.t === 'drake').length }; });
  ok(d6.n > 0 && d6.tm === d6.n && d6.air > 0, '6. watching it back draws the flyers too ' + JSON.stringify(d6));
  await ev(() => { sgReplayStop(); ui.sgRun = null; render(); });
  const f7 = await ev(() => { const g = TM.gltf; TM.gltf = null; TM.fail = true; const h = ['bee', 'drake'].map(t => sgaMake(t, 3)); TM.gltf = g; TM.fail = false; return h.every(x => x && !x.tm); });
  ok(f7, '7. without troops.glb the flyers fall back to stand-ins');
  const cr = await ev(() => TM_CREDITS.join(' ')); ok(/Armabees/.test(cr) && /Ember Drakes/.test(cr), '7b. the credits name the flyers');
  ok(!errs.length, '8. no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
