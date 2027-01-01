// Prueba «Equipo ideal» de la tienda: que no gaste más de lo que hay, que aproveche lo que ya
// está en la bolsa, que equipe lo comprado y que no proponga nada cuando ya lleváis lo mejor.
// También que «Óptimo» del menú venda lo que se quita si ya no le sirve a nadie.
// Uso: node tests/tienda.mjs   (las capturas quedan en tests/capturas/)
import fs from 'node:fs';
import path from 'node:path';
import { servidor, navegador, abrirJuego, comprobar, resumen, CAPTURAS } from './entorno.mjs';

fs.mkdirSync(CAPTURAS, { recursive: true });
const srv = await servidor();
const browser = await navegador();
const { page, errores } = await abrirJuego(browser, srv.url);
const ev = (fn, a) => page.evaluate(fn, a);
const foto = (n) => page.screenshot({ path: path.join(CAPTURAS, 'tienda_' + n + '.png') });
async function tecla(k) { await page.keyboard.down(k); await page.waitForTimeout(40); await page.keyboard.up(k); await page.waitForTimeout(120); }
const estado = () => ev(() => {
  const G = window.__G, s = window.__game.top;
  return {
    oro: G.gold, bolsa: { ...G.items },
    equipo: Object.fromEntries(G.party.map((m) => [m.id, { ...m.equip }])),
    plan: (s.plan || []).map((p) => ({ quien: p.m.id, hueco: p.slot, id: p.id, de: p.from, precio: p.price })),
  };
});

console.log('Con pocas monedas');
await ev(async () => {
  const { G } = await import('/src/game/state.js');
  const { ShopScene } = await import('/src/game/shop.js');
  const { SHOP_CH3 } = await import('/src/data/db.js');
  localStorage.clear();
  G.newGame(); G.addMember('mirel'); G.addMember('bram'); G.addMember('yara');
  G.gold = 2000; G.items.cota = 1;
  window.__game.push(new ShopScene(window.__game, SHOP_CH3));
});
await tecla('KeyZ'); // Comprar
await foto('1_lista');
let e = await estado();
const coste = e.plan.reduce((a, p) => a + p.precio, 0);
comprobar(e.plan.length > 0, `propone ${e.plan.length} piezas`);
comprobar(coste <= 2000, `no pasa de las monedas (${coste})`);
comprobar(e.plan.some((p) => p.id === 'cota' && p.de === 'bag' && p.quien === 'aren'), 'equipa a Aren la cota que había en la bolsa');
comprobar(e.plan.every((p) => !['pocion', 'eter', 'remedio', 'bomba'].includes(p.id)), 'no compra consumibles');
await tecla('KeyZ'); // revisar el plan
await foto('2_plan');
await tecla('KeyZ'); // comprarlo todo
e = await estado();
comprobar(e.oro === 2000 - coste, `cobra lo anunciado (quedan ${e.oro})`);
comprobar(e.equipo.aren.armor === 'cota' && !e.bolsa.cota, 'la cota pasa de la bolsa a Aren');
comprobar(e.bolsa.ropa === 1, 'la armadura vieja vuelve a la bolsa');
comprobar(e.plan.length === 0, 'no queda ninguna mejora que se pueda pagar');

console.log('Con monedas de sobra');
await ev(() => { window.__G.gold = 99999; const s = window.__game.top; s.list.setItems(s.buyItems()); });
await tecla('KeyZ'); await tecla('KeyZ');
await foto('3_todo');
e = await estado();
comprobar(e.plan.length === 0, 'después de comprarlo todo no propone nada más');
comprobar(e.equipo.yara.weapon === 'daga_acero' && e.equipo.mirel.weapon === 'baculo_cristal', 'cada uno lleva el arma de su tipo');

console.log('Óptimo del menú vende lo viejo');
await ev(async () => {
  const { G } = await import('/src/game/state.js');
  const { MenuScene } = await import('/src/game/menu.js');
  const g = window.__game;
  g.pop();
  G.newGame(); G.addMember('bram');
  // Aren estrena espada y jubón; su espada corta y su ropa no mejoran a nadie y se venden.
  G.gold = 0; G.items = { espada_hierro: 1, jubon: 1 };
  const menu = g.push(new MenuScene(g));
  menu.openEquip(G.party[0]);
  menu.eqSlots.index = menu.eqSlots.items.findIndex((it) => it.value === 'optimize');
});
await tecla('KeyZ');
await foto('4_optimo');
e = await ev(() => { const G = window.__G; return { oro: G.gold, bolsa: { ...G.items }, aren: { ...G.party[0].equip }, msg: window.__game.top.msg && window.__game.top.msg.text }; });
comprobar(e.aren.weapon === 'espada_hierro' && e.aren.armor === 'jubon', 'equipa lo mejor de la bolsa');
comprobar(!e.bolsa.espada_corta && !e.bolsa.ropa, 'vende la espada y la ropa que ya no sirven a nadie');
comprobar(e.oro === 30 + 20, `cobra la mitad de su precio (${e.oro})`);
comprobar(/Vendes 2 piezas/.test(e.msg || ''), `lo avisa: «${e.msg}»`);

await ev(async () => {
  const { G } = await import('/src/game/state.js');
  const g = window.__game, menu = g.top;
  menu.msg = null;
  // Una cota que le vendría mejor a Bram que su hábito no se vende aunque Aren la deje.
  G.gold = 0; G.items = { loriga: 1 }; G.party[0].equip.armor = 'cota';
  menu.openEquip(G.party[0]);
  menu.eqSlots.index = menu.eqSlots.items.findIndex((it) => it.value === 'optimize');
});
await tecla('KeyZ');
e = await ev(() => { const G = window.__G; return { oro: G.gold, bolsa: { ...G.items } }; });
comprobar(e.bolsa.cota === 1 && e.oro === 0, 'guarda lo que todavía le sirve a otro del grupo');

comprobar(!errores.length, 'sin errores en la consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
const fallos = resumen();
await browser.close(); srv.cerrar();
process.exit(fallos ? 1 : 0);
