// Entrada unificada: teclado, mando (Gamepad API) y controles táctiles.
// Expone acciones abstractas con estado down / pressed / released / repeat.
// Las pulsaciones se "enganchan" entre pasos lógicos para no perder toques rápidos.

const KEYS = {
  ArrowUp: ['up'], KeyW: ['up'], ArrowDown: ['down'], KeyS: ['down'],
  ArrowLeft: ['left'], KeyA: ['left'], ArrowRight: ['right'], KeyD: ['right'],
  KeyZ: ['confirm'], Enter: ['confirm'], NumpadEnter: ['confirm'], Space: ['confirm'], KeyJ: ['confirm'],
  KeyX: ['cancel'], Backspace: ['cancel'], KeyK: ['cancel'],
  Escape: ['cancel', 'menu'], KeyC: ['menu'], Tab: ['menu'], KeyI: ['menu'],
  ShiftLeft: ['run'], ShiftRight: ['run'],
  KeyQ: ['prev'], PageUp: ['prev'], KeyE: ['next'], PageDown: ['next'],
};
export const ACTIONS = ['up', 'down', 'left', 'right', 'confirm', 'cancel', 'menu', 'run', 'prev', 'next'];

const PAD = { 0: ['confirm'], 1: ['cancel'], 2: ['menu'], 3: ['menu'], 9: ['menu'], 4: ['prev'], 5: ['next'],
  12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'] };

const REPEAT_DELAY = 0.3, REPEAT_RATE = 0.07;

class InputManager {
  constructor() {
    this.codes = new Set();
    this.pad = {};
    this.touch = {};
    this.latch = {};
    this.s = {};
    for (const a of ACTIONS) this.s[a] = { down: false, pressed: false, released: false, t: 0, rep: false };
    this.device = 'keyboard';
    this.onFirstGesture = null;
    this.onKey = null;
  }

  attach() {
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyF' && !e.repeat) { this.onKey?.('fullscreen'); }
      if (e.code === 'KeyM' && !e.repeat) { this.onKey?.('mute'); }
      const acts = KEYS[e.code];
      this._gesture();
      if (!acts) return;
      e.preventDefault();
      this.device = 'keyboard';
      if (!this.codes.has(e.code)) for (const a of acts) this.latch[a] = true;
      this.codes.add(e.code);
    });
    addEventListener('keyup', (e) => { this.codes.delete(e.code); });
    addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); });
    addEventListener('pointerdown', () => this._gesture());
    addEventListener('gamepadconnected', () => { this.device = 'gamepad'; });
    this._attachTouch();
  }

  _gesture() {
    if (this.onFirstGesture) { const f = this.onFirstGesture; this.onFirstGesture = null; f(); }
  }

  _attachTouch() {
    const root = document.getElementById('touch');
    if (!root) return;
    const enable = () => { document.body.classList.add('touch'); this.device = 'touch'; };
    addEventListener('touchstart', enable, { passive: true, once: true });
    if (matchMedia('(pointer: coarse)').matches) enable();
    const active = new Map(); // pointerId -> action
    const set = (a, on, btn) => {
      if (on && !this.touch[a]) this.latch[a] = true;
      this.touch[a] = on;
      btn?.classList.toggle('on', on);
    };
    const btnAt = (x, y) => {
      const el = document.elementFromPoint(x, y);
      return el && el.dataset && el.dataset.a ? el : null;
    };
    root.addEventListener('pointerdown', (e) => {
      const b = btnAt(e.clientX, e.clientY);
      if (!b) return;
      e.preventDefault();
      this._gesture();
      this.device = 'touch';
      active.set(e.pointerId, b);
      set(b.dataset.a, true, b);
    });
    // El pulgar puede deslizarse por la cruceta sin levantarse.
    root.addEventListener('pointermove', (e) => {
      const prev = active.get(e.pointerId);
      if (!prev) return;
      const b = btnAt(e.clientX, e.clientY);
      if (b && b !== prev && prev.parentElement === b.parentElement) {
        set(prev.dataset.a, false, prev);
        active.set(e.pointerId, b);
        set(b.dataset.a, true, b);
      }
    });
    const up = (e) => {
      const b = active.get(e.pointerId);
      if (!b) return;
      active.delete(e.pointerId);
      set(b.dataset.a, false, b);
    };
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  clear() {
    this.codes.clear();
    this.touch = {};
    this.latch = {};
    document.querySelectorAll('#touch .on').forEach((b) => b.classList.remove('on'));
  }

  _pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const now = {};
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      gp.buttons.forEach((b, i) => {
        if (b.pressed && PAD[i]) for (const a of PAD[i]) now[a] = true;
      });
      const [ax = 0, ay = 0] = gp.axes;
      if (ax < -0.45) now.left = true;
      if (ax > 0.45) now.right = true;
      if (ay < -0.45) now.up = true;
      if (ay > 0.45) now.down = true;
    }
    for (const a of ACTIONS) {
      if (now[a] && !this.pad[a]) { this.latch[a] = true; this.device = 'gamepad'; }
    }
    this.pad = now;
  }

  update(dt) {
    this._pollPad();
    const kb = {};
    for (const c of this.codes) for (const a of KEYS[c] || []) kb[a] = true;
    for (const a of ACTIONS) {
      const st = this.s[a];
      const was = st.down;
      const down = !!(kb[a] || this.pad[a] || this.touch[a]);
      st.pressed = !!this.latch[a] || (down && !was);
      st.released = was && !down;
      st.down = down;
      const prevT = st.t;
      st.t = down ? st.t + dt : 0;
      st.rep = st.pressed;
      if (down && st.t > REPEAT_DELAY) {
        const k0 = Math.floor((prevT - REPEAT_DELAY) / REPEAT_RATE);
        const k1 = Math.floor((st.t - REPEAT_DELAY) / REPEAT_RATE);
        if (k1 > k0) st.rep = true;
      }
    }
    this.latch = {};
  }

  down(a) { return this.s[a].down; }
  pressed(a) { return this.s[a].pressed; }
  released(a) { return this.s[a].released; }
  repeat(a) { return this.s[a].rep; }
  held(a) { return this.s[a].t; }

  /** Anula las pulsaciones de este paso (evita que una tecla actúe en dos capas). */
  consume(...acts) {
    for (const a of acts.length ? acts : ACTIONS) { this.s[a].pressed = false; this.s[a].rep = false; }
  }

  label(a) {
    const d = this.device;
    if (d === 'gamepad') return { confirm: 'A', cancel: 'B', menu: 'Y', run: 'B', prev: 'LB', next: 'RB' }[a];
    if (d === 'touch') return { confirm: 'A', cancel: 'B', menu: 'MENÚ', run: 'B', prev: '', next: '' }[a];
    return { confirm: 'Z', cancel: 'X', menu: 'C', run: 'Shift', prev: 'Q', next: 'E' }[a];
  }
}

export const input = new InputManager();
