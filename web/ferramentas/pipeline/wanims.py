"""Wizard clips (in place, 30 fps): Idle, Walk, Run, Cast, CastArea, Hit, Die.
Right hand always holds the staff. Rotations in armature axes relative to the T-pose."""
import math
from anims import Q, QX, QY, QZ, pcurve, sstep, WALK, RUN, Body, BASE

WBASE = dict(BASE)
WBASE.update(twistL=0, twistR=0, devL=0, devR=0, downR=80, elbowR=88, armR=4, downL=77, elbowL=16)


class WBody(Body):
    def pose(self, p):
        q = dict(WBASE)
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
            r[L + 'ForeArm'] = QZ(-side * p['elbow' + s]) @ QX(side * p['twist' + s])
            r[L + 'Hand'] = QY(side * p['wrist' + s]) @ QZ(side * p['dev' + s])
        return r, {'Hips': (p['hx'], p['hy'], p['hz'])}


def keyed(keys, t, body, plant=True):
    """Interpolate parameter dicts with smoothstep between keys [(t, dict)]."""
    for (t0, a), (t1, b) in zip(keys[:-1], keys[1:]):
        if t0 <= t <= t1:
            u = sstep((t - t0) / (t1 - t0)) if t1 > t0 else 1.0
            break
    else:
        a = b = keys[-1][1]
        u = 1.0
    p = {}
    for k in set(a) | set(b):
        va = a.get(k, WBASE.get(k, 0.0))
        vb = b.get(k, WBASE.get(k, 0.0))
        p[k] = va + (vb - va) * u
    add = p.pop('hz_add', 0.0)
    if plant and 'hz' not in p:
        p['hz'] = body.plant(dict(WBASE, **p)) + add
    return body.pose(p)


IDLE_P = dict(hipL=1, hipR=1, kneeL=3, kneeR=3, abdL=3.5, abdR=3.5, lean=2)


def idle(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = dict(IDLE_P)
    p.update(downL=76 - 1.2 * s, armL=3 + 1.0 * c, elbowL=16 + 2 * s,
             downR=80, armR=4 + 1.2 * s, elbowR=88 + 2.5 * s, devR=1.5 * c,
             lean=2.5 - 1.4 * s, shrugL=-0.8 * s, shrugR=-0.8 * s, head=-1 + 1.0 * s, headYaw=3.5 * c,
             roll=1.0 * c, side=-1.0 * c, kneeL=2.5 + 1.5 * max(0, c), kneeR=2.5 + 1.5 * max(0, -c))
    p['hz'] = body.plant(dict(WBASE, **p)) - 0.004 * (1 + s) / 2
    return body.pose(p)


def walk(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = {}
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = WALK['hip'](tt) * 0.92
        p['knee' + sd] = WALK['knee'](tt)
        p['ankle' + sd] = WALK['ankle'](tt)
        p['toe' + sd] = WALK['toe'](tt)
        p['abd' + sd] = 2.0
    p['armL'] = -18 * c + 3
    p['elbowL'] = 16 + 0.6 * max(0.0, p['armL'])
    p['downL'] = 76
    p.update(armR=10 + 4 * c, elbowR=92 + 3 * c, downR=80, devR=4 * c)
    p.update(yaw=-5 * c, twist=6 * c, roll=-2.5 * s, side=1.5 * s, lean=5, head=-3, headYaw=-2 * c)
    p['hz'] = body.plant(dict(WBASE, **p))
    return body.pose(p)


def run(body, t):
    c, s = math.cos(2 * math.pi * t), math.sin(2 * math.pi * t)
    p = {}
    for sd, ph in (('L', 0.0), ('R', 0.5)):
        tt = t + ph
        p['hip' + sd] = RUN['hip'](tt) * 0.9
        p['knee' + sd] = RUN['knee'](tt)
        p['ankle' + sd] = RUN['ankle'](tt)
        p['toe' + sd] = RUN['toe'](tt)
        p['abd' + sd] = 1.5
    p['armL'] = -36 * c + 10
    p['elbowL'] = 84 - 16 * c
    p['downL'] = 79
    p.update(armR=50 + 6 * c, elbowR=46, downR=80, devR=42 + 4 * c)
    p.update(yaw=-7 * c, twist=10 * c, roll=-3 * s, side=2 * s, lean=12, head=-8, headYaw=-3 * c)
    flight = 0.026 * (1 + math.cos(4 * math.pi * (t - 0.42))) / 2
    p['hz'] = body.plant(dict(WBASE, **p)) + flight
    return body.pose(p)


CAST_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.28, dict(IDLE_P, armR=15, downR=65, elbowR=130, devR=24, twistR=30, twist=14, lean=-4, head=-2,
                armL=30, downL=70, elbowL=42, hipL=6, kneeL=8)),
    (0.45, dict(armR=85, downR=102, elbowR=36, devR=84, twistR=0, twist=-12, lean=9, head=-6,
                armL=52, downL=66, elbowL=16, hipL=18, kneeL=14, ankleL=6, hipR=-8, kneeR=8, abdL=4, abdR=4)),
    (0.68, dict(armR=78, downR=98, elbowR=42, devR=76, twist=-8, lean=7, head=-5,
                armL=34, downL=70, elbowL=22, hipL=14, kneeL=12, hipR=-6, kneeR=8, abdL=4, abdR=4)),
    (1.00, dict(IDLE_P)),
]
AREA_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.32, dict(IDLE_P, armR=152, downR=90, elbowR=10, devR=78, armL=112, downL=66, elbowL=34,
                lean=-7, head=-12, kneeL=6, kneeR=6, hz_add=0.01)),
    (0.48, dict(armR=26, downR=90, elbowR=118, devR=36, armL=34, downL=70, elbowL=40, lean=22, head=-14,
                hipL=38, hipR=38, kneeL=64, kneeR=64, ankleL=24, ankleR=24, abdL=7, abdR=7)),
    (0.66, dict(armR=26, downR=90, elbowR=116, devR=36, armL=26, downL=68, elbowL=36, lean=20, head=-12,
                hipL=36, hipR=36, kneeL=60, kneeR=60, ankleL=22, ankleR=22, abdL=7, abdR=7)),
    (1.00, dict(IDLE_P)),
]
HIT_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.22, dict(IDLE_P, lean=-14, head=-14, twist=9, armL=-18, downL=58, elbowL=36, armR=-8, elbowR=96, devR=-12,
                kneeL=10, kneeR=10, hipL=6, hipR=6)),
    (1.00, dict(IDLE_P)),
]
DIE_KEYS = [
    (0.00, dict(IDLE_P)),
    (0.18, dict(IDLE_P, lean=-12, head=-14, armL=-22, downL=52, elbowL=30, armR=-10, elbowR=96, kneeL=12, kneeR=14, hz=-0.012)),
    (0.45, dict(hz=-0.245, hipL=42, hipR=46, kneeL=84, kneeR=90, ankleL=24, ankleR=26, lean=22, head=8, armL=12, downL=74,
                elbowL=30, armR=10, downR=78, elbowR=60, abdL=6, abdR=6)),
    (0.74, dict(pitch=-58, hz=-0.52, hy=0.22, hipL=18, hipR=24, kneeL=46, kneeR=52, lean=-6, head=6,
                armL=40, downL=40, elbowL=20, armR=50, downR=30, elbowR=50, devR=50, twistR=-15, abdL=6, abdR=6)),
    (1.00, dict(pitch=-86, hz=-0.80, hy=0.36, hipL=6, hipR=10, kneeL=18, kneeR=24, lean=0, head=10,
                armL=24, downL=18, elbowL=18, armR=80, downR=-10, elbowR=45, devR=90, twistR=-30, abdL=8, abdR=8)),
]


def cast(body, t):
    return keyed(CAST_KEYS, t, body)


def cast_area(body, t):
    return keyed(AREA_KEYS, t, body)


def hit(body, t):
    return keyed(HIT_KEYS, t, body)


def die(body, t):
    return keyed(DIE_KEYS, t, body)


CLIPS = [
    ('Idle', idle, 72, True),
    ('Walk', walk, 28, True),
    ('Run', run, 16, True),
    ('Cast', cast, 24, False),
    ('CastArea', cast_area, 30, False),
    ('Hit', hit, 14, False),
    ('Die', die, 40, False),
]
EVENTS = {'Cast': {'release_s': round(0.45 * 24 / 30, 3)}, 'CastArea': {'impact_s': round(0.48 * 30 / 30, 3)}}
