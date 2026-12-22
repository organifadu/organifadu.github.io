# Organifadu

App para organizar la carrera en FADU (UBA): correlatividades, mapa de materias y plan de cursada.

- Se abre en https://organifadu.github.io/
- Las páginas salen del artefacto de Claude "Correlatividades de Arquitectura". Para actualizarlas:
  bajar los HTML del artefacto a una carpeta y correr `python3 herramientas/armar.py CARPETA`.
- Ícono: `icon.svg`; los PNG salen con `node herramientas/iconos.js`.
- `cuenta.js` + `boot.js`: inicio de sesión con Firebase y guardado del avance en Firestore
  (reemplazan `window.claude` del artefacto). `fb.js` es Firebase 13.5 empaquetado con esbuild.
- Las reglas de seguridad de la base están en `firestore.rules` y se pegan en Firebase > Firestore > Reglas.
- Reseñas de cátedras: `foro.html` (no sale del artefacto, se edita acá) + `foro-db.js` + `foro/<carrera>.json`.
  Cada año, con los horarios nuevos: `node herramientas/foro-catedras.js CARPETA_HORARIOS AÑO`. Las reseñas siguen
  a la cátedra aunque cambie de nombre (ver los comentarios del script).
- Después de correr `armar.py`, correr `python3 herramientas/p_foro.py .` para volver a poner el botón de las reseñas en los menús.
- `foro/externas.json`: reseñas de otros sitios, `{"id de cátedra": [{"sitio", "url", "f": "AAAA-MM-DD", "autor", "texto"}]}`. Hoy está vacío.
- Servicios para estudiantes: `servicios.html` (tampoco sale del artefacto) + `servicios-db.js`. Las categorías están en `CATS`, en `servicios.html`.
  El botón de los menús se vuelve a poner con `python3 herramientas/p_servicios.py .`, después de `p_foro.py`.
- `fb.js` se arma con `herramientas/fb-entrada.js`.
- Versión para computadora: `pc.css` y `pc.js`, que carga `cuenta.js` solo si hay mouse o touchpad y la ventana mide 900 px o más. En el teléfono no se carga nada.
  Los mapas y los planes necesitan unos ganchos chicos: después de `armar.py`, `p_foro.py` y `p_servicios.py`, correr `python3 herramientas/p_pc.py .`.
