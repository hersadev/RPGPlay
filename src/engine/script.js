// Corrutinas basadas en generadores: la base de cinemáticas, eventos y animaciones.
//   yield            -> espera un fotograma
//   yield 0.5        -> espera medio segundo
//   yield waitable   -> espera hasta que waitable.done() sea true
//   yield* otroGen() -> composición de guiones

export class Script {
  constructor(gen, name = '') {
    this.gen = gen;
    this.name = name;
    this.wait = null;
    this.done = false;
    this.error = null;
  }

  update(dt) {
    let guard = 0;
    while (!this.done) {
      if (this.wait !== null) {
        if (typeof this.wait === 'number') {
          this.wait -= dt;
          if (this.wait > 0) return;
          dt = 0;
        } else if (typeof this.wait.done === 'function' && !this.wait.done()) {
          return;
        }
        this.wait = null;
      }
      let r;
      try {
        r = this.gen.next();
      } catch (e) {
        this.done = true;
        this.error = e;
        console.error(`[script ${this.name}]`, e);
        return;
      }
      if (r.done) { this.done = true; return; }
      if (r.value === undefined || r.value === null) return; // un fotograma
      this.wait = r.value;
      if (++guard > 1000) return;
    }
  }
}

/** Conjunto de corrutinas que se actualizan juntas. */
export class Runner {
  constructor() { this.list = []; }
  run(gen, name) { const s = new Script(gen, name); this.list.push(s); return s; }
  update(dt) {
    for (const s of this.list.slice()) s.update(dt);
    this.list = this.list.filter((s) => !s.done);
  }
  get busy() { return this.list.length > 0; }
  clear() { this.list = []; }
}

/** Utilidad: espera a que todas las corrutinas/esperables terminen. */
export function all(...waitables) {
  return { done: () => waitables.every((w) => (w.done === true) || (typeof w.done === 'function' ? w.done() : !!w.done)) };
}

/** Interpola una propiedad de un objeto a lo largo del tiempo. */
export function* tween(obj, props, dur, easeFn = (t) => t) {
  const from = {};
  for (const k in props) from[k] = obj[k];
  let t = 0;
  while (t < dur) {
    t += 1 / 60;
    const k = easeFn(Math.min(1, t / dur));
    for (const p in props) obj[p] = from[p] + (props[p] - from[p]) * k;
    yield;
  }
  for (const p in props) obj[p] = props[p];
}
