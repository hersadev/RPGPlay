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

export const Saves = {
  count: SLOT_COUNT,
  load(slot) { return read('slot' + slot); },
  save(slot, data) {
    const d = { ...data, savedAt: Date.now() };
    const ok = write('slot' + slot, d);
    if (ok) Cloud.push(slot, d);
    return ok;
  },
  remove(slot) { try { localStorage.removeItem(PREFIX + 'slot' + slot); } catch { /* sin almacenamiento */ } },
  any() { for (let i = 0; i < SLOT_COUNT; i++) if (this.load(i)) return true; return false; },
  latest() {
    let best = -1, t = -1;
    for (let i = 0; i < SLOT_COUNT; i++) { const s = this.load(i); if (s && s.savedAt > t) { t = s.savedAt; best = i; } }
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
    if (k) write('cloudKey', k); else { try { localStorage.removeItem(PREFIX + 'cloudKey'); } catch { /* nada */ } }
    this.setStatus(k ? 'syncing' : 'off');
    if (k) this.sync();
  },

  setStatus(s) { this.status = s; },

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
    try { await this.call({ accion: 'guardar', ranura: slot, partida: data }); this.setStatus('ok'); }
    catch (e) { this.fail(e); }
  },

  /** Iguala local y nube: baja lo que sea más nuevo allí y sube lo que sea más nuevo aquí. */
  async sync() {
    if (!this.enabled) { this.setStatus('off'); return false; }
    if (this.pending) return this.pending;
    this.setStatus('syncing');
    this.pending = (async () => {
      let changed = false;
      try {
        const { partidas = {} } = await this.call({ accion: 'leer' });
        const uploads = [];
        for (let i = 0; i < SLOT_COUNT; i++) {
          const local = Saves.load(i), remote = isSave(partidas[i]) ? partidas[i] : null;
          const lt = (local && local.savedAt) || 0, rt = (remote && remote.savedAt) || 0;
          if (rt > lt) { write('slot' + i, remote); changed = true; }
          else if (lt > rt) uploads.push(this.call({ accion: 'guardar', ranura: i, partida: local }));
        }
        await Promise.all(uploads);
        if (changed) this.revision++;
        this.setStatus('ok');
      } catch (e) { this.fail(e); }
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
