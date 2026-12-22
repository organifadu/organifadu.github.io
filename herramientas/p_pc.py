# Versión para computadora: deja el mapa listo para que pc.js lo maneje (entero en pantalla, zoom con la rueda, flecha de volver).
# Uso, después de armar.py: python3 herramientas/p_pc.py .   (si ya está puesto, no hace nada)
# El resto de la versión para computadora está en pc.css y pc.js, que carga cuenta.js: no toca las demás páginas.
import sys, pathlib
S = pathlib.Path(sys.argv[1])
CAMBIOS = (
    # zoom mínimo: en computadora entra el mapa entero, a lo ancho y a lo alto (y puede crecer en pantallas grandes)
    ("const zMin=()=>Math.max(.25,Math.min(1,(gw.clientWidth-2)/W0));",
     "const PCM=()=>!!(window.__pc&&window.__pc.on);let ENT=true;\n"
     "const zMin=()=>PCM()?Math.max(.25,Math.min(1.5,(gw.clientWidth-22)/W0,(gw.clientHeight-26)/H0)):Math.max(.25,Math.min(1,(gw.clientWidth-2)/W0));"),
    ("Z=Math.max(zMin(),Math.min(2,+nz.toFixed(3)));",
     "Z=Math.max(zMin(),Math.min(PCM()?2.5:2,+nz.toFixed(3)));ENT=Z<=zMin()+.002;"),
    # la rueda del mouse acerca y aleja; el deslizamiento de dos dedos del touchpad sigue moviendo el mapa
    ("if(e.ctrlKey){e.preventDefault();setZ(Z*Math.exp(-e.deltaY/200),e.clientX,e.clientY)}",
     "if(e.ctrlKey){e.preventDefault();setZ(Z*Math.exp(-e.deltaY/200),e.clientX,e.clientY)}"
     "else if(PCM()&&!e.deltaX&&(e.deltaMode||Math.abs(e.deltaY)>=50)){e.preventDefault();setZ(Z*Math.exp(-Math.sign(e.deltaY)*.18),e.clientX,e.clientY)}"),
    # al cambiar el tamaño de la ventana, si se veía entero se sigue viendo entero
    ("setZ(Math.max(Z,zMin()))", "setZ(PCM()&&ENT?zMin():Math.max(Z,zMin()))"),
    ("setZ(Z===1?Math.min(1,Math.max(zMin(),(gw.clientHeight-70)/H0)):Z)",
     "setZ(PCM()?zMin():Z===1?Math.min(1,Math.max(zMin(),(gw.clientHeight-70)/H0)):Z)"),
    # tutorial: en computadora la columna del CBC entra justa a lo alto, así que va centrada
    ("await zoomFit(col,.42,.62,innerHeight*.44,850,innerWidth*.3);", "await zoomFit(col,.42,.62,innerHeight*(PCM()?.5:.44),850,innerWidth*.3);"),
    ("\nfsOn(true);",
     "\n// Para pc.js: acercar, ver entero y volver un paso (ficha, menú o materia seleccionada).\n"
     "window.__mapa={zoom:k=>setZ(Z*k),entero:()=>setZ(zMin()),volver:()=>{if(!FC.hidden){closeF();return true}"
     "if(document.body.classList.contains('menu')){document.body.classList.remove('menu');return true}"
     "if(!window.__TUT&&svg.classList.contains('hs')){unsel();return true}return false}};\nfsOn(true);"),
)
# El plan: para que pc.js dibuje el gráfico a la medida del panel de al lado (el de la lista o el del plan abierto).
PLAN_A = "\nfunction plans(){$('plans').innerHTML=''}"
PLAN_B = ("\n// Para pc.js: el mismo gráfico, del tamaño que se le pida.\n"
          "window.__grafico=(w,h)=>{FS={w,h};try{return OPEN<0?LINF?chartPlans(LINF):'':chartPlans(P.plans.map((_,i)=>planInfo(i)),P.pi)}finally{FS=null}};"
          "window.__redibuja=()=>{$('dock').innerHTML='';all()};")
for f in sorted(S.glob('*plan.html')):
    t = f.read_text(encoding='utf-8')
    if 'window.__grafico=' in t: print('ya estaba', f.name); continue
    if t.count(PLAN_A) != 1: sys.exit(f'{f.name}: cambió el código del plan, revisar p_pc.py')
    f.write_text(t.replace(PLAN_A, PLAN_B + PLAN_A), encoding='utf-8'); print('ok', f.name)
for f in sorted(S.glob('*mapa.html')):
    t = f.read_text(encoding='utf-8')
    if 'window.__mapa=' in t: print('ya estaba', f.name); continue
    for a, b in CAMBIOS:
        if t.count(a) != 1: sys.exit(f'{f.name}: cambió el código del mapa, revisar p_pc.py: {a[:50]}')
        t = t.replace(a, b)
    f.write_text(t, encoding='utf-8'); print('ok', f.name)
