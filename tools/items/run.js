const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
// Usage: APP=dir SRC=dir node tools/items/run.js script.js out [waitMs]  (APP holds LifePlanner/LifePlanner and data; SRC the plain source GLBs)
const S = process.env.APP || '/tmp/run', sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  for (const f of [S + '/data/window.key', S + '/LifePlanner/data/window.key']) try { fs.unlinkSync(f); } catch { }
  const app = spawn(S + '/LifePlanner/LifePlanner', [], { cwd: S + '/LifePlanner', env: { ...process.env, LP_PORT: '47924' }, stdio: 'ignore' });
  const kf = () => [S + '/data/window.key', S + '/LifePlanner/data/window.key'].find(f => fs.existsSync(f));
  for (let i = 0; i < 60 && !kf(); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  await p.route('**/pv/**', r => { const f = (process.env.SRC || '/tmp/pv') + '/' + decodeURIComponent(r.request().url().split('/pv/')[1]); fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: 'model/gltf-binary' }) : r.fulfill({ status: 404 }); });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  p.on('console', m => { if (/^\[pv\]|items|pet|hero/.test(m.text())) console.log('CONSOLE', m.text().slice(0, 300)); });
  await p.goto('http://127.0.0.1:47924/?k=' + fs.readFileSync(kf(), 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 30000 }); await sleep(1500);
  const code = fs.readFileSync(process.argv[2], 'utf8');
  const r = await p.evaluate(code + (process.argv[5] ? '' : ''));
  if (r && r.json) { fs.writeFileSync(process.argv[3], JSON.stringify(r.json)); r.json = r.json.length; } else if (r && r.png) { fs.writeFileSync(process.argv[3], Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; } else { await sleep(+process.argv[4] || 3000); await p.screenshot({ path: process.argv[3] }); }
  console.log('result', JSON.stringify(r)?.slice(0, 3000));
  await b.close(); app.kill(); await sleep(500);
})().catch(e => { console.error(e); process.exit(1); });
