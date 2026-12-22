# Arma las páginas publicadas a partir de las del artefacto de Claude.
# Uso: python3 herramientas/armar.py CARPETA_CON_LOS_HTML_DEL_ARTEFACTO
# A cada página le agrega: cuenta.js (antes que todo), el manifest y los íconos, y boot.js al final.
import pathlib, re, sys
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent
CABEZA = ('<script src="cuenta.js"></script>'
          '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png?v=2">'
          '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">'
          '<meta name="apple-mobile-web-app-title" content="Organifadu"><meta name="apple-mobile-web-app-status-bar-style" content="black">'
          '<meta name="theme-color" content="#0a0a0a">\n')
PIE = '<script type="module" src="boot.js"></script>\n'
for f in sorted(src.glob('*.html')):
    t = f.read_text(encoding='utf-8')
    if 'cuenta.js' in t:
        sys.exit(f'{f.name} ya está armada: pasá las páginas originales del artefacto')
    if t.count('<head>') != 1 or t.count('</body>') != 1:
        sys.exit(f'{f.name}: no encuentro <head> o </body>')
    # Fuera de Claude, en el iPhone, la transición del navegador (View Transitions) dejaba quieta la página
    # que sale y la nueva le pasaba por encima. Se usa siempre la animación propia de la app: la vieja sale
    # a la izquierda y la nueva entra desde la derecha (al volver, al revés).
    for a, b in (("@view-transition{navigation:auto}", ""),
                 ("window.__VT='onpagereveal' in window&&!!(window.CSS&&CSS.supports('view-transition-name: a'));", "window.__VT=false;")):
        if a in t: t = t.replace(a, b)
        elif '__VT' in t: sys.exit(f'{f.name}: cambió el código de las transiciones, revisar armar.py')
    # Deslizamientos cortos con fundido, como en el contador de gastos: la pantalla se corre
    # unos 36 px mientras aparece o desaparece, así no se ven los bordes rectos de cada página.
    for a2, b2 in (("translateX(-110%)", "translateX(-36px)"), ("translateX(110%)", "translateX(36px)"),
                   ("translateX(70%)", "translateX(36px)"), ("translateX(-70%)", "translateX(-36px)"),
                   ("${dir*110}%", "${dir*36}px"), ("${-dir*110}%", "${-dir*36}px"),
                   ("${dir>0?-110:110}%", "${dir>0?-36:36}px"), ("${dir>0?110:-110}%", "${dir>0?36:-36}px")):
        t = t.replace(a2, b2)
    # La pantalla de carga de cuenta.js espera a que termine la sincronización, y para que sea corta
    # los documentos de la cuenta se piden todos juntos en vez de uno por uno.
    a = "REF=ref;Object.keys(tm).forEach(push);"
    if t.count(a) != 1: sys.exit(f'{f.name}: cambió el código de la sincronización, revisar armar.py')
    t = t.replace(a, a + "if(window.__sincro)__sincro(ch);")
    a = "for(const k of Object.keys(KS)){const sn=await ref(k).get(),"
    if a in t: t = t.replace(a, "const GT={};Object.keys(KS).forEach(k=>{GT[k]=ref(k).get();GT[k].catch(()=>{})});for(const k of Object.keys(KS)){const sn=await GT[k],")
    t = t.replace('<head>', '<head>\n' + CABEZA, 1)
    t = t.replace('</body>', PIE + '</body>', 1)
    (dst / f.name).write_text(t, encoding='utf-8')
    print('ok', f.name)
