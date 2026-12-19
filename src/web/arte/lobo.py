"""Folhas da forma humana do Lobisomem jogável, montadas a partir da arte do monstro (sprites-packs.js → w_wolf).
O pacote só tem o humano parado e a transformação. Aqui saem: parado, andar (pernas em tesoura a partir da pose
parada), soco (primeiros quadros da transformação), dano e queda. Uso: python3 -I arte/lobo.py sprites-lobo.js [folha.png]"""
import re, base64, io, sys, json
from pathlib import Path
from PIL import Image
RAIZ = Path(__file__).resolve().parent.parent
s = (RAIZ/'sprites-packs.js').read_text(); i = s.find('"w_wolf":{'); blk = s[i:i+40000]
def folha(nome):
    m = re.search(r'"%s":\{"n":(\d+),"w":(\d+),"h":(\d+),"src":"data:image/webp;base64,([^"]+)"' % nome, blk)
    im = Image.open(io.BytesIO(base64.b64decode(m.group(4)))).convert('RGBA'); n, w, h = int(m.group(1)), int(m.group(2)), int(m.group(3))
    return [im.crop((k*w, 0, k*w+w, h)) for k in range(n)]
W, H = 158, 125
parado = folha('idlehuman'); vira = folha('transformation')
base = parado[0]; x0, y0, x1, y1 = base.getbbox(); meio = (x0+x1)//2; cintura = y0+int((y1-y0)*.56)
def passo(a, sobe):
    q = Image.new('RGBA', (W, H)); tronco = base.crop((0, 0, W, cintura)); q.alpha_composite(tronco, (0, -sobe))
    esq = base.crop((0, cintura, meio, H)); dir_ = base.crop((meio, cintura, W, H))
    q.alpha_composite(esq, (max(0, a) and a or a if a >= 0 else 0, cintura-sobe) if False else (a, cintura-sobe) if a >= 0 else (0, cintura-sobe))
    return q
def passo(a, sobe):
    q = Image.new('RGBA', (W, H)); q.alpha_composite(base.crop((0, 0, W, cintura)), (0, -sobe))
    for parte, dx, x in ((base.crop((0, cintura, meio, H)), a, 0), (base.crop((meio, cintura, W, H)), -a, meio)):
        t = Image.new('RGBA', (W, H)); t.alpha_composite(parte, (x, cintura)); q.alpha_composite(t.transform((W, H), Image.AFFINE, (1, 0, -dx, 0, 1, 0)), (0, 0))
    return q
andar = [passo(a, sb) for a, sb in ((3, 0), (2, 1), (0, 1), (-3, 0), (-2, 1), (0, 1))]
soco = [vira[0], vira[1], vira[2], vira[2], vira[1]]
def tinta(im, cor, f):
    r = Image.new('RGBA', im.size, cor+(0,)); r.putalpha(im.getchannel('A').point(lambda v: int(v*f))); o = im.copy(); o.alpha_composite(r); return o
dano = [tinta(base.transform((W, H), Image.AFFINE, (1, 0, d, 0, 1, 0)), (255, 60, 50), f) for d, f in ((2, .55), (3, .4), (1, .2), (0, 0))]
pe = (meio, y1)
queda = [base.rotate(-ang, center=pe, resample=Image.NEAREST) for ang in (0, 12, 30, 55, 80, 90)]
queda += [tinta(queda[-1], (0, 0, 0), .25)]
def tira(q):
    o = Image.new('RGBA', (W*len(q), H))
    for k, f in enumerate(q): o.alpha_composite(f, (k*W, 0))
    return o
def dado(im):
    b = io.BytesIO(); im.save(b, 'WEBP', lossless=True, quality=100, method=6); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
anims = {'idle': parado, 'walk': andar, 'attack': soco, 'hurt': dano, 'death': queda}
kit = {'w': W, 'foot': 113, 'ax': 78, 'height': 67, 'width': 75, 'scale': .640625, 'mirror': False, 'lift': 0, 'four': False, 'portrait': [x0-3, y0-2, 22],
       'anims': {k: {'n': len(q), 'w': W, 'h': H, 'src': dado(tira(q))} for k, q in anims.items()}}
Path(sys.argv[1]).write_text('// Gerado por arte/lobo.py: forma humana do Lobisomem jogável.\n const loboKit=' + json.dumps({'wolf': kit}, separators=(',', ':')) + ';\n')
if len(sys.argv) > 2:
    o = Image.new('RGBA', (W*7, H*5), (40, 44, 52, 255))
    for r, q in enumerate(anims.values()): o.alpha_composite(tira(q), (0, r*H))
    o.crop((0, 40, W*7, H*5)).save(sys.argv[2])
print({k: len(q) for k, q in anims.items()}, 'caixa', (x0, y0, x1, y1))
