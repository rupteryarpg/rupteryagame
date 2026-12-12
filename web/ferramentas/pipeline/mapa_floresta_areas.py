"""Grandes Estepes (goblins, orcs ferais e trolls): seis áreas ligadas pelas laterais (src/floresta/tabela.js diz os níveis, os
monstros e os chefes). O mapa é montado em duas etapas, para não ficar bagunçado:

1. Esqueleto: a planta da área numa grade de 2 m. Trilhas de terra com bordas e cantos (a chegada no sul, a trilha de volta no
   oeste, a trilha mata adentro no leste), a clareira do acampamento no centro, o covil do chefe e as clareiras de caça,
   onde ficam os bandos. Nada de árvore nesses lugares.
2. Cenário de acordo com a planta: o chão (terra só nas trilhas e clareiras, com as peças de borda e de canto do FlorestaKit;
   mata no resto, em manchas e não tile a tile), uma faixa de mata fechada na beira do mapa, bosques organizados entre as
   trilhas (cada bosque com as suas espécies) e o miúdo (samambaias, flores, cogumelos) na orla das clareiras.

Quanto mais longe da chegada (para o norte e para o leste), mais fortes os monstros, e cada ponto solta um bando de 2 ou 3.
Não usa o Blender: só as peças do FlorestaKit e do CidadeKit.

Uso: python3 mapa_floresta_areas.py  -> grava web/src/dados/mapa_floresta1.json ... mapa_floresta6.json
Coordenadas do three.js (x leste, z sul). Área jogável: |x| <= 32, |z| <= 22."""
import os, json, math
from mapa_comum import Mapa, P2

DIR = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(os.path.dirname(DIR))
PI = math.pi
LX, LZ = 32, 22          # meia largura e meia altura da área jogável
FX, FZ = 46, 36          # até onde vai o chão de fora (a câmera vê além da borda)
SUL_LIVRE = 9            # ao sul desta linha (z maior), nada alto: a câmera fica ao sul do herói


def tabela():
    """Lê src/floresta/tabela.js (o mesmo arquivo que o jogo e o servidor usam)."""
    txt = open(os.path.join(WEB, 'src', 'floresta', 'tabela.js'), encoding='utf8').read()
    return json.loads(txt[txt.index('{'):txt.rindex('}') + 1])


# temas: densidade da mata (distância entre árvores nos bosques), espécies dos bosques e o miúdo de cada área
TEMAS = {
    'estepe': dict(selva=0.2, passo=5.2, faixa=3.6, especies=('oak', 'forest', 'oak', 'palm'), tendas=5, palicada=False, fogo=1, pedras=6, troncos=3,
                   flores=14, mato=0.6, ossos=1, mancha=0.30),
    'orla': dict(selva=0.6, passo=4.4, faixa=3.4, especies=('forest', 'jungle', 'palm', 'oak'), tendas=4, palicada=False, fogo=1, pedras=5, troncos=4,
                 flores=12, mato=0.9, ossos=1, mancha=0.40, caldeirao=True),
    'acampamento': dict(selva=0.4, passo=4.6, faixa=3.4, especies=('pine', 'forest', 'jungle'), tendas=6, palicada=True, fogo=2, pedras=5, troncos=4,
                        flores=5, mato=0.7, ossos=3, mancha=0.45),
    'mata': dict(selva=1.0, passo=3.6, faixa=3.0, especies=('jungle', 'kapok', 'palm', 'jungle'), tendas=0, palicada=False, fogo=1, pedras=6, troncos=7,
                 flores=8, mato=1.3, ossos=2, mancha=0.60),
    'charco': dict(selva=0.7, passo=4.0, faixa=3.2, especies=('pine', 'jungle', 'kapok'), tendas=0, palicada=False, fogo=1, pedras=14, troncos=9,
                   flores=3, mato=1.1, ossos=8, mancha=0.70),
    'coracao': dict(selva=1.0, passo=3.6, faixa=3.0, especies=('kapok', 'jungle', 'palm', 'jungle'), tendas=2, palicada=True, fogo=2, pedras=8, troncos=6,
                    flores=6, mato=1.2, ossos=6, mancha=0.65),
}
ESPECIES = {
    'oak': ['SM_Env_Tree_Oak_01', 'SM_Env_Tree_Oak_02'],
    'forest': ['SM_Env_Tree_Forest_01'],
    'pine': ['SM_Env_Tree_Pine_Big_01', 'SM_Env_Tree_Pine_Big_02'],
    'birch': ['SM_Env_Tree_Birch_01'],
    'jungle': ['SM_Env_Tree_Jungle_01'],
    'kapok': ['SM_Env_Tree_Kapok_01'],
    'palm': ['SM_Env_Tree_Palm_01', 'SM_Env_Tree_Palm_02'],
}
ESCALA = {'SM_Env_Tree_Kapok_01': (.8, 1.0), 'SM_Env_Tree_Palm_01': (.9, 1.15), 'SM_Env_Tree_Palm_02': (.9, 1.15)}
RAIO_ARVORE = {'SM_Env_Tree_Pine_Big_01': .45, 'SM_Env_Tree_Pine_Big_02': .45, 'SM_Env_Tree_Forest_01': .5, 'SM_Env_Tree_Birch_01': .3,
               'SM_Env_Tree_Oak_01': .5, 'SM_Env_Tree_Oak_02': .5,
               'SM_Env_Tree_Jungle_01': .4, 'SM_Env_Tree_Kapok_01': .7, 'SM_Env_Tree_Palm_01': .22, 'SM_Env_Tree_Palm_02': .22}
DIRT, BORDA, CANTO, DENTRO = ('SM_Env_Forest_Dirt_01', 'SM_Env_Forest_Dirt_Edge_01', 'SM_Env_Forest_Dirt_Corner_01',
                               'SM_Env_Forest_Dirt_Inner_01')
MATA = ('SM_Env_Forest_Ground_01', 'SM_Env_Forest_Ground_02')
# lado da terra numa peça de borda, pelo giro (r = 0: a terra fica ao norte da peça)
GIRO_BORDA = {(0, -2): 0.0, (-2, 0): P2, (0, 2): PI, (2, 0): -P2}
# peça de canto (terra só num quarto): r = 0 com a terra a noroeste
GIRO_CANTO = {(-2, -2): 0.0, (-2, 2): P2, (2, 2): PI, (2, -2): -P2}
# canto de dentro (terra em três quartos, mata só num): r = 0 com a terra ao norte e a oeste
GIRO_DENTRO = {((0, -2), (-2, 0)): 0.0, ((-2, 0), (0, 2)): P2, ((0, 2), (2, 0)): PI, ((2, 0), (0, -2)): -P2}


def ruido(semente):
    """Manchas suaves (alguns metros) para o chão e os bosques: soma de senos com fases sorteadas."""
    import random
    r = random.Random(semente)
    ondas = [(r.uniform(.12, .3), r.uniform(.12, .3), r.uniform(0, 6.28), r.uniform(0, 6.28)) for _ in range(4)]
    return lambda x, z: sum(math.sin(x * a + p) * math.sin(z * b + q) for a, b, p, q in ondas) / 4 + .5


def planta(n, total):
    """Etapa 1: o esqueleto. Devolve as células de terra, as clareiras (centro, covil e caça) e o desenho das trilhas."""
    centro, raio_centro = (0, -2), 8
    ultimo = n == total
    covil = (0.0, -14.0) if ultimo else (22.0, -12.0)
    terra = set()

    def faixa(xs, zs):
        for x in xs:
            for z in zs:
                terra.add((x, z))
    # a chegada (sul) até o centro: 3 peças de largura
    faixa((-2, 0, 2), range(centro[1], FZ + 1, 2))
    # trilha de volta (oeste) e trilha mata adentro (leste): continuam para fora do mapa
    if n > 1:
        faixa(range(-FX, 1, 2), (-2, 0, 2))
    if not ultimo:
        faixa(range(0, FX + 1, 2), (-2, 0, 2))
        faixa((20, 22), range(int(covil[1]), 1, 2))      # o atalho do covil, saindo da trilha do leste
    else:
        faixa((-2, 0, 2), range(int(covil[1]), centro[1] + 1, 2))
    for (cx, cz, rr) in ((centro[0], centro[1], raio_centro), (covil[0], covil[1], 6.2)):
        for x in range(-LX, LX + 1, 2):
            for z in range(-LZ, LZ + 1, 2):
                if math.hypot(x - cx, z - cz) <= rr:
                    terra.add((x, z))
    # sem dentes: uma célula de mata espremida entre terra (dos dois lados opostos, ou em três lados) vira terra.
    # As quinas para dentro (terra em dois lados vizinhos) ficam com a peça de canto de dentro.
    mudou = True
    while mudou:
        mudou = False
        for x in range(-FX, FX + 1, 2):
            for z in range(-FZ, FZ + 1, 2):
                if (x, z) in terra:
                    continue
                n_, s_, w_, e_ = ((x + dx, z + dz) in terra for dx, dz in ((0, -2), (0, 2), (-2, 0), (2, 0)))
                if (n_ and s_) or (w_ and e_) or n_ + s_ + w_ + e_ >= 3:
                    terra.add((x, z))
                    mudou = True
    # clareiras de caça (capim, sem árvore): onde os bandos ficam. Rasas no sul e no oeste, fundas no norte e no leste.
    caca = [(-20.0, 11.0, 6.0), (-20.0, -12.0, 6.0), (17.0, 12.0, 6.0)]
    if ultimo:
        caca.append((20.0, -12.0, 6.0))
    else:
        caca.append((-2.0, -17.0, 4.6))
    return dict(terra=terra, centro=centro, raio_centro=raio_centro, covil=covil, caca=caca)


def gerar(area, total):
    n, tema = area['n'], TEMAS[area['tema']]
    M = Mapa(4000 + n * 77)
    rnd = M.rnd
    P = planta(n, total)
    terra, centro, covil, caca = P['terra'], P['centro'], P['covil'], P['caca']
    ocupados = {}        # (x, z, raio) por quadrado de 6 m: peças não caem umas em cima das outras

    def ocupado(x, z, r):
        gx, gz = int(x // 6), int(z // 6)
        return any(math.hypot(x - a, z - b) < r + c for i in (-1, 0, 1) for j in (-1, 0, 1)
                   for a, b, c in ocupados.get((gx + i, gz + j), ()))

    def reservar(x, z, r):
        if r > 5.5:       # peça grande: marca nos quadrados que ela cobre
            for i in range(int((x - r) // 6), int((x + r) // 6) + 1):
                for j in range(int((z - r) // 6), int((z + r) // 6) + 1):
                    ocupados.setdefault((i, j), []).append((x, z, r))
            return
        ocupados.setdefault((int(x // 6), int(z // 6)), []).append((x, z, r))

    def dist_terra(x, z):
        """Distância até a terra mais perto (pela borda da célula)."""
        best = 99.0
        cx, cz = int(round(x / 2)) * 2, int(round(z / 2)) * 2
        for dx in range(-8, 9, 2):
            for dz in range(-8, 9, 2):
                if (cx + dx, cz + dz) in terra:
                    best = min(best, max(0.0, math.hypot(x - cx - dx, z - cz - dz) - 1.0))
        return best

    def na_caca(x, z, folga=0.0):
        return any(math.hypot(x - a, z - b) < r + folga for a, b, r in caca)

    # ---------------- portais: guilda no sul, área anterior no oeste, próxima no leste (trancada até o chefe cair)
    portais = [dict(id='cidade', x=0.0, z=20.4, r=PI, destino='cidade')]
    if n > 1:
        portais.append(dict(id='volta', x=-31.2, z=0.0, r=P2, destino=f'floresta{n - 1}'))
    if n < total:
        portais.append(dict(id='portao', x=31.2, z=0.0, r=-P2, destino=f'floresta{n + 1}', chefe=True))
    for p in portais:
        if p['id'] == 'cidade':
            M.put('SM_Bld_Portal_01', p['x'], p['z'], p['r'])
            for sx in (-1, 1):
                M.circle(p['x'], p['z'], p['r'], 0.36, sx * 1.29, 0.0)
                M.circle(p['x'], p['z'], p['r'], 0.2, sx * 1.62, -1.05)
        else:
            # trilha aberta na beira do mapa: um totem de cada lado e a névoa da passagem atravessando a trilha
            p['gatilho'] = dict(x=p['x'], z=0.0, hw=1.1, hd=2.3)
            p['porta'] = dict(hw=2.4, z0=0.0, za=2.2)
            for sz in (-1, 1):
                M.put('SM_Prop_Goblin_Totem_01', p['x'], sz * 4.2, 0.0)
                M.circle(p['x'], sz * 4.2, 0, 0.42)
        reservar(p['x'], p['z'], 4.5)

    # ---------------- chão: terra com bordas e cantos; mata em manchas (duas peças, escolhidas por região e não ao acaso)
    mancha = ruido(900 + n)

    def chao(x, z):
        if (x, z) in terra:
            return DIRT, rnd.choice([0, P2, PI, -P2])
        for (a, b), r in GIRO_DENTRO.items():
            if (x + a[0], z + a[1]) in terra and (x + b[0], z + b[1]) in terra:
                return DENTRO, r
        for d, r in GIRO_BORDA.items():
            if (x + d[0], z + d[1]) in terra:
                return BORDA, r
        for d, r in GIRO_CANTO.items():
            if (x + d[0], z + d[1]) in terra:
                return CANTO, r
        return (MATA[1] if mancha(x, z) < tema['mancha'] else MATA[0]), rnd.choice([0, P2, PI, -P2])
    for x in range(-LX, LX + 1, 2):
        for z in range(-LZ, LZ + 1, 2):
            p, r = chao(x, z)
            M.tile(p, x, z, r)
    for x in range(-FX, FX + 1, 2):
        for z in range(-FZ, FZ + 1, 2):
            if abs(x) <= LX and abs(z) <= LZ:
                continue
            p, r = chao(x, z)
            M.out_tile('SM_Env_Forest_Ground_Far_01' if p in MATA else p, x, z, r)

    # ---------------- acampamento no centro: fogueira, espeto, caldeirão, tendas em arco e paliçada atrás
    M.put('SM_Prop_Campfire_Big_01', centro[0], centro[1], 0.3)
    M.circle(centro[0], centro[1], 0, 1.0)
    reservar(centro[0], centro[1], 2.4)
    if tema.get('caldeirao') or area['tema'] == 'coracao':
        M.put('SM_Prop_Cauldron_01', centro[0] + 3.6, centro[1] + 1.4, 0.6)
        M.circle(centro[0] + 3.6, centro[1] + 1.4, 0, 0.65)
        reservar(centro[0] + 3.6, centro[1] + 1.4, 1.0)
    M.put('SM_Prop_Spit_Roast_01', centro[0] - 3.6, centro[1] + 1.6, 0.35)
    M.circle(centro[0] - 3.6, centro[1] + 1.6, 0, 0.45)
    reservar(centro[0] - 3.6, centro[1] + 1.6, 1.0)
    # covil do chefe: três totens em meia-lua atrás, estandartes na entrada, o saque e os ossos
    for k in range(3):
        a = -PI / 2 + (k - 1) * 0.9
        x, z = covil[0] + math.cos(a) * 4.6, covil[1] + math.sin(a) * 4.6
        M.put('SM_Prop_Goblin_Totem_01', x, z, math.atan2(covil[0] - x, covil[1] - z))
        M.circle(x, z, 0, 0.42)
        reservar(x, z, 1.0)
    for sx in (-1, 1):
        M.put('SM_Prop_Goblin_Banner_01', covil[0] + sx * 3.2, covil[1] + 3.6, 0.0)
        reservar(covil[0] + sx * 3.2, covil[1] + 3.6, 0.8)
    M.put('SM_Prop_Goblin_Loot_01', covil[0] + 1.8, covil[1] - 3.0, -0.3)
    M.put('SM_Prop_Bone_Pile_01', covil[0] - 2.2, covil[1] - 2.8, 0.8)
    reservar(covil[0], covil[1], 3.6)

    spawns = []
    for k in range(tema['tendas']):
        # tendas em arco no lado norte da clareira, de frente para a fogueira
        a = -PI / 2 + (k - (tema['tendas'] - 1) / 2) * (2.3 / max(1, tema['tendas'] - 1))
        x, z = centro[0] + math.cos(a) * 6.4, centro[1] + math.sin(a) * 5.6
        if n == total and abs(x) < 3.5:      # na última área a trilha do covil sai do centro para o norte
            continue
        r = math.atan2(centro[0] - x, centro[1] - z)
        p = 'SM_Bld_Goblin_Tent_02' if k % 2 else 'SM_Bld_Goblin_Tent_01'
        M.put(p, x, z, r)
        if 'Tent_01' in p:
            M.circle(x, z, r, 1.42)
            d = 1.75
        else:
            for bx in (-0.85, 0.85):
                M.circle(x, z, r, 1.0, bx, 0.0)
            d = 1.8
        reservar(x, z, 2.2)
        sx, sz = M.front(x, z, r, d)
        spawns.append(dict(x=x, z=z, r=r, sx=sx, sz=sz))
    if tema['palicada']:
        # paliçada atrás do acampamento (arco ao norte), com um vão no meio para a trilha do norte
        for k in range(-6, 7):
            if abs(k) <= 1:
                continue
            a = -PI / 2 + k * 0.15
            x, z = centro[0] + math.cos(a) * 11.5, centro[1] + math.sin(a) * 9.5
            if (int(round(x / 2)) * 2, int(round(z / 2)) * 2) in terra and n == total and abs(x) < 4:
                continue
            M.put('SM_Env_Palisade_Broken_01' if k % 5 == 0 else 'SM_Env_Palisade_01', x, z, a + P2)
            M.circle(x, z, 0, 0.7)
            reservar(x, z, 1.0)
        M.put('SM_Bld_Goblin_Lookout_01', centro[0] - 9.5, centro[1] - 7.0, 0.5)
        M.circle(centro[0] - 9.5, centro[1] - 7.0, 0, 1.6)
        reservar(centro[0] - 9.5, centro[1] - 7.0, 2.4)
        for k, (x, z) in enumerate(((6.8, 5.6), (-6.8, 5.6))):
            if (int(round((centro[0] + x) / 2)) * 2, int(round((centro[1] + z) / 2)) * 2) in terra:
                M.put('SM_Prop_Goblin_Rack_01' if k else 'SM_Prop_Hide_Rack_01', centro[0] + x, centro[1] + z, 0.0)
                M.circle(centro[0] + x, centro[1] + z, 0, 0.6)
                reservar(centro[0] + x, centro[1] + z, 1.4)
    for k in range(tema['fogo']):
        # fogueiras pequenas: uma no meio de cada clareira de caça (as primeiras)
        a, b, _ = caca[k % len(caca)]
        M.put('SM_Prop_Campfire_01', a, b, 0.0)
        M.circle(a, b, 0, 0.7)
        reservar(a, b, 1.8)

    # ---------------- pontos de onde os monstros saem: na orla de cada clareira de caça, virados para o meio dela
    por = [4, 4, 3, 3]
    for i, (a, b, rr) in enumerate(caca):
        quero = por[i] if i < len(por) else 3
        for j in range(quero):
            if len(spawns) >= 13:
                break
            for tent in range(60):
                ang = (j + 0.5) / quero * 2 * PI + rnd.uniform(-.35, .35) + i
                x, z = a + math.cos(ang) * (rr - 1.2), b + math.sin(ang) * (rr - 1.2)
                if abs(x) < LX - 2 and abs(z) < LZ - 2 and not ocupado(x, z, 1.6) and dist_terra(x, z) > 1.2:
                    break
            else:
                continue
            rot = math.atan2(a - x, b - z)
            M.put('SM_Env_Bush_Forest_01', x, z, rot, s=round(rnd.uniform(1.0, 1.2), 3))
            reservar(x, z, 1.6)
            sx, sz = M.front(x, z, rot, 1.4)
            spawns.append(dict(x=x, z=z, r=rot, sx=sx, sz=sz))
    # o que faltar: junto do covil
    for _ in range(400):
        if len(spawns) >= 13:
            break
        ang = rnd.uniform(0, 2 * PI)
        x, z = covil[0] + math.cos(ang) * 7.5, covil[1] + math.sin(ang) * 7.0
        if abs(x) < LX - 2 and abs(z) < LZ - 2 and not ocupado(x, z, 1.6):
            rot = math.atan2(covil[0] - x, covil[1] - z)
            M.put('SM_Env_Bush_Forest_01', x, z, rot, s=1.1)
            reservar(x, z, 1.6)
            sx, sz = M.front(x, z, rot, 1.4)
            spawns.append(dict(x=x, z=z, r=rot, sx=sx, sz=sz))

    # ---------------- etapa 2: a mata, de acordo com a planta
    def arvore(p, x, z, s):
        if p in ESCALA:
            s = rnd.uniform(*ESCALA[p])
        if 'Kapok' in p and ocupado(x, z, 2.2):      # a sumaúma é larga: precisa de espaço em volta
            return
        M.put(p, x, z, rnd.uniform(0, 6.28), s=round(s, 3))
        M.circle(x, z, 0, RAIO_ARVORE[p] * s)
        reservar(x, z, RAIO_ARVORE[p] * s + 0.9)

    def pode_arvore(x, z, folga_terra=2.2):
        return (not ocupado(x, z, 0.9) and dist_terra(x, z) > folga_terra and not na_caca(x, z, 1.4)
                and abs(x) <= LX + 0.5 and -LZ - 0.5 <= z)

    especies = tema['especies']

    bosque = ruido(1300 + n)

    def especie(x, z):
        """Cada bosque tem a sua espécie: o bosque é a região da mancha, e não a árvore."""
        u = min(.999, max(0.0, bosque(x * .7, z * .7)))
        return especies[min(len(especies) - 1, int(u * len(especies)))]

    # (a) a faixa de mata fechada na beira (norte, oeste e leste), em fileiras desencontradas
    faixa = tema['faixa']
    linhas = []
    for fila in range(2):
        d = 0.8 + fila * faixa * 0.85
        z = -LZ + d
        x = -LX + 1.0 + (fila * faixa / 2)
        while x <= LX - 1.0:
            linhas.append((x + rnd.uniform(-.5, .5), z + rnd.uniform(-.5, .5)))
            x += faixa
        for lado in (-1, 1):
            x = lado * (LX - d)
            z = -LZ + 1.0 + (fila * faixa / 2)
            while z <= SUL_LIVRE:
                linhas.append((x + rnd.uniform(-.5, .5), z + rnd.uniform(-.5, .5)))
                z += faixa
    for (x, z) in linhas:
        if pode_arvore(x, z, 1.4):
            p = rnd.choice(ESPECIES[especie(x, z)])
            arvore(p, x, z, rnd.uniform(1.0, 1.3))
    # (b) bosques entre as trilhas e as clareiras: grade desencontrada, com a espécie do bosque
    passo = tema['passo'] * 0.8
    z = -LZ + 1.6 * faixa
    linha = 0
    while z < SUL_LIVRE:
        x = -LX + 1.6 * faixa + (passo / 2 if linha % 2 else 0)
        while x < LX - 1.6 * faixa:
            xx, zz = x + rnd.uniform(-.7, .7), z + rnd.uniform(-.7, .7)
            if pode_arvore(xx, zz, 1.8):
                arvore(rnd.choice(ESPECIES[especie(xx, zz)]), xx, zz, rnd.uniform(.9, 1.2))
            x += passo
        z += passo * 0.87
        linha += 1
    # (c) no sul (perto da câmera): só moitas e bétulas finas, nas laterais
    for k in range(int(10 * tema['mato']) + 4):
        for _ in range(80):
            x, z = rnd.uniform(-LX + 1, LX - 1), rnd.uniform(SUL_LIVRE, LZ - 1)
            if abs(x) > 8 and not ocupado(x, z, 1.0) and dist_terra(x, z) > 1.0 and not na_caca(x, z, 0.5):
                fino = 'SM_Env_Tree_Palm_02' if tema['selva'] >= .6 else 'SM_Env_Tree_Birch_01'
                p = fino if k % 3 == 0 and z < LZ - 5 else ('SM_Env_Bush_Jungle_01' if k % 2 and tema['selva'] >= .4 else 'SM_Env_Bush_Forest_01')
                M.put(p, x, z, rnd.uniform(0, 6.28), s=round(rnd.uniform(.9, 1.2), 3))
                if 'Birch' in p or 'Palm' in p:
                    M.circle(x, z, 0, 0.3)
                reservar(x, z, 1.2)
                break

    # (d) o miúdo: na orla das clareiras e das trilhas, e não no meio delas
    def orla(p, n_pecas, d0, d1, s0=.8, s1=1.2, raio=.4, colide=False):
        for k in range(n_pecas):
            for _ in range(120):
                x, z = rnd.uniform(-LX + 1, LX - 1), rnd.uniform(-LZ + 1, LZ - 1)
                d = dist_terra(x, z)
                beira_caca = any(r - 1.6 < math.hypot(x - a, z - b) < r + 1.0 for a, b, r in caca)
                if (d0 <= d <= d1 or beira_caca) and not ocupado(x, z, raio):
                    M.put(p, x, z, rnd.uniform(0, 6.28), s=round(rnd.uniform(s0, s1), 3))
                    if colide:
                        M.circle(x, z, 0, raio)
                    reservar(x, z, raio + .3)
                    break
    orla('SM_Env_Fern_01', int(26 * tema['mato']), 0.3, 2.4)
    orla('SM_Env_Bush_Flowers_01', tema['flores'], 0.4, 2.0)
    orla('SM_Env_Plant_Banana_01', int(14 * tema['selva']), 0.6, 3.5, raio=.8)
    orla('SM_Env_Bush_Jungle_01', int(12 * tema['selva']) + 2, 0.8, 3.5, raio=.8)
    orla('SM_Env_Mushrooms_01', int(8 * tema['mato']), 0.6, 3.0)
    orla('SM_Env_Bush_01', int(10 * tema['mato']), 1.0, 3.0, raio=.6)
    orla('SM_Env_Stump_Forest_01', 4, 1.0, 4.0, raio=.5, colide=True)
    orla('SM_Env_Rocks_Moss_01', tema['pedras'], 1.4, 5.0, .85, 1.1, raio=.95, colide=True)
    for k in range(tema['troncos']):
        for _ in range(120):
            x, z = rnd.uniform(-LX + 3, LX - 3), rnd.uniform(-LZ + 3, LZ - 3)
            if 1.4 < dist_terra(x, z) < 5 and not ocupado(x, z, 1.4) and not na_caca(x, z, -1.5):
                r = rnd.uniform(0, 6.28)
                M.put('SM_Env_Log_01', x, z, r)
                for bx in (-0.85, 0.0, 0.85):
                    M.circle(x, z, r, 0.38, bx, 0.0)
                reservar(x, z, 1.6)
                break
    for k in range(tema['ossos']):
        orla('SM_Prop_Bone_Pile_01', 1, 0.0, 3.0, raio=.6)

    # ---------------- fora do mapa: mata alta no norte e nas laterais, moitas no sul
    fora = [p for e in especies for p in ESPECIES[e]] + ['SM_Env_Tree_Forest_01']
    k = 0
    for _ in range(5000):
        if k >= 170:
            break
        x, z = rnd.uniform(-FX, FX), rnd.uniform(-FZ, FZ)
        dentro = abs(x) < LX + 1.6 and abs(z) < LZ + 1.6
        if dentro or dist_terra(x, z) < 1.6 or ocupado(x, z, 1.4):
            continue
        sul = z > LZ + 1.6 and abs(x) < LX + 4
        if sul:
            M.put('SM_Env_Bush_Forest_01', x, z, rnd.uniform(0, 6.28), s=round(rnd.uniform(1, 1.4), 3), fora=1)
        else:
            p = fora[k % len(fora)]
            M.put(p, x, z, rnd.uniform(0, 6.28), s=round(rnd.uniform(*ESCALA.get(p, (1.0, 1.4))), 3), fora=1)
        reservar(x, z, 1.4)
        k += 1

    # ---------------- monstros: profundidade pela distância da chegada
    lo, hi = area['niveis']
    passo_n = (hi - lo + 1) / 3
    faixas = [(lo, int(lo + passo_n - 1)), (int(lo + passo_n), int(lo + 2 * passo_n - 1)), (int(lo + 2 * passo_n), hi)]
    monstros = area['monstros']
    tendas = []
    prof = lambda s: ((s['sx'] + LX) / (2 * LX)) * 0.55 + ((LZ - s['sz']) / (2 * LZ)) * 0.45
    ordem = sorted(range(len(spawns)), key=lambda i: prof(spawns[i]))
    banda_de = {i: min(2, j * 3 // max(1, len(spawns))) for j, i in enumerate(ordem)}
    for k, s in enumerate(spawns):
        banda = banda_de[k]
        k1 = max(1, len(monstros) - 1)
        pesos = [math.exp(-((i / k1) - banda / 2) ** 2 / 0.12) + 0.05 for i in range(len(monstros))]
        tipo = rnd.choices(monstros, weights=pesos)[0]
        i0 = monstros.index(tipo)
        viz = [monstros[j] for j in (i0 - 1, i0, i0 + 1) if 0 <= j < len(monstros)]
        bando = [rnd.choice(viz) for _ in range(2 if rnd.random() < 0.3 + 0.2 * banda else 1)]
        tendas.append(dict(id=k, x=round(s['x'], 3), z=round(s['z'], 3), r=round(s['r'], 4), sx=round(s['sx'], 3), sz=round(s['sz'], 3),
                           tipo=tipo, bando=bando, nivel=list(faixas[banda])))
    for i, t in enumerate(monstros):
        if not any(s['tipo'] == t for s in tendas) and tendas:
            tendas[(i * 5) % len(tendas)]['tipo'] = t

    zonas = [
        dict(id='chegada', nome='Chegada', x0=-8, z0=12, x1=8, z1=LZ),
        dict(id='centro', nome=area['lugares'][0], x0=-10, z0=-10, x1=10, z1=6),
        dict(id='norte', nome=area['lugares'][1], x0=-LX, z0=-LZ, x1=LX, z1=-10),
        dict(id='chefe', nome='Covil: ' + area['chefe']['nome'], x0=covil[0] - 7, z0=covil[1] - 7, x1=covil[0] + 7, z1=covil[1] + 7),
    ]
    if n > 1:
        zonas.append(dict(id='oeste', nome='Trilha de volta', x0=-LX, z0=-6, x1=-24, z1=6))
    if n < total:
        zonas.append(dict(id='leste', nome='Trilha mata adentro', x0=24, z0=-6, x1=LX, z1=6))
    chefe = dict(area['chefe'], x=covil[0], z=covil[1])
    return dict(nome=area['nome'], area=n, tile=2.0, limites=dict(x=LX + 0.3, z=LZ + 0.3), inicio=[0.0, 17.0, PI],
                tiles=list(M.tiles.values()) + M.outside, itens=M.items, covas=[], tendas=tendas, portais=portais,
                chefe=chefe, zonas=zonas, colisao=dict(circulos=M.circ, caixas=M.boxes))


def desenho(mapa, destino):
    """Planta vista de cima (para conferir sem abrir o jogo): terra, mata, árvores, pontos e portais."""
    from PIL import Image, ImageDraw
    k = 8
    W, H = (2 * FX + 2) * k, (2 * FZ + 2) * k
    im = Image.new('RGB', (W, H), (20, 30, 18))
    d = ImageDraw.Draw(im)
    px = lambda x, z: ((x + FX + 1) * k, (z + FZ + 1) * k)
    cor = {DIRT: (128, 98, 66), BORDA: (104, 104, 58), CANTO: (92, 104, 58), MATA[0]: (62, 104, 50), MATA[1]: (74, 116, 54),
           DENTRO: (116, 100, 62), 'SM_Env_Forest_Ground_Far_01': (44, 70, 38)}
    for t in mapa['tiles']:
        x, z = px(t['x'], t['z'])
        d.rectangle([x - k, z - k, x + k - 1, z + k - 1], fill=cor.get(t['p'], (255, 0, 255)))
    for it in mapa['itens']:
        x, z = px(it['x'], it['z'])
        p = it['p']
        if 'Tree' in p:
            r = {'Birch': 1.2, 'Palm': 1.8, 'Kapok': 3.2, 'Jungle': 2.4}.get(next((w for w in ('Birch', 'Palm', 'Kapok', 'Jungle') if w in p), ''), 2.2) * k * it.get('s', 1)
            d.ellipse([x - r, z - r, x + r, z + r], fill=(30, 64, 30) if 'Pine' in p else (46, 92, 40), outline=(20, 40, 20))
        elif 'Tent' in p or 'Lookout' in p or 'Palisade' in p:
            d.rectangle([x - k, z - k, x + k, z + k], fill=(150, 120, 80))
        elif 'Bush' in p or 'Fern' in p:
            d.ellipse([x - 3, z - 3, x + 3, z + 3], fill=(90, 150, 60))
        else:
            d.ellipse([x - 2, z - 2, x + 2, z + 2], fill=(160, 160, 150))
    for t in mapa['tendas']:
        x, z = px(t['sx'], t['sz'])
        d.ellipse([x - 5, z - 5, x + 5, z + 5], fill=(220, 60, 50))
    for p in mapa['portais']:
        x, z = px(p['x'], p['z'])
        d.rectangle([x - 6, z - 6, x + 6, z + 6], outline=(120, 220, 255), width=3)
    x0, z0 = px(-LX, -LZ)
    x1, z1 = px(LX, LZ)
    d.rectangle([x0, z0, x1, z1], outline=(255, 255, 255), width=1)
    im.save(destino)


if __name__ == '__main__':
    import sys
    T = tabela()
    areas = T['areas']
    for a in areas:
        mapa = gerar(a, len(areas))
        destino = os.path.join(WEB, 'src', 'dados', f"mapa_{a['mapa']}.json")
        json.dump(mapa, open(destino, 'w'), separators=(',', ':'), ensure_ascii=False)
        if len(sys.argv) > 1:
            desenho(mapa, os.path.join(sys.argv[1], f"{a['mapa']}.png"))
        tipos = {}
        for t in mapa['tendas']:
            tipos[t['tipo']] = tipos.get(t['tipo'], 0) + 1
        arv = sum(1 for i in mapa['itens'] if 'Tree' in i['p'] and not i.get('fora'))
        print(a['mapa'], a['nome'], len(mapa['tiles']), 'tiles', len(mapa['itens']), 'itens', arv, 'árvores', len(mapa['tendas']), 'pontos', tipos)
