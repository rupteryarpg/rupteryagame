"""Ícones dos itens a partir das armas que os heróis usam (modelos do Meshy em meshy/fonte): python3 icones_meshy.py [nomes...]
Grava out/itens/icons/<ícone>.png (256 px, fundo transparente) no lugar do ícone do kit antigo e a lista dos ícones
feitos em meshy/icones_meshy.json (o itensbuild.py icons não refaz esses). Depois: python3 build_atlas.py.

Cada item usa o modelo da arma do herói da classe; as variações (raridades e conjuntos) mudam a cor de partes da
textura (cristal, madeira, metal, cabo) sem gerar modelo novo. Os originais do Meshy (meshy/fonte) não vão para o git.
"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector, Matrix
import bl_common as bc
import itensbuild as IB

RAIZ = os.path.dirname(os.path.abspath(__file__))
FONTE = os.path.join(RAIZ, 'meshy', 'fonte')
LISTA = os.path.join(RAIZ, 'meshy', 'icones_meshy.json')

# seletores de cor da textura: ('matiz', de, até, saturação mínima) em graus, ('cinza', saturação máxima), ('tudo',)
MADEIRA, OURO, COURO = ('matiz', 5, 36, 0.2), ('matiz', 36, 62, 0.3), ('matiz', 5, 45, 0.2)
ROXO, VERDE, FOLHA, RUBRO = ('matiz', 250, 305, 0.2), ('matiz', 100, 165, 0.2), ('matiz', 60, 100, 0.2), ('matiz', 312, 12, 0.25)
ACO = ('cinza', 0.2)
CRISTAL_D = ('matiz', 100, 200, 0.05)      # o cristal do cajado do Druida é um verde bem claro
# operações: ('matiz', graus, x saturação, x valor) troca só o matiz; ('tinta', graus, saturação, x valor) pinta por
# cima mantendo o claro-escuro; ('ajuste', x saturação, x valor)


def _arma(arq, regras=(), incl=40, giro=0, cima=1, dx=0.0, dy=0.0, larg=1.0, vira=False, corte=None):
    return dict(arq=arq, regras=regras, incl=incl, giro=giro, cima=cima, dx=dx, dy=dy, larg=larg, vira=vira, corte=corte)


def _braco(heroi, regras=(), corte=0.6):
    """Antebraço e mão do herói (do modelo original, em T e de mãos vazias): as faixas do Monge e as manoplas do
    Guerreiro. corte: fração da distância do centro até a ponta da mão a partir da qual o braço entra no ícone."""
    return [_arma(heroi, regras, incl=42, corte=corte)]


def _adagas(r_tanto=(), r_kunai=()):
    return [_arma('Tanto', r_tanto, incl=34, dx=-0.16), _arma('Kunai', r_kunai, incl=-34, dx=0.16, dy=-0.04)]


ICONES = {
    # Mago
    'SM_Item_Staff_Ember_01': [_arma('Cajado_Mago', [(ROXO, ('matiz', 22, 1.05, 1.1))])],
    'SM_Item_Staff_Eclipse_01': [_arma('Cajado_Mago', [(MADEIRA, ('ajuste', 0.6, 0.56)), (ROXO, ('matiz', 352, 1.0, 1.0))])],
    'SM_Set_Vigilia_Arma_01': [_arma('Cajado_Mago', [(MADEIRA, ('tinta', 262, 0.2, 1.3)), (ROXO, ('ajuste', 1.0, 1.12))])],
    'SM_Item_Staff_Bone_01': [_arma('CajadoNecro', [(RUBRO, ('matiz', 140, 0.9, 1.2)), (ACO, ('ajuste', 1.0, 1.55))])],
    # Druida
    'SM_Item_Staff_Branch_01': [_arma('Cajado_Druida')],
    'SM_Item_Staff_Crystal_01': [_arma('Cajado_Druida', [(CRISTAL_D, ('tinta', 152, 0.78, 0.95)), (MADEIRA, ('ajuste', 1.0, 0.72))])],
    'SM_Item_Staff_Winter_01': [_arma('Cajado_Druida', [(MADEIRA, ('tinta', 196, 0.26, 1.2)), (OURO, ('tinta', 196, 0.2, 1.25)),
                                                         (FOLHA, ('tinta', 186, 0.22, 1.35)), (CRISTAL_D, ('tinta', 198, 0.5, 1.1))])],
    'SM_Set_Bosque_Arma_01': [_arma('Cajado_Druida', [(MADEIRA, ('tinta', 96, 0.42, 0.88)), (OURO, ('tinta', 96, 0.4, 0.95)),
                                                       (CRISTAL_D, ('tinta', 58, 0.75, 1.0))])],
    # Guerreiro
    'SM_Item_Sword_Long_01': [_arma('Espada')],
    'SM_Item_Sword_Oath_01': [_arma('Espada', [(ACO, ('tinta', 44, 0.36, 1.2)), (COURO, ('matiz', 356, 1.3, 1.0))])],
    'SM_Item_Sword_Executioner_01': [_arma('Espada', [(ACO, ('ajuste', 1.0, 0.5)), (COURO, ('matiz', 356, 1.3, 0.8))], larg=1.35)],
    'SM_Set_Bastiao_Arma_01': [_arma('Espada', [(ACO, ('tinta', 215, 0.1, 1.06)), (COURO, ('matiz', 220, 1.5, 1.0))])],
    'SM_Item_Shield_Star_01': [_arma('Escudo', incl=0, giro=24)],
    'SM_Item_Shield_Tomb_01': [_arma('Escudo', [(RUBRO, ('tinta', 100, 0.07, 1.5)), (OURO, ('tinta', 70, 0.1, 0.9))], incl=0, giro=24)],
    'SM_Set_Bastiao_Sec_01': [_arma('Escudo', [(RUBRO, ('matiz', 222, 1.05, 1.12))], incl=0, giro=24)],
    # Arqueira
    'SM_Item_Bow_Long_01': [_arma('Arco', incl=32)],
    'SM_Item_Bow_Grove_01': [_arma('Arco', [(('matiz', 5, 50, 0.2), ('tinta', 82, 0.42, 0.95))], incl=32)],
    'SM_Item_Bow_Twin_01': [_arma('Arco', [(('matiz', 5, 50, 0.2), ('tinta', 190, 0.3, 1.2))], incl=32, dx=-0.12),
                            _arma('Arco', [(('matiz', 5, 50, 0.2), ('tinta', 190, 0.3, 1.2))], incl=32, dx=0.12, dy=-0.1)],
    'SM_Set_Falcao_Arma_01': [_arma('Arco', [(('matiz', 5, 50, 0.2), ('tinta', 68, 0.3, 1.3))], incl=32)],
    # Cowboy
    'SM_Item_Revolver_01': [_arma('Revolver', incl=62, vira=True)],
    'SM_Item_Revolver_Silver_01': [_arma('Revolver', [(ACO, ('ajuste', 1.0, 1.7)), (COURO, ('tinta', 44, 0.14, 1.6))], incl=62, vira=True)],
    'SM_Item_Revolver_Storm_01': [_arma('Revolver', [(ACO, ('tinta', 215, 0.2, 1.0)), (COURO, ('matiz', 226, 1.2, 0.9))], incl=62, vira=True)],
    'SM_Set_Crepusculo_Arma_01': [_arma('Revolver', [(ACO, ('tinta', 280, 0.06, 1.45)), (COURO, ('matiz', 332, 0.8, 1.1))], incl=62, vira=True)],
    # Ninja
    'SM_Item_Daggers_Twin_01': _adagas(),
    'SM_Item_Daggers_Viper_01': _adagas([(ACO, ('tinta', 110, 0.45, 1.15)), (ROXO, ('matiz', 122, 1.0, 0.8))],
                                        [(ACO, ('tinta', 110, 0.45, 1.15)), (RUBRO, ('matiz', 122, 1.0, 0.8))]),
    'SM_Item_Daggers_Crimson_01': _adagas([(ACO, ('tinta', 356, 0.5, 1.0)), (ROXO, ('matiz', 350, 1.1, 0.6))],
                                          [(ACO, ('tinta', 356, 0.5, 1.0)), (RUBRO, ('matiz', 350, 1.1, 0.6))]),
    'SM_Set_Lua_Arma_01': _adagas([(ACO, ('tinta', 316, 0.38, 1.25)), (ROXO, ('matiz', 300, 1.0, 0.9))],
                                  [(ACO, ('tinta', 316, 0.38, 1.25)), (RUBRO, ('matiz', 300, 1.0, 0.9))]),
    'SM_Item_Shuriken_01': [_arma('Kunai', incl=-34, dx=-0.2, dy=-0.03), _arma('Kunai', incl=0), _arma('Kunai', incl=34, dx=0.2, dy=-0.03)],
    # Monge (luta com as mãos) e as manoplas, que são as do Guerreiro com outro metal
    'SM_Item_Wraps_01': _braco('Monge'),
    'SM_Item_Bracers_Jade_01': _braco('Guerreiro', [(ACO, ('tinta', 152, 0.5, 1.0))], corte=0.56),
    'SM_Item_Bracers_Thunder_01': _braco('Guerreiro', [(ACO, ('tinta', 214, 0.5, 1.0))], corte=0.56),
    'SM_Set_Lotus_Arma_01': _braco('Guerreiro', [(ACO, ('tinta', 44, 0.6, 1.1))], corte=0.56),
}


def _hsv(rgb):
    r, g, b = rgb[:, 0], rgb[:, 1], rgb[:, 2]
    mx, mn = rgb.max(1), rgb.min(1)
    d = mx - mn
    dd = np.where(d > 1e-6, d, 1.0)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) / 6.0
    h = np.where(d > 1e-6, h, 0.0)
    return h, np.where(mx > 1e-6, d / np.where(mx > 1e-6, mx, 1.0), 0.0), mx


def _rgb(h, s, v):
    i = np.floor(h * 6).astype(int) % 6
    f = h * 6 - np.floor(h * 6)
    p, q, t = v * (1 - s), v * (1 - f * s), v * (1 - (1 - f) * s)
    r = np.choose(i, [v, q, p, p, t, v])
    g = np.choose(i, [t, v, v, q, p, p])
    b = np.choose(i, [p, p, t, v, v, q])
    return np.stack([r, g, b], 1)


def recolorir(img, regras):
    px = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    c = px.reshape(-1, 4)
    h0, s0, v0 = _hsv(c[:, :3].astype(np.float64))
    h, s, v = h0.copy(), s0.copy(), v0.copy()
    for sel, op in regras:
        if sel[0] == 'matiz':
            m = (((h0 * 360 - sel[1]) % 360) <= ((sel[2] - sel[1]) % 360)) & (s0 >= sel[3]) & (v0 > 0.04)
        elif sel[0] == 'cinza':
            m = s0 < sel[1]
        else:
            m = np.ones(len(h0), bool)
        if op[0] == 'matiz':
            h[m], s[m], v[m] = op[1] / 360.0, np.clip(s0[m] * op[2], 0, 1), np.clip(v0[m] * op[3], 0, 1)
        elif op[0] == 'tinta':
            h[m], s[m], v[m] = op[1] / 360.0, op[2], np.clip(v0[m] * op[3], 0, 1)
        else:
            s[m], v[m] = np.clip(s0[m] * op[1], 0, 1), np.clip(v0[m] * op[2], 0, 1)
    c[:, :3] = _rgb(h, s, v)
    img.pixels.foreach_set(c.ravel())
    img.update()


def _importar(parte, D, R, U):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(FONTE, parte['arq'] + '_meshy.glb'))
    novos = [o for o in bpy.data.objects if o not in antes]
    ms = [o for o in novos if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms:
        o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for x in novos:
        if x is not o and x.name in bpy.data.objects:
            bpy.data.objects.remove(x, do_unlink=True)
    if parte['regras']:
        for mat in o.data.materials:
            bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            tex = bsdf.inputs['Base Color'].links[0].from_node
            while tex.type != 'TEX_IMAGE':
                tex = next(l.from_node for s in tex.inputs for l in s.links)
            tex.image = tex.image.copy()
            recolorir(tex.image, parte['regras'])
    me = o.data
    if parte['corte'] is not None:                  # só o que fica além do corte no braço esquerdo (x positivo)
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(me)
        limite = parte['corte'] * max(v.co.x for v in bm.verts)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x < limite], context='VERTS')
        bm.to_mesh(me)
        bm.free()
        me.update()
    co = np.zeros(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    c = (co.min(0) + co.max(0)) / 2
    w, v = np.linalg.eigh(np.cov((co - co.mean(0))[::max(1, len(co) // 20000)].T))
    a1, a2 = v[:, 2], v[:, 1]                       # eixo comprido e eixo médio da peça
    if (a1[0] < 0) if parte['corte'] is not None else (a1[2] < 0):
        a1 = -a1                                    # nos modelos do Meshy a ponta fica para cima; no braço, a mão
    if not parte['cima']:
        a1 = -a1
    if parte['vira']:
        a2 = -a2
    a3 = np.cross(a2, a1)
    Ml = Matrix((Vector(a2), Vector(a1), Vector(a3))).transposed()      # direita, cima e frente da peça
    Mw = Matrix((R, U, D)).transposed()
    M = Matrix.Rotation(math.radians(-parte['incl']), 3, D) @ Matrix.Rotation(math.radians(parte['giro']), 3, U) @ Mw @ Ml.inverted()
    if parte['larg'] != 1.0:                        # peça mais larga (o montante): estica só de lado e de frente
        X = co - c
        X = X + (parte['larg'] - 1.0) * (np.outer(X @ a2, a2) + np.outer(X @ a3, a3))
        me.vertices.foreach_set('co', (X + c).astype(np.float32).ravel())
        me.update()
    alt = float(np.ptp((co - c) @ a1))
    o.rotation_mode = 'XYZ'
    o.matrix_world = Matrix.Translation(R * (parte['dx'] * alt) + U * (parte['dy'] * alt) - M @ Vector(c)) @ M.to_4x4()
    for p in me.polygons:
        p.use_smooth = False
    return o


def render(nomes=None):
    sc = bc.reset_scene()
    tam = int(os.environ.get('TAM', 256))
    cam = IB.studio(sc, samples=int(os.environ.get('SAMPLES', 64)), size=tam * 2)
    D, R, U = IB.cam_basis()
    saida = os.environ.get('ICONES_SAIDA', IB.ICONS)
    os.makedirs(saida, exist_ok=True)
    for nome, partes in ICONES.items():
        if nomes and nome not in nomes:
            continue
        for o in list(bpy.data.objects):
            if o.name not in ('cam', 'key', 'fill', 'rim'):
                bpy.data.objects.remove(o, do_unlink=True)
        objs = [_importar(p, D, R, U) for p in partes]
        bpy.context.view_layer.update()
        xs, ys = [], []
        for o in objs:
            co = np.zeros(len(o.data.vertices) * 3, dtype=np.float32)
            o.data.vertices.foreach_get('co', co)
            w = co.reshape(-1, 3) @ np.array(o.matrix_world.to_3x3()).T + np.array(o.matrix_world.translation)
            xs += [float((w @ np.array(R)).min()), float((w @ np.array(R)).max())]
            ys += [float((w @ np.array(U)).min()), float((w @ np.array(U)).max())]
        centro = R * ((min(xs) + max(xs)) / 2) + U * ((min(ys) + max(ys)) / 2)
        cam.location = centro + D * 20
        cam.rotation_euler = (-D).to_track_quat('-Z', 'Y').to_euler()
        cam.data.ortho_scale = max(max(xs) - min(xs), max(ys) - min(ys)) * 1.1
        caminho = os.path.join(saida, nome + '.png')
        sc.render.filepath = caminho
        bpy.ops.render.render(write_still=True)
        from PIL import Image
        Image.open(caminho).resize((tam, tam), Image.LANCZOS).save(caminho)
        print('ICONE', nome, [p['arq'] for p in partes], flush=True)
    if not nomes and 'ICONES_SAIDA' not in os.environ:
        json.dump(sorted(ICONES), open(LISTA, 'w'), indent=1)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    render(args or None)
