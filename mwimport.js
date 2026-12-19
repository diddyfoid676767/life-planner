/* ---------- myWestbourne grade import (2.117) ----------
   No extension and no login: in myWestbourne you copy a page (Ctrl+A, Ctrl+C) and paste it here.
   Main path: your profile's Activity Feed (every class on one page, dates are relative so they are
   approximate). Fallback: a class's own Grades page (exact due dates). Pasting several pages into
   the same box works too.
   - mwParse(text) -> [{ subject, subjectId, name, category, date, approx, score, pct, letter, status }]
   - importGrades(items) -> { added, updated, skipped }: the one function other code calls to save results.
   Letters and S/N are kept as they are. scorePct() (social2.js) turns a letter-only score into the middle
   of its band (gradeBands(), editable here, saved in D.settings.gradeBands) and gradeEst() says so. */

const GRADE_BANDS = [['A+', 90, 100], ['A', 80, 89], ['B+', 75, 79], ['B', 70, 74], ['C+', 65, 69], ['C', 60, 64], ['D+', 55, 59], ['D', 50, 54], ['E', 40, 49], ['UG', 0, 39]];
function gradeBands() {
  const o = (typeof D === 'object' && D && D.settings && D.settings.gradeBands) || {};
  return GRADE_BANDS.map(([l, lo, hi]) => { const x = o[l]; return Array.isArray(x) && x.length === 2 && isFinite(x[0]) && isFinite(x[1]) ? [l, +x[0], +x[1]] : [l, lo, hi]; });
}
const MW_LETTER = /^(A\+|A|B\+|B|C\+|C|D\+|D|E|UG)$/i;
// a score that is only a letter -> the middle of its band, else null
function letterPct(s) {
  const m = MW_LETTER.exec(String(s || '').trim()); if (!m) return null;
  const b = gradeBands().find(x => x[0] === m[1].toUpperCase()); return b ? (b[1] + b[2]) / 2 : null;
}
// true when a score's % was estimated from a letter (no real % or mark in it)
const gradeEst = s => letterPct(s) != null;

// ---------- parsing ----------
// The two page layouts (from real copies, Dec 2026):
// Activity Feed: ["18 days ago"] / name / "Reviewed by <teacher> in <class> | 8:26pm" / [result] / [comment…] / "View assessment details"
//   The "… ago" line only shows when it changes, so entries without one share the last one.
// Class Grades page: "Grades for <class> - <name>" … name / "Reviewed <category> Due Sep 2, 2026" / [result] / [comment…] / ["Mark: 73%"]
const MW_STATUS = [[/^s$|^satisfactory$/i, 'S'], [/^n$|^not satisfactory$|^unsatisfactory$/i, 'N'], [/^not assessed\b/i, 'Not Assessed'], [/^absent\b/i, 'Absent'], [/^not submitted\b|^non[- ]submission\b/i, 'Not Submitted'], [/^exempt/i, 'Exempt']];
const MW_MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const mwPad = n => String(n).padStart(2, '0');
const mwYmd = d => `${d.getFullYear()}-${mwPad(d.getMonth() + 1)}-${mwPad(d.getDate())}`;
function mwNow() { const t = typeof today === 'function' ? today() : mwYmd(new Date()); const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d); }
// "Sep 2, 2026", "2 Sep 2026", "02/09/2026", "2026-09-02" -> 'YYYY-MM-DD' or ''
function mwDate(s) {
  s = String(s || ''); let m, y = 0, mo = 0, d = 0;
  const mon = w => MW_MON[String(w).slice(0, 3).toLowerCase()] || 0;
  if ((m = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(s))) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/.exec(s))) [d, mo, y] = [+m[1], +m[2], +m[3] < 100 ? 2000 + +m[3] : +m[3]];
  else if ((m = /\b([A-Za-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?,? ?(\d{4})?\b/.exec(s)) && mon(m[1])) [mo, d, y] = [mon(m[1]), +m[2], +(m[3] || 0)];
  else if ((m = /\b(\d{1,2})(?:st|nd|rd|th)? ([A-Za-z]{3,9})\.?,? ?(\d{4})?\b/.exec(s)) && mon(m[2])) [d, mo, y] = [+m[1], mon(m[2]), +(m[3] || 0)];
  if (!(mo >= 1 && mo <= 12 && d >= 1 && d <= 31)) return '';
  if (!y) { const n = mwNow(); y = n.getFullYear(); if (new Date(y, mo - 1, d) - n > 60 * 864e5) y--; }
  return `${y}-${mwPad(mo)}-${mwPad(d)}`;
}
// "22 days ago", "a month ago", "yesterday", "3 hours ago" -> approximate 'YYYY-MM-DD' or ''
function mwRelDate(s) {
  s = String(s || '').trim().toLowerCase(); const n = mwNow();
  if (s.length > 30) return '';
  if (/^(just now|today|a few seconds ago|(\d+|a|an) (second|minute|hour)s? ago)$/.test(s)) return mwYmd(n);
  if (s === 'yesterday') { n.setDate(n.getDate() - 1); return mwYmd(n); }
  const m = /^(?:about |over |almost )?(\d+|an?) (day|week|month|year)s? ago$/.exec(s); if (!m) return '';
  const k = /^\d+$/.test(m[1]) ? +m[1] : 1, u = m[2];
  if (u === 'day') n.setDate(n.getDate() - k); else if (u === 'week') n.setDate(n.getDate() - 7 * k);
  else if (u === 'month') n.setMonth(n.getMonth() - k); else n.setFullYear(n.getFullYear() - k);
  return mwYmd(n);
}
// a result line -> { pct, frac, letter, status } or null
function mwResult(line) {
  const s = String(line || '').replace(/\s+/g, ' ').trim(); let m;
  if ((m = /^(?:(?:mark|result|score)\s*:?\s*)?(\d{1,3}(?:\.\d+)?) ?%$/i.exec(s)) && +m[1] <= 100) return { pct: +m[1] };
  if ((m = /^(?:(?:mark|result|score)\s*:?\s*)?(\d+(?:\.\d+)?) ?(?:\/|out of) ?(\d+(?:\.\d+)?)$/i.exec(s)) && +m[2] > 0 && +m[1] <= +m[2]) return { frac: `${+m[1]}/${+m[2]}`, pct: Math.round(+m[1] / +m[2] * 1000) / 10 };
  if ((m = /^(?:grade\s*:?\s*)?(A\+|A|B\+|B|C\+|C|D\+|D|E|UG)$/i.exec(s))) return { letter: m[1].toUpperCase() };
  for (const [re, v] of MW_STATUS) if (re.test(s)) return { status: v };
  return null;
}
// "Mark: 73%" further down an entry (under the comment)
function mwMark(line) { const m = /^(?:mark|result|score)\s*:\s*(\d{1,3}(?:\.\d+)?) ?%$/i.exec(String(line || '').trim()); return m && +m[1] <= 100 ? +m[1] : null; }
const mwNorm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
// which of my subjects a myWestbourne class name is ('' if none): "Mathematical Methods 1&2 (11MAM1F)"
function mwSubject(cls) {
  const s = String(cls || '').replace(/\([^)]*\)/g, '').trim(); if (!s || typeof D !== 'object' || !D?.subjects) return '';
  const base = mwNorm(s.replace(/\b\d\s*(&|and|-)\s*\d\b.*$/, '').replace(/\bunits?\b.*$/i, '')), full = mwNorm(s);
  let best = '', bl = 0;
  for (const x of D.subjects) {
    const k = mwNorm(x.name).replace(/units?\d+.*$/, '').replace(/\d+$/, '');
    if (k.length >= 3 && (full.includes(k) || (base.length >= 4 && k.includes(base))) && k.length > bl) { best = x.id; bl = k.length; }
  }
  if (best) return best;
  if (typeof tkSubjKey === 'function') { const key = tkSubjKey(s); if (key) { const x = D.subjects.find(x => tkSubjKey(x.name) === key); if (x) return x.id; } }
  return '';
}
const mwClass = c => String(c || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
function mwLines(text) {
  return String(text || '').replace(/\r/g, '').split('\n').map(x => x.replace(/ /g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
}
// HTML from the clipboard -> lines, with each <time datetime="…"> kept as " @2026-11-20T20:26:32+11:00"
// (the feed only shows "18 days ago" as text, but the real date is in the page)
const MW_BLOCK = /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|BR|DD|DIV|DL|DT|FIELDSET|FIGCAPTION|FIGURE|FOOTER|FORM|H[1-6]|HEADER|HR|LI|MAIN|NAV|OL|P|PRE|SECTION|TABLE|TBODY|TD|TH|THEAD|TR|UL|BUTTON|LABEL|OPTION|SELECT)$/;
function mwHtmlText(html) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html'), out = [];
  const walk = n => {
    if (n.nodeType === 3) { out.push(n.nodeValue); return; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|NOSCRIPT|SVG|TEMPLATE|HEAD|IMG)$/i.test(n.tagName)) return;
    const blk = MW_BLOCK.test(n.tagName.toUpperCase());
    if (blk) out.push('\n');
    if (n.tagName.toUpperCase() === 'TIME' && n.getAttribute('datetime')) { out.push(n.textContent + ' @' + n.getAttribute('datetime').trim() + ' '); return; }
    for (const c of n.childNodes) walk(c);
    if (blk) out.push('\n');
  };
  walk(doc.body || doc.documentElement);
  return out.join('').replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
const MW_DT = / ?@(\d{4}-\d{2}-\d{2})(?:T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?/;
const mwDt = l => (MW_DT.exec(l) || [])[1] || '';
const mwNoDt = l => String(l || '').replace(new RegExp(MW_DT.source, 'g'), '').trim();
const MW_FEED = /^Reviewed by (.+?) in (.+?)(?: \| .*)?$/i, MW_DUE = /^Reviewed\b(.*?)\bDue\b(.+)$/i, MW_FOR = /^Grades for (.+?)(?: - [^-]+)?$/i;

// 2.120: the "Solis grades" bookmark (web/mwbook.txt) reads myWestbourne's own feed data and copies
// "SOLIS-GRADES 1" + JSON: [{ c: class, n: name, k: work type, d: due date, p: marked date, m: result, w: weighting, id }]
// It has every result with its exact due date and the weighting the teacher set (25 = 25% of that semester's coursework).
const MW_BOOK = /SOLIS-GRADES 1\s*(\[[\s\S]*\])/;
function mwBookItems(text) {
  const m = MW_BOOK.exec(String(text || '')); if (!m) return null;
  let rows; try { rows = JSON.parse(m[1]); } catch (e) { return null; }
  if (!Array.isArray(rows)) return null;
  const out = [];
  for (const r of rows) {
    if (!r || typeof r !== 'object' || !String(r.n || '').trim()) continue;
    const res = mwResult(String(r.m || '')); if (!res) continue;
    const date = mwDate(r.d) || mwDate(r.p); if (!date) continue;
    const w = +r.w > 0 && +r.w <= 100 ? Math.round(+r.w * 100) / 100 : '';
    const it = { name: String(r.n).trim(), class: mwClass(r.c), category: String(r.k || '').replace(/\s*-\s*Sem \d\s*$/i, '').trim(), date, approx: false, weight: w, ...res };
    if (r.id != null) it.mwId = String(r.id);
    it.subjectId = mwSubject(it.class);
    out.push(mwItem(it));
  }
  return out;
}

function mwParse(text) {
  const book = mwBookItems(text); if (book) text = String(text).replace(MW_BOOK, '');
  const L = mwLines(text), out = book || [], now = typeof today === 'function' ? today() : mwYmd(new Date());
  let rel = '', relExact = false, cls = '';
  const isHead = i => MW_FEED.test(mwNoDt(L[i])) || MW_DUE.test(mwNoDt(L[i]));
  for (let i = 0; i < L.length; i++) {
    const dt = mwDt(L[i]), l = mwNoDt(L[i]), rd = mwRelDate(l); let m;
    if (rd) { rel = dt || rd; relExact = !!dt; continue; }
    if ((m = MW_FOR.exec(l))) { cls = mwClass(m[1]); continue; }
    const f = MW_FEED.exec(l), c = !f && MW_DUE.exec(l);
    if (!f && !c) continue;
    const name = mwNoDt(L[i - 1]); if (!name || i === 0 || mwRelDate(name) || isHead(i - 1)) continue;
    const it = { name, class: f ? mwClass(f[2]) : cls, category: f ? '' : c[1].replace(/\s*-\s*Sem \d\s*$/i, '').trim() };
    if (f) { it.date = dt || rel || now; it.approx = !dt && !relExact; } else { it.date = mwDate(c[2]) || rel || now; it.approx = !mwDate(c[2]); }
    const r = mwResult(mwNoDt(L[i + 1])) || {};
    Object.assign(it, r);
    // a real mark further down (class pages put "Mark: 73%" under the exam comment)
    for (let j = i + 2; j < L.length && !isHead(j + 1) && !isHead(j) && !/^View assessment details$/i.test(L[j - 1]); j++) { const p = mwMark(L[j]); if (p != null && it.pct == null) { it.pct = p; break; } }
    if (it.pct == null && !it.letter && !it.status) continue; // reports and comments with no result
    it.subjectId = mwSubject(it.class);
    out.push(mwItem(it));
  }
  // the same assessment twice in one paste (re-marked, or feed + class page): keep the newest, fill gaps from the rest
  const seen = new Map();
  for (const it of out) {
    const k = mwNorm(it.class) + '|' + mwNorm(it.name), o = seen.get(k);
    if (!o) { seen.set(k, it); continue; }
    if (o.approx && !it.approx) { o.date = it.date; o.approx = false; }
    if (o.pct == null && it.pct != null) { o.pct = it.pct; o.frac = it.frac; }
    if (!o.letter && it.letter) o.letter = it.letter;
    if (!o.category && it.category) o.category = it.category;
    if (!o.weight && it.weight) o.weight = it.weight;
    if (o.status && (o.pct != null || o.letter)) delete o.status;
    mwItem(o);
  }
  return [...seen.values()];
}
function mwScore(r) {
  const p = r.frac || (r.pct != null ? `${r.pct}%` : '');
  if (r.letter && p) return `${r.letter} · ${p}`;
  return p || r.letter || r.status || '';
}
function mwItem(r) { r.score = mwScore(r); return r; }
const mwType = (c, n) => /exam/i.test((c || '') + ' ' + (n || '')) ? 'Exam' : /exam/i.test(c || '') ? 'Exam' : /summative|sac/i.test(c || '') ? 'SAC' : /assign|coursework/i.test(c || '') ? 'Assignment' : /test/i.test(c || '') ? 'Test' : c ? 'Other' : 'SAC';
// learning behaviour and the coursework summary grade are not results to average
// (and formative practice tasks don't count at school, so they start unticked too)
const mwSkipCat = c => /learning behaviou?r|coursework grade|formative/i.test(c || '');
// a weighting as Solis stores it: 25 -> "25%", '' when there is none
const mwW = w => { const n = parseFloat(String(w ?? '').replace(',', '.')); return n > 0 && n <= 100 ? `${Math.round(n * 100) / 100}%` : ''; };

// the existing assessment an item matches: same subject and name, within 4 months (the feed's date is when it was marked,\n// a class page's is the due date, and you may have typed a different one)
function mwFind(it) {
  const n = mwNorm(it.name || it.title);
  return D.assessments.find(a => a.subjectId === it.subjectId && mwNorm(a.title) === n && Math.abs(new Date(a.date) - new Date(it.date)) < 120 * 864e5);
}

// ---------- the one import function ----------
// items: [{ subjectId (or subject: a name), name, category, date 'YYYY-MM-DD', approx, score, or pct/letter/status/frac }]
function importGrades(items) {
  const res = { added: 0, updated: 0, skipped: 0 };
  for (const raw of items || []) {
    const it = { ...raw };
    if (!it.subjectId && it.subject) it.subjectId = mwSubject(it.subject);
    if (!it.score) it.score = mwScore(it);
    if (!String(it.date || '').startsWith(today().slice(0, 4))) { res.skipped++; res.old = (res.old || 0) + 1; continue; } // this year's results only
    if (!it.subjectId || !D.subjects.some(s => s.id === it.subjectId) || !String(it.name || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(it.date || '')) { res.skipped++; continue; }
    const ex = mwFind(it);
    if (ex) {
      // fill in a result or a real date we didn't have; never overwrite what's there
      let ch = false;
      if (!ex.score && it.score) { ex.score = it.score; ex.done = true; ch = true; }
      if (ex.mwApprox && !it.approx && it.date) { ex.date = it.date; delete ex.mwApprox; ch = true; }
      if (!String(ex.weight || '').trim() && mwW(it.weight)) { ex.weight = mwW(it.weight); ch = true; }
      ch ? res.updated++ : res.skipped++; continue;
    }
    const a = { id: uid(), subjectId: it.subjectId, type: mwType(it.category, it.name), title: String(it.name).trim().slice(0, 200), date: it.date, time: '', weight: mwW(it.weight), score: it.score || '',
      notes: ['From myWestbourne', it.category, it.approx ? 'date approximate' : ''].filter(Boolean).join(' · '), done: !!it.score || it.date <= today(), remind: it.score || it.date <= today() ? [] : (D.settings.remind?.assessment || []), src: 'mw' };
    if (it.approx) a.mwApprox = 1;
    D.assessments.push(a); res.added++;
  }
  if (res.added || res.updated) { save(); if (typeof render === 'function') render(); }
  return res;
}

// ---------- the import window ----------
const MWI = { items: [], text: '' };
// the bookmark's code as a javascript: link (kept in mwbook.txt so the release scrambler leaves it readable)
async function mwBookUrl() {
  if (MWI.book) return MWI.book;
  try { const t = await (await fetch('mwbook.txt', { cache: 'no-store' })).text(); if (/SOLIS-GRADES/.test(t)) MWI.book = 'javascript:' + encodeURIComponent(t.split('\n').map(x => x.trim()).join('')); } catch (e) { }
  return MWI.book || '';
}
function mwDlg() {
  let d = document.getElementById('mwImp');
  if (!d) { d = document.createElement('dialog'); d.id = 'mwImp'; d.className = 'mwimp'; document.body.appendChild(d); }
  return d;
}
function mwOpen() {
  if (!D.subjects.length) { toast('Add your subjects first', 'Then results can be sorted into them.'); return; }
  MWI.items = []; MWI.text = ''; MWI.old = 0; MWI.bands = false;
  const d = mwDlg(); mwDraw(); d.showModal();
  if (!MWI.book) mwBookUrl().then(u => { if (u && mwDlg().open) mwDraw(); });
  setTimeout(() => d.querySelector('textarea')?.focus(), 0);
}
function mwDraw() {
  const d = mwDlg(), its = MWI.items, opts = sel => `<option value="">Pick subject…</option>${D.subjects.map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}`;
  const n = its.filter(x => x.on).length;
  const rows = its.map((x, i) => {
    const est = x.pct == null && x.letter ? letterPct(x.letter) : null;
    return `<tr class="${x.have ? 'have' : ''}"><td><input type="checkbox" data-mw="on" data-i="${i}" ${x.on ? 'checked' : ''} ${x.have ? 'disabled' : ''}></td>
      <td><select data-mw="subjectId" data-i="${i}">${opts(x.subjectId)}</select></td>
      <td><input data-mw="name" data-i="${i}" value="${esc(x.name)}">${x.category ? `<small>${esc(x.category)}</small>` : ''}</td>
      <td><input type="date" data-mw="date" data-i="${i}" value="${esc(x.date)}">${x.approx ? '<small title="The feed only says how long ago, so this date is close, not exact">about</small>' : ''}</td>
      <td><input data-mw="score" data-i="${i}" value="${esc(x.score)}" size="9">${est != null ? `<small>~${est}%, estimated from letter</small>` : ''}${x.have ? '<small>already in Solis</small>' : x.fillW ? '<small>adds weighting</small>' : ''}</td>
      <td><input data-mw="weight" data-i="${i}" value="${esc(x.weight ?? '')}" size="4" placeholder="–" title="Weighting: how much this counts towards the subject's average (25 = 25%)"></td></tr>`;
  }).join('');
  const bands = gradeBands();
  d.innerHTML = `<form method="dialog" class="mwimp-f">
    <h2>📥 Import grades from myWestbourne</h2>
    <div class="mwimp-way"><b>Quickest, with weightings</b>
    <ol class="mwimp-steps"><li>In myWestbourne, click your <b>☀️ Solis grades</b> bookmark, press <b>Copy</b>, then click the box below and press <kbd>Ctrl</kbd>+<kbd>V</kbd>.</li></ol>
    <details class="mwimp-book"><summary>No bookmark yet? Make it once</summary>
      <ol class="mwimp-steps"><li>Press <button type="button" class="btn small" data-mw="bookCopy" ${MWI.book ? '' : 'disabled'}>📋 Copy bookmark</button>${MWI.book ? ` or drag <a class="mwimp-booklink" href="${esc(MWI.book)}" data-mw="bookLink" title="Drag me to your bookmarks bar">☀️ Solis grades</a> to your bookmarks bar` : ''}.</li>
      <li>In your browser, right-click the bookmarks bar (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> shows it) and pick <b>Add page</b> (Edge: <b>Add favourite</b>).</li>
      <li>Name it <b>Solis grades</b>, click in the URL box, press <kbd>Ctrl</kbd>+<kbd>V</kbd>, and save.</li></ol>
      <p class="tk-note">It only reads your own results while you're signed in to myWestbourne, and nothing is sent anywhere except your clipboard.</p></details></div>
    <details class="mwimp-way" ${MWI.text && !/SOLIS-GRADES/.test(MWI.text) ? 'open' : ''}><summary><b>No bookmarks allowed? Copy the page instead</b> (no weightings)</summary>
    <ol class="mwimp-steps"><li>In myWestbourne, open your <b>profile</b> and press <b>Load more</b> at the bottom until it stops.</li><li>Press <kbd>Ctrl</kbd>+<kbd>A</kbd> then <kbd>Ctrl</kbd>+<kbd>C</kbd>, then paste below. You can type each weighting in the list.</li></ol></details>
    <textarea data-mw="text" placeholder="Paste here (Ctrl+V)">${esc(MWI.text)}</textarea>
    ${MWI.old ? `<p class="tk-note">Skipped ${MWI.old} result${MWI.old === 1 ? '' : 's'} from earlier years. Only ${today().slice(0, 4)} is imported.</p>` : ''}
    ${MWI.text && !its.length ? '<p class="tk-note">No results found for this year in that. Make sure you copied the whole page (Ctrl+A first).</p>' : ''}
    ${its.length ? `<p class="tk-note">Found ${its.length} result${its.length === 1 ? '' : 's'}${its.some(x => x.have) ? `, ${its.filter(x => x.have).length} already in Solis` : ''}. Untick any you don't want and fix anything that looks wrong.${its.some(x => x.approx) ? ' Dates marked "about" come from "22 days ago" style times, so they are close, not exact.' : ''}</p>
      <div class="mwimp-list"><table><thead><tr><th></th><th>Subject</th><th>Assessment</th><th>Date</th><th>Result</th><th title="How much it counts towards the subject average">Weight %</th></tr></thead><tbody>${rows}</tbody></table></div>` : ''}
    <details class="mwimp-bands" ${MWI.bands ? 'open' : ''}><summary>Letter grades as percentages</summary>
      <p class="tk-note">When only a letter is shown, Solis uses the middle of its band for averages. A real percentage always wins.</p>
      <div class="mwimp-bg">${bands.map(([l, lo, hi]) => `<label><b>${l}</b><input type="number" min="0" max="100" value="${lo}" data-mwb="${l}" data-e="0">–<input type="number" min="0" max="100" value="${hi}" data-mwb="${l}" data-e="1"><small>~${(lo + hi) / 2}</small></label>`).join('')}</div>
      <button type="button" class="btn small" data-mw="bandsReset">Reset to school bands</button></details>
    <div class="modal-actions"><button type="button" class="btn" data-mw="cancel">Cancel</button><button type="button" class="btn primary" data-mw="save" ${n ? '' : 'disabled'}>Save ${n || ''} result${n === 1 ? '' : 's'}</button></div></form>`;
}
function mwRead(text) {
  MWI.text = text;
  const all = mwParse(text), yr = today().slice(0, 4); MWI.old = all.filter(x => !String(x.date || '').startsWith(yr)).length;
  MWI.items = all.filter(x => String(x.date || '').startsWith(yr)).map(x => {
    const ex = x.subjectId && mwFind(x), fillW = !!(ex && !String(ex.weight || '').trim() && mwW(x.weight));
    const have = !!(ex && (ex.score || !x.score) && !fillW);
    return { ...x, have, fillW, on: !have && !!x.score && (fillW || !mwSkipCat(x.category)) && !!x.subjectId };
  });
  mwDraw();
}
// a Ctrl+C from the browser also carries the page's HTML, which has the real dates: use it when it's there
document.addEventListener('paste', e => {
  const el = e.target; if (el?.dataset?.mw !== 'text' || !el.closest?.('#mwImp')) return;
  const html = e.clipboardData?.getData('text/html'); if (!html || !/Reviewed/i.test(html)) return;
  let t = ''; try { t = mwHtmlText(html); } catch (err) { console.error(err); return; }
  if (!t) return;
  e.preventDefault();
  const v = el.value, a = el.selectionStart ?? v.length, b = el.selectionEnd ?? v.length;
  clearTimeout(MWI.t); mwRead(v.slice(0, a) + (a && v[a - 1] !== '\n' ? '\n' : '') + t + '\n' + v.slice(b));
});
document.addEventListener('input', e => {
  const el = e.target; if (!el.closest?.('#mwImp')) return;
  if (el.dataset.mw === 'text') { clearTimeout(MWI.t); MWI.t = setTimeout(() => { const pos = el.selectionStart; mwRead(el.value); const t = mwDlg().querySelector('textarea'); t.focus(); t.setSelectionRange(pos, pos); }, 250); return; }
  const it = MWI.items[+el.dataset.i]; if (it && ['name', 'score', 'date', 'weight'].includes(el.dataset.mw)) { it[el.dataset.mw] = el.value; if (el.dataset.mw === 'date') it.approx = false; }
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.closest?.('#mwImp')) return;
  if (el.dataset.mwb) {
    const b = D.settings.gradeBands = D.settings.gradeBands || {}, cur = gradeBands().find(x => x[0] === el.dataset.mwb);
    const v = Math.max(0, Math.min(100, +el.value || 0)), pair = [cur[1], cur[2]]; pair[+el.dataset.e] = v; b[el.dataset.mwb] = pair.sort((a, c) => a - c);
    MWI.bands = true; save(); mwDraw(); return;
  }
  const it = MWI.items[+el.dataset.i]; if (!it) return;
  if (el.dataset.mw === 'on') it.on = el.checked;
  if (el.dataset.mw === 'subjectId') { it.subjectId = el.value; if (el.value && it.score && !it.have) it.on = true; if (!el.value) it.on = false; }
  mwDraw();
});
document.addEventListener('click', e => {
  const el = e.target.closest?.('#mwImp [data-mw]'), open = e.target.closest?.('[data-mwopen]');
  if (open) { mwOpen(); return; }
  if (!el) return;
  const k = el.dataset.mw;
  if (k === 'cancel') { mwDlg().close(); return; }
  if (k === 'bookLink') { e.preventDefault(); toast('Drag it to your bookmarks bar', 'Or press Copy bookmark. It only works on myWestbourne.'); return; }
  if (k === 'bookCopy') {
    mwBookUrl().then(u => u && navigator.clipboard.writeText(u)).then(() => toast('📋 Bookmark copied', 'Now add a bookmark in your browser and paste this as its URL.'), () => toast("Couldn't copy", 'Your browser blocked the clipboard.', { cls: 'danger' }));
    return;
  }
  if (k === 'bandsReset') { delete D.settings.gradeBands; MWI.bands = true; save(); mwDraw(); return; }
  if (k === 'save') {
    const pick = MWI.items.filter(x => x.on), miss = pick.filter(x => !x.subjectId).length;
    if (miss) { toast(`Pick a subject for ${miss} result${miss === 1 ? '' : 's'}`, 'Or untick them.'); return; }
    const r = importGrades(pick.map(x => { x.score = String(x.score || '').trim(); return x; }));
    mwDlg().close();
    toast(`🎓 ${r.added} result${r.added === 1 ? '' : 's'} imported`, [r.updated && `${r.updated} updated`, r.skipped && `${r.skipped} already there`].filter(Boolean).join(', ') || 'They count in your Grades averages now.');
  }
});
