// 2.141: troop stage T7. Your Body move as a second hero ability (key Q), the Siege Workshop's battering ram and catapult,
// friendly spars against a copy of a friend's island, a thank-you for lending a hand, and term medals. Older runs replay as before.
// (from troops2140) 2.140: troop stage T6, houses together. Lend a hand (housemates' characters join your attacks as allies), the Keep of
// Allies, and the balance pass: v6 runs get retuned troops and level 4/5 defences, spells that grow with your Mind, and
// banks on the practice fortress. Older runs replay with the old numbers. Every house document is mocked (no sign-in).
// Usage: build into DIR/LifePlanner (go build -tags noseed) with a clean DIR/data, then: node test/e2e/troops2140.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47947' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  p.on('console', m => { if (m.type() === 'error' && /troop|ally|allies|engine|spar|medal/i.test(m.text())) errs.push(m.text()); });
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const H = {}, U = {}, day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  for (const h of ['pascoe', 'molland', 'flinders', 'derrimut', 'strathmore', 'hudson']) { H[h] = {}; U[h] = 1; }
  const lend = (n, cls, max, body, mind) => ({ n, at: day(0), p: 120, A: { n, cls, pw: 2, max, body, mind, spd: 1.2, dr: cls === 'guardian' ? .2 : 0, dodge: 0, regen: 0, noRoot: false }, lk: { hair: 'h_long' } });
  const bld = lv => ({ s: day(-60), r: day(-30), lv, reps: [day(-1)] });
  H.flinders = { b: { allies: bld(3), archer: bld(1), siegews: bld(2), _sg: { lh: { u2: lend('sam', 'guardian', 520, 60, 40), u3: lend('max', 'sage', 420, 40, 70), u4: lend('kai', 'striker', 480, 70, 30) } } } };
  await p.route('**/api/account/house**', async r => {
    if (r.request().method() === 'GET') { const h = new URL(r.request().url()).searchParams.get('h'); return r.fulfill({ json: { doc: H[h], ut: 'u' + U[h], uid: 'u1', user: 'eli' } }); }
    const j = r.request().postDataJSON(); if (j.ut !== 'u' + U[j.h]) return r.fulfill({ status: 409, json: { error: 'changed' } });
    H[j.h] = j.doc; U[j.h]++; return r.fulfill({ json: { ut: 'u' + U[j.h] } });
  });
  await p.route('**/api/sieges', r => r.fulfill({ json: { paused: false, note: '', cancel: [] } }));
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  await p.goto('http://127.0.0.1:47947/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const clk = async s => { await p.waitForSelector(s, { state: 'attached', timeout: 8000 }); await ev(x => document.querySelector(x).click(), s); };
  const today = await ev(() => today());
  await ev(t => {
    document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close();
    D.fired = D.fired || {}; for (const d of [addDays(t, -1), t]) { D.fired['bed:s:' + d] = 1; D.fired['bed:w:' + d] = 1; } // no bedtime screen in late-evening runs
    ui.clsSeen = true; D.settings.setupDone = true; D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game', 'fortify', 'sieges'];
    hsState().id = 'flinders'; acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true;
    const c = cdState(); c.got = { l: 20000, e: 20000 }; c.isl = { refunded: t };
    c.hx = { v: 1, from: t, b: {}, road: ['1,0', '1,-1', '0,-1', '-1,0', '-1,1', '0,1'], clr: [], mark: { l: 0, e: 0 } };
    hxMigrate();
    const st = hxState(), spots = [...hxLand().keys()].sort((a, b) => hxDist(...hxQR(a)) - hxDist(...hxQR(b)));
    const put = (id, lv) => { const k = Object.keys(st.b).find(k => st.b[k].id === id) || spots.find(k => { const ch = hxCheck(id, k, st); return ch.ok && !ch.warn.length && hxLinked(k, hxLinks(st), { b: { [k]: { id } } }); }) || spots.find(k => hxCheck(id, k, st).ok); st.b[k] = { id, start: '2026-10-01', ready: '2026-10-03', reps: [t], lv, rot: 0 }; return k; };
    put('camp', 5); put('drill', 2);
    window.isLv = () => 16;
    const f = ftState(); f.own = [...new Set([...f.own, 'spark', 'calm', 'paradox', 'beam'])]; f.eq.spell = ['spark', 'calm', 'paradox']; f.own = [...new Set([...f.own, 'cleave', 'jab'])]; f.eq.move = ['cleave', 'jab'];
    save();
  }, today);


  // 1. the sim
  const s1 = await ev(() => {
    const A = { ...sgAttacker(), max: 400, body: 80, mind: 65, pw: 3, spd: 1.15, spot: 0, cls: 'striker', dr: 0, dodge: 0, regen: 0 }, out = {};
    const D5 = sgFortDoc(5), W5 = sgWorld(D5), coast = sgRim(W5.st).filter(k => sgReach(W5.st, k));
    // hero next to a structure: drop on the coast and walk till hitting
    const toHit = (M) => { M.step({ d: ['hero', coast[0]] }); for (let i = 0; i < 900 && !(M.hero().act === 'hit'); i++) M.step(); return M; };
    const move = (bm, v) => { const M = toHit(sgArmySim(D5, { side: 0, prio: 'any', army: {}, v, bm }, A, 'bm')), h = M.hero(), tg = M.S[h.tgt ?? h.hit], tot = () => M.S.reduce((a, s) => a + Math.max(0, s.hp), 0) + M.S.filter(s => s.guard).reduce((a, s) => a + Math.max(0, s.guard.hp), 0); const t0 = tot(), hp0 = h.hp; M.step({ b: 1 }); M.step(); return { used: !!h.moved, dmg: Math.round(t0 - tot()), ban: +(h.ban || 0).toFixed(1), sh: Math.round(h.shield || 0), ev: M.ev.filter(e => e.kind === 'move').map(e => e.mk) }; };
    out.smash7 = move('jab', 7); out.smash6 = move('jab', 6); out.whirl = move('cleave', 7); out.rush = move('dash', 7); out.brace = move('brace', 7);
    out.bodyK = [sgbBodyK({ body: 20 }), sgbBodyK({ body: 300 })];
    out.enc = sgaEnc([[5, { b: 1 }], [6, { d: ['ram', coast[0]] }], [7, { d: ['cata', coast[1]] }]]); const dec = sgaDec(out.enc); out.dec = [dec.get(5)?.[0]?.b, dec.get(6)?.[0]?.d?.[0], dec.get(7)?.[0]?.d?.[0]];
    // engines
    const ech = t => ({ side: 0, prio: 'towers', army: { sword: 2 }, v: 7, en: { t }, tl: { [t]: 2 } });
    const Mr = sgArmySim(D5, ech('ram'), A, 'en'); out.ramLeft = Mr.left.ram; Mr.step({ d: ['ram', coast[0]] }); const ru = Mr.U[0]; out.ramHp = Math.round(ru.max);
    let rt = []; for (let i = 0; i < 1500 && !Mr.over(); i++) { Mr.step(); if (ru.tgt != null && !rt.includes(Mr.S[ru.tgt].kind)) rt.push(Mr.S[ru.tgt].kind); if (ru.hp <= 0) break; }
    out.ramT = rt; out.ramWalls = Mr.sum.walls; out.ramFight = ru.fight ?? null;
    const Mc = sgArmySim(D5, ech('cata'), A, 'en'); Mc.step({ d: ['cata', coast[0]] }); const cu = Mc.U[0]; let ct = null, cd = null;
    for (let i = 0; i < 1500 && !Mc.over() && cu.hp > 0; i++) { Mc.step(); if (cu.act === 'hit' && ct == null) { const s = Mc.S[cu.tgt]; ct = s.kind; cd = Math.min(...s.hexes.map(h => { const [a, b] = hxQR(h), [c, d] = hxQR(cu.k); return hxDist(a - c, b - d); })); } }
    out.cata = [ct, cd];
    out.v6en = sgArmySim(D5, { ...ech('ram'), v: 6 }, A, 'en').left.ram ?? null;
    const ra = sgArmyRun(D5, { ...ech('ram'), army: { sword: 6, brute: 2 }, bm: 'jab', auto: 1 }, A, 'au', ''), drops = ra.ev.filter(e => e.kind === 'drop').map(e => e.ut);
    out.auto = { ram: drops.includes('ram'), move: ra.ev.some(e => e.kind === 'move') };
    const trk = ['2q' + coast[0], '3h' + coast[0], '4s' + coast[1], '40v'].join(';'), p1 = sgArmyRun(D5, ech('ram'), A, 'pl', trk), p2 = sgArmyRun(D5, ech('ram'), A, 'pl', trk);
    out.replay = JSON.stringify(p1.frames) === JSON.stringify(p2.frames) && JSON.stringify(p1.ev) === JSON.stringify(p2.ev);
    return out;
  });
  ok(s1.smash7.used && s1.smash7.dmg > s1.smash6.dmg * 3 && !s1.smash6.used, '1. a Power hit (Jab) lands a big blow in v7 runs, nothing in v6 ' + JSON.stringify([s1.smash7, s1.smash6]));
  ok(s1.whirl.used && s1.whirl.dmg > 0 && s1.whirl.ev[0] === 'whirl', '1b. Whirlwind (Cleave) hits what\'s next to you ' + JSON.stringify(s1.whirl));
  ok(s1.rush.used && s1.rush.ban > 4 && s1.brace.sh > 100, '1c. Charge (Sprint Strike) and Brace work ' + JSON.stringify([s1.rush, s1.brace]));
  ok(s1.bodyK[0] === .85 && s1.bodyK[1] === 1.5, '1d. Body moves grow with your Body ' + JSON.stringify(s1.bodyK));
  ok(/^5v;6q.*;7j/.test(s1.enc) && s1.dec.join() === '1,ram,cata', '1e. the track records the Body move (v), a ram (q) and a catapult (j) ' + JSON.stringify([s1.enc, s1.dec]));
  ok(s1.ramLeft === 1 && s1.ramHp === Math.round(400 * 1.1 * 1.12) && s1.ramT.includes('hall') && s1.ramWalls > 0 && s1.ramFight === null, '1f. the battering ram (Workshop level 2) rolls for the great hall through the walls, guards don\'t stop it ' + JSON.stringify([s1.ramLeft, s1.ramHp, s1.ramT, s1.ramWalls]));
  ok(s1.cata[0] === 'tower' && s1.cata[1] >= 3, '1g. the catapult shells towers from range ' + JSON.stringify(s1.cata));
  ok(s1.v6en === null, '1h. engines are ignored in v6 runs');
  ok(s1.auto.ram && s1.auto.move, '1i. the auto-battle brings the ram and uses your Body move ' + JSON.stringify(s1.auto));
  ok(s1.replay, '1j. a played run with a ram and a Body move replays exactly');

  // 2. the Siege Workshop
  await ev(async () => { acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; hsState().id = 'flinders'; ui.isPanel = null; HI.at = 0; HI.err = ''; view = 'islands'; ui.isTab = 'house'; await hiLoad(true); render(); });
  await p.waitForFunction(() => HI.doc?.b?.siegews && IS3.house === 'hexh', null, { timeout: 30000 }).catch(() => { }); await sleep(800);
  const k2 = await ev(() => {
    const it = hiItem('siegews'), n = []; for (let lv = 1; lv <= 5; lv++) { const g = new THREE.Group(); g.add(HH_LOOK.siegews.make('blue')); HH_LOOK.siegews.lvx(g, lv, 'blue'); let c = 0; g.traverse(m => { if (m.isMesh) c++; }); n.push(c); }
    const m = ['ram', 'cata'].map(t => { const h = sgaMake(t, 3); h.play('Walking_A'); h.update(.1); h.play('hit'); h.update(.3); let c = 0; h.root.traverse(x => { if (x.isMesh) c++; }); return c; });
    return { it: !!it && it.u === 7 && it.tab === 'war', n, lv: sgeLv(), open: sgeOpen(sgeLv()), m };
  });
  ok(k2.it && k2.n[4] > k2.n[0] && k2.lv === 2 && k2.open.join() === 'ram,cata' && k2.m.every(c => c > 8), '2. the Siege Workshop (house level 7, War tab) has a look at each level, models for both engines, and level 2 opens the catapult ' + JSON.stringify(k2));
  let w2 = ''; for (let i = 0; i < 20 && !/reward/.test(w2); i++) { w2 = await ev(() => { ui.isPanel = 'sgwar'; render(); return [...document.querySelectorAll('#isfull .sgcard')].map(c => c.innerText).join('\n'); }); if (!/reward/.test(w2)) await sleep(1000); }
  ok(/30% of its reward/.test(w2), '2b. the War room says lending a hand pays a share');

  // 3. Lead an army on the practice fortress with the Body move and a catapult
  await ev(() => { ui.isPanel = null; render(); sgFortGo(5); });
  await p.waitForFunction(() => SG_VIS?.why === 'fort' && HI.doc?.b?._wl?.length, null, { timeout: 15000 }).catch(() => { }); await sleep(1500);
  await ev(() => { ui.sgArmy = { sword: 8, archer: 6, brute: 2 }; ui.sgAl = []; ui.sgEng = ''; render(); });
  const b3 = await ev(() => document.querySelector('#isfull')?.innerText || '');
  ok(/Body move/i.test(b3) && /Whirlwind/.test(b3) && /Siege engine/i.test(b3) && /Catapult/.test(b3), '3. the briefing shows your Body move and the engines ' + '');
  await clk('#isfull [data-sge="pick"][data-t="cata"]'); await sleep(300);
  await p.screenshot({ path: S + '/t7-brief.png' });
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P && ui.sgRun?.army, null, { timeout: 15000 }).catch(() => { }); await sleep(600);
  const c3 = await ev(() => { const d = document.createElement('div'); d.innerHTML = sgaHudHtml(); return { v: SGA_P.ch.v, bm: SGA_P.ch.bm, en: SGA_P.ch.en, tl: SGA_P.ch.tl?.cata, card: !!d.querySelector('[data-t="cata"]'), mv: !!d.querySelector('[data-sga="move"]'), keys: sgaCardKeys() }; });
  ok(c3.v === 7 && c3.bm === 'cleave' && c3.en?.t === 'cata' && c3.tl === 2 && c3.card && c3.mv && c3.keys.cata === '6', '3b. the run carries v7, your Body move and the catapult (its own card, key 6) ' + JSON.stringify(c3));
  await ev(() => { const near = SGA_P.M.coast.slice(0, 3); let i = 0; for (const t of ['hero', 'cata', 'brute', 'sword', 'archer']) for (let j = 0; j < SGA_P.M.left[t]; j++) SGA_P.q.push({ d: [t, near[i++ % near.length]] }); });
  await p.waitForFunction(() => !SGA_P || SGA_P.M.hero()?.act === 'hit', null, { timeout: 90000 }).catch(() => { });
  await p.keyboard.press('q'); await sleep(1200);
  const q3 = await ev(() => ({ moved: !!SGA_P?.M.hero()?.moved, ev: SGA_P?.M.ev.filter(e => e.kind === 'move').length, eng: Object.values(SGR.us || {}).filter(o => o.t === 'cata').map(o => ({ vis: o.H.root.visible, tm: !!o.H.tm })) }));
  ok(q3.moved && q3.ev === 1, '3c. Q uses your Body move once ' + JSON.stringify(q3));
  ok(q3.eng.length === 1 && q3.eng[0].vis && q3.eng[0].tm, '3d. the catapult is drawn ' + JSON.stringify(q3.eng));
  await p.screenshot({ path: S + '/t7-run.png' });
  await ev(() => { if (ui.sgRun) ui.sgRun.speed = 40; });
  await p.waitForFunction(() => ui.sgRun?.done && !SGA_P, null, { timeout: 200000 }).catch(() => { }); await sleep(800);
  const r3 = await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); return [R.res.stars, back.stars, R.res.pct, back.pct, JSON.stringify(back.frames) === JSON.stringify(R.res.frames), /\dv/.test(R.res.tr), /\dj/.test(R.res.tr)]; });
  ok(r3[0] === r3[1] && r3[2] === r3[3] && r3[4] && r3[5] && r3[6], '3e. the run replays exactly ' + JSON.stringify(r3));
  await ev(() => { sgReplayStop(); ui.sgRun = null; sgVisitEnd('sgwar'); }); await sleep(1000);

  // 4. a friendly spar against a friend's island
  const st4 = await ev(t => {
    const st = hxState(), spots = [...hxLand().keys()].sort((a, b) => hxDist(...hxQR(a)) - hxDist(...hxQR(b)));
    const free = spots.filter(k => !st.b[k] && hxCheck('watch', k, st).ok);
    const row0 = JSON.parse(hxIsleSnap()); row0.b[free[0]] = ['watch', 3, 'ok', 0]; row0.b[free[1]] = ['mage', 2, 'ok', 0]; row0.b[free[2]] = ['cottage', 1, 'ok', 0];
    for (const k of spots.filter(k => hxDist(...hxQR(k)) === 5).slice(0, 8)) row0.b[k] = ['wall', 1, 'ok', 0];
    const row = { uid: 'u9', n: 'jo', d: JSON.stringify(row0), ut: t + 'T00:00:00Z' };
    HX_ISLE.list = [row]; HX_ISLE.lat = Date.now();
    const vs = hxVisitState(row), d = spDoc(vs);
    Object.assign(ui, { isTab: 'personal', isPanel: null, hxVisit: { uid: 'u9', n: 'jo', st: vs } }); HX3.sig = ''; render();
    return { keys: Object.keys(d.b).filter(k => k[0] !== '_').map(k => k.split('.')[0]).sort(), wl: d.b._wl.length };
  }, today);
  ok(st4.keys.includes('archer') && st4.keys.includes('magetw') && st4.keys.includes('lbank') && st4.wl === 8, '4. a friend\'s island becomes a fortress: Watchtower → archer tower, Mage tower → mage tower, walls stay walls ' + JSON.stringify(st4));
  await sleep(1500);
  ok(!(await ev(() => !!document.querySelector('#isfull [data-spar="go"]'))), '4a. spars are switched off: no ⚔️ button');
  await ev(() => { SP_CFG.on = true; HX3.sig = ''; render(); }); await sleep(800);
  await clk('#isfull [data-spar="go"]');
  await p.waitForFunction(() => SG_VIS?.why === 'spar' && IS3.house === 'hexh', null, { timeout: 15000 }).catch(() => { }); await sleep(1500);
  const s4 = await ev(() => ({ txt: document.querySelector('#isfull')?.innerText || '', why: SG_VIS?.why }));
  ok(s4.why === 'spar' && /Friendly spar/.test(s4.txt) && /jo/.test(s4.txt) && /no loot/.test(s4.txt), '4b. ⚔️ Friendly spar opens a briefing on their island');
  await p.screenshot({ path: S + '/t7-spar.png' });
  await ev(() => { ui.sgArmy = { sword: 10, archer: 6, brute: 2 }; ui.sgEng = 'ram'; render(); });
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P && ui.sgRun?.army, null, { timeout: 15000 }).catch(() => { }); await sleep(400);
  await ev(() => { const near = SGA_P.M.coast.slice(0, 3); let i = 0; for (const t of ['hero', 'ram', 'brute', 'sword', 'archer']) for (let j = 0; j < SGA_P.M.left[t]; j++) SGA_P.q.push({ d: [t, near[i++ % near.length]] }); if (ui.sgRun) ui.sgRun.speed = 40; });
  await p.waitForFunction(() => ui.sgRun?.done && !SGA_P, null, { timeout: 200000 }).catch(() => { }); await sleep(800);
  const r4 = await ev(() => ({ best: trSt().spar?.u9, got: cdState().got }));
  ok(r4.best && r4.best.at, '4c. the spar is played and your best against them is kept ' + JSON.stringify(r4.best));
  await clk('#isfull [data-sg="close"]'); await sleep(600); await clk('#isfull [data-sg="home"]'); await sleep(1200);
  const b4 = await ev(() => ({ vis: ui.hxVisit?.uid, tab: ui.isTab, sg: !!SG_VIS }));
  ok(b4.vis === 'u9' && b4.tab === 'personal' && !b4.sg, '4d. Back returns to their island ' + JSON.stringify(b4));
  await ev(() => { ui.hxVisit = null; render(); });

  // 5. a thank-you for lending a hand
  const now = Date.now();
  const p5 = await ev(nw => {
    const g = sgG(HI.doc); g.log = [{ id: 'old1', as: 'att', h: 'molland', at: nw, K: 1, rev: 0, runs: [{ u: 'u2', n: 'sam', s: 2, p: 60, sd: 'r1', tr: '', ch: { al: [{ u: 'u1', n: 'eli' }] } }, { u: 'u2', n: 'sam', s: 3, p: 100, sd: 'r2', tr: '', ch: { al: [{ u: 'u3' }] } }] }];
    const c = cdState(), l0 = c.got.l; alPayCheck(); const l1 = c.got.l; alPayCheck(); return [l1 - l0, c.got.l - l1];
  }, now);
  ok(p5[0] === Math.round(70 * .3) && p5[1] === 0, '5. you get 30% of the reward of an attack you went on, once ' + JSON.stringify(p5));

  // 6. term medals and House of the term
  const m6 = await ev(() => {
    const T = t2Past(1)[0]; if (!T) return { none: 1 };
    t2().wk[addDays(mondayOf(T.from), 21)] = { flinders: 90, molland: 60, pascoe: 20 };
    const c = t2Champ(), card = t2SeasonCard();
    return { c: c?.h, med: t2Medals(T).map(x => x.h + x.m), crown: /👑/.test(card), txt: /House of the term/.test(card) && /🥇×1/.test(card), war: t2Crown('flinders').includes('👑'), no: t2Crown('molland'), end: card.slice(-400) };
  });
  ok(m6.c === 'flinders' && m6.med.join() === 'flinders1,molland2,pascoe3' && m6.crown && m6.txt && m6.war && m6.no === '', '6. last term\'s top 3 get medals and the winner is House of the term ' + JSON.stringify(m6));

  const wn = await ev(() => CHANGELOG.find(x => x.v === '2.141.0') && /Siege Workshop/.test(CHANGELOG.find(x => x.v === '2.141.0').notes.map(n => n.t || n).join(' ')));
  ok(wn, '7. What\'s new talks about the new things');
  ok(!errs.length, '8. no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
