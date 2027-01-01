// Small glTF 2.0 binary writer used inside the browser by tools/export/run.js.
// It needs only a global THREE for maths, and no exporter add-on.
const lin = v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);

class Glb {
  constructor(name) {
    this.j = {
      asset: { version: '2.0', generator: 'Tidebell export' }, scene: 0, scenes: [{ name, nodes: [] }], nodes: [], meshes: [], materials: [],
      accessors: [], bufferViews: [], buffers: [], textures: [], images: [], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }], animations: []
    };
    this.parts = []; this.size = 0; this.keys = {}; this.ext = new Set(); this.tris = 0;
  }

  view(data, target) {
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength), v = { buffer: 0, byteOffset: this.size, byteLength: bytes.length };
    if (target) v.target = target;
    this.parts.push(bytes); this.size += bytes.length;
    const pad = (4 - this.size % 4) % 4; if (pad) { this.parts.push(new Uint8Array(pad)); this.size += pad; }
    return this.j.bufferViews.push(v) - 1;
  }

  acc(data, type, target, bounds, normalized) {
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type], comp = data instanceof Uint32Array ? 5125 : data instanceof Uint16Array ? 5123 : data instanceof Uint8Array ? 5121 : 5126;
    const a = { bufferView: this.view(data, target), componentType: comp, count: data.length / n, type };
    if (normalized) a.normalized = true;
    if (bounds) {
      const lo = Array(n).fill(Infinity), hi = Array(n).fill(-Infinity);
      for (let i = 0; i < data.length; i++) { const k = i % n; if (data[i] < lo[k]) lo[k] = data[i]; if (data[i] > hi[k]) hi[k] = data[i]; }
      a.min = lo; a.max = hi;
    }
    return this.j.accessors.push(a) - 1;
  }

  image(key, bytes, mime, clamp) {
    if (this.keys['i' + key] !== undefined) return this.keys['i' + key];
    const s = this.j.images.push({ name: key, mimeType: mime, bufferView: this.view(bytes) }) - 1; let sampler = 0;
    if (clamp) { if (this.cs === undefined) this.cs = this.j.samplers.push({ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }) - 1; sampler = this.cs; }
    return this.keys['i' + key] = this.j.textures.push({ source: s, sampler }) - 1;
  }

  // d: { name, color:[r,g,b,a] linear, metal, rough, tex, emissive, emissiveTex, unlit, mask, blend, twoSided }
  material(d) {
    const key = 'm' + JSON.stringify(d); if (this.keys[key] !== undefined) return this.keys[key];
    const m = { name: d.name, pbrMetallicRoughness: { baseColorFactor: d.color || [1, 1, 1, 1], metallicFactor: d.metal || 0, roughnessFactor: d.rough === undefined ? 1 : d.rough } };
    if (d.tex !== undefined) m.pbrMetallicRoughness.baseColorTexture = { index: d.tex };
    if (d.emissive) m.emissiveFactor = d.emissive.map(v => Math.min(1, v));
    if (d.emissiveTex !== undefined) m.emissiveTexture = { index: d.emissiveTex };
    if (d.unlit) { m.extensions = { KHR_materials_unlit: {} }; this.ext.add('KHR_materials_unlit'); }
    if (d.mask) { m.alphaMode = 'MASK'; m.alphaCutoff = d.mask; } else if (d.blend) m.alphaMode = 'BLEND';
    if (d.twoSided) m.doubleSided = true;
    return this.keys[key] = this.j.materials.push(m) - 1;
  }

  // Welds identical vertices. a: { pos, nor, uv?, col?(linear rgb), splat? } as plain or typed arrays, non-indexed triangles.
  prim(a, material) {
    const n = a.pos.length / 3, map = new Map(), P = [], N = [], U = [], C = [], S = [], I = new Uint32Array(n); let c = 0;
    for (let i = 0; i < n; i++) {
      let nx = a.nor[i * 3], ny = a.nor[i * 3 + 1], nz = a.nor[i * 3 + 2]; const l = Math.hypot(nx, ny, nz);
      if (l > 1e-6) { nx /= l; ny /= l; nz /= l; } else { nx = 0; ny = 1; nz = 0; }
      const cr = a.col ? [0, 1, 2].map(k => Math.round(Math.min(1, Math.max(0, a.col[i * 3 + k])) * 65535)) : null;
      const k = [a.pos[i * 3], a.pos[i * 3 + 1], a.pos[i * 3 + 2]].map(v => Math.round(v * 1e5)).join() + ',' + [nx, ny, nz].map(v => Math.round(v * 400)).join() + (a.uv ? ',' + Math.round(a.uv[i * 2] * 1e4) + ',' + Math.round(a.uv[i * 2 + 1] * 1e4) : '') + (cr ? ',' + cr.map(v => v >> 6).join() : '');
      let q = map.get(k);
      if (q === undefined) {
        q = c++; map.set(k, q); P.push(a.pos[i * 3], a.pos[i * 3 + 1], a.pos[i * 3 + 2]); N.push(nx, ny, nz);
        if (a.uv) U.push(a.uv[i * 2], a.uv[i * 2 + 1]); if (cr) C.push(...cr, 65535); if (a.splat) S.push(a.splat[i * 4], a.splat[i * 4 + 1], a.splat[i * 4 + 2], a.splat[i * 4 + 3]);
      }
      I[i] = q;
    }
    const idx = []; for (let i = 0; i < n; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) idx.push(I[i], I[i + 1], I[i + 2]);
    if (!idx.length) return null; this.tris += idx.length / 3;
    const at = { POSITION: this.acc(new Float32Array(P), 'VEC3', 34962, true), NORMAL: this.acc(new Float32Array(N), 'VEC3', 34962) };
    if (a.uv) at.TEXCOORD_0 = this.acc(new Float32Array(U), 'VEC2', 34962);
    if (a.col) at.COLOR_0 = this.acc(new Uint16Array(C), 'VEC4', 34962, false, true);
    if (a.splat) at._SPLAT = this.acc(new Float32Array(S), 'VEC4', 34962);
    return { attributes: at, indices: this.acc(c > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 'SCALAR', 34963), material };
  }

  mesh(name, prims) { prims = prims.filter(Boolean); return prims.length ? this.j.meshes.push({ name, primitives: prims }) - 1 : undefined; }

  node(o, parent) {
    const n = { name: o.name };
    if (o.mesh !== undefined) n.mesh = o.mesh; if (o.extras) n.extras = o.extras;
    if (o.t && o.t.some(v => v)) n.translation = o.t; if (o.r && (o.r[0] || o.r[1] || o.r[2])) n.rotation = o.r; if (o.s && o.s.some(v => v !== 1)) n.scale = o.s;
    const i = this.j.nodes.push(n) - 1;
    if (parent === undefined) this.j.scenes[0].nodes.push(i); else (this.j.nodes[parent].children = this.j.nodes[parent].children || []).push(i);
    return i;
  }

  finish() {
    const j = this.j; j.buffers = [{ byteLength: this.size }];
    if (this.ext.size) j.extensionsUsed = [...this.ext];
    for (const k of ['meshes', 'materials', 'textures', 'images', 'animations', 'accessors', 'bufferViews']) if (!j[k].length) delete j[k];
    if (!j.textures) delete j.samplers;
    let t = new TextEncoder().encode(JSON.stringify(j)); const p = (4 - t.length % 4) % 4, T = new Uint8Array(t.length + p).fill(32); T.set(t);
    const out = new Uint8Array(12 + 8 + T.length + 8 + this.size), d = new DataView(out.buffer);
    d.setUint32(0, 0x46546c67, true); d.setUint32(4, 2, true); d.setUint32(8, out.length, true); d.setUint32(12, T.length, true); d.setUint32(16, 0x4e4f534a, true); out.set(T, 20);
    let o = 20 + T.length; d.setUint32(o, this.size, true); d.setUint32(o + 4, 0x004e4942, true); o += 8;
    for (const b of this.parts) { out.set(b, o); o += b.length; }
    return out;
  }
}

// Non-indexed world-space copy of a mesh's triangles, with winding fixed for mirrored transforms.
function soup(geo, M, flatShade) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, nm = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3(), flip = M.determinant() < 0;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), src = new Uint32Array(n), N = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const s = flip ? (i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i) : i; src[i] = s;
    v.fromBufferAttribute(p, s).applyMatrix4(M); pos.set([v.x, v.y, v.z], i * 3);
    if (N) { v.fromBufferAttribute(N, s).applyMatrix3(nm); nor.set([v.x, v.y, v.z], i * 3); }
  }
  if (flatShade || !N) for (let i = 0; i < n; i += 3) {
    const a = new THREE.Vector3(...pos.slice(i * 3, i * 3 + 3)), b = new THREE.Vector3(...pos.slice(i * 3 + 3, i * 3 + 6)).sub(a), c = new THREE.Vector3(...pos.slice(i * 3 + 6, i * 3 + 9)).sub(a), q = b.cross(c);
    for (let k = 0; k < 3; k++) nor.set([q.x, q.y, q.z], (i + k) * 3);
  }
  return { g, pos, nor, src, n };
}
const join = (L, k, T = Float32Array) => { const o = new T(L.reduce((s, a) => s + a[k].length, 0)); let i = 0; for (const a of L) { o.set(a[k], i); i += a[k].length; } return o; };
const canvasBytes = async (c, mime, q) => new Uint8Array(await (await new Promise(ok => c.toBlob(ok, mime, q))).arrayBuffer());
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
