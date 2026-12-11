"""Mede as juntas de um monstro do Meshy em pose T (mãos abertas ou garras) e escreve meshy/<Nome>.json.
Uso: python3 medir_monstro.py <Nome> '<json de ajustes>' [pasta das vistas]
Entrada: <pasta>/o_<Nome>_V.npy e as vistas o_<Nome>_frente.png / _lado.png (feitas por vistas_orig.py).
Ajustes (todos opcionais): _arm_z (altura do braço depois da escala, 1.415), _punho (do pulso à ponta dos dedos, antes de
encurtar o braço), _mao (onde a ponta da mão fica depois de encurtar; 0 = não encurta), _ombro, _cotovelo (fração do
ombro ao pulso), _quadril, _joelho, _tornozelo (alturas), _perna_x, coluna (dict com spine_z..head_top) e qualquer chave
do json do meshy_prep (armas, mangas, brilho...). Grava também <pasta>/j_<Nome>.jpg com as juntas por cima das vistas."""
import numpy as np, json, sys, os

nome = sys.argv[1]
extra = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
PASTA = sys.argv[3] if len(sys.argv) > 3 else '/home/claude/mago/r'
ARM_Z = extra.pop('_arm_z', 1.415)
V0 = np.load(f'{PASTA}/o_{nome}_V.npy').astype(float)
z0min, z0max = V0[:, 2].min(), V0[:, 2].max()
V = V0.copy()
V[:, 2] -= z0min


def braco_z(V):
    xm = np.abs(V[:, 0]).max()
    m = (np.abs(V[:, 0]) > 0.72 * xm) & (np.abs(V[:, 0]) < 0.86 * xm)
    return float((V[m, 2].min() + V[m, 2].max()) / 2)


s = ARM_Z / braco_z(V)
V *= s
H = float(V[:, 2].max())
m = (V[:, 2] > 0.55 * H) & (V[:, 2] < 0.70 * H) & (np.abs(V[:, 0]) < 0.2)
cx = (np.percentile(V[m, 0], 5) + np.percentile(V[m, 0], 95)) / 2
cy = (np.percentile(V[m, 1], 5) + np.percentile(V[m, 1], 95)) / 2
cy = extra.pop('_cy', cy / s) * s if '_cy' in extra else cy
V[:, 0] -= cx
V[:, 1] -= cy
x, y, z = V.T
k = ARM_Z / 1.412
he = float((x.max() - x.min()) / 2)


def fatia(x0, x1):
    mm = (x > x0) & (x < x1)
    return float((y[mm].min() + y[mm].max()) / 2), float((z[mm].min() + z[mm].max()) / 2)


punho = extra.pop('_punho', 0.2)
pulso_x = he - punho
ya, za = fatia(pulso_x - 0.10, pulso_x - 0.02)
za = extra.pop('_braco_z', za)
ya = extra.pop('_braco_y', ya)
ombro_x = extra.pop('_ombro', 0.20 * k)
cot_x = ombro_x + (pulso_x - ombro_x) * extra.pop('_cotovelo', 0.47)
pe = (z < 0.10) & (x > 0.03)
px = extra.pop('_perna_x', float(np.median(x[pe])))
ymin, ymax = float(y[pe].min()), float(y[pe].max())
per = (z > 0.14) & (z < 0.24) & (x > 0.03) & (np.abs(x - px) < 0.09) & (y > ymin) & (y < ymax + 0.02)
ty = float(np.median(y[per])) if per.sum() > 20 else float(ymax - 0.08)
ty = extra.pop('_perna_y', ty)
qz = extra.pop('_quadril', 0.93 * k)
jz = extra.pop('_joelho', 0.49 * k)
tz = extra.pop('_tornozelo', 0.105 * k)
L = {'ombro': [ombro_x, ya, za], 'cotovelo': [cot_x, ya, za], 'pulso': [pulso_x, ya, za], 'mao': [he, ya, za],
     'quadril': [px, ty, qz], 'joelho': [px, ty, jz], 'tornozelo': [px, ty, tz],
     'bola': [px, ty + (ymin - ty) * 0.6, 0.03], 'dedo': [px, ymin + 0.02, 0.02]}
col = {'spine_z': round(1.03 * k, 4), 'spine1_z': round(1.15 * k, 4), 'spine2_z': round(1.28 * k, 4),
       'neck_z': round(1.50 * k, 4), 'head_z': round(1.575 * k, 4), 'head_top': round(H, 4), 'y': round(ya, 4)}
col.update(extra.pop('coluna', {}))
cfg = {'fonte': f'fonte/{nome}_meshy.glb', 'altura': round(H, 4), 'tris': 18000, 'textura': 2048, 'uv': 'xatlas',
       'lados': {'L': {a: [round(float(c), 4) for c in b] for a, b in L.items()}}, 'espelho': True,
       'coluna': col, 'torcao': {'L': 0, 'R': 0}}
ALVO = extra.pop('_mao', 0.96)
kb = (ALVO - ombro_x) / (he - ombro_x) if ALVO > 0 else 1.0
for a in ('cotovelo', 'pulso', 'mao'):
    cfg['lados']['L'][a][0] = round(ombro_x + (L[a][0] - ombro_x) * kb, 4)
cfg['bracos'] = {'ombro': round(ombro_x, 4), 'k': round(kb, 4)}
cfg.update(extra)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'meshy', nome + '.json')
open(out, 'w').write(json.dumps(cfg, indent=1) + '\n')
print(nome, 'altura %.3f' % H, 'meia envergadura %.3f' % he, 'pulso %.3f -> %.3f' % (pulso_x, cfg['lados']['L']['pulso'][0]),
      'braço y,z %.3f %.3f' % (ya, za), 'pé x %.3f y[%.3f,%.3f] perna y %.3f' % (px, ymin, ymax, ty), 'k braço %.3f' % kb)

# conferência: juntas (antes de encurtar o braço) por cima das vistas de frente e de lado
try:
    from PIL import Image, ImageDraw
    esc = 1000.0 / ((z0max - z0min) * 1.08)
    zc = (z0min + z0max) / 2
    def raw(p):
        return np.array([(p[0] + cx) / s, (p[1] + cy) / s, p[2] / s + z0min])
    pts = dict(L)
    for kk in ('spine_z', 'spine1_z', 'spine2_z', 'neck_z', 'head_z'):
        pts[kk] = [0.0, col['y'], col[kk]]
    ims = []
    for vista, ax in (('frente', 0), ('lado', 1)):
        im = Image.open(f'{PASTA}/o_{nome}_{vista}.png').convert('RGB')
        d = ImageDraw.Draw(im)
        for nm, p in pts.items():
            for sx in ((1, -1) if nm in L and ax == 0 else (1,)):
                r = raw([p[0] * sx, p[1], p[2]])
                u, v = 450 + r[ax] * esc, 500 - (r[2] - zc) * esc
                c = (255, 40, 40) if nm in L else (40, 120, 255)
                d.ellipse([u - 5, v - 5, u + 5, v + 5], outline=c, width=2)
        ims.append(im)
    W = Image.new('RGB', (1800, 1000))
    W.paste(ims[0], (0, 0)); W.paste(ims[1], (900, 0))
    W.save(f'{PASTA}/j_{nome}.jpg', quality=85)
except Exception as e:
    print('sem conferência:', e)
