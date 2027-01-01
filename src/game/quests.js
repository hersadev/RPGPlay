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
  ['ch3', 'Vuelve a Brisaval.'],
  ['senderoTop', 'Sube por el sendero del oeste de la aldea hasta el monasterio de Piedragris.'],
  ['zarzaDone', 'Despeja la entrada del claustro, al norte del patio.'],
  ['bellHint', 'Busca al abad Severo en el claustro.'],
  ['monksAwake', 'Despierta a los monjes con las campanas de la capilla.'],
  ['archivoEnter', 'Baja al archivo por la escalera de la capilla.'],
  ['tomesPlaced', 'Encuentra los tres tomos del archivo y colócalos en sus atriles.'],
  ['cleared3', 'Adéntrate en el corazón del archivo.'],
];

export function objective() {
  for (const [flag, text] of STEPS) if (!G.flag(flag)) return text;
  return 'Fin del Capítulo III. La historia continuará...';
}
