# Kimodo (.bvh, esqueleto SOMA de 30 ou 77 ossos) -> clipe no esqueleto do jogo (formato da biblioteca de animações).
# O clipe sai igual aos da pasta web/public/animacoes: um .glb sem malha, com os ossos do jogo (nomes do Mixamo),
# o repouso da biblioteca e 30 quadros por segundo. O build_monstro.py lê esse clipe como qualquer outro.
#
# Uso: python3 -I kimodo_para_jogo.py <parado.glb da biblioteca> <entrada.bvh> <saida.glb> [nome] [--frente]
#   --frente: o clipe só gira o corpo e não anda (útil quando o Kimodo andou para um lado torto).
#
# Como funciona: para cada osso, o giro no mundo em relação ao repouso do Kimodo vira o mesmo giro no mundo
# em relação ao repouso do jogo. Se o repouso do .bvh não for a pose em T (exportado sem --bvh_standard_tpose),
# cada osso é antes alinhado pela direção do osso no repouso, então funciona com os dois.
import sys, json, struct, math
import numpy as np

MAPA = {  # osso do jogo: osso do Kimodo (SOMA)
    'Hips': 'Hips', 'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Chest', 'Neck': 'Neck1', 'Head': 'Head',
    'LeftShoulder': 'LeftShoulder', 'LeftArm': 'LeftArm', 'LeftForeArm': 'LeftForeArm', 'LeftHand': 'LeftHand',
    'RightShoulder': 'RightShoulder', 'RightArm': 'RightArm', 'RightForeArm': 'RightForeArm', 'RightHand': 'RightHand',
    'LeftUpLeg': 'LeftLeg', 'LeftLeg': 'LeftShin', 'LeftFoot': 'LeftFoot', 'LeftToeBase': 'LeftToeBase',
    'RightUpLeg': 'RightLeg', 'RightLeg': 'RightShin', 'RightFoot': 'RightFoot', 'RightToeBase': 'RightToeBase',
}
# filho que dá a direção do osso no Kimodo (o primeiro que existir)
FILHO_SRC = {
    'Spine1': ['Spine2'], 'Spine2': ['Chest'], 'Chest': ['Neck1'], 'Neck1': ['Neck2', 'Head'], 'Head': ['HeadEnd'],
    'LeftShoulder': ['LeftArm'], 'LeftArm': ['LeftForeArm'], 'LeftForeArm': ['LeftHand'], 'LeftHand': ['LeftHandMiddle1', 'LeftHandMiddleEnd'],
    'RightShoulder': ['RightArm'], 'RightArm': ['RightForeArm'], 'RightForeArm': ['RightHand'], 'RightHand': ['RightHandMiddle1', 'RightHandMiddleEnd'],
    'LeftLeg': ['LeftShin'], 'LeftShin': ['LeftFoot'], 'LeftFoot': ['LeftToeBase'], 'LeftToeBase': ['LeftToeEnd'],
    'RightLeg': ['RightShin'], 'RightShin': ['RightFoot'], 'RightFoot': ['RightToeBase'], 'RightToeBase': ['RightToeEnd'],
}
FPS = 30

# ---------------------------------------------------------------- rotações (matrizes 3x3)
def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def q2m(q):  # glTF xyzw
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def m2q(m):
    t = np.trace(m)
    if t > 0:
        s = math.sqrt(t + 1) * 2; w = s / 4; x = (m[2, 1] - m[1, 2]) / s; y = (m[0, 2] - m[2, 0]) / s; z = (m[1, 0] - m[0, 1]) / s
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = math.sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2; w = (m[2, 1] - m[1, 2]) / s; x = s / 4; y = (m[0, 1] + m[1, 0]) / s; z = (m[0, 2] + m[2, 0]) / s
    elif m[1, 1] > m[2, 2]:
        s = math.sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2; w = (m[0, 2] - m[2, 0]) / s; x = (m[0, 1] + m[1, 0]) / s; y = s / 4; z = (m[1, 2] + m[2, 1]) / s
    else:
        s = math.sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2; w = (m[1, 0] - m[0, 1]) / s; x = (m[0, 2] + m[2, 0]) / s; y = (m[1, 2] + m[2, 1]) / s; z = s / 4
    q = np.array([x, y, z, w]); return q / np.linalg.norm(q)
def arco(a, b):  # menor giro que leva a direção a até b
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = float(np.dot(a, b))
    if c < -0.9999:
        e = np.cross(a, [1, 0, 0]) if abs(a[0]) < 0.9 else np.cross(a, [0, 1, 0]); e /= np.linalg.norm(e)
        return 2 * np.outer(e, e) - np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx / (1 + c)
def base(esq, cima):  # colunas: esquerda, cima, frente
    c = cima / np.linalg.norm(cima); e = esq - np.dot(esq, c) * c; e /= np.linalg.norm(e); f = np.cross(e, c)
    return np.stack([e, c, f], axis=1)

# ---------------------------------------------------------------- BVH
def ler_bvh(p):
    tk = open(p, encoding='utf-8', errors='replace').read().split()
    i = 0; juntas = []; pilha = []
    while tk[i] != 'MOTION':
        t = tk[i]
        if t in ('ROOT', 'JOINT'):
            juntas.append({'nome': tk[i + 1], 'pai': pilha[-1] if pilha else None, 'off': None, 'ch': []}); i += 2
        elif t == 'End':
            juntas.append({'nome': (juntas[pilha[-1]]['nome'] + '_End'), 'pai': pilha[-1], 'off': None, 'ch': [], 'fim': True}); i += 2
        elif t == '{':
            pilha.append(len(juntas) - 1); i += 1
        elif t == '}':
            pilha.pop(); i += 1
        elif t == 'OFFSET':
            juntas[pilha[-1]]['off'] = np.array([float(x) for x in tk[i + 1:i + 4]]); i += 4
        elif t == 'CHANNELS':
            n = int(tk[i + 1]); juntas[pilha[-1]]['ch'] = tk[i + 2:i + 2 + n]; i += 2 + n
        else:
            i += 1
    i += 1
    nq = int(tk[i + 1]); dt = float(tk[i + 4]); i += 5
    nc = sum(len(j['ch']) for j in juntas)
    dados = np.array([float(x) for x in tk[i:i + nq * nc]]).reshape(nq, nc)
    return juntas, dados, dt

def fk_bvh(juntas, dados):
    """Giro e posição no mundo de cada junta, por quadro (mesmas unidades do arquivo)."""
    nq = dados.shape[0]; R = {}; P = {}; col = 0
    for k, j in enumerate(juntas):
        loc = np.repeat(np.eye(3)[None], nq, 0); tr = np.repeat(j['off'][None], nq, 0).astype(float)
        for c in j['ch']:
            v = dados[:, col]; col += 1
            if c.endswith('position'):
                tr[:, 'XYZ'.index(c[0])] = v
            else:
                f = {'X': rx, 'Y': ry, 'Z': rz}[c[0]]
                loc = np.einsum('nij,njk->nik', loc, np.stack([f(math.radians(a)) for a in v]))
        if j['pai'] is None:
            R[k] = loc; P[k] = tr
        else:
            R[k] = np.einsum('nij,njk->nik', R[j['pai']], loc)
            P[k] = P[j['pai']] + np.einsum('nij,nj->ni', R[j['pai']], tr)
    return R, P

def repouso_bvh(juntas):
    P = {}
    for k, j in enumerate(juntas):
        P[k] = j['off'].astype(float) if j['pai'] is None else P[j['pai']] + j['off']
    return P

# ---------------------------------------------------------------- GLB da biblioteca
def ler_glb(p):
    d = open(p, 'rb').read(); L = struct.unpack('<I', d[12:16])[0]
    return json.loads(d[20:20 + L])

def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    frente = '--frente' in sys.argv
    lib, ent, sai = a[0], a[1], a[2]; nome = a[3] if len(a) > 3 else 'clipe'
    J = ler_glb(lib); NOS = J['nodes']; idx = {n['name']: i for i, n in enumerate(NOS)}
    pai = {}
    for i, n in enumerate(NOS):
        for c in n.get('children', []): pai[c] = i
    def lr(i): return q2m(NOS[i].get('rotation', [0, 0, 0, 1]))
    def lt(i): return np.array(NOS[i].get('translation', [0, 0, 0]), float)
    GR, GP = {}, {}
    def g(i):
        if i in GR: return
        if i in pai:
            g(pai[i]); GR[i] = GR[pai[i]] @ lr(i); GP[i] = GP[pai[i]] + GR[pai[i]] @ lt(i)
        else:
            GR[i] = lr(i); GP[i] = lt(i)
    for i in range(len(NOS)): g(i)
    ossos = [n['name'] for n in NOS if n['name'] in MAPA]

    juntas, dados, dt = ler_bvh(ent)
    jn = {j['nome']: k for k, j in enumerate(juntas)}
    falta = [s for s in MAPA.values() if s not in jn]
    if falta: sys.exit('faltam ossos do Kimodo no .bvh: ' + ', '.join(falta))
    R, P = fk_bvh(juntas, dados); P0 = repouso_bvh(juntas)
    # alinhamento: esquerda pelos quadris, cima pelo eixo Y do arquivo (o Kimodo usa Y para cima)
    A_src = base(P0[jn['LeftLeg']] - P0[jn['RightLeg']], np.array([0, 1.0, 0]))
    A_jogo = base(GP[idx['LeftUpLeg']] - GP[idx['RightUpLeg']], np.array([0, 1.0, 0]))
    A = A_jogo @ A_src.T
    # direção de cada osso no repouso (Kimodo, já no mundo do jogo) e no jogo; S leva a do jogo até a do Kimodo
    S = {}
    filho_jogo = {n['name']: [NOS[c]['name'] for c in n.get('children', [])] for n in NOS}
    for nm in ossos:
        src = MAPA[nm]; fs = [f for f in FILHO_SRC.get(src, []) if f in jn]; fj = [f for f in filho_jogo.get(nm, []) if f in MAPA]
        if nm == 'Hips' or not fs or not fj:
            S[nm] = None; continue
        dsrc = A @ (P0[jn[fs[0]]] - P0[jn[src]]); dj = GP[idx[fj[0]]] - GP[idx[nm]]
        S[nm] = arco(dj, dsrc)
    for nm in ossos:  # ossos sem filho herdam o alinhamento do pai
        if S[nm] is None:
            p = pai.get(idx[nm]); S[nm] = S.get(NOS[p]['name']) if p is not None and NOS[p]['name'] in S and S.get(NOS[p]['name']) is not None else np.eye(3)
    torto = max(math.degrees(math.acos(max(-1, min(1, (np.trace(S[n]) - 1) / 2)))) for n in ossos)

    # reamostra a 30 qps
    nq = dados.shape[0]; dur = (nq - 1) * dt; n = int(round(dur * FPS)) + 1
    ts = np.arange(n) / FPS
    fonte = np.clip(ts / dt, 0, nq - 1)
    def amostra_rot(Rs, t):
        i0 = int(math.floor(t)); i1 = min(i0 + 1, nq - 1); w = t - i0
        if w < 1e-6: return Rs[i0]
        q0, q1 = m2q(Rs[i0]), m2q(Rs[i1])
        if np.dot(q0, q1) < 0: q1 = -q1
        q = q0 * (1 - w) + q1 * w; return q2m(q / np.linalg.norm(q))
    def amostra_pos(Ps, t):
        i0 = int(math.floor(t)); i1 = min(i0 + 1, nq - 1); w = t - i0
        return Ps[i0] * (1 - w) + Ps[i1] * w

    hs = jn['Hips']
    esc = GP[idx['Hips']][1] / max(1e-6, P0[hs][1] - min(P0[k][1] for k in P0))
    chao = min(P0[k][1] for k in P0)
    rot = {nm: [] for nm in ossos}; tra = []
    p_ini = None
    for t in fonte:
        W = {}
        for nm in ossos:
            D = A @ amostra_rot(R[jn[MAPA[nm]]], t) @ A.T
            W[nm] = D @ S[nm] @ GR[idx[nm]]
        for nm in ossos:
            i = idx[nm]; pr = GR[pai[i]] if i in pai and NOS[pai[i]]['name'] not in W else (W[NOS[pai[i]]['name']] if i in pai else np.eye(3))
            loc = pr.T @ W[nm]; q = m2q(loc)
            if rot[nm] and np.dot(rot[nm][-1], q) < 0: q = -q
            rot[nm].append(q)
        p = A @ (amostra_pos(P[hs], t) - np.array([0, chao, 0])) * esc
        if p_ini is None: p_ini = p.copy()
        if frente: p = np.array([p_ini[0], p[1], p_ini[2]])
        par = GR[pai[idx['Hips']]] if idx['Hips'] in pai else np.eye(3)
        pp = GP[pai[idx['Hips']]] if idx['Hips'] in pai else np.zeros(3)
        tra.append(par.T @ (p - pp))

    # ---------------------------------------------------------------- GLB de saída (nós da biblioteca + animação nova)
    bufs = []; acc = []; bvs = []
    def add(arr, tipo):
        arr = np.ascontiguousarray(arr, dtype='<f4'); off = sum(len(b) for b in bufs)
        bufs.append(arr.tobytes()); bvs.append({'buffer': 0, 'byteOffset': off, 'byteLength': arr.nbytes})
        a_ = {'bufferView': len(bvs) - 1, 'componentType': 5126, 'count': int(arr.shape[0]), 'type': tipo}
        if tipo == 'SCALAR': a_['min'] = [float(arr.min())]; a_['max'] = [float(arr.max())]
        acc.append(a_); return len(acc) - 1
    it = add(ts.reshape(-1, 1), 'SCALAR'); ch = []; sm = []
    for nm in ossos:
        sm.append({'input': it, 'output': add(np.array(rot[nm]), 'VEC4'), 'interpolation': 'LINEAR'})
        ch.append({'sampler': len(sm) - 1, 'target': {'node': idx[nm], 'path': 'rotation'}})
    sm.append({'input': it, 'output': add(np.array(tra), 'VEC3'), 'interpolation': 'LINEAR'})
    ch.append({'sampler': len(sm) - 1, 'target': {'node': idx['Hips'], 'path': 'translation'}})
    bin_ = b''.join(bufs); bin_ += b'\0' * (-len(bin_) % 4)
    out = {'asset': {'version': '2.0', 'generator': 'Rupterya kimodo_para_jogo.py'}, 'scene': 0, 'scenes': J['scenes'], 'nodes': NOS,
           'animations': [{'name': nome, 'channels': ch, 'samplers': sm}], 'accessors': acc, 'bufferViews': bvs,
           'buffers': [{'byteLength': len(bin_)}]}
    js = json.dumps(out, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bin_
    open(sai, 'wb').write(glb)
    desl = np.array(tra[-1]) - np.array(tra[0])
    print(f'[kimodo] {nome}: {n} quadros, {dur:.2f} s, desloca {math.hypot(desl[0], desl[2]):.2f} m, '
          f'repouso {"em T" if torto < 25 else "fora do T, alinhado pelos ossos"} ({torto:.0f} graus no osso mais torto) -> {sai}')

if __name__ == '__main__':
    main()
