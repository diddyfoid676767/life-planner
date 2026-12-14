#!/usr/bin/env node
/* 2.150: writes web/hero/items.glb from fit.js's baked items (items.json): one mesh per look, named I_<id>, with its
   colours per vertex (one material for all of them, so each look is one draw), and where it goes in the node's extras
   ({ bone, head, local, noHair }). Sources and fits: items.js; licences: web/hero/LICENSE.txt.
   Usage (npm i @gltf-transform/core@3.10.1 @gltf-transform/functions@3.10.1): node tools/items/pack.mjs items.json web/hero/items.glb */
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, dedup } from '@gltf-transform/functions';
import fs from 'node:fs';
const [inp, out] = process.argv.slice(2);
const items = JSON.parse(fs.readFileSync(inp, 'utf8'));
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('items'), mat = doc.createMaterial('item');
for (const it of items) {
  const n = it.pos.length / 3, big = n > 65535;
  const pos = doc.createAccessor().setType('VEC3').setArray(new Float32Array(it.pos)).setBuffer(buf);
  const col = doc.createAccessor().setType('VEC3').setArray(new Float32Array(it.col)).setBuffer(buf);
  const idx = doc.createAccessor().setType('SCALAR').setArray(big ? new Uint32Array(it.idx) : new Uint16Array(it.idx)).setBuffer(buf);
  const mesh = doc.createMesh('I_' + it.id).addPrimitive(doc.createPrimitive().setAttribute('POSITION', pos).setAttribute('COLOR_0', col).setIndices(idx).setMaterial(mat));
  scene.addChild(doc.createNode('I_' + it.id).setMesh(mesh).setExtras({ bone: it.bone, head: it.head, local: it.local, noHair: it.noHair }));
  console.log(it.id, n, 'verts', it.idx.length / 3, 'tris');
}
await doc.transform(dedup(), quantize({ quantizeColor: 8 })); // no weld: the split vertices keep the low-poly facets
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await io.write(out, doc);
console.log(out, (fs.statSync(out).size / 1024).toFixed(1), 'KB');
