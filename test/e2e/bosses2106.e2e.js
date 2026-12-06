// 2.106: Souls bosses 3-8 (the Drowned Leviathan, Grothmar, the Midnight Wraith, the Hydra, the Grey Veil, the Withering).
// For each: its arena on the boss island, the intro, every move playing out and landing, the phases, its own rules,
// felling it, and a stretch of it fighting on its own. Morrow and Somnus keep their own tests.
// Usage: build into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/bosses2106.e2e.js DIR [boss key...]

const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], ONLY = process.argv.slice(3); const sleep = ms => new Promise(r => setTimeout(r, ms));
// per boss: its moves (and the phase share each needs), where to stand for each, and what shows it happened
const BOSSES = {
  'Doomscroll Kraken': { tag: 'lv', name: 'Drowned Leviathan',
    moves: { lash: [.1, 8.3, 'lie'], spit: [.1, 8.3, 'arcs'], undertow: [.1, 8.3, 'zones'], bite: [.1, 3, 'bite'], dive: [.1, 8.3, 'air'], eyes: [.35, 8.3, 'lvEyes'], gaze: [.65, 8.3, 'beams'], wave: [.9, 8.3, 'rings'] } },
  'Couch Troll': { tag: 'gr', name: 'Grothmar',
    moves: { smash: [.1, 3, 'smash'], grasp: [.1, 7, 'marks'], hurl: [.1, 9, 'arcs'], burst: [.1, 2.5, 'marks'], spores: [.35, 8, 'arcs'], charge: [.65, 9, 'charge'], forest: [.9, 8, 'grForest'] } },
  'Cram Wraith': { tag: 'wr', name: 'Midnight Wraith',
    moves: { pages: [.1, 7, 'marks'], bolts: [.1, 8, 'shots'], behind: [.1, 6, 'air'], books: [.35, 8, 'wrBooks'], scribes: [.35, 8, 'wrScribes'], fog: [.65, 7, 'zones'], drain: [.65, 7, 'beams'], split: [.9, 7, 'wrCopies'] } },
  'Excuse Hydra': { tag: 'hy', name: 'Hydra',
    moves: { bite: [.1, 5, 'bite'], spit: [.1, 8, 'arcs'], hiss: [.1, 5, 'hiss'], tail: [.1, 4, 'tail'], spread: [.65, 8, 'arcs'], lunge: [.9, 6, 'lunge'] } },
  'Fog of Distraction': { tag: 'gv', name: 'Grey Veil',
    moves: { hands: [.1, 7, 'marks'], drift: [.1, 6, 'zones'], ring: [.1, 6, 'rings'], sleeve: [.1, 3, 'sleeve'], lost: [.35, 8, 'gvPh'], mirror: [.65, 8, 'gvCopies'], whiteout: [.9, 7, 'gvWhite'], wail: [.35, 6, 'wail'] } },
  'The Energy Drain': { tag: 'wi', name: 'Withering',
    moves: { cleave: [.1, 3, 'cleave'], drain: [.1, 7, 'beams'], leap: [.1, 8, 'marks'], pulse: [.35, 6, 'rings'], rot: [.35, 7, 'zones'], curse: [.65, 7, 'curse'], charge: [.9, 9, 'charge'], thorns: [.35, 6, 'thorns'] } },
};
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47933' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  await p.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"current":{"temperature_2m":17,"weather_code":1,"cloud_cover":10,"precipitation":0,"wind_speed_10m":5}}' }));
  await p.goto('http://127.0.0.1:47933/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1200);
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  const shot = n => p.screenshot({ path: S + '/' + n + '.png' });
  const until = async (fn, arg, n = 60) => { for (let i = 0; i < n; i++) { if (await p.evaluate(fn, arg)) return true; await sleep(250); } return false; };
  const ev = (fn, arg) => p.evaluate(fn, arg);
  try {
    await ev(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } if (modal.open) modal.close(); document.querySelectorAll('dialog[open]').forEach(d => d.close());
      const st = document.createElement('style'); st.textContent = '.boxfx{display:none!important}'; document.head.appendChild(st); D.settings.seenVersion = '9.9.9'; D.settings.guidesSeen = ['hexmove', 'hexhouse', 'launch', 'game']; save();
      ftState().att = {}; ftState().bonus = {}; delete ftState().soSeen; const s = hsState(); if (!s.id) s.id = HS_HOUSES[0].id; save(); localStorage.setItem('solisDev', '1');
      const hf = hsFight; hsFight = h => ({ ...hf(h), hp: 99999, left: 99999, dead: false }); bossWeek = () => 'on'; });
    ok(await ev(() => Object.keys(SO_DEFS).length === 8 && HS_BOSSES.every(b => SO_DEFS[b.n])), '0. all eight bosses have a Souls fight');
    for (const [key, C] of Object.entries(BOSSES)) {
      if (ONLY.length && !ONLY.includes(C.tag)) continue;
      const T = C.tag; console.log('=== ' + key);
      // 1. its week: the island shows its own arena
      await ev(k => { const i = HS_BOSSES.indexOf(hsBoss(mondayOf(today()))), j = HS_BOSSES.findIndex(b => b.n === k); [HS_BOSSES[i], HS_BOSSES[j]] = [HS_BOSSES[j], HS_BOSSES[i]]; ui.biView = null; ui.isTab = 'boss'; ui.isPanel = null; view = 'islands'; if (typeof IS3 === 'object') IS3.sig = null; render(); }, key);
      ok(await ev(k => soWeekDef()?.key === k && !!biHall(k), key), T + '1. its week has a Souls fight and its own arena');
      await sleep(2500); await shot(T + '-island');
      // 2. the intro card and the cinematic (each boss gets a fresh day's tries)
      await ev(() => { ftState().att = {}; ftState().bonus = {}; save(); });
      await p.click('.is-br [data-so="house"]').catch(() => ev(() => soOpen('house'))); await sleep(400);
      ok(await ev(k => SO?.intro && SO.def.key === k, key), T + '2. intro card');
      await p.click('[data-so="go"]');
      ok(await until(() => SO && SO.cine && SO.R && SO.gs), T + '2b. the fight opens on the intro');
      await sleep(1500); await shot(T + '-cine1');
      await until(() => SO.cine && SO.cine.t > SO.def.cineT.stand + .6, null, 40); await shot(T + '-cine2');
      ok(await until(() => SO.B.state === 'roar', null, 60), T + '2c. it roars'); await sleep(300); await shot(T + '-cine-roar');
      ok(await until(() => document.querySelector('.so-title.on'), null, 60), T + '2d. its name across the screen'); await sleep(400); await shot(T + '-cine-title');
      ok(await until(() => !SO.cine, null, 60), T + '2e. the fight begins'); await sleep(800); await shot(T + '-start');
      await ev(() => { SO.shared = null; SO.fhp = Math.max(SO.fhp, 20000); if (!window._soEnd) window._soEnd = soEnd; soEnd = how => { if (how === 'dead') { SO.P.hp = SO.P.max; return; } _soEnd(how); }; });
      // 3. phases
      const ph = await ev(() => { const r = []; for (const f of [.35, .65, .9]) { SO.dealt = SO.fhp * f; r.push(soPhase()); } SO.dealt = 0; return r; });
      ok(ph.join() === '1,2,3', T + '3. phases ' + ph);
      const roar = await ev(() => { soClearTele(); SO.lastPh = 0; SO.dealt = SO.fhp * .35; Object.assign(SO.B, { state: 'idle', stag: 0, stun: 0 }); soD().step(1 / 60); const r = SO.B.state; SO.dealt = 0; SO.lastPh = 0; SO.B.state = 'idle'; return r; });
      ok(roar === 'roar', T + '3b. a new phase starts with a roar (' + roar + ')');
      // 4. every move
      let seenN = 0; const moves = Object.entries(C.moves);
      for (const [k, [f, z, want]] of moves) {
        await ev(([k, f, z]) => { soClearTele(); soD().end?.(); SO.time = 40; const B = SO.B; SO.dealt = SO.fhp * f; SO.lastPh = soPhase();
          Object.assign(B, { state: 'idle', queue: [k], cool: {}, t: 0, stag: 0, greed: [], stun: 0 });
          soD().testPrep?.(k);
          const M = SO.me, a = Math.atan2(M.x - B.x, M.z - B.z) || 0; Object.assign(M, { x: B.x + Math.sin(B.face) * z, z: B.z + Math.cos(B.face) * z, vx: 0, vz: 0, y: 0, act: null, iTo: -1, block: false, frozen: 0, slow: 0, swap: 0, ink: 0 }); void a;
          const l = Math.hypot(M.x, M.z); if (l > SO_ARENA - .5) { M.x *= (SO_ARENA - .5) / l; M.z *= (SO_ARENA - .5) / l; }
          SO.P.hp = SO.P.max;
          window._seen = new Set(); clearInterval(window._seenT); window._seenT = setInterval(() => { if (!SO?.B) return; const B = SO.B; _seen.add(B.state); _seen.add(B.atk?.k); if (SO.gs?.cur) _seen.add(SO.gs.cur); for (const n of ['marks', 'arcs', 'shots', 'zones', 'beams']) if (SO.sb?.[n]?.length) _seen.add(n); if (SO.rings.length) _seen.add('rings'); for (const n in SO) if (/^(lv|gr|wr|hy|gv|wi)[A-Z]/.test(n) && (Array.isArray(SO[n]) ? SO[n].length : SO[n] && SO[n].on)) _seen.add(n); soD().testSeen?.(_seen); }, 5); }, [k, f, z]);
        const h0 = await ev(() => SO.stats.hurt);
        const seen = await until(w => _seen.has(w), want, 24); if (seen) seenN++; else console.log('  not seen for ' + k + ': ' + await ev(() => [..._seen].join(',')));
        await sleep(600); await shot(T + '-' + k);
        await sleep(2600);
        console.log('  ' + k + ': hurt +' + (await ev(() => SO.stats.hurt) - h0) + ' (seen ' + await ev(() => [..._seen].filter(x => x).join(',')) + ')');
      }
      ok(seenN === moves.length, T + '4. every move plays out (' + seenN + '/' + moves.length + ')');
      ok(await ev(() => SO.stats.hurt >= 4 && !SO.over), T + '4b. its moves land (' + await ev(() => SO.stats.hurt) + ' hits)');
      // 4c. it picks varied moves by distance and phase
      const vary = await ev(() => { const B = SO.B, ms = new Set(); for (const f of [.1, .5, .9]) { SO.dealt = SO.fhp * f; SO.lastPh = soPhase(); for (let i = 0; i < 60; i++) { B.queue = []; B.cool = {}; B.hist = []; B.state = 'idle'; B.stun = 0; const z = [2, 5, 9][i % 3]; SO.me.x = B.x + Math.sin(B.face) * z; SO.me.z = B.z + Math.cos(B.face) * z; soD().testPrep?.(); sbPick(soDist(B, SO.me), soPhase()); if (B.atk) ms.add(B.atk.k); soClearTele(); soD().end?.(); B.state = 'idle'; } } SO.dealt = 0; return [...ms]; });
      ok(vary.length >= moves.length - 1, T + '4c. varied moves ' + vary.join(','));
      // 5. its own rules
      const own = await ev(() => soD().test ? soD().test() : 'none');
      console.log('  own rules: ' + JSON.stringify(own));
      ok(own === 'none' || (own && Object.values(own).every(Boolean)), T + '5. its own rules ' + JSON.stringify(own));
      await ev(() => { soClearTele(); soD().end?.(); });
      // 6. a stretch of it fighting on its own
      await ev(() => { Object.assign(SO.B, { state: 'idle', t: .3, queue: [], stun: 0, stag: 0 }); SO.dealt = 0; SO.lastPh = 0; SO.time = 30; const M = SO.me; M.x = 0; M.z = 6; M.act = null; SO.P.hp = SO.P.max; SO.stats.hurt = 0; });
      for (let i = 0; i < 3; i++) { await sleep(1700); await shot(T + '-play' + i); }
      await ev(() => { SO.dealt = SO.fhp * .9; });
      for (let i = 3; i < 5; i++) { await sleep(1700); await shot(T + '-play' + i); }
      ok(await ev(() => Number.isFinite(SO.P.hp) && Number.isFinite(SO.B.x) && SO.stats.hurt > 0), T + '6. it fights on its own (hits on you: ' + await ev(() => SO.stats.hurt) + ')');
      // 7. felling it
      await ev(() => { soClearTele(); soD().end?.(); SO.dealt = SO.fhp + 1; SO.P.hp = SO.P.max; }); await until(() => /FELLED/.test(document.querySelector('.so-end')?.textContent || ''), null, 80);
      const res = await ev(() => document.querySelector('.so-end')?.textContent || '');
      ok(/FELLED/.test(res), T + '7. bringing the bar down fells it'); await shot(T + '-felled');
      await ev(() => { soEnd = _soEnd; soClose(); }); await sleep(300);
      ok(await ev(() => !document.getElementById('soov') && !SO), T + '7b. the fight closes cleanly');
    }
    // 8. the owner's test fight lists all eight
    await ev(() => soOpen('test')); await sleep(300);
    ok(await ev(() => document.querySelectorAll('.so-pick button').length === 8), '8. the test fight lets you pick any of the eight');
    await shot('pick'); await ev(() => soClose());
  } catch (e) { fails++; console.log('ERR', e); }
  ok(!errs.length, 'no page errors ' + errs.join('\n'));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); app.kill(); process.exit(fails ? 1 : 0);
})();
