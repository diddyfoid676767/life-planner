// 2.150: places each shop model from items.js on the real character and bakes it for web/hero/items.glb.
// Runs inside the app page with pvlib.js loaded (it needs heroMake and PV.hero); run.js serves the source models at /pv/<file>.
// ITEMFIT.place(H, it) puts one on a hero; ITEMFIT.bake(it) returns { id, bone, head, pos, col, idx } in the bone's frame:
// rig axes and units for body items; head items in head-box units (x by half-width, y by height above the head bone,
// z around the head's middle, like the hair pieces), so hero.js can fit them to either body.
window.ITEMFIT = (() => {
  const load = u => new Promise((ok, no) => new THREE.GLTFLoader().load(u, ok, undefined, no));
  const cache = {};
  const get = f => cache[f] || (cache[f] = load('pv/' + f));
  const SRC = { men: { hx: .107, top: .238, z0: -.105, z1: .132 }, women: { hx: .11, top: .231, z0: -.105, z1: .134 } };
  const HS = () => HERO_STYLE.bones.Head; // the head bone's own scale (1.15)
  // material colour (or the texture under each vertex) per vertex
  function colours(mesh, cols) {
    const g = mesh.geometry, n = g.attributes.position.count, out = new Float32Array(n * 3), m = mesh.material;
    const base = new THREE.Color(cols?.[m.name] || m.color || '#ffffff');
    let px = null, tw = 0, th = 0;
    if (m.map && m.map.image && g.attributes.uv) { const im = m.map.image, c = document.createElement('canvas'); c.width = tw = im.width; c.height = th = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); px = x.getImageData(0, 0, tw, th).data; }
    const vc = g.attributes.color;
    for (let i = 0; i < n; i++) {
      let r = base.r, gg = base.g, b = base.b;
      if (px) { const u = g.attributes.uv.getX(i), v = g.attributes.uv.getY(i); const X = Math.min(tw - 1, Math.max(0, Math.floor((u - Math.floor(u)) * tw))), Y = Math.min(th - 1, Math.max(0, Math.floor((v - Math.floor(v)) * th))); const k = (Y * tw + X) * 4; const lin = c => Math.pow(c / 255, 2.2); r *= lin(px[k]); gg *= lin(px[k + 1]); b *= lin(px[k + 2]); }
      if (vc) { r *= vc.getX(i); gg *= vc.getY(i); b *= vc.getZ(i); }
      out[i * 3] = r; out[i * 3 + 1] = gg; out[i * 3 + 2] = b;
    }
    return out;
  }
  // a part cut from a Modular Men/Women head: geometry in head-box units
  async function cutGeo(it) {
    const g = await get(it.src), sc = THREE.SkeletonUtils.clone(g.scene); sc.updateMatrixWorld(true);
    const hb = sc.getObjectByName('Head'), hp = new THREE.Vector3().setFromMatrixPosition(hb.matrixWorld);
    const S = SRC[it.src.split('_')[0]], szc = (S.z0 + S.z1) / 2, shz = (S.z1 - S.z0) / 2, pad = it.pad || 1.06, lift = it.lift || 0;
    const parts = [];
    sc.traverse(o => {
      if (!o.isSkinnedMesh || !/Head/.test(o.parent.name + o.name) || !it.cut.includes(o.material.name)) return;
      o.skeleton.update(); const P = o.geometry.attributes.position, v = new THREE.Vector3(), arr = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld).sub(hp);
        const ny = v.y / S.top; arr[i * 3] = v.x / S.hx * pad; arr[i * 3 + 1] = .55 + (ny - .55) * pad + lift; arr[i * 3 + 2] = (v.z - szc) / shz * pad;
      }
      parts.push({ pos: arr, col: colours(o, it.col), idx: Array.from(o.geometry.index.array) });
    });
    return parts;
  }
  // a rigid model fitted on a bone: geometry in the rig's axes at the bone (rig units)
  async function rigidGeo(it, H) {
    let obj;
    if (it.stack) { obj = new THREE.Group(); let y = 0; for (const [i, f] of it.stack.entries()) { const s0 = (await get(f)).scene.clone(true), s = new THREE.Group(); s0.rotation.set(...(it.each || [0, 0, 0])); s.add(s0); s.rotation.y = (i - 1) * .25; s.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(s); s.position.y = y - bb.min.y; y += bb.max.y - bb.min.y; obj.add(s); } }
    else if (it.node) { const g = await get(it.src), n = g.scene.getObjectByName(it.node); if (!n) throw new Error('no ' + it.node + ' in ' + it.src); obj = n.clone(true); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1); }
    else obj = (await get(it.src)).scene.clone(true);
    const inner = new THREE.Group(); inner.rotation.set(...(it.rot || [0, 0, 0])); inner.add(obj); inner.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(inner), size = bb.getSize(new THREE.Vector3()), by = it.by || 'x';
    const k = it.w / (size[by] || 1), c = bb.getCenter(new THREE.Vector3()), anchor = it.anchor || 'bottom';
    const y0 = anchor === 'bottom' ? bb.min.y : anchor === 'top' ? bb.max.y : c.y, at = it.at || [0, 0, 0];
    // inner -> fitted frame: scale k, then move the anchor to `at`
    const fit = new THREE.Matrix4().makeTranslation(at[0] - c.x * k, at[1] - y0 * k, at[2] - c.z * k).multiply(new THREE.Matrix4().makeScale(k, k, k));
    const parts = [], v = new THREE.Vector3();
    inner.traverse(o => {
      if (!o.isMesh) return;
      const M = fit.clone().multiply(o.matrixWorld), P = o.geometry.attributes.position, arr = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z; }
      const det = M.determinant() < 0, idx = o.geometry.index ? Array.from(o.geometry.index.array) : [...Array(P.count).keys()];
      if (det) for (let t = 0; t < idx.length; t += 3) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
      parts.push({ pos: arr, col: colours(o, it.col), idx });
    });
    return parts;
  }
  const head = it => !!it.cut || it.bone === 'Head';
  // head items: rig units at the head bone -> head-box units (the male head; hero.js scales back to either body)
  function toBox(parts) {
    const B = HERO_HEADBOX.m, s = HS(), zc = (B.z0 + B.z1) / 2, hz = (B.z1 - B.z0) / 2;
    for (const p of parts) for (let i = 0; i < p.pos.length; i += 3) { p.pos[i] = p.pos[i] / s / B.hx; p.pos[i + 1] = p.pos[i + 1] / s / B.top; p.pos[i + 2] = (p.pos[i + 2] / s - zc) / hz; }
    return parts;
  }
  // hand items: the fit is judged in the idle pose (the rest pose has the arms out), so they're stored in the hand bone's own
  // frame and hero.js hangs them straight on the bone
  function toHand(it, parts) {
    if (!/^hand/.test(it.bone)) return parts;
    const H = PV.hero({}, 'Rogue'), b = H.bone(it.bone); H.rig.updateMatrixWorld(true);
    const g = new THREE.Group(); heroOnBone(H.rig, b, g); g.updateMatrix(); const M = g.matrix, v = new THREE.Vector3();
    for (const p of parts) for (let i = 0; i < p.pos.length; i += 3) { v.set(p.pos[i], p.pos[i + 1], p.pos[i + 2]).applyMatrix4(M); p.pos[i] = v.x; p.pos[i + 1] = v.y; p.pos[i + 2] = v.z; }
    H.dispose?.(); return parts;
  }
  async function bake(it) {
    const parts = it.cut ? await cutGeo(it) : toHand(it, toBoxIf(it, await rigidGeo(it)));
    // join into one mesh
    let pos = [], col = [], idx = [];
    for (const p of parts) { const o = pos.length / 3; pos.push(...p.pos); col.push(...p.col); idx.push(...p.idx.map(i => i + o)); }
    return { id: it.id, bone: head(it) ? 'Head' : it.bone, head: head(it), local: /^hand/.test(it.bone || ''), pos, col, idx, noHair: !!it.noHair };
  }
  const toBoxIf = (it, parts) => head(it) ? toBox(parts) : parts;
  // build a baked item as hero.js will (the same maths), for checking
  function mesh(b, body = 'm') {
    const geo = new THREE.BufferGeometry(), P = new Float32Array(b.pos);
    if (b.head) { const B = HERO_HEADBOX[body], s = HS(), zc = (B.z0 + B.z1) / 2, hz = (B.z1 - B.z0) / 2; for (let i = 0; i < P.length; i += 3) { P[i] *= B.hx * s; P[i + 1] *= B.top * s; P[i + 2] = (zc + P[i + 2] * hz) * s; } }
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.col), 3)); geo.setIndex(b.idx); geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: heroGrad() }));
  }
  function place(H, b) { const m = mesh(b, H.body); const g = new THREE.Group(); g.add(m); if (b.local) H.bone(b.bone).add(g); else heroOnBone(H.rig, H.bone(b.bone), g); return g; }
  return { get, bake, mesh, place };
})();
