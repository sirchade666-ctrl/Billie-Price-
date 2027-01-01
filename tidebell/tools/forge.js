// STYLE=painted node tools/forge.js all [names...] : renders one art style's sprite sheets (styles: forge/styles.js)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , mode = 'all', ...names] = process.argv; const style = process.env.STYLE || 'painted', out = path.join(__dirname, '../web/assets/spr', style); fs.mkdirSync(out, { recursive: true });
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] }); const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
  await p.goto('file://' + path.join(__dirname, '../forge/index.html'));
  await p.evaluate(s => setStyle(s), style);
  const save = (u, f) => fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
  if (mode === 'preview') { const u = await p.evaluate(ns => { const rows = ns.map(n => n.startsWith('p:') ? portrait(n.slice(2)) : forge(n, 2, ([a, t], i) => true).c); const w = Math.max(...rows.map(r => r.width)), h = rows.reduce((s, r) => s + r.height, 0); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#6d8f7a'; g.fillRect(0, 0, w, h); let y = 0; rows.forEach(r => { g.drawImage(r, 0, y); y += r.height; }); return c.toDataURL('image/png'); }, names); save(u, process.env.OUT || '/tmp/prev.png'); }
  else { const mf = path.join(out, '../../../js/sprites.meta.js'); const meta = {}; const all = names.length ? names : await p.evaluate(() => [...Object.keys(SHEETS), ...Object.keys(PORT).map(n => 'p:' + n)]);
    for (const n of all) { const t = Date.now(); const r = await p.evaluate(n => { if (n.startsWith('p:')) return { u: portrait(n.slice(2)).toDataURL('image/webp', .92) }; const f = forge(n); return { u: f.c.toDataURL('image/webp', .86), m: f.meta }; }, n); save(r.u, path.join(out, n.replace('p:', 'face_') + '.webp')); if (r.m) meta[n] = r.m; console.log(n, Date.now() - t, 'ms', (r.u.length * .75 / 1024 | 0) + 'KB'); }
    // re-read at the end so parallel runs can share the file
    let old = {}; if (fs.existsSync(mf)) old = JSON.parse(fs.readFileSync(mf, 'utf8').replace(/^const SPR = |;\s*$/g, '')); fs.writeFileSync(mf, 'const SPR = ' + JSON.stringify(Object.assign(old, meta)) + ';\n'); }
  await b.close(); })();
