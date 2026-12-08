// 2.120: makes web/hero/hairicons.jpg, the pictures in the hairstyle and facial hair pickers: the real 3D knight
// wearing each style (so a picture can never show something the knight doesn't get). Order: HAIR_ICONS in avatar.js.
// Usage: build the app into DIR/LifePlanner with a planner in DIR/data, then: node tools/hair-icons.js DIR web/hero/hairicons.jpg
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], OUT = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47924' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://127.0.0.1:47924/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  const list = await p.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } ui.clsSeen = true; window.celebrate = () => { };
    D.arena.look = {}; D.arena.av = { ...myAv(), hair: 'h_short', hat: 'hat_none', eyes: 'eye_none', extra: 'x_none', pet: 'p_none' }; save();
    view = 'profile'; ui.pfCat = 'look'; ui.hallSec = { looks: 1 }; ui.hallGo = 'looks'; render(); return { ids: HAIR_ICONS, cols: HAIR_ICON_COLS, px: HAIR_ICON_PX }; });
  await p.waitForFunction(() => AV3.hero && AV3.hero.root.parent, null, { timeout: 30000 }); await sleep(3000);
  const shots = [];
  for (const id of list.ids) {
    const beard = id.startsWith('b_') ? id.slice(2) : 'none', hair = id.startsWith('b_') ? 'h_buzz' : id;
    await p.evaluate(([hair, beard]) => { D.arena.av = { ...myAv(), hair }; D.arena.look = { body: 'm', beard, hairC: '#5c3a21', skinC: '#e8b48a' }; ui.pfTry = null; AV3.sig = ''; render(); }, [hair, beard]);
    await p.waitForFunction(() => AV3.hero && AV3.hero.root.parent, null, { timeout: 30000 }); await sleep(500);
    await p.evaluate(() => { AV3.spin = false; AV3.yaw = AV3.yawT = .55; }); await sleep(shots.length ? 1200 : 5000);
    const box = await (await p.$('#av3host')).boundingBox(), sz = box.width * .66;
    const clip = { x: box.x + box.width * .53 - sz / 2, y: box.y + box.height * .37 - sz / 2, width: sz, height: sz };
    shots.push((await p.screenshot({ clip })).toString('base64'));
  }
  const jpg = await p.evaluate(async ({ shots, cols, px }) => {
    const rows = Math.ceil(shots.length / cols), c = document.createElement('canvas'); c.width = cols * px; c.height = rows * px; const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    for (let i = 0; i < shots.length; i++) { const im = new Image(); im.src = 'data:image/png;base64,' + shots[i]; await im.decode(); x.drawImage(im, (i % cols) * px, Math.floor(i / cols) * px, px, px); }
    return c.toDataURL('image/jpeg', .86).split(',')[1];
  }, { shots, cols: list.cols, px: list.px });
  fs.writeFileSync(OUT, Buffer.from(jpg, 'base64')); console.log(OUT, fs.statSync(OUT).size, 'bytes,', shots.length, 'pictures');
  await b.close(); app.kill();
})();
