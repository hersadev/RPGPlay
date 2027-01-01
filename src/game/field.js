// Escena de exploración: mapa, personajes, eventos, enemigos visibles y cinemáticas.
import { W, H, TILE, clamp, lerp, DIRS, OPPOSITE, dirTo, hash, rand, pick, randi } from '../engine/util.js';
import { input } from '../engine/input.js';
import { Music, sfx } from '../engine/audio.js';
import { Runner } from '../engine/script.js';
import { Lighting } from '../engine/lighting.js';
import { makeCanvas, ctx2d, flipH } from '../engine/gfx.js';
import { drawText, drawOutlined, measure, COLORS } from '../engine/font.js';
import { MAPS } from '../data/maps.js';
import { ITEMS, FORMATIONS } from '../data/db.js';
import { drawGround, objectArt, PALETTES } from '../art/tiles.js';
import { charSprites, memberSprites, catSprites, wispSprites, wolfFieldFrames, frostWolfFieldFrames, WALK_SEQ } from '../art/sprites.js';
import { Dialogue, Choice, Toast, drawWindow } from './ui.js';
import { G } from './state.js';
import { Settings, Saves } from '../engine/save.js';
import { EVENTS } from '../data/story.js';

const WALK = 4.6, RUN = 8.2;
const MP_PER_STEP = 0.01; // fracción del PM máximo que se recupera en cada paso
const WOLF = {};
const isWolf = (look) => look === 'wolfnpc' || look === 'frostwolfnpc';
export const DAWN_AMBIENT = { r: 120, g: 70, b: 60, a: 0.14 };
// Haz de luz: cómo lo desvía cada espejo. 0 = «/», 1 = «\».
const REFLECT = [
  { right: 'up', up: 'right', left: 'down', down: 'left' },
  { right: 'down', down: 'right', left: 'up', up: 'left' },
];
const ENEMY_GLOW = { ghost: [120, 200, 255], frost: [170, 220, 255], ruin: [255, 210, 130], ash: [255, 170, 90], ink: [150, 120, 220] };
const mirrorState = (o) => (G.flags['mirror:' + o.id] ?? o.init ?? 0) ? 1 : 0;
const OBJECT_CHARS = { T: 'tree', P: 'pine', b: 'bush', R: 'rock', k: 'stump', f: 'fence', L: 'lamp', '|': 'pillar', B: 'balustrade' };
const SOLID_GROUND = new Set(['~', 'W', 'x', 'n', 'c']);
/** Sonido de los pasos según el suelo que se pisa. */
function stepSound(map, x, y) {
  const c = map.groundAt(x, y);
  if (c === '_' || c === '=') return 'stepWood';
  if (c === 'o' || c === 'r') return 'stepStone';
  if (map.palette === 'snow') return 'stepSnow';
  if (c === ':') return 'stepStone';
  return 'stepGrass';
}

// ------------------------------------------------------------------ Mapa
class GameMap {
  constructor(id) {
    const def = MAPS[id];
    this.id = id;
    this.def = def;
    this.palette = def.palette;
    this.wallStyle = def.wallStyle;
    this.h = def.rows.length;
    this.w = def.rows[0].length;
    this.ground = [];
    this.objects = [];
    this.solid = new Uint8Array(this.w * this.h);
    const chars = def.rows.map((r) => r.split(''));
    for (let y = 0; y < this.h; y++) {
      const row = [];
      for (let x = 0; x < this.w; x++) {
        const c = chars[y][x];
        if (OBJECT_CHARS[c]) {
          row.push(def.base);
          this.objects.push({ type: OBJECT_CHARS[c], x, y, w: 1, h: 1, char: c });
        } else row.push(c);
      }
      this.ground.push(row);
    }
    // vallas y barandillas se conectan con sus vecinas
    const at = (x, y) => (chars[y] && chars[y][x]) || '';
    for (const o of this.objects) {
      if (o.type === 'fence' || o.type === 'balustrade') {
        const c = o.char;
        o.mask = (at(o.x, o.y - 1) === c ? 1 : 0) | (at(o.x + 1, o.y) === c ? 2 : 0) | (at(o.x, o.y + 1) === c ? 4 : 0) | (at(o.x - 1, o.y) === c ? 8 : 0);
      }
    }
    for (const o of def.objects || []) this.objects.push({ ...o });
    for (const c of def.chests || []) this.objects.push({ type: 'chest', x: c.x, y: c.y, chest: c });
    for (const o of this.objects) {
      o.variant = Math.floor(hash(o.x, o.y, 9) * 6);
      if (o.type === 'counter' && o.run) {
        // un mostrador de varias casillas se divide en piezas conectadas
        for (let i = 1; i < o.run; i++) this.objects.push({ type: 'counter', x: o.x + i, y: o.y, mask: (i < o.run - 1 ? 2 : 0) | 8 });
        o.mask = 2;
      }
    }
    this.hasWater = def.rows.some((r) => r.includes('~'));
    this.frames = [];
    this.renderGround();
  }

  groundAt(x, y) {
    x = clamp(x, 0, this.w - 1); y = clamp(y, 0, this.h - 1);
    return this.ground[y][x];
  }

  art(o) {
    const opts = { palette: this.palette, variant: o.variant, mask: o.mask, w: o.w, h: o.h, door: o.door, roof: o.roof, size: o.size };
    if (o.type === 'chest') opts.open = G.flag('chest:' + o.chest.id);
    // «!indicador» enciende el objeto mientras el indicador NO está puesto (un libro aún sin coger)
    if (o.lit) opts.lit = o.lit[0] === '!' ? !G.flag(o.lit.slice(1)) : G.flag(o.lit);
    if (o.type === 'mirror') opts.state = mirrorState(o);
    if (o.type === 'mural') opts.scene = o.scene;
    return objectArt(o.type, opts);
  }

  hidden(o) { return o.hideIf && G.flag(o.hideIf); }

  footprint(o) {
    const a = this.art(o);
    return { w: o.w || (a && a.w) || 1, h: o.h || (a && a.h) || 1, solid: a ? a.solid !== false : true };
  }

  rebuildSolid() {
    this.solid.fill(0);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (SOLID_GROUND.has(this.ground[y][x])) this.solid[y * this.w + x] = 1;
    for (const o of this.objects) {
      if (this.hidden(o)) continue;
      const fp = this.footprint(o);
      if (!fp.solid) continue;
      for (let j = 0; j < fp.h; j++) for (let i = 0; i < fp.w; i++) {
        const x = o.x + i, y = o.y + j;
        if (o.door && o.door[0] === x && o.door[1] === y) continue;
        if (o.type === 'house' && i === o.door && j === fp.h - 1) continue;
        if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.solid[y * this.w + x] = 1;
      }
    }
  }

  isSolid(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return true;
    return this.solid[y * this.w + x] === 1;
  }

  mirrorAt(x, y) { return this.objects.find((o) => o.type === 'mirror' && o.x === x && o.y === y && !this.hidden(o)); }

  /** Recorre un haz de luz desde su fuente; devuelve los puntos de giro y si alcanza el cristal. */
  traceBeam(b) {
    let x = b.source.x, y = b.source.y, d = b.source.dir;
    const pts = [[x, y]];
    let hit = false;
    for (let i = 0; i < 400; i++) {
      const [dx, dy] = DIRS[d];
      x += dx; y += dy;
      if (x === b.target.x && y === b.target.y) { pts.push([x, y]); hit = true; break; }
      const m = this.mirrorAt(x, y);
      if (m) { pts.push([x, y]); d = REFLECT[mirrorState(m)][d]; continue; }
      if (this.isSolid(x, y)) { pts.push([x - dx * 0.5, y - dy * 0.5]); break; }
    }
    return { pts, hit };
  }

  renderGround() {
    const n = this.hasWater ? 4 : 1;
    for (let f = 0; f < n; f++) {
      const c = makeCanvas(this.w * TILE, this.h * TILE), g = ctx2d(c);
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) drawGround(g, this, x, y, f);
      this.frames.push(c);
    }
  }
}

// ------------------------------------------------------------------ Personajes
class Actor {
  constructor({ id, look, name, x, y, dir = 'down', talk, wander = 0, speed = 2.2, ko = false }) {
    this.id = id; this.look = look; this.name = name;
    this.tx = x; this.ty = y; this.x = x * TILE; this.y = y * TILE;
    this.dir = dir; this.talk = talk;
    this.wander = wander; this.homeX = x; this.homeY = y;
    this.speed = speed; this.moving = false; this.p = 0;
    this.anim = 0; this.visible = true; this.ko = ko;
    this.emote = null; this.wanderT = rand(1, 3);
    this.solid = true;
    this.offY = 0;
  }

  startMove(dir, speed) {
    const [dx, dy] = DIRS[dir];
    this.dir = dir;
    this.fx = this.tx; this.fy = this.ty;
    this.tx += dx; this.ty += dy;
    this.moving = true; this.p = 0;
    if (speed) this.speed = speed;
  }

  moveToTile(x, y, speed) {
    const dx = x - this.tx, dy = y - this.ty;
    if (!dx && !dy) return;
    this.dir = dirTo(dx, dy);
    this.fx = this.tx; this.fy = this.ty;
    this.tx = x; this.ty = y;
    this.moving = true; this.p = 0;
    if (speed) this.speed = speed;
  }

  update(dt) {
    let left = 0;
    if (this.moving) {
      this.p += this.speed * dt;
      this.anim += this.speed * dt * 2;
      if (this.p >= 1) {
        left = (this.p - 1) / this.speed;
        this.moving = false; this.p = 1;
      }
      this.x = lerp(this.fx, this.tx, this.p) * TILE;
      this.y = lerp(this.fy, this.ty, this.p) * TILE;
    } else {
      this.x = this.tx * TILE; this.y = this.ty * TILE;
    }
    if (this.emote) { this.emote.t += dt; if (this.emote.t > this.emote.dur) this.emote = null; }
    return left;
  }

  get frame() {
    if (!this.moving) return 0;
    return WALK_SEQ[Math.floor(this.anim) % 4];
  }

  sprite() {
    if (this.look === 'cat') { const s = catSprites(); return s[this.dir][this.moving ? Math.floor(this.anim) % 2 : 0]; }
    if (isWolf(this.look)) {
      const k = this.look;
      if (!WOLF[k]) { const r = k === 'wolfnpc' ? wolfFieldFrames() : frostWolfFieldFrames(); WOLF[k] = { right: r, left: r.map((c) => flipH(c)) }; }
      const set = WOLF[k];
      return set[this.dir === 'left' ? 'left' : 'right'][Math.floor(performance.now() / 180) % set.right.length];
    }
    // el protagonista y quienes le siguen llevan su equipo a la vista
    const m = (this.id === 'player' || this.id.startsWith('f:')) && G.party.find((p) => p.id === this.look);
    const s = m ? memberSprites(m) : charSprites(this.look);
    if (this.ko) return s.ko;
    if (this.still) return s[this.still][0];
    return s[this.dir === 'up' ? 'up' : this.dir === 'down' ? 'down' : this.dir][this.frame];
  }
}

class EnemySymbol {
  constructor(def, i, kind) {
    this.def = def; this.i = i;
    this.kind = kind || 'shadow';
    this.tx = def.x; this.ty = def.y; this.x = def.x * TILE; this.y = def.y * TILE;
    this.homeX = def.x; this.homeY = def.y;
    this.moving = false; this.p = 0; this.speed = 2;
    this.state = 'wander'; this.t = rand(0.5, 2); this.stun = 0; this.anim = rand(0, 4);
    this.dir = 'down';
    this.alert = 0;
  }
  startMove(dir, speed) {
    const [dx, dy] = DIRS[dir];
    this.dir = dir; this.fx = this.tx; this.fy = this.ty; this.tx += dx; this.ty += dy; this.moving = true; this.p = 0; this.speed = speed;
  }
  update(dt) {
    this.anim += dt * 6;
    if (this.moving) {
      this.p += this.speed * dt;
      if (this.p >= 1) { this.moving = false; this.p = 1; }
      this.x = lerp(this.fx, this.tx, this.p) * TILE; this.y = lerp(this.fy, this.ty, this.p) * TILE;
    }
  }
}

// ------------------------------------------------------------------ Escena
export class FieldScene {
  constructor(game) {
    this.game = game;
    this.runner = new Runner();
    this.dialog = new Dialogue();
    this.choice = new Choice();
    this.toast = new Toast();
    this.lighting = new Lighting(W, H);
    this.particles = [];
    this.t = 0;
    this.cam = { x: 0, y: 0, override: null, shake: 0, shakeT: 0 };
    this.fade = 0; // 0 visible, 1 negro
    this.fadeColor = '#000';
    this.flashA = 0; this.flashC = '#fff';
    this.banner = null;
    this.dirStack = [];
    this.turnT = 0;
    this.invuln = 0;
    this.defeated = new Set();
    this.lastMapName = '';
    this.lanternBoost = 1;
    this.ambientOverride = null;
  }

  // ---------------------------------------------------------------- carga
  load(mapId, x, y, dir = 'down', opts = {}) {
    if (this.map && this.map.id !== mapId) this.defeated.clear();
    this.map = new GameMap(mapId);
    const def = this.map.def;
    this.map.rebuildSolid();
    G.location = { map: mapId, x, y, dir };
    // grupo
    this.player = new Actor({ id: 'player', look: G.party[0].id, x, y, dir });
    this.followers = G.party.slice(1).map((m) => {
      const a = new Actor({ id: 'f:' + m.id, look: m.id, x, y, dir });
      a.solid = false;
      return a;
    });
    this.npcs = (def.npcs || []).filter((n) => !(n.hideIf && G.flag(n.hideIf)) && !(n.showIf && !G.flag(n.showIf)))
      .map((n) => new Actor(n));
    this.enemies = (def.enemies || []).map((e, i) => new EnemySymbol(e, i, e.kind)).filter((e) => !this.defeated.has(e.i));
    this.particles = [];
    // Tras el Capítulo I vuelve a amanecer: los mapas de la aldea tienen luz de día
    // (hasta que, al final del III, la noche se espesa también de día).
    this.ambientOverride = mapId === 'cima' && G.flag('dawn') ? { ...DAWN_AMBIENT } : G.flag('ch2') && !G.flag('cleared3') && def.dayAmbient ? { ...def.dayAmbient } : null;
    this.overlay = null;
    if (def.music) this.playMapMusic();
    if (def.name !== this.lastMapName) { this.banner = { text: def.name, t: 0 }; this.lastMapName = def.name; }
    this.updateCamera(true);
    // Autoguardado al cruzar de un mapa a otro, antes de que empiece cualquier evento del mapa.
    if (opts.autosave && !G.flag('noSave') && Saves.saveAuto(G.serialize())) this.game.notice = { text: 'Autoguardado', t: 0 };
    if (def.onEnter && EVENTS[def.onEnter]) this.runEvent(def.onEnter);
  }

  playMapMusic() {
    const def = this.map.def;
    let m = def.music;
    if (this.map.id === 'cima' && G.flag('dawn')) m = 'dawn';
    Music.play(m);
  }

  get party() { return [this.player, ...this.followers]; }

  // ---------------------------------------------------------------- colisiones
  actorAt(x, y, except) {
    for (const a of this.npcs) if (a !== except && a.visible && a.solid && ((a.tx === x && a.ty === y) || (a.moving && a.fx === x && a.fy === y))) return a;
    return null;
  }

  canMove(actor, x, y) {
    if (this.map.isSolid(x, y)) return false;
    if (this.actorAt(x, y, actor)) return false;
    if (actor !== this.player && ((this.player.tx === x && this.player.ty === y) || (this.player.moving && this.player.fx === x && this.player.fy === y))) return false;
    return true;
  }

  // ---------------------------------------------------------------- bucle
  get busy() { return this.runner.busy || this.dialog.active || this.choice.active || this.toast.active || this.game.transitioning; }

  update(dt) {
    this.t += dt;
    G.playTime += dt;
    this.runner.update(dt);
    if (this.toast.active) this.toast.update(dt);
    else if (this.choice.active) this.choice.update(dt);
    else if (this.dialog.active) this.dialog.update(dt);

    this.updateDirStack();
    if (!this.busy) this.updatePlayer(dt);
    else { this.player.update(dt); for (const f of this.followers) f.update(dt); }

    for (const n of this.npcs) {
      n.update(dt);
      if (!this.busy && n.wander && !n.moving) {
        n.wanderT -= dt;
        if (n.wanderT <= 0) {
          n.wanderT = rand(1.4, 4);
          const d = pick(['up', 'down', 'left', 'right']);
          const [dx, dy] = DIRS[d];
          const nx = n.tx + dx, ny = n.ty + dy;
          if (Math.abs(nx - n.homeX) <= n.wander && Math.abs(ny - n.homeY) <= n.wander && this.canMove(n, nx, ny)) n.startMove(d, n.speed);
          else n.dir = d;
        }
      }
    }
    this.updateEnemies(dt);
    this.updateParticles(dt);
    if (this.invuln > 0) this.invuln -= dt;
    if (this.banner) { this.banner.t += dt; if (this.banner.t > 3.2) this.banner = null; }
    if (this.cam.shakeT > 0) this.cam.shakeT -= dt;
    if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - dt * 2.5);
    this.updateCamera();
  }

  updateDirStack() {
    for (const d of ['up', 'down', 'left', 'right']) {
      if (input.pressed(d)) { this.dirStack = this.dirStack.filter((x) => x !== d); this.dirStack.unshift(d); }
      if (!input.down(d)) this.dirStack = this.dirStack.filter((x) => x !== d);
    }
  }

  get heldDir() { return this.dirStack[0] || null; }

  get running() {
    const r = input.down('run') || input.down('cancel');
    return Settings.data.alwaysRun ? !r : r;
  }

  updatePlayer(dt) {
    const p = this.player;
    if (p.moving) { this.advanceParty(dt); return; }
    if (this.turnT > 0) this.turnT -= dt;
    if (input.pressed('menu')) { input.consume(); this.openMenu(); return; }
    if (input.pressed('confirm')) { input.consume('confirm'); this.interact(); return; }
    const d = this.heldDir;
    if (!d) return;
    // Un toque breve en otra dirección sólo gira; si se mantiene, empieza a andar.
    if (d !== p.dir && input.pressed(d)) { p.dir = d; this.turnT = 0.09; return; }
    if (this.turnT > 0) return;
    this.tryStep(d, 0);
  }

  tryStep(d, carry) {
    const p = this.player;
    const [dx, dy] = DIRS[d];
    const nx = p.tx + dx, ny = p.ty + dy;
    p.dir = d;
    if (!this.canMove(p, nx, ny)) {
      if (!this.bumpT || this.t - this.bumpT > 0.35) { this.bumpT = this.t; }
      return false;
    }
    const speed = this.running ? RUN : WALK;
    // los seguidores ocupan la casilla que deja libre el de delante
    const chain = this.party;
    for (let i = chain.length - 1; i >= 1; i--) {
      const ahead = chain[i - 1];
      chain[i].moveToTile(ahead.tx, ahead.ty, speed);
      chain[i].p = carry * speed;
    }
    p.startMove(d, speed);
    p.p = carry * speed;
    G.steps++;
    // un paso sí y otro no, para que no suene a metralleta al correr
    if (G.steps % 2 === 0) sfx(stepSound(this.map, nx, ny));
    // Andar recupera PM poco a poco: un 1 % del máximo por paso.
    for (const m of G.party) m.regenMp(MP_PER_STEP);
    return true;
  }

  advanceParty(dt) {
    const p = this.player;
    const left = p.update(dt);
    for (const f of this.followers) f.update(dt);
    if (!p.moving) {
      if (this.onArrive()) return;
      const d = this.heldDir;
      if (!this.busy && d) this.tryStep(d, left);
    }
  }

  /** Comprueba salidas y disparadores al llegar a una casilla. Devuelve true si algo toma el control. */
  onArrive() {
    const p = this.player, def = this.map.def;
    for (const s of def.sparkles || []) {
      if (s.x === p.tx && s.y === p.ty && !G.flag('spark:' + s.id)) { this.pickSparkle(s); return true; }
    }
    for (const w of def.warps || []) {
      if (p.tx >= w.x && p.tx < w.x + (w.w || 1) && p.ty >= w.y && p.ty < w.y + (w.h || 1)) {
        if (w.cond && !G.flag(w.cond)) continue;
        if (w.unless && G.flag(w.unless)) continue;
        this.warp(w.to, w.tx + (p.tx - w.x), w.ty, w.dir, w.sfx);
        return true;
      }
    }
    for (const tr of def.triggers || []) {
      if (p.tx >= tr.x && p.tx < tr.x + tr.w && p.ty >= tr.y && p.ty < tr.y + tr.h) {
        if (tr.unless && G.flag(tr.unless)) continue;
        if (tr.cond && !G.flag(tr.cond)) continue;
        this.runEvent(tr.script);
        return true;
      }
    }
    return false;
  }

  warp(to, x, y, dir, snd) {
    if (snd) sfx(snd);
    const followers = this.followers;
    this.game.fadeTo(() => {
      this.load(to, x, y, dir, { autosave: true });
      for (const f of this.followers) { f.dir = dir; }
      void followers;
    }, { out: 0.22, in: 0.28 });
  }

  // ---------------------------------------------------------------- interacción
  facing() { const [dx, dy] = DIRS[this.player.dir]; return [this.player.tx + dx, this.player.ty + dy]; }

  interact() {
    const [fx, fy] = this.facing();
    const def = this.map.def;
    let npc = this.actorAt(fx, fy);
    if (!npc) {
      const counter = this.map.objects.find((o) => o.type === 'counter' && o.x === fx && o.y === fy);
      if (counter) { const [dx, dy] = DIRS[this.player.dir]; npc = this.actorAt(fx + dx, fy + dy); }
    }
    if (npc && npc.talk) {
      if (!npc.ko && !isWolf(npc.look)) { npc.dir = OPPOSITE[this.player.dir]; }
      this.runEvent(npc.talk, npc);
      return;
    }
    const chestObj = this.map.objects.find((o) => o.type === 'chest' && o.x === fx && o.y === fy);
    if (chestObj) { this.openChest(chestObj.chest); return; }
    const save = this.map.objects.find((o) => o.type === 'save' && o.x === fx && o.y === fy);
    if (save) { this.runEvent('save_point'); return; }
    for (const s of def.sparkles || []) if (s.x === fx && s.y === fy && !G.flag('spark:' + s.id)) { this.pickSparkle(s); return; }
    for (const it of def.interact || []) {
      if (fx >= it.x && fx < it.x + (it.w || 1) && fy >= it.y && fy < it.y + (it.h || 1)) {
        if (it.script) this.runEvent(it.script, it.arg);
        else this.runner.run(this.sayGen(null, it.textCh2 && G.flag('ch2') ? it.textCh2 : it.text), 'interact');
        return;
      }
    }
  }

  openChest(c) {
    if (G.flag('chest:' + c.id)) { this.runner.run(this.sayGen(null, 'El cofre está vacío.')); return; }
    const self = this;
    this.runner.run((function* () {
      sfx('chest');
      G.set('chest:' + c.id);
      self.map.rebuildSolid();
      yield 0.25;
      yield* self.give(c.item, c.n || 1, true);
    })(), 'chest');
  }

  pickSparkle(s) {
    const self = this;
    this.runner.run((function* () {
      G.set('spark:' + s.id);
      if (s.gold) { G.gold += s.gold; sfx('coin'); yield* self.toastGen(`Encuentras {g}${s.gold} monedas{/}.`); }
      else yield* self.give(s.item, s.n || 1, true);
    })(), 'sparkle');
  }

  openMenu() {
    sfx('confirm');
    this.game.openMenu();
  }

  runEvent(id, arg) {
    const ev = EVENTS[id];
    if (!ev) { console.warn('evento desconocido', id); return; }
    this.runner.run(ev(this, arg), id);
  }

  // ---------------------------------------------------------------- enemigos
  updateEnemies(dt) {
    const p = this.player;
    const frozen = this.busy;
    for (const e of this.enemies) {
      e.update(dt);
      if (frozen) continue;
      if (e.stun > 0) { e.stun -= dt; continue; }
      if (e.alert > 0) e.alert -= dt;
      const dist = Math.abs(e.tx - p.tx) + Math.abs(e.ty - p.ty);
      if (e.state === 'wander' && dist <= 4) { e.state = 'chase'; e.alert = 0.6; sfx('cursor'); }
      if (e.state === 'chase' && dist > 8) e.state = 'return';
      if (!e.moving) {
        e.t -= dt;
        if (e.state === 'chase') {
          if (e.alert > 0) continue;
          this.stepEnemyToward(e, p.tx, p.ty, 3.5);
        } else if (e.state === 'return') {
          if (e.tx === e.homeX && e.ty === e.homeY) e.state = 'wander';
          else if (!this.stepEnemyToward(e, e.homeX, e.homeY, 2.2)) e.state = 'wander';
        } else if (e.t <= 0) {
          e.t = rand(0.8, 2.4);
          const d = pick(['up', 'down', 'left', 'right']);
          const [dx, dy] = DIRS[d];
          const nx = e.tx + dx, ny = e.ty + dy;
          if (Math.abs(nx - e.homeX) <= 3 && Math.abs(ny - e.homeY) <= 3 && this.enemyFree(e, nx, ny)) e.startMove(d, 2);
        }
      }
      // contacto
      if (this.invuln <= 0 && Math.abs(e.x - p.x) < 12 && Math.abs(e.y - p.y) < 12) {
        this.encounter(e);
        return;
      }
    }
  }

  enemyFree(e, x, y) {
    if (this.map.isSolid(x, y) || this.actorAt(x, y)) return false;
    for (const o of this.enemies) if (o !== e && ((o.tx === x && o.ty === y))) return false;
    // no se meten en zonas de disparadores ni salidas
    for (const w of this.map.def.warps || []) if (x >= w.x && x < w.x + (w.w || 1) && y >= w.y && y < w.y + (w.h || 1)) return false;
    return true;
  }

  stepEnemyToward(e, tx, ty, speed) {
    const dx = tx - e.tx, dy = ty - e.ty;
    const opts = [];
    if (dx) opts.push(dx < 0 ? 'left' : 'right');
    if (dy) opts.push(dy < 0 ? 'up' : 'down');
    if (Math.abs(dy) > Math.abs(dx)) opts.reverse();
    for (const d of opts) {
      const [ex, ey] = DIRS[d];
      const nx = e.tx + ex, ny = e.ty + ey;
      const isPlayer = nx === this.player.tx && ny === this.player.ty;
      if (isPlayer || this.enemyFree(e, nx, ny)) { e.startMove(d, speed); return true; }
    }
    return false;
  }

  encounter(e) {
    const p = this.player;
    const toEnemy = dirTo(e.x - p.x, e.y - p.y);
    let advantage = null;
    if (e.state !== 'chase' && p.dir === toEnemy && p.moving) advantage = 'preemptive';
    else if (e.state === 'chase' && OPPOSITE[p.dir] === toEnemy && !p.moving) advantage = 'ambush';
    const formation = pick(e.def.pool);
    this.defeated.add(e.i);
    this.enemies = this.enemies.filter((x) => x !== e);
    const area = this.map.def.bg || { bosque: 'forest', faro: 'tower', cima: 'top' }[this.map.id] || 'forest';
    this.game.startBattle({ formation, bg: area, advantage, canFlee: true }, (res) => {
      if (res === 'flee') {
        this.defeated.delete(e.i);
        e.stun = 2.5; e.state = 'return';
        this.enemies.push(e);
        this.invuln = 2.2;
      } else this.invuln = Math.max(this.invuln, 1.6);
      this.playMapMusic();
    });
  }

  // ---------------------------------------------------------------- cámara
  updateCamera(snap = false) {
    const mw = this.map.w * TILE, mh = this.map.h * TILE;
    let tx, ty;
    if (this.cam.override) { tx = this.cam.override.x; ty = this.cam.override.y; }
    else { tx = this.player.x + 8 - W / 2; ty = this.player.y + 8 - H / 2; }
    tx = mw <= W ? (mw - W) / 2 : clamp(tx, 0, mw - W);
    ty = mh <= H ? (mh - H) / 2 : clamp(ty, 0, mh - H);
    this.cam.x = tx; this.cam.y = ty;
    void snap;
  }

  // ---------------------------------------------------------------- partículas ambientales
  updateParticles(dt) {
    const def = this.map.def;
    const want = def.snow ? 46 : def.fireflies ? 26 : def.dust ? 30 : def.wind ? 16 : 0;
    while (this.particles.length < want) {
      const kind = def.snow ? 'snow' : def.fireflies ? 'firefly' : def.dust ? 'dust' : 'wind';
      this.particles.push({
        kind, x: this.cam.x + rand(-20, W + 20), y: this.cam.y + rand(-20, H + 20),
        vx: kind === 'wind' ? rand(60, 110) : kind === 'snow' ? rand(-10, 4) : rand(-4, 4), vy: kind === 'snow' ? rand(10, 22) : rand(-3, 3),
        ph: rand(0, 6.28), life: rand(4, 9), t: 0, s: kind === 'snow' && Math.random() < 0.3 ? 2 : 1,
      });
    }
    for (const p of this.particles) {
      p.t += dt;
      if (p.kind === 'firefly') { p.x += (p.vx + Math.sin(this.t * 0.9 + p.ph) * 6) * dt; p.y += (p.vy + Math.cos(this.t * 1.3 + p.ph) * 5) * dt; }
      else if (p.kind === 'dust') { p.x += (p.vx + Math.sin(this.t * 0.4 + p.ph) * 2) * dt; p.y += p.vy * dt; }
      else if (p.kind === 'snow') { p.x += (p.vx + Math.sin(this.t * 1.2 + p.ph) * 6) * dt; p.y += p.vy * dt; }
      else { p.x += p.vx * dt; p.y += Math.sin(p.t * 3 + p.ph) * 6 * dt; }
    }
    this.particles = this.particles.filter((p) => p.t < p.life && p.x > this.cam.x - 40 && p.x < this.cam.x + W + 40 && p.y > this.cam.y - 40 && p.y < this.cam.y + H + 40);
  }

  // ---------------------------------------------------------------- dibujo
  render(ctx) {
    const map = this.map;
    let cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    if (this.cam.shakeT > 0 && Settings.data.shake) {
      cx += Math.round(rand(-1, 1) * this.cam.shake); cy += Math.round(rand(-1, 1) * this.cam.shake);
    }
    ctx.fillStyle = '#05040a';
    ctx.fillRect(0, 0, W, H);
    const gf = map.frames[Math.floor(this.t * 3) % map.frames.length];
    const sx = Math.max(0, cx), sy = Math.max(0, cy);
    ctx.drawImage(gf, sx, sy, Math.min(W, gf.width - sx), Math.min(H, gf.height - sy), sx - cx, sy - cy, Math.min(W, gf.width - sx), Math.min(H, gf.height - sy));

    const lights = [];
    const drawList = [];
    const t = this.t;
    // objetos
    for (const o of map.objects) {
      if (map.hidden(o)) continue;
      const a = map.art(o);
      if (!a) continue;
      const fp = map.footprint(o);
      const px = o.x * TILE + a.ox - cx, py = o.y * TILE + a.oy - cy;
      const img = a.frames[a.frames.length > 1 ? Math.floor(t * (a.fps || 6) + o.x * 3) % a.frames.length : 0];
      if (px > W + 8 || py > H + 8 || px + img.width < -8 || py + img.height < -8) {
        if (!a.light && !a.lights) continue;
      }
      if (a.ground) { ctx.drawImage(img, px, py); }
      else drawList.push({ y: (o.y + fp.h) * TILE - 1, draw: () => ctx.drawImage(img, px, py) });
      if (a.light) this.pushLight(lights, o.x * TILE + a.light.x - cx, o.y * TILE + a.light.y - cy, a.light, o.x + o.y);
      if (a.lights) for (const l of a.lights) this.pushLight(lights, o.x * TILE + l.x - cx, o.y * TILE + l.y - cy, l, o.x);
    }
    // destellos de objetos ocultos
    for (const s of map.def.sparkles || []) {
      if (G.flag('spark:' + s.id)) continue;
      const a = objectArt('sparkle');
      const img = a.frames[Math.floor(t * 6 + s.x) % 4];
      if (Math.floor(t * 1.5 + s.y) % 3 === 0) ctx.drawImage(img, s.x * TILE + a.ox - cx, s.y * TILE + a.oy - cy);
    }
    // personajes
    const shadow = (x, y) => { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(x + 3, y + 14, 10, 2); ctx.fillRect(x + 4, y + 13, 8, 4); };
    const actors = [...this.npcs, ...this.followers.slice().reverse(), this.player];
    for (const a of actors) {
      if (!a.visible) continue;
      const img = a.sprite();
      const px = Math.round(a.x) - cx, py = Math.round(a.y) - cy;
      const blink = a === this.player && this.invuln > 0 && Math.floor(this.t * 12) % 2;
      drawList.push({
        y: a.y + 15 + (a === this.player ? 0.5 : 0),
        draw: () => {
          if (!isWolf(a.look)) shadow(px, py);
          if (blink) return;
          if (a.alpha !== undefined) ctx.globalAlpha = a.alpha;
          if (a.ko) ctx.drawImage(img, px - 4, py + 4);
          else if (a.look === 'cat') ctx.drawImage(img, px, py);
          else if (isWolf(a.look)) ctx.drawImage(img, px + 8 - (img.width >> 1), py + 18 - img.height);
          else ctx.drawImage(img, px, py - 8 + a.offY);
          ctx.globalAlpha = 1;
        },
      });
    }
    // enemigos visibles
    for (const e of this.enemies) {
      const frames = wispSprites(e.kind);
      const img = frames[Math.floor(e.anim) % frames.length];
      const px = Math.round(e.x) - cx + 1, py = Math.round(e.y) - cy - 2 + Math.round(Math.sin(e.anim * 0.7) * 1.5);
      drawList.push({
        y: e.y + 15,
        draw: () => {
          ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px + 2, py + 16, 10, 2);
          if (e.stun > 0 && Math.floor(this.t * 10) % 2) return;
          ctx.drawImage(img, px, py);
          if (e.state === 'chase' && e.alert > 0) this.drawEmote(ctx, px + 1, py - 14, '!');
        },
      });
      lights.push({ x: px + 7, y: py + 9, r: 18, i: 0.5, c: ENEMY_GLOW[e.kind] || [200, 90, 255] });
    }
    drawList.sort((a, b) => a.y - b.y);
    for (const d of drawList) d.draw();

    // emociones sobre las cabezas
    for (const a of actors) if (a.emote && a.visible) this.drawEmote(ctx, Math.round(a.x) - cx + 3, Math.round(a.y) - cy - 22, a.emote.ch, a.emote.t);

    // partículas
    for (const p of this.particles) {
      const px = Math.round(p.x - cx), py = Math.round(p.y - cy);
      if (p.kind === 'firefly') {
        const glow = (Math.sin(this.t * 2.5 + p.ph) + 1) / 2;
        if (glow > 0.25) { ctx.fillStyle = glow > 0.7 ? '#fffbb0' : '#c8e870'; ctx.fillRect(px, py, 1, 1); lights.push({ x: px, y: py, r: 9 * glow, i: 0.7, c: [220, 255, 140] }); }
      } else if (p.kind === 'dust') {
        ctx.fillStyle = 'rgba(200,210,255,0.35)'; ctx.fillRect(px, py, 1, 1);
      } else if (p.kind === 'snow') {
        ctx.fillStyle = p.s > 1 ? 'rgba(255,255,255,0.85)' : 'rgba(235,242,255,0.6)'; ctx.fillRect(px, py, p.s, p.s);
      } else {
        ctx.fillStyle = 'rgba(200,220,255,0.18)'; ctx.fillRect(px, py, 6, 1);
      }
    }

    // farol del protagonista
    if (G.has('farol') || G.flag('lanternLit')) {
      const fl = 1 + Math.sin(t * 7) * 0.025 + Math.sin(t * 17.3) * 0.02;
      lights.push({ x: Math.round(this.player.x) - cx + 8, y: Math.round(this.player.y) - cy + 4, r: (map.def.lantern || 50) * fl * this.lanternBoost, i: 1, c: [255, 200, 130] });
    }
    const beams = this.activeBeams();
    for (const b of beams) this.beamLights(lights, b, cx, cy);
    const amb = this.ambientOverride || map.def.ambient;
    if (amb) {
      this.lighting.ambient = amb;
      this.lighting.render(ctx, lights);
    }
    for (const b of beams) this.drawBeam(ctx, b, cx, cy);

    if (this.overlay) this.overlay(ctx);
    // superposición de transición de cinemáticas
    if (this.flashA > 0) { ctx.globalAlpha = this.flashA; ctx.fillStyle = this.flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    if (this.fade > 0) { ctx.globalAlpha = this.fade; ctx.fillStyle = this.fadeColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }

    this.renderBanner(ctx);
    this.dialog.render(ctx);
    this.choice.render(ctx);
    this.toast.render(ctx);
  }

  // ---------------------------------------------------------------- haces de luz
  activeBeams() {
    const out = [];
    for (const b of this.map.def.beams || []) if (G.flag('beamOn:' + b.id)) out.push({ def: b, ...this.map.traceBeam(b) });
    return out;
  }

  beamLights(lights, b, cx, cy) {
    for (let i = 1; i < b.pts.length; i++) {
      const [x0, y0] = b.pts[i - 1], [x1, y1] = b.pts[i];
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) * 0.75));
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        lights.push({ x: (x0 + (x1 - x0) * t) * TILE + 8 - cx, y: (y0 + (y1 - y0) * t) * TILE - 2 - cy, r: 22, i: 0.5, c: [255, 220, 150] });
      }
    }
  }

  drawBeam(ctx, b, cx, cy) {
    const sh = 0.75 + Math.sin(this.t * 9) * 0.12;
    for (let i = 1; i < b.pts.length; i++) {
      const [x0, y0] = b.pts[i - 1], [x1, y1] = b.pts[i];
      const ax = Math.round(Math.min(x0, x1) * TILE + 8 - cx), ay = Math.round(Math.min(y0, y1) * TILE - 2 - cy);
      const w = Math.round(Math.abs(x1 - x0) * TILE), h = Math.round(Math.abs(y1 - y0) * TILE);
      ctx.globalAlpha = 0.35 * sh; ctx.fillStyle = '#ffd56b';
      ctx.fillRect(ax - 1, ay - 1, w + 3, h + 3);
      ctx.globalAlpha = 0.9 * sh; ctx.fillStyle = '#fff6d0';
      ctx.fillRect(ax, ay, w + 1, h + 1);
    }
    ctx.globalAlpha = 1;
    // destellos que recorren el haz
    const last = b.pts[b.pts.length - 1];
    if (b.hit) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(last[0] * TILE + 7 - cx), Math.round(last[1] * TILE - 3 - cy), 3, 3); }
  }

  pushLight(list, x, y, l, seed) {
    let r = l.r, i = l.i ?? 1;
    if (l.flicker) { r *= 1 + Math.sin(this.t * 9 + seed) * 0.05 + Math.sin(this.t * 23 + seed * 3) * 0.03; }
    if (x < -r || y < -r || x > W + r || y > H + r) return;
    list.push({ x, y, r, i, c: l.c });
  }

  drawEmote(ctx, x, y, ch, t = 1) {
    const k = Math.min(1, t * 8);
    const yy = Math.round(y + (1 - k) * 4);
    ctx.fillStyle = '#120a10'; ctx.fillRect(x - 1, yy - 1, 12, 12); ctx.fillRect(x + 3, yy + 11, 4, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, yy, 10, 10); ctx.fillRect(x + 4, yy + 10, 2, 1);
    drawText(ctx, ch, x + 5, yy + 2, { align: 'center', color: ch === '!' ? '#d94a3a' : ch === '?' ? '#3a6ad9' : '#2a2a3a', shadow: false });
  }

  renderBanner(ctx) {
    if (!this.banner) return;
    const t = this.banner.t;
    const a = t < 0.4 ? t / 0.4 : t > 2.6 ? Math.max(0, (3.2 - t) / 0.6) : 1;
    const w = measure(this.banner.text) + 40;
    const x = Math.round((W - w) / 2), y = 14;
    ctx.save();
    ctx.globalAlpha = a * 0.75;
    ctx.fillStyle = '#05040c';
    ctx.fillRect(x, y, w, 17);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#d9b36a';
    ctx.fillRect(x + 8, y + 2, w - 16, 1); ctx.fillRect(x + 8, y + 14, w - 16, 1);
    drawText(ctx, this.banner.text, W / 2, y + 5, { align: 'center', color: '#f4ecd8' });
    ctx.restore();
  }

  // ================================================================ API de cinemáticas
  npc(id) { return this.npcs.find((n) => n.id === id) || (id === 'player' ? this.player : this.followers.find((f) => f.id === 'f:' + id)); }

  *sayGen(name, text, opts) { yield this.dialog.open(name, text, opts); }
  *say(name, text, opts) { yield* this.sayGen(name, text, opts); }
  *ask(name, text, options, cancel = -1) {
    // El diálogo queda visible (sin cerrarse) mientras se elige.
    if (text) yield this.dialog.open(name, text, { hold: true });
    yield this.choice.open(options, { cancel });
    this.dialog.close();
    return this.choice.result;
  }
  *toastGen(text, opts) { yield this.toast.open(text, opts); }
  *wait(s) { yield s; }

  *move(actor, path, speed = WALK) {
    if (typeof actor === 'string') actor = this.npc(actor);
    const map = { u: 'up', d: 'down', l: 'left', r: 'right' };
    for (const ch of path) {
      if (ch === ' ') continue;
      if (actor === this.player) {
        const chain = this.party;
        for (let i = chain.length - 1; i >= 1; i--) chain[i].moveToTile(chain[i - 1].tx, chain[i - 1].ty, speed);
      }
      actor.startMove(map[ch], speed);
      while (actor.moving) yield;
    }
  }

  /** Mueve a varios actores a la vez: [[actor, path], ...] */
  *moveMany(list, speed = WALK) {
    const runs = list.map(([a, path]) => this.runner.run(this.move(a, path, speed), 'move'));
    yield { done: () => runs.every((r) => r.done) };
  }

  face(actor, dir) { if (typeof actor === 'string') actor = this.npc(actor); actor.dir = dir; }

  *emote(actor, ch, dur = 1.1) {
    if (typeof actor === 'string') actor = this.npc(actor);
    actor.emote = { ch, t: 0, dur };
    sfx(ch === '!' ? 'confirm' : 'cursor');
    yield dur * 0.7;
  }

  *fadeOut(dur = 0.5, color = '#000') { this.fadeColor = color; while (this.fade < 1) { this.fade = Math.min(1, this.fade + 1 / 60 / dur); yield; } }
  *fadeIn(dur = 0.5) { while (this.fade > 0) { this.fade = Math.max(0, this.fade - 1 / 60 / dur); yield; } }

  shake(intensity = 3, dur = 0.5) { this.cam.shake = intensity; this.cam.shakeT = dur; }
  flash(color = '#fff', a = 1) { this.flashC = color; this.flashA = a; }

  *pan(tx, ty, dur = 1) {
    const from = { x: this.cam.x, y: this.cam.y };
    const to = { x: tx * TILE + 8 - W / 2, y: ty * TILE + 8 - H / 2 };
    let t = 0;
    this.cam.override = { ...from };
    while (t < 1) {
      t = Math.min(1, t + 1 / 60 / dur);
      const k = -(Math.cos(Math.PI * t) - 1) / 2;
      this.cam.override.x = lerp(from.x, to.x, k); this.cam.override.y = lerp(from.y, to.y, k);
      yield;
    }
  }
  *panBack(dur = 0.8) {
    if (!this.cam.override) return;
    const from = { ...this.cam.override };
    let t = 0;
    while (t < 1) {
      t = Math.min(1, t + 1 / 60 / dur);
      const k = -(Math.cos(Math.PI * t) - 1) / 2;
      const to = { x: this.player.x + 8 - W / 2, y: this.player.y + 8 - H / 2 };
      this.cam.override.x = lerp(from.x, to.x, k); this.cam.override.y = lerp(from.y, to.y, k);
      yield;
    }
    this.cam.override = null;
  }

  *give(item, n = 1, fromChest = false) {
    if (item === 'gold') { G.gold += n; sfx('coin'); yield* this.toastGen(`Obtienes {g}${n} monedas{/}.`); return; }
    G.addItem(item, n);
    if (!fromChest) sfx('item');
    const name = ITEMS[item].name;
    yield* this.toastGen(n > 1 ? `¡Obtienes {g}${name}{/} ×${n}!` : `¡Obtienes {g}${name}{/}!`);
  }

  *join(id) {
    const m = G.addMember(id);
    m.fullHeal();
    const a = new Actor({ id: 'f:' + id, look: id, x: this.player.tx, y: this.player.ty, dir: this.player.dir });
    a.solid = false;
    this.followers.push(a);
    Music.play('join', { restart: true });
    yield* this.toastGen(`¡{g}${m.name}{/} se une al grupo!`);
    yield 0.2;
    this.playMapMusic();
  }

  *battle(formation, opts = {}) {
    let result = null;
    this.game.startBattle({ formation, bg: opts.bg || 'forest', canFlee: !!opts.canFlee, music: opts.music, event: opts.event, advantage: opts.advantage }, (r) => {
      result = r;
      if (!opts.keepMusic) this.playMapMusic();
    });
    yield { done: () => result !== null && !this.game.transitioning };
    return result;
  }

  *tip(text) {
    yield this.dialog.open('Consejo', text);
  }

  removeNpc(id) { this.npcs = this.npcs.filter((n) => n.id !== id); }

  /** Rehace la fila del grupo tras cambiar el orden en el menú: el primero pasa a ir en cabeza. */
  syncParty() {
    const p = this.player;
    p.look = G.party[0].id;
    const old = this.followers;
    this.followers = G.party.slice(1).map((m, i) => {
      const prev = old[i] || p;
      const a = new Actor({ id: 'f:' + m.id, look: m.id, x: prev.tx, y: prev.ty, dir: prev.dir });
      a.solid = false;
      return a;
    });
  }

  addNpc(def) { const a = new Actor(def); this.npcs.push(a); return a; }

  /** Recoloca a los seguidores detrás del jugador (tras cinemáticas). */
  regroup() {
    for (const f of this.followers) { f.tx = this.player.tx; f.ty = this.player.ty; f.moving = false; f.dir = this.player.dir; f.visible = true; }
  }
}
