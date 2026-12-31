# Ecos del Alba — Capítulo I: La Llama Dormida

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

## Contenido del capítulo

- Aldea de Brisaval, Bosque Susurrante, el faro y su cima.
- Tres personajes jugables (Aren, Mirel y Bram), 10 tipos de enemigo y un jefe final con fases.
- Combate ATB con modo Espera/Activo, debilidades elementales, estados, técnicas de Ímpetu y reintento tras la derrota.
- Enemigos visibles en el mapa con ataque preventivo y emboscadas, tienda, posada, cofres y 3 ranuras de guardado.

## Ejecutar en local

```sh
python3 -m http.server 8000
# abre http://localhost:8000
```

En `localhost` el service worker no se registra, para que los cambios se vean al recargar.
Para probar la instalación o el modo sin conexión en local, abre `http://localhost:8000/?sw`.
