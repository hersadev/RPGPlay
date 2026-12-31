// Menú principal de pausa y paneles reutilizables (configuración y ranuras de guardado).
import { W, H, fmtTime, clamp } from '../engine/util.js';
import { input } from '../engine/input.js';
import { sfx, Audio } from '../engine/audio.js';
import { drawText, measure, COLORS, wrap } from '../engine/font.js';
import { Settings, Saves, Cloud, SYNC_URL } from '../engine/save.js';
import { ITEMS, SKILLS, STAT_NAMES, CHARS, ELEMENTS } from '../data/db.js';
import { MAPS } from '../data/maps.js';
import { charSprites, memberSprites, battlePose } from '../art/sprites.js';
import { drawWindow, drawCursor, drawBar, ListMenu, THEMES } from './ui.js';
import { G } from './state.js';

// ------------------------------------------------------------------ Configuración
const TEXT_SPEEDS = ['Lenta', 'Normal', 'Rápida', 'Instantánea'];
export class ConfigPanel {
  constructor(onChange) {
    this.onChange = onChange;
    this.index = 0;
    this.rows = [
      { label: 'Música', get: () => Math.round(Settings.data.music * 10), set: (v) => (Settings.data.music = clamp(v, 0, 10) / 10), min: 0, max: 10, bar: true },
      { label: 'Efectos de sonido', get: () => Math.round(Settings.data.sfx * 10), set: (v) => (Settings.data.sfx = clamp(v, 0, 10) / 10), min: 0, max: 10, bar: true },
      { label: 'Modo de combate', get: () => (Settings.data.battleMode === 'wait' ? 0 : 1), set: (v) => (Settings.data.battleMode = v ? 'active' : 'wait'), min: 0, max: 1, names: ['Espera', 'Activo'],
        help: 'Espera: el tiempo se detiene mientras eliges habilidad, objeto u objetivo. Activo: nunca se detiene.' },
      { label: 'Velocidad de combate', get: () => Settings.data.battleSpeed, set: (v) => (Settings.data.battleSpeed = v), min: 1, max: 5, bar: true, help: 'Lo rápido que se llenan las barras de tiempo.' },
      { label: 'Velocidad del texto', get: () => Settings.data.textSpeed, set: (v) => (Settings.data.textSpeed = v), min: 0, max: 3, names: TEXT_SPEEDS },
      { label: 'Correr siempre', get: () => (Settings.data.alwaysRun ? 1 : 0), set: (v) => (Settings.data.alwaysRun = !!v), min: 0, max: 1, names: ['No', 'Sí'], help: 'Si está activo, mantener el botón de correr hace caminar.' },
      { label: 'Escalado', get: () => (Settings.data.pixelPerfect ? 0 : 1), set: (v) => (Settings.data.pixelPerfect = !v), min: 0, max: 1, names: ['Píxel exacto', 'Ajustar'], help: 'Píxel exacto: múltiplos enteros si caben bien, máxima nitidez. Ajustar llena la pantalla.' },
      { label: 'Temblor de pantalla', get: () => (Settings.data.shake ? 1 : 0), set: (v) => (Settings.data.shake = !!v), min: 0, max: 1, names: ['No', 'Sí'] },
      { label: 'Color de ventanas', get: () => Settings.data.windowColor, set: (v) => (Settings.data.windowColor = v), min: 0, max: THEMES.length - 1, names: THEMES.map((t) => t.name) },
    ];
    if (SYNC_URL) {
      this.rows.push({ label: 'Sincronizar partidas', action: askCloudKey, text: () => CLOUD_TEXT[Cloud.status], color: () => CLOUD_COLOR[Cloud.status],
        help: 'Usa tu hoja de Google para seguir la partida en otro dispositivo. Pulsa para poner la clave.' });
    }
  }
  update() {
    const n = this.rows.length;
    if (input.repeat('up')) { this.index = (this.index + n - 1) % n; sfx('cursor'); }
    if (input.repeat('down')) { this.index = (this.index + 1) % n; sfx('cursor'); }
    const r = this.rows[this.index];
    if (r.action) {
      if (input.pressed('confirm')) { input.consume(); sfx('confirm'); r.action(); }
      if (input.pressed('cancel')) { input.consume('cancel'); sfx('cancel'); return 'close'; }
      return null;
    }
    let d = 0;
    if (input.repeat('left')) d = -1;
    if (input.repeat('right') || input.pressed('confirm')) d = 1;
    if (d) {
      let v = r.get() + d;
      if (r.names && input.pressed('confirm')) v = r.get() + 1 > r.max ? r.min : r.get() + 1;
      v = clamp(v, r.min, r.max);
      if (v !== r.get()) { r.set(v); sfx('cursor'); Settings.save(); Audio.configure({ music: Settings.data.music, sfx: Settings.data.sfx }); this.onChange?.(); }
    }
    if (input.pressed('cancel')) { input.consume('cancel'); sfx('cancel'); return 'close'; }
    return null;
  }
  render(ctx, x, y, w) {
    // Con más de 9 filas se compactan para que la ayuda siga cabiendo en pantalla.
    const sp = this.rows.length > 9 ? 11 : 13;
    drawWindow(ctx, x, y, w, this.rows.length * sp + 14);
    this.rows.forEach((r, i) => {
      const yy = y + 8 + i * sp;
      drawText(ctx, r.label, x + 18, yy, { color: i === this.index ? COLORS.w : '#c0c2d8' });
      const vx = x + w - 104;
      if (r.bar) {
        const v = r.get();
        for (let k = r.min; k <= r.max; k++) {
          const bx = vx + (k - r.min) * (r.max - r.min > 5 ? 8 : 16);
          ctx.fillStyle = '#05050b'; ctx.fillRect(bx, yy, 6, 7);
          ctx.fillStyle = k <= v && k > 0 ? COLORS.g : k <= v ? '#8a7a5a' : '#2a2c44'; ctx.fillRect(bx + 1, yy + 1, 4, 5);
        }
      } else if (r.action) {
        drawText(ctx, r.text(), vx, yy, { color: r.color() });
      } else {
        drawText(ctx, '< ' + r.names[r.get()] + ' >', vx, yy, { color: COLORS.g });
      }
    });
    drawCursor(ctx, x + 6, y + 8 + this.index * sp);
    const help = this.rows[this.index].help;
    if (help) {
      const lines = wrap(help, w - 20);
      const hy = y + this.rows.length * sp + 16;
      drawWindow(ctx, x, hy, w, lines.length * 10 + 8);
      lines.forEach((l, i) => drawText(ctx, l, x + 10, hy + 5 + i * 10, { color: '#c8cae0' }));
    }
  }
}

// ------------------------------------------------------------------ Nube
export const CLOUD_TEXT = { off: 'Desactivada', syncing: 'Sincronizando...', ok: 'Al día', offline: 'Sin conexión', denied: 'Clave incorrecta', error: 'Error' };
export const CLOUD_COLOR = { off: '#7a7c98', syncing: COLORS.b, ok: COLORS.v, offline: COLORS.o, denied: COLORS.r, error: COLORS.r };

function askCloudKey() {
  // El juego se dibuja en un canvas; para escribir texto se usa el cuadro nativo del navegador.
  const k = prompt('Clave de sincronización (la misma en todos tus dispositivos).\nDéjala vacía para desconectar.', Cloud.key);
  input.clear();
  if (k !== null) Cloud.setKey(k);
}

// ------------------------------------------------------------------ Ranuras
export function slotSummary(d) {
  if (!d) return null;
  const lead = d.party[0];
  return {
    name: CHARS[lead.id].name, level: lead.level, map: (MAPS[d.location.map] || {}).name || '?',
    time: fmtTime(d.playTime || 0), party: d.party.map((p) => p.id), cleared: d.flags && (d.flags.cleared2 ? 2 : d.flags.cleared ? 1 : 0),
  };
}

export class SlotPanel {
  constructor(mode) { this.mode = mode; this.index = Math.max(0, Saves.latest()); this.refresh(); }
  refresh() { this.slots = []; for (let i = 0; i < Saves.count; i++) this.slots.push(slotSummary(Saves.load(i))); }
  update() {
    const n = this.slots.length;
    if (input.repeat('up')) { this.index = (this.index + n - 1) % n; sfx('cursor'); }
    if (input.repeat('down')) { this.index = (this.index + 1) % n; sfx('cursor'); }
    if (input.pressed('cancel')) { input.consume('cancel'); sfx('cancel'); return { action: 'close' }; }
    if (input.pressed('confirm')) {
      input.consume('confirm');
      if (this.mode === 'load' && !this.slots[this.index]) { sfx('buzzer'); return null; }
      sfx('confirm');
      return { action: 'pick', slot: this.index };
    }
    return null;
  }
  render(ctx, x, y, w) {
    this.slots.forEach((s, i) => {
      const yy = y + i * 44;
      drawWindow(ctx, x, yy, w, 40);
      drawText(ctx, `Ranura ${i + 1}`, x + 18, yy + 7, { color: i === this.index ? COLORS.g : COLORS.d });
      if (!s) { drawText(ctx, '— Vacía —', x + 18, yy + 21, { color: '#7a7c98' }); }
      else {
        s.party.forEach((id, k) => ctx.drawImage(charSprites(id).down[0], x + w - 70 + k * 18, yy + 9));
        drawText(ctx, `${s.name}  Nv ${s.level}`, x + 18, yy + 19);
        drawText(ctx, s.map + (s.cleared ? `  {g}${'★'.repeat(s.cleared)}{/}` : ''), x + 18, yy + 29, { color: '#c8cae0' });
        drawText(ctx, s.time, x + w - 76, yy + 7, { color: '#c8cae0', align: 'right' });
      }
      if (i === this.index) drawCursor(ctx, x + 5, yy + 7);
    });
  }
}

// ------------------------------------------------------------------ Menú de pausa
const CMDS = [
  { label: 'Objetos', value: 'items' },
  { label: 'Técnicas', value: 'skills' },
  { label: 'Equipo', value: 'equip' },
  { label: 'Estado', value: 'status' },
  { label: 'Configuración', value: 'config' },
  { label: 'Guardar', value: 'save' },
  { label: 'Ir al título', value: 'title' },
];
const SLOT_NAMES = { weapon: 'Arma', armor: 'Armadura', acc: 'Accesorio' };

export class MenuScene {
  constructor(game) {
    this.game = game;
    this.overlay = true;
    this.mode = 'main';
    this.cmd = new ListMenu(CMDS.map((c) => ({ ...c })), { rows: 7 });
    this.memberIdx = 0;
    this.t = 0;
    this.open = 0;
    this.msg = null;
  }

  close() { sfx('cancel'); this.game.pop(); }

  update(dt) {
    this.t += dt;
    this.open = Math.min(1, this.open + dt * 7);
    if (this.msg) {
      this.msg.t += dt;
      if (input.pressed('confirm') || input.pressed('cancel') || this.msg.t > 2.5) {
        input.consume(); this.msg = null;
        if (this.direct && this.mode === 'save') this.game.pop();
      }
      return;
    }
    const fn = this['u_' + this.mode];
    if (fn) fn.call(this, dt);
  }

  say(text) { this.msg = { text, t: 0 }; }

  // --------------------------------------------------- principal
  u_main() {
    if (input.pressed('menu') && !input.pressed('cancel')) { input.consume(); this.close(); return; }
    const r = this.cmd.update();
    if (r === 'cancel') { this.game.pop(); return; }
    if (r !== 'confirm') return;
    const v = this.cmd.current.value;
    if (v === 'items') this.openItems();
    else if (v === 'skills' || v === 'equip' || v === 'status') { this.next = v; this.mode = 'pick'; }
    else if (v === 'config') { this.config = new ConfigPanel(() => this.game.resize()); this.mode = 'config'; }
    else if (v === 'save') {
      if (G.flag('noSave')) { sfx('buzzer'); this.say('Ahora no puedes guardar.'); return; }
      this.slots = new SlotPanel('save'); this.mode = 'save';
    } else if (v === 'title') { this.confirmIdx = 1; this.mode = 'title'; }
  }

  u_pick() {
    const n = G.party.length;
    if (input.repeat('up')) { this.memberIdx = (this.memberIdx + n - 1) % n; sfx('cursor'); }
    if (input.repeat('down')) { this.memberIdx = (this.memberIdx + 1) % n; sfx('cursor'); }
    if (input.pressed('cancel')) { input.consume(); sfx('cancel'); this.mode = 'main'; return; }
    if (input.pressed('confirm')) {
      input.consume(); sfx('confirm');
      const m = G.party[this.memberIdx];
      if (this.next === 'skills') this.openSkills(m);
      else if (this.next === 'equip') this.openEquip(m);
      else this.mode = 'status';
    }
  }

  u_status() {
    const n = G.party.length;
    if (input.repeat('right') || input.repeat('next') || input.repeat('down')) { this.memberIdx = (this.memberIdx + 1) % n; sfx('cursor'); }
    if (input.repeat('left') || input.repeat('prev') || input.repeat('up')) { this.memberIdx = (this.memberIdx + n - 1) % n; sfx('cursor'); }
    if (input.pressed('cancel') || input.pressed('confirm')) { input.consume(); sfx('cancel'); this.mode = 'pick'; }
  }

  u_config() { if (this.config.update() === 'close') this.mode = 'main'; }

  u_save() {
    const r = this.slots.update();
    if (!r) return;
    if (r.action === 'close') { if (this.direct) this.game.pop(); else this.mode = 'main'; return; }
    const ok = Saves.save(r.slot, G.serialize());
    if (ok) { sfx('save'); this.slots.refresh(); this.say('Partida guardada.'); }
    else { sfx('buzzer'); this.say('No se pudo guardar: el navegador no permite almacenamiento.'); }
  }

  u_title() {
    if (input.repeat('up') || input.repeat('down')) { this.confirmIdx = 1 - this.confirmIdx; sfx('cursor'); }
    if (input.pressed('cancel')) { input.consume(); sfx('cancel'); this.mode = 'main'; return; }
    if (input.pressed('confirm')) {
      input.consume();
      if (this.confirmIdx === 0) { sfx('confirm'); this.game.toTitle(); }
      else { sfx('cancel'); this.mode = 'main'; }
    }
  }

  // --------------------------------------------------- objetos
  itemList() {
    const ids = Object.keys(G.items).filter((id) => ITEMS[id]);
    const order = { item: 0, weapon: 1, armor: 2, acc: 3, key: 4 };
    ids.sort((a, b) => order[ITEMS[a].kind] - order[ITEMS[b].kind] || ITEMS[a].name.localeCompare(ITEMS[b].name));
    return ids.map((id) => {
      const it = ITEMS[id];
      return { label: it.name, right: it.kind === 'key' ? '' : '×' + G.count(id), value: id, color: it.kind === 'key' ? COLORS.g : it.kind === 'item' ? COLORS.w : '#c8cae0' };
    });
  }

  openItems() {
    this.items = new ListMenu(this.itemList(), { cols: 2, rows: 8 });
    this.mode = 'items';
  }

  u_items() {
    const r = this.items.update();
    if (r === 'cancel') { this.mode = 'main'; return; }
    if (r !== 'confirm') return;
    const id = this.items.current.value, it = ITEMS[id];
    if (it.kind !== 'item' || !it.field) { sfx('buzzer'); return; }
    this.useCtx = { kind: 'item', id };
    this.memberIdx = 0;
    this.mode = 'target';
  }

  // --------------------------------------------------- técnicas
  openSkills(m) {
    this.skillMember = m;
    this.skills = new ListMenu(m.skills.map((id) => ({ label: SKILLS[id].name, right: SKILLS[id].mp, value: id, rightColor: COLORS.b, color: SKILLS[id].field ? COLORS.w : '#9a9cb8' })), { cols: 2, rows: 8 });
    this.mode = 'skills';
  }

  u_skills() {
    const r = this.skills.update();
    if (r === 'cancel') { this.mode = 'pick'; return; }
    if (r !== 'confirm') return;
    const id = this.skills.current.value, sk = SKILLS[id];
    if (!sk.field) { sfx('buzzer'); this.say('Esa habilidad sólo se puede usar en combate.'); return; }
    if (this.skillMember.mp < sk.mp || !this.skillMember.alive) { sfx('buzzer'); return; }
    this.useCtx = { kind: 'skill', id, user: this.skillMember };
    if (sk.target === 'allies') { this.applyUse(null); return; }
    this.memberIdx = 0;
    this.mode = 'target';
  }

  u_target() {
    const n = G.party.length;
    if (input.repeat('up')) { this.memberIdx = (this.memberIdx + n - 1) % n; sfx('cursor'); }
    if (input.repeat('down')) { this.memberIdx = (this.memberIdx + 1) % n; sfx('cursor'); }
    if (input.pressed('cancel')) { input.consume(); sfx('cancel'); this.mode = this.useCtx.kind === 'item' ? 'items' : 'skills'; return; }
    if (input.pressed('confirm')) { input.consume(); this.applyUse(G.party[this.memberIdx]); }
  }

  applyUse(target) {
    const U = this.useCtx;
    const targets = target ? [target] : G.party.filter((m) => m.alive);
    let used = false;
    if (U.kind === 'item') {
      const e = ITEMS[U.id].effect;
      for (const t of targets) {
        if (e.revive) { if (!t.alive) { t.hp = Math.max(1, Math.floor(t.maxHp * e.revive)); used = true; } continue; }
        if (!t.alive) continue;
        if (e.heal && t.hp < t.maxHp) { t.hp = Math.min(t.maxHp, t.hp + e.heal); used = true; }
        if (e.mp && t.mp < t.maxMp) { t.mp = Math.min(t.maxMp, t.mp + e.mp); used = true; }
        if (e.cure && e.cure.some((s) => t.status[s])) { for (const s of e.cure) delete t.status[s]; used = true; }
      }
      if (used) { G.removeItem(U.id); sfx('heal'); }
      this.items.setItems(this.itemList());
      if (!G.has(U.id)) this.mode = 'items';
    } else {
      const sk = SKILLS[U.id], u = U.user;
      if (u.mp < sk.mp) { sfx('buzzer'); this.mode = 'skills'; return; }
      for (const t of targets) {
        if (!t.alive) continue;
        if (sk.type === 'heal' && t.hp < t.maxHp) { t.hp = Math.min(t.maxHp, t.hp + Math.round(sk.power * u.mag * 1.2 + 10)); used = true; }
        if (sk.type === 'cure' && sk.cures.some((s) => t.status[s])) { for (const s of sk.cures) delete t.status[s]; used = true; }
      }
      if (used) { u.mp -= sk.mp; sfx('heal'); }
      if (!target) this.mode = 'skills';
    }
    if (!used) sfx('buzzer');
  }

  // --------------------------------------------------- equipo
  openEquip(m) {
    this.eqMember = m;
    this.eqSlots = new ListMenu([], { rows: 4 });
    this.refreshSlots();
    this.mode = 'equip';
  }

  refreshSlots() {
    const m = this.eqMember;
    const items = ['weapon', 'armor', 'acc'].map((s) => ({ label: SLOT_NAMES[s], value: s, right: m.equip[s] ? ITEMS[m.equip[s]].name : '—' }));
    items.push({ label: 'Óptimo', value: 'optimize', color: COLORS.g });
    this.eqSlots.setItems(items);
  }

  candidates(slot) {
    const m = this.eqMember;
    const kind = slot === 'acc' ? 'acc' : slot;
    const ids = Object.keys(G.items).filter((id) => ITEMS[id] && ITEMS[id].kind === kind && m.canEquip(id));
    const list = ids.map((id) => ({ label: ITEMS[id].name, right: '×' + G.count(id), value: id }));
    if (slot === 'acc' || slot === 'armor') list.push({ label: '(Quitar)', value: null, color: COLORS.d });
    return list;
  }

  u_equip() {
    const n = G.party.length;
    if (input.pressed('next') || input.pressed('prev')) {
      const step = input.pressed('next') ? 1 : n - 1;
      input.consume(); sfx('cursor');
      this.memberIdx = (G.party.indexOf(this.eqMember) + step) % n;
      this.openEquip(G.party[this.memberIdx]);
      return;
    }
    const r = this.eqSlots.update();
    if (r === 'cancel') { this.mode = 'pick'; return; }
    if (r !== 'confirm') return;
    const slot = this.eqSlots.current.value;
    if (slot === 'optimize') { this.optimize(this.eqMember); this.refreshSlots(); sfx('item'); return; }
    this.eqSlot = slot;
    this.eqList = new ListMenu(this.candidates(slot), { rows: 6 });
    if (!this.eqList.items.length) { sfx('buzzer'); return; }
    this.mode = 'equipPick';
  }

  u_equipPick() {
    const r = this.eqList.update();
    if (r === 'cancel') { this.mode = 'equip'; return; }
    if (r !== 'confirm') return;
    this.equipItem(this.eqMember, this.eqSlot, this.eqList.current.value);
    this.refreshSlots();
    this.mode = 'equip';
  }

  equipItem(m, slot, id) {
    const old = m.equip[slot];
    if (old) G.addItem(old);
    if (id) G.removeItem(id);
    m.setEquip(slot, id);
  }

  score(m, id) {
    const it = ITEMS[id];
    if (!it) return 0;
    const s = it.stats || {};
    const w = m.id === 'mirel' ? { mag: 2, atk: 0.3, def: 1, res: 1.2, hp: 0.15, mp: 0.4, spd: 1.5 } : { atk: 2, mag: 0.6, def: 1.2, res: 1, hp: 0.15, mp: 0.3, spd: 1.5 };
    return Object.entries(s).reduce((a, [k, v]) => a + (w[k] || 0) * v, 0) + (it.elem ? 1 : 0) + (it.immune ? 2 : 0);
  }

  optimize(m) {
    for (const slot of ['weapon', 'armor', 'acc']) {
      const options = Object.keys(G.items).filter((id) => ITEMS[id] && ITEMS[id].kind === slot && m.canEquip(id));
      let best = m.equip[slot], bestScore = this.score(m, best);
      for (const id of options) { const sc = this.score(m, id); if (sc > bestScore) { best = id; bestScore = sc; } }
      if (best !== m.equip[slot]) this.equipItem(m, slot, best);
    }
  }

  // --------------------------------------------------- dibujo
  render(ctx) {
    ctx.fillStyle = 'rgba(4,4,12,0.55)';
    ctx.fillRect(0, 0, W, H);
    if (this.mode === 'pick' || this.mode === 'main') this.r_main(ctx);
    else this['r_' + this.mode]?.call(this, ctx);
    if (this.msg) {
      const w = measure(this.msg.text) + 24;
      drawWindow(ctx, (W - w) / 2, 80, w, 18);
      drawText(ctx, this.msg.text, W / 2, 85, { align: 'center' });
    }
  }

  drawMemberCard(ctx, m, x, y, w, highlight, compact = false) {
    const s = memberSprites(m);
    if (compact) {
      // con cuatro en el grupo la ficha pierde la línea del oficio
      ctx.drawImage(m.alive ? s.down[0] : s.ko, x + 8, y + (m.alive ? 4 : 12));
      drawText(ctx, m.name, x + 32, y + 4, { color: highlight ? COLORS.g : COLORS.w });
      drawText(ctx, `Nv ${m.level}`, x + 96, y + 4, { color: '#c8cae0' });
      if (!m.alive) drawText(ctx, 'K.O.', x + w - 10, y + 4, { align: 'right', color: COLORS.r });
      else if (m.status.poison) drawText(ctx, 'Veneno', x + w - 10, y + 4, { align: 'right', color: '#9aff6a' });
      else drawText(ctx, `Sig. ${m.toNext}`, x + w - 10, y + 4, { align: 'right', color: '#7a7c98' });
      drawText(ctx, 'PV', x + 32, y + 16, { color: COLORS.d });
      drawText(ctx, `${m.hp}/${m.maxHp}`, x + 104, y + 16, { align: 'right' });
      drawBar(ctx, x + 32, y + 26, 72, m.hp / m.maxHp, m.hp / m.maxHp < 0.25 ? '#ffb347' : '#7dff9a');
      drawText(ctx, 'PM', x + 114, y + 16, { color: COLORS.d });
      drawText(ctx, `${m.mp}/${m.maxMp}`, x + 182, y + 16, { align: 'right', color: COLORS.b });
      drawBar(ctx, x + 114, y + 26, 68, m.maxMp ? m.mp / m.maxMp : 0, '#7fd3ff');
      return;
    }
    ctx.drawImage(m.alive ? s.down[0] : s.ko, x + 8, y + (m.alive ? 8 : 16));
    drawText(ctx, m.name, x + 32, y + 6, { color: highlight ? COLORS.g : COLORS.w });
    drawText(ctx, `Nv ${m.level}`, x + w - 10, y + 6, { align: 'right', color: '#c8cae0' });
    drawText(ctx, m.def.job, x + 32, y + 16, { color: '#9a9cb8' });
    const st = Object.keys(m.status).filter((k) => m.status[k]);
    if (!m.alive) drawText(ctx, 'K.O.', x + w - 10, y + 16, { align: 'right', color: COLORS.r });
    else if (st.includes('poison')) drawText(ctx, 'Veneno', x + w - 10, y + 16, { align: 'right', color: '#9aff6a' });
    drawText(ctx, 'PV', x + 32, y + 28, { color: COLORS.d });
    drawText(ctx, `${m.hp}/${m.maxHp}`, x + 104, y + 28, { align: 'right' });
    drawBar(ctx, x + 32, y + 38, 72, m.hp / m.maxHp, m.hp / m.maxHp < 0.25 ? '#ffb347' : '#7dff9a');
    drawText(ctx, 'PM', x + 114, y + 28, { color: COLORS.d });
    drawText(ctx, `${m.mp}/${m.maxMp}`, x + 182, y + 28, { align: 'right', color: COLORS.b });
    drawBar(ctx, x + 114, y + 38, 68, m.maxMp ? m.mp / m.maxMp : 0, '#7fd3ff');
    drawText(ctx, `Siguiente: ${m.toNext}`, x + w - 10, y + 44 - 2, { align: 'right', color: '#7a7c98' });
  }

  r_main(ctx) {
    const k = this.open;
    const ox = Math.round((1 - k) * -30);
    const slots = Math.max(3, G.party.length), compact = slots > 3;
    const cardH = Math.floor(176 / slots);
    G.party.forEach((m, i) => {
      drawWindow(ctx, 2 + ox, 2 + i * (cardH), 222, cardH - 2);
      const hl = (this.mode === 'pick' || this.mode === 'target') && i === this.memberIdx;
      this.drawMemberCard(ctx, m, 4 + ox, 4 + i * cardH, 218, hl, compact);
      if (hl) drawCursor(ctx, 4 + ox, (compact ? 8 : 14) + i * cardH);
    });
    for (let i = G.party.length; i < 3; i++) {
      // hueco vacío: marco tenue con un rombo, sin el peso de una ventana completa
      const y = 2 + i * cardH;
      ctx.fillStyle = 'rgba(120,130,200,0.12)';
      ctx.fillRect(2 + ox, y, 222, 1); ctx.fillRect(2 + ox, y + cardH - 3, 222, 1);
      drawText(ctx, '●', 113 + ox, y + cardH / 2 - 6, { align: 'center', color: '#2e3050', shadow: false });
    }
    const rx = 226 - Math.round((1 - k) * -30);
    drawWindow(ctx, rx, 2, W - rx - 2, 98);
    this.cmd.render(ctx, rx + 6, 10, W - rx - 14, { rowH: 12, active: this.mode === 'main' });
    drawWindow(ctx, rx, 102, W - rx - 2, 76);
    drawText(ctx, 'Monedas', rx + 8, 110, { color: COLORS.d });
    drawText(ctx, String(G.gold), W - 10, 120, { align: 'right', color: COLORS.g });
    drawText(ctx, 'Tiempo', rx + 8, 132, { color: COLORS.d });
    drawText(ctx, fmtTime(G.playTime), W - 10, 142, { align: 'right' });
    const loc = wrap((MAPS[G.location.map] || {}).name || '', W - rx - 20);
    loc.slice(0, 2).forEach((l, i) => drawText(ctx, l, rx + 8, 156 + i * 10, { color: '#c8cae0' }));
  }

  r_target(ctx) {
    this.r_main(ctx);
    const U = this.useCtx;
    const name = U.kind === 'item' ? `${ITEMS[U.id].name} ×${G.count(U.id)}` : `${SKILLS[U.id].name}  (${U.user.name}: ${U.user.mp} PM)`;
    const w = measure(name) + 24;
    drawWindow(ctx, 226, 104, W - 228, 74);
    drawText(ctx, '¿Sobre quién?', 234, 112, { color: COLORS.d });
    wrap(name, W - 244).forEach((l, i) => drawText(ctx, l, 234, 126 + i * 11));
    void w;
  }

  r_items(ctx) {
    drawWindow(ctx, 0, 0, W, 20);
    const cur = this.items.current;
    drawText(ctx, cur ? ITEMS[cur.value].desc : 'No llevas nada.', 8, 6);
    drawWindow(ctx, 0, 20, W, H - 20);
    drawText(ctx, 'Objetos', 10, 27, { color: COLORS.g });
    this.items.render(ctx, 6, 42, W - 14, { rowH: 16 });
  }

  r_skills(ctx) {
    const m = this.skillMember;
    drawWindow(ctx, 0, 0, W, 20);
    const cur = this.skills.current;
    drawText(ctx, cur ? SKILLS[cur.value].desc : '', 8, 6);
    drawWindow(ctx, 0, 20, W, 40);
    this.drawMiniHeader(ctx, m, 8, 26);
    drawWindow(ctx, 0, 60, W, H - 60);
    if (!this.skills.items.length) drawText(ctx, 'Todavía no conoce ninguna habilidad.', 16, 72, { color: COLORS.d });
    this.skills.render(ctx, 6, 70, W - 14, { rowH: 14 });
  }

  drawMiniHeader(ctx, m, x, y) {
    ctx.drawImage(memberSprites(m).down[0], x, y + 2);
    drawText(ctx, `${m.name}  Nv ${m.level}`, x + 24, y + 2, { color: COLORS.g });
    drawText(ctx, `PV ${m.hp}/${m.maxHp}    PM ${m.mp}/${m.maxMp}`, x + 24, y + 14);
  }

  r_equip(ctx) { this.drawEquip(ctx, null); }
  r_equipPick(ctx) { this.drawEquip(ctx, this.eqList.current ? this.eqList.current.value : null, true); }

  drawEquip(ctx, previewId, picking = false) {
    const m = this.eqMember;
    drawWindow(ctx, 0, 0, W, 40);
    this.drawMiniHeader(ctx, m, 8, 6);
    drawText(ctx, `${input.label('prev')}/${input.label('next')}: cambiar`, W - 10, 8, { align: 'right', color: '#7a7c98' });
    // ranuras
    drawWindow(ctx, 0, 40, 170, 66);
    this.eqSlots.render(ctx, 6, 48, 160, { rowH: 13, active: !picking });
    // comparación de estadísticas
    drawWindow(ctx, 170, 40, W - 170, 140);
    const stats = ['hp', 'mp', 'atk', 'def', 'mag', 'res', 'spd'];
    let after = null;
    if (picking) {
      const slot = this.eqSlot;
      const old = m.equip[slot];
      m.equip[slot] = previewId;
      after = {}; for (const s of stats) after[s] = m.stat(s);
      m.equip[slot] = old;
    }
    stats.forEach((s, i) => {
      const y = 48 + i * 13;
      const cur = m.stat(s);
      drawText(ctx, STAT_NAMES[s], 178, y, { color: '#c8cae0' });
      drawText(ctx, String(cur), 268, y, { align: 'right' });
      if (after) {
        const v = after[s];
        const col = v > cur ? '#7dff9a' : v < cur ? '#ff7a6b' : '#9a9cb8';
        drawText(ctx, '>', 276, y, { color: '#7a7c98' });
        drawText(ctx, String(v), W - 10, y, { align: 'right', color: col });
      }
    });
    // lista o descripción
    drawWindow(ctx, 0, 106, 170, 74);
    if (picking) this.eqList.render(ctx, 6, 113, 160, { rowH: 11 });
    else {
      const slot = this.eqSlots.current && this.eqSlots.current.value;
      const id = slot && slot !== 'optimize' ? m.equip[slot] : null;
      const text = slot === 'optimize' ? 'Equipa automáticamente lo mejor que lleváis.' : id ? ITEMS[id].desc : 'Nada equipado.';
      wrap(text, 150).forEach((l, i) => drawText(ctx, l, 10, 114 + i * 11, { color: '#c8cae0' }));
    }
    // vista previa: así se ve ahora y así se vería con la pieza elegida
    const px = 150, py = 4;
    ctx.drawImage(battlePose(m.id, m.equip), px, py);
    if (picking) {
      const next = { ...m.equip, [this.eqSlot]: previewId };
      drawText(ctx, '>', px + 34, py + 13, { color: '#7a7c98' });
      ctx.drawImage(battlePose(m.id, next), px + 40, py);
    }
    if (picking && previewId && ITEMS[previewId]) {
      const d = ITEMS[previewId];
      const IMMUNE = { poison: 'Inmune al veneno', sleep: 'Inmune al sueño' };
      if (d.elem || d.immune) drawText(ctx, d.elem ? `Ataque de ${ELEMENTS[d.elem].toLowerCase()}` : IMMUNE[d.immune[0]] || '', 178, 48 + 7 * 13 + 6, { color: COLORS.o });
    }
  }

  r_status(ctx) {
    const m = G.party[this.memberIdx];
    drawWindow(ctx, 0, 0, W, H);
    const s = memberSprites(m);
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(s.down[0], 12, 10, 32, 48);
    ctx.restore();
    drawText(ctx, m.name, 54, 12, { color: COLORS.g });
    drawText(ctx, m.def.job, 54, 24, { color: '#c8cae0' });
    drawText(ctx, `Nivel ${m.level}`, 54, 36);
    drawText(ctx, `EXP ${m.exp}   Siguiente ${m.toNext}`, 54, 48, { color: '#c8cae0' });
    drawText(ctx, `PV ${m.hp}/${m.maxHp}`, 200, 12);
    drawText(ctx, `PM ${m.mp}/${m.maxMp}`, 200, 24, { color: COLORS.b });
    drawText(ctx, `Ímpetu ${Math.floor(m.limit)}%`, 200, 36, { color: COLORS.o });
    const stats = ['atk', 'def', 'mag', 'res', 'spd'];
    stats.forEach((st, i) => {
      drawText(ctx, STAT_NAMES[st], 14, 70 + i * 12, { color: '#c8cae0' });
      drawText(ctx, String(m.stat(st)), 110, 70 + i * 12, { align: 'right' });
    });
    ['weapon', 'armor', 'acc'].forEach((sl, i) => {
      drawText(ctx, SLOT_NAMES[sl], 130, 70 + i * 12, { color: '#9a9cb8' });
      drawText(ctx, m.equip[sl] ? ITEMS[m.equip[sl]].name : '—', 196, 70 + i * 12);
    });
    drawText(ctx, m.def.skillCmd + ':', 130, 110, { color: '#9a9cb8' });
    const names = m.skills.map((id) => SKILLS[id].name).join(', ') || '—';
    wrap(names, 180).slice(0, 3).forEach((l, i) => drawText(ctx, l, 130, 122 + i * 11));
    wrap(m.def.bio, W - 28).forEach((l, i) => drawText(ctx, l, 14, 150 + i * 11, { color: '#9a9cb8' }));
    drawText(ctx, '< >', W - 12, 12, { align: 'right', color: '#7a7c98' });
  }

  r_config(ctx) {
    drawWindow(ctx, 0, 0, W, 20);
    drawText(ctx, 'Configuración', 10, 6, { color: COLORS.g });
    drawText(ctx, '< > cambiar', W - 10, 6, { align: 'right', color: '#7a7c98' });
    this.config.render(ctx, 20, 24, W - 40);
  }

  r_save(ctx) {
    drawWindow(ctx, 0, 0, W, 20);
    drawText(ctx, 'Guardar partida', 10, 6, { color: COLORS.g });
    this.slots.render(ctx, 30, 26, W - 60);
  }

  r_title(ctx) {
    this.r_main(ctx);
    drawWindow(ctx, 60, 60, 200, 56);
    drawText(ctx, '¿Volver a la pantalla de título?', W / 2, 68, { align: 'center' });
    drawText(ctx, 'Lo que no hayas guardado se perderá.', W / 2, 80, { align: 'center', color: COLORS.d });
    ['Sí', 'No'].forEach((o, i) => drawText(ctx, o, W / 2 - 10, 92 + i * 11 - 0, { color: i === this.confirmIdx ? COLORS.w : '#9a9cb8' }));
    drawCursor(ctx, W / 2 - 24, 92 + this.confirmIdx * 11);
  }
}
