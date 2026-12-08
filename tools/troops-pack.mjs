#!/usr/bin/env node
/* Packs the siege troops' real models (2.136, troop stage T2) into one file the app loads: web/hero/troops.glb.

   Sources (all CC0 1.0, licences checked at download, credited in web/hero/LICENSE.txt):
   - KayKit Adventurers Character Pack 1.0 by Kay Lousberg (github.com/KayKit-Game-Assets/
     KayKit-Character-Pack-Adventures-1.0, LICENSE.txt: CC0): Knight (swordsman), Rogue_Hooded (archer),
     Barbarian (brute), Mage (healer), with their weapons, hats and capes, and the pack's animations.
   - Quaternius Ultimate Monsters (quaternius.com, CC0): Mushnub (the Scamp) and Green Spiky Blob (the Boomcap);
     2.137 (troop stage T3): Yeti (the Stoneback), Dino (the Charger) and the Wizard blob (the Lumen Mage);
     2.138 (troop stage T4, air): Armabee (the Armabee) and Dragon (the Ember Drake),
     2.139 (troop stage T5): Ghost (the Wisp, poly.pizza/m/Iip30bDHmu),
     taken from the CC0 copies in the npm package @netforge/asset-library-files 0.2.0 (its NOTICE and
     manifest list each model's Poly Pizza page by Quaternius as Public Domain, CC0).

   Layout:
   - "K": the KayKit rig. The four characters share it (same bones and bind pose), so each body is joined into one
     skinned mesh "body_<type>" on that one skeleton, and the props hang off its bones as "<type>__<prop>".
     Clips "K|<name>" (only the ones the sieges play).
   - "M_scamp", "M_boom", "M_stone", "M_charger", "M_lmage", "M_bee", "M_drake", "M_wisp": the monster rigs, bones prefixed so names never clash. Clips "<type>|<name>".
   Textures go to 256 px (KayKit's atlas is a gradient strip, so nothing is lost), meshes quantized.

   Usage (npm i @gltf-transform/core@3.10.1 @gltf-transform/functions@3.10.1 @gltf-transform/extensions@3.10.1 sharp@0.33 meshoptimizer@0.22):
   node tools/troops-pack.mjs <dir with Knight.glb Barbarian.glb Mage.glb Rogue_Hooded.glb mushroom_imp.glb slime_spiky.glb yeti.glb dino.glb blob_wizard.glb armored_bee.glb dragon.glb ghost.glb> web/hero */
import { NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, resample, dedup, quantize, joinPrimitives } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

const [src, out] = process.argv.slice(2);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

const KAY = { sword: 'Knight', archer: 'Rogue_Hooded', brute: 'Barbarian', healer: 'Mage' };
const MON = { scamp: ['mushroom_imp', 'mu_'], boom: ['slime_spiky', 'sp_'], stone: ['yeti', 'st_'], charger: ['dino', 'ch_'], lmage: ['blob_wizard', 'lm_'], bee: ['armored_bee', 'ab_'], drake: ['dragon', 'dr_'], wisp: ['ghost', 'gh_'] }; // 2.137: tier 2; 2.138: the flyers; 2.139: the Wisp
const CLIPS = ['Idle', 'Walking_A', 'Walking_C', 'Running_A', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Stab',
  '1H_Melee_Attack_Chop', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', '2H_Melee_Idle', '1H_Ranged_Shoot', '1H_Ranged_Aiming', '2H_Ranged_Shoot', '2H_Ranged_Aiming',
  'Spellcast_Raise', 'Spellcast_Shoot', 'Spellcasting', 'Hit_A', 'Death_A', 'Cheer'];
const MCLIPS = ['Idle', 'Walk', 'Bite_Front', 'Death', 'HitRecieve', 'Jump', 'Yes', 'Dance', 'Run', 'Punch', 'HitReact', 'Flying_Idle', 'Fast_Flying', 'Headbutt']; // Run, Punch, HitReact: the biped monsters (yeti, dino); 2.138: the flyers' clips

// ---------- the base: the Knight's file, its rig becomes "K" ----------
const base = await io.read(`${src}/Knight.glb`), R = base.getRoot(), scene = R.listScenes()[0];
const rig = scene.listChildren().find(n => n.getName() === 'Rig'); rig.setName('K');
const skin = R.listSkins()[0], bones = {}; skin.listJoints().forEach(j => { bones[j.getName()] = j; });
const allBones = {}; const walk = (n, f) => { f(n); n.listChildren().forEach(c => walk(c, f)); }; walk(rig, n => { if (!n.getMesh()) allBones[n.getName()] = n; });
for (const a of R.listAnimations()) { if (CLIPS.includes(a.getName())) a.setName('K|' + a.getName()); else a.dispose(); }

// each character: its skinned parts joined into one mesh on the shared skin, its props onto the shared bones
async function addKay(type, file) {
  let parts, props;
  if (file === 'Knight') {
    parts = R.listNodes().filter(n => n.getSkin()); props = R.listNodes().filter(n => n.getMesh() && !n.getSkin());
  } else {
    const d = await io.read(`${src}/${file}.glb`);
    for (const a of d.getRoot().listAnimations()) a.dispose();
    base.merge(d);
    const sc2 = R.listScenes()[R.listScenes().length - 1], rig2 = sc2.listChildren().find(n => n.getName() === 'Rig');
    parts = []; props = []; const par = new Map(); walk(rig2, n => { n.listChildren().forEach(c => par.set(c, n)); if (n.getMesh()) (n.getSkin() ? parts : props).push(n); });
    for (const p of props) { const pb = par.get(p), b = allBones[pb.getName()]; if (!b) throw new Error('no bone ' + pb.getName()); pb.removeChild(p); b.addChild(p); }
    parts.forEach(p => { par.get(p).removeChild(p); rig.addChild(p); });
    walk(rig2, n => { if (!n.getMesh()) n.dispose(); }); rig2.dispose(); sc2.dispose();
    for (const s of R.listSkins()) if (s !== skin) s.dispose();
  }
  const prims = parts.map(p => p.getMesh().listPrimitives()[0]);
  const joined = joinPrimitives(prims), mesh = base.createMesh('body_' + type).addPrimitive(joined);
  const node = base.createNode('body_' + type).setMesh(mesh).setSkin(skin); rig.addChild(node);
  for (const p of parts) { p.getMesh().dispose(); p.dispose(); }
  for (const p of props) { p.setName(type + '__' + p.getName()); p.getMesh().setName(type + '__' + p.getMesh().getName()); } // three.js drops ':' from node names
  joined.getMaterial().setName('mat_' + type);
}
// the Knight's own parts first (before any other file adds nodes)
await addKay('sword', 'Knight');
for (const [t, f] of Object.entries(KAY)) if (t !== 'sword') await addKay(t, f);

// ---------- the monsters ----------
for (const [t, [file, pre]] of Object.entries(MON)) {
  const d = await io.read(`${src}/${file}.glb`);
  for (const a of d.getRoot().listAnimations()) { const n = a.getName().replace(/^.*\|/, ''); if (MCLIPS.includes(n)) a.setName(t + '|' + n); else a.dispose(); }
  for (const m of d.getRoot().listMaterials()) m.setName(t + ':' + m.getName());
  base.merge(d);
  const sc2 = R.listScenes()[R.listScenes().length - 1], top = sc2.listChildren()[0];
  top.setName('M_' + t);
  walk(top, n => { if (n !== top) n.setName(n.getMesh() ? t + '__' + n.getName() : pre + n.getName()); });
  sc2.removeChild(top); scene.addChild(top); sc2.dispose();
}

// ---------- textures: small PNGs ----------
for (const tex of R.listTextures()) {
  const png = await sharp(Buffer.from(tex.getImage())).resize(256, 256, { kernel: 'nearest' }).png({ palette: true, colours: 64 }).toBuffer();
  tex.setImage(new Uint8Array(png)).setMimeType('image/png');
}
for (const s of R.listScenes()) if (s !== scene) s.dispose();
await base.transform(resample({ tolerance: 1e-3 }), dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.TEXTURE] }), prune({ keepAttributes: true }), quantize({ quantizeNormal: 10, quantizePosition: 14, quantizeTexcoord: 12 }));
// the merged files' leftover buffers
const buf = R.listBuffers()[0]; for (const a of R.listAccessors()) a.setBuffer(buf); for (const b of R.listBuffers()) if (b !== buf) b.dispose();
for (const e of R.listExtensionsUsed()) if (e.extensionName === 'EXT_meshopt_compression') e.dispose(); // the app has no meshopt decoder
await io.write(`${out}/troops.glb`, base);
const fin = await io.read(`${out}/troops.glb`);
for (const a of fin.getRoot().listAccessors()) if (a.listParents().every(p => p === fin.getRoot())) a.dispose(); // left over from the merges
await io.write(`${out}/troops.glb`, fin);
console.log('troops.glb', (await import('node:fs')).statSync(`${out}/troops.glb`).size, 'bytes;', fin.getRoot().listAnimations().length, 'clips;',
  fin.getRoot().listNodes().filter(n => n.getMesh()).map(n => n.getName()).join(', '));
