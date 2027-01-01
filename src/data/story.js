// Guion del Capítulo I: «La Llama Dormida».
// Cada evento es una corrutina que recibe la escena de exploración (f) y un argumento opcional.
import { G } from '../game/state.js';
import { Music, sfx } from '../engine/audio.js';
import { input } from '../engine/input.js';
import { painter } from '../engine/gfx.js';
import { pick } from '../engine/util.js';
import { DAWN_AMBIENT } from '../game/field.js';
import { installChapter2 } from './story2.js';
import { installChapter3 } from './story3.js';

const L = (a) => input.label(a);

function* waitScene(f, scene) {
  f.game.push(scene);
  yield { done: () => !f.game.scenes.includes(scene) };
}

export const EVENTS = {
  // ================================================================ Casa
  *intro(f) {
    const p = f.player, nara = f.npc('nara');
    f.fade = 1;
    f.lanternBoost = 0;
    p.dir = 'down';
    yield 0.6;
    yield* f.fadeIn(1.4);
    yield* f.say('Nara', '¡Aren! Aren, despierta.');
    yield* f.move(nara, 'lllluuu', 3.2);
    f.face(nara, 'left');
    f.face(p, 'right');
    yield* f.say('Aren', '¿Mmm...? ¿Abuela? Todavía es de noche...');
    yield* f.say('Nara', 'Eso es lo que me asusta. Hace horas que debería haber amanecido.');
    yield* f.say('Nara', 'Tu abuelo subió al faro al caer la tarde, como cada día. No ha vuelto.');
    yield* f.say('Nara', 'Y la Llama... Aren, la Llama del Alba se ha apagado.');
    yield* f.emote(p, '!');
    yield* f.say('Aren', '¿Apagado? ¡Eso es imposible! La Llama lleva mil años encendida.');
    yield* f.say('Nara', 'Toma. Es el farol de Teodoro: se lo dejó en la mesa. Él dice que su llama nunca se apaga del todo.');
    G.addItem('farol');
    sfx('ignite');
    for (let i = 0; i <= 40; i++) { f.lanternBoost = i / 40; yield; }
    yield* f.toastGen('¡Obtienes el {g}Farol de Teodoro{/}!');
    yield* f.say('Nara', 'Si alguien puede encontrarlo, eres tú. Pero no vayas solo, ¿me oyes? Busca a Mirel. Vive al este, cruzando el puente.');
    yield* f.say('Aren', 'Lo traeré de vuelta, abuela. Te lo prometo.');
    yield* f.tip(`Muévete con las flechas o WASD. {g}${L('confirm')}{/}: hablar y examinar. Mantén {g}${L('run')}{/} o {g}${L('cancel')}{/} para correr. {g}${L('menu')}{/}: menú.`);
    G.set('introDone');
  },

  *nara(f, npc) {
    if (!G.flag('mirelJoined')) {
      yield* f.say('Nara', 'Mirel vive al este de la aldea, al otro lado del puente. Esa muchacha tiene más valor que media aldea junta.');
    } else {
      yield* f.say('Nara', 'Os veo cansados. Venid, sentaos un momento junto al fuego.');
      for (const m of G.party) m.fullHeal();
      sfx('heal');
      yield* f.toastGen('El grupo recupera todos sus {g}PV{/} y {g}PM{/}.');
      yield* f.say('Nara', 'Y volved los dos. Con tu abuelo.');
    }
    void npc;
  },

  // ================================================================ Aldea
  *gate_block(f) {
    const ruy = f.npc('ruy');
    f.face(ruy, 'left');
    yield* f.say('Ruy', '¡Alto ahí, Aren!');
    yield* f.emote(ruy, '!');
    yield* f.say('Ruy', '¿Al bosque? ¿Tú solo y a estas horas? Ni hablar. Se ven sombras moverse entre los árboles.');
    yield* f.say('Ruy', 'Si al menos fueras con alguien que supiera defenderse...');
    yield* f.move(f.player, 'd', 4);
    f.face(f.player, 'up');
  },

  *ruy(f) {
    if (!G.flag('mirelJoined')) yield* f.say('Ruy', 'Teodoro subió al faro al caer la tarde. Lo vi pasar con su farol. No lo he visto bajar.');
    else yield* f.say('Ruy', 'Ya veo que no vas solo. Tened cuidado ahí fuera y traed de vuelta al viejo, ¿eh?');
  },

  *lucia(f) {
    if (!G.flag('mirelJoined')) yield* f.say('Lucía', 'Llevo despierta desde medianoche. ¿Te has fijado? Las estrellas no se han movido ni un palmo en toda la noche.');
    else yield* f.say('Lucía', 'Si vais al bosque, llevad remedios. Dicen que hay hongos cuyas esporas te dejan dormido en el sitio.');
  },

  *pipo(f) {
    const r = yield* f.ask('Pipo', '¡Aren! Mi madre dice que si no sale el sol nos quedaremos dormidos para siempre. ¿Es verdad?', ['No, Pipo. Yo lo traeré de vuelta.', '...No lo sé.']);
    if (r === 0) yield* f.say('Pipo', '¡Pues date prisa! Y si ves un dragón, me lo cuentas.');
    else yield* f.say('Pipo', 'Vaya... Bueno, yo me quedaré despierto. Por si acaso.');
  },

  *gil(f) {
    yield* f.say('Gil', 'Ayer Teodoro me contó que había visto a un forastero rondando el faro. Una capa gris, decía.');
    yield* f.say('Gil', 'Yo pensé que eran cosas de viejo... Ahora ya no estoy tan seguro.');
  },

  *anselmo(f) {
    yield* f.say('Anselmo', 'El mar está en calma. Demasiada calma. Sin la luz del faro, ningún barco se atreverá a volver a puerto.');
    yield* f.say('Anselmo', 'Un consejo de viejo pescador: las babosas de sombra odian el fuego. Y los murciélagos, el rayo.');
  },

  *mirel(f, npc) {
    yield* f.say('Mirel', '¡Ah! ¡Aren! Casi te chamusco las cejas.');
    yield* f.say('Mirel', 'Llevo toda la noche intentando prender una chispa decente, pero la magia está rara... como si algo se estuviera tragando la luz.');
    yield* f.say('Aren', 'La Llama del faro se ha apagado, Mirel. Y el abuelo subió allí anoche y no ha vuelto.');
    yield* f.emote(npc, '!');
    yield* f.say('Mirel', '¿Teodoro...? Entonces no hay nada más que hablar. Voy contigo.');
    const r = yield* f.ask('Aren', 'Mirel, puede ser peligroso...', ['Gracias, Mirel.', 'Prefiero ir solo.']);
    if (r === 1) yield* f.say('Mirel', 'Ja. Ruy no te dejaría pasar ni de broma. Además, alguien tendrá que sacarte las castañas del fuego. Literalmente.');
    else yield* f.say('Mirel', 'Tú pones la espada y yo pongo el fuego. Como cuando quemamos el granero de Gil. Sin querer.');
    f.removeNpc('mirel');
    G.set('mirelJoined');
    yield* f.join('mirel');
    yield* f.tip(`Mirel domina la {g}Magia{/}: fuego, hielo y {g}Analizar{/}, que revela las debilidades de un enemigo. Abre el menú con {g}${L('menu')}{/} para revisar equipo y habilidades.`);
  },

  // ================================================================ Posada
  *shop(f) {
    const { ShopScene } = yield* importShop();
    yield* f.say('Bartolo', '¡Bienvenido! Con la nochecita que hace, más vale ir bien pertrechado.');
    yield* waitScene(f, new ShopScene(f.game));
    yield* f.say('Bartolo', '¡Que la Llama os guarde!');
  },

  *inn(f) {
    const cost = 8 * G.party.length;
    const r = yield* f.ask('Marta', `¿Queréis descansar? Son ${cost} monedas. Incluye guiso caliente.`, [`Descansar (${cost} monedas)`, 'No, gracias'], 1);
    if (r !== 0) { yield* f.say('Marta', 'Aquí estaré. Esta noche no duerme nadie de todos modos.'); return; }
    if (G.gold < cost) { sfx('buzzer'); yield* f.say('Marta', 'Vaya, no te llega... Ay, qué demonios. Hoy invita la casa.'); }
    else G.gold -= cost;
    yield* f.fadeOut(0.6);
    Music.play('rest', { restart: true });
    for (const m of G.party) m.fullHeal();
    yield 2.4;
    f.playMapMusic();
    yield* f.fadeIn(0.6);
    yield* f.toastGen('El grupo recupera todos sus {g}PV{/} y {g}PM{/}.');
    const s = yield* f.ask('Marta', '¿Quieres guardar tu diario de viaje?', ['Guardar', 'No'], 1);
    if (s === 0) yield* EVENTS.open_save(f);
  },

  *tobias(f) {
    yield* f.say('Tobías', 'Dicen que en el faro aún quedan las armaduras de los antiguos guardianes. Mi abuelo juraba que se movían solas por la noche.');
  },

  // ================================================================ Guardado
  *save_point(f) {
    yield* f.say(null, 'Un farol de guardia arde con una llama azul y serena.');
    for (const m of G.party) m.fullHeal();
    sfx('save');
    yield* f.toastGen('La luz azul reconforta al grupo. {g}PV{/} y {g}PM{/} restaurados.');
    const r = yield* f.ask(null, '¿Guardar la partida?', ['Guardar', 'No'], 1);
    if (r === 0) yield* EVENTS.open_save(f);
  },

  *open_save(f) {
    const { MenuScene, SlotPanel } = yield* importMenu();
    const m = new MenuScene(f.game);
    m.mode = 'save'; m.slots = new SlotPanel('save'); m.direct = true;
    yield* waitScene(f, m);
  },

  // ================================================================ Bosque
  *forest_enter(f) {
    if (G.flag('forestTip')) return;
    G.set('forestTip');
    yield 0.4;
    yield* f.say('Mirel', 'Mira esas sombras entre los árboles... Se mueven.');
    yield* f.tip('Las sombras que vagan por el mapa son enemigos: si te tocan, empieza un combate. Si las abordas sin que te vean, atacarás primero; si te alcanzan por la espalda, te sorprenderán. Los faroles azules restauran al grupo y permiten guardar.');
  },

  *bram_event(f) {
    const p = f.player;
    f.shake(2, 0.3); sfx('hit');
    yield* f.say('???', '¡Atrás, bestias! ¡Por la Piedra y la Luz!');
    yield* f.emote(p, '!');
    yield* f.pan(12, 27, 0.9);
    yield 0.3;
    yield* f.say('Mirel', '¡Allí! ¡Hay alguien rodeado de lobos!');
    yield* f.panBack(0.6);
    yield* f.say('Aren', '¡Vamos, Mirel!');
    yield* f.move(p, 'uu', 6);
    yield* f.say('???', '¡Muchachos! ¡Cubridme el flanco, que estos perros no muerden solos!');
    const m = G.addMember('bram');
    m.fullHeal();
    G.set('bramFought');
    const res = yield* f.battle('alfa', { bg: 'forest', canFlee: false });
    if (res !== 'win') return;
    f.removeNpc('lobo1'); f.removeNpc('lobo2'); f.removeNpc('lobo3');
    const bram = f.npc('bram');
    f.face(bram, 'down');
    yield 0.3;
    yield* f.say('Bram', '¡Uf! Por la Piedra... Llegasteis en el momento justo.');
    yield* f.say('Bram', 'Soy Bram, hermano del Monasterio de Piedragris. Desde nuestra torre vimos morir la luz del faro, y el abad me envió a averiguar qué ocurre.');
    yield* f.say('Aren', 'Mi abuelo es el farero. Subió anoche y no ha regresado.');
    yield* f.say('Bram', 'Entonces nuestros caminos van al mismo sitio. Permitidme acompañaros: mi maza es pesada, pero mis plegarias curan.');
    yield* f.say('Mirel', 'Un curandero con maza. Me cae bien.');
    f.removeNpc('bram');
    G.set('bramJoined');
    yield* f.join('bram');
    yield* f.tip('Bram usa {g}Plegarias{/}: curaciones y protecciones. Cuando la barra naranja de un personaje se llena, su orden {g}Atacar{/} se convierte en su técnica de {g}Ímpetu{/}.');
  },

  *bram_idle(f) { yield* f.say('Bram', '¡No te acerques, muchacho!'); },

  *faro_view(f) {
    G.set('faroView');
    yield* f.pan(19, 6, 1.4);
    yield 0.4;
    yield* f.say(null, 'El faro se alza en silencio. En lo alto, donde siempre ardía la Llama, sólo hay oscuridad.');
    yield* f.say('Mirel', 'Ni una chispa...');
    if (G.flag('bramJoined')) yield* f.say('Bram', 'Algo se mueve allí arriba. Lo noto en los huesos.');
    yield* f.panBack(0.9);
  },

  // ================================================================ Faro
  *faro_enter(f) {
    if (G.flag('faroEnter')) return;
    G.set('faroEnter');
    yield 0.5;
    yield* f.say('Mirel', 'Qué frío hace aquí dentro... y huele a sal y a ceniza.');
    yield* f.pan(12, 7, 1);
    yield* f.say('Aren', 'La escalera está tras esa reja. El abuelo decía que la reja del faro responde al fuego: hay que encender los tres braseros.');
    yield* f.say('Mirel', 'Encender cosas. Por fin algo que se me da bien.');
    yield* f.panBack(0.8);
  },

  *brazier(f, id) {
    if (G.flag(id)) { yield* f.say(null, 'El brasero arde con fuerza.'); return; }
    if (!G.member('mirel')) { yield* f.say(null, 'Un brasero apagado.'); return; }
    yield* f.say('Mirel', 'Déjame a mí.');
    sfx('ignite');
    f.flash('#ffb347', 0.5);
    G.set(id);
    f.map.rebuildSolid();
    yield 0.6;
    const lit = ['brazW', 'brazE', 'brazN'].filter((b) => G.flag(b)).length;
    if (lit < 3) { yield* f.say(null, `Braseros encendidos: ${lit} de 3.`); return; }
    yield 0.3;
    f.shake(3, 1.2); sfx('gate');
    yield* f.pan(12, 6, 0.8);
    yield 0.4;
    G.set('gateOpen');
    f.map.rebuildSolid();
    f.flash('#ffffff', 0.4);
    yield 0.5;
    yield* f.say(null, '¡La reja se ha abierto!');
    yield* f.panBack(0.7);
  },

  *gate_look(f) {
    if (G.flag('gateOpen')) return;
    yield* f.say(null, 'Una reja de hierro bloquea la escalera. En su marco hay grabadas tres llamas.');
  },

  *armor_event(f) {
    G.set('armorDone');
    f.shake(3, 0.6); sfx('quake');
    yield* f.say(null, 'Con un chirrido de metal oxidado, dos armaduras se desprenden de la pared.');
    yield* f.say('Bram', '¡Las armaduras de los guardianes! ¡Algo las ha despertado!');
    yield* f.say('Mirel', 'El metal conduce bien el rayo... Es solo una idea.');
    yield* f.battle('armaduras', { bg: 'tower', canFlee: false });
  },

  // ================================================================ Cima
  *boss_intro(f) {
    if (G.flag('bossIntro')) return;
    const p = f.player, teo = f.npc('teodoro');
    f.regroup();
    G.set('noSave');
    yield 0.6;
    yield* f.emote(p, '!');
    yield* f.say('Aren', '¡Abuelo!');
    yield* f.move(p, 'ulllu', 5);
    f.face(p, 'up');
    yield 0.3;
    yield* f.say('Teodoro', 'A... Aren... ¿Eres tú? No... no debiste venir...');
    yield* f.say('Aren', '¿Qué ha pasado? ¿Quién te ha hecho esto?');
    yield* f.say('Teodoro', 'La Llama... algo se la está comiendo... ¡Cuidado!');
    sfx('dark'); f.shake(4, 1); f.flash('#3a0a5a', 0.8);
    Music.play('tension');
    f.bossShade = { t: 0, a: 0 };
    f.overlay = (ctx) => drawShade(f, ctx);
    yield* f.pan(8, 5, 1);
    for (let i = 0; i < 60; i++) { f.bossShade.a = i / 60; yield; }
    yield* f.say('???', 'MÁS... LUZ... DADME... MÁS...');
    yield* f.say('Mirel', '¡Esa cosa está devorando lo que queda de la Llama!');
    yield* f.say('Bram', '¡Un devoraluz, una criatura de la noche antigua! Su coraza de sombra es durísima: ¡esperad a que abra el ojo y golpead entonces!');
    yield* f.say('Aren', 'Suelta a mi abuelo... ¡y devuelve la luz!');
    G.set('bossIntro');
    void teo;
    const res = yield* f.battle('jefe', { bg: 'top', canFlee: false, music: 'boss', keepMusic: true });
    if (res !== 'win') return;
    f.overlay = null;
    yield* EVENTS.ending(f);
  },

  *ending(f) {
    const p = f.player, teo = f.npc('teodoro');
    f.cam.override = null;
    f.regroup();
    Music.stop(1.5);
    yield 1;
    yield* f.say('Mirel', '¿Lo... lo hemos vencido?');
    yield* f.say('Bram', 'Se ha disuelto como humo al viento. Pero la Llama sigue apagada.');
    yield* f.move(p, 'rrr', 3);
    yield* f.move(p, 'uu', 3);
    f.face(p, 'up');
    yield 0.4;
    yield* f.say('Aren', 'El abuelo siempre dice que la Llama del Alba nunca se apaga del todo...');
    yield* f.say('Aren', 'Que basta con una brasa para despertarla. ¡Llama del Alba... despierta!');
    for (let i = 0; i < 50; i++) { f.lanternBoost = 1 + (i / 50) * 1.5; yield; }
    sfx('ignite');
    f.flash('#ffffff', 1);
    f.shake(3, 0.8);
    G.set('dawn');
    f.map.rebuildSolid();
    f.lanternBoost = 1;
    yield 0.6;
    Music.play('dawn');
    // el amanecer: la luz ambiente pasa de la noche al alba
    const from = { ...f.map.def.ambient }, to = DAWN_AMBIENT;
    for (let i = 0; i <= 240; i++) {
      const k = i / 240;
      f.ambientOverride = { r: from.r + (to.r - from.r) * k, g: from.g + (to.g - from.g) * k, b: from.b + (to.b - from.b) * k, a: from.a + (to.a - from.a) * k };
      f.dawn = k;
      yield;
    }
    yield 0.6;
    teo.ko = false; teo.dir = 'right';
    yield* f.emote(teo, '?');
    yield* f.say('Teodoro', 'Ah... qué luz tan cálida...');
    f.face(p, 'left');
    yield* f.say('Aren', '¡Abuelo! ¿Estás bien?');
    yield* f.say('Teodoro', 'Viejo y magullado, pero vivo. Gracias a vosotros tres.');
    yield* f.say('Teodoro', 'Escuchadme bien: esa criatura no llegó aquí por casualidad. Anoche subió un hombre envuelto en una capa gris.');
    yield* f.say('Teodoro', 'Me golpeó... y arrancó el Corazón de la Llama, la gema que la ha mantenido viva durante mil años. Dejó a ese engendro de guardia.');
    yield* f.say('Mirel', 'Pero... la Llama ha vuelto a arder.');
    yield* f.say('Teodoro', 'Lo que arde ahora es sólo un eco, Mirel. La brasa de mi farol y el último aliento del Corazón. Durará unos días. Quizá unas semanas.');
    yield* f.say('Bram', 'Un eco del alba... Entonces el verdadero amanecer sigue en peligro.');
    yield* f.say('Aren', '¿Hacia dónde fue ese hombre?');
    yield* f.say('Teodoro', 'Hacia el este. A las ruinas de Ostrael, más allá de las montañas.');
    yield* f.say('Bram', 'Ostrael... Hace siglos que nadie regresa de allí.');
    yield* f.say('Mirel', 'Pues seremos los primeros.');
    yield* f.say('Aren', 'Iremos a Ostrael. Recuperaremos el Corazón de la Llama... y traeremos de vuelta el amanecer.');
    yield 0.5;
    yield* f.fadeOut(2.5, '#fff6e0');
    G.set('cleared');
    G.flags.noSave = false;
    const { EndingScene } = yield* importScreens();
    f.game.replaceAll(new EndingScene(f.game));
  },

  *teodoro(f) { yield* f.say(null, 'Teodoro respira con dificultad.'); },
  *teodoro_after(f) {
    yield* f.say('Teodoro', 'El eco de la Llama aguantará un tiempo. Id al este, a Ostrael. Yo cuidaré del faro mientras tanto.');
    yield* f.say(null, '{g}Fin del Capítulo I.{/} ¡Gracias por jugar!');
  },
};

EVENTS.gato = function* (f) {
  yield* f.say('Gato', pick(['Miau.', 'El gato te mira fijamente... y se lame una pata.', 'Prrr...', 'El gato bosteza. Para él sigue siendo una noche cualquiera.']));
};

installChapter2(EVENTS);
installChapter3(EVENTS);

// Importaciones diferidas para evitar dependencias circulares entre módulos.
function* importShop() { let m; import('../game/shop.js').then((x) => (m = x)); yield { done: () => !!m }; return m; }
function* importMenu() { let m; import('../game/menu.js').then((x) => (m = x)); yield { done: () => !!m }; return m; }
function* importScreens() { let m; import('../game/screens.js').then((x) => (m = x)); yield { done: () => !!m }; return m; }

/** Sombra del Devoraluz durante la cinemática previa al combate. */
function drawShade(f, ctx) {
  const s = f.bossShade;
  if (!s) return;
  s.t += 1 / 60;
  const P = painter(ctx);
  const cx = Math.round(8.5 * 16 - f.cam.x), cy = Math.round(4 * 16 - f.cam.y + Math.sin(s.t * 1.4) * 3);
  ctx.globalAlpha = s.a;
  for (let k = 0; k < 7; k++) {
    const base = (k / 7) * Math.PI * 2;
    for (let i = 0; i < 18; i++) {
      const a = base + Math.sin(s.t * 1.6 + k + i * 0.2) * 0.35;
      const r = 14 + i * 1.5;
      P.r(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, 2, 2, i % 5 ? '#24103c' : '#5a2a86');
    }
  }
  P.circ(cx, cy, 18, '#120820'); P.circ(cx - 2, cy - 2, 15, '#24103c'); P.circ(cx - 5, cy - 6, 6, '#341a54');
  P.r(cx - 8, cy, 17, 1, '#ff6b8a');
  ctx.globalAlpha = 1;
}
