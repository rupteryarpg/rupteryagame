"""Atualiza os monstros feitos no Meshy (charbuild.py com MESHY), preservando heróis, mapas, itens e saves.

Depois de charbuild.py: python exportar_monstros.py [nomes...]
Grava web/modelos_fonte/<Nome>.glb e a entrada do monstro em web/src/dados/meta.json; tira a paleta (a textura vai
dentro do GLB). Depois, em web/: gltfpack para src/modelos/ e src/dados/tamanhos.json (ver exportar_herois.py).
"""
from pathlib import Path
import argparse
import base64
import json

ROOT = Path(__file__).resolve().parent
WEB = ROOT.parent.parent
MONSTROS = ('Esqueleto', 'Carnical', 'Necromante', 'Vampiro')


def escrever_json(path, value):
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n')
    temporary.replace(path)


def exportar(names):
    dados = WEB / 'src' / 'dados'
    meta = json.loads((dados / 'meta.json').read_text())
    pal = json.loads((dados / 'paletas.json').read_text())
    prontos = []
    for name in names:
        folder = ROOT / 'out' / 'elenco' / name
        raw = base64.b64decode(json.loads((folder / (name + '_web.json')).read_text())['glb'])
        if raw[:4] != b'glTF':
            raise ValueError('GLB inválido: ' + name)
        info = json.loads((folder / (name + '.json')).read_text())
        if not info.get('meshy'):
            raise ValueError('Não é um modelo do Meshy: ' + name)
        if name in meta and not set(meta[name]['clips']).issubset(info['clips']):
            raise ValueError('O monstro perdeu uma animação: ' + name)
        prontos.append((name, raw, info))
    source = WEB / 'modelos_fonte'
    source.mkdir(exist_ok=True)
    for name, raw, info in prontos:
        (source / (name + '.glb')).write_bytes(raw)
        meta[name] = {'tris': info['tris'], 'clips': info['clips']}
        pal.pop(name, None)
        print(name, info['tris'], 'triângulos,', len(info['clips']), 'animações')
    escrever_json(dados / 'meta.json', meta)
    escrever_json(dados / 'paletas.json', pal)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('nomes', nargs='*')
    args = parser.parse_args()
    names = args.nomes or list(MONSTROS)
    if len(set(names)) != len(names) or any(n not in MONSTROS for n in names):
        parser.error('Escolha monstros únicos entre: ' + ', '.join(MONSTROS))
    exportar(names)
