# Organifadu

App para organizar la carrera en FADU (UBA): correlatividades, mapa de materias y plan de cursada.

- Se abre en https://organifadu.github.io/
- Las páginas salen del artefacto de Claude "Correlatividades de Arquitectura". Para actualizarlas:
  bajar los HTML del artefacto a una carpeta y correr `python3 herramientas/armar.py CARPETA`.
- Ícono: `icon.svg`; los PNG salen con `node herramientas/iconos.js`.
- `cuenta.js` + `boot.js`: inicio de sesión con Firebase y guardado del avance en Firestore
  (reemplazan `window.claude` del artefacto). `fb.js` es Firebase 13.5 empaquetado con esbuild.
- Las reglas de seguridad de la base están en `firestore.rules` y se pegan en Firebase > Firestore > Reglas.
