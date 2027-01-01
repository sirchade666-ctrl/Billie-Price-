// Produces the engine-independent export from the live game.
//   node tools/export/run.js <outdir> models <painted|refined> <sheet...>
//   node tools/export/run.js <outdir> maps <id...> | props | data | sfx | touch
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), L = require('../../test/lib');
const [, , OUT, mode, ...args] = process.argv, here = f => path.join(__dirname, f);
const put = (f, d) => { f = path.join(OUT, f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, d); }, glb = (f, b) => put(f, Buffer.from(b, 'base64')), json = (f, o) => put(f, JSON.stringify(o, null, 2) + '\n');
// keeps number grids readable: one row per line
const compact = s => s.replace(/\[\s+((?:-?[\d.e-]+,\s+)*-?[\d.e-]+)\s+\]/g, (_, a) => '[' + a.replace(/\s+/g, ' ') + ']');
const add = (p, ...f) => Promise.all([p.addScriptTag({ path: here('glb.js') })]).then(async () => { for (const q of f) await p.addScriptTag({ path: here(q) }); });

async function models() {
  const [style, ...names] = args, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + here('../../forge/index.html')); await add(p, 'models.js');
  for (const n of names) { const r = await p.evaluate(([n, s]) => exportModel(n, s), [n, style]); const dir = style === 'refined' ? 'refined' : 'original'; glb(`models/characters/${dir}/${n}.glb`, r.b); console.log(dir, n, JSON.stringify(r.info), (r.b.length * .75 / 1048576).toFixed(1) + 'MB'); }
  await b.close();
}
async function maps() { const g = await L.start(); await add(g.p, 'maps.js'); for (const id of args) { const r = await g.p.evaluate(id => exportMap(id), id); glb(`maps/glb/${id}.glb`, r.b); put(`maps/json/${id}.json`, compact(JSON.stringify(r.json, null, 1)) + '\n'); console.log(id, JSON.stringify(r.info), (r.b.length * .75 / 1048576).toFixed(1) + 'MB'); } if (g.errs.length) console.log('ERR', g.errs.slice(0, 3)); await g.stop(); }
async function props() { const g = await L.start(); await add(g.p, 'maps.js'); const r = await g.p.evaluate(() => exportProps()); for (const n in r) glb(`models/props/${n}.glb`, r[n].b); console.log(Object.keys(r).length, 'props:', Object.keys(r).join(' ')); if (g.errs.length) console.log('ERR', g.errs.slice(0, 3)); await g.stop(); }
async function data() { const g = await L.start(); await g.p.addScriptTag({ path: here('data.js') }); const r = await g.p.evaluate(() => exportData()); for (const f in r) json(f, r[f]); console.log(Object.keys(r).join('\n')); if (g.errs.length) console.log('ERR', g.errs.slice(0, 3)); await g.stop(); }
async function sfx() {
  const src = fs.readFileSync(here('../../web/js/audio.js'), 'utf8'), body = src.slice(src.indexOf('({', src.indexOf('sfx(n,')), src.indexOf('})[n]')), names = [...body.matchAll(/(?:^|[,{}\s])([a-z][a-z0-9]*)\((?:f)?\) \{/g)].map(m => m[1]).filter(n => !['for', 'if'].includes(n));
  const g = await L.start(), r = await g.p.evaluate(async names => {
    const SR = 44100, LEN = 6, out = {}, NOTES = { note_1_C4: 262, note_2_D4: 294, note_3_E4: 330, note_4_G4: 392, note_5_A4: 440, note_6_C5: 523, note_7_D5: 587 }, list = [...names.filter(n => n !== 'note').map(n => [n, n, 1]), ...Object.entries(NOTES).map(([k, f]) => [k, 'note', f])], R = Math.random;
    for (const [file, n, a] of list) {
      let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; const c = new OfflineAudioContext(1, SR * LEN, SR); Object.defineProperty(c, 'state', { value: 'running' });
      const T = Object.create(Snd); T.ctx = c; T.last = {}; T.sv = 1; T.sg = c.createGain(); T.sg.gain.value = .8; T.sg.connect(c.destination); const z = T.nz = c.createBuffer(1, SR, SR), d = z.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = Math.random() * 2 - 1; T.sfx(n, a);
      const b = (await c.startRendering()).getChannelData(0); let end = b.length - 1, peak = 0; for (const v of b) peak = Math.max(peak, Math.abs(v)); while (end > 0 && Math.abs(b[end]) < 4e-4) end--; end = Math.min(b.length, end + 441); const g = peak > .97 ? .97 / peak : 1, w = new DataView(new ArrayBuffer(44 + end * 2)), st = (o, t) => [...t].forEach((q, i) => w.setUint8(o + i, q.charCodeAt(0)));
      st(0, 'RIFF'); w.setUint32(4, 36 + end * 2, true); st(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, SR, true); w.setUint32(28, SR * 2, true); w.setUint16(32, 2, true); w.setUint16(34, 16, true); st(36, 'data'); w.setUint32(40, end * 2, true); for (let i = 0; i < end; i++) w.setInt16(44 + i * 2, Math.max(-1, Math.min(1, b[i] * g)) * 32767, true);
      const u = new Uint8Array(w.buffer); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); out[file] = { b: btoa(t), sec: end / SR, peak };
    } Math.random = R; return out; }, names);
  const idx = {}; for (const n in r) { put(`audio/sfx/wav/${n}.wav`, Buffer.from(r[n].b, 'base64')); idx[n] = { seconds: +r[n].sec.toFixed(3), peak: +r[n].peak.toFixed(3) }; } json('audio/sfx/index.json', idx); console.log(Object.keys(r).length, 'effects, silent:', Object.keys(r).filter(n => r[n].peak < .01).join() || 'none'); await g.stop();
}
async function touch() {
  const V = { 'Galaxy Tab S6 Lite class, landscape': [1000, 600], 'Galaxy A16 class, landscape': [892, 411], 'Phone, portrait': [411, 892] }, out = {};
  await Promise.all(Object.entries(V).map(async ([n, [w, h]]) => { const g = await L.start({ vp: { width: w, height: h }, touch: true }); out[n] = await g.p.evaluate(async () => { Game.lost = 1; S = Game.fresh('normal'); S.cheat = Game.cheats; UI.close(true); Game.enter(); Game.map('saltmere', 'start'); await Game.ready(); Input.mode = 'touch'; document.body.classList.add('touch'); document.body.classList.remove('intitle', 'talking', 'menu'); for (let i = 0; i < 5; i++) { Input.mode = 'touch'; Game.step(1 / 60); } await new Promise(r => setTimeout(r, 300)); const W = innerWidth, H = innerHeight, f = v => +v.toFixed(1), o = { width: W, height: H, buttons: {} }, z = document.getElementById('zone').getBoundingClientRect(); o.stickZone = { left: f(z.left), top: f(z.top), width: f(z.width), height: f(z.height) }; document.querySelectorAll('#touch [data-a]').forEach(b => { const r = b.getBoundingClientRect(); o.buttons[b.dataset.a] = { label: b.innerText.replace(/\s+/g, ' ').trim(), centerX: f(r.left + r.width / 2), centerY: f(r.top + r.height / 2), width: f(r.width), height: f(r.height), fromRight: f(W - r.right), fromBottom: f(H - r.bottom) }; }); return o; }); await g.stop(); }));
  json('config/touch.json', { units: 'CSS pixels (about 1/160 inch)', stick: { type: 'floating: appears where the thumb lands inside stickZone', radius: 52, deadZone: .16, followsThumbPastRadius: true }, behaviour: 'Buttons act on press. Several can be held at once. Sizes: Small, Medium (shown) and Large in Settings.', layouts: out }); console.log(Object.keys(out).map(k => k + ' ' + Object.keys(out[k].buttons).length + ' buttons').join('\n'));
}
({ models, maps, props, data, sfx, touch })[mode]().catch(e => { console.log('FAIL', e.message.slice(0, 900)); process.exit(1); });
