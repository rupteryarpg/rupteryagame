"""Arte da interface do Rupterya: selo do R (fonte gótica UnifrakturMaguntia), moldura com cantos dourados (9 fatias),
botão, espaço de item, divisor, e as texturas de couro e pergaminho (sem emenda). Saída em web/public/ui/."""
import json, math, os
import numpy as np
from PIL import Image
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.transformPen import TransformPen

W = '/home/claude/lobby_wt/web'
OUT = f'{W}/public/ui'
os.makedirs(OUT, exist_ok=True)
FONTE = f'{W}/node_modules/@fontsource/unifrakturmaguntia/files/unifrakturmaguntia-latin-400-normal.woff'
f = TTFont(FONTE)
gs = f.getGlyphSet()
nome_r = f.getBestCmap()[ord('R')]
g = gs[nome_r]
# caixa do R
from fontTools.pens.boundsPen import BoundsPen
bp = BoundsPen(gs); g.draw(bp); x0, y0, x1, y1 = bp.bounds
upm = f['head'].unitsPerEm

def path_r(cx, cy, altura):
    """Caminho SVG do R centrado em (cx, cy) com a altura dada (y do SVG para baixo)."""
    s = altura / (y1 - y0)
    tx, ty = cx - (x0 + x1) / 2 * s, cy + (y0 + y1) / 2 * s
    pen = SVGPathPen(gs)
    g.draw(TransformPen(pen, (s, 0, 0, -s, tx, ty)))
    return pen.getCommands()

def contornos_r(altura=1.0):
    """Contornos do R achatados em polígonos (para a peça do chão no Blender), centrados na origem, y para cima."""
    s = altura / (y1 - y0)
    rec = RecordingPen(); g.draw(rec)
    polys, cur, last = [], [], None
    def P(p): return ((p[0] - (x0 + x1) / 2) * s, (p[1] - (y0 + y1) / 2) * s)
    for op, args in rec.value:
        if op == 'moveTo':
            cur = [P(args[0])]; last = args[0]
        elif op == 'lineTo':
            cur.append(P(args[0])); last = args[0]
        elif op == 'qCurveTo':
            pts = [last] + list(args)
            # quádricas implícitas (TrueType): pontos médios entre controles
            segs, ctrl = [], pts[1:-1]
            start = pts[0]
            for k, c in enumerate(ctrl):
                end = pts[-1] if k == len(ctrl) - 1 else ((c[0] + ctrl[k + 1][0]) / 2, (c[1] + ctrl[k + 1][1]) / 2)
                for t in (0.25, 0.5, 0.75, 1.0):
                    x = (1 - t) ** 2 * start[0] + 2 * (1 - t) * t * c[0] + t * t * end[0]
                    y = (1 - t) ** 2 * start[1] + 2 * (1 - t) * t * c[1] + t * t * end[1]
                    cur.append(P((x, y)))
                start = end
            last = pts[-1]
        elif op == 'curveTo':
            a, b, c = args; s0 = last
            for t in (0.25, 0.5, 0.75, 1.0):
                x = (1 - t) ** 3 * s0[0] + 3 * (1 - t) ** 2 * t * a[0] + 3 * (1 - t) * t * t * b[0] + t ** 3 * c[0]
                y = (1 - t) ** 3 * s0[1] + 3 * (1 - t) ** 2 * t * a[1] + 3 * (1 - t) * t * t * b[1] + t ** 3 * c[1]
                cur.append(P((x, y)))
            last = c
        elif op in ('closePath', 'endPath'):
            if len(cur) > 2:
                polys.append(cur)
            cur = []
    return polys

# ---------------------------------------------------------------- selo do R
OURO = '<linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#e3b85a"/><stop offset=".55" stop-color="#b8862e"/><stop offset="1" stop-color="#f4d58a"/></linearGradient>'
def pontas(cx, cy, r0, r1, n=8, w=7, fill='url(#o)'):
    out = []
    for k in range(n):
        a = 2 * math.pi * k / n - math.pi / 2
        ca, sa = math.cos(a), math.sin(a)
        p = [(cx + r1 * ca, cy + r1 * sa), (cx + r0 * ca - w * sa, cy + r0 * sa + w * ca), (cx + (r0 - 6) * ca, cy + (r0 - 6) * sa), (cx + r0 * ca + w * sa, cy + r0 * sa - w * ca)]
        out.append('<path fill="%s" stroke="#3a1d0c" stroke-width="1.5" d="M%s Z"/>' % (fill, ' L'.join('%.1f %.1f' % q for q in p)))
    return ''.join(out)
selo = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>{OURO}<radialGradient id="f" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#6b1c22"/><stop offset=".7" stop-color="#3a0f13"/><stop offset="1" stop-color="#1c0709"/></radialGradient></defs>
{pontas(100, 100, 74, 98)}{pontas(100, 100, 70, 86, 8, 5)}
<circle cx="100" cy="100" r="76" fill="#2a120c" stroke="url(#o)" stroke-width="7"/>
<circle cx="100" cy="100" r="67" fill="url(#f)" stroke="#e3b85a" stroke-width="1.6" stroke-opacity=".8"/>
<circle cx="100" cy="100" r="61" fill="none" stroke="#e3b85a" stroke-width=".8" stroke-dasharray="2 4" stroke-opacity=".55"/>
<path fill="#160406" opacity=".55" transform="translate(2.5 3.5)" d="{path_r(100, 102, 92)}"/>
<path fill="url(#o)" stroke="#3a1d0c" stroke-width="2" d="{path_r(100, 102, 92)}"/></svg>'''
open(f'{OUT}/selo-r.svg', 'w').write(selo)
# R sozinho (para letras capitulares e marca d'água)
open(f'{OUT}/r.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs>{OURO}</defs><path fill="url(#o)" stroke="#3a1d0c" stroke-width="2" d="{path_r(60, 60, 104)}"/></svg>')
json.dump(contornos_r(1.0), open('/home/claude/mago/r_contornos.json', 'w'))

# ---------------------------------------------------------------- moldura (9 fatias, 96 px, cantos de 32)
canto = '''<g fill="url(#o)" stroke="#2a1608" stroke-width="1">
<path d="M3 3H38V7H7V38H3Z"/>
<path d="M14 14 L26 14 L14 26 Z" opacity=".95"/>
<circle cx="8" cy="8" r="4.5" fill="#f6dc95" stroke="#4a2a0e"/>
<path d="M16 30 C16 21 21 16 30 16" fill="none" stroke="url(#o)" stroke-width="2.4"/></g>'''
moldura = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs>{OURO}</defs>
<rect x="1.5" y="1.5" width="93" height="93" rx="4" fill="none" stroke="#120a06" stroke-width="3"/>
<rect x="4.5" y="4.5" width="87" height="87" rx="3" fill="none" stroke="url(#o)" stroke-width="2.2"/>
<rect x="8.5" y="8.5" width="79" height="79" rx="2" fill="none" stroke="#7a5a2a" stroke-width="1" stroke-opacity=".7"/>
{canto}<g transform="translate(96 0) scale(-1 1)">{canto}</g><g transform="translate(0 96) scale(1 -1)">{canto}</g><g transform="translate(96 96) scale(-1 -1)">{canto}</g></svg>'''
open(f'{OUT}/moldura.svg', 'w').write(moldura)
# moldura fina (botões e espaços): 48 px, cantos de 12
fina = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs>{OURO}</defs>
<rect x="1" y="1" width="46" height="46" rx="4" fill="none" stroke="#130b06" stroke-width="2"/>
<rect x="3" y="3" width="42" height="42" rx="3" fill="none" stroke="url(#o)" stroke-width="1.6"/>
<g fill="url(#o)" stroke="#2a1608" stroke-width=".7"><path d="M2 2H14V5H5V14H2Z"/><path d="M46 2H34V5H43V14H46Z"/><path d="M2 46H14V43H5V34H2Z"/><path d="M46 46H34V43H43V34H46Z"/></g></svg>'''
open(f'{OUT}/moldura-fina.svg', 'w').write(fina)
# divisor: linha dourada com o R num losango no meio
div = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 24"><defs>{OURO}<linearGradient id="l" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="0"><stop offset="0" stop-color="#e3b85a" stop-opacity="0"/><stop offset=".3" stop-color="#e3b85a"/><stop offset=".7" stop-color="#e3b85a"/><stop offset="1" stop-color="#e3b85a" stop-opacity="0"/></linearGradient></defs>
<path d="M10 12H178M222 12H390" stroke="url(#l)" stroke-width="1.6"/><path d="M40 15H170M230 15H360" stroke="url(#l)" stroke-width=".7" opacity=".6"/>
<path d="M200 1 L212 12 L200 23 L188 12Z" fill="#2a0d10" stroke="url(#o)" stroke-width="1.6"/>
<path fill="url(#o)" d="{path_r(200, 12.5, 14)}"/><circle cx="180" cy="12" r="2" fill="#e3b85a"/><circle cx="220" cy="12" r="2" fill="#e3b85a"/></svg>'''
open(f'{OUT}/divisor.svg', 'w').write(div)

# ---------------------------------------------------------------- texturas sem emenda
def ruido(n, escala, sem=0):
    r = np.random.default_rng(sem).standard_normal((n, n))
    F = np.fft.fft2(r)
    ky, kx = np.meshgrid(np.fft.fftfreq(n), np.fft.fftfreq(n), indexing='ij')
    k = np.sqrt(kx ** 2 + ky ** 2)
    F *= np.exp(-(k * escala) ** 2)
    x = np.real(np.fft.ifft2(F)); x -= x.min(); x /= x.max() + 1e-9
    return x
def textura(n, cor0, cor1, camadas, nome, q=82):
    t = np.zeros((n, n))
    for esc, peso, sem in camadas:
        t += peso * ruido(n, esc, sem)
    t -= t.min(); t /= t.max()
    c0, c1 = np.array(cor0, float), np.array(cor1, float)
    img = c0 + (c1 - c0) * t[..., None]
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(f'{OUT}/{nome}.webp', quality=q)
# couro escuro (painéis): manchas grandes + grão fino + "poros"
textura(256, (24, 13, 10), (62, 34, 24), [(40, .55, 1), (10, .3, 2), (2.2, .15, 3)], 'couro')
# pergaminho (livro): manchas amplas + fibras
textura(512, (196, 166, 112), (244, 226, 184), [(60, .55, 4), (18, .25, 5), (3, .2, 6)], 'pergaminho')
# pedra escura (botões)
textura(128, (30, 26, 24), (70, 62, 56), [(12, .6, 7), (2, .4, 8)], 'pedra')
print('arte da interface pronta:', sorted(os.listdir(OUT)))
