"""Apoio para montar os mapas a partir das peças dos kits (coordenadas do three.js: x leste, z sul, r em torno de Y).
Uma peça do Blender (x, y) aparece no jogo em (x, -y) antes de girar; a frente da peça (-Y no Blender) vira +z."""
import math, random

P2 = math.pi / 2


class Mapa:
    def __init__(self, seed):
        self.rnd = random.Random(seed)
        self.items, self.tiles, self.outside = [], {}, []
        self.circ, self.boxes = [], []

    def put(self, p, x, z, r=0.0, s=1.0, **kw):
        d = dict(p=p, x=round(x, 3), z=round(z, 3), r=round(r, 4))
        if s != 1.0:
            d['s'] = round(s, 3)
        d.update(kw)
        self.items.append(d)
        return d

    def tile(self, p, x, z, r=None):
        self.tiles[(x, z)] = dict(p=p, x=x, z=z, r=round(self.rnd.choice([0, P2, math.pi, -P2]) if r is None else r, 4))

    def out_tile(self, p, x, z, r=None):
        self.outside.append(dict(p=p, x=x, z=z, r=round(self.rnd.choice([0, P2, math.pi, -P2]) if r is None else r, 4)))

    @staticmethod
    def local(x, z, r, bx, by):
        """Ponto (bx, by) no espaço da peça no Blender -> mundo do jogo."""
        lx, lz = bx, -by
        c, s = math.cos(r), math.sin(r)
        return x + lx * c + lz * s, z - lx * s + lz * c

    def circle(self, x, z, r, rad, bx=0.0, by=0.0):
        wx, wz = self.local(x, z, r, bx, by)
        self.circ.append([round(wx, 3), round(wz, 3), round(rad, 3)])

    def box(self, x, z, r, x0, x1, y0, y1, **kw):
        pts = [self.local(x, z, r, bx, by) for bx in (x0, x1) for by in (y0, y1)]
        xs, zs = [p[0] for p in pts], [p[1] for p in pts]
        b = dict(x0=round(min(xs), 3), x1=round(max(xs), 3), z0=round(min(zs), 3), z1=round(max(zs), 3))
        b.update(kw)
        self.boxes.append(b)

    def front(self, x, z, r, d):
        """Ponto a d metros na frente de uma peça (a frente olha para +z quando r = 0)."""
        return x + d * math.sin(r), z + d * math.cos(r)
