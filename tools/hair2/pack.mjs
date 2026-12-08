// 2.119: writes web/hero/hair2.glb from build.py's pieces.json (npm i @gltf-transform/core@3.10.1)
import { Document, NodeIO } from '@gltf-transform/core';
import fs from 'node:fs';
const [inp, out] = process.argv.slice(2);
const P = JSON.parse(fs.readFileSync(inp, 'utf8'));
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('hair2');
const mats = [doc.createMaterial('hair'), doc.createMaterial('shave')];
for (const [key, groups] of Object.entries(P)) {
  const mesh = doc.createMesh('H_' + key);
  for (const [g, G] of Object.entries(groups)) {
    const pos = doc.createAccessor().setType('VEC3').setArray(new Float32Array(G.pos)).setBuffer(buf);
    const idx = doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(G.idx)).setBuffer(buf);
    mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION', pos).setIndices(idx).setMaterial(mats[+g]));
  }
  scene.addChild(doc.createNode('H_' + key).setMesh(mesh));
}
await new NodeIO().write(out, doc);
console.log(out, fs.statSync(out).size);
