// Base de datos del juego: personajes, habilidades, objetos, equipo, enemigos y formaciones.

export const ELEMENTS = { fire: 'Fuego', ice: 'Hielo', thunder: 'Rayo', light: 'Luz', dark: 'Sombra', water: 'Agua', wind: 'Viento' };

export const STAT_NAMES = { hp: 'PV máx.', mp: 'PM máx.', atk: 'Ataque', def: 'Defensa', mag: 'Magia', res: 'Espíritu', spd: 'Velocidad' };

// ------------------------------------------------------------------ Personajes
export const CHARS = {
  aren: {
    name: 'Aren', job: 'Aprendiz de farero', skillCmd: 'Técnica',
    base: { hp: 64, mp: 10, atk: 14, def: 9, mag: 6, res: 7, spd: 11 },
    growth: { hp: 11.5, mp: 2, atk: 2.3, def: 1.5, mag: 0.6, res: 0.9, spd: 0.8 },
    skills: [[1, 'tajo_doble'], [3, 'corte_ascua'], [5, 'grito'], [11, 'tajo_solar'], [16, 'estocada_faro']],
    limit: 'filo_alba',
    weapon: 'sword', armor: ['light', 'heavy'],
    equip: { weapon: 'espada_corta', armor: 'ropa', acc: null },
    bio: 'Nieto de Teodoro, el farero. Sueña con cuidar la Llama algún día.',
  },
  mirel: {
    name: 'Mirel', job: 'Hechicera de la chispa', skillCmd: 'Magia',
    base: { hp: 44, mp: 26, atk: 7, def: 6, mag: 15, res: 11, spd: 12 },
    growth: { hp: 7.5, mp: 4.2, atk: 0.8, def: 0.9, mag: 2.4, res: 1.6, spd: 1 },
    skills: [[1, 'chispa'], [1, 'escarcha'], [1, 'analizar'], [4, 'centella'], [7, 'llamarada'], [10, 'ventisca'], [13, 'rayo'], [16, 'pira']],
    limit: 'lluvia_estrellas',
    weapon: 'staff', armor: ['robe'],
    equip: { weapon: 'vara_fresno', armor: 'tunica_lino', acc: null },
    bio: 'Aprendiz de herbolaria con un talento peligroso para el fuego.',
  },
  bram: {
    name: 'Bram', job: 'Monje de Piedragris', skillCmd: 'Plegaria',
    base: { hp: 72, mp: 16, atk: 12, def: 12, mag: 10, res: 10, spd: 8 },
    growth: { hp: 12.5, mp: 2.6, atk: 1.9, def: 1.8, mag: 1.5, res: 1.5, spd: 0.6 },
    skills: [[1, 'cura'], [1, 'purificar'], [3, 'egida'], [4, 'luz_sacra'], [6, 'bendicion'], [9, 'revivir'], [13, 'martillo_sacro'], [15, 'vigilia', 'bramFaith']],
    limit: 'santuario',
    weapon: 'mace', armor: ['light', 'robe', 'heavy'],
    equip: { weapon: 'maza', armor: 'habito', acc: null },
    bio: 'Monje errante de un monasterio de montaña. Corpulento, paciente y de risa fácil.',
  },
  yara: {
    name: 'Yara', job: 'Exploradora de ruinas', skillCmd: 'Destreza',
    base: { hp: 58, mp: 14, atk: 13, def: 8, mag: 8, res: 8, spd: 17 },
    growth: { hp: 9.6, mp: 2.2, atk: 2.1, def: 1.2, mag: 0.9, res: 1, spd: 1.3 },
    skills: [[1, 'hurtar'], [1, 'filo_viento'], [1, 'abanico'], [14, 'dardo_somnifero'], [17, 'rafaga_cortes']],
    limit: 'vendaval',
    weapon: 'dagger', armor: ['light'],
    equip: { weapon: 'daga_hueso', armor: 'chaleco', acc: null },
    bio: 'Exploradora de ninguna parte. Busca el tesoro de Ostrael y no se fía de nadie.',
  },
};

export const MAX_LEVEL = 30;
export const expToNext = (lv) => Math.floor(8 * Math.pow(lv, 1.7) + 12);
export function expForLevel(lv) { let t = 0; for (let i = 1; i < lv; i++) t += expToNext(i); return t; }

// ------------------------------------------------------------------ Habilidades
// Una entrada [nivel, id, indicador] sólo se aprende cuando además ese indicador de la historia está puesto.
// type: phys | magic | heal | buff | cure | analyze | revive | sanctuary | status | special
// target: enemy | enemies | ally | allies | self | allyKO
export const SKILLS = {
  attack: { name: 'Atacar', type: 'phys', power: 1, target: 'enemy', fx: 'weapon' },

  tajo_doble: { name: 'Tajo Doble', mp: 3, type: 'phys', power: 0.72, hits: 2, target: 'enemy', fx: 'slash2', desc: 'Dos cortes rápidos contra un enemigo.' },
  corte_ascua: { name: 'Corte Ascua', mp: 5, type: 'phys', power: 1.35, elem: 'fire', target: 'enemy', fx: 'fireslash', desc: 'Un tajo envuelto en brasas. Elemento fuego.' },
  grito: { name: 'Grito de Ánimo', mp: 6, type: 'buff', buff: 'atkUp', turns: 3, target: 'allies', fx: 'buff', desc: 'Aumenta el ataque del grupo durante 3 turnos.' },
  tajo_solar: { name: 'Tajo Solar', mp: 8, type: 'phys', power: 1.5, elem: 'light', target: 'enemy', fx: 'lightslash', desc: 'Un corte que arde con la luz del alba. Elemento luz.' },
  filo_alba: { name: 'Filo del Alba', type: 'phys', power: 2.3, elem: 'light', target: 'enemies', fx: 'dawnblade', limit: true, desc: 'Ímpetu: un tajo de luz que barre a todos los enemigos.' },

  chispa: { name: 'Chispa', mp: 4, type: 'magic', power: 1.6, elem: 'fire', target: 'enemy', fx: 'fire', field: false, desc: 'Fuego contra un enemigo.' },
  escarcha: { name: 'Escarcha', mp: 4, type: 'magic', power: 1.6, elem: 'ice', target: 'enemy', fx: 'ice', desc: 'Hielo contra un enemigo.' },
  analizar: { name: 'Analizar', mp: 1, type: 'analyze', target: 'enemy', fx: 'analyze', desc: 'Revela los PV y las debilidades de un enemigo.' },
  centella: { name: 'Centella', mp: 8, type: 'magic', power: 1.0, elem: 'thunder', target: 'enemies', fx: 'thunder', desc: 'Rayos contra todos los enemigos.' },
  llamarada: { name: 'Llamarada', mp: 14, type: 'magic', power: 1.3, elem: 'fire', target: 'enemies', fx: 'fireAll', desc: 'Una ola de fuego contra todos los enemigos.' },
  ventisca: { name: 'Ventisca', mp: 14, type: 'magic', power: 1.3, elem: 'ice', target: 'enemies', fx: 'ice', desc: 'Una tormenta de hielo contra todos los enemigos.' },
  rayo: { name: 'Rayo', mp: 12, type: 'magic', power: 2.4, elem: 'thunder', target: 'enemy', fx: 'thunder', desc: 'Un relámpago concentrado contra un enemigo.' },
  lluvia_estrellas: { name: 'Lluvia de Estrellas', type: 'magic', power: 2.5, target: 'enemies', fx: 'stars', limit: true, desc: 'Ímpetu: estrellas fugaces contra todos los enemigos.' },

  cura: { name: 'Cura', mp: 4, type: 'heal', power: 2.4, target: 'ally', fx: 'heal', field: true, desc: 'Restaura PV de un aliado.' },
  purificar: { name: 'Purificar', mp: 3, type: 'cure', cures: ['poison', 'sleep'], target: 'ally', fx: 'heal', field: true, desc: 'Cura el veneno y el sueño de un aliado.' },
  egida: { name: 'Égida', mp: 5, type: 'buff', buff: 'protect', turns: 4, target: 'ally', fx: 'shield', desc: 'Reduce el daño que recibe un aliado durante 4 turnos.' },
  luz_sacra: { name: 'Luz Sacra', mp: 6, type: 'magic', power: 1.8, elem: 'light', target: 'enemy', fx: 'light', desc: 'Luz sagrada contra un enemigo. Temible para los espectros.' },
  bendicion: { name: 'Bendición', mp: 12, type: 'heal', power: 1.5, target: 'allies', fx: 'healAll', field: true, desc: 'Restaura PV de todo el grupo.' },
  revivir: { name: 'Revivir', mp: 10, type: 'revive', revive: 0.4, target: 'allyKO', fx: 'sanctuary', desc: 'Reanima a un aliado caído con parte de sus PV.' },
  martillo_sacro: { name: 'Martillo Sacro', mp: 9, type: 'phys', power: 1.6, elem: 'light', target: 'enemy', fx: 'lightslash', desc: 'Un mazazo bendecido. Elemento luz.' },
  santuario: { name: 'Santuario', type: 'sanctuary', target: 'allies', fx: 'sanctuary', limit: true, desc: 'Ímpetu: cura gran parte de los PV del grupo y reanima a los caídos.' },

  hurtar: { name: 'Hurtar', mp: 0, type: 'steal', target: 'enemy', fx: 'steal', desc: 'Intenta robar algo a un enemigo.' },
  filo_viento: { name: 'Filo de Viento', mp: 4, type: 'phys', power: 1.25, elem: 'wind', target: 'enemy', fx: 'wind', desc: 'Una cuchillada que corta como el viento. Elemento viento.' },
  abanico: { name: 'Abanico', mp: 7, type: 'phys', power: 0.7, target: 'enemies', fx: 'knives', desc: 'Lanza cuchillas contra todos los enemigos.' },
  dardo_somnifero: { name: 'Dardo Somnífero', mp: 5, type: 'status', status: 'sleep', chance: 0.65, target: 'enemy', fx: 'dart', desc: 'Un dardo untado en adormidera. Duerme a un enemigo.' },
  // Capítulo III
  estocada_faro: { name: 'Estocada del Faro', mp: 12, type: 'phys', power: 2.1, elem: 'light', target: 'enemy', fx: 'lightslash', desc: 'Una estocada recta como el haz del faro. Elemento luz.' },
  pira: { name: 'Pira', mp: 16, type: 'magic', power: 2.7, elem: 'fire', target: 'enemy', fx: 'fire', desc: 'Una columna de fuego contra un enemigo.' },
  vigilia: { name: 'Vigilia', mp: 14, type: 'buff', buff: 'protect', turns: 3, target: 'allies', fx: 'shield', desc: 'Una plegaria de Piedragris: protege a todo el grupo durante 3 turnos.' },
  rafaga_cortes: { name: 'Ráfaga de Cortes', mp: 9, type: 'phys', power: 0.62, hits: 3, target: 'enemy', fx: 'slash2', desc: 'Tres cortes tan rápidos que parecen uno.' },
  vendaval: { name: 'Vendaval', type: 'phys', power: 2.2, elem: 'wind', target: 'enemies', fx: 'gale', limit: true, desc: 'Ímpetu: un torbellino de cuchillas contra todos los enemigos.' },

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
  aliento_gelido: { name: 'Aliento Gélido', type: 'magic', power: 0.8, elem: 'ice', target: 'enemies', fx: 'ice' },
  carambano: { name: 'Carámbano', type: 'magic', power: 1.5, elem: 'ice', target: 'enemy', fx: 'ice' },
  graznido: { name: 'Graznido', type: 'magic', power: 0.7, target: 'enemies', fx: 'wave' },
  golpe_sismico: { name: 'Golpe Sísmico', type: 'phys', power: 1.6, target: 'enemy', fx: 'slash' },
  luz_errante: { name: 'Luz Errante', type: 'magic', power: 1.4, elem: 'light', target: 'enemy', fx: 'light' },
  canto_velador: { name: 'Canto del Velador', type: 'status', status: 'sleep', chance: 0.45, target: 'enemy', fx: 'spores' },
  tormenta_nieve: { name: 'Tormenta de Nieve', type: 'magic', power: 1.0, elem: 'ice', target: 'enemies', fx: 'ice' },
  puno_piedra: { name: 'Puño de Piedra', type: 'phys', power: 1.5, target: 'enemy', fx: 'slash' },
  haz_runico: { name: 'Haz Rúnico', type: 'magic', power: 1.7, target: 'enemy', fx: 'light' },
  temblor: { name: 'Temblor', type: 'magic', power: 0.9, target: 'enemies', fx: 'wave' },
  descarga: { name: 'Descarga del Núcleo', type: 'magic', power: 1.9, elem: 'thunder', target: 'enemies', fx: 'thunder' },
  cargar_nucleo: { name: 'Carga', type: 'special', target: 'self', fx: 'summon' },
  reconstruir: { name: 'Reconstruir', type: 'special', target: 'self', fx: 'summon' },
  // Capítulo III
  ascuas: { name: 'Ascuas', type: 'magic', power: 0.8, elem: 'fire', target: 'enemies', fx: 'fireAll' },
  picado: { name: 'Picado', type: 'phys', power: 1.6, target: 'enemy', fx: 'claw' },
  rugido_piedra: { name: 'Rugido de Piedra', type: 'magic', power: 0.9, target: 'enemies', fx: 'wave' },
  letania: { name: 'Letanía', type: 'status', status: 'sleep', chance: 0.45, target: 'enemy', fx: 'mist' },
  sombra_sacra: { name: 'Sombra Sacra', type: 'magic', power: 1.6, elem: 'dark', target: 'enemy', fx: 'drain' },
  cera_ardiente: { name: 'Cera Ardiente', type: 'magic', power: 1.6, elem: 'fire', target: 'enemy', fx: 'fire' },
  apagon: { name: 'Apagón', type: 'magic', power: 0.8, elem: 'dark', target: 'enemies', fx: 'eclipse' },
  pagina_cortante: { name: 'Página Cortante', type: 'phys', power: 1.3, target: 'enemy', fx: 'slash' },
  glosa_helada: { name: 'Glosa Helada', type: 'magic', power: 1.5, elem: 'ice', target: 'enemy', fx: 'ice' },
  glosa_oscura: { name: 'Glosa Oscura', type: 'magic', power: 1.5, elem: 'dark', target: 'enemy', fx: 'drain' },
  mancha: { name: 'Mancha de Tinta', type: 'magic', power: 0.8, elem: 'dark', target: 'enemies', fx: 'mist' },
  latigo: { name: 'Látigo de Zarza', type: 'phys', power: 1.5, target: 'enemy', fx: 'slash' },
  espinas: { name: 'Lluvia de Espinas', type: 'phys', power: 0.75, target: 'enemies', fx: 'knives', status: 'poison', chance: 0.3 },
  ceniza: { name: 'Ceniza', type: 'magic', power: 0.95, elem: 'dark', target: 'enemies', fx: 'mist' },
  olvido: { name: 'Olvido', type: 'status', status: 'sleep', chance: 0.5, target: 'enemy', fx: 'spores' },
  sentencia: { name: 'Sentencia de Ceniza', type: 'magic', power: 2.3, elem: 'dark', target: 'enemies', fx: 'eclipse' },
  abrir_libro: { name: 'Lectura Prohibida', type: 'special', target: 'self', fx: 'summon' },
  invocar_tomos: { name: 'Biblioteca Viva', type: 'special', target: 'self', fx: 'summon' },
  desencuadernar: { name: 'Desencuadernar', type: 'special', target: 'self', fx: 'summon' },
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

  // ---------------------------------------------------------------- Capítulo II
  bomba_escarcha: { name: 'Bomba de Escarcha', kind: 'item', price: 110, target: 'enemy', battle: true, field: false, effect: { damage: 170, elem: 'ice' }, desc: 'Inflige daño de hielo a un enemigo.' },

  sable_viajero: { name: 'Sable de viajero', kind: 'weapon', wtype: 'sword', price: 780, stats: { atk: 20 }, desc: 'Hoja curva de acero de montaña, ligera y afilada.' },
  hoja_velador: { name: 'Hoja del Velador', kind: 'weapon', wtype: 'sword', price: 2400, stats: { atk: 26, res: 3 }, elem: 'light', desc: 'La espada de un antiguo guardián de Ostrael. Ataque de luz.' },
  baculo_cristal: { name: 'Báculo de cristal', kind: 'weapon', wtype: 'staff', price: 760, stats: { atk: 3, mag: 16 }, desc: 'Un cristal de hielo eterno engastado en abedul.' },
  maza_runica: { name: 'Maza rúnica', kind: 'weapon', wtype: 'mace', price: 800, stats: { atk: 18, mag: 4 }, desc: 'Las runas de su cabeza brillan al golpear.' },
  daga_hueso: { name: 'Daga de hueso', kind: 'weapon', wtype: 'dagger', price: 80, stats: { atk: 7 }, desc: 'Tallada a mano. Ha visto más ruinas que tú.' },
  daga_acero: { name: 'Daga de acero', kind: 'weapon', wtype: 'dagger', price: 600, stats: { atk: 14, spd: 1 }, desc: 'Equilibrada para lanzar y para cortar.' },
  colmillo_viento: { name: 'Colmillo de viento', kind: 'weapon', wtype: 'dagger', price: 1800, stats: { atk: 20, spd: 2 }, elem: 'wind', desc: 'Silba al cortar el aire. Ataque de viento.' },

  chaleco: { name: 'Chaleco de exploradora', kind: 'armor', atype: 'light', price: 90, stats: { def: 5, spd: 1 }, desc: 'Lleno de bolsillos, todos con algo dentro.' },
  abrigo_pieles: { name: 'Abrigo de pieles', kind: 'armor', atype: 'light', price: 560, stats: { def: 12, res: 3 }, desc: 'Pieles curtidas que no dejan pasar el frío.' },
  tunica_escarcha: { name: 'Túnica de escarcha', kind: 'armor', atype: 'robe', price: 580, stats: { def: 7, res: 11 }, desc: 'Tejida con lana de cabra de las cumbres.' },
  loriga: { name: 'Loriga de escamas', kind: 'armor', atype: 'heavy', price: 860, stats: { def: 17, spd: -1 }, desc: 'Escamas de acero cosidas sobre cuero.' },

  bufanda: { name: 'Bufanda de lana', kind: 'acc', price: 320, stats: { res: 3 }, immune: ['sleep'], desc: 'Abriga tanto que no hay manera de dormirse. Protege del sueño.' },
  talisman_velador: { name: 'Talismán del Velador', kind: 'acc', price: 1200, stats: { mag: 5, res: 5, mp: 10 }, desc: 'Un sol de bronce gastado. Aún guarda algo de calor.' },

  lente: { name: 'Lente de Teodoro', kind: 'key', desc: 'Una lente de faro. Concentra la luz del farol en un haz.' },

  // ---------------------------------------------------------------- Capítulo III
  bomba_ignea: { name: 'Bomba Ígnea', kind: 'item', price: 190, target: 'enemy', battle: true, field: false, effect: { damage: 280, elem: 'fire' }, desc: 'Pólvora y brea. Inflige mucho daño de fuego a un enemigo.' },

  espada_peregrino: { name: 'Espada de peregrino', kind: 'weapon', wtype: 'sword', price: 2900, stats: { atk: 32 }, desc: 'Sencilla y recia, como los caminos de la montaña.' },
  filo_visperas: { name: 'Filo de Vísperas', kind: 'weapon', wtype: 'sword', price: 4600, stats: { atk: 37, res: 4 }, elem: 'light', desc: 'Forjada para la guardia del monasterio. Ataque de luz.' },
  baculo_tejo: { name: 'Báculo de tejo', kind: 'weapon', wtype: 'staff', price: 2700, stats: { atk: 4, mag: 21 }, desc: 'Madera del tejo del claustro, que tiene más años que el propio monasterio.' },
  cetro_ambar: { name: 'Cetro de ámbar', kind: 'weapon', wtype: 'staff', price: 4400, stats: { atk: 5, mag: 25, mp: 15 }, desc: 'Dentro del ámbar duerme una chispa que no se apaga.' },
  maza_campanero: { name: 'Maza de campanero', kind: 'weapon', wtype: 'mace', price: 2800, stats: { atk: 24, mag: 6 }, desc: 'Un badajo de campana con mango. Suena a gloria.' },
  lucero_prior: { name: 'Lucero del prior', kind: 'weapon', wtype: 'mace', price: 4500, stats: { atk: 29, mag: 9 }, desc: 'La maza ceremonial de los priores de Piedragris.' },
  daga_cuervo: { name: 'Daga de cuervo', kind: 'weapon', wtype: 'dagger', price: 2600, stats: { atk: 25, spd: 2 }, desc: 'Negra y curva como un pico.' },
  estilete_archivo: { name: 'Estilete del archivo', kind: 'weapon', wtype: 'dagger', price: 4300, stats: { atk: 30, spd: 3 }, desc: 'Un abrecartas demasiado afilado para abrir sólo cartas.' },

  cuero_ibice: { name: 'Cuero de íbice', kind: 'armor', atype: 'light', price: 2400, stats: { def: 17, res: 4 }, desc: 'Piel de las cabras de roca, flexible y dura.' },
  habito_vigilia: { name: 'Hábito de vigilia', kind: 'armor', atype: 'robe', price: 2400, stats: { def: 11, res: 15 }, desc: 'Lo visten los monjes que velan de noche. Abriga el alma.' },
  coraza_gris: { name: 'Coraza de Piedragris', kind: 'armor', atype: 'heavy', price: 3100, stats: { def: 23, spd: -1 }, desc: 'Placas de acero gris con el sello del monasterio.' },

  rosario: { name: 'Rosario de ámbar', kind: 'acc', price: 1500, stats: { res: 7, mp: 12 }, desc: 'Cuentas de ámbar gastadas de tanto rezar.' },
  cascabel: { name: 'Cascabel de plata', kind: 'acc', price: 1600, stats: { spd: 4 }, desc: 'Su tintineo marca el paso. Cuesta quedarse quieto.' },
  pluma_ceniza: { name: 'Pluma de ceniza', kind: 'acc', price: 3000, stats: { mag: 8, res: 4 }, desc: 'La pluma de la Bibliotecaria. Todavía escribe sola.' },

  llave_archivo: { name: 'Llave del archivo', kind: 'key', desc: 'Una llave de hierro negro. Abre el archivo prohibido de Piedragris.' },
  tomo_alba: { name: 'Crónica del Primer Alba', kind: 'key', desc: 'Cuenta cómo se encendió la primera Llama.' },
  tomo_cadena: { name: 'Tratado de la Cadena', kind: 'key', desc: 'Un libro sellado con una cadena de plata. Habla de la Noche Antigua.' },
  tomo_precio: { name: 'Libro de los Fareros', kind: 'key', desc: 'Una lista de nombres. Junto a cada uno, un número de años.' },
};

export const SHOP = ['pocion', 'remedio', 'brasa', 'bomba', 'espada_hierro', 'baculo_roble', 'lucero', 'jubon', 'tunica_enc', 'cota', 'brazal', 'cinta'];
// Con el camino del este abierto, Bartolo trae algo más de género.
export const SHOP_CH2 = ['pocion', 'pocion_alta', 'remedio', 'brasa', 'bomba', 'espada_hierro', 'baculo_roble', 'lucero', 'daga_acero', 'jubon', 'tunica_enc', 'cota', 'brazal', 'cinta'];
// Bastián, el ermitaño del Paso de Escarcha.
// Fray Lino, en el patio de Piedragris.
export const SHOP_LINO = ['pocion', 'pocion_alta', 'eter', 'remedio', 'brasa', 'bomba_ignea', 'espada_peregrino', 'baculo_tejo', 'maza_campanero', 'daga_cuervo', 'cuero_ibice', 'habito_vigilia', 'coraza_gris', 'rosario', 'cascabel'];
// Bartolo, en el Capítulo III.
export const SHOP_CH3 = ['pocion', 'pocion_alta', 'eter', 'remedio', 'brasa', 'bomba', 'bomba_escarcha', 'sable_viajero', 'baculo_cristal', 'maza_runica', 'daga_acero', 'abrigo_pieles', 'tunica_escarcha', 'loriga', 'bufanda'];
export const SHOP_PASO = ['pocion', 'pocion_alta', 'eter', 'remedio', 'brasa', 'bomba_escarcha', 'sable_viajero', 'baculo_cristal', 'maza_runica', 'daga_acero', 'abrigo_pieles', 'tunica_escarcha', 'loriga', 'bufanda'];

// ------------------------------------------------------------------ Enemigos
export const ENEMIES = {
  babosa: {
    name: 'Babosa Umbría', sprite: 'slime', hp: 36, atk: 11, def: 6, mag: 4, res: 4, spd: 6, exp: 6, gold: 6,
    weak: ['fire'], drops: [['pocion', 0.15]],
    ai: [['attack', 3], ['acido', 1]],
  },
  murcielago: {
    name: 'Murciélago Ceniza', sprite: 'bat', hp: 26, atk: 12, def: 4, mag: 6, res: 6, spd: 16, evade: 0.15, exp: 7, gold: 6,
    weak: ['thunder', 'light', 'wind'], fly: true, drops: [['remedio', 0.12]],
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

  // ---------------------------------------------------------------- Capítulo II
  lobo_escarcha: {
    name: 'Lobo de Escarcha', sprite: 'frostwolf', hp: 150, atk: 40, def: 22, mag: 10, res: 16, spd: 22, exp: 30, gold: 24,
    weak: ['fire'], resist: ['ice'], drops: [['pocion', 0.2]], steal: 'pocion',
    ai: [['attack', 3], ['mordisco', 1]],
  },
  babosa_gelida: {
    name: 'Babosa Gélida', sprite: 'iceslime', hp: 135, atk: 34, def: 26, mag: 28, res: 20, spd: 10, exp: 27, gold: 20,
    weak: ['fire'], resist: ['ice', 'water'], drops: [['remedio', 0.2]], steal: 'remedio',
    ai: [['attack', 2], ['aliento_gelido', 1]],
  },
  esquirla: {
    name: 'Esquirla Helada', sprite: 'iceshard', hp: 110, atk: 36, def: 20, mag: 34, res: 26, spd: 24, evade: 0.1, exp: 32, gold: 22,
    weak: ['fire', 'thunder'], immune: ['ice'], fly: true, drops: [['eter', 0.06]], steal: 'bomba_escarcha',
    ai: [['attack', 1], ['carambano', 2]],
  },
  cuervo: {
    name: 'Cuervo de Ostrael', sprite: 'raven', hp: 120, atk: 42, def: 18, mag: 16, res: 18, spd: 28, evade: 0.18, exp: 34, gold: 26,
    weak: ['wind', 'thunder'], fly: true, drops: [['remedio', 0.2]], steal: 'pluma',
    ai: [['picotazo', 3], ['graznido', 1]],
  },
  constructo: {
    name: 'Constructo de Piedra', sprite: 'construct', hp: 220, atk: 46, def: 40, mag: 8, res: 14, spd: 9, exp: 42, gold: 34,
    weak: ['thunder'], resist: ['ice', 'water'], drops: [['pocion_alta', 0.12]], steal: 'pocion_alta',
    ai: [['attack', 2], ['golpe_sismico', 1]],
  },
  velador: {
    name: 'Velador Errante', sprite: 'velador', hp: 140, atk: 24, def: 22, mag: 40, res: 34, spd: 18, exp: 38, gold: 30,
    weak: ['ice', 'wind'], resist: ['light'], immune: ['dark'], physResist: 0.4, fly: true, drops: [['eter', 0.1]], steal: 'eter',
    ai: [['luz_errante', 2], ['canto_velador', 1], ['attack', 1]],
  },
  guardian: {
    name: 'Guardián Hueco', sprite: 'armor2', hp: 240, atk: 50, def: 44, mag: 6, res: 16, spd: 11, exp: 46, gold: 38,
    weak: ['thunder'], resist: ['ice'], drops: [['pocion_alta', 0.15]], steal: 'brasa',
    ai: [['attack', 2], ['tajo_pesado', 1]],
  },
  garra_blanca: {
    name: 'Garra Blanca', sprite: 'frostalpha', hp: 900, atk: 48, def: 26, mag: 24, res: 22, spd: 20, exp: 220, gold: 300,
    weak: ['fire'], resist: ['ice'], boss: true, drops: [['pocion_alta', 1]], steal: 'abrigo_pieles',
    ai: [['attack', 3], ['mordisco', 2], ['tormenta_nieve', 1], ['aullido', 1, 'once']],
  },
  centinela: {
    name: 'Centinela de Ostrael', sprite: 'sentinel', hp: 1900, atk: 46, def: 30, mag: 40, res: 26, spd: 12, exp: 760, gold: 900,
    weak: ['thunder'], resist: ['ice'], immune: ['dark'], boss: true, custom: 'centinela', steal: 'talisman_velador',
    ai: [['haz_runico', 2], ['temblor', 1]],
  },
  brazo: {
    name: 'Brazo del Centinela', sprite: 'fist', hp: 420, atk: 44, def: 34, mag: 10, res: 16, spd: 13, exp: 0, gold: 0,
    weak: ['thunder'], resist: ['ice'], immune: ['dark'], boss: true, custom: 'brazo', fly: true,
    ai: [['puno_piedra', 3], ['attack', 1]],
  },

  // ---------------------------------------------------------------- Capítulo III
  lobo_ceniza: {
    name: 'Lobo de Ceniza', sprite: 'ashwolf', hp: 230, atk: 54, def: 30, mag: 22, res: 20, spd: 24, exp: 48, gold: 34,
    weak: ['ice', 'water'], resist: ['fire'], drops: [['pocion_alta', 0.12]], steal: 'bomba',
    ai: [['attack', 3], ['mordisco', 1], ['ascuas', 1]],
  },
  halcon: {
    name: 'Halcón Pardo', sprite: 'hawk', hp: 180, atk: 56, def: 24, mag: 18, res: 22, spd: 32, evade: 0.18, exp: 46, gold: 32,
    weak: ['wind', 'thunder'], fly: true, drops: [['remedio', 0.2]], steal: 'pluma',
    ai: [['picotazo', 3], ['picado', 1]],
  },
  gargola_campanario: {
    name: 'Gárgola del Campanario', sprite: 'gargoyle2', hp: 260, atk: 52, def: 38, mag: 32, res: 24, spd: 14, exp: 54, gold: 40,
    weak: ['thunder'], resist: ['ice', 'water'], fly: true, drops: [['eter', 0.08]], steal: 'eter',
    ai: [['picotazo', 2], ['rugido_piedra', 1]],
  },
  sombra_orante: {
    name: 'Sombra Orante', sprite: 'monkshade', hp: 200, atk: 30, def: 26, mag: 48, res: 40, spd: 20, exp: 52, gold: 36,
    weak: ['light', 'fire'], immune: ['dark'], physResist: 0.4, fly: true, drops: [['remedio', 0.2]], steal: 'rosario',
    ai: [['sombra_sacra', 2], ['letania', 1], ['attack', 1]],
  },
  cirio: {
    name: 'Cirio Errante', sprite: 'candle', hp: 190, atk: 40, def: 28, mag: 50, res: 30, spd: 22, exp: 50, gold: 38,
    weak: ['ice', 'water', 'wind'], resist: ['fire'], fly: true, drops: [['eter', 0.08]], steal: 'bomba_ignea',
    ai: [['cera_ardiente', 2], ['apagon', 1]],
  },
  celador: {
    name: 'Celador Vacío', sprite: 'armor3', hp: 300, atk: 60, def: 50, mag: 8, res: 20, spd: 12, exp: 58, gold: 46,
    weak: ['thunder'], resist: ['ice'], drops: [['pocion_alta', 0.15]], steal: 'pocion_alta',
    ai: [['attack', 2], ['tajo_pesado', 1]],
  },
  grimorio: {
    name: 'Grimorio Errante', sprite: 'bookwing', hp: 170, atk: 44, def: 24, mag: 54, res: 36, spd: 26, exp: 54, gold: 40,
    weak: ['fire'], resist: ['dark'], fly: true, drops: [['eter', 0.1]], steal: 'eter',
    ai: [['pagina_cortante', 2], ['glosa_helada', 1], ['glosa_oscura', 1]],
  },
  tinta: {
    name: 'Tinta Viva', sprite: 'inkslime', hp: 260, atk: 52, def: 34, mag: 40, res: 30, spd: 14, exp: 56, gold: 42,
    weak: ['fire', 'thunder'], resist: ['water', 'dark'], drops: [['remedio', 0.25]], steal: 'remedio',
    ai: [['attack', 2], ['acido', 1], ['mancha', 1]],
  },
  brote: {
    name: 'Brote Umbrío', sprite: 'sprout', hp: 320, atk: 48, def: 30, mag: 36, res: 26, spd: 16, exp: 60, gold: 40,
    weak: ['fire', 'light'], immune: ['dark'], drops: [['remedio', 0.3]], steal: 'remedio',
    ai: [['attack', 2], ['esporas', 1]],
  },
  zarza: {
    name: 'Zarza Umbría', sprite: 'bramble', hp: 2200, atk: 58, def: 34, mag: 46, res: 30, spd: 14, exp: 900, gold: 800,
    weak: ['fire', 'light'], immune: ['dark'], boss: true, drops: [['pocion_alta', 1]], steal: 'cascabel',
    ai: [['latigo', 3], ['espinas', 2], ['absorber', 1]],
  },
  bibliotecaria: {
    name: 'Bibliotecaria de Ceniza', sprite: 'librarian', hp: 3400, atk: 42, def: 30, mag: 60, res: 40, spd: 16, exp: 1400, gold: 1200,
    weak: ['fire'], resist: ['ice'], immune: ['dark'], boss: true, custom: 'bibliotecaria', steal: 'pluma_ceniza',
    ai: [['glosa_oscura', 2], ['ceniza', 1], ['olvido', 1]],
  },
  tomo: {
    name: 'Tomo Animado', sprite: 'bookwing', hp: 240, atk: 46, def: 26, mag: 50, res: 34, spd: 22, exp: 0, gold: 0,
    weak: ['fire'], resist: ['dark'], fly: true,
    ai: [['pagina_cortante', 2], ['glosa_helada', 1], ['glosa_oscura', 1]],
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

  // Paso de Escarcha
  p1: ['lobo_escarcha', 'lobo_escarcha'],
  p2: ['babosa_gelida', 'babosa_gelida', 'esquirla'],
  p3: ['esquirla', 'esquirla'],
  p4: ['lobo_escarcha', 'babosa_gelida'],
  p5: ['lobo_escarcha', 'esquirla', 'lobo_escarcha'],
  p6: ['babosa_gelida', 'lobo_escarcha', 'esquirla'],
  garra: ['lobo_escarcha', 'garra_blanca', 'lobo_escarcha'],
  // Ruinas de Ostrael
  o1: ['cuervo', 'cuervo'],
  o2: ['constructo'],
  o3: ['cuervo', 'constructo'],
  o4: ['velador', 'velador'],
  o5: ['cuervo', 'cuervo', 'cuervo'],
  o6: ['constructo', 'velador'],
  // Cripta de los Veladores
  c1: ['guardian'],
  c2: ['velador', 'guardian'],
  c3: ['velador', 'velador', 'velador'],
  c4: ['guardian', 'constructo'],
  c5: ['constructo', 'velador', 'constructo'],
  centinela: ['brazo', 'centinela', 'brazo'],
  // Sendero de Piedragris
  s1: ['lobo_ceniza', 'lobo_ceniza'],
  s2: ['halcon', 'halcon'],
  s3: ['lobo_ceniza', 'halcon'],
  s4: ['halcon', 'lobo_ceniza', 'halcon'],
  s5: ['gargola_campanario', 'halcon'],
  s6: ['lobo_ceniza', 'gargola_campanario', 'lobo_ceniza'],
  // Patio del monasterio
  m1: ['sombra_orante', 'sombra_orante'],
  m2: ['gargola_campanario', 'sombra_orante'],
  m3: ['sombra_orante', 'halcon', 'sombra_orante'],
  zarza: ['brote', 'zarza', 'brote'],
  // Claustro
  k1: ['celador'],
  k2: ['cirio', 'cirio'],
  k3: ['sombra_orante', 'cirio'],
  k4: ['celador', 'sombra_orante'],
  k5: ['cirio', 'sombra_orante', 'cirio'],
  // Archivo prohibido
  a1: ['grimorio', 'grimorio'],
  a2: ['tinta', 'grimorio'],
  a3: ['celador', 'tinta'],
  a4: ['grimorio', 'cirio', 'grimorio'],
  a5: ['tinta', 'tinta'],
  a6: ['celador', 'grimorio', 'tinta'],
  biblio: ['bibliotecaria'],
};

// Posiciones fijas para formaciones especiales (en lugar del reparto automático).
export const FORMATION_POS = {
  centinela: [[34, 92], [92, 108], [150, 92]],
  zarza: [[34, 96], [92, 108], [150, 96]],
  biblio: [[88, 108]],
};

// Dónde aparecen los tomos que invoca la Bibliotecaria.
export const TOME_POS = [[34, 76], [150, 80], [140, 118]];
