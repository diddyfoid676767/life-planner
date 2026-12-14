'use strict';
/* Building windows. 2.78 (feedback F2) made each building open a small card window that slides in
   from the right while the island stays in view. 2.84 (feedback round 2, R4 "Tidy island"):
   - The window IS the page now: no More. It's wider (about 40% of the screen), and every tab is
     fully usable right there: tick to-dos, add one, start and stop the study timer, log a workout,
     see every friend, chat and ranking. Rare things sit behind a small ⋯ in the header.
   - Each building keeps its medieval name with a small plain label under it (Notice Board / Today).
   - The Tavern holds the rankings (its own tab) and the housemates' islands you can visit.
   - The Workshop (a new building) holds Build, Roads, Walls, Terraform, Looks, Perks and How it
     works, so the corners of the screen stay clear. B opens it from anywhere.
   Settings are the gear in the top-right corner. The Training hall holds the Practice yard. */

const BW_ICON = { notice: '📜', library: '📚', training: '💪', tavern: '🍺', hall: '🏰', workshop: '🔨' };
const BW_NAME = { notice: 'Notice Board', library: 'Library', training: 'Training hall', tavern: 'Tavern', hall: 'Hall', workshop: 'Workshop' };
// old building ids still land somewhere sensible
const BW_ALIAS = { yard: 'training', today: 'notice', calendar: 'notice', study: 'library', friends: 'tavern', profile: 'hall', build: 'workshop', board: 'tavern', rankings: 'tavern' };

function bwOpen(id, tab) {
  if ((id === 'settings' || id === 'steward' || id === 'lodge') && typeof shellSettings === 'function') { shellSettings(); return; } // 2.83: settings are the corner gear now
  if ((id === 'board' || id === 'rankings') && !tab) tab = 'rank';
  id = BW_ALIAS[id] || id;
  if (id === 'market' || id === 'shop') { if (typeof shopOpen === 'function') shopOpen(tab); return; } // 2.153: the Market opens the Shop page
  if (!BW_NAME[id]) return;
  // 2.113: the Hall is one full-screen page now (profile.js), not a window
  if (id === 'hall') { if (typeof shellRing === 'function') shellRing(false); ui.bw = null; const sec = { tal: 'tal', gear: 'gear', forge: 'gear', look: 'looks' }[tab]; if (sec && typeof hallGo === 'function') { hallGo(sec); return; } view = 'profile'; window.scrollTo(0, 0); render(); return; }
  // 2.127: the Library and the Training hall are one full-screen page each too (rooms.js)
  // 2.131: and so are the Notice Board and the Tavern
  if ((id === 'library' || id === 'training' || id === 'notice' || id === 'tavern') && typeof rmGo === 'function') {
    const v = { library: 'study', training: 'training', notice: 'today', tavern: 'friends' }[id];
    const sec = (v === 'today' ? { today: 'day', cal: 'cal', daily: 'daily', todo: 'todo' } : v === 'friends' ? { friends: 'friends', house: 'house', rank: 'rank', chats: 'chats' } : { study: 'week', sacs: 'sacs', grades: 'grades', work: 'week', ev: 'events', prs: 'prs', gym: 'gym' })[tab];
    if (typeof shellRing === 'function') shellRing(false); ui.bw = null;
    if (sec) { rmGo(v, sec); return; }
    const same = view === v; view = v; window.scrollTo(0, 0); render(); if (!same && typeof sfx === 'function') try { sfx('open'); } catch (e) { } return;
  }
  if ((ui.isTab || 'personal') !== 'personal' && view === 'islands') ui.isTab = 'personal';
  const same = view === 'bw' && ui.bw?.id === id;
  ui.bw = { id, tab: tab || (same ? ui.bw.tab : null), dots: false };
  Object.assign(ui, { hxSel: null, isPanel: null }); view = 'bw'; window.scrollTo(0, 0); render();
  if (!same && typeof sfx === 'function') try { sfx('open'); } catch (e) { }
}

// ---------- small helpers ----------
const bwTry = (f, d) => { try { return f(); } catch (e) { return d; } };
const bwPlain = id => HX_PLAIN[id] || '';

// ---------- what each building holds ----------
// 2.132: only the Workshop is still a window; the Notice Board, Library, Training hall and Tavern
// windows (and the old full pages behind their ⋯ menus) are gone, since each is one page (rooms.js).
// a tab returns { k, v, go, hint, acts: [[label, attrs]], add: { kind, ph }, list: rows (bwHd for a heading), empty, lt, html }
const BW_DEF = {
  // 2.84: the Workshop holds every building and editing tool (workshop.js draws the tiles)
  workshop: () => ({ tabs: [['ws', 'Workshop', () => typeof wsTab === 'function' ? wsTab() : { k: 'Workshop', v: '', list: [] }]], dots: [] }),
};

// ---------- the window ----------
function viewBw() {
  const id = ui.bw?.id; if (!BW_DEF[id]) { view = 'islands'; return ''; }
  const def = BW_DEF[id](), tabs = def.tabs, t = tabs.find(x => x[0] === ui.bw.tab) || tabs[0];
  let c;
  try { c = t[2](); } catch (e) { console.error(e); if (typeof lpReportError === 'function') lpReportError('bw ' + id + ': ' + (e && e.message), e); c = { k: BW_NAME[id], v: 'This part hit a problem', hint: 'The old page under ⋯ still works.', list: [] }; }
  const list = (c.list || []).slice(0, 60), dots = def.dots || [];
  const row = r => r.hd ? `<div class="bw-lt">${r.hd}</div>` : `<div class="bw-it ${r.cls}" ${r.at}>${r.l ? `<span class="bw-l">${r.l}</span>` : ''}<span class="bw-r">${r.r}</span></div>`;
  const add = c.add ? `<form class="bw-add" data-bwadd="${c.add.kind}" autocomplete="off"><input name="text" placeholder="${esc(c.add.ph)}" aria-label="${esc(c.add.ph)}" maxlength="200"><button type="submit">Add</button></form>` : '';
  return `<div class="bw bw-${id}" data-bw-id="${id}">
    <div class="bw-h"><div class="bw-ic">${BW_ICON[id]}</div><div class="bw-tt"><h2>${BW_NAME[id]}</h2>${bwPlain(id) ? `<small>${bwPlain(id)}</small>` : ''}</div>
      <span class="bw-sp"></span>${dots.length ? `<button type="button" class="bw-dots" data-bw="dots" aria-expanded="${!!ui.bw.dots}" title="More pages">⋯</button>` : ''}<button type="button" class="bw-x" data-shell="home" title="Back to your island (Esc)" aria-label="Close">✕</button>
      ${ui.bw.dots && dots.length ? `<div class="bw-dl" role="menu">${dots.map(([l, at, sub]) => `<button type="button" role="menuitem" ${at}>${l}${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>` : ''}</div>
    ${tabs.length > 1 ? `<div class="bw-tabs" role="tablist">${tabs.map(x => `<button type="button" role="tab" data-bw="tab" data-v="${x[0]}" class="${x === t ? 'on' : ''}" aria-selected="${x === t}">${x[1]}</button>`).join('')}</div>` : ''}
    <div class="bw-b" data-ks="bw-${id}-${t[0]}">
      ${c.k || c.v ? `<div class="bw-big"><small>${esc(c.k || '')}</small><b>${esc(c.v || '')}</b>${c.go ? `<button type="button" class="bw-go" ${c.go.at}>${c.go.label}</button>` : ''}${c.hint ? `<span>${c.hint}</span>` : ''}</div>` : ''}
      ${c.acts?.length ? `<div class="bw-acts">${c.acts.map(([l, at]) => `<button type="button" ${at}>${l}</button>`).join('')}</div>` : ''}
      ${add}
      ${list.length ? `${c.lt ? `<div class="bw-lt">${c.lt}</div>` : ''}<div class="bw-list">${list.map(row).join('')}</div>` : c.empty ? `<p class="bw-empty">${c.empty}</p>` : ''}
      ${c.html ? `<div class="bw-html">${c.html}</div>` : ''}
    </div></div>`;
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-bw]');
  if (!el) { if (ui.bw?.dots && view === 'bw' && !e.target.closest('.bw-dl')) { ui.bw.dots = false; render(); } return; }
  const k = el.dataset.bw;
  if (k === 'tab') { ui.bw.tab = el.dataset.v; ui.bw.dots = false; render(); }
  else if (k === 'dots') { ui.bw.dots = !ui.bw.dots; render(); }
});
