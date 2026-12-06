'use strict';
/* 2.107: every boss's island is its own arena, not a purple stone hall with a few props. Each theme changes the
   whole island: the rock and earth it floats on, the floor, what stands round the ring, what's scattered at the
   edges, and the sky and light (a sea storm for the Leviathan, a forest at dusk for Grothmar, midnight in the
   library for the Wraith, a sickly bog for the Hydra, pale fog for the Grey Veil, a purple dusk for the
   Withering, a mossy cave for Somnus, a sunset hall of clocks for Morrow). The boss's own hook (biHall) then
   puts the boss and its close-by props in. Bosses without a fight yet keep the old stone hall. */

const BI_ISLE = {};
// shared little builders
function biDisc(W, top, r, col, y = .11, h = .22, seg = 28) { const m = is3mesh(new THREE.CylinderGeometry(r, r + .15, h, seg), col, 0, top + y, 0, W); m.castShadow = false; return m; }
function biFlat(W, x, y, z, r, col, seg = 12, glow) { const m = is3mesh(new THREE.CircleGeometry(r, seg), col, x, y, z, W, glow); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; }
function biEdge(S, rnd, n, fn, inner = 7.8) {
  for (let i = 0; i < n; i++) { const sd = Math.floor(rnd() * 4), t = (rnd() - .5) * (S - 1), d = S / 2 - .4 - rnd() * 1.1, [x, z] = sd === 0 ? [t, d] : sd === 1 ? [t, -d] : sd === 2 ? [d, t] : [-d, t]; if (Math.hypot(x, z) < inner) continue; fn(x, z, i); }
}
// front: the stretch of the ring between the camera and the boss, where tall things would hide it
function biRing(n, r, fn, a0 = Math.PI / 8, skipFront) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + a0, x = Math.cos(a) * r, z = Math.sin(a) * r, front = x > 1.5 && z > 1.5; if (front && skipFront) continue; fn(x, z, a, i, front); } }
function biTreeDead(W, x, y, z, h, rnd, col = '#2e2824') {
  const t = is3mesh(new THREE.CylinderGeometry(.08 * h, .2 * h, h, 6), col, x, y + h / 2, z, W); t.rotation.z = (rnd() - .5) * .25;
  for (let j = 0; j < 4; j++) { const b = is3mesh(new THREE.CylinderGeometry(.02 * h, .05 * h, .45 * h, 4), col, x + (rnd() - .5) * .3 * h, y + h * (.55 + rnd() * .4), z + (rnd() - .5) * .3 * h, W); b.rotation.set((rnd() - .5) * 2.4, rnd() * 6, (rnd() - .5) * 2.4); }
}
function biPine(W, x, y, z, s, col = '#22331f', trunk = '#3a2c1f') { is3mesh(new THREE.CylinderGeometry(.12 * s, .2 * s, 1.2 * s, 6), trunk, x, y + .6 * s, z, W); for (let j = 0; j < 3; j++) is3mesh(new THREE.ConeGeometry((1 - j * .25) * s, 1.3 * s, 7), col, x, y + (1.3 + j * .75) * s, z, W); }
function biMist(W, top, rnd, n, col, op = .3, size = 3, r = 7) { if (typeof soSprite !== 'function') return; for (let i = 0; i < n; i++) { const sp = soSprite('smoke_03', col, size * (.7 + rnd() * .6), op, false); const a = rnd() * 6.28, rr = rnd() * r; sp.position.set(Math.cos(a) * rr, top + .4 + rnd() * .8, Math.sin(a) * rr); W.add(sp); } }

// ---------- the sky and light round the boss island ----------
function biSkyTex(c) { const bg = document.createElement('canvas'); bg.width = 16; bg.height = 256; const x = bg.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, c[0]); gr.addColorStop(.55, c[1]); gr.addColorStop(1, c[2]); x.fillStyle = gr; x.fillRect(0, 0, 16, 256); const t = new THREE.CanvasTexture(bg); t.encoding = THREE.sRGBEncoding; return t; }
function biSkyApply(T) {
  const S = IS3.scene; if (!S) return;
  const hemi = S.children.find(o => o.isHemisphereLight);
  if (!IS3.biSaved) IS3.biSaved = { bg: S.background, sunC: IS3.sun.color.clone(), sunI: IS3.sun.intensity, hemiC: hemi?.color.clone(), hemiG: hemi?.groundColor.clone(), hemiI: hemi?.intensity, vis: S.children.filter(o => o.isPoints || (o.isMesh && o.material?.opacity === .07)).map(o => [o, o.visible]) };
  const B = IS3.biSaved;
  if (!T?.sky) { biSkyReset(); return; }
  S.background = (BI_ISLE.tex || (BI_ISLE.tex = {}))[T.key] || (BI_ISLE.tex[T.key] = biSkyTex(T.sky));
  B.vis.forEach(([o]) => { o.visible = T.stars !== false; });
  IS3.sun.color.set(T.sun[0]); IS3.sun.intensity = T.sun[1];
  if (hemi) { hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2]; }
  IS3.biSky = 1;
}
function biSkyReset() {
  const B = IS3.biSaved, S = IS3.scene; if (!B || !S || !IS3.biSky) return; IS3.biSky = 0;
  const hemi = S.children.find(o => o.isHemisphereLight);
  S.background = B.bg; B.vis.forEach(([o, v]) => { o.visible = v; }); IS3.sun.color.copy(B.sunC); IS3.sun.intensity = B.sunI;
  if (hemi && B.hemiC) { hemi.color.copy(B.hemiC); hemi.groundColor.copy(B.hemiG); hemi.intensity = B.hemiI; }
}

// ---------- the themes ----------
// pal: the floating rock (is3base); sky: the gradient behind it; sun / hemi: the light; build: floor, ring and edges
BI_ISLE['Snooze Golem'] = { key: 'golem', sky: ['#03080e', '#0b1e26', '#183434'], sun: ['#ffc58a', .85], hemi: ['#9fc3c0', '#2a2a20', .6],
  pal: { turf: '#3f5232', lip: '#344528', dirt: '#4d4a52', dirt2: '#3d3a42', rock: '#4a4f58', rock2: '#3c4149', rock3: '#58606a', root: '#2d3a22' }, crys: ['#ff9a3a', '#ffd08a'],
  build(W, top, rnd, dead, S) {
    biDisc(W, top, 6.6, '#5d566b'); biDisc(W, top, 5.4, '#4f4a5c', .12, .24);
    for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = 1.5 + rnd() * 4.6; biFlat(W, Math.cos(a) * r, top + .245 + i * .001, Math.sin(a) * r, .5 + rnd() * .9, '#3f5232', 8); }
    if (!dead) for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, c = is3mesh(new THREE.BoxGeometry(.07, .04, 1 + rnd() * 1.4), '#ff922b', Math.cos(a) * 3.6, top + .25, Math.sin(a) * 3.6, W, true); c.rotation.y = a + (rnd() - .5); c.castShadow = false; }
    // mossy standing stones and a broken arch round the ring
    biRing(7, 7.2, (x, z, a, i) => { const h = 1.4 + rnd() * 2.6, s = is3mesh(is3rock(new THREE.BoxGeometry(1, h, .8, 2, 3, 2), rnd, .18, .2), '#565a63', x, top + h / 2, z, W); s.rotation.y = -a; is3mesh(new THREE.BoxGeometry(1.05, .18, .85), '#4f6b3e', x, top + h + .05, z, W).rotation.y = -a; });
    biEdge(S, rnd, 30, (x, z) => { if (rnd() < .6) is3mesh(is3rock(new THREE.DodecahedronGeometry(.25 + rnd() * .4, 0), rnd, .3), rnd() < .5 ? '#4a4f58' : '#3f5232', x, top + .18, z, W); else for (let j = 0; j < 3; j++) is3mesh(new THREE.ConeGeometry(.08, .45 + rnd() * .3, 3), '#4f7a3a', x + (rnd() - .5) * .4, top + .22, z + (rnd() - .5) * .4, W).rotation.z = (rnd() - .5) * .6; });
  } };
BI_ISLE['The Procrastinator'] = { key: 'morrow', sky: ['#160c22', '#55283a', '#c4683a'], sun: ['#ffb070', 1.15], hemi: ['#ffd0a0', '#3a2030', .7],
  pal: { turf: '#4a3e46', lip: '#3a3036', dirt: '#6b5a3c', dirt2: '#54462e', rock: '#5a4a3a', rock2: '#4a3c2e', rock3: '#6c5a46', root: '#3a2e20' }, crys: ['#ffd43b', '#ffb347'],
  build(W, top, rnd, dead, S) {
    biDisc(W, top, 6.6, '#3f363c'); biDisc(W, top, 5.5, '#e9dcbc', .12, .24, 48);
    const rim = is3mesh(new THREE.TorusGeometry(5.5, .1, 5, 60), '#c9a45c', 0, top + .25, 0, W); rim.rotation.x = Math.PI / 2;
    // brass gears standing on edge and hourglass columns round the clock face
    biRing(8, 7.3, (x, z, a, i) => {
      if (i % 2) { const g = new THREE.Group(); g.position.set(x, top + 1.3, z); g.rotation.y = -a + Math.PI / 2; W.add(g); const r = 1.1 + rnd() * .4, ring = is3mesh(new THREE.TorusGeometry(r, .18, 5, 14), '#9a7a44', 0, 0, 0, g); for (let k = 0; k < 10; k++) { const t = is3mesh(new THREE.BoxGeometry(.25, .3, .3), '#9a7a44', Math.cos(k * .628) * (r + .2), Math.sin(k * .628) * (r + .2), 0, g); t.rotation.z = k * .628; } is3mesh(new THREE.CylinderGeometry(.25, .25, .3, 10), '#7d6340', 0, 0, 0, g).rotation.x = Math.PI / 2; void ring; }
      else { is3mesh(new THREE.CylinderGeometry(.45, .5, .3, 8), '#4a3c2e', x, top + .15, z, W); is3mesh(new THREE.ConeGeometry(.4, 1, 8), '#f3e3c0', x, top + .8, z, W).rotation.x = Math.PI; is3mesh(new THREE.ConeGeometry(.4, 1, 8), '#f3e3c0', x, top + 1.8, z, W); is3mesh(new THREE.CylinderGeometry(.45, .5, .3, 8), '#4a3c2e', x, top + 2.45, z, W); is3mesh(new THREE.SphereGeometry(.2, 8, 6), '#d9b77a', x, top + .55, z, W); }
    });
    biEdge(S, rnd, 26, (x, z) => { if (rnd() < .55) { const d = is3mesh(new THREE.SphereGeometry(.5 + rnd() * .5, 8, 5), '#d9b77a', x, top, z, W); d.scale.y = .3; d.castShadow = false; } else { const g = is3mesh(new THREE.CylinderGeometry(.3 + rnd() * .2, .3, .1, 10), '#9a7a44', x, top + .3, z, W); g.rotation.set(rnd() * 1.4, rnd() * 3, 0); } });
  } };
BI_ISLE['Doomscroll Kraken'] = { key: 'lev', sky: ['#06101a', '#14303c', '#3a5a64'], sun: ['#b8dce8', 1.05], hemi: ['#a8d0dc', '#16303a', .9],
  pal: { turf: '#1d3a40', lip: '#16302f', dirt: '#2c3a3c', dirt2: '#223032', rock: '#2e3d44', rock2: '#24323a', rock3: '#3a4c54', root: '#1a3a30' }, crys: ['#3bc9db', '#0ca678'],
  build(W, top, rnd, dead, S) {
    // the whole top is the dark sea, with broken stone discs standing out of it and wreckage round the edge
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(S - .3, S - .3), new THREE.MeshStandardMaterial({ color: dead ? '#22343a' : '#123440', roughness: .1, metalness: .4 })); sea.rotation.x = -Math.PI / 2; sea.position.y = top + .05; sea.receiveShadow = true; W.add(sea);
    for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 2 + rnd() * 6; biFlat(W, Math.cos(a) * r, top + .07, Math.sin(a) * r, .3 + rnd() * .5, '#1e3a44', 10).material.transparent = true; }
    biRing(7, 6.4, (x, z) => { const p = is3mesh(is3rock(new THREE.CylinderGeometry(.9, 1.05, .6, 9), rnd, .12, .3), '#4a5157', x, top + .3, z, W); p.castShadow = true; for (let k = 0; k < 3; k++) is3mesh(new THREE.ConeGeometry(.05, .5, 3), '#2b5a3a', x + (rnd() - .5) * 1.2, top + .7, z + (rnd() - .5) * 1.2, W); }, .3);
    biRing(4, 8, (x, z, a, i) => { const g = new THREE.Group(); g.position.set(x, top, z); g.rotation.set((rnd() - .5) * .4, rnd() * 6, (rnd() - .5) * .5); W.add(g); is3mesh(new THREE.CylinderGeometry(.13, .18, 3.6 + rnd(), 6), '#3b2e24', 0, 1.8, 0, g); is3mesh(new THREE.CylinderGeometry(.06, .06, 2, 5), '#3b2e24', 0, 2.8, 0, g).rotation.z = Math.PI / 2; const sail = is3mesh(new THREE.PlaneGeometry(1.5, 1.2), '#8a8478', .3, 2.1, 0, g); sail.material.side = THREE.DoubleSide; sail.rotation.y = .3; for (let k = 0; k < 4; k++) { const rib = is3mesh(new THREE.TorusGeometry(.9, .07, 4, 8, Math.PI), '#3b2e24', (k - 1.5) * .5, .1, 1.2, g); rib.rotation.y = Math.PI / 2; } }, .8, true);
    biEdge(S, rnd, 28, (x, z) => { if (rnd() < .6) is3mesh(is3rock(new THREE.DodecahedronGeometry(.25 + rnd() * .35, 0), rnd, .3), '#2e3d44', x, top + .15, z, W); else for (let k = 0; k < 3; k++) is3mesh(new THREE.ConeGeometry(.05, .6 + rnd() * .6, 3), '#1f5a3a', x + (rnd() - .5) * .4, top + .35, z + (rnd() - .5) * .4, W); });
  } };
BI_ISLE['Couch Troll'] = { key: 'troll', sky: ['#050c06', '#12281a', '#33522a'], sun: ['#ffe6a0', .95], hemi: ['#c8e6a0', '#2a2010', .7],
  pal: { turf: '#2f5a2a', lip: '#24481f', dirt: '#5a4430', dirt2: '#463424', rock: '#4a4a3a', rock2: '#3c3c2e', rock3: '#5a5a46', root: '#3a2c1f', tree: true }, crys: ['#a9e34b', '#69db7c'],
  build(W, top, rnd, dead, S) {
    biDisc(W, top, 6.6, '#3d6b32'); biDisc(W, top, 4.8, '#5a4630', .12, .24);
    for (let i = 0; i < 10; i++) { const a = rnd() * 6.28, rt = is3mesh(new THREE.TorusGeometry(.9 + rnd() * .9, .13, 5, 10, Math.PI), '#3a2c1f', Math.sin(a) * (4.6 + rnd() * 1.6), top + .22, Math.cos(a) * (4.6 + rnd() * 1.6), W); rt.rotation.y = rnd() * 6; }
    biRing(9, 7.4, (x, z, a, i, front) => biPine(W, x, top, z, front ? .55 : .9 + rnd() * .45, dead ? '#4a4a40' : rnd() < .5 ? '#22331f' : '#2b4426'), .2);
    biEdge(S, rnd, 34, (x, z) => { const k = rnd(); if (k < .35) { is3mesh(new THREE.CylinderGeometry(.05, .07, .3, 5), '#efe6cf', x, top + .15, z, W); is3mesh(new THREE.SphereGeometry(.2, 8, 5, 0, 6.28, 0, 1.6), dead ? '#6a6a5a' : '#8ce99a', x, top + .3, z, W, !dead); } else if (k < .7) { for (let j = 0; j < 4; j++) is3mesh(new THREE.ConeGeometry(.12, .5, 3), '#3f7a32', x + (rnd() - .5) * .5, top + .25, z + (rnd() - .5) * .5, W).rotation.z = (rnd() - .5) * .9; } else { const l = is3mesh(new THREE.CylinderGeometry(.22, .25, 1.6, 7), '#4a3826', x, top + .22, z, W); l.rotation.set(0, rnd() * 3, Math.PI / 2); } });
  } };
BI_ISLE['Cram Wraith'] = { key: 'wraith', sky: ['#04040e', '#10102e', '#28224c'], sun: ['#d0d6ff', .8], hemi: ['#b0b8f0', '#302418', .8],
  pal: { turf: '#3a2a1e', lip: '#2a1e14', dirt: '#2a2236', dirt2: '#201a2c', rock: '#2e2640', rock2: '#241e34', rock3: '#3a3050', root: '#2a1e14' }, crys: ['#ffd43b', '#b197fc'],
  build(W, top, rnd, dead, S) {
    // a round floor of planks, a deep red rug, ink stains
    for (let i = 0; i < 14; i++) { const p = is3mesh(new THREE.BoxGeometry(13, .2, .9), i % 2 ? '#5c3b24' : '#4e321e', 0, top + .1, (i - 6.5) * .93, W); p.castShadow = false; p.scale.x = Math.sqrt(Math.max(0, 1 - ((i - 6.5) * .93 / 6.6) ** 2)); }
    biFlat(W, 0, top + .21, 0, 3.4, '#6b1d24', 32); const rr = is3mesh(new THREE.TorusGeometry(3.4, .08, 4, 40), '#c9a45c', 0, top + .22, 0, W); rr.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) biFlat(W, (rnd() - .5) * 9, top + .215, (rnd() - .5) * 9, .3 + rnd() * .5, '#120c1e', 9);
    // tall bookshelves round the ring, a reading lamp glow on some
    biRing(10, 7.3, (x, z, a, i) => { const sh = is3mesh(new THREE.BoxGeometry(1.8, 3.6, .5), '#2a1d14', x, top + 1.8, z, W); sh.rotation.y = -a + Math.PI / 2; for (let j = 0; j < 5; j++) { const b = is3mesh(new THREE.BoxGeometry(1.6, .5, .32), ['#5c1f1f', '#2b2148', '#3b2a1a', '#1f3b2f', '#4a3a12'][(i + j) % 5], x * .985, top + .45 + j * .68, z * .985, W); b.rotation.y = -a + Math.PI / 2; } }, 0, true);
    if (!dead && typeof soSprite === 'function') for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = 2 + rnd() * 4.5, y = top + 2.4 + rnd() * 2; is3mesh(new THREE.CylinderGeometry(.06, .07, .35, 6), '#efe6cf', Math.sin(a) * r, y, Math.cos(a) * r, W); const f = soSprite('flame_03', '#ffb347', .35, .9); f.position.set(Math.sin(a) * r, y + .28, Math.cos(a) * r); W.add(f); }
    biEdge(S, rnd, 26, (x, z) => { const n = 2 + Math.floor(rnd() * 4); for (let j = 0; j < n; j++) { const b = is3mesh(new THREE.BoxGeometry(.5, .12, .35), ['#5c1f1f', '#2b2148', '#3b2a1a', '#1f3b2f'][j % 4], x, top + .06 + j * .12, z, W); b.rotation.y = rnd() * .6; } });
  } };
BI_ISLE['Excuse Hydra'] = { key: 'hydra', sky: ['#080e06', '#22301a', '#566a2a'], sun: ['#e0f0b0', .95], hemi: ['#c8e0a0', '#262a14', .8],
  pal: { turf: '#33402a', lip: '#2a3522', dirt: '#3a3226', dirt2: '#2e281e', rock: '#38402e', rock2: '#2e3424', rock3: '#48523a', root: '#2a3522' }, crys: ['#94d82d', '#fab005'],
  build(W, top, rnd, dead, S) {
    biDisc(W, top, 6.6, '#3a3226');
    // pools of black-green bog water, mud between, reeds and lily pads
    for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = 2.5 + rnd() * 4, p = new THREE.Mesh(new THREE.CircleGeometry(.8 + rnd() * 1.1, 14), new THREE.MeshStandardMaterial({ color: '#142016', roughness: .1, metalness: .4 })); p.rotation.x = -Math.PI / 2; p.position.set(Math.cos(a) * r, top + .23, Math.sin(a) * r); W.add(p); if (rnd() < .6) biFlat(W, p.position.x + .3, top + .24, p.position.z, .18, '#4a7a2a', 7); }
    biRing(7, 7.2, (x, z) => biTreeDead(W, x, top, z, 2.6 + rnd() * 1.4, rnd, '#2a2620'), .4, true);
    biEdge(S, rnd, 36, (x, z) => { if (rnd() < .7) for (let j = 0; j < 5; j++) { const r = is3mesh(new THREE.CylinderGeometry(.02, .03, .7 + rnd() * .5, 3), '#6b7a3a', x + (rnd() - .5) * .5, top + .4, z + (rnd() - .5) * .5, W); r.rotation.z = (rnd() - .5) * .3; } else is3mesh(is3rock(new THREE.DodecahedronGeometry(.25 + rnd() * .3, 0), rnd, .3), '#38402e', x, top + .12, z, W); });
    biMist(W, top, rnd, 6, '#9ab06a', .18, 3.5);
  } };
BI_ISLE['Fog of Distraction'] = { key: 'veil', sky: ['#3a404c', '#6e7684', '#aab0ba'], sun: ['#f4f6fa', .7], hemi: ['#d8dce4', '#4a4e58', .7], stars: false,
  pal: { turf: '#8a8f98', lip: '#737880', dirt: '#6a6e78', dirt2: '#5a5e68', rock: '#7a7e88', rock2: '#686c76', rock3: '#8c909a', root: '#5a5e68' }, crys: ['#fcc419', '#dee2e6'],
  build(W, top, rnd, dead, S) {
    biDisc(W, top, 6.6, '#7e848e');
    for (let r = 1.6; r < 6.3; r += 1.1) { const n = Math.round(r * 4); for (let i = 0; i < n; i++) { if (rnd() < .18) continue; const a = i / n * 6.28 + r, t = is3mesh(new THREE.BoxGeometry(.9, .06, .7), rnd() < .5 ? '#969ba4' : '#868b94', Math.sin(a) * r, top + .25, Math.cos(a) * r, W); t.rotation.y = a; t.castShadow = false; } }
    // ruined arches round the ring, some fallen
    biRing(6, 7.3, (x, z, a, i) => { const g = new THREE.Group(); g.position.set(x, top, z); g.rotation.y = -a + Math.PI / 2; W.add(g); const h = 3.4; for (const s of [-1, 1]) is3mesh(new THREE.BoxGeometry(.5, i % 3 === 2 && s > 0 ? 1.4 : h, .5), '#b0b4bc', s * 1.2, (i % 3 === 2 && s > 0 ? 1.4 : h) / 2, 0, g); if (i % 3 !== 2) { const l = is3mesh(new THREE.TorusGeometry(1.2, .25, 4, 10, Math.PI), '#b0b4bc', 0, h, 0, g); void l; } else is3mesh(new THREE.BoxGeometry(2.6, .4, .5), '#a3a8b0', .6, .2, .8, g).rotation.y = .4; }, .5, true);
    biEdge(S, rnd, 24, (x, z) => { const c = is3mesh(new THREE.CylinderGeometry(.28, .3, .4 + rnd() * 1.2, 8), '#a3a8b0', x, top + .4, z, W); c.rotation.z = rnd() < .4 ? Math.PI / 2 : 0; });
    biMist(W, top, rnd, 10, '#e9ecef', .3, 4, 8);
  } };
BI_ISLE['The Energy Drain'] = { key: 'wither', sky: ['#0a0710', '#20172c', '#46304e'], sun: ['#d0c0ff', .75], hemi: ['#b8a8d8', '#201820', .6],
  pal: { turf: '#4a4640', lip: '#3e3a34', dirt: '#3a3036', dirt2: '#2e262c', rock: '#3a3240', rock2: '#2e2834', rock3: '#4a4052', root: '#2e2824' }, crys: ['#cc5de8', '#9775fa'],
  build(W, top, rnd, dead, S) {
    biDisc(W, top, 6.6, '#4a4640');
    for (let r = 1.8; r < 6.3; r += 1.5) { const n = Math.round(r * 3); for (let i = 0; i < n; i++) { if (rnd() < .2) continue; const a = i / n * 6.28 + r, t = is3mesh(new THREE.BoxGeometry(1.1, .06, .8), rnd() < .5 ? '#5c5850' : '#545048', Math.sin(a) * r, top + .25, Math.cos(a) * r, W); t.rotation.y = a; t.castShadow = false; } }
    for (let i = 0; i < 8; i++) biFlat(W, (rnd() - .5) * 10, top + .26, (rnd() - .5) * 10, .5 + rnd() * .7, '#241c26', 9);
    // dead hedges, crumbling statues and purple braziers round the garden
    biRing(12, 7.3, (x, z, a, i) => {
      if (i % 3 === 1) { is3mesh(new THREE.BoxGeometry(.8, .8, .8), '#6c675e', x, top + .4, z, W); is3mesh(new THREE.CylinderGeometry(.22, .32, 1.5, 8), '#7c766c', x, top + 1.55, z, W); if (rnd() < .6) is3mesh(new THREE.SphereGeometry(.22, 8, 6), '#7c766c', x, top + 2.5, z, W); }
      else if (i % 3 === 2) { is3mesh(new THREE.CylinderGeometry(.25, .15, .8, 8), '#3e3a36', x, top + .4, z, W); is3mesh(new THREE.ConeGeometry(.22, .6, 6), dead ? '#74c0fc' : '#b197fc', x, top + 1.05, z, W, true); }
      else { const h = is3mesh(is3rock(new THREE.BoxGeometry(2.2, 1.1, .8, 2, 2, 1), rnd, .15), '#3e3a34', x, top + .55, z, W); h.rotation.y = -a + Math.PI / 2; }
    }, .1);
    biEdge(S, rnd, 22, (x, z) => { if (rnd() < .4) biTreeDead(W, x, top, z, 1.6 + rnd() * 1.4, rnd); else for (let j = 0; j < 3; j++) biFlat(W, x + (rnd() - .5) * .8, top + .02 + j * .001, z + (rnd() - .5) * .8, .1, '#6b5a40', 5); });
  } };

// the whole island for this boss: the base, the theme (or the old hall), the sky; true if a theme was used
function biIsleBuild(name, W, S, top, rnd, dead) {
  const T = BI_ISLE[name]; biSkyApply(T); if (!T) return false;
  is3base(W, S, top, rnd, 1.1, { ...T.pal, crys: dead ? ['#4ee6ff', '#74c0fc'] : T.crys, tree: false });
  T.build(W, top, rnd, dead, S);
  return true;
}
