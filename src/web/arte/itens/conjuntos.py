# Conjuntos de classe do nível 100 em diante (arma, capacete, armadura, calça e botas; três faixas por classe).
# Os ícones são remodelados a partir da folha de itens do próprio jogo (arte/itens/remodela.py): mesmo desenho e sombreado,
# com os materiais trocados para as cores de cada classe e faixa, mais alguns detalhes (auréola e asas no conjunto de Hazael).
# Uso: python3 arte/itens/conjuntos.py [prévia.png]  → grava arte/itens/conjuntos.png (uma tira de 120 ícones de 32x32)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from remodela import original, remodela, amostra
from PIL import Image

VIGIA = ('elmo-do-vigia', 'cota-do-vigia', 'grevas-do-vigia', 'botas-do-vigia')
BOSQUE = ('capuz-do-bosque', 'colete-do-bosque', 'calcas-do-bosque', 'botas-do-bosque')
MARES = ('chapeu-das-mares', 'tunica-das-mares', 'calcas-das-mares', 'botas-das-mares')
JURA = ('elmo-do-juramento', 'couraca-do-juramento', 'grevas-do-juramento', 'sabatons-do-juramento')
GEADA = ('elmo-da-geada', 'peitoral-da-geada', 'grevas-da-geada', 'botas-da-geada')
CALD = ('elmo-da-caldeira', 'couraca-da-caldeira', 'grevas-da-caldeira', 'botas-da-caldeira')
ONI = ('kabuto-do-oni', 'armadura-do-oni', 'haidate-do-oni', 'botas-do-oni')
LUA = ('capuz-da-lua-velada', 'manto-da-lua-velada', 'calcas-da-lua-velada', 'botas-da-lua-velada')
Q = lambda r: {'laranja': r, 'amarelo': r}          # ouro e couro (tons quentes)
V = lambda r: {'verde': r, 'amarelo': r}            # folhas
F = lambda r: {'azul': r, 'ciano': r}               # frios

def auréola(im):
    """Aro dourado sobre a peça (conjunto do anjo Hazael)."""
    o = im.copy(); p = o.load()
    for x in range(10, 22):
        for y, L in ((1, 235), (2, 150)) if 11 <= x <= 20 else ((2, 200),):
            if p[x, y][3] < 8: p[x, y] = (*amostra('ouro', L), 255)
    for x in (9, 22): p[x, 2] = (*amostra('ouro', 110), 255) if p[x, 2][3] < 8 else p[x, 2]
    return o
def asas(im):
    """Asas do colar Asas de Safira, clareadas, por trás da armadura."""
    a = remodela(original('asas-de-safira'), {'*': ('branco', 1.15, 20)}); o = Image.new('RGBA', im.size)
    o.alpha_composite(a.crop((0, 4, 32, 26)), (0, 0)); o.alpha_composite(im); return o

# classe → três faixas; cada faixa: (peças-base, mapa de materiais, arma-base, mapa da arma, extras por peça)
CLASSES = {
 'glad': [  # Guerreiros de Eldravya
   (VIGIA, {'cinza': 'prata_lua', 'vermelho': 'azul_real', 'laranja': 'ouro'}, 'espada-da-vigilia', {'cinza': 'prata_lua', 'vermelho': 'azul_real', **Q('ouro')}, {}),
   (JURA, {'cinza': ('aco_azul', .9, 0), 'vermelho': 'ouro', **Q('ouro')}, 'fio-da-geada', {**F('ouro'), 'cinza': 'luz'}, {}),
   (CALD, {'cinza': 'obsidiana', 'vermelho': ('ouro', 1.15, 10), **Q(('ouro', 1.15, 10))}, 'talho-de-brasa', {'cinza': 'obsidiana', 'vermelho': ('ouro', 1.15, 10), **Q(('ouro', 1.15, 10))}, {})],
 'arch': [  # Elfos de Sylvaren
   (BOSQUE, {**V('outono'), 'laranja': ('floresta', .95, 0), 'vermelho': ('floresta', .95, 0)}, 'arco-de-teixo', {'laranja': 'outono', 'vermelho': 'outono', 'amarelo': 'outono'}, {'helmet': {**V('outono'), 'amarelo': 'outono'}, 'chest': {'amarelo': 'outono', 'laranja': ('floresta', .95, 0), 'vermelho': ('floresta', .95, 0)}}),
   (BOSQUE, {**V('prata_lua'), 'laranja': 'noite', 'vermelho': 'noite'}, 'arco-das-neves', {'azul': 'noite', 'ciano': 'prata_lua', 'cinza': 'prata_lua'}, {}),
   (BOSQUE, {**V('roxo'), 'laranja': ('noite', .7, 0), 'vermelho': ('noite', .7, 0)}, 'arco-das-neves', {'azul': 'roxo', 'ciano': 'magenta', 'cinza': 'magenta'}, {})],
 'viking': [  # Skaldheim
   (('elmo-da-garca', 'colete-de-peles', 'calcas-de-viagem', 'botas-de-trilha'), {'cinza': 'bronze', 'azul': 'ferro', 'vermelho': ('couro', .85, 0), 'laranja': ('couro', .85, 0), 'amarelo': ('branco', 1.1, 20)}, 'machado-de-freixo', {'cinza': 'ferro', 'laranja': ('couro', .8, 0), 'vermelho': ('couro', .8, 0)}, {'boots': {'vermelho': 'ferro', 'laranja': 'ferro'}}),
   (GEADA, {'azul': 'ferro', 'cinza': 'ferro', 'ciano': 'gelo'}, 'quebra-inverno', {'azul': 'ferro', 'cinza': 'ferro', 'ciano': 'gelo'}, {}),
   (GEADA, {'azul': ('obsidiana', 1.15, 0), 'cinza': 'obsidiana', 'ciano': 'raio'}, 'quebra-inverno', {'azul': ('obsidiana', 1.15, 0), 'cinza': 'obsidiana', 'ciano': 'raio'}, {})],
 'mage': [  # Magos de Arka
   (MARES, {'azul': 'roxo', 'roxo': 'roxo', 'ciano': 'ouro', 'verde': 'ouro'}, 'vara-de-fogo-vivo', {'vermelho': 'roxo'}, {}),
   (LUA, {'roxo': 'azul_real', 'azul': 'gelo', 'ciano': 'gelo', 'verde': 'gelo'}, 'cetro-da-nevasca', {'azul': 'roxo', 'ciano': 'gelo'}, {}),
   (MARES, {'azul': ('noite', .8, 0), 'roxo': ('noite', .8, 0), 'ciano': 'magenta', 'verde': 'magenta'}, 'sol-de-ambar', {'amarelo': 'magenta', 'laranja': 'roxo'}, {})],
 'pyro': [  # Cinzas de Arka
   (('capuz-carmesim',)+MARES[1:], {'azul': 'carmim', 'roxo': 'carmim', 'ciano': 'ouro', 'verde': 'ouro', 'vermelho': 'carmim'}, 'vara-de-fogo-vivo', {'laranja': 'ferro', 'amarelo': 'ferro'}, {'helmet': {'vermelho': ('carmim', .9, 0)}}),
   (LUA, {'roxo': ('brasa', .85, 0), 'azul': 'raio', 'ciano': 'raio', 'verde': 'raio'}, 'sol-de-ambar', {**Q('brasa')}, {}),
   (LUA, {'roxo': ('obsidiana', 1.3, 6), 'azul': 'brasa', 'ciano': 'brasa', 'verde': 'brasa', **Q('brasa'), 'vermelho': 'brasa'}, 'cetro-da-nevasca', {'azul': 'carmim', 'ciano': 'brasa'}, {})],
 'dwarf': [  # Thrundar
   (VIGIA, {'cinza': 'bronze', 'vermelho': 'floresta', 'laranja': 'floresta'}, 'gemeas-de-cinza', {'vermelho': 'bronze', 'cinza': 'bronze'}, {}),
   (JURA, {'cinza': ('ferro', .55, 0), 'vermelho': 'bronze', **Q('bronze')}, 'martelo-do-ocaso', {'cinza': 'ferro', 'roxo': 'bronze', **Q('bronze')}, {}),
   (CALD, {'cinza': ('bronze', 1.7, 24)}, 'gemeas-de-cinza', {'cinza': ('obsidiana', 1.1, 0), 'vermelho': 'brasa'}, {})],
 'clerig': [  # Kadesh-ael
   (MARES, {'azul': ('branco', 1.5, 60), 'roxo': ('branco', 1.5, 60), 'ciano': 'ouro', 'verde': 'ouro'}, 'maca-da-aurora', {**Q('prata_lua')}, {}),
   (LUA, {'roxo': ('prata_lua', 1.6, 50), 'azul': 'ouro', 'ciano': 'ouro', 'verde': 'ouro', **Q('ouro')}, 'sol-de-ambar', {'amarelo': ('branco', 1.1, 20), 'laranja': 'prata_lua'}, {}),
   (('elmo-da-garca', 'couraca-do-juramento', 'grevas-do-juramento', 'passos-alados'), {'cinza': ('celeste', 1.05, 30), 'azul': ('celeste', 1.5, 80), 'roxo': ('celeste', 1.5, 80), 'vermelho': 'ouro', **Q('ouro')}, 'cetro-da-nevasca', {'azul': 'ouro', 'ciano': 'luz'}, {})],
 'monk': [  # Ryukuzan
   (('faixa-de-kuro', 'tunica-das-mares', 'calcas-de-viagem', 'botas-de-trilha'), {'vermelho': 'acafrao', 'azul': 'acafrao', 'roxo': 'acafrao', 'ciano': 'couro', 'verde': 'couro'}, 'lanca-do-vale', {'vermelho': 'acafrao'}, {'boots': {'vermelho': ('couro', .8, 0)}}),
   (ONI, {'vermelho': 'jade'}, 'alabarda-de-hera', {'verde': 'jade'}, {}),
   (ONI, {'vermelho': ('ouro', 1.25, 10), 'laranja': ('ouro', 1.1, 0), 'amarelo': 'luz', 'roxo': 'carmim', 'cinza': 'carmim'}, 'vara-de-fogo-vivo', {'vermelho': 'jade', **Q('ouro')}, {})],
}
PECAS = ('weapon', 'helmet', 'chest', 'legs', 'boots')
def desenha(classe, peca, faixa):
    bases, mapa, arma, mapa_arma, extra = CLASSES[classe][faixa]
    if peca == 'weapon': return remodela(original(arma), mapa_arma)
    im = remodela(original(bases[PECAS.index(peca)-1]), extra.get(peca, mapa))
    if classe == 'clerig' and faixa == 2:
        if peca == 'chest': im = asas(im)
        if peca in ('helmet', 'chest'): im = auréola(im)
    return im
def bases(classe, peca, faixa):
    b, _, arma, _, _ = CLASSES[classe][faixa]; return arma if peca == 'weapon' else b[PECAS.index(peca)-1]
ORDEM = [(c, p, f) for c in CLASSES for f in range(3) for p in PECAS]
if __name__ == '__main__':
    ims = [desenha(c, p, f) for c, p, f in ORDEM]
    o = Image.new('RGBA', (32*len(ims), 32))
    for k, im in enumerate(ims): o.alpha_composite(im, (32*k, 0))
    o.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'conjuntos.png'))
    if len(sys.argv) > 1:   # prévia: uma linha por classe, 15 ícones (3 faixas × 5 peças)
        p = Image.new('RGBA', (32*15+8, 32*len(CLASSES)), (47, 47, 47, 255))
        for k, im in enumerate(ims): p.alpha_composite(im, ((k % 15)*32+(k % 15//5)*4, (k//15)*32))
        p.resize((p.width*3, p.height*3), Image.NEAREST).save(sys.argv[1])
    print(len(ims), 'ícones')
