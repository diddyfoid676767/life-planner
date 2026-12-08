'use strict';
/* Walk mode (2.75, rebuilt in 2.80 for feedback stage F3: the movement core).
   Your character (hero.js: the KayKit rig with real animations, your head, hair and
   cosmetics) walks the whole island: grass, roads, hills and terraformed slopes. It
   speeds up and slows down smoothly, sprints on Shift (uses stamina), jumps on Space
   (with a short grace window after a ledge and before landing), rolls on a tap of Shift
   (2.103; Settings can pick another key, and a mouse side button rolls too), and swims in water. Buildings, trees, rocks, decorations, cliffs
   and the island's edge block you. The camera sits over your shoulder, lags a little
   behind, zooms with the mouse wheel and pulls in rather than going through things.
   Walking into a page building opens its window. No lock-on: the camera is free.
   The camera hook (wkCam) is called from is3draw. */
const WK_ENABLED = true;

const WK_C = {
  scale: .3,            // the character's size on the island (hexes are 2 across)
  jog: 2.7, sprint: 4.3, swim: 1.35, swimFast: 2.1,
  acc: 12, dec: 16, air: 2.5,              // how fast you reach your speed, stop, and steer in the air
  grav: 18, jump: 4.1, coyote: .13, buffer: .14, step: .4,
  // 2.115 (R6): walking on raised ground. A step this high you just walk up (and down); higher needs a jump, which
  // can pull you up a ledge this far above your feet; cliffs (rock sides) and anything higher block
  climb: .4, mantle: .26, hillSpeed: .8,
  roll: { speed: 5.6, time: .74, cost: 22, free: .8 }, // a somersault: about 2.7 m, then a short get-up you can run out of (free: from this share of it)
  sprintJump: 1.1,      // a sprint jump goes a little higher, and flies over a river hex (a standing or jogging jump falls in)
  stam: { max: 100, sprint: 20, regen: 26, wait: .8, back: 30 },
  r: .18,               // your width, for bumping into things
  water: -.2,           // the water's surface; you swim with your shoulders just under it
  camH: .58, camSide: .26,
};
const WK = { on: false, H: null, sig: '', x: 0, z: 2.6, y: 0, vx: 0, vz: 0, vy: 0, face: Math.PI, cy: 0, cp: .3, cd: 3, cdNow: 3, ct: null, keys: {}, raf: 0, t: 0,
  ground: true, air: 0, jumpBuf: 0, stam: 100, tired: false, rest: 0, roll: 0, rollDir: [0, 0], swim: false, land: 0, near: null, cool: 0, stepPh: 0, ripple: null };
// 2.119: a playable siege (siege3.js) walks you round a house island instead
const wkSiege = () => typeof SGP !== 'undefined' && !!SGP && !!SGP.on;
const wkOk = () => (wkSiege() ? ui.isTab === 'house' : (ui.isTab || 'personal') === 'personal' && !ui.hxVisit) && !ui.hxP;
const wkSt = () => wkSiege() ? SGP.st : hxState();
const wkTyping = t => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

// ---------- on and off ----------
function wkToggle(on = !WK.on) {
  if (on && !WK_ENABLED) return;
  if (on && (!window.THREE || !IS3.R || !HX3.kit || !wkOk() || (typeof shell2D === 'function' && shell2D()))) { toast('🚶 Walk mode', 'Walk mode works on your own island in the 3D view.'); return; }
  if (on && !heroReady()) { if (!HERO.fail) { toast('🚶 Walk mode', 'Getting your character ready…'); heroLoad().then(g => { if (g && view === 'islands') wkToggle(true); }); } else toast('🚶 Walk mode', "Your character couldn't load. Try restarting Solis."); return; }
  if (WK.on === on) return;
  WK.on = on; document.body.classList.toggle('walking', on);
  if (on) {
    Object.assign(ui, { hxSel: null, isPanel: null });
    wkSpawn(); WK.cool = performance.now() + 600;
    Object.assign(WK, { y: wkGround(WK.x, WK.z), vx: 0, vz: 0, vy: 0, ground: true, stam: WK_C.stam.max, tired: false, roll: 0, swim: false, ct: null, cdNow: WK.cd });
    WK.cam = { fov: IS3.cam.fov, near: IS3.cam.near };
    IS3.cam.fov = 55; IS3.cam.near = .05; IS3.cam.updateProjectionMatrix();
    wkFig(); if (typeof sfx === 'function') sfx('whoosh');
    render(); wkHud(); wkLoop();
  } else {
    if (document.pointerLockElement) document.exitPointerLock();
    if (WK.H) IS3.scene.remove(WK.H.root);
    if (WK.ripple) IS3.scene.remove(WK.ripple);
    if (wkSiege() && typeof sgpEnd === 'function') setTimeout(() => sgpEnd('left'), 0); // left the siege some other way
    if (WK.cam) { IS3.cam.fov = WK.cam.fov; IS3.cam.near = WK.cam.near; IS3.cam.updateProjectionMatrix(); }
    WK.keys = {};
    document.getElementById('wkhud')?.remove(); render(); is3draw();
  }
}
// your character, rebuilt when what you wear changes
function wkFig() {
  const d = typeof youAvData === 'function' ? youAvData(pfSpec()) : { spec: avatarSpec(), gear: {}, cls: '' }, ci = typeof cdClassInfo === 'function' ? cdClassInfo() : null;
  const sig = JSON.stringify(d) + (ci?.id || '');
  if (WK.H && WK.sig === sig) { if (!WK.H.root.parent) IS3.scene.add(WK.H.root); return; }
  if (WK.H) { WK.H.dispose(); av3dispose(WK.H.root); }
  WK.sig = sig; WK.H = heroMake({ spec: d.spec, gear: d.gear || {}, cls: d.cls || '', outfit: heroOutfitOf(ci?.id), scale: WK_C.scale });
  IS3.scene.add(WK.H.root);
  if (!WK.ripple) { WK.ripple = new THREE.Mesh(new THREE.RingGeometry(.15, .2, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthWrite: false })); WK.ripple.rotation.x = -Math.PI / 2; }
}

// ---------- the island: what's on each hex ----------
// h: ground height, solid: blocks like a wall, r: a round obstacle in the middle (buildings, trees), water
const WK_DECO_R = { bench: .3, lamp: .14, flag: .12, barrels: .3, cart: .38, tent: .62, statue: .4, fountain: .62, tree: .42, rock: .38 };
function wkCell(k) {
  const m = WK.cells || (WK.cells = new Map()); let c = m.get(k); if (!c) { c = wkCell0(k); m.set(k, c); } return c;
}
function wkCell0(k) {
  const st = wkSt(), a = hxAt(k, st), h = typeof hxHt === 'function' ? hxHt(k, st) : 0;
  if (wkSiege()) { // 2.119: in a siege, broken walls and buildings let you through, and water stops you (as in the sim)
    if (SGP.gone.has(k)) return { k, a: { kind: 'grass' }, h };
    if (['water', 'pond', 'river'].includes(a.kind) || (a.kind === 'deco' && st.tf?.[k]?.t === 'water')) return { k, a, solid: true, h: -.6 };
  }
  switch (a.kind) {
    case 'off': return { k, a, solid: true, h: 0 };
    case 'mount': return { k, a, solid: true, h: h + 1.5 };
    case 'water': case 'pond': return typeof faDockAt === 'function' && faDockAt(k) ? { k, a, h: .02, road: true, bridge: true } : { k, a, water: true, h: -.6 }; // 2.84: docks to the other islands (workshop.js)
    case 'river': return { k, a, h: 0, river: true }; // banks you can walk on, a channel you swim in
    case 'b': return a.it?.field ? { k, a, h } : { k, a, h, r: a.it?.wall ? .78 : .86, tall: 1.6 };
    case 'free': return { k, a, h, r: .88, tall: 1.8, door: a.it };
    case 'tree': return { k, a, h, r: .5, tall: 1.4 };
    case 'rock': return { k, a, h, r: .45, tall: .5 };
    case 'hill': return { k, a, h: h + .25, h0: h, hill: true }; // 2.115: you stand on the hill's real surface (wkGround)
    case 'deco': {
      if (st.tf?.[k]?.t === 'water' || hxW(st).land().get(k)?.t === 'water') return { k, a, water: true, h: -.6 }; // 2.82: boats and bridges float on water
      if (a.d === 'stairs') { const r = st.tf[k].r || 0, n = hxNb(k)[r]; return { k, a, h, stairs: { r, rise: typeof tfStairRise === 'function' ? tfStairRise(k, st) : 0 } }; } // 2.115: stairs up to the hex they face
      return { k, a, h, r: WK_DECO_R[a.d] ?? HX_TF.deco[a.d]?.wr ?? 0, tall: .8 };
    }
    case 'road': return { k, a, h, road: true, bridge: a.bridge, river: a.bridge };
    default: return { k, a, h, cliff: !!st.tf?.[k]?.c };
  }
}
// ground height under a point. 2.115 (R6): each hex is its real flat top (raised hexes are flat-topped blocks, so
// there are no pretend ramps over a step any more: wkStep walks you up and down small steps), hills are their real
// bumpy surface, and stairs climb from the hex's low side up to the hex they face
function wkGround(x, z) {
  const k = hxFromXZ(x, z), c = wkCell(k); if (c.solid) return c.h; if (c.water) return c.h;
  if (c.river) { const y = wkRay(k, x, z); return y == null ? 0 : y < -.05 ? -.6 : y; }
  if (c.hill) { // the hill model's surface under your feet, averaged over a small footprint so its bumps don't jolt you
    let t = 0; for (const [ox, oz] of WK_FOOT) { const y = wkRay(k, x + ox, z + oz, c.h0 + .8); t += y == null ? c.h : Math.max(c.h0, y); }
    return t / WK_FOOT.length;
  }
  if (c.stairs && c.stairs.rise > 0) {
    const [cx, cz] = hxPos(...hxQR(k)), a = c.stairs.r * Math.PI / 3, dx = Math.cos(a), dz = Math.sin(a);
    const along = (x - cx) * dx + (z - cz) * dz, side = Math.abs(-(x - cx) * dz + (z - cz) * dx);
    if (side < TF_STAIRS.w / 2 + .05) return c.h + c.stairs.rise * Math.min(1, Math.max(0, (along - TF_STAIRS.x0) / (1 - TF_STAIRS.x0)));
  }
  return c.h;
}
const WK_FOOT = [[0, 0], [.12, 0], [-.12, 0], [0, .12], [0, -.12]];
// the real height of a river or bridge hex's models under a point (the river runs in a channel between banks)
const WK_RAY = { ray: null, at: new Map(), sig: '' };
function wkRay(k, x, z, cap = 1.2) {
  if (!IS3.world) return null;
  if (WK_RAY.sig !== HX3.sig) { WK_RAY.at.clear(); WK_RAY.sig = HX3.sig; }
  let objs = WK_RAY.at.get(k);
  if (!objs) { const [cx, cz] = hxPos(...hxQR(k)); objs = IS3.world.children.filter(o => Math.abs(o.position.x - cx) < .01 && Math.abs(o.position.z - cz) < .01); WK_RAY.at.set(k, objs); }
  const R = WK_RAY.ray || (WK_RAY.ray = new THREE.Raycaster());
  R.set(new THREE.Vector3(x, 4, z), new THREE.Vector3(0, -1, 0)); R.far = 6;
  const hit = R.intersectObjects(objs, true).find(h => h.object.isMesh && h.object.visible && h.point.y < cap);
  return hit ? hit.point.y : null;
}
// the water's surface if you're in water here (water hexes, or a river's channel), else null
function wkWet(x, z) { const k = hxFromXZ(x, z), c = wkCell(k); if (c.water) return WK_C.water; if (!c.river || c.bridge) return null; const y = wkRay(k, x, z); return y != null && y < -.05 ? y : null; }
// pushes a point out of everything solid near it; returns the hexes that stopped you
function wkCollide(x, z, y, r = WK_C.r) {
  const k0 = hxFromXZ(x, z), seen = new Set([k0]), list = [k0];
  for (const n of hxNb(k0)) { seen.add(n); list.push(n); for (const m of hxNb(n)) if (!seen.has(m)) { seen.add(m); list.push(m); } }
  let hit = null;
  for (let pass = 0; pass < 2; pass++) for (const k of list) {
    const c = wkCell(k), [cx, cz] = hxPos(...hxQR(k));
    // 2.103: the island's edge, mountains and high cliffs are the hex itself, so a row of them is a flat wall
    // you slide along (they were circles, which made walls bumpy)
    // 2.115: a step you can walk up, a ledge a jump pulls you onto, and cliffs only from one step below
    if (c.solid || (!c.water && c.h > y + (WK.ground ? WK_C.climb : c.cliff ? .1 : WK_C.mantle) && !wkOnStairs(k, x, z, y))) { const q = wkHexOut(x, z, cx, cz, r); if (q) { x = q[0]; z = q[1]; hit = hit || c; } continue; }
    const R = c.r && y < c.h + (c.tall || 1) ? c.r : 0;
    if (!R) continue;
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), m = R + r;
    if (d < m) { const s = d > 1e-4 ? (m - d) / d : 1; x += dx * s; z += dz * s; hit = hit || c; }
  }
  return { x, z, hit };
}
// coming up a staircase into the hex it faces: the hex at the top doesn't block you
function wkOnStairs(k, x, z, y) {
  const at = hxFromXZ(x, z); if (at === k) return false;
  for (const kk of [at, ...hxNb(at)]) { const c = wkCell(kk); if (c.stairs && hxNb(kk)[c.stairs.r] === k && y > c.h + c.stairs.rise - WK_C.climb) return true; }
  return false;
}
// pushes a circle (radius r) at x, z out of a pointy-top hex at cx, cz (edges 1 from its middle); null if clear
const WK_HEXC = Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + i * Math.PI / 3, R = 2 / Math.sqrt(3); return [Math.cos(a) * R, Math.sin(a) * R]; });
function wkHexOut(x, z, cx, cz, r) {
  const px = x - cx, pz = z - cz;
  let inside = true, best = 1e9, bx = 0, bz = 0, nx = 0, nz = 0;
  for (let i = 0; i < 6; i++) {
    const [ax, az] = WK_HEXC[i], [ex, ez] = WK_HEXC[(i + 1) % 6], ux = ex - ax, uz = ez - az;
    const t = Math.max(0, Math.min(1, ((px - ax) * ux + (pz - az) * uz) / (ux * ux + uz * uz))), qx = ax + ux * t, qz = az + uz * t, d = Math.hypot(px - qx, pz - qz);
    const na = (i + 1) * Math.PI / 3, enx = Math.cos(na), enz = Math.sin(na); // this edge's outward normal
    if (px * enx + pz * enz > 1) inside = false;
    if (d < best) { best = d; bx = qx; bz = qz; nx = enx; nz = enz; }
  }
  if (inside) return [cx + bx + nx * r, cz + bz + nz * r];
  if (best >= r) return null;
  const k = r / Math.max(1e-4, best); return [cx + bx + (px - bx) * k, cz + bz + (pz - bz) * k];
}
// you start on the road just outside the hall, or the nearest open ground to it
function wkSpawn() {
  const [hx, hz] = hxPos(0, 0);
  if (wkSiege()) { [WK.x, WK.z] = SGP.spawn; WK.face = Math.atan2(hx - WK.x, hz - WK.z); WK.cy = WK.face + Math.PI; WK.cp = .32; return; } // ashore on the side you picked, facing the hall
  for (let r = 1.6; r < 14; r += .4) for (let i = 0; i < 24; i++) {
    const a = Math.PI / 2 - i / 24 * Math.PI * 2 * (i % 2 ? -1 : 1) / 2, x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r;
    const c = wkCell(hxFromXZ(x, z)); if (c.solid || c.water || c.r) continue;
    const p = wkCollide(x, z, c.h); if (p.hit) continue;
    WK.x = x; WK.z = z; WK.face = Math.atan2(hx - x, hz - z); WK.cy = WK.face + Math.PI; return; // facing the hall, with open ground behind for the camera
  }
  WK.x = 0; WK.z = 2.6;
}

// ---------- the loop ----------
function wkLoop() {
  if (WK.raf) return;
  WK.t = performance.now();
  const tick = now => {
    WK.raf = 0; if (!WK.on) return;
    const dt = Math.min(.05, (now - WK.t) / 1000); WK.t = now;
    if (!IS3.canvas?.isConnected) { WK.raf = requestAnimationFrame(tick); return; }
    wkStep(now, dt);
    if (wkSiege() && typeof sgpFrame === 'function') sgpFrame(dt);
    if (!WK.on) return;
    wkAnim(now / 1000, dt);
    is3render(); // 2.103: drawn straight away, so what you see is never a frame behind your keys
    WK.raf = requestAnimationFrame(tick);
  };
  WK.raf = requestAnimationFrame(tick);
}
function wkStep(now, dt) {
  if (!wkOk()) { wkToggle(false); return; } // you went to another island
  if (now - (WK.cellsT || 0) > 500) { WK.cells = null; WK.cellsT = now; } // what's on each hex, looked up again twice a second
  const C = WK_C, K = view === 'islands' && !document.querySelector('dialog[open]') ? WK.keys : {};
  const fw = (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0), st = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0);
  let mx = 0, mz = 0;
  if (fw || st) { const c = Math.cos(WK.cy), s = Math.sin(WK.cy); mx = -s * fw + c * st; mz = -c * fw - s * st; const l = Math.hypot(mx, mz); mx /= l; mz /= l; }
  const moving = !!(fw || st);
  // stamina: sprinting and rolling use it, it comes back after a short rest
  const wantSprint = sprintHeld(K.shift) && moving && !WK.tired;
  if (wantSprint || WK.roll > 0) WK.rest = C.stam.wait; else WK.rest = Math.max(0, WK.rest - dt);
  if (wantSprint) WK.stam = Math.max(0, WK.stam - C.stam.sprint * dt);
  else if (!WK.rest) WK.stam = Math.min(C.stam.max, WK.stam + C.stam.regen * dt);
  if (WK.stam <= 0) WK.tired = true; else if (WK.tired && WK.stam >= C.stam.back) WK.tired = false;
  // speed: accelerate toward what you're pressing, slower to turn in the air
  let top = WK.swim ? (wantSprint ? C.swimFast : C.swim) : wantSprint ? C.sprint : C.jog;
  if (WK.ground && !WK.swim && wkCell(hxFromXZ(WK.x, WK.z)).hill) top *= C.hillSpeed; // 2.115: hills are slow to climb
  if (wkSiege()) top *= SGP.dead || SGP.root > 0 ? 0 : sgpAtk() ? .35 : 1; // 2.119: swinging slows you, a snare holds you
  let tx = mx * top, tz = mz * top;
  if (WK.rollBuf > 0) { WK.rollBuf -= dt; if (WK.roll <= 0 && WK.ground) wkRoll(); } // a roll pressed just before you could
  if (WK.roll > 0) {
    WK.roll -= dt; const p = 1 - WK.roll / C.roll.time;
    if (p >= C.roll.free && moving) WK.roll = 0; // 2.103: run straight out of the get-up
    else { const v = C.roll.speed * rollEase(p); tx = WK.rollDir[0] * v; tz = WK.rollDir[1] * v; }
  }
  const k = WK.roll > 0 ? 30 : !WK.ground && !WK.swim ? C.air : moving ? C.acc : C.dec;
  WK.vx += (tx - WK.vx) * Math.min(1, dt * k); WK.vz += (tz - WK.vz) * Math.min(1, dt * k);
  WK.sp = Math.hypot(WK.vx, WK.vz);
  if (moving && WK.roll <= 0) { const want = Math.atan2(mx, mz); let d = want - WK.face; d = Math.atan2(Math.sin(d), Math.cos(d)); WK.face += d * Math.min(1, dt * (WK.ground ? 12 : 5)); }
  // move, then slide out of anything solid
  const p = wkCollide(WK.x + WK.vx * dt, WK.z + WK.vz * dt, WK.y);
  WK.x = p.x; WK.z = p.z;
  if (p.hit?.door && moving && now > WK.cool && !wkSiege()) wkDoor(p.hit.door);
  // up and down: jumping, falling, landing, swimming
  const g = wkGround(WK.x, WK.z);
  WK.jumpBuf = Math.max(0, WK.jumpBuf - dt);
  let wet = wkWet(WK.x, WK.z);
  if (wet != null && WK.fly && !WK.ground && !WK.swim && WK.y > C.water - .05) wet = null; // a sprint jump clears the river hex
  if (wet != null) {
    const surf = wet - .3 * C.scale / .3; WK.surf = wet;
    if (!WK.swim) { WK.swim = true; if (WK.vy < -1 && typeof sfx === 'function') sfx('splash'); else if (typeof sfx === 'function') sfx('splash', { gap: 400 }); }
    WK.vy = 0; WK.y += (surf - WK.y) * Math.min(1, dt * 6); WK.ground = false; WK.air = 0;
  } else {
    if (WK.swim) { WK.swim = false; WK.y = Math.max(WK.y, g); WK.ground = true; }
    if (WK.ground) WK.fly = false;
    if (WK.ground) {
      if (g < WK.y - C.step) { WK.ground = false; WK.air = 0; WK.vy = 0; } // walked off a ledge
      else WK.y += (g - WK.y) * Math.min(1, dt * 18);
    }
    if (WK.ground || WK.air < C.coyote) { if (WK.jumpBuf > 0 && WK.roll <= 0) { WK.fly = !!(wantSprint && WK.sp > C.jog + .4); WK.vy = C.jump * (WK.fly ? C.sprintJump : 1); WK.ground = false; WK.air = C.coyote; WK.jumpBuf = 0; WK.jumped = now; if (typeof sfx === 'function') sfx('jump', { gap: 150 }); } }
    if (!WK.ground) {
      WK.air += dt; WK.vy -= C.grav * dt; WK.y += WK.vy * dt;
      if (WK.y <= g && WK.vy <= 0) { if (g - WK.y < .06) WK.y = g; const hard = WK.vy < -4.5; WK.vy = 0; WK.ground = true; WK.land = hard ? .28 : .12; if (typeof sfx === 'function') sfx('land', { gap: 150 }); }
    }
  }
  WK.land = Math.max(0, WK.land - dt);
  // the building you're next to gets a hint
  let near = null;
  if (!wkSiege()) for (const f of HX_FREE) { if (!f.at) continue; const [bx, bz] = hxPos(...hxQR(f.at)); if (Math.hypot(bx - WK.x, bz - WK.z) < 2.3) near = f; }
  if (near !== WK.near) { WK.near = near; wkHud(); }
  wkStamBar();
}
function wkJump() { if (WK.swim) return; WK.jumpBuf = WK_C.buffer; }
function wkRoll() {
  if (WK.swim || WK.stam < WK_C.roll.cost * .5) { WK.rollBuf = 0; return; }
  if (WK.roll > 0 || !WK.ground) { if (!(WK.rollBuf > 0)) WK.rollBuf = .18; return; } // 2.103: kept for a moment, so a roll pressed as you land still happens
  WK.rollBuf = 0;
  WK.stam = Math.max(0, WK.stam - WK_C.roll.cost); WK.roll = WK_C.roll.time; WK.rest = WK_C.stam.wait;
  // 2.103: you roll the way you're pressing (relative to the camera), not the way you were already going
  const K = WK.keys, fw = (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0), st = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0);
  if (fw || st) { const c = Math.cos(WK.cy), s = Math.sin(WK.cy); let x = -s * fw + c * st, z = -c * fw - s * st; const l = Math.hypot(x, z); WK.rollDir = [x / l, z / l]; }
  else WK.rollDir = [Math.sin(WK.face), Math.cos(WK.face)];
  WK.face = Math.atan2(WK.rollDir[0], WK.rollDir[1]);
  const sp = WK_C.roll.speed * .55; WK.vx = WK.rollDir[0] * Math.max(sp, Math.hypot(WK.vx, WK.vz)); WK.vz = WK.rollDir[1] * Math.max(sp, Math.hypot(WK.vx, WK.vz)); // no slow start
  WK.H?.play('Roll', { loop: false, fade: .06, speed: rollClipSpeed(WK_C.roll.time), restart: true, from: ROLL_FROM });
  if (typeof sfx === 'function') sfx('roll', { gap: 200 });
}
// walking into a page building opens that building's window
function wkDoor(f) {
  WK.cool = performance.now() + 1500;
  if (document.pointerLockElement) document.exitPointerLock();
  WK.vx = WK.vz = 0; WK.keys = {};
  if (typeof sfx === 'function') sfx('door');
  hxOpen(f.id);
}
function wkResize() { const cam = IS3.cam; if (!cam) return; cam.clearViewOffset(); cam.updateProjectionMatrix(); }

// ---------- the camera (called from is3draw) ----------
function wkCam(cam) {
  if (!WK.on || !WK.H) return false;
  const C = WK_C, dt = Math.min(.05, (performance.now() - (WK.camT || 0)) / 1000); WK.camT = performance.now();
  // the point the camera looks at follows you with a little lag (less up and down, so jumps don't jolt it)
  const tgt = [WK.x, WK.y + C.camH * C.scale / .3, WK.z];
  if (!WK.ct) WK.ct = tgt.slice();
  const f = 1 - Math.exp(-dt * 12), fy = 1 - Math.exp(-dt * 6);
  WK.ct[0] += (tgt[0] - WK.ct[0]) * f; WK.ct[2] += (tgt[2] - WK.ct[2]) * f; WK.ct[1] += (tgt[1] - WK.ct[1]) * fy;
  const [tx, ty, tz] = WK.ct, cp = WK.cp, sx = Math.cos(WK.cy) * C.camSide, sz = -Math.sin(WK.cy) * C.camSide;
  const dir = [Math.sin(WK.cy) * Math.cos(cp), Math.sin(cp), Math.cos(WK.cy) * Math.cos(cp)];
  // pull in in front of anything between you and the camera, then ease back out
  let free = WK.cd;
  for (let d = .3; d <= WK.cd; d += .1) {
    const x = tx + sx + dir[0] * d, y = ty + dir[1] * d, z = tz + sz + dir[2] * d, c = wkCell(hxFromXZ(x, z));
    const top = c.solid ? (c.a.kind === 'off' ? -9 : c.h) : c.r ? c.h + (c.tall || 1) : -9;
    if (y < top + .1 || y < wkGround(x, z) + .12) { free = Math.max(.35, d - .15); break; }
  }
  WK.cdNow += (free - WK.cdNow) * (free < WK.cdNow ? Math.min(1, dt * 25) : Math.min(1, dt * 3));
  const d = WK.cdNow;
  cam.position.set(tx + sx + dir[0] * d, ty + dir[1] * d, tz + sz + dir[2] * d);
  cam.lookAt(tx + sx, ty, tz + sz);
  return true;
}
// the animation follows what you're doing; footsteps follow the animation
function wkAnim(t, dt) {
  const H = WK.H; if (!H) return;
  H.root.position.set(WK.x, WK.y, WK.z); H.root.rotation.set(WK.swim && WK.sp > .3 ? .3 : 0, WK.face, 0, 'YXZ');
  const sp = WK.sp || 0, C = WK_C;
  if (WK.roll > 0) { /* the roll plays out */ }
  else if (wkSiege() && SGP.pose) H.play(SGP.pose, { loop: SGP.pose !== 'Death_A', fade: .1, speed: SGP.pose === 'Death_A' ? 1 : 1.25 }); // 2.119: swinging, held by a snare, fallen
  else if (WK.swim) { if (sp > .3) H.play('Running_B', { speed: .55 + sp * .15 }); else H.play('Idle', { speed: .7 }); }
  else if (!WK.ground && WK.air > .08) { if (H.cur !== 'Jump_Start' && H.cur !== 'Jump_Idle') H.play(WK.vy > 0 ? 'Jump_Start' : 'Jump_Idle', { loop: WK.vy <= 0, fade: .1, speed: WK.vy > 0 ? 1.5 : 1, from: WK.vy > 0 ? .3 : 0 }); else if (H.cur === 'Jump_Start' && (H.done() || WK.vy < -1)) H.play('Jump_Idle', { fade: .2 }); }
  else if (WK.land > 0 && sp < 1) H.play('Jump_Land', { loop: false, fade: .08, speed: 1.6, from: .15 });
  else H.loco(sp, { refs: [1.5, C.jog, C.sprint], idle: 'Idle', fade: H.cur === 'Roll' ? .3 : .2 }); // 2.103: one blended walk, jog and sprint
  H.update(dt, t);
  // footsteps on each foot fall
  if (WK.ground && !WK.swim && sp > .5 && H.cur === 'loco' && H.lc.main !== 'Idle') {
    const ph = H.phase() * 2 % 1; if (ph < WK.stepPh) wkStepSound(sp); WK.stepPh = ph;
  }
  if (WK.ripple) { if (WK.swim) { if (!WK.ripple.parent) IS3.scene.add(WK.ripple); WK.ripple.position.set(WK.x, (WK.surf ?? C.water) + .012, WK.z); const s = 1 + Math.sin(t * 3) * .12 + Math.min(1, sp) * .3; WK.ripple.scale.set(s, s, s); if (sp > .4 && Math.random() < dt * 3 && typeof sfx === 'function') sfx('swim', { gap: 450 }); } else if (WK.ripple.parent) IS3.scene.remove(WK.ripple); }
}
function wkStepSound(sp) {
  if (typeof sfx !== 'function') return;
  const c = wkCell(hxFromXZ(WK.x, WK.z));
  const tf = wkSt().tf?.[c.k]; // 2.82: boardwalks and footbridges sound like wood, stone paths like stone
  sfx('step', { surf: c.bridge || tf?.ps === 'board' || tf?.d === 'bridge' ? 'wood' : c.road || tf?.ps === 'stone' ? 'stone' : 'grass', vol: sp > 3.5 ? 1 : .7 });
}

// ---------- the walk HUD ----------
function wkHud() {
  let h = document.getElementById('wkhud');
  if (!WK.on) { h?.remove(); return; }
  if (!h) { h = document.createElement('div'); h.id = 'wkhud'; document.body.appendChild(h); }
  const n = WK.near;
  if (wkSiege()) { h.innerHTML = `<div class="wk-stam" hidden><i></i></div><div class="wk-keys"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move</span><span>Hold <kbd>Click</kbd>/<kbd>F</kbd> attack</span><span>${rollKbd()} roll, dodges shots</span><span><kbd>1</kbd> ${esc(SGP.skN || 'class skill')}</span><span>${document.pointerLockElement ? '<kbd>Esc</kbd> free the mouse' : 'Click to steer with the mouse'}</span></div>`; WK.bar = h.querySelector('.wk-stam'); return; }
  h.innerHTML = `${n ? `<div class="wk-near">${n.e} <b>${esc(n.n)}</b><span>Walk in to open ${esc(n.d.toLowerCase())}</span></div>` : ''}
    <div class="wk-stam" hidden><i></i></div>
    <div class="wk-keys"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move</span><span><kbd>Shift</kbd> sprint</span><span><kbd>Space</kbd> jump</span><span>${rollKbd()} roll</span><span>${document.pointerLockElement ? '<kbd>Esc</kbd> free the mouse' : 'Click to steer with the mouse'}</span><button type="button" class="btn small" data-wk="off"><kbd>V</kbd> Builder view</button></div>`;
  WK.bar = h.querySelector('.wk-stam');
}
function wkStamBar() {
  const b = WK.bar; if (!b) return;
  const full = WK.stam >= WK_C.stam.max - .5; b.hidden = full; if (full) return;
  b.firstChild.style.width = (WK.stam / WK_C.stam.max * 100).toFixed(1) + '%'; b.classList.toggle('tired', WK.tired);
}

// ---------- the roll key (2.103), shared with the Souls fights ----------
// Default: tap Shift to roll, hold Shift to sprint (like most Souls games). Settings can pick a key instead,
// and a mouse side button always rolls. ROLL_FROM skips the clip's slow crouch so the roll starts at once.
const ROLL_KEYS = [['tap', 'Tap Shift (hold Shift to sprint)'], ['c', 'C'], ['q', 'Q'], ['e', 'E'], ['x', 'X'], ['control', 'Ctrl']];
const ROLL_FROM = .06, ROLL_SHIFT = { at: 0, down: false, tap: .22 }; // tap: the longest press (s) that still counts as a tap
const rollKey = () => { const k = typeof D === 'object' && D && D.settings ? D.settings.rollKey : ''; return ROLL_KEYS.some(r => r[0] === k) ? k : 'tap'; };
const rollKbd = () => rollKey() === 'tap' ? 'tap <kbd>Shift</kbd>' : `<kbd>${ROLL_KEYS.find(r => r[0] === rollKey())[1]}</kbd>`;
// Shift sprints once it's held a moment (a quick tap is a roll); with another roll key it sprints at once
const sprintHeld = down => !!down && (rollKey() !== 'tap' || performance.now() - ROLL_SHIFT.at > ROLL_SHIFT.tap * 1000);
// the roll's speed over its length (0..1): full straight away, easing off into the get-up
const rollEase = p => p < .4 ? 1 : p > .85 ? 0 : 1 - (u => u * u * (3 - 2 * u))((p - .4) / .45);
const rollClipSpeed = time => (HERO.gltf?.animations.find(c => c.name === 'Roll')?.duration || 1.47) * (1 - ROLL_FROM) / time;
function rollNow() {
  if (typeof SO !== 'undefined' && SO && typeof soLive === 'function' && soLive()) { if (!SO.paused && !SO.cine) soAct('roll'); return true; }
  if (WK.on && view === 'islands' && !document.querySelector('dialog[open]')) { wkRoll(); return true; }
  return false;
}
// the key's own times (when it was really pressed), so a slow frame between them can't turn a tap into a hold
addEventListener('keydown', e => { if (e.key === 'Shift' && !e.repeat) { ROLL_SHIFT.at = e.timeStamp || performance.now(); ROLL_SHIFT.down = true; } }, true);
addEventListener('keyup', e => {
  if (e.key !== 'Shift') return;
  const tap = ROLL_SHIFT.down && (e.timeStamp || performance.now()) - ROLL_SHIFT.at < ROLL_SHIFT.tap * 1000; ROLL_SHIFT.down = false;
  if (tap && rollKey() === 'tap') rollNow();
}, true);
addEventListener('keydown', e => {
  const rk = rollKey(); if (rk === 'tap' || e.repeat || e.metaKey || e.altKey || wkTyping(e.target) || e.key.toLowerCase() !== rk || (e.ctrlKey && rk !== 'control')) return;
  if (rollNow()) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
addEventListener('mousedown', e => { if ((e.button === 3 || e.button === 4) && rollNow()) e.preventDefault(); }, true); // mouse side buttons
addEventListener('mouseup', e => { if (e.button === 3 || e.button === 4) e.preventDefault(); }, true); // and don't go back a page

// ---------- input ----------
const WK_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'];
addEventListener('keydown', e => {
  if (e.metaKey || e.altKey || wkTyping(e.target) || (typeof SO !== 'undefined' && SO)) return;
  const k = e.key.toLowerCase();
  if (e.ctrlKey && k !== 'control') return;
  if (wkSiege() && view === 'islands') { // 2.119: siege keys: F attacks (held), 1 fires the class skill; V and Esc don't leave
    if (k === 'f') { SGP.atkKey = true; e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (k === '1') { if (!e.repeat) SGP.skillReq = true; e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (k === 'v' || (k === 'escape' && !document.pointerLockElement)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  }
  if (WK_ENABLED && k === 'v' && !e.repeat && (view === 'islands' || WK.on) && !document.querySelector('dialog[open]')) {
    e.preventDefault(); e.stopImmediatePropagation(); wkToggle(); return;
  }
  if (!WK.on || view !== 'islands') return;
  if (WK_KEYS.includes(k)) { WK.keys[k] = true; e.preventDefault(); e.stopImmediatePropagation(); }
  else if (k === ' ') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) wkJump(); }
  else if (k === 'escape' && !document.pointerLockElement && !ui.isPanel) { e.preventDefault(); e.stopImmediatePropagation(); wkToggle(false); }
}, true);
addEventListener('keyup', e => { WK.keys[e.key.toLowerCase()] = false; if (e.key === 'Shift') WK.keys.shift = false; if (wkSiege() && e.key.toLowerCase() === 'f') SGP.atkKey = false; }, true);
addEventListener('blur', () => { WK.keys = {}; if (wkSiege()) SGP.atkKey = SGP.atkMouse = false; });
// the mouse turns the camera: locked after a click, or by dragging
addEventListener('pointerdown', e => {
  if (!WK.on || view !== 'islands' || !e.target.classList?.contains('g3canvas')) return;
  e.stopImmediatePropagation(); e.preventDefault();
  if (e.button !== 0) return; // 2.83: right click is free; 2.103: side buttons roll
  if (wkSiege()) SGP.atkMouse = true; // 2.119: hold to keep swinging
  if (!document.pointerLockElement && IS3.canvas.requestPointerLock) { try { const p = IS3.canvas.requestPointerLock(); if (p?.catch) p.catch(() => { }); } catch (er) { } }
  WK.drag = [e.clientX, e.clientY];
}, true);
addEventListener('contextmenu', e => { if (WK.on && e.target.classList?.contains('g3canvas')) e.preventDefault(); }, true);
addEventListener('pointermove', e => {
  if (!WK.on || view !== 'islands') return;
  let dx = 0, dy = 0;
  if (document.pointerLockElement === IS3.canvas) { dx = e.movementX; dy = e.movementY; }
  else if (WK.drag && e.buttons) { dx = e.clientX - WK.drag[0]; dy = e.clientY - WK.drag[1]; WK.drag = [e.clientX, e.clientY]; }
  else return;
  e.stopImmediatePropagation();
  WK.cy -= dx * .0042; WK.cp = Math.max(-.2, Math.min(1.15, WK.cp + dy * .0035));
}, true);
addEventListener('pointerup', e => { if (wkSiege() && e.button === 0) SGP.atkMouse = false; if (WK.on && WK.drag) { WK.drag = null; if (view === 'islands') e.stopImmediatePropagation(); } }, true);
addEventListener('wheel', e => { if (!WK.on || view !== 'islands' || !e.target.classList?.contains('g3canvas')) return; e.stopImmediatePropagation(); e.preventDefault(); WK.cd = Math.max(1.2, Math.min(6, WK.cd * (e.deltaY > 0 ? 1.1 : .9))); }, { capture: true, passive: false });
document.addEventListener('pointerlockchange', () => wkHud());
addEventListener('resize', () => { if (WK.on) setTimeout(wkResize, 50); });
document.addEventListener('click', e => { const el = e.target.closest('[data-wk]'); if (!el) return; e.preventDefault(); wkToggle(el.dataset.wk === 'on' ? true : el.dataset.wk === 'off' ? false : undefined); });
