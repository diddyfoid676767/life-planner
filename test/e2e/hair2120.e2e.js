// 2.120 more hairstyles: every hairstyle is its own 3D piece (15 new ones from Quaternius Ultimate Modular Men /
// Women, CC0), the pickers show pictures of the knight wearing each one, three more facial hair pieces, and
// the old names that shared a piece are retired (refunded once if bought, swapped to a free look).
// Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node test/e2e/hair2120.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47925' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47925/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { }; window.confirm = () => true;
    D.arena.look = {}; D.arena.av = { ...myAv(), hair: 'h_short', hat: 'hat_none', eyes: 'eye_none' }; save(); });
  const ev = f => p.evaluate(f);
  const heroOk = () => p.waitForFunction(() => AV3.hero && AV3.hero.root.parent, null, { timeout: 30000 }).then(() => true, () => false);
  await ev(() => { view = 'profile'; ui.pfCat = 'look'; ui.hallSec = { looks: 1 }; ui.hallGo = 'looks'; render(); });
  ok(await heroOk(), '0. the Hall shows the 3D knight');
  ok(await ev(() => !!HERO.hair2 && Object.keys(HERO.hair2).length >= 18), '0b. the extra hair pieces loaded');

  // 1. one piece per style, 20+ styles, and the picker shows them all as pictures
  const uniq = await ev(() => { const v = LOOK_HAIR3D.map(id => String(HERO_HAIR[id])); return { n: v.length, u: new Set(v).size, gone: LOOK_HAIR3D.filter(heroGone), noCos: LOOK_HAIR3D.filter(id => !cos(id)) }; });
  ok(uniq.n >= 20 && uniq.u === uniq.n && !uniq.gone.length && !uniq.noCos.length, `1. ${uniq.n} styles, ${uniq.u} different pieces`);
  ok(await ev(() => document.querySelectorAll('.lookeditor .lkhair[data-pf="pick"] .hairic').length === LOOK_HAIR3D.length), '1b. Hairstyle row: a picture for every style');
  ok(await ev(() => document.querySelectorAll('.lookeditor .lkhair[data-k="beard"] .hairic').length === LOOK_BEARD3D.length && LOOK_BEARD3D.length >= 6), '1c. Facial hair row: pictures, 6 options');
  const sprite = await ev(() => new Promise(r => { const i = new Image(); i.onload = () => r([i.width, i.height]); i.onerror = () => r(null); i.src = 'hero/hairicons.jpg'; }));
  ok(sprite && sprite[0] === HAIR_ICON_COLS_PX(await ev(() => [HAIR_ICON_COLS, HAIR_ICON_PX])) && sprite[1] >= 3 * 96, '1d. the pictures sprite loads (' + sprite + ')');
  function HAIR_ICON_COLS_PX([c, px]) { return c * px; }

  // 2. every style builds on both bodies with exactly its own piece
  const built = await ev(() => LOOK_HAIR3D.flatMap(id => ['m', 'f'].map(body => {
    const H = heroMake({ spec: { ...avatarSpec(), hair: id, look: { ...myLook(), body, beard: 'none' } } }); const want = HERO_HAIR[id];
    const names = []; H.rig.traverse(m => { if (m.isMesh && !m.userData.ink && m.material !== HERO_INK && /^Hair/.test(m.name + ' ' + (m.parent?.name || ''))) names.push(m.name + '|' + (m.parent?.name || '')); });
    const hit = want === null ? names.length === 0 : want[0] === '+' ? names.some(n => n.startsWith('Hair2_' + want.slice(1) + '|')) : names.some(n => n.includes('Hair_' + want));
    H.dispose(); return hit ? '' : `${id}/${body}: ${names.join(',') || 'none'}`;
  })).filter(Boolean));
  ok(!built.length, '2. every style shows its own piece on both bodies' + (built.length ? ': ' + built.join('; ') : ''));

  // 3. the new facial hair
  const beards = await ev(() => ['rugged', 'wizard', 'moustache'].map(beard => { const H = heroMake({ spec: { ...avatarSpec(), hair: 'h_short', look: { ...myLook(), beard } } }); let n = 0; H.rig.traverse(m => { if (m.isMesh && /^Hair2_b_/.test(m.name)) n++; }); H.dispose(); return n; }));
  ok(beards.every(n => n > 0), '3. rugged beard, long beard and moustache show on the knight ' + beards);
  await p.click('button[data-act="setLook"][data-k="beard"][data-v="wizard"]'); await heroOk(); await sleep(300);
  ok(await ev(() => myLook().beard === 'wizard' && (() => { let h = false; AV3.hero.rig.traverse(m => { if (/Hair2_b_wizard/.test(m.name)) h = true; }); return h; })()), '3b. picking Long beard wears it');
  ok(await ev(() => !/undefined/.test(avatarFull({ ...avatarSpec(), look: { ...myLook(), beard: 'rugged' } }))), '3c. the badge draws the new beards');

  // 4. picking a style in the editor wears it; a locked one is tried on first
  await p.click('.lookeditor button[data-pf="pick"][data-id="h_straight"]'); await heroOk(); await sleep(300);
  ok(await ev(() => myAv().hair === 'h_straight' && (() => { let h = false; AV3.hero.rig.traverse(m => { if (/Hair2_straight/.test(m.name)) h = true; }); return h; })()), '4. Long straight shows on the knight');
  await ev(() => { delete D.arena.owned?.h_mohawk; render(); });
  await p.click('.lookeditor button[data-pf="pick"][data-id="h_mohawk"]'); await heroOk(); await sleep(300);
  ok(await ev(() => ui.pfTry === 'h_mohawk' && myAv().hair === 'h_straight'), '4b. a locked style is tried on, not worn');
  if (SH) await p.screenshot({ path: SH + '/hair-editor.png' });

  // 5. wardrobe Hair tab and the shop use the pictures, and hide retired names
  ok(await ev(() => { const h = pfGrid('hair', myAv(), pfSpec()); return (h.match(/class="hairic"/g) || []).length === LOOK_HAIR3D.length && !/data-id="h_afro"/.test(h); }), '5. Hair tab: one picture per style, retired names gone');

  // 6. retired names: refunded once if bought, swapped to a free look on the same body
  const ref = await ev(() => {
    D.arena.heroRefund = 1; D.arena.look = { beard: 'none' }; D.arena.owned = { ...(D.arena.owned || {}), h_hightop: '2026-01-01' }; D.arena.av = { ...myAv(), hair: 'h_braids' };
    const w0 = cdWallet(), price = cos('h_hightop').price; heroRefund(); const w1 = cdWallet(); heroRefund(); const w2 = cdWallet();
    return { got: (w1.lumen - w0.lumen) + (w1.ember - w0.ember), want: (price.l || 0) + (price.e || 0), once: w2.lumen === w1.lumen && w2.ember === w1.ember, hair: myAv().hair, body: D.arena.look.body, owned: !!D.arena.owned.h_hightop, free: ownsCos(myAv().hair) };
  });
  ok(ref.got === ref.want && ref.want > 0 && ref.once && !ref.owned, `6. a retired bought style is refunded once (${ref.got} of ${ref.want})`);
  ok(ref.hair === 'h_straight' && ref.free && ref.body === 'f', `6b. Box braids becomes Long straight, free, same body (${ref.hair}, ${ref.body})`);

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
