// Simula combates del Capítulo II con estadísticas reales y un piloto automático sensato
// (cura cuando hace falta, aprovecha debilidades, roba y revive). Sirve para vigilar la dificultad:
// si algún combate se pierde con el nivel previsto, algo se ha desequilibrado.
// Uso: node tests/combates.mjs
import fs from 'node:fs';
import path from 'node:path';
import { servidor, navegador, abrirJuego, comprobar, resumen, CAPTURAS } from './entorno.mjs';

fs.mkdirSync(CAPTURAS, { recursive: true });
const srv = await servidor();
const browser = await navegador();
const { page, errores } = await abrirJuego(browser, srv.url);

// Piloto automático: estrategia sencilla pero sensata. Acelera el juego x8.
await page.evaluate(async () => {
  const { G, Member } = await import('/src/game/state.js');
  const { SKILLS } = await import('/src/data/db.js');
  const { FieldScene } = await import('/src/game/field.js');
  const { Settings } = await import('/src/engine/save.js');
  Settings.data.battleMode = 'wait';
  window.__log = [];
  window.__setup = (level, equip, members = ['aren', 'mirel', 'bram', 'yara']) => {
    G.newGame();
    G.party = members.map((id) => new Member(id, level));
    for (const m of G.party) {
      for (const [slot, it] of Object.entries(equip[m.id] || {})) { G.addItem(it); m.setEquip(slot, it); }
      m.fullHeal();
    }
    G.addItem('pocion', 6); G.addItem('pocion_alta', 3); G.addItem('eter', 2); G.addItem('remedio', 3);
    G.set('tipBattle');
    const g = window.__game;
    if (!g.field) { const f = new FieldScene(g); f.load('paso', 18, 20, 'up'); g.replaceAll(f); }
  };
  window.__fight = (formation, bg) => new Promise((res) => {
    const g = window.__game;
    const stats = { formation, used: {}, turns: 0 };
    g.startBattle({ formation, bg, canFlee: false }, (r) => {
      stats.result = r;
      stats.party = G.party.map((m) => `${m.id} ${m.hp}/${m.maxHp} pm ${m.mp}`);
      res(stats);
    });
    const tick = setInterval(() => {
      const b = g.top;
      if (g.top && g.top.constructor.name === 'GameOverScene') { clearInterval(tick); stats.result = 'gameover'; stats.party = []; res(stats); return; }
      if (!b || b.constructor.name !== 'BattleScene') return;
      if (b.core && !stats.core) stats.core = true;
      if (b.core) { stats.corePhase2 = stats.corePhase2 || !!b.core.phase2; stats.coreCharged = stats.coreCharged || !!b.core.charged; }
      if (b.result) { clearInterval(tick); return; }
      if (!b.menu || b.state !== 'main') return;
      const u = b.menu.unit;
      const foes = b.enemies.filter((e) => e.alive && !e.gone);
      const allies = b.party;
      const low = allies.filter((a) => a.alive && a.hp < a.maxHp * 0.45);
      const dead = allies.filter((a) => !a.alive);
      const has = (s) => u.m.skills.includes(s) && u.mp >= SKILLS[s].mp;
      let action = { skill: 'attack', targets: [foes[0]] };
      // objetivo: los brazos primero si hay centinela
      const arm = foes.find((e) => e.d.custom === 'brazo');
      const core = foes.find((e) => e.d.custom === 'centinela');
      const tgt = core && core.charged ? core : arm || foes.reduce((a, e) => (e.hp < a.hp ? e : a), foes[0]);
      action.targets = [tgt];
      if (u.limit >= 100) action = { skill: u.m.def.limit, targets: SKILLS[u.m.def.limit].target === 'enemies' ? foes : SKILLS[u.m.def.limit].target === 'allies' ? allies.filter((a) => a.alive) : [tgt] };
      else if (u.id === 'bram') {
        if (dead.length && has('revivir')) action = { skill: 'revivir', targets: [dead[0]] };
        else if (low.length >= 2 && has('bendicion')) action = { skill: 'bendicion', targets: allies.filter((a) => a.alive) };
        else if (low.length && has('cura')) action = { skill: 'cura', targets: [low[0]] };
      } else if (u.id === 'mirel') {
        const weak = (el) => tgt.d.weak && tgt.d.weak.includes(el);
        const pick = ['rayo', 'centella', 'llamarada', 'chispa', 'ventisca', 'escarcha'].find((s) => has(s) && weak(SKILLS[s].elem));
        if (pick) action = { skill: pick, targets: SKILLS[pick].target === 'enemies' ? foes : [tgt] };
        else if (foes.length >= 2 && has('llamarada')) action = { skill: 'llamarada', targets: foes };
        else if (has('chispa')) action = { skill: 'chispa', targets: [tgt] };
      } else if (u.id === 'yara') {
        const thief = foes.find((e) => e.d.steal && !e.stolen);
        if (thief && !stats.used.hurtarTry) { stats.used.hurtarTry = 1; action = { skill: 'hurtar', targets: [thief] }; }
        else if (foes.some((e) => e.d.fly) && has('filo_viento')) action = { skill: 'filo_viento', targets: [foes.find((e) => e.d.fly)] };
        else if (foes.length >= 2 && has('abanico')) action = { skill: 'abanico', targets: foes };
      } else if (u.id === 'aren') {
        if (has('tajo_solar') && core) action = { skill: 'tajo_solar', targets: [tgt] };
        else if (has('tajo_doble')) action = { skill: 'tajo_doble', targets: [tgt] };
      }
      if (low.length && u.id !== 'bram' && !G.member('bram') && G.has('pocion')) action = { item: 'pocion', targets: [low[0]] };
      stats.used[action.skill || action.item] = (stats.used[action.skill || action.item] || 0) + 1;
      stats.turns++;
      b.commit(action);
    }, 30);
  });
});
// acelerar el bucle: más pasos de actualización por fotograma
await page.evaluate(() => {
  const g = window.__game;
  const up = g.update.bind(g);
  g.update = (dt) => { for (let i = 0; i < 8; i++) up(dt); };
});

const EQ1 = { aren: { weapon: 'hoja_ascua', armor: 'cota' }, mirel: { weapon: 'cetro_lunar', armor: 'tunica_enc' }, bram: { weapon: 'lucero', armor: 'cota' }, yara: {} };
const EQ2 = { aren: { weapon: 'sable_viajero', armor: 'loriga', acc: 'bufanda' }, mirel: { weapon: 'baculo_cristal', armor: 'tunica_escarcha' }, bram: { weapon: 'maza_runica', armor: 'loriga' }, yara: { weapon: 'daga_acero', armor: 'abrigo_pieles' } };
const EQ3 = { aren: { weapon: 'hoja_velador', armor: 'loriga', acc: 'talisman_velador' }, mirel: { weapon: 'baculo_cristal', armor: 'tunica_escarcha' }, bram: { weapon: 'maza_runica', armor: 'loriga' }, yara: { weapon: 'colmillo_viento', armor: 'abrigo_pieles' } };

const plan = [
  ['Sin Yara, final cap. I', 9, EQ1, ['aren', 'mirel', 'bram'], [['p1', 'snow'], ['p2', 'snow'], ['p5', 'snow']]],
  ['Garra Blanca', 10, EQ1, null, [['garra', 'snow']]],
  ['Paso', 11, EQ2, null, [['p5', 'snow'], ['p6', 'snow']]],
  ['Ostrael', 12, EQ2, null, [['o3', 'ruins'], ['o5', 'ruins'], ['o6', 'ruins']]],
  ['Cripta', 13, EQ3, null, [['c2', 'crypt'], ['c4', 'crypt'], ['c5', 'crypt']]],
  ['Centinela', 14, EQ3, null, [['centinela', 'crypt']]],
];
for (const [name, lv, eq, members, fights] of plan) {
  console.log(`\n== ${name} (nivel ${lv})`);
  for (const [formation, bg] of fights) {
    await page.evaluate(([lv, eq, members]) => window.__setup(lv, eq, members || undefined), [lv, eq, members]);
    const t0 = Date.now();
    await page.evaluate(([f, bg]) => { window.__res = null; window.__fight(f, bg).then((r) => (window.__res = r)); }, [formation, bg]);
    let r = null;
    for (let i = 0; i < 3000 && !r; i++) {
      await page.waitForTimeout(150);
      r = await page.evaluate(() => window.__res);
      const need = await page.evaluate(() => { const b = window.__game.top; return !!b && (b.constructor.name !== 'BattleScene' || b.state !== 'main' || !!b.tipBox || !!b.tipping); });
      if (need && !r) { await page.keyboard.down('KeyZ'); await page.waitForTimeout(30); await page.keyboard.up('KeyZ'); }
    }
    if (!comprobar(!!r, `${formation}: el combate termina`)) { await page.screenshot({ path: path.join(CAPTURAS, `atasco_${formation}.png`) }); continue; }
    comprobar(r.result === 'win', `${formation}: victoria en ${r.turns} órdenes (${((Date.now() - t0) / 1000).toFixed(0)} s) · ${r.party.join(' · ')}`);
    if (r.core) comprobar(r.corePhase2 && r.coreCharged, `${formation}: el jefe pasa por todas sus fases`);
    await page.waitForTimeout(1500);
  }
}
comprobar(!errores.length, 'sin errores en la consola' + (errores.length ? ':\n' + errores.join('\n') : ''));
await browser.close();
srv.cerrar();
process.exit(resumen() ? 1 : 0);
