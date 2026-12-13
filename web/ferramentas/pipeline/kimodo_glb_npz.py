"""animation.glb do kimodo.cpp (esqueleto SOMA de 30 juntas, só ossos) -> NPZ no formato do Kimodo
(posed_joints, global_rot_mats), para o kimodo_retarget.py. python3 kimodo_glb_npz.py entrada.glb saida.npz"""
import json, struct, sys
import numpy as np


def ler_glb(caminho):
    b = open(caminho, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    p = 20 + n
    bn = struct.unpack('<I', b[p:p + 4])[0]
    binario = b[p + 8:p + 8 + bn]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
        k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(binario, '<f4', a['count'] * k, o).reshape(a['count'], k)
    return j, acc


def quat_mat(q):  # xyzw -> 3x3
    x, y, z, w = q[..., 0], q[..., 1], q[..., 2], q[..., 3]
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1),
                     np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                     np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def converter(entrada, saida):
    from kimodo_retarget import SOMA30
    j, acc = ler_glb(entrada)
    nos = j['nodes']
    pai = {}
    for i, n in enumerate(nos):
        for c in n.get('children', []):
            pai[c] = i
    nome = {i: n.get('name') for i, n in enumerate(nos)}
    idx = {nome[i]: i for i in nome}
    an = j['animations'][0]
    rot, trans, T = {}, {}, None
    for ch in an['channels']:
        s = an['samplers'][ch['sampler']]
        v = acc(s['output']); T = len(v)
        (rot if ch['target']['path'] == 'rotation' else trans)[ch['target']['node']] = v
    G = np.zeros((T, 30, 3, 3)); P = np.zeros((T, 30, 3))
    for k, nm in enumerate(SOMA30):
        i = idx[nm]
        R = quat_mat(rot[i].astype(np.float64)) if i in rot else np.broadcast_to(np.eye(3), (T, 3, 3))
        off = np.array(nos[i].get('translation', [0, 0, 0]), np.float64)
        p = pai.get(i)
        if p is None or nome[p] not in SOMA30:
            G[:, k] = R
            P[:, k] = trans[i] if i in trans else off
        else:
            kp = SOMA30.index(nome[p])
            G[:, k] = G[:, kp] @ R
            P[:, k] = P[:, kp] + np.einsum('tij,j->ti', G[:, kp], off)
    np.savez(saida, posed_joints=P.astype(np.float32), global_rot_mats=G.astype(np.float32))
    return T


if __name__ == '__main__':
    print(converter(sys.argv[1], sys.argv[2]), 'quadros')


def de_f32(pasta, saida, esqueleto_glb):
    """Saída crua do kmd-generate (root_positions.f32, local_rotations_xyzw.f32) -> NPZ, com os deslocamentos de
    descanso do SOMA de 30 juntas tirados de um animation.glb do kimodo.cpp (os nós trazem a translation)."""
    from kimodo_retarget import SOMA30, PAI30
    j, _ = ler_glb(esqueleto_glb)
    off = {n['name']: np.array(n.get('translation', [0, 0, 0]), np.float64) for n in j['nodes'] if 'name' in n}
    r = np.fromfile(f'{pasta}/root_positions.f32', '<f4').astype(np.float64).reshape(-1, 3)
    T = len(r)
    q = np.fromfile(f'{pasta}/local_rotations_xyzw.f32', '<f4').astype(np.float64).reshape(T, 30, 4)
    G = np.zeros((T, 30, 3, 3)); P = np.zeros((T, 30, 3))
    for k, nm in enumerate(SOMA30):
        R = quat_mat(q[:, k])
        if PAI30[k] is None:
            G[:, k] = R; P[:, k] = r
        else:
            kp = SOMA30.index(PAI30[k])
            G[:, k] = G[:, kp] @ R
            P[:, k] = P[:, kp] + np.einsum('tij,j->ti', G[:, kp], off[nm])
    np.savez(saida, posed_joints=P.astype(np.float32), global_rot_mats=G.astype(np.float32))
    return T
