"""Folha de sprites dos drops (o item que aparece sobre a bolsa de saque quando cai de um monstro).

Usa as mesmas artes low poly dos ícones do jogo (src/icones.webp, src/lucro.webp, src/materiais.webp), então todo
item, peça de conjunto e material ganha o seu sprite sem gerar nada de novo. Cada arte é recortada no contorno,
reduzida para caber numa célula pequena e colocada numa folha só: src/drops.webp + src/dados/drops.json.

Rodar de web/:  python3 ferramentas/drops/gerar_folha_drops.py [tamanho_da_celula]
Um item novo entra sozinho quando o ícone dele estiver num dos três atlas.
"""
import json, math, sys
from pathlib import Path
from PIL import Image

WEB = Path(__file__).resolve().parents[2]
CELULA = int(sys.argv[1]) if len(sys.argv) > 1 else 80
MARGEM = 3  # px vazios em volta, para um sprite não vazar no vizinho quando a textura é filtrada
FONTES = [('src/icones.webp', 'src/dados/atlas.json'), ('src/lucro.webp', 'src/dados/lucro.json'),
          ('src/materiais.webp', 'src/dados/materiais.json')]
FORA = ('Retrato_', 'SM_Prop_Bag_Loot_', 'SM_Icon_Backpack_', 'SM_Icon_Horseshoe_')  # rostos e a própria bolsa

artes = {}
for img, js in FONTES:
    atlas = json.loads((WEB / js).read_text()); im = Image.open(WEB / img).convert('RGBA'); c = atlas['cell']
    for nome, i in atlas['idx'].items():
        if nome.startswith(FORA) or nome in artes: continue
        x, y = (i % atlas['cols']) * c, (i // atlas['cols']) * c
        cel = im.crop((x, y, x + c, y + c)); bb = cel.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()
        if bb: artes[nome] = cel.crop(bb)

nomes = sorted(artes)
cols = 16; rows = math.ceil(len(nomes) / cols); util = CELULA - 2 * MARGEM
folha = Image.new('RGBA', (cols * CELULA, rows * CELULA), (0, 0, 0, 0)); idx = {}
for k, nome in enumerate(nomes):
    a = artes[nome]; s = util / max(a.size); a = a.resize((max(1, round(a.width * s)), max(1, round(a.height * s))), Image.LANCZOS)
    x, y = (k % cols) * CELULA, (k // cols) * CELULA
    folha.alpha_composite(a, (x + (CELULA - a.width) // 2, y + CELULA - MARGEM - a.height))  # assentado no pé da célula
    idx[nome] = k

folha.save(WEB / 'src/drops.webp', quality=82, method=6)
(WEB / 'src/dados/drops.json').write_text(json.dumps({'cell': CELULA, 'cols': cols, 'rows': rows, 'idx': idx}, ensure_ascii=False))
print(f'{len(nomes)} sprites, {cols}x{rows} de {CELULA}px, {(WEB / "src/drops.webp").stat().st_size // 1024} KB')
