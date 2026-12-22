// Base de datos de los servicios para estudiantes (Firestore). La usa servicios.html a través de window.claude.use('servicios').
//   servicios/<id>                 la publicación, con la cantidad de calificaciones (n), la suma (s) y el puntaje para ordenar (o)
//   servicios/<id>/resenas/<id>    las reseñas, sin ningún dato de la cuenta que las escribió
//   servicios_fotos/<id>           portada y logo. Van acá, achicadas, porque Firebase Storage exige un plan con tarjeta
//   servicios_nombres/<clave>      reserva cada nombre, para que no se repita
//   servicios_cupos/<cuenta>/c/<n> hasta 3 publicaciones por cuenta
//   servicios_mias/<cuenta>/resenas/<servicio>  cuál es la reseña de cada persona: solo lo lee ella
// Todo lo que sigue lo vuelve a controlar firestore.rules: si se cambia algo acá, hay que cambiarlo también ahí.
import {
  collection, doc, getDoc, getDocFromCache, getDocsFromServer, query, where, orderBy, limit, startAfter, writeBatch,
  runTransaction, serverTimestamp, increment, Bytes
} from './fb.js';

export const CUPO = 3;
// Categorías que se unieron con otra (vieja: nueva). Lo publicado con la vieja aparece en la nueva, y queda guardado así cuando su dueño lo edita.
const UNIDAS = { encuad: 'ploteo' };
const POR_PAGINA = 10;
// Sin conexión, Firestore espera para siempre: a los 15 segundos se avisa.
// Las listas se piden siempre al servidor: sin conexión, getDocs devuelve una lista vacía como si no hubiera nada publicado.
const conLimite = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('sin conexión'), { code: 'unavailable' })), 15000))]);

// Puntaje para ordenar la lista: como si cada servicio arrancara con 5 calificaciones de 7.
// Así un solo 10 (7,5) no le gana a cincuenta 9 (8,8), y uno nuevo no arranca al fondo. En pantalla se muestra el promedio real.
export const puntos = (n, s) => (s + 35) / (n + 5);
const orden = (n, s, cat) => ({ todas: puntos(n, s), [cat]: puntos(n, s) });

// Dos nombres son el mismo si solo cambian mayúsculas, tildes, espacios o signos.
const ACENTOS = [[/[àáâãäå]/g, 'a'], [/[èéêë]/g, 'e'], [/[ìíîï]/g, 'i'], [/[òóôõö]/g, 'o'], [/[ùúûü]/g, 'u'], [/ñ/g, 'n'], [/ç/g, 'c']];
export const plano = t => ACENTOS.reduce((x, [r, l]) => x.replace(r, l), t.normalize('NFC').toLowerCase());
export const clave = t => plano(t).replace(/[^a-z0-9]/g, '');
const palabras = t => plano(t).split(/[^a-z0-9]+/).filter(Boolean);
// Comienzos de cada palabra, para buscar mientras se escribe (Firestore no busca texto suelto).
const comienzos = t => [...new Set(palabras(t).flatMap(p => Array.from({ length: Math.min(p.length, 20) }, (_, i) => p.slice(0, i + 1))))];

// Si dos personas califican lo mismo a la vez, a la segunda el total le quedó viejo y las reglas la rechazan: se vuelve a leer y se prueba de nuevo.
async function insistir(hacer) {
  for (let i = 0; ; i++) {
    try { return await conLimite(hacer()); }
    catch (e) { if (i === 4 || !['permission-denied', 'aborted', 'failed-precondition'].includes(e.code)) throw e; }
    await new Promise(r => setTimeout(r, 150 + Math.random() * 350 * (i + 1)));
  }
}

export function crearServicios(fs, uid) {
  const col = collection(fs, 'servicios');
  const refS = id => doc(fs, 'servicios', id);
  const refF = id => doc(fs, 'servicios_fotos', id);
  const refN = c => doc(fs, 'servicios_nombres', c);
  const refC = n => doc(fs, 'servicios_cupos', uid, 'c', String(n));
  const colR = id => collection(fs, 'servicios', id, 'resenas');
  const refR = (id, r) => doc(fs, 'servicios', id, 'resenas', r);
  const refMia = id => doc(fs, 'servicios_mias', uid, 'resenas', id);
  const refD = cual => doc(fs, 'servicios_denuncias', cual + '_' + uid);
  const fechas = d => { const x = d.data({ serverTimestamps: 'estimate' }); return { ...x, id: d.id, f: x.f ? x.f.toDate() : new Date(), ed: x.ed ? x.ed.toDate() : null }; };
  const leer = d => { const x = fechas(d); return { ...x, cat: UNIDAS[x.cat] || x.cat, prom: x.n ? x.s / x.n : null, mio: x.duenio === uid }; };
  const bytes = f => ({ portada: Bytes.fromUint8Array(f.portada), logo: Bytes.fromUint8Array(f.logo) });
  const ficha = x => ({ nombre: x.nombre, clave: clave(x.nombre), pal: comienzos(x.nombre), cat: x.cat, desc: x.desc, wa: x.wa, ig: x.ig });

  return {
    // Mejor puntuados primero, de a 10. cat = 'todas' o el código de una categoría.
    async lista(cat, desde) {
      const r = await conLimite(getDocsFromServer(query(col, orderBy('o.' + cat, 'desc'), ...(desde ? [startAfter(desde)] : []), limit(POR_PAGINA))));
      let L = r.docs.map(leer);
      const viejas = desde ? [] : Object.keys(UNIDAS).filter(k => UNIDAS[k] === cat);
      if (viejas.length) {
        const v = await conLimite(Promise.all(viejas.map(k => getDocsFromServer(query(col, orderBy('o.' + k, 'desc'), limit(50))))));
        L = [...L, ...v.flatMap(q => q.docs.map(leer))].sort((a, b) => b.o.todas - a.o.todas);
      }
      return { lista: L, sigue: r.docs.length === POR_PAGINA ? r.docs[r.docs.length - 1] : null };
    },
    async buscar(texto, cat) {
      const ps = palabras(texto);
      if (!ps.length) return [];
      const larga = ps.reduce((a, b) => (b.length > a.length ? b : a)).slice(0, 20);
      const r = await conLimite(getDocsFromServer(query(col, where('pal', 'array-contains', larga), limit(60))));
      return r.docs.map(leer).filter(x => { const suyas = palabras(x.nombre); return (cat === 'todas' || x.cat === cat) && ps.every(p => suyas.some(q => q.startsWith(p))); })
        .sort((a, b) => b.o.todas - a.o.todas);
    },
    async uno(id) { const d = await conLimite(getDoc(refS(id))); return d.exists() ? leer(d) : null; },
    // Las fotos quedan guardadas en el dispositivo: solo se vuelven a bajar si cambió la versión.
    async fotos(id, v) {
      let d = await getDocFromCache(refF(id)).catch(() => null);
      if (!d || !d.exists() || d.data().v !== v) d = await conLimite(getDoc(refF(id)));
      if (!d.exists()) return null;
      const x = d.data();
      return { portada: x.portada.toUint8Array(), logo: x.logo.toUint8Array() };
    },
    async mios() { return (await conLimite(getDocsFromServer(query(col, where('duenio', '==', uid), limit(CUPO))))).docs.map(leer); },
    async nombreLibre(nombre, id) { const d = await conLimite(getDoc(refN(clave(nombre)))); return !d.exists() || d.data().sid === id; },

    async publicar(x) {
      const n = doc(col), k = clave(x.nombre);
      await conLimite(runTransaction(fs, async t => {
        const ya = await t.get(refN(k));
        if (ya.exists()) throw Object.assign(new Error('nombre'), { code: 'nombre-repetido' });
        const cupos = await Promise.all(Array.from({ length: CUPO }, (_, i) => t.get(refC(i + 1))));
        const libre = cupos.findIndex(c => !c.exists()) + 1;
        if (!libre) throw Object.assign(new Error('cupo'), { code: 'cupo-lleno' });
        t.set(n, { ...ficha(x), duenio: uid, cupo: libre, v: 1, n: 0, s: 0, o: orden(0, 0, x.cat), d: 0, f: serverTimestamp() });
        t.set(refF(n.id), { ...bytes(x.fotos), v: 1 });
        t.set(refN(k), { sid: n.id });
        t.set(refC(libre), { sid: n.id });
      }));
      return n.id;
    },
    // x.fotos es null si no cambiaron.
    async editar(id, x) {
      const k = clave(x.nombre);
      await conLimite(runTransaction(fs, async t => {
        const [sv, nm] = [await t.get(refS(id)), await t.get(refN(k))], a = sv.data();
        if (nm.exists() && nm.data().sid !== id) throw Object.assign(new Error('nombre'), { code: 'nombre-repetido' });
        const v = a.v + (x.fotos ? 1 : 0);
        t.update(refS(id), { ...ficha(x), v, o: orden(a.n, a.s, x.cat), ed: serverTimestamp() });
        if (x.fotos) t.set(refF(id), { ...bytes(x.fotos), v });
        if (k !== a.clave) { t.delete(refN(a.clave)); t.set(refN(k), { sid: id }); }
      }));
    },
    // Lo usan el dueño y quien modera. Libera el nombre y el lugar.
    async borrar(s) {
      const b = writeBatch(fs);
      b.delete(refS(s.id)); b.delete(refF(s.id)); b.delete(refN(s.clave)); b.delete(doc(fs, 'servicios_cupos', s.duenio, 'c', String(s.cupo)));
      await conLimite(b.commit());
    },

    // ---------- reseñas: de la más nueva a la más vieja, de a 20 ----------
    async resenas(id, desde) {
      const r = await conLimite(getDocsFromServer(query(colR(id), orderBy('f', 'desc'), ...(desde ? [startAfter(desde)] : []), limit(20))));
      return { lista: r.docs.map(fechas), sigue: r.docs.length === 20 ? r.docs[r.docs.length - 1] : null };
    },
    async mia(id) {
      const m = await conLimite(getDoc(refMia(id)));
      if (!m.exists()) return null;
      const r = await conLimite(getDoc(refR(id, m.data().id)));
      return r.exists() ? fechas(r) : null;
    },
    // La reseña y el total del servicio se guardan juntos.
    async calificar(id, { p, nombre, texto }) {
      const intento = () => runTransaction(fs, async t => {
        const m = await t.get(refMia(id)), a = (await t.get(refS(id))).data();
        const vieja = m.exists() ? await t.get(refR(id, m.data().id)) : null;
        // Si quien modera borró la anterior, queda el registro privado suelto: se limpia antes de crear otra.
        if (vieja && !vieja.exists()) { t.delete(m.ref); return false; }
        const n = a.n + (vieja ? 0 : 1), s = a.s + p - (vieja ? vieja.data().p : 0);
        if (vieja) t.update(vieja.ref, { p, nombre, texto, ed: serverTimestamp() });
        else { const r = doc(colR(id)); t.set(r, { p, nombre, texto, d: 0, f: serverTimestamp() }); t.set(refMia(id), { id: r.id }); }
        t.update(refS(id), { n, s, o: orden(n, s, a.cat) });
        return true;
      });
      if (!await insistir(intento)) await insistir(intento);
    },
    async borrarResena(id, rid, mia) {
      await insistir(() => runTransaction(fs, async t => {
        const a = (await t.get(refS(id))).data(), r = await t.get(refR(id, rid));
        if (!r.exists()) return;
        const n = a.n - 1, s = a.s - r.data().p;
        t.delete(r.ref); if (mia) t.delete(refMia(id));
        t.update(refS(id), { n, s, o: orden(n, s, a.cat) });
      }));
    },
    // rid vacío = se denuncia la publicación entera.
    async denunciar(id, rid = '') {
      const ref = refD(rid || id);
      if ((await conLimite(getDoc(ref))).exists()) return false;
      const b = writeBatch(fs);
      b.set(ref, { sid: id, rid, f: serverTimestamp() });
      b.update(rid ? refR(id, rid) : refS(id), { d: increment(1) });
      await conLimite(b.commit());
      return true;
    },
    async modera() { try { return (await conLimite(getDoc(doc(fs, 'foro_moderadores', uid)))).exists(); } catch (e) { return false; } }
  };
}
