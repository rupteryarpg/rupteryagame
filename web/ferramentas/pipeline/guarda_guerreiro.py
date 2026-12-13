"""Pose de guarda nova do Guerreiro: escudo do lado esquerdo (de pé, virado para a câmera do jogo), espada baixa na
diagonal do lado direito, cotovelos abertos. Calcula a mudança de cada osso no quadro 0 do Idle e aplica a mesma
mudança (local) em todos os quadros dos clipes de postura, para o balanço de cada clipe continuar.
python3 guarda_guerreiro.py Guerreiro_descomprimido.glb saida_anims.glb [Clipe ...]"""
import sys, math
import bpy
from mathutils import Matrix, Vector, Euler

POSE = {   # direção (eixos da armadura: +X esquerda do herói, -Y frente, +Z cima), giro e rotação extra, em graus
    'LeftArm': {'dir': (0.6, -0.15, -0.78)},          # cotovelo aberto, para fora
    'LeftForeArm': {'dir': (-0.85, -0.45, 0.1)},      # antebraço deitado, apontando para dentro: o escudo fica de frente
    'LeftHand': {'roll': -60, 'euler': (-30, 0, 0)},
    'RightArm': {'dir': (-0.28, -0.12, -0.95)},       # braço da espada solto do lado do corpo
    'RightForeArm': {'dir': (-0.25, -0.45, -0.86)},   # cotovelo um pouco dobrado
    'RightHand': {'blade': (-0.55, -0.6, -0.58)},     # lâmina baixa, para a frente e para fora (pulso quase reto)
}


# Escudo preso no antebraço (como o do Capitão América): o braço passa por trás do meio do escudo, a face do escudo
# fica para fora (esquerda e um pouco para a frente) e a altura do escudo fica em pé. No modelo do Meshy o escudo
# vinha na ponta da mão, de face para a frente do braço; aqui o osso Escudo ganha uma posição e um giro fixos.
ESCUDO_NORMAL = (0.0, -1.0, 0.3)   # para onde a face aponta (mundo, com a pose de guarda)
ESCUDO_AFASTA = 0.11                 # distância do meio do antebraço até o meio do escudo, para fora (m)
ESCUDO_AO_LONGO = 0.55               # onde fica o meio do escudo ao longo do antebraço (0 cotovelo, 1 pulso)


def frame_escudo(me, nome='Escudo'):
    """Centro e eixos do escudo no descanso (normal = menor extensão, altura = maior), pelos vértices do grupo."""
    import numpy as np
    gi = me.vertex_groups[nome].index
    P = np.array([(me.matrix_world @ v.co)[:] for v in me.data.vertices if any(g.group == gi and g.weight > 0.5 for g in v.groups)])
    c = P.mean(0)
    _, _, vt = np.linalg.svd(P - c, full_matrices=False)
    return Vector(c), Vector(vt[0]), Vector(vt[2])   # centro, altura, normal (sinal acertado depois)


def mundo(spec, M, arm=None):
    W = Matrix.Identity(4)
    if 'blade' in spec:   # gira a mão até a lâmina da espada apontar para lá (no descanso a lâmina aponta para -Y)
        eb, pe = arm.data.bones['Espada'], arm.pose.bones['Espada']
        T = pe.matrix @ eb.matrix_local.inverted()
        atual = (T.to_3x3() @ Vector((0, -1, 0))).normalized()
        return atual.rotation_difference(Vector(spec['blade']).normalized()).to_matrix().to_4x4()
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
    POSTURA = {'Idle', 'Walk', 'Run', 'Hit'}
    clipes = args[2:] or None   # sem lista: todos os clipes (o escudo muda em todos; os braços só na postura)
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
        pb.matrix = Matrix.Translation(h) @ mundo(POSE[b.name], M, arm) @ Matrix.Translation(-h) @ M
    bpy.context.view_layer.update()
    C = {nm: pb.matrix_basis.to_quaternion() @ antes[nm].inverted() for nm, pb in ((p.name, p) for p in arm.pose.bones)}
    # --- escudo no antebraço
    me = next(o for o in sc.objects if o.type == 'MESH')
    c0, h0, n0 = frame_escudo(me)
    eb = arm.data.bones['Escudo']
    pe = arm.pose.bones['Escudo']
    bpy.context.view_layer.update()
    E = pe.matrix.copy()                       # osso do escudo, posado (espaço da armadura)
    R_rest = eb.matrix_local
    T = E @ R_rest.inverted()                  # leva o descanso para a pose atual (corpo rígido do escudo)
    c_at, h_at, n_at = T @ c0, (T.to_3x3() @ h0).normalized(), (T.to_3x3() @ n0).normalized()
    fa = arm.pose.bones['LeftForeArm']
    a, b = fa.head.copy(), fa.tail.copy()
    f = (b - a).normalized()
    n = Vector(ESCUDO_NORMAL).normalized(); n = (n - f * n.dot(f)).normalized()
    h = Vector((0, 0, 1)); h = (h - n * h.dot(n)); h = (h - f * h.dot(f)) if abs(h.normalized().dot(f)) > 0.9 else h; h.normalize()
    if n_at.dot(n) < 0:
        n_at = -n_at
    if h_at.dot(h) < 0:
        h_at = -h_at
    w_at, w = n_at.cross(h_at), n.cross(h)
    A = Matrix((n_at, h_at, w_at)).transposed(); B = Matrix((n, h, w)).transposed()
    Rm = (B @ A.inverted()).to_4x4()
    alvo_c = a + (b - a) * ESCUDO_AO_LONGO + n * ESCUDO_AFASTA
    novo = Matrix.Translation(alvo_c) @ Rm @ Matrix.Translation(-c_at) @ E
    pe.matrix = novo
    bpy.context.view_layer.update()
    ESC = (pe.matrix_basis.to_quaternion(), pe.matrix_basis.to_translation())
    print('escudo: giro', round(math.degrees(ESC[0].angle), 1), 'graus, posição', [round(x, 3) for x in ESC[1]])
    mexidos = [nm for nm, q in C.items() if q.angle > 1e-4]
    print('ossos mudados:', mexidos)
    novos = []
    if not clipes:
        clipes = sorted({a.name.split('_')[0] for a in bpy.data.actions})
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
                pb.rotation_quaternion = (C[pb.name] @ r) if (pb.name in mexidos and nome in POSTURA) else r
                pb.location = t
                if pb.name == 'Escudo':
                    pb.rotation_quaternion, pb.location = ESC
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
