// Equipo: cuánto vale una pieza para cada personaje y qué conviene comprar en una tienda.
import { ITEMS } from '../data/db.js';
import { G } from './state.js';

export const SLOTS = ['weapon', 'armor', 'acc'];

/** Valor de una pieza para un personaje; lo usan «Óptimo» y «Equipo ideal». */
export function gearScore(m, id) {
  const it = ITEMS[id];
  if (!it) return 0;
  const s = it.stats || {};
  const w = m.id === 'mirel' ? { mag: 2, atk: 0.3, def: 1, res: 1.2, hp: 0.15, mp: 0.4, spd: 1.5 } : { atk: 2, mag: 0.6, def: 1.2, res: 1, hp: 0.15, mp: 0.3, spd: 1.5 };
  return Object.entries(s).reduce((a, [k, v]) => a + (w[k] || 0) * v, 0) + (it.elem ? 1 : 0) + (it.immune ? 2 : 0);
}

/** Cambia una pieza: la que llevaba vuelve a la bolsa. Con fromBag la nueva sale de ella. */
export function equipPiece(m, slot, id, fromBag = true) {
  const old = m.equip[slot];
  if (old) G.addItem(old);
  if (id && fromBag) G.removeItem(id);
  m.setEquip(slot, id);
}

/** Lo que paga una tienda por una pieza: la mitad de su precio. */
export const sellPrice = (id) => Math.floor(((ITEMS[id] && ITEMS[id].price) || 0) / 2);

/** ¿Mejoraría a alguien del grupo respecto a lo que lleva puesto? */
export function usefulToParty(id) {
  const it = ITEMS[id];
  return !!it && G.party.some((m) => m.canEquip(id) && gearScore(m, id) > gearScore(m, m.equip[it.kind]));
}

/**
 * Vende de la bolsa una copia de cada pieza de la lista que ya no le sirve a nadie del grupo.
 * Devuelve { sold: [ids], gold }.
 */
export function sellOld(ids) {
  const sold = [];
  let gold = 0;
  for (const id of ids) {
    if (!G.has(id) || sellPrice(id) <= 0 || usefulToParty(id)) continue;
    G.removeItem(id); gold += sellPrice(id); sold.push(id);
  }
  G.gold += gold;
  return { sold, gold };
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/**
 * Lo mejor que puede llevar cada miembro con lo que vende la tienda y lo que ya hay en la bolsa,
 * sin pasar de las monedas. Sólo armas, armaduras y accesorios.
 * Devuelve [{ m, slot, id, price, from: 'buy' | 'bag' }] en el orden del grupo; price es 0 si sale de la bolsa.
 */
export function idealPlan(stock, gold = G.gold) {
  const gear = [...new Set(stock)].filter((id) => ITEMS[id] && SLOTS.includes(ITEMS[id].kind));

  // 1. Lo que ya tenéis en la bolsa es gratis: se reparte primero a quien más gane con ello.
  const bag = {};
  for (const id of Object.keys(G.items)) if (ITEMS[id] && SLOTS.includes(ITEMS[id].kind)) bag[id] = G.items[id];
  const wishes = [];
  for (const m of G.party) {
    for (const slot of SLOTS) {
      const cur = gearScore(m, m.equip[slot]);
      for (const id of Object.keys(bag)) {
        if (ITEMS[id].kind !== slot || !m.canEquip(id)) continue;
        const gain = gearScore(m, id) - cur;
        if (gain > 0) wishes.push({ m, slot, id, gain });
      }
    }
  }
  wishes.sort((a, b) => b.gain - a.gain);
  const free = new Map(); // «miembro/hueco» → pieza de la bolsa
  for (const w of wishes) {
    const k = w.m.id + '/' + w.slot;
    if (free.has(k) || !bag[w.id]) continue;
    bag[w.id]--; free.set(k, w.id);
  }

  // 2. Para cada hueco, lo que se puede comprar que mejore lo que llevaría.
  const groups = [];
  for (const m of G.party) {
    for (const slot of SLOTS) {
      const k = m.id + '/' + slot;
      const base = gearScore(m, free.has(k) ? free.get(k) : m.equip[slot]);
      const opts = gear.filter((id) => ITEMS[id].kind === slot && m.canEquip(id) && m.equip[slot] !== id && gearScore(m, id) > base)
        .map((id) => ({ id, price: ITEMS[id].price, gain: gearScore(m, id) - base }));
      groups.push({ m, slot, free: free.get(k), opts });
    }
  }

  // 3. Se elige una opción (o ninguna) por hueco con la mayor mejora total que quepa en las monedas.
  const chosen = chooseWithin(groups, gold);
  const plan = [];
  groups.forEach((g, i) => {
    const o = chosen[i];
    if (o) plan.push({ m: g.m, slot: g.slot, id: o.id, price: o.price, from: 'buy' });
    else if (g.free) plan.push({ m: g.m, slot: g.slot, id: g.free, price: 0, from: 'bag' });
  });
  return plan;
}

// Mochila de elección múltiple: como mucho una opción por grupo. Devuelve la opción elegida de cada grupo o null.
function chooseWithin(groups, gold) {
  const best = groups.map((g) => g.opts.reduce((b, o) => (!b || o.gain > b.gain || (o.gain === b.gain && o.price < b.price) ? o : b), null));
  // Si llega para lo mejor de cada hueco no hace falta pensar más.
  if (best.reduce((a, o) => a + (o ? o.price : 0), 0) <= gold) return best;

  const prices = groups.flatMap((g) => g.opts.map((o) => o.price)).filter((p) => p > 0);
  const unit = prices.reduce(gcd, 0) || 1;
  const cap = Math.floor(gold / unit);
  // val[c] = mejor mejora gastando como mucho c unidades; pick guarda la elección de cada grupo.
  let val = new Float64Array(cap + 1);
  const picks = [];
  for (const g of groups) {
    const next = Float64Array.from(val);
    const pick = new Int16Array(cap + 1).fill(-1);
    g.opts.forEach((o, j) => {
      const c = Math.round(o.price / unit);
      for (let x = cap; x >= c; x--) {
        const v = val[x - c] + o.gain;
        if (v > next[x] + 1e-9) { next[x] = v; pick[x] = j; }
      }
    });
    picks.push(pick);
    val = next;
  }
  // El gasto más bajo que consigue la mejor mejora.
  let x = 0;
  for (let c = 1; c <= cap; c++) if (val[c] > val[x] + 1e-9) x = c;
  const out = new Array(groups.length).fill(null);
  for (let i = groups.length - 1; i >= 0; i--) {
    const j = picks[i][x];
    if (j < 0) continue;
    out[i] = groups[i].opts[j];
    x -= Math.round(out[i].price / unit);
  }
  return out;
}

/** Compra y equipa lo del plan. */
export function applyPlan(plan) {
  for (const p of plan) {
    if (p.from === 'buy') { G.gold -= p.price; equipPiece(p.m, p.slot, p.id, false); }
    else equipPiece(p.m, p.slot, p.id);
  }
}
