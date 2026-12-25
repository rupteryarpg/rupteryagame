# Remodela ícones da própria folha de itens do jogo: troca os materiais (aço, pano, ouro, cristal…) por outras rampas de cor,
# mantendo o desenho, o contorno e o sombreado originais. Assim os itens novos saem no mesmo traço dos que já existem.
# Cada ponto é classificado pelo matiz (cinza, vermelho, laranja, amarelo, verde, ciano, azul, roxo) e ganha a cor da rampa
# escolhida com a mesma luminosidade que tinha (opcionalmente clareada ou escurecida).
import base64, colorsys, io, json, os, re
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(AQUI, '..', '..')
def hx(h): return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def lum(c): return .299*c[0]+.587*c[1]+.114*c[2]
RAMPAS = {k: [hx(c) for c in v.split()] for k, v in {
 'aco': '12141c 2a3040 4a566c 76849c a8b6c8 dce4ee ffffff', 'aco_azul': '0c1226 1c2c56 30508c 5a82be 96bce6 d6ecff',
 'ferro': '121218 2c2c38 4c4e5e 767a8c a6acbc d8dce6', 'ouro': '2a1404 6a3a08 b06c10 e6a422 ffd84e fff6c0',
 'bronze': '1e0e06 4e260e 8a4a1c c07a34 e6b060 fbe2a6', 'obsidiana': '08070e 16142a 2a2744 474468 6e6c94 a8a6c8',
 'carmim': '1c0408 4a0a14 861422 c22a30 ee5a4a ffa888', 'acafrao': '2e1002 6e2c04 b4520a ea8418 ffb640 ffe49a',
 'jade': '04201a 0c4a3a 1a7c5c 3cb082 82dcae d2ffe2', 'floresta': '0a1c0a 1a3c14 2e6420 54962e 8ec84e d2f296',
 'roxo': '12062a 2c1262 4e249c 7c48d2 b284f4 e6ccff', 'azul_real': '060e30 0e2468 1c44a8 3c74de 7cb0fa cce6ff',
 'gelo': '0a2a48 1a5a8c 3a96c8 7ad0f0 baf0ff f2ffff', 'brasa': '3a0602 8a1604 d83e08 ff8212 ffc83a fff6b0',
 'couro': '180c06 3a1e10 6a3a1e 9a5e34 c48a58 e8c090', 'branco': '3a4460 6a7896 a2b0c8 d2dcea f0f4fa ffffff',
 'luz': '5a4a2a 9a8656 d0c08c f0e6c0 fffbe6 ffffff', 'noite': '0a0a22 181a48 2c3078 4a54aa 7c8cd8 bccaf6',
 'magenta': '2a0420 6a0c52 b01e8c e652c0 ff96e0 ffdaf6', 'raio': '3a2a02 8a6a04 d4b00c ffe234 fff88c ffffe6',
 'rubi': '2a0410 6a0a22 b0143a e63a56 ff8088 ffd0cc', 'outono': '2a0c04 6a2208 a8400e d86a1a f4a23a ffd88a',
 'prata_lua': '141a30 2e3a5e 566a94 8ea2c6 c6d6ee f4faff', 'celeste': '2c4a7c 5c88ba 9cc6e8 d0ecfb f0fbff ffffff', 'turquesa': '042a2e 0a5a5e 149494 3cc8c0 8ceee0 d8fff6'}.items()}
def amostra(rampa, L):
    r = RAMPAS[rampa]; ls = [lum(c) for c in r]
    if L <= ls[0]: return r[0]
    if L >= ls[-1]: return r[-1]
    for i in range(len(r)-1):
        if ls[i] <= L <= ls[i+1]:
            t = (L-ls[i])/((ls[i+1]-ls[i]) or 1); return tuple(round(r[i][k]+(r[i+1][k]-r[i][k])*t) for k in range(3))
FAIXAS = ('cinza', 'vermelho', 'laranja', 'amarelo', 'verde', 'ciano', 'azul', 'roxo')
def faixa(c):
    """Material de um ponto com cor firme; None quando é sombra funda ou cor fraca (decidido pelos vizinhos em materiais())."""
    h, s, v = colorsys.rgb_to_hsv(c[0]/255, c[1]/255, c[2]/255); h *= 360
    if v < .36 or .2 <= s < .3: return None
    if s < .2: return 'cinza'
    return 'vermelho' if h < 15 or h >= 340 else 'laranja' if h < 38 else 'amarelo' if h < 70 else 'verde' if h < 165 else 'ciano' if h < 200 else 'azul' if h < 255 else 'roxo'
def materiais(im, contorno=30):
    """Mapa ponto → material. As sombras herdam o material dos vizinhos já decididos, de fora para dentro."""
    p = im.load(); W, H = im.size; m = {}; falta = []
    for y in range(H):
        for x in range(W):
            r, g, b, a = p[x, y]
            if a < 8 or lum((r, g, b)) < contorno: continue
            f = faixa((r, g, b))
            if f: m[x, y] = f
            else: falta.append((x, y))
    while falta:
        novo = {}; resto = []
        for (x, y) in falta:
            v = [m[x+dx, y+dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (x+dx, y+dy) in m]
            if v: novo[x, y] = max(sorted(set(v)), key=v.count)
            else: resto.append((x, y))
        if not novo:
            for q in resto: m[q] = 'cinza'
            break
        m.update(novo); falta = resto
    return m
_folha = None
def folha():
    global _folha
    if _folha is None:
        s = open(os.path.join(WEB, 'armory.js')).read()
        m = re.search(r"const base=new Image\(\);base.src='data:image/webp;base64,([^']+)'", s); im = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA')
        k = s.index('const sheet={'); pos = json.loads(s[k+12:s.index('},anims=', k)+1]); _folha = (im, pos)
    return _folha
def original(id):
    im, pos = folha(); x, y = pos[id]; return im.crop((x*32, y*32, x*32+32, y*32+32))
def remodela(im, mapa, contorno=30):
    """mapa: material → 'rampa' ou ('rampa', ganho, soma) na luminosidade; '*' vale para os não citados; None mantém."""
    o = im.copy(); p = o.load(); m = materiais(im, contorno)
    for (x, y), f in m.items():
        regra = mapa.get(f, mapa.get('*'))
        if not regra: continue
        nome, ganho, soma = (regra, 1, 0) if isinstance(regra, str) else regra
        r, g, b, a = p[x, y]
        p[x, y] = (*amostra(nome, max(0, min(255, lum((r, g, b))*ganho+soma))), a)
    return o
if __name__ == '__main__':
    import sys
    COR = dict(cinza=(200, 200, 200), vermelho=(230, 40, 40), laranja=(240, 130, 20), amarelo=(250, 230, 40), verde=(40, 200, 60), ciano=(40, 220, 230), azul=(50, 90, 240), roxo=(170, 60, 230))
    ids = sys.argv[2:]; o = Image.new('RGBA', (32*len(ids), 64), (47, 47, 47, 255))
    for n, id in enumerate(ids):
        im = original(id); o.alpha_composite(im, (n*32, 0)); d = Image.new('RGBA', (32, 32), (0, 0, 0, 255))
        for (x, y), f in materiais(im).items(): d.putpixel((x, y), (*COR[f], 255))
        o.alpha_composite(d, (n*32, 32))
    o.resize((o.width*3, 192), Image.NEAREST).save(sys.argv[1])
