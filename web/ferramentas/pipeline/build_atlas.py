"""Pack the item icons and hero portraits into one atlas for the page (icones.webp + index)."""
import os, json, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.abspath(__file__))
ICONS = os.path.join(ROOT, 'out', 'itens', 'icons')
WEB = os.path.join(ROOT, '..', '..', 'src')  # web/src: icones.webp e dados/atlas.json
CELL, COLS = 192, 8
import importlib.util
names = [n[:-4] for n in sorted(os.listdir(ICONS)) if n.endswith('.png')]
order = [n for n in names if n.startswith('SM_')] + [n for n in names if n.startswith('Retrato_')]
rows = (len(order) + COLS - 1) // COLS
atlas = Image.new('RGBA', (COLS * CELL, rows * CELL), (0, 0, 0, 0))
idx = {}
for i, n in enumerate(order):
    im = Image.open(os.path.join(ICONS, n + '.png')).convert('RGBA').resize((CELL, CELL), Image.LANCZOS)
    atlas.alpha_composite(im, ((i % COLS) * CELL, (i // COLS) * CELL))
    idx[n] = i
atlas.save(os.path.join(WEB, 'icones.webp'), 'WEBP', quality=90, method=6)
for destino in (os.path.join(ROOT, 'out', 'itens', 'atlas.json'), os.path.join(WEB, 'dados', 'atlas.json')):
    json.dump({'cell': CELL, 'cols': COLS, 'rows': rows, 'idx': idx}, open(destino, 'w'), separators=(',', ':'))
print('ATLAS', atlas.size, len(order), os.path.getsize(os.path.join(WEB, 'icones.webp')) // 1024, 'KB')
