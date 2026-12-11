"""Mapa das Catacumbas (níveis 25 a 50): grade de células de 2 m, salas ligadas por corredores de 4 m, cavados na rocha.
Coordenadas do three.js: x leste, z sul. A célula (i, j) tem o centro em x = -39 + 2i, z = -35 + 2j.
Grade: '0' chão, '1' rocha, '2' vão sem chão (a escada da saída). As paredes ficam na divisa chão/rocha (face olhando
para o chão), cada célula de rocha encostada no chão ganha a tampa escura e cada quina saliente ganha um pilar.
Escreve out/catacumba/mapa.json (lido pelo jogo) e out/catacumba/planta.png (conferência)."""
import os, json, math, random
from mapa_comum import Mapa, P2

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'catacumba')
NX, NZ, CEL, X0, Z0 = 40, 36, 2.0, -40.0, -36.0
cx = lambda i: X0 + CEL / 2 + CEL * i
cz = lambda j: Z0 + CEL / 2 + CEL * j
M = Mapa(2512)
rnd = M.rnd

# ---------------------------------------------------------------- salas e corredores (i0, j0, i1, j1 inclusivos)
SALAS = {
    'toca': ('Toca dos Carniçais', (2, 2, 11, 9)),
    'ritual': ('Salão do Ritual', (15, 1, 26, 8)),
    'biblioteca': ('Biblioteca Profana', (30, 2, 37, 9)),
    'galeria': ('Galeria dos Nichos', (3, 11, 5, 22)),
    'encruzilhada': ('Encruzilhada', (16, 13, 23, 20)),
    'ossuario': ('Ossuário', (29, 13, 37, 21)),
    'cripta': ('Cripta dos Sarcófagos', (2, 24, 10, 32)),
    'escadaria': ('Escadaria', (15, 27, 24, 33)),
    'capela': ('Capela das Velas', (29, 26, 37, 33)),
}
CORREDORES = [(11, 29, 14, 30), (25, 29, 28, 30), (19, 21, 20, 26), (4, 23, 5, 23), (6, 16, 15, 17), (24, 16, 28, 17),
              (33, 22, 34, 25), (33, 10, 34, 12), (19, 9, 20, 12), (12, 4, 14, 5), (27, 4, 29, 5), (4, 10, 5, 10)]
G = [['1'] * NX for _ in range(NZ)]
ZONA = [[None] * NX for _ in range(NZ)]
for zid, (_, (i0, j0, i1, j1)) in SALAS.items():
    for j in range(j0, j1 + 1):
        for i in range(i0, i1 + 1):
            G[j][i] = '0'; ZONA[j][i] = zid
for (i0, j0, i1, j1) in CORREDORES:
    for j in range(j0, j1 + 1):
        for i in range(i0, i1 + 1):
            G[j][i] = '0'; ZONA[j][i] = ZONA[j][i] or 'corredor'
for i in (19, 20):
    G[34][i] = '2'   # vão da escada que sobe para o cemitério

solido = lambda i, j: not (0 <= i < NX and 0 <= j < NZ) or G[j][i] == '1'
chao = lambda i, j: 0 <= i < NX and 0 <= j < NZ and G[j][i] == '0'
aberto = lambda i, j: 0 <= i < NX and 0 <= j < NZ and G[j][i] in '02'

# todas as células de chão alcançáveis a partir da escadaria (conferência)
fila, visto = [(19, 30)], {(19, 30)}
while fila:
    i, j = fila.pop()
    for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q = (i + di, j + dj)
        if q not in visto and chao(*q):
            visto.add(q); fila.append(q)
n_chao = sum(row.count('0') for row in G)
assert len(visto) == n_chao, (len(visto), n_chao)

# ---------------------------------------------------------------- pontos de surgimento (tocas): tipo e nível
TOCAS_DEF = [
    ('Zumbi', (20, 20), [(4, 30), (8, 26), (8, 31), (4, 14), (4, 19), (31, 28), (35, 31)]),
    ('Carnical', (30, 30), [(17, 14), (22, 19), (31, 15), (35, 19), (33, 20), (4, 4), (9, 7), (6, 8)]),
    ('Necromante', (45, 50), [(17, 5), (24, 5)]),
    ('Necromante', (40, 45), [(32, 6), (35, 4)]),
    # mais pontos (os ids de cima não mudam): zumbis na cripta, na capela, na galeria e na encruzilhada; carniçais na toca,
    # no ossuário e na encruzilhada; mais um necromante no ritual e outro na biblioteca
    ('Zumbi', (20, 20), [(3, 27), (31, 32), (33, 27), (4, 22), (20, 14)]),
    ('Carnical', (30, 30), [(10, 5), (3, 8), (36, 16), (30, 20), (17, 19)]),
    ('Necromante', (45, 50), [(20, 7)]),
    ('Necromante', (40, 45), [(31, 8)]),
]
PECA_TOCA = {'Zumbi': 'SM_Env_Cat_Floor_Grave_01', 'Carnical': 'SM_Env_Cat_Floor_Hole_01', 'Necromante': None}
tocas, ocupado = [], set()
for tipo, nv, cels in TOCAS_DEF:
    for (i, j) in cels:
        assert chao(i, j), (tipo, i, j)
        r = rnd.choice([0, P2, math.pi, -P2])
        tocas.append(dict(id=len(tocas), tipo=tipo, nivel=list(nv), x=cx(i), z=cz(j), r=round(r, 4), zona=ZONA[j][i]))
        ocupado.add((i, j))
        if PECA_TOCA[tipo]:
            M.tile(PECA_TOCA[tipo], cx(i), cz(j), r)
        else:
            M.put('SM_Prop_Cat_Sigil_01', cx(i), cz(j), r)

# ---------------------------------------------------------------- piso
for j in range(NZ):
    for i in range(NX):
        if not chao(i, j) or (i, j) in ocupado:
            continue
        u = rnd.random()
        z = ZONA[j][i]
        p = 'SM_Env_Cat_Floor_01' if u < 0.3 else 'SM_Env_Cat_Floor_05' if u < 0.52 else 'SM_Env_Cat_Floor_06' if u < 0.7 else 'SM_Env_Cat_Floor_02' if u < 0.84 else 'SM_Env_Cat_Floor_03' if u < (0.98 if z in ('toca', 'ossuario', 'cripta') else 0.97) else 'SM_Env_Cat_Floor_04'
        M.tile(p, cx(i), cz(j))

# ---------------------------------------------------------------- paredes, tampas e pilares de quina
LADOS = [((0, -1), 0.0), ((0, 1), math.pi), ((-1, 0), P2), ((1, 0), -P2)]   # rocha ao norte -> face olha para o sul (r = 0)...
faces = []
for j in range(NZ):
    for i in range(NX):
        if not aberto(i, j):
            continue
        for (di, dj), r in LADOS:
            if solido(i + di, j + dj):
                x, z = cx(i) + di * CEL / 2, cz(j) + dj * CEL / 2
                faces.append(dict(i=i, j=j, di=di, dj=dj, r=r, x=x, z=z, zona=ZONA[j][i] or 'escadaria'))


def escolher_face(f, k):
    zona, r = f['zona'], f['r']
    frente = r == 0.0          # olha para a câmera: é a que aparece inteira
    lado = abs(r) == P2
    u = rnd.random()
    if G[f['j']][f['i']] == '2':
        return 'SM_Env_Cat_Wall_01'
    if not frente and not lado:
        return 'SM_Env_Cat_Wall_02' if u < 0.12 else 'SM_Env_Cat_Wall_01'
    if zona == 'corredor':
        return 'SM_Env_Cat_Wall_Torch_01' if k % 4 == 0 else 'SM_Env_Cat_Wall_Niche_01' if u < 0.18 else 'SM_Env_Cat_Wall_02' if u < 0.32 else 'SM_Env_Cat_Wall_01'
    if zona == 'galeria' or zona == 'cripta':
        return 'SM_Env_Cat_Wall_Torch_01' if k % 4 == 0 else 'SM_Env_Cat_Wall_Niche_01' if u < 0.55 else 'SM_Env_Cat_Wall_Niche_02' if u < 0.8 else 'SM_Env_Cat_Wall_01'
    if zona == 'ossuario':
        return 'SM_Env_Cat_Wall_Torch_01' if k % 4 == 0 else 'SM_Env_Cat_Wall_Ossuary_01' if (frente and u < 0.75) else 'SM_Env_Cat_Wall_Niche_02' if u < 0.4 else 'SM_Env_Cat_Wall_01'
    if zona == 'capela' or zona == 'escadaria':
        return 'SM_Env_Cat_Wall_Candles_01' if k % 3 == 0 and frente else 'SM_Env_Cat_Wall_Torch_01' if k % 3 == 1 else 'SM_Env_Cat_Wall_01' if u < 0.7 else 'SM_Env_Cat_Wall_Niche_02'
    if zona == 'toca':
        return 'SM_Env_Cat_Wall_Shackles_01' if (frente and u < 0.18) else 'SM_Env_Cat_Wall_Torch_01' if k % 5 == 0 else 'SM_Env_Cat_Wall_02' if u < 0.55 else 'SM_Env_Cat_Wall_01'
    if zona == 'encruzilhada':
        return 'SM_Env_Cat_Wall_Torch_01' if k % 3 == 0 else 'SM_Env_Cat_Wall_Ossuary_01' if (frente and u < 0.3) else 'SM_Env_Cat_Wall_Gate_01' if u < 0.4 else 'SM_Env_Cat_Wall_01'
    if zona == 'ritual':
        return 'SM_Env_Cat_Wall_Torch_01' if k % 3 == 0 else 'SM_Env_Cat_Wall_Niche_02' if u < 0.3 else 'SM_Env_Cat_Wall_01'
    if zona == 'biblioteca':
        return 'SM_Env_Cat_Wall_Torch_01' if k % 4 == 0 else 'SM_Env_Cat_Wall_01'
    return 'SM_Env_Cat_Wall_01'


cont = {}
for f in faces:
    key = (f['zona'], f['r'])
    k = cont[key] = cont.get(key, -1) + 1
    f['p'] = escolher_face(f, k)
    M.put(f['p'], f['x'], f['z'], f['r'])
# portões falsos (galerias que não se visitam) em paredes compridas de frente
for (i, j) in [(9, 15), (27, 15), (13, 26), (30, 25)]:
    for f in faces:
        if f['i'] == i and f['j'] == j and f['r'] == 0.0:
            M.items = [it for it in M.items if not (it['x'] == round(f['x'], 3) and it['z'] == round(f['z'], 3) and it['p'].startswith('SM_Env_Cat_Wall'))]
            M.put('SM_Env_Cat_Wall_Gate_01', f['x'], f['z'], 0.0)
tampas = 0
for j in range(NZ):
    for i in range(NX):
        if not solido(i, j) or not (0 <= i < NX and 0 <= j < NZ):
            continue
        if any(aberto(i + di, j + dj) for di in (-1, 0, 1) for dj in (-1, 0, 1)):
            M.put('SM_Env_Cat_Top_01', cx(i), cz(j), rnd.choice([0, P2, math.pi, -P2]))
            tampas += 1
        # quinas salientes: os dois vizinhos da quina são abertos
        for fx in (-1, 1):
            for fz in (-1, 1):
                if aberto(i + fx, j) and aberto(i, j + fz):
                    r = {(-1, 1): 0.0, (1, 1): P2, (1, -1): math.pi, (-1, -1): -P2}[(fx, fz)]
                    M.put('SM_Env_Cat_Quoin_01', cx(i) + fx * CEL / 2, cz(j) + fz * CEL / 2, r)

# ---------------------------------------------------------------- objetos por sala
def livre(i, j, folga=0):
    if not chao(i, j) or (i, j) in ocupado:
        return False
    return all(chao(i + di, j + dj) for di in range(-folga, folga + 1) for dj in range(-folga, folga + 1))


def por(p, i, j, r=None, dx=0.0, dz=0.0, marca=True, **kw):
    if r is None:
        r = rnd.choice([0, P2, math.pi, -P2])
    d = M.put(p, cx(i) + dx, cz(j) + dz, r, **kw)
    if marca:
        ocupado.add((i, j))
    return d


def sarcofago(i, j, aberto_=False, rot=0.0):
    p = 'SM_Prop_Cat_Sarcophagus_Open_01' if aberto_ else 'SM_Prop_Cat_Sarcophagus_01'
    por(p, i, j, rot, dx=1.0 if abs(rot) < 0.1 or abs(abs(rot) - math.pi) < 0.1 else 0.0, dz=0.0 if abs(rot) < 0.1 or abs(abs(rot) - math.pi) < 0.1 else 1.0)
    ocupado.add((i + 1, j) if abs(rot) < 0.1 or abs(abs(rot) - math.pi) < 0.1 else (i, j + 1))
    x, z = M.items[-1]['x'], M.items[-1]['z']
    if abs(rot) < 0.1 or abs(abs(rot) - math.pi) < 0.1:
        M.boxes.append(dict(x0=round(x - 1.12, 3), x1=round(x + 1.12, 3), z0=round(z - 0.55, 3), z1=round(z + 0.55, 3)))
    else:
        M.boxes.append(dict(x0=round(x - 0.55, 3), x1=round(x + 0.55, 3), z0=round(z - 1.12, 3), z1=round(z + 1.12, 3)))


def coluna(i, j, dx=1.0, dz=1.0):
    d = por('SM_Prop_Cat_Column_01', i, j, 0.0, dx=dx, dz=dz)
    M.circ.append([d['x'], d['z'], 0.5])


def braseiro(i, j):
    d = por('SM_Prop_Cat_Brazier_01', i, j)
    M.circ.append([d['x'], d['z'], 0.42])


def encosto(p, i, j, prof=0.3, col=None):
    """Objeto encostado na parede norte (face que olha para a câmera) da célula (i, j)."""
    d = por(p, i, j, 0.0, dz=-CEL / 2 + prof)
    if col:
        M.boxes.append(dict(x0=round(d['x'] - col[0], 3), x1=round(d['x'] + col[0], 3), z0=round(cz(j) - CEL / 2, 3), z1=round(cz(j) - CEL / 2 + col[1], 3)))
    return d


# escadaria (chegada): portal de volta, escada, candelabros, dois sarcófagos e estandartes
PORTAL = dict(id='cemiterio', x=0.0, z=30.0, r=round(math.pi, 4), destino='cemiterio')
M.put('SM_Bld_Portal_01', PORTAL['x'], PORTAL['z'], PORTAL['r'])
for (i, j) in [(18, 32), (19, 32), (20, 32), (21, 32), (19, 31), (20, 31), (18, 31), (21, 31), (19, 33), (20, 33), (18, 33), (21, 33)]:
    ocupado.add((i, j))
M.put('SM_Bld_Cat_Stairs_01', 0.0, 32.0, math.pi)
c, s_ = math.cos(PORTAL['r']), math.sin(PORTAL['r'])
for sx in (-1, 1):
    for bx, by, rr_ in ((sx * 1.29, 0.0, 0.36), (sx * 1.62, -1.05, 0.2)):
        lx, lz = bx, -by
        M.circ.append([round(PORTAL['x'] + lx * c + lz * s_, 3), round(PORTAL['z'] - lx * s_ + lz * c, 3), rr_])
for i in (16, 23):
    por('SM_Prop_Cat_Candelabra_01', i, 31, 0.0)
sarcofago(15, 28, False, 0.0)
sarcofago(23, 28, False, math.pi)
for i in (17, 22):
    encosto('SM_Prop_Cat_Banner_01', i, 27, 0.0)
por('SM_Prop_Cat_Rubble_01', 24, 33)
por('SM_Prop_Candles_01', 15, 33)

# cripta dos sarcófagos: duas fileiras, alguns abertos, velas e caixões
for k, (i, j) in enumerate([(3, 25), (7, 25), (3, 28), (7, 28), (3, 32), (6, 32)]):
    if livre(i, j) and livre(i + 1, j):
        sarcofago(i, j, k % 3 == 1, 0.0 if k % 2 == 0 else math.pi)
por('SM_Prop_Coffin_Open_01', 10, 27, 0.4)
por('SM_Prop_Coffin_01', 10, 24, -0.3)
por('SM_Prop_Candles_01', 6, 29)
por('SM_Prop_Skull_Pile_01', 2, 30)
por('SM_Prop_Cat_Urns_01', 10, 32)

# galeria dos nichos: ossos no chão e velas
por('SM_Prop_Bones_01', 3, 12)
por('SM_Prop_Candles_01', 5, 17)
por('SM_Prop_Cat_Rubble_01', 3, 21)

# toca dos carniçais: entulho, ossos e caixões quebrados
for (i, j) in [(2, 2), (11, 2), (2, 9), (7, 3), (11, 9)]:
    if livre(i, j):
        por('SM_Prop_Cat_Rubble_01' if (i + j) % 2 else 'SM_Prop_Bones_01', i, j)
por('SM_Prop_Coffin_Open_01', 8, 5, 1.1)
por('SM_Prop_Skull_Pile_01', 3, 6)
por('SM_Prop_Bones_01', 6, 5)

# encruzilhada: quatro colunas, dois braseiros e um ralo no meio
for (i, j) in [(17, 15), (21, 15), (17, 18), (21, 18)]:
    coluna(i, j, 1.0, 0.0)
braseiro(16, 17)
braseiro(23, 16)
por('SM_Prop_Skull_Pike_01', 19, 13, 0.0)
por('SM_Prop_Skull_Pike_01', 20, 13, 0.0)

# ossuário: pilhas de crânios, ossos e velas
for (i, j) in [(30, 13), (36, 13), (30, 21), (37, 17), (33, 16)]:
    if livre(i, j):
        por('SM_Prop_Skull_Pile_01', i, j)
for (i, j) in [(32, 18), (36, 15), (29, 18)]:
    if livre(i, j):
        por('SM_Prop_Bones_01', i, j)
braseiro(34, 14)

# capela das velas: candelabros, urnas, um sarcófago aberto e caixões
for (i, j) in [(30, 27), (36, 27), (30, 33), (36, 33)]:
    por('SM_Prop_Cat_Candelabra_01', i, j, 0.0)
sarcofago(32, 30, True, 0.0)
por('SM_Prop_Cat_Urns_01', 29, 31)
por('SM_Prop_Cat_Urns_01', 37, 29)
por('SM_Prop_Candles_01', 34, 27)
por('SM_Prop_Coffin_01', 37, 31, 0.2)

# salão do ritual: altar no fundo, colunas, braseiros, estandartes e candelabros
d = por('SM_Prop_Cat_Altar_01', 20, 2, 0.0, dx=1.0, dz=-0.3)
ocupado.add((21, 2))
M.boxes.append(dict(x0=round(d['x'] - 1.0, 3), x1=round(d['x'] + 1.0, 3), z0=round(d['z'] - 0.5, 3), z1=round(d['z'] + 0.5, 3)))
for (i, j) in [(16, 3), (24, 3), (16, 7), (24, 7)]:
    coluna(i, j, 1.0, 0.0)
braseiro(19, 4)
braseiro(22, 4)
for i in (18, 23):
    encosto('SM_Prop_Cat_Banner_01', i, 1, 0.0)
por('SM_Prop_Cat_Candelabra_01', 15, 1, 0.0)
por('SM_Prop_Cat_Candelabra_01', 26, 1, 0.0)
por('SM_Prop_Skull_Pile_01', 15, 8)
por('SM_Prop_Skull_Pile_01', 26, 8)

# biblioteca profana: estantes na parede norte, atris, velas
for i in (31, 33, 36):
    encosto('SM_Prop_Cat_Bookshelf_01', i, 2, 0.26, col=(0.98, 0.52))
por('SM_Prop_Cat_Lectern_01', 33, 7, 0.3)
por('SM_Prop_Cat_Lectern_01', 36, 7, -0.4)
por('SM_Prop_Candles_01', 30, 9)
por('SM_Prop_Cat_Urns_01', 37, 9)

# corredores: entulho e ossos aqui e ali
for (i, j) in [(13, 29), (26, 30), (19, 23), (7, 16), (26, 17), (33, 23), (34, 11), (20, 10), (13, 4), (28, 5)]:
    if livre(i, j) and rnd.random() < 0.8:
        por('SM_Prop_Bones_01' if rnd.random() < 0.6 else 'SM_Prop_Cat_Rubble_01', i, j)

# teias nos cantos de dentro (só nas paredes que olham para a câmera)
for (i, j, sx) in [(2, 24, -1), (10, 24, 1), (15, 1, -1), (26, 1, 1), (29, 13, -1), (37, 13, 1), (30, 2, -1), (3, 11, -1), (29, 26, -1)]:
    M.put('SM_Prop_Cobweb_01', cx(i) + sx * 0.85, cz(j) - 0.95, 0.0 if sx > 0 else math.pi, y=1.45)

# ---------------------------------------------------------------- saída
grade = ''.join(''.join(row) for row in G)
zonas = [dict(id=k, nome=v[0], x0=cx(v[1][0]) - 1, z0=cz(v[1][1]) - 1, x1=cx(v[1][2]) + 1, z1=cz(v[1][3]) + 1) for k, v in SALAS.items()]
patrulhas = [dict(toca=t['id']) for t in tocas if t['id'] not in (2, 9, 13, 15, 17, 21, 25, 29, 30)]  # 22 de começo, o resto surge
mapa = dict(nome='Catacumbas', tile=CEL, limites=dict(x=-X0, z=-Z0), inicio=[0.0, 26.6, math.pi],
            tiles=list(M.tiles.values()), itens=M.items, covas=[], tendas=[], tocas=tocas, patrulhas=patrulhas, portais=[PORTAL],
            grade=dict(x0=X0, z0=Z0, cel=CEL, nx=NX, nz=NZ, s=grade), zonas=zonas,
            colisao=dict(circulos=M.circ, caixas=M.boxes))
os.makedirs(OUT, exist_ok=True)
json.dump(mapa, open(os.path.join(OUT, 'mapa.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
cnt = {}
for t in list(M.tiles.values()) + M.items:
    cnt[t['p']] = cnt.get(t['p'], 0) + 1
print('mapa', len(mapa['tiles']), 'pisos', len(M.items), 'itens', len(faces), 'faces', tampas, 'tampas', len(tocas), 'tocas',
      len(M.circ), 'círculos', len(M.boxes), 'caixas', 'chão', n_chao)
print(json.dumps(dict(sorted(cnt.items(), key=lambda kv: -kv[1]))))

if __name__ == '__main__':
    try:
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt
        fig, ax = plt.subplots(figsize=(10, 9))
        for j in range(NZ):
            for i in range(NX):
                col = {'0': '#8c877d', '1': '#1c1a18', '2': '#4a4038'}[G[j][i]]
                ax.add_patch(plt.Rectangle((cx(i) - 1, cz(j) - 1), 2, 2, color=col))
        for it in M.items:
            p = it['p']
            if 'Wall' in p:
                c2 = {'Torch': '#ff8a2a', 'Candles': '#ffd27a', 'Niche': '#b9ae97', 'Ossuary': '#e6dcc2', 'Gate': '#3a6aff', 'Shackles': '#c04040'}
                cc = next((v for k, v in c2.items() if k in p), '#6e6a64')
                ax.plot([it['x'] - 0.9 * math.cos(it['r']), it['x'] + 0.9 * math.cos(it['r'])],
                        [it['z'] + 0.9 * math.sin(it['r']), it['z'] - 0.9 * math.sin(it['r'])], color=cc, lw=3)
            elif 'Top' in p or 'Quoin' in p:
                continue
            else:
                ax.plot(it['x'], it['z'], 'o', ms=4, color='#5fd' if 'Sigil' in p else '#fc6' if 'Portal' in p else '#c8c')
        for t in tocas:
            ax.text(t['x'], t['z'], t['tipo'][0], color={'Zumbi': '#7f7', 'Carnical': '#fff', 'Necromante': '#7ff'}[t['tipo']], ha='center', va='center', fontsize=9, weight='bold')
        for z in zonas:
            ax.text((z['x0'] + z['x1']) / 2, z['z0'] + 0.6, z['nome'], color='#ffe', ha='center', fontsize=7)
        for x_, z_, r_ in M.circ:
            ax.add_patch(plt.Circle((x_, z_), r_, fill=False, color='#f44'))
        for b in M.boxes:
            ax.add_patch(plt.Rectangle((b['x0'], b['z0']), b['x1'] - b['x0'], b['z1'] - b['z0'], fill=False, color='#f44'))
        ax.set_xlim(X0, -X0); ax.set_ylim(-Z0, Z0); ax.set_aspect('equal'); ax.set_facecolor('#000')
        fig.savefig(os.path.join(OUT, 'planta.png'), dpi=110, bbox_inches='tight')
        print('planta', os.path.join(OUT, 'planta.png'))
    except Exception as e:
        print('sem planta:', e)
