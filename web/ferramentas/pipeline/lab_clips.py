"""Clipes do Laboratório (web/public/animacoes) dentro do charbuild.

Cada clipe da biblioteca é um GLB só com ossos, no esqueleto do jogo. Aqui ele vira a mesma coisa que os clipes feitos
por código: uma função fn(body, t) -> (rot, loc), com rot[osso] = rotação em eixos da armadura em relação ao repouso
(T) e loc['Hips'] = deslocamento do quadril. Assim o clipe entra no GLB do herói com o nome que o jogo espera.

trecho(): corta um pedaço do clipe (segundos), estica ou encolhe para o número de quadros do jogo, põe um instante do
clipe (o golpe) num instante escolhido do clipe do jogo, tira o deslocamento horizontal (os clipes do jogo são no
lugar) e emenda o começo e o fim numa pose (a guarda), para a troca de clipes não dar tranco."""
import os
import numpy as np
from mathutils import Quaternion
import animacoes_meshy as am

DIR = os.path.dirname(os.path.abspath(__file__))
LAB = os.path.join(DIR, '..', '..', 'public', 'animacoes')
_cache = {}


def _q(g):
    """quatérnio do glTF (x, y, z, w; Y para cima) -> mathutils nos eixos do Blender (Z para cima)."""
    return Quaternion((float(g[3]), float(g[0]), float(-g[2]), float(g[1])))


def carregar(chave):
    """chave: 'lutadores/maos-livres/combo-socos'. Devolve dict(n, dur, rot[osso] = lista de Quaternion por quadro
    (delta hierárquico em eixos da armadura), hips = (n, 3) deslocamento do quadril em metros do esqueleto base,
    hip0 = altura do quadril do esqueleto base)."""
    if chave in _cache:
        return _cache[chave]
    js, binario = am.ler_glb(os.path.join(LAB, chave + '.glb'))
    sk = am.Esqueleto(js)
    local, tq, dur = am.amostrar(js, binario, js['animations'][0])
    n = len(tq)
    pai = {}
    for o in am.OSSOS:
        p = sk.pai.get(sk.idx[o])
        nm = am.nome_osso(sk.nos[p]['name']) if p is not None else None
        pai[o] = nm if nm in am.OSSOS else None
    D, rot = {}, {}
    for o in am.OSSOS:
        Rw, Pw = sk.mundo(sk.idx[o], local, n)
        R0, P0 = sk.mundo(sk.idx[o])
        D[o] = am.qnorm(am.qmul(Rw, am.qinv(R0)))
        if o == 'Hips':
            hips = Pw - P0
            hip0 = float(P0[0][1])
    for o in am.OSSOS:
        d = D[o] if pai[o] is None else am.qnorm(am.qmul(am.qinv(D[pai[o]]), D[o]))
        rot[o] = [_q(d[i]) for i in range(n)]
    hb = np.column_stack([hips[:, 0], -hips[:, 2], hips[:, 1]])
    # caminho horizontal suavizado (o "andar" do clipe): é o que sai quando o clipe toca no lugar
    k = np.ones(15) / 15
    liso = hb.copy()
    for e in (0, 1):
        v = np.pad(hb[:, e], 15, mode='edge')
        liso[:, e] = np.convolve(np.convolve(v, k, 'same'), k, 'same')[15:-15]
    _cache[chave] = dict(n=n, dur=dur, fps=am.FPS, rot=rot, hips=hb, liso=liso, hip0=hip0)
    return _cache[chave]


def amostra(c, tempo):
    """Pose do clipe no tempo (s): (rot, hips)."""
    x = min(max(tempo * c['fps'], 0.0), c['n'] - 1.0)
    i = int(np.floor(x))
    j = min(i + 1, c['n'] - 1)
    u = x - i
    rot = {o: q[i].slerp(q[j], u) for o, q in c['rot'].items()}
    return rot, c['hips'][i] * (1 - u) + c['hips'][j] * u, c['liso'][i] * (1 - u) + c['liso'][j] * u


def _mistura(a, b, u):
    return {o: a[o].slerp(b[o], u) for o in a}


def _suave(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * (3 - 2 * u)


def trecho(chave, t0, t1, quadros, ancoras=(), solto=False, emenda=(0.0, 0.0), guarda=None, chao=True, espelho=False,
           sobe=1.0, ciclo=False):
    """Função de clipe do jogo. ancoras: [(segundo do clipe da biblioteca, segundo no clipe do jogo)], para o golpe cair
    no instante certo. solto: mantém o deslocamento horizontal do quadril (padrão: tira, com o começo e o fim em zero).
    emenda: segundos do começo e do fim misturados com a pose `guarda` (uma função de clipe; usa o quadro 0 dela).
    chao: sobe ou desce o clipe inteiro para o ponto mais baixo da malha encostar no chão. sobe: escala a altura dos
    saltos (acima do repouso). ciclo: clipe de corrida ou caminhada que se repete (t0 a t1 é uma passada inteira): tira
    o deslocamento em linha reta entre t0 e t1, para o quadril ficar no lugar e o fim emendar no começo, e espalha pelo
    ciclo a pequena diferença de pose entre o último quadro e o primeiro. Sem isso, num clipe curto que anda (o caminho
    suavizado não acompanha as pontas), o herói escorrega para a frente e volta ao começo a cada volta do ciclo."""
    c = carregar(chave)
    dur = quadros / 30.0
    pts = [(0.0, t0)] + sorted((g, s) for s, g in ancoras) + [(dur, t1)]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    estado = {}

    def tempo_lib(t):
        return float(np.interp(t * dur, xs, ys))

    if ciclo:
        ra, ha, _ = amostra(c, t0)
        rb, hb, _ = amostra(c, t1)
        fecha = {}
        for o in ra:
            d = ra[o] @ rb[o].inverted()         # o que falta para a pose final virar a inicial
            fecha[o] = -d if d.w < 0 else d
        # balanço do quadril em volta da linha reta (frente/trás e lados), quadro a quadro da biblioteca, suavizado em
        # roda: alguns clipes têm um tranco de poucos centímetros na raiz que, parado no lugar, vira um soluço
        M = max(4, int(round((t1 - t0) * c['fps'])))
        bal = np.zeros((M, 2))
        for j in range(M):
            hj = amostra(c, t0 + (t1 - t0) * j / M)[1]
            bal[j] = [hj[0] - (ha[0] + (hb[0] - ha[0]) * j / M), hj[1] - (ha[1] + (hb[1] - ha[1]) * j / M)]
        for _ in range(2):
            bal = 0.25 * np.roll(bal, 1, axis=0) + 0.5 * bal + 0.25 * np.roll(bal, -1, axis=0)

    def pose(body, t):
        tl = tempo_lib(t)
        rot, h, liso = amostra(c, tl)
        k = body.S['hip_z'] / c['hip0']
        h = np.array(h) * k
        if ciclo:
            u = (tl - t0) / (t1 - t0)
            x = (u % 1.0) * M
            j = int(np.floor(x)) % M
            b2 = bal[j] * (1 - (x - np.floor(x))) + bal[(j + 1) % M] * (x - np.floor(x))
            h[0] = b2[0] * k
            h[1] = b2[1] * k
            h[2] -= (hb[2] - ha[2]) * u * k
            rot = {o: Quaternion().slerp(fecha[o], u) @ q for o, q in rot.items()}
        elif not solto:
            h[0] -= liso[0] * k
            h[1] -= liso[1] * k
        else:
            ini = amostra(c, t0)[1] * k
            h[0] -= ini[0]
            h[1] -= ini[1]
        if sobe != 1.0 and h[2] > 0:
            h[2] *= sobe
        if espelho:
            rot2 = {}
            for o, q in rot.items():
                o2 = o.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')
                rot2[o2] = Quaternion((q.w, q.x, -q.y, -q.z))
            rot, h = rot2, np.array([-h[0], h[1], h[2]])
        return rot, h

    def fn(body, t):
        rot, h = pose(body, t)
        if chao and getattr(body, 'mesh', None) is not None and 'dz' not in estado:
            zs = []
            for i in range(quadros + 1):
                r2, h2 = pose(body, i / quadros)
                zs.append(float(body.skin(r2, {'Hips': tuple(h2)})[body.body_mask, 2].min()))
            estado['dz'] = -min(zs)
        h = np.array(h) + [0, 0, estado.get('dz', 0.0)]
        if guarda is not None and (emenda[0] > 0 or emenda[1] > 0):
            if 'g' not in estado:
                estado['g'] = guarda(body, 0.0)
            gr, gl = estado['g']
            s = t * dur
            u = 1.0
            if emenda[0] > 0 and s < emenda[0]:
                u = _suave(s / emenda[0])
            if emenda[1] > 0 and s > dur - emenda[1]:
                u = min(u, _suave((dur - s) / emenda[1]))
            if u < 1.0:
                todos = set(rot) | set(gr)
                rot = _mistura({o: gr.get(o, Quaternion()) for o in todos}, {o: rot.get(o, Quaternion()) for o in todos}, u)
                h = np.array(gl['Hips']) * (1 - u) + h * u
        return rot, {'Hips': tuple(float(x) for x in h)}
    return fn


def medir(chave, S, pontos=None):
    """Para escolher os trechos: por quadro, quanto cada mão e cada pé avança para a frente (m, em relação ao quadril) e
    a altura do quadril."""
    from toolkit import Pose
    c = carregar(chave)
    body = Pose(S)
    k = S['hip_z'] / c['hip0']
    out = []
    for i in range(c['n']):
        rot = {o: q[i] for o, q in c['rot'].items()}
        fk = body.fk(rot, {'Hips': tuple(c['hips'][i] * k)})
        linha = {}
        for nome, osso, fim in (('maoE', 'LeftHand', 'hand_end'), ('maoD', 'RightHand', 'hand_end')):
            sd = 1 if 'Left' in osso else -1
            p = Pose.point(fk, osso, np.array([sd * S['hand_end'], S.get('arm_y', 0.0), S['arm_z']]))
            linha[nome] = p
        for nome, osso in (('peE', 'LeftFoot'), ('peD', 'RightFoot')):
            linha[nome] = fk[osso][1]
        linha['quadril'] = fk['Hips'][1]
        out.append(linha)
    return out
