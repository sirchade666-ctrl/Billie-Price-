// Runs in the forge page: turns a sprite puppet into an animated GLB with the same poses as its sheet.
const CLIP = { // seconds per clip, and whether it loops; taken from how the game plays each sheet
  hero: { idle: [.8, 1], run: [.62, 1], jump: [.5, 0], dash: [.3, 0], atk1: [.36, 0], atk2: [.36, 0], atk3: [.45, 0], cast: [.5, 0], hurt: [.3, 0], die: [.6, 0] },
  npc: { idle: [1.333, 1] }, mon: { idle: [1, 1], walk: [1, 1], atk: [.95, 0], hurt: [.35, 0] },
  boss: { idle: [1, 1], walk: [.857, 1], atk: [1.1, 0], cast: [1, 0], hurt: [.5, 0] }
};
const fr = v => v - Math.floor(v), sm = v => v * v * (3 - 2 * v), mx = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function h3(x, y, z) { x = fr(x * .1031); y = fr(y * .1030); z = fr(z * .0973); const d = x * (y + 33.33) + y * (x + 33.33) + z * (z + 33.33); x += d; y += d; z += d; return fr((x + y) * z); }
function ns3(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = sm(x - i), b = sm(y - j), c = sm(z - k); const r = d => mx(mx(h3(i, j, k + d), h3(i + 1, j, k + d), a), mx(h3(i, j + 1, k + d), h3(i + 1, j + 1, k + d), a), b); return mx(r(0), r(1), c); }

async function exportModel(name, style) {
  await setStyle(style); piv.clear(); piv.rotation.set(0, 0, 0); partId = 1; small = 0;
  const S = SHEETS[name], M = S.make(), clips = CLIP[name.startsWith('hero') ? 'hero' : name.startsWith('npc') ? 'npc' : 'cast' in S.anims ? 'boss' : 'mon'];
  const wrap = new THREE.Group(); wrap.add(M.r); const all = []; wrap.traverse(o => all.push(o)); const ver = all.map(o => o.geometry ? o.geometry.attributes.position.version : 0);
  const rec = {}, rest = {}; // sample every clip
  for (const a in S.anims) {
    const [dur, loop] = clips[a], still = S.anims[a] === 1, n = still ? 2 : Math.max(8, Math.round(dur * 24)) + 1, T = []; rec[a] = { dur, n, T };
    for (let i = 0; i < n; i++) { M.p(a, still ? .5 : i / (n - 1)); T.push(all.map(o => [o.position.toArray(), o.quaternion.toArray(), o.scale.toArray()])); }
  }
  const bent = all.some((o, i) => o.geometry && o.geometry.attributes.position.version !== ver[i]);
  const diff = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 1e-5), moves = all.map((o, i) => [0, 1, 2].map(k => Object.values(rec).some(r => r.T.some(f => diff(f[i][k], rec.idle.T[0][i][k])))));
  const keep = new Set(); all.forEach((o, i) => { if (moves[i].some(Boolean)) for (let q = o; q; q = q.parent) keep.add(q); });
  M.p('idle', 0); wrap.updateMatrixWorld(true);
  const G_ = new Glb(name), ids = new Map(), anim = []; let count = 0;
  const walk = async (o, parent) => { // a kept node, with every static mesh below it baked in
    const inv = o.matrixWorld.clone().invert(), groups = {};
    const gather = q => { if (q.isMesh) bake(q); q.children.forEach(c => keep.has(c) || gather(c)); };
    const bake = q => {
      const u = q.material.uniforms, met = u.met.value, emi = u.emi.value, face = u.hasFace.value, two = u.two.value, c = u.col.value, c2 = u.col2.value, pid = u.pid.value, kind = u.kind.value, R = inv.clone().multiply(q.matrixWorld), s = soup(q.geometry, R), sc = new THREE.Vector3().setFromMatrixScale(q.matrixWorld);
      const key = emi ? 'glow' + [c.x, c.y, c.z] : face ? 'face' : met ? 'metal' : kind === 5 ? 'crystal' : 'matte', col = new Float32Array(s.n * 3), P = s.g.attributes.position, N = s.g.attributes.normal, uv = face ? new Float32Array(s.n * 2) : null;
      for (let i = 0; i < s.n; i++) {
        const k = s.src[i], x = P.getX(k), y = P.getY(k), z = P.getZ(k);
        if (face) { const b = u.faceBox.value; let U = z > .02 ? x / b.x * .5 + .5 : 0, V = z > .02 ? (y - b.z) / b.y * .5 + .5 : 0; uv.set([Math.min(1, Math.max(0, U)), 1 - Math.min(1, Math.max(0, V))], i * 2); }
        let r = [c.x, c.y, c.z]; const qx = x * sc.x + pid * .37, qy = y * sc.y + pid * .37, qz = z * sc.z + pid * .37;
        if (two) { const t = ss(.1, -.75, N.getY(k)) * .75, w = ss(.62, .8, ns3(qx * 8 + 7, qy * 8 + 7, qz * 8 + 7)) * .42, g = .8 + .34 * ns3(qx * 20 + 3, qy * 20 + 3, qz * 20 + 3); r = r.map((v, e) => mx(mx(v, [c2.x, c2.y, c2.z][e], t), [c2.x, c2.y, c2.z][e], w) * g); }
        else if (!emi && !face) { const g = 1 + (ns3(qx * 5, qy * 5, qz * 5) - .5) * .22; r = r.map(v => v * g); }
        col.set(r.map(v => lin(Math.min(1, v))), i * 3);
      }
      const gr = groups[key] = groups[key] || { L: [], u, met, emi, face, kind }; gr.L.push({ pos: s.pos, nor: s.nor, col, uv });
    };
    gather(o); const prims = [];
    for (const k in groups) {
      const g = groups[k], c = g.u.col.value, lc = [lin(c.x), lin(c.y), lin(c.z)]; let d = { name: k.startsWith('glow') ? 'glow' : k, twoSided: true };
      if (g.emi) Object.assign(d, { color: [...lc, 1], emissive: lc, rough: 1 }); else if (g.face) { const f = g.u.face.value.image, cv = document.createElement('canvas'); cv.width = f.width; cv.height = f.height; const x = cv.getContext('2d'); x.fillStyle = `rgb(${[c.x, c.y, c.z].map(v => Math.round(v * 255))})`; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(f, 0, 0); d.tex = G_.image('face' + count, await canvasBytes(cv, 'image/png'), 'image/png', true); d.rough = .75; }
      else if (g.met) Object.assign(d, { metal: .65, rough: .38 }); else if (g.kind === 5) d.rough = .25; else d.rough = .85;
      prims.push(G_.prim({ pos: join(g.L, 'pos'), nor: join(g.L, 'nor'), uv: g.face ? join(g.L, 'uv') : null, col: g.emi || g.face ? null : join(g.L, 'col') }, G_.material(d)));
    }
    const nm = o === wrap ? name : 'part_' + count++, id = G_.node({ name: nm, mesh: G_.mesh(nm, prims), t: o.position.toArray(), r: o.quaternion.toArray(), s: o.scale.toArray() }, parent); ids.set(o, id);
    for (const c of all) if (keep.has(c) && c !== o) { let q = c.parent; while (q && !keep.has(q)) q = q.parent; if (q === o) { if (c.parent !== o) { /* bake static parents into an extra node */ const B = inv.clone().multiply(c.parent.matrixWorld), t = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(); B.decompose(t, r, s); await walk(c, G_.node({ name: 'mount_' + count, t: t.toArray(), r: r.toArray(), s: s.toArray() }, id)); } else await walk(c, id); } }
  };
  keep.add(wrap); await walk(wrap);
  for (const a in rec) {
    const r = rec[a], times = new Float32Array(r.n); for (let i = 0; i < r.n; i++) times[i] = i / (r.n - 1) * r.dur; const input = G_.acc(times, 'SCALAR', undefined, true), A = { name: a, channels: [], samplers: [] };
    all.forEach((o, i) => { if (!ids.has(o)) return; ['translation', 'rotation', 'scale'].forEach((path, k) => { if (!moves[i][k]) return; let prev = null; const out = []; for (const f of r.T) { let v = f[i][k]; if (k === 1) { if (prev && v[0] * prev[0] + v[1] * prev[1] + v[2] * prev[2] + v[3] * prev[3] < 0) v = v.map(q => -q); prev = v; } out.push(...v); } A.channels.push({ sampler: A.samplers.push({ input, interpolation: 'LINEAR', output: G_.acc(new Float32Array(out), k === 1 ? 'VEC4' : 'VEC3') }) - 1, target: { node: ids.get(o), path } }); }); });
    G_.j.animations.push(A);
  }
  G_.j.nodes[ids.get(wrap)].extras = { clips: Object.fromEntries(Object.entries(clips).map(([k, v]) => [k, { seconds: v[0], loop: !!v[1] }])), spriteSheet: name, style, front: '+Z' };
  return { b: b64(G_.finish()), info: { triangles: G_.tris, nodes: G_.j.nodes.length, clips: Object.keys(rec).length, bent } };
}
