// Utilidades de dibujo de píxeles: lienzos, sprites desde cuadrículas, contornos y pintor procedural.

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  return c;
}

export function ctx2d(c) {
  const g = c.getContext('2d', { willReadFrequently: false });
  g.imageSmoothingEnabled = false;
  return g;
}

/** Crea un sprite a partir de filas de caracteres y una paleta { char: '#rrggbb' }. '.' y ' ' son transparentes. */
export function fromGrid(rows, pal) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const c = makeCanvas(w, h), g = ctx2d(c);
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const col = pal[row[x]];
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  }
  return c;
}

/** Dibuja una cuadrícula sobre un contexto existente (para componer capas). */
export function drawGrid(g, rows, pal, ox = 0, oy = 0) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const col = pal[row[x]];
      if (col) { g.fillStyle = col; g.fillRect(ox + x, oy + y, 1, 1); }
    }
  }
}

/** Añade un contorno de 1 px alrededor de los píxeles opacos. pad amplía el lienzo. */
export function outline(src, color = '#140e1c', pad = 1, diagonal = false) {
  const w = src.width + pad * 2, h = src.height + pad * 2;
  const c = makeCanvas(w, h), g = ctx2d(c);
  g.drawImage(src, pad, pad);
  const img = g.getImageData(0, 0, w, h), d = img.data;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  const [r, gg, b] = hex(color);
  const nb = diagonal ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (solid[i]) continue;
    for (const [dx, dy] of nb) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && solid[ny * w + nx]) {
        d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
        break;
      }
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

export function hex(color) {
  const n = parseInt(color.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function flipH(src) {
  const c = makeCanvas(src.width, src.height), g = ctx2d(c);
  g.translate(src.width, 0);
  g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

/** Silueta de un color (destellos de impacto, sombras). */
export function silhouette(src, color) {
  const c = makeCanvas(src.width, src.height), g = ctx2d(c);
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/** Rota 90° (sentido horario si cw). Exacto a nivel de píxel. */
export function rot90(src, cw = true) {
  const c = makeCanvas(src.height, src.width), g = ctx2d(c);
  g.translate(c.width / 2, c.height / 2);
  g.rotate(cw ? Math.PI / 2 : -Math.PI / 2);
  g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

/** Reemplaza colores de un sprite (intercambio de paleta). */
export function recolor(src, map) {
  const c = makeCanvas(src.width, src.height), g = ctx2d(c);
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  const pairs = Object.entries(map).map(([a, b]) => [hex(a), hex(b)]);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    for (const [[r, gg, b], to] of pairs) {
      if (d[i] === r && d[i + 1] === gg && d[i + 2] === b) { d[i] = to[0]; d[i + 1] = to[1]; d[i + 2] = to[2]; break; }
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Pintor procedural: primitivas a nivel de píxel sobre un lienzo nuevo. */
export function paint(w, h, fn) {
  const c = makeCanvas(w, h), g = ctx2d(c);
  fn(painter(g), g, c);
  return c;
}

export function painter(g) {
  const P = {
    g,
    p(x, y, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, 1, 1); },
    r(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, w | 0, h | 0); },
    circ(cx, cy, rad, col) {
      g.fillStyle = col;
      const r2 = rad * rad + rad * 0.6;
      for (let y = -Math.ceil(rad); y <= rad; y++) {
        let span = 0;
        while ((span + 1) * (span + 1) + y * y <= r2) span++;
        if (span * span + y * y <= r2) g.fillRect(Math.round(cx - span), Math.round(cy + y), span * 2 + 1, 1);
      }
    },
    ell(cx, cy, rx, ry, col) {
      g.fillStyle = col;
      for (let y = -ry; y <= ry; y++) {
        const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.5) * (ry + 0.5)))));
        g.fillRect(Math.round(cx - span), Math.round(cy + y), span * 2 + 1, 1);
      }
    },
    line(x0, y0, x1, y1, col) {
      g.fillStyle = col;
      x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        g.fillRect(x0, y0, 1, 1);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    },
  };
  return P;
}

/** Matriz de Bayer 4x4 normalizada para tramados. */
export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
