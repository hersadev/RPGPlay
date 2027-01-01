// Pantallas fuera del mundo: título, prólogo, derrota y fin de capítulo.
import { W, H, rand, randi, clamp, fmtTime, rng } from '../engine/util.js';
import { input } from '../engine/input.js';
import { Music, sfx } from '../engine/audio.js';
import { makeCanvas, ctx2d, painter, BAYER4, silhouette } from '../engine/gfx.js';
import { drawText, drawOutlined, wrap, COLORS } from '../engine/font.js';
import { Saves, Cloud } from '../engine/save.js';
import { objectArt } from '../art/tiles.js';
import { drawWindow, ListMenu } from './ui.js';
import { CLOUD_TEXT, CLOUD_COLOR, ConfigPanel, SlotPanel } from './menu.js';
import { G } from './state.js';

// ------------------------------------------------------------------ Paisaje nocturno compartido
function lerpC(a, b, k) { return a.map((v, i) => Math.round(v + (b[i] - v) * k)); }
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

/** Cielo tramado (sin degradados suaves: todo en píxeles). */
function skyCanvas(top, bottom, horizon = 120) {
  const c = makeCanvas(W, H), g = ctx2d(c);
  const steps = 7;
  for (let y = 0; y < H; y++) {
    const t = clamp(y / horizon, 0, 1) * (steps - 1);
    const i = Math.floor(t), f = t - i;
    for (let x = 0; x < W; x++) {
      const k = (f > BAYER4[(y & 3) * 4 + (x & 3)] ? i + 1 : i) / (steps - 1);
      g.fillStyle = rgb(lerpC(top, bottom, k));
      g.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

const STARS = (() => { const r = rng(77); return Array.from({ length: 90 }, () => ({ x: Math.floor(r() * W), y: Math.floor(r() * 110), b: r(), s: r() * 6 })); })();

function drawStars(ctx, t, alpha = 1) {
  for (const s of STARS) {
    const tw = 0.55 + 0.45 * Math.sin(t * (1 + s.s * 0.4) + s.s * 7);
    const a = alpha * (0.3 + s.b * 0.7) * tw;
    if (a < 0.08) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = s.b > 0.85 ? '#fff4d0' : '#c8d0ff';
    ctx.fillRect(s.x, s.y, 1, 1);
    if (s.b > 0.93) { ctx.globalAlpha = a * 0.45; ctx.fillRect(s.x - 1, s.y, 3, 1); ctx.fillRect(s.x, s.y - 1, 1, 3); }
  }
  ctx.globalAlpha = 1;
}

/** Acantilado, mar y faro. `glow` 0..1 enciende la linterna. */
class Seascape {
  constructor() {
    this.night = skyCanvas([6, 6, 18], [34, 30, 70]);
    this.dawn = skyCanvas([40, 34, 80], [255, 170, 110]);
    const lh = objectArt('lighthouse', { palette: 'forest' }).frames[0];
    this.lh = lh;
    this.lhDark = silhouette(lh, '#0b0a18');
    this.cliff = makeCanvas(W, H);
    const P = painter(ctx2d(this.cliff));
    const r = rng(5);
    const ground = (x) => (x > 214 ? 124 : 124 + (214 - x) * 0.5) + Math.round(Math.sin(x * 0.07) * 2 + r() * 1.5);
    for (let x = 0; x < W; x++) {
      const base = Math.round(ground(x));
      if (base > 136) continue;
      P.r(x, base, 1, H - base, '#0d0c1a');
      if (r() < 0.25) P.p(x, base, '#1d1a30');
    }
    // matorrales sobre el acantilado
    for (let i = 0; i < 22; i++) { const x = randi(196, W), y = Math.round(ground(x)); P.circ(x, y, randi(2, 5), '#0b0a16'); }
  }

  render(ctx, t, { glow = 0, dawn = 0, beam = true } = {}) {
    ctx.drawImage(this.night, 0, 0);
    if (dawn > 0) { ctx.globalAlpha = dawn; ctx.drawImage(this.dawn, 0, 0); ctx.globalAlpha = 1; }
    drawStars(ctx, t, 1 - dawn);
    // luna
    const P = painter(ctx);
    if (dawn < 1) {
      ctx.globalAlpha = 1 - dawn;
      P.circ(196, 92, 8, '#e8e4ff'); P.circ(192, 90, 7, '#1c1c3a');
      ctx.globalAlpha = 1;
    } else P.circ(90, 132, 16, '#ffe2a0');
    // mar con reflejos
    const seaY = 132;
    P.r(0, seaY, W, H - seaY, dawn ? rgb(lerpC([14, 16, 40], [90, 60, 90], dawn)) : '#0e1028');
    for (let y = seaY + 2; y < H; y += 3) {
      const k = (y - seaY) / (H - seaY);
      for (let i = 0; i < 6; i++) {
        const x = ((i * 61 + y * 17 + t * (8 + k * 14)) % (W + 40)) - 20;
        P.r(x, y, 6 + k * 14, 1, dawn ? 'rgba(255,200,140,0.35)' : 'rgba(120,130,220,0.22)');
      }
    }
    // faro
    const lx = 232, ly = 30;
    ctx.drawImage(dawn > 0.5 ? this.lh : this.lhDark, lx, ly);
    if (dawn > 0 && dawn <= 0.5) { ctx.globalAlpha = dawn * 2; ctx.drawImage(this.lh, lx, ly); ctx.globalAlpha = 1; }
    ctx.drawImage(this.cliff, 0, 0);
    // luz de la linterna
    if (glow > 0) {
      const cx = lx + 32, cy = ly + 20;
      const fl = 0.9 + Math.sin(t * 11) * 0.06 + Math.sin(t * 5.3) * 0.04;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 4; i >= 1; i--) {
        ctx.globalAlpha = glow * 0.12 * fl;
        P.circ(cx, cy, i * 9, '#ffb347');
      }
      ctx.globalAlpha = glow;
      P.r(cx - 12, cy - 6, 24, 12, '#ffcf7a'); P.r(cx - 6, cy - 4, 12, 8, '#fff2c0');
      if (beam) {
        // haz giratorio
        const a = t * 0.8;
        const dir = Math.cos(a);
        const len = 170 * Math.abs(dir);
        ctx.globalAlpha = glow * 0.18 * Math.abs(dir);
        ctx.fillStyle = '#ffd890';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.sign(dir) * len, cy - 22);
        ctx.lineTo(cx + Math.sign(dir) * len, cy + 18);
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}
let seascape = null;
const getSeascape = () => (seascape ||= new Seascape());

// ------------------------------------------------------------------ Título
const CHAPTERS = { 1: 'Capítulo I  ·  La Llama Dormida', 2: 'Capítulo II  ·  Las Ruinas de Ostrael', 3: 'Capítulo III  ·  El Monasterio de Piedragris' };
const TX = 124; // eje del bloque de título (el faro ocupa la derecha)
export class TitleScene {
  constructor(game) {
    this.game = game;
    this.t = 0;
    this.started = false; // primera pulsación (desbloquea el audio)
    this.mode = 'press';
    this.embers = [];
    this.buildMenu();
    this.cloudRev = Cloud.revision;
    Cloud.sync();
  }

  buildMenu() {
    const keep = this.menu && this.menu.current && this.menu.current.value;
    const items = [];
    if (Saves.any()) items.push({ label: 'Continuar', value: 'continue' });
    items.push({ label: 'Nueva partida', value: 'new' });
    if (Saves.any()) items.push({ label: 'Cargar partida', value: 'load' });
    items.push({ label: 'Configuración', value: 'config' });
    this.menu = new ListMenu(items, { rows: items.length });
    // El subtítulo sigue al capítulo más avanzado de las partidas guardadas.
    let ch = 1;
    for (let i = 0; i < Saves.count; i++) { const d = Saves.load(i); if (d && d.flags) ch = Math.max(ch, d.flags.ch3 ? 3 : d.flags.ch2 ? 2 : 1); }
    this.subtitle = CHAPTERS[ch];
    // Si «Continuar» acaba de aparecer (llegó una partida de la nube), se selecciona.
    const i = items.findIndex((it) => it.value === (keep && keep !== 'new' ? keep : 'continue'));
    if (i >= 0) this.menu.index = i;
  }

  update(dt) {
    this.t += dt;
    // Han llegado partidas de otro dispositivo: refrescar «Continuar» y las ranuras.
    if (this.cloudRev !== Cloud.revision) {
      this.cloudRev = Cloud.revision;
      this.buildMenu();
      if (this.slots) this.slots.refresh();
    }
    if (Math.random() < dt * 6) this.embers.push({ x: rand(254, 274), y: rand(46, 54), vx: rand(-6, 6), vy: rand(-14, -6), life: rand(1.5, 3), t: 0 });
    for (const e of this.embers) { e.t += dt; e.x += (e.vx + Math.sin(e.t * 3) * 4) * dt; e.y += e.vy * dt; }
    this.embers = this.embers.filter((e) => e.t < e.life);
    if (this.game.transitioning) return;

    if (this.mode === 'press') {
      if (this.t > 0.6 && (input.pressed('confirm') || input.pressed('menu') || input.pressed('cancel'))) {
        input.consume();
        sfx('confirm');
        Music.play('title');
        this.mode = 'menu';
      }
      return;
    }
    if (this.mode === 'menu') {
      const r = this.menu.update();
      if (r === 'cancel') { this.mode = 'press'; return; }
      if (r !== 'confirm') return;
      const v = this.menu.current.value;
      if (v === 'new') this.game.newGame();
      else if (v === 'continue') this.game.loadGame(Saves.latest(true));
      else if (v === 'load') { this.slots = new SlotPanel('load'); this.mode = 'load'; }
      else if (v === 'config') { this.config = new ConfigPanel(() => this.game.resize()); this.mode = 'config'; }
    } else if (this.mode === 'load') {
      const r = this.slots.update();
      if (!r) return;
      if (r.action === 'close') this.mode = 'menu';
      else this.game.loadGame(r.slot);
    } else if (this.mode === 'config') {
      if (this.config.update() === 'close') this.mode = 'menu';
    }
  }

  render(ctx) {
    const glow = clamp(0.35 + Math.sin(this.t * 0.9) * 0.08, 0, 1);
    getSeascape().render(ctx, this.t, { glow, beam: false });
    // brasas que suben de la linterna dormida
    for (const e of this.embers) {
      const a = 1 - e.t / e.life;
      ctx.globalAlpha = a; ctx.fillStyle = a > 0.5 ? '#ffcf7a' : '#c8582a';
      ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1);
    }
    ctx.globalAlpha = 1;

    const intro = clamp(this.t / 1.6, 0, 1);
    const ty = 26 + Math.round((1 - intro) * 8);
    ctx.globalAlpha = intro;
    drawOutlined(ctx, 'ECOS DEL ALBA', TX, ty, '#ffd27a', '#2a1408', 3, 'center');
    drawOutlined(ctx, this.subtitle, TX, ty + 36, '#d8d4f0', '#0b0a18', 1, 'center');
    ctx.globalAlpha = 1;

    if (this.mode === 'press') {
      if (this.t > 1 && Math.floor(this.t * 1.6) % 2 === 0) {
        drawOutlined(ctx, input.device === 'touch' ? 'Toca para empezar' : `Pulsa ${input.label('confirm')}`, TX, 112, '#ffffff', '#0b0a18', 1, 'center');
      }
    } else if (this.mode === 'menu') {
      const n = this.menu.items.length, h = n * 12 + 10, w = 112;
      drawWindow(ctx, TX - w / 2, 98, w, h, 0.92);
      this.menu.render(ctx, TX - w / 2 + 8, 104, w - 12);
    } else if (this.mode === 'load') {
      ctx.fillStyle = 'rgba(4,4,12,0.6)'; ctx.fillRect(0, 0, W, H);
      drawWindow(ctx, 0, 0, W, 20); drawText(ctx, 'Cargar partida', 10, 6, { color: COLORS.g });
      this.slots.render(ctx, 30, 26, W - 60);
    } else if (this.mode === 'config') {
      ctx.fillStyle = 'rgba(4,4,12,0.6)'; ctx.fillRect(0, 0, W, H);
      drawWindow(ctx, 0, 0, W, 20); drawText(ctx, 'Configuración', 10, 6, { color: COLORS.g });
      this.config.render(ctx, 20, 24, W - 40);
    }
    if (Cloud.status !== 'off' && (this.mode === 'press' || this.mode === 'menu')) drawText(ctx, 'Nube: ' + CLOUD_TEXT[Cloud.status], 4, H - 10, { color: CLOUD_COLOR[Cloud.status], shadow: false });
    drawText(ctx, 'v1.0', W - 4, H - 10, { align: 'right', color: '#4a4c68', shadow: false });
  }
}

// ------------------------------------------------------------------ Prólogo
const PROLOGUE = [
  'Durante mil años, la {g}Llama del Alba{/} ardió en lo alto del faro de Brisaval.',
  'Su luz guiaba a los barcos de vuelta a casa... y cada mañana, llamaba al sol.',
  'Nadie en la aldea recordaba una sola noche sin ella.',
  'Hasta esta noche.',
];

export class PrologueScene {
  constructor(game, onDone) {
    this.game = game; this.onDone = onDone;
    this.t = 0; this.line = 0; this.lineT = 0; this.done = false;
  }
  update(dt) {
    this.t += dt; this.lineT += dt;
    if (this.done || this.game.transitioning) return;
    const skip = input.pressed('menu');
    const adv = input.pressed('confirm') || input.pressed('cancel');
    if (adv) input.consume();
    const dur = this.line === PROLOGUE.length - 1 ? 3.4 : 4.6;
    if (skip || (adv && this.lineT > 0.6) || this.lineT > dur) {
      this.lineT = 0; this.line++;
      if (skip || this.line >= PROLOGUE.length) { this.done = true; this.onDone(); }
    }
  }
  render(ctx) {
    ctx.fillStyle = '#05050c'; ctx.fillRect(0, 0, W, H);
    drawStars(ctx, this.t, 0.6);
    if (this.line >= PROLOGUE.length) return;
    const a = clamp(Math.min(this.lineT / 0.8, (4.6 - this.lineT) / 0.6), 0, 1);
    const lines = wrap(PROLOGUE[this.line], 240);
    ctx.globalAlpha = this.line === PROLOGUE.length - 1 ? clamp(this.lineT / 1.2, 0, 1) : a;
    lines.forEach((l, i) => drawText(ctx, l, W / 2, 80 - lines.length * 6 + i * 13, { align: 'center', color: '#e0dcf4' }));
    ctx.globalAlpha = 1;
    drawText(ctx, `${input.label('menu')}: saltar`, W - 6, H - 12, { align: 'right', color: '#3a3c58', shadow: false });
  }
}

// ------------------------------------------------------------------ Derrota
export class GameOverScene {
  constructor(game, canRetry) {
    this.game = game; this.t = 0;
    const items = [];
    if (canRetry) items.push({ label: 'Reintentar el combate', value: 'retry' });
    if (Saves.any()) items.push({ label: 'Cargar partida', value: 'load' });
    items.push({ label: 'Volver al título', value: 'title' });
    this.menu = new ListMenu(items, { rows: items.length });
    this.mode = 'menu';
    this.motes = Array.from({ length: 40 }, () => ({ x: rand(0, W), y: rand(0, H), v: rand(3, 10), s: rand(0, 6) }));
    Music.play('gameover', { restart: true });
  }
  update(dt) {
    this.t += dt;
    for (const m of this.motes) { m.y -= m.v * dt; if (m.y < -2) { m.y = H + 2; m.x = rand(0, W); } }
    if (this.t < 1.6 || this.game.transitioning) return;
    if (this.mode === 'load') {
      const r = this.slots.update();
      if (!r) return;
      if (r.action === 'close') this.mode = 'menu'; else this.game.loadGame(r.slot);
      return;
    }
    const r = this.menu.update();
    if (r !== 'confirm') return;
    const v = this.menu.current.value;
    if (v === 'retry') this.game.retryBattle();
    else if (v === 'load') { this.slots = new SlotPanel('load'); this.mode = 'load'; }
    else this.game.toTitle();
  }
  render(ctx) {
    ctx.fillStyle = '#060308'; ctx.fillRect(0, 0, W, H);
    for (const m of this.motes) {
      ctx.globalAlpha = 0.25 + 0.25 * Math.sin(this.t * 2 + m.s);
      ctx.fillStyle = '#6a2a3a'; ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
    }
    ctx.globalAlpha = clamp(this.t / 1.4, 0, 1);
    drawOutlined(ctx, 'La luz se extingue...', W / 2, 52, '#d8c8e0', '#1a0a14', 2, 'center');
    ctx.globalAlpha = 1;
    if (this.t < 1.6) return;
    if (this.mode === 'load') {
      drawWindow(ctx, 0, 0, W, 20); drawText(ctx, 'Cargar partida', 10, 6, { color: COLORS.g });
      this.slots.render(ctx, 30, 26, W - 60);
      return;
    }
    const n = this.menu.items.length, w = 150;
    drawWindow(ctx, (W - w) / 2, 96, w, n * 12 + 10);
    this.menu.render(ctx, (W - w) / 2 + 8, 102, w - 12);
  }
}

// ------------------------------------------------------------------ Portada de capítulo
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

/** Rótulo a pantalla completa al empezar un capítulo. Se quita solo o con una pulsación. */
export class ChapterScene {
  constructor(game, n, title) {
    this.game = game; this.n = n; this.title = title; this.t = 0; this.out = 0;
  }
  update(dt) {
    this.t += dt;
    if (this.out) { this.out += dt; if (this.out > 0.8) this.game.pop(); return; }
    if ((this.t > 1.5 && input.pressed('confirm')) || this.t > 5) { input.consume(); this.out = 0.001; }
  }
  render(ctx) {
    ctx.fillStyle = '#05050c'; ctx.fillRect(0, 0, W, H);
    drawStars(ctx, this.t, 0.5);
    const a = clamp(Math.min(this.t / 1.2, 1 - this.out / 0.8), 0, 1);
    ctx.globalAlpha = a;
    drawOutlined(ctx, `Capítulo ${ROMAN[this.n] || this.n}`, W / 2, 62, '#d8d4f0', '#0b0a18', 1, 'center');
    ctx.globalAlpha = clamp(Math.min((this.t - 0.6) / 1.2, 1 - this.out / 0.8), 0, 1);
    drawOutlined(ctx, this.title, W / 2, 80, '#ffd27a', '#2a1408', 2, 'center');
    ctx.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ Fin del capítulo
/**
 * opts: chapter (número), next (título del siguiente), location (dónde se guarda la partida
 * completada) y then ('title' vuelve al título; 'continue' sigue jugando el siguiente capítulo).
 */
export class EndingScene {
  constructor(game, opts = {}) {
    this.game = game; this.t = 0; this.mode = 'show';
    this.opts = { chapter: 1, next: 'Las Ruinas de Ostrael', location: { map: 'cima', x: 8, y: 7, dir: 'down' }, then: 'continue', ...opts };
    G.location = { ...this.opts.location };
    Music.play('dawn');
    this.stats = [
      ['Tiempo de juego', fmtTime(G.playTime)],
      ['Nivel de Aren', String((G.member('aren') || G.party[0]).level)],
      ['Combates', String(G.battles)],
      ['Pasos', String(G.steps)],
      ['Monedas', String(G.gold)],
    ];
  }
  update(dt) {
    this.t += dt;
    if (this.game.transitioning) return;
    if (this.mode === 'show') {
      if (this.t > 5 && input.pressed('confirm')) { input.consume(); sfx('confirm'); this.slots = new SlotPanel('save'); this.mode = 'save'; }
    } else if (this.mode === 'save') {
      const r = this.slots.update();
      if (!r) return;
      if (r.action === 'pick') {
        G.location = { ...this.opts.location };
        Saves.save(r.slot, G.serialize());
        sfx('save');
      }
      if (this.opts.then === 'continue') this.game.continueStory();
      else this.game.toTitle();
    }
  }
  render(ctx) {
    getSeascape().render(ctx, this.t, { glow: 1, dawn: clamp(this.t / 6, 0, 1), beam: true });
    ctx.fillStyle = 'rgba(8,6,20,0.35)'; ctx.fillRect(0, 0, W, H);
    const a = (d) => clamp((this.t - d) / 1.2, 0, 1);
    ctx.globalAlpha = a(0.5);
    drawOutlined(ctx, `Fin del Capítulo ${ROMAN[this.opts.chapter]}`, W / 2, 14, '#ffe2a0', '#2a1408', 2, 'center');
    ctx.globalAlpha = a(1.5);
    this.stats.forEach(([k, v], i) => {
      drawText(ctx, k, 92, 46 + i * 12, { color: '#e8e4f8' });
      drawText(ctx, v, W - 92, 46 + i * 12, { align: 'right', color: COLORS.g });
    });
    ctx.globalAlpha = a(3);
    drawOutlined(ctx, `${this.opts.then === 'continue' ? 'A continuación, el' : 'Continuará en el'} Capítulo ${ROMAN[this.opts.chapter + 1]}:`, W / 2, 116, '#d8d4f0', '#0b0a18', 1, 'center');
    drawOutlined(ctx, this.opts.next, W / 2, 128, '#ffd27a', '#2a1408', 1, 'center');
    ctx.globalAlpha = 1;
    if (this.mode === 'show' && this.t > 5 && Math.floor(this.t * 1.6) % 2 === 0) drawOutlined(ctx, `${input.label('confirm')}: continuar`, W / 2, 160, '#ffffff', '#0b0a18', 1, 'center');
    if (this.mode === 'save') {
      ctx.fillStyle = 'rgba(4,4,12,0.6)'; ctx.fillRect(0, 0, W, H);
      drawWindow(ctx, 0, 0, W, 20); drawText(ctx, 'Guardar partida completada', 10, 6, { color: COLORS.g });
      drawText(ctx, `${input.label('cancel')}: no guardar`, W - 10, 6, { align: 'right', color: '#7a7c98' });
      this.slots.render(ctx, 30, 26, W - 60);
    }
  }
}
