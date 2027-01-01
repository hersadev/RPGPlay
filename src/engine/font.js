// Fuente bitmap propia, diseñada a mano para 320x180: mayúsculas de 7 px,
// minúsculas de 5 px con ascendentes/descendentes, y soporte completo del español.
import { makeCanvas, ctx2d } from './gfx.js';

const G = {
  A: [0, '.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: [0, '####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: [0, '.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: [0, '####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: [0, '#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: [0, '#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: [0, '.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: [0, '#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: [0, '###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  J: [0, '..##', '...#', '...#', '...#', '#..#', '#..#', '.##.'],
  K: [0, '#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: [0, '#...', '#...', '#...', '#...', '#...', '#...', '####'],
  M: [0, '#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: [0, '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: [0, '.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: [0, '####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: [0, '.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: [0, '####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: [0, '.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: [0, '#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: [0, '#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: [0, '#...#', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  W: [0, '#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: [0, '#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: [0, '#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: [0, '#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],

  a: [2, '.##.', '...#', '.###', '#..#', '.###'],
  b: [0, '#...', '#...', '###.', '#..#', '#..#', '#..#', '###.'],
  c: [2, '.###', '#...', '#...', '#...', '.###'],
  d: [0, '...#', '...#', '.###', '#..#', '#..#', '#..#', '.###'],
  e: [2, '.##.', '#..#', '####', '#...', '.###'],
  f: [0, '..##', '.#..', '####', '.#..', '.#..', '.#..', '.#..'],
  g: [2, '.###', '#..#', '#..#', '#..#', '.###', '...#', '###.'],
  h: [0, '#...', '#...', '###.', '#..#', '#..#', '#..#', '#..#'],
  i: [0, '#', '.', '#', '#', '#', '#', '#'],
  j: [0, '..#', '...', '..#', '..#', '..#', '..#', '..#', '#.#', '.#.'],
  k: [0, '#...', '#...', '#..#', '#.#.', '##..', '#.#.', '#..#'],
  l: [0, '#.', '#.', '#.', '#.', '#.', '#.', '.#'],
  m: [2, '##.#.', '#.#.#', '#.#.#', '#.#.#', '#.#.#'],
  n: [2, '###.', '#..#', '#..#', '#..#', '#..#'],
  o: [2, '.##.', '#..#', '#..#', '#..#', '.##.'],
  p: [2, '###.', '#..#', '#..#', '#..#', '###.', '#...', '#...'],
  q: [2, '.###', '#..#', '#..#', '#..#', '.###', '...#', '...#'],
  r: [2, '#.##', '##..', '#...', '#...', '#...'],
  s: [2, '.###', '#...', '.##.', '...#', '###.'],
  t: [0, '.#..', '.#..', '####', '.#..', '.#..', '.#..', '..##'],
  u: [2, '#..#', '#..#', '#..#', '#..#', '.###'],
  v: [2, '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  w: [2, '#...#', '#...#', '#.#.#', '#.#.#', '.#.#.'],
  x: [2, '#..#', '#..#', '.##.', '#..#', '#..#'],
  y: [2, '#..#', '#..#', '#..#', '#..#', '.###', '...#', '.##.'],
  z: [2, '####', '..#.', '.#..', '#...', '####'],

  0: [0, '.##.', '#..#', '#.##', '##.#', '#..#', '#..#', '.##.'],
  1: [0, '.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
  2: [0, '.##.', '#..#', '...#', '..#.', '.#..', '#...', '####'],
  3: [0, '###.', '...#', '...#', '.##.', '...#', '...#', '###.'],
  4: [0, '#..#', '#..#', '#..#', '####', '...#', '...#', '...#'],
  5: [0, '####', '#...', '#...', '###.', '...#', '...#', '###.'],
  6: [0, '.##.', '#...', '#...', '###.', '#..#', '#..#', '.##.'],
  7: [0, '####', '...#', '...#', '..#.', '.#..', '.#..', '.#..'],
  8: [0, '.##.', '#..#', '#..#', '.##.', '#..#', '#..#', '.##.'],
  9: [0, '.##.', '#..#', '#..#', '.###', '...#', '...#', '.##.'],

  '.': [6, '#'],
  ',': [6, '.#', '#.'],
  ':': [3, '#', '.', '.', '#'],
  ';': [3, '.#', '..', '..', '.#', '#.'],
  '!': [0, '#', '#', '#', '#', '#', '.', '#'],
  '¡': [2, '#', '.', '#', '#', '#', '#', '#'],
  '?': [0, '.##.', '#..#', '...#', '..#.', '.#..', '....', '.#..'],
  '¿': [2, '..#.', '....', '..#.', '.#..', '#...', '#..#', '.##.'],
  '-': [4, '###'],
  '—': [4, '#####'],
  '+': [2, '.#.', '.#.', '###', '.#.', '.#.'],
  '/': [0, '...#', '...#', '..#.', '.##.', '.#..', '#...', '#...'],
  '(': [0, '.#', '#.', '#.', '#.', '#.', '#.', '.#'],
  ')': [0, '#.', '.#', '.#', '.#', '.#', '.#', '#.'],
  "'": [0, '#', '#'],
  '"': [0, '#.#', '#.#'],
  '«': [2, '.#.#', '#.#.', '.#.#'],
  '»': [2, '#.#.', '.#.#', '#.#.'],
  '%': [1, '#..#', '...#', '..#.', '.#..', '#..#'],
  '*': [1, '#.#', '.#.', '#.#'],
  '=': [3, '###', '...', '###'],
  '>': [1, '#..', '.#.', '..#', '.#.', '#..'],
  '<': [1, '..#', '.#.', '#..', '.#.', '..#'],
  '×': [3, '#.#', '.#.', '#.#'],
  '_': [8, '####'],
  '·': [3, '#'],
  '#': [1, '.#.#.', '#####', '.#.#.', '#####', '.#.#.'],
  // Iconos (caracteres privados): corazón, estrella, gota, flecha arriba/abajo, moneda.
  '♥': [1, '.#.#.', '#####', '#####', '.###.', '..#..'],
  '★': [1, '..#..', '#####', '.###.', '.#.#.'],
  '↑': [1, '..#..', '.###.', '#.#.#', '..#..', '..#..'],
  '↓': [1, '..#..', '..#..', '#.#.#', '.###.', '..#..'],
  '▸': [1, '#..', '##.', '###', '##.', '#..'],
  '●': [2, '.##.', '####', '####', '.##.'],
  '▲': [2, '..#..', '.###.', '#####'],
  '▼': [2, '#####', '.###.', '..#..'],
  // estados alterados: gota de veneno, zeta de sueño, escudo de protección
  '♦': [1, '..#..', '.###.', '#####', '#####', '.###.'],
  'ᶻ': [1, '####', '..#.', '.#..', '####'],
  '◆': [1, '#####', '#####', '#####', '.###.', '..#..'],
};

// Diacríticos generados a partir de las letras base.
function accented(base, marks) {
  const [y, ...rows] = G[base];
  const w = rows[0].length;
  const pad = (s) => s.padEnd(w, '.').slice(0, w);
  if (y >= 2) {
    // minúsculas: el acento ocupa las filas 0-1
    const filler = [];
    for (let i = marks.length; i < y; i++) filler.push('.'.repeat(w));
    return [y - marks.length - filler.length, ...marks.map(pad), ...filler, ...rows];
  }
  return [-marks.length, ...marks.map(pad), ...rows];
}
const ACUTE4 = ['..#.', '.#..'], ACUTE5 = ['...#.', '..#..'];
Object.assign(G, {
  á: accented('a', ACUTE4), é: accented('e', ACUTE4), ó: accented('o', ACUTE4), ú: accented('u', ACUTE4),
  í: [0, '.#', '#.', '#.', '#.', '#.', '#.', '#.'],
  ñ: [0, '.#.#', '#.#.', '###.', '#..#', '#..#', '#..#', '#..#'],
  ü: [1, '#..#', '#..#', '#..#', '#..#', '#..#', '.###'],
  Á: accented('A', ACUTE5), É: accented('E', ACUTE5), Ó: accented('O', ACUTE5), Ú: accented('U', ACUTE5),
  Í: accented('I', ['..#', '.#.']),
  Ñ: accented('N', ['.##.#', '#..#.']),
});

export const LINE_H = 11;
const CELL_W = 6, CELL_H = 13, TOP = 2; // TOP: margen para acentos en mayúsculas
const SPACE_W = 3;

const glyphs = new Map();
let atlas = null;

function build() {
  const chars = Object.keys(G);
  const cols = 16;
  atlas = makeCanvas(cols * CELL_W, Math.ceil(chars.length / cols) * CELL_H);
  const g = ctx2d(atlas);
  g.fillStyle = '#fff';
  chars.forEach((ch, i) => {
    const [y, ...rows] = G[ch];
    const ox = (i % cols) * CELL_W, oy = Math.floor(i / cols) * CELL_H;
    let w = 0;
    rows.forEach((row, ry) => {
      w = Math.max(w, row.length);
      for (let rx = 0; rx < row.length; rx++) if (row[rx] === '#') g.fillRect(ox + rx, oy + TOP + y + ry, 1, 1);
    });
    glyphs.set(ch, { sx: ox, sy: oy, w });
  });
}

const tinted = new Map();
function atlasFor(color) {
  let c = tinted.get(color);
  if (!c) {
    if (!atlas) build();
    c = makeCanvas(atlas.width, atlas.height);
    const g = ctx2d(c);
    g.drawImage(atlas, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    tinted.set(color, c);
  }
  return c;
}

export const COLORS = {
  w: '#f4f0e6', g: '#ffd56b', r: '#ff7a6b', b: '#7fd3ff', v: '#8dffa6', p: '#d6a6ff',
  d: '#8f93ad', o: '#ffa64d', k: '#141020',
};
const SHADOW = '#0b0a14';

/** Convierte un texto con códigos {g} {r} {/} en una lista de [carácter, color]. */
export function tokenize(text, base = COLORS.w) {
  const out = [];
  let color = base;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '{') {
      const j = text.indexOf('}', i);
      if (j > i) {
        const code = text.slice(i + 1, j);
        color = code === '/' ? base : (COLORS[code] || base);
        i = j;
        continue;
      }
    }
    out.push([ch, color]);
  }
  return out;
}

function charW(ch) {
  if (ch === ' ') return SPACE_W;
  if (!atlas) build();
  const gl = glyphs.get(ch) || glyphs.get('?');
  return gl.w + 1;
}

export function measure(text) {
  let w = 0;
  for (const [ch] of tokenize(text)) w += charW(ch);
  return Math.max(0, w - 1);
}

/** Dibuja texto. opts: color, shadow (true/false/color), align ('left'|'center'|'right'), max (nº de caracteres visibles), scale. */
export function drawText(ctx, text, x, y, opts = {}) {
  if (!atlas) build();
  const base = opts.color || COLORS.w;
  const toks = tokenize(String(text), base);
  const scale = opts.scale || 1;
  let width = 0;
  for (const [ch] of toks) width += charW(ch);
  width = Math.max(0, width - 1) * scale;
  if (opts.align === 'center') x -= Math.floor(width / 2);
  else if (opts.align === 'right') x -= width;
  x = Math.round(x); y = Math.round(y);
  const max = opts.max ?? Infinity;
  const shadow = opts.shadow === undefined ? true : opts.shadow;
  const pass = (dx, dy, forceColor) => {
    let cx = x, n = 0;
    for (const [ch, col] of toks) {
      if (n++ >= max) break;
      if (ch !== ' ') {
        const gl = glyphs.get(ch) || glyphs.get('?');
        const src = atlasFor(forceColor || col);
        ctx.drawImage(src, gl.sx, gl.sy, gl.w, CELL_H, cx + dx * scale, y - TOP * scale + dy * scale, gl.w * scale, CELL_H * scale);
      }
      cx += charW(ch) * scale;
    }
  };
  if (shadow) pass(1, 1, typeof shadow === 'string' ? shadow : SHADOW);
  pass(0, 0, null);
  return width;
}

/** Texto con contorno de 1 px en las 8 direcciones (números de daño, títulos). */
export function drawOutlined(ctx, text, x, y, color, outline = '#0b0a14', scale = 1, align = 'center') {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    drawText(ctx, text, x + dx, y + dy, { color: outline, shadow: false, scale, align });
  }
  drawText(ctx, text, x, y, { color, shadow: false, scale, align });
}

/** Ajusta un texto a un ancho máximo en píxeles. Respeta saltos de línea explícitos. */
export function wrap(text, maxW) {
  const lines = [];
  let carry = '';
  const push = (l) => {
    lines.push(carry + l);
    // El color activo al final de la línea continúa en la siguiente.
    const codes = (carry + l).match(/\{[^}]*\}/g);
    const last = codes ? codes[codes.length - 1] : '';
    carry = last && last !== '{/}' ? last : '';
  };
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (measure(carry + test) > maxW && line) { push(line); line = word; }
      else line = test;
    }
    push(line);
  }
  return lines;
}

/** Número de caracteres visibles (sin códigos de color). */
export function visibleLength(text) { return tokenize(text).length; }
