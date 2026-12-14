// in-page preview helpers: put candidate models on the real hero and render a labelled grid
window.PV = (() => {
  const load = u => new Promise((ok, no) => new THREE.GLTFLoader().load(u, ok, undefined, no));
  const cache = {};
  const get = f => cache[f] || (cache[f] = load('pv/' + f));
  let R = null;
  const SZ = 300;
  function renderer() {
    if (R) return R;
    R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    R.setSize(SZ, SZ); R.setPixelRatio(1); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.NoToneMapping;
    return R;
  }
  function stage() {
    const S = new THREE.Scene(); S.background = new THREE.Color('#2a3050');
    S.add(new THREE.HemisphereLight(0xffffff, 0x445066, .9));
    const d = new THREE.DirectionalLight(0xffffff, 1.0); d.position.set(2, 4, 3); S.add(d);
    return S;
  }
  const toon = m => { const c = m.color ? m.color.clone() : new THREE.Color('#fff'); const t = new THREE.MeshToonMaterial({ color: c, map: m.map || null, gradientMap: heroGrad(), vertexColors: !!m.vertexColors, side: m.side }); return t; };
  function prep(obj) { obj.traverse(o => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(toon) : toon(o.material); o.castShadow = true; o.frustumCulled = false; } }); return obj; }
  function bboxOf(obj) { // skinned meshes measured in their posed shape
    obj.updateMatrixWorld(true); const bb = new THREE.Box3(), v = new THREE.Vector3();
    obj.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position; if (o.isSkinnedMesh) o.skeleton.update();
      for (let i = 0; i < P.count; i += 1) { v.fromBufferAttribute(P, i); if (o.isSkinnedMesh) o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); bb.expandByPoint(v); } });
    return bb;
  }
  function hero(spec = {}, outfit = 'Rogue', rest = false) {
    const base = { ...avatarSpec(), hat: 'hat_none', eyes: 'eye_none', extra: 'x_none', pet: 'p_none', ...spec };
    const H = heroMake({ spec: base, gear: {}, outfit, props: window.PROPS || false, scale: 1, knight: false });
    if (!rest) { H.play('Idle_Loop'); H.update(.4); } H.root.updateMatrixWorld(true);
    return H;
  }
  // a rigid model on a bone, scaled so its width is w (rig units), its bbox bottom-centre at `at` in the rig's axes at that bone
  function onBone(H, bn, obj, { w = .25, at = [0, 0, 0], rot = [0, 0, 0], by = 'x', anchor = 'bottom' } = {}) {
    const b = H.bone(bn); if (!b) throw new Error('no bone ' + bn);
    const inner = new THREE.Group(); inner.rotation.set(...rot); inner.add(obj); inner.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(inner), size = bb.getSize(new THREE.Vector3());
    const k = w / (size[by] || 1); inner.scale.setScalar(k);
    const c = bb.getCenter(new THREE.Vector3()).multiplyScalar(k), y0 = anchor === 'bottom' ? bb.min.y * k : anchor === 'top' ? bb.max.y * k : c.y;
    const g = new THREE.Group(); g.add(inner); inner.position.set(-c.x + at[0], -y0 + at[1], -c.z + at[2]);
    heroOnBone(H.rig, b, g); return g;
  }
  // a piece cut from a Quaternius Modular Men/Women head (by material), fitted to the hero's head like hair2
  const SRC = { men: { hx: .107, top: .238, z0: -.105, z1: .132 }, women: { hx: .11, top: .231, z0: -.105, z1: .134 } };
  async function headCut(H, file, matNames, { pad = 1.04, lift = .008, col } = {}) {
    const g = await get(file), sc = THREE.SkeletonUtils.clone(g.scene); sc.updateMatrixWorld(true);
    const hb = sc.getObjectByName('Head'), hp = new THREE.Vector3().setFromMatrixPosition(hb.matrixWorld);
    const S = SRC[file.split('_')[0]], B = HERO_HEADBOX.m, zc = (B.z0 + B.z1) / 2, hz = (B.z1 - B.z0) / 2, yc = B.top * .55, szc = (S.z0 + S.z1) / 2, shz = (S.z1 - S.z0) / 2;
    const out = new THREE.Group();
    sc.traverse(o => {
      if (!o.isSkinnedMesh || !/Head/.test(o.parent.name + o.name) || !matNames.includes(o.material.name)) return;
      o.skeleton.update(); const P = o.geometry.attributes.position, v = new THREE.Vector3(), arr = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld).sub(hp);
        const nx = v.x / S.hx, ny = v.y / S.top, nz = (v.z - szc) / shz;
        arr[i * 3] = nx * B.hx * pad; arr[i * 3 + 1] = yc + (ny * B.top - yc) * pad + lift; arr[i * 3 + 2] = zc + nz * hz * pad;
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3)); geo.setIndex(o.geometry.index); geo.computeVertexNormals();
      const m = new THREE.MeshToonMaterial({ color: col?.[o.material.name] || o.material.color, gradientMap: heroGrad() });
      out.add(new THREE.Mesh(geo, m));
    });
    out.scale.setScalar(1 / 1.15); // the head bone is already scaled up by the Sun Knight style
    heroOnBone(H.rig, H.bone('Head'), out);
    out.scale.multiplyScalar(1.15);
    return out;
  }
  async function propOf(file, name) { const g = await get(file); const n = g.scene.getObjectByName(name); if (!n) throw new Error('no ' + name + ' in ' + file); const c = n.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); return prep(c); }
  async function whole(file) { const g = await get(file); const c = THREE.SkeletonUtils.clone(g.scene); prep(c); c.userData.anims = g.animations; return c; }
  // a pet next to the hero, its height h, playing its idle
  async function pet(H, file, { h = .5, at = [-.55, 0, .25], clip = /idle/i, fly = 0 } = {}) {
    const c = await whole(file); const w = new THREE.Group(); w.add(c); H.root.updateMatrixWorld(true); const HY = H.root.worldToLocal(new THREE.Vector3().setFromMatrixPosition(H.bone('Head').matrixWorld)).y; h *= HY / 1.5; fly *= HY / 1.5; at = at.map(v => v * HY / 1.5);
    const an = c.userData.anims || []; const a = an.find(x => clip.test(x.name)) || an[0];
    if (a) { const mx = new THREE.AnimationMixer(c); mx.clipAction(a).play(); mx.update(.3); }
    const bb = bboxOf(c), sz = bb.getSize(new THREE.Vector3()); const k = h / sz.y; c.scale.setScalar(k);
    c.position.set(-(bb.min.x + bb.max.x) / 2 * k, -bb.min.y * k + fly, -(bb.min.z + bb.max.z) / 2 * k); c.rotation.y = .5;
    w.position.set(...at); H.root.add(w); return w;
  }
  function shoot(H, view = 'head') {
    const r = renderer(), S = stage(); S.add(H.root); H.root.updateMatrixWorld(true);
    const hb = new THREE.Vector3().setFromMatrixPosition(H.bone('Head').matrixWorld);
    const cam = new THREE.PerspectiveCamera(30, 1, .01, 50);
    const yaw = view === 'back' ? 2.6 : view === 'side' || view === 'hside' ? 1.45 : view === 'front' ? 0 : .45;
    const hy = hb.y, isHead = view === 'head' || view === 'hside' || view === 'front', tgt = isHead ? hb.clone().add(new THREE.Vector3(0, hy * .07, 0)) : view === 'pet' ? new THREE.Vector3(-hy * .2, hy * .5, 0) : new THREE.Vector3(0, hy * .6, 0);
    const dist = isHead ? hy * .75 : view === 'pet' ? hy * 2.9 : hy * 2.1;
    cam.position.set(tgt.x + Math.sin(yaw) * dist, tgt.y + hy * (isHead ? .07 : .2), tgt.z + Math.cos(yaw) * dist); cam.lookAt(tgt);
    r.render(S, cam); const url = r.domElement.toDataURL('image/png'); S.remove(H.root); return url;
  }
  async function grid(items, cols = 6, title = '') {
    const shots = [];
    for (const it of items) {
      try { const H = hero(it.spec, it.outfit, !!it.rest); await it.make(H); for (const v of (it.views || [it.view || 'head'])) shots.push([it.label + (it.views ? ' ' + v : ''), shoot(H, v)]); H.dispose?.(); }
      catch (e) { console.log('[pv] ' + it.label + ' FAIL ' + e.message); shots.push([it.label + ' (failed)', null]); }
    }
    const rows = Math.ceil(shots.length / cols), top = title ? 44 : 0, c = document.createElement('canvas'); c.width = cols * SZ; c.height = rows * (SZ + 30) + top;
    const x = c.getContext('2d'); x.fillStyle = '#141726'; x.fillRect(0, 0, c.width, c.height);
    if (title) { x.fillStyle = '#fff'; x.font = 'bold 26px Segoe UI, sans-serif'; x.fillText(title, 14, 31); }
    for (let i = 0; i < shots.length; i++) {
      const [lab, url] = shots[i], X = (i % cols) * SZ, Y = top + Math.floor(i / cols) * (SZ + 30);
      if (url) { const im = new Image(); im.src = url; await im.decode(); x.drawImage(im, X, Y); }
      x.fillStyle = '#e9ecef'; x.font = '17px Segoe UI, sans-serif'; x.fillText(lab, X + 8, Y + SZ + 21);
    }
    return c.toDataURL('image/png');
  }
  return { get, hero, onBone, headCut, propOf, whole, pet, shoot, grid, prep };
})();
