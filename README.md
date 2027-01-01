# Ecos del Alba

JRPG original de pixel art para el navegador, con combate por tiempo activo (ATB).
Hecho en JavaScript puro (módulos ES), sin dependencias ni paso de compilación: todo el arte y la música se generan por código.

**Jugar:** https://hersadev.github.io/RPGPlay/

## Controles

| Acción | Teclado | Mando |
|---|---|---|
| Moverse | Flechas / WASD | Cruceta / stick |
| Confirmar / hablar | Z, Enter, Espacio | A |
| Cancelar / correr | X, Retroceso | B |
| Menú | C, Tab, Esc | Start / Y |
| Cambiar personaje / página | Q / E | LB / RB |
| Pantalla completa | F (o doble clic) | |
| Silenciar | M | |

En móvil aparecen controles táctiles. En vertical el juego se coloca arriba y los controles abajo;
en horizontal se ve más grande y los controles quedan encima, más discretos. La cruceta sigue al dedo
aunque se salga de ella.

## Instalar como aplicación

El juego es una PWA: se puede instalar y jugar sin conexión.

- **Android / Chrome:** menú ⋮ → *Instalar aplicación* (o *Añadir a pantalla de inicio*).
- **iPhone / Safari:** botón Compartir → *Añadir a pantalla de inicio*.
- **Escritorio (Chrome, Edge):** icono de instalar en la barra de direcciones.

Tras instalarlo se abre a pantalla completa. Cada versión nueva se descarga en segundo plano
y se aplica en la siguiente visita.

## Sincronizar entre dispositivos

Las partidas pueden copiarse en una hoja de Google Sheets para seguir la misma partida en el móvil
y en el ordenador: **Configuración → Sincronizar partidas**. Cómo preparar la hoja: [sync/README.md](sync/README.md).

## Contenido

- **Capítulo I, «La Llama Dormida»:** la aldea de Brisaval, el Bosque Susurrante, el faro y su cima.
- **Capítulo II, «Las Ruinas de Ostrael»:** nuevas zonas, un personaje más, puzles de luz y otro jefe. Al terminar el I se sigue jugando sin cortes.
- **Capítulo III, «El Monasterio de Piedragris»:** el sendero de la montaña, el monasterio y su archivo, puzles de campanas y de libros, un jefe intermedio, otro final y una técnica nueva para cada personaje.
- Combate ATB con modo Espera/Activo, debilidades elementales, estados, técnicas de Ímpetu y reintento tras la derrota.
- Enemigos visibles en el mapa con ataque preventivo y emboscadas, tiendas, posadas, cofres, 3 ranuras de guardado y autoguardado al cambiar de mapa.
- Menú con orden del grupo, mapa de la zona, bestiario y el objetivo actual.

## Ejecutar en local

```sh
python3 -m http.server 8000
# abre http://localhost:8000
```

En `localhost` el service worker no se registra, para que los cambios se vean al recargar.
Para probar la instalación o el modo sin conexión en local, abre `http://localhost:8000/?sw`.

## Pruebas

El juego no necesita instalar nada; las pruebas usan Node y un Chromium sin ventana.

```sh
npm install
npm run navegador      # descarga Chromium la primera vez (si ya hay uno de Playwright, se usa ese)
npm test               # mapas + partidas completas de los Capítulos II y III
npm run test:combates  # dificultad: combates con estadísticas reales y piloto automático
node tests/combates.mjs 3   # sólo los combates del Capítulo III
```

- `tests/mapas.mjs` comprueba sin navegador que cada mapa esté bien formado, que todo se pueda
  alcanzar y que los puzles de luz tengan solución.
- `tests/partida.mjs` juega el Capítulo II con los enemigos debilitados y revisa el menú, el
  autoguardado y los puzles. Deja capturas en `tests/capturas/`.
- `tests/partida3.mjs` hace lo mismo con el Capítulo III (capturas `c3_*`).
