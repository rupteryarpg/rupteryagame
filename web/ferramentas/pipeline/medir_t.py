"""Mede as juntas de um boneco do Meshy em pose T (punhos fechados) e escreve meshy/<Nome>.json."""
import numpy as np, json, sys
nome = sys.argv[1]; extra = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
ARM_Z = extra.pop('_arm_z', 1.415)
V = np.load(f'/home/claude/mago/r/o_{nome}_V.npy').astype(float)
V[:, 2] -= V[:, 2].min()
def braco_z(V):
    xm = np.abs(V[:, 0]).max(); m = (np.abs(V[:, 0]) > 0.72 * xm) & (np.abs(V[:, 0]) < 0.86 * xm)
    return float((V[m, 2].min() + V[m, 2].max()) / 2)
s = ARM_Z / braco_z(V); V *= s; H = float(V[:, 2].max())
m = (V[:, 2] > 0.55 * H) & (V[:, 2] < 0.70 * H) & (np.abs(V[:, 0]) < 0.2)
V[:, 0] -= (np.percentile(V[m, 0], 5) + np.percentile(V[m, 0], 95)) / 2
V[:, 1] -= (np.percentile(V[m, 1], 5) + np.percentile(V[m, 1], 95)) / 2
x, y, z = V.T; k = ARM_Z / 1.412
he = float((x.max() - x.min()) / 2)
def fatia(x0, x1):
    mm = (x > x0) & (x < x1); return float((y[mm].min() + y[mm].max()) / 2), float((z[mm].min() + z[mm].max()) / 2)
pulso_x = he - 0.105 * k
ya, za = fatia(pulso_x - 0.08, pulso_x - 0.02)
ym, zm = fatia(pulso_x + 0.02, he - 0.01)
ombro_x = 0.20 * k; cot_x = ombro_x + (pulso_x - ombro_x) * 0.47
pe = (z < 0.10) & (x > 0.03)
px = float(np.median(x[pe])); ymin, ymax = float(y[pe].min()), float(y[pe].max())
per = (z > 0.14) & (z < 0.24) & (x > 0.03) & (np.abs(x - px) < 0.09) & (y > ymin) & (y < ymax + 0.02)
ty = float(np.median(y[per])) if per.sum() > 20 else float(ymax - 0.08)
qz = 0.93 * k
L = {'ombro': [ombro_x, ya, za], 'cotovelo': [cot_x, ya, za], 'pulso': [pulso_x, ya, za], 'mao': [he, ya, za],
     'quadril': [px, ty, qz], 'joelho': [px, ty, 0.49 * k], 'tornozelo': [px, ty, 0.105 * k],
     'bola': [px, ty + (ymin - ty) * 0.6, 0.03], 'dedo': [px, ymin + 0.02, 0.02]}
cfg = {'fonte': f'fonte/{nome}_meshy.glb', 'altura': round(H, 4), 'tris': 18000, 'textura': 2048, 'uv': 'xatlas',
       'lados': {'L': {a: [round(float(c), 4) for c in b] for a, b in L.items()}}, 'espelho': True,
       'coluna': {'spine_z': round(1.03 * k, 4), 'spine1_z': round(1.15 * k, 4), 'spine2_z': round(1.28 * k, 4),
                  'neck_z': round(1.50 * k, 4), 'head_z': round(1.575 * k, 4), 'head_top': round(1.86 * k, 4), 'y': round(ya, 4)},
       'torcao': {'L': 0, 'R': 0}}
ALVO = extra.pop('_mao', 0.90)
kb = (ALVO - ombro_x) / (he - ombro_x) if ALVO > 0 else 1.0
for a in ('cotovelo', 'pulso', 'mao'):
    cfg['lados']['L'][a][0] = round(ombro_x + (L[a][0] - ombro_x) * kb, 4)
cfg['bracos'] = {'ombro': round(ombro_x, 4), 'k': round(kb, 4)}
cfg.update(extra)
out = f'/home/claude/rupteryagame/web/ferramentas/pipeline/meshy/{nome}.json'
s_ = json.dumps(cfg, indent=1)
open(out, 'w').write(s_ + '\n')
print(nome, 'altura %.3f' % H, 'mão até %.3f' % he, 'braço y,z %.3f %.3f' % (ya, za), 'pé x %.3f y[%.3f,%.3f] perna y %.3f' % (px, ymin, ymax, ty))
