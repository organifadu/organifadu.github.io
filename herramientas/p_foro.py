# Botón "Reseñas de cátedras" en el menú de cada carrera (foro.html está solo en la web, no en el artefacto).
# Uso: python3 p_foro.py CARPETA   (sirve antes o después de armar.py; si el botón ya está, no hace nada)
import sys,pathlib
S=pathlib.Path(sys.argv[1])
for c in ('arq','dg','di','in','tx','is','dp'):
  f=S/(c+'.html');t=f.read_text(encoding='utf-8')
  if 'foro.html' in t: print('ya estaba',f.name);continue
  a='</div>\n<div class="avs" id="avs">'
  if t.count(a)!=1: sys.exit(f'{f.name}: no encuentro dónde va el botón')
  b=f'''<a class="go" href="foro.html#{c}">
 <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" class="c"><circle class="b" cx="24" cy="26" r="15" stroke="var(--bl)"/><circle class="b" cx="46" cy="44" r="10" stroke="var(--or)" style="fill:var(--card)"/><path class="b" d="M17 23h14M17 30h9" stroke="var(--bl)" stroke-linecap="round"/></svg>
 <div><b>Reseñas de cátedras</b><span>Puntajes y opiniones</span></div>
</a>
'''
  f.write_text(t.replace(a,b+a),encoding='utf-8');print('ok',f.name)
