"""Kimodo (NVIDIA, github.com/nv-tlabs/kimodo) -> clipes dos nossos heróis.

O Kimodo gera movimento humano a partir de texto. O NPZ que ele salva (demo ou kimodo_gen) traz o esqueleto SOMA de
30 juntas a 30 quadros por segundo, com Y para cima e a frente em +Z:
  posed_joints     (T, 30, 3)     posição de cada junta no mundo (metros)
  global_rot_mats  (T, 30, 3, 3)  rotação global de cada junta, relativa à pose de descanso em T (descanso = identidade)
  foot_contacts    (T, 4)         pé no chão (esq. calcanhar, esq. dedos, dir. calcanhar, dir. dedos)

Aqui viramos isso numa função de clipe no formato dos CLIPS dos heróis: fn(body, t) -> (rot, loc), com as rotações em
eixos da armadura relativas à pose em T (o que bl_common.apply_pose espera) e o deslocamento do quadril.

Como: para cada osso nosso pega a junta SOMA equivalente e usa a rotação global dela (o que inclui as juntas do meio,
por isso o pescoço de duas juntas cabe no nosso de uma). As poses de descanso não apontam os ossos exatamente para o
mesmo lado, então cada osso ganha um alinhamento fixo (a menor rotação que leva a direção de descanso do SOMA à
nossa). O quadril anda na escala das pernas do herói, e por padrão o clipe fica no lugar (o jogo é quem move o herói).
"""
import math
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from characters import skeleton

SOMA30 = ['Hips', 'Spine1', 'Spine2', 'Chest', 'Neck1', 'Neck2', 'Head', 'Jaw', 'LeftEye', 'RightEye',
          'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftHandThumbEnd', 'LeftHandMiddleEnd',
          'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'RightHandThumbEnd', 'RightHandMiddleEnd',
          'LeftLeg', 'LeftShin', 'LeftFoot', 'LeftToeBase', 'RightLeg', 'RightShin', 'RightFoot', 'RightToeBase']
PAI30 = [None, 'Hips', 'Spine1', 'Spine2', 'Chest', 'Neck1', 'Neck2', 'Head', 'Head', 'Head',
         'Chest', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftHand',
         'Chest', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'RightHand',
         'Hips', 'LeftLeg', 'LeftShin', 'LeftFoot', 'Hips', 'RightLeg', 'RightShin', 'RightFoot']
J = {n: i for i, n in enumerate(SOMA30)}

# nosso osso -> (junta SOMA de onde vem a rotação, junta filha que dá a direção do osso; None = mesma direção do nosso)
MAPA = {'Hips': ('Hips', 'Spine1'), 'Spine': ('Spine1', 'Spine2'), 'Spine1': ('Spine2', 'Chest'),
        'Spine2': ('Chest', 'Neck1'), 'Neck': ('Neck2', 'Head'), 'Head': ('Head', None)}
for _L in ('Left', 'Right'):
    MAPA.update({_L + 'Shoulder': (_L + 'Shoulder', _L + 'Arm'), _L + 'Arm': (_L + 'Arm', _L + 'ForeArm'),
                 _L + 'ForeArm': (_L + 'ForeArm', _L + 'Hand'), _L + 'Hand': (_L + 'Hand', _L + 'HandMiddleEnd'),
                 _L + 'UpLeg': (_L + 'Leg', _L + 'Shin'), _L + 'Leg': (_L + 'Shin', _L + 'Foot'),
                 _L + 'Foot': (_L + 'Foot', _L + 'ToeBase'), _L + 'ToeBase': (_L + 'ToeBase', None)})

# SOMA (Y para cima, frente +Z) -> Blender (Z para cima, frente -Y). A esquerda do personagem é +X nos dois.
K = np.array([[1.0, 0.0, 0.0], [0.0, 0.0, -1.0], [0.0, 1.0, 0.0]])
FPS = 30


# ordem das 77 juntas do SOMA completo (o que a demo e o kimodo_gen exportam); as 30 do modelo estão todas nela
SOMA77 = ['Hips', 'Spine1', 'Spine2', 'Chest', 'Neck1', 'Neck2', 'Head', 'HeadEnd', 'Jaw', 'LeftEye', 'RightEye',
          'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand']
for _L in ('Left', 'Right'):
    if _L == 'Right':
        SOMA77 += ['RightShoulder', 'RightArm', 'RightForeArm', 'RightHand']
    for _d, _n in (('Thumb', 3), ('Index', 4), ('Middle', 4), ('Ring', 4), ('Pinky', 4)):
        SOMA77 += [f'{_L}Hand{_d}{k}' for k in range(1, _n + 1)] + [f'{_L}Hand{_d}End']
SOMA77 += ['LeftLeg', 'LeftShin', 'LeftFoot', 'LeftToeBase', 'LeftToeEnd', 'RightLeg', 'RightShin', 'RightFoot',
           'RightToeBase', 'RightToeEnd']
assert len(SOMA77) == 77


def ler(caminho):
    z = np.load(caminho)
    P, G = z['posed_joints'].astype(np.float64), z['global_rot_mats'].astype(np.float64)
    if P.shape[1] == 77:
        sel = [SOMA77.index(n) for n in SOMA30]
        P, G = P[:, sel], G[:, sel]
    if P.shape[1:] != (30, 3) or G.shape[1:] != (30, 3, 3):
        raise ValueError(f'{caminho}: esperado o esqueleto SOMA de 30 ou 77 juntas (veio {P.shape} / {G.shape})')
    pe = z['foot_contacts'] if 'foot_contacts' in z.files else None
    return P, G, pe


def descanso(P, G):
    """Deslocamento de cada junta em relação à mãe na pose de descanso (constante em todos os quadros)."""
    off = np.zeros((30, 3))
    for j, pai in enumerate(PAI30):
        if pai is not None:
            p = J[pai]
            off[j] = np.einsum('tji,tj->ti', G[:, p], P[:, j] - P[:, p]).mean(0)
    pos = np.zeros((30, 3))
    for j, pai in enumerate(PAI30):
        if pai is not None:
            pos[j] = pos[J[pai]] + off[j]
    return off, pos


def _alinhar(a, b):
    """Menor rotação (3x3) que leva a direção a até a direção b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), float(np.dot(a, b))
    if c < -0.9999:
        eixo = np.cross(a, [1, 0, 0]) if abs(a[0]) < 0.9 else np.cross(a, [0, 1, 0])
        eixo /= np.linalg.norm(eixo)
        return 2 * np.outer(eixo, eixo) - np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx / (1 + c)


def _suave(x, janela):
    """Média móvel com as pontas espelhadas (tira a trajetória e deixa o balanço)."""
    if janela < 2:
        return x.copy()
    k = int(janela) | 1
    pad = k // 2
    xp = np.concatenate([x[pad:0:-1], x, x[-2:-pad - 2:-1]], 0)
    ker = np.ones(k) / k
    return np.stack([np.convolve(xp[:, i], ker, mode='valid') for i in range(x.shape[1])], 1)


def ossos_da_armadura(arm):
    """Esqueleto de uma armadura do Blender (por exemplo um herói do Meshy importado do GLB) no formato que o
    converter aceita no lugar de S: nome -> (cabeça, ponta, pai), em espaço da armadura."""
    return {b.name: (b.head_local.copy(), b.tail_local.copy(), b.parent.name if b.parent else None) for b in arm.data.bones}


def aplicar(arm, rot, loc):
    """Põe um quadro (rot, loc no formato dos clipes) numa armadura qualquer: a rotação em eixos da armadura vira a
    rotação local do osso (Rb⁻¹·q·Rb), o deslocamento do quadril idem."""
    for pb in arm.pose.bones:
        Rb = pb.bone.matrix_local.to_quaternion()
        q = rot.get(pb.name)
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = Rb.inverted() @ q @ Rb if q is not None else Quaternion()
        d = loc.get(pb.name)
        pb.location = (Rb.inverted() @ Vector(d)) if d is not None else Vector()


def converter(caminho, S, inicio=0, fim=None, no_lugar=True, girar='suave', ciclo=False):
    """Retorna (fn, quadros, info). inicio/fim em quadros do NPZ (30 fps); fim exclusivo.
    no_lugar: tira a trajetória do quadril (fica só o balanço).
    girar: 'suave' tira a curva lenta do corpo (andar, correr: o herói olha sempre para a frente, o jogo é quem gira);
    'inicio' só vira o clipe para começar olhando para a frente (golpes e giros: a torção e o giro ficam);
    None não mexe. ciclo: emenda o fim no começo (para Idle, Walk, Run)."""
    P, G, pe = ler(caminho)
    off, rest = descanso(P, G)
    fim = len(P) if fim is None else fim
    P, G = P[inicio:fim], G[inicio:fim]
    T = len(P)
    if T < 2:
        raise ValueError('trecho curto demais')

    ossos = S if isinstance(S, dict) else {nm: (Vector(h), Vector(t), pai) for nm, h, t, pai in skeleton(S)}
    # alinhamento fixo de cada osso (direção de descanso do SOMA -> a nossa)
    Q = {}
    for nm, (h, t, _) in ossos.items():
        if nm not in MAPA:
            continue
        junta, filha = MAPA[nm]
        y = np.array(t - h)
        r = K @ off[J[filha]] if filha else y
        Q[nm] = _alinhar(r, y)

    # tirar a curva do corpo: guinada do quadril suavizada (o que sobra é o balanço do passo)
    yaw = np.zeros(T)
    if girar:
        frente = np.einsum('tij,j->ti', G[:, J['Hips']], [0.0, 0.0, 1.0])
        bruto = np.unwrap(np.arctan2(frente[:, 0], frente[:, 2]))
        yaw = _suave(bruto[:, None], FPS * 0.8)[:, 0] if girar == 'suave' else np.full(T, bruto[:3].mean())
    tira = np.stack([np.array([[math.cos(-a), 0, math.sin(-a)], [0, 1, 0], [-math.sin(-a), 0, math.cos(-a)]]) for a in yaw])

    # escala pelas pernas; altura do quadril em pé no descanso (dedo no chão)
    perna_s = np.linalg.norm(off[J['LeftShin']]) + np.linalg.norm(off[J['LeftFoot']])
    hu, kn, an = ossos['LeftUpLeg'][0], ossos['LeftLeg'][0], ossos['LeftFoot'][0]
    escala = ((kn - hu).length + (an - kn).length) / perna_s
    toes = np.concatenate([P[:, J['LeftToeBase'], 1], P[:, J['RightToeBase'], 1]])
    folga = float(np.percentile(toes, 5))          # altura do dedo quando apoiado
    quadril_s = rest[J['Hips'], 1] - min(rest[J['LeftToeBase'], 1], rest[J['RightToeBase'], 1]) + folga

    raiz = P[:, J['Hips']].copy()
    if no_lugar:
        raiz[:, [0, 2]] -= _suave(raiz[:, [0, 2]], FPS)
    else:
        raiz[:, [0, 2]] -= raiz[0, [0, 2]]
    if girar:
        raiz = np.einsum('tij,tj->ti', tira, raiz * [1, 0, 1]) + raiz * [0, 1, 0]

    quadros = []
    for f in range(T):
        Gf = G[f]
        if girar:
            Gf = np.einsum('ij,kjl->kil', tira[f], Gf)
        D = {}
        for nm in ossos:
            if nm in MAPA:
                D[nm] = K @ Gf[J[MAPA[nm][0]]] @ K.T @ Q[nm].T
        rot = {}
        for nm, (_, _, pai) in ossos.items():
            if nm not in D:
                continue
            local = D[nm] if pai is None else D[pai].T @ D[nm]
            rot[nm] = Matrix(local.tolist()).to_quaternion()
        d = K @ raiz[f]
        loc = (float(d[0] * escala), float(d[1] * escala), float((raiz[f, 1] - quadril_s) * escala))
        quadros.append((rot, {'Hips': loc}))
    # mesmo sinal de quaternion de um quadro para o outro (interpolação pelo caminho curto)
    for f in range(1, T):
        for nm, q in quadros[f][0].items():
            if q.dot(quadros[f - 1][0][nm]) < 0:
                q.negate()

    if ciclo:   # emenda: mistura o último terço de segundo com o começo
        n = min(T // 4, 10)
        for i in range(n):
            u = (i + 1) / (n + 1)
            a, b = quadros[T - n + i], quadros[i]
            rot = {nm: a[0][nm].slerp(b[0][nm], u) for nm in a[0]}
            la, lb = Vector(a[1]['Hips']), Vector(b[1]['Hips'])
            quadros[T - n + i] = (rot, {'Hips': tuple(la.lerp(lb, u))})

    def fn(body, t):
        x = min(max(t, 0.0), 1.0) * (T - 1)
        i = min(int(x), T - 2)
        u = x - i
        a, b = quadros[i], quadros[i + 1]
        rot = {nm: a[0][nm].slerp(b[0][nm], u) for nm in a[0]}
        loc = {'Hips': tuple(Vector(a[1]['Hips']).lerp(Vector(b[1]['Hips']), u))}
        return rot, loc

    info = dict(quadros=T, segundos=round(T / FPS, 3), escala=round(escala, 3), contatos=None if pe is None else pe[inicio:fim].mean(0).round(2).tolist())
    return fn, T - 1, info
