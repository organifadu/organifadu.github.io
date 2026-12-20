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
