"""Item kit in Blender: python3 itensbuild.py export | icons [names...] | portraits
export    -> out/itens/ItensKit.{glb,fbx,blend}, ItensPalette.png, ItensKit.json, ItensKit_web.json
icons     -> out/itens/icons/<name>.png (256 px, transparent, Synty-style 3/4 view) + out/itens/icons_sheet.png
             (os ícones listados em meshy/icones_meshy.json são das armas do Meshy: ver icones_meshy.py)
portraits [names] -> out/itens/icons/Retrato_<Nome>.png (bust portraits of the heroes, the skeleton, the goblins and the undead)"""
import sys, os, json, math, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector, Euler, Matrix
from PIL import Image, ImageDraw, ImageFont
import bl_common as bc
import ramp as RM
from charbuild import make_materials
import envbuild as EB
import itenskit as IK

OUT = os.path.join(bc.OUT, 'itens')
ICONS = os.path.join(OUT, 'icons')
os.makedirs(ICONS, exist_ok=True)


class BigRamp(RM.Ramp):
    """Same 4-shade ramp, on a 40 x 40 grid (400 colours: the set tones add their own)."""
    C, S, PR = 40, 640, 10

    def __init__(self, palette, flat=()):
        self.names = list(palette)
        self.hex = dict(palette)
        self.flat = set(flat)
        assert len(self.names) <= self.C * self.PR

    def uv(self, name, shade):
        k = self.names.index(name)
        r, c = divmod(k, self.PR)
        return ((c * 4 + shade + 0.5) / self.C, 1.0 - (r + 0.5) / self.C)

    def image(self):
        img = Image.new('RGB', (self.S, self.S), (255, 0, 255))
        px = img.load()
        cs = self.S // self.C
        for k, n in enumerate(self.names):
            r, c = divmod(k, self.PR)
            for j, col in enumerate(RM.shades(self.hex[n], n in self.flat)):
                rgb = tuple(int(round(v)) for v in col)
                for yy in range(r * cs, (r + 1) * cs):
                    for xx in range((c * 4 + j) * cs, (c * 4 + j + 1) * cs):
                        px[xx, yy] = rgb
        return img


def build_items(names=None):
    sc = bc.reset_scene()
    ramp = BigRamp(IK.IPAL, IK.IFLAT)
    png = ramp.write(os.path.join(OUT, 'ItensPalette.png'))
    mats = make_materials('Itens', png, IK.IGLOW)
    objs, cat = {}, {}
    for name, fn in IK.PIECES.items():
        if names and name not in names:
            continue
        B, meta = fn()
        obj, st, VW = EB.mesh_from(name, B, ramp, mats, IK.IGLOW)
        objs[name] = obj
        cat[name] = dict(st, **meta)
        print('ITEM', name, st['tris'], 'tris', st['size'])
    return sc, objs, cat, png


def export():
    sc, objs, cat, png = build_items()
    for img in bpy.data.images:
        if img.filepath and not img.packed_file:
            img.pack()
    kw = dict(export_format='GLB', use_selection=False, export_animations=False, export_yup=True, export_apply=False)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'ItensKit.glb'), **kw)
    # para o jogo web, dois arquivos: ItensKit (pets e montarias, baixa ao abrir) e SaqueKit (tudo que cai no chão:
    # agora só a bolsa de saque, fechada e aberta; baixa junto com o primeiro mapa de caça). Os itens viram só ícone.
    kw_web = dict(kw, use_selection=True)
    for nome, quais in (('ItensKit', [n for n in objs if n in IK.SEMPRE]),
                        ('SaqueKit', [n for n in objs if n in IK.SAQUE])):
        for n, o in objs.items():
            o.select_set(n in quais)
        web = f'/tmp/{nome}_web.glb'
        bpy.ops.export_scene.gltf(filepath=web, export_image_format='NONE', **kw_web)
        json.dump({'format': 'glb-base64', 'name': nome, 'glb': base64.b64encode(open(web, 'rb').read()).decode()},
                  open(os.path.join(OUT, f'{nome}_web.json'), 'w'))
        print('WEB', nome, len(quais), 'peças')
    for o in objs.values():
        o.select_set(False)
    bpy.ops.export_scene.fbx(filepath=os.path.join(OUT, 'ItensKit.fbx'), use_selection=False, object_types={'MESH'},
                             use_mesh_modifiers=False, mesh_smooth_type='FACE', path_mode='COPY', embed_textures=True,
                             axis_forward='-Z', axis_up='Y', apply_unit_scale=True, apply_scale_options='FBX_SCALE_ALL')
    for i, (name, o) in enumerate(objs.items()):
        o.location = ((i % 8) * 1.6, -(i // 8) * 1.6, 0)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'ItensKit.blend'))
    for f in os.listdir(OUT):
        if f.endswith('.blend1'):
            os.remove(os.path.join(OUT, f))
    json.dump(dict(pieces=cat), open(os.path.join(OUT, 'ItensKit.json'), 'w'), indent=1)
    print('EXPORT', len(cat), 'items', sum(c['tris'] for c in cat.values()), 'tris total')


def studio(sc, samples=40, size=256):
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = os.environ.get('DENOISE', '1') != '0'
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = size
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    w = bpy.data.worlds.new('studio')
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (*EB.srgb('#5a5f6e'), 1)
    bg.inputs['Strength'].default_value = 0.9
    lights = []
    for nm, energy, col, rot in (('key', 3.4, '#fff3e0', (40, 0, -38)), ('fill', 1.0, '#cfe0ff', (60, 0, 140)), ('rim', 2.6, '#d8e8ff', (-30, 0, 160))):
        L = bpy.data.objects.new(nm, bpy.data.lights.new(nm, 'SUN'))
        sc.collection.objects.link(L)
        L.data.energy = energy
        L.data.color = EB.srgb(col)
        L.data.angle = math.radians(8)
        L.rotation_euler = Euler([math.radians(a) for a in rot])
        lights.append(L)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'
    cam.data.clip_start, cam.data.clip_end = 0.01, 100
    return cam


AZ, EL = -32, 26
AX = {'X': Vector((1, 0, 0)), '-X': Vector((-1, 0, 0)), 'Y': Vector((0, 1, 0)), '-Y': Vector((0, -1, 0)),
      'Z': Vector((0, 0, 1)), '-Z': Vector((0, 0, -1))}


def cam_basis(az=AZ, el=EL):
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    rot = (-d).to_track_quat('-Z', 'Y')
    return d, rot @ Vector((1, 0, 0)), rot @ Vector((0, 1, 0))


def orient(obj, ic):
    """Icon pose: local axis ic['r'] to screen right, ic['u'] to screen up, then spin (depth) and tilt (in plane)."""
    if 'r' not in ic:
        obj.rotation_euler = Euler([math.radians(v) for v in ic.get('rot', (0, 0, 0))], 'XYZ')
        return
    D, R, U = cam_basis()
    rl, ul = AX[ic['r']], AX[ic['u']]
    Ml = Matrix((rl, ul, rl.cross(ul))).transposed()
    Mw = Matrix((R, U, D)).transposed()
    M = Matrix.Rotation(math.radians(ic.get('tilt', 0)), 3, D) @ Matrix.Rotation(math.radians(ic.get('spin', 0)), 3, U) @ Mw @ Ml.inverted()
    obj.rotation_euler = M.to_euler('XYZ')


def frame(cam, obj, az=AZ, el=EL, pad=1.12, zoom=1.0):
    bpy.context.view_layer.update()
    pts = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    if obj.type == 'MESH' and len(obj.data.vertices) < 20000:
        pts = [obj.matrix_world @ v.co for v in obj.data.vertices]
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    rot = (-d).to_track_quat('-Z', 'Y')
    right, up = rot @ Vector((1, 0, 0)), rot @ Vector((0, 1, 0))
    xs, ys = [p.dot(right) for p in pts], [p.dot(up) for p in pts]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    ctr = sum(pts, Vector()) / len(pts)
    depth = ctr.dot(-d)
    centre = right * cx + up * cy - d * depth
    cam.location = centre + d * 20
    cam.rotation_euler = rot.to_euler()
    cam.data.ortho_scale = max(max(xs) - min(xs), max(ys) - min(ys)) * pad / zoom


def glow_boost(k=3.0, flat=False):
    """Glow materials (strength 1 from make_materials): stronger; flat=True keeps their exact colour in a lit studio
    (no diffuse on top of the emission, which would wash them out to white)."""
    for m in bpy.data.materials:
        if not m.node_tree:
            continue
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED' and 'Emission Strength' in n.inputs and n.inputs['Emission Strength'].default_value >= 0.99:
                col = n.inputs.get('Emission Color') or n.inputs.get('Emission')
                if col is not None and sum(col.default_value[:3]) > 0.05:
                    n.inputs['Emission Strength'].default_value = k
                    if flat:
                        n.inputs['Base Color'].default_value = (0, 0, 0, 1)


def icons(names=None):
    # os ícones das armas vêm dos modelos do Meshy (icones_meshy.py): só são refeitos do kit se pedidos pelo nome
    lista = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'meshy', 'icones_meshy.json')
    do_meshy = set(json.load(open(lista))) if os.path.exists(lista) and not names else set()
    sc, objs, cat, png = build_items(names)
    objs = {n: o for n, o in objs.items() if n not in do_meshy}
    glow_boost(1.0, flat=True)
    cam = studio(sc, samples=int(os.environ.get('SAMPLES', 40)))
    for o in objs.values():
        o.hide_render = True
    for name, o in objs.items():
        o.hide_render = False
        ic = cat[name].get('icon', {})
        orient(o, ic)
        frame(cam, o, zoom=ic.get('zoom', 1.0))
        sc.render.filepath = os.path.join(ICONS, name + '.png')
        bpy.ops.render.render(write_still=True)
        o.hide_render = True
        print('ICON', name)
    contact([n for n in objs], os.path.join(OUT, 'icons_sheet.png'))


def contact(names, out, cols=8, t=160):
    rows = (len(names) + cols - 1) // cols
    im = Image.new('RGB', (cols * t, rows * (t + 22)), (28, 32, 38))
    d = ImageDraw.Draw(im)
    try:
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
    except Exception:
        f = ImageFont.load_default()
    for i, n in enumerate(names):
        p = os.path.join(ICONS, n + '.png')
        if not os.path.exists(p):
            continue
        ic = Image.open(p).convert('RGBA').resize((t - 12, t - 12), Image.LANCZOS)
        x, y = (i % cols) * t, (i // cols) * (t + 22)
        d.rounded_rectangle((x + 4, y + 4, x + t - 4, y + t - 4), 12, fill=(44, 50, 60))
        im.paste(ic, (x + 6, y + 6), ic)
        d.text((x + 6, y + t + 3), n.replace('SM_', '').replace('_01', ''), fill=(220, 220, 220), font=f)
    im.save(out)
    print('SHEET', out, im.size)


# enquadramento de cada retrato: giro da câmera (graus), altura do alvo acima da cabeça e distância; nos heróis do Meshy
# um quarto número opcional limita a altura (acima do osso da cabeça) dos vértices usados para centrar (o chapéu do Mago)
QUADRO = {'Mago': (32, 0.17, 1.65, 0.26), 'Cowboy': (-22, 0.11, 1.5), 'Monge': (-24, 0.10, 1.38), 'Esqueleto': (18, 0.0, 1.12),
          'Guerreiro': (-22, 0.15, 1.62), 'Arqueira': (24, 0.09, 1.42), 'Druida': (28, 0.2, 1.9), 'Ninja': (-24, 0.1, 1.45),
          'Goblin': (20, 0.13, 1.7), 'GoblinFacas': (-20, 0.13, 1.7), 'GoblinBruto': (18, 0.12, 1.85),
          'Zumbi': (20, 0.03, 1.3), 'Carnical': (-20, 0.09, 1.32), 'Necromante': (18, 0.1, 1.5),
          'Vampiro': (-20, 0.1, 1.45)}
# ajustes de um retrato: altura (graus) e força da luz da frente e altura da câmera; a aba larga do chapéu do Mago do
# Meshy cobre o rosto, então a luz e a câmera descem
RETRATO_EXTRA = {'Mago': {'luz': 4, 'forca': 3.6, 'el': -3}}


def portraits(names=None):
    sc = bc.reset_scene()
    cam = studio(sc, samples=int(os.environ.get('SAMPLES', 48)), size=256)
    fr = bpy.data.objects.new('front', bpy.data.lights.new('front', 'SUN'))
    sc.collection.objects.link(fr)
    fr.data.energy = 2.6
    fr.rotation_euler = Euler((math.radians(70), 0, math.radians(-15)))
    cam.data.type = 'PERSP'
    cam.data.lens = 85
    EL = os.path.join(bc.OUT, 'elenco')
    for name in names or ('Mago', 'Cowboy', 'Monge', 'Esqueleto'):
        frame_, (az, sobe, dist), teto = 0, QUADRO[name][:3], (QUADRO[name][3:] or (9.0,))[0]
        ex = RETRATO_EXTRA.get(name, {})
        fr.rotation_euler = Euler((math.radians(90 - ex.get('luz', 20)), 0, math.radians(-15)))
        for o in list(bpy.data.objects):
            if o.name not in ('cam', 'key', 'fill', 'rim', 'front'):
                bpy.data.objects.remove(o, do_unlink=True)
        with bpy.data.libraries.load(os.path.join(EL, name, f'{name}.blend'), link=False) as (src, dst):
            dst.objects = [n for n in src.objects]
        arm = None
        for o in dst.objects:
            sc.collection.objects.link(o)
            if o.type == 'ARMATURE':
                arm = o
        ad = arm.animation_data
        act = None
        for tr in ad.nla_tracks:
            tr.mute = True
            for st in tr.strips:
                if st.action and st.action.name.split('.')[0] == 'Idle':
                    act = st.action
        ad.action = act
        if hasattr(ad, 'action_slot') and act and len(act.slots):
            ad.action_slot = act.slots[0]
        sc.frame_set(frame_)
        bpy.context.view_layer.update()
        hb = arm.pose.bones['Head']
        head = arm.matrix_world @ hb.head
        tgt = head + Vector((0, -0.01, sobe))
        meshy = json.load(open(os.path.join(EL, name, f'{name}.json'))).get('meshy')
        if name == 'Esqueleto' or meshy:
            # o crânio é grande e fica à frente do osso da cabeça (e nos heróis do Meshy a cabeça não fica em cima do
            # osso): centra na própria cabeça (vértices acima do pescoço, perto do osso)
            dg = bpy.context.evaluated_depsgraph_get()
            pts = []
            r = 0.15 if meshy else 0.3
            for o in sc.objects:
                if o.type != 'MESH':
                    continue
                me = o.evaluated_get(dg).to_mesh()
                for v in me.vertices:
                    w = o.matrix_world @ v.co
                    if head.z + 0.03 < w.z < head.z + teto and abs(w.x - head.x) < r and abs(w.y - head.y) < r:
                        pts.append(w)
                o.evaluated_get(dg).to_mesh_clear()
            lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
            hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
            tgt = (lo + hi) / 2 + Vector((0, 0, -0.06 if not meshy else -0.03))
            fr.data.energy = 1.7 if not meshy else 2.6
        else:
            fr.data.energy = 2.6
        fr.data.energy = ex.get('forca', fr.data.energy)
        a, e = math.radians(az), math.radians(ex.get('el', 6))
        d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
        cam.location = tgt + d * dist
        cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        glow_boost(2.5)
        sc.render.filepath = os.path.join(ICONS, f'Retrato_{name}.png')
        bpy.ops.render.render(write_still=True)
        print('PORTRAIT', name)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    mode, rest = args[0], args[1:]
    if mode == 'export':
        export()
    elif mode == 'icons':
        icons(rest or None)
    elif mode == 'portraits':
        portraits(rest or None)
