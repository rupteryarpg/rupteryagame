# Biblioteca dos ícones das habilidades: cenas low-poly montadas no Blender (bpy) e renderizadas no Cycles (CPU).
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix, Euler
GLB = '' + os.path.join(os.path.dirname(os.path.abspath(__file__)), 'glb') + '/'
TAM = 256

def limpar(amostras=40):
    bpy.ops.wm.read_factory_settings(use_empty=True); _mats.clear()
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = amostras
    sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .05
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    sc.render.resolution_x = sc.render.resolution_y = TAM; sc.render.resolution_percentage = 100
    sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    try: sc.view_settings.look = 'Medium High Contrast'
    except Exception: pass
    w = bpy.data.worlds.new('M'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
    return sc

_mats = {}
def mat(cor, emis=0, rough=.55, metal=0, emcor=None, alpha=1):
    ch = (tuple(cor), emis, rough, metal, tuple(emcor) if emcor else None, alpha)
    if ch in _mats: return _mats[ch]
    m = bpy.data.materials.new('m'); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emis:
        b.inputs['Emission Color'].default_value = (*(emcor or cor), 1); b.inputs['Emission Strength'].default_value = emis
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    _mats[ch] = m; return m

def hexa(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def _obj(nome, me, m, loc=(0, 0, 0), rot=(0, 0, 0), esc=(1, 1, 1)):
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.scale = esc if hasattr(esc, '__len__') else (esc, esc, esc)
    if m: me.materials.append(m)
    for p in me.polygons: p.use_smooth = False
    return o

def malha(verts, faces, m, **k):
    me = bpy.data.meshes.new('me'); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    return _obj('malha', me, m, **k)

def ico(r=1, sub=1, m=None, jit=0, sem=0, **k):
    me = bpy.data.meshes.new('ico'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    if jit:
        rd = random.Random(sem)
        for v in bm.verts: v.co *= 1 + rd.uniform(-jit, jit)
    bm.to_mesh(me); bm.free(); return _obj('ico', me, m, **k)

def cone(r1=1, r2=0, h=1, seg=6, m=None, tampa=True, **k):
    me = bpy.data.meshes.new('cone'); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=tampa, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2)); bm.to_mesh(me); bm.free(); return _obj('cone', me, m, **k)

def cubo(sx=1, sy=1, sz=1, m=None, **k):
    me = bpy.data.meshes.new('cubo'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, verts=bm.verts, vec=(sx, sy, sz)); bm.to_mesh(me); bm.free(); return _obj('cubo', me, m, **k)

def cristal(r=.4, h=1.4, seg=6, m=None, meio=.35, **k):
    # bipirâmide: ponta em cima, ponta curta embaixo
    vs = [(0, 0, h)] + [(math.cos(i / seg * math.tau) * r, math.sin(i / seg * math.tau) * r, h * meio) for i in range(seg)] + [(0, 0, 0)]
    fs = [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)] + [(seg + 1, 1 + (i + 1) % seg, 1 + i) for i in range(seg)]
    return malha(vs, fs, m, **k)

def extrusao(pts, esp=.12, m=None, chanfro=0, **k):
    # contorno 2D (x, z) extrudado em y, centrado
    me = bpy.data.meshes.new('ext'); bm = bmesh.new()
    vs = [bm.verts.new((x, -esp / 2, z)) for x, z in pts]; f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, esp, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if chanfro: bmesh.ops.bevel(bm, geom=[e for e in bm.edges], offset=chanfro, segments=1, affect='EDGES')
    bm.to_mesh(me); bm.free(); return _obj('ext', me, m, **k)

def arco(r=1, a0=0, a1=math.pi, larg=.3, esp=.05, seg=14, m=None, afina=True, **k):
    # faixa em arco no plano XZ (corte de espada, rastro), afinando nas pontas
    vs, fs = [], []
    for i in range(seg + 1):
        t = i / seg; a = a0 + (a1 - a0) * t; w = larg * (math.sin(t * math.pi) ** .7 if afina else 1) + .001
        for y in (-esp / 2, esp / 2):
            vs.append((math.cos(a) * (r - w / 2), y, math.sin(a) * (r - w / 2))); vs.append((math.cos(a) * (r + w / 2), y, math.sin(a) * (r + w / 2)))
    for i in range(seg):
        b = i * 4; n = b + 4
        fs += [(b, b + 1, n + 1, n), (b + 2, n + 2, n + 3, b + 3), (b, n, n + 2, b + 2), (b + 1, b + 3, n + 3, n + 1)]
    return malha(vs, fs, m, **k)

def anel(r=1, tubo=.08, seg=24, lados=4, m=None, **k):
    me = bpy.data.meshes.new('anel'); bm = bmesh.new()
    for i in range(seg):
        a = i / seg * math.tau
        for j in range(lados):
            b = j / lados * math.tau + math.pi / 4; rr = r + math.cos(b) * tubo
            bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, math.sin(b) * tubo))
    bm.verts.ensure_lookup_table()
    for i in range(seg):
        for j in range(lados):
            a, b = i * lados + j, i * lados + (j + 1) % lados; c, d = ((i + 1) % seg) * lados + (j + 1) % lados, ((i + 1) % seg) * lados + j
            bm.faces.new([bm.verts[a], bm.verts[b], bm.verts[c], bm.verts[d]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return _obj('anel', me, m, **k)

def chama(r=.5, h=1.3, m=None, sem=0, seg=6, **k):
    # labareda facetada: gota torcida com a ponta puxada
    rd = random.Random(sem); vs = [(0, 0, -r * .55)]; nv = 5
    for j in range(nv):
        t = j / (nv - 1); z = -r * .2 + t * h * .75; rr = r * (1 - t ** 1.6) * (1 + (.18 if j % 2 else -.05)) + .02
        for i in range(seg):
            a = i / seg * math.tau + j * .45; q = rr * rd.uniform(.82, 1.12)
            vs.append((math.cos(a) * q + t * t * r * .25, math.sin(a) * q, z))
    vs.append((r * .3, 0, h)); fs = [(0, 1 + (i + 1) % seg, 1 + i) for i in range(seg)]
    for j in range(nv - 1):
        for i in range(seg):
            a, b = 1 + j * seg + i, 1 + j * seg + (i + 1) % seg; fs += [(a, b, b + seg), (a, b + seg, a + seg)]
    top = len(vs) - 1; fs += [(1 + (nv - 1) * seg + i, 1 + (nv - 1) * seg + (i + 1) % seg, top) for i in range(seg)]
    return malha(vs, fs, m, **k)

def raio(pts, larg=.12, esp=.06, m=None, **k):
    # relâmpago em zigue-zague no plano XZ, afinando até a ponta
    esq, dirr = [], []; n = len(pts)
    for i, (x, z) in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(n - 1, i + 1)]; dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1
        w = larg * (1 - i / (n - 1)) + .004; esq.append((x - dz / L * w, z + dx / L * w)); dirr.append((x + dz / L * w, z - dx / L * w))
    return extrusao(esq + dirr[::-1], esp, m, **k)

def luz(tipo, loc, forca, cor=(1, 1, 1), tam=2, alvo=(0, 0, 0)):
    d = bpy.data.lights.new('L', tipo); d.energy = forca; d.color = cor
    if tipo == 'AREA': d.size = tam
    if tipo == 'SUN': d.angle = .25
    o = bpy.data.objects.new('L', d); bpy.context.scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(alvo) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

def luzes(rim=(1, .6, .3), chave=3.2, alvo=(0, 0, 0)):
    luz('SUN', (3, -4, 6), chave, (1, .95, .88), alvo=alvo)
    luz('AREA', (-4, -3, 1.5), 180, (.55, .7, 1), 4, alvo)
    luz('AREA', (1.5, 4, 3.5), 520, rim, 3, alvo)

def camera(loc=(0, -6, 1.2), alvo=(0, 0, 0), lente=70, orto=None):
    c = bpy.data.cameras.new('C'); o = bpy.data.objects.new('C', c); bpy.context.scene.collection.objects.link(o)
    if orto: c.type = 'ORTHO'; c.ortho_scale = orto
    else: c.lens = lente
    o.location = loc; o.rotation_euler = (Vector(alvo) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o; return o

def render(caminho):
    bpy.context.scene.render.filepath = caminho; bpy.ops.render.render(write_still=True)

# ---------------------------------------------------------------- heróis do jogo (GLB já descomprimido)
def heroi(nome, acao=None, quadro=None, loc=(0, 0, 0), rotz=0, esc=1):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=GLB + nome + '.glb')
    novos = [o for o in bpy.data.objects if o not in antes]
    arm = next(o for o in novos if o.type == 'ARMATURE'); corpo = next(o for o in novos if o.type == 'MESH' and o.name.startswith(nome))
    for o in novos:
        if o.type == 'MESH' and o is not corpo: bpy.data.objects.remove(o)
    if acao:
        a = bpy.data.actions.get(acao) or next(x for x in bpy.data.actions if x.name.startswith(acao))
        if not arm.animation_data: arm.animation_data_create()
        for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
        arm.animation_data.action = a
        try:
            if a.slots: arm.animation_data.action_slot = a.slots[0]
        except Exception: pass
        f0, f1 = a.frame_range
        bpy.context.scene.frame_set(int(round(f0 + (f1 - f0) * (quadro if quadro is not None else .5))))
    raiz = arm
    while raiz.parent: raiz = raiz.parent
    raiz.location = loc; raiz.rotation_mode = 'XYZ'; raiz.rotation_euler = (raiz.rotation_euler[0], raiz.rotation_euler[1], rotz); raiz.scale = (esc,) * 3
    bpy.context.view_layer.update()
    return arm, corpo

def congelar(corpo, grupos=None, fora=False, limiar=.5):
    # cópia estática da malha na pose atual; com grupos, fica só (ou tira) o que pesa nesses ossos
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(corpo.evaluated_get(dg), depsgraph=dg)
    o = bpy.data.objects.new(corpo.name + '_fixo', me); bpy.context.scene.collection.objects.link(o); o.matrix_world = corpo.matrix_world.copy()
    if grupos:
        idx = {corpo.vertex_groups[g].index for g in grupos if g in corpo.vertex_groups}
        peso = [sum(g.weight for g in v.groups if g.group in idx) for v in me.vertices]
        bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
        tirar = [f for f in bm.faces if (sum(peso[v.index] for v in f.verts) / len(f.verts) >= limiar) == fora]
        bmesh.ops.delete(bm, geom=tirar, context='FACES'); bm.to_mesh(me); bm.free()
    return o

def sumir(*objs):
    for o in objs:
        o.hide_render = True
        for c in o.children_recursive: c.hide_render = True

def recolorir(o, cor, emis=0, rough=.5, metal=0, emcor=None):
    o.data.materials.clear(); o.data.materials.append(mat(cor, emis, rough, metal, emcor))

# ---------------------------------------------------------------- armas tiradas dos próprios heróis
ARMAS = {'cajadoMago':('Mago', ['Staff'], 'pe'), 'revolver':('Cowboy', ['Revolver'], 'pe'), 'espada':('Guerreiro', ['Espada'], 'pe'), 'escudo':('Guerreiro', ['Escudo'], 'escudo'),
         'arco':('Arqueira', ['Arco', 'Corda'], 'arco'), 'cajadoDruida':('Druida', ['Cajado'], 'pe'), 'adagaL':('Ninja', ['AdagaL'], 'baixo'), 'adagaR':('Ninja', ['AdagaR'], 'pe')}
def arma(chave, loc=(0, 0, 0), rot=(0, 0, 0), esc=1, alt=None):
    # devolve a arma centrada na origem, em pé (ponta para +Z) e de frente para a câmera; alt = altura final desejada
    nome, grupos, modo = ARMAS[chave]
    arm, corpo = heroi(nome); arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
    o = congelar(corpo, grupos)
    for x in [arm, corpo] + list(arm.children_recursive):
        try: bpy.data.objects.remove(x)
        except Exception: pass
    me = o.data; me.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4)
    vs = [v.co for v in me.vertices]; mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))); mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    me.transform(Matrix.Translation(-(mn + mx) / 2))
    if modo == 'escudo': me.transform(Matrix.Rotation(-math.pi / 2, 4, 'Z')); me.transform(Matrix.Rotation(-math.pi / 2, 4, 'Y'))
    else:
        me.transform(Matrix.Rotation(-math.pi / 2, 4, 'X'))
        if modo == 'baixo': me.transform(Matrix.Rotation(math.pi, 4, 'Y'))
    h = max(v.co.z for v in me.vertices) - min(v.co.z for v in me.vertices)
    k = (alt / h) if alt else 1
    o.location = loc; o.rotation_euler = rot; o.scale = (esc * k,) * 3
    return o

# ---------------------------------------------------------------- peças prontas
def tubo(pts, r0=.12, r1=.02, seg=5, m=None, torce=.5, **k):
    # galho/raiz: polígono varrido por uma lista de pontos 3D, afinando de r0 a r1
    vs, fs = [], []; n = len(pts)
    for i, p in enumerate(pts):
        p = Vector(p); t = (Vector(pts[min(n - 1, i + 1)]) - Vector(pts[max(0, i - 1)])).normalized()
        a = t.cross(Vector((0, 1, 0)));  a = a.normalized() if a.length > .01 else Vector((1, 0, 0)); b = t.cross(a).normalized()
        r = r0 + (r1 - r0) * (i / (n - 1))
        for j in range(seg):
            ang = j / seg * math.tau + i * torce; vs.append(p + (a * math.cos(ang) + b * math.sin(ang)) * r)
    vs.append(Vector(pts[-1]) + (Vector(pts[-1]) - Vector(pts[-2])).normalized() * r1 * 2)
    for i in range(n - 1):
        for j in range(seg):
            a, b = i * seg + j, i * seg + (j + 1) % seg; fs += [(a, b, b + seg), (a, b + seg, a + seg)]
    top = len(vs) - 1; fs += [((n - 1) * seg + j, (n - 1) * seg + (j + 1) % seg, top) for j in range(seg)]
    fs.append(tuple(range(seg))[::-1])
    return malha(vs, fs, m, **k)

def folha(c=.6, l=.26, m=None, dobra=.08, **k):
    # folha em losango dobrada na nervura (ponta em +Z)
    vs = [(0, 0, 0), (-l, dobra, c * .42), (0, 0, c * .5), (l, dobra, c * .42), (0, 0, c), (0, -.02, c * .45)]
    fs = [(0, 2, 1), (1, 2, 4), (0, 3, 2), (2, 3, 4), (0, 1, 5), (1, 4, 5), (0, 5, 3), (3, 5, 4)]
    return malha(vs, fs, m, **k)

def estrela(n=4, r1=.4, r2=.12, esp=.06, m=None, **k):
    pts = [(math.cos(i / (n * 2) * math.tau + math.pi / 2) * (r1 if i % 2 == 0 else r2), math.sin(i / (n * 2) * math.tau + math.pi / 2) * (r1 if i % 2 == 0 else r2)) for i in range(n * 2)]
    return extrusao(pts, esp, m, **k)

def junta(objs, loc=(0, 0, 0), rot=(0, 0, 0), esc=1):
    e = bpy.data.objects.new('grupo', None); bpy.context.scene.collection.objects.link(e)
    for o in objs: o.parent = e
    e.location = loc; e.rotation_euler = rot; e.scale = (esc,) * 3; return e

def flecha(comp=2.0, cor_pena='#5fae3a', ponta_emis=None, **k):
    # flecha em pé (ponta em +Z), centrada
    madeira = mat(hexa('#8a5a33'), rough=.7); aco = mat(hexa('#c9d2dc'), rough=.3, metal=.8) if not ponta_emis else mat(hexa(ponta_emis), 3.5)
    pena = mat(hexa(cor_pena), rough=.8)
    ps = [cone(.035, .035, comp * .82, 6, madeira, loc=(0, 0, -comp / 2)), cone(.11, 0, comp * .2, 4, aco, loc=(0, 0, comp * .3)), cone(.0, .11, .05, 4, aco, loc=(0, 0, comp * .3 - .05))]
    for a in (0, math.pi / 2):
        ps.append(extrusao([(-.13, -comp * .5 + .02), (-.13, -comp * .5 + .3), (0, -comp * .5 + .42), (.13, -comp * .5 + .3), (.13, -comp * .5 + .02), (0, -comp * .5 + .1)], .02, pena, rot=(0, 0, a)))
    return junta(ps, **k)

def faiscas(n, centro, raio, m, sem=1, tmin=.03, tmax=.08, chato=.25):
    rd = random.Random(sem); out = []
    for i in range(n):
        a = rd.uniform(0, math.tau); d = raio * rd.uniform(.35, 1) ; t = rd.uniform(tmin, tmax)
        out.append(cristal(t, t * 3.2, 4, m, .5, loc=(centro[0] + math.cos(a) * d, centro[1] + rd.uniform(-chato, chato), centro[2] + math.sin(a) * d - t * 1.6), rot=(rd.uniform(-.5, .5), rd.uniform(-.5, .5), 0)))
    return out
