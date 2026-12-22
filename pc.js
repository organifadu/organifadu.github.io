// Versión para computadora: la flecha de volver, el zoom del mapa con mouse y teclado, y el gráfico siempre abierto.
// Lo carga cuenta.js solo si hay mouse o touchpad; los estilos están en pc.css.
(() => {
  const H = document.documentElement, B = document.body, pc = window.__pc, $ = id => document.getElementById(id);
  const pag = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '');
  const esMapa = /(^|-)mapa$/.test(pag), esPlan = /(^|-)plan$/.test(pag), esInicio = pag === 'index', esCarrera = /^(arq|dg|di|in|tx|is|dp)$/.test(pag);
  H.classList.add(...(esMapa ? ['mapa'] : esPlan ? ['plan'] : esInicio ? ['menus', 'inicio'] : esCarrera ? ['menus', 'carrera'] : [pag === 'actualizacion' ? 'actualizar' : pag]));

  /* ---------- flecha para volver ---------- */
  // Hace lo mismo que deslizar desde el borde izquierdo en el teléfono. Donde la pantalla ya tiene su "‹ Volver",
  // la flecha usa ese mismo botón (y su nombre), así vuelve al mismo lugar y con la misma animación.
  const propio = () => [...document.querySelectorAll('.vol,.back2.tl')].find(x => x.isConnected);
  const casa = () => window.__home || 'index.html';
  let saliendo = false;
  function salir() {
    if (saliendo) return; saliendo = true;
    const m = document.querySelector('main') || B;
    try { sessionStorage.setItem('arq-back', '1'); } catch (e) {}
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      m.style.transition = 'transform .24s cubic-bezier(.4,0,1,1),opacity .24s'; m.style.transform = 'translateX(36px)'; m.style.opacity = '0';
    }
    setTimeout(() => location.replace(casa()), 110);
  }
  function volver() {
    if (window.__mapa && window.__mapa.volver()) return;
    const b = propio();
    if (b) b.click(); else salir();
  }
  if (!esInicio && pag !== 'actualizacion') {
    const v = document.createElement('button');
    v.id = 'pcv'; v.type = 'button';
    v.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="M12 5l-7 7 7 7"/></svg><span></span>';
    v.onclick = volver;
    B.appendChild(v);
    const t = v.querySelector('span');
    const nombre = () => {
      const b = propio(), n = b ? b.textContent.replace(/^\s*‹\s*/, '').trim() : esCarrera ? 'Carreras' : 'Menú';
      if (t.textContent !== n) { t.textContent = n; v.setAttribute('aria-label', 'Volver a ' + n); }
    };
    nombre();
    const m = document.querySelector('main');
    if (m) new MutationObserver(nombre).observe(m, { childList: true, subtree: true });
  }

  /* ---------- mapa ---------- */
  if (esMapa && window.__mapa) {
    const gw = $('gw'), M = window.__mapa;
    const z = document.createElement('div');
    z.id = 'pcz'; z.className = 'bbar';
    z.innerHTML = '<button type="button" data-z="menos" aria-label="Alejar" title="Alejar">−</button><button type="button" data-z="todo" aria-label="Ver el mapa entero" title="Ver el mapa entero"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><button type="button" data-z="mas" aria-label="Acercar" title="Acercar">+</button>';
    B.appendChild(z);
    // acercamiento en varios cuadros, para que no salte
    const suave = k => { let n = 8; const p = Math.pow(k, 1 / n), f = () => { M.zoom(p); if (--n) requestAnimationFrame(f); }; f(); };
    const hacer = q => q === 'todo' ? M.entero() : suave(q === 'mas' ? 1.3 : 1 / 1.3);
    z.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) hacer(b.dataset.z); });
    [['unb', 'Deshacer'], ['reb', 'Rehacer'], ['mnb', 'Menú'], ['syb', 'Sincronizar con el plan']].forEach(([i, t]) => { if ($(i)) $(i).title = t; });

    // con el mapa ampliado, se arrastra con el mouse desde cualquier lugar vacío
    const mide = () => gw.classList.toggle('mueve', pc.on && (gw.scrollWidth > gw.clientWidth + 2 || gw.scrollHeight > gw.clientHeight + 2));
    new ResizeObserver(mide).observe($('gz')); addEventListener('resize', mide);
    let a = null, corrio = false;
    gw.addEventListener('pointerdown', e => {
      corrio = false;
      if (!pc.on || e.pointerType !== 'mouse' || e.button || window.__TUT || !gw.classList.contains('mueve') || e.target.closest('.nd,.pill,.opadd')) return;
      a = { x: e.clientX, y: e.clientY, l: gw.scrollLeft, t: gw.scrollTop };
    });
    addEventListener('pointermove', e => {
      if (!a) return;
      const dx = e.clientX - a.x, dy = e.clientY - a.y;
      if (!corrio && Math.hypot(dx, dy) < 5) return;
      corrio = true; gw.classList.add('lleva'); gw.scrollLeft = a.l - dx; gw.scrollTop = a.t - dy;
    });
    ['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, () => { a = null; gw.classList.remove('lleva'); }));
    // soltar después de arrastrar no cuenta como clic
    gw.addEventListener('click', e => { if (corrio) { corrio = false; e.stopPropagation(); e.preventDefault(); } }, true);

    // alrededor del mapa también es "afuera": un clic ahí suelta la materia seleccionada
    gw.addEventListener('click', e => { if (pc.on && !window.__TUT && !e.target.closest('#g')) M.volver(); });

    // la ficha y el menú son paneles: un clic afuera los cierra
    $('fc').addEventListener('click', e => { if (pc.on && e.target === $('fc')) M.volver(); });
    document.addEventListener('click', e => {
      if (pc.on && B.classList.contains('menu') && !e.target.closest('header.band,#cfm,#mnb')) { e.stopPropagation(); e.preventDefault(); M.volver(); }
    }, true);
    addEventListener('keydown', e => {
      if (!pc.on || window.__TUT || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea')) return;
      if (e.key === '+' || e.key === '=') hacer('mas'); else if (e.key === '-') hacer('menos'); else if (e.key === '0') hacer('todo');
      else if (e.key === 'Escape' && $('fc').hidden && !B.classList.contains('menu')) M.volver();
    });
    $('lg').tabIndex = pc.on ? -1 : 0;
    if (pc.on) M.entero();
  }

  /* ---------- plan: el gráfico, siempre abierto al costado ---------- */
  // Se dibuja con la misma función de la app (__grafico, en plan.html), a la medida del panel.
  if (esPlan && $('dock')) {
    const dock = $('dock');
    let puesto = null;
    const dibuja = forzar => {
      const lc = dock.firstElementChild;
      if (!pc.on || !lc || !window.__grafico || (lc === puesto && !forzar)) return;
      const d = document.createElement('div');
      lc.classList.add('open');
      if (!lc.querySelector('.pcg')) lc.innerHTML = '<div class="pch"></div><div class="pcg"></div>';
      const g = lc.querySelector('.pcg'), arma = () => {
        d.innerHTML = window.__grafico(Math.max(300, g.clientWidth), Math.max(200, g.clientHeight));
      };
      arma();
      const s = d.querySelector('.chc svg'), cab = lc.querySelector('.pch');
      if (!s) return;
      cab.replaceChildren(...[d.querySelector('.lnl') || d.querySelector('.chn'), d.querySelector('.chm')].filter(Boolean));
      arma();   // el encabezado ya ocupa su lugar: ahora sí se sabe cuánto queda para el dibujo
      g.replaceChildren(d.querySelector('.chc svg'));
      puesto = lc;
    };
    new MutationObserver(() => dibuja()).observe(dock, { childList: true });
    let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => {
      if (pc.on) dibuja(true); else if (puesto) { puesto = null; window.__redibuja(); }
    }, 120); });
    dibuja();
  }

  /* ---------- plan: flechas del teclado para pasar de año ---------- */
  if (esPlan) addEventListener('keydown', e => {
    if (!pc.on || !/^Arrow(Left|Right)$/.test(e.key) || e.target.closest('input,select,textarea') || document.querySelector('#sh.open,#cbg.open,#fsg')) return;
    const L = [...document.querySelectorAll('.ydots i')], i = L.findIndex(x => x.classList.contains('on')), n = L[i + (e.key === 'ArrowRight' ? 1 : -1)];
    if (i >= 0 && n) { e.preventDefault(); n.click(); }
  });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !pc.on) return;
    if (document.querySelector('#sh.open')) { const x = $('shx'); if (x) x.click(); return; }
    if (document.querySelector('#cbg.open')) { const x = document.querySelector('[data-csmall]'); if (x) x.click(); }
  });
})();
