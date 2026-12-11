"""Heróis feitos no Meshy dentro do charbuild: carrega meshy/<Nome>_base.glb (já no repouso do jogo, saído do
meshy_prep.py), põe os pesos no esqueleto do jogo e devolve a malha pronta para ganhar o modificador Armature.

Pesos: automáticos (heat) nos ossos do corpo; o arco vai inteiro no osso 'Arco' e a corda nova no 'Arco' (pontas) e
no 'Corda' (meio, que a mão direita puxa); a capa (Arqueira) segue o tronco e só um pouco as pernas, como as saias dos
outros heróis."""
import os, json
import bpy
import numpy as np
from mathutils import Vector

DIR = os.path.dirname(os.path.abspath(__file__))
MD = os.path.join(DIR, 'meshy')


def ajuste(nome):
    return json.load(open(os.path.join(MD, nome + '_ajuste.json')))


def achar(V, pontos, tol=2e-4):
    """Índices dos vértices de V que estão nos pontos dados (o GLB muda a ordem dos vértices)."""
    P = np.asarray(pontos, float)
    if not len(P):
        return []
    out = []
    for p in P:
        d = np.linalg.norm(V - p, axis=1)
        out.extend(np.where(d < tol)[0].tolist())
    return sorted(set(out))


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def importar(nome):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MD, nome + '_base.glb'))
    novos = [o for o in bpy.data.objects if o not in antes]
    ob = next(o for o in novos if o.type == 'MESH')
    for o in novos:
        if o is not ob:
            bpy.data.objects.remove(o)
    ob.parent = None
    ob.matrix_world.identity()
    ob.name = nome + '_Mesh'
    me = ob.data
    # o GLB vem com um vértice por canto (faces lisas/planas): junta os que estão no mesmo lugar (a UV fica nos cantos)
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.to_mesh(me)
    bm.free()
    if me.has_custom_normals:
        bpy.context.view_layer.objects.active = ob
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    me.update()
    me.name = nome + '_Mesh'
    for p in me.polygons:
        p.use_smooth = False
    m = me.materials[0]
    m.name = 'M_' + nome + 'Meshy'
    for n in m.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image:
            n.image.name = nome + '_Textura'
            n.interpolation = 'Linear'
        if n.type == 'BSDF_PRINCIPLED':
            n.inputs['Roughness'].default_value = 0.85
            n.inputs['Metallic'].default_value = 0.0
    return ob


def pesos_heat(ob, ao, extra_nomes):
    """Pesos automáticos só nos ossos do corpo (os extras ficam de fora e entram depois)."""
    sc = bpy.context.scene
    for b in ao.data.bones:
        b.use_deform = b.name not in extra_nomes
    for o in sc.objects:
        o.select_set(o in (ob, ao))
    bpy.context.view_layer.objects.active = ao
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    for md in list(ob.modifiers):
        ob.modifiers.remove(md)
    ob.parent = None
    for b in ao.data.bones:
        b.use_deform = True
    me = ob.data
    nomes = [g.name for g in ob.vertex_groups]
    W = np.zeros((len(me.vertices), len(nomes)))
    for v in me.vertices:
        for g in v.groups:
            W[v.index, g.group] = g.weight
    return nomes, W


def capa(V, cor, S, cfg):
    """Vértices da capa: cor (verde), atrás do corpo e abaixo dos ombros."""
    c = np.asarray(cfg['cor'], float)
    perto = np.linalg.norm(cor - c, axis=1) < cfg.get('tol', 0.18)
    return perto & (V[:, 1] > cfg.get('y_min', 0.06)) & (V[:, 2] < S['arm_z'] - cfg.get('abaixo', 0.06))


def pesos_saia(V, S, nomes, topo=0.1, k0=0.22, k1=0.45):
    """Como saia_pesos dos heróis feitos por código: tronco em cima, quadril e um pouco das coxas embaixo."""
    ix = {n: i for i, n in enumerate(nomes)}
    W = np.zeros((len(V), len(nomes)))
    z = V[:, 2]
    # tronco por altura
    zs = [(S['hip_z'], 'Hips'), (S['spine_z'], 'Spine'), (S['spine1_z'], 'Spine1'), (S['spine2_z'], 'Spine2')]
    for i, p in enumerate(V):
        if p[2] >= S['spine2_z']:
            W[i, ix['Spine2']] = 1.0
            continue
        for (za, a), (zb, b) in zip(zs[:-1], zs[1:]):
            if za <= p[2] < zb:
                t = (p[2] - za) / (zb - za)
                W[i, ix[a]] += 1 - t
                W[i, ix[b]] += t
                break
        else:
            W[i, ix['Hips']] = 1.0
    perna = smooth(S['hip_z'] + topo, S['knee_z'], z) * (k1 - k0) + k0 * (z < S['hip_z'] + topo)
    lado = smooth(-0.06, 0.06, V[:, 0])
    joelho = smooth(S['knee_z'] + 0.08, S['knee_z'] - 0.12, z)
    for L, w in (('Left', lado), ('Right', 1 - lado)):
        W[:, ix[L + 'UpLeg']] += perna * w * (1 - joelho)
        W[:, ix[L + 'Leg']] += perna * w * joelho
    W[:, [ix[n] for n in ('Hips', 'Spine', 'Spine1', 'Spine2')]] *= (1 - perna)[:, None]
    return W


def pesos_manto(V, S, nomes, Wh, cfg):
    """Túnica comprida e capa (Mago do Meshy). Da cintura para baixo, longe das pernas, o pano segue o quadril e só em
    parte as pernas, como a túnica do Mago feito por código (wizard.robe_weights): na barra a túnica vai 85% com as
    pernas, a capa (atrás do corpo) só 22%. Calça e bota (perto do eixo de cada perna, abaixo do joelho) ficam com os
    pesos automáticos; a capa e o chapéu não pegam nada dos braços."""
    ix = {n: i for i, n in enumerate(nomes)}
    x, y, z = V.T
    hz, kz = S['hip_z'], S['knee_z']
    W = Wh.copy()
    lado = smooth(-0.05, 0.05, x)
    tj = smooth(kz + 0.08, kz - 0.12, z)
    pernas = np.zeros_like(W)
    for L, w in (('Left', lado), ('Right', 1 - lado)):
        pernas[:, ix[L + 'UpLeg']] += w * (1 - tj)
        pernas[:, ix[L + 'Leg']] += w * tj
    quadril = np.zeros_like(W)
    quadril[:, ix['Hips']] = 1.0
    braco = [ix[s + p] for s in ('Left', 'Right') for p in ('Arm', 'ForeArm', 'Hand')]
    capa = smooth(cfg.get('capa_y0', 0.08), cfg.get('capa_y1', 0.16), y)
    # capa e chapéu sem braço: o peso que o calor deu aos braços vai para o tronco (o ombro dos braços em T fica perto)
    tronco = [ix[n] for n in ('Spine2', 'Spine1', 'Spine', 'Neck')]
    tira = np.maximum(capa * smooth(hz, hz + 0.2, z), (z > S['head_z'] + 0.05).astype(float))
    wb = W[:, braco].sum(1) * tira
    W[:, braco] *= (1 - tira)[:, None]
    W[:, ix['Spine2']] += wb
    # mangas (fora do tronco, acima do quadril): só os ossos do próprio braço; o calor dava parte do pano largo ao
    # tronco, e com o braço abaixado esse pano ficava parado no lugar do T, como uma aba
    for sd, L in ((1, 'Left'), (-1, 'Right')):
        u = sd * x
        mg = (u > cfg.get('manga_x', 0.42)) & (z > hz + 0.15)
        if not mg.any():
            continue
        meus = [ix[L + n] for n in ('Shoulder', 'Arm', 'ForeArm', 'Hand')]
        outros = [i for i in range(len(nomes)) if i not in meus and nomes[i] in ix and not nomes[i].startswith(('Staff',))]
        sobra = W[np.ix_(mg, outros)].sum(1)
        W[np.ix_(mg, outros)] = 0.0
        dest = np.where(u[mg] > S['elbow_x'], ix[L + 'ForeArm'], ix[L + 'Arm'])
        W[np.where(mg)[0], dest] += sobra
    chapeu = z > S['head_z'] + cfg.get('chapeu_dz', 0.08)
    W[chapeu] = 0.0
    W[chapeu, ix['Head']] = 1.0
    # pano da cintura para baixo
    topo = hz + cfg.get('topo', 0.12)
    k_tun = 0.30 + 0.55 * smooth(hz, 0.15, z)
    k_capa = cfg.get('capa_k', 0.22) * smooth(1.08, 0.24, z)
    k = k_tun * (1 - capa) + k_capa * capa
    pano = pernas * k[:, None] + quadril * (1 - k)[:, None]
    b = smooth(topo, hz - 0.02, z)
    pano = W * (1 - b)[:, None] + pano * b[:, None]
    # calça e bota: perto do eixo da perna e abaixo do joelho, pesos automáticos
    d = np.minimum(np.hypot(x - S['leg_x'], y - S.get('leg_y', 0.0)), np.hypot(x + S['leg_x'], y - S.get('leg_y', 0.0)))
    perna = smooth(cfg.get('r1', 0.11), cfg.get('r0', 0.075), d) * smooth(cfg.get('z1', 0.46), cfg.get('z0', 0.38), z)
    W = pano * (1 - perna)[:, None] + W * perna[:, None]
    print('manto: %d vértices de pano, %d de calça/bota, %d de chapéu' % (int(((b > 0.5) & (perna < 0.5)).sum()),
                                                                         int((perna > 0.5).sum()), int(chapeu.sum())))
    return W


def cores_vertices(ob):
    me = ob.data
    img = next(n.image for n in me.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
    Wd, Hd = img.size
    px = np.array(img.pixels[:]).reshape(Hd, Wd, 4)[:, :, :3]
    uv = me.uv_layers.active.data
    col = np.zeros((len(me.vertices), 3))
    n = np.zeros(len(me.vertices))
    for p in me.polygons:
        for li, vi in zip(p.loop_indices, p.vertices):
            u, v = uv[li].uv
            col[vi] += px[min(Hd - 1, max(0, int(v * Hd))), min(Wd - 1, max(0, int(u * Wd)))]
            n[vi] += 1
    return col / np.maximum(n, 1)[:, None]


def montar(M, nome, ao, extra):
    """Malha do Meshy com os pesos no esqueleto ao. Devolve (obj, stats) como o make_mesh do charbuild."""
    aj = ajuste(nome)
    ob = importar(nome)
    me = ob.data
    V = np.array([v.co for v in me.vertices])
    extra_nomes = [b[0] for b in extra]
    nomes, W = pesos_heat(ob, ao, extra_nomes)
    for b in extra_nomes:
        if b not in nomes:
            ob.vertex_groups.new(name=b)
            nomes.append(b)
            W = np.column_stack([W, np.zeros(len(V))])
    ix = {n: i for i, n in enumerate(nomes)}
    cfg = getattr(M, 'MESHY_PESOS', {})
    if cfg.get('capa'):
        cor = cores_vertices(ob)
        m = capa(V, cor, M.S, cfg['capa'])
        Ws = pesos_saia(V, M.S, nomes, **cfg['capa'].get('saia', {}))
        # mistura: em cima (perto do ombro) fica o heat, descendo vai para a saia
        k = smooth(M.S['spine2_z'], M.S['spine1_z'], V[:, 2])[:, None] * m[:, None]
        W = W * (1 - k) + Ws * k
        print('capa: %d vértices' % int(m.sum()))
    if 'manto' in cfg:
        W = pesos_manto(V, M.S, nomes, W, cfg['manto'])
    for ar in (aj.get('armas') or ({'x': aj['arma']} if 'arma' in aj else {})).values():
        # arma feita à parte (cajado, espada, escudo...): inteira no osso dela, filho da mão
        arma = achar(V, ar['verts'])
        W[arma] = 0.0
        W[arma, ix[ar['osso']]] = 1.0
        print('arma: %d vértices no osso %s' % (len(arma), ar['osso']))
    if 'arco' in aj:
        arco, corda = achar(V, aj['arco']), achar(V, aj['corda'])
        W[arco] = 0.0
        W[arco, ix['Arco']] = 1.0
        nock = np.array(aj['nock'])
        for i in corda:
            W[i] = 0.0
            W[i, ix['Corda' if np.linalg.norm(V[i] - nock) < 0.05 else 'Arco']] = 1.0
        print('arco: %d vértices, corda: %d' % (len(arco), len(corda)))
    for mv in cfg.get('mover', []):
        # peso de um osso do corpo passa inteiro para um osso extra (o crânio do Esqueleto cai na morte): mv = (de, para)
        de, para = ix[mv[0]], ix[mv[1]]
        W[:, para] += W[:, de]
        W[:, de] = 0.0
        print('mover: %d vértices de %s para %s' % (int((W[:, para] > 0).sum()), mv[0], mv[1]))
    # sem peso: osso do corpo mais perto (pela cabeça do osso)
    vazio = W.sum(1) < 1e-6
    if vazio.any():
        cab = {b.name: np.array(b.head_local) for b in ao.data.bones if b.name not in extra_nomes}
        for i in np.where(vazio)[0]:
            W[i, ix[min(cab, key=lambda b: np.linalg.norm(V[i] - cab[b]))]] = 1.0
        print('sem peso: %d vértices' % int(vazio.sum()))
    # no máximo 4 ossos por vértice (o glTF leva 4), pesos pequenos fora
    o = np.argsort(-W, axis=1)
    keep = np.zeros_like(W, bool)
    np.put_along_axis(keep, o[:, :4], True, axis=1)
    W = np.where(keep & (W > 0.02), W, 0.0)
    W /= W.sum(1, keepdims=True)
    for g in list(ob.vertex_groups):
        ob.vertex_groups.remove(g)
    lista = []
    for b in nomes:
        g = ob.vertex_groups.new(name=b)
        k = ix[b]
        for i in np.where(W[:, k] > 0)[0]:
            g.add([int(i)], float(W[i, k]), 'REPLACE')
    for i in range(len(V)):
        lista.append({nomes[k]: float(W[i, k]) for k in np.where(W[i] > 0)[0]})
    tris = len(me.polygons)
    return ob, dict(verts=len(V), tris=tris, parts={'meshy': tris}, height=float(V[:, 2].max()), V=V, W=lista)
