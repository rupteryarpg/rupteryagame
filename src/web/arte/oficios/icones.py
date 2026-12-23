# Ícones dos materiais novos dos ofícios, remodelados de ícones do próprio jogo (mesmo pixel, mesma moldura):
#   Aço Estelar   <- Ferro Ritual (3,12): placa azul-aço com a runa em ciano;
#   Selo Arcano   <- Ferro Ritual (3,12): placa dourada com a runa roxa;
#   Núcleo de Ruptura <- Cristais do Norte (4,13): cristais virados para violeta.
# Uso: python3 -I arte/oficios/icones.py <atlas.webp de entrada> <atlas.webp de saída>
# Grava nas casas livres (8,30), (9,30) e (10,30) do atlas de itens (armory.js, base.src).
import sys, colorsys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
a = Image.open(src).convert('RGBA')

def cell(x, y):
    return a.crop((x*32, y*32, x*32+32, y*32+32))

def remap(img, fn):
    out = img.copy(); px = out.load()
    for y in range(32):
        for x in range(32):
            r, g, b, al = px[x, y]
            if al == 0: continue
            h, s, v = colorsys.rgb_to_hsv(r/255, g/255, b/255)
            r2, g2, b2 = fn(h, s, v, r, g, b)
            px[x, y] = (max(0, min(255, int(r2))), max(0, min(255, int(g2))), max(0, min(255, int(b2))), al)
    return out

def aco(h, s, v, r, g, b):
    if s > .35 and (h < .08 or h > .9):          # runa vermelha -> ciano claro
        rr, gg, bb = colorsys.hsv_to_rgb(.52, .55, min(1, v*1.35))
        return rr*255, gg*255, bb*255
    return r*.78, g*.92, min(255, b*1.32+10)     # corpo cinza -> azul-aço

def selo(h, s, v, r, g, b):
    if s > .35 and (h < .08 or h > .9):          # runa -> roxo arcano
        rr, gg, bb = colorsys.hsv_to_rgb(.78, .7, min(1, v*1.25))
        return rr*255, gg*255, bb*255
    return min(255, r*1.45+12), min(255, g*1.15+6), b*.55   # corpo -> bronze dourado

def nucleo(h, s, v, r, g, b):
    rr, gg, bb = colorsys.hsv_to_rgb((h+.26) % 1, min(1, s*1.15), v)   # ciano -> violeta
    return rr*255, gg*255, bb*255

for (x, y), img in {(8, 30): remap(cell(3, 12), aco), (9, 30): remap(cell(3, 12), selo), (10, 30): remap(cell(4, 13), nucleo)}.items():
    a.paste(img, (x*32, y*32))
a.save(dst, 'WEBP', lossless=True, method=6)
