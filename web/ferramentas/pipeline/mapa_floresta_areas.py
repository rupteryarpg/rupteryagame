"""Grandes Estepes (goblins, orcs ferais e trolls): seis áreas ligadas pelas laterais (src/floresta/tabela.js diz os níveis, os
monstros e os chefes). Em cada área: o portal da guilda no sul (chegada), a trilha de volta para a área anterior no
oeste e a trilha para a próxima no leste, fechada até o chefe da área cair. As trilhas laterais não têm arco: a caçada
segue mata adentro pela beira do mapa. Quanto mais longe da chegada (para o norte e para o leste), mais fortes os
monstros, e cada ponto solta um bando de 2 ou 3. Cara de selva: capim do Cemitério, carvalhos e moitas floridas da
Cidade, samambaias e cogumelos. Não usa o Blender: só as peças do FlorestaKit, do CemiterioKit e do CidadeKit.

Uso: python3 mapa_floresta_areas.py  -> grava web/src/dados/mapa_floresta1.json ... mapa_floresta6.json
Coordenadas do three.js (x leste, z sul). Área jogável: |x| <= 32, |z| <= 22."""
import os, json, math
from mapa_comum import Mapa, P2

DIR = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(os.path.dirname(DIR))
PI = math.pi
LX, LZ = 32, 22          # meia largura e meia altura da área jogável
FX, FZ = 46, 36          # até onde vai o chão de fora (a câmera vê além da borda)


def tabela():
    """Lê src/floresta/tabela.js (o mesmo arquivo que o jogo e o servidor usam)."""
    txt = open(os.path.join(WEB, 'src', 'floresta', 'tabela.js'), encoding='utf8').read()
    return json.loads(txt[txt.index('{'):txt.rindex('}') + 1])


# temas: o que cada área tem de cenário (quanto mais fundo, mais fechada a mata)
# capim: quanto do chão é capim (o resto é chão de mata, mais escuro); flores: moitas floridas; selva: carvalhos e mata
TEMAS = {
    'estepe': dict(arvores=12, pedras=14, tendas=5, palicada=False, mato=0.5, fogo=1, troncos=4, capim=0.85, flores=10, selva=0.3),
    'orla': dict(arvores=34, pedras=8, tendas=4, palicada=False, mato=0.9, fogo=1, troncos=6, caldeirao=True, capim=0.65, flores=12, selva=0.6),
    'acampamento': dict(arvores=24, pedras=6, tendas=6, palicada=True, mato=0.7, fogo=2, troncos=5, capim=0.5, flores=4, selva=0.5),
    'mata': dict(arvores=60, pedras=8, tendas=0, palicada=False, mato=1.4, fogo=1, troncos=10, capim=0.35, flores=8, selva=0.85),
    'charco': dict(arvores=40, pedras=22, tendas=0, palicada=False, mato=1.1, fogo=1, troncos=12, ossos=8, capim=0.2, flores=2, selva=0.7),
    'coracao': dict(arvores=54, pedras=12, tendas=2, palicada=True, mato=1.3, fogo=2, troncos=8, ossos=6, capim=0.25, flores=6, selva=0.9),
}
ARVORES = ['SM_Env_Tree_Pine_Big_01', 'SM_Env_Tree_Pine_Big_02', 'SM_Env_Tree_Forest_01', 'SM_Env_Tree_Birch_01']
SELVA = ['SM_Env_Tree_Oak_01', 'SM_Env_Tree_Oak_02', 'SM_Env_Tree_Forest_01']
RAIO_ARVORE = {'SM_Env_Tree_Pine_Big_01': .45, 'SM_Env_Tree_Pine_Big_02': .45, 'SM_Env_Tree_Forest_01': .5, 'SM_Env_Tree_Birch_01': .3,
               'SM_Env_Tree_Oak_01': .5, 'SM_Env_Tree_Oak_02': .5}
CAPIM = ['SM_Env_Ground_Grass_01', 'SM_Env_Ground_Grass_02', 'SM_Env_Ground_Grass_03', 'SM_Env_Ground_Grass_04', 'SM_Env_Ground_Grass_05']


def gerar(area, total):
    n, tema = area['n'], TEMAS[area['tema']]
    M = Mapa(4000 + n * 77)
    rnd = M.rnd
    livres = []          # (x, z, raio) já ocupados: árvores e peças não caem em cima umas das outras nem nos caminhos

    def ocupado(x, z, r):
        return any(math.hypot(x - a, z - b) < r + c for a, b, c in livres)

    def reservar(x, z, r):
        livres.append((x, z, r))

    # ---------------- portais: guilda no sul, área anterior no oeste, próxima no leste (trancada até o chefe cair)
    portais = [dict(id='cidade', x=0.0, z=20.4, r=PI, destino='cidade')]
    if n > 1:
        portais.append(dict(id='volta', x=-30.4, z=0.0, r=P2, destino=f'floresta{n - 1}'))
    if n < total:
        portais.append(dict(id='portao', x=30.4, z=0.0, r=-P2, destino=f'floresta{n + 1}', chefe=True))
    for p in portais:
        if p['id'] == 'cidade':
            M.put('SM_Bld_Portal_01', p['x'], p['z'], p['r'])
            for sx in (-1, 1):
                M.circle(p['x'], p['z'], p['r'], 0.36, sx * 1.29, 0.0)
                M.circle(p['x'], p['z'], p['r'], 0.2, sx * 1.62, -1.05)
        else:
            # trilha aberta na beira do mapa: um totem de cada lado e a névoa da passagem atravessando a trilha
            p['x'] = 31.2 if p['x'] > 0 else -31.2
            p['gatilho'] = dict(x=p['x'], z=0.0, hw=1.1, hd=2.3)
            p['porta'] = dict(hw=2.4, z0=0.0, za=2.2)
            for sz in (-1, 1):
                M.put('SM_Prop_Goblin_Totem_01', p['x'], sz * 3.0, rnd.uniform(-.3, .3))
                M.circle(p['x'], sz * 3.0, 0, 0.42)
        reservar(p['x'], p['z'], 4.5)

    # ---------------- trilhas de terra: da chegada ao centro, do oeste ao centro e do centro ao portão
    centro = (0, -2)
    caminho = set()

    def trilha(a, b):
        (x0, z0), (x1, z1) = a, b
        passos = int(max(abs(x1 - x0), abs(z1 - z0)) / 2) + 1
        for k in range(passos + 1):
            t = k / max(1, passos)
            x = int(round((x0 + (x1 - x0) * t) / 2) * 2)
            z = int(round((z0 + (z1 - z0) * t) / 2) * 2)
            for dx in (0, 2):
                caminho.add((x + dx if abs(x1 - x0) < abs(z1 - z0) else x, z + dx if abs(x1 - x0) >= abs(z1 - z0) else z))
    trilha((0, 18), centro)
    if n > 1:
        trilha((-32, 0), centro)
    trilha(centro, (32, 0) if n < total else (0, -16))
    for (x, z) in caminho:
        if abs(x) <= LX and abs(z) <= LZ:
            M.tile('SM_Env_Forest_Dirt_01', x, z)
            reservar(x, z, 1.6)
    # clareira do centro e covil do chefe
    covil = (22.0, -6.0) if n < total else (0.0, -14.0)
    for (cx, cz, rr) in ((centro[0], centro[1], 7), (covil[0], covil[1], 6)):
        for x in range(int(cx - rr) // 2 * 2, int(cx + rr) + 1, 2):
            for z in range(int(cz - rr) // 2 * 2, int(cz + rr) + 1, 2):
                if math.hypot(x - cx, z - cz) <= rr and abs(x) <= LX and abs(z) <= LZ:
                    M.tile('SM_Env_Forest_Dirt_01', x, z)
        reservar(cx, cz, rr - 1)

    # ---------------- acampamento no centro: fogueira, panela, totens, tendas (goblins e orcs)
    M.put('SM_Prop_Campfire_Big_01', centro[0], centro[1], 0.3)
    M.circle(centro[0], centro[1], 0, 1.0)
    reservar(centro[0], centro[1], 2.4)
    if tema.get('caldeirao') or area['tema'] in ('coracao',):
        M.put('SM_Prop_Cauldron_01', centro[0] + 3.6, centro[1] + 1.4, 0.6)
        M.circle(centro[0] + 3.6, centro[1] + 1.4, 0, 0.65)
    M.put('SM_Prop_Spit_Roast_01', centro[0] - 3.6, centro[1] + 1.6, 0.35)
    M.circle(centro[0] - 3.6, centro[1] + 1.6, 0, 0.45)
    for k in range(3):
        a = -PI / 2 + (k - 1) * 0.9
        x, z = covil[0] + math.cos(a) * 4.6, covil[1] + math.sin(a) * 4.6
        M.put('SM_Prop_Goblin_Totem_01', x, z, rnd.uniform(-.3, .3))
        M.circle(x, z, 0, 0.42)
    for sx in (-1, 1):
        M.put('SM_Prop_Goblin_Banner_01', covil[0] + sx * 3.2, covil[1] + 3.4, 0.0)
    M.put('SM_Prop_Goblin_Loot_01', covil[0] + 1.6, covil[1] - 3.2, -0.3)
    M.put('SM_Prop_Bone_Pile_01', covil[0] - 2.4, covil[1] - 2.6, 0.8)
    # fogueiras pequenas espalhadas
    for k in range(tema['fogo']):
        for _ in range(200):
            x, z = rnd.uniform(-24, 24), rnd.uniform(-16, 12)
            if not ocupado(x, z, 3):
                break
        M.put('SM_Prop_Campfire_01', x, z, 0.0)
        M.circle(x, z, 0, 0.7)
        reservar(x, z, 2.0)

    # tendas de onde os goblins saem (só nas áreas com goblins acampados)
    spawns = []
    for k in range(tema['tendas']):
        a = PI * (0.15 + 0.7 * k / max(1, tema['tendas'] - 1)) + PI
        x, z = centro[0] + math.cos(a) * 9.5, centro[1] + math.sin(a) * 7.5
        if ocupado(x, z, 1.6):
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
        # paliçada atrás do acampamento (arco ao norte do centro), com um vão no meio
        for k in range(-7, 8):
            if abs(k) <= 1:
                continue
            a = -PI / 2 + k * 0.14
            x, z = centro[0] + math.cos(a) * 14, centro[1] + math.sin(a) * 11
            M.put('SM_Env_Palisade_Broken_01' if k % 5 == 0 else 'SM_Env_Palisade_01', x, z, a + P2)
            M.circle(x, z, 0, 0.7)
            reservar(x, z, 1.0)
        M.put('SM_Bld_Goblin_Lookout_01', centro[0] - 10.5, centro[1] - 8.5, 0.5)
        M.circle(centro[0] - 10.5, centro[1] - 8.5, 0, 1.6)
        reservar(centro[0] - 10.5, centro[1] - 8.5, 2.2)
        for k, (x, z) in enumerate(((8.6, -9.0), (-6.4, -10.2))):
            M.put('SM_Prop_Goblin_Rack_01' if k else 'SM_Prop_Hide_Rack_01', centro[0] + x, centro[1] + z, rnd.uniform(-.4, .4))
            reservar(centro[0] + x, centro[1] + z, 1.4)

    # ---------------- mato dentro da área: árvores grandes só no norte e nas laterais (a câmera fica ao sul do herói)
    def solto(p, raio, zona, s0=0.9, s1=1.15, colide=True, folga=0.6):
        for _ in range(400):
            x, z = rnd.uniform(*zona[0]), rnd.uniform(*zona[1])
            if not ocupado(x, z, raio + folga):
                s = rnd.uniform(s0, s1)
                M.put(p, x, z, rnd.uniform(0, 6.28), s=s)
                if colide:
                    M.circle(x, z, 0, raio * s)
                reservar(x, z, raio * s + 0.6)
                return x, z
        return None
    # ---------------- pontos de onde os monstros saem: moitas espalhadas (e as tendas); mais fundo, mais forte
    for k in range(13 - len(spawns)):
        r = solto('SM_Env_Bush_Forest_01', 0.5, ((-LX + 3, LX - 3), (-LZ + 3, LZ - 6)), 1.0, 1.2, colide=False, folga=1.6)
        if not r:
            continue
        x, z = r
        rot = math.atan2(centro[0] - x, centro[1] - z)
        sx, sz = M.front(x, z, rot, 1.4)
        spawns.append(dict(x=x, z=z, r=rot, sx=sx, sz=sz))
    faixas_borda = [((-LX + 1, LX - 1), (-LZ + 1, -14)), ((-LX + 1, -25), (-14, 14)), ((25, LX - 1), (-14, 14))]
    for k in range(tema['arvores']):
        if rnd.random() < tema['selva']:
            p = SELVA[k % len(SELVA)]
        else:
            p = ARVORES[k % len(ARVORES)] if area['tema'] != 'orla' else ARVORES[(k % 2) * 3]
        solto(p, RAIO_ARVORE[p], faixas_borda[k % 3], folga=1.4)
    # no meio, só bétulas finas (e longe do sul, para não tapar o herói)
    for k in range(tema['arvores'] // 4):
        solto('SM_Env_Tree_Birch_01', .3, ((-22, 22), (-13, 2)), folga=2.0)
    for k in range(tema['pedras']):
        solto('SM_Env_Rocks_Moss_01', 0.95, ((-LX + 1, LX - 1), (-LZ + 1, LZ - 3)), 0.85, 1.1)
    for k in range(tema['troncos']):
        x, z = solto('SM_Env_Log_01', 1.0, ((-LX + 2, LX - 2), (-LZ + 2, LZ - 3)), 1, 1, colide=False) or (None, None)
        if x is not None:
            r = M.items[-1]['r']
            for bx in (-0.85, 0.0, 0.85):
                M.circle(x, z, r, 0.38, bx, 0.0)
    for k in range(tema.get('ossos', 2)):
        solto('SM_Prop_Bone_Pile_01', 0.6, ((-LX + 2, LX - 2), (-LZ + 2, LZ - 2)), colide=False)
    for k in range(int(40 * tema['mato'])):
        p = ('SM_Env_Stump_Forest_01' if k % 9 == 0 else 'SM_Env_Mushrooms_01' if k % 5 == 0 else 'SM_Env_Bush_01' if k % 4 == 0
             else 'SM_Env_Fern_01')
        solto(p, 0.3, ((-LX + 1, LX - 1), (-LZ + 1, LZ - 1)), 0.8, 1.3, colide=False, folga=0.2)
    for k in range(tema['flores']):
        solto('SM_Env_Bush_Flowers_01', 0.4, ((-LX + 1, LX - 1), (-LZ + 1, LZ - 2)), 0.9, 1.2, colide=False, folga=0.4)

    lo, hi = area['niveis']
    passo = (hi - lo + 1) / 3
    faixas = [(lo, int(lo + passo - 1)), (int(lo + passo), int(lo + 2 * passo - 1)), (int(lo + 2 * passo), hi)]
    monstros = area['monstros']
    tendas = []
    # profundidade: perto da chegada (sul/oeste) é raso; perto do portão e do covil (leste/norte) é fundo.
    # Um terço dos pontos em cada faixa, do mais raso ao mais fundo.
    prof = lambda s: ((s['sx'] + LX) / (2 * LX)) * 0.55 + ((LZ - s['sz']) / (2 * LZ)) * 0.45
    ordem = sorted(range(len(spawns)), key=lambda i: prof(spawns[i]))
    banda_de = {i: min(2, j * 3 // max(1, len(spawns))) for j, i in enumerate(ordem)}
    for k, s in enumerate(spawns):
        banda = banda_de[k]
        # os primeiros da lista são os mais fracos: no fundo sai mais dos últimos
        k1 = max(1, len(monstros) - 1)
        pesos = [math.exp(-((i / k1) - banda / 2) ** 2 / 0.12) + 0.05 for i in range(len(monstros))]
        tipo = rnd.choices(monstros, weights=pesos)[0]
        # o bando: 1 ou 2 companheiros (mais fundo, mais vezes 2), do mesmo tipo ou de um vizinho na lista
        i0 = monstros.index(tipo)
        viz = [monstros[j] for j in (i0 - 1, i0, i0 + 1) if 0 <= j < len(monstros)]
        bando = [rnd.choice(viz) for _ in range(2 if rnd.random() < 0.3 + 0.2 * banda else 1)]
        tendas.append(dict(id=k, x=round(s['x'], 3), z=round(s['z'], 3), r=round(s['r'], 4), sx=round(s['sx'], 3), sz=round(s['sz'], 3),
                           tipo=tipo, bando=bando, nivel=list(faixas[banda])))
    # garante pelo menos um ponto de cada monstro da área
    for i, t in enumerate(monstros):
        if not any(s['tipo'] == t for s in tendas) and tendas:
            tendas[(i * 5) % len(tendas)]['tipo'] = t

    # ---------------- chão: mata na área jogável; fora, mata fechada com árvores altas
    for x in range(-LX, LX + 1, 2):
        for z in range(-LZ, LZ + 1, 2):
            if (x, z) not in M.tiles:
                if rnd.random() < tema['capim']:
                    M.tile(CAPIM[rnd.randrange(len(CAPIM))], x, z)
                else:
                    M.tile('SM_Env_Forest_Ground_02' if rnd.random() < 0.35 else 'SM_Env_Forest_Ground_01', x, z)
    for x in range(-FX, FX + 1, 2):
        for z in range(-FZ, FZ + 1, 2):
            if abs(x) <= LX and abs(z) <= LZ:
                continue
            M.out_tile('SM_Env_Forest_Ground_Far_01', x, z)
    fora = ['SM_Env_Tree_Oak_01', 'SM_Env_Tree_Pine_Big_02', 'SM_Env_Tree_Forest_01', 'SM_Env_Tree_Oak_02', 'SM_Env_Tree_Birch_01']
    k = 0
    for _ in range(4000):
        if k >= 150:
            break
        x, z = rnd.uniform(-FX, FX), rnd.uniform(-FZ, FZ)
        dentro = abs(x) < LX + 1.6 and abs(z) < LZ + 1.6
        perto_portal = any(math.hypot(x - p['x'], z - p['z']) < 6 for p in portais)
        sul = z > LZ + 1.6 and abs(x) < LX + 4   # no sul só moitas (não tapar a câmera)
        if dentro or perto_portal:
            continue
        if sul:
            M.put('SM_Env_Bush_Forest_01', x, z, rnd.uniform(0, 6.28), s=rnd.uniform(1, 1.4), fora=1)
        else:
            M.put(fora[k % len(fora)], x, z, rnd.uniform(0, 6.28), s=rnd.uniform(0.95, 1.4), fora=1)
        k += 1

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


if __name__ == '__main__':
    T = tabela()
    areas = T['areas']
    for a in areas:
        mapa = gerar(a, len(areas))
        destino = os.path.join(WEB, 'src', 'dados', f"mapa_{a['mapa']}.json")
        json.dump(mapa, open(destino, 'w'), separators=(',', ':'), ensure_ascii=False)
        tipos = {}
        for t in mapa['tendas']:
            tipos[t['tipo']] = tipos.get(t['tipo'], 0) + 1
        print(a['mapa'], a['nome'], len(mapa['tiles']), 'tiles', len(mapa['itens']), 'itens', len(mapa['tendas']), 'pontos', tipos)
