"""Kimodo num herói pronto (GLB do jogo, por exemplo o Guerreiro do Meshy): importa o GLB (descomprimido), cria um
clipe para cada NPZ e grava vídeos lado a lado com os clipes que o modelo já tem.
python3 kimodo_glb.py Heroi.glb SAIDA rotulo=arquivo.npz ... --comparar=rotulo:Clipe[+Clipe],..."""
import os, sys, math, subprocess
import bpy
from mathutils import Vector
import kimodo_retarget as KR


def preparar(glb):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glb)
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == 'ARMATURE')
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light, sh.color_type, sh.show_shadows = 'STUDIO', 'TEXTURE', True
    sh.background_type, sh.background_color = 'VIEWPORT', (0.16, 0.17, 0.2)
    sc.render.resolution_x, sc.render.resolution_y = 380, 500
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
    sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type, cam.data.ortho_scale = 'ORTHO', 2.7
    az, el = math.radians(28), math.radians(14)
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    cam.location = Vector((0, 0, 0.95)) + d * 8
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    chao = bpy.data.objects.new('Chao', bpy.data.meshes.new('Chao'))
    chao.data.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)])
    sc.collection.objects.link(chao)
    if arm.animation_data is None:
        arm.animation_data_create()
    for tr in list(arm.animation_data.nla_tracks):
        arm.animation_data.nla_tracks.remove(tr)
    return sc, arm


def criar_clipe(sc, arm, nome, npz):
    fn, quadros, info = KR.converter(npz, KR.ossos_da_armadura(arm), girar='inicio')
    act = bpy.data.actions.new(nome)
    arm.animation_data.action = act
    for f in range(quadros + 1):
        rot, loc = fn(None, f / quadros)
        KR.aplicar(arm, rot, loc)
        for pb in arm.pose.bones:
            pb.keyframe_insert('rotation_quaternion', frame=f + 1)
            if pb.name == 'Hips':
                pb.keyframe_insert('location', frame=f + 1)
    print('KIMODO', nome, info)
    return act


def acao(nome):
    for a in bpy.data.actions:
        if a.name == nome or a.name.startswith(nome + '_') or a.name.startswith(nome + '.'):
            return a
    raise KeyError(nome + ' / ' + ', '.join(a.name for a in bpy.data.actions))


def render_acao(sc, arm, act, tag):
    from PIL import Image
    for pb in arm.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    arm.animation_data.action = act
    if hasattr(arm.animation_data, 'action_slot') and len(getattr(act, 'slots', [])):
        arm.animation_data.action_slot = act.slots[0]
    f0, f1 = (int(round(x)) for x in act.frame_range)
    fps = sc.render.fps
    out = []
    for f in range(f0, f1 + 1):
        sc.frame_set(f)
        cam = f'/tmp/kg_{tag}_{f:04d}.png'
        sc.render.filepath = cam
        bpy.ops.render.render(write_still=True)
        out.append(Image.open(cam).convert('RGB'))
    return out, fps


if __name__ == '__main__':
    from PIL import Image, ImageDraw, ImageFont
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    glb, saida = args[0], args[1]
    os.makedirs(saida, exist_ok=True)
    pedidos, pares = {}, []
    for a in args[2:]:
        if a.startswith('--comparar='):
            pares = [(x.split(':')[0], x.split(':')[1].split('+')) for x in a.split('=', 1)[1].split(',')]
        else:
            r, f = a.split('=', 1); pedidos[r] = f
    sc, arm = preparar(glb)
    print('FPS', sc.render.fps, 'acoes', [a.name for a in bpy.data.actions])
    sc.render.fps = 30
    kact = {r: criar_clipe(sc, arm, 'K_' + r, f) for r, f in pedidos.items()}
    fonte = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
    for r, atuais in pares:
        k, _ = render_acao(sc, arm, kact[r], 'K' + r)
        a = []
        for nome in atuais:
            a += render_acao(sc, arm, acao(nome), nome)[0]
        ciclo = len(a) + 12
        pasta = f'/tmp/kgcmp_{r}'; os.makedirs(pasta, exist_ok=True)
        for i, kim in enumerate(k):
            esq = a[min(i % ciclo, len(a) - 1)]
            w, h = kim.size
            tela = Image.new('RGB', (w * 2 + 8, h), (12, 12, 14)); tela.paste(esq, (0, 0)); tela.paste(kim, (w + 8, 0))
            d = ImageDraw.Draw(tela)
            for x, t in ((10, 'ATUAL'), (w + 18, 'KIMODO')):
                d.rectangle((x - 4, 8, x + d.textlength(t, font=fonte) + 6, 36), fill=(0, 0, 0)); d.text((x, 10), t, fill=(255, 230, 170), font=fonte)
            tela.save(f'{pasta}/{i:04d}.png')
        mp4 = os.path.join(saida, f'{r}.mp4')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '30', '-i', f'{pasta}/%04d.png', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', mp4], check=True)
        print('MP4', mp4, len(k), len(a))
