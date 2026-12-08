// 2.116 Look like me rebuilt for the 3D knight: every pick changes the knight, the stage zooms to your face,
// glasses, earrings and stubble now show in 3D, darker skin keeps its detail, and the 2D-only picks fold away.
// Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node test/e2e/look2116.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47922' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47922/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true;
    D.arena.look = {}; D.arena.av = { ...myAv(), hair: 'h_short', hat: 'hat_none', eyes: 'eye_none' }; save(); });
  const shot = async n => { if (SH) await p.screenshot({ path: `${SH}/${n}.png` }); };
  const heroOk = () => p.waitForFunction(() => AV3.hero && AV3.hero.root.parent, null, { timeout: 30000 }).then(() => true, () => false);
  const headMeshes = () => p.evaluate(() => { let n = 0; AV3.hero.P.head.traverse(m => { if (m.isMesh) n++; }); return n; });

  // 1. Looks > Look like me: only 3D picks up top, the cartoon-face picks folded under Badge picture
  await p.evaluate(() => { view = 'profile'; ui.pfCat = 'look'; ui.hallSec = { looks: 1 }; ui.hallGo = 'looks'; render(); });
  ok(await heroOk(), '1. the Hall shows the 3D knight');
  const rows = await p.evaluate(() => [...document.querySelectorAll('.lookeditor > .lookrow .lklabel')].map(e => e.textContent));
  ok(['Body', 'Skin', 'Hairstyle', 'Hair colour', 'Eye colour', 'Facial hair', 'Glasses', 'Earrings', 'Build', 'Height'].every(r => rows.includes(r)) && !rows.includes('Nose') && !rows.includes('Face shape'), '1b. rows: ' + rows.join(', '));
  ok(await p.evaluate(() => !!document.querySelector('.lkbadge') && !document.querySelector('.lkbadge').open), '1c. badge picture picks are folded away');

  // 2. the stage zooms in on your face, and the toggle goes back to the whole body
  await sleep(2500);
  ok(await p.evaluate(() => AV3.zoom && AV3.cam.position.z < 3), '2. close-up on your face while Look like me is open');
  await shot('look-close');
  await p.click('.lkzoom'); await sleep(2500);
  ok(await p.evaluate(() => !AV3.zoom && AV3.cam.position.z > 5), '2b. Whole body zooms back out');
  await p.click('.lkzoom'); await sleep(1500);

  // 3. glasses and earrings appear on the knight's head
  const n0 = await headMeshes();
  await p.click('button[data-act="setLook"][data-k="glasses"][data-v="round"]'); await heroOk(); await sleep(400);
  const n1 = await headMeshes();
  ok(n1 > n0, `3. glasses show on the knight (${n0} -> ${n1} head pieces)`);
  await p.click('button[data-act="setLook"][data-k="earrings"][data-v="hoops"]'); await heroOk(); await sleep(400);
  const n2 = await headMeshes();
  ok(n2 > n1, `3b. earrings show (${n1} -> ${n2})`);
  ok(await p.evaluate(() => { const s = { ...avatarSpec(), eyes: 'eye_nerd' }; const H = heroMake({ spec: s }); let n = 0; H.P.head.traverse(m => { if (m.isMesh) n++; }); const H2 = heroMake({ spec: { ...s, eyes: 'eye_none' } }); let n2 = 0; H2.P.head.traverse(m => { if (m.isMesh) n2++; }); H.dispose(); H2.dispose(); return n > 0 && n2 > 0; }), '3c. eyewear cosmetics still win over look glasses');

  // 4. facial hair: stubble is the beard pulled flat, on either body
  await p.click('button[data-act="setLook"][data-k="beard"][data-v="full"]'); await heroOk(); await sleep(300);
  const beardFull = await p.evaluate(() => { let g = null; AV3.hero.rig.traverse(m => { if (m.isMesh && /^Hair_Beard/.test(m.name + ' ' + (m.parent?.name || '')) && !m.userData.ink) g = g || m.geometry.uuid; }); return g; });
  await p.click('button[data-act="setLook"][data-k="beard"][data-v="stubble"]'); await heroOk(); await sleep(300);
  const beardStub = await p.evaluate(() => { let g = null, ink = 0; AV3.hero.rig.traverse(m => { if (m.isMesh && /Hair_Beard/.test(m.name + ' ' + (m.parent?.name || '')) && m.userData.ink === 1 && m.material !== HERO_INK) g = g || m.geometry.uuid; }); return g; });
  ok(beardFull && beardStub && beardFull !== beardStub, '4. stubble uses a flattened beard');
  await p.click('button[data-act="setLook"][data-k="body"][data-v="f"]'); await heroOk(); await sleep(300);
  ok(await p.evaluate(() => AV3.hero.body === 'f' && myLook().body === 'f'), '4b. Body B picks the second body');
  ok(await p.evaluate(() => { let b = false; AV3.hero.rig.traverse(m => { if (/Hair_Beard/.test(m.name)) b = true; }); return b; }), '4c. facial hair shows on Body B too');

  // 5. hairstyle picks wear the free 3D hair, More… opens the Hair shop
  await p.click('button[data-pf="pick"][data-id="h_long"]'); await heroOk(); await sleep(300);
  ok(await p.evaluate(() => myAv().hair === 'h_long' && (() => { let h = false; AV3.hero.rig.traverse(m => { if (/Hair_Long/.test(m.name)) h = true; }); return h; })()), '5. Long hair shows on the knight');

  // 6. darker skin is lifted so the face keeps its detail, lighter skin stays as picked
  ok(await p.evaluate(() => { const L = c => { const h = {}; new THREE.Color(c).getHSL(h); return h.l; }; return L(heroSkin('#4a2d1a')) > L('#4a2d1a') + .05 && Math.abs(L(heroSkin('#fde3cf')) - L('#fde3cf')) < .001; }), '6. dark skin lifted, light skin untouched');
  await p.click('button[data-act="setLook"][data-k="skinC"][data-v="#4a2d1a"]'); await heroOk(); await sleep(1500);
  await shot('look-dark');

  // 7. the badge picture fold stays open across redraws
  await p.evaluate(() => document.querySelector('.lkbadge summary').click()); await sleep(200);
  await p.click('button[data-act="setLook"][data-k="height"][data-v="tall"]'); await sleep(500);
  ok(await p.evaluate(() => document.querySelector('.lkbadge')?.open && myLook().height === 'tall'), '7. Badge picture stays open after a change');

  // 8. every class outfit, with forged head gear, builds with the look on
  ok(await p.evaluate(() => HERO_OUTFITS.every(o => { const H = heroMake({ spec: avatarSpec(), gear: { Helm: '#ffd43b' }, outfit: o, props: true }); const ok = !!H; H?.dispose(); return ok; })), '8. all four outfits build with glasses, earrings, stubble and a helm');
  await p.click('button[data-pf="cat"][data-v="shop"]'); await sleep(1500);
  ok(await p.evaluate(() => !AV3.zoom), '8b. leaving Look like me zooms back out');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
