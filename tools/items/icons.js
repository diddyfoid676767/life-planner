// 2.150: makes web/hero/itemicons.jpg, the pictures of the real 3D hats, extras and pets in the shop and pickers, rendered
// from the game itself (so a picture can never show something the knight doesn't get). Order: ITEM_ICONS in avatar.js.
// Usage: build the app into DIR/LifePlanner with a planner in DIR/LifePlanner/data, then: node tools/items/icons.js DIR web/hero/itemicons.jpg
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], OUT = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
const PAGE = async () => {
  document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); try { wiz = null; } catch { } window.celebrate = () => { };
  await heroLoad();
  const PX = ITEM_ICON_PX * 2, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(PX, PX); R.outputEncoding = THREE.sRGBEncoding;
  const S = new THREE.Scene(); S.background = new THREE.Color('#1d2340');
  S.add(new THREE.HemisphereLight(0xffffff, 0x445066, .9)); const sun = new THREE.DirectionalLight(0xffffff, 1); sun.position.set(2, 4, 3); S.add(sun);
  const cam = new THREE.PerspectiveCamera(30, 1, .01, 50), base = { ...avatarSpec(), hair: 'h_short', hat: 'hat_none', eyes: 'eye_none', extra: 'x_none', pet: 'p_none', look: { body: 'm', hairC: '#5c3a21', skinC: '#e8b48a' } };
  const BACK = ['x_backpack', 'x_sword', 'x_shield', 'x_quiver', 'x_axe', 'x_spikeshield', 'x_goldsword'];
  const shots = [];
  for (const id of ITEM_ICONS) {
    const c = cos(id), H = heroMake({ spec: { ...base, [c.cat]: id }, gear: {}, outfit: 'Rogue', props: false, scale: 1, knight: false });
    S.add(H.root); H.play('Idle_Loop');
    if (c.cat === 'pet') for (let i = 0; i < 100 && !H.root.children[H.root.children.length - 1].children.length; i++) await new Promise(r => setTimeout(r, 100)); // the pet's own file
    await new Promise(r => setTimeout(r, c.cat === 'pet' ? 1500 : 50));
    H.update(.4); H.root.updateMatrixWorld(true);
    const hb = new THREE.Vector3().setFromMatrixPosition(H.bone('Head').matrixWorld), hy = hb.y;
    let tgt, dist, yaw;
    if (c.cat === 'hat') { tgt = hb.clone().add(new THREE.Vector3(0, hy * .08, 0)); dist = hy * .62; yaw = .5; }
    else if (c.cat === 'pet') { const spot = H.root.children[H.root.children.length - 1], h = HERO_PETS[id][1] * hy; tgt = new THREE.Vector3().setFromMatrixPosition(spot.matrixWorld).add(new THREE.Vector3(0, h * .5, 0)); dist = h * 3.4; yaw = .75; }
    else { tgt = new THREE.Vector3(0, hy * .72, 0); dist = hy * 1.35; yaw = BACK.includes(id) ? 2.75 : .5; }
    cam.position.set(tgt.x + Math.sin(yaw) * dist, tgt.y + dist * .18, tgt.z + Math.cos(yaw) * dist); cam.lookAt(tgt);
    R.render(S, cam); shots.push(R.domElement.toDataURL('image/png')); S.remove(H.root); H.dispose();
  }
  const cols = ITEM_ICON_COLS, px = ITEM_ICON_PX, rows = Math.ceil(shots.length / cols), cv = document.createElement('canvas'); cv.width = cols * px; cv.height = rows * px;
  const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#1d2340'; x.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < shots.length; i++) { const im = new Image(); im.src = shots[i]; await im.decode(); x.drawImage(im, (i % cols) * px, Math.floor(i / cols) * px, px, px); }
  return cv.toDataURL('image/jpeg', .86).split(',')[1];
};
(async () => {
  try { fs.unlinkSync(S + '/LifePlanner/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner/LifePlanner', [], { cwd: S + '/LifePlanner', env: { ...process.env, LP_PORT: '47925' }, stdio: 'ignore' });
  const kf = S + '/LifePlanner/data/window.key';
  for (let i = 0; i < 60 && !fs.existsSync(kf); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://127.0.0.1:47925/?k=' + fs.readFileSync(kf, 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 30000 }); await sleep(1500);
  const jpg = await p.evaluate(`(${PAGE})()`);
  fs.writeFileSync(OUT, Buffer.from(jpg, 'base64')); console.log(OUT, fs.statSync(OUT).size, 'bytes');
  await b.close(); app.kill();
})();
