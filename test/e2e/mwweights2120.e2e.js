// 2.120 weightings: the "Solis grades" bookmark output (SOLIS-GRADES 1 + JSON) is parsed with exact dates and weightings,
// re-importing fills a weighting into results that had none, and averages use the weightings.
// Usage: build the app into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/mwweights2120.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const BOOK = fs.readFileSync(__dirname + '/fixtures/mw-book.txt', 'utf8'), SRC = fs.readFileSync(__dirname + '/../../web/mwbook.txt', 'utf8');
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47922' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47922/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => {
    document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); document.getElementById('whatsNew')?.close?.(); try { wiz = null; } catch { } window.celebrate = () => { }; window.confirm = () => true;
    D.settings.setupDone = true;
    D.subjects = [['en', 'English'], ['bm', 'Business Management'], ['ph', 'Physics'], ['me', 'Media']].map(([id, name], i) => ({ id, name, color: ['#e66', '#6a6', '#ea4', '#a4e'][i] }));
    // imported earlier with the old page paste: a score but no weighting, dated when it was marked
    D.assessments = [{ id: 'old1', subjectId: 'ph', type: 'SAC', title: 'Forces SAC', date: '2026-09-11', time: '', weight: '', score: '83%', notes: 'From myWestbourne', done: true, remind: [], src: 'mw' }];
    save(); render();
  });
  const shot = async n => { if (SH) await p.screenshot({ path: `${SH}/${n}.png` }); };

  // 0. parse
  const r = await p.evaluate(t => mwParse(t), BOOK), by = n => r.filter(x => x.name === n);
  ok(by('Presenting Argument Oral Presentation').length === 1 && by('Presenting Argument Oral Presentation')[0].weight === 20 && by('Presenting Argument Oral Presentation')[0].date === '2026-10-20' && !by('Presenting Argument Oral Presentation')[0].approx, '0. 65% oral: weighting 20, exact due date, the blank copy dropped');
  ok(by('U2 AOS 2 - Marketing a Business 10-Marker').length === 1 && by('U2 AOS 2 - Marketing a Business 10-Marker')[0].weight === 17.5 && by('U2 AOS 2 - Marketing a Business 10-Marker')[0].pct === 100, '0b. 17.5 weighting kept, repeat merged');
  ok(by('End of Semester 2 Examinations').every(x => x.weight === '') && by('End of Semester 2 Examinations').find(x => x.subjectId === 'bm')?.status === 'Not Assessed', '0c. exams have no weighting, statuses kept');
  ok(!r.some(x => /Wellbeing|Learning Behaviour/.test(x.name)), '0d. entries with no result skipped');
  const ve = by('Term 1 SAC 1a: Narrative and their contexts Video Essay')[0];
  ok(ve && ve.letter === 'A+' && ve.pct === 90 && ve.score === 'A+ · 90%', `0e. re-marked task keeps both (${ve?.score})`);
  ok(by('Term 3: Final Media Production')[0]?.weight === 80 && by('Term 3: Final Media Production')[0].subjectId === 'me' && by('Term 3: Final Media Production')[0].category === 'Summative', '0f. Media production 80, category without "- Sem 1"');
  ok(r.length === 13, `0g. ${r.length} results`);
  const mixed = await p.evaluate(t => mwParse('Grades for Physics 1&2 - Eli\nNew SAC\nReviewed Summative Due Sep 2, 2026\n71 %\n' + t), BOOK);
  ok(mixed.length === 14, '0h. bookmark text plus a pasted page in one box both count');
  ok(await p.evaluate(() => mwParse('SOLIS-GRADES 1\n[{bad json').length === 0), '0i. broken bookmark text does not crash');

  // 1. the window: bookmark is ready to copy/drag
  await p.evaluate(() => { if (!TK.open) tkToggle(true); }); await sleep(400);
  await p.click('#trackp [data-mwopen]'); await sleep(600);
  const bk = await p.evaluate(() => ({ href: document.querySelector('#mwImp .mwimp-booklink')?.getAttribute('href') || '', btn: !document.querySelector('#mwImp [data-mw="bookCopy"]').disabled }));
  ok(bk.btn && bk.href.startsWith('javascript:') && !/%0A/.test(bk.href), '1. Copy bookmark button and a one-line javascript: link');
  const code = decodeURIComponent(bk.href.slice(11));
  let parses = true; try { new Function(code); } catch (e) { parses = false; console.log(e.message); }
  ok(parses && /evidenceFeed/.test(code), '1b. the bookmark code is valid JavaScript on one line');

  // 1c. the bookmark run against a fake myWestbourne feed (2 pages, last year's results stop it)
  const fake = await b.newPage();
  await fake.route('https://my.westbourne.vic.edu.au/**', async route => {
    const u = new URL(route.request().url());
    if (u.pathname === '/learning/grades/14392') return route.fulfill({ contentType: 'text/html', body: '<html><body><a href="/learning/grades/14392">Reporting</a></body></html>' });
    const page2 = u.searchParams.get('cursor') === 'P2', page3 = u.searchParams.get('cursor') === 'P3';
    const y = new Date().getFullYear();
    const row = (id, t, m, w, d) => ({ discriminator: 'dueWorkFeedback', date: d + 'T10:00:00+11:00', object: { mark: m, publishedAt: d + 'T10:00:00+11:00', assessment: { id, title: t, dueAt: d + 'T09:00:00+11:00', weight: w, workType: 'Summative - Sem 2', folderName: 'Physics 1&2' } } });
    const body = page3 ? { data: [row(9, 'Never', '1 %', 5, `${y}-01-01`)], metadata: { cursor: { next: null } } }
      : page2 ? { data: [row(3, 'Kinematics SAC', '72 %', 25, `${y}-07-20`), row(4, 'Last year SAC', '50 %', 25, `${y - 1}-10-01`)], metadata: { cursor: { next: 'P3' } } }
        : { data: [row(1, 'Forces SAC', '83 %', 25, `${y}-08-31`), { discriminator: 'news', date: `${y}-08-01`, object: {} }], metadata: { cursor: { next: 'P2' } } };
    route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
  });
  await fake.goto('https://my.westbourne.vic.edu.au/learning/grades/14392');
  await fake.evaluate(() => { window.__c = ''; navigator.clipboard.writeText = async t => { window.__c = t; }; });
  await fake.evaluate(c => eval(c), code); await sleep(800);
  await fake.click('#solisC'); await sleep(200);
  const got = await fake.evaluate(() => ({ c: window.__c, box: document.getElementById('solisGrades').innerText }));
  const rows = JSON.parse(got.c.replace(/^SOLIS-GRADES 1\n/, '') || '[]');
  ok(rows.length === 2 && rows[0].w === 25 && rows[1].n === 'Kinematics SAC' && /Copied/.test(got.box), `1c. bookmark reads every page this year and stops at last year (${rows.length} rows)`);
  await fake.close();

  // 2. paste the bookmark text
  await p.evaluate(t => { const ta = document.querySelector('#mwImp textarea'); ta.value = t; ta.dispatchEvent(new Event('input', { bubbles: true })); }, BOOK); await sleep(700);
  const it = await p.evaluate(() => MWI.items.map(x => ({ n: x.name, on: x.on, have: x.have, fillW: x.fillW, w: x.weight, s: x.subjectId })));
  const f = it.find(x => x.n === 'Forces SAC');
  ok(f && f.fillW && !f.have && f.on, '2. a result already in Solis without a weighting is ticked to add it');
  ok(it.find(x => /PRACTICE SAC/.test(x.n))?.on === false, '2b. formative practice SAC starts unticked');
  ok(await p.evaluate(() => document.querySelectorAll('#mwImp tbody [data-mw="weight"]').length === MWI.items.length && [...document.querySelectorAll('#mwImp thead th')].some(t => /Weight/.test(t.textContent))), '2c. a weighting column');
  // type a weighting into a row
  await p.evaluate(() => { const i = MWI.items.findIndex(x => x.name === 'End of Semester 2 Examinations' && x.subjectId === 'en'); const el = document.querySelector(`#mwImp [data-mw="weight"][data-i="${i}"]`); el.value = '50'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await shot('mw-weights');
  await p.click('#mwImp [data-mw="save"]'); await sleep(400);
  const A = await p.evaluate(() => D.assessments.map(a => ({ t: a.title, s: a.subjectId, w: a.weight, sc: a.score, d: a.date })));
  ok(A.find(a => a.t === 'Forces SAC').w === '25%' && A.filter(a => a.t === 'Forces SAC').length === 1, '3. existing Forces SAC got 25%, no copy made');
  ok(A.find(a => a.t === 'U2 AOS 2 - Marketing a Business 10-Marker')?.w === '17.5%' && A.find(a => a.t === 'Presenting Argument Oral Presentation')?.d === '2026-10-20', '3b. 17.5% saved, exact due date');
  ok(A.find(a => a.t === 'End of Semester 2 Examinations' && a.s === 'en')?.w === '50%', '3c. typed weighting saved');
  ok(A.find(a => a.t === 'End of Semester 2 Examinations' && a.s === 'ph')?.w === '', '3d. exam with no weighting stays blank');

  // 4. weighted averages: Physics 80(25) 83(25) 79(33.3), exam A (84.5 from its letter) counts like an average weighted task
  const g = await p.evaluate(() => { tkS().gper = 'year'; const x = tkGrades().subs.find(s => s.id === 'ph'); return { avg: x.avg, my: myGrades().subs.find(s => s[0] === 'Physics')?.[1] }; });
  const m = (25 + 25 + 33.3) / 3, want = (80 * 25 + 83 * 25 + 79 * 33.3 + 84.5 * m) / (25 + 25 + 33.3 + m);
  ok(Math.abs(g.avg - want) < 0.01 && Math.abs(g.my - Math.round(want * 10) / 10) < 0.01, `4. Physics weighted average ${g.avg.toFixed(2)} (want ${want.toFixed(2)})`);
  const me = await p.evaluate(() => tkGrades().subs.find(s => s.id === 'me').avg);
  const wme = (90 * 80 + 85 * 20 + 90 * 20) / 120; // video essay "A+ · 90%" counts as 90
  ok(Math.abs(me - wme) < 0.01, `4b. Media: 80% production outweighs the 20% SACs (${me.toFixed(2)})`);
  await shot('mw-tile-weighted');

  // 5. import again: nothing left
  await p.click('#trackp [data-mwopen]'); await sleep(300);
  await p.evaluate(t => { const ta = document.querySelector('#mwImp textarea'); ta.value = t; ta.dispatchEvent(new Event('input', { bubbles: true })); }, BOOK); await sleep(600);
  ok(await p.evaluate(() => MWI.items.filter(x => x.on).length === 0), '5. re-import ticks nothing');
  await p.click('#mwImp [data-mw="cancel"]');

  ok(!errs.length, '9. no page errors ' + errs.join(' | '));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
