# Modelos provisórios low poly: samurai em T (de frente para -Y) e katana (ponta em +Z).
# Uso: python3 -I modelar.py -- samurai saida.glb paleta.png
#      python3 -I modelar.py -- katana  saida.glb paleta.png
# Cores numa paleta 128x128 (8x8 células de 16 px); cada face com UV no centro da sua célula.
import bpy, bmesh, sys, math, os
from mathutils import Vector, Matrix

a = sys.argv[sys.argv.index('--') + 1:]
QUAL, SAIDA, PALETA = a[0], a[1], a[2]

# ------------------------------------------------------------------ paleta
CORES = {
    'navy': (0x1f, 0x2a, 0x46), 'indigo': (0x2e, 0x3d, 0x66), 'navy_esc': (0x15, 0x1b, 0x2e),
    'vermelho': (0xa8, 0x24, 0x24), 'vermelho_esc': (0x6e, 0x17, 0x1a), 'ouro': (0xe0, 0xaa, 0x3e),
    'ouro_esc': (0x9e, 0x73, 0x26), 'palha': (0xd8, 0xb8, 0x7c), 'palha_esc': (0xa6, 0x82, 0x4c),
    'pele': (0xe2, 0xae, 0x86), 'pele_esc': (0xbf, 0x86, 0x62), 'cabelo': (0x1a, 0x1a, 0x1f),
    'creme': (0xea, 0xe2, 0xcd), 'faixa': (0x76, 0x82, 0x9a), 'aco': (0xd0, 0xd6, 0xde),
    'aco_esc': (0x8a, 0x93, 0xa1), 'cabo': (0x2a, 0x24, 0x30), 'sandalia': (0x6b, 0x4a, 0x2e),
    'olho': (0x10, 0x10, 0x14), 'cordao': (0x6a, 0x1c, 0x24), 'hakama': (0x23, 0x25, 0x40),
    'hakama_esc': (0x17, 0x18, 0x2b),
}
NOMES = list(CORES)
def cel(nome): return NOMES.index(nome)

def gerar_paleta(p):
    from PIL import Image  # Pillow fora do bpy não está no -I? tenta; se falhar usa bpy
    im = Image.new('RGB', (128, 128), (255, 0, 255))
    px = im.load()
    for i, n in enumerate(NOMES):
        cx, cy = i % 8, i // 8
        for x in range(16):
            for y in range(16): px[cx * 16 + x, cy * 16 + y] = CORES[n]
    im.save(p)

def uv_cel(i):
    return ((i % 8 + 0.5) / 8, 1 - (i // 8 + 0.5) / 8)

# ------------------------------------------------------------------ geometria
bm = bmesh.new()
def face(vs, cor):
    f = bm.faces.new(vs); f.material_index = cel(cor) if isinstance(cor, str) else cor
    return f

def anel(eixo, t, c1, c2, r1, r2, n, rot):
    vs = []
    for k in range(n):
        ang = rot + 2 * math.pi * k / n
        u, v = c1 + r1 * math.cos(ang), c2 + r2 * math.sin(ang)
        co = (u, v, t) if eixo == 'z' else (t, u, v)
        vs.append(bm.verts.new(co))
    return vs

def loft(aneis, n, cor, eixo='z', rot=None, tampas=True, cor_f=None):
    """aneis: (t, c1, c2, r1, r2). eixo z: c1=x c2=y; eixo x: c1=y c2=z.
    cor_f(i_anel, k_lado, centro) -> cor por face (opcional)."""
    if rot is None: rot = math.pi / n
    R = [anel(eixo, *a, n, rot) for a in aneis]
    for i in range(len(R) - 1):
        for k in range(n):
            q = [R[i][k], R[i][(k + 1) % n], R[i + 1][(k + 1) % n], R[i + 1][k]]
            c = sum((v.co for v in q), Vector()) / 4
            face(q if eixo == 'z' else q[::-1], cor_f(i, k, c) if cor_f else cor)
    if tampas:
        face(R[0][::-1] if eixo == 'z' else R[0], cor)
        face(R[-1] if eixo == 'z' else R[-1][::-1], cor)
    return R

def caixa(c, s, cor, M=None, afina=None):
    """caixa centrada em c, tamanho s; afina=(sx,sy) escala do topo; M rotação 3x3 em torno do centro."""
    hx, hy, hz = s[0] / 2, s[1] / 2, s[2] / 2
    pts = []
    for z in (-hz, hz):
        fx, fy = (afina if (afina and z > 0) else (1, 1))
        for x, y in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)):
            pts.append(Vector((x * fx, y * fy, z)))
    if M is not None: pts = [M @ p for p in pts]
    v = [bm.verts.new(Vector(c) + p) for p in pts]
    for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        face([v[i] for i in q], cor)
    return v

def viga(p0, p1, w, h, cor, cima=Vector((0, 0, 1))):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length; z = d.normalized()
    x = cima.cross(z)
    if x.length < 1e-6: x = Vector((1, 0, 0)).cross(z)
    x.normalize(); y = z.cross(x)
    M = Matrix((x, y, z)).transposed()
    return caixa((p0 + p1) / 2, (w, h, L), cor, M)

def revolver(perfil, n, cor_f):
    """perfil: lista (r, z) de cima (r=0) até embaixo (r=0); polos onde r=0."""
    R = []
    for r, z in perfil:
        if r < 1e-6: R.append([bm.verts.new((0, 0, z))])
        else: R.append([bm.verts.new((r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z)) for k in range(n)])
    for i in range(len(R) - 1):
        a_, b_ = R[i], R[i + 1]
        for k in range(n):
            if len(a_) == 1: q = [a_[0], b_[k], b_[(k + 1) % n]]
            elif len(b_) == 1: q = [a_[k], b_[0], a_[(k + 1) % n]]
            else: q = [a_[k], b_[k], b_[(k + 1) % n], a_[(k + 1) % n]]
            face(q, cor_f(i, k))

def placa_arco(eixo_x0, eixo_x1, cy, cz, r_in, r_out, a0, a1, nseg, cor, lado=1):
    """placa curva em volta de um eixo paralelo a X (ombreira em T)."""
    def p(x, r, a): return Vector((lado * x, cy + r * math.cos(a), cz + r * math.sin(a)))
    angs = [a0 + (a1 - a0) * i / nseg for i in range(nseg + 1)]
    V = {}
    for xi, x in enumerate((eixo_x0, eixo_x1)):
        for ri, r in enumerate((r_in, r_out)):
            V[(xi, ri)] = [bm.verts.new(p(x, r, a)) for a in angs]
    fl = lado < 0
    def F(q):
        face(q[::-1] if fl else q, cor)
    for i in range(nseg):
        F([V[(0, 1)][i], V[(0, 1)][i + 1], V[(1, 1)][i + 1], V[(1, 1)][i]])   # fora
        F([V[(0, 0)][i + 1], V[(0, 0)][i], V[(1, 0)][i], V[(1, 0)][i + 1]])   # dentro
        F([V[(0, 0)][i], V[(0, 0)][i + 1], V[(0, 1)][i + 1], V[(0, 1)][i]])   # lado x0
        F([V[(1, 0)][i + 1], V[(1, 0)][i], V[(1, 1)][i], V[(1, 1)][i + 1]])   # lado x1
    for j in (0, nseg):
        q = [V[(0, 0)][j], V[(0, 1)][j], V[(1, 1)][j], V[(1, 0)][j]]
        F(q if j == 0 else q[::-1])

# ------------------------------------------------------------------ samurai
def samurai():
    for s in (1, -1):
        X = 0.13 * s
        # sandália, pé (tabi) e tira
        caixa((X, -0.025, 0.013), (0.105, 0.27, 0.026), 'sandalia')
        caixa((X, -0.018, 0.058), (0.088, 0.225, 0.066), 'creme', afina=(0.9, 0.75))
        viga((X - 0.045, -0.09, 0.07), (X + 0.045, -0.09, 0.07), 0.018, 0.02, 'cordao', cima=Vector((0, -1, 0)))
        loft([(0.07, X, 0.0, 0.048, 0.05), (0.22, X, 0.0, 0.05, 0.052)], 8, 'creme')
        # perna da hakama: larga, com pregas (faces alternadas)
        pr = lambda i, k, c: 'hakama' if k % 2 == 0 else 'hakama_esc'
        loft([(0.15, X * 1.12, 0.0, 0.118, 0.175), (0.30, X * 1.08, 0.0, 0.114, 0.165), (0.46, X * 1.0, 0.0, 0.11, 0.155),
              (0.56, X * 0.95, 0.0, 0.108, 0.15), (0.72, X * 0.85, 0.0, 0.11, 0.142), (0.88, X * 0.72, 0.0, 0.118, 0.138),
              (1.0, X * 0.6, 0.0, 0.12, 0.135)], 8, 'hakama', cor_f=pr)
    # quadril / cintura
    loft([(0.84, 0, 0.0, 0.2, 0.15), (0.96, 0, 0.0, 0.205, 0.152), (1.06, 0, 0.0, 0.195, 0.145)], 10, 'hakama')
    # faixa (obi) com nó e pontas
    loft([(0.945, 0, 0, 0.218, 0.162), (1.055, 0, 0, 0.212, 0.157)], 10, 'faixa')
    caixa((0.07, -0.168, 1.0), (0.07, 0.04, 0.06), 'faixa')
    viga((0.055, -0.172, 0.985), (0.035, -0.178, 0.84), 0.04, 0.014, 'faixa', cima=Vector((0, -1, 0)))
    viga((0.085, -0.172, 0.985), (0.115, -0.176, 0.86), 0.04, 0.014, 'faixa', cima=Vector((0, -1, 0)))
    # saia de lâminas (kusazuri): 6 placas em volta do quadril
    for ang in (-62, -118, -8, 188, 62, 118):
        a_ = math.radians(ang); d = Vector((math.cos(a_), math.sin(a_), 0))
        base = Vector((0.212 * d.x, 0.165 * d.y, 0))
        tang = Vector((-d.y, d.x, 0))
        M = Matrix((tang, d, Vector((0, 0, 1)))).transposed() @ Matrix.Rotation(math.radians(-12), 3, 'X')
        for j, (z, cor) in enumerate(((0.905, 'vermelho'), (0.84, 'vermelho'), (0.775, 'vermelho'), (0.735, 'ouro'))):
            alt = 0.075 if cor != 'ouro' else 0.022
            off = M @ Vector((0, 0.012 + 0.006 * j, 0))
            caixa(base + off + Vector((0, 0, z)) + d * (0.94 - z) * 0.2, (0.15, 0.02, alt), cor, M)
    # tronco (quimono) e gola
    loft([(1.0, 0, 0.0, 0.19, 0.14), (1.2, 0, 0.0, 0.2, 0.14), (1.36, 0, 0.0, 0.21, 0.13), (1.43, 0, 0.0, 0.17, 0.11),
          (1.47, 0, 0.0, 0.09, 0.08)], 10, 'navy')
    loft([(1.40, 0, -0.005, 0.088, 0.082), (1.465, 0, -0.005, 0.07, 0.066)], 10, 'creme')
    # do (peitoral de lâminas): 4 faixas vermelhas escalonadas, frisos dourados
    for i, (z0, z1) in enumerate(((1.05, 1.14), (1.13, 1.22), (1.21, 1.30), (1.29, 1.375))):
        rx, ry = 0.222 + 0.004 * (3 - i), 0.162 + 0.004 * (3 - i)
        loft([(z0, 0, 0, rx + 0.006, ry + 0.006), (z1, 0, 0, rx, ry)], 12, 'vermelho',
             cor_f=lambda i_, k, c: 'vermelho_esc' if c.y > 0.05 else 'vermelho')
        loft([(z0, 0, 0, rx + 0.009, ry + 0.009), (z0 + 0.012, 0, 0, rx + 0.009, ry + 0.009)], 12, 'ouro')
    loft([(1.37, 0, 0, 0.226, 0.166), (1.395, 0, 0, 0.214, 0.154)], 12, 'ouro')
    # placa do peito (munaita) e brasão
    caixa((0, -0.16, 1.33), (0.2, 0.03, 0.08), 'vermelho', afina=(0.8, 1))
    caixa((0, -0.165, 1.335), (0.21, 0.025, 0.015), 'ouro')
    caixa((0, -0.181, 1.21), (0.055, 0.012, 0.055), 'ouro', Matrix.Rotation(math.radians(45), 3, 'Y'))
    # alças do ombro (watagami)
    for s in (1, -1):
        viga((0.12 * s, -0.15, 1.38), (0.12 * s, 0.15, 1.38), 0.06, 0.03, 'vermelho_esc')
    # braços
    for s in (1, -1):
        L = lambda i, k, c: 'navy'
        loft([(0.15 * s, 0, 1.405, 0.085, 0.085), (0.24 * s, 0, 1.40, 0.082, 0.084), (0.33 * s, 0, 1.398, 0.078, 0.08),
              (0.41 * s, 0, 1.395, 0.08, 0.085), (0.45 * s, 0, 1.385, 0.092, 0.1), (0.47 * s, 0, 1.385, 0.092, 0.1)],
             8, 'navy', eixo='x')
        loft([(0.462 * s, 0, 1.397, 0.058, 0.058), (0.53 * s, 0, 1.398, 0.056, 0.056), (0.62 * s, 0, 1.398, 0.052, 0.05),
              (0.71 * s, 0, 1.398, 0.046, 0.044), (0.76 * s, 0, 1.398, 0.043, 0.04)], 8, 'navy_esc', eixo='x')
        # placa do antebraço (kote) e punho dourado
        caixa((0.615 * s, 0, 1.445), (0.2, 0.075, 0.02), 'vermelho', afina=(0.9, 0.85))
        loft([(0.715 * s, 0, 1.398, 0.05, 0.05), (0.735 * s, 0, 1.398, 0.05, 0.05)], 8, 'ouro', eixo='x')
        # mão: palma, dedos e polegar (para a frente, -Y)
        caixa((0.805 * s, 0, 1.395), (0.1, 0.088, 0.045), 'pele')
        caixa((0.895 * s, 0, 1.392), (0.075, 0.084, 0.034), 'pele', afina=(0.9, 0.8))
        viga((0.775 * s, -0.04, 1.39), (0.84 * s, -0.062, 1.385), 0.03, 0.028, 'pele_esc')
        # ombreira (sode): 4 lâminas em arco sobre o braço + friso dourado
        for j, (x0, x1) in enumerate(((0.165, 0.235), (0.225, 0.295), (0.285, 0.355), (0.345, 0.415))):
            r = 0.098 + 0.007 * j
            placa_arco(x0, x1, 0, 1.40, r, r + 0.018, math.radians(-25), math.radians(205), 7,
                       'vermelho' if j % 2 == 0 else 'vermelho_esc', lado=s)
        r = 0.098 + 0.007 * 4
        placa_arco(0.405, 0.425, 0, 1.40, r, r + 0.016, math.radians(-25), math.radians(205), 7, 'ouro', lado=s)
        placa_arco(0.155, 0.17, 0, 1.40, 0.094, 0.112, math.radians(-25), math.radians(205), 7, 'ouro', lado=s)
    # pescoço e cabeça (frente -Y). Cabelo preto atrás e no alto.
    loft([(1.42, 0, 0.005, 0.056, 0.056), (1.56, 0, 0.005, 0.054, 0.056)], 8, 'pele')
    def cab(i, k, c):
        if c.z > 1.715 or (c.y > 0.02 and c.z > 1.585): return 'cabelo'
        if c.z < 1.56: return 'pele_esc'
        return 'pele'
    loft([(1.515, 0, -0.03, 0.045, 0.045), (1.545, 0, -0.02, 0.075, 0.082), (1.60, 0, -0.005, 0.092, 0.103),
          (1.665, 0, 0.0, 0.1, 0.108), (1.72, 0, 0.005, 0.093, 0.1), (1.765, 0, 0.005, 0.055, 0.06)], 10, 'pele', cor_f=cab)
    for s in (1, -1):
        caixa((0.037 * s, -0.102, 1.646), (0.034, 0.014, 0.018), 'olho')
        viga((0.018 * s, -0.106, 1.664), (0.064 * s, -0.098, 1.674), 0.018, 0.014, 'cabelo', cima=Vector((0, -1, 0)))
        viga((0.006 * s, -0.112, 1.603), (0.046 * s, -0.1, 1.585), 0.013, 0.012, 'cabelo', cima=Vector((0, -1, 0)))
        # cordão do chapéu até o queixo
        viga((0.09 * s, -0.02, 1.70), (0.055 * s, -0.055, 1.535), 0.012, 0.012, 'cordao')
    caixa((0, -0.11, 1.624), (0.026, 0.03, 0.036), 'pele_esc', afina=(0.6, 0.5))
    # chapéu (kasa): cone largo com anéis trançados, avesso escuro
    perfil = [(0, 1.80), (0.045, 1.792), (0.1, 1.772), (0.16, 1.749), (0.22, 1.725), (0.28, 1.70), (0.34, 1.676),
              (0.37, 1.663), (0.372, 1.645), (0.3, 1.672), (0.15, 1.72), (0.0, 1.748)]
    revolver(perfil, 16, lambda i, k: ('palha_esc' if i in (1, 4, 6, 7) else 'palha') if i < 7 else 'palha_esc')
    # bainha (saya) na cintura esquerda, presa na faixa
    viga((0.205, -0.19, 0.995), (0.25, 0.355, 0.87), 0.036, 0.046, 'cabelo')
    viga((0.205, -0.19, 0.995), (0.209, -0.15, 0.986), 0.044, 0.054, 'ouro')

# ------------------------------------------------------------------ katana (ponta em +Z, fio para -Y, curva para +Y)
def katana():
    caixa((0, 0, 0.012), (0.03, 0.036, 0.024), 'ouro')                                  # kashira
    zs = [0.024 + (0.252 - 0.024) * i / 6 for i in range(7)]
    loft([(z, 0, 0.0, 0.0145, 0.0175) for z in zs], 6, 'cabo', cor_f=lambda i, k, c: 'cabo' if (i + k) % 2 else 'navy_esc')
    revolver([(0, 0.264), (0.042, 0.264), (0.046, 0.258), (0.042, 0.252), (0, 0.252)], 8,
             lambda i, k: 'ouro' if i != 2 else 'ouro_esc')                                # tsuba
    loft([(0.264, 0, 0.0, 0.009, 0.019), (0.29, 0, 0.002, 0.007, 0.017)], 6, 'ouro')     # habaki
    # lâmina: seção com fio (-y), shinogi e costas (+y); curva (sori) para +y
    z0, z1, n = 0.288, 0.95, 12
    def sec(t):
        z = z0 + (z1 - z0) * t; w = 0.036 - 0.007 * t; th = 0.0095 - 0.0025 * t
        cy = 0.022 * t * t
        return z, cy, w, th
    R = []
    for i in range(n + 1):
        z, cy, w, th = sec(i / n)
        pts = [(0, cy - w / 2), (th / 2, cy + 0.12 * w), (th * 0.3, cy + w / 2), (-th * 0.3, cy + w / 2), (-th / 2, cy + 0.12 * w)]
        R.append([bm.verts.new((x, y, z)) for x, y in pts])
    for i in range(n):
        for k in range(5):
            q = [R[i][k], R[i][(k + 1) % 5], R[i + 1][(k + 1) % 5], R[i + 1][k]]
            face(q, 'aco' if k in (0, 4) else 'aco_esc')
    face(R[0][::-1], 'aco_esc')
    ponta = bm.verts.new((0, 0.022 + 0.008, 1.0))
    for k in range(5):
        face([R[-1][k], R[-1][(k + 1) % 5], ponta], 'aco' if k in (0, 4) else 'aco_esc')

# ------------------------------------------------------------------ monta e exporta
bpy.ops.wm.read_factory_settings(use_empty=True)
if not os.path.exists(PALETA): gerar_paleta(PALETA)
(samurai if QUAL == 'samurai' else katana)()
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new(QUAL); bm.to_mesh(me)
uv = me.uv_layers.new(name='UVMap')
for p in me.polygons:
    u = uv_cel(p.material_index)
    for li in p.loop_indices: uv.data[li].uv = u
    p.use_smooth = False
for p in me.polygons: p.material_index = 0
ob = bpy.data.objects.new('Samurai' if QUAL == 'samurai' else 'Katana', me); bpy.context.scene.collection.objects.link(ob)
img = bpy.data.images.load(PALETA); img.colorspace_settings.name = 'sRGB'
mat = bpy.data.materials.new('M_Paleta'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF')
tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img; tn.interpolation = 'Closest'
nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.85; bsdf.inputs['Metallic'].default_value = 0
me.materials.append(mat)
tris = sum(len(p.vertices) - 2 for p in me.polygons)
co = [ob.matrix_world @ v.co for v in me.vertices]
mn = [min(c[i] for c in co) for i in range(3)]; mx = [max(c[i] for c in co) for i in range(3)]
print('MODELO', QUAL, 'tris', tris, 'min', [round(x, 3) for x in mn], 'max', [round(x, 3) for x in mx], flush=True)
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', use_selection=True, export_normals=False,
                          export_image_format='AUTO', export_animations=False, export_skins=False)
