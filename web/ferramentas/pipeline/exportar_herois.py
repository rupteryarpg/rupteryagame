"""Atualiza somente os heróis gerados, preservando mapas, inimigos, itens e saves.

Depois de charbuild.py: python exportar_herois.py [nomes...] [--portraits]
Depois, em web/: npm run modelos && npm run build
"""
from pathlib import Path
import argparse
import base64
import json

ROOT = Path(__file__).resolve().parent
WEB = ROOT.parent.parent
HEROIS = ('Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja')


def escrever_json(path, value):
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n')
    temporary.replace(path)


def exportar(names, portraits=False, download=False):
    dados = WEB / 'src' / 'dados'
    meta = json.loads((dados / 'meta.json').read_text())
    pal = json.loads((dados / 'paletas.json').read_text())
    preparados = []
    completos = []
    for name in names:
        folder = ROOT / 'out' / 'elenco' / name
        model = json.loads((folder / (name + '_web.json')).read_text())
        raw = base64.b64decode(model['glb'])
        if raw[:4] != b'glTF':
            raise ValueError('GLB inválido: ' + name)
        info = json.loads((folder / (name + '.json')).read_text())
        if not set(meta[name]['clips']).issubset(info['clips']):
            raise ValueError('O herói perdeu uma animação: ' + name)
        # heróis feitos no Meshy (meshy_prep.py): a textura vai dentro do GLB e não há paleta
        image = None if info.get('meshy') else base64.b64encode((folder / (name + 'Palette.png')).read_bytes()).decode()
        preparados.append((name, raw, info, image))
        if download:
            full = (folder / (name + '.glb')).read_bytes()
            if full[:4] != b'glTF':
                raise ValueError('GLB completo inválido: ' + name)
            completos.append((name, full))

    # Valida todos os arquivos antes de escrever qualquer dado do jogo.
    atlas = None
    if portraits:
        from PIL import Image
        index = {'cell': 144, 'cols': len(HEROIS), 'rows': 1,
                 'idx': {'Retrato_' + name: i for i, name in enumerate(HEROIS)}}
        portrait_file = WEB / 'src' / 'retratos.webp'
        cell, cols = index['cell'], index['cols']
        if portrait_file.exists():
            atlas = Image.open(portrait_file).convert('RGBA')
            if atlas.size != (cell * cols, cell):
                raise ValueError('Dimensões inválidas da folha de retratos')
            portrait_names = names
        else:
            atlas = Image.new('RGBA', (cell * cols, cell))
            portrait_names = HEROIS
        for name in portrait_names:
            slot = index['idx']['Retrato_' + name]
            icon = Image.open(ROOT / 'out' / 'itens' / 'icons' / ('Retrato_' + name + '.png')).convert('RGBA')
            icon = icon.resize((cell, cell), Image.Resampling.LANCZOS)
            x, y = (slot % cols) * cell, (slot // cols) * cell
            atlas.paste((0, 0, 0, 0), (x, y, x + cell, y + cell))
            atlas.alpha_composite(icon, (x, y))

    source = WEB / 'modelos_fonte'
    source.mkdir(exist_ok=True)
    for name, raw, info, image in preparados:
        (source / (name + '.glb')).write_bytes(raw)
        meta[name] = {'tris': info['tris'], 'clips': info['clips']}
        if image is None:
            pal.pop(name, None)
        else:
            pal[name] = 'data:image/png;base64,' + image
        print(name, info['tris'], 'triângulos,', len(info['clips']), 'animações')
    escrever_json(dados / 'meta.json', meta)
    escrever_json(dados / 'paletas.json', pal)
    if completos:
        destination = WEB / 'public' / 'arte'
        destination.mkdir(parents=True, exist_ok=True)
        for name, full in completos:
            path = destination / (name + '.glb')
            temporary = path.with_suffix('.glb.tmp')
            temporary.write_bytes(full)
            temporary.replace(path)
    if atlas is not None:
        # Folha pequena independente: o atlas original permanece byte a byte intacto.
        temporary = portrait_file.with_suffix('.webp.tmp')
        atlas.save(temporary, 'WEBP', lossless=True, method=6)
        temporary.replace(portrait_file)
        escrever_json(dados / 'retratos.json', index)
    print('Heróis atualizados. Rode npm run modelos e npm run build em web/.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('nomes', nargs='*')
    parser.add_argument('--portraits', action='store_true')
    parser.add_argument('--download', action='store_true', help='Inclui GLB completo com textura e animações em public/arte/')
    args = parser.parse_args()
    names = args.nomes or list(HEROIS)
    if len(set(names)) != len(names) or any(n not in HEROIS for n in names):
        parser.error('Escolha heróis únicos entre: ' + ', '.join(HEROIS))
    exportar(names, args.portraits, args.download)
