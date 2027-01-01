// Combate por tiempo activo (ATB).
import { W, H, clamp, lerp, rand, pick, chance, ease, hexToRgb } from '../engine/util.js';
import { input } from '../engine/input.js';
import { Music, sfx } from '../engine/audio.js';
import { Runner } from '../engine/script.js';
import { makeCanvas, ctx2d, painter, flipH, silhouette, BAYER4 } from '../engine/gfx.js';
import { drawText, drawOutlined, measure, COLORS } from '../engine/font.js';
import { SKILLS, ITEMS, ENEMIES, FORMATIONS, FORMATION_POS, TOME_POS, ELEMENTS } from '../data/db.js';
import { memberSprites, enemyFrames, weaponSprite, rotateNearest, bossBody, HOLD_ANGLE } from '../art/sprites.js';
import { drawWindow, drawCursor, drawBar, ListMenu } from './ui.js';
import { G } from './state.js';
import { Settings } from '../engine/save.js';

const HUD_Y = 128;
const MP_ON_HIT = 0.3;   // fracción del PM máximo que devuelve perder el 100 % de la vida
const PARTY_POS = [[252, 64], [264, 88], [276, 112]];
const PARTY_POS4 = [[244, 54], [255, 75], [266, 96], [277, 117]];
const ENEMY_LAYOUT = {
  1: [[84, 92]],
  2: [[62, 80], [116, 104]],
  3: [[52, 70], [112, 84], [64, 112]],
  4: [[48, 70], [104, 66], [62, 110], [124, 104]],
  5: [[46, 66], [100, 62], [140, 90], [60, 110], [114, 116]],
};

// ------------------------------------------------------------------ Unidades
class Unit {
  constructor() {
    this.atb = 0; this.status = {}; this.buffs = {}; this.defending = false;
    this.ox = 0; this.oy = 0; this.flash = 0; this.queued = false; this.shake = 0;
    this.pose = 'idle'; this.poseT = 0;
  }
  get alive() { return this.hp > 0; }
  get asleep() { return this.status.sleep > 0; }
  get effAtk() { return this.atk * (this.buffs.atkUp ? 1.3 : 1); }
  get effDef() { return this.def * (this.buffs.protect ? 1.5 : 1); }
  get effRes() { return this.res * (this.buffs.protect ? 1.5 : 1); }
}

class PartyUnit extends Unit {
  constructor(m, i) {
    super();
    this.m = m; this.i = i; this.isEnemy = false;
    this.name = m.name; this.id = m.id;
    [this.hx, this.hy] = (G.party.length > 3 ? PARTY_POS4 : PARTY_POS)[i];
    this.status = { ...m.status };
    this.sprites = memberSprites(m, { carry: false });
  }
  get hp() { return this.m.hp; } set hp(v) { this.m.hp = v; }
  get mp() { return this.m.mp; } set mp(v) { this.m.mp = v; }
  get maxHp() { return this.m.maxHp; } get maxMp() { return this.m.maxMp; }
  get atk() { return this.m.atk; } get def() { return this.m.defense; } get mag() { return this.m.mag; }
  get res() { return this.m.res; } get spd() { return this.m.spd; }
  get limit() { return this.m.limit; } set limit(v) { this.m.limit = clamp(v, 0, 100); }
  get weaponElem() { return this.m.weaponElem; }
  get immune() { return this.m.immunities; }
  get evade() { return 0; }
}

class EnemyUnit extends Unit {
  constructor(id, i) {
    super();
    const d = ENEMIES[id];
    this.d = d; this.eid = id; this.i = i; this.isEnemy = true;
    this.name = d.name;
    this.hp = d.hp; this.maxHp = d.hp; this.mp = 99; this.maxMp = 99;
    this.atk = d.atk; this.def = d.def; this.mag = d.mag; this.res = d.res; this.spd = d.spd;
    this.frames = d.sprite === 'boss' ? null : enemyFrames(d.sprite);
    this.animT = rand(0, 4);
    this.dying = 0; this.gone = false;
    this.used = {};
    this.analyzed = !!G.flags['scan:' + id];
  }
  get immune() { return this.d.immune || []; }
  get evade() { return this.d.evade || 0; }
}

// ------------------------------------------------------------------ Fondos
const bgCache = {};
function background(kind) {
  if (bgCache[kind]) return bgCache[kind];
  const c = makeCanvas(W, HUD_Y + 4), g = ctx2d(c), P = painter(g);
  // cielo en bandas tramadas, sin degradados suaves
  const sky = (top, bot, y1) => {
    const [ar, ag, ab] = hexToRgb(top), [br, bg, bb] = hexToRgb(bot), steps = 6;
    for (let y = 0; y < y1; y++) {
      const t = (y / y1) * (steps - 1), i = Math.floor(t), f = t - i;
      for (let x = 0; x < W; x++) {
        const k = (f > BAYER4[(y & 3) * 4 + (x & 3)] ? i + 1 : i) / (steps - 1);
        g.fillStyle = `rgb(${Math.round(ar + (br - ar) * k)},${Math.round(ag + (bg - ag) * k)},${Math.round(ab + (bb - ab) * k)})`;
        g.fillRect(x, y, 1, 1);
      }
    }
  };
  const stars = (n, maxY, seed) => { for (let i = 0; i < n; i++) { const x = (Math.sin(i * 91.7 + seed) * 0.5 + 0.5) * W, y = (Math.sin(i * 37.1 + seed * 3) * 0.5 + 0.5) * maxY; P.p(x, y, i % 5 ? '#6a70a0' : '#ffffff'); } };
  if (kind === 'forest') {
    sky('#060818', '#1b2448', 70);
    stars(60, 50, 1);
    P.circ(250, 22, 9, '#dfe6ff'); P.circ(253, 20, 8, '#1b2448'); // luna creciente
    const layer = (base, col, amp, step, seed) => {
      for (let x = 0; x < W; x += 1) {
        const h = base + Math.round(Math.sin(x * 0.07 + seed) * amp + Math.sin(x * 0.21 + seed * 2) * amp * 0.5);
        const tip = (x % step) < step / 2 ? Math.round(((x % step) / (step / 2)) * 6) : Math.round(((step - (x % step)) / (step / 2)) * 6);
        P.r(x, h - tip, 1, HUD_Y - h + tip, col);
      }
    };
    layer(52, '#121a30', 4, 14, 0.3);
    layer(62, '#0e2424', 5, 11, 1.7);
    layer(74, '#0b1c1a', 4, 9, 3.1);
    // suelo
    g.fillStyle = '#20402a'; g.fillRect(0, 84, W, HUD_Y - 84);
    for (let y = 84; y < HUD_Y; y += 3) { g.fillStyle = y % 6 ? '#244a30' : '#1c3a26'; g.fillRect(0, y, W, 1); }
    g.fillStyle = '#5a4a36'; for (let y = 90; y < HUD_Y; y++) { const w = 20 + (y - 90) * 3; g.fillRect(170 - w / 2, y, w, 1); }
    for (let i = 0; i < 70; i++) { const x = (i * 53) % W, y = 86 + ((i * 29) % 40); P.p(x, y, '#3f6e44'); P.p(x, y - 1, '#5a9a58'); }
  } else if (kind === 'tower') {
    g.fillStyle = '#121320'; g.fillRect(0, 0, W, HUD_Y);
    for (let y = 0; y < 82; y += 6) for (let x = (y / 6) % 2 ? 0 : 8; x < W; x += 16) { g.fillStyle = (x + y) % 3 ? '#262838' : '#2c2e40'; g.fillRect(x, y, 15, 5); }
    for (const ax of [40, 160, 280]) {
      g.fillStyle = '#08080e'; g.fillRect(ax - 18, 20, 36, 62);
      P.circ(ax, 20, 18, '#08080e');
      g.fillStyle = '#3a3c52'; g.fillRect(ax - 22, 16, 4, 66); g.fillRect(ax + 18, 16, 4, 66);
    }
    g.fillStyle = '#2a2c3c'; g.fillRect(0, 82, W, 4);
    for (let y = 86; y < HUD_Y; y += 1) {
      const k = (y - 86) / (HUD_Y - 86);
      g.fillStyle = Math.floor((y - 86) / (2 + k * 6)) % 2 ? '#30323f' : '#3a3c4c'; g.fillRect(0, y, W, 1);
    }
    for (let x = -40; x < W + 40; x += 28) { g.fillStyle = '#26283a'; for (let y = 86; y < HUD_Y; y++) g.fillRect(Math.round(x + (x - 160) * (y - 86) / 60), y, 1, 1); }
  } else if (kind === 'snow') {
    sky('#7d8eae', '#d6dfec', 74);
    // cumbres nevadas
    const peaks = (base, amp, col, cap, seed) => {
      for (let x = 0; x < W; x++) {
        const h = base - Math.round(Math.abs(Math.sin(x * 0.021 + seed)) * amp + Math.sin(x * 0.09 + seed * 3) * 3);
        P.r(x, h, 1, HUD_Y - h, col);
        if (cap) P.r(x, h, 1, Math.max(1, Math.round((base - h) * 0.35)), cap);
      }
    };
    peaks(62, 34, '#8a94ac', '#f2f6fc', 0.4);
    peaks(74, 18, '#6a7690', '#e4ecf6', 2.1);
    for (let x = 4; x < W; x += 13) {
      const y = 80 + ((x * 7) % 5);
      for (let j = 0; j < 12; j++) { const w = Math.round(j * 0.6); P.r(x - w, y - 12 + j, w * 2 + 1, 1, j < 3 ? '#e8f0f8' : '#2e4a4a'); }
    }
    g.fillStyle = '#e6edf6'; g.fillRect(0, 86, W, HUD_Y - 86);
    for (let y = 86; y < HUD_Y; y += 3) { g.fillStyle = y % 6 ? '#dbe4ef' : '#cfd9e6'; g.fillRect(0, y, W, 1); }
    g.fillStyle = '#b8a898'; for (let y = 92; y < HUD_Y; y++) { const w = 18 + (y - 92) * 3; g.fillRect(170 - w / 2, y, w, 1); }
    for (let i = 0; i < 60; i++) { const x = (i * 53) % W, y = 88 + ((i * 29) % 38); P.p(x, y, '#ffffff'); }
  } else if (kind === 'ruins') {
    sky('#2e2a44', '#c4946a', 84);
    stars(18, 30, 9);
    // columnas rotas y arcos en silueta
    for (const [x, h, w] of [[20, 50, 10], [58, 36, 9], [96, 58, 11], [214, 44, 10], [262, 60, 12], [300, 30, 9]]) {
      g.fillStyle = '#2a2632'; g.fillRect(x, 88 - h, w, h);
      g.fillStyle = '#3a3444'; g.fillRect(x, 88 - h, 2, h); g.fillRect(x - 2, 88 - h, w + 4, 3);
    }
    g.fillStyle = '#2a2632'; g.fillRect(130, 34, 64, 6); g.fillRect(132, 40, 8, 48); g.fillRect(184, 40, 8, 48);
    P.circ(162, 40, 22, '#2a2632'); P.circ(162, 44, 18, '#a87a5a');
    g.fillStyle = '#5e5a46'; g.fillRect(0, 88, W, HUD_Y - 88);
    for (let y = 88; y < HUD_Y; y += 5) { g.fillStyle = '#4e4a3a'; g.fillRect(0, y, W, 1); for (let x = (y / 5) % 2 ? 0 : 9; x < W; x += 18) g.fillRect(x, y, 1, 5); }
    for (let i = 0; i < 40; i++) { const x = (i * 71) % W, y = 90 + ((i * 17) % 34); P.p(x, y, '#7c8a5a'); P.p(x + 1, y - 1, '#98a672'); }
  } else if (kind === 'crypt') {
    g.fillStyle = '#16121a'; g.fillRect(0, 0, W, HUD_Y);
    for (let y = 0; y < 84; y += 7) for (let x = (y / 7) % 2 ? 0 : 9; x < W; x += 18) { g.fillStyle = (x + y) % 3 ? '#2a2430' : '#302836'; g.fillRect(x, y, 17, 6); }
    for (const mx of [30, 130, 230]) {
      g.fillStyle = '#3a3242'; g.fillRect(mx, 18, 60, 36); g.fillStyle = '#4a4052'; g.fillRect(mx + 2, 20, 56, 32);
      P.circ(mx + 30, 34, 8, '#8a6a32'); P.circ(mx + 30, 34, 5, '#c9963a');
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; P.line(mx + 30 + Math.cos(a) * 10, 34 + Math.sin(a) * 10, mx + 30 + Math.cos(a) * 14, 34 + Math.sin(a) * 14, '#8a6a32'); }
    }
    for (const tx of [100, 220]) { g.fillStyle = '#2a2026'; g.fillRect(tx, 40, 4, 12); P.circ(tx + 2, 37, 3, '#ffb347'); P.p(tx + 2, 35, '#fff2b0'); }
    g.fillStyle = '#2e2832'; g.fillRect(0, 84, W, 4);
    for (let y = 88; y < HUD_Y; y++) { const k = (y - 88) / (HUD_Y - 88); g.fillStyle = Math.floor((y - 88) / (2 + k * 6)) % 2 ? '#3a3238' : '#443a40'; g.fillRect(0, y, W, 1); }
  } else if (kind === 'cliffs') {
    // atardecer en la montaña: crestas en capas y, al fondo, la torre del monasterio
    sky('#3a2a4a', '#e0906a', 80);
    stars(14, 24, 4);
    P.circ(70, 60, 10, '#ffd8a0'); P.circ(70, 60, 7, '#fff0d0');
    const ridge = (base, amp, col, seed) => {
      for (let x = 0; x < W; x++) {
        const h = base - Math.round(Math.abs(Math.sin(x * 0.018 + seed)) * amp + Math.sin(x * 0.11 + seed * 2) * 3);
        P.r(x, h, 1, HUD_Y - h, col);
      }
    };
    ridge(70, 30, '#5a4a5e', 0.6);
    // torre y tejados de Piedragris sobre la cresta
    g.fillStyle = '#3e3246'; g.fillRect(228, 22, 12, 32); g.fillRect(212, 40, 44, 16);
    P.poly([[226, 22], [234, 10], [242, 22]], '#3e3246'); P.poly([[208, 40], [232, 32], [260, 40]], '#3e3246');
    P.r(232, 28, 4, 5, '#ffcf7a');
    ridge(80, 16, '#44394a', 2.3);
    for (let x = 6; x < W; x += 17) {
      const y = 82 + ((x * 5) % 6);
      for (let j = 0; j < 14; j++) { const w = Math.round(j * 0.55); P.r(x - w, y - 14 + j, w * 2 + 1, 1, '#1f3a32'); }
    }
    g.fillStyle = '#6e6450'; g.fillRect(0, 88, W, HUD_Y - 88);
    for (let y = 88; y < HUD_Y; y += 3) { g.fillStyle = y % 6 ? '#7a6e56' : '#625a48'; g.fillRect(0, y, W, 1); }
    g.fillStyle = '#9a8262'; for (let y = 92; y < HUD_Y; y++) { const w = 16 + (y - 92) * 3; g.fillRect(170 - w / 2, y, w, 1); }
    for (let i = 0; i < 50; i++) { const x = (i * 53) % W, y = 90 + ((i * 29) % 36); P.p(x, y, '#949c62'); P.p(x + 1, y - 1, '#b4b87c'); }
  } else if (kind === 'library') {
    // el archivo: estanterías hasta el techo, velas y un ventanal de luz muerta
    g.fillStyle = '#140e0c'; g.fillRect(0, 0, W, HUD_Y);
    const cols = ['#6a2a30', '#2a3e6a', '#3a5a30', '#8a6a2a', '#4a3262', '#6a4a30'];
    for (let sy = 4; sy < 80; sy += 13) {
      g.fillStyle = '#3a2418'; g.fillRect(0, sy + 10, W, 3);
      for (let x = 0; x < W;) {
        const bw = 2 + ((x * 7 + sy) % 4), bh = 6 + ((x * 13 + sy * 3) % 4);
        if ((x * 31 + sy) % 17 !== 0) { g.fillStyle = cols[(x * 3 + sy) % cols.length]; g.fillRect(x, sy + 10 - bh, bw, bh); g.fillStyle = 'rgba(255,220,160,0.18)'; g.fillRect(x, sy + 10 - bh, 1, bh); }
        x += bw + 1;
      }
    }
    for (const px of [0, 104, 208, 312]) { g.fillStyle = '#2a1a12'; g.fillRect(px, 0, 8, 84); g.fillStyle = '#4a3020'; g.fillRect(px, 0, 2, 84); }
    g.fillStyle = '#1e1a26'; g.fillRect(140, 8, 40, 50); P.circ(160, 8, 20, '#1e1a26');
    g.fillStyle = '#3a3a5a'; g.fillRect(144, 12, 32, 46); P.circ(160, 12, 16, '#3a3a5a');
    g.fillStyle = '#1e1a26'; g.fillRect(159, 0, 2, 58); g.fillRect(144, 34, 32, 2);
    for (const cx of [60, 260]) { g.fillStyle = '#8a6a2a'; g.fillRect(cx - 1, 60, 2, 22); g.fillRect(cx - 6, 60, 12, 2); for (const dx of [-5, 0, 5]) { g.fillStyle = '#f0e8d4'; g.fillRect(cx + dx - 1, 54, 2, 6); P.p(cx + dx, 52, '#ffcf7a'); } }
    g.fillStyle = '#2a1c14'; g.fillRect(0, 84, W, 4);
    for (let y = 88; y < HUD_Y; y++) { const k = (y - 88) / (HUD_Y - 88); g.fillStyle = Math.floor((y - 88) / (2 + k * 6)) % 2 ? '#4a3222' : '#56392a'; g.fillRect(0, y, W, 1); }
    g.fillStyle = '#6a2a30'; for (let y = 96; y < HUD_Y; y++) { const w = 30 + (y - 96) * 4; g.fillRect(170 - w / 2, y, w, 1); }
  } else {
    sky('#04040e', '#1a1a3e', 100);
    stars(120, 90, 5);
    P.circ(200, 24, 12, '#e8ecff'); P.circ(196, 21, 3, '#c4cae6'); P.circ(204, 29, 2, '#c4cae6');
    g.fillStyle = 'rgba(120,130,200,0.15)';
    for (let i = 0; i < 5; i++) g.fillRect(20 + i * 70, 40 + (i % 2) * 12, 60, 3);
    g.fillStyle = '#3d4052'; g.fillRect(0, 88, W, HUD_Y - 88);
    for (let y = 88; y < HUD_Y; y += 4) { g.fillStyle = '#34374a'; g.fillRect(0, y, W, 1); }
    // barandilla
    g.fillStyle = '#5d6072'; g.fillRect(0, 76, W, 4); g.fillStyle = '#8a8ea0'; g.fillRect(0, 76, W, 1);
    for (let x = 4; x < W; x += 12) { g.fillStyle = '#4a4d60'; g.fillRect(x, 80, 4, 8); }
  }
  bgCache[kind] = c;
  return c;
}

// ------------------------------------------------------------------ Escena
export class BattleScene {
  constructor(game, cfg, onEnd) {
    this.game = game; this.cfg = cfg; this.onEnd = onEnd;
    this.runner = new Runner();
    this.party = G.party.map((m, i) => new PartyUnit(m, i));
    const ids = FORMATIONS[cfg.formation];
    this.enemies = ids.map((id, i) => new EnemyUnit(id, i));
    this.layoutEnemies();
    this.state = 'intro';
    this.t = 0;
    this.readyQueue = [];
    this.actions = [];
    this.current = null;
    this.menu = null;
    this.popups = [];
    this.fx = [];
    this.banner = null;
    this.info = null;
    this.flashA = 0; this.flashC = '#fff';
    this.shakeT = 0; this.shakeA = 0;
    this.darken = 0;
    this.result = null;
    this.introT = 0;
    this.boss = this.enemies.find((e) => e.d.custom === 'devoraluz');
    this.core = this.enemies.find((e) => e.d.custom === 'centinela');
    this.lastTarget = {};
    for (const u of this.party) {
      u.atb = cfg.advantage === 'preemptive' ? rand(0.8, 1) : cfg.advantage === 'ambush' ? 0 : rand(0.05, 0.45);
      u.ox = 60;
    }
    for (const e of this.enemies) e.atb = cfg.advantage === 'ambush' ? rand(0.75, 1) : cfg.advantage === 'preemptive' ? 0 : rand(0, 0.35);
    this.music = cfg.music || (this.enemies.some((e) => e.d.custom) ? 'boss' : 'battle');
    Music.play(this.music, { restart: true });
    this.runner.run(this.intro(), 'intro');
  }

  layoutEnemies() {
    const lay = FORMATION_POS[this.cfg.formation] || ENEMY_LAYOUT[Math.min(5, this.enemies.length)];
    this.enemies.forEach((e, i) => {
      [e.hx, e.hy] = lay[i];
      if (e.d.sprite === 'boss') { e.hx = 82; e.hy = 100; }
    });
  }

  *intro() {
    // los aliados entran corriendo desde la derecha
    let t = 0;
    while (t < 0.45) { t += 1 / 60; for (const u of this.party) u.ox = lerp(60, 0, ease.outCubic(Math.min(1, t / 0.45))); yield; }
    for (const u of this.party) u.ox = 0;
    if (this.cfg.advantage === 'preemptive') yield* this.say('¡Ataque preventivo!', 1.2);
    else if (this.cfg.advantage === 'ambush') yield* this.say('¡Emboscada!', 1.2);
    if (!G.flag('tipBattle')) {
      G.set('tipBattle');
      yield* this.tip('Cuando la barra de tiempo de un personaje se llena, puede actuar. Elige con las flechas y confirma con ' + input.label('confirm') + '; ' + input.label('cancel') + ' vuelve atrás o cambia de personaje.\nEn Configuración puedes elegir el modo Espera (el tiempo se detiene al elegir) o Activo.');
    }
    this.state = 'main';
  }

  *say(text, dur = 1) { this.info = { text, t: 0 }; yield dur; this.info = null; }

  *tip(text) {
    this.tipBox = { text, t: 0 };
    yield 0.3;
    yield { done: () => input.pressed('confirm') };
    input.consume('confirm');
    sfx('confirm');
    this.tipBox = null;
  }

  get aliveEnemies() { return this.enemies.filter((e) => e.alive && !e.gone); }
  get aliveParty() { return this.party.filter((u) => u.alive); }

  get paused() {
    if (this.state !== 'main' || this.current || this.tipBox) return true;
    if (Settings.data.battleMode === 'wait' && this.menu && this.menu.level !== 'root') return true;
    return false;
  }

  atbRate(u) {
    const mult = 0.55 + 0.15 * ((Settings.data.battleSpeed || 3) - 1);
    let r = (u.spd + 26) / 115 * mult;
    if (u.isEnemy && u.d.custom && u.phase2) r *= 1.25;
    return r;
  }

  // ---------------------------------------------------------------- bucle
  update(dt) {
    this.t += dt;
    this.runner.update(dt);
    for (const e of this.enemies) e.animT += dt;
    this.updateFx(dt);
    if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - dt * 3);
    if (this.shakeT > 0) this.shakeT -= dt;
    for (const u of [...this.party, ...this.enemies]) { if (u.flash > 0) u.flash -= dt; if (u.shake > 0) u.shake -= dt; u.poseT += dt; }

    if (this.state === 'main') {
      if (!this.paused) this.tickAtb(dt);
      this.checkReady();
      if (this.menu) this.updateMenu();
      else if (this.readyQueue.length) this.openMenu(this.readyQueue[0]);
      if (!this.current && this.actions.length) this.startNextAction();
      if (!this.current) this.checkEnd();
    } else if (this.state === 'result' && this.resultWait) {
      // gestionado por la corrutina de victoria
    }
  }

  tickAtb(dt) {
    for (const u of [...this.party, ...this.enemies]) {
      if (!u.alive || u.gone || u.queued || u.atb >= 1) continue;
      if (u.asleep) {
        u.status.sleep -= dt;
        if (u.status.sleep <= 0) { delete u.status.sleep; this.popup(u, 'Despierta', COLORS.d); }
        continue;
      }
      u.atb = Math.min(1, u.atb + this.atbRate(u) * dt);
    }
  }

  checkReady() {
    for (const e of this.aliveEnemies) {
      if (e.atb >= 1 && !e.queued && !e.asleep) { e.queued = true; this.actions.push(this.enemyAI(e)); }
    }
    for (const u of this.party) {
      if (u.alive && !u.asleep && u.atb >= 1 && !u.queued && !this.readyQueue.includes(u)) this.readyQueue.push(u);
    }
    this.readyQueue = this.readyQueue.filter((u) => u.alive && !u.asleep && !u.queued);
    if (this.menu && !this.readyQueue.includes(this.menu.unit)) this.menu = null;
  }

  checkEnd() {
    if (this.state !== 'main') return;
    if (!this.aliveEnemies.length && this.enemies.every((e) => !e.alive ? e.gone : true)) { this.state = 'result'; this.runner.run(this.victory(), 'victory'); }
    else if (!this.aliveParty.length) { this.state = 'result'; this.runner.run(this.defeat(), 'defeat'); }
  }

  // ---------------------------------------------------------------- menú de órdenes
  openMenu(unit) {
    const m = unit.m;
    const cmds = [];
    if (unit.limit >= 100) cmds.push({ label: SKILLS[m.def.limit].name, value: 'limit', color: COLORS.o });
    else cmds.push({ label: 'Atacar', value: 'attack' });
    cmds.push({ label: m.def.skillCmd, value: 'skill' });
    cmds.push({ label: 'Objeto', value: 'item' });
    cmds.push({ label: 'Defender', value: 'defend' });
    cmds.push({ label: 'Huir', value: 'flee', enabled: this.cfg.canFlee !== false });
    this.menu = { unit, level: 'root', root: new ListMenu(cmds, { rows: 5 }), sub: null, target: null };
    if (this.lastCmd && this.lastCmd[unit.id] !== undefined) this.menu.root.index = this.lastCmd[unit.id];
  }

  updateMenu() {
    const M = this.menu;
    const u = M.unit;
    if (M.level === 'root') {
      if ((input.pressed('next') || input.pressed('prev')) && this.readyQueue.length > 1) {
        input.consume(); sfx('cursor');
        this.readyQueue.push(this.readyQueue.shift());
        this.openMenu(this.readyQueue[0]);
        return;
      }
      const r = M.root.update();
      if (r === 'cancel') {
        if (this.readyQueue.length > 1) { this.readyQueue.push(this.readyQueue.shift()); this.openMenu(this.readyQueue[0]); }
        return;
      }
      if (r !== 'confirm') return;
      const cmd = M.root.current.value;
      this.lastCmd = this.lastCmd || {}; this.lastCmd[u.id] = M.root.index;
      if (cmd === 'attack') this.beginTarget(SKILLS.attack, { skill: 'attack' });
      else if (cmd === 'limit') this.beginTarget(SKILLS[u.m.def.limit], { skill: u.m.def.limit, limit: true });
      else if (cmd === 'defend') { this.commit({ type: 'defend' }); }
      else if (cmd === 'flee') { this.commit({ type: 'flee' }); }
      else if (cmd === 'skill') {
        const items = u.m.skills.map((id) => ({ label: SKILLS[id].name, right: SKILLS[id].mp, value: id, enabled: u.mp >= SKILLS[id].mp, rightColor: COLORS.b }));
        if (!items.length) { sfx('buzzer'); return; }
        M.sub = new ListMenu(items, { cols: 2, rows: 4 }); M.subKind = 'skill'; M.level = 'sub';
      } else if (cmd === 'item') {
        const items = Object.keys(G.items).filter((id) => ITEMS[id] && ITEMS[id].kind === 'item' && ITEMS[id].battle)
          .map((id) => ({ label: ITEMS[id].name, right: '×' + G.count(id), value: id }));
        if (!items.length) { sfx('buzzer'); this.flashInfo('No tienes objetos utilizables.'); return; }
        M.sub = new ListMenu(items, { cols: 2, rows: 4 }); M.subKind = 'item'; M.level = 'sub';
      }
    } else if (M.level === 'sub') {
      const r = M.sub.update();
      if (r === 'cancel') { M.level = 'root'; M.sub = null; return; }
      if (r !== 'confirm') return;
      const id = M.sub.current.value;
      if (M.subKind === 'skill') this.beginTarget(SKILLS[id], { skill: id });
      else this.beginTarget({ ...ITEMS[id] }, { item: id });
    } else if (M.level === 'target') {
      this.updateTarget();
    }
  }

  flashInfo(text) { this.runner.run(this.say(text, 1.2)); }

  beginTarget(def, action) {
    const M = this.menu;
    const t = def.target;
    let pool;
    if (t === 'enemy' || t === 'enemies') pool = this.aliveEnemies;
    else if (t === 'allyKO') pool = this.party.filter((p) => !p.alive);
    else if (t === 'ally' || t === 'allies') pool = this.aliveParty;
    else if (t === 'self') pool = [M.unit];
    if (!pool || !pool.length) { sfx('buzzer'); return; }
    let idx = 0;
    const key = t.startsWith('enem') ? 'enemy' : 'ally';
    const last = this.lastTarget[M.unit.id + key];
    if (last && pool.includes(last)) idx = pool.indexOf(last);
    else if (key === 'ally' && t === 'ally') {
      // por defecto, el aliado más herido para curaciones
      if (def.type === 'heal' || (def.effect && def.effect.heal)) idx = pool.reduce((bi, u, i) => (u.hp / u.maxHp < pool[bi].hp / pool[bi].maxHp ? i : bi), 0);
      else idx = pool.indexOf(M.unit) >= 0 ? pool.indexOf(M.unit) : 0;
    }
    M.prevLevel = M.level;
    M.level = 'target';
    M.target = { pool, idx, all: t === 'enemies' || t === 'allies', def, action, key };
  }

  updateTarget() {
    const M = this.menu, T = M.target;
    const n = T.pool.length;
    if (!T.all) {
      const sorted = T.pool;
      if (input.repeat('down') || input.repeat('right')) { T.idx = (T.idx + 1) % n; sfx('cursor'); }
      if (input.repeat('up') || input.repeat('left')) { T.idx = (T.idx + n - 1) % n; sfx('cursor'); }
      void sorted;
    }
    if (input.pressed('cancel')) { input.consume(); sfx('cancel'); M.level = M.prevLevel; return; }
    if (input.pressed('confirm')) {
      input.consume(); sfx('confirm');
      const targets = T.all ? T.pool : [T.pool[T.idx]];
      if (!T.all) this.lastTarget[M.unit.id + T.key] = T.pool[T.idx];
      this.commit({ ...T.action, targets });
    }
  }

  commit(action) {
    const u = this.menu.unit;
    action.unit = u;
    if (action.type === 'defend') action.skillName = 'Defender';
    u.queued = true;
    if (action.type === 'defend') { u.defending = true; }
    this.actions.push(action);
    this.readyQueue = this.readyQueue.filter((x) => x !== u);
    this.menu = null;
  }

  // ---------------------------------------------------------------- IA enemiga
  enemyAI(e) {
    if (e.d.custom === 'devoraluz') return this.bossAI(e);
    if (e.d.custom === 'centinela') return this.sentinelAI(e);
    if (e.d.custom === 'bibliotecaria') return this.librarianAI(e);
    const opts = e.d.ai.filter(([id, , flag]) => !(flag === 'once' && e.used[id]));
    const total = opts.reduce((a, [, w]) => a + w, 0);
    let r = Math.random() * total, pickId = opts[0][0];
    for (const [id, w] of opts) { r -= w; if (r <= 0) { pickId = id; break; } }
    e.used[pickId] = true;
    const sk = SKILLS[pickId];
    let targets;
    if (sk.target === 'enemies') targets = this.aliveParty;
    else if (sk.target === 'allies') targets = this.aliveEnemies;
    else if (sk.target === 'self') targets = [e];
    else targets = [this.pickPartyTarget()];
    return { unit: e, skill: pickId, targets };
  }

  pickPartyTarget() {
    const alive = this.aliveParty;
    // preferencia leve por los más débiles y por quien no defiende
    const weights = alive.map((u) => (u.defending ? 0.6 : 1) * (u.hp / u.maxHp < 0.35 ? 1.4 : 1) * (u.id === 'aren' ? 1.15 : 1));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < alive.length; i++) { r -= weights[i]; if (r <= 0) return alive[i]; }
    return alive[0];
  }

  bossAI(e) {
    e.turns = (e.turns || 0) + 1;
    if (e.eyeOpen && e.charged) return { unit: e, skill: 'eclipse', targets: this.aliveParty, after: 'closeEye' };
    if (!e.phase2 && e.hp < e.maxHp * 0.55) return { unit: e, skill: 'invocar', targets: [e], special: 'phase2' };
    if (!e.eyeOpen && e.turns % 3 === 0) return { unit: e, skill: 'abrir_ojo', targets: [e], special: 'openEye' };
    if (e.phase2 && chance(0.2) && !e.eyeOpen) return { unit: e, skill: 'niebla', targets: this.aliveParty };
    const sk = chance(0.6) ? 'zarpa' : 'absorber';
    return { unit: e, skill: sk, targets: [this.pickPartyTarget()] };
  }

  get arms() { return this.enemies.filter((x) => x.d.custom === 'brazo'); }

  /** Centinela: los brazos protegen el núcleo, se reconstruyen y el núcleo carga descargas. */
  sentinelAI(e) {
    e.turns = (e.turns || 0) + 1;
    const dead = this.arms.filter((a) => !a.alive);
    if (e.charged) return { unit: e, skill: 'descarga', targets: this.aliveParty, after: 'discharge' };
    if (!e.phase2 && e.hp < e.maxHp * 0.5) return { unit: e, skill: 'cargar_nucleo', targets: [e], special: 'overload' };
    if (dead.length) {
      e.rebuildIn = (e.rebuildIn ?? 3) - 1;
      if (e.rebuildIn <= 0) { e.rebuildIn = 3; return { unit: e, skill: 'reconstruir', targets: [e], special: 'rebuild' }; }
    } else e.rebuildIn = 3;
    if (e.phase2 && e.turns % 3 === 0) return { unit: e, skill: 'cargar_nucleo', targets: [e], special: 'charge' };
    if (chance(0.35)) return { unit: e, skill: 'temblor', targets: this.aliveParty };
    return { unit: e, skill: 'haz_runico', targets: [this.pickPartyTarget()] };
  }

  get tomes() { return this.enemies.filter((x) => x.eid === 'tomo'); }

  /**
   * Bibliotecaria de Ceniza: invoca tomos y, de vez en cuando, se pone a leer una sentencia
   * que cae sobre todo el grupo. Una llama en la página interrumpe la lectura.
   */
  librarianAI(e) {
    e.turns = (e.turns || 0) + 1;
    if (e.reading) return { unit: e, skill: 'sentencia', targets: this.aliveParty, after: 'endReading' };
    if (!e.phase2 && e.hp < e.maxHp * 0.5) return { unit: e, skill: 'desencuadernar', targets: [e], special: 'unbind' };
    const books = this.tomes.filter((b) => b.alive && !b.gone);
    if (e.turns === 1 || (!books.length && e.turns % 3 === 0)) return { unit: e, skill: 'invocar_tomos', targets: [e], special: 'summonTomes' };
    if (e.turns % (e.phase2 ? 3 : 4) === 2) return { unit: e, skill: 'abrir_libro', targets: [e], special: 'read' };
    const r = Math.random();
    if (r < 0.3) return { unit: e, skill: 'ceniza', targets: this.aliveParty };
    if (r < 0.45) return { unit: e, skill: 'olvido', targets: [this.pickPartyTarget()] };
    return { unit: e, skill: 'glosa_oscura', targets: [this.pickPartyTarget()] };
  }

  /** Saca tomos hasta tener n vivos, en los huecos libres alrededor de la Bibliotecaria. */
  *summonTomes(n) {
    for (let i = 0; i < TOME_POS.length && this.tomes.filter((b) => b.alive && !b.gone).length < n; i++) {
      const [hx, hy] = TOME_POS[i];
      if (this.tomes.some((b) => b.alive && !b.gone && b.hx === hx && b.hy === hy)) continue;
      const b = new EnemyUnit('tomo', this.enemies.length);
      b.hx = hx; b.hy = hy; b.atb = rand(0, 0.3); b.appear = 0;
      this.enemies.push(b);
      this.spawn('summon', b);
      sfx('page');
      yield 0.3;
    }
  }

  /** El fuego quema la página que lee la Bibliotecaria. */
  *burnPage(t) {
    t.reading = false; t.atb = 0;
    this.actions = this.actions.filter((a) => a.unit !== t);
    t.queued = false;
    sfx('fire'); this.flash('#ff9a3a', 0.5);
    this.popup(t, '¡Interrumpida!', COLORS.o);
    yield* this.say('¡La página arde! La lectura se interrumpe.', 1.3);
  }

  // ---------------------------------------------------------------- ejecución
  startNextAction() {
    const a = this.actions.shift();
    const u = a.unit;
    if (!u.alive || u.gone) { u.queued = false; return; }
    if (u.asleep) { u.queued = false; u.atb = 0; return; }
    this.current = this.runner.run(this.execute(a), 'action');
  }

  *execute(a) {
    const u = a.unit;
    u.defending = a.type === 'defend';
    // veneno al comienzo del turno
    if (u.status.poison) {
      const dmg = Math.max(1, Math.floor(u.maxHp * 0.06));
      sfx('poison');
      this.spawn('acid', u);
      this.damage(u, dmg, { color: COLORS.p, noLimit: true });
      yield 0.5;
      if (!u.alive) { this.finishAction(u); return; }
    }
    if (a.type === 'defend') {
      sfx('guard');
      this.spawn('shield', u);
      this.popup(u, 'Defensa', COLORS.b);
      yield 0.4;
    } else if (a.type === 'flee') {
      yield* this.tryFlee(u);
      if (this.result) return;
    } else if (a.item) {
      yield* this.useItem(u, a.item, this.retarget(a.targets, ITEMS[a.item].target));
    } else {
      const sk = SKILLS[a.skill];
      const targets = this.retarget(a.targets, sk.target, u);
      if (targets.length) yield* this.useSkill(u, a.skill, targets, a);
    }
    if (a.after === 'closeEye') {
      u.eyeOpen = false; u.charged = false;
      yield* this.say('El ojo de Devoraluz se cierra.', 1);
    }
    if (a.after === 'discharge') u.charged = false;
    if (a.after === 'endReading') u.reading = false;
    if (this.pendingBurn) { const b = this.pendingBurn; this.pendingBurn = null; if (b.alive) yield* this.burnPage(b); }
    this.finishAction(u);
    yield* this.bossEvents();
  }

  finishAction(u) {
    u.atb = 0; u.queued = false;
    if (u.buffs.atkUp && --u.buffs.atkUp <= 0) delete u.buffs.atkUp;
    if (u.buffs.protect && --u.buffs.protect <= 0) delete u.buffs.protect;
    this.current = null;
  }

  retarget(targets, kind, user) {
    if (kind === 'allyKO') return targets.filter((t) => !t.alive);
    if (kind === 'self') return [user];
    const pool = (targets[0] && targets[0].isEnemy) ? this.aliveEnemies : this.aliveParty;
    if (kind === 'enemies' || kind === 'allies') return pool;
    const alive = targets.filter((t) => t.alive && !t.gone);
    if (alive.length) return alive;
    return pool.length ? [pool[0]] : [];
  }

  *tryFlee(u) {
    if (this.cfg.canFlee === false) { sfx('buzzer'); yield* this.say('¡No hay escapatoria!', 1); return; }
    const ps = this.aliveParty.reduce((a, x) => a + x.spd, 0) / this.aliveParty.length;
    const es = this.aliveEnemies.reduce((a, x) => a + x.spd, 0) / Math.max(1, this.aliveEnemies.length);
    const p = clamp(0.5 + (ps - es) * 0.04 + (this.fleeTries || 0) * 0.15, 0.25, 0.95);
    this.fleeTries = (this.fleeTries || 0) + 1;
    yield* this.say('Intentáis huir...', 0.6);
    if (Math.random() < p) {
      sfx('run');
      let t = 0;
      while (t < 0.5) { t += 1 / 60; for (const x of this.party) x.ox = lerp(0, 90, t / 0.5); yield; }
      this.end('flee');
    } else {
      yield* this.say('¡No habéis podido escapar!', 0.9);
    }
  }

  *useItem(u, id, targets) {
    const it = ITEMS[id];
    if (!G.has(id)) { yield* this.say('Ya no te quedan.', 0.8); return; }
    G.removeItem(id);
    this.banner = { text: it.name, t: 0 };
    yield* this.stepForward(u);
    const e = it.effect;
    if (e.damage) {
      const tgt = targets[0];
      sfx('fire'); this.spawn('fire', tgt);
      yield 0.35;
      const mult = this.elemMult(tgt, e.elem);
      this.damage(tgt, Math.round(e.damage * rand(0.92, 1.08) * (mult.m || 1)), { weak: mult.weak });
      if (e.elem === 'fire' && tgt.reading && tgt.alive) this.pendingBurn = tgt;
    } else {
      for (const t of targets) {
        sfx('heal'); this.spawn('heal', t);
      }
      yield 0.35;
      for (const t of targets) {
        if (e.heal) this.heal(t, e.heal);
        if (e.mp) { const v = Math.min(t.maxMp - t.mp, e.mp); t.mp += v; this.popup(t, String(v), COLORS.b); }
        if (e.cure) { for (const s of e.cure) delete t.status[s]; this.popup(t, 'Curado', COLORS.v); }
        if (e.revive && !t.alive) { t.hp = Math.max(1, Math.floor(t.maxHp * e.revive)); t.atb = 0; this.popup(t, 'Reanimado', COLORS.v); }
      }
    }
    yield 0.4;
    yield* this.stepBack(u);
    this.banner = null;
  }

  *useSkill(u, id, targets, a) {
    const sk = SKILLS[id];
    if (sk.mp && !u.isEnemy) {
      if (u.mp < sk.mp) { yield* this.say('¡No te quedan PM suficientes!', 0.9); return; }
      u.mp -= sk.mp;
    }
    if (a.limit) { u.limit = 0; sfx('limit'); this.flash('#ffd56b', 0.6); }
    if (id !== 'attack') this.banner = { text: sk.name, t: 0 };

    if (sk.type === 'special') { yield* this.special(u, a); this.banner = null; return; }

    const physical = sk.type === 'phys' || sk.type === 'steal';
    if (physical) yield* this.approach(u, targets);
    else yield* this.cast(u, sk);

    if (sk.type === 'phys' || sk.type === 'magic') {
      const hits = sk.hits || 1;
      for (let h = 0; h < hits; h++) {
        this.playFx(sk.fx, u, targets);
        yield physical ? 0.16 : this.fxDelay(sk.fx);
        for (const t of targets) {
          if (!t.alive) continue;
          this.resolveHit(u, t, sk);
        }
        if (sk.drain) { /* resuelto en resolveHit */ }
        yield hits > 1 ? 0.22 : 0.3;
      }
    } else if (sk.type === 'steal') {
      const t = targets[0];
      this.spawn('steal', t, u);
      yield 0.25;
      const id = t.d.steal;
      if (!id || t.stolen) { this.popup(t, 'Nada', COLORS.d); yield* this.say(`${t.name} no tiene nada que robar.`, 1); }
      else if (chance(clamp(0.5 + (u.spd - t.spd) * 0.02 - (t.d.boss ? 0.15 : 0), 0.2, 0.9))) {
        t.stolen = true; G.addItem(id); sfx('item');
        this.popup(t, '¡Robado!', COLORS.g);
        yield* this.say(`¡Robas ${ITEMS[id].name}!`, 1.1);
      } else { sfx('miss'); this.popup(t, 'Fallo', COLORS.d); yield 0.3; }
      u.limit += 4;
    } else if (sk.type === 'revive') {
      for (const t of targets) this.spawn('sanctuary', t);
      sfx('heal');
      yield 0.45;
      for (const t of targets) if (!t.alive) { t.hp = Math.max(1, Math.floor(t.maxHp * sk.revive)); t.atb = 0; this.popup(t, 'Reanimado', COLORS.v); }
      yield 0.3;
    } else if (sk.type === 'heal' || sk.type === 'sanctuary') {
      for (const t of targets) this.spawn(sk.type === 'sanctuary' ? 'sanctuary' : 'heal', t);
      sfx('heal');
      yield 0.45;
      for (const t of targets) {
        if (sk.type === 'sanctuary') {
          if (!t.alive) { t.hp = 1; this.popup(t, 'Reanimado', COLORS.v); }
          this.heal(t, Math.floor(t.maxHp * 0.6));
        } else if (t.alive) this.heal(t, Math.round((sk.power * u.mag * 1.2 + 10) * rand(0.94, 1.06)));
      }
      yield 0.3;
    } else if (sk.type === 'buff') {
      sfx('buff');
      for (const t of targets) this.spawn(sk.buff === 'protect' ? 'shield' : 'buff', t);
      yield 0.4;
      for (const t of targets) { t.buffs[sk.buff] = sk.turns; this.popup(t, sk.buff === 'protect' ? 'Égida' : 'Ataque ↑', sk.buff === 'protect' ? COLORS.b : COLORS.r); }
      yield 0.3;
    } else if (sk.type === 'cure') {
      sfx('heal');
      for (const t of targets) this.spawn('heal', t);
      yield 0.4;
      for (const t of targets) { for (const s of sk.cures) delete t.status[s]; this.popup(t, 'Purificado', COLORS.v); }
      yield 0.2;
    } else if (sk.type === 'status') {
      this.playFx(sk.fx, u, targets);
      yield 0.5;
      for (const t of targets) this.tryStatus(t, sk.status, sk.chance, true);
      yield 0.4;
    } else if (sk.type === 'analyze') {
      sfx('magic');
      this.spawn('analyze', targets[0]);
      yield 0.5;
      const t = targets[0];
      t.analyzed = true;
      G.set('scan:' + t.eid);
      const weak = (t.d.weak || []).map((e) => ELEMENTS[e]).join(', ') || 'ninguna';
      const res = [...(t.d.resist || []), ...(t.d.immune || [])].map((e) => ELEMENTS[e]).join(', ');
      this.scanBox = { t: 0, lines: [`{g}${t.name}{/}   PV ${t.hp}/${t.maxHp}`, `Débil: {o}${weak}{/}` + (res ? `   Resiste: {b}${res}{/}` : '') + (t.d.physResist ? '   {d}Etéreo{/}' : '')] };
      yield 0.3;
      yield { done: () => input.pressed('confirm') || this.scanBox.t > 4 };
      input.consume('confirm');
      this.scanBox = null;
    }

    if (physical) yield* this.retreat(u);
    else yield* this.endCast(u);
    this.banner = null;
  }

  *special(u, a) {
    if (a.special === 'summonTomes') {
      sfx('magic'); this.flash('#efe4c8', 0.35);
      yield* this.say('Los libros de las estanterías cobran vida...', 1.1);
      yield* this.summonTomes(2);
      return;
    }
    if (a.special === 'unbind') {
      u.phase2 = true;
      sfx('quake'); this.shake(4, 0.8); this.flash('#ff7a3a', 0.6);
      yield* this.say('¡La Bibliotecaria se desencuaderna! Sus páginas arden en el aire.', 1.5);
      yield* this.summonTomes(3);
      return;
    }
    if (a.special === 'read') {
      sfx('page'); this.flash('#ffcf7a', 0.35);
      u.reading = true;
      yield* this.say('La Bibliotecaria abre un libro prohibido y empieza a leer...', 1.4);
      if (!G.flag('tipReading')) {
        G.set('tipReading');
        yield* this.tip('Cuando termine de leer, su sentencia caerá sobre todo el grupo. Mientras tanto, un solo golpe de {g}fuego{/} quemará la página e interrumpirá la lectura. Si no tienes fuego a mano, defiéndete.');
      }
      return;
    }
    if (a.special === 'charge' || a.special === 'overload') {
      sfx('magic'); this.flash('#7fe8ff', 0.5);
      if (a.special === 'overload') {
        u.phase2 = true;
        sfx('quake'); this.shake(4, 0.8);
        yield* this.say('¡El núcleo del Centinela se pone al rojo!', 1.4);
      }
      u.charged = true;
      yield* this.say('El núcleo acumula energía...', 1.2);
      if (!G.flag('tipCore')) {
        G.set('tipCore');
        yield* this.tip('Con el núcleo cargado, el próximo ataque del Centinela alcanzará a todo el grupo. Pero también queda expuesto: recibe más daño hasta que descarga. ¿Atacar con todo o defenderse?');
      }
      return;
    }
    if (a.special === 'rebuild') {
      sfx('quake'); this.shake(3, 0.6);
      yield* this.say('¡El Centinela reconstruye sus brazos!', 1.2);
      for (const arm of this.arms) {
        if (arm.alive) continue;
        arm.hp = Math.floor(arm.maxHp * 0.5); arm.gone = false; arm.dying = 0; arm.appear = 0;
        arm.atb = 0; arm.status = {}; arm.buffs = {}; arm.queued = false;
        this.spawn('summon', arm);
        yield 0.3;
      }
      return;
    }
    if (a.special === 'openEye') {
      sfx('dark');
      this.flash('#6a2aa0', 0.5);
      u.eyeOpen = true; u.charged = true;
      yield* this.say('¡El ojo de Devoraluz se abre! La oscuridad se concentra...', 1.6);
      if (!G.flag('tipEye')) {
        G.set('tipEye');
        yield* this.tip('Con el ojo abierto, Devoraluz es vulnerable: ¡atácalo con todo! Pero prepara al grupo: su próximo ataque será devastador. Defender reduce el daño a la mitad.');
      }
    } else if (a.special === 'phase2') {
      u.phase2 = true;
      sfx('quake'); this.shake(4, 0.8); this.flash('#2a0a40', 0.8);
      yield* this.say('¡La oscuridad se desborda!', 1.2);
      for (let i = 0; i < 2; i++) {
        const f = new EnemyUnit('fragmento', this.enemies.length);
        f.hx = [40, 150][i]; f.hy = [70, 108][i];
        f.atb = rand(0, 0.4); f.appear = 0;
        this.enemies.push(f);
        this.spawn('summon', f);
        sfx('dark');
        yield 0.35;
      }
      yield 0.3;
    }
  }

  *bossEvents() {
    const b = this.boss;
    if (!b || !b.alive) return;
    if (!b.teodoro && b.hp < b.maxHp * 0.3) {
      b.teodoro = true;
      const aren = this.party.find((p) => p.id === 'aren');
      this.current = { done: false };
      yield 0.3;
      yield* this.tip('{g}Teodoro{/}: ¡Aren! ¡El farol! ¡La Llama aún vive dentro de él! ¡Levántalo!');
      if (aren) {
        if (!aren.alive) { aren.hp = Math.floor(aren.maxHp * 0.4); }
        aren.limit = 100;
        sfx('limit'); this.flash('#ffd56b', 0.9);
        this.spawn('sanctuary', aren);
        this.popup(aren, '¡Ímpetu!', COLORS.o);
        yield 0.6;
      }
      this.current = null;
    }
  }

  // ---------------------------------------------------------------- cálculo
  elemMult(t, elem) {
    if (!elem) return { m: 1 };
    if (!t.isEnemy) return { m: 1 };
    const d = t.d;
    if ((d.immune || []).includes(elem)) return { m: 0, immune: true };
    if (t.eyeOpen && (elem === 'light' || elem === 'fire')) return { m: 1.5, weak: true };
    if ((d.weak || []).includes(elem)) return { m: 1.5, weak: true };
    if ((d.resist || []).includes(elem)) return { m: 0.5, resist: true };
    return { m: 1 };
  }

  resolveHit(u, t, sk) {
    const physical = sk.type === 'phys';
    if (physical && t.evade && chance(t.evade)) { sfx('miss'); this.popup(t, 'Fallo', COLORS.d); return; }
    let base;
    if (physical) { const a = u.effAtk, d = t.effDef; base = sk.power * a * a / (a + d) * rand(0.9, 1.1); }
    else { const m = u.mag, r = t.effRes; base = sk.power * m * m / (m + r) * rand(0.93, 1.07); }
    const elem = sk.elem || (physical && sk.fx === 'weapon' && !u.isEnemy ? u.weaponElem : null);
    const em = this.elemMult(t, elem);
    let mult = em.m;
    let crit = false;
    if (physical && !u.isEnemy && chance(0.07)) { crit = true; mult *= 1.6; }
    if (physical && t.isEnemy && t.d.physResist && !elem) mult *= t.d.physResist;
    if (t.isEnemy && t.d.custom === 'devoraluz') mult *= t.eyeOpen ? 1.6 : 0.6;
    if (t.isEnemy && t.d.custom === 'centinela') {
      if (this.arms.some((a) => a.alive)) {
        mult *= 0.35;
        if (!this.armTip) { this.armTip = true; this.runner.run(this.say('Los brazos protegen el núcleo.', 1.2)); }
      }
      if (t.charged) mult *= 1.5;
    }
    if (t.defending) mult *= physical ? 0.5 : 0.6;
    if (sk.target === 'enemies' && sk.type === 'magic' && !sk.limit) mult *= 1;
    let dmg = Math.max(em.m === 0 ? 0 : 1, Math.round(base * mult));
    if (em.immune) { this.popup(t, 'Inmune', COLORS.d); sfx('guard'); return; }
    if (crit) { sfx('crit'); this.shake(3, 0.25); }
    else sfx(physical ? 'hit' : 'hit');
    this.damage(t, dmg, { crit, weak: em.weak, resist: em.resist });
    if (elem === 'fire' && t.reading && t.alive) this.pendingBurn = t;
    if (sk.drain && u.alive) { this.heal(u, Math.round(dmg * 0.6)); }
    if (sk.status && t.alive) this.tryStatus(t, sk.status, sk.chance, false);
    if (!u.isEnemy) u.limit += 4;
    if (t.isEnemy && t.d.custom === 'devoraluz' && !t.eyeOpen && !this.shellTip) { this.shellTip = true; this.runner.run(this.say('Su coraza de sombra amortigua el golpe.', 1.2)); }
  }

  tryStatus(t, st, p, announce) {
    if (!t.alive) return;
    const imm = t.immune || [];
    if (imm.includes(st) || (t.isEnemy && t.d.boss)) { if (announce) this.popup(t, 'Inmune', COLORS.d); return; }
    if (!chance(p)) { if (announce) this.popup(t, 'Fallo', COLORS.d); return; }
    if (st === 'sleep') { t.status.sleep = 7; this.popup(t, 'Dormido', COLORS.p); }
    else if (st === 'poison') { t.status.poison = true; this.popup(t, 'Envenenado', COLORS.p); }
    sfx('debuff');
  }

  damage(t, dmg, { crit = false, weak = false, resist = false, color, noLimit } = {}) {
    t.hp = Math.max(0, t.hp - dmg);
    t.flash = 0.18; t.shake = 0.25;
    this.popup(t, String(dmg), color || (crit ? COLORS.g : COLORS.w), { crit, label: crit ? '¡Crítico!' : weak ? '¡Débil!' : resist ? 'Resiste' : null });
    if (!t.isEnemy && !noLimit) t.limit += (dmg / t.maxHp) * 110;
    // Recibir daño devuelve PM en proporción: perder toda la vida equivaldría a un 30 % del PM máximo.
    if (!t.isEnemy && t.hp > 0) t.m.regenMp((dmg / t.maxHp) * MP_ON_HIT);
    if (t.status.sleep && !color) { delete t.status.sleep; }
    if (t.hp <= 0) this.kill(t);
  }

  heal(t, v) {
    v = Math.min(t.maxHp - t.hp, Math.max(0, v));
    t.hp += v;
    this.popup(t, String(v), COLORS.v);
  }

  kill(t) {
    t.atb = 0; t.status = {}; t.buffs = {}; t.defending = false;
    if (t.isEnemy) {
      t.dying = 0.001; sfx('death');
      this.actions = this.actions.filter((a) => a.unit !== t);
      // sin núcleo, los brazos se desmoronan
      if (t.d.custom === 'centinela') for (const arm of this.arms) if (arm.alive) { arm.hp = 0; this.kill(arm); }
      // sin la Bibliotecaria, los tomos caen al suelo
      if (t.d.custom === 'bibliotecaria') for (const b of this.tomes) if (b.alive) { b.hp = 0; this.kill(b); }
    } else {
      t.limit = 0;
      this.readyQueue = this.readyQueue.filter((x) => x !== t);
      this.actions = this.actions.filter((a) => a.unit !== t);
      t.queued = false;
    }
  }

  // ---------------------------------------------------------------- animaciones de acción
  *stepForward(u) { if (u.isEnemy) return; let t = 0; while (t < 0.12) { t += 1 / 60; u.ox = lerp(0, -10, t / 0.12); yield; } }
  *stepBack(u) { if (u.isEnemy) return; let t = 0; while (t < 0.12) { t += 1 / 60; u.ox = lerp(-10, 0, t / 0.12); yield; } }

  *approach(u, targets) {
    if (u.isEnemy) {
      u.flash = 0.12;
      let t = 0;
      while (t < 0.14) { t += 1 / 60; u.ox = lerp(0, 16, t / 0.14); yield; }
      sfx('swing');
      return;
    }
    const tg = targets.length === 1 ? targets[0] : null;
    const dist = tg ? Math.max(20, (u.hx - (tg.hx + 26))) : 40;
    let t = 0;
    u.pose = 'run';
    while (t < 0.16) { t += 1 / 60; u.ox = -lerp(0, dist, ease.outQuad(t / 0.16)); yield; }
    u.pose = 'attack'; u.poseT = 0;
    sfx('swing');
  }

  *retreat(u) {
    if (u.isEnemy) { let t = 0; while (t < 0.14) { t += 1 / 60; u.ox = lerp(16, 0, t / 0.14); yield; } u.ox = 0; return; }
    const from = u.ox;
    u.pose = 'run';
    let t = 0;
    while (t < 0.16) { t += 1 / 60; u.ox = lerp(from, 0, ease.inOutSine(t / 0.16)); yield; }
    u.ox = 0; u.pose = 'idle';
  }

  *cast(u, sk) {
    if (u.isEnemy) { u.flash = 0.2; sfx('magic'); yield 0.25; return; }
    yield* this.stepForward(u);
    u.pose = 'cast';
    sfx('magic');
    for (let i = 0; i < 10; i++) this.fx.push({ kind: 'spark', x: u.hx + u.ox + rand(-8, 8), y: u.hy - rand(4, 22), vx: 0, vy: -20, life: 0.5, t: 0, c: sk.type === 'heal' || sk.type === 'sanctuary' ? '#a8ffb8' : '#ffd56b' });
    yield 0.3;
  }

  *endCast(u) {
    if (u.isEnemy) return;
    u.pose = 'idle';
    yield* this.stepBack(u);
  }

  fxDelay(fx) { return { knives: 0.3, gale: 0.45, thunder: 0.28, ice: 0.4, fire: 0.35, fireAll: 0.4, light: 0.35, stars: 0.6, eclipse: 0.7, dawnblade: 0.4, drain: 0.4, wave: 0.35 }[fx] || 0.3; }

  // ---------------------------------------------------------------- efectos
  pos(u) { return [u.hx + u.ox, u.hy - (u.isEnemy ? this.enemyH(u) / 2 : 12)]; }
  enemyH(e) { return e.d.sprite === 'boss' ? 56 : (e.frames ? e.frames[0].height : 20); }

  playFx(kind, user, targets) {
    const snd = { lightslash: 'light', wind: 'swing', knives: 'swing', dart: 'swing', gale: 'run', fire: 'fire', fireAll: 'fire', fireslash: 'fire', ice: 'ice', thunder: 'thunder', light: 'light', stars: 'light', dawnblade: 'light', eclipse: 'dark', drain: 'dark', wave: 'dark', claw: 'hit', bite: 'hit', acid: 'poison', spores: 'poison', mist: 'poison' }[kind];
    if (snd) sfx(snd);
    if (kind === 'eclipse') { this.darkenT = 1.2; this.flash('#3a0a5a', 0.7); this.shake(5, 0.6); }
    if (kind === 'thunder') this.flash('#ffffff', 0.7);
    if (kind === 'dawnblade') { this.flash('#fff2b0', 1); this.shake(4, 0.4); }
    if (kind === 'stars') this.flash('#c8d8ff', 0.4);
    if (kind === 'gale') { this.flash('#d8fff0', 0.5); this.shake(3, 0.4); }
    for (const t of targets) this.spawn(kind, t, user);
  }

  spawn(kind, t, user) {
    const [x, y] = this.pos(t);
    const P = (o) => this.fx.push({ t: 0, ...o });
    const burst = (n, cols, spd, life, grav = 0, size = 1) => {
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), s = rand(spd * 0.4, spd);
        P({ kind: 'spark', x: x + rand(-4, 4), y: y + rand(-4, 4), vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(life * 0.6, life), c: pick(cols), g: grav, size });
      }
    };
    switch (kind) {
      case 'weapon': case 'slash': case 'slash2':
        P({ kind: 'arc', x, y, life: 0.18, c: '#ffffff', r: 14, flip: kind === 'slash2' && Math.random() < 0.5 });
        burst(8, ['#ffffff', '#ffe9a0'], 90, 0.3);
        break;
      case 'fireslash':
        P({ kind: 'arc', x, y, life: 0.2, c: '#ffb347', r: 15 });
        burst(14, ['#ff7a2a', '#ffd56b', '#fff2b0'], 70, 0.5, -60);
        break;
      case 'lightslash':
        P({ kind: 'arc', x, y, life: 0.2, c: '#ffe27a', r: 15 });
        burst(14, ['#ffffff', '#ffe9a0', '#ffd56b'], 90, 0.45, -40);
        break;
      case 'wind':
        P({ kind: 'arc', x, y, life: 0.2, c: '#b8ffe0', r: 14, flip: true });
        P({ kind: 'ring', x, y, life: 0.35, c: '#c8fff0', r: 14 });
        burst(12, ['#ffffff', '#c8ffe8', '#8ae8c8'], 100, 0.4);
        break;
      case 'knives': case 'dart': {
        const [ux, uy] = user ? this.pos(user) : [x + 60, y];
        const n = kind === 'dart' ? 1 : 3;
        for (let i = 0; i < n; i++) P({ kind: 'shard', x: ux - 6, y: uy - 4 + i * 4, tx: x + rand(-3, 3), ty: y + rand(-4, 4), life: 0.22, delay: i * 0.05, c: kind === 'dart' ? '#c8ffb0' : '#e8f0ff' });
        if (kind === 'dart') for (let i = 0; i < 8; i++) P({ kind: 'spark', x: x + rand(-8, 8), y: y + rand(-6, 6), vx: rand(-10, 10), vy: rand(-14, 2), life: rand(0.5, 0.8), delay: 0.2, c: pick(['#e0a0ff', '#c8ffb0']), size: 2 });
        else burst(8, ['#ffffff', '#c8d0dc'], 70, 0.3);
        break;
      }
      case 'gale':
        for (let i = 0; i < 3; i++) P({ kind: 'ring', x, y, life: 0.5, delay: i * 0.08, c: '#c8fff0', r: 22 });
        for (let i = 0; i < 18; i++) { const a = rand(0, Math.PI * 2); P({ kind: 'seek', x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 20, tx: x, ty: y, life: 0.45, delay: i * 0.015, c: pick(['#ffffff', '#c8ffe8', '#e8f0ff']) }); }
        break;
      case 'steal':
        burst(10, ['#ffd56b', '#fff2b0', '#e2b04a'], 60, 0.4, 80);
        break;
      case 'claw': case 'bite':
        for (let i = 0; i < 3; i++) P({ kind: 'claw', x: x - 6 + i * 5, y: y - 8, life: 0.22, c: '#ff6b6b' });
        burst(6, ['#ffffff', '#ff9a9a'], 70, 0.3);
        break;
      case 'fire': case 'fireAll':
        for (let i = 0; i < 26; i++) P({ kind: 'spark', x: x + rand(-10, 10), y: y + rand(0, 12), vx: rand(-12, 12), vy: rand(-70, -30), life: rand(0.4, 0.8), c: pick(['#ff5a1a', '#ff9a3a', '#ffd56b', '#fff2b0']), size: pick([1, 2, 2, 3]) });
        P({ kind: 'glow', x, y, life: 0.5, c: 'rgba(255,140,40,', r: 26 });
        break;
      case 'ice':
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P({ kind: 'shard', x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 26, tx: x, ty: y, life: 0.35, c: '#bfefff' }); }
        P({ kind: 'crystal', x, y, life: 0.7, delay: 0.3 });
        break;
      case 'thunder':
        P({ kind: 'bolt', x, y, life: 0.35, seed: Math.random() * 100 });
        burst(10, ['#ffffff', '#fff27a'], 80, 0.35);
        break;
      case 'light': case 'analyze':
        P({ kind: 'beam', x, y, life: kind === 'analyze' ? 0.5 : 0.6, c: kind === 'analyze' ? 'rgba(127,211,255,' : 'rgba(255,250,210,' });
        burst(12, ['#ffffff', '#fff6c8'], 50, 0.6, -30);
        break;
      case 'stars':
        for (let i = 0; i < 8; i++) P({ kind: 'star', x: x + rand(-40, 20), y: -10 - i * 14, tx: x + rand(-8, 8), ty: y + rand(-6, 6), life: 0.55, delay: i * 0.05 });
        break;
      case 'dawnblade':
        P({ kind: 'bigarc', x, y, life: 0.35 });
        burst(16, ['#fff2b0', '#ffd56b', '#ffffff'], 110, 0.5);
        break;
      case 'heal': case 'healAll': case 'sanctuary':
        for (let i = 0; i < 16; i++) P({ kind: 'plus', x: x + rand(-10, 10), y: y + rand(-4, 16), vx: 0, vy: rand(-40, -20), life: rand(0.5, 0.9), c: kind === 'sanctuary' ? pick(['#fff2b0', '#a8ffb8']) : pick(['#a8ffb8', '#e8ffe8', '#7dff9a']) });
        if (kind === 'sanctuary') P({ kind: 'beam', x, y, life: 0.7, c: 'rgba(255,240,180,' });
        break;
      case 'shield':
        P({ kind: 'ring', x, y, life: 0.45, c: '#8fd0ff', r: 14 });
        break;
      case 'buff': case 'howl':
        for (let i = 0; i < 6; i++) P({ kind: 'arrow', x: x + rand(-8, 8), y: y + rand(0, 10), vy: -40, life: 0.6, delay: i * 0.05, c: '#ff7a6b' });
        break;
      case 'acid':
        burst(10, ['#9aff6a', '#5ad04a', '#d6ff9a'], 40, 0.5, 120);
        break;
      case 'spores': case 'mist':
        for (let i = 0; i < 14; i++) P({ kind: 'spark', x: x + rand(-16, 16), y: y + rand(-10, 10), vx: rand(-10, 10), vy: rand(-12, 4), life: rand(0.6, 1), c: pick(['#e0a0ff', '#b07ad8', '#ffc8f0']), size: 2 });
        break;
      case 'wave':
        for (let i = 0; i < 3; i++) P({ kind: 'ring', x, y, life: 0.5, delay: i * 0.1, c: '#9ab8ff', r: 18 });
        break;
      case 'drain': {
        const [ux, uy] = user ? this.pos(user) : [x, y];
        for (let i = 0; i < 12; i++) P({ kind: 'seek', x: x + rand(-6, 6), y: y + rand(-6, 6), tx: ux, ty: uy, life: 0.5, delay: i * 0.02, c: pick(['#b07ad8', '#ff6b8a']) });
        break;
      }
      case 'eclipse':
        P({ kind: 'ring', x, y, life: 0.7, c: '#a050ff', r: 22 });
        burst(14, ['#3a0a5a', '#7a3ab0', '#ff6b8a'], 70, 0.6);
        break;
      case 'summon':
        P({ kind: 'ring', x, y, life: 0.6, c: '#a050ff', r: 16 });
        burst(14, ['#7a3ab0', '#ff6b8a'], 60, 0.5);
        break;
      default:
        burst(8, ['#ffffff'], 60, 0.3);
    }
  }

  updateFx(dt) {
    for (const f of this.fx) {
      if (f.delay > 0) { f.delay -= dt; continue; }
      f.t += dt;
      if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.g) f.vy += f.g * dt; }
    }
    this.fx = this.fx.filter((f) => f.t < f.life);
    for (const p of this.popups) { p.t += dt; if (p.t < 0.5) { p.vy += 380 * dt; p.y += p.vy * dt; if (p.y > p.y0) { p.y = p.y0; p.vy = -p.vy * 0.35; } } }
    this.popups = this.popups.filter((p) => p.t < 1.2);
    for (const e of this.enemies) {
      if (e.dying > 0 && !e.gone) { e.dying += dt; if (e.dying > 0.7) e.gone = true; }
      if (e.appear !== undefined && e.appear < 1) e.appear = Math.min(1, e.appear + dt * 2.5);
    }
    if (this.banner) this.banner.t += dt;
    if (this.info) this.info.t += dt;
    if (this.scanBox) this.scanBox.t += dt;
    if (this.resultBox) this.resultBox.t += dt;
    if (this.darkenT > 0) this.darkenT -= dt;
  }

  popup(u, text, color, { crit = false, label = null } = {}) {
    const [x] = this.pos(u);
    const y = u.hy - (u.isEnemy ? Math.min(40, this.enemyH(u)) : 22);
    const stack = this.popups.filter((p) => p.u === u && p.t < 0.3).length;
    this.popups.push({ u, text, color, crit, label, x, y0: y - stack * 9, y: y - 10 - stack * 9, vy: -80, t: 0 });
  }

  flash(c, a) { this.flashC = c; this.flashA = a; }
  shake(a, t) { this.shakeA = a; this.shakeT = t; }

  // ---------------------------------------------------------------- final
  *victory() {
    this.menu = null;
    yield 0.5;
    Music.play('fanfare', { restart: true });
    for (const u of this.aliveParty) { u.pose = 'victory'; u.poseT = 0; }
    for (const e of this.enemies) G.set('seen:' + e.eid); // para el bestiario
    const exp = this.enemies.reduce((a, e) => a + e.d.exp, 0);
    const gold = this.enemies.reduce((a, e) => a + e.d.gold, 0);
    const drops = [];
    for (const e of this.enemies) for (const [id, p] of e.d.drops || []) if (chance(p)) drops.push(id);
    G.gold += gold;
    G.battles++;
    for (const d of drops) G.addItem(d);
    const lines = [`EXP {g}${exp}{/}    Monedas {g}${gold}{/}`];
    for (const d of drops) lines.push(`Obtienes {g}${ITEMS[d].name}{/}.`);
    const ups = [];
    for (const u of this.party) {
      // los caídos no reciben experiencia
      if (!u.alive) continue;
      const res = u.m.gainExp(exp);
      for (const r of res) ups.push({ u, r });
    }
    for (const u of this.party) { u.m.status = u.alive ? { ...u.status } : {}; delete u.m.status.sleep; }
    this.resultBox = { lines, t: 0 };
    const self = this;
    this.runner.run((function* () { yield 3.4; if (!self.result) Music.play('victory'); })(), 'music');
    yield 0.6;
    yield { done: () => input.pressed('confirm') && this.resultBox.t > 0.6 };
    input.consume('confirm');
    for (const { u, r } of ups) {
      sfx('levelup');
      const gains = Object.entries(r.gains).filter(([, v]) => v > 0).map(([k, v]) => `${{ hp: 'PV', mp: 'PM', atk: 'Ata', def: 'Def', mag: 'Mag', res: 'Esp', spd: 'Vel' }[k]} +${v}`);
      const l = [`¡{g}${u.name}{/} sube al nivel {g}${r.level}{/}!`, gains.join('  ')];
      for (const s of r.learned) l.push(`Aprende {b}${s}{/}.`);
      this.resultBox = { lines: l, t: 0 };
      yield 0.3;
      yield { done: () => input.pressed('confirm') };
      input.consume('confirm');
    }
    this.resultBox = null;
    this.end('win');
  }

  *defeat() {
    this.menu = null;
    yield 1.2;
    this.game.gameOver();
  }

  end(result) {
    if (this.result) return;
    this.result = result;
    for (const u of this.party) { u.m.status = { ...u.status }; delete u.m.status.sleep; }
    // los caídos se levantan con 1 PV al acabar el combate
    for (const m of G.party) if (m.hp <= 0) { m.status = {}; m.hp = 1; }
    this.game.endBattle(result);
  }

  // ---------------------------------------------------------------- dibujo
  render(ctx) {
    let sx = 0, sy = 0;
    if (this.shakeT > 0 && Settings.data.shake) { sx = Math.round(rand(-1, 1) * this.shakeA); sy = Math.round(rand(-1, 1) * this.shakeA); }
    ctx.save();
    ctx.translate(sx, sy);
    ctx.drawImage(background(this.cfg.bg || 'forest'), 0, 0);
    this.renderAmbient(ctx);
    if (this.darkenT > 0) { ctx.fillStyle = `rgba(10,0,20,${Math.min(0.6, this.darkenT)})`; ctx.fillRect(0, 0, W, HUD_Y); }

    // orden por profundidad
    const list = [...this.enemies.filter((e) => !e.gone), ...this.party].sort((a, b) => a.hy - b.hy);
    for (const u of list) u.isEnemy ? this.drawEnemy(ctx, u) : this.drawMember(ctx, u);
    this.drawFx(ctx);
    for (const p of this.popups) this.drawPopup(ctx, p);
    ctx.restore();

    if (this.flashA > 0) { ctx.globalAlpha = Math.min(1, this.flashA); ctx.fillStyle = this.flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    this.drawHud(ctx);
    this.drawTargets(ctx);
    if (this.banner) {
      const w = measure(this.banner.text) + 24;
      drawWindow(ctx, (W - w) / 2, 4, w, 17);
      drawText(ctx, this.banner.text, W / 2, 9, { align: 'center' });
    }
    if (this.info) {
      const w = measure(this.info.text) + 24;
      drawWindow(ctx, (W - w) / 2, 24, w, 17);
      drawText(ctx, this.info.text, W / 2, 29, { align: 'center', color: COLORS.g });
    }
    if (this.scanBox) {
      drawWindow(ctx, 20, 26, W - 40, 32);
      this.scanBox.lines.forEach((l, i) => drawText(ctx, l, 30, 32 + i * 12));
    }
    if (this.tipBox) this.drawTip(ctx);
    if (this.resultBox) this.drawResult(ctx);
  }

  renderAmbient(ctx) {
    const t = this.t;
    if (this.cfg.bg === 'forest') {
      for (let i = 0; i < 14; i++) {
        const x = (i * 47 + Math.sin(t * 0.5 + i) * 18 + 400) % W, y = 40 + ((i * 23) % 50) + Math.cos(t * 0.8 + i * 2) * 6;
        if ((Math.sin(t * 2 + i * 1.7) + 1) / 2 > 0.4) { ctx.fillStyle = '#e8ff9a'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); ctx.fillStyle = 'rgba(232,255,154,0.25)'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
      }
    } else if (this.cfg.bg === 'snow') {
      for (let i = 0; i < 40; i++) {
        const x = ((i * 47 + Math.sin(t * 0.7 + i) * 14 + t * -8) % W + W) % W, y = (i * 31 + t * (14 + (i % 5) * 3)) % HUD_Y;
        ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.8)' : 'rgba(230,240,255,0.6)'; ctx.fillRect(Math.round(x), Math.round(y), i % 4 ? 1 : 2, i % 4 ? 1 : 2);
      }
    } else if (this.cfg.bg === 'ruins' || this.cfg.bg === 'crypt') {
      for (let i = 0; i < 14; i++) {
        const x = (i * 29 + Math.sin(t * 0.6 + i) * 10 + 300) % W, y = 84 - ((t * 8 + i * 13) % 84);
        ctx.fillStyle = this.cfg.bg === 'crypt' && i % 2 ? 'rgba(127,232,255,0.45)' : 'rgba(255,214,140,0.5)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    } else if (this.cfg.bg === 'library') {
      // pavesas y motas de polvo que caen entre las estanterías
      for (let i = 0; i < 16; i++) {
        const x = (i * 41 + Math.sin(t * 0.5 + i) * 12 + 200) % W, y = (t * (6 + (i % 4) * 2) + i * 19) % 86;
        ctx.fillStyle = i % 3 ? 'rgba(255,230,190,0.35)' : 'rgba(255,140,70,0.6)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    } else if (this.cfg.bg === 'cliffs') {
      for (let i = 0; i < 10; i++) {
        const y = 20 + ((i * 17) % 60), x = ((t * (26 + i * 4) + i * 70) % (W + 60)) - 30;
        ctx.fillStyle = 'rgba(255,220,200,0.18)'; ctx.fillRect(Math.round(x), y, 7, 1);
      }
    } else if (this.cfg.bg === 'tower') {
      for (let i = 0; i < 10; i++) {
        const x = (i * 33 + t * 6) % W, y = 80 - ((t * 14 + i * 19) % 80);
        ctx.fillStyle = 'rgba(255,170,90,0.5)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    } else {
      for (let i = 0; i < 12; i++) {
        const y = 30 + ((i * 17) % 60), x = ((t * (40 + i * 5) + i * 70) % (W + 60)) - 30;
        ctx.fillStyle = 'rgba(200,220,255,0.15)'; ctx.fillRect(Math.round(x), y, 8, 1);
      }
    }
  }

  drawMember(ctx, u) {
    const s = u.sprites;
    let img = s.left[0];
    let x = u.hx + u.ox - 8, y = u.hy - 24 + u.oy;
    const weak = u.alive && u.hp / u.maxHp < 0.25;
    if (!u.alive) {
      img = s.ko; ctx.drawImage(img, Math.round(x - 4), Math.round(u.hy - 14));
      return;
    }
    if (u.pose === 'run') img = s.left[1 + (Math.floor(this.t * 12) % 2)];
    else if (u.pose === 'attack' || u.pose === 'cast') img = s.attack;
    else if (u.pose === 'victory') { y -= Math.abs(Math.sin(this.t * 6)) * 6; img = Math.floor(this.t * 3) % 2 ? s.attack : s.left[0]; }
    else if (u.asleep) img = s.left[0];
    if (this.menu && this.menu.unit === u) x -= 6;
    if (u.shake > 0) x += Math.round(Math.sin(u.shake * 80) * 2);
    // sombra
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(Math.round(u.hx + u.ox - 6), u.hy - 2, 12, 3);
    const kind = u.m.equip.weapon || u.m.def.weapon;
    if (u.pose !== 'attack' && kind && !(weak && u.pose === 'idle')) {
      // en reposo el arma se sostiene a un costado, por detrás del cuerpo
      const r = rotatedWeapon(kind, 'hold', HOLD_ANGLE);
      const len = weaponSprite(kind).height, hx = x + 9, hy = y + 16;
      ctx.drawImage(r, Math.round(hx + Math.sin(HOLD_ANGLE) * (len / 2 - 3) - r.width / 2), Math.round(hy - Math.cos(HOLD_ANGLE) * (len / 2 - 3) - r.height / 2));
    }
    if (weak && u.pose === 'idle') {
      // agotado: agachado
      ctx.drawImage(img, 0, 0, 16, 21, Math.round(x), Math.round(y + 3), 16, 21);
    } else ctx.drawImage(img, Math.round(x), Math.round(y));
    if (u.pose === 'attack' && !u.isEnemy) {
      // arco de tajo: de arriba-atrás a abajo-delante, en 6 ángulos precalculados
      const step = Math.min(SWING.length - 1, Math.floor(u.poseT / 0.028));
      const ang = SWING[step];
      const r = rotatedWeapon(kind, step, ang);
      const len = weaponSprite(kind).height;
      const hx = x + 2, hy = y + 16;
      const cxw = hx + Math.sin(ang) * (len / 2 - 2), cyw = hy - Math.cos(ang) * (len / 2 - 2);
      ctx.drawImage(r, Math.round(cxw - r.width / 2), Math.round(cyw - r.height / 2));
    }
    if (u.flash > 0) ctx.drawImage(s.white[0], Math.round(x), Math.round(y));
    if (u.defending) { ctx.fillStyle = 'rgba(143,208,255,0.35)'; ctx.fillRect(Math.round(x) - 2, Math.round(y) + 6, 3, 14); }
    if (u.asleep) drawText(ctx, 'ᶻ', x + 14, y - 4 - (Math.floor(this.t * 2) % 2) * 2, { color: COLORS.p });
  }

  /** Iconos de estado de una unidad: veneno, sueño, ataque aumentado y protección. */
  statusIcons(u) {
    const out = [];
    if (u.status.poison) out.push(['♦', '#9aff6a']);
    if (u.asleep) out.push(['ᶻ', COLORS.p]);
    if (u.buffs.atkUp) out.push(['↑', COLORS.r]);
    if (u.buffs.protect) out.push(['◆', COLORS.b]);
    return out;
  }

  /** Dibuja los iconos en fila hacia la izquierda desde (x, y), o hacia la derecha si rtl es falso. */
  drawStatus(ctx, u, x, y, rtl = false) {
    const icons = this.statusIcons(u);
    const bob = u.asleep ? (Math.floor(this.t * 2) % 2) : 0;
    icons.forEach(([ch, color], i) => drawText(ctx, ch, rtl ? x - i * 7 : x + i * 7, y - (ch === 'ᶻ' ? bob : 0), { color }));
  }

  drawEnemy(ctx, e) {
    if (e.d.sprite === 'boss') return this.drawBoss(ctx, e);
    const frames = e.frames;
    const img = frames[Math.floor(e.animT * (e.d.fly ? 8 : 4)) % frames.length];
    const bob = e.d.fly ? Math.round(Math.sin(e.animT * 3) * 3) - 8 : 0;
    let x = Math.round(e.hx + e.ox - img.width / 2), y = Math.round(e.hy - img.height + bob);
    if (e.shake > 0) x += Math.round(Math.sin(e.shake * 80) * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(Math.round(e.hx - img.width / 3), e.hy - 2, Math.round(img.width / 1.5), 3);
    if (e.dying > 0) {
      // disolución: barras horizontales que se desvanecen
      const k = e.dying / 0.7;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      for (let row = 0; row < img.height; row += 2) {
        const off = Math.round(Math.sin(row * 1.7) * k * 14);
        ctx.drawImage(silhouetteCache(img, '#d070ff'), 0, row, img.width, 2, x + off, y + row - k * 6, img.width, 2);
      }
      ctx.restore();
      return;
    }
    if (e.appear !== undefined && e.appear < 1) ctx.globalAlpha = e.appear;
    ctx.drawImage(img, x, y);
    ctx.globalAlpha = 1;
    if (e.d.custom === 'centinela' && (e.charged || e.phase2)) {
      // el núcleo late con la energía acumulada
      const k = 0.5 + Math.sin(this.t * (e.charged ? 12 : 4)) * 0.5;
      const P = painter(ctx), cx = x + 43, cy = y + 46 + (Math.floor(e.animT * 4) % 4 === 1 || Math.floor(e.animT * 4) % 4 === 2 ? 1 : 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (e.charged ? 0.5 : 0.25) * k + 0.15;
      P.circ(cx, cy, e.charged ? 12 : 8, e.phase2 ? '#ff7a3a' : '#7fe8ff');
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    if (e.d.custom === 'bibliotecaria' && (e.reading || e.phase2)) {
      // el libro brilla mientras lee; desencuadernada, arde por dentro
      const k = 0.5 + Math.sin(this.t * (e.reading ? 10 : 3)) * 0.5;
      const P = painter(ctx);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (e.reading ? 0.55 : 0.2) * k + 0.12;
      P.circ(x + 45, y + 58, e.reading ? 14 : 9, e.reading ? '#ffcf7a' : '#ff7a3a');
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    if (e.flash > 0) ctx.drawImage(silhouetteCache(img, '#ffffff'), x, y);
    this.drawStatus(ctx, e, x + img.width - 2, y - 2, true);
    if (e.buffs.atkUp) drawText(ctx, '↑', x - 6, y + 2, { color: COLORS.r });
    if (e.analyzed) drawBar(ctx, Math.round(e.hx - 12), y - 5, 24, e.hp / e.maxHp, '#ff7a6b', '#2a1020', 1);
  }

  drawBoss(ctx, e) {
    const t = e.animT;
    const cx = Math.round(e.hx + e.ox), cy = Math.round(e.hy - 40 + Math.sin(t * 1.4) * 3);
    const P = painter(ctx);
    if (e.dying > 0) ctx.globalAlpha = Math.max(0, 1 - e.dying / 0.7);
    // tentáculos
    for (let k = 0; k < 7; k++) {
      const base = (k / 7) * Math.PI * 2 + 0.3;
      for (let s = 0; s < 22; s++) {
        const a = base + Math.sin(t * 1.6 + k + s * 0.18) * 0.35;
        const r = 18 + s * 1.6;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.75 + s * 0.4;
        const w = Math.max(1, 4 - Math.floor(s / 6));
        P.r(x - w / 2, y - w / 2, w, w, s % 5 === 0 ? '#6a3a9a' : '#2e1548');
        if (w > 1) P.p(x - w / 2, y - w / 2, s % 5 === 0 ? '#9a6ac8' : '#4a2a6e');
      }
    }
    // cuerpo
    ctx.drawImage(bossBody(), cx - 26, cy - 26);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.4; P.p(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, '#7a3ab0'); }
    // ojo
    if (e.eyeOpen) {
      const pulse = Math.sin(t * 8) > 0;
      P.ell(cx, cy, 12, 7, '#120820');
      P.ell(cx, cy, 11, 6, pulse ? '#ffe27a' : '#ffd040');
      P.circ(cx + Math.round(Math.sin(t) * 2), cy, 4, '#b0102a');
      P.circ(cx + Math.round(Math.sin(t) * 2), cy, 2, '#1a0008');
      P.p(cx - 4, cy - 3, '#ffffff');
    } else {
      P.r(cx - 10, cy, 21, 1, '#ff6b8a');
      P.r(cx - 7, cy - 1, 15, 1, '#7a2a4a');
      P.r(cx - 7, cy + 1, 15, 1, '#7a2a4a');
    }
    if (e.flash > 0) { ctx.globalAlpha = 0.6; P.circ(cx, cy, 24, '#ffffff'); }
    ctx.globalAlpha = 1;
    if (e.analyzed && e.dying <= 0) drawBar(ctx, cx - 20, cy - 34, 40, e.hp / e.maxHp, '#ff7a6b', '#2a1020', 1);
  }

  drawFx(ctx) {
    const P = painter(ctx);
    for (const f of this.fx) {
      if (f.delay > 0) continue;
      const k = f.t / f.life;
      switch (f.kind) {
        case 'spark': {
          const s = f.size || 1;
          ctx.globalAlpha = 1 - k * 0.6;
          P.r(f.x - s / 2, f.y - s / 2, s, s, f.c);
          ctx.globalAlpha = 1;
          break;
        }
        case 'plus':
          ctx.globalAlpha = 1 - k;
          P.r(f.x - 1, f.y, 3, 1, f.c); P.r(f.x, f.y - 1, 1, 3, f.c);
          ctx.globalAlpha = 1; break;
        case 'arc': {
          const n = 16;
          for (let i = 0; i < n * Math.min(1, k * 2.2); i++) {
            const a = (f.flip ? 1 : -1) * (-2.2 + (i / n) * 2.8);
            P.r(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r, 2, 2, i > n * Math.min(1, k * 2.2) - 4 ? '#ffffff' : f.c);
          }
          break;
        }
        case 'bigarc':
          for (let i = 0; i < 40 * Math.min(1, k * 2); i++) {
            const a = -2.4 + (i / 40) * 3.4;
            P.r(f.x + Math.cos(a) * 30, f.y + Math.sin(a) * 22, 3, 3, i % 3 ? '#ffd56b' : '#ffffff');
          }
          break;
        case 'claw':
          for (let i = 0; i < 12 * Math.min(1, k * 3); i++) P.r(f.x + i * 0.6, f.y + i, 1, 1, f.c);
          break;
        case 'glow':
          ctx.fillStyle = f.c + (0.35 * (1 - k)) + ')';
          P.circ(f.x, f.y, f.r * (0.6 + k * 0.4), ctx.fillStyle);
          break;
        case 'shard': {
          const x = lerp(f.x, f.tx, Math.min(1, k * 1.2)), y = lerp(f.y, f.ty, Math.min(1, k * 1.2));
          P.line(x, y, x + (f.tx - f.x) * 0.15, y + (f.ty - f.y) * 0.15, f.c);
          break;
        }
        case 'crystal': {
          const s = Math.round(10 * Math.min(1, k * 3));
          ctx.globalAlpha = 1 - Math.max(0, k - 0.6) * 2.5;
          for (let i = 0; i < s; i++) { P.r(f.x - i / 2, f.y - s + i, i, 1, '#bfefff'); P.r(f.x - i / 2, f.y + s - i, i, 1, '#8fd0ff'); }
          P.r(f.x - 1, f.y - s, 1, s * 2, '#ffffff');
          ctx.globalAlpha = 1; break;
        }
        case 'bolt': {
          if (Math.floor(f.t * 30) % 3 === 2) break;
          let x = f.x + Math.sin(f.seed) * 10, y = -4;
          while (y < f.y) {
            const nx = f.x + Math.sin(f.seed + y * 0.3 + Math.floor(f.t * 20)) * 8, ny = y + 7;
            P.line(x, y, nx, ny, '#ffffff'); P.line(x + 1, y, nx + 1, ny, '#fff27a');
            x = nx; y = ny;
          }
          break;
        }
        case 'beam': {
          const w = Math.round(10 * Math.sin(k * Math.PI));
          ctx.fillStyle = f.c + (0.7 * (1 - k)) + ')';
          ctx.fillRect(Math.round(f.x - w), 0, w * 2, f.y + 14);
          ctx.fillStyle = f.c + '0.9)';
          ctx.fillRect(Math.round(f.x - w / 3), 0, Math.max(1, Math.round(w / 1.5)), f.y + 14);
          break;
        }
        case 'star': {
          const x = lerp(f.x, f.tx, k), y = lerp(f.y, f.ty, k);
          P.r(x - 1, y - 1, 3, 3, '#ffffff');
          for (let i = 1; i < 6; i++) P.p(x - i * 2, y - i * 3, i < 3 ? '#c8d8ff' : '#6a78c0');
          break;
        }
        case 'ring': {
          const r = f.r * (0.4 + k * 0.8);
          ctx.globalAlpha = 1 - k;
          for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; P.p(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.8, f.c); }
          ctx.globalAlpha = 1; break;
        }
        case 'arrow':
          ctx.globalAlpha = 1 - k;
          P.r(f.x, f.y - k * 24, 1, 5, f.c); P.r(f.x - 1, f.y - k * 24 + 1, 3, 1, f.c); P.p(f.x, f.y - k * 24 - 1, '#fff');
          ctx.globalAlpha = 1; break;
        case 'seek': {
          const x = lerp(f.x, f.tx, ease.inQuad(k)), y = lerp(f.y, f.ty, ease.inQuad(k)) - Math.sin(k * Math.PI) * 14;
          P.r(x, y, 2, 2, f.c);
          break;
        }
        default: break;
      }
    }
  }

  drawPopup(ctx, p) {
    const a = p.t > 0.9 ? 1 - (p.t - 0.9) / 0.3 : 1;
    ctx.globalAlpha = Math.max(0, a);
    drawOutlined(ctx, p.text, p.x, Math.round(p.y), p.color, '#0b0a14', 1, 'center');
    if (p.label) drawOutlined(ctx, p.label, p.x, Math.round(p.y) - 10, p.crit ? COLORS.g : COLORS.o, '#0b0a14', 1, 'center');
    ctx.globalAlpha = 1;
  }

  drawHud(ctx) {
    // ventana de enemigos
    drawWindow(ctx, 0, HUD_Y, 108, H - HUD_Y);
    const names = [];
    for (const e of this.enemies) if (e.alive && !e.gone) { const n = names.find((x) => x.name === e.name); if (n) n.c++; else names.push({ name: e.name, c: 1 }); }
    names.slice(0, 4).forEach((n, i) => drawText(ctx, n.c > 1 ? `${n.name} ×${n.c}` : n.name, 9, HUD_Y + 7 + i * 10, { color: '#e8e6f0' }));
    // ventana del grupo
    drawWindow(ctx, 106, HUD_Y, W - 106, H - HUD_Y);
    drawText(ctx, 'PV', 186, HUD_Y + 4, { color: COLORS.d }); drawText(ctx, 'PM', 236, HUD_Y + 4, { color: COLORS.d });
    const four = this.party.length > 3;
    this.party.forEach((u, i) => {
      const y = HUD_Y + (four ? 12 : 14) + i * (four ? 10 : 12);
      const active = this.menu && this.menu.unit === u;
      const col = !u.alive ? '#8a5060' : active ? COLORS.g : COLORS.w;
      drawText(ctx, u.name, 122, y, { color: col });
      if (u.alive) this.drawStatus(ctx, u, 126 + measure(u.name), y);
      if (active) drawCursor(ctx, 112, y);
      const hpCol = !u.alive ? '#ff7a6b' : u.hp / u.maxHp < 0.25 ? COLORS.g : COLORS.w;
      drawText(ctx, String(u.hp), 205, y, { color: hpCol, align: 'right' });
      drawText(ctx, '/' + u.maxHp, 206, y, { color: '#9a9cb8' });
      drawText(ctx, String(u.mp), 250, y, { color: COLORS.b, align: 'right' });
      // barra de tiempo + ímpetu
      const full = u.atb >= 1 && u.alive;
      const atbCol = !u.alive ? '#3a3040' : full ? (Math.floor(this.t * 6) % 2 ? '#fff2b0' : '#ffd56b') : '#7fb8ff';
      drawBar(ctx, 258, y + 1, 52, u.alive ? u.atb : 0, atbCol, '#141428', 3);
      const lim = u.limit / 100;
      drawBar(ctx, 258, y + 6, 52, lim, lim >= 1 ? (Math.floor(this.t * 8) % 2 ? '#ff9a3a' : '#ffd56b') : '#c2603a', '#141428', 1);
    });
    // menú de órdenes
    const M = this.menu;
    if (M && this.state === 'main') {
      drawWindow(ctx, 2, HUD_Y - 14, 92, H - HUD_Y + 14);
      M.root.render(ctx, 8, HUD_Y - 7, 82, { rowH: 11, active: M.level === 'root' });
      if (M.level === 'sub' || (M.level === 'target' && M.prevLevel === 'sub')) {
        drawWindow(ctx, 0, HUD_Y - 8, W, H - HUD_Y + 8);
        M.sub.render(ctx, 6, HUD_Y - 1, W - 16, { rowH: 11, active: M.level === 'sub' });
        const cur = M.sub.current;
        const def = cur && (M.subKind === 'skill' ? SKILLS[cur.value] : ITEMS[cur.value]);
        if (def && def.desc) {
          drawWindow(ctx, 0, 0, W, 18);
          drawText(ctx, def.desc, 8, 6);
        }
      }
    }
  }

  drawTargets(ctx) {
    const M = this.menu;
    if (!M || M.level !== 'target') return;
    const T = M.target;
    const list = T.all ? T.pool : [T.pool[T.idx]];
    const blink = T.all && Math.floor(this.t * 8) % 2;
    if (blink) return;
    for (const u of list) {
      if (u.isEnemy) {
        const h = this.enemyH(u);
        const w = u.d.sprite === 'boss' ? 30 : (u.frames ? u.frames[0].width / 2 : 10);
        drawCursor(ctx, u.hx - w - 10, u.hy - h / 2 - 4);
      } else drawCursor(ctx, u.hx - 22, u.hy - 16);
    }
    if (!T.all) {
      const u = T.pool[T.idx];
      const txt = u.isEnemy ? u.name : `${u.name}  ${u.hp}/${u.maxHp}`;
      const w = measure(txt) + 20;
      drawWindow(ctx, (W - w) / 2, 4, w, 17);
      drawText(ctx, txt, W / 2, 9, { align: 'center' });
    }
  }

  drawTip(ctx) {
    const lines = this.tipBox.text.split('\n').flatMap((l) => wrapCache(l));
    const h = lines.length * 11 + 16;
    drawWindow(ctx, 12, 30, W - 24, h);
    lines.forEach((l, i) => drawText(ctx, l, 22, 38 + i * 11));
  }

  drawResult(ctx) {
    const R = this.resultBox;
    const h = R.lines.length * 12 + 26;
    const k = Math.min(1, R.t * 8), y = 4 - Math.round((1 - k) * 6);
    drawWindow(ctx, 30, y, W - 60, h, k);
    drawText(ctx, '¡Victoria!', W / 2, y + 6, { align: 'center', color: COLORS.g });
    R.lines.forEach((l, i) => drawText(ctx, l, W / 2, y + 20 + i * 12, { align: 'center' }));
  }
}

const SWING = [0.9, 0.4, -0.3, -1.0, -1.6, -2.0];
const rotCache = new Map();
function rotatedWeapon(kind, step, ang) {
  const k = kind + ':' + step;
  if (!rotCache.has(k)) rotCache.set(k, rotateNearest(weaponSprite(kind), ang));
  return rotCache.get(k);
}

const silCache = new WeakMap();
function silhouetteCache(img, color) {
  let m = silCache.get(img);
  if (!m) { m = {}; silCache.set(img, m); }
  if (!m[color]) m[color] = silhouette(img, color);
  return m[color];
}

import { wrap as wrapText } from '../engine/font.js';
const wrapMemo = new Map();
function wrapCache(l) {
  if (!wrapMemo.has(l)) wrapMemo.set(l, wrapText(l, W - 46));
  return wrapMemo.get(l);
}

export { flipH };
