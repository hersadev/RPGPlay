// Guion del Capítulo II: «Las Ruinas de Ostrael».
// installChapter2 añade sus eventos al diccionario del Capítulo I y amplía los diálogos de la aldea.
import { G } from '../game/state.js';
import { Music, sfx } from '../engine/audio.js';
import { TILE } from '../engine/util.js';
import { SHOP_CH2, SHOP_PASO } from './db.js';
import { enemyStill } from '../art/sprites.js';

function* waitScene(f, scene) {
  f.game.push(scene);
  yield { done: () => !f.game.scenes.includes(scene) };
}
function* importMod(path) { let m; import(path).then((x) => (m = x)); yield { done: () => !!m }; return m; }
const importShop = () => importMod('../game/shop.js');
const importScreens = () => importMod('../game/screens.js');

/** Estado actual de un espejo (0 = «/», 1 = «\»). */
function mirrorState(f, id) {
  const o = f.map.objects.find((m) => m.type === 'mirror' && m.id === id);
  return (G.flags['mirror:' + id] ?? (o && o.init) ?? 0) ? 1 : 0;
}

/** Comentario de un acompañante, sólo si está en el grupo. */
function* line(f, id, name, text) { if (G.member(id)) yield* f.say(name, text); }

let ALL = null; // diccionario completo de eventos, para llamar a los del Capítulo I

// ------------------------------------------------------------------ Diálogos de la aldea en el Capítulo II
const VILLAGE = {
  *nara(f) {
    yield* f.say('Nara', 'Sentaos un momento junto al fuego, que el camino es largo.');
    for (const m of G.party) m.fullHeal();
    sfx('heal');
    yield* f.toastGen('El grupo recupera todos sus {g}PV{/} y {g}PM{/}.');
    if (G.flag('cleared2')) yield* f.say('Nara', 'Traes mala cara, Aren. Habla con tu abuelo; a mí no me cuenta nada, pero a ti quizá sí.');
    else yield* f.say('Nara', 'Teodoro dice que el eco de la Llama aguantará. Yo no me fío de los ecos. Volved pronto.');
  },
  *ruy(f) { yield* f.say('Ruy', 'Así que al este. El Paso de Escarcha lleva cerrado desde el otoño... aunque para vosotros no parece haber nada cerrado, ¿eh?'); },
  *lucia(f) {
    yield* f.say('Lucía', '¿Os habéis fijado en el sol? Sale, sube un poco... y se queda ahí parado, como si le costara.');
    yield* f.say('Lucía', 'Ya no sé qué es peor, si una noche que no acaba o un día que no avanza.');
  },
  *pipo(f) {
    yield* f.say('Pipo', '¡Aren! ¿Ya has visto un dragón?');
    const r = yield* f.ask('Pipo', '¿Y en las montañas? ¡Seguro que en las montañas hay!', ['Si veo uno, te lo traigo.', 'Sólo hay lobos y nieve.']);
    if (r === 0) yield* f.say('Pipo', '¡Uno pequeño, que quepa en casa! Mi madre no me deja tener uno grande.');
    else yield* f.say('Pipo', 'Eso es lo que diría alguien que ha visto un dragón y no quiere contarlo...');
  },
  *gil(f) {
    yield* f.say('Gil', 'He estado pensando en ese forastero de la capa gris. Teodoro dijo que llevaba un bastón con la punta de piedra labrada.');
    yield* f.say('Gil', 'Como los que usan los monjes de Piedragris. Será casualidad, digo yo.');
  },
  *anselmo(f) {
    yield* f.say('Anselmo', 'En la montaña manda el hielo. Las bestias de escarcha le temen al fuego, como todo bicho con sentido común.');
    yield* f.say('Anselmo', 'Y si os topáis con pájaros, el viento los derriba mejor que cualquier piedra. Lo dice un hombre que ha perdido muchas redes por culpa de las gaviotas.');
  },
  *tobias(f) {
    yield* f.say('Tobías', 'Mi abuelo contaba que en Ostrael las puertas no tenían llave. Se abrían con luz.');
    yield* f.say('Tobías', 'Yo siempre pensé que hablaba de abrir las ventanas por la mañana. Ahora ya no sé.');
  },
  *shop(f) {
    const { ShopScene } = yield* importShop();
    yield* f.say('Bartolo', '¡Ah, los héroes del faro! He traído género nuevo de la costa. Para vosotros, precio de amigo.');
    yield* waitScene(f, new ShopScene(f.game, SHOP_CH2));
    yield* f.say('Bartolo', '¡Que la Llama os guarde!');
  },
};

// ------------------------------------------------------------------ Eventos propios del capítulo
const EV = {
  *cima_enter(f, arg) {
    if (G.flag('cleared') && !G.flag('ch2')) { yield* EV.ch2_start(f); return; }
    yield* ALL.boss_intro(f, arg);
  },

  *ch2_start(f) {
    const p = f.player;
    const teo = f.npc('teodoro2');
    G.set('noSave');
    f.fade = 1;
    f.regroup();
    p.dir = 'left';
    const { ChapterScene } = yield* importScreens();
    yield 0.2;
    yield* waitScene(f, new ChapterScene(f.game, 2, 'Las Ruinas de Ostrael'));
    f.playMapMusic();
    yield* f.fadeIn(1.2);
    yield 0.3;
    if (teo) f.face(teo, 'right');
    yield* f.say('Teodoro', 'Antes de que os marchéis, Aren... toma. No quiero que vayas a Ostrael con las manos vacías.');
    yield* f.give('lente');
    yield* f.say('Teodoro', 'Es la lente del faro. Mi padre la usaba para afinar el haz de la Llama. Si la acoplas al farol, su luz viajará recta como una flecha.');
    yield* f.say('Teodoro', 'Dicen que Ostrael era una ciudad de faroleros. Quizá allí te sirva de algo.');
    const r = yield* f.ask('Aren', null, ['¿Qué sabes de Ostrael, abuelo?', 'Gracias, abuelo.']);
    if (r === 0) {
      yield* f.say('Teodoro', '¿Yo? Cuentos de viejo, nada más. Que allí se encendió la primera llama... y que allí se apagó la última.');
      yield* f.say('Teodoro', 'Anda, anda. Y no te fíes de las sombras que hablan.');
    } else {
      yield* f.say('Teodoro', 'Dáselas a tu abuela. Me hizo prometer que te daría algo útil antes de dejarte marchar.');
    }
    yield* line(f, 'mirel', 'Mirel', 'Al este, cruzando el Paso de Escarcha. Habrá que abrigarse.');
    yield* line(f, 'bram', 'Bram', 'Conozco el camino hasta el paso. Lo que hay más allá... ya no lo conoce nadie.');
    yield* f.say('Teodoro', 'Bajad a casa y descansad esta noche. Partid con la primera luz. Yo cuidaré del faro.');
    yield* f.fadeOut(1.6);
    Music.stop(1);
    G.set('ch2');
    G.flags.noSave = false;
    yield 0.8;
    f.load('casa', 6, 7, 'up');
    f.regroup();
    f.fade = 1;
    yield 0.6;
    yield* f.fadeIn(1.4);
    const nara = f.npc('nara');
    f.face(nara, 'left');
    f.face(f.player, 'right');
    yield* f.say('Nara', 'Buenos días, dormilones. Por fin un amanecer como manda la Llama... aunque el sol va perezoso.');
    yield* f.say('Nara', 'Os he preparado algo para el camino. No quiero ni una queja.');
    yield* f.give('pocion', 3);
    yield* f.give('remedio', 2);
    yield* f.say('Nara', 'Teodoro se queda conmigo: ya no tiene edad para trepar montañas. Marchad tranquilos.');
    yield* f.tip('El camino al {g}Paso de Escarcha{/} sale por el {g}este{/} de la aldea, pasado el huerto de hierbas. Bartolo, en la posada, tiene género nuevo.');
  },

  *teodoro_ch2(f) {
    if (G.flag('cleared2')) {
      yield* f.say('Aren', 'Abuelo... ¿qué cuesta cada amanecer?');
      yield* f.emote('teodoro', '!');
      yield* f.say('Teodoro', '...¿Quién te ha dicho eso?');
      yield* f.say('Teodoro', 'No. Ahora no, Aren. Todavía no.');
      return;
    }
    yield* f.say('Teodoro', 'La lente te servirá, ya verás. Y ten cuidado en el paso: la nieve engaña.');
  },

  *east_block(f) {
    if (G.member('mirel')) yield* f.say('Mirel', 'Ese camino sube al Paso de Escarcha. Ahora lo que importa es encontrar a Teodoro, Aren.');
    else yield* f.say(null, 'El camino del este sube hacia las montañas. No hay tiempo para eso: tienes que encontrar a tu abuelo.');
    yield* f.move(f.player, 'l', 4);
    f.face(f.player, 'right');
  },

  // ================================================================ Paso de Escarcha
  *paso_enter(f) {
    if (G.flag('pasoEnter')) return;
    G.set('pasoEnter');
    yield 0.5;
    yield* line(f, 'mirel', 'Mirel', '¡Brr! Si llego a saber que hacía este frío, me traigo otra capa. O tres.');
    yield* line(f, 'bram', 'Bram', 'Más adelante hay un refugio de montaña. El viejo Bastián siempre tiene la lumbre encendida.');
    yield* f.tip('Las bestias de escarcha temen al {g}fuego{/}. Si un enemigo es nuevo, prueba con {g}Analizar{/}.');
  },

  *yara_event(f) {
    const p = f.player;
    f.shake(1.5, 0.5); sfx('hit');
    yield* f.say(null, 'Un aullido rasga el silencio de la montaña.');
    yield* f.emote(p, '!');
    yield* f.pan(24, 9, 1);
    yield 0.2;
    yield* f.say('???', '¡Atrás, chucho! ¡Te lo advierto, estas dagas no son de adorno!');
    yield* line(f, 'mirel', 'Mirel', '¡Allí arriba! ¡Hay alguien acorralado por lobos!');
    yield* line(f, 'bram', 'Bram', '¿Otra vez lobos? Esto empieza a ser una costumbre.');
    yield* f.panBack(0.7);
    yield* f.move(p, 'uuu rr', 5);
    f.face(p, 'right');
    const yara = f.npc('yara');
    f.face(yara, 'left');
    yield* f.say('???', 'Eh, vosotros. Si no estáis muy ocupados... ¡echadme una mano con la grandota!');
    const m = G.addMember('yara');
    m.fullHeal();
    G.set('yaraFought');
    const res = yield* f.battle('garra', { bg: 'snow', canFlee: false });
    if (res !== 'win') return;
    f.removeNpc('garra'); f.removeNpc('lobo1'); f.removeNpc('lobo2');
    yield 0.3;
    yield* f.move(yara, 'ddd llll', 3.5);
    f.face(yara, 'left');
    yield* f.say('???', 'Uf. Tres días me ha seguido esa bestia. Tres. Días.');
    yield* f.say('Yara', 'Me llamo Yara. Busco cosas viejas que nadie echa de menos y se las vendo a gente que sí.');
    yield* line(f, 'bram', 'Bram', 'Una saqueadora.');
    yield* f.say('Yara', 'Exploradora de ruinas, monje. Suena mejor y se cobra igual.');
    yield* f.say('Aren', 'Vamos a Ostrael. Buscamos a un hombre con una capa gris.');
    yield* f.emote(yara, '!');
    yield* f.say('Yara', '¿Ostrael? Llevo años intentando entrar en la cripta del templo. Su puerta no se abre con nada: ni con ganzúa, ni con pólvora.');
    yield* f.say('Yara', 'Y hace dos noches vi a un tipo de gris cruzar el paso. Las bestias se apartaban a su paso, como si le tuvieran miedo.');
    yield* line(f, 'mirel', 'Mirel', 'Es él. Tiene que ser él.');
    const r = yield* f.ask('Yara', 'Os propongo un trato: yo os guío por las ruinas y lo que brille en la cripta es mío. ¿Hecho?', ['Hecho.', 'Sólo nos interesa el hombre de gris.']);
    if (r === 0) yield* f.say('Yara', 'Así me gusta. Gente práctica.');
    else yield* f.say('Yara', 'Mejor todavía: más tesoro para mí.');
    f.removeNpc('yara');
    G.set('yaraJoined');
    yield* f.join('yara');
    yield* f.tip('Yara usa la {g}Destreza{/}: {g}Hurtar{/} roba objetos a los enemigos (los jefes también llevan algo encima) y sus técnicas de {g}viento{/} castigan a los que vuelan. Es la más rápida del grupo.');
  },

  *yara_idle(f) { yield* f.say('???', '¡No te acerques, que muerde!'); },

  *bastian(f) {
    const r = yield* f.ask('Bastián', '¡Viajeros, con este frío! Pasad, pasad. ¿Qué se os ofrece?', ['Comprar', 'Descansar junto al fuego', 'Hablar', 'Nada'], 3);
    if (r === 0) {
      const { ShopScene } = yield* importShop();
      yield* waitScene(f, new ShopScene(f.game, SHOP_PASO));
      yield* f.say('Bastián', 'Abrigaos bien, que la montaña no perdona.');
    } else if (r === 1) {
      yield* f.say('Bastián', 'Aquí el fuego no se cobra. Echaos un rato.');
      yield* f.fadeOut(0.6);
      Music.play('rest', { restart: true });
      for (const m of G.party) m.fullHeal();
      yield 2.4;
      f.playMapMusic();
      yield* f.fadeIn(0.6);
      yield* f.toastGen('El grupo recupera todos sus {g}PV{/} y {g}PM{/}.');
    } else if (r === 2) {
      if (!G.flag('yaraJoined')) {
        yield* f.say('Bastián', 'Más arriba ronda una loba enorme, blanca como la nieve. Los cazadores la llaman Garra Blanca.');
        yield* f.say('Bastián', 'Hace días que alguien le anda dando guerra. Se la oye aullar de rabia por las noches.');
      } else if (!G.flag('cleared2')) {
        yield* f.say('Bastián', '¿Ostrael? Mi abuelo decía que allí los faroleros no envejecían: se apagaban, como velas. Cosas de viejos.');
        yield* line(f, 'yara', 'Yara', 'Bastián cuenta eso a todo el que pasa. Y luego te cobra el queso.');
      } else {
        yield* f.say('Bastián', 'Traéis cara de haber visto fantasmas. Sentaos, que el fuego lo cura casi todo.');
      }
    } else yield* f.say('Bastián', 'Como queráis. La puerta está abierta, que es lo único que no se congela aquí.');
  },

  // ================================================================ Ostrael
  *ostrael_enter(f) {
    if (G.flag('ostraelEnter')) return;
    G.set('ostraelEnter');
    yield 0.5;
    yield* f.say('Yara', 'Bienvenidos a Ostrael. O a lo que queda de ella.');
    yield* line(f, 'bram', 'Bram', 'Una ciudad entera... ¿Qué pudo destruirla?');
    yield* f.say('Yara', 'Eso es lo raro: no hay marcas de guerra, ni de incendio. Es como si la gente simplemente... se hubiera ido.');
    yield* f.pan(19, 8, 1.4);
    yield* f.say('Yara', 'Aquel es el templo. La cripta está debajo, tras esa puerta sellada.');
    yield* f.panBack(1);
  },

  *camp_note(f) {
    yield* f.say(null, 'Un campamento abandonado a toda prisa. Entre las cajas hay una nota garabateada:');
    yield* f.say(null, '«Volvemos al valle. El de la capa gris nos ha pagado bien por no estar aquí cuando abra la cripta. Yo no discuto con un hombre al que obedecen los monstruos.»');
    if (!G.flag('campNote')) { G.set('campNote'); yield* line(f, 'yara', 'Yara', 'Los chicos de Dorna. Cobardes, pero listos. Por una vez les doy la razón.'); }
  },

  *mural(f, n) {
    const T = [
      'Un mural: figuras con faroles rodean una gran sombra. De sus faroles brotan hilos de luz que la atan como cadenas.',
      'Un mural: unas manos sostienen una gema radiante sobre un pueblo arrodillado. Debajo, una inscripción gastada: «El Corazón guarda el alba».',
      'Un mural: un sol nace sobre el mar. En la orilla se distingue una torre con una luz en lo alto.',
      'Un mural: figuras con faroles entran en una torre, una tras otra. Ninguna sale. El resto de la escena está borrado a golpes.',
    ];
    yield* f.say(null, T[n]);
    if (G.flag('mural:' + n)) return;
    G.set('mural:' + n);
    if (n === 0) {
      yield* line(f, 'bram', 'Bram', 'Los Veladores... Los textos más antiguos de Piedragris hablan de ellos. Guardianes que ataron a la Noche Antigua. Pensaba que era una leyenda.');
      yield* line(f, 'mirel', 'Mirel', '¿Atar a la noche? ¿Con faroles?');
    } else if (n === 1) {
      yield* line(f, 'mirel', 'Mirel', '¿El Corazón de la Llama? ¿Lo forjaron aquí, en Ostrael?');
      yield* f.say('Aren', 'Y acabó en nuestro faro...');
    } else if (n === 2) {
      yield* f.say('Aren', 'Esa torre... Es el faro de Brisaval. Estoy seguro.');
    } else {
      yield* line(f, 'yara', 'Yara', 'Alguien se tomó muchas molestias para que esto no se viera.');
      yield* line(f, 'bram', 'Bram', 'O para olvidarlo.');
    }
  },

  *seal_look(f, flag) {
    if (G.flag(flag)) return;
    yield* f.say(null, 'Una puerta de piedra sin cerradura ni bisagras. En el centro hay grabado un sol, con un hueco del tamaño de un puño.');
    if (!G.flag('sealTalk')) { G.set('sealTalk'); yield* line(f, 'yara', 'Yara', 'Te lo dije: ni ganzúa, ni pólvora. Lo he probado todo.'); }
  },

  *crystal_look(f, flag) {
    if (G.flag(flag)) yield* f.say(null, 'El cristal brilla con una luz cálida y constante.');
    else yield* f.say(null, 'Un cristal apagado sobre un soporte de piedra. Parece estar esperando algo.');
  },

  *pedestal(f, id) {
    if (G.flag('beamOn:' + id)) {
      const b = (f.map.def.beams || []).find((x) => x.id === id);
      if (!b || G.flag(b.solved)) { yield* f.say(null, 'Del pedestal brota un haz de luz dorada.'); return; }
      // Si alguien se lía girando espejos, aquí puede dejarlos como estaban al llegar.
      const r = yield* f.ask(null, 'Del pedestal brota un haz de luz dorada. ¿Devolver los espejos a su posición inicial?', ['Recolocar los espejos', 'Dejarlos así'], 1);
      if (r !== 0) return;
      for (const o of f.map.objects) if (o.type === 'mirror') delete G.flags['mirror:' + o.id];
      sfx('mirror');
      f.flash('#fff6d0', 0.3);
      yield* f.toastGen('Los espejos vuelven a su posición inicial.');
      return;
    }
    yield* f.say(null, 'Un pedestal de piedra con una cavidad en forma de llama. Dentro hay restos de hollín muy antiguo.');
    if (!G.has('lente')) { yield* f.say(null, 'Haría falta una luz muy concentrada para encenderlo.'); return; }
    yield* f.say('Aren', 'La lente del abuelo... A ver si encaja en el farol.');
    for (let i = 0; i < 30; i++) { f.lanternBoost = 1 + i / 30; yield; }
    sfx('ignite');
    f.flash('#fff2c0', 0.7);
    G.set('beamOn:' + id);
    f.lanternBoost = 1;
    yield 0.5;
    yield* f.say(null, '¡La luz del farol atraviesa la lente y prende el pedestal! Un haz dorado sale disparado.');
    if (!G.flag('beamTip')) {
      G.set('beamTip');
      yield* f.tip('Examina los {g}espejos{/} para girarlos. Guía el haz de luz hasta el {g}cristal{/}. Si te lías, examina el pedestal para recolocarlos.');
    }
    yield* EV.check_beam(f, id);
  },

  *mirror_turn(f, mid) {
    const b = (f.map.def.beams || [])[0];
    if (b && G.flag(b.solved)) { yield* f.say(null, 'El espejo ha quedado fijo en su sitio.'); return; }
    G.flags['mirror:' + mid] = mirrorState(f, mid) ? 0 : 1;
    sfx('mirror');
    if (!b || !G.flag('beamOn:' + b.id)) {
      if (!G.flag('mirrorTalk')) { G.set('mirrorTalk'); yield* f.say(null, 'Un espejo de bronce montado sobre un eje. Gira con un chirrido.'); }
      return;
    }
    yield 0.15;
    yield* EV.check_beam(f, b.id);
  },

  *check_beam(f, id) {
    const b = (f.map.def.beams || []).find((x) => x.id === id);
    if (!b || G.flag(b.solved) || !G.flag('beamOn:' + id)) return;
    if (!f.map.traceBeam(b).hit) return;
    yield 0.4;
    sfx('beam');
    G.set(b.solved);
    f.flash('#fff6d0', 0.6);
    yield 0.6;
    yield* f.pan(b.door.x, b.door.y + 1, 1);
    f.shake(3, 1.2); sfx('gate');
    yield 0.6;
    f.map.rebuildSolid();
    f.flash('#ffffff', 0.5);
    yield 0.6;
    yield* f.say(null, 'El cristal se enciende... ¡y el sello de la puerta se desvanece en polvo de luz!');
    if (id === 'ostrael') {
      yield* line(f, 'yara', 'Yara', 'Años. ¡Años intentándolo! Y llegáis vosotros con una linterna.');
      yield* f.say('Aren', 'Es un farol.');
    } else {
      yield* line(f, 'bram', 'Bram', 'Ahí delante se nota algo... una presencia. Preparaos.');
    }
    yield* f.panBack(0.9);
  },

  // ================================================================ Cripta
  *cripta_enter(f) {
    if (G.flag('criptaEnter')) return;
    G.set('criptaEnter');
    yield 0.5;
    yield* line(f, 'yara', 'Yara', 'La cripta de los Veladores. Ningún saqueador ha llegado tan lejos... que yo sepa.');
    yield* line(f, 'bram', 'Bram', 'Huele a incienso viejo. Y a algo más reciente: alguien ha pasado por aquí hace poco.');
    yield* line(f, 'mirel', 'Mirel', 'Otro pedestal, y espejos por todas partes. Esto va a ser más largo.');
  },

  // ================================================================ Santuario
  *santuario_enter(f, arg) {
    if (G.flag('cleared2') && !G.flag('ch3')) { yield* ALL.ch3_start(f, arg); return; }
    if (G.flag('cleared2') || G.flag('sanctuaryIntro')) return;
    const p = f.player, capa = f.npc('capa');
    G.set('noSave');
    yield 0.6;
    yield* f.say(null, 'Al fondo del santuario, una figura encapuchada se inclina sobre el altar.');
    const dx = 9 - p.tx;
    yield* f.move(p, (dx > 0 ? 'r' : 'l').repeat(Math.abs(dx)) + 'uuu', 4);
    f.face(p, 'up');
    yield 0.4;
    yield* f.emote(capa, '!');
    f.face(capa, 'down');
    yield* f.say('???', 'Vaya. El nieto del farero. Teodoro siempre fue más terco que listo; ya veo que es cosa de familia.');
    yield* f.say('Aren', '¡Tú! ¡Tú atacaste a mi abuelo! ¡Devuelve el Corazón de la Llama!');
    yield* f.say('???', '¿Devolverlo? ¿Para que siga ardiendo como ha ardido siempre? No sabes lo que pides, muchacho.');
    if (G.member('bram')) { yield* f.emote('bram', '?'); yield* f.say('Bram', 'Esa voz...'); }
    yield* f.say('???', 'Basta de charla. Los Veladores dejaron un guardián en esta sala. Es de justicia que alguien lo despierte.');
    sfx('quake'); f.shake(4, 1.6);
    Music.play('tension');
    const s = { t: 0, a: 0, rise: 18 };
    f.overlay = (ctx) => drawSentinel(f, ctx, s);
    for (let i = 0; i < 90; i++) { s.a = i / 90; s.rise = 18 * (1 - i / 90); yield; }
    yield* line(f, 'yara', 'Yara', '¡Eso no es una estatua! ¡Se está moviendo!');
    yield* line(f, 'bram', 'Bram', '¡Sus brazos protegen el cuerpo! ¡Id con cuidado!');
    G.set('sanctuaryIntro');
    const res = yield* f.battle('centinela', { bg: 'crypt', canFlee: false, music: 'boss', keepMusic: true });
    if (res !== 'win') return;
    f.overlay = null;
    yield* EV.ending2(f);
  },

  *ending2(f) {
    const p = f.player, capa = f.npc('capa');
    f.cam.override = null;
    f.regroup();
    Music.stop(1.5);
    yield 0.8;
    sfx('quake'); f.shake(2, 0.6);
    yield* f.say(null, 'El Centinela se desmorona en un montón de piedras inertes.');
    yield* f.say('???', 'Impresionante. O Teodoro te ha enseñado bien... o no te ha enseñado nada, y por eso sigues vivo.');
    if (G.member('bram')) {
      yield* f.say('Bram', 'Conozco esa voz. ¡Quítate la capucha!');
      yield 0.4;
      sfx('magic');
      capa.look = 'oriol';
      f.flash('#ffffff', 0.25);
      yield 0.6;
      yield* f.say('Bram', '...¿Maestro Oriol?');
      yield* f.say('Oriol', 'Hola, Bram. Has crecido. El abad te sigue mandando a hacer los recados, por lo que veo.');
      yield* f.say('Bram', 'Te dimos por muerto hace cinco inviernos. Encendimos velas por ti en el claustro...');
      yield* f.say('Oriol', 'Y yo encontré algo mejor que velas. Encontré la verdad sobre la Llama.');
    } else {
      capa.look = 'oriol';
    }
    yield* f.say('Aren', '¿Qué verdad? ¡Mi abuelo casi muere por tu culpa!');
    yield* f.say('Oriol', 'Tu abuelo... Pregúntale a tu farero, muchacho. Pregúntale qué cuesta cada amanecer.');
    yield* f.emote(p, '?');
    yield* f.say(null, 'Oriol alza una gema que late con una luz rojiza. Es el Corazón de la Llama.');
    yield* f.say('Oriol', 'No espero que lo entendáis todavía. Cuando lo hagáis, venid a buscarme. Si aún queréis.');
    sfx('dark'); f.flash('#3a0a5a', 0.8);
    for (let i = 0; i <= 50; i++) { capa.alpha = 1 - i / 50; yield; }
    f.removeNpc('capa');
    yield 0.6;
    yield* line(f, 'yara', 'Yara', '¿Se ha... esfumado? ¿Y el tesoro? ¿No había ningún tesoro?');
    yield* line(f, 'mirel', 'Mirel', 'Yara.');
    yield* line(f, 'yara', 'Yara', 'Vale, vale. Ya me callo.');
    yield* line(f, 'bram', 'Bram', 'Oriol fue mi maestro en Piedragris. Me enseñó a leer, a rezar... y a curar.');
    yield* line(f, 'bram', 'Bram', 'Si alguien sabe qué le ocurrió, es el abad Severo. Tenemos que ir al monasterio.');
    yield* f.say('Aren', '«Qué cuesta cada amanecer»... Iremos a Piedragris. Necesito respuestas.');
    if (G.member('yara')) {
      yield* f.say('Yara', 'Un monasterio. Velas, rezos y sopa aguada. Qué ilusión.');
      const r = yield* f.ask('Yara', '...Bueno, ¿qué? ¿Nadie me va a pedir que me quede? Os falta alguien que sepa abrir cerraduras.', ['Quédate, Yara.', 'Nadie te retiene.']);
      if (r === 0) yield* f.say('Yara', 'Ya que insistís tanto...');
      else yield* f.say('Yara', 'Exacto. Por eso me quedo: porque quiero. Que conste.');
    }
    yield 0.5;
    yield* f.fadeOut(2.5);
    G.set('cleared2');
    G.flags.noSave = false;
    const { EndingScene } = yield* importScreens();
    f.game.replaceAll(new EndingScene(f.game, {
      chapter: 2, next: 'El Monasterio de Piedragris', then: 'continue',
      location: { map: 'santuario', x: 9, y: 9, dir: 'down' },
    }));
  },

  *capa_idle(f) { yield* f.say('???', '...'); },

  *altar_look(f) {
    if (G.flag('cleared2')) yield* f.say(null, 'Un altar de piedra. En el centro queda la marca de una gema que ya no está.\n{g}Fin del Capítulo II.{/} ¡Gracias por jugar!');
    else yield* f.say(null, 'Un altar de piedra cubierto de runas.');
  },
};

/** Dibuja al Centinela alzándose tras el altar durante la cinemática. */
function drawSentinel(f, ctx, s) {
  s.t += 1 / 60;
  const img = enemyStill('sentinel', Math.floor(s.t * 4));
  const x = Math.round(9.5 * TILE - f.cam.x - img.width / 2);
  const y = Math.round(3.6 * TILE - f.cam.y - img.height + s.rise + Math.sin(s.t * 1.5) * 1.5);
  ctx.globalAlpha = s.a;
  ctx.drawImage(img, x, y);
  ctx.globalAlpha = 1;
}

/** Añade los eventos del capítulo II y envuelve los diálogos de la aldea. */
export function installChapter2(EVENTS) {
  for (const [id, fn] of Object.entries(VILLAGE)) {
    const old = EVENTS[id];
    EVENTS[id] = function* (f, arg) {
      if (G.flag('ch2')) yield* fn(f, arg);
      else yield* old(f, arg);
    };
  }
  Object.assign(EVENTS, EV);
  ALL = EVENTS;
}
