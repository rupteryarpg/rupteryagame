"""Teste do Kimodo nos heróis: monta o herói com Idle, os clipes convertidos dos NPZ e (para comparar) os clipes atuais,
e grava um GIF de cada clipe novo; com --comparar, um vídeo lado a lado (atual | Kimodo).
python3 kimodo_teste.py Guerreiro rotulo=arquivo.npz[:inicio:fim][:ciclo] ... [--girar=inicio]
        [--comparar=rotulo:ClipeAtual[+ClipeAtual2],...]   -> out/kimodo/"""
import os
import sys
import math
import bpy
from mathutils import Vector
import charbuild
import bl_common as bc
import kimodo_retarget as KR

ROOT = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(ROOT, 'out', 'kimodo')


def montar(heroi, pedidos, girar='suave', manter=()):
    M = charbuild.load_module(heroi)
    clipes = [c for c in M.CLIPS if c[0] == 'Idle' or c[0] in manter]
    for rot, (arq, ini, fim, ciclo) in pedidos.items():
        fn, quadros, info = KR.converter(arq, M.S, ini, fim, ciclo=ciclo, girar=girar)
        clipes.append(('K_' + rot, fn, quadros, ciclo))
        print('KIMODO', rot, info)
    M.CLIPS = clipes
    M.EVENTS = {}
    original = charbuild.load_module
    charbuild.load_module = lambda nome: M
    try:
        charbuild.main(heroi, quick=True)
    finally:
        charbuild.load_module = original


def abrir(heroi, lado=(380, 500)):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(bc.OUT, 'elenco', heroi, heroi + '.blend'))
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == 'ARMATURE')
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light, sh.color_type = 'STUDIO', 'TEXTURE'
    sh.show_shadows = True
    sc.render.resolution_x, sc.render.resolution_y = lado
    sc.render.film_transparent = False
    sc.world = bpy.data.worlds.new('K') if sc.world is None else sc.world
    sh.background_type = 'VIEWPORT'
    sh.background_color = (0.16, 0.17, 0.2)
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 2.6
    az, el = math.radians(28), math.radians(14)
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    cam.location = Vector((0, 0, 0.95)) + d * 8
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    chao = bpy.data.objects.new('Chao', bpy.data.meshes.new('Chao'))
    chao.data.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)])
    sc.collection.objects.link(chao)
    os.makedirs(SAIDA, exist_ok=True)
    return sc, arm


def quadros_de(sc, arm, nome, passo=1):
    """Renderiza o clipe inteiro e devolve as imagens (PIL)."""
    from PIL import Image
    act = bpy.data.actions[nome]
    for tr in arm.animation_data.nla_tracks:
        tr.mute = True
    arm.animation_data.action = act
    if hasattr(arm.animation_data, 'action_slot') and len(act.slots):
        arm.animation_data.action_slot = act.slots[0]
    f0, f1 = (int(x) for x in act.frame_range)
    out = []
    for f in range(f0, f1 + 1, passo):
        sc.frame_set(f)
        caminho = f'/tmp/k_{nome}_{f:04d}.png'
        sc.render.filepath = caminho
        bpy.ops.render.render(write_still=True)
        out.append(Image.open(caminho).convert('RGB'))
    return out


def comparar(heroi, pares):
    """Vídeo lado a lado: à esquerda o clipe atual (repetindo, com uma pausa), à direita o do Kimodo, a 30 quadros/s."""
    import subprocess
    from PIL import Image, ImageDraw, ImageFont
    sc, arm = abrir(heroi)
    fonte = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
    for rot, atuais in pares:
        k = quadros_de(sc, arm, 'K_' + rot)
        a = [im for nome in atuais for im in quadros_de(sc, arm, nome)]
        ciclo = len(a) + 12
        pasta = f'/tmp/cmp_{rot}'
        os.makedirs(pasta, exist_ok=True)
        for i, kim in enumerate(k):
            j = i % ciclo
            esq = a[min(j, len(a) - 1)]
            w, h = kim.size
            tela = Image.new('RGB', (w * 2 + 8, h), (12, 12, 14))
            tela.paste(esq, (0, 0)); tela.paste(kim, (w + 8, 0))
            d = ImageDraw.Draw(tela)
            for x, t in ((10, 'ATUAL'), (w + 18, 'KIMODO')):
                d.rectangle((x - 4, 8, x + d.textlength(t, font=fonte) + 6, 36), fill=(0, 0, 0))
                d.text((x, 10), t, fill=(255, 230, 170), font=fonte)
            tela.save(f'{pasta}/{i:04d}.png')
        mp4 = os.path.join(SAIDA, f'{heroi}_{rot}_comparacao.mp4')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '30', '-i', f'{pasta}/%04d.png', '-c:v', 'libx264',
                        '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', mp4], check=True)
        print('MP4', mp4, len(k), 'quadros')


def filmar(heroi, rotulos, passo=2):
    from PIL import Image
    sc, arm = abrir(heroi)
    for rot in rotulos:
        quadros = quadros_de(sc, arm, 'K_' + rot, passo)
        gif = os.path.join(SAIDA, f'{heroi}_{rot}.gif')
        quadros[0].save(gif, save_all=True, append_images=quadros[1:], duration=int(1000 * passo / 30), loop=0, optimize=False)
        print('GIF', gif, len(quadros), 'quadros')


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    heroi = args[0]
    pedidos = {}
    girar, pares = 'suave', []
    for a in args[1:]:
        if a.startswith('--girar='):
            girar = a.split('=', 1)[1] or None
            continue
        if a.startswith('--comparar='):
            pares = [(x.split(':')[0], x.split(':')[1].split('+')) for x in a.split('=', 1)[1].split(',')]
            continue
        rot, resto = a.split('=', 1)
        partes = resto.split(':')
        arq = partes[0]
        ini = int(partes[1]) if len(partes) > 1 and partes[1] else 0
        fim = int(partes[2]) if len(partes) > 2 and partes[2] else None
        pedidos[rot] = (arq, ini, fim, len(partes) > 3 and partes[3] == 'ciclo')
    montar(heroi, pedidos, girar, manter={c for _, cs in pares for c in cs})
    if pares:
        comparar(heroi, pares)
    else:
        filmar(heroi, list(pedidos))
