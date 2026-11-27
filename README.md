# Grabador 67

Herramienta para grabarte haciendo *six sevens* y ayudar a entrenar el contador. Usa la webcam y detecta tu cuerpo con MediaPipe, todo dentro del navegador.

**Qué se guarda:** solo las coordenadas de 11 puntos del cuerpo (cara, hombros, codos, muñecas, cadera) por cuadro, más los datos de la cámara. **Nunca se guarda video ni fotos**, y nada sale de tu computadora: el archivo se descarga y tú decides a quién mandarlo.

## Qué necesitas
- Chrome o Edge en una computadora (no celular).
- Una webcam. Si tienes más de una (la de la laptop y una externa), mejor: graba con las dos.
- Espacio para pararte a 2–3 m de la cámara.

## Cómo abrirlo

**Opción A: con el link.** Si te pasaron un link, ábrelo en Chrome o Edge y permite la cámara. Listo.

**Opción B: en tu computadora.** Necesitas [Node.js](https://nodejs.org) 20 o más nuevo.

```bash
git clone <url-de-este-repo>
cd <carpeta-del-repo>
npm install
npm run dev
```

Abre el link que aparece (`http://localhost:5173`) en Chrome o Edge y permite la cámara.

## Cómo grabar
1. Llena el panel de la derecha: tu alias, la cámara que vas a usar y qué tipo de cámara es (por ejemplo "webcam de laptop Lenovo" o "Logitech C920"), y cómo está la luz.
2. Elige qué vas a grabar y lee la instrucción.
3. Presiona **Grabar** (o la tecla **R**). Tienes 5 segundos para ponerte en posición.
4. Haz los six sevens. Deben verse tu cara, tus hombros y tu cadera todo el tiempo (el esqueleto verde te ayuda a revisarlo).
5. Regresa a la computadora y presiona **Detener** (o **R**).
6. Escribe cuántos six sevens hiciste **de verdad** y presiona **Descargar**. Si perdiste la cuenta, presiona **Descartar** y repite: un conteo equivocado le enseña mal al contador.

## Qué grabar
Idealmente una grabación de cada escenario, con cada cámara que tengas:

| Escenario | Qué hacer | Conteo |
|---|---|---|
| Normal | 20 six sevens a tu velocidad normal | 20 |
| Lenta | 20 six sevens despacio | 20 |
| Rápida | 20 six sevens lo más rápido que puedas | 20 |
| Girado | 20 six sevens con el cuerpo girado ~45° | 20 |
| Brazos rectos | Subir y bajar los brazos con los codos estirados | 0 |
| Moverse sin six seven | Estirarte, saludar, moverte ~20 s | 0 |
| Libre | Como quieras, con pausas o cambios de velocidad | lo que cuentes |

Los que dan 0 son igual de importantes: enseñan al contador qué **no** es un six seven.

Si puedes, repite alguno con poca luz: las cámaras bajan de fps con poca luz y eso es justo lo que queremos probar.

## Enviar los archivos
Los archivos `.json` quedan en tu carpeta de **Descargas**, con nombres como `normal-dani-20261127-183005_20.json`. Mándalos a quien te pasó este proyecto. No les cambies el nombre: el número del final es el conteo.

## Problemas comunes
- **"No hay permiso para usar la cámara"**: da clic en el ícono de la cámara en la barra de direcciones, permítela y recarga.
- **"La cámara está ocupada"**: cierra Zoom, Teams, Discord, OBS o cualquier app que la use.
- **Los fps salen bajos (en amarillo)**: prende más luz. Si no se puede, graba igual: también sirve.
- **No aparece el esqueleto**: aléjate hasta que se vea tu cadera y revisa que haya luz.

---

## Para desarrolladores
- `npm run dev`, `npm run build`, `npm test`, `npm run typecheck`.
- TypeScript + Vite, sin framework. El modelo y el WASM de MediaPipe se sirven desde `public/mediapipe/` (funciona sin internet).
- **Formato del archivo:** es el `Recording` versión 1 del contador (`version`, `width`, `height`, `frames[].t`, `frames[].persons[].keypoints`), más `z` en cada punto y un bloque `meta` con alias, escenario, conteo, cámara, fps medidos y navegador. El contador ignora lo extra, así que los archivos se pueden copiar tal cual a su carpeta `tests/fixtures/`.
- **Publicarlo como link:** el workflow `.github/workflows/pages.yml` construye y publica en GitHub Pages al hacer push a `master` o `main`. Hay que activarlo una vez en *Settings → Pages → Source: GitHub Actions*.
