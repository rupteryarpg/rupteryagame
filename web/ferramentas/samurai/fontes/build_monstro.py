# Monstro do Meshy -> modelo do jogo (Rupterya): reduz, assa a textura, liga ao esqueleto do jogo,
# encaixa a arma na mão e põe os clipes da biblioteca de animações.
# Uso: python3 -I build_monstro.py -- config.json
# Opções por clipe (além de arquivo/anim/de/ate/loop/speed/evento/range/t/osso):
#   "fixo": true  -> tira TODO o deslocamento horizontal (XZ) do quadril no clipe, mantém o vertical
#                    (o jogo é quem move o herói). Use nos clipes que não repetem.
# Opção global:
#   "rigido": [{"osso": "Head", "min": [x,y,z], "max": [x,y,z]}, ...] -> vértices dentro da caixa
#                    (metros, já na altura final, frente -Y) ficam 100% no osso (chapéu, ombreiras etc.).
import bpy, bmesh, json, sys, math, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

cfg = json.load(open(sys.argv[sys.argv.index('--') + 1]))
NOME = cfg['nome']; H = cfg['altura']; ANIMS = cfg['anims_dir']; OUT = cfg['saida']
TRIS = cfg.get('tris', 6000); TEX = cfg.get('tex', 1024)
os.makedirs(OUT, exist_ok=True)

def log(*a): print('[build]', NOME, *a, flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def importar(p):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=p)
    return [o for o in bpy.data.objects if o not in antes]

def so(objs, ativo=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = ativo or objs[0]

def malha_unica(novos, nome):
    ms = [o for o in novos if o.type == 'MESH']
    for o in ms:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    so(ms);
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for x in novos:
        if x.name in bpy.data.objects and x != o and x.type != 'MESH': bpy.data.objects.remove(x)
    o.name = nome
    return o

def bbox(o):
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    mn = Vector([min(v[i] for v in vs) for i in range(3)]); mx = Vector([max(v[i] for v in vs) for i in range(3)])
    return mn, mx

def reduzir(o, alvo):
    so([o])
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0006 * max(bbox(o)[1] - bbox(o)[0]))
    bm.to_mesh(o.data); bm.free()
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = min(1, alvo / max(1, n)); m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='dec')
    m = o.modifiers.new('tri', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='tri')
    return len(o.data.polygons)

# ---------------------------------------------------------------- personagem
hi = malha_unica(importar(cfg['personagem']), NOME + '_hi')
mn, mx = bbox(hi); s = H / (mx.z - mn.z)
hi.scale = (s, s, s); hi.location = (-(mn.x + mx.x) / 2 * s, -(mn.y + mx.y) / 2 * s, -mn.z * s)
so([hi]); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
mn, mx = bbox(hi)
log('altura', round(mx.z - mn.z, 3), 'envergadura', round(mx.x - mn.x, 3), 'tris alto', len(hi.data.polygons))

lo = hi.copy(); lo.data = hi.data.copy(); lo.name = NOME + '_Mesh'; sc.collection.objects.link(lo)
log('tris baixo', reduzir(lo, TRIS))

# ---------------------------------------------------------------- esqueleto do jogo (montado a partir da biblioteca, repouso em T)
import struct
import numpy as np
from mathutils import Quaternion
def ler_glb(p):
    d = open(p, 'rb').read(); L = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + L]); o = 20 + L; L2 = struct.unpack('<I', d[o:o + 4])[0]
    return j, d[o + 8:o + 8 + L2]
def acc(j, b, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    tp = {5126: '<f4', 5122: '<i2', 5123: '<u2', 5120: 'i1', 5121: 'u1'}[a['componentType']]
    sz = np.dtype(tp).itemsize; st = bv.get('byteStride') or sz * n
    raw = np.frombuffer(b, dtype='u1', count=st * (a['count'] - 1) + sz * n, offset=off)
    x = np.lib.stride_tricks.as_strided(raw, shape=(a['count'], sz * n), strides=(st, 1)).copy().view(tp).reshape(a['count'], n).astype(np.float64)
    if a.get('normalized'):
        x = {5122: np.maximum(x / 32767, -1), 5123: x / 65535, 5120: np.maximum(x / 127, -1), 5121: x / 255}[a['componentType']]
    return x
LIB_J, _ = ler_glb(os.path.join(ANIMS, 'comum/todos/parado.glb'))
NOS = LIB_J['nodes']
idx = {n['name']: i for i, n in enumerate(NOS)}
pai = {}
for i, n in enumerate(NOS):
    for c in n.get('children', []): pai[c] = i
def q_gl(n): r = n.get('rotation', [0, 0, 0, 1]); return Quaternion((r[3], r[0], r[1], r[2]))
def t_gl(n): return Vector(n.get('translation', [0, 0, 0]))
def glob(i):
    M = Matrix.Translation(t_gl(NOS[i])) @ q_gl(NOS[i]).to_matrix().to_4x4()
    return glob(pai[i]) @ M if i in pai else M
OSSOS = [n['name'] for n in NOS if n['name'] != 'Armature']
C = Matrix.Rotation(math.radians(90), 4, 'X')
G = {nm: C @ glob(idx[nm]) for nm in OSSOS}           # matriz global de repouso (Blender, z para cima, medidas da biblioteca)
REF_HIPS = G['Hips'].translation.z
REF_OMBRO = G['LeftArm'].translation.z
REF_TOPO = G['Head'].translation.z / 0.86
# medidas do boneco
vs = [v.co.copy() for v in lo.data.vertices]
xmax = max(v.x for v in vs)
braco = [v for v in vs if v.x > 0.55 * xmax]
z_braco = sorted(v.z for v in braco)[len(braco) // 2]
quadril = cfg.get('quadril', REF_HIPS / REF_TOPO) * H
mao_len = cfg.get('mao', 0.10) * H
AP = cfg.get('a_pose')  # braços abaixados: medidas no braço esticado em T, depois o esqueleto desce até a malha
if AP:
    (xs_, zs_), (xh_, zh_) = AP['ombro'], AP['mao']
    AP_ANG = math.atan2(zs_ - zh_, xh_ - xs_); AP_L = math.hypot(xh_ - xs_, zs_ - zh_)
    z_braco = zs_; xmax = xs_ + AP_L
def fz(z):  # mapa vertical por partes: chão, quadril, ombro, topo
    pts = [(0, 0), (REF_HIPS, quadril), (REF_OMBRO, z_braco), (REF_TOPO, H)]
    for (a0, b0), (a1, b1) in zip(pts, pts[1:]):
        if z <= a1 or (a1, b1) == pts[-1]:
            return b0 + (z - a0) * (b1 - b0) / (a1 - a0)
kx = H / REF_TOPO
x_ombro_ref = abs(G['LeftArm'].translation.x); x_pulso_ref = abs(G['LeftHand'].translation.x)
x_pulso = xmax * cfg.get('pulso', 1.0) - mao_len
x_ombro = x_ombro_ref * kx * cfg.get('ombro', 1.0)
if AP: x_ombro = AP['ombro'][0]
def fx_braco(x):
    s = 1 if x >= 0 else -1; ax = abs(x)
    if ax <= x_ombro_ref: return s * ax * x_ombro / x_ombro_ref
    return s * (x_ombro + (ax - x_ombro_ref) * (x_pulso - x_ombro) / (x_pulso_ref - x_ombro_ref))
pes = [v for v in vs if v.z < 0.06 * H]
x_pe = {}
for lado, sg in (('Left', 1), ('Right', -1)):
    lad = [v.x for v in pes if v.x * sg > 0.01 * H]
    x_pe[lado] = sum(lad) / len(lad) if lad else G[lado + 'Foot'].translation.x * kx
cabeca_novo = {}
for nm in OSSOS:
    p = G[nm].translation
    z = fz(p.z)
    if any(t in nm for t in ('Shoulder', 'Arm', 'Hand')): x = fx_braco(p.x)
    elif any(t in nm for t in ('UpLeg', 'Leg', 'Foot', 'Toe')):
        lado = 'Left' if nm.startswith('Left') else 'Right'
        x = x_pe[lado] + (p.x - G[lado + 'Foot'].translation.x) * kx
    else: x = p.x * kx
    cabeca_novo[nm] = Vector((x, p.y * kx, z))
filhos = {nm: [NOS[c]['name'] for c in NOS[idx[nm]].get('children', [])] for nm in OSSOS}
arm_d = bpy.data.armatures.new('Armature'); arm = bpy.data.objects.new('Armature', arm_d); sc.collection.objects.link(arm)
so([arm]); bpy.ops.object.mode_set(mode='EDIT')
eb = arm_d.edit_bones
for nm in OSSOS:
    b = eb.new(nm); b.head = (0, 0, 0); b.tail = (0, 0.1, 0)
    R = G[nm].to_3x3().normalized()
    M = R.to_4x4(); M.translation = cabeca_novo[nm]
    b.matrix = M
    fs = [f for f in filhos[nm] if f in cabeca_novo]
    comp = (cabeca_novo[fs[0]] - cabeca_novo[nm]).length if fs else (mao_len if 'Hand' in nm else 0.06 * H)
    if 'Hand' in nm: comp = mao_len
    b.length = max(comp, 0.02 * H)
for nm in OSSOS:
    if idx[nm] in pai and NOS[pai[idx[nm]]]['name'] in eb: eb[nm].parent = eb[NOS[pai[idx[nm]]]['name']]
T_SALVO = {}
if AP:
    for lado, sg in (('Left', 1), ('Right', -1)):
        piv = eb[lado + 'Arm'].head.copy()
        M = Matrix.Translation(piv) @ Matrix.Rotation(sg * AP_ANG, 4, 'Y') @ Matrix.Translation(-piv)
        for nm in (lado + 'Arm', lado + 'ForeArm', lado + 'Hand'):
            T_SALVO[nm] = (eb[nm].matrix.copy(), eb[nm].length)
            eb[nm].transform(M)
    log('braços em A', round(math.degrees(AP_ANG), 1), 'graus, braço', round(AP_L, 2))
k = quadril / REF_HIPS  # escala do quadril (translação e velocidade dos clipes)
# ---------------------------------------------------------------- arma
bpy.ops.object.mode_set(mode='OBJECT')
arma = None
if cfg.get('arma'):
    A = cfg['arma']
    wh = malha_unica(importar(A['arquivo']), NOME + '_arma_hi')
    amn, amx = bbox(wh)
    sa = A['comprimento'] / (amx.z - amn.z)
    wh.scale = (sa, sa, sa); so([wh]); bpy.ops.object.transform_apply(scale=True)
    amn, amx = bbox(wh)
    zg = amn.z + (amx.z - amn.z) * A['pegada']            # pegada medida do pé (cabo) da arma
    cx, cy = (amn.x + amx.x) / 2, (amn.y + amx.y) / 2
    wh.location = (-cx, -cy, -zg); so([wh]); bpy.ops.object.transform_apply(location=True)
    comp_ponta = amx.z - zg
    # ponta (+z do arquivo) para a frente do boneco (-Y): +90 em X; 'giro' gira em volta do próprio eixo antes
    R = Matrix.Rotation(math.radians(90), 4, 'X') @ Matrix.Rotation(math.radians(A.get('giro', 0)), 4, 'Z')
    lado = 'Right' if A.get('mao', 'R') == 'R' else 'Left'
    hb = arm.data.bones[lado + 'Hand']
    palma = hb.head_local + (hb.tail_local - hb.head_local) * A.get('ao_longo', 0.45) + Vector((0, 0, -A.get('abaixo', 0.02) * H))
    wh.matrix_world = Matrix.Translation(palma) @ R
    so([wh]); bpy.ops.object.transform_apply(location=True, rotation=True)
    so([arm]); bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones
    wb = eb.new('Weapon'); wb.head = palma.copy(); wb.tail = palma + Vector((0, -comp_ponta, 0)); wb.parent = eb[lado + 'Hand']; wb.use_deform = True
    tb = eb.new(A.get('socket', 'WeaponTip')); p0 = (palma + Vector((0, 0, 0.04 * H))) if A.get('socket_pegada') else wb.tail.copy(); tb.head = p0; tb.tail = p0 + Vector((0, -0.05 * H, 0)); tb.parent = wb; tb.use_deform = False
    bpy.ops.object.mode_set(mode='OBJECT')
    wl = wh.copy(); wl.data = wh.data.copy(); wl.name = NOME + '_arma'; sc.collection.objects.link(wl)
    log('arma tris', reduzir(wl, A.get('tris', 1200)), 'comprimento', round(amx.z - amn.z, 3))
    arma = (wh, wl)

# ---------------------------------------------------------------- junta arma + corpo, UV e textura assada
if arma:
    wl = arma[1]
    g = wl.vertex_groups.new(name='WPN_MASK'); g.add(range(len(wl.data.vertices)), 1.0, 'REPLACE')
    so([lo, wl], lo); bpy.ops.object.join()
so([lo]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, scale_to_bounds=True)
bpy.ops.object.mode_set(mode='OBJECT')
while len(lo.data.uv_layers) > 1: lo.data.uv_layers.remove(lo.data.uv_layers[0])

img = bpy.data.images.new('T_' + NOME, TEX, TEX, alpha=False)
mat = bpy.data.materials.new('M_' + NOME); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF')
tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img
nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.85; bsdf.inputs['Metallic'].default_value = 0
lo.data.materials.clear(); lo.data.materials.append(mat)
nt.nodes.active = tn
# fontes sem metal e sem luz própria: o diffuse color lê só a cor base
fontes = [hi] + ([arma[0]] if arma else [])
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
sc.render.bake.use_selected_to_active = True; sc.render.bake.use_pass_direct = False; sc.render.bake.use_pass_indirect = False
sc.render.bake.use_pass_color = True; sc.render.bake.margin = 6
sc.render.bake.cage_extrusion = 0.012 * H; sc.render.bake.max_ray_distance = 0.06 * H
so(fontes + [lo], lo)
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'})
img.filepath_raw = os.path.join(OUT, NOME + '_tex.png'); img.file_format = 'PNG'; img.save()
log('textura assada')

# ---------------------------------------------------------------- pesos
lo_vs = len(lo.data.vertices)
mask = set()
if arma:
    gi = lo.vertex_groups['WPN_MASK'].index
    mask = {v.index for v in lo.data.vertices if any(g.group == gi and g.weight > .5 for g in v.groups)}
    lo.vertex_groups.remove(lo.vertex_groups['WPN_MASK'])
# osso da arma sem deformar durante o calor (para o calor não puxar o corpo para ela)
if 'Weapon' in arm.data.bones: arm.data.bones['Weapon'].use_deform = False
# o calor falha em malha do Meshy (peças soltas e cruzadas): roda num corpo fechado por voxels e copia os pesos
px = hi.copy(); px.data = hi.data.copy(); px.name = 'proxy'; sc.collection.objects.link(px)
so([px]); m = px.modifiers.new('vx', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = H / cfg.get('voxels', 110)
bpy.ops.object.modifier_apply(modifier='vx'); reduzir(px, 24000)
so([px, arm], arm); bpy.ops.object.parent_set(type='ARMATURE_AUTO')
sem_px = sum(1 for v in px.data.vertices if sum(g.weight for g in v.groups) < 1e-4)
if sem_px > 0.02 * len(px.data.vertices):
    # o calor falhou: pesos pela distância aos ossos (os dois ou três mais perto, suavizados; cada lado só com os seus)
    ossos = [b for b in arm.data.bones if b.use_deform and b.name != 'Weapon']
    A_ = np.array([tuple(b.head_local) for b in ossos]); B_ = np.array([tuple(b.tail_local) for b in ossos])
    P = np.array([tuple(v.co) for v in px.data.vertices])
    AB = B_ - A_; tt = np.clip(((P[:, None, :] - A_[None]) * AB[None]).sum(2) / np.maximum(1e-9, (AB * AB).sum(1))[None], 0, 1)
    D = np.linalg.norm(A_[None] + AB[None] * tt[..., None] - P[:, None, :], axis=2)
    lado = np.array([1 if b.name.startswith('Left') else -1 if b.name.startswith('Right') else 0 for b in ossos])
    errado = (lado[None] * P[:, 0:1] < -0.02 * H) & (lado[None] != 0)
    D = np.where(errado, 1e9, D)
    for g in list(px.vertex_groups): px.vertex_groups.remove(g)
    gs = [px.vertex_groups.new(name=b.name) for b in ossos]
    ordem = np.argsort(D, axis=1)[:, :3]
    for i in range(len(P)):
        d = D[i, ordem[i]]; w = 1 / (d + 0.01 * H) ** 4; w = w / w.sum()
        for j, wj in zip(ordem[i], w):
            if wj > 0.04: gs[j].add([i], float(wj), 'REPLACE')
    log('calor falhou no corpo fechado (', sem_px, '): pesos por distância')
so([lo, arm], arm); bpy.ops.object.parent_set(type='ARMATURE_NAME')
for g in px.vertex_groups:
    if g.name not in lo.vertex_groups: lo.vertex_groups.new(name=g.name)
dt = lo.modifiers.new('dt', 'DATA_TRANSFER'); dt.object = px; dt.use_vert_data = True
dt.data_types_verts = {'VGROUP_WEIGHTS'}; dt.vert_mapping = 'POLYINTERP_NEAREST'
dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
so([lo]); bpy.ops.object.modifier_move_to_index(modifier='dt', index=0); bpy.ops.object.modifier_apply(modifier='dt')
bpy.data.objects.remove(px)
log('proxy sem peso', sem_px)
if 'Weapon' in arm.data.bones: arm.data.bones['Weapon'].use_deform = True
# vértices sem peso: osso mais perto
segs = [(b.name, arm.matrix_world @ b.head_local, arm.matrix_world @ b.tail_local) for b in arm.data.bones if b.use_deform and b.name != 'Weapon']
def dist_seg(p, a, b):
    ab = b - a; t = max(0, min(1, (p - a).dot(ab) / max(1e-9, ab.dot(ab)))); return (a + ab * t - p).length
grp = {g.name: g for g in lo.vertex_groups}
sem = 0
for v in lo.data.vertices:
    if v.index in mask: continue
    tot = sum(g.weight for g in v.groups)
    if tot < 1e-4:
        sem += 1
        nm = min(segs, key=lambda s: dist_seg(v.co, s[1], s[2]))[0]
        (grp.get(nm) or lo.vertex_groups.new(name=nm)).add([v.index], 1.0, 'REPLACE')
if mask:
    wg = grp.get('Weapon') or lo.vertex_groups.new(name='Weapon')
    for v in lo.data.vertices:
        if v.index in mask:
            for g in list(v.groups): lo.vertex_groups[g.group].remove([v.index])
            wg.add([v.index], 1.0, 'REPLACE')
        else:
            wg.remove([v.index])
# partes rígidas pedidas na config (caixas em metros): todo o peso num osso só
for R_ in cfg.get('rigido', []):
    bmin, bmax = Vector(R_['min']), Vector(R_['max'])
    gr = grp.get(R_['osso']) or lo.vertex_groups.new(name=R_['osso']); grp[R_['osso']] = gr
    nr = 0
    for v in lo.data.vertices:
        if v.index in mask: continue
        if all(bmin[i] <= v.co[i] <= bmax[i] for i in range(3)):
            for g in list(v.groups): lo.vertex_groups[g.group].remove([v.index])
            gr.add([v.index], 1.0, 'REPLACE'); nr += 1
    log('rígido', R_['osso'], nr, 'vértices')
# no máximo 4 ossos por vértice, normalizado
so([lo]); bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
log('pesos: sem calor', sem, 'de', lo_vs, 'arma', len(mask))

if AP:
    so([arm]); bpy.ops.object.mode_set(mode='POSE')
    for lado, sg in (('Left', 1), ('Right', -1)):
        pb = arm.pose.bones[lado + 'Arm']; pb.rotation_mode = 'QUATERNION'
        Rb = arm.data.bones[lado + 'Arm'].matrix_local.to_3x3()
        qa = Matrix.Rotation(-sg * AP_ANG, 3, 'Y')
        pb.rotation_quaternion = (Rb.inverted() @ qa @ Rb).to_quaternion()
    bpy.context.view_layer.update(); bpy.ops.object.mode_set(mode='OBJECT')
    so([lo]); mod = next(m for m in lo.modifiers if m.type == 'ARMATURE'); bpy.ops.object.modifier_apply(modifier=mod.name)
    so([arm]); bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones
    for nm, (Mm, L) in T_SALVO.items(): eb[nm].matrix = Mm; eb[nm].length = L
    bpy.ops.object.mode_set(mode='POSE')
    for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    bpy.ops.object.mode_set(mode='OBJECT')
    mm = lo.modifiers.new('Armature', 'ARMATURE'); mm.object = arm
    log('malha posta em T')

# ---------------------------------------------------------------- clipes
def ler_clip(p, anim=None):
    """Lê um clipe por nome de osso: tempos e valores (rotação xyzw, translação), já no repouso da biblioteca.
    Serve para a biblioteca e para os modelos do jogo com o mesmo esqueleto (outro repouso: aplica o mesmo giro relativo)."""
    j, b = ler_glb(p)
    an = j['animations'][0] if anim is None else next(a for a in j['animations'] if a['name'] == anim)
    nos = {n['name']: n for n in j['nodes']}; out = {}
    esc = t_gl(NOS[idx['Hips']]).y / max(1e-6, t_gl(nos['Hips']).y)
    for ch in an['channels']:
        sm = an['samplers'][ch['sampler']]; nm = j['nodes'][ch['target']['node']]['name']; path = ch['target']['path']
        if nm not in idx or path not in ('rotation', 'translation'): continue
        ts = acc(j, b, sm['input'])[:, 0]; vs = acc(j, b, sm['output'])
        if sm.get('interpolation') == 'CUBICSPLINE': vs = vs[1::3]
        if path == 'rotation':
            qs, ql = q_gl(nos[nm]), q_gl(NOS[idx[nm]])
            if (qs.rotation_difference(ql).angle > 1e-4):
                for i in range(len(vs)):
                    q = ql @ qs.inverted() @ Quaternion((vs[i, 3], vs[i, 0], vs[i, 1], vs[i, 2]))
                    vs[i] = (q.x, q.y, q.z, q.w)
        elif nm == 'Hips':
            ts_, tl = t_gl(nos[nm]), t_gl(NOS[idx[nm]])
            vs = np.array([tuple(tl + (Vector(v) - ts_) * esc) for v in vs])
        out[(nm, path)] = (ts, vs)
    return out

def velocidade_pe(canais, de, ate):
    """Velocidade no chão (escala da biblioteca): o pé apoiado anda para trás em relação ao quadril."""
    q = []
    for f in range(int(round((ate - de) * fps)) + 1):
        t = de + f / fps; Gq = {}
        def g(i):
            if i in Gq: return Gq[i]
            nm = NOS[i]['name']; T = t_gl(NOS[i]); R = q_gl(NOS[i])
            if (nm, 'translation') in canais and nm == 'Hips': T = Vector(amostra(canais[(nm, 'translation')], t))
            if (nm, 'rotation') in canais: x, y, z, w = amostra(canais[(nm, 'rotation')], t); R = Quaternion((w, x, y, z)).normalized()
            M = Matrix.Translation(T) @ R.to_matrix().to_4x4()
            Gq[i] = g(pai[i]) @ M if i in pai else M; return Gq[i]
        q.append({nm: g(idx[nm]).translation.copy() for nm in ('Hips', 'LeftFoot', 'RightFoot')})
    vs = []
    for pe in ('LeftFoot', 'RightFoot'):
        ys = [f[pe].y for f in q]; lim = min(ys) + 0.035
        for i in range(len(q) - 1):
            if q[i][pe].y < lim and q[i + 1][pe].y < lim:
                a = q[i][pe] - q[i]['Hips']; b = q[i + 1][pe] - q[i + 1]['Hips']
                vs.append(math.hypot(b.x - a.x, b.z - a.z) * fps)
    vs.sort()
    return vs[len(vs) // 2] if vs else 1.0

def amostra(tv, t):
    ts, vs = tv
    return np.array([np.interp(t, ts, vs[:, i]) for i in range(vs.shape[1])])

clips = {}
if not arm.animation_data: arm.animation_data_create()
fps = 30; sc.render.fps = fps
so([arm]); bpy.ops.object.mode_set(mode='POSE')
for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'
q_rest = {nm: q_gl(NOS[idx[nm]]) for nm in OSSOS}
t_rest_hips = t_gl(NOS[idx['Hips']])
for nome_clip, c in cfg['clipes'].items():
    canais = ler_clip(os.path.join(ANIMS, c['arquivo']), c.get('anim'))
    fim = max(float(tv[0][-1]) for tv in canais.values())
    de = c.get('de', 0.0); ate = min(c.get('ate', fim), fim)
    n = int(round((ate - de) * fps)) + 1
    deriva = Vector((0, 0, 0))
    if c.get('loop') and ('Hips', 'translation') in canais:
        t0 = Vector(amostra(canais[('Hips', 'translation')], de)); t1 = Vector(amostra(canais[('Hips', 'translation')], ate))
        deriva = Vector((t1.x - t0.x, 0, t1.z - t0.z))
    if c.get('speed') == 'auto':
        c['speed'] = velocidade_pe(canais, de, ate)
        log('velocidade', nome_clip, round(c['speed'] * k, 2), 'm/s no boneco')
    act = bpy.data.actions.new(nome_clip); act.use_fake_user = True
    arm.animation_data.action = act
    for pb in arm.pose.bones:
        pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0); pb.scale = (1, 1, 1)
    ant = {}
    for f in range(n):
        t = de + f / fps
        for nm in OSSOS:
            pb = arm.pose.bones.get(nm)
            if pb is None: continue
            r = canais.get((nm, 'rotation'))
            if r is not None:
                x, y, z, w = amostra(r, t); qa = Quaternion((w, x, y, z)); qa.normalize()
                qb = q_rest[nm].inverted() @ qa
                if nm in ant and ant[nm].dot(qb) < 0: qb.negate()
                ant[nm] = qb.copy()
                pb.rotation_quaternion = qb
                pb.keyframe_insert('rotation_quaternion', frame=f)
            tr = canais.get((nm, 'translation'))
            if tr is not None and nm == 'Hips':
                d = (Vector(amostra(tr, t)) - deriva * ((t - de) / max(1e-6, ate - de)) - t_rest_hips) * k
                if c.get('fixo'): d.x = 0.0; d.z = 0.0   # glTF: y para cima; x e z são o chão
                pb.location = q_rest[nm].inverted() @ d
                pb.keyframe_insert('location', frame=f)
    clips[nome_clip] = dict(c, quadros=n, act=act)
    log('clipe', nome_clip, n, 'quadros')
bpy.ops.object.mode_set(mode='OBJECT')

# instante do golpe: pico da velocidade da ponta da arma (ou da mão) e o quadro seguinte
def pico(act, osso, quadros):
    arm.animation_data.action = act
    try: arm.animation_data.action_slot = act.slots[0]
    except Exception: pass
    pts = []
    for f in range(quadros):
        sc.frame_set(f); pb = arm.pose.bones[osso]
        pts.append((arm.matrix_world @ pb.matrix).translation.copy())
    vel = [(pts[i + 1] - pts[i]).length for i in range(len(pts) - 1)]
    i = max(range(len(vel)), key=lambda i: vel[i])
    return (i + 1) / fps, pts

for nome_clip, c in clips.items():
    if c.get('evento'):
        osso = c.get('osso') or ('WeaponTip' if 'WeaponTip' in arm.pose.bones else 'RightHand')
        if c.get('t') is not None: t = c['t']
        else: t, _ = pico(c['act'], osso, c['quadros'])
        c['t_evento'] = round(t, 3)
        log('evento', nome_clip, c['evento'], c['t_evento'])

arm.animation_data.action = None
for nome_clip, c in clips.items():
    tr = arm.animation_data.nla_tracks.new(); tr.name = nome_clip
    st = tr.strips.new(nome_clip, 0, c['act'])
    try: st.action_slot = c['act'].slots[0]
    except Exception: pass
    tr.mute = False

# ---------------------------------------------------------------- limpa e exporta
for o in list(bpy.data.objects):
    if o not in (lo, arm): bpy.data.objects.remove(o)
lo.name = NOME + '_Mesh'
so([lo, arm], arm)
glb = os.path.join(OUT, NOME + '.glb')
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_normals=False, export_tangents=False,
    export_image_format='JPEG', export_image_quality=86, export_animations=True, export_animation_mode='NLA_TRACKS',
    export_skins=True, export_all_influences=False, export_def_bones=False, export_force_sampling=True,
    export_optimize_animation_size=True, export_yup=True, export_apply=False)
so([lo, arm], arm)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, NOME + '.blend'))

meta = {'tris': len(lo.data.polygons), 'clips': {}}
for nome_clip, c in clips.items():
    d = {'frames': c['quadros'], 'seconds': round((c['quadros'] - 1) / fps, 4), 'loop': bool(c.get('loop'))}
    if c.get('speed'): d['speed_mps'] = round(c['speed'] * k, 3)
    if c.get('evento'): d[c['evento']] = c['t_evento']
    if c.get('range'): d['range_m'] = c['range']
    meta['clips'][nome_clip] = d
json.dump(meta, open(os.path.join(OUT, NOME + '.meta.json'), 'w'), indent=1)
log('pronto', glb, os.path.getsize(glb), 'escala', round(k, 3))
