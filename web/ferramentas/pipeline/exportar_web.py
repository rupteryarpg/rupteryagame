"""Leva o que o pipeline gerou em out/ para o jogo web (pasta web/).
python3 exportar_web.py   ->  web/modelos_fonte/*.glb e web/src/dados/{meta,paletas,mapa}.json
Depois, na pasta web/: npm run modelos (comprime os GLB) e npm run build."""
import os, json, base64

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'out')
WEB = os.path.normpath(os.path.join(ROOT, '..', '..'))
FONTE, DADOS = os.path.join(WEB, 'modelos_fonte'), os.path.join(WEB, 'src', 'dados')
os.makedirs(FONTE, exist_ok=True)
EL, CEM, ITN = os.path.join(OUT, 'elenco'), os.path.join(OUT, 'cemiterio'), os.path.join(OUT, 'itens')
def png(p):
    return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()

def glb(web_json, nome):
    j = json.load(open(web_json))
    open(os.path.join(FONTE, nome + '.glb'), 'wb').write(base64.b64decode(j['glb']))

meta, pal = {}, {}
for n in ('Mago', 'Cowboy', 'Monge', 'Esqueleto'):
    glb(os.path.join(EL, n, f'{n}_web.json'), n)
    m = json.load(open(os.path.join(EL, n, f'{n}.json')))
    meta[n] = dict(tris=m['tris'], clips=m['clips'])
    pal[n] = png(os.path.join(EL, n, f'{n}Palette.png'))
glb(os.path.join(CEM, 'CemiterioKit_web.json'), 'CemiterioKit')
cat = json.load(open(os.path.join(CEM, 'CemiterioKit.json')))['pieces']
meta['CemiterioKit'] = dict(pieces={k: {kk: v[kk] for kk in ('lights', 'clips') if kk in v} for k, v in cat.items()})
pal['CemiterioKit'] = png(os.path.join(CEM, 'CemiterioPalette.png'))
glb(os.path.join(ITN, 'ItensKit_web.json'), 'ItensKit')
icat = json.load(open(os.path.join(ITN, 'ItensKit.json')))['pieces']
meta['ItensKit'] = dict(pieces={k: dict(size=v['size'], min=v['min'], max=v['max'], drop=v.get('drop', 0.5)) for k, v in icat.items()})
pal['ItensKit'] = png(os.path.join(ITN, 'ItensPalette.png'))
sep = (',', ':')
json.dump(meta, open(os.path.join(DADOS, 'meta.json'), 'w'), separators=sep, ensure_ascii=False)
json.dump(pal, open(os.path.join(DADOS, 'paletas.json'), 'w'), separators=sep)
json.dump(json.load(open(os.path.join(CEM, 'mapa.json'))), open(os.path.join(DADOS, 'mapa.json'), 'w'), separators=sep, ensure_ascii=False)
print('pronto: rode "npm run modelos" e "npm run build" na pasta web/')
