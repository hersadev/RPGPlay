// Sintetizador chiptune con WebAudio: secuenciador con planificación anticipada,
// ondas de pulso de ciclo variable, eco, y efectos de sonido generados en tiempo real.

let ac = null;
let master, musicBus, sfxBus, echoIn, noiseBuf;
const waves = {};
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteFreq(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) return 0;
  let n = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const midi = (parseInt(m[3], 10) + 1) * 12 + n;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function pulseWave(duty) {
  const N = 48, re = new Float32Array(N), im = new Float32Array(N);
  for (let n = 1; n < N; n++) re[n] = (4 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
  return ac.createPeriodicWave(re, im);
}

const settings = { music: 0.7, sfx: 0.8, muted: false };

export const Audio = {
  get ready() { return !!ac; },

  init() {
    if (ac) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000;
    master.connect(lp); lp.connect(comp); comp.connect(ac.destination);
    musicBus = ac.createGain(); sfxBus = ac.createGain();
    musicBus.connect(master); sfxBus.connect(master);
    // Eco con realimentación filtrada: da profundidad a la melodía.
    echoIn = ac.createGain(); echoIn.gain.value = 1;
    const delay = ac.createDelay(1.5); delay.delayTime.value = 0.32;
    const fb = ac.createGain(); fb.gain.value = 0.3;
    const dlp = ac.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2400;
    echoIn.connect(delay); delay.connect(dlp); dlp.connect(fb); fb.connect(delay); dlp.connect(musicBus);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    waves.p12 = pulseWave(0.125); waves.p25 = pulseWave(0.25); waves.p50 = pulseWave(0.5);
    this.applyVolumes();
    document.addEventListener('visibilitychange', () => {
      if (!ac) return;
      if (document.hidden) ac.suspend(); else ac.resume();
    });
    if (pending) { const p = pending; pending = null; Music.play(p.id, p.opts); }
  },

  resume() { if (ac && ac.state === 'suspended') ac.resume(); },

  configure({ music, sfx, muted }) {
    if (music !== undefined) settings.music = music;
    if (sfx !== undefined) settings.sfx = sfx;
    if (muted !== undefined) settings.muted = muted;
    this.applyVolumes();
  },

  applyVolumes() {
    if (!ac) return;
    const t = ac.currentTime;
    master.gain.setTargetAtTime(settings.muted ? 0 : 0.9, t, 0.02);
    musicBus.gain.setTargetAtTime(settings.music * 0.55, t, 0.02);
    sfxBus.gain.setTargetAtTime(settings.sfx * 0.8, t, 0.02);
  },

  get muted() { return settings.muted; },
  toggleMute() { settings.muted = !settings.muted; this.applyVolumes(); return settings.muted; },
};

// ---------------------------------------------------------------- Instrumentos

const INST = {
  lead:  { wave: 'p25', a: 0.012, d: 0.12, s: 0.55, r: 0.09, vol: 0.2, vib: 0.006, vibDelay: 0.18, echo: 0.42 },
  lead2: { wave: 'p50', a: 0.01, d: 0.1, s: 0.5, r: 0.08, vol: 0.14, vib: 0.005, vibDelay: 0.2, echo: 0.35 },
  soft:  { wave: 'p12', a: 0.02, d: 0.2, s: 0.45, r: 0.15, vol: 0.13, vib: 0.004, vibDelay: 0.25, echo: 0.5 },
  arp:   { wave: 'p12', a: 0.004, d: 0.09, s: 0.2, r: 0.05, vol: 0.1, echo: 0.3 },
  bass:  { wave: 'triangle', a: 0.005, d: 0.06, s: 0.85, r: 0.05, vol: 0.34 },
  pad:   { wave: 'p50', a: 0.25, d: 0.4, s: 0.6, r: 0.5, vol: 0.05, echo: 0.2, lp: 1400 },
  bell:  { wave: 'sine', a: 0.003, d: 0.6, s: 0.0, r: 0.4, vol: 0.18, echo: 0.6, harm: 2.01 },
  pluck: { wave: 'p25', a: 0.002, d: 0.16, s: 0.0, r: 0.08, vol: 0.14, echo: 0.35 },
};

function playTone(time, freq, dur, inst, gainMul = 1, dest = musicBus) {
  const I = INST[inst];
  const osc = ac.createOscillator();
  if (waves[I.wave]) osc.setPeriodicWave(waves[I.wave]); else osc.type = I.wave;
  osc.frequency.setValueAtTime(freq, time);
  const g = ac.createGain();
  const peak = I.vol * gainMul;
  const end = time + Math.max(dur, I.a + 0.01);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(peak, time + I.a);
  g.gain.setTargetAtTime(peak * I.s, time + I.a, I.d / 3);
  g.gain.setTargetAtTime(0.0001, end, I.r / 3);
  let node = osc;
  if (I.lp) {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = I.lp;
    osc.connect(f); node = f;
  }
  node.connect(g);
  g.connect(dest);
  if (I.echo && dest !== sfxBus) {
    const e = ac.createGain(); e.gain.value = I.echo; g.connect(e); e.connect(echoIn);
  }
  if (I.vib) {
    const lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 5.5; lg.gain.setValueAtTime(0, time);
    lg.gain.linearRampToValueAtTime(freq * I.vib, time + (I.vibDelay || 0.2) + 0.15);
    lfo.connect(lg); lg.connect(osc.frequency);
    lfo.start(time); lfo.stop(end + I.r + 0.1);
  }
  if (I.harm) {
    const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * I.harm;
    const g2 = ac.createGain(); g2.gain.value = 0.35; o2.connect(g2); g2.connect(g);
    o2.start(time); o2.stop(end + I.r + 0.1);
  }
  osc.start(time);
  osc.stop(end + I.r + 0.1);
}

function playDrum(time, kind, gainMul = 1, dest = musicBus) {
  if (kind === 'k') {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, time);
    o.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    g.gain.setValueAtTime(0.55 * gainMul, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    o.connect(g); g.connect(dest); o.start(time); o.stop(time + 0.2);
    return;
  }
  const src = ac.createBufferSource(); src.buffer = noiseBuf;
  const f = ac.createBiquadFilter(), g = ac.createGain();
  let len = 0.05, vol = 0.12;
  if (kind === 's') { f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8; len = 0.13; vol = 0.32; }
  else if (kind === 'h') { f.type = 'highpass'; f.frequency.value = 7500; len = 0.035; vol = 0.09; }
  else if (kind === 'o') { f.type = 'highpass'; f.frequency.value = 6500; len = 0.16; vol = 0.08; }
  else if (kind === 't') { f.type = 'lowpass'; f.frequency.value = 500; len = 0.18; vol = 0.4; }
  else if (kind === 'x') { f.type = 'bandpass'; f.frequency.value = 4000; f.Q.value = 2; len = 0.06; vol = 0.05; } // shaker
  g.gain.setValueAtTime(vol * gainMul, time);
  g.gain.exponentialRampToValueAtTime(0.001, time + len);
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(time, Math.random() * 0.5); src.stop(time + len + 0.02);
}

// ---------------------------------------------------------------- Secuenciador

function compileTrack(tr) {
  const toks = tr.notes.trim().split(/\s+/);
  const events = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === '.' || t === '-') continue;
    let len = 1;
    while (toks[i + len] === '-') len++;
    events.push({ step: i, tok: t, len });
  }
  return { ...tr, len: toks.length, events };
}

class Song {
  constructor(def, gain) {
    this.def = def;
    this.tracks = def.tracks.map(compileTrack);
    this.gain = gain;
    this.loop = def.loop !== false;
    this.start = ac.currentTime + 0.08;
    this.pos = this.tracks.map(() => ({ idx: 0, cycle: 0 }));
    this.ended = false;
  }
  stepDur(tr) { return 60 / this.def.bpm / (tr.div || 4); }
  schedule(until) {
    let allDone = true;
    this.tracks.forEach((tr, ti) => {
      const p = this.pos[ti];
      const sd = this.stepDur(tr);
      const cycleDur = tr.len * sd;
      for (;;) {
        if (p.idx >= tr.events.length) {
          if (!this.loop) break;
          p.idx = 0; p.cycle++;
        }
        const ev = tr.events[p.idx];
        if (!ev) break;
        const time = this.start + p.cycle * cycleDur + ev.step * sd;
        if (time > until) { allDone = false; break; }
        if (time >= ac.currentTime - 0.02) {
          if (tr.inst === 'drums') playDrum(time, ev.tok, tr.vol ?? 1, this.gain);
          else {
            const f = noteFreq(ev.tok);
            if (f) playTone(time, f, ev.len * sd * (tr.gate ?? 0.92), tr.inst, tr.vol ?? 1, this.gain);
          }
        }
        p.idx++;
      }
      if (p.idx < tr.events.length) allDone = false;
    });
    if (!this.loop && allDone) this.ended = true;
  }
}

let current = null, currentId = null, timer = null, pending = null;
const SONGS = {};

export const Music = {
  register(id, def) { SONGS[id] = def; },
  get current() { return currentId; },

  play(id, { fade = 0.6, restart = false } = {}) {
    if (!ac) { pending = { id, opts: { fade, restart } }; currentId = id; return; }
    if (currentId === id && current && !restart && !current.ended) return;
    this.stop(fade);
    const def = SONGS[id];
    currentId = id;
    if (!def) return;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, ac.currentTime);
    g.gain.linearRampToValueAtTime(def.vol ?? 1, ac.currentTime + 0.05);
    g.connect(musicBus);
    // Las notas de la canción pasan por su propio bus para poder fundirla.
    const song = new Song(def, g);
    current = song;
    if (!timer) timer = setInterval(() => {
      if (!current || !ac) return;
      current.schedule(ac.currentTime + 0.2);
    }, 25);
    song.schedule(ac.currentTime + 0.2);
  },

  stop(fade = 0.5) {
    if (current && ac) {
      const g = current.gain;
      g.gain.cancelScheduledValues(ac.currentTime);
      g.gain.setValueAtTime(g.gain.value, ac.currentTime);
      g.gain.linearRampToValueAtTime(0.0001, ac.currentTime + Math.max(0.02, fade));
      setTimeout(() => g.disconnect(), (fade + 1.5) * 1000);
    }
    current = null;
    currentId = null;
  },
};

// ---------------------------------------------------------------- Efectos de sonido

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0008, t + a + d);
}

function tone(type, f0, f1, dur, vol, t = 0, wave) {
  const time = ac.currentTime + t;
  const o = ac.createOscillator(), g = ac.createGain();
  if (wave && waves[wave]) o.setPeriodicWave(waves[wave]); else o.type = type;
  o.frequency.setValueAtTime(f0, time);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), time + dur);
  env(g, time, 0.004, vol, dur);
  o.connect(g); g.connect(sfxBus);
  o.start(time); o.stop(time + dur + 0.05);
}

function noise(dur, vol, type, f0, f1 = f0, t = 0, q = 1) {
  const time = ac.currentTime + t;
  const src = ac.createBufferSource(); src.buffer = noiseBuf;
  const f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, time);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), time + dur);
  env(g, time, 0.004, vol, dur);
  src.connect(f); f.connect(g); g.connect(sfxBus);
  src.start(time, Math.random() * 0.5); src.stop(time + dur + 0.05);
}

const arpeggio = (notes, step, type, vol, wave) => notes.forEach((n, i) => tone(type, noteFreq(n), noteFreq(n), step * 1.6, vol, i * step, wave));

const SFX = {
  cursor: () => tone('square', 1320, 1320, 0.03, 0.06, 0, 'p25'),
  confirm: () => { tone('square', 990, 990, 0.04, 0.07, 0, 'p25'); tone('square', 1480, 1480, 0.06, 0.07, 0.04, 'p25'); },
  cancel: () => { tone('square', 740, 740, 0.04, 0.06, 0, 'p25'); tone('square', 494, 494, 0.06, 0.06, 0.04, 'p25'); },
  buzzer: () => { tone('square', 140, 120, 0.16, 0.08, 0, 'p50'); },
  talk: () => tone('square', 660 + Math.random() * 60, 660, 0.018, 0.025, 0, 'p50'),
  step: () => noise(0.04, 0.03, 'lowpass', 700),
  // pasos según el suelo: nieve crujiente, piedra seca, madera hueca y hierba suave
  stepSnow: () => { noise(0.07, 0.035, 'bandpass', 2600, 1800, 0, 0.8); noise(0.05, 0.02, 'lowpass', 500, 300, 0.015); },
  stepStone: () => { noise(0.03, 0.04, 'bandpass', 1800, 1200, 0, 2.5); tone('triangle', 190, 150, 0.03, 0.015); },
  stepWood: () => { tone('triangle', 150, 110, 0.06, 0.03); noise(0.03, 0.02, 'lowpass', 900); },
  stepGrass: () => noise(0.05, 0.022, 'bandpass', 1400, 900, 0, 0.7),
  mirror: () => { noise(0.12, 0.05, 'bandpass', 700, 500, 0, 3); tone('square', 330, 300, 0.05, 0.03, 0.02, 'p25'); tone('triangle', 1320, 1320, 0.12, 0.03, 0.08); },
  beam: () => { arpeggio(['E5', 'B5', 'E6', 'G#6', 'B6', 'E7'], 0.06, 'sine', 0.08); tone('triangle', 660, 1320, 0.9, 0.05, 0.1); noise(0.8, 0.03, 'highpass', 5000, 9000, 0.1); },
  door: () => { noise(0.18, 0.12, 'lowpass', 600, 200); tone('square', 120, 90, 0.12, 0.05, 0.05, 'p50'); },
  chest: () => { noise(0.08, 0.08, 'lowpass', 900, 300); arpeggio(['C5', 'E5', 'G5', 'C6'], 0.06, 'square', 0.06, 'p25'); },
  item: () => arpeggio(['G5', 'B5', 'D6'], 0.07, 'square', 0.06, 'p25'),
  coin: () => { tone('square', 1976, 1976, 0.05, 0.05, 0, 'p25'); tone('square', 2637, 2637, 0.12, 0.05, 0.05, 'p25'); },
  save: () => arpeggio(['C5', 'G5', 'E6', 'C6', 'G6'], 0.08, 'triangle', 0.14),
  heal: () => { arpeggio(['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], 0.05, 'sine', 0.09); noise(0.6, 0.02, 'highpass', 6000, 9000, 0.1); },
  rest: () => arpeggio(['C5', 'E5', 'G5', 'B5', 'C6'], 0.18, 'triangle', 0.16),
  encounter: () => { noise(0.5, 0.15, 'bandpass', 300, 4000, 0, 2); tone('sawtooth', 220, 880, 0.4, 0.05); tone('square', 110, 55, 0.45, 0.06, 0.05, 'p50'); },
  swing: () => noise(0.11, 0.12, 'bandpass', 900, 3500, 0, 1.4),
  hit: () => { noise(0.12, 0.25, 'lowpass', 2200, 300); tone('square', 180, 60, 0.1, 0.12, 0, 'p50'); },
  crit: () => { noise(0.22, 0.35, 'lowpass', 4000, 200); tone('square', 300, 50, 0.2, 0.16, 0, 'p50'); tone('sawtooth', 900, 120, 0.15, 0.06); },
  miss: () => noise(0.14, 0.06, 'highpass', 2000, 6000),
  guard: () => { tone('triangle', 660, 660, 0.15, 0.1); tone('triangle', 990, 990, 0.2, 0.06, 0.03); },
  fire: () => { noise(0.5, 0.22, 'lowpass', 400, 3000); noise(0.35, 0.12, 'bandpass', 1200, 400, 0.15, 1.5); },
  ice: () => { arpeggio(['E6', 'B6', 'G6', 'E7', 'B6'], 0.04, 'sine', 0.06); noise(0.3, 0.06, 'highpass', 5000, 9000); },
  thunder: () => { noise(0.08, 0.35, 'highpass', 1500); noise(0.6, 0.3, 'lowpass', 3000, 80, 0.05); tone('sawtooth', 80, 40, 0.5, 0.08, 0.04); },
  light: () => { arpeggio(['A5', 'E6', 'A6', 'C#7'], 0.05, 'sine', 0.08); tone('triangle', 1760, 3520, 0.4, 0.05, 0.05); },
  dark: () => { tone('sawtooth', 220, 55, 0.6, 0.07); noise(0.6, 0.1, 'lowpass', 900, 100); },
  magic: () => { arpeggio(['C5', 'G5', 'D6', 'A6'], 0.035, 'triangle', 0.08); },
  buff: () => arpeggio(['C5', 'F5', 'A5', 'C6'], 0.06, 'square', 0.05, 'p25'),
  debuff: () => arpeggio(['C5', 'A4', 'F4', 'D4'], 0.06, 'square', 0.05, 'p25'),
  poison: () => { tone('square', 300, 200, 0.12, 0.04, 0, 'p12'); tone('square', 250, 160, 0.12, 0.04, 0.1, 'p12'); },
  death: () => { noise(0.6, 0.18, 'lowpass', 1500, 80); tone('square', 400, 50, 0.5, 0.06, 0, 'p50'); },
  levelup: () => arpeggio(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'], 0.07, 'square', 0.07, 'p25'),
  limit: () => { arpeggio(['C5', 'G5', 'C6', 'G6', 'C7'], 0.04, 'square', 0.06, 'p25'); noise(0.4, 0.08, 'highpass', 3000, 9000); },
  quake: () => { noise(0.9, 0.3, 'lowpass', 300, 60); },
  gate: () => { noise(1.1, 0.22, 'lowpass', 500, 120); tone('square', 70, 50, 1.0, 0.06, 0, 'p50'); },
  ignite: () => { noise(0.4, 0.2, 'lowpass', 300, 2500); arpeggio(['G4', 'D5', 'G5'], 0.06, 'triangle', 0.08); },
  run: () => { noise(0.25, 0.1, 'bandpass', 600, 2000, 0, 1); noise(0.25, 0.08, 'bandpass', 600, 2000, 0.12, 1); },
  // campanas de Piedragris: fundamental, parciales inarmónicos y una cola larga
  bellLow: () => bellTone(131),
  bellMid: () => bellTone(196),
  bellHigh: () => bellTone(262),
  page: () => { noise(0.09, 0.08, 'highpass', 2500, 5000, 0, 0.8); noise(0.12, 0.05, 'bandpass', 1800, 900, 0.07, 1.2); },
};

function bellTone(f) {
  for (const [k, v, d] of [[1, 0.16, 2.4], [2.4, 0.07, 1.6], [3, 0.05, 1.2], [4.2, 0.04, 0.9], [0.5, 0.06, 2.8]]) tone('sine', f * k, f * k, d, v);
  noise(0.05, 0.06, 'bandpass', f * 6, f * 4, 0, 3);
}

export function sfx(name) {
  if (!ac || settings.muted) return;
  const f = SFX[name];
  if (f) f();
}
