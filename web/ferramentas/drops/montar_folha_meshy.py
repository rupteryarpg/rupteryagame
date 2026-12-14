"""Folha de sprites dos drops a partir das artes geradas no Meshy (low poly, uma imagem por item).

Entrada: uma pasta com NNN.png já recortados (fundo transparente, item assentado no pé), onde NNN é a posição
do item em src/dados/drops.json. A ordem e os nomes da folha não mudam, então o jogo continua achando cada sprite.
Rodar de web/:  python3 ferramentas/drops/montar_folha_meshy.py <pasta> [tamanho_da_celula]
"""
import json, sys
from pathlib import Path
from PIL import Image

WEB = Path(__file__).resolve().parents[2]
PASTA = Path(sys.argv[1]); CELULA = int(sys.argv[2]) if len(sys.argv) > 2 else 80; MARGEM = 3
dados = json.loads((WEB / 'src/dados/drops.json').read_text())
nomes = sorted(dados['idx'], key=dados['idx'].get); cols = dados['cols']; rows = -(-len(nomes) // cols)
folha = Image.new('RGBA', (cols * CELULA, rows * CELULA), (0, 0, 0, 0)); faltam = []
for k, nome in enumerate(nomes):
    f = PASTA / f'{k:03d}.png'
    if not f.exists(): faltam.append(nome); continue
    a = Image.open(f).convert('RGBA'); bb = a.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
    a = a.crop(bb); s = (CELULA - 2 * MARGEM) / max(a.size)
    a = a.resize((max(1, round(a.width * s)), max(1, round(a.height * s))), Image.LANCZOS)
    x, y = (k % cols) * CELULA, (k // cols) * CELULA
    folha.alpha_composite(a, (x + (CELULA - a.width) // 2, y + CELULA - MARGEM - a.height))
if faltam: sys.exit(f'faltam {len(faltam)} artes: {faltam[:5]}')
folha.save(WEB / 'src/drops.webp', quality=85, method=6)
(WEB / 'src/dados/drops.json').write_text(json.dumps({'cell': CELULA, 'cols': cols, 'rows': rows, 'idx': {n: i for i, n in enumerate(nomes)}}, ensure_ascii=False))
print(f'{len(nomes)} sprites, {cols}x{rows} de {CELULA}px, {(WEB / "src/drops.webp").stat().st_size // 1024} KB')
