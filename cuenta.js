// Va primero en cada página. Reemplaza window.claude (la base de datos y el usuario del artefacto)
// por una versión que espera a que boot.js inicie sesión con Firebase.
(function () {
  var listo, p = new Promise(function (r) { listo = r; });
  window.__cuentaLista = listo;
  window.claude = { use: function (n) { return p.then(function (x) { return x[n] || null; }); } };
  // Qué avance había en este dispositivo al abrir. Si no había nada, lo que la página guarde
  // al arrancar son valores vacíos, y no tienen que pisar lo que está en la cuenta (ver boot.js).
  window.__habiaAlAbrir = {};
  try { for (var i = 0; i < localStorage.length; i++) window.__habiaAlAbrir[localStorage.key(i)] = 1; } catch (e) {}
  // En un dispositivo donde nunca se entró, no se muestra la app hasta saber si hay sesión.
  try { if (!localStorage.getItem('organifadu-uid')) document.documentElement.classList.add('fb-espera'); } catch (e) {}
})();
// Pantalla de carga al abrir la app: los nueve círculos del logo cambian de lugar y se pintan mientras se sincroniza la cuenta.
// Va una sola vez por apertura. Si en el medio cambia la página (del inicio a la última carrera, o al traer lo de la cuenta),
// la siguiente continúa la animación donde estaba. Sin conexión, o si la cuenta tarda, entra igual.
(function () {
  var K = 'organifadu-abrir', H = document.documentElement, est;
  window.__sincro = function () {};
  try { est = sessionStorage.getItem(K); } catch (e) { return; }
  if (est === 'ok') return;
  var t0 = +est || 0, ahora = Date.now();
  if (!t0 || ahora - t0 > 15000) { t0 = ahora; try { sessionStorage.setItem(K, String(t0)); } catch (e) { return; } }
  var MIN = 1700, MAX = navigator.onLine === false ? 1700 : 6000, PASO = 430;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COL = ['b', 'b', 'o', 'b', 'o', '', 'o', '', ''], ORDEN = [0, 4, 2, 6, 1, 3];
  // Pares de lugares vecinos que se intercambian, siempre en el mismo orden: así cualquier página sabe por dónde va.
  var PARES = [[0, 1], [4, 7], [2, 5], [3, 4], [7, 8], [1, 4], [3, 6], [5, 8], [1, 2], [6, 7], [0, 3], [4, 5]];

  var css = document.createElement('style');
  css.textContent = '#abrir{position:fixed;inset:0;z-index:2147483647;visibility:visible;display:grid;place-items:center;background:#0a0a0a;touch-action:none;transition:opacity .3s ease}' +
    '#abrir.fin{opacity:0;pointer-events:none}html.abriendo #fbLogin,html.abriendo #fbImp{z-index:2147483646}' +
    '#abrir div{position:relative;width:168px;height:168px}#abrir i{position:absolute;left:0;top:0;width:33.333%;height:33.333%;display:grid;place-items:center;transition:transform .42s cubic-bezier(.45,0,.2,1)}' +
    '#abrir b{position:relative;width:36px;height:36px;border-radius:50%;box-shadow:inset 0 0 0 3px #3d3d3a}' +
    "#abrir b::after{content:'';position:absolute;inset:0;border-radius:50%;background:#3b7ce4;opacity:0;transform:scale(.3);transition:opacity .35s ease,transform .45s cubic-bezier(.2,.9,.3,1.2)}" +
    '#abrir .o b::after{background:#d97757}#abrir .p b::after{opacity:1;transform:none}#abrir.ya *,#abrir.ya b::after{transition:none}' +
    '@media(prefers-reduced-motion:reduce){#abrir,#abrir *,#abrir b::after{transition:none}}';
  document.head.appendChild(css);
  var el = document.createElement('div');
  el.id = 'abrir'; el.className = 'ya'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Cargando');
  el.innerHTML = '<div aria-hidden="true">' + COL.map(function (c) { return '<i class="' + c + '"><b></b></i>'; }).join('') + '</div>';
  H.appendChild(el); H.classList.add('abriendo');

  var fichas = [].slice.call(el.querySelectorAll('i')), lugar = fichas.map(function (_, i) { return i; }), pasos = 0, lista = false;
  function poner() { fichas.forEach(function (f, i) { f.style.transform = 'translate(' + lugar[i] % 3 * 100 + '%,' + Math.floor(lugar[i] / 3) * 100 + '%)'; }); }
  function mover(n) {
    for (; pasos < n; pasos++) {
      var p = PARES[pasos % PARES.length], a = lugar.indexOf(p[0]), b = lugar.indexOf(p[1]);
      lugar[a] = p[1]; lugar[b] = p[0];
    }
    poner();
  }
  function pintar(n) { ORDEN.slice(0, n).forEach(function (i) { fichas[i].classList.add('p'); }); }
  function cuadro() {
    var t = Date.now() - t0;
    if (!quieto) mover(Math.floor((t + 80) / PASO));
    pintar(Math.min(5, Math.floor(t / 300)));
    return t;
  }
  function seguir() {
    var t = cuadro();
    if (t < MIN || (!lista && t < MAX)) { setTimeout(seguir, 60); return; }
    // cada círculo vuelve a su lugar: queda armado el logo
    lugar = fichas.map(function (_, i) { return i; }); poner(); pintar(6);
    try { sessionStorage.setItem(K, 'ok'); } catch (e) {}
    setTimeout(function () {
      el.classList.add('fin'); H.classList.remove('abriendo');
      setTimeout(function () { el.remove(); css.remove(); }, 320);
    }, quieto ? 200 : 600);
  }
  cuadro(); el.offsetWidth; el.classList.remove('ya');
  setTimeout(seguir, 60);
  // La sincronización avisa cuando termina. Si trajo cambios, la página se recarga y la que sigue es la que termina.
  window.__sincro = function (recarga) { setTimeout(function () { lista = true; }, recarga ? 2500 : 0); };
})();
// Versión para computadora (ventana ancha y mouse o touchpad): pc.css y pc.js. En el teléfono no se carga nada de esto.
(function () {
  if (!window.matchMedia || !matchMedia('(any-pointer: fine)').matches) return;
  var q = matchMedia('(min-width: 900px) and (pointer: fine)'), H = document.documentElement;
  var pc = window.__pc = { on: q.matches };
  H.classList.toggle('pc', pc.on);
  q.addEventListener('change', function () {
    pc.on = q.matches; H.classList.toggle('pc', pc.on);
    dispatchEvent(new Event('resize'));
  });
  document.write('<link rel="stylesheet" href="pc.css"><script src="pc.js" defer><\/script>');
})();
