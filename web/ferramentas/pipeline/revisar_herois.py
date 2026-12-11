"""Renderiza os modelos reais e poses de verificação. Blender -b --python revisar_herois.py -- [nomes...]."""
from pathlib import Path
import json
import math
import sys
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'out' / 'qa'
OUT.mkdir(parents=True, exist_ok=True)
HEROIS = ('Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja')


def action(arm, name):
    found = None
    for track in arm.animation_data.nla_tracks:
        track.mute = True
        for strip in track.strips:
            if strip.action and strip.action.name.split('.')[0] == name:
                found = strip.action
    if found is None:
        raise ValueError('Animação ausente: ' + name)
    arm.animation_data.action = found
    if hasattr(arm.animation_data, 'action_slot') and hasattr(found, 'slots') and len(found.slots):
        arm.animation_data.action_slot = found.slots[0]


def bounds(scene):
    graph = bpy.context.evaluated_depsgraph_get()
    points = []
    for obj in scene.objects:
        if obj.type != 'MESH' or obj.name == 'StudioFloor':
            continue
        evaluated = obj.evaluated_get(graph)
        mesh = evaluated.to_mesh()
        points.extend(obj.matrix_world @ vertex.co for vertex in mesh.vertices)
        evaluated.to_mesh_clear()
    return Vector(tuple(min(v[i] for v in points) for i in range(3))), Vector(tuple(max(v[i] for v in points) for i in range(3)))


def studio(scene):
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 40
    scene.cycles.use_denoising = False
    scene.render.resolution_x, scene.render.resolution_y = 420, 600
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    scene.view_settings.exposure = -0.7
    world = bpy.data.worlds.new('ReviewStudio')
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get('Background')
    background.inputs['Color'].default_value = (0.55, 0.61, 0.72, 1)
    background.inputs['Strength'].default_value = 0.45
    for name, loc, power, size, color in (
        ('Key', (3, -4, 5), 600, 4, (1, 0.90, 0.79)),
        ('Fill', (-3, -1, 3), 330, 4, (0.75, 0.84, 1)),
        ('Rim', (1, 3, 4), 750, 3, (0.84, 0.90, 1)),
    ):
        data = bpy.data.lights.new(name, 'AREA')
        lamp = bpy.data.objects.new(name, data)
        scene.collection.objects.link(lamp)
        lamp.location = loc
        lamp.rotation_euler = (Vector((0, 0, 1)) - lamp.location).to_track_quat('-Z', 'Y').to_euler()
        data.energy, data.size, data.color = power, size, color
    data = bpy.data.cameras.new('ReviewCamera')
    camera = bpy.data.objects.new('ReviewCamera', data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    data.type = 'ORTHO'
    return camera


def render(name, poses=False):
    bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'out' / 'elenco' / name / (name + '.blend')))
    scene = bpy.context.scene
    arm = next(o for o in scene.objects if o.type == 'ARMATURE')
    camera = studio(scene)
    available = {s.action.name.split('.')[0] for t in arm.animation_data.nla_tracks for s in t.strips if s.action}
    basic = 'Basic' if 'Basic' in available else 'Basic1'
    shots = [('frente', 'Idle', 0, 18, 8)]
    if poses:
        shots += [('costas', 'Idle', 0, 155, 10), ('corrida', 'Run', 5, 28, 14), ('ataque', basic, 6, -22, 14)]
    report = []
    for label, clip, frame, azimuth, elevation in shots:
        action(arm, clip)
        scene.frame_set(frame)
        bpy.context.view_layer.update()
        low, high = bounds(scene)
        center = (low + high) / 2
        az, el = math.radians(azimuth), math.radians(elevation)
        direction = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
        camera.location = center + direction * 7
        camera.rotation_euler = (-direction).to_track_quat('-Z', 'Y').to_euler()
        camera.data.ortho_scale = max((high.z - low.z) * 1.16, max(high.x - low.x, high.y - low.y) * 1.6)
        scene.render.filepath = str(OUT / f'{name}-{label}.png')
        bpy.ops.render.render(write_still=True)
        report.append({'view': label, 'clip': clip, 'frame': frame, 'min': list(low), 'max': list(high)})
    (OUT / f'{name}-poses.json').write_text(json.dumps(report, indent=2))
    print('REVIEW', name, len(shots), 'poses')


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    names = [a for a in args if not a.startswith('--')] or HEROIS
    for name in names:
        render(name, '--poses' in args)
