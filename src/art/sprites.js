// Sprites de personajes (16x24) compuestos por capas: cabeza + cuerpo + piernas,
// y enemigos dibujados de forma procedural con contorno automático.
import { makeCanvas, ctx2d, drawGrid, flipH, outline, paint, silhouette } from '../engine/gfx.js';

const K = '#1a1222';

// ------------------------------------------------------------------ Cabezas (filas 0-12+)
const HEADS = {
  spiky: {
    down: [
      '................',
      '.....kkkkkk.....',
      '...kkhhhhhhkk...',
      '..khhhhhllhhhk..',
      '.khhhhhhhlhhhhk.',
      '.khhhhhhhhhhhhk.',
      '.khHhhhhhhhhHhk.',
      '.kHhhshhhhshhHk.',
      '.kHssssssssssHk.',
      '..kssessssessk..',
      '..kssessssessk..',
      '..kSssssssssSk..',
      '...kkSssssSkk...',
    ],
    side: [
      '................',
      '.....kkkkk......',
      '...kkhhhhhkk....',
      '..khhhhhhllhk...',
      '.khhhhhhhhlhhk..',
      '.khhhhhhhhhhhhk.',
      '.kshhhhhhhHhhhk.',
      '.kssshhhhhHhhhk.',
      '.kssssshhHhhhHk.',
      '.ksesssshHhhhk..',
      '.ksesssSShhhk...',
      '.kssssssShhk....',
      '..kkSsssSkk.....',
    ],
  },
  witch: {
    down: [
      '........kk......',
      '.......kak......',
      '......kaaAk.....',
      '.....kaaaaAk....',
      '....kaaaaaaAk...',
      '...kaaaaaaaaAk..',
      '..kgggggggggggk.',
      'kaaaaaaaaaaaaaAk',
      '.kkhhhhhhhhhhkk.',
      '.khssssssssshhk.',
      '.khssessssesshk.',
      '.khssessssesshk.',
      '.khhSssssssShhk.',
    ],
    side: [
      '..........kk....',
      '.........kak....',
      '.......kkaAk....',
      '......kaaaAk....',
      '.....kaaaaaAk...',
      '....kaaaaaaaAk..',
      '...kggggggggggk.',
      'kaaaaaaaaaaaaaAk',
      '.kksshhhhhhhhkk.',
      '.ksssshhhhHhhhk.',
      '.ksesssshhHhhhk.',
      '.ksesssShhHhhhk.',
      '..kSsssShhhHhhk.',
      '.........khHhk..',
      '..........khHk..',
      '..........khk...',
    ],
    up: [
      '......kk........',
      '......kak.......',
      '.....kAaak......',
      '....kAaaaak.....',
      '...kAaaaaaak....',
      '..kAaaaaaaaak...',
      '.kgggggggggggk..',
      'kAaaaaaaaaaaaaak',
      '.kkhhhhhhhhhhkk.',
      '.khhhhhhhhhhhhk.',
      '.khhhHhhhhHhhhk.',
      '.khhhHhhhhHhhhk.',
      '.khhhhHhhHhhhhk.',
      '......khHk......',
      '......khHk......',
      '.......kk.......',
    ],
  },
  monk: {
    down: [
      '................',
      '.....kkkkkk.....',
      '...kksssswskk...',
      '..ksssssswwssk..',
      '.kssssssssssssk.',
      '.kSssssssssssSk.',
      '.kSHHHssssHHHSk.',
      '.kSsessssssesSk.',
      '.kSsessssssesSk.',
      '.kShhssSSsshhSk.',
      '.khhhhhhhhhhhhk.',
      '..khhhhkkhhhhk..',
      '...khhhhhhhhk...',
    ],
    side: [
      '................',
      '.....kkkkk......',
      '...kkssswsk.....',
      '..ksssssswssk...',
      '.kssssssssssssk.',
      '.ksssssssssSSSk.',
      '.kHHHssssssSSSk.',
      '.ksessssssssSSk.',
      '.ksesssssSssSSk.',
      'khhhssssssssSk..',
      '.khhhhhhhssSk...',
      '.khhhhhhhSSk....',
      '..khhhhhhkk.....',
    ],
    up: [
      '................',
      '.....kkkkkk.....',
      '...kksssssskk...',
      '..ksssssswssssk.',
      '.kssssssswwsssk.',
      '.kSssssssssssSk.',
      '.kSssssssssssSk.',
      '.kSssssssssssSk.',
      '.kSSssssssssSSk.',
      '.khSssssssssShk.',
      '.khhSssssssShhk.',
      '..khhSSSSSShhk..',
      '...kkSssssSkk...',
    ],
  },
  long: {
    down: [
      '................',
      '.....kkkkkk.....',
      '...kkhhhhhhkk...',
      '..khhhhhllhhhk..',
      '.khhhhhhhhlhhhk.',
      '.khhhhhkkhhhhhk.',
      '.khhhhkssshhhhk.',
      '.khhhssssssshhk.',
      '.khhssssssssshk.',
      '.khssessssesshk.',
      '.khssessssesshk.',
      '.khhSssssssShhk.',
      '.khhkkSssSkkhhk.',
      '.khk........khk.',
      '..k..........k..',
    ],
    side: [
      '................',
      '.....kkkkk......',
      '...kkhhhhhkk....',
      '..khhhhhhllhk...',
      '.khhhhhhhhlhhk..',
      '.khhhhhhhhhhhhk.',
      '.kshhhhhhhHhhhk.',
      '.ksssshhhhHhhhk.',
      '.ksssssshHhhhhk.',
      '.ksesssshHhhhhk.',
      '.ksesssSShhhhhk.',
      '.kssssssShhhhhk.',
      '..kkSsssShhhhk..',
      '........khhhk...',
      '.........kkk....',
    ],
  },
  elder: {
    down: [
      '................',
      '.....kkkkkk.....',
      '...kkssswsskk...',
      '..ksssssswsssk..',
      '.khssssssssssHk.',
      '.khhsssssssshHk.',
      '.khhwwwssswwwhk.',
      '.khssessssessHk.',
      '.khssessssessHk.',
      '..kssssSSssssk..',
      '..kswwwwwwwwsk..',
      '..kSwwwkkwwwSk..',
      '...kkSwwwwSkk...',
    ],
    side: [
      '................',
      '.....kkkkk......',
      '...kkssswskk....',
      '..ksssssswssk...',
      '.kssssssssshhk..',
      '.ksssssssshhhhk.',
      '.kwwwssssshhhhk.',
      '.ksesssssshhhhk.',
      '.ksesssSssshhhk.',
      'kssssssssSshhk..',
      '.kwwwwwssShhk...',
      '.kwwwwwsSSkk....',
      '..kkwwwwkk......',
    ],
  },
  bun: {
    down: [
      '......kkkk......',
      '.....khhhhk.....',
      '...kkkhhhhkkk...',
      '..khhhhhhhlhhk..',
      '.khhhhhhhhhlhhk.',
      '.khhhhhhhhhhhhk.',
      '.khhhHhhhhHhhhk.',
      '.khhsssssssshhk.',
      '.khssssssssssHk.',
      '..kssessssessk..',
      '..kssessssessk..',
      '..kSssSSSSssSk..',
      '...kkSssssSkk...',
    ],
    side: [
      '..........kkk...',
      '.........khhhk..',
      '...kkkkk.khhhk..',
      '..khhhhhkkhhk...',
      '.khhhhhhhhlhhk..',
      '.khhhhhhhhhhhhk.',
      '.kshhhhhhhHhhhk.',
      '.kssshhhhhHhhhk.',
      '.kssssshhHhhhHk.',
      '.ksesssshHhhhk..',
      '.ksesssSShhhk...',
      '.kssSSSsShhk....',
      '..kkSsssSkk.....',
    ],
  },
  helm: {
    down: [
      '.......kk.......',
      '......kaak......',
      '....kkmmmmkk....',
      '...kmmmmmmlmk...',
      '..kmmmmmmmmlmk..',
      '..kmmmmmmmmmmk..',
      '.kMmmmmmmmmmmMk.',
      '.kMMMMMMMMMMMMk.',
      '.kMssssssssssMk.',
      '..kssessssessk..',
      '..kssessssessk..',
      '..kSssssssssSk..',
      '...kkSssssSkk...',
    ],
    side: [
      '......kk........',
      '.....kaak.......',
      '...kkmmmmkk.....',
      '..kmmmmmmlmk....',
      '.kmmmmmmmmlmk...',
      '.kmmmmmmmmmmmk..',
      '.kmmmmmmmmmmMk..',
      'kMMMMMMMMMMMMk..',
      '.kssssMmmmmMk...',
      '.ksesssMmmmMk...',
      '.ksesssSSMMk....',
      '.kssssssSkk.....',
      '..kkSsssSk......',
    ],
  },
};

// ------------------------------------------------------------------ Cuerpos (filas 13-19)
const BODIES = {
  tunic: {
    down: [
      '....kaaaaaak....',
      '...kcAaaaaAck...',
      '..kCcccaacccCk..',
      '..kCccccacccCk..',
      '..ksCAAAAAACsk..',
      '..kkCccccccCkk..',
      '...kCccccccCk...',
    ],
    up: [
      '....kaaaaaak....',
      '...kcaaaaaack...',
      '..kCcccaacccCk..',
      '..kCcccaacccCk..',
      '..ksCAAAAAACsk..',
      '..kkCccccccCkk..',
      '...kCccccccCk...',
    ],
    side: [
      '....kaaaaak.....',
      '....kcaaAcck....',
      '....kccCccck....',
      '....kccCccck....',
      '....kAsAAAAk....',
      '....kcccccck....',
      '....kCccccCk....',
    ],
    attack: [
      '....kaaaaak.....',
      '....kcaaAcck....',
      '.kCCCcccccck....',
      'ksskkcccccck....',
      '.kk.kAAAAAAk....',
      '....kcccccck....',
      '....kCccccCk....',
    ],
  },
  heavy: {
    down: [
      '..kkcccccccckk..',
      '.kcccaccccaccck.',
      '.kCccaccccaccCk.',
      '.kCccaccccaccCk.',
      '.kssCggggggCssk.',
      '..kkCccccccCkk..',
      '...kCccccccCk...',
    ],
    up: [
      '..kkcccccccckk..',
      '.kccccaccacccck.',
      '.kCccccaacccCck.',
      '.kCccccaaccccCk.',
      '.kssCggggggCssk.',
      '..kkCccccccCkk..',
      '...kCccccccCk...',
    ],
    side: [
      '...kkccccccck...',
      '..kcccaccccck...',
      '..kcccaCCcccck..',
      '..kcccaCCcccck..',
      '..kggggsSggggk..',
      '...kcccccccck...',
      '...kCccccccCk...',
    ],
    attack: [
      '...kkccccccck...',
      '..kcccaccccck...',
      'kCCCCcacccccck..',
      'kssSkcacccccck..',
      '.kk.kgggggggk...',
      '...kcccccccck...',
      '...kCccccccCk...',
    ],
  },
};

// Túnica larga: cubre de la fila 13 a la 23 (incluye el bajo y los pies).
const ROBE = {
  down: [
    '.....kcggck.....',
    '....kcccccck....',
    '...kCccgcccCk...',
    '..kCcccgccccCk..',
    '..ksCccgcccCsk..',
    '...kAAAAAAAAk...',
    '...kccccgccck...',
    '...kCcccgcccCk..',
    '..kCccccgcccCk..',
    '..kCCCCCCCCCCk..',
  ],
  up: [
    '.....kcccck.....',
    '....kcccccck....',
    '...kCcccccccCk..',
    '..kCccccccccCk..',
    '..ksCcccccccsk..',
    '...kAAAAAAAAk...',
    '...kccccccccck..',
    '...kCcccccccCk..',
    '..kCcccccccccCk.',
    '..kCCCCCCCCCCk..',
  ],
  side: [
    '....kcggck......',
    '....kccccck.....',
    '...kccCcccck....',
    '...kccCccccck...',
    '...kcsAAAAAck...',
    '...kAAAAAAAk....',
    '...kcccgccck....',
    '..kCcccgcccck...',
    '..kCcccgccccck..',
    '..kCCCCCCCCCCk..',
  ],
  attack: [
    '....kcggck......',
    '....kccccck.....',
    '.kCCCcCcccck....',
    'ksskkcCccccck...',
    '.kk.kcAAAAAck...',
    '...kAAAAAAAk....',
    '...kcccgccck....',
    '..kCcccgcccck...',
    '..kCcccgccccck..',
    '..kCCCCCCCCCCk..',
  ],
  feet: {
    down: ['....kbbk.kbbk...', '...kbbk...kbk...', '....kbk...kbbk..'],
    up: ['....kbbk.kbbk...', '...kbbk...kbk...', '....kbk...kbbk..'],
    side: ['....kbbbbk......', '...kbbk.kbbk....', '....kbbkbbk.....'],
  },
};

// ------------------------------------------------------------------ Piernas (filas 20-23)
const LEGS = {
  down: [
    ['....kppkkppk....', '....kppkkppk....', '...kbbbkkbbbk...', '...kkkk..kkkk...'],
    ['....kppkkppk....', '...kbbbkkppk....', '...kkkk.kbbbk...', '.........kkkk...'],
    ['....kppkkppk....', '....kppkkbbbk...', '...kbbbk.kkkk...', '...kkkk.........'],
  ],
  side: [
    ['.....kppppk.....', '.....kppppk.....', '....kbbbbbk.....', '....kkkkkk......'],
    ['....kppkppk.....', '...kppk.kppk....', '..kbbbk..kbbk...', '..kkkk....kkk...'],
    ['....kpppppk.....', '....kppkppk.....', '...kbbkkbbk.....', '...kkk.kkkk.....'],
  ],
};

function deriveUp(rows) {
  // Vista de espaldas: la cara se convierte en pelo (salvo el cuello).
  return rows.map((r, i) => (i < 12 ? r.replace(/[se]/g, 'h').replace(/S/g, 'H') : r));
}

// ------------------------------------------------------------------ Apariencias
const SKIN = { s: '#f3c7a0', S: '#c98d6b', e: '#2a1a2e', w: '#ffffff' };

export const LOOKS = {
  aren: { head: 'spiky', body: 'tunic', pal: { h: '#b4562e', H: '#7d3420', l: '#e08a4c', c: '#2f6f7a', C: '#1f4a55', a: '#f09a3a', A: '#b8641e', p: '#4a3b5c', b: '#6b4426' } },
  mirel: { head: 'witch', body: 'robe', pal: { h: '#4b2f6b', H: '#2e1b47', l: '#7552a0', a: '#7a2438', A: '#4d1424', g: '#e2b04a', c: '#b23a3a', C: '#7a2430', b: '#4a2c1c' } },
  bram: { head: 'monk', body: 'heavy', pal: { h: '#6b4a2e', H: '#4a3020', c: '#7d7f8f', C: '#545668', a: '#7a5232', g: '#d9b36a', p: '#4d4a44', b: '#3d2c22' } },
  nara: { head: 'bun', body: 'robe', pal: { h: '#c9c6cf', H: '#8f8a99', l: '#f0eef5', c: '#6c7d4e', C: '#4a5836', g: '#d8c9a0', A: '#8a6a4a', a: '#8a6a4a', b: '#3d2c22' } },
  teodoro: { head: 'elder', body: 'tunic', pal: { h: '#e7e4ea', H: '#a9a4b2', w: '#f4f2f6', c: '#34507a', C: '#223656', a: '#d8c9a0', A: '#a59673', p: '#3f3a4f', b: '#4a3020' } },
  guard: { head: 'helm', body: 'tunic', pal: { m: '#a9b0bd', M: '#6b7280', l: '#e3e8ef', a: '#b33a3a', A: '#7a2626', c: '#5b4a8a', C: '#3d3263', p: '#3b3548', b: '#3a2a20' } },
  villager: { head: 'spiky', body: 'tunic', pal: { h: '#4a3426', H: '#2e2018', l: '#6e4e38', c: '#8a6d3b', C: '#5d4826', a: '#d9c9a5', A: '#a8966f', p: '#3f4a5c', b: '#4a3020' } },
  woman: { head: 'long', body: 'robe', pal: { h: '#d9a441', H: '#a3742a', l: '#f2cc6e', c: '#3f7a6a', C: '#2a5448', g: '#e8dcc0', a: '#e8dcc0', A: '#b5a88a', b: '#4a2c1c' } },
  merchant: { head: 'bun', body: 'tunic', pal: { h: '#6b3a24', H: '#45241a', l: '#8f5338', c: '#9a4a2a', C: '#6b2f1a', a: '#e8d9a6', A: '#b0a070', p: '#3a3046', b: '#3d2c22' } },
  innkeeper: { head: 'long', body: 'robe', pal: { h: '#8a3a2a', H: '#5d2418', l: '#b2583e', c: '#5d6fa8', C: '#3e4c7d', g: '#f0e6d0', a: '#f0e6d0', A: '#bfb49b', b: '#4a2c1c' } },
  fisher: { head: 'elder', body: 'tunic', pal: { h: '#bfb8a8', H: '#857f72', w: '#e6e0d2', c: '#4a6b7d', C: '#2f4755', a: '#c9a86b', A: '#8f7547', p: '#3b3548', b: '#2e2a26' } },
  kid: { head: 'spiky', body: 'tunic', pal: { h: '#e0c05a', H: '#a8862e', l: '#fff0a0', c: '#b5524a', C: '#7d3530', a: '#f2e2c0', A: '#c4b08a', p: '#46516b', b: '#4a3020' } },
  gil: { head: 'monk', body: 'tunic', pal: { h: '#3a2a20', H: '#241810', c: '#5d7a3a', C: '#3e5426', a: '#c9a86b', A: '#8f7547', p: '#3f3a2f', b: '#2e2a26' } },
};

const cache = new Map();

/** Fotogramas de un personaje: { down:[3], up:[3], side:[3], left/right, attack, ko }. */
export function charSprites(lookId) {
  if (cache.has(lookId)) return cache.get(lookId);
  const look = LOOKS[lookId];
  const pal = { k: K, ...SKIN, ...look.pal };
  const head = HEADS[look.head];
  const heads = { down: head.down, side: head.side, up: head.up || deriveUp(head.down) };
  const isRobe = look.body === 'robe';
  const body = isRobe ? ROBE : BODIES[look.body];

  const frame = (dir, legIdx, pose) => {
    const c = makeCanvas(16, 24), g = ctx2d(c);
    const bdir = dir === 'up' ? 'up' : dir;
    const bodyRows = pose === 'attack' ? body.attack : body[bdir];
    if (isRobe) {
      drawGrid(g, bodyRows, pal, 0, 13);
      drawGrid(g, [ROBE.feet[dir === 'side' ? 'side' : 'down'][legIdx]], pal, 0, 23);
    } else {
      drawGrid(g, LEGS[dir === 'side' ? 'side' : 'down'][legIdx], pal, 0, 20);
      drawGrid(g, bodyRows, pal, 0, 13);
    }
    drawGrid(g, heads[dir], pal, 0, 0);
    return c;
  };

  const set = {};
  for (const dir of ['down', 'up', 'side']) set[dir] = [0, 1, 2].map((i) => frame(dir, i));
  set.left = set.side;
  set.right = set.side.map(flipH);
  set.attack = frame('side', 1, 'attack');
  set.ko = koFrame(set.side[0]);
  set.white = set.side.map((f) => silhouette(f, '#ffffff'));
  cache.set(lookId, set);
  return set;
}

function koFrame(src) {
  // Tumbado de lado (90°), con la cabeza hacia la izquierda.
  const c = makeCanvas(24, 16), g = ctx2d(c);
  g.translate(12, 8);
  g.rotate(-Math.PI / 2);
  g.drawImage(src, -8, -12);
  return c;
}

/** Fotograma de animación de caminar: 0,1,0,2 */
export const WALK_SEQ = [0, 1, 0, 2];

// ------------------------------------------------------------------ Armas (para combate)
const WEAPON_GRIDS = {
  sword: { rows: ['..k..', '.kwk.', '.kmk.', '.kmk.', '.kmk.', '.kmk.', '.kmk.', 'kgggk', '..a..', '..a..', '..k..'],
    pal: { k: K, w: '#ffffff', m: '#c9d2e0', g: '#e2b04a', a: '#6b4426' } },
  fsword: { rows: ['..k..', '.kyk.', '.kok.', '.kok.', '.kmk.', '.kmk.', '.kmk.', 'kgggk', '..a..', '..a..', '..k..'],
    pal: { k: K, y: '#fff2a0', o: '#ff9a3a', m: '#e0c2a8', g: '#e2b04a', a: '#6b4426' } },
  staff: { rows: ['.kk.', 'kwbk', 'kbbk', '.kk.', '.ak.', '.ak.', '.ak.', '.ak.', '.ak.', '.ak.', '.ak.', '.kk.'],
    pal: { k: K, w: '#e8f7ff', b: '#8fd0ff', a: '#8a5a32' } },
  mace: { rows: ['.k.k.', 'kmmmk', 'kmwmk', 'kmmmk', '.kak.', '..a..', '..a..', '..a..', '..a..', '..k..'],
    pal: { k: K, m: '#9aa3b3', w: '#e8eef7', a: '#6b4426' } },
};
const weaponCache = new Map();
export function weaponSprite(kind) {
  if (!weaponCache.has(kind)) {
    const w = WEAPON_GRIDS[kind];
    const c = makeCanvas(w.rows[0].length, w.rows.length);
    drawGrid(ctx2d(c), w.rows, w.pal);
    weaponCache.set(kind, c);
  }
  return weaponCache.get(kind);
}

/** Rotación por vecino más cercano: mantiene píxeles nítidos a cualquier ángulo. */
export function rotateNearest(src, angle) {
  const s = Math.ceil(Math.hypot(src.width, src.height)) + 2;
  const c = makeCanvas(s, s), g = ctx2d(c);
  const sg = ctx2d(src).getImageData(0, 0, src.width, src.height).data;
  const img = g.createImageData(s, s), d = img.data;
  const cos = Math.cos(-angle), sin = Math.sin(-angle);
  const cx = s / 2, cy = s / 2, sx0 = src.width / 2, sy0 = src.height / 2;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    const u = Math.floor(dx * cos - dy * sin + sx0), v = Math.floor(dx * sin + dy * cos + sy0);
    if (u < 0 || v < 0 || u >= src.width || v >= src.height) continue;
    const si = (v * src.width + u) * 4, di = (y * s + x) * 4;
    if (sg[si + 3] < 128) continue;
    d[di] = sg[si]; d[di + 1] = sg[si + 1]; d[di + 2] = sg[si + 2]; d[di + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ------------------------------------------------------------------ Criaturas del mapa
export function wispSprites(variant = 'shadow') {
  const key = 'wisp:' + variant;
  if (cache.has(key)) return cache.get(key);
  const pals = {
    shadow: ['#2a1840', '#4a2d6e', '#7a52b0', '#ff6b8a'],
    ghost: ['#1c3550', '#2f5f86', '#7fc2e8', '#e8fbff'],
  };
  const [d, m, l, eye] = pals[variant];
  const frames = [0, 1, 2, 3].map((f) => outline(paint(14, 16, (P) => {
    const sway = [0, 1, 0, -1][f];
    P.ell(7, 10, 5, 4, d);
    P.circ(7 + sway * 0.5, 7, 4, d);
    P.p(7 + sway, 1, d); P.r(6 + sway, 2, 3, 2, d);
    P.circ(6 + sway * 0.5, 7, 2, m);
    P.r(5, 9, 5, 2, m);
    P.p(5 + sway * 0.5, 5, l);
    // jirones inferiores
    for (let i = 0; i < 4; i++) P.p(3 + i * 3 + ((f + i) % 2), 14, d);
    P.r(4, 8, 2, 2, eye); P.r(8, 8, 2, 2, eye);
    P.p(4, 8, '#ffffff'); P.p(8, 8, '#ffffff');
  }), '#0d0816'));
  cache.set(key, frames);
  return frames;
}

export function catSprites() {
  if (cache.has('cat')) return cache.get('cat');
  const pal = { k: K, c: '#e09a4a', C: '#a8682a', w: '#f6efe0', e: '#3a5a2a', p: '#f0a0a0' };
  const side = [
    ['................', '..k.k...........', '.kckck..........', '.kcecck.........', '.kpwwck.....kk..', '..kwwkkkkkkkck..', '...kcccCccccck..', '...kcCcccCcck...', '...kck.kck.kk...', '...kk..kk.......'],
    ['................', '..k.k...........', '.kckck..........', '.kcecck.........', '.kpwwck......k..', '..kwwkkkkkkkkck.', '...kcccCccccck..', '...kcCcccCcck...', '..kck..kck.k....', '..kk....kk......'],
  ].map((rows) => { const c = makeCanvas(16, 16); drawGrid(ctx2d(c), rows, pal, 0, 6); return c; });
  const set = { left: side, right: side.map(flipH), down: side, up: side.map(flipH) };
  cache.set('cat', set);
  return set;
}

// ------------------------------------------------------------------ Enemigos de combate
// Cada enemigo devuelve una lista de fotogramas (animación en reposo). Miran a la derecha.
const ENEMY_ART = {
  slime(f) {
    const sq = [0, 1, 2, 1][f];
    return outline(paint(30, 24, (P) => {
      const cx = 15, base = 22, rx = 11 + sq, ry = 8 - sq;
      P.ell(cx, base - ry, rx, ry, '#3d2160');
      P.ell(cx - 1, base - ry - 1, rx - 2, ry - 2, '#5a3488');
      P.ell(cx - 3, base - ry - 3, rx - 6, ry - 4, '#7a4fb0');
      P.r(cx - 6, base - ry * 2 + 1, 3, 1, '#c8a8f0');
      P.p(cx - 7, base - ry * 2 + 2, '#c8a8f0');
      // ojos
      const ey = base - ry - 1;
      P.r(cx + 1, ey, 3, 3, '#1a0d2a'); P.r(cx + 6, ey, 3, 3, '#1a0d2a');
      P.r(cx + 2, ey, 2, 2, '#ff6b8a'); P.r(cx + 7, ey, 2, 2, '#ff6b8a');
      P.p(cx + 2, ey, '#fff'); P.p(cx + 7, ey, '#fff');
      P.r(cx + 3, ey + 4, 4, 1, '#1a0d2a');
      // goteo
      P.r(cx - 8, base - 1, 2, 2, '#3d2160');
    }), '#0f0718');
  },
  bat(f) {
    const up = f % 2 === 0;
    return outline(paint(30, 22, (P) => {
      const cy = 11 + (up ? -1 : 1);
      // alas
      const wing = (dir) => {
        for (let i = 0; i < 11; i++) {
          const h = up ? Math.round(7 - i * 0.6 - (i % 3 === 2 ? 2 : 0)) : Math.round(2 + i * 0.25 - (i % 3 === 2 ? 1 : 0));
          const x = 15 + dir * (3 + i);
          const y0 = up ? cy - h : cy - 1;
          P.r(x, y0, 1, Math.max(1, up ? h + 2 : h + 3), i % 3 === 2 ? '#3a3345' : '#4d4558');
        }
      };
      wing(-1); wing(1);
      P.circ(15, cy, 4, '#5d5468');
      P.circ(14, cy - 1, 2, '#7a7088');
      P.p(12, cy - 5, '#5d5468'); P.p(18, cy - 5, '#5d5468'); P.p(12, cy - 4, '#5d5468'); P.p(18, cy - 4, '#5d5468');
      P.p(14, cy, '#ffcf5a'); P.p(17, cy, '#ffcf5a');
      P.p(15, cy + 3, '#fff'); P.p(16, cy + 3, '#fff');
    }), '#100c16');
  },
  mushroom(f) {
    const b = [0, 0, 1, 1][f];
    return outline(paint(26, 28, (P) => {
      P.r(9, 15 + b, 9, 11 - b, '#e8d9c0');
      P.r(9, 15 + b, 3, 11 - b, '#c4b296');
      P.r(15, 18, 2, 2, '#2a1a2e'); P.r(11, 18, 2, 2, '#2a1a2e');
      P.r(12, 22, 4, 1, '#8a6a5a');
      P.ell(13, 10 + b, 12, 7, '#7a2d6b');
      P.ell(12, 8 + b, 10, 5, '#a8408f');
      P.ell(11, 7 + b, 6, 3, '#c25aa8');
      for (const [x, y, r] of [[6, 9, 2], [14, 5, 1], [19, 9, 2], [10, 12, 1]]) P.circ(x, y + b, r, '#f2e6ff');
      P.r(4, 15 + b, 18, 1, '#4d1a44');
      // esporas
      if (f >= 2) { P.p(3, 3, '#e0b0ff'); P.p(22, 2, '#e0b0ff'); }
    }), '#14081a');
  },
  wolf(f, alpha = false) {
    const br = [0, 1, 1, 0][f];
    const c1 = alpha ? '#2c2a3e' : '#3c3a52', c2 = alpha ? '#45405e' : '#56527a', c3 = alpha ? '#6a6390' : '#7a76a8';
    return outline(paint(38, 28, (P) => {
      // patas
      P.r(8, 19, 3, 7, c1); P.r(13, 19, 3, 7, c2); P.r(23, 19, 3, 7, c1); P.r(27, 19, 3, 7, c2);
      // cola
      P.r(2, 10, 3, 2, c2); P.r(1, 8, 3, 3, c2); P.p(0, 7, c3);
      // cuerpo
      P.ell(17, 15 - br, 12, 6, c1);
      P.ell(17, 13 - br, 10, 4, c2);
      P.r(10, 10 - br, 14, 2, c3);
      // cabeza
      P.circ(29, 11 - br, 5, c1);
      P.circ(29, 10 - br, 4, c2);
      P.r(32, 11 - br, 5, 4, c2);
      P.r(33, 14 - br, 4, 1, c1);
      P.p(36, 11 - br, '#120c18');
      // orejas
      P.r(26, 4 - br, 2, 3, c1); P.r(29, 4 - br, 2, 3, c1); P.p(26, 3 - br, c1); P.p(30, 3 - br, c1);
      // ojo y colmillo
      P.r(30, 9 - br, 2, 1, alpha ? '#ffef5a' : '#ff5a6b');
      P.p(34, 15 - br, '#ffffff');
      if (alpha) { P.r(14, 8 - br, 8, 1, '#a8a0d8'); P.r(16, 7 - br, 4, 1, '#a8a0d8'); }
    }), '#0d0a14');
  },
  alpha(f) {
    return ENEMY_ART.wolf(f, true);
  },
  armor(f) {
    const g = [0, 0, 1, 1][f];
    return outline(paint(30, 40, (P) => {
      const m1 = '#5d6474', m2 = '#8a93a6', m3 = '#c3cad8';
      // piernas
      P.r(9, 28, 4, 11, m1); P.r(16, 28, 4, 11, m1); P.r(8, 37, 6, 2, '#3a3f4b'); P.r(15, 37, 6, 2, '#3a3f4b');
      // torso
      P.r(7, 14, 15, 15, m1); P.r(8, 15, 13, 12, m2); P.r(9, 16, 4, 9, m3);
      P.r(7, 26, 15, 2, '#3a3f4b');
      // hombreras
      P.circ(6, 15, 4, m2); P.circ(23, 15, 4, m2); P.p(5, 13, m3); P.p(22, 13, m3);
      // yelmo
      P.r(10, 3 + g, 10, 11, m1); P.r(11, 4 + g, 8, 9, m2); P.r(11, 4 + g, 3, 4, m3);
      P.r(12, 8 + g, 8, 2, '#0d1220'); P.r(15, 8 + g, 4, 1, '#7fe0ff');
      P.r(14, 1 + g, 2, 3, '#7a2626');
      // espada
      P.r(25, 6, 2, 26, m3); P.r(23, 30, 6, 2, '#b08a3a'); P.r(25, 32, 2, 5, '#5d3a22');
      P.r(24, 19, 4, 3, m2);
    }), '#0b0d14');
  },
  ghost(f) {
    const w = [0, 1, 2, 1][f];
    return outline(paint(28, 32, (P) => {
      const c1 = '#3b6f98', c2 = '#6fb0d8', c3 = '#c8ecff';
      P.circ(14, 10, 9, c1);
      P.r(5, 10, 19, 14, c1);
      P.circ(13, 9, 7, c2);
      P.r(7, 10, 13, 11, c2);
      P.circ(11, 6, 3, c3);
      for (let i = 0; i < 5; i++) {
        const x = 5 + i * 4, dy = ((i + w) % 3);
        P.r(x, 24, 4, 2 + dy, c1);
        P.r(x + 1, 22, 2, 2 + dy, c2);
      }
      // cuencas con llama fría
      P.r(14, 9, 3, 4, '#0d1a2a'); P.r(19, 9, 3, 4, '#0d1a2a');
      P.r(15, 10, 1, 2, '#e8fbff'); P.r(20, 10, 1, 2, '#e8fbff');
      P.r(15, 15, 6, 2, '#0d1a2a');
      // farol
      P.r(23, 18, 4, 5, '#b08a3a'); P.r(24, 19, 2, 3, '#9fe8ff');
      P.r(24, 14 + (w % 2), 2, 4, '#3b6f98');
    }), '#08101a');
  },
  gargoyle(f) {
    const flap = f % 2;
    return outline(paint(38, 32, (P) => {
      const s1 = '#5a5e6e', s2 = '#80869a', s3 = '#a9b0c4';
      // alas
      for (let i = 0; i < 12; i++) {
        const h = flap ? 10 - Math.floor(i * 0.6) : 6 - Math.floor(i * 0.3);
        P.r(4 + i, 4 + (flap ? i * 0.4 : 6 + i * 0.2), 1, h, i % 4 === 3 ? s1 : s2);
        P.r(33 - i, 4 + (flap ? i * 0.4 : 6 + i * 0.2), 1, h, i % 4 === 3 ? s1 : s2);
      }
      // cuerpo agazapado
      P.ell(19, 21, 8, 7, s1);
      P.ell(18, 19, 6, 5, s2);
      P.r(12, 26, 4, 5, s1); P.r(22, 26, 4, 5, s1);
      P.r(11, 30, 6, 1, s3); P.r(21, 30, 6, 1, s3);
      // cabeza
      P.circ(22, 11, 5, s1); P.circ(22, 10, 4, s2);
      P.r(25, 11, 5, 3, s2);
      P.r(18, 4, 2, 4, s3); P.r(25, 4, 2, 4, s3);
      P.r(23, 9, 2, 2, '#ffa64d'); P.r(27, 9, 2, 1, '#ffa64d');
      P.r(26, 14, 4, 1, '#2a2c38');
      P.p(16, 16, s3); P.p(17, 15, s3);
    }), '#0b0c12');
  },
  shard(f) {
    const r = [0, 1, 2, 1][f];
    return outline(paint(20, 24, (P) => {
      const pts = 10;
      for (let y = 0; y < 22; y++) {
        const w = Math.round((y < 11 ? y : 22 - y) * 0.7);
        P.r(10 - w, y + 1, w * 2 + 1, 1, y < 11 ? '#3a1d5c' : '#2a1442');
        if (w > 1) P.r(10 - w + 1, y + 1, Math.max(1, w - 1), 1, '#6a3aa0');
      }
      P.r(8, 9 + r, 4, 3, '#ff5a8a'); P.p(9, 9 + r, '#ffffff');
      void pts;
    }), '#0b0614');
  },
};

export function enemyFrames(sprite) {
  const key = 'enemy:' + sprite;
  if (cache.has(key)) return cache.get(key);
  let frames;
  if (sprite === 'boss') frames = [0];
  else frames = [0, 1, 2, 3].map((f) => ENEMY_ART[sprite](f));
  cache.set(key, frames);
  return frames;
}
