"""Leva o que o pipeline gerou em out/ para o jogo web (pasta web/).
python3 exportar_web.py   ->  web/modelos_fonte/*.glb e web/src/dados/{meta,paletas,mapa_*}.json
Depois, na pasta web/: npm run modelos (comprime os GLB) e npm run build.
Na cópia que fica no repositório (web/ferramentas/pipeline), out/ é um link para a pasta de saída do pipeline."""
import os, json, base64

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'out')
WEB = os.environ.get('WEB') or os.path.normpath(os.path.join(ROOT, '..', '..'))
FONTE, DADOS = os.path.join(WEB, 'modelos_fonte'), os.path.join(WEB, 'src', 'dados')
os.makedirs(FONTE, exist_ok=True)
EL, ITN = os.path.join(OUT, 'elenco'), os.path.join(OUT, 'itens')


def png(p):
    return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()


def glb(web_json, nome):
    j = json.load(open(web_json))
    open(os.path.join(FONTE, nome + '.glb'), 'wb').write(base64.b64decode(j['glb']))


KITS = (('CemiterioKit', 'cemiterio', 'CemiterioPalette'), ('CidadeKit', 'cidade', 'CidadePalette'),
        ('FlorestaKit', 'floresta', 'FlorestaPalette'), ('ComumKit', 'comum', 'ComumPalette'),
        ('CatacumbaKit', 'catacumba', 'CatacumbaPalette'))


def kit_web(kit, pasta, paleta, meta, pal):
    glb(os.path.join(OUT, pasta, f'{kit}_web.json'), kit)
    cat = json.load(open(os.path.join(OUT, pasta, f'{kit}.json')))['pieces']
    meta[kit] = dict(pieces={k: {kk: v[kk] for kk in ('lights', 'clips', 'portal', 'spawn') if kk in v} for k, v in cat.items()})
    pal[kit] = png(os.path.join(OUT, pasta, f'{paleta}.png'))


# python3 exportar_web.py kits CatacumbaKit CemiterioKit -> só esses kits de cenário (o resto de meta.json e paletas.json
# fica como está). Serve para mexer num kit sem ter de montar de novo os personagens, os itens e os outros kits.
import sys
if len(sys.argv) > 2 and sys.argv[1] == 'kits':
    sep = (',', ':')
    meta = json.load(open(os.path.join(DADOS, 'meta.json')))
    pal = json.load(open(os.path.join(DADOS, 'paletas.json')))
    for kit, pasta, paleta in KITS:
        if kit in sys.argv[2:]:
            kit_web(kit, pasta, paleta, meta, pal)
            print('kit', kit, len(meta[kit]['pieces']), 'peças')
    json.dump(meta, open(os.path.join(DADOS, 'meta.json'), 'w'), separators=sep, ensure_ascii=False)
    json.dump(pal, open(os.path.join(DADOS, 'paletas.json'), 'w'), separators=sep)
    print('pronto: rode "npm run modelos" na pasta web/ (só os GLB que estão em modelos_fonte/ são comprimidos)')
    sys.exit(0)

meta, pal = {}, {}
# personagens: os sete heróis, o esqueleto, os três goblins e os mortos das catacumbas
for n in ('Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja', 'Esqueleto', 'Goblin', 'GoblinFacas', 'GoblinBruto',
          'Zumbi', 'Carnical', 'Necromante'):
    glb(os.path.join(EL, n, f'{n}_web.json'), n)
    m = json.load(open(os.path.join(EL, n, f'{n}.json')))
    meta[n] = dict(tris=m['tris'], clips=m['clips'])
    pal[n] = png(os.path.join(EL, n, f'{n}Palette.png'))
# kits de cenário: só o que o jogo usa de cada peça (luzes, clipes, a abertura do portal e a porta das tendas)
# o ComumKit (portais e a dinamite do Cowboy) vale para todos os mapas
for kit, pasta, paleta in KITS:
    kit_web(kit, pasta, paleta, meta, pal)
# itens: ItensKit (pets e montarias, baixa ao abrir) e SaqueKit (o que cai no chão; usa a mesma paleta do ItensKit)
glb(os.path.join(ITN, 'ItensKit_web.json'), 'ItensKit')
glb(os.path.join(ITN, 'SaqueKit_web.json'), 'SaqueKit')
icat = json.load(open(os.path.join(ITN, 'ItensKit.json')))['pieces']
# só as peças que o jogo carrega (pets, montarias e a bolsa de saque); o resto dos itens é só ícone
NO_JOGO = ('SM_Pet_', 'SM_Mount_', 'SM_Prop_Bag_')
meta['ItensKit'] = dict(pieces={k: dict(size=v['size'], min=v['min'], max=v['max'], drop=v.get('drop', 0.5))
                                for k, v in icat.items() if k.startswith(NO_JOGO)})
pal['ItensKit'] = png(os.path.join(ITN, 'ItensPalette.png'))
sep = (',', ':')
json.dump(meta, open(os.path.join(DADOS, 'meta.json'), 'w'), separators=sep, ensure_ascii=False)
json.dump(pal, open(os.path.join(DADOS, 'paletas.json'), 'w'), separators=sep)
for nome, pasta in (('cemiterio', 'cemiterio'), ('cidade', 'cidade'), ('floresta', 'floresta'), ('catacumba', 'catacumba')):
    json.dump(json.load(open(os.path.join(OUT, pasta, 'mapa.json'))), open(os.path.join(DADOS, f'mapa_{nome}.json'), 'w'), separators=sep, ensure_ascii=False)
velho = os.path.join(DADOS, 'mapa.json')
if os.path.exists(velho):
    os.remove(velho)
print('pronto: rode "npm run modelos" e "npm run build" na pasta web/')
