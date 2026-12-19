'use strict';
/* 2.133 New island buildings (siege-troops plan, stage I2, section 4d). Loaded after siege4.js.
   Your island:
   - 🌱 Study Garden (level 4): grows Lumen on each day you hit your daily study goal, more on a streak. Tap to harvest.
   - ⛲ Streak Fountain (level 11): saves your study streak from one missed day a week (from level 2 your
     training streak too, twice a week at level 5). studyStreak (app.js) and comboInfo (prs.js) ask i2Ftn().
   - 🏆 Trophy Hall (level 13): your records, fitness PRs and the bosses your house has beaten. Looks only.
   - 🛶 Sky Dock (level 3): fly to the house island, the boss island or the Plaza.
   - 🐾 Critter Pen (level 5): your troops wander about in it. More of them at each level.
   - 🎯 Practice Range (level 9): a practice siege on the fortified test island, stronger fortresses at higher levels.
   - 🧱 Stone wall levels: all your walls go up a level together (instant), and the closed ring gets stronger.
   House island:
   - ⚔️ War Room (house level 3): needed to call a siege vote; each level takes 10% off the war chest.
   - 🚪 Gatehouse (3): gates get tougher and guards come out to meet attackers from further away.
   - 🍲 Mess Hall (4): guards are back to full health for every enemy run, a little tougher each level, +1 guard post at level 5.
   - 🗿 Hall of Heroes (5): statues of the house's top contributors. Looks only.
   - 🏮 House decorations: banners, statues, lanterns and more, placed by the Architect or Warlord from the pool.
   - 🧱 Wall levels: every wall and gate on the house island goes up a level together, from the pool.
   Every new building has its own model and adds its own parts at each level (it.lvx, called from lvDress)
   on top of the shared level parts. All numbers are in I2. */

const I2 = {
  garden: { l: 12, cap: 7, streak: .05, streakMax: .5 }, // Lumen a goal day at level 1 (× perk strength), days it holds, +5% a streak day up to +50%
  ftn: [1, 1, 1, 1, 2],                                 // saves a week, by level (training too from level 2)
  range: [3, 4, 5, 6, 7],                               // fortress level you practise against
  pen: [2, 3, 4, 5, 6],                                 // troops in the pen
  war: [1, .9, .8, .7, .6],                             // war chest, by War Room level
  gate: [1.3, 1.6, 1.9, 2.2, 2.5], see: [.2, .4, .6, .8, 1], // gate strength, extra guard sight (hexes)
  mess: [1.05, 1.1, 1.15, 1.2, 1.25],                   // guard health
  heroes: [2, 3, 4, 5, 6],                              // statues
  wallR: [.03, .045, .06, .072, .084],                  // your walls: damage taken off with a closed ring
  hdeco: ['flag', 'banner', 'lamp', 'lamps', 'flowers', 'bed', 'tree', 'bench', 'barrels', 'campfire', 'tent', 'stall', 'well', 'statue', 'fountain', 'gazebo'], hdecoK: 2, // house decorations (× price, from the pool)
};
const I2_CSS = { blue: '#4dabf7', red: '#fa5252', green: '#51cf66', yellow: '#fcc419' };
const i2lv = (a, lv) => a[Math.max(0, Math.min(a.length - 1, (lv || 1) - 1))];

// ---------- models ----------
const I2M = {
  plate(g, r, col, y = 0, h = .08) { const m = is3mesh(new THREE.CylinderGeometry(r, r * 1.03, h, 6), col, 0, y + h / 2, 0, g); m.rotation.y = Math.PI / 6; return m; },
  part(g, name, col, x, z, r = 0, s = 1, y = 0) { const p = hxModel(name, col); p.position.set(x, y, z); p.rotation.y = r; p.scale.setScalar(s); g.add(p); return p; },
  figure(g, c, x, z, s = 1, glow) { // a little stone or gold figure (statues, stand-ins)
    is3mesh(new THREE.CylinderGeometry(.07 * s, .1 * s, .26 * s, 6), c, x, .13 * s, z, g, glow);
    is3mesh(new THREE.SphereGeometry(.065 * s, 8, 6), c, x, .33 * s, z, g, glow);
  },
  cup(g, x, y, z, s = 1) { const gold = '#ffd43b';
    is3mesh(new THREE.CylinderGeometry(.05 * s, .08 * s, .04 * s, 8), gold, x, y + .02 * s, z, g);
    is3mesh(new THREE.CylinderGeometry(.018 * s, .018 * s, .08 * s, 6), gold, x, y + .08 * s, z, g);
    is3mesh(new THREE.CylinderGeometry(.11 * s, .05 * s, .14 * s, 10), gold, x, y + .19 * s, z, g, true);
  },
};
const I2_MAKE = {
  garden(col) {
    const g = new THREE.Group(); I2M.plate(g, .9, '#8a6a48');
    for (const [x, z] of [[-.42, -.3], [0, -.3], [.42, -.3], [-.42, .22], [0, .22], [.42, .22]]) {
      is3mesh(new THREE.BoxGeometry(.32, .1, .4), '#5c4030', x, .13, z, g);
      for (const dz of [-.1, .1]) is3mesh(new THREE.IcosahedronGeometry(.08, 0), '#4caf50', x, .24, z + dz, g);
    }
    const p = is3mesh(new THREE.CylinderGeometry(.025, .03, .7, 5), '#6b4a2e', .72, .35, .45, g); p.castShadow = true;
    is3mesh(new THREE.OctahedronGeometry(.08, 0), '#7fdcff', .72, .76, .45, g, true);
    I2M.part(g, 'bucket_water', col, -.75, .5, 0, 1.4, .08);
    return g;
  },
  sfount(col) {
    const g = new THREE.Group(), stone = '#d6cfbf';
    I2M.plate(g, .92, '#b8b2a4'); I2M.plate(g, .78, stone, .08, .2);
    const w = is3mesh(new THREE.CylinderGeometry(.68, .68, .04, 6), '#4dabf7', 0, .27, 0, g, true); w.rotation.y = Math.PI / 6; w.material = w.material.clone(); w.material.emissiveIntensity = .35;
    is3mesh(new THREE.CylinderGeometry(.12, .16, .55, 8), stone, 0, .5, 0, g);
    is3mesh(new THREE.CylinderGeometry(.34, .14, .12, 10), stone, 0, .82, 0, g);
    const s = is3mesh(new THREE.ConeGeometry(.08, .35, 6), '#a5d8ff', 0, 1.05, 0, g, true); HX3.anim.push({ o: s, flick: 1.3 });
    return g;
  },
  trophyh(col) {
    const g = new THREE.Group(), stone = '#e3ddd0', hc = I2_CSS[col] || '#4dabf7';
    I2M.plate(g, .95, '#9a958b'); I2M.plate(g, .82, stone, .08, .1);
    is3mesh(new THREE.CylinderGeometry(.5, .52, .55, 12), stone, 0, .45, 0, g);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; is3mesh(new THREE.CylinderGeometry(.04, .045, .55, 6), '#f8f1e2', Math.cos(a) * .62, .45, Math.sin(a) * .62, g); }
    is3mesh(new THREE.CylinderGeometry(.68, .68, .07, 12), '#c9c2b5', 0, .76, 0, g);
    is3mesh(new THREE.SphereGeometry(.5, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), hc, 0, .79, 0, g);
    is3mesh(new THREE.BoxGeometry(.22, .3, .04), '#3b2a20', 0, .33, .52, g);
    I2M.cup(g, 0, 1.27, 0, 1.3);
    return g;
  },
  dock(col) {
    const g = new THREE.Group(), wood = '#9c7046';
    is3mesh(new THREE.BoxGeometry(1.5, .1, .7), wood, .1, .35, 0, g);
    for (let i = 0; i < 6; i++) is3mesh(new THREE.BoxGeometry(.05, .02, .72), '#7a5535', -.5 + i * .25, .41, 0, g);
    for (const [x, z] of [[-.55, .3], [-.55, -.3], [.75, .3], [.75, -.3]]) is3mesh(new THREE.CylinderGeometry(.06, .06, .4, 6), '#6b4a2e', x, .2, z, g);
    is3mesh(new THREE.CylinderGeometry(.03, .03, .8, 5), '#6b4a2e', .78, .78, -.3, g);
    I2M.part(g, 'flag_' + col, col, .78, -.3, 0, 1, .55);
    // the airship moored at the end: a balloon over a little boat, bobbing
    const ship = new THREE.Group(); ship.position.set(.35, 0, .62); g.add(ship);
    is3mesh(new THREE.BoxGeometry(.6, .14, .26), '#8d5a34', 0, .62, 0, ship);
    is3mesh(new THREE.BoxGeometry(.5, .04, .22), '#c08552', 0, .7, 0, ship);
    const bal = is3mesh(new THREE.SphereGeometry(.3, 12, 8), I2_CSS[col] || '#4dabf7', 0, 1.18, 0, ship); bal.scale.set(1.4, .9, .9);
    for (const x of [-.18, .18]) is3mesh(new THREE.CylinderGeometry(.01, .01, .4, 3), '#ced4da', x, .9, 0, ship);
    HX3.anim.push({ o: ship, bob: 1, y: 0 });
    I2M.part(g, 'crate_A_small', col, -.35, -.15, .3, 1.3, .4); I2M.part(g, 'barrel', col, -.6, .15, 0, 1.2, .4);
    return g;
  },
  pen(col) {
    const g = new THREE.Group(); I2M.plate(g, .95, '#a38b5c');
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, r = .8, f = I2M.part(g, i === 1 ? 'fence_wood_straight_gate' : 'fence_wood_straight', col, Math.cos(a) * r, Math.sin(a) * r, -a + Math.PI / 2, .9, .08); f.scale.x = .95; }
    is3mesh(new THREE.BoxGeometry(.28, .18, .2), '#f2d16b', -.45, .17, -.25, g);
    is3mesh(new THREE.BoxGeometry(.36, .08, .12), '#7a5535', .45, .12, -.3, g);
    i2PenTroops(g, 2);
    return g;
  },
  range(col) {
    const g = new THREE.Group(); I2M.plate(g, .95, '#b49a6a');
    I2M.part(g, 'tent', col, -.45, -.35, .4, 1.5, .08);
    I2M.part(g, 'target', col, .45, -.35, 0, 1.6, .08);
    I2M.part(g, 'weaponrack', col, -.5, .4, .4, 1.4, .08);
    I2M.part(g, 'bucket_arrows', col, .2, .3, 0, 1.4, .08);
    return g;
  },
  // house
  warroom(col) {
    const g = new THREE.Group(); g.add(hxModel('building_barracks', col));
    I2M.part(g, 'weaponrack', col, .7, .45, -.5, 1.4); I2M.part(g, 'flag_' + col, col, -.7, .5, 0, 1.6);
    return g;
  },
  gatehouse(col) {
    const g = new THREE.Group();
    for (const x of [-.55, .55]) I2M.part(g, 'building_tower_base', col, x, 0, 0, .62);
    I2M.part(g, 'wall_straight_gate', col, 0, 0, 0, 1);
    is3mesh(new THREE.BoxGeometry(.6, .1, .3), '#8f887b', 0, 1.02, 0, g);
    return g;
  },
  messhall(col) {
    const g = new THREE.Group(); g.add(hxModel('building_tavern', col));
    I2M.part(g, 'barrel', col, .72, .5, 0, 1.5); I2M.part(g, 'crate_B_small', col, -.72, .5, .3, 1.6);
    const f = is3mesh(new THREE.ConeGeometry(.08, .2, 5), '#ff922b', .75, .55, -.45, g, true); HX3.anim.push({ o: f, flick: 2.1 });
    return g;
  },
  heroes(col) {
    const g = new THREE.Group(), stone = '#d6cfbf';
    I2M.plate(g, .95, '#9a958b'); I2M.plate(g, .82, stone, .08, .1);
    is3mesh(new THREE.BoxGeometry(1.1, .5, .3), stone, 0, .43, -.45, g);
    is3mesh(new THREE.BoxGeometry(1.18, .06, .36), '#b8b2a4', 0, .71, -.45, g);
    is3mesh(new THREE.BoxGeometry(.3, .5, .03), I2_CSS[col] || '#ffd43b', 0, .43, -.29, g);
    // the statue of the top contributor, in gold
    is3mesh(new THREE.BoxGeometry(.26, .16, .26), '#c9c2b5', 0, .26, .1, g); I2M.figure(g, '#ffd43b', 0, .1, 1.6, true);
    g.children.slice(-2).forEach(m => { m.position.y += .34; });
    return g;
  },
};
// level parts for each new building (called from lvDress in bldlv.js; g is turned with the building)
const I2_LVX = {
  garden(g, lv, col, anim) { // more plants flower, then a trellis, then a glowing Lumen tree
    const n = Math.min(6, (lv - 1) * 2);
    [[-.42, -.3], [0, -.3], [.42, -.3], [-.42, .22], [0, .22], [.42, .22]].slice(0, n).forEach(([x, z], i) => is3mesh(new THREE.OctahedronGeometry(.06, 0), i % 2 ? '#f783ac' : '#ffd43b', x, .34, z, g));
    if (lv >= 3) { const t = is3mesh(new THREE.TorusGeometry(.35, .03, 4, 10, Math.PI), '#6b4a2e', 0, .1, .62, g); t.castShadow = true; for (let i = 0; i < 4; i++) is3mesh(new THREE.IcosahedronGeometry(.06, 0), '#40a447', Math.cos(i / 3 * Math.PI) * .35, .1 + Math.sin(i / 3 * Math.PI) * .35, .62, g); }
    if (lv >= 5) { is3mesh(new THREE.CylinderGeometry(.04, .06, .5, 5), '#8d6e4c', 0, .35, -.03, g); const c = is3mesh(new THREE.IcosahedronGeometry(.2, 0), '#7fdcff', 0, .72, -.03, g, true); if (anim) anim.push({ o: c, spin: .6 }); }
  },
  sfount(g, lv, col, anim) { // more tiers, then a gold rim, then a glowing spout
    const stone = '#d6cfbf';
    if (lv >= 2) is3mesh(new THREE.CylinderGeometry(.24, .1, .09, 10), stone, 0, 1.0, 0, g);
    if (lv >= 3) { is3mesh(new THREE.CylinderGeometry(.08, .1, .2, 8), stone, 0, 1.12, 0, g); is3mesh(new THREE.CylinderGeometry(.16, .08, .07, 10), stone, 0, 1.24, 0, g); }
    if (lv >= 4) { const t = is3mesh(new THREE.TorusGeometry(.79, .03, 3, 6), '#ffc94d', 0, .29, 0, g); t.rotation.set(Math.PI / 2, 0, Math.PI / 6); }
    if (lv >= 5) { const c = is3mesh(new THREE.OctahedronGeometry(.12, 0), '#7fdcff', 0, 1.42, 0, g, true); c.scale.y = 1.6; if (anim) anim.push({ o: c, spin: 1.1 }); }
  },
  trophyh(g, lv) { // a gold cup on a plinth for each level
    for (let i = 0; i < lv - 1; i++) { const a = Math.PI * (.62 + i * .25), x = Math.cos(a) * .8, z = -Math.sin(a) * .8 * -1; is3mesh(new THREE.BoxGeometry(.16, .14, .16), '#c9c2b5', x, .07, z, g); I2M.cup(g, x, .14, z, .8); }
  },
  dock(g, lv, col, anim) { // a second airship at level 3, glowing lanterns on the ships at level 5
    if (lv >= 3) { const s = new THREE.Group(); s.position.set(-.35, .1, -.62); g.add(s); is3mesh(new THREE.BoxGeometry(.45, .12, .2), '#8d5a34', 0, .62, 0, s); const b = is3mesh(new THREE.SphereGeometry(.22, 10, 7), '#f8f9fa', 0, 1.05, 0, s); b.scale.set(1.4, .9, .9); if (anim) anim.push({ o: s, bob: 3, y: .1 }); if (lv >= 5) is3mesh(new THREE.OctahedronGeometry(.07, 0), '#ffd86b', 0, .78, 0, s, true); }
    if (lv >= 2) is3mesh(new THREE.BoxGeometry(1.52, .03, .03), '#ffc94d', .1, .42, .36, g, lv >= 4);
  },
  pen(g, lv, col, anim) { // more troops, a feed trough and then a glowing totem
    i2PenTroops(g, i2lv(I2.pen, lv), 2, anim);
    if (lv >= 3) I2M.part(g, 'sack', col, -.55, .35, 0, 1.3);
    if (lv >= 5) { is3mesh(new THREE.CylinderGeometry(.05, .06, .6, 6), '#6b4a2e', 0, .3, -.6, g); const c = is3mesh(new THREE.OctahedronGeometry(.1, 0), '#ff9b4a', 0, .68, -.6, g, true); if (anim) anim.push({ o: c, spin: 1 }); }
  },
  range(g, lv, col) { // more targets and racks
    if (lv >= 2) I2M.part(g, 'target', col, .15, -.6, .3, 1.4);
    if (lv >= 3) I2M.part(g, 'target', col, .65, .2, -.4, 1.4);
    if (lv >= 4) I2M.part(g, 'weaponrack', col, -.1, .62, 0, 1.4);
  },
  warroom(g, lv, col) { if (lv >= 3) I2M.part(g, 'tent', col, -.65, -.5, .5, 1.3); if (lv >= 4) I2M.part(g, 'bucket_arrows', col, .6, -.55, 0, 1.4); },
  gatehouse(g, lv, col) { // the towers grow and get flags
    if (lv >= 2) for (const x of [-.55, .55]) I2M.part(g, 'flag_' + col, col, x, 0, 0, 1, .9 + (lv - 2) * .08);
    if (lv >= 3) is3mesh(new THREE.BoxGeometry(.6, .1, .3), '#ffc94d', 0, 1.12, 0, g, lv >= 5);
  },
  messhall(g, lv, col) { if (lv >= 3) I2M.part(g, 'barrel', col, .5, .75, 0, 1.3); if (lv >= 4) I2M.part(g, 'crate_A_small', col, -.5, .75, 0, 1.4); },
  heroes(g, lv) { // a stone statue for each extra hero
    const spots = [[-.45, .3], [.45, .3], [-.65, -.05], [.65, -.05], [-.25, .6], [.25, .6]];
    for (let i = 0; i < i2lv(I2.heroes, lv) - 1 && i < spots.length; i++) { const [x, z] = spots[i]; is3mesh(new THREE.BoxGeometry(.2, .14, .2), '#c9c2b5', x, .07, z, g); const s = new THREE.Group(); s.position.y = .14; g.add(s); I2M.figure(s, lv >= 4 && i < 2 ? '#e9ecef' : '#adb5bd', x, z, 1.2); }
  },
};
// the troops in the Critter Pen: your real troops once the character models have loaded, little stand-ins until then
let I2_HERO_WAIT = false;
function i2PenTroops(g, n, from = 0, anim) {
  const order = typeof sgaOpen === 'function' ? sgaOpen() : typeof SGA === 'object' ? SGA.order : ['sword', 'archer', 'brute', 'healer'], A = anim || HX3.anim, L = typeof trLevels === 'function' ? trLevels() : {};
  for (let i = from; i < n; i++) {
    const t = order[i % order.length], C = typeof SGA === 'object' ? SGA.types[t] : null, w = new THREE.Group(); g.add(w);
    let H = null;
    // 2.136: the troops' own models (tmodels.js); the hero-rig stand-ins only if those can't load
    const tmOk = typeof tmReady === 'function' && tmReady();
    try { if (C && (tmOk || (typeof heroReady === 'function' && heroReady())) && typeof sgaMake === 'function') H = sgaMake(t, L[t] || 1, .3 / .46); } catch (e) { H = null; }
    if (H) w.add(H.root);
    else I2M.figure(w, C?.col || '#4dabf7', 0, 0, t === 'brute' ? 1.5 : 1.15);
    if ((!H || !H.tm) && !I2_HERO_WAIT && window.THREE?.GLTFLoader && typeof tmLoad === 'function' && !TM.fail) { I2_HERO_WAIT = true; Promise.all([tmLoad(), typeof heroLoad === 'function' ? heroLoad() : null]).then(([x]) => { if (typeof HX3 === 'object') { HX3.sig = ''; if (view === 'islands') render(); } }).catch(() => { }); }
    const ph = i * 1.7, r = .28 + (i % 3) * .12, sp = .35 + (i % 2) * .15; let last = 0;
    const fly = C?.air ? .35 + (i % 2) * .1 : 0; // 2.138: flyers hover over the pen
    w.position.set(Math.cos(ph) * r, .08 + fly, Math.sin(ph) * r);
    A.push({ fn: tm => {
      const dt = last ? Math.min(.1, tm - last) : 0; last = tm;
      const cyc = (tm * .25 + ph) % 4, walk = cyc < 2.6, a = ph + (walk ? tm * sp : 0);
      if (walk) { w.position.x = Math.cos(a) * r; w.position.z = Math.sin(a) * r; w.rotation.y = -a; }
      if (fly) w.position.y = .08 + fly + Math.sin(tm * 2 + ph) * .05;
      if (H) { H.play(walk ? 'Walking_A' : 'Idle', { loop: true }); H.update(dt); }
    } });
  }
}

// ---------- the new buildings ----------
// tab: which build tray tab; pk(lv): the line on its card and popup; st: stat rows [name, value at level]
HX_ITEMS.push(
  { id: 'dock', n: 'Sky Dock', e: '🛶', make: I2_MAKE.dock, lvx: I2_LVX.dock, l: 150, x: 150, days: 1, u: 3, b: {}, tab: 'perk', noRoad: true, pk: () => 'Tap it to fly to the house island, the boss island or the Plaza', st: [['Airships', lv => lv >= 3 ? 2 : 1]] },
  { id: 'garden', n: 'Study Garden', e: '🌱', make: I2_MAKE.garden, lvx: I2_LVX.garden, l: 220, x: 60, days: 2, u: 4, b: {}, tab: 'eco', pk: lv => `Grows ${LUMEN} ${Math.round(I2.garden.l * IS_LVM[lv - 1])} on each day you hit your study goal, more on a streak`, st: [['Lumen a goal day', lv => Math.round(I2.garden.l * IS_LVM[lv - 1])], ['Holds', lv => `${I2.garden.cap} days`]] },
  { id: 'pen', n: 'Critter Pen', e: '🐾', make: I2_MAKE.pen, lvx: I2_LVX.pen, l: 250, x: 250, days: 2, u: 5, b: {}, tab: 'army', noRoad: true, pk: lv => `Your troops wander about here (${i2lv(I2.pen, lv)} of them)`, st: [['Troops on show', lv => i2lv(I2.pen, lv)]] },
  { id: 'range', n: 'Practice Range', e: '🎯', make: I2_MAKE.range, lvx: I2_LVX.range, l: 350, x: 350, days: 3, u: 9, b: {}, tab: 'army', pk: lv => `Practise a siege on a level ${i2lv(I2.range, lv)} test fortress. Nothing is lost`, st: [['Test fortress level', lv => i2lv(I2.range, lv)]] },
  { id: 'sfount', n: 'Streak Fountain', e: '⛲', make: I2_MAKE.sfount, lvx: I2_LVX.sfount, l: 600, x: 600, days: 4, u: 11, b: {}, tab: 'perk', pk: lv => `Saves your study${lv >= 2 ? ' and training' : ''} streak from ${i2lv(I2.ftn, lv) === 1 ? 'one missed day' : i2lv(I2.ftn, lv) + ' missed days'} a week`, st: [['Saves a week', lv => i2lv(I2.ftn, lv)], ['Streaks', lv => lv >= 2 ? 'study + training' : 'study']] },
  { id: 'trophyh', n: 'Trophy Hall', e: '🏆', make: I2_MAKE.trophyh, lvx: I2_LVX.trophyh, l: 500, x: 500, days: 3, u: 13, b: {}, tab: 'perk', noRoad: true, pk: () => 'Your records, PRs and boss wins on show. Looks only', st: [['Cups outside', lv => lv - 1]] },
);
Object.assign(HH_LOOK, {
  warroom: { make: I2_MAKE.warroom, lvx: I2_LVX.warroom },
  gatehouse: { make: I2_MAKE.gatehouse, lvx: I2_LVX.gatehouse, noRoad: true },
  messhall: { make: I2_MAKE.messhall, lvx: I2_LVX.messhall },
  heroes: { make: I2_MAKE.heroes, lvx: I2_LVX.heroes, noRoad: true },
});
HI_ITEMS.push(
  { id: 'warroom', u: 3, n: 'War Room', e: '⚔️', l: 400, x: 400, t: 'week', tab: 'war', d: 'Needed to call a siege vote. Each level takes 10% off the war chest', st: [['War chest', lv => `×${i2lv(I2.war, lv)}`]] },
  { id: 'gatehouse', u: 3, n: 'Gatehouse', e: '🚪', l: 300, x: 500, t: 'week', tab: 'def', d: 'Tougher gates, and guards come out to meet attackers from further away', st: [['Gate strength', lv => `×${i2lv(I2.gate, lv)}`], ['Guards see', lv => `+${i2lv(I2.see, lv)} hexes`]] },
  { id: 'messhall', u: 4, n: 'Mess Hall', e: '🍲', l: 500, x: 300, t: 'week', tab: 'def', d: 'Guards are back to full health for every enemy run, and a little tougher. +1 guard post at level 5', st: [['Guard health', lv => `×${i2lv(I2.mess, lv)}`], ['Extra guard posts', lv => lv >= 5 ? 1 : 0]] },
  { id: 'heroes', u: 5, n: 'Hall of Heroes', e: '🗿', l: 600, x: 600, t: 'week', tab: 'decor', d: 'Statues of the house\'s top contributors. Looks only', st: [['Statues', lv => i2lv(I2.heroes, lv)]] },
);
HX_SOON.forEach(x => { if (x.id === 'drill') x.e = '🪖'; });
// stat rows for the popup: [name, value at level] → this level against the next, with bars
function i2Rows(st, cur, nx, max = IS_MAXLV) {
  const num = v => +String(v).replace(/[^\d.]/g, '') || 0;
  return (st || []).map(([n, f]) => { const top = num(f(max)) || 1; return { n, now: String(f(cur)), next: nx ? String(f(nx)) : '', f: num(f(cur)) / top, fn: nx ? num(f(nx)) / top : 0 }; });
}
const i2Key = (id, st = hxState()) => Object.keys(st.b).find(k => st.b[k].id === id);
// a personal building that's built, not broken and (unless it needs no road) joined to the hall
function i2On(id, st = hxState()) {
  const k = i2Key(id, st); if (!k) return null;
  const it = hxItem(id), c = hxCond(k, today(), st); if (!c || c === 'build' || c === 'broken') return null;
  if (!it.noRoad && !hxLinked(k, hxLinks(st), st)) return null;
  return { k, s: st.b[k], lv: hxLvOn(st.b[k]), c };
}

// ---------- Study Garden ----------
function i2GardenNow(st = hxState()) {
  const k = i2Key('garden', st); if (!k) return null;
  const s = st.b[k], m = hxPerkM(k, st), goal = +D.settings.dailyGoal || 60, byDay = {};
  for (const l of D.focusLogs || []) byDay[l.date] = (byDay[l.date] || 0) + (+l.mins || 0);
  const from = s.gh ? addDays(s.gh, 1) : s.ready, days = [];
  let run = 0;
  for (let d = addDays(from, -30); d <= today(); d = addDays(d, 1)) {
    const hit = byDay[d] >= goal;
    run = hit ? run + 1 : typeof isHoliday === 'function' && isHoliday(d) ? run : d === today() ? run : 0;
    if (d >= from && hit) days.push(Math.min(I2.garden.streakMax, Math.max(0, run - 1) * I2.garden.streak));
  }
  const got = days.slice(-I2.garden.cap), l = Math.round(got.reduce((a, b) => a + I2.garden.l * m * (1 + b), 0));
  return { k, l, n: got.length, m, run, today: byDay[today()] >= goal, goal };
}
function i2Harvest() {
  const st = hxState(), g = i2GardenNow(st); if (!g || !g.l) return;
  const c = cdState(); c.got = c.got || { l: 0, e: 0 }; c.got.l = (c.got.l || 0) + g.l;
  st.b[g.k].gh = g.today ? today() : addDays(today(), -1);
  save(); if (typeof sfx === 'function') sfx('coin'); if (typeof hxFx === 'function') hxFx('dust', g.k);
  toast('🌱 Harvested the Study Garden', `${LUMEN} ${g.l} from ${g.n} goal day${g.n === 1 ? '' : 's'}.`); render();
}

// ---------- Streak Fountain ----------
// { from, n (saves a week), train } while it works; studyStreak and comboInfo use it
function i2Ftn() {
  try { const o = i2On('sfount'); if (!o) return null; return { from: o.s.ready, n: i2lv(I2.ftn, o.lv), train: o.lv >= 2 }; } catch (e) { return null; }
}

// ---------- Trophy Hall ----------
function i2TrophyHtml() {
  const rows = [];
  if (typeof bestRecords === 'function') for (const [, , list] of bestRecords()) for (const [ic, n, v, sub] of list) if (v != null) rows.push([ic, n, v, sub]);
  if (typeof TESTS === 'object' && typeof pbHistory === 'function') for (const T of TESTS) { try { const h = pbHistory(T.id); if (h.best != null) rows.push(['📈', T.name || T.n || T.id, fmtTest(T, h.best), 'best test']); } catch (e) { } }
  const boss = typeof biTrophies === 'function' ? biTrophies() : [], streak = typeof studyStreak === 'function' ? studyStreak() : 0;
  if (streak) rows.unshift(['📚', 'Study streak', `${streak} day${streak === 1 ? '' : 's'}`, 'days in a row with 30+ minutes']);
  const cell = ([ic, n, v, sub]) => `<div class="rec"><span class="recic">${ic}</span><div class="main"><small>${esc(n)}</small><b>${v}</b>${sub ? `<em>${sub}</em>` : ''}</div></div>`;
  return `<p class="muted small-text">Everything you've done, on show. New records and PRs appear here by themselves.</p>
    ${rows.length ? `<div class="recgrid">${rows.slice(0, 18).map(cell).join('')}</div>` : '<p class="muted">Log workouts, PRs and study to fill the hall.</p>'}
    <h4 style="margin:14px 0 6px">🐉 Bosses your house has beaten</h4>${boss.length ? `<p>${boss.slice(0, 12).map(t => `<span class="tag" title="Week of ${fmtDate(t.wk)}">${t.b.e} ${esc(typeof hsBossName === 'function' ? hsBossName(t.b) : t.n)}</span>`).join(' ')}</p>` : '<p class="muted small-text">None yet: they join the hall the week your house brings one down.</p>'}`;
}

// ---------- Critter Pen ----------
function i2PenHtml(lv) {
  if (typeof SGA !== 'object') return '';
  const L = typeof trLevels === 'function' ? trLevels() : {};
  return `<div class="i2troops">${SGA.order.map(t => { const C = SGA.types[t]; return `<div><b>${C.e} ${C.n}</b><small>Level ${L[t] || 1} · space ${C.sz} · ${esc(C.d)}</small></div>`; }).join('')}</div><p class="muted small-text">Level your troops up in the 🎯 Drill Yard. The ⛺ War Camp gives you room for more of them.</p>`;
}

// ---------- the popup extras: buttons and a panel for each new personal building ----------
function i2PopActs(it, k, lv) {
  if (typeof trPopActs === 'function') { const x = trPopActs(it, k, lv); if (x) return x; } // 2.134 (troops.js)
  if (it.id === 'garden') { const g = i2GardenNow(); return g && g.l ? `<button class="bp-collect" data-i2="harvest"><span>🌱 Harvest</span><b>${LUMEN} ${g.l} · ${g.n}/${I2.garden.cap} days</b><i style="width:${Math.round(g.n / I2.garden.cap * 100)}%"></i></button>` : `<button class="bp-collect empty" disabled><span>🌱 ${g?.today ? 'Today\'s goal is in: harvest tomorrow, or keep it growing' : `Study ${g?.goal || 60} minutes today to grow some Lumen`}</span><b>${LUMEN} 0</b><i style="width:0%"></i></button>`; }
  if (it.id === 'dock') return `<div class="i2dock">${!plannerOnly() ? '<button class="btn small primary" data-is="tab" data-v="house">🏰 House island</button>' : ''}<button class="btn small" data-is="tab" data-v="boss">${typeof hsBoss === 'function' ? hsBoss(mondayOf(today())).e : '💀'} Boss island</button><button class="btn small" data-is="tab" data-v="plaza">🏛️ Plaza</button></div>`;
  if (it.id === 'trophyh') return `<button class="btn small primary" data-hx="panel" data-v="i2trophy">🏆 See your trophies</button>`;
  if (it.id === 'pen') return `<button class="btn small primary" data-hx="panel" data-v="i2pen">🐾 Your troops</button>`;
  if (it.id === 'range') return `<button class="btn small primary" data-i2="practise" data-lv="${i2lv(I2.range, lv)}" ${hsState().id && !plannerOnly() ? '' : 'disabled title="Join a house first"'}>🏯 Practise a siege</button>`;
  if (it.id === 'sfount') { const f = i2Ftn(); return `<span class="muted small-text">${f ? `⛲ Working: ${f.n} save${f.n === 1 ? '' : 's'} a week` : '⛲ Not working yet (needs a road and to be in good repair)'}</span>`; }
  return '';
}
function i2Panel(pn) {
  if (typeof trPanel === 'function') { const x = trPanel(pn); if (x) return x; }
  if (pn === 'i2trophy') return isPanel('🏆 Your Trophy Hall', i2TrophyHtml());
  if (pn === 'i2pen') { const o = i2On('pen'); return isPanel('🐾 Critter Pen', i2PenHtml(o?.lv || 1)); }
  return '';
}
// the bubble over a garden with something to harvest
function i2Bubble(it, k) {
  if (typeof trBubble === 'function') { const x = trBubble(it, k); if (x) return x; }
  if (it.id !== 'garden') return '';
  const g = i2GardenNow(); return g && g.l ? `<button class="isbub collect" data-b="${k}" data-i2="harvest">🌱 ${LUMEN} ${g.l}</button>` : '';
}

// ---------- wall levels ----------
// your island: st.wlv; the house island: b._sg.wl. Walls go up together, instantly.
const i2WallLv = (st = hxState()) => Math.max(1, Math.min(IS_MAXLV, st.wlv || 1));
const i2HWallLv = (d = HI.doc) => Math.max(1, Math.min(HI_MAXLV, +d?.b?._sg?.wl || 1));
function i2WallUp(house) {
  if (house) {
    const d = HI.doc || {}, cur = i2HWallLv(d), nx = cur + 1, n = Math.max(1, (d.b?._wl || []).length), f = IS_UPC[nx - 1];
    return { cur, nx: nx <= HI_MAXLV ? nx : 0, n, l: 0, x: Math.round(n * HH_WALL.x * f), need: HH_WALL_LV + (nx - 1) * 2, have: hiLevel(d) };
  }
  const st = hxState(), cur = i2WallLv(st), nx = cur + 1, n = Math.max(1, Object.values(st.b).filter(s => s.id === 'wall').length), it = hxItem('wall'), f = IS_UPC[nx - 1];
  return { cur, nx: nx <= IS_MAXLV ? nx : 0, n, l: 0, x: Math.round(n * it.x * f), need: isNeedLv(it, nx), have: hxLv() };
}
function i2WallHtml(house) {
  const U = i2WallUp(house), pool = house ? hiPool() : null, can = house ? pool.e >= U.x : hxCan(0, U.x), who = house ? hhCanEdit() : true;
  const what = house ? `Walls and gates take ×${SG.lvm[U.cur - 1]} hits to break` : `A closed ring takes ${Math.round(i2lv(I2.wallR, U.cur) * 100)}% off damage`;
  if (!U.nx) return `<div class="i2wall"><span>${lvStars(U.cur)} <b>Max level</b> · ${what}</span></div>`;
  const ok = who && can && U.have >= U.need;
  return `<div class="i2wall"><span>${lvStars(U.cur)} Level ${U.cur} · ${what}. Every wall goes up together.</span>
    <button class="btn small ${ok ? 'primary' : ''}" data-i2="wallup" data-h="${house ? 1 : ''}" ${ok ? '' : 'disabled'} title="${U.have < U.need ? `Needs ${house ? 'house' : 'player'} level ${U.need}` : !who ? 'The Architect or Warlord upgrades walls' : ''}">⬆️ All ${U.n} to level ${U.nx} · ${hxCost(0, U.x)}${U.have < U.need ? ` · 🔒 ${house ? 'house' : 'player'} level ${U.need}` : ''}</button></div>`;
}
async function i2WallUpgrade(house) {
  const U = i2WallUp(house); if (!U.nx || U.have < U.need) return;
  if (!confirm(`Upgrade all ${U.n} wall${U.n === 1 ? '' : 's'} to level ${U.nx} for ${hxCost(0, U.x)}${house ? ' from the house pool' : ''}? It's instant, and new walls are built at the new level.`)) return;
  if (house) {
    if (!hhCanEdit()) return;
    const ok = await hiWrite(d => { const u = i2WallUpOf(d); if (!u || hiPool(d).e < u.x || (typeof sgWarLock === 'function' && sgWarLock(d))) return false; const g = d.b._sg = d.b._sg || {}; g.wl = u.nx; d.sp = { l: +d.sp?.l || 0, e: (+d.sp?.e || 0) + u.x }; });
    if (!ok) return;
  } else { if (!hxCan(0, U.x)) return; ftTake(0, U.x); hxState().wlv = U.nx; save(); }
  if (typeof sfx === 'function') sfx('levelup'); toast(`🧱 Walls at level ${U.nx}`, house ? 'Tougher walls and gates for the whole house.' : 'Your ring of wall is stronger.'); HX3.sig = ''; render();
}
function i2WallUpOf(d) { const cur = i2HWallLv(d), nx = cur + 1, n = Math.max(1, (d.b?._wl || []).length); if (nx > HI_MAXLV || hiLevel(d) < HH_WALL_LV + (nx - 1) * 2) return null; return { nx, x: Math.round(n * HH_WALL.x * IS_UPC[nx - 1]) }; }
// how a wall hex looks at its level: taller, flags, a gold cap, then a glowing crystal (called from hxBuild)
function i2WallDress(W, x, y, z, lv, col, anim) {
  if (lv < 2) return;
  const g = new THREE.Group(); g.position.set(x, y, z); W.add(g);
  is3mesh(new THREE.CylinderGeometry(.16, .2, .9 + lv * .06, 6), lv >= 3 ? '#cfc9bb' : '#b8b2a4', 0, (.9 + lv * .06) / 2, 0, g);
  if (lv >= 4) is3mesh(new THREE.CylinderGeometry(.22, .22, .06, 6), '#ffc94d', 0, .93 + lv * .06, 0, g);
  if (lv >= 2 && lv < 5) { is3mesh(new THREE.CylinderGeometry(.015, .015, .45, 4), '#e9ecef', 0, 1.1 + lv * .06, 0, g); is3mesh(new THREE.BoxGeometry(.22, .13, .015), lv >= 4 ? '#ffc94d' : '#ced4da', .11, 1.25 + lv * .06, 0, g); }
  if (lv >= 5) { const c = is3mesh(new THREE.OctahedronGeometry(.13, 0), '#7fdcff', 0, 1.35, 0, g, true); c.scale.y = 1.6; if (anim) anim.push({ o: c, spin: 1 }); }
  return g;
}
// the level for the walls on the island being drawn
function i2WallLvFor(W0, st) { if (W0.house) return i2HWallLv(st.__d || HI.doc); if (W0.home) return i2WallLv(st); return Math.max(1, st.wlv || 1); }

// ---------- house: War Room, Gatehouse, Mess Hall, Hall of Heroes ----------
// level of a house building that's working (built, not broken), or 0
function i2HLv(id, d = HI.doc) { const s = d?.b?.[id]; if (!s) return 0; const c = hiCond(id, d?.__day || today(), d); return c && c !== 'build' && c !== 'broken' ? hiLvOn(s, d?.__day || today()) : 0; }
const i2Chest = (d = HI.doc) => { const lv = i2HLv('warroom', d), k = lv ? i2lv(I2.war, lv) : 1; return { l: Math.round(SGW.chest.l * k), x: Math.round(SGW.chest.x * k) }; };
const i2MessSlot = (d = HI.doc) => i2HLv('messhall', d) >= 5 ? 1 : 0;
function i2HeroesHtml(d = HI.doc) {
  const lv = i2HLv('heroes', d) || 1, n = i2lv(I2.heroes, lv);
  const top = Object.values(d?.c || {}).filter(x => x && x.n).map(x => ({ n: x.n, t: (+x.l || 0) + (+x.e || 0) })).sort((a, b) => b.t - a.t).slice(0, n);
  return `<p class="muted small-text">The house's top ${n} contributors stand here in stone, the very top one in gold.</p>${top.length ? `<ol class="i2heroes">${top.map((x, i) => `<li><b>${i ? '🗿' : '🏅'} ${esc(x.n)}</b><span>${(x.t).toLocaleString()} given to the pool</span></li>`).join('')}</ol>` : '<p class="muted">Nobody has given to the pool yet.</p>'}`;
}
function i2HPopActs(it, key) {
  if (it.id === 'warroom') return `<button class="btn small primary" data-hi="panel" data-v="sgwar">⚔️ Open the war room</button>`;
  if (it.id === 'heroes') return `<button class="btn small primary" data-hi="panel" data-v="i2heroes">🗿 See the heroes</button>`;
  if (it.id === 'allies') return `<button class="btn small primary" data-hi="panel" data-v="sgwar">🤝 Lend a hand in the War room</button>`;
  return '';
}

// ---------- house decorations: terrain brushes that put a decoration on a hex ----------
for (const id of I2.hdeco) { const t = HX_TF.deco[id]; if (t) SG.tf['d:' + id] = { n: t.n, e: t.e, l: (t.l || 0) * I2.hdecoK, x: (t.x || 0) * I2.hdecoK, d: t.d || 'Just for looks', deco: id }; }
SG.tf['d:-'] = { n: 'Take away', e: '🧽', l: 0, x: 0, d: 'Takes a decoration away (no refund)', deco: '-' };
function i2HDecoCards(lead, pool) {
  const col = hxCol();
  return I2.hdeco.filter(id => SG.tf['d:' + id]).map(id => { const b = SG.tf['d:' + id];
    return lvCard({ pic: lvPic('d', id, 1, col, b.e), n: esc(b.n), d: esc(b.d), cost: [b.l, b.x], can: { l: pool.l >= b.l, x: pool.e >= b.x }, time: 'instant', attrs: lead ? `data-i2="hdeco" data-v="${id}" role="button" tabindex="0"` : '', cls: lead ? 'canbuy' : '', act: lead ? '' : '<span class="muted small-text">The Architect or Warlord decorates</span>' }); }).join('');
}

// ---------- clicks ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-i2]'); if (!el) return;
  const a = el.dataset.i2;
  if (a === 'harvest') i2Harvest();
  else if (a === 'wallup') i2WallUpgrade(!!el.dataset.h);
  else if (a === 'practise') { if (!hsState().id || typeof sgFortGo !== 'function') return; Object.assign(ui, { hxSel: null, isPanel: null }); sgFortGo(+el.dataset.lv || 3); }
  else if (a === 'hundeco') { const k = el.dataset.k; if (!hhCanEdit()) return; hiWrite(d => { const tf = d.b?._sg?.tf?.[k]; if (!tf?.d) return false; delete tf.d; delete tf.r; if (!Object.keys(tf).length) delete d.b._sg.tf[k]; }).then(ok => { if (ok) { ui.isSel = null; HX3.sig = ''; render(); } }); }
  else if (a === 'hdeco') { if (!hhCanEdit()) return; Object.assign(ui, { isPanel: null, isSel: null }); hxStartPlace({ id: 'htf', mode: 'tool', n: 0, ops: [], brush: 'd:' + el.dataset.v, deco: true }); }
});
