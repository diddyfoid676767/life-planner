'use strict';
/* The troops' own models (2.136, troop stage T2). Loaded after hero.js, before siege4.js.
   web/hero/troops.glb (tools/troops-pack.mjs) holds:
   - the KayKit Adventurers (CC0): Knight = Swordsman, Rogue (hooded) = Archer, Barbarian = Brute, Mage = Healer,
     on one shared rig ("K"), each body one skinned mesh, with their weapons, hats and capes on the bones;
   - Quaternius Ultimate Monsters (CC0): Mushnub = Scamp, Spiky Blob = Boomcap; 2.137: Yeti = Stoneback, Dino = Charger,
     Wizard blob = Lumen Mage; 2.138 (troop stage T4): Armabee = Armabee, Dragon = Ember Drake (the flyers);
     2.139 (troop stage T5): Ghost = Wisp.
   Each type looks different at each troop level (bigger weapons, a shield, a helmet or hat, a cape, then gold at
   level 5). A troop is a clone of a ready-made template for its type and level, so every troop of a type shares
   the same meshes and materials (only the bones are its own). tmMake() returns the same shape as heroMake()
   ({ root, play, update, speed, dispose }), so the siege view, replays and the Critter Pen use it as before.
   Until the file has loaded (or if it fails) sgaMake keeps the T1 stand-ins on the hero rig. */

// shown in Settings, under the music credits (all CC0, so credit isn't required, but it's kind)
const TM_CREDITS = [
  'Your character, villagers and hair: Quaternius (quaternius.com), Universal Animation Library, Ultimate Modular Men and Women, Modular Character Outfits, CC0.',
  'Swordsmen, archers, brutes and healers: KayKit Adventurers by Kay Lousberg (kaylousberg.com), CC0.',
  'Scamps, Boomcaps, Stonebacks, Chargers, Lumen Mages, Armabees, Ember Drakes and Wisps: Quaternius Ultimate Monsters (quaternius.com), CC0.',
  'Island buildings and tiles: KayKit Medieval Hexagon by Kay Lousberg, CC0.',
];
const TM = { gltf: null, loading: null, fail: false, tpl: {}, mats: {}, ht: {} };
// per type: the rig, how tall it stands (in the siege's units, before the level growth), and what it carries
// at each level (props by name, from troops.glb). col tints the monsters (their own colours are flat).
const TM_LOOK = {
  sword: { rig: 'K', ht: 1.05, lv: [['1H_Sword'], ['1H_Sword', 'Round_Shield'], ['1H_Sword', 'Round_Shield', 'Knight_Helmet'], ['1H_Sword', 'Badge_Shield', 'Knight_Helmet', 'Knight_Cape'], ['1H_Sword', 'Spike_Shield', 'Knight_Helmet', 'Knight_Cape']] },
  archer: { rig: 'K', ht: 1.0, lv: [['1H_Crossbow'], ['1H_Crossbow', 'Knife_Offhand'], ['1H_Crossbow', 'Knife_Offhand', 'Rogue_Cape'], ['2H_Crossbow', 'Rogue_Cape'], ['2H_Crossbow', 'Rogue_Cape']] },
  brute: { rig: 'K', ht: 1.4, lv: [['1H_Axe'], ['1H_Axe', '1H_Axe_Offhand'], ['2H_Axe', 'Barbarian_Hat'], ['2H_Axe', 'Barbarian_Hat', 'Barbarian_Cape'], ['2H_Axe', 'Barbarian_Hat', 'Barbarian_Cape']] },
  healer: { rig: 'K', ht: 1.0, lv: [['1H_Wand'], ['1H_Wand', 'Mage_Hat'], ['2H_Staff', 'Mage_Hat'], ['2H_Staff', 'Mage_Hat', 'Mage_Cape'], ['2H_Staff', 'Mage_Hat', 'Mage_Cape', 'Spellbook']] },
  scamp: { rig: 'M_scamp', ht: .78, col: { Main: '#f1dcc0', Secondary: '#e03131' }, lv: [[], ['sack'], ['sack', 'coin'], ['sack2', 'coin', 'scarf'], ['sack2', 'coin', 'scarf', 'crown']] },
  boom: { rig: 'M_boom', ht: .8, col: { Main: '#3d4148' }, lv: [['fuse'], ['fuse', 'band'], ['fuse', 'band', 'stripe'], ['fuse2', 'band', 'stripe'], ['fuse2', 'band', 'stripe', 'crown']] },
  // 2.137 (troop stage T3): the Yeti as a grey Stoneback with rocks on its back, the Dino as the Charger, the Wizard blob as the Lumen Mage.
  // map: their own clip names, where they differ from the blobs' (TM_MON)
  stone: { rig: 'M_stone', ht: 1.6, col: { Main: '#6f747c', Secondary: '#b3ad9f' }, map: { Hit_A: 'HitReact', Hit_B: 'HitReact', Cheer: 'Yes' }, lv: [['rocks'], ['rocks', 'moss'], ['rocks2', 'moss', 'band'], ['rocks2', 'moss', 'band', 'spikes'], ['rocks2', 'moss', 'band', 'spikes', 'crown']] },
  charger: { rig: 'M_charger', ht: 1.15, map: { Hit_A: 'HitReact', Hit_B: 'HitReact', Running_A: 'Run', Running_B: 'Run', Cheer: 'Yes' }, lv: [[], ['saddle'], ['saddle', 'horn'], ['saddle', 'horn', 'plate'], ['saddle', 'horn', 'plate', 'crown']] },
  // 2.138 (troop stage T4): the flyers. They have no walk or plain idle, only flying clips
  bee: { rig: 'M_bee', ht: .95, col: { Main: '#3b3f48', Secondary: '#ffc531', Wings: '#d0ebff' }, map: { Idle: 'Flying_Idle', Walking_A: 'Fast_Flying', Walking_C: 'Fast_Flying', Running_A: 'Fast_Flying', Running_B: 'Fast_Flying', Hit_A: 'HitReact', Hit_B: 'HitReact', Cheer: 'Yes', Spellcast_Raise: 'Yes', Jump_Idle: 'Fast_Flying' }, lv: [[], ['stripe'], ['stripe', 'sting'], ['stripe', 'sting', 'plate'], ['stripe', 'sting', 'plate', 'crown']] },
  drake: { rig: 'M_drake', ht: 1.7, col: { Main: '#e8590c', Secondary: '#7a1f0b', Horn: '#ffe8cc' }, map: { Idle: 'Flying_Idle', Walking_A: 'Fast_Flying', Walking_C: 'Fast_Flying', Running_A: 'Fast_Flying', Running_B: 'Fast_Flying', Hit_A: 'HitReact', Hit_B: 'HitReact', Cheer: 'Yes', Spellcast_Raise: 'Yes', Jump_Idle: 'Fast_Flying' }, lv: [['ember'], ['ember', 'collar'], ['ember2', 'collar', 'spines'], ['ember2', 'collar', 'spines', 'saddle'], ['ember2', 'collar', 'spines', 'saddle', 'crown']] },
  // 2.139 (troop stage T5): the Ghost as the Wisp. It floats (siege4 lifts it a little) and only has the flying clips
  wisp: { rig: 'M_wisp', ht: .95, col: { Main: '#e7f5ff', White: '#ffffff', Black: '#1b1e3d' }, map: { Idle: 'Flying_Idle', Walking_A: 'Fast_Flying', Walking_C: 'Fast_Flying', Running_A: 'Fast_Flying', Running_B: 'Fast_Flying', Hit_A: 'HitReact', Hit_B: 'HitReact', Cheer: 'Yes', Spellcast_Raise: 'Yes', Jump_Idle: 'Fast_Flying' }, lv: [['glow'], ['glow', 'lantern'], ['glow', 'lantern', 'hood'], ['glow2', 'lantern', 'hood', 'chain'], ['glow2', 'lantern', 'hood', 'chain', 'crown']] },
  lmage: { rig: 'M_lmage', ht: .9, col: { Main: '#3b5bdb', Secondary: '#ffd43b' }, lv: [['orb'], ['orb', 'halo'], ['orb2', 'halo'], ['orb2', 'halo', 'stars'], ['orb2', 'halo', 'stars', 'crown']] },
};
// what each type plays: the siege view asks with the old (KayKit) names; the monsters have their own clips
const TM_MON = { Idle: 'Idle', Walking_A: 'Walk', Walking_C: 'Walk', Running_A: 'Walk', Running_B: 'Walk', Death_A: 'Death', Hit_A: 'HitRecieve', Hit_B: 'HitRecieve', Cheer: 'Dance', Spellcast_Raise: 'Yes', Jump_Idle: 'Jump' };
// each type's attack, by level: the swordsman swaps between three cuts, the rest have their own
function tmSwing(t, lv, sw, id) {
  if (t === 'sword') return ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Stab'][Math.floor(sw / .9 + id) % 3];
  if (t === 'archer') return lv >= 4 ? '2H_Ranged_Shoot' : '1H_Ranged_Shoot';
  if (t === 'brute') return lv >= 3 ? '2H_Melee_Attack_Chop' : ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Horizontal'][Math.floor(sw / 1.1 + id) % 2];
  if (t === 'healer') return 'Spellcast_Shoot';
  if (t === 'scamp' || t === 'boom' || t === 'lmage') return 'Bite_Front';
  if (t === 'stone' || t === 'charger') return 'Punch';
  if (t === 'bee') return 'Punch';
  if (t === 'drake') return 'Headbutt';
  if (t === 'wisp') return 'Punch';
  return 'Idle';
}

function tmLoad() {
  if (TM.gltf || TM.fail) return Promise.resolve(TM.gltf);
  if (TM.loading) return TM.loading;
  if (!window.THREE?.GLTFLoader) return Promise.resolve(null);
  TM.loading = new Promise((ok, no) => new THREE.GLTFLoader().load('hero/troops.glb', ok, undefined, no)).then(g => {
    // the KayKit clips walk on the spot already; the monsters' too. Keep the hips from drifting anyway
    for (const a of g.animations) for (const tr of a.tracks) if (/^(root|hips|mu_Body|sp_Body)\.position$/.test(tr.name) && /Walk|Running|Idle/.test(a.name)) { const v = tr.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; } }
    TM.gltf = g; return g;
  }).catch(e => { console.error('troops', e); TM.fail = true; return null; });
  return TM.loading;
}
function tmReady() { if (!TM.gltf && !TM.fail) tmLoad(); return !!TM.gltf; }

// ---------- materials: the same toon light and warm rim as your hero ----------
function tmToon(src, o = {}) {
  const m = new THREE.MeshToonMaterial({ map: o.map === undefined ? src.map || null : o.map, color: o.col ? new THREE.Color(o.col) : src.color ? src.color.clone() : new THREE.Color('#fff'), gradientMap: typeof heroGrad === 'function' ? heroGrad() : null });
  if (o.glow) { m.emissive = new THREE.Color(o.glow); m.emissiveIntensity = o.gi || .35; }
  if (typeof HERO_RIM === 'string') { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', HERO_RIM + '#include <output_fragment>'); }; m.customProgramCacheKey = () => 'tmtoon'; }
  return m;
}
const tmMat = (key, mk) => TM.mats[key] || (TM.mats[key] = mk());

// little extra parts for the monsters' levels (the KayKit ones use the pack's own props). h = how tall it stands
function tmBits(g, t, parts, L5, h) {
  const add = (geo, col, x, y, z, glow) => { const m = new THREE.Mesh(geo, tmMat(`bit:${col}:${glow ? 1 : 0}`, () => tmToon({}, { col, map: null, glow: glow ? col : null, gi: .9 }))); m.position.set(x, y * h, z); m.castShadow = !glow; g.add(m); return m; };
  const gold = '#ffc94d';
  for (const p of parts) {
    if (t === 'scamp') {
      if (p === 'sack' || p === 'sack2') { const s = p === 'sack2' ? 1.3 : 1; const b = add(new THREE.SphereGeometry(.13 * s, 10, 8), '#b08550', 0, .32, -.26); b.scale.y = .9; add(new THREE.CylinderGeometry(.03 * s, .045 * s, .06, 8), '#8a6438', 0, .32 + .17 * s, -.26); }
      if (p === 'coin') { const c = add(new THREE.CylinderGeometry(.06, .06, .02, 14), gold, 0, .22, .2); c.rotation.x = Math.PI / 2; }
      if (p === 'scarf') { const r = add(new THREE.TorusGeometry(.2, .035, 6, 18), '#1c7ed6', 0, .52, 0); r.rotation.x = Math.PI / 2; }
      if (p === 'crown') tmCrown(add, 0, 1.02, 0, .12);
    } else if (t === 'boom') {
      if (p === 'fuse' || p === 'fuse2') {
        const n = p === 'fuse2' ? 2 : 1;
        for (let i = 0; i < n; i++) { const x = n > 1 ? (i ? .09 : -.09) : 0, f = add(new THREE.CylinderGeometry(.025, .025, .18, 6), '#c9a66b', x, .98, 0); f.rotation.z = n > 1 ? (i ? -.35 : .35) : .15; const s = add(new THREE.SphereGeometry(.05, 8, 6), '#ffd43b', x * 1.6 - (n > 1 ? 0 : .015), 1.1, 0, true); s.userData.spark = 1; }
      }
      if (p === 'band') { const r = add(new THREE.TorusGeometry(.33, .035, 6, 22), '#c08a2f', 0, .3, 0); r.rotation.x = Math.PI / 2; }
      if (p === 'stripe') { const r = add(new THREE.TorusGeometry(.31, .028, 6, 22), '#fa5252', 0, .45, 0); r.rotation.x = Math.PI / 2; }
      if (p === 'crown') tmCrown(add, 0, 1.04, 0, .11);
    } else if (t === 'stone') { // 2.137: rocks on its back, moss, a gold band, then stone spikes
      if (p === 'rocks' || p === 'rocks2') { const n = p === 'rocks2' ? 5 : 3; for (let i = 0; i < n; i++) { const r = add(new THREE.DodecahedronGeometry(.13 + (i % 2) * .05, 0), i % 2 ? '#6c6f75' : '#a5a8ad', (i - (n - 1) / 2) * .17, .62 + (i % 3) * .07, -.3 - (i % 2) * .04); r.rotation.set(i, i * 2, 0); } }
      if (p === 'moss') for (const x of [-.22, .2]) { const m = add(new THREE.SphereGeometry(.09, 8, 6), '#5c940d', x, .78, -.24); m.scale.y = .5; }
      if (p === 'band') { const r = add(new THREE.TorusGeometry(.34, .04, 6, 22), '#c08a2f', 0, .42, 0); r.rotation.x = Math.PI / 2; }
      if (p === 'spikes') for (let i = 0; i < 3; i++) { const c = add(new THREE.ConeGeometry(.06, .2, 5), '#dee2e6', (i - 1) * .16, .86, -.3); c.rotation.x = -.5; }
      if (p === 'crown') tmCrown(add, 0, 1.02, 0, .13);
    } else if (t === 'charger') { // a saddle, gold horn caps, then armour plates
      if (p === 'saddle') { const b = add(new THREE.BoxGeometry(.28, .06, .3), '#7a4a26', 0, .55, -.08); b.rotation.x = .15; add(new THREE.BoxGeometry(.3, .03, .32), '#c08a2f', 0, .52, -.08); }
      if (p === 'horn') for (const x of [-.1, .1]) add(new THREE.ConeGeometry(.04, .1, 6), gold, x, .97, .12);
      if (p === 'plate') { for (const x of [-.2, .2]) { const pl = add(new THREE.BoxGeometry(.05, .2, .28), '#adb5bd', x, .5, -.05); pl.rotation.z = x > 0 ? -.25 : .25; } }
      if (p === 'crown') tmCrown(add, 0, 1.04, 0, .1);
    } else if (t === 'bee') { // 2.138: gold stripes, a gold sting, armour plates
      if (p === 'stripe') for (const y of [.36, .5]) { const r = add(new THREE.TorusGeometry(.2, .025, 5, 18), '#ffd43b', 0, y, -.12); r.rotation.x = Math.PI / 2; }
      if (p === 'sting') { const c = add(new THREE.ConeGeometry(.05, .2, 6), gold, 0, .3, -.38); c.rotation.x = -Math.PI / 2 - .4; }
      if (p === 'plate') { const b = add(new THREE.SphereGeometry(.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#adb5bd', 0, .62, -.02); b.scale.set(1, .5, 1.2); }
      if (p === 'crown') tmCrown(add, 0, 1.02, .05, .09);
    } else if (t === 'drake') { // ember glow in its chest, a gold collar, back spines, then a war saddle
      if (p === 'ember' || p === 'ember2') { const o = add(new THREE.IcosahedronGeometry(p === 'ember2' ? .12 : .08, 1), '#ff922b', 0, .45, .42, true); o.userData.spark = 1; }
      if (p === 'collar') { const r = add(new THREE.TorusGeometry(.16, .035, 6, 18), '#c08a2f', 0, .66, .32); r.rotation.x = Math.PI / 2 - .5; }
      if (p === 'spines') for (let i = 0; i < 4; i++) { const c = add(new THREE.ConeGeometry(.045, .16, 4), '#ffe8cc', 0, .7 - i * .04, .1 - i * .16); c.rotation.x = -.4; }
      if (p === 'saddle') { add(new THREE.BoxGeometry(.3, .07, .3), '#7a4a26', 0, .64, -.05); add(new THREE.BoxGeometry(.33, .03, .33), gold, 0, .61, -.05); }
      if (p === 'crown') tmCrown(add, 0, .86, .12, .1);
    } else if (t === 'wisp') { // 2.139: a pale glow inside, a little lantern, a hood, a ghostly chain
      if (p === 'glow' || p === 'glow2') { const o = add(new THREE.IcosahedronGeometry(p === 'glow2' ? .11 : .08, 1), '#a5f3fc', 0, .5, .05, true); o.userData.spark = 1; }
      if (p === 'lantern') { add(new THREE.BoxGeometry(.09, .12, .09), '#495057', .32, .4, .14); const l = add(new THREE.SphereGeometry(.045, 8, 6), '#ffe066', .32, .4, .14, true); l.userData.bob = 1; }
      if (p === 'hood') { const h = add(new THREE.SphereGeometry(.25, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#5f3dc4', 0, .8, -.02); h.scale.set(1, .7, 1.05); }
      if (p === 'chain') for (let i = 0; i < 4; i++) { const r = add(new THREE.TorusGeometry(.04, .012, 4, 8), '#adb5bd', -.25, .3 - i * .06, -.05); r.rotation.y = i % 2 ? Math.PI / 2 : 0; }
      if (p === 'crown') tmCrown(add, 0, 1.02, 0, .1);
    } else if (t === 'lmage') { // a floating Lumen orb, then a halo, then little stars
      if (p === 'orb' || p === 'orb2') { const o = add(new THREE.IcosahedronGeometry(p === 'orb2' ? .1 : .075, 1), '#7fdcff', .32, .75, .12, true); o.userData.bob = 1; }
      if (p === 'halo') { const r = add(new THREE.TorusGeometry(.2, .02, 4, 20), '#ffe066', 0, 1.12, 0, true); r.rotation.x = Math.PI / 2; }
      if (p === 'stars') for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, st = add(new THREE.OctahedronGeometry(.04, 0), '#fff3bf', Math.cos(a) * .42, .5, Math.sin(a) * .42, true); st.userData.bob = 2 + i; }
      if (p === 'crown') tmCrown(add, 0, 1.18, 0, .1);
    }
  }
  if (L5) { const r = add(new THREE.TorusGeometry(.5, .04, 4, 20), gold, 0, .05 / h, 0, true); r.rotation.x = Math.PI / 2; }
}
function tmCrown(add, x, y, z, s) { // y is a share of the height, s a size
  const c = add(new THREE.CylinderGeometry(s, s * .9, s * .5, 10, 1, true), '#ffc94d', x, y, z); c.material.side = THREE.DoubleSide;
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, k = add(new THREE.ConeGeometry(s * .22, s * .5, 4), '#ffc94d', x + Math.cos(a) * s * .9, y, z + Math.sin(a) * s * .9); k.position.y += s * .45; }
}

// how tall a rig stands in its rest pose: its skinned vertices, posed by the bones (the quantized meshes keep
// their real size in the bind matrices, so the plain bounding box doesn't tell)
function tmBox(rig, bodyOnly) {
  let lo = 1e9, hi = -1e9; const v = new THREE.Vector3();
  rig.traverse(m => {
    if (!m.isSkinnedMesh || (bodyOnly && !/^body_/.test(m.name))) return;
    m.skeleton.update(); const n = m.geometry.attributes.position.count, step = Math.max(1, Math.floor(n / 400));
    for (let i = 0; i < n; i += step) { v.fromBufferAttribute(m.geometry.attributes.position, i); m.boneTransform(i, v); v.applyMatrix4(m.matrixWorld); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
  });
  return hi > lo ? [lo, hi] : [0, 1];
}

// ---------- templates: one per type and level, built once ----------
function tmTemplate(t, lv) {
  const key = t + lv; if (TM.tpl[key]) return TM.tpl[key];
  const G = TM.gltf, L = TM_LOOK[t]; if (!G || !L) return null;
  const src = G.scene.getObjectByName(L.rig); if (!src) return null;
  const rig = THREE.SkeletonUtils.clone(src); rig.position.set(0, 0, 0);
  const keep = new Set((L.lv[lv - 1] || L.lv[0]).map(p => t + '__' + p)), L5 = lv >= 5, drop = [];
  rig.traverse(m => {
    if (!m.isMesh) return;
    const nm = m.name.replace(/_\d+$/, ''), own = m.parent?.name?.startsWith?.(t + '__') ? m.parent.name : nm; // multi-material meshes come in as a group of meshes
    if (L.rig === 'K') {
      if (m.isSkinnedMesh) { if (nm !== 'body_' + t) { drop.push(m); return; } m.material = tmMat('body:' + t, () => tmToon(m.material)); }
      else { if (!keep.has(own)) { drop.push(m); return; } m.material = L5 ? tmMat('gold:' + t, () => tmToon(m.material, { glow: '#ffb000', gi: .3 })) : tmMat('body:' + t, () => tmToon(m.material)); }
    } else {
      const part = (m.material?.name || '').split(':')[1] || '', c = L.col && Object.entries(L.col).find(([k]) => part.endsWith(k))?.[1];
      m.material = tmMat(`${t}:${part}`, () => tmToon(m.material, { col: c || undefined, map: null }));
    }
    m.castShadow = true; m.frustumCulled = false;
  });
  drop.forEach(m => m.parent?.remove(m));
  // stand it on the ground, the right height for the siege
  rig.updateMatrixWorld(true);
  if (!TM.ht[t]) TM.ht[t] = tmBox(rig, L.rig === 'K');
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.add(rig);
  const [lo, hi] = TM.ht[t], k = L.ht / (hi - lo); body.scale.setScalar(k); body.position.y = -lo * k; // feet on the ground
  if (L.rig !== 'K') tmBits(root, t, L.lv[lv - 1] || [], L5, L.ht); else if (L5) tmBits(root, t, [], true, L.ht);
  return TM.tpl[key] = root;
}

// a troop: its own copy of the template's bones, sharing the meshes and materials
function tmMake(t, lv = 1, k = 1) {
  if (!TM.gltf) return null;
  lv = Math.max(1, Math.min(5, lv | 0 || 1));
  const tpl = tmTemplate(t, lv); if (!tpl) return null;
  const root = THREE.SkeletonUtils.clone(tpl), L = TM_LOOK[t], G = TM.gltf, pre = L.rig === 'K' ? 'K|' : t + '|';
  root.scale.setScalar(k * (1 + .04 * (lv - 1)));
  const rig = root.children[0].children[0];
  const lowQ = typeof D === 'object' && D?.settings?.lowQuality;
  const outline = !lowQ && L.rig === 'K' && typeof heroOutline === 'function' ? heroOutline(rig) : null; // the ink line on the body, like your hero
  const sparks = [], bobs = []; root.traverse(m => { if (m.userData?.spark) sparks.push(m); if (m.userData?.bob) bobs.push([m, m.position.y]); });
  const mixer = new THREE.AnimationMixer(rig), acts = {};
  const clip = n => { const nm = L.rig === 'K' ? n : L.map?.[n] || TM_MON[n] || n; return G.animations.find(a => a.name === pre + nm) || G.animations.find(a => a.name === pre + (L.map?.Idle || 'Idle')); };
  const H = { root, rig, mixer, tm: true, t, lv, cur: '', act: null, outline,
    play(name, { fade = .15, loop = true, speed = 1, restart = false } = {}) {
      const c = clip(name); if (!c) return null;
      const a = acts[c.name] || (acts[c.name] = mixer.clipAction(c));
      a.timeScale = speed;
      if (H.act === a && !restart) return a;
      a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop; a.enabled = true; a.setEffectiveWeight(1);
      if (H.act && H.act !== a) a.crossFadeFrom(H.act, fade, false); a.play();
      H.cur = name; H.act = a; return a;
    },
    swing: (sw, id) => tmSwing(t, lv, sw, id),
    speed(s) { if (H.act) H.act.timeScale = s; },
    update(dt, tm = performance.now() / 1000) { mixer.update(dt); for (const s of sparks) s.scale.setScalar(.8 + .45 * Math.abs(Math.sin(tm * 9 + s.id))); for (const [b, y0] of bobs) { b.position.y = y0 + Math.sin(tm * 2.4 + b.userData.bob) * .05; b.rotation.y = tm * 1.5; } },
    dispose() { root.parent?.remove(root); mixer.stopAllAction(); outline?.dispose(); },
  };
  H.play('Idle');
  return H;
}
