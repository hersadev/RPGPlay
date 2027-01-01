// Sprites con acabado de 16 bits. Personajes (16x24) compuestos por capas de letras
// (cabeza + cuerpo + piernas) y pintados con rampas, volumen y contorno selectivo;
// enemigos esculpidos por capas con el mismo sistema de luz.
import { makeCanvas, ctx2d, flipH, silhouette, ramp, mix, hex, sculpt, toneField, quantize } from '../engine/gfx.js';

const K = '#1a1222';

// ------------------------------------------------------------------ Cabezas (desde la fila 0)
// Proporciones de 16 bits: la cabeza ocupa ~11 filas de 24 y el cuerpo el resto.
// Letras: k contorno · h/H/l pelo · s/S piel · i/e ojo (iris/pupila) · a/A acento · g oro · m/M metal · w barba.
const HEADS = {
  spiky: {
    down: [
      '......k..k......',
      '....kkhkkhkk....',
      '...khllhhlhhk...',
      '..khlhhhhhhlhk..',
      '.khhlhhhhhhhhHk.',
      '.kHhhhHhhhHhhHk.',
      '.kHhsHssHssHhHk.',
      '.kHssissssissHk.',
      '.kHSsessssesSHk.',
      '..kSssssssssSk..',
      '...kkSssssSkk...',
    ],
    side: [
      '.......k..k.....',
      '.....kkhkkhkk...',
      '....khllhhlhhk..',
      '...khlhhhhhhlhk.',
      '..khhlhhhhhhhhk.',
      '..kHhhhhhhhhhHk.',
      '.kshHhhhhhhhHHk.',
      '.ksisshhhhhhHHk.',
      '.ksesSshhhhHHk..',
      'kSsssssShhHHk...',
      '.kkSsssSkkkk....',
    ],
    up: [
      '......k..k......',
      '....kkhkkhkk....',
      '...khllhhlhhk...',
      '..khlhhhhhhlhk..',
      '.khhlhhhhhhhhHk.',
      '.kHhhhhhhhhhhHk.',
      '.kHhhhhhhhhhhHk.',
      '.kHHhhhhhhhhHHk.',
      '.kHHhHhhhhHhHHk.',
      '..kHHHhHHhHHHk..',
      '...kkSssssSkk...',
    ],
  },
  witch: {
    down: [
      '........kk......',
      '.......kaAk.....',
      '......kaaAk.....',
      '.....kaaaaAk....',
      '....kaaaaaaAk...',
      '...kggggggggAk..',
      'kkaaaaaaaaaaaaAk',
      '.kkHhhhhhhhhHkk.',
      '.khHssssssssHhk.',
      '.khssissssisshk.',
      '.khssessssesshk.',
      '.khhSssssssShhk.',
      '.khkkkSssSkkkhk.',
    ],
    side: [
      '..........kk....',
      '.........kaAk...',
      '........kaaAk...',
      '.......kaaaaAk..',
      '......kaaaaaAk..',
      '....kggggggggAk.',
      'kaaaaaaaaaaaaaAk',
      '.kkHhhhhhhhhhkk.',
      '.ksHhhhhhhHhhhk.',
      '.ksisshhhhHhhhk.',
      '.ksesSshhhHhhhk.',
      'kSssssShhhHhhhk.',
      '.kkSssShhhHhhk..',
      '.....khhhhHhk...',
      '......khhHhk....',
      '.......kkkk.....',
    ],
    up: [
      '......kk........',
      '.....kAak.......',
      '.....kAaak......',
      '....kAaaaak.....',
      '...kAaaaaaak....',
      '..kAggggggggk...',
      'kAaaaaaaaaaaaaak',
      '.kkhhhhhhhhhhkk.',
      '.khhhhhhhhhhhhk.',
      '.khhhHhhhhHhhhk.',
      '.khhhHhhhhHhhhk.',
      '.khhhhHhhHhhhhk.',
      '.kHhhhHhhHhhhHk.',
      '..kHhhhHHhhhHk..',
      '...kkHhhhhHkk...',
      '.....kkkkkk.....',
    ],
  },
  monk: {
    down: [
      '.....kkkkkk.....',
      '...kksssssskk...',
      '..kssssssssssk..',
      '.kssssssssssssk.',
      '.kssssssssssssk.',
      '.kSsHHHssHHHsSk.',
      '.kSssissssissSk.',
      '.kSssessssessSk.',
      '.kShhhsSSshhhSk.',
      '.khhhhhhhhhhhhk.',
      '..khhhhkkhhhhk..',
      '...khhhhhhhhk...',
      '....kkhhhhkk....',
    ],
    side: [
      '....kkkkkk......',
      '..kksssssskk....',
      '.kssssssssssk...',
      '.ksssssssssssk..',
      '.ksssssssssSSk..',
      '.kHHHssssssSSk..',
      '.ksisssssSsSSk..',
      '.kseSssssSsSSk..',
      'khhhhssssSSSk...',
      '.khhhhhhSSSk....',
      '.khhhhhhhSk.....',
      '..khhhhhhk......',
      '...kkkkkk.......',
    ],
    up: [
      '.....kkkkkk.....',
      '...kksssssskk...',
      '..kssssssssssk..',
      '.kssssssssssssk.',
      '.kssssssssssssk.',
      '.kSssssssssssSk.',
      '.kSssssssssssSk.',
      '.kSSssssssssSSk.',
      '.khSssssssssShk.',
      '.khhSssssssShhk.',
      '..khhSSSSSShhk..',
      '...khhhhhhhhk...',
      '....kkkkkkkk....',
    ],
  },
  long: {
    down: [
      '.....kkkkkk.....',
      '...kkhhhhhhkk...',
      '..khhllhhhhhhk..',
      '.khlhhhhhhhhhhk.',
      '.khhhhhhhhhhhHk.',
      '.khhhHhhhhHhhHk.',
      '.khhsssHHsssHhk.',
      '.khssissssisshk.',
      '.khssessssesshk.',
      '.khhSssssssShhk.',
      '.khhkSssssSkhhk.',
      '.khhk.kkkk.khhk.',
      '..kk........kk..',
    ],
    side: [
      '.....kkkkk......',
      '...kkhhhhhkk....',
      '..khllhhhhhhk...',
      '.khlhhhhhhhhhk..',
      '.khhhhhhhhhhhhk.',
      '.kshhhhhhhHhhhk.',
      '.ksshhhhhhHhhhk.',
      '.ksisshhhHhhhhk.',
      '.ksesSshhHhhhhk.',
      'kSssssShhHhhhhk.',
      '.kkSssShhHhhhhk.',
      '....kkkhhHhhhk..',
      '......khhhhhk...',
      '.......kkkkk....',
    ],
    up: [
      '.....kkkkkk.....',
      '...kkhhhhhhkk...',
      '..khhllhhhhhhk..',
      '.khlhhhhhhhhhhk.',
      '.khhhhhhhhhhhHk.',
      '.khhhhhhhhhhhHk.',
      '.khhhHhhhhHhhHk.',
      '.khhhHhhhhHhhHk.',
      '.khhhhHhhHhhhHk.',
      '.kHhhhHhhHhhhHk.',
      '.kHhhhhHHhhhhHk.',
      '.kHHhhhhhhhhHHk.',
      '..kkHHHHHHHHkk..',
    ],
  },
  elder: {
    down: [
      '.....kkkkkk.....',
      '...kksssssskk...',
      '..kssssssssssk..',
      '.khssssssssssHk.',
      '.khhssssssssHHk.',
      '.khhwwwsswwwhHk.',
      '.khssissssissHk.',
      '.khssessssessHk.',
      '..kssswSSwsssk..',
      '..kswwwwwwwwsk..',
      '..kSwwwkkwwwSk..',
      '...kwwwwwwwwk...',
      '....kkwwwwkk....',
    ],
    side: [
      '....kkkkkk......',
      '..kksssssskk....',
      '.kssssssssssk...',
      '.ksssssssssshk..',
      '.ksssssssshhhhk.',
      '.kwwssssshhhhHk.',
      '.ksissssShhhhHk.',
      '.ksesssSShhhHk..',
      'kssssssSshhHk...',
      '.kwwwwwssShk....',
      '.kwwwwwwsSk.....',
      '..kwwwwwwk......',
      '...kkkkkk.......',
    ],
    up: [
      '.....kkkkkk.....',
      '...kksssssskk...',
      '..kssssssssssk..',
      '.khssssssssssHk.',
      '.khhssssssssHHk.',
      '.khhhssssssHHHk.',
      '.khhhhSSSShhhHk.',
      '.khhhhhhhhhhhHk.',
      '..khhhhhhhhhHk..',
      '..kHhhhhhhhhHk..',
      '...kHHHHHHHHk...',
      '....kkSSSSkk....',
    ],
  },
  bun: {
    down: [
      '......kkkk......',
      '.....khllhk.....',
      '....kkhhhhkk....',
      '..kkhhhhhhhhkk..',
      '.khhllhhhhhhhhk.',
      '.khlhhhhhhhhhHk.',
      '.khhhHHhhHHhhHk.',
      '.khHssssssssHHk.',
      '.kHssissssissHk.',
      '.kHssessssessHk.',
      '..kSssssssssSk..',
      '...kkSssssSkk...',
    ],
    side: [
      '..........kkk...',
      '.........khlhk..',
      '....kkkkkkhhhk..',
      '..kkhhhhhhkhk...',
      '.khhllhhhhhhhk..',
      '.khlhhhhhhhhhhk.',
      '.kshhhhhhhHhhhk.',
      '.ksshhhhhhHhhhk.',
      '.ksisshhhHhhhHk.',
      '.ksesSshhHhhhk..',
      'kSssssSShhhhk...',
      '.kkSssSkkkkk....',
    ],
    up: [
      '......kkkk......',
      '.....khllhk.....',
      '....kkhhhhkk....',
      '..kkhhhhhhhhkk..',
      '.khhllhhhhhhhhk.',
      '.khlhhhhhhhhhHk.',
      '.khhhhhhhhhhhHk.',
      '.khhhhhhhhhhhHk.',
      '.kHhhhHhhHhhhHk.',
      '.kHHhhhhhhhhHHk.',
      '..kHHHhhhhHHHk..',
      '...kkSssssSkk...',
    ],
  },
  helm: {
    down: [
      '.......kk.......',
      '......kaAk......',
      '....kkmmmmkk....',
      '...kmllmmmmMk...',
      '..kmlmmmmmmmMk..',
      '..kmmmmmmmmmMk..',
      '.kMMMMMMMMMMMMk.',
      '.kMssssssssssMk.',
      '.kMssissssissMk.',
      '..kssessssessk..',
      '..kSssssssssSk..',
      '...kkSssssSkk...',
    ],
    side: [
      '......kk........',
      '.....kaAk.......',
      '...kkmmmmkk.....',
      '..kmllmmmmmk....',
      '.kmlmmmmmmmMk...',
      '.kmmmmmmmmmmMk..',
      'kMMMMMMMMMMMMMk.',
      '.kssMmmmmmmmMk..',
      '.ksisMmmmmmMk...',
      '.ksesSMmmmMk....',
      'kSssssSMMMk.....',
      '.kkSssSkkk......',
    ],
    up: [
      '.......kk.......',
      '......kAak......',
      '....kkmmmmkk....',
      '...kmmmmmmmmk...',
      '..kmlmmmmmmmMk..',
      '..kmmmmmmmmmMk..',
      '.kMMMMMMMMMMMMk.',
      '.kMmmmmmmmmmmMk.',
      '.kMmmmmmmmmmmMk.',
      '..kMmmmmmmmmMk..',
      '..kMMMMMMMMMMk..',
      '...kkSssssSkk...',
    ],
  },
  // coleta con pañuelo (a = pañuelo)
  tail: {
    down: [
      '.....kkkkkk.....',
      '...kkhhhhhhkk...',
      '..khhllhhhhhhk..',
      '.khlhhhhhhhhhhk.',
      '.kaaaaaaaaaaaak.',
      '.khhhhhhhhhhhHk.',
      '.kHsHssssssHsHk.',
      '.kHssissssissHk.',
      '.kHSsessssesSHk.',
      '..kSssssssssSk..',
      '...kkSssssSkk...',
    ],
    side: [
      '.....kkkkkk.....',
      '...kkhhhhhhkk...',
      '..khllhhhhhhhk..',
      '.khlhhhhhhhhhhk.',
      '.kaaaaaaaaaaaakk',
      '.kshhhhhhhhHkhhk',
      '.ksisshhhhHk.khk',
      '.ksesSshhHk..khk',
      'kSsssssShHk..kHk',
      '.kkSsssSkk...kk.',
      '....kkkk........',
    ],
    up: [
      '.....kkkkkk.....',
      '...kkhhhhhhkk...',
      '..khhllhhhhhhk..',
      '.khlhhhhhhhhhhk.',
      '.kaaaaaaaaaaaak.',
      '.khhhhhhhhhhhHk.',
      '.kHhhhhhhhhhhHk.',
      '.kHHhhhhhhhhHHk.',
      '.kHHhhhhhhhHHHk.',
      '..kHHHhhhHHHHk..',
      '...kkkhhhkkk....',
      '.....khhhk......',
      '.....kHHHk......',
      '......kkk.......',
    ],
  },
  // capucha cerrada: el rostro queda en sombra (a = paño de la capucha)
  hood: {
    down: [
      '.....kkkkkk.....',
      '...kkaaaaaakk...',
      '..kaaaaaaaaaak..',
      '.kaaaaaaaaaaaAk.',
      '.kaaAkkkkkkAaAk.',
      '.kaAkSSSSSSkAAk.',
      '.kaAkSeSSeSkAAk.',
      '.kaAkSSSSSSkAAk.',
      '.kaAAkSSSSkAAAk.',
      '..kaAAkkkkAAAk..',
      '...kkaaaaaakk...',
    ],
    side: [
      '......kkkkkk....',
      '....kkaaaaaakk..',
      '...kaaaaaaaaaak.',
      '..kaaaaaaaaaaAk.',
      '.kkkkkaaaaaaaAk.',
      '.kSSSkAaaaaaAAk.',
      '.keSSkAaaaaaAAk.',
      '.kSSSkAaaaaAAAk.',
      '..kSkAAaaaaAAk..',
      '...kAAAaaaAAk...',
      '....kkkkkkkk....',
    ],
    up: [
      '.....kkkkkk.....',
      '...kkaaaaaakk...',
      '..kaaaaaaaaaak..',
      '.kaaaaaaaaaaaAk.',
      '.kaaaaaaaaaaaAk.',
      '.kaaaaaaaaaaAAk.',
      '.kAaaaaaaaaaAAk.',
      '.kAAaaaaaaaAAAk.',
      '.kAAAaaaaaAAAAk.',
      '..kAAAAaaAAAAk..',
      '...kkAAAAAAkk...',
    ],
  },
};

// ------------------------------------------------------------------ Cuerpos (desde la fila 10)
const BODIES = {
  tunic: {
    down: [
      '.....kaaaak.....',
      '...kkAaaaaAkk...',
      '..kcckAaaAkcck..',
      '.kcckccAAcckcck.',
      '.kcckcccccckcck.',
      '.kcckcccccckcck.',
      '.ksSkAAggAAksSk.',
      '..kkkcccccckkk..',
      '....kCccccCk....',
    ],
    up: [
      '.....kaaaak.....',
      '...kkaaaaaakk...',
      '..kcckaaaakcck..',
      '.kcckcccccckcck.',
      '.kcckcccccckcck.',
      '.kcckcccccckcck.',
      '.ksSkAAAAAAksSk.',
      '..kkkcccccckkk..',
      '....kCccccCk....',
    ],
    side: [
      '......kaaak.....',
      '.....kAaaaAk....',
      '....kcAaaAcck...',
      '....kcckcccck...',
      '....kcckcccck...',
      '....kcckcccck...',
      '....ksSkAAAAk...',
      '....kcccccccck..',
      '.....kCcccccCk..',
    ],
    attack: [
      '......kaaak.....',
      '.....kAaaaAk....',
      '.kkkkcAaaAcck...',
      'kSsccccccccck...',
      '.kkkkcccccccck..',
      '....kcccccccck..',
      '....kAAAAAAAAk..',
      '....kcccccccck..',
      '.....kCcccccCk..',
    ],
  },
  heavy: {
    down: [
      '..kkcccccccckk..',
      '.kcccaccccaccck.',
      'kccckcaccackccck',
      'kccckccaacckccck',
      'kccckcaccackccck',
      'kssSkggggggkSssk',
      '.kkkcccccccckkk.',
      '...kcccccccck...',
      '...kCccccccCk...',
    ],
    up: [
      '..kkcccccccckk..',
      '.kccccaccacccck.',
      'kccckcaaaackccck',
      'kccckccaacckccck',
      'kccckcaccackccck',
      'kssSkggggggkSssk',
      '.kkkcccccccckkk.',
      '...kcccccccck...',
      '...kCccccccCk...',
    ],
    side: [
      '.....kkcccckk...',
      '....kcccacccck..',
      '...kccckcacccck.',
      '...kccckccaccck.',
      '...kccckcccacck.',
      '...kssSkggggggk.',
      '....kcccccccck..',
      '....kcccccccck..',
      '....kCcccccCk...',
    ],
    attack: [
      '.....kkcccckk...',
      '....kcccacccck..',
      '.kkkkccccacccck.',
      'kSsscccccaccck..',
      '.kkkkcccccacck..',
      '...kgggggggggk..',
      '....kcccccccck..',
      '....kcccccccck..',
      '....kCcccccCk...',
    ],
  },
};

// Túnica larga: de la fila 10 a la 22; los pies van en la 23.
const ROBE = {
  down: [
    '......kggk......',
    '...kkccggcckk...',
    '..kcckcggckcck..',
    '.kcckccggcckcck.',
    '.kcckccggcckcck.',
    '.ksSkAAAAAAksSk.',
    '..kkcccggccckk..',
    '...kcccggccck...',
    '...kcccggccck...',
    '..kccccggcccck..',
    '..kccccggcccck..',
    '.kcccccggccccck.',
    '.kggggggggggggk.',
  ],
  up: [
    '......kcck......',
    '...kkcccccckk...',
    '..kcckcccckcck..',
    '.kcckcccccckcck.',
    '.kcckcccccckcck.',
    '.ksSkAAAAAAksSk.',
    '..kkcccccccckk..',
    '...kcccccccck...',
    '...kcccccccck...',
    '..kcccccccccck..',
    '..kcccccccccck..',
    '.kcccccccccccck.',
    '.kggggggggggggk.',
  ],
  side: [
    '......kggk......',
    '.....kcggcck....',
    '....kccgcccck...',
    '....kcckcccck...',
    '....kcckcccck...',
    '....ksSkAAAAk...',
    '....kcccgcccck..',
    '....kcccgcccck..',
    '...kccccgcccck..',
    '...kccccgccccck.',
    '..kcccccgccccck.',
    '..kcccccgcccccck',
    '..kggggggggggggk',
  ],
  attack: [
    '......kggk......',
    '.....kcggcck....',
    '.kkkkccgcccck...',
    'kSsccccgcccck...',
    '.kkkkccgcccck...',
    '....kAAAAAAAk...',
    '....kcccgcccck..',
    '....kcccgcccck..',
    '...kccccgcccck..',
    '...kccccgccccck.',
    '..kcccccgccccck.',
    '..kcccccgcccccck',
    '..kggggggggggggk',
  ],
  feet: {
    down: ['...kbbk..kbbk...', '...kbbk...kk....', '....kk...kbbk...'],
    up: ['...kbbk..kbbk...', '...kbbk...kk....', '....kk...kbbk...'],
    side: ['....kbbbbbk.....', '..kbbbk..kbbk...', '....kbbbkbk.....'],
  },
};

// ------------------------------------------------------------------ Piernas (desde la fila 18)
const LEGS = {
  down: [
    ['....kppppppk....', '....kppkkppk....', '....kppkkppk....', '....kPpkkpPk....', '...kbbbkkbbbk...', '...kkkkkkkkkk...'],
    ['....kppppppk....', '....kppkkppk....', '....kppkkppk....', '...kbbbkkPpk....', '...kkkkkkbbbk...', '.........kkkk...'],
    ['....kppppppk....', '....kppkkppk....', '....kppkkppk....', '....kpPkkbbbk...', '...kbbbkkkkkk...', '...kkkk.........'],
  ],
  side: [
    ['.....kppppk.....', '.....kppppk.....', '.....kppppk.....', '.....kPppPk.....', '....kbbbbbk.....', '....kkkkkkk.....'],
    ['.....kppppk.....', '....kppkpppk....', '...kppk.kppk....', '..kPpk...kPpk...', '.kbbbk...kbbbk..', '.kkkkk...kkkkk..'],
    ['.....kppppk.....', '.....kpppk......', '.....kpppk......', '.....kPpPk......', '....kbbbbk......', '....kkkkkk......'],
  ],
};

// ------------------------------------------------------------------ Apariencias
// Colores base comunes; cada aspecto los sobrescribe. Las sombras y luces salen de la rampa.
const SKIN = { s: '#f3c7a0', g: '#e2b04a', w: '#f4f2f6', p: '#3f3a4f', b: '#4a3020', a: '#8a6a4a' };

export const LOOKS = {
  aren: { head: 'spiky', body: 'tunic', pal: { h: '#b4562e', H: '#7d3420', l: '#e08a4c', c: '#2f6f7a', C: '#1f4a55', a: '#f09a3a', A: '#b8641e', p: '#4a3b5c', b: '#6b4426' } },
  mirel: { head: 'witch', body: 'robe', pal: { h: '#4b2f6b', H: '#2e1b47', l: '#7552a0', a: '#7a2438', A: '#4d1424', g: '#e2b04a', c: '#b23a3a', C: '#7a2430', b: '#4a2c1c' } },
  bram: { head: 'monk', body: 'heavy', pal: { h: '#6b4a2e', H: '#4a3020', c: '#7d7f8f', C: '#545668', a: '#7a5232', g: '#d9b36a', p: '#4d4a44', b: '#3d2c22' } },
  nara: { head: 'bun', body: 'robe', pal: { h: '#c9c6cf', H: '#8f8a99', l: '#f0eef5', c: '#6c7d4e', C: '#4a5836', g: '#d8c9a0', A: '#8a6a4a', a: '#8a6a4a', b: '#3d2c22' } },
  teodoro: { head: 'elder', body: 'tunic', pal: { h: '#e7e4ea', H: '#a9a4b2', w: '#f4f2f6', c: '#34507a', C: '#223656', a: '#d8c9a0', A: '#a59673', p: '#3f3a4f', b: '#4a3020' } },
  guard: { head: 'helm', body: 'tunic', pal: { m: '#a9b0bd', M: '#6b7280', l: '#e3e8ef', a: '#b33a3a', A: '#7a2626', c: '#5b4a8a', C: '#3d3263', p: '#3b3548', b: '#3a2a20' } },
  villager: { head: 'spiky', body: 'tunic', pal: { h: '#4a3426', H: '#2e2018', l: '#6e4e38', c: '#8a6d3b', C: '#5d4826', a: '#d9c9a5', A: '#a8966f', p: '#3f4a5c', b: '#4a3020' } },
  woman: { head: 'long', body: 'robe', pal: { h: '#d9a441', H: '#a3742a', l: '#f2cc6e', c: '#3f7a6a', C: '#2a5448', g: '#e8dcc0', a: '#e8dcc0', A: '#b5a88a', b: '#4a2c1c' } },
  merchant: { head: 'bun', body: 'tunic', pal: { h: '#6b3a24', H: '#45241a', l: '#8f5338', c: '#9a4a2a', C: '#6b2f1a', a: '#e8d9a6', A: '#b0a070', p: '#3a3046', b: '#3d2c22' } },
  innkeeper: { head: 'long', body: 'robe', pal: { h: '#8a3a2a', H: '#5d2418', l: '#b2583e', c: '#5d6fa8', C: '#3e4c7d', g: '#f0e6d0', a: '#f0e6d0', A: '#bfb49b', b: '#4a2c1c' } },
  fisher: { head: 'elder', body: 'tunic', pal: { h: '#bfb8a8', H: '#857f72', w: '#e6e0d2', c: '#4a6b7d', C: '#2f4755', a: '#c9a86b', A: '#8f7547', p: '#3b3548', b: '#2e2a26' } },
  kid: { head: 'spiky', body: 'tunic', pal: { h: '#e0c05a', H: '#a8862e', l: '#fff0a0', c: '#b5524a', C: '#7d3530', a: '#f2e2c0', A: '#c4b08a', p: '#46516b', b: '#4a3020' } },
  gil: { head: 'monk', body: 'tunic', pal: { h: '#3a2a20', H: '#241810', c: '#5d7a3a', C: '#3e5426', a: '#c9a86b', A: '#8f7547', p: '#3f3a2f', b: '#2e2a26' } },
  yara: { head: 'tail', body: 'tunic', pal: { h: '#2e2a3e', H: '#1c1a28', l: '#4e4a66', s: '#d9a47a', i: '#3a8a5a', a: '#c23a3a', A: '#7a2424', c: '#5a6a3a', C: '#3a4a26', g: '#c9a86b', p: '#3a3040', b: '#3a2a20' } },
  hooded: { head: 'hood', body: 'robe', pal: { a: '#6a6c78', A: '#45474f', S: '#3a2e2a', s: '#3a2e2a', c: '#62646f', C: '#3f414a', g: '#2c2c34', b: '#2a2420' } },
  oriol: { head: 'monk', body: 'robe', pal: { h: '#9a9aa6', H: '#62626e', s: '#e0b898', i: '#6a5a8a', c: '#62646f', C: '#3f414a', A: '#2c2c34', g: '#8a8c9e', b: '#2a2420' } },
  monje: { head: 'monk', body: 'robe', pal: { h: '#5a4634', H: '#3a2c20', c: '#7d7f8f', C: '#545668', A: '#3a3c48', a: '#6a5a4a', g: '#d9b36a', b: '#3d2c22' } },
  monje2: { head: 'monk', body: 'robe', pal: { h: '#8a8a96', H: '#5a5a66', c: '#6a5440', C: '#4a3a2a', A: '#3a2c20', a: '#7a5a3a', g: '#c9a86b', b: '#3d2c22' } },
  lino: { head: 'monk', body: 'robe', pal: { h: '#b4562e', H: '#7d3420', c: '#8a6a44', C: '#5e482e', A: '#4a3a24', a: '#a8844a', g: '#d9b36a', b: '#4a3020' } },
  severo: { head: 'elder', body: 'robe', pal: { h: '#e7e4ea', H: '#a9a4b2', w: '#f4f2f6', c: '#4a3a5a', C: '#2e2440', g: '#d9b36a', A: '#2a2030', a: '#6a5a7a', b: '#2a2020' } },
  peregrino: { head: 'hood', body: 'robe', pal: { a: '#8a6a44', A: '#5e482e', S: '#c49a78', s: '#e0b898', c: '#7a6a52', C: '#54483a', g: '#c9a86b', b: '#3a2a20' } },
  hermit: { head: 'elder', body: 'robe', pal: { h: '#d8d0c0', H: '#9a9080', w: '#ece4d4', c: '#6a4a3a', C: '#4a3226', g: '#c9a86b', A: '#5a4a3a', a: '#8a6a4a', b: '#3a2a20' } },
};

const cache = new Map();

// ------------------------------------------------------------------ Render de 16 bits
// Las capas se componen como letras y luego se pintan: cada letra es (material, tono) dentro
// de una rampa de 5 tonos con cambio de matiz. Cada zona de un material se sombrea como un
// volumen iluminado desde arriba a la izquierda; el pelo y el metal tienen brillo especular,
// y el contorno toma el color oscuro de lo que rodea (sel-out) en lugar de un negro uniforme.

const TONE = { h: ['h', 0], H: ['h', -1], l: ['h', 1], s: ['s', 0], S: ['s', -1], c: ['c', 0], C: ['c', -1], d: ['c', 1],
  a: ['a', 0], A: ['a', -1], g: ['g', 0], m: ['m', 0], M: ['m', -1], p: ['p', 0], P: ['p', -1], b: ['b', 0], B: ['b', -1],
  w: ['w', 0], e: ['e', 0], i: ['e', 1],
  // equipo: o/O tela y u/U acento de la armadura, y ribete, z/Z malla, r/R accesorio,
  // v/V/j hoja (j = filo brillante), n/N madera o empuñadura, q/Q gema, f/F guarnición
  o: ['o', 0], O: ['o', -1], u: ['u', 0], U: ['u', -1], y: ['y', 0], z: ['z', 0], Z: ['z', -1], r: ['r', 0], R: ['r', -1],
  v: ['v', 0], V: ['v', -1], j: ['v', 1], n: ['n', 0], N: ['n', -1], q: ['q', 0], Q: ['q', -1], f: ['f', 0], F: ['f', -1] };
// round: radio del abombado; gain: contraste de la luz; spec: brillo especular
const MATERIAL = {
  h: { round: 3, gain: 3.4, spec: true }, m: { round: 3, gain: 4.4, spec: true }, g: { round: 1.5, gain: 3, spec: true },
  s: { round: 2.5, gain: 2.6 }, w: { round: 2.5, gain: 2.8 }, c: { round: 2.5, gain: 3.2 }, a: { round: 2, gain: 3 },
  p: { round: 2, gain: 3 }, b: { round: 1.5, gain: 3, spec: true },
  o: { round: 2.5, gain: 3.2 }, u: { round: 2, gain: 3 }, y: { round: 1.5, gain: 3, spec: true },
  z: { round: 2, gain: 4.4, spec: true }, r: { round: 1.5, gain: 3, spec: true },
  v: { round: 1.5, gain: 4, spec: true }, n: { round: 1.5, gain: 2.6 }, q: { round: 1.5, gain: 3, spec: true },
  f: { round: 1.5, gain: 3, spec: true },
};

function stamp(M, rows, ox = 0, oy = 0) {
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
    const ch = rows[y][x];
    if (ch === '.' || ch === ' ') continue;
    const yy = oy + y, xx = ox + x;
    if (yy >= 0 && yy < M.length && xx >= 0 && xx < M[0].length) M[yy][xx] = ch;
  }
}

/** Resuelve el material de una letra según el contexto (el metal del yelmo usa l como brillo). */
function resolve(ch, ctx) {
  if (ch === 'l' && ctx.head === 'helm') return ['m', 1];
  return TONE[ch] || null;
}

function render16(M, pal, ctx) {
  const h = M.length, w = M[0].length;
  const ramps = {};
  const rampOf = (mat) => (ramps[mat] ||= ramp(pal[mat] || '#888888', 5, 2, mat === 's' ? { step: 0.8 } : undefined));
  const info = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return null;
    const ch = M[y][x];
    return ch && ch !== 'k' ? resolve(ch, ctx) : null;
  };
  const col = Array.from({ length: h }, () => new Array(w).fill(null));
  // 1) volumen por material
  const mats = new Set();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = info(x, y); if (r && r[0] !== 'e') mats.add(r[0]); }
  for (const mat of mats) {
    const mask = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = info(x, y); if (r && r[0] === mat) mask[y * w + x] = 1; }
    const o = MATERIAL[mat] || MATERIAL.c;
    const { v } = toneField(mask, w, h, { round: o.round, gain: o.gain });
    const rp = rampOf(mat);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!mask[i]) continue;
      const off = info(x, y)[1];
      let t = 2 + off + v[i];
      const T = info(x, y - 1);
      // sombra arrojada del flequillo, el yelmo o el sombrero sobre la cara
      if (mat === 's' && T && T[0] !== 's' && T[0] !== 'e') t = Math.min(t, 1.2);
      // la ropa justo bajo la barbilla queda en sombra
      if (mat !== 's' && T && T[0] === 's' && y >= 10 && y <= 13) t -= 0.8;
      let idx = quantize(t, x, y, false);
      if (o.spec && v[i] > 0.55 && off >= 0) idx += 1;
      col[y][x] = rp[Math.max(0, Math.min(4, idx))];
    }
  }
  // ojos: pupila oscura e iris del color del personaje
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const r = info(x, y);
    if (r && r[0] === 'e') col[y][x] = r[1] ? (pal.i || '#3e4a86') : '#1b1224';
  }
  // 2) contorno selectivo: exterior coloreado según el lado; interior con el tono más oscuro vecino
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (M[y][x] !== 'k') continue;
    let best = null, bestL = 1e9, exterior = false, litSide = false;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      const empty = nx < 0 || ny < 0 || nx >= w || ny >= h || !M[ny][nx];
      if (empty) { exterior = true; if (dx < 0 || dy < 0) litSide = true; continue; }
      const r = info(nx, ny);
      if (!r || r[0] === 'e') continue;
      const [rr, gg, bb] = hex(rampOf(r[0])[0]), lum = rr * 0.3 + gg * 0.59 + bb * 0.11;
      if (lum < bestL) { best = rampOf(r[0])[0]; bestL = lum; }
    }
    if (!best) col[y][x] = K;
    else if (!exterior) col[y][x] = mix(best, K, 0.45);
    else col[y][x] = mix(best, K, litSide && y < h - 2 ? 0.55 : 0.82);
  }
  const out = makeCanvas(w, h), g = ctx2d(out);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (col[y][x]) { g.fillStyle = col[y][x]; g.fillRect(x, y, 1, 1); }
  return out;
}

const blank = (w, h) => Array.from({ length: h }, () => new Array(w).fill(null));

// ------------------------------------------------------------------ Equipo visible
// La armadura cambia el traje (colores y textura), los accesorios se ven sobre el cuerpo
// y el arma se lleva encima en el mapa. Solo afecta a los miembros del grupo.

const OUTFITS = {
  ropa: { o: '#2f6f7a', u: '#f09a3a', y: '#e2b04a' },
  tunica_lino: { o: '#b23a3a', u: '#7a2438', y: '#e2b04a' },
  habito: { o: '#7d7f8f', u: '#7a5232', y: '#d9b36a' },
  jubon: { o: '#8a5530', u: '#4e3020', y: '#e8c078', tex: 'studs' },
  tunica_enc: { o: '#34428e', u: '#5a2a8a', y: '#7fe8ff', tex: 'runes' },
  cota: { o: '#a8b0c2', z: '#a8b0c2', u: '#8a2a2a', y: '#d8dce8', tex: 'chain' },
  chaleco: { o: '#5a6a3a', u: '#8a5a30', y: '#d8c078', tex: 'studs' },
  abrigo_pieles: { o: '#8a7462', u: '#e8e0d0', y: '#c9a86b', tex: 'studs' },
  tunica_escarcha: { o: '#4a7aa8', u: '#d8f0ff', y: '#7fe8ff', tex: 'runes' },
  cuero_ibice: { o: '#8a6a4a', u: '#5a4030', y: '#d8c078', tex: 'studs' },
  habito_vigilia: { o: '#3a3a5a', u: '#8a2a3a', y: '#e2b04a', tex: 'runes' },
  coraza_gris: { o: '#7a7e8e', z: '#7a7e8e', u: '#2a2a3a', y: '#e2b04a', tex: 'chain' },
  loriga: { o: '#8a96a8', z: '#8a96a8', u: '#3a5a8a', y: '#d8dce8', tex: 'chain' },
  none: { o: '#cfc4a8', u: '#a08a6a', y: '#a08a6a' },
};
const ACCESSORY = { cinta: '#5aa03a', brazal: '#c48a3a', amuleto_jade: '#3ac08a', pluma: '#e8f0ff', anillo_vigor: '#ffd24a', bufanda: '#c8483a', talisman_velador: '#e2b04a', rosario: '#c8843a', cascabel: '#e8e8f0', pluma_ceniza: '#ff7a3a' };
// Fila de la frente (o de la cinta del sombrero) en cada cabeza del grupo
const BAND_ROW = { spiky: 5, witch: 5, monk: 4, tail: 4 };

/** Aspecto de cada arma: tipo, colores (v hoja, n madera, q gema, f guarnición) y forma. */
export const WEAPON_LOOKS = {
  espada_corta: { type: 'sword', pal: { v: '#c8d0dc', n: '#6b4426', f: '#b08a4a', q: '#c8d0dc' }, blade: 7 },
  espada_hierro: { type: 'sword', pal: { v: '#9ea8bc', n: '#3e2c22', f: '#7a808e', q: '#4a6ad0' }, blade: 10, gem: true },
  hoja_ascua: { type: 'sword', pal: { v: '#ff8a3a', n: '#5a2a1a', f: '#e2b04a', q: '#ffe27a' }, blade: 10, gem: true, flame: true },
  vara_fresno: { type: 'staff', pal: { n: '#c09a64', q: '#d8f0ff', v: '#c8d0dc', f: '#8a6a3a' }, top: 'quartz' },
  baculo_roble: { type: 'staff', pal: { n: '#6a4426', q: '#4aa0ff', v: '#c8d0dc', f: '#b08a4a' }, top: 'curl' },
  cetro_lunar: { type: 'staff', pal: { n: '#b8c0d8', q: '#a8e8ff', v: '#eef0fa', f: '#c9963a' }, top: 'moon' },
  maza: { type: 'mace', pal: { n: '#7a5232', v: '#8a909e', f: '#5a4030', q: '#8a909e' }, head: 'round' },
  lucero: { type: 'mace', pal: { n: '#4a3424', v: '#a8b0c0', f: '#c9963a', q: '#ff6a4a' }, head: 'star' },
  sable_viajero: { type: 'sword', pal: { v: '#d8dce8', n: '#4a2a1a', f: '#c9963a', q: '#d8dce8' }, blade: 11 },
  hoja_velador: { type: 'sword', pal: { v: '#fff0b8', n: '#3a3050', f: '#e2b04a', q: '#ffffff' }, blade: 12, gem: true },
  baculo_cristal: { type: 'staff', pal: { n: '#d8e8f0', q: '#9ae8ff', v: '#eef0fa', f: '#8ab0c8' }, top: 'quartz' },
  maza_runica: { type: 'mace', pal: { n: '#3a3a4a', v: '#8a9ab8', f: '#7fe8ff', q: '#7fe8ff' }, head: 'round' },
  daga_hueso: { type: 'dagger', pal: { v: '#e8e0c8', n: '#5a3a2a', f: '#8a7a5a', q: '#e8e0c8' }, blade: 4 },
  daga_acero: { type: 'dagger', pal: { v: '#c8d0dc', n: '#3e2c22', f: '#b08a4a', q: '#4ad0a0' }, blade: 5, gem: true },
  colmillo_viento: { type: 'dagger', pal: { v: '#b8f0e0', n: '#2a4a4a', f: '#e2b04a', q: '#7fffd0' }, blade: 6, gem: true },
  espada_peregrino: { type: 'sword', pal: { v: '#c8ccd8', n: '#5a3a24', f: '#8a909e', q: '#c8ccd8' }, blade: 11 },
  filo_visperas: { type: 'sword', pal: { v: '#f0f0ff', n: '#2a2a3a', f: '#c9963a', q: '#ffd56b' }, blade: 13, gem: true },
  baculo_tejo: { type: 'staff', pal: { n: '#5a3a22', q: '#7ad07a', v: '#c8d0dc', f: '#3a5a2a' }, top: 'curl' },
  cetro_ambar: { type: 'staff', pal: { n: '#7a5230', q: '#ffb347', v: '#f0e0c0', f: '#c9963a' }, top: 'quartz' },
  maza_campanero: { type: 'mace', pal: { n: '#5a3a22', v: '#c9963a', f: '#6a5020', q: '#e2b04a' }, head: 'round' },
  lucero_prior: { type: 'mace', pal: { n: '#2a2a3a', v: '#d8dce8', f: '#c9963a', q: '#ffd56b' }, head: 'star' },
  daga_cuervo: { type: 'dagger', pal: { v: '#4a4a62', n: '#1e1a28', f: '#8a909e', q: '#ff4a4a' }, blade: 5, gem: true },
  estilete_archivo: { type: 'dagger', pal: { v: '#e0e4ee', n: '#4a2e1c', f: '#c9963a', q: '#8a2f3a' }, blade: 6, gem: true },
};

/** Barra de un píxel con contorno; behind = solo pinta donde no hay nada (queda detrás). */
function bar(M, x0, y0, x1, y1, ch, behind = false) {
  const pts = [], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) pts.push([Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)]);
  const on = new Set(pts.map(([x, y]) => x + ',' + y));
  const put = (x, y, c) => { if (y >= 0 && y < M.length && x >= 0 && x < M[0].length && (!behind || !M[y][x])) M[y][x] = c; };
  for (const [x, y] of pts) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on.has(x + dx + ',' + (y + dy))) put(x + dx, y + dy, 'k');
  for (const [x, y] of pts) put(x, y, ch);
}

function stampBehind(M, rows, ox, oy) {
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
    const ch = rows[y][x], yy = oy + y, xx = ox + x;
    if (ch !== '.' && yy >= 0 && yy < M.length && xx >= 0 && xx < M[0].length && !M[yy][xx]) M[yy][xx] = ch;
  }
}

const STAFF_TOPS = {
  quartz: ['..kk..', '.kwqk.', 'kqqqQk', 'kqqQQk', '.kqQk.', '.kffk.'],
  curl: ['.kkkk.', 'knnnNk', 'kNkkNk', 'kNkqqk', '.kkqQk', '..knNk'],
  moon: ['kk..kk', 'kvkkvk', 'kvqqvk', '.kvvk.', '.kffk.', '..kk..'],
};
const MACE_HEADS = {
  round: ['.kkk.', 'kvvVk', 'kvVVk', '.kkk.'],
  star: ['.v.v.', 'vkvkv', 'kvqVk', 'vkVkv', '.v.v.'],
};

/** Arma llevada encima en el mapa (no en combate, donde se empuña). */
function carryWeapon(M, look, dir, bob, type) {
  if (type === 'dagger') {
    // al cinto, en el costado
    if (dir === 'down') bar(M, 3, 17 + bob, 3, 20 + bob, 'v', true);
    else if (dir === 'up') bar(M, 12, 17 + bob, 12, 20 + bob, 'n');
    else bar(M, 10, 17 + bob, 13, 19 + bob, 'n');
  } else if (type === 'sword') {
    if (dir === 'down') { bar(M, 13, 12 + bob, 14, 9 + bob, 'n', true); bar(M, 12, 12 + bob, 14, 12 + bob, 'f', true); }
    else if (dir === 'up') { bar(M, 5, 19 + bob, 11, 12 + bob, 'n'); bar(M, 12, 11 + bob, 13, 9 + bob, 'N'); bar(M, 10, 11 + bob, 12, 13 + bob, 'f'); }
    else { bar(M, 9, 17 + bob, 14, 21 + bob, 'n'); bar(M, 8, 16 + bob, 8, 16 + bob, 'f'); }
  } else if (type === 'staff') {
    const x = dir === 'down' ? 2 : dir === 'up' ? 13 : 6;
    bar(M, x, 6, x, 22, 'n');
    stamp(M, STAFF_TOPS[look.top], x - 2, 0);
    // la mano vuelve a quedar delante del bastón
    const hy = 15 + bob;
    if (dir === 'side') { M[hy][5] = 's'; M[hy][6] = 'S'; }
    else if (dir === 'down') { M[hy][2] = 's'; M[hy][3] = 'S'; }
    else { M[hy][12] = 'S'; M[hy][13] = 's'; }
  } else if (type === 'mace') {
    const hx = dir === 'down' ? 13 : dir === 'up' ? 2 : 4, hy = 16 + bob;
    const head = MACE_HEADS[look.head];
    const tx = dir === 'side' ? hx - 1 : hx;
    bar(M, hx, hy, tx, hy + 3, 'n');
    stamp(M, head, tx - 2, hy + 3);
  }
}

/** Traje: pasa las letras del cuerpo a las de la armadura y aplica su textura. */
function dressBody(M, outfit) {
  const map = { c: 'o', C: 'O', d: 'o', a: 'u', A: 'U', g: 'y' };
  for (let y = 0; y < M.length; y++) for (let x = 0; x < M[0].length; x++) {
    let ch = M[y][x];
    if (!ch || !map[ch]) continue;
    ch = map[ch];
    if (outfit.tex === 'chain' && (ch === 'o' || ch === 'O')) ch = ch === 'O' || (x + y) % 2 ? 'Z' : 'z';
    else if (outfit.tex === 'studs' && ch === 'o' && x % 3 === 1 && y % 3 === 0 && y < 17) ch = 'y';
    else if (outfit.tex === 'runes' && ch === 'o' && y >= 18 && (x * 2 + y) % 5 === 0) ch = 'y';
    M[y][x] = ch;
  }
}

function wearAccessory(M, acc, head, dir, bob) {
  if (acc === 'cinta') {
    const row = BAND_ROW[head] + bob;
    let last = -1;
    for (let x = 0; x < 16; x++) { const ch = M[row][x]; if (ch && ch !== 'k') { M[row][x] = x % 2 ? 'R' : 'r'; last = x; } }
    if (dir === 'side' && last > 0) stampBehind(M, ['k.', 'rk', 'kr', '.k'], last + 1, row - 1);
  } else if (acc === 'brazal' || acc === 'anillo_vigor') {
    let first = true;
    for (let y = 13; y < 22; y++) for (let x = 0; x < 16; x++) {
      if (M[y][x] !== 's' && M[y][x] !== 'S') continue;
      if (acc === 'anillo_vigor') { if (first) { M[y][x] = 'r'; first = false; } continue; }
      const up = M[y - 1][x];
      if (up && 'oOuUzZy'.includes(up)) M[y - 1][x] = 'r';
    }
  } else if (acc === 'amuleto_jade') {
    const y = 13 + bob;
    if (dir === 'down') { M[y][7] = 'r'; M[y][8] = 'R'; M[y - 1][7] = 'k'; M[y - 1][8] = 'k'; }
    else if (dir === 'side') { M[y][5] = 'r'; }
  } else if (acc === 'pluma') {
    const rows = dir === 'up' ? ['k..', 'rk.', 'Rrk', '.rk', '.k.'] : ['..k', '.kr', 'krR', 'kr.', '.k.'];
    stampBehind(M, rows, dir === 'up' ? 2 : dir === 'side' ? 12 : 11, bob);
  }
}

/** Fotogramas de un miembro del grupo con su equipo puesto. */
export function memberSprites(m, opts) {
  return charSprites(m.id, m.equip, opts);
}

/**
 * Fotogramas de un personaje: { down:[3], up:[3], side:[3], left/right, attack, ko }.
 * equip ({ weapon, armor, acc }) viste al personaje; carry = false omite el arma
 * enfundada (en combate se dibuja empuñada aparte).
 */
export function charSprites(lookId, equip = null, { carry = true } = {}) {
  const key = equip ? `${lookId}|${equip.weapon}|${equip.armor}|${equip.acc}|${carry ? 1 : 0}` : lookId;
  if (cache.has(key)) return cache.get(key);
  const look = LOOKS[lookId];
  const head = HEADS[look.head];
  const isRobe = look.body === 'robe';
  const body = isRobe ? ROBE : BODIES[look.body];
  const ctx = { head: look.head };
  const outfit = equip && (OUTFITS[equip.armor || 'none'] || OUTFITS.none);
  const pal = { ...SKIN, ...look.pal };
  if (outfit) Object.assign(pal, outfit, { z: outfit.z || outfit.o });
  const wl = equip && WEAPON_LOOKS[equip.weapon];
  if (wl) Object.assign(pal, wl.pal);
  if (equip && ACCESSORY[equip.acc]) pal.r = ACCESSORY[equip.acc];

  const frame = (dir, legIdx, pose) => {
    const M = blank(16, 24);
    const bodyRows = pose === 'attack' ? body.attack : body[dir];
    // al dar el paso el cuerpo baja un píxel: da peso a la animación
    const bob = legIdx ? 1 : 0;
    if (isRobe) stamp(M, [ROBE.feet[dir === 'side' ? 'side' : 'down'][legIdx]], 0, 23);
    else stamp(M, LEGS[dir === 'side' ? 'side' : 'down'][legIdx], 0, 18);
    stamp(M, bodyRows, 0, 10 + bob);
    if (outfit) dressBody(M, outfit);
    stamp(M, head[dir], 0, bob);
    if (equip) {
      if (equip.acc) wearAccessory(M, equip.acc, look.head, dir, bob);
      if (wl && carry && pose !== 'attack') carryWeapon(M, wl, dir, bob, wl.type);
    }
    return render16(M, pal, ctx);
  };

  const set = {};
  for (const dir of ['down', 'up', 'side']) set[dir] = [0, 1, 2].map((i) => frame(dir, i));
  set.left = set.side;
  set.right = set.side.map(flipH);
  set.attack = frame('side', 1, 'attack');
  set.ko = koFrame(set.side[0]);
  set.white = set.side.map((f) => silhouette(f, '#ffffff'));
  cache.set(key, set);
  return set;
}

function koFrame(src) {
  // Tumbado de lado (90°), con la cabeza hacia la izquierda.
  const c = makeCanvas(24, 16), g = ctx2d(c);
  g.translate(12, 8);
  g.rotate(-Math.PI / 2);
  g.drawImage(src, -8, -12);
  return c;
}

/** Fotograma de animación de caminar: 0,1,0,2 */
export const WALK_SEQ = [0, 1, 0, 2];

// ------------------------------------------------------------------ Armas (para combate)
// Cuadrículas verticales (punta arriba) pintadas con el mismo render que los personajes.

function weaponRows(wl) {
  if (wl.type === 'sword' || wl.type === 'dagger') {
    const rows = ['...k...', wl.flame ? '..kqk..' : '..kjk..'];
    for (let i = 0; i < wl.blade; i++) rows.push(wl.flame && i % 3 === 1 ? '.kjqVk.' : '.kjvVk.');
    rows.push(wl.gem ? 'kffqfFk' : 'kfffffk', '..kNk..', '..knk..', '..kNk..', '..kfk..', '...k...');
    return rows;
  }
  if (wl.type === 'staff') {
    const rows = [...STAFF_TOPS[wl.top]];
    for (let i = 0; i < 13; i++) rows.push(i % 4 === 3 ? '.kNnk.' : '.knNk.');
    rows.push('.kffk.', '..kk..');
    return rows;
  }
  const head = wl.head === 'star'
    ? ['..v.v..', '.vkvkv.', '.kvjvk.', 'vkvqvVv', '.kvVVk.', '.vkVkv.', '..v.v..']
    : ['..kkk..', '.kvjvk.', 'kvjvvVk', 'kvvvVVk', '.kVVVk.', '..kkk..'];
  const rows = [...head];
  for (let i = 0; i < 7; i++) rows.push('..knk..');
  rows.push('..kfk..', '...k...');
  return rows;
}

// compatibilidad: tipos genéricos por si llega uno en vez del objeto concreto
const WEAPON_BY_TYPE = { sword: 'espada_corta', fsword: 'hoja_ascua', staff: 'vara_fresno', mace: 'maza', dagger: 'daga_hueso' };
const weaponCache = new Map();
/** Sprite de un arma concreta (id del objeto) o de un tipo genérico. */
export function weaponSprite(id) {
  if (!weaponCache.has(id)) {
    const wl = WEAPON_LOOKS[id] || WEAPON_LOOKS[WEAPON_BY_TYPE[id]] || WEAPON_LOOKS.espada_corta;
    const rows = weaponRows(wl);
    const M = blank(rows[0].length, rows.length);
    stamp(M, rows);
    weaponCache.set(id, render16(M, { ...SKIN, w: '#ffffff', ...wl.pal }, {}));
  }
  return weaponCache.get(id);
}

/** Rotación por vecino más cercano: mantiene píxeles nítidos a cualquier ángulo. */
export function rotateNearest(src, angle) {
  const s = Math.ceil(Math.hypot(src.width, src.height)) + 2;
  const c = makeCanvas(s, s), g = ctx2d(c);
  const sg = ctx2d(src).getImageData(0, 0, src.width, src.height).data;
  const img = g.createImageData(s, s), d = img.data;
  const cos = Math.cos(-angle), sin = Math.sin(-angle);
  const cx = s / 2, cy = s / 2, sx0 = src.width / 2, sy0 = src.height / 2;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    const u = Math.floor(dx * cos - dy * sin + sx0), v = Math.floor(dx * sin + dy * cos + sy0);
    if (u < 0 || v < 0 || u >= src.width || v >= src.height) continue;
    const si = (v * src.width + u) * 4, di = (y * s + x) * 4;
    if (sg[si + 3] < 128) continue;
    d[di] = sg[si]; d[di + 1] = sg[si + 1]; d[di + 2] = sg[si + 2]; d[di + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Ángulo con el que se empuña el arma en reposo (radianes, 0 = vertical). */
export const HOLD_ANGLE = 0.8;

/** Pose de combate con el arma en la mano, para vistas previas (equipo, estado). */
export function battlePose(lookId, equip) {
  const key = `pose|${lookId}|${equip.weapon}|${equip.armor}|${equip.acc}`;
  if (cache.has(key)) return cache.get(key);
  const spr = charSprites(lookId, equip, { carry: false }).left[0];
  const c = makeCanvas(30, 32), g = ctx2d(c);
  const ox = 8, oy = 6;
  if (equip.weapon) {
    // igual que en combate: el arma a un costado, por detrás del cuerpo
    const w = weaponSprite(equip.weapon), r = rotateNearest(w, HOLD_ANGLE);
    const hx = ox + 9, hy = oy + 16, len = w.height;
    g.drawImage(r, Math.round(hx + Math.sin(HOLD_ANGLE) * (len / 2 - 3) - r.width / 2), Math.round(hy - Math.cos(HOLD_ANGLE) * (len / 2 - 3) - r.height / 2));
  }
  g.drawImage(spr, ox, oy);
  cache.set(key, c);
  return c;
}

// ------------------------------------------------------------------ Criaturas del mapa
export function wispSprites(variant = 'shadow') {
  const key = 'wisp:' + variant;
  if (cache.has(key)) return cache.get(key);
  const look = {
    shadow: { body: '#523282', eye: '#ff5f86', glint: '#ffd0dc', dark: '#0d0816' },
    ghost: { body: '#3a74a6', eye: '#bff4ff', glint: '#ffffff', dark: '#08101a' },
    frost: { body: '#6a9ccc', eye: '#ffffff', glint: '#e8f8ff', dark: '#0a1420' },
    ruin: { body: '#9a7a3e', eye: '#fff0a0', glint: '#ffffff', dark: '#1a1208' },
    ash: { body: '#7a6a62', eye: '#ffb347', glint: '#fff0c0', dark: '#140e0c' },
    ink: { body: '#3a3450', eye: '#f0e6cc', glint: '#ffffff', dark: '#06040c' },
  }[variant];
  const rp = ramp(look.body, 6, 3);
  const frames = [0, 1, 2, 3].map((f) => sculpt(14, 16, (S) => {
    const sway = [0, 1, 0, -1][f];
    S.layer(rp, (P) => {
      P.ell(7, 10, 5, 4, X);
      P.circ(7 + sway * 0.5, 7, 4, X);
      P.poly([[5 + sway, 5], [7 + sway * 1.5, 0], [9 + sway, 5]], X);
      for (let i = 0; i < 4; i++) P.r(3 + i * 3 + ((f + i) % 2), 13, 1, 2, X);
    }, { round: 'auto', rim: true, gain: 4.6 });
    S.flat((P) => {
      P.r(4, 8, 2, 2, look.eye); P.r(8, 8, 2, 2, look.eye);
      P.p(4, 8, look.glint); P.p(8, 8, look.glint);
      P.p(5 + sway, 3, rp[5]);
    });
  }, { selout: { dark: look.dark } }));
  cache.set(key, frames);
  return frames;
}

export function catSprites() {
  if (cache.has('cat')) return cache.get('cat');
  const pal = { c: '#e09a4a', w: '#f6efe0', i: '#5a8a3a', p: '#f0a0a0' };
  const side = [
    ['................', '..k.k...........', '.kckck..........', '.kcicck.........', '.kpwwck.....kk..', '..kwwkkkkkkkck..', '...kcccCccccck..', '...kcCcccCcck...', '...kck.kck.kk...', '...kk..kk.......'],
    ['................', '..k.k...........', '.kckck..........', '.kcicck.........', '.kpwwck......k..', '..kwwkkkkkkkkck.', '...kcccCccccck..', '...kcCcccCcck...', '..kck..kck.k....', '..kk....kk......'],
  ].map((rows) => { const M = blank(16, 16); stamp(M, rows, 0, 6); return render16(M, pal, {}); });
  const set = { left: side, right: side.map(flipH), down: side, up: side.map(flipH) };
  cache.set('cat', set);
  return set;
}

/** Cuerpo del Devoraluz: esfera sombreada que el combate dibuja bajo el ojo y los tentáculos. */
export function bossBody() {
  if (!cache.has('boss:body')) {
    // rampa a mano: en un violeta tan oscuro las luces cálidas ensuciarían el color
    const rp = ['#0e0618', '#1c0c30', '#2c1448', '#3e1e64', '#56308a', '#7448b0', '#a080dc'];
    cache.set('boss:body', sculpt(50, 50, (S) => {
      S.layer(rp, (P) => P.circ(25, 25, 24, X), { round: 'auto', gain: 4, rim: true, noise: 0.25 });
      S.flat((P) => {
        P.r(12, 10, 5, 2, rp[6]); P.r(11, 12, 2, 2, rp[5]); P.p(17, 9, rp[6]);
        // venas que laten hacia el ojo
        P.line(8, 30, 15, 26, rp[1]); P.line(42, 18, 35, 22, rp[1]); P.line(30, 44, 28, 36, rp[1]);
      });
    }, { selout: { dark: '#08040e' } }));
  }
  return cache.get('boss:body');
}

// ------------------------------------------------------------------ Enemigos de combate
// Cada enemigo devuelve una lista de fotogramas (animación en reposo). Miran a la derecha.
// Se esculpen por capas: cada silueta recibe volumen, luz desde arriba a la izquierda y
// contorno selectivo; los detalles (ojos, brillos, dientes) van encima sin sombrear.
const X = '#fff'; // color de máscara: en las capas sombreadas solo cuenta la silueta

const ENEMY_ART = {
  slime(f, tint = null) {
    const sq = [0, 1, 2, 1][f];
    const body = ramp(tint ? tint.body : '#7a4cc0', 6, 3), core = ramp(tint ? tint.core : '#4b2386', 6, 3);
    return sculpt(46, 34, (S) => {
      const cx = 22, base = 32, rx = 18 + sq, ry = 13 - sq;
      S.layer(body, (P) => {
        P.ell(cx, base - ry, rx, ry, X);
        P.ell(cx, base - 2, rx + 2, 2, X);
        P.ell(cx - rx + 1, base - 1, 3, 1, X); // goterón
      }, { round: 'auto', gain: 4.6, rim: true });
      // núcleo visible a través de la gelatina
      S.layer(core, (P) => P.circ(cx + 4, base - ry + 2, 5 - (sq > 1 ? 1 : 0), X), { round: 'auto', bias: -0.4, contour: false });
      S.flat((P) => {
        const top = base - ry * 2;
        // brillos especulares de la gelatina
        P.r(cx - 11, top + 4, 6, 2, '#efe2ff'); P.r(cx - 12, top + 6, 2, 2, '#efe2ff'); P.r(cx - 9, top + 3, 3, 1, '#ffffff');
        P.p(cx - 3, top + 3, '#d8c2ff'); P.p(cx - 13, top + 9, '#c2a4f0');
        // burbujas
        P.p(cx - 6, base - 5, '#b896ee'); P.p(cx + 12, base - 8, '#b896ee'); P.p(cx + 13, base - 9, '#e6d6ff');
        // ojos
        const ey = base - ry - 2;
        for (const ex of [cx + 3, cx + 10]) {
          P.ell(ex, ey, 2, 3, '#1a0d2a');
          P.r(ex - 1, ey - 1, 2, 3, '#ff5f86'); P.r(ex, ey, 1, 2, '#c22a5a');
          P.p(ex - 1, ey - 2, '#ffffff');
        }
        // boca
        P.r(cx + 5, ey + 5, 4, 1, '#2a0f40'); P.p(cx + 4, ey + 4, '#2a0f40'); P.p(cx + 9, ey + 4, '#2a0f40');
      });
    });
  },
  bat(f) {
    const up = f % 2 === 0;
    const fur = ramp('#6c6280', 6, 3), mem = ramp('#4c3d62', 6, 3);
    return sculpt(52, 36, (S) => {
      const cx = 26, cy = 18 + (up ? -1 : 1);
      const wingPts = (d) => up
        ? [[cx + d * 3, cy - 3], [cx + d * 12, cy - 13], [cx + d * 24, cy - 16], [cx + d * 22, cy - 6], [cx + d * 19, cy - 1],
          [cx + d * 15, cy - 3], [cx + d * 12, cy + 2], [cx + d * 8, cy + 1], [cx + d * 4, cy + 5]]
        : [[cx + d * 3, cy - 3], [cx + d * 13, cy - 4], [cx + d * 25, cy + 3], [cx + d * 21, cy + 9], [cx + d * 17, cy + 6],
          [cx + d * 13, cy + 11], [cx + d * 9, cy + 7], [cx + d * 5, cy + 8]];
      S.layer(mem, (P) => { P.poly(wingPts(-1), X); P.poly(wingPts(1), X); }, { round: 2, gain: 2.6, rim: true });
      // falanges de las alas
      S.flat((P) => {
        for (const d of [-1, 1]) {
          const p = wingPts(d), sh = p[0];
          const tips = up ? [p[2], p[4], p[6]] : [p[2], p[4], p[6]];
          P.line(sh[0], sh[1], p[1][0], p[1][1], mem[5]);
          P.line(p[1][0], p[1][1], tips[0][0], tips[0][1], mem[4]);
          P.line(p[1][0], p[1][1], tips[1][0], tips[1][1], mem[4]);
          P.line(sh[0], sh[1], tips[2][0], tips[2][1], mem[4]);
        }
      });
      S.layer(fur, (P) => {
        P.poly([[cx - 5, cy - 7], [cx - 6, cy - 15], [cx - 1, cy - 9]], X);
        P.poly([[cx + 5, cy - 7], [cx + 6, cy - 15], [cx + 1, cy - 9]], X);
      }, { round: 1.5 });
      S.layer(fur, (P) => { P.ell(cx, cy + 2, 6, 7, X); P.circ(cx, cy - 5, 5, X); }, { round: 'auto', noise: 0.35, rim: true });
      S.flat((P) => {
        P.p(cx - 5, cy - 12, '#c48a9a'); P.p(cx + 5, cy - 12, '#c48a9a');
        P.r(cx - 3, cy - 6, 2, 2, '#ffd24a'); P.r(cx + 2, cy - 6, 2, 2, '#ffd24a');
        P.p(cx - 3, cy - 6, '#fff8c0'); P.p(cx + 2, cy - 6, '#fff8c0');
        P.r(cx - 1, cy - 3, 3, 1, '#2a1a30');
        P.p(cx - 1, cy - 2, '#ffffff'); P.p(cx + 1, cy - 2, '#ffffff');
        // patas
        P.r(cx - 3, cy + 9, 1, 2, '#2a2234'); P.r(cx + 2, cy + 9, 1, 2, '#2a2234');
      });
    });
  },
  mushroom(f) {
    const b = [0, 0, 1, 1][f];
    const cap = ramp('#a63f92', 6, 3), stem = ramp('#e6d6bc', 6, 3), gill = ramp('#8a5a76', 5, 2), spot = ramp('#f4e8ff', 4, 2);
    return sculpt(38, 42, (S) => {
      const cy = 18 + b;
      S.layer(stem, (P) => {
        P.poly([[13, cy], [25, cy], [27, 39], [11, 39]], X);
        P.ell(19, 39, 10, 2, X);
      }, { round: 5, rim: true });
      S.layer(gill, (P) => P.ell(19, cy + 1, 15, 3, X), { round: 1.5, bias: -0.5 });
      S.layer(cap, (P, g) => {
        P.ell(19, cy + 2, 18, 15, X);
        g.clearRect(0, cy + 3, 38, 42);
        P.ell(19, cy + 2, 18, 1, X);
      }, { round: 'auto', gain: 4.4, rim: true });
      S.flat((P) => { for (let x = 6; x < 33; x += 3) P.p(x, cy + 2, gill[0]); });
      S.layer(spot, (P) => {
        for (const [x, y, r] of [[9, 11, 3], [20, 6, 2], [28, 12, 3], [15, 15, 1.5], [24, 16, 1.5], [33, 17, 1]]) P.circ(x, y + b, r, X);
      }, { round: 'auto', contour: false });
      S.flat((P) => {
        // cara somnolienta
        const fy = cy + 9;
        P.r(14, fy, 3, 1, '#3a2030'); P.p(13, fy - 1, '#3a2030');
        P.r(21, fy, 3, 1, '#3a2030'); P.p(24, fy - 1, '#3a2030');
        P.r(13, fy + 2, 2, 1, '#f0a8b8'); P.r(23, fy + 2, 2, 1, '#f0a8b8');
        P.r(18, fy + 4, 2, 2, '#5a3040');
        P.r(9, 7 + b, 3, 1, '#ffffff'); P.p(8, 8 + b, '#ffffff');
        if (f >= 2) {
          for (const [x, y] of [[3, 4], [34, 2], [31, 7], [6, 1]]) { P.p(x, y, '#f0c8ff'); P.p(x + 1, y, '#b070e0'); }
        }
      });
    });
  },
  wolf(f, alpha = false, s = 1, tint = null) {
    const br = [0, 1, 1, 0][f];
    const fur = ramp(tint ? tint.fur : alpha ? '#403c66' : '#57548c', 6, 3), mn = ramp(tint ? tint.mane : alpha ? '#9690c8' : '#6c68a8', 6, 3);
    const q = (v) => v * s;
    const W = Math.round(60 * s), H = Math.round(42 * s);
    return sculpt(W, H, (S) => {
      const g = q(40), y = (v) => q(v) - br * (s > 0.9 ? 1 : 0);
      const furO = { round: 3, noise: 0.4, rim: true };
      // patas del fondo, más oscuras
      S.layer(fur, (P) => {
        P.stroke(q(19), y(25), q(18), q(32), q(3), q(2.2), X); P.stroke(q(18), q(32), q(20), g, q(2.2), q(1.6), X);
        P.stroke(q(43), y(25), q(45), g, q(2.6), q(1.8), X);
      }, { round: 2, bias: -1.2, noise: 0.3 });
      // cola colgante y tupida
      S.layer(fur, (P) => {
        P.stroke(q(14), y(19), q(7), y(23), q(3.6), q(3.2), X);
        P.stroke(q(7), y(23), q(4), y(31), q(3.2), q(1.6), X);
      }, { round: 3, noise: 0.5 });
      // lomo erizado de sombra
      S.layer(fur, (P) => {
        for (let x = 17; x <= 37; x += 4) P.poly([[q(x), y(17)], [q(x + 1.5), y(12 - (x % 8 ? 0 : 1))], [q(x + 4), y(17)]], X);
      }, { round: 1.5, bias: 0.3 });
      // cuerpo: grupa, vientre y pecho
      S.layer(fur, (P) => {
        P.ell(q(28), y(23), q(14), q(7), X);
        P.circ(q(17), y(22), q(6.5), X);
        P.circ(q(38), y(21), q(7.5), X);
      }, { round: 'auto', ...furO });
      // patas cercanas
      S.layer(fur, (P) => {
        P.circ(q(16), y(24), q(5), X);
        P.stroke(q(15), y(27), q(13), q(33), q(2.8), q(2), X); P.stroke(q(13), q(33), q(15), g, q(2), q(1.6), X);
        P.stroke(q(39), y(26), q(40), g, q(2.6), q(1.7), X);
      }, { round: 2.5, noise: 0.3, rim: true });
      // melena del cuello
      S.layer(mn, (P) => {
        P.circ(q(40), y(18), q(6), X);
        P.poly([[q(34), y(13)], [q(37), y(7)], [q(40), y(12)], [q(43), y(8)], [q(45), y(14)], [q(46), y(24)], [q(41), y(28)], [q(36), y(25)]], X);
      }, { round: 3, noise: 0.6, rim: true });
      // orejas
      S.layer(fur, (P) => {
        P.poly([[q(43), y(11)], [q(44), y(2)], [q(48), y(9)]], X);
        P.poly([[q(47), y(10)], [q(51), y(2)], [q(52), y(11)]], X);
      }, { round: 1.5, bias: 0.4 });
      // cabeza y hocico en cuña
      S.layer(fur, (P) => {
        P.circ(q(48), y(14), q(5.5), X);
        P.poly([[q(49), y(10)], [q(58), y(14)], [q(59), y(17)], [q(51), y(20)], [q(46), y(19)]], X);
      }, { round: 3, noise: 0.25, rim: true });
      S.flat((P) => {
        const eye = tint ? tint.eye : alpha ? '#ffe45a' : '#ff4a64', u = Math.max(1, Math.round(q(1)));
        P.r(q(49), y(12), Math.max(2, q(3)), u, eye); P.p(q(50), y(12), '#ffffff');
        P.r(q(45), y(5), u, Math.max(1, q(3)), '#2a1f3a'); P.r(q(49), y(5), u, Math.max(1, q(3)), '#2a1f3a');
        P.r(q(58), y(14), u, Math.max(1, q(2)), '#120c18');
        P.r(q(51), y(18), Math.max(2, q(7)), u, '#24182e');
        P.p(q(53), y(19), '#ffffff'); P.p(q(56), y(18), '#ffffff');
        for (const x of [q(14), q(39)]) { P.p(x, g, '#d8d0e8'); P.p(x + Math.max(1, q(2)), g, '#d8d0e8'); }
        if (alpha) {
          // cicatriz sobre el ojo
          P.line(q(47), y(9), q(51), y(15), '#d0c8f0');
        }
      });
    });
  },
  alpha(f) {
    return ENEMY_ART.wolf(f, true, 1.12);
  },
  armor(f, tint = null) {
    const gl = [0, 0, 1, 1][f];
    const t = tint || {};
    const steel = ramp(t.steel || '#8e98ae', 6, 3), dark = ramp(t.dark || '#555c70', 6, 3), gold = ramp(t.gold || '#c9963a', 5, 2), red = ramp(t.cape || '#a8323a', 5, 2);
    const glow = t.glow || ['#7fe8ff', '#e8ffff'];
    return sculpt(46, 60, (S) => {
      // capa por detrás
      S.layer(red, (P) => P.poly([[12, 18], [28, 18], [32, 50], [24, 47], [16, 51], [8, 47]], X), { round: 3, bias: -1 });
      // grebas y rodillas
      S.layer(steel, (P) => {
        P.r(12, 40, 6, 16, X); P.r(21, 40, 6, 16, X);
        P.ell(15, 57, 5, 2, X); P.ell(24, 57, 5, 2, X);
      }, { round: 2.5, gain: 5 });
      S.layer(steel, (P) => { P.circ(15, 41, 3, X); P.circ(24, 41, 3, X); }, { round: 'auto', gain: 5 });
      // faldar
      S.layer(dark, (P) => P.poly([[9, 33], [30, 33], [32, 41], [7, 41]], X), { round: 2, gain: 4 });
      // peto
      S.layer(steel, (P) => { P.poly([[9, 17], [30, 17], [29, 31], [24, 35], [15, 35], [10, 31]], X); }, { round: 6, gain: 5.2, rim: true });
      S.layer(gold, (P) => P.r(9, 32, 22, 2, X), { round: 1 });
      // brazo y guantelete con la espada
      S.layer(dark, (P) => P.stroke(31, 22, 34, 31, 3, 2.5, X), { round: 2 });
      S.layer(steel, (P) => P.circ(35, 33, 3.5, X), { round: 'auto', gain: 5 });
      // hombreras
      S.layer(steel, (P) => { P.ell(8, 19, 6, 5, X); P.ell(31, 19, 6, 5, X); }, { round: 'auto', gain: 5.4, rim: true });
      // yelmo
      S.layer(steel, (P) => { P.circ(20, 10 + gl, 7, X); P.r(13, 10 + gl, 15, 7, X); }, { round: 4, gain: 5.4, rim: true });
      S.flat((P) => {
        // espada
        P.r(36, 2, 3, 30, '#d8e0ee'); P.r(36, 2, 1, 30, '#ffffff'); P.r(38, 2, 1, 30, '#8a93a6'); P.p(37, 1, '#d8e0ee');
        P.r(32, 31, 11, 2, gold[3]); P.r(32, 32, 11, 1, gold[1]);
        P.r(36, 34, 3, 6, '#5d3a22'); P.r(36, 40, 3, 2, gold[2]);
        // visera y brillo vacío
        P.r(14, 11 + gl, 13, 3, '#0a0e1a');
        P.r(19, 12 + gl, 6, 1, glow[0]); P.p(21, 12 + gl, glow[1]);
        P.r(15, 15 + gl, 11, 1, steel[1]);
        for (let i = 0; i < 4; i++) P.p(16 + i * 3, 16 + gl, '#0a0e1a');
        // penacho
        P.r(19, 0 + gl, 3, 4, red[3]); P.p(18, 1 + gl, red[2]); P.p(22, 2 + gl, red[1]);
        // remaches y filo del peto
        P.p(12, 20, '#ffffff'); P.p(27, 20, '#ffffff'); P.r(19, 19, 1, 12, steel[2]);
      });
    });
  },
  ghost(f, tint = null) {
    const w = [0, 1, 2, 1][f];
    const t = tint || {};
    const body = ramp(t.body || '#4f94c8', 6, 3), robe = ramp(t.robe || '#3a6c9c', 6, 3);
    const eye = t.eye || '#bff4ff', face = t.face || ['#0b1828', '#11223a'];
    return sculpt(42, 46, (S) => {
      // cola ondulante
      S.layer(robe, (P) => {
        P.poly([[6, 18], [28, 18], [30, 34], [6, 34]], X);
        for (let i = 0; i < 6; i++) {
          const x = 6 + i * 4, dy = (i + w) % 3;
          P.poly([[x, 33], [x + 4, 33], [x + 2 + ((i + w) % 2 ? 1 : -1), 39 + dy]], X);
        }
      }, { round: 4, rim: true, dither: false });
      // capucha / cabeza
      S.layer(body, (P) => P.circ(17, 14, 11, X), { round: 'auto', gain: 4, bias: 0.2, rim: true });
      // brazo con el farol
      S.layer(robe, (P) => P.stroke(25, 20, 31, 25, 2.5, 2, X), { round: 2 });
      S.flat((P) => {
        // rostro hundido con llamas frías
        P.ell(19, 14, 7, 6, face[0]);
        P.ell(19, 15, 6, 4, face[1]);
        P.r(16, 12, 2, 3, eye); P.r(21, 12, 2, 3, eye); P.p(16, 12, '#ffffff'); P.p(21, 12, '#ffffff');
        P.r(17, 17, 4, 1, '#5a9ac8');
        // brillos espectrales
        P.r(10, 6, 3, 1, '#dff6ff'); P.p(9, 7, '#dff6ff');
        // farol
        P.r(32, 21, 1, 4, '#3a2a1a');
        P.r(29, 25, 7, 2, '#8a6a2a'); P.r(30, 27, 5, 6, '#b08a3a'); P.r(31, 28, 3, 4, '#fff0a0');
        P.p(32, 29, '#ffffff'); P.r(29, 33, 7, 1, '#8a6a2a');
      });
    });
  },
  gargoyle(f, tint = null) {
    const flap = f % 2;
    const stone = ramp(tint ? tint.stone : '#848aa0', 6, 3), wing = ramp(tint ? tint.wing : '#686e86', 6, 3);
    const eye = tint ? tint.eye : '#ff9a3a';
    return sculpt(58, 48, (S) => {
      const wingPts = (d) => {
        const x0 = 29, dy = flap ? -6 : 0;
        return [[x0 + d * 4, 18], [x0 + d * 12, 6 + dy], [x0 + d * 27, 1 + dy * 1.5], [x0 + d * 25, 12 + dy], [x0 + d * 22, 9 + dy],
          [x0 + d * 20, 19 + dy * 0.5], [x0 + d * 16, 15 + dy * 0.5], [x0 + d * 13, 25], [x0 + d * 6, 26]];
      };
      S.layer(wing, (P) => { P.poly(wingPts(-1), X); P.poly(wingPts(1), X); }, { round: 2.5, noise: 0.4, rim: true });
      S.flat((P) => {
        for (const d of [-1, 1]) {
          const p = wingPts(d);
          P.line(p[0][0], p[0][1], p[2][0], p[2][1], wing[5]);
          P.line(p[1][0], p[1][1], p[5][0], p[5][1], wing[4]);
          P.line(p[0][0], p[0][1], p[7][0], p[7][1], wing[4]);
        }
      });
      // cola
      S.layer(stone, (P) => { P.stroke(22, 38, 10, 42, 2.5, 1.5, X); P.poly([[10, 39], [5, 42], [10, 45]], X); }, { round: 2, noise: 0.5 });
      // cuerpo agazapado
      S.layer(stone, (P) => { P.ell(29, 32, 10, 9, X); }, { round: 'auto', noise: 0.6, rim: true });
      S.layer(stone, (P) => {
        P.circ(22, 39, 4.5, X); P.circ(36, 39, 4.5, X);
        P.r(18, 41, 8, 5, X); P.r(32, 41, 8, 5, X);
      }, { round: 3, noise: 0.5, rim: true });
      // cuernos y cabeza
      S.layer(stone, (P) => {
        P.poly([[26, 14], [22, 4], [29, 12]], X);
        P.poly([[34, 13], [39, 3], [37, 14]], X);
      }, { round: 1.5, bias: 0.5 });
      S.layer(stone, (P) => { P.circ(32, 19, 6.5, X); P.ell(38, 22, 4, 3, X); }, { round: 'auto', noise: 0.45, rim: true });
      S.flat((P) => {
        P.r(32, 17, 3, 2, eye); P.p(33, 17, '#fff0b0'); P.r(37, 17, 2, 1, eye);
        P.r(35, 24, 6, 1, '#24263a'); P.p(36, 25, '#e8e8f0'); P.p(39, 25, '#e8e8f0');
        // garras
        for (const x of [18, 21, 24, 32, 35, 38]) P.p(x, 46, '#e0e2ec');
        // grietas y sal
        P.line(26, 28, 29, 33, stone[1]); P.p(24, 30, '#f0f4ff'); P.p(31, 27, '#f0f4ff'); P.p(20, 35, '#f0f4ff');
      });
    });
  },
  shard(f, tint = null) {
    const r = [0, 1, 2, 1][f];
    const cr = ramp(tint ? tint.body : '#7040b8', 6, 3);
    const core = tint ? tint.core : ['#a01848', '#ff4f86', '#ffc0d8'];
    return sculpt(40, 46, (S) => {
      const cx = 20, top = 1, mid = 19, bot = 44;
      // facetas: cada cara un tono fijo, más clara la que mira a la luz
      S.flat((P) => {
        P.poly([[cx, top], [cx - 13, mid], [cx - 4, mid + 4]], cr[4]);
        P.poly([[cx, top], [cx - 4, mid + 4], [cx + 6, mid + 2]], cr[3]);
        P.poly([[cx, top], [cx + 6, mid + 2], [cx + 13, mid - 1]], cr[2]);
        P.poly([[cx - 13, mid], [cx - 4, mid + 4], [cx, bot]], cr[2]);
        P.poly([[cx - 4, mid + 4], [cx + 6, mid + 2], [cx, bot]], cr[1]);
        P.poly([[cx + 6, mid + 2], [cx + 13, mid - 1], [cx, bot]], cr[0]);
        // aristas iluminadas
        P.line(cx, top, cx - 13, mid, cr[5]); P.line(cx, top, cx - 4, mid + 4, cr[5]);
        P.line(cx - 4, mid + 4, cx + 6, mid + 2, cr[4]); P.line(cx - 4, mid + 4, cx, bot, cr[3]);
        // núcleo
        P.circ(cx, 17 + r, 3.5, core[0]); P.circ(cx, 17 + r, 2.5, core[1]); P.r(cx - 1, 16 + r, 2, 1, core[2]); P.p(cx - 1, 15 + r, '#ffffff');
      });
      // esquirlas en órbita (delante o detrás según la fase)
      const a = (f / 4) * Math.PI * 2;
      for (let k = 0; k < 3; k++) {
        const ang = a + (k * Math.PI * 2) / 3, x = cx + Math.cos(ang) * 17, y = 26 + Math.sin(ang) * 6;
        if (Math.sin(ang) < 0 && Math.abs(Math.cos(ang)) < 0.6) continue; // tapada por el cristal
        S.layer(cr, (P) => P.poly([[x, y - 3], [x + 2, y], [x, y + 3], [x - 2, y]], X), { round: 1, bias: 1, contour: false });
      }
    });
  },

  // ---------------------------------------------------------------- Capítulo II
  frostwolf(f) { return ENEMY_ART.wolf(f, false, 1, { fur: '#7f9cc0', mane: '#dfeefa', eye: '#7fe8ff' }); },
  frostalpha(f) { return ENEMY_ART.wolf(f, true, 1.2, { fur: '#b8cce4', mane: '#ffffff', eye: '#3ac8ff' }); },
  iceslime(f) { return ENEMY_ART.slime(f, { body: '#5aa8d8', core: '#2a6a9a' }); },
  iceshard(f) { return ENEMY_ART.shard(f, { body: '#5aa0d0', core: ['#1a6a9a', '#7fe8ff', '#e0fbff'] }); },
  velador(f) { return ENEMY_ART.ghost(f, { body: '#c8a050', robe: '#8a6a3a', eye: '#fff0a0', face: ['#2a1a08', '#3a2810'] }); },
  armor2(f) { return ENEMY_ART.armor(f, { steel: '#a8885a', dark: '#6a5038', gold: '#d8c078', cape: '#3a6a5a', glow: ['#ffd27a', '#fff8e0'] }); },
  raven(f, tint = null) {
    const up = f % 2 === 0;
    const plum = ramp(tint ? tint.plum : '#3e3c5c', 6, 3), wing = ramp(tint ? tint.wing : '#2e2c4a', 6, 3);
    const eye = tint ? tint.eye : '#ff4a4a';
    return sculpt(52, 42, (S) => {
      const by = 24 + (up ? -1 : 1);
      // ala del fondo
      S.layer(wing, (P) => P.poly(up ? [[26, by - 4], [30, by - 18], [36, by - 20], [34, by - 8]] : [[26, by], [32, by + 10], [38, by + 12], [34, by + 2]], X), { round: 2, bias: -1.2 });
      // cola en abanico
      S.layer(plum, (P) => P.poly([[16, by - 1], [3, by - 4], [2, by + 1], [5, by + 5], [16, by + 4]], X), { round: 2, noise: 0.4 });
      // cuerpo y cabeza
      S.layer(plum, (P) => { P.ell(23, by, 11, 7, X); P.circ(34, by - 6, 6, X); }, { round: 'auto', noise: 0.35, rim: true });
      // ala delantera
      S.layer(wing, (P) => P.poly(up
        ? [[28, by - 3], [20, by - 16], [10, by - 22], [12, by - 14], [6, by - 12], [14, by - 6], [10, by - 2], [22, by + 2]]
        : [[28, by - 2], [20, by + 6], [8, by + 14], [12, by + 8], [5, by + 8], [14, by + 2], [10, by], [22, by - 3]], X), { round: 2.5, gain: 3, rim: true });
      S.flat((P) => {
        P.poly([[39, by - 8], [48, by - 5], [39, by - 3]], '#d8a83a'); P.line(39, by - 5, 46, by - 5, '#8a6420'); P.p(40, by - 8, '#f2d27a');
        P.r(35, by - 9, 2, 2, eye); P.p(35, by - 9, '#ffd0d0');
        P.line(22, by + 7, 21, by + 11, '#d8a83a'); P.line(26, by + 7, 27, by + 11, '#d8a83a');
        P.r(19, by + 11, 4, 1, '#d8a83a'); P.r(26, by + 11, 4, 1, '#d8a83a');
        P.p(30, by - 10, '#8a88b8'); P.p(20, by - 4, '#6a68a0');
      });
    });
  },
  construct(f) {
    const b = [0, 0, 1, 1][f];
    const stone = ramp('#8a8272', 6, 3), dark = ramp('#5e584c', 6, 3), moss = ramp('#5a7a4a', 4, 2);
    return sculpt(44, 50, (S) => {
      S.layer(dark, (P) => { P.r(12, 36, 7, 12, X); P.r(24, 36, 7, 12, X); P.r(10, 46, 10, 3, X); P.r(23, 46, 10, 3, X); }, { round: 2, noise: 0.5 });
      S.layer(dark, (P) => { P.r(6, 18 + b, 6, 16, X); P.circ(9, 35 + b, 4, X); }, { round: 2, bias: -0.8, noise: 0.4 });
      S.layer(stone, (P) => P.poly([[10, 16 + b], [34, 14 + b], [36, 36], [8, 38]], X), { round: 4, noise: 0.6, rim: true, gain: 4 });
      S.layer(stone, (P) => P.r(15, 4 + b, 14, 11, X), { round: 3, noise: 0.5, rim: true });
      S.layer(stone, (P) => { P.r(32, 17 + b, 7, 15, X); P.circ(36, 34 + b, 5, X); }, { round: 2.5, noise: 0.5, rim: true });
      S.layer(moss, (P) => { P.r(15, 4 + b, 6, 2, X); P.r(10, 16 + b, 5, 2, X); P.p(33, 17 + b, X); }, { round: 1, contour: false });
      S.flat((P) => {
        P.r(22, 8 + b, 5, 2, '#7fe8ff'); P.p(24, 8 + b, '#ffffff');
        P.line(18, 22 + b, 22, 26 + b, '#4ab0d0'); P.line(22, 26 + b, 26, 22 + b, '#4ab0d0'); P.p(22, 24 + b, '#bff4ff');
        P.line(12, 28, 15, 33, stone[1]); P.line(30, 20 + b, 28, 25 + b, stone[1]);
      });
    });
  },
  /** Torso del Centinela de Ostrael; sus brazos son unidades aparte. */
  sentinel(f) {
    const b = [0, 1, 1, 0][f];
    const stone = ramp('#9a907a', 6, 3), dark = ramp('#6a6252', 6, 3), gold = ramp('#c9963a', 5, 2);
    return sculpt(84, 82, (S) => {
      S.layer(dark, (P) => { P.ell(42, 76, 30, 4, X); for (const [x, y, r] of [[18, 72, 5], [64, 71, 6], [30, 70, 4], [54, 73, 4]]) P.circ(x, y, r, X); }, { round: 2, noise: 0.7 });
      S.layer(stone, (P) => P.poly([[18, 30 + b], [66, 30 + b], [60, 68], [24, 68]], X), { round: 7, noise: 0.5, rim: true, gain: 4.4 });
      S.layer(stone, (P) => { P.ell(16, 32 + b, 10, 8, X); P.ell(68, 32 + b, 10, 8, X); }, { round: 'auto', noise: 0.5, rim: true, gain: 4.6 });
      S.layer(gold, (P) => P.r(23, 60, 38, 4, X), { round: 1 });
      S.layer(gold, (P) => {
        for (let i = 0; i < 7; i++) {
          const a = Math.PI + (i / 6) * Math.PI, x = 42 + Math.cos(a) * 16, y = 18 + b + Math.sin(a) * 14;
          P.poly([[42 + Math.cos(a) * 8, 18 + b + Math.sin(a) * 7], [x - 2, y], [x + 2, y]], X);
        }
      }, { round: 1, bias: 0.5 });
      S.layer(stone, (P) => { P.r(32, 10 + b, 20, 18, X); P.r(30, 14 + b, 24, 10, X); }, { round: 4, noise: 0.4, rim: true, gain: 4.4 });
      S.flat((P) => {
        P.r(35, 17 + b, 5, 2, '#1a1410'); P.r(44, 17 + b, 5, 2, '#1a1410');
        P.r(36, 17 + b, 3, 1, '#7fe8ff'); P.r(45, 17 + b, 3, 1, '#7fe8ff');
        P.r(38, 23 + b, 8, 1, '#3a3428');
        for (const [x, y] of [[28, 38], [56, 40], [30, 52], [54, 54]]) { P.line(x, y + b, x + 3, y + 3 + b, '#4ab0d0'); P.line(x + 3, y + 3 + b, x, y + 6 + b, '#4ab0d0'); }
        P.circ(42, 45 + b, 8, '#3a2e1e'); P.circ(42, 45 + b, 7, gold[1]); P.circ(42, 45 + b, 5, '#2a6a8a');
        P.circ(42, 45 + b, 3, '#7fe8ff'); P.p(40, 43 + b, '#ffffff');
        P.line(24, 36, 30, 44, stone[1]); P.line(58, 34, 54, 42, stone[1]); P.line(34, 60, 38, 66, stone[1]);
      });
    });
  },
  fist(f) {
    const b = [0, 1, 2, 1][f];
    const stone = ramp('#958b76', 6, 3), dark = ramp('#635c4e', 6, 3);
    return sculpt(42, 44, (S) => {
      S.layer(dark, (P) => P.stroke(8, 6 + b, 18, 22 + b, 6, 7, X), { round: 3, noise: 0.5, rim: true });
      S.layer(stone, (P) => { P.r(14, 20 + b, 20, 16, X); P.r(16, 18 + b, 16, 2, X); }, { round: 4, noise: 0.45, rim: true, gain: 4.4 });
      S.layer(stone, (P) => P.r(30, 22 + b, 6, 9, X), { round: 2, noise: 0.4 });
      S.flat((P) => {
        for (let i = 0; i < 4; i++) P.r(16 + i * 4, 21 + b, 1, 8, stone[1]);
        P.line(8, 10 + b, 12, 14 + b, '#4ab0d0'); P.line(12, 14 + b, 9, 18 + b, '#4ab0d0');
        P.p(22, 30 + b, '#7fe8ff');
        P.r(11, 16 + b, 10, 2, '#c9963a'); P.r(11, 16 + b, 10, 1, '#f2d27a');
      });
    });
  },

  // ---------------------------------------------------------------- Capítulo III
  ashwolf(f) { return ENEMY_ART.wolf(f, false, 1, { fur: '#6a5a56', mane: '#c8a890', eye: '#ffb347' }); },
  hawk(f) { return ENEMY_ART.raven(f, { plum: '#7a5a3a', wing: '#5a402a', eye: '#ffd24a' }); },
  gargoyle2(f) { return ENEMY_ART.gargoyle(f, { stone: '#8a8070', wing: '#6a6254', eye: '#7fe8ff' }); },
  monkshade(f) { return ENEMY_ART.ghost(f, { body: '#4a3a62', robe: '#2e2444', eye: '#ff5f86', face: ['#0a0612', '#140c20'] }); },
  armor3(f) { return ENEMY_ART.armor(f, { steel: '#7a7e8e', dark: '#44485a', gold: '#8a6a2a', cape: '#3a3a5a', glow: ['#ff8a3a', '#fff0c0'] }); },
  inkslime(f) { return ENEMY_ART.slime(f, { body: '#3a3450', core: '#1a1428' }); },
  /** Grimorio: un libro que vuela batiendo las tapas. */
  bookwing(f) {
    const lift = [0, 1, 2, 1][f] * 3;
    const cover = ramp('#7a2a34', 6, 3), page = ramp('#e8dcc0', 5, 3);
    return sculpt(46, 40, (S) => {
      const cx = 23, cy = 22;
      S.layer(cover, (P) => {
        P.poly([[cx, cy - 2], [cx - 20, cy - 8 - lift], [cx - 21, cy + 4 - lift], [cx, cy + 8]], X);
        P.poly([[cx, cy - 2], [cx + 20, cy - 8 - lift], [cx + 21, cy + 4 - lift], [cx, cy + 8]], X);
      }, { round: 2, rim: true, gain: 3.6 });
      S.layer(page, (P) => {
        P.poly([[cx, cy - 1], [cx - 17, cy - 6 - lift], [cx - 18, cy + 2 - lift], [cx, cy + 6]], X);
        P.poly([[cx, cy - 1], [cx + 17, cy - 6 - lift], [cx + 18, cy + 2 - lift], [cx, cy + 6]], X);
      }, { round: 1.5, bias: 0.6, contour: false });
      S.flat((P) => {
        for (let i = 0; i < 3; i++) {
          P.line(cx - 15, cy - 4 - lift + i * 2, cx - 3, cy + i * 2, '#8a7a6a');
          P.line(cx + 3, cy + i * 2, cx + 15, cy - 4 - lift + i * 2, '#8a7a6a');
        }
        P.r(cx - 1, cy - 2, 2, 11, '#4a1a20');
        P.p(cx - 20, cy - 8 - lift, '#e2b04a'); P.p(cx + 20, cy - 8 - lift, '#e2b04a');
        P.ell(cx, cy + 2, 3, 2, '#1a0a10'); P.r(cx - 1, cy + 1, 2, 2, '#ff5f86'); P.p(cx - 1, cy + 1, '#ffffff');
        P.r(6 + f * 2, 34 - f, 3, 2, '#e8dcc0'); P.r(36 - f, 32 + (f % 2), 2, 3, '#d8ccb0');
      });
    });
  },
  /** Cirio Errante: una vela derretida con cara y una llama violeta. */
  candle(f) {
    const fl = [0, 1, 2, 1][f];
    const wax = ramp('#e8dcc0', 6, 3), holder = ramp('#8a6a2a', 5, 2);
    return sculpt(30, 46, (S) => {
      S.layer(holder, (P) => { P.ell(15, 42, 11, 3, X); P.r(6, 38, 18, 4, X); }, { round: 2, rim: true });
      S.layer(wax, (P) => { P.r(8, 14, 14, 25, X); P.ell(15, 14, 7, 2, X); P.circ(9, 24, 3, X); P.circ(21, 30, 2.5, X); P.r(7, 26, 2, 8, X); }, { round: 3, rim: true, gain: 3.4 });
      S.flat((P) => {
        P.r(11, 14, 2, 6, wax[5]); P.r(18, 15, 1, 4, wax[4]);
        P.r(11, 22, 2, 3, '#2a1a30'); P.r(17, 22, 2, 3, '#2a1a30'); P.p(11, 22, '#ffb347'); P.p(17, 22, '#ffb347');
        P.r(13, 28, 4, 2, '#2a1a30');
        P.r(15, 9, 1, 4, '#2a1a1a');
        P.ell(15, 7 - (fl % 2), 3, 5, '#7a3ab0'); P.ell(15, 7, 2, 3, '#c87aff'); P.r(15, 5, 1, 3, '#fff0ff');
        P.p(13 + fl, 1, '#c87aff');
      });
    });
  },
  /** Brote Umbrío: el capullo que acompaña a la Zarza. */
  sprout(f) {
    const b = [0, 1, 1, 0][f];
    const stem = ramp('#2a1a40', 6, 3), bud = ramp('#4a2a6a', 6, 3);
    return sculpt(36, 40, (S) => {
      S.layer(stem, (P) => { P.stroke(18, 38, 16, 22, 3, 2, X); P.stroke(16, 30, 7, 26 - b, 1.5, 1, X); P.stroke(19, 28, 29, 24 + b, 1.5, 1, X); P.ell(18, 37, 9, 2, X); }, { round: 2, noise: 0.4 });
      S.layer(bud, (P) => { P.ell(16, 15 + b, 10, 10, X); P.poly([[9, 9 + b], [16, 1 + b], [23, 9 + b]], X); }, { round: 'auto', rim: true, gain: 4 });
      S.flat((P) => {
        for (const [x, y] of [[6, 13], [26, 13], [10, 23], [23, 22], [16, 5]]) { P.p(x, y + b, '#c88aff'); P.p(x + (x < 16 ? -1 : 1), y + b - 1, '#c88aff'); }
        P.r(11, 14 + b, 3, 2, '#ff5f86'); P.r(19, 14 + b, 3, 2, '#ff5f86'); P.p(11, 14 + b, '#ffffff'); P.p(19, 14 + b, '#ffffff');
        P.r(12, 19 + b, 9, 2, '#120818'); for (let i = 0; i < 4; i++) P.p(13 + i * 2, 19 + b, '#e8e0f0');
        P.ell(7, 26 - b, 3, 1, '#3a6a3a'); P.ell(29, 24 + b, 3, 1, '#3a6a3a');
      });
    });
  },
  /** Zarza Umbría: un nudo de tallos de sombra con un ojo en el capullo. */
  bramble(f) {
    const w = [0, 1, 2, 1][f];
    const vine = ramp('#2a1840', 6, 3), bulb = ramp('#4a2868', 6, 3), petal = ramp('#7a2a5a', 5, 2);
    const spines = [];
    return sculpt(92, 84, (S) => {
      S.layer(vine, (P) => { P.ell(46, 80, 38, 3, X); for (const [x0, x1] of [[10, 30], [82, 62], [24, 40], [70, 54]]) P.stroke(x0, 80, x1, 58, 3, 2, X); }, { round: 2, noise: 0.5 });
      S.layer(vine, (P) => {
        for (let k = 0; k < 7; k++) {
          const a0 = (k / 7) * Math.PI * 2 + 0.2;
          let px = 46, py = 44;
          for (let i = 0; i < 13; i++) {
            const a = a0 + Math.sin(i * 0.55 + k * 1.3 + w * 0.35) * 0.55;
            const nx = px + Math.cos(a) * 3, ny = py + Math.sin(a) * 2.7;
            P.stroke(px, py, nx, ny, 2.8 - i * 0.15, 2.6 - i * 0.15, X);
            if (i % 3 === 2) spines.push([Math.round(nx), Math.round(ny), Math.cos(a + 1.4), Math.sin(a + 1.4)]);
            px = nx; py = ny;
          }
        }
      }, { round: 2, rim: true, noise: 0.4, gain: 3.6 });
      S.layer(bulb, (P) => P.ell(46, 42, 15, 16, X), { round: 'auto', rim: true, gain: 4.4 });
      S.layer(petal, (P) => {
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i - 2) * 0.5;
          P.poly([[46 + Math.cos(a) * 6, 30 + Math.sin(a) * 4], [46 + Math.cos(a - 0.25) * 17, 29 + Math.sin(a - 0.25) * 15], [46 + Math.cos(a + 0.25) * 17, 29 + Math.sin(a + 0.25) * 15]], X);
        }
      }, { round: 2, rim: true });
      S.flat((P) => {
        for (const [x, y, dx, dy] of spines) { P.p(x + Math.round(dx * 3), y + Math.round(dy * 3), '#c88aff'); P.p(x + Math.round(dx * 2), y + Math.round(dy * 2), '#8a5ab8'); }
        P.ell(46, 42, 7, 5, '#120818'); P.ell(46, 42, 5, 4, '#ff5f86'); P.r(45, 39, 2, 7, '#1a0410'); P.p(43, 40, '#ffffff');
        P.r(39, 52, 15, 2, '#120818'); for (let i = 0; i < 7; i++) P.p(40 + i * 2, 52 + (i % 2), '#e8e0f0');
      });
    });
  },
  /** Bibliotecaria de Ceniza: el espíritu del archivo, con su libro y sus páginas en órbita. */
  librarian(f) {
    const w = [0, 1, 2, 1][f];
    const robe = ramp('#5a5660', 6, 3), ash = ramp('#8a8590', 6, 3), book = ramp('#6a2a2a', 5, 2), page = ramp('#efe4c8', 4, 2);
    return sculpt(90, 96, (S) => {
      S.layer(robe, (P) => {
        P.poly([[30, 34], [60, 34], [70, 80], [20, 80]], X);
        for (let i = 0; i < 9; i++) { const x = 21 + i * 6, dy = (i + w) % 3; P.poly([[x, 79], [x + 6, 79], [x + 3, 86 + dy * 2]], X); }
      }, { round: 5, rim: true, noise: 0.35, gain: 3.8 });
      S.layer(robe, (P) => { P.stroke(32, 38, 23, 55, 5, 4, X); P.stroke(58, 38, 66, 52, 5, 4, X); }, { round: 3, rim: true, noise: 0.3 });
      S.layer(ash, (P) => { P.circ(45, 22, 13, X); P.poly([[32, 24], [45, 4], [58, 24]], X); P.poly([[31, 24], [59, 24], [62, 38], [28, 38]], X); }, { round: 'auto', rim: true, gain: 4.2 });
      S.layer(book, (P) => { P.poly([[26, 54], [45, 58], [45, 66], [24, 62]], X); P.poly([[45, 58], [66, 52], [68, 60], [45, 66]], X); }, { round: 1.5, rim: true });
      S.layer(page, (P) => { P.poly([[28, 53], [45, 57], [45, 63], [27, 59]], X); P.poly([[45, 57], [64, 51], [65, 57], [45, 63]], X); }, { round: 1, bias: 0.5, contour: false });
      S.flat((P) => {
        P.ell(45, 24, 8, 7, '#1a1418'); P.ell(45, 25, 6, 5, '#241c22');
        P.r(41, 22, 2, 3, '#ff8a3a'); P.r(48, 22, 2, 3, '#ff8a3a'); P.p(41, 22, '#fff0c0'); P.p(48, 22, '#fff0c0');
        P.r(22, 55, 4, 3, ash[4]); P.r(65, 51, 4, 3, ash[4]);
        for (let i = 0; i < 3; i++) { P.line(30, 55 + i * 2, 43, 58 + i * 2, '#8a6a4a'); P.line(47, 58 + i * 2, 62, 53 + i * 2, '#8a6a4a'); }
        P.r(44, 56, 2, 9, '#3a1a1a');
        const a = (f / 4) * Math.PI * 2;
        for (let k = 0; k < 5; k++) {
          const ang = a + (k * Math.PI * 2) / 5, x = 45 + Math.cos(ang) * 38, y = 46 + Math.sin(ang) * 12;
          P.poly([[x - 3, y - 2], [x + 3, y - 3], [x + 4, y + 2], [x - 2, y + 3]], k % 2 ? '#efe4c8' : '#d8ccb0');
          P.p(x, y, '#8a7a6a');
        }
        for (let i = 0; i < 8; i++) P.p(20 + ((i * 53 + f * 7) % 50), 90 - ((i * 17 + f * 5) % 30), i % 2 ? '#ff8a3a' : '#c8583a');
      });
    });
  },
};

/** Lobos de escarcha a escala de mapa (los que acompañan a Garra Blanca). */
export function frostWolfFieldFrames() {
  if (!cache.has('frostwolf:field')) cache.set('frostwolf:field', [0, 1, 2, 3].map((f) => ENEMY_ART.wolf(f, false, 0.68, { fur: '#7f9cc0', mane: '#dfeefa', eye: '#7fe8ff' })));
  return cache.get('frostwolf:field');
}

/** Un fotograma de enemigo de combate, para cinemáticas en el mapa. */
export function enemyStill(sprite, f = 0) { return enemyFrames(sprite)[f % 4]; }

/** Lobo a escala de mapa (los lobos que acechan en el bosque). */
export function wolfFieldFrames() {
  if (!cache.has('wolf:field')) cache.set('wolf:field', [0, 1, 2, 3].map((f) => ENEMY_ART.wolf(f, false, 0.68)));
  return cache.get('wolf:field');
}

export function enemyFrames(sprite) {
  const key = 'enemy:' + sprite;
  if (cache.has(key)) return cache.get(key);
  let frames;
  if (sprite === 'boss') frames = [0];
  else frames = [0, 1, 2, 3].map((f) => ENEMY_ART[sprite](f));
  cache.set(key, frames);
  return frames;
}
