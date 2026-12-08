"""Monge da prancha Rupterya: pele marrom, wrap laranja de um ombro, contas de madeira e calças escuras.
Abilities: palm combo (Palm1/Palm2/Palm3), hundred palms (Flurry), leaping palm slam (Leap), golden body (Golden).
Solved key poses are cached in cache/monge_poses.json (keyed by a hash of the solve inputs)."""
import math, os, json, hashlib
import numpy as np
from builder import Builder, Section, X, Y, Z, norm, mixw
from characters import Rig, LIMB_ANG, TORSO_ANG, shoe_key, build_shoe, build_leg, build_arm, build_hand, rrect
from wizard import strand, gomo, tube_along
from toolkit import build_head, brow_tufts, shell, Pose, interp, kpose, solve
from wanims import WBASE
from anims import WALK, RUN, sstep

NAME = 'Monge'
PAL = {
    'skin': '#a76f46', 'skin_line': '#75472e', 'skin_hi': '#bf895c', 'brow': '#2a1f18', 'mouth': '#7d4432',
    'eye_white': '#f2eee6', 'eye_dark': '#1d1612', 'dot': '#7a4632',
    'robe': '#df862e', 'robe_d': '#ae541c', 'pants': '#36343c', 'pants_d': '#25252f',
    'kasaya': '#eea44a', 'kasaya_d': '#bb6526', 'cinto': '#493834',
    'wrap': '#efe6d2', 'wrap_d': '#c9bb9c', 'shoe': '#2a2523', 'sole': '#e4dccb',
    'bead': '#60412d', 'bead_g': '#8b5930', 'tassel': '#b35b25',
}
FLAT = {'eye_white', 'eye_dark'}
GLOW = {}
S = dict(hip_z=0.93, leg_x=0.097, knee_z=0.505, ankle_x=0.10, ankle_z=0.098, ball_y=-0.10, toe_y=-0.18,
         spine_z=1.04, spine1_z=1.16, spine2_z=1.29, neck_z=1.465, head_z=1.548, head_top=1.85,
         arm_x=0.176, arm_z=1.425, elbow_x=0.445, wrist_x=0.685, hand_end=0.85)
HEAD_C = [(0.000, 0.047, 0.046, 0.050, 0.010, 0.000, 2.0), (0.050, 0.068, 0.085, 0.062, 0.000, -0.025, 2.4),
          (0.085, 0.082, 0.098, 0.087, 0.000, -0.010, 2.6), (0.125, 0.088, 0.100, 0.099, 0.000, 0.000, 2.8),
          (0.160, 0.091, 0.099, 0.104, 0.000, 0.000, 2.8), (0.192, 0.090, 0.100, 0.106, 0.000, 0.000, 2.7),
          (0.222, 0.085, 0.090, 0.100, 0.003, 0.000, 2.5), (0.245, 0.072, 0.074, 0.088, 0.005, 0.000, 2.3),
          (0.262, 0.046, 0.044, 0.058, 0.007, 0.000, 2.2), (0.270, 0.012, 0.010, 0.016, 0.008, 0.000, 2.0)]
HSC = 1.12
HK = 1.25                   # hand scale: big open palms read from the game camera
EXTRA_BONES = []


def build():
    B, rig = Builder(), Rig(S)
    # ---- torso: dark pants below and bare chest beneath the orange wrap
    T = [(0.835, 0.076, 0.060, 0.064, 0, 0, 2.4), (0.880, 0.158, 0.090, 0.098, 0, 0, 2.6), (0.950, 0.176, 0.100, 0.112, 0, 0, 2.6),
         (1.030, 0.168, 0.097, 0.100, 0, 0, 2.6), (1.110, 0.160, 0.097, 0.093, 0, 0, 2.6), (1.210, 0.172, 0.108, 0.097, 0, 0, 2.6),
         (1.310, 0.192, 0.118, 0.106, 0, 0, 2.6), (1.390, 0.202, 0.112, 0.108, 0, -0.004, 2.6), (1.455, 0.172, 0.085, 0.090, 0, -0.010, 2.6),
         (1.490, 0.076, 0.062, 0.064, 0, -0.010, 2.2)]
    tsec = Section((0, 0, 0), Z, X, -Y, T)
    B.loft('torso', tsec, [k[0] for k in T], TORSO_ANG, lambda i, j: 'pants' if i <= 2 else 'skin', rig.torso,
           cap0='pants', cap1='skin')
    nsec = Section((0, 0, 0), Z, X, -Y, [(S['neck_z'] - 0.05, 0.062, 0.058, 0.061, 0, -0.008, 2.2),
                                         (S['head_z'] + 0.02, 0.057, 0.053, 0.056, 0, -0.008, 2.2)])
    B.loft('neck', nsec, [S['neck_z'] - 0.05, S['neck_z'] + 0.03, S['head_z'] + 0.02], [22.5 + 45 * i for i in range(8)], 'skin', rig.torso)
    # Concept robe: a single orange shoulder wrap crossing the bare chest.
    # Every ring follows the existing torso and its original weights, so the rig stays unchanged.
    angles = [i * 22.5 for i in range(16)]
    rings, cents = [], []
    for u in (0.0, 0.08, 0.35, 0.65, 0.94, 1.0):
        ring = []
        for phi in angles:
            sn = math.sin(math.radians(phi))
            top = 1.31 + .177 * sn
            z = .97 + (top - .97) * u
            fold = .008 * math.sin(math.radians(phi * 3)) * math.sin(math.pi * u)
            ring.append(tsec.ring(z, [phi], .025 + fold)[0][0])
        ring = np.asarray(ring)
        rings.append(ring); cents.append(np.array([0, 0, ring[:, 2].mean()]))
    B.loft_pts('robe', rings, cents, lambda i, j: 'kasaya' if i == 4 else 'robe_d' if i == 0 else 'robe',
               rig.torso, closed=True)
    # Raised, diagonal cloth folds: broad planes rather than a flat painted stripe.
    for k, (z0, z1) in enumerate(((1.08, 1.29), (1.15, 1.38), (1.21, 1.44))):
        pts = []
        for j in range(4):
            u = j / 3
            x = -.145 + .29 * u
            z = z0 + (z1 - z0) * u
            hit = B.cast(['robe'], np.array([x, -.6, z]), Y)
            if hit is not None:
                pts.append(hit[0] + hit[1] * .008)
        if len(pts) >= 2:
            strand(B, 'robe_fold', pts, [.025] * len(pts), [.015] * len(pts),
                   'kasaya' if k == 1 else 'robe_d', rig.torso, -Y, tip=False)
    # Two overlapping hanging cloth panels leave the dark trousers visible.
    # Each half follows its own thigh. Averaging both legs would leave the cloth
    # in the middle during a stride and let the forward knee pass through it.
    for side, x, z, width, col in ((1, .09, .55, .11, 'robe'), (-1, -.085, .63, .10, 'kasaya')):
        top, bottom = np.array([x, -.15, .99]), np.array([x + side * .018, -.19, z])
        centers, rings = [], []
        # Extra rows around the hip let the fabric bend instead of tilting as a rigid plate.
        for u in (0.0, .13, .26, .62, 1.0):
            center = top * (1 - u) + bottom * u
            w = width * (1 - .17 * u)
            centers.append(center)
            rings.append([center + np.array([dx * w, dy * .008, 0])
                          for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        B.loft_pts('robe_panel', rings, centers, col, rig.leg(side), cap0=col, cap1=col)
    # ---- waist sash with a knot on the left hip and two tails
    B.loft('cinto', tsec, [0.975, 1.045], TORSO_ANG, 'cinto', rig.torso, ts=0.032)
    knot = tsec.ring(1.01, [52], 0.05)[0][0]
    gomo(B, 'cinto', knot, (0.034, 0.026, 0.03), 'cinto', rig.torso, seed=5)
    hwt = lambda p: mixw((rig.leg(1)(p), 0.55), ({'Hips': 1.0}, 0.45))
    for dx, ln in ((-0.012, 0.25), (0.026, 0.2)):
        a = knot + np.array([dx, -0.012, -0.02])
        strand(B, 'cinto', [a, a + np.array([0.012, -0.01, -ln * 0.5]), a + np.array([0.018, -0.006, -ln])],
               [0.05, 0.046, 0.03], [0.012, 0.012, 0.01], 'cinto', hwt, np.array([0.5, -1.0, 0.0]))
    # ---- prayer beads round the neck, guru bead and tassel at the front
    # beads rest on the shoulder tops round the neck (vertical casts) and hang down the chest at the front (frontal casts)
    nb = 13
    tg = ['robe', 'torso']
    for i in range(nb):
        phi = (i + 0.5) * 360.0 / nb
        a = math.radians(phi)
        fr = abs(((phi + 180) % 360) - 180)          # 0 at the front, 180 at the back
        if fr < 58:
            u = fr / 58.0
            h = B.cast(tg, np.array([0.135 * math.sin(a), -0.6, 1.285 + 0.17 * u ** 1.6]), Y)
        else:
            h = B.cast(tg, np.array([0.122 * math.sin(a), -0.098 * math.cos(a), 1.9]), -Z)
        if h is None:
            continue
        gomo(B, 'beads', h[0] + h[1] * 0.024, (0.031, 0.031, 0.031), 'bead', rig.torso, jitter=0.05, seed=30 + i)
    hf = B.cast(tg, np.array([0.0, -0.6, 1.262]), Y)
    front = hf[0] + hf[1] * 0.02
    gomo(B, 'beads', front, (0.038, 0.034, 0.038), 'bead_g', rig.torso, jitter=0.04, seed=60)
    strand(B, 'beads', [front + np.array([0, -0.006, -0.02]), front + np.array([0.004, -0.012, -0.075]), front + np.array([0.0, -0.008, -0.12])],
           [0.032, 0.04, 0.0], [0.016, 0.02, 0.0], 'tassel', rig.torso, np.array([0, -1.0, 0]))
    # ---- arms: bare upper arms, cream forearm wraps and open palms
    Ak = [(0.100, 0.062, 0.060, 0.060, -0.005, 0, 2.4), (0.172, 0.070, 0.066, 0.066, 0.0, 0, 2.4),
          (0.250, 0.064, 0.062, 0.062, 0, 0, 2.4), (0.330, 0.058, 0.058, 0.058, 0, 0, 2.4),
          (0.445, 0.046, 0.048, 0.050, 0, 0, 2.4), (0.505, 0.048, 0.050, 0.048, 0, 0, 2.4),
          (0.605, 0.040, 0.042, 0.041, 0, 0, 2.4), (0.690, 0.031, 0.036, 0.035, 0, 0, 2.4)]
    ss = [0.10, 0.17, 0.26, 0.34, 0.40, 0.43, 0.43, 0.47, 0.52, 0.52, 0.58, 0.58, 0.635, 0.635, 0.69]
    ts = [0.002, 0.002, 0.002, 0.002, 0.001, 0.001, 0.0, 0.009, 0.012, 0.007, 0.012, 0.007, 0.012, 0.007, 0.009]
    cols = ['skin', 'skin', 'skin', 'skin', 'skin', 'skin', 'wrap', 'wrap', 'wrap_d', 'wrap', 'wrap_d', 'wrap', 'wrap_d', 'wrap']
    for side in (1, -1):
        build_arm(B, S, rig, side, Ak, ss, ts, cols, 'skin')
        build_hand(B, S, rig, side, 'skin', k=HK)
    # ---- legs: baggy pants gathered at the shin, leg wraps, black cloth shoes with white soles
    LK = [(1.000, 0.088, 0.088, 0.090, 0.000, 0.000, 2.4), (0.900, 0.103, 0.100, 0.104, 0.002, 0.000, 2.4),
          (0.760, 0.099, 0.096, 0.098, 0.004, 0.002, 2.4), (0.620, 0.090, 0.088, 0.088, 0.005, 0.004, 2.4),
          (0.500, 0.086, 0.084, 0.082, 0.006, 0.006, 2.4), (0.400, 0.080, 0.078, 0.080, 0.006, 0.004, 2.4),
          (0.330, 0.056, 0.056, 0.058, 0.006, 0.002, 2.4), (0.260, 0.050, 0.050, 0.052, 0.006, 0.002, 2.4),
          (0.150, 0.046, 0.048, 0.048, 0.006, 0.000, 2.4), (0.100, 0.048, 0.050, 0.048, 0.006, 0.000, 2.4)]
    lz = [1.0, 0.9, 0.76, 0.62, 0.5, 0.40, 0.355, 0.355, 0.30, 0.30, 0.24, 0.24, 0.18, 0.12]
    lt = [0, 0, 0, 0, 0, 0, 0.006, -0.006, -0.004, -0.007, -0.004, -0.007, -0.005, -0.006]
    lc = ['pants'] * 6 + ['pants_d', 'wrap', 'wrap_d', 'wrap', 'wrap_d', 'wrap', 'wrap']
    for side in (1, -1):
        build_leg(B, S, rig, side, LK, lz, lt, lc)
        SK = [shoe_key(-0.07, 0.036, 0.085, 0.034), shoe_key(-0.058, 0.044, 0.098, 0.034), shoe_key(-0.012, 0.049, 0.098, 0.03),
              shoe_key(0.035, 0.051, 0.082, 0.026), shoe_key(0.095, 0.05, 0.068, 0.026), shoe_key(0.15, 0.04, 0.056, 0.026),
              shoe_key(0.19, 0.016, 0.046, 0.028)]
        SO = [shoe_key(-0.074, 0.04, 0.036, 0.0, 6), shoe_key(-0.03, 0.046, 0.036, 0.0, 6), shoe_key(0.09, 0.055, 0.034, 0.0, 6),
              shoe_key(0.15, 0.044, 0.034, 0.0, 6), shoe_key(0.195, 0.018, 0.034, 0.0, 6)]
        build_shoe(B, S, rig, side, SK, 'shoe', SO, 'sole')
    # ---- head: shaved, six ordination dots, long earlobes, thick calm brows
    hsec, base, hp = build_head(B, rig, S, HEAD_C, HSC, dict(
        skin='skin', nose=[(0, -0.099, 0.18), (0.009, -0.099, 0.16), (-0.009, -0.099, 0.16), (0, -0.132, 0.12),
                           (0.026, -0.097, 0.108), (-0.026, -0.097, 0.108), (0, -0.11, 0.104), (0.012, -0.08, 0.17),
                           (-0.012, -0.08, 0.17), (0, -0.08, 0.102)],
        eye_k=1.08, eye_h=0.72, lid='skin_line', ears=False))
    hw = rig.bone('Head')
    for side in (1, -1):
        pts = [(0.082, 0.032, 0.104), (0.082, -0.004, 0.11), (0.082, 0.036, 0.178), (0.082, 0.0, 0.172),
               (0.104, 0.040, 0.108), (0.103, 0.010, 0.112), (0.109, 0.046, 0.174), (0.103, 0.014, 0.178),
               (0.107, 0.036, 0.19), (0.094, 0.022, 0.078), (0.088, 0.008, 0.08)]
        B.hull('ears', [hp(side * x, y, z) for x, y, z in pts], 'skin', hw)
    brow_tufts(B, rig, hp, HSC, 'brow', z=0.182, angle=0.3, k=1.2)
    h = B.cast(['head'], hp(0, -0.3, 0.084), Y)
    if h is not None:
        B.decal('face', ['head'], h, [(a * HSC, b * HSC) for a, b in [(-0.022, 0.002), (0.0, -0.002), (0.022, 0.002), (0.022, 0.006),
                                                                      (0.0, 0.003), (-0.022, 0.006)]], 'mouth', offset=0.0014)
    for x, y in ((-0.022, -0.05), (0.0, -0.055), (0.022, -0.05), (-0.022, -0.02), (0.0, -0.024), (0.022, -0.02)):
        h = B.cast(['head'], hp(x, y, 0.6), -Z)
        if h is not None:
            B.decal('head', ['head'], h, [(a * HSC, b * HSC) for a, b in rrect(0.011, 0.011, 0.5)], 'dot', offset=0.0012)
    h = B.cast(['head'], hp(-0.02, 0.03, 0.6), -Z)
    if h is not None:
        B.decal('head', ['head'], h, [(0.028 * HSC * math.cos(a), 0.02 * HSC * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9)[:-1]],
                'skin_hi', offset=0.0008)
    palm = {sd: tuple(palm_rest(sd)) for sd in (1, -1)}
    return B, dict(sockets={'PalmL': ('LeftHand', palm[1]), 'PalmR': ('RightHand', palm[-1])})


def palm_rest(side):
    """Centre of the palm surface in the rest (T) pose: fingers along side*X, palm facing -Z."""
    return np.array([side * (S['wrist_x'] + 0.06 * HK), 0.0, S['arm_z'] - 0.03 * HK])


# ================================================================== animation
class Body(Pose):
    def __init__(self):
        super().__init__(S)


def BODY():
    return Body()


_B = Body()
FWD, UP, LEFT = np.array([0, -1.0, 0]), np.array([0, 0, 1.0]), np.array([1.0, 0, 0])
LIM = {1: {'armL': (-80, 200), 'downL': (-50, 135), 'elbowL': (0, 150), 'twistL': (-115, 115), 'wristL': (-95, 95), 'devL': (-40, 40)},
       -1: {'armR': (-80, 200), 'downR': (-50, 135), 'elbowR': (0, 150), 'twistR': (-115, 115), 'wristR': (-95, 95), 'devR': (-40, 40)}}
_CF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache', 'monge_poses.json')
try:
    _CACHE = json.load(open(_CF))
except Exception:
    _CACHE = {}


def _limits(p, lim):
    return sum(max(0.0, lo - p[n]) ** 2 + max(0.0, p[n] - hi) ** 2 for n, (lo, hi) in lim.items() if n in p)


def _palm_cost(side, pos, fing, nrm):
    L = 'Left' if side > 0 else 'Right'
    pr = palm_rest(side)
    fing = None if fing is None else norm(np.asarray(fing, float))
    nrm = None if nrm is None else norm(np.asarray(nrm, float))

    def cost(fk, p):
        hz = p['hz'] if 'hz' in p else _B.plant(dict(WBASE, **p))
        R = fk[L + 'Hand'][0]
        c = Pose.point(fk, L + 'Hand', pr) + np.array([0, 0, hz])
        e = 100.0 * float(np.sum((c - np.asarray(pos, float)) ** 2))
        if fing is not None:
            e += float(np.sum((R @ (side * X) - fing) ** 2))
        if nrm is not None:
            e += float(np.sum((R @ (-Z) - nrm) ** 2))
        return e + 0.01 * _limits(p, LIM[side])
    return cost


TARGETS = {}


def arms(tag, base, L=None, R=None):
    """Solve each arm so its palm centre reaches pos with the fingers along fing and the palm facing nrm (cached)."""
    enc = lambda tg: None if tg is None else [None if v is None else [round(float(x), 5) for x in np.ravel(v)] for v in tg]
    key = json.dumps([{k: round(float(v), 4) for k, v in base.items()}, enc(L), enc(R)], sort_keys=True)
    h = hashlib.md5(key.encode()).hexdigest()
    TARGETS[tag] = (L, R)
    rec = _CACHE.get(tag)
    if rec and rec.get('h') == h:
        return dict(rec['p'])
    p = dict(base)
    worst = 0.0
    for side, tgt in ((1, L), (-1, R)):
        if tgt is None:
            continue
        s = 'L' if side > 0 else 'R'
        names = [n + s for n in ('arm', 'down', 'elbow', 'twist', 'wrist', 'dev')]
        p, f = solve(_B, p, names, _palm_cost(side, *tgt), restarts=6, spread=35.0)
        worst = max(worst, f)
    print('POSE', tag, round(worst, 5))
    _CACHE[tag] = {'h': h, 'p': p, 'f': worst}
    os.makedirs(os.path.dirname(_CF), exist_ok=True)
    json.dump(_CACHE, open(_CF, 'w'), indent=0, sort_keys=True)
    return dict(p)


# arm guesses (degrees) the solver starts from
G_FWD = lambda s: {'arm' + s: 80, 'down' + s: 72, 'elbow' + s: 40, 'twist' + s: 0, 'wrist' + s: 40, 'dev' + s: 0}
G_HIP = lambda s: {'arm' + s: -20, 'down' + s: 70, 'elbow' + s: 100, 'twist' + s: 0, 'wrist' + s: 0, 'dev' + s: 0}
VERT = (norm(np.array([0, -0.38, 0.92])), norm(np.array([0, -0.92, -0.38])))   # palm strike: fingers up-forward, palm forward
CHAMBER = (FWD, UP)                    # palm up at the hip, fingers forward

STANCE = dict(hipL=16, hipR=10, kneeL=24, kneeR=20, ankleL=8, ankleR=10, abdL=9, abdR=9, lean=6, head=-3)
GUARD = arms('guard', dict(STANCE, **G_FWD('L'), **G_FWD('R')),
             L=((0.12, -0.47, 1.30),) + VERT, R=((-0.04, -0.34, 1.18), norm(np.array([0, -0.5, 0.86])), norm(np.array([1.0, -0.45, 0.0]))))


def idle(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(GUARD)
    p.update(lean=GUARD['lean'] + 1.6 * s, head=GUARD['head'] - 1.0 * s, headYaw=4 * c, kneeL=GUARD['kneeL'] + 3 * s,
             kneeR=GUARD['kneeR'] + 3 * s, hipL=GUARD['hipL'] + 1.5 * s, hipR=GUARD['hipR'] + 1.5 * s,
             armL=GUARD['armL'] + 2 * s, armR=GUARD['armR'] + 1.5 * c, shrugL=-1.0 * s, shrugR=-1.0 * s, roll=1.2 * c)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


def walk(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = {}
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = WALK['hip'](tt)
        p['knee' + sd] = WALK['knee'](tt)
        p['ankle' + sd] = WALK['ankle'](tt)
        p['toe' + sd] = WALK['toe'](tt)
        p['abd' + sd] = 2.5
    p.update(armL=10 - 18 * c, armR=10 + 18 * c, downL=74, downR=74, elbowL=30 + 10 * max(0, -c), elbowR=30 + 10 * max(0, c), wristL=10, wristR=10,
             yaw=-5 * c, twist=7 * c, roll=-3 * s, side=1.5 * s, lean=5, head=-2, headYaw=-2 * c)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


def run(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = {}
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = RUN['hip'](tt)
        p['knee' + sd] = RUN['knee'](tt)
        p['ankle' + sd] = RUN['ankle'](tt)
        p['toe' + sd] = RUN['toe'](tt)
        p['abd' + sd] = 1.2
    p.update(armL=-40 * c + 12, armR=40 * c + 12, elbowL=84 - 14 * c, elbowR=84 + 14 * c, downL=78, downR=78, wristL=10, wristR=10,
             yaw=-8 * c, twist=12 * c, roll=-3.5 * s, side=2 * s, lean=13, head=-8, headYaw=-3 * c)
    p['hz'] = body.plant(dict(WBASE, **p)) + 0.028 * (1 + math.cos(4 * math.pi * (t - 0.42))) / 2
    return body.pose(p)


def mirror_arm(p, src='R', dst='L'):
    return {n + dst: (-p[n + src] if n == 'twist' else p[n + src]) for n in ('arm', 'down', 'elbow', 'twist', 'wrist', 'dev')}


# ---- palm combo: right palm, left palm, twin palms
STEP_R = dict(STANCE, hipL=24, kneeL=34, ankleL=12, hipR=2, kneeR=12, ankleR=4, lean=12, twist=22, head=-6)
STEP_L = dict(STANCE, hipL=4, kneeL=14, ankleL=4, hipR=26, kneeR=36, ankleR=12, lean=12, twist=-22, head=-6)
P1_WIND = arms('p1_wind', dict(STANCE, twist=-14, lean=4, **G_HIP('R'), **G_FWD('L')),
               L=((0.13, -0.42, 1.32),) + VERT, R=((-0.17, 0.02, 1.02),) + CHAMBER)
P1_HIT = arms('p1_hit', dict(STEP_R, **G_FWD('R'), **G_HIP('L')),
              L=((0.17, 0.0, 1.02),) + CHAMBER, R=((-0.03, -0.62, 1.30),) + VERT)
P2_WIND = arms('p2_wind', dict(STANCE, twist=14, lean=4, **G_HIP('L'), **G_FWD('R')),
               L=((0.17, 0.02, 1.02),) + CHAMBER, R=((-0.13, -0.42, 1.32),) + VERT)
P2_HIT = arms('p2_hit', dict(STEP_L, **mirror_arm(P1_HIT), **G_HIP('R')),
              L=((0.03, -0.62, 1.30),) + VERT, R=((-0.17, 0.0, 1.02),) + CHAMBER)
SINK = dict(STANCE, hipL=34, hipR=34, kneeL=58, kneeR=58, ankleL=22, ankleR=22, abdL=14, abdR=14, lean=4, head=-4)
LUNGE = dict(hipL=46, kneeL=62, ankleL=18, hipR=-14, kneeR=10, ankleR=-6, abdL=8, abdR=6, lean=16, head=-8)
P3_WIND = arms('p3_wind', dict(SINK, **G_HIP('L'), **G_HIP('R')), L=((0.18, 0.04, 0.98),) + CHAMBER, R=((-0.18, 0.04, 0.98),) + CHAMBER)
P3_HIT = arms('p3_hit', dict(LUNGE, **mirror_arm(P1_HIT), **{n + 'R': P1_HIT[n + 'R'] for n in ('arm', 'down', 'elbow', 'twist', 'wrist', 'dev')}),
              L=((0.11, -0.57, 1.18),) + VERT, R=((-0.11, -0.57, 1.18),) + VERT)
PALM1 = [(0.0, GUARD), (0.22, P1_WIND), (0.40, P1_HIT), (0.58, P1_HIT), (1.0, GUARD)]
PALM2 = [(0.0, GUARD), (0.22, P2_WIND), (0.40, P2_HIT), (0.58, P2_HIT), (1.0, GUARD)]
PALM3 = [(0.0, GUARD), (0.30, P3_WIND), (0.44, P3_HIT), (0.64, P3_HIT), (1.0, GUARD)]


def palm1(body, t):
    return kpose(body, PALM1, t)


def palm2(body, t):
    return kpose(body, PALM2, t)


def palm3(body, t):
    return kpose(body, PALM3, t)


# ---- hundred palms: low horse stance, alternating palms at different heights
HORSE = dict(hipL=32, hipR=32, kneeL=56, kneeR=56, ankleL=20, ankleR=20, abdL=18, abdR=18, lean=10, head=-6)
FL_R = [arms('fl_r%d' % i, dict(HORSE, twist=12, **G_FWD('R'), **G_FWD('L')), R=(p,) + VERT,
             L=((0.10, -0.30, 1.22),) + VERT) for i, p in enumerate([(-0.05, -0.58, 1.30), (-0.12, -0.56, 1.12), (0.02, -0.60, 1.21)])]
FL_L = [arms('fl_l%d' % i, dict(HORSE, twist=-12, **mirror_arm(FL_R[i]), **G_FWD('R')), L=(p,) + VERT,
             R=((-0.10, -0.30, 1.22),) + VERT) for i, p in enumerate([(0.05, -0.58, 1.25), (0.12, -0.56, 1.08), (-0.02, -0.60, 1.33)])]
FL_T = [0.14 + 0.05 * k for k in range(15)]


def _flurry_keys():
    K = [(0.0, GUARD), (0.09, dict(FL_L[0], twist=-4))]
    for k, tk in enumerate(FL_T):
        K.append((tk, FL_R[k // 2 % 3] if k % 2 == 0 else FL_L[k // 2 % 3]))
    K.append((0.92, dict(HORSE, **{n: GUARD[n] for n in GUARD if n[:-1] in ('arm', 'down', 'elbow', 'twist', 'wrist', 'dev')})))
    K.append((1.0, GUARD))
    return K


FLURRY = _flurry_keys()


def flurry(body, t):
    return kpose(body, FLURRY, t)


# ---- leaping palm: crouch, jump with the right palm raised, slam it flat on the ground
CROUCH = dict(hipL=60, hipR=60, kneeL=96, kneeR=96, ankleL=30, ankleR=30, abdL=8, abdR=8, lean=34, head=-12)
LP_CROUCH = arms('lp_crouch', dict(CROUCH, **G_HIP('L'), **G_HIP('R')),
                 L=((0.24, 0.20, 0.86), (0, 0.45, -0.89), None), R=((-0.24, 0.20, 0.86), (0, 0.45, -0.89), None))
LP_UP = arms('lp_up', dict(hipL=4, hipR=4, kneeL=8, kneeR=8, ankleL=-26, ankleR=-26, lean=2, head=-12, armR=170, downR=80, elbowR=10,
                           hz=0.0, **G_FWD('L')),
             L=((0.30, -0.42, 1.36), UP, FWD), R=((-0.13, -0.16, 1.97), UP, FWD))
LP_APEX = arms('lp_apex', dict(hipL=66, hipR=58, kneeL=98, kneeR=92, ankleL=10, ankleR=10, lean=10, head=-10, armR=175, downR=80,
                               elbowR=20, hz=0.0, **G_FWD('L')),
               L=((0.32, -0.38, 1.38), UP, FWD), R=((-0.10, -0.28, 1.92), UP, FWD))
SLAM = dict(hipL=80, hipR=72, kneeL=114, kneeR=110, ankleL=34, ankleR=32, abdL=22, abdR=22, lean=48, head=-24)
LP_SLAM = arms('lp_slam', dict(SLAM, armR=60, downR=70, elbowR=10, armL=-30, downL=60, elbowL=40),
               L=((0.38, 0.14, 0.98), None, None), R=((-0.08, -0.45, 0.50), FWD, -UP))
LEAP = [(0.0, GUARD), (0.16, LP_CROUCH), (0.27, LP_UP), (0.44, LP_APEX), (0.58, dict(LP_APEX, hipL=40, hipR=36, kneeL=46, kneeR=42)),
        (0.64, LP_SLAM), (0.80, LP_SLAM), (1.0, GUARD)]
LEAP_AIR = (0.27, 0.62)


def leap(body, t):
    a, b = LEAP_AIR
    lift = 0.0
    if a < t < b:
        u = (t - a) / (b - a)
        lift = 0.95 * math.sin(math.pi * u) * (1 - 0.2 * u)
    p = interp(LEAP, t)
    p['hz'] = body.plant(dict(WBASE, **p)) + lift
    return body.pose(p)


# ---- golden body: palms together, sink and gather, burst open
PRAYER = arms('gd_prayer', dict(STANCE, hipL=8, hipR=8, kneeL=12, kneeR=12, abdL=4, abdR=4, lean=4, head=14, neck=6,
                                **G_FWD('L'), **G_FWD('R')),
              L=((0.016, -0.26, 1.30), norm(np.array([0, -0.45, 0.89])), -LEFT), R=((-0.016, -0.26, 1.30), norm(np.array([0, -0.45, 0.89])), LEFT))
GATHER = arms('gd_gather', dict(SINK, abdL=20, abdR=20, hipL=40, hipR=40, kneeL=66, kneeR=66, head=20, neck=8, lean=6,
                                **{k: PRAYER[k] for k in PRAYER if k[:-1] in ('arm', 'down', 'elbow', 'twist', 'wrist', 'dev')}),
              L=((0.016, -0.26, 1.18), norm(np.array([0, -0.45, 0.89])), -LEFT), R=((-0.016, -0.26, 1.18), norm(np.array([0, -0.45, 0.89])), LEFT))
BURST = arms('gd_burst', dict(SINK, abdL=22, abdR=22, hipL=30, hipR=30, kneeL=48, kneeR=48, lean=-8, head=-14, neck=-4,
                              armL=8, downL=-4, elbowL=8, twistL=0, wristL=80, devL=0, armR=8, downR=-4, elbowR=8, twistR=0, wristR=80, devR=0),
             L=((0.68, -0.10, 1.47), UP, LEFT), R=((-0.68, -0.10, 1.47), UP, -LEFT))
GOLDEN = [(0.0, GUARD), (0.18, PRAYER), (0.30, PRAYER), (0.50, GATHER), (0.58, BURST), (0.78, BURST), (1.0, GUARD)]


def golden(body, t):
    return kpose(body, GOLDEN, t)


HIT_KEYS = [(0.0, GUARD), (0.24, dict(GUARD, lean=-12, head=-14, twist=10, kneeL=GUARD['kneeL'] + 10, kneeR=GUARD['kneeR'] + 10,
                                       armL=GUARD['armL'] - 24, armR=GUARD['armR'] - 18, elbowL=GUARD['elbowL'] + 20)), (1.0, GUARD)]
DIE_KEYS = [(0.00, GUARD),
            (0.16, dict(GUARD, lean=-16, head=-16, twist=-14, armL=-30, downL=48, elbowL=26, armR=-20, downR=56, elbowR=30,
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
    return kpose(body, DIE_KEYS, t, ground='skin')


CLIPS = [('Idle', idle, 72, True), ('Walk', walk, 28, True), ('Run', run, 16, True),
         ('Palm1', palm1, 15, False), ('Palm2', palm2, 15, False), ('Palm3', palm3, 22, False),
         ('Flurry', flurry, 42, False), ('Leap', leap, 36, False), ('Golden', golden, 48, False),
         ('Hit', hit, 14, False), ('Die', die, 40, False)]
_s = lambda frames, u: round(u * frames / 30.0, 3)
EVENTS = {'Palm1': {'hit_s': _s(15, 0.40), 'range_m': 1.9}, 'Palm2': {'hit_s': _s(15, 0.40), 'range_m': 1.9},
          'Palm3': {'hit_s': _s(22, 0.44), 'range_m': 2.3},
          'Flurry': {'hits_s': [_s(42, t) for t in FL_T], 'range_m': 2.2},
          'Leap': {'takeoff_s': _s(36, LEAP_AIR[0]), 'land_s': _s(36, 0.64), 'max_m': 6.5},
          'Golden': {'burst_s': _s(48, 0.58), 'dur_s': 12.0}}


# ---- ataque básico: jab de esquerda e direto de direita, curtos e sem a abertura das palmas
PUNHO_L = (FWD, -LEFT)   # dedos para a frente, palma virada para dentro (punho em pé)
PUNHO_R = (FWD, LEFT)
GUARD_L = ((0.12, -0.47, 1.30),) + VERT
GUARD_R = ((-0.04, -0.34, 1.18), norm(np.array([0, -0.5, 0.86])), norm(np.array([1.0, -0.45, 0.0])))
J_HIT = arms('jab_hit', dict(STANCE, twist=-16, lean=10, head=-5, hipL=24, kneeL=32, ankleL=10, **G_FWD('L'), **G_FWD('R')),
             L=((0.05, -0.72, 1.38),) + PUNHO_L, R=GUARD_R)
X_WIND = arms('cross_wind', dict(STANCE, twist=-12, lean=4, **G_FWD('L'), **G_HIP('R')), L=GUARD_L, R=((-0.17, -0.12, 1.22),) + PUNHO_R)
X_HIT = arms('cross_hit', dict(STEP_R, twist=26, **G_FWD('R'), **G_FWD('L')), L=((0.15, -0.30, 1.24),) + VERT,
             R=((-0.02, -0.74, 1.38),) + PUNHO_R)
BASIC1 = [(0.0, GUARD), (0.16, dict(GUARD, twist=6, lean=4)), (0.36, J_HIT), (0.52, J_HIT), (1.0, GUARD)]
BASIC2 = [(0.0, GUARD), (0.2, X_WIND), (0.4, X_HIT), (0.56, X_HIT), (1.0, GUARD)]


def basic1(body, t):
    return kpose(body, BASIC1, t)


def basic2(body, t):
    return kpose(body, BASIC2, t)


CLIPS = CLIPS + [('Basic1', basic1, 13, False), ('Basic2', basic2, 14, False)]
EVENTS = dict(EVENTS, Basic1={'hit_s': _s(13, 0.36)}, Basic2={'hit_s': _s(14, 0.40)})
