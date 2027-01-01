// Diario de misión: el objetivo actual según lo que ya ha pasado en la partida.
// Se recorre en orden y gana la primera entrada cuyo indicador todavía no esté puesto.
import { G } from './state.js';

const STEPS = [
  ['mirelJoined', 'Busca a Mirel: vive al este de la aldea, cruzando el puente.'],
  ['faroEnter', 'Sube por el Bosque Susurrante, al norte de la aldea, hasta el faro.'],
  ['gateOpen', 'Enciende los tres braseros del faro para abrir la reja.'],
  ['dawn', 'Sube a lo alto del faro y encuentra a Teodoro.'],
  ['ch2', 'Habla con Teodoro en lo alto del faro.'],
  ['yaraJoined', 'Cruza el Paso de Escarcha: el camino sale por el este de la aldea.'],
  ['ostraelEnter', 'Sigue el paso hacia el norte, hasta las ruinas de Ostrael.'],
  ['ostraelDoor', 'Abre la puerta del templo: dicen que en Ostrael las puertas se abren con luz.'],
  ['cryptSeal', 'Guía la luz por la cripta para romper el sello del fondo.'],
  ['cleared2', 'Alcanza al hombre de la capa gris.'],
];

export function objective() {
  for (const [flag, text] of STEPS) if (!G.flag(flag)) return text;
  return 'Fin del Capítulo II. La historia continuará...';
}
