// Banda sonora original. Las melodías están escritas a mano; acompañamientos,
// arpegios y bajos se derivan de la progresión de acordes de cada pieza.
import { Music } from '../engine/audio.js';

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const ROOT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const name = (midi) => NAMES[midi % 12] + (Math.floor(midi / 12) - 1);

/** 'Am' -> [raíz, tercera, quinta] en MIDI a partir de la octava dada. */
function chordTones(ch, oct) {
  const m = /^([A-G])([#b]?)(m|dim|sus|7)?$/.exec(ch);
  let r = ROOT[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  r = (r + 12) % 12;
  const base = (oct + 1) * 12 + r;
  const q = m[3] || '';
  const third = q === 'm' || q === 'dim' ? 3 : q === 'sus' ? 5 : 4;
  const fifth = q === 'dim' ? 6 : 7;
  return [base, base + third, base + fifth, base + 12, base + third + 12, base + fifth + 12];
}

/** Arpegio: pattern de índices (0..5) o '.', repetido por acorde. */
function arp(chords, oct, pattern) {
  return chords.map((c) => {
    const t = chordTones(c, oct);
    return pattern.map((p) => (p === '.' || p === '-' ? p : name(t[p]))).join(' ');
  }).join(' ');
}

/** Bajo: pattern con R (raíz), F (quinta), O (octava), T (tercera), '.', '-'. */
function bassLine(chords, oct, pattern) {
  const idx = { R: 0, T: 1, F: 2, O: 3 };
  return chords.map((c) => {
    const t = chordTones(c, oct);
    return pattern.split(' ').map((p) => (p in idx ? name(t[idx[p]]) : p)).join(' ');
  }).join(' ');
}

const rep = (s, n) => Array(n).fill(s).join(' ');
const bars = (arr) => arr.join(' ');

// ------------------------------------------------------------------ Título
{
  const ch = ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E', 'F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'E'];
  Music.register('title', {
    bpm: 76,
    tracks: [
      { inst: 'lead', div: 2, notes: bars([
        'E5 - - - D5 C5 B4 C5', 'A4 - - - - - C5 D5', 'E5 - - - G5 - E5 D5', 'D5 - - - - - B4 -',
        'C5 - - - B4 A4 B4 C5', 'A4 - - - F4 - A4 C5', 'B4 - - - D5 - C5 B4', 'G#4 - - - - - - -',
        'A4 - C5 - F5 - E5 D5', 'D5 - - - G4 - B4 D5', 'E5 - - - B4 - E5 G5', 'A5 - - - - - G5 E5',
        'F5 - - - E5 D5 C5 D5', 'D5 - - - B4 - G4 B4', 'C5 - - - E5 - G5 -', 'B4 - - - G#4 - - -',
      ]) },
      { inst: 'arp', div: 4, notes: arp(ch, 4, [0, 1, 2, 3, 2, 1, 0, 1, 0, 1, 2, 3, 4, 3, 2, 1]) },
      { inst: 'bass', div: 2, notes: bassLine(ch, 2, 'R - - - F - - -') },
      { inst: 'pad', div: 2, notes: bassLine(ch, 3, 'T - - - - - - -') },
    ],
  });
}

// ------------------------------------------------------------------ Aldea (vals)
{
  const ch = ['G', 'Em', 'C', 'D', 'G', 'Em', 'Am', 'D', 'C', 'D', 'Bm', 'Em', 'C', 'D', 'G', 'G'];
  Music.register('village', {
    bpm: 104,
    tracks: [
      { inst: 'lead', div: 2, notes: bars([
        'D5 - - - B4 C5', 'B4 - - - G4 -', 'E4 - G4 - C5 -', 'A4 - - - - -',
        'D5 - - - B4 D5', 'G5 - - - E5 -', 'C5 - B4 - A4 -', 'A4 - - - F#4 -',
        'E5 - - - D5 C5', 'D5 - - - A4 -', 'B4 - - - D5 -', 'E5 - - - B4 -',
        'C5 - E5 - G5 -', 'F#5 - - - E5 D5', 'D5 - - - - -', 'G4 - B4 - D5 -',
      ]) },
      { inst: 'bass', div: 2, notes: bassLine(ch, 2, 'R - - - F -') },
      { inst: 'pluck', div: 2, vol: 0.8, notes: arp(ch, 4, ['.', '.', 1, '.', 1, '.']) },
      { inst: 'pluck', div: 2, vol: 0.7, notes: arp(ch, 4, ['.', '.', 2, '.', 2, '.']) },
      { inst: 'drums', div: 2, vol: 0.6, notes: rep('x . x . x x', 16) },
    ],
  });
}

// ------------------------------------------------------------------ Bosque
{
  const ch = ['Dm', 'C', 'Bb', 'C', 'Dm', 'C', 'Bb', 'A', 'Gm', 'Dm', 'Bb', 'A'];
  Music.register('forest', {
    bpm: 84,
    tracks: [
      { inst: 'soft', div: 2, notes: bars([
        'A4 - - - D5 - E5 F5', 'E5 - - - C5 - - -', 'D5 - - - - - F5 -', 'E5 - - - G4 - - -',
        'A4 - - - D5 - E5 F5', 'G5 - - - E5 - C5 -', 'D5 - - - F5 - E5 D5', 'C#5 - - - - - - -',
        '. . . . G4 - A4 A#4', 'A4 - - - F4 - D4 -', 'F4 - - - G4 - A4 -', 'E4 - - - - - - -',
      ]) },
      { inst: 'arp', div: 4, vol: 0.9, notes: arp(ch, 3, [0, 2, 3, 2, 1, 2, 3, 4, 0, 2, 3, 2, 1, 2, 4, 3]) },
      { inst: 'bass', div: 2, notes: bassLine(ch, 2, 'R - - - - - F -') },
      { inst: 'bell', div: 2, vol: 0.6, notes: bars([
        'D6 . . . . . . .', '. . . . . . . .', 'F6 . . . . . . .', '. . . . E6 . . .',
        'D6 . . . . . . .', '. . . . . . . .', 'A5 . . . . . . .', '. . . . E6 . . .',
        '. . . . . . . .', 'D6 . . . . . . .', '. . . . . . . .', 'C#6 . . . . . . .',
      ]) },
      { inst: 'drums', div: 4, vol: 0.5, notes: rep('. . x . . . x . . . x . . x x .', 12) },
    ],
  });
}

// ------------------------------------------------------------------ Faro (mazmorra)
{
  const ch = ['Am', 'Dm', 'E', 'Am', 'F', 'Dm', 'E', 'E'];
  Music.register('dungeon', {
    bpm: 66,
    tracks: [
      { inst: 'bell', div: 2, notes: bars([
        'E5 - - - - - - -', '. . . . F5 - E5 -', 'D#5 - - - - - - -', '. . . . . . . .',
        'C5 - - - B4 - A4 -', 'D5 - - - - - F5 -', 'E5 - - - G#4 - - -', '. . . . . . . .',
      ]) },
      { inst: 'arp', div: 4, vol: 0.8, notes: arp(ch, 3, [0, '.', 2, '.', 3, '.', 2, '.', 1, '.', 2, '.', 4, '.', 2, '.']) },
      { inst: 'bass', div: 2, notes: bassLine(ch, 2, 'R - - - - - - -') },
      { inst: 'pad', div: 2, notes: bassLine(ch, 3, 'F - - - - - - -') },
      { inst: 'drums', div: 2, vol: 0.7, notes: rep('t . . . . . t .', 8) },
    ],
  });
}

// ------------------------------------------------------------------ Combate
{
  const ch = ['Em', 'C', 'D', 'B', 'Em', 'C', 'Am', 'B', 'C', 'D', 'Em', 'Em', 'C', 'D', 'B', 'B'];
  Music.register('battle', {
    bpm: 152,
    tracks: [
      { inst: 'lead', div: 2, notes: bars([
        'E5 - B4 - E5 - F#5 G5', 'E5 - - - C5 - D5 E5', 'F#5 - D5 - A4 - D5 F#5', 'D#5 - - - B4 - - -',
        'E5 - B4 - E5 - G5 A5', 'B5 - - - G5 - E5 -', 'A5 - G5 - E5 - C5 -', 'B4 - - - D#5 - F#5 -',
        'G5 - - - E5 - G5 -', 'F#5 - - - D5 - A4 -', 'B4 - - - E5 - G5 -', 'F#5 - E5 - D5 - E5 -',
        'G5 - - - A5 - G5 -', 'F#5 - - - E5 - D5 -', 'D#5 - - - F#5 - - -', 'B5 - - - - - - -',
      ]) },
      { inst: 'lead2', div: 2, vol: 0.7, notes: bars([
        'B4 - G4 - B4 - B4 B4', 'G4 - - - G4 - G4 G4', 'A4 - F#4 - F#4 - A4 A4', 'F#4 - - - D#4 - - -',
        'B4 - G4 - B4 - B4 C5', 'D5 - - - B4 - G4 -', 'E5 - C5 - C5 - A4 -', 'F#4 - - - B4 - D#5 -',
        'E5 - - - C5 - E5 -', 'D5 - - - A4 - F#4 -', 'G4 - - - B4 - E5 -', 'D5 - B4 - B4 - B4 -',
        'E5 - - - E5 - E5 -', 'D5 - - - C5 - A4 -', 'B4 - - - D#5 - - -', 'F#5 - - - - - - -',
      ]) },
      { inst: 'bass', div: 4, notes: bassLine(ch, 2, 'R . R R O . R . R . R R O . R O') },
      { inst: 'arp', div: 4, vol: 0.6, notes: arp(ch, 4, [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 4, 3, 2, 1]) },
      { inst: 'drums', div: 4, notes: rep('k . h . s . h . k k h . s . h h', 16) },
    ],
  });
}

// ------------------------------------------------------------------ Jefe
{
  const ch = ['Cm', 'Ab', 'Bb', 'G', 'Cm', 'Ab', 'Fm', 'G', 'Ab', 'Bb', 'Cm', 'Cm', 'Fm', 'G', 'Ab', 'G'];
  Music.register('boss', {
    bpm: 142,
    tracks: [
      { inst: 'lead', div: 2, notes: bars([
        'C5 - - - D#5 - G5 -', 'G#5 - - - G5 - D#5 -', 'F5 - - - D5 - A#4 -', 'B4 - - - D5 - F5 -',
        'D#5 - D5 - C5 - G4 -', 'C5 - D#5 - G#5 - G5 -', 'F5 - - - G#5 - C6 -', 'B5 - - - G5 - D5 B4',
        'C6 - - - A#5 - G#5 -', 'A#5 - - - G5 - F5 -', 'G5 - - - D#5 - C5 -', 'D5 - D#5 - F5 - G5 -',
        'G#5 - - - G5 - F5 -', 'G5 - - - F5 - D5 -', 'D#5 - - - C5 - G#4 -', 'B4 - - - - - - -',
      ]) },
      { inst: 'pad', div: 2, vol: 1.4, notes: bassLine(ch, 3, 'T - - - F - - -') },
      { inst: 'bass', div: 4, notes: bassLine(ch, 1, 'R . R R R . R R R . R R O . R .') },
      { inst: 'arp', div: 4, vol: 0.55, notes: arp(ch, 4, [0, 2, 1, 2, 0, 2, 1, 2, 3, 2, 1, 2, 4, 2, 1, 2]) },
      { inst: 'drums', div: 4, notes: rep('k . h k s . h . k . h k s . s s', 16) },
    ],
  });
}

// ------------------------------------------------------------------ Tensión (cinemáticas)
{
  const ch = ['Cm', 'Cm', 'Ab', 'G'];
  Music.register('tension', {
    bpm: 60,
    tracks: [
      { inst: 'pad', div: 2, vol: 1.6, notes: bassLine(ch, 3, 'R - - - - - - -') },
      { inst: 'pad', div: 2, vol: 1.2, notes: bassLine(ch, 3, 'F - - - - - - -') },
      { inst: 'bass', div: 2, notes: bassLine(ch, 1, 'R - - - - - - -') },
      { inst: 'drums', div: 2, notes: rep('t . t . . . . .', 4) },
      { inst: 'bell', div: 2, vol: 0.4, notes: '. . . . . . . . . . . . G5 . . . . . . . . . . . . . . . F#5 . . .' },
    ],
  });
}

// ------------------------------------------------------------------ Victoria
Music.register('fanfare', {
  bpm: 132, loop: false,
  tracks: [
    { inst: 'lead', div: 4, notes: 'G4 . C5 . E5 . G5 - - - E5 . G5 - - - C6 - - - - - - - - - - - . . . .' },
    { inst: 'lead2', div: 4, notes: 'E4 . G4 . C5 . E5 - - - C5 . E5 - - - G5 - - - - - - - - - - - . . . .' },
    { inst: 'bass', div: 4, notes: 'C3 - - - - - - - G2 - - - - - - - C3 - - - - - - - - - - - . . . .' },
    { inst: 'drums', div: 4, notes: 'k . . . . . . . s . . . s . s . k . . . . . . . . . . . . . . .' },
  ],
});
{
  const ch = ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'C'];
  Music.register('victory', {
    bpm: 120,
    tracks: [
      { inst: 'lead', div: 2, notes: bars([
        'E5 - G5 - C6 - G5 -', 'A5 - - - F5 - - -', 'G5 - F5 - E5 - D5 -', 'E5 - - - C5 - - -',
        'A5 - G5 - E5 - C5 -', 'F5 - A5 - C6 - A5 -', 'G5 - - - B5 - D6 -', 'C6 - - - - - - -',
      ]) },
      { inst: 'pluck', div: 4, notes: arp(ch, 4, [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 3, 2, 1, 2]) },
      { inst: 'bass', div: 2, notes: bassLine(ch, 2, 'R . F . R . F .') },
      { inst: 'drums', div: 4, vol: 0.7, notes: rep('k . h . s . h . k . h k s . h .', 8) },
    ],
  });
}

// ------------------------------------------------------------------ Amanecer (final)
{
  const ch = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'];
  Music.register('dawn', {
    bpm: 84,
    tracks: [
      { inst: 'lead', div: 2, notes: bars([
        'E5 - - - D5 C5 D5 E5', 'D5 - - - B4 - G4 -', 'C5 - - - E5 - A5 G5', 'F5 - - - - - A4 C5',
        'E5 - - - D5 C5 D5 E5', 'G5 - - - - - F5 E5', 'F5 - - - E5 - D5 -', 'C5 - - - - - - -',
        'A4 - C5 - F5 - E5 D5', 'D5 - - - G5 - F5 E5', 'E5 - - - B4 - E5 G5', 'A5 - - - - - G5 A5',
        'C6 - - - A5 - F5 A5', 'G5 - - - D5 - B4 D5', 'C5 - - - E5 - G5 -', 'C6 - - - - - - -',
      ]) },
      { inst: 'arp', div: 4, notes: arp(ch, 4, [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3]) },
      { inst: 'bass', div: 2, notes: bassLine(ch, 2, 'R - - - F - O -') },
      { inst: 'pad', div: 2, notes: bassLine(ch, 3, 'T - - - - - - -') },
      { inst: 'drums', div: 4, vol: 0.5, notes: rep('k . . . x . . . s . . . x . x .', 16) },
    ],
  });
}

// ------------------------------------------------------------------ Montaña (Paso de Escarcha)
{
  const ch = ['Dm', 'C', 'Bb', 'C', 'Dm', 'F', 'G', 'A', 'Dm', 'C', 'Bb', 'F', 'Gm', 'Dm', 'Bb', 'A'];
  Music.register('mountain', {
    bpm: 92,
    tracks: [
      { inst: 'soft', div: 2, notes: bars([
        'D5 - - - E5 F5 E5 D5', 'C5 - - - - - E5 G5', 'F5 - - - D5 - Bb4 D5', 'E5 - - - - - - -',
        'A5 - - - G5 F5 E5 F5', 'C5 - - - - - F5 A5', 'B5 - - - A5 - G5 -', 'A5 - - - C#5 - E5 -',
        'D5 - F5 - A5 - G5 F5', 'E5 - - - C5 - E5 G5', 'F5 - - - D5 - F5 D5', 'C5 - - - - - A4 C5',
        'D5 - - - Bb4 - D5 G5', 'F5 - - - A4 - D5 F5', 'F5 - - - D5 - Bb4 -', 'A4 - - - - - - -',
      ]) },
      { inst: 'arp', div: 4, vol: 0.7, notes: arp(ch, 3, [0, 2, 3, 4, 3, 2, 1, 2, 0, 2, 3, 4, 5, 4, 3, 2]) },
      { inst: 'bass', div: 2, notes: bassLine(ch, 2, 'R - - - F - - -') },
      { inst: 'pad', div: 2, vol: 0.9, notes: bassLine(ch, 3, 'T - - - - - - -') },
      { inst: 'bell', div: 2, vol: 0.35, notes: rep('. . . . . . . . . . . . . . . . . . . . . . . . A5 . . . . . . .', 4) },
      { inst: 'drums', div: 2, vol: 0.45, notes: rep('t . . . . . t . . . . . . . . .', 8) },
    ],
  });
}

// ------------------------------------------------------------------ Ruinas de Ostrael
{
  const ch = ['Em', 'C', 'Am', 'B', 'Em', 'F', 'Dm', 'E', 'Am', 'F', 'Em', 'C', 'Am', 'F', 'B', 'B'];
  Music.register('ruins', {
    bpm: 70,
    tracks: [
      { inst: 'bell', div: 2, notes: bars([
        'B4 - - - G4 - E4 -', 'E5 - - - - - D5 C5', 'C5 - - - A4 - - -', 'B4 - - - D#5 - F#5 -',
        'G5 - - - F#5 E5 D5 E5', 'F5 - - - - - A4 C5', 'D5 - - - F5 - A5 -', 'G#5 - - - - - - -',
        'A5 - - - E5 - C5 -', 'F5 - - - - - A5 G5', 'E5 - - - G5 - B5 -', 'C6 - - - B5 - G5 -',
        'A5 - - - - - E5 -', 'F5 - - - A5 - C6 -', 'B5 - - - A5 - F#5 -', 'D#5 - - - B4 - - -',
      ]) },
      { inst: 'arp', div: 4, vol: 0.6, notes: arp(ch, 3, [0, '.', 2, '.', 3, '.', 4, '.', 3, '.', 2, '.', 1, '.', 2, '.']) },
      { inst: 'pad', div: 2, vol: 1.2, notes: bassLine(ch, 3, 'R - - - - - - -') },
      { inst: 'pad', div: 2, vol: 0.8, notes: bassLine(ch, 3, 'F - - - - - - -') },
      { inst: 'bass', div: 2, notes: bassLine(ch, 1, 'R - - - - - O -') },
      { inst: 'drums', div: 2, vol: 0.5, notes: rep('t . . . . . . . . . . . t . . .', 8) },
    ],
  });
}

// ------------------------------------------------------------------ Sendero de Piedragris
{
  const ch = ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D', 'Em', 'Bm', 'C', 'G', 'Am', 'D', 'G', 'G'];
  Music.register('pilgrim', {
    bpm: 96,
    tracks: [
      { inst: 'soft', div: 2, notes: bars([
        'D5 - - - B4 - G4 -', 'A4 - - - F#4 - D4 -', 'E4 - G4 - B4 - E5 -', 'E5 - - - D5 - C5 -',
        'B4 - - - D5 - G5 -', 'F#5 - - - E5 - D5 -', 'E5 - D5 - C5 - B4 -', 'A4 - - - - - - -',
        'G4 - B4 - E5 - - -', 'D5 - - - F#4 - B4 -', 'C5 - - - E5 - G5 -', 'D5 - - - B4 - G4 -',
        'A4 - C5 - E5 - D5 C5', 'B4 - - - A4 - F#4 -', 'G4 - - - - - - -', '. . . . D5 - - -',
      ]) },
      { inst: 'pluck', div: 2, vol: 0.75, notes: arp(ch, 3, [0, '.', 2, '.', 3, '.', 2, '.']) },
      { inst: 'bass', div: 2, notes: bassLine(ch, 2, 'R - - - F - R -') },
      { inst: 'pad', div: 2, vol: 0.7, notes: bassLine(ch, 3, 'T - - - - - - -') },
      { inst: 'drums', div: 2, vol: 0.4, notes: rep('t . . . x . . .', 16) },
    ],
  });
}

// ------------------------------------------------------------------ Monasterio de Piedragris (canto en quintas)
{
  const ch = ['Dm', 'C', 'Dm', 'Am', 'F', 'C', 'Dm', 'Dm'];
  Music.register('monastery', {
    bpm: 64,
    tracks: [
      { inst: 'soft', div: 2, notes: bars([
        'D4 - - - F4 - G4 -', 'A4 - - - G4 - E4 -', 'F4 - - - E4 - D4 -', 'C4 - - - E4 - - -',
        'F4 - - - A4 - C5 -', 'G4 - - - E4 - C4 -', 'D4 - - - E4 - F4 E4', 'D4 - - - - - - -',
      ]) },
      { inst: 'soft', div: 2, vol: 0.5, notes: bars([
        'A4 - - - C5 - D5 -', 'E5 - - - D5 - B4 -', 'C5 - - - B4 - A4 -', 'G4 - - - B4 - - -',
        'C5 - - - E5 - G5 -', 'D5 - - - B4 - G4 -', 'A4 - - - B4 - C5 B4', 'A4 - - - - - - -',
      ]) },
      { inst: 'pad', div: 2, vol: 1.3, notes: bassLine(ch, 3, 'R - - - - - - -') },
      { inst: 'pad', div: 2, vol: 0.9, notes: bassLine(ch, 3, 'F - - - - - - -') },
      { inst: 'bass', div: 2, notes: bassLine(ch, 1, 'R - - - - - - -') },
      { inst: 'bell', div: 2, vol: 0.35, notes: bars(['D6 . . . . . . .', '. . . . . . . .', '. . . . A5 . . .', '. . . . . . . .', 'C6 . . . . . . .', '. . . . . . . .', '. . . . A5 . . .', 'D6 . . . . . . .']) },
    ],
  });
}

// ------------------------------------------------------------------ Archivo prohibido
{
  const ch = ['Em', 'Em', 'C', 'C', 'Am', 'B', 'Em', 'B'];
  Music.register('archive', {
    bpm: 72,
    tracks: [
      { inst: 'bell', div: 2, notes: bars([
        'B4 - - - . . E5 -', 'G5 - F#5 - E5 - . .', 'E5 - - - . . G5 -', 'C6 - B5 - G5 - . .',
        'A5 - - - E5 - C5 -', 'D#5 - - - F#5 - B5 -', 'G5 - F#5 - E5 - B4 -', 'D#5 - - - - - - -',
      ]) },
      { inst: 'arp', div: 4, vol: 0.55, notes: arp(ch, 3, [0, '.', 2, '.', 1, '.', 2, '.', 3, '.', 2, '.', 1, '.', 2, '.']) },
      { inst: 'pad', div: 2, vol: 1.1, notes: bassLine(ch, 3, 'R - - - - - - -') },
      { inst: 'bass', div: 2, notes: bassLine(ch, 1, 'R - - - - - F -') },
      { inst: 'drums', div: 4, vol: 0.45, notes: rep('t . . . . . . . . . t . . . . .', 8) },
    ],
  });
}

// ------------------------------------------------------------------ Lamento (revelaciones)
{
  const ch = ['Am', 'F', 'C', 'G', 'Am', 'F', 'E', 'E'];
  Music.register('sorrow', {
    bpm: 58,
    tracks: [
      { inst: 'soft', div: 2, notes: bars([
        'E5 - - - D5 - C5 -', 'A4 - - - - - C5 -', 'G4 - - - E4 - G4 -', 'D5 - - - - - - -',
        'C5 - - - B4 - A4 -', 'F5 - - - E5 - D5 -', 'B4 - - - C5 - D5 -', 'G#4 - - - - - - -',
      ]) },
      { inst: 'arp', div: 4, vol: 0.5, notes: arp(ch, 3, [0, '.', 1, '.', 2, '.', 1, '.', 3, '.', 2, '.', 1, '.', 2, '.']) },
      { inst: 'pad', div: 2, vol: 1.2, notes: bassLine(ch, 3, 'T - - - - - - -') },
      { inst: 'bass', div: 2, notes: bassLine(ch, 1, 'R - - - - - - -') },
    ],
  });
}

// ------------------------------------------------------------------ Jingles
Music.register('gameover', {
  bpm: 60, loop: false,
  tracks: [
    { inst: 'soft', div: 2, notes: 'A4 - - - C5 - B4 A4 F4 - - - - - - - D4 - F4 - A4 - G4 F4 E4 - - - - - - - - -' },
    { inst: 'bass', div: 2, notes: 'A2 - - - - - - - F2 - - - - - - - D2 - - - - - - - E2 - - - - - - - - -' },
    { inst: 'pad', div: 2, notes: 'C4 - - - - - - - A3 - - - - - - - F3 - - - - - - - G#3 - - - - - - - - -' },
  ],
});
Music.register('rest', {
  bpm: 100, loop: false,
  tracks: [
    { inst: 'lead', div: 4, notes: 'C5 . E5 . G5 . C6 - - - G5 . A5 . B5 . C6 - - - - - - - . . . .' },
    { inst: 'bass', div: 4, notes: 'C3 - - - - - - - - - - - G2 - - - C3 - - - - - - - . . . .' },
  ],
});
Music.register('join', {
  bpm: 120, loop: false,
  tracks: [
    { inst: 'lead', div: 4, notes: 'D5 . F#5 . A5 . D6 - - - A5 . D6 - - - - - . .' },
    { inst: 'lead2', div: 4, notes: 'A4 . D5 . F#5 . A5 - - - F#5 . A5 - - - - - . .' },
    { inst: 'bass', div: 4, notes: 'D3 - - - - - - - A2 - - - D3 - - - - - . .' },
  ],
});
