// 2.150: shop looks as real 3D models (hero/items.glb, hero/pets/*.glb), the looks retired with a refund, the shop pictures.
// Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node test/e2e/items2150.e2e.js DIR
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47926' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47926/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const r = await p.evaluate(async () => {
    document.getElementById('boot')?.remove(); try { wiz = null; } catch { } window.celebrate = () => { };
    await heroLoad(); const o = { items: Object.keys(HERO.items || {}) };
    const live = COSMETICS.filter(c => ['hat', 'extra', 'pet', 'eyes'].includes(c.cat) && !heroGone(c.id) && !/_none$/.test(c.id));
    o.noModel = live.filter(c => !(c.id === 'hat_hood' || HERO.items[c.id] || HERO_PETS[c.id])).map(c => c.id);
    o.noIcon = live.filter(c => !itemIcon(c.id)).map(c => c.id);
    o.shopGone = [0, 7, 14, 21, 28].flatMap(d => cosShop(addDays(mondayOf(today()), d))).filter(c => heroGone(c.id)).map(c => c.id);
    // every model look builds on both bodies
    o.built = 0; o.buildErr = [];
    for (const c of live) for (const body of ['m', 'f']) { try { const H = heroMake({ spec: { ...avatarSpec(), [c.cat]: c.id, look: { body } }, gear: {}, outfit: 'Knight', props: true }); H.update(.1); let n = 0; H.root.traverse(m => { if (m.isMesh && m.material?.vertexColors) n++; }); if (c.cat !== 'pet' && c.id !== 'hat_hood' && !n) o.buildErr.push(c.id + ' no mesh'); H.dispose(); o.built++; } catch (e) { o.buildErr.push(c.id + ' ' + e.message); } }
    // a pet's own file arrives and plays
    const H = heroMake({ spec: { ...avatarSpec(), pet: 'p_raptor' }, gear: {}, outfit: 'Rogue' });
    for (let i = 0; i < 80 && !H.root.children[H.root.children.length - 1].children.length; i++) await new Promise(r => setTimeout(r, 100));
    H.update(.2); let sk = 0; H.root.children[H.root.children.length - 1].traverse(m => { if (m.isSkinnedMesh) sk++; }); o.petSkinned = sk; H.dispose();
    // the refund: retired looks you own are paid back, ones you wear swap to none
    const before = cdState().got ? { ...cdState().got } : { l: 0, e: 0 };
    D.arena.heroRefund = 3; D.arena.owned = { ...(D.arena.owned || {}), hat_halo: '2026-01-01', eye_aviator: '2026-01-01', x_wings: '2026-01-01', p_owl: '2026-01-01', hat_knight: '2026-01-01' };
    D.arena.av = { ...myAv(), hat: 'hat_halo', eyes: 'eye_aviator', extra: 'x_wings', pet: 'p_owl' };
    const exp = ['hat_halo', 'eye_aviator', 'x_wings', 'p_owl'].reduce((a, id) => { const c = cos(id); a.l += c.price?.l || 0; a.e += c.price?.e || 0; return a; }, { l: 0, e: 0 });
    heroRefund(); const got = cdState().got || { l: 0, e: 0 };
    o.refund = { l: (got.l || 0) - (before.l || 0), e: (got.e || 0) - (before.e || 0), exp, av: myAv(), owned: Object.keys(D.arena.owned), ver: D.arena.heroRefund };
    heroRefund(); const again = cdState().got || {}; o.twice = (again.l || 0) - (got.l || 0) + (again.e || 0) - (got.e || 0);
    // the pickers show the 3D pictures and no Eyewear tab
    view = 'profile'; ui.pfCat = 'hat'; ui.hallSec = { looks: 1 }; ui.hallGo = 'looks'; render(); await new Promise(r => setTimeout(r, 400));
    o.itemics = document.querySelectorAll('.itemic').length; o.eyeTab = PF_CATS.some(c => c[0] === 'eyes');
    return o;
  });
  ok(r.items.length === 25, `items.glb has the 25 hats and extras (${r.items.length})`);
  ok(!r.noModel.length, `every look on sale has a real model (${r.noModel.join(', ') || 'all'})`);
  ok(!r.noIcon.length, `every look on sale has a 3D picture (${r.noIcon.join(', ') || 'all'})`);
  ok(!r.shopGone.length, `the weekly shop never offers a retired look (${r.shopGone.join(', ') || 'none'})`);
  ok(!r.buildErr.length && r.built > 50, `every model look builds on both bodies (${r.built} built; ${r.buildErr.join('; ') || 'no errors'})`);
  ok(r.petSkinned > 0, `a pet's own file loads as an animated model (${r.petSkinned} skinned meshes)`);
  ok(r.refund.l === r.refund.exp.l && r.refund.e === r.refund.exp.e && (r.refund.l + r.refund.e) > 0, `retired looks are paid back (${JSON.stringify(r.refund.exp)})`);
  ok(r.refund.av.hat === 'hat_none' && r.refund.av.eyes === 'eye_none' && r.refund.av.extra === 'x_none' && r.refund.av.pet === 'p_none', 'retired looks you wore swap to none');
  ok(!r.refund.owned.includes('hat_halo') && r.refund.owned.includes('hat_knight') && r.refund.ver === 4, 'retired looks leave your owned list; model looks stay');
  ok(r.twice === 0, 'the refund only happens once');
  ok(r.itemics > 5 && !r.eyeTab, `pickers show the 3D pictures (${r.itemics}) and the Eyewear tab is gone`);
  ok(!errs.length, 'no page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
