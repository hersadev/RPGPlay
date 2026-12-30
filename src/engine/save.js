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
  save(slot, data) { return write('slot' + slot, { ...data, savedAt: Date.now() }); },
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
