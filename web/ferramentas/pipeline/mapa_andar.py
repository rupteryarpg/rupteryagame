"""Andares de baixo do Cemitério (3 a 8): mapas médios em grade de 2 m, no estilo das Catacumbas, gerados por semente.
python3 mapa_andar.py [n ...]  ->  out/andar<n>/mapa.json e planta.png (sem números: todos os andares da tabela a partir do 3)

Cada andar tem 3 x 3 vagas de sala ligadas por corredores de 4 m (árvore aleatória + dois atalhos):
- a sala de chegada fica embaixo, no meio, com o portal de volta para a Guilda (área segura);
- a sala do chefe fica em cima, no meio, maior, com o portão do próximo andar na parede do fundo
  (o jogo tranca o portão até o chefe cair);
- as outras salas têm as tocas dos monstros do andar (andares.json), mais fortes perto do chefe.
Coordenadas do three.js: x leste, z sul. A célula (i, j) tem o centro em x = X0 + 1 + 2i, z = Z0 + 1 + 2j."""
import os, sys, json, math, random
from mapa_comum import Mapa, P2

AQUI = os.path.dirname(os.path.abspath(__file__))
TAB = json.load(open(os.path.join(AQUI, 'andares.json')))['andares']
NX, NZ, CEL = 33, 30, 2.0
X0, Z0 = -NX * CEL / 2, -NZ * CEL / 2
cx = lambda i: X0 + CEL / 2 + CEL * i
cz = lambda j: Z0 + CEL / 2 + CEL * j
NOMES = {
    'ritual': ['Salão das Velas Negras', 'Círculo de Invocação', 'Biblioteca Proibida', 'Capela Profanada', 'Câmara dos Sigilos', 'Galeria dos Nichos', 'Sala dos Sarcófagos'],
    'carmesim': ['Salão Carmesim', 'Adega de Sangue', 'Galeria dos Retratos', 'Câmara dos Caixões', 'Capela Rubra', 'Cripta da Família', 'Corredor dos Véus'],
    'ossos': ['Ossuário', 'Muralha de Crânios', 'Fosso dos Ossos', 'Capela dos Ossos', 'Galeria dos Nichos', 'Câmara do Pó', 'Sala das Urnas'],
    'peste': ['Poço da Peste', 'Câmara Pútrida', 'Esgoto Antigo', 'Sala dos Enfermos', 'Galeria Afogada', 'Cripta Úmida', 'Covas Rasas'],
}
PECA_TOCA = {'Zumbi': 'SM_Env_Cat_Floor_Grave_01', 'Carnical': 'SM_Env_Cat_Floor_Hole_01', 'Vampiro': 'SM_Prop_Coffin_Open_01',
             'Necromante': 'SM_Prop_Cat_Sigil_01', 'Esqueleto': 'SM_Env_Cat_Floor_Grave_01'}
# quantas tocas de cada monstro por andar (o primeiro da lista é o mais comum)
PESO_TOCAS = [7, 5, 4, 3, 2]


def gerar(A):
    n = A['n']
    M = Mapa(A.get('seed', 900 + n))
    rnd = M.rnd
    tema = A.get('tema', 'ritual')
    G = [['1'] * NX for _ in range(NZ)]
    ZONA = [[None] * NX for _ in range(NZ)]
    # ---------------------------------------------------------- salas: 3 x 3 vagas
    VW, VH = NX // 3, NZ // 3
    salas = {}
    nomes = list(NOMES.get(tema, NOMES['ritual'])); rnd.shuffle(nomes)
    for r in range(3):
        for c in range(3):
            chefe, chegada = (r == 0 and c == 1), (r == 2 and c == 1)
            w = VW - 2 if chefe else rnd.randint(5, VW - 3)
            h = VH - 1 if chefe else (6 if chegada else rnd.randint(4, VH - 3))
            i0 = c * VW + 1 + (0 if chefe else rnd.randint(0, VW - 2 - w))
            j0 = r * VH + (0 if chefe else 1 + rnd.randint(0, max(0, VH - 2 - h)))
            if chegada:
                j0 = NZ - h - 1
            zid = 'chefe' if chefe else 'chegada' if chegada else f's{r}{c}'
            nome = 'Covil do ' + A['chefe']['nome'] if chefe else 'Escadaria' if chegada else nomes.pop()
            salas[(r, c)] = dict(id=zid, nome=nome, i0=i0, j0=j0, i1=i0 + w - 1, j1=j0 + h - 1)
    for s in salas.values():
        for j in range(s['j0'], s['j1'] + 1):
            for i in range(s['i0'], s['i1'] + 1):
                G[j][i] = '0'; ZONA[j][i] = s['id']

    def centro(s):
        return (s['i0'] + s['i1']) // 2, (s['j0'] + s['j1']) // 2

    def cavar(a, b):
        """Corredor de 2 células (4 m) em L entre os centros de duas salas."""
        (ia, ja), (ib, jb) = centro(a), centro(b)
        cantos = [(ia, ja), (ib, ja), (ib, jb)] if rnd.random() < 0.5 else [(ia, ja), (ia, jb), (ib, jb)]
        for (p0, q0), (p1, q1) in zip(cantos[:-1], cantos[1:]):
            for i in range(min(p0, p1), max(p0, p1) + 2):
                for j in range(min(q0, q1), max(q0, q1) + 2):
                    if 0 < i < NX - 1 and 0 < j < NZ - 1 and G[j][i] == '1':
                        G[j][i] = '0'; ZONA[j][i] = 'corredor'
    # árvore aleatória sobre a grade 3 x 3 (a chegada é a raiz) e dois atalhos; o chefe fica no fim de um ramo
    viz = lambda rc: [(rc[0] + dr, rc[1] + dc) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= rc[0] + dr < 3 and 0 <= rc[1] + dc < 3]
    feitos, arestas, fila = {(2, 1)}, [], [(2, 1)]
    while len(feitos) < 9:
        a = rnd.choice(fila)
        livres = [b for b in viz(a) if b not in feitos and not (b == (0, 1) and len(feitos) < 7)]
        if not livres:
            fila.remove(a) if len(fila) > 1 and all(b in feitos for b in viz(a)) else None
            if all(all(b in feitos for b in viz(x)) for x in fila):
                livres2 = [(x, b) for x in feitos for b in viz(x) if b not in feitos]
                a, b = rnd.choice(livres2)
            else:
                continue
        else:
            b = rnd.choice(livres)
        feitos.add(b); fila.append(b); arestas.append((a, b))
    extras = [(a, b) for a in salas for b in viz(a) if a < b and (a, b) not in arestas and (b, a) not in arestas and (0, 1) not in (a, b)]
    rnd.shuffle(extras)
    for a, b in arestas + extras[:2]:
        cavar(salas[a], salas[b])

    solido = lambda i, j: not (0 <= i < NX and 0 <= j < NZ) or G[j][i] == '1'
    chao = lambda i, j: 0 <= i < NX and 0 <= j < NZ and G[j][i] == '0'
    aberto = lambda i, j: 0 <= i < NX and 0 <= j < NZ and G[j][i] in '02'
    ch, cg = salas[(0, 1)], salas[(2, 1)]
    ic_ch, jc_ch = centro(ch)
    # tudo alcançável a partir da chegada
    ini = centro(cg)
    fila, visto = [ini], {ini}
    while fila:
        i, j = fila.pop()
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (i + di, j + dj)
            if q not in visto and chao(*q):
                visto.add(q); fila.append(q)
    n_chao = sum(row.count('0') for row in G)
    assert len(visto) == n_chao, (n, len(visto), n_chao)

    ocupado = set()
    # ---------------------------------------------------------- chegada: portal de volta para a Guilda, na parede sul da escadaria
    xp = (cx(cg['i0']) + cx(cg['i1'])) / 2
    zp = cz(cg['j1']) - 0.2
    PORTAL = dict(id='cidade', x=round(xp, 3), z=round(zp, 3), r=round(math.pi, 4), destino='cidade')
    M.put('SM_Bld_Portal_01', PORTAL['x'], PORTAL['z'], PORTAL['r'])
    for sx in (-1, 1):
        for bx, by, rr_ in ((sx * 1.29, 0.0, 0.36), (sx * 1.62, -1.05, 0.2)):
            M.circle(PORTAL['x'], PORTAL['z'], PORTAL['r'], rr_, bx, by)
    for j in range(cg['j1'] - 1, cg['j1'] + 1):
        for i in range(cg['i0'], cg['i1'] + 1):
            if abs(cx(i) - xp) < 2.4:
                ocupado.add((i, j))
    inicio = [round(xp, 3), round(zp - 3.4, 3), math.pi]
    # ---------------------------------------------------------- sala do chefe: portão do próximo andar na parede norte
    xg = (cx(ch['i0']) + cx(ch['i1'])) / 2
    zg = cz(ch['j0']) - 0.15
    prox = next((t for t in TAB if t['n'] == n + 1), None)
    PORTAO = dict(id='portao', x=round(xg, 3), z=round(zg, 3), r=0.0, destino=prox['mapa'] if prox else None, chefe=True)
    M.put('SM_Bld_Portal_01' if prox else 'SM_Bld_Portal_Sealed_01', PORTAO['x'], PORTAO['z'], 0.0)
    for sx in (-1, 1):
        for bx, by, rr_ in ((sx * 1.29, 0.0, 0.36), (sx * 1.62, -1.05, 0.2)):
            M.circle(PORTAO['x'], PORTAO['z'], 0.0, rr_, bx, by)
    for j in range(ch['j0'], ch['j0'] + 2):
        for i in range(ch['i0'], ch['i1'] + 1):
            if abs(cx(i) - xg) < 2.4:
                ocupado.add((i, j))
    chefe = dict(A['chefe'], x=round(xg, 3), z=round((cz(ch['j0']) + cz(ch['j1'])) / 2 + 1.0, 3))
    # ---------------------------------------------------------- tocas: em todas as salas menos chegada e chefe
    alvo_salas = [s for k, s in salas.items() if k not in ((0, 1), (2, 1))]
    # profundidade: quanto mais perto do chefe, mais forte (linha 0 > linha 1 > linha 2)
    lo, hi = A['niveis']
    def faixa(s):
        r = int(s['id'][1]) if s['id'].startswith('s') else 1
        t = {0: (0.55, 1.0), 1: (0.25, 0.75), 2: (0.0, 0.5)}[r]
        a, b = lo + round((hi - lo) * t[0]), lo + round((hi - lo) * t[1])
        return [a, max(a, b)]
    tocas = []
    pedidos = []
    for k, tipo in enumerate(A['monstros']):
        pedidos += [tipo] * PESO_TOCAS[min(k, len(PESO_TOCAS) - 1)]
    rnd.shuffle(pedidos)
    def celulas_livres(s, folga=1):
        return [(i, j) for j in range(s['j0'] + folga, s['j1'] + 1 - folga) for i in range(s['i0'] + folga, s['i1'] + 1 - folga)
                if chao(i, j) and (i, j) not in ocupado]
    k = 0
    for tipo in pedidos:
        s = alvo_salas[k % len(alvo_salas)]; k += 1
        cels = celulas_livres(s) or celulas_livres(s, 0)
        cels = [c for c in cels if all(abs(c[0] - t['i']) + abs(c[1] - t['j']) > 2 for t in tocas)] or cels
        if not cels:
            continue
        i, j = rnd.choice(cels)
        r = rnd.choice([0, P2, math.pi, -P2])
        tocas.append(dict(id=len(tocas), tipo=tipo, nivel=faixa(s), x=cx(i), z=cz(j), r=round(r, 4), zona=s['id'], i=i, j=j))
        ocupado.add((i, j))
        p = PECA_TOCA.get(tipo)
        if p and p.startswith('SM_Env_'):
            M.tile(p, cx(i), cz(j), r)
        elif p:
            M.put(p, cx(i), cz(j), r)
    # dois guardas na sala do chefe
    for dx in (-3, 3):
        i, j = ic_ch + dx, jc_ch + 1
        if chao(i, j) and (i, j) not in ocupado:
            tipo = A['monstros'][0]
            tocas.append(dict(id=len(tocas), tipo=tipo, nivel=[hi, hi], x=cx(i), z=cz(j), r=0.0, zona='chefe', i=i, j=j))
            ocupado.add((i, j)); M.put('SM_Prop_Cat_Sigil_01', cx(i), cz(j), 0.0)
    for t in tocas:
        t.pop('i'); t.pop('j')
    # ---------------------------------------------------------- piso
    for j in range(NZ):
        for i in range(NX):
            if not chao(i, j) or (i, j) in M.tiles:
                continue
            if (cx(i), cz(j)) in M.tiles:
                continue
            u = rnd.random()
            p = 'SM_Env_Cat_Floor_01' if u < 0.3 else 'SM_Env_Cat_Floor_05' if u < 0.52 else 'SM_Env_Cat_Floor_06' if u < 0.7 else 'SM_Env_Cat_Floor_02' if u < 0.84 else 'SM_Env_Cat_Floor_03' if u < 0.97 else 'SM_Env_Cat_Floor_04'
            M.tile(p, cx(i), cz(j))
    # ---------------------------------------------------------- paredes, tampas e quinas
    LADOS = [((0, -1), 0.0), ((0, 1), math.pi), ((-1, 0), P2), ((1, 0), -P2)]
    faces = []
    for j in range(NZ):
        for i in range(NX):
            if not aberto(i, j):
                continue
            for (di, dj), r in LADOS:
                if solido(i + di, j + dj):
                    faces.append(dict(i=i, j=j, r=r, x=cx(i) + di * CEL / 2, z=cz(j) + dj * CEL / 2, zona=ZONA[j][i] or 'corredor'))
    PAREDES = {'ritual': ['SM_Env_Cat_Wall_Niche_02', 'SM_Env_Cat_Wall_01', 'SM_Env_Cat_Wall_Candles_01'],
               'carmesim': ['SM_Env_Cat_Wall_Shackles_01', 'SM_Env_Cat_Wall_01', 'SM_Env_Cat_Wall_Niche_01'],
               'ossos': ['SM_Env_Cat_Wall_Ossuary_01', 'SM_Env_Cat_Wall_Niche_02', 'SM_Env_Cat_Wall_01'],
               'peste': ['SM_Env_Cat_Wall_02', 'SM_Env_Cat_Wall_Niche_01', 'SM_Env_Cat_Wall_01']}[tema]
    cont = {}
    for f in faces:
        key = (f['zona'], f['r']); kk = cont[key] = cont.get(key, -1) + 1
        frente, u = f['r'] == 0.0, rnd.random()
        if not frente and abs(f['r']) != P2:
            p = 'SM_Env_Cat_Wall_02' if u < 0.12 else 'SM_Env_Cat_Wall_01'
        elif kk % 4 == 0:
            p = 'SM_Env_Cat_Wall_Torch_01'
        elif f['zona'] == 'corredor':
            p = 'SM_Env_Cat_Wall_Niche_01' if u < 0.18 else 'SM_Env_Cat_Wall_02' if u < 0.32 else 'SM_Env_Cat_Wall_01'
        else:
            p = PAREDES[0] if (frente and u < 0.4) else PAREDES[1] if u < 0.75 else PAREDES[2]
        M.put(p, f['x'], f['z'], f['r'])
    for j in range(-1, NZ + 1):
        for i in range(-1, NX + 1):
            if not solido(i, j):
                continue
            if any(aberto(i + di, j + dj) for di in (-1, 0, 1) for dj in (-1, 0, 1)):
                M.put('SM_Env_Cat_Top_01', cx(i), cz(j), rnd.choice([0, P2, math.pi, -P2]))
            for fx in (-1, 1):
                for fz in (-1, 1):
                    if aberto(i + fx, j) and aberto(i, j + fz):
                        r = {(-1, 1): 0.0, (1, 1): P2, (1, -1): math.pi, (-1, -1): -P2}[(fx, fz)]
                        M.put('SM_Env_Cat_Quoin_01', cx(i) + fx * CEL / 2, cz(j) + fz * CEL / 2, r)

    # ---------------------------------------------------------- objetos por sala
    def livre(i, j):
        return chao(i, j) and (i, j) not in ocupado and all(chao(i + di, j + dj) for di in (-1, 0, 1) for dj in (-1, 0, 1))

    def por(p, i, j, r=None, raio=None, **kw):
        d = M.put(p, cx(i), cz(j), rnd.choice([0, P2, math.pi, -P2]) if r is None else r, **kw)
        ocupado.add((i, j))
        if raio:
            M.circ.append([d['x'], d['z'], raio])
        return d
    PROPS = {'ritual': [('SM_Prop_Cat_Brazier_01', .42), ('SM_Prop_Cat_Candelabra_01', None), ('SM_Prop_Cat_Lectern_01', .4), ('SM_Prop_Candles_01', None), ('SM_Prop_Cat_Urns_01', .45)],
             'carmesim': [('SM_Prop_Coffin_01', .5), ('SM_Prop_Cat_Candelabra_01', None), ('SM_Prop_Cat_Urns_01', .45), ('SM_Prop_Candles_01', None), ('SM_Prop_Cat_Brazier_01', .42)],
             'ossos': [('SM_Prop_Skull_Pile_01', .45), ('SM_Prop_Bones_01', None), ('SM_Prop_Skull_Pike_01', .3), ('SM_Prop_Cat_Brazier_01', .42), ('SM_Prop_Cat_Urns_01', .45)],
             'peste': [('SM_Prop_Cat_Rubble_01', .5), ('SM_Prop_Bones_01', None), ('SM_Prop_Coffin_Open_01', .5), ('SM_Prop_Cat_Brazier_01', .42), ('SM_Prop_Skull_Pile_01', .45)]}[tema]
    for key, s in salas.items():
        area = (s['i1'] - s['i0'] + 1) * (s['j1'] - s['j0'] + 1)
        quantos = max(2, area // 9)
        cels = [(i, j) for j in range(s['j0'], s['j1'] + 1) for i in range(s['i0'], s['i1'] + 1) if livre(i, j)]
        rnd.shuffle(cels)
        for (i, j) in cels[:quantos]:
            p, raio = rnd.choice(PROPS)
            por(p, i, j, raio=raio)
        if key == (0, 1):  # o covil: colunas, braseiros e estandartes
            for dx in (-4, 4):
                for dz in (-1, 2):
                    i, j = ic_ch + dx, jc_ch + dz
                    if livre(i, j):
                        d = por('SM_Prop_Cat_Column_01', i, j, 0.0)
                        M.circ.append([d['x'], d['z'], 0.5])
            for dx in (-2, 2):
                i, j = ic_ch + dx, ch['j0']
                if chao(i, j) and (i, j) not in ocupado:
                    M.put('SM_Prop_Cat_Banner_01', cx(i), cz(j) - CEL / 2 + 0.05, 0.0)
        if key == (2, 1):
            for dx in (-2, 2):
                i, j = centro(cg)[0] + dx, cg['j1'] - 1
                if chao(i, j):
                    por('SM_Prop_Cat_Candelabra_01', i, j, 0.0)
    restos = [(i, j) for j in range(NZ) for i in range(NX) if ZONA[j][i] == 'corredor' and chao(i, j) and (i, j) not in ocupado]
    for (i, j) in rnd.sample(restos, k=min(6, len(restos))):
        por('SM_Prop_Bones_01' if rnd.random() < 0.6 else 'SM_Prop_Cat_Rubble_01', i, j)

    grade = ''.join(''.join(row) for row in G)
    zonas = [dict(id=s['id'], nome=s['nome'], x0=cx(s['i0']) - 1, z0=cz(s['j0']) - 1, x1=cx(s['i1']) + 1, z1=cz(s['j1']) + 1) for s in salas.values()]
    mapa = dict(nome=A['nome'], andar=n, tile=CEL, limites=dict(x=-X0, z=-Z0), inicio=inicio,
                tiles=list(M.tiles.values()), itens=M.items, covas=[], tendas=[], tocas=tocas, portais=[PORTAL, PORTAO], chefe=chefe,
                grade=dict(x0=X0, z0=Z0, cel=CEL, nx=NX, nz=NZ, s=grade), zonas=zonas, colisao=dict(circulos=M.circ, caixas=M.boxes))
    out = os.path.join(AQUI, 'out', f'andar{n}')
    os.makedirs(out, exist_ok=True)
    json.dump(mapa, open(os.path.join(out, 'mapa.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
    print(f'andar {n}:', A['nome'], '·', len(mapa['tiles']), 'pisos', len(M.items), 'itens', len(tocas), 'tocas', 'chão', n_chao)
    planta(mapa, G, os.path.join(out, 'planta.png'))
    return mapa


def planta(mapa, G, caminho):
    try:
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt
    except Exception:
        return
    fig, ax = plt.subplots(figsize=(7, 6.4))
    for j in range(NZ):
        for i in range(NX):
            ax.add_patch(plt.Rectangle((cx(i) - 1, cz(j) - 1), 2, 2, color={'0': '#8c877d', '1': '#1c1a18', '2': '#4a4038'}[G[j][i]]))
    cores = {'Zumbi': '#7f7', 'Carnical': '#fff', 'Necromante': '#7ff', 'Vampiro': '#f55', 'Esqueleto': '#ffd'}
    for t in mapa['tocas']:
        ax.text(t['x'], t['z'], t['tipo'][0], color=cores.get(t['tipo'], '#fff'), ha='center', va='center', fontsize=9, weight='bold')
    for p in mapa['portais']:
        ax.plot(p['x'], p['z'], 's', ms=10, color='#6cf' if p['id'] == 'cidade' else '#fc3')
    c = mapa['chefe']; ax.plot(c['x'], c['z'], '*', ms=18, color='#f0f')
    for z in mapa['zonas']:
        ax.text((z['x0'] + z['x1']) / 2, z['z0'] + 0.8, z['nome'], color='#ffe', ha='center', fontsize=6)
    for x_, z_, r_ in mapa['colisao']['circulos']:
        ax.add_patch(plt.Circle((x_, z_), r_, fill=False, color='#f44', lw=.5))
    ax.set_xlim(X0, -X0); ax.set_ylim(-Z0, Z0); ax.set_aspect('equal'); ax.set_title(f"Andar {mapa['andar']}: {mapa['nome']}")
    fig.savefig(caminho, dpi=90, bbox_inches='tight'); plt.close(fig)


if __name__ == '__main__':
    pedidos = [int(a) for a in sys.argv[1:]] or [t['n'] for t in TAB if t['n'] >= 3]
    for A in TAB:
        if A['n'] in pedidos:
            gerar(A)
