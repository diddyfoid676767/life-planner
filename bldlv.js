'use strict';
/* 2.132 Island upgrade (siege-troops plan, stage I1, section 4c and 4e).
   - Every building on your island and the house island goes to level 5 (numbers in islands.js,
     hisland.js and siege.js), and looks different at each level: lvDress adds parts per level
     to any building's model (stone base and a silver flag, then stone posts, then gold trim,
     banners and lanterns, then glowing Lumen or Ember crystals and a gold flag). Towers grow taller.
   - Pictures: each building is rendered once in-game (lvThumb) and cached, for the build cards
     and building popups. The next level's look is a small turning picture (12 frames, CSS steps).
   - The build tray (bottom, with tabs), the building popup (level stars, this level against the
     next with bars, the next look, cost, time and what you still need), the builder bar (top)
     and the dust-and-sparkle reveal when an upgrade finishes. */

// ---------- how each level looks ----------
const LV_LOOK = ['Wood and thatch', 'Stone base and a silver flag', 'Stone posts, a bigger build', 'Gold trim, banners and lanterns', 'Grand: glowing crystals and a gold flag'];
const lvKind = it => it.slot === 'trap' ? 'trap' : it.slot === 'tower' || /^(watch|catapult|mage|bastion|beacon|signal)$/.test(it.id) ? 'tower' : 'bld';
const lvGlow = it => (it.x || 0) > (it.l || 0) ? '#ff9b4a' : '#7fdcff'; // Ember-heavy buildings glow orange, Lumen ones blue
const lvStars = (lv, max = IS_MAXLV) => `<span class="lvstars" title="Level ${lv} of ${max}">${'★'.repeat(lv)}<i>${'★'.repeat(Math.max(0, max - lv))}</i></span>`;
// adds the level parts round a building at x,y,z (turned like the building). model = the building itself (towers grow)
function lvDress(W, it, lv, x, y, z, rot, col, model, anim) {
  if (!it || !lv || it.wall || it.field) return null;
  const kind = lvKind(it), big = (it.hz || 1) > 1;
  if (model && kind === 'tower' && lv > 1) model.scale.y *= 1 + (lv - 1) * .07;
  if (lv < 2) return null;
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = -(rot || 0) * Math.PI / 3; W.add(g);
  const R = it.hz === 7 ? 3.3 : it.hz === 3 ? 2.2 : kind === 'trap' ? .8 : 1.02;
  const at = i => { const a = Math.PI / 6 + i * Math.PI / 3; return [Math.cos(a) * R, Math.sin(a) * R]; };
  const mesh = (geo, c, px, py, pz, glow) => is3mesh(geo, c, px, py, pz, g, glow);
  const flag = (i, c, h, glow) => { const [fx, fz] = at(i); mesh(new THREE.CylinderGeometry(.022, .028, h, 5), '#e9ecef', fx, h / 2, fz); mesh(new THREE.BoxGeometry(.34, .2, .02), c, fx + .18, h - .12, fz, glow); };
  if (kind === 'trap') { // traps: studs round the edge, then a gold ring, then a crystal
    for (let i = 0; i < Math.min(6, (lv - 1) * 2); i++) { const [sx, sz] = at(i); mesh(new THREE.BoxGeometry(.1, .1, .1), '#adb5bd', sx, .05, sz); }
    if (lv >= 4) { const t = mesh(new THREE.TorusGeometry(R * .92, .025, 3, 6), '#ffc94d', 0, .03, 0); t.rotation.set(Math.PI / 2, 0, Math.PI / 6); }
    if (lv >= 5) { const c = mesh(new THREE.OctahedronGeometry(.12, 0), lvGlow(it), at(0)[0] * .7, .22, at(0)[1] * .7, true); if (anim) anim.push({ o: c, spin: 1.3 }); }
    return g;
  }
  if (!big) { const p = mesh(new THREE.CylinderGeometry(R * 1.1, R * 1.14, .07, 6), lv >= 3 ? '#a8a297' : '#9b8f7c', 0, .035, 0); p.rotation.y = Math.PI / 6; p.castShadow = false; }
  flag(0, lv >= 5 ? '#ffc94d' : '#ced4da', lv >= 5 ? 1.55 : 1.1, lv >= 5);
  if (lv >= 3) {
    for (const i of [2, 4]) { const [px, pz] = at(i); mesh(new THREE.BoxGeometry(.16, .34, .16), '#b8b2a4', px, .17, pz); mesh(new THREE.BoxGeometry(.2, .05, .2), '#8f887b', px, .36, pz); }
    const [sx, sz] = at(3); const s = hxModel('resource_stone', col); s.position.set(sx * .9, 0, sz * .9); s.scale.setScalar(.55); g.add(s);
  }
  if (lv >= 4) {
    if (!big) { const t = mesh(new THREE.TorusGeometry(R * 1.12, .03, 3, 6), '#ffc94d', 0, .075, 0); t.rotation.set(Math.PI / 2, 0, Math.PI / 6); t.castShadow = false; }
    for (const i of [1, 5]) { const [bx, bz] = at(i), b = hxModel('flag_' + col, col); b.position.set(bx, 0, bz); b.scale.setScalar(.8); g.add(b); }
    for (const i of [2, 4]) { const [px, pz] = at(i); mesh(new THREE.BoxGeometry(.1, .12, .1), '#ffd86b', px, .45, pz, true); }
  }
  if (lv >= 5) {
    const gc = lvGlow(it);
    for (const i of [1, 3, 5]) { const [cx, cz] = at(i), c = mesh(new THREE.OctahedronGeometry(.21, 0), gc, cx * .85, .42, cz * .85, true); c.scale.y = 1.8; if (anim) anim.push({ o: c, spin: .9 + i * .1 }); }
    const r = mesh(new THREE.RingGeometry(R * 1.18, R * 1.3, 6), gc, 0, .02, 0, true); r.rotation.set(-Math.PI / 2, 0, Math.PI / 6); r.castShadow = false;
  }
  if (it.lvx) it.lvx(g, lv, col, anim); // 2.133: each new building's own level parts (isle2.js)
  return g;
}

// ---------- pictures, rendered once in-game ----------
const LV_PIC = new Map(); let BL_RND = null, LV_Q = [], LV_QON = false;
// kind: 'b' your buildings, 'h' house buildings, 'd' decorations. frames 12 = a turning strip
function lvThumb(kind, id, lv = 1, col = 'blue', frames = 1) {
  const key = [kind, id, lv, col, frames].join('|'); if (LV_PIC.has(key)) return LV_PIC.get(key);
  if (!window.THREE || typeof HX3 !== 'object' || !HX3.kit || (typeof webglOK === 'function' && !webglOK())) return null;
  const it = kind === 'h' ? (typeof hhItem === 'function' && hhItem(id)) : kind === 'b' ? hxItem(id) : null;
  if (kind !== 'd' && !it) return null;
  const W = 120, H = 100;
  try {
    if (!BL_RND) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.outputEncoding = THREE.sRGBEncoding;
      const S = new THREE.Scene(); S.add(new THREE.HemisphereLight('#eef2ff', '#5a4a6a', 1)); const sun = new THREE.DirectionalLight('#fff1d6', 1.1); sun.position.set(5, 9, 6); S.add(sun);
      BL_RND = { r, S, cam: new THREE.PerspectiveCamera(30, W / H, .1, 200), box: new THREE.Box3() };
    }
    const { r, S, cam } = BL_RND, grp = new THREE.Group(), n0 = HX3.anim.length;
    if (kind === 'd') { if (typeof tfModel !== 'function') return null; const was = TF_GH; TF_GH = true; try { grp.add(tfModel(id === 'lamps' ? 'lamp' : id, col)); } finally { TF_GH = was; } }
    else { const m = hxMakeModel(it, col); grp.add(m); lvDress(grp, it, lv, 0, 0, 0, 0, col, m, null); }
    HX3.anim.length = n0; // a picture's spinning parts don't animate
    S.add(grp);
    const b = BL_RND.box.setFromObject(grp), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), rad = Math.max(.45, Math.max(sz.x, sz.z) * .5, sz.y * .55);
    const shot = a => { const d = rad * 4.1; cam.position.set(c.x + Math.sin(a) * d * .8, c.y + d * .52, c.z + Math.cos(a) * d * .8); cam.lookAt(c.x, c.y - sz.y * .04, c.z); r.render(S, cam); };
    let url;
    if (frames > 1) { const cv = document.createElement('canvas'); cv.width = W * frames; cv.height = H; const x = cv.getContext('2d'); for (let i = 0; i < frames; i++) { shot(.7 + i / frames * Math.PI * 2); x.drawImage(r.domElement, i * W, 0); } url = cv.toDataURL('image/png'); }
    else { shot(.7); url = r.domElement.toDataURL('image/png'); }
    S.remove(grp); grp.traverse(o => { if (o.geometry && !Object.values(HX3.geos).includes(o.geometry)) o.geometry.dispose(); });
    LV_PIC.set(key, url); return url;
  } catch (e) { console.error(e); LV_PIC.set(key, null); return null; }
}
// a picture (or its emoji until it's ready); spin = the turning preview
function lvPic(kind, id, lv, col, e, spin) {
  const key = [kind, id, lv, col, spin ? 12 : 1].join('|'), url = LV_PIC.get(key);
  if (!url && !LV_PIC.has(key)) { LV_Q.push([kind, id, lv, col, spin ? 12 : 1]); lvQueue(); }
  if (spin) return `<div class="lvspin ${url ? '' : 'wait'}" data-pic="${key}" ${url ? `style="background-image:url(${url})"` : ''}><span>${e || ''}</span></div>`;
  return `<div class="lvpic" data-pic="${key}">${url ? `<img src="${url}" alt="">` : `<span>${e || ''}</span>`}</div>`;
}
// makes the missing pictures a few at a time, then drops them into the page without a full render
function lvQueue() {
  if (LV_QON) return; LV_QON = true;
  const step = () => {
    const t0 = performance.now();
    while (LV_Q.length && performance.now() - t0 < 24) {
      const [kind, id, lv, col, fr] = LV_Q.shift(), key = [kind, id, lv, col, fr].join('|'); if (LV_PIC.has(key)) continue;
      const url = lvThumb(kind, id, lv, col, fr); if (url === null && !LV_PIC.has(key)) { LV_Q.length = 0; break; } // the 3D kit isn't loaded yet: try on the next render
      document.querySelectorAll(`[data-pic="${CSS.escape(key)}"]`).forEach(el => { if (!url) return; if (el.classList.contains('lvspin')) { el.style.backgroundImage = `url(${url})`; el.classList.remove('wait'); } else el.innerHTML = `<img src="${url}" alt="">`; });
    }
    if (LV_Q.length) requestAnimationFrame(step); else LV_QON = false;
  };
  requestAnimationFrame(step);
}

// ---------- the build tray ----------
// tabs: [[id, label, dot]]; cards: html; top: a line under the tabs; attr: 'hx' or 'is' (close), island: personal/house
function lvTray({ title, sub, tabs, tab, cards, sugg = '', close, island, hc }) {
  return `<div class="bt-bg" ${close}></div><div class="bt-tray ${island === 'house' ? 'house' : ''}" ${hc ? `style="--hc:${hc}"` : ''}>
    <div class="bt-h"><div><b>${title}</b><small>${sub}</small></div><div class="bt-tabs">${tabs.map(([id, n, dot]) => `<button class="${id === tab ? 'on' : ''} ${dot ? 'dot' : ''}" data-lv="tab" data-i="${island}" data-v="${id}">${n}</button>`).join('')}</div><button class="isx" ${close} title="Close (Esc)">✕</button></div>
    ${sugg}<div class="bt-cards">${cards || '<p class="muted small-text">Nothing here yet.</p>'}</div></div>`;
}
// one card. cost: [l, x] (red if you can't afford it); act: the button (or a note); attrs: what tapping the card does
function lvCard({ pic, n, d, cost, can = {}, time, count, lock, act = '', attrs = '', cls = '', drag }) {
  const chip = (ico, v, ok) => v ? `<span class="bt-c ${ok ? '' : 'no'}">${ico} ${Math.round(v).toLocaleString()}</span>` : '';
  return `<div class="bt-card ${lock ? 'locked' : ''} ${cls}" ${attrs} ${drag ? `data-drag="${drag}"` : ''}>${pic}<b>${n}</b><small>${d}</small>
    <div class="bt-chips">${lock ? `<span class="bt-c lk">🔒 ${lock}</span>` : `${cost ? chip(LUMEN, cost[0], can.l !== false) + chip(EMBER, cost[1], can.x !== false) : ''}${cost && !cost[0] && !cost[1] ? '<span class="bt-c">Free</span>' : ''}${time ? `<span class="bt-c t">⏱ ${time}</span>` : ''}${count ? `<span class="bt-c n">${count}</span>` : ''}`}</div>${act}</div>`;
}
const lvDays = n => `${n} day${n === 1 ? '' : 's'}`;
document.addEventListener('click', e => {
  const el = e.target.closest('[data-lv]'); if (!el) return;
  const a = el.dataset.lv;
  if (a === 'tab') { ui.btTab = { ...(ui.btTab || {}), [el.dataset.i]: el.dataset.v }; if (typeof sfx === 'function') sfx('tab'); render(); }
  else if (a === 'deco') { ui.tfBrush = el.dataset.v; ui.tfCat = HX_TF.deco[el.dataset.v]?.c || ui.tfCat; Object.assign(ui, { isPanel: null }); hxStartPlace({ id: 'tf', mode: 'tool', n: 0, brush: el.dataset.v }); }
  else if (a === 'info') { ui.bpInfo = !ui.bpInfo; render(); }
});
// drag a card onto the island to place it (a tap still picks it up and follows the mouse)
let LV_DRAG = null;
document.addEventListener('pointerdown', e => { const c = e.button === 0 && e.target.closest('.bt-card[data-drag]'); LV_DRAG = c ? { id: c.dataset.drag, x: e.clientX, y: e.clientY, house: !!c.closest('.bt-tray.house') } : null; }, true);
document.addEventListener('pointermove', e => {
  const D0 = LV_DRAG; if (!D0 || Math.abs(e.clientX - D0.x) + Math.abs(e.clientY - D0.y) < 14) return;
  LV_DRAG = null;
  if (D0.house) { const it = hiItem(D0.id); if (!it || !hiAmLeader() || hiCanStart(HI.doc, it, today())) return; }
  else { const it = hxItem(D0.id); if (!it || hxLv() < it.u || !hxCan(it.l, it.x)) return; }
  hxStartPlace({ id: D0.id, mode: 'new', rot: 0, drag: true });
}, true);
document.addEventListener('pointerup', () => { LV_DRAG = null; }, true);

// ---------- the building popup ----------
// rows: [{ n, now, next, f }] (f = how full the bar is now, fn = next); nx: { lv, pic, cost, ok, time, need, btn } or null
function lvPop({ e, pic, n, lv, max, tags = '', close, collect = '', rows = [], nx, acts = '', info = '', look }) {
  const statCol = (h, key, cls) => `<div class="bp-col ${cls}"><small>${h}</small>${rows.map(r => `<div class="bp-st"><span>${r.n}</span><b>${r[key]}</b><i><u style="width:${Math.round(Math.min(1, key === 'now' ? r.f : r.fn) * 100)}%"></u></i></div>`).join('') || `<div class="bp-st"><span>${key === 'now' ? LV_LOOK[lv - 1] : LV_LOOK[nx.lv - 1]}</span></div>`}</div>`;
  const up = nx ? `<div class="bp-up"><div class="bp-cmp">${statCol(`Now · level ${lv}`, 'now', '')}<div class="bp-arr">➜</div>${statCol(`Level ${nx.lv}`, 'next', 'next')}<div class="bp-prev">${nx.pic}<small>${LV_LOOK[nx.lv - 1]}</small></div></div>
    <div class="bp-need">${nx.cost}${nx.time ? `<span class="bt-c t">⏱ ${nx.time}</span>` : ''}${nx.need ? `<span class="bt-c lk">🔒 ${nx.need}</span>` : ''}</div></div>` : '';
  return `<div class="ishud is-bc ispop bp"><div class="bp-h">${pic || `<span class="ise">${e}</span>`}<div><b>${n}</b> ${lvStars(lv, max)}<div class="bp-tags">${tags}</div>${look ? `<div class="muted small-text">${look}</div>` : ''}</div><button class="isx" ${close} title="Close">✕</button></div>
    ${collect}${up}${!nx && lv >= max ? `<div class="bp-max">⭐ Max level: ${LV_LOOK[max - 1].toLowerCase()}</div>${rows.length ? `<div class="bp-up"><div class="bp-cmp one">${statCol(`Level ${lv}`, 'now', '')}</div></div>` : ''}` : ''}${ui.bpInfo && info ? `<div class="bp-info">${info}</div>` : ''}<div class="ispop-a">${acts}${info ? `<button class="btn small ghost ${ui.bpInfo ? 'on' : ''}" data-lv="info">ℹ️ Info</button>` : ''}</div></div>`;
}
// stat rows for a perk object at level cur and the next (house 'at' counts whole fights)
function lvRows(b, cur, nx, M = IS_LVM) {
  const out = [], top = M[M.length - 1];
  for (const [k, v] of Object.entries(b || {})) {
    const f = k === 'at' ? [0, 'House fights a week', x => `+${x}`] : IS_EARN[k] || (typeof FT_BUFF === 'object' && FT_BUFF[k]); if (!f) continue;
    const val = m => k === 'hp' || k === 'rg' || k === 'cl' || k === 'ce' || k === 'at' ? Math.round(v * m) : Math.round(v * m * 1000) / 1000, txt = m => f[2](val(m));
    out.push({ n: f[1], now: txt(M[cur - 1]), next: nx ? txt(M[nx - 1]) : '', f: val(M[cur - 1]) / (v * top), fn: nx ? val(M[nx - 1]) / (v * top) : 0 });
  }
  return out;
}
const lvCostChips = (l, x, cl, cx) => `${l ? `<span class="bt-c ${cl ? '' : 'no'}">${LUMEN} ${Math.round(l).toLocaleString()}</span>` : ''}${x ? `<span class="bt-c ${cx ? '' : 'no'}">${EMBER} ${Math.round(x).toLocaleString()}</span>` : ''}`;

// ---------- the builder bar ----------
// rows: [{ e, n, lv, r (ready date), sel (attrs to jump there) }]
function lvBuilders(rows, n, house) {
  const chips = [];
  for (let i = 0; i < n; i++) { const r = rows[i];
    chips.push(r ? `<button class="bb-b busy" ${r.sel} title="Jump to ${esc(r.n)}"><i>👷</i><span><b>${r.e} ${esc(r.n)}</b><small>${r.lv > 1 ? `→ level ${r.lv}` : 'building'} · ${isTimeLeft(r.r)}</small></span></button>` : `<div class="bb-b"><i>💤</i><span><b>Free builder</b><small>${house ? 'ready for a project' : 'ready to build'}</small></span></div>`); }
  return `<div class="ishud is-tc bbar ${house ? 'house' : ''}">${chips.join('')}</div>`;
}

// ---------- the reveal when an upgrade finishes ----------
// lvs: { building key: [level, hex] } for one island; any level that went up since last time gets dust and sparkles
function lvRevealCheck(id, lvs) {
  let seen = {}; try { seen = JSON.parse(localStorage.getItem('lvSeen:' + id) || '{}'); } catch (e) { }
  const now = Object.fromEntries(Object.entries(lvs).map(([k, v]) => [k, v[0]]));
  if (JSON.stringify(now) === JSON.stringify(seen)) return [];
  const up = Object.keys(lvs).filter(k => seen[k] && lvs[k][0] > seen[k]).map(k => lvs[k][1]);
  try { localStorage.setItem('lvSeen:' + id, JSON.stringify(now)); } catch (e) { }
  if (up.length) setTimeout(() => { up.forEach((k, i) => setTimeout(() => lvReveal(k), i * 500)); if (typeof sfx === 'function') sfx('levelup'); }, 350);
  return up;
}
function lvReveal(k) {
  if (!window.THREE || !IS3.scene || typeof hxFx !== 'function') return;
  hxFx('drop', k); const [x, z] = hxPos(...hxQR(k)), t0 = performance.now();
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * 6.28, m = is3mesh(new THREE.OctahedronGeometry(.09, 0), i % 3 ? '#ffd86b' : '#ffffff', x, .4, z, IS3.scene, true);
    m.castShadow = false; m.material = m.material.clone(); m.material.transparent = true;
    const sp = .5 + (i % 4) * .25; HX3.fx.push({ o: m, t0, a, x, z, fn: p => { m.position.set(x + Math.cos(a + p * 2) * (.5 + p * .8), .4 + p * 3 * sp, z + Math.sin(a + p * 2) * (.5 + p * .8)); m.material.opacity = 1 - p; m.rotation.y = p * 6; } });
  }
  if (typeof hxLoop === 'function') hxLoop();
}
