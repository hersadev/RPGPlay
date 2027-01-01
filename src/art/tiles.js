// Tileset y objetos del mundo, generados proceduralmente con variación determinista.
import { makeCanvas, ctx2d, painter, paint, selout, shade, hex, toHex, mix } from '../engine/gfx.js';
import { hash } from '../engine/util.js';

const T = 16;

export const PALETTES = {
  village: {
    g1: '#4f8a3e', g2: '#3f7433', g3: '#68a44c', g4: '#8cc264',
    d1: '#a8835a', d2: '#8c6b48', d3: '#c2a074', d4: '#6e5238',
    w1: '#2c5b8f', w2: '#3b75ab', w3: '#83bde4', w4: '#d4edf8',
    c1: '#2c6634', c2: '#3c8042', c3: '#579c4e', c4: '#7cba60',
    t1: '#6b4a30', t2: '#4a3220', t3: '#8a6442',
    cliff1: '#6d6a72', cliff2: '#4c4a54', cliff3: '#8e8b93',
  },
  forest: {
    g1: '#3b6b3c', g2: '#2d5631', g3: '#4c8046', g4: '#6c9e58',
    d1: '#8f7350', d2: '#735a3e', d3: '#a98c64', d4: '#5a4430',
    w1: '#264f7a', w2: '#336796', w3: '#78afd4', w4: '#cbe6f4',
    c1: '#1d4a32', c2: '#285f3d', c3: '#38784a', c4: '#55955a',
    t1: '#5a3f2a', t2: '#3d2a1c', t3: '#7a573a',
    p1: '#173f34', p2: '#215443', p3: '#2f6b52', p4: '#4a8a66',
    cliff1: '#646673', cliff2: '#454652', cliff3: '#868895',
  },
  snow: {
    g1: '#d6e0ea', g2: '#bac8d8', g3: '#eaf0f8', g4: '#ffffff',
    d1: '#a6988a', d2: '#8a7d70', d3: '#c0b4a6', d4: '#6c6156',
    w1: '#5a86ac', w2: '#6c9cc2', w3: '#aad2ee', w4: '#ecf8ff',
    c1: '#5e7a80', c2: '#7f9ca2', c3: '#cfe0ea', c4: '#ffffff',
    t1: '#5a4a3e', t2: '#3d3028', t3: '#7a6a5a',
    p1: '#24423f', p2: '#335a55', p3: '#dce8f0', p4: '#ffffff',
    cliff1: '#8a8e9e', cliff2: '#5a5e6e', cliff3: '#b4b8c8',
  },
  ruins: {
    g1: '#66744c', g2: '#53603d', g3: '#7c8a5a', g4: '#98a672',
    d1: '#988a72', d2: '#7c6f5a', d3: '#b2a488', d4: '#5c5242',
    w1: '#2c4a5a', w2: '#3a5e70', w3: '#7aa8c0', w4: '#cfe6f0',
    c1: '#45412f', c2: '#5a5440', c3: '#766c50', c4: '#928662',
    t1: '#5a4a3a', t2: '#3a2e24', t3: '#7a6450',
    p1: '#26342c', p2: '#33463a', p3: '#46604c', p4: '#62806a',
    cliff1: '#6a6658', cliff2: '#4a4638', cliff3: '#8a8674',
  },
  // Sendero y patio de Piedragris: hierba seca de altura, tierra ocre y pinos oscuros.
  mountain: {
    g1: '#7a8450', g2: '#636c40', g3: '#949c62', g4: '#b4b87c',
    d1: '#9a8262', d2: '#7e684c', d3: '#b49c78', d4: '#5e4c38',
    w1: '#2a5070', w2: '#386688', w3: '#7eb0d0', w4: '#d0e8f4',
    c1: '#4a5a34', c2: '#5c6e3e', c3: '#7a8a50', c4: '#9aa866',
    t1: '#5a4432', t2: '#3c2c20', t3: '#7a5e44',
    p1: '#1f3a32', p2: '#2a4a3e', p3: '#3a604c', p4: '#58806a',
    cliff1: '#6e6a66', cliff2: '#4c4844', cliff3: '#908c86',
  },
};

// ------------------------------------------------------------------ Terreno

const isWater = (c) => c === '~';
const isPath = (c) => c === ':' || c === '=';
const isLand = (c) => !isWater(c) && c !== '=' && c !== 'x' && c !== 'n';

/** Dibuja el terreno de una celda en el lienzo del mapa. frame: fotograma de animación del agua. */
export function drawGround(g, map, x, y, frame) {
  const P = painter(g);
  const c = map.groundAt(x, y);
  const ox = x * T, oy = y * T;
  const pal = PALETTES[map.palette] || PALETTES.village;
  const n = (dx, dy) => map.groundAt(x + dx, y + dy);
  switch (c) {
    case '.': case ',': case '"': case 'c': grass(P, ox, oy, x, y, pal, c, n); break;
    case ':': path(P, ox, oy, x, y, pal, n); break;
    case '~': water(P, ox, oy, x, y, pal, n, frame); break;
    case '=': bridge(P, ox, oy, x, y, pal, n, frame); break;
    case '_': wood(P, ox, oy, x, y); break;
    case 'o': stone(P, ox, oy, x, y, map.palette === 'top' || map.palette === 'crypt'); break;
    case 'r': rug(P, ox, oy, x, y, n); break;
    case 'W': wall(P, ox, oy, x, y, n, map.wallStyle, !map.def.indoor); break;
    case 'n': sky(P, ox, oy, x, y); break;
    default: P.r(ox, oy, T, T, '#05040a');
  }
}

function speckle(P, ox, oy, x, y, seed, p, col) {
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    if (hash(ox + i, oy + j, seed) < p) P.p(ox + i, oy + j, col);
  }
}

function grass(P, ox, oy, x, y, pal, c, n) {
  P.r(ox, oy, T, T, pal.g1);
  // manchas suaves en grupos de 4x4 para romper la repetición
  for (let j = 0; j < T; j += 4) for (let i = 0; i < T; i += 4) {
    const h = hash(((ox + i) >> 3), ((oy + j) >> 3), 3);
    if (h < 0.22) P.r(ox + i, oy + j, 4, 4, pal.g2);
  }
  speckle(P, ox, oy, x, y, 1, 0.05, pal.g2);
  speckle(P, ox, oy, x, y, 2, 0.035, pal.g3);
  // briznas
  for (let k = 0; k < 3; k++) {
    const bx = ox + Math.floor(hash(x, y, 10 + k) * 14) + 1, by = oy + Math.floor(hash(x, y, 20 + k) * 12) + 2;
    P.p(bx, by, pal.g3); P.p(bx, by + 1, pal.g3); P.p(bx + 1, by - 1, pal.g4);
  }
  if (c === ',') {
    const cols = ['#f2e86a', '#f29ab8', '#ffffff', '#b7a6ff'];
    for (let k = 0; k < 4; k++) {
      const fx = ox + 2 + Math.floor(hash(x, y, 30 + k) * 12), fy = oy + 2 + Math.floor(hash(x, y, 40 + k) * 12);
      const col = cols[Math.floor(hash(x, y, 50 + k) * cols.length)];
      P.p(fx, fy + 1, pal.g2); P.p(fx, fy, col); P.p(fx - 1, fy, col); P.p(fx + 1, fy, col); P.p(fx, fy - 1, col);
      P.p(fx, fy, '#fff7c0');
    }
  }
  if (c === '"') {
    for (let k = 0; k < 6; k++) {
      const bx = ox + 1 + Math.floor(hash(x, y, 60 + k) * 13), by = oy + 4 + Math.floor(hash(x, y, 70 + k) * 9);
      P.p(bx, by + 2, pal.g2); P.p(bx, by + 1, pal.c2); P.p(bx, by, pal.g4); P.p(bx + 1, by + 1, pal.c2); P.p(bx + 2, by, pal.g4); P.p(bx + 2, by + 2, pal.g2);
    }
  }
  if (c === 'c') {
    // surcos de cultivo
    P.r(ox, oy, T, T, '#6b4a30');
    for (let j = 0; j < T; j += 4) { P.r(ox, oy + j, T, 1, '#553a26'); P.r(ox, oy + j + 2, T, 1, '#7d5a3c'); }
    for (let i = 2; i < T; i += 5) {
      const h = hash(x, y, i);
      P.r(ox + i, oy + 4, 2, 2, '#4f8a3e'); P.p(ox + i, oy + 3, '#7cba60');
      P.r(ox + i + 1, oy + 11, 2, 2, '#4f8a3e'); P.p(ox + i + 2, oy + 10, h > 0.5 ? '#e05a4a' : '#7cba60');
    }
  }
  if (isWater(n(0, -1))) {
    for (let i = 0; i < T; i++) {
      const d = 2 + Math.floor(hash(ox + i, oy, 92) * 3);
      P.r(ox + i, oy, 1, d, pal.cliff2);
      P.p(ox + i, oy + d - 1, pal.cliff1);
      if (hash(ox + i, oy, 93) < 0.35) P.p(ox + i, oy, pal.cliff3);
    }
  }
  // borde de acantilado sobre el agua
  if (isWater(n(0, 1))) {
    for (let i = 0; i < T; i++) {
      const d = 4 + Math.floor(hash(ox + i, oy, 90) * 2);
      P.r(ox + i, oy + T - d, 1, d, pal.cliff2);
      P.p(ox + i, oy + T - d, pal.cliff3);
      if (hash(ox + i, oy, 91) < 0.3) P.p(ox + i, oy + T - d + 2, pal.cliff1);
    }
  }
}

function path(P, ox, oy, x, y, pal, n) {
  P.r(ox, oy, T, T, pal.d1);
  speckle(P, ox, oy, x, y, 4, 0.08, pal.d2);
  speckle(P, ox, oy, x, y, 5, 0.04, pal.d3);
  for (let k = 0; k < 2; k++) {
    const px = ox + 2 + Math.floor(hash(x, y, 80 + k) * 12), py = oy + 2 + Math.floor(hash(x, y, 85 + k) * 12);
    P.p(px, py, pal.d3); P.p(px + 1, py, pal.d3); P.p(px, py + 1, pal.d4); P.p(px + 1, py + 1, pal.d2);
  }
  const grassy = (c) => isLand(c) && !isPath(c) && c !== 'W';
  // Labio de hierba irregular en los bordes que tocan césped.
  const edge = (side) => {
    for (let i = 0; i < T; i++) {
      const d = 1 + (hash(ox + i, oy + side, 7) < 0.55 ? 1 : 0) + (hash(ox + i, oy + side, 8) < 0.2 ? 1 : 0);
      for (let k = 0; k < d; k++) {
        let px, py;
        if (side === 0) { px = ox + i; py = oy + k; }
        else if (side === 1) { px = ox + i; py = oy + T - 1 - k; }
        else if (side === 2) { px = ox + k; py = oy + i; }
        else { px = ox + T - 1 - k; py = oy + i; }
        P.p(px, py, k === d - 1 ? pal.g2 : pal.g1);
      }
      // sombra bajo el labio
      let sx, sy;
      if (side === 0) { sx = ox + i; sy = oy + d; } else if (side === 1) { sx = ox + i; sy = oy + T - 1 - d; }
      else if (side === 2) { sx = ox + d; sy = oy + i; } else { sx = ox + T - 1 - d; sy = oy + i; }
      P.p(sx, sy, pal.d4);
    }
  };
  if (grassy(n(0, -1))) edge(0);
  if (grassy(n(0, 1))) edge(1);
  if (grassy(n(-1, 0))) edge(2);
  if (grassy(n(1, 0))) edge(3);
  // esquinas interiores
  const corner = (dx, dy) => {
    if (!grassy(n(dx, dy)) || grassy(n(dx, 0)) || grassy(n(0, dy))) return;
    const cx = dx < 0 ? ox : ox + T - 2, cy = dy < 0 ? oy : oy + T - 2;
    P.r(cx, cy, 2, 2, pal.g1);
    P.p(dx < 0 ? cx + 1 : cx, dy < 0 ? cy + 1 : cy, pal.g2);
  };
  corner(-1, -1); corner(1, -1); corner(-1, 1); corner(1, 1);
}

function water(P, ox, oy, x, y, pal, n, frame) {
  P.r(ox, oy, T, T, pal.w1);
  for (let j = 0; j < T; j += 2) for (let i = 0; i < T; i += 4) {
    if (hash((ox + i) >> 2, (oy + j) >> 1, 12) < 0.25) P.r(ox + i, oy + j, 4, 2, pal.w2);
  }
  // reflejos animados
  for (let k = 0; k < 3; k++) {
    const base = hash(x, y, 100 + k);
    const wx = Math.floor((base * 16 + frame * 2 + k * 5) % 13), wy = 2 + Math.floor(hash(x, y, 110 + k) * 12);
    const len = 2 + Math.floor(hash(x, y, 120 + k) * 3);
    if (((frame + k) % 4) !== 3) P.r(ox + wx, oy + wy, len, 1, pal.w3);
  }
  if (hash(x, y, 130 + frame) < 0.12) P.p(ox + 3 + Math.floor(hash(x, y, frame) * 10), oy + 3 + Math.floor(hash(y, x, frame) * 10), pal.w4);
  // orillas: espuma y sombra de la tierra
  const land = (c) => isLand(c);
  if (land(n(0, -1))) {
    P.r(ox, oy, T, 2, pal.cliff2 ? '#1b3550' : pal.w1);
    for (let i = 0; i < T; i++) if ((i + frame) % 5 !== 0) P.p(ox + i, oy + 2 + (hash(ox + i, oy, 140) < 0.3 ? 1 : 0), pal.w4);
  }
  if (land(n(0, 1))) for (let i = 0; i < T; i++) if ((i + frame) % 4 !== 1) P.p(ox + i, oy + T - 1, pal.w3);
  if (land(n(-1, 0))) for (let j = 0; j < T; j++) if ((j + frame) % 4 !== 2) P.p(ox, oy + j, pal.w3);
  if (land(n(1, 0))) for (let j = 0; j < T; j++) if ((j + frame) % 4 !== 0) P.p(ox + T - 1, oy + j, pal.w3);
}

function bridge(P, ox, oy, x, y, pal, n, frame) {
  water(P, ox, oy, x, y, pal, n, frame);
  const horizontal = !isWater(n(-1, 0)) || !isWater(n(1, 0)) || n(-1, 0) === '=' || n(1, 0) === '=';
  if (horizontal) {
    P.r(ox, oy + 2, T, 12, '#8a5a35');
    for (let i = 0; i < T; i += 4) { P.r(ox + i, oy + 2, 1, 12, '#5d3a22'); P.r(ox + i + 1, oy + 3, 2, 1, '#a8744a'); }
    P.r(ox, oy + 1, T, 2, '#5d3a22'); P.r(ox, oy + 13, T, 2, '#4a2e1a');
    P.r(ox, oy, T, 1, '#a8744a');
  } else {
    P.r(ox + 2, oy, 12, T, '#8a5a35');
    for (let j = 0; j < T; j += 4) { P.r(ox + 2, oy + j, 12, 1, '#5d3a22'); P.r(ox + 3, oy + j + 1, 1, 2, '#a8744a'); }
    P.r(ox + 1, oy, 2, T, '#5d3a22'); P.r(ox + 13, oy, 2, T, '#4a2e1a');
  }
}

function wood(P, ox, oy, x, y) {
  P.r(ox, oy, T, T, '#8a5c38');
  for (let j = 0; j < T; j += 4) {
    const shade = hash(x, (oy + j) >> 2, 5) < 0.5 ? '#94643e' : '#7f5433';
    P.r(ox, oy + j, T, 3, shade);
    P.r(ox, oy + j + 3, T, 1, '#5d3c24');
    const joint = Math.floor(hash(x, (oy + j) >> 2, 6) * 16);
    P.r(ox + joint, oy + j, 1, 3, '#5d3c24');
    if (hash(x, (oy + j) >> 2, 9) < 0.4) P.p(ox + ((joint + 8) % 16), oy + j + 1, '#a8744a');
  }
}

// Tonos con desplazamiento de matiz (sombras frías, luces cálidas), memorizados.
const toneMemo = new Map();
function tone(base, k, step = 0.55) {
  const key = base + k + ':' + step;
  if (!toneMemo.has(key)) toneMemo.set(key, shade(base, k, { step }));
  return toneMemo.get(key);
}

const FLAG_BASES = {
  warm: ['#5b5d6b', '#626470', '#565868', '#5e5a66'],
  cold: ['#5d6274', '#585d70', '#646a7e', '#5a6072'],
};
const CRACK = [[2, 2], [3, 3], [3, 4], [4, 5]];

/** Losas biseladas en aparejo trabado: bisel claro arriba-izquierda, sombra abajo-derecha, juntas y grietas. */
function stone(P, ox, oy, x, y, cold) {
  const bases = FLAG_BASES[cold ? 'cold' : 'warm'];
  const mortar = cold ? '#262a3a' : '#2a2834';
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const wx = ox + i, wy = oy + j;
    const row = wy >> 3, sx = wx + (row & 1 ? 4 : 0);
    const col = sx >> 3, lx = sx & 7, ly = wy & 7;
    const hs = hash(col, row, 3);
    const base = bases[Math.floor(hs * bases.length)];
    let c;
    if (lx === 7 || ly === 7) c = mortar;
    else if ((lx === 0 || lx === 6) && (ly === 0 || ly === 6)) c = lx + ly === 0 ? tone(base, 0) : mix(tone(base, -2), mortar, 0.5);
    else {
      let k = 0;
      if (ly === 0 || lx === 0) k = 1;
      else if (ly === 6 || lx === 6) k = -1;
      else if (lx === 5 && ly === 5) k = -1;
      else {
        const n = hash(wx, wy, 7);
        if (n < 0.05) k = -1; else if (n > 0.97) k = 1;
      }
      if (hs > 0.9 && CRACK.some(([cx, cy]) => cx === lx && cy === ly)) k = -2;
      c = tone(base, k);
    }
    P.p(wx, wy, c);
  }
}

function rug(P, ox, oy, x, y, n) {
  wood(P, ox, oy, x, y);
  P.r(ox, oy, T, T, '#8f2f3a');
  for (let j = 0; j < T; j += 2) for (let i = (j % 4 ? 1 : 0); i < T; i += 4) P.p(ox + i, oy + j, '#a8414b');
  const no = (dx, dy) => n(dx, dy) !== 'r';
  if (no(0, -1)) { P.r(ox, oy, T, 2, '#d9a441'); P.r(ox, oy + 2, T, 1, '#5d1e26'); }
  if (no(0, 1)) { P.r(ox, oy + T - 2, T, 2, '#d9a441'); }
  if (no(-1, 0)) { P.r(ox, oy, 2, T, '#d9a441'); }
  if (no(1, 0)) { P.r(ox + T - 2, oy, 2, T, '#d9a441'); }
}

function wall(P, ox, oy, x, y, n, style, outdoor) {
  const below = n(0, 1);
  const front = below !== 'W' && below !== 'x';
  if (!front && outdoor && style === 'stone') { wallTop(P, ox, oy, x, y, n); return; }
  if (!front) {
    P.r(ox, oy, T, T, style === 'stone' ? '#1c1d26' : style === 'library' ? '#1e1410' : '#24181a');
    // remate superior hacia las zonas transitables
    const open = (c) => c !== 'W' && c !== 'x';
    if (open(n(0, -1))) P.r(ox, oy, T, 2, style === 'stone' ? '#4a4c5c' : '#4a3224');
    if (open(n(-1, 0))) P.r(ox, oy, 2, T, style === 'stone' ? '#3a3c4a' : '#3a2820');
    if (open(n(1, 0))) P.r(ox + T - 2, oy, 2, T, style === 'stone' ? '#3a3c4a' : '#3a2820');
    return;
  }
  if (style === 'library') { bookWall(P, ox, oy, x, y); return; }
  if (style === 'stone') {
    // sillares en aparejo trabado con bisel; más oscuros hacia el zócalo
    const bases = ['#4d4f5e', '#535465', '#484a5a'];
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
      const wx = ox + i, wy = oy + j;
      const row = wy >> 2, sx = wx + (row & 1 ? 4 : 0);
      const lx = sx & 7, ly = wy & 3;
      const base = bases[Math.floor(hash(sx >> 3, row, 33) * bases.length)];
      const depth = j >= 12 ? -1 : 0;
      let c;
      if (ly === 3 || lx === 7) c = '#2c2c38';
      else if (ly === 0) c = tone(base, 1 + depth);
      else if (lx === 6 || ly === 2 && ((wx + wy) & 1)) c = tone(base, -1 + depth);
      else c = tone(base, depth + (hash(wx, wy, 34) < 0.06 ? 1 : 0));
      P.p(wx, wy, c);
    }
    P.r(ox, oy, T, 1, '#767a90');
    P.r(ox, oy + T - 2, T, 1, '#2a2834'); P.r(ox, oy + T - 1, T, 1, '#1c1a24');
    if (outdoor) weathering(P, ox, oy, x, y);
  } else {
    P.r(ox, oy, T, T, '#a07850');
    for (let i = 0; i < T; i += 4) { P.r(ox + i, oy, 1, T, '#7a5636'); P.r(ox + i + 1, oy, 1, T, '#b08860'); }
    P.r(ox, oy, T, 2, '#5d3c24');
    P.r(ox, oy + T - 4, T, 4, '#6b4628');
    P.r(ox, oy + T - 4, T, 1, '#8a5c38');
  }
}

const BOOK_COLS = ['#8a2f3a', '#2f4f8a', '#3f6a34', '#a8742a', '#5a3a7a', '#7a5a3a', '#2a5a5a', '#6a2a2a'];
/** Cara de un muro del archivo: estantería con libros de lomos variados, polvo y algún hueco. */
function bookWall(P, ox, oy, x, y) {
  P.r(ox, oy, T, T, '#4a2e1c');
  P.r(ox, oy, T, 1, '#7a5232'); P.r(ox, oy + 7, T, 1, '#6b4628'); P.r(ox, oy + 8, T, 1, '#2e1c12');
  P.r(ox, oy + 15, T, 1, '#1e120c');
  for (const shelfY of [1, 9]) {
    P.r(ox, oy + shelfY, T, 6, '#24160e');
    let bx = ox + (hash(x, y + shelfY, 21) < 0.5 ? 0 : 1);
    while (bx < ox + T) {
      const bw = 1 + Math.floor(hash(bx, y * 3 + shelfY, 22) * 3);
      const gap = hash(bx, y + shelfY, 23) < 0.08;
      if (!gap) {
        const bh = 4 + Math.floor(hash(bx, y + shelfY, 24) * 3);
        const col = BOOK_COLS[Math.floor(hash(bx, y + shelfY, 25) * BOOK_COLS.length)];
        const top = oy + shelfY + 6 - bh;
        const tilt = hash(bx, y + shelfY, 26) < 0.06 && bw === 1;
        P.r(bx, top + (tilt ? 1 : 0), Math.min(bw, ox + T - bx), bh - (tilt ? 1 : 0), col);
        P.r(bx, top, 1, bh, tone(col, 1));
        if (bh > 4) P.r(bx, top + 2, Math.min(bw, ox + T - bx), 1, '#d9b36a');
      }
      bx += bw + (gap ? 2 : 0);
    }
  }
  // telarañas y polvo en algún rincón
  if (hash(x, y, 27) < 0.12) { P.line(ox + 11, oy + 1, ox + 15, oy + 5, '#8a8494'); P.line(ox + 13, oy + 1, ox + 15, oy + 3, '#8a8494'); }
  P.r(ox, oy + 14, T, 1, '#3a2418');
}

/** Desgaste de los muros a la intemperie: grietas, enredaderas, sillares caídos y manchas de humedad. */
function weathering(P, ox, oy, x, y) {
  const h = hash(x, y, 61);
  if (h < 0.22) {
    // grieta en zigzag
    let cx = ox + 3 + Math.floor(hash(x, y, 62) * 10), cy = oy + 1;
    while (cy < oy + 12) {
      P.p(cx, cy, '#24242e'); P.p(cx + 1, cy, '#3a3a48');
      cy++; if (hash(cx, cy, 63) < 0.45) cx += hash(cx, cy, 64) < 0.5 ? -1 : 1;
    }
  } else if (h < 0.42) {
    // enredadera que cuelga desde arriba
    const n = 2 + Math.floor(hash(x, y, 65) * 3);
    for (let k = 0; k < n; k++) {
      const vx = ox + 1 + Math.floor(hash(x, y, 66 + k) * 14), len = 4 + Math.floor(hash(x, y, 70 + k) * 9);
      for (let j = 0; j < len; j++) {
        const sx = vx + (j % 4 === 3 ? 1 : 0);
        P.p(sx, oy + j, j % 3 ? '#3e5a30' : '#5a7a3e');
        if (j % 3 === 1) P.p(sx + 1, oy + j, '#6a8a46');
      }
    }
  } else if (h < 0.54) {
    // sillar caído: hueco oscuro con el borde iluminado
    const bx = ox + (hash(x, y, 75) < 0.5 ? 1 : 8), by = oy + 4 + (hash(x, y, 76) < 0.5 ? 0 : 4);
    P.r(bx, by, 7, 3, '#1e1e28'); P.r(bx, by + 3, 7, 1, '#6a6c7e');
  } else if (h < 0.66) {
    // mancha de humedad
    for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) {
      if (hash(ox + i, oy + j, 77) < 0.55 - j * 0.06) P.p(ox + 5 + i, oy + 8 + j - 2, '#3f4350');
    }
  }
}

/**
 * Coronación de un muro al aire libre: losas de piedra gastada vistas desde arriba, con musgo
 * y un reborde donde el muro termina. Sustituye al vacío negro de los interiores.
 */
function wallTop(P, ox, oy, x, y, n) {
  const bases = ['#6a6c7a', '#636574', '#70717e', '#676473'];
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const wx = ox + i, wy = oy + j;
    const row = wy >> 3, sx = wx + (row & 1 ? 8 : 0);
    const lx = sx & 15, ly = wy & 7;
    const base = bases[Math.floor(hash(sx >> 4, row, 41) * bases.length)];
    let c;
    if (ly === 7 || lx === 15) c = '#3e3e4c';
    else if (ly === 0 || lx === 0) c = tone(base, 1);
    else if (ly === 6 || lx === 14) c = tone(base, -1);
    else c = tone(base, hash(wx, wy, 42) < 0.07 ? -1 : 0);
    const moss = hash(wx >> 1, wy >> 1, 43);
    if (moss < 0.07) c = moss < 0.03 ? '#56683e' : '#4a5a36';
    P.p(wx, wy, c);
  }
  const open = (c) => c !== 'W' && c !== 'x';
  if (open(n(0, -1))) { P.r(ox, oy, T, 2, '#8a8c9c'); P.r(ox, oy + 2, T, 1, '#4a4a58'); }
  if (open(n(-1, 0))) { P.r(ox, oy, 2, T, '#7c7e8e'); P.r(ox + 2, oy, 1, T, '#4e4e5c'); }
  if (open(n(1, 0))) { P.r(ox + T - 2, oy, 2, T, '#3a3a48'); }
}

function sky(P, ox, oy, x, y) {
  P.r(ox, oy, T, T, '#0a0c1e');
  for (let k = 0; k < 2; k++) {
    const h = hash(x, y, 200 + k);
    if (h < 0.5) P.p(ox + Math.floor(hash(x, y, 210 + k) * 16), oy + Math.floor(hash(x, y, 220 + k) * 16), h < 0.15 ? '#ffffff' : '#6a70a0');
  }
}

// ------------------------------------------------------------------ Objetos

const cache = new Map();
const OUT = '#120c16';
function cached(key, fn) { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); }

/**
 * Acabado 16 bits de los objetos: luz de borde arriba-izquierda, sombra abajo-derecha,
 * oclusión bajo los salientes y contorno selectivo (sel-out) en lugar de la línea negra plana.
 */
function finish(src) {
  const w = src.width, h = src.height, g = ctx2d(src);
  const img = g.getImageData(0, 0, w, h), d = img.data;
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 100;
  const lum = (i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  const out = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!A(x, y)) continue;
    const i = (y * w + x) * 4;
    if (d[i + 3] < 250) continue; // capas translúcidas (sombras, cristales) tal cual
    const lit = !A(x - 1, y) || !A(x, y - 1);
    const dark = !A(x + 1, y) || !A(x, y + 1);
    let k = 0;
    if (lit && !dark) k = 1;
    else if (dark && !lit) k = -1;
    else if (!lit && !dark && lum(i - w * 4) - lum(i) > 36 && lum(i) < 200) k = -1;
    if (!k) continue;
    const [r, gg, b] = hex(tone(toHex(d[i], d[i + 1], d[i + 2]), k, 0.45));
    out[i] = r; out[i + 1] = gg; out[i + 2] = b;
  }
  img.data.set(out);
  g.putImageData(img, 0, 0);
  return selout(src, { dark: OUT });
}

function treeRound(pal, seed) {
  return finish(paint(32, 42, (P) => {
    P.r(13, 26, 6, 13, pal.t1); P.r(13, 26, 2, 13, pal.t2); P.r(17, 27, 1, 11, pal.t3);
    P.r(11, 37, 3, 2, pal.t1); P.r(18, 37, 3, 2, pal.t1);
    P.circ(16, 16, 13, pal.c1);
    P.circ(14, 14, 11, pal.c2);
    P.circ(20, 11, 7, pal.c2);
    P.circ(12, 10, 7, pal.c3);
    P.circ(19, 8, 4, pal.c3);
    P.circ(11, 8, 3, pal.c4);
    // hojas: textura en racimos
    for (let y = 2; y < 30; y++) for (let x = 3; x < 30; x++) {
      const h = hash(x, y, seed);
      const dx = x - 16, dy = y - 16;
      if (dx * dx + dy * dy > 160) continue;
      if (h < 0.06) { P.p(x, y, pal.c1); P.p(x + 1, y, pal.c1); }
      else if (h > 0.965 && y < 18) P.p(x, y, pal.c4);
    }
    for (let x = 6; x < 27; x += 3) if (hash(x, seed, 2) < 0.6) P.p(x, 28 - Math.floor(hash(x, seed, 3) * 2), pal.c1);
  }));
}

function treePine(pal, seed) {
  return finish(paint(28, 46, (P) => {
    P.r(12, 34, 4, 9, pal.t1); P.r(12, 34, 1, 9, pal.t2);
    const tiers = [[4, 7], [10, 9], [17, 11], [24, 13]];
    tiers.forEach(([top, half], ti) => {
      for (let y = 0; y < 12; y++) {
        const w = Math.round((y / 11) * half);
        const yy = top + y;
        P.r(14 - w, yy, w * 2 + 1, 1, pal.p1);
        if (w > 1) P.r(14 - w + 1, yy, w, 1, pal.p2);
        if (w > 2 && y < 9) P.r(14 - Math.floor(w / 2), yy, Math.max(1, Math.floor(w / 2)), 1, pal.p3);
      }
      for (let x = 14 - half; x <= 14 + half; x += 2) if (hash(x, ti, seed) < 0.5) P.p(x, top + 11, pal.p1);
      P.p(13, top + 2, pal.p4); P.p(12, top + 4, pal.p4);
    });
    P.p(14, 2, pal.p2); P.p(14, 3, pal.p3);
  }));
}

function bush(pal, seed) {
  return finish(paint(16, 14, (P) => {
    P.ell(8, 8, 7, 5, pal.c1);
    P.ell(7, 7, 5, 4, pal.c2);
    P.circ(5, 6, 2, pal.c3); P.circ(10, 5, 2, pal.c3);
    P.p(4, 5, pal.c4); P.p(9, 4, pal.c4);
    if (hash(seed, 1, 1) < 0.5) { P.p(11, 8, '#d94a5a'); P.p(5, 9, '#d94a5a'); P.p(8, 10, '#d94a5a'); }
  }));
}

function rock() {
  return finish(paint(16, 13, (P) => {
    P.ell(8, 8, 7, 4, '#5d5f6b');
    P.ell(7, 7, 6, 3, '#7a7d8a');
    P.ell(6, 6, 3, 2, '#9a9daa');
    P.p(10, 8, '#4a4c56'); P.p(11, 9, '#4a4c56'); P.p(9, 9, '#4a4c56');
    P.r(2, 11, 12, 1, '#3c6e3e');
  }));
}

function stump(pal) {
  return finish(paint(16, 14, (P) => {
    P.r(3, 5, 10, 7, pal.t1); P.r(3, 5, 3, 7, pal.t2);
    P.ell(8, 5, 5, 2, pal.t3); P.ell(8, 5, 3, 1, '#b08a5a'); P.p(8, 5, pal.t2);
    P.r(1, 11, 3, 2, pal.t1); P.r(12, 11, 3, 2, pal.t1);
  }));
}

function fence(mask) {
  // mask: 1 arriba, 2 derecha, 4 abajo, 8 izquierda
  return paint(16, 20, (P) => {
    const w1 = '#8a6442', w2 = '#5d3e26', w3 = '#b08a5a';
    if (mask & 8) { P.r(0, 7, 8, 2, w1); P.r(0, 13, 8, 2, w1); P.r(0, 9, 8, 1, w2); P.r(0, 15, 8, 1, w2); }
    if (mask & 2) { P.r(8, 7, 8, 2, w1); P.r(8, 13, 8, 2, w1); P.r(8, 9, 8, 1, w2); P.r(8, 15, 8, 1, w2); }
    if (mask & 1) { P.r(7, 0, 2, 6, w1); P.r(9, 0, 1, 6, w2); }
    if (mask & 4) { P.r(7, 16, 2, 4, w1); P.r(9, 16, 1, 4, w2); }
    P.r(6, 4, 4, 14, w2); P.r(6, 4, 3, 13, w1); P.r(6, 4, 3, 1, w3); P.p(6, 5, w3);
    P.r(5, 17, 6, 1, 'rgba(0,0,0,0.25)');
  });
}

function lampPost() {
  return finish(paint(14, 40, (P) => {
    P.r(6, 10, 2, 27, '#2a2a36'); P.r(6, 10, 1, 27, '#44445a');
    P.r(4, 35, 6, 3, '#2a2a36'); P.r(3, 37, 8, 2, '#1e1e28');
    P.r(2, 1, 10, 2, '#2a2a36'); P.r(4, 0, 6, 1, '#2a2a36');
    P.r(3, 3, 8, 7, '#2a2a36');
    P.r(4, 4, 6, 5, '#ffd56b'); P.r(5, 4, 2, 5, '#fff2b0');
    P.r(6, 9, 2, 1, '#2a2a36');
    P.r(3, 10, 8, 1, '#2a2a36');
  }));
}

function pillar() {
  return finish(paint(16, 34, (P) => {
    P.r(2, 0, 12, 4, '#6a6d80'); P.r(2, 0, 12, 1, '#8a8da0');
    P.r(3, 4, 10, 26, '#585a6a'); P.r(4, 4, 3, 26, '#70738a'); P.r(11, 4, 2, 26, '#44465a');
    for (let y = 8; y < 30; y += 6) P.r(3, y, 10, 1, '#44465a');
    P.r(2, 29, 12, 4, '#6a6d80'); P.r(1, 32, 14, 2, '#44465a');
  }));
}

function balustrade(mask) {
  return paint(16, 20, (P) => {
    const s1 = '#8a8ea0', s2 = '#5d6072', s3 = '#b4b8c8';
    const h = (mask & 5) && !(mask & 10);
    if (h) {
      P.r(6, 0, 4, 20, s2); P.r(6, 0, 3, 20, s1); P.r(6, 0, 1, 20, s3);
    } else {
      P.r(0, 4, 16, 3, s1); P.r(0, 4, 16, 1, s3); P.r(0, 7, 16, 1, s2);
      for (let i = 1; i < 16; i += 5) { P.r(i, 8, 3, 8, s2); P.r(i, 8, 2, 8, s1); }
      P.r(0, 16, 16, 2, s2);
    }
  });
}

function house(w, h, door, roof, walls) {
  const W = w * T + 8, H = h * T + 18;
  const lights = [];
  const img = finish(paint(W, H, (P) => {
    const wallTop = H - 30;
    const r1 = roof[0], r2 = roof[1], r3 = roof[2];
    // paredes
    P.r(4, wallTop, W - 8, 30, walls[0]);
    for (let y = wallTop; y < H; y++) for (let x = 4; x < W - 4; x++) if (hash(x, y, 77) < 0.06) P.p(x, y, walls[1]);
    // entramado de madera
    const beam = '#5d3c24';
    P.r(4, wallTop, W - 8, 2, beam); P.r(4, H - 3, W - 8, 3, '#4a3020');
    P.r(4, wallTop, 2, 30, beam); P.r(W - 6, wallTop, 2, 30, beam);
    for (let tx = 1; tx < w; tx++) if (tx !== door && tx !== door + 1) P.r(4 + tx * T - 1, wallTop, 2, 27, beam);
    P.r(4, wallTop + 13, W - 8, 1, beam);
    // ventanas
    for (let tx = 0; tx < w; tx++) {
      if (tx === door || (tx + 1) % 2) continue;
      const wx = 4 + tx * T + 3, wy = wallTop + 6;
      P.r(wx - 1, wy - 1, 12, 12, beam);
      P.r(wx, wy, 10, 10, '#ffcf6b');
      P.r(wx, wy, 10, 3, '#fff0b0');
      P.r(wx + 4, wy, 2, 10, beam); P.r(wx, wy + 4, 10, 2, beam);
      P.r(wx - 2, wy + 10, 14, 2, '#6b4628');
      lights.push([wx + 5, wy + 5]);
    }
    // puerta
    const dx = 4 + door * T + 2, dy = H - 22;
    P.r(dx - 1, dy - 2, 14, 22, beam);
    P.r(dx, dy, 12, 19, '#6b3e22'); P.r(dx, dy, 12, 2, '#8a5432');
    P.r(dx + 5, dy, 2, 19, '#55301a');
    P.p(dx + 9, dy + 10, '#e2b04a');
    P.r(dx - 2, H - 2, 16, 2, '#8e8b93');
    // tejado
    const roofBottom = wallTop + 4;
    for (let y = 0; y < roofBottom; y++) {
      const inset = Math.max(0, Math.round((10 - y) * 0.9));
      const x0 = inset, x1 = W - inset;
      const row = Math.floor(y / 4);
      P.r(x0, y, x1 - x0, 1, row % 2 ? r1 : r2);
      if (y % 4 === 3) P.r(x0, y, x1 - x0, 1, r3);
      for (let x = x0 + ((row % 2) * 3); x < x1; x += 6) if (y % 4 !== 3) P.p(x, y, r3);
    }
    P.r(10, 0, W - 20, 2, roof[3]);
    P.r(0, roofBottom - 2, W, 2, r3);
    P.r(2, roofBottom, W - 4, 2, 'rgba(0,0,0,0.35)');
    // chimenea
    const cx = W - 22;
    P.r(cx, -1 + 2, 7, 12, '#7a6a66'); P.r(cx, 2, 7, 2, '#5a4c4a'); P.r(cx + 1, 4, 2, 7, '#948480');
  }));
  return { img, lights };
}

function well() {
  return finish(paint(32, 40, (P) => {
    // postes y tejadillo
    P.r(4, 6, 2, 22, '#5d3e26'); P.r(26, 6, 2, 22, '#5d3e26');
    for (let y = 0; y < 8; y++) { const ins = 8 - y; P.r(ins, y, 32 - ins * 2, 1, y % 3 === 2 ? '#6b2f2a' : '#8f3d34'); }
    P.r(0, 7, 32, 1, '#5a2420');
    P.r(14, 7, 1, 12, '#c9b89a'); P.r(12, 18, 5, 4, '#8a6442'); P.r(12, 18, 5, 1, '#b08a5a');
    // brocal de piedra
    P.ell(16, 28, 13, 5, '#6d6a72');
    P.r(3, 28, 27, 9, '#6d6a72');
    P.ell(16, 37, 13, 2, '#4c4a54');
    P.ell(16, 27, 10, 3, '#1b2a3f');
    P.ell(16, 28, 8, 2, '#24405e');
    for (let x = 4; x < 29; x += 5) { P.r(x, 31, 1, 4, '#4c4a54'); }
    P.r(3, 30, 27, 1, '#8e8b93');
  }));
}

function sign() {
  return finish(paint(16, 18, (P) => {
    P.r(7, 9, 2, 9, '#5d3e26');
    P.r(1, 2, 14, 8, '#a07850'); P.r(1, 2, 14, 1, '#c4a274'); P.r(1, 9, 14, 1, '#6b4a30');
    P.r(3, 4, 8, 1, '#5d3e26'); P.r(3, 6, 10, 1, '#5d3e26');
  }));
}

function chest(open) {
  return finish(paint(16, 15, (P) => {
    const w1 = '#9a5a2e', w2 = '#6b3a1e', m = '#d9b36a';
    P.r(1, 6, 14, 8, w1); P.r(1, 12, 14, 2, w2);
    P.r(1, 6, 1, 8, m); P.r(14, 6, 1, 8, m);
    if (open) {
      P.r(2, 1, 12, 5, w2); P.r(2, 1, 12, 1, m); P.r(3, 5, 10, 2, '#1a1020');
    } else {
      P.r(1, 2, 14, 5, w1); P.r(1, 2, 14, 1, '#b8743e'); P.r(1, 6, 14, 1, w2);
      P.r(1, 2, 1, 5, m); P.r(14, 2, 1, 5, m);
      P.r(7, 5, 2, 3, m); P.p(7, 6, '#3a2010');
    }
  }));
}

function saveLantern(f) {
  return finish(paint(14, 30, (P) => {
    P.r(6, 12, 2, 16, '#3a3a48'); P.r(3, 27, 8, 2, '#2a2a36');
    P.r(3, 3, 8, 1, '#2a2a36'); P.r(2, 4, 10, 1, '#4a4a5c');
    P.r(3, 5, 1, 7, '#2a2a36'); P.r(10, 5, 1, 7, '#2a2a36'); P.r(3, 11, 8, 1, '#2a2a36');
    P.r(4, 5, 6, 6, '#bfe6ff');
    const fl = [0, 1, 0, -1][f];
    P.r(6, 6 + Math.max(0, fl), 2, 4 - Math.max(0, fl), '#ffffff');
    P.p(6 + (fl > 0 ? 1 : 0), 5, '#e8f7ff');
    P.r(6, 0, 2, 3, '#4a4a5c');
  }));
}

function brazier(lit, f) {
  return finish(paint(16, 24, (P) => {
    P.r(3, 17, 2, 6, '#2a2a36'); P.r(11, 17, 2, 6, '#2a2a36'); P.r(7, 17, 2, 5, '#3a3a48');
    P.ell(8, 14, 7, 3, '#3a3a48'); P.r(1, 12, 14, 3, '#4a4a5c'); P.r(1, 12, 14, 1, '#6a6a80');
    if (lit) {
      const h = [0, 1, 2, 1][f];
      P.ell(8, 11, 5, 2, '#ff7a2a');
      P.r(4, 6 + h, 8, 6 - h, '#ff9a3a');
      P.r(5, 3 + h, 6, 5, '#ffb347'); P.r(6, 1 + (h % 2), 4, 4, '#ffd56b');
      P.r(7, 4 + h, 2, 6, '#fff2b0');
      P.p(4 + (f % 3), 2, '#ffd56b');
    } else {
      P.r(3, 11, 10, 2, '#2a1e1e'); P.p(5, 11, '#5a3a2a'); P.p(9, 11, '#5a3a2a');
    }
  }));
}

function gate() {
  return finish(paint(48, 36, (P) => {
    P.r(0, 0, 48, 4, '#3a3c4a'); P.r(0, 0, 48, 1, '#5a5c6e');
    for (let x = 3; x < 46; x += 6) { P.r(x, 4, 2, 30, '#5d6072'); P.r(x, 4, 1, 30, '#8a8ea0'); P.r(x, 33, 2, 3, '#3a3c4a'); }
    P.r(0, 14, 48, 2, '#4a4c5c'); P.r(0, 26, 48, 2, '#4a4c5c');
  }));
}

function stairs(up) {
  return paint(16, 16, (P) => {
    for (let i = 0; i < 4; i++) {
      const y = i * 4;
      const shade = up ? ['#3a3c4a', '#4a4c5c', '#5a5d6e', '#6a6d80'][i] : ['#6a6d80', '#55586a', '#40424f', '#2a2b35'][i];
      P.r(1, y, 14, 4, shade);
      P.r(1, y, 14, 1, up ? '#8a8ea0' : '#6a6d80');
    }
    P.r(0, 0, 1, 16, '#2a2b35'); P.r(15, 0, 1, 16, '#2a2b35');
  });
}

function bed() {
  return finish(paint(16, 30, (P) => {
    P.r(1, 0, 14, 6, '#6b4628'); P.r(1, 0, 14, 1, '#8a5c38');
    P.r(1, 6, 14, 22, '#8a5c38');
    P.r(2, 7, 12, 6, '#f0ece2'); P.r(3, 8, 10, 3, '#ffffff');
    P.r(2, 13, 12, 14, '#3f6aa8'); P.r(2, 13, 12, 2, '#5f8ac8');
    for (let y = 17; y < 27; y += 4) P.r(2, y, 12, 1, '#2f5288');
    P.r(1, 27, 14, 3, '#5d3c24');
  }));
}

function table(w = 2) {
  return finish(paint(w * 16, 22, (P) => {
    const W = w * 16;
    P.r(2, 14, 2, 8, '#5d3c24'); P.r(W - 4, 14, 2, 8, '#5d3c24');
    P.r(0, 4, W, 11, '#9a6a42'); P.r(0, 4, W, 2, '#b8885a'); P.r(0, 14, W, 2, '#6b4628');
    for (let x = 4; x < W; x += 7) P.r(x, 7, 1, 6, '#875a36');
    // objetos sobre la mesa
    P.r(5, 1, 4, 5, '#d9d2c2'); P.r(5, 1, 4, 1, '#f2ece0');
    P.r(W - 10, 3, 6, 3, '#a8414b'); P.r(W - 9, 1, 2, 2, '#ffd56b');
  }));
}

function chair() {
  return finish(paint(12, 16, (P) => {
    P.r(1, 0, 10, 8, '#7f5433'); P.r(2, 1, 8, 6, '#94643e');
    P.r(1, 8, 10, 3, '#9a6a42'); P.r(1, 11, 2, 5, '#5d3c24'); P.r(9, 11, 2, 5, '#5d3c24');
  }));
}

function shelf() {
  return finish(paint(32, 34, (P) => {
    P.r(0, 0, 32, 34, '#6b4628'); P.r(2, 2, 28, 30, '#3a2418');
    const cols = ['#a8414b', '#3f6aa8', '#4f8a3e', '#d9a441', '#7a52b0', '#c4a274'];
    for (let row = 0; row < 3; row++) {
      const y = 3 + row * 10;
      let x = 3;
      while (x < 28) {
        const bw = 2 + Math.floor(hash(x, row, 5) * 3), bh = 6 + Math.floor(hash(x, row, 6) * 3);
        P.r(x, y + 9 - bh, bw, bh, cols[Math.floor(hash(x, row, 7) * cols.length)]);
        P.p(x, y + 9 - bh, '#ffffff33');
        x += bw + (hash(x, row, 8) < 0.2 ? 2 : 0);
      }
      P.r(2, y + 9, 28, 1, '#8a5c38');
    }
  }));
}

function fireplace(f) {
  return finish(paint(32, 34, (P) => {
    P.r(0, 2, 32, 32, '#6d6a72'); P.r(0, 0, 32, 4, '#8e8b93');
    for (let y = 6; y < 34; y += 5) for (let x = (y % 10 ? 0 : 4); x < 32; x += 8) P.r(x, y, 1, 4, '#4c4a54');
    for (let y = 5; y < 34; y += 5) P.r(0, y, 32, 1, '#4c4a54');
    P.r(6, 14, 20, 20, '#140c10');
    P.r(8, 28, 16, 3, '#4a3020');
    const h = [0, 1, 2, 1][f];
    P.r(9, 20 + h, 14, 8 - h, '#ff7a2a'); P.r(11, 17 + h, 10, 9, '#ffb347');
    P.r(13, 15 + (h % 2), 6, 8, '#ffd56b'); P.r(15, 19 + h, 2, 6, '#fff2b0');
  }));
}

function barrel() {
  return finish(paint(14, 18, (P) => {
    P.ell(7, 9, 6, 8, '#8a5c38'); P.r(1, 3, 12, 12, '#8a5c38');
    P.r(3, 2, 2, 14, '#a8744a');
    P.r(1, 4, 12, 1, '#4a4c56'); P.r(1, 13, 12, 1, '#4a4c56');
    P.ell(7, 2, 5, 1, '#6b4628');
  }));
}

function crate() {
  return finish(paint(16, 16, (P) => {
    P.r(1, 2, 14, 13, '#9a6a42'); P.r(1, 2, 14, 2, '#b8885a');
    P.r(1, 2, 2, 13, '#6b4628'); P.r(13, 2, 2, 13, '#6b4628'); P.r(1, 13, 14, 2, '#6b4628');
    P.line(3, 4, 12, 13, '#6b4628');
  }));
}

function counter(mask) {
  return paint(16, 24, (P) => {
    P.r(0, 6, 16, 18, '#7f5433');
    P.r(0, 4, 16, 6, '#a8744a'); P.r(0, 4, 16, 1, '#c4945e'); P.r(0, 10, 16, 1, '#5d3c24');
    for (let x = 2; x < 16; x += 5) P.r(x, 12, 1, 10, '#6b4628');
    if (!(mask & 8)) P.r(0, 4, 1, 20, '#4a3020');
    if (!(mask & 2)) P.r(15, 4, 1, 20, '#4a3020');
    P.r(0, 22, 16, 2, '#4a3020');
  });
}

function plant() {
  return finish(paint(14, 20, (P) => {
    P.r(3, 12, 8, 7, '#a8574a'); P.r(3, 12, 8, 2, '#c47060'); P.r(4, 18, 6, 1, '#7a3a30');
    P.circ(7, 7, 5, '#3c8042'); P.circ(5, 5, 3, '#579c4e'); P.circ(9, 4, 2, '#7cba60'); P.p(7, 1, '#7cba60');
  }));
}

function scarecrow() {
  return finish(paint(22, 34, (P) => {
    P.r(10, 12, 2, 22, '#6b4628');
    P.r(2, 14, 18, 2, '#6b4628');
    P.r(6, 12, 10, 10, '#8a6d3b'); P.r(6, 12, 10, 2, '#a8894f'); P.r(7, 22, 8, 3, '#8a6d3b');
    P.r(1, 15, 3, 3, '#e0c070'); P.r(18, 15, 3, 3, '#e0c070');
    P.circ(11, 7, 4, '#e8d9b0'); P.r(9, 6, 1, 1, '#3a2a20'); P.r(13, 6, 1, 1, '#3a2a20'); P.r(9, 9, 5, 1, '#3a2a20');
    P.r(5, 3, 12, 2, '#5d4a2a'); P.r(7, 0, 8, 3, '#5d4a2a');
    P.p(12, 1, '#b33a3a');
  }));
}

function lighthouse() {
  const lights = [];
  const img = finish(paint(64, 168, (P) => {
    // torre troncocónica con franjas y sombreado cilíndrico (luz desde la izquierda)
    const BAY = [0, 2, 3, 1];
    for (let y = 40; y < 156; y++) {
      const t = (y - 40) / 116;
      const half = Math.round(17 + t * 9);
      const band = Math.floor((y - 40) / 18) % 2;
      const by = (y - 40) % 18;
      const base = band ? '#b8423a' : '#e2dccf';
      for (let x = 32 - half; x < 32 + half; x++) {
        const nx = (x + 0.5 - 32) / half;            // -1 (izq.) … 1 (der.)
        let v = 1.35 - (nx + 1) * 1.25 + (BAY[(x & 1) + 2 * (y & 1)] - 1.5) * 0.18;
        if (by === 0) v += 0.6;                       // arista superior de cada franja
        if (by === 17) v -= 0.8;                      // junta bajo la franja
        P.p(x, y, tone(base, Math.max(-3, Math.min(2, Math.round(v))), 0.5));
      }
    }
    // basamento de sillares
    for (let y = 150; y < 168; y++) for (let x = 2; x < 62; x++) {
      const row = (y - 150) >> 2, lx = (x + (row & 1 ? 4 : 0)) & 7, ly = (y - 150) & 3;
      const b = hash((x + (row & 1 ? 4 : 0)) >> 3, row, 61) < 0.5 ? '#6d6a72' : '#66636e';
      const shadeX = x > 50 ? -1 : 0;
      P.p(x, y, ly === 3 || lx === 7 ? '#3a3842' : tone(b, (ly === 0 ? 1 : 0) + shadeX));
    }
    // puerta
    P.r(25, 140, 14, 28, '#3a2418'); P.r(26, 141, 12, 27, '#0e0a10'); P.r(25, 138, 14, 3, '#4c4a54');
    // ventanitas
    for (const y of [70, 104]) { P.r(29, y, 6, 9, '#2a2a36'); P.r(30, y + 1, 4, 7, '#141420'); }
    // galería
    P.r(8, 34, 48, 6, '#3a3a48'); P.r(8, 34, 48, 1, '#5a5a6e'); P.r(8, 39, 48, 1, '#24242e');
    P.r(8, 40, 48, 2, 'rgba(10,6,20,0.45)');
    for (let x = 9; x < 56; x += 4) { P.r(x, 28, 1, 6, '#3a3a48'); P.p(x, 28, '#5a5a6e'); }
    P.r(8, 27, 48, 1, '#4a4a5c');
    // linterna (apagada) con reflejos en el cristal, y cúpula sombreada
    P.r(18, 12, 28, 16, '#1e2030'); for (let x = 18; x < 46; x += 7) P.r(x, 12, 1, 16, '#3a3a48');
    P.r(21, 14, 2, 12, '#34395a'); P.r(23, 14, 1, 6, '#4a5280'); P.r(40, 15, 1, 8, '#2a2e48');
    P.r(16, 8, 32, 4, '#3a3a48'); P.r(16, 8, 32, 1, '#565670'); P.r(16, 11, 32, 1, '#24242e');
    for (let y = 0; y < 8; y++) {
      const w = 4 + y * 2;
      for (let x = 32 - w; x < 32 + w; x++) {
        const nx = (x + 0.5 - 32) / w;
        P.p(x, y, tone('#2e2e3c', Math.round(1 - (nx + 1) * 1.1 + ((x + y) & 1) * 0.3), 0.5));
      }
    }
    P.r(31, 0, 2, 2, '#e2b04a');
  }));
  lights.push([32, 20]);
  return { img, lights };
}

function greatLamp(lit, f) {
  return finish(paint(48, 52, (P) => {
    // pedestal
    P.r(8, 40, 32, 12, '#6a6d80'); P.r(8, 40, 32, 2, '#8a8da0'); P.r(4, 48, 40, 4, '#44465a');
    // armazón de latón
    P.r(10, 8, 28, 32, '#7a5a2a'); P.r(12, 10, 24, 28, lit ? '#ffcf6b' : '#1a1c2c');
    for (let x = 12; x < 36; x += 6) P.r(x, 10, 1, 28, '#5a3e1a');
    P.r(10, 6, 28, 3, '#b08a3a'); P.r(14, 2, 20, 4, '#9a7630'); P.r(22, 0, 4, 2, '#e2b04a');
    P.r(10, 38, 28, 3, '#b08a3a');
    if (lit) {
      const h = [0, 1, 2, 1][f];
      P.r(17, 18 + h, 14, 18 - h, '#ff9a3a'); P.r(19, 14 + h, 10, 18, '#ffd56b'); P.r(22, 12 + (h % 2), 4, 20, '#fffbe0');
    } else {
      P.r(20, 30, 8, 6, '#2a2030'); P.p(22, 31, '#4a3040'); P.p(25, 32, '#4a3040');
      P.r(14, 12, 3, 10, '#2c3048');
    }
  }));
}

function herbs() {
  return finish(paint(16, 14, (P) => {
    P.r(0, 8, 16, 6, '#6b4628'); P.r(0, 8, 16, 1, '#8a5c38');
    for (let i = 1; i < 16; i += 3) { P.r(i, 3 + (i % 2), 2, 6, '#4f8a3e'); P.p(i, 2 + (i % 2), '#8cc264'); if (i % 2) P.p(i + 1, 3, '#d9d2ff'); }
  }));
}

function cauldron(f) {
  return finish(paint(18, 18, (P) => {
    P.ell(9, 11, 8, 6, '#2a2a36'); P.ell(9, 7, 7, 2, '#3a3a48'); P.ell(9, 7, 5, 1, '#6aa64e');
    P.p(6 + (f % 3), 5, '#8cc264'); P.p(11 - (f % 2), 4, '#8cc264');
    P.r(2, 16, 3, 2, '#2a2a36'); P.r(13, 16, 3, 2, '#2a2a36');
  }));
}

function hat() {
  return finish(paint(16, 10, (P) => {
    P.r(1, 6, 14, 3, '#223656'); P.r(4, 2, 8, 5, '#34507a'); P.r(4, 2, 8, 1, '#4a6a9a'); P.r(4, 5, 8, 1, '#d8c9a0');
  }));
}

function sparkle(f) {
  return paint(8, 8, (P) => {
    const s = [1, 2, 3, 2][f];
    P.p(4, 4, '#ffffff');
    for (let i = 1; i <= s; i++) { P.p(4 - i, 4, '#fff2b0'); P.p(4 + i, 4, '#fff2b0'); P.p(4, 4 - i, '#fff2b0'); P.p(4, 4 + i, '#fff2b0'); }
  });
}


// ------------------------------------------------------------------ Capítulo II

/** Espejo giratorio sobre un zócalo. state 0 = «/», 1 = «\». */
function mirror(state) {
  return finish(paint(16, 28, (P) => {
    P.r(2, 20, 12, 7, '#5d6072'); P.r(2, 20, 12, 1, '#8a8ea0'); P.r(2, 26, 12, 1, '#3a3c4a');
    P.r(3, 15, 2, 6, '#7a5a2a'); P.r(11, 15, 2, 6, '#7a5a2a');
    const [x0, y0, x1, y1] = state ? [2, 4, 13, 17] : [2, 17, 13, 4];
    P.stroke(x0, y0, x1, y1, 2.2, 2.2, '#9a7a3a');
    P.stroke(x0, y0, x1, y1, 1.2, 1.2, '#d8e4f0');
    P.line(x0 + (state ? 2 : 2), y0 + (state ? 1 : -1), x1 - 3, y1 + (state ? -2 : 2), '#ffffff');
  }));
}

function pedestal(lit, f) {
  return finish(paint(16, 26, (P) => {
    P.r(3, 12, 10, 12, '#6a6d80'); P.r(4, 12, 3, 12, '#8a8da0'); P.r(11, 12, 2, 12, '#44465a');
    P.r(1, 22, 14, 4, '#55586a'); P.r(1, 22, 14, 1, '#8a8ea0');
    P.r(2, 9, 12, 3, '#9a7a3a'); P.r(2, 9, 12, 1, '#d8b060');
    if (lit) {
      const h = [0, 1, 0, -1][f];
      P.r(5, 2, 6, 7, '#3a3a48'); P.r(6, 3, 4, 5, '#fff0a0'); P.r(7, 3 + Math.max(0, h), 2, 3, '#ffffff');
      P.r(6, 0, 4, 2, '#4a4a5c'); P.r(4, 8, 8, 1, '#9ae8ff');
    } else {
      P.ell(8, 9, 4, 1, '#2a2a36');
    }
  }));
}

function sunCrystal(lit, f) {
  return finish(paint(16, 32, (P) => {
    P.r(3, 24, 10, 7, '#5d6072'); P.r(3, 24, 10, 1, '#8a8ea0');
    P.r(5, 20, 6, 4, '#9a7a3a'); P.r(5, 20, 6, 1, '#d8b060');
    const g = lit ? [['#ffd56b', '#fff2b0', '#ffffff'], ['#ffcf6b', '#ffe9a0', '#ffffff']][f % 2] : ['#3a4458', '#5a6a86', '#8a9ab8'];
    P.poly([[8, 1], [13, 10], [8, 21], [3, 10]], g[0]);
    P.poly([[8, 1], [8, 21], [3, 10]], g[1]);
    P.line(8, 3, 5, 10, g[2]);
  }));
}

function sealDoor() {
  return finish(paint(48, 40, (P) => {
    P.r(0, 0, 48, 40, '#4d4f5e');
    for (let y = 0; y < 40; y += 8) P.r(0, y, 48, 1, '#3a3c4a');
    P.r(23, 0, 2, 40, '#2c2c38');
    P.r(0, 0, 48, 2, '#767a90'); P.r(0, 38, 48, 2, '#2a2834');
    // sol grabado
    P.circ(24, 18, 9, '#9a7a3a'); P.circ(24, 18, 7, '#6a5a3a'); P.circ(24, 18, 4, '#c9963a');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; P.line(24 + Math.cos(a) * 10, 18 + Math.sin(a) * 10, 24 + Math.cos(a) * 13, 18 + Math.sin(a) * 13, '#9a7a3a'); }
  }));
}

const MURALS = [
  // 0: farolillos alrededor de una sombra encadenada
  (P) => { P.circ(16, 7, 4, '#2a2a36'); for (const x of [4, 9, 23, 28]) { P.r(x, 4, 2, 7, '#8a8ea0'); P.p(x, 3, '#ffd56b'); } P.line(10, 7, 12, 7, '#6a6d80'); P.line(20, 7, 22, 7, '#6a6d80'); },
  // 1: una gema sostenida por manos sobre un pueblo arrodillado
  (P) => { P.poly([[16, 1], [19, 5], [16, 9], [13, 5]], '#c9963a'); P.r(11, 6, 3, 2, '#8a8ea0'); P.r(19, 6, 3, 2, '#8a8ea0'); for (let x = 3; x < 30; x += 4) P.r(x, 10, 2, 3, '#6a6d80'); },
  // 2: un sol naciente sobre el mar
  (P) => { P.circ(16, 10, 5, '#c9963a'); P.r(2, 10, 28, 4, '#3a3c4a'); for (let i = 0; i < 5; i++) P.line(16, 10, 6 + i * 5, 1, '#9a7a3a'); },
  // 3: figuras que entran en una torre y no salen
  (P) => { P.r(13, 1, 6, 12, '#6a6d80'); P.r(15, 9, 2, 4, '#2a2a36'); for (const x of [3, 7, 23, 27]) { P.r(x, 7, 2, 6, '#8a8ea0'); P.p(x, 6, '#8a8ea0'); } },
  // 4: tres campanas bajo un arco (placa del Canto de Vísperas)
  (P) => { P.r(3, 2, 26, 1, '#6a6d80'); for (const [x, r] of [[8, 4], [16, 3], [24, 2]]) { P.line(x, 2, x, 4, '#6a6d80'); P.poly([[x - r, 5 + r * 2], [x - r + 1, 5], [x + r - 1, 5], [x + r, 5 + r * 2]], '#c9963a'); } for (let x = 4; x < 29; x += 3) P.p(x, 13, '#8a8ea0'); },
  // 5: un farero en lo alto de una torre; su sombra se alarga hasta el mar
  (P) => { P.r(6, 3, 5, 10, '#6a6d80'); P.r(7, 1, 3, 2, '#c9963a'); P.p(8, 0, '#ffd56b'); P.line(11, 12, 29, 12, '#2a2a36'); P.line(11, 11, 28, 9, '#3a3c4a'); for (let x = 14; x < 30; x += 4) P.p(x, 13, '#3a5a7a'); },
];
function mural(scene) {
  return paint(32, 15, (P) => {
    P.r(0, 0, 32, 15, '#3a3c4a'); P.r(1, 1, 30, 13, '#555868');
    MURALS[scene % MURALS.length](P);
    P.r(0, 0, 32, 1, '#767a90'); P.r(0, 14, 32, 1, '#2a2834');
  });
}

function statue() {
  return finish(paint(18, 38, (P) => {
    P.r(2, 30, 14, 8, '#5d6072'); P.r(2, 30, 14, 1, '#8a8ea0');
    P.poly([[5, 30], [13, 30], [12, 14], [6, 14]], '#7a7d8e');
    P.r(6, 14, 2, 16, '#9a9dae');
    P.circ(9, 10, 4, '#7a7d8e'); P.circ(8, 9, 2, '#9a9dae');
    P.poly([[4, 10], [9, 3], [14, 10]], '#6a6d80');
    P.line(13, 16, 16, 20, '#7a7d8e'); P.r(14, 20, 4, 5, '#6a6d80'); P.r(15, 21, 2, 3, '#3a3c4a');
  }));
}

function brokenPillar() {
  return finish(paint(16, 22, (P) => {
    P.r(3, 6, 10, 13, '#585a6a'); P.r(4, 6, 3, 13, '#70738a'); P.r(11, 6, 2, 13, '#44465a');
    P.poly([[3, 6], [6, 2], [9, 5], [11, 1], [13, 6]], '#585a6a');
    P.r(2, 18, 12, 3, '#6a6d80'); P.r(1, 20, 14, 2, '#44465a');
    P.r(13, 17, 3, 2, '#5d6072');
  }));
}

/** Boca de una entrada: oscuridad que se espesa hacia el fondo, con jambas de piedra. */
function doorway(w, h) {
  return paint(w * 16, h * 16, (P) => {
    const W2 = w * 16, H2 = h * 16;
    for (let y = 0; y < H2; y++) {
      const k = 1 - y / H2; // más oscuro arriba, al fondo del pasillo
      const c = k > 0.75 ? '#06050a' : k > 0.5 ? '#0d0b14' : k > 0.25 ? '#16141e' : '#22202c';
      P.r(2, y, W2 - 4, 1, c);
    }
    // escalones que bajan hacia la oscuridad
    for (let i = 0; i < 3; i++) { const yy = H2 - 4 - i * 5; P.r(3 + i * 2, yy, W2 - 6 - i * 4, 1, i ? '#2e2c3a' : '#44424f'); }
    P.r(0, 0, 2, H2, '#4a4c5a'); P.r(W2 - 2, 0, 2, H2, '#33343f');
    P.r(0, 0, W2, 2, '#2a2a34');
  });
}

function campfire(f) {
  return finish(paint(16, 16, (P) => {
    P.line(2, 14, 13, 10, '#5d3e26'); P.line(3, 10, 14, 14, '#6b4628');
    for (const [x, y] of [[1, 13], [14, 13], [8, 15], [4, 15], [11, 15]]) P.r(x, y, 2, 1, '#6d6a72');
    const h = [0, 1, 2, 1][f];
    P.r(5, 7 + h, 6, 6 - h, '#ff7a2a'); P.r(6, 4 + h, 4, 6, '#ffb347'); P.r(7, 2 + (h % 2), 2, 5, '#ffd56b'); P.p(7, 8, '#fff2b0');
  }));
}

function altar() {
  return finish(paint(48, 24, (P) => {
    P.r(2, 8, 44, 16, '#5d6072'); P.r(2, 8, 44, 2, '#8a8ea0'); P.r(2, 22, 44, 2, '#3a3c4a');
    P.r(4, 6, 40, 3, '#6a6d80'); P.r(4, 6, 40, 1, '#9a9dae');
    for (let x = 6; x < 44; x += 8) P.r(x, 12, 4, 8, '#4d4f5e');
    P.ell(24, 6, 5, 2, '#2a2a36'); P.ell(24, 6, 3, 1, '#3a2030');
  }));
}

// ------------------------------------------------------------------ Capítulo III

/** Campana en su yugo de madera. size: 0 menor, 1 mediana, 2 mayor. */
function bell(size, f) {
  return finish(paint(20, 34, (P) => {
    P.r(1, 0, 18, 3, '#6b4628'); P.r(1, 0, 18, 1, '#9a6a42');
    P.r(2, 3, 2, 29, '#5d3c24'); P.r(16, 3, 2, 29, '#5d3c24'); P.r(1, 30, 18, 4, '#4a3020');
    const r = [3, 4, 6][size], top = 5, sw = [0, 1, 0, -1][f];
    P.r(9, 3, 2, 2, '#3a3c4a');
    const bx = 10 + sw;
    P.poly([[bx - r, top + r * 2 + 2], [bx - r + 2, top], [bx + r - 2, top], [bx + r, top + r * 2 + 2]], '#a8742a');
    P.r(bx - r - 1, top + r * 2 + 1, r * 2 + 2, 2, '#c9963a');
    P.line(bx - r + 2, top + 1, bx - r + 1, top + r * 2, '#e2b04a');
    P.r(bx - 1, top + r * 2 + 3, 2, 2, '#4a3a2a');
    // cuerda
    P.r(bx, top + r * 2 + 5, 1, 30 - (top + r * 2 + 5), '#c4a274');
  }));
}

/** Atril de madera; con libro (lit) o vacío. */
function lectern(lit, f) {
  return finish(paint(16, 26, (P) => {
    P.r(6, 12, 4, 12, '#6b4628'); P.r(6, 12, 1, 12, '#8a5c38'); P.r(3, 22, 10, 3, '#4a3020');
    P.poly([[1, 12], [15, 12], [13, 6], [3, 6]], '#8a5c38'); P.r(1, 12, 14, 1, '#5d3c24');
    if (lit) {
      P.poly([[3, 11], [8, 10], [8, 5], [4, 6]], '#f0e6cc'); P.poly([[8, 10], [13, 11], [12, 6], [8, 5]], '#e0d4b4');
      P.r(8, 5, 1, 6, '#8a6a4a');
      for (let i = 0; i < 3; i++) { P.r(4, 7 + i, 3, 1, '#8a7a6a'); P.r(9, 7 + i, 3, 1, '#8a7a6a'); }
      P.p(6 + (f % 2), 3, '#ffd56b'); P.p(10 - (f % 2), 2, '#fff2b0');
    }
  }));
}

/** Candelabro de tres velas. */
function candles(f) {
  return finish(paint(16, 24, (P) => {
    P.r(7, 10, 2, 12, '#8a6a2a'); P.r(4, 21, 8, 2, '#6a5020'); P.r(3, 23, 10, 1, '#4a3a1a');
    P.r(2, 10, 12, 1, '#a8842a'); P.r(2, 8, 1, 2, '#a8842a'); P.r(13, 8, 1, 2, '#a8842a');
    for (const [x, h] of [[2, 4], [7, 6], [13, 4]]) {
      P.r(x - 1, 10 - h, 3, h, '#f0e8d4'); P.r(x - 1, 10 - h, 1, h, '#ffffff');
      const fl = (f + x) % 3;
      P.r(x, 7 - h - fl % 2, 1, 2 + (fl === 1 ? 1 : 0), '#ffb347'); P.p(x, 8 - h, '#fff2b0');
    }
  }));
}

function bookpile() {
  return finish(paint(16, 14, (P) => {
    const cols = ['#8a2f3a', '#2f4f8a', '#a8742a', '#3f6a34', '#5a3a7a'];
    for (let i = 0; i < 5; i++) {
      const w = 12 - (i % 2) * 2 - Math.floor(i / 2), x = 2 + (i % 2) + (i === 4 ? 2 : 0), y = 11 - i * 2;
      P.r(x, y, w, 2, cols[i]); P.r(x, y, w, 1, '#f0e6cc'); P.r(x + w - 1, y, 1, 2, '#5a4030');
    }
    P.poly([[9, 1], [14, 3], [13, 4], [8, 2]], '#e0d4b4');
  }));
}

/** Banco de madera de la capilla. */
function bench() {
  return finish(paint(32, 16, (P) => {
    P.r(1, 2, 30, 4, '#7f5433'); P.r(1, 2, 30, 1, '#a8744a');
    P.r(1, 8, 30, 3, '#8a5c38'); P.r(1, 8, 30, 1, '#a8744a');
    for (const x of [2, 15, 28]) P.r(x, 6, 2, 10, '#5d3c24');
  }));
}

/** Zarzas de sombra que tapan una puerta. */
function thornWall(f) {
  return finish(paint(48, 36, (P) => {
    const sway = [0, 1, 0, -1][f];
    for (let i = 0; i < 26; i++) {
      const x0 = 2 + (i * 17) % 44, y0 = 35 - (i * 7) % 14;
      const x1 = x0 + Math.round(Math.sin(i * 1.7) * 10) + sway, y1 = 2 + (i * 11) % 18;
      P.stroke(x0, y0, x1, y1, 2.2, 1, i % 3 ? '#2a1640' : '#3c2058');
      for (let k = 1; k < 4; k++) {
        const tx = x0 + ((x1 - x0) * k) / 4, ty = y0 + ((y1 - y0) * k) / 4;
        P.line(tx, ty, tx + (k % 2 ? 3 : -3), ty - 2, '#5a3a86');
      }
    }
    for (const [x, y] of [[10, 14], [30, 9], [38, 22], [20, 26]]) { P.r(x, y, 2, 2, '#ff5f86'); P.p(x, y, '#ffd0dc'); }
  }));
}

/** Puerta del archivo: hierro negro con tres cerraduras en forma de libro. */
function archiveDoor() {
  return finish(paint(48, 40, (P) => {
    P.r(0, 0, 48, 40, '#2e2a34');
    for (let y = 2; y < 40; y += 6) P.r(0, y, 48, 1, '#3e3a46');
    for (let x = 4; x < 48; x += 10) P.r(x, 0, 1, 40, '#1e1a24');
    P.r(0, 0, 48, 2, '#5a5666'); P.r(0, 38, 48, 2, '#18141c');
    for (const x of [8, 21, 34]) {
      P.r(x, 14, 7, 10, '#6a5020'); P.r(x + 1, 15, 5, 8, '#1a1418'); P.r(x + 3, 15, 1, 8, '#4a3a2a');
    }
    P.r(23, 28, 2, 6, '#1a1418');
  }));
}

/** Catálogo de objetos: devuelve { frames, ox, oy, light? } para dibujar en (tx*16+ox, ty*16+oy). */
export function objectArt(type, opts = {}) {
  const pal = PALETTES[opts.palette || 'village'];
  const v = opts.variant || 0;
  switch (type) {
    case 'tree': return cached(`tree:${opts.palette}:${v % 3}`, () => ({ frames: [treeRound(pal, 11 + (v % 3) * 7)], ox: -9, oy: -26 }));
    case 'pine': return cached(`pine:${opts.palette}:${v % 2}`, () => ({ frames: [treePine(pal, 5 + (v % 2) * 9)], ox: -7, oy: -30 }));
    case 'bush': return cached(`bush:${opts.palette}:${v % 2}`, () => ({ frames: [bush(pal, v % 2)], ox: -1, oy: 1 }));
    case 'rock': return cached('rock', () => ({ frames: [rock()], ox: -1, oy: 3 }));
    case 'stump': return cached(`stump:${opts.palette}`, () => ({ frames: [stump(pal)], ox: 0, oy: 2 }));
    case 'fence': return cached(`fence:${opts.mask}`, () => ({ frames: [fence(opts.mask)], ox: 0, oy: -3 }));
    case 'lamp': return cached('lamp', () => ({ frames: [lampPost()], ox: 0, oy: -24, light: { x: 8, y: -17, r: 46, c: [255, 196, 120] } }));
    case 'pillar': return cached('pillar', () => ({ frames: [pillar()], ox: -1, oy: -19 }));
    case 'balustrade': return cached(`bal:${opts.mask}`, () => ({ frames: [balustrade(opts.mask)], ox: 0, oy: -4 }));
    case 'house': {
      const key = `house:${opts.w}:${opts.h}:${opts.door}:${opts.roof}`;
      return cached(key, () => {
        const roofs = {
          red: ['#a8443a', '#943a32', '#6b2620', '#c45a4a'],
          blue: ['#3f5a8a', '#354e7a', '#24365a', '#5a78a8'],
          green: ['#4a7a4a', '#3f6b3f', '#2a4a2a', '#6a9a5a'],
          brown: ['#8a5a3a', '#7a4e30', '#553420', '#a8744a'],
          snow: ['#e6eef6', '#d0dae6', '#a4b0c2', '#ffffff'],
        };
        const { img, lights } = house(opts.w, opts.h, opts.door, roofs[opts.roof || 'red'], ['#e6d6b8', '#cdbb9a']);
        return { frames: [img], ox: -5, oy: opts.h * 16 - img.height + 1, w: opts.w, h: opts.h, lights: lights.map(([x, y]) => ({ x: x - 5, y: y + opts.h * 16 - img.height + 1, r: 30, c: [255, 200, 120], i: 0.8 })) };
      });
    }
    case 'well': return cached('well', () => ({ frames: [well()], ox: -1, oy: -10, w: 2, h: 2 }));
    case 'sign': return cached('sign', () => ({ frames: [sign()], ox: -1, oy: -3 }));
    case 'chest': return cached(`chest:${!!opts.open}`, () => ({ frames: [chest(!!opts.open)], ox: -1, oy: -1 }));
    case 'save': return cached('save', () => ({ frames: [0, 1, 2, 3].map(saveLantern), ox: 0, oy: -16, fps: 6, light: { x: 8, y: -8, r: 52, c: [150, 200, 255], i: 1 } }));
    case 'brazier': return cached(`brazier:${!!opts.lit}`, () => ({ frames: opts.lit ? [0, 1, 2, 3].map((f) => brazier(true, f)) : [brazier(false, 0)], ox: -1, oy: -10, fps: 8,
      light: opts.lit ? { x: 8, y: -4, r: 64, c: [255, 160, 80], i: 1, flicker: true } : null }));
    case 'gate': return cached('gate', () => ({ frames: [gate()], ox: -1, oy: -22, w: 3, h: 1 }));
    case 'stairsUp': return cached('stairsUp', () => ({ frames: [stairs(true)], ox: 0, oy: 0, ground: true, solid: false }));
    case 'stairsDown': return cached('stairsDown', () => ({ frames: [stairs(false)], ox: 0, oy: 0, ground: true, solid: false }));
    case 'bed': return cached('bed', () => ({ frames: [bed()], ox: -1, oy: 0, w: 1, h: 2 }));
    case 'table': return cached(`table:${opts.w || 2}`, () => ({ frames: [table(opts.w || 2)], ox: -1, oy: -8, w: opts.w || 2, h: 1 }));
    case 'chair': return cached('chair', () => ({ frames: [chair()], ox: 1, oy: -2 }));
    case 'shelf': return cached('shelf', () => ({ frames: [shelf()], ox: -1, oy: -20, w: 2, h: 1 }));
    case 'fireplace': return cached('fireplace', () => ({ frames: [0, 1, 2, 3].map(fireplace), ox: -1, oy: -20, fps: 8, w: 2, h: 1, light: { x: 16, y: 2, r: 72, c: [255, 150, 70], i: 1, flicker: true } }));
    case 'barrel': return cached('barrel', () => ({ frames: [barrel()], ox: 1, oy: -4 }));
    case 'crate': return cached('crate', () => ({ frames: [crate()], ox: -1, oy: -2 }));
    case 'counter': return cached(`counter:${opts.mask}`, () => ({ frames: [counter(opts.mask)], ox: 0, oy: -8 }));
    case 'plant': return cached('plant', () => ({ frames: [plant()], ox: 0, oy: -6 }));
    case 'scarecrow': return cached('scarecrow', () => ({ frames: [scarecrow()], ox: -4, oy: -20 }));
    case 'lighthouse': return cached('lighthouse', () => {
      const { img } = lighthouse();
      return { frames: [img], ox: 7, oy: 48 - img.height, w: 5, h: 3 };
    });
    case 'greatLamp': return cached(`glamp:${!!opts.lit}`, () => ({ frames: opts.lit ? [0, 1, 2, 3].map((f) => greatLamp(true, f)) : [greatLamp(false, 0)], ox: -1, oy: -22, fps: 8, w: 3, h: 2,
      light: opts.lit ? { x: 24, y: 0, r: 150, c: [255, 190, 100], i: 1.2, flicker: true } : null }));
    case 'herbs': return cached('herbs', () => ({ frames: [herbs()], ox: -1, oy: 0 }));
    case 'cauldron': return cached('cauldron', () => ({ frames: [0, 1, 2].map(cauldron), ox: -1, oy: -4, fps: 4 }));
    case 'hat': return cached('hat', () => ({ frames: [hat()], ox: -1, oy: 4, solid: false }));
    case 'mirror': return cached(`mirror:${opts.state ? 1 : 0}`, () => ({ frames: [mirror(opts.state ? 1 : 0)], ox: -1, oy: -14 }));
    case 'pedestal': return cached(`pedestal:${!!opts.lit}`, () => ({ frames: opts.lit ? [0, 1, 2, 3].map((f) => pedestal(true, f)) : [pedestal(false, 0)], ox: -1, oy: -12, fps: 6,
      light: opts.lit ? { x: 8, y: -6, r: 56, c: [255, 220, 150], i: 1, flicker: true } : null }));
    case 'sunCrystal': return cached(`sunc:${!!opts.lit}`, () => ({ frames: opts.lit ? [0, 1].map((f) => sunCrystal(true, f)) : [sunCrystal(false, 0)], ox: -1, oy: -18, fps: 4,
      light: opts.lit ? { x: 8, y: -6, r: 70, c: [255, 210, 120], i: 1.1, flicker: true } : { x: 8, y: -6, r: 18, c: [120, 150, 220], i: 0.4 } }));
    case 'sealDoor': return cached('sealDoor', () => ({ frames: [sealDoor()], ox: -1, oy: -26, w: 3, h: 1 }));
    case 'mural': return cached(`mural:${opts.scene || 0}`, () => ({ frames: [mural(opts.scene || 0)], ox: 0, oy: 0, ground: true, solid: false, w: 2, h: 1 }));
    case 'statue': return cached('statue', () => ({ frames: [statue()], ox: -2, oy: -24 }));
    case 'brokenPillar': return cached('brokenPillar', () => ({ frames: [brokenPillar()], ox: -1, oy: -8 }));
    case 'campfire': return cached('campfire', () => ({ frames: [0, 1, 2, 3].map(campfire), ox: -1, oy: -2, fps: 8, light: { x: 8, y: 6, r: 70, c: [255, 150, 70], i: 1, flicker: true } }));
    case 'altar': return cached('altar', () => ({ frames: [altar()], ox: -1, oy: -10, w: 3, h: 1 }));
    case 'doorway': return cached(`doorway:${opts.w}:${opts.h}`, () => ({ frames: [doorway(opts.w || 3, opts.h || 2)], ox: 0, oy: 0, ground: true, solid: false, w: opts.w || 3, h: opts.h || 2 }));
    case 'bell': return cached(`bell:${opts.size || 0}`, () => ({ frames: [0, 1, 2, 3].map((f) => bell(opts.size || 0, f)), ox: -2, oy: -18, fps: 2 }));
    case 'lectern': return cached(`lectern:${!!opts.lit}`, () => ({ frames: opts.lit ? [0, 1].map((f) => lectern(true, f)) : [lectern(false, 0)], ox: 0, oy: -10, fps: 3,
      light: opts.lit ? { x: 8, y: 0, r: 30, c: [255, 220, 150], i: 0.8 } : null }));
    case 'candles': return cached('candles', () => ({ frames: [0, 1, 2].map(candles), ox: 0, oy: -8, fps: 6, light: { x: 8, y: -2, r: 48, c: [255, 190, 110], i: 0.9, flicker: true } }));
    case 'bookpile': return cached('bookpile', () => ({ frames: [bookpile()], ox: 0, oy: 2 }));
    case 'bench': return cached('bench', () => ({ frames: [bench()], ox: 0, oy: 0, w: 2, h: 1 }));
    case 'thornWall': return cached('thornWall', () => ({ frames: [0, 1, 2, 3].map(thornWall), ox: 0, oy: -20, fps: 3, w: 3, h: 1, light: { x: 24, y: -4, r: 30, c: [200, 90, 255], i: 0.5 } }));
    case 'archiveDoor': return cached('archiveDoor', () => ({ frames: [archiveDoor()], ox: -1, oy: -26, w: 3, h: 1 }));
    case 'sparkle': return cached('sparkle', () => ({ frames: [0, 1, 2, 3].map(sparkle), ox: 4, oy: 4, fps: 6, solid: false }));
    default: return null;
  }
}

export const TILE = T;
export { makeCanvas, ctx2d };
