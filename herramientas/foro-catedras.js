// Arma foro/<carrera>.json: niveles, materias, turnos y cátedras del foro de reseñas.
// Uso: node herramientas/foro-catedras.js CARPETA_HORARIOS AÑO [--confirmar]
//   CARPETA_HORARIOS tiene arq.json, dg.json, etc. Los niveles salen de los mapas de este repositorio.
//
// Las reseñas cuelgan del id de la cátedra, no de su nombre. Al correrlo con los horarios de un año nuevo:
// - si el nombre cambió pero comparte apellido (Amette -> Ex Amette / Pérez), la cátedra conserva su id y sus reseñas;
// - si no se puede saber (una cátedra desapareció y hay otra nueva en la misma materia), no escribe nada y lista los casos.
//   Las que cambiaron de nombre se anotan en herramientas/foro-renombres.json como {"id de siempre": "nombre nuevo"}.
//   Cuando lo que queda en la lista está bien (cátedras que cerraron y cátedras nuevas), se corre con --confirmar.
// Una cátedra que ya no se dicta queda con x:1: no se muestra, pero su id sigue reservado por si vuelve.
const fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..');
const [dir, anio] = process.argv.slice(2), confirmar = process.argv.includes('--confirmar');
if (!dir || !/^\d{4}$/.test(anio || '')) { console.error('Uso: node herramientas/foro-catedras.js CARPETA_HORARIOS AÑO [--confirmar]'); process.exit(1); }

const CARRERAS = { arq: 'Arquitectura', dg: 'Diseño Gráfico', di: 'Diseño Industrial', in: 'Diseño de Indumentaria', tx: 'Diseño Textil', is: 'Diseño de Imagen y Sonido', dp: 'Diseño del Paisaje' };
const TURNOS = ['m', 't', 'tn', 'n', 'online'];
const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = s => plano(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
const leer = (f, si) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : si;
const renombres = leer(path.join(__dirname, 'foro-renombres.json'), {});

// Apellidos (o nombre propio del taller) de una cátedra, sin las palabras que cambian de un año a otro.
const VACIAS = new Set('ex adj adjunto adjuntos adjunta a c ac cargo sac sec academica taller catedra titular de del la las los y e arq dr dra fadu modalidad online'.split(' '));
const palabras = s => plano(s).replace(/\bex(?=[A-Z])/g, 'ex ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(p => p && !VACIAS.has(p));
const separar = s => s.replace(/\bEx(?=[A-Z])/g, 'Ex ');
const principal = s => { const p = palabras(separar(s).replace(/\(.*$/, '')); return p.length ? p : palabras(separar(s)); };
// Parecido entre dos nombres: 0 = distintas; 1 = una contiene a la otra. Solo se comparan los titulares, salvo que estén entre paréntesis (Ex ...).
const parecido = (a, b) => {
  const c = (x, y) => { const Y = new Set(y); return x.filter(p => Y.has(p)).length / Math.min(new Set(x).size, Y.size); };
  const A = principal(a), B = principal(b);
  return Math.max(c(A, B), 0.9 * c(A, palabras(separar(b))), 0.9 * c(palabras(separar(a)), B));
};
const limpio = s => { let t = s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim(); if ((t.match(/\)/g) || []).length > (t.match(/\(/g) || []).length) t = t.replace(/\)$/, ''); return t; };

// Lo que se ve en la app: solo el nombre, sin adjuntos, a cargo ni aclaraciones. En los datos queda el nombre completo (n), que sirve para reconocerla al año siguiente.
const corto = s => {
  const t = separar(s).replace(/\(.*$/, '').replace(/^\s*a\/c\s+/i, '').replace(/\s+a\s?\/\s?c\b.*$/i, '').replace(/[\s\/,-]*\b(adj\.|adjunt[oa]s?\b).*$/i, '')
    .replace(/\s*\/\s*/g, ' / ').replace(/\s+/g, ' ').trim();
  return t || s;
};

function niveles(c) {
  const h = fs.readFileSync(path.join(raiz, (c === 'arq' ? '' : c + '-') + 'mapa.html'), 'utf8');
  const entre = (a, b) => { const i = h.indexOf(a); if (i < 0) throw Error(c + ': no encuentro ' + a); return h.slice(i, h.indexOf(b, i) + b.length); };
  return new Function(entre('const Y=[', '];') + entre('const C5=[', '];') + entre('const M=[', '\n];') + 'return {Y,M:M.map(m=>({id:m.id,y:m.y}))}')();
}

const dudas = [], juntas = [], repetidas = [], salida = {};
let nuevas = 0, siguen = 0, cambian = 0, cerradas = 0;
for (const c of Object.keys(CARRERAS)) {
  const H = leer(path.join(dir, c + '.json')), viejo = leer(path.join(raiz, 'foro', c + '.json'), { cat: {} });
  const { Y, M } = niveles(c), niv = Y.map(([y, n]) => ({ y, n, m: [] })), de = y => niv.find(n => n.y === y);
  const opciones = {};   // materia -> [{catedra, turno, sede}]
  const materia = (y, id, n, ops, sub) => {
    ops = ops.filter(o => o.catedra && !/^a designar$/i.test(o.catedra));
    if (!ops.length) return;
    const N = de(y); if (!N.m.some(m => m[0] === id)) N.m.push(sub ? [id, n, sub] : [id, n]);
    (opciones[id] = opciones[id] || []).push(...ops);
  };
  for (const { id, y } of M) {
    const m = H.materias[id]; if (!m) continue;
    // Los casilleros de electivas agrupan varias materias: cada una va por separado.
    const grupos = new Map(); m.opciones.forEach(o => { const k = o.materia || ''; grupos.set(k, [...(grupos.get(k) || []), o]); });
    grupos.forEach((ops, k) => k ? materia(y, 'e-' + slug(k), k, ops, 'Electiva') : materia(y, id, m.nombre, ops));
  }
  const op = Object.entries(H.optativas || {}).filter(([, m]) => m.aprobada_2027 !== false).map(([id, m]) => ['o-' + slug(id), m.nombre, m.opciones || []]);
  (H.optativas_nuevas_2027 || []).forEach(m => op.push(['o-' + slug(m.nombre), m.nombre, m.opciones || (m.horario_2026_en_otra_carrera || {}).opciones || []]));
  op.sort((a, b) => a[1].localeCompare(b[1], 'es')).forEach(([id, n, ops]) => materia('O', id, n, ops));

  const cat = {}, usados = new Set(Object.keys(viejo.cat));
  for (const id in opciones) {
    const comun = id === 'ICP1' || id === 'ICP2', pre = (comun ? 'cbc' : c) + '-' + slug(id);   // ICP es la misma cátedra para todas las carreras
    for (const t of TURNOS) {
      const hoy = [];
      opciones[id].filter(o => o.turno === t).forEach(o => {
        const n = limpio(o.catedra), ya = hoy.find(h => h.s === o.sede && parecido(h.n, n) === 1);
        if (!ya) hoy.push({ n, s: o.sede }); else if (ya.n !== n) { juntas.push(`${c} ${id} ${t}: "${ya.n}" = "${n}"`); if (n.length > ya.n.length) ya.n = n; }
      });
      const antes = Object.entries(viejo.cat).filter(([, v]) => v.m === id && v.t === t);
      const pares = [];
      hoy.forEach(h => antes.forEach(([k, v]) => { const p = renombres[k] ? (limpio(renombres[k]) === h.n ? 9 : 0) : v.n === h.n ? 5 : parecido(v.n, h.n) - (v.x ? 0.1 : 0); if (p >= 0.5) pares.push([p, h, k]); }));
      pares.sort((a, b) => b[0] - a[0]).forEach(([, h, k]) => { if (!h.id && !cat[k]) { h.id = k; cat[k] = 0; } });
      const sinPar = antes.filter(([k, v]) => !(k in cat) && !v.x), sinId = hoy.filter(h => !h.id);
      if (sinPar.length && Object.keys(viejo.cat).length) dudas.push(`${CARRERAS[c]} · ${id} · turno ${t}\n   ya no están: ${sinPar.map(([k, v]) => `${v.n} [${k}]`).join(', ')}\n   nuevas: ${sinId.map(h => h.n).join(', ') || 'ninguna'}`);
      hoy.forEach(h => {
        if (!h.id) { let k = `${pre}-${t}-${slug(principal(h.n).slice(0, 3).join(' '))}`, i = 2; const b = k; while (usados.has(k) || k in cat) k = `${b}-${i++}`; h.id = k; nuevas++; }
        else if (viejo.cat[h.id].n !== h.n) cambian++; else siguen++;
        const v = viejo.cat[h.id], an = v ? [...(v.an || []), ...(v.n !== h.n ? [v.n] : [])].filter(x => x !== h.n) : [];
        cat[h.id] = { m: id, t, n: h.n, ...(h.s ? { s: h.s } : {}), ...(an.length ? { an } : {}) };
      });
    }
  }
  // Dos con el mismo nombre corto en la misma materia y turno: se distinguen por la sede o, si no, con el nombre completo.
  const vivas = Object.values(cat), igual = (a, b) => a !== b && a.m === b.m && a.t === b.t && corto(a.n) === corto(b.n);
  vivas.forEach(v => {
    const o = vivas.filter(w => igual(v, w)), k = !o.length ? corto(v.n) : v.s && o.every(w => w.s !== v.s) ? `${corto(v.n)} (${v.s})` : v.n;
    if (o.length) repetidas.push(`${c} ${v.m} ${v.t}: ${k}`);
    if (k !== v.n) v.c = k;
  });
  for (const k in viejo.cat) if (!cat[k]) { if (!viejo.cat[k].x) cerradas++; cat[k] = { ...viejo.cat[k], x: 1 }; }
  salida[c] = { carrera: CARRERAS[c], anio: +anio, niv: niv.filter(n => n.m.length), cat };
}
if (juntas.length) console.log('Escritas distinto, tomadas como la misma cátedra:\n ' + juntas.join('\n ') + '\n');
if (repetidas.length) console.log('Con el mismo nombre en la misma materia y turno:\n ' + repetidas.join('\n ') + '\n');
console.log(`${siguen} siguen igual, ${cambian} cambiaron de nombre, ${nuevas} nuevas, ${cerradas} ya no se dictan`);
if (dudas.length && !confirmar) { console.log('\nRevisar antes de guardar (¿cerró o cambió de nombre?):\n\n' + dudas.join('\n')); console.log('\nNo se guardó nada.'); process.exit(2); }
for (const c in salida) fs.writeFileSync(path.join(raiz, 'foro', c + '.json'), JSON.stringify(salida[c]) + '\n');
console.log('Guardado en foro/');
