const SS = 3, PITCH = .48;
const ren = new T.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: false }); ren.setClearColor(0, 0); ren.outputColorSpace = T.LinearSRGBColorSpace; T.ColorManagement && (T.ColorManagement.enabled = false);
const scene = new T.Scene(), piv = new T.Group(); scene.add(piv);
const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 40);
let rtA, buf1, buf2;
function shot(px, W, foot, look) {
  const N = px * SS; if (!rtA || rtA.width !== N) { rtA && rtA.dispose(); rtA = new T.WebGLRenderTarget(N, N, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); buf1 = new Uint8Array(N * N * 4); buf2 = new Uint8Array(N * N * 4); }
  const pit = look ? .06 : PITCH; cam.left = -W / 2; cam.right = W / 2; cam.top = W * foot; cam.bottom = -W * (1 - foot); if (look) { cam.top = look.y + W / 2; cam.bottom = look.y - W / 2; }
  cam.position.set(0, Math.sin(pit) * 11, Math.cos(pit) * 11); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  ren.setRenderTarget(rtA); uMode.value = 0; ren.clear(); ren.render(scene, cam); ren.readRenderTargetPixels(rtA, 0, 0, N, N, buf1);
  uMode.value = 1; ren.clear(); ren.render(scene, cam); ren.readRenderTargetPixels(rtA, 0, 0, N, N, buf2);
  const AO = new Float32Array(N * N).fill(1), ppu = N / W, dz = .0549; { const rs = [[1, 0], [.7, .7], [0, 1], [-.7, .7], [-1, 0], [-.7, -.7], [0, -1], [.7, -.7]], rr = [ppu * .035, ppu * .1]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; if (!buf1[i + 3]) continue; const d0 = buf2[i + 1] + buf2[i + 2] / 255; let oc = 0; for (let q = 0; q < 8; q++) { const R = rr[q >> 2], a = rs[q & 3], X = a[0] * R | 0, Y = a[1] * R | 0; let sm = 0, ok = 1; for (const g of [1, -1]) { const u = x + X * g, v = y + Y * g; if (u < 0 || v < 0 || u >= N || v >= N) { ok = 0; break; } const j = (v * N + u) * 4; if (!buf1[j + 3]) { ok = 0; break; } const dd = (d0 - buf2[j + 1] - buf2[j + 2] / 255) * dz; sm += dd > .45 ? .12 : Math.max(-.2, dd); } if (ok && sm > .018 && buf2[i] < 250) oc += Math.min(1, (sm - .018) * 9); } AO[y * N + x] = 1 - Math.min(.62, oc * .12) * STY.ao; } }
  if (STY.ao) { const B = new Float32Array(N * N); for (const [ax, ay] of [[1, 0], [0, 1]]) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x; if (!buf1[k * 4 + 3]) continue; let t = 0, w = 0; for (let q = -3; q <= 3; q++) { const X = x + ax * q, Y = y + ay * q; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const m = Y * N + X; if (buf1[m * 4 + 3] && Math.abs(buf2[m * 4 + 1] - buf2[k * 4 + 1]) < 2) { t += AO[m]; w++; } } B[k] = t / w; } AO.set(B); } }
  const LN = STY.line, lm = LN.mul, la = LN.add, lo = LN.a;
  // outlines at supersampled resolution, then box-filter down
  const acc = new Float32Array(px * px * 4), lw = LN.w, off = []; for (let y = -lw; y <= lw; y++) for (let x = -lw; x <= lw; x++) if ((x || y) && x * x + y * y <= lw * lw + 1) off.push([x, y]);
  const dep = i => (buf2[i + 1] + buf2[i + 2] / 255);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, in_ = buf1[i + 3] > 0; let r = 0, g = 0, b = 0, a = 0;
    if (in_) { const ao = AO[y * N + x]; r = buf1[i] * ao; g = buf1[i + 1] * (ao * .97 + .03); b = buf1[i + 2] * (ao * .88 + .12); a = 1; let e = 0; const id = buf2[i], d = dep(i);
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + ox * (look ? 2 : 1), Y = y + oy * (look ? 2 : 1); if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const j = (Y * N + X) * 4; if (!buf1[j + 3]) continue; const dd = dep(j) - d; if (buf2[j] !== id && dd > .35) e = Math.max(e, dd > 2.2 ? .72 : .5); else if (dd > 3.2) e = Math.max(e, .55); }
      e *= LN.inn; if (e) { r *= 1 - e; g *= 1 - e; b *= 1 - e * .88; } }
    else { for (const [ox, oy] of off) { const X = x + ox, Y = y + oy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const j = (Y * N + X) * 4; if (buf1[j + 3]) { r = buf1[j] * lm[0] + la[0]; g = buf1[j + 1] * lm[1] + la[1]; b = buf1[j + 2] * lm[2] + la[2]; a = lo; break; } } }
    if (a) { const k = (((N - 1 - y) / SS | 0) * px + (x / SS | 0)) * 4; acc[k] += r * a; acc[k + 1] += g * a; acc[k + 2] += b * a; acc[k + 3] += a; }
  }
  const im = new ImageData(px, px); for (let k = 0; k < acc.length; k += 4) { const a = acc[k + 3]; if (a) { im.data[k] = acc[k] / a; im.data[k + 1] = acc[k + 1] / a; im.data[k + 2] = acc[k + 2] / a; im.data[k + 3] = a / (SS * SS) * 255; } }
  return im;
}
const phase = (a, i, n) => a === 'idle' || a === 'walk' || a === 'run' ? i / n : n === 1 ? .5 : i / (n - 1);
function forge(name, dirs = 8, only) {
  const S = SHEETS[name]; piv.clear(); partId = 1; small = 1; const M = S.make(); piv.add(M.r); const list = [], anims = {}; for (const a in S.anims) { anims[a] = [list.length, S.anims[a]]; for (let i = 0; i < S.anims[a]; i++) list.push([a, phase(a, i, S.anims[a])]); }
  const L = only ? list.filter(only) : list, n = L.length, cols = only ? n : Math.min(Math.floor(4096 / S.px), Math.ceil(Math.sqrt(n * dirs))); const c = document.createElement('canvas'); c.width = cols * S.px; c.height = Math.ceil(n * dirs / cols) * S.px; const g = c.getContext('2d');
  for (let d = 0; d < dirs; d++) { piv.rotation.y = d * Math.PI / 4; L.forEach(([a, t], i) => { M.p(a, t); const k = d * n + i; g.putImageData(shot(S.px, S.w, S.foot), (k % cols) * S.px, (k / cols | 0) * S.px); }); }
  return { c, meta: { px: S.px, w: S.w, foot: S.foot, n, cols, rows: c.height / S.px, anims } };
}
function portrait(n) { piv.clear(); partId = 1; small = 0; const { R } = PORT[n](); piv.add(R.root); applyPose(R, npcPose('idle', .1), .1); piv.rotation.y = .42; const k = (NPCS[n] && NPCS[n].scale) || 1, V = R.look || { w: .9 * k, y: 1.47 * k }; const c = document.createElement('canvas'); c.width = c.height = 320; c.getContext('2d').putImageData(shot(320, V.w, .5, { y: V.y }), 0, 0); return c; }
