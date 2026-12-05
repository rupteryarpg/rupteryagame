"""Build the horror cemetery kit in Blender (bpy as a Python module).
python3 envbuild.py export            -> out/cemiterio/CemiterioKit.{glb,fbx,blend}, palette, catalog json, web json
python3 envbuild.py sheet [names...]  -> out/cemiterio/renders/kit_sheet*.png (Cycles contact sheet)"""
import sys, os, json, math, time, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector, Euler, Matrix, Quaternion
from PIL import Image, ImageDraw, ImageFont
import bl_common as bc
from ramp import Ramp
import envkit as K
from charbuild import make_materials

OUT = os.path.join(bc.OUT, 'cemiterio')
REN = os.path.join(OUT, 'renders')
os.makedirs(REN, exist_ok=True)


def mesh_from(name, B, ramp, mats, glow):
    V, F, C, W, P = B.finalize()
    uvs = ramp.face_uvs(V, F, C)
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in V], [], F)
    uvl = me.uv_layers.new(name='UVMap')
    flat = np.zeros(len(me.loops) * 2, dtype=np.float32)
    for poly in me.polygons:
        u, v = uvs[poly.index]
        for li in poly.loop_indices:
            flat[li * 2], flat[li * 2 + 1] = u, v
    uvl.data.foreach_set('uv', flat)
    me.polygons.foreach_set('use_smooth', [False] * len(me.polygons))
    for m in mats:
        me.materials.append(m)
    gl = list(glow)
    me.polygons.foreach_set('material_index', [1 + gl.index(c) if c in gl else 0 for c in C])
    me.validate(verbose=False)
    me.update()
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    tris = sum(len(f) - 2 for f in F)
    lo, hi = np.min(V, 0), np.max(V, 0)
    return obj, dict(tris=tris, verts=len(V), size=[round(float(x), 3) for x in hi - lo],
                     min=[round(float(x), 3) for x in lo], max=[round(float(x), 3) for x in hi]), (V, W)


def build_all(names=None):
    sc = bc.reset_scene()
    ramp = Ramp(K.KPAL, K.KFLAT)
    png = ramp.write(os.path.join(OUT, 'CemiterioPalette.png'))
    mats = make_materials('Cemiterio', png, K.KGLOW)
    objs, cat = {}, {}
    for name, fn in K.PIECES.items():
        if names and name not in names:
            continue
        t0 = time.time()
        B, meta = fn()
        obj, st, VW = mesh_from(name, B, ramp, mats, K.KGLOW)
        if meta.get('bones'):
            obj = rig_piece(obj, VW, meta)
        objs[name] = obj
        cat[name] = dict(st, **{k: v for k, v in meta.items() if k not in ('bones', 'anim', 'root')})
        if meta.get('anim'):
            cat[name]['clips'] = {a['name']: dict(seconds=round(a['frames'] / 30, 3), **a.get('events', {})) for a in meta['anim']}
        print('PIECE', name, st['tris'], 'tris', st['size'], '%.2fs' % (time.time() - t0))
    return sc, objs, cat, png


def rig_piece(obj, VW, meta):
    """Animated piece: armature with one rigid bone per moving part; actions baked from meta['anim']."""
    V, W = VW
    name = obj.name
    obj.name = name + '_Mesh'
    obj.data.name = name + '_Mesh'
    arm = bpy.data.armatures.new(name + '_Rig')
    ao = bpy.data.objects.new(name, arm)
    bpy.context.scene.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao
    bpy.ops.object.mode_set(mode='EDIT')
    root = arm.edit_bones.new(meta.get('root', 'Root'))
    root.head, root.tail = Vector((0, 0, 0)), Vector((0, 0, 0.3))
    for bname, head in meta['bones'].items():
        eb = arm.edit_bones.new(bname)
        eb.head = Vector(head)
        eb.tail = Vector(head) + Vector((0, 0, 0.2))
        eb.parent = root
        eb.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in ao.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    groups = {}
    for vi, w in enumerate(W):
        for bname, val in w.items():
            g = groups.get(bname) or obj.vertex_groups.new(name=bname)
            groups[bname] = g
            g.add([vi], float(val), 'REPLACE')
    obj.parent = ao
    mod = obj.modifiers.new('Armature', 'ARMATURE')
    mod.object = ao
    heads = {b: np.array(h, float) for b, h in meta['bones'].items()}
    ad = ao.animation_data_create()
    for clip in meta['anim']:
        act = bpy.data.actions.new(name + '_' + clip['name'])
        act.use_fake_user = True
        ad.action = act
        prev = {}
        for f in range(clip['frames'] + 1):
            tt = f / 30.0
            for bname in heads:
                loc, quat = clip['fn'](bname, tt)
                pb = ao.pose.bones[bname]
                pb.location = Vector(loc)
                q = Quaternion(quat)
                if bname in prev and prev[bname].dot(q) < 0:
                    q.negate()
                prev[bname] = q
                pb.rotation_quaternion = q
                pb.keyframe_insert('location', frame=f, group=bname)
                pb.keyframe_insert('rotation_quaternion', frame=f, group=bname)
        act.use_frame_range = True
        act.frame_start, act.frame_end = 0, clip['frames']
        tr = ad.nla_tracks.new()
        tr.name = act.name
        stp = tr.strips.new(act.name, 0, act)
        if hasattr(stp, 'action_slot') and stp.action_slot is None and len(act.slots):
            stp.action_slot = act.slots[0]
    ad.action = None
    for pb in ao.pose.bones:
        pb.location = (0, 0, 0)
        pb.rotation_quaternion = Quaternion()
    return ao


def export(names=None):
    sc, objs, cat, png = build_all(names)
    for img in bpy.data.images:
        if img.filepath and not img.packed_file:
            img.pack()
    kw = dict(export_format='GLB', use_selection=False, export_animations=True, export_animation_mode='ACTIONS',
              export_force_sampling=True, export_def_bones=False, export_skins=True, export_yup=True, export_apply=False,
              export_anim_slide_to_zero=True, export_optimize_animation_size=False)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'CemiterioKit.glb'), **kw)
    web = '/tmp/CemiterioKit_web.glb'
    bpy.ops.export_scene.gltf(filepath=web, export_image_format='NONE', **kw)
    json.dump({'format': 'glb-base64', 'name': 'CemiterioKit', 'glb': base64.b64encode(open(web, 'rb').read()).decode()},
              open(os.path.join(OUT, 'CemiterioKit_web.json'), 'w'))
    bpy.ops.export_scene.fbx(
        filepath=os.path.join(OUT, 'CemiterioKit.fbx'), use_selection=False, object_types={'ARMATURE', 'MESH', 'EMPTY'},
        use_mesh_modifiers=False, mesh_smooth_type='FACE', add_leaf_bones=False, primary_bone_axis='Y', secondary_bone_axis='X',
        use_armature_deform_only=True, armature_nodetype='NULL', bake_anim=True, bake_anim_use_all_bones=True,
        bake_anim_use_nla_strips=True, bake_anim_use_all_actions=False, bake_anim_force_startend_keying=True, bake_anim_step=1.0,
        bake_anim_simplify_factor=0.0, path_mode='COPY', embed_textures=True, axis_forward='-Z', axis_up='Y', apply_unit_scale=True,
        apply_scale_options='FBX_SCALE_ALL')
    # browsing layout in the .blend: a grid by family
    for i, (name, o) in enumerate(objs.items()):
        o.location = ((i % 8) * 5.0, -(i // 8) * 5.0, 0)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'CemiterioKit.blend'))
    for f in os.listdir(OUT):
        if f.endswith('.blend1'):
            os.remove(os.path.join(OUT, f))
    json.dump(dict(tile_m=K.TILE, pieces=cat), open(os.path.join(OUT, 'CemiterioKit.json'), 'w'), indent=1)
    print('EXPORT', len(cat), 'pieces', sum(c['tris'] for c in cat.values()), 'tris total')


# ------------------------------------------------------------------ contact sheet (Cycles)
def srgb(h):
    r, g, b = bc.hex2rgb(h)
    f = lambda c: ((c / 255 + 0.055) / 1.055) ** 2.4 if c / 255 > 0.04045 else c / 255 / 12.92
    return (f(r), f(g), f(b))


def sheet(names=None, tile=300, cols=6, samples=14, tag=""):
    sc, objs, cat, png = build_all(names)
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        pass
    sc.render.resolution_x = sc.render.resolution_y = tile
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w')
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (*srgb('#3a3a3f'), 1)
    bg.inputs['Strength'].default_value = 1.0
    s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sc.collection.objects.link(s)
    s.data.energy = 3.2
    s.data.angle = math.radians(6)
    s.rotation_euler = Euler((math.radians(42), 0, math.radians(-38)))
    floor = bpy.data.objects.new('floor', bpy.data.meshes.new('floor'))
    floor.data.from_pydata([(-40, -40, 0.0), (40, -40, 0.0), (40, 40, 0.0), (-40, 40, 0.0)], [], [(0, 1, 2, 3)])
    fm = bpy.data.materials.new('fm')
    try:
        fm.use_nodes = True
    except Exception:
        pass
    fb = next(n for n in fm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    fb.inputs['Base Color'].default_value = (*srgb('#2e2e33'), 1)
    floor.data.materials.append(fm)
    sc.collection.objects.link(floor)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'
    tiles, labels = [], []
    for name, o in objs.items():
        for other in objs.values():
            other.hide_render = other is not o
            for ch in other.children:
                ch.hide_render = other is not o
        c = cat[name]
        lo, hi = np.array(c['min']), np.array(c['max'])
        floor.location.z = min(-0.003, lo[2] - 0.002)
        ctr = (lo + hi) / 2
        ext = float(np.linalg.norm(hi - lo))
        az, el = math.radians(-35), math.radians(38)
        d = np.array([math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)])
        cam.location = Vector(ctr + d * (ext + 6))
        cam.rotation_euler = (Vector(-d)).to_track_quat('-Z', 'Y').to_euler()
        cam.data.ortho_scale = max(0.9, ext * 0.98)
        cam.data.clip_end = 200
        path = f'/tmp/kit_{name}.png'
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        tiles.append(Image.open(path).convert('RGB'))
        labels.append(name.replace('SM_', ''))
    rows = (len(tiles) + cols - 1) // cols
    W, H = cols * tile, rows * (tile + 30)
    im = Image.new('RGB', (W, H), (30, 30, 34))
    dr = ImageDraw.Draw(im)
    try:
        fnt = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
    except Exception:
        fnt = ImageFont.load_default()
    for i, (t, l) in enumerate(zip(tiles, labels)):
        x, y = (i % cols) * tile, (i // cols) * (tile + 30)
        im.paste(t, (x, y))
        dr.text((x + 8, y + tile + 7), f"{l}  ·  {cat[list(objs)[i]]['tris']} tris", fill=(220, 220, 220), font=fnt)
    out = os.path.join(REN, f'kit_sheet{tag}.png')
    im.save(out)
    print('SHEET', out, im.size)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    mode, rest = args[0], args[1:]
    tag = ''
    if rest and rest[0].startswith('tag='):
        tag, rest = rest[0][4:], rest[1:]
    if mode == 'export':
        export(rest or None)
    elif mode == 'sheet':
        big = os.environ.get('TILE')
        sheet(rest or None, tag=tag, tile=int(big) if big else 300, cols=int(os.environ.get('COLS', '6')))
    elif mode == 'anim':
        pass


def anim_frames(names, times, tile=360, samples=12):
    """Render animated pieces at given times (s) to check the 'Open' clips."""
    sc, objs, cat, png = build_all(names)
    sheet_setup(sc, tile, samples)
    tiles, labels = [], []
    cam = sc.camera
    for name in names:
        ao = objs[name]
        for other in objs.values():
            vis = other is ao
            other.hide_render = not vis
            for ch in other.children:
                ch.hide_render = not vis
        ad = ao.animation_data
        act = bpy.data.actions[name + '_Open']
        ad.action = act
        if hasattr(ad, 'action_slot') and len(act.slots):
            ad.action_slot = act.slots[0]
        for tr in ad.nla_tracks:
            tr.mute = True
        for t in times:
            sc.frame_set(int(round(t * 30)))
            aim_cam(cam, np.array([0.0, 0.0, 0.2]), 3.4)
            sc.render.filepath = f'/tmp/anim_{name}_{t}.png'
            bpy.ops.render.render(write_still=True)
            tiles.append(Image.open(sc.render.filepath).convert('RGB'))
            labels.append(f'{name.replace("SM_Env_", "")} t={t:.2f}s')
    cols = len(times)
    rows = len(tiles) // cols
    im = Image.new('RGB', (cols * tile, rows * (tile + 26)), (30, 30, 34))
    dr = ImageDraw.Draw(im)
    for i, (t, l) in enumerate(zip(tiles, labels)):
        x, y = (i % cols) * tile, (i // cols) * (tile + 26)
        im.paste(t, (x, y))
        dr.text((x + 6, y + tile + 5), l, fill=(220, 220, 220))
    out = os.path.join(REN, 'kit_anim_check.png')
    im.save(out)
    print('ANIM', out)


def aim_cam(cam, ctr, ext, az=-35, el=42):
    az, el = math.radians(az), math.radians(el)
    d = np.array([math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)])
    cam.location = Vector(ctr + d * (ext + 6))
    cam.rotation_euler = (Vector(-d)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.ortho_scale = ext


def sheet_setup(sc, tile, samples):
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x = sc.render.resolution_y = tile
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w')
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (*srgb('#3a3a3f'), 1)
    s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sc.collection.objects.link(s)
    s.data.energy = 3.2
    s.rotation_euler = Euler((math.radians(42), 0, math.radians(-38)))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'
    cam.data.clip_end = 200


if __name__ == '__main__' and sys.argv[-1] == 'anim':
    anim_frames(['SM_Env_Grave_Rise_Dirt_01', 'SM_Env_Grave_Rise_Tomb_01'], [0.0, 0.7, 0.95, 1.1, 1.35, 2.0])
