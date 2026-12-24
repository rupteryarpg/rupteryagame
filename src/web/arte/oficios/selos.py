# Selos de encantamento por raridade (pedido do dono, 23/12/2026: "selos comuns incomuns epicos e devemos ter o lendario").
# Remodelados do Selo Arcano (9,30), que vira o Épico: o corpo de metal e a runa mudam de cor pela raridade, a mesma rampa do
# fundo das raridades do jogo. Grava em (11,30), (0,31), (1,31) e (2,31) do atlas de itens, que ganha uma linha.
# O atlas fica embutido em armory.js (base.src) e armory.css (.kt-icon): os dois são trocados juntos.
# Uso: python3 -I arte/oficios/selos.py   (na pasta src/web)
import re, base64, io, colorsys
from PIL import Image
JS, CSS = 'armory.js', 'armory.css'
s = open(JS, encoding='utf8').read(); c = open(CSS, encoding='utf8').read()
pa = re.compile(r"(base\.src='data:image/webp;base64,)([A-Za-z0-9+/=]+)(')"); pc = re.compile(r"(\.kt-icon\{[^}]*?url\(data:image/webp;base64,)([A-Za-z0-9+/=]+)(\))")
a = Image.open(io.BytesIO(base64.b64decode(pa.search(s).group(2)))).convert('RGBA')
if a.height < 32*32:
    n = Image.new('RGBA', (a.width, 32*32), (0, 0, 0, 0)); n.paste(a, (0, 0)); a = n
selo = a.crop((9*32, 30*32, 10*32, 31*32))
# (matiz da runa, saturação da runa, tom do corpo: multiplicadores r,g,b)
TONS = {'comum': (None, 0, (1.0, 1.0, 1.05)), 'incomum': (.33, .7, (.82, 1.0, .82)), 'raro': (.6, .75, (.78, .9, 1.22)), 'lendario': (.1, .9, (1.25, 1.0, .55))}
def tinge(tom):
    h0, s0, (kr, kg, kb) = tom; o = selo.copy(); px = o.load()
    for y in range(32):
        for x in range(32):
            r, g, b, al = px[x, y]
            if al == 0: continue
            h, sa, v = colorsys.rgb_to_hsv(r/255, g/255, b/255)
            if sa > .3 and .65 < h < .9:  # runa roxa
                if h0 is None: rr, gg, bb = colorsys.hsv_to_rgb(0, 0, min(1, v*1.1))
                else: rr, gg, bb = colorsys.hsv_to_rgb(h0, s0, min(1, v*1.2))
                px[x, y] = (int(rr*255), int(gg*255), int(bb*255), al)
            else:  # corpo de bronze: o Comum vira ferro, os outros puxam para a cor da raridade
                if h0 is None: l = int(.3*r+.59*g+.11*b); r, g, b = l, l, int(l*1.05)
                px[x, y] = (min(255, int(r*kr)), min(255, int(g*kg)), min(255, int(b*kb)), al)
    return o
for (x, y), k in {(11, 30): 'comum', (0, 31): 'incomum', (1, 31): 'raro', (2, 31): 'lendario'}.items():
    a.paste(tinge(TONS[k]), (x*32, y*32))
buf = io.BytesIO(); a.save(buf, 'WEBP', lossless=True, method=6); novo = base64.b64encode(buf.getvalue()).decode()
s = pa.sub(lambda m: m.group(1)+novo+m.group(3), s, 1); c = pc.sub(lambda m: m.group(1)+novo+m.group(3), c, 1)
open(JS, 'w', encoding='utf8').write(s); open(CSS, 'w', encoding='utf8').write(c)
a.crop((8*32, 30*32, 12*32, 32*32)).resize((512, 256), Image.NEAREST).save('/tmp/arte/selos.png') if __import__('os').path.isdir('/tmp/arte') else None
print('ok', a.size)
