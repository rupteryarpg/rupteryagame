"""Shared sculpt/build helpers for the top-down cast (generalised from the wizard)."""
import math
import numpy as np
from builder import Section, X, Y, Z, norm, smoothstep, mixw, sgnpow
from characters import Rig, HEAD_ANG, TORSO_ANG, LIMB_ANG, rrect
from wizard import strand, gomo, tube_along, icosphere
from wanims import WBody, WBASE, keyed
from anims import QX, QY, QZ, pcurve, WALK, RUN
from characters import skeleton
from scipy.interpolate import PchipInterpolator
from scipy.optimize import minimize
from mathutils import Matrix, Quaternion
from scipy.spatial import cKDTree


def build_head(B, rig, S, rings, sc, f):
    """Head loft + nose/ears/eyes per feature dict f. Returns (sec, base, hp)."""
    base = np.array([0.0, f.get('y0', 0.0), S['head_z'] - f.get('drop', 0.035)])
    keys = [(z * sc, w * sc, df * sc, db * sc, 0.0, -yc * sc, p, tilt * sc) for (z, w, df, db, yc, tilt, p) in rings]
    sec = Section(base, Z, X, -Y, keys)
    hw = rig.bone('Head')
    skin = f['skin']
    B.loft('head', sec, [k[0] for k in keys], HEAD_ANG, skin, hw, cap0=skin, cap1=skin)

    def hp(x, y, z):
        return base + sc * np.array([x, y, z], float)
    if 'nose' in f:
        B.hull('nose', [hp(*p) for p in f['nose']], skin, hw)
    if f.get('ears', True) is True:
        for side in (1, -1):
            pts = [(0.082, 0.032, 0.116), (0.082, -0.004, 0.123), (0.082, 0.036, 0.178), (0.082, 0.0, 0.172),
                   (0.106, 0.040, 0.120), (0.105, 0.010, 0.127), (0.109, 0.046, 0.174), (0.103, 0.014, 0.178),
                   (0.107, 0.036, 0.19)]
            B.hull('ears', [hp(side * x, y, z) for x, y, z in pts], skin, hw)
    ex, ez = f.get('eye', (0.037, 0.156))
    ek, eh = f.get('eye_k', 1.0), f.get('eye_h', 1.0)
    eye = [(-0.0135 * ek, -0.0004), (-0.006 * ek, 0.0046 * eh), (0.0055 * ek, 0.0055 * eh), (0.014 * ek, 0.0022 * eh),
           (0.0095 * ek, -0.0038 * eh), (-0.0038 * ek, -0.0047 * eh)]
    pr = f.get('pupil', 0.0052) * ek
    iris = [(pr * math.cos(math.radians(a)) - 0.0012, pr * math.sin(math.radians(a)) * min(1.0, eh * 1.1)) for a in range(0, 360, 60)]
    lid = [(-0.0145 * ek, 0.0004), (-0.0062 * ek, 0.0050 * eh), (0.0058 * ek, 0.0060 * eh), (0.0152 * ek, 0.0026 * eh),
           (0.0156 * ek, 0.0052 * eh), (0.0058 * ek, 0.0090 * eh), (-0.0062 * ek, 0.0080 * eh), (-0.0145 * ek, 0.0028)]
    for side in (1, -1):
        hit = B.cast(['head'], hp(side * ex, -0.3, ez), Y)
        B.decal('face', ['head'], hit, [(side * a * sc, b * sc) for a, b in eye], f.get('sclera', 'eye_white'), offset=0.0016)
        B.decal('face', ['head'], hit, [(side * a * sc, b * sc) for a, b in iris], 'eye_dark', offset=0.0029)
        B.decal('face', ['head'], hit, [(side * a * sc, b * sc) for a, b in lid], f.get('lid', 'eye_dark'), offset=0.0034)
    return sec, base, hp


def brow_tufts(B, rig, hp, sc, color, ex=0.037, z=0.183, angle=0.42, k=1.0):
    hw = rig.bone('Head')
    for side in (1, -1):
        for i, (x0, lz, ln) in enumerate(((0.014, z - 0.002, 0.03), (0.034, z + 0.002, 0.034), (0.054, z, 0.036))):
            h = B.cast(['head'], hp(side * x0, -0.3, lz), Y)
            if h is None:
                continue
            P0, N, _ = h
            d = norm(np.array([side * 0.95, -0.1, angle + 0.06 * i]))
            pts = [P0 - N * 0.004, P0 + N * 0.011 * sc + d * ln * 0.45 * sc * k, P0 + N * 0.014 * sc + d * ln * sc * k]
            strand(B, 'brows', pts, [0.02 * sc * k, 0.016 * sc * k, 0], [0.012 * sc, 0.011 * sc, 0], color, hw, N)


def grip_hand(B, rig, S, side, skin, k=1.15):
    """Closed fist; the held handle runs along Y through it. Returns the grip centre point."""
    wx, az = S['wrist_x'], S['arm_z']
    keys = [(-0.015, 0.031, 0.023, 0.023, 0, 0, 3.0), (0.02, 0.046, 0.026, 0.027, 0, -0.003, 3.0),
            (0.058, 0.050, 0.024, 0.026, 0, -0.005, 3.0), (0.086, 0.049, 0.021, 0.023, 0, -0.008, 3.0)]
    keys = [(s * k, w * k, a * k, b * k, cu * k, cv * k, p) for s, w, a, b, cu, cv, p in keys]
    sec = Section((side * wx, 0, az), side * X, -Y, Z, keys)
    hw = rig.arm(side)
    B.loft('hand', sec, [kk[0] for kk in keys], [22.5 + 45 * i for i in range(8)], skin, hw)

    def P(s, v, y=0.0):
        return np.array([side * (wx + s * k), y * k, az + v * k])
    tube_along(B, 'hand', [P(0.080, -0.006), P(0.112, -0.013), P(0.134, -0.046), P(0.114, -0.081), P(0.082, -0.085)],
               [0.096 * k, 0.094 * k, 0.09 * k, 0.086 * k, 0.08 * k], [0.034 * k, 0.034 * k, 0.032 * k, 0.03 * k, 0.026 * k],
               skin, hw, Y, n=8, p=3.0)
    B.hull('hand', [P(0.015, 0.006, -0.03), P(0.015, -0.014, -0.032), P(0.05, 0.004, -0.044), P(0.05, -0.02, -0.046),
                    P(0.09, -0.03, -0.06), P(0.1, -0.05, -0.058), P(0.084, -0.052, -0.066), P(0.07, -0.02, -0.06)], skin, hw)
    return P(0.097, -0.046)


def grip_point(S, side, k=1.15):
    """Same point grip_hand() returns, without building anything."""
    return np.array([side * (S['wrist_x'] + 0.097 * k), 0.0, S['arm_z'] - 0.046 * k])


def shell(B, part, sec, zs, ts, opens, color, wfn, edge=None, hem=None, jag=None, closed_front=False, tilt0=0.0):
    """Clothing shell around a torso Section: open at the front (angle per ring), optional darker edge band
    (first/last face column), hem colour on the bottom segment, jagged (tattered) bottom ring."""
    rings, cents = [], []
    even = max(opens) >= 44
    for i, (z, t, o) in enumerate(zip(zs, ts, opens)):
        if closed_front:
            ang = [0, 22, 45, 68, 90, 112, 135, 158, 180, 202, 225, 248, 270, 292, 315, 338]
        elif even:
            ang = [o + (360 - 2 * o) * k / 14.0 for k in range(15)]
        else:
            ang = [o, o + 8, 52, 76, 100, 125, 152, 180, 208, 235, 260, 284, 308, 352 - o, 360 - o]
        pts, c = sec.ring(z, ang, t, tilt_add=tilt0 if i == 0 else 0.0)
        if i == 0 and jag:
            pts = pts.copy()
            for j in range(len(pts)):
                pts[j, 2] -= jag * (1.0 if j % 2 == 0 else 0.0)
        rings.append(pts)
        cents.append(c)
    n = len(rings[0])

    def col(i, j):
        if hem and i == 0:
            return hem
        if edge and not closed_front and j in (0, n - 2):
            return edge
        return color
    B.loft_pts(part, rings, cents, col, wfn, closed=closed_front)


class Pose(WBody):
    """WBody + extra bones driven by params ('xtra': {bone: Quaternion in armature axes}), forward kinematics,
    linear-blend skinning of the build mesh (ground contact) and a small pose solver."""
    def __init__(self, S, extra=()):
        super().__init__(S)
        self.extra = list(extra)
        self.mesh = None
        self.info = {}
        self.cache = {}
        self._bones = None

    def setup(self, V=None, W=None, extra=None, info=None):
        if extra is not None:
            self.extra = list(extra)
            self._bones = None
        if info is not None:
            self.info = info
        if V is not None:
            names = [b[0] for b in self.bones()]
            ix = {n: i for i, n in enumerate(names)}
            V = np.asarray(V, float)
            Wm = np.zeros((len(V), len(names)))
            for vi, w in enumerate(W):
                tot = sum(w.values()) or 1.0
                for b, val in w.items():
                    Wm[vi, ix[b]] += val / tot
            self.mesh = (V, Wm)
            xi = [ix[b[0]] for b in self.extra]
            dom = Wm.argmax(1)
            self.items = {b[0]: np.where(dom == ix[b[0]])[0] for b in self.extra}
            self.body_mask = ~np.isin(dom, xi) if xi else np.ones(len(V), bool)

    def plant(self, p):
        if self.mesh is None:
            return super().plant(p)
        return self.ground_hz(p)

    def bones(self):
        if self._bones is None:
            self._bones = [(n, np.array(h, float), np.array(t, float), p) for n, h, t, p in list(skeleton(self.S)) + self.extra]
        return self._bones

    def pose(self, p):
        rot, loc = super().pose(p)
        for bone, q in p.get('xtra', {}).items():
            rot[bone] = q
        return rot, loc

    def fk(self, rot, loc):
        """bone -> (R world delta 3x3, head position, rest head)."""
        out = {}
        for n, h, t, par in self.bones():
            q = rot.get(n)
            Rq = np.eye(3) if q is None else np.array(q.to_matrix())
            l = np.asarray(loc.get(n, (0.0, 0.0, 0.0)), float)
            if par is None:
                R, pos = Rq, h + l
            else:
                Rp, pp, hp = out[par]
                R, pos = Rp @ Rq, pp + Rp @ (h - hp + l)
            out[n] = (R, pos, h)
        return out

    @staticmethod
    def point(fk, bone, x):
        R, pos, h = fk[bone]
        return R @ (np.asarray(x, float) - h) + pos

    def skin(self, rot, loc):
        V, Wm = self.mesh
        fk = self.fk(rot, loc)
        out = np.zeros_like(V)
        for i, (n, h, t, par) in enumerate(self.bones()):
            w = Wm[:, i]
            m = w > 0
            if not m.any():
                continue
            R, pos, hh = fk[n]
            out[m] += w[m, None] * ((V[m] - hh) @ R.T + pos)
        return out

    def ground_hz(self, p):
        """Hips height offset that rests the lowest point of the skinned mesh on the ground (z = 0)."""
        if self.mesh is None:
            return self.plant(dict(WBASE, **{k: v for k, v in p.items() if k != 'xtra'}))
        q = dict(p)
        q['hz'] = 0.0
        rot, loc = self.pose(q)
        return -float(self.skin(rot, loc)[self.body_mask, 2].min())

    def item_rest(self, bone):
        V, Wm = self.mesh
        h = next(b[1] for b in self.bones() if b[0] == bone)
        return V[self.items[bone]] - h

    def set_world(self, rot, loc, bone, Rw, pw):
        """Pose an extra bone so it has world rotation Rw (delta from rest) and head position pw."""
        fk = self.fk(rot, loc)
        par = next(b[3] for b in self.bones() if b[0] == bone)
        h = next(b[1] for b in self.bones() if b[0] == bone)
        Rp, pp, hp = fk[par]
        rot[bone] = Matrix((Rp.T @ Rw).tolist()).to_quaternion()
        loc[bone] = tuple(Rp.T @ (np.asarray(pw, float) - pp) - (h - hp))
        return rot, loc


def flat_rot(long_rest, normal_rest, d_world, up=1.0):
    """Rotation taking the item's rest long axis to horizontal d_world and its rest normal to world +Z (or -Z)."""
    a = norm(np.asarray(long_rest, float))
    n = np.asarray(normal_rest, float)
    n = norm(n - a * np.dot(n, a))
    Rr = np.stack([a, np.cross(n, a), n], 1)
    d = norm(np.array([d_world[0], d_world[1], 0.0]))
    z = np.array([0, 0, up])
    Rw = np.stack([d, np.cross(z, d), z], 1)
    return Rw @ Rr.T


def slerp_m(R0, R1, u):
    q0 = Matrix(R0.tolist()).to_quaternion()
    q1 = Matrix(R1.tolist()).to_quaternion()
    return np.array(q0.slerp(q1, u).to_matrix())


def _drop_plan(body, pose_fn, bone, t_rel, long_rest, normal_rest, spin, push, up, clear=0.045):
    """Where the released item comes to rest: near the hand, flat, and clear of the body's final pose."""
    r0, l0 = pose_fn(t_rel)
    fk0 = body.fk(r0, l0)
    R0, p0, _ = fk0[bone]
    a_w = R0 @ np.asarray(long_rest, float)
    hips = fk0['Hips'][1]
    out = np.array([p0[0] - hips[0], p0[1] - hips[1], 0.0])
    out = norm(out) if np.linalg.norm(out) > 1e-6 else np.array([1.0, 0, 0])
    if math.hypot(a_w[0], a_w[1]) > 0.5:
        ang0 = math.atan2(a_w[1], a_w[0])
    else:
        ang0 = math.atan2(out[1], out[0]) + math.pi / 2
    ang0 += math.radians(spin)
    Vi = body.item_rest(bone)
    rB, lB = pose_fn(1.0)
    skB = body.skin(rB, lB)[body.body_mask]
    skB = skB[skB[:, 2] < 0.3]
    tree = cKDTree(skB[:, :2])
    guess = p0[:2] + out[:2] * push
    best = None
    for da in range(-180, 180, 15):
        ang = ang0 + math.radians(da)
        Rf = flat_rot(long_rest, normal_rest, (math.cos(ang), math.sin(ang)), up)
        Pi = (Vi @ Rf.T)[:, :2]
        for r in np.arange(0.0, 1.21, 0.1):
            for ph in (np.linspace(0, 2 * math.pi, 16, endpoint=False) if r > 0 else [0.0]):
                c = guess + r * np.array([math.cos(ph), math.sin(ph)])
                d = float(tree.query(Pi + c, k=1)[0].min())
                cost = r + 0.004 * abs(da) + (0.0 if d >= clear else 5.0 + (clear - d) * 50)
                if best is None or cost < best[0]:
                    best = (cost, Rf, c)
    _, Rf, c = best
    pf = np.array([c[0], c[1], -float((Vi @ Rf.T)[:, 2].min()) + 0.002])
    return R0, p0, Rf, pf, Vi


def drop_item(body, pose_fn, t, bone, t_rel, t_land, long_rest, normal_rest, spin=50.0, push=0.18, up=1.0):
    """Pose at t from pose_fn(t) -> (rot, loc) with `bone` released from the hand at t_rel and resting flat on the
    floor from t_land (falls with gravity-like easing, never through the floor)."""
    rot, loc = pose_fn(t)
    if t <= t_rel or body.mesh is None:
        return rot, loc
    key = (bone, t_rel, t_land, id(pose_fn.__code__))
    if key not in body.cache:
        body.cache[key] = _drop_plan(body, pose_fn, bone, t_rel, long_rest, normal_rest, spin, push, up)
    R0, p0, Rf, pf, Vi = body.cache[key]
    u = min(1.0, (t - t_rel) / (t_land - t_rel))
    R = slerp_m(R0, Rf, u * u * (3 - 2 * u))
    pw = p0 + (pf - p0) * u
    pw[2] = p0[2] + (pf[2] - p0[2]) * u * u
    if t > t_land:
        b = (t - t_land) / 0.12
        if b < 1.0:
            pw[2] += 0.035 * math.sin(math.pi * b) * (1 - b)
    pw[2] = max(pw[2], -float((Vi @ R.T)[:, 2].min()) + 0.002)
    return body.set_world(rot, loc, bone, R, pw)


def lerp_keys(keys, t):
    for (t0, a), (t1, b) in zip(keys[:-1], keys[1:]):
        if t0 <= t <= t1:
            from anims import sstep
            u = sstep((t - t0) / (t1 - t0)) if t1 > t0 else 1.0
            out = {}
            for k in set(a) | set(b):
                va, vb = a.get(k, WBASE.get(k, 0.0)), b.get(k, WBASE.get(k, 0.0))
                out[k] = va + (vb - va) * u
            return out
    return dict(keys[-1][1])


_KC = {}


def interp(keys, t):
    """Monotone cubic (PCHIP) through parameter dicts [(t, dict)]: motion only eases at extremes and holds."""
    sig = tuple((tk, tuple(sorted(d.items()))) for tk, d in keys)
    if sig not in _KC:
        ts = [k[0] for k in keys]
        names = set().union(*[set(d) for _, d in keys])
        _KC[sig] = ({n: PchipInterpolator(ts, [d.get(n, WBASE.get(n, 0.0)) for _, d in keys]) for n in names},
                    ts[0], ts[-1])
    fns, a, b = _KC[sig]
    tt = min(max(t, a), b)
    return {n: float(f(tt)) for n, f in fns.items()}


def kpose(body, keys, t, ground='plant', post=None):
    """Keyed pose. 'lift' in keys is added to the grounded hips height. ground: 'plant' (legs only),
    'skin' (lowest skinned vertex rests on the floor) or None (use 'hz' from keys)."""
    p = interp(keys, t)
    lift = p.pop('lift', 0.0)
    if post:
        post(p, t)
    if ground == 'plant':
        p['hz'] = body.plant(dict(WBASE, **{k: v for k, v in p.items() if k != 'xtra'})) + lift
    elif ground == 'skin':
        p['hz'] = body.ground_hz(p) + lift
    return body.pose(p)


def solve(body, base, names, cost, restarts=3, seed=1, spread=20.0):
    """Nelder-Mead over pose parameters (degrees): cost(fk, p) -> float."""
    rng = np.random.default_rng(seed)
    x0 = np.array([base.get(n, WBASE.get(n, 0.0)) for n in names], float)

    def f(x):
        p = dict(base)
        p.update(zip(names, x))
        rot, loc = body.pose(p)
        return cost(body.fk(rot, loc), p) + 1e-6 * float(np.sum((x - x0) ** 2))
    best = None
    for r in range(restarts):
        xs = x0 if r == 0 else x0 + rng.normal(0, spread, len(x0))
        res = minimize(f, xs, method='Nelder-Mead',
                       options=dict(maxiter=8000, maxfev=16000, xatol=0.01, fatol=1e-12, adaptive=True))
        if best is None or res.fun < best.fun:
            best = res
    p = dict(base)
    p.update({n: round(float(v), 2) for n, v in zip(names, best.x)})
    return p, float(best.fun)
