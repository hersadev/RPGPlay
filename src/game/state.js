// Estado de la partida: grupo, inventario, banderas de historia y serialización.
import { CHARS, ITEMS, SKILLS, expToNext, expForLevel, MAX_LEVEL } from '../data/db.js';

const STATS = ['hp', 'mp', 'atk', 'def', 'mag', 'res', 'spd'];

export class Member {
  constructor(id, level = 1) {
    this.id = id;
    this.def = CHARS[id];
    this.name = this.def.name;
    this.level = level;
    this.exp = expForLevel(level);
    this.equip = { ...this.def.equip };
    this.status = {};
    this.limit = 0;
    this.hp = this.maxHp;
    this.mp = this.maxMp;
  }

  baseStat(s) { return Math.floor(this.def.base[s] + this.def.growth[s] * (this.level - 1)); }

  equipBonus(s) {
    let b = 0;
    for (const slot of ['weapon', 'armor', 'acc']) {
      const it = this.equip[slot] && ITEMS[this.equip[slot]];
      if (it && it.stats && it.stats[s]) b += it.stats[s];
    }
    return b;
  }

  stat(s) { return Math.max(1, this.baseStat(s) + this.equipBonus(s)); }
  get maxHp() { return Math.min(9999, this.stat('hp')); }
  get maxMp() { return Math.min(999, this.stat('mp')); }
  get atk() { return this.stat('atk'); }
  get defense() { return this.stat('def'); }
  get mag() { return this.stat('mag'); }
  get res() { return this.stat('res'); }
  get spd() { return this.stat('spd'); }
  get alive() { return this.hp > 0; }
  get weaponElem() { const w = ITEMS[this.equip.weapon]; return w && w.elem; }
  get immunities() {
    const out = [];
    for (const slot of ['weapon', 'armor', 'acc']) { const it = ITEMS[this.equip[slot]]; if (it && it.immune) out.push(...it.immune); }
    return out;
  }

  // algunas se aprenden por la historia y no sólo por nivel: llevan un indicador de G
  get skills() { return this.def.skills.filter(([lv, , flag]) => lv <= this.level && (!flag || G.flag(flag))).map(([, id]) => id); }
  get toNext() { return this.level >= MAX_LEVEL ? 0 : expForLevel(this.level + 1) - this.exp; }

  /** Suma experiencia; devuelve los niveles subidos con las mejoras y habilidades aprendidas. */
  gainExp(n) {
    const ups = [];
    this.exp += n;
    while (this.level < MAX_LEVEL && this.exp >= expForLevel(this.level + 1)) {
      const before = {};
      for (const s of STATS) before[s] = this.baseStat(s);
      const known = new Set(this.skills);
      const oldMax = [this.maxHp, this.maxMp];
      this.level++;
      const gains = {};
      for (const s of STATS) gains[s] = this.baseStat(s) - before[s];
      // Al subir de nivel se recupera lo ganado, como es tradición.
      this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - oldMax[0]));
      this.mp = Math.min(this.maxMp, this.mp + (this.maxMp - oldMax[1]));
      const learned = this.skills.filter((s) => !known.has(s)).map((s) => SKILLS[s].name);
      ups.push({ level: this.level, gains, learned });
    }
    return ups;
  }

  setEquip(slot, itemId) {
    const ratioHp = this.hp / this.maxHp, ratioMp = this.maxMp ? this.mp / this.maxMp : 1;
    this.equip[slot] = itemId;
    // Mantener proporción si cambian los máximos, sin "curar" gratis.
    this.hp = Math.max(this.alive ? 1 : 0, Math.min(this.maxHp, Math.round(this.maxHp * ratioHp)));
    this.mp = Math.min(this.maxMp, Math.round(this.maxMp * ratioMp));
  }

  canEquip(itemId) {
    const it = ITEMS[itemId];
    if (!it) return false;
    if (it.kind === 'weapon') return it.wtype === this.def.weapon;
    if (it.kind === 'armor') return this.def.armor.includes(it.atype);
    return it.kind === 'acc';
  }

  fullHeal() { this.hp = this.maxHp; this.mp = this.maxMp; this.status = {}; }

  /**
   * Recupera una fracción del PM máximo. Acumula los decimales para que las
   * ganancias pequeñas (un paso, un rasguño) acaben sumando un PM entero.
   */
  regenMp(fraction) {
    if (!this.alive || this.mp >= this.maxMp) { this.mpFrac = 0; return 0; }
    this.mpFrac = (this.mpFrac || 0) + this.maxMp * fraction;
    const gain = Math.min(this.maxMp - this.mp, Math.floor(this.mpFrac));
    this.mpFrac -= Math.floor(this.mpFrac);
    this.mp += gain;
    return gain;
  }

  toJSON() {
    return { id: this.id, level: this.level, exp: this.exp, hp: this.hp, mp: this.mp, equip: this.equip, status: this.status, limit: this.limit };
  }

  static from(o) {
    const m = new Member(o.id, o.level);
    m.exp = o.exp; m.equip = { ...m.equip, ...o.equip }; m.status = o.status || {}; m.limit = o.limit || 0;
    m.hp = Math.min(m.maxHp, o.hp); m.mp = Math.min(m.maxMp, o.mp);
    return m;
  }
}

export const G = {
  party: [],
  items: {},
  gold: 0,
  flags: {},
  playTime: 0,
  steps: 0,
  battles: 0,
  location: { map: 'casa', x: 3, y: 3, dir: 'down' },

  newGame() {
    this.party = [new Member('aren', 1)];
    this.items = { pocion: 3, farol: 0 };
    delete this.items.farol;
    this.gold = 150;
    this.flags = {};
    this.playTime = 0;
    this.steps = 0;
    this.battles = 0;
    this.location = { map: 'casa', x: 2, y: 3, dir: 'down' };
  },

  has(id, n = 1) { return (this.items[id] || 0) >= n; },
  count(id) { return this.items[id] || 0; },
  addItem(id, n = 1) {
    this.items[id] = Math.min(99, (this.items[id] || 0) + n);
    if (this.items[id] <= 0) delete this.items[id];
  },
  removeItem(id, n = 1) {
    this.items[id] = (this.items[id] || 0) - n;
    if (this.items[id] <= 0) delete this.items[id];
  },

  /** Cantidad total incluyendo lo que lleva equipado el grupo. */
  owned(id) {
    let n = this.count(id);
    for (const m of this.party) for (const s of ['weapon', 'armor', 'acc']) if (m.equip[s] === id) n++;
    return n;
  },

  member(id) { return this.party.find((m) => m.id === id); },
  addMember(id) {
    if (this.member(id)) return this.member(id);
    const avg = Math.round(this.party.reduce((a, m) => a + m.level, 0) / Math.max(1, this.party.length));
    const m = new Member(id, Math.max(1, avg));
    this.party.push(m);
    return m;
  },

  get alive() { return this.party.filter((m) => m.alive); },
  flag(k) { return !!this.flags[k]; },
  set(k, v = true) { this.flags[k] = v; },

  serialize() {
    return {
      v: 1,
      party: this.party.map((m) => m.toJSON()),
      items: this.items, gold: this.gold, flags: this.flags,
      playTime: this.playTime, steps: this.steps, battles: this.battles, location: this.location,
    };
  },

  load(d) {
    this.party = d.party.map((o) => Member.from(o));
    this.items = { ...d.items };
    this.gold = d.gold;
    this.flags = { ...d.flags };
    this.playTime = d.playTime || 0;
    this.steps = d.steps || 0;
    this.battles = d.battles || 0;
    this.location = { ...d.location };
  },
};
