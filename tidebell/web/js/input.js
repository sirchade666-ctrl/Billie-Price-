'use strict';
// Unifies keyboard, gamepad (browser API or Android bridge) and multi-touch into one action state.
const ACTS = ['atk', 'jump', 'special', 'interact', 'dodge', 'item', 'prev', 'next', 'pause', 'menu'];
const ACT_NAME = { atk: 'Attack / Confirm', jump: 'Jump', special: 'Special ability', interact: 'Interact / Back', dodge: 'Dodge', item: 'Quick heal', prev: 'Previous tool', next: 'Next tool', pause: 'Pause / Resume', menu: 'Character menu' };
const PAD_DEF = { atk: 0, interact: 1, jump: 2, special: 3, prev: 4, next: 5, item: 6, dodge: 7, menu: 8, pause: 9 };
const PADN = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3'], ps: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'], nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '-', '+', 'L3', 'R3'] };
const KEYS = { KeyJ: 'atk', KeyK: 'jump', Space: 'jump', KeyL: 'special', KeyE: 'interact', KeyF: 'interact', ShiftLeft: 'dodge', KeyH: 'item', KeyQ: 'prev', KeyR: 'next', Escape: 'pause', KeyP: 'pause', Tab: 'menu', KeyI: 'menu', Enter: 'atk' };
const KEYN = { atk: 'J', jump: 'K', special: 'L', interact: 'E', dodge: 'Shift', item: 'H', prev: 'Q', next: 'R', pause: 'Esc', menu: 'Tab' };
const Input = {
  x: 0, y: 0, held: {}, hit: {}, last: {}, nav: {}, mode: 'touch', kind: 'xbox', keys: {}, touch: {}, tq: {}, stick: null, native: null, map: { ...PAD_DEF }, rebind: null, dead: .22, navT: 0, navD: '',
  init() {
    addEventListener('keydown', e => { if (e.code in KEYS || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) { this.keys[e.code] = 1; if (KEYS[e.code]) this.tq[KEYS[e.code]] = 1; } this.mode = 'key'; Snd.unlock(); });
    addEventListener('keyup', e => { this.keys[e.code] = 0; }); addEventListener('blur', () => { this.keys = {}; this.touch = {}; this.stick = null; Touch.reset(); });
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.mode = 'touch'; Snd.unlock(); }, true); if (!matchMedia('(pointer:coarse)').matches) this.mode = 'key'; },
  // Android's WebView has no Gamepad API, so the app calls this with raw controller state
  nativePad(axes, buttons, name) { this.native = { axes, buttons: buttons.map(v => ({ pressed: v > .4, value: v })), id: name || 'pad' }; },
  pads() { let l = []; try { l = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected !== false); } catch (e) { } if (this.native) l.push(this.native); return l; },
  poll(dt) {
    let x = 0, y = 0; const h = {}, k = this.keys; if (k.KeyA || k.ArrowLeft) x--; if (k.KeyD || k.ArrowRight) x++; if (k.KeyW || k.ArrowUp) y--; if (k.KeyS || k.ArrowDown) y++; for (const c in KEYS) if (k[c]) h[KEYS[c]] = 1;
    if (this.stick) { x += this.stick[0]; y += this.stick[1]; } for (const a in this.touch) if (this.touch[a]) h[a] = 1;
    for (const p of this.pads()) { const b = p.buttons, on = i => b[i] && (b[i].pressed || b[i].value > .45); let ax = p.axes[0] || 0, ay = p.axes[1] || 0; const m = Math.hypot(ax, ay); if (m < this.dead) ax = ay = 0; else { const s = Math.min(1, (m - this.dead) / (.92 - this.dead)) / m; ax *= s; ay *= s; } if (on(14)) ax = -1; if (on(15)) ax = 1; if (on(12)) ay = -1; if (on(13)) ay = 1; if (p.axes.length === 10 && p.mapping !== 'standard') { const v = Math.round((p.axes[9] + 1) * 3.5); if (p.axes[9] <= 1.01) { if (v === 0 || v === 1 || v === 7) ay = -1; if (v >= 1 && v <= 3) ax = 1; if (v >= 3 && v <= 5) ay = 1; if (v >= 5 && v <= 7) ax = -1; } }
      let any = ax || ay; for (let i = 0; i < b.length; i++) if (on(i)) { any = 1; if (this.rebind && !(this.padPrev || {})[i]) { const f = this.rebind; this.rebind = null; this.padPrev = {}; for (let q = 0; q < b.length; q++) this.padPrev[q] = on(q); f(i); this.eat = 1; return this.end({}, 0, 0, dt); } } this.padPrev = {}; for (let i = 0; i < b.length; i++) this.padPrev[i] = on(i);
      if (any) { this.mode = 'pad'; const id = (p.id || '').toLowerCase(); this.kind = /054c|dualsense|dualshock|sony|playstation|wireless controller/.test(id) && !/xbox/.test(id) ? 'ps' : /057e|nintendo|switch|joy-con/.test(id) ? 'nin' : 'xbox'; Snd.unlock(); } x += ax; y += ay; for (const a in this.map) if (on(this.map[a])) h[a] = 1; }
    this.end(h, x, y, dt); },
  end(h, x, y, dt) { const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } this.x = x; this.y = y; for (const a of ACTS) { this.hit[a] = (h[a] && !this.last[a]) || this.tq[a] ? 1 : 0; this.held[a] = h[a] ? 1 : 0; } if (this.eat) { this.eat = 0; this.hit = {}; } this.tq = {}; this.last = h;
    const d = m < .5 ? '' : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up'; this.nav = {}; if (d !== this.navD) { this.navD = d; this.navT = .38; if (d) this.nav[d] = 1; } else if (d && (this.navT -= dt) < 0) { this.navT = .11; this.nav[d] = 1; } },
  label(a) { return this.mode === 'pad' ? (PADN[this.kind][this.map[a]] || 'B' + this.map[a]) : this.mode === 'key' ? KEYN[a] : { atk: 'A', jump: 'X', special: 'Y', interact: 'B', dodge: 'RT', item: 'LT', prev: 'LB', next: 'RB', pause: 'II', menu: 'Menu' }[a]; },
  rumble(s = .5, ms = 120) { if (!Game.set.rumble) return; try { if (this.mode === 'pad') { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.vibrationActuator) p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s * .7 }).catch(() => { }); } else if (this.mode === 'touch' && navigator.vibrate) navigator.vibrate(ms * .35 * s | 0); } catch (e) { } }
};
// On-screen pad: a floating stick on the left half, face buttons laid out like the controller on the right.
const Touch = {
  ids: {}, init() { const el = this.el = document.getElementById('touch'), st = document.getElementById('stick'), nub = st.firstElementChild; const zone = document.getElementById('zone'); let id = null, ox = 0, oy = 0; const R = 52;
    zone.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; try { zone.setPointerCapture(id); } catch (_) { } ox = e.clientX; oy = e.clientY; st.style.left = ox + 'px'; st.style.top = oy + 'px'; st.classList.add('on'); Input.stick = [0, 0]; e.preventDefault(); });
    zone.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const m = Math.hypot(dx, dy); if (m > R) { const k = (m - R) / m; ox += dx * k * .6; oy += dy * k * .6; st.style.left = ox + 'px'; st.style.top = oy + 'px'; dx *= R / m; dy *= R / m; } nub.style.transform = `translate(${dx}px,${dy}px)`; const q = Math.min(1, m / R); Input.stick = q < .16 ? [0, 0] : [dx / R, dy / R]; });
    const up = this.reset = e => { if (e && e.pointerId !== undefined && e.pointerId !== id) return; id = null; Input.stick = null; nub.style.transform = ''; st.classList.remove('on'); st.style.left = st.style.top = ''; }; zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
    el.querySelectorAll('[data-a]').forEach(b => { const a = b.dataset.a; b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { } Input.touch[a] = 1; Input.tq[a] = 1; Input.mode = 'touch'; b.classList.add('on'); }); const off = () => { Input.touch[a] = 0; b.classList.remove('on'); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); }); addEventListener('contextmenu', e => e.preventDefault()); }, reset() { }
};
window.Input = Input; // reached from the Android app
