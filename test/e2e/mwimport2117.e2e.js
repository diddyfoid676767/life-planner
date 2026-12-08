// 2.117 myWestbourne grade import: paste the profile Activity Feed (plain text or with its HTML, which has real dates),
// or a class Grades page; tick and save; re-import skips; letters count as the middle of their band.
// Usage: build the app into DIR/LifePlanner (go build -tags noseed) with DIR/data, then: node test/e2e/mwimport2117.e2e.js DIR [shots dir]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const S = process.argv[2], SH = process.argv[3]; const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const FEED = fs.readFileSync(__dirname + '/fixtures/mw-feed.txt', 'utf8'), CLASS = fs.readFileSync(__dirname + '/fixtures/mw-class.txt', 'utf8');
// the feed as the browser copies it: day headers and review times are <time datetime> elements
function feedHtml(txt) {
  const days = { '18 days ago': '2026-11-20', '20 days ago': '2026-11-18', '21 days ago': '2026-11-17', '22 days ago': '2026-11-16', '24 days ago': '2026-11-14', 'a month ago': '2026-11-05' };
  let cur = '2026-11-20';
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return '<html><body><div class="feed">' + txt.split('\n').map(l => {
    if (days[l]) { cur = days[l]; return `<h4 class="day"><time datetime="${cur}" title="${cur}">${l}</time></h4>`; }
    const m = /^Reviewed by (.+) in (.+) \| (.+)$/.exec(l);
    if (m) return `<p class="meta">Reviewed by <a href="#">${esc(m[1])}</a> in <a href="#">${esc(m[2])}</a> | <time datetime="${cur}T10:00:00+11:00">${m[3]}</time></p>`;
    return l ? `<div>${esc(l)}</div>` : '';
  }).join('\n') + '</div><script>var x = "Reviewed";</script></body></html>';
}
(async () => {
  try { fs.unlinkSync(S + '/data/window.key'); } catch { }
  const app = spawn(S + '/LifePlanner', [], { cwd: S, env: { ...process.env, LP_PORT: '47921' }, stdio: 'ignore' });
  for (let i = 0; i < 40 && !fs.existsSync(S + '/data/window.key'); i++) await sleep(250);
  await sleep(800);
  const b = await chromium.launch({ args: ['--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:47921/?k=' + fs.readFileSync(S + '/data/window.key', 'utf8').trim());
  await p.waitForFunction(() => typeof D === 'object' && D && loaded, null, { timeout: 20000 }); await sleep(1500);
  await p.evaluate(() => {
    document.getElementById('boot')?.remove(); document.getElementById('wizfx')?.remove(); document.getElementById('whatsNew')?.close?.(); try { wiz = null; } catch { } window.celebrate = () => { }; window.confirm = () => true;
    D.settings.setupDone = true;
    D.subjects = [['en', 'English'], ['bm', 'Business Management'], ['mm', 'Maths Methods'], ['ph', 'Physics'], ['bi', 'Biology'], ['me', 'Media']].map(([id, name], i) => ({ id, name, color: ['#e66', '#6a6', '#66e', '#ea4', '#4ae', '#a4e'][i] }));
    D.assessments = [{ id: 'old1', subjectId: 'ph', type: 'SAC', title: 'Energy and Momentum SAC', date: '2026-11-03', time: '', weight: '', score: '', notes: '', done: false, remind: [] }];
    save(); render();
  });
  const shot = async n => { if (SH) await p.screenshot({ path: `${SH}/${n}.png` }); };

  // 0. parsing straight from the plain-text copy
  const r0 = await p.evaluate(t => mwParse(t), FEED);
  const by = n => r0.filter(x => x.name === n);
  ok(r0.length >= 20, `0. the feed paste finds ${r0.length} results`);
  ok(by('Presenting Argument Oral Presentation').length === 1 && by('Presenting Argument Oral Presentation')[0].pct === 65 && by('Presenting Argument Oral Presentation')[0].subjectId === 'en', '0b. 65 % in English, and the copy with no result is dropped');
  ok(by('U2 AOS 2 - Marketing a Business Pitch')[0]?.pct === 76.67 && by('U2 AOS 2 - Marketing a Business Pitch')[0].subjectId === 'bm', '0c. 76.67 % in Business Management');
  const exams = r0.filter(x => x.name === 'End of Semester 2 Examinations');
  ok(exams.find(x => x.subjectId === 'en')?.letter === 'C+' && exams.find(x => x.subjectId === 'mm')?.letter === 'B' && exams.find(x => x.subjectId === 'ph')?.letter === 'A', '0d. exam letters per subject (C+, B, A)');
  ok(exams.find(x => x.subjectId === 'bm')?.status === 'Not Assessed' && exams.find(x => x.subjectId === 'bi')?.status === 'Not Assessed', '0e. "Not Assessed (approved absence)" kept as a status');
  ok(r0.filter(x => x.name === 'Unit 2 - S/N').length === 5 && r0.filter(x => x.name === 'Unit 2 - S/N').every(x => x.status === 'S'), '0f. Unit 2 S/N for 5 subjects');
  ok(by('EPI: Poster').length === 1 && by('U2 AOS 3 - Staffing a Business')[0]?.pct === 87, '0g. a repeat is merged, and a comment right under the % is fine');
  ok(!r0.some(x => /Wellbeing|Report/.test(x.name)), '0h. report and wellbeing entries with no result are skipped');
  ok(r0.find(x => x.class === 'Media 3&4')?.subjectId === 'me', '0i. Media 3&4 matches Media');
  ok(by('Presenting Argument Oral Presentation')[0].approx && by('Presenting Argument Oral Presentation')[0].date === '2026-11-16', `0j. plain text: "22 days ago" gives an approximate date (${by('Presenting Argument Oral Presentation')[0].date})`);
  ok(r0.every(x => /^\d{4}-\d{2}-\d{2}$/.test(x.date)), '0k. every result has a date');

  // 1. the Import button in the Grades tile opens the window
  await p.evaluate(() => { if (!TK.open) tkToggle(true); }); await sleep(400);
  ok(await p.evaluate(() => !!document.querySelector('#trackp [data-mwopen]')), '1. 📥 Import button in the Grades tile');
  await p.click('#trackp [data-mwopen]'); await sleep(300);
  ok(await p.evaluate(() => document.getElementById('mwImp')?.open), '1b. the import window opens');

  // 2. paste with the page's HTML: real dates
  await p.evaluate(([html, txt]) => {
    const ta = document.querySelector('#mwImp textarea'), dt = new DataTransfer(); dt.setData('text/html', html); dt.setData('text/plain', txt);
    ta.focus(); ta.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  }, [feedHtml(FEED), FEED]); await sleep(400);
  const it = await p.evaluate(() => MWI.items.map(x => ({ n: x.name, d: x.date, a: x.approx, s: x.subjectId, on: x.on, have: x.have, sc: x.score })));
  ok(it.length === r0.length, `2. the HTML paste finds the same ${it.length} results`);
  const pres = it.find(x => x.n === 'Presenting Argument Oral Presentation');
  ok(pres && pres.d === '2026-11-16' && !pres.a, `2b. real date from the page (${pres?.d}), not approximate`);
  ok(it.every(x => !x.a), '2c. no date is marked approximate');
  ok(await p.evaluate(() => document.querySelectorAll('#mwImp tbody tr').length) === it.length, '2d. one row each to tick');
  const en = it.find(x => x.n === 'Energy and Momentum SAC');
  ok(en && !en.have && en.on, '2e. a SAC already typed in with no score will get its score filled in');
  await shot('mw-list');

  // 3. save
  const before = await p.evaluate(() => D.assessments.length);
  const nOn = it.filter(x => x.on).length;
  await p.click('#mwImp [data-mw="save"]'); await sleep(400);
  const after = await p.evaluate(() => ({ n: D.assessments.length, open: document.getElementById('mwImp').open, old: D.assessments.find(a => a.id === 'old1'), ex: D.assessments.find(a => a.subjectId === 'en' && a.title === 'End of Semester 2 Examinations') }));
  ok(!after.open && after.n === before + nOn - 1, `3. saved ${nOn} (one filled into the existing SAC): ${before} -> ${after.n}`);
  ok(after.old.score === '80%' && after.old.done, '3b. the existing SAC got 80%');
  ok(after.ex && after.ex.score === 'C+' && after.ex.type === 'Exam' && after.ex.date === '2026-11-20', '3c. exam saved as type Exam, C+ kept as a letter, real date');

  // 4. letters count as the middle of the band, marked ~
  const g = await p.evaluate(() => ({ pct: scorePct('B'), ap: scorePct('A+'), ug: scorePct('UG'), mark: scorePct('B · 73%'), s: scorePct('S'), tile: document.querySelector('#trackp .tk-grades')?.textContent || '' }));
  ok(g.pct === 72 && g.ap === 95 && g.ug === 19.5 && g.mark === 73 && g.s == null, '4. B = 72, A+ = 95, UG = 19.5, a real mark wins, S is not scored');
  ok(/~\d/.test(g.tile) && /middle of the letter/.test(g.tile), '4b. the tile marks averages that include a letter with ~');
  await shot('mw-tile');

  // 5. import again: nothing new
  await p.click('#trackp [data-mwopen]'); await sleep(300);
  await p.evaluate(t => { const ta = document.querySelector('#mwImp textarea'); ta.value = t; ta.dispatchEvent(new Event('input', { bubbles: true })); }, FEED); await sleep(600);
  const again = await p.evaluate(() => ({ on: MWI.items.filter(x => x.on).length, have: MWI.items.filter(x => x.have).length, n: MWI.items.length, btn: document.querySelector('#mwImp [data-mw="save"]').disabled }));
  ok(again.on === 0 && again.btn, `5. re-import: ${again.have} of ${again.n} already in Solis, nothing ticked`);
  await p.click('#mwImp [data-mw="cancel"]');

  // 6. class Grades page: exact due dates, Mark under an exam comment, learning behaviour not ticked
  const c = await p.evaluate(t => mwParse(t), CLASS);
  const cb = n => c.find(x => x.name === n);
  ok(cb('Term 3: Agency and control in the media SAC')?.pct === 85 && cb('Term 3: Agency and control in the media SAC').date === '2026-09-02' && cb('Term 3: Agency and control in the media SAC').subjectId === 'me', '6. class page: 85 % due 2 Sep, Media');
  ok(cb('Trial Examination')?.letter === 'B' && cb('Trial Examination').pct === 73 && cb('Trial Examination').score === 'B · 73%', '6b. Trial exam: B and Mark: 73%');
  ok(cb('Term 3: Final Media Production')?.pct === 90 && cb('Unit 4 - S/N')?.status === 'S', '6c. 90 % production and Unit 4 S');
  ok(!cb('Learning Behaviour Indicator Semester 2') && c.length === 5, `6d. ${c.length} results, the empty learning behaviour line skipped`);
  ok(!c.some(x => /^(A|Grade Average)$/.test(x.name)), '6e. the Grade Average letter is not an assessment');

  // 7. importGrades for other code
  const r7 = await p.evaluate(() => importGrades([{ subject: 'Physics 1&2', name: 'Test import', date: '2026-12-01', pct: 88 }, { subject: 'Nope', name: 'x', date: '2026-12-01', pct: 1 }, { subject: 'Physics', name: 'Test import', date: '2026-12-02', pct: 88 }]));
  ok(r7.added === 1 && r7.skipped === 2, `7. importGrades adds 1, skips an unknown subject and a duplicate (${JSON.stringify(r7)})`);

  // 8. bands are editable
  await p.click('#trackp [data-mwopen]'); await sleep(300);
  await p.evaluate(() => { document.querySelector('#mwImp details').open = true; const i = document.querySelector('#mwImp [data-mwb="B"][data-e="0"]'); i.value = '68'; i.dispatchEvent(new Event('change', { bubbles: true })); });
  ok(await p.evaluate(() => scorePct('B') === 71), '8. change B to 68–74 and B counts as 71');
  await p.evaluate(() => document.querySelector('#mwImp [data-mw="bandsReset"]').click());
  ok(await p.evaluate(() => scorePct('B') === 72), '8b. reset back to 72');
  await p.click('#mwImp [data-mw="cancel"]');

  // 10. 2.118: this year only, and period averages
  const r10 = await p.evaluate(() => importGrades([{ subject: 'Physics', name: 'Old year SAC', date: '2025-10-01', pct: 50 }, { subject: 'Physics', name: 'Sem1 SAC', date: '2026-03-10', pct: 60 }, { subject: 'Physics', name: 'Sem2 SAC', date: '2026-08-10', pct: 80 }]));
  ok(r10.added === 2 && r10.old === 1, `10. last year's result skipped (${JSON.stringify(r10)})`);
  await p.evaluate(() => { mwOpen(); mwRead('Grades for Physics 1&2 - Eli\nOld SAC\nReviewed Summative Due Sep 2, 2025\n70 %\nNew SAC\nReviewed Summative Due Sep 2, 2026\n71 %'); });
  ok(await p.evaluate(() => MWI.old === 1 && MWI.items.length === 1 && /Skipped 1 result from earlier years/.test(document.getElementById('mwImp').textContent)), '10b. preview skips the 2025 result and says so');
  await p.evaluate(() => document.getElementById('mwImp').close());
  const g1 = await p.evaluate(() => { const o = {}; for (const k of ['year', 's1', 's2', 't1', 't3']) { tkS().gper = k; const g = tkGrades(); o[k] = g.subs.find(x => x.id === 'ph')?.avg ?? null; } tkS().gper = 'year'; return o; });
  ok(g1.s1 === 60 && g1.s2 > 60 && g1.t1 === 60 && g1.t3 === 80, `10c. Physics by period ${JSON.stringify(g1)}`);
  await p.evaluate(() => { tkS().gper = 's1'; tkDraw(); }); await sleep(200);
  ok(await p.evaluate(() => !!document.querySelector('#trackp [data-tkc="gper"]') && /60\.0%/.test(document.querySelector('#trackp .tk-grades').textContent)), '10d. Grades tile has the period picker and shows Semester 1');
  await shot('grades-period');
  await p.evaluate(() => { tkS().gper = 'custom'; tkS().gfrom = '2026-08-01'; tkS().gto = '2026-08-31'; tkDraw(); });
  ok(await p.evaluate(() => tkGrades().subs.length === 1 && Math.round(tkGrades().subs[0].avg) === 80 && !!document.querySelector('#trackp [data-tkc="gfrom"]')), '10e. custom dates');
  await p.evaluate(() => { tkS().gper = 'year'; tkDraw(); });

  ok(!errs.length, '9. no page errors ' + errs.join(' | '));
  await b.close(); app.kill();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
