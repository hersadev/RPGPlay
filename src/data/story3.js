// Guion del Capítulo III: «El Monasterio de Piedragris».
// installChapter3 añade sus eventos al diccionario común y amplía los diálogos de la aldea.
import { G } from '../game/state.js';
import { Music, sfx } from '../engine/audio.js';
import { TILE, pick } from '../engine/util.js';
import { SHOP_LINO, SHOP_CH3, ITEMS } from './db.js';
import { enemyStill } from '../art/sprites.js';

function* waitScene(f, scene) {
  f.game.push(scene);
  yield { done: () => !f.game.scenes.includes(scene) };
}
function* importMod(path) { let m; import(path).then((x) => (m = x)); yield { done: () => !!m }; return m; }
const importShop = () => importMod('../game/shop.js');
const importScreens = () => importMod('../game/screens.js');

/** Comentario de un acompañante, sólo si está en el grupo. */
function* line(f, id, name, text) { if (G.member(id)) yield* f.say(name, text); }

function* restAll(f) {
  yield* f.fadeOut(0.6);
  Music.play('rest', { restart: true });
  for (const m of G.party) m.fullHeal();
  yield 2.4;
  f.playMapMusic();
  yield* f.fadeIn(0.6);
  yield* f.toastGen('El grupo recupera todos sus {g}PV{/} y {g}PM{/}.');
}

/** Pasa la luz ambiente de un valor a otro en n fotogramas. */
function* shiftAmbient(f, to, n) {
  const from = { ...(f.ambientOverride || f.map.def.ambient) };
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    f.ambientOverride = { r: from.r + (to.r - from.r) * k, g: from.g + (to.g - from.g) * k, b: from.b + (to.b - from.b) * k, a: from.a + (to.a - from.a) * k };
    yield;
  }
}

// Los tres tomos del archivo y el atril donde encaja cada uno.
const TOMES = {
  alba: { item: 'tomo_alba', label: '«Lo primero fue la luz.»' },
  cadena: { item: 'tomo_cadena', label: '«Después, la cadena.»' },
  precio: { item: 'tomo_precio', label: '«Y al final, el precio.»' },
};
// Canto de Vísperas: el orden en que hay que tocar las campanas.
const CANTO = ['aurora', 'esperanza', 'vigilia', 'aurora'];
const BELLS = {
  aurora: { name: 'la campana mayor', title: 'Aurora', sound: 'bellLow' },
  vigilia: { name: 'la campana mediana', title: 'Vigilia', sound: 'bellMid' },
  esperanza: { name: 'la campana menor', title: 'Esperanza', sound: 'bellHigh' },
};

// ------------------------------------------------------------------ Diálogos de la aldea en el Capítulo III
const VILLAGE = {
  *nara(f) {
    if (G.flag('priceKnown')) {
      yield* f.say('Nara', 'Aren... Traes la misma cara que tu abuelo cuando baja del faro. ¿Qué has visto allá arriba?');
      yield* f.say('Aren', 'Nada, abuela. Cosas de monjes.');
      yield* f.say('Nara', 'Ya. Cosas de monjes. Sentaos al menos un rato.');
    } else {
      yield* f.say('Nara', '¿A Piedragris? Dale recuerdos al abad Severo. Fue él quien casó a tu abuelo con esta vieja, hace ya muchos inviernos.');
    }
    for (const m of G.party) m.fullHeal();
    sfx('heal');
    yield* f.toastGen('El grupo recupera todos sus {g}PV{/} y {g}PM{/}.');
  },
  *ruy(f) { yield* f.say('Ruy', 'El sendero del oeste sube hasta el monasterio. Abrigaos: allá arriba el viento muerde, y dicen que ahora también otras cosas.'); },
  *lucia(f) {
    yield* f.say('Lucía', 'Esta mañana el sol ha salido más tarde que ayer. Y ayer, más tarde que anteayer. Lo estoy apuntando todo.');
    yield* f.say('Lucía', 'No sé para qué. Supongo que para que alguien me crea cuando deje de salir.');
  },
  *pipo(f) {
    const r = yield* f.ask('Pipo', '¡Aren! ¿Los monjes tienen dragones? ¿Aunque sea uno pequeñito, para calentar la sopa?', ['Tienen campanas.', 'Tienen gárgolas.']);
    if (r === 0) yield* f.say('Pipo', 'Campanas... Bueno. Si un dragón se mete dentro de una campana, ¿suena más fuerte?');
    else yield* f.say('Pipo', '¡¿Gárgolas?! ¡Eso es casi un dragón! ¡Tráeme una!');
  },
  *gil(f) {
    yield* f.say('Gil', '¡Lo sabía! El bastón con punta de piedra. Ese forastero era de Piedragris.');
    yield* f.say('Gil', 'Yo nunca me equivoco. Bueno, casi nunca. Lo del granero fue culpa de Mirel.');
  },
  *anselmo(f) {
    yield* f.say('Anselmo', 'Cada bicho tiene su anzuelo, muchacho. A lo que arde, échale agua o hielo; a lo que vuela, que le dé el viento.');
    yield* f.say('Anselmo', 'Y a lo que está hecho de papel... bueno, eso ya lo sabe Mirel mejor que yo.');
  },
  *tobias(f) {
    yield* f.say('Tobías', 'Mi abuelo subía cada primavera a Piedragris a que le bendijeran las redes. Decía que las campanas se oían desde el mar.');
    yield* f.say('Tobías', 'Hace días que no se oyen. Ni desde el mar ni desde ningún sitio.');
  },
  *shop(f) {
    const { ShopScene } = yield* importShop();
    yield* f.say('Bartolo', '¿Otra vez de viaje? Ya os veo más en el camino que en la posada. Mirad lo que queda.');
    yield* waitScene(f, new ShopScene(f.game, SHOP_CH3));
    yield* f.say('Bartolo', '¡Que la Llama os guarde!');
  },
  *teodoro_ch2(f) {
    if (G.flag('priceKnown')) {
      yield* f.say('Aren', 'Abuelo. He leído el Libro de los Fareros.');
      yield* f.emote('teodoro', '!');
      yield* f.say('Teodoro', '...Entonces ya lo sabes.');
      yield* f.say('Teodoro', 'Perdóname, Aren. Quería que tuvieras una vida antes de tener que elegir. Una vida entera, no media.');
      yield* f.say('Teodoro', 'Cuando todo esto acabe, te lo contaré todo. Te lo prometo.');
      return;
    }
    yield* f.say('Aren', 'Abuelo... ¿qué cuesta cada amanecer?');
    yield* f.say('Teodoro', 'Ve a Piedragris, si tienes que ir. Severo te dirá lo que yo no soy capaz de decirte.');
    yield* f.say('Teodoro', 'Pero vuelve, Aren. Vuelve siempre.');
  },
};

// ------------------------------------------------------------------ Eventos propios del capítulo
const EV = {
  *ch3_start(f) {
    G.set('noSave');
    f.fade = 1;
    f.regroup();
    const { ChapterScene } = yield* importScreens();
    yield 0.2;
    yield* waitScene(f, new ChapterScene(f.game, 3, 'El Monasterio de Piedragris'));
    G.set('ch3');
    f.load('aldea', 3, 20, 'left');
    f.regroup();
    f.fade = 1;
    yield 0.4;
    yield* f.fadeIn(1.4);
    yield 0.3;
    yield* f.say(null, 'Días después, de vuelta en Brisaval.');
    yield* line(f, 'bram', 'Bram', 'El monasterio está al oeste, en lo alto del sendero. Si salimos ahora, llegaremos antes de vísperas.');
    yield* line(f, 'mirel', 'Mirel', 'Aren... ¿no vas a hablar con tu abuelo antes de irnos? Su casa está ahí mismo.');
    const r = yield* f.ask('Aren', null, ['Ya lo intenté. No quiso contestarme.', 'Primero quiero saber la verdad.']);
    if (r === 0) yield* line(f, 'mirel', 'Mirel', 'Pues que conteste Piedragris por él.');
    else yield* line(f, 'bram', 'Bram', 'Si alguien la conoce, es el abad Severo. Él me crió.');
    yield* line(f, 'yara', 'Yara', 'Un monasterio. Bueno, al menos en los monasterios siempre hay vino.');
    G.flags.noSave = false;
    yield* f.tip('El camino a {g}Piedragris{/} sale por el {g}oeste{/} de la aldea, junto a la casa de Teodoro. Bartolo, en la posada, ha repuesto el género.');
  },

  *west_block(f) {
    if (G.member('bram')) yield* f.say('Bram', 'Ese es el sendero de Piedragris, mi casa. Ahora no, Aren: tenemos otro camino por delante.');
    else yield* f.say(null, 'Un sendero de peregrinos sube hacia el oeste, a las montañas. Ahora tienes otras cosas que hacer.');
    yield* f.move(f.player, 'r', 4);
    f.face(f.player, 'left');
  },

  // ================================================================ Sendero de Piedragris
  *sendero_enter(f) {
    if (G.flag('senderoEnter')) return;
    G.set('senderoEnter');
    yield 0.5;
    yield* line(f, 'bram', 'Bram', 'He subido este sendero mil veces. Por las tardes se oían las campanas desde aquí abajo.');
    yield* line(f, 'bram', 'Bram', 'Hoy no se oye nada.');
    yield* line(f, 'yara', 'Yara', 'Esos lobos de ahí arriba echan humo. Literalmente.');
    yield* f.tip('Los lobos de ceniza no temen al fuego. Prueba con el {g}hielo{/}; y a los halcones, ya sabes: {g}viento{/} o {g}rayo{/}.');
  },

  *humilladero(f) {
    yield* f.say(null, 'Un humilladero de piedra: un Velador sin rostro con un farol en alto. A sus pies, los peregrinos han dejado montoncitos de piedras.');
    if (G.flag('humilladero')) return;
    G.set('humilladero');
    yield* line(f, 'bram', 'Bram', 'De niño creía que era un santo cualquiera. Ahora sé que es un Velador de Ostrael... aquí, en medio del camino.');
    yield* line(f, 'mirel', 'Mirel', 'Alguien quiso que los peregrinos se acordaran de ellos. Aunque no supieran por qué.');
  },

  *peregrino(f) {
    if (!G.flag('peregrina')) {
      G.set('peregrina');
      yield* f.say('Peregrina', 'Bajaba de Piedragris hace tres noches, cuando las campanas se callaron a mitad de vísperas.');
      yield* f.say('Peregrina', 'Después vi sombras subiendo por el sendero en fila, como una procesión. No me atreví a volver.');
      yield* line(f, 'bram', 'Bram', '¿Y los hermanos? ¿Nadie bajó?');
      yield* f.say('Peregrina', 'Nadie. Tomad esto: a mí ya no me hará falta, y vosotros vais hacia allá.');
      yield* f.give('pocion_alta', 2);
      return;
    }
    yield* f.say('Peregrina', 'Si llegáis arriba, tocad las campanas por mí. Hace tres días que no sé qué hora es.');
  },

  *sendero_top(f) {
    G.set('senderoTop');
    yield* line(f, 'bram', 'Bram', 'Ahí arriba está el portón. Ni una luz en las ventanas... En Piedragris siempre hay alguien velando.');
    yield* line(f, 'yara', 'Yara', 'Pues hoy parece que el que vela es otro.');
  },

  // ================================================================ Patio del monasterio
  *piedragris_enter(f) {
    if (G.flag('piedragrisEnter')) return;
    G.set('piedragrisEnter');
    const p = f.player, lino = f.npc('lino');
    yield 0.6;
    yield* f.say(null, 'El patio del monasterio está en silencio. Hay monjes tendidos por el suelo, allí donde les sorprendió la noche.');
    yield* line(f, 'bram', 'Bram', '¡Hermanos!');
    yield* line(f, 'bram', 'Bram', '...Respiran. Están dormidos. Pero no es un sueño normal: tienen la piel fría como la piedra.');
    yield* f.emote(lino, '!');
    yield* f.say('???', '¿Bram? ¿Hermano Bram? ¡Por la Piedra bendita!');
    yield* f.move(lino, 'rrrrrrr dddd', 4.5);
    f.face(lino, 'right');
    f.face(p, 'left');
    yield* f.say('Fray Lino', '¡Creí que me había quedado solo en el mundo! Soy Lino, novicio... ¡Bram me conoce! Bueno, me conocía cuando era más bajito.');
    yield* line(f, 'bram', 'Bram', '¿Qué ha pasado aquí, Lino?');
    yield* f.say('Fray Lino', 'Hace tres noches llegó un hombre con capa gris, al toque de vísperas. Pidió ver al abad.');
    yield* f.say('Fray Lino', 'Al rato, las sombras entraron por el portón y todos cayeron dormidos donde estaban. Yo estaba en la bodega... contando barriles.');
    yield* line(f, 'yara', 'Yara', 'Contando.');
    yield* f.say('Fray Lino', '¡A ojo! ...Sobre todo a ojo.');
    yield* f.say('Fray Lino', 'Cuando subí, unas zarzas negras cubrían la puerta del claustro. El abad Severo sigue ahí dentro.');
    yield* line(f, 'bram', 'Bram', 'Oriol...');
    yield* f.say('Fray Lino', 'Tengo la despensa. Si necesitáis comer, descansar o algo para el camino, aquí estoy.');
    yield* f.move(lino, 'uuuu lllllll', 4.5);
    f.face(lino, 'down');
    yield* f.tip('Habla con {g}Fray Lino{/} para comprar o descansar. La puerta del claustro está al norte del patio.');
  },

  *lino(f) {
    const r = yield* f.ask('Fray Lino', '¿Qué os hace falta?', ['Comprar', 'Descansar', 'Hablar', 'Nada'], 3);
    if (r === 0) {
      const { ShopScene } = yield* importShop();
      yield* waitScene(f, new ShopScene(f.game, SHOP_LINO));
      yield* f.say('Fray Lino', 'Lo apunto en el libro de la despensa. El abad lo revisa todo... cuando está despierto.');
    } else if (r === 1) {
      yield* f.say('Fray Lino', 'Pan, queso y una manta. Lo mejor de Piedragris.');
      yield* restAll(f);
    } else if (r === 2) {
      if (!G.flag('zarzaDone')) yield* f.say('Fray Lino', 'Esas zarzas se mueven cuando alguien se acerca. Yo no me atrevo. Pero vuestra hechicera tiene pinta de saber encender cosas.');
      else if (!G.flag('monksAwake')) yield* f.say('Fray Lino', 'El abad suele estar en su celda, al fondo del claustro. Y la capilla queda al otro lado. Tened cuidado ahí dentro.');
      else if (!G.flag('priceKnown')) yield* f.say('Fray Lino', '¡Han despertado todos! Ya decía yo que las campanas lo arreglan todo. Bueno, lo decía el abad, pero yo asentía.');
      else yield* f.say('Fray Lino', 'Traéis mala cara. Lo que hay en ese archivo no debe de ser bueno para la digestión.');
    } else yield* f.say('Fray Lino', 'Aquí estaré. No pienso salir de la despensa en una temporada.');
  },

  *monk_sleep(f) {
    yield* f.say(null, pick([
      'El monje duerme profundamente. Murmura en sueños: «...vísperas... las campanas...»',
      'El monje tiene las manos heladas. No despierta por más que lo zarandeas.',
      'Duerme con la boca abierta. De vez en cuando suelta una plegaria a medias.',
    ]));
  },

  *thorns_look(f) {
    if (G.flag('zarzaDone')) return;
    yield* f.say(null, 'Una maraña de zarzas negras cubre la puerta del claustro. Laten como si tuvieran pulso.');
  },

  *zarza_event(f) {
    const p = f.player;
    f.face(p, 'up');
    sfx('dark'); f.shake(2, 0.8);
    yield* f.say(null, 'Las zarzas se retuercen al notar la luz del farol... ¡y se alzan como una bestia!');
    yield* line(f, 'bram', 'Bram', '¡Cuidado! ¡Esto no es una planta cualquiera!');
    yield* line(f, 'mirel', 'Mirel', 'Plantas. Fuego. Por fin hablamos el mismo idioma.');
    const res = yield* f.battle('zarza', { bg: 'cliffs', canFlee: false, music: 'boss' });
    if (res !== 'win') return;
    G.set('zarzaDone');
    f.map.rebuildSolid();
    sfx('fire'); f.flash('#ffb347', 0.6);
    yield 0.6;
    yield* f.say(null, 'Las zarzas se deshacen en ceniza. La puerta del claustro queda libre.');
    yield* line(f, 'bram', 'Bram', 'El abad está dentro. Vamos.');
  },

  *tadeo(f) {
    yield* f.say('Hermano Tadeo', 'Me desperté con la cara en el suelo y una campana en la cabeza. Por dentro, quiero decir.');
    yield* f.say('Hermano Tadeo', 'Gracias, Bram. Siempre supimos que volverías. El abad lo decía cada noche.');
  },
  *justo(f) {
    yield* f.say('Hermano Justo', 'Oriol... Fue mi maestro antes que el de Bram. El mejor de todos nosotros.');
    yield* f.say('Hermano Justo', 'Por eso dolió tanto cuando se fue sin despedirse.');
  },

  // ================================================================ Claustro
  *claustro_enter(f) {
    if (G.flag('claustroEnter')) return;
    G.set('claustroEnter');
    yield 0.5;
    yield* line(f, 'bram', 'Bram', 'Silencio... En Piedragris nunca hay silencio. Siempre hay alguien cantando en alguna parte.');
    yield* line(f, 'mirel', 'Mirel', 'Aquí dentro hace más frío que fuera. Y esas sombras no rezan precisamente.');
    yield* line(f, 'bram', 'Bram', 'La celda del abad está al fondo, al noreste. La capilla, al noroeste.');
  },

  *severo_sleep(f) {
    if (G.flag('bellHint')) {
      yield* f.say(null, 'El abad duerme sobre su escritorio. Quizá las campanas de la capilla logren despertarlo.');
      return;
    }
    G.set('bellHint');
    yield* f.say(null, 'Un anciano duerme sentado ante su escritorio, con la pluma todavía en la mano.');
    yield* line(f, 'bram', 'Bram', 'Abad... ¡Abad Severo! Soy yo, Bram.');
    yield* f.say(null, 'No hay respuesta. De su cuello cuelga una llave de hierro negro.');
    yield* line(f, 'mirel', 'Mirel', '¿No hay forma de despertarlos?');
    yield* line(f, 'bram', 'Bram', 'Las campanas de vísperas. Aquí dicen que despiertan hasta a los muertos... Están en la capilla, al otro lado del claustro.');
    yield* line(f, 'yara', 'Yara', 'Y esa llave... ¿qué abre? Pregunto por curiosidad profesional.');
  },

  *canto(f) {
    yield* f.say(null, 'Una placa de bronce bajo tres campanas grabadas:\n«CANTO DE VÍSPERAS. Al caer la tarde canta Aurora; le responde Esperanza; reza Vigilia; y Aurora dice amén.»');
    if (G.flag('cantoRead')) return;
    G.set('cantoRead');
    yield* line(f, 'bram', 'Bram', 'Lo cantábamos de novicios para aprender a tocar. Cada campana tiene su nombre grabado en el bronce.');
  },

  *bell(f, id) {
    const b = BELLS[id];
    if (G.flag('monksAwake')) { yield* f.say(null, `${b.title} descansa. Su eco aún vibra en la piedra.`); return; }
    const r = yield* f.ask(null, `Es ${b.name}. Lleva grabado un nombre: «${b.title}». ¿Tocarla?`, ['Tocar', 'Dejarla'], 1);
    if (r !== 0) return;
    sfx(b.sound); f.shake(1, 0.4);
    const seq = (f.bellSeq = [...(f.bellSeq || []), id]);
    yield 0.7;
    if (CANTO[seq.length - 1] !== id) {
      f.bellSeq = [];
      yield* f.say(null, 'Las campanas desafinan. El eco se apaga sin despertar a nadie.');
      if (!G.flag('bellFail')) { G.set('bellFail'); yield* line(f, 'bram', 'Bram', 'No... Así no era el canto. Hay que empezar de nuevo.'); }
      return;
    }
    if (seq.length < CANTO.length) return;
    yield* EV.wake_monks(f);
  },

  *wake_monks(f) {
    const p = f.player;
    G.set('noSave');
    Music.stop(0.6);
    yield 0.4;
    for (const s of ['bellLow', 'bellHigh', 'bellMid', 'bellLow']) { sfx(s); f.shake(2, 0.4); yield 0.45; }
    f.flash('#fff6e0', 0.7);
    yield* f.say(null, 'Las campanas de Piedragris repican. El sonido recorre el claustro, las galerías, los tejados... y el patio entero.');
    yield* f.fadeOut(1.2);
    G.set('monksAwake'); G.set('bellHint');
    f.load('claustro', p.tx, p.ty, 'left');
    f.regroup();
    f.fade = 1;
    yield 0.6;
    yield* f.fadeIn(1.2);
    const sev = f.npc('severo');
    f.face(sev, 'right');
    yield* f.say('Abad Severo', 'Bram... ¿Eres tú, hijo? He tenido un sueño muy largo.');
    yield* line(f, 'bram', 'Bram', '¡Abad! Gracias a la Piedra...');
    yield* f.say('Abad Severo', 'Oriol estuvo aquí. Vino a vísperas y me pidió la llave del archivo, igual que hace cinco inviernos. Se la negué otra vez.');
    yield* f.say('Abad Severo', 'Entonces llegaron las sombras.');
    yield* f.say('Aren', 'Oriol me dijo que preguntara a mi abuelo qué cuesta cada amanecer. ¿Vos lo sabéis?');
    yield* f.emote(sev, '...');
    yield* f.say('Abad Severo', 'Lo sé. Piedragris existe para guardar esa respuesta, muchacho. Y para no decirla nunca.');
    yield* line(f, 'bram', 'Bram', '¿Qué? ¿Nos habéis mentido? ¿A todos, durante todos estos años?');
    yield* f.say('Abad Severo', 'Os hemos protegido, Bram. Hay verdades que pesan más que una montaña.');
    yield* line(f, 'bram', 'Bram', 'Oriol la descubrió. Por eso se marchó.');
    yield* f.say('Abad Severo', 'Por eso se marchó. Y por eso ha vuelto.');
    yield* f.say('Abad Severo', 'Si has de saberlo, Aren, que no sea por boca de un hombre que quiere romper el mundo. Tomad.');
    yield* f.give('llave_archivo');
    yield* f.say('Abad Severo', 'La escalera del archivo está aquí mismo, tras la reja. Lo que buscáis está en los tres tomos del sello.');
    yield* f.pan(3, 4, 0.8);
    sfx('gate'); f.shake(2, 0.8);
    G.set('archiveOpen');
    f.map.rebuildSolid();
    f.flash('#ffffff', 0.3);
    yield 0.6;
    yield* f.panBack(0.7);
    yield* f.say('Abad Severo', 'Una advertencia: el archivo tiene guardiana. La Bibliotecaria no deja salir a nadie que haya leído lo que no debía. Ni siquiera a Oriol.');
    yield* line(f, 'yara', 'Yara', 'O sea, que Oriol no podía entrar... y quería que entrara otro. Qué casualidad.');
    yield* line(f, 'bram', 'Bram', 'El maestro Oriol me enseñó a rezar en esta capilla. Y vos me enseñasteis a confiar en el abad. Ya no sé a quién creer.');
    yield* line(f, 'mirel', 'Mirel', 'Créete a ti, Bram. Con eso basta por ahora.');
    G.flags.noSave = false;
    f.playMapMusic();
    yield* f.tip('Los monjes han despertado. El abad Severo puede curar al grupo si hablas con él. La escalera del {g}archivo{/} está en la capilla.');
  },

  *severo(f) {
    if (!G.flag('priceKnown')) yield* f.say('Abad Severo', 'El archivo está bajo nuestros pies. Que la Piedra os guarde, hijos. Dejad que os bendiga antes de bajar.');
    else yield* f.say('Abad Severo', 'Ya lo sabes, muchacho. Lo siento. Lo siento de verdad. Descansad un poco antes de seguir.');
    for (const m of G.party) m.fullHeal();
    sfx('heal');
    yield* f.toastGen('El grupo recupera todos sus {g}PV{/} y {g}PM{/}.');
  },

  *archive_gate(f) {
    if (G.flag('archiveOpen')) return;
    yield* f.say(null, 'Una reja de hierro cierra el paso a una escalera que baja a oscuras. La cerradura es del tamaño de un puño.');
  },

  *keeper_mural(f) {
    yield* f.say(null, 'Un mural: un farero en lo alto de su torre. Su sombra se alarga hasta el mar, mucho más de lo que debería.');
  },

  *bartolome(f) { yield* f.say('Hermano Bartolomé', 'Tres días sin comer y lo primero que hago al despertar es venir al refectorio. La costumbre, supongo.'); },
  *anselmo_monje(f) { yield* f.say('Hermano Anselmo', 'Soñaba que todo era noche, y que nadie echaba de menos el día. Lo peor es que en el sueño me parecía bien.'); },
  *ines(f) {
    yield* f.say('Hermana Inés', 'El abad no baja nunca al archivo. Dice que la Bibliotecaria no olvida una cara.');
    yield* f.say('Hermana Inés', 'Si tenéis que pelear con algo hecho de papel viejo... yo llevaría fuego.');
  },

  // ================================================================ Archivo prohibido
  *archivo_enter(f) {
    if (G.flag('archivoEnter')) return;
    G.set('archivoEnter');
    yield 0.5;
    yield* line(f, 'bram', 'Bram', 'Nunca había bajado aquí. Ningún hermano baja aquí.');
    yield* line(f, 'yara', 'Yara', 'Por fin un sitio donde se esconde algo de valor.');
    yield* line(f, 'mirel', 'Mirel', 'Cuidado con esas velas, que esto es un almacén de leña con letras.');
    yield* f.tip('Busca los {g}tres tomos{/} del archivo y colócalos en los atriles que hay ante la puerta del fondo.');
  },

  *take_tome(f, id) {
    if (G.flag('got:' + id)) { yield* f.say(null, 'El atril está vacío.'); return; }
    if (id === 'precio') { yield* EV.revelation(f); return; }
    G.set('got:' + id);
    sfx('page');
    if (id === 'alba') {
      yield* f.say(null, 'Un libro grueso, de tapas doradas: la «Crónica del Primer Alba».');
      yield* f.say(null, '«Antes de la Llama, la noche no terminaba nunca. Los Veladores de Ostrael encendieron la primera luz, y la luz llamó al primer amanecer.»');
    } else {
      yield* f.say(null, 'Un libro sellado con una cadena de plata: el «Tratado de la Cadena».');
      yield* f.say(null, '«La Noche Antigua no puede morir: sólo dormir. La atamos con luz, y la luz ha de renovarse cada día.»');
      yield* f.say(null, '«Cuando el último Velador se apagó, el Corazón fue llevado a una torre junto al mar y confiado a una sola familia.»');
      yield* f.say('Aren', 'Una torre junto al mar... El faro.');
      yield* f.say(null, 'Falta la última página. Alguien la arrancó hace poco: el corte aún está limpio.');
    }
    yield* f.give(TOMES[id].item);
  },

  *revelation(f) {
    const p = f.player;
    G.set('noSave');
    Music.play('sorrow');
    sfx('page');
    yield* f.say(null, 'Un cuaderno sencillo, de tapas gastadas: el «Libro de los Fareros». Cada página lleva un nombre... y un número.');
    yield* f.say(null, '«Ismael de Brisaval, farero. Años entregados a la Llama: treinta y dos.»');
    yield* f.say(null, '«Clara de Brisaval, farera. Años entregados a la Llama: veintiocho.»');
    yield* f.say(null, 'Las páginas siguen y siguen. Nombres y años. Cientos de años.');
    yield* line(f, 'mirel', 'Mirel', '¿Años... entregados? ¿Qué quiere decir eso?');
    yield* line(f, 'bram', 'Bram', 'Que la Llama no arde sola. Se alimenta... de la vida de su farero.');
    yield* f.say(null, 'La última página tiene la letra más reciente:\n«Teodoro de Brisaval, farero. Años entregados a la Llama: cuarenta... y contando.»');
    yield* f.emote(p, '!');
    yield* f.say('Aren', 'El abuelo...');
    yield 0.6;
    yield* f.say(null, 'Debajo, la ceniza del papel se mueve sola y escribe una línea nueva:');
    sfx('dark'); f.flash('#ff9a3a', 0.35);
    yield* f.say(null, '«Próximo farero: Aren de Brisaval.»');
    yield 0.8;
    yield* f.say('Aren', '...Él lo sabía. Siempre lo supo.');
    yield* f.say('Aren', 'Por eso me enseñó todo desde niño. Por eso nunca me dejaba subir solo a la linterna.');
    yield* line(f, 'mirel', 'Mirel', 'Aren...');
    yield* line(f, 'yara', 'Yara', 'Vaya. Y yo que pensaba que mi familia era complicada.');
    yield* line(f, 'mirel', 'Mirel', 'Yara.');
    yield* line(f, 'yara', 'Yara', 'Lo siento. De verdad. Es que no sé qué se dice en estos casos.');
    const r = yield* f.ask('Aren', null, ['Sigamos. Hay que abrir esa puerta.', 'Dadme un momento.']);
    if (r === 1) {
      yield* f.fadeOut(1.2);
      yield 1.4;
      yield* f.fadeIn(1.2);
      yield* f.say('Aren', 'Ya está. Vamos.');
    }
    yield* line(f, 'bram', 'Bram', 'Estamos contigo, Aren. Pase lo que pase en ese faro, no subirás solo.');
    G.set('got:precio'); G.set('priceKnown');
    G.flags.noSave = false;
    yield* f.give('tomo_precio');
    f.playMapMusic();
  },

  *seal_lectern(f, id) {
    const T = TOMES[id];
    if (G.flag('placed:' + id)) { yield* f.say(null, `El ${ITEMS[T.item].name} descansa abierto sobre el atril.`); return; }
    const carried = Object.keys(TOMES).filter((k) => G.has(TOMES[k].item));
    if (!carried.length) { yield* f.say(null, `Un atril vacío. En la madera hay grabada una frase:\n${T.label}`); return; }
    const opts = [...carried.map((k) => ITEMS[TOMES[k].item].name), 'Nada'];
    const r = yield* f.ask(null, `Un atril vacío. En la madera hay grabada una frase: ${T.label} ¿Qué libro pones?`, opts, opts.length - 1);
    if (r < 0 || r >= carried.length) return;
    const k = carried[r];
    if (k !== id) {
      sfx('buzzer'); f.shake(1, 0.3);
      yield* f.say(null, 'El libro tiembla y salta del atril. No es su sitio.');
      return;
    }
    G.removeItem(T.item);
    G.set('placed:' + id);
    sfx('page'); f.flash('#ffcf7a', 0.3);
    yield* f.toastGen(`Colocas el {g}${ITEMS[T.item].name}{/} en el atril.`);
    if (!Object.keys(TOMES).every((t) => G.flag('placed:' + t))) return;
    yield 0.4;
    yield* f.pan(17, 4, 1);
    sfx('gate'); f.shake(3, 1.2);
    yield 0.6;
    G.set('tomesPlaced');
    f.map.rebuildSolid();
    f.flash('#ffffff', 0.5);
    yield 0.6;
    yield* f.say(null, 'Las tres cerraduras giran a la vez. La puerta de hierro se abre con un suspiro de polvo.');
    yield* line(f, 'bram', 'Bram', 'Ahí delante está el corazón del archivo. Y lo que lo guarda.');
    yield* f.panBack(0.8);
  },

  *archive_door(f) {
    if (G.flag('tomesPlaced')) return;
    yield* f.say(null, 'Una puerta de hierro negro con tres cerraduras en forma de libro. Los atriles de delante parecen esperar algo.');
  },

  // ================================================================ Corazón del archivo
  *legajos_enter(f) {
    if (G.flag('cleared3') || G.flag('libIntro')) return;
    const p = f.player;
    G.set('noSave');
    yield 0.6;
    const dx = 9 - p.tx;
    yield* f.move(p, (dx > 0 ? 'r' : 'l').repeat(Math.abs(dx)) + 'uuuuuuu', 4);
    f.face(p, 'up');
    yield 0.3;
    yield* f.say(null, 'En el corazón del archivo, los libros se apilan hasta el techo. Sobre la mesa, un libro abierto arde sin consumirse.');
    sfx('page'); f.shake(2, 1);
    Music.play('tension');
    const s = { t: 0, a: 0, rise: 20 };
    f.overlay = (ctx) => drawLibrarian(f, ctx, s);
    for (let i = 0; i < 90; i++) { s.a = i / 90; s.rise = 20 * (1 - i / 90); yield; }
    yield* f.say('???', 'QUIEN LEE EL PRECIO... NO SALE CON ÉL DE AQUÍ.');
    yield* f.say('???', 'DEJADME VUESTRA MEMORIA. OS DEVOLVERÉ LA PAZ DE NO SABER.');
    yield* f.say('Aren', 'No. Quiero recordarlo. Todo.');
    yield* line(f, 'mirel', 'Mirel', 'Es un espíritu de papel y ceniza... Si arde como el papel, esto es cosa mía.');
    yield* line(f, 'bram', 'Bram', '¡Atentos a lo que lea en voz alta!');
    G.set('libIntro');
    const res = yield* f.battle('biblio', { bg: 'library', canFlee: false, music: 'boss', keepMusic: true });
    if (res !== 'win') return;
    f.overlay = null;
    yield* EV.ending3(f);
  },

  *ending3(f) {
    const p = f.player;
    f.cam.override = null;
    f.regroup();
    Music.stop(1.5);
    yield 0.8;
    yield* f.say(null, 'La Bibliotecaria se deshace en una lluvia de ceniza y páginas en blanco.');
    yield* line(f, 'mirel', 'Mirel', 'Se acabó... Se acabó, ¿verdad?');
    yield 0.4;
    const ori = f.addNpc({ id: 'oriol', look: 'oriol', name: 'Oriol', x: 9, y: 13, dir: 'up' });
    ori.alpha = 0;
    sfx('dark');
    for (let i = 0; i <= 40; i++) { ori.alpha = i / 40; yield; }
    ori.alpha = undefined;
    yield* f.say('???', 'Bien hecho. Sabía que la vencerías, Aren. Yo nunca habría podido: ella conoce mi cara.');
    f.face(p, 'down');
    yield* f.emote(p, '!');
    yield* line(f, 'bram', 'Bram', 'Maestro...');
    yield* f.move(ori, 'uuu', 3);
    yield* f.say('Oriol', 'Has leído el libro. Ya sabes lo que tu abuelo calló durante cuarenta años.');
    yield* f.say('Aren', 'Lo sé.');
    yield* f.say('Oriol', 'Entonces sabes que la Llama no es un milagro. Es una deuda. Y la paga un farero tras otro, hasta apagarse... igual que se apagaron los Veladores.');
    yield* f.say('Oriol', 'Yo quiero que esa deuda termine. Romper la cadena. Que ningún niño de Brisaval tenga que subir a ese faro a morir despacio.');
    yield* line(f, 'bram', 'Bram', '¿Y la Noche Antigua? ¡Si rompes la cadena, despertará!');
    yield* f.say('Oriol', 'La Noche también escucha, Bram. Se puede pactar con ella. He aprendido a hablar su lengua.');
    yield* f.say('Oriol', 'Ven conmigo, Aren. Tú, más que nadie, tienes derecho a elegir.');
    const r = yield* f.ask('Aren', null, ['No.', '¿Y si te equivocas?']);
    if (r === 1) {
      yield* f.say('Aren', '¿Y si te equivocas? ¿Y si la Noche no quiere pactar?');
      yield* f.say('Oriol', 'Entonces habré pagado yo, y no tú.');
    }
    yield* f.say('Aren', 'No voy contigo. No así. No soltando a la Noche sobre el mundo.');
    yield* f.say('Oriol', 'Lo suponía. Eres igual que él.');
    if (G.member('yara')) {
      yield* f.say('Oriol', 'Y tú, exploradora. Esta gente no puede pagarte. Yo sí: todo el oro que los Veladores enterraron bajo Ostrael. Sé dónde está.');
      yield* f.emote('yara', '!');
      yield* f.say('Yara', '...');
      yield* line(f, 'mirel', 'Mirel', '¿Yara?');
      yield* f.say('Yara', '¿Qué? Sólo estaba echando cuentas. Es la costumbre.');
    }
    if (G.member('bram')) {
      yield* f.say('Bram', 'Maestro, tú me enseñaste que la luz se comparte. Que nadie debería cargarla solo.');
      yield* f.say('Oriol', 'Y eso es exactamente lo que voy a hacer, Bram. Tú todavía no lo ves.');
    }
    yield* f.say(null, 'Oriol recoge de la mesa una página suelta, con el borde arrancado. Luego alza el Corazón de la Llama para leerla a su luz.');
    yield* f.say('Oriol', 'La última página del Tratado de la Cadena. La que dice dónde duerme la Noche.');
    sfx('quake'); f.shake(4, 1.4); f.flash('#ff3a2a', 0.6);
    yield 0.8;
    yield* f.say(null, 'La gema cruje. Una grieta roja la recorre de parte a parte.');
    yield* f.emote(ori, '!');
    yield* f.say('Oriol', '...Se agrieta. Antes de lo que creía.');
    yield* f.say('Oriol', 'Ya no queda tiempo para ninguno de nosotros, Aren. Piénsalo.');
    sfx('dark'); f.flash('#3a0a5a', 0.8);
    for (let i = 0; i <= 50; i++) { ori.alpha = 1 - i / 50; yield; }
    f.removeNpc('oriol');
    yield 0.6;
    // En todas partes, la noche se espesa: también aquí abajo.
    Music.play('sorrow');
    yield* shiftAmbient(f, { r: 2, g: 0, b: 6, a: 0.9 }, 180);
    yield* f.say(null, 'Las velas del archivo se encogen a la vez. En ese mismo instante, por todo el mundo, la noche se espesa... aunque sea de día.');
    yield* line(f, 'bram', 'Bram', '¿Lo notáis? Es como si alguien hubiera soplado todas las velas del mundo a la vez.');
    yield* line(f, 'mirel', 'Mirel', 'El eco de la Llama... Se está apagando.');
    yield* f.say('Aren', 'El abuelo. Tenemos que volver a Brisaval. Ya.');
    if (G.member('bram')) {
      yield* f.say('Bram', 'Aren. Antes de que bajemos... Ya sé en qué creo. No en el abad, ni en Oriol: en vosotros. Y eso no me lo quita nadie.');
      G.set('bramFaith');
      sfx('buff');
      yield* f.toastGen('¡{g}Bram{/} aprende {g}Vigilia{/}!');
    }
    yield 0.5;
    yield* f.fadeOut(2.5);
    G.set('cleared3');
    G.flags.noSave = false;
    const { EndingScene } = yield* importScreens();
    f.game.replaceAll(new EndingScene(f.game, {
      chapter: 3, next: 'El Mar sin Estrellas', then: 'title',
      location: { map: 'legajos', x: 9, y: 8, dir: 'down' },
    }));
  },

  *desk_look(f) {
    if (G.flag('cleared3')) yield* f.say(null, 'La mesa de la Bibliotecaria, cubierta de ceniza fría.\n{g}Fin del Capítulo III.{/} ¡Gracias por jugar!');
    else yield* f.say(null, 'Un libro abierto arde sobre la mesa sin consumirse.');
  },
};

/** Dibuja a la Bibliotecaria alzándose sobre la mesa durante la cinemática. */
function drawLibrarian(f, ctx, s) {
  s.t += 1 / 60;
  const img = enemyStill('librarian', Math.floor(s.t * 4));
  const x = Math.round(10 * TILE - f.cam.x - img.width / 2);
  const y = Math.round(4.2 * TILE - f.cam.y - img.height + s.rise + Math.sin(s.t * 1.5) * 2);
  ctx.globalAlpha = s.a;
  ctx.drawImage(img, x, y);
  ctx.globalAlpha = 1;
}

/** Añade los eventos del capítulo III y envuelve los diálogos de la aldea. */
export function installChapter3(EVENTS) {
  for (const [id, fn] of Object.entries(VILLAGE)) {
    const old = EVENTS[id];
    EVENTS[id] = function* (f, arg) {
      if (G.flag('ch3')) yield* fn(f, arg);
      else yield* old(f, arg);
    };
  }
  Object.assign(EVENTS, EV);
}
