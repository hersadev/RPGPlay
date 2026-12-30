// Iluminación por píxel con tramado Bayer: oscuridad ambiental + halos de luz de colores.
// Calculado en CPU sobre la resolución interna (320x180), así la luz respeta la estética pixel art.
import { makeCanvas, ctx2d, BAYER4 } from './gfx.js';

const LEVELS = 6;

export class Lighting {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.dark = makeCanvas(w, h); this.dg = ctx2d(this.dark);
    this.glow = makeCanvas(w, h); this.gg = ctx2d(this.glow);
    this.dimg = this.dg.createImageData(w, h);
    this.gimg = this.gg.createImageData(w, h);
    this.L = new Float32Array(w * h);
    this.C = new Float32Array(w * h * 3);
    this.ambient = { r: 8, g: 12, b: 36, a: 0.6 };
    this.glowStrength = 0.28;
  }

  /** lights: [{x, y, r, i, c:[r,g,b]}] en coordenadas de pantalla. */
  render(ctx, lights) {
    const { w, h, L, C } = this;
    const amb = this.ambient;
    if (amb.a <= 0.005 && !lights.length) return;
    L.fill(0); C.fill(0);
    for (const l of lights) {
      const r = l.r, inten = l.i ?? 1;
      if (r <= 0 || inten <= 0) continue;
      const x0 = Math.max(0, Math.floor(l.x - r)), x1 = Math.min(w - 1, Math.ceil(l.x + r));
      const y0 = Math.max(0, Math.floor(l.y - r)), y1 = Math.min(h - 1, Math.ceil(l.y + r));
      if (x0 > x1 || y0 > y1) continue;
      const [cr, cg, cb] = l.c || [255, 190, 110];
      const inv = 1 / r;
      for (let y = y0; y <= y1; y++) {
        const dy = y + 0.5 - l.y;
        let k = y * w + x0;
        for (let x = x0; x <= x1; x++, k++) {
          const dx = x + 0.5 - l.x;
          const d = Math.sqrt(dx * dx + dy * dy) * inv;
          if (d >= 1) continue;
          let f = 1 - d;
          f = f * f * (3 - 2 * f) * inten;
          L[k] += f;
          const k3 = k * 3;
          C[k3] += cr * f; C[k3 + 1] += cg * f; C[k3 + 2] += cb * f;
        }
      }
    }
    const dd = this.dimg.data, gd = this.gimg.data;
    const ar = amb.r, ag = amb.g, ab = amb.b, aa = amb.a * 255;
    const gs = this.glowStrength;
    for (let y = 0; y < h; y++) {
      const brow = (y & 3) * 4;
      for (let x = 0; x < w; x++) {
        const k = y * w + x, k4 = k * 4;
        const lv = L[k];
        const th = BAYER4[brow + (x & 3)];
        const q = Math.min(1, Math.floor(Math.min(1, lv) * LEVELS + th) / LEVELS);
        dd[k4] = ar; dd[k4 + 1] = ag; dd[k4 + 2] = ab; dd[k4 + 3] = aa * (1 - q);
        if (lv > 0.001) {
          const inv = 1 / lv, k3 = k * 3;
          const gq = Math.floor(Math.min(1, lv) * 4 + th) / 4 * gs;
          gd[k4] = C[k3] * inv * gq; gd[k4 + 1] = C[k3 + 1] * inv * gq; gd[k4 + 2] = C[k3 + 2] * inv * gq; gd[k4 + 3] = 255;
        } else {
          gd[k4 + 3] = 0;
        }
      }
    }
    this.dg.putImageData(this.dimg, 0, 0);
    this.gg.putImageData(this.gimg, 0, 0);
    ctx.drawImage(this.dark, 0, 0);
    const op = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.glow, 0, 0);
    ctx.globalCompositeOperation = op;
  }
}
