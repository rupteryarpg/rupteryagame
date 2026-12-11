"""Base das heroínas (Arqueira e Druida), no estilo Synty dos outros heróis: proporções, tronco, cabeça com cílios e
lábios, cabelo (calota e mechas), capa curta nos ombros, braços, mãos e pernas."""
import math
import numpy as np
from builder import Section, X, Y, Z, norm, smoothstep, mixw
from characters import (Rig, LIMB_ANG, TORSO_ANG, HEAD_ANG, HEAD_F, shoe_key, build_shoe, build_leg, build_arm, hair_shell,
                        hairline)
from characters import build_head as ch_build_head
from wizard import strand, gomo

S_F = dict(hip_z=0.905, leg_x=0.09, knee_z=0.49, ankle_x=0.094, ankle_z=0.088, ball_y=-0.095, toe_y=-0.168,
           spine_z=1.005, spine1_z=1.115, spine2_z=1.24, neck_z=1.41, head_z=1.492, head_top=1.80,
           arm_x=0.155, arm_z=1.378, elbow_x=0.41, wrist_x=0.632, hand_end=0.75)
T_F = [(0.800, 0.070, 0.054, 0.060, 0, 0, 2.4), (0.850, 0.152, 0.086, 0.098, 0, 0, 2.6), (0.920, 0.168, 0.096, 0.118, 0, 0, 2.6),
       (1.000, 0.150, 0.086, 0.098, 0, 0, 2.6), (1.070, 0.130, 0.082, 0.082, 0, 0, 2.6), (1.150, 0.140, 0.090, 0.084, 0, 0, 2.6),
       (1.230, 0.150, 0.112, 0.088, 0, 0.004, 2.6), (1.300, 0.156, 0.104, 0.090, 0, 0.002, 2.6), (1.355, 0.158, 0.088, 0.088, 0, -0.004, 2.6),
       (1.400, 0.140, 0.072, 0.078, 0, -0.010, 2.6), (1.435, 0.060, 0.050, 0.054, 0, -0.010, 2.2)]
ARM_F = [(0.090, 0.050, 0.050, 0.050, -0.005, 0, 2.4), (0.150, 0.057, 0.054, 0.054, 0, 0, 2.4), (0.220, 0.050, 0.049, 0.049, 0, 0, 2.4),
         (0.300, 0.045, 0.045, 0.044, 0, 0, 2.4), (0.410, 0.037, 0.039, 0.040, 0, 0, 2.4), (0.470, 0.040, 0.042, 0.040, 0, 0, 2.4),
         (0.560, 0.033, 0.035, 0.034, 0, 0, 2.4), (0.635, 0.026, 0.030, 0.029, 0, 0, 2.4)]
LEG_F = [(0.960, 0.080, 0.080, 0.086, 0, 0, 2.4), (0.860, 0.090, 0.088, 0.100, 0.003, 0, 2.4),
         (0.730, 0.080, 0.080, 0.084, 0.005, 0.002, 2.4), (0.600, 0.068, 0.070, 0.068, 0.006, 0.004, 2.4),
         (0.485, 0.062, 0.064, 0.060, 0.006, 0.005, 2.4), (0.380, 0.061, 0.060, 0.063, 0.006, 0.003, 2.4),
         (0.250, 0.056, 0.056, 0.057, 0.006, 0.0, 2.4), (0.140, 0.054, 0.056, 0.056, 0.006, 0.0, 2.4),
         (0.090, 0.050, 0.050, 0.050, 0.006, 0.0, 2.4)]
HSC_F = 1.06


def tronco(B, rig, cor):
    tsec = Section((0, 0, 0), Z, X, -Y, T_F)
    B.loft('torso', tsec, [k[0] for k in T_F], TORSO_ANG, cor, rig.torso, cap0=cor(0, 0), cap1='skin')
    S = rig.S
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.04, 0.05, 0.047, 0.05, 0, -0.006, 2.2),
                                         (S['head_z'] + 0.02, 0.046, 0.043, 0.046, 0, -0.008, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.04, S['neck_z'] + 0.03, S['head_z'] + 0.02], LIMB_ANG, 'skin', rig.torso)
    return tsec


def cabeca(B, rig, S, brow, sc=HSC_F):
    """Cabeça feminina: queixo fino, olhos grandes com cílios, lábios, nariz pequeno."""
    return ch_build_head(B, S, rig, dict(rings=HEAD_F, scale=sc, nose=(0.18, 0.13, -0.122, 0.116, 0.018)),
                         dict(skin='skin', brow=brow, lashes=True, lips=True, brow_w=0.75, brow_dz=0.026, eye_k=1.16, mouth_z=0.093))


def calota(B, rig, hsec, cor, frente=0.212, lado=0.12, nuca=0.055, grossura=0.018, sc=HSC_F):
    t = hairline(frente * sc, lado * sc, nuca * sc, -0.009, lambda z, a: grossura + (0.006 if a > 70 else 0.0))
    hair_shell(B, hsec, hsec.hair_levels, t, cor, rig.bone('Head'))


def saia_pesos(rig, S, topo=0.1):
    """Saia ou barra de túnica: acompanha o quadril em cima e as coxas embaixo."""
    def w(p):
        x, y, z = p
        top = S['hip_z'] + topo
        wt = rig.torso(p)
        if z >= top:
            return wt
        k_leg = 0.28 + 0.55 * smoothstep(S['hip_z'], 0.15, z)
        side = smoothstep(-0.05, 0.05, x)

        def legw(L):
            t = smoothstep(S['knee_z'] + 0.08, S['knee_z'] - 0.12, z)
            return {L + 'UpLeg': 1 - t, L + 'Leg': t}
        wl = mixw((legw('Left'), side), (legw('Right'), 1 - side))
        wsk = mixw((wl, k_leg), ({'Hips': 1.0}, 1 - k_leg))
        b = smoothstep(top, S['hip_z'] - 0.02, z)
        return mixw((wt, 1 - b), (wsk, b))
    return w


def capinha(B, rig, tsec, cor, barra, z0=1.25, bojo=0.085, t0=0.026, gola=1.475):
    """Capa curta fechada nos ombros (como a do Mago), barra de outra cor embaixo."""
    cang = [0, 22, 45, 68, 90, 112, 135, 158, 180, 202, 225, 248, 270, 292, 315, 338]

    def zhem(a):
        return z0 + bojo * math.sin(math.radians(a)) ** 2

    def cring(zf, t):
        return np.array([tsec.ring(zf(a), [a], t)[0][0] for a in cang])
    levels = [(lambda a: zhem(a), t0), (lambda a: zhem(a) + 0.03, t0 - 0.002), (lambda a: 1.36, t0 - 0.004),
              (lambda a: 1.395, t0 - 0.006), (lambda a: 1.432, t0 - 0.008)]
    rings = [cring(zf, t) for zf, t in levels]
    cents = [np.array([0, -0.004, r[:, 2].mean()]) for r in rings]
    top = np.array([[0.064 * math.sin(math.radians(a)), -0.06 * math.cos(math.radians(a)) + 0.006, gola] for a in cang])
    rings.append(top)
    cents.append(np.array([0, 0.0, gola]))
    B.loft_pts('cape', rings, cents, lambda i, j: barra if i == 0 else cor, rig.torso, closed=True)


def bracos(B, S, rig, ss, ts, cols, cap='skin'):
    for side in (1, -1):
        build_arm(B, S, rig, side, ARM_F, ss, ts, cols, cap)


def pernas(B, S, rig, zs, ts, cols, bota, sola, cano=0.19):
    for side in (1, -1):
        build_leg(B, S, rig, side, LEG_F, zs, ts, cols)
        SK = [shoe_key(-0.062, 0.034, 0.075), shoe_key(-0.052, 0.042, cano), shoe_key(-0.010, 0.046, cano + 0.004),
              shoe_key(0.030, 0.048, 0.098), shoe_key(0.085, 0.050, 0.068), shoe_key(0.130, 0.046, 0.054),
              shoe_key(0.162, 0.034, 0.044)]
        SO = [shoe_key(-0.066, 0.038, 0.03, 0.0, 6), shoe_key(-0.055, 0.047, 0.03, 0.0, 6), shoe_key(0.0, 0.051, 0.03, 0.0, 6),
              shoe_key(0.085, 0.055, 0.03, 0.0, 6), shoe_key(0.14, 0.050, 0.03, 0.0, 6), shoe_key(0.166, 0.039, 0.03, 0.0, 6)]
        build_shoe(B, S, rig, side, SK, bota, SO, sola)


def peso_cabelo(rig, S):
    """Mechas que descem do crânio: na cabeça em cima, no peito/costas (Spine2) embaixo."""
    def w(p):
        k = smoothstep(S['neck_z'] + 0.06, S['neck_z'] - 0.1, p[2])
        return mixw(({'Head': 1.0}, 1 - k), ({'Spine2': 1.0}, k))
    return w


def tranca(B, part, pts, raio, cor, wfn, seed=0, fim=None):
    """Trança: gomos alternados ao longo do caminho, cada vez menores; laço e pontinha no fim."""
    P = [np.asarray(p, float) for p in pts]
    seg = []
    for a, b in zip(P[:-1], P[1:]):
        seg.append(np.linalg.norm(b - a))
    tot = sum(seg)
    n = max(6, int(tot / (raio * 1.25)))
    for k in range(n):
        u = (k + 0.5) / n * tot
        i = 0
        while i < len(seg) - 1 and u > seg[i]:
            u -= seg[i]
            i += 1
        f = min(1.0, u / max(seg[i], 1e-6))
        c = P[i] + (P[i + 1] - P[i]) * f
        d = norm(P[i + 1] - P[i])
        lado = norm(np.cross(d, X if abs(d[0]) < 0.9 else Y)) * (1 if k % 2 else -1)
        r = raio * (1.0 - 0.35 * k / n)
        gomo(B, part, c + lado * r * 0.28, (r, r, r * 1.15), cor, wfn, seed=seed + k, jitter=0.08)
    if fim is not None:
        laco, ponta = fim
        c = P[-1]
        d = norm(P[-1] - P[-2])
        gomo(B, part, c, (raio * 0.55, raio * 0.55, raio * 0.4), laco, wfn, seed=seed + 50, jitter=0.04)
        strand(B, part, [c, c + d * raio * 1.4, c + d * raio * 2.6], [raio * 1.3, raio * 1.1, 0], [raio * 0.7, raio * 0.6, 0], ponta, wfn,
               norm(np.cross(d, X)))
