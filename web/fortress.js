'use strict';
/* House fortress tiers and the trophy hall (2.114, roadmap R5 leftovers; feedback-16nov/plan-2.md section 14).
   The house island STARTS SMALL and grows in tiers as the house levels up (existing houses start at the tier
   their level already earns, so nobody loses anything):
     Camp (house level 1-2): a wooden palisade round the great hall, a campfire with tents, a wooden watchtower.
     Stronghold (3-5): a stone keep under the great hall with three towers, stone watchtowers on the shore, a training yard.
     Castle (6-8): a curtain wall round the whole island on a stone sea wall, corner towers and six gatehouses.
     Citadel (9+): six keep towers, catapult towers along the walls and gold banners.
   All of it is look only: it blocks no hex, and the camp pieces stand on empty grass and move if something is built there.
   The trophy hall is a second free building on the house island (like the great hall: it can't be moved or
   built over). Every boss the house has beaten stands in front of it as a gold statue, with empty plinths for the
   rest. Tapping it opens the trophy list. It takes the nearest empty grass hex to the great hall. */

const HH_TIERS = [
  { id: 'camp', n: 'Camp', e: '⛺', lv: 1, d: 'A wooden palisade, a campfire with tents and a watchtower.' },
  { id: 'hold', n: 'Stronghold', e: '🛡️', lv: 3, d: 'A stone keep with three towers, stone watchtowers on the shore and a training yard.' },
  { id: 'castle', n: 'Castle', e: '🏰', lv: 6, d: 'A curtain wall round the whole island, with corner towers and six gatehouses.' },
  { id: 'citadel', n: 'Citadel', e: '👑', lv: 9, d: 'Six keep towers, catapult towers along the walls and gold banners.' },
];
const hhTierOf = (lv = hiLevel()) => { let i = 0; HH_TIERS.forEach((t, j) => { if (lv >= t.lv) i = j; }); return i; };
const hhTier = (lv = hiLevel()) => HH_TIERS[hhTierOf(lv)];
const hhTierNext = (lv = hiLevel()) => HH_TIERS[hhTierOf(lv) + 1] || null;

// ---------- where things stand ----------
// empty grass on the house island: no building, road, wall, painted terrain or free building
function hhOpenGrass(k, st, L = hxW(st).land()) {
  if (k === '0,0') return false;
  const h = L.get(k); if (!h || h.t !== 'grass') return false;
  if (st.b[k] || st.__occ?.[k] || st.road.includes(k)) return false;
  const tf = st.tf?.[k]; if (tf && (tf.t || tf.h || tf.d)) return false;
  return true;
}
// hexes by distance from the great hall, in a fixed order, so the same island always gives the same spots
const HH_ORDER = (() => { let o = null; return () => o || (o = (() => { const a = []; for (let q = -12; q <= 12; q++) for (let r = -12; r <= 12; r++) { const d = hxDist(q, r); if (d >= 2 && d <= 6) a.push([hxK(q, r), d, Math.atan2(...hxPos(q, r).reverse())]); } return a.sort((x, y) => x[1] - y[1] || ((x[2] + 7) % 6.283) - ((y[2] + 7) % 6.283)).map(x => x[0]); })()); })();
// the trophy hall's hex: kept for the session once picked, as long as it stays free
const HH_TH = {};
function hhTrophySpot(st) {
  const h = hhHid() || '-', L = hxW(st).land(), was = HH_TH[h];
  if (was && hhOpenGrass(was, st, L)) return was;
  // ring 2 first, then further out
  const k = HH_ORDER().find(kk => hxDist(...hxQR(kk)) >= 2 && hhOpenGrass(kk, st, L)) || null;
  return (HH_TH[h] = k);
}
// the camp's pieces: the first open grass hexes after the trophy hall (fire with tents, watchtower or training yard)
function hhCampSpots(st, n = 2) {
  const L = hxW(st).land(), th = hhWorld().free[1]?.at, out = [];
  for (const k of HH_ORDER()) { if (out.length >= n) break; if (k !== th && hxDist(...hxQR(k)) <= 4 && hhOpenGrass(k, st, L) && !out.some(o => hxNb(o).includes(k))) out.push(k); }
  return out;
}

// ---------- the dressing, by tier (called from hhDress) ----------
function hhFortDress(W, add, rnd, col, st) {
  const lv = hiLevel(), T = hhTierOf(lv), low = hxLow(), hc = hsHouse(hhHid())?.col || '#ffd43b';
  const r2 = seeded('hh-tier-' + hhHid()), s = hhWorld().free[0].s || 1;
  const kr = Math.max(1.35, 1.08 * s + .25);
  if (T === 0) hhPalisade(W, st, kr + .05);
  else {
    // the keep: a stone plinth under the great hall, towers round it, banners
    is3mesh(new THREE.CylinderGeometry(1.55, 1.7, .3, 6), '#9a958b', 0, .15, 0, W).rotation.y = Math.PI / 6;
    const nt = T >= 3 ? 6 : 3;
    for (let i = 0; i < nt; i++) { const a = i / nt * Math.PI * 2 + Math.PI / 6, t = hxModel(T >= 3 ? 'building_tower_B' : 'building_tower_A', col); t.position.set(Math.cos(a) * kr, .25, Math.sin(a) * kr); t.scale.setScalar(T >= 3 ? .45 : .5); W.add(t); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 2, f = hxModel('flag_' + col, col); f.position.set(Math.cos(a) * (kr + .15), .3, Math.sin(a) * (kr + .15)); f.scale.setScalar(2.6); f.rotation.y = -a; W.add(f); }
  }
  // the camp pieces on open grass near the hall
  const sp = hhCampSpots(st, 2);
  if (sp[0]) T === 0 ? hhCampfire(W, add, sp[0], r2, low) : hhYard(W, add, sp[0], col, r2);
  if (sp[1] && T <= 1) T === 0 ? hhWatchtower(W, sp[1], hc) : (() => { const g = add('building_tower_A', sp[1], 0, 0, .8); g.userData.deco = 1; })();
  if (T >= 2) hhCurtain(W, add, col, hc, T, low);
  else if (T === 1) hhShoreTowers(W, add, col, r2);
}
// a ring of sharpened stakes round the great hall, open where a road leaves it
function hhPalisade(W, st, R) {
  const b = usBucket(), wood = '#7a5638', tip = '#9b7653';
  for (let i = 0; i < 6; i++) {
    const n = hxK(...HX_DIRS[i]), road = st.road.includes(n), a = i * Math.PI / 3, cx = Math.cos(a) * R, cz = Math.sin(a) * R, tx = -Math.sin(a), tz = Math.cos(a), half = R * .577;
    const N = 9;
    for (let j = 0; j < N; j++) {
      const u = (j + .5) / N * 2 - 1; if (road && Math.abs(u) < .34) continue; // a gate gap for the road
      const x = cx + tx * u * half, z = cz + tz * u * half, h = .42 + ((i * 7 + j * 3) % 5) * .03;
      usPut(b, new THREE.CylinderGeometry(.045, .05, h, 5), wood, x, h / 2, z);
      usPut(b, new THREE.ConeGeometry(.045, .1, 5), tip, x, h + .05, z);
    }
    usPut(b, new THREE.BoxGeometry(.04, .04, half * 2).rotateY(-a), wood, cx, .3, cz); // the rail that holds them
    if (road) for (const u of [-.4, .4]) usPut(b, new THREE.CylinderGeometry(.07, .07, .62, 6), '#5b4232', cx + tx * u * half, .31, cz + tz * u * half);
  }
  usMesh(b, 'rock', W);
}
// a campfire with stones, logs to sit on and two tents
function hhCampfire(W, add, k, r, low) {
  const [x, z] = hxPos(...hxQR(k)), g = new THREE.Group(); g.position.set(x, 0, z); W.add(g);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; is3mesh(new THREE.DodecahedronGeometry(.07, 0), '#8f8a81', Math.cos(a) * .22, .04, Math.sin(a) * .22, g); }
  for (let i = 0; i < 3; i++) { const m = is3mesh(new THREE.CylinderGeometry(.035, .035, .34, 5), '#5b4232', 0, .06, 0, g); m.rotation.set(Math.PI / 2, i * 1.05, 0); m.rotation.order = 'YXZ'; }
  const fl = is3mesh(new THREE.ConeGeometry(.12, .34, 6), '#ff922b', 0, .22, 0, g, true), fl2 = is3mesh(new THREE.ConeGeometry(.07, .22, 6), '#ffe066', 0, .2, 0, g, true);
  if (!low) { HX3.anim.push({ o: fl, flick: 0 }); HX3.anim.push({ o: fl2, flick: 1.3 }); }
  for (const a of [.6, 2.4, 4.3]) { const m = is3mesh(new THREE.CylinderGeometry(.06, .06, .36, 6), '#6b4c33', Math.cos(a) * .55, .06, Math.sin(a) * .55, g); m.rotation.set(0, -a, Math.PI / 2); }
  for (const [a, rr] of [[1.5, .95], [3.4, .95]]) { const t = hxModel('tent', hxCol()); t.position.set(x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr); t.rotation.y = -a - Math.PI / 2; t.scale.setScalar(.8); W.add(t); }
  const bar = hxModel('barrel', hxCol()); bar.position.set(x + .7, 0, z - .6); bar.scale.setScalar(.9); W.add(bar);
}
// a wooden watchtower on four legs with a little roof and a banner
function hhWatchtower(W, k, hc) {
  const [x, z] = hxPos(...hxQR(k)), g = new THREE.Group(); g.position.set(x, 0, z); W.add(g);
  const wood = '#6b4c33', dark = '#4a3426';
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const m = is3mesh(new THREE.CylinderGeometry(.04, .055, 1.5, 5), wood, a * .26, .75, b * .26, g); m.rotation.set(b * -.06, 0, a * .06); }
  for (const y of [.45, .95]) { is3mesh(new THREE.BoxGeometry(.6, .04, .04), dark, 0, y, .26, g); is3mesh(new THREE.BoxGeometry(.6, .04, .04), dark, 0, y, -.26, g); is3mesh(new THREE.BoxGeometry(.04, .04, .6), dark, .26, y, 0, g); is3mesh(new THREE.BoxGeometry(.04, .04, .6), dark, -.26, y, 0, g); }
  is3mesh(new THREE.BoxGeometry(.72, .06, .72), '#8a6a4a', 0, 1.5, 0, g);
  for (const [w, d, px, pz] of [[.72, .04, 0, .35], [.72, .04, 0, -.35], [.04, .72, .35, 0], [.04, .72, -.35, 0]]) is3mesh(new THREE.BoxGeometry(w, .22, d), '#7a5638', px, 1.64, pz, g);
  const roof = is3mesh(new THREE.ConeGeometry(.6, .45, 4), is3shade(hc, .8), 0, 2.1, 0, g); roof.rotation.y = Math.PI / 4;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) is3mesh(new THREE.CylinderGeometry(.025, .025, .4, 4), dark, a * .3, 1.75, b * .3, g);
  is3mesh(new THREE.CylinderGeometry(.015, .015, .5, 4), dark, 0, 2.5, 0, g);
  is3mesh(new THREE.BoxGeometry(.26, .16, .01), hc, .13, 2.64, 0, g);
  is3mesh(new THREE.BoxGeometry(.1, .14, .05), '#ffcf70', 0, 1.62, .36, g, true);
}
// a training yard: a weapon rack, targets and supplies
function hhYard(W, add, k, col, r) {
  const g1 = add('weaponrack', k, 1, 0, 1); g1.position.x -= .45; g1.position.z -= .25;
  const g2 = add('target', k, 2, 0, 1); g2.position.x += .5; g2.position.z += .2;
  const g3 = add('barrel', k, 0, 0, .9); g3.position.x -= .3; g3.position.z += .55;
  const g4 = add('crate_A_small', k, 1, 0, 1); g4.position.x += .15; g4.position.z -= .6;
}
// Stronghold: stone watchtowers on rocks just off the shore (three, round the island)
function hhShoreTowers(W, add, col, r) {
  const R = HH_R + 1;
  for (let i = 0; i < 3; i++) {
    const k = hxK(HX_DIRS[i * 2 + 1][0] * R, HX_DIRS[i * 2 + 1][1] * R), [x, z] = hxPos(...hxQR(k));
    const rock = is3mesh(is3rock(new THREE.CylinderGeometry(.9, 1.15, 1.1, 6, 2), r, .25, .5), '#8f8a81', x, -.35, z, W); rock.castShadow = false;
    const t = hxModel('building_tower_A', col); t.position.set(x, .2, z); t.scale.setScalar(.85); W.add(t);
    const f = hxModel('flag_' + col, col); f.position.set(x + .5, .2, z); f.scale.setScalar(1.6); W.add(f);
  }
}
// Castle and Citadel: a curtain wall on a stone sea wall all round the island, towers on the corners, a gatehouse
// in the middle of each side; the Citadel adds catapult towers and gold banners
function hhCurtain(W, add, col, hc, T, low) {
  const R = HH_R + 1, ring = [];
  for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) if (hxDist(q, r) === R) { const [x, z] = hxPos(q, r); ring.push([hxK(q, r), Math.atan2(z, x), x, z]); }
  ring.sort((a, b) => a[1] - b[1]);
  const corner = new Set(HX_DIRS.map(([a, b]) => hxK(a * R, b * R)));
  // which hexes are the middle of a side (gatehouses), and a third of the way along (Citadel catapults)
  const side = new Map(); let ci = ring.findIndex(x => corner.has(x[0])); const N = ring.length;
  for (let s = 0; s < 6; s++) for (let j = 0; j < R; j++) side.set(ring[(ci + s * R + j) % N][0], j);
  const b = usBucket();
  for (const [k, , x, z] of ring) usPut(b, new THREE.CylinderGeometry(1.16, 1.22, .9, 6).rotateY(Math.PI / 6), '#8f8a81', x, -.38, z);
  usMesh(b, 'rock', W);
  for (let i = 0; i < N; i++) {
    const [k, , x, z] = ring[i], [, , nx, nz] = ring[(i + 1) % N], j = side.get(k), gate = j === Math.floor(R / 2);
    const a = Math.atan2(nz - z, nx - x), d = Math.round(a / (Math.PI / 3)), rot = ((d % 6) + 6) % 6;
    const g = hxModel(gate ? 'wall_straight_gate' : 'wall_straight', col); g.position.set(x + Math.cos(rot * Math.PI / 3) * (gate ? .5 : 1), .07, z + Math.sin(rot * Math.PI / 3) * (gate ? .5 : 1)); g.rotation.y = -rot * Math.PI / 3; W.add(g);
    if (gate) { const g2 = hxModel('wall_straight', col); g2.position.set(x + Math.cos(rot * Math.PI / 3) * 1.5, .07, z + Math.sin(rot * Math.PI / 3) * 1.5); g2.rotation.y = -rot * Math.PI / 3; g2.scale.set(.5, 1, 1); W.add(g2); }
    if (corner.has(k)) {
      const t = hxModel(T >= 3 ? 'building_tower_B' : 'building_tower_A', col); t.position.set(x, .07, z); t.scale.setScalar(T >= 3 ? 1 : .95); W.add(t);
      const f = hxModel('flag_' + col, col); f.position.set(x * 1.02, .07, z * 1.02); f.scale.setScalar(T >= 3 ? 2.6 : 2); W.add(f);
      if (T >= 3) { const c = is3mesh(new THREE.OctahedronGeometry(.18, 0), '#ffd43b', x, 3.3, z, W, true); c.scale.y = 1.5; if (!low) HX3.anim.push({ o: c, spin: .8 }); }
    } else if (T >= 3 && (j === 2 || j === R - 2)) { const t = hxModel('building_tower_catapult', col); t.position.set(x, .07, z); t.rotation.y = -Math.atan2(z, x) + Math.PI / 2; t.scale.setScalar(.8); W.add(t); }
    if (gate && !low) for (const sgn of [-1, 1]) { // braziers by each gate
      const px = x + Math.cos(rot * Math.PI / 3 + sgn * Math.PI / 2) * .45 - Math.cos(Math.atan2(z, x)) * .5, pz = z + Math.sin(rot * Math.PI / 3 + sgn * Math.PI / 2) * .45 - Math.sin(Math.atan2(z, x)) * .5;
      is3mesh(new THREE.CylinderGeometry(.08, .05, .3, 6), '#4a4550', px, .22, pz, W);
      const fl = is3mesh(new THREE.ConeGeometry(.07, .18, 5), '#ff922b', px, .45, pz, W, true); HX3.anim.push({ o: fl, flick: px });
    }
  }
}

// ---------- the trophy hall ----------
// a small gallery with a columned porch in front, the house colour on its roof, a gold cup on top, and a court
// of plinths in front: a gold statue on each beaten boss's, the rest empty
function hhTrophyModel(hc = '#ffd43b') {
  const g = new THREE.Group(), M = (geo, c, x, y, z, glow) => is3mesh(geo, c, x, y, z, g, glow), sh = f => is3shade(hc, f);
  const stone = '#d6cfbf', stoneD = '#9a958b', gold = '#ffd43b';
  M(new THREE.CylinderGeometry(1.02, 1.08, .14, 6), stoneD, 0, .07, 0).rotation.y = Math.PI / 6;
  M(new THREE.CylinderGeometry(.94, .98, .08, 6), stone, 0, .18, 0).rotation.y = Math.PI / 6;
  // the gallery at the back
  const y0 = .22, W = 1.2, D = .44, H = .5, zc = -.42;
  M(new THREE.BoxGeometry(W, H, D), stone, 0, y0 + H / 2, zc);
  M(new THREE.BoxGeometry(W + .08, .06, D + .08), stoneD, 0, y0 + H + .03, zc);
  const sp = new THREE.Shape(); sp.moveTo(-(D + .3) / 2, 0); sp.lineTo((D + .3) / 2, 0); sp.lineTo(0, .3); sp.closePath();
  const rg = new THREE.ExtrudeGeometry(sp, { depth: W + .14, bevelEnabled: false }); rg.translate(0, 0, -(W + .14) / 2); rg.rotateY(Math.PI / 2);
  M(rg, sh(.85), 0, y0 + H + .06, zc + .08);
  M(new THREE.BoxGeometry(W + .16, .04, .05), gold, 0, y0 + H + .36, zc + .08);
  // the porch: four columns and a beam, a dark doorway with a gold arch
  for (const x of [-.48, -.16, .16, .48]) { M(new THREE.CylinderGeometry(.045, .05, H, 8), '#f1e7d0', x, y0 + H / 2, zc + D / 2 + .1); M(new THREE.BoxGeometry(.12, .04, .12), stoneD, x, y0 + .02, zc + D / 2 + .1); }
  M(new THREE.BoxGeometry(W + .04, .07, .16), stone, 0, y0 + H, zc + D / 2 + .08);
  M(new THREE.BoxGeometry(.24, .32, .02), '#3b2a20', 0, y0 + .16, zc + D / 2 + .005);
  M(new THREE.TorusGeometry(.12, .02, 4, 10, Math.PI), gold, 0, y0 + .32, zc + D / 2 + .015);
  for (const x of [-.32, .32]) { M(new THREE.BoxGeometry(.12, .3, .02), hc, x, y0 + .3, zc + D / 2 + .012); M(new THREE.CylinderGeometry(.03, .03, .02, 8), gold, x, y0 + .33, zc + D / 2 + .025).rotation.x = Math.PI / 2; }
  // the gold cup on the roof
  const cy = y0 + H + .38;
  M(new THREE.CylinderGeometry(.05, .09, .04, 10), gold, 0, cy + .02, zc + .08);
  M(new THREE.CylinderGeometry(.02, .02, .1, 6), gold, 0, cy + .08, zc + .08);
  const cup = M(new THREE.CylinderGeometry(.13, .06, .16, 12), gold, 0, cy + .2, zc + .08, true);
  for (const s of [-1, 1]) M(new THREE.TorusGeometry(.05, .014, 4, 8), gold, s * .14, cy + .21, zc + .08, true).rotation.y = 0;
  // the court of plinths and statues
  const beat = hhTrophyCount(), list = typeof HS_BOSSES === 'object' ? HS_BOSSES : [];
  const spots = [[-.6, .12], [-.2, .12], [.2, .12], [.6, .12], [-.45, .56], [-.15, .56], [.15, .56], [.45, .56]];
  list.slice(0, 8).forEach((b, i) => {
    const [x, z] = spots[i], n = beat[b.n] || 0;
    M(new THREE.BoxGeometry(.2, .1, .2), n ? stone : stoneD, x, y0 + .05, z);
    if (n) M(new THREE.BoxGeometry(.22, .02, .22), gold, x, y0 + .1, z, true);
    if (n && typeof is3bossModel === 'function') { const m = new THREE.Group(); m.position.set(x, y0 + .11, z); m.scale.setScalar(.1); m.rotation.y = (i % 2 ? -.25 : .25); try { is3bossModel(m, b.n, 'gold'); } catch (e) { } g.add(m); }
  });
  g.userData.anim = [{ fn: t => { cup.rotation.y = t * .6; } }];
  g.userData.top = y0 + H + .7;
  return g;
}
// how many times the house has beaten each boss
function hhTrophyCount() { const o = {}; for (const t of (typeof biTrophies === 'function' ? biTrophies() : [])) o[t.n] = (o[t.n] || 0) + 1; return o; }
// the trophy hall's window
function hhTrophyHtml() {
  const all = typeof biTrophies === 'function' ? biTrophies() : [], beat = hhTrophyCount(), list = typeof HS_BOSSES === 'object' ? HS_BOSSES : [];
  const nb = list.filter(b => beat[b.n]).length;
  const rows = list.map(b => {
    const n = beat[b.n] || 0, last = all.find(t => t.n === b.n);
    return `<div class="hhtro ${n ? 'won' : ''}"><b>${n ? b.e : '❔'}</b><div><span>${esc(hsBossName(b))}</span><small>${n ? `Beaten ${n === 1 ? 'once' : n + ' times'} · last the week of ${fmtDate(last.wk)}` : 'Not beaten yet: an empty plinth'}</small></div>${n ? '<i>🏆</i>' : ''}</div>`;
  }).join('');
  return `<p>Every boss your house has beaten stands here as a gold statue. <b>${nb} of ${list.length}</b> so far.</p><div class="hhtros">${rows}</div><p class="muted small-text">A boss joins the hall the week your house brings it down in the Warband fights.</p>`;
}
// the fortress line in the great hall's window
function hhTierHtml(lv = hiLevel()) {
  const t = hhTier(lv), nx = hhTierNext(lv);
  return `<p class="small-text">${t.e} Your fortress is a <b>${t.n}</b>: ${t.d.charAt(0).toLowerCase() + t.d.slice(1)}${nx ? ` It grows into a <b>${nx.n}</b> at house level ${nx.lv}.` : ' That\'s the biggest it gets.'}</p>`;
}
// a note when the fortress grows (the first time you see each house, it just remembers the tier)
function hhTierCheck() {
  const h = hhHid(); if (!h || !HI.doc || (typeof SG_VIS !== 'undefined' && SG_VIS)) return;
  const s = D.settings.hhTier || (D.settings.hhTier = {}), i = hhTierOf();
  if (s[h] == null) { s[h] = i; save(); return; }
  if (i > s[h]) { s[h] = i; save(); const t = HH_TIERS[i]; toast(`${t.e} Your fortress grew into a ${t.n}`, t.d); if (typeof sfx === 'function') sfx('levelup'); }
  else if (i < s[h]) { s[h] = i; save(); }
}
