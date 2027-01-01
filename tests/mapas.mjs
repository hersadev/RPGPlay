// Comprueba los mapas sin abrir el juego: que estén bien formados, que todo se pueda alcanzar
// y que los puzles de luz tengan solución. Uso: node tests/mapas.mjs [mapa ...]
import { MAPS } from '../src/data/maps.js';
import { FORMATIONS } from '../src/data/db.js';
import { comprobar, resumen } from './entorno.mjs';

const OBJ_CHARS = new Set(['T', 'P', 'b', 'R', 'k', 'f', 'L', '|', 'B']);
const SOLID_GROUND = new Set(['~', 'W', 'x', 'n', 'c']);
// Huella de los objetos que ocupan más de una casilla o que se pueden pisar.
const HUELLA = {
  sealDoor: [3, 1], altar: [3, 1], table: [2, 1], shelf: [2, 1], fireplace: [2, 1], bed: [1, 2], well: [2, 2],
  greatLamp: [3, 2], gate: [3, 1], lighthouse: [5, 3], thornWall: [3, 1], archiveDoor: [3, 1], bench: [2, 1],
  mural: [2, 1, false], hat: [1, 1, false], stairsUp: [1, 1, false], stairsDown: [1, 1, false], doorway: [3, 2, false],
};
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const REFLECT = [{ right: 'up', up: 'right', left: 'down', down: 'left' }, { right: 'down', down: 'right', left: 'up', up: 'left' }];

/** Construye la rejilla de casillas sólidas. abiertas: indicadores que se dan por puestos (puertas abiertas). */
function rejilla(def, abiertas) {
  const H = def.rows.length, W = def.rows[0].length;
  const solid = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => {
    const c = def.rows[y][x];
    return SOLID_GROUND.has(c) || OBJ_CHARS.has(c);
  }));
  const objs = [...(def.objects || []), ...(def.chests || []).map((c) => ({ type: 'chest', x: c.x, y: c.y }))];
  for (const o of objs) {
    if (o.hideIf && abiertas.has(o.hideIf)) continue;
    const [w, h, s = true] = o.type === 'house' ? [o.w, o.h] : o.type === 'counter' && o.run ? [o.run, 1] : HUELLA[o.type] || [1, 1];
    if (!s) continue;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = o.x + i, y = o.y + j;
      if (o.type === 'house' && i === o.door && j === h - 1) continue;
      if (Array.isArray(o.door) && o.door[0] === x && o.door[1] === y) continue;
      if (y < H && x < W) solid[y][x] = true;
    }
  }
  return { W, H, solid, objs, libre: (x, y) => x >= 0 && y >= 0 && x < W && y < H && !solid[y][x] };
}

function alcanzables(R, desde) {
  const vistos = new Set([desde.join()]);
  const cola = [desde];
  while (cola.length) {
    const [x, y] = cola.pop();
    for (const [dx, dy] of Object.values(DIRS)) {
      const k = `${x + dx},${y + dy}`;
      if (!vistos.has(k) && R.libre(x + dx, y + dy)) { vistos.add(k); cola.push([x + dx, y + dy]); }
    }
  }
  return vistos;
}

function trazar(R, def, b, estados) {
  const espejos = (def.objects || []).filter((o) => o.type === 'mirror');
  let x = b.source.x, y = b.source.y, d = b.source.dir;
  for (let i = 0; i < 400; i++) {
    x += DIRS[d][0]; y += DIRS[d][1];
    if (x === b.target.x && y === b.target.y) return true;
    const m = espejos.find((o) => o.x === x && o.y === y);
    if (m) { d = REFLECT[estados[m.id] ?? m.init ?? 0][d]; continue; }
    if (!R.libre(x, y)) return false;
  }
  return false;
}

const solo = process.argv.slice(2);
for (const [id, def] of Object.entries(MAPS)) {
  if (solo.length && !solo.includes(id)) continue;
  console.log(`\n${id} — ${def.name}`);
  const H = def.rows.length, W = def.rows[0].length;
  comprobar(def.rows.every((r) => r.length === W), `todas las filas miden ${W}`);
  // Con todas las puertas abiertas: así se comprueba el recorrido completo.
  const todas = new Set((def.objects || []).map((o) => o.hideIf).filter(Boolean));
  const R = rejilla(def, todas);
  const mal = [];
  const pisable = (que, x, y) => { if (!R.libre(x, y)) mal.push(`${que} en ${x},${y} ('${def.rows[y]?.[x]}')`); };
  for (const n of def.npcs || []) pisable('PNJ ' + n.id, n.x, n.y);
  for (const e of def.enemies || []) pisable('enemigo', e.x, e.y);
  for (const s of def.sparkles || []) pisable('destello ' + s.id, s.x, s.y);
  comprobar(!mal.length, 'PNJ, enemigos y destellos sobre casillas transitables' + (mal.length ? ': ' + mal.join('; ') : ''));
  const sinPool = (def.enemies || []).flatMap((e) => e.pool).filter((f) => !FORMATIONS[f]);
  comprobar(!sinPool.length, 'los enemigos usan formaciones existentes' + (sinPool.length ? ': ' + sinPool.join(', ') : ''));

  const salidas = [];
  for (const w of def.warps || []) {
    const T = MAPS[w.to];
    if (!T) { salidas.push(`→ ${w.to} no existe`); continue; }
    for (let i = 0; i < (w.w || 1); i++) {
      const c = T.rows[w.ty]?.[w.tx + i];
      if (!c || SOLID_GROUND.has(c) || OBJ_CHARS.has(c)) salidas.push(`→ ${w.to} llega a ${w.tx + i},${w.ty} ('${c}')`);
    }
  }
  comprobar(!salidas.length, 'las salidas llevan a casillas transitables' + (salidas.length ? ': ' + salidas.join('; ') : ''));

  if (def.warps && def.warps.length) {
    const w0 = def.warps[0];
    const inicio = Object.values(DIRS).map(([dx, dy]) => [w0.x + dx, w0.y + dy]).find(([x, y]) => R.libre(x, y));
    const vis = alcanzables(R, inicio);
    const llega = (x, y) => vis.has(`${x},${y}`);
    const junto = (x, y) => Object.values(DIRS).some(([dx, dy]) => llega(x + dx, y + dy));
    const perdidos = [];
    for (const w of def.warps) {
      let ok = false;
      for (let i = 0; i < (w.w || 1); i++) for (let j = 0; j < (w.h || 1); j++) if (llega(w.x + i, w.y + j)) ok = true;
      if (!ok) perdidos.push('salida → ' + w.to);
    }
    for (const c of def.chests || []) if (!junto(c.x, c.y)) perdidos.push('cofre ' + c.id);
    for (const n of def.npcs || []) if (n.talk && !junto(n.x, n.y)) perdidos.push('PNJ ' + n.id);
    for (const s of def.sparkles || []) if (!llega(s.x, s.y)) perdidos.push('destello ' + s.id);
    for (const t of def.triggers || []) if (!llega(t.x, t.y)) perdidos.push('disparador ' + t.script);
    for (const it of def.interact || []) if (!junto(it.x, it.y) && ![...Array(it.w || 1).keys()].some((i) => junto(it.x + i, it.y))) perdidos.push(`examinar ${it.x},${it.y}`);
    comprobar(!perdidos.length, 'todo se puede alcanzar desde la entrada' + (perdidos.length ? ': ' + perdidos.join('; ') : ''));
  }

  // Puzles de luz: con las puertas cerradas, el haz no debe llegar al principio y sí con alguna combinación.
  for (const b of def.beams || []) {
    const Rc = rejilla(def, new Set());
    const espejos = (def.objects || []).filter((o) => o.type === 'mirror');
    comprobar(!trazar(Rc, def, b, {}), `haz «${b.id}»: no está resuelto de partida`);
    let sol = null;
    for (let m = 0; m < 1 << espejos.length && !sol; m++) {
      const est = Object.fromEntries(espejos.map((o, i) => [o.id, (m >> i) & 1]));
      if (trazar(Rc, def, b, est)) sol = est;
    }
    comprobar(!!sol, `haz «${b.id}»: tiene solución` + (sol ? ' (' + Object.entries(sol).map(([k, v]) => `${k}=${v ? '\\' : '/'}`).join(' ') + ')' : ''));
    comprobar(!!b.solved && !!b.door, `haz «${b.id}»: indica qué abre y dónde`);
  }
}
process.exit(resumen() ? 1 : 0);
