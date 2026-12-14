#!/usr/bin/env node
/* 2.150: packs each 3D pet into its own small file, web/hero/pets/<key>.glb, loaded only when someone wears that pet.
   Sources (all CC0 1.0, credited in web/hero/LICENSE.txt):
   - Quaternius models on Poly Pizza (poly.pizza/u/Quaternius, each page marked Public Domain / CC0), from the CC0 copies in
     the npm package @netforge/asset-library-files 0.2.0 (library/lowpoly/*.glb; its manifest records each model's page).
   - Quaternius Animated Cute Fish Pack (quaternius.com/packs/cutefish.html, CC0), from public/glb/cute_fish_pack in
     github.com/trebeljahr/quaternius-showcase (its LICENSES.md lists the pack as CC0-1.0).
   Each file keeps two clips, renamed "idle" and "move", textures go to 256 px, meshes are quantized.
   Usage (npm i @gltf-transform/core@3.10.1 @gltf-transform/functions@3.10.1 @gltf-transform/extensions@3.10.1 sharp@0.33 meshoptimizer@0.22):
   node tools/items/pets-pack.mjs <dir with the source GLBs> web/hero/pets */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, resample, dedup, quantize, dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';

const [src, out] = process.argv.slice(2);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
// key: [source file, idle clip, move clip]
export const PETS = {
  shiba: ['shiba.glb', 'Idle', 'Walk'], cat: ['cat.glb', 'Idle', 'Walk'], fox: ['fox.glb', 'Idle', 'Walk'],
  frog: ['frog.glb', 'Frog_Idle', 'Frog_Jump'], whelp: ['dragon_whelp.glb', 'Flying_Idle', 'Fast_Flying'], ghost: ['ghost.glb', 'Flying_Idle', 'Fast_Flying'],
  trex: ['trex.glb', 'TRex_Idle', 'TRex_Walk'], robot: ['robot_flyer.glb', 'Idle', 'Walk'], husky: ['husky.glb', 'Idle', 'Walk'],
  pug: ['pug.glb', 'Idle', 'Jump'], wolf: ['wolf_cartoon.glb', 'Idle', 'Walk'], bee: ['bee.glb', 'Flying', 'Flying'],
  crab: ['crab.glb', 'Idle', 'Walk'], clown: ['Clownfish.glb', 'Swimming_Normal', 'Swimming_Fast'], puffer: ['Puffer.glb', 'Swimming_Normal', 'Swimming_Fast'],
  slime: ['slime_pink.glb', 'Idle', 'Walk'], raptor: ['raptor.glb', 'Velociraptor_Idle', 'Velociraptor_Walk'], bat: ['bat.glb', 'Bat_Flying', 'Bat_Flying'],
};
fs.mkdirSync(out, { recursive: true });
let total = 0;
for (const [key, [file, idle, move]] of Object.entries(PETS)) {
  const d = await io.read(`${src}/${file}`), R = d.getRoot();
  for (const e of R.listExtensionsUsed()) if (/meshopt/.test(e.extensionName)) e.dispose();
  await d.transform(dequantize());
  // the clip whose name ends with the wanted one (the shortest such name: some files list a clip twice)
  const pick = n => R.listAnimations().filter(a => a.getName() === n || a.getName().endsWith('|' + n)).sort((a, b) => a.getName().length - b.getName().length)[0];
  const ai = pick(idle), am = move === idle ? null : pick(move);
  if (!ai) throw new Error(`${key}: no clip ${idle} in ${R.listAnimations().map(a => a.getName())}`);
  for (const a of R.listAnimations()) if (a !== ai && a !== am) a.dispose();
  ai.setName('idle'); if (am) am.setName('move');
  for (const t of R.listTextures()) {
    const img = t.getImage(); if (!img) continue;
    const png = t.getMimeType() === 'image/png', s = sharp(Buffer.from(img)).resize(256, 256, { fit: 'inside', withoutEnlargement: true });
    t.setImage(new Uint8Array(await (png ? s.png({ palette: true }) : s.jpeg({ quality: 85 })).toBuffer()));
  }
  await d.transform(resample(), dedup(), prune(), quantize());
  const o = `${out}/${key}.glb`; await io.write(o, d); const n = fs.statSync(o).size; total += n;
  console.log(key, (n / 1024).toFixed(1) + ' KB');
}
console.log('total', (total / 1024).toFixed(1) + ' KB');
