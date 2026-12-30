// Componentes de interfaz: ventanas, cursor, diálogo, elecciones, avisos y listas.
import { drawText, wrap, measure, COLORS, LINE_H, visibleLength } from '../engine/font.js';
import { input } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { Settings } from '../engine/save.js';
import { W, H, clamp } from '../engine/util.js';

export const THEMES = [
  { name: 'Abismo', top: '#2c3b8e', bottom: '#0d1340' },
  { name: 'Ascua', top: '#7d3026', bottom: '#260c0e' },
  { name: 'Musgo', top: '#2b6a4a', bottom: '#0b2218' },
  { name: 'Pizarra', top: '#4b4d5e', bottom: '#14141c' },
];

export function drawWindow(ctx, x, y, w, h, alpha = 1) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (w < 6 || h < 6) return;
  const th = THEMES[Settings.data.windowColor] || THEMES[0];
  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, th.top);
  grad.addColorStop(1, th.bottom);
  // marco exterior oscuro con esquinas redondeadas a nivel de píxel
  ctx.fillStyle = '#05050b';
  ctx.fillRect(x + 2, y, w - 4, h);
  ctx.fillRect(x, y + 2, w, h - 4);
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  // borde claro
  ctx.fillStyle = '#d9dcef';
  ctx.fillRect(x + 2, y + 1, w - 4, 1); ctx.fillRect(x + 2, y + h - 2, w - 4, 1);
  ctx.fillRect(x + 1, y + 2, 1, h - 4); ctx.fillRect(x + w - 2, y + 2, 1, h - 4);
  ctx.fillStyle = '#8389ad';
  ctx.fillRect(x + 2, y + 2, w - 4, 1); ctx.fillRect(x + 2, y + h - 3, w - 4, 1);
  ctx.fillRect(x + 2, y + 2, 1, h - 4); ctx.fillRect(x + w - 3, y + 2, 1, h - 4);
  ctx.fillStyle = grad;
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  // brillo superior sutil
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(x + 3, y + 3, w - 6, 1);
  ctx.restore();
}

/** Cursor en forma de punta de llama, con leve vaivén. */
export function drawCursor(ctx, x, y, t = performance.now() / 1000, dim = false) {
  const bob = dim ? 0 : Math.round(Math.sin(t * 9) * 1);
  x = Math.round(x + bob); y = Math.round(y);
  const o = '#120a10', f = dim ? '#8a7a5a' : '#ffd56b', h = dim ? '#b0a080' : '#fff6c8', s = dim ? '#5a4a3a' : '#e08a2a';
  ctx.fillStyle = o;
  ctx.fillRect(x, y, 2, 7); ctx.fillRect(x + 2, y + 1, 2, 5); ctx.fillRect(x + 4, y + 2, 2, 3); ctx.fillRect(x + 6, y + 3, 1, 1);
  ctx.fillStyle = f;
  ctx.fillRect(x + 1, y + 1, 1, 5); ctx.fillRect(x + 2, y + 2, 2, 3); ctx.fillRect(x + 4, y + 3, 2, 1);
  ctx.fillStyle = h; ctx.fillRect(x + 1, y + 2, 1, 2);
  ctx.fillStyle = s; ctx.fillRect(x + 2, y + 4, 2, 1);
}

export function drawBar(ctx, x, y, w, ratio, color, back = '#1a1626', h = 2) {
  ratio = clamp(ratio, 0, 1);
  ctx.fillStyle = '#05050b'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = back; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, Math.round(w * ratio), h);
}

const TEXT_CPS = [28, 50, 95, 9999];

// ------------------------------------------------------------------ Diálogo
export class Dialogue {
  constructor() { this.active = false; this.t = 0; }

  open(name, text, { position = 'bottom', auto = 0, hold = false } = {}) {
    const maxW = W - 36;
    const lines = wrap(text, maxW);
    this.pages = [];
    for (let i = 0; i < lines.length; i += 3) this.pages.push(lines.slice(i, i + 3));
    this.name = name;
    this.page = 0;
    this.shown = 0;
    this.active = true;
    this.position = position;
    this.auto = auto;
    this.hold = hold;
    this.autoT = 0;
    this.openT = 0;
    this._done = false;
    return { done: () => this._done };
  }

  get pageText() { return this.pages[this.page].join('\n'); }
  get pageLen() { return this.pages[this.page].reduce((a, l) => a + visibleLength(l), 0); }

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    this.openT = Math.min(1, this.openT + dt * 8);
    const total = this.pageLen;
    const cps = TEXT_CPS[Settings.data.textSpeed] ?? 50;
    const fast = input.down('cancel') ? 4 : 1;
    if (this.shown < total) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(total, this.shown + cps * fast * dt);
      if (Math.floor(this.shown) !== before && Math.floor(this.shown) % 3 === 0) sfx('talk');
      if (input.pressed('confirm')) { this.shown = total; input.consume('confirm'); }
      return;
    }
    if (this.hold && this.page === this.pages.length - 1) { this._done = true; return; }
    if (this.auto) {
      this.autoT += dt;
      if (this.autoT >= this.auto) this.advance();
      return;
    }
    if (input.pressed('confirm')) {
      input.consume('confirm');
      this.advance();
    }
  }

  close() { this.active = false; this._done = true; }

  advance() {
    if (this.page < this.pages.length - 1) { this.page++; this.shown = 0; this.autoT = 0; sfx('cursor'); }
    else { this.active = false; this._done = true; }
  }

  render(ctx) {
    if (!this.active) return;
    const h = 50, x = 8, w = W - 16;
    const y = this.position === 'top' ? 6 : H - h - 6;
    const k = this.openT;
    const hh = Math.max(6, Math.round(h * k));
    drawWindow(ctx, x, y + (h - hh) / 2, w, hh, 0.96);
    if (k < 1) return;
    if (this.name) {
      const nw = measure(this.name) + 14;
      drawWindow(ctx, x + 6, y - 13, nw, 15);
      drawText(ctx, this.name, x + 13, y - 9, { color: COLORS.g });
    }
    let left = Math.floor(this.shown);
    const lines = this.pages[this.page];
    lines.forEach((line, i) => {
      const n = Math.min(left, visibleLength(line));
      drawText(ctx, line, x + 10, y + 9 + i * 12, { max: n });
      left -= n;
    });
    if (this.shown >= this.pageLen && !this.auto && !this.hold) {
      const bob = Math.round(Math.sin(this.t * 7) * 1.2);
      const ax = x + w - 14, ay = y + h - 10 + bob;
      ctx.fillStyle = '#05050b'; ctx.fillRect(ax - 1, ay - 1, 7, 5);
      ctx.fillStyle = COLORS.g; ctx.fillRect(ax, ay, 5, 1); ctx.fillRect(ax + 1, ay + 1, 3, 1); ctx.fillRect(ax + 2, ay + 2, 1, 1);
    }
  }
}

// ------------------------------------------------------------------ Elección
export class Choice {
  constructor() { this.active = false; }
  open(options, { cancel = -1, x = null, y = null } = {}) {
    this.options = options;
    this.index = 0;
    this.cancel = cancel;
    this.active = true;
    this.result = null;
    const w = Math.max(...options.map((o) => measure(o))) + 28;
    this.w = w; this.h = options.length * 12 + 10;
    this.x = x ?? W - w - 10;
    this.y = y ?? H - 56 - this.h - 10;
    this._done = false;
    return { done: () => this._done, get result() { return null; } };
  }
  update() {
    if (!this.active) return;
    if (input.repeat('up')) { this.index = (this.index + this.options.length - 1) % this.options.length; sfx('cursor'); }
    if (input.repeat('down')) { this.index = (this.index + 1) % this.options.length; sfx('cursor'); }
    if (input.pressed('confirm')) { input.consume('confirm'); sfx('confirm'); this.finish(this.index); }
    else if (input.pressed('cancel') && this.cancel >= 0) { input.consume('cancel'); sfx('cancel'); this.finish(this.cancel); }
  }
  finish(i) { this.result = i; this.active = false; this._done = true; }
  render(ctx) {
    if (!this.active) return;
    drawWindow(ctx, this.x, this.y, this.w, this.h);
    this.options.forEach((o, i) => drawText(ctx, o, this.x + 18, this.y + 6 + i * 12, { color: i === this.index ? COLORS.w : '#c9cbe0' }));
    drawCursor(ctx, this.x + 6, this.y + 6 + this.index * 12);
  }
}

// ------------------------------------------------------------------ Avisos
export class Toast {
  constructor() { this.active = false; }
  open(text, { wait = true, duration = 1.6 } = {}) {
    this.text = text; this.active = true; this.t = 0; this.wait = wait; this.duration = duration; this._done = false;
    return { done: () => this._done };
  }
  update(dt) {
    if (!this.active) return;
    this.t += dt;
    if ((this.wait && this.t > 0.25 && input.pressed('confirm')) || (!this.wait && this.t > this.duration) || this.t > 6) {
      input.consume('confirm');
      this.active = false; this._done = true;
    }
  }
  render(ctx) {
    if (!this.active) return;
    const lines = wrap(this.text, 230);
    const w = Math.max(...lines.map((l) => measure(l))) + 24, h = lines.length * 12 + 12;
    const x = Math.round((W - w) / 2), y = 54;
    const k = Math.min(1, this.t * 10);
    drawWindow(ctx, x, y + (1 - k) * 6, w, h, k);
    lines.forEach((l, i) => drawText(ctx, l, W / 2, y + 7 + i * 12 + (1 - k) * 6, { align: 'center' }));
  }
}

// ------------------------------------------------------------------ Lista genérica con desplazamiento
export class ListMenu {
  /** items: [{label, right, enabled, value, color}] */
  constructor(items = [], { cols = 1, rows = 6, wrap: wrapAround = true } = {}) {
    this.items = items; this.cols = cols; this.rows = rows; this.index = 0; this.scroll = 0; this.wrap = wrapAround;
  }
  setItems(items) { this.items = items; this.index = clamp(this.index, 0, Math.max(0, items.length - 1)); this.fixScroll(); }
  get current() { return this.items[this.index]; }
  fixScroll() {
    const row = Math.floor(this.index / this.cols);
    if (row < this.scroll) this.scroll = row;
    if (row >= this.scroll + this.rows) this.scroll = row - this.rows + 1;
    this.scroll = Math.max(0, this.scroll);
  }
  /** Devuelve 'confirm' | 'cancel' | 'move' | null */
  update() {
    const n = this.items.length;
    if (!n) { if (input.pressed('cancel')) { input.consume('cancel'); sfx('cancel'); return 'cancel'; } return null; }
    const old = this.index;
    if (input.repeat('down')) {
      if (this.index + this.cols < n) this.index += this.cols;
      else if (this.wrap && input.pressed('down')) this.index = this.index % this.cols;
    }
    if (input.repeat('up')) {
      if (this.index - this.cols >= 0) this.index -= this.cols;
      else if (this.wrap && input.pressed('up')) {
        const lastRow = Math.floor((n - 1) / this.cols);
        this.index = Math.min(n - 1, lastRow * this.cols + (this.index % this.cols));
      }
    }
    if (this.cols > 1) {
      if (input.repeat('right') && this.index % this.cols < this.cols - 1 && this.index + 1 < n) this.index++;
      if (input.repeat('left') && this.index % this.cols > 0) this.index--;
    }
    // Página arriba/abajo con Q/E en listas largas
    if (input.repeat('next')) this.index = Math.min(n - 1, this.index + this.rows * this.cols);
    if (input.repeat('prev')) this.index = Math.max(0, this.index - this.rows * this.cols);
    if (this.index !== old) { sfx('cursor'); this.fixScroll(); return 'move'; }
    if (input.pressed('confirm')) {
      input.consume('confirm');
      const it = this.items[this.index];
      if (it && it.enabled === false) { sfx('buzzer'); return null; }
      sfx('confirm');
      return 'confirm';
    }
    if (input.pressed('cancel')) { input.consume('cancel'); sfx('cancel'); return 'cancel'; }
    return null;
  }
  render(ctx, x, y, w, { rowH = 12, active = true, cursor = true } = {}) {
    const colW = Math.floor(w / this.cols);
    const start = this.scroll * this.cols;
    const end = Math.min(this.items.length, start + this.rows * this.cols);
    for (let i = start; i < end; i++) {
      const it = this.items[i];
      const r = Math.floor((i - start) / this.cols), c = (i - start) % this.cols;
      const ix = x + c * colW, iy = y + r * rowH;
      const col = it.enabled === false ? '#6f7290' : (it.color || COLORS.w);
      drawText(ctx, it.label, ix + 12, iy, { color: col });
      if (it.right !== undefined) drawText(ctx, String(it.right), ix + colW - 6, iy, { color: it.enabled === false ? '#6f7290' : (it.rightColor || COLORS.w), align: 'right' });
    }
    if (cursor && this.items.length && this.index >= start && this.index < end) {
      const r = Math.floor((this.index - start) / this.cols), c = (this.index - start) % this.cols;
      drawCursor(ctx, x + c * colW + 1, y + r * rowH, undefined, !active);
    }
    // indicadores de desplazamiento
    const totalRows = Math.ceil(this.items.length / this.cols);
    if (this.scroll > 0) tri(ctx, x + w - 8, y - 5, true);
    if (this.scroll + this.rows < totalRows) tri(ctx, x + w - 8, y + this.rows * rowH - 2, false);
  }
}

function tri(ctx, x, y, up) {
  const bob = Math.round(Math.sin(performance.now() / 160));
  ctx.fillStyle = COLORS.g;
  for (let i = 0; i < 3; i++) ctx.fillRect(x - i, y + (up ? i : 2 - i) + bob, 1 + i * 2, 1);
}

export { LINE_H };
