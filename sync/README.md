# Sincronizar partidas con una hoja de Google

El juego guarda siempre en el navegador. Si además configuras esto, copia las tres ranuras
en una hoja de Google Sheets para seguir la misma partida en el móvil y en el ordenador.
En cada ranura gana la partida guardada más recientemente.

## 1. Crear la hoja y el script

1. Crea una hoja nueva en [sheets.new](https://sheets.new) y ponle un nombre, por ejemplo *Ecos del Alba – Partidas*.
2. Menú **Extensiones → Apps Script**.
3. Borra lo que haya en `Código.gs` y pega el contenido de [`Code.gs`](Code.gs).
4. Guarda (icono del disquete).
5. Pon la clave: en la barra lateral, **Configuración del proyecto** (engranaje) →
   **Propiedades del script → Añadir propiedad del script**. Propiedad: `CLAVE`;
   valor: una clave tuya, mejor larga y aleatoria. **Guardar propiedades del script**.
   La clave no está en el código, así que no se pierde al pegar una versión nueva de
   `Code.gs` ni acaba en el repositorio. Si falta, el script responde `sin-clave`.

## 2. Publicarlo como aplicación web

1. Botón **Implementar → Nueva implementación**.
2. En el engranaje de *Seleccionar tipo*, elige **Aplicación web**.
3. *Ejecutar como*: **Yo**. *Quién tiene acceso*: **Cualquier usuario**.
4. **Implementar**. Google pedirá permiso para que el script edite tus hojas: acéptalo
   (puede avisar de que la aplicación «no está verificada»: *Configuración avanzada → Ir a…*).
5. Copia la **URL de la aplicación web** (acaba en `/exec`).

Abrir esa URL en el navegador debe mostrar `{"ok":true,"juego":"Ecos del Alba"}`.

## 3. Conectar el juego

1. Pon la URL en `SYNC_URL`, en [`src/engine/save.js`](../src/engine/save.js), y publica el juego.
   La URL puede ser pública: sin la clave no deja leer ni escribir nada.
2. En cada dispositivo: **Configuración → Sincronizar partidas**, pulsa y escribe la clave.
   Para desconectar un dispositivo, deja la clave vacía.

En la pantalla de título aparece el estado de la nube abajo a la izquierda:
*Al día*, *Sincronizando...*, *Sin conexión* o *Clave incorrecta*.

## Cuándo se sincroniza

- **Al guardar**: la ranura se sube en segundo plano.
- **Al abrir el juego, al volver a la pestaña o al recuperar la conexión**: se baja lo que
  sea más nuevo en la hoja y se sube lo que sea más nuevo en el dispositivo.
- Sin conexión el juego funciona igual; lo pendiente se sube en la siguiente sincronización.

Los ajustes (volumen, velocidad, etc.) no se sincronizan: cada dispositivo tiene los suyos.

## Recuperar una partida

Si dos dispositivos guardan en la misma ranura, por ejemplo jugando los dos sin conexión,
en cada dispositivo se queda la más reciente. La otra no se borra: pasa a la pestaña
**Historial** de la hoja. Allí se guardan las 10 últimas de cada ranura. Guardar varias
veces en el mismo dispositivo no llena el historial: sólo se archiva una partida cuando
la sustituye la de otro dispositivo.

Para recuperar una:

1. Abre la hoja y ve a la pestaña **Historial**. Las columnas *Guardada* y *Motivo* ayudan
   a encontrarla: *sustituida* es que otro dispositivo guardó encima; *descartada*, que
   llegó a la hoja cuando ya había una más reciente.
2. Haz clic en cualquier celda de su fila.
3. Menú **Ecos del Alba → Restaurar la partida seleccionada** y confirma.
   El menú aparece al abrir la hoja; si no lo ves, recárgala.

La partida vuelve a su ranura, la que había pasa al historial, y los dispositivos la
reciben en su próxima sincronización (al abrir el juego o volver a la pestaña).

## Si cambias el script

Apps Script sigue sirviendo la versión antigua hasta que la publiques de nuevo:
**Implementar → Gestionar implementaciones → editar (lápiz) → Versión: Nueva versión → Implementar**.
Así la URL no cambia. La propiedad `CLAVE` se conserva entre versiones.

Si la versión nueva necesita permisos nuevos (por ejemplo, el menú de la hoja), Google
vuelve a pedirlos al implementarla o la primera vez que uses el menú: acéptalos igual que
la primera vez.
