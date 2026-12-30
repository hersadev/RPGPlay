// Base de datos del juego: personajes, habilidades, objetos, equipo, enemigos y formaciones.

export const ELEMENTS = { fire: 'Fuego', ice: 'Hielo', thunder: 'Rayo', light: 'Luz', dark: 'Sombra', water: 'Agua' };

export const STAT_NAMES = { hp: 'PV máx.', mp: 'PM máx.', atk: 'Ataque', def: 'Defensa', mag: 'Magia', res: 'Espíritu', spd: 'Velocidad' };

// ------------------------------------------------------------------ Personajes
export const CHARS = {
  aren: {
    name: 'Aren', job: 'Aprendiz de farero', skillCmd: 'Técnica',
    base: { hp: 64, mp: 10, atk: 14, def: 9, mag: 6, res: 7, spd: 11 },
    growth: { hp: 11.5, mp: 2, atk: 2.3, def: 1.5, mag: 0.6, res: 0.9, spd: 0.8 },
    skills: [[1, 'tajo_doble'], [3, 'corte_ascua'], [5, 'grito']],
    limit: 'filo_alba',
    weapon: 'sword', armor: ['light', 'heavy'],
    equip: { weapon: 'espada_corta', armor: 'ropa', acc: null },
    bio: 'Nieto de Teodoro, el farero. Sueña con cuidar la Llama algún día.',
  },
  mirel: {
    name: 'Mirel', job: 'Hechicera de la chispa', skillCmd: 'Magia',
    base: { hp: 44, mp: 26, atk: 7, def: 6, mag: 15, res: 11, spd: 12 },
    growth: { hp: 7.5, mp: 4.2, atk: 0.8, def: 0.9, mag: 2.4, res: 1.6, spd: 1 },
    skills: [[1, 'chispa'], [1, 'escarcha'], [1, 'analizar'], [4, 'centella'], [7, 'llamarada']],
    limit: 'lluvia_estrellas',
    weapon: 'staff', armor: ['robe'],
    equip: { weapon: 'vara_fresno', armor: 'tunica_lino', acc: null },
    bio: 'Aprendiz de herbolaria con un talento peligroso para el fuego.',
  },
  bram: {
    name: 'Bram', job: 'Monje de Piedragris', skillCmd: 'Plegaria',
    base: { hp: 72, mp: 16, atk: 12, def: 12, mag: 10, res: 10, spd: 8 },
    growth: { hp: 12.5, mp: 2.6, atk: 1.9, def: 1.8, mag: 1.5, res: 1.5, spd: 0.6 },
    skills: [[1, 'cura'], [1, 'purificar'], [3, 'egida'], [4, 'luz_sacra'], [6, 'bendicion']],
    limit: 'santuario',
    weapon: 'mace', armor: ['light', 'robe', 'heavy'],
    equip: { weapon: 'maza', armor: 'habito', acc: null },
    bio: 'Monje errante de un monasterio de montaña. Corpulento, paciente y de risa fácil.',
  },
};

export const MAX_LEVEL = 30;
export const expToNext = (lv) => Math.floor(8 * Math.pow(lv, 1.7) + 12);
export function expForLevel(lv) { let t = 0; for (let i = 1; i < lv; i++) t += expToNext(i); return t; }

// ------------------------------------------------------------------ Habilidades
// type: phys | magic | heal | buff | cure | analyze | revive | sanctuary | status | special
// target: enemy | enemies | ally | allies | self | allyKO
export const SKILLS = {
  attack: { name: 'Atacar', type: 'phys', power: 1, target: 'enemy', fx: 'weapon' },

  tajo_doble: { name: 'Tajo Doble', mp: 3, type: 'phys', power: 0.72, hits: 2, target: 'enemy', fx: 'slash2', desc: 'Dos cortes rápidos contra un enemigo.' },
  corte_ascua: { name: 'Corte Ascua', mp: 5, type: 'phys', power: 1.35, elem: 'fire', target: 'enemy', fx: 'fireslash', desc: 'Un tajo envuelto en brasas. Elemento fuego.' },
  grito: { name: 'Grito de Ánimo', mp: 6, type: 'buff', buff: 'atkUp', turns: 3, target: 'allies', fx: 'buff', desc: 'Aumenta el ataque del grupo durante 3 turnos.' },
  filo_alba: { name: 'Filo del Alba', type: 'phys', power: 2.3, elem: 'light', target: 'enemies', fx: 'dawnblade', limit: true, desc: 'Ímpetu: un tajo de luz que barre a todos los enemigos.' },

  chispa: { name: 'Chispa', mp: 4, type: 'magic', power: 1.6, elem: 'fire', target: 'enemy', fx: 'fire', field: false, desc: 'Fuego contra un enemigo.' },
  escarcha: { name: 'Escarcha', mp: 4, type: 'magic', power: 1.6, elem: 'ice', target: 'enemy', fx: 'ice', desc: 'Hielo contra un enemigo.' },
  analizar: { name: 'Analizar', mp: 1, type: 'analyze', target: 'enemy', fx: 'analyze', desc: 'Revela los PV y las debilidades de un enemigo.' },
  centella: { name: 'Centella', mp: 8, type: 'magic', power: 1.0, elem: 'thunder', target: 'enemies', fx: 'thunder', desc: 'Rayos contra todos los enemigos.' },
  llamarada: { name: 'Llamarada', mp: 14, type: 'magic', power: 1.3, elem: 'fire', target: 'enemies', fx: 'fireAll', desc: 'Una ola de fuego contra todos los enemigos.' },
  lluvia_estrellas: { name: 'Lluvia de Estrellas', type: 'magic', power: 2.5, target: 'enemies', fx: 'stars', limit: true, desc: 'Ímpetu: estrellas fugaces contra todos los enemigos.' },

  cura: { name: 'Cura', mp: 4, type: 'heal', power: 2.4, target: 'ally', fx: 'heal', field: true, desc: 'Restaura PV de un aliado.' },
  purificar: { name: 'Purificar', mp: 3, type: 'cure', cures: ['poison', 'sleep'], target: 'ally', fx: 'heal', field: true, desc: 'Cura el veneno y el sueño de un aliado.' },
  egida: { name: 'Égida', mp: 5, type: 'buff', buff: 'protect', turns: 4, target: 'ally', fx: 'shield', desc: 'Reduce el daño que recibe un aliado durante 4 turnos.' },
  luz_sacra: { name: 'Luz Sacra', mp: 6, type: 'magic', power: 1.8, elem: 'light', target: 'enemy', fx: 'light', desc: 'Luz sagrada contra un enemigo. Temible para los espectros.' },
  bendicion: { name: 'Bendición', mp: 12, type: 'heal', power: 1.5, target: 'allies', fx: 'healAll', field: true, desc: 'Restaura PV de todo el grupo.' },
  santuario: { name: 'Santuario', type: 'sanctuary', target: 'allies', fx: 'sanctuary', limit: true, desc: 'Ímpetu: cura gran parte de los PV del grupo y reanima a los caídos.' },

  // Enemigos
  acido: { name: 'Ácido', type: 'phys', power: 0.9, target: 'enemy', fx: 'acid', status: 'poison', chance: 0.45 },
  mordisco: { name: 'Mordisco', type: 'phys', power: 1.4, target: 'enemy', fx: 'bite' },
  chillido: { name: 'Chillido', type: 'magic', power: 0.7, target: 'enemies', fx: 'wave' },
  esporas: { name: 'Esporas', type: 'status', status: 'sleep', chance: 0.55, target: 'enemy', fx: 'spores' },
  aullido: { name: 'Aullido', type: 'buff', buff: 'atkUp', turns: 3, target: 'allies', fx: 'howl' },
  tajo_pesado: { name: 'Tajo Pesado', type: 'phys', power: 1.6, target: 'enemy', fx: 'slash' },
  llama_fria: { name: 'Llama Fría', type: 'magic', power: 1.4, elem: 'ice', target: 'enemy', fx: 'ice' },
  aliento_salino: { name: 'Aliento Salino', type: 'magic', power: 0.85, elem: 'water', target: 'enemies', fx: 'wave' },
  picotazo: { name: 'Picotazo', type: 'phys', power: 1.2, target: 'enemy', fx: 'bite' },
  zarpa: { name: 'Zarpa Sombría', type: 'phys', power: 1.3, target: 'enemy', fx: 'claw' },
  absorber: { name: 'Absorber Luz', type: 'magic', power: 1.1, elem: 'dark', target: 'enemy', fx: 'drain', drain: true },
  eclipse: { name: 'Eclipse', type: 'magic', power: 2.0, elem: 'dark', target: 'enemies', fx: 'eclipse' },
  niebla: { name: 'Niebla Umbría', type: 'status', status: 'poison', chance: 0.5, target: 'enemies', fx: 'mist' },
  abrir_ojo: { name: 'Ojo del Vacío', type: 'special', target: 'self', fx: 'eye' },
  invocar: { name: 'Llamada de la Noche', type: 'special', target: 'self', fx: 'summon' },
};

// ------------------------------------------------------------------ Objetos y equipo
export const ITEMS = {
  pocion: { name: 'Poción', kind: 'item', price: 25, target: 'ally', battle: true, field: true, effect: { heal: 70 }, desc: 'Restaura 70 PV de un aliado.' },
  pocion_alta: { name: 'Poción Alta', kind: 'item', price: 150, target: 'ally', battle: true, field: true, effect: { heal: 220 }, desc: 'Restaura 220 PV de un aliado.' },
  eter: { name: 'Éter', kind: 'item', price: 220, target: 'ally', battle: true, field: true, effect: { mp: 30 }, desc: 'Restaura 30 PM de un aliado.' },
  remedio: { name: 'Remedio', kind: 'item', price: 30, target: 'ally', battle: true, field: true, effect: { cure: ['poison', 'sleep'] }, desc: 'Cura el veneno y el sueño.' },
  brasa: { name: 'Brasa Vital', kind: 'item', price: 120, target: 'allyKO', battle: true, field: true, effect: { revive: 0.3 }, desc: 'Reanima a un aliado caído con parte de sus PV.' },
  bomba: { name: 'Bomba de Ceniza', kind: 'item', price: 60, target: 'enemy', battle: true, field: false, effect: { damage: 90, elem: 'fire' }, desc: 'Inflige daño de fuego a un enemigo.' },

  espada_corta: { name: 'Espada corta', kind: 'weapon', wtype: 'sword', price: 60, stats: { atk: 4 }, desc: 'Una hoja sencilla y bien equilibrada.' },
  espada_hierro: { name: 'Espada de hierro', kind: 'weapon', wtype: 'sword', price: 240, stats: { atk: 9 }, desc: 'Forjada en la herrería de Brisaval.' },
  hoja_ascua: { name: 'Hoja Ascua', kind: 'weapon', wtype: 'sword', price: 900, stats: { atk: 15 }, elem: 'fire', desc: 'Su filo guarda el calor de la Llama. Ataque de fuego.' },
  vara_fresno: { name: 'Vara de fresno', kind: 'weapon', wtype: 'staff', price: 50, stats: { atk: 1, mag: 3 }, desc: 'Ligera, con una piedra de cuarzo en la punta.' },
  baculo_roble: { name: 'Báculo de roble', kind: 'weapon', wtype: 'staff', price: 220, stats: { atk: 2, mag: 7 }, desc: 'Canaliza bien la magia elemental.' },
  cetro_lunar: { name: 'Cetro lunar', kind: 'weapon', wtype: 'staff', price: 900, stats: { atk: 3, mag: 12, mp: 10 }, desc: 'Brilla tenuemente, como la luna sobre el mar.' },
  maza: { name: 'Maza de peregrino', kind: 'weapon', wtype: 'mace', price: 60, stats: { atk: 6 }, desc: 'Sirve igual de bastón que de argumento.' },
  lucero: { name: 'Lucero de hierro', kind: 'weapon', wtype: 'mace', price: 260, stats: { atk: 11, mag: 2 }, desc: 'Una maza con púas en forma de estrella.' },

  ropa: { name: 'Ropa acolchada', kind: 'armor', atype: 'light', price: 40, stats: { def: 3 }, desc: 'Abrigo grueso de lana.' },
  tunica_lino: { name: 'Túnica de lino', kind: 'armor', atype: 'robe', price: 40, stats: { def: 2, res: 2 }, desc: 'Cómoda y fresca.' },
  habito: { name: 'Hábito de Piedragris', kind: 'armor', atype: 'robe', price: 120, stats: { def: 5, res: 4 }, desc: 'Lana gris bendecida en el monasterio.' },
  jubon: { name: 'Jubón de cuero', kind: 'armor', atype: 'light', price: 150, stats: { def: 7 }, desc: 'Cuero curtido con refuerzos.' },
  tunica_enc: { name: 'Túnica encantada', kind: 'armor', atype: 'robe', price: 170, stats: { def: 4, res: 7 }, desc: 'Bordada con runas de protección.' },
  cota: { name: 'Cota de malla', kind: 'armor', atype: 'heavy', price: 320, stats: { def: 11, spd: -1 }, desc: 'Pesada pero muy resistente.' },

  brazal: { name: 'Brazal de bronce', kind: 'acc', price: 100, stats: { def: 3 }, desc: 'Protege el antebrazo.' },
  cinta: { name: 'Cinta de ruda', kind: 'acc', price: 180, stats: { res: 2 }, immune: ['poison'], desc: 'Hierbas trenzadas. Protege del veneno.' },
  pluma: { name: 'Pluma ligera', kind: 'acc', price: 400, stats: { spd: 3 }, desc: 'Hace que los pasos pesen menos.' },
  amuleto_jade: { name: 'Amuleto de jade', kind: 'acc', price: 400, stats: { res: 6, mag: 2 }, desc: 'Una piedra verde que calma la mente.' },
  anillo_vigor: { name: 'Anillo de vigor', kind: 'acc', price: 400, stats: { hp: 35 }, desc: 'Aumenta la resistencia física.' },

  farol: { name: 'Farol de Teodoro', kind: 'key', desc: 'El farol de tu abuelo. Su llama nunca se apaga del todo.' },
};

export const SHOP = ['pocion', 'remedio', 'brasa', 'bomba', 'espada_hierro', 'baculo_roble', 'lucero', 'jubon', 'tunica_enc', 'cota', 'brazal', 'cinta'];

// ------------------------------------------------------------------ Enemigos
export const ENEMIES = {
  babosa: {
    name: 'Babosa Umbría', sprite: 'slime', hp: 36, atk: 11, def: 6, mag: 4, res: 4, spd: 6, exp: 6, gold: 6,
    weak: ['fire'], drops: [['pocion', 0.15]],
    ai: [['attack', 3], ['acido', 1]],
  },
  murcielago: {
    name: 'Murciélago Ceniza', sprite: 'bat', hp: 26, atk: 12, def: 4, mag: 6, res: 6, spd: 16, evade: 0.15, exp: 7, gold: 6,
    weak: ['thunder', 'light'], fly: true, drops: [['remedio', 0.12]],
    ai: [['attack', 4], ['chillido', 1]],
  },
  hongo: {
    name: 'Hongo Somnífero', sprite: 'mushroom', hp: 42, atk: 10, def: 8, mag: 9, res: 8, spd: 5, exp: 9, gold: 9,
    weak: ['fire'], resist: ['water'], drops: [['remedio', 0.25]],
    ai: [['attack', 2], ['esporas', 1]],
  },
  lobo: {
    name: 'Lobo Sombra', sprite: 'wolf', hp: 54, atk: 15, def: 7, mag: 4, res: 6, spd: 14, exp: 12, gold: 10,
    weak: ['fire', 'light'], drops: [['pocion', 0.2]],
    ai: [['attack', 3], ['mordisco', 1]],
  },
  alfa: {
    name: 'Alfa Sombra', sprite: 'alpha', hp: 210, atk: 19, def: 10, mag: 8, res: 9, spd: 13, exp: 48, gold: 70,
    weak: ['fire', 'light'], boss: true, drops: [['pocion', 1]],
    ai: [['attack', 3], ['mordisco', 2], ['aullido', 1, 'once']],
  },
  armadura: {
    name: 'Armadura Vacía', sprite: 'armor', hp: 96, atk: 19, def: 24, mag: 2, res: 6, spd: 7, exp: 21, gold: 18,
    weak: ['thunder'], resist: ['ice'], drops: [['pocion', 0.2]],
    ai: [['attack', 2], ['tajo_pesado', 1]],
  },
  espectro: {
    name: 'Espectro Farero', sprite: 'ghost', hp: 64, atk: 10, def: 10, mag: 17, res: 14, spd: 11, exp: 23, gold: 16,
    weak: ['fire', 'light'], immune: ['dark'], physResist: 0.35, fly: true, drops: [['eter', 0.08]],
    ai: [['attack', 1], ['llama_fria', 2]],
  },
  gargola: {
    name: 'Gárgola de Sal', sprite: 'gargoyle', hp: 84, atk: 17, def: 15, mag: 12, res: 10, spd: 10, exp: 24, gold: 20,
    weak: ['thunder'], resist: ['water'], fly: true, drops: [['remedio', 0.2]],
    ai: [['picotazo', 3], ['aliento_salino', 1]],
  },
  fragmento: {
    name: 'Fragmento Umbrío', sprite: 'shard', hp: 70, atk: 18, def: 10, mag: 14, res: 10, spd: 15, exp: 0, gold: 0,
    weak: ['light', 'fire'], fly: true,
    ai: [['attack', 2], ['absorber', 1]],
  },
  devoraluz: {
    name: 'Devoraluz', sprite: 'boss', hp: 1250, atk: 33, def: 18, mag: 29, res: 20, spd: 12, exp: 260, gold: 400,
    weak: [], boss: true, immune: ['dark'], custom: 'devoraluz',
    ai: [['zarpa', 3], ['absorber', 2]],
  },
};

// Formaciones de combate por zona. Las posiciones se reparten automáticamente.
export const FORMATIONS = {
  f1: ['babosa', 'babosa'],
  f2: ['murcielago', 'murcielago', 'murcielago'],
  f3: ['babosa', 'hongo'],
  f4: ['lobo'],
  f5: ['murcielago', 'hongo'],
  f6: ['lobo', 'murcielago'],
  f7: ['lobo', 'lobo'],
  f8: ['hongo', 'hongo', 'babosa'],
  alfa: ['lobo', 'alfa', 'lobo'],
  l1: ['armadura'],
  l2: ['espectro', 'espectro'],
  l3: ['gargola', 'murcielago'],
  l4: ['armadura', 'espectro'],
  l5: ['gargola', 'gargola'],
  armaduras: ['armadura', 'armadura'],
  jefe: ['devoraluz'],
};
