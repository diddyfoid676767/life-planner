'use strict';
/* 2.141 One Build mode (Eli, 9 Dec: "just one build mode, and when you hover on a hex it shows a list of
   options you can do there").
   - B, the 🔨 Build button by Menu, the Workshop building and the house menu all open the same Build mode,
     on your own island or (for the house's builders) the house island. It replaces the Workshop window and
     the separate Roads / Walls / Terraform / Shape the land modes.
   - Hover a hex: a small menu next to it lists everything you can do there, with prices. It's see-through
     to the mouse so it never gets in the way of the hexes behind it; click the hex to pin it (then its
     options can be clicked), or press 1 to 9 to do an option straight away. The options reuse the buttons the old popups had
     (data-hx / data-hi), so the rules and prices are the same as before.
   - "Build here…" and "Decor here…" open the Build tray, and the card you pick goes straight onto that hex.
   - A dock along the bottom keeps the drag tools (roads, walls, gates, terrain, remove) for doing lots at
     once, plus Undo, More (perks, looks, view, help) and Exit (Esc). */

const BM = { k: null, pin: null, t: 0, hide: 0, over: false, hist: [] }; // hist: one-hex roads, walls and terrain, newest last (Undo)
const bmTab = () => (typeof view !== 'undefined' && view === 'islands') ? (ui.isTab || 'personal') : '';
const bmHouse = () => bmTab() === 'house';
// where Build mode can be on right now ('' = nowhere)
function bmWhere() {
  const t = bmTab();
  if (t === 'personal') return ui.hxVisit || (typeof shell2D === 'function' && shell2D()) ? '' : 'personal';
  if (t === 'house') return HI.doc && typeof hhCanEdit === 'function' && hhCanEdit() && !(typeof SG_VIS !== 'undefined' && SG_VIS?.home) && !ui.sgRun && !(typeof shell2D === 'function' && shell2D()) ? 'house' : '';
  return '';
}
const bmOn = () => !!ui.bm && ui.bm === bmWhere();

function bmStart(where) {
  if (!where) {
    if (bmTab() === 'house') { toast('Only the house\'s builders can build here', 'The Champion, Architect or Warlord build on the house island. Your own island is always yours.'); return; }
    view = 'islands'; ui.isTab = 'personal'; ui.hxVisit = null; if (typeof HX3 === 'object') HX3.sig = ''; where = 'personal';
  }
  if (ui.hxP && typeof hxCancel === 'function') hxCancel();
  Object.assign(ui, { bm: where, isPanel: null, hxSel: null, isSel: null, bmAt: null, bmMore: false, hiMenu: null });
  if (typeof shellRing === 'function') shellRing(false);
  bmUnpin(); window.scrollTo(0, 0);
  if (typeof sfx === 'function') try { sfx('open'); } catch (e) { }
  render();
}
function bmStop() {
  if (ui.hxP && typeof hxCancel === 'function') hxCancel();
  Object.assign(ui, { bm: null, bmAt: null, bmMore: false, isPanel: null });
  bmUnpin(); bmMenu(null); render();
}
function bmToggle() { if (bmOn()) bmStop(); else bmStart(bmWhere()); }

// the old Workshop window (B, the Workshop building, the Menu ring, Ctrl+K) opens Build mode now
if (typeof bwOpen === 'function') {
  const bwOpen0 = bwOpen;
  bwOpen = function (id, tab) { if ((typeof BW_ALIAS === 'object' && BW_ALIAS[id]) === 'workshop' || id === 'workshop') { if (bmOn()) bmStop(); else bmStart(bmWhere()); return; } return bwOpen0(id, tab); };
}

// ---------- the dock, the Build button and the More menu ----------
function bmFab(tab) {
  if (tab === 'personal') return `<div class="ishud bmfab"><button class="bmbtn" data-bm="on" title="Build mode (B)">🔨<span>Build</span></button></div>`;
  return `<div class="ishud bmfab house"><button class="bmbtn" data-bm="on" title="Build mode (B)">🔨<span>Build</span></button></div>`;
}
function bmDock() {
  const house = ui.bm === 'house', P = ui.hxP, cur = P ? (P.mode === 'tool' ? (P.id === 'htf' ? (P.deco ? 'decor' : 'tf') : P.id) : 'place') : ui.isPanel === 'shop' ? ((ui.btTab?.[house ? 'house' : 'personal'] === 'decor') ? 'decor' : 'tray') : 'sel';
  const lv = hxLv(), hl = house ? hiLevel() : 0;
  const tools = [['sel', '👆', 'Select', 'Hover a hex to see what you can do there'], ['tray', '🏠', house ? 'Projects' : 'Buildings', 'Open the Build tray'],
    ['road', '🛣️', 'Roads', 'Drag across hexes to lay roads'],
    ...(house ? (hl >= HH_WALL_LV ? [['wall', '🧱', 'Walls', 'Drag to lay walls'], ['gate', '🚪', 'Gates', 'Drag to lay gates']] : []) : lv >= hxItem('wall').u ? [['wall', '🧱', 'Walls', 'Drag to lay walls']] : []),
    ['tf', '🌱', house ? 'Land' : 'Terrain', house ? 'Forest, hills, cliffs and moats' : 'Ground, hills, ponds and paths'], ['decor', '🌸', 'Decor', 'Statues, lanterns, flowers…'], ['erase', '🧽', 'Remove', 'Drag over roads and walls to take them away']];
  const undo = !house && (BM.hist.length || ui.hxUndo || ui.tfHist?.length);
  const more = ui.bmMore ? `<div class="bm-more">${house
    ? `<button data-hi="panel" data-v="perks">✨ House perks</button><button data-hi="panel" data-v="pool">🏦 House pool</button><button data-is="view" data-v="reset">⌂ Back to the middle</button>`
    : `<button data-bm="panel" data-v="perks">✨ Perks</button><button data-bm="panel" data-v="looks">🎨 Looks</button><button data-is="view" data-v="lock">${typeof hxLocked === 'function' && hxLocked() ? '🔒 Unlock view' : '🔓 Lock view'}</button><button data-is="view" data-v="saveview">📌 Save angle</button><button data-is="view" data-v="reset">⌂ Back to the middle</button><button data-bm="panel" data-v="help">❔ How it works</button>`}</div>` : '';
  const head = house ? `<span class="bm-t"><b>🔨 House build</b><small>Paid from the house pool</small></span>` : `<span class="bm-t"><b>🔨 Build mode</b><small>${IS_BUILDERS - hxBusyN()} of ${IS_BUILDERS} builders free</small></span>`;
  return `<div class="ishud is-bc bmdock ${house ? 'house' : ''}" ${house ? `style="--hc:${hsHouse(hhHid())?.col || '#ffd43b'}"` : ''}>${head}
    <div class="bm-tools">${tools.map(([id, e, n, t]) => `<button class="${cur === id ? 'on' : ''}" data-bm="tool" data-v="${id}" title="${t}"><i>${e}</i>${n}</button>`).join('')}</div>
    <div class="bm-side">${house ? '' : `<button data-bm="undo" ${undo ? '' : 'disabled'} title="Undo (Ctrl+Z)"><i>↶</i>Undo</button>`}<button class="${ui.bmMore ? 'on' : ''}" data-bm="more"><i>⋯</i>More</button><button class="done" data-bm="off" title="Leave Build mode (Esc or B)"><i>✕</i>Exit</button></div>${more}</div>`;
}
function bmHtml(tab) {
  if (tab !== 'personal' && tab !== 'house') return '';
  const where = bmWhere(); if (where !== tab) return '';
  if (ui.bm && ui.bm !== where) ui.bm = null;
  if (ui.isPanel !== 'shop') ui.bmAt = null;
  if (!ui.bm) return bmFab(tab);
  return bmDock();
}
if (typeof isFrame === 'function') {
  const isFrame0 = isFrame;
  isFrame = function (tab, hud, extra = '') { let h = ''; try { h = bmHtml(tab); } catch (e) { console.error(e); } return isFrame0(tab, hud, extra + h).replace('class="isfull"', `class="isfull${ui.bm && ui.bm === tab && h ? ' bm-on' : ''}"`); };
}

// ---------- what you can do on a hex ----------
const bmCost = (l, x, can) => l || x ? `<em class="${can ? '' : 'no'}">${hxCost(l, x)}</em>` : '<em>Free</em>';
// one option: attrs = what clicking it does (the same data-hx / data-hi the old buttons used)
const bmA = (e, n, attrs, cost = '', why = '') => ({ e, n, attrs, cost, why });
function bmActs(k) {
  if (!k) return null;
  return ui.bm === 'house' ? bmHouseActs(k) : bmHomeActs(k);
}
function bmBrushActs(k, st, ids, house) {
  const out = [];
  for (const id of ids) {
    const b = house ? SG.tf[id] : tfBrush(id); if (!b) continue;
    const pl = house ? sgTfPlan(k, id, st) : tfPlan(k, id, st);
    if (pl.why === '-') continue;
    const l = pl.why ? b.l : pl.l, x = pl.why ? b.x : pl.x, can = house ? hiPool().l >= l && hiPool().e >= x : hxCan(l, x);
    out.push(bmA(b.e, id === 'grass' ? (house ? 'Clear the land' : 'Back to grass') : b.n, `data-bm="paint" data-v="${house ? 'htf' : 'tf'}" data-b="${id}" data-k="${k}"`, bmCost(l, x, can), pl.why || (can ? '' : house ? 'Not enough in the house pool' : 'Not enough Lumen or Ember')));
  }
  return out;
}
function bmHomeActs(k) {
  const st = hxState(), a = hxAt(k, st), lv = hxLv(), busy = hxBusyN(st);
  if (a.kind === 'off') return null;
  const acts = [];
  if (a.kind === 'free') return a.it.id === 'workshop' ? { e: a.it.e, n: a.it.n, sub: 'You\'re in Build mode now. Done (or Esc) leaves it', acts: [] } : { e: a.it.e, n: a.it.n, sub: a.it.d || 'One of your town\'s own buildings', acts: [bmA('🚪', 'Open', `data-hx="open" data-v="${a.it.id}"`)] };
  if (a.kind === 'b') {
    const s = a.s, it = a.it, key = a.main, c = hxCond(key);
    if (it.wall) {
      acts.push(bmA('🧽', 'Remove this wall', `data-hx="unwall" data-k="${key}"`));
      return { e: it.e, n: it.n, sub: hxRingClosed(st) ? 'Part of a closed ring round your hall' : 'Close a ring round your hall for −3% damage taken', acts };
    }
    if (it.field) {
      if (c === 'ripe') acts.push(bmA('🌾', 'Harvest', `data-hx="harvest" data-k="${key}"`));
      acts.push(bmA('✥', 'Move', `data-hx="move" data-k="${key}"`));
      return { e: it.e, n: it.n, sub: c === 'ripe' ? 'Ripe' : `Ripe in ${isTimeLeft(s.ready)}`, acts };
    }
    const cur = hxLvOn(s), nx = cur + 1, upping = s.up && today() < s.up.r, sto = isStore();
    if ((it.b.lp && sto.l) || (it.b.ep && sto.e)) acts.push(bmA('✨', 'Collect', 'data-hx="collect"', `<em>${it.b.lp && sto.l ? `${LUMEN} ${sto.l}` : ''}${it.b.lp && it.b.ep && sto.l && sto.e ? ' · ' : ''}${it.b.ep && sto.e ? `${EMBER} ${sto.e}` : ''}</em>`));
    if (c !== 'build' && !upping && nx <= IS_MAXLV) {
      const need = isNeedLv(it, nx), f = IS_UPC[nx - 1], l = it.l * f, x = it.x * f;
      acts.push(bmA('⬆️', `Upgrade to level ${nx}`, `data-hx="upgrade" data-k="${key}"`, bmCost(l, x, hxCan(l, x)), lv < need ? `Needs player level ${need}` : busy >= IS_BUILDERS ? 'Both builders are busy' : !hxCan(l, x) ? 'Not enough Lumen or Ember' : ''));
    }
    if (c === 'worn' || c === 'broken') { const f = IS_REPAIR[c]; acts.push(bmA('🔧', 'Repair', `data-hx="repair" data-k="${key}"`, bmCost(it.l * f, it.x * f, hxCan(it.l * f, it.x * f)), hxCan(it.l * f, it.x * f) ? '' : 'Not enough Lumen or Ember')); }
    acts.push(bmA('✥', 'Move', `data-hx="move" data-k="${key}"`));
    acts.push(bmA('⟳', 'Turn', `data-bm="turn" data-k="${key}"`));
    acts.push(bmA('ℹ️', 'Details', `data-hx="sel" data-k="${key}"`));
    const sub = c === 'build' ? `Being built · ready in ${isTimeLeft(s.ready)}` : upping ? `Upgrading to level ${s.up.lv} · ${isTimeLeft(s.up.r)}` : `Level ${cur} · ${(IS_LABEL[c] || '').replace(/^\S+ /, '')}${!it.noRoad && !hxLinked(key, hxLinks(st)) ? ' · needs a road' : ''}`;
    return { e: it.e, n: it.n, sub, acts, lv: cur };
  }
  if (a.kind === 'tree' || a.kind === 'rock') {
    if (a.tf) return { e: '🌲', n: 'Painted forest', sub: 'Counts as forest for a lumber mill', acts: bmBrushActs(k, st, ['grass', 'up', 'down']) };
    const c = HX_CLEAR[a.kind];
    return { e: a.kind === 'tree' ? '🌲' : '🪨', n: a.kind === 'tree' ? 'Trees' : 'Rocks', sub: a.kind === 'tree' ? 'Blocks building · lumber mills like forest next to them' : 'Blocks building', acts: [bmA('🪓', 'Clear', `data-hx="clear" data-k="${k}"`, bmCost(c.l, c.x, hxCan(c.l, c.x)), hxCan(c.l, c.x) ? '' : 'Not enough Lumen or Ember')] };
  }
  if (a.kind === 'road') return { e: a.bridge ? '🌉' : '🛣️', n: a.bridge ? 'Bridge' : 'Road', sub: 'Joins buildings to your hall', acts: [bmA('🧽', 'Remove (money back)', `data-hx="unroad" data-k="${k}"`)] };
  if (a.kind === 'deco') return { e: a.it?.e || '🏮', n: a.it?.n || 'Decoration', sub: 'Just for looks', acts: [bmA('⟳', 'Turn', `data-hx="tfturn" data-k="${k}"`), bmA('✥', 'Move', `data-hx="tfmove" data-k="${k}"`), bmA('🧽', 'Take away', `data-hx="undeco" data-k="${k}"`)] };
  if (a.kind === 'river') { const can = hxCan(HX_BRIDGE.l, HX_BRIDGE.x); return { e: '🌊', n: 'River', sub: 'Watermills sit on it · roads over it become bridges', acts: [bmA('🏠', 'Build here…', `data-bm="buildat" data-k="${k}"`), bmA('🌉', 'Bridge', `data-bm="paint" data-v="road" data-k="${k}"`, bmCost(HX_BRIDGE.l, HX_BRIDGE.x, can), can ? '' : 'Not enough Lumen or Ember')] }; }
  if (a.kind === 'water') return { e: '🌊', n: 'Sea', sub: 'Too deep to build on', acts: bmBrushActs(k, st, ['boat']) };
  if (a.kind === 'pond') return { e: '💧', n: 'Pond', sub: 'Painted with Terraform', acts: bmBrushActs(k, st, ['bridge', 'boat', 'grass']) };
  // open ground (grass, sand, paths, hills)
  const n = a.kind === 'hill' ? 'Hill' : a.g === 'path' ? (TF_PS[st.tf?.[k]?.ps] || TF_PS.dirt).n : a.g === 'sand' ? 'Sand' : 'Grass';
  acts.push(bmA('🏠', 'Build here…', `data-bm="buildat" data-k="${k}"`));
  if (a.kind !== 'hill') {
    const ch = hxCheck('road', k, st), can = hxCan(HX_ROAD.l, HX_ROAD.x);
    if (ch.ok) acts.push(bmA('🛣️', 'Road', `data-bm="paint" data-v="road" data-k="${k}"`, bmCost(HX_ROAD.l, HX_ROAD.x, can), can ? '' : 'Not enough Lumen or Ember'));
    const w = hxItem('wall'); if (lv >= w.u && hxCheck('wall', k, st).ok) acts.push(bmA('🧱', 'Wall', `data-bm="paint" data-v="wall" data-k="${k}"`, bmCost(w.l, w.x, hxCan(w.l, w.x)), hxCan(w.l, w.x) ? '' : 'Not enough Ember'));
    acts.push(bmA('🌸', 'Decor here…', `data-bm="decoat" data-k="${k}"`));
  }
  acts.push(...bmBrushActs(k, st, a.kind === 'hill' ? ['grass', 'up', 'down'] : [st.tf?.[k]?.t ? 'grass' : 'forest', 'hill', 'water', 'up', 'down', 'path']));
  return { e: a.kind === 'hill' ? '⛰️' : a.g === 'sand' ? '🏖️' : a.g === 'path' ? '🟫' : '🌱', n, sub: a.kind === 'hill' ? 'Mines like to sit next to it' : 'Open ground', acts: acts.slice(0, 9) };
}
function bmHouseActs(k) {
  const st = hhSt(), a = hxAt(k, st), d = HI.doc, pool = hiPool(), hl = hiLevel(), busy = hiBusy(d);
  if (a.kind === 'off') return null;
  if (a.kind === 'free') return { e: a.it.e, n: a.it.n, sub: 'The heart of the house island', acts: [bmA('🚪', 'Open', `data-bm="hopen" data-v="${a.it?.id === 'trophy' ? 'trophy' : 'hall'}"`)] };
  if (a.kind === 'b' && a.it?.wall) return { e: a.it.e, n: a.it.n, sub: hhRingOf(d) ? 'Part of a closed ring round the great hall' : 'Close a ring round the great hall to keep the Friday raid out', acts: [bmA('🧽', 'Remove (no refund)', `data-hi="unhex" data-k="${k}"`)] };
  if (a.kind === 'b') {
    const key = a.s.key, s = d.b?.[key], it = hiItem(key); if (!s || !it) return null;
    const c = hiCond(key), cur = hiLvOn(s), nx = cur + 1, upping = s.up && today() < s.up.r, acts = [];
    if (c !== 'build' && !upping && nx <= HI_MAXLV) {
      const need = hiNeedLv(it, nx), f = IS_UPC[nx - 1], l = Math.round(it.l * f), x = Math.round(it.x * f), can = pool.l >= l && pool.e >= x;
      acts.push(bmA('⬆️', `Upgrade to level ${nx}`, `data-hi="upgrade" data-id="${key}"`, bmCost(l, x, can), hl < need ? `Needs house level ${need}` : busy >= HI_MAX_BUILDING ? 'Both house builders are busy' : can ? '' : 'Not enough in the house pool'));
    }
    if (c === 'worn' || c === 'broken') { const f = IS_REPAIR[c], l = Math.round(it.l * f), x = Math.round(it.x * f), can = pool.l >= l && pool.e >= x; acts.push(bmA('🔧', 'Repair', `data-hi="repair" data-id="${key}"`, bmCost(l, x, can), !hiCanRepair() ? 'Leaders repair' : can ? '' : 'Not enough in the house pool')); }
    if (typeof s.at === 'string') { acts.push(bmA('✥', 'Move', `data-hi="move" data-id="${key}"`)); acts.push(bmA('⟳', 'Turn', `data-bm="hturn" data-id="${key}"`)); }
    acts.push(bmA('ℹ️', 'Details', `data-is="sel" data-id="${key}"`));
    return { e: it.e, n: it.n, sub: c === 'build' ? `Being built · ready in ${isTimeLeft(s.r)}` : upping ? `Upgrading to level ${s.up.lv} · ${isTimeLeft(s.up.r)}` : `Level ${cur} · ${(IS_LABEL[c] || '').replace(/^\S+ /, '')}`, acts, lv: cur };
  }
  if (a.kind === 'road') return { e: a.bridge ? '🌉' : '🛣️', n: a.bridge ? 'Bridge' : 'Road', sub: 'Joins house buildings to the great hall', acts: [bmA('🧽', 'Remove (no refund)', `data-hi="unhex" data-k="${k}"`)] };
  if (a.kind === 'deco') return { e: a.it?.e || '🏮', n: a.it?.n || 'Decoration', sub: 'A house decoration', acts: bmBrushActs(k, st, ['d:-'], true) };
  if (a.kind === 'tree' && !a.tf || a.kind === 'rock' || a.kind === 'water') return { e: a.kind === 'tree' ? '🌲' : a.kind === 'rock' ? '🪨' : '🌊', n: a.kind === 'tree' ? 'Woods' : a.kind === 'rock' ? 'Rocks' : 'Water', sub: 'The island\'s own woods, rocks and water stay', acts: [] };
  const acts = [];
  if (a.kind !== 'pond') {
    acts.push(bmA('🏗️', 'Build a project here…', `data-bm="buildat" data-k="${k}"`));
    const ch = hxCheck('road', k, st), rc = a.kind === 'river' ? HX_BRIDGE : HX_ROAD;
    if (ch.ok) acts.push(bmA(a.kind === 'river' ? '🌉' : '🛣️', a.kind === 'river' ? 'Bridge' : 'Road', `data-bm="paint" data-v="road" data-k="${k}"`, bmCost(rc.l, rc.x, pool.l >= rc.l && pool.e >= rc.x)));
    if (hl >= HH_WALL_LV && hxCheck('wall', k, st).ok) { acts.push(bmA('🧱', 'Wall', `data-bm="paint" data-v="wall" data-k="${k}"`, bmCost(HH_WALL.l, HH_WALL.x, pool.e >= HH_WALL.x))); acts.push(bmA('🚪', 'Gate', `data-bm="paint" data-v="gate" data-k="${k}"`, bmCost(HH_GATE.l, HH_GATE.x, pool.e >= HH_GATE.x))); }
    if (a.kind !== 'river') acts.push(bmA('🌸', 'Decor here…', `data-bm="decoat" data-k="${k}"`));
  }
  acts.push(...bmBrushActs(k, st, [st.tf?.[k]?.t || st.tf?.[k]?.h ? 'grass' : 'forest', 'hill', 'up', 'water', 'cliff'], true));
  const n = a.kind === 'river' ? 'River' : a.kind === 'pond' ? 'Moat' : a.kind === 'hill' ? 'Hill' : a.kind === 'tree' ? 'Planted forest' : 'Open ground';
  return { e: a.kind === 'river' ? '🌊' : a.kind === 'pond' ? '💧' : a.kind === 'hill' ? '⛰️' : a.kind === 'tree' ? '🌲' : '🌱', n, sub: 'Paid from the house pool', acts: acts.slice(0, 9) };
}

// ---------- the menu by the hex ----------
function bmMenuHtml(k) {
  let m = null; try { m = bmActs(k); } catch (e) { console.error(e); }
  if (!m) return '';
  const rows = m.acts.map((o, i) => `<button class="bm-a" ${o.why ? 'disabled' : ''} ${o.attrs} data-bmk="${i + 1}"><kbd>${i + 1}</kbd><i>${o.e}</i><span>${o.n}${o.why ? `<small>${esc(o.why)}</small>` : ''}</span>${o.cost}</button>`).join('');
  return `<div class="bm-h"><i>${m.e}</i><div><b>${esc(m.n)}</b>${m.lv && typeof lvStars === 'function' ? ' ' + lvStars(m.lv, ui.bm === 'house' ? HI_MAXLV : IS_MAXLV) : ''}<small>${m.sub || ''}</small></div>${BM.pin ? '<button class="bm-x" data-bm="unpin" title="Close (Esc)">✕</button>' : ''}</div>
    ${rows || '<p class="bm-none">Nothing to do here.</p>'}${rows && !BM.pin ? '<p class="bm-tip">Click the hex to pick an option, or press 1–9</p>' : ''}`;
}
function bmMenu(k) {
  let el = document.getElementById('bmhov');
  const f = document.getElementById('isfull');
  if (!k || !f || !bmOn() || ui.hxP || ui.isPanel || ui.hxSel || ui.isSel) { if (el) el.remove(); BM.k = null; return; }
  const html = bmMenuHtml(k);
  if (!html) { if (el) el.remove(); BM.k = null; return; }
  if (!el || el.parentNode !== f) { if (el) el.remove(); el = document.createElement('div'); el.id = 'bmhov'; f.appendChild(el); el.addEventListener('pointerenter', () => { BM.over = true; clearTimeout(BM.hide); }); el.addEventListener('pointerleave', () => { BM.over = false; if (!BM.pin) bmHoverSoon(null, 260); }); }
  el.classList.toggle('pin', !!BM.pin);
  if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  BM.k = k; bmPos();
}
function bmPos() {
  const el = document.getElementById('bmhov'), f = document.getElementById('isfull'); if (!el || !BM.k || !f || !IS3.cam || !window.THREE) return;
  const [x, z] = hxPos(...hxQR(BM.k)), v = new THREE.Vector3(x, .4, z).project(IS3.cam), r = IS3.canvas.getBoundingClientRect(), fr = f.getBoundingClientRect();
  const sx = r.left - fr.left + (v.x + 1) / 2 * r.width, sy = r.top - fr.top + (1 - v.y) / 2 * r.height, w = el.offsetWidth || 260, h = el.offsetHeight || 200;
  let left = sx + 34, top = sy - 40;
  if (left + w > fr.width - 12) left = sx - 34 - w;
  top = Math.max(60, Math.min(fr.height - h - 100, top)); left = Math.max(8, left);
  el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}
// hovering: the menu follows the mouse, a little late so you can move onto it
function bmHoverSoon(k, ms) {
  clearTimeout(BM.t); clearTimeout(BM.hide);
  if (BM.pin) return;
  if (!k) { BM.hide = setTimeout(() => { if (!BM.over && !BM.pin) bmMenu(null); }, ms || 200); return; }
  if (BM.over) return;
  BM.t = setTimeout(() => { if (!BM.over && !BM.pin) bmMenu(k); }, ms || (BM.k ? 50 : 120));
}
function bmPin(k) { BM.pin = k; BM.over = false; if (k && typeof sfx === 'function') try { sfx('select'); } catch (e) { } bmMenu(k); }
function bmUnpin() { BM.pin = null; BM.over = false; }
function bmGlow(k) { if (typeof HX3 === 'object' && k && typeof hxHoverInfo === 'function') { HX3.hk = null; hxHoverInfo0(k); } }

// the name tag and glow already follow the mouse (hexpolish.js); the menu rides along
const hxHoverInfo0 = typeof hxHoverInfo === 'function' ? hxHoverInfo : () => { };
if (typeof hxHoverInfo === 'function') hxHoverInfo = function (k) { hxHoverInfo0(BM.pin && bmOn() ? BM.pin : k); if (bmOn() && !ui.hxP) bmHoverSoon(k); };
if (typeof hxTagPos === 'function') { const tp0 = hxTagPos; hxTagPos = function (cam, W, H) { tp0(cam, W, H); if (BM.k) bmPos(); }; }
// a click on a hex in Build mode pins its menu instead of opening a popup
if (typeof hxPointer === 'function') {
  const ptr0 = hxPointer;
  hxPointer = function (type, e) {
    if (bmOn() && !ui.hxP && type === 'up' && typeof HX3 === 'object' && HX3.down && !HX3.paint && !(typeof SGA_P !== 'undefined' && SGA_P)) {
      const D0 = HX3.down;
      if (D0.btn === 0 && Math.abs(e.clientX - D0.x) + Math.abs(e.clientY - D0.y) <= 6) {
        HX3.down = null; const k = hxKey(e);
        if (ui.isPanel || ui.hxSel || ui.isSel) { Object.assign(ui, { isPanel: null, hxSel: null, isSel: null, bmMore: false }); render(); }
        if (k && bmActs(k)) { bmPin(k); bmGlow(k); } else { bmUnpin(); bmMenu(null); }
        return true;
      }
    }
    if (bmOn() && type === 'down' && BM.pin) { bmUnpin(); } // pressing again lets the menu follow the mouse
    return ptr0(type, e);
  };
}
// after every render the menu comes back (render rebuilds the island's HUD)
if (typeof shellWorld === 'function') {
  const sw0 = shellWorld;
  shellWorld = function () { sw0(); try { if (bmOn() && (BM.pin || BM.k)) bmMenu(BM.pin || BM.k); else bmMenu(null); } catch (e) { console.error(e); } };
}

// ---------- doing things on one hex ----------
function bmPaintOne(tool, k, brush) {
  if (ui.bm === 'house') {
    if (!hhCanEdit()) return;
    const P = { id: tool, mode: 'tool', n: 0, ops: [], brush, deco: brush && brush.startsWith('d:') };
    ui.hxP = P; const why = hhPaint(tool, k);
    if (why && why !== '-') { ui.hxP = null; toast('Can\'t do that here', why); render(); return; }
    if (why === '-') { ui.hxP = null; render(); return; }
    hxFx('pop', k); const done = hhPaintDone(); ui.hxP = null; render(); return done;
  }
  let why; const w0 = cdWallet(), r0 = hxState().road.length;
  if (tool === 'tf') {
    const P0 = ui.hxP, pv = ui.tfPv; ui.tfPv = false; ui.hxP = { id: 'tf', mode: 'tool', brush, rot: 0 }; HX3.paint = {};
    try { why = tfPaint(k); } finally { HX3.paint = null; ui.hxP = P0; ui.tfPv = pv; }
  } else why = hxPaint(tool, k);
  if (why && why !== '-') { if (typeof sfx === 'function') sfx('deny'); toast('Can\'t do that here', why); return; }
  if (why === '-') return;
  const w1 = cdWallet();
  BM.hist.push(tool === 'tf' ? { t: 'tf' } : { t: tool, k, l: w0.lumen - w1.lumen, x: w0.ember - w1.ember, road: hxState().road.length > r0 }); if (BM.hist.length > 40) BM.hist.shift();
  save(); HX3.sig = ''; hxFx('pop', k); if (typeof sfx === 'function') try { sfx(tool === 'tf' ? 'plant' : 'place'); } catch (e) { }
  render();
}
// Undo: the last one-hex road, wall or terrain change from a menu, else the last move or terrain stroke
function bmUndo() {
  const u = BM.hist.pop();
  if (!u) { if (ui.hxUndo) hxUndo(); else if (ui.tfHist?.length) tfUndo(); return; }
  if (u.t === 'tf') { tfUndo(); return; }
  const st = hxState();
  if (u.t === 'road' && st.road.includes(u.k)) st.road = st.road.filter(r => r !== u.k);
  else if (u.t === 'wall' && st.b[u.k]?.id === 'wall') delete st.b[u.k];
  else { render(); return; }
  if (u.l || u.x) ftAddCurrency(Math.max(0, u.l), Math.max(0, u.x));
  save(); HX3.sig = ''; render(); toast('↶ Undone', u.l || u.x ? `${hxCost(Math.max(0, u.l), Math.max(0, u.x))} back.` : 'Put back.');
}
async function bmTurn(k, house) {
  if (house) {
    if (!hhCanEdit()) return;
    await hiWrite(d => { const s = d.b?.[k]; if (!s || typeof s.at !== 'string') return false; s.rot = ((s.rot || 0) + 1) % 6; });
    HX3.sig = ''; render(); return;
  }
  const s = hxState().b[k]; if (!s) return;
  s.rot = ((s.rot || 0) + 1) % 6; save(); HX3.sig = ''; render();
}
// a tray card picked after "Build here…" goes straight onto that hex
if (typeof hxStartPlace === 'function') {
  const sp0 = hxStartPlace;
  hxStartPlace = function (P) {
    const at = ui.bmAt;
    if (at && bmOn() && P && !P.drag) {
      ui.bmAt = null;
      if (P.mode === 'new') {
        const house = ui.bm === 'house', ch = hxCheck(P.id, at, house ? hhSt() : hxState());
        if (ch.ok) { Object.assign(ui, { isPanel: null, isSel: null, hxSel: null }); if (house) hhPlace(P, at); else if (hxPlace(P, at)) { if (typeof sfx === 'function') try { sfx('place'); } catch (e) { } } render(); return; }
        toast('Doesn\'t fit there', `${ch.why}. Pick another spot for it.`);
      } else if (P.mode === 'tool' && (P.id === 'tf' || P.id === 'htf') && P.brush) {
        Object.assign(ui, { isPanel: null, isSel: null, hxSel: null }); render(); bmPaintOne(P.id, at, P.brush); return;
      }
    }
    return sp0(P);
  };
}
if (typeof lvTray === 'function') {
  const tray0 = lvTray;
  lvTray = function (o) { if (ui.bmAt && bmOn()) o = { ...o, sub: `📍 Pick something for the hex you chose · ${o.sub}` }; return tray0(o); };
}

// ---------- clicks and keys ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-bm]');
  const inMenu = e.target.closest('#bmhov .bm-a');
  if (inMenu && !el) { setTimeout(() => { bmUnpin(); bmMenu(null); }, 0); return; } // an old popup button (upgrade, move…) ran: the menu goes
  if (!el) { if (ui.bmMore && !e.target.closest('.bm-more')) { ui.bmMore = false; render(); } return; }
  if (el.disabled) return;
  const a = el.dataset.bm, k = el.dataset.k, house = ui.bm === 'house';
  switch (a) {
    case 'on': bmStart(bmWhere()); break;
    case 'off': bmStop(); break;
    case 'more': ui.bmMore = !ui.bmMore; render(); break;
    case 'unpin': bmUnpin(); bmMenu(null); break;
    case 'undo': bmUndo(); break;
    case 'panel': ui.bmMore = false; if (el.dataset.v === 'looks') Object.assign(ui, { isPanel: 'market', mkTab: 'looks', hxSel: null }); else Object.assign(ui, { isPanel: el.dataset.v, hxSel: null }); render(); break;
    case 'hopen': bmUnpin(); bmMenu(null); Object.assign(ui, { isPanel: el.dataset.v, isSel: null }); render(); break;
    case 'tool': {
      const v = el.dataset.v; bmUnpin(); bmMenu(null); ui.bmMore = false; ui.bmAt = null;
      if (ui.hxP) { if (ui.hxP.mode === 'tool' && house && ui.hxP.ops?.length) { /* keep what's laid */ } hxCancel(); }
      if (v === 'sel') { Object.assign(ui, { isPanel: null, hxSel: null, isSel: null }); render(); break; }
      if (v === 'tray' || v === 'decor') { ui.btTab = { ...(ui.btTab || {}), [house ? 'house' : 'personal']: v === 'decor' ? 'decor' : (ui.btTab?.[house ? 'house' : 'personal'] === 'decor' ? (house ? 'proj' : 'eco') : ui.btTab?.[house ? 'house' : 'personal']) }; Object.assign(ui, { isPanel: 'shop', hxSel: null, isSel: null }); render(); break; }
      Object.assign(ui, { isPanel: null, hxSel: null, isSel: null });
      if (house) hxStartPlace({ id: v === 'tf' ? 'htf' : v, mode: 'tool', n: 0, ops: [], brush: v === 'tf' ? ui.sgBrush || 'forest' : undefined });
      else hxStartPlace({ id: v, mode: 'tool', n: 0, brush: v === 'tf' ? ui.tfBrush || 'grass' : undefined });
      break;
    }
    case 'buildat': case 'decoat': {
      bmUnpin(); bmMenu(null);
      const t = house ? 'house' : 'personal', dec = a === 'decoat';
      ui.btTab = { ...(ui.btTab || {}), [t]: dec ? 'decor' : (ui.btTab?.[t] && ui.btTab[t] !== 'decor' ? ui.btTab[t] : house ? 'proj' : 'eco') };
      Object.assign(ui, { isPanel: 'shop', hxSel: null, isSel: null }); render(); ui.bmAt = k; render();
      break;
    }
    case 'paint': bmPaintOne(el.dataset.v, k, el.dataset.b); setTimeout(() => { if (BM.pin === k) bmMenu(k); }, 50); break;
    case 'turn': bmTurn(k, false); break;
    case 'hturn': bmTurn(el.dataset.id, true); break;
  }
});
document.addEventListener('keydown', e => {
  if (!ui.bm || ui.bm !== bmTab()) return; // (not bmOn: the house doc can be reloading for a moment after a save)
  const t = e.target; if (e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
  if (document.querySelector('dialog[open]') || (typeof guideOn === 'function' && guideOn())) return;
  if (e.key === 'Escape') {
    if (ui.bmMore) { ui.bmMore = false; render(); }
    else if (BM.pin) { bmUnpin(); bmMenu(null); }
    else if (ui.hxP) hxCancel();
    else if (ui.hxSel || ui.isPanel || ui.isSel || ui.isPlace) { Object.assign(ui, { hxSel: null, isPanel: null, isSel: null, isPlace: null }); render(); } // closed here, so Esc doesn't also open Settings
    else bmStop();
    e.preventDefault(); e.stopImmediatePropagation(); return;
  }
  if (/^[1-9]$/.test(e.key) && !ui.hxP) {
    const m = document.getElementById('bmhov'); if (!m) return;
    const b = m.querySelector(`[data-bmk="${e.key}"]`);
    e.preventDefault(); e.stopImmediatePropagation();
    if (b && !b.disabled) b.click();
  }
}, true);
