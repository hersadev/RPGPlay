// Tienda: comprar y vender, con selector de cantidad y comparación de equipo por personaje.
import { W, H, clamp } from '../engine/util.js';
import { input } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { drawText, wrap, COLORS } from '../engine/font.js';
import { ITEMS, SHOP } from '../data/db.js';
import { charSprites } from '../art/sprites.js';
import { drawWindow, ListMenu } from './ui.js';
import { G } from './state.js';

const KIND_ICON = { item: '●', weapon: '↑', armor: '■', acc: '★' };
const MAIN_STAT = { weapon: ['atk', 'mag'], armor: ['def', 'res'], acc: ['def', 'res', 'spd', 'mag', 'hp'] };
const STAT_SHORT = { hp: 'PV', mp: 'PM', atk: 'Ata', def: 'Def', mag: 'Mag', res: 'Res', spd: 'Vel' };
const sellPrice = (id) => Math.floor((ITEMS[id].price || 0) / 2);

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
    return this.stock.map((id) => {
      const it = ITEMS[id];
      return { label: it.name, right: it.price, value: id, enabled: G.gold >= it.price, icon: KIND_ICON[it.kind] };
    });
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
      if (r === 'confirm') {
        if (this.maxQty() <= 0) { sfx('buzzer'); this.flash(this.selling ? 'No te queda ninguno.' : 'No puedes llevar más.'); return; }
        this.qty = 1; this.mode = 'qty';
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
    } else {
      this.list.render(ctx, 6, 32, 164, { rowH: 12, active: this.mode === 'list' });
      if (!this.list.items.length) drawText(ctx, 'No tienes nada que vender.', 12, 34, { color: '#7a7c98' });
    }

    // panel de detalle
    drawWindow(ctx, 176, 24, W - 178, 112);
    const id = this.mode !== 'tab' ? this.cur : null;
    if (id) this.renderDetail(ctx, id, 182, 30);

    // descripción
    drawWindow(ctx, 2, 138, W - 4, 40);
    if (id) wrap(ITEMS[id].desc || '', W - 24).slice(0, 2).forEach((l, i) => drawText(ctx, l, 12, 146 + i * 11, { color: '#d0d2e8' }));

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
