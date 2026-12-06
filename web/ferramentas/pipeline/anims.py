"""Procedural in-place animation clips: Idle, Walk, Run, Jump.

Rotations are authored in armature (world) axes relative to the T-pose rest:
  +X = character's left, -Y = forward, +Z = up.
"""
import math
from mathutils import Quaternion, Vector
from scipy.interpolate import CubicSpline


def Q(axis, deg):
    return Quaternion(Vector(axis), math.radians(deg))


def QX(d):
    return Q((1, 0, 0), d)


def QY(d):
    return Q((0, 1, 0), d)


def QZ(d):
    return Q((0, 0, 1), d)


def pcurve(keys):
    ks = sorted(keys)
    ts = [k[0] for k in ks] + [ks[0][0] + 1.0]
    vs = [k[1] for k in ks] + [ks[0][1]]
    cs = CubicSpline(ts, vs, bc_type='periodic')
    t0 = ts[0]
    return lambda t: float(cs(((t - t0) % 1.0) + t0))


def sstep(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


BASE = dict(hipL=0, kneeL=0, ankleL=0, toeL=0, abdL=0, hipR=0, kneeR=0, ankleR=0, toeR=0, abdR=0,
            armL=0, armR=0, downL=77, downR=77, elbowL=12, elbowR=12, shrugL=0, shrugR=0, wristL=0, wristR=0,
            yaw=0, roll=0, pitch=0, lean=0, twist=0, side=0, neck=0, head=0, headYaw=0,
            hx=0, hy=0, hz=0)


class Body:
    def __init__(self, S):
        self.S = S
        self.L1 = S['hip_z'] - S['knee_z']
        self.L2 = S['knee_z'] - S['ankle_z']

    def drop(self, hip, knee):
        h, k = math.radians(hip), math.radians(knee)
        return self.L1 * math.cos(h) + self.L2 * math.cos(h - k)

    def foot_fwd(self, hip, knee):
        h, k = math.radians(hip), math.radians(knee)
        return self.L1 * math.sin(h) + self.L2 * math.sin(h - k)

    def plant(self, p):
        return max(self.drop(p['hipL'], p['kneeL']), self.drop(p['hipR'], p['kneeR'])) - (self.L1 + self.L2)

    def pose(self, p):
        q = dict(BASE)
        q.update(p)
        p = q
        r = {}
        r['Hips'] = QZ(p['yaw']) @ QY(p['roll']) @ QX(p['pitch'])
        r['Spine'] = QX(p['lean'] * 0.35) @ QZ(p['twist'] * 0.3) @ QY(p['side'] * 0.3)
        r['Spine1'] = QX(p['lean'] * 0.35) @ QZ(p['twist'] * 0.35) @ QY(p['side'] * 0.35)
        r['Spine2'] = QX(p['lean'] * 0.3) @ QZ(p['twist'] * 0.35) @ QY(p['side'] * 0.35)
        r['Neck'] = QX(p['neck']) @ QZ(p['headYaw'] * 0.4)
        r['Head'] = QX(p['head']) @ QZ(p['headYaw'] * 0.6)
        for side, s, L in ((1, 'L', 'Left'), (-1, 'R', 'Right')):
            r[L + 'UpLeg'] = QX(-p['hip' + s]) @ QY(-side * p['abd' + s])
            r[L + 'Leg'] = QX(p['knee' + s])
            r[L + 'Foot'] = QX(-p['ankle' + s]) @ QY(side * p['abd' + s] * 0.6)
            r[L + 'ToeBase'] = QX(-p['toe' + s])
            r[L + 'Shoulder'] = QY(side * p['shrug' + s])
            r[L + 'Arm'] = QX(-p['arm' + s]) @ QY(side * p['down' + s])
            r[L + 'ForeArm'] = QZ(-side * p['elbow' + s])
            r[L + 'Hand'] = QY(side * p['wrist' + s])
        loc = {'Hips': (p['hx'], p['hy'], p['hz'])}
        return r, loc


# ----------------------------------------------------------------------------- clips
WALK = dict(
    hip=pcurve([(0.0, 24), (0.15, 18), (0.5, -13), (0.62, -7), (0.8, 17), (0.92, 26)]),
    knee=pcurve([(0.0, 4), (0.12, 15), (0.38, 4), (0.55, 20), (0.7, 58), (0.85, 30), (0.95, 5)]),
    ankle=pcurve([(0.0, -4), (0.08, -8), (0.3, 4), (0.5, 9), (0.62, -16), (0.72, -6), (0.88, 2)]),
    toe=pcurve([(0.0, 0), (0.45, 0), (0.58, 24), (0.66, 10), (0.76, 0)]),
)
RUN = dict(
    hip=pcurve([(0.0, 36), (0.10, 22), (0.25, -10), (0.34, -24), (0.45, -12), (0.6, 32), (0.75, 60), (0.9, 50)]),
    knee=pcurve([(0.0, 22), (0.1, 40), (0.25, 26), (0.36, 38), (0.52, 100), (0.62, 118), (0.78, 74), (0.92, 30)]),
    ankle=pcurve([(0.0, 2), (0.10, 16), (0.28, -10), (0.36, -28), (0.48, -12), (0.65, 6), (0.85, 4)]),
    toe=pcurve([(0.0, 0), (0.25, 0), (0.33, 28), (0.42, 10), (0.52, 0)]),
)


def idle(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(downL=77 - 1.2 * s, downR=77 - 1.2 * s, armL=4 + 1.0 * c, armR=4 - 1.0 * c,
             elbowL=13 + 1.5 * s, elbowR=13 + 1.5 * s, abdL=3.5, abdR=3.5,
             lean=1.5 - 1.2 * s, shrugL=-0.8 * s, shrugR=-0.8 * s, head=-1 + 0.8 * s, headYaw=3.0 * c,
             roll=1.2 * c, side=-1.2 * c, kneeL=2 + 1.5 * max(0, c), kneeR=2 + 1.5 * max(0, -c), hipL=1, hipR=1)
    p['hz'] = body.plant(dict(BASE, **p)) - 0.004 * (1 + s) / 2
    return body.pose(p)


def walk(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = {}
    for side, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + side] = WALK['hip'](tt)
        p['knee' + side] = WALK['knee'](tt)
        p['ankle' + side] = WALK['ankle'](tt)
        p['toe' + side] = WALK['toe'](tt)
        p['abd' + side] = 1.5
    p['armL'] = -16 * c + 3
    p['armR'] = 16 * c + 3
    p['elbowL'] = 15 + 0.6 * max(0.0, p['armL'])
    p['elbowR'] = 15 + 0.6 * max(0.0, p['armR'])
    p['downL'] = p['downR'] = 78
    p.update(yaw=-5 * c, twist=7 * c, roll=-2.5 * s, side=1.5 * s, lean=4, head=-2, headYaw=-2 * c)
    p['hz'] = body.plant(dict(BASE, **p))
    return body.pose(p)


def run(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = {}
    for side, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + side] = RUN['hip'](tt)
        p['knee' + side] = RUN['knee'](tt)
        p['ankle' + side] = RUN['ankle'](tt)
        p['toe' + side] = RUN['toe'](tt)
        p['abd' + side] = 1.0
    p['armL'] = -38 * c + 10
    p['armR'] = 38 * c + 10
    p['elbowL'] = 86 - 16 * c
    p['elbowR'] = 86 + 16 * c
    p['downL'] = p['downR'] = 80
    p.update(yaw=-8 * c, twist=12 * c, roll=-3.5 * s, side=2 * s, lean=10, head=-7, headYaw=-3 * c)
    flight = 0.028 * (1 + math.cos(4 * math.pi * (t - 0.42))) / 2
    p['hz'] = body.plant(dict(BASE, **p)) + flight
    return body.pose(p)


JUMP_KEYS = [
    (0.00, dict(hipL=1, hipR=1, kneeL=3, kneeR=3, downL=77, downR=77, armL=3, armR=3, elbowL=13, elbowR=13, lean=1.5, abdL=3.5, abdR=3.5)),
    (0.17, dict(hipL=52, hipR=52, kneeL=88, kneeR=88, ankleL=32, ankleR=32, downL=58, downR=58, armL=-48, armR=-48,
                elbowL=16, elbowR=16, lean=26, head=-14, abdL=6, abdR=6)),
    (0.30, dict(hipL=-6, hipR=-6, kneeL=2, kneeR=2, ankleL=-32, ankleR=-32, toeL=20, toeR=20, downL=55, downR=55,
                armL=145, armR=145, elbowL=22, elbowR=22, lean=-4, head=-6, abdL=2, abdR=2, hz_add=0.06)),
    (0.46, dict(hipL=42, hipR=38, kneeL=72, kneeR=64, ankleL=-14, ankleR=-14, downL=48, downR=48, armL=72, armR=72,
                elbowL=38, elbowR=38, lean=10, head=-4, abdL=5, abdR=5, hz_add=0.05)),
    (0.68, dict(hipL=26, hipR=24, kneeL=32, kneeR=30, ankleL=8, ankleR=8, downL=64, downR=64, armL=36, armR=36,
                elbowL=30, elbowR=30, lean=6, head=-3, abdL=4, abdR=4, hz_add=0.02)),
    (0.80, dict(hipL=50, hipR=50, kneeL=84, kneeR=84, ankleL=30, ankleR=30, downL=66, downR=66, armL=16, armR=16,
                elbowL=26, elbowR=26, lean=24, head=-10, abdL=5, abdR=5)),
    (1.00, dict(hipL=1, hipR=1, kneeL=3, kneeR=3, downL=77, downR=77, armL=3, armR=3, elbowL=13, elbowR=13, lean=1.5, abdL=3.5, abdR=3.5)),
]


def jump(body, t):
    for (t0, a), (t1, b) in zip(JUMP_KEYS[:-1], JUMP_KEYS[1:]):
        if t0 <= t <= t1:
            u = sstep((t - t0) / (t1 - t0))
            break
    keys = set(a) | set(b)
    p = {}
    for k in keys:
        va = a.get(k, BASE.get(k, 0.0))
        vb = b.get(k, BASE.get(k, 0.0))
        p[k] = va + (vb - va) * u
    hz_add = p.pop('hz_add', 0.0)
    p['hz'] = body.plant(dict(BASE, **p)) + hz_add
    return body.pose(p)


CLIPS = [
    # name, fn, frames, loop
    ('Idle', idle, 72, True),
    ('Walk', walk, 28, True),
    ('Run', run, 16, True),
    ('Jump', jump, 30, False),
]


def stance_speed(body, clip, frames, fps=30):
    """Average backward speed of the planted foot -> forward speed the clip implies (m/s)."""
    curves = WALK if clip == 'Walk' else RUN
    n = 400
    tot = 0.0
    prev = None
    for i in range(n + 1):
        t = i / n
        hl, kl = curves['hip'](t), curves['knee'](t)
        hr, kr = curves['hip'](t + 0.5), curves['knee'](t + 0.5)
        if body.drop(hl, kl) >= body.drop(hr, kr):
            y = body.foot_fwd(hl, kl)
            key = 'L'
        else:
            y = body.foot_fwd(hr, kr)
            key = 'R'
        if prev is not None and prev[0] == key:
            tot += max(0.0, prev[1] - y)
        prev = (key, y)
    cycle_time = frames / fps
    return tot / cycle_time
