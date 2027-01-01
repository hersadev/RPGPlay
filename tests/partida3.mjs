// Juega el Capítulo III de principio a fin en un navegador sin ventana, con los enemigos
// debilitados para ir rápido, y comprueba los puzles de las campanas y de los tomos.
// Uso: node tests/partida3.mjs   (las capturas quedan en tests/capturas/)
import fs from 'node:fs';
import path from 'node:path';
import { servidor, navegador, abrirJuego, comprobar, resumen, CAPTURAS } from './entorno.mjs';

fs.mkdirSync(CAPTURAS, { recursive: true });
const srv = await servidor();
const browser = await navegador();
const { page, errores } = await abrirJuego(browser, srv.url);

const ev = (fn, arg) => page.evaluate(fn, arg);
const foto = (n) => page.screenshot({ path: path.join(CAPTURAS, 'c3_' + n + '.png') });
const campo = () => ev(() => { const f = window.__game.field; return f ? { mapa: f.map.id, x: f.player.tx, y: f.player.ty, ocupado: f.busy } : {}; });
const flag = (k) => ev((k) => !!window.__G.flags[k], k);
const arriba = () => ev(() => window.__game.top && window.__game.top.constructor.name);
async function tecla(k, ms = 40) { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); }
async function avanzar(cond, max = 500) {
  for (let i = 0; i < max; i++) {
    if (await ev(cond)) return true;
    await tecla('KeyZ'); await page.waitForTimeout(90);
  }
  return false;
}
const libreCond = () => { const g = window.__game; return g.top && g.top.constructor.name === 'FieldScene' && !g.field.busy && !g.transitioning; };
const libre = (max = 200) => avanzar(libreCond, max);
async function ir(mapa, x, y, dir = 'down') {
  await ev(([m, x, y, d]) => { const f = window.__game.field; f.load(m, x, y, d); f.regroup(); }, [mapa, x, y, dir]);
  await page.waitForTimeout(600);
}
/** Se coloca en una casilla libre junto a (x, y), mirando hacia ella, y pulsa confirmar. */
async function examinar(x, y) {
  const ok = await ev(([x, y]) => {
    const f = window.__game.field;
    for (const [dx, dy, d] of [[0, 1, 'up'], [0, -1, 'down'], [1, 0, 'left'], [-1, 0, 'right']]) {
      const px = x + dx, py = y + dy;
      if (f.map.isSolid(px, py) || f.actorAt(px, py)) continue;
      Object.assign(f.player, { tx: px, ty: py, x: px * 16, y: py * 16, dir: d });
      f.regroup();
      return true;
    }
    return false;
  }, [x, y]);
  if (!ok) throw new Error(`no hay casilla libre junto a (${x}, ${y})`);
  await page.waitForTimeout(80);
  await tecla('KeyZ');
  await page.waitForTimeout(350);
  await libre();
}

// ----------------------------------------------------------------- comienzo
console.log('Preparación');
await ev(async () => {
  const { G } = await import('/src/game/state.js');
  const { FieldScene } = await import('/src/game/field.js');
  const { ENEMIES } = await import('/src/data/db.js');
  for (const e of Object.values(ENEMIES)) e.hp = Math.min(e.hp, 30);
  localStorage.clear();
  G.newGame();
  for (const id of ['mirel', 'bram', 'yara']) G.addMember(id);
  for (const m of G.party) { m.level = 16; m.fullHeal(); }
  G.addItem('farol'); G.addItem('lente');
  for (const k of ['introDone', 'mirelJoined', 'bramJoined', 'faroEnter', 'gateOpen', 'dawn', 'cleared', 'ch2', 'yaraJoined', 'ostraelEnter', 'ostraelDoor', 'cryptSeal', 'sanctuaryIntro', 'cleared2', 'forestTip', 'tipBattle']) G.set(k);
  const g = window.__game, f = new FieldScene(g);
  f.load('santuario', 9, 9, 'down');
  g.replaceAll(f);
});
await page.waitForTimeout(1200);
comprobar(await arriba() === 'ChapterScene', 'al continuar tras el Capítulo II aparece la portada del Capítulo III');
await foto('01_portada');
await avanzar(() => window.__G.flags.ch3 && window.__game.field.map.id === 'aldea' && !window.__game.field.busy);
comprobar((await campo()).mapa === 'aldea', 'el capítulo empieza en la aldea');
const objetivo = await ev(async () => (await import('/src/game/quests.js')).objective());
comprobar(/Piedragris/.test(objetivo), 'el objetivo apunta a Piedragris: «' + objetivo + '»');

// ----------------------------------------------------------------- sendero
console.log('\nSendero');
await ir('aldea', 2, 20, 'left');
await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(700); await page.keyboard.up('ArrowLeft');
await page.waitForTimeout(1200);
comprobar((await campo()).mapa === 'sendero', 'la salida del oeste lleva al sendero');
await libre();
await foto('02_sendero');
await examinar(...(await ev(() => { const n = window.__game.field.npcs.find((a) => a.talk === 'peregrino'); return [n.tx, n.ty]; })));
comprobar(await ev(() => window.__G.has('pocion_alta')), 'la peregrina da pociones');

// ----------------------------------------------------------------- patio
console.log('\nPatio de Piedragris');
await ir('piedragris', 17, 23, 'up');
await avanzar(() => window.__G.flags.piedragrisEnter && !window.__game.field.busy);
await foto('03_patio');
comprobar(await ev(() => window.__game.field.map.isSolid(17, 5)), 'las zarzas cierran la puerta del claustro');
await ir('piedragris', 17, 7, 'up');
await tecla('ArrowUp', 260);
await page.waitForTimeout(400);
await avanzar(() => window.__game.top.constructor.name === 'BattleScene', 200);
await page.waitForTimeout(1500);
await foto('04_zarza');
await avanzar(() => window.__G.flags.zarzaDone && window.__game.top.constructor.name === 'FieldScene' && !window.__game.field.busy, 800);
comprobar(await flag('zarzaDone'), 'se vence a las zarzas');
comprobar(await ev(() => !window.__game.field.map.isSolid(17, 5)), 'la puerta del claustro queda libre');

// ----------------------------------------------------------------- claustro y campanas
console.log('\nClaustro');
await ir('claustro', 18, 25, 'up');
await libre();
await foto('05_claustro');
await examinar(29, 4); // abad dormido
comprobar(await flag('bellHint'), 'el abad dormido da la pista de las campanas');
await examinar(11, 1); // placa del canto
const BELL = { esperanza: 13, aurora: 15, vigilia: 17 };
/** Toca una campana: confirma sólo lo justo, para no volver a tocarla sin querer. */
async function campana(b) {
  await ev((x) => { const f = window.__game.field; Object.assign(f.player, { tx: x, ty: 3, x: x * 16, y: 48, dir: 'up' }); f.regroup(); }, BELL[b]);
  await page.waitForTimeout(80);
  await tecla('KeyZ'); await page.waitForTimeout(200); // examinar
  await avanzar(() => window.__game.field.choice.active, 40); // pasa el texto hasta la elección
  await tecla('KeyZ'); // «Tocar»
  await page.waitForFunction(() => !window.__game.field.busy || window.__game.field.dialog.active, null, { timeout: 5000 }).catch(() => {});
}
await campana('esperanza');
await libre();
comprobar(await ev(() => !window.__game.field.bellSeq.length && !window.__G.flags.monksAwake), 'un orden equivocado reinicia las campanas');
for (const b of ['aurora', 'esperanza', 'vigilia']) await campana(b);
comprobar(await ev(() => window.__game.field.bellSeq.join() === 'aurora,esperanza,vigilia' && !window.__G.flags.monksAwake), 'a mitad del canto los monjes siguen dormidos');
await campana('aurora');
await avanzar(() => window.__G.flags.archiveOpen && window.__G.flags.monksAwake && window.__game.field && !window.__game.field.busy, 400);
comprobar(await flag('monksAwake'), 'el canto de vísperas despierta a los monjes');
comprobar(await ev(() => window.__G.has('llave_archivo') && !window.__game.field.map.isSolid(2, 4)), 'el abad entrega la llave y se abre la reja');
comprobar(await ev(() => !!window.__game.field.npc('severo')), 'el abad aparece despierto');
await foto('06_abad');

// ----------------------------------------------------------------- archivo
console.log('\nArchivo');
await ir('archivo', 17, 27, 'up');
await libre();
await foto('07_archivo');
comprobar(await ev(() => window.__game.field.map.isSolid(17, 3)), 'la puerta del fondo está cerrada');
for (const [x, y] of [[2, 22], [4, 2], [31, 2]]) await examinar(x, y);
comprobar(await ev(() => ['tomo_alba', 'tomo_cadena', 'tomo_precio'].every((t) => window.__G.has(t))), 'se recogen los tres tomos');
comprobar(await flag('priceKnown'), 'se lee el último tomo');
await examinar(22, 5); // atril del precio: el primer libro de la lista no encaja
comprobar(!(await flag('placed:precio')) && (await ev(() => window.__G.has('tomo_alba'))), 'un tomo en el atril equivocado se rechaza');
for (const [x, y] of [[12, 5], [17, 6], [22, 5]]) await examinar(x, y);
await libre();
comprobar(await flag('tomesPlaced'), 'los tres tomos abren la puerta');
comprobar(await ev(() => !window.__game.field.map.isSolid(17, 3)), 'la puerta del fondo queda abierta');
await foto('08_atriles');

// ----------------------------------------------------------------- jefe y final
console.log('\nCorazón del archivo');
await ir('legajos', 9, 14, 'up');
await page.waitForTimeout(2500);
await avanzar(() => window.__game.top.constructor.name === 'BattleScene', 250);
comprobar(await arriba() === 'BattleScene', 'empieza el combate contra el jefe');
await page.waitForTimeout(2000);
await foto('09_jefe');
await avanzar(() => window.__G.flags.cleared3 || window.__game.top.constructor.name === 'GameOverScene', 1500);
comprobar(await flag('cleared3'), 'se completa el Capítulo III');
comprobar(await ev(() => window.__G.member('bram').skills.includes('vigilia')), 'Bram aprende su nueva técnica');
await page.waitForTimeout(2500);
comprobar(await arriba() === 'EndingScene', 'aparece la pantalla de fin de capítulo');
await foto('10_final');

comprobar(!errores.length, 'sin errores en la consola' + (errores.length ? ':\n' + errores.join('\n') : ''));
await browser.close();
srv.cerrar();
process.exit(resumen() ? 1 : 0);
