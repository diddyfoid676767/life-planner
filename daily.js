'use strict';
/* 2.110 the Daily list: repeating habits (every day, weekdays or chosen days) that tick off each
   day and start fresh the next morning. Each habit can have a reminder time (it uses the same
   reminders as everything else: a toast, a beep and a Windows notification) and keeps a streak:
   how many of its days in a row you've done it. Days it isn't set for don't break the streak,
   and today only counts against it once today is over.
   D.dailies = [{ id, text, dow: [0..6] (0 = Sunday), time: 'HH:MM' or '', done: { 'YYYY-MM-DD': 1 }, created }]
   `done` is keyed by day, so nothing has to be reset and the phone/PC merge keeps both sides' ticks.
   Habits give no Lumen or Ember (only study and training do). 2.111: finishing the whole list for the day gives XP (knight.js). */

const DY_DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // shown Monday first
const dyList = () => (D.dailies = Array.isArray(D.dailies) ? D.dailies : []);
const dyDow = d => parseYmd(d).getDay();
const dyOn = (h, d) => (h.dow || []).includes(dyDow(d)) && (!h.created || d >= h.created);
const dyDone = (h, d) => !!(h.done && h.done[d]);
function dyRepeatLabel(h) {
  const s = [...(h.dow || [])].sort().join('');
  if (s === '0123456') return 'Every day';
  if (s === '12345') return 'Weekdays';
  if (s === '06') return 'Weekends';
  return DY_ORDER.filter(i => (h.dow || []).includes(i)).map(i => DY_DOW[i]).join(', ') || 'No days';
}
// days in a row done, counting only the days it's set for
function dyStreak(h, t = today()) {
  let n = 0, d = t;
  if (dyOn(h, d) && !dyDone(h, d)) d = addDays(d, -1); // not done yet today: today doesn't break it
  for (let i = 0; i < 800; i++, d = addDays(d, -1)) {
    if (h.created && d < h.created) break;
    if (!dyOn(h, d)) continue;
    if (dyDone(h, d)) n++; else break;
  }
  return n;
}
function dyBest(h) {
  let best = 0, run = 0; const days = Object.keys(h.done || {}).sort();
  if (!days.length) return 0;
  for (let d = days[0]; d <= today(); d = addDays(d, 1)) { if (!dyOn(h, d)) continue; if (dyDone(h, d)) best = Math.max(best, ++run); else if (d < today()) run = 0; }
  return best;
}
const dyToday = (t = today()) => dyList().filter(h => dyOn(h, t)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
function dyTick(id, on) {
  const h = dyList().find(x => x.id === id); if (!h) return;
  const t = today(); h.done = h.done || {};
  if (on) h.done[t] = 1; else delete h.done[t];
  // keep about a year of ticks
  const cut = addDays(t, -400); for (const k of Object.keys(h.done)) if (k < cut) delete h.done[k];
  if (typeof knDailyCheck === 'function') try { knDailyCheck(); } catch (e) { } // 2.111: Daily XP
  save(); render();
  if (typeof sfx === 'function') try { sfx(on ? (dyToday().every(x => dyDone(x, t)) ? 'success' : 'pop') : 'undo'); } catch (e) { }
}
function dyAdd(text, dow, time) {
  text = String(text || '').trim().slice(0, 200); if (!text) return null;
  const h = { id: uid(), text, dow: dow && dow.length ? dow : [0, 1, 2, 3, 4, 5, 6], time: time || '', done: {}, created: today() };
  dyList().push(h); save(); render();
  return h;
}

// a row for any list: tick box, name, when, streak
function dyRowHtml(h, t = today(), compact) {
  const done = dyDone(h, t), s = dyStreak(h, t);
  return `<li class="todo-item dy-item ${done ? 'done' : ''}" style="--p:#f59f00">
    <input type="checkbox" data-dy="tick" data-id="${h.id}" ${done ? 'checked' : ''} title="Done today">
    <div class="main"><div class="title">${esc(h.text)}</div>${compact ? '' : `<div class="meta"><span class="tag ktag">${esc(dyRepeatLabel(h))}</span>${h.time ? `⏰ ${esc(fmtTime(h.time))}` : ''}</div>`}</div>
    ${compact && h.time ? `<span class="muted small-text">${esc(fmtTime(h.time))}</span>` : ''}
    <span class="dy-streak ${s ? 'on' : ''}" title="${s} day${s === 1 ? '' : 's'} in a row">🔥 ${s}</span></li>`;
}
// the Daily block at the top of the to-do card
function dyTodayBlock() {
  const t = today(), list = dyToday(t);
  if (!list.length) return dyList().length ? '' : `<div class="dy-empty muted small-text">🔁 Add habits that repeat every day in the <a href="#" data-todo="filter" data-v="daily">Daily</a> list.</div>`;
  const n = list.filter(h => dyDone(h, t)).length;
  return `<div class="tg-head">🔁 Daily <span>${n}/${list.length}</span>${n === list.length ? `<b class="dy-all">All done 🎉${typeof knDailyXpToday === 'function' && knDailyXpToday() ? ` +${knDailyXpToday()} XP` : ''}</b>` : ''}<a href="#" class="dy-manage" data-todo="filter" data-v="daily">Edit</a></div>
    <ul class="todo-list compact dy-list">${list.map(h => dyRowHtml(h, t, true)).join('')}</ul>`;
}
const dyDayBoxes = (sel, pre) => `<span class="dy-days" title="Which days">${DY_ORDER.map(i => `<label class="dy-day"><input type="checkbox" name="${pre}d${i}" ${sel.includes(i) ? 'checked' : ''}><span>${DY_DOW[i][0]}</span></label>`).join('')}</span>`;
function dyPresetSel(name, dow) {
  const s = [...dow].sort().join(''), v = s === '0123456' ? 'all' : s === '12345' ? 'wk' : 'pick';
  return `<select name="${name}" data-dy-rep title="Repeats"><option value="all" ${v === 'all' ? 'selected' : ''}>Every day</option><option value="wk" ${v === 'wk' ? 'selected' : ''}>Weekdays</option><option value="pick" ${v === 'pick' ? 'selected' : ''}>Chosen days</option></select>`;
}
// the Daily filter of the to-do card: add, edit and delete habits
function dyManageHtml() {
  const t = today(), all = dyList().slice().sort((a, b) => (dyOn(b, t) - dyOn(a, t)) || (a.time || '99').localeCompare(b.time || '99'));
  const rows = all.map(h => {
    if (ui.dyEdit === h.id) return `<li class="todo-item editing"><form class="todo-edit dy-form" data-form="dyEdit" data-id="${h.id}">
      <input type="text" name="text" value="${esc(h.text)}" maxlength="200" autocomplete="off">${dyPresetSel('rep', h.dow)}${dyDayBoxes(h.dow, '')}
      <input type="time" name="time" value="${esc(h.time || '')}" title="Remind me at (optional)">
      <button class="btn small primary">Save</button><button type="button" class="btn small" data-dy="cancel">Cancel</button><button type="button" class="iconbtn" data-dy="del" data-id="${h.id}" title="Delete">🗑</button></form></li>`;
    const on = dyOn(h, t), best = dyBest(h);
    return dyRowHtml(h, t).replace('<span class="dy-streak', `${best > 1 ? `<span class="muted small-text" title="Best streak">best ${best}</span>` : ''}${on ? '' : '<span class="tag">Not today</span>'}<button class="iconbtn" data-dy="edit" data-id="${h.id}" title="Edit">✎</button><span class="dy-streak`)
      .replace(`<input type="checkbox" data-dy="tick" data-id="${h.id}"`, `<input type="checkbox" data-dy="tick" data-id="${h.id}" ${on ? '' : 'disabled'}`);
  }).join('');
  return `<form class="todo-add dy-form" data-form="dyAdd">
      <input type="text" name="text" placeholder="＋ Add a daily habit (e.g. Stretch 10 min)" maxlength="200" autocomplete="off">
      ${dyPresetSel('rep', [0, 1, 2, 3, 4, 5, 6])}${dyDayBoxes([0, 1, 2, 3, 4, 5, 6], '')}
      <input type="time" name="time" title="Remind me at (optional)">
      <button class="btn primary">Add</button></form>
    <p class="muted small-text dy-help">Habits tick off for the day and start fresh each morning. Set a time to get a reminder. The 🔥 is your streak: days in a row you've done it (days it's not set for don't count).</p>
    <div class="tscroll">${rows ? `<ul class="todo-list">${rows}</ul>` : '<div class="empty">No daily habits yet. Add one above.</div>'}</div>`;
}
function dyFormDays(f) {
  const rep = f.rep.value;
  if (rep === 'all') return [0, 1, 2, 3, 4, 5, 6];
  if (rep === 'wk') return [1, 2, 3, 4, 5];
  return [0, 1, 2, 3, 4, 5, 6].filter(i => f['d' + i]?.checked);
}

// reminders: called from checkReminders (app.js); fires once at the habit's time on its days if not done yet
function dyReminders(pending, now) {
  const t = today(); let changed = false;
  const nowT = new Date(now).toTimeString().slice(0, 5);
  for (const h of dyToday(t)) {
    if (!h.time || dyDone(h, t) || nowT < h.time) continue;
    const k = `daily|${h.id}|${t}|0`; if (D.fired[k]) continue;
    D.fired[k] = now; changed = true;
    const s = dyStreak(h, t);
    pending.push([h.text, `Daily habit · ${fmtTime(h.time)}${s ? ` · 🔥 ${s}-day streak` : ''}`, `daily|${h.id}|${t}`]);
  }
  return changed;
}

// ---------- events ----------
document.addEventListener('change', e => {
  const el = e.target;
  if (el.matches?.('[data-dy="tick"]')) { dyTick(el.dataset.id, el.checked); return; }
  if (el.matches?.('[data-dy-rep]')) { // picking Every day / Weekdays fills in the day boxes
    const f = el.form, v = el.value; if (v === 'pick') return;
    for (const i of [0, 1, 2, 3, 4, 5, 6]) if (f['d' + i]) f['d' + i].checked = v === 'all' || (i >= 1 && i <= 5);
    return;
  }
  if (el.matches?.('.dy-form .dy-day input')) { const f = el.form; if (f.rep) f.rep.value = 'pick'; }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-dy]'); if (!b || b.dataset.dy === 'tick') return;
  e.preventDefault();
  const a = b.dataset.dy;
  if (a === 'edit') { ui.dyEdit = b.dataset.id; render(); }
  if (a === 'cancel') { ui.dyEdit = null; render(); }
  if (a === 'del') {
    const h = dyList().find(x => x.id === b.dataset.id); if (!h) return;
    D.dailies = dyList().filter(x => x !== h); ui.dyEdit = null; save(); render();
    if (typeof undoToast === 'function') undoToast(`Deleted "${h.text}"`, () => dyList().push(h));
  }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form="dyAdd"], [data-form="dyEdit"]'); if (!f) return;
  e.preventDefault();
  const text = f.text.value.trim(), dow = dyFormDays(f);
  if (!text) return;
  if (!dow.length) { toast('Pick at least one day', 'Choose which days this habit repeats on.'); return; }
  if (f.dataset.form === 'dyAdd') { dyAdd(text, dow, f.time.value); setTimeout(() => document.querySelector('[data-form="dyAdd"] input[name=text]')?.focus(), 0); }
  else { const h = dyList().find(x => x.id === f.dataset.id); if (h) Object.assign(h, { text: text.slice(0, 200), dow, time: f.time.value }); ui.dyEdit = null; save(); render(); }
});
