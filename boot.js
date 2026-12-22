// Arranque: inicio de sesión con Firebase y conexión de la app con la base de datos.
// La app (copiada del artefacto de Claude) guarda el avance con window.claude.use('db') y use('user');
// acá se los damos hechos con Firestore, así no hay que reescribirla.
import {
  initializeApp, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail, updateProfile, onAuthStateChanged, signOut,
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  doc, getDoc, setDoc, terminate, clearIndexedDbPersistence
} from './fb.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAk1fxAJZPMDglLza_WReNhBPzjJopgoBs',
  authDomain: 'organifadu.firebaseapp.com',
  projectId: 'organifadu',
  storageBucket: 'organifadu.firebasestorage.app',
  messagingSenderId: '58603690443',
  appId: '1:58603690443:web:edcaf8b5fc5e39a5933e4e'
};

const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  popupRedirectResolver: browserPopupRedirectResolver
});
let fs;
try {
  fs = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
} catch (e) {
  fs = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: memoryLocalCache() });
}

/* ---------- la base de datos, con la misma forma que usa la app ---------- */
// Sin conexión, una escritura queda guardada en el dispositivo y se sube sola después: no se espera a que llegue.
const enCola = p => { p.catch(() => {}); return Promise.race([p, new Promise(r => setTimeout(r, 2500))]); };
const snapDoc = d => ({ id: d.id, exists: d.exists(), data: () => d.data(), metadata: d.metadata });
const DB = {
  doc: path => {
    const r = doc(fs, path);
    return { id: r.id, path, get: async () => snapDoc(await getDoc(r)), set: d => enCola(setDoc(r, d)) };
  }
};

/* ---------- lo guardado en este dispositivo ---------- */
// Solo se tocan las claves de esta app (en lmasajniks-web.github.io conviven otras apps).
const esNuestra = k => /^(arq-|dg-|di-|in-|tx-|is-|dp-)/.test(k);
function borrarLocal() {
  try {
    const ks = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && esNuestra(k)) ks.push(k); }
    ks.forEach(k => localStorage.removeItem(k));
    localStorage.removeItem('organifadu-uid');
  } catch (e) {}
}
async function salir() {
  try { await signOut(auth); } catch (e) {}
  try { await terminate(fs); await clearIndexedDbPersistence(fs); } catch (e) {}
  borrarLocal();
  location.replace('./');
}

/* ---------- estilos de la pantalla de entrada ---------- */
const css = document.createElement('style');
css.textContent = `
html.fb-espera body{visibility:hidden}
#fbLogin{position:fixed;inset:0;z-index:2147483647;visibility:visible;overflow:auto;background:#0a0a0a;color:#f2f2f0;
 font-family:'Hanken Grotesk',system-ui,-apple-system,sans-serif;-webkit-text-size-adjust:100%}
#fbLogin .c{max-width:400px;margin:0 auto;padding:max(56px,env(safe-area-inset-top)) 22px 40px;display:flex;flex-direction:column;gap:12px}
#fbLogin img{width:72px;height:72px;border-radius:18px;align-self:center;margin-bottom:6px}
#fbLogin h1{margin:0 0 18px;text-align:center;font-size:28px;font-weight:600;letter-spacing:-.01em}
#fbLogin .s{margin:0 0 12px;text-align:center;color:#a5a5a1;font-size:15.5px;line-height:1.4}
#fbLogin button,#fbLogin input{font:inherit;box-sizing:border-box;width:100%}
#fbLogin .g{display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;border:0;border-radius:999px;background:#fff;color:#1f1f1f;font-size:17px;font-weight:600}
#fbLogin .o{display:flex;align-items:center;gap:10px;color:#a5a5a1;font-size:13px;margin:6px 0}
#fbLogin .o::before,#fbLogin .o::after{content:"";flex:1;height:1px;background:#3d3d3a}
#fbLogin form{display:flex;flex-direction:column;gap:10px;margin:0}
#fbLogin input{min-height:54px;border-radius:16px;border:1.5px solid #3d3d3a;background:#171716;color:#f2f2f0;padding:0 18px;font-size:16px;outline:none}
#fbLogin input:focus{border-color:#3b7ce4}
#fbLogin input[hidden]{display:none}
#fbLogin .ok{min-height:56px;border:0;border-radius:999px;background:#3b7ce4;color:#fff;font-size:17px;font-weight:600}
#fbLogin button:disabled{opacity:.55}
#fbLogin .l{background:none;border:0;color:#7fa9f0;font-size:15px;padding:10px 14px;width:auto;align-self:center}
#fbLogin .e{min-height:1.2em;margin:0;color:#ff8a7a;font-size:14.5px;text-align:center}
#fbLogin .e.bien{color:#7fa9f0}
.fb-salir{display:block;margin:0 auto;padding:10px 16px;background:none;border:0;color:var(--mut,#a5a5a1);font:inherit;font-size:14px;text-align:center}
.fb-salir b{font-weight:500;color:var(--ink,#f2f2f0)}
#fbImp{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.6);font-family:'Hanken Grotesk',system-ui,sans-serif}
#fbImp .c{max-width:380px;width:100%;background:#171716;color:#f2f2f0;border:1.5px solid #3d3d3a;border-radius:24px;padding:22px;display:flex;flex-direction:column;gap:12px}
#fbImp p{margin:0;color:#a5a5a1;line-height:1.4}
#fbImp button{font:inherit;min-height:50px;border-radius:999px;border:0;font-size:16px;font-weight:600}
#fbImp .ok{background:#3b7ce4;color:#fff}
#fbImp .no{background:none;color:#7fa9f0}
`;
document.head.appendChild(css);

/* ---------- pantalla de entrada ---------- */
const GOOGLE = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const ERR = {
  'auth/invalid-credential': 'El email o la contraseña no son correctos.',
  'auth/wrong-password': 'El email o la contraseña no son correctos.',
  'auth/user-not-found': 'No hay una cuenta con ese email.',
  'auth/invalid-email': 'Ese email no es válido.',
  'auth/missing-password': 'Escribí la contraseña.',
  'auth/email-already-in-use': 'Ya hay una cuenta con ese email: entrá con tu contraseña.',
  'auth/weak-password': 'La contraseña tiene que tener al menos 6 caracteres.',
  'auth/too-many-requests': 'Demasiados intentos. Esperá un rato y probá de nuevo.',
  'auth/network-request-failed': 'No hay conexión. Revisá internet y probá de nuevo.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Probá de nuevo o entrá con tu email.',
  'auth/operation-not-supported-in-this-environment': 'Desde acá no se puede entrar con Google. Abrí la app en Safari o entrá con tu email.',
  'auth/unauthorized-domain': 'Falta autorizar esta dirección en Firebase (Dominios autorizados).',
  'auth/account-exists-with-different-credential': 'Ese email ya entra de otra forma: probá con Google.'
};
const msg = e => ERR[e && e.code] || 'No se pudo entrar. Probá de nuevo.';

function mostrarLogin() {
  if (document.getElementById('fbLogin')) return;
  const w = document.createElement('div');
  w.id = 'fbLogin';
  w.innerHTML = `<div class="c">
    <img src="icon-180.png?v=2" alt="">
    <h1>Organifadu</h1>
    <button class="g" id="fbG" type="button">${GOOGLE}Continuar con Google</button>
    <div class="o"><span>o con tu email</span></div>
    <form id="fbF" novalidate>
      <input id="fbNom" autocomplete="given-name" placeholder="Tu nombre" maxlength="30" hidden>
      <input id="fbMail" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Email">
      <input id="fbPass" type="password" autocomplete="current-password" placeholder="Contraseña">
      <p class="e" id="fbErr" role="alert"></p>
      <button class="ok" id="fbOk" type="submit">Entrar</button>
    </form>
    <button class="l" id="fbModo" type="button">No tengo cuenta: crear una</button>
    <button class="l" id="fbOlv" type="button">Me olvidé la contraseña</button>
  </div>`;
  document.documentElement.appendChild(w);
  const $ = id => w.querySelector('#' + id), err = $('fbErr');
  let crear = false;
  const pintar = () => {
    $('fbNom').hidden = !crear;
    $('fbOk').textContent = crear ? 'Crear cuenta' : 'Entrar';
    $('fbModo').textContent = crear ? 'Ya tengo cuenta: entrar' : 'No tengo cuenta: crear una';
    $('fbPass').autocomplete = crear ? 'new-password' : 'current-password';
    $('fbOlv').hidden = crear;
    err.textContent = ''; err.classList.remove('bien');
  };
  const ocupado = b => { $('fbOk').disabled = b; $('fbG').disabled = b; };
  $('fbModo').onclick = () => { crear = !crear; pintar(); };
  $('fbG').onclick = async () => {
    err.textContent = ''; ocupado(true);
    try { await signInWithPopup(auth, new GoogleAuthProvider()); }
    catch (e) { if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') err.textContent = msg(e); }
    ocupado(false);
  };
  $('fbF').onsubmit = async ev => {
    ev.preventDefault();
    err.textContent = ''; err.classList.remove('bien');
    const mail = $('fbMail').value.trim(), pass = $('fbPass').value;
    if (!mail) { err.textContent = 'Escribí tu email.'; $('fbMail').focus(); return; }
    if (!pass) { err.textContent = 'Escribí la contraseña.'; $('fbPass').focus(); return; }
    ocupado(true);
    try {
      if (crear) {
        const nom = $('fbNom').value.trim().replace(/\s+/g, ' ');
        if (!nom) { err.textContent = 'Escribí tu nombre.'; ocupado(false); $('fbNom').focus(); return; }
        const cr = await createUserWithEmailAndPassword(auth, mail, pass);
        try { await updateProfile(cr.user, { displayName: nom }); } catch (e) {}
      } else {
        await signInWithEmailAndPassword(auth, mail, pass);
      }
    } catch (e) { err.textContent = msg(e); }
    ocupado(false);
  };
  $('fbOlv').onclick = async () => {
    const mail = $('fbMail').value.trim();
    err.classList.remove('bien');
    if (!mail) { err.textContent = 'Escribí tu email arriba y tocá de nuevo.'; $('fbMail').focus(); return; }
    try { await sendPasswordResetEmail(auth, mail); err.textContent = 'Te mandamos un email para elegir una contraseña nueva.'; err.classList.add('bien'); }
    catch (e) { err.textContent = msg(e); }
  };
  pintar();
}

/* ---------- importar el avance de la versión de Claude (link con #importar=...) ---------- */
// El link trae {docs:[{k:'arq-correl-v3', v:'...', t:123}]}: se guarda en el dispositivo con la hora de ahora
// y la sincronización de la app lo sube a la cuenta, porque queda más nuevo que lo que haya.
function leerImport() {
  const h = location.hash;
  if (h.indexOf('#importar=') !== 0) return null;
  try {
    const b = h.slice(10).replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b + '==='.slice((b.length + 3) % 4));
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    return o && Array.isArray(o.docs) ? o.docs.filter(d => d && esNuestra(String(d.k)) && typeof d.v === 'string') : null;
  } catch (e) { return null; }
}
const quitarHash = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} };
function preguntarImport(docs) {
  return new Promise(res => {
    const w = document.createElement('div');
    w.id = 'fbImp';
    w.innerHTML = '<div class="c"><b>Pasar tu avance</b><p>Se va a copiar a esta cuenta lo que tenías marcado en la versión de Claude (materias aprobadas y plan de cursada). Reemplaza lo que haya en esta cuenta.</p>' +
      '<button class="ok" type="button">Pasar mi avance</button><button class="no" type="button">Ahora no</button></div>';
    document.documentElement.appendChild(w);
    w.querySelector('.ok').onclick = () => {
      const ahora = Date.now();
      try { docs.forEach(d => { localStorage.setItem(d.k, d.v); localStorage.setItem('arq-sync-t:' + d.k, String(ahora)); }); } catch (e) {}
      w.remove(); quitarHash(); res(true);
    };
    w.querySelector('.no').onclick = () => { w.remove(); quitarHash(); res(false); };
  });
}

/* ---------- botón para cerrar sesión, en la pantalla de carreras ---------- */
function botonSalir(user) {
  const enInicio = /(^|\/)(index\.html)?$/.test(location.pathname);
  const main = document.querySelector('main');
  if (!enInicio || !main || document.querySelector('.fb-salir')) return;
  const b = document.createElement('button');
  b.className = 'fb-salir'; b.type = 'button';
  b.innerHTML = 'Entraste como <b></b> · Cerrar sesión';
  b.querySelector('b').textContent = user.email || user.displayName || 'tu cuenta';
  b.onclick = salir;
  main.appendChild(b);
}

/* ---------- con la sesión iniciada, arranca la app ---------- */
let arrancada = false;
async function arrancar(user) {
  arrancada = true;
  let prevDistinto = false;
  try {
    const prev = localStorage.getItem('organifadu-uid');
    if (prev && prev !== user.uid) { borrarLocal(); prevDistinto = true; }   // si en este dispositivo había avance de otra persona, se borra
    localStorage.setItem('organifadu-uid', user.uid);
  } catch (e) {}
  // Lo que la página guardó al abrir sin tener avance en este dispositivo (o lo de otra persona, recién borrado)
  // queda como lo más viejo, así la sincronización trae lo de la cuenta en vez de pisarlo.
  // Solo si la cuenta tiene algo guardado: si no, queda como está y se sube.
  const DOCS = { 'arq-correl-v3': 'correl', 'arq-plan-v1': 'plan', 'arq-correl-sync': 'correl-sync', 'dg-correl-v3': 'dg-correl', 'dg-plan-v1': 'dg-plan', 'dg-correl-sync': 'dg-correl-sync', 'di-correl-v3': 'di-correl', 'di-plan-v1': 'di-plan', 'di-correl-sync': 'di-correl-sync', 'in-correl-v3': 'in-correl', 'in-plan-v1': 'in-plan', 'in-correl-sync': 'in-correl-sync', 'tx-correl-v3': 'tx-correl', 'tx-plan-v1': 'tx-plan', 'tx-correl-sync': 'tx-correl-sync', 'is-correl-v3': 'is-correl', 'is-plan-v1': 'is-plan', 'is-correl-sync': 'is-correl-sync', 'dp-correl-v3': 'dp-correl', 'dp-plan-v1': 'dp-plan', 'dp-correl-sync': 'dp-correl-sync' };
  try {
    const habia = window.__habiaAlAbrir || {};
    await Promise.all(Object.keys(DOCS).map(async k => {
      if (!prevDistinto && habia[k]) return;
      if (localStorage.getItem('arq-sync-t:' + k) == null) return;
      try { const d = await getDoc(doc(fs, 'data/users/' + user.uid + '/' + DOCS[k])); if (d.exists()) localStorage.setItem('arq-sync-t:' + k, '0'); } catch (e) {}
    }));
  } catch (e) {}
  const w = document.getElementById('fbLogin');
  if (w) w.remove();
  document.documentElement.classList.remove('fb-espera');
  const imp = leerImport();
  if (imp && imp.length && await preguntarImport(imp)) {
    // la página ya leyó lo viejo: se arranca la sincronización y se recarga para mostrar lo importado
    window.__cuentaLista({ db: DB, user: { id: async () => user.uid } });
    setTimeout(() => location.reload(), 2500);
    return;
  }
  // El foro de cátedras y los servicios solo se cargan en sus páginas.
  const foro = document.documentElement.dataset.foro === undefined ? null : await import('./foro-db.js').then(m => m.crearForo(fs, user.uid)).catch(() => null);
  const servicios = document.documentElement.dataset.servicios === undefined ? null : await import('./servicios-db.js').then(m => m.crearServicios(fs, user.uid)).catch(() => null);
  window.__cuentaLista({ db: DB, user: { id: async () => user.uid }, foro, servicios });
  // Las demás páginas avisan al terminar de sincronizar (ver armar.py); estas no sincronizan el avance.
  if (foro || servicios) window.__sincro();
  botonSalir(user);
}

onAuthStateChanged(auth, user => {
  if (user) { if (!arrancada) arrancar(user); }
  else if (arrancada) location.reload();
  else { mostrarLogin(); document.documentElement.classList.remove('fb-espera'); window.__sincro(); }
});
