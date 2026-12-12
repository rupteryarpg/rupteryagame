# Acabamento dos ícones: fundo, sombra, brilho (bloom) e moldura, e montagem do atlas 4x7.
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
def _rgb(h): h = h.lstrip('#'); return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], np.float32) / 255
def fundo(n, centro, borda, raios=None, foco=(.5, .46)):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / (n - 1)
    d = np.clip(np.hypot(x - foco[0], (y - foco[1]) * 1.05) / .72, 0, 1) ** 1.25
    img = _rgb(centro)[None, None] * (1 - d[..., None]) + _rgb(borda)[None, None] * d[..., None]
    if raios:   # leque de raios de luz saindo do foco
        a = np.arctan2(y - foco[1], x - foco[0]); r = np.hypot(x - foco[0], y - foco[1])
        f = (np.sin(a * raios) * .5 + .5) ** 3 * np.clip(1 - r / .75, 0, 1) * .16
        img = img + f[..., None] * _rgb(centro)[None, None]
    return np.clip(img, 0, 1)
def compor(png, centro, borda, raios=None, brilho=.55, limiar=.72, sombra=.5, foco=(.5, .46)):
    im = Image.open(png).convert('RGBA'); n = im.size[0]
    a = np.asarray(im, np.float32) / 255; rgb, al = a[..., :3], a[..., 3:]
    bg = fundo(n, centro, borda, raios, foco)
    # sombra projetada macia atrás do objeto
    sh = Image.fromarray((al[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(n * .035))
    sh = np.roll(np.asarray(sh, np.float32) / 255, int(n * .03), axis=0)[..., None]
    bg = bg * (1 - sh * sombra)
    out = rgb * al + bg * (1 - al)
    # bloom: partes muito claras e saturadas vazam luz
    lum = rgb.max(axis=2, keepdims=True); mask = np.clip((lum - limiar) / (1 - limiar), 0, 1) * al
    q = Image.fromarray((np.clip(rgb * mask, 0, 1) * 255).astype(np.uint8)).resize((n // 4, n // 4), Image.BILINEAR)
    g1 = np.asarray(q.filter(ImageFilter.GaussianBlur(n * .012)).resize((n, n), Image.BILINEAR), np.float32) / 255
    g2 = np.asarray(q.filter(ImageFilter.GaussianBlur(n * .035)).resize((n, n), Image.BILINEAR), np.float32) / 255
    out = 1 - (1 - out) * (1 - np.clip(g1 * brilho * .9 + g2 * brilho * 1.1, 0, 1))
    # vinheta e moldura interna
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / (n - 1)
    v = 1 - np.clip((np.maximum(np.abs(x - .5), np.abs(y - .5)) - .36) / .14, 0, 1) ** 2 * .5
    out = out * v[..., None]
    res = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
    return res
def atlas(celulas, cols=4, tam=192, caminho='magias-polygon.webp', q=90):
    lin = (len(celulas) + cols - 1) // cols; at = Image.new('RGB', (cols * tam, lin * tam))
    for i, c in enumerate(celulas):
        at.paste(c.resize((tam, tam), Image.LANCZOS), ((i % cols) * tam, (i // cols) * tam))
    at.save(caminho, quality=q, method=6); return at
