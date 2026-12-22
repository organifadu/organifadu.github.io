// Base de datos del foro de cátedras (Firestore). La usa foro.html a través de window.claude.use('foro').
// Cada reseña está en foro/<cátedra>/resenas/<id al azar>, sin ningún dato de la cuenta que la escribió.
// Cuál es la de cada persona se guarda aparte, en foro_mias/<cuenta>/resenas/<cátedra>, que solo lee ella (ver firestore.rules).
import {
  collection, doc, getDoc, getDocFromServer, getDocs, query, orderBy, limit, startAfter, writeBatch,
  serverTimestamp, increment, getAggregateFromServer, count, average
} from './fb.js';

export const CATEGORIAS = ['org', 'pun', 'doc', 'exp'];
const POR_PAGINA = 20;
// Sin conexión, Firestore espera para siempre: a los 12 segundos se avisa.
const conLimite = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('sin conexión'), { code: 'unavailable' })), 12000))]);

export function crearForo(fs, uid) {
  const col = cat => collection(fs, 'foro', cat, 'resenas');
  const ref = (cat, id) => doc(fs, 'foro', cat, 'resenas', id);
  const refMia = cat => doc(fs, 'foro_mias', uid, 'resenas', cat);
  const refDen = id => doc(fs, 'foro_denuncias', id + '_' + uid);
  const leer = d => { const x = d.data({ serverTimestamps: 'estimate' }); return { ...x, id: d.id, f: x.f ? x.f.toDate() : new Date(), ed: x.ed ? x.ed.toDate() : null }; };
  const promedio = async (cat, campo) => (await getAggregateFromServer(col(cat), { v: average(campo) })).data().v;

  return {
    // Cantidad de reseñas y promedio general. Se calcula en el servidor: cuesta una lectura por cátedra, tenga las reseñas que tenga.
    async resumen(cat) {
      const [n, s] = await conLimite(Promise.all([getAggregateFromServer(col(cat), { n: count() }), promedio(cat, 's')]));
      return { n: n.data().n, prom: s == null ? null : s / CATEGORIAS.length };
    },
    // Promedio de cada categoría por separado.
    async categorias(cat) {
      const v = await conLimite(Promise.all(CATEGORIAS.map(c => promedio(cat, c))));
      return Object.fromEntries(CATEGORIAS.map((c, i) => [c, v[i]]));
    },
    // De la más reciente a la más antigua, de a 20.
    async pagina(cat, desde) {
      const q = desde ? query(col(cat), orderBy('f', 'desc'), startAfter(desde), limit(POR_PAGINA)) : query(col(cat), orderBy('f', 'desc'), limit(POR_PAGINA));
      const r = await conLimite(getDocs(q));
      return { lista: r.docs.map(leer), sigue: r.docs.length === POR_PAGINA ? r.docs[r.docs.length - 1] : null };
    },
    async mia(cat) {
      const m = await conLimite(getDoc(refMia(cat)));
      if (!m.exists()) return null;
      const r = await conLimite(getDoc(ref(cat, m.data().id)));
      return r.exists() ? leer(r) : null;
    },
    async guardar(cat, { nombre, titulo, texto, ...p }) {
      const datos = { nombre, titulo, texto, s: 0 };
      CATEGORIAS.forEach(c => { datos[c] = p[c]; datos.s += p[c]; });
      const m = await conLimite(getDocFromServer(refMia(cat))), vieja = m.exists() ? await conLimite(getDocFromServer(ref(cat, m.data().id))) : null;
      const b = writeBatch(fs);
      if (vieja && vieja.exists()) b.update(vieja.ref, { ...datos, ed: serverTimestamp() });
      else {
        // Si quien modera borró la anterior, queda el registro privado suelto: se limpia antes de crear otra.
        if (vieja) { const l = writeBatch(fs); l.delete(m.ref); await conLimite(l.commit()); }
        const n = doc(col(cat));
        b.set(n, { ...datos, d: 0, f: serverTimestamp() });
        b.set(refMia(cat), { id: n.id });
      }
      await conLimite(b.commit());
    },
    async borrar(cat, id) {
      const b = writeBatch(fs);
      b.delete(ref(cat, id)); b.delete(refMia(cat));
      await conLimite(b.commit());
    },
    async denunciar(cat, id) {
      const ya = await conLimite(getDoc(refDen(id)));
      if (ya.exists()) return false;
      const b = writeBatch(fs);
      b.set(refDen(id), { cat, rid: id, f: serverTimestamp() });
      b.update(ref(cat, id), { d: increment(1) });
      await conLimite(b.commit());
      return true;
    },
    async modera() { try { return (await conLimite(getDoc(doc(fs, 'foro_moderadores', uid)))).exists(); } catch (e) { return false; } },
    async quitar(cat, id) { const b = writeBatch(fs); b.delete(ref(cat, id)); await conLimite(b.commit()); }
  };
}
