# Junta os 28 ícones (out/*.png) no atlas 4x7 que o jogo usa: public/magias-polygon.webp
import sys, os; AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from PIL import Image
from post import atlas
ORDEM = [h + '_' + t for h in ('mago', 'cowboy', 'monge', 'guerreiro', 'arqueira', 'druida', 'ninja') for t in 'qwer']
cel = [Image.open(os.path.join(AQUI, 'out', n + '.png')) for n in ORDEM]
destino = os.path.normpath(os.path.join(AQUI, '..', '..', 'public', 'magias-polygon.webp'))
at = atlas(cel, 4, 192, destino, 88); print(destino, at.size)
