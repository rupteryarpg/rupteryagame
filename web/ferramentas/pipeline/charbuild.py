"""Generic build for the top-down Synty-style cast: python charbuild.py <Name> [--quick]
Each character module exposes: NAME, S, PAL, FLAT, GLOW (dict colour->material name & rgb), build() -> (B, info with
'sockets': {name: (bone, xyz)}), BODY (pose class instance factory), CLIPS, EVENTS."""
import sys, os, json, time, base64, importlib, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Quaternion, Matrix, Vector
import bl_common as bc
from characters import skeleton
from ramp import Ramp

REG = {'Mago': 'char_mago', 'Cowboy': 'char_cowboy', 'Goblin': 'char_goblin', 'GoblinBruto': 'char_goblin',
       'GoblinFacas': 'char_goblin', 'Esqueleto': 'char_esqueleto', 'Monge': 'char_monge',
       'Guerreiro': 'char_guerreiro', 'Arqueira': 'char_arqueira', 'Druida': 'char_druida',
       'Ninja': 'char_ninja', 'Zumbi': 'char_mortos', 'Carnical': 'char_mortos', 'Necromante': 'char_mortos',
       'Vampiro': 'char_mortos'}


def load_module(name):
    mod = importlib.import_module(REG[name])
    return mod.get(name) if hasattr(mod, 'get') else mod


def make_materials(name, png_path, glow):
    mats = []
    m = bpy.data.materials.new('M_' + name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tex = nt.nodes.new('ShaderNodeTexImage')
    img = bpy.data.images.load(png_path, check_existing=True)
    img.name = os.path.basename(png_path)
    tex.image = img
    tex.interpolation = 'Closest'
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.8
    for key in ('Specular IOR Level', 'Specular'):
        if key in bsdf.inputs:
            bsdf.inputs[key].default_value = 0.2
            break
    mats.append(m)
    for colname, spec in glow.items():
        mname, rgb = spec[:2]
        forca = spec[2] if len(spec) > 2 else 1.0     # 0: material separado sem brilho (o jogo troca pelo nome)
        g = bpy.data.materials.new(mname)
        try:
            g.use_nodes = True
        except Exception:
            pass
        b = next(n for n in g.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Base Color'].default_value = (*rgb, 1)
        b.inputs['Roughness'].default_value = 0.35
        for key in ('Emission Color', 'Emission'):
            if key in b.inputs:
                b.inputs[key].default_value = (*rgb, 1)
                break
        if 'Emission Strength' in b.inputs:
            b.inputs['Emission Strength'].default_value = forca
        mats.append(g)
    return mats


def make_mesh(name, B, ramp, mats, glow):
    V, F, C, W, P = B.finalize()
    uvs = ramp.face_uvs(V, F, C)
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in V], [], F)
    uvl = me.uv_layers.new(name='UVMap')
    flat = np.zeros(len(me.loops) * 2, dtype=np.float32)
    for poly in me.polygons:
        u, v = uvs[poly.index]
        for li in poly.loop_indices:
            flat[li * 2] = u
            flat[li * 2 + 1] = v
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
    groups = {}
    for vi, w in enumerate(W):
        for bname, val in w.items():
            g = groups.get(bname) or obj.vertex_groups.new(name=bname)
            groups[bname] = g
            g.add([vi], float(val), 'REPLACE')
    parts = {}
    for f, p in zip(F, P):
        parts[p] = parts.get(p, 0) + len(f) - 2
    return obj, dict(verts=len(V), tris=sum(len(f) - 2 for f in F), parts=parts, height=float(max(v[2] for v in V)), V=V, W=W)


def add_extra_bones(ao, extra):
    if not extra:
        return
    bpy.context.view_layer.objects.active = ao
    bpy.ops.object.mode_set(mode='EDIT')
    arm = ao.data
    for bname, h, t, parent in extra:
        eb = arm.edit_bones.new(bname)
        eb.head, eb.tail, eb.roll = Vector(h), Vector(t), 0.0
        eb.parent = arm.edit_bones[parent]
        eb.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in ao.pose.bones:
        pb.rotation_mode = 'QUATERNION'


def ground_report(body, fn, frames):
    """Lowest skinned vertex per frame (m): negative = through the floor, positive = off the floor."""
    zb, zi = [], []
    for f in range(frames + 1):
        rot, loc = fn(body, f / frames)
        sk = body.skin(rot, loc)[:, 2]
        zb.append(float(sk[body.body_mask].min()))
        if (~body.body_mask).any():
            zi.append(float(sk[~body.body_mask].min()))
    return zb, zi


def bake_clip(ao, body, name, fn, frames, loop, extra_names=()):
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    if ao.animation_data is None:
        ao.animation_data_create()
    ao.animation_data.action = act
    prev = {}
    for f in range(frames + 1):
        rot, loc = fn(body, f / frames)
        bc.apply_pose(ao, rot, loc)
        for pb in ao.pose.bones:
            q = pb.rotation_quaternion.copy()
            if pb.name in prev and prev[pb.name].dot(q) < 0:
                q.negate()
                pb.rotation_quaternion = q
            prev[pb.name] = q
            pb.keyframe_insert('rotation_quaternion', frame=f, group=pb.name)
        for bn in ('Hips',) + tuple(extra_names):
            ao.pose.bones[bn].keyframe_insert('location', frame=f, group=bn)
    act.use_frame_range = True
    act.frame_start, act.frame_end = 0, frames
    act.use_cyclic = loop
    return act


def foot_speed(S, body, fn, frames, n=240):
    """Backward speed of the planted (lowest) ankle, from forward kinematics of the clip: the move speed that
    matches the steps (m/s)."""
    sk = {nm: (Vector(h), Vector(t), p) for nm, h, t, p in skeleton(S)}
    chains = {s: ['Hips', s + 'UpLeg', s + 'Leg', s + 'Foot'] for s in ('Left', 'Right')}
    tot, prev = 0.0, None
    for i in range(n + 1):
        rot, loc = fn(body, i / n)
        feet = {}
        for s, chain in chains.items():
            cum, pos = None, None
            for b in chain:
                h, t, par = sk[b]
                q = rot.get(b, Quaternion())
                if par is None:
                    pos = h + Vector(loc['Hips'])
                    cum = q
                    ppos, pcum, ph = pos, cum, h
                else:
                    pos = ppos + pcum @ (h - ph)
                    cum = pcum @ q
                    ppos, pcum, ph = pos, cum, h
            feet[s] = pos
        low = min(feet, key=lambda s: feet[s].z)
        y = feet[low].y
        if prev is not None and prev[0] == low:
            tot += max(0.0, y - prev[1])
        prev = (low, y)
    return tot / (frames / 30.0)


def main(name, quick=False):
    M = load_module(name)
    OUT = os.path.join(bc.OUT, 'elenco', name)
    os.makedirs(OUT, exist_ok=True)
    t0 = time.time()
    sc = bc.reset_scene()
    meshy = getattr(M, 'MESHY', None)
    extra = list(getattr(M, 'EXTRA_BONES', []))
    if meshy:
        # herói feito no Meshy (meshy_prep.py): malha e textura próprias, pesos no esqueleto do jogo
        import meshy_heroi
        info = dict(getattr(M, 'INFO', {}))
        ao = bc.make_armature(M.S, 'Armature')
        add_extra_bones(ao, extra)
        mesh, st = meshy_heroi.montar(M, name, ao, extra)
    else:
        ramp = Ramp(M.PAL, M.FLAT)
        png = ramp.write(os.path.join(OUT, f'{name}Palette.png'))
        mats = make_materials(name, png, M.GLOW)
        B, info = M.build()
        mesh, st = make_mesh(f'{name}_Mesh', B, ramp, mats, M.GLOW)
        ao = bc.make_armature(M.S, 'Armature')
        extra = list(getattr(M, 'EXTRA_BONES', []))
        add_extra_bones(ao, extra)
    bc.bind(mesh, ao)
    for sname, (bone, xyz) in info.get('sockets', {}).items():
        e = bpy.data.objects.new(sname, None)
        e.empty_display_type = 'SPHERE'
        e.empty_display_size = 0.04
        sc.collection.objects.link(e)
        e.parent = ao
        e.parent_type = 'BONE'
        e.parent_bone = bone
        bpy.context.view_layer.update()
        e.matrix_world = Matrix.Translation(Vector(xyz))
        bpy.context.view_layer.update()
    body = M.BODY()
    if hasattr(body, 'setup'):
        body.setup(st['V'], st['W'], extra=extra, info=info)
    clips = {}
    report = {}
    for cname, fn, frames, loop in M.CLIPS:
        bake_clip(ao, body, cname, fn, frames, loop, [b[0] for b in extra])
        clips[cname] = dict(frames=frames, seconds=round(frames / 30.0, 4), loop=loop)
        if getattr(body, 'mesh', None) is not None:
            zb, zi = ground_report(body, fn, frames)
            report[cname] = [round(min(zb), 3), round(max(zb), 3)] + ([round(min(zi), 3)] if zi else [])
        if cname in ('Walk', 'Run'):
            clips[cname]['speed_mps'] = round(foot_speed(M.S, body, fn, frames), 3)
    for k, v in M.EVENTS.items():
        clips[k].update(v)
    ad = ao.animation_data
    for act in sorted(bpy.data.actions, key=lambda a: a.name):
        tr = ad.nla_tracks.new()
        tr.name = act.name
        stp = tr.strips.new(act.name, int(act.frame_range[0]), act)
        stp.name = act.name
        if hasattr(stp, 'action_slot') and stp.action_slot is None and len(act.slots):
            stp.action_slot = act.slots[0]
    ad.action = None
    for pb in ao.pose.bones:
        pb.rotation_quaternion = Quaternion()
        pb.location = (0, 0, 0)
    sc.frame_start, sc.frame_end = 0, 72
    sc.frame_set(0)
    for img in bpy.data.images:
        if img.filepath and not img.packed_file:
            img.pack()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f'{name}.blend'), relative_remap=True)
    if not quick:
        bpy.ops.export_scene.gltf(
            filepath=os.path.join(OUT, f'{name}.glb'), export_format='GLB', use_selection=False, export_animations=True,
            export_animation_mode='ACTIONS', export_force_sampling=True, export_def_bones=False, export_skins=True,
            export_yup=True, export_apply=False, export_anim_slide_to_zero=True, export_optimize_animation_size=False)
        bpy.ops.export_scene.fbx(
            filepath=os.path.join(OUT, f'{name}.fbx'), use_selection=False, object_types={'ARMATURE', 'MESH', 'EMPTY'},
            use_mesh_modifiers=False, mesh_smooth_type='FACE', add_leaf_bones=False, primary_bone_axis='Y',
            secondary_bone_axis='X', use_armature_deform_only=True, armature_nodetype='NULL', bake_anim=True,
            bake_anim_use_all_bones=True, bake_anim_use_nla_strips=True, bake_anim_use_all_actions=False,
            bake_anim_force_startend_keying=True, bake_anim_step=1.0, bake_anim_simplify_factor=0.0, path_mode='COPY',
            embed_textures=True, axis_forward='-Z', axis_up='Y', apply_unit_scale=True, apply_scale_options='FBX_SCALE_ALL')
        web = f'/tmp/{name}_web.glb'
        if meshy:
            # web: textura menor e sem normais (o jogo faz as faces chapadas no shader, com flatShading): assim os
            # vértices são divididos só nas costuras da UV, e não um por canto de cada triângulo
            tam = getattr(M, 'MESHY_TEXTURA', 512)
            for img in bpy.data.images:
                if img.size[0] > tam:
                    img.scale(tam, tam)
            mesh.data.polygons.foreach_set('use_smooth', [True] * len(mesh.data.polygons))
            # tom da textura no jogo: (piso, gama, saturação). Roupa preta do Meshy some no escuro das criptas; o piso
            # deixa o preto no mesmo nível do dos heróis (Ninja e Mago ficam por volta de 30 a 40 em 255)
            tom = getattr(M, 'MESHY_TOM', None)
            if tom:
                import numpy as np
                piso, gama, sat = tom
                for img in bpy.data.images:
                    if not img.size[0] or not img.has_data:
                        continue
                    px = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
                    img.pixels.foreach_get(px)
                    c = px.reshape(-1, 4)
                    rgb = piso + (1 - piso) * np.power(np.clip(c[:, :3], 0, 1), gama)
                    lum = rgb.mean(axis=1, keepdims=True)
                    c[:, :3] = np.clip(lum + (rgb - lum) * sat, 0, 1)
                    img.pixels.foreach_set(c.ravel())
                    img.update()
        bpy.ops.export_scene.gltf(
            filepath=web, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS',
            export_force_sampling=True, export_def_bones=False, export_skins=True, export_yup=True, export_apply=False,
            export_anim_slide_to_zero=True, export_image_format='JPEG' if meshy else 'NONE', export_jpeg_quality=86,
            export_normals=not meshy)
        raw = open(web, 'rb').read()
        json.dump({'format': 'glb-base64', 'name': name, 'glb': base64.b64encode(raw).decode()}, open(os.path.join(OUT, f'{name}_web.json'), 'w'))
    for f in os.listdir(OUT):
        if f.endswith('.blend1'):
            os.remove(os.path.join(OUT, f))
    meta = dict(name=name, tris=st['tris'], verts=st['verts'], bones=len(ao.data.bones), height_m=round(st['height'], 3),
                clips=clips, sockets=list(info.get('sockets', {})), parts=st['parts'])
    if meshy:
        meta['meshy'] = True          # textura dentro do GLB, sem paleta
        velha = os.path.join(OUT, f'{name}Palette.png')
        if os.path.exists(velha):
            os.remove(velha)
    json.dump(meta, open(os.path.join(OUT, f'{name}.json'), 'w'), indent=2)
    print('BUILD', name, json.dumps({k: meta[k] for k in ('tris', 'verts', 'height_m')}),
          json.dumps({k: {kk: vv for kk, vv in v.items() if kk not in ('frames', 'loop')} for k, v in clips.items()}),
          '%.1fs' % (time.time() - t0))
    print('GROUND', name, json.dumps(report))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    names = [a for a in args if not a.startswith('--')]
    for n in names:
        main(n, quick='--quick' in args)
