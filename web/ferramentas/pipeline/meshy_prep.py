"""Prepara um herói gerado no Meshy (imagem -> 3D) para o rig do jogo.
Uso: python3 meshy_prep.py <Nome> [--vistas]
Entrada: meshy/<Nome>.json (altura, triângulos, juntas medidas na pose do Meshy, torção dos punhos, arco) e o GLB
original do Meshy em meshy/fonte/ (fica fora do git).
Saída: meshy/<Nome>_base.glb (malha baixa no repouso do jogo, UV novo, cor do original assada numa textura) e
meshy/<Nome>_ajuste.json (o esqueleto S medido e, na Arqueira, o arco: cabo, pontas, corda e apoio da flecha).

Passos: normaliza (altura, pés em z = 0, centro do tronco), reduz (collapse), faz UV novo e assa a cor do original,
monta um esqueleto temporário nas juntas da pose do Meshy com pesos automáticos (heat) e leva a malha para o repouso
do jogo (braços em T com a palma para baixo, pernas retas, pés para a frente); depois mede o esqueleto final."""
import bpy, bmesh, sys, os, json, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion

DIR = os.path.dirname(os.path.abspath(__file__))
MD = os.path.join(DIR, 'meshy')
LADOS = (('L', 'Left', 1), ('R', 'Right', -1))


def ler(nome):
    cfg = json.load(open(os.path.join(MD, nome + '.json')))
    L = dict(cfg['lados'])
    if cfg.get('espelho'):
        L['R'] = {k: [-v[0], v[1], v[2]] for k, v in L['L'].items()}
    cfg['lados'] = {s: {k: np.array(v, float) for k, v in j.items()} for s, j in L.items()}
    return cfg


def importar(cfg):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MD, cfg['fonte']), merge_vertices=True)
    hi = [o for o in bpy.context.selected_objects if o.type == 'MESH'][0]
    hi.name = 'alto'
    me = hi.data
    V = np.array([v.co for v in me.vertices])
    z0, z1 = V[:, 2].min(), V[:, 2].max()
    H = cfg['altura']
    V = (V - [0, 0, z0]) * (H / (z1 - z0))
    # centro do tronco: faixa do peito/cintura (55% a 70% da altura), só o miolo
    m = (V[:, 2] > 0.55 * H) & (V[:, 2] < 0.70 * H) & (np.abs(V[:, 0]) < 0.2)
    V[:, 0] -= (np.percentile(V[m, 0], 5) + np.percentile(V[m, 0], 95)) / 2
    V[:, 1] -= (np.percentile(V[m, 1], 5) + np.percentile(V[m, 1], 95)) / 2
    b = cfg.get('bracos')
    if b:
        # braços compridos demais (os bonecos em T do Meshy 7.5 têm a envergadura maior que a altura): encurta do ombro
        # para fora, só no comprimento
        u = np.abs(V[:, 0]) - b['ombro']
        m = u > 0
        V[m, 0] = np.sign(V[m, 0]) * (b['ombro'] + u[m] * b['k'])
    me.vertices.foreach_set('co', V.ravel())
    me.update()
    return hi


def decimar(hi, alvo, nome='baixo'):
    sc = bpy.context.scene
    lo = hi.copy()
    lo.data = hi.data.copy()
    lo.name = nome
    sc.collection.objects.link(lo)
    bpy.context.view_layer.objects.active = lo
    for o in sc.objects:
        o.select_set(o == lo)
    md = lo.modifiers.new('dec', 'DECIMATE')
    md.decimate_type = 'COLLAPSE'
    md.ratio = alvo / len(hi.data.polygons)
    md.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='dec')
    return lo


# a arma feita à parte fica longe do corpo enquanto a cor é assada (os raios de uma peça não pegam a outra)
LONGE = np.array([3.0, 0.0, 0.0])


def arma_preparar(a, i=0):
    """Arma gerada à parte no Meshy (o cajado do Mago): de pé, com a base em z = 0, o comprimento pedido e o eixo do cabo
    em x = y = 0, deslocada para LONGE. Devolve (alto, baixo)."""
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MD, a['fonte']), merge_vertices=True)
    novos = [o for o in bpy.data.objects if o not in antes]
    hi = next(o for o in novos if o.type == 'MESH')
    me = hi.data
    V = np.array([v.co for v in me.vertices])
    V = V @ np.array(hi.matrix_world.to_3x3()).T + np.array(hi.matrix_world.translation)
    for o in novos:
        if o is not hi:
            bpy.data.objects.remove(o)
    hi.parent = None
    hi.matrix_world.identity()
    hi.name = 'arma_alto%d' % i
    z0, z1 = V[:, 2].min(), V[:, 2].max()
    V = (V - [0, 0, z0]) * (a['comprimento'] / (z1 - z0))
    if a.get('centrar', True):
        perto = np.abs(V[:, 2] - a['pegada']) < max(0.02, a.get('faixa', 0.06 * a['comprimento']))
        V -= [np.median(V[perto, 0]), np.median(V[perto, 1]), 0]
    else:
        V -= [(V[:, 0].min() + V[:, 0].max()) / 2, (V[:, 1].min() + V[:, 1].max()) / 2, 0]
    if a.get('pegada_x') is not None:
        V[:, 0] -= a['pegada_x']
    me.vertices.foreach_set('co', (V + LONGE + [2.0 * i, 0, 0]).ravel())
    me.update()
    return hi, decimar(hi, a['tris'], 'arma_baixo%d' % i)


def uv_xatlas(lo, tam):
    """UV nova pelo xatlas (pip install xatlas): ilhas maiores e mais bem arrumadas que o smart_project (no Mago, ~45% a
    mais de textura por metro e ~10% menos vértices divididos nas costuras)."""
    import xatlas
    me = lo.data
    V = np.array([v.co for v in me.vertices], dtype=np.float32)
    F = np.array([p.vertices[:] for p in me.polygons], dtype=np.uint32)
    at = xatlas.Atlas()
    at.add_mesh(V, F)
    co = xatlas.ChartOptions()
    co.normal_seam_weight = 0.0           # sem normais no jogo: a costura pode cruzar quinas
    co.normal_deviation_weight = 1.0
    co.max_cost = 4.0
    po = xatlas.PackOptions()
    po.resolution, po.padding, po.bilinear, po.blockAlign = tam, max(2, tam // 512), True, True
    at.generate(co, po)
    vmap, idx, uvs = at[0]
    assert np.array_equal(vmap[idx], F), 'xatlas mudou a ordem dos triângulos'
    uv = me.uv_layers.active.data
    for p in me.polygons:
        for k, li in enumerate(p.loop_indices):
            uv[li].uv = tuple(uvs[idx[p.index][k]])
    me.update()
    print('xatlas: %d ilhas, %d vértices com as costuras, %.0f%% da textura usada' % (at.chart_count, len(vmap),
                                                                                    100 * at.utilization))


def reduzir(hi, alvo, extra=None, angulo=66, uv='smart', tam=1024):
    lo = decimar(hi, alvo)
    if extra is not None:
        # a arma entra na mesma malha (e na mesma textura) antes da UV nova
        sc = bpy.context.scene
        extras = extra if isinstance(extra, (list, tuple)) else [extra]
        for o in sc.objects:
            o.select_set(o == lo or o in extras)
        bpy.context.view_layer.objects.active = lo
        bpy.ops.object.join()
    while lo.data.uv_layers:
        lo.data.uv_layers.remove(lo.data.uv_layers[0])
    lo.data.uv_layers.new(name='UVMap')
    if uv == 'xatlas':
        uv_xatlas(lo, tam)
    else:
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(angulo), island_margin=0.004, area_weight=0.0,
                                 correct_aspect=True, scale_to_bounds=False)
        bpy.ops.uv.pack_islands(margin=0.004, rotate=True)
        bpy.ops.object.mode_set(mode='OBJECT')
    for p in lo.data.polygons:
        p.use_smooth = False
    return lo


def assar(hi, lo, nome, tam):
    """Cor base do original (emissão) assada na UV nova da malha baixa. hi pode ser uma lista (corpo e arma)."""
    sc = bpy.context.scene
    his = hi if isinstance(hi, (list, tuple)) else [hi]
    for h in his:
        nt = h.data.materials[0].node_tree
        bsdf = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
        texn = bsdf.inputs['Base Color'].links[0].from_node
        out = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL')
        em = nt.nodes.new('ShaderNodeEmission')
        nt.links.new(texn.outputs['Color'], em.inputs['Color'])
        nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    img = bpy.data.images.new(nome + '_Textura', tam, tam, alpha=False)
    img.generated_color = VAZIO + (1.0,)
    ml = bpy.data.materials.new('M_' + nome + 'Meshy')
    ml.use_nodes = True
    tn = ml.node_tree.nodes.new('ShaderNodeTexImage')
    tn.image = img
    bs = next(x for x in ml.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    ml.node_tree.links.new(tn.outputs['Color'], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = 0.85
    ml.node_tree.nodes.active = tn
    lo.data.materials.clear()
    lo.data.materials.append(ml)
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 4
    bk = sc.render.bake
    bk.use_selected_to_active, bk.cage_extrusion, bk.max_ray_distance, bk.margin = True, 0.015, 0.06, 0
    bk.use_clear = False                  # o fundo fica com a cor VAZIO e preencher() faz a margem (até a borda toda)
    for o in sc.objects:
        o.select_set(o in his or o == lo)
    bpy.context.view_layer.objects.active = lo
    bpy.ops.object.bake(type='EMIT')
    preencher(img)
    return img


VAZIO = (1.0, 0.0, 1.0)     # cor de fundo da textura antes de assar (nenhuma ilha fica com essa cor exata)


def preencher(img):
    """O fundo entre as ilhas recebe a cor da ilha mais perto: no jogo a textura tem mipmaps, e de longe (a câmera do
    jogo) o fundo preto vazaria nas bordas das ilhas como riscos escuros."""
    from scipy.ndimage import distance_transform_edt
    W, H = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4)
    vazio = np.all(np.abs(px[:, :, :3] - VAZIO) < 2e-3, axis=2)
    _, (iy, ix) = distance_transform_edt(vazio, return_indices=True)
    px[vazio] = px[iy[vazio], ix[vazio]]
    img.pixels.foreach_set(px.ravel())
    img.update()
    print('textura: %.0f%% do fundo preenchido com a cor da ilha mais perto' % (100 * vazio.mean()))


def cores(lo, img):
    """Cor média (da textura assada) de cada vértice."""
    me = lo.data
    W, H = img.size
    px = np.array(img.pixels[:]).reshape(H, W, 4)[:, :, :3]
    uv = me.uv_layers.active.data
    col = np.zeros((len(me.vertices), 3))
    n = np.zeros(len(me.vertices))
    for p in me.polygons:
        for li, vi in zip(p.loop_indices, p.vertices):
            u, v = uv[li].uv
            col[vi] += px[min(H - 1, max(0, int(v * H))), min(W - 1, max(0, int(u * W)))]
            n[vi] += 1
    return col / np.maximum(n, 1)[:, None]


def uv_da_cor(lo, img, alvo):
    """UV (centro de uma face) cuja cor na textura assada é a mais parecida com alvo."""
    me = lo.data
    W, H = img.size
    px = np.array(img.pixels[:]).reshape(H, W, 4)[:, :, :3]
    uv = me.uv_layers.active.data
    best, bu = 9.0, [0.5, 0.5]
    for p in me.polygons:
        u = sum(uv[li].uv[0] for li in p.loop_indices) / len(p.loop_indices)
        v = sum(uv[li].uv[1] for li in p.loop_indices) / len(p.loop_indices)
        c = px[min(H - 1, int(v * H)), min(W - 1, int(u * W))]
        d = float(np.sum((c - alvo) ** 2))
        if d < best:
            best, bu = d, [u, v]
    return bu


def dist_seg(P, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * d), axis=1)


def tirar_corda(lo, col, c):
    """A corda que o Meshy fez (da ponta de cima até a frente do corpo) sai; os furinhos onde ela encostava fecham."""
    me = lo.data
    V = np.array([v.co for v in me.vertices])
    dd = dist_seg(V, c['de'], c['ate'])
    corda = ((dd < c['raio']) & (col.mean(1) > c['clara'])) | (dd < c.get('raio_fino', 0.0))
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    uvl = bm.loops.layers.uv.active
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.where(corda)[0]], context='VERTS')
    novas = bmesh.ops.holes_fill(bm, edges=bm.edges, sides=24)['faces']
    preencher_uv(novas, uvl)
    bmesh.ops.triangulate(bm, faces=novas)
    bm.to_mesh(me)
    bm.free()
    me.update()
    print('corda do Meshy: %d vértices, %d furos fechados' % (int(corda.sum()), len(novas)))


def preencher_uv(novas, uvl):
    """Faces novas (furos fechados) levam a UV de um vizinho em todos os cantos: uma cor só, sem textura esticada."""
    novas = set(novas)
    for f in novas:
        f.smooth = False
        uv = None
        for l in f.loops:
            outro = next((m for m in l.vert.link_loops if m.face not in novas), None)
            if outro is not None:
                uv = outro[uvl].uv.copy()
                break
        if uv is not None:
            for l in f.loops:
                l[uvl].uv = uv


def separar(lo, mask):
    """Solta as faces de mask (todas as pontas dentro) do resto da malha: o arco vira uma peça à parte e pode girar sem
    esticar nada do corpo. Devolve a máscara nova dos vértices da peça."""
    me = lo.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    faces = [f for f in bm.faces if all(mask[v.index] for v in f.verts)]
    geo = bmesh.ops.split(bm, geom=faces, use_only_faces=False)['geom']
    bm.verts.index_update()
    peca = {v.index for v in geo if isinstance(v, bmesh.types.BMVert)}
    bm.to_mesh(me)
    bm.free()
    me.update()
    out = np.zeros(len(me.vertices), bool)
    out[list(peca)] = True
    return out


def sel_arco(V, col, a):
    """Vértices do arco (pose do Meshy): os dois braços do arco fora da mão e o cabo dentro do punho (perto do eixo e
    escuro, a fita de couro)."""
    x, y, z = V.T
    lo_, hi_ = np.array(a['mao'][0]), np.array(a['mao'][1])
    mao = np.all((V > lo_) & (V < hi_), axis=1)
    cima = (x > a['x_min']) & ~mao & (z > hi_[2] - 0.001) & (y < a['y_cima'])
    madeira = col.mean(1) > a.get('madeira', 1.0)
    baixo = ((x > a['x_min']) | ((x > a.get('x_min_baixo', a['x_min'])) & madeira)) & ~mao & (z < lo_[2] + 0.001) & \
        (z > a['z_min']) & (y < a['y_baixo'])
    p0, p1 = V[cima & (z < hi_[2] + 0.05)].mean(0), V[baixo & (z > lo_[2] - 0.05)].mean(0)
    cabo = mao & (dist_seg(V, p1 + (p0 - p1) * -2, p1 + (p0 - p1) * 3) < a['raio_cabo']) & (col.mean(1) < a['escuro'])
    return cima | baixo | cabo, p1, p0


def limpar_punho(lo, arco, p0, p1, a):
    """Depois de soltar o arco: o que sobrou do cabo dentro do punho (perto do eixo) sai do corpo e os buracos do corpo
    fecham (o arco gira depois e não pode deixar furo nem toco aparecendo na mão)."""
    me = lo.data
    V = np.array([v.co for v in me.vertices])
    lo_, hi_ = np.array(a['mao'][0]), np.array(a['mao'][1])
    dentro = np.all((V > lo_) & (V < hi_), axis=1) & ~arco & \
        (dist_seg(V, p1 + (p0 - p1) * -2, p1 + (p0 - p1) * 3) < a.get('raio_toco', 0.022))
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    marca = bm.verts.layers.int.new('arco')
    for v in bm.verts:
        v[marca] = int(arco[v.index])
    uvl = bm.loops.layers.uv.active
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.where(dentro)[0]], context='VERTS')
    borda = [e for e in bm.edges if e.is_boundary and not any(v[marca] for v in e.verts)]
    novas = bmesh.ops.holes_fill(bm, edges=borda, sides=40)['faces']
    preencher_uv(novas, uvl)
    bmesh.ops.triangulate(bm, faces=novas)
    bm.verts.index_update()
    out = np.array([bool(v[marca]) for v in bm.verts])
    bm.verts.layers.int.remove(marca)
    bm.to_mesh(me)
    bm.free()
    me.update()
    print('punho: %d vértices do cabo tirados, %d faces para fechar' % (int(dentro.sum()), len(novas)))
    return out


def esqueleto_tmp(cfg):
    L, C = cfg['lados'], cfg['coluna']
    yc = C.get('y', 0.0)
    hz = (L['L']['quadril'][2] + L['R']['quadril'][2]) / 2
    sk = [('Hips', (0, yc, hz + 0.045), (0, yc, C['spine_z']), None), ('Spine', (0, yc, C['spine_z']), (0, yc, C['spine1_z']), 'Hips'),
          ('Spine1', (0, yc, C['spine1_z']), (0, yc, C['spine2_z']), 'Spine'),
          ('Spine2', (0, yc, C['spine2_z']), (0, yc, C['neck_z']), 'Spine1'),
          ('Neck', (0, yc, C['neck_z']), (0, yc, C['head_z']), 'Spine2'), ('Head', (0, yc, C['head_z']), (0, yc, C['head_top']), 'Neck')]
    for s, nm, sd in LADOS:
        j = L[s]
        sk += [(nm + 'Shoulder', (sd * 0.035, yc, j['ombro'][2] - 0.02), j['ombro'], 'Spine2'),
               (nm + 'Arm', j['ombro'], j['cotovelo'], nm + 'Shoulder'), (nm + 'ForeArm', j['cotovelo'], j['pulso'], nm + 'Arm'),
               (nm + 'Hand', j['pulso'], j['mao'], nm + 'ForeArm'), (nm + 'UpLeg', j['quadril'], j['joelho'], 'Hips'),
               (nm + 'Leg', j['joelho'], j['tornozelo'], nm + 'UpLeg'), (nm + 'Foot', j['tornozelo'], j['bola'], nm + 'Leg'),
               (nm + 'ToeBase', j['bola'], j['dedo'], nm + 'Foot')]
    return [(b, np.array(h, float), np.array(t, float), p) for b, h, t, p in sk]


def alvos(cfg):
    """Repouso do jogo para cada osso que muda: braço em T na altura do ombro, perna reta, pé para a frente (só gira em
    volta do eixo vertical: a sola continua no chão)."""
    T, med = {}, {}
    for s, nm, sd in LADOS:
        j = cfg['lados'][s]
        O, E, Wr, H = j['ombro'], j['cotovelo'], j['pulso'], j['mao']
        l1, l2, l3 = np.linalg.norm(E - O), np.linalg.norm(Wr - E), np.linalg.norm(H - Wr)
        X = np.array([sd, 0, 0.0])
        T[nm + 'Arm'] = (O, O + X * l1)
        T[nm + 'ForeArm'] = (O + X * l1, O + X * (l1 + l2))
        T[nm + 'Hand'] = (O + X * (l1 + l2), O + X * (l1 + l2 + l3))
        Q, K, A, Bo, De = j['quadril'], j['joelho'], j['tornozelo'], j['bola'], j['dedo']
        m1, m2 = np.linalg.norm(K - Q), np.linalg.norm(A - K)
        K2 = Q - [0, 0, m1]
        A2 = K2 - [0, 0, m2]
        f, t = Bo - A, De - Bo
        f2 = np.array([0, -math.hypot(f[0], f[1]), f[2]])
        t2 = np.array([0, -math.hypot(t[0], t[1]), t[2]])
        T[nm + 'UpLeg'] = (Q, K2)
        T[nm + 'Leg'] = (K2, A2)
        T[nm + 'Foot'] = (A2, A2 + f2)
        T[nm + 'ToeBase'] = (A2 + f2, A2 + f2 + t2)
        med[s] = dict(l1=l1, l2=l2, l3=l3, m1=m1, m2=m2, f=f2, t=t2, O=O, Q=Q,
                      yaw=math.atan2(f[0], -f[1]))
    return T, med


def girar_para(a, b):
    return Vector(a).rotation_difference(Vector(b))


def repouso(lo, cfg, arco=None, fixos=None):
    """Esqueleto temporário nas juntas da pose do Meshy, pesos automáticos e pose de repouso do jogo aplicada.
    fixos: vértices que não se mexem (a arma feita à parte, que vai para a mão depois)."""
    sc = bpy.context.scene
    sk = esqueleto_tmp(cfg)
    arm = bpy.data.armatures.new('Tmp')
    ao = bpy.data.objects.new('Tmp', arm)
    sc.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao
    for o in sc.objects:
        o.select_set(o == ao)
    bpy.ops.object.mode_set(mode='EDIT')
    for b, h, t, p in sk:
        eb = arm.edit_bones.new(b)
        eb.head, eb.tail, eb.roll = Vector(h), Vector(t), 0.0
        if p:
            eb.parent = arm.edit_bones[p]
            eb.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in sc.objects:
        o.select_set(o in (lo, ao))
    bpy.context.view_layer.objects.active = ao
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    me = lo.data
    nv = len(me.vertices)
    sem = [v.index for v in me.vertices if not v.groups]
    if sem:
        print('sem peso no heat:', len(sem))
    if arco is not None:
        # o arco acompanha a mão esquerda inteiro
        idx = [int(i) for i in np.where(arco)[0]]
        for g in lo.vertex_groups:
            g.remove(idx)
        lo.vertex_groups['LeftHand'].add(idx, 1.0, 'REPLACE')
    for i in sem:
        if fixos is not None and fixos[i]:
            continue
        V = np.array(me.vertices[i].co)
        b = min(((dist_seg(V[None], h, t)[0], n) for n, h, t, p in sk), key=lambda q: q[0])[1]
        lo.vertex_groups[b].add([i], 1.0, 'REPLACE')
    if fixos is not None:
        # o quadril não gira no repouso: o que fica só nele não sai do lugar
        idx = [int(i) for i in np.where(fixos)[0]]
        for g in lo.vertex_groups:
            g.remove(idx)
        lo.vertex_groups['Hips'].add(idx, 1.0, 'REPLACE')
    T, med = alvos(cfg)
    tor = dict(cfg.get('torcao', {}))
    rest = {b: (h, t) for b, h, t, p in sk}
    if arco is not None and cfg.get('arco', {}).get('torcao_auto'):
        # torção do punho esquerdo que deixa o arco ao longo de Y (ponta de cima para -Y), como no repouso do jogo
        h0, t0 = rest['LeftHand']
        qs = girar_para(t0 - h0, T['LeftHand'][1] - T['LeftHand'][0])
        b1 = qs @ Vector(cfg['_eixo_arco'])
        phi = math.atan2(b1.z, b1.y)
        tau = (math.pi - phi + math.pi) % (2 * math.pi) - math.pi
        tor['L'] = math.degrees(tau)
        print('torção automática do punho esquerdo: %.1f graus' % tor['L'])
    bpy.context.view_layer.objects.active = ao
    bpy.ops.object.mode_set(mode='POSE')
    for b, h, t, p in sk:
        if b not in T:
            continue
        pb = ao.pose.bones[b]
        h0, t0 = rest[b]
        h1, t1 = T[b]
        q = girar_para(t0 - h0, t1 - h1)
        if b.endswith('Foot') or b.endswith('ToeBase'):
            s = 'L' if b.startswith('Left') else 'R'
            q = Quaternion((0, 0, 1), med[s]['yaw'])
        tw = tor.get('L' if b.startswith('Left') else 'R', 0.0)
        if b.endswith('ForeArm'):
            q = Quaternion((1, 0, 0), math.radians(tw * 0.5)) @ q
        elif b.endswith('Hand'):
            q = Quaternion((1, 0, 0), math.radians(tw)) @ q
        R = q.to_matrix().to_4x4() @ pb.bone.matrix_local.to_3x3().to_4x4()
        R.translation = Vector(h1)
        pb.matrix = R
        bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode='OBJECT')
    # matriz de cada osso (para levar pontos que andam junto, como o arco)
    M = {pb.name: (ao.matrix_world @ pb.matrix @ pb.bone.matrix_local.inverted()) for pb in ao.pose.bones}
    dg = bpy.context.evaluated_depsgraph_get()
    V2 = np.array([v.co for v in lo.evaluated_get(dg).data.vertices])
    lo.modifiers.clear()
    lo.parent = None
    for g in list(lo.vertex_groups):
        lo.vertex_groups.remove(g)
    me.vertices.foreach_set('co', V2.ravel())
    me.update()
    bpy.data.objects.remove(ao)
    return T, med, M, tor


def corda_nova(lo, p0, p1, meio, uv, r=0.0045):
    """Corda reta da ponta de cima até o meio e do meio até a ponta de baixo (o meio vai para o osso Corda)."""
    me = lo.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uvl = bm.loops.layers.uv.active
    novos = []
    for a, b in ((p0, meio), (meio, p1)):
        a, b = np.asarray(a, float), np.asarray(b, float)
        d = (b - a) / np.linalg.norm(b - a)
        u = np.cross(d, [0, 0, 1.0])
        if np.linalg.norm(u) < 1e-3:
            u = np.cross(d, [1.0, 0, 0])
        u /= np.linalg.norm(u)
        w = np.cross(d, u)
        anel = lambda c: [bm.verts.new(tuple(c + r * (math.cos(k * math.pi / 2) * u + math.sin(k * math.pi / 2) * w))) for k in range(4)]
        A, B = anel(a), anel(b)
        novos += A + B
        for k in range(4):
            bm.faces.new((A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k]))
        bm.faces.new(A[::-1])
        bm.faces.new(B)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if any(v in novos for v in f.verts)])
    for f in bm.faces:
        if any(v in novos for v in f.verts):
            f.smooth = False
            for l in f.loops:
                l[uvl].uv = uv
    bm.to_mesh(me)
    bm.free()
    me.update()


def dobrar_mangas(lo, p, S, fora):
    """Mangas largas (Mago): no T do repouso o pano da manga pende uns 30 cm abaixo do antebraço; no jogo o braço está
    sempre abaixado e esse pano viraria uma aba dura para o lado. A parte de baixo da manga sobe para perto do braço (da
    altura p['x0'] até p['x1'] o pano fica com p['k'] da altura), e a manga vira um sino em volta do antebraço."""
    me = lo.data
    V = np.array([v.co for v in me.vertices])
    az = S['arm_z']
    n = 0
    for sd in (1, -1):
        u = sd * V[:, 0]
        t = np.clip((u - p['x0']) / (p['x1'] - p['x0']), 0.0, 1.0)
        k = 1.0 - (1.0 - p['k']) * t * t * (3 - 2 * t)
        m = (u > p['x0']) & (u < S['wrist_x'] + 0.012) & (V[:, 2] < az) & ~fora
        V[m, 2] = az + (V[m, 2] - az) * k[m]
        n += int(m.sum())
    me.vertices.foreach_set('co', V.ravel())
    me.update()
    print('mangas: %d vértices dobrados para perto do braço' % n)


def fechar_mao(lo, p, S, fora):
    """Fecha os dedos de uma mão aberta (repouso: braço em T, palma para baixo) em volta do cabo de uma arma deitada ao
    longo de Y: depois dos nós (|x| > p['nos']) cada dedo dobra num arco de raio p['raio'] em volta de um eixo paralelo
    a Y logo abaixo da palma, até p['angulo'] graus; o resto do dedo segue reto. O jogo não tem ossos de dedo, então a
    mão já fica fechada no repouso. Devolve a pegada (centro do cabo no meio da mão)."""
    me = lo.data
    V = np.array([v.co for v in me.vertices])
    sd = 1 if p['lado'] == 'L' else -1
    xk, R = p['nos'], p['raio']
    yc = S.get('arm_y', 0.0)
    u = sd * V[:, 0] - xk
    caixa = (u > 0) & (np.abs(V[:, 2] - S['arm_z']) < 0.09) & (V[:, 1] > yc + p['y'][0]) & (V[:, 1] < yc + p['y'][1]) & ~fora
    zf = float(np.median(V[caixa, 2])) + p.get('dz', 0.0)
    zc = zf - R
    m = caixa
    v = V[m, 2] - zc
    th_max = math.radians(p['angulo'])
    th = np.minimum(u[m] / R, th_max)
    resto = np.maximum(u[m] - th_max * R, 0.0)
    V[m, 0] = sd * (xk + v * np.sin(th) + resto * np.cos(th))
    V[m, 2] = zc + v * np.cos(th) - resto * np.sin(th)
    me.vertices.foreach_set('co', V.ravel())
    me.update()
    print('mão %s fechada: %d vértices dos dedos, meio dos dedos em z = %.3f' % (p['lado'], int(m.sum()), zf))
    return np.array([sd * xk, yc + p.get('y_pegada', 0.0), zc])


MODOS = {
    # colunas: para onde vão os eixos x, y, z da arma de pé (z = comprimento, visto de frente por -Y)
    'ponta-Y': [[1, 0, 0], [0, 0, -1], [0, 1, 0]],     # cajado, espada, tantō, revólver: ponta (ou mira) para -Y
    'ponta+Y': [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],     # kunai: pegada invertida, lâmina para +Y
    'escudo': [[0, -1, 0], [0, 0, -1], [1, 0, 0]],
    'arco': [[-1, 0, 0], [0, 0, -1], [0, -1, 0]],      # arco: ponta de cima para -Y, corda (lado +x da arma) para -X     # escudo: face para +X, topo para -Y, largura ao longo de Z
}


def arma_na_mao(local, a, G):
    """Pontos da arma (de pé, base em z = 0) para a mão: gira em volta do próprio eixo (a['giro']), põe a pegada em G
    (mais a['fora'], em metros nos eixos do mundo) e deita conforme a['modo'] (padrão: ponta para -Y, como o cajado do
    jogo: com o braço segurando, a ponta fica para cima)."""
    g = math.radians(a.get('giro', 0.0))
    c, s = math.cos(g), math.sin(g)
    q = np.asarray(local, float) @ np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]]).T
    q[:, 2] -= a['pegada']
    R = np.array(MODOS[a.get('modo', 'ponta-Y')], float)
    return G + np.array(a.get('fora', [0, 0, 0]), float) + q @ R.T


def brilho(lo, col, cfg, arma_m):
    """Faces que brilham no jogo (o cristal do cajado e a pedra do cinto): ganham um material à parte com o nome que o
    jogo troca pelo material de brilho. Escolha pela cor assada (todos os cantos da face) e por onde estão."""
    me = lo.data
    V = np.array([v.co for v in me.vertices])
    alvo = np.array(cfg['cor'], float)
    ok = np.linalg.norm(col - alvo, axis=1) < cfg.get('tol', 0.2)
    if cfg.get('cinza'):
        # lâminas: cinza (pouca saturação) e claro
        ok = (col.max(1) - col.min(1) < cfg['cinza'][0]) & (col.mean(1) > cfg['cinza'][1])
    lugar = arma_m.copy() if cfg.get('arma', True) else np.zeros(len(V), bool)
    for lo_, hi_ in cfg.get('caixas', []):
        lugar |= np.all((V > lo_) & (V < hi_), axis=1)
    sel = ok & lugar
    mat = bpy.data.materials.new(cfg['material'])
    mat.use_nodes = True
    b = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*cfg['rgb'], 1)
    for k in ('Emission Color', 'Emission'):
        if k in b.inputs:
            b.inputs[k].default_value = (*cfg['rgb'], 1)
            break
    if 'Emission Strength' in b.inputs:
        b.inputs['Emission Strength'].default_value = cfg.get('forca', 1.0)
    me.materials.append(mat)
    k = len(me.materials) - 1
    n = 0
    for p in me.polygons:
        if all(sel[i] for i in p.vertices):
            p.material_index = k
            n += 1
    me.update()
    print('brilho %s: %d faces' % (cfg['material'], n))
    return sel


def main(nome, vistas=False):
    cfg = ler(nome)
    hi = importar(cfg)
    ahi = None
    armas = list(cfg.get('armas', [])) or ([cfg['arma']] if cfg.get('arma') else [])
    if armas:
        pares = [arma_preparar(a, i) for i, a in enumerate(armas)]
        ahi = [p[0] for p in pares]
        lo = reduzir(hi, cfg['tris'], [p[1] for p in pares], cfg.get('uv_angulo', 66), cfg.get('uv', 'smart'), cfg['textura'])
    else:
        lo = reduzir(hi, cfg['tris'], angulo=cfg.get('uv_angulo', 66), uv=cfg.get('uv', 'smart'), tam=cfg['textura'])
    img = assar([hi] + ahi if ahi else hi, lo, nome, cfg['textura'])
    col = cores(lo, img)
    xs_ = np.array([v.co.x for v in lo.data.vertices])
    arma_m = (xs_ > LONGE[0] - 1.0) if ahi else None
    arma_i = [np.abs(xs_ - (LONGE[0] + 2.0 * i)) < 1.0 for i in range(len(armas))]
    a = cfg.get('arco')
    if a and a.get('corda_meshy'):
        tirar_corda(lo, col, a['corda_meshy'])
        col = cores(lo, img)
    V = np.array([v.co for v in lo.data.vertices])
    arco = None
    if a:
        arco, pb_, pc_ = sel_arco(V, col, a)
        arco = separar(lo, arco)
        arco = limpar_punho(lo, arco, pb_, pc_, a)
        V = np.array([v.co for v in lo.data.vertices])
        cfg['_eixo_arco'] = list((pc_ - pb_) / np.linalg.norm(pc_ - pb_))
        cabo0 = pb_ + (pc_ - pb_) * ((a['cabo_z'] - pb_[2]) / (pc_[2] - pb_[2]))
        print('arco: %d vértices, cabo em %s' % (int(arco.sum()), np.round(cabo0, 3)))
        # plano do arco (componentes principais): eixo comprido e a direção da curva dos braços; a corda fica do lado
        # do corpo (na arte o arco está na mão esquerda, com a corda virada para dentro)
        Pa = V[arco]
        cA = Pa.mean(0)
        _, _, vt = np.linalg.svd(Pa - cA, full_matrices=False)
        e = vt[0] if vt[0] @ cfg['_eixo_arco'] > 0 else -vt[0]
        cfg['_eixo_arco'] = list(e)
        lado = vt[1] - e * (vt[1] @ e)
        lado /= np.linalg.norm(lado)
        if lado[0] * np.sign(cabo0[0]) > 0:
            lado = -lado
        print('eixo do arco', np.round(e, 3), 'lado da corda (pose do Meshy):', np.round(lado, 2))
    T, med, M, tor = repouso(lo, cfg, arco, arma_m)
    me = lo.data
    V = np.array([v.co for v in me.vertices])
    corpo = np.ones(len(V), bool) if arco is None else ~arco
    if arma_m is not None:
        corpo &= ~arma_m
    dz = -float(V[corpo, 2].min())
    dy = -float(cfg['coluna'].get('y', 0.0))
    V += [0, dy, dz]
    info = {}
    if arco is not None:
        # o arco sai do punho já girado; acerta para o repouso do jogo: ponta de cima para -Y, corda para -X
        Mh = M['LeftHand']
        lev = lambda p: np.array(Mh @ Vector(p)) + [0, dy, dz]
        cabo = lev(cabo0)
        ax = np.array(Mh.to_3x3() @ Vector(e))
        ld = np.array(Mh.to_3x3() @ Vector(lado))
        n1 = np.cross(ld, ax)
        F0 = np.column_stack([ld, ax, n1])
        F1 = np.column_stack([[-1, 0, 0], [0, -1, 0], np.cross([-1, 0, 0], [0, -1, 0])])
        R = F1 @ F0.T
        print('correção do arco: %.1f graus' % math.degrees(math.acos(max(-1, min(1, (np.trace(R) - 1) / 2)))))
        V[arco] = (V[arco] - cabo) @ R.T + cabo
        Pa = V[arco]
        topo, base = Pa[np.argmin(Pa[:, 1])], Pa[np.argmax(Pa[:, 1])]
        d = (base - topo) / np.linalg.norm(base - topo)
        nock = topo + d * ((cabo - topo) @ d)
        uv = a.get('uv_corda') or uv_da_cor(lo, img, a.get('cor_corda', [0.93, 0.88, 0.76]))
        info = dict(grip=cabo.tolist(), ponta_cima=topo.tolist(), ponta_baixo=base.tolist(), nock=nock.tolist(),
                    rest=(cabo + np.array(a.get('apoio', [0.0, -0.06, 0.0]))).tolist(),
                    arco=np.round(V[arco], 5).tolist())
        print('cabo', np.round(cabo, 3), 'nock', np.round(nock, 3), 'folga da corda %.3f m' % np.linalg.norm(nock - cabo))
    me.vertices.foreach_set('co', V.ravel())
    me.update()
    if arco is not None:
        n0 = len(me.vertices)
        corda_nova(lo, info['ponta_cima'], info['ponta_baixo'], info['nock'], uv)
        info['corda'] = np.round([list(me.vertices[i].co) for i in range(n0, len(me.vertices))], 5).tolist()
    # esqueleto final (simétrico: média dos dois lados)
    md = lambda k: float(np.mean([med[s][k] for s in ('L', 'R')]))
    C = cfg['coluna']
    hip_z = float(np.mean([med[s]['Q'][2] for s in ('L', 'R')])) + dz
    S = dict(hip_z=hip_z, leg_x=float(np.mean([abs(med[s]['Q'][0]) for s in ('L', 'R')])),
             leg_y=float(np.mean([med[s]['Q'][1] for s in ('L', 'R')])) + dy)
    S['knee_z'] = hip_z - md('m1')
    S['ankle_z'] = S['knee_z'] - md('m2')
    S['ankle_x'] = S['leg_x']
    f = np.mean([med[s]['f'] for s in ('L', 'R')], axis=0)
    t = np.mean([med[s]['t'] for s in ('L', 'R')], axis=0)
    S['ball_y'] = S['leg_y'] + 0.004 + float(f[1])
    S['ball_z'] = S['ankle_z'] + float(f[2])
    S['toe_y'] = S['ball_y'] + float(t[1])
    S['toe_z'] = S['ball_z'] + float(t[2])
    S['arm_x'] = float(np.mean([abs(med[s]['O'][0]) for s in ('L', 'R')]))
    S['arm_y'] = float(np.mean([med[s]['O'][1] for s in ('L', 'R')])) + dy
    S['arm_z'] = float(np.mean([med[s]['O'][2] for s in ('L', 'R')])) + dz
    S['elbow_x'] = S['arm_x'] + md('l1')
    S['wrist_x'] = S['elbow_x'] + md('l2')
    S['hand_end'] = S['wrist_x'] + md('l3')
    for k in ('spine_z', 'spine1_z', 'spine2_z', 'neck_z', 'head_z', 'head_top'):
        S[k] = C[k] + dz
    S = {k: round(v, 4) for k, v in S.items()}
    print('S', json.dumps(S))
    if cfg.get('mangas'):
        dobrar_mangas(lo, cfg['mangas'], S, arma_m if arma_m is not None else np.zeros(len(me.vertices), bool))
    if ahi is not None:
        # cada arma sai de LONGE para a mão dela (osso extra da arma no jogo); com 'punho', a mão aberta fecha no cabo
        V = np.array([v.co for v in me.vertices])
        info['armas'] = {}
        for i, a in enumerate(armas):
            mi = arma_i[i]
            sd = 1 if a.get('mao', 'R') == 'L' else -1
            if cfg.get('punho') and i == 0:
                G = fechar_mao(lo, cfg['punho'], S, arma_m)
                V = np.array([v.co for v in me.vertices])
            else:
                # meio do punho fechado
                G = np.array([sd * (S['hand_end'] - a.get('punho_dx', 0.047)), S.get('arm_y', 0.0), S['arm_z']])
            local = V[mi] - [0, dy, dz] - LONGE - [2.0 * i, 0, 0]
            ca = col[mi]
            crist = (ca[:, 2] - ca[:, 1] > a.get('cristal_bg', 0.25)) & (ca[:, 0] > ca[:, 1])
            if a.get('cristal') == 'verde':
                crist = (ca[:, 1] - ca[:, 0] > 0.12) & (ca[:, 1] - ca[:, 2] > 0.02) & (local[:, 2] > 0.75 * a['comprimento'])
            orb_l = local[crist].mean(0) if crist.any() else local[np.argmax(local[:, 2])]
            if 'corda' in a:
                # a corda que veio no modelo do arco some (os vértices dela vão para a ponta de cima): a corda do jogo
                # é feita depois, com o meio num osso próprio para a mão puxar
                L_ = a['comprimento']
                topo_l = local[local[:, 2] > 0.97 * L_]
                x_tip = float(np.median(topo_l[:, 0]))
                fio = (np.abs(local[:, 2] - L_ / 2) < a['corda'].get('meio', 0.44) * L_) & (local[:, 0] > x_tip - a['corda'].get('folga', 0.012))
                local[fio] = topo_l[np.argmax(topo_l[:, 2])]
                print('corda do modelo: %d vértices recolhidos, corda em x = %.3f' % (int(fio.sum()), x_tip))
            V[mi] = arma_na_mao(local, a, G)
            orb = arma_na_mao(orb_l[None], a, G)[0]
            pts = arma_na_mao(np.array([[0, 0, 0.0], [0, 0, a['comprimento']]]), a, G)
            lo_l, hi_l = local.min(0), local.max(0)
            extra_p = {k: np.round(arma_na_mao(np.array([v], float), a, G)[0], 5).tolist() for k, v in a.get('pontos', {}).items()}
            info['armas'][a['osso']] = dict(osso=a['osso'], mao=a.get('mao', 'R'), grip=np.round(G, 5).tolist(),
                                            orb=np.round(orb, 5).tolist(), base=np.round(pts[0], 5).tolist(),
                                            ponta=np.round(pts[1], 5).tolist(), pontos=extra_p,
                                            caixa=[np.round(lo_l, 4).tolist(), np.round(hi_l, 4).tolist()],
                                            verts=np.round(V[mi], 5).tolist())
            print('arma %s: %d vértices (%d do cristal), pegada %s, ponta %s' % (a['osso'], int(mi.sum()), int(crist.sum()),
                                                                                np.round(G, 3), np.round(pts[1], 3)))
        me.vertices.foreach_set('co', V.ravel())
        me.update()
        for i, a in enumerate(armas):
            if 'corda' not in a:
                continue
            # arco no padrão do jogo: corda nova reta entre as pontas, com o meio (nock) na altura do cabo
            Pa = V[arma_i[i]]
            cabo = np.array(info['armas'][a['osso']]['grip'])
            topo, base = Pa[np.argmin(Pa[:, 1])], Pa[np.argmax(Pa[:, 1])]
            xs = float(np.percentile(Pa[:, 0], 2 if cabo[0] > 0 else 98))      # lado da corda (para dentro)
            topo, base = np.array([xs, topo[1], cabo[2]]), np.array([xs, base[1], cabo[2]])
            nock = np.array([xs, cabo[1], cabo[2]])
            uvc = a['corda'].get('uv') or uv_da_cor(lo, img, a['corda'].get('cor', [0.93, 0.88, 0.76]))
            n0 = len(me.vertices)
            corda_nova(lo, topo, base, nock, uvc)
            info.update(grip=cabo.tolist(), ponta_cima=topo.tolist(), ponta_baixo=base.tolist(), nock=nock.tolist(),
                        rest=(cabo + np.array(a['corda'].get('apoio', [0.0, -0.06, 0.0]))).tolist(),
                        arco=np.round(Pa, 5).tolist(),
                        corda=np.round([list(me.vertices[k].co) for k in range(n0, len(me.vertices))], 5).tolist())
            print('arco: cabo %s, nock %s, folga da corda %.3f m' % (np.round(cabo, 3), np.round(nock, 3), np.linalg.norm(nock - cabo)))
        if cfg.get('arma'):
            info['arma'] = info['armas'][armas[0]['osso']]
    if cfg.get('brilho'):
        col = cores(lo, img)
        for bc_ in (cfg['brilho'] if isinstance(cfg['brilho'], list) else [cfg['brilho']]):
            brilho(lo, col, bc_, arma_m if arma_m is not None else np.zeros(len(me.vertices), bool))
    # malha de saída (a textura vai dentro do GLB, em JPEG)
    img.pack()
    bpy.data.objects.remove(hi)
    for o in ahi or []:
        bpy.data.objects.remove(o)
    lo.name = nome
    for o in bpy.context.scene.objects:
        o.select_set(o == lo)
    bpy.ops.export_scene.gltf(filepath=os.path.join(MD, nome + '_base.glb'), export_format='GLB', use_selection=True,
                              export_image_format='JPEG', export_jpeg_quality=92, export_apply=False, export_yup=True,
                              export_normals=False)
    json.dump(dict(S=S, torcao=tor, altura=cfg['altura'], tris=len(me.polygons), verts=len(me.vertices), **info),
              open(os.path.join(MD, nome + '_ajuste.json'), 'w'), indent=1)
    print('PRONTO', nome, len(me.polygons), 'triângulos', len(me.vertices), 'vértices')
    if vistas:
        # vistas de conferência (frente e lado) em /tmp, com o render rápido do Cycles
        sc = bpy.context.scene
        sc.render.engine, sc.cycles.samples = 'CYCLES', 10
        sc.render.resolution_x = sc.render.resolution_y = 800
        w = bpy.data.worlds.new('W')
        sc.world = w
        w.color = (0.13, 0.14, 0.16)
        sol = bpy.data.objects.new('Sol', bpy.data.lights.new('Sol', 'SUN'))
        sc.collection.objects.link(sol)
        sol.rotation_euler = (math.radians(50), 0, math.radians(-35))
        cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
        sc.collection.objects.link(cam)
        cam.data.type, cam.data.ortho_scale = 'ORTHO', 2.2
        sc.camera = cam
        for az in (0, 90):
            a = math.radians(az)
            cam.location = (5 * math.sin(a), -5 * math.cos(a), 0.95)
            cam.rotation_euler = (Vector((0, 0, 0.95)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = f'/tmp/{nome}_prep_az{az}.png'
            bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    for n in [a for a in args if not a.startswith('--')]:
        main(n, '--vistas' in args)
