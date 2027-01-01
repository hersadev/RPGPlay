// Juega el Capítulo II de principio a fin en un navegador sin ventana, con los enemigos
// debilitados para ir rápido, y comprueba de paso el menú, el autoguardado y los puzles.
// Uso: node tests/partida.mjs   (las capturas quedan en tests/capturas/)
import fs from 'node:fs';
import path from 'node:path';
import { servidor, navegador, abrirJuego, comprobar, resumen, CAPTURAS } from './entorno.mjs';

fs.mkdirSync(CAPTURAS, { recursive: true });
const srv = await servidor();
const browser = await navegador();
const { page, errores } = await abrirJuego(browser, srv.url);

const ev = (fn, arg) => page.evaluate(fn, arg);
const foto = (n) => page.screenshot({ path: path.join(CAPTURAS, n + '.png') });
const campo = () => ev(() => { const f = window.__game.field; return f ? { mapa: f.map.id, x: f.player.tx, y: f.player.ty, ocupado: f.busy } : {}; });
const flag = (k) => ev((k) => !!window.__G.flags[k], k);
const arriba = () => ev(() => window.__game.top && window.__game.top.constructor.name);
async function tecla(k, ms = 40) { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); }
/** Pulsa confirmar hasta que se cumpla la condición (o se agote el tiempo). */
async function avanzar(cond, max = 500) {
  for (let i = 0; i < max; i++) {
    if (await ev(cond)) return true;
    await tecla('KeyZ'); await page.waitForTimeout(90);
  }
  return false;
}
const libre = () => avanzar(() => { const g = window.__game; return g.top && g.top.constructor.name === 'FieldScene' && !g.field.busy && !g.transitioning; }, 200);
async function ir(mapa, x, y, dir = 'down') {
  await ev(([m, x, y, d]) => { const f = window.__game.field; f.load(m, x, y, d); f.regroup(); }, [mapa, x, y, dir]);
  await page.waitForTimeout(600);
}
async function examinar(x, y, dir) {
  await ev(([x, y, d]) => { const f = window.__game.field; Object.assign(f.player, { tx: x, ty: y, x: x * 16, y: y * 16, dir: d }); f.regroup(); }, [x, y, dir]);
  await page.waitForTimeout(80);
  await tecla('KeyZ');
  await page.waitForTimeout(350);
  await libre();
}

// ----------------------------------------------------------------- final del Capítulo I
console.log('Preparación');
await ev(async () => {
  const { G } = await import('/src/game/state.js');
  const { FieldScene } = await import('/src/game/field.js');
  const { ENEMIES } = await import('/src/data/db.js');
  for (const e of Object.values(ENEMIES)) e.hp = Math.min(e.hp, 30);
  localStorage.clear();
  G.newGame();
  G.addMember('mirel'); G.addMember('bram');
  for (const m of G.party) { m.level = 12; m.fullHeal(); }
  G.addItem('farol');
  for (const k of ['introDone', 'mirelJoined', 'bramJoined', 'bramFought', 'faroView', 'faroEnter', 'gateOpen', 'armorDone', 'bossIntro', 'dawn', 'cleared', 'forestTip', 'tipBattle']) G.set(k);
  const g = window.__game, f = new FieldScene(g);
  f.load('cima', 8, 7, 'down');
  g.replaceAll(f);
});
await page.waitForTimeout(1200);
comprobar(await arriba() === 'ChapterScene', 'al cargar la cima tras el Capítulo I aparece la portada del Capítulo II');
await foto('01_portada');
await avanzar(() => window.__G.flags.ch2 && window.__game.field.map.id === 'casa' && !window.__game.field.busy);
comprobar((await campo()).mapa === 'casa', 'la mañana siguiente empieza en casa');
comprobar(await ev(() => window.__G.has('lente')), 'Teodoro entrega la lente');

// ----------------------------------------------------------------- menú
console.log('\nMenú');
await tecla('KeyC'); await page.waitForTimeout(300);
comprobar(await arriba() === 'MenuScene', 'se abre el menú');
await foto('02_menu');
const objetivo = await ev(async () => (await import('/src/game/quests.js')).objective());
comprobar(/Paso de Escarcha/.test(objetivo), 'el objetivo apunta al Paso de Escarcha: «' + objetivo + '»');
// Orden: cambiar al primero por el segundo
await ev(() => { const m = window.__game.top; m.cmd.index = m.cmd.items.findIndex((i) => i.value === 'order'); });
await tecla('KeyZ'); await page.waitForTimeout(120);
await tecla('KeyZ'); await page.waitForTimeout(120);
await tecla('ArrowDown'); await page.waitForTimeout(120);
await tecla('KeyZ'); await page.waitForTimeout(200);
await foto('03_orden');
comprobar(await ev(() => window.__G.party[0].id === 'mirel' && window.__game.field.player.look === 'mirel'), 'Orden: Mirel pasa a ir en cabeza, también en el mapa');
// el cursor sigue en el segundo puesto, donde ahora está Aren
await tecla('KeyZ'); await page.waitForTimeout(120);
await tecla('ArrowUp'); await page.waitForTimeout(120);
await tecla('KeyZ'); await page.waitForTimeout(200);
comprobar(await ev(() => window.__G.party.map((m) => m.id).join() === 'aren,mirel,bram'), 'Orden: se puede deshacer el cambio');
await tecla('KeyX'); await page.waitForTimeout(200);
// Mapa
await ev(() => { const m = window.__game.top; m.cmd.index = m.cmd.items.findIndex((i) => i.value === 'map'); m.cmd.fixScroll(); });
await tecla('KeyZ'); await page.waitForTimeout(300);
comprobar(await ev(() => window.__game.top.mode === 'map'), 'Mapa: se abre');
await foto('04_mapa_casa');
await tecla('KeyX'); await page.waitForTimeout(200);
// Bestiario vacío
await ev(() => { const m = window.__game.top; m.cmd.index = m.cmd.items.findIndex((i) => i.value === 'bestiary'); m.cmd.fixScroll(); });
await tecla('KeyZ'); await page.waitForTimeout(300);
comprobar(await ev(() => window.__game.top.mode === 'main' && !!window.__game.top.msg), 'Bestiario: avisa si aún no se ha vencido a nadie');
await tecla('KeyZ'); await page.waitForTimeout(200);
await tecla('KeyC'); await page.waitForTimeout(300);
await libre();

// ----------------------------------------------------------------- aldea y paso
console.log('\nAldea y Paso de Escarcha');
await ir('aldea', 33, 12, 'right');
await page.keyboard.down('ArrowRight'); await page.waitForTimeout(700); await page.keyboard.up('ArrowRight');
await page.waitForTimeout(1200);
comprobar((await campo()).mapa === 'paso', 'la salida del este lleva al Paso de Escarcha');
comprobar(await ev(() => !!localStorage.getItem('ecos-del-alba:slotauto')), 'cruzar de mapa hace un autoguardado');
await libre();
await foto('05_paso');
await ir('paso', 18, 15, 'up');
await tecla('ArrowUp', 260);
await page.waitForTimeout(400);
await avanzar(() => window.__G.flags.yaraJoined && window.__game.top.constructor.name === 'FieldScene' && !window.__game.field.busy, 700);
comprobar(await ev(() => window.__G.party.map((m) => m.id).join() === 'aren,mirel,bram,yara'), 'Yara se une tras el combate');
await foto('06_yara');
await ir('refugio', 6, 7, 'up');
await foto('07_refugio');

// ----------------------------------------------------------------- Ostrael
console.log('\nRuinas de Ostrael');
await ir('ostrael', 19, 34, 'up');
await libre();
await examinar(8, 15, 'up'); // pedestal
comprobar(await flag('beamOn:ostrael'), 'la lente enciende el pedestal');
await examinar(13, 14, 'right'); // gira o1 a una posición cualquiera
await examinar(8, 15, 'up');     // recolocar
await page.waitForTimeout(100);
comprobar(await ev(() => window.__G.flags['mirror:o1'] === undefined), 'el pedestal devuelve los espejos a su sitio');
await examinar(13, 14, 'right');
await examinar(13, 10, 'right');
comprobar(await flag('ostraelDoor'), 'los espejos abren la puerta del templo');
await ir('ostrael', 19, 9, 'up');
await foto('08_templo');
await examinar(13, 8, 'up'); // mural
await ev(() => { const g = window.__game; g.openMenu(); });
await page.waitForTimeout(300);
await ev(() => { const m = window.__game.top; m.cmd.index = m.cmd.items.findIndex((i) => i.value === 'map'); });
await tecla('KeyZ'); await page.waitForTimeout(300);
await foto('09_mapa_ostrael');
await tecla('KeyX'); await page.waitForTimeout(150);
await ev(() => { const m = window.__game.top; m.cmd.index = m.cmd.items.findIndex((i) => i.value === 'bestiary'); });
await tecla('KeyZ'); await page.waitForTimeout(300);
comprobar(await ev(() => window.__game.top.mode === 'bestiary'), 'Bestiario: recoge a los enemigos vencidos');
await foto('10_bestiario');
await tecla('KeyX'); await page.waitForTimeout(150);
await tecla('KeyC'); await page.waitForTimeout(300);
await libre();

// ----------------------------------------------------------------- cripta y jefe
console.log('\nCripta y santuario');
await ir('cripta', 15, 25, 'up');
await libre();
await examinar(4, 20, 'left');
for (const [x, y] of [[8, 20], [8, 12], [19, 12], [19, 16]]) await examinar(x, y, 'right');
comprobar(await flag('cryptSeal'), 'los cuatro espejos rompen el sello de la cripta');
await foto('11_cripta');
await ir('santuario', 9, 13, 'up');
await page.waitForTimeout(2500);
await avanzar(() => window.__game.top.constructor.name === 'BattleScene', 250);
comprobar(await arriba() === 'BattleScene', 'empieza el combate contra el jefe');
await page.waitForTimeout(2000);
await foto('12_jefe');
await avanzar(() => window.__G.flags.cleared2 || window.__game.top.constructor.name === 'GameOverScene', 1500);
comprobar(await flag('cleared2'), 'se completa el Capítulo II');
await page.waitForTimeout(2500);
comprobar(await arriba() === 'EndingScene', 'aparece la pantalla de fin de capítulo');
await foto('13_final');

comprobar(!errores.length, 'sin errores en la consola' + (errores.length ? ':\n' + errores.join('\n') : ''));
await browser.close();
srv.cerrar();
process.exit(resumen() ? 1 : 0);
