"""Low-poly character geometry builder (pure numpy).

Everything is built directly in final T-pose world coordinates (Blender convention:
Z up, character faces -Y, character's left side is +X, 1 unit = 1 meter).
Each vertex carries bone weights, each face carries a palette color name.
"""
import numpy as np
from scipy.spatial import ConvexHull

X = np.array([1.0, 0.0, 0.0])
Y = np.array([0.0, 1.0, 0.0])
Z = np.array([0.0, 0.0, 1.0])


def norm(v):
    v = np.asarray(v, float)
    n = np.linalg.norm(v)
    return v / n if n > 1e-12 else v


def smoothstep(e0, e1, x):
    if e1 == e0:
        return 1.0 if x >= e1 else 0.0
    t = min(max((x - e0) / (e1 - e0), 0.0), 1.0)
    return t * t * (3.0 - 2.0 * t)


def sgnpow(x, e):
    return np.sign(x) * np.abs(x) ** e


def newell(P):
    n = np.zeros(3)
    m = len(P)
    for i in range(m):
        a, b = P[i], P[(i + 1) % m]
        n += np.array([(a[1] - b[1]) * (a[2] + b[2]),
                       (a[2] - b[2]) * (a[0] + b[0]),
                       (a[0] - b[0]) * (a[1] + b[1])])
    return n


def chain_weights(s, starts, names, blends):
    """1D bone chain weighting. names[k] owns the interval starting at starts[k-1]."""
    b = 0.0
    for st, bl in zip(starts, blends):
        b += smoothstep(st - bl, st + bl, s)
    k = int(np.floor(b + 1e-9))
    f = b - k
    if k >= len(names) - 1:
        return {names[-1]: 1.0}
    if f < 1e-4:
        return {names[k]: 1.0}
    return {names[k]: 1.0 - f, names[k + 1]: f}


def mixw(*pairs):
    out = {}
    for w, f in pairs:
        for k, v in w.items():
            out[k] = out.get(k, 0.0) + v * f
    return out


def ray_tris(orig, d, T):
    v0, v1, v2 = T[:, 0], T[:, 1], T[:, 2]
    e1 = v1 - v0
    e2 = v2 - v0
    pvec = np.cross(d, e2)
    det = np.einsum('ij,ij->i', e1, pvec)
    ok = np.abs(det) > 1e-14
    inv = np.zeros_like(det)
    inv[ok] = 1.0 / det[ok]
    tvec = orig - v0
    u = np.einsum('ij,ij->i', tvec, pvec) * inv
    qvec = np.cross(tvec, e1)
    v = np.einsum('j,ij->i', d, qvec) * inv
    t = np.einsum('ij,ij->i', e2, qvec) * inv
    ok &= (u >= -1e-9) & (v >= -1e-9) & (u + v <= 1 + 1e-9) & (t > 1e-7)
    if not ok.any():
        return None
    i = int(np.argmin(np.where(ok, t, np.inf)))
    return t[i], i, u[i], v[i]


class Section:
    """A body section described by interpolated elliptic/superelliptic cross sections.

    keys: list of (s, w, df, db, cu, cv, p, tilt)
      s     position along axis
      w     half extent along u
      df/db half extent along +v ("front") / -v ("back")
      cu/cv center offset along u / v
      p     superellipse exponent (2 = ellipse, higher = boxier)
      tilt  offset along axis proportional to cos(angle) (front moves by +tilt)
    angle convention: measured from +v toward +u.
    """

    def __init__(self, origin, axis, u, v, keys):
        self.o = np.asarray(origin, float)
        self.a = norm(axis)
        self.u = norm(u)
        self.v = norm(v)
        ks = []
        for k in keys:
            k = list(k) + [0.0] * (8 - len(k))
            if len(k) >= 7 and k[6] == 0:
                k[6] = 2.0
            ks.append(k)
        self.keys = np.array(sorted(ks, key=lambda k: k[0]), float)

    def params(self, s):
        K = self.keys
        if s <= K[0, 0]:
            return K[0].copy()
        if s >= K[-1, 0]:
            return K[-1].copy()
        i = np.searchsorted(K[:, 0], s) - 1
        f = (s - K[i, 0]) / (K[i + 1, 0] - K[i, 0])
        return K[i] * (1 - f) + K[i + 1] * f

    def center(self, s):
        _, w, df, db, cu, cv, p, tilt = self.params(s)
        return self.o + self.a * s + self.u * cu + self.v * cv

    def ring(self, s, angles, t=0.0, sx=1.0, tilt_add=0.0, dv=0.0, du=0.0):
        _, w, df, db, cu, cv, p, tilt = self.params(s)
        a = np.radians(np.asarray(angles, float))
        sn, cs = np.sin(a), np.cos(a)
        e = 2.0 / p
        if np.isscalar(t):
            t = np.full(len(a), t)
        else:
            t = np.asarray(t, float)
        pu = (w * sx + t) * sgnpow(sn, e)
        pv = np.where(cs >= 0, df + t, db + t) * sgnpow(cs, e)
        c = self.o + self.a * s + self.u * (cu + du) + self.v * (cv + dv)
        pts = (c[None, :] + pu[:, None] * self.u[None, :] + pv[:, None] * self.v[None, :]
               + ((tilt + tilt_add) * cs)[:, None] * self.a[None, :])
        return pts, c


class Builder:
    def __init__(self):
        self.V = []
        self.W = []
        self.F = []
        self.C = []
        self.P = []
        self._cache = {}

    # ------------------------------------------------------------------ basics
    def v(self, p, w):
        self.V.append(np.array(p, float))
        self.W.append(dict(w))
        return len(self.V) - 1

    def f(self, ids, col, part):
        self.F.append(list(ids))
        self.C.append(col)
        self.P.append(part)

    # ------------------------------------------------------------------ lofts
    def loft_pts(self, part, rings, centers, color, wfn, closed=True,
                 cap0=None, cap1=None, cap0_pt=None, cap1_pt=None):
        """rings: list of (n,3) arrays. color: str or fn(seg, j) -> str|None."""
        R = len(rings)
        n = len(rings[0])
        ids = [[self.v(p, wfn(p)) for p in ring] for ring in rings]
        faces = []
        nj = n if closed else n - 1
        for i in range(R - 1):
            for j in range(nj):
                j2 = (j + 1) % n
                col = color(i, j) if callable(color) else color
                if col is None:
                    continue
                faces.append(([ids[i][j], ids[i][j2], ids[i + 1][j2], ids[i + 1][j]], col, i))
        flip = None
        for quad, col, i in faces:
            P = np.array([self.V[q] for q in quad])
            nr = newell(P)
            ctr = P.mean(0)
            c0, c1 = np.asarray(centers[i]), np.asarray(centers[i + 1])
            ax = c1 - c0
            if np.linalg.norm(ax) < 1e-9:
                continue
            t = np.clip(np.dot(ctr - c0, ax) / np.dot(ax, ax), 0, 1)
            radial = ctr - (c0 + ax * t)
            if np.linalg.norm(radial) < 1e-6 or np.linalg.norm(nr) < 1e-12:
                continue
            if abs(np.dot(norm(nr), norm(radial))) < 0.25:
                continue
            flip = np.dot(nr, radial) < 0
            break
        flip = bool(flip)
        for quad, col, i in faces:
            self.f(quad[::-1] if flip else quad, col, part)
        if closed:
            for cap, cpt, ring_i, other_i in ((cap0, cap0_pt, 0, 1), (cap1, cap1_pt, R - 1, R - 2)):
                if cap is None:
                    continue
                out = np.asarray(centers[ring_i]) - np.asarray(centers[other_i])
                rid = ids[ring_i]
                if cpt is None:
                    P = np.array([self.V[q] for q in rid])
                    nr = newell(P)
                    face = rid if np.dot(nr, out) > 0 else rid[::-1]
                    self.f(face, cap, part)
                else:
                    cid = self.v(cpt, wfn(cpt))
                    for j in range(n):
                        tri = [rid[j], rid[(j + 1) % n], cid]
                        P = np.array([self.V[q] for q in tri])
                        nr = newell(P)
                        ctr = P.mean(0)
                        ref = np.asarray(centers[ring_i]) - out * 0.5
                        if np.dot(nr, ctr - ref) < 0:
                            tri = tri[::-1]
                        self.f(tri, cap, part)
        self._cache.clear()
        return ids

    def loft(self, part, sec, ss, angles, color, wfn, ts=0.0, closed=True,
             cap0=None, cap1=None, cap0_pt=None, cap1_pt=None, ring_kw=None):
        rings, centers = [], []
        for k, s in enumerate(ss):
            t = ts[k] if isinstance(ts, (list, tuple)) else ts
            kw = dict(ring_kw[k]) if ring_kw else {}
            ang = kw.pop('angles', angles)
            pts, c = sec.ring(s, ang, t, **kw)
            rings.append(pts)
            centers.append(c)
        return self.loft_pts(part, rings, centers, color, wfn, closed, cap0, cap1, cap0_pt, cap1_pt)

    # ------------------------------------------------------------------ hull
    def hull(self, part, pts, color, w):
        pts = np.asarray(pts, float)
        h = ConvexHull(pts)
        used = sorted(set(h.simplices.flatten().tolist()))
        idm = {k: self.v(pts[k], w(pts[k]) if callable(w) else w) for k in used}
        ctr = pts[used].mean(0)
        for simp in h.simplices:
            a, b, c = [int(x) for x in simp]
            P = pts[[a, b, c]]
            nr = np.cross(P[1] - P[0], P[2] - P[0])
            if np.dot(nr, P.mean(0) - ctr) < 0:
                b, c = c, b
            col = color(norm(nr) if np.dot(nr, P.mean(0) - ctr) >= 0 else -norm(nr), P.mean(0)) if callable(color) else color
            self.f([idm[a], idm[b], idm[c]], col, part)
        self._cache.clear()

    def box(self, part, center, size, color, w, rot=None, taper=None):
        """Oriented box via hull. rot: 3x3 matrix (columns = local axes)."""
        c = np.asarray(center, float)
        sx, sy, sz = np.asarray(size, float) / 2
        R = np.eye(3) if rot is None else np.asarray(rot, float)
        pts = []
        for dx in (-1, 1):
            for dy in (-1, 1):
                for dz in (-1, 1):
                    k = 1.0
                    if taper is not None and dz > 0:
                        k = taper
                    loc = np.array([dx * sx * k, dy * sy * k, dz * sz])
                    pts.append(c + R @ loc)
        self.hull(part, pts, color, w)

    # ------------------------------------------------------------------ queries
    def tris(self, parts):
        key = tuple(sorted(parts))
        if key in self._cache:
            return self._cache[key]
        tri_ids = []
        for ids, prt in zip(self.F, self.P):
            if prt in parts:
                for k in range(1, len(ids) - 1):
                    tri_ids.append((ids[0], ids[k], ids[k + 1]))
        T = np.array([[self.V[a], self.V[b], self.V[c]] for a, b, c in tri_ids])
        self._cache[key] = (T, tri_ids)
        return T, tri_ids

    def cast(self, parts, origin, d, front_only=True):
        T, tri_ids = self.tris(parts)
        if len(T) == 0:
            return None
        d = norm(d)
        r = ray_tris(np.asarray(origin, float), d, T)
        if r is None:
            return None
        t, i, bu, bv = r
        hit = np.asarray(origin, float) + d * t
        a, b, c = tri_ids[i]
        nr = norm(np.cross(T[i][1] - T[i][0], T[i][2] - T[i][0]))
        if front_only and np.dot(nr, d) > 0:
            return None
        w = mixw((self.W[a], 1 - bu - bv), (self.W[b], bu), (self.W[c], bv))
        return hit, nr, w

    def cast_radial(self, parts, z, phi_deg, axis_xy=(0.0, 0.0), R=0.6):
        """Cast from outside toward a vertical axis at height z. phi: 0=front(-Y), 90=left(+X)."""
        a = np.radians(phi_deg)
        dirv = np.array([np.sin(a), -np.cos(a), 0.0])
        c = np.array([axis_xy[0], axis_xy[1], z])
        return self.cast(parts, c + dirv * R, -dirv)

    # ------------------------------------------------------------------ decals
    def decal(self, part, targets, hit, shape, color, offset=0.0025, thick=0.0,
              up=(0, 0, 1), wfn=None, sink=0.003, fan=True):
        """Project a 2D polygon (in tangent plane at hit) onto target surface.
        hit: result of cast() (point, normal, weights)."""
        if hit is None:
            return
        H, N, W0 = hit
        upv = np.asarray(up, float)
        t1 = np.cross(upv, N)
        if np.linalg.norm(t1) < 1e-6:
            t1 = np.cross(Y, N)
        t1 = norm(t1)
        t2 = np.cross(N, t1)
        base, ws = [], []
        for (a, b) in shape:
            Q = H + a * t1 + b * t2
            h2 = self.cast(targets, Q + N * 0.15, -N)
            if h2 is None:
                P, w = Q, W0
            else:
                P, _, w = h2
            base.append(P)
            ws.append(w if wfn is None else wfn(P))
        base = np.array(base)
        ctr2d = np.mean(np.asarray(shape, float), 0)
        Qc = H + ctr2d[0] * t1 + ctr2d[1] * t2
        hc = self.cast(targets, Qc + N * 0.15, -N)
        Pc, wc = (Qc, W0) if hc is None else (hc[0], hc[2])
        if wfn is not None:
            wc = wfn(Pc)
        top_off = offset + thick
        top = [self.v(p + N * top_off, w) for p, w in zip(base, ws)]
        if fan:
            c_id = self.v(Pc + N * top_off, wc)
            m = len(top)
            for j in range(m):
                tri = [top[j], top[(j + 1) % m], c_id]
                P = np.array([self.V[q] for q in tri])
                if np.dot(newell(P), N) < 0:
                    tri = tri[::-1]
                self.f(tri, color, part)
        else:
            P = np.array([self.V[q] for q in top])
            self.f(top if np.dot(newell(P), N) > 0 else top[::-1], color, part)
        if thick > 0:
            bot = [self.v(p - N * sink, w) for p, w in zip(base, ws)]
            m = len(top)
            cen = base.mean(0)
            side_col = color
            for j in range(m):
                j2 = (j + 1) % m
                quad = [bot[j], bot[j2], top[j2], top[j]]
                P = np.array([self.V[q] for q in quad])
                if np.dot(newell(P), P.mean(0) - cen) < 0:
                    quad = quad[::-1]
                self.f(quad, side_col, part)
        self._cache.clear()

    def tube_path(self, part, path, radius, nsides, color, wfn, closed=True, up=(0, 0, 1)):
        path = np.asarray(path, float)
        m = len(path)
        rings, centers = [], []
        upv = np.asarray(up, float)
        for i in range(m):
            if closed:
                T = norm(path[(i + 1) % m] - path[(i - 1) % m])
            else:
                T = norm(path[min(i + 1, m - 1)] - path[max(i - 1, 0)])
            Nn = np.cross(T, upv)
            if np.linalg.norm(Nn) < 1e-6:
                Nn = np.cross(T, X)
            Nn = norm(Nn)
            Bn = np.cross(T, Nn)
            ang = np.radians(np.arange(nsides) * 360.0 / nsides + 45.0)
            ring = np.array([path[i] + radius * (np.cos(a) * Nn + np.sin(a) * Bn) for a in ang])
            rings.append(ring)
            centers.append(path[i])
        if closed:
            rings.append(rings[0])
            centers.append(centers[0])
            ids = [[self.v(p, wfn(p)) for p in ring] for ring in rings[:-1]]
            ids.append(ids[0])
        else:
            ids = [[self.v(p, wfn(p)) for p in ring] for ring in rings]
        n = nsides
        for i in range(len(ids) - 1):
            for j in range(n):
                j2 = (j + 1) % n
                quad = [ids[i][j], ids[i][j2], ids[i + 1][j2], ids[i + 1][j]]
                P = np.array([self.V[q] for q in quad])
                if np.dot(newell(P), P.mean(0) - (centers[i] + centers[i + 1]) / 2) < 0:
                    quad = quad[::-1]
                self.f(quad, color, part)
        if not closed:
            for ri, oi in ((0, 1), (len(ids) - 1, len(ids) - 2)):
                P = np.array([self.V[q] for q in ids[ri]])
                face = ids[ri] if np.dot(newell(P), centers[ri] - centers[oi]) > 0 else ids[ri][::-1]
                self.f(face, color, part)
        self._cache.clear()

    # ------------------------------------------------------------------ output
    def finalize(self):
        """Drop unused vertices, normalize weights (max 4 influences)."""
        used = sorted({i for f in self.F for i in f})
        remap = {o: n for n, o in enumerate(used)}
        V = np.array([self.V[i] for i in used])
        W = []
        for i in used:
            w = {k: v for k, v in self.W[i].items() if v > 1e-4}
            items = sorted(w.items(), key=lambda kv: -kv[1])[:4]
            s = sum(v for _, v in items)
            W.append({k: v / s for k, v in items})
        F = [[remap[i] for i in f] for f in self.F]
        return V, F, list(self.C), W, list(self.P)
