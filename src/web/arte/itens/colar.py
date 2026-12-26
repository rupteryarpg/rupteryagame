# Cola uma tira de ícones 32x32 na folha de itens embutida em armory.js e armory.css (as duas cópias têm de ser iguais)
# e registra a casa de cada ícone em `sheet` (armory.js). A folha cresce para baixo se precisar.
# Uso: python3 arte/itens/colar.py tira.png linha id1 id2 ...   (12 ícones por linha, a partir da linha dada)
import base64, io, json, os, re, sys
from PIL import Image
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def main(tira, linha, ids, muda=()):  # `muda`: ícones refeitos que podem sair da casa antiga
    js = open(os.path.join(WEB, 'armory.js')).read(); css = open(os.path.join(WEB, 'armory.css')).read()
    m = re.search(r"base\.src='data:image/webp;base64,([^']+)'", js); velho = m.group(1)
    assert velho in css, 'armory.css não tem a mesma folha de armory.js'
    folha = Image.open(io.BytesIO(base64.b64decode(velho))).convert('RGBA'); t = Image.open(tira).convert('RGBA')
    assert t.width == 32*len(ids), 'a tira não tem um ícone por id'
    k = js.index('const sheet={'); fim = js.index('},anims=', k)+1; pos = json.loads(js[k+12:fim])
    ult = linha + (len(ids)-1)//12
    if (ult+1)*32 > folha.height:
        nova = Image.new('RGBA', (folha.width, (ult+1)*32)); nova.alpha_composite(folha); folha = nova
    for n, id in enumerate(ids):
        x, y = n % 12, linha + n//12
        assert id not in pos or pos[id] == [x, y] or id in muda, id+' já está em outra casa'
        folha.paste(Image.new('RGBA', (32, 32)), (x*32, y*32)); folha.alpha_composite(t.crop((n*32, 0, n*32+32, 32)), (x*32, y*32)); pos[id] = [x, y]
    b = io.BytesIO(); folha.save(b, 'WEBP', lossless=True, quality=100, method=6); novo = base64.b64encode(b.getvalue()).decode()
    js = js[:k+12] + json.dumps(pos, ensure_ascii=False, separators=(',', ':')) + js[fim:]
    js = js.replace(velho, novo); css = css.replace(velho, novo)
    open(os.path.join(WEB, 'armory.js'), 'w').write(js); open(os.path.join(WEB, 'armory.css'), 'w').write(css)
    print('folha', folha.size, len(ids), 'ícones a partir da linha', linha)
if __name__ == '__main__':
    main(sys.argv[1], int(sys.argv[2]), sys.argv[3:])
