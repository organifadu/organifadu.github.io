# Botón "Servicios" en el menú de cada carrera (servicios.html está solo en la web, no en el artefacto).
# Uso, después de p_foro.py: python3 p_servicios.py CARPETA   (sirve antes o después de armar.py; si el botón ya está, no hace nada)
import sys,pathlib
S=pathlib.Path(sys.argv[1])
for c in ('arq','dg','di','in','tx','is','dp'):
  f=S/(c+'.html');t=f.read_text(encoding='utf-8')
  if 'servicios.html' in t: print('ya estaba',f.name);continue
  a='</div>\n<div class="avs" id="avs">'
  if t.count(a)!=1: sys.exit(f'{f.name}: no encuentro dónde va el botón')
  b=f'''<a class="go" href="servicios.html#{c}">
 <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" class="c"><circle class="b" cx="15" cy="18" r="8" stroke="var(--or)"/><path class="b" d="M31 18h24" stroke="var(--mut)" stroke-linecap="round"/><rect class="b" x="7" y="33" width="50" height="24" rx="8" stroke="var(--bl)"/></svg>
 <div><b>Servicios</b><span>Corte láser, 3D, apoyo y más</span></div>
</a>
'''
  f.write_text(t.replace(a,b+a),encoding='utf-8');print('ok',f.name)
