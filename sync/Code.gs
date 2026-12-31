// Ecos del Alba: sincronización de partidas en una hoja de Google.
//
// Se pega en Extensiones → Apps Script de la hoja y se publica como aplicación web
// (Ejecutar como: yo · Quién tiene acceso: cualquier usuario). Instrucciones en sync/README.md.
//
// La hoja «Partidas» guarda una fila por ranura:
//   Ranura | Guardada | savedAt | Datos (JSON de la partida)
// La hoja «Historial» guarda las partidas que perdieron frente a otra más reciente de otro
// dispositivo, para poder recuperarlas con el menú Ecos del Alba → Restaurar la partida
// seleccionada. Sustituir el guardado anterior del mismo dispositivo no se archiva: es avanzar.
//
//   Ranura | Guardada | savedAt | Archivada | Motivo | Datos
//
// La clave no va en este código: se guarda en Configuración del proyecto → Propiedades
// del script, con el nombre CLAVE. Así no se pierde al pegar una versión nueva del script.

const HOJA = 'Partidas';
const HISTORIAL = 'Historial';
const RANURAS = 3;
// Copias que se conservan de cada ranura en el historial; las más antiguas se borran.
const COPIAS = 10;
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
  return obtenerHoja(HOJA, ['Ranura', 'Guardada', 'savedAt', 'Datos'], (h) => {
    for (let i = 0; i < RANURAS; i++) h.getRange(i + 2, 1).setValue(i + 1);
  });
}

function historial() {
  return obtenerHoja(HISTORIAL, ['Ranura', 'Guardada', 'savedAt', 'Archivada', 'Motivo', 'Datos']);
}

function obtenerHoja(nombre, cabecera, preparar) {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const h = libro.getSheetByName(nombre);
  if (h) return h;
  // Dos dispositivos pueden llegar a la vez la primera vez: sólo uno debe crearla.
  return conCerrojo(() => {
    let nueva = libro.getSheetByName(nombre);
    if (nueva) return nueva;
    nueva = libro.insertSheet(nombre);
    nueva.getRange(1, 1, 1, cabecera.length).setValues([cabecera]).setFontWeight('bold');
    nueva.setFrozenRows(1);
    if (preparar) preparar(nueva);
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

  const h = hoja(), hh = historial();
  // Evita que dos dispositivos escriban a la vez y uno pise al otro.
  return conCerrojo(() => escribir(h, hh, ranura, partida, datos));
}

// Gana la partida más reciente; la que pierde se copia al historial. Llamar con el cerrojo.
function escribir(h, hh, ranura, partida, datos) {
  const savedAt = partida.savedAt;
  const fila = h.getRange(ranura + 2, 1, 1, 4);
  const valores = fila.getValues()[0];
  const actual = Number(valores[2]) || 0;
  if (savedAt === actual) return { ok: true, guardada: false, savedAt: actual };
  if (savedAt < actual) {
    archivar(hh, ranura, savedAt, datos, 'descartada');
    return { ok: true, guardada: false, savedAt: actual };
  }
  if (valores[3] && !mismoDispositivo(String(valores[3]), partida)) {
    archivar(hh, ranura, actual, String(valores[3]), 'sustituida');
  }
  fila.setValues([[ranura + 1, new Date(savedAt), savedAt, datos]]);
  return { ok: true, guardada: true, savedAt: savedAt };
}

// Las partidas sin dispositivo (guardadas con versiones anteriores del juego) se archivan siempre.
function mismoDispositivo(datosActuales, partida) {
  if (!partida.device) return false;
  try { return JSON.parse(datosActuales).device === partida.device; } catch (err) { return false; }
}

function archivar(hh, ranura, savedAt, datos, motivo) {
  const n = hh.getLastRow() - 1;
  const filas = n > 0 ? hh.getRange(2, 1, n, 3).getValues() : [];
  // La misma partida puede llegar más de una vez (por ejemplo, al reintentar): se guarda una.
  if (filas.some((f) => Number(f[0]) === ranura + 1 && Number(f[2]) === savedAt)) return;
  hh.appendRow([ranura + 1, savedAt ? new Date(savedAt) : '', savedAt, new Date(), motivo, datos]);

  // Se conservan las COPIAS últimas de esta ranura; las filas van en orden de llegada.
  const mias = [];
  filas.forEach((f, i) => { if (Number(f[0]) === ranura + 1) mias.push(i + 2); });
  const sobran = mias.length + 1 - COPIAS;
  for (let k = sobran - 1; k >= 0; k--) hh.deleteRow(mias[k]); // de abajo arriba
}

// ------------------------------------------------------------------ Recuperar partidas

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Ecos del Alba')
    .addItem('Restaurar la partida seleccionada', 'restaurar')
    .addToUi();
}

// Devuelve a su ranura la partida de la fila seleccionada en «Historial». La que había en la
// ranura pasa al historial, y los dispositivos reciben la restaurada al sincronizar.
function restaurar() {
  const ui = SpreadsheetApp.getUi();
  const hojaActiva = SpreadsheetApp.getActiveSheet();
  const fila = hojaActiva.getActiveRange() ? hojaActiva.getActiveRange().getRow() : 0;
  if (hojaActiva.getName() !== HISTORIAL || fila < 2) {
    ui.alert('Selecciona en la hoja «Historial» la fila de la partida que quieres recuperar.');
    return;
  }
  const hh = historial();
  const valores = hh.getRange(fila, 1, 1, 6).getValues()[0];
  const ranura = Number(valores[0]) - 1;
  let partida = null;
  try { partida = JSON.parse(valores[5]); } catch (err) { /* se avisa abajo */ }
  if (!Number.isInteger(ranura) || ranura < 0 || ranura >= RANURAS || !esPartida(partida)) {
    ui.alert('Esa fila no contiene una partida válida.');
    return;
  }
  const respuesta = ui.alert('Restaurar partida',
    '¿Poner esta partida en la ranura ' + (ranura + 1) + '? La que hay ahora se copiará al historial.',
    ui.ButtonSet.YES_NO);
  if (respuesta !== ui.Button.YES) return;

  const h = hoja();
  conCerrojo(() => {
    // Tiene que ser más reciente que la actual para ganar en todos los dispositivos.
    const actual = Number(h.getRange(ranura + 2, 3).getValue()) || 0;
    partida.savedAt = Math.max(Date.now(), actual + 1);
    delete partida.device; // así la que había se archiva siempre
    escribir(h, hh, ranura, partida, JSON.stringify(partida));
  });
  ui.alert('Partida restaurada. Los dispositivos la recibirán en su próxima sincronización.');
}

// ------------------------------------------------------------------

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
