// Ecos del Alba: sincronización de partidas en una hoja de Google.
//
// Se pega en Extensiones → Apps Script de la hoja y se publica como aplicación web
// (Ejecutar como: yo · Quién tiene acceso: cualquier usuario). Instrucciones en sync/README.md.
//
// La hoja «Partidas» guarda una fila por ranura:
//   Ranura | Guardada | savedAt | Datos (JSON de la partida)

// Cambia esto por una clave tuya. Es la que escribirás en el juego en cada dispositivo.
const CLAVE = 'cambia-esta-clave';

const HOJA = 'Partidas';
const RANURAS = 3;

function doPost(e) {
  let pet;
  try { pet = JSON.parse(e.postData.contents); } catch (err) { return responder({ ok: false, error: 'peticion' }); }
  if (!pet || pet.clave !== CLAVE) return responder({ ok: false, error: 'clave' });

  if (pet.accion === 'leer') return responder({ ok: true, partidas: leer() });
  if (pet.accion === 'guardar') return responder(guardar(pet.ranura, pet.partida));
  return responder({ ok: false, error: 'accion' });
}

// Abrir la URL en el navegador sólo confirma que está publicada; no devuelve partidas.
function doGet() {
  return responder({ ok: true, juego: 'Ecos del Alba' });
}

function hoja() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let h = libro.getSheetByName(HOJA);
  if (!h) {
    h = libro.insertSheet(HOJA);
    h.getRange(1, 1, 1, 4).setValues([['Ranura', 'Guardada', 'savedAt', 'Datos']]).setFontWeight('bold');
    h.setFrozenRows(1);
    for (let i = 0; i < RANURAS; i++) h.getRange(i + 2, 1).setValue(i + 1);
  }
  return h;
}

function leer() {
  const filas = hoja().getRange(2, 1, RANURAS, 4).getValues();
  const partidas = {};
  filas.forEach((f, i) => {
    if (!f[3]) return;
    try { partidas[i] = JSON.parse(f[3]); } catch (err) { /* celda editada a mano: se ignora */ }
  });
  return partidas;
}

function guardar(ranura, partida) {
  if (!(ranura >= 0 && ranura < RANURAS) || !partida || !partida.savedAt) return { ok: false, error: 'datos' };
  // Evita que dos dispositivos escriban a la vez y uno pise al otro.
  const cerrojo = LockService.getScriptLock();
  cerrojo.waitLock(10000);
  try {
    const fila = hoja().getRange(ranura + 2, 1, 1, 4);
    const actual = Number(fila.getValues()[0][2]) || 0;
    // Sólo se sobrescribe con una partida más reciente que la guardada.
    if (partida.savedAt <= actual) return { ok: true, guardada: false, savedAt: actual };
    fila.setValues([[ranura + 1, new Date(partida.savedAt), partida.savedAt, JSON.stringify(partida)]]);
    return { ok: true, guardada: true, savedAt: partida.savedAt };
  } finally {
    cerrojo.releaseLock();
  }
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
