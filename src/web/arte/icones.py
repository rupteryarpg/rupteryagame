"""Ícones das habilidades em pixel art pintada, no estilo dos ícones de RPG de referência: 32×32 de arte dentro de uma
moldura escura (34×34). Cada objeto é pintado em alta resolução (cairo, 8×) com degradês, luz de cima à esquerda e
textura, e reduzido para 32 px. Depois ganha contorno escuro de 1 px, linhas escuras entre as peças e um halo claro.
O fundo é um degradê saturado coberto de pinceladas curtas na direção da luz.
Uso: python3 -I arte/icones.py arte/texturas icones-art.js [folha.png]"""
import math, random, sys
from pathlib import Path
import numpy as np, cairocffi as cairo, cv2
from PIL import Image

K = 8; A = 32; N = A + 2
TEX = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name('texturas')
def rgb(c): c = c.lstrip('#'); return tuple(int(c[i:i+2], 16) for i in (0, 2, 4))
def f(c): return tuple(v/255 for v in rgb(c))

# Fundos: do mais escuro ao mais claro.
FUNDO = {'laranja': ('#5a0c04', '#b42608', '#ea5a10', '#ffa424', '#ffe680'), 'azul': ('#061440', '#0a3a8e', '#1874da', '#40c2ff', '#c0f4ff'),
         'roxo': ('#1c0634', '#4a1288', '#8a2ed8', '#c472ff', '#f2d0ff'), 'verde': ('#032008', '#0a5418', '#1c9c2a', '#5adc3c', '#d0ff90'),
         'vermelho': ('#2c0404', '#760a0a', '#c41c12', '#ff5828', '#ffc480'), 'amarelo': ('#562600', '#b06200', '#eea410', '#ffe040', '#fffcc8'),
         'ciano': ('#032a36', '#066078', '#10a6c0', '#5ae6f0', '#dcffff'), 'rosa': ('#38041e', '#860c48', '#d6287a', '#ff72b2', '#ffd4ea'),
         'marrom': ('#1c0c04', '#4c280c', '#8a521a', '#cc8c3a', '#f8d490'), 'cinza': ('#0e121c', '#2c3446', '#58647e', '#98a6be', '#e4ecf6'),
         'brasa': ('#0c0204', '#2a0610', '#5a0c1c', '#a01e2a', '#ffb070'), 'escuro': ('#06040e', '#180a32', '#3a1670', '#7030b8', '#d4a0ff')}
# Materiais: do mais escuro ao mais claro.
ACO = ('#1c2030', '#465068', '#7c8aa2', '#bccadc', '#f4f8ff'); OURO = ('#3a1a04', '#8a4a0c', '#d48c1a', '#f8cc44', '#fff6b8')
MADEIRA = ('#2a1206', '#5c3014', '#8c5224', '#ba7c3c', '#e2aa6a'); COURO = ('#200e08', '#4a2414', '#76401e', '#a46636', '#cc9058')
PEDRA = ('#16141c', '#3c3844', '#686270', '#968e9a', '#ccc4cc'); FOGO = ('#5a0804', '#c4200a', '#f46a14', '#ffbc34', '#fff4a8')
ARCANO = ('#1e0840', '#4c1a9a', '#8846e6', '#c690ff', '#f4e4ff'); GELO = ('#0a2048', '#1c5aa4', '#3ea2e8', '#9ae4ff', '#f0ffff')
OSSO = ('#2a2018', '#6a5a46', '#a8957a', '#d8cab0', '#fff8ea'); PANO = ('#10142c', '#22306a', '#3a52a8', '#6a86d8', '#aec4f8')
VERMELHO = ('#2a0406', '#6e0c10', '#b41c1c', '#e8503a', '#ffa078'); VERDE = ('#06200c', '#145a1e', '#2a9a30', '#6ad84a', '#d4ff9a')
LUZ = (-.62, -.78)

def un(x, y): d = math.hypot(x, y) or 1; return x/d, y/d
def suave(pts, n=2):
    for _ in range(n):
        q = []
        for i in range(len(pts)):
            a, b = pts[i], pts[(i+1) % len(pts)]; q += [(a[0]*.75+b[0]*.25, a[1]*.75+b[1]*.25), (a[0]*.25+b[0]*.75, a[1]*.25+b[1]*.75)]
        pts = q
    return pts
def gira(pts, ang, cx=0, cy=0):
    c, s = math.cos(ang), math.sin(ang); return [(cx+(x-cx)*c-(y-cy)*s, cy+(x-cx)*s+(y-cy)*c) for x, y in pts]

class Camada:
    def __init__(s, aa=True):
        s.sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, A*K, A*K); s.c = cairo.Context(s.sf); s.c.scale(K, K)
        s.c.set_line_cap(cairo.LINE_CAP_ROUND); s.c.set_line_join(cairo.LINE_JOIN_ROUND)
        if not aa: s.c.set_antialias(cairo.ANTIALIAS_NONE)
    def arr(s): s.sf.flush(); return np.frombuffer(s.sf.get_data(), np.uint8).reshape(A*K, A*K, 4)
    def reduz(s, ruido=None):
        a = s.arr().astype(np.float32)
        if ruido is not None: a[..., :3] *= ruido[..., None]
        m = a.reshape(A, K, A, K, 4).mean((1, 3)); al = m[..., 3:4]
        c = np.where(al > .5, m[..., :3]/np.maximum(al, 1e-6)*255, 0).clip(0, 255)
        return np.dstack([c[..., 2], c[..., 1], c[..., 0], al[..., 0]])

def ruido(seed, forca=.16, grao=2.2):
    r = np.random.default_rng(seed); n = r.normal(0, 1, (int(A*grao), int(A*grao))).astype(np.float32)
    n = cv2.resize(n, (A*K, A*K), interpolation=cv2.INTER_CUBIC); n = cv2.GaussianBlur(n, (0, 0), K*.35)
    return 1+n/max(1e-6, n.std())*forca

class Icone:
    def __init__(s, cor, foco=(16, 16), ang=None, halo=None, seed=0):
        s.L = {k: Camada() for k in ('tras', 'obj', 'frente')}; s.rot = Camada(False); s.id = 0
        s.cor, s.foco, s.ang, s.halo, s.seed, s.cores = cor, foco, ang, halo, seed, 14; s.em('obj')
    def em(s, k): s.k = k; s.c = s.L[k].c; return s

    # ---- pintura em alta resolução, coordenadas de 0 a 32 ----
    def _grad(s, pts, rampa, luz=LUZ, faixa=(0, 1)):
        lx, ly = un(*luz); p = [x*lx+y*ly for x, y in pts]; cx = sum(x for x, _ in pts)/len(pts); cy = sum(y for _, y in pts)/len(pts)
        hi, lo = max(p), min(p); m = (hi+lo)/2; h = (hi-lo)/2 or 1
        g = cairo.LinearGradient(cx+lx*(hi-m-(cx*lx+cy*ly-m)), cy+ly*(hi-m-(cx*lx+cy*ly-m)), cx+lx*(lo-m-(cx*lx+cy*ly-m)), cy+ly*(lo-m-(cx*lx+cy*ly-m)))
        r = list(rampa)[::-1]; a, b = faixa
        for i, c in enumerate(r): g.add_color_stop_rgb(a+(b-a)*i/(len(r)-1), *f(c))
        return g
    def _parte(s, caminho, fonte, borda=True, tex=None, alfa=1):
        c = s.c; c.new_path(); caminho(c); c.set_source(fonte)
        if alfa < 1: c.save(); c.clip_preserve(); c.paint_with_alpha(alfa); c.restore()
        else: c.fill_preserve()
        if tex:
            t = cairo.ImageSurface.create_from_png(str(TEX/f'{tex}.png')); p = cairo.SurfacePattern(t); p.set_extend(cairo.EXTEND_REPEAT)
            mt = cairo.Matrix(); mt.scale(4, 4); p.set_matrix(mt)
            c.save(); c.clip_preserve(); c.set_operator(cairo.OPERATOR_OVERLAY); c.set_source(p); c.paint_with_alpha(.55); c.restore()
        c.new_path()
        if s.k == 'obj':
            s.id += 1; r = s.rot.c; r.new_path(); caminho(r); r.set_source_rgb(s.id/255, 1 if borda else 0, 0); r.fill()
    def forma(s, pts, rampa, luz=LUZ, borda=True, curva=0, tex=None, faixa=(0, 1), alfa=1):
        if curva: pts = suave(pts, curva)
        def cam(c):
            c.move_to(*pts[0])
            for p in pts[1:]: c.line_to(*p)
            c.close_path()
        s._parte(cam, s._grad(pts, rampa, luz, faixa), borda, tex, alfa); return pts
    def oval(s, cx, cy, rx, ry, rampa, luz=LUZ, borda=True, tex=None, ang=0):
        lx, ly = un(*luz); g = cairo.RadialGradient(cx+lx*rx*.5, cy+ly*ry*.5, 0, cx, cy, max(rx, ry)*1.15)
        r = list(rampa)[::-1]
        for i, c in enumerate(r): g.add_color_stop_rgb(i/(len(r)-1), *f(c))
        def cam(c): c.save(); c.translate(cx, cy); c.rotate(ang); c.scale(rx, ry); c.arc(0, 0, 1, 0, 2*math.pi); c.restore()
        s._parte(cam, g, borda, tex)
    def haste(s, a, b, w, rampa, borda=True, ponta=None):
        ux, uy = un(b[0]-a[0], b[1]-a[1]); nx, ny = -uy, ux
        if nx*LUZ[0]+ny*LUZ[1] < 0: nx, ny = -nx, -ny
        h = w/2; wb = (ponta if ponta is not None else w)/2
        pts = [(a[0]+nx*h, a[1]+ny*h), (b[0]+nx*wb, b[1]+ny*wb), (b[0]-nx*wb, b[1]-ny*wb), (a[0]-nx*h, a[1]-ny*h)]
        mx, my = (a[0]+b[0])/2, (a[1]+b[1])/2; g = cairo.LinearGradient(mx+nx*h, my+ny*h, mx-nx*h, my-ny*h)
        for o, i in ((0, 3), (.3, 4), (.55, 2), (.85, 1), (1, 0)): g.add_color_stop_rgb(o, *f(rampa[i]))
        def cam(c):
            c.move_to(*pts[0])
            for p in pts[1:]: c.line_to(*p)
            c.close_path()
        s._parte(cam, g, borda)
    def lamina(s, base, ponta, w, rampa=ACO, larga=None):
        # Lâmina de duas faces: a face voltada para a luz clara, a outra escura, com o fio de luz no meio.
        ux, uy = un(ponta[0]-base[0], ponta[1]-base[1]); nx, ny = -uy, ux
        if nx*LUZ[0]+ny*LUZ[1] < 0: nx, ny = -nx, -ny
        L = math.hypot(ponta[0]-base[0], ponta[1]-base[1]); h = w/2; t = larga or L-w*1.2
        q = (base[0]+ux*t, base[1]+uy*t)
        claro = [base, (base[0]+nx*h, base[1]+ny*h), (q[0]+nx*h, q[1]+ny*h), ponta, q]
        escuro = [base, q, ponta, (q[0]-nx*h, q[1]-ny*h), (base[0]-nx*h, base[1]-ny*h)]
        s.forma(claro, rampa[2:], borda=True); s.forma(escuro, rampa[:3], borda=False)
        s.traco([(base[0]+ux*.6, base[1]+uy*.6), ponta], .7, rampa[4], .9)
    def chama(s, x, y, w, h, ang=0, rampa=FOGO, borda=True):
        def tocha(k, dy):
            pts = [(-.5, 0), (-.55, -.35), (-.38, -.62), (-.3, -.5), (-.12, -.9), (.05, -.6), (.2, -1), (.32, -.55), (.48, -.7), (.55, -.3), (.5, 0), (0, .12)]
            return [(x+px*w*k, y+(py*h*k)+dy) for px, py in pts]
        for i, (k, dy) in enumerate(((1, 0), (.78, .5), (.56, .9), (.32, 1.1))):
            pts = gira(suave(tocha(k, dy*h*.08), 2), ang, x, y); cor = rampa[i+1]
            s.forma(pts, (rampa[i], cor, cor, rampa[min(4, i+2)]), borda=borda and i == 0)
    def traco(s, pts, w, cor, alfa=1, borda=False):
        c = s.c; c.new_path(); c.move_to(*pts[0])
        for p in pts[1:]: c.line_to(*p)
        c.set_line_width(w); c.set_source_rgba(*f(cor), alfa); c.stroke()
    def arco(s, cx, cy, r, a0, a1, w, cor, alfa=1, afina=True):
        c = s.c; n = 40
        if not afina: c.new_path(); c.arc(cx, cy, r, a0, a1); c.set_line_width(w); c.set_source_rgba(*f(cor), alfa); c.stroke(); return
        fora = [(cx+math.cos(a0+(a1-a0)*i/n)*r, cy+math.sin(a0+(a1-a0)*i/n)*r) for i in range(n+1)]
        dentro = [(cx+math.cos(a0+(a1-a0)*i/n)*(r-w*math.sin(math.pi*i/n)**.7), cy+math.sin(a0+(a1-a0)*i/n)*(r-w*math.sin(math.pi*i/n)**.7)) for i in range(n, -1, -1)]
        c.new_path(); c.move_to(*fora[0])
        for p in fora[1:]+dentro: c.line_to(*p)
        c.close_path(); c.set_source_rgba(*f(cor), alfa); c.fill()
    def brilho(s, x, y, r, cor, alfa=1):
        g = cairo.RadialGradient(x, y, 0, x, y, r); g.add_color_stop_rgba(0, *f(cor), alfa); g.add_color_stop_rgba(.45, *f(cor), alfa*.45); g.add_color_stop_rgba(1, *f(cor), 0)
        s.c.new_path(); s.c.arc(x, y, r, 0, 2*math.pi); s.c.set_source(g); s.c.fill()
    def faisca(s, x, y, t=2.5, cor='#ffffff'):
        c = s.c
        for dx, dy in ((t, 0), (0, t)):
            c.new_path(); c.move_to(x-dx, y-dy); c.line_to(x+dy*.18, y+dx*.18); c.line_to(x+dx, y+dy); c.line_to(x-dy*.18, y-dx*.18); c.close_path(); c.set_source_rgb(*f(cor)); c.fill()

    # ---- fundo e acabamento em 32 px ----
    def fundo(s):
        r = random.Random(s.seed*7+3); P = np.array([rgb(c) for c in FUNDO[s.cor]], np.float32); fx, fy = s.foco
        def tom(v): v = min(4, max(0, v)); i = min(3, int(v)); return P[i]+(P[i+1]-P[i])*(v-i)
        def nivel(x, y):
            if s.ang is None: return 3.6-math.hypot(x-fx, y-fy)/26*3.2
            dx, dy = math.cos(s.ang), math.sin(s.ang); return 2.1-((x-16)*-dy+(y-16)*dx)/16*1.6
        img = np.array([[tom(nivel(x, y)) for x in range(A)] for y in range(A)], np.float32)
        for _ in range(240):
            x, y = r.uniform(-2, A+2), r.uniform(-2, A+2); v = nivel(x, y)
            d = un(x-fx, y-fy) if s.ang is None else (math.cos(s.ang), math.sin(s.ang))
            a = math.atan2(d[1], d[0])+r.uniform(-.07, .07); dx, dy = math.cos(a), math.sin(a)
            v += r.choice((-.75, -.5, .5, .75, .95)); cor = tom(v); n = r.randint(3, 11)
            for k in range(n):
                px, py = round(x+dx*k), round(y+dy*k)
                if 0 <= px < A and 0 <= py < A: img[py, px] = cor
        return img
    def fim(s, forca=.17, sem_fundo=False):
        if sem_fundo: return s.objeto(forca)
        bg = s.fundo()
        def sobre(base, L): al = L[..., 3:4]/255; return base*(1-al)+L[..., :3]*al
        bg = sobre(bg, s.L['tras'].reduz())
        o = s.L['obj'].reduz(ruido(s.seed+11, forca)); m = o[..., 3] > 115
        lab = s.rot.arr()[K//2::K, K//2::K]; pid = lab[..., 2].astype(int); bor = lab[..., 1] > 127
        k8 = np.ones((3, 3), np.uint8); k4 = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8)
        d1 = cv2.dilate(m.astype(np.uint8), k8).astype(bool); d2 = cv2.dilate(d1.astype(np.uint8), k4).astype(bool)
        halo = np.array(rgb(s.halo or FUNDO[s.cor][4]), np.float32)
        d3 = cv2.dilate(d2.astype(np.uint8), k4).astype(bool)
        bg[d3 & ~d2] = bg[d3 & ~d2]*.6+halo*.4; bg[d2 & ~d1] = bg[d2 & ~d1]*.1+halo*.9; bg[d1 & ~m] = (20, 10, 14)
        col = o[..., :3].copy(); bl = cv2.GaussianBlur(col, (0, 0), .9); col = (col*1.7-bl*.7).clip(0, 255)
        px = col[m].astype(np.float32)
        if len(px) > 20:
            k = min(s.cores, len(px)); _, lb, cen = cv2.kmeans(px, k, None, (cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER, 30, .5), 3, cv2.KMEANS_PP_CENTERS)
            px = cen[lb.ravel()]
        bg[m] = px
        for y in range(A):
            for x in range(A):
                if not m[y, x] or not bor[y, x]: continue
                if any(0 <= y+j < A and 0 <= x+i < A and m[y+j, x+i] and 0 < pid[y+j, x+i] < pid[y, x] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    bg[y, x] = bg[y, x]*.3+np.array((20, 10, 14))*.5
        bg = sobre(bg, s.L['frente'].reduz())
        out = np.zeros((N, N, 3), np.float32); out[:] = (26, 16, 10); out[1:-1, 1:-1] = bg
        for i in (1, N-2): out[i, 1:-1] *= .62; out[1:-1, i] *= .62
        im = Image.fromarray(out.clip(0, 255).astype(np.uint8)).convert('RGBA')
        for x, y in ((0, 0), (N-1, 0), (0, N-1), (N-1, N-1)): im.putpixel((x, y), (0, 0, 0, 0))
        return im

    def objeto(s, forca=.17):
        o = s.L['obj'].reduz(ruido(s.seed+11, forca)); m = o[..., 3] > 115
        d1 = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        col = o[..., :3].copy(); bl = cv2.GaussianBlur(col, (0, 0), .9); col = (col*1.7-bl*.7).clip(0, 255)
        out = np.zeros((A, A, 4), np.float32); out[d1 & ~m] = (20, 10, 14, 255); out[m, :3] = col[m]; out[m, 3] = 255
        fr = s.L['frente'].reduz(); al = fr[..., 3:4]/255; out[..., :3] = out[..., :3]*(1-al)+fr[..., :3]*al; out[..., 3] = np.maximum(out[..., 3], fr[..., 3]*(out[..., 3] > 0))
        im = Image.new('RGBA', (N, N)); im.paste(Image.fromarray(out.clip(0, 255).astype(np.uint8), 'RGBA'), (1, 1)); return im

I = {}
def icone(nome, cor, foco=(16, 16), ang=None, halo=None):
    def deco(fn):
        ic = Icone(cor, foco, ang, halo, seed=len(I)+1); fn(ic); I[nome] = ic.fim(); return fn
    return deco

# ---------------- peças ----------------
def eixo(a, b): ux, uy = un(b[0]-a[0], b[1]-a[1]); return ux, uy, -uy, ux
def em(o, e, u, n): return (o[0]+e[0]*u+e[2]*n, o[1]+e[1]*u+e[3]*n)
ESCURO = ('#06060c', '#10101a', '#1c1c2a', '#2c2c40', '#444460'); CABO = ('#0c0a14', '#1e1a2e', '#34304a', '#5a5674', '#8a86a4')
PEDRA_Q = ('#241810', '#56402e', '#8a6c56', '#bc9c84', '#eed6c0'); BRANCO = ('#2a4a6a', '#7a9ab8', '#cadcec', '#f4faff', '#ffffff'); PAGINA = ('#6a5a46', '#c4b494', '#ece0c6', '#fffaf0', '#ffffff')

def espada(I, base, ponta, w=4.4, guarda=5.5, cabo=6, rampa=ACO, ouro=OURO):
    e = eixo(base, ponta)
    I.haste(em(base, e, -.3, 0), em(base, e, -cabo, 0), 2.3, COURO)
    I.lamina(base, ponta, w, rampa)
    I.haste(em(base, e, 0, -guarda), em(base, e, 0, guarda), 2.4, ouro)
    I.oval(*em(base, e, -cabo-1, 0), 1.9, 1.9, ouro)
def machado(I, a, b, lado=1, tam=1, cabo=MADEIRA, rampa=ACO, so_lamina=False):
    ux, uy = un(b[0]-a[0], b[1]-a[1]); nx, ny = -uy*lado, ux*lado
    if not so_lamina: I.haste(a, b, 2.5, cabo)
    t = (b[0]-ux*3*tam, b[1]-uy*3*tam)
    def P(u, n): return (t[0]+ux*u*tam+nx*n*tam, t[1]+uy*u*tam+ny*n*tam)
    I.forma([P(2.6, .8), P(5.6, 6.5), P(3.2, 10), P(-1, 10.8), P(-5.2, 9.6), P(-6.4, 6.5), P(-2.8, .8)], rampa, curva=1)
    I.forma([P(4.6, 8.6), P(2.8, 10), P(-1, 10.8), P(-4.8, 9.8), P(-6, 8)], rampa[3:]+rampa[4:], borda=False, curva=1)
    I.haste(P(-3.4, -1.5), P(3.4, -1.5), 3.2, rampa[:4]+rampa[3:4])
def flecha(I, a, b, w=1.3, ponta=ACO, pena=('#5a1a10', '#a03020', '#e05a30', '#ffa060', '#ffd8a0')):
    e = eixo(a, b)
    for k in (1, -1): I.forma([em(a, e, .5, 0), em(a, e, 5, 0), em(a, e, 3.4, 2.4*k), em(a, e, -.8, 2.2*k)], pena, borda=k == 1)
    I.haste(a, em(b, e, -3, 0), w, MADEIRA)
    I.forma([em(b, e, -4.4, 0), em(b, e, -3.4, -2.1), em(b, e, 1, 0), em(b, e, -3.4, 2.1)], ponta)
    I.forma([em(b, e, -4.4, 0), em(b, e, 1, 0), em(b, e, -3.4, 2.1)], ponta[:3], borda=False)
def katana(I, a, b, w=2.6, curva=1.8, cabo=6.5):
    ux, uy, nx, ny = eixo(a, b); L = math.hypot(b[0]-a[0], b[1]-a[1])
    def p(t, k):
        lar = w*(1 if t < .86 else max(.04, 1-(t-.86)/.14)); off = -curva*t*t
        return (a[0]+ux*L*t+nx*(off+k*lar/2), a[1]+uy*L*t+ny*(off+k*lar/2))
    ts = [i/24 for i in range(25)]
    I.haste((a[0]-ux*.5, a[1]-uy*.5), (a[0]-ux*cabo, a[1]-uy*cabo), 2.3, CABO)
    I.forma([p(t, 1) for t in ts]+[p(t, 0) for t in ts[::-1]], ACO[2:])
    I.forma([p(t, 0) for t in ts]+[p(t, -1) for t in ts[::-1]], ACO[:3], borda=False)
    I.traco([p(t, .55) for t in ts[2:-2]], .55, '#ffffff', .85)
    I.oval(a[0], a[1], 2.3, 2.3, OURO); I.em('frente')
    for i in range(2, int(cabo), 2): x, y = a[0]-ux*i, a[1]-uy*i; I.traco([(x+nx*.8-ux*.6, y+ny*.8-uy*.6), (x-nx*.8+ux*.6, y-ny*.8+uy*.6)], .5, '#c8c4dc', .8)
    I.em('obj')
def martelo(I, a, b, larg=13, esp=7.5, rampa=ACO):
    e = eixo(a, b); I.haste(a, b, 2.7, MADEIRA)
    def h(u, n): return em(b, e, u, n)
    I.forma([h(-esp/2, -larg/2), h(esp/2, -larg/2), h(esp/2, larg/2), h(-esp/2, larg/2)], rampa)
    for k in (-1, 1): I.forma([h(-esp/2-.7, k*larg/2), h(esp/2+.7, k*larg/2), h(esp/2+.7, k*(larg/2-2)), h(-esp/2-.7, k*(larg/2-2))], rampa[:4])
    I.forma([h(-esp/2-.3, -1.5), h(esp/2+.3, -1.5), h(esp/2+.3, 1.5), h(-esp/2-.3, 1.5)], OURO)
def arco_bow(I, a, b, curva=6, w=2.4):
    ux, uy, nx, ny = eixo(a, b); L = math.hypot(b[0]-a[0], b[1]-a[1])
    def p(t, k): lar = w*(1-abs(t-.5)*1.1); o = curva*math.sin(math.pi*t); return (a[0]+ux*L*t+nx*(o+k*lar/2), a[1]+uy*L*t+ny*(o+k*lar/2))
    ts = [i/24 for i in range(25)]
    I.traco([a, b], .7, '#f4ecd8')
    I.forma([p(t, 1) for t in ts]+[p(t, -1) for t in ts[::-1]], MADEIRA)
    I.haste(p(.42, 0), p(.58, 0), w+1, COURO)
    for t in (0, 1): I.oval(*p(t, 0), 1.3, 1.3, OURO)
    return p(.5, -w)
def asa(I, cx, cy, lado=1, tam=1, rampa=OSSO):
    for i in range(5, -1, -1):
        ang = -1.5+i*.34; L = (15-i*1.2)*tam; w = 3.8*tam
        bx, by = cx, cy+i*.6; tx, ty = bx+math.cos(ang)*L, by+math.sin(ang)*L; ux, uy = un(tx-bx, ty-by); nx, ny = -uy, ux
        pts = [(bx, by), (bx+ux*L*.35+nx*w/2, by+uy*L*.35+ny*w/2), (tx, ty), (bx+ux*L*.35-nx*w/2, by+uy*L*.35-ny*w/2)]
        if lado < 0: pts = [(2*cx-x, y) for x, y in pts]
        I.forma(pts, rampa, curva=1)
def bota(I, dx=0, dy=0, rampa=COURO):
    P = lambda pts: [(x+dx, y+dy) for x, y in pts]
    I.forma(P([(9, 5), (19, 5), (19, 17), (26, 20), (29, 24), (28, 28), (8, 28), (8, 17)]), rampa, curva=1)
    I.forma(P([(8, 25.5), (28.6, 25.5), (28.3, 28.6), (8, 28.6)]), ('#0c0806', '#20160e', '#3a2a1a', '#54402a'))
    I.forma(P([(8.3, 4.5), (19.7, 4.5), (19.7, 8), (8.3, 8)]), rampa[1:]+rampa[4:])
def crescente(I, cx, cy, r, a0, a1, esp, rampa, borda=True):
    n = 30; fora = [(cx+math.cos(a0+(a1-a0)*i/n)*r, cy+math.sin(a0+(a1-a0)*i/n)*r) for i in range(n+1)]
    dentro = [(cx+math.cos(a0+(a1-a0)*i/n)*(r-esp*math.sin(math.pi*i/n)), cy+math.sin(a0+(a1-a0)*i/n)*(r-esp*math.sin(math.pi*i/n))) for i in range(n, -1, -1)]
    I.forma(fora+dentro, rampa, borda=borda)
def raio(I, pts, larg=1.8, rampa=('#2a6ab0', '#5ab4f0', '#a8e8ff', '#ffffff', '#ffffff')):
    lado = [(x+larg*(1 if i % 2 else -.4), y) for i, (x, y) in enumerate(pts)]; volta = [(x+larg*(-.4 if i % 2 else 1), y+.6) for i, (x, y) in enumerate(pts)][::-1]
    I.forma(lado+volta, rampa)
def cristal(I, x, y, w, h, rampa=ARCANO):
    I.forma([(x-w/2, y), (x-w/2, y-h*.74), (x, y-h), (x+w/2, y-h*.74), (x+w/2, y)], rampa[1:], luz=(-1, -.3))
    I.forma([(x+w*.08, y), (x+w*.08, y-h*.95), (x+w/2, y-h*.74), (x+w/2, y)], rampa[:3], borda=False)
    I.forma([(x-w/2, y-h*.74), (x, y-h), (x+w*.08, y-h*.95), (x-w*.2, y-h*.7)], rampa[3:]+rampa[4:], borda=False)

# ---------------- Knight ----------------
@icone('k-atk', 'azul', (28, 3))
def _(I): espada(I, (11, 21), (30, 2)); I.em('frente'); I.faisca(26, 6, 2.6)
@icone('k-corte', 'vermelho', (26, 6))
def _(I):
    I.em('tras'); I.arco(16, 17, 14, -3.0, .5, 3.6, '#ffffff', .95); I.arco(16, 17, 11, -2.7, .2, 2, '#ffd0a0', .8); I.em('obj')
    espada(I, (12, 20), (29, 3), w=4)
@icone('k-brado', 'amarelo', (16, 14))
def _(I):
    I.em('tras')
    for k in (1, -1): I.arco(16, 17, 14, (-.7 if k > 0 else math.pi-.7), (.7 if k > 0 else math.pi+.7), 2, '#ffffff', .9); I.arco(16, 17, 11, (-.5 if k > 0 else math.pi-.5), (.5 if k > 0 else math.pi+.5), 1.5, '#ffffff', .7)
    I.em('obj'); I.forma([(13, 7), (14, 1.5), (21, 0), (25, 3), (19, 4.5), (17, 8)], VERMELHO, curva=1)
    I.forma([(9, 27), (8, 14), (10.5, 8), (16, 5.5), (21.5, 8), (24, 14), (23, 27), (16, 30)], ACO, curva=1)
    I.forma([(9.5, 15), (22.5, 15), (22.5, 17.6), (9.5, 17.6)], ESCURO, borda=False)
    I.forma([(15, 6), (17, 6), (17, 29), (15, 29)], ACO[1:]+ACO[4:], luz=(-1, 0))
    for x, y in ((12, 21), (12, 24), (20, 21), (20, 24)): I.oval(x, y, .8, .8, ESCURO, borda=False)
@icone('k-carga', 'azul', (30, 2))
def _(I):
    I.em('tras')
    for i, (x, y) in enumerate(((2, 18), (8, 26), (12, 30), (0, 12))): I.traco([(x, y), (x+10-i, y-10+i)], 1, '#dff6ff', .85)
    I.em('obj'); I.haste((2, 30), (24, 8), 2.6, ('#4a0c0c', '#8a1a14', '#d23a24', '#ff7a54', '#ffc4a0'))
    I.forma([(4, 19), (13, 19), (13, 28), (11, 25.5), (6.5, 21)], ACO, curva=1); I.lamina((23, 9), (31, 1), 4, ACO)
@icone('k-giro', 'ciano', (16, 16))
def _(I):
    I.em('tras'); I.arco(16, 16, 15, -2.4, 1.4, 3, '#ffffff', .9); I.arco(16, 16, 15, .7, 4.0, 2, '#dcffff', .7); I.em('obj')
    espada(I, (21, 21), (4, 4), w=3.8, guarda=4.4, cabo=5); espada(I, (11, 21), (28, 4), w=3.8, guarda=4.4, cabo=5)
# ---------------- Centurião ----------------
@icone('c-golpe', 'laranja', (26, 6))
def _(I):
    I.em('tras'); I.brilho(25, 7, 9, '#ffffff', .9); I.em('obj')
    espada(I, (11, 21), (27, 5), w=5.6, guarda=4.6, cabo=5); I.em('frente'); I.faisca(26, 6, 4)
@icone('c-muralha', 'azul', (16, 14))
def _(I):
    I.forma([(6.5, 3), (25.5, 3), (26.5, 29.5), (5.5, 29.5)], OURO, luz=(-1, -.2))
    I.forma([(8.3, 4.8), (23.7, 4.8), (24.5, 27.7), (7.5, 27.7)], VERMELHO, luz=(-1, -.2))
    for a, b in (((16, 6), (16, 26.5)), ((9, 16), (23, 16))): I.haste(a, b, 1.5, OURO)
    I.oval(16, 16, 3.6, 3.6, OURO)
    I.em('frente')
    for x, y in ((11, 9), (21, 9), (11, 23), (21, 23)): I.faisca(x, y, 1.2, '#ffe680')
@icone('c-legiao', 'vermelho', (16, 6))
def _(I):
    I.haste((16, 31), (16, 4), 1.9, MADEIRA); I.haste((8, 8), (24, 8), 1.7, OURO)
    I.forma([(8.5, 9), (23.5, 9), (23.5, 22), (20, 25.5), (16, 22.5), (12, 25.5), (8.5, 22)], ('#3a0406', '#760a0e', '#c01a1a', '#f04a32', '#ff9a70'), luz=(-1, -.4))
    I.forma([(8.5, 20.5), (23.5, 20.5), (23.5, 22), (20, 25.5), (16, 22.5), (12, 25.5), (8.5, 22)], OURO, borda=False)
    I.oval(16, 14.5, 3.4, 3.4, OURO); I.oval(16, 14.5, 1.6, 1.6, VERMELHO); I.oval(16, 3.5, 2.6, 2.2, OURO)
    I.forma([(16, 3), (9, 1.5), (11, 4.5)], OURO, borda=False); I.forma([(16, 3), (23, 1.5), (21, 4.5)], OURO, borda=False)
# ---------------- Viking ----------------
@icone('v-atk', 'cinza', (26, 6))
def _(I): machado(I, (6, 31), (22, 5), lado=1, tam=1.2)
@icone('v-runa', 'ciano', (22, 2))
def _(I):
    I.forma([(8, 31), (7, 14), (10, 8), (17, 6), (23, 9), (25, 15), (25, 31)], PEDRA, curva=1, tex='pedra')
    I.em('frente'); I.brilho(16, 20, 9, '#5ae6f0', .6)
    for pts in (((16, 13), (16, 27)), ((16, 16), (20, 13)), ((16, 20), (12, 17)), ((16, 23), (20, 20))): I.traco(pts, 1.4, '#8af8ff'); I.traco(pts, .5, '#ffffff')
    I.em('obj'); raio(I, [(29, -1), (23, 5), (27, 6), (20, 12)], 1.6)
@icone('v-impeto', 'laranja', (16, 12))
def _(I):
    I.em('tras'); I.chama(14, 30, 26, 32, rampa=('#8a1404', '#e8500c', '#ff9a24', '#ffd860', '#ffffff')); I.em('obj')
    machado(I, (7, 30), (21, 6), lado=1, tam=1.05)
    I.em('frente')
    for y in (14, 20): I.traco([(25, y+3), (28, y), (31, y+3)], 1.3, '#fff4c0')
@icone('v-machado', 'azul', (16, 16))
def _(I):
    I.em('tras'); I.arco(16, 16, 15, -1.2, 2.4, 3.2, '#ffffff', .9); I.arco(16, 16, 12, 2.0, 4.6, 2.4, '#c0f4ff', .8); I.em('obj')
    machado(I, (8, 26), (21, 8), lado=-1, tam=1.1)
@icone('v-furia', 'vermelho', (16, 16))
def _(I):
    for k in (1, -1):
        pts = [(10, 15), (4, 13), (1, 6), (2.5, 1), (5, 6.5), (7.5, 10), (11, 11.5)]
        I.forma([(16+(x-16)*k, y) for x, y in pts], OSSO, curva=1)
    I.forma([(8, 28), (7.5, 16), (10, 10), (16, 7.5), (22, 10), (24.5, 16), (24, 28), (16, 30)], ACO, curva=1)
    I.forma([(7.4, 14.5), (24.6, 14.5), (24.6, 17), (7.4, 17)], OURO)
    I.oval(12, 20.5, 2.6, 1.9, ESCURO, borda=False); I.oval(20, 20.5, 2.6, 1.9, ESCURO, borda=False)
    I.forma([(14.8, 16), (17.2, 16), (17, 27), (15, 27)], ACO[1:])
    I.em('frente'); I.brilho(12, 20.5, 3, '#ff3020', 1); I.brilho(20, 20.5, 3, '#ff3020', 1); I.faisca(12, 20.5, 1, '#ffd0a0'); I.faisca(20, 20.5, 1, '#ffd0a0')
# ---------------- Anão ----------------
@icone('d-atk', 'azul', (18, 9))
def _(I):
    a, b = (11, 31.5), (19.5, 4); e = eixo(a, b); o = em(b, e, -6.2, 0); s = .82
    def P(u, n): return em(o, e, u*s, n*s)
    I.haste(a, em(o, e, 2, 0), 2.7, MADEIRA); I.haste(em(a, e, 1.5, 0), em(a, e, 8, 0), 3.2, COURO); I.oval(*a, 2, 2, OURO)
    for k in (1, -1):
        I.forma([P(-2.4, 2.6*k), P(-3.4, 5*k), P(-6, 8*k), P(-7.4, 10.8*k), P(-3.8, 12.3*k), P(0, 12.8*k), P(3.8, 12.3*k), P(7.4, 10.8*k), P(6, 8*k), P(3.4, 5*k), P(2.4, 2.6*k)], ACO, curva=1)
        I.forma([P(-7.4, 10.8*k), P(-3.8, 12.3*k), P(0, 12.8*k), P(3.8, 12.3*k), P(7.4, 10.8*k), P(5.6, 10*k), P(0, 11*k), P(-5.6, 10*k)], ACO[2:]+ACO[4:], borda=False, curva=1)
    I.forma([P(-4.4, -3), P(4.4, -3), P(4.4, 3), P(-4.4, 3)], ACO[:4]+ACO[3:4])
    for u in (-3.2, 3.2): I.haste(P(u, -3.4), P(u, 3.4), 1.5, OURO)
    I.forma([P(4.2, -1.6), P(9.4, 0), P(4.2, 1.6)], ACO)
    I.em('frente'); I.faisca(*P(.5, -11.5), 1.8)
@icone('d-martelo', 'laranja', (22, 10))
def _(I):
    I.em('tras'); I.brilho(21, 11, 13, '#fff0a0', .9); I.em('obj'); martelo(I, (5, 31), (20, 11), larg=15, esp=8)
    I.em('frente'); I.faisca(27, 4, 2.2); I.faisca(9, 6, 1.6); I.faisca(29, 19, 1.6)
@icone('d-pedra', 'marrom', (26, 4))
def _(I):
    I.em('tras')
    for i, (x, y) in enumerate(((24, 2), (28, 8), (30, 14))): I.traco([(x, y), (x+6, y-6)], 1.2, '#f8d490', .8)
    I.em('obj'); I.forma([(3, 22), (5, 10), (13, 4), (23, 6), (29, 14), (27, 24), (18, 29.5), (8, 28)], PEDRA_Q, curva=1, tex='pedra')
    I.traco([(14, 10), (17, 15), (15, 19), (18, 24)], .9, '#2a1a12', .9); I.traco([(17, 15), (22, 14)], .8, '#2a1a12', .9)
    I.forma([(1, 31), (2, 28), (5, 28), (6, 31.5)], PEDRA_Q, tex='pedra'); I.forma([(27, 31), (29, 28.5), (32, 30), (31, 32)], PEDRA_Q, tex='pedra')
@icone('d-forja', 'vermelho', (16, 10))
def _(I):
    I.em('tras'); I.brilho(16, 12, 14, '#ffd060', .9); I.em('obj')
    I.forma([(2, 16), (8, 14.5), (27, 14.5), (28, 19.5), (22, 20.5), (20.5, 24.5), (25, 29), (8, 29), (12.5, 24.5), (11, 20.5), (7.5, 19)], ('#08080e', '#1c1e2a', '#383c50', '#5e647e', '#9aa2bc'), curva=0)
    I.haste((9, 12.5), (23, 11.5), 3, ('#8a1404', '#e8500c', '#ff9a24', '#ffe070', '#ffffff'))
    I.em('frente'); I.faisca(10, 6, 1.8, '#fff4a0'); I.faisca(22, 4, 2.4, '#fff4a0'); I.faisca(27, 9, 1.4, '#fff4a0'); I.faisca(5, 9, 1.2, '#fff4a0')
@icone('d-erupcao', 'laranja', (16, 4))
def _(I):
    I.em('tras'); I.brilho(16, 8, 14, '#fff0a0', .9); I.em('obj')
    I.chama(16, 13, 13, 14)
    I.forma([(-1, 32), (10, 14), (13.5, 12.5), (18.5, 12.5), (22, 14), (33, 32)], PEDRA_Q, tex='pedra', luz=(-1, -.3))
    for pts in (((14, 13.5), (12, 19), (13, 24), (10, 31)), ((18, 13.5), (20, 20), (24, 26))): I.traco(pts, 1.6, '#ff8a1c'); I.traco(pts, .6, '#fff0a0')
    for x, y, r in ((6, 6, 1.8), (26, 4, 1.5), (24, 10, 1.2)): I.oval(x, y, r, r, PEDRA_Q)
# ---------------- Arcanista ----------------
@icone('a-atk', 'roxo', (20, 12))
def _(I):
    I.em('tras')
    for w, al in ((7, .35), (4.5, .6), (2.2, .9)): I.traco([(2, 30), (18, 14)], w, '#e8c0ff', al)
    I.em('obj'); I.oval(20, 12, 6.5, 6.5, ARCANO); I.oval(18.5, 10.5, 2.6, 2.6, ('#c690ff', '#e8d0ff', '#ffffff', '#ffffff', '#ffffff'), borda=False)
    I.em('frente'); I.faisca(27, 4, 2); I.faisca(8, 18, 1.4)
@icone('a-raio', 'rosa', (28, 3))
def _(I):
    I.em('frente'); I.traco([(20, 12), (33, -1)], 4.6, '#ff90c8', .8); I.traco([(20, 12), (33, -1)], 1.6, '#ffffff'); I.em('obj')
    I.haste((3, 31), (16, 16), 2.2, MADEIRA)
    for k in (1, -1): I.forma([(15, 17), (14+k*3, 13+k*1.2), (16+k*2.2, 11+k*2.2), (17.2, 15.5)], OURO, borda=k > 0)
    I.forma([(20.5, 6), (24.5, 10.5), (20.5, 15.5), (16.5, 11)], ARCANO, luz=(-1, -.6))
    I.forma([(20.5, 6), (24.5, 10.5), (20.5, 15.5)], ARCANO[:3], borda=False)
    I.em('frente'); I.faisca(20, 9, 1.6)
@icone('a-passo', 'azul', (16, 6))
def _(I):
    for cx, cy, rx, ry, rm in ((8, 26, 6, 2.6, ARCANO), (24, 25, 7, 3, ('#0a2048', '#1c5aa4', '#3ea2e8', '#9ae4ff', '#f0ffff'))):
        I.em('tras'); I.brilho(cx, cy-2, 7, rm[3], .7); I.em('obj')
        I.oval(cx, cy, rx, ry, rm); I.oval(cx, cy-.2, rx-1.9, ry-1.1, ('#06020e', '#140630', '#24104a', '#3a1a70', '#5a2a9a'), borda=False)
    I.arco(16.5, 25, 9.5, math.pi+.2, 2*math.pi-.5, 2.6, '#f4ecff', afina=False)
    a = 2*math.pi-.5; ex, ey = 16.5+math.cos(a)*9.5, 25+math.sin(a)*9.5; tx, ty = -math.sin(a), math.cos(a)
    I.forma([(ex+tx*4, ey+ty*4), (ex-ty*2.8, ey+tx*2.8), (ex+ty*2.8, ey-tx*2.8)], ('#8a6ac0', '#c8b0f0', '#f4ecff', '#ffffff', '#ffffff'))
    I.em('frente'); I.faisca(16, 8, 2.2); I.faisca(6, 12, 1.4); I.faisca(27, 10, 1.6)
@icone('a-cristal', 'roxo', (16, 8))
def _(I):
    for x, y, w, h in ((8.5, 31, 6.5, 17), (23.5, 31, 6.5, 15), (16, 32, 8.5, 28)): cristal(I, x, y, w, h)
    I.em('frente'); I.faisca(11, 9, 2.4); I.faisca(26, 13, 1.8)
@icone('a-vortice', 'escuro', (16, 16))
def _(I):
    I.em('tras'); I.brilho(16, 16, 15, '#b070ff', .8); I.em('obj')
    for i in range(4): crescente(I, 16, 16, 15-i*2.6, i*1.57, i*1.57+3.2, 3.2, ARCANO[1:] if i % 2 else ARCANO, borda=True)
    I.oval(16, 16, 4.2, 4.2, ('#000000', '#06020c', '#120624', '#2a0c4a', '#4a1a7a'))
    I.em('frente'); I.faisca(16, 16, 1.2, '#f0d8ff')
# ---------------- Pyromancer ----------------
@icone('p-atk', 'brasa', (16, 22))
def _(I):
    I.em('tras'); I.brilho(16, 21, 15, '#ff7a30', .55); I.em('obj')
    I.forma([(16, 30.5), (10.5, 29), (7, 25), (6, 19.5), (7.5, 14), (8, 7.5), (11, 12), (13.2, 7.6), (17, 1.2), (19.6, 8.4), (21.4, 11), (25, 5.8), (25.8, 13), (26.2, 19.5), (25, 25), (21.5, 29)],
            ('#6a0a04', '#c41e08', '#f05a10', '#ff9424', '#ffc850'), curva=1)
    I.forma([(16, 29.2), (11.6, 27.6), (9.6, 23.2), (10, 18), (11.8, 14.6), (13.4, 17.4), (15.6, 11.2), (18, 6), (19.4, 12.2), (21, 15.6), (22.4, 12.4), (23.2, 18.4), (22.6, 23.4), (20.4, 27.6)],
            ('#d03a0a', '#f8761a', '#ffaa2c', '#ffd24a', '#ffec90'), borda=False, curva=1)
    I.forma([(16, 28.4), (13, 27), (12, 23.6), (13.6, 19.6), (16, 14.6), (17.6, 19), (19.6, 21), (20, 24.6), (18.6, 27.4)],
            ('#ffd04a', '#ffe680', '#fff4b8', '#ffffff', '#ffffff'), borda=False, curva=1)
    I.em('frente'); I.faisca(6, 5, 1.4, '#ffd880'); I.faisca(27, 3, 1.2, '#ffd880')
@icone('p-cometa', 'vermelho', (22, 22))
def _(I):
    I.chama(21, 21, 14, 30, ang=-.785); I.oval(21, 21, 6, 6, ('#c4200a', '#f46a14', '#ffbc34', '#fff4a8', '#ffffff'))
    I.em('frente'); I.faisca(19, 19, 1.6)
@icone('p-passo', 'laranja', (8, 20))
def _(I):
    I.chama(10, 26, 12, 20, ang=-1.0); I.chama(17, 29, 10, 12, ang=-1.3); bota(I, 3, 0, ('#200a06', '#4a1810', '#7a2c18', '#a8482a', '#d07048'))
    I.em('frente'); I.faisca(29, 6, 1.8)
@icone('p-sopro', 'vermelho', (6, 26))
def _(I):
    I.em('tras'); I.brilho(18, 14, 14, '#ffd060', .8); I.em('obj')
    I.chama(3, 29, 19, 42, ang=.785); I.chama(3, 29, 11, 28, ang=.62, borda=False)
    I.em('frente'); I.faisca(27, 3, 1.8, '#fff4a0'); I.faisca(29, 12, 1.2, '#fff4a0')
@icone('p-meteoro', 'laranja', (28, 2))
def _(I):
    I.em('tras'); I.forma([(-1, 28), (33, 26), (33, 33), (-1, 33)], ('#2a0804', '#4a140a', '#6a2410', '#8a3414', '#aa4a1c'), borda=False); I.brilho(16, 28, 10, '#ffe070', .7); I.em('obj')
    for x, y, k in ((19, 16, 1), (7, 9, .6), (27, 5, .5)):
        I.chama(x, y, 10*k, 17*k, ang=-2.36); I.oval(x, y, 4.3*k, 4.3*k, PEDRA_Q, tex='pedra')
# ---------------- Clériga ----------------
@icone('s-atk', 'amarelo', (22, 10))
def _(I):
    I.em('tras'); I.brilho(21, 11, 12, '#ffffff', .9); I.em('obj'); I.haste((5, 30), (18, 15), 2.2, OURO)
    for k in (1, -1): I.forma([(18, 15), (16+k*4.5, 12-k*1.5), (19+k*3.8, 8+k*3.8), (19.5, 13.5)], OURO, borda=k > 0)
    I.oval(21.5, 10.5, 4.3, 4.3, ('#d48c1a', '#fff6b8', '#ffffff', '#ffffff', '#ffffff')); I.em('frente'); I.faisca(21.5, 10.5, 3)
@icone('s-lanca', 'amarelo', (28, 3))
def _(I):
    I.em('tras'); I.traco([(2, 30), (30, 2)], 7, '#ffffff', .45); I.em('obj')
    I.haste((2, 30), (21, 11), 2.1, OURO); I.forma([(18, 11), (21, 11), (21, 14), (19, 15), (17, 13)], OURO)
    I.lamina((20, 12), (31, 1), 5, ('#8a4a0c', '#d48c1a', '#f8cc44', '#fff6b8', '#ffffff'))
    I.em('frente'); I.faisca(28, 4, 3)
@icone('s-prece', 'amarelo', (16, 12))
def _(I):
    I.em('tras'); I.brilho(16, 11, 15, '#ffffff', .95)
    for x in (9, 16, 23): I.traco([(16, 19), (x, 2)], 2.2, '#ffffff', .6)
    I.em('obj')
    I.forma([(1, 21), (16, 24.5), (31, 21), (31, 25), (16, 29.5), (1, 25)], ('#2a0406', '#600c12', '#9a1c20', '#c83a32', '#e86a50'))
    I.forma([(2, 18.5), (9, 14.5), (15.4, 16.5), (16, 26), (9, 23.5), (2, 23.5)], PAGINA[1:], curva=1)
    I.forma([(30, 18.5), (23, 14.5), (16.6, 16.5), (16, 26), (23, 23.5), (30, 23.5)], PAGINA[:4], curva=1)
    I.forma([(15.2, 16), (16.8, 16), (16.6, 31), (15.4, 31)], ('#4a0a10', '#8a1420', '#c82a30', '#e85a50', '#ff9a80'), luz=(-1, 0))
    for y in (18.5, 20.5, 22.5): I.traco([(4.5, y+.4), (13.5, y-.8)], .6, '#9a8a6a', .9); I.traco([(18.5, y-.8), (27.5, y+.4)], .6, '#8a7a5a', .9)
    I.em('frente'); I.faisca(16, 9, 3.4)
@icone('s-solo', 'verde', (16, 12))
def _(I):
    I.em('tras'); I.brilho(16, 28, 13, '#d0ff90', .9); I.em('obj')
    I.forma([(13.8, 3), (18.2, 3), (18.2, 29), (13.8, 29)], OURO, luz=(-1, -.2)); I.forma([(7, 9.5), (25, 9.5), (25, 13.8), (7, 13.8)], OURO, luz=(-.3, -1))
    I.em('frente')
    for x, y, t in ((6, 21, 2.2), (26, 19, 2.6), (8, 4, 1.4), (25, 27, 1.6)): I.traco([(x-t, y), (x+t, y)], 1.3, '#eaffc0'); I.traco([(x, y-t), (x, y+t)], 1.3, '#eaffc0')
    I.faisca(16, 6, 2)
@icone('s-milagre', 'ciano', (16, 6))
def _(I):
    I.em('tras'); I.brilho(16, 12, 14, '#ffffff', .95); I.em('obj')
    asa(I, 14, 19, -1, 1.05, BRANCO); asa(I, 18, 19, 1, 1.05, BRANCO); I.oval(16, 20, 2.6, 3.4, OURO)
    I.em('frente'); c = I.c; c.new_path(); c.save(); c.translate(16, 5.5); c.scale(6, 2); c.arc(0, 0, 1, 0, 2*math.pi); c.restore(); c.set_line_width(1.5); c.set_source_rgb(*f('#ffe060')); c.stroke()
    I.faisca(16, 14, 3)
# ---------------- Arqueiro ----------------
@icone('q-atk', 'verde', (28, 4))
def _(I): arco_bow(I, (3, 12), (20, 29), curva=7); flecha(I, (6, 26), (30, 2))
@icone('q-lamina', 'ciano', (26, 6))
def _(I):
    crescente(I, 15, 17, 14, -2.6, .5, 4.4, GELO); crescente(I, 13, 20, 9, -2.4, .3, 3, GELO[1:])
    I.em('frente'); I.faisca(26, 9, 2.2); I.faisca(6, 6, 1.4)
@icone('q-salto', 'verde', (16, 6))
def _(I):
    I.em('tras')
    for y in (8, 14, 20): I.traco([(1, y+8), (7, y)], 1, '#eaffc0', .85)
    I.em('obj'); bota(I, 2, 0, COURO); asa(I, 12, 12, -1, .75, BRANCO)
@icone('q-leque', 'laranja', (4, 28))
def _(I):
    for ang in (-1.3, -.78, -.26): flecha(I, (4, 28), (4+math.cos(ang)*27, 28+math.sin(ang)*27))
@icone('q-chuva', 'azul', (16, 2), ang=.9)
def _(I):
    for x, y in ((3, 2), (13, -1), (22, 3), (8, 13), (18, 14)): flecha(I, (x, y), (x+9, y+13), w=1.2)
# ---------------- Samurai ----------------
@icone('m-atk', 'rosa', (28, 4))
def _(I): katana(I, (9, 23), (30, 2))
@icone('m-dois', 'vermelho', (16, 16))
def _(I):
    katana(I, (8, 24), (29, 3), curva=1.4)
    I.em('frente'); I.arco(30, 16, 22, 2.4, 3.7, 3, '#ffffff', 1); I.arco(16, 30, 22, -2.3, -.85, 3, '#ffffff', 1)
@icone('m-corrida', 'roxo', (30, 12), ang=-.2)
def _(I):
    I.em('tras')
    for i, y in enumerate((6, 11, 22, 27)): I.traco([(1, y+2), (13+i*2, y)], 1.1, '#f2d0ff', .85)
    I.em('obj'); katana(I, (6, 21), (31, 13), curva=1.2)
@icone('m-ruptura', 'laranja', (16, 26))
def _(I):
    I.em('tras'); I.brilho(16, 26, 12, '#fff0a0', 1); I.em('obj')
    I.forma([(-1, 24), (33, 22), (33, 33), (-1, 33)], PEDRA_Q, tex='pedra', luz=(-.2, -1))
    I.em('frente')
    for pts in (((16, 24), (10, 27), (5, 26), (1, 30)), ((16, 24), (21, 28), (28, 27), (32, 31)), ((16, 24), (15, 29), (17, 33))): I.traco(pts, 2.2, '#ff8a1c'); I.traco(pts, .9, '#fff4b0')
    I.em('obj'); katana(I, (13.5, 7.5), (17, 26), w=4.6, curva=0, cabo=6.5)
@icone('m-lua', 'roxo', (10, 8))
def _(I):
    crescente(I, 15, 15, 13, 1.2, 5.3, 8, ('#5a4a3a', '#a8957a', '#e0d0b0', '#fff4d8', '#ffffff'))
    I.em('frente'); I.traco([(2, 30), (30, 2)], 2.6, '#ffffff'); I.traco([(2, 30), (30, 2)], 5, '#ff90c8', .45)
    I.faisca(22, 22, 1.6); I.faisca(27, 27, 1.2)

# ---------------- Monge ----------------
def cajado(I, a, b, w=2.4):
    e = eixo(a, b); L = math.hypot(b[0]-a[0], b[1]-a[1])
    I.forma([em(a, e, 0, -w/2), em(a, e, L, -w/2), em(a, e, L, w/2), em(a, e, 0, w/2)], MADEIRA, luz=(-.3, -1))
    for u0 in (0, L-3.2): I.forma([em(a, e, u0, -w/2-.5), em(a, e, u0+3.2, -w/2-.5), em(a, e, u0+3.2, w/2+.5), em(a, e, u0, w/2+.5)], OURO)
@icone('g-atk', 'laranja', (27, 5))
def _(I): cajado(I, (4, 28), (28, 4), 3); I.em('frente'); I.faisca(27, 5, 2.4)
@icone('g-chi', 'azul', (26, 12))
def _(I):
    I.em('tras'); I.brilho(24, 15, 11, '#c0f4ff', .9); I.em('obj')
    crescente(I, 13, 16, 13, -1.25, 1.25, 4.6, GELO); crescente(I, 8, 16, 9, -1.1, 1.1, 3, GELO[1:])
    cajado(I, (1, 22), (25, 13), 2.6)
    I.em('frente'); I.traco([(14, 16), (31, 12)], 2.2, '#ffffff'); I.faisca(29, 12, 2.2)
@icone('g-vento', 'ciano', (16, 6))
def _(I):
    I.em('tras')
    for y in (6, 12, 19, 25): I.traco([(1, y+3), (12, y)], 1.1, '#e4ffff', .9)
    I.em('obj'); bota(I, 3, 0, ('#3a0c04', '#7a2408', '#c44a10', '#f08030', '#ffc880'))
    I.em('frente'); I.arco(10, 30, 16, -1.3, -.5, 2, '#ffffff', .9)
@icone('g-tremor', 'marrom', (16, 26))
def _(I):
    I.em('tras'); I.brilho(16, 25, 12, '#ffe6a0', .9); I.em('obj')
    I.forma([(-1, 24), (33, 22), (33, 33), (-1, 33)], PEDRA_Q, tex='pedra', luz=(-.2, -1))
    I.em('frente')
    for pts in (((16, 24), (9, 27), (4, 26), (0, 30)), ((16, 24), (22, 28), (29, 27), (33, 31)), ((16, 24), (15, 29), (18, 33))): I.traco(pts, 2, '#3a2410'); I.traco(pts, .8, '#ffe6a0')
    for x, y, r in ((6, 19, 3.2), (26, 18, 3.6), (11, 14, 2.2), (22, 12, 2.4)): I.oval(x, y, r, r*.8, ('#8a7a66', '#b8a890', '#dccfb8', '#f4ecdc', '#ffffff'), borda=False)
    I.em('obj'); cajado(I, (15, 2), (16.5, 25), 3)
@icone('g-mil', 'brasa', (28, 16))
def _(I):
    I.em('tras')
    for y, x0 in ((6, 9), (11, 3), (16, 6), (21, 2), (26, 10)): I.traco([(x0, y), (31, y)], 1.6, '#ff2a1a'); I.traco([(x0+5, y), (31, y)], .7, '#ffe0a0')
    I.em('obj'); cajado(I, (1, 20), (22, 12), 2.6)
    I.em('frente')
    for x, y in ((30, 6), (31, 16), (29, 26)): I.faisca(x, y, 1.8)
# ---------------- Poções ----------------
VIDRO = ('#24323e', '#5e7888', '#9cbac8', '#dcf0f8', '#ffffff')
LIQUIDO = {'vida': ('#3a0410', '#8a0c1c', '#d4202a', '#ff5a4a', '#ffb0a0'), 'mana': ('#0a0c48', '#1a2aa0', '#2f66e8', '#5ab4ff', '#c0ecff')}
def frasco(I, tipo, cx=16, cy=19.6, r=10, nivel=15.2):
    liq = LIQUIDO[tipo]
    I.forma([(13.6, 1.6), (18.4, 1.6), (18.8, 5.2), (13.2, 5.2)], MADEIRA, curva=1)
    I.forma([(12.9, 5.4), (19.1, 5.4), (19.1, 11.8), (12.9, 11.8)], VIDRO, luz=(-1, -.1))
    I.oval(cx, cy, r, r, VIDRO)
    t0 = math.asin(max(-1, min(1, (nivel-cy)/r))); arco = [(cx+math.cos(t0+(math.pi-2*t0)*i/30)*(r-1.1), cy+math.sin(t0+(math.pi-2*t0)*i/30)*(r-1.1)) for i in range(31)]
    I.forma(arco, liq, luz=(-.5, -1))
    I.oval(cx, nivel+.2, math.sqrt(max(1, (r-1.1)**2-(nivel-cy)**2)), 1.3, liq[2:]+liq[4:], borda=False)
    I.oval(16, 5.6, 4.1, 1.5, VIDRO)
    I.em('frente')
    I.brilho(cx+1, cy+3, 6, liq[4], .55)
    I.arco(cx, cy, r-1.8, math.pi*1.08, math.pi*1.42, 1.5, '#ffffff', .95)
    I.oval(cx-5.2, cy-2.6, .9, .9, ('#ffffff',)*5, borda=False)
    for x, y, rr in ((cx+3, cy+4, .9), (cx-1.5, cy+6, .6), (cx+5, cy, .5)): I.oval(x, y, rr, rr, (liq[3], liq[4], '#ffffff', '#ffffff', '#ffffff'), borda=False)
    I.traco([(14.2, 6.6), (14.2, 10.8)], .8, '#ffffff', .85)
    I.em('obj')
@icone('pocao-vida', 'verde', (16, 14))
def _(I): I.em('tras'); I.brilho(16, 19, 14, '#ff8a70', .55); I.em('obj'); frasco(I, 'vida')
@icone('pocao-mana', 'roxo', (16, 14))
def _(I): I.em('tras'); I.brilho(16, 19, 14, '#7ac8ff', .55); I.em('obj'); frasco(I, 'mana')
for _t in ('vida', 'mana'):
    _o = Icone('cinza', seed=90+len(_t)); frasco(_o, _t); I['obj-'+_t] = _o.fim(sem_fundo=True)
GERAL = {'h': 'pocao-vida'}
ITENS = {'pocao-de-vida': 'obj-vida', 'pocao-de-mana': 'obj-mana'}

TECLAS = {'glad': 'k-atk k-corte k-brado k-carga k-giro', 'cent': 'k-atk c-golpe k-brado c-muralha c-legiao', 'viking': 'v-atk v-runa v-impeto v-machado v-furia',
          'dwarf': 'd-atk d-martelo d-pedra d-forja d-erupcao', 'mage': 'a-atk a-raio a-passo a-cristal a-vortice', 'pyro': 'p-atk p-cometa p-passo p-sopro p-meteoro',
          'clerig': 's-atk s-lanca s-prece s-solo s-milagre', 'arch': 'q-atk q-lamina q-salto q-leque q-chuva', 'sam': 'm-atk m-dois m-corrida m-ruptura m-lua', 'monk': 'g-atk g-chi g-vento g-tremor g-mil'}
if __name__ == '__main__':
    import base64, io, json
    nomes = list(I); col = 8; folha = Image.new('RGBA', (col*N, -(-len(nomes)//col)*N))
    for i, k in enumerate(nomes): folha.paste(I[k], (i % col*N, i//col*N))
    b = io.BytesIO(); folha.save(b, 'WEBP', lossless=True, quality=100, method=6)
    pos = {k: [i % col*N, i//col*N] for i, k in enumerate(nomes)}
    teclas = {id: dict(zip(('space', 'q', 'e', 'r', 'f'), v.split())) for id, v in TECLAS.items()}
    Path(sys.argv[2]).write_text('// Gerado por arte/icones.py: ícones das habilidades em pixel art pintada, 34×34 com moldura.\nconst ICONES={src:"data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode() + '",n:' + str(N) + ',pos:' + json.dumps(pos, separators=(',', ':')) + ',teclas:' + json.dumps(teclas, separators=(',', ':')) + ',geral:' + json.dumps(GERAL) + ',itens:' + json.dumps(ITENS) + '};\n')
    folha.save(sys.argv[3]) if len(sys.argv) > 3 else None
    print(len(nomes), 'ícones,', b.tell()//1024, 'KB')
