// Ecos del Alba: sincronización de partidas en una hoja de Google.
//
// Se pega en Extensiones → Apps Script de la hoja y se publica como aplicación web
// (Ejecutar como: yo · Quién tiene acceso: cualquier usuario). Instrucciones en sync/README.md.
//
// La hoja «Partidas» guarda una fila por ranura:
//   Ranura | Guardada | savedAt | Datos (JSON de la partida)
//
// La clave no va en este código: se guarda en Configuración del proyecto → Propiedades
// del script, con el nombre CLAVE. Así no se pierde al pegar una versión nueva del script.

const HOJA = 'Partidas';
const RANURAS = 3;
// Una celda de Sheets admite 50.000 caracteres como máximo.
const MAX_DATOS = 50000;

function doPost(e) {
  try {
    let pet;
    try { pet = JSON.parse(e.postData.contents); } catch (err) { return responder({ ok: false, error: 'peticion' }); }
    const clave = PropertiesService.getScriptProperties().getProperty('CLAVE');
    if (!clave) return responder({ ok: false, error: 'sin-clave' });
    if (!pet || pet.clave !== clave) return responder({ ok: false, error: 'clave' });

    if (pet.accion === 'leer') return responder({ ok: true, partidas: leer() });
    if (pet.accion === 'guardar') return responder(guardar(pet.ranura, pet.partida));
    return responder({ ok: false, error: 'accion' });
  } catch (err) {
    // Sin esto Google responde con una página HTML de error y el juego no sabe qué ha pasado.
    console.error(err);
    return responder({ ok: false, error: (err && err.codigo) || 'servidor' });
  }
}

// Abrir la URL en el navegador sólo confirma que está publicada; no devuelve partidas.
function doGet() {
  return responder({ ok: true, juego: 'Ecos del Alba' });
}

function hoja() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const h = libro.getSheetByName(HOJA);
  if (h) return h;
  // Dos dispositivos pueden llegar a la vez la primera vez: sólo uno debe crearla.
  return conCerrojo(() => {
    let nueva = libro.getSheetByName(HOJA);
    if (nueva) return nueva;
    nueva = libro.insertSheet(HOJA);
    nueva.getRange(1, 1, 1, 4).setValues([['Ranura', 'Guardada', 'savedAt', 'Datos']]).setFontWeight('bold');
    nueva.setFrozenRows(1);
    for (let i = 0; i < RANURAS; i++) nueva.getRange(i + 2, 1).setValue(i + 1);
    return nueva;
  });
}

// Comprueba que algo tiene forma de partida antes de guardarlo o devolverlo.
function esPartida(p) {
  return !!p && typeof p === 'object' && !Array.isArray(p) &&
    typeof p.savedAt === 'number' && isFinite(p.savedAt) && p.savedAt > 0 &&
    Array.isArray(p.party) && p.party.length > 0 &&
    p.party.every((m) => !!m && typeof m === 'object' && typeof m.id === 'string') &&
    !!p.location && typeof p.location === 'object' && typeof p.location.map === 'string';
}

function leer() {
  const filas = hoja().getRange(2, 1, RANURAS, 4).getValues();
  const partidas = {};
  filas.forEach((f, i) => {
    if (!f[3]) return;
    try {
      const p = JSON.parse(f[3]);
      if (esPartida(p)) partidas[i] = p;
    } catch (err) { /* celda editada a mano: se ignora */ }
  });
  return partidas;
}

function guardar(ranura, partida) {
  if (!Number.isInteger(ranura) || ranura < 0 || ranura >= RANURAS || !esPartida(partida)) {
    return { ok: false, error: 'datos' };
  }
  const datos = JSON.stringify(partida);
  if (datos.length > MAX_DATOS) return { ok: false, error: 'grande' };

  const h = hoja();
  // Evita que dos dispositivos escriban a la vez y uno pise al otro.
  return conCerrojo(() => {
    const fila = h.getRange(ranura + 2, 1, 1, 4);
    const actual = Number(fila.getValues()[0][2]) || 0;
    // Sólo se sobrescribe con una partida más reciente que la guardada.
    if (partida.savedAt <= actual) return { ok: true, guardada: false, savedAt: actual };
    fila.setValues([[ranura + 1, new Date(partida.savedAt), partida.savedAt, datos]]);
    return { ok: true, guardada: true, savedAt: partida.savedAt };
  });
}

function conCerrojo(fn) {
  const cerrojo = LockService.getScriptLock();
  if (!cerrojo.tryLock(10000)) throw Object.assign(new Error('Cerrojo ocupado'), { codigo: 'ocupado' });
  try {
    return fn();
  } finally {
    cerrojo.releaseLock();
  }
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
