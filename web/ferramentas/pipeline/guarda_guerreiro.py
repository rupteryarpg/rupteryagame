"""Pose de guarda nova do Guerreiro: escudo do lado esquerdo (de pé, virado para a câmera do jogo), espada baixa na
diagonal do lado direito, cotovelos abertos. Calcula a mudança de cada osso no quadro 0 do Idle e aplica a mesma
mudança (local) em todos os quadros dos clipes de postura, para o balanço de cada clipe continuar.
python3 guarda_guerreiro.py Guerreiro_descomprimido.glb saida_anims.glb [Clipe ...]"""
import sys, math
import bpy
from mathutils import Matrix, Vector, Euler

POSE = {   # direção (eixos da armadura: +X esquerda do herói, -Y frente, +Z cima), giro e rotação extra, em graus
    'LeftArm': {'dir': (0.45, -0.1, -0.88)},
    'LeftForeArm': {'dir': (0.2, -0.95, -0.05)},
    'LeftHand': {'roll': -60, 'euler': (-30, 0, 0)},
    'RightArm': {'euler': (15, 0, -40)},
    'RightForeArm': {'euler': (45, 0, 0)},
    'RightHand': {'euler': (35, 0, 0)},
}


def mundo(spec, M):
    W = Matrix.Identity(4)
    if 'dir' in spec or 'roll' in spec:
        y = (M.to_3x3() @ Vector((0, 1, 0))).normalized()
        d = Vector(spec.get('dir', y)).normalized()
        W = y.rotation_difference(d).to_matrix().to_4x4()
        if spec.get('roll'):
            W = Matrix.Rotation(math.radians(spec['roll']), 4, d) @ W
    if spec.get('euler'):
        W = Euler([math.radians(v) for v in spec['euler']], 'XYZ').to_matrix().to_4x4() @ W
    return W


def acao(nome):
    return next(a for a in bpy.data.actions if a.name == nome or a.name.startswith(nome + '_'))


def usar(arm, act):
    arm.animation_data.action = act
    if hasattr(arm.animation_data, 'action_slot') and len(getattr(act, 'slots', [])):
        arm.animation_data.action_slot = act.slots[0]


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    entrada, saida = args[0], args[1]
    clipes = args[2:] or ['Idle', 'Walk', 'Run', 'Hit']
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=entrada)
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == 'ARMATURE')
    idle = acao('Idle')
    usar(arm, idle)
    sc.frame_set(int(idle.frame_range[0]))
    bpy.context.view_layer.update()
    antes = {pb.name: pb.matrix_basis.to_quaternion() for pb in arm.pose.bones}
    arm.animation_data.action = None
    for b in arm.data.bones:   # pais antes dos filhos
        if b.name not in POSE:
            continue
        pb = arm.pose.bones[b.name]
        bpy.context.view_layer.update()
        M = pb.matrix.copy()
        h = M.to_translation()
        pb.matrix = Matrix.Translation(h) @ mundo(POSE[b.name], M) @ Matrix.Translation(-h) @ M
    bpy.context.view_layer.update()
    C = {nm: pb.matrix_basis.to_quaternion() @ antes[nm].inverted() for nm, pb in ((p.name, p) for p in arm.pose.bones)}
    mexidos = [nm for nm, q in C.items() if q.angle > 1e-4]
    print('ossos mudados:', mexidos)
    novos = []
    for nome in clipes:
        velho = acao(nome)
        f0, f1 = (int(round(x)) for x in velho.frame_range)
        quadros = []
        usar(arm, velho)
        for f in range(f0, f1 + 1):
            sc.frame_set(f)
            quadros.append({pb.name: (pb.matrix_basis.to_quaternion(), pb.matrix_basis.to_translation(), pb.matrix_basis.to_scale()) for pb in arm.pose.bones})
        act = bpy.data.actions.new(nome + '_kimodo')   # (o trocar.mjs troca "X_kimodo" por "X")
        usar(arm, act)
        for i, q in enumerate(quadros):
            for pb in arm.pose.bones:
                r, t, s = q[pb.name]
                pb.rotation_mode = 'QUATERNION'
                pb.rotation_quaternion = (C[pb.name] @ r) if pb.name in mexidos else r
                pb.location = t
                pb.scale = s
                for prop in ('rotation_quaternion', 'location', 'scale'):
                    pb.keyframe_insert(prop, frame=f0 + i)
        novos.append(act)
        print('CLIPE', nome, f1 - f0 + 1, 'quadros')
    for a in list(bpy.data.actions):
        if a not in novos:
            bpy.data.actions.remove(a)
    arm.animation_data.action = None
    bpy.ops.export_scene.gltf(filepath=saida, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS',
                              export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=False)
