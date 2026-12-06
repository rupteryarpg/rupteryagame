"""Ramp palette: 4 shades per colour (light / base / shadow / deep), picked per face from its rest-pose
normal, so the 'baked' Synty-style shading lives in the texture (tops lighter, undersides darker)."""
import os
import numpy as np
from PIL import Image
from builder import newell

CELLS = 16
SIZE = 256
PER_ROW = 4  # colours per row (4 shades each)


def hex2rgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


def shades(hexcol, flat=False):
    c = hex2rgb(hexcol)
    if flat:
        return [c, c, c, c]
    white = np.array([255.0, 250.0, 240.0])
    light = c + (white - c) * 0.17
    shadow = c * 0.80 + np.array([0, 2, 10]) * 0.6
    deep = c * 0.62 + np.array([2, 4, 14]) * 0.5
    return [np.clip(x, 0, 255) for x in (light, c, shadow, deep)]


class Ramp:
    def __init__(self, palette, flat=()):
        self.names = list(palette)
        self.hex = dict(palette)
        self.flat = set(flat)
        assert len(self.names) <= CELLS * PER_ROW

    def uv(self, name, shade):
        k = self.names.index(name)
        r, c = divmod(k, PER_ROW)
        col = c * 4 + shade
        return ((col + 0.5) / CELLS, 1.0 - (r + 0.5) / CELLS)

    def image(self):
        img = Image.new('RGB', (SIZE, SIZE), (255, 0, 255))
        px = img.load()
        cs = SIZE // CELLS
        for k, n in enumerate(self.names):
            r, c = divmod(k, PER_ROW)
            for j, col in enumerate(shades(self.hex[n], n in self.flat)):
                rgb = tuple(int(round(v)) for v in col)
                for yy in range(r * cs, (r + 1) * cs):
                    for xx in range((c * 4 + j) * cs, (c * 4 + j + 1) * cs):
                        px[xx, yy] = rgb
        return img

    def write(self, path):
        self.image().save(path)
        return path

    @staticmethod
    def shade_for(nz):
        if nz > 0.45:
            return 0
        if nz > -0.25:
            return 1
        if nz > -0.7:
            return 2
        return 3

    def face_uvs(self, V, F, C):
        """Per-face (u, v) plus shade index, from each face's normal in the rest pose."""
        out = []
        for f, c in zip(F, C):
            P = np.array([V[i] for i in f])
            n = newell(P)
            ln = np.linalg.norm(n)
            nz = n[2] / ln if ln > 1e-12 else 0.0
            s = 1 if c in self.flat else self.shade_for(nz)
            out.append(self.uv(c, s))
        return out
