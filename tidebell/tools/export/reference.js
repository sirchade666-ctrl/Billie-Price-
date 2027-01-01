// Renders large stills of Ivo from the same model, colours and shading as the refined game sprites.
//   node tools/export/reference.js <outdir> <scale> [name...]      scale 1 is the full 3072 px size; no names renders everything
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , out, scale = '1', ...pick] = process.argv, forge = path.join(__dirname, '../../forge/');
const T8 = Math.PI / 4, V = { front: 0, three_quarter_left: 7 * T8, three_quarter_right: T8, side_left: 6 * T8, side_right: 2 * T8, three_quarter_rear: 3 * T8, rear: 4 * T8 };
// view: turn, size of the square in world units, centre [x, y], weapon in hand, pose
const J = {};
for (const v in V) J['body/' + v] = { turn: V[v], w: 1.96, at: [0, .92] };
for (const [v, a] of [['front', 0], ['three_quarter', .7], ['side', 2 * T8], ['rear', 4 * T8]]) J['detail/head_' + v] = { turn: a, w: .56, at: [0, 1.58], px: 2048 };
Object.assign(J, {
  'detail/face': { turn: 0, w: .34, at: [0, 1.53], px: 2048 },
  'detail/scarf_and_chest': { turn: .35, w: .62, at: [0, 1.3], px: 2048 },
  'detail/belt_and_coat': { turn: .35, w: .56, at: [0, 1.06], px: 2048 },
  'detail/coat_back': { turn: 4 * T8, w: 1.0, at: [0, 1.05], px: 2048 },
  'detail/glove_and_sleeve': { turn: 1.1, w: .46, focus: 'hand', px: 2048 },
  'detail/boots': { turn: .6, w: .66, at: [0, .25], px: 2048 }
});
for (const w of ['sword', 'hammer', 'bow']) {
  J['equipment/' + w + '_front'] = { item: w, px: 3072 };
  J['equipment/' + w + '_side'] = { item: w, edge: 1, px: 3072 };
  J['equipment/ivo_with_' + w] = { turn: .5, w: 1.96, at: [0, .92], hold: w };
}
J['equipment/quiver'] = { turn: 4 * T8 - .3, w: .9, at: [0, 1.25], hold: 'bow', px: 2048 };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] }), p = await b.newPage();
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
  await p.route('**/forge/render.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(forge + 'render.js', 'utf8').replace('const SS = 3', 'const SS = 2').replace('for (const [ax, ay] of [[1, 0], [0, 1]])', 'const bk = Math.max(1, Math.round(N / 1600)); for (const [ax, ay] of [[bk * 4, 0], [0, bk * 4], [bk * 2, 0], [0, bk * 2], [bk, 0], [0, bk]])') }));
  // finer curves for large pictures; the shapes do not change
  await p.route('**/forge/refined.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(forge + 'refined.js', 'utf8').replace('n = o.n || 32, R = spl(', 'n = (o.n || 32) * 3, R = spl(').replace('o.sub || 5), rows', '(o.sub || 5) * 2), rows').replace('c.width = c.height = 512; const g = c.getContext(\'2d\'); g.scale(2, 2)', 'c.width = c.height = 2048; const g = c.getContext(\'2d\'); g.scale(8, 8)') }));
  await p.goto('file://' + forge + 'index.html');
  await p.evaluate(() => {
    setStyle('refined');
    window.refShot = (o, px) => {
      piv.clear(); piv.position.set(0, 0, 0); piv.rotation.set(0, 0, 0); partId = 1; small = 0; const W3 = { sword, hammer, bow }; let w = o.w, cx = 0, cy = 0;
      if (o.item) {
        const g = new T.Group(); piv.add(g); W3[o.item](g); g.rotation.x = -Math.PI / 2; const spin = new T.Group(); piv.remove(g); spin.add(g); piv.add(spin); if (!!o.edge !== (o.item === 'bow')) spin.rotation.y = Math.PI / 2; piv.updateMatrixWorld(true);
        const bx = new T.Box3().setFromObject(piv), c = bx.getCenter(new T.Vector3()), s = bx.getSize(new T.Vector3()); w = Math.max(s.x, s.y) * 1.05; cx = c.x; cy = c.y;
      } else {
        const R = o.hold ? heroRig(o.hold) : ivoBody(); R.tilt = 0; piv.add(R.root);
        applyPose(R, o.hold ? { ...heroPose(o.hold, 'idle', 0), head: [0, 0, 0] } : P_({ root: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], aR: [0, 0, -.2, -.12], aL: [0, 0, .2, -.12], hand: [0, 0, 0], lL: [0, 0, .03], lR: [0, 0, -.03], cape: .02, y: 0 }), 0);
        piv.rotation.y = o.turn; piv.updateMatrixWorld(true); if (o.focus) { const q = R.aR.hand.getWorldPosition(new T.Vector3()); cx = q.x; cy = q.y + .1; } else [cx, cy] = o.at;
      }
      piv.position.x = -cx; piv.updateMatrixWorld(true);
      const im = shot(px, w, .5, { y: cy }); let x0 = px, x1 = 0, y0 = px, y1 = 0, cut = 0;
      for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) if (im.data[(y * px + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const full = !o.focus && (o.item || o.w > 1.5); cut = full && (x0 < 1 || y0 < 1 || x1 > px - 2 || y1 > px - 2); const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').putImageData(im, 0, 0); return { u: c.toDataURL('image/png'), box: [x0, y0, x1, y1], cut, unitsPerPixel: w / px };
    };
  });
  const names = Object.keys(J).filter(n => !pick.length || pick.some(k => n.startsWith(k)));
  for (const n of names) {
    const t = Date.now(), r = await p.evaluate(([o, px]) => refShot(o, px), [J[n], Math.round((J[n].px || 3072) * scale)]), f = path.join(out, n + '.png'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(r.u.split(',')[1], 'base64')); fs.writeFileSync(f.replace('.png', '.json'), JSON.stringify({ box: r.box, unitsPerPixel: r.unitsPerPixel }));
    console.log(n, r.box.join(), r.cut ? 'CUT OFF' : '', Date.now() - t, 'ms');
  }
  await b.close();
})();
