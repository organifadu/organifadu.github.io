# Dibuja los íconos de la app (un mini árbol de correlatividades sobre fondo oscuro).
import sys
from PIL import Image, ImageDraw
def icono(n, out):
    S = 4 * n
    im = Image.new('RGB', (S, S), '#0a0a0a'); d = ImageDraw.Draw(im)
    u = S / 100
    nodos = {'a': (30, 28), 'b': (70, 28), 'c': (50, 52), 'd': (30, 76), 'e': (70, 76)}
    for x, y in [('a', 'c'), ('b', 'c'), ('c', 'd'), ('c', 'e')]:
        d.line([tuple(v * u for v in nodos[x]), tuple(v * u for v in nodos[y])], fill='#3d3d3a', width=int(4 * u))
    col = {'a': '#3b7ce4', 'b': '#3b7ce4', 'c': '#d97757', 'd': '#f2f2f0', 'e': '#f2f2f0'}
    for k, (x, y) in nodos.items():
        r = 9 * u
        d.ellipse([x * u - r, y * u - r, x * u + r, y * u + r], fill=col[k])
    im.resize((n, n), Image.LANCZOS).save(out)
for n in (180, 192, 512):
    icono(n, sys.argv[1] + '/icon-%d.png' % n)
