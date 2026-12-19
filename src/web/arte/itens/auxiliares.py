# Itens auxiliares dos níveis 50, 70, 80 e 90: anéis, colares e itens de mão secundária para ajudar quem está subindo.
# Os ícones são remodelados a partir da folha de itens do próprio jogo (arte/itens/remodela.py): mesmo desenho, contorno e
# sombreado, com os materiais trocados para as cores de cada região (Solmere 50 ouro e luz, Kharveth 70 brasa e bronze,
# Vorgath 80 carmim e obsidiana, Morvane 90 jade e prata da lua). As peças de cura levam uma cruz verde-clara.
# Uso: python3 arte/itens/auxiliares.py [prévia.png] → grava arte/itens/auxiliares.png e arte/itens/auxiliares.json
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from remodela import original, remodela, amostra
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))

TODOS = ['glad', 'cent', 'arch', 'sam', 'mage', 'pyro', 'viking', 'dwarf', 'hammer', 'pal', 'lance', 'monk', 'clerig']
FISICOS = ['glad', 'cent', 'arch', 'sam', 'viking', 'dwarf', 'hammer', 'pal', 'lance', 'monk']
MAGOS = ['mage', 'pyro', 'clerig']
LINHA = ['glad', 'cent', 'sam', 'viking', 'dwarf', 'hammer', 'pal', 'lance', 'monk']   # quem fica na frente

def cruz(im, x=24, y=24, cor='jade'):
    """Cruz pequena de cura (verde-clara com contorno) no canto do ícone."""
    o = im.copy(); p = o.load()
    pontos = {(x+dx, y+dy) for dx, dy in ((0, -2), (0, -1), (0, 0), (0, 1), (0, 2), (-2, 0), (-1, 0), (1, 0), (2, 0))}
    borda = {(a+ex, b+ey) for (a, b) in pontos for ex in (-1, 0, 1) for ey in (-1, 0, 1)} - pontos
    for q in borda: p[q] = (14, 26, 20, 255)
    for (a, b) in pontos: p[a, b] = (*amostra(cor, 235 if (a, b) in ((x, y-2), (x-2, y), (x, y-1)) else 190), 255)
    return o

# Tema de cada faixa: (lugar, mapa de metal, mapa de pedra/joia, detalhe do nome)
# Cada item: id, nome, base, mapa, slot, subtipo, grupo, mãos, classes, atributos, cura?
def Q(r): return {'laranja': r, 'amarelo': r}
def F(r): return {'azul': r, 'ciano': r}
ITENS = [
 # ── Nível 50 · Solmere (sol e ouro; protege contra sombra) ──
 dict(id='anel-do-meio-dia', name='Anel do Meio-Dia de Solmere', base='anel-da-fagulha', mapa={**Q('ouro'), 'vermelho': 'acafrao', 'cinza': 'luz'}, slot='ring', allowed=FISICOS, level=50, stats={'atk': 6, 'resist': {'dark': 6, 'holy': -3}}),
 dict(id='selo-da-aurora', name='Selo da Aurora de Solmere', base='anel-de-inverno', mapa={'cinza': 'ouro', **F('acafrao'), 'roxo': 'acafrao'}, slot='ring', allowed=MAGOS, level=50, stats={'mp': 40, 'crit': 2}),
 dict(id='pingente-da-fonte', name='Pingente da Fonte de Solmere', base='gota-de-jade', mapa={'cinza': 'ouro', **Q('ouro'), 'verde': 'jade'}, slot='neck', allowed=TODOS, level=50, stats={'hp': 40, 'cura': 10}, cura=(23, 25)),
 dict(id='gorjal-do-juramento', name='Gorjal do Juramento de Solmere', base='asas-de-safira', mapa={'cinza': ('luz', 1.05, 10), **F('acafrao'), 'roxo': 'acafrao', **Q('ouro')}, slot='neck', allowed=LINHA, level=50, stats={'def': 10, 'resist': {'dark': 8, 'holy': -4}}),
 dict(id='broquel-do-juramento', name='Broquel do Juramento de Solmere', base='rodela-de-aco', mapa={'cinza': ('ouro', 1.05, 0), **Q('luz'), 'vermelho': 'luz'}, slot='offhand', subtype='Escudo', hands=1, allowed=['glad', 'sam', 'viking', 'dwarf', 'hammer', 'lance', 'monk'], level=50, stats={'def': 15, 'mdef': 7}),
 dict(id='tomo-da-aurora', name='Tomo da Aurora de Solmere', base='tomo-de-azgarath', mapa={'vermelho': ('luz', .95, 0), **Q('ouro'), 'cinza': 'luz'}, slot='offhand', subtype='Tomo', hands=-1, allowed=['mage', 'pyro'], level=50, stats={'atk': 5, 'mp': 20, 'elements': {'holy': 6}}),
 dict(id='aljava-do-sol-nascente', name='Aljava do Sol Nascente de Solmere', base='aljava-de-azgarath', mapa={'vermelho': 'acafrao', 'laranja': 'ouro', 'amarelo': 'luz', 'cinza': 'ouro'}, slot='offhand', subtype='Aljava', hands=-1, allowed=['arch'], level=50, stats={'atk': 6, 'crit': 2}),
 dict(id='relicario-da-fonte', name='Relicário da Fonte de Solmere', base='relicario-da-aurora', mapa={**Q('ouro'), **F('jade'), 'cinza': 'luz'}, slot='offhand', subtype='Relicário', hands=-1, allowed=['clerig'], level=50, stats={'mp': 40, 'cura': 12}, cura=(25, 25)),
 dict(id='contas-da-aurora', name='Contas da Aurora de Solmere', base='contas-de-elarion', mapa={**Q('ouro'), 'vermelho': 'acafrao', 'cinza': 'luz'}, slot='offhand', subtype='Contas', hands=-1, allowed=['monk'], level=50, stats={'hp': 45, 'crit': 2}),
 # ── Nível 70 · Kharveth (forja e brasa; protege contra fogo) ──
 dict(id='anel-da-bigorna', name='Anel da Bigorna de Kharveth', base='anel-da-fornalha', mapa={'cinza': 'bronze', **Q('brasa'), 'vermelho': 'brasa'}, slot='ring', allowed=FISICOS, level=70, stats={'atk': 9, 'resist': {'fire': 8, 'ice': -4}}),
 dict(id='selo-das-brasas', name='Selo das Brasas de Kharveth', base='olho-da-penumbra', mapa={'cinza': 'bronze', 'roxo': 'brasa', **F('brasa')}, slot='ring', allowed=MAGOS, level=70, stats={'mp': 60, 'crit': 3}),
 dict(id='pingente-do-coracao', name='Pingente do Coração de Kharveth', base='lagrima-astral', mapa={'cinza': 'bronze', 'roxo': 'jade', **F('jade')}, slot='neck', allowed=TODOS, level=70, stats={'hp': 65, 'cura': 16}, cura=(23, 25)),
 dict(id='gorjal-da-caldeira', name='Gorjal da Caldeira de Kharveth', base='medalha-do-sol', mapa={**Q('brasa'), 'cinza': 'bronze', 'vermelho': 'brasa'}, slot='neck', allowed=LINHA, level=70, stats={'def': 14, 'resist': {'fire': 10, 'ice': -5}}),
 dict(id='relicario-da-chama', name='Relicário da Chama Sagrada de Kharveth', base='relicario-de-elarion', mapa={'cinza': ('bronze', 1.1, 8), **Q('brasa'), **F('brasa')}, slot='offhand', subtype='Relicário', hands=-1, allowed=['clerig'], level=70, stats={'mp': 65, 'cura': 20, 'elements': {'holy': 8}}, cura=(25, 25)),
 dict(id='contas-da-forja', name='Contas da Forja de Kharveth', base='contas-de-elarion', mapa={**Q('bronze'), 'vermelho': 'brasa', 'cinza': 'bronze'}, slot='offhand', subtype='Contas', hands=-1, allowed=['monk'], level=70, stats={'hp': 70, 'crit': 4}),
 # ── Nível 80 · Vorgath (o Oni do abismo; protege contra sombra) ──
 dict(id='anel-do-oni', name='Anel do Oni de Vorgath', base='anel-da-fagulha', mapa={**Q('obsidiana'), 'vermelho': 'carmim', 'cinza': 'obsidiana'}, slot='ring', allowed=FISICOS, level=80, stats={'atk': 11, 'crit': 2}),
 dict(id='selo-do-abismo', name='Selo do Abismo de Vorgath', base='olho-da-penumbra', mapa={'cinza': ('obsidiana', 1.3, 10), 'roxo': 'rubi', **F('rubi')}, slot='ring', allowed=MAGOS, level=80, stats={'mp': 80, 'atk': 4}),
 dict(id='pingente-do-sangue', name='Pingente do Sangue de Vorgath', base='gota-de-jade', mapa={'cinza': 'obsidiana', **Q('carmim'), 'verde': 'jade'}, slot='neck', allowed=TODOS, level=80, stats={'hp': 85, 'cura': 22}, cura=(23, 25)),
 dict(id='gorjal-do-oni', name='Gorjal do Oni de Vorgath', base='amuleto-do-ossario', mapa={'cinza': ('obsidiana', 1.25, 10), **Q('carmim'), 'vermelho': 'brasa', 'roxo': 'carmim'}, slot='neck', allowed=LINHA, level=80, stats={'def': 17, 'mdef': 6, 'resist': {'dark': 12, 'holy': -6}}),
 dict(id='rodela-do-oni', name='Rodela do Oni de Vorgath', base='escudo-do-oni', mapa={'vermelho': ('brasa', .95, 0), **Q('ouro'), 'cinza': ('obsidiana', 1.2, 0)}, slot='offhand', subtype='Escudo', hands=1, allowed=['pal', 'lance', 'monk'], level=80, stats={'def': 23, 'mdef': 12, 'resist': {'dark': 10, 'holy': -5}}),
 dict(id='aljava-do-oni', name='Aljava do Oni de Vorgath', base='aljava-das-rupturas', mapa={'cinza': ('obsidiana', 1.15, 0), 'roxo': ('carmim', .8, 0), **F(('carmim', .8, 0)), **Q('carmim')}, slot='offhand', subtype='Aljava', hands=-1, allowed=['arch'], level=80, stats={'atk': 9, 'crit': 3, 'elements': {'dark': 8}}),
 dict(id='relicario-do-eclipse', name='Relicário do Eclipse de Vorgath', base='relicario-de-elarion', mapa={'cinza': ('obsidiana', 1.2, 6), **Q('carmim'), **F('carmim')}, slot='offhand', subtype='Relicário', hands=-1, allowed=['clerig'], level=80, stats={'mp': 85, 'cura': 26}, cura=(25, 25)),
 dict(id='contas-do-oni', name='Contas do Oni de Vorgath', base='contas-de-caelgard', mapa={**F(('carmim', .75, 0)), 'cinza': ('carmim', .75, 0), 'vermelho': 'ouro', **Q('ouro')}, slot='offhand', subtype='Contas', hands=-1, allowed=['monk'], level=80, stats={'hp': 90, 'crit': 5}),
 # ── Nível 90 · Morvane (a cripta dos esquecidos; protege contra veneno) ──
 dict(id='anel-da-cripta', name='Anel da Cripta de Morvane', base='anel-da-fornalha', mapa={'cinza': 'prata_lua', **Q('jade'), 'vermelho': 'jade'}, slot='ring', allowed=FISICOS, level=90, stats={'atk': 13, 'crit': 3}),
 dict(id='selo-dos-esquecidos', name='Selo dos Esquecidos de Morvane', base='olho-da-penumbra', mapa={'cinza': 'prata_lua', 'roxo': 'jade', **F('jade')}, slot='ring', allowed=MAGOS, level=90, stats={'mp': 100, 'crit': 4}),
 dict(id='pingente-da-vigilia', name='Pingente da Vigília de Morvane', base='lagrima-astral', mapa={'cinza': 'prata_lua', 'roxo': 'turquesa', **F('turquesa')}, slot='neck', allowed=TODOS, level=90, stats={'hp': 110, 'cura': 30}, cura=(23, 25)),
 dict(id='gorjal-da-cripta', name='Gorjal da Cripta de Morvane', base='amuleto-do-ossario', mapa={'cinza': ('prata_lua', 1.05, 0), **Q('jade'), 'vermelho': 'jade', 'roxo': 'jade'}, slot='neck', allowed=LINHA, level=90, stats={'def': 20, 'mdef': 8, 'resist': {'poison': 13, 'magic': -7}}),
 dict(id='paves-da-cripta', name='Pavês da Cripta de Morvane', base='arco-da-cripta', mapa={'cinza': 'prata_lua', **Q('jade'), 'vermelho': 'jade', 'roxo': 'noite'}, slot='offhand', subtype='Escudo', hands=1, allowed=['sam', 'viking', 'dwarf', 'hammer', 'lance', 'monk'], level=90, stats={'def': 27, 'mdef': 9, 'resist': {'poison': 10, 'magic': -5}}),
 dict(id='orbe-da-cripta', name='Orbe da Cripta de Morvane', base='orbe-do-ladrao-de-almas', mapa={'roxo': 'jade', **F('jade'), 'cinza': 'prata_lua'}, slot='offhand', subtype='Orbe', hands=-1, allowed=['mage', 'pyro'], level=90, stats={'mp': 90, 'atk': 6, 'elements': {'poison': 10}}),
 dict(id='aljava-da-cripta', name='Aljava da Cripta de Morvane', base='aljava-das-rupturas', mapa={'cinza': 'prata_lua', 'roxo': 'jade', **F('jade'), **Q('jade')}, slot='offhand', subtype='Aljava', hands=-1, allowed=['arch'], level=90, stats={'atk': 11, 'crit': 4, 'elements': {'poison': 8}}),
 dict(id='relicario-da-vigilia', name='Relicário da Vigília de Morvane', base='relicario-da-aurora', mapa={**Q('prata_lua'), **F('turquesa'), 'cinza': 'prata_lua'}, slot='offhand', subtype='Relicário', hands=-1, allowed=['clerig'], level=90, stats={'mp': 105, 'cura': 34}, cura=(25, 25)),
 dict(id='contas-dos-esquecidos', name='Contas dos Esquecidos de Morvane', base='contas-de-caelgard', mapa={**F('jade'), 'cinza': 'prata_lua', 'vermelho': 'prata_lua', **Q('prata_lua')}, slot='offhand', subtype='Contas', hands=-1, allowed=['monk'], level=90, stats={'hp': 115, 'crit': 6}),
]

def desenha(i):
    im = remodela(original(i['base']), i['mapa'])
    if i.get('cura'): im = cruz(im, *i['cura'])
    return im

if __name__ == '__main__':
    ims = [desenha(i) for i in ITENS]
    o = Image.new('RGBA', (32*len(ims), 32))
    for k, im in enumerate(ims): o.alpha_composite(im, (32*k, 0))
    o.save(os.path.join(AQUI, 'auxiliares.png'))
    dados = [{k: v for k, v in i.items() if k not in ('mapa', 'cura')} for i in ITENS]
    json.dump(dados, open(os.path.join(AQUI, 'auxiliares.json'), 'w'), ensure_ascii=False, indent=0)
    if len(sys.argv) > 1:   # prévia: base em cima, nova embaixo, uma coluna por item
        p = Image.new('RGBA', (32*len(ims), 64), (47, 47, 47, 255))
        for k, i in enumerate(ITENS): p.alpha_composite(original(i['base']), (32*k, 0)); p.alpha_composite(ims[k], (32*k, 32))
        p.resize((p.width*3, p.height*3), Image.NEAREST).save(sys.argv[1])
    print(len(ims), 'ícones')
