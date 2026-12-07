"""Arqueira (estilo Synty, câmera de cima): arco longo na mão esquerda, aljava nas costas, trança ruiva no ombro.
Clipes: Idle, Walk, Run, Aim (mira, flecha encaixada), Shoot (solta, pega outra na aljava e encaixa), Recuo (atira e salta
para trás), Leque (cinco flechas em leque), Chuva (atira para o céu), Hit, Die (larga o arco).
Ossos extras: 'Arco' (filho da LeftHand) e 'Corda' (filho do Arco: o meio da corda, que a mão direita puxa).
A flecha na mão é desenhada pelo jogo, do soquete 'Nock' (corda) até o 'ArrowRest' (apoio no arco)."""
import math
import numpy as np
from builder import Builder, Section, X, Y, Z, norm, smoothstep, mixw
from characters import Rig, LIMB_ANG, TORSO_ANG, bar, rrect
from wizard import strand, gomo, tube_along
from toolkit import grip_hand, grip_point, Pose, interp, kpose, drop_item
from wanims import WBASE
from anims import WALK, RUN
from char_goblin import strap_band
from feminino import (S_F, T_F, HSC_F, tronco, cabeca, calota, capinha, bracos, pernas, peso_cabelo, tranca, saia_pesos)
from herois_pose import Poser

NAME = 'Arqueira'
PAL = {
    'skin': '#e3ab84', 'skin_line': '#b97c5a', 'lips': '#b65a4e', 'mouth': '#6e3a33', 'brow': '#7a3418',
    'eye_white': '#f2eee6', 'eye_dark': '#1d1612',
    'hair': '#b9532b', 'hair_d': '#8f3c1e', 'hair_l': '#d2723f',
    'cloak': '#3f6e3a', 'cloak_d': '#2c5029', 'cloak_l': '#5a8d4c',
    'leather': '#8a5a34', 'leather_d': '#5e3a20', 'shirt': '#e9dfc6', 'shirt_d': '#cdbf9f',
    'pants': '#4b4030', 'boot': '#6b4428', 'sole': '#2b211b', 'gold': '#dcb24c',
    'wood': '#9a6638', 'wood_d': '#6a4222', 'string': '#efe7d3', 'fletch': '#f1ece0', 'fletch_r': '#c8372d', 'iron': '#5a5f66',
}
FLAT = {'eye_white', 'eye_dark'}
GLOW = {}
S = dict(S_F)
HK = 1.0
GL = grip_point(S, 1, HK)          # cabo do arco no punho esquerdo
GR = grip_point(S, -1, HK)         # onde a mão direita prende a corda / segura a flecha
BOW_L = 0.62                       # meio comprimento do arco
BRACE = 0.14                       # corda atrás do cabo
NOCK0 = GL + np.array([-BRACE, 0.0, 0.0])
REST = GL + np.array([0.008, -0.045, 0.0])
EXTRA_BONES = []


def build():
    B, rig = Builder(), Rig(S)

    def tcol(i, j):
        if i <= 2:
            return 'pants'
        if i >= 8:
            return 'shirt'
        return 'leather'
    tsec = tronco(B, rig, tcol)
    # barra da túnica (couro) por cima do quadril, abrindo nas coxas
    ksec = Section((0, 0, 0), Z, X, -Y, [(0.74, 0.19, 0.13, 0.145, 0, 0, 2.6), (0.86, 0.172, 0.104, 0.118, 0, 0, 2.6),
                                         (1.0, 0.156, 0.092, 0.104, 0, 0, 2.6)])
    B.loft('tunic', ksec, [0.74, 0.78, 0.88, 1.0], TORSO_ANG, lambda i, j: 'leather_d' if i == 0 else 'leather', saia_pesos(rig, S, 0.08))
    # cinto com fivela e bolsinha
    B.loft('belt', tsec, [0.985, 1.035], TORSO_ANG, 'leather_d', rig.torso, ts=0.03)
    h = B.cast_radial(['belt'], 1.01, 0)
    B.decal('belt', ['belt'], h, rrect(0.036, 0.034, 0.3), 'gold', offset=0.001, thick=0.005)
    h = B.cast_radial(['belt'], 0.995, -62)
    if h is not None:
        H, N, _ = h
        Nh = norm(np.array([N[0], N[1], 0]))
        R = np.stack([norm(np.cross(Z, Nh)), Nh, Z], 1)
        B.box('belt', H + Nh * 0.03 - Z * 0.03, (0.075, 0.045, 0.08), 'leather', rig.torso, rot=R)
        B.box('belt', H + Nh * 0.054 - Z * 0.006, (0.078, 0.012, 0.04), 'leather_d', rig.torso, rot=R)
    # laço do corpete (três cruzes douradas)
    for z in (1.08, 1.13, 1.18):
        h = B.cast_radial(['torso'], z, 0)
        B.decal('torso', ['torso'], h, [(-0.014, -0.002), (0.014, 0.004), (0.014, 0.002), (-0.014, -0.004)], 'gold', offset=0.0012)
        B.decal('torso', ['torso'], h, [(-0.014, 0.004), (0.014, -0.002), (0.014, -0.004), (-0.014, 0.002)], 'gold', offset=0.0012)
    # capa curta verde com fecho dourado e o capuz caído nas costas
    capinha(B, rig, tsec, 'cloak', 'cloak_d', z0=1.25, bojo=0.08)
    h = B.cast_radial(['cape'], 1.43, 0)
    B.decal('cape', ['cape'], h, [(0.0, 0.018), (0.016, 0.0), (0.0, -0.018), (-0.016, 0.0)], 'gold', offset=0.001, thick=0.006)
    hw = lambda p: {'Spine2': 0.5, 'Neck': 0.5}
    capuz = [(-0.11, 0.05, 1.44), (0.11, 0.05, 1.44), (-0.12, 0.12, 1.36), (0.12, 0.12, 1.36), (0.0, 0.16, 1.32), (0.0, 0.14, 1.47),
             (-0.07, 0.15, 1.45), (0.07, 0.15, 1.45), (-0.05, 0.1, 1.5), (0.05, 0.1, 1.5), (0.0, 0.13, 1.27)]
    B.hull('hood', [np.array(p) for p in capuz], 'cloak', hw)
    gomo(B, 'hood', np.array([0.0, 0.155, 1.4]), (0.07, 0.03, 0.05), 'cloak_d', hw, seed=3, jitter=0.06)
    # alça da aljava atravessando o peito (ombro direito -> quadril esquerdo)
    strap_band(B, 'strap', ['torso', 'cape', 'belt'], [(1.36, -38), (1.28, -16), (1.19, 8), (1.1, 30), (1.02, 48)], 0.03, 'leather_d', rig.torso)
    # aljava nas costas (presa no Spine2), com flechas de penas brancas e vermelhas
    build_quiver(B)
    # ---- braços: manga dobrada no cotovelo, braçadeira no antebraço esquerdo, luva na mão direita
    ss = [0.09, 0.15, 0.22, 0.29, 0.29, 0.34, 0.41, 0.47, 0.56, 0.64]
    ts = [0.010, 0.010, 0.011, 0.013, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
    cols = ['shirt', 'shirt', 'shirt', 'shirt_d', 'skin', 'skin', 'skin', 'skin', 'skin']
    bracos(B, S, rig, ss, ts, cols)
    bsec = Section((0, 0, S['arm_z']), X, Z, -Y, [(0.47, 0.044, 0.046, 0.045, 0, 0, 2.6), (0.60, 0.036, 0.04, 0.039, 0, 0, 2.6)])
    B.loft('bracer', bsec, [0.47, 0.6], LIMB_ANG, 'leather_d', rig.arm(1), ts=0.008)
    for s in (0.505, 0.565):
        B.loft('bracer', bsec, [s, s + 0.012], LIMB_ANG, 'gold', rig.arm(1), ts=0.012)
    grip_hand(B, rig, S, 1, 'skin', k=HK)
    grip_hand(B, rig, S, -1, 'leather', k=HK)
    build_bow(B)
    # ---- pernas: calça escura, bota alta de cano dobrado
    pernas(B, S, rig, [0.96, 0.86, 0.73, 0.60, 0.485, 0.38, 0.34, 0.34, 0.14, 0.09], [0, 0, 0, 0, 0, 0, 0, 0.018, 0.012, 0.012],
           ['pants'] * 6 + ['boot', 'boot', 'boot'], 'boot', 'sole', cano=0.32)
    for side in (1, -1):
        lsec = Section((side * S['leg_x'], 0, 0), Z, side * X, -Y, [(0.33, 0.064, 0.064, 0.066, 0.006, 0.003, 2.4),
                                                                   (0.39, 0.066, 0.066, 0.068, 0.006, 0.003, 2.4)])
        B.loft('boot', lsec, [0.33, 0.39], LIMB_ANG, 'leather', rig.leg(side), ts=0.026)
    # ---- cabeça: ruiva, franja de lado, trança sobre o ombro esquerdo
    hsec, base, sc, hp = cabeca(B, rig, S, 'brow')
    calota(B, rig, hsec, 'hair', frente=0.214, lado=0.118, nuca=0.06, grossura=0.02)
    hw = rig.bone('Head')
    for k, (x0, x1, z1) in enumerate(((0.03, -0.055, 0.205), (0.005, -0.075, 0.19), (-0.02, -0.088, 0.168))):
        strand(B, 'hair', [hp(x0, -0.085, 0.262), hp((x0 + x1) / 2, -0.112, 0.235), hp(x1, -0.108, z1)],
               [0.05 * sc, 0.045 * sc, 0], [0.022 * sc, 0.02 * sc, 0], 'hair_l' if k == 1 else 'hair', hw, np.array([0, -1.0, 0.25]))
    for c, r, sd in (((0.0, 0.06, 0.25), (0.07, 0.06, 0.05), 31), ((0.05, 0.03, 0.235), (0.045, 0.05, 0.045), 32),
                     ((-0.05, 0.03, 0.235), (0.045, 0.05, 0.045), 33)):
        gomo(B, 'hair', hp(*c), np.array(r) * sc, 'hair', hw, seed=sd)
    wc = peso_cabelo(rig, S)
    caminho = [hp(0.07, 0.035, 0.105), np.array([0.105, 0.0, 1.44]), np.array([0.13, -0.07, 1.385]),
               np.array([0.125, -0.115, 1.31]), np.array([0.112, -0.128, 1.22]), np.array([0.104, -0.124, 1.15])]
    tranca(B, 'braid', caminho, 0.034, 'hair', wc, seed=40, fim=('leather_d', 'hair_l'))
    EXTRA_BONES[:] = [('Arco', tuple(GL), tuple(GL + np.array([0, -0.2, 0])), 'LeftHand'),
                      ('Corda', tuple(NOCK0), tuple(NOCK0 + np.array([-0.1, 0, 0])), 'Arco')]
    return B, dict(grip=GL, sockets={'Nock': ('Corda', tuple(NOCK0)), 'ArrowRest': ('Arco', tuple(REST))})


def build_bow(B):
    """Arco longo recurvo: no repouso o cabo atravessa o punho ao longo de Y (topo para -Y), as pontas recuam para -X
    (o lado da arqueira) e a corda fica a BRACE atrás do cabo."""
    w = lambda p: {'Arco': 1.0}
    ys = [-1.0, -0.88, -0.62, -0.32, -0.08, 0.08, 0.32, 0.62, 0.88, 1.0]
    dx = [-0.128, -0.15, -0.098, -0.034, 0.0, 0.0, -0.034, -0.098, -0.15, -0.128]
    wd = [0.016, 0.022, 0.03, 0.036, 0.04, 0.04, 0.036, 0.03, 0.022, 0.016]
    th = [0.012, 0.016, 0.021, 0.026, 0.032, 0.032, 0.026, 0.021, 0.016, 0.012]
    pts = [GL + np.array([d, y * BOW_L, 0.0]) for d, y in zip(dx, ys)]
    tube_along(B, 'bow', pts, wd, th, 'wood', w, Z, n=6, p=2.0)
    tube_along(B, 'bow', [GL + np.array([0, -0.075, 0]), GL + np.array([0, 0.075, 0])], [0.05, 0.05], [0.042, 0.042], 'leather_d', w, Z,
               n=6, p=2.0)
    for s in (-1, 1):
        tube_along(B, 'bow', [pts[1 if s < 0 else 8] + np.array([0, 0.006 * s, 0]), pts[0 if s < 0 else 9]], [0.03, 0.02], [0.022, 0.016],
                   'wood_d', w, Z, n=6, p=2.0)
    t1, t2 = GL + np.array([-BRACE, -BOW_L * 0.985, 0]), GL + np.array([-BRACE, BOW_L * 0.985, 0])
    wc = lambda p: {'Corda': 1.0} if np.linalg.norm(p - NOCK0) < 0.05 else {'Arco': 1.0}
    bar(B, 'string', t1, NOCK0, (0.01, 0.01), 'string', wc)
    bar(B, 'string', NOCK0, t2, (0.01, 0.01), 'string', wc)


def build_quiver(B):
    w = lambda p: {'Spine2': 1.0}
    qa, qb = np.array([0.11, 0.148, 0.96]), np.array([-0.095, 0.158, 1.43])
    d = norm(qb - qa)
    tube_along(B, 'quiver', [qa, qa + (qb - qa) * 0.5, qb], [0.1, 0.112, 0.118], [0.09, 0.1, 0.104], 'leather', w, Y, n=8, p=2.0)
    tube_along(B, 'quiver', [qb - d * 0.03, qb + d * 0.012], [0.13, 0.13], [0.116, 0.116], 'leather_d', w, Y, n=8, p=2.0)
    tube_along(B, 'quiver', [qa - d * 0.01, qa + d * 0.03], [0.108, 0.108], [0.098, 0.098], 'leather_d', w, Y, n=8, p=2.0)
    lado = norm(np.cross(d, Y))
    for k, (u, v) in enumerate(((-0.028, -0.02), (0.0, 0.012), (0.03, -0.01), (-0.012, 0.03), (0.018, 0.034), (-0.034, 0.016))):
        base = qb + lado * u + Y * v
        topo = base + d * (0.13 + 0.02 * (k % 3))
        bar(B, 'arrows', base - d * 0.05, topo, (0.009, 0.009), 'wood_d', w)
        n = norm(np.cross(d, lado))
        for j, vane in enumerate((lado, n)):
            tn = norm(np.cross(d, vane)) * 0.003
            p0, p1 = topo - d * 0.085, topo - d * 0.01
            pts = [p0 + vane * 0.004, p0 - vane * 0.004, p1 + vane * 0.03, p1 - vane * 0.03, topo + vane * 0.012, topo - vane * 0.012]
            B.hull('arrows', [q + tn for q in pts] + [q - tn for q in pts], 'fletch_r' if (k + j) % 3 == 0 else 'fletch', w)


# ================================================================== animação
class Body(Pose):
    def __init__(self):
        super().__init__(S)


def BODY():
    return Body()


P = Poser(S, 'arqueira')


def arco(grip, topo, frente=None, wt=1.0):
    c = [('p', 'LeftHand', GL, grip, 100.0), ('d', 'LeftHand', -Y, topo, wt)]
    if frente is not None:
        c.append(('d', 'LeftHand', X, frente, 0.8))
    return c


def mao(p, dedos=None):
    c = [('p', 'RightHand', GR, p, 100.0)]
    if dedos is not None:
        c.append(('d', 'RightHand', -X, dedos, 0.3))
    return c


GA = dict(armL=10, downL=80, elbowL=30, twistL=0, wristL=0, devL=0, armR=10, downR=78, elbowR=40, twistR=0, wristR=0, devR=0)
STANCE = dict(GA, hipL=8, hipR=4, kneeL=12, kneeR=8, ankleL=4, ankleR=4, abdL=6, abdR=8, lean=3, head=-2, roll=2.5, side=-2)
IDLE_P = P('idle', STANCE, L=arco((0.22, -0.1, 0.86), (0.08, -0.6, 0.8)), R=mao((-0.21, 0.0, 0.86)))
WALK_P = P('walk', dict(GA, lean=5, head=-3), L=arco((0.23, -0.14, 0.88), (0.1, -0.7, 0.7)), R=mao((-0.21, -0.02, 0.88)))
RUN_P = P('run', dict(GA, lean=12, head=-8, elbowR=80), L=arco((0.24, -0.2, 0.96), (0.14, -0.78, 0.6)), R=mao((-0.22, 0.04, 0.98)))
# mira: tronco de lado (ombro esquerdo para o alvo), arco de pé à frente, corda puxada até o queixo
TW = dict(twist=-50, headYaw=48, lean=4, head=-4, neck=0)
ALTO = 1.47
AIM = P('aim', dict(STANCE, **TW, armL=80, downL=40, elbowL=10, armR=60, downR=30, elbowR=120),
        L=arco((0.0, -0.57, ALTO), (0.12, 0.0, 1.0), (0.0, -1.0, 0.0)), R=mao((-0.03, -0.18, ALTO + 0.01)))
FULL = P('full', dict(AIM), L=arco((0.0, -0.58, ALTO), (0.12, 0.0, 1.0), (0.0, -1.0, 0.0)), R=mao((-0.045, -0.01, ALTO + 0.02)))
SOLTA = P('solta', dict(AIM, lean=2), L=arco((0.0, -0.58, ALTO), (0.12, 0.0, 1.0), (0.0, -1.0, 0.0)), R=mao((-0.09, 0.07, ALTO + 0.04)))
ALJAVA = P('aljava', dict(AIM, headYaw=30), L=arco((0.02, -0.52, ALTO - 0.06), (0.15, 0.0, 1.0), (0.0, -1.0, 0.0)),
           R=mao((0.02, 0.17, 1.62)))
ENCAIXA = P('encaixa', dict(AIM), L=arco((0.0, -0.56, ALTO), (0.12, 0.0, 1.0), (0.0, -1.0, 0.0)), R=mao((0.0, -0.42, ALTO + 0.01)))


def com_corda(body, rot, loc, k):
    """Põe o meio da corda entre o repouso (k=0) e a mão direita (k=1); k<0 passa um pouco para a frente (vibração)."""
    if body.extra is None or not any(b[0] == 'Corda' for b in body.extra):
        return rot, loc
    fk = body.fk(rot, loc)
    Ra, pa, ha = fk['Arco']
    solto = Ra @ (NOCK0 - GL) + pa
    m = Pose.point(fk, 'RightHand', GR)
    return body.set_world(rot, loc, 'Corda', Ra, solto + (m - solto) * k)


def pose_corda(body, keys, t, kfn, ground='plant', lift=None):
    p = interp(keys, t)
    if ground == 'plant':
        p['hz'] = body.plant(dict(WBASE, **p)) + (lift(t) if lift else 0.0)
    elif ground == 'skin':
        p['hz'] = body.ground_hz(p)
    rot, loc = body.pose(p)
    return com_corda(body, rot, loc, kfn(t))


def estalo(t, t0, k0=1.0):
    """Corda solta em t0: volta ao repouso e vibra um pouco."""
    if t < t0:
        return k0
    u = (t - t0) / 0.12
    if u > 1:
        return 0.0
    return -0.16 * math.sin(math.pi * u * 2.5) * (1 - u)


def idle(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(IDLE_P)
    p.update(lean=IDLE_P['lean'] + 1.2 * s, head=IDLE_P['head'] - 1.0 * s, headYaw=5 * c, roll=IDLE_P['roll'] + 0.8 * c,
             armL=IDLE_P['armL'] + 1.5 * c, armR=IDLE_P['armR'] - 1.5 * c, shrugL=-0.8 * s, shrugR=-0.8 * s,
             kneeL=IDLE_P['kneeL'] + 1.5 * s, kneeR=IDLE_P['kneeR'] + 1.5 * s)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


def walk(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(WALK_P)
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = WALK['hip'](tt) * 0.95
        p['knee' + sd] = WALK['knee'](tt)
        p['ankle' + sd] = WALK['ankle'](tt)
        p['toe' + sd] = WALK['toe'](tt)
        p['abd' + sd] = 1.5
    p.update(armL=WALK_P['armL'] - 8 * c, armR=WALK_P['armR'] + 16 * c, elbowR=WALK_P['elbowR'] + 8 * max(0, c),
             yaw=-6 * c, twist=8 * c, roll=-3.5 * s, side=2 * s, lean=5, head=-3, headYaw=-2 * c)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


def run(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(RUN_P)
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = RUN['hip'](tt)
        p['knee' + sd] = RUN['knee'](tt)
        p['ankle' + sd] = RUN['ankle'](tt)
        p['toe' + sd] = RUN['toe'](tt)
        p['abd' + sd] = 1.0
    p.update(armL=RUN_P['armL'] - 14 * c, armR=RUN_P['armR'] + 34 * c, elbowR=RUN_P['elbowR'] + 12 * c,
             yaw=-8 * c, twist=12 * c, roll=-3.5 * s, side=2 * s, lean=12, head=-8, headYaw=-3 * c)
    p['hz'] = body.plant(dict(WBASE, **p)) + 0.026 * (1 + math.cos(4 * math.pi * (t - 0.42))) / 2
    return body.pose(p)


def aim(body, t):
    s = math.sin(2 * math.pi * t)
    p = dict(AIM)
    p.update(lean=AIM['lean'] + 0.6 * s, head=AIM['head'] + 0.5 * s, elbowR=AIM['elbowR'] + 1.2 * s)
    p['hz'] = body.plant(dict(WBASE, **p))
    rot, loc = body.pose(p)
    return com_corda(body, rot, loc, 1.0)


# ---- tiro: puxa tudo, solta, pega outra flecha na aljava, encaixa e volta a mirar
SHOOT = [(0.0, AIM), (0.1, FULL), (0.14, SOLTA), (0.26, SOLTA), (0.44, ALJAVA), (0.66, ENCAIXA), (1.0, AIM)]
T_SOLTA, T_PEGA, T_ENCAIXA = 0.12, 0.44, 0.66


def encaixe(t, t_solta, t_encaixa):
    """Corda: na mão até soltar, vibra, fica no repouso e volta para a mão quando a flecha nova encaixa."""
    if t < t_encaixa - 0.08:
        return estalo(t, t_solta)
    return smoothstep(t_encaixa - 0.08, t_encaixa, t)


def shoot(body, t):
    return pose_corda(body, SHOOT, t, lambda u: encaixe(u, T_SOLTA, T_ENCAIXA))


# ---- recuo: atira rápido e salta para trás, aterrissa agachada e já mira de novo
AGACHA = dict(hipL=34, hipR=30, kneeL=56, kneeR=52, ankleL=18, ankleR=16, abdL=10, abdR=10)
NO_AR = dict(hipL=58, hipR=46, kneeL=96, kneeR=84, ankleL=6, ankleR=10, abdL=8, abdR=8)
POUSO = dict(hipL=48, hipR=40, kneeL=82, kneeR=74, ankleL=26, ankleR=22, abdL=12, abdR=12)
R0 = dict(FULL, **AGACHA, lean=8)
R1 = dict(SOLTA, **NO_AR, lean=-6, head=-8)
R2 = dict(ENCAIXA, **POUSO, lean=16, head=-10)
RECUO = [(0.0, dict(AIM, **{k: STANCE[k] for k in ('hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'abdL', 'abdR')})),
         (0.12, R0), (0.18, dict(R0, hipL=10, hipR=6, kneeL=8, kneeR=6, ankleL=-20, ankleR=-20)), (0.3, R1), (0.56, R1),
         (0.68, R2), (0.82, R2), (1.0, dict(AIM, **{k: STANCE[k] for k in ('hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'abdL', 'abdR')}))]
AR = (0.2, 0.64)
T_SOLTA_R = 0.16


def recuo(body, t):
    a, b = AR

    def lift(u):
        if a < u < b:
            v = (u - a) / (b - a)
            return 0.42 * math.sin(math.pi * v) * (1 - 0.2 * v)
        return 0.0
    return pose_corda(body, RECUO, t, lambda u: encaixe(u, T_SOLTA_R, 0.68), lift=lift)


# ---- leque: arco deitado, cinco flechas de uma vez
DEITA = dict(twist=-38, headYaw=36, lean=10, head=-6)
LARGO = dict(hipL=22, hipR=18, kneeL=36, kneeR=32, ankleL=10, ankleR=10, abdL=16, abdR=16)
L_PUXA = P('leque_puxa', dict(STANCE, **LARGO, **DEITA, armL=80, downL=40, elbowL=10, armR=60, downR=30, elbowR=120),
           L=arco((0.02, -0.56, ALTO - 0.12), (-0.86, 0.0, 0.5), (0.0, -1.0, 0.0)), R=mao((-0.05, -0.02, ALTO - 0.08)))
L_SOLTA = P('leque_solta', dict(L_PUXA), L=arco((0.02, -0.58, ALTO - 0.12), (-0.86, 0.0, 0.5), (0.0, -1.0, 0.0)),
            R=mao((-0.12, 0.06, ALTO - 0.04)))
LEQUE = [(0.0, AIM), (0.3, L_PUXA), (0.42, L_PUXA), (0.46, L_SOLTA), (0.62, L_SOLTA), (0.82, ENCAIXA), (1.0, AIM)]
T_LEQUE = 0.44


def leque(body, t):
    return pose_corda(body, LEQUE, t, lambda u: encaixe(u, T_LEQUE, 0.82))


# ---- chuva: inclina para trás e atira uma flecha para o céu
CEU = np.array([0.0, -0.42, 0.906])
C_PUXA = P('chuva_puxa', dict(STANCE, **dict(TW, lean=-14, head=-26, neck=-6), armL=150, downL=40, elbowL=10, armR=80, downR=30, elbowR=120),
           L=arco((-0.02, -0.3, 1.94), (0.0, 0.906, 0.42), CEU), R=mao((-0.04, -0.06, 1.42)))
C_SOLTA = P('chuva_solta', dict(C_PUXA), L=arco((-0.02, -0.31, 1.95), (0.0, 0.906, 0.42), CEU), R=mao((-0.08, 0.04, 1.36)))
CHUVA = [(0.0, AIM), (0.3, C_PUXA), (0.44, C_PUXA), (0.48, C_SOLTA), (0.66, C_SOLTA), (0.86, ENCAIXA), (1.0, AIM)]
T_CHUVA = 0.46


def chuva(body, t):
    return pose_corda(body, CHUVA, t, lambda u: encaixe(u, T_CHUVA, 0.86))


HIT_KEYS = [(0.0, IDLE_P), (0.24, dict(IDLE_P, lean=-12, head=-14, twist=10, kneeL=IDLE_P['kneeL'] + 10, kneeR=IDLE_P['kneeR'] + 10,
                                        armL=IDLE_P['armL'] - 16, armR=IDLE_P['armR'] - 16, elbowR=IDLE_P['elbowR'] + 16)), (1.0, IDLE_P)]
DIE_KEYS = [(0.00, IDLE_P),
            (0.16, dict(IDLE_P, lean=-16, head=-16, twist=-14, armL=-24, downL=50, elbowL=26, armR=-20, downR=56, elbowR=30,
                        kneeL=12, kneeR=16, hipL=4, hipR=8)),
            (0.42, dict(hipL=44, hipR=50, kneeL=86, kneeR=94, ankleL=24, ankleR=26, lean=24, head=10, twist=-8, armL=16,
                        downL=74, elbowL=34, armR=14, downR=74, elbowR=40, abdL=6, abdR=6)),
            (0.72, dict(pitch=-60, hy=0.22, hipL=20, hipR=26, kneeL=46, kneeR=54, lean=-6, head=8, armL=44, downL=36,
                        elbowL=22, armR=46, downR=34, elbowR=26, abdL=6, abdR=6)),
            (1.00, dict(pitch=-86, hy=0.36, hipL=6, hipR=12, kneeL=16, kneeR=26, lean=0, head=12, headYaw=18, armL=26,
                        downL=16, elbowL=18, armR=28, downR=12, elbowR=22, abdL=8, abdR=10))]


def hit(body, t):
    return kpose(body, HIT_KEYS, t)


def die(body, t):
    fn = lambda u: kpose(body, DIE_KEYS, u, ground='skin')
    return drop_item(body, fn, t, 'Arco', 0.2, 0.52, -Y, Z, spin=25.0, push=0.35)


_s = lambda frames, u: round(u * frames / 30.0, 3)
CLIPS = [('Idle', idle, 72, True), ('Walk', walk, 28, True), ('Run', run, 16, True), ('Aim', aim, 48, True),
         ('Shoot', shoot, 21, False), ('Recuo', recuo, 24, False), ('Leque', leque, 24, False), ('Chuva', chuva, 30, False),
         ('Hit', hit, 14, False), ('Die', die, 40, False)]
EVENTS = {'Shoot': {'release_s': _s(21, T_SOLTA), 'grab_s': _s(21, T_PEGA), 'nock_s': _s(21, T_ENCAIXA)},
          'Recuo': {'release_s': _s(24, T_SOLTA_R), 'air_s': [_s(24, AR[0]), _s(24, AR[1])], 'nock_s': _s(24, 0.68), 'max_m': 4.5},
          'Leque': {'release_s': _s(24, T_LEQUE), 'nock_s': _s(24, 0.82), 'fan_deg': 50, 'arrows': 5},
          'Chuva': {'release_s': _s(30, T_CHUVA), 'nock_s': _s(30, 0.86)}}


# ---- ataque básico: da flecha encaixada puxa até o fim, solta e já busca a próxima (mais curto que o tiro da habilidade)
BASIC = [(0.0, ENCAIXA), (0.28, FULL), (0.32, SOLTA), (0.46, SOLTA), (0.68, ALJAVA), (0.86, ENCAIXA), (1.0, AIM)]
T_SOLTA_B, T_PEGA_B, T_ENCAIXA_B = 0.30, 0.68, 0.86


def basic(body, t):
    return pose_corda(body, BASIC, t, lambda u: encaixe(u, T_SOLTA_B, T_ENCAIXA_B))


CLIPS = CLIPS + [('Basic', basic, 24, False)]
EVENTS = dict(EVENTS, Basic={'release_s': _s(24, T_SOLTA_B), 'grab_s': _s(24, T_PEGA_B), 'nock_s': _s(24, T_ENCAIXA_B)})
