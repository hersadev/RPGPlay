// Utilidades de dibujo de píxeles: lienzos, sprites desde cuadrículas, contornos y pintor procedural.
import { hash } from './util.js';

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
    /** Polígono relleno por líneas de barrido: pts = [[x, y], ...]. */
    poly(pts, col) {
      g.fillStyle = col;
      const ys = pts.map((p) => p[1]);
      const y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
      for (let y = y0; y <= y1; y++) {
        const cy = y + 0.5, xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= cy && by > cy) || (by <= cy && ay > cy)) xs.push(ax + ((cy - ay) / (by - ay)) * (bx - ax));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const a = Math.round(xs[k]), b = Math.round(xs[k + 1]);
          if (b > a) g.fillRect(a, y, b - a, 1);
        }
      }
    },
    /** Trazo grueso: círculos de radio r a lo largo de la línea (miembros, colas, cuernos). */
    stroke(x0, y0, x1, y1, r0, r1 = r0, col) {
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        P.circ(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, col);
      }
    },
  };
  return P;
}

/** Matriz de Bayer 4x4 normalizada para tramados. */
export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// ------------------------------------------------------------------ Color de 16 bits
// Rampas con cambio de matiz: las luces tiran al amarillo y las sombras al violeta,
// como en el pixel art de consola de 16 bits, en lugar de oscurecer el mismo color.

export function toHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

function hsl2rgb(h, s, l) {
  h = (((h % 360) + 360) % 360) / 360;
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

function towardHue(h, target, amt) {
  const d = ((target - h + 540) % 360) - 180;
  return h + Math.sign(d) * Math.min(Math.abs(d), amt);
}

/**
 * Desplaza un color d tonos dentro de su rampa (d > 0 aclara, d < 0 oscurece).
 * Las sombras multiplican por un violeta y las luces se acercan a un crema cálido,
 * así el matiz se desplaza solo y los tonos oscuros no se saturan de más.
 */
export function shade(color, d, { step = 1, hue = 1 } = {}) {
  if (!d) return color;
  let [r, g, b] = hex(color);
  if (d < 0) {
    // factor por canal: el azul cae menos que el rojo y el verde → sombras frías
    const fr = 1 - 0.25 * step, fg = 1 - 0.28 * step, fb = 1 - (0.25 - 0.13 * hue) * step;
    for (let k = 0; k < -d; k++) { r *= fr; g *= fg; b *= fb; }
  } else {
    const [hr, hg, hb] = [255, 246 - 10 * hue, 214 - 40 * hue];
    for (let k = 0; k < d; k++) { const t = 0.3 * step; r += (hr - r) * t; g += (hg - g) * t; b += (hb - b) * t; }
  }
  return toHex(r, g, b);
}

/** Rampa de n tonos centrada en base (índice center). */
export function ramp(base, n = 5, center = 2, opts) {
  return Array.from({ length: n }, (_, i) => shade(base, i - center, opts));
}

/** Mezcla lineal entre dos colores hex (t = 0 → a, t = 1 → b). */
export function mix(a, b, t) {
  const [r1, g1, b1] = hex(a), [r2, g2, b2] = hex(b);
  return toHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

const OUT_DARK = '#120c1a';

/**
 * Contorno selectivo (sel-out): cada píxel del borde toma una versión oscura del color que bordea,
 * más clara en el lado iluminado (arriba-izquierda) y casi negra en el lado en sombra.
 */
export function selout(src, { pad = 1, dark = OUT_DARK, lit = 0.3, shadow = 0.65 } = {}) {
  const w = src.width + pad * 2, h = src.height + pad * 2;
  const c = makeCanvas(w, h), g = ctx2d(c);
  g.drawImage(src, pad, pad);
  const img = g.getImageData(0, 0, w, h), d = img.data;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  const memo = new Map();
  const edgeCol = (i, k) => {
    const key = (d[i * 4] << 16 | d[i * 4 + 1] << 8 | d[i * 4 + 2]) + ':' + k;
    if (!memo.has(key)) memo.set(key, hex(mix(shade(toHex(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]), -3), dark, k)));
    return memo.get(key);
  };
  const out = new Uint8ClampedArray(d);
  // [dx, dy, oscuridad]: el vecino está a la derecha/abajo → este borde mira a la luz
  const nb = [[1, 0, lit], [0, 1, lit], [-1, 0, shadow], [0, -1, shadow]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (solid[i]) continue;
    for (const [dx, dy, k] of nb) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || !solid[ny * w + nx]) continue;
      const [r, gg, b] = edgeCol(ny * w + nx, k);
      out[i * 4] = r; out[i * 4 + 1] = gg; out[i * 4 + 2] = b; out[i * 4 + 3] = 255;
      break;
    }
  }
  img.data.set(out);
  g.putImageData(img, 0, 0);
  return c;
}

/** Distancia (chaflán 1/√2) de cada píxel de la máscara al exterior. */
function distField(mask, w, h) {
  const d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = mask[i] ? 1e6 : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  const R2 = Math.SQRT2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!d[i]) continue;
    d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + R2, at(x + 1, y - 1) + R2);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x;
    if (!d[i]) continue;
    d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + R2, at(x - 1, y + 1) + R2);
  }
  return d;
}

const LIGHT = (() => { const v = [-0.55, -0.8, 0.75], n = Math.hypot(...v); return v.map((x) => x / n); })();

/**
 * Relieve de una máscara: devuelve, por píxel, cuántos tonos subir o bajar respecto al tono base
 * según la luz (arriba-izquierda) sobre una superficie abombada desde el borde.
 * o: round (radio del bisel; 'auto' = cúpula completa), height, gain, rim (luz rebotada), light.
 */
export function toneField(mask, w, h, o = {}) {
  const dist = distField(mask, w, h);
  let R = o.round ?? 'auto';
  if (R === 'auto') { R = 1; for (let i = 0; i < w * h; i++) if (dist[i] > R) R = dist[i]; R = Math.max(2, R); }
  const hgt = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!mask[i]) continue;
    const k = 1 - Math.min(dist[i], R) / R;
    hgt[i] = R * Math.sqrt(Math.max(0, 1 - k * k)) * (o.height ?? 1);
  }
  const L = o.light || LIGHT, gain = o.gain ?? 4.2;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : hgt[y * w + x]);
  const v = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!mask[i]) continue;
    const gx = (at(x + 1, y) - at(x - 1, y)) / 2, gy = (at(x, y + 1) - at(x, y - 1)) / 2;
    const I = (-gx * L[0] - gy * L[1] + L[2]) / Math.hypot(gx, gy, 1);
    v[i] = (I - L[2]) * gain;
    if (o.rim && dist[i] <= 1.5 && gx * L[0] + gy * L[1] > 0.05) v[i] += 1;
  }
  return { v, dist };
}

/** Redondea un tono continuo; con tramado de Bayer solo en la franja central de la transición. */
export function quantize(t, x, y, dither = true) {
  const fl = Math.floor(t), f = t - fl;
  const th = dither === false ? 0.5 : 0.3 + 0.4 * BAYER4[(y & 3) * 4 + (x & 3)];
  return f > th ? fl + 1 : fl;
}

/**
 * Escultor de volúmenes: cada capa se dibuja como silueta con el pintor normal y se sombrea
 * automáticamente con una rampa, a partir de un relieve calculado desde su borde.
 * Devuelve el sprite con contorno selectivo.
 *
 *   sculpt(w, h, (S) => {
 *     S.layer(rampa, (P) => P.ell(...), { round: 6, rim: true, noise: 0.4 });
 *     S.flat((P) => P.p(x, y, '#fff'));   // detalles sin sombrear (ojos, brillos)
 *   })
 */
export function sculpt(w, h, fn, { outline: doOutline = true, pad = 1, selout: soOpts } = {}) {
  const c = makeCanvas(w, h), g = ctx2d(c);
  const out = g.createImageData(w, h), buf = out.data;
  const mc = makeCanvas(w, h), mg = ctx2d(mc), MP = painter(mg);
  const grab = (draw) => {
    mg.clearRect(0, 0, w, h);
    draw(MP, mg);
    return mg.getImageData(0, 0, w, h).data;
  };
  const put = (i, col) => { const [r, gg, b] = typeof col === 'string' ? hex(col) : col; buf[i * 4] = r; buf[i * 4 + 1] = gg; buf[i * 4 + 2] = b; buf[i * 4 + 3] = 255; };
  const S = {
    w, h,
    /** Capa sombreada. o: round (radio del bisel, 'auto' = cúpula), light, gain, bias, rim, noise, contour, dither, seed. */
    layer(rmp, draw, o = {}) {
      const px = grab(draw);
      const mask = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) mask[i] = px[i * 4 + 3] > 0 ? 1 : 0;
      const { v, dist } = toneField(mask, w, h, o);
      const n = rmp.length, center = o.center ?? Math.round((n - 1) / 2);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!mask[i]) continue;
        let t = center + (o.bias ?? 0) + v[i];
        if (o.noise) t += (hash(x, y, o.seed ?? 7) - 0.5) * o.noise * 2;
        let idx = quantize(t, x, y, o.dither);
        idx = Math.max(o.min ?? 0, Math.min(n - 1, idx));
        // contorno interior donde la capa pisa a otra ya pintada
        if (o.contour !== false && dist[i] <= 1) {
          let over = false;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < w && ny < h && !mask[ny * w + nx] && buf[(ny * w + nx) * 4 + 3]) { over = true; break; }
          }
          if (over) idx = Math.min(idx, o.contourTone ?? 0);
        }
        put(i, rmp[idx]);
      }
    },
    /** Capa plana: los colores se copian tal cual. */
    flat(draw) {
      const px = grab(draw);
      for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 0) put(i, [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
    },
    /** Borra píxeles (huecos, recortes). */
    erase(draw) {
      const px = grab(draw);
      for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 0) buf[i * 4 + 3] = 0;
    },
  };
  fn(S);
  g.putImageData(out, 0, 0);
  return doOutline ? selout(c, { pad, ...soOpts }) : c;
}

