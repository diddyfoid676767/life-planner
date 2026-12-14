'use strict';
/* Heroes (2.84, round 2 stage R2): your character everywhere (island walk, fights, the You
   page) and the villagers, made from the Quaternius "Universal" character family (CC0):
   the Universal Base Characters' heads, the Fantasy outfits (Peasant and Ranger, male and
   female), the matching hair pieces and weapons, and the Universal Animation Library 1+2.
   Packed by tools/qhero-pack.mjs into hero/qhero.glb and hero/q/*.jpg.

   One rig drives everything, so head, body, hair and hood all belong to the same model (no
   more pasted-on toon head). Your look is rebuilt from matching parts:
   - body shape (look.body: 'm' or 'f'), build and height;
   - skin tone, hair colour and eye colour recolour the painted textures (keeping their
     light and shade); kit colour and kit patterns recolour the cloth, shoes the boots;
   - hair styles map to the nearest of the pack's hair pieces (HERO_HAIR); a beard is its own
     piece; the Ranger hood is a real part of the outfit;
   - other headwear, eyewear, extras, charms and pets are the toon builders from av3d.js,
     fitted to the new head and bones (HERO_FIT).
   Your class picks the outfit and weapons (HERO_KIT). Looks that can't be remade on the
   new character are refunded once (heroRefund, run on start-up from whatsNewCheck).

   heroMake({ spec, gear, cls, outfit, props, scale }) gives { root, play(name), update(dt), ... }.
   Old animation names (from the KayKit pack) still work: HERO_CLIP maps them. */

const HERO = { gltf: null, loading: null, fail: false, tex: {}, hair2: null };
const HERO_OUTFIT = { guardian: 'Knight', tactician: 'Knight', striker: 'Barbarian', monk: 'Barbarian', sage: 'Mage', bard: 'Mage', ranger: 'Rogue', rogue: 'Rogue' };
const HERO_OUTFITS = ['Knight', 'Barbarian', 'Mage', 'Rogue'];
// what each class wears: an outfit, the parts of it, parts borrowed from the other outfit, and its weapons
const HERO_KIT = {
  Knight: { o: 'Ranger', parts: ['Body', 'Legs', 'Arms', 'Feet', 'Pauldron', 'Bracer', 'Belt_1'], r: 'Sword', l: 'Shield_Heater' },
  Barbarian: { o: 'Peasant', parts: ['Body', 'Legs', 'Arms', 'Feet'], more: ['Ranger_Bracer', 'Ranger_Belt_1'], r: 'Axe' },
  Mage: { o: 'Peasant', parts: ['Body', 'Legs', 'Arms', 'Feet'], more: ['Ranger_Belt_2'], r: 'Staff', l: 'Book' },
  Rogue: { o: 'Ranger', parts: ['Body', 'Legs', 'Arms', 'Feet', 'Belt_1', 'Belt_2'], r: 'Dagger', l: 'Dagger' },
};
// your hair style -> its hair piece (null: none). 2.120: one piece per style, so every style looks like its picture.
// Names are the Universal pieces in qhero.glb; '+name' is one of the extra pieces in hair2.glb (heroHair2).
const HERO_HAIR = {
  h_short: 'SimpleParted', h_buzz: 'Buzzed', h_long: 'Long', h_topknot: 'Buns', h_bald: null,
  h_wolf: '+shaggy', h_spiky: '+spiky', h_fringe: '+messy', h_pony: '+tail', h_flow: '+flowing', h_mohawk: '+mohawk', h_quiff: '+swept',
  h_side: '+sidepart', h_wavy: '+layered', h_undercut: '+sideshave', h_bob: '+bob', h_straight: '+straight', h_band: '+headband', h_shoulder: '+shoulder', h_crop: '+pixie', h_hooded: '+hooded',
  // retired names (2.120): each still draws the style it's swapped to (HERO_SWAP)
  h_slick: 'SimpleParted', h_hero: '+messy', h_curly: '+messy', h_afro: 'Buzzed', h_cornrows: 'Buzzed', h_hightop: 'Buzzed', h_twists: 'Buzzed',
  h_locs: '+straight', h_braids: '+straight', h_bun: 'Buns', h_spacebuns: 'Buns', h_pigtails: 'Buns', h_mullet: 'Long', h_frosted: 'SimpleParted',
};
// facial hair (look.beard) -> its piece; stubble is the Universal beard pulled flat (heroStubble)
const HERO_BEARD = { full: 'Beard', goatee: 'Beard', stubble: 'Beard', moustache: '+b_tache', rugged: '+b_rugged', wizard: '+b_wizard' };
// looks the character can't show, or that now share a piece with another name (hidden from the pickers; see heroRefund)
const HERO_GONE = ['h_mullet', 'h_frosted', 'h_spacebuns', 'h_pigtails', 'f_focus', 'f_grin', 'f_fierce',
  'h_slick', 'h_hero', 'h_curly', 'h_afro', 'h_cornrows', 'h_hightop', 'h_twists', 'h_locs', 'h_braids', 'h_bun',
  'x_cape', 'x_capeRoyal', 'x_capeVoid', // 2.146: capes are gone
  // 2.150: shop looks no free 3D pack has a model for (Eli picked "packs only, refund the rest")
  'hat_band', 'hat_cap', 'hat_beanie', 'hat_backcap', 'hat_phones', 'hat_bucket', 'hat_party', 'hat_viking', 'hat_halo', 'hat_horns', 'hat_snap', 'hat_durag',
  'hat_bandana', 'hat_beret', 'hat_flowers', 'hat_helmet', 'hat_goat', 'hat_tophat', 'hat_beta', 'hat_catears', 'hat_antlers', 'hat_ninja', 'hat_samurai', 'hat_astro', 'hat_jester',
  'eye_sport', 'eye_aviator', 'eye_paint', 'eye_goggles', 'eye_nerd', 'eye_star', 'eye_laser', 'eye_3d', 'eye_mono', 'eye_ski', 'eye_heart', 'eye_titan', 'eye_visor', 'eye_vr',
  'eye_patch', 'eye_cyber', 'eye_mask',
  'x_chain', 'x_wings', 'x_aura', 'x_ball', 'x_sparkle', 'x_belt', 'x_guitar', 'x_skate', 'x_jetpack', 'x_laptop', 'x_scarf', 'x_wingsLight', 'x_orbs', 'x_wingsDragon',
  'p_roo', 'p_koala', 'p_penguin', 'p_owl', 'p_unicorn', 'p_eagle', 'p_bunny', 'p_panda', 'p_lion', 'p_turtle', 'p_octo'];
const heroGone = id => HERO_GONE.includes(id);
// what you wear instead of a look that's gone (all free looks; the same piece where that one is free too)
const HERO_SWAP = { h_mullet: 'h_long', h_frosted: 'h_short', h_spacebuns: 'h_topknot', h_pigtails: 'h_topknot', f_focus: 'f_smile', f_grin: 'f_smile', f_fierce: 'f_smile',
  h_slick: 'h_short', h_hero: 'h_fringe', h_curly: 'h_fringe', h_afro: 'h_buzz', h_cornrows: 'h_buzz', h_hightop: 'h_buzz', h_twists: 'h_buzz', h_locs: 'h_straight', h_braids: 'h_straight', h_bun: 'h_topknot', x_cape: 'x_none', x_capeRoyal: 'x_none', x_capeVoid: 'x_none' };
// 2.84: once, give back what you paid for those looks and switch to the nearest free one
// 2.120: again for the styles retired when every style got its own piece (heroRefund 2)
// 2.146: again for the shop capes, now that characters have no capes (heroRefund 3)
// 2.150: again for the looks no 3D pack has a model for (heroRefund 4)
function heroRefund() {
  if (!D?.arena || (D.arena.heroRefund || 0) >= 4) return;
  D.arena.heroRefund = 4;
  const own = D.arena.owned || {}, back = { l: 0, e: 0 }, names = [];
  for (const id of HERO_GONE) {
    const c = cos(id); if (!c || !own[id]) continue;
    delete own[id];
    if (c.price) { back.l += c.price.l || 0; back.e += c.price.e || 0; names.push(c.name); }
  }
  const av = myAv(); let swapped = false;
  if (heroGone(av.hair) && !D.arena.look?.body) D.arena.look = { ...(D.arena.look || {}), body: heroBody({ ...myLook(), _hair: av.hair }) }; // keep the body the old style guessed
  for (const k of ['hair', 'face', 'hat', 'eyes', 'extra', 'pet']) if (heroGone(av[k])) { av[k] = HERO_SWAP[av[k]] || AV_DEFAULT[k]; swapped = true; }
  if (swapped) D.arena.av = av;
  if (back.l || back.e) { const s = cdState(); s.got = s.got || { l: 0, e: 0 }; s.got.l = (s.got.l || 0) + back.l; s.got.e = (s.got.e || 0) + back.e; }
  save();
  if (names.length) toast('💸 Looks refunded', `${names.length > 5 ? names.slice(0, 4).join(', ') + ` and ${names.length - 4} more` : names.join(', ')} ${names.length > 1 ? 'were' : 'was'} retired from the character, so you got back ${[back.l && LUMEN + ' ' + back.l, back.e && EMBER + ' ' + back.e].filter(Boolean).join(' and ')}.`);
}
// old animation names -> Universal Animation Library clips
const HERO_CLIP = {
  Idle: 'Idle_Loop', Unarmed_Idle: 'Idle_Loop', Walking_A: 'Walk_Loop', Walking_B: 'Walk_Loop', Walking_C: 'Walk_Formal_Loop', Walking_Backwards: 'Walk_Loop',
  Running_A: 'Jog_Fwd_Loop', Running_B: 'Sprint_Loop', Jump_Idle: 'Jump_Loop', Dodge_Forward: 'Roll',
  '1H_Melee_Attack_Slice_Diagonal': 'Sword_Regular_A', '1H_Melee_Attack_Slice_Horizontal': 'Sword_Regular_B', '1H_Melee_Attack_Chop': 'Sword_Regular_C',
  '1H_Melee_Attack_Stab': 'Melee_Hook', '2H_Melee_Attack_Chop': 'Sword_Attack', '2H_Melee_Attack_Slice': 'Sword_Attack', '2H_Melee_Idle': 'Sword_Idle',
  Block: 'Sword_Block', Blocking: 'Idle_Shield_Loop', Block_Hit: 'Idle_Shield_Break', Hit_A: 'Hit_Chest', Hit_B: 'Hit_Knockback', Death_A: 'Death01', Death_A_Pose: 'Death01',
  Cheer: 'Yes', PickUp: 'PickUp_Table', Use_Item: 'Consume', Spellcast_Shoot: 'Spell_Simple_Shoot', Spellcast_Raise: 'Spell_Simple_Enter', Throw: 'OverhandThrow',
  Sit_Floor_Idle: 'Sitting_Idle_Loop', Lie_Idle: 'Sitting_Idle_Loop',
};
// how the toon cosmetics sit on the new bones (tuned by eye in the You page and the fight)
// 2.116: where glasses and earrings sit on each body's face, in the toon head's units
const HERO_HEAD = { m: { eyY: -.03, glX: .135, glZ: -.075, glS: .78, earX: .3, earY: -.1, earZ: -.03 }, f: { eyY: -.012, glX: .13, glZ: -.075, glS: .74, earX: .29, earY: -.1, earZ: -.03 } };
const HERO_FIT = { headR: .115, headUp: .1, headFwd: .012, chest: .62, hand: .33, charm: [.55, 1.35, .1], weapon: .2 };
const HERO_TEXS = ['T_Superhero_Male', 'T_Superhero_Female', 'T_Regular_Male', 'T_Regular_Female', 'T_Peasant', 'T_Ranger', 'T_Hair_1', 'T_Hair_2', 'T_Eye_Brown'];
const HERO_SLOTS = [1, 2, 3, 5, 6]; // skin, kit, shoes, hair, eyes

// ---------- loading: the model, its textures and their recolour masks ----------
function heroImg(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
async function heroTexLoad(name) {
  const [img, msk] = await Promise.all([heroImg(`hero/q/${name}.jpg`), heroImg(`hero/q/${name}_m.png`)]);
  // the average brightness of each recolourable slot, so a tint keeps the painted shading around it
  const w = msk.width, h = msk.height, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(msk, 0, 0); const m = x.getImageData(0, 0, w, h).data;
  x.drawImage(img, 0, 0, w, h); const p = x.getImageData(0, 0, w, h).data;
  const sum = new Float32Array(8), n = new Float32Array(8), lin = v => Math.pow(v / 255, 2.2);
  for (let i = 0; i < w * h; i++) { const s = Math.round(m[i * 4] / 40); if (s > 0 && s < 8) { sum[s] += .2126 * lin(p[i * 4]) + .7152 * lin(p[i * 4 + 1]) + .0722 * lin(p[i * 4 + 2]); n[s]++; } }
  const ref = new Float32Array(8); for (let s = 0; s < 8; s++) ref[s] = n[s] ? sum[s] / n[s] : .3;
  const map = new THREE.Texture(img); map.flipY = false; map.encoding = THREE.sRGBEncoding; map.anisotropy = 4; map.needsUpdate = true;
  // 2.147: tidy the mask: a lone texel that none of its neighbours share (a stray speck of kit colour on a pauldron,
  // a pale hole in a collar) takes the slot most of its neighbours have
  const sl = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) sl[i] = Math.round(m[i * 4] / 40);
  for (let pass = 0; pass < 2; pass++) {
    const src = sl.slice();
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const i = yy * w + xx, me = src[i], cnt = new Uint8Array(8); let same = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = xx + dx, Y = yy + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const v = src[Y * w + X]; if (v === me) same++; if (v < 8) cnt[v]++; }
      if (same >= 2) continue;
      let best = me, bn = 0; for (let v = 0; v < 8; v++) if (cnt[v] > bn) { bn = cnt[v]; best = v; }
      if (bn >= 4) sl[i] = best;
    }
  }
  // and fill the holes: a small patch the mask left out (a dark crease painted on the shirt) that is surrounded by one
  // colour slot joins it, and a small fleck of kit colour on plain cloth goes
  const seen = new Uint8Array(w * h), q = new Int32Array(w * h);
  for (let i0 = 0; i0 < w * h; i0++) {
    if (seen[i0] || (sl[i0] !== 0 && sl[i0] !== 2)) continue;
    const me = sl[i0]; let qn = 0, qi = 0, edge = -1, mixed = false; q[qn++] = i0; seen[i0] = 1;
    while (qi < qn) {
      const i = q[qi++], xx = i % w, yy = (i / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = xx + dx, Y = yy + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) { mixed = true; continue; }
        const j = Y * w + X, v = sl[j];
        if (v === me) { if (!seen[j]) { seen[j] = 1; q[qn++] = j; } } else if (edge < 0) edge = v; else if (edge !== v) mixed = true;
      }
    }
    if (!mixed && edge >= 0 && qn <= (me === 0 ? 160 : 40) && (me === 0 || edge === 0)) for (let k = 0; k < qn; k++) sl[q[k]] = edge;
  }
  // and grow the kit colour over the rest of the same pale cloth it was painted on (the mask missed parts of shirts)
  if (name === 'T_Peasant' && n[2] > 50) { // only the Peasant shirt needs it; on the Ranger's darker cloth it would spill onto the leather
    const lum = i => .2126 * lin(p[i * 4]) + .7152 * lin(p[i * 4 + 1]) + .0722 * lin(p[i * 4 + 2]), lo = ref[2] * .55, hi = ref[2] * 1.6;
    for (let pass = 0; pass < 24; pass++) {
      const add = [];
      for (let i = 0; i < w * h; i++) {
        if (sl[i] !== 0) continue; const xx = i % w, yy = (i / w) | 0, L = lum(i); if (L < lo || L > hi) continue;
        if ((xx > 0 && sl[i - 1] === 2) || (xx < w - 1 && sl[i + 1] === 2) || (yy > 0 && sl[i - w] === 2) || (yy < h - 1 && sl[i + w] === 2)) add.push(i);
      }
      if (!add.length) break; for (const i of add) sl[i] = 2;
    }
  }
  const md = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { md[i * 4] = sl[i] * 40; md[i * 4 + 3] = 255; }
  const mask = new THREE.DataTexture(md, w, h, THREE.RGBAFormat); mask.flipY = false; mask.minFilter = mask.magFilter = THREE.NearestFilter; mask.generateMipmaps = false; mask.needsUpdate = true;
  HERO.tex[name] = { map, mask, ref, size: w };
}
function heroLoad() {
  if (HERO.gltf || HERO.fail) return Promise.resolve(HERO.gltf);
  if (HERO.loading) return HERO.loading;
  if (!window.THREE?.GLTFLoader) return Promise.resolve(null);
  const model = new Promise((ok, no) => new THREE.GLTFLoader().load('hero/qhero.glb', ok, undefined, no));
  // 2.120: the extra hair and beard pieces (hero/hair2.glb); the character still loads without them
  const hair2 = new Promise(ok => new THREE.GLTFLoader().load('hero/hair2.glb', ok, undefined, e => { console.warn('hair2', e); ok(null); }));
  // 2.150: the shop looks' real models (hero/items.glb); without them those looks just don't show
  const items = new Promise(ok => new THREE.GLTFLoader().load('hero/items.glb', ok, undefined, e => { console.warn('items', e); ok(null); }));
  HERO.loading = Promise.all([model, hair2, items, ...HERO_TEXS.map(heroTexLoad)]).then(([g, h2, it]) => {
    if (it) { HERO.items = {}; it.scene.updateMatrixWorld(true); it.scene.traverse(m => { if (m.isMesh) { const n = m.name.startsWith('I_') ? m : m.parent; HERO.items[n.name.slice(2)] = { geo: heroItemFloat(m), ...(n.userData || {}) }; } }); }
    if (h2) { HERO.hair2 = {}; h2.scene.traverse(m => { if (m.isMesh) { const k = (m.parent?.name?.startsWith('H_') ? m.parent.name : m.name).replace(/^H_/, '').replace(/_\d+$/, ''); (HERO.hair2[k] = HERO.hair2[k] || []).push(m); } }); }
    // play every clip in place: the hips may bob and lean but never wander off
    for (const a of g.animations) for (const t of a.tracks) if (/^pelvis\.position/.test(t.name)) { const v = t.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0 + (v[i] - x0) * .25; } }
    HERO.gltf = g; return g;
  }).catch(e => { console.error('hero', e); HERO.fail = true; return null; });
  return HERO.loading;
}
function heroReady() { if (!HERO.gltf) heroLoad(); return !!HERO.gltf; }
function heroOutfitOf(clsId) { return HERO_OUTFIT[clsId] || 'Rogue'; }
// which body: picked on the You page; before that, a guess from the look (it's one click to change)
function heroBody(L) { return L.body === 'f' || L.body === 'm' ? L.body : (L.lashes === 'lashes' || ['h_long', 'h_bob', 'h_pony', 'h_bun', 'h_pigtails', 'h_spacebuns', 'h_braids', 'h_wavy', 'h_straight', 'h_band', 'h_shoulder', 'h_hooded'].includes(L._hair) ? 'f' : 'm'); }

// ---------- materials: toon light, painted texture, your colours on the masked parts ----------
// 2.147: smoother characters. Each look sets the light ramp, the ink outline's thickness, an unbroken outline and smooth colour edges.
//   classic: 2.105's two hard bands of light; polished: three bands with soft edges; soft: one smooth fall of light
const HERO_LOOKS = {
  classic: { ramp: [[0, .49], [.5, 1]], soft: 0, outline: .011 },
  polished: { ramp: [[0, .5], [.47, .74], [.72, 1]], soft: .05, outline: .009, inkSmooth: true, smoothMask: true },
  soft: { ramp: null, soft: 0, outline: .0065, inkSmooth: true, smoothMask: true },
};
let HERO_LOOK = 'polished';
const heroLook = () => HERO_LOOKS[HERO_LOOK] || HERO_LOOKS.polished;
const HERO_GRADS = {};
function heroGrad() {
  if (HERO_GRADS[HERO_LOOK]) return HERO_GRADS[HERO_LOOK];
  const L = heroLook(), n = L.ramp && !L.soft ? 2 : 64, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n; let v;
    if (!L.ramp) v = .5 + .5 * Math.pow(Math.min(1, Math.max(0, (t - .18) / .62)), .8); // soft: a smooth fall from lit to shade
    else { v = L.ramp[0][1]; for (let k = 1; k < L.ramp.length; k++) { const [at, val] = L.ramp[k], prev = L.ramp[k - 1][1], e = L.soft ? Math.min(1, Math.max(0, (t - at + L.soft) / (2 * L.soft))) : t >= at ? 1 : 0; v = v + (val - prev) * e * e * (3 - 2 * e); } }
    const b = Math.round(v * 255); d.set([b, b, b, 255], i * 4);
  }
  const g = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat); g.minFilter = g.magFilter = n > 2 ? THREE.LinearFilter : THREE.NearestFilter; g.generateMipmaps = false; g.needsUpdate = true;
  return (HERO_GRADS[HERO_LOOK] = g);
}
// 2.147: the ink outline is pushed out along averaged normals, so it stays one unbroken line round hard corners
// (the outfit's own normals are split there, and the outline used to crack). Done once per source mesh.
const HERO_SMOOTH = new Map();
function heroSmoothGeo(g, deg) {
  const key = g.uuid + '|' + deg; let out = HERO_SMOOTH.get(key); if (out) return out;
  out = g.clone(); const P = out.attributes.position, N = out.attributes.normal; if (!N) { HERO_SMOOTH.set(key, out); return out; }
  const groups = new Map(), k = i => Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4);
  for (let i = 0; i < P.count; i++) { const kk = k(i); let a = groups.get(kk); if (!a) groups.set(kk, a = []); a.push(i); }
  const cos = deg >= 180 ? -2 : Math.cos(deg * Math.PI / 180), src = Float32Array.from(N.array), nv = new THREE.Vector3(), o = new THREE.Vector3();
  for (const a of groups.values()) {
    if (a.length < 2) continue;
    for (const i of a) {
      nv.set(0, 0, 0); const ix = i * 3;
      for (const j of a) { const jx = j * 3; o.set(src[jx], src[jx + 1], src[jx + 2]); if (o.x * src[ix] + o.y * src[ix + 1] + o.z * src[ix + 2] >= cos) nv.add(o); }
      if (nv.lengthSq() > 1e-8) { nv.normalize(); N.setXYZ(i, nv.x, nv.y, nv.z); }
    }
  }
  N.needsUpdate = true; HERO_SMOOTH.set(key, out); return out;
}
const heroInkGeo = g => heroSmoothGeo(g, 180);
// 2.147: the mask is read at the four texels around each pixel and the recoloured results are blended, so the
// edge between your kit colour and the rest of the outfit is a smooth line, not 256-texel steps
const HERO_FUNC = `
  vec3 qRecol(float sl, vec3 base) {
    vec3 tc = vec3(-1.); float rf = .3;
    if (sl > .5 && sl < 1.5) { tc = qSkin; rf = qRef1; }
    else if (sl > 1.5 && sl < 2.5 && qKitK > 0.) { tc = (qPat > .5 ? texture2D(qPatMap, qUv * 5.).rgb : qKit) * qKitD; rf = qRef2; }
    else if (sl > 2.5 && sl < 3.5) { tc = qShoe; rf = qRef3; }
    else if (sl > 4.5 && sl < 5.5) { tc = qHair; rf = qRef5; }
    else if (sl > 5.5 && sl < 6.5) { tc = qEye; rf = qRef6; }
    if (tc.r < 0.) return base;
    float l = dot(base, vec3(.2126, .7152, .0722)); vec3 g = vec3(dot(tc, vec3(.2126, .7152, .0722)));
    vec3 nc = mix(g, tc, .82) * mix(clamp(l / max(.02, rf), .45, 1.6), smoothstep(.25, .6, l / max(.02, rf)) * .35 + .8, .8) * .9;
    return sl > 1.5 && sl < 2.5 ? mix(base, nc, qKitK) : nc;
  }
  float qSlot(vec2 uv) { return floor(texture2D(qMask, uv).r * 255. / 40. + .5); }
`;
const HERO_FRAG = `
  { vec3 base = diffuseColor.rgb;
    if (qForce > .5) diffuseColor.rgb = qRecol(qForce, base);
    else if (qSmooth < .5) diffuseColor.rgb = qRecol(qSlot(qUv), base);
    else {
      vec2 st = qUv * qMaskN - .5, f = fract(st), b0 = (floor(st) + .5) / qMaskN, d = vec2(1. / qMaskN, 0.);
      float s00 = qSlot(b0), s10 = qSlot(b0 + d.xy), s01 = qSlot(b0 + d.yx), s11 = qSlot(b0 + d.xx);
      if (s00 == s10 && s00 == s01 && s00 == s11) diffuseColor.rgb = qRecol(s00, base);
      else diffuseColor.rgb = mix(mix(qRecol(s00, base), qRecol(s10, base), f.x), mix(qRecol(s01, base), qRecol(s11, base), f.x), f.y);
    } }`;
// 2.105: a soft warm light along your edges, so you stand out from the ground in any light
const HERO_RIM = '{ float rim = pow(1. - max(0., dot(normalize(vViewPosition), normal)), 3.); outgoingLight += vec3(1., .77, .54) * rim * .3; }\n';
function heroMatTex(name, K, force = 0, kitD = 1) {
  const T = HERO.tex[name]; if (!T) return new THREE.MeshToonMaterial({ color: '#b0a090', gradientMap: heroGrad() });
  const lin = c => c ? new THREE.Color(c).convertSRGBToLinear() : new THREE.Color(-1, -1, -1);
  const u = { qMask: { value: T.mask }, qForce: { value: force }, qSkin: { value: lin(K.skin) }, qKit: { value: lin(K.kit) }, qShoe: { value: lin(K.shoe) }, qHair: { value: lin(K.hair) }, qEye: { value: lin(K.eye) },
    qPat: { value: K.pat ? 1 : 0 }, qPatMap: { value: K.pat || T.mask }, qKitK: { value: K.kitK }, qKitD: { value: kitD }, qMaskN: { value: T.size || 256 }, qSmooth: { value: heroLook().smoothMask ? 1 : 0 } };
  for (const s of HERO_SLOTS) u['qRef' + s] = { value: T.ref[s] };
  const m = new THREE.MeshToonMaterial({ map: T.map, gradientMap: heroGrad() });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = 'uniform sampler2D qMask, qPatMap; uniform float qForce, qPat, qKitK, qKitD, ' + HERO_SLOTS.map(x => 'qRef' + x).join(', ') + '; uniform float qMaskN, qSmooth; uniform vec3 qSkin, qKit, qShoe, qHair, qEye;\n' + s.fragmentShader.replace('void main() {', '#define qUv vUv\n' + HERO_FUNC + 'void main() {').replace('#include <map_fragment>', '#include <map_fragment>\n' + HERO_FRAG).replace('#include <output_fragment>', HERO_RIM + '#include <output_fragment>');
  };
  m.customProgramCacheKey = () => 'qhero3' + (heroLook().smoothMask ? 's' : '');
  return m;
}

// 2.116: the painted face loses its detail on dark skin, so darker tones are lifted a little (they still read as the swatch)
function heroSkin(c) {
  const C = new THREE.Color(c), h = {}; C.getHSL(h);
  const d = Math.max(0, .5 - h.l);
  return '#' + C.setHSL(h.h, h.s, h.l + d * .3).getHexString();
}
// stubble: the beard piece pulled in to lie flat on the face, with no ink outline
const HERO_STUB = new Map();
function heroStubble(m) {
  let g = HERO_STUB.get(m.geometry);
  if (!g) {
    g = m.geometry.clone(); const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) - N.getX(i) * HERO_STYLE.stubble, P.getY(i) - N.getY(i) * HERO_STYLE.stubble, P.getZ(i) - N.getZ(i) * HERO_STYLE.stubble);
    HERO_STUB.set(m.geometry, g);
  }
  m.geometry = g; m.userData.ink = 1;
}
// ---------- 2.120: the extra hair pieces (Quaternius Ultimate Modular Men / Women, CC0) ----------
// hair2.glb keeps each piece in its source head's units (x by half-width, y by height above the head bone, z by
// half-depth around the head's middle); HERO_HEADBOX turns that into each body's head. pad lifts it off the scalp.
const HERO_HEADBOX = { m: { hx: .094, top: .212, z0: -.104, z1: .132 }, f: { hx: .089, top: .219, z0: -.101, z1: .123 }, pad: 1.04, lift: .008 };
const HERO_H2GEO = new Map();
function heroHair2Geo(src, body) {
  const key = src.geometry.uuid + body; let g = HERO_H2GEO.get(key);
  if (g) return g;
  const B = HERO_HEADBOX[body] || HERO_HEADBOX.m, zc = (B.z0 + B.z1) / 2, hz = (B.z1 - B.z0) / 2, k = HERO_HEADBOX.pad, yc = B.top * .55;
  g = src.geometry.clone(); const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * B.hx * k, yc + (P.getY(i) * B.top - yc) * k + HERO_HEADBOX.lift, zc + P.getZ(i) * hz * k);
  g.computeVertexNormals(); g.computeBoundingSphere();
  HERO_H2GEO.set(key, g); return g;
}
function heroHair2(key, body, K, skin) {
  const parts = HERO.hair2?.[key]; if (!parts) return null;
  const G = new THREE.Group(), mats = [], lowQ = typeof D === 'object' && D?.settings?.lowQuality;
  const hairC = new THREE.Color(K.hair), shaveC = new THREE.Color(av3mix(skin, K.hair, .7));
  for (const src of parts) {
    const geo = heroHair2Geo(src, body), shave = /shave/.test(src.material?.name || '');
    const m = new THREE.MeshToonMaterial({ color: shave ? shaveC : hairC.clone().multiplyScalar(.72), gradientMap: heroGrad() });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', HERO_RIM + '#include <output_fragment>'); };
    m.customProgramCacheKey = () => 'qhair2';
    const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.name = 'Hair2_' + key; G.add(mesh); mats.push(m);
    if (!lowQ) { const ink = new THREE.Mesh(geo, heroInkThin()); ink.name = 'Hair2Ink'; ink.userData.ink = 1; G.add(ink); }
  }
  G.userData.mats = mats; return G;
}
// ---------- 2.150: shop looks as real 3D models (made by tools/items: Quaternius and KayKit packs, CC0) ----------
// hats, extras and the Medal charm come from hero/items.glb, each one mesh coloured per vertex, placed as tools/items/fit.js
// baked it: head pieces in head-box units (like the hair pieces), hand pieces in the hand bone's own frame, the rest in the
// rig's axes at their bone. Pets are their own small animated files, hero/pets/<key>.glb, loaded when someone wears one.
const heroItem = id => (id && HERO.items?.[id]) || null;
// the packed meshes are quantized (small whole numbers plus a node scale): back to plain floats in the model's own units
function heroItemFloat(m) {
  const src = m.geometry, g = new THREE.BufferGeometry(), P = src.attributes.position, C = src.attributes.color, p = new Float32Array(P.count * 3), c = new Float32Array(P.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; if (C) { c[i * 3] = C.getX(i); c[i * 3 + 1] = C.getY(i); c[i * 3 + 2] = C.getZ(i); } }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(C ? c : c.fill(1), 3)); g.setIndex(src.index); return g;
}
const HERO_IGEO = new Map();
function heroItemGeo(it, body) {
  const key = it.geo.uuid + body; let g = HERO_IGEO.get(key); if (g) return g;
  g = it.geo.clone();
  if (it.head) { const B = HERO_HEADBOX[body] || HERO_HEADBOX.m, s = HERO_STYLE.bones.Head, zc = (B.z0 + B.z1) / 2, hz = (B.z1 - B.z0) / 2, P = g.attributes.position;
    for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * B.hx * s, P.getY(i) * B.top * s, (zc + P.getZ(i) * hz) * s); }
  g.computeVertexNormals(); g.computeBoundingSphere(); HERO_IGEO.set(key, g); return g;
}
function heroItemMesh(it, body) {
  const geo = heroItemGeo(it, body), lowQ = typeof D === 'object' && D?.settings?.lowQuality, G = new THREE.Group();
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: heroGrad() });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', HERO_RIM + '#include <output_fragment>'); };
  m.customProgramCacheKey = () => 'qitem';
  const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; G.add(mesh);
  if (!lowQ) { const ink = new THREE.Mesh(geo, heroInkThin()); ink.userData.ink = 1; G.add(ink); }
  G.userData.mats = [m]; return G;
}
// cosmetic pet -> [file, height, float above the ground] (heights in hero heights; 0 float walks on the ground)
const HERO_PETS = {
  p_dog: ['shiba', .35], p_cat: ['cat', .30], p_fox: ['fox', .35], p_frog: ['frog', .19], p_dragon: ['whelp', .30, .5], p_ghost: ['ghost', .30, .45],
  p_dino: ['trex', .41], p_robot: ['robot', .30, .4], p_husky: ['husky', .38], p_pug: ['pug', .27], p_wolf: ['wolf', .35], p_bee: ['bee', .20, .6],
  p_crab: ['crab', .18], p_clown: ['clown', .16, .6], p_puffer: ['puffer', .19, .6], p_slime: ['slime', .22], p_raptor: ['raptor', .41], p_bat: ['bat', .19, .65],
};
const HERO_PETG = {};
function heroPetLoad(key) {
  return HERO_PETG[key] || (HERO_PETG[key] = new Promise(ok => new THREE.GLTFLoader().load(`hero/pets/${key}.glb`, g => {
    // its posed height, measured once (skinned meshes: the bind box can be far off)
    g.scene.updateMatrixWorld(true); const bb = new THREE.Box3(), v = new THREE.Vector3();
    g.scene.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position; if (o.isSkinnedMesh) o.skeleton.update(); for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i); if (o.isSkinnedMesh) o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); bb.expandByPoint(v); } });
    g.box = bb; ok(g);
  }, undefined, e => { console.warn('pet', key, e); ok(null); })));
}
// the pet beside you: an empty spot until its file arrives
function heroPet(id, root, rig, headY, mats) {
  const P = HERO_PETS[id]; if (!P) return null;
  const [key, hk, fly = 0] = P, spot = new THREE.Group(), pet = { spot, mixer: null, fly: fly * headY, gone: false };
  spot.position.set(-.48 * headY, pet.fly, .22 * headY); spot.rotation.y = .35; root.add(spot);
  heroPetLoad(key).then(g => {
    if (!g || pet.gone) return;
    try {
    const c = THREE.SkeletonUtils.clone(g.scene), bb = g.box, sz = bb.getSize(new THREE.Vector3()), k = hk * headY / (sz.y || 1);
    const lowQ = typeof D === 'object' && D?.settings?.lowQuality;
    c.traverse(o => { if (!o.isMesh) return; const s = o.material; o.material = new THREE.MeshToonMaterial({ color: s.color, map: s.map || null, gradientMap: heroGrad(), vertexColors: !!s.vertexColors }); mats.push(o.material); o.castShadow = !lowQ; o.frustumCulled = false; });
    c.scale.setScalar(k); c.position.set(-(bb.min.x + bb.max.x) / 2 * k, -bb.min.y * k, -(bb.min.z + bb.max.z) / 2 * k); spot.add(c);
    pet.mixer = new THREE.AnimationMixer(c); const a = g.animations.find(x => x.name === 'idle') || g.animations[0]; if (a) pet.mixer.clipAction(a).play();
    } catch (e) { console.error('pet', key, e); }
  });
  return pet;
}
// put g on a bone, in the rig's own axes at the bone (the pieces were measured that way, in the rest pose)
function heroOnBone(rig, b, g) {
  if (!b) return;
  rig.updateMatrixWorld(true);
  const rel = new THREE.Matrix4().copy(rig.matrixWorld).invert().multiply(b.matrixWorld), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  rel.decompose(p, q, sc);
  g.quaternion.copy(q).invert(); g.scale.set(1 / sc.x, 1 / sc.y, 1 / sc.z); b.add(g);
}
// ---------- building one ----------
function heroMake(o = {}) {
  const G = HERO.gltf; if (!G) return null;
  const outfit = HERO_OUTFITS.includes(o.outfit) ? o.outfit : 'Rogue', spec = o.spec || avatarSpec(), K0 = av3colors(spec), L = K0.L;
  const body = heroBody({ ...L, _hair: spec.hair }), Gd = body === 'f' ? 'Female' : 'Male', kit = HERO_KIT[outfit];
  // gear: body-shaped pieces recolour the outfit (as before), the rest uses the toon builders
  const tintGear = { Hoodie: 'kit', Chestplate: 'kit', Robe: 'kit', Spikes: 'shoe', Boots: 'shoe', Slippers: 'shoe' }, skipGear = ['Track Pants', 'Greaves', 'Training Shorts', 'Gloves', 'Tape', 'Hoodie', 'Chestplate', 'Robe', 'Spikes', 'Boots', 'Slippers'];
  const gear = {}, tint = {};
  for (const [b, c] of Object.entries(o.gear || {})) { if (tintGear[b]) tint[tintGear[b]] = c; if (!skipGear.includes(b)) gear[b] = c; }
  const kitC = spec.kit && spec.kit !== 'kit_gear' ? K0.kit : tint.kit || (o.cls ? av3mix(K0.kit, o.cls, AV3_STYLE.tint) : K0.kit);
  const shoeOn = (spec.shoes && spec.shoes !== 'sh_white') || tint.shoe;
  const K = { kitK: (spec.kit && spec.kit !== 'kit_gear') || tint.kit ? 1 : o.cls ? .45 : 0, skin: heroSkin(K0.skin), kit: kitC, shoe: tint.shoe || K0.shoe, hair: K0.hair, eye: K0.eye, pat: K0.pattern ? av3pattern(K0.pattern, kitC) : null };
  const hood = spec.hat === 'hat_hood' && !Object.keys(gear).some(b => ['Study Cap', 'Helm', 'Headband'].includes(b));
  // 2.150: shop looks with a real model (a picked hat drops head gear, as in av3figure); helmets and hats that cover the head hide the hair
  const hatM = heroItem(spec.hat), extraM = heroItem(spec.extra), petM = HERO_PETS[spec.pet] ? spec.pet : '';
  const capped = hood || !!hatM?.noHair;
  let hairPiece = HERO_HAIR[spec.hair] === undefined ? 'SimpleParted' : HERO_HAIR[spec.hair];
  if (hairPiece?.[0] === '+' && !HERO.hair2?.[hairPiece.slice(1)]) hairPiece = 'SimpleParted'; // the extra pieces didn't load
  const hair2 = hairPiece?.[0] === '+' ? hairPiece.slice(1) : '';
  const hairName = hair2 ? '' : hairPiece === 'Buzzed' && body === 'f' ? 'BuzzedFemale' : hairPiece;
  const beardPiece = HERO_BEARD[L.beard] || '', beard2 = beardPiece[0] === '+' && HERO.hair2?.[beardPiece.slice(1)] ? beardPiece.slice(1) : '';
  const beard = beardPiece === 'Beard', stubble = L.beard === 'stubble'; // 2.116: either body; stubble is the beard piece, barely darker than your skin
  // the parts to show
  const want = new Set([`${body.toUpperCase()}_SuperHero_Male`, `${body.toUpperCase()}_Superhero_Female`, `${body.toUpperCase()}_Eyes`, `${body.toUpperCase()}_Eyebrows`]);
  const partName = (out, p) => { const b = `${Gd}_${out}_`; return { Feet: [b + 'Feet', b + 'Feet_Boots'], Pauldron: [b + 'Acc_Pauldron', b + 'Acc_Pauldrons'], Bracer: [b + 'Arms_Bracer'], Belt_1: [b + 'Body_Belt_1'], Belt_2: [b + 'Body_Belt_2'], Hood: [b + 'Head_Hood'] }[p] || [b + p]; };
  for (const p of kit.parts) partName(kit.o, p).forEach(n => want.add(n));
  for (const m of kit.more || []) { const [out, p] = m.split('_'), rest = m.slice(out.length + 1); partName(out, rest).forEach(n => want.add(n)); }
  if (hood) partName('Ranger', 'Hood').forEach(n => want.add(n));
  if (hairName && !capped) want.add('Hair_' + hairName);
  if (beard) want.add('Hair_Beard');

  const root = new THREE.Group(), rig = THREE.SkeletonUtils.clone(G.scene);
  const drop = [], mats = [];
  rig.traverse(m => {
    if (m.name.startsWith('W_')) { drop.push(m); return; }
    if (!m.isMesh) return;
    const nm = m.name.replace(/_\d+$/, ''), top = m.parent?.isMesh || m.parent?.name?.startsWith?.('W_') ? null : nm;
    const own = m.isSkinnedMesh ? (m.parent && !m.parent.isBone && m.parent.name && want.has(m.parent.name)) || want.has(nm) : false;
    if (!own) { drop.push(m); return; }
    const tex = m.material?.name || '', force = /_Feet/.test(m.name) || /_Feet/.test(m.parent?.name || '') ? (shoeOn ? 3 : 0) : 0;
    const isBeard = /^Hair_Beard/.test(m.name) || /^Hair_Beard/.test(m.parent?.name || '');
    if (stubble && isBeard) heroStubble(m);
    m.material = heroMatTex(tex, stubble && isBeard ? { ...K, hair: av3mix(K0.skin, K.hair, .55) } : K, force, /_Legs/.test(m.name) || /_Legs/.test(m.parent?.name || '') ? .55 : 1); mats.push(m.material);
    m.castShadow = true; m.frustumCulled = false; void top;
  });
  drop.forEach(m => m.parent?.remove(m));
  root.add(rig);
  const bone = n => rig.getObjectByName(n);
  rig.updateMatrixWorld(true);
  // 2.120: the extra hair and beard pieces sit on the head bone (they move with it like the skinned ones)
  for (const k of [!capped && hair2, beard2]) if (k) { const g = heroHair2(k, body, K, K0.skin); if (g) { heroOnBone(rig, bone('Head'), g); mats.push(...g.userData.mats); } }

  // weapons: copies of the loose prop meshes, in your hands
  const weapons = {};
  const prop = (name, bn, side) => {
    const src = G.scene.getObjectByName('W_' + name), b = bone(bn); if (!src || !b) return;
    const w = src.clone(true); w.position.set(0, 0, 0); w.rotation.set(0, 0, 0); w.scale.setScalar(1);
    w.traverse(x => { if (x.isMesh) { x.castShadow = true; x.material = x.material.clone(); if (x.geometry.attributes.color) x.material.vertexColors = true; if (!x.geometry.attributes.color) x.material = new THREE.MeshToonMaterial({ color: x.material.color, gradientMap: heroGrad() }); mats.push(x.material); } });
    const fit = HERO_WEAPON[name] || HERO_WEAPON.Dagger, px = new THREE.Group(); px.add(w);
    w.scale.setScalar(fit.s); w.position.set(...fit.p); w.rotation.set(...fit.r);
    if (side === 'l') { px.scale.x = -1; }
    b.add(px); weapons[side] = px;
  };
  if (o.props) { if (kit.r) prop(kit.r, 'hand_r', 'r'); if (kit.l) prop(kit.l, 'hand_l', 'l'); }

  // the toon cosmetics: headwear, eyewear, extras, charm and pet, without a toon head or body
  const skip = { hat: !!hatM || heroGone(spec.hat), eyes: heroGone(spec.eyes), extra: !!extraM || heroGone(spec.extra), pet: !!petM || heroGone(spec.pet) };
  const fig = av3figure({ ...spec, skip, extra: /^x_cape/.test(spec.extra || '') ? 'x_none' : spec.extra, force: '', bare: true, hat: hood ? 'hat_none' : spec.hat, hairPiece: !!hairName || !!hair2 || beard || !!beard2, heroHead: HERO_HEAD[body] }, gear, o.cls || ''), P = fig.userData.P;
  for (const m of P.base) m.parent?.remove(m);
  fig.scale.set(1, 1, 1); fig.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(rig.matrixWorld).invert(), wp = n => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(rootInv, bone(n).matrixWorld));
  const attach = (g, bn, pos, sc) => {
    const b = bone(bn); if (!g || !b) return;
    const px = new THREE.Object3D(), want = new THREE.Matrix4().compose(pos, new THREE.Quaternion(), new THREE.Vector3(sc, sc, sc));
    const bw = new THREE.Matrix4().multiplyMatrices(rootInv, b.matrixWorld);
    px.applyMatrix4(bw.invert().multiply(want)); b.add(px);
    g.parent?.remove(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); px.add(g);
  };
  const F = HERO_FIT, hs = F.headR / AV3_STYLE.headR, head = wp('Head');
  attach(P.head, 'Head', head.clone().add(new THREE.Vector3(0, F.headUp, F.headFwd)), hs);
  const ch = wp('spine_03'); attach(P.chest, 'spine_03', new THREE.Vector3(0, ch.y - AV3_STYLE.torsoH * F.chest * .78, 0), F.chest);
  P.hands.forEach((H, i) => attach(H, i ? 'hand_l' : 'hand_r', wp(i ? 'hand_l' : 'hand_r'), F.hand));
  P.feet.forEach(f => f.parent?.remove(f)); P.legs.forEach(l => l.parent?.remove(l)); P.arms.forEach(a => a.parent?.remove(a));
  fig.scale.setScalar(F.chest * 1.15); root.add(fig);
  P.charm.position.set(...F.charm.map(v => v / (F.chest * 1.15)));
  if (P.pet) P.pet.position.multiplyScalar(1);
  root.scale.set(K0.build, K0.tall, K0.build).multiplyScalar((o.scale || 1) * HERO_SCALE);
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  // 2.105: the Sun Knight look. A slightly bigger head and hands, an ink outline, and (for players) a tabard (2.146: no more cape)
  for (const [b, k] of Object.entries(HERO_STYLE.bones)) bone(b)?.scale.setScalar(k);
  // 2.150: the real hat and extra (still in the rest pose, as they were fitted), and the pet beside you
  root.updateMatrixWorld(true);
  for (const it of [hatM, extraM]) {
    const b = it && bone(it.bone); if (!b) continue;
    const g = heroItemMesh(it, body); mats.push(...g.userData.mats);
    if (it.local) b.add(g); else heroOnBone(rig, b, g);
  }
  const headY = new THREE.Vector3().setFromMatrixPosition(bone('Head').matrixWorld).applyMatrix4(new THREE.Matrix4().copy(root.matrixWorld).invert()).y;
  const pet = petM ? heroPet(petM, root, rig, headY, mats) : null;
  const lowQ = typeof D === 'object' && D?.settings?.lowQuality;
  const outline = lowQ ? null : heroOutline(rig);
  const knight = o.knight === false ? null : heroKnight(root, rig, bone, { kit: K.kit, house: o.house !== undefined ? o.house : (typeof hsState === 'function' && D ? hsState().id : ''),
    tier: o.tier !== undefined ? o.tier : o.house === undefined && typeof knTier === 'function' ? knTier() : 0 }); // 2.112: your own knight's tabard grows with your level

  // animations
  const mixer = new THREE.AnimationMixer(rig), acts = {};
  const clip = n => G.animations.find(a => a.name === (HERO_CLIP[n] || n)) || G.animations.find(a => a.name === n);
  const H = { root, rig, fig, P, mixer, outfit, body, cur: '', act: null, bone, weapons, mats,
    play(name, { fade = .24, loop = true, speed = 1, restart = false, from = 0 } = {}) {
      const c = clip(name); if (!c) return null;
      let a = acts[c.name]; if (!a) a = acts[c.name] = mixer.clipAction(c);
      a.timeScale = speed;
      if (name === H.cur && !restart) return a;
      if (H.cur === 'loco') { // 2.103: leaving the blended walk/jog/sprint: fade every part of it out together
        for (const b of H.lc.acts) if (b !== a) b.fadeOut(fade);
        a.reset(); a.timeScale = speed; a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop; a.weight = 1; if (from) a.time = from * c.duration;
        a.fadeIn(fade); a.play(); H.cur = name; H.act = a; return a;
      }
      a.reset(); a.timeScale = speed; a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop; a.enabled = true; a.setEffectiveWeight(1); if (from) a.time = from * c.duration;
      if (H.act && H.act !== a) a.crossFadeFrom(H.act, fade, false); a.play();
      H.cur = name; H.act = a; return a;
    },
    // 2.103: moving on foot. Idle, walk, jog and sprint all play at once, blended by your speed, with
    // their steps kept in time, so speeding up and slowing down never pops from one clip to the next.
    // refs: the speeds the walk, jog and sprint clips look right at. H.cur is 'loco' while it runs.
    loco(sp, { refs = [1.5, 2.7, 4.3], idle = 'Idle', fade = .28 } = {}) {
      const L = H.lc || (H.lc = { ph: 0, acts: [] });
      L.sp = sp; L.refs = refs;
      const want = [idle, 'Walking_A', 'Running_A', 'Running_B'].map(n => { const c = clip(n); return acts[c.name] || (acts[c.name] = mixer.clipAction(c)); });
      if (H.cur === 'loco' && L.acts[0] === want[0]) return;
      if (H.cur === 'loco') { L.acts[0].fadeOut(fade); L.acts[0] = want[0]; want[0].reset(); want[0].weight = 1; want[0].fadeIn(fade); want[0].play(); return; } // a new idle (the fight's guard stance)
      const prev = H.act;
      L.acts = want; L.w = 0; L.fade = Math.max(.01, fade);
      want.forEach((a, i) => { if (a === prev) return; a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.weight = 0; a.timeScale = i ? 0 : 1; a.play(); });
      if (prev && !want.includes(prev)) prev.fadeOut(fade); else if (prev) { prev.stopFading(); prev.setLoop(THREE.LoopRepeat, Infinity); prev.timeScale = want.indexOf(prev) ? 0 : 1; L.w = 1; }
      H.cur = 'loco'; H.locoStep(0);
    },
    locoStep(dt) {
      const L = H.lc, [r1, r2, r3] = L.refs, sp = L.sp, A = L.acts;
      L.w = Math.min(1, L.w + dt / L.fade);
      // weights: idle until a slow walk, then walk, jog and sprint each strongest at its own speed
      const k = [.15, r1 * .75, r2, r3], w = [0, 0, 0, 0];
      if (sp <= k[0]) w[0] = 1; else if (sp >= k[3]) w[3] = 1;
      else for (let i = 0; i < 3; i++) if (sp <= k[i + 1]) { const t = (sp - k[i]) / (k[i + 1] - k[i]), s = t * t * (3 - 2 * t); w[i] = 1 - s; w[i + 1] = s; break; }
      // one step cycle shared by the moving clips: each clip's own pace at this speed, mixed by weight
      let f = 0, fw = 0;
      for (let i = 1; i < 4; i++) if (w[i] > 0) { const d = A[i].getClip().duration; f += w[i] * Math.max(.65, sp / L.refs[i - 1]) / d; fw += w[i]; }
      if (fw) L.ph = (L.ph + dt * f / fw) % 1;
      // the same clip can be idle and a step clip at once only if a caller passes a moving clip as idle; let the idle win
      for (let i = 1; i < 4; i++) if (A[i] !== A[0]) A[i].time = L.ph * A[i].getClip().duration;
      let best = 0; for (let i = 0; i < 4; i++) { if (A[i] === A[0] && i) continue; A[i].enabled = true; A[i].weight = w[i] * L.w; if (w[i] > w[best]) best = i; }
      H.act = A[best]; L.main = ['Idle', 'Walking_A', 'Running_A', 'Running_B'][best];
    },
    speed(s) { if (H.act) H.act.timeScale = s; },
    phase() { const a = H.act; return a ? (a.time / a.getClip().duration) % 1 : 0; },
    done() { const a = H.act; return !a || (a.loop === THREE.LoopOnce && a.time >= a.getClip().duration - .02); },
    // where a weapon tip is in the world (for swing trails); null with no weapon
    tip(side = 'r', out = new THREE.Vector3()) { const w = weapons[side]; if (!w) return null; const f = HERO_WEAPON[kit[side]] || HERO_WEAPON.Dagger; return out.set(...f.tip).applyMatrix4(w.matrixWorld); },
    update(dt, t = performance.now() / 1000) {
      if (H.cur === 'loco') H.locoStep(dt);
      mixer.update(dt);
      if (P.charm) { P.charm.position.y = F.charm[1] / (F.chest * 1.15) + Math.sin(t * 1.6) * .06; P.charm.rotation.y = t; }
      if (P.pet) P.pet.position.y = .28 + Math.abs(Math.sin(t * 3)) * .1;
      if (pet) { pet.mixer?.update(dt); if (pet.fly) pet.spot.position.y = pet.fly + Math.sin(t * 2.2) * pet.fly * .12; }
      if (knight) knight.sway(dt, t);
    },
    dispose() { if (pet) pet.gone = true; root.parent?.remove(root); mixer.stopAllAction(); mats.forEach(m => m.dispose()); if (K.pat) K.pat.dispose(); knight?.dispose(); outline?.dispose(); },
  };
  H.knight = knight; H.outline = outline;
  H.play(HERO_CLIP[o.idle] || o.idle || 'Idle_Loop');
  return H;
}

// ---------- 2.105: the Sun Knight look (Eli picked it from three directions) ----------
const HERO_STYLE = { bones: { Head: 1.15, hand_l: 1.12, hand_r: 1.12 }, outline: .011, stubble: .04, ink: '#1a1426' };
// an ink outline: a slightly fattened copy of each body part, drawn inside out in dark ink, on the same bones
let HERO_INK = null;
function heroInk() {
  if (!HERO_INK) {
    HERO_INK = new THREE.MeshBasicMaterial({ color: HERO_STYLE.ink, side: THREE.BackSide });
    HERO_INK.userData.w = { value: heroLook().outline };
    HERO_INK.onBeforeCompile = s => { s.uniforms.qInkW = HERO_INK.userData.w; s.vertexShader = 'uniform float qInkW;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * qInkW;'); };
    HERO_INK.customProgramCacheKey = () => 'qink3';
  }
  return HERO_INK;
}
// a thinner ink for the extra hair pieces: their strands are thin open sheets, so the full outline swamps them
let HERO_INK2 = null;
function heroInkThin() {
  if (!HERO_INK2) {
    HERO_INK2 = new THREE.MeshBasicMaterial({ color: HERO_STYLE.ink, side: THREE.BackSide });
    HERO_INK2.userData.w = { value: heroLook().outline * .45 };
    HERO_INK2.onBeforeCompile = s => { s.uniforms.qInkW = HERO_INK2.userData.w; s.vertexShader = 'uniform float qInkW;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * qInkW;'); };
    HERO_INK2.customProgramCacheKey = () => 'qink4';
  }
  return HERO_INK2;
}
function heroOutline(rig) {
  heroInk(); HERO_INK.userData.w.value = heroLook().outline; if (HERO_INK2) HERO_INK2.userData.w.value = heroLook().outline * .45;
  const list = []; rig.traverse(m => { if (m.isSkinnedMesh && !m.userData.ink) list.push(m); });
  const made = [];
  for (const m of list) {
    const o = new THREE.SkinnedMesh(heroLook().inkSmooth ? heroInkGeo(m.geometry) : m.geometry, HERO_INK); o.userData.ink = 1; o.bind(m.skeleton, m.bindMatrix);
    o.frustumCulled = false; o.castShadow = false; o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale);
    m.parent.add(o); made.push(o);
  }
  return { list: made, dispose() { made.forEach(o => o.parent?.remove(o)); } };
}
// the house shield (in the house's colour, with its animal) or, with no house, the Solis sun; drawn once per look
const HERO_CREST = {};
function heroCrestTex(kind, col, emoji, tier = 0) {
  const key = kind + col + (emoji || '') + (tier ? '|' + tier : ''); if (HERO_CREST[key]) return HERO_CREST[key];
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  const sun = (cx, cy, r) => { // the Solis sun: a warm and a cool half, a white core and gold rays
    x.save(); x.translate(cx, cy);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.strokeStyle = '#f1cf7a'; x.lineWidth = r * .1; x.lineCap = 'round'; x.beginPath(); x.moveTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2); x.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5); x.stroke(); }
    x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.clip(); x.fillStyle = '#ff9a4d'; x.fillRect(-r, -r, 2 * r, 2 * r);
    x.fillStyle = '#9fe3ff'; x.beginPath(); x.moveTo(-r * .3, -r); x.lineTo(r, -r); x.lineTo(r, r); x.lineTo(r * .6, r); x.closePath(); x.fill();
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(0, 0, r * .32, 0, Math.PI * 2); x.fill(); x.restore();
  };
  const shield = (cx, cy, w, h) => { x.beginPath(); x.moveTo(cx - w / 2, cy - h / 2); x.lineTo(cx + w / 2, cy - h / 2); x.lineTo(cx + w / 2, cy); x.quadraticCurveTo(cx + w / 2, cy + h * .35, cx, cy + h / 2); x.quadraticCurveTo(cx - w / 2, cy + h * .35, cx - w / 2, cy); x.closePath(); };
  { // the tabard: the house's colour with its animal on a shield, or the kit colour with the sun
    x.fillStyle = col; x.fillRect(0, 0, 256, 512);
    x.fillStyle = '#e8c27a'; x.fillRect(0, 0, 14, 512); x.fillRect(242, 0, 14, 512); x.fillRect(0, 470, 256, 14);
    // 2.112, on the tabard since 2.146: grander every 10 levels (knight.js knTier): trim, double trim, gilded crest, stars, a shining crest
    if (tier >= 1) { x.fillStyle = '#e8c27a'; x.fillRect(0, 0, 26, 512); x.fillRect(230, 0, 26, 512); x.fillRect(0, 458, 256, 26); }
    if (tier >= 2) { x.fillStyle = '#fff1c4'; x.fillRect(32, 0, 5, 452); x.fillRect(219, 0, 5, 452); x.fillRect(32, 448, 192, 5); }
    if (tier >= 5) { const gl = x.createRadialGradient(128, 165, 30, 128, 165, 140); gl.addColorStop(0, 'rgba(255,240,170,.95)'); gl.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = gl; x.fillRect(0, 20, 256, 300); }
    if (tier >= 4) { x.fillStyle = '#fff1c4'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [sx, sy] of [[70, 340], [186, 340], [128, 385], [96, 420], [160, 420]]) x.fillText('✦', sx, sy); }
    if (tier >= 3) { x.strokeStyle = '#e8c27a'; x.lineWidth = 9; x.beginPath(); x.arc(128, 165, 112, 0, Math.PI * 2); x.stroke(); x.strokeStyle = '#fff1c4'; x.lineWidth = 3; x.beginPath(); x.arc(128, 165, 122, 0, Math.PI * 2); x.stroke(); }
    if (emoji) { shield(128, 170, 200, 230); x.fillStyle = '#f6f1e4'; x.fill(); x.lineWidth = 10; x.strokeStyle = '#e8c27a'; x.stroke(); x.font = '128px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 128, 158); }
    else sun(128, 160, 50);
  }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  return (HERO_CREST[key] = t);
}
// the tabard (hangs from your belt, in your house's colour; its trim grows with your level). 2.146: the cape is gone (Eli didn't like it)
function heroKnight(root, rig, bone, { kit = '#3b5bdb', house = '', tier = 0 } = {}) {
  const hs = house && typeof hsHouse === 'function' ? hsHouse(house) : null;
  root.updateMatrixWorld(true);
  const rq = new THREE.Quaternion(), rs = new THREE.Vector3(), rp = new THREE.Vector3(); root.matrixWorld.decompose(rp, rq, rs);
  // a holder on a bone, placed in the character's own upright frame at an offset from that bone
  const pin = (bn, off) => {
    const b = bone(bn), h = new THREE.Object3D(); if (!b) return null; b.add(h); h.matrixAutoUpdate = false;
    const bp = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld), want = new THREE.Matrix4().compose(bp.add(new THREE.Vector3(...off).multiply(rs).applyQuaternion(rq)), rq, rs);
    h.matrix.copy(new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(want)); return h;
  };
  const made = [], mats = [];
  const mat = map => { const m = new THREE.MeshToonMaterial({ map, gradientMap: heroGrad(), side: THREE.DoubleSide }); mats.push(m); return m; };
  const kitHex = '#' + new THREE.Color(kit).getHexString();
  { // the tabard
    const g = new THREE.PlaneGeometry(.26, .5, 4, 8); g.translate(0, -.22, 0); const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const xx = pos.getX(i), yy = pos.getY(i); pos.setZ(i, (1 - Math.pow(xx / .13, 2)) * .03 + Math.max(0, -yy) * .1); if (yy < -.44) pos.setY(i, yy - (1 - Math.abs(xx) / .13) * .05); }
    g.computeVertexNormals();
    const holder = pin('pelvis', [0, .12, .125]);
    if (holder) { const m = new THREE.Mesh(g, mat(heroCrestTex('tabard', hs ? hs.col : kitHex, hs ? hs.e : '', tier))); m.castShadow = true; holder.add(m); made.push(holder); }
  }
  return {
    house: hs?.id || '',
    sway() {},
    dispose() { made.forEach(h => h.parent?.remove(h)); mats.forEach(m => m.dispose()); },
  };
}
// the pack is in metres (about 1.8 tall); the game was tuned for the old 2.3-unit hero
const HERO_SCALE = 1.25;
// weapon fits in the hand: scale, position, rotation (radians), and the tip for trails
const HERO_WEAPON = {
  Sword: { s: .62, p: [0, .1, .03], r: [-1.57, 0, 0], tip: [0, .9, 0] },
  Axe: { s: .2, p: [0, .1, .03], r: [-1.57, 0, 0], tip: [0, 3.4, 0] },
  Dagger: { s: .16, p: [0, .1, .03], r: [-1.57, 0, 0], tip: [0, 2, 0] },
  Shield_Heater: { s: .18, p: [0, .1, .03], r: [1.57, 1.57, 0], tip: [0, 1.2, 0] },
  Staff: { s: .7, p: [0, .1, .03], r: [-1.57, 0, 0], tip: [0, 1.4, 0] },
  Book: { s: .42, p: [0, .1, .03], r: [-1.57, 0, 0], tip: [0, .2, 0] },
};

// ---------- villagers: the same pack, a random look each ----------
const HERO_VIL_HAIR = ['h_short', 'h_long', 'h_side', 'h_buzz', 'h_bun', 'h_crop', 'h_bob', 'h_bald'];
function heroVillager(r, o = {}) {
  const pick = a => a[Math.floor(r() * a.length)];
  const spec = { hair: pick(HERO_VIL_HAIR), hat: pick(['hat_none', 'hat_none', 'hat_none', 'hat_none', 'hat_hood']), kitC: pick(['#3b5bdb', '#c92a2a', '#2b8a3e', '#e67700', '#862e9c', '#0b7285', '#5c940d', '#a61e4d', '#868e96']), shoes: 'sh_white',
    look: { ...LOOK_DEFAULT, body: r() < .5 ? 'f' : 'm', skinC: pick(['#f6d7b8', '#f1c9a5', '#e8b48a', '#d9a066', '#a86b3c', '#6b4226']), hairC: pick(['#1f1a17', '#3b2416', '#5c3a21', '#a0703f', '#c8a060', '#b5541c', '#9aa0a6']),
      beard: r() < .25 ? 'full' : 'none', build: pick(['slim', 'regular', 'regular', 'broad']) } };
  return heroMake({ spec, gear: {}, outfit: pick(['Barbarian', 'Mage', 'Rogue', 'Barbarian']), cls: '', idle: 'Idle', knight: false, ...o }); // villagers: no cape or tabard
}
