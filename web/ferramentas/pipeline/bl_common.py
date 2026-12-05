"""Blender helpers: palette texture, material, skinned mesh, armature."""
import os
import bpy
import numpy as np
from mathutils import Vector, Quaternion, Matrix
from PIL import Image

from characters import PALETTE, skeleton

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'out')
os.makedirs(OUT, exist_ok=True)
CELLS = 16
TEX_SIZE = 256


def hex2rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def palette_uvs():
    uv = {}
    for k, name in enumerate(PALETTE.keys()):
        r, c = divmod(k, CELLS)
        uv[name] = ((c + 0.5) / CELLS, 1.0 - (r + 0.5) / CELLS)
    return uv


def write_palette_png(path=None):
    path = path or os.path.join(OUT, 'PolyPalette.png')
    cs = TEX_SIZE // CELLS
    img = Image.new('RGB', (TEX_SIZE, TEX_SIZE), (255, 0, 255))
    px = img.load()
    for k, name in enumerate(PALETTE.keys()):
        r, c = divmod(k, CELLS)
        col = hex2rgb(PALETTE[name])
        for y in range(r * cs, (r + 1) * cs):
            for x in range(c * cs, (c + 1) * cs):
                px[x, y] = col
    img.save(path)
    return path


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = 30
    sc.unit_settings.system = 'METRIC'
    sc.unit_settings.scale_length = 1.0
    return sc


def make_material(png_path, name='M_PolyPalette'):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    try:
        mat.use_nodes = True
    except Exception:
        pass
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tex = nt.nodes.new('ShaderNodeTexImage')
    img = bpy.data.images.load(png_path, check_existing=True)
    img.name = os.path.basename(png_path)
    tex.image = img
    tex.interpolation = 'Closest'
    tex.location = (-400, 200)
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.82
    for key in ('Specular IOR Level', 'Specular'):
        if key in bsdf.inputs:
            bsdf.inputs[key].default_value = 0.25
            break
    return mat


def make_mesh_object(name, builder, mat):
    V, F, C, W, P = builder.finalize()
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in V], [], F)
    uvs = palette_uvs()
    uvl = me.uv_layers.new(name='UVMap')
    flat = np.zeros(len(me.loops) * 2, dtype=np.float32)
    for poly in me.polygons:
        u, v = uvs[C[poly.index]]
        for li in poly.loop_indices:
            flat[li * 2] = u
            flat[li * 2 + 1] = v
    uvl.data.foreach_set('uv', flat)
    me.polygons.foreach_set('use_smooth', [False] * len(me.polygons))
    me.materials.append(mat)
    bad = me.validate(verbose=False)
    me.update()
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    groups = {}
    for vi, w in enumerate(W):
        for bname, val in w.items():
            g = groups.get(bname)
            if g is None:
                g = groups[bname] = obj.vertex_groups.new(name=bname)
            g.add([vi], float(val), 'REPLACE')
    return obj, dict(verts=len(V), faces=len(F), tris=sum(len(f) - 2 for f in F), validate_changed=bad)


def make_armature(S, name='Armature'):
    arm = bpy.data.armatures.new(name)
    ao = bpy.data.objects.new(name, arm)
    bpy.context.scene.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao
    ao.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for bname, h, t, parent in skeleton(S):
        eb = arm.edit_bones.new(bname)
        eb.head = Vector(h)
        eb.tail = Vector(t)
        eb.roll = 0.0
        if parent:
            eb.parent = arm.edit_bones[parent]
            eb.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in ao.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    arm.display_type = 'STICK'
    return ao


def bind(mesh_obj, arm_obj):
    mesh_obj.parent = arm_obj
    mod = mesh_obj.modifiers.new('Armature', 'ARMATURE')
    mod.object = arm_obj
    return mod


def apply_pose(ao, rot, loc=None):
    """rot: bone -> Quaternion expressed in armature (world) axes relative to the rest pose."""
    loc = loc or {}
    for pb in ao.pose.bones:
        Bq = pb.bone.matrix_local.to_quaternion()
        q = rot.get(pb.name)
        pb.rotation_quaternion = (Bq.inverted() @ q @ Bq) if q is not None else Quaternion()
        l = loc.get(pb.name)
        pb.location = (Bq.inverted() @ Vector(l)) if l is not None else Vector((0, 0, 0))
