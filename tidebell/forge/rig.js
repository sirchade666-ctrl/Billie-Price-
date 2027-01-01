// Sprite forge: builds small 3D puppets from primitives, poses them, and renders
// cel-shaded, outlined 2D sprite sheets in eight directions.
const T = THREE;
const uMode = { value: 0 };
let partId = 1;
let kindDef = 1, curSkin = null; // surface kinds: 0 skin, 1 cloth, 2 hair, 3 hide, 4 stone/wood, 5 crystal
const ST = {}; for (const k of ['soft', 'band', 'bump', 'brush', 'vary', 'sat', 'con', 'rim', 'spec', 'worn', 'wash']) ST[k] = { value: 0 }; for (const k of ['key', 'sky', 'gnd', 'rimC', 'tint']) ST[k] = { value: new T.Vector3(1, 1, 1) };
const VS = `varying vec3 vN,vO,vS,vP,vG; varying float vD,vY;
void main(){ vG=normal; vN=normalize(normalMatrix*normal); vO=position; vS=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); vec4 w=modelMatrix*vec4(position,1.); vY=w.y; vec4 p=viewMatrix*w; vP=p.xyz; vD=-p.z; gl_Position=projectionMatrix*p; }`;
const FS = `precision highp float; varying vec3 vN,vO,vS,vP,vG; varying float vD,vY;
uniform vec3 col,col2; uniform float two; uniform vec3 key,sky,gnd,rimC,tint; uniform float met,emi,pid,uMode,hasFace,kind,soft,band,bump,brush,vary,sat,con,rim,spec,worn,wash; uniform sampler2D face; uniform vec3 faceBox;
float h(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  if(uMode>.5){ float d=clamp((vD-5.)/14.,0.,1.); float a=floor(d*255.); gl_FragColor=vec4(pid/255.,a/255.,fract(d*255.),1.); return; }
  vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; bool F=hasFace>.5; if(F) n=normalize(n+vec3(-.3,.45,.6)); vec3 n0=n;
  vec3 q=vS+pid*.37, qh=vec3(q.x*46.,q.y*5.,q.z*46.); float big=ns(q*5.), mid=ns(q*13.), fine=ns(q*34.), ht=0., hr=ns(qh);
  if(kind<.5) ht=0.; else if(kind<1.5) ht=ns(vec3(q.x*11.,q.y*6.,q.z*11.))*.016+fine*.0035; else if(kind<2.5) ht=hr*.009; else if(kind<3.5) ht=mid*.014+ns(q*27.)*.008; else if(kind<4.5) ht=big*.018+mid*.018+fine*.008; else ht=0.;
  if(met>.5) ht=mid*.004+fine*.0015; ht*=bump*(F?0.:1.);
  vec3 sx=dFdx(vP),sy=dFdy(vP),R1=cross(sy,n),R2=cross(n,sx); float det=dot(sx,R1); vec3 g=sign(det)*(dFdx(ht)*R1+dFdy(ht)*R2); if(abs(det)>1e-12) n=normalize(abs(det)*n-g);
  vec3 c=col; float fa=0.; if(two>.5){ float u=normalize(vG).y*(gl_FrontFacing?1.:-1.); c=mix(c,col2,smoothstep(.1,-.75,u)*.75); c=mix(c,col2,smoothstep(.62,.8,ns(q*8.+7.))*.42); c*=.8+.34*ns(q*20.+3.); }
  if(F && vO.z>0.02){ vec2 uv=vec2(vO.x/faceBox.x*.5+.5,(vO.y-faceBox.z)/faceBox.y*.5+.5); if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ vec4 f=texture2D(face,uv); fa=f.a; c=mix(c,f.rgb,f.a);} }
  float vv=vary*(1.-fa); if(!F){ c*=1.+(big-.5)*.5*vv+(mid-.5)*.3*vv; if(kind>1.5&&kind<2.5) c*=1.+(hr-.5)*.55*vv; if(kind>2.5&&kind<4.5) c*=1.+(fine-.5)*.35*vv; c*=mix(vec3(1.06,1.,.92),vec3(.93,.99,1.07),clamp(mid*1.4-.2,0.,1.)*min(vv,1.)); }
  if(kind<.5&&!F) c=mix(c,c*vec3(1.,.9,.88),smoothstep(.35,0.,n.y*.5+.5)*.5);
  if(worn>0.&&emi<.5&&!F){ float w=smoothstep(.5,.78,mid*.55+big*.45+(.35-clamp(vY,0.,1.))*.22); vec3 dirt=mix(vec3(.27,.25,.19),vec3(.33,.38,.2),step(.5,big)); c=mix(c,mix(c*.55,dirt,.55),w*worn*(kind<.5?.25:1.)); c=mix(c,c*1.35+.06,smoothstep(.72,.9,fine)*worn*.5); }
  vec3 L=normalize(vec3(-.45,.75,.55)); float br=(ns(vec3(gl_FragCoord.xy*.035,pid))-.5)*brush+(mid-.5)*brush*.6; if(F) br*=.2; float d=dot(n,L)+br;
  float lit=mix(smoothstep(-soft,soft+.12,d-.08),smoothstep(.02,.07,d)*.72+smoothstep(.62,.68,d)*.28,band);
  vec3 amb=mix(gnd,sky,clamp(n.y*.55+.5,0.,1.)); if(kind<.5) amb=mix(amb,vec3(dot(amb,vec3(.34)))*vec3(1.03,.985,.98)+.05,.8); vec3 ky=kind<.5?mix(key,vec3(dot(key,vec3(.34)))*vec3(1.,.99,.97),.8):key; vec3 o=c*(amb+ky*lit);
  o=mix(o,o*vec3(1.16,.96,.86),(1.-abs(lit*2.-1.))*.35*(1.-band)*(kind<.5?1.:.35)); // warm terminator
  vec3 V=vec3(0.,0.,1.),H=normalize(L+V); float nh=max(dot(n,H),0.);
  if(met>.5){ vec3 r=reflect(-V,n); float e=r.y*.5+.5+(mid-.5)*.08; vec3 env=mix(mix(vec3(.16,.15,.13),vec3(.5,.45,.36),smoothstep(.1,.46,e)),mix(vec3(1.1,1.06,.96),vec3(.5,.66,.86),smoothstep(.56,1.,e)),smoothstep(.47,.54,e)); o=mix(o,c*env*1.55,.62)+spec*vec3(1.,.96,.85)*(pow(nh,42.)*1.1+pow(nh,9.)*.16); }
  else if(kind>1.5&&kind<2.5){ float s=smoothstep(.16,0.,abs(n0.y-.52+(hr-.5)*.34)); o+=s*spec*.30*(c*.6+.4)*(.35+lit); }
  else if(kind>4.5){ float f=pow(1.-abs(n.z),1.6); o=mix(o,c*1.25+.12,.45)+f*.35*vec3(.7,.95,1.)+spec*pow(nh,30.)*.9; }
  else if(kind>2.5&&kind<3.5) o+=spec*pow(nh,20.)*.28; else o+=spec*pow(nh,12.)*.06;
  float rm=smoothstep(.5,.85,1.-abs(n0.z))*smoothstep(-.1,.55,n0.x*.8+n0.y*.45); o+=rm*rim*rimC*(.35+c);
  o*=mix(.8,1.03,clamp(vY/1.3,0.,1.));
  if(wash>0.){ float lu=dot(o,vec3(.3,.55,.15)); o=mix(o,mix(vec3(.36,.37,.5),vec3(1.,.97,.9),clamp(lu*1.25,0.,1.))*mix(vec3(1.),o/(lu+.08),.62),wash*.75); o*=1.+(big-.5)*.22*wash; }
  float l=dot(o,vec3(.3,.58,.12)); o=mix(vec3(l),o,sat); o=(o-.45)*con+.45; o*=tint;
  o=mix(o,.8+(o-.8)*.38,step(.8,o)); if(emi>.5){ o=mix(col*1.05,vec3(1.,1.,.92),smoothstep(.5,1.,n.z)*.6); }
  gl_FragColor=vec4(clamp(o,0.,1.),1.);
}`;
const rgb = c => { const h = new T.Color(c).getHex(T.SRGBColorSpace); return new T.Vector3((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255); };
function mat(c, o = {}) {
  const k = new T.Color(c);
  const hex = k.getHex(T.SRGBColorSpace); const kd = o.k !== undefined ? o.k : o.pid === 245 || o.pid === 246 ? 2 : c === curSkin ? 0 : kindDef;
  return new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: T.DoubleSide, uniforms: {
    col: { value: new T.Vector3((hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255) }, kind: { value: kd }, ...ST, col2: { value: o.c2 ? rgb(o.c2) : new T.Vector3() }, two: { value: o.c2 ? 1 : 0 },
    met: { value: o.met ? 1 : 0 }, emi: { value: o.emi ? 1 : 0 }, pid: { value: o.emi && STY.refined ? 250 + (o.pid || partId++) % 5 : o.pid || (partId = partId % 198 + 1) },
    uMode, hasFace: { value: o.face ? 1 : 0 }, face: { value: o.face || null }, faceBox: { value: o.faceBox || new T.Vector3(1, 1, 0) } } });
}
// drape: waves in cloth that deepen toward the hem
function fold(m, n = 9, amp = .09, ph = 0) { const g = m.geometry, p = g.attributes.position; g.computeBoundingBox(); const a = g.boundingBox.min.y, h = g.boundingBox.max.y - a || 1; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), t = Math.pow(1 - (y - a) / h, 1.2), an = Math.atan2(x, z), k = 1 + amp * t * (Math.sin(an * n + ph + t * .8) * .7 + Math.sin(an * (n * 2 - 3) - ph) * .3); p.setXYZ(i, x * k, y + Math.sin(an * n + ph) * t * amp * .18, z * k); } g.computeVertexNormals(); return m; }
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
const oct = (P, c, p, s, o, r) => put(P, new T.OctahedronGeometry(1), c, p, r, s, { k: 5, ...o });
const smooth = p => { const o = [], n = p.length - 1; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const u = k / 4, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)], f = j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3); o.push(new T.Vector2(Math.max(.001, f(0)), f(1))); } o.push(new T.Vector2(...p[n])); return o; };
const lathe = (P, c, pts, p, o, r, s, a0 = 0, a1 = 6.2832) => put(P, new T.LatheGeometry(smooth(pts), 44, a0, a1), c, p, r, s, o);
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
let small = 0; // 1 while drawing game-size sprites: bolder, simpler faces
function faceTex(f) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.scale(2, 2); g.lineCap = 'round'; g.lineJoin = 'round';
  const ink = f.ink || '#2b1a20', sh = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, col + a + ')'); r.addColorStop(1, col + '0)'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); };
  if (!small) for (const s of [-1, 1]) sh(128 + s * (f.gap || 45), 112, 36, 30, 'rgba(120,60,62,', .30); // sockets
  const eye = (x, flip) => {
    g.save(); g.translate(x, 130); if (flip) g.scale(-1, 1);
    const h = (f.eyeH || 34) * (small ? 1.16 : .93), w = (f.eyeW || 23) * (small ? 1.2 : 1.08);
    if (f.closed) { g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.arc(0, -8, w * .85, .25, 2.85); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = 'rgba(90,40,40,.5)'; g.beginPath(); g.arc(0, -2, w * .95, .5, 2.6); g.stroke(); }
    else {
      const lid = () => { g.beginPath(); g.moveTo(-w, h * .12); g.quadraticCurveTo(-w * .55, -h * 1.05, w * .15, -h * .98); g.quadraticCurveTo(w * .9, -h * .8, w * 1.08, -h * .05); g.quadraticCurveTo(w * .7, h * .86, 0, h * .9); g.quadraticCurveTo(-w * .7, h * .84, -w, h * .12); g.closePath(); };
      lid(); g.fillStyle = '#f7f1e6'; g.fill(); g.save(); lid(); g.clip();
      const gr = g.createLinearGradient(0, -h, 0, h); gr.addColorStop(0, '#1a1424'); gr.addColorStop(.4, f.eye); gr.addColorStop(1, f.eye2 || f.eye); g.fillStyle = gr; g.beginPath(); g.ellipse(-1, 0, w * .66, h * .84, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(20,12,26,.75)'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = '#120c1a'; g.beginPath(); g.ellipse(-1, 1, w * .28, h * .4, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) { const a = .3 + i * .32; g.beginPath(); g.moveTo(-1 + Math.cos(a) * w * .34, 1 + Math.sin(a) * h * .46); g.lineTo(-1 + Math.cos(a) * w * .58, 1 + Math.sin(a) * h * .74); g.stroke(); }
      g.fillStyle = `rgba(40,24,50,${small ? .12 : .34})`; g.fillRect(-40, -h * 1.1, 80, h * .62); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(6, -h * .34, small ? 8 : 5, small ? 10 : 6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-7, h * .42, 2.6, 3, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = ink; g.lineWidth = f.fem || f.lash ? 7 : 5.5; g.beginPath(); g.moveTo(-w, h * .1); g.quadraticCurveTo(-w * .55, -h * 1.06, w * .15, -h); g.quadraticCurveTo(w * .9, -h * .82, w * 1.12, -h * .05); g.stroke(); g.lineWidth = 2; g.globalAlpha = small ? 0 : .55; g.beginPath(); g.moveTo(-w * .5, h * .74); g.quadraticCurveTo(w * .2, h * 1.02, w * .9, h * .4); g.stroke(); g.beginPath(); g.moveTo(-w * .6, -h * 1.12); g.quadraticCurveTo(w * .2, -h * 1.5, w, -h * .9); g.stroke(); g.globalAlpha = 1;
      if (f.lash) { g.lineWidth = 4; for (const [a, b] of [[0, 0], [-5, -7]]) { g.beginPath(); g.moveTo(w * 1.02 + a, -h * .2 + b); g.lineTo(w * 1.02 + 10 + a, -h * .2 - 8 + b); g.stroke(); } }
    }
    const b = (f.browA || 0) + (small ? 4 : 0), bw = (f.browW || 8) * .85; g.fillStyle = f.brow || '#3a2420'; g.beginPath(); g.moveTo(-19, -h - 13 + b); g.quadraticCurveTo(0, -h - 23, 25, -h - 11 - b); g.quadraticCurveTo(2, -h - 22 + bw, -18, -h - 13 + b + bw); g.closePath(); g.fill(); g.restore();
  };
  eye(128 + (f.gap || 45), false); eye(128 - (f.gap || 45), true);
  if (!small) sh(134, 176, 16, 9, 'rgba(150,70,60,', .5); g.strokeStyle = `rgba(130,60,50,${small ? 0 : .55})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(133, 150); g.quadraticCurveTo(139, 168, 134, 174); g.stroke(); // nose
  const m = f.mouth || 0; g.strokeStyle = '#7a3030'; g.lineWidth = small ? 7 : 4; { const q = small ? 19 : 15; g.beginPath(); g.moveTo(128 - q, 199); g.quadraticCurveTo(128, 211 + m + (small ? 7 : 0), 128 + q, 199); } g.stroke(); sh(128, 212 + m * .5, 15, 6, 'rgba(200,90,80,', f.fem || f.lash ? .6 : .32);
  if (f.blush) for (const x of [62, 194]) sh(x, 176, 26, 15, 'rgba(238,100,86,', .5); else for (const x of [62, 194]) sh(x, 176, 26, 15, 'rgba(210,90,70,', .2);
  if (f.wrinkle) { g.strokeStyle = 'rgba(110,55,45,.5)'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 76, 160); g.lineTo(128 + s * 64, 172); g.moveTo(128 + s * 30, 182); g.quadraticCurveTo(128 + s * 40, 196, 128 + s * 32, 208); g.stroke(); } g.beginPath(); g.moveTo(98, 66); g.quadraticCurveTo(128, 60, 158, 66); g.stroke(); }
  if (f.scar) { g.strokeStyle = '#a5483f'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(186, 84); g.lineTo(199, 188); g.stroke(); g.strokeStyle = 'rgba(255,210,190,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(189, 84); g.lineTo(202, 188); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; return t;
}
// ---- humanoid ----
function humanoid(d) {
  const R = { root: G(null) }, b = d.bulk || 1, H = d.scale || 1; R.root.scale.setScalar(H);
  const body = R.body = G(R.root, 0, d.hy || .8, 0);
  const sk = curSkin = d.skin || '#f3c9a5', HY = d.hy || .8, hs = d.head || .86;  R.hy = HY;
  const hips = R.hips = G(body);
  sph(hips, d.pants, [0, 0, 0], [.155 * b, .12, .125 * b]);
  const leg = s => { const h = G(hips, .085 * s * b, -.03, 0); cyl(h, d.pants, [0, -.17, 0], .09 * b, .066 * b, .36); const k = G(h, 0, -.35, 0); sph(k, d.pants, [0, 0, 0], .073 * b);
    lathe(k, d.boots, [[.088 * b, -.01], [.08 * b, -.08], [.07 * b, -.18], [.062 * b, -.27], [.066 * b, -.34]]); for (const y of [-.12, -.2]) tor(k, d.boots, [0, y, 0], (.074 + y * .04) * b, .008, {}, [1.57, 0, .1]); tor(k, d.trim || d.boots, [0, -.03, 0], .075 * b, .018, {}, [1.57, 0, 0]); sph(k, d.boots, [0, -.355, .045], [.068 * b, .05, .125 * b]); box(k, '#2c2420', [0, -.395, .04], [.11 * b, .022, .22 * b]); return { h, k }; };
  R.lL = leg(1); R.lR = leg(-1);
  const chest = R.chest = G(body, 0, .06, 0);
  lathe(chest, d.top, [[.001, -.06], [.15 * b, -.06], [d.fem ? .118 * b : .135 * b, .08], [.17 * b, .26], [.15 * b, .37], [.07, .43], [.001, .44]], [0, 0, 0], {}, [0, 0, 0], [1.05, 1, .8]);
  if (d.belt) { tor(chest, d.belt, [0, -.02, 0], .155 * b, .024, {}, [1.57, 0, 0], [1.05, .85, 1]); box(chest, d.trim || '#e8c35a', [0, -.02, .135 * b], [.06, .05, .03], { met: 1 }); }
  if (d.skirt) { const L = d.skirtL || -.28; fold(lathe(body, d.skirt, [[.13 * b, .06], [.2 * b, -.1], [.26 * b, L]], [0, 0, 0], {}, [0, 0, 0], [1, 1, .9]), 11, .13); fold(lathe(body, d.trim || d.skirt, [[.245 * b, L + .035], [.265 * b, L - .005]], [0, 0, 0], {}, [0, 0, 0], [1.01, 1, .91]), 11, .0); }
  if (d.coat) { const L = d.coatL || -.3; fold(lathe(body, d.coat, [[.15 * b, .08], [.205 * b, -.08], [.27 * b, L]], [0, 0, 0], {}, [0, 0, 0], [1, 1, .95], .5, 5.28), 9, .14, 1); fold(lathe(body, d.trim || d.coat, [[.262 * b, L + .03], [.276 * b, L - .004]], [0, 0, 0], {}, [0, 0, 0], [1.01, 1, .96], .5, 5.28), 9, .0, 1); }
  if (d.robe) { fold(lathe(body, d.robe, [[.14 * b, .1], [.18 * b, -.15], [.24 * b, -.5], [.31 * b, -.74]], [0, 0, 0], {}, [0, 0, 0], [1, 1, .95]), 10, .15); tor(body, d.trim || d.robe, [0, -.69, 0], .288 * b, .012, {}, [1.57, 0, 0], [1, .95, 1]); }
  if (!d.noCollar) lathe(chest, d.coat || d.top, [[.075, .36], [.1, .41], [.112, .47]], [0, 0, 0], {}, [-.12, 0, 0], [1, 1, .95], .5, 5.28);
  const arm = s => { const h = G(chest, .185 * s * b, .33, 0); sph(h, d.sleeve || d.top, [-s * .012, .005, 0], [.072 * b, .068, .074 * b]); fold(lathe(h, d.sleeve || d.top, [[.068 * b, .01], [.072 * b, -.07], [.06 * b, -.16], [.066 * b, -.235], [.05 * b, -.25]], [0, 0, 0]), 5, .07); const e = G(h, 0, -.24, 0);
    sph(e, d.fore || sk, [0, 0, 0], .054 * b); cyl(e, d.fore || sk, [0, -.1, 0], .053 * b, .045 * b, .2); if (d.cuff) cyl(e, d.cuff, [0, -.13, 0], .062 * b, .058 * b, .1);  sph(e, d.glove || sk, [0, -.24, 0], [.05 * b, .06 * b, .056 * b]); sph(e, d.glove || sk, [-s * .035 * b, -.235, .035 * b], [.02 * b, .036 * b, .022 * b]); const hand = G(e, 0, -.25, 0); return { h, e, hand }; };
  R.aL = arm(1); R.aR = arm(-1);
  if (d.pauldron) for (const s of d.pauldron1 ? [1] : [1, -1]) lathe(s > 0 ? R.aL.h : R.aR.h, d.pauldron, [[.001, .1], [.08, .08], [.12, 0], [.13, -.06]], [s * .02, .0, 0], { met: 1 }, [0, 0, -s * .5], b);
  const head = R.head = G(chest, 0, .47, 0); head.scale.setScalar(hs);
  cyl(head, sk, [0, -.03, 0], .055, .06, .1);
  const hr = .225; R.hr = hr;
  if (!d.noFace) {
    put(head, SPH, mat(sk, { face: faceTex(d.face), faceBox: new T.Vector3(.8, .8, -.12) }), [0, .2, 0], [0, 0, 0], [hr, hr * 1.02, hr * .96]);
    for (const s of [1, -1]) sph(head, sk, [s * hr * .98, .17, 0], [.03, .055, .04]);
    if (!small) sph(head, sk, [0, .132, hr * .93], [.016, .022, .026]);
  }
  hair(R, d);
  if (d.cape) { let p = G(chest, 0, .37, -.1 * b); R.cape = []; const n = 4, L = (d.capeL || .8) / n; for (let i = 0; i < n; i++) { const w0 = .17 * b + i * .035, w1 = w0 + .035; const g = new T.CylinderGeometry(w0, w1, L, 14, 1, true, Math.PI * .5, Math.PI); g.translate(0, -L / 2, 0); { const q = g.attributes.position; for (let v = 0; v < q.count; v++) { const x = q.getX(v), z = q.getZ(v), y = -q.getY(v) / L + i, k = 1 + .17 * (y / n) * Math.sin(Math.atan2(x, -z) * 9); q.setXYZ(v, x * k, q.getY(v) + (i === n - 1 && y > n - .1 && d.torn ? Math.abs(Math.sin(x * 47)) * .11 : 0), z * k); } g.computeVertexNormals(); } put(p, g, d.cape, [0, 0, 0], [0, 0, 0], [1.1, 1, .55], { pid: 240 }); R.cape.push(p); p = G(p, 0, -L, 0); } }
  if (d.scarf) { tor(chest, d.scarf, [0, .42, .01], .1, .052, {}, [1.57, 0, 0], [1.1, 1, 1]); let p = G(chest, .03, .42, -.1); R.scarf = []; for (let i = 0; i < 5; i++) { const w = .1 - i * .006; box(p, d.scarf, [0, -.07, 0], [w, .15, .028], { pid: 241 }); R.scarf.push(p); p = G(p, 0, -.14, 0); } }
  d.extra && d.extra(R, d);
  return R;
}
function hair(R, d) {
  const h = R.head, c = d.hair, y = .2, r = .25; if (!d.hs) return;
  const pid = 245, o = { pid };
  const shell = (cut = 1.9, dy = 0, rr = r) => put(h, new T.SphereGeometry(rr, 26, 18, 0, 6.2832, 0, cut), c, [0, y + .015 + dy, -.02], [-.92, 0, 0], [1, 1, 1], o);
  const bang = (list, L = .17) => list.forEach(([x, lx, k]) => { for (const q of [-.022, .02]) spike(h, c, [x * .55 + q, y + .262, -.03], [lx + q * 1.4, y + .17 - L * (k || 1) * (q > 0 ? 1 : .78), .245 - Math.abs(lx) * .42], .052, [x * .75, .115, .15], .6, o); });
  const B1 = [[-.14, -.205, 1.5], [-.1, -.15, .95], [-.05, -.085, .62], [-.01, -.015, .95], [.04, .05, .55], [.09, .11, .8], [.13, .17, .62], [.15, .21, 1.5]];
  const locks = (n, L, lift = .03) => { sph(h, c, [0, y + .2, -.045], [.18, .105, .17], o); for (let i = 0; i < n * 1.6; i++) { const a = .95 + i / (n * 1.6 - 1) * 4.38, j = (i * 7 % 5) / 5, R = r + lift + j * .025; spike(h, c, [Math.sin(a) * .05, y + .262, Math.cos(a) * .05 - .05], [Math.sin(a) * R, y + .05 - L * (.55 + j * .7), Math.cos(a) * R - .03], .05, [Math.sin(a) * .15, .11, Math.cos(a) * .15], .5, o); } };
  const S = {
    spiky() { locks(15, .1); shell(); bang(B1); const Q = [[-.13, .2, .06, -.3, .36, .1], [.12, .21, .06, .25, .4, .13], [-.02, .25, .04, -.07, .5, .06], [-.17, .15, -.02, -.4, .24, -.02], [.17, .15, -.02, .4, .27, -.06], [-.1, .22, -.08, -.24, .46, -.17], [.1, .22, -.06, .17, .5, -.16], [0, .2, -.14, -.05, .42, -.34], [-.17, .08, -.08, -.38, .1, -.16], [.17, .07, -.08, .38, .1, -.2], [-.12, .12, -.17, -.28, .25, -.36], [.12, .12, -.17, .27, .28, -.36], [0, .07, -.2, .04, .14, -.46], [-.13, -.02, -.16, -.27, -.06, -.31], [.13, -.03, -.16, .28, -.08, -.3], [0, -.07, -.18, .03, -.18, -.33], [-.19, .02, 0, -.33, -.06, -.03], [.19, .02, 0, .34, -.05, -.04]]; for (const a of Q) { spike(h, c, [a[0], a[1] + y - .03, a[2]], [a[3], a[4] + y - .02, a[5]], .088, [a[0] * .25, .06, -.02], .6, o); spike(h, c, [a[0] * .8 + .03, a[1] + y - .03, a[2]], [a[3] * .8 + .06, (a[4] - a[1]) * .72 + a[1] + y - .02, a[5] * .85 - .02], .06, [a[0] * .25, .05, -.02], .6, o); } },
    short() { locks(17, .1, .0); shell(); bang(B1, .12); },
    bob() { locks(17, .2); shell(2.05); bang(B1, .15); for (const s of [1, -1]) spike(h, c, [s * .2, y + .08, .02], [s * .2, y - .22, .1], .11, [s * .1, 0, -.02], .8, o); sph(h, c, [0, y - .05, -.11], [.23, .2, .16], o); },
    long() { locks(17, .24); shell(2.05); bang(B1, .15); for (const s of [1, -1]) spike(h, c, [s * .19, y + .08, .06], [s * .22, y - .42, .12], .08, [s * .08, 0, .02], .8, o); R.tail = G(h, 0, y, -.14); for (const x of [-.14, -.05, .05, .14]) spike(R.tail, c, [x, .05, 0], [x * 1.3, -.66, -.06], .12, [0, 0, -.1], .8, o); },
    pony() { locks(13, .04, -.01); shell(); bang(B1, .15); R.tail = G(h, 0, y + .12, -.22); sph(R.tail, d.tie || '#d9483b', [0, 0, 0], .05); spike(R.tail, c, [0, .02, -.02], [0, -.5, -.18], .12, [0, .1, -.22], .8, o); },
    bun() { shell(); bang([[-.1, -.2, 1], [-.02, -.12, .7], [.02, .12, .7], [.1, .2, 1]], .1); sph(h, c, [0, y + .24, -.14], .12, o); },
    cap() { bang(B1, .15); sph(h, c, [0, y - .03, -.07], [.235, .17, .19], o); },
    bald() { for (const s of [1, -1]) sph(h, c, [s * .19, y - .02, -.07], [.07, .1, .12], o); },
    flow() { locks(17, .3); shell(); bang([[-.12, -.22, 1.3], [-.1, -.16, .8], [.1, .2, 1.3]], .15); for (let i = 0; i < 7; i++) { const a = (i - 3) * .38; spike(h, c, [Math.sin(a) * .2, y + .08, -Math.cos(a) * .17], [Math.sin(a) * .32, y - .34, -Math.cos(a) * .3], .09, [0, .08, -.05], .7, o); } },
    hood() { const hc = d.hoodC || d.top; put(h, new T.SphereGeometry(.29, 26, 18, 0, 6.2832, 0, 1.95), hc, [0, y, -.03], [-.85, 0, 0], [1, 1.06, 1]); spike(h, hc, [0, y + .18, -.14], [0, y + .2, -.44], .14, [0, .06, 0]); bang(B1, .12); }
  };
  S[d.hs]();
  if (d.beard) { const q = { pid: 246 }; for (const x of [-.12, -.06, 0, .06, .12]) spike(h, d.beardC || c, [x, y - .1, .17 - Math.abs(x) * .4], [x * .7, y - .1 - d.beard * (1 - Math.abs(x) * 2), .2], .075, [0, 0, .06], .8, q); for (const s of [1, -1]) spike(h, d.beardC || c, [0, y - .075, .225], [s * .13, y - .12, .19], .035, [0, .02, .02], 1, q); }
}
const NEUT = { y: 0, root: [0, 0, 0], hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], aL: [0, 0, .12, -.25], aR: [0, 0, -.12, -.25], lL: [0, 0, 0], lR: [0, 0, 0], hand: [0, 0, 0], cape: .12, off: [0, 0] };
const P_ = (o, base = NEUT) => { const r = {}; for (const k in base) r[k] = k in o ? o[k] : base[k]; return r; };
const mix = (a, b, t) => { const r = {}; for (const k in a) r[k] = Array.isArray(a[k]) ? a[k].map((v, i) => v + ((b[k][i] || 0) - v) * t) : a[k] + (b[k] - a[k]) * t; return r; };
function applyPose(R, p, t = 0) {
  R.body.position.y = R.hy + p.y * 1.06; R.body.position.z = p.off[0]; R.body.position.x = p.off[1]; R.body.rotation.set(...p.root); R.hips.rotation.set(...p.hips); R.chest.rotation.set(...p.chest); R.head.rotation.set(...p.head); if (R.tilt) R.head.rotation.x += R.tilt;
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
