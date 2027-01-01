// Persistencia en localStorage, tolerante a fallos (modo privado, cuotas, iframes con sandbox).
const PREFIX = 'ecos-del-alba:';
const SLOT_COUNT = 3;

function read(key) {
  try { const v = localStorage.getItem(PREFIX + key); return v ? JSON.parse(v) : null; } catch { return null; }
}
function write(key, val) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); return true; } catch { return false; }
}

export const DEFAULT_SETTINGS = {
  music: 0.7, sfx: 0.8, battleMode: 'wait', battleSpeed: 3, textSpeed: 2,
  alwaysRun: false, pixelPerfect: true, windowColor: 0, shake: true,
};

export const Settings = {
  data: { ...DEFAULT_SETTINGS, ...(read('settings') || {}) },
  save() { write('settings', this.data); },
};

/** Identifica este dispositivo en las partidas, para que la hoja distinga quién sustituye a quién. */
function deviceId() {
  let id = read('device');
  if (!id) { id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); write('device', id); }
  return id;
}

/** Ranura de autoguardado: sólo vive en este dispositivo y no se sube a la nube. */
export const AUTO = 'auto';

export const Saves = {
  count: SLOT_COUNT,
  load(slot) { return read('slot' + slot); },
  saveAuto(data) { return write('slot' + AUTO, { ...data, savedAt: Date.now(), device: deviceId() }); },
  save(slot, data) {
    const d = { ...data, savedAt: Date.now(), device: deviceId() };
    const ok = write('slot' + slot, d);
    if (ok) Cloud.push(slot, d);
    return ok;
  },
  remove(slot) { try { localStorage.removeItem(PREFIX + 'slot' + slot); } catch { /* sin almacenamiento */ } },
  any() { for (let i = 0; i < SLOT_COUNT; i++) if (this.load(i)) return true; return !!this.load(AUTO); },
  /** Ranura más reciente; con withAuto también cuenta el autoguardado. */
  latest(withAuto = false) {
    let best = -1, t = -1;
    const slots = [...Array(SLOT_COUNT).keys(), ...(withAuto ? [AUTO] : [])];
    for (const i of slots) { const s = this.load(i); if (s && s.savedAt > t) { t = s.savedAt; best = i; } }
    return best;
  },
  available() {
    try { localStorage.setItem(PREFIX + 't', '1'); localStorage.removeItem(PREFIX + 't'); return true; } catch { return false; }
  },
};

// ------------------------------------------------------------------ Nube (Google Sheets)
// Copia las ranuras en una hoja de cálculo a través de una aplicación web de Apps Script
// (ver sync/Code.gs). Lo local manda siempre: el juego guarda y carga de localStorage, y
// la nube sólo se usa para igualar dispositivos. En cada ranura gana la partida más reciente.

/**
 * Comprueba que una partida bajada de la nube se puede cargar. La hoja admite ediciones a
 * mano, y una celda con JSON válido pero sin `party` o `location` rompería el juego al cargar.
 * Son las mismas reglas que `esPartida` en sync/Code.gs.
 */
export function isSave(d) {
  return !!d && typeof d === 'object' && !Array.isArray(d) &&
    typeof d.savedAt === 'number' && Number.isFinite(d.savedAt) && d.savedAt > 0 &&
    Array.isArray(d.party) && d.party.length > 0 &&
    d.party.every((m) => !!m && typeof m === 'object' && typeof m.id === 'string') &&
    !!d.location && typeof d.location === 'object' && typeof d.location.map === 'string';
}

/** URL de la aplicación web de Apps Script. Vacía = sincronización desactivada. */
export const SYNC_URL = 'https://script.google.com/macros/s/AKfycbxgiJgDkKN8P36IM7TBygp5BmVRwwcLhLaseeD6yjPZcdrUdGj9Y8qo7-LXMvg_8A03/exec';
const TIMEOUT = 15000;

export const Cloud = {
  /** off: sin clave · syncing · ok · offline: sin red · denied: clave incorrecta · error */
  status: 'off',
  /** Sube cada vez que la nube trae partidas nuevas, para que las pantallas se refresquen. */
  revision: 0,

  get enabled() { return !!(SYNC_URL && this.key); },
  get key() { return read('cloudKey') || ''; },
  setKey(k) {
    k = (k || '').trim();
    if (k !== this.key) write('cloudSafe', {}); // otra clave puede ser otra hoja
    if (k) write('cloudKey', k); else { try { localStorage.removeItem(PREFIX + 'cloudKey'); } catch { /* nada */ } }
    this.setStatus(k ? 'syncing' : 'off');
    if (k) this.sync();
  },

  setStatus(s) { this.status = s; },

  /**
   * savedAt de la partida de cada ranura que ya está a salvo en la nube, en la hoja o en su
   * historial. Sirve para no volver a subir una partida local antes de sustituirla.
   */
  safeAt(slot) { return (read('cloudSafe') || {})[slot] || 0; },
  markSafe(slot, t) { const m = read('cloudSafe') || {}; m[slot] = t; write('cloudSafe', m); },

  async call(body) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT);
    try {
      // text/plain evita la petición previa CORS, que Apps Script no responde.
      const res = await fetch(SYNC_URL, {
        method: 'POST', body: JSON.stringify({ clave: this.key, ...body }),
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal, redirect: 'follow',
      });
      const out = await res.json();
      if (!out.ok) throw Object.assign(new Error(out.error || 'error'), { denied: out.error === 'clave' });
      return out;
    } finally { clearTimeout(timer); }
  },

  fail(e) {
    console.warn('[nube]', e);
    this.setStatus(e && e.denied ? 'denied' : navigator.onLine === false || (e && e.name === 'AbortError') || e instanceof TypeError ? 'offline' : 'error');
  },

  /** Sube una ranura recién guardada. Si falla no pasa nada: la próxima sincronización la subirá. */
  async push(slot, data) {
    if (!this.enabled) return;
    this.setStatus('syncing');
    try {
      // Aunque la nube tenga una más reciente, ésta queda en el historial de la hoja.
      await this.call({ accion: 'guardar', ranura: slot, partida: data });
      this.markSafe(slot, data.savedAt);
      this.setStatus('ok');
    }
    catch (e) { this.fail(e); }
  },

  /**
   * Iguala local y nube: baja lo que sea más nuevo allí y sube lo que sea más nuevo aquí.
   * Ninguna partida se pierde: la que pierde en la nube pasa al historial de la hoja, y una
   * local que la nube no tiene se sube allí antes de sustituirla.
   */
  async sync() {
    if (!this.enabled) { this.setStatus('off'); return false; }
    if (this.pending) return this.pending;
    this.setStatus('syncing');
    this.pending = (async () => {
      let changed = false;
      try {
        const { partidas = {} } = await this.call({ accion: 'leer' });
        const tasks = [];
        for (let i = 0; i < SLOT_COUNT; i++) {
          const local = Saves.load(i), remote = isSave(partidas[i]) ? partidas[i] : null;
          const lt = (local && local.savedAt) || 0, rt = (remote && remote.savedAt) || 0;
          const upload = () => this.call({ accion: 'guardar', ranura: i, partida: local }).then(() => this.markSafe(i, lt));
          if (rt > lt) {
            tasks.push((async () => {
              // Si falla la subida, la partida local se queda como está hasta la próxima vez.
              if (local && isSave(local) && this.safeAt(i) !== lt) await upload();
              // Si se ha guardado mientras se subía, esa partida es más nueva: no se toca.
              if (((Saves.load(i) || {}).savedAt || 0) !== lt) return;
              write('slot' + i, remote); this.markSafe(i, rt); changed = true;
            })());
          } else if (lt > rt) tasks.push(upload());
          else if (lt) this.markSafe(i, lt);
        }
        const results = await Promise.allSettled(tasks);
        const failed = results.find((r) => r.status === 'rejected');
        if (failed) throw failed.reason;
        this.setStatus('ok');
      } catch (e) { this.fail(e); }
      // También si algo falló: las ranuras que sí se bajaron deben verse.
      if (changed) this.revision++;
      return changed;
    })();
    try { return await this.pending; } finally { this.pending = null; }
  },
};

if (typeof addEventListener === 'function') {
  addEventListener('online', () => { if (Cloud.enabled) Cloud.sync(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Cloud.enabled) Cloud.sync(); });
}
if (Cloud.enabled) Cloud.status = 'syncing';
