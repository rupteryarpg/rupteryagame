"""Poses resolvidas para os heróis novos (Guerreiro, Arqueira, Druida): cada braço é resolvido para alcançar alvos
(posição de um ponto do osso e direção de um eixo do osso), com limites de articulação. O resultado fica em
cache/<nome>_poses.json, com o hash das entradas: refazer o modelo não refaz o que não mudou."""
import os, json, hashlib
import numpy as np
from builder import norm
from toolkit import Pose, solve
from wanims import WBASE

DIR = os.path.dirname(os.path.abspath(__file__))
LIM = {}
for s in ('L', 'R'):
    LIM.update({'arm' + s: (-80, 200), 'down' + s: (-50, 135), 'elbow' + s: (0, 150), 'twist' + s: (-115, 115),
                'wrist' + s: (-80, 80), 'dev' + s: (-40, 40)})
BRACO = {1: ['armL', 'downL', 'elbowL', 'twistL', 'wristL', 'devL'], -1: ['armR', 'downR', 'elbowR', 'twistR', 'wristR', 'devR']}


def _lim(p, names):
    return sum(max(0.0, LIM[n][0] - p[n]) ** 2 + max(0.0, p[n] - LIM[n][1]) ** 2 for n in names if n in p and n in LIM)


def _enc(v):
    if isinstance(v, (list, tuple)):
        return [_enc(x) for x in v]
    if isinstance(v, np.ndarray):
        return [round(float(x), 5) for x in v.ravel()]
    if isinstance(v, float):
        return round(v, 5)
    return v


class Poser:
    """P(tag, base, L=[...], R=[...]) -> pose dict. Restrições:
    ('p', osso, ponto_no_repouso, ponto_no_mundo, peso)  e  ('d', osso, eixo_no_repouso, eixo_no_mundo, peso).
    nL / nR: parâmetros resolvidos de cada braço (padrão: os seis do braço)."""

    def __init__(self, S, nome):
        self.B = Pose(S)
        self.cf = os.path.join(DIR, 'cache', f'{nome}_poses.json')
        try:
            self.cache = json.load(open(self.cf))
        except Exception:
            self.cache = {}
        self.erros = {}

    def custo(self, cons, names):
        B = self.B

        def cost(fk, p):
            hz = p['hz'] if 'hz' in p else B.plant(dict(WBASE, **{k: v for k, v in p.items() if k != 'xtra'}))
            e = 0.0
            for c in cons:
                if c[0] == 'p':
                    _, bone, rest, tgt, w = c
                    q = Pose.point(fk, bone, rest) + np.array([0.0, 0.0, hz])
                    e += w * float(np.sum((q - np.asarray(tgt, float)) ** 2))
                else:
                    _, bone, rv, tv, w = c
                    d = fk[bone][0] @ np.asarray(rv, float)
                    e += w * float(np.sum((d - norm(np.asarray(tv, float))) ** 2))
            return e + 0.01 * _lim(p, names)
        return cost

    def __call__(self, tag, base, L=None, R=None, nL=None, nR=None, restarts=6, spread=35.0):
        key = json.dumps([{k: round(float(v), 4) for k, v in base.items()}, _enc(L), _enc(R), nL, nR], sort_keys=True)
        h = hashlib.md5(key.encode()).hexdigest()
        rec = self.cache.get(tag)
        if rec and rec.get('h') == h:
            self.erros[tag] = rec.get('f', 0.0)
            return dict(rec['p'])
        p = dict(base)
        pior = 0.0
        for side, cons, names in ((1, L, nL), (-1, R, nR)):
            if not cons:
                continue
            names = list(names or BRACO[side])
            p, f = solve(self.B, p, names, self.custo(cons, names), restarts=restarts, spread=spread)
            pior = max(pior, f)
        print('POSE', tag, round(pior, 5))
        self.cache[tag] = {'h': h, 'p': p, 'f': pior}
        self.erros[tag] = pior
        os.makedirs(os.path.dirname(self.cf), exist_ok=True)
        json.dump(self.cache, open(self.cf, 'w'), indent=0, sort_keys=True)
        return dict(p)


def trapezio(u, r=0.15):
    """Fração percorrida com velocidade em trapézio (acelera em r, mantém, freia em r)."""
    u = min(1.0, max(0.0, u))
    v = 1.0 / (1.0 - r)
    if u < r:
        return v * u * u / (2 * r)
    if u > 1 - r:
        return 1.0 - v * (1 - u) ** 2 / (2 * r)
    return v * (u - r / 2)


def inverso(f, y, a=0.0, b=1.0, n=60):
    """u em [a, b] com f(u) = y (f crescente)."""
    for _ in range(n):
        m = (a + b) / 2
        if f(m) < y:
            a = m
        else:
            b = m
    return (a + b) / 2
