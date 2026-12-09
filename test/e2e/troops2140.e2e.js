// 2.140: troop stage T6, houses together. Lend a hand (housemates' characters join your attacks as allies), the Keep of
// Allies, and the balance pass: v6 runs get retuned troops and level 4/5 defences, spells that grow with your Mind, and
// banks on the practice fortress. Older runs replay with the old numbers. Every house document is mocked (no sign-in).
// Usage: build into DIR/LifePlanner (go build -tags noseed) with a clean DIR/data, then: node test/e2e/troops2140.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47946' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  p.on('console', m => { if (m.type() === 'error' && /troop|ally|allies/i.test(m.text())) errs.push(m.text()); });
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const H = {}, U = {}, day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  for (const h of ['pascoe', 'molland', 'flinders', 'derrimut', 'strathmore', 'hudson']) { H[h] = {}; U[h] = 1; }
  const lend = (n, cls, max, body, mind) => ({ n, at: day(0), p: 120, A: { n, cls, pw: 2, max, body, mind, spd: 1.2, dr: cls === 'guardian' ? .2 : 0, dodge: 0, regen: 0, noRoot: false }, lk: { hair: 'h_long' } });
  const bld = lv => ({ s: day(-60), r: day(-30), lv, reps: [day(-1)] });
  H.flinders = { b: { allies: bld(3), archer: bld(1), _sg: { lh: { u2: lend('sam', 'guardian', 520, 60, 40), u3: lend('max', 'sage', 420, 40, 70), u4: lend('kai', 'striker', 480, 70, 30) } } } };
  await p.route('**/api/account/house**', async r => {
    if (r.request().method() === 'GET') { const h = new URL(r.request().url()).searchParams.get('h'); return r.fulfill({ json: { doc: H[h], ut: 'u' + U[h], uid: 'u1', user: 'eli' } }); }
    const j = r.request().postDataJSON(); if (j.ut !== 'u' + U[j.h]) return r.fulfill({ status: 409, json: { error: 'changed' } });
    H[j.h] = j.doc; U[j.h]++; return r.fulfill({ json: { ut: 'u' + U[j.h] } });
  });
  await p.route('**/api/sieges', r => r.fulfill({ json: { paused: false, note: '', cancel: [] } }));
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  await p.goto('http://127.0.0.1:47946/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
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
    const f = ftState(); f.own = [...new Set([...f.own, 'spark', 'calm', 'paradox', 'beam'])]; f.eq.spell = ['spark', 'calm', 'paradox'];
    save();
  }, today);

  // 1. the sim, straight in the page
  const s1 = await ev(() => {
    const A = { ...sgAttacker(), max: 400, body: 80, mind: 65, pw: 3, spd: 1.15, spot: 0, cls: 'striker', dr: 0, dodge: 0, regen: 0 }, out = {};
    const D5 = sgFortDoc(5), D7 = sgFortDoc(7), W5 = sgWorld(D5), coast = sgRim(W5.st).filter(k => sgReach(W5.st, k));
    // v6 balance numbers only in v6 runs
    const drake = v => { const M = sgArmySim(D5, { side: 0, army: { drake: 1 }, v }, A, 'dk'); M.step({ d: ['drake', coast[0]] }); return M.U[0].max / A.max; };
    out.drake = [drake(5), drake(6)];
    const tw = v => { const M = sgArmySim(D7, { side: 0, army: { sword: 1 }, v }, A, 'tw'); const s = M.S.find(s => s.base === 'archer'); return [s.lv, Math.round(s.max), +s.m.toFixed(3)]; };
    out.tower = [tw(5), tw(6)];
    out.banks = Object.keys(D5.b).filter(k => /^(lbank|ebank|treasury)/.test(k));
    // scamps go for the banks first
    const Do = JSON.parse(JSON.stringify(D5)); Do.b._wl = []; const rs = sgArmyRun(Do, { side: 1, army: { scamp: 6 }, v: 6, auto: 1 }, A, 'scamp', ''); // open layout (no gates in the way)
    const firstHit = {}; for (const f of rs.frames) for (const u of f[8] || []) if (u[1] === 'scamp' && u[6] === 'hit' && u[8] >= 0 && firstHit[u[0]] == null) firstHit[u[0]] = rs.S[u[8]].base || rs.S[u[8]].kind;
    out.scamp = Object.values(firstHit);
    // spells grow with your Mind
    const bolt = (v, mind) => { const M = sgArmySim(D5, { side: 0, army: { sword: 2 }, v, sp: ['beam'], spn: 1 }, { ...A, mind }, 'bo'); const s = M.S.find(s => s.kind === 'tower'), h0 = s.hp; M.step({ c: [0, s.k] }); return +((h0 - s.hp) / s.max).toFixed(3); };
    out.bolt = { v5: bolt(5, 130), v6lo: bolt(6, 20), v6hi: bolt(6, 130), k: [sgsMindK({ mind: 20 }), sgsMindK({ mind: 130 })] };
    // allies: two lenders join, dropped with 'y', their own health (× the Keep), they fight and fall like troops
    const al = [{ u: 'u2', n: 'sam', A: { cls: 'guardian', max: 520, body: 60, mind: 40, spd: 1.2, dr: .2 } }, { u: 'u3', n: 'max', A: { cls: 'sage', max: 420, body: 40, mind: 70, spd: 1.1 } }];
    const ch = { side: 0, prio: 'towers', when: 'hurt', army: { sword: 6, archer: 4 }, v: 6, al, alk: 1.1 };
    const M = sgArmySim(D5, ch, A, 'al'); out.left = M.left.ally; M.step({ d: ['ally', coast[0]] }); M.step({ d: ['ally', coast[1]] }); M.step({ d: ['ally', coast[2]] });
    out.allies = M.U.filter(u => u.al).map(u => [u.n, u.ai, Math.round(u.max), u.sp]);
    let tg = null; for (let i = 0; i < 400 && !M.over(); i++) { M.step(); if (!tg) { const u = M.U.find(u => u.al && u.tgt != null && u.act === 'hit'); if (u) tg = M.S[u.tgt].kind; } }
    out.allyHit = tg;
    const r6 = M.res(); out.resU = r6.U.filter(u => u.t === 'ally').map(u => u.n);
    // an ally in an older (v5) run is ignored
    const M5 = sgArmySim(D5, { ...ch, v: 5 }, A, 'al'); out.v5left = M5.left.ally ?? null;
    // a played run with allies round-trips through the track and replays exactly
    const trk = ['2y' + coast[0], '3h' + coast[0], '4y' + coast[1], '5s' + coast[1], '6a' + coast[2]].join(';');
    const p1 = sgArmyRun(D5, ch, A, 'pl', trk), p2 = sgArmyRun(D5, ch, A, 'pl', trk);
    out.played = { allies: p1.ev.filter(e => e.kind === 'drop' && e.ut === 'ally').length, same: JSON.stringify(p1.frames) === JSON.stringify(p2.frames) && JSON.stringify(p1.ev) === JSON.stringify(p2.ev), enc: sgaEnc([[2, { d: ['ally', coast[0]] }]]), dec: sgaDec('2y' + coast[0]).get(2)?.[0]?.d?.[0] };
    // the auto-battle drops allies before the hero
    const ra = sgArmyRun(D5, { ...ch, auto: 1 }, A, 'au', ''), drops = ra.ev.filter(e => e.kind === 'drop').map(e => e.ut);
    out.auto = { allies: drops.filter(t => t === 'ally').length, beforeHero: drops.lastIndexOf('ally') < drops.indexOf('hero'), stars: ra.stars };
    // with allies the same army does better on the level 6 fortress
    const D6 = sgFortDoc(6), sum = al2 => { let s = 0; for (let i = 0; i < 6; i++) s += sgArmyRun(D6, { ...ch, al: al2, side: i, auto: 1 }, A, 'cmp' + i, '').pct; return s / 6; };
    out.help = [Math.round(sum([])), Math.round(sum(al))];
    return out;
  });
  ok(s1.drake[0] > 1.09 && Math.abs(s1.drake[1] - .85) < .01, '1. v6 runs use the retuned Ember Drake (health share 1.1 → .85), older runs the old one ' + JSON.stringify(s1.drake));
  ok(s1.tower[0][0] === 5 && s1.tower[1][1] > s1.tower[0][1] * 1.15, '1b. level 5 towers are stronger in v6 runs ' + JSON.stringify(s1.tower));
  ok(s1.banks.length === 3, '1c. the level 5 practice fortress has a Lumen Bank, an Ember Bank and a Treasury ' + JSON.stringify(s1.banks));
  ok(s1.scamp.length && s1.scamp.every(x => ['lbank', 'ebank', 'treasury', 'vault'].includes(x)), '1d. Scamps go for the banks first ' + JSON.stringify(s1.scamp));
  ok(Math.abs(s1.bolt.v5 - .25) < .005 && s1.bolt.v6lo < s1.bolt.v5 && s1.bolt.v6hi > .3, '1e. spells grow with your Mind in v6 runs (Bolt: low Mind, high Mind), not in v5 ' + JSON.stringify(s1.bolt));
  ok(s1.left === 2 && s1.allies.length === 2 && s1.allies[0][0] === 'sam' && s1.allies[0][2] === 572 && s1.allies[1][0] === 'max' && s1.allies[1][2] === 462, '1f. two allies join, each with their own health × the Keep, and no more than were brought ' + JSON.stringify([s1.left, s1.allies]));
  ok(!!s1.allyHit && JSON.stringify(s1.resU) === '["sam","max"]', '1g. allies fight on their own and are in the result ' + JSON.stringify([s1.allyHit, s1.resU]));
  ok(s1.v5left === null, '1h. allies are ignored in older (v5) runs');
  ok(s1.played.allies === 2 && s1.played.same && s1.played.enc === '2y' + s1.played.enc.slice(2) && s1.played.dec === 'ally', '1i. a played run records ally drops (y) and replays exactly ' + JSON.stringify(s1.played));
  ok(s1.auto.allies === 2 && s1.auto.beforeHero, '1j. the auto-battle drops the allies, before the hero ' + JSON.stringify(s1.auto));
  ok(s1.help[1] > s1.help[0], '1k. allies help: more destroyed on the level 6 fortress ' + JSON.stringify(s1.help));

  // 2. house power: opening a new tier (all level 1) doesn't lower it any more
  const k2 = await ev(() => { const A = trSt(); A.tl = { sword: 4, archer: 4, brute: 4, healer: 4, scamp: 4, boom: 4, stone: 4, charger: 4, lmage: 4 }; const st = hxState(), k = Object.keys(st.b).find(k => st.b[k].id === 'drill'); const a = trArmyK(); st.b[k].lv = 3; const b2 = trArmyK(); st.b[k].lv = 2; return [a, b2]; });
  ok(k2[0] === k2[1] && k2[0] > 1, '2. opening tier 3 at level 1 keeps your army strength ' + JSON.stringify(k2));

  // 3. the house island: Keep of Allies and Lend a hand in the War room
  await ev(async () => { acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; hsState().id = 'flinders'; ui.isPanel = null; ui.hxSel = null; HI.at = 0; HI.err = ''; view = 'islands'; ui.isTab = 'house'; await hiLoad(true); render(); });
  await p.waitForFunction(() => HI.doc?.b?.allies && IS3.house === 'hexh', null, { timeout: 30000 }).catch(() => { }); await sleep(800);
  const k3 = await ev(() => {
    const it = hiItem('allies'), n = []; for (let lv = 1; lv <= 5; lv++) { const g = new THREE.Group(); g.add(HH_LOOK.allies.make('blue')); HH_LOOK.allies.lvx(g, lv, 'blue'); let c = 0; g.traverse(m => { if (m.isMesh) c++; }); n.push(c); }
    return { it: it && it.u === 4 && it.tab === 'war', n, lv: alKeepLv(HI.doc), cap: alCap(HI.doc), k: alKeepK(HI.doc), caps: [1, 2, 3, 4, 5].map(l => i2lv(SGA.ally.max, l)) };
  });
  ok(k3.it && k3.n[4] > k3.n[0] && k3.lv === 3 && k3.cap === 2 && k3.k === 1.1 && k3.caps.join() === '1,1,2,2,3', '3. the Keep of Allies (house level 4, War tab) has a look at each level and sets how many allies come ' + JSON.stringify(k3));
  for (let i = 0; i < 20 && !(await ev(() => !!document.querySelector('#isfull [data-al="lend"]'))); i++) { await ev(() => { ui.isPanel = 'sgwar'; render(); }); await sleep(1000); }
  const w3 = await ev(() => { const c = document.querySelector('[data-al="lend"]')?.closest('.sgcard'); return c ? c.innerText : ''; });
  ok(/sam/.test(w3) && /max/.test(w3) && /up to 2/.test(w3), '3b. the War room lists who\'s lending a hand and how many the Keep takes');
  await clk('#isfull [data-al="lend"]'); await sleep(800);
  const l3 = await ev(() => { const x = sgDoc(HI.doc).lh?.u1; return x ? { n: x.n, at: x.at, max: x.A?.max, body: x.A?.body, lk: !!x.lk, size: JSON.stringify(x).length, keys: Object.keys(HI.doc.b).filter(k => k[0] === '_') } : null; });
  ok(l3 && l3.n === 'eli' && l3.at === today && l3.max > 0 && l3.lk && l3.size < 1500, '3c. Lend a hand saves your character (and look) in the house document ' + JSON.stringify(l3));
  ok(l3 && l3.keys.every(k => ['_sg', '_wl', '_rd', '_tf', '_lk', '_dc'].includes(k) || H.flinders.b[k] !== undefined), '3d. no new top-level keys in the house document ' + JSON.stringify(l3?.keys));
  await clk('#isfull [data-al="lend"]'); await sleep(800);
  ok(!(await ev(() => !!sgDoc(HI.doc).lh?.u1)), '3e. pressing it again takes your hand back');

  // 4. Lead an army on the practice fortress with two allies
  await ev(() => { ui.isPanel = null; render(); sgFortGo(6); });
  await p.waitForFunction(() => SG_VIS?.why === 'fort' && HI.doc?.b?._wl?.length, null, { timeout: 15000 }).catch(() => { }); await sleep(1500);
  await ev(() => { ui.sgArmy = { sword: 8, archer: 6, healer: 1 }; ui.sgAl = []; render(); });
  const pk = await ev(() => [...document.querySelectorAll('#isfull [data-al="pick"]')].map(b => b.dataset.u));
  ok(pk.length === 3 && pk[0] === 'u2', '4. the army picker lists the housemates who lent a hand (strongest first) ' + JSON.stringify(pk));
  await clk('#isfull [data-al="pick"][data-u="u2"]'); await clk('#isfull [data-al="pick"][data-u="u3"]'); await sleep(300);
  const pk2 = await ev(() => ({ sel: ui.sgAl, dis: document.querySelector('#isfull [data-al="pick"][data-u="u4"]')?.disabled }));
  ok(pk2.sel.join() === 'u2,u3' && pk2.dis, '4b. you can pick as many as the Keep allows (2), the third is greyed out ' + JSON.stringify(pk2));
  await p.screenshot({ path: S + '/t6-brief.png' });
  await clk('#isfull [data-sga="go"]');
  await p.waitForFunction(() => SGA_P && ui.sgRun?.army, null, { timeout: 15000 }).catch(() => { }); await sleep(600);
  const c4 = await ev(() => { const d = document.createElement('div'); d.innerHTML = sgaHudHtml(); return { v: SGA_P.ch.v, al: (SGA_P.ch.al || []).map(x => x.n), alk: SGA_P.ch.alk, card: !!d.querySelector('[data-t="ally"]'), keys: sgaCardKeys(), left: SGA_P.M.left.ally }; });
  ok(c4.v === 6 && c4.al.join() === 'sam,max' && c4.alk === 1.1 && c4.card && c4.keys.ally === '6' && c4.left === 2, '4c. the run carries the v6 rules and your two allies, with a 🤝 card (key 6) ' + JSON.stringify(c4));
  await p.keyboard.press('6'); const sel = await ev(() => SGA_P.sel); ok(sel === 'ally', '4d. key 6 picks the allies');
  await ev(() => { const near = SGA_P.M.coast.slice(0, 3); let i = 0; for (const t of ['ally', 'hero', 'sword', 'archer', 'healer']) for (let j = 0; j < SGA_P.M.left[t]; j++) SGA_P.q.push({ d: [t, near[i++ % near.length]] }); });
  await p.waitForFunction(() => !SGA_P || SGA_P.M.U.length >= 10, null, { timeout: 60000 }).catch(() => { }); await sleep(2000);
  const d4 = await ev(() => Object.values(SGR.us || {}).filter(o => o.t === 'ally').map(o => ({ vis: o.H.root.visible, rig: !!o.H.play && !o.H.tm, max: o.max })));
  ok(d4.length === 2 && d4.every(x => x.vis && x.rig && x.max > 400), '4e. allies are drawn as their own characters ' + JSON.stringify(d4));
  await p.screenshot({ path: S + '/t6-allies.png' });
  await ev(() => { if (ui.sgRun) ui.sgRun.speed = 40; });
  await p.waitForFunction(() => ui.sgRun?.done && !SGA_P, null, { timeout: 200000 }).catch(() => { }); await sleep(800);
  const r4 = await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); return [R.res.stars, back.stars, R.res.pct, back.pct, JSON.stringify(back.frames) === JSON.stringify(R.res.frames), (R.res.tr.match(/\dy/g) || []).length, document.querySelector('#isfull')?.innerText.includes('🤝 2')]; });
  ok(r4[0] === r4[1] && r4[2] === r4[3] && r4[4] && r4[5] === 2, '4f. the run with allies replays exactly ' + JSON.stringify(r4));
  ok(r4[6], '4g. the result lists the allies you sent');
  await ev(() => { const R = ui.sgRun, back = sgArmyRun(HI.doc, R.ch, R.A, R.seed, R.res.tr); sgReplayStop(); ui.sgRun = { ...R, res: back, rt: 0, done: false, speed: 2, live: false }; render(); sgReplayStart(); });
  let w5 = {}; for (let i = 0; i < 20; i++) { await sleep(500); w5 = await ev(() => ({ n: Object.values(SGR.us || {}).filter(o => o.t === 'ally').length, rt: ui.sgRun?.rt })); if (w5.n === 2) break; }
  ok(w5.n === 2, '5. watching it back draws the allies ' + JSON.stringify(w5));
  await ev(() => { sgReplayStop(); ui.sgRun = null; sgVisitEnd('sgwar'); });
  await sleep(1500);

  // 6. a war: an ally who already went with someone's attack can't go again
  const now = Date.now();
  H.flinders = JSON.parse(JSON.stringify(H.flinders)); H.flinders.b._sg.war = { id: 'flinders-w1', tgt: 'molland', decl: now - 2 * 864e5, open: now - 864e5, end: now + 864e5, vol: { u1: 'eli', u2: 'sam' }, runs: { u2: [{ u: 'u2', n: 'sam', s: 1, p: 40, sd: 'x', at: now - 3600e3, ch: { army: { sword: 1 }, al: [{ u: 'u3', n: 'max' }] } }] }, K: 1, mN: 'Even match', chest: { l: 1, x: 1 }, sn: {} }; U.flinders++;
  await ev(async () => { acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; HI.at = 0; await hiLoad(true); ui.isPanel = 'sgwar'; render(); });
  for (let i = 0; i < 15 && !(await ev(() => [...document.querySelectorAll('#isfull .sgcard')].some(x => /War on/.test(x.innerText)))); i++) { await sleep(1000); await ev(async () => { if (SG_VIS) sgVisitEnd('sgwar'); acct = { configured: true, signedIn: true, username: 'eli' }; acctLoaded = true; if (!sgDoc(HI.doc).war) { HI.at = 0; HI.busy = false; await hiLoad(true); } ui.isPanel = 'sgwar'; render(); }); }
  const w6 = await ev(() => { const c = [...document.querySelectorAll('#isfull .sgcard')].find(x => /War on/.test(x.innerText)); return c?.innerText || ''; });
  ok(/sam with 🤝 max/.test(w6), '6. the war card says who brought which ally');
  const m6 = await ev(() => { SG_VIS = { h: 'molland', home: { h: 'flinders', doc: HI.doc }, why: 'march' }; ui.sgAl = ['u3', 'u4']; const d = document.createElement('div'); d.innerHTML = alPickHtml(); const r = { u3: d.querySelector('[data-u="u3"]')?.disabled, u4: d.querySelector('[data-u="u4"]')?.disabled, txt: d.innerText, picked: alPicked(sgDoc(HI.doc).war).map(x => x.u), run: alForRun(sgDoc(HI.doc).war) }; SG_VIS = null; return r; });
  ok(m6.u3 === true && m6.u4 === false && /went with sam/.test(m6.txt) && m6.picked.join() === 'u4' && m6.run?.al?.length === 1 && m6.run.alk === 1.1, '6b. in a war, an ally already taken by another attack is greyed out and left off the run ' + JSON.stringify({ ...m6, txt: undefined }));

  const wn = await ev(() => { const c = CHANGELOG.find(x => x.v === '2.140.0'); return !!c && /Lend a hand/.test(c.notes.map(n => n.t || n).join(' ')); }); // 2.141: no longer the newest entry
  ok(wn, '7. What\'s new talks about lending a hand');
  ok(!errs.length, '8. no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
