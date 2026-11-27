# Grabador 67

App web que usa la webcam para que el equipo se grabe haciendo "six sevens" y produzca datos (puntos del cuerpo, nunca video) para afinar el contador. **Solo detecta, muestra el esqueleto y graba.** No cuenta: el conteo vive en el proyecto del contador.

## Stack
- TypeScript (strict) + Vite, sin framework de UI.
- @mediapipe/tasks-vision → Pose Landmarker (`full`, delegate `GPU`, `VIDEO`, `numPoses: 1`), con los mismos parámetros que el contador para que las grabaciones se reproduzcan igual.
- Canvas 2D para video y esqueleto; panel lateral en HTML para el formulario.
- Vitest para la lógica pura.

## Comandos
`npm run dev`, `npm run build`, `npm test`, `npm run typecheck`.

## Reglas
- **El formato de grabación es contrato con el contador:** `Recording` versión 1 más campos extra (`z`, `meta`). No quites ni renombres campos existentes; solo agrega. El nombre del archivo debe terminar en `_<conteo>.json`.
- MediaPipe solo se toca en `src/detection/`.
- Umbrales y tiempos en `src/config.ts`.
- La lógica de `src/recording/` y `src/render/framing.ts` es pura (sin DOM) y lleva pruebas; el tiempo llega como parámetro.
- Código en inglés; textos visibles en español.
- Modelo y WASM servidos localmente desde `public/mediapipe/`.
- Antes de dar algo por terminado: `npm run typecheck` y `npm test` en verde.
