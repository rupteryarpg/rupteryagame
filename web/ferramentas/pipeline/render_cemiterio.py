"""Cycles renders for the cemetery: python3 render_cemiterio.py -- rise | esqueleto | mapa
rise:      skeleton climbing out of both animated graves (frames in sync with the grave 'Open' clip)
esqueleto: turnaround + clip poses of the skeleton
mapa:      the assembled test map (same layout as the web page) at night"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector, Euler, Quaternion, Matrix
from PIL import Image, ImageDraw, ImageFont
import bl_common as bc
import envbuild as EB

args = sys.argv[sys.argv.index('--') + 1:]
mode = args[0]
EL = os.path.join(bc.OUT, 'elenco')
REN = os.path.join(bc.OUT, 'cemiterio', 'renders')
os.makedirs(REN, exist_ok=True)
try:
    FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
except Exception:
    FONT = ImageFont.load_default()


def srgb(h):
    return EB.srgb(h)


def load_char(name, loc=(0, 0, 0), rz=0.0):
    with bpy.data.libraries.load(os.path.join(EL, name, f'{name}.blend'), link=False) as (src, dst):
        dst.objects = [n for n in src.objects]
    arm = None
    for o in dst.objects:
        bpy.context.scene.collection.objects.link(o)
        if o.type == 'ARMATURE':
            arm = o
    arm.location = Vector(loc)
    arm.rotation_euler = (0, 0, rz)
    return arm


def set_action(obj, name_prefix, frame):
    ad = obj.animation_data
    act = None
    for tr in ad.nla_tracks:
        tr.mute = True
        for st in tr.strips:
            if st.action is not None and st.action.name.split('.')[0] == name_prefix:
                act = st.action
    if act is None:
        act = bpy.data.actions.get(name_prefix)
    assert act is not None, (obj.name, name_prefix)
    ad.action = act
    if hasattr(ad, 'action_slot') and len(act.slots):
        ad.action_slot = act.slots[0]
    return act


def night(sc, moon=1.7, world=(0.035, 0.05, 0.09), wstr=1.0, samples=24):
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('noite')
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (*world, 1)
    bg.inputs['Strength'].default_value = wstr
    s = bpy.data.objects.new('lua', bpy.data.lights.new('lua', 'SUN'))
    sc.collection.objects.link(s)
    s.data.energy = moon
    s.data.color = (0.72, 0.8, 1.0)
    s.data.angle = math.radians(3)
    s.rotation_euler = Euler((math.radians(48), 0, math.radians(-30)))
    return s


def point(loc, color, watts, radius=0.08):
    L = bpy.data.objects.new('pt', bpy.data.lights.new('pt', 'POINT'))
    bpy.context.scene.collection.objects.link(L)
    L.data.energy = watts
    L.data.color = color
    L.data.shadow_soft_size = radius
    L.location = Vector(loc)
    return L


def camera(sc):
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.clip_end = 400
    return cam


def aim(cam, target, az, el, dist, ortho=None, lens=50):
    az, el = math.radians(az), math.radians(el)
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    cam.location = Vector(target) + d * dist
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    if ortho:
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = ortho
    else:
        cam.data.type = 'PERSP'
        cam.data.lens = lens


def sheet(tiles, labels, cols, out):
    w, h = tiles[0].size
    rows = (len(tiles) + cols - 1) // cols
    im = Image.new('RGB', (cols * w, rows * (h + 30)), (22, 22, 26))
    dr = ImageDraw.Draw(im)
    for i, (t, l) in enumerate(zip(tiles, labels)):
        x, y = (i % cols) * w, (i // cols) * (h + 30)
        im.paste(t, (x, y))
        dr.text((x + 8, y + h + 6), l, fill=(225, 225, 225), font=FONT)
    im.save(out)
    print('SAVED', out, im.size)


def ground_ring(names_tiles):
    """Grass tiles around the given centres so the animated grave sits inside a patch of ground."""
    pass


if mode == 'rise':
    graves = ['SM_Env_Grave_Rise_Dirt_01', 'SM_Env_Grave_Rise_Tomb_01']
    sc, objs, cat, png = EB.build_all(graves + ['SM_Env_Ground_Grass_01', 'SM_Env_Ground_Grass_02', 'SM_Env_Path_Straight_01',
                                                'SM_Prop_Gravestone_Round_01', 'SM_Prop_Lantern_Post_01'])
    grass = [objs['SM_Env_Ground_Grass_01'], objs['SM_Env_Ground_Grass_02']]
    xs = {'SM_Env_Grave_Rise_Dirt_01': -1.0, 'SM_Env_Grave_Rise_Tomb_01': 1.0}
    # ground around: copy grass tiles in a 6 x 4 patch except where the graves are
    k = 0
    for gx in range(-3, 3):
        for gy in range(-2, 2):
            cx, cy = gx * 2.0 + 1.0, gy * 2.0 + 1.0
            if any(abs(cx - x) < 0.5 and abs(cy - 1.0) < 0.5 for x in xs.values()):
                continue
            src = grass[k % 2]
            k += 1
            o = src.copy()
            o.data = src.data
            sc.collection.objects.link(o)
            o.location = (cx, cy, 0.0)
            o.rotation_euler = (0, 0, math.pi / 2 * (k % 4))
    for g in grass:
        g.hide_render = True
    for o in ('SM_Env_Path_Straight_01', 'SM_Prop_Gravestone_Round_01', 'SM_Prop_Lantern_Post_01'):
        objs[o].hide_render = True
    sk = {}
    for gname, x in xs.items():
        ao = objs[gname]
        ao.location = (x, 1.0, 0.0)
        set_action(ao, gname + '_Open', 0)
        sk[gname] = load_char('Esqueleto', (x, 1.0, 0.0))
        set_action(sk[gname], 'Rise', 0)
    # hide grass under the two graves (tiles centred at the grave positions overlap: lift graves slightly)
    night(sc, moon=2.2, world=(0.05, 0.065, 0.11), samples=20)
    cam = camera(sc)
    sc.render.resolution_x, sc.render.resolution_y = 640, 420
    pits = [point((x, 1.0, -0.5), (0.45, 1.0, 0.6), 0.0, 0.2) for x in xs.values()]
    tiles, labels = [], []
    for t in (0.0, 0.85, 1.05, 1.35, 1.7, 2.0, 2.35, 3.0):
        f = int(round(t * 30))
        sc.frame_set(f)
        for L in pits:
            L.data.energy = 0.0 if t < 0.85 else 60.0
        aim(cam, (0.0, 0.6, 0.55), 0, 50, 11, ortho=6.4)
        p = f'/tmp/rise_{t}.png'
        sc.render.filepath = p
        bpy.ops.render.render(write_still=True)
        tiles.append(Image.open(p).convert('RGB'))
        labels.append(f't = {t:.2f} s')
    sheet(tiles, labels, 4, os.path.join(REN, 'esqueleto_saindo_da_cova.png'))

elif mode == 'esqueleto':
    sc = bc.reset_scene()
    night(sc, moon=3.0, world=(0.32, 0.34, 0.4), wstr=1.0, samples=20)
    fl = bpy.data.objects.new('floor', bpy.data.meshes.new('floor'))
    fl.data.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new('fm')
    try:
        m.use_nodes = True
    except Exception:
        pass
    next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (*srgb('#4a4f45'), 1)
    fl.data.materials.append(m)
    sc.collection.objects.link(fl)
    arm = load_char('Esqueleto')
    cam = camera(sc)
    sc.render.resolution_x, sc.render.resolution_y = 380, 470
    shots = [('Idle', 6, 0, 8, 'frente'), ('Idle', 6, 40, 12, '3/4'), ('Idle', 6, 180, 8, 'costas'), ('Idle', 6, 25, 52, 'câmera do jogo'),
             ('Walk', 8, 35, 14, 'andar'), ('Attack', 9, 35, 14, 'ataque: carga'), ('Attack', 13, 35, 14, 'ataque: golpe'),
             ('Hit', 4, 35, 14, 'dano'), ('Die', 24, 35, 22, 'cair: crânio solto'), ('Die', 45, 35, 30, 'cair: fim')]
    tiles, labels = [], []
    for clip, fr, az, el, lab in shots:
        set_action(arm, clip, fr)
        sc.frame_set(fr)
        aim(cam, (0, -0.15, 0.85), az, el, 8, ortho=2.25)
        p = f'/tmp/esq_{clip}_{fr}_{az}.png'
        sc.render.filepath = p
        bpy.ops.render.render(write_still=True)
        tiles.append(Image.open(p).convert('RGB'))
        labels.append(lab)
    sheet(tiles, labels, 5, os.path.join(REN, 'esqueleto_poses.png'))

if mode == 'habilidades':
    sc = bc.reset_scene()
    night(sc, moon=3.0, world=(0.32, 0.34, 0.4), wstr=1.0, samples=18)
    fl = bpy.data.objects.new('floor', bpy.data.meshes.new('floor'))
    fl.data.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new('fm')
    try:
        m.use_nodes = True
    except Exception:
        pass
    next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (*srgb('#4a4f45'), 1)
    fl.data.materials.append(m)
    sc.collection.objects.link(fl)
    cam = camera(sc)
    sc.render.resolution_x, sc.render.resolution_y = 360, 460
    tiles, labels = [], []
    for name, shots in (('Mago', [('CastUltimate', 9, 'suprema: reunir'), ('CastUltimate', 24, 'suprema: levitar'), ('CastUltimate', 44, 'suprema: canalizar'),
                                   ('CastUltimate', 53, 'suprema: golpe do cajado')]),
                        ('Cowboy', [('Throw', 4, 'dinamite: pegar'), ('Throw', 11, 'dinamite: armar'), ('Throw', 15, 'dinamite: soltar'),
                                    ('DeadEye', 8, 'olho morto: mira'), ('DeadEye', 13, 'olho morto: tiro'), ('DeadEye', 16, 'olho morto: leque')])):
        arm = load_char(name)
        for clip, fr, lab in shots:
            set_action(arm, clip, fr)
            sc.frame_set(fr)
            aim(cam, (0, -0.2, 1.0), 30, 18, 8, ortho=2.6)
            p = f'/tmp/hab_{name}_{clip}_{fr}.png'
            sc.render.filepath = p
            bpy.ops.render.render(write_still=True)
            tiles.append(Image.open(p).convert('RGB'))
            labels.append(lab)
        for o in list(bpy.data.objects):
            if o.name not in ('floor', 'cam', 'lua'):
                bpy.data.objects.remove(o, do_unlink=True)
    sheet(tiles, labels, 5, os.path.join(REN, 'habilidades_novas.png'))

def fase(obj, prefix, f, F0=400):
    """Pose obj at clip frame f whatever the scene frame (F0): one NLA strip that starts at F0 - f and holds its ends."""
    act = set_action(obj, prefix, 0)
    ad = obj.animation_data
    ad.action = None
    tr = ad.nla_tracks.new()
    tr.name = 'fase'
    st = tr.strips.new(act.name, int(F0 - f), act)
    st.extrapolation = 'HOLD'
    if hasattr(st, 'action_slot') and len(act.slots):
        st.action_slot = act.slots[0]
    return act


def dup(src, sc):
    o = src.copy()
    if src.data is not None:
        o.data = src.data
    sc.collection.objects.link(o)
    return o


def dup_rig(arm, sc):
    a2 = dup(arm, sc)
    for ch in arm.children:
        c2 = dup(ch, sc)
        c2.parent = a2
        c2.matrix_parent_inverse = ch.matrix_parent_inverse.copy()
        for m in c2.modifiers:
            if m.type == 'ARMATURE':
                m.object = a2
    return a2


if mode == 'mapa':
    F0 = 400
    M = json.load(open(os.path.join(bc.OUT, 'cemiterio', 'mapa.json')))
    names = sorted({t['p'] for t in M['tiles']} | {i['p'] for i in M['itens']} | {c['p'] for c in M['covas']})
    sc, objs, cat, png = EB.build_all(names)
    luzes = []      # (blender pos, colour hex, range)

    def b3(x, z, y=0.0):
        return Vector((x, -z, y))

    def luz_da_peca(name, x, z, r, y=0.0, s=1.0, fase_f=None):
        for L in cat[name].get('lights', []):
            if 'from_s' in L and (fase_f is None or fase_f < L['from_s'] * 30):
                continue
            px, py, pz = L['pos']
            c, sn = math.cos(r), math.sin(r)
            luzes.append((Vector((x + (px * c - py * sn) * s, -z + (px * sn + py * c) * s, y + pz * s)), L['color'], L['range']))

    for t in M['tiles'] + M['itens']:
        o = dup(objs[t['p']], sc)
        s_ = t.get('s', 1.0)
        o.location = b3(t['x'], t['z'], t.get('y', 0.0))
        o.rotation_euler = (0, 0, t['r'])
        o.scale = (s_, s_, s_)
        luz_da_peca(t['p'], t['x'], t['z'], t['r'], t.get('y', 0.0), s_)
    # graves: a few already giving up their dead, at different moments of the same 3 s rise
    FASES = {0: 70, 1: 90, 2: 44, 3: 34, 4: 55, 6: 90, 9: 90, 10: 18, 12: 40}
    for c in M['covas']:
        f = FASES.get(c['id'], 0)
        a = dup_rig(objs[c['p']], sc)
        a.location = b3(c['x'], c['z'])
        a.rotation_euler = (0, 0, c['r'])
        fase(a, c['p'] + '_Open', min(f, 60), F0)
        luz_da_peca(c['p'], c['x'], c['z'], c['r'], fase_f=f if f else None)
        if f >= 12:
            sk = load_char('Esqueleto', tuple(b3(c['x'], c['z'])), c['r'])
            fase(sk, 'Rise', f, F0)
    # the walking dead on the paths, heading for the gate
    for (x, z, r, f) in ((1.6, 2.6, 0.25, 3), (-1.4, 6.5, -0.1, 17), (6.2, 0.6, 1.2, 9), (-5.5, 0.4, -1.35, 25)):
        sk = load_char('Esqueleto', tuple(b3(x, z)), r)
        fase(sk, 'Walk', f, F0)
    # the two heroes holding the plaza
    mg = load_char('Mago', tuple(b3(-0.9, -3.0)), math.pi)
    fase(mg, 'CastUltimate', 44, F0)
    cw = load_char('Cowboy', tuple(b3(1.1, -2.4)), math.pi + 0.5)
    fase(cw, 'DeadEye', 13, F0)
    for name, o in objs.items():
        o.hide_render = True
        for ch in o.children:
            ch.hide_render = True
    # glow materials brighter for a night render
    for m in bpy.data.materials:
        if not m.node_tree:
            continue
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED' and 'Emission Strength' in n.inputs and n.inputs['Emission Strength'].default_value >= 0.99:
                col = n.inputs.get('Emission Color') or n.inputs.get('Emission')
                if col is not None and sum(col.default_value[:3]) > 0.05:
                    n.inputs['Emission Strength'].default_value = 7.0
    for p, cor, alcance in luzes:
        point(tuple(p), srgb(cor), 13.0 * alcance * alcance, 0.12)
    print('LUZES', len(luzes))
    lua = night(sc, moon=1.05, world=(0.012, 0.018, 0.038), wstr=1.0, samples=int(os.environ.get('SAMPLES', 40)))

    def material(nome, cor, rough=0.95):
        m = bpy.data.materials.new(nome)
        try:
            m.use_nodes = True
        except Exception:
            pass
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Base Color'].default_value = (*cor, 1)
        b.inputs['Roughness'].default_value = rough
        return m, b
    # dark earth far below the map edges, so corners are night and not sky
    chao = bpy.data.objects.new('chao_longe', bpy.data.meshes.new('chao_longe'))
    chao.data.from_pydata([(-150, -150, -0.03), (150, -150, -0.03), (150, 150, -0.03), (-150, 150, -0.03)], [], [(0, 1, 2, 3)])
    chao.data.materials.append(material('M_ChaoLonge', srgb('#151a12'))[0])
    sc.collection.objects.link(chao)
    # low ground mist: a thin homogeneous volume over the whole yard
    pv = None
    if os.environ.get('NEVOA', '1') == '1':
        nv = bpy.data.objects.new('nevoa', bpy.data.meshes.new('nevoa'))
        x0, x1, y0, y1, z0, z1 = -26, 26, -24, 24, -0.05, 1.3
        vs = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        nv.data.from_pydata(vs, [], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
        mv = bpy.data.materials.new('M_Nevoa')
        try:
            mv.use_nodes = True
        except Exception:
            pass
        nt = mv.node_tree
        for n in list(nt.nodes):
            if n.type == 'BSDF_PRINCIPLED':
                nt.nodes.remove(n)
        out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        pv = nt.nodes.new('ShaderNodeVolumePrincipled')
        pv.inputs['Color'].default_value = (0.62, 0.74, 0.86, 1)
        pv.inputs['Density'].default_value = float(os.environ.get('DENS', 0.05))
        pv.inputs['Anisotropy'].default_value = 0.35
        nt.links.new(pv.outputs[0], out.inputs['Volume'])
        nv.data.materials.append(mv)
        sc.collection.objects.link(nv)
        sc.cycles.volume_bounces = 0
    sc.frame_set(F0)
    cam = camera(sc)
    W, H = int(os.environ.get('W', 1920)), int(os.environ.get('H', 1200))
    sc.render.resolution_x, sc.render.resolution_y = W, H
    for nome, (tgt, az, el, dist, ortho, lens) in {
            'mapa_cemiterio': ((0.4, 0.2, 0.0), 18, 52, 60, 36.5, None),
            'mapa_cemiterio_close': ((-8.4, -7.4, 0.75), 2, 16, 5.3, None, 24)}.items():
        if os.environ.get('SO') and os.environ['SO'] != nome:
            continue
        aim(cam, tgt, az, el, dist, ortho=ortho, lens=lens or 50)
        bpy.context.view_layer.update()
        if pv is not None:
            pv.inputs['Density'].default_value = float(os.environ.get('DENS', 0.14 if ortho else 0.05))
        lua_disco = None
        if not ortho:   # a pale moon low in the sky, behind the yard
            fw = cam.matrix_world.to_3x3() @ Vector((0, 0, -1))
            up = cam.matrix_world.to_3x3() @ Vector((0, 1, 0))
            rt = cam.matrix_world.to_3x3() @ Vector((1, 0, 0))
            lua_disco = bpy.data.objects.new('lua_disco', bpy.data.meshes.new('lua_disco'))
            import bmesh
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=7.5); bm.to_mesh(lua_disco.data); bm.free()
            me_, be_ = material('M_LuaDisco', (0, 0, 0))
            be_.inputs['Emission Color'].default_value = (0.86, 0.92, 1.0, 1)
            be_.inputs['Emission Strength'].default_value = 2.2
            lua_disco.data.materials.append(me_)
            lua_disco.location = cam.location + (fw + up * 0.30 + rt * 0.28).normalized() * 160
            lua_disco.visible_shadow = False
            sc.collection.objects.link(lua_disco)
        p = os.path.join(REN, nome + '.png')
        sc.render.filepath = p
        bpy.ops.render.render(write_still=True)
        if lua_disco is not None:
            bpy.data.objects.remove(lua_disco, do_unlink=True)
        print('SAVED', p)


if mode in ('monge', 'monge_poses', 'flip'):
    sc = bc.reset_scene()
    night(sc, moon=3.0, world=(0.32, 0.34, 0.4), wstr=1.0, samples=int(os.environ.get('SAMPLES', 16)))
    fl = bpy.data.objects.new('floor', bpy.data.meshes.new('floor'))
    fl.data.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new('fm')
    try:
        m.use_nodes = True
    except Exception:
        pass
    next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (*srgb('#4a4f45'), 1)
    fl.data.materials.append(m)
    sc.collection.objects.link(fl)
    cam = camera(sc)
    sc.render.resolution_x, sc.render.resolution_y = 380, 470
    if mode == 'monge':
        arm = load_char('Monge')
        shots = [('Idle', 0, 0, 8, 'frente'), ('Idle', 0, 40, 12, '3/4'), ('Idle', 0, 180, 8, 'costas'), ('Idle', 0, 90, 8, 'lado'),
                 ('Idle', 0, 25, 52, 'câmera do jogo'), ('Walk', 7, 35, 14, 'andar'), ('Run', 4, 35, 14, 'correr')]
        out = 'monge_modelo.png'
        ortho, tgt = 2.25, (0, -0.15, 0.9)
    elif mode == 'monge_poses':
        arm = load_char('Monge')
        shots = [('Palm1', 3, 35, 14, 'palma 1: armar'), ('Palm1', 6, 35, 14, 'palma 1: golpe'), ('Palm2', 6, 35, 14, 'palma 2: golpe'),
                 ('Palm3', 7, 35, 14, 'palma dupla: recolher'), ('Palm3', 10, 35, 14, 'palma dupla: golpe'),
                 ('Flurry', 7, 35, 14, 'cem palmas'), ('Flurry', 9, 35, 14, 'cem palmas'), ('Flurry', 20, 90, 10, 'cem palmas: lado'),
                 ('Leap', 6, 35, 14, 'salto: agachar'), ('Leap', 10, 35, 14, 'salto: subir'), ('Leap', 16, 35, 14, 'salto: alto'),
                 ('Leap', 24, 35, 14, 'salto: palma no chão'), ('Golden', 9, 20, 10, 'dourado: prece'), ('Golden', 24, 20, 10, 'dourado: reunir'),
                 ('Golden', 30, 20, 10, 'dourado: explodir')]
        out = 'monge_poses.png'
        ortho, tgt = 2.5, (0, -0.2, 0.95)
    else:
        arm = load_char('Cowboy')
        shots = [('Dodge', f, 90, 6, f'quadro {f}') for f in (0, 3, 5, 7, 9, 11, 13, 15, 18, 22)]
        out = 'cowboy_mortal_frente.png'
        ortho, tgt = 3.2, (0, -0.4, 1.0)
    tiles, labels = [], []
    for clip, fr, az, el, lab in shots:
        set_action(arm, clip, fr)
        sc.frame_set(fr)
        aim(cam, tgt, az, el, 8, ortho=ortho)
        p = f'/tmp/mg_{clip}_{fr}_{az}.png'
        sc.render.filepath = p
        bpy.ops.render.render(write_still=True)
        tiles.append(Image.open(p).convert('RGB'))
        labels.append(lab)
    sheet(tiles, labels, 5, os.path.join(REN, out))
