"""Põe clipes do Kimodo num herói pronto (GLB do jogo), no lugar de clipes que ele já tem, com a duração deles.
python3 kimodo_bake.py Heroi_descomprimido.glb SAIDA_anims.glb Clipe=movimento.npz[:segundos] ...
Para cada clipe: converte para o esqueleto do herói (kimodo_retarget), acha a janela do golpe (do começo ao fim do
movimento da mão da arma, pela velocidade) e estica/encolhe essa janela para a duração do clipe atual. Grava um GLB
só com essas animações (o kimodo_anim_trocar.mjs copia para o modelo do jogo, sem mexer na malha)."""
import sys
import numpy as np
import bpy
import kimodo_retarget as KR


def usar_acao(arm, act):
    arm.animation_data.action = act
    if hasattr(arm.animation_data, 'action_slot') and len(getattr(act, 'slots', [])):
        arm.animation_data.action_slot = act.slots[0]


def janela(npz, margem=0.12, limiar=0.15):
    P, G, _ = KR.ler(npz)
    m = P[:, KR.J['RightHand']] - P[:, KR.J['Hips']]
    v = np.linalg.norm(np.diff(m, axis=0), axis=1) * KR.FPS
    v = np.convolve(v, np.ones(3) / 3, mode='same')
    pico = int(np.argmax(v))
    a = pico
    while a > 0 and v[a] > limiar * v[pico]:
        a -= 1
    b = pico
    while b < len(v) - 1 and v[b] > limiar * v[pico]:
        b += 1
    n = len(P) - 1
    pad = int(round(margem * KR.FPS))
    return max(0, a - pad) / n, min(n, b + pad) / n, pico / n


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    entrada, saida = args[0], args[1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=entrada)
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == 'ARMATURE')
    originais = {a.name: a for a in bpy.data.actions}
    novos = []
    manter, manter_clipe, inteiros = [], [], {'Spin', 'Taunt'}
    for x in args[2:]:
        if x.startswith('--manter='):     # ossos na pose de guarda do Idle (quadro 0)
            manter = [b for b in x.split('=', 1)[1].split(',') if b]
        elif x.startswith('--manter-clipe='):   # ossos como no clipe atual, no mesmo ponto do tempo (arco, corda)
            manter_clipe = [b for b in x.split('=', 1)[1].split(',') if b]
        elif x.startswith('--inteiro='):  # clipes que usam o movimento inteiro, sem procurar a janela do golpe
            inteiros = set(x.split('=', 1)[1].split(','))
    for pedido in [x for x in args[2:] if not x.startswith('--')]:
        nome, resto = pedido.split('=', 1)
        npz, _, seg = resto.partition(':')
        velho = next(a for n, a in originais.items() if n == nome or n.startswith(nome + '_'))
        dur = float(seg) if seg else (velho.frame_range[1] - velho.frame_range[0]) / sc.render.fps
        fn, quadros, info = KR.converter(npz, KR.ossos_da_armadura(arm), girar='inicio')
        if nome in inteiros:
            a, b = 0.0, 1.0
        else:
            a, b, pico = janela(npz)
        fps = 24
        n = max(2, int(round(dur * fps)))
        act = bpy.data.actions.new(nome + '_kimodo')
        arm.animation_data.action = act
        quadros_velho = []
        if manter_clipe:
            usar_acao(arm, velho)
            v0, v1 = velho.frame_range
            for f in range(n + 1):
                sc.frame_set(int(v0 + (v1 - v0) * f / n))
                sc.frame_float = v0 + (v1 - v0) * f / n
                bpy.context.view_layer.update()
                quadros_velho.append({b: (arm.pose.bones[b].rotation_quaternion.copy(), arm.pose.bones[b].location.copy()) for b in manter_clipe if b in arm.pose.bones})
            arm.animation_data.action = act
        if manter:   # ossos que ficam como no clipe atual (braço do escudo, giro da mão da espada)
            base = next((x for nm, x in originais.items() if nm == 'Idle' or nm.startswith('Idle_')), velho)
            usar_acao(arm, base)
            v0 = v1 = base.frame_range[0]   # pose de guarda do Idle (escudo na frente, espada firme na mão)
            for f in range(n + 1):
                sc.frame_set(int(round(v0)), subframe=0.0)
                sc.frame_float = v0 + (v1 - v0) * f / n
                bpy.context.view_layer.update()
                q = {b: (arm.pose.bones[b].rotation_quaternion.copy(), arm.pose.bones[b].location.copy()) for b in manter if b in arm.pose.bones}
                if len(quadros_velho) > f:
                    quadros_velho[f].update(q)
                else:
                    quadros_velho.append(q)
            arm.animation_data.action = act
        for f in range(n + 1):
            rot, loc = fn(None, a + (b - a) * f / n)
            KR.aplicar(arm, rot, loc)
            if quadros_velho:
                for bn, q in quadros_velho[f].items():
                    if isinstance(q, tuple):   # do clipe atual: rotação e posição (a corda do arco anda)
                        arm.pose.bones[bn].rotation_quaternion, arm.pose.bones[bn].location = q
                    else:
                        arm.pose.bones[bn].rotation_quaternion = q
            for pb in arm.pose.bones:
                pb.keyframe_insert('rotation_quaternion', frame=f)
                pb.keyframe_insert('location', frame=f)
                pb.keyframe_insert('scale', frame=f)
        novos.append(act)
        print('CLIPE', nome, f'{dur:.3f}s', f'janela {a:.2f}-{b:.2f} de {info["segundos"]}s', 'quadros', n + 1)
    # só as animações novas vão para o arquivo
    for a in list(bpy.data.actions):
        if a not in novos:
            bpy.data.actions.remove(a)
    arm.animation_data.action = None
    sc.render.fps = 24
    for o in sc.objects:
        if o.type == 'MESH':
            o.select_set(False)
    bpy.ops.export_scene.gltf(filepath=saida, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS',
                              export_force_sampling=True, export_frame_step=1, export_skins=True, export_morph=False,
                              export_optimize_animation_size=False)
    print('GLB', saida)
