// Sprite forge: builds small 3D puppets from primitives, poses them, and renders
// cel-shaded, outlined 2D sprite sheets in eight directions.
const T = THREE;
const uMode = { value: 0 };
let partId = 1;
const VS = `varying vec3 vN; varying vec3 vO; varying float vD; varying float vY;
void main(){ vN=normalize(normalMatrix*normal); vO=position; vec4 w=modelMatrix*vec4(position,1.); vY=w.y; vec4 p=viewMatrix*w; vD=-p.z; gl_Position=projectionMatrix*p; }`;
const FS = `precision highp float; varying vec3 vN; varying vec3 vO; varying float vD; varying float vY;
uniform vec3 col; uniform float met,emi,pid,uMode,hasFace; uniform sampler2D face; uniform vec3 faceBox;
void main(){
  if(uMode>.5){ float d=clamp((vD-5.)/14.,0.,1.); float a=floor(d*255.); gl_FragColor=vec4(pid/255.,a/255.,fract(d*255.),1.); return; }
  vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; if(hasFace>.5) n=normalize(n+vec3(-.35,.55,.75));
  vec3 c=col;
  if(hasFace>.5 && vO.z>0.02){ vec2 uv=vec2(vO.x/faceBox.x*.5+.5,(vO.y-faceBox.z)/faceBox.y*.5+.5); if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ vec4 f=texture2D(face,uv); c=mix(c,f.rgb,f.a);} }
  vec3 L=normalize(vec3(-.45,.75,.55)); float d=dot(n,L);
  float lit=smoothstep(.02,.1,d), hi=smoothstep(.72,.8,d);
  vec3 sh=c*mix(vec3(.50,.43,.66),vec3(.34,.36,.55),met);
  vec3 deep=sh*vec3(.72,.68,.82);
  vec3 o=mix(mix(deep,sh,smoothstep(-.55,-.45,d)),c,lit);
  o=mix(o,min(c*1.16+.05,vec3(1.)),hi*(1.-met));
  if(met>.5){ vec3 r=reflect(-L,n); float s=smoothstep(.80,.86,r.z); o=mix(o,vec3(1.),s*.75); o=mix(o,c*1.25+.08,smoothstep(.45,.5,d)*(1.-s)*.6); }
  float rim=smoothstep(.62,.8,1.-abs(n.z))*smoothstep(.0,.5,n.x+.2*n.y); o+=rim*.16*vec3(.6,.8,1.)*(.4+c);
  o*=mix(.84,1.04,clamp(vY/1.5,0.,1.));
  o=mix(o,col,emi); if(emi>.5) o=mix(o,vec3(1.,1.,.92),smoothstep(.55,1.,n.z)*.55);
  gl_FragColor=vec4(pow(min(o,vec3(1.)),vec3(1.)),1.);
}`;
function mat(c, o = {}) {
  const k = new T.Color(c);
  const hex = k.getHex(T.SRGBColorSpace);
  return new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: T.DoubleSide, uniforms: {
    col: { value: new T.Vector3((hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255) },
    met: { value: o.met ? 1 : 0 }, emi: { value: o.emi ? 1 : 0 }, pid: { value: o.pid || (partId = partId % 250 + 1) },
    uMode, hasFace: { value: o.face ? 1 : 0 }, face: { value: o.face || null }, faceBox: { value: o.faceBox || new T.Vector3(1, 1, 0) } } });
}
const G = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent && parent.add(g); return g; };
function put(parent, geo, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], o) {
  const m = new T.Mesh(geo, c.isMaterial ? c : mat(c, o)); m.position.set(...p); m.rotation.set(...r);
  if (typeof s === 'number') s = [s, s, s]; m.scale.set(...s); parent.add(m); return m;
}
const SPH = new T.SphereGeometry(1, 28, 20);
const sph = (P, c, p, s, o, r) => put(P, SPH, c, p, r, s, o);
const cyl = (P, c, p, r1, r2, h, o, r, s) => put(P, new T.CylinderGeometry(r1, r2, h, 20), c, p, r, s, o);
const cone = (P, c, p, r1, h, o, r, s) => put(P, new T.ConeGeometry(r1, h, 14), c, p, r, s, o);
const box = (P, c, p, s, o, r) => put(P, new T.BoxGeometry(1, 1, 1), c, p, r, s, o);
const tor = (P, c, p, R, t, o, r, s, arc = 6.2832) => put(P, new T.TorusGeometry(R, t, 10, 28, arc), c, p, r, s, o);
const cap = (P, c, p, r1, h, o, r, s) => put(P, new T.CapsuleGeometry(r1, h, 6, 16), c, p, r, s, o);
const oct = (P, c, p, s, o, r) => put(P, new T.OctahedronGeometry(1), c, p, r, s, o);
const lathe = (P, c, pts, p, o, r, s, a0 = 0, a1 = 6.2832) => put(P, new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), 28, a0, a1), c, p, r, s, o);
// tapered curved spike: a -> b with bend, flattened
function spike(P, c, a, b, r, bend = [0, 0, 0], flat = 1, o, n = 8) {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), M = A.clone().lerp(B, .5).add(new T.Vector3(...bend));
  const pos = [], idx = [], S = 9; const up = new T.Vector3(0, 1, .01);
  for (let i = 0; i <= S; i++) {
    const t = i / S, q = A.clone().multiplyScalar((1 - t) ** 2).addScaledVector(M, 2 * t * (1 - t)).addScaledVector(B, t * t);
    const d = M.clone().sub(A).lerp(B.clone().sub(M), t).normalize();
    const u = new T.Vector3().crossVectors(d, Math.abs(d.y) > .95 ? new T.Vector3(1, 0, 0) : up).normalize(), v = new T.Vector3().crossVectors(d, u);
    const R = r * Math.pow(1 - t, .75) + .0005;
    for (let k = 0; k < n; k++) { const an = k / n * 6.2832; const w = q.clone().addScaledVector(u, Math.cos(an) * R).addScaledVector(v, Math.sin(an) * R * flat); pos.push(w.x, w.y, w.z); }
    if (i) for (let k = 0; k < n; k++) { const e = (i - 1) * n + k, f = (i - 1) * n + (k + 1) % n; idx.push(e, e + n, f, f, e + n, f + n); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return put(P, g, c, [0, 0, 0], [0, 0, 0], 1, o);
}
// constant-thickness tube through points
function tube(P, c, pts, r0, r1 = r0, o) {
  const V = pts.map(p => new T.Vector3(...p)), pos = [], idx = [], n = 9, S = (V.length - 1) * 5;
  const at = t => { const f = Math.min(t * (V.length - 1), V.length - 1.0001), i = f | 0, u = f - i; const p0 = V[Math.max(0, i - 1)], p1 = V[i], p2 = V[i + 1], p3 = V[Math.min(V.length - 1, i + 2)];
    const q = new T.Vector3(); for (const k of 'xyz') q[k] = .5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u ** 3); return q; };
  for (let i = 0; i <= S; i++) { const t = i / S, q = at(t), d = at(Math.min(1, t + .01)).sub(at(Math.max(0, t - .01))).normalize();
    const u = new T.Vector3().crossVectors(d, Math.abs(d.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)).normalize(), v = new T.Vector3().crossVectors(d, u), R = r0 + (r1 - r0) * t;
    for (let k = 0; k < n; k++) { const a = k / n * 6.2832, w = q.clone().addScaledVector(u, Math.cos(a) * R).addScaledVector(v, Math.sin(a) * R); pos.push(w.x, w.y, w.z); }
    if (i) for (let k = 0; k < n; k++) { const e = (i - 1) * n + k, f = (i - 1) * n + (k + 1) % n; idx.push(e, e + n, f, f, e + n, f + n); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return put(P, g, c, [0, 0, 0], [0, 0, 0], 1, o);
}
function flat(P, c, pts, depth, p, r, s, o) {
  const sh = new T.Shape(); pts.forEach((q, i) => i ? sh.lineTo(...q) : sh.moveTo(...q)); sh.closePath();
  const g = new T.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * .5, bevelSize: depth * .5, bevelSegments: 1 }); g.translate(0, 0, -depth / 2);
  return put(P, g, c, p, r, s, o);
}
function faceTex(f) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const eye = (x, flip) => {
    g.save(); g.translate(x, 128); if (flip) g.scale(-1, 1);
    const h = f.eyeH || 34, w = f.eyeW || 23;
    if (f.closed) { g.strokeStyle = '#2a1a22'; g.lineWidth = 7; g.beginPath(); g.arc(0, -6, w * .8, .2, 2.9); g.stroke(); }
    else {
      g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.fill();
      g.save(); g.clip(); const gr = g.createLinearGradient(0, -h, 0, h); gr.addColorStop(0, '#1b1426'); gr.addColorStop(.45, f.eye); gr.addColorStop(1, f.eye2 || f.eye);
      g.fillStyle = gr; g.beginPath(); g.ellipse(-3, 3, w * .74, h * .86, 0, 0, 7); g.fill();
      g.fillStyle = '#120c1a'; g.beginPath(); g.ellipse(-3, 4, w * .3, h * .4, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(4, -h * .36, 7, 9, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = '#22131c'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.ellipse(0, 1, w + 1, h + 1, 0, Math.PI * 1.08, Math.PI * 1.98); g.stroke();
      if (f.lash) { g.lineWidth = 6; g.beginPath(); g.moveTo(w - 1, -12); g.lineTo(w + 11, -20); g.stroke(); }
    }
    g.strokeStyle = f.brow || '#3a2420'; g.lineWidth = f.browW || 8; g.beginPath(); const b = f.browA || 0; g.moveTo(-18, -h - 14 + b); g.quadraticCurveTo(0, -h - 22, 22, -h - 12 - b); g.stroke();
    g.restore();
  };
  eye(128 + (f.gap || 46), false); eye(128 - (f.gap || 46), true);
  g.strokeStyle = '#8a3c3a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); const m = f.mouth || 0; g.moveTo(128 - 13, 200); g.quadraticCurveTo(128, 200 + 10 + m, 128 + 13, 200); g.stroke();
  if (f.blush) { g.fillStyle = 'rgba(240,110,100,.35)'; g.beginPath(); g.ellipse(62, 176, 20, 11, 0, 0, 7); g.ellipse(194, 176, 20, 11, 0, 0, 7); g.fill(); }
  if (f.wrinkle) { g.strokeStyle = 'rgba(120,60,50,.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(50, 168); g.lineTo(66, 184); g.moveTo(206, 168); g.lineTo(190, 184); g.stroke(); }
  if (f.scar) { g.strokeStyle = '#b5594e'; g.lineWidth = 6; g.beginPath(); g.moveTo(184, 88); g.lineTo(198, 190); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; return t;
}
// ---- humanoid ----
function humanoid(d) {
  const R = { root: G(null) }, b = d.bulk || 1, H = d.scale || 1; R.root.scale.setScalar(H);
  const body = R.body = G(R.root, 0, .74, 0);
  const sk = d.skin || '#f3c9a5';
  const hips = R.hips = G(body);
  sph(hips, d.pants, [0, 0, 0], [.155 * b, .12, .125 * b]);
  const leg = s => { const h = G(hips, .085 * s * b, -.03, 0); cyl(h, d.pants, [0, -.16, 0], .085 * b, .07 * b, .32); const k = G(h, 0, -.32, 0); sph(k, d.pants, [0, 0, 0], .073 * b);
    cyl(k, d.boots, [0, -.17, 0], .078 * b, .066 * b, .3); tor(k, d.trim || d.boots, [0, -.03, 0], .075 * b, .018, {}, [1.57, 0, 0]); sph(k, d.boots, [0, -.335, .045], [.075 * b, .055, .125 * b]); return { h, k }; };
  R.lL = leg(1); R.lR = leg(-1);
  const chest = R.chest = G(body, 0, .06, 0);
  lathe(chest, d.top, [[.001, -.06], [.15 * b, -.06], [d.fem ? .118 * b : .135 * b, .08], [.17 * b, .26], [.15 * b, .37], [.07, .43], [.001, .44]], [0, 0, 0], {}, [0, 0, 0], [1.05, 1, .8]);
  if (d.belt) { tor(chest, d.belt, [0, -.02, 0], .155 * b, .024, {}, [1.57, 0, 0], [1.05, .85, 1]); box(chest, d.trim || '#e8c35a', [0, -.02, .135 * b], [.06, .05, .03], { met: 1 }); }
  if (d.skirt) lathe(body, d.skirt, [[.13 * b, .06], [.2 * b, -.1], [.25 * b, d.skirtL || -.28]], [0, 0, 0], {}, [0, 0, 0], [1, 1, .9]);
  if (d.coat) lathe(body, d.coat, [[.15 * b, .08], [.2 * b, -.08], [.26 * b, d.coatL || -.3]], [0, 0, 0], {}, [0, 0, 0], [1, 1, .95], .5, 5.28);
  if (d.robe) lathe(body, d.robe, [[.14 * b, .1], [.18 * b, -.15], [.25 * b, -.5], [.3 * b, -.68]], [0, 0, 0], {}, [0, 0, 0], [1, 1, .95]);
  const arm = s => { const h = G(chest, .185 * s * b, .33, 0); sph(h, d.sleeve || d.top, [0, 0, 0], [.08 * b, .08, .08 * b]); cyl(h, d.sleeve || d.top, [0, -.12, 0], .065 * b, .055 * b, .24); const e = G(h, 0, -.24, 0);
    sph(e, d.fore || sk, [0, 0, 0], .054 * b); cyl(e, d.fore || sk, [0, -.1, 0], .053 * b, .045 * b, .2); if (d.cuff) cyl(e, d.cuff, [0, -.13, 0], .062 * b, .058 * b, .1); sph(e, d.glove || sk, [0, -.24, 0], .058 * b); const hand = G(e, 0, -.25, 0); return { h, e, hand }; };
  R.aL = arm(1); R.aR = arm(-1);
  if (d.pauldron) for (const s of d.pauldron1 ? [1] : [1, -1]) lathe(s > 0 ? R.aL.h : R.aR.h, d.pauldron, [[.001, .1], [.08, .08], [.12, 0], [.13, -.06]], [s * .02, .0, 0], { met: 1 }, [0, 0, -s * .5], b);
  const head = R.head = G(chest, 0, .47, 0);
  cyl(head, sk, [0, -.03, 0], .055, .06, .1);
  const hr = .225; R.hr = hr;
  if (!d.noFace) {
    put(head, SPH, mat(sk, { face: faceTex(d.face), faceBox: new T.Vector3(.8, .8, -.12) }), [0, .2, 0], [0, 0, 0], [hr, hr * 1.02, hr * .96]);
    for (const s of [1, -1]) sph(head, sk, [s * hr * .98, .17, 0], [.03, .055, .04]);
    sph(head, sk, [0, .125, hr * .94], [.018, .02, .025]);
  }
  hair(R, d);
  if (d.cape) { let p = G(chest, 0, .37, -.1 * b); R.cape = []; const n = 4, L = (d.capeL || .8) / n; for (let i = 0; i < n; i++) { const w0 = .17 * b + i * .035, w1 = w0 + .035; const g = new T.CylinderGeometry(w0, w1, L, 14, 1, true, Math.PI * .5, Math.PI); g.translate(0, -L / 2, 0); put(p, g, d.cape, [0, 0, 0], [0, 0, 0], [1.1, 1, .55], { pid: 240 }); R.cape.push(p); p = G(p, 0, -L, 0); } }
  if (d.scarf) { tor(chest, d.scarf, [0, .42, .01], .1, .052, {}, [1.57, 0, 0], [1.1, 1, 1]); let p = G(chest, .03, .42, -.1); R.scarf = []; for (let i = 0; i < 5; i++) { const w = .1 - i * .006; box(p, d.scarf, [0, -.07, 0], [w, .15, .028], { pid: 241 }); R.scarf.push(p); p = G(p, 0, -.14, 0); } }
  d.extra && d.extra(R, d);
  return R;
}
function hair(R, d) {
  const h = R.head, c = d.hair, y = .2, r = .25; if (!d.hs) return;
  const pid = 245, o = { pid };
  const shell = (cut = 1.9, dy = 0, rr = r) => put(h, new T.SphereGeometry(rr, 26, 18, 0, 6.2832, 0, cut), c, [0, y + .015 + dy, -.02], [-.55, 0, 0], [1, 1, 1], o);
  const bang = (list, L = .17) => list.forEach(([x, lx, k]) => spike(h, c, [x, y + .19, .15], [lx, y + .19 - L * (k || 1), .235 - Math.abs(lx) * .35], .07, [x * .35, .05, .07], .55, o));
  const B1 = [[-.13, -.2, 1.25], [-.07, -.11, .9], [-.01, -.03, .75], [.05, .06, .95], [.1, .13, .8], [.14, .21, 1.25]];
  const S = {
    spiky() { shell(); bang(B1); const q = [[-.2, .1, -.05, -.34, .16, -.08], [.2, .1, -.05, .34, .2, -.1], [-.15, .2, -.05, -.27, .36, -.12], [.13, .22, -.03, .24, .4, -.1], [0, .24, 0, .03, .47, -.08], [-.08, .2, -.12, -.16, .4, -.28], [.1, .15, -.17, .2, .25, -.38], [0, .08, -.2, -.02, .16, -.43], [-.14, .02, -.17, -.28, .02, -.33], [.14, .0, -.17, .27, -.04, -.32], [0, -.07, -.18, .02, -.16, -.32]]; q.forEach(a => spike(h, c, [a[0], a[1] + y - .02, a[2]], [a[3], a[4] + y - .02, a[5]], .1, [0, .05, 0], .7, o)); },
    short() { shell(); bang(B1, .12); },
    bob() { shell(2.05); bang(B1, .15); for (const s of [1, -1]) spike(h, c, [s * .2, y + .08, .02], [s * .2, y - .22, .1], .11, [s * .1, 0, -.02], .8, o); sph(h, c, [0, y - .05, -.11], [.23, .2, .16], o); },
    long() { shell(2.05); bang(B1, .15); for (const s of [1, -1]) spike(h, c, [s * .19, y + .08, .06], [s * .22, y - .42, .12], .08, [s * .08, 0, .02], .8, o); R.tail = G(h, 0, y, -.14); for (const x of [-.14, -.05, .05, .14]) spike(R.tail, c, [x, .05, 0], [x * 1.3, -.66, -.06], .12, [0, 0, -.1], .8, o); },
    pony() { shell(); bang(B1, .15); R.tail = G(h, 0, y + .12, -.22); sph(R.tail, d.tie || '#d9483b', [0, 0, 0], .05); spike(R.tail, c, [0, .02, -.02], [0, -.5, -.18], .12, [0, .1, -.22], .8, o); },
    bun() { shell(); bang([[-.1, -.2, 1], [-.02, -.12, .7], [.02, .12, .7], [.1, .2, 1]], .1); sph(h, c, [0, y + .24, -.14], .12, o); },
    bald() { for (const s of [1, -1]) sph(h, c, [s * .19, y - .02, -.07], [.07, .1, .12], o); },
    flow() { shell(); bang([[-.12, -.22, 1.3], [-.1, -.16, .8], [.1, .2, 1.3]], .15); for (let i = 0; i < 7; i++) { const a = (i - 3) * .38; spike(h, c, [Math.sin(a) * .2, y + .08, -Math.cos(a) * .17], [Math.sin(a) * .32, y - .34, -Math.cos(a) * .3], .09, [0, .08, -.05], .7, o); } },
    hood() { const hc = d.hoodC || d.top; put(h, new T.SphereGeometry(.29, 26, 18, 0, 6.2832, 0, 1.95), hc, [0, y, -.03], [-.85, 0, 0], [1, 1.06, 1]); spike(h, hc, [0, y + .18, -.14], [0, y + .2, -.44], .14, [0, .06, 0]); bang(B1, .12); }
  };
  S[d.hs]();
  if (d.beard) { const q = { pid: 246 }; for (const x of [-.12, -.06, 0, .06, .12]) spike(h, d.beardC || c, [x, y - .1, .17 - Math.abs(x) * .4], [x * .7, y - .1 - d.beard * (1 - Math.abs(x) * 2), .2], .075, [0, 0, .06], .8, q); for (const s of [1, -1]) spike(h, d.beardC || c, [0, y - .075, .225], [s * .13, y - .12, .19], .035, [0, .02, .02], 1, q); }
}
const NEUT = { y: 0, root: [0, 0, 0], hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], aL: [0, 0, .12, -.25], aR: [0, 0, -.12, -.25], lL: [0, 0, 0], lR: [0, 0, 0], hand: [0, 0, 0], cape: .12, off: [0, 0] };
const P_ = (o, base = NEUT) => { const r = {}; for (const k in base) r[k] = k in o ? o[k] : base[k]; return r; };
const mix = (a, b, t) => { const r = {}; for (const k in a) r[k] = Array.isArray(a[k]) ? a[k].map((v, i) => v + ((b[k][i] || 0) - v) * t) : a[k] + (b[k] - a[k]) * t; return r; };
function applyPose(R, p, t = 0) {
  R.body.position.y = .74 + p.y; R.body.position.z = p.off[0]; R.body.position.x = p.off[1]; R.body.rotation.set(...p.root); R.hips.rotation.set(...p.hips); R.chest.rotation.set(...p.chest); R.head.rotation.set(...p.head);
  for (const [k, A] of [['aL', R.aL], ['aR', R.aR]]) { A.h.rotation.set(p[k][0], p[k][1], p[k][2]); A.e.rotation.set(p[k][3], 0, 0); }
  for (const [k, A] of [['lL', R.lL], ['lR', R.lR]]) { A.h.rotation.set(p[k][0], 0, p[k][2] || 0); A.k.rotation.set(p[k][1], 0, 0); }
  R.aR.hand.rotation.set(...p.hand);
  if (R.cape) R.cape.forEach((g, i) => g.rotation.x = p.cape * (i ? .45 : 1) + Math.sin(t * 6.283 + i * 1.1) * .06);
  if (R.scarf) R.scarf.forEach((g, i) => { g.rotation.x = (i ? .12 : .35) + p.cape * (i ? .25 : 1.5) + Math.sin(t * 6.283 - i * 1.2) * .16; g.rotation.z = Math.sin(t * 6.283 - i) * .1 + .12; });
  if (R.tail) R.tail.rotation.x = p.cape * .8 + Math.sin(t * 6.283) * .07;
}
const idlePose = (b, t) => { const s = Math.sin(t * 6.283); return P_({ y: -.01 + s * .008, chest: [b.chest[0] + .03 * s, b.chest[1], 0], aL: [b.aL[0] + .04 * s, b.aL[1], b.aL[2], b.aL[3]], aR: [b.aR[0] - .04 * s, b.aR[1], b.aR[2], b.aR[3]] }, b); };
function runPose(b, t, amp = 1) {
  const a = t * 6.283, s = Math.sin(a), c = Math.cos(a);
  const leg = (s, c) => [-s * .95 * amp, .35 * amp + Math.max(0, c) * 1.25 * amp, 0];
  return P_({ y: -.05 * amp + Math.abs(Math.cos(a)) * .07 * amp, root: [.24 * amp, 0, 0], hips: [0, s * .18, 0], chest: [.05, -s * .3 * amp, 0], head: [-.16 * amp, s * .2 * amp, 0], lL: leg(s, c), lR: leg(-s, -c),
    aL: [s * 1.0 * amp, 0, .2, -1.1 * amp - .1], aR: b.holdArm ? b.holdArm(s, amp) : [-s * 1.0 * amp, 0, -.2, -1.1 * amp - .1], hand: b.hand, cape: .75 * amp + .1 }, P_({}));
}
function key(frames, t) { // frames [[t,pose],...]
  for (let i = 0; i < frames.length - 1; i++) { const [a, p] = frames[i], [b, q] = frames[i + 1]; if (t <= b) return mix(p, q, Math.max(0, (t - a) / (b - a))); } return frames[frames.length - 1][1];
}
