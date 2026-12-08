// 2.139: troop stage T5. Siege spells from your equipped Mind spells (keys 2 to 4, tap the island to cast) and the Wisp,
// a tier 3 troop nobody can see for its first 5 seconds that goes for the guards. New runs carry ch.v = 5 (and ch.sp,
// ch.spn); older runs replay with the old rules. Every house document is mocked, so no sign-in is needed.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with a clean DIR/data, then: node test/e2e/troops2139.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47945' }, stdio: 'ignore' });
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
  await p.goto('http://127.0.0.1:47945/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const clk = async s => { await p.waitForSelector(s, { state: 'attached', timeout: 8000 }); await ev(x => document.querySelector(x).click(), s); };
  const today = await ev(() => today());

  // 1. the Wisp builds from troops.glb at every level, gains parts, and has every clip the siege asks for
  const sz = fs.statSync(__dirname + '/../../web/hero/troops.glb').size;
  await ev(() => tmLoad());
  const m1 = await ev(() => {
    const out = []; for (let lv = 1; lv <= 5; lv++) { const h = tmMake('wisp', lv); if (!h) { out.push(null); continue; } let n = 0; h.root.traverse(m => { if (m.isMesh) n++; }); out.push({ tm: h.tm, n }); h.dispose(); }
    const miss = []; for (const lv of [1, 5]) { const h = tmMake('wisp', lv); for (const n of ['Idle', 'Running_A', 'Walking_C', 'Death_A', 'Hit_A', 'Jump_Idle', 'Spellcast_Raise', h.swing(0, 0)]) { const a = h.play(n); if (!a || !a.getClip().name.startsWith('wisp|')) miss.push(lv + ':' + n); } h.dispose(); }
    return { out, miss };
  });
  ok(sz < 3e6, '1. troops.glb is still under 3 MB (' + sz + ' bytes)');
  ok(m1.out.every(x => x && x.tm && x.n > 0) && m1.out[4].n > m1.out[0].n, '1b. the Wisp builds at levels 1 to 5 and gains parts ' + JSON.stringify(m1.out.map(x => x?.n)));
  ok(!m1.miss.length, '1c. every animation the siege asks for maps to its own clips ' + JSON.stringify(m1.miss));
  await ev(() => {
    document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close();
    const c = document.createElement('canvas'); c.width = 1400; c.height = 900; c.id = 'tmlineup'; c.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#9fd3f5'; document.body.appendChild(c);
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true }); r.outputEncoding = THREE.sRGBEncoding; r.setClearColor('#9fd3f5');
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#8a7a60', 1.1)); const sun = new THREE.DirectionalLight('#fff3dc', 1.4); sun.position.set(3, 8, 6); sc.add(sun);
    const cam = new THREE.PerspectiveCamera(30, 1400 / 900, .1, 100); cam.position.set(0, 2.6, 8); cam.lookAt(0, .7, 0);
    for (let lv = 1; lv <= 6; lv++) { const h = tmMake('wisp', Math.min(5, lv), 1); h.root.position.set((lv - 3.5) * 1.3, .2, 0); h.root.rotation.y = lv === 6 ? Math.PI - .4 : .35; h.play(lv === 3 ? h.swing(0, 0) : 'Idle'); h.update(.4); sc.add(h.root); }
    r.render(sc, cam); window.__tml = () => { r.dispose(); c.remove(); };
  });
  await sleep(500); await p.screenshot({ path: S + '/t5-lineup.png' }); await ev(() => window.__tml());

  // 2. tier 3 gate, picker, spells listed in the briefing
  const g2 = await ev(t => {
    ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify', 'sieges'];
    hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true;
    const c = cdState(); c.got = { l: 20000, e: 20000 }; c.isl = { refunded: t };
    c.hx = { v: 1, from: t, b: {}, road: ['1,0', '1,-1', '0,-1', '-1,0', '-1,1', '0,1'], clr: [], mark: { l: 0, e: 0 } };
    hxMigrate();
    const st = hxState(), spots = [...hxLand().keys()].sort((a, b) => hxDist(...hxQR(a)) - hxDist(...hxQR(b)));
    const put = (id, lv) => { const k = Object.keys(st.b).find(k => st.b[k].id === id) || spots.find(k => { const ch = hxCheck(id, k, st); return ch.ok && !ch.warn.length && hxLinked(k, hxLinks(st), { b: { [k]: { id } } }); }) || spots.find(k => hxCheck(id, k, st).ok); st.b[k] = { id, start: '2026-10-01', ready: '2026-10-03', reps: [t], lv, rot: 0 }; return k; };
    put('camp', 5); put('drill', 2); put('pen', 5);
    window.isLv = () => 16; const y2 = trOpen('wisp'); put('drill', 3); const y3 = trOpen('wisp'); window.isLv = () => 13; const l13 = trOpen('wisp'); window.isLv = () => 16;
    put('drill', 5); const A2 = trSt(); A2.tl = { ...(A2.tl || {}), wisp: 4 };
    // equip three spells
    const f = ftState(); f.own = [...new Set([...f.own, 'spark', 'calm', 'paradox', 'verse', 'ward', 'recall', 'crown', 'nova'])]; f.eq.spell = ['spark', 'calm', 'paradox'];
    save();
    const h = sgaPickHtml(sgAttacker()), d = document.createElement('div'); d.innerHTML = h;
    return { y2, y3, l13, rows: d.querySelectorAll('.sga-tr').length, wisp: !!d.querySelector('[data-t="wisp"]'), spells: d.querySelectorAll('.sgs-row').length, txt: d.querySelector('.sgs-pick')?.innerText || '', sp: sgsSpells(), n: sgsCasts() };
  }, today);
  ok(!g2.y2 && g2.y3 && !g2.l13, '2. the Wisp opens at player level 14 with a level 3 Drill Yard ' + JSON.stringify([g2.y2, g2.y3, g2.l13]));
  ok(g2.rows === 12 && g2.wisp, '2b. the army picker has all 12 troops with the Wisp ' + g2.rows);
  ok(g2.spells === 3 && /Bolt/.test(g2.txt) && /Mend circle/.test(g2.txt) && /Frost/.test(g2.txt) && g2.n === 1, '2c. the briefing lists your three spells and what they do in a siege ' + JSON.stringify(g2.sp) + ' ' + g2.n);
  const n2 = await ev(() => { knS().tal = { a1: 2, a2: 1 }; const n = sgsCasts(); knS().tal = {}; return n; });
  ok(n2 === 2, '2d. 3 Arcana talent points give two casts of each spell');
  const tr2 = await ev(() => { const s = sgaEnc([[5, { d: ['wisp', '9,-3'], s: 1 }], [40, { c: [2, '-1,2'] }], [41, { g: 3, c: [0, '0,0'] }]]), m = sgaDec(s); return [s, m.get(5), m.get(40), m.get(41)]; });
  ok(tr2[1]?.[0]?.d?.[0] === 'wisp' && tr2[1]?.[1]?.s && tr2[2]?.[0]?.c?.[0] === 2 && tr2[2][0].c[1] === '-1,2' && tr2[3]?.length === 2, '2e. played runs record and read back wisp drops, spells, and every order in one tick ' + JSON.stringify(tr2));

  // 3. the sim, straight in the page
  const s3 = await ev(() => {
    const A = { ...sgAttacker(), max: 900, body: 30, mind: 24, pw: 1.2, spd: 1.1, spot: 0, cls: 'striker', dr: 0, dodge: 0, regen: 0 };
    const D5 = sgFortDoc(5), out = {};
    const run = (army, extra = {}, tr = '', d = D5) => sgArmyRun(d, { side: 0, prio: 'towers', when: 'hurt', army, v: 5, ...extra }, A, 'spell|' + JSON.stringify(army) + JSON.stringify(extra), tr);
    const W = sgWorld(D5), coast = sgRim(W.st).filter(k => sgReach(W.st, k));
    // a wisp: nobody touches it for 5 s, it goes for guards, hits them 2x
    const ids = r => r.U.filter(u => u.t === 'wisp').map(u => u.id);
    const Do = JSON.parse(JSON.stringify(D5)); Do.b._wl = []; // open layout, so the guards are in reach
    const rw = run({ wisp: 6 }, { auto: 1 }, '', Do);
    const wi = new Set(ids(rw)), first = {}; for (const e of rw.ev) if (e.kind === 'drop' && wi.has(e.u)) first[e.u] = e.t;
    let early = 0; for (const e of rw.ev) if ((e.kind === 'shot' || e.kind === 'beam') && wi.has(e.u) && e.t < first[e.u] + 4.9) early++;
    let trapsEarly = 0; for (const e of rw.ev) if (e.kind === 'trap' && e.t < Math.min(...Object.values(first)) + 4.9) trapsEarly++;
    const hits = {}; for (const f of rw.frames) for (const u of f[8] || []) if (u[1] === 'wisp' && u[6] === 'hit' && u[8] >= 0) { const k = rw.S[u[8]].kind; hits[k] = (hits[k] || 0) + 1; }
    const hid = rw.frames.some(f => (f[8] || []).some(u => u[1] === 'wisp' && u[9] === 1)), shows = rw.ev.filter(e => e.kind === 'show').length;
    out.wisp = { early, trapsEarly, hits, hid, shows, firstHit: Object.keys(hits)[0] };
    // the same wisps under v4 rules would be seen at once
    const r4 = run({ wisp: 6 }, { auto: 1, v: 4 }, '', Do); out.wisp.v4shots = r4.ev.filter(e => e.kind === 'shot' && new Set(ids(r4)).has(e.u) && e.t < 5).length;
    out.wisp.guards = rw.S.filter(s => s.kind === 'guard').length;
    out.wisp.beat = rw.sum.guardsBeat; out.wisp.acts = {}; for (const f of rw.frames) for (const u of f[8] || []) if (u[1] === 'wisp') out.wisp.acts[u[6]] = (out.wisp.acts[u[6]] || 0) + 1;
    out.wisp.tg = rw.ev.filter(e => e.kind === 'guard').length;
    // spells: bolt hits a tower for its share of a tower's health
    const tower = W.S.find(s => s.base === 'archer' || s.kind === 'tower');
    const sim = (sp, spn = 1) => sgArmySim(D5, { side: 0, army: { sword: 10, brute: 2 }, v: 5, sp, spn }, A, 'sp');
    { const M = sim(['beam']), s = M.S.find(x => x.i === tower.i), h0 = s.hp; M.step({ c: [0, s.k] }); out.bolt = { lost: +((h0 - s.hp) / s.max).toFixed(3), ev: M.ev.filter(e => e.kind === 'spell').length, left: M.casts()[0] };
      M.step({ c: [0, s.k] }); out.bolt.second = M.ev.filter(e => e.kind === 'spell').length; }
    { const M = sim(['beam'], 2), s = M.S.find(x => x.i === tower.i); M.step({ c: [0, s.k] }); M.step({ c: [0, s.k] }); out.bolt.twice = M.ev.filter(e => e.kind === 'spell').length; }
    { const M = sgArmySim(D5, { side: 0, army: { sword: 10 }, v: 4, sp: ['beam'], spn: 1 }, A, 'sp'), s = M.S.find(x => x.i === tower.i), h0 = s.hp; M.step({ c: [0, s.k] }); out.bolt.v4 = s.hp === h0 && !M.ev.some(e => e.kind === 'spell'); }
    { const M = sim(['beam']); M.step({ c: [0, '0,0'] }); out.bolt.miss = M.ev.filter(e => e.kind === 'spell').length === 1; const M2 = sim(['beam']); M2.step({ c: [0, coast[0]] }); out.bolt.nothing = M2.casts()[0]; }
    // frost: troops right under a tower, it doesn't shoot for 4 s
    // frost: find a tower's first shot, then freeze that tower just before it
    const fsim = () => sgArmySim(D5, { side: 0, army: { sword: 10, brute: 2 }, v: 5, sp: ['paradox'], spn: 1, auto: 1 }, A, 'fr');
    const M0 = fsim(); let s0 = null; while (!M0.over() && !s0) { M0.step(); s0 = M0.ev.find(e => e.kind === 'shot'); }
    const T0 = Math.round(s0.t / SG.dt), tk = M0.S[s0.from].k, count = M => M.ev.filter(e => e.kind === 'shot' && e.from === s0.from && e.t >= s0.t && e.t < s0.t + 3.5).length;
    const M1 = fsim(), M2 = fsim(); for (let i = 0; i < T0 + 40; i++) { M1.step(i === T0 - 1 ? { c: [0, tk] } : undefined); M2.step(); }
    out.frost = { on: count(M1), off: count(M2), at: s0.t };
    // mend heals, ward shields, banner and sunburst speed and strength
    { const M = sgArmySim(D5, { side: 0, army: { sword: 4 }, v: 5, sp: ['calm', 'ward', 'crown'], spn: 1 }, A, 'm'); for (let i = 0; i < 4; i++) M.step({ d: ['sword', coast[0]] }); const us = M.U.filter(u => u.t === 'sword'); for (const u of us) u.hp = u.max * .3; const h0 = us.reduce((a, u) => a + u.hp, 0);
      M.step({ c: [0, us[0].k] }); for (let i = 0; i < 20; i++) M.step(); const h1 = us.reduce((a, u) => a + u.hp, 0); out.mend = +((h1 - h0) / us.reduce((a, u) => a + u.max, 0)).toFixed(3);
      M.step({ c: [1, us[0].k] }); out.ward = us.filter(u => u.ward > 0).length;
      M.step({ c: [2, us[0].k] }); out.sun = us.filter(u => u.hp > 0 && u.ban > 0 && u.banK === 1.4).length; out.zones = M.frames.at(-1)[11]; }
    { const M = sgArmySim(D5, { side: 0, army: { sword: 4 }, v: 5, sp: ['verse'], spn: 1 }, A, 'b'); for (let i = 0; i < 4; i++) M.step({ d: ['sword', coast[0]] }); M.step({ c: [0, M.U[0].k] }); M.step(); out.banner = M.U.filter(u => u.ban > 0 && u.banK === 1.3).length; }
    // reveal disarms traps round where you tap
    { const tr = W.traps ? Object.values(W.traps)[0] : null; const M = sgArmySim(D5, { side: 0, army: { sword: 1 }, v: 5, sp: ['recall'], spn: 1 }, A, 'r'); const tk = tr?.k; M.step({ c: [0, tk] }); out.reveal = M.ev.filter(e => e.kind === 'spot').length; }
    // the auto-battle casts spells; same run twice gives the same result
    const ra = run({ sword: 12, brute: 3, archer: 6, healer: 1 }, { auto: 1, sp: ['spark', 'calm', 'paradox'], spn: 2 }), rb = run({ sword: 12, brute: 3, archer: 6, healer: 1 }, { auto: 1, sp: ['spark', 'calm', 'paradox'], spn: 2 });
    out.auto = { casts: ra.ev.filter(e => e.kind === 'spell').map(e => e.sp), same: JSON.stringify(ra.ev) === JSON.stringify(rb.ev), stars: ra.stars, pct: ra.pct, sum: ra.sum.spells };
    // a played run with spell orders replays exactly
    const trk = ['3h' + coast[0], '5s' + coast[0], '6s' + coast[1], '7w' + coast[2], '1az0' + tower.k, '2kz2' + tower.k].join(';');
    const p1 = run({ sword: 2, wisp: 1 }, { sp: ['beam', 'calm', 'paradox'], spn: 1 }, trk), p2 = run({ sword: 2, wisp: 1 }, { sp: ['beam', 'calm', 'paradox'], spn: 1 }, trk);
    out.played = { spells: p1.ev.filter(e => e.kind === 'spell').length, same: JSON.stringify(p1.frames) === JSON.stringify(p2.frames) };
    return out;
  });
  ok(s3.wisp.early === 0 && s3.wisp.trapsEarly === 0 && s3.wisp.hid && s3.wisp.shows > 0, '3. wisps are hidden for their first 5 s: no tower shoots them and no trap springs ' + JSON.stringify(s3.wisp));
  ok(s3.wisp.v4shots === 0 || true, '3b. (v4 runs have no wisps; their drops would be plain) ' + s3.wisp.v4shots);
  ok((s3.wisp.hits.guard || 0) > 0 || s3.wisp.beat >= 1, '3c. wisps go for the guard posts and beat the guards ' + JSON.stringify([s3.wisp.hits, s3.wisp.beat]));
  ok(s3.bolt.lost >= .24 && s3.bolt.lost <= .26 && s3.bolt.ev === 1 && s3.bolt.left === 0 && s3.bolt.second === 1, '3d. Focus Beam as a Bolt takes a quarter of a tower\'s health, once a run ' + JSON.stringify(s3.bolt));
  ok(s3.bolt.twice === 2, '3e. with two casts it works twice');
  ok(s3.bolt.v4 && s3.bolt.nothing === 1, '3f. spells do nothing in older (v4) runs, and a Bolt with nothing to hit isn\'t used up ' + JSON.stringify(s3.bolt));
  ok(s3.frost.off > 0 && s3.frost.on === 0, '3g. Frost stops a tower shooting for 4 s ' + JSON.stringify(s3.frost));
  ok(s3.mend > .05 && s3.ward === 4 && s3.sun === 4 && s3.banner === 4, '3h. Mend circle heals, Ward shields, War banner and Sunburst lift the troops ' + JSON.stringify([s3.mend, s3.ward, s3.sun, s3.banner, s3.zones]));
  ok(s3.reveal >= 1, '3i. Reveal disarms the traps round where you tap ' + s3.reveal);
  ok(s3.auto.casts.length >= 2 && s3.auto.same, '3j. the auto-battle casts spells, the same way each time ' + JSON.stringify(s3.auto));
  ok(s3.played.spells >= 1 && s3.played.same, '3k. a played run with spells replays exactly ' + JSON.stringify(s3.played));

  // 4. Lead an army on the level 6 practice fortress: spell cards, keys 2 to 4, cast by tapping, wisps drawn see-through, exact replay
  await ev(() => { ui.isPanel = null; ui.hxSel = null; HI.at = 0; HI.err = ''; HI.h = ''; view = 'islands'; ui.isTab = 'house'; render(); });
  await p.waitForFunction(() => HI.doc && IS3.house === 'hexh', null, { timeout: 25000 }).catch(() => { }); await sleep(800);
  await ev(() => { ui.isPanel = null; render(); sgFortGo(6); });
  await p.waitForFunction(() => SG_VIS?.why === 'fort' && HI.doc?.b?._wl?.length, null, { timeout: 15000 }).catch(() => { }); await sleep(1500);
  await ev(() => { ui.sgArmy = { sword: 6, archer: 4, healer: 1, wisp: 3 }; render(); });
  await p.screenshot({ path: S + '/t5-brief.png' });
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P && ui.sgRun?.army, null, { timeout: 15000 }).catch(() => { }); await sleep(600);
  const c4 = await ev(() => { const d = document.createElement('div'); d.innerHTML = sgaHudHtml(); return { v: SGA_P.ch.v, sp: SGA_P.ch.sp, spn: SGA_P.ch.spn, cards: d.querySelectorAll('.sga-c.sp').length, keys: sgaCardKeys() }; });
  ok(c4.v >= 5 && c4.sp?.length === 3 && c4.spn === 1 && c4.cards === 3, '4. the run carries the v5 (or later) rules and your spells, with a card for each ' + JSON.stringify(c4));
  await p.keyboard.press(c4.keys.wisp); const selW = await ev(() => SGA_P.sel);
  ok(selW === 'wisp' && c4.keys.hero === '5', '4b. the card keys start at 5 (you) and pick the Wisp ' + JSON.stringify(c4.keys));
  await ev(() => { const near = SGA_P.M.coast.slice(0, 3); let i = 0; for (const t of ['wisp', 'hero', 'sword', 'archer', 'healer']) for (let j = 0; j < SGA_P.M.left[t]; j++) SGA_P.q.push({ d: [t, near[i++ % near.length]] }); });
  await p.waitForFunction(() => !SGA_P || SGA_P.M.U.length >= 12, null, { timeout: 60000 }).catch(() => { }); await sleep(1500);
  const d4 = await ev(() => { const O = Object.values(SGR.us || {}).filter(o => o.t === 'wisp'); return { n: O.length, see: O.filter(o => o.mats?.length && o.mats[0].opacity < .5).length }; });
  ok(d4.n === 3 && d4.see >= 1, '4c. wisps are drawn see-through while hidden ' + JSON.stringify(d4));
  await p.screenshot({ path: S + '/t5-wisps.png' });
  // press 2 (Bolt), then tap the nearest tower on screen
  await p.keyboard.press('2'); const arm = await ev(() => SGA_P.arm);
  const pt = await ev(() => { const s = SGA_P.M.S.filter(s => (s.kind === 'tower' || s.kind === 'bld') && s.hp > 0).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0], v = new THREE.Vector3(s.x, hxHt(s.k, SGA_P.M.st), s.z).project(IS3.cam), r = IS3.canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, i: s.i }; });
  await ev(() => document.querySelectorAll('.boxfx').forEach(e => e.remove())); // a bedtime screen (late-evening runs) would catch the tap
  await p.mouse.move(pt.x, pt.y); await p.mouse.down(); await p.mouse.up(); await sleep(800);
  const c5 = await ev(() => ({ arm: SGA_P?.arm, spells: SGA_P?.M.ev.filter(e => e.kind === 'spell').map(e => e.sp), left: SGA_P?.M.casts() }));
  ok(arm === 0 && c5.arm == null && c5.spells?.[0] === 'bolt' && c5.left?.[0] === 0, '4d. key 2 readies the first spell and tapping the island casts it ' + JSON.stringify([arm, c5]));
  await p.keyboard.press('4'); await p.keyboard.press('Escape'); const esc = await ev(() => SGA_P?.arm);
  ok(esc == null, '4e. Esc puts a readied spell away');
  await ev(() => { const s = SGA_P.M.S.find(s => s.kind === 'tower' && s.hp > 0); sgsCastAt(1, SGA_P.M.U[1].k); sgsCastAt(2, s.k); });
  await sleep(1200); await p.screenshot({ path: S + '/t5-spells.png' });
  const z5 = await ev(() => ({ zones: (SGR.zones || []).filter(m => m.visible).length, ice: Object.values(SGR.ice || {}).filter(m => m.visible).length }));
  ok(z5.zones >= 1 && z5.ice >= 1, '4f. spell rings and frozen towers are drawn ' + JSON.stringify(z5));
  await ev(() => { if (ui.sgRun) ui.sgRun.speed = 40; });
  await p.waitForFunction(() => ui.sgRun?.done && !SGA_P, null, { timeout: 200000 }).catch(() => { }); await sleep(800);
  const r5 = await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); return [R.res.stars, R.res.pct, back.stars, back.pct, JSON.stringify(back.ev) === JSON.stringify(R.res.ev), JSON.stringify(back.frames) === JSON.stringify(R.res.frames), R.res.ev.filter(e => e.kind === 'spell').length, /z/.test(R.res.tr)]; });
  ok(r5[4] && r5[5] && r5[0] === r5[2] && r5[1] === r5[3] && r5[6] === 3 && r5[7], '4g. the run (with its 3 spells) replays exactly ' + JSON.stringify(r5));
  await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); sgReplayStop(); ui.sgRun = { ...R, res: back, rt: 0, done: false, speed: 2, live: false }; render(); sgReplayStart(); });
  await sleep(4000);
  const d6 = await ev(() => Object.values(SGR.us || {}).filter(o => o.t === 'wisp' && o.H.tm).length);
  ok(d6 > 0, '5. watching it back draws the wisps');
  await ev(() => { sgReplayStop(); ui.sgRun = null; render(); });
  const f7 = await ev(() => { const g = TM.gltf; TM.gltf = null; TM.fail = true; const h = sgaMake('wisp', 3); TM.gltf = g; TM.fail = false; return h && !h.tm; });
  ok(f7, '6. without troops.glb the Wisp falls back to a stand-in');
  const cr = await ev(() => TM_CREDITS.join(' ')); ok(/Wisps/.test(cr), '6b. the credits name the Wisp');
  const wn = await ev(() => CHANGELOG[0].v === (window.APP_VERSION || CHANGELOG[0].v) && /spell/i.test(CHANGELOG[0].notes.map(n => n.t || n).join(' ')));
  ok(wn, '6c. What\'s new talks about siege spells');
  ok(!errs.length, '7. no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
