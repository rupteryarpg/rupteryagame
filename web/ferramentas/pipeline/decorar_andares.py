"""Espalha o cenário de horror nos mapas que já existem (web/src/dados/mapa_*.json), sem mexer em salas, monstros, portais
nem no caminho: troca algumas paredes e pisos comuns pelas variações de horror e põe os aparelhos (estaca, mesa de
estiramento, dama de ferro, ganchos, corpos, fosso, gaiola, trono de ossos) encostados nas paredes das salas.

python3 decorar_andares.py            -> todos os andares de masmorra (catacumba e andar3 a andar8) e o cemitério
python3 decorar_andares.py andar4     -> só esse mapa

Pode rodar de novo: o que o script pôs leva a marca "h": 1 e o que ele trocou guarda o nome antigo em "o"; a cada
rodada ele desfaz a anterior antes de decorar. A escolha é sorteada com semente fixa por mapa (sai sempre igual)."""
import os, sys, json, math, random

DADOS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'dados'))
MASMORRAS = ['catacumba', 'andar3', 'andar4', 'andar5', 'andar6', 'andar7', 'andar8']
SEP = (',', ':')
PI = math.pi


def r3(v):
    return round(v, 3)


def desfazer(d):
    """Tira o que a rodada anterior pôs e devolve os nomes antigos."""
    for lista in ('itens', 'tiles'):
        novo = []
        for it in d[lista]:
            if it.get('h'):
                continue
            if 'o' in it:
                it['p'] = it.pop('o')
            novo.append(it)
        d[lista] = novo
    velhos = {tuple(c) for c in d.get('decor', {}).get('circulos', [])}
    if velhos:
        d['colisao']['circulos'] = [c for c in d['colisao']['circulos'] if tuple(c) not in velhos]
    caixas = [json.dumps(c, sort_keys=True) for c in d.get('decor', {}).get('caixas', [])]
    if caixas:
        d['colisao']['caixas'] = [c for c in d['colisao']['caixas'] if json.dumps(c, sort_keys=True) not in caixas]
    for it, circ in d.get('decor', {}).get('tirados', []):   # o que a rodada anterior tirou do caminho volta
        d['itens'].append(it)
        if circ:
            d['colisao']['circulos'].append(circ)
    d.pop('decor', None)


def trocar(it, novo):
    it['o'] = it['p']
    it['p'] = novo


# ------------------------------------------------------------------ masmorras
# peça: (rotação extra, recuo para a parede em m, círculos de colisão [(dx ao longo da parede, dz para fora, raio)], largura em células)
APARELHOS = {
    'SM_Prop_Cat_Rack_01': dict(recuo=0.3, circ=[(-0.6, 0, 0.6), (0.6, 0, 0.6)], larg=3),
    'SM_Prop_Cat_IronMaiden_01': dict(recuo=0.3, circ=[(0, 0, 0.6)], larg=1),
    'SM_Prop_Cat_Hooks_01': dict(recuo=0.55, circ=[(-1.05, 0, 0.24), (1.05, 0, 0.24)], larg=3),
    'SM_Prop_Cat_Impaled_01': dict(recuo=0.25, circ=[(0, 0, 0.32)], larg=1),
    'SM_Prop_Cat_Corpses_01': dict(recuo=0.1, circ=[(0, 0, 0.85)], larg=1),
    'SM_Prop_Cat_Spikes_01': dict(recuo=0.0, circ=[(0, 0, 0.98)], larg=1),
    'SM_Prop_Cage_Gibbet_01': dict(recuo=0.2, circ=[(0, 0, 0.45)], larg=1),
    'SM_Prop_Skull_Pike_01': dict(recuo=0.35, circ=[], larg=1),
}
BARALHO = ['SM_Prop_Cat_Rack_01', 'SM_Prop_Cat_Impaled_01', 'SM_Prop_Cat_IronMaiden_01', 'SM_Prop_Cat_Hooks_01', 'SM_Prop_Cat_Corpses_01',
           'SM_Prop_Cat_Impaled_01', 'SM_Prop_Cat_Spikes_01', 'SM_Prop_Cage_Gibbet_01', 'SM_Prop_Cat_Corpses_01', 'SM_Prop_Skull_Pike_01',
           'SM_Prop_Cat_Impaled_01', 'SM_Prop_Cat_Hooks_01']
PAREDE_ENFEITADA = ('Torch', 'Candles', 'Niche', 'Ossuary', 'Gate', 'Shackles', 'Eyes', 'Blood')
PISOS_COMUNS = ('SM_Env_Cat_Floor_01', 'SM_Env_Cat_Floor_02', 'SM_Env_Cat_Floor_05', 'SM_Env_Cat_Floor_06')


def masmorra(nome):
    caminho = os.path.join(DADOS, f'mapa_{nome}.json')
    d = json.load(open(caminho))
    desfazer(d)
    rnd = random.Random('horror:' + nome)
    sorte = lambda *chave: random.Random(f'{nome}:' + ':'.join(str(c) for c in chave)).random()
    g = d['grade']
    nx, nz, cel, gx0, gz0, s = g['nx'], g['nz'], g['cel'], g['x0'], g['z0'], g['s']
    chao = lambda i, j: 0 <= i < nx and 0 <= j < nz and s[j * nx + i] == '0'
    cx = lambda i: gx0 + cel * (i + 0.5)
    cz = lambda j: gz0 + cel * (j + 0.5)
    itens = d['itens']
    cont = {}

    # ---- tampas: uma parte vira a tampa de pontas
    for it in itens:
        if it['p'] == 'SM_Env_Cat_Top_01' and sorte('top', it['x'], it['z']) < 0.3:
            trocar(it, 'SM_Env_Cat_Top_02')

    # ---- paredes comuns viradas para a câmera (r = 0) ou de lado: algumas viram sangue, olhos ou esqueleto acorrentado
    for it in itens:
        if it['p'] != 'SM_Env_Cat_Wall_01':
            continue
        r = it['r']
        de_frente, de_lado = abs(r) < 0.1, abs(abs(r) - PI / 2) < 0.1
        if not (de_frente or de_lado):
            continue
        u = sorte('parede', it['x'], it['z'], r3(r))
        lim = (0.07, 0.12, 0.155) if de_frente else (0.03, 0.05, 0.06)
        novo = 'SM_Env_Cat_Wall_Blood_01' if u < lim[0] else 'SM_Env_Cat_Wall_Eyes_01' if u < lim[1] else 'SM_Env_Cat_Wall_Shackles_01' if u < lim[2] else None
        if novo:
            trocar(it, novo)
            cont[novo] = cont.get(novo, 0) + 1

    # ---- lugares proibidos: surgimentos, chefe, portais, chegada e o que já tem coisa em cima
    longe = []
    for t in d.get('tocas', []):
        longe.append((t['x'], t['z'], 2.3))
    if d.get('chefe'):
        longe.append((d['chefe']['x'], d['chefe']['z'], 3.6))
    for p in d.get('portais', []):
        longe.append((p['x'], p['z'], 3.9))
    longe.append((d['inicio'][0], d['inicio'][1], 4.2))
    coisas = [(it['x'], it['z'], it['p']) for it in itens if 'Top' not in it['p'] and 'Quoin' not in it['p']]

    def livre(x, z, raio, paredes=PAREDE_ENFEITADA, menos=()):
        """Nada por perto: nem surgimento, chefe ou portal, nem objeto no chão, nem (paredes) um enfeite na parede da célula."""
        if any(math.hypot(x - a, z - b) < r for a, b, r in longe):
            return False
        for a, b, p in coisas:
            dd = math.hypot(x - a, z - b)
            if 'Wall' in p:
                if any(k in p for k in paredes) and dd < 1.25:
                    return False
            elif dd < raio + 0.55 and not any(k in p for k in menos):
                return False
        return True

    circulos = []
    meus = []   # aparelhos já postos: os próximos ficam a pelo menos 3 m, para não amontoar numa parede só

    def por(p, x, z, r, circ=()):
        itens.append(dict(p=p, x=r3(x), z=r3(z), r=r3(r), h=1))
        if 'Blood_Pool' not in p:
            meus.append((x, z))
        coisas.append((x, z, p))
        cont[p] = cont.get(p, 0) + 1
        c, sn = math.cos(r), math.sin(r)
        for (dx, dz, raio) in circ:   # dx ao longo da frente da peça, dz para fora (a frente da peça olha para +z quando r = 0)
            circulos.append([r3(x + dx * c + dz * sn), r3(z - dx * sn + dz * c), raio])

    def sangue_no_piso(x, z, chance=1.0):
        for t in d['tiles']:
            if t['p'] in PISOS_COMUNS and abs(t['x'] - x) < 0.1 and abs(t['z'] - z) < 0.1 and rnd.random() < chance:
                trocar(t, rnd.choice(['SM_Env_Cat_Floor_Blood_01', 'SM_Env_Cat_Floor_Blood_02']))
                return True
        return False

    # ---- salas: células encostadas na parede do norte (olham para a câmera) e nas dos lados
    baralho = BARALHO[:]
    rnd.shuffle(baralho)
    k_baralho = 0
    trono = False
    sala_do_chefe = None
    if d.get('chefe'):
        for z in d['zonas']:
            if z['x0'] <= d['chefe']['x'] <= z['x1'] and z['z0'] <= d['chefe']['z'] <= z['z1']:
                sala_do_chefe = z['id']
    for zona in d['zonas']:
        if zona['id'] in ('chegada', 'escadaria'):
            continue
        cels = [(i, j) for j in range(nz) for i in range(nx)
                if chao(i, j) and zona['x0'] <= cx(i) <= zona['x1'] and zona['z0'] <= cz(j) <= zona['z1']]
        dentro = set(cels)
        porta = {(i, j) for (i, j) in cels if any(chao(i + a, j + b) and (i + a, j + b) not in dentro for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
        perto_porta = porta | {(i + a, j + b) for (i, j) in porta for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))}
        norte = [(i, j, 0.0) for (i, j) in cels if not chao(i, j - 1) and (i, j) not in perto_porta]
        lados = [(i, j, PI / 2) for (i, j) in cels if not chao(i - 1, j) and (i, j) not in perto_porta] + \
                [(i, j, -PI / 2) for (i, j) in cels if not chao(i + 1, j) and (i, j) not in perto_porta]
        rnd.shuffle(norte)
        rnd.shuffle(lados)

        def encostado(i, j, r, p):
            """Posição da peça encostada na parede dessa célula, ou None se não cabe."""
            a = APARELHOS.get(p, dict(recuo=0.0, circ=[], larg=1))
            x, z = cx(i), cz(j)
            if r == 0.0:
                z -= a['recuo']; viz = [(i - 1, j), (i + 1, j)]; parede = lambda q: not chao(q[0], q[1] - 1)
            elif r > 0:
                x -= a['recuo']; viz = [(i, j - 1), (i, j + 1)]; parede = lambda q: not chao(q[0] - 1, q[1])
            else:
                x += a['recuo']; viz = [(i, j - 1), (i, j + 1)]; parede = lambda q: not chao(q[0] + 1, q[1])
            if a['larg'] > 1 and not all(q in dentro and q not in perto_porta and parede(q) and livre(cx(q[0]), cz(q[1]), 0.5, paredes=('Torch', 'Gate')) for q in viz):
                return None
            if any(math.hypot(x - a2, z - b2) < 3.0 for a2, b2 in meus):
                return None
            return (x, z) if livre(x, z, 0.75 if a['larg'] == 1 else 1.0) else None

        if zona['id'] == sala_do_chefe:   # trono de ossos na parede do norte e duas estacas ao lado
            for (i, j, r) in sorted(norte, key=lambda q: abs(cx(q[0]) - (zona['x0'] + zona['x1']) / 2)):
                x, z = cx(i), cz(j)
                viz = [(i - 1, j), (i + 1, j)]
                if all(q in dentro and not chao(q[0], q[1] - 1) and livre(cx(q[0]), cz(q[1]), 0.4, paredes=(), menos=('Banner',)) for q in viz) \
                        and livre(x, z, 1.0, paredes=('Torch', 'Gate'), menos=('Banner',)):
                    por('SM_Prop_Cat_Bone_Throne_01', x, z, 0.0, [(0, 0.1, 1.05), (-0.95, 0.2, 0.5), (0.95, 0.2, 0.5)])
                    trono = True
                    for dx in (-2, 2):
                        q = encostado(i + dx, j, 0.0, 'SM_Prop_Cat_Impaled_01') if (i + dx, j) in dentro and not chao(i + dx, j - 1) else None
                        if q:
                            por('SM_Prop_Cat_Impaled_01', q[0], q[1], 0.0, APARELHOS['SM_Prop_Cat_Impaled_01']['circ'])
                    sangue_no_piso(x, z + cel)
                    break
            quantos = 1
        else:
            quantos = 4 if len(cels) >= 40 else 3 if len(cels) >= 20 else 2
        postos, falhas = 0, 0
        while postos < quantos and falhas < len(baralho):   # a carta da vez; se não cabe em lugar nenhum da sala, passa para a próxima
            p = baralho[k_baralho % len(baralho)]
            k_baralho += 1
            lugar = None
            for (i, j, r) in norte + lados:
                q = encostado(i, j, r, p)
                if q:
                    lugar = (i, j, r, q)
                    break
            if not lugar:
                falhas += 1
                continue
            i, j, r, q = lugar
            giro = r + (rnd.uniform(-0.12, 0.12) if APARELHOS[p]['larg'] == 1 else 0.0)
            por(p, q[0], q[1], giro, [(dx, dz, raio) for dx, dz, raio in APARELHOS[p]['circ']])
            postos += 1
            if p != 'SM_Prop_Cat_Spikes_01':   # sangue no chão, na frente do aparelho
                fx, fz = (cx(i), cz(j) + cel) if r == 0.0 else (cx(i) + cel * (1 if r > 0 else -1), cz(j))
                if not sangue_no_piso(fx, fz, 0.5) and rnd.random() < 0.5 and livre(fx, fz, 0.2):
                    por('SM_Prop_Cat_Blood_Pool_01', fx + rnd.uniform(-0.3, 0.3), fz + rnd.uniform(-0.3, 0.3), rnd.uniform(0, 2 * PI))
        # uma poça solta no meio da sala (passa-se por cima)
        meio = [(i, j) for (i, j) in cels if (i, j) not in perto_porta and all(chao(i + a, j + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        rnd.shuffle(meio)
        for (i, j) in meio[:1]:
            if livre(cx(i), cz(j), 0.3):
                por('SM_Prop_Cat_Blood_Pool_01', cx(i) + rnd.uniform(-0.4, 0.4), cz(j) + rnd.uniform(-0.4, 0.4), rnd.uniform(0, 2 * PI))

    # ---- corredores e salas: um piso de sangue aqui e ali
    for t in d['tiles']:
        if t['p'] in PISOS_COMUNS and sorte('piso', t['x'], t['z']) < 0.022:
            trocar(t, 'SM_Env_Cat_Floor_Blood_01' if sorte('piso2', t['x'], t['z']) < 0.6 else 'SM_Env_Cat_Floor_Blood_02')
            cont['piso de sangue'] = cont.get('piso de sangue', 0) + 1

    # ---- ralos: um em cada três tem a brasa acesa no fundo
    for t in d['tiles']:
        if t['p'] == 'SM_Env_Cat_Floor_04' and sorte('ralo', t['x'], t['z']) < 0.34:
            trocar(t, 'SM_Env_Cat_Floor_Glow_01')

    d['colisao']['circulos'] += circulos
    d['decor'] = dict(circulos=circulos)
    json.dump(d, open(caminho, 'w'), separators=SEP, ensure_ascii=False)
    print(nome, 'trono' if trono else 'SEM TRONO', {k.replace('SM_Prop_Cat_', '').replace('SM_Env_Cat_', '').replace('SM_Prop_', ''): v for k, v in sorted(cont.items())})


# ------------------------------------------------------------------ cemitério
GRAMAS = ('SM_Env_Ground_Grass_01', 'SM_Env_Ground_Grass_02')


def cemiterio():
    """Chão com cinco variações de capim (antes eram duas) e os marcos novos: a ruína da capela no fundo, o carro fúnebre
    largado ao lado do caminho, duas árvores da forca, as estátuas da Morte nas pontas do caminho, o poço, mãos saindo
    da terra perto das lápides, fogos-fátuos e cogumelos que brilham ao pé das árvores."""
    caminho = os.path.join(DADOS, 'mapa_cemiterio.json')
    d = json.load(open(caminho))
    desfazer(d)
    rnd = random.Random('horror:cemiterio')
    sorte = lambda *chave: random.Random('cemiterio:' + ':'.join(str(c) for c in chave)).random()
    itens = d['itens']
    cont = {}

    # ---- chão: 1 capim, 2 terra batida, 3 folhas secas, 5 capim alto, 4 lama com poça (poucas)
    for t in d['tiles']:
        if t['p'] in GRAMAS:
            u = sorte('chao', t['x'], t['z'])
            novo = 'SM_Env_Ground_Grass_01' if u < 0.6 else 'SM_Env_Ground_Grass_02' if u < 0.635 else 'SM_Env_Ground_Grass_03' if u < 0.82 \
                else 'SM_Env_Ground_Grass_05' if u < 0.98 else 'SM_Env_Ground_Grass_04'
            if novo != t['p']:
                trocar(t, novo)

    caminhos = [(t['x'], t['z']) for t in d['tiles'] if 'Path' in t['p']]
    lim = d['limites']
    proibido = [(c['x'], c['z'], 2.6) for c in d.get('covas', [])] + [(p['x'], p['z'], 4.5) for p in d.get('portais', [])]
    proibido += [(d['inicio'][0], d['inicio'][1], 4.5), (d['chefe']['x'], d['chefe']['z'], 5.0), (0.0, 0.0, 9.0)]   # a cripta do meio já é cheia
    coisas = [(it['x'], it['z'], 3.0 if 'Tree_Dead' in it['p'] else 0.5 if 'Bush' in it['p'] else 1.2) for it in itens if 'Fence' not in it['p'] and 'Wall_Stone' not in it['p']]

    def vago(x, z, raio, mato=True):
        if abs(x) > lim['x'] - raio - 1.5 or abs(z) > lim['z'] - raio - 1.5:
            return False
        if any(abs(x - a) < 1.0 + raio and abs(z - b) < 1.0 + raio for a, b in caminhos):
            return False
        if any(math.hypot(x - a, z - b) < r + raio for a, b, r in proibido):
            return False
        return not any(math.hypot(x - a, z - b) < r + raio for a, b, r in coisas if mato or r > 0.6)

    def perto(x, z, raio, alcance=5.0, passo=1.0):
        """O lugar vago mais perto de (x, z)."""
        melhor = None
        n = int(alcance / passo)
        for i in range(-n, n + 1):
            for j in range(-n, n + 1):
                q = (x + i * passo, z + j * passo)
                dd = math.hypot(i, j)
                if dd * passo <= alcance and vago(q[0], q[1], raio) and (melhor is None or dd < melhor[0]):
                    melhor = (dd, q)
        return melhor[1] if melhor else None

    circulos, caixas = [], []

    def por(p, x, z, r, raio=1.2, circ=()):
        itens.append(dict(p=p, x=r3(x), z=r3(z), r=r3(r), h=1))
        coisas.append((x, z, raio))
        cont[p] = cont.get(p, 0) + 1
        for (cx_, cz_, cr) in circ:
            circulos.append([r3(cx_), r3(cz_), cr])

    # ---- ruína da capela: no fundo (norte), no eixo do cemitério, de frente para a cripta. As paredes barram a passagem e o
    # portal fica aberto. A árvore que ficava bem na frente do portal sai (as que ficam dentro da ruína continuam lá)
    cx_, cz_ = 0.0, -30.0
    tirados = []
    for it in list(itens):
        if 'Tree_Dead' in it['p'] and abs(it['x'] - cx_) < 3.0 and cz_ + 0.5 < it['z'] < cz_ + 6.0:
            itens.remove(it)
            circ = next((c for c in d['colisao']['circulos'] if abs(c[0] - it['x']) < 0.02 and abs(c[1] - it['z']) < 0.02), None)
            if circ:
                d['colisao']['circulos'].remove(circ)
            tirados.append([it, circ])
            coisas[:] = [c for c in coisas if not (abs(c[0] - it['x']) < 0.02 and abs(c[1] - it['z']) < 0.02)]
    por('SM_Bld_Chapel_Ruin_01', cx_, cz_, 0.0, raio=7.0)
    for (x0, x1, z0, z1) in ((cx_ - 4.95, cx_ - 1.1, cz_ - 0.8, cz_ + 0.05), (cx_ + 1.1, cx_ + 4.7, cz_ - 0.8, cz_ + 0.05),
                             (cx_ - 4.6, cx_ - 3.8, cz_ - 6.4, cz_ - 0.8), (cx_ + 3.6, cx_ + 4.4, cz_ - 2.4, cz_ - 0.8)):
        caixas.append(dict(x0=r3(x0), x1=r3(x1), z0=r3(z0), z1=r3(z1)))

    # ---- carro fúnebre ao lado do caminho de cima, virado ao longo dele
    q = perto(-19.0, -9.6, 2.6, 6.0)
    if q:
        por('SM_Prop_Hearse_01', q[0], q[1], PI / 2 + 0.12, raio=3.2, circ=[(q[0] - 0.9, q[1], 1.0), (q[0] + 0.9, q[1], 1.0)])

    # ---- estátuas da Morte guardando as duas pontas do caminho de cima
    for (x, r) in ((-41.0, PI / 2), (41.0, -PI / 2)):
        if vago(x, -13.0, 0.3, mato=False) or True:
            por('SM_Prop_Statue_Reaper_01', x, -13.0, r, raio=1.5, circ=[(x, -13.0, 0.62)])

    # ---- árvores da forca e o poço, em clareiras
    for (x, z, r) in ((-25.0, -3.0, 0.4), (25.0, 9.0, -2.2)):
        q = perto(x, z, 3.2, 8.0)
        if q:
            por('SM_Env_Tree_Hanged_01', q[0], q[1], r, raio=3.4, circ=[(q[0], q[1], 0.4)])
    q = perto(17.0, 29.0, 1.6, 8.0)
    if q:
        por('SM_Prop_Well_01', q[0], q[1], 0.5, raio=2.0, circ=[(q[0], q[1], 0.9)])

    # ---- mãos saindo da terra perto das lápides
    lapides = [it for it in itens if 'Gravestone' in it['p'] or 'Grave_Cross' in it['p']]
    rnd.shuffle(lapides)
    n = 0
    for it in lapides:
        if n >= 10:
            break
        a = rnd.uniform(0, 2 * PI)
        x, z = it['x'] + 2.1 * math.cos(a), it['z'] + 2.1 * math.sin(a)
        if vago(x, z, 0.6):
            por('SM_Prop_Grave_Hand_01', x, z, rnd.uniform(0, 2 * PI), raio=1.0)
            n += 1

    # ---- cogumelos que brilham ao pé das árvores e fogos-fátuos espalhados (longe uns dos outros e dos postes)
    arvores = [it for it in itens if 'Tree_Dead' in it['p'] and not it.get('h')]
    rnd.shuffle(arvores)
    n = 0
    for it in arvores:
        if n >= 12:
            break
        a = rnd.uniform(0, 2 * PI)
        x, z = it['x'] + 1.15 * math.cos(a), it['z'] + 1.15 * math.sin(a)
        livre_ = not any(math.hypot(x - a2, z - b2) < r2 for a2, b2, r2 in proibido) and not any(abs(x - a2) < 1.3 and abs(z - b2) < 1.3 for a2, b2 in caminhos) \
            and not any(math.hypot(x - a2, z - b2) < 1.0 for a2, b2, r2 in coisas if r2 < 2.9)
        if livre_ and abs(x) < lim['x'] - 2 and abs(z) < lim['z'] - 2:
            por('SM_Prop_Mushrooms_01', x, z, rnd.uniform(0, 2 * PI), raio=0.8)
            n += 1
    luzes = [(it['x'], it['z']) for it in itens if 'Lantern' in it['p'] or 'Candles' in it['p']]
    n, tent = 0, 0
    while n < 12 and tent < 600:
        tent += 1
        x, z = rnd.uniform(-lim['x'] + 4, lim['x'] - 4), rnd.uniform(-lim['z'] + 4, lim['z'] - 4)
        if vago(x, z, 0.9) and not any(math.hypot(x - a, z - b) < 9.0 for a, b in luzes):
            por('SM_Prop_Wisp_01', x, z, rnd.uniform(0, 2 * PI), raio=1.0)
            luzes.append((x, z))
            n += 1

    d['colisao']['circulos'] += circulos
    d['colisao']['caixas'] += caixas
    d['decor'] = dict(circulos=circulos, caixas=caixas, tirados=tirados)
    json.dump(d, open(caminho, 'w'), separators=SEP, ensure_ascii=False)
    from collections import Counter
    print('cemiterio', dict(Counter(t['p'].replace('SM_Env_Ground_', '') for t in d['tiles'] if 'Grass' in t['p'])),
          {k.replace('SM_Prop_', '').replace('SM_Env_', '').replace('SM_Bld_', ''): v for k, v in sorted(cont.items())})


if __name__ == '__main__':
    quais = sys.argv[1:] or MASMORRAS + ['cemiterio']
    for nome in quais:
        if nome in MASMORRAS:
            masmorra(nome)
        elif nome == 'cemiterio':
            cemiterio()
