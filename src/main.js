// Punto de entrada: bucle de paso fijo, pila de escenas y transiciones.
import { W, H, clamp } from './engine/util.js';
import { input } from './engine/input.js';
import { Audio, Music, sfx } from './engine/audio.js';
import { Settings, Saves } from './engine/save.js';
import { makeCanvas, ctx2d } from './engine/gfx.js';
import { drawOutlined } from './engine/font.js';
import './data/music.js';
import { G } from './game/state.js';
import { FieldScene } from './game/field.js';
import { BattleScene } from './game/battle.js';
import { MenuScene } from './game/menu.js';
import { TitleScene, PrologueScene, GameOverScene } from './game/screens.js';

const STEP = 1 / 60;

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.scenes = [];
    this.trans = null;        // transición en curso
    this.notice = null;       // aviso breve (silencio, pantalla completa)
    this.lastBattle = null;   // datos para reintentar un combate perdido
    this.snap = makeCanvas(W, H);
    this.acc = 0; this.last = 0; this.frames = 0;
  }

  // ---------------------------------------------------------------- pila de escenas
  get top() { return this.scenes[this.scenes.length - 1]; }
  push(s) { this.scenes.push(s); input.consume(); return s; }
  pop() { const s = this.scenes.pop(); input.consume(); return s; }
  replaceAll(s) { this.scenes = [s]; input.consume(); return s; }
  get field() { return this.scenes.find((s) => s instanceof FieldScene) || null; }
  get transitioning() { return !!this.trans; }

  // ---------------------------------------------------------------- transiciones
  /** Funde a un color, ejecuta fn en el punto más oscuro y vuelve. */
  fadeTo(fn, { out = 0.35, in: inn = 0.35, color = '#000', hold = 0 } = {}) {
    if (this.trans) return;
    this.trans = { kind: 'fade', t: 0, out, in: inn, hold, color, fn, fired: false };
  }

  updateTransition(dt) {
    const tr = this.trans;
    if (!tr) return;
    tr.t += dt;
    const mid = tr.kind === 'battle' ? tr.out : tr.out + tr.hold;
    if (!tr.fired && tr.t >= mid) { tr.fired = true; tr.fn(); tr.t = Math.max(tr.t, mid); }
    if (tr.t >= mid + tr.in) this.trans = null;
  }

  renderTransition(ctx) {
    const tr = this.trans;
    if (!tr) return;
    if (tr.kind === 'battle' && !tr.fired) {
      // Entrada al combate: la imagen se fractura en franjas que se desplazan y se apagan.
      const k = clamp(tr.t / tr.out, 0, 1);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const bands = 12, bh = H / bands;
      for (let i = 0; i < bands; i++) {
        const dir = i % 2 ? 1 : -1;
        const off = Math.round(dir * Math.pow(k, 2.2) * W * (0.6 + (i % 3) * 0.2));
        ctx.drawImage(this.snap, 0, i * bh, W, bh, off, i * bh, W, bh);
      }
      const flash = k < 0.18 ? 1 - k / 0.18 : (k > 0.3 && k < 0.42 ? 0.6 : 0);
      if (flash > 0) { ctx.globalAlpha = flash; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
      ctx.globalAlpha = k * 0.85; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      return;
    }
    const mid = tr.kind === 'battle' ? tr.out : tr.out + tr.hold;
    let a;
    if (!tr.fired) a = tr.kind === 'battle' ? 1 : clamp(tr.t / tr.out, 0, 1);
    else a = 1 - clamp((tr.t - mid) / tr.in, 0, 1);
    if (a <= 0) return;
    ctx.globalAlpha = a; ctx.fillStyle = tr.color; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- combate
  startBattle(cfg, cb) {
    if (this.trans) return;
    this.lastBattle = { cfg, cb, snapshot: JSON.stringify(G.serialize()), field: this.field };
    sfx('encounter');
    Music.stop(0.15);
    this.snap.getContext('2d').drawImage(this.canvas, 0, 0);
    this.trans = {
      kind: 'battle', t: 0, out: 0.7, in: 0.35, color: '#000', fired: false,
      fn: () => this.push(new BattleScene(this, cfg, cb)),
    };
  }

  endBattle(result) {
    const lb = this.lastBattle;
    this.fadeTo(() => {
      if (this.top instanceof BattleScene) this.pop();
      this.lastBattle = null;
      const f = this.field;
      if (f) f.invuln = Math.max(f.invuln, 1.6);
      lb && lb.cb && lb.cb(result);
    }, { out: 0.45, in: 0.4 });
  }

  gameOver() {
    const canRetry = !!this.lastBattle;
    this.fadeTo(() => this.replaceAll(new GameOverScene(this, canRetry)), { out: 1.1, in: 0.6 });
  }

  retryBattle() {
    const lb = this.lastBattle;
    if (!lb) return;
    this.fadeTo(() => {
      G.load(JSON.parse(lb.snapshot));
      this.replaceAll(lb.field);
      lb.field.playMapMusic();
      // el combate empieza nada más terminar el fundido
      this.pendingBattle = lb;
    }, { out: 0.5, in: 0.01 });
  }

  // ---------------------------------------------------------------- menús y partida
  openMenu() { this.push(new MenuScene(this)); }

  toTitle() {
    Music.stop(0.8);
    this.fadeTo(() => {
      const t = this.replaceAll(new TitleScene(this));
      if (Audio.ready) { t.mode = 'menu'; Music.play('title'); }
      this.lastBattle = null;
    }, { out: 0.8, in: 0.6 });
  }

  newGame() {
    this.fadeTo(() => {
      G.newGame();
      this.replaceAll(new PrologueScene(this, () => {
        Music.stop(2);
        this.fadeTo(() => {
          const f = new FieldScene(this);
          const L = G.location;
          f.load(L.map, L.x, L.y, L.dir);
          f.fade = 1;
          this.replaceAll(f);
          f.runEvent('intro');
        }, { out: 1.2, in: 0.01, hold: 0.4 });
      }));
    }, { out: 1, in: 1 });
  }

  loadGame(slot) {
    const data = Saves.load(slot);
    if (!data) { sfx('buzzer'); return; }
    sfx('confirm');
    Music.stop(0.6);
    this.fadeTo(() => {
      G.load(data);
      const f = new FieldScene(this);
      const L = G.location;
      f.load(L.map, L.x, L.y, L.dir);
      this.replaceAll(f);
      this.lastBattle = null;
    }, { out: 0.7, in: 0.6 });
  }

  /** Tras el final de un capítulo, se sigue jugando desde donde quedó la partida. */
  continueStory() {
    this.fadeTo(() => {
      const f = new FieldScene(this);
      const L = G.location;
      f.load(L.map, L.x, L.y, L.dir);
      this.replaceAll(f);
      this.lastBattle = null;
    }, { out: 0.8, in: 0.6 });
  }

  // ---------------------------------------------------------------- pantalla
  resize() {
    const body = document.body, touch = body.classList.contains('touch');
    const portrait = innerHeight > innerWidth;
    body.classList.toggle('portrait', portrait);
    // En táctil el juego se encoge para que los controles no tapen la imagen:
    // en vertical se queda encima de ellos y en horizontal entre la cruceta y los botones.
    let vw = innerWidth, vh = innerHeight, mx = 0;
    if (touch) {
      const box = (sel) => document.querySelector(sel)?.getBoundingClientRect();
      const pad = box('#touch .pad'), btns = box('#touch .btns'), menu = box('#touch .menu');
      if (portrait && pad && btns) {
        const top = Math.min(pad.top, btns.top, menu ? menu.top : Infinity);
        vh = Math.max(innerHeight * 0.4, top - 12 - 12);
      } else if (!portrait && pad && btns) {
        mx = Math.max(pad.right, innerWidth - btns.left, menu ? innerWidth - menu.left : 0) + 6;
        // si apartarse deja la imagen demasiado pequeña, se acepta algo de solape
        mx = Math.min(mx, innerWidth * 0.22);
        vw = innerWidth - mx * 2;
      }
    }
    let s = Math.min(vw / W, vh / H);
    if (Settings.data.pixelPerfect && s >= 1) {
      const dpr = devicePixelRatio || 1, exact = Math.max(1, Math.floor(s * dpr)) / dpr;
      // en un móvil el múltiplo entero puede dejar la imagen mucho más pequeña: ahí se prioriza el tamaño
      if (!touch || exact >= s * 0.95) s = exact;
    }
    const w = Math.floor(W * s), h = Math.floor(H * s);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    body.style.setProperty('--game-h', h + 'px');
  }

  toggleFullscreen() {
    const d = document;
    if (!d.fullscreenElement) d.documentElement.requestFullscreen?.().catch(() => {});
    else d.exitFullscreen?.();
  }

  say(text) { this.notice = { text, t: 0 }; }

  // ---------------------------------------------------------------- bucle
  update(dt) {
    input.update(dt);
    if (this.pendingBattle && !this.trans) {
      const lb = this.pendingBattle; this.pendingBattle = null;
      this.startBattle(lb.cfg, lb.cb);
    }
    const top = this.top;
    if (top) top.update(dt);
    this.updateTransition(dt);
    if (this.notice) { this.notice.t += dt; if (this.notice.t > 1.6) this.notice = null; }
  }

  render() {
    const ctx = this.ctx;
    let base = this.scenes.length - 1;
    while (base > 0 && this.scenes[base].overlay) base--;
    for (let i = Math.max(0, base); i < this.scenes.length; i++) this.scenes[i].render(ctx);
    this.renderTransition(ctx);
    if (this.notice) {
      const a = clamp((1.6 - this.notice.t) * 4, 0, 1);
      ctx.globalAlpha = a;
      drawOutlined(ctx, this.notice.text, W - 6, 6, '#ffffff', '#0b0a18', 1, 'right');
      ctx.globalAlpha = 1;
    }
  }

  frame(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0);
    this.last = now;
    this.acc += dt;
    let n = 0;
    while (this.acc >= STEP && n < 6) {
      try { this.update(STEP); } catch (e) { console.error(e); }
      this.acc -= STEP; n++;
    }
    if (n === 6) this.acc = 0;
    try { this.render(); } catch (e) { console.error(e); }
    this.frames++;
    requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    input.attach();
    input.onFirstGesture = () => {
      Audio.init();
      Audio.configure({ music: Settings.data.music, sfx: Settings.data.sfx });
    };
    input.onKey = (k) => {
      if (k === 'fullscreen') this.toggleFullscreen();
      if (k === 'mute') { Audio.init(); this.say(Audio.toggleMute() ? 'Sonido: desactivado' : 'Sonido: activado'); }
    };
    addEventListener('resize', () => this.resize());
    document.addEventListener('fullscreenchange', () => this.resize());
    this.canvas.addEventListener('dblclick', () => this.toggleFullscreen());
    this.resize();
    this.replaceAll(new TitleScene(this));
    requestAnimationFrame((t) => { this.last = t; this.frame(t); });
  }
}

const game = new Game(document.getElementById('game'));
game.start();

// Acceso para depuración y pruebas automáticas desde la consola.
window.__game = game;

// Instalable como aplicación y jugable sin conexión. En local no se registra (salvo con ?sw)
// para que los cambios se vean al recargar sin pelearse con la caché.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')
  && (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.search.includes('sw'))) {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service worker no registrado:', e));
}
window.__G = G;
