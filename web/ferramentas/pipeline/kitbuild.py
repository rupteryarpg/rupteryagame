"""Monta qualquer kit de cenário no Blender (bpy como módulo), do mesmo jeito que envbuild.py faz com o cemitério.
python3 kitbuild.py <modulo> export            -> out/<DIR>/<NAME>.{glb,blend}, paleta, catálogo json e json para a web
python3 kitbuild.py <modulo> sheet [nomes...]  -> out/<DIR>/renders/kit_sheet*.png (folha de contato em Cycles)
<modulo> é um arquivo como cidadekit.py, com NAME, DIR, PAL, FLAT, GLOW e PIECES."""
import sys, os, json, math, time, base64, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector, Euler
from PIL import Image, ImageDraw, ImageFont
import bl_common as bc
from ramp import Ramp
from charbuild import make_materials
import envbuild as EB

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
K = importlib.import_module(args[0])
OUT = os.path.join(bc.OUT, K.DIR)
REN = os.path.join(OUT, 'renders')
os.makedirs(REN, exist_ok=True)


def build_all(names=None):
    sc = bc.reset_scene()
    ramp = Ramp(K.PAL, K.FLAT)
    png = ramp.write(os.path.join(OUT, K.NAME.replace('Kit', '') + 'Palette.png'))
    mats = make_materials(K.NAME.replace('Kit', ''), png, K.GLOW)
    objs, cat = {}, {}
    for name, fn in K.PIECES.items():
        if names and name not in names:
            continue
        t0 = time.time()
        B, meta = fn()
        obj, st, VW = EB.mesh_from(name, B, ramp, mats, K.GLOW)
        if meta.get('bones'):
            obj = EB.rig_piece(obj, VW, meta)
        objs[name] = obj
        cat[name] = dict(st, **{k: v for k, v in meta.items() if k not in ('bones', 'anim', 'root')})
        if meta.get('anim'):
            cat[name]['clips'] = {a['name']: dict(seconds=round(a['frames'] / 30, 3), **a.get('events', {})) for a in meta['anim']}
        print('PIECE', name, st['tris'], 'tris', st['size'], '%.2fs' % (time.time() - t0))
    return sc, objs, cat, png


def export(names=None):
    sc, objs, cat, png = build_all(names)
    for img in bpy.data.images:
        if img.filepath and not img.packed_file:
            img.pack()
    kw = dict(export_format='GLB', use_selection=False, export_animations=True, export_animation_mode='ACTIONS',
              export_force_sampling=True, export_def_bones=False, export_skins=True, export_yup=True, export_apply=False,
              export_anim_slide_to_zero=True, export_optimize_animation_size=False)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, K.NAME + '.glb'), **kw)
    web = f'/tmp/{K.NAME}_web.glb'
    bpy.ops.export_scene.gltf(filepath=web, export_image_format='NONE', **kw)
    json.dump({'format': 'glb-base64', 'name': K.NAME, 'glb': base64.b64encode(open(web, 'rb').read()).decode()},
              open(os.path.join(OUT, K.NAME + '_web.json'), 'w'))
    for i, (name, o) in enumerate(objs.items()):
        o.location = ((i % 8) * 8.0, -(i // 8) * 8.0, 0)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, K.NAME + '.blend'))
    for f in os.listdir(OUT):
        if f.endswith('.blend1'):
            os.remove(os.path.join(OUT, f))
    json.dump(dict(tile_m=2.0, pieces=cat), open(os.path.join(OUT, K.NAME + '.json'), 'w'), indent=1)
    print('EXPORT', len(cat), 'pieces', sum(c['tris'] for c in cat.values()), 'tris total')


def sheet(names=None, tile=300, cols=6, samples=14, tag=''):
    sc, objs, cat, png = build_all(names)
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
    bg.inputs['Color'].default_value = (*EB.srgb('#46464c'), 1)
    bg.inputs['Strength'].default_value = 1.0
    s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sc.collection.objects.link(s)
    s.data.energy = 3.4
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
    fb.inputs['Base Color'].default_value = (*EB.srgb('#38383d'), 1)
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
    mode, rest = args[1], args[2:]
    tag = ''
    if rest and rest[0].startswith('tag='):
        tag, rest = rest[0][4:], rest[1:]
    if mode == 'export':
        export(rest or None)
    elif mode == 'sheet':
        big = os.environ.get('TILE')
        sheet(rest or None, tag=tag, tile=int(big) if big else 300, cols=int(os.environ.get('COLS', '6')),
              samples=int(os.environ.get('SAMPLES', '14')))
