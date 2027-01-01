// Tienda: comprar y vender, con selector de cantidad y comparación de equipo por personaje.
// «Equipo ideal» compra y equipa de una vez lo mejor de la tienda para todo el grupo.
import { W, H, clamp } from '../engine/util.js';
import { input } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { drawText, wrap, COLORS } from '../engine/font.js';
import { ITEMS, SHOP } from '../data/db.js';
import { charSprites } from '../art/sprites.js';
import { drawWindow, ListMenu } from './ui.js';
import { G } from './state.js';
import { idealPlan, applyPlan } from './gear.js';

const KIND_ICON = { item: '●', weapon: '↑', armor: '■', acc: '★' };
const MAIN_STAT = { weapon: ['atk', 'mag'], armor: ['def', 'res'], acc: ['def', 'res', 'spd', 'mag', 'hp'] };
const STAT_SHORT = { hp: 'PV', mp: 'PM', atk: 'Ata', def: 'Def', mag: 'Mag', res: 'Res', spd: 'Vel' };
const SLOT_NAME = { weapon: 'Arma', armor: 'Armadura', acc: 'Accesorio' };
const IDEAL = '@ideal';
const sellPrice = (id) => Math.floor((ITEMS[id].price || 0) / 2);
const planCost = (plan) => plan.reduce((a, p) => a + p.price, 0);

export class ShopScene {
  constructor(game, stock = SHOP) {
    this.game = game;
    this.overlay = true;
    this.stock = stock;
    this.tab = new ListMenu([{ label: 'Comprar', value: 'buy' }, { label: 'Vender', value: 'sell' }, { label: 'Salir', value: 'exit' }], { cols: 3, rows: 1 });
    this.list = new ListMenu([], { rows: 8 });
    this.mode = 'tab';
    this.qty = 1;
    this.t = 0;
    this.flashMsg = null;
  }

  buyItems() {
    this.plan = idealPlan(this.stock);
    this.planAll = idealPlan(this.stock, Infinity);
    const ideal = { label: 'Equipo ideal', right: this.plan.length ? planCost(this.plan) : '', value: IDEAL, enabled: this.plan.length > 0, color: COLORS.g };
    return [ideal].concat(this.stock.map((id) => {
      const it = ITEMS[id];
      return { label: it.name, right: it.price, value: id, enabled: G.gold >= it.price, icon: KIND_ICON[it.kind] };
    }));
  }

  planItems() {
    return this.plan.map((p) => ({ label: `${p.m.name}: ${ITEMS[p.id].name}`, right: p.from === 'bag' ? 'Tuyo' : p.price, value: p }));
  }

  sellItems() {
    return Object.keys(G.items).filter((id) => G.items[id] > 0 && ITEMS[id].kind !== 'key').map((id) => (
      { label: ITEMS[id].name, right: '×' + G.items[id], value: id, enabled: sellPrice(id) > 0, icon: KIND_ICON[ITEMS[id].kind] }
    ));
  }

  get selling() { return this.tab.current.value === 'sell'; }
  get cur() { return this.list.current && this.list.current.value; }

  maxQty() {
    const id = this.cur;
    if (this.selling) return G.count(id);
    return clamp(Math.floor(G.gold / ITEMS[id].price), 0, 99 - G.count(id));
  }

  update(dt) {
    this.t += dt;
    if (this.flashMsg) { this.flashMsg.t -= dt; if (this.flashMsg.t <= 0) this.flashMsg = null; }
    if (this.mode === 'tab') {
      const r = this.tab.update();
      if (r === 'cancel' || (r === 'confirm' && this.tab.current.value === 'exit')) { this.game.pop(); return; }
      if (r === 'confirm') {
        this.list.index = 0; this.list.scroll = 0;
        this.list.setItems(this.selling ? this.sellItems() : this.buyItems());
        this.mode = 'list';
      }
    } else if (this.mode === 'list') {
      const r = this.list.update();
      if (r === 'cancel') { this.mode = 'tab'; return; }
      if (r === 'confirm' && this.cur === IDEAL) {
        this.planList = new ListMenu(this.planItems(), { rows: 8 });
        this.mode = 'ideal';
        return;
      }
      if (r === 'confirm') {
        if (this.maxQty() <= 0) { sfx('buzzer'); this.flash(this.selling ? 'No te queda ninguno.' : 'No puedes llevar más.'); return; }
        this.qty = 1; this.mode = 'qty';
      }
    } else if (this.mode === 'ideal') {
      const r = this.planList.update();
      if (r === 'cancel') { this.mode = 'list'; return; }
      if (r === 'confirm') {
        const n = this.plan.length;
        applyPlan(this.plan);
        sfx('coin');
        this.flash(n === 1 ? 'Pieza equipada.' : `${n} piezas equipadas.`);
        this.list.setItems(this.buyItems());
        this.mode = 'list';
      }
    } else if (this.mode === 'qty') {
      const max = this.maxQty();
      const old = this.qty;
      if (input.repeat('right')) this.qty = this.qty >= max ? 1 : this.qty + 1;
      if (input.repeat('left')) this.qty = this.qty <= 1 ? max : this.qty - 1;
      if (input.repeat('up')) this.qty = Math.min(max, this.qty + 10);
      if (input.repeat('down')) this.qty = Math.max(1, this.qty - 10);
      if (old !== this.qty) sfx('cursor');
      if (input.pressed('cancel')) { input.consume('cancel'); sfx('cancel'); this.mode = 'list'; return; }
      if (input.pressed('confirm')) {
        input.consume('confirm');
        const id = this.cur, it = ITEMS[id];
        if (this.selling) {
          G.removeItem(id, this.qty); G.gold += sellPrice(id) * this.qty;
          this.flash(`Vendido: ${it.name} ×${this.qty}`);
          this.list.setItems(this.sellItems());
        } else {
          G.gold -= it.price * this.qty; G.addItem(id, this.qty);
          this.flash(`Comprado: ${it.name} ×${this.qty}`);
          this.list.setItems(this.buyItems());
        }
        sfx('coin');
        this.mode = this.list.items.length ? 'list' : 'tab';
      }
    }
  }

  flash(text) { this.flashMsg = { text, t: 1.6 }; }

  render(ctx) {
    ctx.fillStyle = 'rgba(4,4,12,0.6)';
    ctx.fillRect(0, 0, W, H);
    // pestañas y dinero
    drawWindow(ctx, 2, 2, 196, 20);
    this.tab.render(ctx, 6, 8, 190, { active: this.mode === 'tab' });
    drawWindow(ctx, 200, 2, W - 202, 20);
    drawText(ctx, 'Monedas', 208, 8, { color: COLORS.d });
    drawText(ctx, String(G.gold), W - 10, 8, { align: 'right', color: COLORS.g });

    // lista
    drawWindow(ctx, 2, 24, 172, 112);
    if (this.mode === 'tab') {
      drawText(ctx, this.tab.current.value === 'sell' ? '¿Qué quieres vender?' : this.tab.current.value === 'buy' ? '¿Qué te hace falta?' : 'Vuelve cuando quieras.', 12, 34, { color: '#a8aac4' });
    } else if (this.mode === 'ideal') {
      this.planList.render(ctx, 6, 32, 164, { rowH: 12 });
    } else {
      this.list.render(ctx, 6, 32, 164, { rowH: 12, active: this.mode === 'list' });
      if (!this.list.items.length) drawText(ctx, 'No tienes nada que vender.', 12, 34, { color: '#7a7c98' });
    }

    // panel de detalle
    drawWindow(ctx, 176, 24, W - 178, 112);
    const id = this.mode !== 'tab' ? this.cur : null;
    if (this.mode === 'ideal') this.renderPlanDetail(ctx, this.planList.current.value, 182, 30);
    else if (id === IDEAL) this.renderIdealSummary(ctx, 182, 30);
    else if (id) this.renderDetail(ctx, id, 182, 30);

    // descripción
    drawWindow(ctx, 2, 138, W - 4, 40);
    const desc = this.mode === 'ideal' ? `Total ${planCost(this.plan)}, te quedarán ${G.gold - planCost(this.plan)}. Confirma para comprarlo y equiparlo todo.`
      : id === IDEAL ? this.idealDesc() : id ? ITEMS[id].desc || '' : '';
    wrap(desc, W - 24).slice(0, 2).forEach((l, i) => drawText(ctx, l, 12, 146 + i * 11, { color: '#d0d2e8' }));

    if (this.mode === 'qty') {
      const it = ITEMS[id];
      const unit = this.selling ? sellPrice(id) : it.price;
      const x = 40, y = 70, w = 150;
      drawWindow(ctx, x, y, w, 34);
      drawText(ctx, 'Cantidad', x + 10, y + 7, { color: COLORS.d });
      drawText(ctx, `< ${this.qty} >`, x + w - 10, y + 7, { align: 'right', color: COLORS.g });
      drawText(ctx, this.selling ? 'Recibes' : 'Total', x + 10, y + 19, { color: COLORS.d });
      drawText(ctx, String(unit * this.qty), x + w - 10, y + 19, { align: 'right' });
    }
    if (this.flashMsg) {
      const a = Math.min(1, this.flashMsg.t * 3);
      drawWindow(ctx, 60, 80, 200, 18, a);
      drawText(ctx, this.flashMsg.text, W / 2, 85, { align: 'center' });
    }
  }

  idealDesc() {
    if (!this.planAll.length) return 'Ya lleváis lo mejor que se vende aquí.';
    if (!this.plan.length) return 'Aquí hay mejoras para el grupo, pero no te llegan las monedas para ninguna.';
    if (planCost(this.plan) < planCost(this.planAll)) return 'No llega para todo: compra las mejoras que más rinden con lo que llevas.';
    return 'Compra y equipa lo mejor de la tienda para cada uno. Sólo armas, armaduras y accesorios.';
  }

  // Cuántas piezas recibe cada uno, con el muñeco ya vestido.
  renderIdealSummary(ctx, x, y) {
    const cost = planCost(this.plan);
    drawText(ctx, 'Total', x, y, { color: COLORS.d });
    drawText(ctx, String(cost), W - 10, y, { align: 'right', color: COLORS.g });
    drawText(ctx, 'Te quedarán', x, y + 11, { color: COLORS.d });
    drawText(ctx, String(G.gold - cost), W - 10, y + 11, { align: 'right' });
    const rowH = G.party.length > 3 ? 18 : 22;
    G.party.forEach((m, i) => {
      const yy = y + 36 + i * rowH;
      const mine = this.plan.filter((p) => p.m === m);
      const eq = { ...m.equip };
      for (const p of mine) eq[p.slot] = p.id;
      ctx.drawImage(charSprites(m.id, eq).down[0], x, yy - 6 + (mine.length ? Math.round(Math.sin(this.t * 6 + i) * 0.6) : 0));
      if (!mine.length) { drawText(ctx, 'Nada que cambiar', x + 22, yy + 2, { color: '#6f7290' }); return; }
      drawText(ctx, mine.length === 1 ? SLOT_NAME[mine[0].slot] : `${mine.length} piezas`, x + 22, yy + 2);
      drawText(ctx, String(planCost(mine)), W - 10, yy + 2, { align: 'right', color: COLORS.g });
    });
  }

  // Una pieza del plan: quién la lleva, qué sustituye y cómo cambian sus atributos.
  renderPlanDetail(ctx, p, x, y) {
    const { m, slot, id } = p;
    const old = ITEMS[m.equip[slot]], it = ITEMS[id];
    ctx.drawImage(charSprites(m.id, { ...m.equip, [slot]: id }).down[0], x, y - 4 + Math.round(Math.sin(this.t * 6) * 0.6));
    drawText(ctx, m.name, x + 22, y);
    drawText(ctx, SLOT_NAME[slot], x + 22, y + 10, { color: COLORS.d });
    drawText(ctx, 'Antes', x, y + 24, { color: COLORS.d });
    drawText(ctx, old ? old.name : 'Nada', W - 10, y + 24, { align: 'right', color: '#a8aac4' });
    drawText(ctx, 'Ahora', x, y + 35, { color: COLORS.d });
    drawText(ctx, it.name, W - 10, y + 35, { align: 'right', color: COLORS.g });
    const a = (old && old.stats) || {}, b = it.stats || {};
    const stats = Object.keys(STAT_SHORT).filter((s) => (a[s] || 0) !== (b[s] || 0)).slice(0, 4);
    stats.forEach((s, k) => {
      const d = (b[s] || 0) - (a[s] || 0);
      drawText(ctx, STAT_SHORT[s], x, y + 49 + k * 10, { color: COLORS.d });
      drawText(ctx, `${m.stat(s)} ▸ ${m.stat(s) + d}`, W - 10, y + 49 + k * 10, { align: 'right', color: d > 0 ? '#8ee07a' : '#ff7a7a' });
    });
    drawText(ctx, p.from === 'bag' ? 'Ya lo tienes' : 'Precio', x, y + 94, { color: COLORS.d });
    if (p.from === 'buy') drawText(ctx, String(p.price), W - 10, y + 94, { align: 'right', color: COLORS.g });
  }

  renderDetail(ctx, id, x, y) {
    const it = ITEMS[id];
    drawText(ctx, 'En posesión', x, y, { color: COLORS.d });
    drawText(ctx, String(G.count(id)), W - 10, y, { align: 'right' });
    if (it.kind === 'item') {
      if (this.selling) { drawText(ctx, 'Precio de venta', x, y + 14, { color: COLORS.d }); drawText(ctx, String(sellPrice(id)), W - 10, y + 14, { align: 'right', color: COLORS.g }); }
      return;
    }
    const equipped = G.party.reduce((n, m) => n + (['weapon', 'armor', 'acc'].some((s) => m.equip[s] === id) ? 1 : 0), 0);
    drawText(ctx, 'Equipado', x, y + 11, { color: COLORS.d });
    drawText(ctx, String(equipped), W - 10, y + 11, { align: 'right' });
    if (this.selling) { drawText(ctx, 'Precio de venta', x, y + 22, { color: COLORS.d }); drawText(ctx, String(sellPrice(id)), W - 10, y + 22, { align: 'right', color: COLORS.g }); }
    // comparación con lo que lleva cada miembro
    const slot = it.kind;
    const stats = Object.keys(it.stats || {});
    const shown = (MAIN_STAT[slot] || []).filter((s) => stats.includes(s)).concat(stats.filter((s) => !(MAIN_STAT[slot] || []).includes(s))).slice(0, 2);
    const rowH = G.party.length > 3 ? 18 : 22;
    G.party.forEach((m, i) => {
      const yy = y + 36 + i * rowH;
      // quien puede equiparlo aparece ya con la pieza puesta
      const spr = charSprites(m.id, m.canEquip(id) ? { ...m.equip, [slot]: id } : m.equip);
      const bob = m.canEquip(id) ? Math.round(Math.sin(this.t * 6 + i) * 0.6) : 0;
      ctx.globalAlpha = m.canEquip(id) ? 1 : 0.45;
      ctx.drawImage(spr.down[0], x, yy - 6 + bob);
      ctx.globalAlpha = 1;
      if (!m.canEquip(id)) { drawText(ctx, 'No puede', x + 22, yy + 2, { color: '#6f7290' }); return; }
      if (m.equip[slot] === id) { drawText(ctx, 'Equipado', x + 22, yy + 2, { color: COLORS.g }); return; }
      const cur = ITEMS[m.equip[slot]];
      shown.forEach((s, k) => {
        const d = ((it.stats || {})[s] || 0) - ((cur && cur.stats && cur.stats[s]) || 0);
        const col = d > 0 ? '#8ee07a' : d < 0 ? '#ff7a7a' : '#a8aac4';
        const arrow = d > 0 ? '↑' : d < 0 ? '↓' : '=';
        drawText(ctx, `${STAT_SHORT[s]} ${arrow}${Math.abs(d) || ''}`, x + 22 + k * 50, yy + 2, { color: col });
      });
    });
  }
}
